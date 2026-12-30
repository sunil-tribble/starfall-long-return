import { DT, stats } from '../src/mission/state.mjs';
import { catalog } from '../data.mjs';

// A formation spans hundreds of world units. Give one tile of the archive's
// ultimate range to a 12-wide file, retaining exact timing and HP values.
const scale = 12;
const rules = [catalog.P17.ability, catalog.K17.ability];
const effect = (side, op) => rules[side].effects.find(e => e.op === op);
const shield = effect(0, 'shield'), pulse = effect(0, 'ability_damage'), blast = effect(1, 'radial_damage');
const ticks = seconds => Math.round(seconds / DT);
const d2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export const heroes = [catalog.P16, catalog.K16];
export const ultimates = [catalog.P17, catalog.K17];
export const radii = rules.map(a => a.target.radius_tiles * scale);
export const inner = blast.bands[0].max_tiles * scale;
export const reach = rules[1].target.cast_range_tiles * scale;
export const transformedSpeed = effect(0, 'transform').speed_tiles_per_s;

export function appoint(s, u) {
  const { hp, speed, armor } = heroes[u.side].base;
  u.hp = u.max = hp;
  u.profile = { ...stats(u), hp, speed, armor };
  s.commanders[u.side] = u;
}

export function cast(s, side, cmd) {
  const u = s.commanders[side], a = rules[side], power = s.powers[side];
  if (cmd.type === 'cancelPower') {
    if (!power || power.cancelled || s.tick + 1 >= power.end) return 'No active power.';
    power.cancelled = true;
    power.end = s.tick + 1;
    return null;
  }
  if (u.hp <= 0) return heroes[side].name + ' has fallen.';
  if (power) return a.name + ' has already been used.';
  const point = side ? cmd : u;
  if (side && (![point.x, point.z].every(v => v >= 0 && v <= s.size && Number.isFinite(v)) ||
      d2(u, point) > reach * reach)) return 'Aim inside Ashwatthama’s range ring.';
  // LiveFeed starts at frame 1. Use its clock for both the simulation
  // trigger and the visual warning so repeated orders never shift impact.
  const start = s.tick + 1;
  const pulses = (a.pulse_offsets_s ?? [a.channel_s]).map(offset => start + ticks(offset));
  s.powers[side] = {
    x: point.x, z: point.z, caster: u.id, kind: ultimates[side].id,
    radius: radii[side], innerRadius: side ? inner : 0, start, end: pulses.at(-1),
    root: start + ticks(side ? a.channel_s : effect(0, 'root').duration_s),
    pulses, count: 0, hits: 0, kills: 0, damage: 0, shielded: 0, absorbed: 0, cancelled: false,
  };
  return null;
}

export function active(s, side) {
  const p = s.powers[side];
  return p && !p.cancelled && s.tick + 1 < p.end ? p : null;
}

export function automaticCast(s, side) {
  const hero = s.commanders[side];
  if (s.powers[side] || !hero.hp || s.tick < ticks(side ? 20 : 5.5)) return;
  if (!side) return { type: 'ultimate' };
  // Aim into a packed file. Binning once at cast time keeps the choice
  // deterministic without running a radius scan for every possible target.
  const width = inner, cells = Math.ceil(s.size / width), votes = new Uint32Array(cells * cells);
  for (const u of s.units) {
    if (u.side === side || d2(hero, u) > (reach + inner) ** 2) continue;
    votes[Math.floor(u.z / width) * cells + Math.floor(u.x / width)]++;
  }
  let score = 0, target;
  for (let i = 0; i < votes.length; i++) {
    if (!votes[i]) continue;
    const x = (i % cells + .5) * width, z = (Math.floor(i / cells) + .5) * width;
    const dx = x - hero.x, dz = z - hero.z;
    const r = Math.hypot(dx, dz);
    const weight = votes[i] / (1 + Math.max(0, r - reach) / inner);
    if (weight <= score) continue;
    const factor = Math.min(1, (reach - .01) / r);
    target = { type: 'ultimate', x: hero.x + dx * factor, z: hero.z + dz * factor };
    score = weight;
  }
  return target;
}

export function damage(s, u, hp) {
  const shields = s.shields;
  if (shields?.[u.id]) {
    const amount = Math.min(hp, shields[u.id]);
    shields[u.id] -= amount;
    hp -= amount;
    s.powers[0].absorbed += amount;
  }
  u.hp = Math.max(0, u.hp - hp);
  if (u.side === s.player) s.lastAlarm = s.time;
  if (!u.hp) s.armies[1 - u.side].kills++;
}

export function preparePowers(s) {
  const side = 1 - s.player;
  if (!s.powers[side] && !(s.tick % 10)) {
    const cmd = automaticCast(s, side);
    if (cmd) cast(s, side, cmd);
  }
  if (s.shields && s.tick + 1 >= s.powers[0].pulses[0] + ticks(shield.duration_s)) s.shields = null;
}

export function resolvePowers(s) {
  const now = s.tick + 1;
  for (let side = 0; side < 2; side++) {
    const p = s.powers[side];
    if (!p || p.cancelled || now > p.end) continue;
    const caster = s.commanders[side];
    if (!caster.hp) {
      p.cancelled = true;
      p.end = now;
      continue;
    }
    if (!side) { p.x = caster.x; p.z = caster.z; }
    if (now !== p.pulses[p.count]) continue;
    const first = !side && !p.count;
    if (first) s.shields = new Uint8Array(s.nextId);
    p.count++;
    for (const u of s.units) {
      if (u.hp <= 0) continue;
      const distance = d2(p, u);
      if (distance > p.radius * p.radius) continue;
      if (u.side === side) {
        if (first) {
          s.shields[u.id] = shield.hp;
          p.shielded++;
        }
        continue;
      }
      const amount = side ? blast.bands[distance <= inner * inner ? 0 : 1].hp : pulse.hp;
      const hp = u.hp;
      damage(s, u, u.kind === 0 ? amount * (side ? blast : pulse).hero_multiplier : amount);
      p.hits++;
      p.damage += hp - u.hp;
      if (!u.hp) p.kills++;
    }
  }
}
