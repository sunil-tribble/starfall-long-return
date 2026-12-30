import { DT } from '../src/mission/state.mjs';
import { duelPoint } from './field-duel-effects.mjs';
import { champions } from './champions.mjs';

const mix = (a, b, t) => a + (b - a) * t;
function ease(t) {
  const s = Math.max(0, Math.min(1, t));
  return s * s * (3 - 2 * s);
}

// Match the rank interpolation in formation-render. Steering targets lead the
// displayed archer by up to a full tick, enough to shake a long-lens shot.
function anchor(hero, tick, feed) {
  const frame = Math.floor(tick);
  const a = feed?.get(frame),
    b = feed?.get(frame + 1);
  if (!a?.live.has(hero.id) || !a.endpoints) return hero;
  const i = 12 * hero.id;
  const t = b?.live.has(hero.id) && b.endpoints ? tick - frame : 0;
  const pos = (index) => (t ? mix(a.endpoints[index], b.endpoints[index], t) : a.endpoints[index]);
  return { x: pos(i), z: pos(i + 1) };
}

export function duelCamera(s, tick, aspect, feed, field) {
  // The next worker snapshot can already contain a death. Direct from the
  // frame on screen or a cancelled arrow will cut away a tick before impact.
  const duel = feed?.get(Math.floor(tick))?.duel ?? s.duel;
  if (!duel || duel.reason === 'broken') return null;
  const { start, contact, end, winner, slots, ids, events, side } = duel;
  const t = (tick - start) * DT,
    after = (tick - end) * DT;
  if (end && after >= 4.6) return null;
  const pair = slots.map((slot, i) => anchor(s.heroes[i][slot], tick, feed));
  const cast = slots.map((slot, i) => champions[i][slot]);
  const [a, b] = pair;
  const span = Math.hypot(a.x - b.x, a.z - b.z);
  const axis = Math.atan2(a.x - b.x, a.z - b.z);
  const center = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  const h = (cast[0].high + cast[1].high) / 2;
  const scale = Math.max(1, 1.45 / aspect);
  // Stay on one side of the axis even when cutting from shooter to target.
  function shot(mark, i, angle, pitch, d, lift, fov = 37) {
    return {
      x: mark.x,
      z: mark.z,
      yaw: axis + angle,
      pitch,
      d: d * scale,
      lift,
      fov,
      focalActor: ids[i],
      focalTarget: ids[1 - i],
    };
  }
  function single(i, angle, d, level, pitch, lead = 0.1) {
    const height = cast[i].high;
    const mark = pair[i],
      other = pair[1 - i];
    const k = (lead * height) / Math.max(1, span);
    const target = { x: mix(mark.x, other.x, k), z: mix(mark.z, other.z, k) };
    return shot(target, i, i ? angle : Math.PI - angle, pitch, height * d, height * level, 35);
  }
  function both(angle, pitch, d, level = 0.55) {
    return shot(center, side, angle, pitch, d, level * h, 44);
  }
  if (end && after >= 0) {
    if (winner == null) return both(1.5, 0.31 + 0.12 * after, span + 5 + after * 7);
    if (after < 1.24) {
      const fall = ease(after / 0.97);
      return single(
        1 - winner,
        1.29 + 0.34 * after,
        1.21 + 1.13 * fall,
        0.61 - 0.4 * fall,
        0.085 + 0.08 * fall,
      );
    }
    const u = after - 1.24;
    const frame =
      u < 2.2
        ? single(winner, 0.86 - 0.23 * u, 1.29 - 0.32 * u, 0.68 + 0.088 * u, -0.045)
        : both(1.38 + 0.22 * (u - 2.2), 0.37 + 0.31 * (u - 2.2), 31 + 73 * (u - 2.2), 1.4);
    frame.title = {
      army: 'Duel decided',
      name: cast[winner].name,
      caption: duel.outside ? cast[1 - winner].name + ' fell in battle' : 'Defeated ' + cast[1 - winner].name,
      side: winner,
      alpha: ease(u / 0.27) * ease((3.3 - u) / 0.5),
    };
    return frame;
  }
  if (!contact || tick < contact) {
    const k = ease(t / 1.77);
    const frame =
      t < 1.45 && start === 1
        ? both(0.99 + 0.39 * k, 0.47 - 0.32 * k, 152 - 109 * k, 1.75)
        : both(1.49 + 0.28 * Math.sin(0.64 * t), 0.09, Math.max(6, span * 1.13 + 2));
    if (t < 2.15)
      frame.title = {
        army: 'Kurukshetra',
        name: cast[0].name + ' vs ' + cast[1].name,
        caption: start === 1 ? 'Grand Battle  /  150,000 warriors' : 'Challenge',
        alpha: ease(t / 0.21) * ease((2.15 - t) / 0.34),
      };
    return frame;
  }
  // Each beat begins on a real wind-up. No cuts assume a hit, or even a
  // release. A stun, parry or early death can interrupt the shot list.
  const e = events.findLast((e) => e.side === side && e.start <= tick && e.kind !== 'cancelled');
  if (!e) return both(1.36, 0.16, span + 4);
  const beat = e.sequence % 7,
    elapsed = (tick - e.start) * DT,
    flight = (tick - e.tick) / (e.impact - e.tick);
  const dir = side ? -1 : 1;
  const rival = 1 - side;
  const recoil =
    flight >= 1 ? Math.sin((tick - e.impact) * 2.4) * Math.exp(-(tick - e.impact) * 0.46) * 0.023 : 0;
  if (span < 4.5) {
    const k = ease(elapsed / 1.45);
    return both(
      1.54 + dir * (0.55 - k) * (beat % 2 ? 1 : -1),
      beat % 3 === 1 ? 0.6 - 0.26 * k : 0.033 + 0.06 * k + recoil,
      Math.max(3.3, span * 0.85 + 1.42 * h) - 0.53 * k,
      0.64,
    );
  }
  // Meet the crossing volley edge-on. Cut only when two opposing
  // arrows are in flight together so the center is never an empty shot.
  if (
    beat === 5 &&
    flight > 0 &&
    flight < 0.96 &&
    !e.melee &&
    events.some(
      (other) => other.side === rival && !other.melee && other.kind !== 'cancelled' && other.tick === e.tick,
    )
  ) {
    const mid = 4 * flight * (1 - flight);
    return both(1.34 + 0.47 * flight, 0.088, span * (1.25 - 0.94 * mid), 0.76 + 0.185 * mid);
  }
  const parry = events.findLast(
    (other) =>
      other.defense === 'block' &&
      other.kind !== 'cancelled' &&
      tick >= other.impact - 5 &&
      tick < other.impact + 10,
  );
  if (parry) return single(1 - parry.side, 1.19 - 0.27 * (tick - parry.impact) * DT, 1.54, 0.71, 0.04);
  if (e.sequence === 7 && !e.melee) {
    const k = ease(elapsed / 1.6);
    return both(1.9 - 0.46 * k, 0.087 + 0.22 * k, span * 0.98 + 2, 0.67);
  }
  if (e.sequence >= 10 && !e.melee) {
    // Compress the distance for the last exchanges. Track the real return
    // shot through impact so a fatal arrow is visible before the fall.
    const incoming = events.findLast((e) => e.side === rival && tick >= e.tick && tick <= e.impact + 7);
    if (incoming) return single(side, 1.31, 0.99 + 0.027 * (tick - incoming.tick), 0.743, 0.043);
    if (e.sequence % 2 === 0) return single(rival, 0.65 + 0.22 * elapsed, 1.37 - 0.32 * elapsed, 0.8, -0.044);
    return single(side, 2.76 - 0.28 * elapsed, 1.12, 0.76, 0.06, 0.6);
  }
  if (beat === 6) {
    // Watch the attack arrive from behind the defender, then cut to the parry.
    const k = ease(elapsed / 1.6);
    return single(rival, 2.9 - 0.48 * k, 1.5 + 0.68 * k, 0.7, 0.074, 0.59);
  }
  if (beat === 1 || beat === 5) {
    // Reverse on the rival's answer. Hold the reaction through the impact.
    return single(
      rival,
      (beat === 1 ? 0.47 : 1.63) + elapsed * (beat === 1 ? 0.29 : -0.36),
      1.54 - 0.41 * ease(elapsed / 1.7),
      0.72 + 0.044 * elapsed,
      0.03 + recoil,
    );
  }
  if (beat === 3)
    return both(
      1.32 + 0.29 * elapsed,
      0.04 + 0.035 * elapsed + recoil,
      span * 1.1 + 2 - elapsed * 0.83,
      0.61,
    );
  if (beat === 4)
    return single(side, 2.79 - 0.15 * elapsed, 1.23 + 0.32 * elapsed, 0.69, 0.039 + 0.04 * elapsed, 0.54);

  if (flight <= 0 || e.melee) {
    const k = ease(elapsed);
    return single(
      side,
      beat === 0 ? 1.24 - 0.54 * k : 0.37 + 0.16 * k,
      beat === 0 ? 1.75 - 0.78 * k : 1.03 - 0.22 * k,
      0.69 + 0.127 * k,
      0.07 - 0.11 * k,
      0.14,
    );
  }
  if (flight < 0.9 && beat === 0) {
    // Follow just behind the arrow on its physical 550ms arc.
    const rig = field?.actors[e.from];
    if (rig?.launchTick === e.tick) {
      const point = duelPoint(field.arrow, field, e, tick);
      const level = point.y - field.scene.userData.surfaceHeight(point.x, point.z);
      return shot(point, side, (side ? Math.PI : 0) + dir * 0.65, 0.035, 1.86, level, 41);
    }
    // The rig is updated after the camera. Keep the draw until the exact
    // release socket has been frozen, even if we entered Cinema mid-flight.
    return single(side, 0.7, 0.97, 0.817, -0.04, 0.14);
  }
  return single(rival, 1.37 - 0.16 * elapsed, 1.77 - 0.28 * elapsed, 0.69, 0.035 + recoil);
}
