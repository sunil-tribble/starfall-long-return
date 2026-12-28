// Ceramic-exoframe cast.  The film close-ups need a believable machine below
// the enamel: every broad white volume is a rounded pressure shell suspended
// above dark muscles, fluid lines and service races.  Keep the rig roots and
// grip contract here; blocking composes these figures directly.
import {
  parts,
  group,
  mount,
  hands,
  ink,
  steel,
  iron,
  silver,
  cream,
  indigo,
  red,
  teal,
  white,
  cyan,
  signal,
} from './workshop.js';
import { helmet } from './mask.js';
import { finishCeramicCrew } from './crew-ceramic-detail.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
// Heads justify the workshop's full-resolution dome. Bodies carry dozens of
// exposed service forms, so they use smooth shared shell/joint tessellation.
const shellGeo = new T.SphereGeometry(1, 22, 14);
const jointGeo = new T.SphereGeometry(1, 16, 10);
const capsuleGeo = new T.CapsuleGeometry(1, 1, 12, 28);
const shell = (p, c, x, y, z, w, h, d, rot) => p.add(shellGeo, c, x, y, z, rot, w, h, d);
const joint = (p, c, x, y, z, w, h, d, rot) => p.add(jointGeo, c, x, y, z, rot, w, h, d);
const capsule = (p, c, x, y, z, w, h, d, rot) => p.add(capsuleGeo, c, x, y, z, rot, w, h / 3, d);
const chestPanel = (() => {
  const s = new T.Shape();
  s.moveTo(-0.126, -0.172);
  s.quadraticCurveTo(-0.16, -0.115, -0.146, -0.037);
  s.quadraticCurveTo(-0.138, 0.104, -0.071, 0.178);
  s.quadraticCurveTo(0, 0.208, 0.071, 0.178);
  s.quadraticCurveTo(0.138, 0.104, 0.146, -0.037);
  s.quadraticCurveTo(0.16, -0.115, 0.126, -0.172);
  s.quadraticCurveTo(0, -0.202, -0.126, -0.172);
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.036,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.012,
    bevelThickness: 0.012,
    curveSegments: 18,
  });
  g.translate(0, 0, -0.018);
  return g;
})();
const shoulderPanel = (() => {
  const s = new T.Shape();
  s.moveTo(-0.152, -0.052);
  s.quadraticCurveTo(-0.173, -0.007, -0.142, 0.043);
  s.quadraticCurveTo(-0.1, 0.102, -0.025, 0.113);
  s.quadraticCurveTo(0.085, 0.117, 0.151, 0.066);
  s.quadraticCurveTo(0.169, 0.008, 0.137, -0.05);
  s.quadraticCurveTo(0.035, -0.075, -0.152, -0.052);
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.04,
    bevelEnabled: true,
    bevelSegments: 4,
    bevelSize: 0.011,
    bevelThickness: 0.011,
    curveSegments: 18,
  });
  g.translate(0, 0, -0.02);
  return g;
})();

const uniforms = {
  vale: [indigo, 0x1b3953, cyan, 'S. VALE'],
  voss: [red, 0x462530, signal, 'N. VOSS'],
  dock: [teal, 0x235159, white, 'WING 04'],
};

function cable(p, c, a, b, bow = 0.028, r = 0.005) {
  const mid = [
    (a[0] + b[0]) * 0.5 + bow,
    (a[1] + b[1]) * 0.5 + Math.abs(bow) * 0.31,
    (a[2] + b[2]) * 0.5 + bow * 0.18,
  ];
  p.hose(c, [a, mid, b], r, 13);
}

