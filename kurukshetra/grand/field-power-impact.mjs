import { chargePath, clamp, mix, smooth } from './field-astra-math.mjs';
import { departure } from './field-heroes.mjs';
import { DT } from '../src/mission/state.mjs';

const { sin, cos, PI } = Math;
function offset(x, z, yaw, along, across = 0) {
  return {
    x: x + sin(yaw) * along + cos(yaw) * across,
    z: z + cos(yaw) * along - sin(yaw) * across,
  };
}

// A direct hit can empty the entire file. Choose a surviving soldier on
// the edge of the impact, avoiding a passing aircraft or a siege platform.
// Keep only the coordinates so shots do not jump as the ranks thin out.
const marks = new WeakMap();
export function rankFocus(p, field) {
  const anchor = marks.get(field);
  if (anchor?.caster === p.caster && anchor.start === p.start) return anchor;
}
function front(p, mark, live, field) {
  if (!field || !live?.coords) return mark;
  const last = rankFocus(p, field);
  if (last) return last;
  const ally = p.kind === 'P15' || p.kind === 'P20' || p.kind === 'K23';
  const { coords, details } = live;
  let best = 46 ** 2;
  let x = mark.x,
    z = mark.z;
  for (let i = 0; i < live.size; i++) {
    const dx = coords[2 * i] - mark.x,
      dz = coords[2 * i + 1] - mark.z;
    const d = dx * dx + dz * dz;
    if (d >= best) continue;
    const rig = field.actors[details[4 * i]];
    const kind = rig.unit?.kind;
    const people = kind === 1 || kind === 3 || kind === 5 || kind === 8;
    const subject = (p.side === rig.side) === ally;
    const score = d + (rig.lift ? 38 ** 2 : people ? 0 : 13 ** 2) + (subject ? 0 : 11 ** 2);
    if (score >= best) continue;
    best = score;
    x = coords[2 * i];
    z = coords[2 * i + 1];
  }
  const center = { start: p.start, caster: p.caster, x, z };
  marks.set(field, center);
  return center;
}

function low(mark, yaw, elapsed, lift = 0.58, pull, reserves) {
  const t = smooth(-0.24, 2.16, elapsed);
  // The reserves fight underneath the air squadrons. Open wide enough
  // to hold the blast above the wings, then push in to the same ground
  // close-up as the opening volleys.
  const wide = reserves ? 1 - t : 0;
  return {
    ...offset(mark.x, mark.z, yaw, 0.84 * t, (1.92 * t - 0.19) * pull),
    lift: lift + 0.063 * sin(t * PI),
    pitch: 0.074 - 0.125 * t + wide * (0.14 - 0.12 * lift),
    yaw: yaw - 0.28 * t * pull,
    d: 5.37 - 2.33 * t - wide,
    fov: 44 + 4 * t + 13 * wide * (1 + t),
  };
}

// The lens rides the leading shaft on its own ballistic curve. Offset the
// focus along the tangent to expose the head against the approaching ranks.
function fly(p, bearing, u, range, arc, side) {
  const point = offset(p.fromX, p.fromZ, bearing, range * u - 0.021 * range * u);
  const slope = Math.atan2(4 * arc * (1 - 2 * u), Math.max(1, range));
  const ease = smooth(0.06, 0.8, u);
  return {
    ...point,
    lift: 1.46 + 4 * arc * u * (1 - u),
    d: mix(7.8, 14.6, ease),
    pitch: 0.089 - slope * 0.51,
    yaw: bearing + side * (1.03 + 1.19 * ease),
    fov: 41 + 6 * ease,
    // Change playback speed only. Arrow samples and sound stay on feed ticks.
    pace: 1 - 0.52 * smooth(0.014, 0.14, u) * (1 - smooth(0.44, 0.61, u)),
  };
}

