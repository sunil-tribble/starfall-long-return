import {
  parts,
  mount,
  group,
  paint,
  tau,
  hands,
  ink,
  iron,
  steel,
  silver,
  brass,
  seeded,
} from './workshop.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const graphite = 0x151d25,
  tungsten = 0x606b70,
  ochre = 0xb77d3c,
  ember = -0xf07130,
  cyan = -0x54e7ff,
  amber = -0xffbd50;

// The courier has a stabilized glass eye. All the armor and thrusters share a
// single rigid batch. The independently tracked optical drum is the second.
export function courier(stage) {
  const root = new T.Group(),
    chassis = group(root, 0, 0.161, 0);
  const b = parts(stage),
    lens = parts(stage),
    night = 0x222b40,
    scarlet = 0xa42721;
  const axial = [PI / 2, 0, 0];
  // Milled armor panels with a common edge radius and a satin ceramic finish.
  function plate(color, xy, z, depth, bevel = 0.003) {
    const face = new T.Shape(xy.map(([x, y]) => new T.Vector2(x, y)));
    b.add(
      new T.ExtrudeGeometry(face, { depth, bevelSegments: 2, bevelThickness: bevel, bevelSize: bevel }),
      color,
      0,
      0,
      z,
      null,
      1,
      1,
      1,
      0.54,
    );
  }
  b.dome(ink, 0, 0, -0.022, 0.198, 0.126, 0.161);
  b.tube(iron, 0, 0, 0.038, 0.132, 0.138, 0.116, axial, 48);
  b.rim(steel, 0, 0, 0.103, 0.114, 0.005, null, tau, 64);
  b.rim(ink, 0, 0, 0.111, 0.106, 0.009);
  b.rim(ember, 0, 0, 0.117, 0.102, 0.0015);
  for (const side of hands) {
    const fin = (c, points, ...rest) =>
      plate(
        c,
        points.map(([x, y]) => [side * x, y]),
        ...rest,
      );
    const x = side * 0.285;
    b.rod(iron, [side * 0.096, 0, 0], [side * 0.329, 0.008, -0.054], 0.07, 0.046, 12);
    b.tube(steel, x, 0, -0.04, 0.077, 0.22, 0.067, axial, 24);
    b.tube(ink, x, 0, 0.074, 0.066, 0.024, 0.074, axial, 24);
    b.rim(brass, x, 0, 0.089, 0.056, 0.003);
    b.rim(iron, x, 0, 0.093, 0.068, 0.006);
    for (let j = 0; j < 20; j++) {
      const a = (j * tau) / 20;
      b.block(j % 5 ? iron : steel, x + 0.047 * cos(a), 0.047 * sin(a), 0.093, 0.017, 0.005, 0.012, 0, [
        0,
        0,
        a + 0.4,
      ]);
    }
    b.tube(iron, x, 0, 0.09, 0.035, 0.036, 0.023, axial, 28);
    b.rim(steel, x, 0, 0.11, 0.024, 0.0025);
    b.dome(cyan, x, 0, 0.111, 0.009, 0.004, 0.004);
    fin(
      night,
      [
        [0.117, 0.046],
        [0.185, 0.119],
        [0.378, 0.123],
        [0.47, 0.059],
        [0.387, 0.043],
        [0.315, 0.071],
        [0.239, 0.063],
        [0.204, 0.022],
      ],
      -0.128,
      0.192,
    );
    fin(
      steel,
      [
        [0.164, 0.103],
        [0.191, 0.131],
        [0.393, 0.135],
        [0.481, 0.064],
        [0.35, 0.106],
      ],
      -0.14,
      0.13,
    );
    fin(
      scarlet,
      [
        [0.208, 0.115],
        [0.351, 0.12],
        [0.376, 0.095],
        [0.271, 0.083],
        [0.199, 0.068],
      ],
      0.065,
      0.007,
    );
    fin(
      iron,
      [
        [0.115, -0.051],
        [0.207, -0.001],
        [0.229, -0.053],
        [0.321, -0.092],
        [0.413, -0.074],
        [0.365, -0.119],
        [0.231, -0.109],
      ],
      -0.065,
      0.13,
    );
    fin(
      steel,
      [
        [0.229, -0.074],
        [0.313, -0.101],
        [0.367, -0.093],
        [0.348, -0.108],
        [0.261, -0.111],
      ],
      0.07,
      0.009,
    );
    // Inset heater vanes sit between the cheek guards and the turbine.
    for (let j = 0; j < 4; j++) {
      const u = side * (0.345 + 0.021 * j);
      b.block(iron, u, 0.052 + j * 0.003, 0.065, 0.019, 0.066 - j * 0.008, 0.031, 0.002, [
        0,
        0,
        -side * 0.59,
      ]);
      b.block(steel, u, 0.052 + j * 0.003, 0.081, 0.006, 0.057 - j * 0.008, 0.005, 0, [0, 0, -side * 0.59]);
      b.rod(
        j === 0 ? brass : steel,
        [side * (0.108 + j * 0.009), 0.086, 0.096],
        [side * (0.035 + j * 0.009), 0.147, 0.109],
        0.0014,
      );
    }
    fin(
      iron,
      [
        [0.281, 0.057],
        [0.371, 0.079],
        [0.478, 0.057],
        [0.547, 0.004],
        [0.409, 0.024],
        [0.322, 0.014],
      ],
      0.085,
      0.02,
    );
    fin(
      steel,
      [
        [0.299, 0.049],
        [0.379, 0.057],
        [0.511, 0.014],
        [0.411, 0.031],
        [0.328, 0.023],
      ],
      0.108,
      0.005,
      0.001,
    );
    fin(
      ink,
      [
        [0.237, -0.031],
        [0.311, -0.046],
        [0.397, -0.105],
        [0.297, -0.079],
        [0.226, -0.052],
      ],
      0.085,
      0.021,
    );
    b.hose(
      steel,
      [
        [side * 0.17, 0.031, 0.106],
        [side * 0.189, 0.056, 0.113],
        [side * 0.222, 0.051, 0.109],
        [x, 0.031, 0.067],
      ],
      0.003,
    );
    b.hose(
      brass,
      [
        [side * 0.17, 0.018, 0.104],
        [side * 0.189, 0.043, 0.11],
        [side * 0.222, 0.041, 0.106],
        [x, 0.023, 0.062],
      ],
      0.002,
    );
    fin(
      night,
      [
        [0.219, 0.073],
        [0.333, 0.222],
        [0.35, 0.227],
        [0.327, 0.102],
      ],
      -0.136,
      0.047,
    );
    b.rod(ember, [side * 0.336, 0.204, -0.083], [side * 0.29, 0.142, -0.083], 0.002);
    b.hose(
      ink,
      [
        [side * 0.123, -0.025, 0.03],
        [side * 0.155, -0.121, 0.067],
        [side * 0.238, -0.088, 0.026],
        [x, -0.036, -0.021],
      ],
      0.009,
    );
    b.rod(silver, [side * 0.117, -0.02, 0.091], [side * 0.237, -0.088, 0.091], 0.006);
    b.rod(brass, [side * 0.117, -0.02, 0.091], [side * 0.182, -0.057, 0.091], 0.012);
    fin(
      steel,
      [
        [0.004, 0.12],
        [0.06, 0.153],
        [0.199, 0.084],
        [0.158, 0.046],
        [0.091, 0.079],
      ],
      -0.035,
      0.13,
    );
    fin(
      night,
      [
        [0.008, 0.119],
        [0.059, 0.143],
        [0.17, 0.089],
        [0.143, 0.064],
        [0.104, 0.08],
      ],
      0.102,
      0.018,
    );
    fin(
      iron,
      [
        [0.079, -0.108],
        [0.123, -0.007],
        [0.135, 0.041],
        [0.201, 0.028],
        [0.185, -0.044],
        [0.13, -0.112],
      ],
      0.014,
      0.083,
    );
    for (let j = 0; j < 5; j++) {
      b.block(
        j === 0 ? amber : ink,
        side * (0.118 + 0.008 * j),
        -0.078 + j * 0.022,
        0.103,
        0.031,
        0.01,
        0.006,
        0.002,
        [0, 0, side * 0.36],
      );
      b.block(ink, side * (0.256 + 0.016 * j), 0.139, 0.009, 0.009, 0.003, 0.081, 0);
    }
    for (const [u, v] of [
      [0.06, 0.119],
      [0.167, 0.016],
      [0.224, 0.088],
      [0.343, 0.103],
    ]) {
      const z = u > 0.21 ? 0.077 : u > 0.1 ? 0.106 : 0.127;
      b.tube(ink, side * u, v, z, 0.007, 0.005, 0.007, axial, 10);
      b.tube(silver, side * u, v, z + 0.004, 0.004, 0.003, 0.004, axial, 6);
    }
  }
  lens.dome(ink, 0, 0, 0, 0.101, 0.101, 0.087);
  for (const [r, z, c, d] of [
    [0.091, 0.036, steel, 0.006],
    [0.08, 0.05, brass, 0.002],
    [0.075, 0.06, iron, 0.005],
    [0.066, 0.07, ember, 0.002],
    [0.054, 0.08, steel, 0.003],
    [0.042, 0.089, ink, 0.009],
    [0.035, 0.097, ember, 0.002],
  ]) {
    lens.rim(c, 0, 0, z, r, d, null, tau, 64);
  }
  for (let i = 0; i < 36; i++) {
    const a = (tau * i) / 36;
    lens.block(i % 9 ? steel : amber, 0.085 * cos(a), 0.085 * sin(a), 0.05, 0.007, 0.003, 0.009, 0, [
      0,
      0,
      a,
    ]);
  }
  lens.dome(0x310813, 0, 0, 0.091, 0.035, 0.035, 0.019);
  lens.dome(ember, 0, 0, 0.102, 0.02, 0.02, 0.014);
  lens.dome(-0xffe8bd, 0, 0, 0.115, 0.009, 0.009, 0.003);
  lens.dome(-0xffc0a1, -0.017, 0.018, 0.105, 0.004, 0.004, 0.003);
  b.build(chassis);
  const eye = lens.build(chassis, 0, 0, 0.099);
  root.scan = (t) => {
    chassis.position.y = 0.175 + 0.012 * sin(2.54 * t);
    chassis.rotation.z = 0.032 * cos(t * 2);
    eye.rotation.set(0.097 * sin(1.9 * t), 0.22 * Math.tanh(3 * sin(1.53 * t)), 0.53 * t);
  };
  return root;
}

