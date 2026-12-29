// The steppe can have more aircraft aloft than a campaign has troops.
// Spend the existing instanced streams in order of projected importance.
import { airborne, grandAltitude, fallTicks, frameSlot, slotKind } from '../armada/catalog.js';
import { flight, shotActors } from './motion.js';

const T = globalThis.THREE;
export const isFleet = kind => kind === 9 || kind === 11 || kind === 13;
export const beamTicks = kind => kind === 9 || kind === 13 ? 3.65 : kind === 11 ? 2.81 : 1.45;
const exhaust = [0x39bcff, 0xff4519, 0xb055ff];
const vapor = [0xafdaed, 0xf5b79e, 0xdabef4];
const closest = (a, b) => b.score - a.score;
const projection = new T.Matrix4();

// The rigs merge their meshes before deployment. Pick two real outlets
// on the aft surface once, favoring luminous vertices on the fixed hull.
function outlets(rig, slot) {
  if (!airborne(slotKind(slot))) return;
  const { position, glow, joint } = rig.parts[0].geo.attributes;
  const span = rig.unit.span;
  const ports = [];
  for (const sign of [-1, 1]) {
    let best = Infinity, index = 0;
    for (let i = 0; i < position.count; i++) {
      const x = sign * position.getX(i) / span - 0.14;
      const y = position.getY(i) / rig.high - 0.46;
      const z = position.getZ(i) / span + 0.55;
      const heat = glow ? Math.max(glow.getX(i), glow.getY(i), glow.getZ(i)) : 0;
      const score = x*x + 0.18*y*y + z*z - 0.091 * heat + (joint?.getW(i) ? 0.04 : 0);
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

function priority(field, x, y, z, reach) {
  if (!field.camera) return 1 / (1 + ((x-field.center.x)**2 + (z-field.center.z)**2) / field.distance**2);
  const e = projection.elements;
  const depth = e[3]*x + e[7]*y + e[11]*z + e[15];
  if (depth <= 0) return 0;
  const dx = Math.abs(e[0]*x + e[4]*y + e[8]*z + e[12]);
  const dy = Math.abs(e[1]*x + e[5]*y + e[9]*z + e[13]);
  if (Math.max(dx, dy) > depth + reach * 3) return 0;
  return 1 / (0.22 + (dx*dx + dy*dy) / (depth*depth) + depth / field.distance);
}

export class FormationEffects {
  constructor(roster) {
    this.mounts = roster.map(outlets);
    this.airframes = [];
    this.moving = [];
    this.rounds = [];
    this.contacts = [];
    this.losses = [];
    this.hits = new Map();
    this.density = new Map();
  }
  reset() {
    this.moving.length = this.rounds.length = this.contacts.length = this.losses.length = 0;
    this.hits.clear();
    this.density.clear();
  }
  aircraft(u, matrix, speed) {
    // The scene reuses one pose matrix. Capture it before the next actor,
    // then rank all moving aircraft together instead of favoring side zero.
    const item = this.airframes[this.moving.length] ??= { body: new T.Matrix4() };
    item.body.copy(matrix);
    item.u = u;
    item.speed = speed;
    this.moving.push(item);
  }
  wakes(fx, replay, tick, field) {
    const { hot, smoke } = fx.stream;
    for (const item of this.moving) {
      const e = item.body.elements;
      item.score = priority(field, e[12], e[13], e[14], 1) *
        (item.u[0] === field.unitView ? 10 : 1 + 0.28*item.speed);
    }
    this.moving.sort(closest);
    const tip = new T.Vector3();
    const now = Math.floor(tick);
    const rows = [3, 7, 12, 18].map(n => replay.get(now - n)?.steering);
    for (let i = 0; i < Math.min(144, this.moving.length); i++) {
      const { body, u, speed, score } = this.moving[i];
      if (!score) break;
      const [id, kind, side] = u;
      const slot = frameSlot(u), span = fx.roster[slot].unit.span;
      const e = body.elements;
      const run = span * (0.19 + speed * 0.46);
      const power = (0.41 + 0.59 * speed) * Math.min(1, (144 - i) / 32);
      for (const port of this.mounts[slot]) {
        tip.copy(port).applyMatrix4(body);
        let { x, y, z } = tip;
        hot.line(x, y, z, x - run*e[8], y - run*e[9], z - run*e[10],
          0.153 * span, exhaust[side], 1.19 * power, 23);
        if (i >= 48 || speed < 0.31) continue;
        // Fixed replay samples leave the old trail in the air through a
        // banking turn. Seek and reverse reconstruct the very same curve.
        let age = 0;
        for (let j = 0; j < rows.length; j++) {
          const p = rows[j]?.get(id);
          if (!p || p.speed < 0.12) break;
          const sin = Math.sin(p.yaw), cos = Math.cos(p.yaw);
          const a = p.x + port.x * cos + port.z * sin;
          const c = p.z - port.x * sin + port.z * cos;
          const b = smoke.ground(p.x, p.z) + grandAltitude(kind) + port.y + 0.022;
          const next = (j + 1) / rows.length;
          smoke.line(x, y, z, a, b, c, 0.233 * span, vapor[side],
            power * 0.47 * Math.min(1, (48-i)/12), 22, age, next);
          age = next;
          x = a; y = b; z = c;
        }
      }
    }
  }
  draw(fx, replay, tick, field) {
    const { camera, screen } = field;
    if (camera) projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const { rounds, hits, contacts, density, losses } = this;
    const now = Math.floor(tick);
    for (let t = now; t >= Math.max(1, now - 370); t--) {
      const frame = replay.get(t);
      if (!frame) continue;
      const age = tick - t;
      if (age < 6 && frame.shots.length)
        for (const shot of shotActors(frame)) {
          if (!shot.from || !shot.to || (!shot.vertical && shot.x === shot.tx && shot.z === shot.tz)) continue;
          const [id, kind] = shot.from, target = shot.to[0];
          const from = screen.get(id), to = screen.get(target);
          const y = to?.base ?? fx.stream.hot.ground(shot.tx, shot.tz) + grandAltitude(shot.to[1]);
          const near = priority(field, shot.tx, y, shot.tz, 1);
          const source = from && priority(field, from.x, from.base, from.z, 1);
          if (!near && !source) continue;
          const weight = id === field.unitView || target === field.unitView ? 12 :
            isFleet(kind) ? 2.3 : airborne(kind) ? 1.32 : 1;
          const elapsed = age - flight(shot);
          const cell = Math.floor(shot.tx / 2)*65536 + Math.floor(shot.tz / 2);
          density.set(cell, (density.get(cell) ?? 0) + 1);
          if (elapsed < beamTicks(kind))
            rounds.push({ shot, t, age, cell, score: weight * Math.max(near, source || 0) / (1 + age) });
          if (!near || elapsed < 0 || elapsed >= 5) continue;
          const score = near * weight / (1 + elapsed);
          if ((hits.get(target)?.score ?? 0) < score)
            hits.set(target, { shot, t, elapsed, score, cell });
        }
      for (const event of frame.events) {
        if (event[0] !== 1) continue;
        const [, id, x, z] = event;
        const lost = fx.lost(replay, event, t);
        const lift = grandAltitude(lost.kind);
        const ground = fx.stream.marks.ground(x, z);
        const near = priority(field, x, ground + lift, z, 2.4 + lift);
        if (!near) continue;
        if (age > 117) {
          if (fx.stream.marks.full) continue;
          fx.blast(lost, age, 0, 0, false);
          continue;
        }
        const since = lift ? Math.abs(age - fallTicks(lift)) : age;
        const score = near * (id === field.unitView ? 12 : 1 + 0.37*lift) / (1 + Math.min(since, age) * 0.34);
        losses.push({ lost, age, score });
      }
    }
    // Reserve complete muzzle-to-plate exposures before spending slots on
    // debris. A focus volley leaves one wound on the actual target.
    rounds.sort(closest);
    const crowd = cell => Math.min(1, (density.get(cell)-1) / 9);
    for (let i = 0; i < Math.min(152, rounds.length); i++) {
      const { shot, age, t, cell } = rounds[i];
      fx.volley(shot, t, age, screen, false, crowd(cell));
    }
    this.wakes(fx, replay, tick, field);
    losses.sort(closest);
    for (const { lost, age } of losses.slice(0, 9)) fx.blast(lost, age, 0.22);
    for (const hit of hits.values()) contacts.push(hit);
    contacts.sort(closest);
    for (let i = 0; i < Math.min(70, contacts.length); i++) {
      const { shot, elapsed, t, cell } = contacts[i];
      fx.strike(shot, t, elapsed, screen, i < 12, crowd(cell), [], i < 18);
    }
    for (let i = 9; i < losses.length; i++) {
      const { lost, age } = losses[i];
      fx.blast(lost, age, 0.86, 0, false);
    }
  }
}
