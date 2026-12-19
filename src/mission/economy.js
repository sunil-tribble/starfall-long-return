import { DT, SIZE, STATS, dist, find, note, spawn } from './state.js';
import { isControllable as owned, markers } from './objectives.js';
import { NODE_RADIUS, placement, structure } from './placement.js';

export { placement };

const price = (minerals, gas, seconds, tier = 1) => ({ minerals, gas, seconds, tier });

export const COST = [
  price(70, 0, 12), // Forager
  price(75, 0, 9), // Strider
  price(125, 40, 16, 2), // Raider
  price(130, 35, 18), // Kestrel
  price(165, 80, 22, 2), // Oracle
  price(65, 0, 10), // Guard
  price(260, 45, 34), // Citadel outpost
  price(45, 0, 7), // Runner
  price(215, 95, 26, 3), // Bastion
  price(330, 185, 42, 3), // Auriga
  price(155, 35, 22), // Spire
];
const originalResearch = [null, null, price(270, 110, 38, 2), price(440, 220, 60, 3)];
export const RESEARCH = [null, null, originalResearch[2], price(320, 160, 48, 3)];
export const MAX_QUEUE = 5;
const MAX_WORKERS = 18;
const LOAD = { minerals: 6, gas: 4 };
const EXTRACT = 4.5;

export const online = (u) => owned(u) && u.kind === 6 && !u.building;
const nodeFor = (s, id) => s.nodes.find((n) => n.id === id);

export function supply(s) {
  let used = 0,
    cap = 0;
  for (const u of s.units) {
    if (!owned(u)) continue;
    used += STATS[u.kind].supply;
    if (!online(u)) continue;
    cap += u.core ? 36 : 20;
    for (const job of u.queue) if (job.kind >= 0) used += STATS[job.kind].supply;
  }
  return { used, cap };
}

// A parked engineer has no movement order while a pickup or repair progresses.
// Loaded drivers keep their assignment by id even when they leave the ring.
export function workerOnMission(u, targets) {
  const destination = u.order?.type === 'move' ? u.order : u;
  const working = u.order?.type === 'gather' || u.order?.type === 'build';
  return targets.some((m) => {
    if (m.done) return false;
    if (m.id != null) return m.id === u.id;
    return m.worker && !working && dist(m, destination) <= m.radius;
  });
}

export function workerStatus(s, targets = markers(s)) {
  const counts = { total: 0, queued: 0, idle: 0, cap: MAX_WORKERS, minerals: 0, gas: 0, building: 0 };
  for (const u of s.units) {
    if (!owned(u)) continue;
    if (online(u)) for (const job of u.queue) if (job.kind === 0) counts.queued++;
    if (u.kind !== 0) continue;
    counts.total++;
    if (!u.order) {
      if (!workerOnMission(u, targets)) counts.idle++;
    } else if (u.order.type === 'build') counts.building++;
    else if (u.order.type === 'gather') counts[nodeFor(s, u.order.target).type]++;
  }
  return counts;
}

function assign(worker, node) {
  worker.order =
    node && node.remaining > 0
      ? { type: 'gather', target: node.id, phase: 'travel', x: node.x, z: node.z }
      : null;
}

export function initEconomy(s) {
  s.minerals = 300;
  s.gas = 80;
  s.delivered = { minerals: 0, gas: 0 };
  s.tier = s.mission >= 5 ? 2 : 1;
  // Longer operations give a second squad time to secure the outer mines
  // before automatic harvesting sends the coastal crews down exposed roads.
  const [ore, vent] = s.mission >= 7 ? [1400, 980] : [1000, 700];
  s.nodes = [
    [5.5, 51.5, 'minerals', ore],
    [7.5, 58, 'minerals', ore],
    [13.5, 58.5, 'gas', vent],
    [13, 38, 'minerals', 2000],
    [16.5, 35.5, 'gas', 1100],
    [26, 51, 'minerals', 2000],
    [29, 47.5, 'gas', 1100],
    [25, 30, 'minerals', 2500],
    [33, 39, 'gas', 1400],
  ].map(([x, z, type, max], i) => ({ id: -1 - i, x, z, type, max, remaining: max }));
  let i = 0;
  for (const u of s.units) if (owned(u) && u.kind === 0) assign(u, s.nodes[Math.floor(i++ / 2)]);
}

