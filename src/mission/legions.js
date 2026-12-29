// An open-field battle. All combatants deploy at once and keep their campaign
// identities, footprints, weapon ranges and firing cycles throughout the fight.
import { DT, SIZE, STATS, find, spawn, stats } from './state.js';

export const formations = ['line', 'wedge', 'column'];
export const wings = ['left', 'center', 'right', 'support', 'air', 'fleet'];
const middle = SIZE / 2;
// Small craft can fly under the capital ships. Their collision grids and
// formation pitches are independent, even in a mixed selection.
const layer = (u) => u.wing === 'fleet' ? 2 : u.wing === 'air' ? 1 : 0;
const clamp = (n) => Math.max(0.5, Math.min(SIZE - 0.5, n));
const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const mean = (units, key) => units.reduce((sum, u) => sum + u[key], 0) / units.length;

// AI columns push through the crossroads. Aircraft split to cover both
// approaches while scouts wheel past them towards the rear batteries.
const openingTurns = { left: 0.55, center: 0, right: 0.55, support: 0, air: 0.32, fleet: 0.22 };
function openingCharge(u, across) {
  const scout = u.kind === 1;
  const heading = u.rotation - Math.sign(across) * (scout ? 0.88 : openingTurns[u.wing]);
  const run = scout ? 13 : 10;
  // Keep the escort screen close enough for the battleships to cover it.
  const pace = u.kind === 11 ? stats({ kind: 9, faction: u.faction }).speed : stats(u).speed;
  return {
    type: 'charge',
    x: clamp(u.x + run * Math.sin(heading)),
    z: clamp(u.z + run * Math.cos(heading)),
    until: Math.ceil(run / (pace * DT)),
  };
}

function deploy(s, side) {
  const rotation = [2, -2, 0][side] * Math.PI / 3;
  const dx = Math.sin(rotation), dz = Math.cos(rotation);
  const troops = [];
  function place(wing, kind, across, depth, lane = across) {
    const u = spawn(s, kind, side, middle - dx * depth - dz * across, middle - dz * depth + dx * across);
    u.wing = wing;
    u.rotation = rotation;
    u.focus = null;
    u.pass = null;
    u.order = side === s.player ? { type: 'hold' } : openingCharge(u, lane);
    troops.push(u);
  }
  // Depth runs back from the crossroads. Four blocks of armor screen the
  // infantry, with a central lane continuing through the gun batteries.
  for (let row = 0; row < 15; row++) {
    const kind = row === 0 ? 8 : row < 3 ? 3 : 5;
    const depth = row < 3 ? 10.5 + row * 1.07 : 13.7 + (row - 3) * 0.76 + (row >= 9 ? 0.55 : 0);
    for (let col = 0; col < 20; col++) {
      const across = (col - 9.5) * 1.02 + (Math.floor(col / 5) - 1.5) * 0.55;
      place('center', kind, across, depth);
    }
  }
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 22; col++) {
      place('support', row === 0 ? 3 : 4, (col - 10.5) * 1.02 + (col < 11 ? -0.3 : 0.3), 23.9 + row * 1.04);
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 12; col++) {
        const depth = 14 + row * 0.76 + Math.abs(col - 5.5) * 0.24 + (row >= 4 ? 0.5 : 0);
        place(sign < 0 ? 'left' : 'right', row < 4 ? 1 : 5, sign * (11.9 + col * 0.76), depth);
      }
    }
  }
  // Five squadrons fly ahead of the fleet. Escorts lead each battle group,
  // with the capital ships bringing up the rear. All carrier wings start aloft.
  for (let squad = -2; squad <= 2; squad++) {
    for (let row = 0; row < 8; row++) {
      for (let col = -2; col <= 2; col++) {
        const depth = 10.1 + row * 0.95 + Math.abs(col) * 0.26;
        place('air', row < 5 ? 2 : 7, squad * 5.85 + col, depth, squad);
      }
    }
  }
  for (let row = 0; row < 8; row++) {
    const kind = row < 5 ? 11 : row < 7 ? 9 : 13;
    const depth = row < 5 ? 18.6 + row * 1.24 : 25.25 + (row - 5) * 2.1;
    for (let col = 0; col < 10; col++) {
      place('fleet', kind, (col - 4.5) * 2.15 + (col < 5 ? -0.55 : 0.55), depth);
    }
  }
  const home = { x: mean(troops, 'x'), z: mean(troops, 'z') };
  s.armies.push({ side, rotation, home, ...home, count: troops.length, kills: 0, defeated: false });
}

