import { DT } from '../src/mission/state.mjs';
import { poseRow } from './field-palette.mjs';
import {
  tau,
  turn,
  pearl,
  gold,
  sky,
  ember,
  lunar,
  soil,
  ash,
  iron,
  indigo,
  chargePath,
  clamp,
  mix,
  smooth,
  random,
} from './field-astra-math.mjs';

const { sin, cos, sqrt, PI } = Math;
const hues = new Map();
function color(tint) {
  if (!hues.has(tint))
    hues.set(
      tint,
      [tint >> 16, (tint >> 8) & 255, tint & 255].map((n) => (n / 255) ** 1.63)
    );
  return hues.get(tint);
}

// Crosses use the map axes. Lines and cones rotate with the cast bearing.
// Samples along the borders follow the ground through changes in elevation.
function sample(f, yaw, d, w = 0, h = 0.31, base = f.target) {
  return f.ground(base.x + sin(yaw) * d + cos(yaw) * w, base.z + cos(yaw) * d - sin(yaw) * w, h);
}
function lane(f, a, b, width, opacity) {
  let last = a;
  for (let i = 0; i < 4; i++) {
    const x = mix(a.x, b.x, (i + 1) / 4),
      z = mix(a.z, b.z, (i + 1) / 4);
    const j = f.ground(x, z, 0.43);
    f.ray(last, j, width * 0.58, f.tint, opacity * 0.52);
    f.plume(last, j, width * 3.26, f.tint, 0.63 * opacity, width * 4.82, 0, 0.27, 0, i);
    last = j;
  }
}
function outline(f, spec, t) {
  const { p, target, start, reach, bearing, tint: c } = f;
  const alpha =
    (p.regular ? smooth(0.02, 0.19, f.age) : smooth(0.37, 0.91, f.age)) * (1 - smooth(0.21, 0.96, t));
  if (!alpha) return;
  const { shape, width: w, radius: r } = p;
  if (shape === 'line') {
    for (const side of [-1, 1])
      lane(f, f.along(0, w * side, 0.43), f.along(reach, w * side, 0.43), 0.51, alpha * 0.67);
  } else if (shape === 'cone') {
    for (const side of [-1, 1])
      lane(f, start, sample(f, bearing + side * p.angle, reach, 0, 0.43, start), 0.48, alpha * 0.67);
    for (const length of spec.distant && reach > 72 ? [72, reach] : [reach]) {
      let a = sample(f, bearing - p.angle, length, 0, 0.43, start);
      for (let j = 1; j <= 10; j++) {
        const b = sample(f, bearing + p.angle * (j / 5 - 1), length, 0, 0.43, start);
        f.plume(a, b, 1.34, c, alpha * 0.66, 2.09, 0, 0.29, 0, j);
        a = b;
      }
    }
  } else if (shape === 'cross') {
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2;
      for (const side of [-1, 1])
        lane(f, sample(f, a, w, w * side), sample(f, a, r, w * side), 0.57, alpha * 0.73);
      lane(f, sample(f, a, r, w), sample(f, a, r, -w), 0.57, alpha * 0.73);
    }
  } else {
    f.seal(target, r, c, alpha * 0.74, f.age * 0.16, shape === 'ring' ? 0 : 8);
    if (p.innerRadius) f.seal(target, p.innerRadius, c, alpha * 0.84, -f.age * 0.33);
  }
}
function ripple(f, p, time, radius, sparks = 8) {
  if (time < 0 || time > 0.79) return;
  const fade = 1 - smooth(0.049, 0.79, time);
  f.flash(p, radius * 1.53, time, f.tint);
  f.crater(p, radius * 0.71, f.tint, time, fade);
  f.debris(p, time, radius, 0.73, sparks, f.tint, true);
  f.smoke(f.above(p, radius * time * 0.24), radius * (0.43 + time), soil, fade * 0.51, p.x);
  const spin = p.x + p.z;
  f.sparks(
    p,
    time * 1.47,
    radius * 0.63,
    f.tint,
    0.82,
    sin(spin) * radius * 0.38,
    radius * 0.58,
    cos(spin) * radius * 0.38,
    radius * 1.16
  );
  const tip = f.radial(p, spin, radius * 0.39, radius * (0.31 + 0.72 * smooth(0, 0.36, time)));
  f.plume(p, tip, radius * 0.42, f.tint, fade * 0.71, radius * 0.14, 0, radius * 0.056, 0, spin);
}
function wheel(f, t, u, fade, beat) {
  const { p, target, tint: c } = f;
  const r = p.radius * (0.46 + 0.54 * u);
  const h = 2 + (1 - u) ** 2 * r * 0.97 + Math.max(0, t) * 4.6;
  const base = f.above(target, h),
    spin = (beat ? -1 : 1) * (3 * t + sin(t * 4) * 0.42);
  const inner = p.innerRadius || r * 0.26;
  const direction = beat ? -1 : 1;
  f.illuminate(base, c, 5.31 * fade, 1.23 * r);
  if (!p.regular) f.shock(target, t, p.radius, 0.87, c, 21);
  else f.dome(target, r, 0.33 * r, c, 0.51 * fade, spin, f.age, true);
  f.shadow(base, r * 1.18, fade * 0.51 * u);
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13 + spin;
    const hub = f.radial(base, a, inner);
    const end = f.radial(base, a + 0.46, inner);
    f.plume(hub, end, r * 0.081, c, fade * 0.61, r * 0.067, sin(a) * 1.27, 0.11, cos(a) * 1.27, i);
    f.solid(f.links, hub, r * 0.127, gold, fade, cos(a), 0.13, -sin(a), 1.38);
  }
  for (let j = 0; j < 15; j++) {
    const a = (j * tau) / 15 + spin;
    const edge = f.radial(base, a, r);
    const slant = 0.15 * cos(2 * a + spin);
    const root = f.radial(base, a, inner);
    const tip = f.radial(base, a + direction * 0.24, r * (j % 2 ? 0.87 : 1), r * slant * 0.64);
    f.ray(root, tip, r * 0.009, c, 0.51 * fade, r * 0.039, cos(a) * r * 0.067, 1.62, -sin(a) * r * 0.067);
    f.put(f.vanes, root, (j % 2 ? 0.61 : 0.74) * r, c, fade, a, direction, slant, 1);
    f.crater(sample(f, a - spin, r), r * 0.126, c, t, fade * 0.67, a - spin, 1.56);
    if (j % 2) f.smoke(edge, r * 0.18, soil, 0.49 * fade * u, j);
    const trail = f.radial(base, a - 0.71 * direction, r * 0.91, 0.24);
    f.plume(
      trail,
      edge,
      r * 0.067,
      c,
      0.83 * fade,
      r * 0.039,
      sin(a) * r * 0.078,
      0.13,
      cos(a) * r * 0.078,
      j
    );
    if (j % 3 === 0)
      f.sparks(
        edge,
        (f.age * 1.71 + j * 0.57) % 1,
        r * 0.13,
        c,
        fade,
        cos(a) * direction * r * 0.52,
        1.72,
        -sin(a) * direction * r * 0.52,
        4.12
      );
    f.light(tip, r * 0.18, c, 0.69 * fade);
    if (j % 2 === 0) ripple(f, sample(f, a - spin, r * 0.73), t, 7, 6);
  }
}
function stones(f, t, u, fade, beat) {
  const { tint: c, p } = f;
  for (let i = 0; i < 9; i++) {
    const seed = random(i * 3 + beat * 83);
    const a = turn * i + beat * 2.1,
      center = sample(f, a, p.radius * sqrt(i / 9));
    const k = clamp(1 + (t - seed * 0.083) / f.flight);
    const size = i ? 2.6 + seed * 2.6 : 8.3 + beat * 0.39;
    const body = f.radial(center, a, 17 * (1 - k), size * 0.68 + 57 * (1 - k * k));
    const spin = k * 3 + seed * 12;
    const age = t - seed * 0.083;
    f.shadow(body, size * 2.11, fade * k * k);
    if (age < 0.16) {
      const alpha = fade * (1 - smooth(0, 0.16, age));
      f.solid(f.crags, body, size, c, alpha, sin(spin), 0.4, cos(spin), 1.24);
      f.light(body, size * 2.71, c, alpha * 0.88);
      f.fire(
        f.above(body, size * 0.16),
        size * 0.83,
        size * (2.16 + seed),
        c,
        f.age + seed,
        0.63 * alpha,
        sin(a),
        cos(a)
      );
      if (i === 0) f.illuminate(body, c, 6.21 * alpha, 34);
      const trail = f.radial(body, a, 8 + 7 * k, 20 + 11 * k);
      f.plume(body, trail, size * 1.62, c, alpha * 0.93, size * 0.69, 0, 4, 0, i);
      f.sparks(
        body,
        (k * 2.3 + seed) % 1,
        size * 1.33,
        c,
        alpha,
        sin(a) * 4,
        size * 3,
        cos(a) * 4,
        size * 0.58
      );
      for (let j = 0; j < 5; j++) {
        const q = f.radial(body, turn * j, size, 3 * cos(j));
        const point = f.radial(q, a, 7.1 * sqrt(k), 17 * k);
        f.ray(q, point, 0.91, c, alpha * 0.77, 0.082);
        f.smoke(point, size * 0.85, indigo, alpha * 0.55, seed + j);
      }
    }
    ripple(f, center, age, size * 2.2, 25);
    if (age >= 0) {
      f.rift(center, size * 2, a, iron, 0.89 * fade);
      f.crater(center, size * 2.36, c, age, fade, a, 0.87);
      const rise = smooth(0, 0.31, age);
      f.fire(center, size * 1.22, size * (1.1 + 2 * rise), c, age + seed, fade, 1.31 * sin(a), 1.31 * cos(a));
      for (let j = 0; j < 5; j++) {
        const launch = a + turn * j;
        const point = f.radial(
          center,
          launch,
          size * (0.56 + rise * 1.21),
          size * 0.81 * 4 * rise * (1 - rise)
        );
        f.solid(
          f.shards,
          point,
          size * (0.17 + 0.32 * random(j + i)),
          iron,
          fade,
          sin(launch),
          0.58,
          cos(launch),
          0.86
        );
      }
      if (!i) f.shock(center, age, size * 2.84, 0.84, c, 28);
      f.debris(center, age, size * 2.5, 0.87, 18, ash, true);
    }
  }
}
function snare(f, t, u, fade) {
  const { target, p, tint: c, visual } = f;
  const chains = visual === 'chains';
  const rise = smooth(0.12, 1, u);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    const foot = sample(f, a, p.radius * 0.91);
    const crown = f.radial(target, a + 0.8, 6 * rise, 5 * rise);
    f.ray(foot, crown, 0.23, c, 0.86 * fade, 0.17, 0, 4 * rise);
    f.plume(foot, crown, 1.41, c, 0.72 * fade, 0.71, 0, 4 * rise, 0, i);
    if (chains) {
      for (let j = 0; j < 17; j++) {
        const k = j / 16,
          link = f.above(foot, 0).lerp(crown, k);
        link.y += 16 * k * (1 - k) * rise;
        f.solid(
          f.links,
          link,
          1.18,
          j % 2 ? indigo : c,
          fade,
          crown.x - foot.x,
          crown.y - foot.y + 16 * rise * (1 - 2 * k),
          crown.z - foot.z,
          1.16
        );
        if (j === 8) f.sparks(link, (f.age * 1.11 + i * 0.23) % 1, 2.64, c, 0.71 * fade, 0, 1.04, 0, 7);
        f.light(link, 1.7, c, 0.84 * fade);
      }
    } else {
      f.put(f.dice, f.above(foot, 1.24 * rise), 1.34 * rise, c, fade, i + t, i * 0.18, t * 0.41, 1.79);
      f.shadow(foot, 2.32, fade, -t * 0.41, 2.13);
      f.sparks(crown, (f.age * 1.3 + i * 0.17) % 1, 3.7, c, fade, 0, 2, 0, 7.1);
      f.solid(f.arrows, crown, 7 * rise, pearl, fade, -sin(a), 0.75, -cos(a), 1.37);
    }
    ripple(f, foot, t, 4);
  }
}
function torrent(f, t, u, fade) {
  const { start, p, bearing, tint: c, reach } = f;
  const hook = f.visual === 'hook';
  const drain = smooth(-0.06, 0.77, t);
  const count = hook ? 9 : 49;
  const hand = hook ? f.launch(1.4) : f.launch(1.4).lerp(f.hand, drain);
  for (let i = 0; i < count; i++) {
    const seed = random(i),
      r = reach * (0.24 + 0.76 * seed);
    const foot = hook
      ? f.along(r, p.width * sin(7 * i))
      : sample(f, bearing + (random(i + 42) - 0.5) * 2 * p.angle, r, 0, 0.44, start);
    const h = hook ? 3 : 7 + seed * 16;
    const front = clamp(u - drain ** (0.53 + 0.57 * seed)),
      back = clamp(front + (t < 0 ? -0.18 : 0.22));
    const a = f.above(hand, 0).lerp(foot, front),
      b = f.above(hand, 0).lerp(foot, back);
    a.y += h * 4 * front * (1 - front);
    b.y += h * 4 * back * (1 - back);
    if (!hook) {
      const coil = seed * tau + f.age * 6;
      for (const [point, q] of [
        [a, front],
        [b, back],
      ]) {
        const swing = sin(PI * q) * 5;
        point.x += swing * sin(coil + q * 4);
        point.z += swing * cos(coil + q * 4);
      }
      f.smoke(b, 1.9 + seed, c, 0.41 * fade, i * 0.46);
      if (i % 5 === 0) f.fire(foot, 2.31, 9 * drain, c, f.age + seed, fade, -f.dx, -f.dz);
    }
    f.ray(b, a, 0.09, c, 0.72 * fade, 0.58, 0, h * (front - back) ** 2);
    f.plume(b, a, 0.49, c, fade, 1.76, 0, h * (front - back) ** 2, 0, i);
    if (i % 2 === 0) {
      const tail = f.above(a, 0).sub(b).multiplyScalar(-0.34);
      f.sparks(a, (f.age * 2.14 + seed) % 1, 1.72, c, fade, tail.x, tail.y, tail.z, 1.97);
    }
    f.light(a, 3.87, c, fade);
    if (hook) {
      f.solid(f.shards, a, 1.49, iron, fade, sin(i + t * 6), 0.43, cos(i + t * 6));
      if (i % 2 === 0) {
        const span = hand.distanceTo(a);
        for (let j = 0; j < Math.min(34, span * 0.46); j++) {
          const k = (j * 2.17) / span;
          const link = f.above(hand, 0).lerp(a, k);
          link.y += 12 * k * (1 - k);
          f.solid(
            f.links,
            link,
            2.37,
            j % 2 ? c : gold,
            fade,
            a.x - hand.x,
            a.y - hand.y + 12 * (1 - 2 * k),
            a.z - hand.z
          );
        }
      }
      f.ray(hand, a, 0.17, gold, fade, 0.47, 0, 3);
    }
    ripple(f, foot, t, hook ? 6 : 4, 3);
  }
  f.illuminate(f.above(start, 1.72), c, 6.31 * drain * fade, hook ? 11 : 31);
  f.flash(f.above(start, 1.6), hook ? 4 : 14, t - 0.64, c);
}