function pay(s, cost) {
  if (cost.minerals > s.minerals) return 'Need ' + (cost.minerals - s.minerals) + ' more minerals.';
  if (cost.gas > s.gas) return 'Need ' + (cost.gas - s.gas) + ' more gas.';
  s.minerals -= cost.minerals;
  s.gas -= cost.gas;
  return null;
}

function build(s, workers, cmd) {
  let site;
  if (cmd.target != null) {
    site = find(s, cmd.target);
    if (!owned(site) || !site.building) return 'Choose an unfinished Aureon structure.';
    if (builderFor(s, site)) return 'Construction is already staffed.';
  } else {
    const error = placement(s, cmd.kind, cmd.x, cmd.z);
    if (error) return error;
  }
  const worker = workers
    .filter((u) => u.order?.type !== 'build')
    .sort((a, b) => dist(a, site ?? cmd) - dist(b, site ?? cmd))[0];
  if (!worker) return 'Foragers busy. Stop one or select another.';
  if (!site) {
    const cost = COST[cmd.kind];
    const error = pay(s, cost);
    if (error) return error;
    site = spawn(s, cmd.kind, 0, cmd.x, cmd.z);
    site.hp = Math.ceil(site.max / 5);
    site.building = { seconds: cost.seconds, remaining: cost.seconds };
  }
  site.building.builder = worker.id;
  const previous = worker.order?.type === 'gather' ? worker.order.target : null;
  worker.order = { type: 'build', target: site.id, phase: 'travel', x: site.x, z: site.z, previous };
  return null;
}

function reassign(s, workers, resource) {
  if (resource !== 'minerals' && resource !== 'gas') return 'Choose minerals or gas.';
  const worker =
    workers.find((u) => !u.order) ??
    workers.find((u) => u.order.type === 'gather' && nodeFor(s, u.order.target).type !== resource);
  if (!worker)
    return resource === 'gas'
      ? 'Select an idle Forager or one gathering minerals.'
      : 'Select an idle Forager or one gathering gas.';
  const node = reserve(s, worker, resource);
  // Automatic harvesting can change resources after depletion. A direct order cannot.
  if (node?.type !== resource) return 'No ' + resource + ' left on this map.';
  assign(worker, node);
  return null;
}

// Active taps take the remainder of a shortfall from incoming cargo or
// refunded production, so moving gas into a queue cannot hide it for a tick.
export function siphon(s, amount) {
  const taken = Math.min(amount, s.gas);
  s.gas -= taken;
  s.gasDue = amount - taken;
}
function credit(s, type, amount) {
  s[type] += amount;
  if (type === 'gas' && s.gasDue) siphon(s, s.gasDue);
}

