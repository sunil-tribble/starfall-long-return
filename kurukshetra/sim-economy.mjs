import { DT, SIZE, HOME, ENEMY, dist, find } from './src/mission/state.mjs';
import { MAX_QUEUE, advanceConstruction, staff, builderFor, launchPoint } from './src/mission/economy.mjs';
import { NODE_RADIUS } from './src/mission/placement.mjs';
import { catalog, rules } from './data.mjs';
import { canMove, visible } from './skills.mjs';

const { economy, heroes, combat } = rules;
const { buildings, mining, starting_state_per_player: start } = economy;
const { nearby_cycle_s: cycle, max_workers_per_seam: limit } = mining;
const [first, second] = heroes.slots;
export const symbol = (side) => 'PK'[side];
export const codeFor = (side, n) => symbol(side) + String(n).padStart(2, '0');
const choices = (slot, side) => slot.choices_by_side[symbol(side)];
const secondHero = (side) => choices(second, side)[0];
const valid = (code, side) => catalog[code]?.trainable && code[0] === symbol(side);
const point = (local, x, z) => local ? { x, z } : { x: SIZE - x, z: SIZE - z };
const nearest = (u) => (a, b) => dist(a, u) - dist(b, u) || a.id - b.id;

// Numeric tactical kinds index one shared collision matrix. The archive IDs
// remain canonical for saves, production, artwork and all player commands.
export const profiles = [];
const roster = [0, 1].map((side) => {
  const map = {};
  for (const code of [...Object.keys(buildings), ...Object.keys(catalog).filter((id) => valid(id, side))]) {
    const site = buildings[code];
    const b = site ?? catalog[code].base;
    const radius = site ? (site.provided_at_start ? 1.55 : site.supply_added ? 0.82 : 1.15)
      : b.supply >= 4 && b.tag !== 'X' ? 0.54 : b.tag === 'L' ? 0.3 : 0.4;
    const profile = {
      kind: profiles.length, code, name: b.name ?? code, side, radius, hp: b.hp, armor: b.armor,
      speed: b.speed ?? 0, air: !!b.air, structure: !!site, supply: b.supply ?? 0,
      hero: b.tag === 'X', worker: economy.construction.builder_ids.includes(code),
      layer: site ? 'building' : b.air ? 'air' : 'ground',
      targets: combat.weapon_targets[b.target ?? '-'],
      damage: b.dmg ?? 0, period: b.cd ?? 0, min: b.min ?? 0, range: b.reach ?? 0,
      rank: b.min || !b.dmg ? 2 : b.reach <= 3 ? 0 : 1,
    };
    map[code] = profile;
    profiles.push(profile);
  }
  return map;
});

export function emit(s, type, { id, side, code, x, z }, extra) {
  s.events.push({ type, id, side, code, x, z, ...extra });
}

export function spawn(s, code, side, x, z) {
  const profile = roster[side][code];
  if (!profile) throw new RangeError('Unknown unit or structure for this side: ' + code);
  const { kind, hp, armor, air, radius, worker, structure, hero } = profile;
  const u = {
    id: s.nextId++, kind, code, profile, side, x, z, hp, max: hp, armor, air, radius, worker, structure,
    hero, building: null, queue: [], cargo: 0, cooldown: 0, order: null, focus: null,
  };
  if (hero) {
    const a = s.armies[side];
    if (choices(first, side).includes(code)) a.hero ??= code;
    delete a.returns[code];
  }
  s.units.push(u);
  emit(s, 'spawn', u);
  return u;
}

export function supply(s, side = s.player) {
  let used = 0, cap = 0;
  for (const u of s.units) {
    if (u.side !== side || u.hp <= 0) continue;
    used += u.profile.supply;
    for (const job of u.queue) used += job.supply;
    if (!u.structure || u.building) continue;
    cap += buildings[u.code].provided_at_start ? start.supply_capacity : buildings[u.code].supply_added ?? 0;
  }
  return { used, cap: Math.min(cap, economy.supply.hard_cap) };
}

