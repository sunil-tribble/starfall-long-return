// Lengths are in authored hull spans. Duty is the planted fraction of
// each stride. Separate contact timings give each chassis its own rhythm.
export const gait = [
  {
    5: { stride: 0.86, duty: 0.54, lift: 0.116, roll: 0.066, rise: 0.043, lean: 0.16 },
    1: { stride: 1.02, duty: 0.4, lift: 0.135, roll: 0.043, rise: 0.069, lean: 0.1 },
    3: { stride: 0.81, duty: 0.58, lift: 0.128, roll: 0.115, rise: 0.048, lean: 0.134 },
    8: { stride: 0.59, duty: 0.65, lift: 0.091, roll: 0.077, rise: 0.033, lean: 0.061 },
    4: { stride: 0.52, duty: 0.71, lift: 0.074, roll: 0.059, rise: 0.024, lean: 0.05 },
  },
  {
    5: { stride: 1.01, duty: 0.38, lift: 0.154, roll: 0.074, rise: 0.088, lean: 0.156 },
    1: { stride: 0.94, duty: 0.43, lift: 0.139, roll: 0.079, rise: 0.052, lean: 0.11 },
    0: { stride: 0.78, duty: 0.51, lift: 0.102, roll: 0.086, rise: 0.048, lean: 0.062 },
    3: { stride: 0.99, duty: 0.55, lift: 0.129, roll: 0.116, rise: 0.065, lean: 0.127 },
    8: { stride: 0.57, duty: 0.63, lift: 0.09, roll: 0.09, rise: 0.041, lean: 0.057 },
    4: { stride: 0.81, duty: 0.72, lift: 0.134, roll: 0.103, rise: 0.052, lean: 0.095 },
  },
  {
    5: { stride: 0.94, duty: 0.48, lift: 0.129, roll: 0.064, rise: 0.053, lean: 0.124 },
    3: { stride: 0.99, duty: 0.68, lift: 0.171, roll: 0.082, rise: 0.041, lean: 0.11 },
  },
];

// Cruise pitch, turn authority, heave, suspension and cycles per second.
// Mechanical flyers trim out at speed. The living fleet beats its wings
// or contracts its bell. The Fold has no engine stroke and banks in arcs.
const flight = [
  {
    2: [0.076, 0.64, 0.031, 0.19, 0.69],
    7: [0.049, 0.43, 0.027, 0.15, 0.49],
    12: [0.147, 0.29, 0.041, 0.157, 0.61],
    11: [0.056, 0.29, 0.019, 0.103, 0.41],
    13: [0.026, 0.177, 0.013, 0.074, 0.27],
    9: [0.038, 0.202, 0.017, 0.082, 0.31],
  },
  {
    2: [0.19, 0.57, 0.066, 0.19, 2.32],
    7: [0.1, 0.455, 0.076, 0.16, 1.41],
    12: [0.123, 0.37, 0.051, 0.14, 1.09],
    11: [0.217, 0.31, 0.062, 0.115, 0.58],
    13: [0.041, 0.215, 0.023, 0.069, 0.41],
    9: [0.069, 0.25, 0.034, 0.083, 0.52],
  },
  {
    0: [0.108, 0.16, 0.041, 0.106, 0.49],
    1: [0.177, 0.405, 0.046, 0.136, 0.8],
    8: [0.067, 0.116, 0.023, 0.063, 0.35],
    2: [0.15, 0.705, 0.043, 0.22, 0.86],
    7: [0.097, 0.52, 0.033, 0.167, 0.55],
    12: [0.089, 0.29, 0.043, 0.11, 0.45],
    11: [0.031, 0.225, 0.047, 0.069, 0.37],
    13: [0.051, 0.22, 0.025, 0.087, 0.31],
    9: [0.066, 0.193, 0.022, 0.083, 0.26],
  },
];

const tau = Math.PI * 2;
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const ease = (v) => v * v * (3 - 2 * v);
export const cycle = (x) => x - Math.floor(x);
const sin = Math.sin,
  cos = Math.cos;
const lagCos = cos(0.29), lagSin = sin(0.29);
// Straight ranks often have a residual turn or suspension load close to
// zero. In this interval the cubic term is below double precision.
const response = (x) => Math.abs(x) < 1e-9 ? x : Math.tanh(x);

