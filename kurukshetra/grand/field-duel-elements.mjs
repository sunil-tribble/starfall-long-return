import { tau, turn, pearl, gold, sky, ember, lunar, soil, ash, random, smooth } from './field-astra-math.mjs';

const { sin, cos, PI } = Math;
const corona = [1, 0.092, 0.009],
  storm = [0.027, 0.287, 1];

// Work in the plane normal to the moving weapon, including the ballistic
// pitch. A shot coming straight at the lens still has a round wave front.
function polar(f, p, axis, angle, radius, z = 0) {
  const horizontal = Math.hypot(axis.x, axis.z);
  const x = horizontal ? axis.z / horizontal : 1,
    dz = horizontal ? -axis.x / horizontal : 0;
  const side = radius * sin(angle),
    up = radius * cos(angle);
  return f.point(
    p.x + x * side + dz * axis.y * up + axis.x * z,
    p.y + up * horizontal + axis.y * z,
    p.z + dz * side - x * axis.y * up + axis.z * z,
  );
}

// A slower trunk with short-lived secondary streamers. Sliding the
// offsets through the same seeds avoids replacing the entire fork at once.
function lightning(f, from, to, clock, width, alpha, seed = 0) {
  const phase = clock * 15.1,
    stroke = Math.floor(phase);
  const mix = smooth(0.32, 1, phase - stroke);
  const amplitude = Math.min(0.21, from.distanceTo(to) * 0.145);
  let p = from;
  for (let i = 1; i <= 12; i++) {
    const u = i / 12,
      k = 37 * stroke + i + seed * 229;
    const r = amplitude * sin(PI * u);
    const v = f.point().lerpVectors(from, to, u);
    v.x += r * (random(k) * (1 - mix) + random(k + 37) * mix - 0.5);
    v.y += r * (random(k + 17) * (1 - mix) + random(k + 54) * mix - 0.5);
    v.z += r * (random(k + 23) * (1 - mix) + random(k + 60) * mix - 0.5);
    f.ray(p, v, width * 3.7, storm, alpha * 0.57);
    f.ray(p, v, width, pearl, alpha);
    if (i % 4 === 2) {
      const side = seed + i * turn;
      const q = f.radial(v, side, 1.43 * r, r * sin(phase + i));
      const end = f.radial(q, side + 0.82, r, r * cos(phase + i));
      f.ray(v, q, width, sky, 0.76 * alpha, width * 0.55);
      f.ray(q, end, width * 0.55, sky, 0.58 * alpha, 0.001);
      f.light(v, 0.064, sky, 0.73 * alpha);
    }
    p = v;
  }
}

function fire(f, from, to, clock, width, alpha) {
  const heat = 0.87 + 0.13 * sin(clock * 29);
  f.plume(from, to, width, corona, alpha, width * heat * 1.36, 0, width * 1.2, 0, clock);
  f.ray(from, to, width * 0.13, gold, alpha, width * 0.42, 0, width, 0);
  for (let i = 0; i < 9; i++) {
    const t = (clock * 2.7 + 8 + random(i)) % 1;
    const p = f.point().lerpVectors(from, to, random(i + 14));
    const lift = width * (1.28 + 2.84 * random(i + 21));
    const q = f.radial(p, i * turn, lift * t * 0.56, lift * t);
    const k = alpha * sin(PI * t);
    f.plume(p, q, width * 0.58, i % 4 ? corona : gold, k, 0.003, 0.029 * sin(i), 0, 0.042 * cos(i), i);
    f.light(q, width * 0.76, ember, k);
  }
}

// Solar prominences leave one foot of the sun, bend forward, and rejoin
// the rim. Hot cores persist as the outer tongues curl away into space.
function sun(f, center, axis, radius, t, alpha, count, depth) {
  const step = tau / count;
  for (let i = 0; i < count; i++) {
    const a = i * step + t * 0.77;
    const pulse = 0.5 + 0.5 * sin(i * turn + t * 11);
    const sign = i % 2 ? 1 : -1;
    const r = radius * (1.13 + 0.33 * random(i) + 0.19 * pulse);
    const p = polar(f, center, axis, a, radius, depth);
    const q = polar(f, center, axis, a + step, radius, depth);
    const peak = polar(
      f,
      center,
      axis,
      a + step * (0.51 + 0.21 * pulse),
      r,
      depth + sign * radius * (0.11 + 0.23 * pulse),
    );
    const flare = f.point().subVectors(peak, f.point().lerpVectors(p, q, 0.5));
    f.plume(p, q, 0.145 * radius, corona, 0.91 * alpha, 0.028 * radius, flare.x, flare.y, flare.z, 29 + i);
    f.ray(p, q, 0.021 * radius, ember, alpha, 0.009 * radius, flare.x, flare.y, flare.z);
    f.ray(p, q, 0.036 * radius, gold, 0.83 * alpha, 0.018 * radius);
    if (i % 2 === 0) {
      const ray = polar(f, center, axis, a, r * (1.17 + 0.18 * pulse), depth - 0.14 * radius);
      f.ray(p, ray, 0.044 * radius, gold, alpha * (0.51 + 0.44 * pulse), 0.001);
      f.light(p, 0.23 * radius, gold, alpha, 1, 0, 0.47);
    }
    f.light(peak, 0.26 * radius, ember, 0.68 * alpha);
  }
}