export function economyOrder(s, ids, cmd) {
  const selected = ids.map((id) => find(s, id)).filter(owned);
  if (cmd.type === 'gather' || cmd.type === 'build' || cmd.type === 'reassign') {
    let workers = selected.filter((u) => u.kind === 0);
    if (!workers.length) return 'Select a Forager first.';
    // Keep couriers and field crews out of group mining or construction
    // orders. An explicit single selection can still redirect one.
    if (workers.length > 1) {
      const targets = markers(s);
      workers = workers.filter((u) => !workerOnMission(u, targets));
      if (!workers.length) return 'Foragers on assignment. Select one directly to redirect it.';
    }
    if (cmd.type === 'build') return build(s, workers, cmd);
    if (cmd.type === 'reassign') return reassign(s, workers, cmd.resource);
    const node = nodeFor(s, cmd.target);
    if (!node?.remaining) return 'Choose a deposit with resources left.';
    for (const worker of workers) assign(worker, node);
    return null;
  }
  const bases = selected.filter(online);
  if (!bases.length) return 'Select an operational Citadel.';
  if (cmd.type === 'cancel') {
    // Several Citadels can accept orders during the same tactical pause.
    const latest = (u) => u.queue.at(-1)?.ticket ?? 0;
    const job = bases.sort((a, b) => latest(b) - latest(a))[0].queue.pop();
    if (!job) return 'Production queue empty.';
    // The six-chapter release saved only the job type. Later checkpoints
    // remember the actual purchase price so a rebalance cannot change the refund.
    const cost = job.paid ?? (job.kind === -1 ? originalResearch[job.tier] : COST[job.kind]);
    s.minerals += cost.minerals;
    credit(s, 'gas', cost.gas);
    return null;
  }
  const base = bases.sort((a, b) => a.queue.length - b.queue.length)[0];
  if (base.queue.length >= MAX_QUEUE) return 'Production queue full.';
  let cost, kind;
  if (cmd.type === 'research') {
    kind = -1;
    cost = RESEARCH[s.tier + 1];
    if (!cost) return 'All tiers researched.';
    if (s.units.some((u) => online(u) && u.queue.some((job) => job.kind === -1)))
      return 'Research already queued.';
  } else if (cmd.type === 'train') {
    kind = cmd.kind;
    cost = COST[kind];
    if (!Number.isInteger(kind) || !cost || structure(kind)) return 'Choose a mobile unit.';
    if (cost.tier > s.tier) return 'Research tier ' + cost.tier + ' first.';
    if (kind === 0) {
      const w = workerStatus(s);
      if (w.total + w.queued >= w.cap) return 'Forager limit reached.';
    }
    const { used, cap } = supply(s);
    if (used + STATS[kind].supply > cap) return 'Supply full. Build an outpost for +20.';
  } else return 'Unknown production order.';
  const error = pay(s, cost);
  if (error) return error;
  s.ticket = (s.ticket ?? 0) + 1;
  base.queue.push({
    ticket: s.ticket,
    paid: { minerals: cost.minerals, gas: cost.gas },
    kind,
    tier: cost.tier,
    remaining: cost.seconds,
    seconds: cost.seconds,
  });
  return null;
}

function nearest(origin, options, accept) {
  let best,
    distance = Infinity;
  for (const candidate of options) {
    if (!accept(candidate)) continue;
    const d = dist(candidate, origin);
    if (d < distance) {
      distance = d;
      best = candidate;
    }
  }
  return best;
}

function reserve(s, origin, type = 'minerals') {
  // A Forager travels from its current position once, then makes repeated
  // round trips. Prefer operating depots and spread traffic at the rim.
  let best,
    score = Infinity;
  for (const node of s.nodes) {
    if (!node.remaining || node.type !== type) continue;
    const depot = nearest(node, s.units, online);
    if (!depot) continue;
    let waiting = 0;
    for (const u of s.units) if (owned(u) && u.order?.target === node.id) waiting++;
    const cost = dist(origin, node) * 0.35 + dist(node, depot) + waiting * 1.8;
    if (cost < score) {
      score = cost;
      best = node;
    }
  }
  return best ?? nearest(origin, s.nodes, (n) => n.remaining);
}

function inReach(worker, structure) {
  return dist(worker, structure) <= STATS[0].radius + STATS[structure.kind].radius + 0.45;
}

// Cargo stays with the unit across all orders. A player can still drive the
// last load home manually when there's no live node left to click.
function deliver(s, worker) {
  const base = nearest(worker, s.units, online);
  if (base && inReach(worker, base)) {
    const { type, amount } = worker.cargo;
    credit(s, type, amount);
    // Earlier checkpoints start measuring deliveries when first resumed.
    s.delivered ??= { minerals: 0, gas: 0 };
    s.delivered[type] += amount;
    worker.cargo = null;
  } else if (worker.order?.type === 'gather') {
    worker.order.phase = 'return';
    worker.order.x = base?.x ?? worker.x;
    worker.order.z = base?.z ?? worker.z;
  }
}

function harvest(s, worker) {
  const order = worker.order;
  const node = nodeFor(s, order.target);
  if (!node.remaining) {
    assign(worker, reserve(s, worker, node.type));
    return;
  }
  // Tactics approaches the center and stops at the rim once extraction starts.
  order.x = node.x;
  order.z = node.z;
  if (dist(worker, node) > NODE_RADIUS + 0.42) {
    order.phase = 'travel';
    return;
  }
  order.phase = 'extract';
  order.progress = (order.progress ?? 0) + DT;
  if (order.progress + 1e-8 < EXTRACT) return;
  order.progress = 0;
  const amount = Math.min(node.remaining, LOAD[node.type]);
  worker.cargo = { type: node.type, amount };
  node.remaining -= amount;
  deliver(s, worker);
  const label = node.type === 'gas' ? 'Gas vent' : 'Mineral field';
  if (!node.remaining) note(s, label + ' depleted.');
  else if (node.remaining <= node.max / 5 && node.remaining + amount > node.max / 5)
    note(s, label + ' at 20%. Expand to shorten the haul.');
}

