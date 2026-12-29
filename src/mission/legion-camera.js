import { grandAltitude, spans } from '../armada/catalog.js';
import { shotActors } from '../field/motion.js';
import { GRAND_SIZE as SIZE } from './legions.js';
import { DT } from './state.js';

const mid = SIZE / 2;
const mix = (a, b, p) => a + (b - a) * p;
const clamp = (x) => Math.max(0, Math.min(SIZE, x));
const deck = (kind) => grandAltitude(kind) + .38;

// Focal length stays fixed within a take. The camera travels through the
// ranks so the foreground moves against the distant formations.
const takes = [
  { end: 5.5, focus: 'escort', fov: 41, d: [5.8, 18], pitch: [.36, .42], arc: -1.02 },
  { end: 11, focus: 'field', fov: 46, d: [SIZE, SIZE * .51], pitch: [1.22, .69], arc: -.74 },
  { end: 15.5, focus: 'wing', fov: 36, d: [16.5, 10.6], pitch: [.83, .46], arc: 1.05 },
  { end: 20, focus: 'line', fov: 18, d: [26, 21], pitch: [.24, .31], arc: .26, slide: 6 },
  { end: 24.5, focus: 'impact', fov: 12, d: [18, 15], pitch: [.64, .55], arc: .41 },
  { end: 30, focus: 'field', fov: 44, d: [SIZE * .37, SIZE * .79], pitch: [.59, 1.16], arc: -.85 },
  { end: 35, focus: 'fleet', fov: 31, d: [4.8, 10.6], pitch: [.58, .34], arc: -1.14 },
  { end: 39.5, focus: 'line', fov: 19, d: [10.5, 14], pitch: [.72, .49], arc: .84, slide: 4 },
  { end: 44, focus: 'fleet', fov: 37, d: [22, 7.5], pitch: [.55, .32], arc: .87 },
  { end: 50, focus: 'rise', fov: 45, d: [14, SIZE * 1.02], pitch: [.56, 1.17], arc: .98 },
];
const cycle = takes.at(-1).end;
// The launch pass skims an unobstructed deck. Once the fleets collide,
// look down through the crossing fire, clear of nearby hulls and smoke.
const returnPass = {
  ...takes[0], focus: 'fleet', fov: 33, d: [11, 16], pitch: [.86, .52], arc: -.86, slide: 2.4,
};

function subject(focus, kind) {
  if (focus === 'fleet' || focus === 'escort') return kind === 9 || kind === 13;
  if (focus === 'wing') return kind === 2 || kind === 7;
  if (focus === 'impact') return kind === 8 || kind === 3;
  return false;
}