// Five segmented digits are deliberately separate pivots, but each digit is
// still one draw.  The fine shell/tendon balance keeps a close hand humanly
// expressive without returning to a soft glove silhouette.
export function gauntlet(stage, accent = cyan) {
  const root = new T.Group();
  const palm = parts(stage);
  joint(palm, ink, 0, 0.017, 0.004, 0.064, 0.092, 0.053);
  palm.loft(
    steel,
    [
      [-0.067, 0.046, 0.038],
      [-0.028, 0.064, 0.052, -0.003],
      [0.055, 0.07, 0.047, 0.004],
      [0.099, 0.052, 0.034, 0.006],
    ],
    16,
  );
  shell(palm, cream, 0, 0.026, 0.031, 0.059, 0.081, 0.028);
  joint(palm, silver, 0, 0.087, 0.041, 0.048, 0.033, 0.011);
  palm.tube(iron, 0, -0.067, -0.002, 0.053, 0.034, 0.057, null, 18);
  palm.rim(silver, 0, -0.084, -0.002, 0.052, 0.006, [PI / 2, 0, 0], PI * 1.68, 22);
  palm.rim(accent, 0, -0.086, 0.025, 0.036, 0.004, [PI / 2, 0, 0], PI * 0.86, 18);
  // Tiny collar clamps break the shell edge only where a real service seam
  // would be visible, avoiding the old stacked-panel toy read.
  palm.block(iron, -0.047, -0.037, 0.029, 0.014, 0.022, 0.012, 0.005, [0, 0, -0.33]);
  palm.block(iron, 0.047, -0.037, 0.029, 0.014, 0.022, 0.012, 0.005, [0, 0, 0.33]);
  palm.build(root);

  const joints = [];
  const digit = (x, y, length, spread, thumb = false) => {
    const node = group(root, x, y, 0.025);
    const p = parts(stage);
    const narrow = thumb ? 0.017 : 0.014;
    joint(p, iron, 0, 0.012, -0.002, narrow * 1.42, 0.018, narrow * 1.35);
    p.tube(steel, 0, 0.029, 0, narrow, 0.03, narrow * 0.92, null, 14);
    p.loft(
      cream,
      [
        [0.027, narrow * 1.18, narrow, 0],
        [length * 0.42, narrow * 1.03, narrow * 0.84, 0.004],
        [length * 0.73, narrow * 0.82, narrow * 0.67, 0.011],
        [length, narrow * 0.44, narrow * 0.4, 0.018],
      ],
      12,
    );
    p.tube(
      silver,
      0.002,
      length * 0.62,
      narrow * 0.77,
      narrow * 0.48,
      length * 0.19,
      narrow * 0.27,
      null,
      10,
    );
    p.rim(iron, 0, length * 0.43, 0, narrow * 1.07, 0.0035, [PI / 2, 0, 0], PI * 1.72, 14);
    p.rim(accent, 0, length * 0.76, narrow * 0.68, narrow * 0.43, 0.0025, [PI / 2, 0, 0], PI * 0.68, 12);
    cable(
      p,
      ink,
      [-narrow * 0.42, 0.028, -narrow * 0.8],
      [-narrow * 0.24, length * 0.86, -narrow * 0.6],
      spread * 0.05,
      0.0026,
    );
    p.build(node);
    node.rotation.z = spread;
    joints.push({ node, thumb });
  };
  digit(-0.041, 0.087, 0.098, -0.13);
  digit(-0.014, 0.1, 0.116, -0.05);
  digit(0.015, 0.098, 0.109, 0.04);
  digit(0.041, 0.087, 0.089, 0.11);
  digit(-0.071, 0.018, 0.077, -0.82, true);
  root.grip = (bend, touch = 0) => {
    joints.forEach(({ node, thumb }, i) => {
      const curl = thumb ? -0.55 - 0.74 * bend : -0.12 - 1.06 * bend + touch;
      node.rotation.x = curl;
      node.rotation.z = (thumb ? -0.84 : [-0.13, -0.05, 0.04, 0.11][i]) + (thumb ? 0.15 : 0.035) * bend;
    });
  };
  root.grip(0.62);
  return root;
}

