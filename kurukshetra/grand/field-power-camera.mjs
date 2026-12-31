import { DT } from '../src/mission/state.mjs';
import { departure, heroBearing, heroHeight } from './field-heroes.mjs';
import { champions, count } from './champions.mjs';
import { clamp, mix, smooth } from './field-astra-math.mjs';
import { powerSpec, powerState, ticks } from './power-rules.mjs';
import { impact } from './field-power-impact.mjs';

// Automatic orders take effect on the step following the scheduled time.
const opening = ticks(powerSpec(0, 0).at) + 1;

// Allow a sustained view of the damage until the cut to the next hero.
const aftermath = { P13: 3, K13: 2.5, P15: 2.5 };
// Open on the clear side of the weapon. Swing past the face as a bow
// descends, then leave space for the hand and arrow on the upswing.
// Angles are relative to the attack axis, so they also work for manual aim.
const portraits = {
  // opening yaw, release yaw, opening pitch, release pitch
  P13: [-0.89, -1.31, 0.19, 0.052],
  K13: [-1.32, -1.12, 0.063, 0.031],
  K15: [-0.63, -1.23, 0.076, 0.18],
  // Silhouette Bhima and the rising mace against the sky, clear of both armies.
  P14: [0.28, -0.61, -0.335, -0.17],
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

// The cut back to a surviving caster uses their live position. Returns
// are deliberately sparse so consecutive champions end on different scales.
const reaction = {
  P13: [3.86, -1.56, -0.72, 1.42],
  K13: [3.71, -0.43, -0.91, 1.14],
  P15: [3.58, 0.97, 0.24, 1.84],
  K19: [2.29, 1.78, 0.96, 1.08],
  P20: [2.53, 0.38, 0.78, 1.27],
  K21: [2.73, -0.52, -0.97, 0.86],
  P24: [2.38, -1.31, -0.81, 1.17],
  K22: [2.43, 0.73, 0.38, 1.23],
};

function resolve(hero, bearing, t, pos, cut) {
  const [at, first, last, size] = cut;
  const h = heroHeight(hero),
    u = smooth(at - 0.14, at + 1.18, t);
  return {
    x: pos.x,
    z: pos.z,
    lift: h * (0.72 + 0.08 * u),
    d: h * size * (1.086 - 0.33 * u),
    fov: 34,
    pitch: 0.048 - 0.13 * u,
    yaw: bearing + mix(first, last, u),
    heroYaw: bearing,
    face: 0.58 + 0.31 * u,
  };
}

function invocation(hero, bearing, u, pos) {
  const h = heroHeight(hero);
  const { archetype, weapon, slot } = champions[hero.side][hero.slot];
  const type = slot < 4 ? archetype : weapon;
  const [open, end, high, low] = portraits[type];
  const wide = slot === 3 || hero.hero === 'P19';
  const draw = smooth(wide ? 0.45 : 0.36, 1.04, u);
  const side = hero.side ? -1 : 1;
  const variation = slot < 4 ? 0 : Math.sin(3.61 * slot) * side;

  const arc = smooth(type === 'P14' ? 0.46 : 0.06, 1.05, u);
  return {
    x: pos.x,
    z: pos.z,
    face: 1 - smooth(0.48, 1, u),
    d: h * (0.53 - 0.088 * smooth(-0.24, 0.46, u) + (1.1 + 0.18 * variation) * draw),
    lift: h * mix(0.81, 0.62, draw),
    pitch: mix(high + 0.041 * variation, low, arc),
    yaw: bearing + mix(open + 0.17 * variation, end, arc),
    fov: mix(31.4, 39, draw),
  };
}

export function powerCamera(s, tick, aspect, feed, field) {
  const snapshot = feed?.get(Math.floor(tick));
  const state = snapshot?.powers && snapshot.abilities ? snapshot : s;
  // The live feed publishes step n on snapshot n + 1. Expiring the prior
  // shot by snapshot number inserts a one-tick escort shot between casts.
  const step = snapshot ? tick - 1 : tick;
  // Cuts follow simulation time, including pause, slow motion and late entry.
  // Keep the shock front on screen through the handoff to the reserve ranks.
  const reserves = s.heroes[0][4]?.hp > 0;
  let p;
  for (let side = 0; side < 2; side++)
    for (let slot = 0; slot < count; slot++) {
      const cast = powerState(state, side, slot);
      if (
        cast &&
        !cast.cancelled &&
        tick >= cast.start &&
        (step - cast.end) * DT < (cast.kind === 'K17' && reserves ? 2.5 : (aftermath[cast.kind] ?? 2)) &&
        (!p || p.start <= cast.start)
      )
        p = cast;
    }
  if (!p && step < opening) {
    const t = clamp(tick / (opening + 1));
    const sweep = smooth(-0.23, 1.21, t);
    return {
      x: s.size / 2,
      z: s.size / 2 + 55 - 32 * sweep,
      lift: 2,
      title: { row: 0, alpha: smooth(0, 0.14, t) * (1 - smooth(0.79, 0.98, t)) },
      yaw: 1.96 - 0.59 * sweep,
      pitch: 0.79 - 0.73 * sweep,
      d: (474 - 421 * sweep) * Math.max(1, 1 / aspect),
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
  const returnCut = reaction[p.kind];
  const returns = returnCut && t >= returnCut[0] && snapshot?.live?.has?.(p.caster);
  const frame = {
    x: moving ? mix(p.x, avatar.x, f) : p.x,
    z: moving ? mix(p.z, avatar.z, f) : p.z,
    focalActor: p.caster,
    focalTarget: 0,
    ...(face
      ? invocation(hero, bearing, t / cut, actor)
      : returns
        ? resolve(hero, bearing, t, actor, returnCut)
        : impact(p, bearing, t, after, snapshot?.live, field)),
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
  frame.d *= Math.max(1, 1 / aspect) ** (face || frame.face ? 0.76 : 1);
  return frame;
}
