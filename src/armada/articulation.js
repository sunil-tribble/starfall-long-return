import { skeleton } from './skeleton.js';
import { palette } from './pose-palette.js';
import { footwork } from './footwork.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const tau = PI * 2;
const euler = new T.Euler();
const offset = new T.Vector3(),
  temp = new T.Vector3();
const station = new T.Matrix4();

function pivot(matrix, origin, pitch, yaw, bank, x = 0, y = 0, z = 0, size = 1) {
  matrix.makeRotationFromEuler(euler.set(pitch, yaw, bank, 'YXZ'));
  if (size !== 1) matrix.scale(temp.setScalar(size));
  offset.copy(origin).applyMatrix4(matrix).negate().add(origin);
  matrix.setPosition(offset.x + x, offset.y + y, offset.z + z);
}

function posture(bones, center, pads, a) {
  const { kind, faction, span, drive, run, work, load, steer, recoil, profile, breath } = a;
  const torso = bones[0];
  if (a.air || a.hover) {
    torso.identity();
    return;
  }
  const live = faction === 1;
  const step = a.phase * tau;
  const idle = sin(breath) * (1 - 0.86 * run);
  const heavy = kind === 8 || kind === 4;
  const kick = heavy ? 0.12 : 0.082;
  let pitch = a.shock - kick * recoil + idle * (live ? 0.04 : 0.014);
  let roll = a.tilt - steer * (heavy ? 0.063 : 0.115);
  let yaw = idle * (faction === 0 ? 0.023 : 0.047);
  let y = idle * (live ? 0.012 : 0.004) - 0.019 * recoil;
  let x = 0,
    z = -recoil * kick * 0.255;
  if (profile) {
    const tripod = (faction === 2 && kind === 3) || (live && kind === 4);
    const bound = live && kind === 5;
    const beat = step * (tripod ? 3 : bound ? 1 : 2);
    const brace = cos(step - 0.41);
    // Transfer weight onto the loaded side, then push off. A gallop
    // pitches with the forelegs. A tripod shifts around the support triangle.
    pitch +=
      drive * profile.lean +
      (live ? 0.103 : 0.081) * load +
      run * (bound ? 0.155 * sin(step) : tripod ? 0.068 * sin(step) : 0.038 * cos(beat));
    roll += profile.roll * run * sin(step);
    yaw += run * (live ? 0.091 : 0.058) * brace;
    x = run * (tripod ? 0.044 : 0.023) * sin(step);
    y += run * profile.rise * (-0.18 - 0.62 * cos(beat - 0.42));
    z -= run * 0.025 * sin(beat) + load * 0.021;
    if (a.grand) {
      // Sink just after contact and extend into push-off. A scout carries
      // momentum forward while the heavy frame settles on its suspension.
      const landing = cos(beat - 0.83);
      const compression = run * (0.5 + 0.5 * landing) ** 3;
      y -= profile.rise * (heavy ? 0.54 : 0.34) * compression;
      y += profile.rise * a.sprint * (live ? 0.52 : 0.33) * (1 - compression);
      pitch += (heavy ? 0.027 : 0.063) * a.sprint - load * (heavy ? 0.071 : 0.028);
      z -= (heavy ? 0.043 : 0.019) * load;
      roll += profile.roll * (live ? 0.38 : 0.23) * a.sprint * sin(step - 0.63);
      // Settle onto the front supports under braking. At rest keep both
      // soles planted while the shoulders shift over the supporting leg.
      const brake = Math.max(0, -load);
      const ready = (1 - run) * (1 - a.firing);
      const shift = ready * cos(breath);
      const crouch = ready * (0.5 + 0.5 * sin(breath)) ** 3;
      x += shift * (tripod ? 0.021 : 0.014);
      roll -= shift * (live ? 0.042 : 0.029);
      yaw += shift * (faction === 2 ? 0.081 : 0.049);
      // Lead a turn with the shoulders. The outside foot catches up
      // during its next swing while the inside ankle stays planted.
      yaw += steer * run * (heavy ? 0.046 : live ? 0.135 : 0.095);
      x += steer * run * (tripod ? 0.028 : 0.017);
      pitch += brake * (heavy ? 0.075 : 0.034) + crouch * (live ? 0.078 : 0.027);
      y -= profile.rise * (0.42 * brake + 0.27 * a.firing + (live ? 0.33 : 0.18) * crouch);
    }
    if (kind === 0) {
      pitch += work * 0.095;
      y += 0.036 * drive + 0.012;
    }
  } else if (faction === 0) {
    // Wheel centers stay on the axles while the suspended cab brakes.
    pitch += work * (0.11 + 0.037 * sin(2.7 * breath)) - load * 0.103;
    roll += drive * 0.023 * sin(a.travel * 12);
    y = drive * 0.007 * sin(a.travel * 19);
  } else {
    // The Far Chord's ground plinth glides off its supports under power.
    pitch = 0.035 * drive + 0.041 * load;
    y = 0.071 * run + 0.014 * Math.abs(load);
    roll *= 0.31;
    yaw = 0;
    z = 0;
  }
  pivot(torso, center, pitch, yaw, roll, x * span, y * span, z * span);
  const e = torso.elements;
  for (const p of pads) e[13] = Math.max(e[13], span * 0.003 - e[1] * p.x - e[5] * p.y - e[9] * p.z);
}

