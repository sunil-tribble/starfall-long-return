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
