// The two optical barrels steer inside the sockets. A separate carrier rolls
// each pair of shutters, so a knit brow can close without scissoring the lids.
import { group, parts, hands, ink, steel, iron, silver, brass, smooth } from './workshop.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const shutter = new T.SphereGeometry(0.025, 40, 12, 0, 2 * PI, 0, PI / 2);

function optic(head, surface, s) {
  const socket = group(head, s * 0.043, 0.124, 0.078);
  socket.rotation.y = s * 0.22;
  const ring = parts(surface);
  ring.rim(steel, 0, 0, 0.004, 0.03, 0.0026);
  ring.rim(ink, 0, 0, 0.006, 0.027, 0.0031);
  ring.rim(brass, 0, 0, 0.008, 0.026, 0.0007);
  ring.build(socket);
  const bearing = group(socket, 0, 0, 0);
  bearing.name = 'optic-' + s;
  // A dark limbal ring and fine radial facets break up the hot amber glass.
  // Leave a sliver of pale reflector visible in the opposite direction of a glance.
  const lens = parts(surface);
  lens.dome(0x5f7a84, 0, 0, 0, 0.022, 0.022, 0.021);
  lens.rim(ink, 0, 0, 0.014, 0.0168, 0.0021);
  lens.dome(-0xc65a18, 0, 0, 0.016, 0.0166, 0.0166, 0.0057);
  lens.rim(-0xeb8d32, 0, 0, 0.018, 0.0133, 0.0021);
  for (let i = 0; i < 36; i++) {
    const a = i * PI / 18;
    lens.rod(i % 3 ? -0xac4516 : -0xfdb858,
      [0.009 * sin(a), 0.009 * cos(a), 0.0208],
      [0.014 * sin(a), 0.014 * cos(a), 0.0198], 0.00044, 0.00017, 5);
  }
  // The reflections live on the front glass and stay the same size when
  // the pupil contracts in the blast.
  lens.dome(-0xe2f9ff, -0.0043, 0.0041, 0.0227, 0.0029, 0.0026, 0.0006);
  lens.dome(-0x91c7e1, 0.0035, -0.0045, 0.0227, 0.0011, 0.0011, 0.0005);
  lens.build(bearing);
  const iris = parts(surface);
  iris.dome(0x040914, 0, 0, 0.021, 0.0097, 0.0097, 0.0017);
  iris.rim(ink, 0, 0, 0.0212, 0.0093, 0.00062);
  const pupil = iris.build(bearing);
  pupil.name = 'pupil-' + s;
  const hinge = group(socket, 0, 0, 0);
  hinge.name = 'brow-' + s;
  const [lower, upper] = hands.map((side) => {
    const cap = parts(surface);
    cap.add(shutter, side > 0 ? 0x41616a : iron, 0, 0, 0, side < 0 ? [PI, 0, 0] : null);
    cap.rim(ink, 0, 0, 0, 0.025, 0.0013, [PI / 2, 0, 0], 2 * PI, 40);
    if (side > 0) {
      cap.rim(steel, 0, 0.0035, 0, 0.025, 0.0024, [PI / 2, 0, 0], PI, 32);
      cap.rim(silver, 0, 0.003, 0, 0.027, 0.0007, [PI / 2, 0, 0], PI, 32);
    }
    const lid = cap.build(hinge);
    lid.name = (side > 0 ? 'upper-' : 'lower-') + s;
    return lid;
  });
  return { s, socket, bearing, hinge, upper, lower, pupil };
}

// The same four vanes as the grille on her helmet. The lower stack hinges
// under the top bar. The corners slide in on rounded vowels.
function speaker(head, surface) {
  const jaw = group(head, 0, 0.072, 0);
  jaw.name = 'Mina / jaw';
  const grille = parts(surface);
  grille.block(ink, 0, 0.056, 0.094, 0.055, 0.032, 0.008, 0.004, [0.19, 0, 0]);
  grille.block(steel, 0, 0.069, 0.1, 0.052, 0.004, 0.005, 0.002);
  grille.build(head);
  const chin = parts(surface);
  for (let i = 0; i < 3; i++) {
    chin.block(i === 2 ? steel : iron, 0, 0.046 + i * 0.009, 0.097 + i * 0.002,
      0.033 + i * 0.007, 0.005, 0.007, 0.002);
  }
  chin.build(jaw, 0, -0.072);
  const corners = hands.map((side) => {
    const vane = parts(surface);
    vane.block(iron, 0, 0, 0, 0.014, 0.02, 0.005, 0.0024);
    const corner = vane.build(head, side * 0.028, 0.061, 0.099);
    corner.name = 'vane-' + side;
    return corner;
  });
  return (open = 0, stress = 0, round = 0) => {
    jaw.rotation.x = open * (0.139 + 0.042 * stress);
    corners.forEach((corner, i) => {
      corner.position.x = hands[i] * (0.028 - 0.012 * round + 0.002 * stress);
      corner.rotation.set(0.17, hands[i] * 0.21, hands[i] * (0.18 - 0.27 * round));
    });
  };
}

