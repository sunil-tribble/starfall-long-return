import { parts, mount, group, paint, tau, hands, ink, iron, steel, silver, brass, seeded } from './workshop.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const graphite = 0x151d25,
  tungsten = 0x606b70,
  ochre = 0xb77d3c,
  ember = -0xf07130,
  cyan = -0x54e7ff,
  amber = -0xffbd50;

// The legacy export name remains at the call sites, but the object is now the
// fleet's palm-sized autonomous rescue skiff. Its long axis preserves every
// water, desk and launch mark without retaining the old folded silhouette.
export function paperBoat(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(graphite, 0, 0.105, 0, 0.93, 0.14, 0.29, 0.038);
  b.block(tungsten, 0, 0.158, 0, 0.72, 0.07, 0.22, 0.024);
  b.block(ink, 0, 0.193, 0, 0.48, 0.04, 0.148, 0.012);
  b.block(ochre, 0.106, 0.219, 0, 0.174, 0.026, 0.106, 0.007);
  b.block(amber, 0.108, 0.237, 0.079, 0.104, 0.009, 0.008, 0.002);
  b.block(amber, 0.108, 0.237, -0.079, 0.104, 0.009, 0.008, 0.002);
  for (const side of hands) {
    b.block(tungsten, side * 0.254, 0.099, 0, 0.176, 0.095, 0.365, 0.019, [0, 0, -side * 0.11]);
    b.block(graphite, side * 0.291, 0.125, 0, 0.126, 0.052, 0.296, 0.012, [0, 0, -side * 0.16]);
    b.block(cyan, side * 0.325, 0.135, 0.112, 0.061, 0.011, 0.01, 0.002);
    b.block(cyan, side * 0.325, 0.135, -0.112, 0.061, 0.011, 0.01, 0.002);
    b.tube(iron, side * 0.387, 0.108, 0, 0.071, 0.113, 0.061, [0, 0, PI / 2], 10);
    b.tube(amber, side * 0.454, 0.108, 0, 0.042, 0.012, 0.042, [0, 0, PI / 2], 10);
    b.rod(steel, [side * 0.199, 0.19, 0.112], [side * 0.424, 0.116, 0.148], 0.012, 0.008, 6);
    b.rod(steel, [side * 0.199, 0.19, -0.112], [side * 0.424, 0.116, -0.148], 0.012, 0.008, 6);
  }
  b.block(tungsten, -0.402, 0.1, 0, 0.09, 0.138, 0.23, 0.016);
  b.block(ember, -0.455, 0.1, 0, 0.016, 0.049, 0.086, 0.003);
  b.build(root);
  return root;
}

function legacyWhistle(stage) {
  const root = new T.Group(),
    b = parts(stage),
    along = [0, 0, PI / 2];
  const body = new T.Shape();
  body.moveTo(-0.42, -0.081);
  body.lineTo(0.36, -0.081);
  body.lineTo(0.48, -0.035);
  body.lineTo(0.48, 0.035);
  body.lineTo(0.36, 0.081);
  body.lineTo(-0.42, 0.081);
  body.closePath();
  for (const x of [-0.246, -0.067, 0.116]) {
    const hole = new T.Path();
    hole.absarc(x, 0, 0.041, 0, tau);
    body.holes.push(hole);
    b.tube(ink, x, 0, 0, 0.043, 0.063, 0.043, [PI / 2, 0, 0]);
    b.rim(0xe2af6f, x, 0, 0.061, 0.049, 0.0064);
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12;
      b.block(0x85432c, x + 0.063 * cos(a), 0.063 * sin(a), 0.055, 0.008, 0.003, 0.002, 0, [0, 0, a]);
    }
  }
  b.add(
    new T.ExtrudeGeometry(body, { depth: 0.09, bevelThickness: 0.013, bevelSize: 0.011, bevelSegments: 3 }),
    brass,
    0,
    0,
    -0.045,
  );
  for (const side of hands)
    b.rod(0xecd5a2, [-0.42, 0.085 * side, 0.019], [0.367, 0.085 * side, 0.019], 0.008);
  for (const x of [-0.401, -0.363, 0.229, 0.265, 0.312])
    b.block(0x925324, x, 0, 0.049, 0.009, 0.158, 0.02, 0.002);
  b.block(ink, 0.362, 0, 0.055, 0.047, 0.08, 0.012);
  b.block(brass, 0.355, 0, 0.063, 0.043, 0.076, 0.008, 0.002, [0, 0.24, 0]);
  b.block(iron, 0.476, 0, 0, 0.029, 0.094, 0.095, 0.016);
  b.rim(brass, -0.485, 0, 0, 0.075, 0.014);
  b.rim(0xe1ac6f, -0.535, 0, 0, 0.041, 0.009, [PI / 2, 0, 0]);
  for (const k of hands)
    b.hose(
      0x59291c,
      [
        [-0.571, 0, k * 0.018],
        [-0.804, -0.132, k * 0.024],
        [-1.33, -0.163, k * 0.052],
        [-1.87, 0.081, k * 0.032],
      ],
      0.011,
    );
  b.build(root);
  return root;
}

