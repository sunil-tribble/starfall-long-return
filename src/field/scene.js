import { groundLight } from './verdant/irradiance.js';
import { bindUnitShadows, bindMobileShadow, shadowDetailDensity, formationContacts } from './unit-shadows.js';
import { contact } from './contact.js';
import { mountTools } from './mounts.js';
import { airborne, altitude, grandAltitude, fieldKinds, frameSlot, modelKind, modelSlot, slotKind, rigSpan } from '../armada/catalog.js';
import { flightSample, idlePosition, motionSample, strideEffort, stridePosition, strideSeed } from '../armada/locomotion.js';
import { speedLane } from '../armada/formation.js';
import { blockSize, FormationRenderer, rankClip } from './formation-render.js';
import { bindPoseDepth } from '../armada/pose-palette.js';
import { fieldRig, moveVertex } from '../armada/models.js';
import { createWorld } from './verdant/world.js';
import { siteRotation, siteVertex, emitCitadel } from './citadel.js';
import { BattleEffects } from './combat.js';
import { wreckDetail } from './salvage.js';
import { poseWindow, unitMotion, formationMotion, plateHeat } from './motion.js';
import { columnDetail, formationLimit, poseBounds, prepareDetails, prepareFlyby, unitDetailLevels } from './lod.js';
import { skyProbe } from './armor.js';
import { height, landscape, clearPitch } from './terrain.js';
const T = globalThis.THREE;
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

// Sample the actual skeleton in model space for distant ranks. Hull
// motion, turning, throttle and gait phase still follow each actor. Keep
// sockets in the same space so firing never reads another unit's bones.
function formationPoses({ animation, emitters, hover, unit }) {
  const origin = new T.Matrix4();
  const tau = 2 * Math.PI;
  const poses = [];
  const steps = 32;
  for (const speed of [0, 0.25, 0.62, 1]) {
    for (let i = 0; i < steps; i++) {
      const phase = i / steps;
      const action = motionSample(unit, 0, 0, { speed, recoil: 0, grand: true });
      action.phase = phase;
      action.beat = action.breath = tau * phase;
      const row = animation.evaluate(action, origin, null, null, 0, 0, 0, 0, hover);
      const tips = emitters?.map((socket) => animation.attach(new T.Vector3(), socket));
      poses.push({ row, tips });
    }
  }
  animation.atlas.reserve();
  const at = (lane, phase) => poses[lane * steps + (Math.round(phase * steps) & (steps - 1))];
  function sample(action) {
    const { profile, phase, beat, breath, drive, run } = action;
    const lane = speedLane(drive, run);
    const cycle = profile ? (lane ? phase : breath / tau) : beat / tau;
    return at(lane, cycle);
  }
  sample.at = at;
  const idle = motionSample(unit, 0, 1, { speed: 0, recoil: 0, grand: true });
  const breathing = idle.breath / tau;
  // Ground columns need only the odometer and the breathing clock.
  sample.ground = (id, tick, pose) => {
    const run = strideEffort(pose.drive, pose.steer);
    const lane = speedLane(pose.drive, run);
    const phase = lane && idle.profile
      ? stridePosition(idle.profile, pose.travel / unit.span, pose.corner, strideSeed(id), true)
      : idlePosition(tick, breathing, strideSeed(id));
    return at(lane, phase);
  };
  return sample;
}

export async function loadRoster(progress, factions = [0, 1], deployed) {
  // A fixed deployment has no reinforcements. Leave its unused slots empty
  // so frameSlot keeps the same indices for targeting, shadows and wrecks.
  const roster = new Array(fieldKinds.length * factions.length);
  // Reserve a row per deployed actor. One infantry block alone can
  // exceed the campaign's whole per-model reinforcement reserve.
  const counts = deployed && new Uint32Array(roster.length);
  if (counts) for (const u of deployed) counts[modelSlot(modelKind(u), u.side)]++;
  const slots = [...roster.keys()].filter((slot) => !counts || counts[slot]);
  const poses = [hull, turret, muzzle];
  let loaded = 0;
  await Promise.all(slots.map(async (slot) => {
    const side = slot >= 2 * fieldKinds.length ? 2 : slot % 2;
    const rig = await fieldRig(fieldKinds[slotKind(slot)], factions[side], side, poses);
    if (!rig.unit.site) mountTools(rig);
    rig.deployed = counts?.[slot];
    if (counts && rig.armada && !rig.tools) {
      rig.formation = formationPoses(rig);
      rig.lift = rig.unit.air ? grandAltitude(rig.unit.kind) + .022 : rig.hover ? .113 * rig.unit.span + .022 : .004;
    }
    roster[slot] = rig;
    progress?.(++loaded, slots.length);
  }));
  return roster;
}

