import { DT, HOME, ENEMY, STATS, dist, find, note, spawn } from './state.js';
import { online, placement, startConstruction } from './economy.js';
import { tacticsOrder } from './tactics.js';

const center = { x: (HOME[0] + ENEMY[0]) / 2, z: (HOME[1] + ENEMY[1]) / 2 };
const gate = { x: 45, z: 19 };
const groundTroop = (u) =>
  u.hp > 0 && !u.convoy && !STATS[u.kind].air && STATS[u.kind].damage && STATS[u.kind].speed;

// Captures and interdiction require boots on the ground. Local combat
// estimates also count gunships and spires when choosing an assault.
export function pressure(s, point, radius, groundOnly = false, power = s.factions.map(() => 0)) {
  power.fill(0);
  for (const u of s.units) {
    if (
      !STATS[u.kind].damage ||
      u.hp <= 0 ||
      u.shielded ||
      u.convoy ||
      u.building ||
      u.link === null ||
      (groundOnly && !groundTroop(u)) ||
      Math.abs(u.x - point.x) > radius ||
      dist(u, point) > radius
    )
      continue;
    power[u.side] += (groundOnly ? 1 : Math.sqrt(STATS[u.kind].damage / 12)) * (0.5 + (0.5 * u.hp) / u.max);
  }
  return power;
}

// Each commander holds a squad's objective until the situation changes.
// Refreshing attack-move every tick would discard combat focus and detours.
export function direct(s, group, troops, action, target, rush = false) {
  if (!troops.length) return;
  if (
    group.rush === rush &&
    action === group.action &&
    target.id === group.target &&
    s.tick < group.review &&
    dist(group, target) < 1
  )
    return;
  group.rush = rush;
  group.action = action;
  group.target = target.id ?? null;
  group.x = target.x;
  group.z = target.z;
  group.review = s.tick + Math.round(9 / DT);
  tacticsOrder(
    s,
    troops.map((u) => u.id),
    { type: rush ? 'move' : 'assault', x: target.x, z: target.z },
  );
}

function siteNear(s, anchor, distance) {
  const bearing = Math.atan2(ENEMY[1] - anchor.z, ENEMY[0] - anchor.x);
  for (const offset of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35]) {
    const x = anchor.x + distance * Math.cos(bearing + offset);
    const z = anchor.z + distance * Math.sin(bearing + offset);
    if (!placement(s, 6, x, z, 1)) return { x, z };
  }
}

function expand(s, command, site, reactive) {
  const crew = spawn(s, 0, 1, gate.x, gate.z);
  const base = startConstruction(s, crew, 6, site.x, site.z);
  command.crews--;
  if (command.base) command.rear = command.base;
  command.base = base.id;
  command.last = { x: base.x, z: base.z, id: base.id };
  command.nextBuild = s.tick + Math.round(150 / DT);
  if (reactive) s.counterOutpost = base.id;
  note(
    s,
    reactive
      ? 'Enemy counter-expansion. Intercept the construction crew.'
      : 'Enemy engineers are building a forward outpost.',
  );
}

function routes(s) {
  const hubs = s.units.filter(online),
    traffic = new Map();
  for (const u of s.units)
    if (!u.side && u.hp > 0 && u.kind === 0 && u.order?.type === 'gather') {
      const id = u.order.target;
      traffic.set(id, (traffic.get(id) ?? 0) + 1);
    }
  const lanes = [];
  for (const node of s.nodes) {
    if (!node.remaining || !hubs.length || (!traffic.has(node.id) && !node.blocked)) continue;
    const hub = hubs.reduce((a, b) => (dist(a, node) < dist(b, node) ? a : b));
    if (hub.core && dist(hub, node) < 9) continue;
    const length = dist(hub, node);
    // The exposed end, even on a long haul, is where the escort is needed.
    const t = Math.min(0.48, 3.2 / length);
    const lane = {
      x: node.x + (hub.x - node.x) * t,
      z: node.z + (hub.z - node.z) * t,
      id: node.id,
      node,
      hub,
    };
    const [guard, raid] = pressure(s, lane, 3.3, true);
    lane.blocked = raid > 0 && guard === 0;
    lane.value = 2 * (traffic.get(node.id) ?? 0) + Math.min(length, 15) * 0.28 - pressure(s, lane, 7)[0];
    lanes.push(lane);
  }
  for (const n of s.nodes) {
    const blocked = lanes.some((l) => l.node === n && l.blocked);
    if (blocked === !!n.blocked) continue;
    n.blocked = blocked;
    note(
      s,
      (n.type === 'gas' ? 'Gas' : 'Mineral') +
        (blocked ? ' route cut. Send a ground escort.' : ' route restored.'),
    );
  }
  return lanes.sort((a, b) => b.value - a.value);
}