export function whistle(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(graphite, -0.12, 0, 0, 0.95, 0.146, 0.136, 0.029);
  b.block(tungsten, -0.12, 0, 0.078, 0.772, 0.079, 0.021, 0.007);
  b.block(ink, -0.12, 0, 0.096, 0.583, 0.041, 0.011, 0.003);
  for (const x of [-0.33, -0.1, 0.134]) {
    b.tube(ink, x, 0, 0.078, 0.046, 0.024, 0.046, [PI / 2, 0, 0], 10);
    b.rim(tungsten, x, 0, 0.096, 0.061, 0.009, [0, 0, 0], tau, 12);
    b.block(x === -0.1 ? amber : cyan, x, 0.043, 0.104, 0.039, 0.009, 0.006, 0.002);
  }
  for (const side of hands) {
    b.rod(steel, [-0.465, side * 0.061, 0.022], [0.275, side * 0.061, 0.022], 0.009, 0.006, 6);
    b.block(ochre, 0.294, side * 0.061, 0.035, 0.052, 0.015, 0.018, 0.004);
  }
  b.block(tungsten, 0.387, 0, 0, 0.094, 0.177, 0.149, 0.019);
  b.block(ember, 0.438, 0, 0.088, 0.013, 0.052, 0.008, 0.002);
  b.tube(iron, -0.555, 0, 0, 0.081, 0.116, 0.063, [0, 0, PI / 2], 10);
  for (const side of hands)
    b.hose(
      steel,
      [
        [-0.606, 0, side * 0.02],
        [-0.83, -0.127, side * 0.03],
        [-1.34, -0.151, side * 0.052],
        [-1.87, 0.079, side * 0.034],
      ],
      0.012,
      10,
    );
  b.build(root);
  return root;
}

