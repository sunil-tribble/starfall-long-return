import { grandAltitude, spans } from '../armada/catalog.js';
import { GRAND_SIZE as SIZE } from './legions.js';
import { DT } from './state.js';

const mid = SIZE / 2;
const mix = (a, b, p) => a + (b - a) * p;
const clamp = (x) => Math.max(0, Math.min(SIZE, x));
const deck = (kind) => grandAltitude(kind) + .38;

// Focal length stays fixed within a take. The camera travels through the
// ranks so the foreground moves against the distant formations.
const takes = [
  { end: 5.5, focus: 'escort', fov: 41, d: [6.1, 25], pitch: [.45, .71], arc: 1.41 },
  { end: 11.5, focus: 'field', fov: 45, d: [SIZE * 1.34, SIZE * .76], pitch: [1.28, 1.01], arc: -.73 },
  { end: 17, focus: 'launch', fov: 32, d: [18, 9], pitch: [.96, .52], arc: 1.13 },
  { end: 22.5, focus: 'wing', fov: 36, d: [14, 25], pitch: [.53, 1.07], arc: -1.23 },
  { end: 27, focus: 'line', fov: 18, d: [24, 16], pitch: [.40, .47], arc: .38, slide: 9 },
  { end: 32.5, focus: 'screen', fov: 33, d: [6.9, 14], pitch: [1.03, .69], arc: -1.18 },
  { end: 38, focus: 'sweep', fov: 42, d: [73, 29], pitch: [1.43, .72], arc: .85, slide: -34 },
  { end: 43.5, focus: 'impact', fov: 15, d: [17, 20], pitch: [.62, .73], arc: -.46 },
  { end: 49, focus: 'junction', fov: 46, d: [63, 151], pitch: [1.13, 1.44], arc: 1.01, slide: 19 },
  { end: 54.5, focus: 'ranks', fov: 38, d: [9, 34], pitch: [.48, 1.02], arc: -1.33, side: 1 },
  { end: 60, focus: 'fleet', fov: 34, d: [17, 8.8], pitch: [.84, .43], arc: -.94 },
  { end: 65.5, focus: 'line', fov: 21, d: [14.8, 11.2], pitch: [.72, .64], arc: .67, slide: 5 },
  { end: 71, focus: 'junction', fov: 43, d: [31, 111], pitch: [1.18, 1.54], arc: -.75, slide: 11 },
  { end: 76, focus: 'wing', fov: 32, d: [17, 13], pitch: [1.09, .51], arc: 1.19 },
  { end: 81.5, focus: 'fleet', fov: 29, d: [18, 5.65], pitch: [.65, .78], arc: 1.28 },
  { end: 88, focus: 'rise', fov: 45, d: [31, SIZE * 1.05], pitch: [.76, 1.19], arc: .93 },
];
const cycle = takes.at(-1).end;

// On the return, the squadrons have broken formation. Follow the firing
// lanes instead of chasing the old assembly points through empty sky.
const returnTakes = takes.map(take => {
  if (take.focus === 'escort')
    return { ...take, focus: 'fleet', d: [29, 32], pitch: [1.11, .65], arc: -.92, slide: 5.4 };
  if (take.focus === 'launch')
    return { ...take, focus: 'line', fov: 25, d: [23, 15], pitch: [.72, .54], slide: -5 };
  if (take.focus === 'wing')
    return { ...take, fov: 41, d: [27, 18], pitch: [1.06, .8] };
  if (take.focus === 'ranks')
    return { ...take, focus: 'fleet', d: [16, 25], pitch: [.85, 1.1], arc: .81 };
  if (take.focus === 'screen')
    return { ...take, fov: 39, d: [21, 27], pitch: [.96, .78] };
  return take;
});

function subject(focus, kind) {
  if (focus === 'fleet') return kind === 9 || kind === 13;
  if (focus === 'wing') return kind === 2 || kind === 7;
  if (focus === 'screen') return kind === 11;
  if (focus === 'impact') return kind === 8 || kind === 3;
  return false;
}

