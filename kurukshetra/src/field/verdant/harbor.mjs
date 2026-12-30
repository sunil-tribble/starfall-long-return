// Pilot lights on Ember Rift's two tidal aprons. Each fitting is a single
// rigid assembly, with the optical center shared by the rain-mist pass.
import { parts } from '../terrain-assembly.mjs';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;
export const optic = [0, 1.28, 0];
const warm = -0xffb146;
const radial = (a, radius, y, offset = 0) => [
  radius * sin(a) + offset * cos(a),
  y,
  radius * cos(a) - offset * sin(a),
];

// Each face of the porcelain has its own normal all the way to the tip.
function blade(b, angle, sections, facets) {
  const rings = sections.map(([r, y, width, depth, turn = 0]) => {
    const a = angle + turn;
    return [
      radial(a, r + depth, y),
      radial(a, r, y, width),
      radial(a, r - depth, y),
      radial(a, r, y, -width),
    ];
  });
  for (let j = 0; j < 4; j++) {
    const k = (j + 1) % 4,
      vertices = [];
    for (let i = 1; i < rings.length; i++) {
      const lo = rings[i - 1],
        hi = rings[i];
      vertices.push(...lo[j], ...lo[k], ...hi[j]);
      if (i < rings.length - 1) vertices.push(...lo[k], ...hi[k], ...hi[j]);
    }
    const panel = new T.BufferGeometry();
    panel.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    panel.computeVertexNormals();
    b.part(panel, facets[j], 0, 0, 0);
  }
}

function cairn(b) {
  const hull = 0x526476,
    dark = 0x1d2732,
    white = 0xd8d7c8,
    paint = 0xee7827;
  b.tube(0, -0.04, 0, 0.79, 0.44, dark, 0.7, 8);
  b.tube(0, 0.179, 0, 0.74, 0.09, hull, 0.74, 8);
  b.tube(0, 0.26, 0, 0.54, 0.092, dark, 0.51, 8);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4;
    b.box(...radial(a, 0.594, 0.227), 0.373, 0.062, 0.149, i % 2 ? hull : paint, 0, a);
    b.box(...radial(a, 0.664, 0.141), 0.296, 0.046, 0.079, i % 2 ? dark : warm, 0, a);
  }
  // Open truss legs carry the weather hood above a caged rotating lens.
  b.tube(0, 0.609, 0, 0.211, 0.68, dark, 0.164, 8);
  for (let i = 0; i < 4; i++) {
    const a = (PI * (i + 0.5)) / 2;
    b.rod(radial(a, 0.445, 0.294), radial(a, 0.213, 1.05), 0.106, hull);
    b.rod(radial(a, 0.52, 0.34), radial(a, 0.382, 0.796), 0.047, paint);
    b.box(...radial(a, 0.421, 0.362), 0.269, 0.16, 0.23, white, 0, a);
    b.rod(radial(a, 0.237, 1.09), radial(a, 0.237, 1.49), 0.025, dark);
    b.box(...radial(a, 0.525, 0.413), 0.182, 0.052, 0.042, 0x264569, 0, a);
    for (let j = -1; j <= 1; j++)
      b.box(...radial(a, 0.385, 1.081, j * 0.055), 0.027, 0.054, 0.035, hull, 0, a);
  }
  b.tube(0, 0.99, 0, 0.318, 0.2, paint, 0.393, 8);
  b.tube(0, 1.09, 0, 0.406, 0.103, dark, 0.406, 8);
  b.tube(...optic, 0.18, 0.34, warm, 0.18, 12);
  b.tube(0, 1.462, 0, 0.31, 0.077, white, 0.31, 8);
  b.tube(0, 1.51, 0, 0.313, 0.038, warm, 0.24, 8);
  b.tube(0, 1.556, 0, 0.248, 0.067, hull, 0.218, 8);
  for (let j = -2; j <= 2; j++) b.box(j * 0.067, 1.59, 0, 0.033, 0.036, 0.24, dark);
  for (const x of [-0.39, 0.39]) {
    b.box(x, 0.355, 0.475, 0.18, 0.27, 0.21, dark);
    b.box(x, 0.513, 0.475, 0.24, 0.078, 0.259, white);
    b.box(x, 0.376, 0.59, 0.12, 0.064, 0.04, -0xffad32);
  }
}

