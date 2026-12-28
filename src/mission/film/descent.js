import {
  parts,
  group,
  mount,
  hands,
  tau,
  seeded,
  smooth,
  ink,
  steel,
  iron,
  silver,
  cream,
  brass,
  orange,
  red,
  cyan,
  gold,
  signal,
} from './workshop.js';
import { foundry, dredger } from './foundry.js';
import { dreadnought } from './fleet-foundry.js';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;

// These assemblies deliberately do not reuse RTS silhouettes. They are
// hero-scale machines with cavities, service runs and moving load paths: a
// tower needs air pipes, a tug needs an actual tow spine, and a glass hull
// needs a believable thing inside it to rescue.
function dryBasin(stage) {
  const root = new T.Group();
  const b = parts(stage);
  b.block(0x7e6957, 0, -0.24, 0, 60, 0.22, 60, 0.08);
  for (let i = 0; i < 13; i++) {
    const x = -25 + i * 4.2;
    b.block(i % 3 ? 0x876c51 : 0x5d5047, x, -0.11, -14 + (i % 4) * 2.6, 3.72, 0.08, 18.7, 0.02, [0, 0.08 * sin(i), 0]);
    b.block(iron, x, -0.045, -3.4 + (i % 3) * 2.8, 0.16, 0.035, 16.4, 0.006);
  }
  b.build(root);
  return root;
}

function airTowers(stage) {
  const root = new T.Group();
  const b = parts(stage);
  const rnd = seeded(191);
  for (let k = 0; k < 3; k++) {
    const x = (k - 1) * 12.5;
    const h = 15 + k * 3.7;
    b.block(iron, x, h * 0.5, 0, 3.25, h, 3.5, 0.13);
    b.block(steel, x, h * 0.56, 0.04, 2.73, h * 0.81, 2.98, 0.08);
    for (const side of hands) {
      b.rod(silver, [x + side * 1.39, 0.1, -1.35], [x + side * 1.39, h - 0.36, -1.35], 0.07);
      b.rod(iron, [x + side * 1.62, 0.12, 1.31], [x + side * 1.62, h + 1.3, 1.31], 0.05);
      b.hose(
        brass,
        [
          [x + side * 1.82, 0.3, 1.52],
          [x + side * 1.93, h * 0.37, 1.58],
          [x + side * 1.62, h * 0.76, 1.39],
          [x + side * 1.17, h + 0.54, 0.94],
        ],
        0.09,
        24,
      );
    }
    for (let row = 0; row < 7; row++) {
      const y = 1.2 + row * ((h - 3.1) / 7);
      b.block(row === 5 ? signal : cream, x, y, -1.53, 1.74, 0.16, 0.08, 0.013);
      for (let j = 0; j < 4; j++) b.block(j === 2 ? cyan : ink, x - 1.02 + j * 0.68, y, -1.595, 0.32, 0.21, 0.04, 0.009);
    }
    b.block(ink, x, h + 0.5, 0, 3.9, 0.34, 3.98, 0.08);
    b.block(cream, x, h + 0.76, 0, 2.78, 0.26, 2.9, 0.05);
    for (let j = 0; j < 4; j++) {
      const a = (tau * j) / 4 + 0.23;
      b.tube(iron, x + 1.13 * cos(a), h + 1.18, 1.13 * sin(a), 0.13, 0.64, 0.08, [0.48 * sin(a), 0, 0.48 * cos(a)], 18);
      b.tube(j === 1 ? signal : gold, x + 1.13 * cos(a), h + 1.52, 1.13 * sin(a), 0.08, 0.07, 0.08, undefined, 18);
    }
    for (let j = 0; j < 15; j++) {
      const y = 0.52 + rnd() * (h - 0.9);
      b.block(j % 5 ? iron : orange, x + (rnd() - 0.5) * 2.75, y, 1.63, 0.21 + rnd() * 0.32, 0.09, 0.08, 0.01);
    }
  }
  b.build(root);
  return root;
}

function towerRoof(stage) {
  const root = new T.Group();
  const b = parts(stage);
  b.block(iron, 0, 0, 0, 8.4, 0.42, 7.4, 0.1);
  b.block(steel, 0, 0.24, -1.3, 7.96, 0.08, 4.4, 0.012);
  for (const side of hands) {
    b.rod(steel, [side * 3.68, 0.29, -3.06], [side * 3.68, 1.47, -3.06], 0.038);
    b.rod(steel, [side * 3.68, 1.47, -3.06], [side * 3.68, 1.47, 2.98], 0.038);
    b.rod(brass, [side * 3.68, 1.07, -3.06], [side * 3.68, 1.07, 2.98], 0.022);
    b.rod(silver, [side * 3.68, 0.29, 2.98], [side * 1.23, 1.47, 2.98], 0.038);
    b.hose(
      side > 0 ? brass : steel,
      [[side * 2.91, 0.33, -2.77], [side * 2.98, 0.72, -1.6], [side * 3.17, 0.58, -0.3], [side * 2.92, 0.36, 1.11]],
      0.043,
      20,
    );
  }
  for (let i = 0; i < 11; i++) {
    const x = -2.82 + i * 0.56;
    b.block(i % 4 === 0 ? gold : ink, x, 0.35, -2.81, 0.3, 0.08, 0.29, 0.012);
    b.block(cream, x, 0.37, 2.66, 0.29, 0.047, 0.18, 0.007);
  }
  b.block(ink, 0, 0.53, -2.72, 2.16, 0.47, 0.5, 0.08);
  b.block(cyan, 0, 0.76, -3.01, 1.52, 0.09, 0.03, 0.008);
  b.build(root);
  return root;
}

