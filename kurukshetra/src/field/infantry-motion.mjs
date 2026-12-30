import { impactLoad, motionIndex } from './motion.mjs';
import { strideBlend, strideOffset } from './gait.mjs';

// A pose is shared by the suit's material batches and its ground contacts.
const contacts = new WeakMap();
export const infantryFeet = (samples, id) => contacts.get(samples)?.get(id)?.feet;

const phaseOffset = (id) => id * 0.61803398875;
const tau = Math.PI * 2;
const cycle = (n) => n - Math.floor(n);
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.max(0, Math.min(v, 1));
const pulse = (x) => (1 - clamp(x * x)) ** 2;
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));

const rhythm = {
  5: { stride: 1.015, cadence: 0.091, idle: 0.0042 },
  7: { stride: 1.068, cadence: 0.114, idle: 0.0049 },
};
const slowMotion = 5.4;
export function infantryBeltSpeed(kind) {
  const { stride, cadence } = rhythm[kind];
  return (stride * cadence * 60) / slowMotion;
}

// The glTF exports height and depth only. Lateral hinge coordinates match
// proportions() in tools/vehicles/infantry.py, in the centered mesh frame.
export function suitRig(anchors, kind, span) {
  const T = globalThis.THREE,
    guard = kind === 5;
  const unit = anchors[1] / (guard ? 4.575 : 4.655);
  const center = (guard ? -0.451055 : 0.073137) * unit;
  const across = guard
    ? [-0.471, -0.673, -0.739, -0.819, 0.471, 0.673, 0.739, 0.819, -1.213, -1.539, 1.213, 1.653, 0]
    : [-0.419, -0.766, -0.864, -0.973, 0.419, 0.469, 0.463, 0.412, -0.94, -1.576, 1.191, 1.529, 0.157];
  const joints = across.map((d, i) => new T.Vector3(center + d * unit, anchors[2 * i + 1], anchors[2 * i]));
  const root = joints[0].clone().setX(center);
  const legs = [0, 4].map((i) => {
    const lengths = [i, i + 1, i + 2].map((k) =>
      Math.hypot(joints[k + 1].z - joints[k].z, joints[k].y - joints[k + 1].y),
    );
    const angles = [i, i + 1, i + 2].map((k) =>
      Math.atan2(joints[k + 1].z - joints[k].z, joints[k].y - joints[k + 1].y),
    );
    // Reserve a little knee flex. At full extension even a small change
    // in reach would whip the hinge straight at the end of a long step.
    return { i, lengths, angles, reach: lengths[0] + lengths[1] + lengths[2] - 0.009 };
  });
  return {
    joints,
    legs,
    guard,
    root,
    stanceWidth: guard ? 0.066 : 0.057,
    stanceLead: root.z + (guard ? 0.003 : 0.007),
    span,
    unit,
    ...rhythm[kind],
  };
}

// A print lasts 32 ticks and a sole carries water for 26 ticks before
// that. This also covers slow formation steps beyond the pose window.
const oldestContact = 9 - 58;
function contactRow(samples, i) {
  if (i >= 0) return samples.rows[i];
  const past = (samples.wash ??= []);
  return (past[-i] ??= motionIndex(samples.replay?.get(samples.rows[9].t + i - 9)));
}

export function recentSteps(samples, id, visit) {
  const pose = contacts.get(samples)?.get(id);
  if (!pose?.length || !samples.replay) return;
  const { alpha } = samples;
  const { rig, length } = pose;
  const stride = length * rig.span;
  const phase = phaseOffset(id);
  let previous;
  for (let i = oldestContact; i <= 10; i++) {
    const row = contactRow(samples, i);
    const b = row?.steering?.get(id);
    const a = previous?.steering.get(id);
    const from = previous;
    previous = b && row;
    if (!a || !b || a.travel === b.travel) continue;
    const step = Math.floor(2 * (b.travel / stride + phase));
    const target = (step * 0.5 - phase) * stride;
    if (target <= a.travel) continue;
    const t = (target - a.travel) / (b.travel - a.travel);
    const age = 10 + alpha - i - t;
    if (age < 0) continue;
    // Use the planted ankle's quantized translation and shortest yaw arc.
    const u = from.live.get(id),
      v = row.live.get(id);
    const yaw = a.yaw + wrap(b.yaw - a.yaw) * t;
    const side = step % 2;
    const across = (rig.root.x + (side ? 1 : -1) * rig.stanceWidth) * rig.span;
    const front = (rig.stanceLead + 0.25 * (length + rig.unit)) * rig.span;
    const x = mix(u[3], v[3], t) / 100 + across * Math.cos(yaw) + front * Math.sin(yaw);
    const z = mix(u[4], v[4], t) / 100 - across * Math.sin(yaw) + front * Math.cos(yaw);
    visit(x, z, yaw, age, step, side, rig.unit * rig.span);
  }
}