export function drops(stage) {
  const n = 36;
  const geo = new T.SphereGeometry(1, 21, 16);
  const water = new T.MeshPhysicalMaterial({
    color: 0xb6efff,
    metalness: 0,
    roughness: 0.059,
    envMap: stage.probe,
    envMapIntensity: 1.68,
    transmission: 0.94,
    thickness: 0.18,
    ior: 1.333,
    clearcoat: 1,
  });
  const swarm = new T.InstancedMesh(geo, water, n);
  const rnd = seeded(917);
  const beads = Array.from({ length: n }, (_, i) => [
    rnd() * 2 - 1,
    rnd() * 1.6 - 0.8,
    rnd() - 0.5,
    i === 0 ? 0.041 : 0.004 + 0.034 * rnd() ** 2,
  ]);
  const o = new T.Object3D();
  swarm.drift = (t, motion = 1) => {
    for (let i = 0; i < n; i++) {
      const [x, y, z, r] = beads[i],
        a = t * 0.68 + i * 1.79;
      const h = 1 + 0.043 * sin(a * 2.1);
      o.scale.set(r / h, r * h, r);
      o.position.set(
        x + 0.034 * cos(a),
        y + motion * 0.14 * sin(a) + motion * (t * 0.15 - 0.36),
        z + 0.071 * sin(a),
      );
      o.rotation.z = sin(a * 0.94) * 0.23;
      o.updateMatrix();
      swarm.setMatrixAt(i, o.matrix);
    }
    swarm.instanceMatrix.needsUpdate = true;
  };
  return swarm;
}

