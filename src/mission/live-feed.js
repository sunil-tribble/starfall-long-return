import { motionIndex, releaseMotionIndex } from '../field/motion.js?v=914b564e3aff';
import { DT, stats } from './state.js?v=647e29fe6239';
import { altitude, constructionScale, grandAltitude, modelKind } from '../armada/catalog.js?v=253a7bcc1355';

// Wrecks last 370 ticks. A wreck entering the camera late also needs the
// victim's previous pose window (another ten ticks) and our interpolation step.
const HISTORY = 384;
const centi = (v) => Math.round(100 * v);

const approach = (a, b, rate) => (a ?? 0) * (1 - rate) + b * rate;
const turnBy = (a, grand) => grand && Math.abs(a) < Math.PI ? a : Math.atan2(Math.sin(a), Math.cos(a));

function steer(u, previous, index, grand, pose = {}, shots, x = u.x, z = u.z, focus = u.focus) {
  const { kind, side } = u;
  // Base entrances face the command camera. Weapon platforms face the front.
  let yaw = previous?.yaw ?? (kind === 6 ? 0 : ((side ? -1 : 3) * Math.PI) / 4);
  const dx = x - (previous?.x ?? x),
    dz = z - (previous?.z ?? z);
  const hull = stats(u);
  const stride = hull.speed * DT;
  const distance = grand ? Math.sqrt(dx * dx + dz * dz) : Math.hypot(dx, dz);
  const speed = stride ? Math.min(1, distance / stride) : 0;
  const flyer = grand && hull.air;
  const light = kind === 2 || kind === 7;
  // Capital ships turn through a wider arc than escorts and squadrons.
  const rate = flyer
    ? light ? 6 : kind === 11 ? 3.8 : 2.2
    : kind === 3 || kind === 8 || kind === 9 ? 5 : 9;
  const step = DT * rate;
  // Separation nudges shouldn't spin a parked column. Follow the shortest
  // turn using the simulation clock, even if several ticks pass between draws.
  const moving = speed > 0.15;
  // At the loading apron, finish aligning the wrist lamps with the job
  // even when the last leg of the approach was a detour.
  const recipient = u.repairing && index.live.get(u.repairing);
  const working = recipient || (kind === 0 && (u.order?.phase === 'extract' || u.order?.phase === 'build'));
  if (moving || working) {
    const facing = recipient
      ? Math.atan2(recipient[3] / 100 - x, recipient[4] / 100 - z)
      : working ? Math.atan2(u.order.x - x, u.order.z - z) : Math.atan2(dx, dz);
    const turn = turnBy(facing - yaw, grand);
    yaw += Math.max(-step, Math.min(step, turn));
  }
  const aim = shots ? shots[u.id] : index.aim.get(u.id),
    target = focus && (grand ? index.live.target(focus) : index.live.get(focus));
  let bearing = moving ? yaw : (previous?.bearing ?? yaw);
  // A vertical shot has elevation but no new compass heading.
  if (aim) bearing = aim.bearing ?? bearing;
  else if (target && (target[3] !== centi(x) || target[4] !== centi(z)))
    bearing = Math.atan2(target[3] / 100 - x, target[4] / 100 - z);
  // Track the actual sky lane even between shots. Replay data only carries
  // the battleship elevation, while the campaign has six flight profiles.
  const lift = grand ? grandAltitude : altitude;
  const elevation = target
    ? 0.36 * (lift(target[1]) - lift(kind)) / lift(9)
    : aim?.elevation ?? 0;
  const fireAge = aim ? 0 : (previous?.fireAge ?? Infinity) + 1;
  // Hull-mounted rigs turn with their target while stationary.
  if (!moving && stride && hull.damage) {
    // An idle rank faces its assigned front until a target takes priority.
    if (!aim && !target) bearing = u.rotation ?? bearing;
    // A hovering capital ship can acquire a new bearing faster than it
    // can swing the hull. Keep its turn continuous through the last stride.
    yaw = flyer && previous ? yaw + Math.max(-step, Math.min(step, turnBy(bearing - yaw, grand))) : bearing;
  }
  const delta = yaw - (previous?.yaw ?? yaw);
  const turn = turnBy(delta, grand);
  const roll = moving && hull.air ? -(light ? 0.31 : 0.12) * Math.tanh(delta * 1.72) : 0;
  pose.x = x;
  pose.z = z;
  pose.yaw = yaw;
  pose.bank = flyer ? approach(previous?.bank, roll, light ? 0.48 : 0.3) : roll;
  pose.bearing = bearing;
  pose.elevation = elevation;
  pose.fireAge = fireAge;
  pose.speed = moving ? speed : 0;
  if (!stride) return pose;
  // Keep the odometer with the fixed-step pose. Counting rendered frames
  // would change a footfall after a camera cut, pause or off-screen march.
  pose.travel = (previous?.travel ?? 0) + (moving ? distance : 0);
  pose.corner = (previous?.corner ?? 0) + Math.abs(turn);
  const lean = flyer && !moving ? 0 : grand && Math.abs(turn) < 1e-9 ? turn * 4.5 : Math.tanh(turn * 4.5);
  pose.steer = approach(previous?.steer, lean, flyer && !light ? 0.25 : 0.38);
  pose.drive = approach(previous?.drive, pose.speed, moving ? 0.44 : 0.3);
  pose.work = grand ? 0 : approach(previous?.work, working ? 1 : 0, 0.32);
  // Integrate load transfer at the simulation rate. Releasing the drive
  // compresses the leading supports before the weaker return stroke.
  const load = previous?.load ?? 0;
  pose.velocity = 0.58 * (previous?.velocity ?? 0) + 0.66 * (pose.speed - (previous?.speed ?? 0)) - 0.24 * load;
  pose.load = load + pose.velocity;
  return pose;
}