export function quote(s, code, side = s.player) {
  const a = s.armies[side];
  const site = buildings[code];
  const research = code === 'research';
  const tech = research && economy.tech.steps.find((step) => step.from === a.tier);
  const b = valid(code, side) && catalog[code].base;
  const returning = a.returns[code] != null;
  const q = {
    cost: returning ? heroes.return.rebuild_cost_ore : tech?.cost_ore ?? site?.cost_ore ?? b?.cost ?? 0,
    time: returning ? heroes.return.rebuild_time_s : tech?.time_s ?? site?.build_s ?? b?.time ?? 0,
    tier: tech?.to ?? site?.min_tier ?? b?.tier ?? 1,
    supply: b?.supply ?? 0, error: null,
  };
  const own = (u) => u.hp > 0 && u.side === side;
  if (research && !tech) q.error = 'All tiers researched.';
  else if (site?.provided_at_start) q.error = 'The Citadel cannot be rebuilt.';
  else if (!b && !site && !research) q.error = 'Choose a unit from your own army.';
  else if (!research && a.tier < q.tier) q.error = 'Research Tier ' + q.tier + ' at your Citadel.';
  else if ((research || b?.building === economy.tech.upgrade_at) &&
      s.units.some((u) => own(u) && u.queue.some((j) => j.code === 'research')))
    q.error = research ? 'Research already queued.' : 'Finish research before training builders.';
  else if (b?.tag === 'X') {
    if (code !== secondHero(side) && a.hero && a.hero !== code)
      q.error = catalog[a.hero].name + ' holds your first hero slot this battle.';
    else if (s.units.some((u) => own(u) && (u.code === code || u.queue.some((j) => j.code === code))))
      q.error = b.name + ' already deployed or training.';
    else if (returning && a.returns[code] > s.time + 1e-8)
      q.error = b.name + ' can return in ' + Math.ceil(a.returns[code] - s.time) + ' s.';
  }
  if (!q.error && q.supply) {
    const { used, cap } = supply(s, side);
    if (used + q.supply > cap) q.error = cap >= economy.supply.hard_cap
      ? 'Army at maximum supply.' : 'Build a Relay for +' + buildings.Relay.supply_added + ' supply.';
  }
  if (!q.error && a.ore < q.cost) q.error = 'Need ' + (q.cost - a.ore) + ' more ore.';
  return q;
}

export function placement(s, code, x, z, side = s.player) {
  if (!buildings[code]?.build_s) return 'Choose a structure to build.';
  const r = roster[side][code].radius;
  if (!Number.isFinite(x) || !Number.isFinite(z) || Math.min(x, z, SIZE - x, SIZE - z) < r)
    return 'Choose a site inside the map.';
  const p = { x, z };
  if (!visible(s, p, side)) return 'Scout the site before building.';
  if (s.nodes.some((n) => dist(n, p) < r + NODE_RADIUS + 0.85)) return 'Leave room around ore seams.';
  for (const u of s.units) {
    if (u.hp <= 0 || u.air) continue;
    if (u.structure && dist(u, p) < r + u.radius + 0.85) return 'Leave space between buildings.';
    if ((u.side !== side || u.order?.type === 'hold') && dist(u, p) < r + u.radius)
      return 'Clear the site first.';
  }
  return null;
}

function assigned(s, node) {
  return s.units.filter((u) => u.hp > 0 && u.order?.type === 'gather' && u.order.target === node.id);
}

function assign(s, u, node) {
  u.post = u.route = u.focus = null;
  u.order = node ? {
    type: 'gather', target: node.id, phase: 'travel', x: node.x, z: node.z,
    progress: 0, due: s.time + cycle,
  } : null;
}

export function autoMine(s, worker, previous) {
  const base = find(s, s.armies[worker.side].base);
  if (!base) return;
  let best, low = Infinity;
  for (const node of s.nodes) {
    const count = assigned(s, node).length;
    if (count >= limit) continue;
    const score = node.id === previous ? -1 : dist(node, base) + dist(node, worker) * 0.1 + count;
    if (score < low) { low = score; best = node; }
  }
  assign(s, worker, best);
}

function gather(s, workers, target) {
  const node = s.nodes.find((n) => n.id === target);
  if (!node) return 'Choose an ore seam.';
  workers.sort(nearest(node));
  const employed = assigned(s, node);
  const available = workers.filter((u) => !employed.includes(u));
  const spaces = limit - employed.length;
  if (available.length && spaces <= 0) return 'Seam full. Choose another seam.';
  for (const worker of available.slice(0, spaces)) assign(s, worker, node);
  return null;
}

