import { clamp01, cycle, ease } from './locomotion.js';

const T = globalThis.THREE;
const axis = new T.Vector3(),
  pole = new T.Vector3(),
  knee = new T.Vector3(),
  hip = new T.Vector3();
const from = new T.Vector3(),
  to = new T.Vector3(),
  offset = new T.Vector3();
const rotation = new T.Quaternion();
const { cos, sin, abs, max, min } = Math;
const wrap = (angle) => angle - 2 * Math.PI * Math.floor((angle + Math.PI) / (2 * Math.PI));

// Rotate the authored long axis onto the solved strut. If a step is just
// outside its reach, extend the piston along its axis, never across the shoe.
function link(matrix, start, end, a, b) {
  from.subVectors(end, start);
  to.subVectors(b, a);
  const length = from.length(),
    reach = to.length();
  from.divideScalar(length || 1);
  to.divideScalar(reach || 1);
  matrix.makeRotationFromQuaternion(rotation.setFromUnitVectors(from, to));
  if (abs(length - reach) > 0.00001) {
    const e = matrix.elements;
    const k = reach / length - 1;
    for (let j = 0; j < 3; j++) {
      const d = k * from.getComponent(j);
      e[4 * j] += to.x * d;
      e[4 * j + 1] += to.y * d;
      e[4 * j + 2] += to.z * d;
    }
  }
  offset.copy(start).applyMatrix4(matrix);
  matrix.setPosition(offset.subVectors(a, offset));
}

// Intersect spheres around the hip and ankle. Project the rest pole into
// the bend plane each frame, including the inverted knees of a siege walker.
function solve(leg, bones) {
  hip.copy(leg.hip).applyMatrix4(bones[0]);
  const ankle = leg.target;
  axis.subVectors(ankle, hip);
  const d = max(0.0001, axis.length()),
    a = leg.reach,
    b = leg.shin;
  axis.divideScalar(d);
  const along = d >= a + b ? (d * a) / (a + b) : max(-a, min(a, (a * a - b * b + d * d) / (2 * d)));
  const bend = Math.sqrt(max(0, a * a - along * along));
  pole.copy(leg.pole).addScaledVector(axis, -leg.pole.dot(axis)).normalize();
  knee.copy(hip).addScaledVector(axis, along).addScaledVector(pole, bend);
  link(bones[leg.upper], leg.hip, leg.knee, hip, knee);
  link(bones[leg.lower], leg.knee, leg.ankle, knee, ankle);
}

// Reconstruct touchdown at the same precision used by unitMotion.
// During a turn the anchored shoe must counter-rotate inside today's hull.
function anchor(foot, action, p, lead, stride) {
  const { samples, id, span, heading: yaw, x, z, travel, run, profile } = action;
  const live = samples?.rows[9].steering;
  if (!live || run < 0.05) return 0;
  const dist = travel + (action.corner ?? 0) * 0.177 - p * stride;
  if (dist < 0) return 0;
  const weight = run * (1 - ease(clamp01((p - profile.duty) / 0.18)));
  if (weight === 0) return 0;
  // The search visits each frame once. Its two endpoints can borrow the
  // frame cursors without allocating a pose for every leg and step.
  const grand = action.grand;
  const next = samples.rows[10]?.steering;
  let b = grand ? next?.sample(id) : next?.get(id);
  for (let j = 9; j >= -8; j--) {
    const row = j >= 0 ? samples.rows[j] : samples.replay?.get(samples.rows[9].t + j - 9);
    const a = grand ? row?.steering.wake(id) : row?.steering?.get(id);
    if (!a) break;
    const start = a.travel / span + a.corner * 0.177;
    if (b && start <= dist) {
      const length = b.travel / span + b.corner * 0.177 - start;
      if (length < 1e-7) break;
      const t = clamp01((dist - start) / length);
      const dx = (grand ? a.x + t * (b.x - a.x)
        : (Math.round(100 * a.x) * (1 - t) + Math.round(100 * b.x) * t) / 100) - x;
      const dz = (grand ? a.z + t * (b.z - a.z)
        : (Math.round(100 * a.z) * (1 - t) + Math.round(100 * b.z) * t) / 100) - z;
      const twist = wrap(a.yaw + t * wrap(b.yaw - a.yaw) - yaw);
      const c = cos(twist),
        s = sin(twist);
      const cross = dx * cos(yaw) - dz * sin(yaw) + foot.x * (c - 1) + lead * s;
      const forward = dx * sin(yaw) + dz * cos(yaw) + lead * c - foot.x * s - foot.z;
      // A hard reversal releases the old step rather than winding the knee
      // through the torso. Ordinary straight travel keeps the exact lock.
      const amount =
        weight / max(1, abs(cross) / (0.123 * span), abs(forward) / (0.145 * span), abs(twist) / 0.8);
      foot.x += cross * amount;
      foot.z += forward * amount;
      return twist * amount;
    }
    b = a;
  }
  return 0;
}