// Grand Battle has a fixed roster and dense ids. A shared one-based
// row number keeps both lookups valid as casualties leave the formation.
class Ranks {
  constructor(order, size) {
    this.order = order;
    this.size = size;
  }

  has(id) {
    return !!this.order[id];
  }
}

// Both workers and the viewer share this layout. IDs, focus and dense
// one-based ranks all exceed 16 bits at full deployment.
const rankBytes = (size, nextId) => 32 * size + nextId * 4;

// Both worker hops clone the entire backing store. Retire oversized
// checkpoints geometrically as ranks thin. A rewind can restore casualties.
export function checkpointRanks(size, nextId, previous) {
  const bytes = rankBytes(size, nextId), old = previous?.coords.buffer;
  return actorBuffer(size, nextId, old && old.byteLength >= bytes && old.byteLength <= 1.5 * bytes
    ? old : new ArrayBuffer(bytes));
}

function actorBuffer(size, nextId, buffer = new ArrayBuffer(rankBytes(size, nextId))) {
  return {
    coords: new Float64Array(buffer, 0, 2 * size),
    details: new Uint32Array(buffer, 16 * size, 4 * size),
    order: new Uint32Array(buffer, 32 * size, nextId),
  };
}

// Grand Battle keeps exact positions alongside a compact row. The roster
// has no production or building progress. Orders may rotate the formation,
// so an authored heading change gets a fresh roster entry.
class Actors extends Ranks {
  constructor(s, previous, rows, packed, worker, changes) {
    const size = packed ? packed.coords.length / 2 : s.units.length;
    const data = actorBuffer(size, s.nextId, packed?.coords.buffer);
    super(data.order, size);
    this.coords = data.coords;
    this.details = data.details;
    this.roster = previous?.roster ?? new Array(s.nextId);
    this.rows = worker || packed ? null : rows ?? new Array(size);
    if (this.rows) this.rows.length = size;
    // A paused view can look up one actor indefinitely before the next tick.
    this.held = new Set();
    this.point = [0, 0, 0, 0, 0];
    // The stream reports all new orders and rotations. A normal tick
    // can decode the dense frame without chasing every simulation object.
    if (changes && previous) {
      for (const [id, , rotation] of changes) {
        const spec = this.roster[id];
        if (spec.rotation === rotation) continue;
        if (this.roster === previous.roster) this.roster = this.roster.slice();
        this.roster[id] = { ...spec, rotation };
      }
    }
    if (packed) {
      this.intact = packed.intact;
      if (!worker) this.cache = rows?.seen ? rows : { seen: new Uint8Array(size), rows: rows ?? new Array(size) };
      return;
    }
    for (let i = 0; i < size; i++) {
      const u = s.units[i], id = u.id;
      let spec = this.roster[id];
      if (!spec || spec.rotation !== u.rotation) {
        if (this.roster === previous?.roster) this.roster = this.roster.slice();
        this.roster[id] = spec = {
          id, kind: u.kind, side: u.side, faction: u.faction, max: Math.round(10 * u.max), rotation: u.rotation,
        };
      }
      this.order[id] = i + 1;
      this.coords[2 * i] = u.x;
      this.coords[2 * i + 1] = u.z;
      this.details[4 * i] = id;
      this.details[4 * i + 1] = Math.round(10 * u.hp);
      this.details[4 * i + 2] = u.focus ?? 0;
      if (worker) continue;
      const row = this.rows[i] ??= [0, 0, 0, 0, 0, 0, 0, 0];
      if (row[0] !== id) {
        row[0] = id;
        row[1] = spec.kind;
        row[2] = spec.side;
        row[6] = spec.max;
      }
      row[3] = centi(this.coords[2 * i]);
      row[4] = centi(this.coords[2 * i + 1]);
      row[5] = this.details[4 * i + 1];
      row[7] = this.details[4 * i + 3] & 3;
    }
  }