// The central cohort leads. The trailing hoof marks stay at their
// ground contacts rather than sliding along with the next stride.
function charge(f, t, u, fade) {
  const { p, tint: c, reach, age, bearing } = f;
  const breadth = p.regular ? 2 : 3,
    size = p.regular ? 8 : 13;
  const hoofbeat = 0.146;
  // The summoning wave rushes out ahead of the hoofbeats, then slows
  // to the speed of the horses once their bodies resolve.
  const path = (q) => reach * (p.regular ? q : chargePath(q));
  for (let i = -breadth; i <= breadth; i++) {
    const k = i / breadth;
    const yaw = bearing + p.angle * k * 0.76;
    const lag = Math.abs(k) * size * 0.7;
    const distance = path(u) + Math.max(0, t) * 13 - lag;
    if (distance < 0) continue;
    const horse = sample(f, yaw, distance, p.width * k * 0.82, 0.07, f.start);
    const visibility = fade * (1 - smooth(0, 0.38, t));
    f.shadow(horse, size * 0.91, 0.93 * visibility, yaw, 0.47);
    f.shadow(f.radial(horse, yaw + 0.91, size * 0.34), size * 1.17, 0.54 * visibility, yaw + 0.37, 0.41);
    f.put(f.riders, horse, size, c, 0.97 * visibility, yaw, poseRow(age * 1.65 + random(i), 1, 0), t * 6, 0);
    const head = f.radial(horse, yaw, size * 0.27, size * 0.49);
    f.light(head, size * 0.29, c, visibility * 0.46);
    if (!i) f.illuminate(head, c, 5.72 * visibility, size * 2.17);
    const tail = f.radial(horse, yaw, -size * 1.87, size * 0.24);
    const saddle = f.radial(horse, yaw, -size * 0.16, size * 0.49);
    f.plume(saddle, tail, size * 0.21, c, 0.69 * visibility, size * 0.34, 0, size * 0.19, 0, i);
    for (let j = 0; j < 3; j++) {
      const point = f.radial(horse, yaw, -size * (0.57 + 0.36 * j), size * (0.077 + 0.067 * j));
      f.smoke(point, size * (0.23 + 0.11 * j), soil, (0.84 - 0.19 * j) * visibility, j + i * 3);
      f.sparks(
        point,
        (age * 2 + j * 0.39 + random(i)) % 1,
        size * 0.28,
        c,
        visibility,
        -sin(yaw) * size * 0.67,
        size * 0.19,
        -cos(yaw) * size * 0.67,
        size * 0.47
      );
    }
    if (!p.regular)
      f.ray(f.launch(1.45), horse, 0.14, c, visibility * (1 - smooth(0.24, 0.82, u)), 1.41, 0, 5);
    for (let j = 0; j < 4; j++) {
      const back = f.radial(horse, yaw, -size * (0.76 + j * 0.19), size * (0.16 + j * 0.047));
      f.ray(back, saddle, 0.052, c, 0.46 * visibility, 0.28, 0, 0.47 * j);
    }
    for (let j = 0; j < 6; j++) {
      const hit = 0.051 + random(i) * 0.1 - j * hoofbeat;
      const d = path(clamp(1 + hit / f.flight)) - lag;
      if (d <= 0) continue;
      const foot = sample(f, yaw, d, p.width * k * 0.82, 0.08, f.start);
      ripple(f, foot, t - hit, size * 0.48, 11);
      f.crater(foot, size * 0.45, c, t - hit, fade, yaw, 0.46);
    }
  }
}

