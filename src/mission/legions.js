// An open-field battle. All combatants deploy at once and keep their campaign
// identities, footprints, weapon ranges and firing cycles throughout the fight.
import { DT, STATS, find, spawn, stats } from './state.js?v=0d20d7c56270';

export const GRAND_SIZE = 240;
export const ARMY_SIZE = 10000;
export const formations = ['line', 'wedge', 'column'];
export const wings = ['left', 'center', 'right', 'support', 'air', 'fleet'];
const middle = GRAND_SIZE / 2;
// The worker checkpoints order references. All shared orders are immutable.
const hold = Object.freeze({ type: 'hold' });
const charge = Object.freeze({ type: 'charge' });
// Small craft can fly under the capital ships. Their collision grids and
// formation pitches are independent, even in a mixed selection.
const layer = (u) => u.wing === 'fleet' ? 2 : u.wing === 'air' ? 1 : 0;
const clamp = (n) => Math.max(0.5, Math.min(GRAND_SIZE - 0.5, n));
const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const mean = (units, key) => units.reduce((sum, u) => sum + u[key], 0) / units.length;

// The inner scouts cut forward first, then sweep around the infantry.
// Each reserve rank gathers speed behind the wave immediately ahead of it.
const openingTurns = { left: 0.56, center: 0.08, right: 0.56, support: 0.12, air: 0.3, fleet: 0.21 };
function openingCharge(u) {
  const scout = u.kind === 1;
  const heading = u.rotation - u.lane * (scout ? 0.84 : openingTurns[u.wing]);
  const run = u.wing === 'fleet' || u.wing === 'support' ? 69 : scout ? 49 : 42;
  // Infantry pace the armored front, escorts stay within battleship cover.
  const lead = u.wing === 'center' ? 8 : u.kind === 11 ? 9 : u.kind;
  const speed = stats({ kind: lead, faction: u.faction }).speed;
  const bend = scout ? 0.5 : u.wing === 'air' ? -0.16 : u.wing === 'fleet' ? -0.14 : -0.08;
  return {
    type: 'charge',
    x: clamp(u.x + run * Math.sin(heading)),
    z: clamp(u.z + run * Math.cos(heading)),
    bend: bend * u.lane,
    gather: 0.13 * u.wave,
    until: Math.ceil((run / speed + u.wave * 0.8) / DT),
  };
}

