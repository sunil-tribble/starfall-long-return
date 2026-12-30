// One field-manual tile spans a twelve-wide file in a Grand Battle.
// The opening four champions per side retain their field-manual skills.
// Each reserve carries its own technique and divine weapon.
import { DT } from '../src/mission/state.mjs';
import { catalog } from '../data.mjs';
import { champions } from './champions.mjs';
import { techniquesFor } from './power-techniques.mjs';

export const ticks = seconds => Math.round(seconds / DT);
export const d2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
export const scale = 12;
export const heroes = [catalog.P16, catalog.K16];
export const ultimates = [catalog.P17, catalog.K17];
const p17 = catalog.P17.ability, k17 = catalog.K17.ability;
const transform = p17.effects.find(e => e.op === 'transform');
const blast = k17.effects.find(e => e.op === 'radial_damage');
export const transformedSpeed = transform.speed_tiles_per_s;
export const radii = ultimates.map(u => u.ability.target.radius_tiles * scale);
export const inner = blast.bands[0].max_tiles * scale;
export const reach = k17.target.cast_range_tiles * scale;

const divine = [
  [
    ['Gandiva Tempest', 'After 2s, fire a fan of arrows up to 132 away. Deal 144 damage in the center and 72 along the sides.', 132, 0, 2.5],
    ['Earth Fissure', 'Split the ground up to 108 away for 150 damage and stun troops for 1.5s.', 108, 22, 12],
    ['Royal Canopy', 'After 2s, shield every ally within 82 for 90 HP for 6s.', 0, 82, 20],
    [catalog.P17.name, 'Transform for 12s. Six pulses deal 32 damage. The first shields allies for 30 HP for 6s.', 0, radii[0], 30],
  ],
  [
    ['Solar Lance', 'After 2s, pierce a line for 96 damage. The endpoint deals 192 instead.', 156, 24, 7.5],
    ['Countershock', 'Block half of incoming weapon damage for 2s. Return 96 to 180 damage within 60.', 0, 60, 16],
    ['Celestial Rain', 'After 2s, fire four volleys. Each deals 32 damage within 24 and 24 damage out to 48.', 132, 48, 24.5],
    [catalog.K17.name, 'After 4s, strike the inner circle for 260 and the outer circle for 100.', reach, radii[1], 38.5],
  ],
].map((row, side) => row.map(([name, description, range, radius, at], slot) => ({
  code: 'PK'[side] + (slot === 3 ? 17 : 13 + slot), name, description, range, radius,
  input: range ? 'point' : 'self', cooldown: 0, at,
  innerRadius: side && slot === 2 ? radius / 2 : side && slot === 3 ? inner : 0,
  coreAngle: !side && !slot ? .25 : 0,
  halfAngle: !side && !slot ? .58 : 0,
  halfWidth: side && !slot ? 10 : !side && slot === 1 ? radius : 0,
})));

const regular = [
  [
    'Deal 48 damage to each of the four nearest foes within 84.',
    'Leap up to 48, dealing 60 damage and stunning ground troops within 24 for 1s.',
    'Shield six nearby allies within 48 for 45 HP for 6s.',
    'Carry the nearest four allies within 36 along with Krishna up to 48.',
  ],
  [
    'Aim for 1.5s at the enemy nearest the chosen point. Deal 128 damage if still in range.',
    'Take 35% less weapon damage for 5s. Return 12 damage to each melee attacker.',
    'Warn for 1s, then rain four volleys for 20 damage each within 36.',
    'Enemies within 36 deal 25% less weapon damage for 4s.',
  ],
].map((row, side) => row.map((description, slot) => {
  const code = 'PK'[side] + (13 + slot), a = catalog[code].ability;
  const range = code === 'P16' ? a.effects[0].distance_tiles : (a.target.cast_range_tiles ?? 0);
  return { code, name: a.name, description, range: range * scale, radius: (a.target.radius_tiles ?? 0) * scale,
    input: range ? 'point' : 'self', cooldown: a.cooldown_s };
}));

for (const army of champions) {
  for (const hero of army.slice(4)) {
    const [weapon, skill] = techniquesFor(hero);
    divine[hero.side][hero.slot] = weapon;
    regular[hero.side][hero.slot] = skill;
  }
}

export function powerSpec(side, slot = 3, repeat = false) {
  return (repeat ? regular : divine)[side]?.[slot];
}

// Both aim preview and simulation stop a directional cast at the first
// boundary. Clamping the axes independently would bend the shot near a corner.
export function powerTarget(s, u, spec, point) {
  if (!spec.range) return { x: u.x, z: u.z };
  const { x, z } = point;
  if (!spec.halfAngle && spec.shape !== 'line' && !(spec.halfWidth && spec.code === 'P14')) return { x, z };
  const dx = x - u.x, dz = z - u.z, length = Math.hypot(dx, dz);
  if (length < 1e-6) return { x: u.x, z: u.z };
  const limit = (n, d) => d ? ((d > 0 ? s.size - .5 : .5) - n) / d : Infinity;
  const m = Math.max(0, Math.min(spec.range / length, limit(u.x, dx), limit(u.z, dz)));
  return { x: u.x + dx * m, z: u.z + dz * m };
}

export function powerState(s, side, slot = 3, repeat = false) {
  if (repeat) return s.skills?.[side]?.[slot] ?? null;
  return slot === 3 ? s.powers[side] : s.abilities?.[side]?.[slot] ?? null;
}

export function active(s, side, slot = 3, repeat = false) {
  const p = powerState(s, side, slot, repeat);
  return p && !p.cancelled && s.tick + 1 < p.end ? p : null;
}

export function powerError(s, side, slot = 3, repeat = false) {
  const spec = powerSpec(side, slot, repeat);
  if (!spec || !Number.isInteger(slot)) return 'Choose a champion.';
  const u = s.heroes[side][slot], p = powerState(s, side, slot, repeat);
  if (!u?.hp) return champions[side][slot].name + ' has fallen.';
  if (s.duel && !s.duel.end && s.duel.ids[side] === u.id) return 'Finish the duel before casting.';
  if (p && !repeat) return spec.name + ' has already been used.';
  if (p && s.tick + 1 < p.ready) return spec.name + ' ready in ' + Math.ceil((p.ready - s.tick - 1) * DT) + 's.';
  if (active(s, side, slot) || active(s, side, slot, true)) return 'End the current power first.';
  return null;
}
