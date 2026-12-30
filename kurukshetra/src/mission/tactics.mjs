import { ARMOR, HASTE, REGEN, groundEffect, territoryFor } from './territory.mjs';
import { DT, SIZE, STATS, REPAIR_RADIUS, SCREEN_RADIUS, stats, dist, find } from './state.mjs';
import { flightTick } from './flight.mjs';

// Confluence only. The command panel quotes the same building bonuses.
export const siegeRangeBonus = 4,
  siegeFactor = 2.5;

export const fighter = (u) => STATS[u.kind].speed > 0 && STATS[u.kind].damage > 0;
const fixed = (u) => !stats(u).speed || u.order?.type === 'hold';
// Flight and surface traffic occupy different planes. A held aircraft blocks
// other aircraft, never a ground convoy. Structures belong to the ground plane.
export function trafficTable(shapes, contact = (a, b) => a.radius + b.radius) {
  return {
    maxRadius: Math.max(...shapes.map((shape) => shape.radius)),
    clearance: shapes.map((a) => shapes.map((b) => (a.air === b.air ? contact(a, b) : 0))),
  };
}
const fleetTraffic = trafficTable(STATS);
const canHit = (u, target) => !STATS[target.kind].air || (u.kind !== 4 && u.kind !== 7);
const huntsAir = (u) => u.kind === 2 || u.kind === 11;
const clamp = (n) => Math.max(0, Math.min(SIZE, n));

const traveling = (order) => order?.type === 'move' || order?.type === 'assault';
export const MAX_WAYPOINTS = 12;

// Scratch stays outside mission state so saved games retain only simulation facts.
// A busy three-way fight otherwise allocates the same frame containers every tick.
const frames = new WeakMap();

function assign(u, order) {
  u.order = order;
  u.post = null;
  u.route = null;
  u.focus = null;
}

// Rotate the ranks into the direction of travel. Assign each rank left-to-right
// in the same order as the current squad, so neighbors needn't trade places.
function formation(group, { type, x, z, append }, player) {
  // Plan from each hull's last assigned slot. Appending a turn must not
  // interrupt its current detour, combat focus or formation pace.
  const units = [];
  for (const unit of group) {
    let tail = append && traveling(unit.order) ? unit.order : null;
    let count = 1;
    while (tail?.next) {
      if (++count >= MAX_WAYPOINTS) return 'Route full. Wait for a waypoint or issue a new order.';
      tail = tail.next;
    }
    const from = tail ?? unit;
    const { id, kind, faction, profile } = unit;
    units.push({ unit, tail, id, kind, faction, profile, x: from.x, z: from.z });
  }
  const n = units.length;
  const center = (key) => units.reduce((sum, u) => sum + u[key], 0) / n;
  const angle = Math.atan2(z - center('z'), x - center('x'));
  const dx = Math.cos(angle),
    dz = Math.sin(angle);
  const along = (u) => u.x * dx + u.z * dz;
  const across = (u) => u.z * dx - u.x * dz;
  const rank = (u) =>
    u.profile?.rank ?? (!stats(u).damage || u.kind === 4 || u.kind === 13 ? 2 : u.kind === 8 || u.kind === 3 ? 0 : 1);
  units.sort((a, b) => rank(a) - rank(b) || along(b) - along(a) || a.id - b.id);
  const width = Math.ceil(Math.sqrt(n * 1.45));
  const slots = [];
  let back = 0;
  for (let i = 0; i < n; i += width) {
    const row = units.slice(i, i + width).sort((a, b) => across(a) - across(b) || a.id - b.id);
    const radius = Math.max(...row.map((u) => stats(u).radius));
    back += radius;
    let lateral = -row.reduce((sum, u) => sum + stats(u).radius + 0.2, 0);
    for (const u of row) {
      const half = stats(u).radius + 0.2;
      lateral += half;
      slots.push({ u, x: -back * dx - lateral * dz, z: -back * dz + lateral * dx });
      lateral += half;
    }
    back += radius + 0.4;
  }
  // Shift the entire block at map edges instead of piling clamped slots together.
  for (const key of ['x', 'z']) {
    const offsets = slots.map((p) => p[key]);
    const center = (key === 'x' ? x : z) - offsets.reduce((a, b) => a + b, 0) / n;
    const offset = Math.max(-Math.min(...offsets), Math.min(SIZE - Math.max(...offsets), center));
    for (const p of slots) p[key] += offset;
  }
  // Pace to a common arrival time. Faster units otherwise fill the back
  // rows early and block the front rank on its way through.
  const duration = Math.max(...slots.map((p) => dist(p.u, p) / stats(p.u).speed));
  const floor = Math.min(...units.map((u) => stats(u).speed)) * 0.65;
  const waypoint = { x: clamp(x), z: clamp(z) };
  for (const p of slots) {
    const { unit, tail } = p.u;
    const leg = { type, x: p.x, z: p.z };
    // The command overlay needs the shared rally point, even if the squad
    // later splits up or loses members. Steering uses the individual slot.
    if (unit.side === player && stats(unit).damage) leg.waypoint = waypoint;
    const pace = Math.max(floor, dist(p.u, p) / duration);
    if (n > 1 && pace < stats(p.u).speed) leg.pace = pace;
    if (tail) {
      // Older checkpoints only recorded the individual slot.
      tail.waypoint ??= { x: tail.x, z: tail.z };
      tail.next = leg;
    } else assign(unit, leg);
  }
  return null;
}

