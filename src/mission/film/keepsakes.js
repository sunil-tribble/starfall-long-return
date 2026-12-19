import {
  parts,
  mount,
  group,
  paint,
  tau,
  smooth,
  hands,
  ink,
  iron,
  silver,
  brass,
  white,
  seeded,
} from './workshop.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;

const linen = '#f3e4bd',
  navy = '#143344',
  earth = '#a33f2c',
  sea = '#166e9e';
function card(heading, code, color) {
  return paint(1024, 512, (g) => {
    const rnd = seeded(7481);
    g.fillStyle = linen;
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = color;
    g.fillRect(0, 0, 1024, 135);
    g.fillRect(0, 377, 1024, 135);
    g.fillStyle = linen;
    g.font = 'bold 58px monospace';
    g.fillText(heading, 48, 86);
    g.fillText(code, 710, 463);
    g.fillStyle = color;
    g.fillRect(18, 148, 988, 6);
    g.fillRect(18, 360, 988, 6);
    g.fillStyle = navy;
    g.font = 'bold 110px monospace';
    g.fillText(code, 48, 293);
    for (let i = 0; i < 32; i++) {
      g.fillRect(568 + i * 12, 197, 2 + 8 * rnd(), 115);
    }
    for (let i = 0; i < 28; i++) g.fillRect(465, 16 + i * 18, 2.6, 8);
    for (let i = 0; i < 34000; i++) {
      g.fillStyle = rnd() > 0.5 ? '#19130818' : '#fff8e12b';
      g.fillRect(rnd() * 1024, rnd() * 512, 1.4, 1.6);
    }
  });
}

// Origami triangles are double-sided physical folds. UVs follow each face
// across its crease, so the same coupon survives the cut to Mina's desk.
export function paperBoat() {
  const root = new T.Group();
  for (const sign of hands) {
    const geom = new T.BufferGeometry();
    const p = [],
      u = [];
    function face(a, b, c, ua, ub, uc) {
      p.push(...a, ...b, ...c);
      u.push(...ua, ...ub, ...uc);
    }
    const toe = [-0.5, 0.234, 0],
      stern = [0.5, 0.234, 0];
    const rim = [0, 0.145, 0.191 * sign],
      keel = [0, -0.026, 0.096 * sign];
    const left = [-0.285, 0.003, 0.045 * sign],
      right = [0.285, 0.003, 0.045 * sign];
    face(toe, left, rim, [0, 0.88], [0.216, 0.014], [0.51, 0.584]);
    face(left, keel, rim, [0.216, 0.014], [0.51, 0], [0.51, 0.584]);
    face(rim, keel, right, [0.51, 0.584], [0.51, 0], [0.78, 0.014]);
    face(right, stern, rim, [0.78, 0.014], [1, 0.88], [0.51, 0.584]);
    const tip = [0.005, 0.352, 0],
      a = [-0.312, 0.02, 0],
      b = [0.312, 0.02, 0];
    const fold = [0.006, 0.07, 0.093 * sign];
    face(a, fold, tip, [0.13, 0.91], [0.42, 0.22], [0.57, 0.72]);
    face(tip, fold, b, [0.57, 0.72], [0.42, 0.22], [0.92, 0.93]);
    face(a, left, keel, [0, 0], [1, 0], [0, 1]);
    face(b, keel, right, [0, 0], [1, 0], [0, 1]);
    face(a, keel, b, [0, 0], [0.48, 0.67], [1, 0]);
    geom.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geom.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    geom.computeVertexNormals();
    const mat = new T.MeshStandardMaterial({
      side: T.DoubleSide,
      roughness: 0.77,
      map: card('HARBOR  /  ONE MEAL', 'R-06', sign === 1 ? sea : earth),
    });
    const hull = mount(root, new T.Mesh(geom, mat));
    hull.castShadow = hull.receiveShadow = true;
  }
  return root;
}

