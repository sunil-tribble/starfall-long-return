// Full rigs animate in close portraits. Contracted armor keeps the moving
// ranks 3D and the map paints one point per individual at orbital scale.
import { STATS, DT } from '../src/mission/state.mjs';
import { jointDepthIndex } from '../src/field/unit-shadows.mjs';
import { model } from '../models/index.mjs';
import { preload } from '../models/cast.mjs';
import { portraitTexture } from '../models/faces.mjs';
import { material, surfaces, batch, contacts, rankRows } from './field-armor.mjs';
import { troopPace, footfall, scuffLimit } from './field-footfalls.mjs';
import { clipGeometry, clipRows, rankStyles, poseRow, strideTime } from './field-palette.mjs';
import { castClips } from './field-castings.mjs';
const T = globalThis.THREE;
const portraitCount = 3;
const stance = (id) => (Math.imul(id ^ (id >>> 7), 0x7feb352d) >>> 13) % rankStyles;
const cutoffs = [10, 20, 44, 96, 188, 286];
const ease = (x) => x * x * (3 - 2 * x);
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// A quick turn, a pause to look and a slower return. Different timings
// and destinations avoid an alternating parade-ground sweep.
function glance(t, seed, speed) {
  const clock = t * (0.32 + 0.1 * seed) + seed * 11.26;
  const beat = Math.floor(clock),
    phase = clock - beat;
  if (phase > 0.36) return 0;
  const turn = seed * 21.3 + beat * 0.637;
  const side = turn - Math.floor(turn);
  const focus = ease(Math.min(1, phase * 13, (0.36 - phase) * 6.4));
  return (side < 0.5 ? -1 : 1) * (0.21 + Math.abs(side - 0.5) * 0.67) * focus * (1 - 0.63 * speed);
}

function bearing(live, target, x, z, yaw) {
  const k = 2 * (live.order[target] - 1);
  if (k < 0) return 0;
  const a = Math.atan2(live.coords[k] - x, live.coords[k + 1] - z) - yaw;
  return a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
}

function tier(pixels) {
  for (let i = 0; i < cutoffs.length; i++) if (pixels < cutoffs[i]) return i;
  return cutoffs.length;
}

// Each affine row reaches its extreme at the corner selected by its signs.
// Keep Three's x, y, z addition order so a frustum-edge pose never flips.
function boxEdge(lo, hi, a, b, c) {
  return a * (a < 0 ? hi.x : lo.x) + b * (b < 0 ? hi.y : lo.y) + c * (c < 0 ? hi.z : lo.z);
}

const haze = `
  uniform vec3 mist;
  uniform float density;
  vec3 veil(vec3 rgb, float depth) {
    float d = depth * density;
    return mix(rgb, mist, 1. - exp(-d*d));
  }
`;