export function tacticsOrder(s, ids, cmd, rules) {
  const selected = new Set(ids);
  const units = s.units.filter((u) => u.hp > 0 && !u.building && selected.has(u.id));
  if (!units.length) return 'Select a completed unit first.';
  const type = cmd.type;
  let group;
  if (traveling(cmd)) {
    if (!Number.isFinite(cmd.x) || !Number.isFinite(cmd.z)) return 'Choose a point on the map.';
    const combat = type === 'assault' || cmd.append;
    group = units.filter((u) => stats(u).speed && (!combat || stats(u).damage || rules?.escort));
    if (!group.length) return combat ? 'Select mobile combat units.' : 'Select a mobile unit.';
    return formation(group, cmd, s.player ?? 0);
  } else if (type === 'attack') {
    const target = find(s, cmd.target);
    if (!target || units.some((u) => u.side === target.side)) return 'Choose a living enemy.';
    if (target.shielded)
      return (
        target.shieldHint ??
        (s.mission === 6
          ? 'Citadel shielded. Destroy both shield relays first.'
          : 'Shield active. Follow the current objective to disable it.')
      );
    group = units.filter((u) => stats(u).damage && (stats(u).speed || dist(u, target) <= stats(u).range));
    if (!group.length) return 'Select combat units or a Spire in range.';
    group = group.filter((u) => (rules?.canHit ?? canHit)(u, target));
    if (!group.length) return 'Ground weapons only. Select an interceptor or other anti-air unit.';
    for (const u of group) assign(u, { type, target: target.id });
  } else if (type === 'stop' || type === 'hold') {
    group = units.filter((u) => stats(u).speed || stats(u).damage);
    if (!group.length) return 'Select a mobile unit or a Spire.';
    for (const u of group) assign(u, type === 'stop' ? null : { type });
  } else return 'Unknown tactical order.';
  return null;
}

// Idle defenders close a short gap but retain their post. Attack-move keeps
// the destination on the order while a nearby opponent has their attention.
function acquire(u, index, frame, range, structureRange) {
  const { enemies, x, z, live } = frame;
  const ux = u.x,
    uz = u.z;
  const reach = range + (frame.pinned[index] ? 0 : u.order ? 3 : 2.75);
  let best,
    score = Infinity;
  const reach2 = reach * reach,
    structureReach2 = structureRange * structureRange;
  for (const i of enemies[u.side]) {
    const dx = ux - x[i],
      dz = uz - z[i];
    const distance2 = dx * dx + dz * dz;
    if (distance2 > reach2 && (distance2 > structureReach2 || frame.unitStats[i].speed)) continue;
    const v = live[i];
    if (!frame.canHit(u, v)) continue;
    const d = Math.hypot(dx, dz);
    const target = frame.unitStats[i];
    const inRange = d <= (target.speed ? range : structureRange) && d >= (frame.unitStats[index].min ?? 0);
    if (!inRange && u.post && dist(u.post, v) > reach) continue;
    const cost =
      d +
      (inRange ? 0 : 10) +
      ((target.damage || v.convoy) && !v.building ? 0 : 4) -
      (v.id === u.focus ? 1.25 : 0) -
      (frame.huntsAir(u) && target.air ? 7 : 0);
    if (cost < score) {
      best = v;
      score = cost;
    }
  }
  return best;
}

