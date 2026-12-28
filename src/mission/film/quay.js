import { cadence } from './beats.js';
import {
  parts,
  group,
  label,
  hands,
  tau,
  seeded,
  ink,
  steel,
  iron,
  silver,
  indigo,
  red,
  gold,
  cyan,
  signal,
} from './workshop.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;

// The drowned garrison's boarding apron. Keep the centre lane clear for the
// camera, but give it a hard military silhouette instead of a wooden pier.
export function jetty(stage) {
  const root = new T.Group(),
    b = parts(stage),
    rng = seeded(893);
  b.block(ink, 0, -0.172, -1.36, 4.98, 0.284, 9.44, 0.079);
  b.block(iron, 0, -0.026, -1.36, 4.88, 0.071, 9.33, 0.027);
  for (let i = 0; i < 18; i++) {
    const z = i * 0.514 - 5.73,
      shade = i % 3 ? steel : silver;
    b.block(shade, 0, 0.012, z, 4.51, 0.031, 0.463, 0.025);
    b.block(ink, 0, 0.031, z, 4.14, 0.018, 0.388, 0.013);
    b.block(cyan, 0, 0.043, z - 0.198, 1.24, 0.009, 0.012, 0.005);
    b.block(i % 5 === 1 ? signal : cyan, (rng() - 0.5) * 3.54, 0.042, z + 0.151, 0.046, 0.01, 0.05, 0.006);
    for (const k of hands) {
      b.block(steel, k * 2.03, 0.043, z, 0.12, 0.027, 0.38, 0.016);
      b.block(k > 0 ? cyan : gold, k * 2.04, 0.059, z, 0.036, 0.011, 0.137, 0.006);
    }
  }
  for (const k of hands) {
    b.block(iron, k * 2.28, -0.182, -1.56, 0.31, 0.235, 9.22, 0.034);
    for (let i = 0; i < 6; i++) {
      const z = i * 1.81 - 5.81;
      b.block(iron, k * 2.39, -0.66, z, 0.306, 1.12, 0.338, 0.047);
      b.tube(steel, k * 2.39, -0.08, z, 0.126, 0.19, 0.096);
      b.tube(k > 0 ? cyan : gold, k * 2.39, 0.035, z, 0.101, 0.039, 0.087);
      b.rod(steel, [k * 2.32, 0.14, z], [k * 2.32, 0.48, z - 0.68], 0.025, 0.016);
      b.rod(steel, [k * 2.32, 0.14, z], [k * 2.32, 0.48, z + 0.68], 0.025, 0.016);
      if (i % 2 === 0) stage.lamp(root, k * 2.18, 0.52, z, k > 0, 1.19);
    }
  }
  b.build(root);
  label(root, 'N9 // GARRISON ACCESS', -1.32, 0.071, -5.89, 1.03, 0.108, '#79dfff', 43);
  return root;
}

