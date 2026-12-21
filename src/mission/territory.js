import { SIZE, STATS } from './state.js';

// Two armies use RG for ground and BA for supply routes. In a three-way
// fight RGB hold the three independent claims and A marks supply corridors.
const density = 6;
export const border = 8;
export const edge = 40;
export const CONTESTED = -2;
export const NEUTRAL = -1;
const maps = new WeakMap();

export function territoryFor(state, size = SIZE) {
  let map = maps.get(state);
  if (!map) {
    map = createMap(size, state.factions ?? [0, 1], state.nodes ?? []);
    maps.set(state, map);
  }
  map.update(state);
  return map;
}

// Sample at the hull center with the same half-texel offset and linear
// interpolation as the ground shader. The feather outside the edge is neutral.
export function territoryAt({ data, width, factions }, x, z) {
  const u = (x + border) * density - 0.5,
    v = (z + border) * density - 0.5;
  const i = Math.floor(u),
    j = Math.floor(v);
  const dx = u - i,
    dy = v - j;
  const k = 4 * (j * width + i);
  const covered = (a) => {
    const b = a + width * 4;
    return (
      (1 - dy) * ((1 - dx) * data[a] + dx * data[a + 4]) + dy * ((1 - dx) * data[b] + dx * data[b + 4]) >=
      edge
    );
  };
  const home = covered(k),
    away = covered(k + 1);
  if (factions.length === 3 && covered(k + 2)) return home || away ? CONTESTED : 2;
  return home ? (away ? CONTESTED : 0) : away ? 1 : NEUTRAL;
}

export const ARMOR = 0.08,
  REGEN = 3,
  HASTE = 0.25;
const perks = [
  'Plating −' + ARMOR * 100 + '% damage taken',
  'Infestation +' + REGEN + ' HP/s',
  'Fold +' + HASTE * 100 + '% speed',
];

export function groundEffect(map, u) {
  const type = STATS[u.kind];
  if (u.convoy || type.air || !type.speed || !type.damage || u.hp <= 0) return NEUTRAL;
  const owner = territoryAt(map, u.x, u.z);
  if (owner === CONTESTED) return CONTESTED;
  return owner === u.side ? map.factions[owner] : NEUTRAL;
}

export function effectCounts(map, units) {
  let active = 0, contested = 0;
  for (const u of units) {
    const effect = groundEffect(map, u);
    if (effect === CONTESTED) contested++;
    else if (effect >= 0) active++;
  }
  return { active, contested };
}

export function effectText(effect) {
  return effect === CONTESTED ? 'Contested · No bonus' : perks[effect] || '';
}

const clamp = (x) => Math.min(1, Math.max(0, x));
const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function network(sites, nodes) {
  const links = [];
  const hubs = sites.filter((s) => s.kind === 6);
  for (const target of [...sites, ...nodes]) {
    if (target.core || target.blocked) continue;
    const mine = target.kind == null;
    if (target.link != null) {
      const source = hubs.find(h=>h.id===target.link);
      if(source)links.push({source,target,mine});
      continue;
    }
    let source;
    const reach = mine ? 8.4 : 10;
    for (const hub of hubs) {
      if (!mine && (target.side !== hub.side || (target.kind === 6 && !hub.core && hub.id >= target.id)))
        continue;
      const d = range(target, hub);
      // Preserve a live supply route when a new foundation goes down
      // beside it. A surviving older hub keeps its existing connections.
      if (d < reach && (!source || hub.id < source.id)) {
        source = hub;
      }
    }
    if (source) links.push({ source, target, mine });
  }
  return links;
}