// The render position is quantized to centitiles. Reconstruct the planted
// ankle at the instant of contact in that same frame, then bring it back
// into today's hull space. Short turns keep the boot where it landed.
function plant(foot, rig, action, p, run) {
  const { samples, id, distance, yaw, x, z } = action;
  const { alpha } = samples;
  const target = distance - p * action.length * rig.span;
  if (target < 0) return;
  for (let k = 9; k >= oldestContact; k--) {
    const from = contactRow(samples, k);
    const a = from?.steering.get(id);
    if (!a) return;
    if (a.travel > target) continue;
    const to = contactRow(samples, k + 1);
    const b = to?.steering.get(id);
    if (!b || b.travel === a.travel) continue;
    const t = (target - a.travel) / (b.travel - a.travel);
    const age = 9 + alpha - k - t;
    foot.age = Math.max(0, age) / 20;
    const hold = run * run * clamp((0.68 - p) / 0.18);
    if (hold === 0) return;
    const u = from.live.get(id),
      v = to.live.get(id);
    const dx = (mix(u[3], v[3], t) / 100 - x) / rig.span,
      dz = (mix(u[4], v[4], t) / 100 - z) / rig.span;
    const delta = wrap(a.yaw + wrap(b.yaw - a.yaw) * t - yaw);
    const c = Math.cos(delta),
      s = Math.sin(delta);
    const front = foot.z + p * action.length;
    const across = dx * Math.cos(yaw) - dz * Math.sin(yaw) + foot.x * (c - 1) + front * s;
    const forward = dx * Math.sin(yaw) + dz * Math.cos(yaw) + front * c - foot.x * s - foot.z;
    // On a hard reversal the foot must release before the hip twists
    // through it. Limit only the correction, never the prescribed path.
    const k1 =
      hold / Math.max(1, Math.abs(across) / 0.047, Math.abs(forward) / 0.044, Math.abs(delta) / 0.46);
    foot.x += across * k1;
    foot.z += forward * k1;
    foot.yaw = delta * k1;
    return;
  }
}

// The hull already follows the average grade. Sample the residual at the
// heel and toe so a foot bridging a break in slope can tip independently.
function groundBoot(foot, rig, action, weight) {
  const { ground, hull } = action;
  const { span, unit } = rig;
  const e = hull.elements;
  function grade(d) {
    const x = (foot.x + Math.sin(foot.yaw) * d) * span;
    const z = (foot.z + Math.cos(foot.yaw) * d) * span;
    const h = ground(e[12] + e[0] * x + e[8] * z, e[14] + e[2] * x + e[10] * z);
    return (h + 0.003 - e[13] - e[1] * x - e[9] * z) / (span * e[5]);
  }
  const heel = grade(-0.378 * unit),
    toe = grade(0.858 * unit);
  const tilt = Math.atan2(heel - toe, 1.236 * unit);
  foot.pitch += weight * Math.max(-0.3, Math.min(0.3, tilt));
  foot.y += weight * Math.max(-0.057, Math.min(0.066, mix(heel, toe, 0.378 / 1.236)));
}

