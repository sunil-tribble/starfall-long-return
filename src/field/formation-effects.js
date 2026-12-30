// The steppe can have more aircraft aloft than a campaign has troops.
// Spend the existing instanced streams in order of projected importance.
import { airborne, grandAltitude, fallTicks, frameSlot, slotKind } from '../armada/catalog.js';
import { flight, maxFlight, missileFlight, shotActors } from './motion.js';
import { scorchTicks, wreckTicks } from './salvage.js';

const T = globalThis.THREE;
export const isFleet = kind => kind === 9 || kind === 11 || kind === 13;
export const beamTicks = kind => kind === 9 || kind === 13 ? 3.65 : kind === 11 || kind === 4 ? 2.81 : 1.45;
const exhaust = [0x39bcff, 0xff4519, 0xb055ff];
const vapor = [0xafdaed, 0xf5b79e, 0xdabef4];
const closest = (a, b) => b.score - a.score;
const tip = new T.Vector3();
const wakeSamples = [3, 7, 12, 18];
const poseAt = (rows, id) => rows?.wake ? rows.wake(id) : rows?.get(id);
const rank = id => Math.imul(id, 0x9e3779b1) >>> 0;
const noBlockers = [];
export const maxWrecks = 212;
const missileFade = 2.4;
const contactTicks = 5;
const deck = grandAltitude(13);
const lastLanding = fallTicks(deck);
const sector = (x, z, columns) => (z >> 4) * columns + (x >> 4);

// Project each 16-tile column once. Its whole height, plume reach and
// corner depths must fit outside the frustum before it can be rejected.
function visibleSectors(p, columns, visible) {
  const radius = i => 8 * (Math.abs(p[i]) + Math.abs(p[i + 8])) + deck * 0.5 * Math.abs(p[i + 4]);
  const width = radius(0) + 3 * (3 + deck), height = radius(1) + 3 * (3 + deck);
  const depth = p[15] + p[7] * deck * 0.5 + radius(3);
  const cx = p[12] + p[4] * deck * 0.5, cy = p[13] + p[5] * deck * 0.5;
  let i = 0;
  for (let z = 8; z < columns * 16; z += 16) {
    for (let x = 8; x < columns * 16; x += 16) {
      const d = depth + p[3] * x + p[11] * z;
      visible[i++] = d > 0 && Math.abs(cx + p[0] * x + p[8] * z) <= d + width &&
        Math.abs(cy + p[1] * x + p[9] * z) <= d + height;
    }
  }
}

// A min-heap keeps only the best candidates. Accepted rows are reused
// across draws, including the pose matrices. Sort just the winning entries.
class Shortlist {
  constructor(capacity, unique = false) {
    this.rows = Array.from({ length: capacity }, () => ({ score: 0 }));
    if (unique) this.byTarget = new Map();
    this.count = 0;
  }
  get cutoff() {
    return this.count < this.rows.length ? 0 : this.rows[0].score;
  }
  offer(score, target) {
    const a = this.rows;
    if (this.count === a.length && score <= a[0].score) return;
    // A later, closer contact can replace the same target's earlier
    // impact. Retain only the visible winners, never every hit actor.
    const previous = this.byTarget?.get(target);
    if (previous && score <= previous.score) return;
    let i = previous ? previous.index : this.count;
    let entry;
    if (!previous && i < a.length) {
      entry = a[i];
      this.count++;
      while (i && a[(i - 1) >> 1].score > score) {
        a[i] = a[(i - 1) >> 1];
        if (this.byTarget) a[i].index = i;
        i = (i - 1) >> 1;
      }
    } else {
      if (!previous) i = 0;
      entry = a[i];
      if (this.byTarget) this.byTarget.delete(entry.target);
      while (2 * i + 1 < this.count) {
        let child = 2 * i + 1;
        if (child + 1 < this.count && a[child + 1].score < a[child].score) child++;
        if (a[child].score >= score) break;
        a[i] = a[child];
        if (this.byTarget) a[i].index = i;
        i = child;
      }
    }
    if (this.byTarget) {
      entry.target = target;
      entry.index = i;
      this.byTarget.set(target, entry);
    }
    entry.score = score;
    a[i] = entry;
    return entry;
  }
  sorted() {
    return this.rows.slice(0, this.count).sort(closest);
  }
}