export function shore(stage) {
  const root = new T.Group(),
    b = parts(stage),
    rng = seeded(186);
  const arrays = [];
  // Ember Rift is the dry spine of a drowned Ninth Fleet garrison: armoured
  // modules, sensor towers, and IFF beacons—not a civilian waterfront.
  for (let i = 0; i < 39; i++) {
    const row = Math.floor(i / 13),
      x = ((i % 13) - 6) * 4.79 + 0.76 * (rng() - 0.5),
      z = -18.6 - row * 8.1 - 1.8 * rng(),
      y = 0.52 + row * 0.42,
      w = 2.66 + 0.55 * rng(),
      h = 1.61 + rng() * 1.1 + row * 1.37,
      d = 2.7 + 0.33 * rng();
    b.block(ink, x, y - 0.16, z, 4.67, 0.31, 4.85, 0.052);
    b.block(iron, x, y + h * 0.5, z, w, h, d, 0.075);
    b.block(steel, x, y + h + 0.082, z, w + 0.28, 0.16, d + 0.25, 0.039);
    b.block(ink, x, y + h * 0.63, z + d * 0.508, w * 0.72, h * 0.39, 0.028, 0.008);
    for (let j = 0; j < 4; j++) {
      const light = (i + j) % 7 === 0 ? signal : j % 3 ? cyan : gold;
      b.block(light, x - w * 0.25 + j * (w / 6), y + h * 0.63, z + d * 0.526, w * 0.095, h * 0.23, 0.017, 0.004);
    }
    for (const side of hands) {
      b.block(steel, x + side * (w * 0.49 + 0.08), y + h * 0.49, z, 0.092, h * 0.94, d * 0.86, 0.025);
      b.block(side > 0 ? cyan : gold, x + side * (w * 0.5 + 0.094), y + h * 0.7, z + d * 0.26, 0.022, h * 0.31, 0.033);
    }
    b.tube(iron, x, y + h + 0.59, z - d * 0.16, 0.114, 1.05, 0.082);
    b.tube(i % 4 ? cyan : signal, x, y + h + 1.11, z - d * 0.16, 0.082, 0.076, 0.064);
    if (i % 4 === 1) stage.lamp(root, x + 0.64, y + h + 0.4, z + d * 0.53, i % 8 === 1, 1.2);
    if (i % 5 === 2) {
      const array = group(root, x, y + h + 1.49, z - d * 0.1);
      const f = parts(stage);
      f.tube(iron, 0, -0.38, 0, 0.096, 0.81, 0.07);
      f.rim(cyan, 0, 0, 0, 0.37, 0.025, [PI / 2, 0, 0], tau * 0.76, 20);
      f.rim(steel, 0, 0, 0, 0.56, 0.023, [PI / 2, 0, 0], tau * 0.41, 20);
      f.block(iron, 0.21, 0.03, 0, 0.41, 0.036, 0.14, 0.021, [0, 0.19, 0]);
      f.block(gold, -0.17, -0.02, 0.02, 0.28, 0.022, 0.066, 0.009, [0, -0.31, 0]);
      f.build(array);
      arrays.push(array);
    }
  }
  for (let i = 0; i < 20; i++) {
    const x = i * 2.4 - 23,
      z = -13 - 0.55 * rng();
    b.block(iron, x, 0.73, z, 0.28, 1.5, 0.27, 0.047);
    b.tube(steel, x, 1.59, z, 0.099, 0.31, 0.078);
    b.tube(i % 3 ? cyan : signal, x, 1.78, z, 0.091, 0.074, 0.074);
    if (i % 4 === 1) stage.lamp(root, x, 1.79, z + 0.13, i % 2, 1.36);
  }
  b.build(root);
  label(root, 'EMBER RIFT // NINTH FLEET GARRISON', -8.9, 3.86, -19.88, 2.96, 0.24, '#78dfff', 45);
  label(root, 'MERIDIAN // IFF / DEGRADED', 8.6, 4.63, -27.66, 2.24, 0.18, '#ffb866', 43);
  root.tide = (t) => arrays.forEach((m, i) => (m.rotation.y = i * 0.541 + t * (0.42 + i * 0.029)));
  return root;
}

export function rushes(stage) {
  const root = new T.Group(),
    b = parts(stage),
    rng = seeded(915);
  for (let i = 0; i < 132; i++) {
    const k = i % 2 ? 1 : -1,
      x = k * (0.94 + 1.54 * rng()),
      z = -2.7 + 2.7 * rng();
    const h = 0.23 + 0.77 * rng(),
      d = 0.32 * rng() - 0.16;
    b.rod(i % 2 ? 0x69913c : 0x2f672e, [x, -0.18, z], [x + d, h, z - 0.08], 0.012, 0.004, 5);
    if (i % 3 === 1)
      b.rod(0xa86328, [x + d, h, z - 0.08], [x + d * 1.22, h + 0.186, z - 0.1], 0.025, 0.016, 6);
  }
  for (let i = 0; i < 24; i++) {
    const x = (i % 2 ? 1 : -1) * (0.68 + rng()),
      z = 0.17 - rng() * 2.34;
    b.tube(i % 3 ? 0x327c44 : 0x609e62, x, 0.011, z, 0.05 + rng() * 0.129, 0.011, undefined, undefined, 10);
  }
  b.build(root);
  return root;
}