function cross(f, t, u, fade, beat) {
  const { p, tint: c, target, visual } = f;
  const star = visual === 'star',
    fire = visual === 'brand';
  const high = star ? 38 : fire ? 14 : 54;
  const crown = f.above(target, high);
  const rod = f.above(target, (1 - u) * high);
  if (star) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * tau + 1.17 * beat;
      const top = f.radial(crown, a, 21, 3 * cos(a * 3));
      const next = f.radial(crown, a + (tau * 3) / 7, 21, 3 * cos((a + (tau * 3) / 7) * 3));
      f.plume(top, next, 0.94, lunar, 0.54 * fade, 0.68, 0, 3 * sin(a), 0, i);
      f.light(top, 14, c, fade, 1, 0.12, 1);
      const end = f.above(top, 0).lerp(target, u);
      // Individual forks follow the leader and split toward the ground.
      let point = top;
      for (let k = 1; k <= 14; k++) {
        const s = k / 14;
        const branch = f.above(top, 0).lerp(end, s);
        const n = sin(PI * s) * u;
        const yaw = 5.1 * random(i * 19 + k) + 0.49 * cos(t * 26 + k);
        branch.x += sin(yaw) * 2.8 * n;
        branch.z += cos(yaw) * 2.8 * n;
        f.ray(point, branch, 0.31, c, 0.96 * fade, 0.47);
        if (k % 3 === 1) {
          const fork = f.radial(branch, yaw, 6.71 * n, -3.91 * n);
          f.ray(branch, fork, 0.29, c, fade, 0.06, 0, 1.44);
          f.ray(fork, f.radial(fork, yaw + 0.77, 2.41 * n, -3.87 * n), 0.11, lunar, fade, 0.017);
        }
        point = branch;
      }
      f.plume(top, end, 2.87, c, 0.81 * fade, 4.79, 0, 0, 0, i);
      f.sparks(top, (f.age + i * 0.18) % 1, 4.37, c, fade, 0, -8, 0, 8);
    }
  } else {
    const hilt = f.above(rod, high * 0.91);
    f.shadow(rod, high * 0.23, 0.71 * u * fade);
    f.ray(hilt, rod, 0.59, c, fade, 1.38);
    f.ray(hilt, rod, 4.29, c, 0.17 * fade, 5.86);
    f.solid(f.shafts, rod, high * 0.97, c, fade, 0, -1, 0, 1.46);
    for (let j = 0; j < 8; j++) {
      const a = t * 1.14 + (j * tau) / 8;
      const throat = f.above(hilt, -high * 0.34);
      const peak = f.radial(hilt, a, high * 0.22, -0.073 * high);
      f.put(f.vanes, throat, high * 0.27, gold, fade, a, 0.86, 0.88, 1);
      f.plume(peak, rod, 1.36, c, 0.67 * fade, 2.03, cos(a) * 5, 0, -sin(a) * 5, j);
      f.fire(target, high * 0.048, high * 0.31 * u, c, t + j, fade, 1.3 * sin(a), 1.3 * cos(a));
      f.sparks(peak, (f.age + j * 0.18) % 1, high * 0.09, c, fade, 0, -high * 0.24, 0, high * 0.24);
    }
  }
  f.flash(target, p.radius * 0.95, t, c);
  f.illuminate(f.above(rod, 2.12), c, 6.18 * fade, p.radius);
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2;
    const tip = sample(f, a, p.radius * u);
    f.ray(f.above(target, 1), tip, p.width * 0.31, c, 0.47 * fade, 1.11);
    f.plume(
      f.above(target, 1.63),
      tip,
      p.width * 0.87,
      c,
      0.78 * fade,
      p.width * 0.72,
      0,
      p.width * 0.22,
      0,
      j
    );
    if (!star) f.rift(target, p.radius * u, a, iron, 0.63 * fade);
    for (let i = 1; i <= 6; i++) {
      const foot = sample(f, a, (i * p.radius) / 6, p.width * (random(i + j * 17) - 0.5));
      const pulse = t - 0.024 * i;
      const ext = p.width * (0.86 + 0.69 * random(i + j));
      const up = f.above(foot, ext * smooth(-0.14, 0, pulse));
      f.ray(foot, up, 1.56, fire ? ember : c, 0.8 * fade, 0.16);
      f.plume(foot, up, p.width * 0.41, c, 0.74 * fade, p.width * 0.18, 0, 0, 0, i + j);
      f.sparks(
        foot,
        pulse * 1.36,
        ext * 0.42,
        c,
        0.82 * fade,
        sin(a) * 4,
        ext * 0.91,
        cos(a) * 4,
        ext * 0.76
      );
      if (fire) f.fire(foot, p.width * 0.47, ext * 1.18, c, t + i, 0.91 * fade, sin(a), cos(a));
      f.crater(foot, ext * 0.72, c, pulse, fade * 0.92, a, 0.56);
      if (i % 2 === 0) ripple(f, foot, pulse, ext * 0.77);
    }
  }
}
function dial(f, t, u, fade) {
  const { target, tint: c, p, age } = f;
  const pole = f.above(target, 16 * clamp(1 - u));
  f.seal(pole, p.radius, lunar, fade, -age * 0.81, 8, 0, 2);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4 + 1.43 * t,
      r = p.radius * (i % 4 ? 0.57 : 0.92);
    const tip = f.radial(pole, a, r);
    f.solid(f.arrows, tip, r, c, fade, sin(a), 0, cos(a), 1.96);
    f.ray(pole, tip, 0.19, c, fade, 1.01);
    f.light(tip, 3.97, sky, fade);
    f.plume(pole, tip, 0.88, lunar, 0.81 * fade, 2, 0, 1.3, 0, i);
    f.sparks(tip, (f.age * 1.41 + i * 0.39) % 1, 2.81, sky, fade, 0, 5, 0, 3);
    ripple(f, sample(f, a - 1.43 * t, r), t, 6, 8);
  }
  f.ray(f.above(target, 18), target, 0.14, lunar, fade, 1.38);
  f.flash(target, 17, t, c);
}