// Rigs merge their meshes before deployment. Locate weapon and exhaust
// outlets once, favoring luminous vertices on the fixed hull.
function portsAt(rig, forward, across, height) {
  const { position, glow, joint } = rig.parts[0].geo.attributes;
  const span = rig.unit.span;
  const ports = [];
  for (const sign of [-1, 1]) {
    let best = Infinity, index = 0;
    for (let i = 0; i < position.count; i++) {
      const x = sign * position.getX(i) / span - across;
      const y = position.getY(i) / rig.high - height;
      const z = position.getZ(i) / span - forward;
      const heat = glow ? Math.max(glow.getX(i), glow.getY(i), glow.getZ(i)) : 0;
      const score = x * x + 0.18 * y * y + z * z - 0.091 * heat + (joint?.getW(i) ? 0.04 : 0);
      if (score < best) {
        best = score;
        index = i;
      }
    }
    const port = new T.Vector3().fromBufferAttribute(position, index);
    if (!ports.length || ports[0].distanceTo(port) > span * 0.08) ports.push(port);
  }
  return ports;
}

// Resolve launch order once per feed sample. A battleship or bomber
// reports its primary contact first, followed by the other real hits.
function prepareShots(shots, columns) {
  const lanes = [], guided = [];
  let last, primary, barrel = 0;
  for (const shot of shots) {
    if (!shot.from || !shot.to || (!shot.vertical && shot.x === shot.tx && shot.z === shot.tz)) continue;
    const [id, kind] = shot.from;
    barrel = id === last ? barrel + 1 : 0;
    last = id;
    if (!barrel) primary = shot;
    const starboard = (shot.tx - primary.tx) * (primary.tz - primary.z) >
      (shot.tz - primary.tz) * (primary.tx - primary.x);
    const duration = shot.guided ? missileFade : beamTicks(kind);
    const delay = flight(shot);
    const lane = {
      shot, id, target: shot.to[0], delay, barrel, starboard,
      origin: sector(shot.x, shot.z, columns), destination: sector(shot.tx, shot.tz, columns),
      cellX: Math.floor(shot.tx / 2), cellZ: Math.floor(shot.tz / 2),
      until: delay + duration, fromY: grandAltitude(kind), toY: grandAltitude(shot.to[1]),
      weight: shot.guided ? 2.85 : isFleet(kind) ? 2.3 : kind === 7 || kind === 4 ? 1.74 : airborne(kind) ? 1.32 : 1,
    };
    lanes.push(lane);
    if (shot.guided) guided.push(lane);
  }
  // Keep whole salvos together at orbital scale. Never decimate a
  // focal exchange or a close-up, regardless of the global firing rate.
  const limit = 4294967296 * 320 / lanes.length;
  const wide = lanes.length > 680 ? lanes.filter(lane => rank(lane.id) < limit * lane.weight) : lanes;
  return { source: shots, lanes, wide, guided };
}