function construct(s, workers, cmd, side) {
  let site;
  if (cmd.target != null) {
    site = find(s, cmd.target);
    if (!site?.building || site.side !== side) return 'Choose an unfinished friendly structure.';
    if (builderFor(s, site)) return 'Construction already staffed.';
  } else {
    const error = placement(s, cmd.code, cmd.x, cmd.z, side) ?? quote(s, cmd.code, side).error;
    if (error) return error;
  }
  const worker = workers.filter((u) => u.order?.type !== 'build').sort(nearest(site ?? cmd))[0];
  if (!worker) return 'Builders busy. Stop one or select another.';
  if (!site) {
    const { cost_ore, build_s } = buildings[cmd.code];
    s.armies[side].ore -= cost_ore;
    site = spawn(s, cmd.code, side, cmd.x, cmd.z);
    site.hp = Math.ceil(site.max / 5);
    site.building = { seconds: build_s, remaining: build_s };
  }
  worker.post = worker.route = worker.focus = null;
  staff(worker, site);
  return null;
}

export function economyOrder(s, selected, cmd, side) {
  const a = s.armies[side];
  if (cmd.type === 'build' || cmd.type === 'gather') {
    const workers = selected.filter((u) => u.worker);
    if (!workers.length) return 'Select a builder first.';
    return cmd.type === 'build' ? construct(s, workers, cmd, side) : gather(s, workers, cmd.target);
  }
  const producers = selected.filter((u) => u.structure && !u.building);
  if (cmd.type === 'cancel') {
    const latest = (u) => u.queue.at(-1)?.ticket ?? 0;
    const job = producers.sort((u, v) => latest(v) - latest(u))[0]?.queue.pop();
    if (!job) return 'Production queue empty.';
    a.ore += job.cost;
    return null;
  }
  const research = cmd.type === 'research';
  const code = research ? 'research' : cmd.code;
  if (!research && !valid(code, side)) return 'Choose a trainable unit.';
  const building = research ? economy.tech.upgrade_at : catalog[code].base.building;
  const base = producers.filter((u) => u.code === building).sort((u, v) => u.queue.length - v.queue.length)[0];
  if (!base) return 'Select a completed ' + building + '.';
  if (base.queue.length >= MAX_QUEUE) return 'Production queue full.';
  const { cost, time, tier, supply, error } = quote(s, code, side);
  if (error) return error;
  if (choices(first, side).includes(code)) a.hero = code;
  a.ore -= cost;
  base.queue.push({ code, cost, tier, supply, ticket: ++s.ticket, seconds: time, remaining: time });
  return null;
}

function launch(s, site, code) {
  const side = site.side;
  const radius = roster[side][code].radius;
  const heading = Math.atan2(SIZE / 2 - site.z, SIZE / 2 - site.x);
  const { x, z } = launchPoint(s, site, radius, heading);
  const u = spawn(s, code, side, x, z);
  if (u.worker) autoMine(s, u);
  else if (site.rally) u.order = { ...site.rally };
}

function harvest(s, u) {
  const o = u.order;
  const a = s.armies[u.side], base = find(s, a.base);
  if (!base || !canMove(s, u)) return;
  if (!u.cargo && s.drops.length) {
    const index = s.drops.findIndex((p) => dist(p, u) < 0.85);
    if (index >= 0) u.cargo = s.drops.splice(index, 1)[0].amount;
  }
  if (u.cargo && dist(u, base) <= base.radius + u.radius + 0.45) {
    if (o?.type === 'gather' && s.time + 1e-8 < o.due) { o.phase = 'blocked'; return; }
    a.ore += u.cargo;
    a.delivered += u.cargo;
    u.cargo = 0;
    if (o?.type === 'gather') o.due = s.time + cycle;
  }
  if (o?.type !== 'gather') return;
  const node = s.nodes.find((n) => n.id === o.target);
  if (!u.cargo && dist(u, node) <= NODE_RADIUS + 0.42) {
    o.phase = 'extract';
    o.progress += DT;
    // Nearby deliveries take one complete cycle. More distant seams add
    // the travel time that exceeds the local round trip allowance.
    if (o.progress + 1e-8 < cycle / 2) return;
    o.progress = 0;
    u.cargo = mining.nearby_return_ore;
  }
  const target = u.cargo ? base : node;
  o.x = target.x; o.z = target.z;
  o.phase = u.cargo ? 'return' : 'travel';
}

