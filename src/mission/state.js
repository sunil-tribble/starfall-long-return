// Coordinates use the renderer's world tiles. Times are simulation seconds.
export const DT = 1 / 20,
  SIZE = 64,
  DURATION = 20 * 60;
export const HOME = [11, 53],
  ENEMY = [53, 11];

function unit(name, hp, speed, range, damage, period, radius, supply) {
  return { name, hp, speed, range, damage, period, radius, supply };
}

// Indexed by StarfallRoster kind, including the two faction-specific structures.
export const STATS = [
  unit('Forager', 72, 2.5, 0, 0, 1, 0.39, 1),
  unit('Strider', 75, 2.85, 3.8, 8, 0.72, 0.34, 1),
  unit('Raider', 138, 2.6, 3.3, 15, 0.7, 0.42, 2),
  unit('Kestrel', 220, 1.48, 5.1, 27, 1.55, 0.48, 3),
  unit('Oracle', 110, 1.18, 7.2, 45, 2.2, 0.49, 3),
  unit('Guard', 110, 1.65, 3.6, 12, 0.85, 0.32, 1),
  unit('Citadel', 2200, 0, 0, 0, 1, 1.55, 0),
  unit('Runner', 66, 2.22, 3, 7, 0.65, 0.31, 1),
  unit('Bastion', 415, 1.1, 5.3, 52, 1.8, 0.5, 5),
  unit('Auriga', 750, 1.45, 6.3, 65, 1.35, 1, 8),
  unit('Spire', 450, 0, 5.75, 23, 0.85, 0.67, 0),
];

export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const find = (s, id) => s.units.find((u) => u.id === id && u.hp > 0);

export function spawn(s, kind, side, x, z, producerId) {
  const hp = STATS[kind].hp;
  const u = {
    id: s.nextId++,
    kind,
    side,
    x,
    z,
    hp,
    max: hp,
    order: null,
    queue: [],
    cooldown: 0,
  };
  s.units.push(u);
  const event = [2, u.id, kind, side, x, z];
  // Adjacent launch aprons can overlap. Credit only completed training to its base.
  if (producerId != null) event.push(producerId);
  s.events.push(event);
  return u;
}

export function note(s, text) {
  s.notes.push({ time: s.time, text });
  if (s.notes.length > 5) s.notes.shift();
}
