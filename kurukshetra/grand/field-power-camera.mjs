import { DT } from '../src/mission/state.mjs';
import { departure, heroBearing, heroHeight } from './field-heroes.mjs';
import { champions, count } from './champions.mjs';
import { clamp, mix, smooth } from './field-astra-math.mjs';
import { powerState } from './power-rules.mjs';
import { impact } from './field-power-impact.mjs';

// Allow a sustained view of the damage until the cut to the next hero.
const aftermath = { P13: 3, K13: 2.5, P15: 2.5 };
// Open on the clear side of the weapon. Swing past the face as a bow
// descends, then leave space for the hand and arrow on the upswing.
// Angles are relative to the attack axis, so they also work for manual aim.
const portraits = {
  // opening yaw, release yaw, opening pitch, release pitch
  P13: [-0.89, -1.31, 0.19, 0.052],
  K13: [-0.48, -0.99, 0.1, 0.031],
  K15: [-0.47, -1.23, 0.05, 0.21],
  P14: [0.57, -0.61, 0.027, -0.17],
  K14: [0.39, 0.89, -0.04, -0.15],
  P15: [-0.29, -0.88, 0.08, -0.14],
  P16: [0.25, 1.19, 0.014, -0.08],
  K16: [0.36, 1.25, 0.042, 0.2],
  bow: [-0.21, -0.96, 0.064, -0.085],
  mace: [0.42, -0.93, -0.083, -0.13],
  sword: [0.53, -0.71, 0.04, -0.12],
  spear: [-0.68, 0.15, 0.12, -0.04],
  staff: [-0.26, 0.91, -0.04, 0.17],
};

function invocation(hero, bearing, u, pos) {
  const h = heroHeight(hero);
  const { archetype, weapon, slot } = champions[hero.side][hero.slot];
  const type = slot < 4 ? archetype : weapon;
  const [open, end, high, low] = portraits[type];
  const draw = smooth(0.41, 1.06, u);
  const arc = smooth(type === 'P14' ? 0.46 : 0.06, 1.05, u);
  return {
    x: pos.x,
    z: pos.z,
    face: 1 - smooth(0.48, 1, u),
    d: h * (0.57 - 0.105 * smooth(-0.26, 0.51, u) + 1.21 * draw),
    lift: h * mix(0.81, 0.62, draw),
    pitch: mix(high, low, arc),
    yaw: bearing + mix(open, end, arc),
    fov: mix(32, 38, draw),
  };
}

export function powerCamera(s, tick, aspect, feed, field) {
  const snapshot = feed?.get(Math.floor(tick));
  const state = snapshot?.powers && snapshot.abilities ? snapshot : s;
  // Cuts follow simulation time, including pause, slow motion and late entry.
  let p;
  for (let side = 0; side < 2; side++)
    for (let slot = 0; slot < count; slot++) {
      const cast = powerState(state, side, slot);
      if (
        cast &&
        !cast.cancelled &&
        tick >= cast.start &&
        (tick - cast.end) * DT < (aftermath[cast.kind] ?? 2) &&
        (!p || p.start <= cast.start)
      )
        p = cast;
    }
  if (!p && tick * DT < 2.55) {
    const t = clamp((tick * DT) / 2.55);
    return {
      x: s.size / 2,
      z: s.size / 2 + 42 * t,
      lift: 2,
      title: { row: 0, alpha: smooth(0, 0.14, t) * (1 - smooth(0.79, 0.98, t)) },
      yaw: 0.75 + 0.6 * t,
      pitch: 0.93 - 0.62 * t,
      d: (528 - 342 * t) * Math.max(1, 1 / aspect),
      fov: 47,
      focalActor: 0,
      focalTarget: 0,
    };
  }
  if (!p) return null;
  const hero = s.heroes[p.side][p.slot];
  const bearing = heroBearing(p, hero);
  const t = (tick - p.start) * DT;
  const after = (tick - p.pulses[0]) * DT;
  const cut = Math.min(1.5, departure(p));
  const face = t < cut && (snapshot?.live ? snapshot.live.has(p.caster) : hero.hp > 0);
  // Actors move between the two render frames. The weapon's origin stays
  // fixed, while the avatar can still walk during the sustained pulses.
  const next = feed?.get(Math.floor(tick) + 1);
  const f = tick - Math.floor(tick);
  const i = 12 * p.caster;
  const from = snapshot?.endpoints;
  const to = next?.live?.has(p.caster) && next.endpoints ? next.endpoints : from;
  const actor = from ? { x: mix(from[i], to[i], f), z: mix(from[i + 1], to[i + 1], f) } : hero;
  const avatar = p.kind === 'P17' && next?.powers?.[p.side];
  const moving = avatar?.start === p.start && !avatar.cancelled;
  const frame = {
    x: moving ? mix(p.x, avatar.x, f) : p.x,
    z: moving ? mix(p.z, avatar.z, f) : p.z,
    focalActor: p.caster,
    focalTarget: 0,
    ...(face ? invocation(hero, bearing, t / cut, actor) : impact(p, bearing, t, after, snapshot?.live, field)),
  };
  const fade = p.slot >= 4 ? 2.43 : 2.98;
  if (t < fade)
    frame.title = {
      row: 1 + p.side * count + p.slot,
      alpha: smooth(0, 0.16, t) * (1 - smooth(fade - 0.64, fade, t)),
    };
  const pulse = p.pulses.findLast((at) => at <= tick);
  if (pulse != null) {
    const elapsed = (tick - pulse) * DT;
    const recoil = (p.kind === 'K17' ? 0.021 : 0.008) * Math.exp(-5 * elapsed);
    frame.pitch += recoil * Math.sin(elapsed * 53);
    frame.yaw += recoil * Math.sin(elapsed * 36);
  }
  frame.d *= Math.max(1, 1 / aspect) ** (face ? 0.76 : 1);
  return frame;
}
