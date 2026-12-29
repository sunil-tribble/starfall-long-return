import { airborne, altitude, grandAltitude } from '../armada/catalog.js?v=253a7bcc1355';

// Index the immutable feed, never the order of frames presented. Pauses, seeks
// and the two simultaneous cameras must resolve to the same pose and impacts.
export const tracked = (kind) => kind === 0 || kind === 3 || kind === 8;
const indexes = new WeakMap();
const tile = (x, z) => x * 65536 + z;
const tau = Math.PI * 2;
const limit = (x) => Math.max(0, Math.min(1, x));
const angle = (x, z) => Math.atan2(x, z);
const wrap = (a) => a - tau * Math.floor((a + Math.PI) / tau);

export function motionIndex(frame) {
  if (!frame) return;
  let data = indexes.get(frame);
  if (data) return data;
  const lift = frame.grand ? grandAltitude : altitude;
  const live = frame.live ?? new Map(),
    byTile = frame.shots?.length && !frame.shotIds ? new Map() : null,
    shots = [],
    aim = new Map(),
    impulses = new Map();
  if (!frame.live)
    for (const u of frame.units) {
      live.set(u[0], u);
      byTile?.set(tile(u[3], u[4]), u);
    }
  for (let i = 0; i < (frame.shots?.length ?? 0); i++) {
    const [x, z, tx, tz] = frame.shots[i];
    // Aircraft can occupy the same X/Z as a ground unit. Only the historic
    // coordinate-only feeds need the tile lookup. Never borrow its crew in live play.
    const ids = frame.shotIds?.[i];
    const unit = ids ? live.get(ids[0]) ?? frame.fallen?.get(ids[0]) : byTile.get(tile(x, z));
    const target = ids ? live.get(ids[1]) ?? frame.fallen?.get(ids[1]) : byTile.get(tile(tx, tz));
    const vertical = x === tx && z === tz && !!unit && !!target && lift(unit[1]) !== lift(target[1]);
    const fatal = !!target && !live.has(target[0]);
    shots.push({
      from: unit, to: target, x: x / 100, z: z / 100, tx: tx / 100, tz: tz / 100,
      fatal, vertical, guided: !!frame.grand && !fatal && unit?.[1] === 3 && airborne(target?.[1]),
    });
    if (tx === x && tz === z && !vertical) continue;
    // Grand Battle emits the primary shot before broadside and blast
    // contacts. The extra hits carry impulses without swinging the hull.
    if (unit && (!frame.grand || !aim.has(unit[0])))
      aim.set(unit[0], {
        bearing: vertical ? undefined : angle(tx - x, tz - z),
        elevation: 0.36 * (lift(target?.[1]) - lift(unit[1])) / lift(9),
      });
    // Resolve both ends while the event still owns its world-space direction.
    // Opposing impacts can cancel the roll but still compress the suspension.
    if (vertical) continue;
    const range = Math.hypot(tx - x, tz - z);
    for (const actor of [unit, target]) {
      if (!actor || (actor === unit && !tracked(actor[1]))) continue;
      const force = actor === unit ? -0.62 : unit?.[1] === 8 || unit?.[1] === 9 ? 1.26 : 0.91;
      const load = impulses.get(actor[0]) ?? { x: 0, z: 0, weight: 0 };
      load.x += ((tx - x) * force) / range;
      load.z += ((tz - z) * force) / range;
      load.weight += Math.abs(force);
      impulses.set(actor[0], load);
    }
  }
  data = { live, shots, aim, impulses, t: frame.t, steering: frame.steering, grand: frame.grand };
  indexes.set(frame, data);
  return data;
}

// Older Grand Battle frames keep their raw shots and actor data. Drop
// the derived contacts and their row references until an actual seek.
export function releaseMotionIndex(frame) {
  indexes.delete(frame);
}

export function shotActors(frame) {
  return motionIndex(frame).shots;
}

// Assault, line and strike units fire kinetic rounds. Electrical emitters
// make immediate contact, including when the arc budget is full.
export function kinetic(shot) {
  const kind = shot.from?.[1];
  return kind === 3 || kind === 5 || kind === 7;
}

// Campaign kinetics fit one tick. Grand Battle uses a separate history
// budget for the longer climb to a target on a higher flight deck.
export const maxFlight = 1;
export const missileFlight = 2.6;
export function flight(shot, range) {
  // The simulation has already replaced a lethal target with a wreck.
  // End that streak at the breach. Other rounds take up to one tick.
  if (!shot.to || shot.fatal || !kinetic(shot)) return 0;
  if (shot.guided) return missileFlight;
  return Math.min(maxFlight, 0.28 + 0.13 * (range ?? Math.hypot(shot.tx - shot.x, shot.tz - shot.z)));
}

