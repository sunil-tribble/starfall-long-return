import { territoryLayout } from './territory.js';
import { connect, createBattle, fight, issueOrders } from './confluence.js';
import { DT, STATS, dist, find, spawn } from './state.js';
import { COST, RESEARCH, MAX_QUEUE, startConstruction, advanceConstruction, launchUnit } from './economy.js';
import { placement, structure } from './placement.js';
import { flightOrder } from './flight.js';
import { tacticsOrder } from './tactics.js';
import { direct, pressure } from './frontier.js';

export const objective = 1000,
  holdTime = 20;
export const seconds = (cost) => Math.ceil(cost.seconds / 2.5);
export const operational = (u) => u.hp > 0 && !u.building && u.link !== null;
export const fighter = (u) => STATS[u.kind].speed > 0 && STATS[u.kind].damage > 0;
export const anchorRange = (a) => (a.core ? 8.6 : 5.6);
const within = (p, a) => dist(p, a) <= anchorRange(a);
const control = (s, side) => s.relays.filter((r) => r.side === side && r.link !== null);
const point = (p) => ({ x: p.x, z: p.z });
export function createSkirmish(player = 0, mode = 'conquest', difficulty = 'standard') {
  if (
    ![0, 1, 2].includes(player) ||
    !['conquest', 'race'].includes(mode) ||
    !['cadet', 'standard', 'veteran'].includes(difficulty)
  )
    throw new Error('Invalid battle setup');
  const s = createBattle();
  Object.assign(s, { player, mode, difficulty, duration: Number.MAX_SAFE_INTEGER, groups: {}, version: 1 });
  for (const a of s.armies) {
    Object.assign(a, { minerals: 520, gas: 135, tier: 1, heldTicks: 0, produced: 0, nextBuild: 0 });
    const { x, z } = a.core;
    const angle = Math.atan2(32 - z, 32 - x),
      dx = Math.cos(angle),
      dz = Math.sin(angle);
    const put = (kind, fwd, across) =>
      spawn(s, kind, a.side, x + dx * fwd - dz * across, z + dz * fwd + dx * across);
    put(0, 0, -2.7);
    put(0, 0, 2.7);
    const spire = put(10, 2.9, 0);
    spire.link = spire.anchor = a.core.id;
    for (let i = 0; i < 9; i++)
      put([5, 5, 1, 5, 5, 3, 5, 3, 5][i], 4.45 + Math.floor(i / 5) * 1.25, ((i % 5) - 2) * 1.22);
  }
  return s;
}

// Relays drive the economy. A cut shuts down the attached garrison, factory,
// supply and territory, but never destroys paid jobs or units in the field.
export function resources(s, side) {
  const held = control(s, side);
  let used = 0,
    cap = 0,
    posts = 0;
  for (const u of s.units) {
    if (u.side !== side || u.hp <= 0) continue;
    if (!u.carrierId) used += STATS[u.kind].supply;
    if (u.passengers) for (const passenger of u.passengers) used += STATS[passenger.kind].supply;
    if (u.kind !== 6) continue;
    for (const job of u.queue) if (job.kind >= 0) used += STATS[job.kind].supply;
    if (!operational(u)) continue;
    cap += u.core ? 36 : 20;
    if (!u.core) posts++;
  }
  const points = held.length + Number(held.some((r) => r.id === -1));
  return { used, cap, posts, linked: held.length, points, ore: 10 + points * 3, gas: 2 + points * 2 };
}

