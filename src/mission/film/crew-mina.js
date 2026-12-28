// Mina is a compact envoy chassis rather than a scaled human in a pressure
// suit: smooth ceramic muscle shells expose the same dark service anatomy as
// the adult cast without reading as a toy astronaut.
import { group, mount, parts, hands, ink, steel, iron, silver, cream, orange, signal } from './workshop.js';
import { watchPerformance } from './motion.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const shellGeo = new T.SphereGeometry(1, 22, 14);
const jointGeo = new T.SphereGeometry(1, 16, 10);
const capsuleGeo = new T.CapsuleGeometry(1, 1, 10, 22);
const shell = (p, c, x, y, z, w, h, d, rot) => p.add(shellGeo, c, x, y, z, rot, w, h, d);
const joint = (p, c, x, y, z, w, h, d, rot) => p.add(jointGeo, c, x, y, z, rot, w, h, d);
const capsule = (p, c, x, y, z, w, h, d, rot) => p.add(capsuleGeo, c, x, y, z, rot, w, h / 3, d);

export function mina(stage) {
  if (stage.enamel) stage = { ...stage, skin: stage.enamel };
  const root = new T.Group();
  const lower = parts(stage);
  for (const side of hands) {
    const x = side * 0.072;
    capsule(lower, ink, x, 0.19, 0, 0.041, 0.3, 0.044);
    capsule(lower, cream, x, 0.202, 0.027, 0.029, 0.22, 0.019);
    joint(lower, iron, x, 0.352, 0.002, 0.052, 0.043, 0.05);
    lower.rim(silver, x, 0.352, 0.039, 0.034, 0.003, [PI / 2, 0, 0], PI * 1.6, 14);
    shell(lower, cream, x, 0.046, 0.04, 0.062, 0.036, 0.103);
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
  const torso = parts(stage);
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
  shell(torso, cream, 0, 0.161, 0.059, 0.105, 0.113, 0.027);
  joint(torso, silver, 0, 0.184, 0.088, 0.063, 0.052, 0.009);
  torso.rim(orange, 0, 0.139, 0.094, 0.044, 0.003, [PI / 2, 0, 0], PI * 1.18, 15);
  for (const side of hands) {
    joint(torso, iron, side * 0.139, 0.209, 0.002, 0.053, 0.062, 0.051);
    capsule(torso, cream, side * 0.183, 0.098, 0.019, 0.025, 0.166, 0.022, [0, 0, side * 0.1]);
    torso.rod(silver, [side * 0.181, 0.034, 0.047], [side * 0.185, 0.174, 0.05], 0.004, 0.0025, 8);
    torso.hose(
      ink,
      [
        [side * 0.136, 0.197, -0.025],
        [side * 0.188, 0.111, -0.048],
        [side * 0.174, 0.025, -0.03],
      ],
      0.004,
      10,
    );
  }
  torso.build(torsoRoot);

  const mantle = group(torsoRoot, 0, 0.166, -0.05);
  const rear = parts(stage);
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
  const mask = parts(stage);
  joint(mask, ink, 0, 0.105, 0.008, 0.105, 0.128, 0.086);
  shell(mask, cream, 0, 0.126, -0.004, 0.111, 0.142, 0.091);
  joint(mask, ink, 0, 0.109, 0.083, 0.072, 0.061, 0.014);
  for (const side of hands) {
    joint(mask, iron, side * 0.07, 0.115, 0.09, 0.034, 0.042, 0.018);
    mask.rim(orange, side * 0.054, 0.116, 0.107, 0.018, 0.0025, [PI / 2, 0, side * 0.32], PI * 1.2, 13);
    mask.rod(silver, [side * 0.101, 0.06, 0.023], [side * 0.112, 0.174, 0.014], 0.003, 0.002, 8);
  }
  mask.rim(signal, 0, 0.092, 0.102, 0.027, 0.0028, [PI / 2, 0, 0], PI * 0.92, 15);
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
    mantle.rotation.set(0.015 * cos(t * 1.33), 0.018 * sin(t * 1.04) + motion.transfer * 0.008, 0);
  };
  return root;
}