export function boots(stage) {
  const root = new T.Group();
  for (const side of hands) {
    const boot = group(root, side * 0.166, 0, -side * 0.14),
      b = parts(stage);
    boot.rotation.y = 0.31 * side;
    b.block(graphite, 0, 0.082, 0.054, 0.252, 0.136, 0.423, 0.037);
    b.block(tungsten, 0, 0.137, 0.126, 0.204, 0.064, 0.231, 0.019);
    b.block(ink, 0, 0.045, 0.022, 0.276, 0.058, 0.432, 0.018);
    b.block(ochre, 0, 0.171, 0.244, 0.155, 0.017, 0.012, 0.004);
    b.block(amber, 0.069, 0.174, 0.253, 0.041, 0.011, 0.008, 0.002);
    b.block(amber, -0.069, 0.174, 0.253, 0.041, 0.011, 0.008, 0.002);
    b.tube(iron, 0, 0.456, -0.041, 0.118, 0.038, 0.126, null, 12);
    b.rim(tungsten, 0, 0.475, -0.041, 0.112, 0.009, [PI / 2, 0, 0], tau, 16);
    for (const k of hands) {
      b.block(tungsten, k * 0.128, 0.259, 0.073, 0.033, 0.174, 0.112, 0.011, [0, 0, -k * 0.19]);
      b.block(graphite, k * 0.133, 0.331, 0.121, 0.04, 0.112, 0.055, 0.009, [0, 0, -k * 0.12]);
      b.rod(steel, [k * 0.099, 0.084, 0.218], [k * 0.102, 0.405, 0.196], 0.006, 0.004, 6);
      b.block(cyan, k * 0.14, 0.344, 0.155, 0.009, 0.059, 0.007, 0.002);
    }
    for (let j = 0; j < 5; j++) b.block(iron, 0, 0.072, -0.152 + j * 0.071, 0.183, 0.024, 0.012, 0.003);
    b.build(boot);
  }
  return root;
}