function arm(stage, torso, side, accent, shellAccent, light) {
  // This exact root location is an authored blocking/test contract.  The
  // ceramic shoulder and upper arm live in the same batch under it, while the
  // elbow, forearm and hand retain independent physical pivots.
  const shoulder = group(torso, 0.238 * side, 0.479, 0.008);
  const forearm = group(shoulder, 0, -0.313, 0);
  const upper = parts(stage);
  // Socket core, service race and a thin beveled shroud replace the inflated
  // shoulder capsule that read as a toy in the mission-twelve close-up.
  upper.tube(iron, 0, 0.003, 0.004, 0.077, 0.12, 0.061, null, 22);
  upper.rim(ink, 0, 0.042, 0.004, 0.082, 0.008, [PI / 2, 0, 0], PI * 1.75, 24);
  upper.add(shoulderPanel, cream, 0, 0.057, 0.057, null, 0.73, 0.72, 0.92);
  // Louvered induction vent and two locking pins sit proud of the bevel.
  // A paired feed curves back into the socket behind the shroud.
  upper.add(shoulderPanel, ink, 0, 0.057, 0.086, null, 0.607, 0.45, 0.18);
  const alongZ = [PI / 2, 0, 0];
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.014,
      top = 0.102 - 0.036 * (x / 0.07) ** 2;
    upper.rod(iron, [x - 0.008, 0.035, 0.092], [x + 0.006, top, 0.092], 0.0058, 0.005, 10);
    upper.rod(steel, [x - 0.009, 0.036, 0.096], [x + 0.005, top, 0.096], 0.0016, 0.0014, 8);
  }
  upper.block(iron, 0, 0.051, 0.099, 0.119, 0.024, 0.008, 0.003);
  upper.block(ink, 0, 0.051, 0.104, 0.1, 0.012, 0.004, 0.002);
  for (let i = -2; i <= 2; i++) upper.block(light, i * 0.017, 0.051, 0.106, 0.012, 0.004, 0.002);
  for (const sign of hands) {
    upper.tube(iron, sign * 0.084, 0.052, 0.091, 0.015, 0.012, 0.014, alongZ, 28);
    upper.tube(silver, sign * 0.084, 0.052, 0.098, 0.009, 0.005, 0.008, alongZ, 6);
    upper.tube(ink, sign * 0.084, 0.052, 0.101, 0.004, 0.002, 0.004, alongZ, 12);
    upper.hose(
      steel,
      [
        [sign * 0.045, -0.036, -0.022],
        [sign * 0.081, 0.056, -0.061],
        [sign * 0.064, 0.103, -0.015],
        [sign * 0.045, 0.111, 0.045],
      ],
      0.0063,
      12,
    );
    upper.tube(iron, sign * 0.078, 0.012, 0.052, 0.026, 0.04, 0.027, [0, 0, PI / 2], 28);
    upper.rim(silver, sign * 0.099, 0.012, 0.052, 0.018, 0.002, [0, PI / 2, 0], undefined, 22);
  }
  for (let i = 0; i < 4; i++)
    upper.rod(
      i === 3 ? accent : steel,
      [-0.022, -0.106 - 0.009 * i, 0.086],
      [0.023, -0.091 - 0.009 * i, 0.086],
      0.0022,
      0.002,
      10,
    );
  // A round shoulder cap emerges from a recessed black socket; the upper
  // shell then tapers into a deliberately visible tendon gap at the elbow.
  upper.loft(
    iron,
    [
      [-0.286, 0.052, 0.061],
      [-0.232, 0.071, 0.071, -0.002],
      [-0.107, 0.075, 0.066, 0.001],
      [-0.025, 0.059, 0.052, 0.005],
    ],
    18,
  );
  upper.loft(
    cream,
    [
      [-0.257, 0.045, 0.042, 0.031],
      [-0.166, 0.061, 0.048, 0.039],
      [-0.071, 0.057, 0.039, 0.047],
      [-0.026, 0.041, 0.028, 0.052],
    ],
    16,
  );
  joint(upper, silver, 0.005, -0.155, 0.056, 0.041, 0.113, 0.013);
  joint(upper, ink, 0, -0.289, 0.003, 0.071, 0.045, 0.072);
  upper.rim(steel, 0, -0.288, 0.005, 0.063, 0.007, [PI / 2, 0, 0], PI * 1.82, 24);
  upper.rim(accent, 0.001, -0.289, 0.051, 0.043, 0.0035, [PI / 2, 0, 0], PI * 0.82, 17);
  upper.rod(silver, [-0.053, -0.248, 0.053], [-0.053, -0.071, 0.06], 0.007, 0.005, 11);
  upper.rod(steel, [0.054, -0.244, 0.049], [0.054, -0.058, 0.055], 0.011, 0.007, 12);
  upper.rim(iron, -0.073, 0.01, 0.013, 0.037, 0.004, [PI / 2, 0, PI / 2], PI * 1.46, 15);
  upper.rim(iron, 0.073, 0.01, 0.013, 0.037, 0.004, [PI / 2, 0, PI / 2], PI * 1.46, 15);
  cable(upper, ink, [-0.079, -0.238, -0.028], [-0.083, -0.066, -0.039], -0.022, 0.0044);
  cable(upper, shellAccent, [0.073, -0.234, -0.028], [0.079, -0.057, -0.035], 0.019, 0.0033);
  upper.block(light, 0.051, -0.15, 0.055, 0.006, 0.052, 0.004, 0.002, [0, 0, -0.12]);
  upper.build(shoulder).scale.x = side;

  const sleeve = parts(stage);
  joint(sleeve, ink, 0, 0.01, 0, 0.074, 0.059, 0.073);
  sleeve.loft(
    iron,
    [
      [-0.254, 0.053, 0.057],
      [-0.187, 0.07, 0.071, -0.004],
      [-0.074, 0.067, 0.064, 0.002],
      [-0.004, 0.052, 0.047, 0.005],
    ],
    18,
  );
  sleeve.loft(
    cream,
    [
      [-0.222, 0.045, 0.038, 0.038],
      [-0.122, 0.057, 0.044, 0.047],
      [-0.033, 0.044, 0.031, 0.053],
    ],
    16,
  );
  joint(sleeve, silver, 0, -0.13, 0.056, 0.038, 0.111, 0.012);
  sleeve.rim(steel, 0, -0.25, 0, 0.052, 0.006, [PI / 2, 0, 0], PI * 1.85, 22);
  sleeve.rim(accent, 0, -0.25, 0.039, 0.034, 0.003, [PI / 2, 0, 0], PI * 0.94, 16);
  sleeve.rod(silver, [-0.055, -0.224, 0.049], [-0.055, -0.056, 0.055], 0.006, 0.004, 10);
  sleeve.rod(iron, [0.052, -0.221, 0.04], [0.052, -0.054, 0.045], 0.009, 0.005, 10);
  cable(sleeve, ink, [-0.074, -0.214, -0.027], [-0.077, -0.051, -0.032], -0.019, 0.004);
  cable(sleeve, shellAccent, [0.071, -0.208, -0.026], [0.074, -0.055, -0.033], 0.016, 0.003);
  sleeve.block(light, 0.048, -0.12, 0.064, 0.005, 0.075, 0.004, 0.001, [0, 0, -0.08]);
  sleeve.build(forearm).scale.x = side;

  const hand = mount(forearm, gauntlet(stage, light), 0, -0.261, 0);
  hand.rotation.z = PI;
  hand.scale.x = side;
  return { shoulder, forearm, hand };
}

