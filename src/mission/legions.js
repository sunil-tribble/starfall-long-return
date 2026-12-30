// An open-field battle. All combatants deploy at once and keep their campaign
// identities, footprints, weapon ranges and weapons. Formation and supply change combat effectiveness.
import { DT, STATS, find, spawn, stats } from './state.js?v=647e29fe6239';
import { contactBytes } from './legion-contacts.js?v=8f2e136e19c5';

export const GRAND_SIZE = 576;
export const ARMY_SIZE = 50000;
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
function openingCharge(u, start = 0) {
  const { wing, section, wave } = u;
  let turn, bend;
  if (wing === 'air') {
    // Fighters fan out while their bombers split off across the center.
    // Each chevron banks as a squadron, trailing flights reverse the turn.
    const sweep = (section % 3 - 1) * 0.12;
    turn = [0.34, -0.24, -0.05, 0.48, -0.27][wave] + sweep - (u.kind === 7 ? 0.29 : 0);
    bend = [0.22, -0.34, 0.31, -0.23, 0.19][wave] - sweep;
  } else if (wing === 'center') {
    turn = [0, 0.12, 0.23][section];
    bend = [0, 0.09, -0.19][section];
  } else if (wing === 'fleet') {
    turn = section === 3 ? 0.32 : 0.13 * section;
    bend = section === 3 ? -0.24 : -0.08;
  } else if (wing === 'support') {
    turn = 0.07 * section;
    bend = section % 2 ? 0.14 : -0.14;
  } else {
    turn = [0.72, 0.98, 0.45, 0.67][section];
    bend = [0.48, 0.56, 0.26, -0.09][section];
  }
  // Serein outriders wrap the flanks while the core advances with the
  // artillery. Save their sprint for closing on exposed targets.
  if (u.faction === 1 && (wing === 'left' || wing === 'right')) {
    turn += 0.14;
    bend += 0.22;
  }
  const heading = u.rotation - u.lane * turn;
  const run = wing === 'fleet' || wing === 'support' ? 154 : u.kind === 1 ? 112 : 96;
  // Infantry pace the armored front, escorts stay within battleship cover.
  const lead = wing === 'center' ? 8 : u.kind === 11 ? 9 : u.kind;
  const speed = wing === 'center' || wing === 'support' ? STATS[lead].speed : stats({ kind: lead, faction: u.faction }).speed;
  const delay = wave * 1.3 + [0, 1.8, 0.5, 0.8][section % 4];
  return {
    type: 'charge',
    x: clamp(u.x + run * Math.sin(heading)),
    z: clamp(u.z + run * Math.cos(heading)),
    bend: bend * u.lane,
    gather: 0.13 * wave,
    ramp: (1 + delay * 2) / DT,
    start,
    until: start + Math.ceil((run / speed + delay) / DT),
  };
}

