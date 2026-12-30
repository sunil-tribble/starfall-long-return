import { DT } from '../src/mission/state.mjs';
import { heroBearing, heroHeight } from './field-heroes.mjs';
import { count } from './champions.mjs';
import { powerSpec, powerState } from './power-rules.mjs';

// Allow a sustained view of the damage until the cut to the next hero.
const aftermath = { P13: 3, K13: 2.5, P15: 2.5 };
const portraitEnd = { P17: 1.17, P14: 1.48, P15: 1.51 };
const clamp = (t) => Math.max(0, Math.min(1, t));
const smooth = (lo, hi, t) => {
  const k = clamp((t - lo) / (hi - lo));
  return k * k * (3 - 2 * k);
};

// The eye-line cut goes from the hero to their own direction of attack.
// A short lens here lets the weapon pass the lens on release.
function invocation(hero, bearing, t) {
  const h = heroHeight(hero);
  const bow = hero.slot === 0 || hero.hero === 'K15';
  const arc =
    hero.hero === 'K16'
      ? 0.12 + 1.07 * smooth(0.21, 1.38, t)
      : hero.hero === 'K15'
        ? -1.34 + t * 0.15
        : bow
          ? -0.97 + t * 0.45
          : 0.72 - t * 0.31;
  const push = smooth(-0.28, 1.56, t);
  const tight = hero.slot === 0 || hero.slot === 3 || hero.hero === 'P14';
  const move = tight ? 1 - push : push;
  return {
    x: hero.x,
    z: hero.z,
    d: h * (1.82 - move * 0.84),
    lift: h * (0.58 + 0.19 * move),
    pitch: hero.hero === 'K16' ? 0.035 + 0.11 * t : bow ? 0.133 - t * 0.139 : 0.052 - 0.143 * move,
    yaw: bearing + arc,
    fov: 35,
  };
}

function release(p, bearing, t, after) {
  // Follow the volley beyond the parapet, then see its whole footprint.
  const fan = p.kind === 'P13',
    spear = p.kind === 'K13';
  const range = Math.hypot(p.x - p.fromX, p.z - p.fromZ);
  const u = clamp(fan || spear ? (t - 1.38) / 0.62 : (t - 1.45) / 0.57);
  if (fan && after > 0.52) {
    // Cut to a surviving flank in the outer band as the last arrows land.
    const cross = bearing - p.angle * 0.77;
    const depth = range * 0.72 - (after - 0.52) * 3.5;
    return {
      x: p.fromX + Math.sin(cross) * depth,
      z: p.fromZ + Math.cos(cross) * depth,
      d: 11.4,
      lift: 0.93,
      pitch: 0.24 - 0.052 * after,
      yaw: cross - 0.18 * after,
      fov: 47,
    };
  }
  const flight = 0.18 + 0.58 * u;
  const rise = smooth(-0.32, 1.56, after);
  const track = range * (flight + (spear ? 0.15 : 0.056) * rise);
  const dir = spear ? -1 : 1;
  return {
    x: p.fromX + Math.sin(bearing) * track,
    z: p.fromZ + Math.cos(bearing) * track,
    lift: 4 + (fan ? 52 : spear ? 18 : 0) * u * (1 - u),
    d: (fan ? 69 : 53) + (fan ? 80 : 42) * rise,
    pitch: 0.24 + (fan ? 0.49 : 0.33) * rise,
    yaw: bearing + Math.PI + dir * (0.24 + 0.275 * (t - 1.38)),
    fov: 45,
  };
}

