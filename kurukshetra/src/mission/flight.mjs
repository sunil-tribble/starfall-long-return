import {
  CAPACITY,
  DT,
  LAUNCH_SECONDS,
  LOAD_RADIUS,
  SIZE,
  WING_SIZE,
  dist,
  note,
  spawn,
  stats,
} from './state.mjs';
import { workerOnMission } from './economy.mjs';
import { isControllable, markers } from './objectives.mjs';
import { NODE_RADIUS } from './placement.mjs';

function load(s, ships, selected, eligible) {
  const targets = markers(s);
  const ground = (u) => stats(u).speed && !stats(u).air;
  const explicit = selected.some(ground);
  const nearby = s.units.filter((u) => {
    if (!eligible(u) || !ground(u) || (explicit && !selected.includes(u))) return false;
    if (u.kind !== 0) return true;
    // An implicit pickup must never commandeer a miner or a mission courier.
    return (explicit || !u.order) && u.order?.type !== 'build' && !workerOnMission(u, targets);
  });
  const boarded = new Set();
  for (const ship of ships) {
    nearby.sort((a, b) => dist(a, ship) - dist(b, ship) || a.id - b.id);
    for (const u of nearby) {
      if (ship.passengers.length >= CAPACITY || dist(u, ship) > LOAD_RADIUS) break;
      if (boarded.has(u)) continue;
      u.order = u.post = u.focus = u.route = null;
      if (u.repairing) u.repairing = null;
      ship.passengers.push(u);
      boarded.add(u);
    }
  }
  if (!boarded.size)
    return ships.every((ship) => ship.passengers.length >= CAPACITY)
      ? 'Transport full. Unload troops first.'
      : 'Move within ' + LOAD_RADIUS + ' tiles of available ground troops.';
  // Passengers retain their identity, wounds, supply and any mined cargo, but
  // leave the field completely until disembarkation, including objective rings.
  s.units = s.units.filter((u) => !boarded.has(u));
  note(s, 'Boarded ' + boarded.size + (boarded.size === 1 ? ' unit.' : ' units.'));
  return null;
}

function landing(s, ship, unit) {
  const radius = stats(unit).radius;
  // Prefer the forward ramp, then fan out. A blocked drop leaves the passenger
  // aboard instead of forcing a spawn inside a building or across a map edge.
  for (let r = 1.25; r <= LOAD_RADIUS; r += 0.75) {
    for (let i = 0; i < 16; i++) {
      const a = ((i - 2) * Math.PI) / 8;
      const x = ship.x + Math.cos(a) * r;
      const z = ship.z + Math.sin(a) * r;
      if (Math.min(x, z, SIZE - x, SIZE - z) < radius) continue;
      const p = { x, z };
      if (s.nodes.some((n) => n.remaining && dist(p, n) < radius + NODE_RADIUS)) continue;
      if (s.units.some((u) => u.hp > 0 && !stats(u).air && dist(p, u) < radius + stats(u).radius)) continue;
      return p;
    }
  }
}

function unload(s, ships) {
  if (!ships.some((ship) => ship.passengers.length)) return 'No troops aboard. Load nearby units first.';
  let landed = 0,
    waiting = 0;
  for (const ship of ships) {
    ship.passengers = ship.passengers.filter((u) => {
      const site = landing(s, ship, u);
      if (!site) return true;
      Object.assign(u, site);
      s.units.push(u);
      landed++;
      return false;
    });
    waiting += ship.passengers.length;
  }
  if (!landed) return 'Landing zone blocked. Move to clear ground.';
  note(
    s,
    'Unloaded ' +
      landed +
      (landed === 1 ? ' unit.' : ' units.') +
      (waiting ? ' Still aboard: ' + waiting : ''),
  );
  return null;
}

function missingFighters(s, ship) {
  let count = WING_SIZE;
  for (const u of s.units) if (u.carrierId === ship.id && u.hp > 0) count--;
  return count;
}

function deploy(s, ship) {
  if (ship.launchCooldown > 0) return 0;
  const available = missingFighters(s, ship);
  for (let i = 0; i < available; i++) {
    const x = Math.max(0, Math.min(SIZE, ship.x + (i ? -1.6 : 1.6)));
    const fighter = spawn(s, 2, ship.side, x, ship.z);
    fighter.carrierId = ship.id;
  }
  if (available) ship.launchCooldown = LAUNCH_SECONDS;
  return available;
}

export function flightOrder(s, ids, type, eligible = isControllable) {
  const selected = s.units.filter((u) => ids.includes(u.id) && eligible(u));
  if (type === 'deploy') {
    const carriers = selected.filter((u) => u.kind === 13);
    if (!carriers.length) return 'Select a carrier first.';
    const count = carriers.reduce((sum, u) => sum + deploy(s, u), 0);
    if (!count) {
      const waiting = carriers.filter((u) => missingFighters(s, u));
      if (!waiting.length) return 'All interceptors deployed.';
      const delay = Math.ceil(Math.min(...waiting.map((u) => u.launchCooldown)));
      return 'Flight deck ready in ' + delay + 's.';
    }
    note(s, 'Launched ' + count + (count === 1 ? ' interceptor.' : ' interceptors.'));
    return null;
  }
  const ships = selected.filter((u) => u.kind === 12);
  if (!ships.length) return 'Select a transport first.';
  return type === 'load' ? load(s, ships, selected, eligible) : unload(s, ships);
}

export function flightTick(s) {
  for (const u of s.units) {
    if (u.kind !== 13 || u.hp <= 0) continue;
    u.launchCooldown = u.launchCooldown <= DT + 1e-8 ? 0 : u.launchCooldown - DT;
    if (u.launchCooldown || u.order?.type === 'move') continue;
    if (s.units.some((v) => v.side !== u.side && v.hp > 0 && !v.shielded && dist(u, v) <= 8)) deploy(s, u);
  }
}