function muster(s, c, position) {
  // A finite reserve belongs to the expedition, separate from story waves.
  const kinds = [1, 5];
  c.reserves--;
  c.nextSortie = s.tick + Math.round(125 / DT);
  c.squad = kinds.map((kind, i) => spawn(s, kind, 1, position.x - 2.4 + i * 1.2, position.z + 2.4).id);
  c.action = null;
}

export function frontierTick(s) {
  if (s.nextWave == null && !s.frontier) return;
  const core = s.units.find((u) => u.core && u.side === 1 && u.hp > 0);
  if (!core) {
    for (const n of s.nodes) if (n.blocked) n.blocked = false;
    return;
  }
  const c = (s.frontier ??= {
    crews: s.counterOutpost ? 1 : 2,
    reserves: 2,
    nextBuild: 0,
    nextSortie: 0,
    squad: [],
    base: s.counterOutpost ?? null,
  });
  // React as soon as the first real builder arrives. Otherwise reassess
  // every second, including after the last advertised raid has departed.
  if (!s.counterOutpost && c.crews && s.tick >= c.nextBuild) {
    const forward = s.units.find(
      (u) =>
        !u.side &&
        u.kind === 6 &&
        u.hp > 0 &&
        !u.core &&
        dist(u, center) <= 9 &&
        (!u.building || u.building.remaining < u.building.seconds),
    );
    const site = forward && siteNear(s, forward, 6);
    if (site) expand(s, c, site, true);
  }
  if (s.tick % Math.round(1 / DT)) return;
  const lanes = routes(s);
  if (s.time < 110 && !c.base) return;
  let base = find(s, c.base);
  if (c.base && !base) {
    base = find(s, c.rear);
    c.base = base?.id ?? null;
    c.rear = null;
    c.rallyUntil = s.tick + Math.round(45 / DT);
    note(s, 'Enemy outpost down. Watch for a counterattack.');
  }
  // Harass a busy midfield route or one within reach of the forward post.
  // Deep raids beyond both leave the expedition without a viable retreat.
  const lane = lanes.find((l) => l.value > 0 && (dist(center, l.node) <= 12 || dist(base ?? center, l) < 16));
  if (!base && c.crews && s.tick >= c.nextBuild) {
    const anchor =
      lane?.node ??
      s.nodes.filter((n) => n.remaining).sort((a, b) => dist(a, core) - dist(b, core))[0] ??
      center;
    const site = siteNear(s, anchor, 16);
    if (site) expand(s, c, site, false);
  }
  // When a second site pushes the line forward, keep responding to a
  // flank through the older position if the lead construction is secure.
  const rear = find(s, c.rear);
  if (rear && !pressure(s, base, 9)[0] && pressure(s, rear, 9)[0]) base = rear;
  const threats = base && pressure(s, base, 9)[0];
  const rally = c.rallyUntil > s.tick;
  let squad = c.squad.map((id) => find(s, id)).filter(Boolean);
  if (s.time >= 110 && !squad.length && c.reserves && s.tick >= c.nextSortie && (base || rally)) {
    muster(s, c, base && !base.building && !threats ? base : gate);
    squad = c.squad.map((id) => find(s, id));
  }
  if (!squad.length) return;
  let action = 'defend',
    target = base ?? core;
  if (threats) {
    c.rallyUntil = s.tick + Math.round(26 / DT);
    c.lastThreat =
      s.units
        .filter((u) => !u.side && u.hp > 0 && !u.convoy && STATS[u.kind].damage && dist(u, base) <= 9)
        .sort((a, b) => dist(a, base) - dist(b, base))[0]?.id ?? null;
  } else if (rally) {
    action = 'counter';
    target = find(s, c.lastThreat) ?? lane ?? c.last ?? core;
  } else if (lane && !base?.building) {
    action = 'interdict';
    target = lane;
  }
  if (c.action !== action) {
    if (action === 'interdict') note(s, 'Enemy raiders targeting your ' + lane.node.type + ' route.');
    if (action === 'counter') note(s, 'Enemy reserves counterattacking.');
  }
  direct(s, c, squad, action, target);
}