export function minnow(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(graphite, 0, 0, 0, 0.179, 0.062, 0.083, 0.018);
  b.block(tungsten, 0.034, 0.018, 0, 0.108, 0.032, 0.096, 0.01);
  b.block(cyan, 0.079, 0.021, 0, 0.029, 0.01, 0.048, 0.002);
  for (const side of hands) {
    b.block(iron, -0.051, 0, side * 0.071, 0.102, 0.011, 0.051, 0.003, [0, side * 0.42, 0]);
    b.block(ochre, -0.099, 0, side * 0.102, 0.052, 0.006, 0.039, 0.002, [0, side * 0.66, 0]);
    b.block(amber, 0.055, 0.004, side * 0.047, 0.01, 0.01, 0.014, 0.002);
  }
  const drone = b.build(root);
  drone.scale.setScalar(0.59);
  root.swim = (t) => {
    drone.position.set(0.021 * cos(t * 3), 0.006 + 0.011 * sin(t * 5.1), 0.029 * sin(t * 2));
    drone.rotation.set(-0.167 * cos(t * 4), t * 2.74 + 0.091 * sin(t * 13), 0.119 * cos(t * 7));
  };
  return root;
}

export function loaf(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(graphite, 0, 0.105, 0, 0.118, 0.45, 0.103, [0, 0, PI / 2], 12);
  b.tube(tungsten, 0, 0.105, 0, 0.101, 0.397, 0.094, [0, 0, PI / 2], 12);
  b.block(ink, 0, 0.106, 0.106, 0.29, 0.084, 0.018, 0.006);
  b.block(ochre, 0, 0.151, 0.119, 0.196, 0.014, 0.008, 0.003);
  b.block(amber, 0.058, 0.128, 0.125, 0.041, 0.008, 0.006, 0.002);
  for (const side of hands) {
    b.tube(iron, side * 0.232, 0.105, 0, 0.099, 0.057, 0.083, [0, 0, PI / 2], 10);
    b.tube(cyan, side * 0.267, 0.105, 0, 0.067, 0.012, 0.067, [0, 0, PI / 2], 10);
    b.block(tungsten, side * 0.166, 0.073, -0.064, 0.04, 0.089, 0.097, 0.012);
  }
  b.build(root);
  return root;
}

export function weddingBand(stage) {
  const root = new T.Group(),
    b = parts(stage),
    segments = 10;
  // Faceted links stop the fallen band reading as jewelry under the desk key.
  // Its diameter remains the prior ring's footprint, so the tumble blocking holds.
  for (let i = 0; i < segments; i++) {
    const a = (i * tau) / segments,
      x = 0.112 * cos(a),
      z = 0.112 * sin(a),
      turn = [0, PI / 2 - a, 0];
    b.block(i % 3 ? graphite : tungsten, x, 0, z, 0.091, 0.043, 0.039, 0.008, turn);
    b.block(iron, 0.091 * cos(a), 0.023, 0.091 * sin(a), 0.048, 0.008, 0.018, 0.003, turn);
    if (i === 1 || i === 6)
      b.block(
        i === 1 ? ember : ochre,
        0.112 * cos(a),
        0.027,
        0.112 * sin(a),
        0.035,
        0.009,
        0.009,
        0.002,
        turn,
      );
  }
  b.rim(ink, 0, 0, 0, 0.083, 0.009, [PI / 2, 0, 0], tau, segments);
  b.build(root);
  return root;
}

