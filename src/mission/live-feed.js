import { motionIndex } from '../field/motion.js';
import { DT, stats } from './state.js';
import { airborne, altitude, constructionScale, modelKind } from '../armada/catalog.js';

// Wrecks last 370 ticks. A wreck entering the camera late also needs the
// victim's previous pose window (another ten ticks) and our interpolation step.
const HISTORY = 384;
const centi = (v) => Math.round(100 * v);

function steer(u, previous, index) {
  const { x, z, kind, side } = u;
  // Base entrances face the command camera. Weapon platforms face the front.
  let yaw = previous?.yaw ?? (kind === 6 ? 0 : ((side ? -1 : 3) * Math.PI) / 4);
  const dx = x - (previous?.x ?? x),
    dz = z - (previous?.z ?? z);
  const stride = stats(u).speed * DT;
  const speed = stride ? Math.min(1, Math.hypot(dx, dz) / stride) : 0;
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
    const delta = facing - yaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const step = DT * (kind === 3 || kind === 8 || kind === 9 ? 5 : 9);
    yaw += Math.max(-step, Math.min(step, turn));
  }
  const bank = moving && airborne(kind)
    ? -(kind === 2 || kind === 7 ? 0.31 : 0.12) * Math.tanh((yaw - previous.yaw) * 1.72)
    : 0;
  const aim = index.aim.get(u.id),
    target = index.live.get(u.focus);
  let bearing = moving ? yaw : (previous?.bearing ?? yaw);
  // A vertical shot has elevation but no new compass heading.
  if (aim) bearing = aim.bearing ?? bearing;
  else if (target && (target[3] !== centi(x) || target[4] !== centi(z)))
    bearing = Math.atan2(target[3] / 100 - x, target[4] / 100 - z);
  // Track the actual sky lane even between shots. Replay data only carries
  // the battleship elevation, while the campaign has six flight profiles.
  const elevation = target
    ? 0.36 * (altitude(target[1]) - altitude(kind)) / altitude(9)
    : aim?.elevation ?? 0;
  const fireAge = aim ? 0 : (previous?.fireAge ?? Infinity) + 1;
  // Hull-mounted rigs turn with their target while stationary.
  if (!moving && stride && stats(u).damage) {
    // An idle rank faces its assigned front until a target takes priority.
    if (!aim && !target) bearing = u.rotation ?? bearing;
    yaw = bearing;
  }
  const pose = { x, z, yaw, bank, bearing, elevation, fireAge, speed: moving ? speed : 0 };
  // Keep the odometer with the fixed-step pose. Counting rendered frames
  // would change a footfall after a camera cut, pause or off-screen march.
  if (stride) {
    const angle = yaw - (previous?.yaw ?? yaw);
    const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
    const approach = (a, b, rate) => (a ?? 0) * (1 - rate) + b * rate;
    pose.travel = (previous?.travel ?? 0) + (moving ? Math.hypot(dx, dz) : 0);
    pose.corner = (previous?.corner ?? 0) + Math.abs(turn);
    pose.steer = approach(previous?.steer, Math.tanh(turn * 4.5), 0.38);
    pose.drive = approach(previous?.drive, pose.speed, moving ? 0.44 : 0.3);
    pose.work = approach(previous?.work, working ? 1 : 0, 0.32);
    // Integrate load transfer at the simulation rate. Releasing the drive
    // compresses the leading supports before the weaker return stroke.
    const load = previous?.load ?? 0;
    pose.velocity = 0.58 * (previous?.velocity ?? 0) + 0.66 * (pose.speed - (previous?.speed ?? 0)) - 0.24 * load;
    pose.load = load + pose.velocity;
  }
  return pose;
}

function resolveShots(s) {
  if (!s.shots.length) return [];
  const positions = new Map(s.units.map((u) => [u.id, u]));
  // Boarding during tactical pause can remove an actor after the shot
  // was recorded. The passenger still has its last ground coordinates.
  for (const ship of s.units)
    if (ship.passengers) for (const u of ship.passengers) positions.set(u.id, u);
  // Fatal hits still own their endpoints after the game removes the actors.
  for (const [type, id, x, z] of s.events) if (type === 1) positions.set(id, { x, z });
  return s.shots.map(([from, to]) => {
    const a = positions.get(from),
      b = positions.get(to);
    return [centi(a.x), centi(a.z), centi(b.x), centi(b.z)];
  });
}

export class LiveFeed {
  constructor(s) {
    this.history = new Array(HISTORY);
    this.record(s);
  }

  record(s) {
    // Frame one is the opening tableau. Soundscape skips its spawn cues.
    const t = s.tick + 1;
    this.instant = this.latest === t;
    const previous = motionIndex(this.get(t - 1));
    const units = s.units.map((u) => [
      u.id,
      u.kind,
      u.side,
      centi(u.x),
      centi(u.z),
      Math.round(10 * u.hp),
      Math.round(10 * u.max),
      0,
    ]);
    const shots = resolveShots(s);
    const shotIds = s.shots.map(([from, to]) => [from, to]);
    const events = s.events.map((event) => event.slice());
    const steering = new Map();
    const fallen = new Map();
    for (const [type, id] of events) {
      const actor = type === 1 && previous?.live.get(id);
      if (actor) fallen.set(id, actor);
    }
    const frame = { t, units, shots, shotIds, fallen, events, steering };
    const index = motionIndex(frame);
    for (let i = 0; i < units.length; i++) {
      const u = s.units[i],
        old = previous?.live.get(u.id);
      // Optional rendering metadata. Replay rows without it retain their original kind.
      const model = modelKind(u);
      if (model !== u.kind) units[i][8] = model;
      if (u.building) units[i][9] = constructionScale(u.building);
      const pose = steer(u, previous?.steering.get(u.id), index);
      steering.set(u.id, pose);
      const hit = old && old[5] > units[i][5];
      units[i][7] = hit || index.aim.has(u.id) ? 2 : pose.speed ? 1 : 0;
    }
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