export function bowPower(f, e, age, alpha) {
  const { bowTop, bowBottom, bowGrip, tip, nock } = f.field.actors[e.from].sockets;
  if (!bowTop) return;
  const axis = f.point().subVectors(tip, nock).normalize();
  const clock = age + (e.sequence ?? 0);
  const heat = e.charged ? 1.42 : 1;
  const tension = 1 - smooth(-0.128, 0.064, age);
  const color = e.side ? corona : storm;
  const c = e.side ? gold : sky;
  const power = alpha * (0.34 + 0.66 * tension);
  for (const end of [bowTop, bowBottom]) {
    const sign = end === bowTop ? 1 : -1;
    const hinge = f
      .point()
      .lerpVectors(end, bowGrip, 0.54)
      .addScaledVector(axis, 0.135 + 0.183 * alpha * tension);
    const q = f.point().lerpVectors(hinge, tip, 0.1 + 0.9 * smooth(-0.68, -0.18, age));
    // Energy heats both limbs first, then follows the drawn string
    // toward the nock. Keep the string itself legible in silhouette.
    const pull = f.point().lerpVectors(end, nock, 0.81 * smooth(-0.7, -0.19, age));
    f.ray(end, pull, 0.018, c, 0.91 * power, 0.003);
    // Tighten the bloom as the travelling charge reaches the cheek.
    // A limb-sized billboard would paint over hair and the draw hand.
    const halo = 1 - .69 * smooth(-.56, -.21, age);
    f.light(pull, .103 * halo, c, power * (.49 + .51 * halo));
    for (let i = 0; i < 3; i++) {
      const k = (4 + clock * 2.61 + i / 3) % 1;
      const knot = f.point().lerpVectors(end, pull, k);
      const tail = f.point().lerpVectors(end, pull, Math.max(0, k - 0.165));
      const pulse = power * sin(PI * k);
      f.ray(tail, knot, 0.004, c, pulse, 0.012);
      f.light(knot, .064 * (1 - k * (1 - halo)), c, .88 * pulse);
    }
    f.plume(end, hinge, 0.044, color, 0.91 * power, 0.079 * heat, 0, 0, 0, sign);
    f.plume(hinge, q, 0.069 * heat, color, 0.91 * power, 0.022, 0, 0, 0, sign * 3);
    if (e.side) {
      fire(f, end, hinge, clock, 0.076 * heat, power);
      fire(f, hinge, q, clock + 0.36, 0.049 * heat, power);
    } else {
      lightning(f, end, hinge, clock, 0.012 * heat, power, sign);
      lightning(f, hinge, q, clock, 0.008 * heat, power, 2 * sign);
    }
    f.light(end, 0.38 * heat, color, power, 1, 0, 0.44);
    f.light(hinge, 0.29 * heat, c, 0.72 * power);
    // Material shears off each moving limb and curls in toward the point.
    for (let i = 0; i < 9; i++) {
      const u = (clock * 1.76 + random(i) + 4) % 1;
      const weight = power * sin(PI * u);
      const p = f.point().lerpVectors(end, tip, u);
      const tipward = u * 0.31 + 0.043 * sin(u * 6 + clock * 7 + i);
      p.addScaledVector(axis, tipward);
      const curl = polar(f, p, axis, turn * i + sign * u * 4, 0.086 + 0.076 * sin(u * PI), 0.08);
      f.ray(p, curl, 0.007, c, weight, 0.001);
      f.light(curl, 0.043, c, weight);
    }
  }
  if (!e.charged) return;
  const r = 0.044 + 0.288 * (1 - smooth(-0.214, 0.01, age));
  if (e.side) {
    sun(f, tip, axis, r, age, power, 14, 0.012);
    f.light(tip, 0.68, corona, 0.82 * power);
  } else {
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5 + clock * 4;
      const p = polar(f, tip, axis, a, r);
      const q = polar(f, tip, axis, a + PI * 0.5, r);
      lightning(f, p, q, clock, 0.008, power, i);
    }
  }
}