function createMap(size, factions, nodes) {
  const width = (size + 2 * border) * density;
  const data = new Uint8Array(width * width * 4);
  let version = 0,
    topology = 0;
  const sites = [];
  const cuts = new Set();
  let links = [];
  // A capsule also covers the degenerate case of a single building.
  function stamp(side, a, b, radius, progress, route) {
    const dx = progress * (b.x - a.x),
      dz = progress * (b.z - a.z);
    const extent = (radius + 1.1) * (!route && factions[side] === 2 ? 1.16 : 1),
      inv = 1 / (dx * dx + dz * dz || 1);
    const lo = (x) => Math.max(0, Math.floor((x + border - extent) * density));
    const hi = (x) => Math.min(width, Math.ceil((x + border + extent) * density));
    const i0 = lo(a.x + Math.min(0, dx)),
      i1 = hi(a.x + Math.max(0, dx));
    const j0 = lo(a.z + Math.min(0, dz)),
      j1 = hi(a.z + Math.max(0, dz));
    for (let j = j0; j < j1; j++) {
      const z = (j + 0.5) / density - border - a.z;
      for (let i = i0; i < i1; i++) {
        const x = (i + 0.5) / density - border - a.x;
        const k = 4 * (j * width + i) + side;
        const t = clamp((x * dx + z * dz) * inv);
        const u = Math.abs(x - dx * t),
          v = Math.abs(z - dz * t);
        const distance = Math.sqrt(u * u + v * v);
        // Squared-off yards, long organic lobes and six-sided folds.
        const d = route
          ? distance
          : factions[side] === 0
            ? Math.max(u, v, 0.72 * (u + v))
            : factions[side] === 2
              ? Math.max(v, 0.866 * u + 0.5 * v)
              : distance;
        const field = Math.round(edge * (radius + 1 - d));
        if (field > data[k]) data[k] = Math.min(255, field);
        if (route) {
          const lane = k + (factions.length === 3 ? 3 - side : 2);
          data[lane] = Math.max(data[lane], Math.round(255 * clamp(1 - distance / 1.04)));
        }
      }
    }
  }
  function update({ units, relays, time = 0 }) {
    let changed = false,
      rebuild = false,
      i = 0;
    const claims = relays ? units.concat(relays) : units;
    for (const u of claims) {
      if (u.side < 0 || u.link === null || u.hp <= 0 || (u.kind !== 6 && u.kind !== 10)) continue;
      let s = sites[i];
      if (
        !s ||
        s.id !== u.id ||
        s.x !== u.x ||
        s.z !== u.z ||
        s.side !== u.side ||
        s.kind !== u.kind ||
        s.link !== u.link ||
        s.core !== u.core
      ) {
        s = sites[i] = { id: u.id, side: u.side, x: u.x, z: u.z, kind: u.kind, core: u.core, link: u.link };
        rebuild = true;
      }
      // Construction stalls, pause and restored games must reproduce the
      // same edge. Damage to an already working building does not shrink it.
      const ready = u.building ? clamp(1 - u.building.remaining / u.building.seconds) : 1;
      const growth = Math.min(ready, clamp(time / 13));
      if (s.growth !== growth) {
        s.growth = growth;
        changed = true;
      }
      i++;
    }
    if (i !== sites.length) {
      sites.length = i;
      rebuild = true;
    }
    for (const node of nodes) {
      if (!!node.blocked === cuts.has(node.id)) continue;
      if (node.blocked) cuts.add(node.id);
      else cuts.delete(node.id);
      rebuild = true;
    }
    if (rebuild) {
      links = network(sites, nodes);
      topology++;
    }
    if (changed || rebuild) {
      data.fill(0);
      for (const s of sites) {
        const radius = s.kind === 10 ? 0.68 + 2.04 * s.growth : (s.core ? 1.88 : 0.75) + 3.32 * s.growth;
        stamp(s.side, s, s, radius, 0, false);
      }
      for (const { source, target, mine } of links) {
        const growth = Math.min(source.growth, mine ? 1 : target.growth);
        stamp(source.side, source, target, 0.34 + 0.84 * growth, clamp(1.27 * growth), true);
        if (mine && growth > 0.49)
          stamp(source.side, target, target, (1.96 * (growth - 0.49)) / 0.51, 0, false);
      }
      version++;
    }
  }
  return {
    factions,
    width,
    data,
    get version() {
      return version;
    },
    get topology() {
      return topology;
    },
    sites,
    update,
    get links() {
      return links;
    },
  };
}