function intent(u, index, frame, shots) {
  const { damage, period, speed, min = 0 } = frame.unitStats[index];
  const { rules, state } = frame;
  const order = u.order;
  u.cooldown = Math.max(0, u.cooldown - DT);
  if (u.building || u.link === null) return;
  if (order) u.post = null;
  if (order?.type === 'move') return order;
  if (order?.type === 'gather' || order?.type === 'build') {
    if (order.phase === 'extract' || order.phase === 'blocked' || order.phase === 'build') return;
    return order;
  }
  if (u.convoy) return;
  if (!damage) {
    if (order?.type === 'assault') return rules?.escort(state, u, order);
    return;
  }
  // Acquisition and an explicit attack must use the same effective reach.
  const range = rules
    ? rules.range(state, u)
    : frame.skirmish && speed && u.faction === 2 && !inPack(frame, u)
      ? STATS[u.kind].range
      : frame.unitStats[index].range;
  // Batteries can shell buildings beyond the perimeter Spire. Keep the
  // normal range against troops so a mobile screen can close on the guns.
  const structureRange = frame.skirmish && u.kind === 4 ? range + siegeRangeBonus : range;
  const forced = order?.type === 'attack';
  let enemy = forced ? frame.byId.get(order.target) : acquire(u, index, frame, range, structureRange);
  if (
    forced &&
    (!enemy ||
      enemy.shielded ||
      !frame.canHit(u, enemy) ||
      (rules && !rules.targetable(state, enemy)) ||
      u.side === enemy.side ||
      (!speed && dist(u, enemy) > range))
  ) {
    u.order = null;
    enemy = acquire(u, index, frame, range, structureRange);
  }
  // On the march to a building, a battery can clear a ground patrol
  // already in range. Never chase it or divert a gun that can start shelling.
  if (forced && enemy && structureRange > range && !stats(enemy).speed && dist(u, enemy) > structureRange) {
    const blocker = acquire(u, index, frame, range, range);
    if (blocker && fighter(blocker) && dist(u, blocker) <= range) enemy = blocker;
  }
  u.focus = enemy?.id ?? null;
  if (enemy) {
    const distance = dist(u, enemy);
    if (distance < min) {
      // Artillery must open its minimum range before another volley.
      const dx = distance ? (u.x - enemy.x) / distance : 1;
      const dz = distance ? (u.z - enemy.z) / distance : 0;
      return { x: clamp(enemy.x + dx * (min + 0.2)), z: clamp(enemy.z + dz * (min + 0.2)) };
    }
    if (distance > (stats(enemy).speed ? range : structureRange)) {
      if (!u.order && !u.post) u.post = { x: u.x, z: u.z };
      return enemy;
    }
    if (u.cooldown < 1e-8 && (!rules || rules.canFire(state, u))) {
      shots.push([u.id, enemy.id]);
      u.cooldown = period;
      if (frame.skirmish && speed) {
        if (u.faction === 0) {
          // Out beyond base supply, the same uncontested ground that grants
          // plating also halves the reload penalty. A cut removes both.
          u.cooldown *= supplied(frame, u) ? 0.92 : frame.effects.get(u.id) === 0 ? 1.04 : 1.08;
        }
        if (u.faction === 1) frame.focusFire.set(enemy.id, (frame.focusFire.get(enemy.id) ?? 0) + 1);
      }
    }
  } else if (order?.type === 'assault') return order;
  else if (u.carrierId && !order) {
    // A wing accepts direct orders. Once idle, rendezvous with its moving deck.
    u.post = null;
    const carrier = frame.byId.get(u.carrierId);
    if (carrier && dist(u, carrier) > 2.25) return carrier;
  } else if (u.post) return u.post;
}

// Steering finishes a move against the hull of a structure covering its
// destination. Scripted convoys must accept the same contact, or they will
// keep moving to an inaccessible gate center until the mission expires.
export function reachedGate(s, u, gate) {
  if (dist(u, gate) <= gate.radius) return true;
  if (u.order) return false;
  const gaps = fleetTraffic.clearance[u.kind];
  return s.units.some(
    (v) =>
      v !== u && fixed(v) && dist(v, gate) < gaps[v.kind] && dist(v, u) <= gaps[v.kind] + stats(u).speed * DT,
  );
}