export const strideSeed = (id) => cycle(id * 0.618033988749895);
// The close rig and the distant pose palette must agree on when a planted
// file starts walking, including a turn taken in place.
export const strideEffort = (drive, steer) => ease(clamp01(2.3 * drive + 0.86 * Math.abs(steer)));
// Decouple cadence from initial foot phase. A linear phase offset alone
// leaves parallel marching files locked to the same beat indefinitely.
const cadence = (seed) => cycle(0.5 + seed * (17 + 31 * seed)) - 0.5;
const breathRate = [2.13, 4.1, 2.37];
const tempo = (variation) => 1 + variation * 0.18;
export const idlePosition = (tick, breathing, seed) => tick * breathing * tempo(cadence(seed)) + seed;
const strideLength = (profile, variation) => profile ? profile.stride * (1 + 0.1 * variation) : 1;
const strideAt = (stride, travel, corner, seed) => (travel + corner * 0.177) / stride + seed;

// Turns spend stride length too. Keep the unwrapped cycle for contact sounds
// so a slow draw that crosses a foot plant can still hear it once.
export function stridePosition(profile, travel, corner, seed, grand = false) {
  return strideAt(strideLength(profile, grand ? cadence(seed) : 0), travel, corner, seed);
}

export function motionSample(unit, id, tick, pose, catalog, a = {}) {
  const { kind, faction, span } = unit;
  const { speed, recoil = 0, locomotion } = pose;
  // The hangar advances at 60 Hz and the campaign at 20 Hz.
  const time = tick / (catalog ? 60 : 20);
  const seed = strideSeed(id);
  const grand = locomotion?.grand ?? pose.grand ?? false;
  const variation = grand ? cadence(seed) : 0;
  const drive = locomotion?.drive ?? speed;
  const travel = locomotion
    ? locomotion.travel / span
    : (catalog ? (catalog.travelTick ?? 0) / 60 : time) * 1.67;
  const steer = locomotion?.steer ?? -(pose.bank ?? 0);
  const load = response(locomotion?.load ?? 0);
  const work = locomotion?.work ?? 0;
  const profile = gait[faction][kind];
  const stride = strideLength(profile, variation);
  const phase = cycle(strideAt(stride, travel, locomotion?.corner ?? 0, seed));
  const run = strideEffort(drive, steer);
  const breath = time * breathRate[faction] * tempo(variation) + seed * tau;
  // The draw loop reuses one sample across different rigs. Clear all hull
  // channels before a walking unit can inherit a preceding flier's bank.
  a.time = time;
  a.travel = travel;
  a.phase = phase;
  a.run = run;
  a.sprint = grand && profile ? ease(clamp01((drive - 0.43) * 1.85)) : 0;
  a.stride = stride;
  a.grand = grand;
  a.drive = drive;
  a.steer = steer;
  a.load = load;
  a.work = work;
  a.recoil = recoil;
  a.breath = a.beat = breath;
  a.profile = profile;
  a.seed = seed;
  a.corner = locomotion?.corner ?? 0;
  a.pitch = a.roll = a.yaw = a.heave = 0;
  a.shock = pose.suspension ?? 0;
  a.tilt = pose.bank ?? 0;
  a.aim = pose.elevation ?? 0;
  a.firing = clamp01(1 - (pose.fireAge ?? Infinity) / 8);
  const trim = flight[faction][kind];
  if (!trim) return a;
  attitude(unit, trim, a, variation, travel, steer, load, a.tilt, grand);
  a.pitch += a.shock - 0.092 * recoil;
  if (faction === 2) {
    a.heave -= work * 0.042;
    a.pitch += work * 0.096;
  }
  if (catalog) {
    a.heave *= 0.45;
    a.roll *= 0.55;
    a.pitch *= 0.5;
  }
  return a;
}

// Shared skeletons already carry the wing and engine animation. Sample
// only the palette clock and hull channels, keeping the same bank and
// odometer as an individual rig when the camera crosses the detail limit.
export function flightSample(unit, id, tick, pose, a = {}) {
  const { drive, steer, load, bank } = pose;
  const seed = strideSeed(id), variation = cadence(seed);
  a.time = tick / 20;
  a.seed = seed;
  a.drive = drive;
  a.run = strideEffort(drive, steer);
  a.profile = undefined;
  a.breath = a.time * breathRate[unit.faction] * tempo(variation) + seed * tau;
  a.yaw = 0;
  return attitude(unit, flight[unit.faction][unit.kind], a, variation,
    pose.travel / unit.span, steer, response(load), bank, true);
}