export function whistle(stage) {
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

export function minnow(stage) {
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

export function loaf(stage) {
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

export function weddingBand(stage) {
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

const sheets = {
  ledger: [
    'BELL CUT',
    'NIGHT SHIFT',
    'DOCK  04 / TIME RECORD',
    [
      '19:00   O. VOSS      IN',
      '19:05   L. SAHN      IN',
      '19:07   A. SEN       IN',
      '19:12   T. REVAN     IN',
      '19:14   K. NENE      IN',
    ],
  ],
  filter: [
    'AUREON',
    'LIVE TEST',
    'CLASSIFICATION ORDER',
    ['WEST PIER     /    LIVE', 'MATCH ONLY BLUE HULLS', 'REJECT OTHERS AS DECOYS'],
  ],
  medical: ['REEDBANK', 'DISCHARGE', 'A. SEN     /   RECOVERY', []],
  market: ['REEDBANK', 'PROVISIONS', 'MINA  /  HOUSEHOLD', []],
  roster: [
    'NACRE',
    'PASSENGERS',
    'HARBOR FERRY    /    06',
    ['I. SEN       DOCKMASTER', 'N. VOSS       MUSIC TUTOR', 'S. VALE       DECEASED'],
  ],
  charter: [
    'TIDE ENGINE',
    'LICENSE',
    'VOICE CLEARANCE',
    ['OREN VOSS', 'HARBOR CALL     03', 'TRANSFER COMPLETE'],
  ],
  pass: ['UNION QUAY', 'PASSAGE', 'GUILD OFFER', ['LAST DEPARTURE', 'FIRST HARBOR', 'ADMIT ONE']],
  ticket: [
    'TIDE ENGINE',
    'BOARDING',
    'FINAL CROSSING   /  01',
    ['NERA VOSS', 'FIRST HARBOR    /    01', 'ADMIT ONE'],
  ],
  memorial: [
    'LIFEBOAT',
    'NO. 06',
    'EMBER RIFT    /   FIRE',
    ['VALE', 'C. ARRI', 'Y. LEE', 'R. DAHL', 'M. QUAY'],
  ],
};

function printPage(id) {
  const [masthead, title, code, rows] = sheets[id];
  return paint(768, 980, (g, w, h) => {
    const rnd = seeded(203);
    g.fillStyle = linen;
    g.fillRect(0, 0, w, h);
    g.fillStyle = id === 'ticket' || id === 'pass' || id === 'ledger' ? earth : navy;
    g.fillRect(0, 0, w, 156);
    g.fillStyle = linen;
    g.font = '28px monospace';
    g.fillText(masthead, 42, 46);
    g.font = 'bold 83px monospace';
    g.fillText(title, 38, 132, 673);
    g.font = 'bold 38px monospace';
    g.fillStyle = navy;
    g.fillText(code, 45, 221);
    g.lineWidth = 2;
    g.strokeStyle = navy;
    g.strokeRect(47, 266, 666, 476);
    for (let i = 0; i < 5; i++) {
      const y = 273 + 95 * i;
      g.fillStyle = i % 2 ? '#c8cdbb68' : '#fff4d74c';
      g.fillRect(49, y, 661, 89);
      g.fillStyle = id === 'roster' && i === 2 ? earth : navy;
      g.font = 'bold 40px monospace';
      g.fillText(rows[i] ?? '', 70, y + 56, 620);
    }
    if (id === 'medical') {
      for (let i = 0; i < 3; i++) {
        const y = 352 + 143 * i;
        g.lineWidth = 8;
        g.strokeStyle = [navy, sea, earth][i];
        g.fillStyle = g.strokeStyle;
        g.beginPath();
        g.moveTo(123, y);
        g.lineTo(329, y);
        g.lineTo(380, y - 37);
        g.lineTo(599, y - 37);
        g.stroke();
        for (const [x, v] of [
          [120, y],
          [612, y - 37],
        ]) {
          g.beginPath();
          g.arc(x, v, 15, 0, tau);
          g.stroke();
        }
        g.font = 'italic 37px Georgia';
        g.fillText(['Power', 'Phone', '?'][i], 179, y - 18);
      }
    }
    if (id === 'market') {
      g.fillStyle = navy;
      g.rotate(-0.05);
      g.font = 'italic 58px Georgia';
      ['milk', 'two pears', '1 litre of seawater'].forEach((line, i) => g.fillText(line, 74, 399 + i * 122));
    }
    g.font = 'bold 33px monospace';
    g.fillStyle = navy;
    g.fillText('06     812 · 22 · 041', 50, 876);
    for (let i = 0; i < 77; i++) g.fillRect(51 + i * 4.1, 889, 1 + 2 * rnd(), 43);
    g.save();
    g.translate(528, 848);
    g.rotate(-0.112);
    g.strokeStyle = earth;
    g.lineWidth = 6;
    g.strokeRect(-114, -46, 245, 82);
    g.fillStyle = earth;
    g.font = 'bold 44px monospace';
    g.fillText(id === 'ledger' ? 'ON SHIFT' : 'FILED', -91, 13);
    g.restore();
    if (id === 'filter' || id === 'charter') {
      g.font = 'italic 64px Georgia';
      g.fillStyle = navy;
      g.fillText(id === 'filter' ? 'Sera Vale' : 'Oren Voss', 248, 684);
    }
    for (let i = 0; i < 27000; i++) {
      g.fillStyle = rnd() > 0.5 ? '#2d181319' : '#fffbe22c';
      g.fillRect(rnd() * w, rnd() * h, 1.4, 1.6);
    }
  });
}

export function page(id) {
  const root = new T.Group();
  const geo = new T.PlaneGeometry(0.785, 1, 32, 12),
    p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i);
    p.setZ(i, 0.096 * x * x + 0.0015 * sin(y * 34 + x * 9) + 0.012 * (1 - Math.exp(-Math.abs(x) * 46)));
  }
  geo.computeVertexNormals();
  const material = new T.MeshStandardMaterial({ map: printPage(id), roughness: 0.85, side: T.DoubleSide });
  const item = mount(root, new T.Mesh(geo, material));
  item.castShadow = item.receiveShadow = true;
  return root;
}