function arrive(u, goal) {
  if (goal === u.post) u.post = null;
  if (goal === u.order && traveling(goal)) assign(u, goal.next ?? null);
}

function visible(a, b, obstacles) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const length = dx * dx + dz * dz;
  for (const { x, z, r } of obstacles) {
    const px = x - a.x,
      pz = z - a.z;
    const t = Math.min(1, (px * dx + pz * dz) / length);
    if (t > 0 && (px - t * dx) ** 2 + (pz - t * dz) ** 2 < r * r - 0.001) return false;
  }
  return true;
}

// A* on a visibility graph. Each edge of a circumscribed 12-gon clears
// the structure and the traveler's own radius. Only blocked trips need it.
function detour(u, goal, obstacles) {
  const points = [];
  for (const obstacle of obstacles) {
    const radius = (obstacle.r + 0.04) / Math.cos(Math.PI / 12);
    for (let i = 0; i < 12; i++) {
      const x = obstacle.x + radius * Math.cos((i * Math.PI) / 6);
      const z = obstacle.z + radius * Math.sin((i * Math.PI) / 6);
      if (x >= 0 && x <= SIZE && z >= 0 && z <= SIZE) {
        points.push({ x, z, cost: Infinity, estimate: Infinity });
      }
    }
  }
  let here = { x: u.x, z: u.z, cost: 0 };
  while (here) {
    if (visible(here, goal, obstacles)) {
      const path = [];
      for (let p = here; p.prev; p = p.prev) path.push({ x: p.x, z: p.z });
      return path;
    }
    let next;
    for (const p of points) {
      if (p.done) continue;
      const cost = here.cost + dist(p, here);
      if (cost < p.cost && visible(here, p, obstacles)) {
        p.prev = here;
        p.cost = cost;
        p.estimate = cost + dist(p, goal);
      }
      // In a symmetric detour, leave the opposite lane for oncoming traffic.
      const tied = next && Math.abs(p.estimate - next.estimate) < 1e-6;
      if (
        tied
          ? (p.z - next.z) * (goal.x - u.x) > (p.x - next.x) * (goal.z - u.z)
          : p.estimate < (next?.estimate ?? Infinity)
      )
        next = p;
    }
    if (next) next.done = true;
    here = next;
  }
  return [];
}