// Keep the two directions of fire separate. Otherwise return volleys cancel
// out the bearing. Pick a living subject from that volley to avoid
// another scan through all the armies.
function engagement(frame, feed, focus, side) {
  const { live } = frame;
  const lanes = new Map();
  const cell = 4, cells = Math.ceil(SIZE / cell) + 2;
  // For escorts and fleet duels, score cover on the flight decks.
  // A crowd on the ground below won't obstruct a broadside.
  const naval = focus === 'screen' || focus === 'fleet';
  let sky;
  if (focus === 'line' || focus === 'impact' || naval) {
    sky = new Float32Array(cells * cells);
    const point = {};
    for (let id = 1; id < live.order.length; id++) {
      if (!live.position(id, point)) continue;
      const lift = grandAltitude(live.roster[id].kind);
      if (naval && lift < grandAltitude(11)) continue;
      const index = (1 + Math.floor(point.x / cell)) * cells + 1 + Math.floor(point.z / cell);
      sky[index] += lift || .36;
    }
  }
  // Read the packed volley directly. Building complete motion indexes on
  // a seek would also reconstruct the impulses for thousands of other units.
  let budget = 4096;
  for (let t = frame.t; budget > 0 && t >= Math.max(1, frame.t - .5 / DT); t--) {
    const sample = feed.get(t);
    if (!sample) continue;
    budget -= sample.shots.length;
    for (let i = 0; i < sample.shots.length; i++) {
      const ids = sample.shotIds[i];
      if (!live.has(ids[0])) continue;
      const from = live.roster[ids[0]], to = live.roster[ids[1]];
      if (!to) continue;
      const shot = sample.shots[i];
      const x = shot[0] / 100, z = shot[1] / 100, tx = shot[2] / 100, tz = shot[3] / 100;
      const column = Math.floor((x + tx) / (2 * cell)), row = Math.floor((z + tz) / (2 * cell));
      const sector = (column + 1) * cells + row + 1;
      const key = (from.side * 3 + to.side) * cells * cells + sector;
      let lane = lanes.get(key);
      if (!lane) {
        const cover = sky ? sky[sector] + .5 * (sky[sector - 1] + sky[sector + 1] + sky[sector - cells] + sky[sector + cells]) : 0;
        lane = { x: 0, z: 0, dx: 0, dz: 0, lift: 0, weight: 0, best: 0, cover };
        lanes.set(key, lane);
      }
      const kind = from.kind, preferred = from.side === side;
      const match = subject(focus, kind);
      const duel = focus === 'fleet' && grandAltitude(to.kind) >= grandAltitude(11);
      const near = focus === 'rise' || focus === 'sweep' || focus === 'junction' || (focus === 'line' && !grandAltitude(kind));
      const value = match ? (duel ? 4 : 1) : near ? .4 : .025;
      const weight = value * (preferred ? 1.5 : 1);
      lane.x += weight * (x + tx);
      lane.z += weight * (z + tz);
      lane.lift += weight * (deck(kind) + deck(to.kind));
      lane.dx += weight * (tx - x);
      lane.dz += weight * (tz - z);
      lane.weight += weight;
      if (match) {
        const score = live.current(from.id)[5] / from.max + (duel ? 1 : 0) + spans[kind] + (t - frame.t) * .02;
        if (score > lane.best) {
          lane.best = score;
          lane.hero = from;
          lane.target = to.id;
        }
      }
    }
  }
  let best, top = 0;
  for (const lane of lanes.values()) {
    let rank = lane.weight / (1 + lane.cover * .045) ** 2;
    // The last overhead pass turns toward the junction of the three armies.
    if (focus === 'junction') {
      const x = lane.x / (2 * lane.weight) - mid, z = lane.z / (2 * lane.weight) - mid;
      rank /= 1 + (x * x + z * z) / 400;
    }
    if (best?.hero && !lane.hero) continue;
    if ((lane.hero && !best?.hero) || rank > top) {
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
  const actor = frame.steering.get(hero.id);
  const wing = focus === 'wing' || focus === 'screen';
  // At the cut, include both the firing ship and the midpoint of its
  // volley. Stacked shields can obscure either end of a close broadside.
  const sector = (1 + Math.floor(actor.x / cell)) * cells + 1 + Math.floor(actor.z / cell);
  const crowded = focus === 'screen' && Math.max(best.cover, sky[sector]) >= 4 * grandAltitude(11);
  const offset = focus === 'impact' ? .79 : focus === 'wing' ? .71 : .5;
  return {
    crowded, id: hero.id, target: best.target, x: actor.x, z: actor.z, lift: deck(hero.kind),
    yaw: (wing ? Math.atan2(dx, dz) : actor.bearing) + offset * Math.PI,
    leadX: wing ? x / (2 * weight) - actor.x : Math.sin(actor.bearing),
    leadZ: wing ? z / (2 * weight) - actor.z : Math.cos(actor.bearing),
  };
}

// Score all sight lines in one pass over nearby hulls. A large carrier can
// obscure the action even when its center misses the ray.
function broadside(live, at, take) {
  const pitch = (take.pitch[0] + take.pitch[1]) / 2;
  const slope = Math.tan(pitch);
  const radius = (at.startDistance + take.d[1]) / 2 * Math.cos(pitch);
  const options = [0, Math.PI, -.35, Math.PI + .35].map((angle) => {
    const yaw = at.yaw + angle, sx = Math.sin(yaw), sz = Math.cos(yaw);
    const edge = Math.max(Math.abs(at.x + sx * radius - mid), Math.abs(at.z + sz * radius - mid));
    return { yaw, sx, sz, blocked: Math.max(0, edge - mid + 2) * 8 };
  });
  const point = {};
  for (let id = 1; id < live.order.length; id++) {
    if (!live.position(id, point)) continue;
    const x = point.x - at.x, z = point.z - at.z;
    if (x * x + z * z > radius * radius + 25 || id === at.id) continue;
    const { kind } = live.roster[id];
    const span = spans[kind], rise = deck(kind) - at.lift;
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

// Cold frames group idle units separately. Stable roster order keeps the
// same sums and tie-breaks without unpacking or sorting all the draw rows.
function overview(live, yaw) {
  const point = {}, n = live.size;
  let x = 0, z = 0, spread = 0;
  for (let id = 1; id < live.order.length; id++) {
    if (!live.position(id, point)) continue;
    x += point.x;
    z += point.z;
    spread += point.x * point.x + point.z * point.z;
  }
  x = n ? x / n : mid;
  z = n ? z / n : mid;
  const extent = Math.sqrt(Math.max(0, spread / (n || 1) - x * x - z * z));
  return { x, z, lift: 1.36, yaw: yaw + .42, scale: Math.max(.24, Math.min(1.14, extent / (SIZE * .32))) };
}

function plan(s, frame, feed, take, side) {
  const { live } = frame;
  const home = s.armies[side].home;
  const yaw = Math.atan2(home.x - mid, home.z - mid);
  if (take.focus === 'field') return overview(live, yaw);
  const launch = take.focus === 'launch', ranks = take.focus === 'ranks';
  if (!launch && !ranks && take.focus !== 'escort') {
    const at = engagement(frame, feed, take.focus, side);
    if (at) {
      at.startDistance = at.crowded ? Math.max(10.25, take.d[0]) : take.d[0];
      if (take.focus === 'rise') at.field = overview(live, yaw);
      else if (take.focus !== 'sweep' && take.focus !== 'junction') at.yaw = broadside(live, at, take);
      at.slide = take.slide;
      return at;
    }
  }

  // The central bomber wedge leads the advance. The slower battleships
  // take the same approach later behind their escort screen.
  const advance = launch ? .68 : ranks ? .42 : 0;
  const tx = mix(home.x, mid, advance), tz = mix(home.z, mid, advance);
  const point = {};
  let anchor, survivor, closest = Infinity;
  for (let id = 1; id < live.order.length; id++) {
    if (!live.has(id)) continue;
    const spec = live.roster[id];
    if (!survivor || (survivor.side !== side && spec.side === side)) survivor = spec;
    if (spec.side !== side || spec.kind !== (launch ? 7 : 9)) continue;
    live.position(id, point);
    const range = (point.x - tx) ** 2 + (point.z - tz) ** 2;
    if (range < closest) {
      closest = range;
      anchor = spec;
    }
  }
  const actor = anchor ?? survivor;
  const at = actor
    ? { id: actor.id, lift: deck(actor.kind), yaw: yaw + (anchor ? launch ? -.53 : ranks ? .62 : 1.5 : 0) }
    : { x: mid, z: mid, lift: 1.36, yaw };
  if (take.focus === 'rise') at.field = overview(live, yaw);
  return at;
}

// LiveFeed starts at frame one. Choose the subject from the exact cut frame,
// even if the renderer first sees it several simulation steps later at 4×.
const plans = new WeakMap();
function shotPlan(s, feed, frame, lap, i) {
  let at = plans.get(frame);
  if (!at) {
    const take = (lap ? returnTakes : takes)[i];
    at = plan(s, frame, feed, take, (s.player + lap + (take.side ?? i)) % s.armies.length);
    plans.set(frame, at);
  }
  return at;
}

export function legionCamera(s, clock, aspect = 16 / 9, feed) {
  const lap = Math.floor(clock / cycle);
  const time = clock - lap * cycle;
  const i = takes.findIndex((take) => time < take.end);
  const take = (lap ? returnTakes : takes)[i];
  const start = takes[i - 1]?.end ?? 0;
  const cut = 1 + Math.round((lap * cycle + start) / DT);
  const at = shotPlan(s, feed, feed.get(cut), lap, i);
  // The live feed leads the lens by one step. Score the next exchange
  // between simulation commits, before the first draw uploads the new view.
  // Fast playback and seeks can jump this window and use the same plan above.
  if (take.end - time <= DT * .5) {
    const next = feed.get(1 + Math.round((lap * cycle + take.end) / DT));
    if (next) {
      const j = (i + 1) % takes.length;
      shotPlan(s, feed, next, j ? lap : lap + 1, j);
    }
  }
  const p = (time - start) / (take.end - start);
  const travel = take.focus === 'rise' ? 1 - (1 - p) ** 2.4 * (1 + 1.9 * p) : mix(p, p * p * (3 - 2 * p), .44);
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
    const a = feed.get(last).live.position(at.id);
    const b = feed.get(tick + 1)?.live.position(at.id) ?? a;
    const lead = take.focus === 'impact' ? .5 + travel * .76
      : take.focus === 'screen' ? .55 + travel * .81 : take.focus === 'fleet' ? .36 : 1;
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
  const d = Math.max(mix(at.startDistance ?? take.d[0], take.d[1], travel) * scale, floor + .55 - lift) * Math.max(1, Math.min(1.85, 1.36 / aspect));
  const pitch = Math.max(mix(...take.pitch, travel), Math.asin((floor - lift) / d));
  return { x: clamp(x), z: clamp(z), d, pitch, yaw, lift, fov: take.fov, focalActor: at.id ?? 0, focalTarget: at.target ?? 0 };
}