// Phase locator: the old audio role remains, but its visible body is a fleet
// oscillator with recessed ports and a shielded data lead.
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

function legacyBoots(stage) {
  const root = new T.Group();
  for (const side of hands) {
    const shoe = group(root, side * 0.166, 0, -side * 0.14),
      b = parts(stage);
    shoe.rotation.y = 0.31 * side;
    b.loft(ink, [
      [0.005, 0.03, 0.09, 0.064],
      [0.008, 0.132, 0.22, 0.067],
      [0.037, 0.134, 0.221, 0.067],
      [0.061, 0.13, 0.216, 0.067],
    ]);
    b.loft(
      0x6a3325,
      [
        [0.057, 0.129, 0.216, 0.067],
        [0.082, 0.126, 0.211, 0.065],
        [0.139, 0.12, 0.193, 0.058],
        [0.165, 0.116, 0.166, 0.036],
        [0.246, 0.104, 0.117, -0.023],
        [0.29, 0.11, 0.105, -0.038],
        [0.34, 0.103, 0.114, -0.043],
        [0.434, 0.116, 0.115, -0.041],
        [0.459, 0.118, 0.121, -0.044],
        [0.478, 0.122, 0.128, -0.04],
        [0.482, 0.113, 0.112, -0.04],
      ],
      28,
      0.048,
    );
    b.tube(0x155569, 0, 0.473, -0.04, 0.113, 0.011);
    b.rim(0x779993, 0, 0.477, -0.04, 0.11, 0.002, [PI / 2, 0, 0]);
    // Worn toe welt, saddle seams and wrinkled ankle bellows.
    b.loft(
      0x412d28,
      [
        [0.048, 0.132, 0.22, 0.067],
        [0.061, 0.133, 0.218, 0.067],
        [0.073, 0.13, 0.215, 0.067],
      ],
      28,
      0.043,
    );
    b.loft(
      0x6e2e24,
      [
        [0.39, 0.114, 0.117, -0.044],
        [0.406, 0.118, 0.12, -0.043],
        [0.416, 0.115, 0.118, -0.042],
      ],
      32,
      0.054,
    );
    for (const k of hands) {
      b.hose(
        0x46291f,
        [
          [0.104 * k, 0.074, 0.183],
          [0.114 * k, 0.13, 0.108],
          [0.084 * k, 0.181, 0.112],
          [0.067 * k, 0.254, 0.048],
          [0.069 * k, 0.394, 0.051],
        ],
        0.0053,
      );
      b.hose(
        0x3f221a,
        [
          [0.099 * k, 0.077, -0.064],
          [0.098 * k, 0.17, -0.048],
          [0.1 * k, 0.24, -0.038],
          [0.114 * k, 0.428, -0.043],
        ],
        0.0043,
      );
      for (let j = 0; j < 13; j++) {
        const y = 0.256 + j * 0.012;
        b.rod(0xaf8057, [0.075 * k, y, 0.047], [0.075 * k, y + 0.006, 0.047], 0.0012, 0.0012, 5);
      }
    }
    for (let j = 0; j < 37; j++) {
      const a = (j * tau) / 37;
      const v = (h) => [0.132 * cos(h), 0.068, 0.067 + 0.217 * sin(h)];
      b.rod(0xb27d4d, v(a), v(a + 0.079), 0.0019, 0.0019, 5);
    }
    b.rim(0x40291e, 0, 0.48, -0.04, 0.119, 0.011, [PI / 2, 0, 0]);
    b.tube(0xc05b31, 0, 0.432, -0.041, 0.117, 0.03, 0.119);
    b.block(0x744532, 0, 0.494, -0.15, 0.043, 0.091, 0.019, 0.007);
    for (let i = 0; i < 5; i++) {
      const y = 0.222 + 0.038 * i;
      const z = i === 0 ? 0.116 : 0.074;
      for (const k of hands) {
        b.rim(brass, k * 0.044, y, z, 0.012, 0.003, undefined, tau, 14);
        b.rod(0xb87443, [k * 0.044, y, z + 0.005], [-k * 0.044, y + 0.031, 0.078], 0.004);
      }
    }
    b.build(shoe);
  }
  return root;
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

function legacyMinnow(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.dome(silver, 0, 0, 0, 0.096, 0.033, 0.021);
  b.dome(0x22766c, 0, 0.013, 0, 0.086, 0.025, 0.021);
  b.rod(brass, [-0.084, 0.002, 0], [-0.134, 0.036, 0], 0.012, 0.004);
  b.rod(brass, [-0.084, 0.002, 0], [-0.134, -0.036, 0], 0.012, 0.004);
  for (const side of hands) b.dome(ink, 0.063, 0.01, 0.016 * side, 0.006, 0.006, 0.004);
  const fish = b.build(root);
  fish.scale.setScalar(0.59);
  root.swim = (t) => {
    fish.position.set(0.021 * cos(t * 3), 0.006 + 0.011 * sin(t * 5.1), 0.029 * sin(t * 2));
    fish.rotation.set(-0.167 * cos(t * 4), t * 2.74 + 0.091 * sin(t * 13), 0.119 * cos(t * 7));
  };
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

function legacyLoaf(stage) {
  const root = new T.Group();
  const flour = paint(512, 512, (g) => {
    const rnd = seeded(944);
    g.fillStyle = '#a65220';
    g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 53000; j++) {
      const white = rnd() > 0.75;
      g.fillStyle = white ? '#ffdf9d34' : '#4627141a';
      const r = 1.2 + rnd() * 2;
      g.fillRect(rnd() * 512, rnd() * 512, r, r);
    }
  });
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.924, map: flour });
  const crust = new T.SphereGeometry(1, 128, 72);
  const p = crust.attributes.position,
    c = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const u = 3.28 * (x - 0.27 * z + 0.021 * sin(z * 7.23));
    const line = Math.abs(Math.sin(u * PI));
    const cut =
      (1 - smooth(0.072, 0.67, line)) * smooth(0.392, 0.752, y) * (1 - smooth(0.361, 0.816, Math.abs(z)));
    const bake = 0.742 + 0.472 * y + 0.18 * cos(z * 8.047 + x * 13) * cos(z * 13.28);
    const score = 0.266 * cut + 0.771 * smooth(0.451, 0.94, cut);
    c.push(bake + score, bake + 1.62 * score, bake + 1.99 * score);
    const h = 0.066 + 0.119 * y + 0.00196 * sin(z * 17.3) * sin(x * 26.4) - 0.012 * cut;
    p.setXYZ(i, 0.236 * x, Math.max(-0.041, h), 0.157 * z);
  }
  crust.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  crust.computeVertexNormals();
  const bread = mount(root, new T.Mesh(crust, mat));
  bread.castShadow = bread.receiveShadow = true;
  return root;
}

