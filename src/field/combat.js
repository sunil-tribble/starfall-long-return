import { sternWash } from './contact.js';
import { wrecks, burn } from './salvage.js';
import { height, shallows } from './terrain.js';
import { motionIndex, poseWindow, unitMotion, shotActors, tracked } from './motion.js';
import { particles, lightCount } from './particles.js';

const T = globalThis.THREE;
const { lengths } = globalThis.StarfallRoster;
const limit = (x) => Math.max(0, Math.min(1, x));
const heavyShot = (shot) => {
  const kind = shot.from?.[1] ?? 8;
  return kind === 8 || kind === 9 || kind === 3;
};
// A long ballistic flight plus the first skid stays live even when
// another recorded hit supersedes its old scorch in the same cell.
const plateTicks = 12;
const phaseNoise = (t) => Math.sin(t * 0.24) * 2;
const vec = new T.Vector3(),
  end = new T.Vector3(),
  piece = new T.Object3D();
const teamHeat = [0x47c7ff, 0xff5924],
  teamCore = [0xd2f8ff, 0xffeda1];
const corona = [0x0f97ff, 0xff3109];
const coals = new T.Color(0xff2805);
const hash = (k) => {
  const x = Math.sin(k * 126.34) * 35387.12;
  return x - Math.floor(x);
};

function place(batch, x, y, z, rx, ry, rz, sx, sy, sz, heat = 0, paint = 0) {
  piece.position.set(x, y, z);
  piece.rotation.set(rx, ry, rz, 'YXZ');
  piece.scale.set(sx, sy, sz);
  piece.updateMatrix();
  if (batch.count >= batch.instanceMatrix.count) return;
  batch.geometry.attributes.tear?.setXY(batch.count, heat, paint);
  batch.setMatrixAt(batch.count++, piece.matrix);
}

// Only wrecks with their own geometry receive a heated seam. A building's
// shell shares its geometry with the intact building and must stay cold.
function bindRupture(batch, span, turbulence) {
  const wound = new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count * 4), 4);
  batch.geometry.setAttribute('wound', wound.setUsage(T.DynamicDrawUsage));
  batch.material.onBeforeCompile = (shader) => {
    shader.uniforms.hullSpan = { value: span };
    shader.uniforms.oxide = turbulence;
    shader.vertexShader =
      'uniform float hullSpan; attribute vec4 wound; varying vec4 rupture;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 gap=(position-wound.xyz)/hullSpan;
        rupture=vec4(wound.w<0. ? gap.zyx : gap,abs(wound.w)-1.);`,
      );
    shader.fragmentShader =
      'uniform sampler2D oxide; varying vec4 rupture;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // The hot line remains in bind space through the fall. Its two
        // broken lips cool inward and leave oxidized metal in the opening.
        vec3 local=rupture.xyz;
        vec3 grain=texture2D(oxide,local.xz*1.09+local.y*vec2(.79,-.93)).rgb;
        float distanceToVent=length(local*vec3(1.18,.81,.63));
        float fold=sin(local.z*39.+local.y*14.)*.026+(grain.x-.5)*.147;
        float cut=abs(local.x+.31*local.y+fold);
        float rim=abs(cut-.081-.023*sin(local.z*29.));
        float edge=1.-smoothstep(.008,.033,min(cut,rim));
        float nearVent=1.-smoothstep(.124,.421,distanceToVent);
        float crust=(1.-smoothstep(.059,.235,cut))*nearVent;
        diffuseColor.rgb*=1.-.79*crust;
        // Dark islands of scale split up the bright lips. Recesses stay
        // liquid longer, so the last red grains disappear independently.
        float heat=rupture.w*nearVent;
        float melt=smoothstep(.63,.97,grain.y+.32*grain.b+.24*edge+.29*heat-.52*cut);
        float core=heat*melt*(.59+.59*edge);
        totalEmissiveRadiance+=vec3(.28,.009,.001)*heat*crust+
          vec3(4.11,1.19*core*core,.081*core*core)*core;`,
      );
  };
}