export class FormationEffects {
  constructor(roster) {
    this.mounts = roster.map((rig, slot) => airborne(slotKind(slot)) && portsAt(rig, -0.55, 0.14, 0.46));
    this.batteries = roster.map((rig, slot) => slotKind(slot) === 9 && portsAt(rig, 0.17, 0.19, 0.68));
    this.projection = new T.Matrix4();
    this.moving = new Shortlist(144);
    this.path = wakeSamples.map(() => ({}));
    this.rounds = new Shortlist(152);
    this.contacts = new Shortlist(70, true);
    this.losses = new Shortlist(maxWrecks);
    this.shots = new Array(Math.ceil(missileFlight + contactTicks));
  }
  reset(field) {
    this.moving.count = this.rounds.count = this.contacts.count = this.losses.count = 0;
    this.contacts.byTarget.clear();
    this.missiles = 0;
    this.field = field;
    if (field) this.view(field);
  }
  view(field) {
    const { camera } = field;
    this.field = field;
    this.focus = field.focalActor || field.unitView;
    this.target = field.focalTarget;
    // Sample progressively smaller subsets as aircraft shrink to pixels.
    // Fixed per-actor ranks prevent shimmer during an orbital pullback.
    const size = field.size ?? 360;
    const distance = Math.min(field.distance, size);
    this.exhaustLimit = 4294967296 * 3200 / (distance * distance);
    const columns = (size >> 4) + 1;
    if (this.columns !== columns) {
      this.columns = columns;
      this.visible = new Uint8Array(columns * columns);
      this.wreckFrames = new WeakMap();
      this.shots.fill(null);
    }
    this.cull = camera && field.distance < size * 0.45;
    this.maxLoss = this.focus || this.target ? 12 : 1 + 0.37 * deck;
    if (camera) {
      const p = this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements;
      if (this.cull) visibleSectors(p, columns, this.visible);
      const near = p[15] + size * (Math.min(0, p[3]) + Math.min(0, p[11])) + deck * Math.min(0, p[7]);
      this.maxLoss /= 0.22 + Math.max(0, near) / field.distance;
    }
  }
  exhaust(id) {
    return id === this.focus || id === this.target || rank(id) < this.exhaustLimit;
  }
  // An orbital view can interpolate entire ranks on the GPU. Query
  // only this prefix for engine matrices. The fixed deployment includes
  // casualties, so the caller still checks the current live roster.
  exhaustIds(field, packedAir) {
    const { deployed } = field.formation;
    if (this.deployed !== deployed) {
      this.deployed = deployed;
      this.aircraftIds = deployed.filter(u => airborne(u.kind)).map(u => u.id)
        .sort((a, b) => rank(a) - rank(b));
      this.flying = new Set(this.aircraftIds);
      this.visibleIds = [];
    }
    // Warm the deployment index even on a close opening shot. CPU
    // actors emit their own trails, so only packed aircraft need a scan.
    const ids = this.visibleIds;
    ids.length = 0;
    if (!packedAir) return ids;
    if (this.exhaustLimit >= 4294967296) return this.aircraftIds;
    for (const id of this.aircraftIds) {
      if (rank(id) >= this.exhaustLimit) break;
      ids.push(id);
    }
    for (const id of [this.focus, this.target]) {
      if (id && rank(id) >= this.exhaustLimit && this.flying.has(id) && !ids.includes(id)) ids.push(id);
    }
    return ids;
  }
  priority(x, y, z, reach) {
    const field = this.field;
    if (!field?.camera) {
      if (!field) return 1;
      return 1 / (1 + ((x - field.center.x) ** 2 + (z - field.center.z) ** 2) / field.distance ** 2);
    }
    const e = this.projection.elements;
    const depth = e[3] * x + e[7] * y + e[11] * z + e[15];
    if (depth <= 0) return 0;
    const dx = Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]);
    const dy = Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]);
    if (Math.max(dx, dy) > depth + reach * 3) return 0;
    return 1 / (0.22 + (dx * dx + dy * dy) / (depth * depth) + depth / field.distance);
  }
  aircraft(u, matrix, speed) {
    if (this.field && !this.exhaust(u[0])) return;
    const e = matrix.elements;
    const near = this.priority(e[12], e[13], e[14], 1);
    if (!near) return;
    const item = this.moving.offer(near * (u[0] === this.focus || u[0] === this.target ? 10 : 1 + 0.28 * speed));
    if (!item) return;
    (item.body ??= new T.Matrix4()).copy(matrix);
    item.u = u;
    item.speed = speed;
  }
  // Both nozzles follow the same recorded path. Interpolate one pose per
  // sample before applying the separate offsets and bank to each outlet.
  wakePath(rows, following, id, kind, phase, ground, e) {
    const lift = grandAltitude(kind) + 0.022;
    let j = 0;
    for (; j < rows.length; j++) {
      const p = poseAt(rows[j], id);
      if (!p || p.speed < 0.12) break;
      const q = poseAt(following[j], id) ?? p;
      const x = p.x + (q.x - p.x) * phase;
      const z = p.z + (q.z - p.z) * phase;
      const heading = p.yaw + (q.yaw - p.yaw) * phase;
      const out = this.path[j];
      const wind = (wakeSamples[j] / wakeSamples[wakeSamples.length - 1]) ** 2;
      out.x = x + 0.17 * wind;
      out.z = z - 0.087 * wind;
      out.y = ground(x, z) + lift - 0.042 * wind;
      out.sin = Math.sin(heading);
      out.cos = Math.cos(heading);
      out.bank = (p.bank ?? 0) * (1 - phase) + (q.bank ?? 0) * phase;
    }
    // A local separation nudge can reverse in the very next step. Air
    // traces the average path, leaving the nozzle and far end anchored.
    let x = e[12], z = e[14], sin = e[8], cos = e[10];
    for (let i = 0; i + 1 < j; i++) {
      const p = this.path[i], q = this.path[i + 1];
      const px = p.x, pz = p.z;
      p.x = 0.5 * px + 0.25 * (x + q.x);
      p.z = 0.5 * pz + 0.25 * (z + q.z);
      const sx = p.sin, cz = p.cos;
      p.sin = 0.5 * sx + 0.25 * (sin + q.sin);
      p.cos = 0.5 * cz + 0.25 * (cos + q.cos);
      sin = sx; cos = cz;
      x = px; z = pz;
    }
    return j;
  }
  wakes(fx, replay, tick) {
    if (!this.moving.count) return;
    const { hot, smoke } = fx.stream;
    const moving = this.moving.sorted();
    const now = Math.floor(tick);
    const rows = wakeSamples.map(n => replay.get(now - n)?.steering);
    const following = wakeSamples.map(n => replay.get(now - n + 1)?.steering);
    const phase = tick - now;
    const wide = this.field.distance > 76;
    // Leave space for direct hits and crashes, even looking up through
    // an infantry column where every footstep can kick up dust.
    const count = Math.min(wide ? 20 : 48, Math.floor((smoke.cap - smoke.count - 388) / 8));
    const clarity = 1 - 0.54 * Math.min(1, this.rounds.count / 64);
    for (let i = 0; i < moving.length; i++) {
      const { body, u, speed } = moving[i];
      const [id, kind, side] = u;
      const slot = frameSlot(u), span = fx.roster[slot].unit.span;
      const e = body.elements;
      const cycle = (tick * 1.34 + id * 3.71) % (2 * Math.PI);
      const throttle = 1 + 0.082 * Math.sin(cycle) + 0.036 * Math.cos(3 * cycle);
      const run = span * (0.17 + speed * (isFleet(kind) ? 0.53 : 0.72)) * throttle;
      const power = (0.41 + 0.59 * speed) * Math.min(1, (this.moving.rows.length - i) / 32);
      const samples = i < count && speed >= 0.31 ? this.wakePath(rows, following, id, kind, phase, smoke.ground, e) : 0;
      let strength = 0;
      if (samples) {
        // Hovering in a dogfight can clock a high instantaneous speed
        // without crossing the sky. Fade that wake with net travel.
        const end = this.path[samples - 1];
        const distance = Math.sqrt((end.x - e[12]) ** 2 + (end.z - e[14]) ** 2);
        const reach = wakeSamples[samples - 1] * (isFleet(kind) ? 0.066 : 0.11);
        const opacity = id === this.focus || id === this.target ? 0.46 : 0.36 * clarity;
        strength = power * opacity * Math.min(1, distance / reach, (count - i) / 12);
      }
      // Hard banking pulls a short condensation thread off each wingtip.
      // Follow the recorded bank so the two vortices roll with the wing.
      if (!wide && i < 12 && kind === 2 && samples && Math.abs(e[1]) > 0.055) {
        const p = this.path[0];
        const pull = Math.min(1, (Math.abs(e[1]) - 0.055) * 12);
        for (const sign of [-1, 1]) {
          const dx = sign * 0.39 * span, dy = fx.roster[slot].high * 0.49;
          tip.set(dx, dy, -0.13 * span).applyMatrix4(body);
          smoke.line(tip.x, tip.y, tip.z, p.x + dx * p.cos - span * p.sin * 0.24,
            p.y + dy + dx * p.bank, p.z - dx * p.sin - span * p.cos * 0.24,
            0.107 * span, vapor[side], pull * strength * 1.63, 22, 0.14, 1);
        }
      }
      for (const port of this.mounts[slot]) {
        tip.copy(port).applyMatrix4(body);
        let { x, y, z } = tip;
        hot.line(x, y, z, x - run * e[8], y - run * e[9], z - run * e[10],
          0.177 * span, exhaust[side], 1.22 * power, 23, cycle, speed);
        if (!wide && i < 18) {
          const size = span * 0.34 * throttle;
          hot.write(x, y, z, size, size, exhaust[side], power * 0.91);
        }
        // Fixed replay samples leave the old trail in the air through a
        // banking turn. Seek and reverse reconstruct the very same curve.
        let age = 0;
        for (let j = 0; j < samples; j++) {
          const p = this.path[j];
          const across = port.x - port.y * p.bank;
          const a = p.x + across * p.cos + port.z * p.sin;
          const c = p.z - across * p.sin + port.z * p.cos;
          const b = p.y + port.y + port.x * p.bank;
          const next = (j + 1) / rows.length;
          smoke.line(x, y, z, a, b, c, 0.24 * span, vapor[side],
            strength * (1 + 1.6 * Math.abs(p.bank)), 22, age, next);
          age = next;
          x = a; y = b; z = c;
        }
      }
    }
  }
  // Advancing the burn along a quadratic arc gives the missile a sharp
  // climb and a level terminal approach. The train peels away after impact.
  missile(fx, shot, age, delay, ax, ay, az, dx, dy, dz, flash, crowd) {
    const { hot, smoke } = fx.stream;
    const side = shot.from[2];
    const burn = Math.min(1, age / delay);
    const head = 0.055 + 0.945 * burn * (0.59 + 0.41 * burn);
    const fade = Math.max(0, (age - delay) / missileFade);
    const tail = fade * fade;
    const power = (1 - fade * fade) * (1 - 0.46 * crowd);
    const bend = shot.from[0] % 2 ? 0.11 : -0.11;
    const rise = 0.41 + 0.14 * dy;
    const dense = this.missiles++ < 18 && this.field?.distance < 85;
    if (this.missiles > 38 && burn >= 1) return;
    const segments = dense ? 5 : 2;
    let x, y, z, prev;
    for (let j = 0; j <= segments; j++) {
      const u = tail + (head - tail) * j / segments;
      const arc = 4 * u * (1 - u);
      const a = ax + u * dx + bend * dz * arc;
      const b = ay + u * dy + rise * arc;
      const c = az + u * dz - bend * dx * arc;
      const elapsed = Math.min(1, 0.93 * (head - u) + fade);
      if (j && (dense || this.missiles <= 38))
        smoke.line(x, y, z, a, b, c, 0.207, vapor[side], 0.66 * power, 25, prev, elapsed);
      if (j === segments && burn < 1) {
        hot.line(x, y, z, a, b, c, 0.183, 0xffce79, 1.72 * power, 9);
        hot.write(a, b, c, 0.39, 0.39, exhaust[side], 1.36 * power);
      }
      x = a; y = b; z = c; prev = elapsed;
    }
    if (flash) hot.write(ax, ay, az, 0.66, 0.66, exhaust[side], 1.17 * flash);
  }
  // Only the actual secondary batteries fire off axis. Keep the primary
  // on the animated forward socket even during a hard turn.
  broadside(lane, frame, source) {
    if (!source || !lane.barrel || lane.shot.from[1] !== 9) return;
    const yaw = poseAt(frame?.steering, lane.id)?.yaw;
    if (yaw === undefined) return;
    const points = this.batteries[frameSlot(lane.shot.from)];
    const port = points[+lane.starboard] ?? points[0];
    const sin = Math.sin(yaw), cos = Math.cos(yaw);
    return tip.set(
      source.x + port.x * cos + port.z * sin, source.base + port.y,
      source.z - port.x * sin + port.z * cos,
    );
  }
  fire(frame, t, age) {
    const index = t % this.shots.length;
    const shots = shotActors(frame);
    if (this.shots[index]?.source !== shots) this.shots[index] = prepareShots(shots, this.columns);
    const sample = this.shots[index];
    const wide = !this.focus && !this.target && this.field.distance > 86;
    for (const lane of age >= maxFlight + contactTicks ? sample.guided : wide ? sample.wide : sample.lanes) {
      if (this.cull && !this.visible[lane.destination] && !this.visible[lane.origin]) continue;
      const { id, target, shot, delay, until } = lane;
      const elapsed = age - delay;
      if (elapsed >= contactTicks) continue;
      const near = this.priority(shot.tx, lane.toY, shot.tz, 1.5);
      const featured = id === this.focus || target === this.focus || id === this.target || target === this.target;
      const weight = featured ? (id === this.focus && target === this.target ? 24 : 12) : lane.weight;
      const cell = lane.cellZ * this.stride + lane.cellX;
      if (age < until) {
        const source = this.priority(shot.x, lane.fromY, shot.z, 1.5);
        if (near || source) {
          const streak = this.rounds.offer(weight * Math.max(near, source) / (1 + age));
          if (streak) {
            streak.lane = lane;
            streak.t = t;
            streak.cell = cell;
          }
        }
      }
      if (!near) continue;
      // The tenth contact saturates the visual attenuation. More shots
      // in the same patch must never wrap the counter back to clear.
      if (this.density[cell] < 10) this.density[cell]++;
      if (elapsed < 0) continue;
      const hit = this.contacts.offer(near * weight / (1 + elapsed), target);
      if (!hit) continue;
      hit.lane = lane;
      hit.t = t;
      hit.elapsed = elapsed;
      hit.cell = cell;
    }
  }
  wreckFrame(frame) {
    let groups = this.wreckFrames.get(frame);
    if (groups) return groups;
    const cells = new Map();
    for (const event of frame.events) {
      if (event[0] !== 1) continue;
      const tile = sector(event[2], event[3], this.columns);
      let group = cells.get(tile);
      if (!group) cells.set(tile, group = { tile, losses: [] });
      const lift = grandAltitude(frame.fallen?.get(event[1])?.[1]);
      group.losses.push({ event, lift, landing: lift ? fallTicks(lift) : 0 });
    }
    groups = Array.from(cells.values());
    this.wreckFrames.set(frame, groups);
    return groups;
  }
  draw(fx, replay, tick, field) {
    if (field !== this.field) this.view(field);
    const { screen } = field;
    const stride = Math.ceil((field.size ?? 360) / 2) + 1;
    if (this.stride !== stride) {
      this.stride = stride;
      this.density = new Uint8Array(stride * stride);
    } else this.density.fill(0);
    const now = Math.floor(tick);
    const firstWreck = Math.max(1, Math.ceil(tick - wreckTicks));
    for (let t = now; t >= firstWreck; t--) {
      const age = tick - t;
      // Once even a point-blank carrier crash could not qualify,
      // all older losses are also below the current cutoff.
      if (age > lastLanding && this.losses.cutoff * (1 + (age - lastLanding) * 0.34) >= this.maxLoss) break;
      const frame = replay.get(t);
      if (!frame) continue;
      if (age < this.shots.length && frame.shots.length) this.fire(frame, t, age);
      if (!frame.events.length) continue;
      for (const group of this.wreckFrame(frame)) {
        if (this.cull && !this.visible[group.tile]) continue;
        for (const { event, lift, landing } of group.losses) {
          const near = this.priority(event[2], lift, event[3], 3 + lift);
          if (!near) continue;
          const id = event[1];
          const weight = id === this.focus || id === this.target ? 12 : 1 + 0.37 * lift;
          const loss = this.losses.offer(near * weight / (1 + Math.min(Math.abs(age - landing), age) * 0.34));
          if (loss) {
            loss.event = event;
            loss.t = t;
          }
        }
      }
    }
    const crowd = cell => Math.min(1, Math.max(0, this.density[cell] - 1) / 9);
    const frame = replay.get(now);
    for (const { lane, t, cell } of this.rounds.sorted()) {
      const port = this.broadside(lane, frame, screen.get(lane.id));
      fx.volley(lane.shot, t, tick - t, screen, false, crowd(cell), lane.barrel, port);
    }
    this.wakes(fx, replay, tick);
    const losses = this.losses.sorted();
    for (let i = 0; i < Math.min(8, losses.length); i++) {
      const { event, t } = losses[i];
      fx.blast(fx.lost(replay, event, t), tick - t, 0.22);
    }
    const contacts = this.contacts.sorted();
    for (let i = 0; i < contacts.length; i++) {
      const { lane, elapsed, t, cell } = contacts[i];
      fx.strike(lane.shot, t, elapsed, screen, i < 12, crowd(cell), noBlockers, i < 16, lane.barrel);
    }
    for (let i = 8; i < losses.length; i++) {
      const { event, t } = losses[i];
      fx.blast(fx.lost(replay, event, t), tick - t, 0.86, 0, false);
    }
    // Cold scorch marks spend only the remaining space after all live
    // contact, dust and fires. Skip their history at the wide battle scale.
    if (field.distance < 72) {
      let left = Math.min(160, fx.stream.marks.cap - fx.stream.marks.count);
      history: for (let t = firstWreck - 1; left && t >= Math.max(1, now - scorchTicks); t--) {
        const frame = replay.get(t);
        if (!frame?.events.length) continue;
        for (const group of this.wreckFrame(frame)) {
          if (this.cull && !this.visible[group.tile]) continue;
          for (const { event } of group.losses) {
            if (!this.priority(event[2], 0, event[3], 2)) continue;
            fx.blast(fx.lost(replay, event, t), tick - t, 0, 0, false);
            if (!--left) break history;
          }
        }
      }
    }
  }
}