// The Clade has no flat panels. Curl each rib round the throat, sharing
// the normals along its length so the highlight flows into the horn.
function tendril(b, angle, rows, color) {
  const xyz = [],
    indices = [],
    sides = 7;
  for (let i = 0; i < rows.length; i++) {
    const [r, y, width, depth, twist = 0] = rows[i];
    const first = xyz.length / 3,
      last = i === rows.length - 1;
    if (last) xyz.push(...radial(angle + twist, r, y));
    for (let j = 0; j < sides; j++) {
      const a = (j * 2 * PI) / sides;
      if (!last) xyz.push(...radial(angle + twist, r + depth * cos(a), y, width * sin(a)));
      if (!i) continue;
      const lo = first - sides + j,
        next = first - sides + ((j + 1) % sides);
      indices.push(lo, next, last ? first : lo + sides);
      if (!last) indices.push(next, next + sides, lo + sides);
    }
  }
  const skin = new T.BufferGeometry();
  skin.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  skin.setIndex(indices);
  skin.computeVertexNormals();
  b.part(skin, color, 0, 0, 0);
}

function serein(b) {
  const shell = 0x412028,
    coral = 0x962629,
    horn = 0xe2b27b;
  b.part(new T.SphereGeometry(1, 12, 8).scale(0.63, 0.59, 0.62), shell, 0, 0.31, 0);
  b.part(new T.SphereGeometry(1, 10, 8).scale(0.269, 0.56, 0.269), 0x9d2726, 0, 0.811, 0);
  b.part(new T.SphereGeometry(1, 12, 8).scale(0.22, 0.27, 0.22), -0xff4817, ...optic);
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * PI) / 7 + 0.16;
    const reach = 0.54 + 0.09 * sin(4.61 * i);
    const tip = i % 2 ? 1.66 : 1.22 + 0.12 * sin(i);
    tendril(
      b,
      a,
      [
        [0.35, 0.13, 0.132, 0.12],
        [0.519, 0.37, 0.246, 0.166, 0.11],
        [0.49, 0.61, 0.185, 0.105, 0.208],
        [0.32, 0.845, 0.128, 0.095, 0.283],
        [0.288, 0.978, 0.095, 0.083, 0.305],
        [0.342, 1.107, 0.061, 0.054, 0.36],
        [reach, tip, 0, 0, 0.37],
      ],
      i % 2 ? coral : 0x752229,
    );
    tendril(
      b,
      a + 0.32,
      [
        [0.53, -0.17, 0.141, 0.155],
        [0.655, 0.091, 0.196, 0.154],
        [0.69, 0.254, 0.121, 0.104, -0.072],
        [0.883, 0.493 + 0.092 * cos(i), 0, 0, -0.15],
      ],
      0x69302a,
    );
    tendril(
      b,
      a + 0.31,
      [
        [0.337, 0.924, 0.071, 0.053],
        [0.411, 1.061, 0.074, 0.055, 0.043],
        [0.423, 1.067 + (tip - 1.067) * 0.43, 0.047, 0.047, 0.059],
        [reach + 0.026, tip + 0.056, 0, 0, 0.069],
      ],
      horn,
    );
    b.part(new T.IcosahedronGeometry(0.059), -0xff471b, ...radial(a + 0.17, 0.588, 0.626));
  }
}