export function minaFace(head, surface) {
  const eyes = hands.map((side) => optic(head, surface, side));
  const speak = speaker(head, surface);
  const sight = new T.Vector3();
  const target = new T.Quaternion();
  const forward = new T.Vector3(0, 0, 1);
  function watch(t, cue, eye, neck) {
    const move = (a, b) => smooth(a, b, t);
    const beat = (a, b, c, d) => move(a, b) - move(c, d);
    let yaw = 0, pitch = 0, concern = 0.08, lift = 0, pupilSize = 0.93, part = 0, peek = 0;
    if (cue === 'b-eye') {
      // Seek the guardian, catch the incoming flash, then risk one eye.
      // Her head is still coming out of the crouch when she recognises Sen.
      const seek = beat(4.21, 4.32, 4.77, 4.9);
      const alarm = beat(4.78, 4.91, 5.1, 5.2);
      peek = beat(5.48, 5.86, 6.23, 6.57);
      const find = beat(6.21, 6.5, 6.77, 7.05);
      const hold = beat(6.45, 6.81, 7.4, 7.57);
      const drop = move(7.41, 7.52);
      yaw = -0.24 * seek + 0.29 * alarm + 0.34 * peek + 0.29 * find - 0.22 * drop;
      pitch = -0.31 * seek - 0.14 * alarm - 0.24 * peek + 0.17 * drop;
      concern = 0.19 + 0.24 * seek - 0.39 * peek + 0.23 * hold + 0.11 * drop;
      lift = 0.28 * seek + 0.52 * alarm - 0.09 * peek + 0.15 * find - 0.23 * drop
        + 0.15 * beat(6.57, 6.85, 6.96, 7.26) - 0.17 * beat(7.04, 7.33, 7.47, 7.63);
      pupilSize = 0.93 + 0.16 * seek - 0.34 * beat(4.89, 5.26, 5.62, 6.45) + 0.27 * hold;
      // On the return to the dock, Mina hears Vale and meets the lens.
      const answer = move(8.17, 8.52);
      lift += .47 * answer;
      concern += .26 * answer;
      pupilSize += .16 * answer;
      part = 0.48 * alarm + 0.41 * hold + .35 * answer;
    } else if (cue === 'b-truth') {
      const up = beat(0.34, 0.52, 1.17, 1.35);
      const fear = beat(1.11, 1.29, 1.45, 1.61);
      peek = beat(2.42, 2.79, 3.04, 3.57);
      yaw = -0.23 * up + 0.39 * fear - 0.21 * peek;
      pitch = -0.34 * up - 0.22 * peek;
      lift = 0.33 * up + 0.47 * fear;
      concern = 0.32 * up + 0.38 * peek;
      pupilSize = 1.06 - 0.46 * beat(1.32, 1.65, 2.37, 3.07);
      part = 0.54 * fear;
    } else if (cue === 'r18-mina' || cue === 'r18-order') {
      const touch = beat(1.04, 1.32, 3.22, 3.46);
      yaw = -0.26 * touch + 0.23 * move(5.59, 5.87);
      pitch = 0.22 * touch - 0.14 * move(3.1, 3.3);
      concern = 0.12 + 0.24 * touch;
      lift = 0.19 * move(3.26, 3.9);
    } else if (cue === 'h24i' || cue === 'e24a') {
      const listen = beat(0.38, 0.52, 2.48, 2.71);
      yaw = -0.24 * listen;
      pitch = -0.16 * listen;
      concern = 0.05 + 0.23 * listen;
      lift = 0.23 * listen - 0.19 * move(2.47, 3.19);
      pupilSize = 1 + 0.14 * listen;
    }
    speak(part);
    for (const { s, socket, bearing, hinge, upper, lower, pupil } of eyes) {
      const dx = yaw + 0.76 * (eye.yaw - neck.yaw);
      const dy = pitch + 0.61 * (eye.pitch - neck.pitch);
      bearing.rotation.set(dy, dx - socket.rotation.y - 0.029 * s, 0, 'YXZ');
      const open = (1 - eye.blink) * (1 - eye.squint + s * peek * 0.28);
      hinge.rotation.z = -s * concern + 0.04;
      upper.rotation.x = -(0.71 + lift + 0.07 * s - 0.3 * dy) * open;
      // The lower plate levels out on opening. Both lips meet along
      // the same diagonal at the end of a blink.
      lower.rotation.set((0.78 + 0.23 * lift + 0.22 * dy) * open, 0,
        -0.78 * hinge.rotation.z * open, 'ZXY');
      pupil.scale.set(pupilSize, pupilSize, 1);
    }
  }
  function fixate(point, weight) {
    if (!weight) return;
    for (const { socket, bearing } of eyes) {
      // Each socket has a distinct origin. Converge on the actual moving
      // lens, compensating for the body's turn and the roll of the deck.
      socket.worldToLocal(sight.copy(point)).normalize();
      target.setFromUnitVectors(forward, sight);
      bearing.quaternion.slerp(target, weight);
    }
  }
  return { watch, fixate, speak };
}
