// Mina is a compact envoy chassis rather than a scaled human in a pressure
// suit: smooth ceramic muscle shells expose the same dark service anatomy as
// the adult cast without reading as a toy astronaut.
import { group, mount, parts, hands, ink, steel, iron, silver, brass, orange, smooth } from './workshop.js';
import { watchPerformance } from './motion.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const eggshell = 0x4e6d72, slate = 0x354f55, amber = -0xcb6720;
const shellGeo = new T.SphereGeometry(1, 22, 14);
const jointGeo = new T.SphereGeometry(1, 16, 10);
const capsuleGeo = new T.CapsuleGeometry(1, 1, 10, 22);
const shell = (p, c, x, y, z, w, h, d, rot) => p.add(shellGeo, c, x, y, z, rot, w, h, d);
const joint = (p, c, x, y, z, w, h, d, rot) => p.add(jointGeo, c, x, y, z, rot, w, h, d);
const capsule = (p, c, x, y, z, w, h, d, rot) => p.add(capsuleGeo, c, x, y, z, rot, w, h / 3, d);

export function mina(stage) {
  // The character is cached across shots. Keep the director's live stage
  // for watch() and bind just the material once.
  const surface = { skin: stage.enamel ?? stage.skin };
  const root = new T.Group();
  const lower = parts(surface);
  for (const side of hands) {
    const x = side * 0.072;
    capsule(lower, ink, x, 0.19, 0, 0.041, 0.3, 0.044);
    capsule(lower, slate, x, 0.202, 0.027, 0.029, 0.22, 0.019);
    joint(lower, iron, x, 0.352, 0.002, 0.052, 0.043, 0.05);
    lower.rim(silver, x, 0.352, 0.039, 0.034, 0.003, [PI / 2, 0, 0], PI * 1.6, 14);
    shell(lower, slate, x, 0.046, 0.04, 0.062, 0.036, 0.103);
    lower.rod(silver, [x * 0.79, 0.095, 0.039], [x * 0.78, 0.296, 0.044], 0.0035, 0.0024, 8);
  }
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
  lower.build(root);

  const torsoRoot = group(root, 0, 0.412, 0);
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
    arms.push({ side, shoulder, elbow });
    capsule(upper, slate, side * 0.18, 0.127, 0.019, 0.025, 0.136, 0.022, [0, 0, side * 0.1]);
    const x = side * 0.186;
    for (let i = 0; i < 4; i++)
      upper.rim(i === 1 ? brass : iron, x, 0.072 + i * 0.007, 0.025, 0.028, 0.003, [PI / 2, 0, 0], PI * 2, 18);
    upper.dome(iron, x, 0.063, 0.025, 0.035, 0.033, 0.032);
    upper.rod(silver, [side * 0.181, 0.072, 0.047], [side * 0.185, 0.174, 0.05], 0.004, 0.0025, 8);
    fore.loft(steel, [[-0.041, 0.021, 0.022, 0.044, x], [0.008, 0.035, 0.036, 0.032, x],
      [0.059, 0.027, 0.027, 0.024, x]], 16);
    fore.dome(iron, x, -0.054, 0.047, 0.025, 0.027, 0.031);
    for (let digit = 0; digit < 4; digit++) {
      const z = 0.026 + digit * 0.014;
      fore.rod(steel, [x, -0.061, z], [x, -0.088, z], 0.007, 0.006);
      fore.rod(iron, [x, -0.088, z], [x - 0.014 * side, -0.101, z], 0.0065, 0.005);
    }
    fore.rod(ink, [x, -0.051, 0.07], [x - 0.018 * side, -0.076, 0.085], 0.009, 0.007);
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
    const bearing = group(head, x, 0.124, 0.081);
    const lens = parts(surface);
    lens.dome(ink, 0, 0, 0, 0.025, 0.025, 0.012);
    lens.rim(brass, 0, 0, 0.009, 0.017, 0.0021);
    lens.rim(amber, 0, 0, 0.011, 0.013, 0.0026);
    lens.rim(orange, 0, 0, 0.012, 0.009, 0.0008);
    lens.dome(ink, 0, 0, 0.012, 0.009, 0.009, 0.002);
    lens.dome(-0x9bad9f, -0.004, 0.004, 0.015, 0.0026, 0.0026, 0.001);
    const iris = lens.build(bearing);
    return { bearing, iris, yaw };
  });
  mask.build(head);
  root.gripPoint = mount(torsoRoot, new T.Object3D(), 0.155, 0.122, -0.07);
  root.watch = (t, cue = stage.shot ?? '') => {
    const motion = watchPerformance(t, cue);
    const bodyScale = motion.active ? 0.71 + motion.body * 0.2 : 1;
    const headScale = motion.active ? 0.87 + motion.head * 0.1 : 1;
    // Preserve the authored eyeline. Only the response timing changes: the
    // optics lead, the compact torso follows, and the mantle catches up.
    torsoRoot.rotation.set(
      -0.043 + 0.029 * cos(t * 0.79) * bodyScale,
      0.13 * sin(t * 0.713) * (motion.active ? 0.66 + motion.body * 0.24 : 1),
      -0.022 * cos(t * 1.11) + motion.accent * 0.22,
    );
    head.rotation.set(
      -0.05 + 0.072 * sin(t * 0.71) * headScale,
      0.15 * cos(t * 0.61) * (motion.active ? 0.9 + motion.head * 0.08 : 1),
      0.026 * sin(t * 0.73) - motion.accent * 0.34,
    );
    // Sen's camera continues the earlier look on the same eight-second clock.
    const impact = cue === 'b-eye' ? smooth(5.08, 5.22, t) - smooth(5.52, 6.31, t) : 0;
    const turn = cue === 'b-eye' ? smooth(6.64, 7.05, t) : 0;
    const blink = smooth(5.1, 5.2, t) - smooth(5.29, 5.5, t);
    const glance = smooth(6.35, 6.5, t) - smooth(6.83, 7.14, t);
    const duck = cue === 'b-truth' ? smooth(1.43, 1.62, t) - smooth(2.11, 2.77, t) : 0;
    // Raise the forearms in sequence. The near hand lingers beside the
    // visor until the child recognises the lens and starts to look up.
    for (const { side, shoulder, elbow } of arms) {
      const delay = side === 1 ? 0 : 0.09;
      const startle = (u) => cue === 'b-truth'
        ? smooth(1.44, 1.86, u) - smooth(2.33, 4.24, u) * 0.72
        : cue === 'b-eye' ? 0.31 + 0.69 * smooth(5.12, 5.46, u) - smooth(5.98 - delay, 7.12, u) : 0;
      const lift = startle(t - delay);
      shoulder.rotation.set(-1.86 * lift, -side * 0.36 * lift, side * 0.06 * lift, 'YXZ');
      elbow.rotation.x = -1.01 * startle(t - 0.097 - delay);
    }
    torsoRoot.rotation.x += 0.11 * duck;
    head.rotation.z += 0.12 * duck - 0.105 * turn;
    head.rotation.x += 0.19 * impact - 0.065 * turn + 0.16 * duck;
    head.rotation.y += 0.43 * turn;
    for (const { bearing, iris, yaw } of optics) {
      bearing.rotation.set(-0.16 + 0.31 * impact, yaw * 0.55 + 0.16 * sin(t * 1.5) + 0.38 * glance + 0.13 * turn, 0);
      iris.scale.y = 1 - 0.86 * blink;
    }
    mantle.rotation.set(0.015 * cos(t * 1.33), 0.018 * sin(t * 1.04) + motion.transfer * 0.008, 0);
  };
  return root;
}
