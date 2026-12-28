// Absolute-time performance cues. Film scenes rebuild the cast for every
// scrubbed frame, so the response must be deterministic rather than retain
// hidden animation state between frames.
const { cos, exp, max, min, sin } = Math;

const cast = {
  sen: { lead: 0.112, body: 0.061, arm: 0.036, weight: 1.18, phase: 0.21 },
  dock: { lead: 0.096, body: 0.074, arm: 0.051, weight: 0.84, phase: 0.47 },
  vale: { lead: 0.124, body: 0.067, arm: 0.027, weight: 1.04, phase: 1.71 },
  voss: { lead: 0.089, body: 0.082, arm: 0.057, weight: 1.1, phase: 3.27 },
  ana: { lead: 0.132, body: 0.093, arm: 0.064, weight: 0.72, phase: 2.24 },
  mina: { lead: 0.156, body: 0.115, arm: 0.08, weight: 0.52, phase: 2.79 },
};

const clamp = (value, low, high) => min(high, max(low, value));

// A deliberately under-damped servo response. The head begins before the
// shoulder; the heavier trunk and hand find their target a beat later and
// settle through it once, without retained state between scrubbed frames.
function settle(seconds, speed = 6.35, frequency = 10.35) {
  const t = max(0, seconds);
  return clamp(1 - exp(-speed * t) * (cos(frequency * t) + 0.56 * sin(frequency * t)), -0.04, 1.15);
}

function cuePhase(cue) {
  let value = 2166136261;
  for (let i = 0; i < cue.length; i++) value = Math.imul(value ^ cue.charCodeAt(i), 16777619);
  return ((value >>> 0) / 0xffffffff) * Math.PI * 2;
}

export function performance(time, role = 'dock', cue = '') {
  const spec = cast[role] ?? cast.dock;
  // Bare rig callers use the legacy pose contract (notably asset tests and
  // contact setup). Shot blocking supplies a cue to opt into the cinematic
  // response, so the new timing never weakens a direct authored reach.
  if (!cue)
    return { active: false, head: 1, body: 1, hand: 1, support: 0, breath: 0, transfer: 0, accent: 0, weight: spec.weight };
  const phase = spec.phase + cuePhase(`${role}:${cue}`);
  const head = settle(time + spec.lead, 7.2, 11.4);
  const body = settle(time - spec.body, 5.55, 8.55);
  const hand = settle(time - spec.arm, 6.15, 10.8);
  const breath = sin(time * (0.91 + spec.weight * 0.09) + phase);
  const transfer = sin(time * 1.31 + phase * 0.71);
  // Cues share a movement grammar without a frozen idle. The shot ID selects
  // a small repeatable settling direction, never a random camera-facing tick.
  const accent = sin(phase * 1.73) * 0.017 + transfer * 0.008 * spec.weight;
  return {
    active: true,
    head: 0.77 + head * 0.25,
    body: 0.22 + body * 0.8,
    hand: 0.26 + hand * 0.79,
    support: 0.028 + body * 0.122,
    breath,
    transfer,
    accent,
    weight: spec.weight,
  };
}

export function watchPerformance(time, cue = '') {
  return performance(time, 'mina', cue);
}