export class BattleEffects {
  constructor(scene, roster, shadow) {
    this.roster = roster;
    this.stream = particles(scene, shadow);
    Object.assign(this, wrecks(scene, roster));
    const { turbulence } = this.stream.hot.mesh.material.uniforms;
    for (const hull of this.hulk) bindRupture(hull, lengths[8], turbulence);
    for (const [kind, body] of Object.entries(this.remains)) bindRupture(body, lengths[kind], turbulence);
    bindRupture(this.tank, lengths[3], turbulence);
    bindRupture(this.cruiser, lengths[9], turbulence);
    // Stable light count keeps Three from relinking every surface on a volley.
    this.lamps = Array.from({ length: lightCount }, () => {
      const lamp = new T.PointLight(0xff7124, 0, 2.7, 2);
      scene.add(lamp);
      return lamp;
    });
    this.deaths = new WeakMap();
  }
  begin(catalog, surface = height, rain = 0) {
    const ground = catalog?.ground === undefined ? surface : () => catalog.ground;
    for (const stream of Object.values(this.stream)) {
      stream.count = 0;
      stream.ground = ground;
    }
    for (const batch of this.solids) batch.count = 0;
    this.camera = null;
    // Tracks are written before the impact pass. Both sample the same
    // weather, including the first frame after a mission or camera cut.
    this.rain = rain;
    this.spill = 1;
    this.stream.smoke.sun.set(0, 1, 0);
    for (const lamp of this.lamps) lamp.intensity = lamp.userData.priority = 0;
  }
  finish() {
    this.stream.smoke.illuminate(this.lamps);
    for (const stream of Object.values(this.stream)) stream.flush();
    const tear = this.fragments.geometry.attributes.tear;
    if (this.fragments.count) {
      tear.updateRange.count = this.fragments.count * 2;
      tear.needsUpdate = true;
    }
    for (const b of this.solids) {
      b.visible = !!b.count;
      if (b.count) {
        const wound = b.geometry.attributes.wound;
        if (wound) {
          wound.updateRange.count = b.count * 4;
          wound.needsUpdate = true;
        }
        b.instanceMatrix.updateRange.count = b.count * 16;
        b.instanceMatrix.needsUpdate = true;
      }
    }
  }
  light(x, y, z, power, size, color = 0xff7124, cooling = 0) {
    // Nearby off-camera events still supply particles. Reserve the three
    // surface lights for bursts whose spill reaches this particular view.
    let priority = power;
    if (this.camera) {
      vec.set(x, y, z).project(this.camera);
      const edge = Math.max(Math.abs(vec.x), Math.abs(vec.y));
      if (vec.z > 1 || vec.z < -1 || edge > 1.4) return;
      priority *= 1 - 0.49 * edge * edge;
    }
    let lamp = this.lamps[0];
    // Multiple hits at a breach compete for one emitter. Keep the strongest
    // source there so the next wreck still lights its own patch of ground.
    vec.set(x, y, z);
    for (const l of this.lamps) {
      if (l.intensity && l.position.distanceToSquared(vec) < 0.45) {
        lamp = l;
        break;
      }
      if (l.userData.priority < lamp.userData.priority) lamp = l;
    }
    if (lamp.userData.priority >= priority) return;
    lamp.userData.priority = priority;
    lamp.color.setHex(color).lerp(coals, cooling);
    lamp.position.set(x, y, z);
    lamp.distance = size;
    lamp.intensity = power;
  }
  engine(hull, span, jets, side, speed, phase, parked) {
    const { hot } = this.stream;
    for (const jet of jets) {
      vec.copy(jet).applyMatrix4(hull);
      if (parked) {
        const power = 0.81 + 0.12 * Math.sin(phase * 0.16 + jet.x);
        hot.write(vec.x, vec.y, vec.z, span * 0.26, span * 0.26, teamHeat[side], power);
        continue;
      }
      const len = 0.061 + speed * 0.163 + 0.013 * Math.sin(phase * 2 + jet.x);
      end.copy(jet);
      end.z -= span * len;
      end.applyMatrix4(hull);
      hot.write(vec.x, vec.y, vec.z, span * 0.3, span * 0.3, teamHeat[side], 1.12);
      hot.line(vec.x, vec.y, vec.z, end.x, end.y, end.z, span * 0.135, teamHeat[side], 1.29);
      hot.line(vec.x, vec.y, vec.z, end.x, end.y, end.z, span * 0.055, teamCore[side], 1.35);
    }
  }
  trail(unit, body, speed, tick, span, high, history) {
    const [id, kind, , px, pz, hp, max] = unit;
    const { smoke, hot, marks } = this.stream;
    const height = marks.ground;
    let film = 0;
    if (tracked(kind)) {
      // Walk forward through the shared replay window. Water drains from
      // the lugs over 24 ticks, then the last wet imprint dries over 48.
      const past = history.replay && (history.wash ??= []);
      let a, b, wake;
      let soaked = Infinity;
      let distance = 0;
      for (let i = past ? -65 : 0; i <= 10; i++) {
        const row =
          i >= 0
            ? history.rows[Math.min(i, 9)]
            : (past[-i] ??= motionIndex(history.replay.get(Math.floor(tick) + i - 9)));
        const p = row?.live.get(id);
        if (!p) {
          a = undefined;
          soaked = Infinity;
          continue;
        }
        // Anchor every other live sample to a fixed tick. Reconstructing
        // the spacing from the moving tip would slide the entire trail.
        if (i < 10 && row.steering && row.t % 2) continue;
        const x = i === 10 ? body.elements[12] : p[3] / 100;
        const z = i === 10 ? body.elements[14] : p[4] / 100;
        if (a === undefined) {
          a = x;
          b = z;
          continue;
        }
        // Replay history repeats parked hulls for up to 75 ticks.
        if (x === a && z === b) continue;
        const gap = Math.hypot(a - x, b - z);
        if (gap <= 0.09) continue;
        const cx = (a + x) / 2,
          cz = (b + z) / 2;
        const angle = Math.atan2(x - a, b - z);
        a = x;
        b = z;
        const ticks = Math.max(0, 9 - i) + history.alpha;
        const ground = height(cx, cz);
        const wet = shallows(cx, cz, ground);
        if (wet) {
          soaked = ticks;
          distance = 0;
        } else distance += gap;
        const water = limit((24 - soaked + ticks) / 8) * limit(1 - distance / (2.7 * span));
        if (ticks >= 48 || (ticks >= 24 && !water)) continue;
        const age = ticks / 10;
        const seed = id + row.t;
        if ((kind === 3 || kind === 8) && age < 0.68) {
          const radius = span * (0.34 + 1.19 * age);
          const spray = wet || water ? 1 : this.rain;
          const bank = 0.37 * span * Math.sin(1.8 * seed);
          // Heavy drops fall out of the spray close to the running gear.
          // Dry fines roll off the shoulders of the track at different rates.
          smoke.write(
            cx + 0.18 * age + bank * Math.cos(angle),
            ground + 0.04 + (0.21 - 0.11 * spray) * age,
            cz + bank * Math.sin(angle) - 0.09 * age,
            radius * 1.41,
            radius * (0.79 - spray * 0.24),
            wet || water ? 0x9bc8c5 : this.rain ? 0x80959e : 0xab927a,
            (0.61 - 0.31 * this.rain) * Math.min(0.47, gap) * Math.max(0, 1 - age * 1.5),
            1,
            seed,
            age,
            id * 0.62,
          );
        }
        // Stern foam and newly planted wet lugs coexist across the lip.
        if (ticks < 24) {
          const wx = cx - 0.43 * span * Math.sin(angle);
          const wz = cz + 0.43 * span * Math.cos(angle);
          const level = height(wx, wz);
          if (shallows(wx, wz, level))
            (wake ??= []).push([wx, level, wz, span, gap, angle, seed, ticks, !wet]);
          else if (wet) (wake ??= []).push([cx, ground, cz, span, gap, angle, seed, ticks, false]);
        }
        if (wet || (!water && age >= 1)) continue;
        const r = 0.16 * span;
        const sx = (height(cx + r, cz) - height(cx - r, cz)) / (2 * r);
        const sz = (height(cx, cz + r) - height(cx, cz - r)) / (2 * r);
        const contact = limit((0.6 - Math.max(Math.abs(sx), Math.abs(sz))) * 4);
        const stain = water * (1 - (ticks / 48) ** 2);
        const width = span * (kind === 3 ? 0.56 : 0.82);
        marks.write(
          cx,
          ground + 0.011,
          cz,
          width,
          gap * 1.33,
          water ? 0x020e12 : 0x110f0e,
          Math.max(0.39 * (1 - age), 0.94 * stain) * contact,
          6,
          seed,
          gap * 51,
          angle,
          sx,
          sz,
        );
        // One irregular glint along a wet cleat. The broken meniscus
        // disappears sooner than the dark stain left in the stone.
        if (stain > 0.16 && marks.count < marks.cap * 0.8) {
          const side = (hash(seed) < 0.5 ? -1 : 1) * width * (0.29 + 0.09 * hash(seed + 3));
          const tx = cx + side * Math.cos(angle),
            tz = cz + side * Math.sin(angle);
          const y = height(tx, tz);
          if (!shallows(tx, tz, y))
            marks.write(
              tx, y + 0.012, tz, width * 0.29, gap * 0.85,
              0xaccfd5, 0.76 * (stain - 0.16) * contact, 10, seed, 0, angle, sx, sz,
            );
        }
      }
      // Water in the recesses of a skirt outlasts the foam. Sample the
      // same replay history as the trail, so a backwards seek also dries it.
      film = limit(1 - soaked / 48);
      // Prioritize fresh stern spray when the shared stream fills.
      if (wake) for (let i = wake.length - 1; i >= 0; i--) sternWash(this.stream, ...wake[i]);
    }
    if (tracked(kind) && speed > 0.045) {
      const before = history.rows[8]?.live.get(id);
      const pastX = (before?.[3] ?? px) / 100,
        pastZ = (before?.[4] ?? pz) / 100;
      vec.set(0, 0.06, -0.32 * span).applyMatrix4(body);
      const f = 0.23 + 0.07 * Math.sin(tick * 0.37 + id);
      const w = (0.53 + 0.38 * speed) * span;
      const foam = shallows(vec.x, vec.z);
      const spray = foam ? 1 : this.rain;
      smoke.write(
        vec.x + (pastX - vec.x) * f,
        vec.y + 0.045 - 0.023 * spray,
        vec.z + (pastZ - vec.z) * f,
        w,
        w * (0.62 - 0.28 * spray),
        foam ? 0xc3edea : this.rain ? 0x92a6ae : 0xbfa182,
        speed * (0.52 - 0.21 * this.rain),
        1,
        id,
        phaseNoise(tick),
        id,
      );
    }
    const damage = limit((0.35 - hp / max) * 3.9);
    if (!damage) return film;
    vec.set((hash(id) - 0.5) * span * 0.37, high * 0.73, -0.22 * span).applyMatrix4(body);
    const flicker = 0.84 + 0.14 * Math.sin(id + tick * 1.05) + 0.08 * Math.cos(tick * 0.37 + id * 2.8);
    if (damage > 0.58) {
      const w = (damage - 0.5) * 0.71 * span * flicker;
      hot.write(vec.x, vec.y + 0.01, vec.z, w, w * 1.21, 0xffd17b, 0.86, 2, id, phaseNoise(tick));
      hot.write(vec.x, vec.y, vec.z, w * 1.83, w * 1.83, 0xff5718, 0.69);
    }
    for (let i = 0; i < 3; i++) {
      const f = (tick * 0.087 + hash(id) + i / 3) % 1;
      const w = span * (0.21 + f * 0.7);
      const factor = damage * Math.sin(f * Math.PI) * 0.56;
      smoke.write(
        vec.x + f * (0.39 + 0.12 * Math.sin(id)),
        vec.y + f * span * 0.56,
        vec.z - 0.13 * f,
        w,
        w * 1.16,
        0x383641,
        factor,
        1,
        id + i,
        f,
        id + f,
      );
    }
    return film;
  }
  discharge(ax, ay, az, bx, by, bz, side, seed, tick, power, range) {
    const { hot } = this.stream;
    const dx = bx - ax,
      dz = bz - az;
    const length = Math.max(0.01, Math.hypot(dx, dz));
    const scale = Math.min(1.26, length * 0.52 + 0.13);
    const color = corona[side];
    const phase = seed * 29 + tick * 2.7;
    const bow = Math.sin(seed * 36) * 0.18;
    // Choose once from the recorded range so motion never changes the
    // number of joints or relocates a fork during a live discharge.
    const steps = Math.max(11, Math.min(22, Math.ceil(5 + range * 3.6)));
    let x = ax,
      y = ay,
      z = az;
    // One current path between the two sampled sockets. Fine fluctuations
    // travel along the arch while the two corona forks die out in midair.
    for (let i = 1; i <= steps; i++) {
      const u = (i + (i < steps ? 0.74 * (hash(seed + i * 13) - 0.5) : 0)) / steps;
      const envelope = 4 * u * (1 - u) * scale;
      const wave = Math.sin(phase - u * 11.6);
      const lateral = envelope * (bow + 0.067 * wave + 0.124 * (hash(seed + i) - 0.5));
      const lift =
        envelope * (0.151 + 0.052 * Math.sin(phase * 1.3 - u * 15) + 0.104 * (hash(2 * seed + i) - 0.5));
      const px = ax + dx * u + (dz / length) * lateral;
      const py = ay + (by - ay) * u + lift;
      const pz = az + dz * u - (dx / length) * lateral;
      const surge = (0.5 + 0.5 * Math.cos(phase * 2.1 - u * 8.8)) ** 4;
      const width = (0.178 + 0.061 * surge) * (0.81 + 0.19 * scale);
      hot.line(x, y, z, px, py, pz, width, color, power * (0.79 + 0.28 * surge), 8);
      if (i === Math.round(steps * 0.27) || i === Math.round(steps * 0.67)) {
        const sign = u < 0.5 ? 1 : -1;
        let fx = px,
          fy = py,
          fz = pz;
        for (let j = 1; j <= 4; j++) {
          const reach = j * (0.084 + wave * 0.023) * scale;
          const bend = sign * reach + 0.042 * Math.cos(phase + j * 3.8);
          const qx = px + (dx * reach + dz * bend) / length;
          const qy = py + reach * 0.52 + 0.059 * Math.sin(phase + j * 2.6);
          const qz = pz + (dz * reach - dx * bend) / length;
          hot.line(fx, fy, fz, qx, qy, qz, 0.142 - j * 0.017, color, power * (0.91 - j * 0.17), 8);
          fx = qx;
          fy = qy;
          fz = qz;
        }
      }
      x = px;
      y = py;
      z = pz;
    }
    const mx = (ax + bx) * 0.5,
      mz = (az + bz) * 0.5;
    // Allow the cooler corona to read through warm dust without
    // overexposing the narrow white filament.
    const spill = power * (side || shallows(mx, mz, hot.ground(mx, mz)) ? 1 : 1.42);
    hot.project(mx, mz, 1.54, length + 1.2, color, 0.22 * spill, 7, 0, 0, Math.atan2(-dx, dz));
    hot.write(mx, (ay + by) * 0.5 + 0.15, mz, 1.42, 1.42, color, 0.27 * spill);
    hot.write(bx, by, bz, 0.63, 0.63, color, 0.67 * spill);
    this.light(mx, (ay + by) * 0.5 + 0.31, mz, 0.92 * spill, 1.86, color);
  }
  volley(shot, t, age, screen, arc) {
    const { x, z, tx, tz, from, to } = shot;
    const { hot } = this.stream;
    const sample = hot.ground;
    const side = from?.[2] ?? 0,
      k = from?.[1] ?? 8;
    const unit = this.roster[k * 2 + side],
      span = lengths[k];
    const target = to ? this.roster[to[1] * 2 + to[2]] : null;
    const dx = tx - x,
      dz = tz - z,
      range = Math.hypot(dx, dz);
    const id = from?.[0] ?? 0,
      seed = hash(id + t);
    const source = screen.get(id),
      contact = screen.get(to?.[0]);
    const pitch = to?.[1] === 9 ? 0.16 : 0;
    const reach = Math.min(range * 0.46, span * (k === 9 ? 0.37 : k === 8 ? 0.455 : 0.32));
    const offset = span * (k === 8 ? 0.072 : k === 9 ? 0.16 : 0) * ((t + id) % 2 ? 1 : -1);
    const ax = source?.tip?.x ?? (source?.x ?? x) + (dx * reach + dz * offset) / range;
    const az = source?.tip?.z ?? (source?.z ?? z) + (dz * reach - dx * offset) / range;
    const ay =
      source?.tip?.y ??
      Math.max(
        sample(ax, az) + 0.095,
        (source?.base ?? sample(x, z) + (k === 9 ? 0.94 : 0) + 0.022) + unit.high * 0.68 + pitch,
      );
    const by = sample(tx, tz) + (to?.[1] === 9 ? 0.94 : 0) + (target?.high ?? 0.42) * 0.74 + 0.04;
    const hitX = contact?.x ?? tx,
      hitZ = contact?.z ?? tz,
      hitY = contact ? contact.base + contact.high * 0.74 : by;
    const size = heavyShot(shot) ? 1 : 0.72;
    const a = age + 0.2 * seed;
    const f = limit(1 - a / 1.32);
    if (arc) {
      const power = limit((1.67 - age) / 1.3) ** 1.34 * (0.93 + 0.07 * Math.cos(seed + age * 7));
      this.discharge(ax, ay, az, hitX, hitY, hitZ, side, hash(id * 73 + to[0]), t + age, power, range);
      hot.write(ax, ay, az, 0.79, 0.79, corona[side], 1.03 * power);
      hot.write(ax, ay, az, 0.29, 0.29, teamCore[side], 2.21 * power);
    } else if (f) {
      const s = Math.min(1, a + 0.38),
        r = limit(s - 0.79 + Math.max(0, a - 0.62) * 1.1);
      const ex = ax + (hitX - ax) * s,
        ey = ay + (hitY - ay) * s,
        ez = az + (hitZ - az) * s;
      const bx = ax + (hitX - ax) * r,
        cy = ay + (hitY - ay) * r,
        bz = az + (hitZ - az) * r;
      hot.line(bx, cy, bz, ex, ey, ez, 0.241 * size, teamHeat[side], f * 1.23);
      hot.line(bx, cy, bz, ex, ey, ez, 0.077 * size, teamCore[side], f * 2.49);
      hot.write(ax, ay, az, 0.87 * size, 0.87 * size, teamHeat[side], 1.22 * f);
      if (k !== 9) hot.project(ax, az, 1.56, 1.56, teamHeat[side], 0.31 * f, 7);
      hot.write(ax, ay, az, 0.39 * size, 0.39 * size, 0xffedbc, f * 2.36);
      hot.write(ex, ey, ez, 0.41 * size, 0.41 * size, teamCore[side], f * 2.03);
    }
  }
  // Secondary contact stays at the landing point while a plate skips on.
  kick(x, y, z, size, seed, t) {
    const { marks, smoke } = this.stream;
    const wet = shallows(x, z, y);
    const w = (0.23 + 0.67 * t) * size;
    const fade = (1 - t) ** 2;
    smoke.write(
      x,
      y + 0.072 + (wet ? 0.26 : 0.13) * t,
      z,
      w,
      w * (wet ? 1.44 : 0.64),
      wet ? 0xddffff : 0xc09b72,
      (wet ? 0.81 : 0.49) * fade,
      1,
      seed * 13,
      t,
      (seed - 0.5) * 0.91,
    );
    if (wet) marks.project(x, z, w * 1.6, w * 1.6, 0xd7ffff, 0.89 * fade, 10, seed * 9, t);
  }
  // Reconstruct a whole flight from the recorded impact. Large panels
  // turn end over end and skid on one corner before the broad face lands.
  eject(x, y, z, dx, dz, age, size, seed, spin, fade, paint = 0) {
    const { hot, marks } = this.stream;
    const sample = marks.ground;
    const panel = paint !== 0;
    const flight = panel ? 6.3 + seed * 2.78 : 4 + seed * 6;
    const j = limit(age / flight);
    const skip = limit((age - flight) / (1.16 + seed * 1.53));
    const landX = x + dx,
      landZ = z + dz;
    const landing = sample(landX, landZ);
    const splash = j === 1 && shallows(landX, landZ, landing);
    // Water absorbs the panel's horizontal momentum. Keep the crown at
    // first contact as the metal rolls below the surface.
    if (splash && skip === 1) return;
    const bounce = splash ? 0 : skip * (1 - skip);
    const drift = j * (1.19 - 0.19 * j) + (splash ? 0 : 0.17 * skip * (1.68 - 0.68 * skip));
    const px = x + dx * drift,
      pz = z + dz * drift;
    const floor = sample(px, pz);
    const lift = size * (panel ? 2.72 + seed * 2.3 : 1.9 + seed * 3.74);
    const py =
      0.021 +
      (j < 1
        ? Math.max(floor, y + (landing - y) * j + j * (1 - j) * lift)
        : splash ? landing - skip * size * 0.31 : floor + bounce * lift * (panel ? 0.14 : 0.084));
    if (j === 1 && skip < 1) {
      this.kick(landX, landing, landZ, size * 1.31, seed, skip);
      if ((panel || seed > 0.41) && !splash) {
        // A plate's first contact sends a short flash along the scrape.
        // The hard flare dies first, leaving its groove to cool in place.
        const flare = (1 - skip) ** 3;
        const reach = size * (panel ? 0.29 : 0.21);
        const sparkY = landing + 0.056;
        hot.write(landX, sparkY, landZ, reach * 2.4, reach * 2.4, 0xff6b11, 1.24 * flare);
        hot.line(
          landX,
          sparkY,
          landZ,
          landX + dx * reach,
          sparkY + reach * seed,
          landZ + dz * reach,
          reach * 0.48,
          0xffc653,
          2.63 * flare,
          9,
        );
      }
    }
    const w = (panel ? 0.192 + 0.089 * seed : 0.044 + 0.12 * seed) * size * fade;
    if (skip && (panel || seed > 0.41) && !shallows(px, pz, floor)) {
      // A skipping plate cuts a short groove from first contact to rest.
      const length = Math.hypot(px - landX, pz - landZ);
      const angle = Math.atan2(pz - landZ, px - landX);
      marks.project(
        (px + landX) / 2,
        (pz + landZ) / 2,
        length + w * 2.12,
        w * 1.72,
        0x160e0b,
        0.86 * fade,
        17,
        seed * 17,
        0,
        angle,
      );
      if (age < 20)
        hot.project(
          landX,
          landZ,
          w * 4.3,
          w * 3.4,
          0xff5719,
          0.63 * limit((20 - age) / 14) ** 2,
          7,
          0,
          0,
          angle,
        );
    }
    const heat = limit(1 - age / (panel ? 18 : 9)) * (0.73 + 0.38 * seed);
    const yaw = Math.atan2(dx, dz) + j * (1.4 + spin * 4.3) + skip * 1.31;
    // Use the panel's local axes for the resting incline. A flat decal
    // against a bank would leave the downhill edge suspended in the air.
    let pitch = 0.12 * seed,
      roll = 0.064 * seed;
    if (panel && skip) {
      const ax = Math.cos(yaw) * w * 0.5,
        az = Math.sin(yaw) * w * 0.5;
      pitch -= Math.atan2(sample(px + az, pz + ax) - sample(px - az, pz - ax), w) * skip;
      roll += Math.atan2(sample(px + ax, pz - az) - sample(px - ax, pz + az), w) * skip;
    }
    const twist = (1 - j) * (seed > 0.5 ? -1 : 1);
    place(
      this.fragments,
      px,
      py,
      pz,
      twist * (6.28 + 5.86 * spin) + pitch + bounce * 2.35,
      yaw,
      twist * (1.7 + 4.33 * seed) + roll + bounce * 1.64,
      w * (panel ? 1.09 + 0.52 * spin : 0.76 + 1.39 * spin),
      w * (panel ? 0.21 : 0.32),
      w * (panel ? 1.14 - 0.64 * spin : 0.55 + 0.54 * seed),
      heat,
      paint,
    );
    if (j < 1) {
      // The glow and brief trail originate on the hot torn corner, so
      // the streak follows the spin instead of painting over the plate.
      vec.set(0.46, 0.18, 0.07).applyMatrix4(piece.matrix);
      hot.write(vec.x, vec.y, vec.z, 0.27, 0.27, 0xff731c, heat * (1 - j) * 1.27);
      if (panel && age > 0.15) {
        const exposure = Math.min(j, 0.071);
        hot.line(
          vec.x - dx * exposure,
          vec.y - (lift * (1 - 2 * j) + floor - y) * exposure,
          vec.z - dz * exposure,
          vec.x,
          vec.y,
          vec.z,
          0.076 * size,
          0xff8b21,
          1.47 * heat * (1 - j),
        );
      }
    }
  }
  strike(shot, t, age, screen, retain = false) {
    const { tx, tz, from, to } = shot;
    const { hot, marks, smoke } = this.stream;
    const seed = hash(t * 73 + (from?.[0] ?? 0) * 19 + tx + tz * 37);
    const heavy = heavyShot(shot);
    const size = heavy ? 1 : 0.72;
    const target = to && this.roster[to[1] * 2 + to[2]];
    const sample = marks.ground;
    const ground = sample(tx, tz);
    const wet = shallows(tx, tz, ground);
    const high = target?.high ?? 0.42;
    const airborne = to?.[1] === 9;
    const fade = retain && !wet && !airborne ? limit((96 - age) / 43) : 0;
    const plate = heavy && to && !airborne && !wet;
    if (age >= 5 && !fade && !(plate && age < plateTicks)) return;
    const altitude = airborne ? 0.94 : target?.hover ? 0.09 : 0;
    const y = ground + altitude + high * 0.86 + 0.04;
    const bearing = Math.atan2(shot.z - tz, shot.x - tx);
    const edge = 0.23 * (to ? lengths[to[1]] : size);
    const dx = Math.cos(bearing) * edge,
      dz = Math.sin(bearing) * edge;
    // A glancing hit skims off one side in a tight fan. A square hit
    // vents upward for longer. Keep these choices stable across seeks.
    const glance = hash(seed * 97);
    const shear = (seed < 0.5 ? -1 : 1) * glance;
    const a = age + seed * 0.14;
    const duration = 3.68 - 1.98 * glance;
    if (fade) {
      // The footprint stays on the struck tile as a surviving hull moves on.
      const cx = tx + dx,
        cz = tz + dz;
      const w = size * (0.84 + 0.68 * seed);
      marks.project(
        cx,
        cz,
        w * 1.22,
        w * 0.81,
        0x1e1714,
        (heavy ? 0.83 : 0.65) * fade * limit(a * 1.82),
        15,
        seed * 17,
        0,
        bearing,
      );
      if (age < 12)
        hot.project(cx, cz, w * 1.55, w * 1.19, 0xff6018, 0.35 * (1 - age / 12) ** 2, 7, 0, 0, bearing);
    }
    // Only the electrical contact follows moving armor. A moving target
    // can outrun the debris and pressure wave from the original strike.
    if (a < duration) {
      const body = screen.get(to?.[0]);
      const px = (body?.x ?? tx) + dx,
        pz = (body?.z ?? tz) + dz;
      const py = body ? body.base + high * 0.9 + 0.025 : y;
      const u = a / duration;
      const peak = 0.12 + 0.33 * seed;
      const flash = limit(1 - Math.abs(a - peak) / (1.04 - 0.31 * glance)) ** 1.61;
      const heat = (1 - u) ** 1.36;
      const tint = wet ? 0xff9424 : glance > 0.62 ? 0xff891b : 0xff5b0c;
      const glow = size * (1.34 + 1.52 * u) * this.spill;
      hot.write(px, py, pz, glow, glow, tint, 0.65 * heat + 0.37 * flash);
      const width = size * (0.47 + 0.49 * glance);
      const ox = width * Math.sin(bearing),
        oz = width * Math.cos(bearing);
      hot.write(
        px + ox * shear * u,
        py + u * size * (0.63 - 0.5 * glance),
        pz - oz * shear * u,
        width,
        size * (1.47 - 0.93 * glance),
        0xffd564,
        1.16 * heat + 0.68 * flash,
        2,
        seed * 12,
        u,
        shear,
      );
      hot.write(px, py, pz, 0.56 * size, 0.56 * size, 0xffee93, 2.05 * flash + 0.49 * heat);
      hot.line(px - ox, py, pz + oz, px + ox, py, pz - oz, 0.135 * size, 0xffd274, flash * glance * 1.78);
      const energy = (heat + 0.86 * flash) * size;
      this.light(px, py + 0.27, pz, 5.21 * energy, 3.85 * size, tint);
      if (!airborne)
        hot.project(px, pz, 3.29 * size, 2.76 * size, tint, (wet ? 0.16 : 0.23) * energy, 7, 0, 0, bearing);
    }
    // The leading chip from a heavy hit is part of the hit unit's armor.
    // Even after another volley claims the scar, finish its first bounce.
    if (plate) {
      const damage = to[6] ? limit(1 - to[5] / to[6]) : 0;
      const angle = bearing + shear * 1.47 + (seed - 0.5) * 0.61;
      const range = 1.14 + 0.81 * glance;
      this.eject(
        tx + dx,
        y,
        tz + dz,
        Math.cos(angle) * range,
        Math.sin(angle) * range,
        age,
        0.74 + 0.37 * damage,
        seed,
        glance,
        fade || limit((plateTicks - age) / 2),
        to[2] ? 1 : -1,
      );
    }
    // The long, fast sparks cool first. Heavier chips tumble down through
    // the spray and lift a small puff of dust at their own landing time.
    const count = age >= 5 ? 1 : Math.round((heavy ? 34 : 21) * (0.56 + 0.44 * seed));
    for (let i = plate ? 1 : 0; i < count; i++) {
      const n = hash(seed * 991 + i),
        chip = i < (heavy ? 3 : 2);
      const life = chip ? 2.11 + n * 1.26 : 1.09 + n * 2.65;
      const u = a / life;
      // Keep the first chip on its actual trajectory through landing. Older
      // impacts reconstruct this one piece without replaying the whole spray.
      const keep = i === 0 && fade;
      if (u >= 1 && !keep && (!chip || a > life + 1.62)) continue;
      // The long splinters fan back off the facing plate. Slower fragments
      // fall around the chassis, breaking the silhouette of a uniform ring.
      const spray = !chip && (i % 2 === 0 || glance > 0.65);
      const angle =
        bearing +
        (spray ? shear * 1.31 + (2.29 - 1.86 * glance) * (hash(seed * 73 + i) - 0.5) : i * 2.399 + 1.37 * n);
      const radius = size * (0.51 + 1.12 * hash(seed * 33 + i)) * (spray ? 0.91 + 0.69 * glance : 0.68);
      const vx = Math.cos(angle) * radius,
        vz = Math.sin(angle) * radius;
      const f = Math.min(1, u);
      const travel = f * (1.63 - 0.63 * f);
      const px = tx + dx + vx * travel,
        pz = tz + dz + vz * travel;
      const floor = sample(px, pz);
      if (u >= 1) {
        if (a < life + 1.62) this.kick(px, floor, pz, size, n, (a - life) / 1.62);
        if (keep && !shallows(px, pz, floor)) {
          const w = size * (0.074 + 0.072 * n) * fade;
          place(this.fragments, px, floor + 0.014, pz, 0.113, bearing + 11, 0.16, w * 1.42, w * 0.31, w);
          marks.project(px, pz, w * 3.18, w * 1.63, 0x170f0c, 0.65 * fade, 4, n * 11, 0, angle);
        }
        continue;
      }
      const lift = size * (0.47 + 2.95 * n * n) * (spray ? 1.41 - glance : 1);
      const py = y + (floor + 0.025 - y) * f * f + lift * f * (1 - f);
      if (chip && plate) {
        const w = (0.057 + n * 0.035) * limit((1 - f) * 8);
        place(this.bolts, px, py, pz, angle + f * 15, bearing + f * 8, angle - f * 7, w, w * 1.19, w);
      } else if (chip) {
        const w = keep ? size * (0.074 + 0.072 * n) : size * (0.053 + 0.039 * n) * limit((1 - f) * 7);
        place(
          this.fragments,
          px,
          py,
          pz,
          angle + f * 8,
          bearing + f * 11,
          angle - f * 4,
          1.29 * w,
          0.43 * w,
          w,
        );
      }
      const tail = Math.min(f, (spray ? 0.23 : 0.127) * (1 - f * 0.61));
      const stride = (1.63 - 1.26 * f) * tail;
      const rise = (lift * (1 - 2 * f) + 2 * f * (floor + 0.025 - y)) * tail;
      const strength = (1 - f) ** 0.71 * (1.71 + 0.96 * n);
      hot.line(
        px - vx * stride,
        py - rise,
        pz - vz * stride,
        px,
        py,
        pz,
        size * (0.053 + 0.061 * n),
        spray ? 0xffcd79 : 0xff7d24,
        strength,
        9,
      );
      if (i % 2 === 0) hot.write(px, py, pz, 0.23 * size, 0.23 * size, 0xff7913, strength * 0.73);
    }
    if (age >= 5) return;
    const dust = limit((a - 0.31) / (wet ? 4.69 : 2.83));
    if (dust > 0 && dust < 1 && !airborne) {
      const w = size * (0.71 + 2.56 * (1 - (1 - dust) ** 3));
      marks.project(
        tx,
        tz,
        w,
        w,
        wet ? 0xd6ffff : 0xd0ad84,
        (wet ? 0.73 : 0.66) * limit(8 * dust) * (1 - dust) ** 1.36,
        10,
        seed * 13,
        dust,
        bearing,
      );
    }
    const u = limit(a / 5);
    const w = size * (0.43 + 1.35 * Math.sqrt(u));
    const soot = limit((a - 0.15) * 2.2) * (1 - u) ** 1.32;
    smoke.write(
      tx + dx + 0.53 * u,
      y + u * size * 0.86,
      tz + dz - 0.31 * u,
      w,
      w * 1.12,
      0x312e30,
      0.56 * soot,
      1,
      seed * 17,
      u,
      bearing + u,
      0.72 * (1 - u) ** 3,
    );
    if (!airborne)
      smoke.write(
        tx + dx,
        ground + 0.145 + 0.17 * u,
        tz + dz,
        w * 1.62,
        w * 0.63,
        wet ? 0x92bfc7 : 0xbe9d76,
        0.56 * soot * dust,
        1,
        seed * 11,
        u,
        seed * 0.49 - 0.24,
      );
  }
  lost(replay, event, t) {
    if (this.deaths.has(event)) return this.deaths.get(event);
    const [, id, x, z] = event;
    const actor = motionIndex(replay.get(t - 1))?.live.get(id);
    const prior = motionIndex(replay.get(t - 2))?.live.get(id);
    const pose = actor ? unitMotion(actor, poseWindow(replay, t - 1)) : null;
    const kind = actor?.[1] ?? 8;
    const lost = {
      x,
      z,
      id,
      kind,
      side: actor?.[2] ?? 0,
      yaw: pose?.yaw ?? id,
      bearing: pose?.bearing ?? id,
      span: lengths[kind],
      fire: burn(id),
      vx: prior ? Math.tanh(x - prior[3] / 100) * 0.34 : 0,
      vz: prior ? Math.tanh(z - prior[4] / 100) * 0.34 : 0,
    };
    this.deaths.set(event, lost);
    return lost;
  }
  blast(lost, age) {
    const { id, kind, span, yaw, vx, vz, fire } = lost;
    const { hot, smoke, marks } = this.stream;
    const progress = 1 - Math.exp(-age * 0.48);
    const x = lost.x + progress * vx,
      z = lost.z + progress * vz;
    const sample = marks.ground;
    const y = sample(x, z);
    const wet = shallows(x, z, y);
    const size = Math.min(span, 1.74);
    const hashId = hash(id);
    const f = limit(age / fire.burst),
      fresh = 1 - f;
    const settle = limit((age - 72) / 45);
    // Separate the initial white flash from the longer amber afterglow.
    // All playback speeds sample the same heat curve at each replay time.
    const flash = (0.59 + 0.34 * hashId) * limit(1 - age / (0.78 + 1.59 * hashId)) ** 2;
    const heat = limit(1 - age / fire.life) ** 1.19;
    const h = kind === 9 ? 0.97 * (1 - limit(age / 11) ** 2) : 0;
    const slopeX = sample(x + 0.5, z) - sample(x - 0.5, z),
      slopeZ = sample(x, z + 0.5) - sample(x, z - 0.5);
    // While the hull falls, only the airborne light reaches the terrain.
    // A projected blast against uneven ground would expose the flat quad.
    const grounded = h === 0;
    // Local +Z is forward. Split vents blow out through opposite flanks,
    // while a single rupture opens along the length of the hull.
    const turning = (hash(id + 1) - 0.5) * 0.73;
    const seam = (fire.split ? 0 : Math.PI / 2) - yaw - turning * (this.remains[kind] ? 3 : 1);
    const alongX = Math.cos(seam),
      alongZ = Math.sin(seam);
    const scarWidth = size * (2.14 + 0.61 * hashId + 0.71 * fire.spread);
    const scarDepth = size * (1.24 + 0.82 * fire.width + 0.61 * (1 - hashId));
    if (grounded)
      marks.write(
        x,
        y + 0.031,
        z,
        scarWidth,
        scarDepth,
        wet ? 0x082028 : 0x1e1714,
        wet ? 0.52 * limit(1 - age / 75) : 0.94 * limit((370 - age) / 120),
        wet ? 4 : 15,
        id,
        fire.split ? 1.13 : 0.68,
        seam,
        slopeX,
        slopeZ,
      );
    if (age > 117) return;
    const variant = Math.floor(hashId * 3);
    const body =
      kind === 8 ? this.hulk[variant] : kind === 3 ? this.tank : kind === 9 ? this.cruiser : this.remains[kind];
    const bodySlot = body?.count;
    const shoulder = (hashId - 0.5) * span * 0.29;
    let hotX = x,
      hotY = y + 0.18 + h,
      hotZ = z;
    if (kind === 8) {
      const lift = (0.09 + 0.07 * hashId) * Math.sin(Math.PI * limit(age / 6));
      place(
        body,
        x,
        y + lift - 0.035 - settle * 0.52,
        z,
        0.073 + lift,
        yaw + turning * progress,
        hashId * 0.37 - 0.185,
        1,
        0.84 + hashId * 0.2,
        1,
      );
      vec.copy(body.userData.breach).applyMatrix4(piece.matrix);
      hotX = vec.x;
      hotZ = vec.z;
      hotY = vec.y + 0.032;
      const j = limit(age / (6 + hashId * 3)),
        flight = j * (1 - j) * (2.5 + hashId * 2.44);
      const drift = variant === 0 ? 0.14 : 0.46 + hashId * 0.31;
      const dx = Math.cos(id) * j * drift,
        dz = Math.sin(id) * j * drift;
      place(
        this.crown,
        x + dx,
        y + flight + 0.04 - 0.19 * j - settle * 0.61,
        z + dz,
        (0.13 + hashId) * j,
        yaw + (1.1 + turning * 6) * j,
        hashId * 2.2 * j,
        0.89,
        0.89,
        0.89,
      );
      const toss = limit(age / (5 + hashId * 4));
      place(
        this.panels,
        x - dx * 0.88,
        y + toss * (1 - toss) * 2.1 - 0.19 * toss - settle * 0.65,
        z + dz * 0.8,
        toss * (0.27 + turning),
        yaw - 2.81 * toss,
        toss * 0.38,
        0.83,
        0.81,
        0.83,
      );
    } else if (kind === 9 || kind === 3) {
      const j = limit(age / 12);
      place(
        body,
        x,
        y + h - 0.066 - 0.59 * settle,
        z,
        j * 0.19,
        yaw + turning * progress,
        j * 0.33,
        1,
        kind === 9 ? 0.7 : 0.8,
        1,
      );
    } else if (kind === 6 || kind === 10) {
      // A Spire folds at the base while its head carries on in the
      // direction it was facing. Larger foundations buckle in place.
      const slot = kind * 2 + lost.side;
      const high = this.roster[slot].high;
      const fall = limit(age / (kind === 6 ? 16 : 10)) ** 2;
      const pitch = 1.41 * fall;
      for (const mesh of this.structures[slot]) {
        if (mesh.userData.top) {
          place(mesh, x, y + 0.13 * fall - settle, z, pitch, lost.bearing, 0.06 * fall, 1, 1, 1);
        } else {
          place(
            mesh,
            x,
            y - high * (0.12 * fall + 0.33 * settle),
            z,
            fall * 0.16,
            yaw,
            turning * fall,
            1,
            1 - 0.76 * fall,
            1,
          );
        }
      }
      hotY = y + high * (0.18 + 0.46 * (1 - fall));
    } else if (body) {
      const j = limit(age / (2.3 + hashId * 2.4));
      const high = this.roster[kind * 2].high;
      const lift = (1 - j) * high * 0.47 + j * (1 - j) * span * 0.49 + span * 0.071;
      const fall = kind === 2 ? 0.27 : hashId < 0.5 ? -1.37 : 1.63;
      place(
        body,
        x,
        y + lift - 0.65 * settle,
        z,
        fall * j,
        yaw + turning * j * 3,
        j * (hashId - 0.5),
        0.92,
        0.91,
        1 - 0.19 * j,
      );
      // Carry the heat source on the upper chassis as the suit falls.
      // At rest a damaged shoulder sits either side of the body axis.
      vec.set(shoulder, high * 0.17, -span * 0.06).applyMatrix4(piece.matrix);
      hotX = vec.x;
      hotY = Math.max(y + 0.11, vec.y + 0.066);
      hotZ = vec.z;
    }
    // Two full plates break off along the opened seam. Smaller chips
    // scatter between them. The whole fan inherits the hull's momentum.
    for (let i = 0; i < 9; i++) {
      const seed = hash(id * 19 + i);
      const panel = i < 2;
      const angle = panel ? seam + i * Math.PI + (seed - 0.5) * 1.14 : id + i * 2.399;
      const range = ((panel ? 1.08 : 0.25) + 1.13 * hash(id * 113 + i)) * size;
      this.eject(
        lost.x,
        y + 0.32 + h,
        lost.z,
        vx + Math.cos(angle) * range,
        vz + Math.sin(angle) * range,
        age,
        size,
        seed,
        hash(id + i),
        1 - settle,
        panel ? (lost.side ? 1 : -1) : 0,
      );
    }
    const cinder = limit((fire.embers - age) / (fire.embers - fire.life)) ** 0.68 * (1 - fresh);
    // When two seams open, the second jet lights later. Sample the same
    // curve for the hot cores, outgoing light and windblown sparks.
    const vent = fire.split ? limit(1 - Math.abs(f - 0.59) * 3.1) ** 2 : 0;
    const ignition = fire.burst + 2.4 + 5.1 * hash(id + 51);
    const flare = limit(1 - Math.abs(age - ignition - 1.25) / 2.61) ** 2;
    const pulse = 0.88 + 0.13 * Math.sin(age * 0.71 + id) + 0.11 * Math.cos(age * 1.14 + id);
    if (body && body.count > bodySlot) {
      const breach = body.userData.breach;
      const suit = this.remains[kind];
      // Steel stays dull red after the final sparks are gone. Reserve
      // the sign for the cut direction even when the metal goes cold.
      const soak = 0.68 * limit((72 - age) / (72 - fire.life)) ** 1.48;
      const metal = (0.84 + 0.16 * pulse) * Math.max(soak, Math.min(1, heat + cinder));
      body.geometry.attributes.wound.setXYZW(
        bodySlot,
        suit ? shoulder : breach.x,
        suit ? this.roster[kind * 2].high * 0.17 : breach.y,
        suit ? -span * 0.06 : breach.z,
        fire.split ? -1 - metal : 1 + metal,
      );
    }
    if (heat || cinder) {
      // Raise the emitter above the breach to catch the adjacent plates
      // and the ground under them. Embers remain a source as flames die.
      const intensity =
        4.75 * heat + 2.54 * fresh + 3.3 * flash + 4.19 * cinder + 4.94 * vent + 4.11 * flare;
      this.light(
        hotX,
        hotY + size * (0.41 + 0.26 * heat * fire.height),
        hotZ,
        intensity * pulse,
        (3.44 + 1.38 * heat) * size,
        fire.spill,
        (1 - heat) ** 2,
      );
    }
    if (heat) {
      const glow = (1.57 + 0.78 * fresh) * size * fire.width * this.spill;
      hot.write(
        hotX,
        hotY + 0.06,
        hotZ,
        glow,
        glow,
        fire.spill,
        (0.29 * heat + 0.17 * fresh + 0.15 * flash) * pulse,
      );
      if (grounded)
        hot.write(
          hotX,
          y + 0.049,
          hotZ,
          (3.22 + fresh) * size,
          (3.22 + fresh) * size,
          fire.spill,
          (0.39 * heat + 0.13 * fresh + 0.13 * flash) * pulse,
          7,
          id,
          0,
          0,
          slopeX,
          slopeZ,
        );
      for (let i = 0; i < fire.cores; i++) {
        const seed = hash(id + i * 73);
        const angle = seam + (fire.split ? i * Math.PI + (seed - 0.5) * 0.58 : i * 2.399);
        const delayed = fire.split && i % 2 === 1;
        const jet = delayed ? vent : 0;
        const r = (0.04 + 0.14 * seed + 0.098 * fresh + 0.15 * jet) * size * fire.spread;
        const loop = (age * (0.091 + 0.063 * seed) + seed) % 1;
        const width =
          size * (0.29 + 0.56 * seed + fresh * 0.31) * (1 - 0.42 * loop) * (0.68 + 0.32 * heat) * fire.width;
        const px = hotX + Math.cos(angle) * r + (fire.draft * 0.51 - vx * fresh) * loop * loop;
        const pz = hotZ + Math.sin(angle) * r - (0.12 + vz * fresh) * loop * loop;
        const py = hotY + loop * size * (0.24 + heat * 0.39 + fresh * 0.43 + 0.48 * jet) * fire.height;
        const strength =
          Math.sin(Math.PI * loop) ** 0.6 *
          (1.24 - 0.59 * loop) *
          (0.49 * heat + 0.071 * fresh + 0.19 * flash + 0.59 * jet) *
          (delayed ? limit(f * 2.4) : 1);
        const length = (width * (1.57 + seed * 0.55) * fire.height) / fire.width;
        hot.write(
          px,
          py,
          pz,
          width,
          length,
          fire.flame,
          strength,
          2,
          id + i,
          loop,
          0.18 * Math.sin(angle),
          fire.draft * 0.32 + Math.cos(angle) * 0.52,
          Math.sin(angle) * 0.52 - 0.09,
        );
      }
    }
    // Heat stays inside the breach after the initial flames fall away.
    if (cinder) {
      const ember = cinder * pulse;
      if (grounded && !wet)
        hot.write(
          hotX,
          y + 0.054 + slopeX * (hotX - x) + slopeZ * (hotZ - z),
          hotZ,
          scarWidth,
          scarDepth,
          0xff2103,
          1.13 * ember,
          16,
          id,
          cinder,
          seam,
          slopeX,
          slopeZ,
        );
      hot.write(hotX, hotY, hotZ, 1.26 * size, 1.17 * size, 0xff2103, 0.31 * ember);
      // One stream leaves both vents. Wind accelerates each spark
      // across its short flight while the tails cool to copper.
      const drift = ember * limit((f - 0.46) / 0.54);
      for (let i = 0; i < (drift ? 24 : 2); i++) {
        const seed = hash(id * 13 + i);
        const a = (age * (0.056 + seed * 0.052) + seed) % 1;
        const side = i % 2 ? 1 : -1;
        const offset = size * side * (fire.split ? 0.161 : 0.077) * fire.spread;
        const rootX = hotX + alongX * offset,
          rootZ = hotZ + alongZ * offset;
        const dx = (hash(id + i * 61) - 0.5) * 1.63 + alongX * side * 0.26;
        const dz = Math.sin(id + i * 2.4) * 0.58 + alongZ * side * 0.19;
        const lift = 0.88 + seed * 1.64;
        const ex = rootX + size * a * (dx + fire.draft * a);
        const ez = rootZ + size * a * (dz - 0.24 * a);
        const ey = hotY + size * a * (lift - 0.58 * a);
        const trail = size * Math.min(a, 0.029);
        hot.line(
          ex - trail * (dx + 2 * fire.draft * a),
          ey - trail * (lift - 1.16 * a),
          ez - trail * (dz - 0.48 * a),
          ex,
          ey,
          ez,
          size * (0.063 + hash(id + 29 * i) * 0.084),
          i % 3 ? 0xff6c0e : 0xffc459,
          (1.45 + 0.96 * seed) * drift * (1 - a * a),
          9,
        );
        if (i < 2) {
          const lean = fire.split ? side * 0.55 : 0.36;
          const flicker = Math.sin(age * (1.07 + seed * 0.63) + i * 2.4);
          const w = size * (0.42 + 0.074 * Math.cos(a * 6.28)) * fire.width;
          if (grounded && !wet) {
            const reach = size * side * 0.19;
            const sx = rootX + alongX * reach,
              sz = rootZ + alongZ * reach;
            hot.write(
              sx,
              y + 0.049 + slopeX * (sx - x) + slopeZ * (sz - z),
              sz,
              size * 1.12,
              size * 0.45,
              0xff4b0a,
              (0.47 + 0.11 * flicker) * ember,
              7,
              id,
              0,
              seam,
              slopeX,
              slopeZ,
            );
          }
          hot.write(
            rootX,
            hotY + 0.105 * size,
            rootZ,
            w,
            size * (0.59 + 0.34 * seed + 0.14 * flicker + 0.87 * flare) * fire.height,
            fire.flame,
            (0.66 + 0.57 * Math.sin(Math.PI * a) + flare) * ember,
            2,
            i + id,
            age * (0.081 + 0.043 * seed),
            0.16 * flicker,
            alongX * lean + fire.draft * 0.25,
            alongZ * lean - 0.064,
          );
        }
      }
    }
    if (fresh) {
      const r = (0.43 + (2.4 + 0.92 * fire.spread) * (1 - fresh ** (1.5 + 1.59 * fire.width))) * size;
      const aspect = wet ? 1 : 0.52 + 0.46 / fire.spread;
      if (grounded)
        marks.write(
          x,
          y + 0.05,
          z,
          r,
          r * aspect,
          wet ? 0xe1ffff : 0xffad61,
          0.73 * fresh ** 1.52,
          wet ? 12 : 5,
          id,
          f,
          seam,
          slopeX,
          slopeZ,
        );
      // A low skirt rolls out ahead of the rising smoke column.
      const dust = fresh ** 1.44 * limit(f * 8);
      if (dust > 0)
        for (let i = 0; i < 6; i++) {
          const n = hash(id * 137 + i);
          const angle = id + (i * Math.PI) / 3 + n * 0.53;
          const distance = (0.25 + 0.21 * n) * r;
          const radial = distance * Math.cos(angle),
            lateral = distance * Math.sin(angle) * aspect;
          const px = x + alongX * radial - alongZ * lateral,
            pz = z + alongZ * radial + alongX * lateral;
          const floor = sample(px, pz);
          const spray = shallows(px, pz, floor);
          const w = size * (0.31 + f * (0.87 + n));
          smoke.write(
            px,
            floor + 0.097 + f * (spray ? 0.42 : 0.21),
            pz,
            w,
            w * (spray ? 1.32 : 0.66),
            spray ? 0x9dcad6 : 0xc49c77,
            dust * 0.71,
            1,
            id + i,
            f,
            n - 0.5,
            0.39 * fresh,
          );
        }
    }
    // A second pocket in the engine deck ignites after the pressure
    // front is gone. Reconstruct both showers from their launch times.
    if (age < ignition + 14) {
      // The trailing wave launches over 2.1 ticks, flies for at most
      // 8.48 and skips for 3.4. Only visit waves that can still be seen.
      const first = age > 18 ? fire.sparks * 3 : 0;
      const last = fire.sparks * (age > ignition ? 4 : 3);
      for (let i = first; i < last; i++) {
        const seed = hash(id * 53 + i);
        const late = i >= fire.sparks * 3;
        const side = fire.split ? i % 2 : 0;
        const delay = late ? ignition : side ? fire.burst * 0.36 : 0;
        const elapsed = age - delay - seed * (late ? 2.1 : 1.38);
        if (elapsed <= 0) continue;
        const mass = hash(id * 119 + i);
        const flight = (3.81 + 6.78 * mass) * (late ? 0.8 : 1);
        const skip = Math.max(0, (elapsed - flight) / (1.38 + 2.02 * seed));
        if (skip >= 1) continue;
        const t = Math.min(1, elapsed / flight);
        const angle = seam + (fire.split ? side * Math.PI + (seed - 0.5) * 1.83 : i * 2.399);
        const range = size * (0.57 + 2.13 * hash(id + i + 121) * fire.spread) * (late ? 0.82 : 1);
        const travel = size * 0.11 + range * (t * (1.49 - 0.49 * t) + 0.16 * skip);
        const dx = Math.cos(angle),
          dz = Math.sin(angle);
        const px = x + dx * travel,
          pz = z + dz * travel;
        const floor = sample(px, pz);
        // The first contact quenches a bead in water. On solid ground
        // it skips, reflecting a short glint in the film of rain.
        if (skip) {
          const landX = x + dx * (size * 0.11 + range);
          const landZ = z + dz * (size * 0.11 + range);
          if (shallows(landX, landZ, sample(landX, landZ)) || shallows(px, pz, floor)) continue;
        }
        const lift = size * (0.68 + 4.58 * mass * mass * fire.height);
        const drop = floor + 0.045 - hotY;
        const py = hotY + drop * t * t + lift * (t * (1 - t) + 0.13 * skip * (1 - skip));
        const tail = Math.min(t, (0.027 + 0.087 * seed) * (1 - 0.55 * t));
        const stride = range * (skip ? 0.018 : (1.49 - 0.98 * t) * tail);
        const rise = skip ? lift * 0.016 * (1 - 2 * skip) : (lift * (1 - 2 * t) + 2 * drop * t) * tail;
        const energy = (1.83 + 0.89 * mass - 1.21 * t) * (1 - skip) * (late ? 0.89 : 1);
        const width = (0.071 + 0.109 * hash(id + i)) * size;
        hot.line(
          px - dx * stride,
          py - rise,
          pz - dz * stride,
          px,
          py,
          pz,
          width,
          seed > 0.59 ? 0xffcc67 : 0xff721b,
          energy,
          9,
        );
        if (skip) {
          const spread = width * (1.4 + this.rain * 0.48);
          hot.write(
            px,
            floor + 0.036,
            pz,
            spread,
            spread * (1 + 1.42 * this.rain),
            0xff6e17,
            energy * (0.34 + this.rain * 0.45),
            7,
            0,
            0,
            this.rain && this.camera
              ? Math.atan2(px - this.camera.position.x, this.camera.position.z - pz)
              : angle,
            slopeX,
            slopeZ,
          );
        }
      }
    }
    const smokeFade = limit((69 - age) / 49);
    if (smokeFade)
      for (let i = 0; i < 14; i++) {
        const seed = hash(id * 83 + i);
        const a = age - (i < 3 ? i * 0.73 : 1.46 + (i - 2) * (2.76 + 0.93 * hashId));
        const life = i < 3 ? 10 + 7 * seed : 25 + 15 * seed;
        if (a < 0 || a > life) continue;
        const u = a / life;
        // The first hot billows rise vertically, then shear into the same
        // prevailing wind as the leaves. Thin late soot reveals the breach.
        const r = size * (0.51 + u * (1.29 + 0.51 * fire.width) + seed * 0.43) * fire.soot;
        const drift = u * (0.53 + u * (0.34 + fire.draft * 3.16));
        const curl = size * fire.spread * (0.16 + u * 0.49);
        const roll = seam + (fire.split ? (i % 2) * Math.PI : i * 1.67 + u * 4);
        const px = hotX + drift + curl * Math.cos(roll);
        const pz = hotZ - 0.47 * drift + curl * Math.sin(roll);
        const py = hotY + 0.17 + u * (0.55 + 1.37 * fire.height + seed * 0.75);
        const color = seed < 0.31 ? 0x161514 : seed < 0.66 ? 0x262621 : 0x383531;
        const alpha = (0.78 + hashId * 0.26) * (1 - u) ** 1.26 * limit(a / 1.42) * smokeFade;
        const light = (0.84 * heat + 0.21 * cinder) * (1 - u) ** 2 * (0.47 + seed);
        // Project alternating tufts along the key light. These soft shadows
        // move independently of the persistent scorch on the ground.
        if (i % 2 === 0 && alpha > 0.08) {
          const sun = smoke.sun,
            drop = (py - y) / Math.max(0.3, sun.y);
          marks.project(
            px - sun.x * drop,
            pz - sun.z * drop,
            r * 1.27,
            r,
            0x131522,
            alpha * 0.25,
            4,
            id + i,
            u,
            Math.atan2(sun.z, sun.x),
          );
        }
        smoke.write(
          px,
          py,
          pz,
          r,
          r * (0.78 + 0.35 * fire.height),
          color,
          alpha,
          1,
          id + i,
          u,
          id + u * (0.42 + 0.72 * seed),
          light,
        );
      }
  }
  draw(replay, tick, field) {
    this.camera = field.camera;
    // In wide shots the additive fringes of adjacent impacts can swallow a
    // whole row of hulls. Keep the core and light cast on the ground intact.
    this.spill = 1 - 0.22 * limit(((field.distance ?? 0) - 10) / 8);
    if (field.key)
      this.stream.smoke.sun.subVectors(field.key.position, field.key.target.position).normalize();
    const now = Math.floor(tick),
      range = field.distance * 1.35 + 4;
    const active = (x, z) => Math.abs(x - field.center.x) < range && Math.abs(z - field.center.z) < range;
    const sources = new Set(),
      contacts = new Map();
    const budget = [3, 3];
    const scars = new Set(),
      scarLimit = 36;
    const links = new Map(),
      strikes = new Map();
    for (let t = now; t >= Math.max(1, now - 370); t--) {
      const frame = replay.get(t);
      if (!frame) continue;
      const age = tick - t;
      if (frame.shots.length && (age < plateTicks || (age < 96 && scars.size < scarLimit))) {
        const shots = shotActors(frame);
        // Focus fire shares one corona per target. Favor the longest visible
        // link and let a newer shot supersede the previous tick's afterglow.
        links.clear();
        if (age < 1.67)
          for (const s of shots) {
            const id = s.from?.[0],
              target = s.to?.[0];
            if (!field.screen.has(id) || !field.screen.has(target) || sources.has(id) || contacts.has(target))
              continue;
            const prev = links.get(target);
            if (
              !prev ||
              s.from[1] === 9 ||
              (prev.from[1] !== 9 &&
                Math.hypot(s.tx - s.x, s.tz - s.z) > Math.hypot(prev.tx - prev.x, prev.tz - prev.z))
            )
              links.set(target, s);
          }
        // A converging volley shares one burst per recorded target, even
        // after the camera no longer sees the actors or their live arcs.
        strikes.clear();
        for (const s of shots)
          if ((s.tx !== s.x || s.tz !== s.z) && active(s.tx, s.tz)) {
            const key = s.to ?? s.tx * 65536 + s.tz;
            if (!strikes.has(key) || heavyShot(s)) strikes.set(key, s);
            if (age >= 1.67) continue;
            const arc =
              links.get(s.to?.[0]) === s && budget[s.from[2]] > 0 && contacts.get(s.from[0]) !== s.to[0];
            if (arc) {
              budget[s.from[2]]--;
              contacts.set(s.to[0], s.from[0]);
            }
            if (s.from) sources.add(s.from[0]);
            this.volley(s, t, age, field.screen, arc);
          }
        // Retain the newest contact per half-tile. A sustained volley on a
        // fixed target must not black out the deck or exhaust the chip batch.
        for (const s of strikes.values()) {
          const cell = Math.round(s.tx * 2) * 65536 + Math.round(s.tz * 2);
          const keep = s.to && s.to[1] !== 9 && scars.size < scarLimit && !scars.has(cell);
          if (keep) scars.add(cell);
          if (age < 5 || keep || (age < plateTicks && heavyShot(s)))
            this.strike(s, t, age, field.screen, keep);
        }
      }
      for (const event of frame.events)
        if (event[0] === 1 && active(event[2], event[3])) this.blast(this.lost(replay, event, t), age);
    }
  }
}
