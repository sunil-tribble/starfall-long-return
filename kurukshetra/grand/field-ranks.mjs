// Full rigs animate in close portraits. Contracted armor keeps the moving
// ranks 3D and the map paints one point per individual at orbital scale.
import { portraitTexture } from '../models/faces.mjs';
import { material, surfaces, batch, contacts } from './field-armor.mjs';
import { troopPace, footfall, scuffLimit } from './field-footfalls.mjs';
import { clipGeometry, clipRows, rankStyles, poseRow, strideTime } from './field-palette.mjs';
const T = globalThis.THREE;
const portraitCount = 3;
const cutoffs = [10, 20, 44, 96, 188, 286];
function tier(pixels) {
  for (let i = 0; i < cutoffs.length; i++) if (pixels < cutoffs[i]) return i;
  return cutoffs.length;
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
  body.visible = count > 0;
  if (!count) return;
  rows.updateRange.count = count * stride;
  rows.needsUpdate = true;
  if (body.isPoints) body.geometry.setDrawRange(0, count);
  else body.geometry.instanceCount = count;
}

export class Ranks {
  constructor(scene, capacity, effects) {
    this.effects = effects;
    this.scene = scene;
    this.air = { density: { value: 0 }, mist: { value: scene.fog.color }, sun: { value: new T.Vector3() } };
    this.map = overview(scene, capacity, this.air);
    this.contacts = contacts(scene, capacity, this.air);
    this.batches = [];
    this.close = [];
    this.portraits = [];
  }

  async prepare(rigs, heroes) {
    this.heroes = heroes;
    const hardware = new Map();
    for (const rig of rigs) {
      const id = rig.unit.id;
      if (rig.unit.kind === 0) {
        heroes.prepare(rig);
        if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
        continue;
      }
      let levels = hardware.get(id);
      if (!levels) {
        levels = surfaces(
          clipGeometry(id, 0, rig.side, 0, true),
          clipGeometry(id, 1, rig.side, portraitCount, true),
          cutoffs.at(-1)
        );
        hardware.set(id, levels);
        if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      }
      const low = levels[4].userData,
        high = levels.at(-1).userData;
      let faces = high.portraits;
      if (faces && high.palette.userData.landmarks) {
        // Vary the foot soldiers within their own army, including both
        // reserve portraits even when the opening formation omits a role.
        faces = ['02', '03', '05', '08'].map(role => portraitTexture(id[0] + role));
      } else if (faces) {
        faces = faces.slice();
        while (faces.length < 4) faces.push(faces[0]);
      }
      const paint = material(rig, this.air, haze, low.palette);
      const full = material(rig, this.air, haze, high.palette, faces);
      rig.ranks = levels.map((surface, i) =>
        batch(this.scene, surface, rig.count, i >= 5 ? full : paint, i >= 4)
      );
      rig.infantry = Boolean(low.palette.userData.landmarks);
      // Prologue actors have no simulation chassis or combat dust.
      if (high.steps && rig.unit.kind) rig.pace = troopPace(rig);
      rig.muzzle = high.muzzle;
      rig.drives = low.drives;
      rig.full = high;
      this.batches.push(...rig.ranks);
    }
  }

  begin(focal, distance, light, next, tick = 0) {
    this.next = next;
    this.seconds = (tick - 1) / 20;
    this.substep = tick - Math.floor(tick);
    this.air.sun.value.subVectors(light.position, light.target.position).normalize();
    this.air.density.value = this.scene.fog.density;
    this.haze = focal * this.scene.fog.density;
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
    const attack = incoming
      ? this.substep * this.substep * (3 - 2 * this.substep)
      : Math.max(0, 1 - fireAge * (rig.infantry ? 0.159 : 0.24));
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
    const style = rig.full.steps ? (Math.imul(id ^ (id >>> 7), 0x7feb352d) >>> 13) % rankStyles : 0;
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
    if (rig.infantry) {
      if (pixels > 20 && this.effects?.hits) {
        const contact = this.effects.hits[id];
        const age = (this.seconds * 20 + 1 - contact) / 5;
        if (contact && age > 0 && age < 1) {
          const f = Math.sin(Math.PI * age) * (1 - age) * (0.15 - 0.06 * speed);
          a[i + 4] -= f;
          a[i + 5] += (seed - 0.5) * f;
        }
      }
      a[i + 3] += (seed - 0.5) * 0.216 * (1 - 0.71 * speed) * (1 - attack);
      if (attack && speed > 0.12 && !portrait) a[i + 9] = -1 - style * clipRows - poseRow(phase, speed, 0);
      // Short independent looks punctuate forward focus. Drive flutter by
      // world wind and time, so an idle cloak never stops in mid-fold.
      const t = this.seconds,
        glance = Math.sin(t * (1.02 + seed * 0.47) + seed * 29);
      const scan = Math.max(0, Math.abs(glance) * 4 - 3);
      a[i + 10] = glance * scan * scan * (3 - 2 * scan) * (0.37 - 0.17 * speed) * (1 - attack);
      a[i + 11] = t * 7.7 + seed * 3.7 + x * 0.66 + z * 0.41;
    }
  }

  // Keep the live rows unique across roles sharing an airframe. Assign
  // them first to the subject and then the largest figures near center.
  finish(shadows) {
    this.close.sort((a, b) => b.score - a.score);
    for (const slot of this.close) {
      this.march(slot.rig, slot, slot.pixels, slot.id, this.n < portraitCount);
    }
    submit(this.map, 4);
    submit(this.contacts, 4);
    for (const b of this.batches) {
      submit(b, b.rows.stride);
      b.body.castShadow = shadows && b.near;
    }
  }
}