function dice(f, t, u, fade, beat) {
  const { p, tint: c } = f;
  for (let j = 0; j < 5; j++) {
    const seed = random(j + beat * 5),
      a = (j * tau) / 5 + beat * 0.61;
    const at = (p.innerRadius + p.radius) * 0.5 + (j ? 7 * (seed - 0.5) : 0);
    const contact = sample(f, a, at),
      size = 2.71 + seed * 0.89;
    const reboundAt = j ? 0.29 + 0.17 * seed : 0.37;
    const hop = clamp(t / reboundAt),
      rebound = clamp((t - reboundAt) / 0.21);
    const y = 35 * (1 - u * u) + size * 0.92 + 19 * hop * (1 - hop) + 3.4 * rebound * (1 - rebound);
    const body = sample(f, a, at - 11 * (1 - u) + hop * 4 + rebound * 1.2, 0, y);
    const spin = (8 + 5 * seed) * (u - 1) + PI * 0.5 * hop + PI * rebound * 0.5;
    const yaw = -a + 0.49 * seed + 0.19 * hop;
    const pitch = (j ? 4 + 6 * seed : 6) * (u - 1) + 0.21 * sin(PI * hop);
    f.shadow(body, size * 2.11, fade * (0.24 + 0.66 * u), -yaw, 2.34);
    f.put(f.dice, body, size, c, fade, spin + PI * 0.5 * (j % 4), pitch, yaw, 2.28);
    f.light(body, 9, c, 0.51 * fade);
    const tail = f.above(body, 18 * (1 - u));
    f.plume(tail, body, 2.68, c, 0.82 * fade, size, 0, 0, 0, j);
    for (const side of [-1, 1]) {
      const end = f.radial(
        body,
        -yaw + PI / 2,
        side * size * 2.25 * cos(pitch),
        side * size * 2.25 * sin(pitch)
      );
      f.sparks(end, (f.age * 2 + j * 0.21) % 1, size, c, 0.74 * fade, 0, size, 0, 3.17);
      f.smoke(f.above(end, 4 * (1 - u)), size, indigo, 0.71 * fade * (1 - u), j);
    }
    if (!j) f.illuminate(body, c, 5.24 * fade, 31);
    ripple(f, contact, t, 12.7, 19);
    ripple(f, sample(f, a, at + 4), t - reboundAt, 6, 12);
    f.crater(contact, 6.41, c, t, fade, -yaw, 1.74);
    if (t >= 0) f.shock(contact, t, 11.71, 0.67, c, 12);
  }
}
function lotus(f, t, u, fade, beat) {
  const { p, tint: c, target } = f;
  const r = p.radius;
  const opening = smooth(0.03, 1, u);
  const apex = f.above(target, 0.91 * r);
  const foot = f.above(target, (1 - u) * r * 0.91);
  f.ray(apex, foot, 0.38, lunar, fade, 1.81);
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6 + beat * 0.17 + 0.15 * sin(f.age * 2.74 + beat);
    const petal = f.radial(target, a, r * 0.87 * opening, r * (0.64 - 0.36 * opening));
    const base = f.radial(target, a, r * 0.11, 0.28);
    const end = sample(f, a, r * 0.86);
    const w = r * 0.07;
    f.put(f.vanes, target, r, c, 0.88 * fade, a, opening, 0, 0);
    f.put(f.vanes, f.above(target, r * 0.08), r * 0.61, c, 0.81 * fade, a + 0.27, opening * 0.73, 0, 0);
    f.plume(base, petal, r * 0.083, c, 0.54 * fade, r * 0.11, 0, r * 0.34, 0, j);
    f.sparks(petal, (f.age * 0.68 + j * 0.139) % 1, r * 0.079, c, fade, 0, r * 0.128, 0, r * 0.061);
    for (const side of [1, -1]) {
      f.ray(base, petal, 0.63, c, fade, 0.38, side * w * cos(a), r * 0.34, -side * w * sin(a));
      f.ray(
        base,
        petal,
        2.12,
        c,
        0.28 * fade,
        0.57,
        side * w * cos(a) * 0.61,
        r * 0.34,
        -side * w * sin(a) * 0.61
      );
    }
    f.ray(end, petal, 0.97, sky, 0.72 * fade, 0.17);
    f.light(petal, r * 0.24, c, fade, 1, 0, 0.34);
    if (t > 0) {
      f.smoke(end, r * 0.14, c, 0.51 * fade, a);
      for (let i = 0; i < 5; i++) {
        const k = (random(i + j * 4) + t) % 1;
        const spark = f.radial(end, i * turn, r * 0.11, k * r * 0.31);
        f.light(spark, r * 0.046, c, fade * sin(PI * k));
      }
    }
  }
  if (t >= 0) f.dome(target, r * sqrt(clamp(5 * t)), r * 0.31 * fade, c, 0.55 * fade, t, t);
  f.illuminate(f.above(target, 0.19 * r), c, 4.87 * fade, r * 1.21);
  f.flash(target, 0.76 * r, t, c);
}
function heal(f, t, u, fade, beat) {
  const { target, p, tint: c, age } = f;
  const petals = 10;
  const r = p.radius;
  const crown = f.above(target, (0.56 + 0.35 * (1 - u)) * r);
  f.seal(crown, r * 0.28, c, 0.91 * fade, age, petals, 0, 2);
  f.light(crown, r * 0.59, c, fade, 0.67, 0, 0.8);
  for (let i = 0; i < petals; i++) {
    const a = (i * tau) / petals + beat * 0.28 + 0.31 * sin(age * 1.9);
    const base = sample(f, a, r * 0.81);
    const bend = sin(a) * r * 0.21;
    const drift = (age * 0.81 + random(i)) % 1;
    const leaf = f.radial(base, a + drift * 2.3, 4 * drift, r * 0.41 * drift);
    f.put(f.vanes, leaf, r * 0.133, c, fade * sin(PI * drift), a + drift * 4, 1, 0, 0);
    f.smoke(base, r * 0.14, c, 0.46 * fade, i);
    const k = f.above(crown, 0).lerp(base, u);
    f.ray(crown, k, 0.31, c, 0.87 * fade, 1.41, bend, r * 0.41, cos(a) * r * 0.21);
    const ring = sample(f, a + tau / petals, r * 0.81);
    f.ray(base, ring, 0.61, gold, 0.74 * fade, 0.67, 0, 7);
    f.light(k, r * 0.22, c, 0.96 * fade);
    f.plume(crown, k, r * 0.031, c, 0.74 * fade, r * 0.121, bend, r * 0.41, cos(a) * r * 0.21, i);
    f.sparks(base, (age * 0.74 + i * 0.27) % 1, r * 0.092, c, fade, 0, r * 0.24, 0, r * 0.046);
    f.plume(base, f.above(base, r * 0.36), r * 0.11, c, fade * 0.57, r * 0.046, 0, 0, 0, i);
    if (t > 0) f.light(f.above(base, r * 0.091), r * 0.41, c, 0.52 * fade);
  }

  for (let i = 0; i < 64; i++) {
    const a = i * turn,
      k = (random(i) + age * 0.74) % 1;
    const b = sample(f, a, r * sqrt(random(i + 12)), 0, k * r * 0.46);
    f.light(b, r * 0.046, i % 3 ? c : gold, fade * sin(k * PI));
    if (i % 3 === 0) f.ray(f.above(b, -r * 0.12), b, 0.064, c, fade * sin(k * PI), 0.46);
  }
  f.illuminate(f.above(target, 0.32 * r), c, 4.36 * fade, r * 1.32);
  f.flash(target, r * 0.61, t, c);
}

