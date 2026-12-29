import { grandAltitude, spans } from '../armada/catalog.js';
import { shotActors } from '../field/motion.js';
import { DT, SIZE } from './state.js';

const mid = SIZE / 2;
const mix = (a, b, p) => a + (b - a) * p;
const clamp = (x) => Math.max(0, Math.min(SIZE, x));
const deck = (kind) => grandAltitude(kind) + .38;

// Vertical FOV is fixed through each take. Even the wide shots move the
// camera physically through space so the ranks shift against the horizon.
const takes = [
  { end: 5, focus: 'escort', fov: 41, d: [7.2, 13], pitch: [.21, .39], arc: -.86 },
  { end: 9.5, focus: 'field', fov: 43, d: [62, 39], pitch: [1.06, .70], arc: -.69 },
  { end: 14, focus: 'line', fov: 32, d: [14, 11.5], pitch: [.44, .56], arc: .51 },
  { end: 18, focus: 'fleet', fov: 30, d: [4.6, 8.95], pitch: [.57, .36], arc: -.83 },
  { end: 23, focus: 'field', fov: 42, d: [32, 52], pitch: [.69, 1.25], arc: -.89 },
  { end: 27, focus: 'line', fov: 18, d: [25, 22], pitch: [.24, .28], arc: .23 },
  { end: 31, focus: 'impact', fov: 8.7, d: [16.8, 14.7], pitch: [.42, .43], arc: .21 },
  { end: 36, focus: 'rise', fov: 43, d: [15, 58], pitch: [.54, 1.06], arc: .76 },
];
const cycle = takes.at(-1).end;

// Keep the two directions of fire separate. Otherwise return volleys can
// cancel out the bearing of the entire engagement.
function engagement(frame, feed, focus, side) {
  const lanes = new Map();
  const fleet = focus === 'fleet' || focus === 'escort';
  const aim = fleet ? .22 : .5;
  const cell = 4, cells = SIZE / cell;
  for (let t = Math.max(1, frame.t - 1 / DT); t <= frame.t; t++) {
    const sample = feed.get(t);
    if (!sample) continue;
    for (const { from, to, x, z, tx, tz } of shotActors(sample)) {
      if (!from || !to || !frame.live.has(from[0])) continue;
      const column = Math.floor((x + tx) / (2 * cell)), row = Math.floor((z + tz) / (2 * cell));
      const key = ((from[2] * 3 + to[2]) * cells + column) * cells + row;
      let lane = lanes.get(key);
      if (!lane) {
        lane = { x: 0, z: 0, dx: 0, dz: 0, lift: 0, weight: 0 };
        lanes.set(key, lane);
      }
      const air = grandAltitude(from[1]);
      const match = fleet ? air >= grandAltitude(11) : focus !== 'line' || !air;
      const weight = (match ? 1 : .12) * (from[2] === side ? 1.48 : 1) * (fleet ? spans[from[1]] : 1);
      lane.x += weight * mix(x, tx, aim);
      lane.z += weight * mix(z, tz, aim);
      lane.lift += weight * mix(deck(from[1]), deck(to[1]), aim);
      lane.dx += weight * (tx - x);
      lane.dz += weight * (tz - z);
      lane.weight += weight;
    }
  }
  let best;
  for (const lane of lanes.values()) if (!best || lane.weight > best.weight) best = lane;
  if (!best) return;
  const { x, z, lift, dx, dz, weight } = best;
  return { x: x / weight, z: z / weight, lift: lift / weight, yaw: Math.atan2(dx, dz) + Math.PI / 2 };
}

// Give the close-ups one living subject and leave room ahead of its guns.
// Lock the sight line at the cut so retargeting never spins the camera.
function gunner(units, frame, at, side, fleet) {
  let best = -Infinity, hero;
  for (const [id, kind, owner, px, pz, hp, max] of units) {
    if (fleet ? kind !== 9 && kind !== 13 : kind !== 8 && kind !== 3) continue;
    const actor = frame.steering.get(id);
    if (actor.fireAge > 1.6 / DT) continue;
    const score = (side === owner ? 4 : 0) + hp / max * 2 + (kind === 8 ? 3 : 0)
      - Math.hypot(px / 100 - at.x, pz / 100 - at.z);
    if (score <= best) continue;
    best = score;
    hero = {
      id, x: actor.x, z: actor.z, lift: deck(kind),
      yaw: actor.bearing + (fleet ? .5 : .79) * Math.PI,
      leadX: .52 * Math.sin(actor.bearing), leadZ: .52 * Math.cos(actor.bearing),
    };
  }
  return hero ?? at;
}