// Local offsets from the director's blocking. Each row starts a new pose.
// [start, travel, gaze, pitch, cant, lean, weight shift, right arm, free arm]
// The silence between keys is a hold. The focus motor catches first, then
// the head, collar and heavier chassis arrive on successive frames.
const marks = {
  'b-order': [
    [0, 0, -0.09, 0.08, -0.05, 0, 0.02, 0, 0],
    [0.58, 0.23, 0.31, -0.16, 0.08, -0.06, -0.08, 0.06, 0],
    [1.66, 0.3, 0.18, -0.1, 0.05, -0.04, -0.035, 0, 0],
    [2.66, 0.22, -0.04, 0.15, -0.045, 0.07, 0.045, 0.18, 0.08],
    [3.26, 0.27, 0.22, -0.21, 0, -0.06, 0, 0, 0.03],
  ],
  'b-pods': [
    [0, 0, 0.14, 0.11, -0.08, 0.06, 0.06, 0.09, 0],
    [0.32, 0.23, -0.31, -0.31, 0.12, -0.11, -0.07, 0.18, 0.08],
    [0.79, 0.31, -0.11, -0.15, -0.05, 0.04, 0.08, 0.35, 0.36],
    // Track the falling fist with the visor, then find the ship on the left.
    [1.36, 0.31, -0.19, 0.27, -0.09, 0.20, 0.13, -0.085, 0.16],
    [1.98, 0.33, 0.49, -0.32, -0.13, -0.1, -0.21, -0.29, 0.31],
    [2.59, 0.31, 0.31, -0.16, -0.06, -0.03, -0.13, -0.25, 0.26],
    [3.11, 0.27, -0.49, -0.33, 0.04, 0.11, 0.16, -0.16, 0.09],
    [3.62, 0.24, -0.41, -0.29, 0.01, 0.08, 0.12, -0.19, 0.05],
  ],
  'b-serein': [
    [0, 0, 0.26, -0.19, 0.05, 0, 0, 0, 0],
    [0.41, 0.16, -0.17, 0.13, -0.14, 0.14, 0.14, 0.21, 0.39],
    [0.71, 0.31, -0.08, -0.18, -0.075, 0.04, 0.08, 0.14, 0.24],
    [1.7, 0.25, 0.36, 0.05, 0.08, 0.08, -0.08, 0, 0.05],
    // Recoil from the incoming fire, then drive the shoulder into the stop.
    [2.28, 0.22, 0.52, -0.36, 0.11, -0.18, -0.22, -0.21, 0.13],
    [2.72, 0.32, -0.23, -0.25, -0.14, 0.32, 0.22, 0.64, 0.55],
    [3.2, 0.28, -0.18, -0.36, -0.055, 0.24, 0.155, 0.55, 0.38],
    [3.73, 0.24, -0.13, -0.24, -0.04, 0.19, 0.12, 0.52, 0.28],
  ],
  'b-verify': [
    [0, 0, 0.23, -0.05, 0.1, -0.06, 0, 0, 0],
    [0.21, 0.3, -0.16, 0.24, -0.09, 0.065, 0.12, 0, 0.26],
    [0.79, 0.14, -0.05, 0.16, -0.05, 0.1, 0.09, 0, 0.18],
    [1.27, 0.24, 0.29, -0.24, 0.095, -0.11, -0.06, 0.09, 0.08],
    [1.74, 0.28, 0.1, -0.16, 0.045, -0.055, -0.03, 0.16, 0.03],
    [2.49, 0.34, -0.35, 0.04, -0.12, 0.12, 0.075, 0.1, 0.24],
    [3.3, 0.21, 0.15, -0.22, 0.055, -0.075, -0.055, -0.09, 0],
    [3.81, 0.28, 0.07, -0.17, 0.02, -0.04, -0.03, -0.06, 0],
  ],
  'b-decide': [
    [0, 0, -0.11, 0.14, 0.06, 0.05, 0.05, 0, 0.1],
    [0.28, 0.16, -0.16, 0.26, -0.09, 0.11, 0.105, 0, 0.34],
    [0.91, 0.28, 0.12, -0.29, 0.04, -0.1, -0.04, 0.14, 0.13],
    [1.5, 0.27, -0.21, -0.13, -0.09, 0.02, 0.025, 0.1, 0.05],
    [1.98, 0.29, 0.18, -0.18, 0.1, -0.045, -0.12, -0.02, 0.29],
    [2.46, 0.24, -0.06, -0.22, 0.06, -0.01, -0.07, 0, 0.32],
    [3.04, 0.15, -0.38, 0.13, -0.17, 0.08, 0.15, 0.21, 0.42],
    [3.31, 0.2, -0.15, -0.1, -0.08, -0.03, 0.06, 0.03, 0.23],
    [3.54, 0.14, -0.23, 0.04, -0.11, 0.065, 0.09, 0.18, 0.34],
    [3.75, 0.26, -0.03, -0.26, 0.04, -0.035, 0, 0.03, 0.14],
  ],
  guard: [
    [0, 0, 0, 0, 0, 0, 0, 0, 0],
    [2.36, 0.18, -0.18, -0.06, 0.08, -0.07, 0.09, 0, 0.18],
    [2.7, 0.18, 0.09, -0.06, 0.03, 0, 0.03, 0, 0.22],
    [3.04, 0.15, 0.16, -0.13, 0.13, 0.01, -0.11, 0, 0.48],
    [3.49, 0.14, 0.11, -0.12, -0.03, 0.04, -0.06, 0, 0.32],
    [3.78, 0.24, -0.2, -0.22, -0.1, -0.05, 0, 0, 0.13],
  ],
};

const ease = (p) => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);

export function acting(t, role, cue) {
  const track = marks[role === 'dock' && cue === 'b-decide' ? 'guard' : cue];
  if (!track) return { gaze: 0, pitch: 0, cant: 0, lean: 0, shift: 0, arm: 0, free: 0, focus: 1 };
  const sample = (column, lag) => {
    let value = track[0][column];
    for (const key of track.slice(1)) {
      if (t < key[0] + lag) break;
      value += (key[column] - value) * ease((t - key[0] - lag) / key[1]);
    }
    return value;
  };
  const gaze = sample(2, 0);
  const pitch = sample(3, 0.032);
  const shift = sample(6, 0.12);
  // A short aperture pull precedes a large redirection of the head.
  const pull = Math.abs(gaze - sample(2, -0.112)) + Math.abs(pitch - sample(3, -0.096));
  return {
    gaze, pitch, shift,
    cant: sample(4, 0.065),
    lean: sample(5, 0.105),
    arm: sample(7, 0.075),
    free: sample(8, 0.16),
    focus: 1 - 0.67 * Math.min(1, pull * 2.8),
  };
}
