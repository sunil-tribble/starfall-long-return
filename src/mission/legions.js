// An open-field battle. All combatants deploy at once and keep their campaign
// identities, footprints, weapon ranges and firing cycles throughout the fight.
import { DT, SIZE, STATS, find, spawn, stats } from './state.js';

export const formations = ['line', 'wedge', 'column'];
export const wings = ['left', 'center', 'right', 'support'];
const middle = SIZE / 2;
const clamp = (n) => Math.max(0.5, Math.min(SIZE - 0.5, n));
const distance2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;
const mean = (units, key) => units.reduce((sum, u) => sum + u[key], 0) / units.length;

function deploy(s, side) {
  const rotation = [2, -2, 0][side] * Math.PI / 3;
  const dx = Math.sin(rotation), dz = Math.cos(rotation);
  const x = middle - dx * 19.75, z = middle - dz * 19.75;
  const troops = [];
  function place(wing, kind, across, forward) {
    const u = spawn(s, kind, side, x + dx * forward - dz * across, z + dz * forward + dx * across);
    u.wing = wing;
    u.rotation = rotation;
    u.focus = null;
    u.order = { type: 'hold' };
    troops.push(u);
  }
  // Three battalions of six files. Gaps between blocks leave lanes for the
  // reserve and separate the armored front from the two scout spearheads.
  for (let row = 0; row < 14; row++) {
    const wing = row < 10 ? 'center' : 'support';
    const kind = row === 0 ? 8 : row < 3 || row === 10 ? 3 : row < 10 ? 5 : 4;
    const forward = row < 3 ? 6.5 - 1.04 * row : row < 10 ? 3.44 - 0.86 * (row - 3) : -4.1 - 1.06 * (row - 10);
    for (let col = 0; col < 18; col++) {
      const across = (col - 8.5) * 1.02 + (Math.floor(col / 6) - 1) * 0.52;
      place(wing, kind, across, forward);
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 12; row++) {
      for (let col = -3; col <= 3; col++) {
        const forward = 5.15 - row * 0.83 - Math.abs(col) * 0.34;
        place(sign < 0 ? 'left' : 'right', row < 4 ? 1 : 5, sign * (13 + col * 0.84), forward);
      }
    }
  }
  const home = { x: mean(troops, 'x'), z: mean(troops, 'z') };
  s.armies.push({ side, rotation, home, ...home, count: troops.length, kills: 0, defeated: false });
  if (side === s.player) return;
  // Both flanks attack their opposing wing. Recon hooks round the outside
  // to the gun line, while the center takes the crossroads under covering fire.
  for (const u of troops) {
    const sign = u.wing === 'left' ? -1 : u.wing === 'right' ? 1 : 0;
    const heading = rotation - sign * (u.kind === 1 ? 1.05 : 0.55);
    const run = u.kind === 1 ? 13 : 10;
    u.order = {
      type: 'charge',
      x: u.x + run * Math.sin(heading),
      z: u.z + run * Math.cos(heading),
      until: Math.ceil(run / (stats(u).speed * DT)),
    };
  }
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
  const count = units.length;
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
  units.sort((a, b) => ahead(b) - ahead(a));
  const width = Math.ceil(Math.sqrt(count) * (formation === 'column' ? 0.58 : 1.55));
  const slots = [];
  for (let row = 0; slots.length < count; row++) {
    const n = formation === 'wedge' ? 1 + 2 * row : width;
    const members = units.slice(slots.length, slots.length + n).sort((a, b) => across(a) - across(b));
    for (const [col, u] of members.entries()) {
      const lateral = col - (members.length - 1) / 2;
      slots.push({ unit: u, x: -1.06 * (row * dx + lateral * dz), z: 1.06 * (lateral * dx - row * dz) });
    }
  }
  for (const key of ['x', 'z']) {
    const offsets = slots.map((p) => p[key]);
    const offset = Math.max(0.5 - Math.min(...offsets),
      Math.min(SIZE - 0.5 - Math.max(...offsets), goal[key] - mean(slots, key)));
    for (const p of slots) p[key] += offset;
  }
  if (previewOnly) return slots.map(({ x, z }) => ({ x, z }));
  // Trading two destinations with a negative dot product shortens the sum
  // of squared trips. Untangle crossing files before the first rank sets off.
  for (let pass = 0; pass < 5; pass++) {
    let changed = false;
    for (let i = 0; i < slots.length; i++) {
      const a = slots[i];
      for (let j = i + 1; j < slots.length; j++) {
        const b = slots[j];
        if ((a.x - b.x) * (a.unit.x - b.unit.x) + (a.z - b.z) * (a.unit.z - b.unit.z) >= -1e-6) continue;
        const swap = a.unit;
        a.unit = b.unit;
        b.unit = swap;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return slots.map(({ unit, x, z }) => ({ id: unit.id, x, z, rotation }));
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
      contacts: new Int16Array(pitch * pitch),
      next: new Int16Array(s.nextId),
      live: new Array(s.nextId),
      goals: new Array(s.nextId),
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

function acquire({ heads, next, live }, u, reach) {
  const x = Math.floor(u.x / cell), z = Math.floor(u.z / cell);
  const limit = Math.min(stride - 1, Math.ceil(reach / cell));
  let best, nearest = reach * reach;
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
            if (d <= nearest) {
              best = v;
              nearest = d;
            }
          }
        }
      }
    }
  }
  return best;
}