function carthisDistrict(stage) {
  const root = new T.Group();
  const b = parts(stage);
  const lamps = [];
  const blocks = [
    [-18, -9, 15, 2.5], [-9.2, -14, 22, 2.9], [0, -11, 18, 3.1], [10.4, -15, 25, 3.5],
    [19, -8, 17, 2.55], [-15.6, 5.5, 13, 2.25], [15.4, 5.1, 14, 2.45],
  ];
  for (let k = 0; k < blocks.length; k++) {
    const [x, z, h, radius] = blocks[k];
    b.loft(
      iron,
      [[0, radius, radius * 0.78, z, x], [h * 0.09, radius * 1.12, radius * 0.95, z, x], [h * 0.71, radius * 0.84, radius * 0.7, z, x], [h * 0.89, radius * 0.96, radius * 0.82, z, x], [h, radius * 0.56, radius * 0.44, z, x]],
      40,
      0.67,
    );
    b.loft(
      steel,
      [[h * 0.28, radius * 0.89, radius * 0.72, z, x], [h * 0.34, radius * 0.98, radius * 0.81, z, x], [h * 0.39, radius * 0.89, radius * 0.72, z, x]],
      40,
      0.43,
    );
    for (const side of hands) {
      b.rod(steel, [x + side * radius * 0.91, 0.1, z + radius * 0.32], [x + side * radius * 0.72, h * 0.94, z + radius * 0.26], 0.07);
      b.block(steel, x + side * radius * 0.86, h * 0.48, z - radius * 0.53, 0.18, h * 0.76, 0.13, 0.035, [0, 0.17 * side, 0]);
      b.block(side > 0 ? cyan : gold, x + side * radius * 0.98, h * 0.49, z - radius * 0.6, 0.032, h * 0.63, 0.026, 0.006, [0, 0.17 * side, 0]);
      b.hose(
        side > 0 ? brass : steel,
        [[x + side * radius * 1.08, 0.42, z - radius * 0.45], [x + side * radius * 1.17, h * 0.31, z - radius * 0.17], [x + side * radius * 0.82, h * 0.56, z + radius * 0.08], [x + side * radius * 0.65, h * 0.9, z + radius * 0.12]],
        0.052,
        24,
      );
    }
    for (let row = 0; row < 6; row++) {
      const y = h * (0.16 + row * 0.12);
      for (let j = 0; j < 4; j++) {
        const a = (tau * j) / 4 + 0.23;
        b.block(j === 1 && row % 3 === 0 ? cyan : ink, x + radius * 0.83 * cos(a), y, z + radius * 0.66 * sin(a), 0.47, 0.16, 0.05, 0.018, [0, -a, 0]);
        if (row % 2 === 0) b.block(cream, x + radius * 0.9 * cos(a), y + 0.12, z + radius * 0.71 * sin(a), 0.18, 0.04, 0.025, 0.005, [0, -a, 0]);
      }
    }
    b.rim(brass, x, h * 0.92, z, radius * 0.64, 0.035, [PI / 2, 0, 0], tau, 40);
    b.tube(k % 3 ? steel : cream, x, h + 0.58, z, 0.13, 1.41, 0.06, undefined, 18);
    lamps.push([x, h + 1.32, z]);
  }
  // Pressure bridges make the survivors' towers a connected city rather
  // than isolated props. They are deliberately low and narrow: the camera
  // reads the empty kilometre below, not a cartoon house on a stick.
  for (let i = 0; i < blocks.length - 1; i++) {
    const [x0, z0, h0] = blocks[i];
    const [x1, z1, h1] = blocks[i + 1];
    const y = Math.min(h0, h1) * 0.55;
    b.rod(steel, [x0, y, z0], [x1, y, z1], 0.16);
    b.rod(iron, [x0, y - 0.22, z0], [x1, y - 0.22, z1], 0.08);
    b.rod(brass, [x0, y + 0.19, z0], [x1, y + 0.19, z1], 0.028);
  }
  b.build(root);
  const beacons = lamps.map(([x, y, z]) => stage.lamp(root, x, y, z, false, 0.47));
  beacons.forEach((lamp) => lamp.material.color.setHex(0x70d8ef));
  root.power = (t) => beacons.forEach((lamp, i) => (lamp.material.opacity = 0.25 + 0.49 * Math.pow(Math.max(0, sin(t * 1.4 + i)), 8)));
  return root;
}

function choirPump(stage) {
  const root = new T.Group();
  const throat = group(root);
  const b = parts(stage);
  b.block(ink, 0, 0.38, 0, 7.9, 0.72, 7.9, 0.19);
  b.block(iron, 0, 0.82, 0, 6.72, 0.24, 6.72, 0.08);
  for (let ring = 0; ring < 3; ring++) {
    const r = 2.45 - ring * 0.54;
    b.rim(ring === 1 ? cyan : steel, 0, 0.99 + ring * 0.27, 0, r, 0.12 - ring * 0.025, [PI / 2, 0, 0], tau, 80);
    b.rim(iron, 0, 1.11 + ring * 0.27, 0, r + 0.15, 0.04, [PI / 2, 0, 0], tau, 80);
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    const x = 3.13 * cos(a);
    const z = 3.13 * sin(a);
    b.tube(iron, x, 1.58, z, 0.22, 1.72, 0.16, [0.25 * sin(a), 0, 0.25 * cos(a)], 18);
    b.rod(brass, [x, 2.22, z], [1.37 * cos(a + 0.19), 2.74, 1.37 * sin(a + 0.19)], 0.055);
    b.block(i % 4 === 0 ? signal : orange, x, 2.38, z, 0.18, 0.22, 0.18, 0.03);
  }
  b.tube(iron, 0, 2.66, 0, 1.38, 2.9, 1.06, undefined, 48);
  b.tube(cyan, 0, 3.54, 0, 1.12, 0.18, 1.12, undefined, 48);
  for (const side of hands) {
    b.hose(
      side > 0 ? brass : steel,
      [
        [side * 3.8, 0.76, -0.84],
        [side * 4.44, 1.78, -0.98],
        [side * 3.23, 2.64, -0.67],
        [side * 1.37, 3.64, -0.23],
      ],
      0.18,
      30,
    );
  }
  b.build(root);
  const light = stage.lamp(root, 0, 3.55, 0, false, 1.7);
  light.material.color.setHex(0x42d8df);
  root.turn = (t) => {
    throat.rotation.y = -0.31 * t;
    light.material.opacity = 0.42 + 0.45 * Math.pow(Math.max(0, sin(t * 1.43)), 3);
  };
  return root;
}

