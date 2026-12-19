import { bindUnitShadows, shadowDensity } from './unit-shadows.js';
import { contact } from './contact.js';
import { runningGear } from './support.js';
import { createWorld } from './verdant/world.js';
import { bindTracks, trackTravel } from './tracks.js';
import { bindCitadel, citadelPhase, citadelSources, emitCitadel } from './citadel.js';
import { bindForager, workLights } from './forager-motion.js';
import { bindWalker } from './walker-motion.js';
import { bindPulse, bindIris } from './energy.js';
import { BattleEffects } from './combat.js';
import { poseWindow, unitMotion, tracked, plateHeat, gradeTransfer } from './motion.js';
import { columnDetail, detailLevels, prepareDetails } from './lod.js';
import { plate, skyProbe } from './armor.js';
import { height, landscape, clearPitch } from './terrain.js';
const T = globalThis.THREE;
const { model, lengths } = globalThis.StarfallRoster;
const teams = [0x209cff, 0xff4325];
const tint = teams.map((hex) => new T.Color(hex).convertSRGBToLinear());
const up = new T.Vector3(0, 1, 0);
const across = new T.Vector3(1, 0, 0);
const temp = new T.Object3D();
const delta = new T.Vector3();
const hull = new T.Matrix4(),
  turret = new T.Matrix4(),
  muzzle = new T.Matrix4(),
  joint = new T.Matrix4();
const slope = new T.Quaternion(),
  lean = new T.Euler();
function pivot(out, base, point, axis, angle, stroke = 0) {
  const { x, y, z } = point;
  out.copy(base).multiply(joint.makeTranslation(x, y, z));
  out.multiply(joint.makeRotationAxis(axis, angle));
  out.multiply(joint.makeTranslation(-x, -y, -z - stroke));
}
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export async function loadRoster() {
  const loader = new T.GLTFLoader();
  const detail = new T.TextureLoader().loadAsync('./tools/materials/alloy.jpg');
  const files = new Map();
  for (let k = 0; k < lengths.length; k++)
    for (let side = 0; side < 2; side++) {
      const file = model(k, side);
      if (!files.has(file)) files.set(file, loader.loadAsync('./tools/field/' + file));
    }
  const panels = await detail;
  panels.anisotropy = 8;
  panels.wrapS = panels.wrapT = T.RepeatWrapping;
  const roster = [];
  for (let k = 0; k < lengths.length; k++)
    for (let side = 0; side < 2; side++) {
      const file = model(k, side);
      const root = (await files.get(file)).scene;
      const box = new T.Box3().setFromObject(root);
      const dims = box.getSize(new T.Vector3()),
        center = box.getCenter(new T.Vector3());
      const scale = lengths[k] / Math.max(dims.x, dims.y, dims.z);
      const origin = new T.Vector3(center.x, box.min.y, center.z);
      const local = (pos) => pos.sub(origin).multiplyScalar(scale);
      const anchor = (name) => {
        const node = root.getObjectByName(name);
        if (node) return local(node.getWorldPosition(new T.Vector3()));
      };
      const rotors = [];
      if (k === 9) {
        rotors.push({
          name: 'Crown',
          point: anchor('CrownAnchor'),
          axis: new T.Vector3(0, 0, 1),
          rate: 0.011,
          matrix: new T.Matrix4(),
        });
        for (const name of ['FanL', 'FanR']) {
          const point = anchor(name),
            axis = anchor(name + 'Tip')
              .sub(point)
              .normalize();
          rotors.push({
            name,
            point,
            axis,
            rate: name === 'FanL' ? 0.079 : -0.079,
            matrix: new T.Matrix4(),
          });
        }
      }
      const parts = [];
      root.traverse((o) => {
        if (!o.isMesh || (o.userData.faction !== undefined && o.userData.faction !== side)) return;
        // Keep the multi-part vehicles in bind space before batching them.
        const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
        geo.translate(-center.x, -box.min.y, -center.z);
        geo.scale(scale, scale, scale);
        const mat = o.material.clone();
        mat.side = T.FrontSide;
        const segment = o.name.includes('Muzzle_') ? 2 : o.name.includes('Pivot_') ? 1 : 0;
        const rotor = rotors.find((r) => o.name.startsWith(r.name + '_'));
        const pose = rotor?.matrix ?? (segment === 2 ? muzzle : segment === 1 ? turret : hull);
        parts.push({ geo, mat: plate(mat, panels, tint[side], k, geo), segment, pose });
      });
      // Convert all authored attachment points by the same transform as the body.
      const hover = file === 'raider.glb';
      const jets = k === 9 || hover ? [anchor('JetL'), anchor('JetR')] : null;
      const focus = anchor('FocusAnchor');
      const emitters =
        file === 'bastion.glb'
          ? [-0.624, 0.624].map((x) => local(new T.Vector3(x, 2.805, 5.11)))
          : focus
            ? [focus]
            : null;
      const power = k === 6 ? citadelSources(side, anchor) : null;
      roster.push({
        parts,
        high: dims.y * scale,
        axis: anchor('YawAnchor'),
        elevation: anchor('ElevationAnchor'),
        jets,
        emitters,
        hover,
        power,
        rotors,
      });
    }
  return roster;
}