  // Draw rows are borrowed only for the current view. Keep snapshots
  // retained by shots and fallen actors separate when recycling a pass.
  release() {
    if (this.cache) {
      const cache = this.cache;
      this.cache = null;
      cache.seen.fill(0);
      return cache;
    }
    const rows = this.rows;
    if (!rows) return;
    for (const i of this.held) rows[i] = undefined;
    this.rows = this.held = null;
    return rows;
  }

  // Most ranks are marching or waiting with full armor and no lock.
  // Archive their exact coordinates, but only copy details for exceptions.
  // The order table still maps every id to a one-based coordinate pair.
  archive(indices, deployment) {
    const { coords, details, size, order, roster } = this;
    // Before first contact every id is its own rank. Keep one shared
    // deployment index and just one moving bit per full-health actor.
    if (this.intact) {
      const steps = this.steps = new Uint32Array(Math.ceil(size / 32));
      for (let i = 0; i < size; i++) steps[i >>> 5] |= details[4 * i + 3] << (i & 31);
      this.order = deployment;
      this.coords = coords.slice();
      this.details = new Uint32Array(0);
      this.march = size;
      return;
    }
    let active = 0, march = size, idle = 0;
    for (let i = 0, last = 0; i < size; ++i) {
      const id = details[4 * i];
      if (id <= last) return;
      last = id;
      if (details[4 * i + 1] !== roster[id].max || details[4 * i + 2] || details[4 * i + 3] > 1)
        indices[active++] = i;
      else if (details[4 * i + 3]) indices[--march] = i;
      else indices[size + idle++] = i;
    }
    if (active > size * 0.8) return;
    const buffer = new ArrayBuffer(size * 16 + active * 8 + order.byteLength);
    this.order = new Uint32Array(buffer, size * 16 + active * 8, order.length);
    this.coords = new Float64Array(buffer, 0, size * 2);
    this.details = new Uint32Array(buffer, size * 16, active * 2);
    this.march = march;
    for (let i = 0; i < size; ++i) {
      const j = indices[i < active || i >= march ? i : size + i - active];
      this.order[details[4 * j]] = i + 1;
      this.coords[2 * i] = coords[2 * j];
      this.coords[2 * i + 1] = coords[2 * j + 1];
      if (i < active) {
        // The order table already owns id. Keep the entire 32-bit
        // target and share a word between armor tenths and hit history.
        this.details[2 * i] = details[4 * j + 2];
        this.details[2 * i + 1] = details[4 * j + 1] << 16 | details[4 * j + 3];
      }
    }
  }

  position(id, out = {}) {
    const i = this.order[id];
    if (!i) return;
    out.x = this.coords[2 * i - 2];
    out.z = this.coords[2 * i - 1];
    return out;
  }