function yard(stage) {
  const root = new T.Group();
  const b = parts(stage);
  b.block(iron, 0, -0.21, 0, 34, 0.31, 24, 0.11);
  for (const side of hands) {
    b.rod(steel, [side * 13.5, 0, -10], [side * 13.5, 6.6, -10], 0.17);
    b.rod(steel, [side * 13.5, 6.6, -10], [side * 7.1, 6.6, -2.2], 0.11);
    b.rod(brass, [side * 12.94, 5.82, -9.91], [side * 6.78, 1.08, -1.9], 0.07);
  }
  for (let i = 0; i < 29; i++) {
    const x = -15.4 + i * 1.1;
    b.block(i % 7 ? steel : cream, x, 0.02, 3.4, 0.68, 0.08, 17.4, 0.017);
    b.block(i % 5 ? ink : gold, x, 0.09, -5.1, 0.09, 0.043, 9.9, 0.004);
  }
  for (let i = 0; i < 22; i++) {
    const x = -14 + (i % 11) * 2.82;
    const z = -8.2 + Math.floor(i / 11) * 14.6;
    b.block(i % 3 ? iron : orange, x, 0.52, z, 1.48, 0.74, 1.19, 0.08);
    b.block(cream, x, 0.93, z, 1.13, 0.13, 0.9, 0.03);
    b.block(i % 4 ? ink : cyan, x, 1.03, z - 0.49, 0.72, 0.18, 0.04, 0.01);
  }
  b.build(root);
  return root;
}

function tug(stage, mark = 0) {
  const root = new T.Group();
  const b = parts(stage);
  b.loft(
    iron,
    [
      [-0.68, 0.23, 0.34, 0.36],
      [-0.41, 0.9, 0.69, 0.08],
      [-0.12, 1.41, 0.8, -0.11],
      [0.22, 1.58, 0.71, -0.22],
      [0.46, 1.15, 0.53, -0.27],
      [0.58, 0.31, 0.11, -0.31],
    ],
    44,
    0.72,
  );
  b.loft(
    cream,
    [
      [-0.11, 1.44, 0.67, -0.08],
      [0.15, 1.57, 0.59, -0.2],
      [0.31, 1.26, 0.43, -0.25],
      [0.36, 0.99, 0.3, -0.28],
    ],
    44,
    0.13,
  );
  for (const side of hands) {
    b.block(ink, side * 0.86, 0.38, -0.06, 0.28, 0.42, 1.36, 0.06, [0, 0.13 * side, 0]);
    b.block(orange, side * 0.93, 0.31, -0.34, 0.19, 0.17, 0.52, 0.04);
    b.tube(steel, side * 0.79, 0.58, 0.47, 0.15, 0.72, 0.11, [PI / 2, 0, 0], 22);
    b.tube(cyan, side * 0.79, 0.58, 0.86, 0.1, 0.033, 0.1, [PI / 2, 0, 0], 22);
    b.rod(brass, [side * 0.45, 0.44, -0.42], [side * 0.98, 0.62, -0.78], 0.05);
    b.hose(
      steel,
      [
        [side * 0.34, 0.82, -0.54],
        [side * 0.72, 0.88, -0.84],
        [side * 0.98, 0.48, -0.71],
      ],
      0.035,
      16,
    );
  }
  for (let i = 0; i < 8; i++) {
    b.block(i === mark ? gold : ink, -0.57 + i * 0.16, 1.38, -0.7, 0.1, 0.16, 0.04, 0.012);
    b.block(steel, -0.57 + i * 0.16, 0.87, -0.73, 0.08, 0.24, 0.038, 0.008);
  }
  b.tube(iron, 0, 0.39, -0.99, 0.2, 0.47, 0.16, [PI / 2, 0, 0], 28);
  b.tube(signal, 0, 0.39, -1.25, 0.13, 0.03, 0.13, [PI / 2, 0, 0], 28);
  b.build(root);
  const beacon = stage.lamp(root, 0, 1.64, -0.37, true, 0.48);
  root.burn = (t, force = 1) => {
    beacon.material.opacity = 0.19 + 0.72 * force * (0.5 + 0.5 * sin(t * 4.7 + mark));
  };
  return root;
}

function foundryCore(stage) {
  const root = new T.Group();
  const rotor = group(root);
  const b = parts(stage);
  b.block(ink, 0, -0.18, 0, 5.4, 0.34, 3.2, 0.08);
  for (let ring = 0; ring < 4; ring++) {
    const r = 1.35 - ring * 0.19;
    b.rim(ring === 2 ? cyan : steel, 0, 0.55 + ring * 0.28, 0, r, 0.11, [PI / 2, 0, 0], tau, 72);
    b.rim(iron, 0, 0.67 + ring * 0.28, 0, r + 0.13, 0.035, [PI / 2, 0, 0], tau, 72);
  }
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10;
    b.rod(steel, [1.8 * cos(a), 0.16, 1.8 * sin(a)], [1.23 * cos(a + 0.14), 1.62, 1.23 * sin(a + 0.14)], 0.06);
    b.tube(i % 3 ? iron : orange, 1.83 * cos(a), 0.4, 1.83 * sin(a), 0.16, 0.56, 0.11, [0.23 * sin(a), 0, 0.23 * cos(a)], 18);
  }
  b.tube(cream, 0, 1.56, 0, 0.72, 1.08, 0.6, undefined, 44);
  b.tube(cyan, 0, 2.05, 0, 0.42, 0.12, 0.42, undefined, 44);
  b.build(root);
  const lamp = stage.lamp(root, 0, 2.15, 0, false, 1.3);
  lamp.material.color.setHex(0x7eeeff);
  root.signal = (t) => {
    rotor.rotation.y = -0.42 * t;
    lamp.material.opacity = 0.24 + 0.61 * Math.pow(Math.max(0, sin(t * 1.82)), 4);
  };
  return root;
}