export function crate(stage) {
  const root = new T.Group(),
    b = parts(stage);
  // Sealed Ninth Fleet field case; its identification is an active IFF tile,
  // not a painted civilian shipping label.
  b.block(ink, 0, 0.505, 0, 1.41, 0.974, 0.897, 0.074);
  b.block(iron, 0, 0.505, 0, 1.32, 0.838, 0.81, 0.046);
  for (const side of hands) {
    b.block(steel, 0, 0.505, 0.421 * side, 1.19, 0.69, 0.034, 0.015);
    for (let i = 0; i < 5; i++) {
      b.block(iron, 0, 0.212 + i * 0.142, 0.441 * side, 1.12, 0.05, 0.019, 0.005);
      b.block(i === 3 ? signal : cyan, -0.39 + i * 0.19, 0.214 + i * 0.142, 0.458 * side, 0.084, 0.012, 0.011, 0.003);
    }
    b.block(iron, 0.579 * side, 0.51, 0, 0.126, 0.954, 0.921, 0.032);
    b.block(side > 0 ? cyan : gold, 0.625 * side, 0.51, 0, 0.019, 0.691, 0.027, 0.006);
  }
  b.block(steel, 0, 0.998, 0, 1.15, 0.075, 0.73, 0.021);
  b.block(cyan, 0, 0.885, 0.458, 0.71, 0.092, 0.012, 0.005);
  b.block(ink, 0, 0.885, 0.467, 0.593, 0.06, 0.009, 0.003);
  b.build(root);
  label(root, 'MERIDIAN // IFF 06', 0, 0.892, 0.475, 0.55, 0.09, '#7fe5ff', 43);
  return root;
}

// The MERIDIAN command bridge. Its frames sit behind the actor's visor and
// leave a deep forward aperture for the drowned garrison beyond.
export function bridge(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(ink, 0, -0.14, 0, 12, 0.26, 8, 0.062);
  b.block(ink, 0, 3.38, 0, 12, 0.22, 8, 0.062);
  b.block(iron, 0, 0.06, -2.53, 11.76, 0.12, 0.34, 0.024);
  b.block(iron, 0, 3.16, -2.53, 11.76, 0.15, 0.34, 0.024);
  b.block(cyan, 0, 0.134, -2.315, 10.9, 0.018, 0.025, 0.008);
  b.block(gold, 0, 3.055, -2.315, 9.4, 0.017, 0.024, 0.008);
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.85;
    b.block(iron, x, 0.365, -2.28, 1.73, 0.54, 0.56, 0.057, [-0.052, 0, 0]);
    b.block(steel, x, 0.638, -2.175, 1.72, 0.08, 0.54, 0.021, [-0.052, 0, 0]);
    b.block(iron, x, 2.98, -2.49, 1.73, 0.47, 0.6, 0.052, [0.044, 0, 0]);
    b.block(steel, x, 2.75, -2.355, 1.72, 0.074, 0.54, 0.02, [0.044, 0, 0]);
    b.block(i % 2 ? cyan : gold, x, 2.67, -2.266, 1.14, 0.017, 0.018, 0.007);
    b.block(iron, x + 0.922, 1.695, -2.51, 0.143, 2.34, 0.31, 0.027, [-0.11, 0, 0]);
    b.block(x < 0 ? cyan : gold, x + 0.913, 1.695, -2.314, 0.026, 2.02, 0.021, 0.008, [-0.11, 0, 0]);
    b.block(steel, x - 0.922, 1.695, -2.51, 0.118, 2.34, 0.22, 0.023, [0.11, 0, 0]);
    for (let j = 0; j < 6; j++) {
      b.block(steel, x - 0.59 + j * 0.236, 0.211, -1.948, 0.155, 0.024, 0.029);
      b.block((i + j) % 5 === 0 ? signal : cyan, x - 0.59 + j * 0.236, 0.826, -2.122, 0.092, 0.019, 0.033);
    }
  }
  for (const side of hands) {
    b.block(iron, side * 5.67, 1.64, -2.45, 0.32, 3.06, 0.76, 0.048, [0, 0, -0.085 * side]);
    b.block(side > 0 ? cyan : gold, side * 5.52, 1.63, -2.155, 0.019, 2.27, 0.022, 0.006, [0, 0, -0.085 * side]);
    b.block(steel, side * 5.28, 2.66, -1.85, 0.46, 0.035, 0.71, 0.028, [0, 0.22 * side, 0]);
  }
  // A cutaway ceiling is outside the lens. Exclude its silhouette so
  // it cannot wipe across the table during a close focus pull.
  b.build(root).castShadow = false;
  const id = label(root, 'MERIDIAN // N9 // IFF: AMBIGUOUS', -1.88, 2.13, -2.238, 1.75, 0.14, '#77e7ff', 39);
  id.renderOrder = 2;
  const track = label(root, 'TRACK  04 / 07 / 11  •  RIFT ARRAY', 1.88, 1.91, -2.237, 1.55, 0.12, '#ffc26e', 36);
  track.renderOrder = 2;
  return root;
}