function lowerBody(stage, root, accent, shellAccent, light) {
  const lower = group(root);
  const p = parts(stage);
  for (const side of hands) {
    const x = side * 0.112;
    // Internal bore from hip to heel. It is visibly continuous between each
    // shell so the legs read as engineered limbs rather than padded trousers.
    p.loft(
      ink,
      [
        [0.065, 0.068, 0.108, 0.024, x * 1.02],
        [0.18, 0.065, 0.07, 0.006, x],
        [0.406, 0.061, 0.063, 0.005, x * 0.98],
        [0.506, 0.07, 0.071, 0.004, x],
        [0.64, 0.079, 0.08, 0.001, x * 1.03],
        [0.84, 0.087, 0.084, 0, x * 1.04],
      ],
      18,
    );
    shell(p, cream, x * 1.08, 0.105, 0.049, 0.092, 0.06, 0.17);
    joint(p, silver, x * 1.04, 0.13, 0.17, 0.066, 0.031, 0.046);
    p.loft(
      cream,
      [
        [0.175, 0.055, 0.047, 0.039, x * 0.97],
        [0.281, 0.074, 0.054, 0.049, x * 0.98],
        [0.408, 0.066, 0.052, 0.054, x],
        [0.46, 0.044, 0.039, 0.049, x],
      ],
      16,
    );
    joint(p, silver, x * 0.99, 0.321, 0.098, 0.047, 0.121, 0.014);
    joint(p, ink, x, 0.506, 0.001, 0.082, 0.071, 0.081);
    p.rim(steel, x, 0.506, 0.002, 0.072, 0.008, [PI / 2, 0, 0], PI * 1.8, 25);
    p.rim(accent, x, 0.506, 0.057, 0.049, 0.0035, [PI / 2, 0, 0], PI * 0.79, 17);
    p.loft(
      cream,
      [
        [0.57, 0.058, 0.049, 0.034, x * 1.01],
        [0.685, 0.091, 0.067, 0.04, x * 1.04],
        [0.798, 0.096, 0.071, 0.032, x * 1.05],
        [0.86, 0.071, 0.056, 0.019, x * 1.04],
      ],
      18,
    );
    joint(p, silver, x * 1.06, 0.718, 0.104, 0.057, 0.13, 0.014);
    p.rod(silver, [x * 0.72, 0.429, 0.055], [x * 0.7, 0.656, 0.059], 0.007, 0.005, 11);
    p.rod(iron, [x * 1.42, 0.44, 0.037], [x * 1.48, 0.656, 0.041], 0.011, 0.007, 12);
    cable(p, ink, [x * 1.45, 0.456, -0.035], [x * 1.51, 0.718, -0.03], side * 0.017, 0.0045);
    cable(p, shellAccent, [x * 0.72, 0.45, -0.031], [x * 0.67, 0.716, -0.032], -side * 0.018, 0.003);
    p.block(light, x * 1.24, 0.71, 0.103, 0.007, 0.072, 0.004, 0.001, [0, 0, -side * 0.09]);
  }
  p.loft(
    iron,
    [
      [0.805, 0.151, 0.101],
      [0.88, 0.174, 0.111, -0.002],
      [0.944, 0.143, 0.087, -0.008],
    ],
    20,
  );
  // Two narrow iliac fork shells avoid a rounded diaper silhouette while
  // exposing the hip bore and pelvis yaw race in the three-quarter view.
  for (const side of hands) {
    p.loft(
      cream,
      [
        [0.848, 0.043, 0.043, 0.039, side * 0.105],
        [0.9, 0.076, 0.055, 0.047, side * 0.119],
        [0.942, 0.047, 0.033, 0.039, side * 0.108],
      ],
      16,
    );
    p.rim(silver, side * 0.104, 0.89, 0.087, 0.04, 0.004, [PI / 2, 0, side * 0.31], PI * 1.06, 15);
  }
  joint(p, silver, 0, 0.895, 0.097, 0.058, 0.043, 0.021);
  p.rim(steel, 0, 0.87, 0, 0.124, 0.007, [PI / 2, 0, 0], PI * 1.56, 23);
  p.rim(light, 0, 0.878, 0.091, 0.059, 0.003, [PI / 2, 0, 0], PI * 0.74, 15);
  p.build(lower);
  return lower;
}