function overview(scene, capacity, uniforms) {
  const geo = new T.BufferGeometry();
  const rows = new T.InterleavedBuffer(new Float32Array(4 * capacity), 4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', new T.InterleavedBufferAttribute(rows, 3, 0));
  geo.setAttribute('size', new T.InterleavedBufferAttribute(rows, 1, 3));
  const points = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      vertexShader:
        haze +
        `
      attribute float size;
      varying vec3 shade;
      varying vec3 trim;
      void main(){
        vec4 clip = projectionMatrix*viewMatrix*vec4(position,1.);
        gl_Position = clip;
        gl_PointSize = abs(size);
        vec3 coat = size>0. ? vec3(.08,.4,.79) : vec3(.48,.025,.028);
        vec3 rim = size>0. ? vec3(1.2,.93,.55) : vec3(1.2,.194,.032);
        shade = veil(coat,clip.w);
        trim = veil(rim,clip.w);
      }`,
      fragmentShader: `
      varying vec3 shade;
      varying vec3 trim;
      void main(){
        vec2 p = gl_PointCoord*2.-1.;
        if(dot(p,p)>1.1) discard;
        float shine = 1.-smoothstep(.19,.65,length(p+vec2(.22,.35)));
        gl_FragColor=vec4(mix(shade*(.92-.49*p.y),trim,.79*shine),1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
    })
  );
  points.frustumCulled = false;
  scene.add(points);
  return { body: points, rows, count: 0 };
}

function write4(batch, x, y, z, w) {
  const i = batch.count++ * 4,
    a = batch.rows.array;
  a[i] = x;
  a[i + 1] = y;
  a[i + 2] = z;
  a[i + 3] = w;
}

function submit({ body, rows, count }, stride) {
  body.visible = count > 0 || body.castShadow;
  if (!count) {
    if (body.castShadow) body.geometry.instanceCount = 0;
    return;
  }
  rows.updateRange.count = count * stride;
  rows.needsUpdate = true;
  if (body.isPoints) body.geometry.setDrawRange(0, count);
  else body.geometry.instanceCount = count;
}

// The depth index already groups identical positions, joints and cloth
// parameters. Within each group share only bit-identical painted corners.
// Keep triangle order, including coincident faces and hard normal seams.
function rankIndices(surface) {
  const depth = jointDepthIndex(surface);
  const index = surface.index.array;
  const { normal, color, surface: finish, inlay, uv } = surface.attributes;
  const paint = [normal, color, finish, inlay, uv].filter(Boolean);
  const next = new Uint32Array(normal.count);
  function matches(a, b) {
    for (const { array, itemSize } of paint) {
      for (let k = 0; k < itemSize; k++) {
        if (!Object.is(array[a * itemSize + k], array[b * itemSize + k])) return false;
      }
    }
    return true;
  }
  for (let i = 0; i < index.length; i++) {
    const v = index[i];
    let w = depth.array[i];
    while (w !== v && !matches(v, w)) {
      if (!next[w]) next[w] = v + 1;
      w = next[w] - 1;
    }
    index[i] = w;
  }
  return depth;
}

// Three r147 has no per-object shadow callback. Only the sun pass uses
// the welded index and compact rows. Preserve the camera's draw order.
function bindShadows(scene, shadowMap, batches) {
  const render = shadowMap.render;
  shadowMap.render = function (lights, target) {
    if (target !== scene || !lights.length) return render.apply(this, arguments);
    for (const b of batches) if (b.body.castShadow) b.body.geometry = b.depth;
    try {
      return render.apply(this, arguments);
    } finally {
      for (const b of batches) if (b.body.castShadow) b.body.geometry = b.color;
    }
  };
}

// Browsers without scheduler.yield still need a task boundary for image
// requests, worker messages and loading-screen updates between rigs.
function yieldBetweenRigs() {
  if (globalThis.scheduler?.yield) return globalThis.scheduler.yield();
  if (typeof window !== 'undefined') return new Promise((resolve) => setTimeout(resolve, 0));
}

export class Ranks {
  constructor(scene, capacity, effects, renderer) {
    this.effects = effects;
    this.renderer = renderer;
    this.scene = scene;
    this.air = { density: { value: 0 }, mist: { value: scene.fog.color }, sun: { value: new T.Vector3() } };
    this.map = overview(scene, capacity, this.air);
    this.contacts = contacts(scene, capacity, this.air);
    this.batches = [];
    if (renderer?.shadowMap) bindShadows(scene, renderer.shadowMap, this.batches);
    this.envelope = new T.Sphere();
    this.view = new T.Frustum();
    this.bounds = new T.Box3();
    this.transform = new T.Matrix4();
    this.scale = new T.Vector3();
    this.angles = new T.Euler(0, 0, 0, 'YXZ');
    this.close = [];
    this.portraits = [];
  }

  async prepare(rigs, heroes) {
    this.heroes = heroes;
    await preload(rigs.map((rig) => rig.unit.id));
    const hardware = new Map();
    const indices = new Map();
    for (const rig of rigs) {
      const id = rig.unit.id;
      if (rig.unit.kind === 0) {
        heroes.prepare(rig);
        await yieldBetweenRigs();
        continue;
      }
      let hull = hardware.get(id);
      if (!hull) {
        hull = castClips(id, portraitCount, true, this.renderer) ?? {
          levels: surfaces(
            clipGeometry(id, 0, rig.side, 0, true),
            clipGeometry(id, 1, rig.side, portraitCount, true, this.renderer),
            cutoffs.at(-1)
          ),
        };
        hardware.set(id, hull);
        await yieldBetweenRigs();
      }
      const { levels, textures, mid, arms } = hull;
      const low = levels[4].userData,
        high = levels.at(-1).userData;
      let faces = high.portraits;
      if (faces && high.palette.userData.landmarks) {
        // Vary the foot soldiers within their own army, including both
        // reserve portraits even when the opening formation omits a role.
        faces = ['02', '03', '05', '08'].map((role) => portraitTexture(id[0] + role));
      } else if (faces) {
        faces = faces.slice();
        while (faces.length < 4) faces.push(faces[0]);
      }
      const paint = material(rig, this.air, haze, low.palette);
      const full = material(rig, this.air, haze, high.palette, faces, textures, arms);
      // A casting brings texture coordinates for its nearest levels only.
      const fine = textures ? 6 : 5;
      const coats = mid && [low, high].map(({ palette }) => material(rig, this.air, haze, palette, null, mid, arms));
      rig.ranks = levels.map((surface, i) =>
        batch(this.scene, surface, rig.count, i >= fine ? full : (i >= 4 && coats?.[i - 4]) || paint, i >= 4)
      );
      rig.infantry = Boolean(low.palette.userData.landmarks);
      // Prologue actors have no simulation chassis or combat dust.
      if (high.steps && rig.unit.kind) rig.pace = troopPace(rig);
      rig.muzzle = high.muzzle;
      rig.grip = high.grip;
      rig.combat = low.combat;
      if (rig.infantry && rig.unit.kind) rig.interval = STATS[rig.unit.kind].period / DT;
      rig.drives = low.drives;
      rig.full = high;
      for (const [level, group] of rig.ranks.entries()) {
        if (level >= 3) group.bounds = (level >= 5 ? high : low).bounds;
        group.span = rig.unit.span;
        if (!this.renderer?.shadowMap) continue;
        const color = (group.color = group.body.geometry);
        const depth = (group.depth = new T.InstancedBufferGeometry());
        if (!indices.has(color.index)) indices.set(color.index, rankIndices(color));
        depth.index = indices.get(color.index);
        depth.attributes = { ...color.attributes };
        depth.instanceCount = 0;
      }
      this.batches.push(...rig.ranks);
    }
  }

  // Only Grand Battle has a portrait camera. Prepare one complete figure
  // per role before the hidden warmup draw. Never build a mesh on a cut.
  async prepareCloseups(rigs) {
    this.stage = new T.Group();
    this.scene.add(this.stage);
    const figures = new Map();
    for (const rig of rigs) {
      if (!rig.full?.steps) continue;
      const id = rig.unit.id;
      if (!figures.has(id)) {
        const root = model(id, 2);
        root.rotation.order = 'YXZ';
        figures.set(id, root);
        this.stage.add(root);
        await yieldBetweenRigs();
      }
      rig.closeup = figures.get(id);
    }
    this.motion = {};
  }

  begin(focal, distance, light, next, tick = 0, live) {
    this.live = live;
    this.tick = tick;
    this.next = next;
    this.seconds = (tick - 1) / 20;
    this.substep = tick - Math.floor(tick);
    this.air.sun.value.subVectors(light.position, light.target.position).normalize();
    this.air.density.value = this.scene.fog.density;
    this.haze = focal * this.scene.fog.density;
    this.light = light;
    this.shadowLimit = focal / (3.2 * distance + 6);
    this.scuffs = this.map.count = this.contacts.count = this.n = this.close.length = 0;
    for (const b of this.batches) {
      b.count = 0;
      b.near = false;
    }
  }

  dot(rig, x, y, z, pixels) {
    const size = Math.max(1.15, pixels * (rig.lift ? 0.84 : 0.73));
    write4(this.map, x, y, z, rig.side ? -size : size);
  }

  add(rig, id, pose, floor, pixels, tick, subject, radial) {
    const { x, z } = pose;
    write4(this.contacts, x, floor + 0.009, z, rig.unit.span * (rig.lift ? -1.26 : 0.89));
    if (rig.hero) {
      this.heroes.show(rig, tick);
      return;
    }
    if (!this.next) this.seconds = (tick - 1) / 20;
    if (subject || pixels > 148) {
      const slot = (this.portraits[this.close.length] ??= {});
      Object.assign(slot, pose, {
        rig,
        id,
        pixels,
        tick,
        radial: subject ? 0 : radial,
        score: subject ? Infinity : pixels / (0.25 + radial),
      });
      this.close.push(slot);
    } else this.march(rig, pose, pixels, id);
  }

  march(rig, pose, pixels, id, portrait = false) {
    const { x, z, base, yaw, pitch, roll, speed, phase, fireAge } = pose;
    // The following worker snapshot is already available for interpolation.
    // Start the strike before release instead of snapping to its apex.
    const incoming = rig.infantry && this.next?.[12 * id + 8] === 0 && fireAge > 1;
    const attack = incoming ? ease(this.substep) : Math.max(0, 1 - fireAge * (rig.infantry ? 0.159 : 0.24));
    // Haze removes the contrast of fine details before they reach the
    // horizon. Leave foreground meshes at their native pixel thresholds.
    const fogDepth = (rig.unit.span * this.haze) / pixels;
    const level = portrait
      ? cutoffs.length
      : tier(pixels / (1 + 0.58 * Math.max(0, fogDepth * fogDepth - 0.09)));
    const group = rig.ranks[level];
    // The light covers a neighborhood around the camera target. Skip
    // whole batches beyond it rather than rasterizing distant ranks twice.
    if (pixels > this.shadowLimit * rig.unit.span) group.near = true;
    if (rig.drives && pixels > 32 && speed > 0.12)
      this.effects.trail(rig, pose, level >= 5 ? rig.full.drives : rig.drives);
    const a = group.rows.array,
      i = group.rows.stride * group.count++;
    a[i] = x;
    a[i + 1] = base;
    a[i + 2] = z;
    a[i + 3] = yaw;
    a[i + 4] = pitch;
    a[i + 5] = roll;
    // Mix idle, march and sprint at the same footfall phase. The extra
    // lookup is reserved for transitioning actors near enough to see it.
    const blend = !portrait && !attack && !rig.lift && level >= 3 && speed > 0.02 && speed < 0.98;
    const lane = blend ? Math.floor(speed * 2) * 0.5 : speed;
    // A soldier keeps their stance on promotion to a live portrait.
    const style = rig.full.steps ? stance(id) : 0;
    a[i + 6] = portrait
      ? rig.full.portrait(
          this.n++,
          rig.lift ? (pose.tick - 1) / 20 : strideTime(phase, speed, rig.full.duration),
          speed,
          attack,
          rig.lift ? id * 0.623 : 0,
          style
        )
      : style * clipRows + poseRow(phase, lane, attack);
    a[i + 7] = attack;
    const seed = rig.lift ? 0.5 : (Math.imul(id, 0x9e3779b1) >>> 16) / 65536;
    a[i + 8] = seed;
    a[i + 9] = blend ? 2 * (speed - lane) : 0;
    if (
      this.dust &&
      rig.pace &&
      speed > 0.25 &&
      pixels > 82 &&
      this.scuffs < scuffLimit &&
      (pixels > 148 || this.scuffs < scuffLimit - 56)
    )
      this.scuffs += footfall(this.dust, rig, pose, pixels, seed, style);
    if (!rig.infantry) return;
    if (attack && speed > 0.12 && !portrait) a[i + 9] = -1 - style * clipRows - poseRow(phase, speed, 0);
    a[i + 3] += (seed - 0.5) * 0.216 * (1 - 0.71 * speed) * (1 - attack);
    a[i + 10] = pixels > 20 ? glance(this.seconds, seed, speed) * (1 - attack) : 0;
    a[i + 11] = this.seconds * 7.7 + seed * 3.7 + x * 0.66 + z * 0.41;
    if (pixels > 32 && this.effects)
      this.engage(rig, pose, id, a, i, level >= 5 ? rig.full.combat : rig.combat, incoming, style);
  }

  engage(rig, pose, id, a, i, combat, incoming, style) {
    const { x, z, yaw, speed, fireAge, phase } = pose;
    const { live, effects } = this;
    // The packed roster stores one-based rows, with focus at offset two.
    const focus = live?.details[4 * live.order[id] - 2];
    const attack = a[i + 7];
    const contact = effects.hits?.[id];
    const age = contact ? this.tick - contact : Infinity;
    const reacting = age > -2.5 && age < 6;
    const source = reacting && effects.source?.[id];
    const target = source || focus;
    const angle = target && live ? bearing(live, target, x, z, yaw) : 0;
    if (target && live) {
      a[i + 10] = clamp(angle, -0.61, 0.61) * (1 - attack);
      a[i + 3] = yaw + clamp(angle, -0.17, 0.17) * (1 - attack);
    }
    if (reacting && age > 0) {
      // Short impulse toward the rear of the struck plate, then a
      // smaller counter-movement as the soldier regains balance.
      const u = age / 6;
      const kick = Math.sin(1.5 * Math.PI * u) * (1 - u) * (0.215 - 0.083 * speed);
      a[i + 4] -= Math.cos(angle) * kick;
      a[i + 5] += (Math.sin(angle) + (a[i + 8] - 0.5) * 0.48) * kick;
    }
    // The last sub-tick belongs to the committed stroke. Once a lock
    // exists, use the unit's reload interval to wind up before it.
    const loading = focus && fireAge > rig.interval - 7 && fireAge < rig.interval + 3;
    if ((incoming && loading) || attack === 1) {
      a[i + 6] = combat + 1 + attack;
      // Once loaded, hold both arms on the stroke row and give the legs
      // their own stride. These final rows have no adjacent speed lane.
      a[i + 7] = 0.45 + 0.55 * attack;
      a[i + 9] = speed > 0.12 ? -1 - style * clipRows - poseRow(phase, speed, 0) : 0;
      return;
    }
    if (attack) return;
    if (reacting || loading) {
      const strength = reacting
        ? clamp(age < 0 ? 1 + age / 1.68 : 1 - age / 6, 0, 1)
        : clamp((fireAge - rig.interval + 7) / 6, 0, 1);
      if (strength <= 0) return;
      // The standard upper body mix retains the underlying leg row
      // during a flinch, including the individually solved portrait.
      const rest = a[i + 9] > 0 ? style * clipRows + poseRow(phase, speed, 0) : a[i + 6];
      a[i + 6] = combat + (reacting ? 0 : 1);
      a[i + 7] = strength * 0.45;
      a[i + 9] = -1 - rest;
      if (reacting && pose.id && rig.full.stop) {
        pose.guardYaw = a[i + 3];
        pose.guardWeight = ease(strength);
        effects.blocks.set(id, pose);
      }
    }
  }

  // The batch has already solved recoil, guard, target facing and attack.
  // Hand its last row to the articulated model and retire that instance.
  // Retain the artist's step phase, but let the eyes run on continuous time.
  showCloseup({ rig, phase, speed, id, x, base, z }) {
    const { closeup, unit, infantry, full } = rig;
    const group = rig.ranks.at(-1);
    const a = group.rows.array, i = --group.count * group.rows.stride;
    const seed = a[i + 8], row = a[i + 6], motion = this.motion;
    const guard = infantry && row === full.combat;
    motion.rankStyle = guard ? 'brace' : stance(id);
    motion.prepare = infantry && row === full.combat + 1 ? a[i + 7] / .45 : 0;
    const attack = infantry && row >= full.combat ? Math.max(0, row - full.combat - 1) : a[i + 7];
    const scale = unit.span * (.956 + .088 * seed);
    closeup.position.set(x, base, z);
    closeup.rotation.set(a[i + 4], a[i + 3], a[i + 5]);
    closeup.scale.setScalar(scale);
    if (infantry) {
      closeup.scale.x *= 1 + (.16 * (seed * 9 % 1) - .08) * (1 - a[i + 7]);
      closeup.userData.animate(this.seconds, speed, attack, seed, 0, motion, phase * 2 * Math.PI);
      closeup.userData.sockets.head.rotation.y += a[i + 10];
    } else {
      closeup.userData.animate(strideTime(phase, speed, full.duration), speed, attack, 0, 0, motion);
    }
    this.stage.add(closeup);
    closeup.updateMatrixWorld(true);
  }

  // Match the YXZ basis and individual scale in field-armor's posture().
  posedBounds({ rows, span, bounds }, i) {
    const { array, stride } = rows;
    const k = i * stride;
    const x = array[k], y = array[k + 1], z = array[k + 2];
    const yaw = array[k + 3], pitch = array[k + 4], roll = array[k + 5];
    const scale = span * (0.956 + 0.088 * array[k + 8]);
    const { min, max } = bounds, out = this.bounds;
    if (pitch === 0 && roll === 0) {
      const c = Math.cos(yaw) * scale, s = Math.sin(yaw) * scale;
      out.min.set(boxEdge(min, max, c, 0, s) + x, scale * min.y + y, boxEdge(min, max, -s, 0, c) + z);
      out.max.set(boxEdge(max, min, c, 0, s) + x, scale * max.y + y, boxEdge(max, min, -s, 0, c) + z);
    } else {
      this.angles.set(pitch, yaw, roll);
      const m = this.transform.makeRotationFromEuler(this.angles).scale(this.scale.setScalar(scale)).elements;
      out.min.set(
        boxEdge(min, max, m[0], m[4], m[8]) + x,
        boxEdge(min, max, m[1], m[5], m[9]) + y,
        boxEdge(min, max, m[2], m[6], m[10]) + z
      );
      out.max.set(
        boxEdge(max, min, m[0], m[4], m[8]) + x,
        boxEdge(max, min, m[1], m[5], m[9]) + y,
        boxEdge(max, min, m[2], m[6], m[10]) + z
      );
    }
    // Include roundoff in both the Float32 palette and world projection.
    return out.expandByScalar(0.005);
  }

  casts(group) {
    const { rows, count, depth } = group;
    const { array, stride } = rows;
    const volume = this.light.shadow.getFrustum();
    const sphere = this.envelope;
    // Leave a second span for weapon, gait and cloth outside the rest pose.
    sphere.radius = 2 * group.span;
    let kept = 0;
    for (let i = 0; i < count; i++) {
      sphere.center.fromArray(array, i * stride);
      if (!volume.intersectsSphere(sphere)) continue;
      if (group.bounds && !volume.intersectsBox(this.posedBounds(group, i))) continue;
      if (!depth) return true;
      // Until a hole opens in the caster list, the color stream already
      // contains the correct prefix. Allocate a separate stream only then.
      if (!group.casters && kept !== i) {
        group.casters = rankRows(depth, rows.count);
        if (kept) group.casters.array.set(array.subarray(0, kept * stride));
      }
      if (group.casters) group.casters.copyAt(kept, rows, i);
      kept++;
    }
    if (!kept) return false;
    depth.instanceCount = kept;
    if (group.casters) {
      group.casters.updateRange.count = kept * stride;
      group.casters.needsUpdate = true;
    }
    return true;
  }

  // The broad projection also admits aircraft above a low camera's frame.
  // Compact only the color stream. An offscreen unit can still cast a shadow.
  crop(group) {
    const { rows, count, depth } = group;
    const { array, stride } = rows;
    let kept = 0;
    for (let i = 0; i < count; i++) {
      if (!this.view.intersectsBox(this.posedBounds(group, i))) {
        if (group.body.castShadow && !group.casters && i < depth.instanceCount) {
          group.casters = rankRows(depth, rows.count);
          group.casters.array.set(array.subarray(0, depth.instanceCount * stride));
        }
        continue;
      }
      if (kept !== i) rows.copyAt(kept, rows, i);
      kept++;
    }
    group.count = kept;
  }

  // Keep the live rows unique across roles sharing an airframe. Assign
  // them first to the subject and then the largest figures near center.
  finish(shadows, projection) {
    if (projection) this.view.setFromProjectionMatrix(projection);
    this.close.sort((a, b) => b.score - a.score);
    if (this.stage?.children.length) this.stage.clear();
    let featured;
    for (const slot of this.close) {
      const portrait = this.n < portraitCount;
      this.march(slot.rig, slot, slot.pixels, slot.id, portrait);
      // One readable foreground actor at a time. Separate enter and exit
      // distances prevent a walking subject from switching every step.
      if (
        portrait && !featured && slot.rig.closeup && slot.radial < 0.64 &&
        slot.pixels >= (slot.id === this.featured ? 336 : 440)
      ) {
        this.showCloseup(slot);
        featured = slot.id;
      }
    }
    this.featured = featured;
    if (shadows) {
      // Three updates the frustum at shadow draw time. A camera cut can
      // move the entire light volume before this frame's batch selection.
      const light = this.light;
      light.updateMatrixWorld();
      light.target.updateMatrixWorld();
      light.shadow.updateMatrices(light);
    }
    submit(this.map, 4);
    submit(this.contacts, 4);
    for (const b of this.batches) {
      b.body.castShadow = shadows && b.near && this.casts(b);
      if (projection && b.bounds && b.count && (b.depth || !b.body.castShadow)) this.crop(b);
      submit(b, b.rows.stride);
    }
  }
}