function intent(s, f, u) {
  const { range, period } = stats(u);
  u.cooldown = Math.max(0, u.cooldown - DT);
  let order = u.order;
  if (order.type === 'charge' && s.tick > order.until) order = u.order = { type: 'charge' };
  if (order.type === 'move' || order.type === 'formation' || order.type === 'rally') return order;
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
    if ((u.focus === undefined || (s.tick + u.id) % 5 === 0) && (!enemy || distance2(u, enemy) > range * range)) {
      const reach = held ? range : order.x == null ? Infinity : range + 1.5;
      enemy = acquire(f, u, reach);
    }
  }
  u.focus = enemy?.id ?? null;
  if (!enemy) return order.x == null ? null : order;
  if (distance2(u, enemy) > range * range) return held ? null : enemy;
  if (u.cooldown < 1e-8) {
    s.shots.push([u.id, enemy.id]);
    u.cooldown = period;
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
  contacts.fill(0);
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const index = (Math.floor(u.z) + 1) * pitch + Math.floor(u.x) + 1;
    const stationary = pinned(u, s.tick);
    const radius = STATS[u.kind].radius;
    for (let row = index - pitch; row <= index + pitch; row += pitch) {
      for (let i = row - 1; i <= row + 1; i++) {
        for (let id = contacts[i]; id; id = next[id]) {
          const v = live[id];
          const dx = u.x - v.x, dz = u.z - v.z;
          // Files in the same maneuver close ranks while passing, then
          // resume normal clearance as soon as they reach their slots.
          const together = u.side === v.side && u.order.rotation != null && u.order.until === v.order.until;
          const gap = together ? 0.54 : radius + STATS[v.kind].radius;
          const d2 = dx * dx + dz * dz;
          if (d2 >= gap * gap) continue;
          const fixed = pinned(v, s.tick);
          if (fixed && stationary) continue;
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
    v.hp = Math.max(0, v.hp - Math.round(stats(u).damage * armor * 0.4));
    if (v.side === s.player) s.lastAlarm = s.time;
    if (!v.hp) s.armies[u.side].kills++;
  }
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const goal = f.goals[u.id];
    if (goal && goal.hp !== 0) march(u, goal, s.tick);
    if (u.focus && !f.live[u.focus]?.hp) u.focus = null;
  }
  separate(s, f);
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