function deploy(s, side) {
  const rotation = [2, -2, 0][side] * Math.PI / 3;
  const dx = Math.sin(rotation), dz = Math.cos(rotation);
  const troops = [];
  function place(wing, kind, across, depth, wave, section, lane = across) {
    const u = spawn(s, kind, side, middle - dx * depth - dz * across, middle - dz * depth + dx * across);
    u.wing = wing;
    u.lane = Math.sign(lane);
    u.wave = wave;
    u.section = section;
    u.rotation = rotation;
    u.order = side === s.player ? hold : openingCharge(u);
    troops.push(u);
  }
  // Five armored battalions cover the crossroads. Heavy armor breaks
  // the line, with assault units, infantry and batteries in depth.
  for (let row = 0; row < 100; row++) {
    const depth = row < 20 ? 79 + row * 1.07 : 101 + (row - 20) * 0.78 + Math.floor((row - 20) / 20) * 1.14;
    for (let col = 0; col < 150; col++) {
      const block = Math.floor(col / 30) - 2;
      const across = (col - 74.5) * 1.03 + block * 1.55;
      const bow = Math.abs(block) * 2.4 + Math.abs(col % 30 - 14.5) * 0.24;
      const heavy = row < 6 || (row === 6 && col % 3 !== 1);
      place('center', heavy ? 8 : row < 20 ? 3 : 5, across, depth + bow, Math.floor(row / 20), Math.abs(block), block);
    }
  }
  for (let row = 0; row < 60; row++) {
    for (let col = 0; col < 110; col++) {
      const block = Math.floor(col / 11) - 4.5, section = Math.floor(Math.abs(block));
      const across = (col - 54.5) * 1.06 + block * 1.25;
      const depth = 177 + row * 1.06 + Math.floor(row / 15) * 1.4 + [2, 6, 0, 4, 1][section];
      place('support', row < 10 ? 3 : 4, across, depth, Math.floor(row / 15), section);
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 96; row++) {
      for (let col = 0; col < 75; col++) {
        const across = 86 + col * 0.75 + Math.floor(col / 25) * 1.12;
        const section = col < 25 ? Math.floor(col / 13) : 1 + Math.floor(col / 25);
        const depth = 126 + row * 0.74 + Math.floor(row / 20) * 1.3 + Math.abs(col % 25 - 12) * 0.34;
        const bow = [0, 1.8, 5.7, 1.4][section];
        place(sign < 0 ? 'left' : 'right', col < 25 ? 1 : 5, sign * across, depth + bow, Math.floor(row / 20), section);
      }
    }
  }
  // Five nested chevrons. Alternate squadrons trail in the gaps.
  for (let echelon = 0; echelon < 5; echelon++) {
    for (let squad = -25; squad < 25; squad++) {
      const lane = squad + 0.5 + (echelon === 1 ? 0.5 : echelon === 3 ? -0.5 : 0);
      const start = 52 + Math.abs(lane) * 2.9 + echelon * 10.2;
      for (let row = 0; row < 8; row++) {
        for (let col = -2; col <= 2; col++) {
          place('air', row < 5 ? 2 : 7, lane * 5.55 + col, start + row * 0.97 + Math.abs(col) * 0.31, echelon, Math.floor(Math.abs(lane)), lane);
        }
      }
    }
  }
  // Two forward strike groups cover the flanks. The carrier group
  // follows the air columns and arrives in a later wave.
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 40; row++) {
      const escort = row < 20;
      const depth = escort ? 128 + row * 1.25 : 154 + (row - 20) * 2.15;
      for (let col = 0; col < (escort ? 20 : 15); col++) {
        const across = col * (escort ? 1.48 : 2.15);
        place('fleet', escort ? 11 : 9, sign * (150 + across), depth + across * 0.5, 0, 3);
      }
    }
  }
  for (let row = 0; row < 38; row++) {
    const kind = row < 20 ? 11 : row < 28 ? 9 : 13;
    const count = row < 20 ? 85 : 50;
    const depth = row < 20 ? 107 + row * 1.25 : 134 + (row - 20) * 2.15;
    for (let col = 0; col < count; col++) {
      const block = Math.floor(col / (count / 5)) - 2;
      const across = (col - (count - 1) / 2) * (row < 20 ? 1.62 : 2.15) + block * 0.9;
      place('fleet', kind, across, depth + Math.abs(across) * 0.5, Math.abs(block), Math.abs(block));
    }
  }
  const home = { x: mean(troops, 'x'), z: mean(troops, 'z') };
  s.armies.push({ side, rotation, home, ...home, count: troops.length, kills: 0, defeated: false });
}

export function createLegions(player = 0, factions = [0, 1, 2]) {
  if (![0, 1, 2].includes(player)) throw Error('Choose an army to command.');
  if (factions.length !== 3 || ![0, 1, 2].every((side) => factions.includes(side)))
    throw Error('Choose three different factions.');
  const s = {
    mode: 'legions', size: GRAND_SIZE, player, factions, mission: 1, duration: Number.MAX_SAFE_INTEGER,
    tick: 0, time: 0, nextId: 1, lastAlarm: -60, result: null,
    units: [], armies: [], events: [], shots: [], losses: [0, 0, 0], nodes: [],
  };
  for (let side = 0; side < factions.length; side++) deploy(s, side);
  return s;
}

function selected(s, ids) {
  // The worker receives packed ids. Mark them directly instead of
  // building a hash table for up to 50,000 entries on every order.
  const marks = ids instanceof Uint32Array ? new Uint8Array(s.nextId) : null;
  if (marks) for (const id of ids) marks[id] = 1;
  const set = marks || ids instanceof Set ? ids : new Set(ids);
  // Deployments stay in side order even when casualties are compacted.
  const group = [];
  for (const u of s.units) {
    if (u.side > s.player) break;
    if (u.side === s.player && u.hp > 0 && (marks ? marks[u.id] : set.has(u.id))) group.push(u);
  }
  return group;
}