function builderFor(s, site) {
  const worker = find(s, site.building.builder);
  if (worker?.order?.type === 'build' && worker.order.target === site.id) return worker;
}

function resumeHarvest(s, worker, outpost) {
  // A new drop-off shortens the route. Preserve the chosen resource when
  // relocating and return to the original deposit after other build jobs.
  const previous = nodeFor(s, worker.order.previous);
  const node = !outpost && previous?.remaining ? previous : reserve(s, outpost ?? worker, previous?.type);
  assign(worker, node);
}

function construct(s, site) {
  const work = site.building;
  const worker = builderFor(s, site);
  if (!worker) {
    if (work.builder != null) note(s, 'Construction paused. Send a Forager to resume.');
    work.builder = null;
    return;
  }
  if (!inReach(worker, site)) {
    worker.order.phase = 'travel';
    return;
  }
  worker.order.phase = 'build';
  // Grant only the new hull section. Damage inflicted during construction persists.
  const hull = site.max - Math.ceil(site.max / 5);
  const before = Math.round((hull * work.remaining) / work.seconds);
  work.remaining -= DT;
  site.hp += before - Math.round((hull * work.remaining) / work.seconds);
  if (work.remaining > 1e-8) return;
  site.building = null;
  resumeHarvest(s, worker, site.kind === 6 ? site : null);
  note(s, site.kind === 6 ? 'Outpost online. +20 supply.' : 'Spire online.');
}

// Both new trainees and crews joining from earlier chapters keep the
// opening two-to-one split without stealing any manual orders.
export function assignForager(s, worker, origin = worker) {
  const { minerals, gas } = workerStatus(s);
  assign(worker, reserve(s, origin, minerals >= 2 * (gas + 1) ? 'gas' : 'minerals'));
}

function launch(s, base, kind) {
  const radius = STATS[kind].radius;
  const reach = STATS[6].radius + radius + 0.35;
  // Try the front apron first, then look around the perimeter for a clear exit.
  let x, z;
  for (let i = 0; i < 16; i++) {
    const angle = ((i - 2) * Math.PI) / 8;
    const px = base.x + reach * Math.cos(angle);
    const pz = base.z + reach * Math.sin(angle);
    if (Math.min(px, pz, SIZE - px, SIZE - pz) < radius) continue;
    x = px;
    z = pz;
    if (s.units.every((u) => dist({ x, z }, u) > radius + STATS[u.kind].radius)) break;
  }
  const unit = spawn(s, kind, 0, x, z, base.id);
  if (kind === 0) assignForager(s, unit, base);
  note(s, STATS[kind].name + ' ready.');
}

function produce(s, base) {
  const job = base.queue[0];
  if (!job) return;
  job.remaining -= DT;
  if (job.remaining > 1e-8) return;
  base.queue.shift();
  if (job.kind === -1) {
    s.tier = job.tier;
    note(
      s,
      s.tier === 2
        ? 'Tier 2 online. Raider and Oracle unlocked.'
        : 'Tier 3 online. Bastion and Auriga unlocked.',
    );
  } else launch(s, base, job.kind);
}

export function economyTick(s) {
  // New spawns start work on the next step, irrespective of producer order.
  const count = s.units.length;
  for (let i = 0; i < count; i++) {
    const u = s.units[i];
    if (!owned(u)) continue;
    if (u.building) construct(s, u);
    else if (u.kind === 6) produce(s, u);
    else if (u.kind === 0) {
      if (u.cargo) deliver(s, u);
      if (u.order?.type === 'gather' && !u.cargo) harvest(s, u);
      else if (u.order?.type === 'build' && !find(s, u.order.target)) resumeHarvest(s, u);
    }
  }
}
