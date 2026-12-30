import { territoryLayout } from './territory.js';
import { captureRadius, connect, createBattle, fight } from './confluence.js';
import { DT, STATS, dist, find, spawn, stats } from './state.js';
import { MAX_QUEUE, startConstruction, advanceConstruction, launchUnit } from './economy.js';
import { COST, RESEARCH, citadelRate, relayRate, fieldRate } from './skirmish-prices.js';
import { placement, structure } from './placement.js';
import { flightOrder } from './flight.js';
import { fighter, siegeRangeBonus, tacticsOrder } from './tactics.js';
import { direct, pressure } from './frontier.js';

export const objective = 1000,
  holdTime = 20;
export const operational = (u) => u.hp > 0 && !u.building && u.link !== null;
export { fighter };
export const anchorRange = (a) => (a.core ? 8.6 : 5.6);
const within = (p, a) => dist(p, a) <= anchorRange(a);
const control = (s, side) => s.relays.filter((r) => r.side === side && r.link !== null);
const relayPoints = (held) => held.length + Number(held.some((r) => r.id === -1));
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
    queued = 0,
    cap = 0,
    posts = 0,
    fields = 0;
  for (const u of s.units) {
    if (u.side !== side || u.hp <= 0) continue;
    if (!u.carrierId) used += STATS[u.kind].supply;
    if (u.passengers) for (const passenger of u.passengers) used += STATS[passenger.kind].supply;
    if (u.kind !== 6) continue;
    for (const job of u.queue) if (job.kind >= 0) queued += STATS[job.kind].supply;
    if (!operational(u)) continue;
    cap += u.core ? 36 : 20;
    if (!u.core) {
      posts++;
      if (held.some((r) => r.id === u.anchor)) fields++;
    }
  }
  const points = relayPoints(held);
  // A safe home queue adds capacity. A field outpost also extracts
  // resources from its relay, so a cut suspends both benefits at once.
  const ore = citadelRate.ore + points * relayRate.ore + fields * fieldRate.ore;
  const gas = citadelRate.gas + points * relayRate.gas + fields * fieldRate.gas;
  return { used: used + queued, queued, cap, posts, fields, linked: held.length, points, ore, gas };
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
  const foundation = startConstruction(s, worker, cmd.kind, cmd.x, cmd.z);
  foundation.link = foundation.anchor = plan.anchor.id;
  foundation.building.remaining = foundation.building.seconds = cost.seconds;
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
    // A group order can spread across several bases, even while paused.
    const latest = (u) => u.queue.at(-1)?.ticket ?? 0;
    const job = bases.filter((u) => u.queue.length).sort((u, v) => latest(v) - latest(u))[0]?.queue.pop();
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
  a.ticket = (a.ticket ?? 0) + 1;
  base.queue.push({ ...cost, kind, remaining: cost.seconds, ticket: a.ticket });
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
  if (s.tick % (1 / DT) === 0) {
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
      // Face the center from each army's perspective. Alternate exits when
      // the Spire blocks the apron so reserves can fill both flanks.
      const crown = s.relays[0];
      const heading = Math.atan2(crown.z - a.core.z, crown.x - a.core.x);
      const unit = launchUnit(s, u, job.kind, heading, a.produced % 2 ? -1 : 1);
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

// Both commanders place legal foundations and pay for each order through
// the same commands as the player. Prefer protected approaches over Crown.
function fortify(s, a, units, rates, danger) {
  const workers = units.filter((u) => u.kind === 0 && u.order?.type !== 'build').map((u) => u.id);
  if (!workers.length) return;
  const idle = units.find((u) => u.building && !u.building.builder && u.link !== null);
  if (idle) return command(s, a.side, workers, { type: 'build', target: idle.id });
  if (s.tick < a.nextBuild) return;
  const tight = rates.cap - rates.used < 6;
  const growing = units.some((u) => u.kind === 6 && u.building && u.link !== null);
  const expand = !growing && (!rates.posts || tight || rates.ore > 22 * rates.posts);
  const kind = danger || !expand ? 10 : 6;
  const cost = COST[kind];
  // Keep enough to replace a casualty before investing in another turret.
  if (a.minerals < cost.minerals + COST[5].minerals || a.gas < cost.gas) return;
  const exposed = (point) => pressure(s, point, 6).some((n, side) => side !== a.side && n > 0);
  const sites = control(s, a.side).sort((u, v) => dist(u, a.core) - dist(v, a.core));
  if (danger) sites.splice(0, sites.length, a.core);
  else if (tight) sites.push(a.core);
  for (const anchor of sites) {
    const posts = units.filter((u) => u.anchor === anchor.id && u.kind === kind);
    if (posts.length >= (anchor.core && kind === 10 ? 2 : 1)) continue;
    if (!anchor.core) {
      const power = pressure(s, anchor, 6);
      if (power.some((n, side) => side !== a.side && n > power[a.side])) continue;
    }
    // Place the factory off the road to an open neighbor. Crown comes
    // first in relay order. Check the site too, as a nearby flank can rake it.
    const forward =
      kind === 6 && !anchor.core &&
      s.relays.find((r) => r.side !== a.side && dist(anchor, r) <= 9 && !exposed(r));
    // Keep the queue under the Spire's guns even if it faces away from home.
    const factory = kind === 10 && units.find((u) => u.kind === 6 && u.anchor === anchor.id);
    const toward = anchor.core ? s.relays[0] : forward || factory || a.core;
    const offset = kind === 10 ? 1.1 : forward ? 0.9 : 0;
    const heading = Math.atan2(toward.z - anchor.z, toward.x - anchor.x) + offset;
    const radius = anchor.core ? 5.2 : kind === 10 ? 2.9 : 4.25;
    for (let i = 0; i < 14; i++) {
      const angle = heading + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 0.45;
      const spot = { x: anchor.x + radius * Math.cos(angle), z: anchor.z + radius * Math.sin(angle) };
      if (sitePlan(s, a.side, kind, spot).anchor !== anchor || (forward && exposed(spot))) continue;
      if (!command(s, a.side, workers, { type: 'build', kind, ...spot })) {
        a.nextBuild = s.tick + (s.difficulty === 'cadet' ? 30 : 15) / DT;
        return;
      }
    }
  }
}

// Count units on the field and in active queues. Losing a spotter or seeing
// new aircraft changes the orders immediately, even mid-production cycle.
function recruit(tier, count, enemy, danger) {
  const infantry = count[1] + count[5];
  const ground = infantry + count[3] + count[4] + count[8];
  if (infantry < 3 || (danger && ground < 5)) return 5;
  if (!count[1]) return 1;
  if (tier >= 2 && enemy.air > 2 * (count[2] + count[11])) return count[2] > count[11] ? 11 : 2;
  if (count[3] + count[8] < Math.max(1, infantry / 3)) return tier === 3 && !count[8] ? 8 : 3;
  if (tier >= 2 && ground >= 5) {
    if (!count[7] && enemy.infantry >= 6) return 7;
    if (count[4] * 6 < ground) return 4;
    if (tier === 3 && (count[9] + count[13]) * 10 < ground) return count[9] > count[13] ? 13 : 9;
    if (enemy.infantry > 8 * count[7] && count[7] * 5 < ground) return 7;
  }
  return 5;
}

const lightInfantry = (u) => u.kind === 1 || u.kind === 5;

// A battery can shell the Citadel from outside the perimeter. Production
// and defense share a single assessment of its maximum reach.
function assess(s, a) {
  const enemy = { air: 0, infantry: 0, raiders: [] };
  for (const u of s.units) {
    if (u.side === a.side || !fighter(u)) continue;
    if (STATS[u.kind].air) enemy.air++;
    if (lightInfantry(u)) enemy.infantry++;
    const radius = u.kind === 4 ? stats(u).range + siegeRangeBonus : 8;
    if (dist(u, a.core) <= radius) enemy.raiders.push(u);
  }
  return enemy;
}

// Cautious commanders recruit a larger reserve before diverting a queue
// to research. Difficulty never changes prices, income or build times.
const beforeResearch = { cadet: [12, 24], standard: [7, 15], veteran: [2, 6] };
function manage(s, a, units, enemy) {
  const danger = enemy.raiders.length > 0;
  const rates = resources(s, a.side);
  const bases = units.filter((u) => u.kind === 6 && operational(u));
  const count = COST.map(() => 0);
  for (const u of units) count[u.kind]++;
  for (const base of bases) for (const job of base.queue) if (job.kind >= 0) count[job.kind]++;
  const troops = units.filter(fighter);
  if (!count[0] && !danger) command(s, a.side, [a.core.id], { type: 'train', kind: 0 });
  const tech = RESEARCH[a.tier + 1];
  const needAirCover = s.difficulty === 'veteran' && a.tier === 1 && enemy.air;
  const develop =
    tech && !danger && troops.length >= (a.tier === 1 ? 6 : 9) &&
    (needAirCover || a.produced >= beforeResearch[s.difficulty][a.tier - 1]) &&
    !units.some((u) => u.queue.some((j) => j.kind === -1));
  // Reserve the next tier when the line can hold. Use the Citadel so a
  // relay cut never strands a global upgrade. A siege releases the reserve.
  if (develop && a.gas >= tech.gas) {
    if (a.minerals < tech.minerals) return;
    command(s, a.side, [a.core.id], { type: 'research' });
  }
  if (danger || troops.length >= 6 || rates.used >= rates.cap)
    fortify(s, a, units, rates, danger);
  let free = rates.cap - rates.used;
  for (const base of bases) {
    if (base.queue.length || !free) continue;
    let kind = recruit(a.tier, count, enemy, danger);
    if (STATS[kind].supply > free || (develop && a.gas < tech.gas) || COST[kind].gas > a.gas) kind = 5;
    if (a.minerals < COST[kind].minerals && (danger || troops.length < 5)) kind = 5;
    if (command(s, a.side, [base.id], { type: 'train', kind })) break;
    count[kind]++;
    free -= STATS[kind].supply;
  }
}

function maneuver(s, a, units, raiders) {
  const troops = units.filter(fighter);
  const [main = {}, flank = {}] = a.groups;
  a.groups = [];
  if (!troops.length) return;

  // Estimate travel from the main column. If only the detached scouts
  // survive, they become the column at this review.
  const line = troops.filter((u) => !flank.ids?.includes(u.id));
  const column = line.length ? line : troops;
  const center = {
    x: column.reduce((sum, u) => sum + u.x, 0) / column.length,
    z: column.reduce((sum, u) => sum + u.z, 0) / column.length,
  };
  const rivals = s.armies.filter((b) => b.side !== a.side && !b.defeated);
  const enemy = (power) => rivals.reduce((sum, b) => sum + power[b.side], 0);
  // Crown earns double income, but holding it counts as one sector
  // toward Conquest. Weigh each link by what it adds to the objective.
  const race = s.mode === 'race';
  const progress = (held) => (race ? relayPoints(held) : held.length);
  const linked = s.armies.map((b) => control(s, b.side));
  const controlValue = linked.map(progress);
  // A working outpost adds one relay's worth of ore plus a queue.
  // Check the projected links so a single cut can disable several posts.
  const posts = s.units.filter((u) => u.kind === 6 && u.anchor < 0 && !u.building);
  function networkValue(held, side) {
    const active = posts.filter((u) => u.side === side && held.some((r) => r.id === u.anchor));
    return progress(held) + active.length;
  }
  const economy = linked.map(networkValue);
  // Score matters only in a race. Otherwise judge the current network,
  // so an army that lost the lead can recover without drawing both rivals.
  const projected = s.armies.map((b) => (race ? b.score : 0) + holdTime * controlValue[b.side]);
  const lead = Math.max(...rivals.map((b) => projected[b.side]));
  // The highest projected score can belong to the second army to finish.
  // Compare the actual countdown and whole income pulses left to each rival.
  const deadline = s.armies.map((b) =>
    Math.min(
      b.heldTicks ? holdTime - b.heldTicks * DT : Infinity,
      race && controlValue[b.side] ? Math.ceil((objective - b.score) / controlValue[b.side]) : Infinity,
    ),
  );
  const soonest = Math.min(...rivals.map((b) => deadline[b.side]));
  const urgent = soonest <= holdTime;
  const growing =
    s.difficulty === 'veteran' && units.find((u) => u.kind === 6 && u.building && u.link !== null);
  const options = s.relays.map((r) => {
    const own = r.side === a.side;
    const leader = urgent ? deadline[r.side] === soonest : projected[r.side] === lead;
    // Removing one tree edge needn't isolate a sector. Try the capture
    // against a private copy so alternate routes and reconnections count.
    const relays = s.relays.map((n) => ({ ...n, side: n === r ? (own ? -1 : a.side) : n.side }));
    const preview = { relays, armies: s.armies };
    connect(preview);
    const gain = networkValue(control(preview, a.side), a.side) - economy[a.side];
    const cut =
      own || r.side < 0 ? 0 : economy[r.side] - networkValue(control(preview, r.side), r.side);
    const resistance = enemy(pressure(s, r, 6));
    let value;
    if (own) {
      const ring = enemy(pressure(s, r, captureRadius, true));
      const protect = r.id === growing?.anchor;
      const threatened = ring || resistance > 1 || protect;
      value = threatened ? 7 + Math.min(10, -gain * 3) + (ring ? 6 : 0) + (protect ? 16 : 0) : 0;
      // A distant final capture must beat idling at a safe junction.
      if (!threatened && !a.heldTicks) value = -Infinity;
    } else if (urgent && leader && cut) {
      value = 30 + Math.min(2, cut) * 3;
    } else {
      value = gain * 8 + cut * (leader ? 5 : 3) + (r.claim === a.side ? 6 : 0);
    }
    value -= Math.max(0, resistance - troops.length * 0.6) * 2 + resistance * 0.3;
    const action = own ? 'defend' : cut ? 'interdict' : 'expand';
    const priority = value + (main.target === r.id && !own ? 3 : 0) - dist(center, r) * 0.8;
    return { r, action, priority, resistance, value };
  });
  options.sort((x, y) => y.priority - x.priority);
  let { r: target, action, resistance } = options[0];
  let rush = false;
  if (troops.length <= 3) a.regrouping = true;
  if (troops.length >= 6 || urgent) a.regrouping = false;
  const threat = raiders.find((u) => u.kind === 4) ?? raiders[0];
  const infantry = troops.filter(lightInfantry);
  // Keep the offensive moving through a lone scout's diversion.
  const screen =
    !urgent && raiders.length === 1 && lightInfantry(threat) && infantry.length >= 2 && troops.length >= 8;
  if (urgent) {
    rush = dist(center, target) > captureRadius;
  } else if ((threat && !screen) || a.regrouping) {
    target = threat ?? { id: a.core.id, x: a.core.x * 0.85 + 32 * 0.15, z: a.core.z * 0.85 + 32 * 0.15 };
    action = 'defend';
    rush = !threat && dist(center, target) > 4;
  } else if (controlValue[a.side] >= 5 && troops.length >= (main.action === 'siege' ? 8 : 12) && !a.heldTicks) {
    // Commit from a linked foothold. Let the assault take losses before
    // breaking off, or the first casualty will pull everyone back.
    const victim = rivals
      .filter((b) => main.target === b.core.id || linked[a.side].some((n) => dist(n, b.core) <= 14))
      .sort((b, c) => dist(center, b.core) - dist(center, c.core))[0];
    if (victim) {
      target = victim.core;
      resistance = enemy(pressure(s, target, 6));
      action = 'siege';
    }
  }

  // Two free infantry can overrun a light picket. Keep engaged troops
  // fighting and leave enough strength to hold the main objective.
  const available = screen ? infantry : infantry.filter((u) => !u.focus);
  let raid;
  if (screen) raid = { action: 'defend', r: threat };
  else if (
    !threat && available.length >= 2 &&
    troops.length >= (s.difficulty === 'cadet' ? 12 : 8) && resistance < troops.length - 2
  ) {
    // Start for an open neighbor while the first relay is being secured.
    // Keep the column together if research blocks training replacements.
    const opening =
      !race && action === 'expand' && target.side === -1 && !controlValue[a.side] &&
      !a.core.queue.some((job) => job.kind === -1);
    raid = options.find((o) =>
      o.r !== target && o.action !== 'defend' && o.resistance <= 1 &&
      (o.value > 0 || (opening && o.r.side === -1 && !o.resistance && dist(target, o.r) <= 9)),
    );
  }
  const scouts = raid ? available.sort((u, v) => dist(u, raid.r) - dist(v, raid.r)).slice(0, 2) : [];
  dispatch(s, a, main, troops.filter((u) => !scouts.includes(u)), action, target, rush);
  if (raid) {
    const bypass = raid.resistance === 0 && dist(scouts[0], raid.r) > captureRadius;
    dispatch(s, a, flank, scouts, raid.action, raid.r, bypass);
  }
}

function dispatch(s, a, group, troops, action, target, rush) {
  const review = group.review;
  direct(s, group, troops, action, target, rush);
  // A standing order still needs to reach new recruits. Leave the
  // original formation, focus and detours intact until its next review.
  if (group.review === review) {
    const assigned = new Set(group.ids);
    direct(s, {}, troops.filter((u) => !assigned.has(u.id)), action, target, rush);
  }
  group.ids = troops.map((u) => u.id);
  a.groups.push(group);
}

const intervals = { cadet: [48, 7], standard: [2, 3], veteran: [1, 1.5] };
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
    const enemy = assess(s, a);
    manage(s, a, units, enemy);
    maneuver(s, a, units, enemy.raiders);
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
