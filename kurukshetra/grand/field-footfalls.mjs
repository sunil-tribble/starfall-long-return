import { soil, ash } from './field-astra-math.mjs';

// Keep a fixed share of the common dust stream for ordinary troops. Hero
// impacts, duel scuffs and descent plumes are submitted later in this frame.
export const scuffLimit = 180;
const point = new globalThis.THREE.Vector3();

export function footfall(dust, rig, pose, pixels, seed) {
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
  const lateral = side * (infantry ? 0.092 : horse ? 0.056 : 0.094);
  const distance =
    (infantry ? 0.146 : horse ? (left ? 0.289 : -0.08) : -0.12) -
    age * (infantry ? 0.39 : horse ? 0.53 : 0.29);
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const w = scale * (infantry ? 0.102 : horse ? 0.148 : 0.194);
  point.set(
    x + scale * (c * lateral + s * distance) + w * age * 0.48,
    base + w * (0.19 + 0.68 * age),
    z + scale * (c * distance - s * lateral)
  );
  dust.smoke(
    point,
    w * (0.57 + 2.21 * age),
    seed < 0.24 ? ash : soil,
    strength * (infantry ? 0.52 : 0.72),
    seed * 53 + side + age * 0.31
  );
  return 1;
}
