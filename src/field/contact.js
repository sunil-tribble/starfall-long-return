import { airborne } from '../armada/catalog.js';
import { infantryFeet, recentSteps } from './infantry-motion.js';
import { shallows, waterDepth } from './terrain.js';
import { tracked } from './motion.js';

const shoe = new globalThis.THREE.Vector3();

// Reconstruct a short crown of displaced water from the current planted
// foot. Rewinding, switching cameras and pausing never enqueue a second hit.
export function splash(stream, x, y, z, age, seed, span, dx, dz) {
  const t = age / 0.205;
  if (!(t >= 0 && t < 1)) return;
  const spread = span * (0.23 + t * 0.56);
  stream.marks.write(x, y + 0.008, z, spread, spread, 0xc9eff2, 0.88 * (1 - t * t), 12, seed, t, 0, dx, dz);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + seed * 1.2;
    const flight = 1 - 0.37 * Math.abs(Math.sin(a * 0.78));
    if (t >= flight) continue;
    const r = (0.058 + t * (0.1 + 0.117 * Math.cos(a * 3.18) ** 2)) * span;
    const u = Math.sin(a) * r,
      v = Math.cos(a) * r;
    const h = 0.44 * span * t * (flight - t);
    const size = span * (0.009 + 0.012 * Math.cos(a) ** 2);
    stream.smoke.write(
      x + u,
      y + h + size + u * dx + v * dz,
      z + v,
      size,
      size * (1.2 + Math.abs(flight - 2 * t)),
      0xc2ebf3,
      0.74 * (1 - t),
      13,
    );
  }
}

// Each sole carries its own water out of the ford. The two tread islands
// dry faster with successive plants, even while older prints remain visible.
function wetPrints(marks, sample, samples, id, guard) {
  const wet = [Infinity, Infinity];
  const load = [0, 0];
  recentSteps(samples, id, (x, z, yaw, age, step, side, unit) => {
    const floor = sample(x, z);
    if (shallows(x, z, floor)) {
      wet[side] = age;
      load[side] = 1;
      return;
    }
    if (wet[side] - age >= 26) return;
    const water = load[side] * Math.min(1, (26 - wet[side] + age) / 8);
    load[side] *= 0.55;
    if (age >= 32 || marks.count > marks.cap * 0.8) return;
    const r = 0.52 * unit;
    const dx = (sample(x + r, z) - sample(x - r, z)) / (2 * r);
    const dz = (sample(x, z + r) - sample(x, z - r)) / (2 * r);
    const fade = Math.min(1, age / 1.3) * (1 - (age / 32) ** 2);
    marks.write(
      x,
      floor + 0.006,
      z,
      unit * (guard ? 0.82 : 0.7),
      unit * 1.57,
      0x020b0e,
      0.91 * water * fade,
      18,
      id + step,
      age / 32,
      -yaw,
      dx,
      dz,
    );
  });
  return Math.max(0, 1 - Math.min(...wet) / 42);
}

// Pressure at the leading idler rolls a crest around each outside rail.
// Stagger the spray over the replay clock so drops fall independently
// instead of the whole crown blinking out at once.
function bowWave(stream, x, y, z, body, span, yaw, side, direction, speed, seed, tick, pixels) {
  const sx = side * body[0], sz = side * body[2];
  const fx = direction * body[8], fz = direction * body[10];
  const surge = Math.sin(tick * 0.83 + seed);
  const power = speed * (0.91 + 0.09 * surge);
  const offset = span * (0.079 + 0.024 * surge);
  x += offset * sx;
  z += offset * sz;
  // Water stays level even as the chassis pitches onto the bank. Terrain
  // depth clips the dry side of the crest against the climbing tread.
  stream.marks.write(
    x, y + 0.014, z, span * (0.58 + 0.17 * power), span * (0.53 + 0.22 * power),
    0xb5e6e5, 0.72 * power, 11, seed, 0.48 + 0.37 * surge, (direction > 0 ? Math.PI : 0) - yaw,
  );
  stream.marks.write(
    x + fx * span * 0.11, y + 0.019, z + fz * span * 0.11, span * 0.55, span * 0.86,
    0xd3f9f7, 0.87 * power, 10, seed + 3.7, 0.41 - 0.39 * surge, side * direction * 0.49 - yaw,
  );
  if (pixels < 48 || stream.smoke.count > stream.smoke.cap * 0.76) return;
  stream.smoke.write(
    x + sx * span * 0.092, y + span * (0.047 + 0.047 * power), z + sz * span * 0.092,
    span * (0.36 + 0.16 * power), span * (0.15 + 0.11 * power),
    0xbce7e6, 0.61 * power, 1, seed, 0.5 + 0.37 * surge,
  );
  const count = pixels > 96 ? 8 : 4;
  for (let i = 0; i < count; i++) {
    const phase = 2.4 * i + seed;
    const flight = 0.32 + 0.084 * Math.sin(phase);
    const f = (tick / (20 * flight) + i / count + Math.abs(seed) * 0.17) % 1;
    const out = span * (0.046 + f * speed * (0.35 + 0.14 * Math.cos(phase)));
    const back = span * (f * (0.27 + 0.2 * Math.sin(phase * 2.13)) - 0.15);
    const h = 4.9 * flight * flight * f * (1 - f) * speed;
    const size = span * (0.032 + 0.015 * Math.cos(phase * 1.67));
    stream.smoke.write(
      x + sx * out - fx * back, y + 0.024 + h, z + sz * out - fz * back,
      size, size * (1 + Math.abs(1 - 2 * f)), 0xd9f8ff, 0.92 * power * (1 - f * f), 13,
    );
  }
}