// Plant for half a cycle at exactly the negative ground speed. The swing
// retracts the heel first, clears the toe, then reaches past the next plant
// so the sole is already moving backwards at touchdown.
function footPath(rig, i, phase, run, action) {
  const { guard, root, joints } = rig;
  const ankle = joints[i + 3],
    side = i ? 1 : -1;
  const p = cycle(phase + (i ? 0.5 : 0));
  // A Guard has a preferred leading boot. Vary the stance at rest only,
  // independent of breath and alertness so both soles remain planted.
  const stagger = side * (action.stance ?? 0);
  // Catch a stop on the loaded boot. Let the free leg come down before
  // lifting that boot for the final short step back into the rest stance.
  const support = clamp(0.5 + 3 * Math.sin(p * tau));
  const settle = (action.settle ?? 0) * support;
  run = clamp(run + (action.hold ?? 0) * support);
  // Start folding sooner, then ease the knee down over the forward
  // reach. The quintic still meets ground velocity at either end.
  const energy = action.energy ?? 0;
  const free = Math.max(0, 2 * p - 1);
  const t = free + (0.12 * energy + 0.61 * (1 - 2 * free)) * free * (1 - free);
  const height = Math.sin(Math.PI * t) ** 2 * run;
  const foot = {
    x: mix(ankle.x + 0.014 * stagger, root.x + side * rig.stanceWidth, run) + side * 0.018 * height,
    y: ankle.y + 0.049 * settle + (guard ? 0.105 : 0.18) * height * (1.32 - 0.66 * t + 0.14 * energy),
    z: mix(
      ankle.z + 0.089 * stagger,
      rig.stanceLead + (action.length ?? rig.stride) * strideOffset(p, t),
      run,
    ),
    pitch: height * (guard ? 0.87 : 1.28) * (1.28 - 1.96 * t),
    yaw: 0,
    age: run > 0.3 && !action.current ? p / (20 * rig.cadence * run) : Infinity,
  };
  if (action.current && run > 0 && p < 0.68) plant(foot, rig, action, p, run);
  if (action.ground && action.hull && height < 0.8) groundBoot(foot, rig, action, clamp(1 - height / 0.8));
  if (action.run !== undefined) {
    // Rotate about the edge still in contact. The treads run between
    // -0.378 and +0.858 from the ankle in the original boot mesh.
    const heel = pulse(Math.min(p, 1 - p) / 0.106);
    const toe = pulse((p - 0.5) / 0.167);
    const a = run * ((guard ? 0.38 : 0.52) * toe - 0.178 * heel);
    const pivot = (a > 0 ? 0.858 : -0.378) * rig.unit;
    // Follow the loaded tread as the sole rolls, independent of the
    // terrain pitch. Keep the center intact for water and tread prints.
    foot.pressure = (pivot - 0.25 * rig.unit) * rig.span * clamp(Math.abs(a) / 0.19);
    const advance = pivot * (1 - Math.cos(a)) + ankle.y * Math.sin(a);
    foot.y += pivot * Math.sin(a) + ankle.y * (Math.cos(a) - 1);
    foot.x += Math.sin(foot.yaw) * advance;
    foot.z += Math.cos(foot.yaw) * advance;
    foot.pitch += a;
  }
  return foot;
}

