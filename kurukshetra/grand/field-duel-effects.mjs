import { bowPower, counter, wake, crossing, groundWake, releaseWind } from './field-duel-elements.mjs';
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
  ash,
  iron,
  clamp,
  smooth,
  random,
} from './field-astra-math.mjs';

const { sin, cos, PI } = Math;
const gravity = 9.81;
const solar = [1, 0.274, 0.047],
  indra = [0.076, 0.427, 1];
const blocking = (e) => e.kind === 'block' || e.defense === 'block';
const dodging = (e) => e.kind === 'evade' || e.defense === 'evade';

export function decisiveArrow(events, tick) {
  return events.find(
    (e) => e.decisive && !e.melee && e.kind !== 'cancelled' && tick >= e.tick && tick < e.impact,
  );
}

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

export function crossingPoint(out, field, a, b) {
  const mid = (a.tick + a.impact) * 0.5;
  const { x, y, z } = duelPoint(out, field, a, mid);
  duelPoint(out, field, b, mid);
  return out.set((out.x + x) * 0.5, (out.y + y) * 0.5, (out.z + z) * 0.5);
}

function kindle(f, event, weapon, c, age) {
  const rig = f.field.actors[event.from];
  const { tip, weapon: grip, right } = rig.sockets;
  const a = smooth(-0.84, -0.11, age) * (1 - smooth(0, 0.13, age));
  if (!a) return;
  const center = weapon === 'bow' ? tip : grip;
  f.illuminate(center, event.side ? solar : sky, a * (event.charged ? 4.15 : 1.72), 2.87);
  f.light(center, 0.35, c, a * 0.91, 1, 0, 0.32);
  if (event.charged && weapon !== 'bow') {
    // Charged melee weapons and staves gather a crown around the hilt.
    const yaw = Math.atan2(tip.x - right.x, tip.z - right.z);
    const l = cos(yaw),
      r = sin(yaw);
    const flare = (1 - smooth(-0.19, 0.04, age)) * 0.53 + 0.047;
    for (let i = 0; i < 18; i++) {
      const angle = (i * tau) / 18 + age * (event.side ? 1.2 : -1.2);
      const dx = l * sin(angle),
        dz = -r * sin(angle);
      const band = flare * (i % 2 ? 0.75 : 1);
      const knot = f.point(center.x + dx * band, center.y + cos(angle) * band, center.z + dz * band);
      f.plume(
        knot,
        center,
        0.006,
        i % 3 ? c : pearl,
        a * 0.81,
        0.036,
        -0.097 * l * cos(angle),
        0.097 * sin(angle),
        0.097 * r * cos(angle),
        angle,
      );
      f.light(knot, 0.053, c, a);
    }
  }
  f.light(center, 0.61, pearl, 0.75 * a, 0.041, age * 1.44);
  if (weapon === 'bow') {
    // The fingers peel away from the cord before the wrist follows through.
    // Pin the charge to the arrow until launch, never to the empty glove.
    const charge = a * (1 - smooth(-.052, .012, age));
    const { nock } = rig.sockets;
    f.ray(nock, center, 0.009, c, 0.71 * charge, 0.018);
    f.light(nock, .046, c, .78 * charge, 1, 0, .31);
    bowPower(f, event, age, a);
  }
  for (let i = 0; i < 14; i++) {
    const frac = (age * 1.27 + random(i) + 2) % 1,
      angle = i * turn + frac;
    const spark = f.radial(
      center,
      angle,
      0.064 + 0.53 * (1 - frac) ** 2,
      0.67 * (random(i + 19) - 0.48) * (1 - frac),
    );
    f.light(spark, 0.036, c, a * sin(PI * frac));
  }
}

function parry(f, point, yaw, c, t, hot) {
  const flash = smooth(-0.254, -0.021, t) * (1 - smooth(0.068, 0.542, t));
  if (!flash) return;
  counter(f, point, yaw, t, flash, hot);
  f.buckler(point, 0.74 * flash ** 0.41, yaw, c, flash, smooth(-0.024, 0.27, t));
  f.light(point, 0.61, c, flash * 0.49);
}

