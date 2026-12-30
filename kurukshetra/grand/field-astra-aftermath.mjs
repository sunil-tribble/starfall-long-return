import { DT } from '../src/mission/state.mjs';
import { rankFocus } from './field-power-impact.mjs';
import {
  turn,
  gold,
  sky,
  lunar,
  ember,
  red,
  rose,
  ash,
  soil,
  iron,
  smooth,
  random,
} from './field-astra-math.mjs';

const hue = { P13: sky, K13: ember, P14: ember, K14: red, P15: lunar, K15: rose, K17: ember };

// Only the ground-level cut needs individual flecks, broken shafts and
// airborne grit. Anchor it to the ranks so it stays put during a dolly.
export function aftermath(f) {
  const { field, p, tick } = f;
  if (!field.filming || field.distance > 14 || field.focalActor !== p.caster || p.regular) return;
  const anchor = rankFocus(p, field);
  if (!anchor || (field.center.x - anchor.x) ** 2 + (field.center.z - anchor.z) ** 2 > 36) return;
  const tint = hue[p.kind] ?? f.tint;
  const base = f.ground(anchor.x, anchor.z);
  const a = Math.atan2(base.x - p.x, base.z - p.z);
  const safe = p.kind === 'P15' || p.kind === 'P20' || p.kind === 'K23';
  if (safe) {
    // Scattered light descends from the shield onto the protected ranks.
    const source = f.radial(base, a, -1.21, 3.78);
    const k = 0.63 + 0.28 * Math.cos(f.age * 4);
    f.illuminate(source, tint, 4.27 * k, 8.4);
    for (let i = 0; i < 29; i++) {
      const seed = random(i + p.start);
      const u = (seed + f.age * 0.51) % 1;
      const alpha = Math.sin(Math.PI * u);
      const pt = f.radial(base, i * turn + 0.23 * u, 1.2 + 3.7 * random(i), u * 1.84);
      f.light(pt, 0.144 + 0.127 * seed, i % 3 ? tint : gold, 0.88 * alpha);
      if (i % 5 === 0) {
        const high = f.radial(pt, a, 0.86, 4.3);
        f.plume(pt, high, 0.39, tint, 0.33 * alpha, 0.12, 0, 0, 0, i);
        f.sparks(pt, u, 0.21, gold, alpha, 0, 0.61, 0, 0.17, 0.005);
      }
    }
    return;
  }

  const shafts = p.kind === 'P13' || p.kind === 'K15' || p.kind === 'P22' || p.kind === 'K25';
  const fire =
    p.kind === 'K13' || p.kind === 'P14' || p.kind === 'K17' || p.kind === 'P23' || p.kind === 'P25';
  const bearing = p.width || p.angle ? f.bearing : a;
  const lead =
    p.kind === 'K17' ? 0.79 : p.kind === 'K14' ? 0.59 : p.kind === 'P14' ? 0.41 : shafts ? 0.18 : 0.14;
  const pulse = p.pulses.findLast((t) => tick >= t);
  if (!pulse) return;
  const age = (tick - pulse) * DT;
  const t = Math.max(0, age - lead);
  const alpha = 1 - smooth(0.45, 1.67, t);
  if (!alpha) return;
  const lit = f.radial(base, bearing, -2.18, 1.61);
  f.illuminate(lit, tint, alpha * (0.97 + 2.14 * Math.exp(-t * 4)), 8.91);
  for (let i = 0; i < 22; i++) {
    const seed = random(i * 3 + p.start);
    const ang = turn * i + seed;
    const d = 1.1 + 4.1 * random(i + 47);
    const x = base.x + Math.sin(ang) * d,
      z = base.z + Math.cos(ang) * d;
    const foot = f.ground(x, z, 0.018);
    const elapsed = age - lead - (0.39 * seed - 0.12);
    if (elapsed < 0) continue;
    const wind = elapsed * (1.41 + 1.37 * seed);
    const fade = alpha * (1 - smooth(0.38, 1.37, elapsed));
    const cloud = f.radial(foot, bearing, wind, 0.12 + elapsed * (0.21 + 0.37 * seed));
    f.smoke(cloud, 0.36 + seed * 0.29 + elapsed * 0.84, i % 4 ? soil : ash, fade * 0.69, seed * 19);
    if (i % 2 === 0)
      f.sparks(
        foot,
        elapsed * 1.37,
        0.29 + seed * 0.63,
        tint,
        0.63 * fade,
        Math.sin(bearing) * 0.81,
        0.61 * seed,
        Math.cos(bearing) * 0.81,
        1.19,
        0.004
      );
    if (shafts && i % 4 === 0) {
      const yaw = bearing + 0.28 * (seed - 0.5),
        drop = p.kind === 'K15' ? 4.1 : 0.96 + seed;
      f.solid(
        f.shafts,
        f.above(foot, -0.061),
        0.91 + 0.51 * seed,
        tint,
        alpha,
        Math.sin(yaw),
        -drop,
        Math.cos(yaw),
        1.31
      );
      f.crater(foot, 0.39, tint, elapsed, fade, yaw, 0.67);
      f.light(foot, 0.56, tint, 0.71 * fade);
    } else if (fire && i % 3 === 0) {
      f.crater(foot, 0.49 + seed * 0.57, tint, elapsed, fade, bearing, 0.47);
      f.fire(
        foot,
        0.078 + seed * 0.09,
        0.21 + seed * 0.28,
        tint,
        elapsed + i,
        0.82 * fade,
        Math.sin(bearing),
        Math.cos(bearing)
      );
    }
    if (elapsed < 0.61) {
      const u = elapsed / 0.61;
      const chip = f.above(cloud, (1.21 + seed * 1.84) * u * (1 - u));
      f.solid(
        f.shards,
        chip,
        0.034 + seed * 0.084,
        iron,
        fade,
        Math.cos(i + u * 17),
        0.42,
        Math.sin(i + u * 11)
      );
    }
  }
}