// Choose the less obstructed side of the exchange before starting the arc.
// Large hulls can obscure the action even when they miss the central ray.
function broadside(units, at, take) {
  const d = (take.d[0] + take.d[1]) / 2;
  const pitch = (take.pitch[0] + take.pitch[1]) / 2;
  const slope = Math.tan(pitch);
  let score = Infinity, best = at.yaw;
  for (const yaw of [at.yaw, at.yaw + Math.PI, at.yaw - .35, at.yaw + Math.PI + .35]) {
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    const radius = d * Math.cos(pitch);
    const edge = Math.max(Math.abs(at.x + sx * radius - mid), Math.abs(at.z + sz * radius - mid));
    let blocked = Math.max(0, edge - mid + 2) * 8;
    for (const [id, kind, , px, pz] of units) {
      const x = px / 100 - at.x, z = pz / 100 - at.z;
      const ahead = x * sx + z * sz;
      if (id === at.id || ahead < 1 || ahead > radius) continue;
      const offset = Math.abs(x * sz - z * sx);
      const span = spans[kind];
      if (offset > 2.2 + span) continue;
      const rise = Math.abs(deck(kind) - at.lift - ahead * slope);
      if (rise < .78 + span * .32) blocked += span * span * (1 - offset / (2.2 + span));
    }
    if (blocked < score) {
      best = yaw;
      score = blocked;
    }
  }
  return best;
}

function plan(s, frame, feed, take, side) {
  const home = s.armies[side].home;
  const yaw = Math.atan2(home.x - mid, home.z - mid);
  const units = frame.units;
  let x = 0, z = 0, spread = 0, ship, closest = Infinity;
  for (const [id, kind, owner, px, pz] of units) {
    const u = px / 100, v = pz / 100;
    x += u;
    z += v;
    spread += u * u + v * v;
    if (owner === side && kind === 9) {
      const range = (u - home.x) ** 2 + (v - home.z) ** 2;
      if (range < closest) {
        closest = range;
        ship = { id, x: u, z: v, lift: deck(kind), yaw: yaw + .21 };
      }
    }
  }
  const n = units.length;
  x = n ? x / n : mid;
  z = n ? z / n : mid;
  const extent = Math.sqrt(Math.max(0, spread / (n || 1) - x * x - z * z));
  const field = { x, z, lift: 1.36, yaw: yaw + .42, scale: Math.max(.44, Math.min(1.14, extent / 15)) };
  if (frame.t === 1 && ship) return ship;
  if (take.focus === 'field') return field;
  let at = engagement(frame, feed, take.focus, side);
  if (!at) return ship ?? { ...field, scale: 1 };
  if (take.focus === 'fleet' || take.focus === 'impact')
    at = gunner(units, frame, at, side, take.focus === 'fleet');
  at.yaw = broadside(units, at, take);
  if (take.focus === 'rise') at.field = field;
  return at;
}

// LiveFeed starts at frame one. Choose the subject from the exact cut frame,
// even if the renderer first sees it several simulation steps later at 4×.
const plans = new WeakMap();
export function legionCamera(s, clock, aspect = 16 / 9, feed) {
  const lap = Math.floor(clock / cycle);
  const time = clock - lap * cycle;
  const i = takes.findIndex((take) => time < take.end);
  const take = takes[i], start = takes[i - 1]?.end ?? 0;
  const cut = 1 + Math.round((lap * cycle + start) / DT);
  const frame = feed.get(cut);
  let at = plans.get(frame);
  if (!at) {
    at = plan(s, frame, feed, take, (s.player + lap + i) % s.armies.length);
    plans.set(frame, at);
  }
  const p = (time - start) / (take.end - start);
  const travel = mix(p, p * p * (3 - 2 * p), .44);
  const yaw = at.yaw + take.arc * (travel - .5);
  let { x, z, lift } = at;
  if (at.id) {
    // A lost actor leaves the lens passing over its last position.
    const t = 1 + clock / DT, tick = Math.floor(t);
    let a = feed.get(tick)?.steering.get(at.id);
    for (let k = tick - 1; !a && k >= cut; k--) a = feed.get(k)?.steering.get(at.id);
    const b = feed.get(tick + 1)?.steering.get(at.id) ?? a;
    const lead = take.focus === 'impact' ? 1.85 + travel * 3.45 : 1;
    x = mix(a.x, b.x, t - tick) + lead * (at.leadX ?? 0);
    z = mix(a.z, b.z, t - tick) + lead * (at.leadZ ?? 0);
  }
  if (at.field) {
    x = mix(x, at.field.x, travel);
    z = mix(z, at.field.z, travel);
  }
  const scale = at.scale ?? (at.field ? mix(1, at.field.scale, travel) : 1);
  // Keep even a low telephoto above the highest passing carrier. Reserve
  // some horizontal reach if a ground unit inherits a fleet close-up.
  const floor = grandAltitude(13) + 2.3;
  const d = Math.max(mix(...take.d, travel) * scale, floor + .55 - lift) * Math.max(1, Math.min(1.85, 1.36 / aspect));
  const pitch = Math.max(mix(...take.pitch, travel), Math.asin((floor - lift) / d));
  return { x: clamp(x), z: clamp(z), d, pitch, yaw, lift, fov: take.fov };
}