function mechanism(part, bones, a) {
  const { tag, index, side, pivot: origin, tip } = part;
  const { kind, faction, span, work, drive, travel, run, steer, load, breath, recoil, beat } = a;
  const m = bones[index];
  const phase = a.phase * tau;
  const delay = origin.z / span;
  const wave = sin(breath + delay * 5 + (origin.x * 3) / span);
  let pitch = 0,
    bank = 0,
    yaw = 0,
    dx = 0,
    dy = 0,
    dz = 0,
    scale = 1;
  switch (tag) {
    case 1:
    case 2: {
      if (!a.air) {
        // Castanet's two chitin valves open around the discharge.
        bank = side * (0.067 * sin(breath) + 0.38 * recoil - 0.135 * drive);
        pitch = 0.087 * cos(breath);
        break;
      }
      const strength = kind === 2 ? 0.65 : kind === 7 ? 0.56 : 0.45;
      const flap = sin(beat) + 0.16 * sin(2 * beat - 0.25);
      // The outside wing drives a deeper stroke. Fold the inner spar
      // back through the turn without changing the shared beat.
      const turn = a.grand ? side * steer * drive : 0;
      bank = side * strength * (0.77 + drive * 0.29 - turn * 0.18) * flap - 0.21 * steer;
      pitch = 0.19 * cos(beat + 0.28) + 0.14 * drive;
      yaw = side * (0.2 * drive - 0.106 * cos(beat) + 0.13 * turn);
      // The far membrane finishes the downstroke after the leading spar.
      pivot(bones[tip], part.hinge, 0.21 * sin(beat - 0.9), 0, -side * 0.32 * cos(beat - 0.45));
      break;
    }
    case 3:
    case 4:
    case 5:
    case 6:
      if (a.air) {
        const rear = tag < 5;
        pitch =
          (rear ? 0.48 : 0.69) * drive +
          0.121 * cos(beat + (rear ? 0.61 : 0)) -
          (rear ? 0.11 : 0.49) * recoil;
        bank = side * (0.11 * sin(beat - 0.7) - 0.087 * drive);
      } else if (faction === 2) {
        // The staff hand holds aim; the free arm counterbalances the step.
        pitch =
          side > 0
            ? 0.077 * run * cos(phase) - a.aim * 0.44 - 0.16 * recoil
            : -(0.41 + 0.19 * a.sprint) * run * cos(phase) + 0.081 * wave;
        yaw = side > 0 ? -0.084 * run * sin(phase) : 0.19 * wave;
        dz = -0.065 * recoil;
      } else {
        pitch = side * ((0.42 + 0.2 * a.sprint) * run * cos(phase) + 0.066 * wave) - 0.38 * a.firing - 0.2 * recoil;
        bank = side * (0.101 + 0.06 * run + 0.083 * recoil);
        dy = run * 0.059 + 0.029 * recoil;
      }
      break;
    case 7:
      yaw = side * (a.time * 13.7 + travel * 2.8) + delay * 16;
      break;
    case 8: {
      // Wheel speed follows traveled distance, including at partial throttle.
      const steerAxle = delay > 0 ? 0.36 : delay < -0.24 ? -0.13 : 0;
      const radius = Math.max(origin.y, 0.04 * span);
      pivot(m, origin, (travel * span) / radius, steerAxle * steer, 0);
      return;
    }
    case 9: {
      const pulse = breath + 6 * delay + (origin.x * 5) / span;
      const angle = kind === 0 ? -0.21 : 0.29;
      pitch = drive * angle + 0.154 * cos(pulse) + 0.13 * work;
      bank = -0.21 * sin(pulse) + 0.16 * steer;
      yaw = side * 0.137 * cos(pulse * 0.83);
      pivot(bones[tip], part.hinge, 0.25 * cos(pulse - 1.17), 0.067 * steer, 0.26 * sin(pulse - 1.17));
      break;
    }
    case 10:
      if (faction === 1) {
        scale = 1 + (0.071 + 0.048 * work) * sin(breath + delay * 10) + 0.081 * recoil;
      } else {
        scale = 1 + 0.072 * wave + recoil * 0.113;
        if (kind === 11 || kind === 12 || kind === 8) {
          bank = (kind === 11 ? 0.544 : 0.118) * sin(breath * 0.73);
          yaw = 0.15 * cos(breath * 0.63) + 0.21 * steer;
        }
      }
      break;
    case 11:
      dy = 0.041 * wave;
      yaw = 0.094 * sin(breath) + steer * 0.24;
      break;
    case 12:
      if (faction === 2 && kind === 0) {
        // Weft's separated tool pivots toward its work while the counterweight floats.
        pitch = 0.24 * work + 0.072 * wave;
        dz = 0.073 * work;
        dy = -0.037 * wave;
      } else if (faction === 2 && kind === 4) {
        pitch = -0.35 * drive + 0.069 * wave - 0.18 * recoil;
        yaw = -0.18 * steer;
        dz = -0.061 * recoil;
      } else {
        pitch = -0.046 * recoil - 0.34 * a.aim;
        if (faction === 0) {
          const scan = (1 - drive) * (1 - a.firing);
          yaw = (kind === 5 ? 0.091 : 0.061) * wave * scan;
          pitch += 0.037 * scan * cos(breath * 0.74);
        }
        dz = -(kind === 4 ? 0.071 : 0.042) * recoil;
      }
      break;
    case 'spine': {
      const tail = part.segment / 4;
      const stroke = beat - tail * 3.8;
      const fluke = kind === 9;
      const sweep = tail * (0.071 + 0.115 * drive);
      pitch = (fluke ? 1 : 0.34) * sweep * cos(stroke);
      yaw = sweep * sin(stroke) * (fluke ? 0.37 : 1) - 0.32 * steer * tail;
      dx = -0.071 * tail * tail * steer + 0.049 * tail * sin(stroke + 0.86);
      dy = tail * (fluke ? 0.071 : 0.029) * cos(stroke + 0.86);
      break;
    }
    case 'elevon':
      pitch = 0.24 * side * steer + 0.107 * load - 0.046 * drive;
      bank = side * (0.085 * drive - 0.037 * load);
      break;
    case 'vane': {
      const gate = kind === 12;
      const fan = kind === 13;
      const power = fan ? 0.088 : gate ? 0.062 : 0.038;
      dx = side * power * (0.52 + 0.45 * wave - 0.38 * drive + recoil);
      yaw = side * (0.094 * sin(breath) + 0.184 * drive);
      bank = (gate ? 0.127 : 0.19) * side * cos(breath + 0.57) - 0.16 * steer;
      dy = side * 0.037 * wave;
      break;
    }
  }
  pivot(m, origin, pitch, yaw, bank, dx * span, dy * span, dz * span, scale);
  if (part.parent) {
    // Appendages ride the same two moving spine sections as their roots.
    const [i, j, t] = part.parent;
    const e = station.copy(bones[i]).elements;
    for (let n = 0; n < 16; n++) e[n] += (bones[j].elements[n] - e[n]) * t;
    m.premultiply(station);
  } else m.premultiply(bones[0]);
  if (tip) bones[tip].premultiply(m);
}