function steer(u, index, goal, frame) {
  const { live, barriers, goals, x, z, kinds, pinned } = frame;
  const { clearance, maxRadius } = frame.traffic;
  const unit = frame.unitStats[index];
  const speed = frame.rules
    ? frame.rules.speed(frame.state, u, goal) * ((goal.pace ?? unit.speed) / unit.speed)
    : (goal.pace ?? unit.speed) * (frame.effects.get(u.id) === 2 ? 1 + HASTE : 1);
  const step = speed * DT;
  const obstacles = frame.obstacles;
  let obstacleCount = 0;
  const gaps = clearance[u.kind];
  for (const v of barriers) {
    const r = gaps[v.kind];
    if (!r) continue;
    if (Math.abs(v.x - goal.x) > r || Math.abs(v.z - goal.z) > r || dist(v, goal) >= r) {
      const obstacle = obstacles[obstacleCount] ?? (obstacles[obstacleCount] = {});
      obstacle.x = v.x;
      obstacle.z = v.z;
      obstacle.r = r;
      obstacleCount++;
    } else if (dist(u, v) <= r + step) {
      arrive(u, goal);
      return;
    }
  }
  obstacles.length = obstacleCount;
  if (visible(u, goal, obstacles)) u.route = null;
  else if (!u.route || dist(u.route, goal) > 1 || !visible(u, u.route.path.at(-1), obstacles)) {
    const path = detour(u, goal, obstacles);
    if (!path.length) {
      arrive(u, goal);
      return;
    }
    u.route = { x: goal.x, z: goal.z, path };
  }
  const path = u.route?.path;
  while (path?.length > 1 && visible(u, path.at(-2), obstacles)) path.pop();
  // Start the turn before reaching a corner. Requiring precise contact
  // would make every member of a column compete for the same point.
  let waypoint = path?.at(-1) ?? goal;
  if (path) {
    const next = path.at(-2) ?? goal;
    const past = (u.x - waypoint.x) * (next.x - waypoint.x) + (u.z - waypoint.z) * (next.z - waypoint.z);
    if (past > 0 || dist(u, waypoint) < unit.radius + 0.2) waypoint = next;
  }
  const dx = waypoint.x - u.x,
    dz = waypoint.z - u.z;
  const d = Math.hypot(dx, dz);
  if (d <= step) {
    u.x = waypoint.x;
    u.z = waypoint.z;
    if (waypoint === goal) arrive(u, goal);
    return;
  }
  const fx = dx / d,
    fz = dz / d;
  let angle = 0,
    nearest = Infinity;
  // An obstruction must be within one clearance laterally and clearance
  // plus the steering margin ahead. Skip distant units before testing orders.
  const horizon = 2 * (unit.radius + maxRadius) + 0.45;
  const ux = u.x,
    uz = u.z;
  for (let i = 0; i < live.length; i++) {
    const px = x[i] - ux;
    if (Math.abs(px) > horizon) continue;
    const pz = z[i] - uz;
    if (Math.abs(pz) > horizon || pinned[i]) continue;
    const limit = gaps[kinds[i]];
    const ahead = px * fx + pz * fz;
    if (ahead <= 0 || ahead > d + limit || ahead > nearest || ahead > limit + 0.45) continue;
    const cross = pz * fx - px * fz;
    if (Math.abs(cross) >= limit) continue;
    const other = goals[i];
    if (other && (other.x - x[i]) * fx + (other.z - z[i]) * fz > 0) continue;
    // Both drivers keep right in a head-on encounter. Keep a forward
    // component so a packed but mobile crowd can give way.
    const spread = Math.asin(Math.min(1, limit / Math.hypot(px, pz)));
    angle = Math.min(0.8, spread - Math.atan2(Math.abs(cross), ahead)) * (cross > 1e-6 ? -1 : 1);
    nearest = ahead;
  }
  const sin = Math.sin(angle),
    cos = Math.cos(angle);
  u.x = clamp(u.x + (fx * cos - fz * sin) * step);
  u.z = clamp(u.z + (fz * cos + fx * sin) * step);
}

function separate({ live, x, z, kinds, pinned, unitStats, traffic: { clearance, maxRadius } }) {
  const n = live.length;
  // Each displacement affects the next pair. Preserve the original order in both passes.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < n; i++) {
      const gaps = clearance[kinds[i]];
      const reach = unitStats[i].radius + maxRadius;
      for (let j = i + 1; j < n; j++) {
        const dx = x[i] - x[j];
        if (Math.abs(dx) > reach) continue;
        const dz = z[i] - z[j];
        if (Math.abs(dz) > reach) continue;
        const r = gaps[kinds[j]];
        if (dx * dx + dz * dz >= r * r || (pinned[i] && pinned[j])) continue;
        const d = Math.hypot(dx, dz);
        const ax = d ? dx / d : 1,
          az = d ? dz / d : 0;
        const pushA = (r - d) * (pinned[i] ? 0 : pinned[j] ? 1 : 0.5);
        const pushB = r - d - pushA;
        x[i] = clamp(x[i] + ax * pushA);
        z[i] = clamp(z[i] + az * pushA);
        x[j] = clamp(x[j] - ax * pushB);
        z[j] = clamp(z[j] - az * pushB);
      }
    }
  }
  for (let i = 0; i < n; i++) {
    live[i].x = x[i];
    live[i].z = z[i];
  }
}