// Monotone cubic interpolation passes through each recorded tile. The harmonic
// tangent goes to zero at stops and reversals, so a tank never overshoots.
function tangent(a, b) {
  return a * b > 0 ? (2 * a * b) / (a + b) : 0;
}
function curve(prev, a, b, next, t, tracks = false) {
  const distance = b - a;
  const start = tangent(a - prev, distance);
  const end = tangent(distance, next - b);
  const blend = t * (1 - t);
  // Flatten the apex of a true reversal. The extra term vanishes with
  // its derivative at both samples and leaves through-traffic untouched.
  const ease = tracks ? ((next - b) * distance < 0 ? 1 : 0) - ((a - prev) * distance < 0 ? 1 : 0) : 0;
  return (
    a +
    t * t * (3 - 2 * t) * distance +
    blend * ((1 - t) * start - t * end + ease * blend * distance * (1 - 16 * blend * blend))
  );
}

// A legal tile swap can send two straight interpolants through one another.
// Bend only the interval between samples. Split the detour between movers,
// leaving a parked neighbor fixed. The normal reverses when a and b swap.
function passingOffsets(current, next) {
  if (current.passing) return current.passing;
  const paths = [];
  const offsets = new Map();
  function divert(id, x, z) {
    const p = offsets.get(id);
    if (p) {
      p.x += x;
      p.z += z;
    } else offsets.set(id, { x, z });
  }
  for (const [id, u] of current.live) {
    const v = next.live.get(id);
    if (!v || airborne(u[1])) continue;
    const x = u[3],
      z = u[4],
      dx = v[3] - x,
      dz = v[4] - z;
    const moving = dx !== 0 || dz !== 0;
    for (const p of paths) {
      if (!moving && !p.moving) continue;
      const rx = x - p.x,
        rz = z - p.z;
      const vx = dx - p.dx,
        vz = dz - p.dz;
      if (Math.abs(rx) >= Math.abs(vx) + 85 || Math.abs(rz) >= Math.abs(vz) + 85) continue;
      const vv = vx * vx + vz * vz;
      const along = -(rx * vx + rz * vz);
      if (along <= 0 || along >= vv) continue;
      const speed = Math.sqrt(vv);
      const side = (rx * vz - rz * vx) / speed;
      if (Math.abs(side) >= 85) continue;
      const t = along / vv;
      const peak = Math.max(0.57, 4 * t * (1 - t));
      const steer =
        ((side < 0 ? -1 : 1) * (85 - Math.abs(side))) / (100 * speed * peak * (moving && p.moving ? 2 : 1));
      if (moving) divert(id, vz * steer, -vx * steer);
      if (p.moving) divert(p.id, -vz * steer, vx * steer);
    }
    paths.push({ id, x, z, dx, dz, moving });
  }
  for (const p of offsets.values()) {
    const scale = Math.max(1, Math.hypot(p.x, p.z) / 0.86);
    p.x /= scale;
    p.z /= scale;
  }
  current.passing = offsets;
  return offsets;
}

export function poseWindow(replay, tick) {
  const t = Math.floor(tick);
  const rows = [];
  for (let i = -9; i <= 5; i++) rows.push(motionIndex(replay.get(t + i)));
  return { rows, alpha: tick - t, replay };
}

