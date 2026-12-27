// A three-army battle fought by campaign units on the same fixed-step field.
// Relay ownership comes only from surviving ground troops inside the ring.
import { DT, STATS, dist, spawn } from './state.js';
import { tacticsTick } from './tactics.js';
import { direct, pressure } from './frontier.js';

export const citadels = [
  [16, 41.25],
  [48, 41.25],
  [32, 13.5],
];
export const sectorNames = ['Crown', 'North', 'Arc', 'Kiln', 'Delta', 'Vale', 'Glass'];
export const captureRadius = 3.9;

const ring = 8.25;
const companies = [
  [8, 3, 3, 5, 5, 5, 5, 1, 4, 7],
  [1, 5, 1, 3, 5, 3, 5, 2, 2, 7],
  [8, 8, 4, 4, 5, 3, 3, 5, 11, 2],
  [5, 5, 3, 5, 5, 5, 1, 5, 7, 2],
  [3, 8, 1, 5, 5, 5, 5, 4, 9, 11],
  [5, 1, 3, 5, 5, 5, 5, 5, 13, 2],
];
const captureStrengths = new WeakMap();

function strengthsFor(s) {
  let strengths = captureStrengths.get(s);
  if (!strengths || strengths.length !== s.relays.length || strengths[0]?.length !== s.factions.length) {
    strengths = s.relays.map(() => Array(s.factions.length));
    captureStrengths.set(s, strengths);
  }
  return strengths;
}

function deploy(s, army, advance = 0, lateral = 0) {
  const { x, z } = army.core;
  const angle = Math.atan2(32 - z, 32 - x),
    dx = Math.cos(angle),
    dz = Math.sin(angle);
  const serial = army.serial++;
  const formation = companies[serial % companies.length];
  const group = { serial, ids: [] };
  for (let i = 0; i < formation.length; i++) {
    const fwd = advance + 2.75 + Math.floor(i / 4) * 1.28;
    const across = lateral + ((i % 4) - 1.5) * 1.18;
    group.ids.push(
      spawn(s, formation[i], army.side, x + dx * fwd - dz * across, z + dz * fwd + dx * across).id,
    );
  }
  army.groups.push(group);
}

export function createBattle(companiesPerSide = 0) {
  const s = {
    mission: 1,
    duration: 180,
    lastAlarm: -60,
    time: 0,
    tick: 0,
    nextId: 1,
    factions: [0, 1, 2],
    units: [],
    events: [],
    shots: [],
    nodes: [],
    notes: [],
    armies: [],
    relays: [],
    history: [],
    result: null,
    peak: 0,
    losses: [0, 0, 0],
  };
  for (let i = 0; i < 7; i++) {
    const a = ((i - 1) * Math.PI) / 3 - Math.PI / 2,
      r = i ? ring : 0;
    s.relays.push({
      id: -1 - i,
      kind: 6,
      name: sectorNames[i],
      x: 32 + r * Math.cos(a),
      z: 32 + r * Math.sin(a),
      side: -1,
      claim: -1,
      progress: 0,
      changed: 0,
      link: null,
    });
  }
  for (const [side, pos] of citadels.entries()) {
    const core = spawn(s, 6, side, ...pos);
    core.core = true;
    const army = { side, core, serial: 0, groups: [], score: 0, stock: 0 };
    s.armies.push(army);
    for (let i = 0; i < companiesPerSide; i++)
      deploy(s, army, i % 2 ? 4.1 : 0, 5.3 * (Math.floor(i / 2) - 1));
  }
  return s;
}

export function createConfluence() {
  return createBattle(6);
}

// Rebuild each supply tree outward from its citadel. Isolated relays keep
// their owner but confer no income, reinforcements or territory.
export function connect(s) {
  for (const relay of s.relays) relay.link = null;
  for (const army of s.armies) {
    if (army.core.hp <= 0) continue;
    const queue = [army.core];
    for (const site of queue)
      for (const r of s.relays) {
        if (r.side !== army.side || r.link !== null || dist(site, r) > (site.core ? 14 : 9)) continue;
        r.link = site.id;
        queue.push(r);
      }
  }
}

