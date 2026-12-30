import { DT } from '../src/mission/state.mjs';
import { spec } from './roster.mjs';

export function heroHeight(hero) {
  return spec(hero.side, 0, hero.slot).high;
}

export function heroBearing(cast, hero) {
  const target = cast.regular && cast.kind === 'P13' ? cast.targets[0] : cast;
  const dx = target.x - cast.fromX,
    dz = target.z - cast.fromZ;
  return dx * dx + dz * dz > 0.01 ? Math.atan2(dx, dz) : (hero?.side ?? cast.side) ? 0 : Math.PI;
}

// Couple windup to the first visible launch. A volley can travel for
// several ticks before its damage pulse reaches the far ranks.
const launches = { P13: 1.38, K13: 1.38, K15: 1.38, P14: 1.45, P15: 1.47, P17: 1.17, K17: 1.4 };
export function departure({ kind, regular, slot, start, pulses }) {
  const time = (pulses[0] - start) * DT;
  if (slot >= 4) return time - Math.min(time * 0.44, regular ? 0.26 : 0.51);
  if (!regular) return launches[kind] ?? time;
  if (kind === 'K15') return time - 0.44;
  if (kind === 'K13') return time - 0.22;
  return time;
}
