import { itinerary } from '../terrain-itinerary.js';
// Metres in the authoring files are scaled to the tile space used by the
// original maps. Both waterways and their banks must sample this same curve.
export const west = (z) => 1 + 1.4 * Math.sin(z * 0.17) + 0.7 * Math.sin(z * 0.39);
export const east = (z, size = 64) => size - west(size - z);

export function randomSequence(seed) {
  let v = seed >>> 0;
  return () => {
    v = (Math.imul(1664525, v) + 1013904223) >>> 0;
    return v / 4294967296;
  };
}

export function layout(size = 64, mission = 1, nodes = []) {
  const sites = itinerary(mission)?.sites ?? [];
  const random = randomSequence(6019 + 733 * mission);
  const night = [4, 11, 13, 15, 16, 18, 22].includes(mission);
  const orbital = mission >= 13 && mission <= 18;
  const right = (z) => east(z, size);
  const wet = (x, z, margin = 0) => Math.min(Math.abs(x - west(z)), Math.abs(x - right(z))) < 2.8 + margin;
  const lanes = (x, z, r = 0) => {
    if (
      Math.abs(x + z - size) < 5 + r * 1.4 ||
      Math.hypot(x - 11, z - (size - 11)) < 6.3 + r ||
      Math.hypot(x - (size - 11), z - 11) < 6.3 + r
    )
      return true;
    if (sites.some(([a, b, rad]) => Math.hypot(a - x, b - z) < rad + r + 0.33)) return true;
    if (nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 2.0 + r)) return true;
    return (
      Math.min(Math.abs(x - 11), Math.abs(z - 11), Math.abs(x - size + 11), Math.abs(z - size + 11)) <
      1.85 + r
    );
  };
  const banks = [],
    gardens = [],
    blocks = [],
    stalls = [];
  const district = (group, x, z, r) => {
    if (wet(x, z, r) || lanes(x, z, r)) return;
    if ([blocks, stalls, gardens].some((a) => a.some((p) => Math.hypot(x - p.x, z - p.z) < r + p.r + 0.35)))
      return;
    group.push({ x, z, r });
  };
  // The western wharf is a continuous market street. Keep traffic between
  // the arcades and the water, with a walkway wide enough for a drone cart.
  for (let z = 6; z < size - 4; z += 2.1 + random() * 0.8) {
    district(stalls, 7.9 - random() * 0.35, z, 0.72);
    district(stalls, size - 7.9 + random() * 0.35, size - z, 0.72);
  }
  for (const [x, z, r] of [
    [22, 59, 1.5],
    [20, 46.4, 1.1],
    [6, 19, 1.7],
    [49, 4, 1.6],
    [43, 58, 2.5],
    [29, 18, 1.6],
    [44, 36, 1.9],
    [17, 28, 1.9],
    [57, 45, 1.55],
  ]) {
    district(blocks, x, z, r);
  }
  for (let j = 0; j < 110; j++) {
    const x = 6 + random() * (size - 12),
      z = 1 + random() * (size - 2),
      r = 1.05 + random() * 1.5;
    if (x > 20 && x < 33 && z > 54) continue;
    if (Math.min(z, size - z, x, size - x) < 6 || (Math.abs(x + z - size) > 22 && random() < 0.22))
      district(blocks, x, z, r);
  }
  for (let j = 0; j < 180; j++) {
    const x = 4 + random() * (size - 8),
      z = random() * size;
    if (x < 8.1 && z > 25 && z < 53) continue;
    district(j % 4 === 0 ? stalls : gardens, x, z, 0.39 + random() * 0.58);
  }
  for (let z = -8; z < size + 8; z += 0.96 + random() * 1.13) {
    for (const sign of [-1, 1]) {
      for (const x of [
        west(z) + sign * (2.65 + random() * 0.73),
        right(z) + sign * (2.65 + random() * 0.73),
      ]) {
        if (!lanes(x, z, 0.2)) banks.push({ x, z, r: 0.52 + random() * 0.61 });
      }
    }
  }
  return { night, orbital, west, east: right, wet, lanes, banks, gardens, blocks, stalls };
}