export function footwork(leg, bones, a) {
  const { span, run, sprint, stride, profile, hull, support, kind, faction } = a;
  const { duty, lift } = profile;
  const p = cycle(a.phase + leg.offset);
  const swing = clamp01((p - duty) / (1 - duty));
  // A quintic return catches up at ground speed and zero acceleration.
  const release = swing ** 3 * (10 + swing * (6 * swing - 15));
  // Recover the heel early in a sprint, then reach forward with the toe
  // lifted for contact. Keep both ends of the swing flat and stationary.
  const reach = sprint * (faction === 1 ? 0.41 : kind === 8 || kind === 4 ? 0.12 : 0.27);
  const rise = sin(Math.PI * (swing + reach * swing * (1 - swing))) ** 2;
  const foot = leg.target.copy(leg.ankle);
  const spread = kind === 5 ? 0.76 : kind === 3 ? 0.42 : 0.5;
  const lead = (foot.z += (leg.hip.z - foot.z) * spread * run) + stride * duty * 0.5 * span;
  foot.z += (duty * 0.5 - p + release) * stride * run * span;
  // Sweep the outside foot forward around the turn and point the toe
  // into the new heading. Both offsets disappear before the foot plants.
  const cut = a.grand ? a.steer * rise * run : 0;
  foot.x += leg.side * rise * run * span * (faction === 1 ? 0.082 : 0.037) + 0.031 * span * cut;
  foot.z -= leg.side * cut * stride * span * 0.069;
  const twist = anchor(foot, a, p, lead, stride) + 0.26 * cut;
  const toe = (a.grand ? 0.18 + reach * 0.41 : -0.21) * sin(2 * Math.PI * swing) * rise * run;
  const shoe = bones[leg.sole];
  if (!toe) shoe.makeRotationY(twist);
  else {
    // Ry(twist) Rx(toe), only during swing.
    const c = cos(twist), s = sin(twist), x = cos(toe), y = sin(toe);
    shoe.set(c, s * y, s * x, 0, 0, x, -y, 0, -s, c * y, c * x, 0, 0, 0, 0, 1);
  }
  foot.y -= leg.foot.y;
  const ground = leg.contact.set(foot.x, 0, foot.z).applyMatrix4(hull);
  // Residual terrain height after the hull has already taken the local grade.
  if (support) {
    const error = support(ground.x, ground.z) + 0.004 - ground.y;
    foot.y += max(-0.123 * span, min(0.13 * span, error / max(0.5, hull.elements[5])));
  }
  foot.y += rise * lift * run * span * (1 + reach);
  shoe.setPosition(offset.copy(leg.ankle).applyMatrix4(shoe).negate().add(foot));
  leg.contact.copy(leg.foot).applyMatrix4(shoe).applyMatrix4(hull);
  leg.age = clamp01(p / min(0.39, duty));
  solve(leg, bones);
}