// Keep the two directions of fire separate. Otherwise return volleys cancel
// out the bearing. Pick a living subject from that volley to avoid
// another scan through all the armies.
function engagement(frame, feed, focus, side, units) {
  const lanes = new Map();
  const cell = 4, cells = Math.ceil(SIZE / cell) + 2;
  // Ground-level inserts need a gap in the air cover. Estimate it per
  // sector once, before choosing the exact side of the exchange.
  const sky = new Float32Array(cells * cells);
  if (focus === 'line' || focus === 'impact') {
    for (const unit of units) {
      const h = grandAltitude(unit[1]);
      if (!h) continue;
      const index = (1 + Math.floor(unit[3] / (100 * cell))) * cells + 1 + Math.floor(unit[4] / (100 * cell));
      sky[index] += h;
    }
  }
  for (let t = frame.t; t >= Math.max(1, frame.t - .5 / DT); t--) {
    const sample = feed.get(t);
    if (!sample) continue;
    for (const { from, to, x, z, tx, tz } of shotActors(sample)) {
      if (!from || !to || !frame.live.has(from[0])) continue;
      const column = Math.floor((x + tx) / (2 * cell)), row = Math.floor((z + tz) / (2 * cell));
      const sector = (column + 1) * cells + row + 1;
      const key = (from[2] * 3 + to[2]) * cells * cells + sector;
      let lane = lanes.get(key);
      if (!lane) {
        const cover = sky[sector] + .5 * (sky[sector - 1] + sky[sector + 1] + sky[sector - cells] + sky[sector + cells]);
        lane = { x: 0, z: 0, dx: 0, dz: 0, lift: 0, weight: 0, best: 0, cover };
        lanes.set(key, lane);
      }
      const kind = from[1], preferred = from[2] === side;
      const match = subject(focus, kind);
      const duel = focus === 'fleet' && grandAltitude(to[1]) >= grandAltitude(11);
      const near = focus === 'rise' || (focus === 'line' && !grandAltitude(kind));
      const value = match ? (duel ? 4 : 1) : near ? .4 : .025;
      const weight = value * (preferred ? 1.5 : 1);
      lane.x += weight * (x + tx);
      lane.z += weight * (z + tz);
      lane.lift += weight * (deck(kind) + deck(to[1]));
      lane.dx += weight * (tx - x);
      lane.dz += weight * (tz - z);
      lane.weight += weight;
      if (match) {
        const score = from[5] / from[6] + (duel ? 1 : 0) + spans[kind] + (t - frame.t) * .02;
        if (score > lane.best) {
          lane.best = score;
          lane.hero = from;
        }
      }
    }
  }
  let best, top = 0;
  for (const lane of lanes.values()) {
    const rank = lane.weight / (1 + lane.cover * .07);
    if (rank > top) {
      top = rank;
      best = lane;
    }
  }
  if (!best) return;
  const { x, z, lift, dx, dz, weight, hero } = best;
  if (!hero)
    return { x: x / (2 * weight), z: z / (2 * weight), lift: lift / (2 * weight), yaw: Math.atan2(dx, dz) + Math.PI / 2 };

  // Give the hull room ahead of its guns. Lock the bearing at the cut so
  // retargeting during a strafing pass never spins the camera.
  const actor = frame.steering.get(hero[0]);
  const wing = focus === 'wing';
  const offset = focus === 'impact' ? .79 : wing ? .71 : .5;
  return {
    id: hero[0], x: actor.x, z: actor.z, lift: deck(hero[1]),
    yaw: (wing ? Math.atan2(dx, dz) : actor.bearing) + offset * Math.PI,
    leadX: wing ? x / (2 * weight) - actor.x : Math.sin(actor.bearing),
    leadZ: wing ? z / (2 * weight) - actor.z : Math.cos(actor.bearing),
  };
}

// Score all sight lines in one pass over nearby hulls. A large carrier can
// obscure the action even when its center misses the ray.
function broadside(units, at, take) {
  const pitch = (take.pitch[0] + take.pitch[1]) / 2;
  const slope = Math.tan(pitch);
  const radius = (take.d[0] + take.d[1]) / 2 * Math.cos(pitch);
  const options = [0, Math.PI, -.35, Math.PI + .35].map((angle) => {
    const yaw = at.yaw + angle, sx = Math.sin(yaw), sz = Math.cos(yaw);
    const edge = Math.max(Math.abs(at.x + sx * radius - mid), Math.abs(at.z + sz * radius - mid));
    return { yaw, sx, sz, blocked: Math.max(0, edge - mid + 2) * 8 };
  });
  for (const u of units) {
    const x = u[3] / 100 - at.x, z = u[4] / 100 - at.z;
    if (x * x + z * z > radius * radius + 25 || u[0] === at.id) continue;
    const span = spans[u[1]], rise = deck(u[1]) - at.lift;
    if (rise < slope - .78 - span * .32) continue;
    for (const view of options) {
      const ahead = x * view.sx + z * view.sz;
      if (ahead < 1 || ahead > radius || Math.abs(rise - ahead * slope) >= .78 + span * .32) continue;
      const offset = Math.abs(x * view.sz - z * view.sx);
      if (offset < 2.2 + span) view.blocked += span * span * (1 - offset / (2.2 + span));
    }
  }
  return options.reduce((a, b) => a.blocked <= b.blocked ? a : b).yaw;
}