  target(id) {
    const i = this.order[id];
    if (!i) return;
    if (this.rows) return this.rows[i - 1];
    this.point[1] = this.roster[id].kind;
    this.point[3] = centi(this.coords[2 * i - 2]);
    this.point[4] = centi(this.coords[2 * i - 1]);
    return this.point;
  }

  current(id) {
    const i = this.order[id];
    if (!i) return;
    if (this.rows) return this.rows[i - 1];
    if (!this.cache) return this.unpack(i - 1, id);
    const { seen, rows } = this.cache;
    if (!seen[i - 1]) {
      seen[i - 1] = 1;
      rows[i - 1] = this.unpack(i - 1, id, rows[i - 1]);
    }
    return rows[i - 1];
  }

  unpack(i, id = this.details[4 * i], row = []) {
    const spec = this.roster[id];
    let hp, state;
    if (this.march === undefined) {
      hp = this.details[4 * i + 1];
      state = this.details[4 * i + 3];
    } else {
      const word = this.details[2 * i + 1];
      hp = word === undefined ? spec.max : word >>> 16;
      state = this.steps ? (this.steps[i >>> 5] >>> (i & 31)) & 1 : word ?? Number(i >= this.march);
    }
    row[0] = id;
    row[1] = spec.kind;
    row[2] = spec.side;
    row[3] = centi(this.coords[2 * i]);
    row[4] = centi(this.coords[2 * i + 1]);
    row[5] = hp;
    row[6] = spec.max;
    row[7] = state & 3;
    return row;
  }

  get(id) {
    const i = this.order[id];
    if (!i) return;
    if (!this.rows) return this.unpack(i - 1, id);
    this.held.add(i - 1);
    return this.rows[i - 1];
  }

  all() {
    if (this.march !== undefined) {
      const rows = [];
      for (let id = 1; id < this.order.length; ++id) if (this.order[id]) rows.push(this.get(id));
      return rows;
    }
    return Array.from({ length: this.size }, (_, i) => this.unpack(i));
  }

  hits(id) {
    const i = this.order[id];
    return this.march === undefined ? this.details[4 * i - 1] >> 2 : (this.details[2 * i - 1] & 65535) >> 2;
  }
}

// Live poses use ten samples plus interpolation. Slower planted feet can
// look back 17 ticks and engine wakes 18. Keep their shared motion window
// after returning the full pose buffer, avoiding keyframe replay mid-draw.
const HOT = 11, WAKE = 20;
const INTERVAL = 32;
// Steering shares the exact actor coordinates. Grand Battle never
// deploys workers, so the work cycle is identically zero.
const STRIDE = 12, TRAIL = 5;
const tau = Math.PI * 2;
class Steering extends Ranks {
  constructor(frame, previous, packed) {
    const { order, size } = frame.live;
    super(order, size);
    this.data = packed ?? new Float64Array(size * STRIDE);
    this.coords = frame.live.coords;
    this.cursor = new Pose(this.data, this.coords, 0);
    if (previous && frame.t % INTERVAL) {
      this.previous = previous.steering;
      this.frame = frame;
    }
  }

  set(i, p) {
    const d = this.data;
    let j = i * STRIDE;
    d[j++] = p.yaw;
    d[j++] = p.bank;
    d[j++] = p.bearing;
    d[j++] = p.elevation;
    d[j++] = p.fireAge;
    d[j++] = p.speed;
    d[j++] = p.travel;
    d[j++] = p.corner;
    d[j++] = p.steer;
    d[j++] = p.drive;
    d[j++] = p.velocity;
    d[j++] = p.load;
  }

  get(id) {
    const i = this.order[id];
    if (!i) return;
    if (!this.data) return this.recover(id, i);
    // A retained camera or sound sample must survive transfer of the
    // expired buffer back to the worker. Draw loops borrow sample() instead.
    const data = this.data, p = (i - 1) * STRIDE;
    return {
      x: this.coords[2 * i - 2], z: this.coords[2 * i - 1], yaw: data[p], bank: data[p + 1],
      bearing: data[p + 2], elevation: data[p + 3], fireAge: data[p + 4], speed: data[p + 5],
      travel: data[p + 6], corner: data[p + 7], steer: data[p + 8], drive: data[p + 9],
      work: 0, velocity: data[p + 10], load: data[p + 11],
    };
  }