// Keep current positions dense for repeated target, steering and collision
// checks. Rebuild the live prefix each tick, leaving unused capacity alone.
function snapshot(s, rules) {
  const ground = rules ? null : territoryFor(s);
  let frame = frames.get(s);
  const factionCount = ground?.factions.length ?? 2;
  if (!frame || frame.factionCount !== factionCount) {
    const groups = () => Array.from({ length: factionCount }, () => []);
    frame = {
      factionCount,
      capacity: 0,
      live: [],
      x: new Float64Array(),
      z: new Float64Array(),
      kinds: new Uint8Array(),
      pinned: new Uint8Array(),
      unitStats: [],
      sides: groups(),
      enemies: groups(),
      spotters: groups(),
      screens: groups(),
      barriers: [],
      byId: new Map(),
      effects: new Map(),
      focusFire: new Map(),
      goals: [],
      obstacles: [],
    };
    frames.set(s, frame);
  }
  frame.state = s;
  frame.rules = rules;
  frame.traffic = rules?.traffic ?? fleetTraffic;
  frame.canHit = rules?.canHit ?? canHit;
  frame.huntsAir = rules?.huntsAir ?? huntsAir;
  const { units } = s;
  if (frame.capacity < units.length) {
    frame.capacity = units.length;
    frame.x = new Float64Array(frame.capacity);
    frame.z = new Float64Array(frame.capacity);
    frame.kinds = new Uint8Array(frame.capacity);
    frame.pinned = new Uint8Array(frame.capacity);
  }
  const { live, x, z, kinds, pinned, unitStats, sides, enemies, spotters, screens, barriers, byId, effects, goals } =
    frame;
  live.length = unitStats.length = barriers.length = goals.length = 0;
  byId.clear();
  effects.clear();
  // Campaign and the three-minute spectator battle keep their original weapons.
  frame.skirmish = !rules && (s.mode === 'conquest' || s.mode === 'race');
  frame.focusFire.clear();
  for (let side = 0; side < factionCount; side++) {
    sides[side].length = 0;
    spotters[side].length = 0;
    screens[side].length = 0;
  }
  for (const u of units) if (u.hp > 0) live.push(u);
  const n = live.length;
  for (let i = 0; i < n; i++) {
    const u = live[i];
    const unit = stats(u);
    x[i] = u.x;
    z[i] = u.z;
    kinds[i] = u.kind;
    unitStats[i] = unit;
    pinned[i] = !unit.speed || u.order?.type === 'hold' || (rules && !rules.canMove(s, u));
    if (pinned[i]) barriers.push(u);
    // Shielded structures still block movement but are absent from target acquisition.
    if (!u.shielded && (!rules || rules.targetable(s, u))) sides[u.side].push(i);
    byId.set(u.id, u);
    if (rules) continue;
    if (u.kind === 1) spotters[u.side].push(u);
    if (u.kind === 11) screens[u.side].push(u);
    effects.set(u.id, groundEffect(ground, u));
  }
  if (factionCount === 2) {
    enemies[0] = sides[1];
    enemies[1] = sides[0];
  } else {
    for (let side = 0; side < factionCount; side++) {
      const targets = enemies[side];
      targets.length = 0;
      for (let other = 0; other < factionCount; other++) {
        if (other !== side) targets.push(...sides[other]);
      }
    }
  }
  return frame;
}

function supplied(frame, u) {
  return frame.sides[u.side].some((i) => {
    const base = frame.live[i];
    return base.kind === 6 && !base.building && base.link !== null && dist(u, base) <= 9;
  });
}

function inPack(frame, u) {
  return frame.sides[u.side].some((i) => {
    const other = frame.live[i];
    return other !== u && fighter(other) && dist(u, other) <= 5;
  });
}

// Only a second fighter beyond the target, across the firing axis, breaks its screen.
function outflanked(frame, attacker, target) {
  const dx = target.x - attacker.x,
    dz = target.z - attacker.z;
  return frame.enemies[target.side].some((i) => {
    const other = frame.live[i];
    return (
      fighter(other) &&
      (other.x - target.x) * dx + (other.z - target.z) * dz > 0 &&
      dist(target, other) <= 5
    );
  });
}

// Marks and screens are presence effects, not per-ship stacks. Resolve them
// against the same positions as target acquisition, including simultaneous kills.
function hit(frame, attacker, target, weight = 1) {
  let amount = stats(attacker).damage * weight;
  if (stats(target).air) {
    if (huntsAir(attacker)) amount *= 1.75;
    else if (attacker.kind === 10 || attacker.kind === 5) amount *= 1.25;
    if (frame.screens[target.side].some((u) => u !== target && dist(u, target) <= SCREEN_RADIUS))
      amount *= 0.75;
  } else if (target.kind === 8 && !target.convoy) {
    amount *= attacker.kind === 3 ? 1.25 : 0.85;
  } else if (!stats(target).speed && attacker.kind === 4) amount *= frame.skirmish ? siegeFactor : 1.35;
  if (frame.spotters[attacker.side].some((u) => dist(u, target) <= stats(u).spot)) amount *= 1.15;
  if (frame.effects.get(target.id) === 0) amount *= 1 - ARMOR;
  if (frame.skirmish) {
    // Count primary shots before resolving the volley. Splash and queued attacks
    // cannot trigger focus fire, and the first shooter gets the same bonus as the last.
    if (attacker.faction === 1 && fighter(attacker) && weight === 1 && frame.focusFire.get(target.id) >= 2)
      amount *= 1.1;
    if (target.faction === 2 && fighter(target) && outflanked(frame, attacker, target)) amount *= 1.12;
  }
  target.hp = Math.max(0, target.hp - Math.round(amount));
}