const sheets = {
  filter: [
    'NINTH FLEET  /  IFF CONTROL',
    'PREDICTED TREASON',
    'AUTO-RETASK ORDER  /  ACTIVE',
    [
      'MERIDIAN        FRIEND  /  FLAGSHIP',
      'TREASON MODEL   97.2% CONFIDENCE',
      'IFF TURN        ARMED ON TRIGGER',
      'ESCORTS         REASSIGN TO FOE',
    ],
  ],
  medical: [
    'NINTH FLEET  /  MEDICAL',
    'RECOVERY PROTOCOL',
    'SEN  /  TRIAGE CHANNEL 07',
    [
      'OXYGEN RESERVE  64%',
      'NEURAL LINK     VERIFIED',
      'FIELD TEAM      EN ROUTE',
      'CLEARANCE       NINTH FLEET',
    ],
  ],
  uplink: [
    'NINTH FLEET  /  VAULT ACCESS',
    'SEALED DISPATCH',
    'GLASS SEA  /  LOCAL LINK',
    [
      'BEARER          CIVILIAN DRONE',
      'ACCESS          FLAG OFFICER',
      'SIGNATURE       DECODING',
      'CONTENTS        SEALED',
    ],
  ],
  market: [
    'FLEET COMMAND  /  SEALED',
    'SEALED ORDERS',
    'SIGNED  /  MINA SEN  /  ADMIRAL  /  +20 Y',
    [
      'SIGNATURE       ADMIRAL MINA SEN',
      'AUTHORITY       NINTH FLEET',
      'ISSUED          +20 YEARS',
      'CORES           THREE REQUIRED',
    ],
  ],
  roster: [
    'NINTH FLEET  /  FLAGSHIP',
    'KILL ORDER',
    'PREDICTED MUTINY IN SIX HOURS',
    [
      'SERA VALE       EXECUTE',
      'IVO SEN         EXECUTE',
      'NERA VOSS       EXECUTE',
      'ISSUED BY       THE CHOIR',
    ],
  ],
  charter: [
    'NINTH FLEET  /  COMMAND',
    'AUTHORITY KEY',
    'MERIDIAN  /  COMMAND LINK 03',
    [
      'COMMANDER       OREN VOSS',
      'KEYSPACE        FLEET RELAY 03',
      'TRANSFER        COMPLETE',
      'IFF PROFILE     NINTH FLEET',
    ],
  ],
  pass: [
    'NINTH FLEET  /  TRANSIT',
    'ACCESS VECTOR',
    'FLEET GATE  /  CLEARANCE 01',
    [
      'ROUTE           LAST VECTOR',
      'DESTINATION     MERIDIAN',
      'CLEARANCE       ONE OPERATOR',
      'GATE            ARMED',
    ],
  ],
  ticket: [
    'NINTH FLEET  /  COMMAND',
    'VOTE TOKEN',
    'MERIDIAN  /  FINAL COMMAND',
    [
      'VOSS            VERIFIED',
      'DECISION        ONE COMMAND',
      'COMMAND BUS     READY',
      'ISSUED          NINTH FLEET',
    ],
  ],
  memorial: [
    'NINTH FLEET  /  HONOR ROLL',
    'FALLEN CREW',
    'MERIDIAN  /  INCIDENT ARCHIVE',
    ['VALE            KIA', 'C. ARRI         KIA', 'Y. LEE          KIA', 'R. DAHL         KIA'],
  ],
};