  // Drawing samples adjacent frames. One transient view per frame keeps
  // those two reads independent without allocating two objects per unit.
  sample(id) {
    const i = this.order[id];
    if (!i) return;
    if (!this.data) return this.recover(id, i);
    this.cursor.row = i - 1;
    this.cursor.offset = (i - 1) * STRIDE;
    return this.cursor;
  }

  trail() {
    const data = this.data;
    const trail = this.trailData = new Float64Array(this.size * TRAIL);
    for (let i = 0, j = 0; i < data.length; i += STRIDE) {
      trail[j++] = data[i];
      trail[j++] = data[i + 1];
      trail[j++] = data[i + 5];
      trail[j++] = data[i + 6];
      trail[j++] = data[i + 7];
    }
    this.data = this.cursor = null;
    return data.buffer;
  }

  wake(id) {
    const trail = this.trailData;
    if (!trail) return this.sample(id);
    const i = this.order[id] - 1;
    if (!(i >= 0)) return;
    const pose = this.wakePose ??= {};
    pose.x = this.coords[2 * i];
    pose.z = this.coords[2 * i + 1];
    const k = TRAIL * i;
    pose.yaw = trail[k];
    pose.bank = trail[k + 1];
    pose.speed = trail[k + 2];
    pose.travel = trail[k + 3];
    pose.corner = trail[k + 4];
    return pose;
  }

  // The wide shot can read two dense frames directly. A casualty holds
  // its last transform until the effect replaces it on the next tick.
  interpolate(id, next, t, out) {
    const i = this.order[id] - 1, j = next?.order[id] - 1;
    const after = j >= 0 ? next : this;
    const k = j >= 0 ? j : i;
    const r = 1 - t, a = this.data, b = after.data;
    const p = STRIDE * i, q = STRIDE * k;
    const x = this.coords[2 * i], z = this.coords[2 * i + 1];
    out.x = x + (after.coords[2 * k] - x) * t;
    out.z = z + (after.coords[2 * k + 1] - z) * t;
    const angle = b[q] - a[p];
    out.yaw = a[p] + (angle - tau * Math.floor((angle + Math.PI) / tau)) * t;
    out.bank = a[p + 1] + (b[q + 1] - a[p + 1]) * t;
    out.speed = a[p + 5] + (b[q + 5] - a[p + 5]) * t;
    out.fireAge = a[p + 4] + t;
    out.travel = r * a[p + 6] + t * b[q + 6];
    out.corner = r * a[p + 7] + t * b[q + 7];
    out.drive = r * a[p + 9] + t * b[q + 9];
    out.steer = r * a[p + 8] + t * b[q + 8];
    out.load = r * a[p + 11] + t * b[q + 11];
    out.grand = true;
    return out;
  }

  recover(id, i) {
    const { coords, details, roster } = this.frame.live;
    const u = {
      ...roster[id], x: coords[2 * i - 2], z: coords[2 * i - 1],
      focus: this.frame.live.march === undefined ? details[4 * i - 2] : details[2 * i - 2],
    };
    return steer(u, this.previous.get(id), motionIndex(this.frame), true);
  }
}

class Pose {
  constructor(data, coords, row) {
    this.data = data;
    this.coords = coords;
    this.row = row;
    this.offset = row * STRIDE;
  }

  get x() { return this.coords[2 * this.row]; }
  get z() { return this.coords[2 * this.row + 1]; }
  get yaw() { return this.data[this.offset]; }
  get bank() { return this.data[this.offset + 1]; }
  get bearing() { return this.data[this.offset + 2]; }
  get elevation() { return this.data[this.offset + 3]; }
  get fireAge() { return this.data[this.offset + 4]; }
  get speed() { return this.data[this.offset + 5]; }
  get travel() { return this.data[this.offset + 6]; }
  get corner() { return this.data[this.offset + 7]; }
  get steer() { return this.data[this.offset + 8]; }
  get drive() { return this.data[this.offset + 9]; }
  get work() { return 0; }
  get velocity() { return this.data[this.offset + 10]; }
  get load() { return this.data[this.offset + 11]; }
}

