// The steppe can have more aircraft aloft than a campaign has troops.
// Spend the existing instanced streams in order of projected importance.
import { airborne, grandAltitude, fallTicks, frameSlot, slotKind } from '../armada/catalog.js';
import { flight, shotActors } from './motion.js';
import { scorchTicks, wreckTicks } from './salvage.js';

const T = globalThis.THREE;
export const isFleet = kind => kind === 9 || kind === 11 || kind === 13;
export const beamTicks = kind => kind === 9 || kind === 13 ? 3.65 : kind === 11 || kind === 4 ? 2.81 : 1.45;
const exhaust = [0x39bcff, 0xff4519, 0xb055ff];
const vapor = [0xafdaed, 0xf5b79e, 0xdabef4];
const closest = (a, b) => b.score - a.score;
const tip = new T.Vector3();
const wakeSamples = [3, 7, 12, 18];
const poseAt = (rows, id) => rows?.sample ? rows.sample(id) : rows?.get(id);
const noBlockers = [];
export const maxWrecks = 212;

// A min-heap keeps only the best candidates. Accepted rows are reused
// across draws, including the pose matrices. Sort just the winning entries.
class Shortlist {
  constructor(capacity) {
    this.rows = Array.from({ length: capacity }, () => ({ score: 0 }));
    this.count = 0;
  }
  offer(score) {
    const a = this.rows;
    let i = this.count;
    let entry;
    if (i < a.length) {
      entry = a[i];
      this.count++;
      while (i && a[(i - 1) >> 1].score > score) {
        a[i] = a[(i - 1) >> 1];
        i = (i - 1) >> 1;
      }
    } else {
      if (score <= a[0].score) return;
      entry = a[0];
      i = 0;
      while (2 * i + 1 < a.length) {
        let child = 2 * i + 1;
        if (child + 1 < a.length && a[child + 1].score < a[child].score) child++;
        if (a[child].score >= score) break;
        a[i] = a[child];
        i = child;
      }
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
function prepareShots(frame) {
  const lanes = [];
  let last, primary, barrel = 0;
  for (const shot of shotActors(frame)) {
    if (!shot.from || !shot.to || (!shot.vertical && shot.x === shot.tx && shot.z === shot.tz)) continue;
    const [id, kind] = shot.from;
    barrel = id === last ? barrel + 1 : 0;
    last = id;
    if (!barrel) primary = shot;
    const starboard = (shot.tx - primary.tx) * (primary.tz - primary.z) >
      (shot.tz - primary.tz) * (primary.tx - primary.x);
    const duration = beamTicks(kind);
    const delay = flight(shot);
    lanes.push({
      shot, id, target: shot.to[0], delay, barrel, starboard,
      cellX: Math.floor(shot.tx / 2), cellZ: Math.floor(shot.tz / 2),
      until: delay + duration, fromY: grandAltitude(kind), toY: grandAltitude(shot.to[1]),
      weight: isFleet(kind) ? 2.3 : kind === 7 || kind === 4 ? 1.74 : airborne(kind) ? 1.32 : 1,
    });
  }
  return { frame, lanes };
}

export class FormationEffects {
  constructor(roster) {
    this.mounts = roster.map((rig, slot) => airborne(slotKind(slot)) && portsAt(rig, -0.55, 0.14, 0.46));
    this.batteries = roster.map((rig, slot) => slotKind(slot) === 9 && portsAt(rig, 0.17, 0.19, 0.68));
    this.projection = new T.Matrix4();
    this.moving = new Shortlist(144);
    this.path = wakeSamples.map(() => ({}));
    this.rounds = new Shortlist(152);
    this.contacts = new Shortlist(70);
    this.losses = new Shortlist(maxWrecks);
    this.hits = [];
    this.touched = [];
    this.shots = new Array(6);
    this.epoch = 0;
  }
  reset(field) {
    this.moving.count = this.rounds.count = this.contacts.count = this.losses.count = 0;
    this.epoch++;
    this.touched.length = 0;
    this.field = field;
    if (field) this.view(field);
  }
  view(field) {
    const { camera } = field;
    this.field = field;
    this.focus = field.focalActor || field.unitView;
    if (camera) this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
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
    // A stable subset of the formation carries the exhaust when the
    // individual jets are subpixel. Avoid a new random set on every draw.
    if (this.field?.distance > 94 && u[0] !== this.focus && (Math.imul(u[0], 2654435761) >>> 30)) return;
    const e = matrix.elements;
    const near = this.priority(e[12], e[13], e[14], 1);
    if (!near) return;
    const item = this.moving.offer(near * (u[0] === this.focus ? 10 : 1 + 0.28 * speed));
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
    let x = e[12], z = e[14];
    for (let i = 0; i + 1 < j; i++) {
      const p = this.path[i], q = this.path[i + 1];
      const px = p.x, pz = p.z;
      p.x = 0.5 * px + 0.25 * (x + q.x);
      p.z = 0.5 * pz + 0.25 * (z + q.z);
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
        strength = power * 0.46 * Math.min(1, distance / reach, (count - i) / 12);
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
    if (this.shots[index]?.frame !== frame) this.shots[index] = prepareShots(frame);
    // The replay owns stable unit ids. Tag only the touched targets this
    // draw and count all converging impacts without clearing the whole roster.
    for (const lane of this.shots[index].lanes) {
      const { id, target, shot, delay, until } = lane;
      const elapsed = age - delay;
      if (elapsed >= 5) continue;
      const near = this.priority(shot.tx, lane.toY, shot.tz, 1.5);
      const weight = id === this.focus || target === this.focus ? 12 : lane.weight;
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
      this.density[cell]++;
      if (elapsed < 0) continue;
      const score = near * weight / (1 + elapsed);
      const hit = this.hits[target] ??= {};
      if (hit.epoch === this.epoch && hit.score >= score) continue;
      if (hit.epoch !== this.epoch) this.touched.push(hit);
      hit.epoch = this.epoch;
      hit.score = score;
      hit.lane = lane;
      hit.t = t;
      hit.elapsed = elapsed;
      hit.cell = cell;
    }
  }
  draw(fx, replay, tick, field) {
    if (field !== this.field) this.view(field);
    const { screen } = field;
    const stride = Math.ceil((field.size ?? 240) / 2) + 1;
    if (this.stride !== stride) {
      this.stride = stride;
      this.density = new Uint16Array(stride * stride);
    } else this.density.fill(0);
    const now = Math.floor(tick);
    const firstWreck = Math.max(1, Math.ceil(tick - wreckTicks));
    for (let t = now; t >= firstWreck; t--) {
      const frame = replay.get(t);
      if (!frame) continue;
      const age = tick - t;
      if (age < 6 && frame.shots.length) this.fire(frame, t, age);
      for (const event of frame.events) {
        if (event[0] !== 1) continue;
        const [, id, x, z] = event;
        const lift = grandAltitude(frame.fallen?.get(id)?.[1]);
        const near = this.priority(x, lift, z, 3 + lift);
        if (!near) continue;
        const since = lift ? Math.abs(age - fallTicks(lift)) : age;
        const weight = id === this.focus ? 12 : 1 + 0.37 * lift;
        const loss = this.losses.offer(near * weight / (1 + Math.min(since, age) * 0.34));
        if (loss) {
          loss.event = event;
          loss.t = t;
        }
      }
    }
    for (const hit of this.touched) {
      const slot = this.contacts.offer(hit.score);
      if (slot) slot.hit = hit;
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
      const { lane, elapsed, t, cell } = contacts[i].hit;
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
      for (let t = firstWreck - 1; left && t >= Math.max(1, now - scorchTicks); t--) {
        const frame = replay.get(t);
        if (!frame) continue;
        for (const event of frame.events) {
          if (event[0] !== 1 || !this.priority(event[2], 0, event[3], 2)) continue;
          fx.blast(fx.lost(replay, event, t), tick - t, 0, 0, false);
          if (!--left) break;
        }
      }
    }
  }
}