function pyre(f, t, u, fade, beat) {
  const { p, target, tint: c } = f;
  const r = p.radius;
  // The fire altar rises in square terraces. Four separate plumes
  // lean toward the spark at the summit before the shield forms.
  const crown = f.above(target, (0.16 + 0.83 * u) * r);
  const spin = PI / 4 + (beat * PI) / 4;
  for (let j = 0; j < 4; j++) {
    const a = spin + (j * PI) / 2;
    const foot = sample(f, a, r * 0.71);
    const high = f.above(foot, 0.49 * r * u);
    f.ray(foot, high, 2.71, c, fade, 1.6);
    f.fire(foot, 5.61, r * 0.73 * u, c, f.age + j, 0.92 * fade, -sin(a), -cos(a));
    f.smoke(high, r * 0.19, ash, 0.67 * fade, j);
    f.shadow(foot, r * 0.27, fade);
    f.ray(high, crown, 1.42, gold, fade, 0.17, 0, r * 0.28);
    f.light(high, 11, c, fade);
    f.debris(foot, t, r * 0.52, 1, 28, c);
    f.plume(foot, high, 6.71, ember, fade, 3.97, 0, 0, 0, j);
    f.plume(high, crown, 4.89, c, fade, 1.16, 0, r * 0.28, 0, j);
    f.sparks(high, (f.age * 1.12 + j * 0.31) % 1, 6.97, c, fade, -8 * sin(a), 13, -8 * cos(a), 8.62);
    for (let i = 0; i < 4; i++) {
      const h = (i * 1.62 + 1.1) * u,
        d = r * (0.84 - 0.094 * i);
      const ledge = f.radial(target, a, d, h),
        end = f.radial(target, a + PI / 2, d, h);
      f.plume(ledge, end, 1.24, c, fade * 0.82, 1.84, 0, 0.78, 0, i);
      if (i === 0)
        for (let k = 0; k < 6; k++) {
          const step = f.above(ledge, -1).lerp(end, k / 6);
          f.fire(step, 3.21, u * (4 + 8 * random(k + 6 * j)), ember, f.age + k, 0.79 * fade);
        }
      f.light(ledge, 6.2, c, fade);
    }
  }
  f.fire(target, r * 0.19, r * 1.19 * u, c, f.age, 0.94 * fade);
  f.shadow(target, r * 0.87, fade * 0.61);
  f.plume(target, crown, 13.27, ember, 0.86 * fade, 5.91, 1.07, 0, 0.47, beat);
  f.illuminate(f.above(target, r * 0.19), ember, 6.91 * fade, 1.34 * r);
  f.seal(crown, r * 0.16, c, 0.87 * fade, t * 0.68, 8, 0, 1);
  f.light(crown, r * 0.43, gold, 0.91 * fade, 1.09, 0.16, 0.47);
  f.flash(target, r, t, c);
}
function firestorm(f, t, u, fade, beat) {
  const { target, tint: c, p } = f;

  const r = p.radius;
  const front = r * (0.13 + 0.87 * sqrt(u));
  f.fire(target, front * 0.38, r * 1.71 * fade, ember, t + beat * 0.5, 0.96 * fade);
  f.crater(target, front, c, t, fade);
  f.flash(target, r, t, c);
  for (let j = 0; j < 11; j++) {
    const a = (tau * j) / 11 + beat;
    const radius = r * (0.32 + 0.62 * random(j));
    const b = sample(f, a, radius);
    const top = f.radial(target, a + 1.1, radius * 0.66, r * (0.49 + 0.78 * random(j + 34)));
    const end = f.above(b, 0).lerp(top, u);
    f.fire(
      b,
      r * (0.14 + 0.09 * random(j)),
      (end.y - b.y) * 1.51,
      c,
      f.age + j,
      0.93 * fade,
      1.83 * cos(a),
      -1.83 * sin(a)
    );
    f.shadow(b, r * 0.29, fade * 0.81);
    f.smoke(f.above(end, 4.61), r * 0.38, iron, 0.67 * fade, j * 0.83);
    f.light(b, 14, c, 0.88 * fade);
    f.smoke(end, 11, ash, 0.71 * fade, a);
    f.plume(b, end, r * 0.15, c, fade, r * 0.24, r * 0.18 * cos(a), r * 0.17, -r * 0.18 * sin(a), j + beat);
    f.sparks(b, (f.age + 0.21 * j) % 1, r * 0.21, gold, fade, cos(a) * 9, r * 0.91, -sin(a) * 9, r * 0.44);
    f.sparks(end, (f.age * 1.44 + 0.33 * j) % 1, r * 0.17, ember, fade, cos(a) * 12, 9, -sin(a) * 12, 14);
    ripple(f, b, t, 10, 11);
  }
  f.debris(target, t, r * 1.56, 1.24, 96, ember);
  f.shock(target, t, r, 0.96, ember, 24);
  f.illuminate(f.above(target, r * 0.23), ember, 8.17 * fade, r * 1.66);
}

