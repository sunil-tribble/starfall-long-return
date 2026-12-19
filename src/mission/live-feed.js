import { motionIndex } from '../field/motion.js';
import { DT, STATS } from './state.js';

// Wrecks last 370 ticks. A wreck entering the camera late also needs the
// victim's previous pose window (another ten ticks) and our interpolation step.
const HISTORY = 384;
const centi = (v) => Math.round(100 * v);

function steer(u, previous, index) {
  const { x, z, kind, side } = u;
  let yaw = previous?.yaw ?? ((side ? -1 : 3) * Math.PI) / 4;
  const dx = x - (previous?.x ?? x),
    dz = z - (previous?.z ?? z);
  const stride = STATS[kind].speed * DT;
  const speed = stride ? Math.min(1, Math.hypot(dx, dz) / stride) : 0;
  // Separation nudges shouldn't spin a parked column. Follow the shortest
  // turn using the simulation clock, even if several ticks pass between draws.
  const moving = speed > 0.15;
  // At the loading apron, finish aligning the wrist lamps with the job
  // even when the last leg of the approach was a detour.
  const working = kind === 0 && (u.order?.phase === 'extract' || u.order?.phase === 'build');
  if (moving || working) {
    const facing = working ? Math.atan2(u.order.x - x, u.order.z - z) : Math.atan2(dx, dz);
    const delta = facing - yaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const step = DT * (kind === 3 || kind === 8 || kind === 9 ? 5 : 9);
    yaw += Math.max(-step, Math.min(step, turn));
  }
  const bank = kind === 2 && moving ? -0.31 * Math.tanh((yaw - previous.yaw) * 1.72) : 0;
  const aim = index.aim.get(u.id),
    target = index.live.get(u.focus);
  let bearing = moving ? yaw : (previous?.bearing ?? yaw);
  if (aim) bearing = aim.bearing;
  else if (target) bearing = Math.atan2(target[3] / 100 - x, target[4] / 100 - z);
  const elevation = aim?.elevation ?? (target?.[1] === 9 ? (previous?.elevation ?? 0) : 0);
  const fireAge = aim ? 0 : (previous?.fireAge ?? Infinity) + 1;
  // Hull-mounted rigs turn with their target while stationary.
  if (!moving && (kind === 1 || kind === 2 || kind === 5 || kind === 7)) yaw = bearing;
  const pose = { x, z, yaw, bank, bearing, elevation, fireAge, speed: moving ? speed : 0 };
  // Keep the odometer with the fixed-step pose. Counting rendered frames
  // would change a footfall after a camera cut, pause or off-screen march.
  if (kind === 1 || kind === 4 || kind === 5 || kind === 7)
    pose.travel = (previous?.travel ?? 0) + (moving ? Math.hypot(dx, dz) : 0);
  return pose;
}

function resolveShots(s) {
  if (!s.shots.length) return [];
  const positions = new Map(s.units.map((u) => [u.id, u]));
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
    const events = s.events.map((event) => event.slice());
    const steering = new Map();
    const frame = { t, units, shots, events, steering };
    const index = motionIndex(frame);
    for (let i = 0; i < units.length; i++) {
      const u = s.units[i],
        old = previous?.live.get(u.id);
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
    if (!this.get(this.latest - 1)) return this.latest;
    return this.latest - 1 + Math.max(0, Math.min(1, alpha));
  }
}
