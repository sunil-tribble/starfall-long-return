// Mina is a compact envoy chassis rather than a scaled human in a pressure
// suit: smooth ceramic muscle shells expose the same dark service anatomy as
// the adult cast without reading as a toy astronaut.
import { group, mount, parts, hands, ink, steel, iron, silver, brass, orange, smooth } from './workshop.js';
import { watchPerformance } from './motion.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const eggshell = 0x4e6d72, slate = 0x354f55, amber = -0xcb6720;
const shutter = new T.SphereGeometry(0.0232, 28, 10, 0, 2 * PI, 0, PI / 2);
const shellGeo = new T.SphereGeometry(1, 22, 14);
const jointGeo = new T.SphereGeometry(1, 16, 10);
const capsuleGeo = new T.CapsuleGeometry(1, 1, 10, 22);
const shell = (p, c, x, y, z, w, h, d, rot) => p.add(shellGeo, c, x, y, z, rot, w, h, d);
const joint = (p, c, x, y, z, w, h, d, rot) => p.add(jointGeo, c, x, y, z, rot, w, h, d);
const capsule = (p, c, x, y, z, w, h, d, rot) => p.add(capsuleGeo, c, x, y, z, rot, w, h / 3, d);

// Bay Six uses a continuous eight-second clock. The second angle picks up
// the braced hands from the ramp. The other scenes carry their own clocks.
function response(t, cue) {
  const move = (a, b) => smooth(a, b, t);
  const beat = (a, b, c, d) => move(a, b) - move(c, d);
  let yaw = 0, pitch = 0, roll = 0, tuck = 0, guard = 0, clasp = 0, reach = 0;
  let blink = 0, squint = 0;
  if (cue === 'b-truth') {
    const look = beat(0.43, 0.63, 1.32, 1.49);
    // Her hand beats the guardian to the first flash. Recoil past the
    // protective pose, then settle into the palm as it comes down.
    const recoil = beat(1.36, 1.49, 1.53, 1.76);
    const duck = beat(1.36, 1.52, 2.36, 3.55);
    const aftershock = beat(1.82, 1.93, 1.96, 2.15) + beat(2.18, 2.31, 2.39, 2.66);
    const peek = move(2.63, 3.23);
    yaw = -0.12 - 0.53 * look + 0.29 * duck + 0.21 * recoil - 0.31 * peek;
    pitch = -0.04 - 0.39 * look + 0.24 * duck + 0.25 * recoil + 0.12 * aftershock - 0.16 * peek;
    roll = 0.12 * look + 0.09 * aftershock - 0.17 * duck - 0.19 * recoil;
    tuck = 0.07 + 0.78 * duck + 0.21 * recoil + 0.14 * aftershock + 0.18 * peek;
    guard = 0.18 * look + 0.98 * beat(1.32, 1.5, 2.54, 3.64) + 0.25 * peek;
    clasp = 0.23 + 0.65 * move(1.26, 1.46);
    blink = beat(1.36, 1.44, 1.76, 1.98) + beat(2.17, 2.25, 2.32, 2.48);
    squint = 0.47 * duck;
  } else if (cue === 'b-eye') {
    const search = beat(4.22, 4.48, 4.77, 5.11);
    const freeze = beat(4.86, 5.07, 5.1, 5.24);
    const flinch = beat(5.14, 5.34, 5.72, 6.49);
    const peek = beat(5.91, 6.18, 6.52, 6.81);
    const lens = move(6.5, 6.94);
    // Hold the lens before picking up Vale's hand low on screen left.
    // The optics arrive ahead of the head and ease back on target.
    const settle = move(7.41, 7.65);
    const track = settle - 0.12 * move(7.65, 7.83);
    yaw = -0.15 - 0.37 * search + 0.33 * freeze - 0.14 * flinch + 0.31 * peek + 0.56 * lens - 0.57 * track;
    pitch = -0.11 - 0.21 * search - 0.11 * freeze + 0.32 * flinch + 0.1 * peek + 0.13 * lens + 0.29 * track;
    roll = 0.20 * search - 0.16 * flinch + 0.13 * peek - 0.17 * settle;
    tuck = 0.2 + 0.57 * flinch - 0.17 * lens;
    guard = 0.28 + 0.12 * freeze + 0.69 * move(5.09, 5.36) - 0.85 * move(6.13, 6.9);
    clasp = 0.76 + 0.24 * flinch - 0.47 * move(6.57, 7.28);
    blink = beat(5.11, 5.2, 5.41, 5.62) + beat(6.88, 6.96, 6.99, 7.12);
    squint = 0.23 + 0.48 * flinch - 0.22 * lens + 0.13 * settle;
  } else if (cue === 'r18-mina' || cue === 'r18-order') {
    // Her projection reaches back as Sen extends a hand to the projector.
    const answer = beat(1.12, 2.39, 3.25, 4.86);
    yaw = -0.41 * answer + 0.45 * move(5.67, 6.46);
    pitch = 0.2 * answer - 0.28 * move(3.12, 4.27);
    reach = answer;
    clasp = 0.48 * (1 - answer);
  } else if (cue === 'h24i' || cue === 'e24a') {
    const listen = beat(0.47, 0.94, 2.55, 3.2);
    yaw = -0.96 * listen + 0.18 * move(2.82, 3.41);
    pitch = -0.38 * listen + 0.16 * beat(2.09, 2.26, 2.32, 2.5);
    roll = 0.15 * listen;
    reach = 0.51 * listen;
    blink = beat(2.41, 2.49, 2.54, 2.67);
  } else if (cue === 'h24n' || cue === 'h24o' || cue === 'e24d') {
    // Follow the landing craft. Leave the waving arm raised across the cut.
    const approach = cue === 'h24n';
    yaw = approach ? 0.49 - 0.96 * move(0.6, 3.18) : -0.47;
    pitch = -0.32;
    reach = approach ? move(1.65, 2.5) : 1 - move(1.56, 2.64);
    roll = 0.09 * reach;
  }
  return { yaw, pitch, roll, tuck, guard, clasp, reach, blink, squint };
}