function deploy(s, side) {
  const rotation = [2, -2, 0][side] * Math.PI / 3;
  const dx = Math.sin(rotation), dz = Math.cos(rotation);
  const troops = [];
  function place(wing, kind, across, depth, wave, lane = across) {
    const u = spawn(s, kind, side, middle - dx * depth - dz * across, middle - dz * depth + dx * across);
    u.wing = wing;
    u.lane = Math.sign(lane);
    u.wave = wave;
    u.rotation = rotation;
    u.focus = null;
    u.pass = null;
    u.order = side === s.player ? hold : openingCharge(u);
    troops.push(u);
  }
  // Five armored battalions cover the crossroads. Each has a heavy
  // vanguard, four companies of infantry and a battery in reserve.
  for (let row = 0; row < 40; row++) {
    const depth = row < 8 ? 43 + row * 1.07 : 52 + (row - 8) * 0.78 + Math.floor((row - 8) / 8) * 1.14;
    for (let col = 0; col < 75; col++) {
      const heavy = row < 2 || (row === 2 && col % 3 !== 1);
      const block = Math.floor(col / 15) - 2;
      const across = (col - 37) * 1.03 + block * 1.25;
      place('center', heavy ? 8 : row < 8 ? 3 : 5, across, depth + Math.abs(block) * 1.7, Math.floor(row / 8), block);
    }
  }
  for (let row = 0; row < 24; row++) {
    for (let col = 0; col < 55; col++) {
      const across = (col - 27) * 1.06 + (Math.floor(col / 11) - 2) * 1.25;
      place('support', row < 4 ? 3 : 4, across, 85 + row * 1.06 + Math.floor(row / 8) * 1.4, Math.floor(row / 8));
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 40; row++) {
      for (let col = 0; col < 36; col++) {
        const across = 42.6 + col * 0.75 + Math.floor(col / 12) * 1.12;
        const depth = 62.3 + row * 0.74 + Math.floor(row / 10) * 0.96 + Math.abs(col % 12 - 5.5) * 0.16;
        place(sign < 0 ? 'left' : 'right', col < 12 ? 1 : 5, sign * across, depth, Math.floor(row / 10));
      }
    }
  }
  // Three nested chevrons. Alternate squadrons trail in the gaps.
  for (let echelon = 0; echelon < 3; echelon++) {
    const edge = echelon === 1 ? 15 : 16;
    for (let squad = -edge; squad <= edge; squad += 2) {
      const start = 34 + Math.abs(squad) * 1.73 + echelon * 9.95;
      for (let row = 0; row < 8; row++) {
        for (let col = -2; col <= 2; col++) {
          place('air', row < 5 ? 2 : 7, squad * 3.35 + col, start + row * 0.97 + Math.abs(col) * 0.31, echelon, squad);
        }
      }
    }
  }
  for (let row = 0; row < 20; row++) {
    const kind = row < 10 ? 11 : row < 17 ? 9 : 13;
    const count = row < 10 ? 50 : 30;
    const depth = row < 10 ? 68 + row * 1.25 : 81 + (row - 10) * 2.15;
    for (let col = 0; col < count; col++) {
      const block = Math.floor(col / (count / 5)) - 2;
      const across = (col - (count - 1) / 2) * (row < 10 ? 1.62 : 2.15) + block * 0.9;
      const carrier = row === 16 && col % 3 === 1;
      place('fleet', carrier ? 13 : kind, across, depth + Math.abs(across) * 0.4, Math.abs(block));
    }
  }
  const home = { x: mean(troops, 'x'), z: mean(troops, 'z') };
  s.armies.push({ side, rotation, home, ...home, count: troops.length, kills: 0, defeated: false });
}

export function createLegions(player = 0) {
  const factions = [0, 1, 2];
  if (!factions.includes(player)) throw Error('Choose an army to command.');
  const s = {
    mode: 'legions', size: GRAND_SIZE, player, factions, mission: 1, duration: Number.MAX_SAFE_INTEGER,
    tick: 0, time: 0, nextId: 1, lastAlarm: -60, result: null,
    units: [], armies: [], events: [], shots: [], losses: [0, 0, 0], nodes: [],
  };
  for (const side of factions) deploy(s, side);
  return s;
}

function selected(s, ids) {
  const set = ids instanceof Set ? ids : new Set(ids);
  // Deployments stay in side order even when casualties are compacted.
  const group = [];
  for (const u of s.units) {
    if (u.side > s.player) break;
    if (u.side === s.player && u.hp > 0 && set.has(u.id)) group.push(u);
  }
  return group;
}