// Compression and the bowstring snap are anchored at release. Neither
// follows the wrist as the draw hand and bow separate in recovery.
export function releaseWind(f, origin, axis, time, hot, surge) {
  const life = surge ? 0.295 : 0.218;
  if (time >= life) return;
  const t = time / life,
    spread = 1 - (1 - t) ** 3;
  const power = smooth(0, 0.061, t) * (1 - smooth(0.07, 1, t));
  const color = hot ? gold : sky;
  const r = (surge ? 0.64 : 0.42) * spread + 0.041;
  let prev = polar(f, origin, axis, 0, r);
  for (let i = 1; i <= 26; i++) {
    const angle = (tau * i) / 26;
    const p = polar(f, origin, axis, angle, r * (1 + 0.06 * sin(5 * angle)), -r * 0.19 * sin(3 * angle));
    const flare = polar(f, origin, axis, angle, r * 1.17, -0.6 * r);
    f.ray(prev, p, 0.009, color, 0.61 * power, 0.004);
    f.plume(p, flare, 0.068, i % 4 ? lunar : color, 0.56 * power, 0.014, 0, 0, 0, i);
    prev = p;
  }
  f.sparks(origin, t * 0.91, r * 1.38, color, 0.87, -axis.x * 0.64, 0.16, -axis.z * 0.64, 0.38, 0.0052);
}

export function wake(f, e, head, axis, time, alpha, surge, sample) {
  const length = Math.min(time, surge ? 0.295 : 0.213);
  if (length <= 0) return;
  const width = (surge ? 1.36 : 0.86) * smooth(0, 0.062, length);
  const hot = e.side,
    core = hot ? gold : sky,
    hue = hot ? corona : storm;
  const tail = sample(length);
  // The metal point leads a translucent cone. Force the streamlines to
  // part around the shaft, keeping the actual fletching visible in pursuit.
  const cone = sample(length * 0.177);
  const shimmer = 0.5 + 0.5 * sin(37 * time);
  const forward = polar(f, head, axis, 0, 0, 0.022);
  let last = polar(f, cone, axis, 0, width * 0.147);
  for (let i = 1; i <= 16; i++) {
    const a = (i * tau) / 16;
    const p = polar(f, cone, axis, a, width * (0.147 + 0.018 * shimmer));
    f.ray(last, p, 0.005, lunar, 0.28 * alpha);
    if (i % 2 === 0) f.plume(forward, p, 0.024, lunar, 0.47 * alpha, width * 0.052, 0, 0, 0, i);
    last = p;
  }
  f.light(head, 0.4 * width, hue, alpha * 0.79, 1, 0, 0.36);
  if (!hot) lightning(f, tail, head, time, 0.013 * width, alpha * 0.73);
  for (let i = 0; i < (surge ? 6 : 3); i++) {
    const start = i * turn;
    const vent = polar(f, cone, axis, start, 0.112 * width);
    const end = polar(f, tail, axis, start + 0.42, width * (0.34 + random(i) * 0.49), 0);
    const bend = polar(f, f.point(0, 0, 0), axis, start + sin(15 * time + i), width * 0.225);
    f.plume(vent, end, width * 0.133, hue, 0.89 * alpha, 0.024, bend.x, bend.y, bend.z, i * 13);
    f.ray(vent, end, width * 0.021, i ? core : pearl, 0.67 * alpha, 0.002, bend.x, bend.y, bend.z);
  }
  // Sparks inherit some forward velocity before being shed. Sampling
  // earlier points on the arc keeps their emission sites steady in a pan.
  for (let i = 1; i <= 18; i++) {
    const lag = (time + random(i) * 0.235) % 0.235;
    if (lag >= time) continue;
    const base = sample(lag);
    const p = polar(f, base, axis, i * turn, width * (0.08 + lag * 2.14), lag * 1.76);
    const q = polar(f, p, axis, i * turn, width * 0.021, -0.11 - 0.78 * lag);
    const weight = alpha * (1 - smooth(0.03, 0.235, lag));
    f.ray(p, q, 0.008, core, weight, 0.001);
    f.light(p, 0.062, core, weight);
  }
  if (surge) {
    const lag = time % 0.26;
    const vapor = sample(lag);
    f.sparks(vapor, lag * 3.84, 0.43, core, 0.85 * alpha, -axis.x, 0.07, -axis.z, 0.21, 0.004);
  }
}

