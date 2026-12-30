import { tau, turn, pearl, gold, sky, ember, random, smooth } from './field-astra-math.mjs';

const { sin, cos, PI } = Math;
const corona = [1, 0.095, 0.012],
  storm = [0.048, 0.32, 1];

// Flicker the small branches faster than the trunk. Both endpoints stay
// pinned to their sockets as the wrist rotates or the bow flexes.
function lightning(f, from, to, clock, width, alpha) {
  const trunk = Math.floor(13 * clock),
    fork = Math.floor(27 * clock);
  const amplitude = Math.min(0.24, from.distanceTo(to) * 0.085);
  let p = from;
  for (let i = 1; i <= 13; i++) {
    const u = i / 13;
    const seed = 37 * trunk + i;
    const r = amplitude * sin(PI * u);
    const v = f.point().lerpVectors(from, to, u);
    v.x += r * (random(seed) - 0.5);
    v.y += r * (random(seed + 17) - 0.5);
    v.z += r * (random(seed + 23) - 0.5);
    f.ray(p, v, width * 3.7, storm, alpha * 0.45);
    f.ray(p, v, width, pearl, alpha);
    if (i % 4 === 2) {
      const q = f.radial(v, seed, 1.46 * r, 0.9 * r * sin(fork + i));
      const end = f.radial(q, seed + fork, r, r * cos(fork + i));
      f.ray(v, q, width, sky, 0.76 * alpha, width * 0.55);
      f.ray(q, end, width * 0.55, sky, 0.58 * alpha, 0.001);
    }
    p = v;
  }
}

function fire(f, from, to, clock, width, alpha) {
  const heat = 0.84 + 0.16 * sin(clock * 29);
  f.plume(from, to, width, corona, alpha, width * heat * 1.36, 0, width * 2, 0, clock);
  f.ray(from, to, width * 0.13, gold, alpha, width * 0.42, 0, width, 0);
  for (let i = 0; i < 13; i++) {
    const t = (clock * 2.7 + 8 + random(i)) % 1;
    const p = f.point().lerpVectors(from, to, random(i + 14));
    const lift = width * (1.18 + 2.43 * random(i + 21));
    const q = f.radial(p, i * turn, lift * t * 0.52, lift * t);
    const k = alpha * sin(PI * t);
    f.plume(p, q, width * 0.56, i % 4 ? corona : gold, k, 0.003, 0.029 * sin(i), 0, 0.042 * cos(i), i);
    f.light(q, width * 0.71, ember, k);
  }
}

export function bowPower(f, e, age, alpha) {
  const { bowTop, bowBottom, bowGrip, tip, right } = f.field.actors[e.from].sockets;
  if (!bowTop) return;
  const axis = f.point().subVectors(tip, right).normalize();
  const clock = age + (e.sequence ?? 0);
  const width = e.charged ? 1.66 : 1.25;
  for (const end of [bowTop, bowBottom]) {
    // Draw from the curling limbs through the grip toward the arrow.
    // Split the current above and below the bow hand before release.
    const radius = 0.13 + 0.183 * alpha * (1 - smooth(-0.143, 0.066, age));
    const hinge = f.point().lerpVectors(end, bowGrip, 0.58).addScaledVector(axis, radius);
    const q = f.point().lerpVectors(hinge, tip, 0.1 + 0.9 * smooth(-0.67, -0.16, age));
    const color = e.side ? corona : storm;
    f.plume(end, hinge, 0.031, color, 0.82 * alpha, width * 0.063, 0, 0, 0, age);
    f.plume(hinge, q, width * 0.066, color, 0.91 * alpha, 0.016, 0, 0, 0, age + 0.2);
    if (e.side) {
      fire(f, end, hinge, clock, 0.061 * width, alpha);
      fire(f, hinge, q, clock + 0.4, 0.043 * width, alpha);
    } else {
      lightning(f, end, hinge, clock, 0.009 * width, alpha);
      lightning(f, hinge, q, clock + 0.4, 0.006 * width, alpha);
    }
    f.light(end, 0.32 * width, e.side ? ember : sky, alpha * 0.93, 1, 0, 0.44);
    f.light(hinge, 0.23 * width, e.side ? gold : sky, alpha * 0.64);
  }
}

// Trace a full wake of hot filaments or cold arcs. Samples are positions
// on the parabola, so a broadside pass and a pursuit shot share one trail.
export function wake(f, e, head, time, yaw, alpha, surge, sample) {
  const length = Math.min(time, surge ? 0.29 : 0.205);
  const along = cos(yaw),
    across = -sin(yaw);
  const width = (surge ? 1.57 : 1) * smooth(0, 0.064, length);
  const tail = sample(length);
  const hot = e.side;
  const core = hot ? gold : sky;
  const hue = hot ? corona : storm;
  f.plume(tail, head, 0.024, hue, alpha, width * 0.142, 0, (9.81 * length ** 2) / 8, 0, e.sequence);
  f.light(head, width * 0.42, hue, alpha * 0.79, 1, 0, 0.36);
  if (hot) fire(f, sample(length * 0.38), head, time, 0.087 * width, 0.75 * alpha);
  else lightning(f, tail, head, time, 0.014 * width, alpha * 0.86);
  for (let i = 0; i < (surge ? 4 : 2); i++) {
    let prev = head;
    for (let j = 1; j <= 15; j++) {
      const u = j / 15;
      const a = i * turn + u * (hot ? -6.3 : 8.42) + time * 13;
      const r = width * (0.045 + 0.206 * u) * smooth(0, 0.16, u);
      const p = sample(u * length);
      p.x += along * r * sin(a);
      p.y += r * cos(a);
      p.z += across * r * sin(a);
      const fade = alpha * (1 - u);
      f.ray(prev, p, width * (0.025 - 0.019 * u), i ? core : pearl, 0.82 * fade);
      f.light(p, 0.105 * width, hue, 0.59 * fade);
      prev = p;
    }
  }
}

export function counter(f, point, yaw, t, flash, c) {
  const travel = smooth(-0.021, 0.36, t);
  const radius = (0.743 + travel * 0.68) * flash ** 0.25;
  const dx = sin(yaw),
    dz = cos(yaw);
  const knot = (a, r, z) =>
    f.point(point.x + r * sin(a) * dz + z * dx, point.y + r * cos(a), point.z - r * sin(a) * dx + z * dz);
  // Facets iris open around the shield. Their tips recoil toward the
  // attacking bow and break into two counter-rotating rims.
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12 + 1.26 * t;
    const tip = knot(a, radius * 1.28, -0.03 - travel * 0.57);
    const color = i % 2 ? c : pearl;
    for (const sign of [-1, 1]) {
      const root = knot(a + sign * 0.2618, radius, 0.132);
      f.ray(root, tip, 0.008, color, flash * 0.9, 0.021, dx * -0.103, 0, dz * -0.103);
      f.plume(root, tip, 0.069, c, flash * 0.6, 0.004, 0, 0.009, 0, a);
    }
    f.light(tip, 0.088, color, flash, 1, 0, 0.61);
    if (travel && !(i % 2)) {
      const spur = knot(a - 0.49, radius * 1.47, -0.37 * travel);
      lightning(f, tip, spur, t + i, 0.008, flash * travel);
    }
  }
}