// A deployment has dense, permanent ids. Record each visible id once in
// submission order and keep direct access for targeting. Reusing both
// arrays avoids rebuilding a large Map at the camera's refresh rate.
export class FormationScreen {
  constructor(capacity) {
    this.rows = new Array(capacity + 1);
    this.cache = new Array(capacity + 1);
    this.points = new Float64Array((capacity + 1) * 3);
    this.tips = new Array(capacity + 1);
    this.projection = new T.Matrix4();
    this.order = new Uint32Array(capacity);
    this.size = 0;
  }

  clear() {
    this.rows.fill(undefined);
    this.size = 0;
    this.board = null;
    this.live = null;
  }

  set(id, row) {
    this.rows[id] = row;
    this.order[this.size++] = id;
  }

  // The HUD and weapons query a fraction of the projected ranks.
  // Keep continuous coordinates, resolving a full view only on demand.
  row(id) {
    const row = this.rows[id];
    return row === true || this.board ? this.live.current(id) : row;
  }

  get(id) {
    const cached = this.rows[id];
    const u = cached === true || (!cached && this.board) ? this.live.current(id) : cached;
    if (!Array.isArray(u)) return u;
    const p = this.projection.elements, i = 3 * id;
    const rig = this.roster[frameSlot(u)], { high, unit } = rig;
    const view = this.cache[id] ??= { span: unit.span, high };
    view.u = u;
    if (this.board || cached === true) this.orbit.locate(id, rig, view);
    else {
      view.x = this.points[i];
      view.base = this.points[i + 1];
      view.z = this.points[i + 2];
      view.tip = this.tips[id];
    }
    const { x, z, base } = view;
    const y = base + high * .62, d = p[3] * x + p[7] * y + p[11] * z + p[15];
    view.hp = u[5];
    view.max = u[6];
    view.sx = (1 + (p[0] * x + p[4] * y + p[8] * z + p[12]) / d) * this.halfWidth;
    view.sy = (1 - (p[1] * x + p[5] * y + p[9] * z + p[13]) / d) * this.halfHeight;
    this.rows[id] = view;
    return view;
  }
  has(id) { return this.board ? !!this.live.order[id] : !!this.rows[id]; }
  keys() { return this.order.subarray(0, this.size).values(); }
  *values() {
    for (let i = 0; i < this.size; i++) yield this.get(this.order[i]);
  }
  *[Symbol.iterator]() {
    for (let i = 0; i < this.size; i++) {
      const id = this.order[i];
      yield [id, this.get(id)];
    }
  }
}

// Write the same YXZ basis to the instance and any weapon socket.
// Pure yaw needs only two trig evaluations for a marching ground rank.
export function rankMatrix(m, k, x, base, z, yaw, flight) {
  if (flight) yaw += flight.yaw;
  const sy = Math.sin(yaw), cy = Math.cos(yaw);
  if (flight) {
    const sx = Math.sin(flight.pitch), cx = Math.cos(flight.pitch);
    const sz = Math.sin(flight.roll), cz = Math.cos(flight.roll);
    m[k] = cy * cz + sy * sz * sx;
    m[k + 1] = cx * sz;
    m[k + 2] = cy * sz * sx - sy * cz;
    m[k + 4] = sy * cz * sx - cy * sz;
    m[k + 5] = cx * cz;
    m[k + 6] = sy * sz + cy * cz * sx;
    m[k + 8] = cx * sy;
    m[k + 9] = -sx;
    m[k + 10] = cx * cy;
  } else {
    m[k] = m[k + 10] = cy;
    m[k + 2] = -sy;
    m[k + 8] = sy;
    m[k + 5] = 1;
    m[k + 1] = m[k + 4] = m[k + 6] = m[k + 9] = 0;
  }
  m[k + 3] = m[k + 7] = m[k + 11] = 0;
  m[k + 12] = x;
  m[k + 13] = base;
  m[k + 14] = z;
  m[k + 15] = 1;
}