export function contact(stream, sample, samples, unit, body, yaw, span, speed, pixels, rig, shared = false) {
  const [id, kind] = unit,
    e = body.elements;
  const x = e[12],
    z = e[14],
    y = sample(x, z);
  const suit = !rig?.armada && (kind === 5 || kind === 7),
    tracks = !rig?.armada && tracked(kind);
  const dx = -e[4],
    dz = -e[6];
  const shade = (x, y, z, w, h, opacity, slopeX, slopeZ, angle = yaw) =>
    stream.marks.write(x, y, z, w, h, 0x010205, opacity, 14, 0, 0, -angle, slopeX, slopeZ);
  const air = airborne(kind);
  const size = suit ? 0.84 : air ? 1.38 : kind === 6 ? 1.62 : 1.23;
  const opacity = air ? 0.33 : suit ? 0.32 : tracks ? 0.86 : 0.71;
  const wading = (suit || tracks) && shallows(x, z, y) ? 1 : 0;
  const footprint = span * size * (wading && tracks ? 1.21 : 1);
  shade(x, y + 0.017, z, footprint * 0.83, footprint, opacity, dx, dz);
  // Tide still breaks around a stopped vehicle. The top-down foam on
  // the water shader covers only twelve units, so anchor a broken rim to
  // every immersed belt. Hover wash follows the jets without wetting paint.
  const jets = rig?.hover || (!rig?.armada && kind === 2);
  if ((tracks && wading) || (jets && shallows(x, z, y))) {
    const tide = Math.sin(id + (samples.rows[9].t + samples.alpha) * 0.29);
    const wake = jets ? span * (0.19 + 0.15 * speed) : 0;
    const width = (jets ? 1.71 : kind === 3 ? 1.04 : 1.28) + tide * 0.074;
    const alpha = jets ? 0.66 : 0.44 + 0.36 * speed;
    const load = Math.min(1, waterDepth(x, z, y) / 0.018);
    stream.marks.write(
      x - wake * e[8], y + 0.014, z - wake * e[10], span * width, span * (1.61 + 0.12 * tide),
      0xbbe9e6, alpha * load, 10, id, 0.5 + 0.47 * tide, -yaw,
    );
  }
  if (rig?.armada) {
    // A flier's shadow still touches the terrain. Only a grounded unit can
    // churn the ford or kick dust into the air behind a stride.
    // Shared poses have no per-actor foot contacts in world space.
    if (air || rig.hover || shared || pixels < 25 || speed < 0.1) return 0;
    // Thousands of visible boots can fill the smoke stream before the
    // first hit. Keep the closest strides and save room for the battle.
    if (samples?.rows?.[9]?.grand && (pixels < 68 || stream.smoke.count >= 416)) return 0;
    const wet = shallows(x, z, y);
    // The same planted shoe drives skin, dust and water. Wheels and the
    // projector skirt leave a continuous trail behind their rear supports.
    const legs = rig.animation?.legs;
    const rolling = !legs?.length;
    if (wet) stream.marks.write(x, y + 0.014, z, span, span * 1.13, 0xbbe9e6, 0.68 * speed, 10, id, 0, -yaw);
    for (let i = 0; i < (rolling ? 2 : legs.length); ++i) {
      const foot = legs?.[i];
      const age = foot?.age ?? 0.29;
      if (age >= 1) continue;
      const side = i ? 0.19 : -0.19;
      const tx = foot?.contact.x ?? x + span * (e[0] * side - e[8] * 0.33);
      const tz = foot?.contact.z ?? z + span * (e[2] * side - e[10] * 0.33);
      const floor = sample(tx, tz);
      if (wet) {
        if (pixels > 48) splash(stream, tx, floor, tz, age * 0.29, id + i, span * 0.62, dx, dz);
        continue;
      }
      const radius = span * (0.12 + age * 0.26);
      stream.smoke.write(
        tx, floor + 0.036 + age * 0.061, tz, radius, radius * 0.64,
        0xb6a384, speed * (1 - age) * (rolling ? 0.13 : 0.24), 1, id + i, age,
      );
    }
    return 0;
  }
  if (pixels < 31) return wading;
  if (tracks) {
    // The long belt and the split cassettes have different rail centres.
    // Sample the visible floor under each axle, independent of hull recoil.
    const rail = kind === 3 ? 0.17 : 0.264;
    const r = 0.11 * span;
    const moving = speed > 0.1;
    const previous = moving && samples.rows[8]?.live.get(id);
    const direction = previous && (unit[3] - previous[3]) * e[8] + (unit[4] - previous[4]) * e[10] < 0 ? -1 : 1;
    for (const sign of [-1, 1]) {
      let pressure = 0, along = 0, level = 0;
      for (const end of [-1, 1]) {
        shoe.set(span * sign * rail, 0, span * end * 0.237).applyMatrix4(body);
        const { x, z } = shoe;
        const floor = sample(x, z);
        const gx = pixels < 48 ? dx : (sample(x + r, z) - sample(x - r, z)) / (2 * r);
        const gz = pixels < 48 ? dz : (sample(x, z + r) - sample(x, z - r)) / (2 * r);
        // Reuse the axle samples. A front roller can hit the ford while
        // both the rear roller and the center of the rail are still dry.
        if (moving) {
          const load = Math.min(1, waterDepth(x, z, floor) / 0.022) * (end === direction ? 1 : 0.43);
          pressure += load;
          along += end * load;
          level += floor * load;
        }
        const lift = Math.min(1, Math.max(0, shoe.y - floor - 0.007) / r);
        shade(x, floor + 0.006, z, span * (0.39 + 0.1 * lift), span * 0.61, 0.92 - 0.43 * lift, gx, gz);
      }
      shoe.set(span * sign * rail, 0, 0).applyMatrix4(body);
      const { x, z } = shoe;
      const floor = sample(x, z);
      shade(x, floor + 0.009, z, span * 0.44, span * 1.12, 0.84, dx, dz);
      if (!moving) continue;
      const center = Math.min(1, waterDepth(x, z, floor) / 0.022) * 0.72;
      pressure += center;
      if (!pressure) continue;
      const shift = 0.237 * span * along / pressure;
      bowWave(
        stream, x + shift * e[8], (level + floor * center) / pressure, z + shift * e[10],
        e, span, yaw, sign, direction, speed * Math.min(1, pressure), id + sign, samples.rows[9].t + samples.alpha, pixels,
      );
    }
  }
  if (!suit) return wading;
  const sheen = wetPrints(stream.marks, sample, samples, id, kind === 5);
  for (const foot of infantryFeet(samples, id) ?? []) {
    shoe.copy(foot).applyMatrix4(body);
    const { x, z } = shoe;
    const floor = sample(x, z);
    const gx = (sample(x + 0.06, z) - sample(x - 0.06, z)) / 0.12;
    const gz = (sample(x, z + 0.06) - sample(x, z - 0.06)) / 0.12;
    // Contract the contact shadow around the loaded heel or toe. Only
    // the free leg loses contact, even when the heel has already risen.
    const angle = yaw + foot.yaw;
    const pressure = foot.pressure * Math.cos(foot.pitch);
    const u = pressure * Math.sin(angle), v = pressure * Math.cos(angle);
    const lift = shoe.y - floor - foot.pressure * Math.sin(foot.pitch) - 0.003;
    const falloff = Math.min(1, Math.max(0, lift) / (0.115 * span));
    const w = span * (0.187 + falloff * 0.14);
    const h = w * 1.47 - 1.79 * Math.abs(pressure);
    shade(x + u, floor + 0.004 + gx * u + gz * v, z + v, w, h, 0.94 * (1 - falloff), gx, gz, angle);
    if (shallows(x, z, floor)) {
      splash(stream, x, floor, z, foot.age, id + Math.sign(foot.x), span, gx, gz);
      stream.marks.write(
        x,
        floor + 0.012,
        z,
        span * 0.31,
        span * 0.43,
        0xd5ffff,
        (0.42 + 0.48 * speed) * (1 - falloff),
        10,
        id,
        0,
        -yaw,
        gx,
        gz,
      );
    } else if (foot.age < 0.17 && speed > 0.3) {
      const f = foot.age / 0.17;
      const radius = (0.094 + 0.25 * f) * span;
      stream.smoke.write(
        x - 0.082 * span * Math.sin(angle),
        floor + 0.029 + 0.068 * f,
        z - 0.082 * span * Math.cos(angle),
        radius,
        radius * 0.57,
        0xb6a384,
        (kind === 5 ? 0.31 : 0.21) * speed * (1 - f),
        1,
        id,
        f,
      );
    }
  }
  return Math.max(wading, sheen);
}

