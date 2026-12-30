import { champions } from './champions.mjs';
import { DT } from '../src/mission/state.mjs';
import {
  tau,
  turn,
  gold,
  pearl,
  sky,
  ember,
  lunar,
  soil,
  clamp,
  smooth,
  random,
} from './field-astra-math.mjs';

const { sin, cos, PI } = Math;
const gravity = 9.81;
const blocking = (e) => e.kind === 'block' || e.defense === 'block';
const dodging = (e) => e.kind === 'evade' || e.defense === 'evade';

function destination(out, field, e, flight = 1) {
  const { restChest, chest } = field.actors[e.to].sockets;
  out.copy(restChest);
  if (blocking(e)) {
    const a = Math.atan2(e.tx - e.x, e.tz - e.z);
    out.x -= 0.38 * sin(a);
    out.z -= 0.38 * cos(a);
  } else if (!dodging(e)) {
    // Keep the early flight on its initial bearing. The final approach
    // meets the moving cuirass and stays attached through the recoil.
    out.lerp(chest, smooth(0.7, 1, flight));
  }
  return out;
}

// Both the camera and projectile use the exact tip at release. A dodge
// moves the actor away from the old aim point, never the arrow with them.
export function duelPoint(out, field, e, tick) {
  const { tip, launch } = field.actors[e.from].sockets;
  if (e.melee || tick < e.tick) return out.copy(tip);
  const duration = (e.impact - e.tick) * DT;
  const f = (tick - e.tick) / (e.impact - e.tick);
  const t = Math.min(dodging(e) ? 1.51 : 1, f);
  destination(out, field, e, t).lerp(launch, 1 - t);
  out.y += 0.5 * gravity * duration * duration * t * (1 - t);
  return out;
}

function kindle(f, event, weapon, c, age) {
  const rig = f.field.actors[event.from];
  const { tip, weapon: grip, right } = rig.sockets;
  const a = smooth(-0.71, -0.03, age) * (1 - smooth(0, 0.13, age));
  if (!a) return;
  const center = weapon === 'bow' ? tip : grip;
  f.light(center, 0.35, c, a * 0.91, 1, 0, 0.32);
  f.light(center, 0.61, pearl, 0.75 * a, 0.041, age * 1.44);
  if (weapon === 'bow') f.ray(right, center, 0.009, c, 0.71 * a, 0.018);
  for (let i = 0; i < 22; i++) {
    const frac = (age * 1.27 + random(i) + 2) % 1,
      angle = i * turn + frac;
    const spark = f.radial(
      center,
      angle,
      0.064 + 0.53 * (1 - frac) ** 2,
      0.67 * (random(i + 19) - 0.48) * (1 - frac)
    );
    f.light(spark, 0.036, c, a * sin(PI * frac));
  }
}

function parry(f, point, yaw, c, t) {
  const flash = smooth(-0.173, -0.024, t) * (1 - smooth(0.04, 0.42, t));
  if (!flash) return;
  const peak = smooth(-0.024, 0.27, t);
  f.buckler(point, 0.74 * flash ** 0.41, yaw, c, flash, peak);
  f.light(point, 0.71, c, flash * 0.61);
  for (let i = 0; i < 16; i++) {
    const angle = (i * tau) / 16 + 0.58 * t,
      side = sin(angle) * 0.73 * flash ** 0.41;
    const knot = f.point(
      point.x + side * cos(yaw) + 0.136 * sin(yaw),
      point.y + cos(angle) * 0.73 * flash ** 0.41,
      point.z - side * sin(yaw) + 0.136 * cos(yaw)
    );
    f.light(knot, 0.133, i % 2 ? c : gold, flash);
    if (i % 4 === 0) f.ray(point, knot, 0.009, c, 0.67 * flash, 0.032, 0, -0.054);
  }
}

