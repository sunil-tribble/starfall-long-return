import { DT } from '../src/mission/state.mjs';
import { powerSpec } from './power-rules.mjs';
import { footprint } from './power-techniques.mjs';

// The pressure wave keeps travelling after the caster recovers. Its
// farthest rim arrives before .91s and the last stagger lasts .59s.
export const pressureTicks = Math.ceil(1.5 / DT);
const propagation = { K17: 0.83, K14: 0.74, P14: 0.47, K15: 0.27 };

export function impact(cast, tick) {
  const { kind, side, slot, regular, targets, pulses, width, angle, radius } = cast;
  if (kind === 'P15' || kind === 'P16' || kind === 'K16' || (regular && kind === 'K14')) return;
  let i = pulses.length - 1;
  while (i >= 0 && tick < pulses[i]) i--;
  if (i < 0) return;
  const damage = slot >= 4 && powerSpec(side, slot, regular).damage;
  if (damage && !damage[i]) return;
  const interval = i > 0 && (!damage || damage[i - 1]) ? (pulses[i] - pulses[i - 1]) * DT : Infinity;
  const age = (tick - pulses[i]) * DT;
  const shape = cast.shape ?? (angle ? 'cone' : width ? 'line' : 'circle');
  const axial = shape === 'line' || shape === 'cone';
  // Half Moon and Bahlika Blade share a caster. Only the line splits
  // ranks sideways. Cones travel forward and have no fixed width.
  const lateral = shape === 'line' && (kind === 'P14' || kind === 'K22');
  const travel = regular ? 0.081 : propagation[kind] ?? (axial ? 0.36 : 0.42);
  const duration = regular ? 0.36 : 0.59;
  if (age >= travel + 0.08 + duration) return;
  const x = cast.x - cast.fromX,
    z = cast.z - cast.fromZ;
  const length = Math.max(0.001, Math.hypot(x, z));
  const inside = footprint(cast.shape ? cast : { ...cast, shape });
  const tip = kind === 'K13' && !regular;
  const hit = targets
    ? (pose, id) => {
        for (let i = 0; i < targets.length; ++i) if (targets[i].id === id) return true;
        return false;
      }
    : tip
      ? (pose) => inside(pose) || (pose.x - cast.x) ** 2 + (pose.z - cast.z) ** 2 <= radius * radius
      : inside;
  return { cast, hit, age, interval, travel, duration, axial, lateral, tip, length, dx: x / length, dz: z / length };
}

// Work only on visible victims. Positions, speed and yaw are render poses
// reconstructed from the feed every frame, never the simulation's actors.
export function recoil(waves, pose, rig, id) {
  if (rig.lift) return;
  for (let i = 0; i < waves.length; i++) {
    const wave = waves[i],
      p = wave.cast;
    if (p.side === rig.side || !wave.hit(pose, id)) continue;
    const x = pose.x - p.x,
      z = pose.z - p.z;
    const seed = (Math.imul(id ^ p.start, 0x9e3779b1) >>> 16) / 65536;
    let dx = wave.dx,
      dz = wave.dz,
      fraction;
    if (wave.axial && !(wave.tip && x * x + z * z <= p.radius * p.radius)) {
      const across = x * dz - z * dx;
      fraction = Math.max(0, Math.min(1, 1 + (x * dx + z * dz) / wave.length));
      if (wave.lateral) {
        const sign = across < 0 ? -1 : 1;
        fraction = Math.abs(across) / p.width;
        const lateral = dz * sign;
        dz = 0.31 * dz - 0.94 * dx * sign;
        dx = 0.31 * dx + 0.94 * lateral;
      }
      if (p.kind === 'K19') {
        dx = -dx;
        dz = -dz;
      }
    } else {
      const d = Math.sqrt(x * x + z * z);
      if (d > 0.001) {
        dx = x / d;
        dz = z / d;
      }
      const r = Math.min(1, d / Math.max(0.01, p.radius));
      fraction = 1 - Math.sqrt(1 - r);
      if (p.kind === 'P18') {
        const tx = dz;
        dz = -dx;
        dx = tx;
      }
    }
    // A distant rank can still be recovering from the preceding pulse.
    const elapsed = wave.age - wave.travel * fraction - 0.08 * seed;
    const u = (elapsed < 0 ? elapsed + wave.interval : elapsed) / wave.duration;
    if (u <= 0 || u >= 1) continue;
    // The feet leave the ground on the first impulse, then plant while
    // the torso rocks forward. Mounted troops brace against their saddle.
    const mass = rig.hero ? 0.32 : rig.infantry ? 1 : 0.54;
    const strength = mass * (p.regular ? 0.39 : 0.91) * (0.78 + 0.34 * seed);
    const lean = strength * Math.sin(1.45 * Math.PI * u) * (1 - u);
    const s = Math.sin(pose.yaw),
      c = Math.cos(pose.yaw);
    pose.pitch += lean * (dx * s + dz * c - 0.14);
    pose.roll += lean * (dz * s - dx * c + 0.51 * (seed - 0.5));
    const rise = Math.min(1, u * 1.83);
    pose.base += strength * 0.57 * rise * (1 - rise);
    pose.speed *= 1 - 0.91 * strength * 4 * u * (1 - u);
  }
}