export function worktop(stage) {
  const root = new T.Group(),
    b = parts(stage);
  // Keep the existing prop plane at y=0, but replace the timber desk with a
  // milled graphite command slab and its protected sensor channels.
  b.block(ink, 0, -0.174, 0, 4.98, 0.314, 2.84, 0.081);
  b.block(iron, 0, -0.048, 0, 4.88, 0.078, 2.75, 0.034);
  b.block(steel, 0, -0.012, 0, 4.69, 0.025, 2.55, 0.018);
  b.block(ink, 0, 0.004, 0, 4.35, 0.018, 2.23, 0.013);
  for (const k of hands) {
    b.block(k > 0 ? cyan : gold, 0, 0.018, 1.265 * k, 4.47, 0.011, 0.021, 0.006);
    b.block(iron, 2.29 * k, -0.011, 0, 0.19, 0.051, 2.64, 0.011);
    b.block(steel, 2.15 * k, 0.017, 0, 0.076, 0.016, 2.26, 0.009);
    for (let j = 0; j < 9; j++) {
      const z = j * 0.248 - 0.99;
      b.block(j % 4 === 0 ? gold : cyan, k * 1.914, 0.021, z, 0.35, 0.011, 0.034, 0.007);
      b.block(steel, k * 1.914, 0.006, z + 0.066, 0.43, 0.008, 0.014, 0.005);
    }
  }
  // Leave the central field dark for the staged key props; information lives
  // in recessed edge screens so it reads as a bridge, not office furniture.
  b.block(iron, 0, 0.012, -1.017, 2.76, 0.019, 0.198, 0.018);
  b.block(ink, 0, 0.026, -1.016, 2.48, 0.012, 0.122, 0.008);
  for (let j = -8; j <= 8; j++) {
    const x = j * 0.137;
    b.block(j % 5 === 0 ? signal : cyan, x, 0.034, -1.035, j % 5 === 0 ? 0.036 : 0.023, 0.008, 0.073, 0.004);
  }
  for (const k of hands) {
    b.block(iron, k * 1.36, 0.011, -0.51, 0.89, 0.018, 0.54, 0.019);
    b.block(ink, k * 1.36, 0.025, -0.51, 0.71, 0.01, 0.39, 0.009);
    for (let j = 0; j < 5; j++)
      b.block(j === 3 ? signal : cyan, k * (1.68 - j * 0.15), 0.033, -0.51 + j * 0.067, 0.079, 0.006, 0.024, 0.004);
  }
  b.build(root);
  return root;
}

export function coffee(stage) {
  const root = new T.Group(),
    b = parts(stage);
  // A sealed field tumbler: coffee remains visible through the pressure lid,
  // but the object reads as issued bridge hardware rather than crockery.
  b.loft(iron, [
    [0.006, 0.071, 0.071],
    [0.019, 0.091, 0.091],
    [0.043, 0.096, 0.096],
    [0.112, 0.087, 0.087],
    [0.132, 0.091, 0.091],
  ], 18, 0.72);
  b.tube(ink, 0, 0.122, 0, 0.078, 0.029, 0.076, undefined, 18);
  b.tube(0x25160f, 0, 0.139, 0, 0.069, 0.002, 0.067, undefined, 18);
  b.rim(cyan, 0, 0.126, 0, 0.087, 0.006, [PI / 2, 0, 0], tau * 0.84, 20);
  b.rim(steel, 0, 0.144, 0, 0.079, 0.006, [PI / 2, 0, 0], tau * 0.82, 20);
  b.block(gold, 0, 0.078, 0.094, 0.063, 0.032, 0.011, 0.005);
  b.block(cyan, 0, 0.068, 0.097, 0.047, 0.014, 0.012, 0.003);
  b.rod(steel, [0.076, 0.047, 0], [0.13, 0.096, 0], 0.011, 0.008, 8);
  b.rod(steel, [0.13, 0.096, 0], [0.077, 0.128, 0], 0.011, 0.008, 8);
  b.build(root);
  return root;
}