// The preview and the actual march use exactly the same slots. Rotate about
// the selection's centroid and slide the entire block clear of map edges.
function layout(army, units, cmd, previewOnly = false) {
  const { type, formation = 'line' } = cmd;
  const center = { x: mean(units, 'x'), z: mean(units, 'z') };
  const goal = type === 'formation' ? center : type === 'rally' ? army.home : cmd;
  if (!Number.isFinite(goal.x) || !Number.isFinite(goal.z)) return [];
  const rotation = cmd.rotation ?? (type === 'rally' || distance2(center, goal) < 0.01
    ? army.rotation : Math.atan2(goal.x - center.x, goal.z - center.z));
  if (!Number.isFinite(rotation) || !formations.includes(formation)) return [];
  const dx = Math.sin(rotation), dz = Math.cos(rotation);
  const ahead = (u) => u.x * dx + u.z * dz;
  const across = (u) => u.z * dx - u.x * dz;
  const groups = [[], [], []];
  for (const u of units) groups[layer(u)].push(u);
  const slots = [];
  for (const [i, group] of groups.entries()) {
    if (!group.length) continue;
    const pitch = [1.04, 1.02, 2.1][i];
    const width = Math.ceil(Math.sqrt(group.length) * (formation === 'column' ? 0.7 : 1.55));
    const base = slots.length;
    let rowSum = 0;
    // The HUD projects the ground rank at one height, so only the air
    // and fleet slots need exact hull assignments during a pointer drag.
    const assign = previewOnly !== 'project' || i !== 0;
    if (assign) group.sort((a, b) => ahead(b) - ahead(a));
    for (let row = 0; slots.length - base < group.length; row++) {
      const start = slots.length - base;
      const n = formation === 'wedge' ? 1 + 2 * row : width;
      const members = group.slice(start, start + n);
      if (assign) members.sort((a, b) => across(a) - across(b));
      rowSum += row * members.length;
      for (let col = 0; col < members.length; col++) {
        const { id, kind } = members[col], x = col - (members.length - 1) / 2;
        slots.push(previewOnly ? { x, z: row, kind } : { x, z: row, kind, id, rotation });
      }
    }
    // Keep the fighters in front of the fleet. Rotate rank coordinates
    // in place so a moving preview allocates just one point per unit.
    const centerRow = rowSum / group.length + [0, 1, -1][i] * Math.sqrt(group.length) * 0.55;
    for (let j = base; j < slots.length; j++) {
      const slot = slots[j], depth = slot.z - centerRow, lateral = slot.x;
      slot.x = -pitch * (depth * dx + lateral * dz);
      slot.z = pitch * (lateral * dx - depth * dz);
    }
  }
  for (const key of ['x', 'z']) {
    let low = Infinity, high = -Infinity, sum = 0;
    for (const p of slots) {
      low = Math.min(low, p[key]);
      high = Math.max(high, p[key]);
      sum += p[key];
    }
    const offset = Math.max(0.5 - low, Math.min(GRAND_SIZE - 0.5 - high, goal[key] - sum / slots.length));
    for (const p of slots) p[key] += offset;
  }
  return slots;
}

export function legionSlots(s, ids, cmd, previewOnly = false) {
  const units = selected(s, ids);
  return units.length ? layout(s.armies[s.player], units, cmd, previewOnly) : [];
}

export function legionOrder(s, ids, cmd) {
  if (s.result) return 'Battle over.';
  const units = selected(s, ids);
  if (!units.length) return 'Select your own troops first.';
  const type = cmd.type === 'stop' ? 'hold' : cmd.type;
  const marching = type === 'charge' ? units.filter((u) => u.order.type === 'formation') : units;
  let orders;
  if (marching.length && ['charge', 'move', 'assault', 'rally', 'formation'].includes(type)) {
    // A charge issued during deployment takes the selected formation into
    // battle. Leave the opening ranks intact on a one-click general charge.
    const slots = type === 'charge' ? marching.map(({ id, order: { x, z, rotation } }) => ({
      id, x: clamp(x + 9 * Math.sin(rotation)), z: clamp(z + 9 * Math.cos(rotation)), rotation,
    })) : layout(s.armies[s.player], units, cmd);
    if (!slots.length) return 'Choose a formation and a point on the field.';
    orders = new Map(slots.map(({ id, x, z, rotation }) => [id, { type, x, z, rotation }]));
    // Pace to a shared arrival tick. Fast scouts would otherwise park in
    // the path of the slower armor before it can pass through the ranks.
    const duration = Math.max(...marching.map((u) => Math.sqrt(distance2(u, orders.get(u.id))) / stats(u).speed));
    for (const order of orders.values()) order.until = s.tick + Math.ceil(duration / DT);
  } else if (type === 'attack') {
    const target = find(s, cmd.target);
    if (!target || target.side === s.player) return 'Choose a living enemy.';
  } else if (type !== 'charge' && type !== 'hold') return 'Unknown battlefield order.';
  for (const u of units) {
    const assigned = orders?.get(u.id);
    if (assigned) u.order = assigned;
    else if (type === 'charge') u.order = s.tick ? charge : openingCharge(u);
    else u.order = type === 'hold' ? hold : { type, target: cmd.target };
    u.focus = undefined;
    u.pass = null;
  }
  return null;
}