function volley(frame, shots, first) {
  const { byId, live, enemies } = frame;
  const end = shots.length;
  for (let i = first; i < end; i++) {
    const [id, target] = shots[i];
    const attacker = byId.get(id),
      victim = byId.get(target);
    hit(frame, attacker, victim);
    if (attacker.kind !== 7) continue;
    // Secondary impacts trigger the same alerts and visuals as direct hits.
    for (const j of enemies[attacker.side]) {
      const other = live[j];
      if (other === victim || stats(other).air || dist(victim, other) > 1.65) continue;
      shots.push([id, other.id]);
      hit(frame, attacker, other, 0.4);
    }
  }
}

function repair(engineer, frame) {
  if (engineer.order && engineer.order.type !== 'hold') {
    if (engineer.repairing) engineer.repairing = null;
    return;
  }
  if (engineer.cooldown > 1e-8) return;
  let recipient;
  for (const i of frame.sides[engineer.side]) {
    const u = frame.live[i];
    if (u === engineer || !stats(u).speed || u.building || u.hp <= 0 || u.hp >= u.max) continue;
    if (recipient && recipient.hp / recipient.max <= u.hp / u.max) continue;
    if (dist(engineer, u) <= REPAIR_RADIUS) recipient = u;
  }
  engineer.repairing = recipient?.id ?? null;
  if (!recipient) return;
  recipient.hp = Math.min(recipient.max, recipient.hp + stats(engineer).repair / 2);
  engineer.cooldown = 0.5;
}

function resolveFleet(s, frame, first) {
  const { live, byId } = frame;
  volley(frame, s.shots, first);
  // One pulse per simulation second. Resolve lethal volleys first.
  if (s.tick % (1 / DT) === 0) {
    for (const u of live) {
      if (u.hp <= 0) continue;
      let heal = frame.effects.get(u.id) === 1 ? REGEN : 0;
      if (frame.skirmish && u.faction === 1 && fighter(u) && u.hp < u.max && inPack(frame, u)) heal++;
      if (heal) u.hp = Math.min(u.max, u.hp + heal);
    }
  }
  for (const u of live) {
    // A flight wing is part of its carrier's supply and cannot outlive it.
    if (u.carrierId && !byId.get(u.carrierId)?.hp) u.hp = 0;
    if (u.kind === 0 && u.hp > 0) repair(u, frame);
  }
}

export function tacticsTick(s, rules) {
  if (!rules) flightTick(s);
  const frame = snapshot(s, rules);
  const { live, byId, goals, x, z } = frame;
  // Decide against one shared snapshot, including lethal exchanges on one tick.
  const first = s.shots.length;
  for (let i = 0; i < live.length; i++) {
    const goal = intent(live[i], i, frame, s.shots);
    goals.push(goal && !frame.pinned[i] ? goal : undefined);
  }
  if (rules) {
    const end = s.shots.length;
    for (let i = first; i < end; i++) {
      const [attacker, target] = s.shots[i];
      rules.volley(s, byId.get(attacker), byId.get(target));
    }
    // A weapon may displace its owner or victim. Start steering from that position.
    for (let i = 0; i < live.length; i++) {
      x[i] = live[i].x;
      z[i] = live[i].z;
    }
  } else resolveFleet(s, frame, first);
  // Steering is sequential. Publish each move before the next ship looks for traffic.
  for (let i = 0; i < live.length; i++) {
    const goal = goals[i],
      u = live[i];
    if (!goal || u.hp <= 0 || goal.hp === 0) continue;
    steer(u, i, goal, frame);
    x[i] = u.x;
    z[i] = u.z;
  }
  for (const u of live) {
    if (u.focus && !byId.get(u.focus)?.hp) {
      // Clearing a patrol must not cancel the original siege order.
      if (u.order?.type === 'attack' && u.order.target === u.focus) u.order = null;
      u.focus = null;
    }
  }
  separate(frame);
}