// One analytic bounce keeps rotating fragments on the same trajectory
// when cinema speed changes or the viewer scrubs backwards. Sand lifts
// off the ground, metal first reflects back out of the breastplate.
function fragments(f, origin, t, yaw, c, force, count, sand = false) {
  if (t <= 0 || t >= 1.02) return;
  const floor = f.floor(origin.x, origin.z) + 0.013;
  const height = sand ? 0 : Math.max(0, origin.y - floor);
  // The solid pass has no portrait mask. Leave only masked sparks
  // when the lens comes close enough for a single chip to cover an eye.
  const { filming, camera, actors, focalActor } = f.field;
  const head = filming && actors[focalActor]?.sockets.head;
  const size = head ? smooth(1.22, 2.35, camera.position.distanceTo(head)) : 1;
  const fade = 1 - smooth(0.56, 1.02, t);
  for (let i = 0; i < count; i++) {
    const r = random(i + 27),
      angle = yaw + PI + (random(i) - 0.5) * (sand ? tau : 3.63);
    const speed = (sand ? 0.63 + 2.1 * r : 0.48 + 3.55 * r) * force;
    const vy = (sand ? 0.58 + 2.72 * random(i + 43) : (random(i + 43) - 0.27) * 4.71) * force;
    const down = Math.sqrt(vy * vy + 2 * gravity * height);
    const land = (vy + down) / gravity;
    const after = Math.max(0, t - land);
    const flying = Math.min(t, land);
    const bounce = Math.min((2 * 0.31 * down) / gravity, after);
    const travel = flying + 0.48 * bounce;
    const y = after ? bounce * (0.31 * down - 0.5 * gravity * bounce) : height + t * (vy - 0.5 * gravity * t);
    const p = f.radial(origin, angle, speed * travel);
    p.y = floor + y;
    const spin = travel * (13 + 18 * random(i + 7)) + i;
    if (size && (sand || i % 2 === 0)) {
      const h = (sand ? 0.017 : 0.013) + 0.027 * random(i + 17);
      f.solid(
        f.shards,
        p,
        h * size,
        sand ? (i % 2 ? ash : iron) : i % 4 ? gold : iron,
        fade,
        sin(spin),
        cos(spin * 0.71),
        cos(spin),
        sand ? 0.77 : 0.42,
      );
    }
    if (!sand && t < 0.79) {
      const lag = Math.min(0.025, flying);
      const a = f.radial(
        origin,
        angle,
        speed * (flying - lag),
        (flying - lag) * (vy - 0.5 * gravity * (flying - lag)),
      );
      const intensity = 1 - smooth(0.23, 0.79, t);
      if (!after) f.ray(a, p, 0.003, pearl, intensity, 0.014);
      f.light(p, 0.059, c, intensity);
      if (after > 0 && after < 0.09) f.light(p, 0.13, gold, intensity * (1 - after / 0.09), 0.21, spin);
    }
  }
}