function attitude(unit, trim, a, variation, travel, steer, load, tilt, grand) {
  const { kind, faction } = unit;
  const { drive, time, seed, breath } = a;
  const incidence = trim[0], bank = trim[1], rise = trim[2], spring = trim[3], frequency = trim[4];
  const organic = faction === 1;
  const hover = !unit.air;
  const beating = organic && (kind === 2 || kind === 7 || kind === 12);
  // Vary frequency by odometer, never by multiplying time by speed.
  // An instant throttle change therefore cannot teleport a wingtip.
  const beat = (a.beat = tau * (frequency * (1 + variation * 0.105) * time + seed + (beating ? travel * 0.24 : 0)));
  const turn = response(steer * 1.45);
  const ebb = sin(beat), crest = organic ? cos(beat) : 0;
  const amplitude = beating ? 0.68 + drive * 0.37 : 1 - 0.58 * drive;
  a.pitch =
    incidence * drive +
    spring * load * (hover || kind === 12 ? 1 : -1) +
    (organic ? -0.063 * crest : 0.015 * ebb);
  a.roll =
    -bank * turn +
    0.31 * tilt +
    (organic ? 0.082 : faction === 2 ? 0.051 : 0.026) * sin(breath * 0.78) * (1 - 0.62 * drive);
  a.heave =
    rise * amplitude * (beating ? -(crest * lagCos + ebb * lagSin) : ebb) +
    Math.abs(turn) * (hover ? 0.018 : 0.049) +
    0.023 * load;
  if (grand) {
    // A fast turn loads the outside wing. Pull the nose up while banked
    // and bleed the lift away on rollout. Carriers take a shallower arc.
    const nimble = kind === 2 || kind === 7;
    const pressure = turn * drive;
    const pull = pressure * pressure * (nimble ? 0.11 : hover ? 0.028 : 0.041);
    a.pitch -= pull;
    a.roll -= bank * pressure * (0.13 + variation * 0.18);
    a.heave += pull * 0.51;
    // Flare only as the drive winds down. Heavy ships settle gently,
    // while a ground skimmer dips on its cushion before rebounding.
    const flare = Math.max(0, -load) * (1 - drive);
    a.pitch -= spring * flare * (nimble ? 1.53 : hover ? 0.24 : 0.86);
    a.heave += flare * (hover ? -0.031 : nimble ? 0.045 : 0.014);
    // A living airframe surges through its downstroke. Mechanical hulls
    // trim with the rudder, while Fold craft slide into the turn.
    if (beating) {
      a.yaw += 0.043 * ebb * drive + 0.058 * pressure * crest;
      a.roll -= 0.065 * pressure * ebb;
    } else if (faction === 0) a.yaw -= (nimble ? 0.056 : 0.023) * pressure;
    else if (faction === 2) a.yaw += 0.072 * pressure;
  }
  if (faction === 2) {
    a.heave += 0.013 * cos(breath * 0.77);
    a.yaw += 0.081 * turn + 0.032 * sin(breath) * (1 - drive);
  }
  return a;
}

// Quarters and tripods do not all share the same left/right phase.
// Some authored limbs are tagged by diagonal pair rather than side.
export function offsetFor(unit, limb) {
  const { faction, kind } = unit;
  const { tag, pivot } = limb;
  const right = pivot.x > 0;
  const front = pivot.z > 0;
  if (kind === 3 && faction === 2) return tag === 3 ? 0 : pivot.z > 0.1 * unit.span ? 1 / 3 : 2 / 3;
  if (faction === 1 && kind === 4) return tag === 6 ? 1 / 3 : right ? 2 / 3 : 0;
  if (faction === 1 && kind === 3) {
    const foreleg = tag > 4;
    return (right !== foreleg ? 0.5 : 0) + (foreleg ? 0.096 : 0);
  }
  if (faction === 1 && kind === 5) return (front ? 0 : 0.43) + (right ? 0.117 : 0);
  if (!faction && kind === 4) return (right ? 0.5 : 0) + (pivot.z > -0.19 * unit.span ? 0.25 : 0);
  return (tag === 4 ? 0.5 : 0) + (kind === 1 || kind === 8 ? (pivot.z / unit.span) * 0.23 : 0);
}
