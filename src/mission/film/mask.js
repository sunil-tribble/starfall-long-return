// Continuous ceramic pressure faces: recessed visor first, service anatomy second.
import { parts, group, hands, steel, iron, brass, silver } from './workshop.js';
const T = globalThis.THREE,
  { PI } = Math;
const ceramic = 0xdce2de,
  porcelain = 0xf2f5f0,
  bone = 0xbac4bf,
  carbon = 0x0d141d,
  seal = 0x05090e,
  graphite = 0x26323c,
  gun = 0x4e5b61;
const hot = -0xffe1a4;
const profile = {
  vale: { w: 0.78, h: 0.91, d: 0.86, visor: 0.88, chin: 0.86, trim: -0x55ceff, crown: 0.9 },
  voss: { w: 0.87, h: 1.03, d: 0.95, visor: 1, chin: 1.02, trim: -0xff4251, crown: 1.18 },
  dock: { w: 0.82, h: 0.88, d: 0.86, visor: 0.93, chin: 0.91, trim: -0x65e0cb, crown: 0.8 },
};
function cable(b, c, points, r, segments = 28, sides = 10, metal = 0.72) {
  const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  b.add(new T.TubeGeometry(path, segments, r, sides, false), c, 0, 0, 0, null, 1, 1, 1, metal);
}
function torus(b, c, x, y, z, r, w, rotation, metal = 0.82) {
  b.add(new T.TorusGeometry(r, w, 10, 42), c, x, y, z, rotation, 1, 1, 1, metal);
}
function fastener(b, c, x, y, z, r = 0.004) {
  b.tube(c, x, y, z, r, 0.005, r * 0.78, [PI / 2, 0, 0], 20);
}
function cranium(b, id) {
  const p = profile[id];
  // Two smooth nested pressure shells provide actual ceramic thickness.
  b.loft(
    carbon,
    [
      [-0.074, 0.041, 0.046, -0.049],
      [-0.015, 0.086, 0.088, -0.046],
      [0.07, 0.115, 0.11, -0.04],
      [0.15, 0.123, 0.114, -0.045],
      [0.212, 0.108, 0.099, -0.052],
      [0.257, 0.076, 0.062, -0.055],
      [0.284, 0.033, 0.029, -0.055],
      [0.291, 0.012, 0.011, -0.055],
    ],
    56,
    0.82,
  );
  b.loft(
    ceramic,
    [
      [-0.067, 0.048, 0.053, -0.047],
      [-0.008, 0.099, 0.101, -0.045],
      [0.078, (0.134 * p.w) / 0.82, 0.126, -0.039],
      [0.157, (0.145 * p.w) / 0.82, 0.129, -0.044],
      [0.219, 0.13 * p.crown, 0.112, -0.052],
      [0.264, 0.092 * p.crown, 0.074, -0.055],
      [0.286, 0.047, 0.038, -0.055],
      [0.294, 0.016, 0.014, -0.055],
    ],
    64,
    0.12,
  );
  b.tube(porcelain, 0, 0.292, -0.055, 0.017, 0.008, 0.015, null, 40);
  cable(
    b,
    seal,
    [
      [0, 0.286, -0.036],
      [0, 0.246, 0.006],
      [0, 0.203, 0.054],
      [0, 0.176, 0.075],
    ],
    0.0038,
    24,
    9,
    0.76,
  );
  for (const s of hands) {
    b.rod(bone, [s * 0.018, 0.274, -0.028], [s * 0.082 * p.crown, 0.202, 0.049], 0.0024, 0.0017, 18);
    b.rod(graphite, [s * 0.05, 0.245, 0.034], [s * 0.102, 0.171, 0.046], 0.00175, 0.0012, 16);
  }
}
function visor(b, id) {
  const p = profile[id];
  // The optical array shares a dark recess beneath the ceramic brow.
  b.loft(
    graphite,
    [
      [0.091, 0.052 * p.visor, 0.014, 0.072],
      [0.112, 0.075 * p.visor, 0.019, 0.082],
      [0.143, 0.087 * p.visor, 0.022, 0.088],
      [0.174, 0.082 * p.visor, 0.02, 0.083],
      [0.195, 0.057 * p.visor, 0.015, 0.073],
    ],
    56,
    0.86,
  );
  b.loft(
    seal,
    [
      [0.098, 0.043 * p.visor, 0.009, 0.092],
      [0.119, 0.064 * p.visor, 0.012, 0.099],
      [0.145, 0.077 * p.visor, 0.014, 0.103],
      [0.169, 0.07 * p.visor, 0.012, 0.099],
      [0.188, 0.048 * p.visor, 0.009, 0.091],
    ],
    56,
    0.78,
  );
  const x = id === 'vale' ? 0.032 : id === 'dock' ? 0.03 : 0.035,
    y = id === 'dock' ? 0.145 : 0.148;
  for (const s of hands) {
    b.rod(p.trim, [s * (x + 0.026), y + 0.01, 0.11], [s * (x - 0.02), y - 0.006, 0.12], 0.006, 0.0032, 20);
    b.rod(hot, [s * (x + 0.015), y + 0.007, 0.116], [s * (x - 0.015), y - 0.004, 0.122], 0.002, 0.0013, 16);
    b.rod(steel, [s * 0.075 * p.visor, 0.178, 0.062], [s * 0.083 * p.visor, 0.121, 0.082], 0.007, 0.005, 20);
    b.rod(
      graphite,
      [s * 0.083 * p.visor, 0.121, 0.082],
      [s * 0.054 * p.visor, 0.068, 0.084],
      0.009,
      0.006,
      20,
    );
  }
  b.loft(
    ceramic,
    [
      [0.179, 0.012, 0.012, 0.099],
      [0.186, 0.072, 0.031, 0.082],
      [0.204, 0.094, 0.04, 0.056],
      [0.253, 0.05, 0.038, -0.002],
      [0.264, 0.011, 0.017, -0.02],
    ],
    48,
    0.17,
  );
  for (let i = 0; i < 3; i++)
    fastener(b, i === 1 ? p.trim : gun, 0, 0.203 + 0.011 * i, 0.097 - i * 0.014, 0.0033);
}
function jaw(b, id) {
  const p = profile[id];
  b.loft(
    carbon,
    [
      [-0.067, 0.04, 0.049, -0.041],
      [-0.029, 0.086, 0.091, -0.011],
      [0.018, 0.105, 0.09, 0.019],
      [0.07, 0.11, 0.072, 0.05],
      [0.097, 0.082, 0.051, 0.062],
    ],
    48,
    0.64,
  );
  // Two ceramic blades meet over the central air return. The hydraulic
  // track runs from each ear bearing into the root of its own blade.
  for (const s of hands) {
    const k = s * p.chin;
    b.loft(
      bone,
      [
        [-0.046, 0.006, 0.009, 0.082, k * 0.018],
        [-0.022, 0.018, 0.026, 0.087, k * 0.026],
        [0.018, 0.025, 0.032, 0.09, k * 0.05],
        [0.07, 0.032, 0.038, 0.077, k * 0.072],
        [0.1, 0.026, 0.029, 0.057, k * 0.08],
        [0.113, 0.012, 0.012, 0.04, k * 0.073],
      ],
      28,
      0.16,
    );
    b.rod(iron, [s * 0.123, 0.119, 0.01], [k * 0.081, 0.029, 0.079], 0.014, 0.012, 20);
    b.rod(steel, [s * 0.118, 0.098, 0.033], [k * 0.072, 0.025, 0.098], 0.0064, 0.006, 16);
    fastener(b, iron, k * 0.076, 0.073, 0.114, 0.007);
    fastener(b, silver, k * 0.076, 0.073, 0.117, 0.0037);
    b.rod(carbon, [k * 0.07, 0.052, 0.116], [k * 0.029, -0.008, 0.111], 0.0034, 0.002, 16);
  }
  b.loft(
    graphite,
    [
      [-0.039, 0.008, 0.006, 0.086],
      [0.005, 0.035, 0.009, 0.111],
      [0.062, 0.044, 0.013, 0.118],
      [0.096, 0.027, 0.01, 0.102],
    ],
    36,
    0.85,
  );
  for (let i = 0; i < 7; i++) {
    const y = 0.008 + i * 0.01,
      z = 0.122 + 0.009 * Math.sin(i * 0.35),
      x = 0.022 + i * 0.0016;
    b.rod(i === 6 ? p.trim : seal, [-x, y, z], [x, y, z], 0.0035, 0.0035, 12);
  }
}
function systems(b, id) {
  const p = profile[id];
  for (const s of hands) {
    const axis = [0, 0, PI / 2];
    for (const [r, c, x] of [
      [0.071, carbon, 0.117],
      [0.062, steel, 0.136],
      [0.057, gun, 0.145],
      [0.042, graphite, 0.152],
      [0.029, iron, 0.158],
      [0.018, seal, 0.164],
    ]) {
      b.tube(c, s * x, 0.117, -0.018, r, 0.022, r * 0.97, axis, 40);
    }
    torus(b, p.trim, s * 0.164, 0.117, -0.018, 0.031, 0.0016, [0, PI / 2, 0]);
    torus(b, silver, s * 0.158, 0.117, -0.018, 0.051, 0.002, [0, PI / 2, 0]);
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6;
      b.tube(
        i % 3 ? carbon : brass,
        s * 0.157,
        0.117 + 0.047 * Math.sin(a),
        -0.018 + 0.047 * Math.cos(a),
        0.004,
        0.007,
        0.004,
        axis,
        8,
      );
    }
    for (let j = 0; j < 3; j++) {
      const x = s * (0.118 + j * 0.008);
      cable(
        b,
        j === 1 ? gun : seal,
        [
          [x, 0.109, -0.062],
          [x, 0.06, -0.105],
          [s * 0.114, -0.022, -0.122 + j * 0.012],
          [s * 0.068, -0.068, -0.054 + j * 0.01],
        ],
        0.0067,
        16,
        8,
      );
    }
    b.rod(iron, [s * 0.101, 0.144, -0.042], [s * 0.066, 0.24, -0.055], 0.016, 0.013, 22);
    if (id === 'voss' || (id === 'vale' && s < 0)) {
      b.rod(gun, [s * 0.132, 0.165, -0.048], [s * 0.134, 0.23, -0.086], 0.014, 0.007, 16);
      b.rod(iron, [s * 0.134, 0.23, -0.086], [s * 0.145, 0.319, -0.136], 0.0048, 0.0024, 16);
    }
  }
}
function neck(b, id) {
  const p = profile[id];
  b.tube(carbon, 0, -0.026, -0.01, (0.071 * p.w) / 0.82, 0.071, 0.065, null, 40);
  for (let i = 0; i < 4; i++)
    torus(
      b,
      i === 1 ? steel : iron,
      0,
      -0.018 - i * 0.018,
      -0.004 - i * 0.004,
      0.071 - i * 0.005,
      0.0047,
      [PI / 2, 0, 0],
      0.84,
    );
  for (const s of hands)
    b.rod(iron, [s * 0.052, 0.015, 0.021], [s * 0.065, -0.079, -0.012], 0.0059, 0.0048, 20);
}
export function helmet(stage, parent, role) {
  const id = profile[role] ? role : 'dock',
    p = profile[id],
    head = group(parent, 0, 0.562, 0),
    b = parts(stage);
  head.name = role + ' / cranial gimbal';
  head.scale.set(p.w, 0.82 * p.h, p.d);
  cranium(b, id);
  visor(b, id);
  jaw(b, id);
  systems(b, id);
  neck(b, id);
  b.build(head);
  return head;
}