function seismicBed(stage) {
  const root = new T.Group();
  const b = parts(stage);
  b.block(0x60574d, 0, -0.33, 0, 43, 0.34, 31, 0.08);
  for (let i = 0; i < 57; i++) {
    const x = -20 + (i % 19) * 2.1;
    const z = -13 + Math.floor(i / 19) * 12.9 + 0.7 * sin(i * 2.1);
    b.block(i % 4 ? 0x705e4d : 0x4f4943, x, -0.1, z, 1.72, 0.09, 3.61, 0.025, [0.02 * sin(i), 0.15 * sin(i * 1.7), 0]);
    if (i % 3 === 0) b.rod(iron, [x - 0.76, -0.02, z - 1.21], [x + 0.78, 0.04, z + 1.24], 0.026);
  }
  b.build(root);
  return root;
}

function drownedHull(stage, number = 0) {
  const root = new T.Group();
  const ribs = parts(stage);
  // The first gate did not make clean capsules. It vitrified a warship in
  // place: recognisable armour and pressure ribs remain trapped inside a
  // shell of shattered, partly transparent mineral. The dark core preserves
  // scale and lets the life lights feel buried rather than decorative.
  const glass = new T.MeshPhysicalMaterial({
    color: 0x102a38,
    roughness: 0.31,
    metalness: 0.48,
    transmission: 0,
    transparent: true,
    opacity: 0.43,
    depthWrite: false,
    envMap: stage.probe,
    envMapIntensity: 0.94,
    side: T.DoubleSide,
  });
  ribs.add(new T.CylinderGeometry(0.64, 0.42, 3.64, 52, 5, true), iron, 0, 0, 0, [PI / 2, 0, 0]);
  ribs.add(new T.CylinderGeometry(0.49, 0.31, 3.2, 44, 3, true), ink, 0, -0.015, -0.08, [PI / 2, 0, 0]);
  ribs.add(new T.ConeGeometry(0.42, 1.28, 44, 4), iron, 0, 0, -2.37, [PI / 2, 0, 0]);
  ribs.add(new T.ConeGeometry(0.33, 0.82, 40, 3), steel, 0, 0, 2.11, [-PI / 2, 0, 0]);
  for (let i = 0; i < 15; i++) {
    const z = -1.68 + i * 0.237;
    ribs.rim(i % 4 === 0 ? brass : iron, 0, 0, z, 0.67 - 0.11 * Math.abs(z) / 1.8, 0.042, undefined, tau, 52);
    ribs.block(steel, 0, -0.51, z, 0.92, 0.07, 0.05, 0.012);
    if (i % 3 === 0) ribs.block(cyan, -0.49, 0.06, z, 0.11, 0.16, 0.022, 0.006);
  }
  for (const side of hands) {
    ribs.block(iron, side * 0.76, 0.02, -0.22, 0.18, 0.23, 2.76, 0.03, [0, side * 0.16, 0]);
    ribs.block(steel, side * 1.12, -0.08, -0.18, 0.42, 0.08, 2.18, 0.03, [0, side * 0.37, side * 0.05]);
    ribs.rod(brass, [side * 0.68, -0.22, -1.43], [side * 0.78, 0.26, 1.47], 0.044);
    ribs.hose(
      steel,
      [
        [side * 0.54, -0.25, -1.37],
        [side * 0.8, 0.12, -0.47],
        [side * 0.63, 0.15, 0.54],
        [side * 0.7, -0.17, 1.4],
      ],
      0.025,
      20,
    );
  }
  for (let i = 0; i < 5; i++) {
    const z = -1.45 + i * 0.67;
    ribs.block(i === 3 && number === 0 ? red : steel, 0, 0.51, z, 0.53, 0.06, 0.31, 0.012, [0.19, 0, 0]);
    ribs.block(ink, 0, 0.56, z + 0.11, 0.37, 0.044, 0.09, 0.006);
  }
  ribs.build(root);
  const shard = (points, x, y, z, yaw = 0, pitch = 0) => {
    const shape = new T.Shape();
    shape.moveTo(...points[0]);
    points.slice(1).forEach((point) => shape.lineTo(...point));
    shape.closePath();
    const mesh = new T.Mesh(
      new T.ExtrudeGeometry(shape, { depth: 0.045, bevelEnabled: true, bevelSize: 0.013, bevelThickness: 0.012, bevelSegments: 2 }),
      glass,
    );
    mesh.position.set(x, y, z);
    mesh.rotation.set(pitch, yaw, 0);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  };
  const plates = [
    [[[-0.82, -0.18], [-0.2, -0.59], [0.69, -0.34], [1.28, 0.19], [0.38, 0.54], [-0.58, 0.37]], 0.03, 0.08, -1.21, 0.18, -0.42],
    [[[-0.69, -0.1], [-0.21, -0.68], [0.98, -0.26], [0.64, 0.41], [-0.31, 0.59], [-1.11, 0.15]], -0.09, 0.16, 0.27, -0.31, 0.49],
    [[[-0.88, -0.2], [-0.3, -0.72], [0.85, -0.48], [1.16, 0.08], [0.46, 0.48], [-0.62, 0.35]], 0.07, -0.11, 1.32, 0.27, -0.36],
    [[[-0.55, -0.16], [0.24, -0.58], [0.81, -0.17], [0.53, 0.42], [-0.3, 0.63], [-0.92, 0.14]], -0.1, 0.18, 1.94, -0.24, 0.56],
  ];
  plates.forEach(([points, x, y, z, yaw, pitch]) => shard(points, x, y, z, yaw, pitch));
  const beacons = [];
  for (let i = 0; i < 6; i++) {
    const lamp = stage.lamp(root, -0.3 + (i % 3) * 0.3, -0.12 + Math.floor(i / 3) * 0.27, -0.52 + i * 0.22, false, 0.22);
    lamp.material.color.setHex(i === number % 6 ? 0xff7a4d : 0x63d9ee);
    beacons.push(lamp);
  }
  root.pulse = (t) => {
    beacons.forEach((lamp, i) => (lamp.material.opacity = 0.07 + 0.82 * Math.pow(Math.max(0, sin(t * 1.8 + i * 0.83)), 7)));
    root.rotation.z = 0.012 * sin(t * 0.61 + number);
  };
  return root;
}