// The rescue insert gets less than three seconds. Put the name, live
// waveform and cell together in the middle third seen by the moving lens.
function pulseMonitor() {
  return paint(1024, 1280, (g,w,h) => {
    g.fillStyle = '#04121a';
    g.fillRect(0,0,w,h);
    for (let i=0; i<32; i++) {
      g.fillStyle = i%4 ? '#0b2832' : '#163c46';
      g.fillRect(i*32,0,1,h);
      g.fillRect(0,i*40,w,1);
    }
    g.fillStyle='#86e6ea';
    g.font='600 29px monospace';
    g.fillText('RESCUE TEAM     /     LIFE SIGNS',75,320);
    g.fillRect(75,350,874,3);
    g.fillStyle='#f1ffff';
    g.font='700 123px Arial';
    g.fillText('ANA SEN',68,505);
    g.fillStyle='#5ef1c3';
    g.font='700 45px monospace';
    g.fillText('ALIVE     /     CELL 03',78,590);
    g.strokeStyle='#55ffdb';
    g.lineWidth=7;
    g.shadowBlur=21;
    g.shadowColor='#1ee6df';
    g.beginPath();
    for(let i=0;i<=870;i++) {
      const t=(i+11)%290;
      const pulse=(c,v)=>Math.exp(-(((t-c)/v)**2));
      g.lineTo(76+i,770+2*sin(i/3)-18*pulse(34,10)+22*pulse(80,5)-122*pulse(90,5)+52*pulse(106,7)-29*pulse(172,16));
    }
    g.stroke();
    g.shadowBlur=0;
    g.fillStyle='#87adbd';
    g.font='600 32px monospace';
    g.fillText('PULSE    78 / MIN',78,915);
    g.fillRect(75,950,874,3);
    for(let i=0;i<60;i++)g.fillRect(77+i*14.5,1020, i%5?2:7,i%5?14:30);
  });
}

function printPage(id) {
  if (id === 'ledger') return pulseMonitor();
  const [masthead, title, code, rows] = sheets[id] ?? sheets.filter;
  const danger = ['filter', 'market', 'roster'].includes(id),
    accent = danger ? '#ff9d55' : '#67e8ff',
    hot = danger ? '#ff5b3a' : '#f4b95f';
  return paint(1024, 1280, (g, w, h) => {
    const rnd = seeded(1301 + id.length * 97);
    g.fillStyle = '#030a10';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#071923';
    g.fillRect(35, 39, w - 70, h - 78);
    g.strokeStyle = accent;
    g.lineWidth = 5;
    g.strokeRect(35, 39, w - 70, h - 78);
    for (let y = 178; y < h - 112; y += 72) {
      g.strokeStyle = danger ? '#ff714414' : '#66ddff18';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(55, y);
      g.lineTo(w - 55, y);
      g.stroke();
    }
    g.fillStyle = '#0d2733';
    g.fillRect(55, 58, w - 110, 129);
    g.fillStyle = accent;
    g.font = "600 30px 'Arial Narrow',monospace";
    g.fillText(masthead, 77, 105);
    g.fillStyle = '#edfaff';
    g.font = "700 71px 'Arial Narrow',monospace";
    g.fillText(title, 74, 161, 866);
    g.fillStyle = hot;
    g.font = "600 30px 'Arial Narrow',monospace";
    g.fillText(code, 77, 237, 866);
    for (let i = 0; i < 4; i++) {
      const y = 302 + i * 150;
      g.fillStyle = i % 2 ? '#0a2531' : '#061d29';
      g.fillRect(66, y, w - 132, 116);
      g.strokeStyle = i === 1 && danger ? '#ff653f' : accent;
      g.lineWidth = 2;
      g.strokeRect(66, y, w - 132, 116);
      g.fillStyle = '#8defff';
      g.font = "600 35px 'Arial Narrow',monospace";
      g.fillText(String(i + 1).padStart(2, '0'), 93, y + 47);
      g.fillStyle = '#edfaff';
      g.font = "700 35px 'Arial Narrow',monospace";
      g.fillText(rows[i] ?? '', 161, y + 47, 748);
      g.fillStyle = i === 1 && danger ? '#ff8051' : '#5ce7ff';
      g.fillRect(162, y + 68, 554 - i * 41, 8);
      g.fillStyle = '#336577';
      for (let p = 0; p < 13; p++) g.fillRect(161 + p * 48, y + 91, 28 + (p % 3) * 7, 4);
    }
    g.fillStyle = '#061923';
    g.fillRect(55, 960, w - 110, 180);
    g.strokeStyle = hot;
    g.lineWidth = 3;
    g.strokeRect(55, 960, w - 110, 180);
    g.fillStyle = hot;
    g.font = "700 49px 'Arial Narrow',monospace";
    g.fillText(
      danger
        ? id === 'market'
            ? 'LOCKED'
            : id === 'roster'
              ? 'FORECAST'
              : 'TARGETING'
        : 'VERIFIED',
      82,
      1036,
    );
    g.fillStyle = '#73efff';
    g.font = "600 28px 'Arial Narrow',monospace";
    g.fillText('N9 / IFF / LIVE DATA', 83, 1092);
    for (let i = 0; i < 24; i++) {
      const x = 603 + i * 13;
      g.fillStyle = i % 4 === 0 ? hot : accent;
      g.fillRect(x, 1064 - rnd() * 32, 7, 44 + rnd() * 39);
    }
    g.strokeStyle = accent;
    g.lineWidth = 4;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(w * 0.5, 1148);
      g.lineTo(w * 0.5 + side * 194, 1148);
      g.lineTo(w * 0.5 + side * 232, 1193);
      g.lineTo(w * 0.5 + side * 378, 1193);
      g.stroke();
    }
  });
}