// Keep scratch outside battle state. The broad grid indexes enemies by side,
// the fine grid resolves contact once per pair. Zero is the empty link since
// campaign unit ids start at one and this mode has no reinforcements.
const frames = new WeakMap();
// One occupancy word per row skips empty ground on long approaches.
const stride = 32, cell = GRAND_SIZE / stride, area = stride * stride;
const pitch = GRAND_SIZE + 2;
function frameFor(s) {
  let f = frames.get(s);
  if (!f) {
    f = {
      heads: new Int16Array(area * s.factions.length),
      rows: new Uint32Array(stride * s.factions.length),
      pursuit: new Int16Array(area * s.factions.length),
      contacts: new Int16Array(3 * pitch * pitch),
      pairs: [],
      next: new Int16Array(s.nextId),
      live: new Array(s.nextId),
      goals: new Array(s.nextId),
      turns: new Array(s.nextId),
    };
    frames.set(s, f);
  }
  return f;
}

// The distant pursuit guides are the only scratch that survives a tick.
// Restore them with the visible state when rewinding a speculative step.
export function copyLegionPursuit(s, backup, restore = false) {
  const { pursuit } = frameFor(s);
  if (restore) pursuit.set(backup);
  else {
    backup ??= new Int16Array(pursuit.length);
    backup.set(pursuit);
  }
  return backup;
}

function snapshot(s) {
  const f = frameFor(s);
  const { heads, rows, next, live } = f;
  heads.fill(0);
  rows.fill(0);
  if (s.tick % 20 === 0) f.pursuit.fill(0);
  live.fill(null);
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const row = u.side * stride + Math.floor(u.z / cell), col = Math.floor(u.x / cell);
    rows[row] |= 1 << col;
    const i = row * stride + col;
    next[u.id] = heads[i];
    heads[i] = u.id;
    live[u.id] = u;
  }
  return f;
}

// Give specialists first pick of targets inside their weapon envelope.
// Everyone can still finish the battle if the last enemy is on another layer.
const priority = STATS.map((_, kind) => STATS.map((target, other) => {
  if (kind === 2 || kind === 11) return target.air ? 0 : 1;
  if (kind === 7 || kind === 4) return target.air ? 1 : 0;
  if (kind === 9) return other === 9 || other === 13 ? 0 : 0.6;
  if (kind === 3) return other === 8 ? 0 : 0.4;
  return 0;
}));

// Beyond local contact, units marching in the same file can follow the
// same enemy. Renew the guide once a second or as soon as the target dies.
// Actual weapon locks and range checks remain individual on every approach.
function pursuitTarget({ heads, rows, live, pursuit }, u) {
  const x = Math.floor(u.x / cell), z = Math.floor(u.z / cell);
  const origin = u.side * area + z * stride + x;
  const guide = live[pursuit[origin]];
  if (guide) return guide;
  let nearest = Infinity, id = 0;
  for (let side = 0; side < 3; side++) {
    if (side === u.side) continue;
    for (let j = 0; j < stride; j++) {
      const dz2 = (j - z) ** 2;
      if (dz2 >= nearest) continue;
      const row = side * stride + j;
      for (let bits = rows[row]; bits; bits &= bits - 1) {
        const i = 31 - Math.clz32(bits & -bits);
        const d = (i - x) ** 2 + dz2;
        if (d >= nearest) continue;
        nearest = d;
        id = heads[row * stride + i];
      }
    }
  }
  pursuit[origin] = id;
  return live[id];
}