// The preview and the actual march use exactly the same slots. Rotate about
// the selection's centroid and slide the entire block clear of map edges.
function layout(army, units, cmd, previewOnly = false, slots = []) {
  const { type, formation = 'line' } = cmd;
  const groups = [[], [], []];
  let x = 0, z = 0;
  for (const u of units) {
    x += u.x;
    z += u.z;
    groups[layer(u)].push(u);
  }
  const center = { x: x / units.length, z: z / units.length };
  const goal = type === 'formation' ? center : type === 'rally' ? army.home : cmd;
  if (!Number.isFinite(goal.x) || !Number.isFinite(goal.z)) return [];
  const rotation = cmd.rotation ?? (type === 'rally' || distance2(center, goal) < 0.01
    ? army.rotation : Math.atan2(goal.x - center.x, goal.z - center.z));
  if (!Number.isFinite(rotation) || !formations.includes(formation)) return [];
  const dx = Math.sin(rotation), dz = Math.cos(rotation);
  const ahead = (u) => u.x * dx + u.z * dz;
  const across = (u) => u.z * dx - u.x * dz;
  let lowX = Infinity, highX = -Infinity, lowZ = Infinity, highZ = -Infinity;
  let sumX = 0, sumZ = 0, used = 0;
  for (const [i, group] of groups.entries()) {
    if (!group.length) continue;
    const pitch = [1.04, 1.02, 2.1][i];
    const width = Math.ceil(Math.sqrt(group.length) * (formation === 'column' ? 0.7 : 1.55));
    const base = used;
    let rowSum = 0;
    // The HUD projects the ground rank at one height, so only the air
    // and fleet slots need exact hull assignments during a pointer drag.
    const assign = previewOnly !== 'project' || i !== 0;
    if (assign) group.sort((a, b) => ahead(b) - ahead(a));
    for (let row = 0; used - base < group.length; row++) {
      const start = used - base;
      const n = Math.min(group.length - start, formation === 'wedge' ? 1 + 2 * row : width);
      const members = assign ? group.slice(start, start + n).sort((a, b) => across(a) - across(b)) : null;
      rowSum += row * n;
      for (let col = 0; col < n; col++) {
        const { id, kind } = members ? members[col] : group[start + col];
        const x = col - (n - 1) / 2;
        if (previewOnly) {
          const slot = slots[used] ??= { x, z: row, kind };
          slot.x = x;
          slot.z = row;
          slot.kind = kind;
        } else {
          slots[used] = { x, z: row, kind, id, rotation };
        }
        used++;
      }
    }
    // Keep the fighters in front of the fleet. Gather bounds while
    // rotating so pointer previews only traverse the entire block once more.
    const centerRow = rowSum / group.length + [0, 1, -1][i] * Math.sqrt(group.length) * 0.55;
    for (let j = base; j < used; j++) {
      const slot = slots[j], depth = slot.z - centerRow, lateral = slot.x;
      slot.x = -pitch * (depth * dx + lateral * dz);
      slot.z = pitch * (lateral * dx - depth * dz);
      lowX = Math.min(lowX, slot.x);
      highX = Math.max(highX, slot.x);
      lowZ = Math.min(lowZ, slot.z);
      highZ = Math.max(highZ, slot.z);
      sumX += slot.x;
      sumZ += slot.z;
    }
  }
  slots.length = used;
  const offset = (low, high, target, sum) => Math.max(0.5 - low, Math.min(GRAND_SIZE - 0.5 - high, target - sum / used));
  const ox = offset(lowX, highX, goal.x, sumX), oz = offset(lowZ, highZ, goal.z, sumZ);
  for (const slot of slots) {
    slot.x += ox;
    slot.z += oz;
  }
  return slots;
}

export function legionSlots(s, ids, cmd, previewOnly = false) {
  const units = selected(s, ids);
  return units.length ? layout(s.armies[s.player], units, cmd, previewOnly) : [];
}

// Pointer aiming already tracks a dense selection of living allies.
// The HUD consumes points immediately. Only the next drag may reuse them.
const previews = new WeakMap();
export function legionPreview(s, chosen, cmd) {
  let slots = previews.get(s);
  if (!slots) previews.set(s, slots = []);
  return chosen.length ? layout(s.armies[s.player], chosen, cmd, 'project', slots) : [];
}

