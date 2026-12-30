import { chargePath, clamp, smooth } from './field-astra-math.mjs';
import { departure } from './field-heroes.mjs';
import { DT } from '../src/mission/state.mjs';

const { sin, cos, PI } = Math;

// Offset along and across the attack axis, in world units. This holds
// the established direction of travel when cutting between scales.
function offset(x, z, yaw, along, across = 0) {
  return {
    x: x + sin(yaw) * along + cos(yaw) * across,
    z: z + cos(yaw) * along - sin(yaw) * across,
  };
}

// A direct hit can empty an entire file. At the cut, set a fixed mark on
// its surviving edge. Retain only coordinates so old frames can be recycled
// and a second pulse cannot yank the shot towards another formation.
const marks = new WeakMap();
function front(p, mark, live, field) {
  if (!field || !live?.coords) return mark;
  const last = marks.get(field);
  if (last?.caster === p.caster && last.start === p.start) return last;
  const { coords, details } = live;
  let best = 40 ** 2;
  let x = mark.x, z = mark.z;
  for (let i = 0; i < live.size; i++) {
    const dx = coords[2 * i] - mark.x, dz = coords[2 * i + 1] - mark.z;
    const d = dx * dx + dz * dz;
    if (d >= best) continue;
    const rig = field.actors[details[4 * i]];
    const score = d + (rig.lift ? 19 ** 2 : 0);
    if (score >= best) continue;
    best = score;
    x = coords[2 * i];
    z = coords[2 * i + 1];
  }
  const center = { start: p.start, caster: p.caster, x, z };
  marks.set(field, center);
  return center;
}

function low(mark, yaw, elapsed, lift = 1.25) {
  const t = smooth(-0.3, 2.3, elapsed);
  return {
    ...offset(mark.x, mark.z, yaw, 0, 4 * t - 2),
    lift,
    pitch: 0.21 - t * 0.13,
    yaw: yaw - 0.25 * t,
    d: 15 - t * 5,
    fov: 48,
  };
}