function acquire({ heads, rows, next, live }, u, reach, range2) {
  const west = Math.max(0, Math.floor((u.x - reach) / cell));
  const east = Math.min(stride - 1, Math.floor((u.x + reach) / cell));
  const mask = (-1 << west) & (-1 >>> (stride - 1 - east));
  const north = Math.max(0, Math.floor((u.z - reach) / cell));
  const south = Math.min(stride - 1, Math.floor((u.z + reach) / cell));
  const penalty = priority[u.kind];
  let best, score = Infinity, nearest = reach * reach;
  for (let side = 0; side < 3; side++) {
    if (side === u.side) continue;
    for (let row = side * stride + north; row <= side * stride + south; row++) {
      for (let bits = rows[row] & mask; bits; bits &= bits - 1) {
        const col = 31 - Math.clz32(bits & -bits);
        const dx = Math.max(col * cell - u.x, u.x - (col + 1) * cell, 0);
        const z = (row - side * stride) * cell;
        const dz = Math.max(z - u.z, u.z - z - cell, 0);
        if (dx * dx + dz * dz > nearest) continue;
        for (let id = heads[row * stride + col]; id; id = next[id]) {
          const v = live[id];
          const d = distance2(u, v);
          if (d > nearest) continue;
          const cost = d + (penalty[v.kind] + (d > range2 ? 1 : 0)) * range2;
          if (cost >= score) continue;
          best = v;
          score = cost;
          nearest = Math.min(nearest, cost);
        }
      }
    }
  }
  return best;
}

// A bomb catches adjacent ground troops. A battleship's two secondary
// batteries fan out to either side, each limited by its own gun range.
function volley(s, { heads, next, live }, u, enemy, range2) {
  s.shots.push([u.id, enemy.id]);
  const bomb = u.kind === 7;
  if (u.kind !== 9 && (!bomb || STATS[enemy.kind].air)) return;
  const x = Math.floor(enemy.x / cell), z = Math.floor(enemy.z / cell);
  const dx = enemy.x - u.x, dz = enemy.z - u.z;
  let left, right, limitL = bomb ? 1.65 ** 2 : 4 ** 2, limitR = limitL;
  for (let j = Math.max(0, z - 1); j <= Math.min(stride - 1, z + 1); j++) {
    for (let i = Math.max(0, x - 1); i <= Math.min(stride - 1, x + 1); i++) {
      for (let id = heads[enemy.side * area + j * stride + i]; id; id = next[id]) {
        const v = live[id];
        if (v === enemy || (bomb ? STATS[v.kind].air : distance2(u, v) > range2)) continue;
        const d = distance2(v, enemy);
        if ((v.x - enemy.x) * dz > (v.z - enemy.z) * dx) {
          if (d < limitL) { left = id; limitL = d; }
        } else if (d < limitR) { right = id; limitR = d; }
      }
    }
  }
  if (left) s.shots.push([u.id, left]);
  if (right) s.shots.push([u.id, right]);
}