function directions(rows, center, id, kind, side, articulated, armada) {
  const home = (side ? Math.PI : 0) + Math.PI * 0.25;
  const fixed = kind === 6 || kind === 10;
  const reverse = !armada && tracked(kind);
  const preference = Math.sin(id * 2.398);
  // Sample the steering arc slightly earlier or later per chassis. This
  // breaks up synchronized turns without moving a unit off its replay path.
  const leadTime = !armada && (kind === 3 || kind === 8) ? 0.42 * preference - 0.18 : 0;
  const steering = reverse ? 0.29 : 0.51;
  let courseX = 0,
    courseZ = 0;
  let weight = 0.35,
    steer = 0.061 * preference,
    speed = 0;
  let p;
  for (let i = center - 7; i <= center + 3; i++) {
    const q = rows[i]?.live.get(id);
    if (q && p && !fixed) {
      const dx = q[3] - p[3],
        dz = q[4] - p[4];
      if (dx || dz) {
        const dt = center + 0.5 - i;
        const influence =
          kind === 9
            ? Math.max(0, 1 - Math.abs(dt) / (dt < 0 ? 3.5 : 6))
            : Math.exp(-((dt + leadTime) ** 2) * steering) *
              Math.min(1.36, (Math.abs(dx) + Math.abs(dz)) * 0.006 + 0.43);
        if (airborne(kind)) {
          const lift = Math.exp(-((dt - 0.64) ** 2) * 0.17);
          courseX += dx * lift;
          courseZ += dz * lift;
        }
        let da = wrap(angle(dx, dz) - home);
        // Tracked vehicles can back out of a crowded tile without spinning
        // around for a single reverse step.
        if (reverse && Math.abs(Math.abs(da) - Math.PI / 2) < 0.0001)
          da = (Math.sign(preference) * Math.PI) / 2;
        else if (reverse && Math.abs(da) > Math.PI / 2) da -= Math.sign(da) * Math.PI;
        steer += da * influence;
        weight += influence;
        speed += Math.max(0, 1 - Math.abs(dt) / 2) * 0.5;
      }
    }
    p = q;
  }
  let yaw = home + steer / weight;
  let last,
    upcoming,
    fireAge = Infinity,
    until = Infinity;
  for (let i = center; i >= center - 8; i--) {
    last = rows[i]?.aim.get(id);
    if (last) {
      fireAge = center - i;
      break;
    }
  }
  for (let i = center + 1; i <= center + 3; i++) {
    upcoming = rows[i]?.aim.get(id);
    if (upcoming) {
      until = i - center;
      break;
    }
  }
  // Acquire over three ticks or the whole gap between successive shots.
  // A burst must not truncate the movement samples that orient the hull.
  const hold = limit((8 - fireAge) / 5);
  const lead = limit(1 - until / Math.min(3, fireAge + until));
  const turn = lead * lead * (3 - 2 * lead);
  const rest = articulated && kind === 10 ? yaw + 0.37 * Math.sin(rows[center].t * 0.045 + id) : yaw;
  let bearing = rest + wrap((last?.bearing ?? rest) - rest) * hold;
  const elevation = (last?.elevation ?? 0) * hold * (1 - turn) + (upcoming?.elevation ?? 0) * turn;
  bearing += wrap((upcoming?.bearing ?? bearing) - bearing) * turn;
  if (airborne(kind)) {
    // Aircraft can discharge sideways. A new shot must not pivot the
    // whole airframe away from its velocity while it is still in flight.
    const authority = limit(Math.hypot(courseX, courseZ) / 174);
    yaw = bearing + wrap(angle(courseX, courseZ) - bearing) * authority;
  } else if (!reverse && kind !== 6 && !articulated) yaw = bearing;
  return { yaw, bearing, elevation, speed: limit(speed), fireAge };
}

function pulse(x) {
  const w = Math.max(0, 1 - Math.abs(x));
  return w * w * (3 - 2 * w);
}

