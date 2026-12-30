import { SIZE, STATS, dist } from './state.mjs';

export const NODE_RADIUS = 1.15;
export const structure = (kind) => kind === 6 || kind === 10;

export function placement(s, kind, x, z, side = 0) {
  if (!structure(kind)) return 'Choose an outpost or Spire.';
  const r = STATS[kind].radius;
  if (!Number.isFinite(x) || !Number.isFinite(z) || Math.min(x, z, SIZE - x, SIZE - z) < r)
    return 'Choose a site inside the map.';
  const site = { x, z };
  for (const node of s.nodes) {
    if (dist(site, node) < r + NODE_RADIUS + 0.85) return 'Leave room for engineers at deposits.';
  }
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const clearance = r + STATS[u.kind].radius;
    if (u.side === side && !structure(u.kind)) {
      if (!STATS[u.kind].air && u.order?.type === 'hold' && dist(site, u) < clearance)
        return 'Move the unit holding this site.';
      continue;
    }
    if (dist(site, u) < clearance + 0.85)
      return u.side !== side ? 'Enemy presence at site.' : 'Too close to another structure.';
  }
  return null;
}

// Construction previews, marker commands and docking all need the same
// legal footprint. A blocked ring has no usable site, even at its center.
export function buildSite(s, site, kind) {
  const { x, z, radius } = site;
  if (!placement(s, kind, x, z)) return { x, z };
  for (let r = 0.5; r <= radius; r += 0.5) {
    for (let i = 0; i < 16; i++) {
      const angle = (i * Math.PI) / 8;
      const point = { x: x + Math.sin(angle) * r, z: z - Math.cos(angle) * r };
      if (dist(point, site) <= radius && !placement(s, kind, point.x, point.z)) return point;
    }
  }
  return null;
}
