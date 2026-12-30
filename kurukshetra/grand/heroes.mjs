import { catalog } from '../data.mjs';
import { stats } from '../src/mission/state.mjs';

export function appoint(s, u, slot) {
  const code = 'PK'[u.side] + (13 + slot);
  const base = catalog[code].base;
  // Kind zero carries the shared ground steering and collision footprint.
  // A hero's weapon, health and identity belong to the individual actor.
  u.hero = code;
  u.slot = slot;
  u.hp = u.max = base.hp;
  u.profile = {
    ...stats(u), name: base.name, weapon: base.weapon,
    hp: base.hp, speed: base.speed, armor: base.armor,
    damage: base.dmg * base.hits, range: base.reach, period: base.cd,
    groundOnly: base.target === 'G',
  };
  s.heroes[u.side][slot] = u;
  if (slot === 3) s.commanders[u.side] = u;
}

const slots = () => Array(4).fill(null);
export function heroState() {
  return {
    heroes: [slots(), slots()], commanders: [], powers: [null, null],
    abilities: [slots(), slots()], skills: [slots(), slots()],
    shields: null, shieldExpiry: null, shieldSource: null, stuns: null, stunEnd: 0,
  };
}

// Cast records contain only IDs, deadlines and impact data. The roster
// remains local to each worker, even for projected and interrupted casts.
export function castFrame({ powers, abilities, skills }) {
  return structuredClone({ powers, abilities, skills });
}

export function checkpointHeroes(s) {
  return {
    ...castFrame(s),
    shields: s.shields?.slice() ?? null,
    shieldExpiry: s.shieldExpiry?.slice() ?? null,
    shieldSource: s.shieldSource?.slice() ?? null,
    stuns: s.stuns?.slice() ?? null,
    stunEnd: s.stunEnd,
  };
}

// The army's distant pursuit guide may be an aircraft. Only the two
// gada bearers need a ground substitute outside local weapon range.
export function groundPursuit(s, hero) {
  let chosen, nearest = Infinity;
  for (const v of s.units) {
    if (v.side === hero.side || !v.hp || stats(v).air) continue;
    const d = (v.x - hero.x) ** 2 + (v.z - hero.z) ** 2;
    if (d < nearest) { chosen = v; nearest = d; }
  }
  return chosen;
}