// A short compression stroke followed by a weaker rebound. Resolve the
// spring from velocity changes and shot events in replay time so seeking
// into a turn gives the same load as watching it from the beginning.
function chassisLoad(rows, id, kind, yaw, t) {
  let x = 0,
    z = 0,
    load = 0,
    pushX = 0,
    pushZ = 0;
  // Live acceleration becomes observable one sample later. An absent
  // future sample would otherwise trigger a phantom brake at every tick.
  const live = !!rows[9].steering;
  for (let i = live ? 2 : 7; i <= (live ? 9 : 10); i++) {
    const age = 9 + t - i;
    const u = rows[i]?.live.get(id);
    if (!u) continue;
    const impulse = rows[i].impulses.get(id);
    if (impulse && age >= 0) {
      // Campaign frames are 50 ms apart. The first stroke outlasts the
      // flash, then the loaded tracks pull the chassis back through rest.
      const shock = live
        ? pulse((age - 1.6) / (age < 1.6 ? 1.6 : 2.9)) - 0.3 * pulse((age - 5.2) / 2.8)
        : pulse((age - 0.47) / 0.47) - 0.24 * pulse((age - 1.26) / 0.78);
      pushX += impulse.x * shock;
      pushZ += impulse.z * shock;
      load += impulse.weight * shock;
    }
    if (age >= 6) continue;
    // A campaign step can be just 0.07 tiles. Unrounded steering samples
    // avoid shaking a cruising hull when the replay grid rounds to 0.01.
    const p = rows[i].steering?.get(id);
    const prev = live ? (rows[i - 1]?.steering?.get(id) ?? p) : (rows[i - 1]?.live.get(id) ?? u);
    const next = live ? rows[i + 1]?.steering?.get(id) : (rows[i + 1]?.live.get(id) ?? u);
    const dx = live ? (next ? prev.x + next.x - 2 * p.x : 0) : (prev[3] + next[3] - 2 * u[3]) / 100;
    const dz = live ? (next ? prev.z + next.z - 2 * p.z : 0) : (prev[4] + next[4] - 2 * u[4]) / 100;
    if (dx || dz) {
      const transfer = live
        ? 9.3 * (pulse((age - 1.5) / 1.5) - 0.24 * pulse((age - 3.91) / 2.08))
        : pulse((age - 0.16) / 0.94) - 0.19 * pulse((age - 1.4) / 0.86);
      x += dx * transfer;
      z += dz * transfer;
      load += 0.67 * Math.hypot(dx, dz) * transfer;
    }
  }
  if (!x && !z && !load && !pushX && !pushZ)
    return { suspension: 0, bank: 0, compression: 0, shiftX: 0, shiftZ: 0 };
  x -= 1.32 * pushX;
  z -= 1.32 * pushZ;
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  const response = kind === 8 ? 0.82 : 1;
  // Limit the combined displacement of a volley in world space. Keep
  // it out of the recorded path and the track odometer.
  const slide = (0.073 * response) / Math.sqrt(1 + pushX * pushX + pushZ * pushZ);
  // Positive pitch lowers the nose (+Z). Positive roll unloads the +X track.
  return {
    shiftX: pushX * slide,
    shiftZ: pushZ * slide,
    suspension: 0.119 * Math.tanh((-x * sin - z * cos) * response),
    bank: 0.104 * Math.tanh((x * cos - z * sin) * response),
    compression: 0.019 * Math.tanh(load * response),
  };
}

function pastHeight({ rows, alpha }, i, id, sample) {
  const a = rows[i]?.live.get(id),
    b = rows[i + 1]?.live.get(id);
  if (!a || !b) return;
  const x = (a[3] + alpha * (b[3] - a[3])) / 100;
  const z = (a[4] + alpha * (b[4] - a[4])) / 100;
  return sample(x, z);
}

// Compare consecutive 200 ms sections of the actual ford. A steepening
// approach lifts the leading end. As the rear clears the lip the nose
// dips again. A constant grade is already handled by the four supports.
export function gradeTransfer(samples, id, sample, y, span) {
  const { rows, alpha } = samples;
  if (!rows[9].steering) return 0;
  const earlier = pastHeight(samples, 1, id, sample);
  if (earlier === undefined) return 0;
  const middle = pastHeight(samples, 5, id, sample);
  if (middle === undefined) return 0;
  const change = (y - middle) - (middle - earlier);
  // Fade in once we have an unbroken history after a spawn or a restore.
  const weight = rows[0]?.live.has(id) ? 1 : alpha;
  return -0.14 * weight * Math.tanh((12 * change) / span);
}

// Orient the reaction in the struck actor's current frame. A miss, a
// discharge or a repair cannot move a joint. Keep the peak visible past
// the contact flash, then let the load cross zero once before settling.
export function impactLoad({ rows, alpha }, id, yaw) {
  let x = 0, z = 0, load = 0;
  const live = !!rows[9].steering;
  const hits = rows[9].grand ? rows[9].live.hits(id) : -1;
  for (let i = 9; i > (live ? 0 : 6); --i) {
    if (!(hits & (1 << (9 - i)))) continue;
    const after = rows[9].grand ? rows[i]?.live.current(id) : rows[i]?.live.get(id);
    const before = rows[9].grand ? rows[i - 1]?.live.current(id) : rows[i - 1]?.live.get(id);
    if (!before || !after) break;
    const drop = before[5] - after[5];
    if (!(drop > 0)) continue;
    const age = (9 + alpha - i) * (live ? 1 : 3);
    const stroke = pulse((age - 2) / (age < 2 ? 2 : 3.1)) - 0.29 * pulse((age - 6.2) / 2.8);
    const pressure = stroke * (0.64 + 0.63 * limit((7 * drop) / after[6]));
    load += pressure;
    const impact = rows[i].impulses.get(id);
    if (!impact) continue;
    x += (pressure * impact.x) / impact.weight;
    z += (pressure * impact.z) / impact.weight;
  }
  if (!load && !x && !z) return;
  const scale = 1 / Math.sqrt(1 + x * x + z * z);
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  return {
    x: x * scale,
    z: z * scale,
    lateral: (x * cos - z * sin) * scale,
    forward: (x * sin + z * cos) * scale,
    load: Math.tanh(load),
  };
}