export function impact(p, bearing, t, after, live, field) {
  const { kind, radius: r } = p;
  const hand = p.side ? -1 : 1;
  const ranks = (mark, yaw, age, lift) => low(front(p, mark, live, field), yaw, age, lift, hand, p.slot >= 4);
  const range = Math.hypot(p.x - p.fromX, p.z - p.fromZ);
  const along = (at, w) => offset(p.fromX, p.fromZ, bearing, range * at, w);
  const rim = (a, ratio) => offset(p.x, p.z, a, r * ratio);
  const flight = (p.pulses[0] - p.start) * DT - departure(p);
  const u = flight > 0 ? clamp(1 + after / flight) : 1;
  const rise = smooth(-0.18, 1.37, after);
  const trailing = bearing + PI + hand * (0.36 + 0.28 * after);
  const forward = bearing + 0.48;
  const g = smooth(-0.44, 0.93, after);

  if (kind === 'P13' || kind === 'K13') {
    const fan = kind === 'P13';
    if (after < -0.23) return fly(p, bearing, u, range, fan ? 19 : 6, hand);
    if (fan && after > 0.46) {
      const yaw = bearing - p.angle * 0.81;
      return ranks(offset(p.fromX, p.fromZ, yaw, range * 0.76), yaw + 0.19, after - 0.46);
    }
    if (!fan && after > 0.74) return ranks(along(0.95, r * 0.79), bearing + 1.14, after - 0.74);
    const reveal = smooth(-0.32, 0.86, after);
    return {
      ...along(fan ? 0.69 : 0.87),
      lift: mix(9, fan ? 3 : 13, reveal),
      d: fan ? 71 + 72 * reveal : 53 + 81 * reveal,
      pitch: mix(0.18, fan ? 0.76 : 0.49, reveal),
      yaw: trailing + hand * 0.24,
      fov: 47,
    };
  }
  if (kind === 'P14') {
    if (after < -0.32)
      return {
        ...along(0.09 + 0.28 * u),
        lift: 1.12,
        d: 9 + 16 * u,
        pitch: 0.072,
        yaw: bearing + 1.76,
        fov: 42,
      };
    if (after > 0.49) return ranks(along(0.69, p.width * 0.91), forward, after - 0.49);
    return {
      ...along(0.42 + 0.27 * u),
      lift: 3.14,
      d: 46 + 65 * g,
      pitch: 0.19 + 0.53 * g,
      yaw: trailing + 0.57,
      fov: 44,
    };
  }
  if (kind === 'K14') {
    if (after < -0.11)
      return {
        ...along(0),
        lift: 1.08,
        d: 6.9 - 3.34 * smooth(1.44, 1.91, t),
        pitch: 0.06 - 0.18 * smooth(1.41, 1.92, t),
        yaw: bearing + 0.89 - 0.93 * (t - 1.5),
        fov: 43,
      };
    if (after > 0.61) return ranks(rim(forward, 0.89), forward + 0.19, after - 0.61);
    const blast = smooth(-0.21, 0.91, after);
    return {
      lift: 3,
      d: 25 + 136 * blast,
      pitch: 0.47 + 0.32 * blast,
      yaw: bearing + 0.62 - 0.81 * blast,
      fov: 48,
    };
  }
  if (kind === 'P15') {
    if (after > 1.06) return ranks(rim(forward, 0.61), forward, after - 1.06, 1.16);
    const spread = smooth(1.38, 3.28, t);
    return {
      lift: 11,
      d: 25 + 191 * spread,
      pitch: -0.09 + 0.53 * spread,
      yaw: bearing + 0.3 + 0.7 * spread,
      fov: 47,
    };
  }
  if (kind === 'K15') {
    if (t > 3.08) return ranks(rim(forward, 0.72), forward - 0.26, t - 3.08, 0.96);
    const dive = smooth(1.48, 3.27, t);
    return {
      lift: 37 - 31 * dive,
      d: 112 - 47 * dive,
      pitch: 0.86 - 0.78 * dive,
      yaw: trailing + 0.51,
      fov: 47,
    };
  }
  if (kind === 'P17') {
    if (t < 3.27) return { d: 87 - 7 * t, lift: 21, pitch: 0.22 - 0.121 * t, yaw: -0.91 + 0.36 * t, fov: 46 };
    if (t < 4.76) return { d: 51, lift: 23, pitch: -0.29, yaw: 0.32 - 0.42 * (t - 3.27), fov: 53 };
    if (t < 6.1)
      return { d: 32 - (t - 4.76) * 5, lift: 34.3, pitch: -0.08, yaw: 0.39 - (t - 4.76) * 0.41, fov: 31 };
    const crane = smooth(6.08, 8.74, t);
    return {
      d: 82 + 135 * crane,
      lift: 22 - 13 * crane,
      pitch: 0.13 + 0.71 * crane,
      yaw: -0.37 * (t - 6.3),
      fov: 43,
    };
  }
  if (kind === 'K17') {
    if (t < 3.06) {
      const dive = smooth(1.12, 3.36, t);
      return {
        d: 181 - 97 * dive,
        lift: 26 + 15 * dive,
        pitch: 0.79 - 0.91 * dive,
        yaw: 0.98 - 0.43 * t,
        fov: 42,
      };
    }
    if (after < 0.35) {
      const fall = smooth(-0.79, 0.29, after);
      return {
        d: 71 + 49 * fall,
        lift: 24 - 18 * fall,
        pitch: -0.23 + 0.45 * fall,
        yaw: -0.55 - 0.37 * after,
        fov: 51,
      };
    }
    if (after > 1.06) return ranks(rim(-0.7, 0.96), -0.46, after - 1.06, 0.97);
    return { d: 128 + 113 * rise, lift: 11, pitch: 0.29 + 0.4 * rise, yaw: -0.67 - 0.28 * after, fov: 45 };
  }
  if (kind === 'K20') {
    // Catch the charge in profile, then retreat down the trampled file.
    const path = chargePath(u);
    if (after < 0.21)
      return {
        ...along(Math.max(0.45, path)),
        d: 28 - 10 * g,
        pitch: 0.13 - 0.16 * g,
        yaw: bearing + 1.04 - 1.1 * g,
        fov: 48,
        lift: 4.66,
      };
    return ranks(along(0.92, p.width * 0.72), trailing, after - 0.21);
  }
  if (kind === 'K22') {
    if (after > 0.46) return ranks(along(0.66, p.width * 0.61), bearing + 1.15, after - 0.46);
    return {
      ...along(0.58),
      d: 73 + 51 * g,
      lift: 46 - 20 * u - 6 * g,
      pitch: 0.132 + 0.38 * g,
      yaw: trailing - 1.27,
      fov: 46,
    };
  }
  if (kind === 'K19') {
    const pull = smooth(-0.06, 0.81, after);
    return {
      ...along(0.48 * (1 - pull)),
      d: 86 - 68 * pull - 9 * rise,
      lift: 9 + 34 * pull * (1 - pull) - 7.84 * pull,
      pitch: 0.51 - 0.44 * pull,
      yaw: bearing + 1.51 + 0.39 * t,
      fov: 44,
    };
  }
  if (kind === 'P22' || kind === 'P24' || kind === 'K25') {
    const raid = kind === 'K25',
      narrow = kind === 'P24';
    if (after > (raid ? 0.71 : 0.33)) {
      const mark = along(narrow ? 0.94 : 0.81, p.angle ? -0.73 * range * p.angle : 0.83 * p.width);
      return ranks(mark, forward, after - 0.4, raid ? 0.99 : 0.74);
    }
    return {
      ...along(0.17 + 0.57 * u),
      d: narrow ? 42 + 52 * g : 66 + 53 * g,
      lift: narrow ? 5.7 : 4 + (raid ? 59 : 27) * u * (1 - u),
      pitch: 0.125 + 0.36 * g,
      yaw: trailing + (raid ? -0.66 : narrow ? 0.23 : 0.47),
      fov: 46,
    };
  }

  // Cross-shaped attacks follow the map axes even when cast diagonally.
  const axis = p.shape === 'cross' ? (Math.round(((bearing + PI) * 2) / PI) * PI) / 2 : bearing + PI;
  const cross = axis + 0.46 * hand;
  if (kind === 'K21') {
    // Match the first carved die's fall, follow the bounce, then reveal
    // the second cast rising behind the first.
    if (after < 0.19)
      return {
        ...rim(0, 0.647 - 0.27 * (1 - u)),
        pace: 1 - 0.42 * smooth(-0.22, -0.063, after) * (1 - smooth(0.051, 0.12, after)),
        d: 28 + 14 * g,
        pitch: 0.23 + 0.06 * u,
        yaw: 0.73 - 0.59 * u,
        lift: 4.1 + 34 * (1 - u * u),
        fov: 42,
      };
    return { d: 81 + 22 * rise, pitch: 0.44 - 0.22 * rise, yaw: axis + 0.32 * t, lift: 9, fov: 46 };
  }
  if (kind === 'P19') {
    if (after > 0.96) return ranks(rim(axis, 0.72), cross, after - 0.96, 1.32);
    const drop = smooth(-0.27, 0.57, after);
    return {
      d: 71 + 48 * drop,
      pitch: 0.25 + 0.4 * drop,
      yaw: trailing + 0.28,
      lift: 12 + 37 * (1 - u * u) - 6 * drop,
      fov: 45,
    };
  }
  if (kind === 'P18') {
    if (after > 0.97) return ranks(rim(axis, 0.93), cross, after - 0.97, 0.83);
    return {
      lift: 5 + 20 * (1 - u) ** 2,
      d: 91 + 27 * g,
      pitch: 0.53 + 0.32 * g,
      yaw: trailing + 0.27,
      fov: 47,
    };
  }
  if (kind === 'K24') {
    if (after > 0.47)
      return {
        ...rim(axis, 1),
        d: 43 - 12 * rise,
        pitch: 0.23 - rise * 0.21,
        yaw: axis + 0.27 * t,
        lift: 11,
        fov: 46,
      };
    return { lift: 9, d: 114 + 34 * g, pitch: 0.3 + 0.34 * g, yaw: cross, fov: 46 };
  }
  if (kind === 'K18' || kind === 'P21') {
    if (after > 0.42) return ranks(rim(axis, 0.79), cross, after - 0.42, 0.78);
    return { d: 95 + 49 * g, pitch: 0.21 + 0.38 * g, yaw: cross + 0.15 * t, lift: 21 - 15 * g, fov: 46 };
  }
  if (kind === 'P20' || kind === 'K23') {
    if (after > 0.53) return ranks(rim(axis, 0.68), cross, after - 0.53, 0.94);
    return { d: 81 + 38 * g, pitch: 0.28 + 0.12 * g, yaw: trailing + 0.43, lift: 16 - 7 * g, fov: 47 };
  }
  if (after > 0.68) return ranks(rim(axis, 1.09), cross, after - 0.68, 0.92);
  return { d: 87 + 36 * g, pitch: 0.19 + 0.23 * g, yaw: trailing + 0.36, lift: 19 - 9 * g, fov: 47 };
}