export function page(id) {
  const root = new T.Group(),
    danger = ['filter', 'market', 'roster'].includes(id),
    accent = danger ? 0xff7848 : 0x4eeaff,
    shell = new T.MeshStandardMaterial({ color: graphite, metalness: 0.78, roughness: 0.28 }),
    rim = new T.MeshStandardMaterial({ color: tungsten, metalness: 0.9, roughness: 0.23 }),
    display = new T.MeshBasicMaterial({ map: printPage(id), side: T.DoubleSide, toneMapped: false }),
    holo = new T.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.08,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
  const chassis = mount(
    root,
    new T.Mesh(new T.BoxGeometry(0.816, 1.035, 0.071, 3, 3, 2), shell),
    0,
    0,
    -0.034,
  );
  chassis.castShadow = chassis.receiveShadow = true;
  const bezel = mount(root, new T.Mesh(new T.BoxGeometry(0.785, 1.005, 0.031, 3, 3, 1), rim), 0, 0, 0.006);
  bezel.castShadow = bezel.receiveShadow = true;
  const screen = mount(root, new T.Mesh(new T.PlaneGeometry(0.703, 0.907), display), 0, 0, 0.038);
  screen.castShadow = screen.receiveShadow = true;
  const floating = mount(root, new T.Mesh(new T.PlaneGeometry(0.624, 0.816), holo), 0, 0.021, 0.061);
  floating.renderOrder = 1;
  const trace = new T.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 0.85,
    metalness: 0.42,
    roughness: 0.24,
  });
  for (const side of hands) {
    for (const [x, y, w, h, a] of [
      [side * 0.357, 0.288, 0.026, 0.005, -side * 0.45],
      [side * 0.357, -0.288, 0.026, 0.005, side * 0.52],
      [side * 0.368, -0.007, 0.004, 0.557, 0],
    ]) {
      const line = mount(root, new T.Mesh(new T.BoxGeometry(w, h, 0.007), trace), x, y, 0.067);
      line.rotation.z = a;
      line.renderOrder = 2;
    }
    for (const y of [-0.361, 0.361]) {
      const cap = mount(
        root,
        new T.Mesh(new T.BoxGeometry(0.063, 0.014, 0.012), trace),
        side * 0.353,
        y,
        0.055,
      );
      cap.renderOrder = 2;
    }
  }
  for (const y of [-0.456, 0.456]) {
    const edge = mount(root, new T.Mesh(new T.BoxGeometry(0.704, 0.035, 0.048), rim), 0, y, 0.029);
    edge.castShadow = edge.receiveShadow = true;
  }
  return root;
}