function gate(f, t, u, fade) {
  const { p, bearing, reach, tint: c } = f;
  const cross = p.shape === 'cross';
  const opacity = cross ? Math.max(fade * 0.81, 0.66 * smooth(0, 0.67, f.remaining)) : fade;
  const h = p.width * 2.03 * u;
  for (let j = 0; j < 4; j++) {
    const a = cross ? (j * PI) / 2 : bearing;
    const d = cross ? p.radius : ((j + 1) * reach) / 4;
    const center = sample(f, a, d, 0, 0.1, cross ? f.target : f.start);
    const side = f.radial(center, a + PI / 2, p.width),
      other = f.radial(center, a - PI / 2, p.width);
    const top = f.above(side, h),
      crown = f.above(other, h);
    for (const foot of [side, other]) {
      const column = f.above(foot, h);
      f.ray(foot, column, 0.47, c, opacity, 0.47);
      f.plume(foot, column, 2.94, ember, 0.91 * opacity, 2.71, 0, 0, 0, j);
      f.sparks(column, (f.age * 0.97 + j * 0.41) % 1, p.width * 0.36, c, opacity, 0, -3.17, 0, h);
      f.ray(foot, column, 3.14, ember, opacity * 0.37, 2.38);
      f.fire(foot, p.width * 0.24, h * 1.18, ember, f.age + j, opacity * 0.84);
      f.shadow(foot, p.width * 0.59, opacity);
      for (let slab = 0; slab < 6; slab++) {
        const angle = slab * turn;
        const point = f.radial(foot, angle, p.width * 0.074, (h * (slab + 0.16)) / 5.91);
        f.solid(
          f.shards,
          point,
          p.width * (0.28 + 0.12 * random(slab)),
          slab % 2 ? ash : iron,
          opacity,
          0.11 * sin(angle),
          1,
          0.14 * cos(angle),
          1.1 - 0.11 * slab
        );
      }
      f.light(column, p.width * 0.63, c, opacity);
      ripple(f, foot, t, p.width, 12);
    }
    for (let k = 0; k < 3; k++) {
      f.plume(top, crown, 1.33, c, opacity, 1.08, 0, h * (0.12 + 0.11 * k), 0, k);
    }
    // Cascading molten portcullis under the curved lintel.
    for (let k = -4; k <= 4; k++) {
      const x = k * 0.177 * p.width;
      const base = f.radial(center, a + PI / 2, x);
      const tip = f.above(base, h * (1.16 - 0.207 * (k / 4) ** 2));
      const contact = f.above(base, h * 0.47 * (1 + cos(3.42 * f.age + 0.89 * k)));
      const bend = p.width * 0.13 * sin(f.age * 4.3 + k);
      f.plume(
        tip,
        base,
        p.width * 0.11,
        c,
        opacity * 0.68,
        p.width * 0.24,
        bend * cos(a),
        0,
        -bend * sin(a),
        k
      );
      f.smoke(tip, p.width * 0.36, iron, opacity * 0.53, k * 0.39);
      if (k % 2 === 0)
        f.fire(base, p.width * 0.16, h * (0.27 + 0.21 * sin(k + f.age * 6)), c, f.age + k, opacity * 0.91);
      f.ray(tip, contact, p.width * 0.023, c, opacity * 0.72, p.width * 0.079);
      f.light(contact, p.width * 0.29, gold, opacity * 0.81);
    }
    f.illuminate(f.above(center, h * 0.38), c, 4.74 * opacity, p.width * 2.64);
    f.flash(center, p.width * 1.82, t, c);
    if (cross) {
      f.ray(f.target, center, 3.9, c, 0.41 * opacity, 4.29);
      f.rift(f.target, d, a, ember, 0.76 * fade);
    }
  }
}