export function createLegions(player = 0) {
  const factions = [0, 1, 2];
  if (!factions.includes(player)) throw Error('Choose an army to command.');
  const s = {
    mode: 'legions', player, factions, mission: 1, duration: Number.MAX_SAFE_INTEGER,
    tick: 0, time: 0, nextId: 1, lastAlarm: -60, result: null,
    units: [], armies: [], events: [], shots: [], losses: [0, 0, 0], nodes: [],
  };
  for (const side of factions) deploy(s, side);
  return s;
}

function selected(s, ids) {
  const set = new Set(ids);
  return s.units.filter((u) => u.side === s.player && u.hp > 0 && set.has(u.id));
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
    const ranks = [];
    group.sort((a, b) => ahead(b) - ahead(a));
    for (let row = 0; ranks.length < group.length; row++) {
      const n = formation === 'wedge' ? 1 + 2 * row : width;
      const members = group.slice(ranks.length, ranks.length + n).sort((a, b) => across(a) - across(b));
      for (const [col, unit] of members.entries()) {
        ranks.push({ unit, row, lateral: col - (members.length - 1) / 2 });
      }
    }
    // Keep the fighters in front of the fleet without stretching a mixed
    // formation into a single column that no longer fits a rotated field.
    const centerRow = mean(ranks, 'row') + [0, 1, -1][i] * Math.sqrt(group.length) * 0.55;
    for (const { unit, row, lateral } of ranks) {
      const depth = row - centerRow;
      slots.push({ unit, x: -pitch * (depth * dx + lateral * dz), z: pitch * (lateral * dx - depth * dz) });
    }
  }
  for (const key of ['x', 'z']) {
    const offsets = slots.map((p) => p[key]);
    const offset = Math.max(0.5 - Math.min(...offsets),
      Math.min(SIZE - 0.5 - Math.max(...offsets), goal[key] - mean(slots, key)));
    for (const p of slots) p[key] += offset;
  }
  return slots.map(({ unit, x, z }) => previewOnly
    ? { x, z, kind: unit.kind }
    : { id: unit.id, kind: unit.kind, x, z, rotation });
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
    u.order = orders?.get(u.id) ?? (type === 'attack' ? { type, target: cmd.target } : { type });
    u.focus = undefined;
    u.pass = null;
  }
  return null;
}