export function anchors(s, side) {
  return [s.armies[side].core, ...control(s, side)];
}
export function sitePlan(s, side, kind, p) {
  const error = placement(s, kind, p.x, p.z, side);
  if (error) return { error };
  if (s.relays.some((r) => dist(r, p) < STATS[kind].radius + 1.1)) return { error: 'Keep the relay clear.' };
  const anchor = anchors(s, side)
    .filter((a) => within(p, a))
    .sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (!anchor) return { error: 'Build inside a linked relay or Citadel perimeter.' };
  const count = s.units.filter(
    (u) => u.side === side && !u.core && u.kind === kind && u.anchor === anchor.id,
  ).length;
  if (count >= (kind === 6 ? 1 : 2))
    return {
      error: kind === 6 ? 'One outpost per sector. Capture another relay.' : 'Two Spires per sector.',
    };
  return { anchor };
}
function spend(a, cost) {
  if (a.minerals < cost.minerals) return 'Need ' + (cost.minerals - a.minerals) + ' more ore.';
  if (a.gas < cost.gas) return 'Need ' + (cost.gas - a.gas) + ' more gas.';
  a.minerals -= cost.minerals;
  a.gas -= cost.gas;
  return null;
}
function build(s, a, units, cmd) {
  const site = cmd.target == null ? null : find(s, cmd.target);
  if (cmd.target != null && (!site?.building || site.side !== a.side)) return 'Choose a friendly foundation.';
  if (site && find(s, site.building.builder)?.order?.target === site.id) return 'Already under construction.';
  const worker = units
    .filter((u) => u.kind === 0 && u.order?.type !== 'build')
    .sort((u, v) => dist(u, site ?? cmd) - dist(v, site ?? cmd))[0];
  if (!worker) return 'Choose a free engineer.';
  if (site) {
    site.building.builder = worker.id;
    worker.order = { type: 'build', target: site.id, ...point(site), phase: 'travel' };
    return null;
  }
  const plan = sitePlan(s, a.side, cmd.kind, cmd);
  if (plan.error) return plan.error;
  const cost = COST[cmd.kind],
    error = spend(a, cost);
  if (error) return error;
  const structure = startConstruction(s, worker, cmd.kind, cmd.x, cmd.z);
  structure.link = structure.anchor = plan.anchor.id;
  structure.building.remaining = structure.building.seconds = seconds(cost);
  return null;
}
function produce(s, a, units, cmd) {
  const bases = units.filter((u) => u.kind === 6 && !u.building);
  if (!bases.length) return 'Select a finished base.';
  if (cmd.type === 'rally') {
    if (!Number.isFinite(cmd.x + cmd.z)) return 'Choose a rally point.';
    for (const base of bases) base.rally = point(cmd);
    return null;
  }
  if (cmd.type === 'cancel') {
    const job = bases.find((u) => u.queue.length)?.queue.pop();
    if (!job) return 'Queue empty.';
    a.minerals += job.minerals;
    a.gas += job.gas;
    return null;
  }
  const base = bases.filter(operational).sort((u, v) => u.queue.length - v.queue.length)[0];
  if (!base) return 'Reconnect this outpost before training.';
  if (base.queue.length >= MAX_QUEUE) return 'Queue full.';
  let kind = cmd.kind,
    cost;
  if (cmd.type === 'research') {
    kind = -1;
    cost = RESEARCH[a.tier + 1];
    if (!cost) return 'All tiers unlocked.';
    if (s.units.some((u) => u.side === a.side && u.queue.some((j) => j.kind === -1)))
      return 'Research already queued.';
  } else {
    cost = COST[kind];
    if (!Number.isInteger(kind) || !cost || structure(kind)) return 'Choose a mobile unit.';
    if (cost.tier > a.tier) return 'Research tier ' + cost.tier + ' first.';
    const { used, cap } = resources(s, a.side);
    if (used + STATS[kind].supply > cap) return 'Supply full. Build or reconnect an outpost.';
  }
  const error = spend(a, cost);
  if (error) return error;
  base.queue.push({ ...cost, kind, remaining: seconds(cost), seconds: seconds(cost) });
  return null;
}

function command(s, side, ids, cmd) {
  if (s.result || s.armies[side].core.hp <= 0) return 'Battle over.';
  const units = ids.map((id) => find(s, id)).filter((u) => u?.side === side);
  if (!units.length) return 'Select your own units first.';
  const own = units.map((u) => u.id);
  switch (cmd.type) {
    case 'build':
      return build(s, s.armies[side], units, cmd);
    case 'train':
    case 'cancel':
    case 'rally':
    case 'research':
      return produce(s, s.armies[side], units, cmd);
    case 'load':
    case 'unload':
    case 'deploy':
      return flightOrder(s, own, cmd.type, (u) => u.hp > 0 && u.side === side);
    default:
      return tacticsOrder(s, own, cmd);
  }
}
export const playerOrder = (s, ids, cmd) => command(s, s.player, ids, cmd);

function industry(s, a) {
  if (s.tick % 20 === 0) {
    const rate = resources(s, a.side);
    a.minerals += rate.ore;
    a.gas += rate.gas;
    a.score += rate.points;
  }
  for (const u of s.units) {
    if (u.side !== a.side) continue;
    if (u.kind === 0 && u.order?.type === 'build' && !find(s, u.order.target)) u.order = null;
    if (u.link === null) continue;
    if (u.building) {
      const worker = find(s, u.building.builder);
      if (worker?.order?.type === 'build' && worker.order.target === u.id) {
        if (advanceConstruction(u, worker)) worker.order = null;
      } else u.building.builder = null;
      continue;
    }
    const job = u.queue[0];
    if (!job || (job.remaining -= DT) > 1e-8) continue;
    u.queue.shift();
    if (job.kind === -1) a.tier = job.tier;
    else {
      const unit = launchUnit(s, u, job.kind);
      a.produced++;
      if (u.rally) tacticsOrder(s, [unit.id], { type: fighter(unit) ? 'assault' : 'move', ...u.rally });
    }
  }
}