function collision(f, point, e, t, yaw, c) {
  const blocked = blocking(e);
  if (blocked) parry(f, point, yaw, c, t, !e.side);
  if (t < 0 || t > 1.1) return;
  const base = f.ground(e.tx, e.tz);
  if (dodging(e)) {
    const away = f.field.actors[e.to].sockets.chest;
    const fade = 1 - smooth(0.036, 0.35, t);
    const gust = f.radial(point, yaw, t * 5.6);
    for (let i = 0; i < 4; i++) {
      const y = 0.71 * random(i) - 0.38;
      f.plume(
        f.above(away, y),
        f.above(gust, y),
        0.031,
        lunar,
        0.39 * fade,
        0.004,
        0.08 * sin(i),
        0.17,
        -0.06 * cos(i),
        i,
      );
    }
    f.smoke(base, 0.29 + t * 0.8, soil, 0.48 * fade, 14);
    fragments(f, base, t, yaw, c, 0.61, 12, true);
    return;
  }
  const force = blocked ? 1.21 : e.melee ? 1.42 : 0.98;
  const contact = f.radial(point, yaw, blocked ? 0 : -0.27);
  f.illuminate(contact, c, force * (e.charged ? 7.8 : 3.6) * (1 - smooth(0.04, 0.31, t)), 2.41);
  f.flash(contact, force * 1.41, t, c);
  if (e.decisive || blocked) {
    f.shock(base, t, blocked ? 1.62 : 2.89, blocked ? 0.44 : 0.69, c, 21);
  }
  if (blocked || e.charged) {
    const fire = e.side ? solar : indra;
    const spread = smooth(0, 0.31, t);
    const intensity = 1 - smooth(0, 0.46, t);
    f.sparks(contact, t * 1.9, 1.8, c, 0.89, -sin(yaw), 0.54, -cos(yaw), 1.18, 0.009);
    f.sparks(contact, t * 1.36, 2.2, gold, 0.71, 0, 0.65, 0, 1.96, 0.005);
    // A fan of fragments splits across the shield plane. At contact,
    // narrow tips catch white before the embers cool to the attack hue.
    for (let i = 0; i < 19 && intensity > 0; i++) {
      const a = i * turn;
      const radius = (0.61 + random(i) * 1.22) * spread;
      const dx = sin(a) * cos(yaw),
        dz = -sin(a) * sin(yaw);
      const p = f.point(contact.x + dx * radius, contact.y + cos(a) * radius, contact.z + dz * radius);
      const pull = -0.31 * radius;
      f.plume(
        contact,
        p,
        0.064 * intensity,
        i % 2 ? fire : c,
        0.67 * intensity,
        0.002,
        sin(yaw) * pull,
        cos(a) * 0.082,
        cos(yaw) * pull,
        a,
      );
    }
  }
  if (!f.field.filming)
    f.seal(base, (0.28 + 1.07 * smooth(0, 0.38, t)) * force, c, 0.59 * (1 - smooth(0.06, 0.48, t)), yaw);
  // The body can move a metre during its recoil. Detached fragments
  // continue from the hit mark and no longer ride the moving chest.
  const launch = blocked ? point : f.radial(f.field.actors[e.to].sockets.restChest, yaw, -0.19);
  fragments(f, launch, t, yaw, c, force, 32);
  f.sparks(launch, t * 1.5, force * 0.78, c, 0.86, 0, force * 0.33, 0, force);
  if (blocked || e.decisive) {
    f.crater(base, force * 1.13, c, t, 0.72 * (1 - smooth(0.39, 1.03, t)), yaw, 1.15);
    fragments(f, base, t, yaw, c, force, 23, true);
  }
  const dust = 1 - smooth(0.17, 0.9, t);
  for (let i = 0; i < 9; i++) {
    const w = i * turn;
    f.smoke(
      f.radial(base, w, (0.26 + 0.47 * t) * force, 0.08 + t * 0.23),
      (0.21 + 0.47 * t) * force,
      soil,
      0.51 * dust,
      1 + i,
    );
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

function projectile(f, e, tick, weapon, point, yaw, c, tracking) {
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
  if (weapon === 'bow' && time < span + 0.55) {
    const launchAxis = f.point().subVectors(point, origin);
    launchAxis.y += gravity * span * span * 0.5;
    releaseWind(f, origin, launchAxis.normalize(), time, e.side, e.charged);
    // The wake stays on the original line even as the target recoils.
    groundWake(f, e, origin, destination(f.point(), f.field, e, 0), time, span, yaw, e.charged);
  }
  f.flash(origin, 0.44, time * 1.4, c);
  if (since > 0 && blocking(e)) {
    const reflected = yaw + PI + (e.side ? 1 : -1) * 0.95;
    const speed = 6.2,
      up = 1.74;
    const flying = f.radial(point, reflected, speed * since, up * since - 4.905 * since ** 2);
    if (flying.y < f.floor(flying.x, flying.z)) return;
    // Rotate through contact from the incoming pitch and yaw. The
    // rebound changes the tip velocity immediately, not the whole shaft.
    const spin = Math.atan2(axis.x, axis.z) + (e.side ? -1 : 1) * 18 * since;
    const tilt = Math.atan2(axis.y, Math.hypot(axis.x, axis.z)) + 0.47 * sin(13 * since);
    axis.set(sin(spin) * cos(tilt), sin(tilt), cos(spin) * cos(tilt));
    shaft(f, weapon, flying, axis, c, 1 - smooth(0.18, 0.56, since), time);
    f.ray(point, flying, 0.027, gold, 0.82 * (1 - smooth(0.07, 0.36, since)), 0.006, 0, 1.22625 * since ** 2);
    return;
  }
  const fade = 1 - smooth(0.12, dodging(e) ? 0.28 : 0.57, since);
  if (fade < 0.005) return;
  if (head.y < f.floor(head.x, head.z)) return;
  shaft(f, weapon, head, axis, c, fade, time);
  // The returning shaft crosses inches from the pursuit lens. Soften its
  // foreground wake while retaining both missiles and both trajectories.
  const companion = tracking && tracking !== e;
  const tailFade = (dodging(e) ? fade : 1 - smooth(0, 0.13, since)) * (companion ? 0.36 : 1);
  if (!tailFade) return;
  const surge = !companion && (e.charged || blocking(e));
  f.illuminate(head, e.side ? solar : sky, tailFade * (surge ? 3.87 : 1.43), 2.5);
  if (weapon === 'bow') {
    wake(f, e, head, axis, time, tailFade, surge, (lag) =>
      duelPoint(f.point(), f.field, e, Math.max(e.tick, tick - lag / DT)),
    );
  } else if (surge) {
    const length = Math.min(time, 0.22);
    const plume = duelPoint(f.point(), f.field, e, tick - length / DT);
    f.plume(
      plume,
      head,
      0.023,
      e.side ? solar : indra,
      0.95 * tailFade,
      0.15,
      0,
      (gravity * length ** 2) / 8,
      0,
      e.sequence,
    );
  }
  const tailTime = Math.max(0, time - 0.122);
  const tail = duelPoint(f.point(), f.field, e, e.tick + tailTime / DT);
  const bend = (gravity * (time - tailTime) ** 2) / 8;
  f.ray(tail, head, 0.007, c, 0.66 * tailFade, 0.029, 0, bend);
  f.ray(tail, head, 0.022, c, 0.21 * tailFade, 0.071, 0, bend);
}

export function drawDuel(f, duel, tick) {
  if (!duel || tick < duel.start) return;
  f.next = 0;
  const { filming, focalActor, actors, camera } = f.field;
  if (filming && duel.ids.includes(focalActor)) {
    const rig = actors[focalActor];
    const range = camera.position.distanceTo(rig.sockets.head);
    if (range < 3 * rig.unit.high) {
      // Mask foreground embers around the eyes, including on a moving
      // dolly where the face can be well away from the viewport center.
      const face = f.uniforms.portrait.value;
      const focal = f.uniforms.focal.value,
        projection = camera.projectionMatrix.elements;
      face.set(0, 0.32, 0.54).applyMatrix4(rig.hero.userData.sockets.head.matrixWorld).project(camera);
      face.set(
        ((face.x + 1) * focal) / projection[0],
        ((face.y + 1) * focal) / projection[5],
        (focal * rig.unit.high * 0.118) / Math.max(0.1, range),
      );
    }
  }
  const fade = duel.end ? 1 - smooth(0, 0.81, (tick - duel.end) * DT) : 1;
  // A falling champion hits the ground after the foot seal has gone out.
  if (duel.end && (duel.reason === 'fallen' || duel.reason === 'draw')) {
    const t = (tick - duel.end) * DT - 0.69;
    if (t > 0 && t < 1.18) {
      for (let side = 0; side < 2; side++) {
        if (duel.winner === side) continue;
        const { chest } = f.field.actors[duel.ids[side]].sockets;
        const ground = f.ground(chest.x, chest.z);
        const spread = 1 - Math.exp(-t * 6);
        fragments(f, ground, t, side * PI, soil, 0.86, 31, true);
        f.crater(ground, 1.02 * spread, ash, t, 0.61 * (1 - smooth(0.51, 1.18, t)), side * PI, 1.22);
        const opacity = 0.42 * smooth(0, 0.09, t) * (1 - smooth(0.14, 1.18, t));
        for (let i = 0; i < 22; i++) {
          const r = random(i + 54);
          const p = f.radial(ground, turn * i, (0.19 + 0.82 * r) * spread, 0.05 + 0.25 * t * r);
          f.smoke(p, 0.12 + 0.38 * spread + 0.23 * t, soil, opacity, i * 32 + 0.17 * t);
        }
      }
    }
  }
  if (!fade) return;
  // The foot seals give the two champions a direction marker in tactical view.
  if (!filming)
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
  const tracking = filming && decisiveArrow(duel.events, tick);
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
    else projectile(f, e, tick, weapon, point, yaw, c, tracking);
    if (!e.side && !e.melee && fired > 0 && impact < 0) {
      const other = duel.events.find(
        (v) =>
          v.from === e.to && !v.melee && v.tick === e.tick && v.impact === e.impact && v.kind !== 'cancelled',
      );
      if (other) {
        const center = crossingPoint(f.point(), f.field, e, other);
        crossing(f, center, yaw, (fired + impact) * 0.5);
      }
    }
    collision(f, point, e, impact, yaw, blocking(e) ? (e.side ? sky : ember) : c);
  }
}