// Keep scratch outside battle state. The broad grid indexes enemies by side,
// the fine grid resolves contact once per pair. Zero is the empty link since
// campaign unit ids start at one and this mode has no reinforcements.
const frames = new WeakMap();
const cell = 4, stride = SIZE / cell, area = stride * stride;
const pitch = SIZE + 2;
function snapshot(s) {
  let f = frames.get(s);
  if (!f) {
    f = {
      heads: new Int16Array(area * s.factions.length),
      contacts: new Int16Array(3 * pitch * pitch),
      next: new Int16Array(s.nextId),
      live: new Array(s.nextId),
      goals: new Array(s.nextId),
      turns: new Array(s.nextId),
    };
    frames.set(s, f);
  }
  const { heads, next, live } = f;
  heads.fill(0);
  live.fill(null);
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const i = u.side * area + Math.floor(u.z / cell) * stride + Math.floor(u.x / cell);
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

function acquire({ heads, next, live }, u, reach, range2) {
  const x = Math.floor(u.x / cell), z = Math.floor(u.z / cell);
  const limit = Math.min(stride - 1, Math.ceil(reach / cell));
  const penalty = priority[u.kind];
  let best, score = Infinity, nearest = reach * reach;
  // A charging unit expands its search to the last survivor. Stop as soon
  // as the next ring cannot contain a closer opponent, even across a corner.
  for (let r = 0; r <= limit && (r === 0 || (r - 1) ** 2 * cell ** 2 <= nearest); r++) {
    for (let j = Math.max(0, z - r); j <= Math.min(stride - 1, z + r); j++) {
      for (let i = Math.max(0, x - r); i <= Math.min(stride - 1, x + r); i++) {
        if (Math.abs(x - i) < r && Math.abs(z - j) < r) continue;
        for (let side = 0; side < 3; side++) {
          if (side === u.side) continue;
          for (let id = heads[side * area + j * stride + i]; id; id = next[id]) {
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
  let left, right, limitL = bomb ? 1.65 ** 2 : cell ** 2, limitR = limitL;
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
  if (order.type === 'charge' && s.tick > order.until) order = u.order = { type: 'charge' };
  if (order.type === 'move' || order.type === 'formation' || order.type === 'rally') return order;
  // Finish a bombing run even if the first hit kills its target. Any new
  // player order cancels the pass immediately.
  if (u.pass && u.cooldown > 1e-8) return u.pass;
  let enemy;
  if (order.type === 'attack') {
    enemy = f.live[order.target];
    if (!enemy) order = u.order = { type: 'charge' };
  }
  const held = order.type === 'hold';
  if (!enemy) {
    enemy = f.live[u.focus];
    // Retain firing locks, but periodically reconsider a distant pursuit.
    // Spread scans across the fixed steps so a long line reacts in waves.
    const scan = u.focus === undefined || (s.tick + u.id) % 5 === 0;
    if (scan && (!enemy || distance2(u, enemy) > range2 || priority[u.kind][enemy.kind])) {
      const reach = held ? range : order.x == null ? Infinity : range + 1.5;
      enemy = acquire(f, u, reach, range2);
    }
  }
  u.focus = enemy?.id ?? null;
  if (!enemy) return order.x == null ? null : order;
  const d2 = distance2(u, enemy);
  if (d2 > range2) return held ? null : enemy;
  if (u.cooldown < 1e-8) {
    volley(s, f, u, enemy, range2);
    u.cooldown = period;
    if (!held && u.kind === 7 && !STATS[enemy.kind].air) {
      u.pass = { x: 3 * enemy.x - 2 * u.x, z: 3 * enemy.z - 2 * u.z };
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
const arrived = (tick) => ({ type: 'hold', pin: tick + 10 });
const pinned = (u, tick) => u.order.type === 'hold' && (u.order.pin ?? 0) <= tick;

function march(u, goal, tick) {
  const dx = goal.x - u.x, dz = goal.z - u.z;
  const d = Math.sqrt(dx * dx + dz * dz);
  const step = stats(u).speed * DT;
  if (goal === u.order && d <= step && tick >= goal.until) {
    u.x = goal.x;
    u.z = goal.z;
    u.rotation = goal.rotation ?? u.rotation;
    u.order = goal.type === 'charge' ? { type: 'charge' } : arrived(tick);
  } else if (d > 0) {
    const pace = goal === u.order ? Math.min(step, d / Math.max(1, goal.until - tick + 1)) : step;
    u.x = clamp(u.x + pace * dx / d);
    u.z = clamp(u.z + pace * dz / d);
  }
}

function separate(s, { contacts, next, live }) {
  let changed = false;
  contacts.fill(0);
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const plane = layer(u);
    const width = plane === 2 ? 2 : 1;
    const index = plane * pitch * pitch + (Math.floor(u.z / width) + 1) * pitch + Math.floor(u.x / width) + 1;
    const stationary = pinned(u, s.tick);
    const radius = STATS[u.kind].radius;
    for (let row = index - pitch; row <= index + pitch; row += pitch) {
      for (let i = row - 1; i <= row + 1; i++) {
        for (let id = contacts[i]; id; id = next[id]) {
          const v = live[id];
          const dx = u.x - v.x, dz = u.z - v.z;
          const d2 = dx * dx + dz * dz;
          let gap = radius + STATS[v.kind].radius;
          if (d2 >= gap * gap) continue;
          // Files in the same maneuver close ranks while passing, then
          // resume normal clearance as soon as they reach their slots.
          if (u.side === v.side && u.order.rotation != null && u.order.until === v.order.until) {
            gap = 0.54 * width;
            if (d2 >= gap * gap) continue;
          }
          const fixed = pinned(v, s.tick);
          if (fixed && stationary) continue;
          changed = true;
          const d = Math.sqrt(d2);
          const push = (gap - d) * (stationary || fixed ? 1 : 0.5);
          const px = d ? push * dx / d : push, pz = d ? push * dz / d : 0;
          if (!stationary) {
            u.x = clamp(u.x + px);
            u.z = clamp(u.z + pz);
          }
          if (!fixed) {
            v.x = clamp(v.x - px);
            v.z = clamp(v.z - pz);
          }
          // A held line can occupy a requested slot. Settle against that
          // line instead of pushing in place forever after the march ends.
          if (fixed && s.tick > u.order.until && u.order.type !== 'charge') u.order = arrived(s.tick);
          if (stationary && s.tick > v.order.until && v.order.type !== 'charge') v.order = arrived(s.tick);
        }
      }
    }
    next[u.id] = contacts[index];
    contacts[index] = u.id;
  }
  return changed;
}

export function stepLegions(s) {
  if (s.result) return;
  s.time = ++s.tick * DT;
  s.events = [];
  s.shots = [];
  const f = snapshot(s);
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
    if (goal && goal.hp !== 0) march(u, goal, s.tick);
    if (u.focus && !f.live[u.focus]?.hp) u.focus = null;
  }
  // Only a nudge can introduce a second contact on this tick.
  if (separate(s, f)) separate(s, f);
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