function intent(s, f, u) {
  const { range, period } = stats(u);
  const range2 = range * range;
  u.cooldown = Math.max(0, u.cooldown - DT);
  let order = u.order;
  if (order.type === 'charge' && s.tick > order.until) order = u.order = charge;
  if (order.type === 'move' || order.type === 'formation' || order.type === 'rally') return order;
  // Finish a bombing run even if the first hit kills its target. Any new
  // player order cancels the pass immediately.
  if (u.pass && u.cooldown > 1e-8) return u.pass;
  let enemy;
  if (order.type === 'attack') {
    enemy = f.live[order.target];
    if (!enemy) order = u.order = charge;
  }
  const held = order.type === 'hold';
  if (!enemy) {
    enemy = f.live[u.focus];
    // Retain firing locks, but periodically reconsider a distant pursuit.
    // Spread scans across the fixed steps so a long line reacts in waves.
    const scan = u.focus === undefined || (s.tick + u.id) % 5 === 0;
    if (scan && (!enemy || distance2(u, enemy) > range2 || priority[u.kind][enemy.kind])) {
      const reach = held ? range : range + 1.5;
      enemy = acquire(f, u, reach, range2);
      if (!enemy && !held && order.x == null) enemy = pursuitTarget(f, u);
    }
  }
  u.focus = enemy?.id ?? null;
  if (!enemy) return order.x == null ? null : order;
  const d2 = distance2(u, enemy);
  if (d2 > range2) return held ? null : enemy;
  if (u.cooldown < 1e-8) {
    volley(s, f, u, enemy, range2);
    u.cooldown = period;
    if (!held && u.wing === 'air' && !STATS[enemy.kind].air) {
      // Split alternate files into opposite banks on the way out, leaving
      // a firing lane for the rest of the squadron.
      const bank = (u.id % 2 ? 1 : -1) * (u.kind === 7 ? 0.82 : 1.2);
      u.pass = { x: 3 * enemy.x - 2 * u.x, z: 3 * enemy.z - 2 * u.z, bank };
      return u.pass;
    }
    u.pass = null;
  }
  if (!held && u.kind === 2) {
    // Interceptors bank around their quarry instead of hovering in a pile.
    const turn = f.turns[u.id] ??= {};
    const dx = enemy.x - u.x, dz = enemy.z - u.z;
    const radial = Math.sqrt(d2) - 0.65 * range;
    const bank = u.id % 2 ? 1 : -1;
    turn.x = u.x + radial * dx - bank * dz;
    turn.z = u.z + radial * dz + bank * dx;
    return turn;
  }
  return null;
}

// Give a newly parked file half a second to settle clear of existing
// defenders. Pinning on the arrival tick can lock two hulls together.
const pinned = (u, tick) => u.order.type === 'hold' && (u.order.pin ?? 0) <= tick;

function march(u, goal, tick, arrival) {
  const dx = goal.x - u.x, dz = goal.z - u.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  const step = stats(u).speed * DT;
  if (goal === u.order && d <= step && tick >= goal.until) {
    u.x = goal.x;
    u.z = goal.z;
    u.rotation = goal.rotation ?? u.rotation;
    u.order = goal.type === 'charge' ? charge : arrival;
  } else if (d > 0) {
    let pace = step, bend = 0;
    if (goal === u.order) {
      const remaining = Math.max(1, goal.until - tick + 1);
      pace = Math.min(step, d / remaining);
      if (goal.bend != null) {
        const early = remaining / goal.until;
        bend = goal.bend * early;
        pace *= 1 - goal.gather * early;
      }
    } else if (goal === u.pass) bend = goal.bank * (1 - u.cooldown / stats(u).period);
    // Offset the heading, never the actual stride. The flank keeps its
    // speed through a turn and straightens onto its attack line.
    const stride = pace / (d * Math.sqrt(1 + bend * bend));
    u.x = clamp(u.x + (dx + dz * bend) * stride);
    u.z = clamp(u.z + (dz - dx * bend) * stride);
  }
}

const gaps = STATS.map((a) => STATS.map((b) => a.radius + b.radius));
function relax(u, v, dx, dz, d2, gap, tick, arrival) {
  // Files close ranks while exchanging slots in the same maneuver.
  if (u.order.rotation != null && u.side === v.side && u.order.until === v.order.until) {
    gap = u.wing === 'fleet' ? 1.08 : 0.54;
    if (d2 >= gap * gap) return;
  }
  const stationary = pinned(u, tick), fixed = pinned(v, tick);
  if (fixed && stationary) return;
  const d = Math.sqrt(d2);
  // Dampen corrections between moving neighbors. A full correction here
  // can shove the next rank straight through an opposing column.
  const push = (gap - d) * (stationary || fixed ? 1 : 0.32);
  const px = d ? push * dx / d : push, pz = d ? push * dz / d : 0;
  if (!stationary) {
    u.x = clamp(u.x + px);
    u.z = clamp(u.z + pz);
  }
  if (!fixed) {
    v.x = clamp(v.x - px);
    v.z = clamp(v.z - pz);
  }
  // Settle against a held line that occupies an assigned slot.
  if (fixed && tick > u.order.until && u.order.type !== 'charge') u.order = arrival;
  if (stationary && tick > v.order.until && v.order.type !== 'charge') v.order = arrival;
}