function updateLinks(s) {
  for (const u of s.units) {
    if (u.anchor == null) continue;
    const node = s.relays.find((r) => r.id === u.anchor);
    u.link = !node || (node.side === u.side && node.link !== null) ? u.anchor : null;
  }
}

// Replay the same supply rules on isolated relay and outpost records.
// Only the real capture in fight() can change ownership or restore income.
export function captureLayout(s, target) {
  const relays = s.relays.map((r) => ({ ...r, side: r === target ? r.claim : r.side }));
  const units = s.units.map((u) => (u.anchor == null ? u : { ...u }));
  const preview = { armies: s.armies, nodes: s.nodes, relays, units };
  connect(preview);
  updateLinks(preview);
  return territoryLayout(preview);
}

function eliminate(s, a) {
  a.defeated = true;
  s.units = s.units.filter((u) => {
    if (u.side !== a.side) return true;
    s.events.push([1, u.id, u.x, u.z]);
    return false;
  });
  for (const r of s.relays) {
    if (r.side === a.side) r.side = -1;
    if (r.claim === a.side) {
      r.progress = 0;
      r.claim = -1;
    }
  }
}
function finish(s) {
  const alive = s.armies.filter((a) => !a.defeated);
  for (const a of alive) {
    a.heldTicks = s.relays.every((r) => r.side === a.side && r.link !== null) ? a.heldTicks + 1 : 0;
  }
  const winner =
    alive.length === 1
      ? alive[0]
      : (alive.find((a) => a.heldTicks >= holdTime / DT) ??
        (s.mode === 'race'
          ? alive.filter((a) => a.score >= objective).sort((a, b) => b.score - a.score)[0]
          : null));
  if (winner) {
    s.result = winner.side + 1;
    s.reason =
      alive.length === 1 ? 'Last Citadel' : winner.heldTicks >= holdTime / DT ? 'Map secured' : 'Relay score';
  } else if (s.armies[s.player].defeated) {
    s.result = -1;
    s.reason = alive.length ? 'Citadel destroyed' : 'Mutual destruction';
  }
}

// Each opponent gets the same command interface and accounting as the player.
// Spend on a foothold, then alternate ground control, counters and heavy support.
const roster = [
  [5, 3, 5, 1, 3, 5],
  [3, 5, 4, 5, 2, 5, 11, 7, 1],
  [8, 5, 3, 5, 9, 4, 5, 11, 13, 3, 5, 2],
];

function fortify(s, a, workers) {
  if (!workers.length || s.tick < a.nextBuild) return;
  for (const anchor of control(s, a.side)) {
    const posts = s.units.filter((u) => u.anchor === anchor.id && u.side === a.side);
    const kind = !posts.some((u) => u.kind === 6) ? 6 : 10;
    if (kind === 10 && posts.some((u) => u.kind === 10)) continue;
    if (a.minerals < COST[kind].minerals || a.gas < COST[kind].gas) continue;
    const heading = Math.atan2(a.core.z - anchor.z, a.core.x - anchor.x);
    for (let i = 0; i < 14; i++) {
      const angle = heading + (kind === 10 ? 1.4 : 0) + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.45;
      const radius = kind === 10 ? 2.9 : 4.25;
      const spot = { x: anchor.x + radius * Math.cos(angle), z: anchor.z + radius * Math.sin(angle) };
      if (sitePlan(s, a.side, kind, spot).anchor !== anchor) continue;
      if (
        !command(
          s,
          a.side,
          workers.map((u) => u.id),
          { type: 'build', kind, ...spot },
        )
      ) {
        a.nextBuild = s.tick + (s.difficulty === 'cadet' ? 40 : 20) / DT;
        return;
      }
    }
  }
}
function manage(s, a, units) {
  const workers = units.filter((u) => u.kind === 0 && u.order?.type !== 'build');
  const idle = units.find((u) => u.building && !u.building.builder && u.link !== null);
  if (idle && workers.length)
    command(
      s,
      a.side,
      workers.map((u) => u.id),
      { type: 'build', target: idle.id },
    );
  else fortify(s, a, workers);
  const bases = units.filter((u) => u.kind === 6 && operational(u));
  const spare = units.filter((u) => u.kind === 0).length;
  const { cap, used } = resources(s, a.side);
  if (!spare && !bases.some((b) => b.queue.some((j) => j.kind === 0)))
    command(s, a.side, [a.core.id], { type: 'train', kind: 0 });
  if (s.time > (a.tier === 1 ? 40 : 110) && a.tier < 3 && used >= 8)
    command(
      s,
      a.side,
      bases.map((b) => b.id),
      { type: 'research' },
    );
  for (const base of bases) {
    if (base.queue.length || used >= cap) continue;
    const list = roster[a.tier - 1];
    let kind = list[(a.serial + a.side * 2) % list.length];
    if (command(s, a.side, [base.id], { type: 'train', kind })) {
      // Save for capital ships rather than draining the reserve on infantry.
      if (used > 10 && cap - used >= STATS[kind].supply) continue;
      if (command(s, a.side, [base.id], { type: 'train', kind: 5 })) continue;
    }
    a.serial++;
  }
}

