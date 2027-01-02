import { prepareMetalwork } from '../models/armor-patina.mjs';
import { grandAltitude } from '../src/armada/catalog.mjs';
import { clearPitch, landscape } from '../src/field/terrain.mjs';
import { blockSize, rankBlocks, rankPose } from '../src/field/formation-render.mjs';
import { spec } from './roster.mjs';
import { loadBattlePortraits, preparePortraits } from '../models/faces.mjs';
import { Ranks } from './field-ranks.mjs';
import { CinemaLens } from './field-optics.mjs';
import { horizon } from './field-horizon.mjs';
import { HeroEffects } from './field-hero-effects.mjs';
import { HeroRigs } from './field-hero-rig.mjs';
import { BattleEffects } from './field-effects.mjs';
import { DivinePowers } from './field-powers.mjs';
import { bounce, preload } from '../models/cast.mjs';

const T = globalThis.THREE;
const clamp = (x, a, b) => Math.max(a, Math.min(x, b));

async function terrainTexture(file) {
  try {
    return await new T.TextureLoader().loadAsync(new URL(file, import.meta.url).href);
  } catch (cause) {
    // Three rejects a failed image with a DOM event, which has no message.
    throw new Error('Could not load ' + file + '.', { cause });
  }
}

export class GrandField {
  constructor(canvas, s) {
    const renderer = (this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    }));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(38, 1, 0.07, s.size * 6);
    this.center = new T.Vector3();
    this.arrow = new T.Vector3();
    this.mark = new T.Vector3();
    this.pitch = 0.8;
    this.yaw = 0;
    this.distance = 18;
    this.filming = false;
    this.focalActor = this.focalTarget = 0;
    this.projection = new T.Matrix4();
    this.size = s.size;
    this.capacity = s.nextId;
    this.actors = new Array(s.nextId);
    this.rigs = [];
    for (const u of s.units) {
      const { kind, side } = u;
      const slot = kind === 0 ? 32 + 2 * u.slot + side : side * 16 + kind;
      const rig = (this.rigs[slot] ??= {
        unit: spec(side, kind, u.slot),
        actorId: kind === 0 ? u.id : 0,
        actor: kind === 0 ? u : null,
        side,
        lift: grandAltitude(kind),
        count: 0,
      });
      this.actors[u.id] = rig;
      rig.count++;
    }
    // Actors sharing a rig have the same projection width and nominal
    // torso height. Actual elevation follows the pose after clipping.
    for (const rig of this.rigs) {
      if (!rig) continue;
      rig.span = rig.unit.span;
      rig.centerHeight = 0.2 + rig.lift + rig.unit.high * 0.62;
    }
    this.cull = rankBlocks(s.units.length, 6);
    this.cursor = {};
    this.picks = new Array(s.nextId);
    this.projected = new Float32Array(s.nextId * 3);
    this.visible = new Uint32Array(s.nextId);
    this.frame = 0;
    this.screen = { get: (id) => this.pick(id) };
    this.resize();
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    this.renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, Math.sqrt(3650000 / (w * h))));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  async init(cinema = false) {
    const { scene, renderer, size } = this;
    const [key, sky, clay] = await Promise.all([
      landscape(scene, renderer, size, { grand: true, tiles: [] }),
      terrainTexture('monsoon.webp'),
      terrainTexture('plain.webp'),
      // The two manifestations are built before anyone calls for them.
      preload(['P17', 'K17']),
    ]);
    this.key = key;
    scene.background.set(0xd99566);
    scene.fog.color.setRGB(.315,.209,.144);
    key.color.setRGB(1, .745, .486);
    key.intensity = 2.4;
    this.rim = scene.children.find(o => o.isDirectionalLight && o !== key);
    const ambient = scene.children.find(o => o.isHemisphereLight);
    ambient.groundColor.setRGB(.58,.36,.23);
    ambient.intensity = .39;
    bounce.value.setRGB(.42,.27,.17);
    this.sky = horizon(scene, size, renderer, sky, clay);
    this.fill = new T.DirectionalLight(0xd3e2ff, 0);
    scene.add(this.fill, this.fill.target);
    this.heroes = new HeroRigs(scene, cinema, renderer);
    this.effects = new BattleEffects(scene);
    this.powers = new DivinePowers(scene);
    this.ranks = new Ranks(scene, this.capacity, this.effects, renderer);
    // Ranks.prepare yields between rigs. Its continuations inherit this
    // priority so image callbacks can refill the queue before the last rig.
    const { scheduler } = globalThis;
    const build = async () => {
      const rigs = this.rigs.filter(Boolean);
      await this.ranks.prepare(rigs, this.heroes);
      await this.heroes.rehearse();
      await this.ranks.prepareCloseups(rigs);
    };
    await Promise.all([
      prepareMetalwork(renderer),
      // Castings bring their own faces. The paintings are for the sculpted
      // heads of a browser that cannot unpack a casting.
      globalThis.DecompressionStream ? undefined : loadBattlePortraits(),
      scheduler?.postTask ? scheduler.postTask(build, { priority: 'background' }) : build(),
    ]);
    await preparePortraits(renderer);
    // Summoned cavalry rides in the sharpest coat its casting has.
    const cavalry = this.rigs.find((r) => r?.unit.id === 'K04')?.ranks;
    const horse = cavalry?.[cavalry.at(-1).body.material.map ? cavalry.length - 1 : 4].body;
    this.heroEffects = new HeroEffects(scene, horse, this.sky.noiseMap);
    this.ranks.dust = this.heroEffects;
    // Three r147 skips GPU draws at zero instances. Issue a single instance
    // of each pipeline during the hidden pass, including the shadow index.
    // The first live draw replaces these counts before presenting the scene.
    this.pose(0, 0, 0.5);
    for (const { body, depth } of this.ranks.batches) {
      body.visible = body.castShadow = true;
      body.geometry.instanceCount = depth.instanceCount = 1;
    }
    this.ranks.contacts.body.geometry.instanceCount = 1;
    this.ranks.map.body.geometry.setDrawRange(0, 1);
    for (const { mesh } of [...this.heroEffects.layers, this.effects.streaks])
      mesh.geometry.instanceCount = 1;
    this.effects.sparks.mesh.geometry.setDrawRange(0, 1);
    this.powers.blue.root.visible = this.powers.red.root.visible = true;
    renderer.setScissor(0, 0, 1, 1);
    renderer.setScissorTest(true);
    // Metal keys its render pipelines by sample count as well as shader.
    // Warm both shadow states on the Cinema target before the opening
    // camera crosses the shadow threshold. Keep the command pass in sRGB.
    if (cinema) this.optics = new CinemaLens(renderer);
    const linear = this.optics?.target ?? new T.WebGLRenderTarget(1, 1);
    for (const cast of [false, true]) {
      this.key.castShadow = cast;
      renderer.setRenderTarget(linear);
      renderer.render(scene, this.camera);
      renderer.setRenderTarget(null);
      renderer.render(scene, this.camera);
    }
    if (this.optics?.target) this.optics.prepare(renderer);
    else linear.dispose();
    // The identity scene and hero stage never move. Three r147 otherwise
    // forces a second traversal of all the bones we just posed for sockets.
    scene.matrixAutoUpdate = false;
    this.heroes.stage.matrixWorldAutoUpdate = false;
    renderer.setScissorTest(false);
  }
  async finishOpeningDraw() {
    // Submitting the posed archers does not finish their initial upload or
    // shader compilation. Drain that one draw before the film clock starts.
    const gl = this.renderer.getContext();
    if (!gl.fenceSync) return;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return;
    gl.flush();
    while (gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) {
      await new Promise(requestAnimationFrame);
    }
    gl.deleteSync(fence);
  }
  pose(x, z, lift = 0.23) {
    const { camera, center, distance, pitch, yaw, key, scene, size } = this;
    center.set(clamp(x, 0, size), scene.userData.surfaceHeight(x, z) + lift, clamp(z, 0, size));
    const angle = clearPitch(center, yaw, pitch, distance),
      radius = distance * Math.cos(angle);
    camera.near = Math.max(0.07, distance * 0.01);
    camera.updateProjectionMatrix();
    camera.position
      .set(radius * Math.sin(yaw), distance * Math.sin(angle), radius * Math.cos(yaw))
      .add(center);
    camera.lookAt(center);
    camera.updateMatrixWorld();
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const span = clamp(distance * 1.12, 3, 34);
    key.shadow.camera.zoom = 19 / span;
    key.shadow.camera.updateProjectionMatrix();
    // Scale the angular penumbra by the world width of the orthographic
    // shadow frustum. One texel covers far more ground at army height.
    key.shadow.radius = 2130 / span;
    key.shadow.normalBias = Math.max(.0041, span * .00104);
    key.shadow.bias = -Math.max(.000042, .000004 * span);
    key.target.position.copy(center);
    key.position.set(10, 10, -38).add(center);
    this.fill.target.position.copy(center);
    const { rim, fill, mark } = this;
    const actor = this.actors[this.focalActor];
    const portrait = this.filming && actor?.hero;
    const backlight = portrait
      ? clamp(.49 + .61 * Math.cos(yaw + .29), 0, 1) * clamp(3 - distance * .44, 0, 1)
      : 0;
    fill.color.setHex(this.filming ? 0xffe7d5 : 0xd3e2ff);
    fill.position.set(.82 - 1.56 * backlight, .51, .81);
    fill.intensity = actor?.hero ? .39 + backlight * .66 : clamp(1 - distance / 34, 0, .61);
    rim.position.set(-2, 1, 1).normalize();
    rim.color.setRGB(.39, .63, 1);
    rim.intensity = .85;
    // Graze the loose hair from behind and return light to the shaded eye.
    // Reuse the field lights, easing back to world space on the pull-out.
    if (portrait && distance < 5.5) {
      const u = Math.min(1, (5.5 - distance) / 3.4);
      const t = u * u * (3 - 2 * u), sun = actor.side;
      // Rake the hair from behind. Keep the coloured edge on the
      // outside of the reverse so it separates strands from the sky.
      mark.set(sun ? .96 : -.89, sun ? .41 : .37, -.77).normalize().applyQuaternion(camera.quaternion);
      rim.position.lerp(mark, t);
      rim.color.setRGB(.39 + (sun ? .61 : .18) * t, .63 + (sun ? -.17 : .14) * t, sun ? 1 - .795 * t : 1);
      rim.intensity += t * (sun ? 1.9 : 1.49);
      // The return comes from the dust below Karna and the open sky
      // beside Arjuna. Slide it around the cheek as the lens tightens,
      // leaving room for the sun's catchlight at the centre of the eye.
      const insert = clamp((12 - camera.fov) / 8, 0, 1);
      fill.position.lerp(mark.set(sun ? -.92 + .27 * insert : .89 + .22 * insert,
        sun ? .29 - .55 * insert : .37, .89), t);
      fill.color.r += ((sun ? 1 : .89 - .10 * insert) - fill.color.r) * t;
      fill.color.g += ((sun ? .73 : .86 + .048 * insert) - fill.color.g) * t;
      fill.color.b += ((sun ? .49 : .99) - fill.color.b) * t;
      fill.intensity += ((sun ? 1.98 : .77) - fill.intensity) * t;
    }
    fill.position.applyQuaternion(camera.quaternion).add(center);
    // A close lens must still resolve the legions beyond the two fighters.
    // Let depth of field soften them, rather than cutting them out with fog.
    scene.fog.density = (this.filming ? .216 : .114) / Math.max(distance, this.filming ? 12 : 6);
    key.castShadow = distance < 26;
  }
  // Input may arrive after a new simulation commit has recycled the display
  // frame. Preserve projected positions until the next camera draw.
  pick(id) {
    if (!this.frame || this.visible[id] !== this.frame) return null;
    const i = id * 3,
      { span, high } = this.actors[id].unit;
    const point = (this.picks[id] ??= { span, high });
    const d = this.projected[i + 2];
    const nx = this.projected[i] / d,
      ny = this.projected[i + 1] / d;
    if (Math.abs(nx) > 1.01 || Math.abs(ny) > 1.01) return null;
    point.sx = (1 + nx) * innerWidth * 0.5;
    point.sy = (1 - ny) * innerHeight * 0.5;
    if (this.distance < 15) {
      // Picking uses a torso point. Project the actual lower edge for the
      // formation marks, including foreshortening across the near ranks.
      const m = this.projection.elements;
      const h = high * .62, depth = d - m[7] * h;
      point.footX = (1 + (this.projected[i] - m[4] * h) / depth) * innerWidth * .5;
      point.footY = (1 - (this.projected[i + 1] - m[5] * h) / depth) * innerHeight * .5;
      point.radius = span * this.camera.projectionMatrix.elements[5] * innerHeight * .19 / depth;
    }
    return point;
  }
  draw(feed, tick) {
    const t = Math.floor(tick);
    const a = feed.get(t),
      b = feed.get(t + 1) ?? a,
      alpha = tick - t;
    const { camera, scene, ranks, renderer, actors, cursor, projected, visible } = this;
    const p = this.projection.elements,
      floor = scene.userData.surfaceHeight;
    const { live } = a,
      from = a.endpoints,
      to = b.endpoints;
    const projectionScale = camera.projectionMatrix.elements[5];
    const focal = renderer.domElement.height * projectionScale * 0.5;
    this.heroes.begin(a, b, tick, focal, this, feed);
    const subject = actors[this.focalActor];
    // The camera cuts on simulation events. Only after posing can it track
    // the chin and eyes in the same frame, including a sidestep or recoil.
    this.focus = this.distance;
    if (this.face && subject?.posed) {
      const head = subject.hero.userData.sockets.head;
      // As the frame tightens below one face height, move the center
      // from the nose to the eye line. Use the actual crop on a phone.
      const height = 2 * this.distance / camera.projectionMatrix.elements[5];
      const eyes = clamp((.183 - height) / .101, 0, 1);
      this.mark.set(0, .368 + .095 * eyes, .461 - .127 * eyes).applyMatrix4(head.matrixWorld);
      this.mark.sub(this.center).multiplyScalar(this.face);
      this.center.add(this.mark);
      camera.position.add(this.mark);
      camera.updateMatrixWorld();
      this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      // Framing is between chin and brow. Focus through the nearer cornea,
      // even when the archer twists and his wrist passes across the lens.
      const m = head.matrixWorld.elements;
      const nearSide = p[3] * m[0] + p[7] * m[1] + p[11] * m[2];
      this.mark.set(nearSide < 0 ? .144 : -.144, .466, .294).applyMatrix4(head.matrixWorld);
      const eyeDepth = p[3] * this.mark.x + p[7] * this.mark.y + p[11] * this.mark.z + p[15];
      this.focus += (eyeDepth - this.distance) * Math.min(1, 1.8 * this.face);
    }
    const transformed = this.powers.draw(a, b, tick, focal, this);
    const portrait =
      this.distance < 10 &&
      subject?.hero &&
      live.has(this.focalActor) &&
      Math.hypot(subject.pose.x - this.center.x, subject.pose.z - this.center.z) < subject.unit.span;
    const duel = this.heroes.duel;
    const spectator =
      duel &&
      this.distance < 42 &&
      (duel.ids.includes(this.focalActor) || duel.ids.includes(this.focalTarget));
    const nearLens = this.filming && !spectator && !portrait && this.focalActor && this.distance < 25
      ? Math.min(4, this.distance / 3) : 0;
    let clearDepth = this.distance;
    if (spectator) {
      for (const id of duel.ids) {
        const { x, y, z } = actors[id].sockets.center;
        const d = p[3] * x + p[7] * y + p[11] * z + p[15];
        // A close-up of one fighter can leave the other outside the shot.
        // Keep the background ranks behind the visible subject in that case.
        if (Math.abs(p[0] * x + p[4] * y + p[8] * z + p[12]) < d + 4) {
          clearDepth = Math.max(clearDepth, d);
        }
      }
    }
    const { details, size } = live;
    const blocks = this.cull(live.coords, p);
    const far = 2.6 / scene.fog.density;
    this.frame++;
    ranks.begin(focal, this.distance, this.key, b.endpoints, tick, live);
    this.effects.begin(feed, tick, actors);
    // The culler marks whole blocks. Visit each surviving block in roster
    // order and stop at the live count, even after losses split the last one.
    for (let start = 0; start < size; start += blockSize) {
      if (!blocks[start / blockSize]) continue;
      const end = Math.min(start + blockSize, size);
      for (let i = start; i < end; i++) {
        const id = details[4 * i],
          rig = actors[id],
          k = id * 12;
        const f = to[k + 9] < 0 ? 0 : alpha;
        const x = from[k] + f * (to[k] - from[k]),
          z = from[k + 1] + f * (to[k + 1] - from[k + 1]);
        const { span, centerHeight: y } = rig;
        const d = p[3] * x + p[7] * y + p[11] * z + p[15];
        const margin = projectionScale * span;
        if (d <= 0 || d > far) continue;
        // Don't allow an aircraft passing through a low tracking shot to
        // eclipse the entire caster. Keep everything beyond the lens clear.
        if (d < nearLens && id !== this.focalActor && id !== this.focalTarget) continue;
        const dx = p[0] * x + p[4] * y + p[8] * z + p[12];
        if (Math.abs(dx) > d + margin) continue;
        const dy = p[1] * x + p[5] * y + p[9] * z + p[13];
        if (Math.abs(dy) > d + margin) continue;
        // Leave a clear corridor to both fighters even for a reverse angle.
        if (spectator && d < clearDepth + span * 0.6 && id !== duel.ids[0] && id !== duel.ids[1]) continue;
        if (
          !spectator &&
          portrait &&
          id !== this.focalActor &&
          d < (rig.lift ? this.distance * 2.4 : this.distance) &&
          Math.abs(dx) < 0.34 * d + margin * 0.5
        )
          continue;
        visible[id] = this.frame;
        const j = id * 3;
        projected[j] = dx;
        projected[j + 1] = dy;
        projected[j + 2] = d;
        if (id === transformed) continue;
        const pixels = (span * focal) / d;
        if (pixels < 6.5 && !(rig.duelist && this.filming)) {
          ranks.dot(rig, x, y, z, pixels);
          continue;
        }
        const pose = rig.pose ?? rankPose(from, to, id, alpha, rig, floor, cursor);
        if (!rig.hero && pixels > 14 && this.heroes.waves.length) this.heroes.recoil(pose, rig, id);
        const offset = pose.base - 0.2 - rig.lift;
        projected[j] += p[4] * offset;
        projected[j + 1] += p[5] * offset;
        projected[j + 2] += p[7] * offset;
        ranks.add(
          rig,
          id,
          pose,
          pose.ground,
          pixels,
          tick,
          id === this.focalActor || id === this.focalTarget,
          (dx * dx + dy * dy) / (d * d)
        );
      }
    }
    ranks.finish(this.key.castShadow, this.projection);
    this.effects.draw(feed, tick, this);
    this.heroEffects.draw(a, b, tick, focal, this);
    this.sky.update((tick - 1) / 20, camera);
    if (this.filming) (this.optics ??= new CinemaLens(renderer)).render(this);
    else renderer.render(scene, camera);
  }
}