// Matrices operate in normalized suit space until the last write. Share
// scratch across joints so changing the gait doesn't allocate a skeleton.
const scratch = [];
function solve(rig, rows, stride, rest, run, action = {}) {
  const T = globalThis.THREE;
  const { guard, span, joints: j, legs, root } = rig;
  const { turn = 0, push = 0, hit = 0, brace = 0 } = action;
  const { stance = 0, crouch = 0, alert = 0, lateral = 0, forward = 0 } = action;
  const { duck = 0, away = 0, energy = 0 } = action;
  const planted = (1 - run) * stance;
  const ready = (1 - run) * alert;
  // A Guard leading with the shield-side foot can sink behind the rim.
  // A free-side lead keeps the hips high and the exposed shoulder back.
  const tuck = ready * Math.max(0, stance);
  const phase = stride * tau,
    idle = rest * tau;
  const weight = (t) => 0.91 * Math.sin(t) + 0.09 * Math.sin(3 * t);
  const breathe = Math.sin(2 * idle - 0.8);
  const load = weight(idle),
    support = -Math.sin(phase - 0.14);
  const shift = mix(0.048 * load, (guard ? 0.047 : 0.034) * support, run) + turn * 0.019 + 0.022 * planted + 0.041 * lateral + 0.032 * away;
  const sway = (guard ? 0.066 : 0.073) * (weight(idle - 0.54) - load);
  const bank =
    mix(sway, (guard ? 0.087 : 0.084) * Math.sin(phase - 0.57), run) + 0.13 * turn + 0.047 * planted + 0.231 * lateral + 0.181 * away;
  const lift = (peak) => Math.max(0, Math.cos(idle - peak)) ** 3;
  const guardUp = (1 - run) * lift(4.32) * (1 - alert);
  // Shield carry rolls between steps on the slower breathing clock. The
  // forearm follows the shoulder so the rim rises before it swings out.
  const carry = guard ? (run + ready) * (0.18 * stance + 0.13 * load) : 0;
  const brake = action.settle ?? 0;
  // Load the pelvis on contact, then let the breastplate and shield
  // pitch through as the legs rebound. Guard armor carries more inertia.
  // A load on the shield side changes the timing of the dip and arm
  // follow-through. Keep the foot clock tied to distance on both sides.
  const laden = guard ? Math.sin(phase + 0.52) : 0;
  const spring = Math.cos(2 * phase - 1.56 + 0.16 * laden);
  const catchStep = pulse((cycle(2 * stride) - 0.225) / 0.224);
  const follow = Math.cos(2 * phase - 2.25 + 0.31 * laden);
  const lean =
    mix(
      0.027 * weight(idle - 0.39) - 0.026 * breathe,
      (guard ? 0.18 : 0.22) + (guard ? 0.023 : 0.046) * follow + 0.034 * energy,
      run,
    ) +
    crouch * mix(0.134, 0.092, run) +
    ready * 0.076 + tuck * 0.145 +
    0.09 * push -
    0.038 * hit +
    0.198 * forward +
    0.038 * brace +
    0.043 * brake +
    0.18 * duck;
  const twist =
    -(guard ? 0.185 + 0.023 * stance : 0.202) * Math.cos(phase - 0.24 - 0.13 * laden) * run +
    0.12 * turn +
    0.164 * lateral -
    mix(0.235, 0.107, run) * stance;
  const rise =
    mix(
      (guard ? -0.015 : -0.011) + 0.009 * breathe + 0.004 * load,
      (guard ? -0.056 : -0.053) - (guard ? 0.029 : 0.036) * spring - (guard ? 0.009 : 0.013) * catchStep,
      run,
    ) -
    mix(0.058, 0.018, run) * crouch -
    0.032 * ready - 0.088 * tuck -
    0.036 * Math.abs(push) -
    0.056 * hit -
    0.019 * brace -
    0.019 * brake -
    0.068 * duck;
  const lead = mix((guard ? 0.014 : -0.022) * load, -0.012 * follow, run) + 0.034 * forward + 0.037 * tuck;

  const angle = new T.Euler(0, 0, 0, 'YXZ');
  const anchor = new T.Vector3();
  function pose(n, from, to, pitch, yaw = 0, roll = 0, parent) {
    const m = (scratch[n] ??= new T.Matrix4());
    m.makeRotationFromEuler(angle.set(pitch, yaw, roll));
    anchor.copy(from).applyMatrix4(m).negate().add(to);
    m.setPosition(anchor);
    if (parent) m.premultiply(parent);
    return m;
  }
  const trunk = pose(0, root, { x: root.x + shift, y: root.y + rise, z: root.z + lead }, lean, twist, -bank);
  const feet = legs.map(({ i }) => footPath(rig, i, stride, run, action));
  // Settle both hips together if the leading boot needs the last of the
  // leg's extension. A fixed sole must never drag the knee past its stop.
  let settle = 0;
  for (const [index, { i, reach }] of legs.entries()) {
    const hip = j[i].clone().applyMatrix4(trunk),
      foot = feet[index];
    const h = Math.sqrt(
      reach * reach + (j[i].x - j[i + 3].x) ** 2 - (hip.x - foot.x) ** 2 - (hip.z - foot.z) ** 2,
    );
    settle = Math.max(settle, hip.y - foot.y - h);
  }
  trunk.elements[13] -= settle;
  for (const [index, { i, lengths, angles }] of legs.entries()) {
    const hip = j[i].clone().applyMatrix4(trunk),
      foot = feet[index];
    const dx = hip.x - foot.x,
      dy = hip.y - foot.y,
      dz = foot.z - hip.z;
    const across = j[i].x - j[i + 3].x;
    // Unroll the leg into its hinge plane. Distribute flex between the
    // kneecap and lower linkage instead of driving the thigh like a piston.
    const h = Math.sqrt(dx * dx + dy * dy - across * across);
    const roll = Math.atan2(dx, dy) - Math.atan2(across, h);
    const d = Math.hypot(h, dz);
    const [a, b, c] = lengths;
    const shank = b + c - (a + b + c - d) * 0.39;
    const hinge = (u, v, w) => Math.acos(Math.min(1, (u * u + v * v - w * w) / (2 * u * v)));
    const thigh = Math.atan2(dz, h) + hinge(d, a, shank);
    const axis = thigh + hinge(a, shank, d) - Math.PI;
    const link = [thigh, axis - hinge(shank, b, c), axis + hinge(shank, c, b)];
    // Swivel the folded chain about hip-to-ankle. Each knee drives out
    // past the loaded leg while both endpoints stay on the solved path.
    const swivel = (i ? -1 : 1) * run * (guard ? 0.28 : 0.171);
    const open = (scratch[14] ??= new T.Matrix4());
    if (run) open.makeRotationAxis(anchor.subVectors(foot, hip).normalize(), swivel);
    const pivot = hip;
    for (let k = 0; k < 3; k++) {
      // Rotate about X before rolling the assembled leg around Z.
      const m = (scratch[i + k + 1] ??= new T.Matrix4());
      m.makeRotationFromEuler(angle.set(angles[k] - link[k], 0, -roll, 'ZXY'));
      if (run) m.premultiply(open);
      anchor
        .copy(j[i + k])
        .applyMatrix4(m)
        .negate()
        .add(pivot);
      m.setPosition(anchor);
      pivot.copy(j[i + k + 1]).applyMatrix4(m);
    }
    angle.order = 'YXZ';
    pose(i + 4, j[i + 3], foot, foot.pitch, foot.yaw);
    // Sole center, including the ankle rotation and actual boot tread.
    const toe = 0.25 * rig.unit,
      ankle = j[i + 3].y;
    const c0 = Math.cos(foot.pitch),
      s0 = Math.sin(foot.pitch);
    const forward = toe * c0 - ankle * s0;
    foot.z = span * (foot.z + Math.cos(foot.yaw) * forward);
    foot.x = span * (foot.x + Math.sin(foot.yaw) * forward);
    foot.y = span * (foot.y - toe * s0 - ankle * c0);
  }
  const drag = 0.085 * (load - weight(idle - 0.82));
  for (const i of [8, 10]) {
    const side = i === 8 ? -1 : 1;
    const shield = guard && i === 10;
    const arc = guard ? (shield ? 0.128 : 0.51 + 0.091 * stance) : 0.75 + 0.08 * energy;
    const drive = side * arc * Math.cos(phase - (shield ? 0.31 : 0.12) - 0.14 * laden + 0.16 * energy);
    const high = shield ? 0.409 : guard ? 0.075 : i === 8 ? 0.11 : -0.26;
    const cycleArm = (guard ? 0.086 : 0.112) * side * weight(idle - 0.65);
    const sweep =
      mix(cycleArm, high + drive - (shield ? 0.049 : 0.034) * Math.cos(2 * phase - 2.8), run) +
      (shield ? 0.308 : -0.058) * guardUp +
      (shield ? 1 : -0.32) * carry +
      (shield ? 0.19 : -0.14) * tuck +
      (shield ? 0.23 : -0.088) * ready +
      (shield ? 0.131 : -0.119) * planted;
    const fore = side * (guard ? 0.072 : 0.108) * weight(idle - 1.06) + 0.038 * Math.sin(2 * idle - 1.47);
    const bend = shield ? 0.13 : guard ? 0.31 : i === 8 ? 0.97 : -0.34;
    const hand =
      mix(fore - cycleArm, bend + (shield ? 0.127 : 0.197) * side * Math.sin(phase - 0.52), run) +
      (shield ? 0.244 : 0.09) * (1 - run) * lift(4.64) * (1 - alert) -
      (shield ? 0.41 : -0.61) * carry -
      (shield ? 0.308 : -0.058) * guardUp +
      (shield ? -0.108 : 0.223) * planted +
      (shield ? -0.069 : 0.203) * ready;
    // Roll the exposed shoulder up and fold that arm toward the visor.
    // Blend out its swing so a blast at full reach can't overextend it.
    const cover = 0.55 * duck - 0.45 * side * away;
    const arm = pose(
      i + 1,
      j[i],
      j[i],
      mix(-sweep - (shield ? 0.49 : 0.19) * brace + 0.14 * hit - side * 0.128 * brake, -0.93, cover),
      0,
      -drag * (1 - run) + side * run * (shield ? 0.148 : 0.096) + 0.15 * lateral,
      trunk,
    );
    const curl = shield ? 0.44 : !guard && side > 0 ? 0.02 : 0.94;
    pose(i + 2, j[i + 1], j[i + 1], mix(-hand - 0.16 * brace + (shield ? 0.2 : -0.09) * hit, -curl, cover), 0, 0, arm);
  }
  const look = idle + (guard ? -0.73 : 0.62);
  const glance = (guard ? 0.153 : 0.213) * Math.tanh(1.86 * Math.sin(look)) + 0.022 * Math.sin(2 * look);
  const dip = 0.018 - 0.071 * Math.max(0, Math.cos(look - 0.47)) ** 4 - 0.019 * Math.sin(2 * look);
  pose(
    13,
    j[12],
    j[12],
    mix(dip - 0.08 * crouch - 0.069 * alert, -lean * 0.84 + 0.024 * Math.sin(2 * phase - 1.23), run) -
      0.129 * tuck -
      0.062 * hit + 0.26 * duck,
    mix(
      glance * (1 - brace) * (1 - 0.76 * alert) + 0.156 * planted,
      -0.82 * twist + (guard ? 0.77 * glance * (1 - brace) : 0),
      run,
    ) +
      0.22 * turn + 0.27 * away,
    0.58 * bank,
    trunk,
  );
  for (let n = 0; n < 14; n++) {
    const m = scratch[n].elements;
    for (let k = 0; k < 3; k++) rows.push(m[k], m[k + 4], m[k + 8], span * m[k + 12]);
  }
  return feet;
}