// A guard discharges sideways at the rim. Hand-cut tongues of flame
// bend around Karna's disc while Arjuna's arc finds several ground paths.
export function counter(f, point, yaw, t, flash, hot) {
  const travel = smooth(-0.016, 0.38, t);
  const radius = (0.72 + travel * 0.46) * flash ** 0.24;
  const axis = f.point(sin(yaw), 0, cos(yaw));
  const c = hot ? gold : sky;
  if (hot) sun(f, point, axis, radius, t, flash, 18, 0.134 - 0.34 * travel);
  else
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7 - t * 1.4;
      const p = polar(f, point, axis, a, radius, 0.098);
      const q = polar(f, point, axis, a + tau / 7, radius, 0.098);
      const peak = polar(
        f,
        point,
        axis,
        a + PI / 7,
        radius * (1.21 + 0.15 * sin(i * turn + 12 * t)),
        -0.089 - 0.22 * travel,
      );
      lightning(f, p, peak, t, 0.012, flash, i);
      lightning(f, peak, q, t, 0.009, flash, i + 8);
      f.light(peak, 0.213, sky, 0.9 * flash);
      if (t > 0 && i >= 2 && i <= 4) {
        const foot = f.ground(peak.x, peak.z);
        lightning(f, p, foot, t, 0.018, flash * travel, i * 4);
        f.sparks(foot, t * 3, 0.36, sky, flash, 0, 0.31, 0, 0.48, 0.005);
      }
    }
  if (t < 0) return;
  const swell = 1 - Math.exp(-10 * t);
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14;
    const start = polar(f, point, axis, a, 0.74 * swell, -0.06);
    const end = polar(f, point, axis, a - 0.41, 1.29 * swell, -0.85 * swell);
    f.plume(start, end, 0.113, c, 0.68 * flash, 0.021, 0, 0.082, 0, i);
    f.ray(start, end, 0.016, c, 0.87 * flash, 0.002, 0, 0.092);
  }
}

// Opposing wakes meet during the synchronized discharge. Their shared
// pressure wave fans upward while the two shafts continue undisturbed.
export function crossing(f, center, yaw, t) {
  if (t < -0.06 || t > 0.31) return;
  const age = Math.max(0, t),
    k = smooth(-0.06, 0.005, t) * (1 - smooth(0.019, 0.31, t));
  const rise = 1 - Math.exp(-8 * age);
  f.light(center, 0.71, pearl, 0.73 * k, 1, 0, 0.31);
  f.light(center, 1.83, gold, 0.62 * k, 0.024);
  if (t <= 0) return;
  const axis = f.point(sin(yaw), 0, cos(yaw));
  const shear = k * smooth(0, 0.029, age);
  for (const sign of [-1, 1]) {
    const c = sign > 0 ? sky : gold;
    const edge = f.radial(center, yaw, sign * 1.48 * rise);
    const top = f.radial(center, yaw, sign * 0.48 * rise, 1.68 * rise);
    // The two bow waves shear past each other in the vertical plane.
    // Keep their cores hollow so both fletchings read at closest approach.
    const lip = polar(f, center, axis, sign > 0 ? 0 : PI, 0.16 * rise);
    f.plume(lip, edge, 0.154, c, 0.82 * shear, 0.037, 0, sign * 0.64 * rise, 0, sign);
    for (let i = 0; i < 11; i++) {
      const angle = turn * i;
      const radius = rise * (0.77 + random(i + 13) * 1.37);
      const p = polar(f, center, axis, angle, radius, sign * rise * (0.32 + random(i) * 0.87));
      const tail = polar(f, center, axis, angle, 0.48 * radius, sign * rise * 0.19);
      f.ray(tail, p, 0.002, c, shear, 0.013, 0, sign * 0.082 * rise, 0);
      f.light(p, 0.053, c, shear);
    }
    f.sparks(
      center,
      age * 3.1,
      1.18,
      c,
      0.68 * shear,
      sign * 1.5 * sin(yaw),
      0.79,
      sign * 1.5 * cos(yaw),
      0.86,
      0.016,
    );
    if (sign > 0) lightning(f, lip, top, age, 0.023, shear);
    else fire(f, lip, top, age, 0.117, shear);
  }
}

// The lowest layer of the wake rolls grit away from the centreline.
export function groundWake(f, e, origin, point, time, span, yaw, surge) {
  const radius = surge ? 0.72 : 0.37;
  const count = surge ? 19 : 9;
  for (let i = 0; i < count; i++) {
    const u = (i + 1) / (count + 1),
      t = time - u * span;
    if (t <= 0 || t > 0.55) continue;
    const base = f.point().lerpVectors(origin, point, u);
    base.y = f.floor(base.x, base.z) + 0.041;
    const a = yaw + ((i % 2 ? 1 : -1) * PI) / 2;
    const k = smooth(0, 0.071, t) * (1 - smooth(0.11, 0.55, t));
    const edge = f.radial(base, a, (0.27 + 2.14 * t) * radius, (0.08 + 0.73 * t) * radius);
    f.smoke(edge, (0.18 + t) * radius, i % 4 ? soil : ash, 0.57 * k, i * 31);
    if (i % 3 === 1)
      f.sparks(
        base,
        t * 1.83,
        radius * 0.41,
        e.side ? gold : sky,
        0.49,
        0,
        radius * 0.34,
        0,
        radius * 0.5,
        0.004,
      );
    if (surge) f.crater(base, 0.33, e.side ? ember : sky, t, 0.48 * k, yaw, 1.61);
  }
}