export function legionOrder(s, ids, cmd, record) {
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
    else if (type === 'charge') {
      // Unreleased ranks start their own clock, including when other wings
      // have already made contact. Repeating Charge never skips the roll-out.
      if (u.order.type === 'charge') continue;
      const parked = u.order.type === 'hold' && (u.x - u.ox) ** 2 + (u.z - u.oz) ** 2 < 1;
      u.order = !s.tick || parked ? openingCharge(u, s.tick) : charge;
    } else u.order = type === 'hold' ? hold : { type, target: cmd.target };
    u.focus = undefined;
    u.pass = null;
    record?.(u);
  }
  return null;
}

// Keep scratch outside battle state. The broad grid indexes enemies by side,
// the fine grid resolves contact once per pair. Zero is the empty link since
// campaign unit ids start at one and this mode has no reinforcements.
const frames = new WeakMap();
// One occupancy word covers a row of 32 pursuit zones. Subdivide each
// into nine cells to keep individual target scans local in dense ranks.
const stride = 96, cell = GRAND_SIZE / stride, area = stride * stride;
const zones = 32, zoneWidth = GRAND_SIZE / zones;

// One instance per battle. Only the numerical simulation instantiates it.
// Hull fields and flags mirror tools/crossfire/legion-contacts.cpp.
const PINNED = 1, ROTATING = 2, CHARGING = 4, ARRIVED = 8;
let contactModule;
function contacts(size) {
  contactModule ??= new WebAssembly.Module(Uint8Array.from(atob(contactBytes), (c) => c.charCodeAt(0)));
  const { memory, __heap_base, collisions } = new WebAssembly.Instance(contactModule).exports;
  const offset = __heap_base.value;
  // Each entry needs a 64-byte hull, 12 bytes of cell data and initially two
  // 8-byte pairs. A dense pileup may grow memory and detach both views.
  const pages = Math.ceil((offset + size * (64 + 12 + 16) - memory.buffer.byteLength) / 65536);
  if (pages > 0) memory.grow(pages);
  const grid = {
    run(count, tick) {
      collisions(count, tick);
      if (grid.data.buffer !== memory.buffer) refresh();
    },
  };
  function refresh() {
    grid.data = new Float64Array(memory.buffer, offset, 8 * size);
    grid.ids = new Uint32Array(memory.buffer, offset, 16 * size);
  }
  refresh();
  return grid;
}