function torsoBody(stage, trunk, accent, shellAccent, light) {
  const p = parts(stage);
  // A narrow black thoracic cage holds the white surfaces off the wearer. The
  // separated breast shells create the reference’s dense mechanical shadow in
  // a face-on dialogue shot rather than a single astronaut chest plate.
  p.loft(
    ink,
    [
      [-0.012, 0.143, 0.086],
      [0.072, 0.161, 0.095, -0.001],
      [0.176, 0.191, 0.106, 0.002],
      [0.301, 0.206, 0.112, -0.002],
      [0.397, 0.151, 0.083, -0.012],
    ],
    22,
  );
  p.loft(
    iron,
    [
      [0.015, 0.119, 0.05, 0.066],
      [0.114, 0.138, 0.04, 0.079],
      [0.242, 0.159, 0.035, 0.086],
      [0.354, 0.126, 0.026, 0.076],
    ],
    18,
  );
  for (const side of hands) {
    // The broad front shell below floats over an exposed rib bed. Side races
    // and pistons keep the body dense from a three-quarter angle without
    // making the chest look like paired padded anatomy.
    p.rim(steel, side * 0.17, 0.243, 0.015, 0.083, 0.006, [PI / 2, 0, side * 0.34], PI * 1.19, 19);
    p.rod(silver, [side * 0.155, 0.054, 0.065], [side * 0.201, 0.354, 0.068], 0.006, 0.004, 10);
    p.rod(iron, [side * 0.182, 0.09, -0.029], [side * 0.22, 0.325, -0.035], 0.011, 0.007, 12);
    p.rim(iron, side * 0.117, 0.224, 0.054, 0.044, 0.004, [PI / 2, 0, side * 0.5], PI * 1.32, 15);
    cable(p, ink, [side * 0.116, 0.043, -0.056], [side * 0.205, 0.332, -0.05], side * 0.027, 0.0045);
    cable(p, shellAccent, [side * 0.078, 0.059, 0.079], [side * 0.18, 0.345, 0.073], -side * 0.024, 0.003);
  }
  // The ribbed heat sink sits behind a split cuirass. Keep the pressure
  // couplings, individual vanes and actuation gear in the torso draw.
  p.add(chestPanel, iron, 0, 0.228, 0.092);
  p.add(chestPanel, ink, 0, 0.227, 0.123, null, 0.83, 0.84, 0.54);
  const hub = 0.281;
  const front = [PI / 2, 0, 0];
  for (const side of hands) {
    const s = side;
    const inset = (color, scale, depth) =>
      p.loft(
        color,
        [
          [0.127, 0.002, 0.003, depth + 0.018, s * 0.044],
          [0.183, 0.022 * scale, 0.014, depth + 0.017, s * 0.081],
          [0.255, 0.033 * scale, 0.024, depth + 0.014, s * 0.108],
          [0.321, 0.052 * scale, 0.033, depth + 0.01, s * 0.13],
          [0.387, 0.057 * scale, 0.028, depth - 0.008, s * 0.136],
          [0.401, 0.044 * scale, 0.018, depth - 0.018, s * 0.143],
          [0.407, 0.013 * scale, 0.004, depth - 0.04, s * 0.155],
        ],
        24,
      );
    inset(steel, 1.15, 0.125);
    inset(cream, 1, 0.136);
    // Pressure indicator set into the collar. Below it, a jeweled
    // fastening pin catches the same rim light as the helmet hinges.
    p.rod(iron, [s * 0.088, 0.344, 0.176], [s * 0.157, 0.372, 0.16], 0.0074, 0.007, 18);
    p.rod(light, [s * 0.089, 0.344, 0.181], [s * 0.133, 0.362, 0.172], 0.0023, 0.0021, 12);
    for (const [x, y, z] of [
      [0.114, 0.312, 0.177],
      [0.102, 0.216, 0.168],
      [0.158, 0.388, 0.151],
    ]) {
      p.tube(ink, s * x, y, z, 0.007, 0.007, 0.007, front, 18);
      p.tube(silver, s * x, y, z + 0.004, 0.0045, 0.002, 0.004, front, 6);
    }
    for (let j = 0; j < 6; j++) {
      const y = 0.095 + 0.019 * j,
        x = 0.059 + 0.009 * j;
      p.rod(steel, [s * 0.013, y, 0.14], [s * x, y + 0.025, 0.143], 0.005, 0.006, 10);
      p.rod(
        j === 3 ? accent : ink,
        [s * 0.013, y + 0.007, 0.142],
        [s * x, y + 0.032, 0.145],
        0.0032,
        0.004,
        10,
      );
    }
    p.rod(iron, [s * 0.066, 0.054, 0.102], [s * 0.154, 0.194, 0.088], 0.018, 0.013, 18);
    p.rod(silver, [s * 0.078, 0.066, 0.109], [s * 0.166, 0.199, 0.095], 0.009, 0.009, 18);
    for (let i = 0; i < 3; i++)
      p.hose(
        i === 0 ? accent : ink,
        [
          [s * (0.062 + i * 0.012), 0.418, 0.052],
          [s * (0.056 + i * 0.014), 0.385, 0.111],
          [s * (0.049 + i * 0.01), 0.347, 0.147],
          [s * (0.029 + i * 0.009), 0.31, 0.158],
        ],
        0.0047,
        14,
      );
  }
  for (const [r, z, c] of [
    [0.067, 0.145, iron],
    [0.056, 0.153, steel],
    [0.051, 0.16, ink],
    [0.037, 0.167, steel],
    [0.032, 0.174, iron],
  ]) {
    p.tube(c, 0, hub, z, r, 0.012, r * 0.98, front, 36);
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8;
    p.block(i % 4 ? iron : silver, 0.046 * sin(a), hub + 0.046 * cos(a), 0.169, 0.007, 0.012, 0.006, 0.001, [
      0,
      0,
      -a,
    ]);
  }
  p.rim(light, 0, hub, 0.181, 0.027, 0.0017, null, 1.61 * PI);
  p.block(ink, 0, hub, 0.181, 0.021, 0.042, 0.006, 0.002);
  p.block(light, 0, hub, 0.185, 0.0045, 0.031, 0.002);
  p.rod(steel, [0, 0.058, 0.118], [0, 0.211, 0.149], 0.013, 0.018, 12);
  p.tube(steel, 0, 0.024, -0.002, 0.108, 0.041, 0.123, null, 20);
  p.rim(light, 0, 0.04, 0.076, 0.069, 0.0035, [PI / 2, 0, 0], PI * 0.93, 16);
  p.build(trunk);
}