function blade(f, t, u, fade, beat) {
  const { p, tint: c, reach, bearing, visual } = f;
  const twin = visual === 'twins',
    arc = visual === 'crescent';
  const h = arc ? 8 : twin ? 11 : 34;
  const w = p.width || reach * sin(p.angle);
  const d = arc ? reach * u : reach * 0.58;
  const bladeFall = u * u;
  const tip = f.along(
    d,
    0,
    h * (1 - bladeFall) - 0.48 + 0.58 * sin(t * 27) * Math.exp(-9 * Math.max(t, 0)) * u
  );
  const side = beat ? -1 : 1;
  const ring = t > 0 ? 0.047 * sin(29 * t) * Math.exp(-7 * t) : 0;
  const cant = (arc ? PI / 2 : 1.18) * side * (1 - bladeFall * 0.84 + ring);
  const axis = f.point(cos(bearing) * sin(cant), -cos(cant), -sin(bearing) * sin(cant));
  const root = f.above(tip, 0).addScaledVector(axis, -h * 1.28);
  if (!arc) {
    const haft = f.above(root, 0).addScaledVector(axis, -h * 0.29);
    const l = f.radial(root, bearing + PI / 2, -h * 0.28),
      r = f.radial(root, bearing + PI / 2, h * 0.28);
    f.ray(l, r, 0.49, gold, fade, 0.63, 0, -1);
    f.shadow(tip, h * 0.49, fade * u, bearing, 0.58);
    for (const side of [-1, 1]) {
      const edge = f.radial(root, bearing, side * h * 0.286);
      f.light(edge, h * 0.13, gold, fade);
      f.sparks(
        edge,
        (f.age * 2.13 + 0.17 * side) % 1,
        h * 0.091,
        c,
        fade,
        -side * h * 0.09,
        h * 0.13,
        -h * 0.21,
        h * 0.31
      );
    }
    f.ray(root, haft, 1.02, c, fade, 1.31);
    f.ray(root, tip, h * 0.069, c, 0.69 * fade, 0.42);
    const wake = f.radial(tip, bearing + PI / 2, -side * (1 - u) * h * 0.71);
    f.plume(root, wake, h * 0.121, c, 0.79 * fade, h * 0.231, 0, 0, 0, beat);
    f.sparks(
      tip,
      (f.age * 2.41) % 1,
      h * 0.13,
      c,
      fade,
      -cos(bearing) * h * 0.24,
      h * 0.23,
      sin(bearing) * h * 0.24,
      h * 0.44
    );
    f.solid(f.sabers, tip, h * 1.28, c, fade, axis.x, axis.y, axis.z, 1);
  }
  for (let i = 0; i < 9; i++) {
    const k = 1 - i / 9;
    const distance = reach * clamp(u - i * 0.024);
    const left = f.along(distance, -w, 1 + (i * 1.09 + 2.3) * (1 + 0.65 * side));
    const right = f.along(distance, w, 1 + (i * 1.09 + 2.3) * (1 - 0.65 * side));
    const x = sin(bearing) * w * 0.53,
      z = cos(bearing) * w * 0.53;
    f.ray(left, right, k * 0.41, c, fade * k, 0.67, x, 4, z);
    if (!(i % 2)) f.plume(left, right, k * 1.06, c, 0.88 * fade * k, 2.38, x, 4, z, i);
  }
  for (let i = 1; i < 13; i++) {
    const at = i / 12;
    const foot = f.along(reach * at);
    const age = t + 0.12 * (1 - at);
    if (age < 0) continue;
    ripple(f, foot, age, w * 0.58, 8);
    f.crater(foot, reach * 0.11, c, age, fade, bearing, 0.48);
    if (!arc) {
      const radial = (i % 2 ? 1 : -1) * 1.62;
      const surge = w * (0.48 + random(i));
      f.fire(
        foot,
        w * 0.19,
        surge * smooth(0, 0.21, age),
        c,
        f.age + i,
        fade,
        radial * cos(bearing),
        -radial * sin(bearing)
      );
      f.smoke(f.above(foot, w * age * 0.42), w * (0.19 + 0.61 * age), ash, 0.84 * fade, i);
    }
    f.sparks(
      foot,
      age * 1.19,
      w * 0.52,
      c,
      0.83 * fade,
      sin(bearing) * w * 1.47,
      w * 0.38,
      cos(bearing) * w * 1.47,
      w
    );
    if (!arc && i === 7) f.shock(foot, age, w * 1.33, 0.82, c, 18);
    for (const sign of [-1, 1]) {
      const s = sign * (arc ? at : 1);
      const end = f.along(reach * at, w * s, 2 + 7 * random(i + sign));
      f.plume(foot, end, 2.11, c, 0.71 * fade, 0.28, 0, 1.21, 0, i);
    }
  }
  f.illuminate(tip, c, 5.86 * fade, w * 2.12);
  if (!arc) {
    f.ray(f.start, f.target, w * 0.13, c, fade * 0.58, 0.97, 0, 1);
    f.rift(f.start, reach * u, bearing, iron, 0.77 * fade);
  }
  f.flash(f.target, w * 1.73, t, c);
}