function frameFor(s) {
  let f = frames.get(s);
  if (!f) {
    f = {
      supply: new Uint8Array(area),
      pack: new Uint8Array(s.nextId),
      heads: new Uint32Array(area * s.factions.length),
      targetOffsets: new Uint32Array(area * s.factions.length),
      rows: new Uint32Array(zones * s.factions.length),
      guides: new Uint32Array(zones * zones * s.factions.length),
      pursuit: new Uint32Array(zones * zones * s.factions.length),
      contacts: contacts(s.nextId),
      scans: new Uint32Array(s.nextId),
      // Zone addresses are 1..3072; roster IDs stay in the 32-bit scans list.
      scanZones: new Uint16Array(s.nextId),
      danger: new Uint32Array(zones * s.factions.length),
      next: new Uint32Array(s.nextId),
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
    backup ??= new Uint32Array(pursuit.length);
    backup.set(pursuit);
  }
  return backup;
}

// Watch where formations move, never which orders a rival issued. Sample
// every sixteenth unit once per second. Measure net progress toward the
// center from deployment so a sideways regroup does not signal a raid.
function assessWings(s) {
  const reports = s.armies.map(({ rotation }) => ({
    dx: Math.sin(rotation), dz: Math.cos(rotation), left: 0, right: 0, center: 0, support: 0,
  }));
  for (let i = 0; i < s.units.length; i += 16) {
    const u = s.units[i];
    if (u.wing !== 'left' && u.wing !== 'right' && u.wing !== 'center' && u.wing !== 'support') continue;
    const r = reports[u.side];
    if ((u.x - u.ox) * r.dx + (u.z - u.oz) * r.dz >= .5) r[u.wing] += 16;
  }
  // Half a flank (or a battery of similar size) can draw a charge
  // before the first 3,000-strong center wave commits. Screen just
  // the approach. Once the armies meet, local contact takes over.
  const raid = r => r.center < 3000 && Math.max(r.left, r.right, r.support) >= 3600;
  const single = r => (r.left >= 3600) !== (r.right >= 3600);
  for (const a of s.armies) {
    if (a.side === s.player) continue;
    const left = reports[(a.side + 2) % 3], right = reports[(a.side + 1) % 3];
    const fromLeft = s.time < 30 && raid(left), fromRight = s.time < 30 && raid(right);
    // Keep reserves in formation through the first air pass. A feint
    // must not draw the entire army out while interceptors are en route.
    if (a.screen && s.time < 16) continue;
    a.screen = fromLeft || fromRight;
    a.exposed = fromLeft && single(left) && left.right >= 3600 ? -1 :
      fromRight && single(right) && right.left >= 3600 ? 1 : 0;
  }
}

function snapshot(s) {
  if (s.time >= 2 && s.time <= 30 && s.tick % 20 === 0) assessWings(s);
  const f = frameFor(s);
  const { heads, rows, next, live, guides } = f;
  guides.fill(0);
  heads.fill(0);
  f.targetOffsets.fill(0);
  f.targetEnd = 1;
  f.supply.fill(0);
  f.pack.fill(0);
  rows.fill(0);
  // Unengaged reserves should not all run down the smallest formation
  // while a much stronger third army takes their flank. Rank only public
  // survivor counts. Nearby threats and explicit targets still come first.
  let largest = 0, second = 0, leader = -1;
  for (const { side, count } of s.armies) {
    if (count > largest) {
      second = largest;
      largest = count;
      leader = side;
    } else if (count > second) second = count;
  }
  // Early in the battle a fresh army can wait for both rivals to
  // bleed each other out long before a 20% lead becomes possible.
  const losses = ARMY_SIZE - second;
  const fresh = losses >= ARMY_SIZE * 0.1 && ARMY_SIZE - largest < losses * 0.6;
  const dominant = largest > second * 1.2;
  f.threat = (fresh || dominant) && s.armies.every((a) => a.count) ? leader : -1;
  f.threatWeight = dominant ? 0.25 : 0.6;
  if (s.tick % 20 === 0) f.pursuit.fill(0);
  live.fill(null);
  let scans = 0;
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const row = u.side * stride + Math.floor(u.z / cell), col = Math.floor(u.x / cell);
    const band = Math.floor(row / 3), zone = Math.floor(col / 3);
    rows[band] |= 1 << zone;
    guides[band * zones + zone] = u.id;
    const i = row * stride + col;
    if (u.faction === 0 && (u.kind === 4 || u.kind === 8 || u.kind === 9 || u.kind === 13)) {
      f.supply[i % area] = 1;
    }
    next[u.id] = heads[i];
    heads[i] = u.id;
    const id = u.id;
    live[id] = u;
    // Divert reserves before the empty-neighborhood scan shortcut. Each
    // file releases on its own scan tick over a two-second interval.
    if (f.threat >= 0 && u.side !== f.threat && u.order.ramp && (s.tick + id) % 40 === 0 &&
        (u.wing === 'fleet' || u.wing === 'support' || u.wave >= 2)) u.order = charge;
    // A free file with no lock or cooldown can continue its present
    // order between scans. New player commands force an immediate scan.
    if (u.focus === null && !u.cooldown && (u.order.type === 'hold' || (u.order.ramp && s.tick <= u.order.until))) {
      f.goals[id] = u.order.ramp ? u.order : null;
      if ((s.tick + id) % 5) continue;
      f.scanZones[scans] = 1 + band * zones + zone;
    } else {
      f.scanZones[scans] = 0;
    }
    f.scans[scans++] = id;
  }
  // Even the longest siege reach (7.2 * 1.08 + 1.5) is below one
  // zoneWidth. An empty 3x3 neighborhood rules out every weapon lock.
  for (let side = 0; side < 3; side++) {
    const first = ((side + 1) % 3) * zones, second = ((side + 2) % 3) * zones;
    for (let row = 0; row < zones; row++) {
      const a = first + row, b = second + row;
      const bits = rows[a] | rows[b] | rows[a - 1] | rows[b - 1] | rows[a + 1] | rows[b + 1];
      f.danger[side * zones + row] = bits | (bits << 1) | (bits >>> 1);
    }
  }
  f.scanCount = scans;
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
function pursuitTarget({ guides, rows, live, pursuit, threat, threatWeight }, u) {
  const x = Math.floor(u.x / zoneWidth), z = Math.floor(u.z / zoneWidth);
  const origin = u.side * zones * zones + z * zones + x;
  const guide = live[pursuit[origin]];
  if (guide) return guide;
  let nearest = Infinity, tie = Infinity, id = 0;
  for (let side = 0; side < 3; side++) {
    if (side === u.side) continue;
    const weight = side === threat ? threatWeight : 1;
    for (let j = 0; j < zones; j++) {
      const dz2 = (j - z) ** 2 * weight;
      if (dz2 > nearest) continue;
      const row = side * zones + j;
      for (let bits = rows[row]; bits; bits &= bits - 1) {
        const i = 31 - Math.clz32(bits & -bits);
        const d = (i - x) ** 2 * weight + dz2;
        if (d > nearest) continue;
        // Break equally distant zone ties by actual guide distance. Always
        // taking the first zone made both rivals converge on the same seat.
        const candidate = guides[row * zones + i];
        const travel = distance2(u, live[candidate]) * weight;
        if (d === nearest && travel >= tie) continue;
        nearest = d;
        tie = travel;
        id = candidate;
      }
    }
  }
  pursuit[origin] = id;
  return live[id];
}

// Only pack enemy cells reached by a scan. Their linked order breaks ties.
// Until the march stages hulls, the contact buffer is free. Each target
// takes four doubles plus at most one cell boundary, within eight per hull.
function packTargets(f, key, first) {
  const { live, next, contacts: { data } } = f;
  const start = f.targetEnd;
  let p = start + 1;
  for (let id = first; id; id = next[id]) {
    const u = live[id];
    data[p++] = u.x;
    data[p++] = u.z;
    data[p++] = u.kind;
    data[p++] = id;
  }
  data[start] = p;
  f.targetEnd = p;
  f.targetOffsets[key] = start;
  return start;
}

function acquire(f, u, reach, range2) {
  const { heads, live, rows, targetOffsets, contacts: { data } } = f;
  const { x, z } = u;
  const west = Math.max(0, Math.floor((x - reach) / cell));
  const east = Math.min(stride - 1, Math.floor((x + reach) / cell));
  const north = Math.max(0, Math.floor((z - reach) / cell));
  const south = Math.min(stride - 1, Math.floor((z + reach) / cell));
  const penalty = priority[u.kind];
  const mask = (-1 << Math.floor(west / 3)) & (-1 >>> (31 - Math.floor(east / 3)));
  let best = 0, score = Infinity, nearest = reach * reach;
  for (let side = 0; side < 3; side++) {
    if (side === u.side) continue;
    const z0 = side * zones + Math.floor(north / 3);
    if (!((rows[z0] | rows[z0 + 1] | rows[z0 + 2]) & mask)) continue;
    for (let row = side * stride + north; row <= side * stride + south; row++) {
      for (let col = west; col <= east; col++) {
        const key = row * stride + col, first = heads[key];
        if (!first) continue;
        const dx = Math.max(col * cell - x, x - (col + 1) * cell, 0);
        const top = (row - side * stride) * cell;
        const dz = Math.max(top - z, z - top - cell, 0);
        if (dx * dx + dz * dz > nearest) continue;
        const start = targetOffsets[key] || packTargets(f, key, first), end = data[start];
        for (let p = start + 1; p < end; p += 4) {
          const d = (x - data[p]) ** 2 + (z - data[p + 1]) ** 2;
          if (d > nearest) continue;
          const cost = d + (penalty[data[p + 2]] + (d > range2 ? 1 : 0)) * range2;
          if (cost >= score) continue;
          best = data[p + 3];
          score = cost;
          nearest = Math.min(nearest, cost);
        }
      }
    }
  }
  return best ? live[best] : undefined;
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

// Check only at reload or on a regeneration pulse. Keep all derived
// formation state in the current snapshot so a worker rewind is exact.
function supplied(f, u) {
  const x = Math.floor(u.x / cell), z = Math.floor(u.z / cell);
  for (let row = Math.max(0, z - 1); row <= Math.min(stride - 1, z + 1); row++) {
    for (let col = Math.max(0, x - 1); col <= Math.min(stride - 1, x + 1); col++) {
      if (f.supply[row * stride + col]) return true;
    }
  }
  return false;
}

function inPack(f, u) {
  const x = Math.floor(u.x / cell), z = Math.floor(u.z / cell);
  for (let row = Math.max(0, z - 1); row <= Math.min(stride - 1, z + 1); row++) {
    for (let col = Math.max(0, x - 1); col <= Math.min(stride - 1, x + 1); col++) {
      for (let id = f.heads[u.side * area + row * stride + col]; id; id = f.next[id]) {
        if (id !== u.id && distance2(u, f.live[id]) <= 25) return true;
      }
    }
  }
  return false;
}

// Oruun shields are vulnerable to a pincer by one army. An unrelated
// rival behind the defender cannot complete the attacker's crossfire.
function outflanked(f, u, v) {
  const dx = v.x - u.x, dz = v.z - u.z;
  const left = Math.max(0, Math.floor((v.x - 5) / cell));
  const right = Math.min(stride - 1, Math.floor((v.x + 5) / cell));
  const top = Math.max(0, Math.floor((v.z - 5) / cell));
  const bottom = Math.min(stride - 1, Math.floor((v.z + 5) / cell));
  for (let z = top; z <= bottom; z++) {
    for (let x = left; x <= right; x++) {
      const farX = (x + (dx > 0)) * cell, farZ = (z + (dz > 0)) * cell;
      if ((farX - v.x) * dx + (farZ - v.z) * dz <= 0) continue;
      for (let id = f.heads[u.side * area + z * stride + x]; id; id = f.next[id]) {
        const w = f.live[id];
        // Require a full tile behind the defender along the shot axis.
        // Compare projections squared to avoid normalizing every attack.
        const dot = (w.x - v.x) * dx + (w.z - v.z) * dz;
        if (dot > 0 && dot * dot >= dx * dx + dz * dz && distance2(w, v) <= 25) return true;
      }
    }
  }
  return false;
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
    if (u.faction === 1 && f.pack[enemy.id] < 2) f.pack[enemy.id]++;
    u.cooldown = u.faction === 0 && !supplied(f, u) ? period + (STATS[u.kind].air ? 2 : 1) * DT : period;
    if (!held && (u.kind === 7 || (u.kind === 2 && !STATS[enemy.kind].air))) {
      // Split alternate files into opposite banks on the way out, leaving
      // a firing lane for the rest of the squadron.
      const bank = (u.id % 2 ? 1 : -1) * (u.kind === 7 ? 0.82 : 1.2);
      u.pass = { x: 3 * enemy.x - 2 * u.x, z: 3 * enemy.z - 2 * u.z, bank };
      return u.pass;
    }
    u.pass = null;
  }
  if (!held && (u.kind === 2 || u.kind === 9)) {
    // Fighters turn tightly around their quarry. Capitals present a
    // broadside and wheel together along the edge of their gun range.
    const turn = f.turns[u.id] ??= {};
    const dx = enemy.x - u.x, dz = enemy.z - u.z;
    const radial = Math.sqrt(d2) - (u.kind === 9 ? 0.87 : 0.65) * range;
    const bank = u.kind === 9 ? u.lane : u.id % 2 ? 1 : -1;
    turn.x = u.x + radial * dx - bank * dz;
    turn.z = u.z + radial * dz + bank * dx;
    return turn;
  }
  return null;
}

// Give a newly parked file half a second to settle clear of existing
// defenders. Pinning on the arrival tick can lock two hulls together.
const pinned = (u, tick) => u.order.type === 'hold' && (u.order.pin ?? 0) <= tick;

function march(u, goal, tick, arrival, army) {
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
        const early = remaining / (goal.until - goal.start);
        bend = goal.bend * early;
        // Keep the main line behind the screen. Reinforce the exposed
        // flank with an extra flight. Local locks still take priority.
        if (army.screen) {
          if (u.wing === 'center') return;
          // Oruun can cover the approaches at range. The lead escorts
          // advance with the screen while the capital ships wait.
          if (u.wing === 'fleet' && !(u.faction === 2 && u.kind === 11 && u.wave === 0)) return;
          if (u.wing === 'air' && u.wave >= (army.exposed && u.lane === army.exposed ? 3 : 2)) return;
        }
        // A smooth rolling start carries through each company in turn.
        const t = Math.min(1, (tick - goal.start) / goal.ramp);
        pace *= (1 - goal.gather * early) * (0.22 + 0.78 * t * t * (3 - 2 * t));
      }
    } else if (goal === u.pass) bend = goal.bank * (1 - u.cooldown / stats(u).period);
    // Offset the heading, never the actual stride. The flank keeps its
    // speed through a turn and straightens onto its attack line.
    const stride = pace / (d * Math.sqrt(1 + bend * bend));
    u.x = clamp(u.x + (dx + dz * bend) * stride);
    u.z = clamp(u.z + (dz - dx * bend) * stride);
  }
}