function oruun(b) {
  const ink = 0x242947,
    nacre = 0xebe4df,
    lilac = 0x9a9ac4,
    gilt = 0xf1bd78;
  b.tube(0, -0.024, 0, 0.69, 0.426, ink, 0.61, 6);
  b.tube(0, 0.208, 0, 0.65, 0.058, gilt, 0.61, 6);
  b.tube(0, 0.467, 0, 0.45, 0.486, 0x404675, 0.084, 6);
  b.tube(0, 0.346, 0, 0.453, 0.039, -0x67bfee, 0.429, 6);
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3;
    const tall = i % 2 === 1;
    const tip = tall ? 1.668 : 0.94;
    blade(
      b,
      a,
      [
        [0.557, -0.168, 0.221, 0.159],
        [0.666, 0.179, 0.245, 0.154],
        [0.464, 0.719, 0.109, 0.085, 0.186],
        [0.36, tip, 0, 0, 0.354],
      ],
      [nacre, 0x5f688c, ink, lilac],
    );
    blade(
      b,
      a + PI / 6,
      [
        [0.53, 0.056, 0.137, 0.111],
        [0.652, 0.267, 0.087, 0.061],
        [0.46, 0.6, 0, 0],
      ],
      [0x6d93c2, nacre, lilac, -0x4ddffe],
    );
    b.rod(radial(a, 0.818, 0.178), radial(a + 0.186, 0.549, 0.718), 0.014, gilt);
    if (tall) {
      b.rod(radial(a + 0.186, 0.549, 0.718), radial(a + 0.354, 0.36, 1.658), 0.009, gilt);
      b.part(new T.OctahedronGeometry(0.051), -0x80d5ff, ...radial(a + 0.186, 0.55, 0.719));
    }
  }
  // Three gold gimbals suspend the warm pilot inside a cold, split spindle.
  b.part(new T.OctahedronGeometry(1).scale(0.154, 0.316, 0.154), -0x58dfff, 0, 0.829, 0);
  b.part(new T.OctahedronGeometry(0.178), warm, ...optic);
  for (let i = 0; i < 3; i++) {
    const arc = new T.TorusGeometry(0.266, 0.016, 4, 24).rotateX(0.525).rotateY((i * PI) / 3);
    b.part(arc, gilt, ...optic);
  }
}

export function pilotLight(faction) {
  const b = parts();
  [cairn, serein, oruun][faction](b);
  return b.mesh();
}