export function suit(stage, role) {
  if (stage.enamel) stage = { ...stage, skin: stage.enamel };
  if (role === 'sen') throw Error('Sen is rendered by the dedicated commander rig');
  const root = new T.Group();
  const [accent, shellAccent, light] = uniforms[role] ?? uniforms.vale;
  const lower = lowerBody(stage, root, accent, shellAccent, light);
  const trunk = group(root, 0, 0.965, 0);
  torsoBody(stage, trunk, accent, shellAccent, light);
  const head = helmet(stage, trunk, role, accent, light);
  const arms = hands.map((side) => arm(stage, trunk, side, accent, shellAccent, light));
  root.arms = arms;
  const phase = { vale: 0, voss: 3.8, dock: 5.2 }[role] ?? 0;
  root.act = (t, turn = 0, nod = 0, reach = 0, lean = 0) => {
    const breath = sin(t * 0.81 + phase);
    const settle = sin(t * 0.43 + phase);
    const pulse = sin(t * (role === 'voss' ? 0.59 : 0.71) + phase * 1.7);
    const brace = Math.min(1, Math.abs(reach) * 0.9 + Math.abs(turn) * 0.24);
    lower.position.y = -0.006 * brace + 0.003 * breath;
    lower.rotation.set(
      0.011 * pulse - 0.014 * brace,
      -0.035 * turn + 0.012 * settle,
      0.014 * sin(t * 0.57 + phase),
    );
    trunk.rotation.set(
      lean + 0.012 * breath - 0.018 * brace,
      turn * 0.15 + 0.018 * settle + 0.013 * pulse,
      0.011 * cos(t * 0.67 + phase) - 0.021 * lean,
    );
    trunk.position.y = 0.965 + 0.0062 * breath + 0.0024 * pulse;
    head.rotation.set(
      nod + 0.031 * sin(t * 0.67 + phase) - 0.014 * brace,
      turn * 0.79 + 0.041 * sin(t * 0.71 + phase) + 0.018 * pulse,
      -0.028 * turn + 0.012 * sin(t * 0.49 + phase),
    );
    arms.forEach(({ shoulder, forearm, hand }, i) => {
      const side = hands[i];
      const r = i === 0 ? reach : 0;
      const gesture = sin(t * (1.17 + i * 0.12) + phase + i * 2.4);
      shoulder.rotation.set(
        -0.17 - 0.51 * r + 0.023 * breath + 0.011 * gesture,
        side * (0.058 + 0.014 * settle + 0.018 * gesture),
        side * (0.118 + 0.088 * r) + 0.014 * pulse,
      );
      forearm.rotation.set(
        -0.22 - 1.65 * r - 0.019 * breath + 0.016 * gesture,
        -side * (0.11 + 0.43 * r),
        0.04 * side,
      );
      hand.rotation.y = -side * (0.98 - 0.46 * r) + 0.029 * gesture;
      hand.rotation.z = PI + side * (0.018 * settle + 0.032 * r);
      hand.grip(0.58 + 0.22 * r + 0.08 * Math.max(0, gesture));
    });
  };
  finishCeramicCrew(stage, root, trunk, role, accent, light, head);
  root.gripPoint = mount(arms[0].hand, new T.Object3D(), 0, 0.089, -0.026);
  root.act(0);
  return root;
}
