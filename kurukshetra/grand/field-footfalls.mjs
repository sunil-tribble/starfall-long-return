import { design } from '../src/armada/catalog.mjs';
import { gait } from '../src/armada/locomotion.mjs';
import { soil, ash } from './field-astra-math.mjs';

// Keep a fixed share of the common dust stream for ordinary troops. Hero
// impacts, duel scuffs and descent plumes are submitted later in this frame.
export const scuffLimit = 180;
const point = new globalThis.THREE.Vector3();

// Formation phase uses the simulation chassis span, while the boots
// are normalized to the visible model. The dust stays on the ground.
export function troopPace({ unit, side }) {
  return design(unit.kind, side).span * gait[side][unit.kind].stride * 0.5;
}

export function footfall(dust, rig, pose, pixels, seed, style) {
  const { x, z, yaw, base, phase, speed } = pose;
  const span = rig.unit.span;
  // The infantry solver lands its feet at 1/4 and 3/4 stride. A horse
  // lands its hind pair before its fore pair. An elephant walks instead,
  // with the two hind feet planting half a cycle apart.
  const infantry = rig.infantry;
  const horse = rig.unit.id.endsWith('04');
  const step = 2 * phase - (infantry ? 0.5 : 0);
  const age = step - Math.floor(step);
  const left = Math.floor(step) & 1;
  const side = left ? -1 : 1;
  const rise = Math.min(1, age * 9);
  const strength = rise * (1 - age) ** 2 * Math.min(1, (pixels - 82) / 83) * (speed - 0.25);
  if (strength < 0.014) return 0;
  const scale = span * (0.956 + 0.088 * seed);
  const { steps } = rig.full;
  const lane = speed > 0.5 ? 1 : 0,
    mix = 2 * Math.min(speed, 1) - lane;
  const i = style * 12 + lane * 4 + 2 * left;
  // The boot pivots from heel to toe as it rolls forward. Dust spreads
  // outward from the loaded edge before the wind carries it sideways.
  const slip = side * age * (infantry ? 0.044 : 0.062);
  const lateral = scale * (steps[i] + (steps[i + 4] - steps[i]) * mix + slip);
  const roll = infantry ? 0.072 * rise - 0.036 : 0;
  const distance = scale * (steps[i + 1] + (steps[i + 5] - steps[i + 1]) * mix + roll) - age * rig.pace;
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const w = scale * (infantry ? 0.102 : horse ? 0.148 : 0.194);
  point.set(
    x + c * lateral + s * distance + w * age * 0.48,
    base + w * (0.085 + 0.63 * age),
    z + c * distance - s * lateral
  );
  dust.smoke(
    point,
    w * (0.57 + 2.21 * age),
    seed < 0.24 ? ash : soil,
    strength * (infantry ? 0.74 : 0.81),
    seed * 53 + side + age * 0.31
  );
  return 1;
}