// Cull against the combined camera matrix first. Resolve individual
// suspensions and planted feet only for the ranks visible at that scale.
function drawRanks(field, samples, tick, selected, focal, frame, following) {
  const { camera, screen, projected, roster, scene } = field;
  const { surfaceHeight: ground } = scene.userData;
  const { contacts, ranks, cruise, near } = field.formation;
  const fx = field.fx;
  const p = screen.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
  screen.roster = roster;
  screen.halfWidth = innerWidth / 2;
  screen.halfHeight = innerHeight / 2;
  const points = screen.points;
  const footprints = contacts.data;
  const gpu = screen.orbit;
  const packed = gpu && frame.endpoints && (!following || following.endpoints);
  const live = frame.live;
  if (packed) {
    gpu.begin(frame, following ?? frame, samples.alpha);
    screen.live = live;
  }
  // Test the field prism once. If every board corner and flight lane
  // fits in the lens, defer projection to the HUD's actual queries.
  const size = field.size;
  const nearest = p[15] + size * (Math.min(0, p[3]) + Math.min(0, p[11])) + 8 * Math.min(0, p[7]);
  const distant = !field.filming && nearest > 3 * focal / 55;
  let entire = distant;
  for (let i = 0; entire && i < 8; i++) {
    const x = i & 1 ? size : 0, y = i & 2 ? 8 : 0, z = i & 4 ? size : 0;
    const depth = p[3] * x + p[7] * y + p[11] * z + p[15];
    entire = depth < camera.far && Math.abs(p[0] * x + p[4] * y + p[8] * z + p[12]) <= depth &&
      Math.abs(p[1] * x + p[5] * y + p[9] * z + p[13]) <= depth;
  }
  let count = 0, packedAir = false;
  near.length = 0;
  // For a full overview the worker already supplies a live ID index.
  // Borrow that index directly and batch just once per new snapshot.
  if (packed && entire && !selected && !field.unitView && gpu.widest * focal <= nearest * 5.1) {
    gpu.board(frame.live);
    contacts.flush(0);
    gpu.finish(true, samples, tick);
    return near;
  }
  if (gpu) gpu.full = null;
  const units = packed ? null : live?.rows ?? frame.units;
  const length = packed ? live.size : units.length;
  // When the lens spans half the board, walking the rows directly is
  // cheaper. Tracked and selected actors also enter the near pass off camera.
  const narrow = 4 * field.distance < size * camera.projectionMatrix.elements[5];
  const blocks = packed && narrow && !entire && !selected && !field.unitView && gpu.blocks?.(live.coords, p);
  for (let i = 0; i < length; i++) {
    if (blocks && i % blockSize === 0 && !blocks[i / blockSize]) {
      i += blockSize - 1;
      continue;
    }
    const row = packed ? null : units[i];
    const id = packed ? live.details[4 * i] : row[0];
    const slot = packed ? gpu.byId[id] : frameSlot(row), rig = roster[slot];
    const { high, lift, unit } = rig;
    const { span, air } = unit;
    let resolved = span * focal;
    if (id === field.unitView || id === selected || !rig.formation) {
      near.push(row ?? live.current(id));
      continue;
    }
    if (!distant || packed) {
      // A loose margin includes the interpolated step, bob and relief.
      const x0 = packed ? live.coords[2 * i] : row[3] * .01;
      const z0 = packed ? live.coords[2 * i + 1] : row[4] * .01;
      const d = p[3] * x0 + p[7] * lift + p[11] * z0 + p[15];
      const dx = entire ? 0 : Math.abs(p[0] * x0 + p[4] * lift + p[8] * z0 + p[12]);
      const dy = entire ? 0 : Math.abs(p[1] * x0 + p[5] * lift + p[9] * z0 + p[13]);
      if (d < rankClip.near || dx > rankClip.x * d + rankClip.pad || dy > rankClip.y * d + rankClip.pad) continue;
      if (field.filming) resolved *= 1 - 2 / 3 * clamp((d / field.distance - 1.3) / .53, 0, 1);
      if (resolved > 55 * d) {
        near.push(row ?? live.current(id));
        continue;
      }
      if (packed && resolved < 16 * d) {
        if (dx > rankClip.x * d || dy > rankClip.y * d || d > camera.far) continue;
        // This id needs no CPU pose unless picked or firing. Preserve
        // the effect fringe around the lens but submit only visible hulls.
        screen.set(id, true);
        if (air) packedAir = true;
        const margin = (span + .6) * camera.projectionMatrix.elements[5] * 1.7;
        if (dx <= d + margin && dy <= d + margin) gpu.add(slot, id, resolved / d);
        continue;
      }
    }
    const u = row ?? live.current(id);
    const pose = formationMotion(u, samples, cruise);
    const { x, z, yaw, speed } = pose;
    const floor = ground(x, z);
    let base = floor + lift, shared, action;
    const floating = air || rig.hover;
    if (floating) {
      action = flightSample(unit, id, tick, pose, field.scratchAction);
      base += action.heave * span;
      shared = rig.formation(action);
    } else {
      shared = rig.formation.ground(id, tick, pose);
    }
    const y = base + high * .62;
    const depth = p[3] * x + p[7] * y + p[11] * z + p[15];
    let inside = entire;
    if (!inside) {
      const dx = Math.abs(p[0] * x + p[4] * y + p[8] * z + p[12]);
      const dy = Math.abs(p[1] * x + p[5] * y + p[9] * z + p[13]);
      if (dx > rankClip.x * depth || dy > rankClip.y * depth || depth > camera.far) continue;
      inside = dx <= depth && dy <= depth;
    }
    const pixels = resolved / depth;
    const small = pixels < 16;
    const shot = pose.fireAge < 4 && shared.tips;
    const trail = (air || u[5] < u[6]) && fx.trailCandidate(u);
    const bodies = field.bodies[slot];
    const direct = small && !shot && !trail && bodies.length === 1;
    if (!direct) {
      if (action) hull.makeRotationFromEuler(lean.set(action.pitch, yaw + action.yaw, action.roll, 'YXZ'));
      else hull.makeRotationY(yaw);
      hull.setPosition(x, base, z);
    }
    const j = 3 * id;
    points[j] = x;
    points[j + 1] = base;
    points[j + 2] = z;
    screen.tips[id] = undefined;
    if (shot) {
      const tip = ranks[id] ??= new T.Vector3();
      screen.tips[id] = tip.copy(shared.tips[(id + samples.rows[9].t) % shared.tips.length]).applyMatrix4(hull);
    }
    screen.set(id, u);
    const submit = small && inside ? 1
      : field.world.visibility.unit(x, base + high * .5, z, span * 1.02) & (small ? 1 : 3);
    if (!submit) continue;
    const n = bodies[0].count;
    const condition = field.condition[slot].array, c = 4 * n;
    condition[c] = shared.row;
    condition[c + 1] = 1 - u[5] / u[6];
    condition[c + 2] = Math.max(0, 1 - pose.fireAge / 4);
    condition[c + 3] = speed;
    if (submit & 2) bodies[0].caster.write(hull);
    if (!(submit & 1)) continue;
    const detail = pixels * .43;
    field.columns[slot].spans[n] = detail;
    projected[slot] = Math.max(projected[slot], detail);
    if (direct) {
      rankMatrix(bodies[0].instanceMatrix.array, 16 * n, x, base, z, yaw, action);
      bodies[0].count++;
    } else {
      for (let i = 0; i < bodies.length; i++) bodies[i].setMatrixAt(bodies[i].count++, hull);
    }
    const k = 4 * count++;
    footprints[k] = x;
    footprints[k + 1] = floor + .018;
    footprints[k + 2] = z;
    footprints[k + 3] = span * (air ? -1.38 : 1.18);
    if (trail) fx.trail(u, hull, speed, tick, span, high, samples);
  }
  contacts.flush(count);
  gpu?.finish(packedAir, samples, tick);
  return near;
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
  const xyz = [], close = [], colors = [];
  function triangle(color, ...points) {
    for (const [x, z] of points) {
      xyz.push(x, 0, z);
      // Pull the brackets and heading tick toward their centerlines at
      // close range so the indicator never covers the tracked machine.
      const r = Math.hypot(x, z);
      const k = .5 / r;
      close.push(x * k, 0, z * k);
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
  const arrow = close.length;
  triangle(rim, [-0.156, 0.451], [0.156, 0.451], [0, 0.682]);
  triangle(white, [-0.11, 0.477], [0.11, 0.477], [0, 0.636]);
  for (let i = arrow; i < close.length; i += 3) {
    close[i] = 0;
    close[i + 2] = .5;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.morphAttributes.position = [new T.Float32BufferAttribute(close, 3)];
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
    this.scratchPose = { locomotion: {} };
    this.scratchAction = {};
    this.tools = [];
    this.tips = [];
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
  async init(size, trails, progress) {
    const scene = this.scene;
    this.size = size;
    this.grand = !!trails?.grand;
    if (this.grand) {
      // The portrait overview can pull back over three battlefield
      // widths. Keep the opposite rim and its mountains in the frustum.
      this.camera.far = 6 * size;
      this.camera.updateProjectionMatrix();
      this.screen = new FormationScreen(trails.deployed.length);
      this.formation = {
        contacts: formationContacts(scene, trails.deployed.length),
        deployed: trails.deployed,
        ranks: [], near: [], cruise: {},
      };
    }
    const [key, roster] = await Promise.all([
      landscape(scene, this.renderer, size, trails),
      loadRoster(progress, trails?.factions, trails?.deployed),
    ]);
    this.key = key;
    // Only the enhanced world renderer samples this grid. Capture it while
    // the scene still contains static terrain and its light rig alone.
    this.enhanced = this.renderer.capabilities.isWebGL2 && navigator.hardwareConcurrency > 4;
    if (this.enhanced) {
      const grid = groundLight(this.renderer, scene, key, size);
      scene.userData.irradiance = grid.texture;
      const bed = scene.children.find((obj) => obj.geometry?.attributes.biome);
      bed.material.addEventListener('dispose', () => grid.dispose());
    }
    this.roster = roster;
    this.slots = Object.keys(roster).map(Number);
    const env = skyProbe(this.renderer);
    for (const i of this.slots)
      for (const { mat } of roster[i].parts) {
        mat.envMap = env;
        if (mat.name === 'Glazing') {
          mat.depthWrite = false;
          mat.envMapIntensity = 1.22;
        }
      }
    this.clocks = new Set();
    // A slot's parts are emitted in the same order. Share one condition
    // buffer across all its surfaces, including moving upper assemblies.
    this.condition = roster.map(({ deployed = 256 }) =>
      new T.InstancedBufferAttribute(new Float32Array(deployed * 4), 4).setUsage(T.DynamicDrawUsage),
    );
    this.bodies = roster.map(({ parts }, slot) =>
      parts.map(({ geo, mat }) => {
        geo.setAttribute('surfaceState', this.condition[slot]);
        const body = batch(scene, geo, mat, this.condition[slot].count, mat.name !== 'Glazing');
        if (mat.userData.clock) {
          this.clocks.add(mat.userData.clock);
          if (body.castShadow) {
            const { span, site } = roster[slot].unit;
            bindMobileShadow(body, span, site ? siteRotation + siteVertex : moveVertex);
            if (!site) bindPoseDepth(body, roster[slot].animation.atlas);
          }
        }
        return body;
      }),
    );
    this.detail = roster.map((rig, slot) => {
      // Both authored tiers share one condition stream, including mirror matches.
      const state = this.condition[slot];
      for (const pixels of [0, Infinity])
        for (const geo of rig.select(pixels)) geo.setAttribute('surfaceState', state);
      if (this.grand && rig.armada) rig.inView = poseBounds([...rig.select(0), ...rig.select(Infinity)]);
      return rig.armada ? unitDetailLevels(rig.parts, rig.unit.span, rig.select, trails?.grand) : rig.select;
    });
    this.projected = new Float32Array(roster.length);
    this.columns = this.bodies.map((bodies, i) =>
      columnDetail(scene, bodies, this.condition[i], this.detail[i]),
    );
    this.fx = new BattleEffects(scene, this.roster, key.shadow, this.grand);
    if (this.grand && this.renderer.capabilities.isWebGL2 && scene.userData.heightMap)
      this.screen.orbit = new FormationRenderer(this);
    this.projectWrecks = wreckDetail(this.fx.solids, this.detail);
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
    // At orbital distances the fixed close-up near plane loses enough
    // depth precision for the ground and its shadows to trade places.
    if (this.grand) {
      camera.near = Math.max(.07, distance * .01);
      camera.updateProjectionMatrix();
    }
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
    for (const clock of this.clocks) clock.value = tick;
    const { camera, screen, projected } = this;
    const formation = this.grand && !catalog;
    const flightHeight = formation ? grandAltitude : altitude;
    const { surfaceHeight: ground, fordHeight } = this.scene.userData;
    // Recompute per camera. Cinema and distant auto-director views use
    // screen-error tiers without promoting the whole formation. Catalog rigs stay native.
    const tactical =
      !catalog &&
      (this.grand || this.distance > 12 || this.unitView || this.filming || (this.director && this.distance > 9));
    const focal = this.renderer.domElement.height * camera.projectionMatrix.elements[5] * 0.5;
    projected.fill(tactical ? 0 : Infinity);
    for (const i of this.slots) {
      this.columns[i].reset();
      this.roster[i].animation?.atlas.reset();
    }
    for (const b of this.batches) {
      b.count = 0;
      if (b.caster) b.caster.count = catalog ? -1 : 0;
    }
    this.fx.begin(catalog, ground, catalog ? 0 : this.world.weather.rain, this);
    this.selection.visible = false;
    screen.clear();
    let worker = 0, firing = 0;
    if (!catalog) this.world.visibility.project();
    const samples = catalog ? null : poseWindow(replay, tick);
    const near = formation && frame.grand
      ? drawRanks(this, samples, tick, selected, focal, frame, replay.get(frame.t + 1)) : frame.units;
    for (const u of near) {
      const [id, kind, side, px, pz, hp, max] = u;
      const slot = frameSlot(u);
      const rig = this.roster[slot];
      const span = rigSpan(rig, kind);
      const { parts, axis, elevation, jets, emitters, hover } = rig;
      const growth = u[9] ?? 1;
      const high = rig.high * growth;
      const pose = catalog
        ? {
            x: px / 100,
            z: pz / 100,
            yaw: catalog.yaw ?? 0.78,
            bearing: catalog.yaw ?? 0.78,
            speed: catalog.blend ?? 0,
            recoil: 0,
          }
        : unitMotion(u, samples, !!axis, rig.armada, this.scratchPose);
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
      } = pose;
      const x = pathX + span * shiftX,
        z = pathZ + span * shiftZ;
      const air = airborne(kind);
      const fixed = kind === 6 || kind === 10;
      const floating = air || hover;
      // Only floating hulls need their animated heave to establish the
      // precise cull point. Grounded rigs sample after the exact cull.
      let action = floating && rig.animation ? motionSample(rig.unit, id, tick, pose, catalog, this.scratchAction) : null;
      const support = floating || fixed ? ground : fordHeight;
      const ride = catalog?.ground ?? support(x, z);
      const clearance = floating || fixed ? 0.022 : 0.004;
      const phase = tick * 0.31 + id * 2.399;
      const bob = floating ? action.heave * span : 0;
      const lift = air ? flightHeight(kind) : hover ? 0.113 * span : 0;
      const base = ride + (catalog?.lift ?? clearance + lift) + bob - span * compression;
      delta.set(x, base, z).project(camera);
      // A portrait can fill the screen with a helmet while the feet are
      // far outside it. Only battle batches cull by ground position.
      if (
        !catalog &&
        id !== this.unitView &&
        (Math.abs(delta.x) > 1.35 || Math.abs(delta.y) > 1.5 || Math.abs(delta.z) > 1)
      )
        continue;
      if (rig.animation && !action) action = motionSample(rig.unit, id, tick, pose, catalog, this.scratchAction);
      // Use the view-space depth already needed to project the health bar.
      delta.set(x, base + high * 0.62, z).applyMatrix4(camera.matrixWorldInverse);
      const pixels = (span * focal) / -delta.z;
      // The far-field plate in lens.js is one third the size of the
      // focused plate. Match that ramp before allocating per-rank detail.
      const defocus = formation && this.filming ? clamp((-delta.z / this.distance - 1.3) / 0.53, 0, 1) : 0;
      const resolved = pixels * (1 - 2 / 3 * defocus);
      // Allow 1.5 pixels per contracted edge in massed ranks. Preserve native models
      // for closeups and full-resolution projection for HUD and effects.
      const detail = formation ? 0.43 * resolved : pixels;
      delta.applyMatrix4(camera.projectionMatrix);
      const sx = (delta.x + 1) * 0.5 * innerWidth,
        sy = (1 - delta.y) * 0.5 * innerHeight;
      const visible = { u, x, z, sx, sy, hp, max, span, high, base };
      screen.set(id, visible);

      // Camera margins retain targeting positions. Only solve an unseen
      // skeleton for its sun silhouette or a weapon firing into the shot.
      const reach = span * (fixed ? 1.45 : 1.02);
      const submit = catalog ? 1 : this.world.visibility.unit(x, base + high * 0.5, z, reach);
      if (formation && !submit && pose.fireAge >= 4) continue;
      const shared = formation && resolved <= 55 && rig.formation?.(action);
      if (catalog || floating || fixed || shared) slope.identity();
      else {
        const pitch = clamp(support(x, z - 0.5) - support(x, z + 0.5), -0.45, 0.45);
        const roll = clamp(support(x + 0.5, z) - support(x - 0.5, z), -0.45, 0.45);
        slope.setFromEuler(lean.set(pitch, 0, roll, 'ZXY'));
      }
      if (fixed) temp.rotation.set(0, yaw, 0);
      else {
        temp.rotation.set(action.pitch, yaw + action.yaw, action.roll, 'YXZ');
        temp.quaternion.premultiply(slope);
      }
      temp.position.set(x, base, z);
      temp.scale.set(1, growth, 1);
      temp.updateMatrix();
      hull.copy(temp.matrix);
      const actor = shared ? shared.row
        : rig.animation?.evaluate(action, hull, catalog ? null : support, samples, id, yaw, x, z, hover);
      if (axis && elevation) {
        const arc = 0.31;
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
      if (emitters && samples && (this.grand ? pose.fireAge < 4
        : samples.rows[9].aim.has(id) || samples.rows[8]?.aim.has(id))) {
        const index = (id + frame.t) % emitters.length;
        const socket = emitters[index];
        const tip = (this.tips[firing++] ??= new T.Vector3());
        if (shared) tip.copy(shared.tips[index]);
        else if (rig.animation) rig.animation.attach(tip, socket);
        else tip.copy(socket);
        visible.tip = tip.applyMatrix4(axis && elevation ? muzzle : hull);
      }
      // A long ship can miss the frame even when its broad sphere hits.
      // Refine only independently animated, indexed tiers. Keep shadows,
      // sockets, HUD positions and trails even for offscreen hulls.
      if (formation && (submit & 1) && rig.inView && !shared && Math.fround(detail) > formationLimit &&
          (Math.abs(delta.x) > 1 || Math.abs(delta.y) > 1) &&
          !rig.inView(this.world.visibility.view.planes, hull, rig.animation.bones)) this.columns[slot].hidden.add(actor);
      // A nearby off-camera caster must not promote an entire formation
      // in the color pass. The sun has its own orthographic footprint.
      if (submit & 1) projected[slot] = Math.max(projected[slot], detail);
      const batches = this.bodies[slot];
      const n = batches[0].count;
      if (n >= this.condition[slot].count) continue;
      if (kind === 0 && !catalog && this.afterPose) {
        // Worker sockets are reused in submission order. The mining pass
        // consumes these world positions before another camera can move them.
        const tools = (this.tools[worker++] ??= [new T.Vector3(), new T.Vector3()]);
        rig.animation.attach(tools[0], rig.tools[0]).applyMatrix4(hull);
        rig.animation.attach(tools[1], rig.tools[1]).applyMatrix4(hull);
        visible.hands = tools;
      }
      if (rig.power && growth === 1) emitCitadel(this.fx.stream, hull, span, rig.power, tick);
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
          pixels,
          rig,
          !!shared,
        );
        const skirts = this.fx.trail(u, hull, speed, tick, span, high, samples);
        film = Math.max(soles, skirts);
      }
      if (submit & 1) this.columns[slot].spans[n] = detail;
      if (submit) {
        this.condition[slot].setXYZW(
          n,
          actor ?? (catalog ? 0.5 : (Math.imul(id, 0x9e3779b1) >>> 0) / 4294967296),
          1 - clamp(hp / max, 0, 1),
          rig.armada ? recoil : !catalog && hp < max ? plateHeat(samples, id) : 0,
          rig.armada ? speed : film,
        );
      }
      for (let i = 0; i < batches.length; i++) {
        const b = batches[i];
        if (submit & 2) b.caster?.write(parts[i].pose);
        if (submit & 1) b.setMatrixAt(b.count++, parts[i].pose);
      }
      if (selected === id) {
        this.selection.scale.setScalar(span * 1.23);
        this.selection.morphTargetInfluences[0] = 1 - clamp(66 / pixels, .066, 1);
        this.selection.quaternion.copy(slope);
        this.selection.rotateY(yaw);
        this.selection.position.set(x, (catalog?.ground ?? ground(x, z)) + 0.078, z);
        this.selection.visible = true;
      }
    }
    // A cut back to shared poses can leave this scratch object unused
    // for the rest of the battle. Release the last footwork window now.
    this.scratchAction.samples = null;
    // PCF Soft already filters across four depth texels. Use its legal
    // sub-texel detail bound only in the depth pass, keeping color geometry
    // and close hero views at their authored resolution.
    const density = tactical ? shadowDetailDensity(this.key.shadow, this.renderer.shadowMap.type) : Infinity;
    if (!catalog) {
      this.afterPose?.(screen);
      this.fx.draw(replay, tick, this);
      this.projectWrecks(camera, this.world.visibility, tactical ? focal : Infinity, density);
    }
    this.fx.finish(this.motionPlate ? frame.fallen : undefined);
    for (const i of this.slots) {
      let count = this.bodies[i][0].count;
      if (!count && !this.bodies[i].some((b) => b.caster?.count > 0)) continue;
      const geometry = catalog?.facets ?? this.detail[i](projected[i]);
      // The filtered sun sees the authored outline of even the largest
      // battleships. Tiny hull fittings are invisible after PCF filtering.
      const texels = rigSpan(this.roster[i], slotKind(i)) * density;
      const depth = tactical ? this.detail[i](formation ? Math.min(72, texels * 0.32) : texels) : geometry;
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
    }
    // All three armies are known at deployment. Stage close geometry while
    // orders are being issued, before the first camera pass over the fleet.
    const warm = !catalog && (this.grand || (this.motionPlate && this.filming));
    if (warm) this.flyby ??= prepareFlyby(this, this.grand ? this.slots : near.map(frameSlot));
    this.flyby?.(!!warm);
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