function impact(p, bearing, t, after) {
  if (p.kind === 'P13' || p.kind === 'K13' || p.kind === 'P14') return release(p, bearing, t, after);
  if (p.kind === 'K14' || p.kind === 'P15') {
    const shield = p.kind === 'P15';
    const spread = smooth(1.48, 3.52, t);
    return {
      lift: shield ? 10 : 3,
      d: 46 + (shield ? 129 : 113) * spread,
      pitch: shield ? 0.15 + 0.36 * spread : 0.92 - 0.61 * spread,
      yaw: bearing + (shield ? 1 : -1) * (0.64 * t - 0.71),
      fov: 46,
    };
  }
  if (p.kind === 'K15') {
    if (t > 3.53) {
      // Reverse angle among the troops underneath the last two volleys.
      const pass = t - 3.53;
      return {
        x: p.x + Math.cos(bearing) * (6 - 4 * pass),
        z: p.z - Math.sin(bearing) * (6 - 4 * pass),
        lift: 2.4,
        d: 18 + 4 * pass,
        pitch: 0.102 + 0.05 * pass,
        yaw: bearing + pass * 0.26,
        fov: 53,
      };
    }
    const dive = smooth(1.54, 4.65, t);
    return {
      lift: 31 - 27 * dive,
      d: 121 - 66 * dive,
      pitch: 0.65 - 0.53 * dive,
      yaw: bearing + Math.PI + 0.25 * t,
      fov: 40,
    };
  }
  if (p.kind === 'P17') {
    // Reveal the scale of the avatar, cut to its face, then pull out over the hosts.
    if (t < 4.45) return { d: 97 - t * 5, lift: 25, pitch: 0.27 - 0.064 * t, yaw: -0.94 + 0.33 * t, fov: 40 };
    if (t < 6.3)
      return { d: 42 - (t - 4.45) * 5, lift: 34, pitch: -0.08, yaw: 0.44 - (t - 4.45) * 0.3, fov: 34 };
    const rise = smooth(5.9, 9.5, t);
    return {
      d: 104 + 108 * rise,
      lift: 22 - 13 * rise,
      pitch: 0.24 + 0.6 * rise,
      yaw: -0.35 * (t - 6.3),
      fov: 43,
    };
  }
  if (p.slot >= 4) {
    const move = powerSpec(p.side, p.slot);
    const focus = smooth(0.98, 2.4, t);
    const corridor = ['line', 'cone'].includes(move.shape);
    const rush = p.kind === 'K20';
    const progress = smooth(0.97, 1.53, t);
    const along = rush ? 0.78 + 0.21 * progress : corridor ? 0.42 + 0.31 * progress : 1;
    const dir = p.side ? -1 : 1;
    return {
      x: p.fromX + (p.x - p.fromX) * along,
      z: p.fromZ + (p.z - p.fromZ) * along,
      d: rush ? 49 + 40 * focus : corridor ? 90 + 50 * focus : 107 + 26 * focus,
      lift: (corridor ? 8 : 18) - 6 * focus,
      pitch: 0.38 + (corridor ? 0.24 : 0.49) * focus,
      yaw: bearing + Math.PI + dir * (0.79 - 0.26 * t),
      fov: 47,
    };
  }
  const dive = smooth(1.12, 2.7, t);
  const strike = smooth(-1.08, 0.61, after);
  return {
    d: 237 - 125 * dive + 122 * strike,
    lift: 21 + 24 * dive - 36 * strike,
    pitch: 0.96 - 0.77 * dive + 0.54 * strike,
    yaw: 0.77 - 0.321 * t,
    fov: 43 - 7 * dive + 10 * strike,
  };
}

export function powerCamera(s, tick, aspect) {
  // Cuts follow simulation time, including pause, slow motion and late entry.
  let p;
  for (let side = 0; side < 2; side++)
    for (let slot = 0; slot < count; slot++) {
      const cast = powerState(s, side, slot);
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
  const t = (tick - p.start) * DT,
    after = (tick - p.end) * DT;
  const face = t < (portraitEnd[p.kind] ?? (p.slot >= 4 ? 0.97 : 1.4)) && hero.hp > 0;
  const frame = {
    x: p.x,
    z: p.z,
    focalActor: p.caster,
    focalTarget: 0,
    ...(face ? invocation(hero, bearing, t) : impact(p, bearing, t, after)),
  };
  if (t < 2.98)
    frame.title = {
      row: 1 + p.side * count + p.slot,
      alpha: smooth(0, 0.16, t) * (1 - smooth(2.34, 2.98, t)),
    };
  const pulse = p.pulses.findLast((at) => at <= tick);
  if (pulse != null) {
    const elapsed = (tick - pulse) * DT;
    const recoil = (p.kind === 'K17' ? 0.021 : 0.008) * Math.exp(-5 * elapsed);
    frame.pitch += recoil * Math.sin(elapsed * 53);
    frame.yaw += recoil * Math.sin(elapsed * 36);
  }
  frame.d *= Math.max(1, 1 / aspect);
  return frame;
}