function collision(f, point, e, t, yaw, c) {
  const blocked = blocking(e);
  if (blocked) parry(f, point, yaw, c, t);
  if (t < 0 || t > 1.1) return;
  const base = f.ground(e.tx, e.tz);
  if (dodging(e)) {
    const away = f.field.actors[e.to].sockets.chest;
    const fade = 1 - smooth(0.036, 0.35, t);
    for (let i = 0; i < 13; i++) {
      const y = 0.8 * random(i) - 0.38;
      f.ray(f.above(point, y), f.above(away, y), 0.01, lunar, 0.27 * fade, 0.03, 0, 0.14);
    }
    f.smoke(base, 0.29 + t * 0.8, soil, 0.48 * fade, 14);
    return;
  }
  const force = blocked ? 1.21 : e.melee ? 1.42 : 0.98;
  const contact = f.radial(point, yaw, blocked ? 0 : -0.27);
  f.flash(contact, force * 1.41, t, c);
  f.seal(base, (0.28 + 1.07 * smooth(0, 0.38, t)) * force, c, 0.59 * (1 - smooth(0.06, 0.48, t)), yaw);
  f.debris(contact, t, force * 0.94, 0.82, blocked ? 58 : 34, blocked ? sky : gold);
  const dust = 1 - smooth(0.17, 0.9, t);
  for (let i = 0; i < 9; i++) {
    const w = i * turn;
    f.smoke(
      f.radial(base, w, (0.26 + 0.47 * t) * force, 0.08 + t * 0.23),
      (0.21 + 0.47 * t) * force,
      soil,
      0.51 * dust,
      1 + i
    );
  }
  // A spray reflected off the plane of the breastplate follows a
  // second ballistic path. Each shaving falls at the same acceleration.
  for (let i = 0; i < 31; i++) {
    const a = yaw + PI + (random(i) - 0.5) * 3.63,
      v = 0.48 + 3.55 * random(i + 27);
    const vy = (random(i + 43) - 0.27) * 4.71;
    const step = Math.max(0, t - 0.026);
    const q = f.radial(contact, a, t * v, vy * t - 4.905 * t * t);
    if (q.y < base.y) continue;
    const p = f.radial(contact, a, step * v, vy * step - 4.905 * step * step);
    f.ray(p, q, 0.003, pearl, dust, 0.014);
    f.light(q, 0.061, c, dust);
  }
}

function sweep(f, event, tip, point, yaw, c, time) {
  const duration = (event.impact - event.tick) * DT;
  const phase = clamp((time + duration) / duration);
  const fade = smooth(-duration - 0.071, -duration * 0.77, time) * (1 - smooth(0, 0.26, time));
  if (!fade) return;
  const lateral = event.side ? 1 : -1;
  for (let i = 0; i < 7; i++) {
    const weight = 1 - i / 8;
    const start = f.radial(tip, yaw + (lateral * PI) / 2, -i * 0.03, 0.48 * weight);
    const end = f.above(start, 0).lerp(point, phase);
    const r = (0.24 + 0.04 * i) * lateral;
    f.ray(start, end, 0.018, i ? c : pearl, fade * weight, 0.06, cos(yaw) * r, 0.14, -sin(yaw) * r);
  }
  f.light(tip, 0.64, c, fade);
}

function shaft(f, weapon, head, axis, c, fade, time) {
  if (weapon === 'disc') {
    f.seal(head, 0.24, gold, fade, time * 8, 10, 0, 2);
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12 + time * 13;
      f.light(f.radial(head, a, 0.23), 0.087, c, fade);
    }
  } else if (weapon === 'staff') {
    f.light(head, 0.37, c, fade * 1.18, 1, 0, 0.6);
    f.seal(head, 0.123, c, 0.83 * fade, time * 13, 8, 0, 1);
  } else {
    const size = weapon === 'spear' ? 1.45 : 0.88;
    f.solid(f.shafts, head, size, c, fade, axis.x, axis.y, axis.z, weapon === 'spear' ? 0.84 : 1);
    const tail = f.above(head, 0).addScaledVector(axis, -size * 0.921);
    f.ray(tail, head, 0.0091, c, 0.34 * fade, 0.017);
  }
  f.light(head, 0.19, c, fade * 0.69, 1, 0, 0.27);
  f.light(head, 0.34, pearl, fade * 0.43, 0.041, 0.36 + time * 0.33);
}