export function cleat(stage) {
  const root = new T.Group(),
    b = parts(stage);
  // Magnetic mooring lock in place of a rope cleat. It still gives the close
  // shot a readable tether point, but belongs to the garrison's hardware.
  b.block(ink, 0, 0.03, 0, 0.78, 0.06, 0.36, 0.029);
  b.block(iron, 0, 0.071, 0, 0.67, 0.051, 0.282, 0.018);
  for (const k of hands) {
    b.tube(steel, k * 0.18, 0.105, 0, 0.073, 0.123, 0.058, undefined, 12);
    b.rod(iron, [0, 0.154, 0], [k * 0.39, 0.177, 0], 0.068, 0.046, 12);
    b.block(k > 0 ? cyan : gold, k * 0.305, 0.17, 0, 0.051, 0.072, 0.097, 0.015, [0, 0, 0.09 * k]);
    b.block(steel, k * 0.41, 0.116, 0, 0.1, 0.047, 0.19, 0.017);
  }
  const strand = [];
  for (let i = 0; i <= 36; i++) {
    const a = (2 * tau * i) / 36;
    strand.push([0.27 * cos(a), 0.073 + 0.005 * i, 0.105 * sin(2 * a)]);
  }
  b.hose(steel, strand, 0.013, 44);
  b.hose(
    iron,
    [
      [-0.18, 0.074, -0.066],
      [-0.48, 0.061, -0.153],
      [-1.07, 0.023, -0.31],
      [-1.5, 0.032, -0.49],
      [-2.3, 0.05, -1.68],
    ],
    0.021,
  );
  b.hose(
    cyan,
    [
      [-0.21, 0.132, 0.04],
      [-0.51, 0.066, 0.181],
      [-0.35, 0.027, 0.442],
      [-0.611, 0.032, 0.561],
      [-1.7, 0.028, 0.564],
    ],
    0.009,
  );
  b.build(root);
  return root;
}

export function bell(stage) {
  const root = new T.Group(),
    b = parts(stage);
  // The old bell becomes a hard-edged fleet alert core. Its moving inner
  // gimbal gives the same beat without importing any analogue signal prop.
  b.block(ink, 0, -0.36, 0, 1.08, 0.19, 0.72, 0.061);
  b.block(iron, 0, -0.19, 0, 0.84, 0.16, 0.57, 0.047);
  b.block(steel, 0, 0.1, 0, 0.72, 0.45, 0.43, 0.077);
  b.block(ink, 0, 0.14, 0.231, 0.52, 0.27, 0.024, 0.008);
  for (const k of hands) {
    b.block(iron, k * 0.39, 0.3, 0, 0.088, 0.64, 0.21, 0.022, [0, 0, -0.12 * k]);
    b.block(k > 0 ? cyan : signal, k * 0.345, 0.38, 0.13, 0.026, 0.36, 0.018, 0.007, [0, 0, -0.12 * k]);
  }
  b.tube(iron, 0, 0.58, 0, 0.125, 0.51, 0.094, undefined, 14);
  b.tube(gold, 0, 0.87, 0, 0.093, 0.04, 0.078, undefined, 14);
  b.build(root);
  const c = parts(stage);
  const core = group(root, 0, 0.42, 0);
  c.rim(cyan, 0, 0, 0, 0.31, 0.027, [PI / 2, 0, 0], tau * 0.71, 24);
  c.rim(steel, 0, 0, 0, 0.2, 0.024, [PI / 2, 0, 0], tau * 0.58, 24);
  c.dome(signal, 0, 0, 0, 0.091, 0.091, 0.091);
  c.rod(silver, [-0.34, 0, 0], [0.34, 0, 0], 0.018, 0.013, 8);
  c.build(core);
  root.ring = (t) => {
    core.rotation.z = 0.31 * sin(t * cadence.bell - cadence.clapper);
    core.rotation.y = t * 1.7;
  };
  return root;
}