function rescueFrame(stage) {
  const root = new T.Group();
  const b = parts(stage);
  b.block(iron, 0, 0, 0, 3.1, 0.16, 3.1, 0.05);
  for (const side of hands) {
    b.rod(steel, [side * 1.21, 0.08, side * 1.22], [side * 1.83, 1.72, side * 1.85], 0.08);
    b.rod(brass, [side * 1.21, 0.08, -side * 1.22], [side * 1.83, 1.72, -side * 1.85], 0.05);
  }
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    b.tube(i % 2 ? iron : cream, 1.45 * cos(a), 0.36, 1.45 * sin(a), 0.13, 0.42, 0.1, [0.24 * sin(a), 0, 0.24 * cos(a)], 16);
  }
  b.rim(cyan, 0, 1.67, 0, 0.88, 0.06, [PI / 2, 0, 0], tau, 54);
  b.build(root);
  const lamp = stage.lamp(root, 0, 1.68, 0, false, 0.9);
  lamp.material.color.setHex(0x8deaff);
  root.scan = (t) => (lamp.material.opacity = 0.1 + 0.8 * Math.pow(Math.max(0, sin(t * 2.1)), 6));
  return root;
}

function demolitionWing(stage) {
  const root = new T.Group();
  const b = parts(stage);
  const positions = [
    [0, 0, 0, 1.22],
    [-2.4, 0.54, 1.02, 0.74],
    [2.3, -0.32, 0.93, 0.68],
    [-1.63, -0.71, 2.56, 0.56],
    [1.68, 0.73, 2.73, 0.51],
  ];
  positions.forEach(([x, y, z, scale], n) => {
    b.loft(
      ink,
      [
        [-0.62 * scale, 0.06 * scale, 0.14 * scale, 0.24 * scale],
        [-0.19 * scale, 0.41 * scale, 0.31 * scale, 0.04 * scale],
        [0.24 * scale, 0.47 * scale, 0.25 * scale, -0.2 * scale],
        [0.48 * scale, 0.12 * scale, 0.06 * scale, -0.38 * scale],
      ],
      32,
      0.82,
    );
    for (const side of hands) {
      b.block(iron, x + side * 0.63 * scale, y + 0.21 * scale, z + 0.05, 0.72 * scale, 0.08 * scale, 1.52 * scale, 0.025, [0, side * 0.36, 0]);
      b.block(side > 0 ? signal : cyan, x + side * 0.71 * scale, y + 0.23 * scale, z - 0.48 * scale, 0.15 * scale, 0.05 * scale, 0.32 * scale, 0.006, [0, side * 0.36, 0]);
      b.rod(brass, [x + side * 0.37 * scale, y + 0.12 * scale, z - 0.26 * scale], [x + side * 0.78 * scale, y - 0.24 * scale, z + 0.58 * scale], 0.028 * scale);
    }
    b.tube(n % 2 ? signal : cyan, x, y + 0.2 * scale, z - 0.53 * scale, 0.12 * scale, 0.04 * scale, 0.12 * scale, [PI / 2, 0, 0], 20);
  });
  b.build(root);
  root.attack = (t) => (root.rotation.z = 0.035 * sin(t * 1.3));
  return root;
}

function carthis(stage, set, withGunships = false, closeDeck = false) {
  stage.air('storm', false, -0.15);
  stage.light(0xffb57c, 2.74, 1.51, -0.43, 0.56, -0.69);
  stage.put('g19-basin', dryBasin);
  if (closeDeck) stage.put('g19-roof', towerRoof, 0, 0, 0, 1, 0.03);
  else stage.put('g19-district', carthisDistrict).power(stage.t);
  stage.put('g19-towers', airTowers, 0, 0, -13, 1.12);
  stage.put('g19-pump', choirPump, 0, 0, -26, 2.08).turn(stage.t);
  if (!withGunships) return;
  for (let i = 0; i < 3; i++) {
    const ship = stage.put('g19-gunship-' + i, () => tug(stage, i + 2), -7.8 + i * 7.2, 7.1 - i * 0.48, 4.8 - i * 2.7, 1.14, 0.06, -0.16, -0.12 + i * 0.04);
    ship.burn(stage.t + i, 1.26);
  }
}

function foundryYard(stage, withTugs = false) {
  stage.air('dusk', true, 0.19);
  stage.light(0xffa466, 2.56, 1.7, 0.31, 0.46, -0.72);
  stage.put('g20-yard', yard, 0, 0, -3.2, 1.11);
  const walker = stage.put('g20-foundry', foundry, -1.9 + stage.q * 1.1, 0.04, -4.6, 1.68, 0.15).walk(stage.t);
  stage.put('g20-ninth', () => dreadnought(stage, { cold: true, fleet: false }), -15.7, 7.4, -29, 4.2, 0.13, 0.05, -0.11).animate(stage.t);
  if (!withTugs) return walker;
  for (const side of hands) {
    const tugBoat = stage.put('g20-tug-' + side, () => tug(stage, side > 0 ? 4 : 1), side * 8.7, 2.08, 3.1, 1.7, side * 0.2, 0.08, side * -0.11);
    tugBoat.burn(stage.t, 1.35);
    const cable = stage.put('g20-line-' + side, () => {
      const root = new T.Group();
      const b = parts(stage);
      b.hose(brass, [[0, 0, 0], [side * 2.4, 0.16, -1.2], [side * 5.1, 0.32, -3.2], [side * 7.9, 0.12, -5.9]], 0.055, 38);
      b.build(root);
      return root;
    });
    cable.rotation.y = side > 0 ? 0.11 : -0.11;
  }
  return walker;
}