// Read the most recent actual health loss from the fixed-step feed. The
// firing flag also covers misses, so it cannot establish damage to armor.
export function plateHeat({ rows, alpha }, id) {
  let after = rows[9].live.get(id);
  for (let i = 8; i >= 0; i--) {
    const before = rows[i]?.live.get(id);
    if (!before) break;
    const drop = before[5] - after[5];
    if (drop > 0) {
      const t = (8 - i + alpha) / 9;
      return (1 - t) ** 2 * (0.5 + 0.5 * limit(6 * drop / after[6]));
    }
    after = before;
  }
  return 0;
}

// Distant ranks retain the actual trajectory, bank and stride phase.
// Leave the per-hit suspension, recoil and turret work for the near pass.
export function formationMotion(u, { rows, alpha: t }, out = {}) {
  const id = u[0];
  const current = rows[9].steering, next = rows[10]?.steering;
  // A live draw can interpolate the dense buffers directly. Seeking across
  // a retired frame still needs its history reconstructed from a keyframe.
  if (current.data && (!next || next.data)) return current.interpolate(id, next, t, out);
  const a = current.sample(id);
  const b = next?.sample(id) ?? a;
  out.x = a.x + (b.x - a.x) * t;
  out.z = a.z + (b.z - a.z) * t;
  out.yaw = a.yaw + wrap(b.yaw - a.yaw) * t;
  out.bank = a.bank + (b.bank - a.bank) * t;
  out.speed = a.speed + (b.speed - a.speed) * t;
  out.fireAge = a.fireAge + t;
  const r = 1 - t;
  out.travel = r * a.travel + t * b.travel;
  out.corner = r * a.corner + t * b.corner;
  out.drive = r * a.drive + t * b.drive;
  out.steer = r * a.steer + t * b.steer;
  out.load = r * a.load + t * b.load;
  out.grand = true;
  return out;
}

