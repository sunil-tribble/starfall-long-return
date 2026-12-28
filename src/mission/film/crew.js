// Detached gauntlet on Vale’s console in the last mission.
import { group, parts, ink, steel, iron, silver, cream, cyan } from './workshop.js';
export { mina } from './crew-mina.js';

const T = globalThis.THREE;
const { PI } = Math;
const shellGeo = new T.SphereGeometry(1, 22, 14);
const jointGeo = new T.SphereGeometry(1, 16, 10);
const shell = (p, c, x, y, z, w, h, d, rot) => p.add(shellGeo, c, x, y, z, rot, w, h, d);
const joint = (p, c, x, y, z, w, h, d, rot) => p.add(jointGeo, c, x, y, z, rot, w, h, d);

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