function separate(s, { contacts, next, live, pairs, arrival }) {
  contacts.fill(0);
  let count = 0;
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const plane = layer(u), width = plane === 2 ? 2 : 1;
    const index = plane * pitch * pitch + (Math.floor(u.z / width) + 1) * pitch + Math.floor(u.x / width) + 1;
    const clearance = gaps[u.kind];
    for (let row = index - pitch; row <= index + pitch; row += pitch) {
      for (let i = row - 1; i <= row + 1; i++) {
        for (let id = contacts[i]; id; id = next[id]) {
          const v = live[id];
          const dx = u.x - v.x, dz = u.z - v.z;
          const d2 = dx * dx + dz * dz, gap = clearance[v.kind];
          // Include close neighbors that can be nudged into contact by
          // another pair before this layer finishes moving.
          if (d2 >= 1.44 * gap * gap) continue;
          if (d2 < gap * gap) relax(u, v, dx, dz, d2, gap, s.tick, arrival);
          pairs[count++] = (u.id << 16) | id;
        }
      }
    }
    next[u.id] = contacts[index];
    contacts[index] = u.id;
  }
  // Each pair fits in two 16-bit IDs. Recheck just these neighbors in
  // encounter order without building and scanning the entire grid again.
  for (let i = 0; i < count; i++) {
    const pair = pairs[i], u = live[pair >>> 16], v = live[pair & 65535];
    const dx = u.x - v.x, dz = u.z - v.z;
    const d2 = dx * dx + dz * dz, gap = gaps[u.kind][v.kind];
    if (d2 < gap * gap) relax(u, v, dx, dz, d2, gap, s.tick, arrival);
  }
}

export function stepLegions(s) {
  if (s.result) return;
  s.time = ++s.tick * DT;
  s.events = [];
  s.shots = [];
  const f = snapshot(s);
  f.arrival = { type: 'hold', pin: s.tick + 10 };
  for (const u of s.units) if (u.hp > 0) f.goals[u.id] = intent(s, f, u);
  // Commit all volleys before anyone marches, so mutual kills and shot
  // endpoints agree with LiveFeed. Massed ranks fire at reduced strength.
  for (const [from, to] of s.shots) {
    const u = f.live[from], v = f.live[to];
    if (!v.hp) continue;
    const armor = v.kind === 8 ? u.kind === 3 ? 1.25 : 0.85 : 1;
    const impact = to === u.focus ? 1 : 0.4;
    v.hp = Math.max(0, v.hp - Math.round(stats(u).damage * armor * impact * 0.4));
    if (v.side === s.player) s.lastAlarm = s.time;
    if (!v.hp) s.armies[u.side].kills++;
  }
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const goal = f.goals[u.id];
    if (goal && goal.hp !== 0) march(u, goal, s.tick, f.arrival);
    if (u.focus && !f.live[u.focus]?.hp) u.focus = null;
  }
  separate(s, f);
  for (const a of s.armies) a.x = a.z = a.count = 0;
  let n = 0;
  for (const u of s.units) {
    if (u.hp <= 0) {
      s.events.push([1, u.id, u.x, u.z]);
      s.losses[u.side]++;
      continue;
    }
    const a = s.armies[u.side];
    a.count++;
    a.x += u.x;
    a.z += u.z;
    s.units[n++] = u;
  }
  s.units.length = n;
  const alive = [];
  for (const a of s.armies) {
    if (a.count) {
      a.x /= a.count;
      a.z /= a.count;
      alive.push(a);
    } else a.defeated = true;
  }
  if (alive.length < 2) {
    s.result = alive.length ? alive[0].side + 1 : -1;
    s.reason = alive.length ? 'Last army standing' : 'Mutual destruction';
  }
}