function cutterScene(stage, set, buried = false) {
  stage.air('storm', false, -0.2);
  stage.light(0xb9d5ff, 2.3, 1.68, -0.58, 0.62, -0.47);
  stage.particles(true);
  stage.put('g21-bed', seismicBed, 0, 0, -4.5, 1.08);
  stage.put('g21-dredger', dredger, 5.4 - stage.q * 1.7, 2.85, -3.8, 1.76, -0.2).spin(stage.t * 1.21);
  if (buried) {
    stage.put('g21-hull', () => drownedHull(stage, 3), -4.45, 0.45, -6.85, 3.4, 1.11, 0.09, -0.1).pulse(stage.t);
    stage.put('g21-frame', rescueFrame, -4.45, 2.7, -6.85, 1.1, 0.02).scan(stage.t);
  }
}

function gateWrecks(stage, count = 5) {
  stage.expose(stage.t, [-0.15, -0.84, -0.52], 0.724, [-0.18, 0.14, -1], [0.41, 0.19, 0.71], { ice: 1 });
  stage.light(0xffbf7a, 2.5, 1.56, -0.47, 0.29, -0.83);
  stage.rim.color.setHex(0x69d8ff);
  stage.fill.intensity = 0.12;
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) * 0.5) * 2.7;
    const hull = stage.put('g22-wreck-' + i, () => drownedHull(stage, i), x, 0.42 * sin(i * 1.8), -3.6 - 0.72 * Math.abs(i - 2), 1.02 + (i === 2 ? 0.33 : 0), -0.35 + i * 0.16, 0.09 * sin(i), 0.12 * cos(i));
    hull.pulse(stage.t + i * 0.37);
  }
}