export function infantryPose(rows, rig, phase, walking) {
  solve(rig, rows, phase, phase, walking ? 1 : 0);
}

// Read the same destruction events as Combat.blast once per pose window.
// Only the cruiser is still airborne during this short response.
function groundBlasts({ rows, alpha, replay }) {
  const blasts = [];
  const rate = rows[9].steering ? 1 : 3;
  for (let i = 9; i > 9 - 9 / rate; i--) {
    const row = rows[i];
    if (!row || !replay) break;
    const events = replay.get(row.t)?.events;
    if (!events?.length) continue;
    for (const [type, id, x, z] of events) {
      if (type !== 1) continue;
      const lost = rows[i - 1]?.live.get(id);
      if (lost && lost[1] !== 9) blasts.push({ row, x, z, age: (9 + alpha - i) * rate });
    }
  }
  return blasts;
}

// Independent samples, never the previous draw, control all impulses. The
// live feed only knows one tick ahead, while film can anticipate a brace.
function response(samples, id, yaw, speed, x, z, ground, hull, guard) {
  const { rows, alpha } = samples;
  const energy = Math.sin(id * 1.711);
  const current = rows[9].steering?.get(id);
  const next = rows[10]?.steering?.get(id) ?? current;
  let turn = 0,
    push = 0,
    brace = 0,
    alert = 0,
    hold = 0,
    settle = 0;
  let run = speed;
  if (current) {
    const before = rows[8]?.steering.get(id) ?? current;
    const older = rows[7]?.steering.get(id) ?? before;
    const now = strideBlend(current, next, alpha);
    const prev = strideBlend(before, current, alpha);
    const past = strideBlend(older, before, alpha);
    run = clamp((now * 0.47 + prev * 0.34 + past * 0.19) * 1.33);
    push = speed - mix(older.speed, before.speed, alpha);
    turn = Math.tanh(wrap(yaw - before.yaw - wrap(current.yaw - before.yaw) * alpha) * 2);
  }
  for (let i = 5; i <= (current ? 10 : 11); i++) {
    const row = rows[i],
      age = 9 + alpha - i;
    if (!row) continue;
    if (row.aim.has(id)) {
      const peak = 1.2 - 0.46 * energy;
      brace += pulse((age - peak) / (age < peak ? peak + (current ? 1 : 2) : 3.8 - peak));
    }
    // A short moving average keeps the suit low between volleys without
    // snapping into the pose on the first active tick or when seeking.
    if (guard && current) {
      const since = row.steering?.get(id)?.fireAge ?? Infinity;
      alert += clamp((32 - since) / 16) * (i === 5 ? 1 - alpha : i === 10 ? alpha : 1);
    }
    if (row.steering?.get(id)?.speed === 0 && rows[i - 1]?.steering?.get(id)?.speed > 0) {
      hold += pulse((age - 1.26) / 2.26);
      settle += pulse((age - 2.6) / 1.85);
    }
  }
  // Measure separation at the flash. Marching past the wreck must never
  // swap shoulders or trigger a second flinch on the way out.
  let duck = 0, away = 0;
  for (const blast of (samples.blasts ??= groundBlasts(samples))) {
    const actor = blast.row.live.get(id);
    if (!actor) continue;
    const dx = actor[3] / 100 - blast.x, dz = actor[4] / 100 - blast.z;
    const range = Math.hypot(dx, dz);
    if (range >= 2.8) continue;
    const peak = 2.1 + 0.52 * range + 0.34 * cycle(phaseOffset(id));
    const weight = pulse(range / 2.8) * pulse((blast.age - peak) / (blast.age < peak ? peak : 9 - peak));
    duck += weight;
    away += weight * (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / Math.max(0.35, range);
  }
  const impact = impactLoad(samples, id, yaw);
  return {
    energy,
    turn,
    push,
    hold: clamp(hold),
    settle: clamp(settle),
    away: away / Math.max(1, duck),
    duck: clamp(duck),
    hit: impact?.load,
    lateral: impact?.lateral,
    forward: impact?.forward,
    brace: clamp(brace),
    alert: alert / 5,
    run,
    current,
    next,
    samples,
    id,
    yaw,
    x,
    z,
    ground,
    hull,
  };
}

// One solved row per visible actor. All material batches and both depth
// passes use this same palette, including an off-screen unit after a cut.
export function infantryPalette(rig, capacity) {
  const T = globalThis.THREE;
  const width = 3 * (1 + rig.joints.length),
    height = 2 * capacity;
  const pixels = new Float32Array(width * 4 * height);
  const map = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.FloatType);
  let frame,
    lastId,
    n = 0;
  const rows = [];
  function step(id, tick, speed, preview, samples, yaw, x, z, ground, hull) {
    const key = samples ?? tick;
    if (key !== frame) {
      frame = key;
      n = 0;
      lastId = null;
      map.needsUpdate = true;
      if (samples && !contacts.has(samples)) contacts.set(samples, new Map());
    }
    const actors = contacts.get(samples);
    if (lastId === id) return (n - 0.5) / height;
    lastId = id;
    const action = samples && response(samples, id, yaw, speed, x, z, ground, hull, rig.guard);
    // Small differences in build break the lockstep of an entire squad.
    // The same stride length drives both the phase and the boot position.
    const build = Math.sin(id * 2.399);
    if (action && rig.guard) {
      action.stance = -Math.cos(Math.PI * cycle(id * Math.SQRT2));
      action.crouch = 0.5 + 0.5 * build;
    }
    const rest = cycle(tick * rig.idle * (1 + 0.087 * build) + id * 0.384);
    const clock = preview === undefined ? tick : preview / slowMotion;
    let stride = cycle(clock * rig.cadence + phaseOffset(id));
    if (action?.current) {
      action.distance = mix(action.current.travel, action.next.travel, samples.alpha);
      action.length = rig.stride * (1 + 0.095 * action.energy);
      stride = cycle(action.distance / (action.length * rig.span) + phaseOffset(id));
    }
    rows.length = 0;
    const feet = solve(rig, rows, stride, rest, action?.run ?? speed, action ?? { run: speed });
    const row = (n + 0.5) / height;
    pixels.set(rows, n++ * width * 4);
    actors?.set(id, { feet, rig, length: action?.length });
    return row;
  }
  return { width, height, map, step };
}
