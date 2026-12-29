import { boards } from './boards.js';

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
  'b-counter': [
    [0, 0, -.45, -.23, .11, -.04, .08, 0, .07],
    [.15, .28, -.22, -.19, .01, .04, .02, .03, .08],
    [.55, .11, .16, .03, -.07, .03, -.03, .06, .11],
    [.68, .36, .33, -.13, -.03, .08, -.08, .02, .05],
  ],
  'b-serein': [
    [0, 0, 0.26, -0.19, 0.05, 0, 0, 0, 0],
    [0.41, 0.16, -0.17, 0.13, -0.14, 0.14, 0.14, 0.21, 0.39],
    [0.71, 0.31, -0.08, -0.18, -0.075, 0.04, 0.08, 0.14, 0.24],
    [1.7, 0.25, 0.36, 0.05, 0.08, 0.08, -0.08, 0, 0.05],
    // Recoil from the incoming fire, then drive the shoulder into the stop.
    [2.08, 0.22, 0.52, -0.36, 0.11, -0.18, -0.22, -0.21, 0.13],
    [2.48, 0.32, -0.23, -0.25, -0.14, 0.32, 0.22, 0.64, 0.55],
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
    // The screen holds her attention until the flash interrupts the look.
    [1.38, 0.32, -0.13, 0.045, -0.035, 0.02, 0.025, 0.1, 0.05],
    [1.98, 0.44, -0.16, 0.065, -0.042, 0.056, 0.014, -0.02, 0.19],
    [2.51, 0.29, -0.15, 0.057, -0.048, 0.04, 0.01, 0, 0.21],
    [3.04, 0.15, -0.38, 0.13, -0.17, 0.08, 0.15, 0.21, 0.42],
    [3.31, 0.2, -0.15, -0.1, -0.08, -0.03, 0.06, 0.03, 0.23],
    [3.54, 0.14, -0.23, 0.04, -0.11, 0.065, 0.09, 0.18, 0.34],
    [3.75, 0.26, -0.03, -0.26, 0.04, -0.035, 0, 0.03, 0.14],
  ],
  // The witness stays bowed through “begging”. The recoil travels
  // through her shoulders while the neck compensates. Lift on “stop”.
  't12-carthis': [
    [0, 0, -.25, .1, -.06, .04, .07, 0, 0],
    [.45, .35, .1, -.11, .02, -.02, -.03, .04, .13],
    [1.41, .54, .24, .16, -.1, .11, -.07, 0, .22],
    [2.58, .36, .08, .24, -.05, .14, 0, 0, .06],
    [3.04, .19, .17, .45, -.14, -.165, -.085, -.12, .24],
    [3.34, .41, .09, .32, -.085, .045, -.025, -.045, .1],
    [3.84, .37, -.25, -.19, .07, -.065, .065, .035, .15],
    [4.38, .46, -.18, -.12, .015, .015, .035, .015, .04],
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

const gestures = {
  // In the court two-shots the question travels screen right. The
  // witness breaks eye contact first, the examiner stays on her.
  question: [
    [0, 0, 0.07, 0.09, -0.07, 0, 0.04, 0, 0],
    [0.47, 0.36, 0.81, -0.18, 0.04, 0.04, -0.13, 0.13, 0.12],
    [1.43, 0.32, 0.72, -0.05, 0.11, 0.1, -0.09, 0.02, 0.29],
    [2.53, 0.29, 0.96, -0.17, -0.03, 0.13, -0.14, 0.24, 0.13],
    [3.34, 0.44, 0.91, -0.11, 0.01, 0.05, -0.09, 0.07, 0],
  ],
  witness: [
    [0, 0, -0.11, 0.19, -0.06, 0.05, 0.02, 0, 0],
    [0.93, 0.33, -0.76, -0.11, -0.09, -0.08, 0.09, 0, 0.22],
    [1.75, 0.29, -0.81, -0.03, -0.04, 0.01, 0.11, 0, 0.1],
    [2.93, 0.54, -0.17, 0.23, 0.1, 0.11, 0.01, 0.04, 0],
    [3.6, 0.32, -0.04, 0.14, 0.03, 0.07, 0, 0, 0],
  ],
  confession: [
    [0, 0, -0.25, 0.1, -0.06, 0.04, 0.07, 0, 0],
    [0.36, 0.28, 0.1, -0.11, 0.02, -0.02, -0.03, 0.04, 0.13],
    [1.13, 0.43, 0.24, 0.16, -0.1, 0.11, -0.07, 0, 0.22],
    [2.06, 0.29, 0.08, 0.24, -0.05, 0.14, 0, 0, 0.06],
    [2.72, 0.48, -0.29, -0.19, 0.1, -0.04, 0.09, 0.12, 0.29],
    [3.53, 0.22, -0.17, -0.09, 0.02, 0.03, 0.04, 0.04, 0.04],
  ],
  warn: [
    [0, 0, 0.23, 0.08, 0.07, 0.03, -0.06, 0, 0],
    [0.31, 0.26, -0.25, -0.23, -0.11, -0.09, 0.09, 0.07, 0.16],
    [0.89, 0.27, -0.12, -0.06, -0.04, 0.1, 0.04, 0.18, 0.32],
    [1.81, 0.21, 0.27, 0.02, 0.09, 0.06, -0.1, 0, 0.13],
    [2.36, 0.29, 0.14, -0.21, 0.04, -0.03, -0.04, 0, 0],
    [3.12, 0.27, -0.18, -0.1, -0.04, 0.13, 0.07, 0.26, 0.31],
    [3.63, 0.24, -0.1, -0.14, 0, 0.06, 0.05, 0.14, 0.11],
  ],
  command: [
    [0, 0, -0.13, 0.1, 0.02, 0.02, 0.04, 0, 0],
    [0.43, 0.28, 0.21, -0.18, -0.08, -0.06, -0.07, 0.04, 0.09],
    [1.27, 0.21, 0.15, -0.03, 0, 0.08, -0.03, 0.24, 0.23],
    [1.76, 0.29, 0.12, -0.13, -0.02, 0.01, -0.01, 0.14, 0.14],
    [2.72, 0.25, -0.24, -0.1, 0.07, 0.12, 0.08, 0.05, 0.32],
    [3.29, 0.38, -0.19, -0.17, 0.03, 0.04, 0.05, 0.03, 0.04],
  ],
  appeal: [
    [0, 0, 0.18, -0.07, 0.06, 0.05, -0.05, 0, 0.11],
    [0.61, 0.31, -0.21, 0.08, -0.12, 0.09, 0.11, 0.04, 0.27],
    [1.08, 0.38, -0.19, -0.08, -0.05, 0.04, 0.06, 0.02, 0.22],
    [2.17, 0.25, 0.13, -0.19, 0.06, -0.09, -0.08, -0.06, 0.05],
    [2.71, 0.41, -0.12, -0.13, 0.03, 0.11, 0.05, 0.12, 0.37],
    [3.38, 0.37, -0.04, -0.07, -0.04, 0.05, 0.01, 0.06, 0.16],
  ],
  // Sen bends towards the child at his right, waiting on her answer.
  choice: [
    [0, 0, -0.08, -0.12, 0.04, 0, 0.03, 0, 0.08],
    [0.64, 0.49, 0.73, 0.09, -0.03, 0.05, -0.08, 0, 0.15],
    [1.46, 0.47, 1.03, 0.22, 0.11, 0.19, -0.16, 0, 0.31],
    [2.46, 0.36, 0.96, 0.12, 0.07, 0.12, -0.12, 0, 0.27],
    [3.18, 0.4, 0.89, 0.19, 0.04, 0.15, -0.11, 0, 0.14],
  ],
};

const ease = (p) => p <= 0 ? 0 : p >= 1 ? 1 : p * p * (3 - 2 * p);

const dialogue = new Map(Object.values(boards).flat().map(([shot, length, speaker]) => [shot, { length, speaker }]));
const quiet = new Set([
  'f4-oren', 'd5-admit', 'u7-grave', 't13-name', 't14-voice', 'r15-memory', 'r17-lie',
  'g19b', 'g21g', 'g22f', 'h24b', 'h24l',
]);
const appeals = new Set(['f4-promise', 't13-standdown', 't14-pause', 'r16-warning', 'g20e', 'g22e', 'h23b', 'h24d']);
const delivery = { vale: gestures.command, sen: gestures.warn, voss: gestures.appeal };
const flinches = { 'b-counter': [0.57], 'b-pods': [1.66], 'b-serein': [0.49, 2.89], 'b-decide': [3.09, 3.6], 'b-verify': [1.29] };
const neutral = {
  gaze: 0, pitch: 0, cant: 0, lean: 0, shift: 0, arm: 0, free: 0, focus: 1,
  aim: 0, elevation: 0, shut: 0, lag: 0, brace: 0,
};

function dialoguePose(role, cue, speaker) {
  // Keep the reach across the vault on its director's clock.
  if (cue === 'r18-mina' || cue === 'r18-order') return;
  if (cue === 't12-witness' || cue === 't12-hold' || cue === 't12-crew')
    return role === 'vale' ? gestures.witness : gestures.question;
  if (cue === 'h24i' && role === 'sen') return gestures.choice;
  if (cue === 't12-broadcast' && role === 'sen') return gestures.witness;
  if (!delivery[role] || (role !== speaker && typeof speaker !== 'function')) return;
  if (quiet.has(cue)) return gestures.confession;
  if (appeals.has(cue)) return gestures.appeal;
  if (cue === 't13-answer' || cue === 'f3-voss' || cue === 'g19c') return gestures.warn;
  return delivery[role];
}

export function acting(t, role, cue) {
  let track = marks[role === 'dock' && cue === 'b-decide' ? 'guard' : cue];
  const line = dialogue.get(cue);
  if (!track && line && !cue.startsWith('b-')) {
    track = dialoguePose(role, cue, line.speaker);
    t *= 4 / line.length;
  }
  if (!track) return neutral;
  const sample = (column, lag) => {
    let value = track[0][column];
    for (let i = 1; i < track.length; i++) {
      const key = track[i];
      if (t < key[0] + lag) break;
      value += (key[column] - value) * ease((t - key[0] - lag) / key[1]);
    }
    return value;
  };
  const gaze = sample(2, 0);
  const pitch = sample(3, 0.032);
  const shift = sample(6, 0.12);
  // A short aperture pull precedes a large redirection of the head.
  const lead = sample(2, -0.112) - gaze;
  const lift = sample(3, -0.096) - pitch;
  const pull = Math.abs(lead) + Math.abs(lift);
  const lag = gaze - sample(2, 0.16);
  let blink = 0;
  let jolt = 0;
  for (const at of flinches[cue] ?? []) {
    const dt = t - at;
    blink = max(blink, ease(1 + dt / 0.065) - ease(dt / 0.17));
    jolt = max(jolt, ease((dt + 0.028) / 0.14) - ease((dt - 0.112) / 0.32));
  }
  // A pair of inspections within the long holds. The lenses can search
  // the docks or incoming fire without waiting for a whole-body turn.
  const glance = (start, end) => ease((t - start) / 0.09) - ease((t - end) / 0.18);
  const search = cue === 'b-pods' ? 0.85 * glance(0.62, 0.92) - 0.92 * glance(2.41, 2.63)
    : cue === 'b-serein' ? 0.88 * glance(1.03, 1.31) - 0.84 * glance(3.49, 3.73) : 0;
  return {
    gaze, pitch, shift, lag,
    aim: clamp(lead * 4.1 + gaze * 1.45 + search, -1, 1),
    elevation: clamp(lift * 3.6 + pitch * 1.65, -1, 1),
    shut: max(blink, clamp(0.12 + pitch * 0.71 + pull * 0.36, 0, 0.52)),
    brace: clamp((role === 'sen' || role === 'voss' ? jolt : blink) + Math.abs(lag) * 1.13 + max(0, sample(5, 0.14)) * 1.7, 0, 1),
    cant: sample(4, 0.065),
    lean: sample(5, 0.105),
    arm: sample(7, 0.075),
    free: sample(8, 0.16),
    focus: 1 - 0.67 * Math.min(1, pull * 2.8),
  };
}