function maneuver(s, a, units) {
  const troops = units.filter(fighter);
  if (!troops.length) return;
  // Reconstitute a shattered attack under the home defenses. Still rush
  // the nearest link if an opponent has started the victory countdown.
  const regroup = s.difficulty === 'veteran' ? 8 : 6;
  if (troops.length <= 3) a.regrouping = true;
  if (troops.length >= regroup || s.armies.some((b) => b.side !== a.side && b.heldTicks))
    a.regrouping = false;
  if (a.regrouping) {
    const line = { x: a.core.x * 0.85 + 32 * 0.15, z: a.core.z * 0.85 + 32 * 0.15 };
    direct(s, (a.reserve ??= {}), troops, 'defend', line);
    return;
  }
  const live = new Map(troops.map((u) => [u.id, u]));
  const assigned = new Set();
  for (const group of a.groups) {
    group.ids = group.ids.filter((id) => live.has(id));
    for (const id of group.ids) assigned.add(id);
  }
  a.groups = a.groups.filter((g) => g.ids.length);
  for (const u of troops)
    if (!assigned.has(u.id)) {
      let group = a.groups.find((g) => g.ids.length < 5 && dist(live.get(g.ids[0]), u) < 9);
      if (!group) {
        group = { ids: [] };
        a.groups.push(group);
      }
      group.ids.push(u.id);
    }
  const threats = pressure(s, a.core, 10);
  const emergency = threats.some((v, i) => i !== a.side && v > 0);
  const linked = control(s, a.side);
  const target = s.armies
    .filter((b) => b.side !== a.side && b.core.hp > 0)
    .sort((b, c) => c.score - b.score || b.core.hp - c.core.hp)
    .find((b) => linked.some((r) => dist(r, b.core) <= 14));
  const strike = target && (linked.length >= 4 || troops.length >= 14);
  const local = [],
    weights = a.groups
      .slice()
      .sort((u, v) => dist(live.get(u.ids[0]), a.core) - dist(live.get(v.ids[0]), a.core));
  let reserve = emergency ? Math.max(5, Math.ceil(troops.length * 0.6)) : 0;
  for (const g of weights) {
    const squad = g.ids.map((id) => live.get(id));
    // Reinforcements inherit existing squad destinations immediately.
    if (squad.some((u) => !u.order && !u.focus && dist(u, g) > 6)) g.review = 0;
    if (reserve > 0) {
      direct(s, g, squad, 'defend', a.core);
      reserve -= squad.length;
    } else if (strike && local.length >= Math.ceil(weights.length * 0.45))
      direct(s, g, squad, 'siege', target.core);
    else local.push(g);
  }
  issueOrders(s, { ...a, groups: local }, live);
}

const intervals = { cadet: [38, 6], standard: [15, 3], veteran: [4, 1.5] };
export function stepSkirmish(s) {
  if (s.result) return;
  s.time = ++s.tick * DT;
  s.events = [];
  s.shots = [];
  const [delay, interval] = intervals[s.difficulty];
  for (const a of s.armies) {
    if (a.defeated) continue;
    industry(s, a);
    if (a.side === s.player || s.time < delay || (s.tick - delay / DT) % Math.round(interval / DT)) continue;
    const units = s.units.filter((u) => u.side === a.side);
    manage(s, a, units);
    maneuver(s, a, units);
  }
  fight(s);
  for (const a of s.armies) if (!a.defeated && a.core.hp <= 0) eliminate(s, a);
  updateLinks(s);
  finish(s);
}

export function restoreSkirmish(data) {
  if (
    data?.version !== 1 ||
    !Array.isArray(data.armies) ||
    data.armies.length !== 3 ||
    data.result ||
    !data.armies[data.player] ||
    !Array.isArray(data.units) ||
    data.relays?.length !== 7
  )
    return null;
  // JSON drops object identity. A commander must reference the live Citadel
  // so damage, production queues and defeat survive a save and resume.
  for (const a of data.armies) {
    if (a.defeated) continue;
    const core = data.units.find((u) => u.side === a.side && u.core);
    if (!core) return null;
    a.core = core;
  }
  return data;
}