export function impact(p, bearing, t, after, live, field) {
  const ranks = (mark, yaw, elapsed, lift) => low(front(p, mark, live, field), yaw, elapsed, lift);
  const range = Math.hypot(p.x - p.fromX, p.z - p.fromZ);
  const along = (at, width) => offset(p.fromX, p.fromZ, bearing, range * at, width);
  const flight = (p.pulses[0] - p.start) * DT - departure(p);
  const u = flight > 0 ? clamp(1 + after / flight) : 1;
  const rise = smooth(-0.21, 1.44, after);
  const sweep = p.side ? -1 : 1;
  const trailing = bearing + PI + sweep * (0.36 + 0.29 * after);
  const forward = bearing + 0.48;
  if (p.kind === 'P13' || p.kind === 'K13' || p.kind === 'P14') {
    const storm = p.kind === 'P13';
    const spear = p.kind === 'K13';
    const arc = storm ? 19 : spear ? 6 : 0;
    if (storm && after > 0.51) {
      const cross = bearing - p.angle * 0.8;
      return ranks(offset(p.fromX, p.fromZ, cross, range * 0.72), cross, after - 0.51);
    }
    if (!spear && !storm && after > 0.68)
      return ranks(along(0.7, p.width * 0.85), forward, after - 0.68);
    return {
      ...along(0.12 + (spear ? 0.8 : 0.65) * u + 0.08 * rise),
      lift: 2 + 4 * arc * u * (1 - u),
      d: (storm ? 59 : 41) + (storm ? 98 : 77) * rise,
      pitch: 0.19 + (spear ? 0.53 : 0.41) * rise,
      yaw: trailing,
      fov: 47,
    };
  }
  if (p.kind === 'K14' || p.kind === 'P15') {
    const shield = p.kind === 'P15';
    if (after > 0.49 && !shield)
      return ranks(offset(p.x, p.z, forward, p.radius * 0.84), forward, after - 0.49);
    const spread = smooth(1.4, 3.92, t);
    return {
      lift: shield ? 12 : 3,
      d: (shield ? 57 : 36) + (shield ? 140 : 118) * spread,
      pitch: shield ? 0.05 + 0.58 * spread : 0.86 - 0.6 * spread,
      yaw: bearing + sweep * (0.49 * t - 0.48),
      fov: 46,
    };
  }
  if (p.kind === 'K15') {
    if (t > 3.11) return ranks(p, forward, t - 3.11, 2.3);
    const dive = smooth(1.45, 3.4, t);
    return { lift: 31 - 27 * dive, d: 121 - 66 * dive, pitch: 0.59 - 0.45 * dive, yaw: trailing, fov: 40 };
  }
  if (p.kind === 'P17') {
    if (t < 3.4)
      return { d: 98 - 5 * t, lift: 24, pitch: 0.29 - 0.11 * t, yaw: -0.95 + 0.37 * t, fov: 40 };
    if (t < 4.87)
      return { d: 51, lift: 23, pitch: -0.24, yaw: 0.19 - 0.31 * (t - 3.4), fov: 56 };
    if (t < 6.41)
      return { d: 31 - (t - 4.87) * 5, lift: 34.2, pitch: -0.08, yaw: 0.37 - (t - 4.87) * 0.38, fov: 33 };
    const crane = smooth(6.2, 9.33, t);
    return { d: 92 + 120 * crane, lift: 22 - 13 * crane, pitch: 0.12 + 0.74 * crane, yaw: -0.35 * (t - 6.3), fov: 43 };
  }
  if (p.kind === 'K17') {
    if (t < 3.08) {
      const dive = smooth(1.12, 3.35, t);
      return { d: 199 - 116 * dive, lift: 26 + 15 * dive, pitch: 0.85 - 0.94 * dive, yaw: 0.98 - 0.43 * t, fov: 42 };
    }
    if (after < 0.35) {
      const fall = smooth(-0.79, 0.28, after);
      return { d: 71 + 49 * fall, lift: 24 - 18 * fall, pitch: -0.23 + 0.45 * fall, yaw: -0.55 - 0.37 * after, fov: 51 };
    }
    return { d: 129 + 117 * rise, lift: 9, pitch: 0.34 + 0.46 * rise, yaw: -0.67 - 0.25 * after, fov: 45 };
  }
  if (p.shape === 'line' || p.shape === 'cone') {
    if (p.kind === 'K20') {
      // Travel backwards ahead of the spectral cavalry, at horse level.
      const charge = chargePath(u);
      if (after < 0.35)
        return { ...along(Math.max(0.53, charge)), d: 32, pitch: 0.115, yaw: bearing + 0.32, fov: 47, lift: 5 };
      return { ...along(0.87), d: 55 - 34 * rise, pitch: 0.41 - 0.27 * rise, yaw: trailing, fov: 47, lift: 1.8 };
    }
    if (p.kind === 'K22') {
      // The sword falls at 58% of the full line, with its tip travelling
      // from 35 above the field to just clear of the ground.
      return {
        ...along(0.58),
        d: 88 + 42 * rise,
        lift: 44 - 26 * u - 13 * rise,
        pitch: 0.19 + 0.6 * rise,
        yaw: trailing - 0.37,
        fov: 45,
      };
    }
    if (p.kind === 'K19') {
      // Follow the stolen light back from the struck ranks to the caster.
      const pull = smooth(-0.06, 0.77, after);
      return {
        ...along(0.52 * (1 - pull)),
        d: 94 - 69 * pull - 9 * rise,
        lift: 9 + 33 * pull * (1 - pull) - 7 * pull,
        pitch: 0.59 - 0.43 * pull,
        yaw: bearing + 1.85 + 0.24 * t,
        fov: 46,
      };
    }
    const raid = p.kind === 'K25';
    const volley = p.kind === 'P22' || raid;
    if (after > (raid ? 0.66 : 0.23)) {
      const mark = along(0.71, p.angle ? -0.82 * range * p.angle : 0.88 * p.width);
      return ranks(mark, forward, after - 0.4, volley ? 1.93 : 1.37);
    }
    return {
      ...along(0.24 + 0.48 * u),
      d: 69 + 71 * rise,
      lift: volley ? 4 + 45 * u * (1 - u) : 9,
      pitch: 0.26 + 0.31 * rise,
      yaw: trailing,
      fov: 46,
    };
  }

  // Rings and crosses read from above. Drop just outside the marked
  // area before the next pulse to see the same strike among the ranks.
  const rocks = p.kind === 'P19';
  const wheel = p.kind === 'P18';
  const dice = p.kind === 'K21';
  const staff = p.kind === 'K18';
  const gate = p.kind === 'K24';
  if (after > (rocks ? 0.93 : 0.47)) {
    // A cross follows the field axes. Choose its arm from the fixed
    // attack direction so an orbit cannot jump to the next quadrant.
    const axis = p.shape === 'cross' ? Math.round((bearing + PI) * 2 / PI) * PI / 2 : trailing;
    if (dice || gate) {
      const rim = gate ? p.radius : 0;
      return {
        ...offset(p.x, p.z, axis, rim), d: (gate ? 44 : 72) - 8 * rise,
        pitch: 0.29 - rise * 0.19, yaw: axis + 0.27 * t, lift: gate ? 11 : 8, fov: 46,
      };
    }
    const rim = p.radius * (rocks || staff ? 0.76 : 0.9);
    const mark = offset(p.x, p.z, axis, rim);
    const lift = rocks ? 4.6 : 1.61;
    return ranks(mark, axis + 0.36 * sweep, after - 0.47, lift);
  }
  const height = rocks ? 30 : staff ? 23 : dice ? 24 : wheel ? 14 : 17;
  return {
    lift: height - (height - 4) * smooth(-0.42, 0.65, after),
    d: 2.05 * p.radius + (rocks ? 33 : 11) + rise * 44,
    pitch: (wheel ? 0.87 : dice ? 0.23 : 0.39) + 0.36 * rise,
    yaw: trailing + (gate ? 0.41 : 0.13),
    fov: 46,
  };
}