function batch(scene, geometry, mat, cap, shadow = false) {
  const item = new T.InstancedMesh(geometry, mat, cap);
  item.instanceMatrix.setUsage(T.DynamicDrawUsage);
  item.count = 0;
  item.frustumCulled = false;
  item.castShadow = item.receiveShadow = shadow;
  scene.add(item);
  return item;
}
// One draw for the four brackets and the heading chevron. The graphite
// edge separates the signal from white surf without tinting the vehicle.
function bearingRing() {
  const xyz = [], colors = [];
  function triangle(color, ...points) {
    for (const [x, z] of points) {
      xyz.push(x, 0, z);
      colors.push(...color);
    }
  }
  const rim = [0.004, 0.007, 0.011], gold = [1, 0.72, 0.065], white = [1, 1, 0.81];
  const at = (r, a) => [r * Math.sin(a), r * Math.cos(a)];
  const step = Math.PI / 64;
  for (let i = 0; i < 128; i++) {
    const gap = Math.min(i % 32, 31 - i % 32);
    if (gap < 2 || i < 5 || i > 122) continue;
    for (const [inner, outer, color] of [
      [0.448, 0.473, rim],
      [0.473, 0.53, gap === 2 ? rim : gap < 7 ? white : gold],
      [0.53, 0.553, rim],
    ]) {
      const a = i * step, b = a + step;
      triangle(color, at(inner, a), at(outer, a), at(inner, b));
      triangle(color, at(outer, a), at(outer, b), at(inner, b));
    }
  }
  triangle(rim, [-0.156, 0.451], [0.156, 0.451], [0, 0.682]);
  triangle(white, [-0.11, 0.477], [0.11, 0.477], [0, 0.636]);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return new T.Mesh(geo, new T.MeshBasicMaterial({
    vertexColors: true, side: T.DoubleSide, toneMapped: false, fog: false,
  }));
}
export class Field {
  constructor(canvas) {
    const renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.scene = new T.Scene();
    this.renderer = renderer;
    this.camera = new T.PerspectiveCamera(38, 1, 0.07, 240);
    this.center = new T.Vector3();
    this.pitch = 0.8;
    this.yaw = -0.55;
    this.distance = 18;
    this.screen = new Map();
    this.resize();
  }
  resize() {
    const { renderer, camera } = this;
    const w = innerWidth,
      h = innerHeight;
    renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, Math.sqrt(3650000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  async init(size, trails) {
    const scene = this.scene;
    this.size = size;
    const [key, roster] = await Promise.all([landscape(scene, this.renderer, size, trails), loadRoster()]);
    this.key = key;
    this.roster = roster;
    const env = skyProbe(this.renderer);
    for (const { parts } of this.roster)
      for (const { mat } of parts) {
        mat.envMap = env;
        if (mat.name === 'Glazing') {
          mat.depthWrite = false;
          mat.envMapIntensity = 1.22;
        }
      }
    this.powerPhase = { value: 0 };
    this.pulseTime = { value: 0 };
    // A slot's parts are emitted in the same order. Share one condition
    // buffer across all its surfaces, including moving upper assemblies.
    this.condition = roster.map(() =>
      new T.InstancedBufferAttribute(new Float32Array(256 * 4), 4).setUsage(T.DynamicDrawUsage),
    );
    this.bodies = roster.map(({ parts }, slot) =>
      parts.map(({ geo, mat }) => {
        geo.setAttribute('surfaceState', this.condition[slot]);
        const body = batch(scene, geo, mat, this.condition[slot].count, mat.name !== 'Glazing');
        const kind = Math.floor(slot / 2);
        if (geo.hasAttribute('_track')) bindTracks(body, kind, lengths[kind]);
        else if (kind === 0) bindForager(body);
        else if (geo.hasAttribute('_gaitbone')) bindWalker(body, kind);
        if (kind === 6) bindCitadel(body, this.powerPhase);
        if (geo.hasAttribute('_pulsepath')) bindPulse(body, this.pulseTime, tint[slot % 2]);
        if (geo.hasAttribute('_iris')) bindIris(body, this.pulseTime, lengths[kind]);
        return body;
      }),
    );
    this.detail = roster.map(({ parts }, slot) => detailLevels(parts, lengths[Math.floor(slot / 2)]));
    this.projected = new Float32Array(roster.length);
    this.columns = this.bodies.map((bodies, i) =>
      columnDetail(scene, bodies, this.condition[i], this.detail[i]),
    );
    this.fx = new BattleEffects(scene, this.roster, key.shadow);
    this.selection = bearingRing();
    scene.add(this.selection);
    this.batches = this.bodies.flat();
    const prepareDepth = bindUnitShadows(this);
    const world = createWorld({
      field: this,
      env,
      height,
      size,
      mission: trails?.mission ?? 0,
      nodes: trails?.nodes ?? [],
    });
    [this.world] = await Promise.all([world, prepareDetails(this.detail, prepareDepth)]);
  }
  pose(x, z, inHangar = false, focusHeight = 0.23) {
    this.center.set(clamp(x, 0, this.size), height(x, z) + focusHeight, clamp(z, 0, this.size));
    const { camera, center, distance, pitch, yaw, key } = this;
    const angle = inHangar ? pitch : clearPitch(center, yaw, pitch, distance);
    const radius = distance * Math.cos(angle);
    camera.position
      .set(radius * Math.sin(yaw), distance * Math.sin(angle), radius * Math.cos(yaw))
      .add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    // Keep the light texel footprint close to the current framing, including hero views.
    const radiusLight = clamp(distance * 1.07, 3, 34);
    key.shadow.camera.zoom = 19 / radiusLight;
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.normalBias = radiusLight * 0.00096;
    key.shadow.bias = (-0.000032 * radiusLight) / 10;
    key.target.position.copy(center);
    key.position.set(-34, 22, -14).add(center);
    this.scene.fog.density = 0.158 / distance;
  }
  draw(replay, tick, selected, catalog, reflect) {
    tick = catalog?.tick ?? tick;
    const frame = catalog || replay.get(Math.floor(tick));
    this.powerPhase.value = citadelPhase(tick);
    this.pulseTime.value = ((tick % 132) / 132) * 1.56 - 0.15;
    const { camera, screen, projected } = this;
    const { surfaceHeight: ground, fordHeight } = this.scene.userData;
    // A split view draws twice with the same batches. Recompute from each
    // camera, retaining the native meshes for the hangar and cinema cuts.
    const tactical = !catalog && (this.distance > 12 || this.unitView);
    const focal = this.renderer.domElement.height * camera.projectionMatrix.elements[5] * 0.5;
    projected.fill(tactical ? 0 : Infinity);
    for (const column of this.columns) column.reset();
    for (const b of this.batches) {
      b.count = 0;
      if (b.caster) b.caster.count = catalog ? -1 : 0;
    }
    this.fx.begin(catalog, ground, catalog ? 0 : this.world.weather.rain);
    this.selection.visible = false;
    screen.clear();
    if (!catalog) this.world.visibility.project();
    const samples = catalog ? null : poseWindow(replay, tick);
    for (const u of frame.units) {
      const [id, kind, side, px, pz, hp, max] = u;
      const slot = kind * 2 + side,
        span = lengths[kind];
      const rig = this.roster[slot];
      const { parts, high, axis, elevation, jets, emitters, hover } = rig;
      const {
        x: pathX,
        z: pathZ,
        shiftX = 0,
        shiftZ = 0,
        yaw,
        bearing,
        elevation: rise = 0,
        bank: turnBank = 0,
        suspension = 0,
        compression = 0,
        speed,
        recoil,
      } = catalog
        ? {
            x: px / 100,
            z: pz / 100,
            yaw: catalog.yaw ?? 0.78,
            bearing: catalog.yaw ?? 0.78,
            speed: catalog.blend,
            recoil: 0,
          }
        : unitMotion(u, samples, !!axis);
      const x = pathX + span * shiftX,
        z = pathZ + span * shiftZ;
      const ship = kind === 9,
        onTracks = tracked(kind),
        fixed = kind === 6 || kind === 10;
      const suit = kind === 5 || kind === 7;
      const support = suit || onTracks ? fordHeight : ground;
      const y = catalog?.ground ?? support(x, z);
      const climb = onTracks && speed && !catalog ? speed * gradeTransfer(samples, id, support, y, span) : 0;
      const supports = onTracks && !catalog
        ? runningGear(support, x, z, yaw, span, {
            kind, id, samples, speed, drive: suspension + climb, bank: turnBank,
            washField: this.scene.userData.washField,
          })
        : null;
      const ride = supports?.y ?? y;
      const clearance = suit ? 0.003 : onTracks ? 0.006 : 0.022;
      const phase = tick * 0.31 + id * 2.399;
      const lift = ship ? 0.94 : 0;
      const bob =
        ship || hover
          ? (catalog ? 0.014 : ship ? 0.028 : 0.018) * span * Math.sin(tick * (catalog ? 0.031 : 0.084) + id)
          : 0;
      const base =
        ride +
        (catalog?.lift ?? clearance + lift) +
        (hover ? 0.113 * span : 0) +
        bob -
        (supports ? Math.min(clearance, span * compression) : span * compression);
      delta.set(x, base, z).project(camera);
      // A portrait can fill the screen with a helmet while the feet are
      // far outside it. Only battle batches cull by ground position.
      if (
        !catalog &&
        id !== this.unitView &&
        (Math.abs(delta.x) > 1.35 || Math.abs(delta.y) > 1.5 || Math.abs(delta.z) > 1)
      )
        continue;
      // Use the view-space depth already needed to project the health bar.
      delta.set(x, base + high * 0.62, z).applyMatrix4(camera.matrixWorldInverse);
      const pixels = (span * focal) / -delta.z;
      delta.applyMatrix4(camera.projectionMatrix);
      const sx = (delta.x + 1) * 0.5 * innerWidth,
        sy = (1 - delta.y) * 0.5 * innerHeight;
      const visible = { u, x, z, sx, sy, hp, max, span, high, base };
      screen.set(id, visible);

      const pitch =
        catalog || ship ? 0 : clamp(supports?.pitch ?? ground(x, z - 0.5) - ground(x, z + 0.5), -0.45, 0.45);
      const roll =
        catalog || ship ? 0 : clamp(supports?.roll ?? ground(x + 0.5, z) - ground(x - 0.5, z), -0.45, 0.45);
      slope.setFromEuler(lean.set(pitch, 0, roll, 'ZXY'));
      const bank =
        ship || hover ? turnBank + 0.052 * Math.sin(phase * 0.3) : onTracks ? turnBank : 0;
      const drive = ship || hover ? 0.044 * speed : 0;
      // Tracked suspension already includes recoil in the firing direction.
      const kick = onTracks ? 0 : -0.044 * recoil;
      if (catalog || fixed) temp.rotation.set(0, yaw, 0);
      else temp.rotation.set(drive + suspension + climb + kick, yaw, bank, 'YXZ');
      if (!catalog && !ship && !fixed) temp.quaternion.premultiply(slope);
      temp.position.set(x, base, z);
      temp.scale.setScalar(1);
      temp.updateMatrix();
      hull.copy(temp.matrix);
      if (axis && elevation) {
        const arc = kind === 10 ? 0.31 : kind === 4 ? 0.23 : 0.16;
        const sweep = catalog ? arc * Math.sin(tick * 0.013) : 0;
        const incline = catalog ? 0.038 * (1 - Math.cos(tick * 0.021)) : rise;
        if (fixed && (suspension || turnBank)) {
          // The socket is fixed to the foundation. Tilt about the socket
          // before turning the head so the reaction stays in hull space.
          const { x, y, z } = axis;
          turret.copy(hull).multiply(joint.makeTranslation(x, y, z));
          turret.multiply(joint.makeRotationFromEuler(lean.set(suspension, bearing - yaw, turnBank, 'ZXY')));
          turret.multiply(joint.makeTranslation(-x, -y, -z));
        } else pivot(turret, hull, axis, up, bearing - yaw + sweep);
        pivot(muzzle, turret, elevation, across, -0.035 * recoil - incline, 0.044 * span * recoil);
      }
      if (ship)
        for (const r of rig.rotors)
          pivot(r.matrix, hull, r.point, r.axis, r.rate * (tick + (catalog ? 0 : id * 11)));
      if (emitters && samples?.rows[9].aim.has(id)) {
        const socket = emitters[(id + frame.t) % emitters.length];
        visible.tip = socket.clone().applyMatrix4(axis && elevation ? muzzle : hull);
      }
      // Rigid hulls fit inside a span-wide cube even as the top assembly
      // turns. Leave extra room for recoil and suspension, and retain the
      // full reach of articulated collectors, wings and running poses.
      const reach = kind === 3 || kind === 8 ? span * 1.02 : span * 1.45;
      const submit = catalog ? 1 : this.world.visibility.unit(x, base + high * 0.5, z, reach);
      // A nearby off-camera caster must not promote an entire formation
      // in the color pass. The sun has its own orthographic footprint.
      if (submit & 1) projected[slot] = Math.max(projected[slot], pixels);
      const batches = this.bodies[slot];
      const n = batches[0].count;
      if (n >= this.condition[slot].count) continue;
      const travel =
        kind === 3 || kind === 8
          ? trackTravel(u, samples, pathX, pathZ, yaw, catalog?.travelTick)
          : catalog?.travelTick;
      for (let i = 0; i < batches.length; i++) {
        const b = batches[i];
        if (submit || !onTracks) b.step?.(id, tick, speed, 1, travel, samples, yaw, x, z, support, hull);
        if (submit & 2) b.caster?.write(parts[i].pose);
        if (submit & 1) b.setMatrixAt(b.count++, parts[i].pose);
      }
      if (kind === 0 && !catalog && this.afterPose) visible.hands = workLights(id, tick, speed, hull);
      if (rig.power) emitCitadel(this.fx.stream, hull, span, rig.power, this.powerPhase.value);
      if (jets) this.fx.engine(hull, span, jets, side, speed, phase, !!catalog);
      let film = 0;
      if (!catalog) {
        const soles = contact(
          this.fx.stream,
          ground,
          samples,
          u,
          hull,
          yaw,
          span,
          speed,
          (span * focal) / Math.max(0.01, camera.position.distanceTo(temp.position)),
        );
        const skirts = this.fx.trail(u, hull, speed, tick, span, high, samples);
        film = Math.max(soles, skirts);
      }
      if (submit & 1) {
        this.columns[slot].spans[n] = pixels;
        this.condition[slot].setXYZW(
          n,
          catalog ? 0.5 : (Math.imul(id, 0x9e3779b1) >>> 0) / 4294967296,
          1 - clamp(hp / max, 0, 1),
          !catalog && hp < max ? plateHeat(samples, id) : 0,
          film,
        );
      }
      if (selected === id) {
        this.selection.scale.setScalar(span * 1.23);
        this.selection.quaternion.copy(slope);
        this.selection.rotateY(yaw);
        this.selection.position.set(x, (catalog?.ground ?? ground(x, z)) + 0.078, z);
        this.selection.visible = true;
      }
    }
    if (!catalog) {
      this.afterPose?.(screen);
      this.fx.draw(replay, tick, this);
    }
    this.fx.finish();
    const density = tactical ? shadowDensity(this.key.shadow) : Infinity;
    for (let i = 0; i < this.condition.length; i++) {
      let count = this.bodies[i][0].count;
      if (!count && !this.bodies[i].some((b) => b.caster?.count > 0)) continue;
      const geometry = catalog?.facets ?? this.detail[i](projected[i]);
      const depth = tactical ? this.detail[i](lengths[i >> 1] * density) : geometry;
      for (let j = 0; j < geometry.length; j++) {
        const body = this.bodies[i][j];
        body.geometry = geometry[j];
        if (body.caster) body.caster.sources = depth;
      }
      if (tactical) count = this.columns[i].split(geometry, count, camera);
      if (!count) continue;
      this.condition[i].updateRange.count = count * this.condition[i].itemSize;
      this.condition[i].needsUpdate = true;
    }
    for (const b of this.batches) {
      b.visible = b.count > 0;
      if (!b.visible) continue;
      b.instanceMatrix.updateRange.count = b.count * 16;
      b.instanceMatrix.needsUpdate = true;
      if (b.step) {
        const gait = b.geometry.attributes.gait;
        gait.updateRange.count = b.count * 4;
        gait.needsUpdate = true;
      }
    }
    if (!catalog) this.scene.userData.terrainTraffic?.(screen, this.center, camera.position, tick);
    if (!catalog) return this.world.render(tick);
    if (!reflect) return this.renderer.render(this.scene, camera);
    reflect(this);
    // Lighting is identical in the reflected and direct views.
    const shadow = this.renderer.shadowMap;
    const update = shadow.autoUpdate;
    shadow.autoUpdate = false;
    try {
      this.renderer.render(this.scene, camera);
    } finally {
      shadow.autoUpdate = update;
    }
  }
}