export function stepLegions(s) {
  if (s.result) return;
  s.time = ++s.tick * DT;
  s.events = [];
  s.shots = [];
  const f = snapshot(s);
  f.arrival = { type: 'hold', pin: s.tick + 10 };
  for (let i = 0; i < f.scanCount; i++) {
    const zone = f.scanZones[i] - 1;
    if (zone >= 0 && !(f.danger[zone >>> 5] & (1 << (zone & 31)))) continue;
    const id = f.scans[i];
    f.goals[id] = intent(s, f, f.live[id]);
  }
  if (s.tick % 20 === 0) {
    for (const u of s.units) {
      if (u.faction === 1 && u.hp > 0 && u.hp < u.max && u.cooldown < 1e-8 && inPack(f, u)) {
        u.hp = Math.min(u.max, u.hp + Math.max(1, Math.round(u.max * 0.01)));
      }
    }
  }
  // Commit all volleys before anyone marches, so mutual kills and shot
  // endpoints agree with LiveFeed. Massed ranks fire at reduced strength.
  for (const [from, to] of s.shots) {
    const u = f.live[from], v = f.live[to];
    if (!v.hp) continue;
    const armor = v.kind === 8 ? u.kind === 3 ? 1.25 : 0.85 : 1;
    let impact = to === u.focus ? 1 : 0.4;
    if (u.faction === 1 && f.pack[to] >= 2 && to === u.focus) impact *= 1.1;
    if (v.faction === 2 && outflanked(f, u, v)) impact *= 1.06;
    v.hp = Math.max(0, v.hp - Math.round(stats(u).damage * armor * impact * 0.4));
    if (v.side === s.player) s.lastAlarm = s.time;
    if (!v.hp) s.armies[u.side].kills++;
  }
  // Staged in roster order, which determines collision and reserve order.
  // Positions and deadlines stay binary64. Index zero is the empty link.
  const { data, ids } = f.contacts;
  let active = 0;
  for (const u of s.units) {
    if (u.hp <= 0) continue;
    const goal = f.goals[u.id];
    if (goal && goal.hp !== 0) march(u, goal, s.tick, f.arrival, s.armies[u.side]);
    if (u.focus && !f.live[u.focus]?.hp) u.focus = null;
    const p = 8 * ++active;
    data[p] = u.x;
    data[p + 1] = u.z;
    data[p + 2] = STATS[u.kind].radius;
    data[p + 3] = u.order.until;
    data[p + 4] = u.ox;
    data[p + 5] = u.oz;
    ids[p * 2 + 12] = u.id;
    ids[p * 2 + 13] = layer(u);
    ids[p * 2 + 14] = u.side;
    ids[p * 2 + 15] = (pinned(u, s.tick) ? PINNED : 0) |
      (u.order.rotation != null ? ROTATING : 0) | (u.order.type === 'charge' ? CHARGING : 0);
  }
  f.contacts.run(active, s.tick);
  const positions = f.contacts.data, flags = f.contacts.ids;
  for (const a of s.armies) a.x = a.z = a.count = 0;
  // Deployment keeps each army together. Accumulate in roster order and
  // write back once per run, preserving partial sums for mixed rosters.
  const units = s.units;
  let n = 0;
  for (let i = 0; i < units.length;) {
    const side = units[i].side, army = s.armies[side], base = n;
    let x = army.x, z = army.z;
    do {
      const u = units[i++];
      if (u.hp <= 0) {
        s.events.push([1, u.id, u.x, u.z]);
        s.losses[side]++;
        continue;
      }
      const p = 8 * (n + 1);
      u.x = positions[p];
      u.z = positions[p + 1];
      if (flags[p * 2 + 15] & ARRIVED) u.order = f.arrival;
      x += u.x;
      z += u.z;
      units[n++] = u;
    } while (i < units.length && units[i].side === side);
    army.count += n - base;
    army.x = x;
    army.z = z;
  }
  units.length = n;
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