function formation(s, t, previous, rows, packed, worker, changes, reusable) {
  const frame = {
    t, grand: true, live: new Actors(s, previous?.live, rows, packed, worker, changes),
    get units() { return this.live.all(); },
  };
  // Worker messages copy steering before the next advance. Overwrite
  // the expired slot, never the predecessor needed for a command replay.
  const length = frame.live.size * STRIDE;
  const data = reusable?.buffer.byteLength >= length * 8
    ? new Float64Array(reusable.buffer, 0, length) : packed?.steering?.data;
  frame.steering = new Steering(frame, worker ? null : previous, data);
  return frame;
}

function resolveShots(s, frame) {
  if (!s.shots.length) return;
  // Reuse the indexed, quantized positions. Boarding and fatal hits can
  // remove endpoints from the board after the game recorded the volley.
  const departed = new Map();
  if (!frame.grand)
    for (const ship of s.units)
      if (ship.passengers) for (const u of ship.passengers) departed.set(u.id, [centi(u.x), centi(u.z)]);
  for (const [type, id, x, z] of frame.events) if (type === 1) departed.set(id, [centi(x), centi(z)]);
  for (const [from, to] of s.shots) {
    const a = frame.live.get(from), b = frame.live.get(to);
    frame.shots.push([
      a ? a[3] : departed.get(from)[0], a ? a[4] : departed.get(from)[1],
      b ? b[3] : departed.get(to)[0], b ? b[4] : departed.get(to)[1],
    ]);
    frame.shotIds.push([from, to]);
  }
}

export class LiveFeed {
  constructor(s, { worker = false } = {}) {
    // Only packed frames copy each pose immediately. Ordinary maps retain it.
    if (s.mode === 'legions') {
      this.scratch = {};
      this.prior = new Pose(null, null, 0);
      this.shots = new Array(s.nextId);
      if (!worker) {
        this.indices = new Uint32Array(2 * s.nextId);
        this.deployment = new Uint32Array(s.nextId);
        for (let id = 1; id < s.nextId; ++id) this.deployment[id] = id;
      }
    }
    // Keep both speculative steps and the last committed pose for an
    // immediate command rewind at 4×. Only the renderer revisits wrecks.
    this.worker = worker;
    this.history = new Array(worker ? 3 : HISTORY);
    this.record(s);
  }

  // The worker and renderer own separate histories. Send only the current
  // numerical state and events. Cached indexes and roster are local.
  pack() {
    const { t, live, steering, shots, shotIds, events } = this.get(this.latest);
    return { t, intact: live.intact, coords: live.coords, details: live.details, steering: { data: steering.data }, shots, shotIds, events };
  }

  // Each transfer hands the worker exclusive ownership of one expired
  // frame. Keyframes stay here as exact anchors for historical seeks.
  takeBuffer() {
    const buffer = this.retired;
    this.retired = undefined;
    return buffer;
  }

  takeEndpoints() {
    const buffer = this.retiredEndpoints;
    this.retiredEndpoints = undefined;
    return buffer;
  }

  receive(data, s, changes) {
    this.record(s, data, changes);
  }

  record(s, packed, changes) {
    // Frame one is the opening tableau. Soundscape skips its spawn cues.
    const t = packed?.t ?? s.tick + 1;
    this.instant = this.latest === t;
    const previous = this.get(t - 1);
    const grand = s.mode === 'legions';
    const expired = grand && !this.worker && !this.instant ? this.get(t - 3) : undefined;
    if (expired?.endpoints) {
      this.retiredEndpoints = expired.endpoints.buffer;
      expired.endpoints = null;
    }
    const rows = expired?.live.release();
    const slot = t % this.history.length;
    const reusable = this.worker ? this.history[slot]?.steering.data : undefined;
    const frame = grand ? formation(s, t, previous, rows, packed, this.worker, changes, reusable)
      : { units: new Array(s.units.length), live: new Map(), steering: new Map() };
    frame.t = t;
    frame.shots = packed?.shots ?? [];
    frame.shotIds = packed?.steering ? packed.shotIds : [];
    if (packed?.endpoints) frame.endpoints = packed.endpoints;
    frame.fallen = new Map();
    if (grand) frame.fallenYaw = new Map();
    frame.events = packed?.events ?? s.events.map((event) => event.slice());
    for (const [type, id] of frame.events) {
      const actor = type === 1 && previous?.live.get(id);
      if (actor) {
        frame.fallen.set(id, actor);
        // A wreck can first enter the camera long after its death. Retain
        // its last heading without replaying the whole steering interval.
        if (grand) frame.fallenYaw.set(id, previous.steering.get(id).yaw);
      }
    }
    if (!packed?.steering) this.sample(s, frame, previous);
    if (this.worker) releaseMotionIndex(frame);
    else if (grand && !this.instant) {
      const tail = this.get(t - HOT)?.steering;
      if (tail?.previous && tail.data) {
        const buffer = tail.trail();
        if (packed) this.retired = buffer;
      }
      const cold = this.get(t - WAKE);
      if (cold) {
        releaseMotionIndex(cold);
        if (cold.steering.previous) {
          cold.steering.trailData = cold.steering.coords = null;
          cold.live.archive(this.indices, this.deployment);
          cold.steering.order = cold.live.order;
        }
      }
    }
    this.history[slot] = frame;
    this.latest = t;
  }