export function mina(stage) {
  // The character is cached across shots. Keep the director's live stage
  // for watch() and bind just the material once.
  const surface = { skin: stage.enamel ?? stage.skin };
  const root = new T.Group();
  const pelvis = group(root, 0, 0, 0);
  const lower = parts(surface);
  const soles = parts(surface);
  const legs = hands.map((side) => {
    const x = side * 0.072;
    shell(soles, slate, x, 0.046, 0.04, 0.062, 0.036, 0.103);
    soles.block(ink, x, 0.018, 0.037, 0.099, 0.026, 0.161, 0.012);
    const ankle = group(root, x, 0.05, 0);
    const knee = group(ankle, 0, 0.151, 0);
    ankle.name = 'boot-' + side;
    knee.name = 'knee-' + side;
    const shin = parts(surface);
    capsule(shin, iron, 0, 0.076, 0, 0.041, 0.142, 0.044);
    capsule(shin, slate, 0, 0.075, 0.031, 0.03, 0.129, 0.019);
    shin.rod(silver, [-side * 0.022, 0.04, 0.042],
      [-side * 0.022, 0.128, 0.042], 0.0035, 0.0024, 8);
    shin.build(ankle);
    const thigh = parts(surface);
    capsule(thigh, ink, 0, 0.075, 0, 0.043, 0.148, 0.044);
    joint(thigh, steel, 0, 0, 0, 0.045, 0.043, 0.047);
    thigh.rim(iron, 0, 0, 0.033, 0.029, 0.005);
    thigh.build(knee);
    joint(lower, iron, x, 0.352, 0.002, 0.052, 0.043, 0.05);
    return { ankle, knee };
  });
  soles.build(root);
  lower.loft(
    ink,
    [
      [0.35, 0.115, 0.066],
      [0.399, 0.128, 0.071],
      [0.438, 0.099, 0.056],
    ],
    18,
  );
  lower.rim(orange, 0, 0.405, 0.063, 0.055, 0.003, [PI / 2, 0, 0], PI * 0.88, 14);
  lower.build(pelvis);

  const torsoRoot = group(pelvis, 0, 0.412, 0);
  const torso = parts(surface);
  torso.loft(
    ink,
    [
      [-0.026, 0.115, 0.072],
      [0.068, 0.14, 0.08],
      [0.195, 0.146, 0.083],
      [0.277, 0.102, 0.06],
    ],
    22,
  );
  torso.loft(slate, [[0.08, 0.123, 0.076], [0.116, 0.142, 0.095],
    [0.209, 0.151, 0.097], [0.249, 0.119, 0.079], [0.267, 0.097, 0.072]], 36);
  torso.tube(iron, 0, 0.293, 0, 0.048, 0.097, 0.039, null, 36);
  for (let i = 0; i < 9; i++)
    torso.rim(i === 4 ? brass : steel, 0, 0.256 + i * 0.009, 0, 0.058 - i * 0.002, 0.004, [PI / 2, 0, 0], PI * 2, 32);
  torso.rim(steel, 0, 0.17, 0.091, 0.047, 0.008);
  torso.rim(ink, 0, 0.17, 0.096, 0.039, 0.005);
  torso.rim(amber, 0, 0.17, 0.098, 0.031, 0.0018, null, PI * 1.34);
  const arms = [];
  for (const side of hands) {
    torso.hose(iron, [[side * 0.036, 0.32, 0.01], [side * 0.065, 0.284, 0.032],
      [side * 0.11, 0.228, 0.034], [side * 0.058, 0.172, 0.089]], 0.008);
    torso.hose(steel, [[side * 0.039, 0.32, 0.024], [side * 0.074, 0.28, 0.039],
      [side * 0.103, 0.228, 0.053], [side * 0.058, 0.172, 0.094]], 0.003);
    torso.loft(eggshell, [[0.188, 0.05, 0.049, 0, side * 0.148], [0.205, 0.058, 0.058, 0, side * 0.148],
      [0.251, 0.042, 0.046, 0, side * 0.144], [0.269, 0.005, 0.004, 0, side * 0.142]], 24);
    joint(torso, iron, side * 0.139, 0.209, 0.002, 0.053, 0.062, 0.051);
    const upper = parts(surface), fore = parts(surface);
    const shoulder = group(torsoRoot, side * 0.163, 0.203, 0.013);
    const elbow = group(shoulder, side * 0.023, -0.14, 0.012);
    const wrist = group(elbow, 0, -0.106, 0.022);
    const knuckles = group(wrist, 0, -0.021, 0);
    shoulder.name = 'shoulder-' + side;
    wrist.name = 'wrist-' + side;
    knuckles.name = 'knuckles-' + side;
    arms.push({ side, shoulder, elbow, wrist, knuckles });
    capsule(upper, slate, side * 0.18, 0.127, 0.019, 0.025, 0.136, 0.022, [0, 0, side * 0.1]);
    const x = side * 0.186;
    for (let i = 0; i < 4; i++)
      upper.rim(i === 1 ? brass : iron, x, 0.072 + i * 0.007, 0.025, 0.028, 0.003, [PI / 2, 0, 0], PI * 2, 18);
    upper.dome(iron, x, 0.063, 0.025, 0.035, 0.033, 0.032);
    upper.rod(silver, [side * 0.181, 0.072, 0.047], [side * 0.185, 0.174, 0.05], 0.004, 0.0025, 8);
    fore.loft(steel, [[-0.041, 0.021, 0.022, 0.044, x], [0.008, 0.035, 0.036, 0.032, x],
      [0.059, 0.027, 0.027, 0.024, x]], 16);
    const glove = parts(surface), fingers = parts(surface);
    fore.rim(brass, x, -0.037, 0.045, 0.021, 0.0028, [PI / 2, 0, 0]);
    glove.dome(iron, x, -0.054, 0.047, 0.025, 0.027, 0.031);
    for (let digit = 0; digit < 4; digit++) {
      const z = 0.026 + digit * 0.014;
      fingers.rod(steel, [x, -0.061, z], [x, -0.088, z], 0.007, 0.006);
      fingers.rod(iron, [x, -0.088, z], [x - 0.014 * side, -0.101, z], 0.0065, 0.005);
    }
    glove.rod(ink, [x, -0.051, 0.07], [x - 0.018 * side, -0.076, 0.085], 0.009, 0.007);
    glove.build(wrist, -x, 0.043, -0.047);
    fingers.build(knuckles, -x, 0.064, -0.047);
    upper.hose(
      ink,
      [
        [side * 0.136, 0.197, -0.025],
        [side * 0.188, 0.111, -0.048],
        [side * 0.174, 0.063, -0.03],
      ],
      0.004,
      10,
    );
    upper.build(shoulder, -side * 0.163, -0.203, -0.013);
    fore.build(elbow, -x, -0.063, -0.025);
  }
  torso.build(torsoRoot);

  const mantle = group(torsoRoot, 0, 0.166, -0.05);
  const rear = parts(surface);
  rear.loft(
    iron,
    [
      [-0.095, 0.102, 0.041],
      [-0.01, 0.13, 0.054],
      [0.102, 0.092, 0.037],
    ],
    18,
  );
  for (const side of hands) {
    rear.rod(steel, [side * 0.05, -0.08, 0.014], [side * 0.125, 0.095, 0.021], 0.007, 0.004, 9);
    rear.hose(
      orange,
      [
        [side * 0.07, -0.066, 0.04],
        [side * 0.143, 0.004, 0.052],
        [side * 0.102, 0.105, 0.038],
      ],
      0.0027,
      10,
    );
  }
  rear.build(mantle);

  const head = group(torsoRoot, 0, 0.307, 0);
  head.name = 'Mina / neck';
  root.crown = mount(head, new T.Object3D(), 0, 0.254, -0.015);
  const mask = parts(surface);
  // The rolled edges of the two ceramic pieces overlap a recessed,
  // continuous smoked-glass band. A small chin leaves room to look up.
  mask.loft(ink, [
    [0.018, 0.042, 0.044], [0.057, 0.079, 0.076],
    [0.089, 0.095, 0.086], [0.119, 0.1, 0.089],
    [0.163, 0.101, 0.089], [0.194, 0.084, 0.068],
  ], 48, 0.45);
  mask.loft(eggshell, [
    [0.154, 0.099, 0.089, 0.002], [0.16, 0.108, 0.102, 0.003],
    [0.168, 0.11, 0.103, 0.002], [0.201, 0.106, 0.093, -0.006],
    [0.225, 0.093, 0.08, -0.012], [0.244, 0.069, 0.06, -0.015],
    [0.253, 0.039, 0.035, -0.015], [0.254, 0, 0, -0.015],
  ], 56);
  mask.loft(steel, [[0.157, 0.108, 0.103, 0.003], [0.162, 0.109, 0.104, 0.003]], 56);
  mask.loft(slate, [
    [0.011, 0.034, 0.04, 0.016], [0.024, 0.056, 0.056, 0.021],
    [0.064, 0.087, 0.083, 0.011], [0.081, 0.094, 0.091, 0.005],
    [0.087, 0.093, 0.091, 0.005], [0.093, 0.087, 0.08, 0.004],
  ], 48);
  mask.loft(iron, [[0.079, 0.095, 0.092, 0.005], [0.085, 0.095, 0.092, 0.005]], 48);
  for (let i = 0; i < 4; i++)
    mask.block(ink, 0, 0.041 + i * 0.008, 0.086 + i * 0.003, 0.033 + i * 0.006, 0.004, 0.008, 0.0015, [0.31, 0, 0]);

  mask.loft(iron, [[0.192, 0.108, 0.097, -0.004], [0.195, 0.108, 0.097, -0.004]], 56);
  mask.loft(steel, [[0.195, 0.108, 0.097, -0.004], [0.197, 0.108, 0.097, -0.004]], 56);
  const optics = hands.map((s) => {
    mask.rod(iron, [s * 0.036, 0.03, 0.058], [s * 0.036, 0.03, 0.078], 0.012, 0.009, 20);
    mask.rod(steel, [s * 0.036, 0.03, 0.077], [s * 0.036, 0.03, 0.079], 0.006, 0.005, 12);
    for (let i = 0; i < 5; i++) {
      const yaw = s * (0.58 + 0.163 * i);
      const a = sin(yaw), b = cos(yaw);
      mask.rod(iron, [0.1 * a, 0.178, 0.084 * b], [0.111 * a, 0.178, 0.102 * b], 0.0036, 0.0031, 8);
      mask.rod(steel, [0.11 * a, 0.178, 0.102 * b], [0.112 * a, 0.178, 0.103 * b], 0.0016, 0.0016, 6);
    }
    // The same milled grooves run over the crown into the rear service
    // plate. Seen in reverse, they identify her before she turns.
    for (const line of [0, 1]) {
      const x = s * (0.023 + line * 0.008);
      mask.hose(line ? steel : iron, [
        [x, 0.161, 0.102], [x, 0.199, 0.085], [x, 0.226, 0.063],
        [x, 0.247, 0.029], [x, 0.254, -0.016], [x, 0.246, -0.06],
        [x, 0.214, -0.091], [x, 0.166, -0.099],
      ], line ? 0.0016 : 0.0026, 32);
    }
    const axis = [0, PI / 2, 0];
    for (const [radius, offset, color] of [
      [0.052, 0.086, iron], [0.044, 0.097, slate], [0.037, 0.106, steel],
      [0.031, 0.109, ink], [0.021, 0.113, brass], [0.018, 0.116, iron],
    ]) {
      mask.tube(color, offset * s, 0.122, -0.01, radius, 0.014, radius, [0, 0, PI / 2], 32);
    }
    mask.rim(silver, s * 0.115, 0.122, -0.01, 0.033, 0.0016, axis);
    mask.rim(amber, s * 0.1235, 0.122, -0.01, 0.012, 0.0013, axis, PI * 1.55, 24);
    for (let i = 0; i < 10; i++) {
      const a = i * PI / 5;
      mask.rod(ink, [s * 0.108, 0.122 + 0.04 * sin(a), -0.01 + 0.04 * cos(a)],
        [s * 0.105, 0.122 + 0.04 * sin(a), -0.01 + 0.04 * cos(a)], 0.0021);
    }
    mask.hose(steel, [[s * 0.091, 0.114, -0.03], [s * 0.096, 0.084, 0.023],
      [s * 0.069, 0.047, 0.05], [s * 0.036, 0.03, 0.07]], 0.006);
    mask.hose(ink, [[s * 0.088, 0.104, -0.03], [s * 0.078, 0.048, -0.046],
      [s * 0.041, 0.012, -0.023]], 0.01);
    const x = s * 0.043;
    const yaw = s * 0.38;
    mask.rim(steel, x, 0.124, 0.082, 0.027, 0.003, [0, yaw, 0], 2 * PI, 36);
    mask.rim(ink, x, 0.124, 0.083, 0.022, 0.004, [0, yaw, 0], 2 * PI, 36);
    // The iris steers within a fixed socket. Opposing metal shutters
    // share the bearing axis so a blink never deforms the glass.
    const socket = group(head, x, 0.124, 0.078);
    socket.rotation.y = yaw;
    const bearing = group(socket, 0, 0, 0);
    bearing.name = 'optic-' + s;
    const lens = parts(surface);
    lens.dome(ink, 0, 0, 0.004, 0.021, 0.021, 0.011);
    lens.rim(brass, 0, 0, 0.011, 0.016, 0.0014);
    lens.rim(amber, 0, 0, 0.015, 0.012, 0.0024);
    lens.rim(orange, 0, 0, 0.016, 0.009, 0.0008);
    lens.dome(ink, 0, 0, 0.016, 0.009, 0.009, 0.002);
    lens.dome(-0x9bad9f, -0.004, 0.004, 0.019, 0.0024, 0.0024, 0.001);
    lens.build(bearing);
    const lids = hands.map((side) => {
      const cap = parts(surface);
      cap.add(shutter, iron, 0, 0, 0, side < 0 ? [PI, 0, 0] : null);
      cap.rim(steel, 0, 0, 0, 0.0232, 0.0011, [PI / 2, 0, 0], 2 * PI, 28);
      const lid = cap.build(socket);
      lid.name = (side > 0 ? 'upper-' : 'lower-') + s;
      return lid;
    });
    return { bearing, lids, s };
  });
  mask.build(head);
  root.gripPoint = mount(torsoRoot, new T.Object3D(), 0.155, 0.122, -0.07);
  root.watch = (t, cue = stage.shot ?? '') => {
    const motion = watchPerformance(t, cue);
    const eye = response(t, cue);
    const neck = response(t - 0.078, cue);
    const body = response(t - 0.148, cue);
    // The boots stay on the ramp. Equal shin and thigh links put the hip
    // directly over the ankle while the knees fold under the two impacts.
    const bend = 0.08 + body.tuck * 0.51;
    for (const { ankle, knee } of legs) {
      ankle.rotation.x = bend;
      knee.rotation.x = -2 * bend;
    }
    pelvis.position.y = 0.302 * (cos(bend) - 1);
    const pressure = sin(t * 2.7 - 0.8) * 0.013 * (1 - eye.blink);
    torsoRoot.rotation.set(
      -0.04 + pressure + body.tuck * 0.17,
      body.yaw * 0.3 + motion.breath * 0.018,
      -0.045 * body.tuck - body.roll * 0.22 + motion.accent * 0.23,
    );
    head.position.y = 0.307 - 0.017 * neck.tuck + 0.003 * motion.breath;
    head.rotation.set(
      neck.pitch - 0.085 * body.tuck - pressure * 0.42,
      neck.yaw * 0.74 + (neck.yaw - body.yaw) * 0.33,
      neck.roll + motion.accent * 0.23,
    );
    // Lean into the guardian's palm as Mina looks up. This keeps her
    // crown within the adult's reach through the head turn.
    if (cue === 'b-eye')
      torsoRoot.rotation.x += 0.061 * (smooth(4.2, 4.54, t) - smooth(4.86, 5.19, t));
    // Close the lids over the physical iris. The flash hits the two sides
    // a fraction apart. The near optic peeks out first from under the hand.
    for (const { bearing, lids, s } of optics) {
      const focus = s > 0 ? eye : response(t - 0.032, cue);
      const shut = focus.blink + (1 - focus.blink) * focus.squint;
      bearing.rotation.set(
        0.62 * (eye.pitch - neck.pitch) + 0.26 * eye.pitch,
        -s * 0.21 + 0.65 * (eye.yaw - neck.yaw) + 0.16 * eye.yaw,
        0,
      );
      lids[0].rotation.x = 0.96 * (1 - shut);
      lids[1].rotation.x = -0.86 * (1 - shut);
    }
    for (const { side, shoulder, elbow, wrist, knuckles } of arms) {
      const near = side > 0;
      const delay = near ? 0 : 0.093;
      const arm = response(t - delay, cue);
      const hand = response(t - delay - 0.069, cue);
      // One hand shields the visor while the other curls against the chest.
      // Keep a loose fist after the hand overhead has lifted away.
      const guard = arm.guard * (near ? 1 : 0.62);
      const reach = near ? 0 : arm.reach;
      const wave = cue === 'h24n' || cue === 'h24o' || cue === 'e24d';
      const swing = wave ? 0.36 * sin(8.1 * t) * reach : 0;
      shoulder.position.y = 0.203 + 0.025 * guard + 0.009 * reach;
      shoulder.rotation.set(
        -0.04 - 1.79 * guard - (wave ? 1.88 : 1.23) * reach,
        -side * (0.39 * guard + 0.07 * arm.clasp),
        side * (0.05 + 0.18 * guard - 0.04 * reach),
        'YXZ',
      );
      elbow.rotation.set(
        -0.1 - (near ? 0.92 : 1.36) * hand.guard - (wave ? 0.94 : 0.32) * reach,
        -side * 0.14 * arm.clasp,
        side * 0.07 * arm.guard + swing,
      );
      wrist.rotation.set(-0.13 * arm.guard, side * (0.39 * hand.guard - 0.3 * reach), 0.48 * swing);
      knuckles.rotation.z = -side * (0.14 + 0.95 * hand.clasp);
    }
    mantle.rotation.set(0.12 * body.tuck, -0.12 * body.yaw, -0.08 * body.roll);
  };
  return root;
}