// The inner instrument moves separately. Each apron can survey the sky
// without moving the foot of the model or its contact shadow.
export function relay(faction, radius, height, mission) {
  const plinth = parts(),
    signal = parts();
  const blades = 3 + (mission % 3);
  const scale = Math.min(height, radius * 2.65);
  let animate;
  if (faction === 2) {
    const gold = 0xffbd60,
      black = 0x242134,
      ivory = 0xdedbed;
    for (let i = 0; i < blades; i++) {
      const a = (2 * PI * i) / blades,
        tall = i % 2 ? 0.86 : 0.68;
      for (let side of [-1, 1]) {
        const offset = side * 0.13;
        blade(
          plinth,
          a + offset,
          [
            [0.25, -0.09, 0.136, 0.077],
            [0.28, 0.052, 0.161, 0.106, 0.081],
            [0.211, 0.231, 0.074, 0.072, 0.22],
            [0.175, 0.34, 0.035, 0.02, 0.29],
            [0.192, tall - 0.21, 0, 0, 0.37],
          ],
          [black, ivory, 0x69608a, 0x393449],
        );
        blade(
          plinth,
          a + offset,
          [
            [0.36, 0.05, 0.05, 0.026, 0.08],
            [0.296, 0.234, 0.024, 0.018, 0.22],
            [0.2, 0.41, 0, 0, 0.308],
          ],
          [gold, black, black, ivory],
        );
        plinth.rod(
          radial(a + offset + 0.081, 0.38, 0.055),
          radial(a + offset + 0.22, 0.305, 0.229),
          0.004,
          gold,
        );
      }
      const tip = 0.88 + 0.055 * cos(i * 2.41);
      blade(
        signal,
        a,
        [
          [0.32, 0.43, 0.018, 0.008],
          [0.37, 0.58, 0.108, 0.057, 0.18],
          [0.32, 0.738, 0.078, 0.047, 0.23],
          [0.119, tip, 0, 0, 0.45],
        ],
        [ivory, 0x6f7aa2, black, 0x393349],
      );
      for (const side of [-1, 1]) {
        const az = a + 0.158 * side;
        blade(
          signal,
          az,
          [
            [0.338, 0.418, 0.008, 0.003],
            [0.382, 0.57, 0.061, 0.023, 0.18],
            [0.346, 0.683, 0.04, 0.017, 0.21],
            [0.226, tip - 0.07, 0, 0, 0.39],
          ],
          [0x423a60, 0xc7bedd, black, 0xecdbb2],
        );
        signal.rod(radial(az + 0.18, 0.405, 0.57), radial(az + 0.21, 0.363, 0.683), 0.0025, -0xffbb60);
      }
      signal.rod(radial(a + 0.18, 0.426, 0.58), radial(a + 0.23, 0.368, 0.738), 0.004, gold);
      signal.part(new T.OctahedronGeometry(0.014), -0xb0e6ff, ...radial(a + 0.233, 0.368, 0.738));
    }
    plinth.tube(0, 0.02, 0, 0.28, 0.17, black, 0.13, 8);
    plinth.hoop(0, 0.101, 0, 0.166, 0.007, gold);
    plinth.part(new T.OctahedronGeometry(1).scale(0.11, 0.25, 0.11), 0x8475c7, 0, 0.178, 0);
    const tilt = 0.68 + 0.12 * (mission % 4);
    for (let i = 0; i < 3; i++) {
      const arc = new T.TorusGeometry(0.186 + i * 0.021, 0.005, 5, 44).rotateX(tilt).rotateY((i * PI) / 3);
      signal.part(arc, i === 1 ? -0xf7b657 : gold, 0, 0.587, 0);
    }
    signal.part(new T.IcosahedronGeometry(0.126, 2), 0x141225, 0, 0.587, 0);
    for (let i = 0; i < 54; i++) {
      const t = i * 2.39996,
        y = 1 - (2 * i) / 54,
        r = Math.sqrt(1 - y * y);
      signal.part(
        new T.OctahedronGeometry(i % 8 === 0 ? 0.008 : 0.003),
        -0xabcaff,
        0.129 * r * cos(t),
        0.587 + 0.129 * y,
        0.129 * r * sin(t),
      );
    }
    animate = (m, t) => {
      m.rotation.y = 0.246 * t;
      m.position.y = scale * 0.031 * sin(t * 1.4);
    };
  } else if (faction === 1) {
    const bone = 0xebc493,
      muscle = 0x7e252a,
      husk = 0x422334;
    plinth.part(new T.SphereGeometry(1, 18, 12).scale(0.292, 0.374, 0.29), husk, 0, 0.205, 0);
    plinth.part(new T.SphereGeometry(1, 16, 10).scale(0.146, 0.264, 0.146), muscle, 0, 0.513, 0);
    signal.part(new T.SphereGeometry(1, 18, 14).scale(0.18, 0.152, 0.18), 0x651122, 0, 0.695, 0);
    signal.part(new T.SphereGeometry(1, 16, 9).scale(0.091, 0.042, 0.091), 0x170d1a, 0, 0.846, 0);
    signal.part(new T.SphereGeometry(1, 14, 8).scale(0.046, 0.03, 0.046), -0xf9541b, 0, 0.879, 0);
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8;
      tendril(
        signal,
        a,
        [
          [0.165, 0.727, 0.028, 0.018],
          [0.143, 0.807, 0.03, 0.014, 0.29],
          [0.076, 0.854, 0.018, 0.018, 0.56],
          [0.053, 0.881, 0.008, 0.007, 0.66],
          [0.048, 0.891, 0, 0, 0.72],
        ],
        i % 2 ? 0xd4a378 : 0x87322f,
      );
      tendril(
        plinth,
        a,
        [
          [0.353, -0.06, 0.029, 0.017],
          [0.306, 0.16, 0.052, 0.025, 0.126],
          [0.256, 0.377, 0.039, 0.024, 0.24],
          [0.17, 0.482, 0.016, 0.018, 0.41],
          [0.13, 0.561, 0, 0, 0.48],
        ],
        i % 2 ? 0x833125 : 0x531823,
      );
    }
    for (let i = 0; i < blades * 2; i++) {
      const a = (i * PI) / blades,
        tip = 0.51 + 0.17 * sin(3.8 * i);
      tendril(
        plinth,
        a,
        [
          [0.319, -0.094, 0.026, 0.025],
          [0.362, 0.051, 0.099, 0.052, 0.085],
          [0.207, 0.271, 0.115, 0.098, 0.3],
          [0.2, 0.359, 0.081, 0.047, 0.403],
          [0.248, tip, 0, 0, 0.45],
        ],
        i % 2 ? muscle : husk,
      );
      tendril(
        plinth,
        a + 0.053,
        [
          [0.284, 0.21, 0.069, 0.021, 0.25],
          [0.256, 0.307, 0.05, 0.017, 0.37],
          [0.289, 0.413, 0, 0, 0.51],
        ],
        bone,
      );
      const crown = 0.845 + 0.085 * cos(4.7 * i);
      tendril(
        signal,
        a,
        [
          [0.063, 0.525, 0.021, 0.029],
          [0.158, 0.637, 0.054, 0.036, 0.121],
          [0.204, 0.735, 0.036, 0.024, 0.18],
          [0.204, 0.786, 0.023, 0.015, 0.228],
          [0.127, crown, 0, 0, 0.271],
        ],
        i % 2 ? bone : 0x9d4f39,
      );
      signal.part(new T.SphereGeometry(0.042, 10, 8), 0x291220, ...radial(a + 0.48, 0.178, 0.706));
      signal.part(new T.SphereGeometry(0.029, 10, 8), -0xff5626, ...radial(a + 0.48, 0.201, 0.709));
      if (i % 2) continue;
      tendril(
        plinth,
        a,
        [
          [0.189, 0.203, 0.054, 0.055],
          [0.215, 0.35, 0.045, 0.036, 0.11],
          [0.31, 0.48, 0.038, 0.024, 0.25],
          [0.386, 0.557, 0.021, 0.021, 0.42],
          [0.404, 0.589, 0.011, 0.01, 0.5],
          [0.39, 0.711, 0, 0, 0.57],
        ],
        0xa43c30,
      );
      plinth.part(new T.IcosahedronGeometry(0.024, 1), -0xff6c21, ...radial(a + 0.5, 0.403, 0.588));
    }
    animate = (m, t) => {
      m.rotation.y = 0.43 * sin(0.64 * t);
      m.scale.setScalar(1 + 0.049 * sin(1.7 * t));
    };
  } else {
    const dark = 0x262635,
      silver = 0xb3ad9f,
      metal = 0x515e69,
      rust = 0xbc512b;
    plinth.tube(0, 0.051, 0, 0.353, 0.28, dark, 0.312, 10);
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4;
      plinth.box(...radial(a, 0.316, 0.126), 0.224, 0.218, 0.081, i % 2 ? metal : rust, 0, a);
      plinth.rod(radial(a, 0.307, 0.211), radial(a, 0.108, 0.47), 0.026, silver);
      plinth.box(...radial(a, 0.361, 0.147), 0.09, 0.016, 0.009, warm, 0, a);
    }
    plinth.tube(0, 0.341, 0, 0.16, 0.37, metal, 0.102, 12);
    plinth.tube(0, 0.527, 0, 0.14, 0.081, dark, 0.138, 12);
    plinth.tube(0, 0.535, 0, 0.141, 0.014, warm, 0.141, 12);
    for (let j = 0; j < 6; j++) {
      plinth.tube(0, 0.25 + j * 0.037, 0, 0.167 - 0.007 * j, 0.008, j % 2 ? dark : silver);
      signal.box(0, 0.595 + 0.017 * j, 0.112, 0.14, 0.008, 0.012, j === 4 ? warm : dark);
    }
    signal.box(0, 0.637, 0, 0.179, 0.169, 0.216, metal);
    signal.tube(0, 0.815, 0, 0.017, 0.207, silver);
    signal.tube(0, 0.938, 0, 0.021, 0.041, -0xfb3c17);
    for (const s of [-1, 1]) {
      signal.box(s * 0.232, 0.631, 0, 0.298, 0.256, 0.056, dark);
      signal.box(s * 0.367, 0.631, 0, 0.046, 0.266, 0.083, rust);
      for (let j = 0; j < blades * 2; j++) {
        const y = 0.53 + (j * 0.21) / (blades * 2 - 1);
        signal.box(s * 0.218, y, 0, 0.242, 0.011, 0.084, silver);
      }
      for (let j = 0; j < 4; j++) {
        signal.rod(
          [s * (0.104 + 0.06 * j), 0.512, 0.048],
          [s * (0.164 + 0.06 * j), 0.747, 0.048],
          0.005,
          metal,
        );
        signal.box(s * (0.128 + 0.057 * j), 0.778, 0, 0.024, 0.016, 0.051, j % 2 ? rust : warm);
      }
      signal.box(s * 0.231, 0.764, 0, 0.294, 0.022, 0.07, metal);
    }
    animate = (m, t) => {
      m.rotation.y = t * 0.83;
    };
  }
  return [
    plinth.mesh().scale(2.31 * radius, scale, 2.31 * radius),
    signal.mesh().scale(2.31 * radius, scale, 2.31 * radius),
    animate,
  ];
}