function volley(f, t, u, fade, beat) {
  const { p, tint: c, visual, bearing, start, reach } = f;
  const night = visual === 'raid',
    hunt = visual === 'hunt';
  const hand = f.launch(1.47);
  const count = p.regular ? 23 : night ? 42 : 69;
  for (let i = 0; i < count; i++) {
    const seed = random(i + beat * 67);
    const a = bearing + p.angle * (2 * random(77 + i) - 1);
    const r = reach * (i % 3 === 0 ? 0.99 : 0.23 + 0.77 * sqrt(seed));
    const b = sample(f, a, r, 0, night && i % 4 === 1 ? 4.8 : 0.13, start);
    const age = t - (i ? 0.173 * random(i + 46) : 0);
    const length = hunt && r > 72 ? 9.7 : night ? 7.3 : 5.4;
    f.arrow(
      hand,
      b,
      1 + age / f.flight,
      (night ? 31 : hunt ? 14 : 7) * (0.22 + 0.78 * seed),
      length,
      c,
      fade,
      night ? 0.41 : 0.29,
      i === 0
    );
    if (b.y < f.floor(b.x, b.z) + 0.41) {
      f.crater(b, length * 0.79, c, age, fade, a, 0.36);
      if (i % 4 === 0)
        f.fire(
          b,
          length * 0.19,
          length * (0.61 + seed) * smooth(0, 0.14, age),
          c,
          f.age + i,
          0.73 * fade,
          sin(a),
          cos(a)
        );
    }
    if (i % 3 === 0) {
      ripple(f, b, age, length * 0.78, 7);
      f.sparks(
        b,
        age * 1.6,
        length * 0.51,
        c,
        0.83 * fade,
        sin(a) * length,
        length * 0.42,
        cos(a) * length,
        length * 0.86
      );
      if (night) f.smoke(f.above(b, 1.4), length * 0.72, indigo, 0.58 * fade, i);
    }
  }
}
function pierce(f, t, u, fade) {
  const { p, tint: c, reach, bearing, visual } = f;
  const vow = visual === 'vow',
    hand = f.launch(1.31);
  for (let j = 1; j <= (vow ? 7 : 3); j++) {
    const d = (j * reach) / (vow ? 7 : 3);
    const base = f.along(d);
    const apex = f.above(base, p.width * 0.69);
    const age = t + f.flight * (1 - d / reach);
    const alpha = fade * smooth(-0.13, 0, age);
    const shatter = smooth(0, 0.41, age);
    // Split the physical shield into the same flying fragments on impact.
    f.shadow(base, p.width * 0.91, alpha, bearing, 1.23);
    f.buckler(apex, p.width * 0.71, bearing, c, 0.41 * alpha * (1 - shatter), shatter);
    for (let i = 0; i < 13; i++) {
      const a = i * turn;
      const size = p.width * (0.26 + 0.087 * random(i));
      const panel = f.along(d, sin(a) * p.width * 0.47, p.width * (0.63 + 0.48 * cos(a)));
      f.solid(
        f.shards,
        panel,
        size,
        lunar,
        alpha * (1 - shatter),
        cos(bearing) * sin(a),
        cos(a),
        -sin(bearing) * sin(a),
        0.62
      );
    }
    if (age > 0) {
      for (let k = 0; k < 11; k++) {
        const a = k * turn,
          r = p.width * (0.33 + shatter * (0.36 + random(k)));
        const shard = f.along(
          d + shatter * (4 + 13 * random(k)),
          sin(a) * r,
          p.width * 0.73 + cos(a) * r - 17 * age * age
        );
        if (shard.y <= f.floor(shard.x, shard.z)) continue;
        f.solid(
          f.shards,
          shard,
          p.width * 0.267,
          lunar,
          alpha * (1 - 0.61 * shatter),
          sin(a + age * 3),
          0.72,
          cos(a),
          0.37
        );
        f.plume(apex, shard, 0.14, c, alpha * (1 - shatter), 0.84, 0, 1, 0, k);
      }
      f.sparks(
        apex,
        age * 1.71,
        p.width * 0.72,
        c,
        alpha,
        f.dx * p.width * 1.46,
        0.24 * p.width,
        f.dz * p.width * 1.46,
        p.width
      );
    }
    ripple(f, base, age, p.width * 0.86, 12);
  }
  const n = vow ? 4 : 0;
  for (let i = -n; i <= n; i++) {
    const b = f.along(reach, i * p.width * 0.19, i ? 1 : 3);
    f.arrow(hand, b, 1 + t / f.flight, i ? 3.19 : 1.16, i ? 8 : 24, c, fade, 0.44);
  }
  f.ray(hand, f.along(reach * u, 0, 3), 0.17, c, 0.79 * fade, 1.34, 0, 1);
  f.flash(f.target, p.width * 2.39, t, c);
}
function needles(f, t, u, fade) {
  const { p, target, tint: c, bearing, visual } = f;
  const spear = visual === 'javelins',
    barb = visual === 'barbs';
  const count = spear ? 36 : barb ? 41 : 29;
  for (let i = 0; i < count; i++) {
    const a = turn * i,
      r = mix(p.innerRadius, p.radius, sqrt(i / count));
    const b = sample(f, a, r);
    const start = f.radial(target, barb ? a : bearing + PI, barb ? r + 19 : 7 + r, p.radius * 1.24 + 13);
    const k = t - 0.14 * random(i + 19);
    f.arrow(start, b, 1 + k / f.flight, 1.84, spear ? 12 : 5, c, fade, 0.41, spear && i % 6 === 0);
    if (i % 3 === 0) {
      ripple(f, b, k, spear ? 7 : 4.7, 5);
      f.crater(b, spear ? 5.1 : 3.21, c, k, fade, bearing, 0.54);
      f.sparks(b, k * 1.41, 3.76, c, fade, 0, 2.8, 0, 6.1);
    }
  }
}

const moves = {
  wheel,
  guard: wheel,
  staff: cross,
  lesson: pierce,
  boulders: stones,
  chains: snare,
  drain: torrent,
  hook: torrent,
  grace: heal,
  twins: blade,
  stampede: charge,
  hooves: charge,
  star: cross,
  compass: dial,
  dice,
  snare,
  hunt: volley,
  shafts: volley,
  saber: blade,
  crescent: blade,
  blaze: firestorm,
  brand: cross,
  eternal: lotus,
  mercy: lotus,
  vow: pierce,
  needle: needles,
  twilight: gate,
  seal: gate,
  pyre,
  javelins: needles,
  raid: volley,
  barbs: needles,
};
export function drawTechnique(f, spec, archetype) {
  const { p, tick, age, hand } = f;
  const c = (f.tint = color(spec.tint));
  f.visual = spec.visual;
  f.reach = Math.hypot(p.x - p.fromX, p.z - p.fromZ);
  if (age < f.release + 0.38) {
    if (p.regular) {
      const energy = sin(PI * clamp(age / (f.release + 0.21)));
      f.light(hand, 0.89, c, energy);
      f.illuminate(hand, c, 2.71 * energy, 3.46);
      f.sparks(hand, age * 2.47, 0.49, c, energy, f.dx * 0.53, 0.19, f.dz * 0.53, 0.36);
      f.flash(hand, 1.62, age - f.release, c);
    } else f.charge(p.side, +archetype.slice(1) - 13, c);
  }
  const last = (tick - p.pulses.at(-1)) * DT;
  if (!f.field.filming) outline(f, spec, last);
  if (spec.shield && p.shape !== 'cross' && f.after >= 0 && f.remaining > 0) {
    const r = p.radius;
    const u = smooth(0, 0.44, f.after);
    const opacity = smooth(0, 0.61, f.remaining);
    f.dome(f.target, r * u, r * 0.43 * u, c, 0.57 * opacity, age * 0.18, age);
    f.seal(f.target, r, c, opacity * 0.84, -age * 0.28, 12);
  }
  const lift = p.regular ? 0.98 : 1.24;
  for (let i = 0; i < p.pulses.length; i++) {
    const t = (tick - p.pulses[i]) * DT;
    const linger = spec.visual === 'snare' || spec.visual === 'chains' ? spec.stun : lift;
    if (t < -f.flight || (t > linger && !(spec.shield && f.remaining > 0 && p.shape === 'cross'))) continue;
    const u = clamp(1 + t / f.flight);
    const fade = smooth(0, 0.22, u) * (1 - smooth(0.24, linger, t));
    moves[spec.visual](f, t, u, fade, i);
  }
}
