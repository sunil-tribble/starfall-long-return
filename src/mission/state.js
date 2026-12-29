import { design, factionOf, factions } from '../armada/catalog.js?v=253a7bcc1355';

// Coordinates use the renderer's world tiles. Times are simulation seconds.
export const DT = 1 / 20,
  SIZE = 64,
  DURATION = 20 * 60;
export const HOME = [11, 53],
  ENEMY = [53, 11];

export const LOAD_RADIUS = 4,
  CAPACITY = 4,
  WING_SIZE = 2,
  LAUNCH_SECONDS = 30,
  REPAIR_RADIUS = 3.5,
  SCREEN_RADIUS = 4.5;

export function resolveFactions(pair) {
  return [0, 1].map((side) => {
    const choice = pair?.[side];
    return Number.isInteger(choice) && choice >= 0 && choice < factions.length ? choice : side;
  });
}

function unit(hp, speed, range, damage, period, radius, supply) {
  return { hp, speed, range, damage, period, radius, supply };
}

// Numeric kinds are shared with the campaign scripts and saved production queues.
const hulls = [
  unit(72, 2.5, 0, 0, 1, 0.39, 1), // Engineer
  unit(75, 2.85, 3.8, 8, 0.72, 0.34, 1), // Recon
  unit(138, 3.15, 4, 13, 0.7, 0.42, 2), // Interceptor
  unit(220, 1.48, 5.1, 27, 1.55, 0.48, 3), // Assault
  unit(110, 1.18, 7.2, 45, 2.2, 0.49, 3), // Siege
  unit(110, 1.65, 3.6, 12, 0.85, 0.32, 1), // Line
  unit(2200, 0, 0, 0, 1, 1.55, 0), // Citadel
  unit(95, 2.45, 3.5, 24, 2, 0.4, 2), // Strike
  unit(415, 1.1, 5.3, 52, 1.8, 0.5, 5), // Heavy
  unit(750, 1.45, 6.3, 65, 1.35, 1, 8), // Battleship
  unit(450, 0, 5.75, 23, 0.85, 0.67, 0), // Spire
  unit(195, 2.4, 5.2, 17, 0.95, 0.55, 3), // Escort
  unit(245, 2.95, 0, 0, 1, 0.68, 2), // Transport
  unit(545, 1.4, 5.8, 20, 1.4, 0.95, 7), // Carrier
];

const byFaction = factions.map((_, faction) =>
  hulls.map((base, kind) => {
    const { name, air } = design(kind, faction);
    const result = { ...base, name, air };
    // Fixed defenses, mission timers and prices are independent of faction.
    if (base.speed) {
      if (faction === 0) result.hp = Math.round(base.hp * 1.1);
      if (faction === 1) result.speed = base.speed * 1.1;
      if (faction === 2) result.range = base.range * 1.08;
    }
    if (kind === 0) result.repair = faction === 1 ? 12 : 8;
    if (kind === 1) result.spot = faction === 2 ? 9 : 6;
    return result;
  }),
);

// Invariant fields (footprint, supply, whether armed) are safe to read by kind.
export const STATS = byFaction[0];
export const stats = (u) => byFaction[u.faction ?? u.side ?? 0][u.kind];

export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const find = (s, id) => s.units.find((u) => u.id === id && u.hp > 0);

export function spawn(s, kind, side, x, z, producerId) {
  const faction = factionOf(s, side);
  const hp = byFaction[faction][kind].hp;
  const id = s.nextId++;
  // Lay out the entire deployment record before the first tick. Extending
  // 150,000 actors later spills frequently read fields into side storage.
  const u = s.mode === 'legions'
    ? { id, kind, side, faction, x, z, hp, max: hp, order: null, queue: [], cooldown: 0,
      wing: null, lane: 0, wave: 0, section: 0, rotation: 0, focus: null, pass: null, ox: x, oz: z }
    : { id, kind, side, faction, x, z, hp, max: hp, order: null, queue: [], cooldown: 0 };
  if (kind === 12) u.passengers = [];
  if (kind === 13) u.launchCooldown = 0;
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