function occupy(s) {
  const strengths = strengthsFor(s);
  for (let relay = 0; relay < s.relays.length; relay++) {
    const r = s.relays[relay];
    const strength = pressure(s, r, captureRadius, true, strengths[relay]);
    let lead = 0,
      runnerUp = -Infinity;
    for (let side = 1; side < strength.length; side++) if (strength[side] > strength[lead]) lead = side;
    for (let side = 0; side < strength.length; side++) {
      if (side !== lead && strength[side] > runnerUp) runnerUp = strength[side];
    }
    const margin = strength[lead] - runnerUp;
    if (margin <= 0 || r.side === lead || r.claim !== lead) {
      r.progress = Math.max(0, r.progress - DT * 0.45);
      if (!r.progress) r.claim = margin > 0 && r.side !== lead ? lead : -1;
      continue;
    }
    r.progress += (DT * Math.min(1.6, margin)) / 3.6;
    if (r.progress < 1) continue;
    s.history.push({ tick: s.tick, id: r.id, from: r.side, to: lead });
    if (r.side >= 0 && r.id === -1) s.lastAlarm = s.time;
    r.changed = s.tick;
    r.side = lead;
    r.progress = 0;
    r.claim = -1;
  }
  connect(s);
}

export function issueOrders(s, army, byId) {
  const side = army.side;
  const options = s.relays.map((r) => {
    const power = pressure(s, r, 6.8);
    const support = power[side];
    const resistance = Math.max(...power.filter((_, i) => i !== side));
    const connected =
      dist(army.core, r) <= 14 ||
      s.relays.some((n) => n !== r && n.side === side && n.link !== null && dist(n, r) < 9);
    const bridges = s.relays.filter((n) => n.link === r.id).length;
    const owned = r.side === side;
    const recent =
      r.changed && (s.tick - r.changed) * DT < 24 && s.history.findLast((e) => e.id === r.id)?.from === side;
    const action = owned ? 'defend' : recent ? 'counter' : bridges ? 'interdict' : 'expand';
    let priority = owned
      ? resistance
        ? 7 + Math.min(6, resistance - support)
        : 1
      : (connected ? 11 : 6) + bridges * 7 + (recent ? 9 : 0);
    if (!r.link && owned) priority -= 2;
    if (r.id === -1) priority += 3.2;
    if (r.progress && r.claim === side) priority += 3;
    return { r, action, priority, resistance, assigned: 0 };
  });
  for (const group of army.groups) {
    const troops = group.ids.map((id) => byId.get(id)).filter(Boolean);
    if (!troops.length) continue;
    const lead = troops[0];
    let best,
      score = -Infinity;
    for (const option of options) {
      const { r, priority, resistance, assigned } = option;
      const cost = dist(lead, r) * 0.49 + assigned * 8 + Math.min(resistance, 20) * 0.21;
      const value = priority - cost + (group.target === r.id ? 2 : 0);
      if (value > score) {
        best = option;
        score = value;
      }
    }
    best.assigned += Math.max(0.45, troops.length / 10);
    // Run through the outer screen on a flanking raid. Only stop to
    // fight once the lead unit can contest the junction itself.
    const rush = best.action === 'interdict' && dist(lead, best.r) > 4;
    direct(s, group, troops, best.action, best.r, rush);
  }
}

export function stepConfluence(s) {
  if (s.result) return;
  s.time = ++s.tick * DT;
  s.events = [];
  s.shots = [];

  for (const a of s.armies) {
    if (a.core.hp <= 0) continue;
    let held = 0,
      score = 0;
    for (const r of s.relays) {
      if (r.side !== a.side || r.link === null) continue;
      held++;
      score += r.id === -1 ? 2 : 1;
    }
    a.score += DT * score;
    a.stock += DT * (1 + held * 0.09);
    if (a.stock >= 7.5 && a.serial < 32) {
      a.stock -= 7.5;
      deploy(s, a, 0, ((a.serial % 3) - 1) * 4);
    }
  }
  if ((s.tick - 1) % 60 === 0) {
    const byId = new Map(s.units.map((u) => [u.id, u]));
    for (const a of s.armies) {
      a.groups = a.groups.filter((g) => g.ids.some((id) => byId.has(id)));
      issueOrders(s, a, byId);
    }
  }
  fight(s);
  const alive = s.armies.filter((a) => a.core.hp > 0);
  if (s.time >= s.duration || alive.length < 2) {
    s.result = (alive.length ? alive : s.armies).slice().sort((a, b) => b.score - a.score)[0].side + 1;
  }
}

// Resolve damage, deaths and capture in the same order in both modes.
export function fight(s) {
  tacticsTick(s);
  s.units = s.units.filter((u) => {
    if (u.hp > 0) return true;
    s.events.push([1, u.id, u.x, u.z]);
    s.losses[u.side]++;
    return false;
  });
  s.peak = Math.max(s.peak, s.units.length);
  occupy(s);
}