function plan(s, frame, feed, take, side) {
  // A late entry can unpack an older frame. At a live cut borrow the
  // draw rows and keep only numbers in the plan before they are reused.
  const units = frame.live.rows ?? frame.units;
  const at = take.focus !== 'field' && frame.t > 1 && engagement(frame, feed, take.focus, side, units);
  if (at) {
    at.yaw = broadside(units, at, take);
    at.slide = take.slide;
    if (take.focus !== 'rise') return at;
  }

  const home = s.armies[side].home;
  const yaw = Math.atan2(home.x - mid, home.z - mid);
  let x = 0, z = 0, spread = 0, anchor, closest = Infinity;
  for (const u of units) {
    const a = u[3] / 100, b = u[4] / 100;
    x += a;
    z += b;
    spread += a * a + b * b;
    if (!at && u[2] === side && u[1] === 9 && take.focus !== 'field') {
      const range = (a - home.x) ** 2 + (b - home.z) ** 2;
      if (range < closest) {
        closest = range;
        anchor = { id: u[0], lift: deck(9), yaw: yaw + .26 };
      }
    }
  }
  const n = units.length;
  x = n ? x / n : mid;
  z = n ? z / n : mid;
  const extent = Math.sqrt(Math.max(0, spread / (n || 1) - x * x - z * z));
  const field = { x, z, lift: 1.36, yaw: yaw + .42, scale: Math.max(.24, Math.min(1.14, extent / (SIZE * .32))) };
  if (take.focus === 'field') return field;
  if (!at && !anchor && n) {
    const survivor = units.find((u) => u[2] === side) ?? units[0];
    anchor = { id: survivor[0], lift: deck(survivor[1]), yaw };
  }
  const focus = at || anchor || { ...field, scale: 1 };
  if (take.focus === 'rise') focus.field = field;
  return focus;
}

// LiveFeed starts at frame one. Choose the subject from the exact cut frame,
// even if the renderer first sees it several simulation steps later at 4×.
const plans = new WeakMap();
export function legionCamera(s, clock, aspect = 16 / 9, feed) {
  const lap = Math.floor(clock / cycle);
  const time = clock - lap * cycle;
  const i = takes.findIndex((take) => time < take.end);
  const take = lap && i === 0 ? returnPass : takes[i];
  const start = takes[i - 1]?.end ?? 0;
  const cut = 1 + Math.round((lap * cycle + start) / DT);
  const frame = feed.get(cut);
  let at = plans.get(frame);
  if (!at) {
    at = plan(s, frame, feed, take, (s.player + lap + i) % s.armies.length);
    plans.set(frame, at);
  }
  const p = (time - start) / (take.end - start);
  const travel = take.focus === 'rise' ? 1 - (1 - p) ** 2 * (1 + 1.5 * p) : mix(p, p * p * (3 - 2 * p), .44);
  const yaw = at.yaw + take.arc * (travel - .5);
  let { x, z, lift } = at;
  if (at.id) {
    // The fixed roster never respawns. A loss leaves the camera passing
    // over the last living position, even on a late entry into Cinema.
    const t = 1 + clock / DT, tick = Math.floor(t);
    let last = tick;
    if (!feed.get(tick).live.has(at.id)) {
      let low = cut, high = tick;
      while (high - low > 1) {
        const check = (low + high) >> 1;
        if (feed.get(check).live.has(at.id)) low = check;
        else high = check;
      }
      last = low;
    }
    const a = feed.get(last).steering.get(at.id);
    const b = feed.get(tick + 1)?.steering.get(at.id) ?? a;
    const lead = take.focus === 'impact' ? .5 + travel * .76 : 1;
    x = mix(a.x, b.x, t - tick) + lead * (at.leadX ?? 0);
    z = mix(a.z, b.z, t - tick) + lead * (at.leadZ ?? 0);
  }
  // Only travel laterally along a live exchange. A lone survivor has no line of fire.
  if (at.slide) {
    const along = at.slide * (travel - .5);
    const sway = .68 * Math.sin(2 * Math.PI * travel);
    x += Math.sin(at.yaw) * along + Math.cos(at.yaw) * sway;
    z += Math.cos(at.yaw) * along - Math.sin(at.yaw) * sway;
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
  return { x: clamp(x), z: clamp(z), d, pitch, yaw, lift, fov: take.fov, focalActor: at.id ?? 0 };
}