export function economyTick(s) {
  const count = s.units.length;
  for (let i = 0; i < count; i++) {
    const u = s.units[i];
    if (u.hp <= 0) continue;
    if (u.building) {
      const worker = builderFor(s, u);
      if (!worker) {
        if (u.building.builder != null) emit(s, 'paused', u);
        u.building.builder = null;
      } else if (canMove(s, worker) && advanceConstruction(u, worker)) {
        autoMine(s, worker, worker.order.previous);
        emit(s, 'build', u);
      }
    } else if (u.worker) {
      if (u.order?.type === 'build' && !find(s, u.order.target)) autoMine(s, u, u.order.previous);
      harvest(s, u);
    } else if (u.queue.length) {
      const job = u.queue[0];
      job.remaining -= DT;
      if (job.remaining > 1e-8) continue;
      u.queue.shift();
      if (job.code === 'research') {
        s.armies[u.side].tier = job.tier;
        emit(s, 'tier', u, { tier: job.tier });
      } else launch(s, u, job.code);
    }
  }
}

function deploy(s, side, options) {
  const local = s.player === side;
  const [x, z] = local ? HOME : ENEMY;
  const a = s.armies[side];
  a.base = spawn(s, 'Citadel', side, x, z).id;
  const place = (code, x, z) => {
    const p = point(local, x, z);
    return spawn(s, code, side, p.x, p.z);
  };
  const seams = s.nodes.slice(local ? 0 : 2, local ? 2 : 4);
  for (let i = 0; i < start.workers; i++) {
    const node = seams[i % seams.length];
    const angle = Math.atan2(z - node.z, x - node.x) + (Math.floor(i / 2) - 1) * 0.62;
    const worker = spawn(s, start.worker_id_by_side[symbol(side)], side,
      node.x + Math.cos(angle) * 1.42, node.z + Math.sin(angle) * 1.42);
    assign(s, worker, node);
  }
  if (!options.large) return;
  place('Forge', 10, 48);
  place('Stable', 16, 54);
  if (a.tier >= 2) {
    place('Foundry', 5, 46);
    place('Dock', 19, 59);
    place('Sanctum', 13, 59);
  }
  const slots = [2, 2, 2, 4, 4, 3, 3, 3];
  const preferred = local ? options.hero : options.aiHero;
  const hero = Number(String(preferred ?? '13').replace(/^[PK]/, ''));
  if (a.tier >= 2) slots.push(5, 6, 7, 8, [13, 14, 15].includes(hero) ? hero : 13);
  if (a.tier >= 3) slots.push(9, 10, 11, 12, 16);
  const relays = [[12, 44], [20, 53], [9, 44], [20, 56], [6, 42]];
  let needed = start.workers + 8;
  for (const [i, slot] of slots.entries()) {
    const lateral = (i % 5 - 2) * 1.2, depth = Math.floor(i / 5) * 1.2;
    const unit = place(codeFor(side, slot), 18 + lateral - depth, 46 + lateral + depth);
    needed += unit.profile.supply;
  }
  let cap = start.supply_capacity;
  for (const [x, z] of relays) {
    if (cap >= needed && cap >= 40) break;
    place('Relay', x, z);
    cap += buildings.Relay.supply_added;
  }
}

export function initEconomy(s, options) {
  s.nodes = [[5.5, 51.5], [7.5, 58], [58.5, 12.5], [56.5, 6], [23, 53], [41, 11],
    [12, 35], [52, 29], [26, 32], [38, 32]].map(([x, z], i) => ({ id: -1 - i, type: 'ore', x, z }));
  s.armies = [0, 1].map(() => ({
    tier: options.tier ?? start.tier, ore: options.ore ?? start.ore, delivered: 0,
    charge: heroes.ultimates.charges_per_side_per_match, hero: null, returns: {}, kills: 0,
  }));
  deploy(s, s.player, options);
  deploy(s, 1 - s.player, options);
}