  sample(s, frame, previous) {
    const grand = frame.grand, units = grand ? frame.live.rows : frame.units;
    if (!grand) for (let i = 0; i < units.length; i++) {
      const u = s.units[i];
      const row = [
        u.id, u.kind, u.side, centi(u.x), centi(u.z), Math.round(10 * u.hp), Math.round(10 * u.max), 0,
      ];
      const model = modelKind(u);
      if (model !== u.kind) row[8] = model;
      if (u.building) row[9] = constructionScale(u.building);
      units[i] = row;
      frame.live.set(u.id, row);
    }
    resolveShots(s, frame);
    const index = motionIndex(frame);
    if (grand) {
      const { shots, prior, scratch } = this;
      const before = previous?.live.details;
      const order = previous?.live.order;
      const { details, coords, roster, size } = frame.live;
      const moving = frame.steering;
      prior.data = previous?.steering.data;
      prior.coords = previous?.steering.coords;
      for (const [id, aim] of index.aim) shots[id] = aim;
      let intact = size + 1 === frame.live.order.length;
      for (let i = 0; i < size; i++) {
        const id = details[4 * i], j = order?.[id];
        if (intact && (id !== i + 1 || details[4 * i + 1] !== roster[id].max || details[4 * i + 2])) intact = false;
        prior.row = j - 1;
        prior.offset = (j - 1) * STRIDE;
        const last = j ? prior.data ? prior : previous.steering.get(id) : undefined;
        const pose = steer(roster[id], last, index, true, scratch, shots, coords[2 * i], coords[2 * i + 1], details[4 * i + 2]);
        moving.set(i, pose);
        // The upper nine bits mark actual health drops. A damaged hull
        // can skip quiet ticks while retaining simultaneous impacts.
        const hit = j && before[4 * j - 3] > details[4 * i + 1];
        const recent = j ? (before[4 * j - 1] & 1020) << 1 : 0;
        const state = hit || !pose.fireAge ? 2 : pose.speed ? 1 : 0;
        details[4 * i + 3] = recent | (hit ? 4 : 0) | state;
        if (units) units[i][7] = state;
        if (details[4 * i + 3] > 1) intact = false;
      }
      frame.live.intact = intact;
      for (const id of index.aim.keys()) shots[id] = undefined;
    } else for (let i = 0; i < units.length; i++) {
      const u = s.units[i];
      const pose = steer(u, previous?.steering.get(u.id), index, false);
      frame.steering.set(u.id, pose);
      const hit = previous?.live.get(u.id)?.[5] > units[i][5];
      units[i][7] = hit || !pose.fireAge ? 2 : pose.speed ? 1 : 0;
    }
  }

  get(t) {
    if (t > this.latest) return;
    const frame = this.history[t % this.history.length];
    if (frame?.t === t) return frame;
  }

  time(alpha) {
    // Stay one fixed step behind the simulation. A new game or restore has
    // just one sample, so hold that exact frame until the next tick arrives.
    if (this.instant || !this.get(this.latest - 1)) return this.latest;
    return this.latest - 1 + Math.max(0, Math.min(1, alpha));
  }
}