function projectile(f, e, tick, weapon, point, yaw, c) {
  const time = (tick - e.tick) * DT;
  if (time < 0) return;
  const since = (tick - e.impact) * DT;
  const origin = f.field.actors[e.from].sockets.launch;
  const span = (e.impact - e.tick) * DT;
  const head = duelPoint(f.point(), f.field, e, tick);
  const axis = f.point().subVectors(point, origin);
  const elapsed = dodging(e) ? time : Math.min(time, span);
  axis.y += gravity * span * (0.5 * span - elapsed);
  axis.normalize();
  f.flash(origin, 0.44, time * 1.4, c);
  if (since > 0 && blocking(e)) {
    const reflected = yaw + PI + (e.side ? 1 : -1) * 0.95;
    const speed = 6.2,
      up = 1.74;
    const flying = f.radial(point, reflected, speed * since, up * since - 4.905 * since ** 2);
    if (flying.y < f.floor(flying.x, flying.z)) return;
    const spin = reflected + 18 * since;
    axis.set(sin(spin), 0.37 * sin(13 * since), cos(spin)).normalize();
    shaft(f, weapon, flying, axis, c, 1 - smooth(0.18, 0.56, since), time);
    f.ray(point, flying, 0.027, gold, 0.82 * (1 - smooth(0.07, 0.36, since)), 0.006, 0, 1.22625 * since ** 2);
    return;
  }
  const fade = 1 - smooth(0.12, dodging(e) ? 0.28 : 0.57, since);
  if (fade < 0.005) return;
  if (head.y < f.floor(head.x, head.z)) return;
  shaft(f, weapon, head, axis, c, fade, time);
  const tailFade = dodging(e) ? fade : 1 - smooth(0, 0.13, since);
  if (!tailFade) return;
  const tailTime = Math.max(0, time - 0.122);
  const tail = duelPoint(f.point(), f.field, e, e.tick + tailTime / DT);
  const bend = (gravity * (time - tailTime) ** 2) / 8;
  f.ray(tail, head, 0.007, c, 0.66 * tailFade, 0.029, 0, bend);
  f.ray(tail, head, 0.022, c, 0.21 * tailFade, 0.071, 0, bend);
  for (let i = 0; i < 21; i++) {
    const u = (time * 6.3 + random(i)) % 1;
    const p = duelPoint(f.point(), f.field, e, e.tick + Math.max(0, time - 0.13 * u) / DT);
    f.light(f.radial(p, turn * i, 0.092 * u, 0.081 * u * sin(i * 4)), 0.035 * (1 - u), c, 0.87 * tailFade);
  }
}

export function drawDuel(f, duel, tick) {
  if (!duel || tick < duel.start) return;
  f.next = 0;
  const fade = duel.end ? 1 - smooth(0, 0.81, (tick - duel.end) * DT) : 1;
  if (!fade) return;
  // The foot seals give the two champions a direction marker in tactical view.
  for (let side = 0; side < 2; side++) {
    const id = duel.ids[side],
      rig = f.field.actors[id],
      center = rig.sockets.center;
    if (f.from[12 * id + 9] < 0) continue;
    const base = f.ground(center.x, center.z),
      age = (tick - duel.start) * DT;
    const size = rig.unit.high * 0.67 * (0.87 + 0.07 * sin(age * 4));
    f.seal(base, size, side ? ember : sky, 0.81 * fade, age * 0.61, 10);
    for (let i = 0; i < 16; i++) {
      const q = turn * i + age * 0.64,
        t = (age * 0.84 + random(i)) % 1;
      f.light(f.radial(base, q, size * t, t * 0.26), 0.054, i % 3 ? gold : pearl, fade * sin(PI * t));
    }
  }
  for (const e of duel.events) {
    if (e.kind === 'cancelled' || tick < e.start || tick > e.impact + 23) continue;
    const weapon = champions[e.side][duel.slots[e.side]].weapon;
    const c = e.side ? ember : sky;
    const yaw = Math.atan2(e.tx - e.x, e.tz - e.z);
    const fired = (tick - e.tick) * DT,
      impact = (tick - e.impact) * DT;
    const point = destination(f.point(), f.field, e, (tick - e.tick) / (e.impact - e.tick));
    kindle(f, e, weapon, c, fired);
    if (e.melee) sweep(f, e, f.field.actors[e.from].sockets.tip, point, yaw, c, impact);
    else projectile(f, e, tick, weapon, point, yaw, c);
    collision(f, point, e, impact, yaw, blocking(e) ? (e.side ? sky : ember) : c);
  }
}