export function pierLights(stage) {
  const root = new T.Group(),
    b = parts(stage);
  for (const k of hands) {
    b.block(iron, k * 0.92, 1.02, 0, 0.19, 2.1, 0.21, 0.038);
    b.tube(steel, k * 0.92, 1.63, 0, 0.061, 0.76, 0.048, undefined, 12);
    b.tube(iron, k * 0.92, 2.1, 0, 0.17, 0.244, 0.127, undefined, 12);
    b.tube(k > 0 ? cyan : signal, k * 0.92, 2.32, 0, 0.136, 0.26, 0.111, undefined, 16);
    b.tube(iron, k * 0.92, 2.51, 0, 0.144, 0.054, 0.134, undefined, 12);
    b.tube(k > 0 ? indigo : red, k * 0.92, 2.57, 0, 0.183, 0.073, 0.096, undefined, 14);
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6;
      b.tube(steel, k * 0.92 + 0.143 * cos(a), 2.32, 0.143 * sin(a), 0.011, 0.292, 0.011, undefined, 6);
    }
    stage.lamp(root, k * 0.92, 2.32, 0.153, k < 0, 1.58);
  }
  b.block(iron, 0, 2.01, 0, 2.02, 0.15, 0.16, 0.024);
  b.block(cyan, 0, 2.102, 0.093, 1.45, 0.012, 0.02, 0.006);
  b.build(root);
  return root;
}

// Focus stays on the witness. The rain is fixed in pane space while lights
// across the water move with the reflected sightline as the camera tracks.
export function rainGlass() {
  const seconds = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { seconds },
    vertexShader: `
      varying vec3 wp;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        wp=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec3 wp;
      uniform float seconds;
      float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
      vec3 drops(vec2 p, float seed){
        vec2 id=floor(p);
        float a=hash(id+seed), b=hash(id.yx+seed*6.);
        vec2 uv=fract(p)-.5;
        uv-=vec2(a-.5,b-.5)*.73;
        uv.y*=.84;
        float d=length(uv);
        float r=.022+.14*a*b;
        float on=1.-smoothstep(.65*r,r+.007,d);
        return vec3(uv/r*on,on);
      }
      void main(){
        vec3 d=normalize(wp-cameraPosition);
        vec2 p=wp.xy-vec2(.033*wp.y,0.);
        vec3 lens=drops(43.*p,7.)+drops(91.*p,13.);
        // Short, staggered runs of water, with a dark wet track above each bead.
        float id=floor(p.x*17.);
        float h=hash(vec2(id,3.)), phase=fract(p.y*.75+seconds*(.13+.22*h)+h*7.);
        float line=fract(p.x*17.)-.5+.22*sin(8.*p.y+id)+.045*sin(37.*p.y);
        float streak=exp(-line*line*460.)*step(.52,h)*(1.-smoothstep(.04,.68,phase));
        lens.xy+=vec2(line*6.,-.24)*streak;
        vec2 q=d.xy+wp.xy*.046+lens.xy*.082;
        float height=q.y+.08;
        vec3 fog=mix(vec3(.009,.028,.056),vec3(.18,.36,.48),exp(-abs(height)*3.4));
        vec3 c=fog;
        for(int k=0;k<3;k++){
          float layer=float(k);
          float x=(q.x-.12*layer+wp.x*layer*.021)*(14.-3.*layer);
          float y=height+.04*layer;
          float cut=.29*hash(vec2(floor(x),layer+2.));
          float silhouette=1.-smoothstep(cut-.02,cut+.02,y);
          c=mix(c,fog*(.48-.18*layer),silhouette*.86);
          vec2 grid=vec2(x*3.,y*37.);
          vec2 cell=floor(grid);
          float n=hash(cell+layer*23.);
          float dist=length((fract(grid)-.5)*vec2(1.,1.08));
          vec3 tint=n>.82?vec3(1.,.32,.073):vec3(.27,.74,1.);
          c+=tint*step(.7,n)*silhouette*(1.-smoothstep(.09,.34,dist))*n*.74;
        }
        float cable=abs(.28+.12*q.x-.28*q.x*q.x-height);
        c*=.47+.53*smoothstep(.001,.011,cable);
        float warning=length((q-vec2(-.26,.097))*vec2(1.,1.07));
        c+=vec3(1.9,.21,.027)*(.6+.4*cos(seconds*4.))*(exp(-22.*warning)+1.-smoothstep(.009,.025,warning));
        c*=1.-.32*streak-.19*lens.z;
        c+=vec3(.32,.64,.86)*pow(max(0.,-lens.y),3.);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const pane = new T.Mesh(new T.PlaneGeometry(24, 7), material);
  pane.play = (t) => { seconds.value = t; };
  return pane;
}
