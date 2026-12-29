import { motionIndex } from '../field/motion.js';
import { DT, stats } from './state.js';
import { altitude, constructionScale, grandAltitude, modelKind } from '../armada/catalog.js';

// Wrecks last 370 ticks. A wreck entering the camera late also needs the
// victim's previous pose window (another ten ticks) and our interpolation step.
const HISTORY = 384;
const centi = (v) => Math.round(100 * v);

const approach = (a, b, rate) => (a ?? 0) * (1 - rate) + b * rate;
const turnBy = (a, grand) => grand && Math.abs(a) < Math.PI ? a : Math.atan2(Math.sin(a), Math.cos(a));

function steer(u, previous, index, grand, pose = {}) {
  const { x, z, kind, side } = u;
  // Base entrances face the command camera. Weapon platforms face the front.
  let yaw = previous?.yaw ?? (kind === 6 ? 0 : ((side ? -1 : 3) * Math.PI) / 4);
  const dx = x - (previous?.x ?? x),
    dz = z - (previous?.z ?? z);
  const hull = stats(u);
  const stride = hull.speed * DT;
  const distance = dx || dz ? Math.hypot(dx, dz) : 0;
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
  const aim = index.aim.get(u.id),
    target = index.live.get(u.focus);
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
  const lean = flyer && !moving ? 0 : Math.tanh(turn * 4.5);
  pose.steer = approach(previous?.steer, lean, flyer && !light ? 0.25 : 0.38);
  pose.drive = approach(previous?.drive, pose.speed, moving ? 0.44 : 0.3);
  pose.work = approach(previous?.work, working ? 1 : 0, 0.32);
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

// The live impact window needs ten actor samples plus the destination.
// Older wrecks still need exact rows, usually for just one victim at a time.
const HOT = 11;
class Actors extends Ranks {
  constructor(order, size) {
    super(order, size);
    this.rows = new Array(size);
  }

  pack() {
    // The fixed roster has no construction or alternate model fields.
    // Its ids, map coordinates and tenths of health all fit in 16 bits.
    this.data = new Uint16Array(this.size * 8);
    for (let i = 0; i < this.size; i++) this.data.set(this.rows[i], 8 * i);
    this.rows = null;
  }

  unpack(i) {
    const j = i * 8, d = this.data;
    return [d[j], d[j + 1], d[j + 2], d[j + 3], d[j + 4], d[j + 5], d[j + 6], d[j + 7]];
  }

  get(id) {
    const i = this.order[id];
    if (i) return this.rows ? this.rows[i - 1] : this.unpack(i - 1);
  }

  all() {
    return this.rows ?? Array.from({ length: this.size }, (_, i) => this.unpack(i));
  }
}

// Keep all 384 ticks at full precision without retaining a million pose
// objects. Readers, including the foot solver, touch only the fields they use.
const STRIDE = 15;
class Steering extends Ranks {
  constructor(order, size) {
    super(order, size);
    this.data = new Float64Array(size * STRIDE);
  }

  set(id, p) {
    const d = this.data;
    let j = (this.order[id] - 1) * STRIDE;
    d[j++] = p.x;
    d[j++] = p.z;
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
    d[j++] = p.work;
    d[j++] = p.velocity;
    d[j++] = p.load;
  }

  get(id) {
    const i = this.order[id];
    if (i) return new Pose(this.data, (i - 1) * STRIDE);
  }
}

class Pose {
  constructor(data, offset) {
    this.data = data;
    this.offset = offset;
  }

  get x() { return this.data[this.offset]; }
  get z() { return this.data[this.offset + 1]; }
  get yaw() { return this.data[this.offset + 2]; }
  get bank() { return this.data[this.offset + 3]; }
  get bearing() { return this.data[this.offset + 4]; }
  get elevation() { return this.data[this.offset + 5]; }
  get fireAge() { return this.data[this.offset + 6]; }
  get speed() { return this.data[this.offset + 7]; }
  get travel() { return this.data[this.offset + 8]; }
  get corner() { return this.data[this.offset + 9]; }
  get steer() { return this.data[this.offset + 10]; }
  get drive() { return this.data[this.offset + 11]; }
  get work() { return this.data[this.offset + 12]; }
  get velocity() { return this.data[this.offset + 13]; }
  get load() { return this.data[this.offset + 14]; }
}

function formation(s) {
  const size = s.units.length, order = new Uint16Array(s.nextId);
  return {
    grand: true,
    live: new Actors(order, size),
    steering: new Steering(order, size),
    get units() { return this.live.all(); },
  };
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
  constructor(s) {
    // Only packed frames copy each pose immediately. Ordinary maps retain it.
    if (s.mode === 'legions') this.scratch = {};
    this.history = new Array(HISTORY);
    this.record(s);
  }

  record(s) {
    // Frame one is the opening tableau. Soundscape skips its spawn cues.
    const t = s.tick + 1;
    this.instant = this.latest === t;
    const previous = motionIndex(this.get(t - 1));
    const grand = s.mode === 'legions';
    const frame = grand ? formation(s) : { units: new Array(s.units.length), live: new Map(), steering: new Map() };
    frame.t = t;
    frame.shots = [];
    frame.shotIds = [];
    frame.fallen = new Map();
    frame.events = s.events.map((event) => event.slice());
    for (const [type, id] of frame.events) {
      const actor = type === 1 && previous?.live.get(id);
      if (actor) frame.fallen.set(id, actor);
    }
    const units = frame.units;
    for (let i = 0; i < units.length; i++) {
      const u = s.units[i];
      const row = [
        u.id, u.kind, u.side, centi(u.x), centi(u.z), Math.round(10 * u.hp), Math.round(10 * u.max), 0,
      ];
      units[i] = row;
      if (grand) frame.live.order[u.id] = i + 1;
      else frame.live.set(u.id, row);
    }
    resolveShots(s, frame);
    const index = motionIndex(frame);
    for (let i = 0; i < units.length; i++) {
      const u = s.units[i],
        old = previous?.live.get(u.id);
      // Optional rendering metadata. Replay rows without it retain their original kind.
      const model = modelKind(u);
      if (model !== u.kind) units[i][8] = model;
      if (u.building) units[i][9] = constructionScale(u.building);
      const pose = steer(u, previous?.steering.get(u.id), index, grand, this.scratch);
      frame.steering.set(u.id, pose);
      const hit = old && old[5] > units[i][5];
      units[i][7] = hit || index.aim.has(u.id) ? 2 : pose.speed ? 1 : 0;
    }
    if (grand && !this.instant) this.get(t - HOT)?.live.pack();
    this.history[t % HISTORY] = frame;
    this.latest = t;
  }

  get(t) {
    const frame = this.history[t % HISTORY];
    if (frame?.t === t) return frame;
  }

  time(alpha) {
    // Stay one fixed step behind the simulation. A new game or restore has
    // just one sample, so hold that exact frame until the next tick arrives.
    if (this.instant || !this.get(this.latest - 1)) return this.latest;
    return this.latest - 1 + Math.max(0, Math.min(1, alpha));
  }
}