// Sample the last wet stern positions from replay time. The two rails
// fling droplets out and back. Foam spreads on the water for longer than
// the airborne fan, even after the stern itself is up the bank.
export function sternWash(stream, x, y, z, span, gap, angle, seed, ticks, climbing) {
  // A coarse replay step can jump several hull lengths. Limit the
  // lifetime by distance and leave broken eddies at those samples,
  // instead of stretching a pair of white rails across the whole gap.
  const stride = Math.min(1, Math.max(0, gap / span - 0.34));
  const t = ticks * (1 + 4.4 * stride) / 24;
  if (t >= 1) return;
  const fade = 1 - t * t * (3 - 2 * t);
  // A short broken crest per interval. Long overlapping foam sheets
  // saturate even at low opacity when a moving hull has a short stride.
  const churn = Math.sin(2.17 * seed);
  stream.marks.write(
    x,
    y + 0.014,
    z,
    (1.23 + (1.52 - 0.81 * stride) * t + 0.15 * churn) * span,
    Math.min(gap, 0.42 * span) + (0.173 + t * 0.17 + 0.081 * churn) * span,
    stride > 0.16 ? 0x91caca : 0xbde8e7,
    (climbing ? 0.69 : 0.43) * (1 + 0.29 * churn) * fade,
    stride > 0.16 ? 10 : 11,
    seed,
    t,
    angle + churn * (0.48 * stride + 0.23 * Math.max(0, t - 0.05)),
  );
  const age = ticks * (1 + 1.94 * stride) / 20;
  if (age >= 0.59) return;
  const mist = age / 0.59;
  const forward = Math.sin(angle),
    lateral = Math.cos(angle);
  const drift = age * span * 0.37;
  stream.smoke.write(
    x - forward * drift,
    y + 0.076 + 0.33 * mist * (1 - mist),
    z + lateral * drift,
    span * (0.43 + mist * 0.46),
    span * (0.17 + mist * 0.19),
    0xa6d9dc,
    (climbing ? 0.29 : 0.15) * (1 - mist),
    1,
    seed,
    mist,
  );
  for (let i = 0; i < (climbing ? 8 : 2); i++) {
    const phase = seed * 7.43 + i * 2.39;
    const flight = (climbing ? 0.55 : 0.37) + 0.095 * Math.sin(phase);
    if (age >= flight) continue;
    const f = age / flight;
    const side = (i % 2 ? -1 : 1) * span * (0.21 + age * (0.71 + 0.43 * Math.cos(phase)));
    const back = age * span * (0.57 + 0.49 * Math.sin(2.1 * phase));
    const size = span * ((climbing ? 0.054 : 0.032) + 0.012 * Math.cos(1.3 * phase));
    const lift = 4.9 * age * (flight - age);
    stream.smoke.write(
      x + side * lateral - forward * back,
      y + 0.019 + lift,
      z + side * forward + lateral * back,
      size,
      size * (1 + Math.abs(2 * f - 1)),
      0xd4f5ff,
      0.89 * (1 - f * f),
      13,
    );
  }
}