// The small desk objects retain their footprint but now read as emergency
// oxygen cells, with a valve pair and live capacity strip instead of food.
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

function legacyWeddingBand(stage) {
  const root = new T.Group();
  const metal = new T.MeshStandardMaterial({
    color: 0xffad44,
    metalness: 0.98,
    roughness: 0.179,
    envMap: stage.probe,
    envMapIntensity: 2.84,
  });
  const cross = [
    [0.097, -0.019],
    [0.099, -0.021],
    [0.112, -0.021],
    [0.117, -0.016],
    [0.117, 0.017],
    [0.112, 0.023],
    [0.099, 0.023],
    [0.097, 0.019],
    [0.097, -0.019],
  ];
  const geo = new T.LatheGeometry(
    cross.map((a) => new T.Vector2(...a)),
    64,
  );
  const ring = mount(root, new T.Mesh(geo, metal));
  ring.castShadow = true;
  for (const y of [0.012, -0.012]) {
    const seam = mount(root, new T.Mesh(new T.TorusGeometry(0.117, 0.0025, 6, 64), metal), 0, y, 0);
    seam.rotation.x = Math.PI / 2;
  }
  return root;
}

// A spent command band: segmented, blackened and carrying one faint diagnostic
// sector rather than a decorative wedding-metal read.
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
      b.block(i === 1 ? ember : ochre, 0.112 * cos(a), 0.027, 0.112 * sin(a), 0.035, 0.009, 0.009, 0.002, turn);
  }
  b.rim(ink, 0, 0, 0, 0.083, 0.009, [PI / 2, 0, 0], tau, segments);
  b.build(root);
  return root;
}