export function direct(stage, set, shot, s) {
  const q = stage.q;
  switch (shot) {
    case 'g19a':
      carthis(stage, set);
      stage.travel([31, 23.5, 41, 0, 8.5, -12, -0.03, 40], [20, 25.4, 35, 0, 8.8, -15, 0.03, 43]);
      break;
    case 'g19b':
      carthis(stage, set, false, true);
      set.crew('sen', -0.54, 0.25, 0.18, 0.13, 0.31 - 0.48 * q, 0.12 + 0.2 * q, 0.43, 0.07);
      stage.travel([1.25, 2.22, 2.96, -0.46, 1.8, 0.07, 0.03, 30], [0.83, 2.05, 2.54, -0.47, 1.78, 0.08, -0.02, 28]);
      stage.focus(undefined, 4.1);
      break;
    case 'g19c':
      carthis(stage, set, false, true);
      set.crew('voss', 0.54, 0.25, 0.18, -0.41, 0.07 + 0.32 * q, 0.18, 0.1);
      stage.travel([-1.26, 2.21, 2.91, 0.47, 1.8, 0.08, -0.04, 30], [-0.86, 2.05, 2.56, 0.49, 1.79, 0.08, 0.02, 28]);
      stage.focus(undefined, 4.0);
      break;
    case 'g19d':
      carthis(stage, set, false, true);
      set.crew('sen', -0.54, 0.25, 0.18, 0.09, -0.15 + 0.5 * q, 0.08, 0.82, 0.04);
      stage.travel([-1.41, 2.27, 2.53, -0.5, 1.79, 0.08, -0.08, 31], [-0.19, 2.49, 3.27, -0.58, 1.28, -2.7, 0.04, 36]);
      stage.focus(undefined, 3.7);
      break;
    case 'g19e':
      carthis(stage, set);
      stage.travel([18.3, 30.5, 39.6, 0, 9.5, -17, -0.04, 46], [8.4, 26.2, 29.4, 0, 7.9, -20, 0.06, 44]);
      break;
    case 'g19f':
      set.desk('lamps');
      stage.light(0xc8e7ff, 4.1, 2.7, 0.44, 0.64, 0.51);
      set.crew('vale', 0.37, -0.91, -1.61, -0.36, -0.36 + 0.31 * q, 0.14, 0.06);
      set.screen('sonar', -0.52, 0.36, -0.38, 0.84, -0.21, -0.11);
      stage.put('g19-command-pump', choirPump, -1.57, -0.76, -5.6, 0.31, -0.33).turn(stage.t);
      stage.travel([-0.79, 0.67, 0.78, 0.12, 0.62, -1.51, 0.05, 32], [0.16, 0.57, 0.62, 0.28, 0.62, -1.55, -0.03, 29]);
      stage.focus(undefined, 3.7);
      break;
    case 'g19g':
      carthis(stage, set, false, true);
      set.crew('sen', -0.54, 0.25, 0.18, 0.15, -0.13 + 0.41 * q, 0.08, 0.72, 0.03);
      stage.travel([1.38, 2.26, 3.08, -0.5, 1.79, 0.06, -0.05, 30], [2.46, 3.06, 5.7, -0.56, 1.45, -6.8, 0.03, 37]);
      break;
    case 'g19h':
      carthis(stage, set, true);
      stage.travel([24.2, 13.1, 35.4, 0, 5.5, -14.2, -0.04, 43], [17.1, 10.2, 27.1, 0, 4.9, -20.6, 0.04, 39]);
      break;

    case 'g20a':
      foundryYard(stage);
      stage.travel([20.5, 12.7, 31.5, -1.1, 4.1, -4.2, -0.05, 42], [11.1, 8.8, 23.3, -1.4, 4.5, -4.7, 0.04, 39]);
      break;
    case 'g20b':
      foundryYard(stage);
      stage.travel([6.87, 3.47, 15.7, -1.2, 3.2, -3.7, 0.08, 39], [-2.88, 3.86, 10.4, -1.3, 4.5, -4.4, -0.03, 35]);
      stage.focus(undefined, 2.8);
      break;
    case 'g20c':
      set.desk();
      stage.light(0xb6e6ff, 4.3, 3.2, 0.42, 0.76, 0.47);
      stage.rim.color.setHex(0xff9357);
      set.crew('sen', -0.53, -0.9, -1.68, 0.43, 0.32 + 0.31 * q, 0.21, 0.34);
      set.screen('call', 0.29, 0.4, -0.63, 0.88, -0.18, -0.1);
      stage.put('g20-rhea-core', foundryCore, 1.54, -0.66, -4.31, 0.55, -0.27).signal(stage.t);
      stage.travel([-0.96, 0.74, 0.61, -0.19, 0.62, -1.56, 0.07, 31], [-0.21, 0.64, 0.42, 0.18, 0.66, -1.58, -0.03, 29]);
      stage.focus(undefined, 3.3);
      break;
    case 'g20d':
      set.desk();
      stage.light(0x9fe6ff, 3.9, 3.1, 0.5, 0.61, 0.48);
      const core = stage.put('g20-rhea-core', foundryCore, 0.07, -0.18, -0.77, 0.82, 0.13);
      core.signal(stage.t);
      stage.travel([1.53, 1.28, 2.28, 0.07, 0.62, -0.74, -0.05, 36], [-0.43, 0.77, 1.26, 0.06, 0.68, -0.75, 0.04, 32]);
      stage.focus(undefined, 2.7);
      break;
    case 'g20e':
      set.desk();
      stage.light(0xffd2a9, 3.7, 2.9, 0.61, 0.52, 0.4);
      set.crew('vale', -0.12, -0.9, -1.61, 0.1, -0.18 + 0.3 * q, 0.15, 0.11, 0.03);
      stage.travel([0.98, 0.75, 0.31, -0.08, 0.64, -1.55, -0.03, 31], [0.3, 0.66, 0.14, -0.09, 0.64, -1.54, 0.03, 28]);
      stage.focus(undefined, 3.9);
      break;
    case 'g20f':
      foundryYard(stage, true);
      stage.travel([10.5, 6.4, 19.8, 0, 3.3, -3.5, 0.06, 40], [1.1, 4.6, 13.4, -0.6, 3.8, -3.8, -0.04, 38]);
      break;
    case 'g20g':
      foundryYard(stage, true);
      stage.travel([19.1, 11.6, 25.2, -0.2, 3.4, -4.8, -0.05, 43], [3.5, 8.9, 20.1, -0.6, 4.3, -4.1, 0.04, 40]);
      break;
    case 'g20h':
      foundryYard(stage, true);
      stage.travel([3.1, 6.3, 18.2, -0.8, 4.6, -4.3, 0.06, 40], [-10.1, 5.3, 14.3, -1.5, 3.9, -4.7, -0.04, 39]);
      break;

    case 'g21a':
      set.desk('lamps');
      stage.light(0x8fc5ff, 3.72, 2.8, -0.29, 0.62, 0.56);
      set.crew('vale', -0.52, -0.9, -1.6, -0.18, -0.29 + 0.29 * q, 0.07, 0.25);
      set.screen('sonar', 0.15, 0.35, -0.2, 1.02, 0.08, -0.09);
      stage.put('g21-seismic', rescueFrame, 0.56, 0.02, 0.42, 0.23, 0.26, -PI / 2).scan(stage.t);
      stage.travel([0.94, 0.7, -0.71, -0.49, 0.66, -1.58, 0.04, 28], [0.26, 0.61, -0.91, -0.5, 0.66, -1.59, -0.03, 27]);
      stage.focus(undefined, 4.25);
      break;
    case 'g21b':
      cutterScene(stage, set);
      stage.travel([18.6, 12.1, 26.8, 3.3, 2.1, -4.1, -0.06, 43], [10.4, 7.1, 18.4, 3.8, 2.7, -4, 0.04, 40]);
      break;
    case 'g21c':
      cutterScene(stage, set);
      stage.travel([9.1, 3.8, 10.4, 4.2, 2.5, -3.7, 0.08, 40], [2.1, 2.7, 5.2, 3.7, 1.8, -4.5, -0.04, 36]);
      stage.focus(undefined, 2.5);
      break;
    case 'g21d':
      cutterScene(stage, set, true);
      stage.travel([1.87, 3.75, 5.1, -4.2, 1.4, -6.7, -0.04, 37], [-1.34, 2.31, 1.78, -4.44, 0.88, -6.75, 0.04, 33]);
      stage.focus(undefined, 3.2);
      break;
    case 'g21e':
      cutterScene(stage, set, true);
      stage.travel([15.2, 11.8, 20.2, -0.7, 1.1, -6.2, -0.07, 44], [5.3, 8.9, 15.8, -1.4, 1.2, -6.3, 0.04, 42]);
      break;
    case 'g21f':
      set.desk();
      stage.light(0xffc294, 3.42, 2.6, 0.61, 0.53, 0.44);
      set.crew('vale', 0.23, -0.9, -1.61, -0.22, -0.24 + 0.34 * q, 0.12, 0.04);
      stage.put('g21-memory-hull', () => drownedHull(stage, 1), -1.36, -0.68, -4.44, 0.39, -0.22, 0.04, 0.09).pulse(stage.t);
      stage.travel([-0.83, 0.69, 0.66, 0.16, 0.63, -1.55, 0.04, 31], [-0.09, 0.63, 0.32, 0.2, 0.63, -1.55, -0.03, 28]);
      stage.focus(undefined, 3.9);
      break;
    case 'g21g':
      set.desk();
      stage.light(0xffb982, 3.23, 2.4, 0.56, 0.42, 0.47);
      set.crew('vale', 0.12, -0.9, -1.61, -0.14, 0.12 + 0.24 * q, 0.05, 0.02);
      stage.travel([0.56, 0.8, 0.17, 0.08, 0.64, -1.55, -0.02, 29], [0.23, 0.7, 0.09, 0.11, 0.64, -1.55, 0.02, 27]);
      stage.focus(undefined, 4.2);
      break;
    case 'g21h':
      cutterScene(stage, set, true);
      stage.put('g21-sen-tug', () => tug(stage, 6), -2.3, 2.1, 3.2, 1.44, -0.19, 0.08, 0.07).burn(stage.t, 1.22);
      stage.travel([9.3, 5.9, 16.8, -2.5, 1.8, -3.9, 0.06, 39], [3.7, 4.3, 11.6, -2.7, 1.6, -4.6, -0.04, 37]);
      break;
    case 'g21i':
      cutterScene(stage, set, true);
      stage.put('g21-foundry', foundry, -12.2, 0, 1.9, 1.24, 0.19).walk(stage.t);
      for (let i = 0; i < 3; i++) stage.put('g21-run-' + i, () => tug(stage, i + 5), -7.5 + i * 4.8, 2.1 + i * 0.5, 3.8 - i * 1.5, 0.9, -0.1).burn(stage.t + i, 1.12);
      stage.travel([21.5, 12.5, 27.2, -1.1, 1.6, -4.5, -0.06, 44], [14.3, 10.3, 23.2, -1.4, 1.4, -4.5, 0.03, 42]);
      break;

    case 'g22a':
      gateWrecks(stage);
      stage.travel([11.1, 5.3, 18.5, 0, 0.1, -4.2, -0.06, 43], [6.1, 2.6, 12.8, 0, 0.1, -4.1, 0.03, 39]);
      break;
    case 'g22b':
      gateWrecks(stage);
      stage.put('g22-sen-skiff', () => tug(stage, 3), -0.5, -0.58, 2.37, 0.48, 0.18, -0.07, 0.08).burn(stage.t, 0.54);
      stage.travel([3.73, 1.81, 6.4, 0.14, 0.15, -3.4, -0.05, 37], [1.4, 0.8, 3.2, 0.05, 0.12, -3.42, 0.03, 33]);
      stage.focus(undefined, 3.1);
      break;
    case 'g22c':
      gateWrecks(stage, 3);
      stage.put('g22-frame', rescueFrame, 0, -0.21, -3.68, 0.83, 0, 0.08, 0.05).scan(stage.t);
      stage.travel([3.62, 1.61, 4.7, 0, 0.06, -3.63, 0.05, 36], [-0.69, 0.71, 2.2, 0, 0.1, -3.6, -0.03, 31]);
      stage.focus(undefined, 2.8);
      break;
    case 'g22d':
      gateWrecks(stage, 3);
      const sister = stage.put('g22-sister', () => drownedHull(stage, 0), 0, 0, -3.58, 1.38, -0.22, 0.16, 0.08);
      sister.pulse(stage.t);
      stage.travel([2.87, 1.54, 2.34, 0.22, 0.17, -3.58, -0.04, 35], [1.36, 0.82, 0.68, 0.18, 0.14, -3.54, 0.03, 30]);
      stage.focus(undefined, 2.1);
      break;
    case 'g22e':
      set.desk();
      stage.light(0x9ecbf5, 3.72, 2.65, 0.4, 0.66, 0.5);
      set.crew('voss', -0.08, -0.9, -1.61, 0.04, -0.21 + 0.37 * q, 0.11, 0.11);
      stage.travel([0.85, 0.74, 0.4, -0.05, 0.64, -1.55, 0.03, 31], [0.24, 0.65, 0.15, -0.04, 0.64, -1.55, -0.02, 28]);
      stage.focus(undefined, 4.0);
      break;
    case 'g22f':
      set.desk();
      stage.light(0xffc18b, 3.52, 2.82, 0.58, 0.47, 0.45);
      set.crew('sen', 0.17, -0.9, -1.61, -0.19, -0.2 + 0.26 * q, 0.07, 0.05);
      stage.put('g22-hatch-memory', () => drownedHull(stage, 0), -1.46, -0.8, -4.69, 0.31, -0.16, 0.02, 0.05).pulse(stage.t);
      stage.travel([-0.74, 0.7, 0.66, 0.13, 0.63, -1.55, 0.03, 31], [-0.05, 0.64, 0.29, 0.15, 0.63, -1.55, -0.03, 28]);
      stage.focus(undefined, 4.1);
      break;
    case 'g22g':
      gateWrecks(stage);
      for (let i = 0; i < 3; i++) stage.put('g22-rescue-' + i, rescueFrame, -3.4 + i * 3.4, -0.1 + i * 0.31, -1.4 - i * 1.5, 0.5, 0.18 * i).scan(stage.t + i);
      stage.travel([8.7, 4.2, 13.7, 0, 0.18, -3.8, -0.06, 40], [4.11, 2.1, 8.1, 0, 0.19, -3.9, 0.04, 37]);
      break;
    case 'g22h':
      gateWrecks(stage);
      stage.put('g22-demo', demolitionWing, 0.17, 2.6, -10.7, 2.12, 0.12, -0.06, 0.05).attack(stage.t);
      stage.travel([6.4, 2.9, 12.8, 0.2, 1.5, -7.2, -0.04, 39], [1.5, 1.4, 8.5, 0.17, 1.8, -8.2, 0.04, 37]);
      break;
    case 'g22i':
      gateWrecks(stage);
      stage.put('g22-demo', demolitionWing, 0.17, 2.6, -10.7, 2.12, 0.12, -0.06, 0.05).attack(stage.t);
      for (let i = 0; i < 3; i++) stage.put('g22-gunship-' + i, () => tug(stage, i), -4.6 + i * 4.8, -0.7 + i * 0.5, 4.4 - i * 0.9, 1.03, 0.09 * (i - 1), 0.04, -0.1 * (i - 1)).burn(stage.t + i, 1.13);
      stage.travel([10.8, 5.1, 16.9, 0, 0.51, -4.8, -0.05, 43], [5.3, 2.5, 12.2, 0, 0.61, -5.4, 0.04, 40]);
      break;
    default:
      // A staged board can never fall through to an old mission reel. A
      // neutral bridge frame is safer than a misleading recycled scene.
      set.desk();
      stage.look(0, 0.7, 1.2, 0, 0.35, 0, 0, 34);
  }
}