// Draw loops can supply scratch storage. Seeks and other retained samples
// receive their own pose by default, even when two cameras share a feed.
export function unitMotion(u, window, articulated = false, armada = false, out = {}) {
  const { rows, alpha: t } = window;
  const [id, kind, side, x, z] = u;
  const tracks = !armada && tracked(kind);
  const air = airborne(kind);
  const steering = rows[9].grand ? rows[9].steering.sample(id) : rows[9].steering?.get(id);
  // Preserve the timing of shared passing arcs. A delayed reverse there
  // would send the other vehicle through a slower-moving chassis.
  const arc = !steering && t && rows[10] && passingOffsets(rows[9], rows[10]).get(id);
  // Resolve both endpoints independently. Wrapping against a changing
  // heading mid-turn can flip a half-completed turn through 180 degrees.
  const a = steering ?? directions(rows, 9, id, kind, side, articulated, armada);
  const b = steering
    ? (rows[9].grand ? rows[10]?.steering.sample(id) : rows[10]?.steering.get(id)) ?? a
    : (t || air) && rows[10]
      ? directions(rows, 10, id, kind, side, articulated, armada)
      : a;
  // Live paths already resolve collisions. Without a lookahead sample,
  // a cubic endpoint would brake every step. Grand Battle also tracks
  // close aircraft at the full precision of the simulation.
  let px, pz;
  if (rows[9].grand) {
    px = a.x + (b.x - a.x) * t;
    pz = a.z + (b.z - a.z) * t;
  } else if (steering) {
    const dest = rows[10]?.live.get(id) ?? u;
    px = (x + (dest[3] - x) * t) / 100;
    pz = (z + (dest[4] - z) * t) / 100;
  } else {
    const prev = rows[8]?.live.get(id) ?? u;
    const dest = rows[10]?.live.get(id) ?? u;
    const next = rows[11]?.live.get(id) ?? dest;
    px = curve(prev[3], x, dest[3], next[3], t, tracks && !arc) / 100;
    pz = curve(prev[4], z, dest[4], next[4], t, tracks && !arc) / 100;
  }
  if (arc) {
    const amount = 4 * t * (1 - t);
    px += arc.x * amount;
    pz += arc.z * amount;
  }
  let bank = steering ? a.bank + (b.bank - a.bank) * t : 0;
  if (air && !steering) {
    // Resolve roll and heading at both ends using the same neighborhood.
    // Heading changes have inertia even when focus shifts to a new target.
    const before = rows[8]?.live.has(id) ? directions(rows, 8, id, kind, side, false).yaw : a.yaw;
    const after = rows[11]?.live.has(id) ? directions(rows, 11, id, kind, side, false).yaw : b.yaw;
    const prior = wrap(a.yaw - before),
      turn = wrap(b.yaw - a.yaw),
      nextTurn = wrap(after - b.yaw);
    a.yaw += 0.24 * turn - 0.32 * prior;
    if (b !== a) b.yaw += 0.24 * nextTurn - 0.32 * turn;
    bank = (kind === 2 || kind === 7 ? -0.31 : -0.12) * Math.tanh(((1 - t) * prior + turn + t * nextTurn) * 0.86);
  }
  let yaw = a.yaw + wrap(b.yaw - a.yaw) * t;
  let suspension = 0,
    compression = 0,
    shiftX = 0,
    shiftZ = 0;
  if (tracks) {
    // Follow the steering arc with continuous angular velocity. At a change
    // of turn direction the tangent brakes to zero before turning back.
    if (!steering && t && b !== a) {
      const before = rows[8]?.live.has(id) ? directions(rows, 8, id, kind, side, articulated).yaw : a.yaw;
      const after = rows[11]?.live.has(id) ? directions(rows, 11, id, kind, side, articulated).yaw : b.yaw;
      yaw = curve(before, a.yaw, b.yaw, after, t);
    }
    ({ suspension, bank, compression, shiftX, shiftZ } = chassisLoad(rows, id, kind, yaw, t));
  } else if ((armada || kind !== 5) && kind !== 6 && u[5] < u[6] && (!rows[9].grand || rows[9].live.hits(id))) {
    // Suits solve around planted ankles. The Spire yields at the upper
    // bearing only. Airframes can translate without dragging contact points.
    const hit = impactLoad(window, id, yaw);
    if (hit) {
      const response = kind === 2 || kind === 7 ? 1 : kind === 9 || kind === 13 ? 0.39 : 0.5;
      if (air) {
        shiftX = 0.144 * response * hit.x;
        shiftZ = 0.144 * response * hit.z;
        compression = 0.042 * response * hit.load;
      }
      bank -= 0.25 * response * hit.lateral;
      suspension = 0.21 * response * hit.forward;
    }
  }
  const bearing = a.bearing + wrap(b.bearing - a.bearing) * t;
  const elevation = a.elevation + (b.elevation - a.elevation) * t;
  const speed = a.speed + (b.speed - a.speed) * t;
  // Only the campaign has a continuous travel record. The theater can
  // seek directly into a distant tile replay, so it must use its own clock.
  let locomotion;
  if (armada && steering) {
    locomotion = out.locomotion ?? {};
    locomotion.grand = !!rows[9].grand;
    const r = 1 - t;
    locomotion.travel = (a.travel ?? 0) * r + (b.travel ?? 0) * t;
    locomotion.corner = (a.corner ?? 0) * r + (b.corner ?? 0) * t;
    locomotion.drive = (a.drive ?? 0) * r + (b.drive ?? 0) * t;
    locomotion.steer = (a.steer ?? 0) * r + (b.steer ?? 0) * t;
    locomotion.load = (a.load ?? 0) * r + (b.load ?? 0) * t;
    locomotion.work = (a.work ?? 0) * r + (b.work ?? 0) * t;
  }
  const fireAge = a.fireAge + t;
  let recoil = 0;
  if (fireAge < 4)
    for (let i = 0; i < 4; i++) {
      if (!rows[9 - i]?.aim.has(id)) continue;
      const t0 = i + t;
      // Consecutive shots overlap the settling stroke instead of resetting the
      // joint to its rest pose on every integer tick.
      recoil += (1 - recoil) * Math.sin(Math.min(0.5, t0) * Math.PI) * (1 - t0 / 4) ** 2;
    }
  out.x = px;
  out.z = pz;
  out.yaw = yaw;
  out.bank = bank;
  out.suspension = suspension;
  out.compression = compression;
  out.shiftX = shiftX;
  out.shiftZ = shiftZ;
  out.bearing = bearing;
  out.elevation = elevation;
  out.speed = limit(speed);
  out.locomotion = locomotion;
  out.recoil = recoil;
  out.fireAge = fireAge;
  return out;
}