const sheets = {
  ledger: [
    'NINTH FLEET  /  COMBAT MEDICAL',
    'BIOSIGNAL REGISTER',
    'DEAD RECKONING  /  DEPTH SCAN 041',
    [
      'STRIKE TEAM     DEAD RECKONING',
      'ANA SEN         LOST  /  DEPTH 041',
      'LAST PULSE      03:14:08',
      'IFF GHOST       CONTACT RETAINED',
    ],
  ],
  filter: [
    'NINTH FLEET  /  IFF CONTROL',
    'PREDICTED TREASON',
    'AUTO-RETASK ORDER  /  ACTIVE',
    ['MERIDIAN        FRIEND  /  FLAGSHIP', 'TREASON MODEL   97.2% CONFIDENCE', 'IFF TURN        ARMED ON TRIGGER', 'ESCORTS         REASSIGN TO FOE'],
  ],
  medical: ['NINTH FLEET  /  MEDICAL', 'RECOVERY PROTOCOL', 'SEN  /  TRIAGE CHANNEL 07', ['OXYGEN RESERVE  64%', 'NEURAL LINK     VERIFIED', 'FIELD TEAM      EN ROUTE', 'CLEARANCE       NINTH FLEET']],
  market: ['FLEET COMMAND  /  SEALED', 'KILL ORDER', 'SIGNED  /  MINA SEN  /  ADMIRAL  /  +20 Y', ['SUBJECT         MERIDIAN COMMAND', 'AUTHORITY       NINTH FLEET', 'PREDICTION      TREASON CONFIRMED', 'SIGNATURE       MINA SEN  /  +20 Y']],
  roster: [
    'NINTH FLEET  /  FLAGSHIP',
    'KILL ORDER',
    'MERIDIAN  /  SENTENCE IN ADVANCE',
    ['VALE            KILLED TOMORROW', 'SEN             ACCOMPLICE', 'VOSS            MUTINY  +06 H', 'ISSUED BY       THE CHOIR'],
  ],
  charter: [
    'NINTH FLEET  /  COMMAND',
    'AUTHORITY KEY',
    'MERIDIAN  /  COMMAND LINK 03',
    ['COMMANDER       OREN VOSS', 'KEYSPACE        FLEET RELAY 03', 'TRANSFER        COMPLETE', 'IFF PROFILE     NINTH FLEET'],
  ],
  pass: ['NINTH FLEET  /  TRANSIT', 'ACCESS VECTOR', 'FLEET GATE  /  CLEARANCE 01', ['ROUTE           LAST VECTOR', 'DESTINATION     MERIDIAN', 'CLEARANCE       ONE OPERATOR', 'GATE            ARMED']],
  ticket: [
    'NINTH FLEET  /  COMMAND',
    'VOTE TOKEN',
    'MERIDIAN  /  FINAL COMMAND',
    ['VOSS            VERIFIED', 'DECISION        ONE COMMAND', 'COMMAND BUS     READY', 'ISSUED          NINTH FLEET'],
  ],
  memorial: [
    'NINTH FLEET  /  HONOR ROLL',
    'FALLEN CREW',
    'MERIDIAN  /  INCIDENT ARCHIVE',
    ['VALE            KIA', 'C. ARRI         KIA', 'Y. LEE          KIA', 'R. DAHL         KIA'],
  ],
};

function printPage(id) {
  const [masthead, title, code, rows] = sheets[id] ?? sheets.filter;
  const danger = ['ledger', 'filter', 'market', 'roster'].includes(id),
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
      danger ? (id === 'ledger' ? 'TRACK LOST' : id === 'market' ? 'EXECUTE' : id === 'roster' ? 'FORECAST' : 'TARGETING') : 'VERIFIED',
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
    danger = ['ledger', 'filter', 'market', 'roster'].includes(id),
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
  const chassis = mount(root, new T.Mesh(new T.BoxGeometry(0.816, 1.035, 0.071, 3, 3, 2), shell), 0, 0, -0.034);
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
      [side * 0.267, 0.244, 0.13, 0.006, -side * 0.45],
      [side * 0.235, -0.271, 0.108, 0.006, side * 0.52],
      [side * 0.285, -0.007, 0.008, 0.392, 0],
    ]) {
      const line = mount(root, new T.Mesh(new T.BoxGeometry(w, h, 0.007), trace), x, y, 0.067);
      line.rotation.z = a;
      line.renderOrder = 2;
    }
    for (const y of [-0.361, 0.361]) {
      const cap = mount(root, new T.Mesh(new T.BoxGeometry(0.063, 0.014, 0.012), trace), side * 0.353, y, 0.055);
      cap.renderOrder = 2;
    }
  }
  for (const y of [-0.456, 0.456]) {
    const edge = mount(root, new T.Mesh(new T.BoxGeometry(0.704, 0.035, 0.048), rim), 0, y, 0.029);
    edge.castShadow = edge.receiveShadow = true;
  }
  return root;
}
