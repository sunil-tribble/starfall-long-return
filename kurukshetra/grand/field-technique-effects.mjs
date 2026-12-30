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
    f.ray(last, j, width, f.tint, opacity);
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
        f.ray(a, b, 0.53, c, alpha * 0.72);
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
  f.debris(p, time, radius, 0.73, sparks, f.tint, true);
  f.smoke(f.above(p, radius * time * 0.24), radius * (0.43 + time), soil, fade * 0.51, p.x);
}
function wheel(f, t, u, fade, beat) {
  const { p, target, tint: c } = f;
  const r = p.radius * (0.46 + 0.54 * u);
  const h = 2 + (1 - u) ** 2 * r * 0.97 + Math.max(0, t) * 4.6;
  const base = f.above(target, h),
    spin = (beat ? -1 : 1) * (3 * t + sin(t * 4) * 0.42);
  const inner = p.innerRadius || r * 0.26;
  f.seal(base, r * 0.92, c, fade, spin, 16, 0, 2);
  f.seal(base, inner, gold, 0.9 * fade, -spin, 0, 0, 2);
  for (let j = 0; j < 24; j++) {
    const a = (j * PI) / 12 + spin;
    const edge = f.radial(base, a, r);
    const tip = f.radial(base, a + 0.3, r * 1.039);
    f.ray(
      f.radial(base, a - 0.046, inner),
      tip,
      r * 0.024,
      c,
      0.82 * fade,
      r * 0.06,
      cos(a) * r * 0.12,
      1.6,
      -sin(a) * r * 0.12
    );
    f.solid(f.arrows, tip, r * 0.28, pearl, fade, cos(a), 0.073, -sin(a), 3.1);
    f.light(edge, r * 0.21, c, 0.91 * fade);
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
    if (age < 0.16) {
      const alpha = fade * (1 - smooth(0, 0.16, age));
      f.solid(f.crags, body, size, c, alpha, sin(spin), 0.4, cos(spin), 1.24);
      f.light(body, size * 2.71, c, alpha * 0.88);
      for (let j = 0; j < 5; j++) {
        const q = f.radial(body, turn * j, size, 3 * cos(j));
        const point = f.radial(q, a, 7.1 * sqrt(k), 17 * k);
        f.ray(q, point, 0.91, c, alpha * 0.77, 0.082);
        f.smoke(point, size * 0.85, indigo, alpha * 0.55, seed + j);
      }
    }
    ripple(f, center, age, size * 2.2, 25);
    if (age >= 0) {
      f.rift(center, size * 2, a, c, 0.63 * fade);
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
    f.ray(foot, crown, 0.38, c, fade, 0.29, 0, 4 * rise);
    if (chains) {
      for (let j = 0; j < 11; j++) {
        const k = j / 10,
          link = f.above(foot, 0).lerp(crown, k);
        link.y += 16 * k * (1 - k) * rise;
        f.solid(f.shards, link, 0.79, indigo, fade, sin(a), j % 2, cos(a), 0.56);
        f.light(link, 1.7, c, 0.84 * fade);
      }
    } else {
      f.seal(foot, 3.3 * rise, c, 0.85 * fade, t * 0.61, 4);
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
  for (let i = 0; i < count; i++) {
    const seed = random(i),
      r = reach * (0.24 + 0.76 * seed);
    const foot = hook
      ? f.along(r, p.width * sin(7 * i))
      : sample(f, bearing + (random(i + 42) - 0.5) * 2 * p.angle, r, 0, 0.44, start);
    const hand = f.launch(1.4);
    const h = hook ? 3 : 7 + seed * 16;
    const front = clamp(u - drain ** (0.53 + 0.57 * seed)),
      back = clamp(front + (t < 0 ? -0.18 : 0.22));
    const a = f.above(hand, 0).lerp(foot, front),
      b = f.above(hand, 0).lerp(foot, back);
    a.y += h * 4 * front * (1 - front);
    b.y += h * 4 * back * (1 - back);
    f.ray(b, a, 0.09, c, fade, 0.97, 0, h * (front - back) ** 2);
    f.light(a, 3.87, c, fade);
    if (hook) {
      f.solid(f.shards, a, 1.49, iron, fade, sin(i + t * 6), 0.43, cos(i + t * 6));
      f.ray(hand, a, 0.17, gold, fade, 0.47, 0, 3);
    }
    ripple(f, foot, t, hook ? 6 : 4, 3);
  }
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
  const path = (q) => reach * (p.regular ? q : 0.67 * (1 - (1 - q) ** 9) + 0.33 * q);
  for (let i = -breadth; i <= breadth; i++) {
    const k = i / breadth;
    const yaw = bearing + p.angle * k * 0.76;
    const lag = Math.abs(k) * size * 0.7;
    const distance = path(u) + Math.max(0, t) * 13 - lag;
    if (distance < 0) continue;
    const horse = sample(f, yaw, distance, p.width * k * 0.82, 0.07, f.start);
    const visibility = fade * (1 - smooth(0, 0.38, t));
    f.put(f.riders, horse, size, c, 0.97 * visibility, yaw, poseRow(age * 1.65 + random(i), 1, 0), t * 6, 0);
    const head = f.radial(horse, yaw, size * 0.27, size * 0.49);
    f.light(head, size * 0.49, c, visibility * 0.86);
    if (!p.regular)
      f.ray(f.launch(1.45), horse, 0.14, c, visibility * (1 - smooth(0.24, 0.82, u)), 1.41, 0, 5);
    for (let j = 0; j < 4; j++) {
      const back = f.radial(horse, yaw, -size * (0.76 + j * 0.19), size * (0.16 + j * 0.047));
      f.ray(back, head, 0.08, c, 0.68 * visibility, 0.54, 0, 0.81 * j);
    }
    for (let j = 0; j < 6; j++) {
      const hit = 0.051 + random(i) * 0.1 - j * hoofbeat;
      const d = path(clamp(1 + hit / f.flight)) - lag;
      if (d <= 0) continue;
      const foot = sample(f, yaw, d, p.width * k * 0.82, 0.08, f.start);
      ripple(f, foot, t - hit, size * 0.48, 11);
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
      f.ray(top, next, 0.59, lunar, fade);
      f.light(top, 14, c, fade, 1, 0.12, 1);
      const end = f.above(top, 0).lerp(target, u);
      f.ray(top, end, 0.47, c, 0.91 * fade, 1.4);
    }
  } else {
    const hilt = f.above(rod, high * 0.91);
    f.ray(hilt, rod, 1.09, c, fade, 1.68);
    f.ray(hilt, rod, 4.29, c, 0.31 * fade, 5.86);
    f.solid(f.shafts, rod, high * 0.97, c, fade, 0, -1, 0, 1.46);
    for (let j = 0; j < 6; j++)
      f.seal(
        f.above(hilt, -high * (0.22 + 0.066 * j)),
        high * (0.21 - 0.023 * j),
        gold,
        0.89 * fade,
        t * 1.8,
        8,
        0,
        2
      );
  }
  f.flash(target, p.radius * 0.95, t, c);
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2;
    const tip = sample(f, a, p.radius * u);
    f.ray(f.above(target, 1), tip, p.width * 0.55, c, 0.59 * fade, 1.3);
    for (let i = 1; i <= 6; i++) {
      const foot = sample(f, a, (i * p.radius) / 6);
      const pulse = t - 0.024 * i;
      const ext = p.width * (0.86 + 0.69 * random(i + j));
      const up = f.above(foot, ext * smooth(-0.14, 0, pulse));
      f.ray(foot, up, 1.56, fire ? ember : c, 0.8 * fade, 0.16);
      if (fire) f.crest(foot, p.width * 0.86, ext, c, 0.87 * fade, t);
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
    ripple(f, sample(f, a - 1.43 * t, r), t, 6, 8);
  }
  f.ray(f.above(target, 18), target, 0.14, lunar, fade, 1.38);
  f.flash(target, 17, t, c);
}

function dice(f, t, u, fade, beat) {
  const { target, p, tint: c } = f;
  for (let j = 0; j < 5; j++) {
    const a = (j * tau) / 5 + beat * 0.61;
    const at = (p.innerRadius + p.radius) * 0.5;
    const contact = sample(f, a, at),
      size = 4.6 + random(j) * 1.7;
    const hop = clamp(t / 0.41);
    const y = 35 * (1 - u * u) + size + 19 * hop * (1 - hop);
    const body = f.radial(target, a, at - 11 * (1 - u) + hop * 4, y);
    const spin = 11 * (u - 1) + PI * 0.5 * hop;
    f.put(f.dice, body, size, c, fade, spin + PI * 0.5 * (j % 4), 0.58 * spin + PI * 0.5 * (j % 3), a, 0);
    f.light(body, 11, c, 0.71 * fade);
    f.ray(f.above(body, 18 * (1 - u)), body, 0.11, c, 0.68 * fade, 2.96);
    ripple(f, contact, t, 12.7, 19);
    ripple(f, contact, t - 0.41, 6, 12);
    if (t >= 0) f.seal(contact, 12 * sqrt(clamp(t * 2)), c, fade, t, 6);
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
    const a = (j * PI) / 6 + beat * 0.17;
    const petal = f.radial(target, a, r * 0.87 * opening, r * (0.64 - 0.36 * opening));
    const base = f.radial(target, a, r * 0.11, 0.28);
    const end = sample(f, a, r * 0.86);
    const w = r * 0.07;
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
      f.seal(end, r * 0.139, c, 0.91 * fade, -t * 0.89, 6);
      for (let i = 0; i < 5; i++) {
        const k = (random(i + j * 4) + t) % 1;
        const spark = f.radial(end, i * turn, r * 0.11, k * r * 0.31);
        f.light(spark, r * 0.046, c, fade * sin(PI * k));
      }
    }
  }
  if (t >= 0) f.dome(target, r * sqrt(clamp(5 * t)), r * 0.31 * fade, c, 0.55 * fade, t, t);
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
    const a = (i * tau) / petals + beat * 0.28;
    const base = sample(f, a, r * 0.81);
    const bend = sin(a) * r * 0.21;
    const k = f.above(crown, 0).lerp(base, u);
    f.ray(crown, k, 0.31, c, 0.87 * fade, 1.41, bend, r * 0.41, cos(a) * r * 0.21);
    const ring = sample(f, a + tau / petals, r * 0.81);
    f.ray(base, ring, 0.61, gold, 0.74 * fade, 0.67, 0, 7);
    f.light(k, r * 0.22, c, 0.96 * fade);
    if (t > 0) f.seal(base, 0.12 * r, c, 0.72 * fade, -t, 6);
  }

  for (let i = 0; i < 64; i++) {
    const a = i * turn,
      k = (random(i) + age * 0.74) % 1;
    const b = sample(f, a, r * sqrt(random(i + 12)), 0, k * r * 0.46);
    f.light(b, r * 0.046, i % 3 ? c : gold, fade * sin(k * PI));
    if (i % 3 === 0) f.ray(f.above(b, -r * 0.12), b, 0.064, c, fade * sin(k * PI), 0.46);
  }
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
    f.crest(foot, 7, r * 0.42 * u, c, 0.92 * fade, t);
    f.ray(high, crown, 1.42, gold, fade, 0.17, 0, r * 0.28);
    f.light(high, 11, c, fade);
    f.debris(foot, t, r * 0.52, 1, 28, c);
    for (let i = 0; i < 4; i++) {
      const h = (i * 1.62 + 1.1) * u,
        d = r * (0.84 - 0.094 * i);
      const ledge = f.radial(target, a, d, h),
        end = f.radial(target, a + PI / 2, d, h);
      f.ray(ledge, end, 1.26, c, fade);
      f.ray(f.above(ledge, -1), f.above(end, -1), 0.68, ember, 0.64 * fade);
      f.light(ledge, 6.2, c, fade);
    }
  }
  f.crest(target, r * 0.29, r * 0.94 * u, c, 0.96 * fade, t * 1.53);
  f.seal(crown, r * 0.16, c, 0.87 * fade, t * 0.68, 8, 0, 1);
  f.light(crown, r * 0.43, gold, 0.91 * fade, 1.09, 0.16, 0.47);
  f.flash(target, r, t, c);
}
function firestorm(f, t, u, fade, beat) {
  const { target, tint: c, p } = f;

  const r = p.radius;
  const front = r * (0.13 + 0.87 * sqrt(u));
  f.crest(target, front, r * 0.58 * fade, c, 0.87 * fade, t + beat);
  f.crest(target, p.innerRadius || front * 0.47, r * 1.16 * fade, ember, 0.91 * fade, t + beat * 0.5);
  f.flash(target, r, t, c);
  for (let j = 0; j < 11; j++) {
    const a = (tau * j) / 11 + beat;
    const radius = r * (0.32 + 0.62 * random(j));
    const b = sample(f, a, radius);
    const top = f.radial(target, a + 1.1, radius * 0.66, r * (0.49 + 0.78 * random(j + 34)));
    const end = f.above(b, 0).lerp(top, u);
    f.ray(b, end, 2.87, c, 0.64 * fade, 0.16, r * 0.18 * cos(a), r * 0.17, -r * 0.18 * sin(a));
    f.light(b, 14, c, 0.88 * fade);
    f.smoke(end, 11, ash, 0.71 * fade, a);
    ripple(f, b, t, 10, 11);
  }
  f.debris(target, t, r * 1.56, 1.24, 96, ember);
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
      f.ray(foot, column, 1.47, c, opacity, 1.47);
      f.ray(foot, column, 3.14, ember, opacity * 0.37, 2.38);
      f.solid(f.arrows, column, h, pearl, opacity, 0, 1, 0, 1.23);
      f.light(column, p.width * 0.63, c, opacity);
      ripple(f, foot, t, p.width, 12);
    }
    for (let k = 0; k < 3; k++) f.ray(top, crown, 1.08, c, opacity, 1.08, 0, h * (0.12 + 0.11 * k));
    f.buckler(f.above(center, h * 0.53), p.width * u, a, c, 0.71 * opacity, 1);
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
  const tip = f.along(d, 0, 1 + h * (1 - u));
  const side = beat ? -1 : 1;
  const cant = (arc ? PI / 2 : 0.94) * side * (1 - u * 0.92);
  const axis = f.point(cos(bearing) * sin(cant), -cos(cant), -sin(bearing) * sin(cant));
  const root = f.above(tip, 0).addScaledVector(axis, -h * 1.28);
  if (!arc) {
    const haft = f.above(root, 0).addScaledVector(axis, -h * 0.29);
    const l = f.radial(root, bearing + PI / 2, -h * 0.28),
      r = f.radial(root, bearing + PI / 2, h * 0.28);
    f.ray(l, r, 1.96, gold, fade, 1.96, 0, -1);
    f.ray(root, haft, 1.02, c, fade, 1.31);
    f.ray(root, tip, h * 0.13, c, fade, 0.42);
    f.solid(f.sabers, tip, h * 1.28, c, fade, axis.x, axis.y, axis.z, 1);
  }
  for (let i = 0; i < 9; i++) {
    const k = 1 - i / 9;
    const distance = reach * clamp(u - i * 0.024);
    const left = f.along(distance, -w, 1 + (i * 1.09 + 2.3) * (1 + 0.65 * side));
    const right = f.along(distance, w, 1 + (i * 1.09 + 2.3) * (1 - 0.65 * side));
    const x = sin(bearing) * w * 0.53,
      z = cos(bearing) * w * 0.53;
    f.ray(left, right, k * 0.92, c, fade * k, 1.21, x, 4, z);
  }
  for (let i = 1; i < 13; i++) {
    const at = i / 12;
    const foot = f.along(reach * at);
    const age = t + 0.12 * (1 - at);
    if (age < 0) continue;
    ripple(f, foot, age, w * 0.58, 8);
    for (const sign of [-1, 1]) {
      const s = sign * (arc ? at : 1);
      f.ray(foot, f.along(reach * at, w * s, 4 + 8 * sin(PI * at)), 1.44, c, 0.82 * fade, 0.07, 0, 1);
    }
  }
  if (!arc) f.ray(f.start, f.target, w * 0.33, c, fade * 0.56, 1.97, 0, 1);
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
    const age = t - 0.08 * random(i + 46);
    const length = hunt && r > 72 ? 9.7 : night ? 7.3 : 5.4;
    f.arrow(
      hand,
      b,
      1 + age / f.flight,
      (night ? 31 : hunt ? 14 : 7) * (0.22 + 0.78 * seed),
      length,
      c,
      fade,
      0.32
    );
    if (i % 3 === 0) ripple(f, b, age, length * 0.78, 7);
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
    f.buckler(apex, p.width * 0.78, bearing, c, alpha, smooth(0, 0.34, age));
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
    f.arrow(start, b, 1 + k / f.flight, 1.84, spear ? 12 : 5, c, fade, 0.41);
    if (i % 3 === 0) ripple(f, b, k, spear ? 7 : 4.7, 5);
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
      f.light(hand, 0.89, c, sin(PI * clamp(age / (f.release + 0.21))));
      f.flash(hand, 1.62, age - f.release, c);
    } else f.charge(p.side, +archetype.slice(1) - 13, c);
  }
  const last = (tick - p.pulses.at(-1)) * DT;
  outline(f, spec, last);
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