// The work/weapon sockets were chosen from actual vertices at load time.
// Bind each once, then evaluate the same two matrices as the skin shader.
function socket(geo, v) {
  const { position, joint } = geo.attributes;
  for (let i = 0; i < position.count; i++) {
    if (position.getX(i) !== v.x || position.getY(i) !== v.y || position.getZ(i) !== v.z) continue;
    return { first: joint.getX(i), second: joint.getY(i), mix: joint.getZ(i) };
  }
  throw Error('No rig vertex for attachment');
}

export function animator(unit, near, far) {
  const { parts, legs, bones, pads } = skeleton(unit, near, far);
  const atlas = palette(bones.length, unit.air);
  const attachments = new Map();
  const center = new T.Vector3(0, near.high * 0.44, 0);
  return {
    atlas,
    bones,
    legs,
    parts,
    evaluate(a, hull, support, samples, id, heading, x, z, hover) {
      a.kind = unit.kind;
      a.faction = unit.faction;
      a.air = unit.air;
      a.span = unit.span;
      a.hull = hull;
      a.support = support;
      a.samples = samples;
      a.id = id;
      a.heading = heading;
      a.x = x;
      a.z = z;
      a.hover = hover;
      posture(bones, center, pads, a);
      for (const part of parts) mechanism(part, bones, a);
      for (const leg of legs) footwork(leg, bones, a);
      return atlas.write(bones);
    },
    attach(out, point) {
      let row = attachments.get(point);
      if (!row) {
        row = socket(near.layers[0], point);
        attachments.set(point, row);
      }
      out.copy(point).applyMatrix4(bones[row.first]);
      if (row.mix) out.lerp(temp.copy(point).applyMatrix4(bones[row.second]), row.mix);
      return out;
    },
  };
}
