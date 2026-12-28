// Serein hive organogenesis. The same profile describes a thick rib, a hollow
// throat or a feeding filament. All sculpt dimensions below are thousandths
// of the footprint diameter, including the joints inside the Spire.
const T = globalThis.THREE;
const { sin, cos, abs, max, min, PI, floor, hypot } = Math;
const tau = PI * 2,
  signs = [-1, 1];
const X = [1, 0, 0],
  Y = [0, 1, 0],
  Z = [0, 0, 1];
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const unit = (p) => mul(p, 1 / (hypot(...p) || 1));
const mul = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const radial = (a, r, y, w = 0) => [r * sin(a) + w * cos(a), y, r * cos(a) - w * sin(a)];
const lateral = (a) => [cos(a), 0, -sin(a)];
const hash = (n) => {
  const r = sin(n * 63.65 + 0.783) * 4237.7;
  return r - floor(r);
};
const saturate = (t) => max(0, min(1, t));
const palette = new Map();
function pigment(c) {
  if (!palette.has(c))
    palette.set(
      c,
      new T.Color()
        .setRGB((c >> 16) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255)
        .convertSRGBToLinear()
        .toArray(),
    );
  return palette.get(c);
}
function tint(colors, u) {
  const t = saturate(u) * (colors.length - 1),
    k = min(floor(t), colors.length - 2);
  return mix(pigment(colors[k]), pigment(colors[k + 1]), t - k);
}
const flesh = [0x281318, 0x65262b, 0x903233, 0x622125, 0x291019];
const hide = [0x1a1012, 0x4d2927, 0x6c3932, 0x30191c, 0x130c10];
const shell = [0x20141a, 0x503333, 0x38272a, 0x241e24, 0x121016, 0x795343];
const black = [0x442326, 0x302027, 0x18131a, 0x221d23, 0x0e0c10, 0x69453a];
// Burnt marrow keeps the claws readable without pulling the Clade back toward
// pale fantasy bone. The remaining hot edge is deliberately oxide, matching
// the dark-red gnarled architecture rather than competing with team lights.
const horn = [0x17080c, 0x3a1218, 0x67211f, 0x8f3326, 0x5c1b1b, 0xb4452f];
const ivory = [0x240d0e, 0x56241d, 0x98402d, 0xc56a43];
const sinew = [0x21080c, 0x661115, 0xad2822, 0x762023, 0x290c0d];
const pit = [0x310a0b, 0x0d0306, 0x070207, 0x23080a, 0x411114];

function spline(points, t) {
  const last = points.length - 1,
    x = saturate(t) * last,
    i = min(last - 1, floor(x)),
    f = x - i;
  const a = points[max(0, i - 1)],
    b = points[i],
    c = points[i + 1],
    d = points[min(last, i + 2)];
  return b.map(
    (v, j) =>
      v +
      0.5 * f * (c[j] - a[j] + f * (2 * a[j] - 5 * v + 4 * c[j] - d[j] + f * (3 * (v - c[j]) + d[j] - a[j]))),
  );
}

export function build(kind, detail = true, side = 0) {
  const root = new T.Group();
  const D = (hi, lo) => (detail ? hi : lo);
  const materials = new Map();
  const extraction = kind === 'minerals' || kind === 'gas';
  root.name =
    'Serein ' + { 6: 'Citadel', 10: 'Spire', outpost: 'Outpost', minerals: 'Ore Maw', gas: 'Bellows' }[kind];
  const glow = side
    ? [0x561114, 0xe92c0d, 0xff613a, 0xee290b, 0x852311]
    : [0x071742, 0x0079d1, 0x24cdfb, 0x008cfd, 0x0b527a];
  function organ(parent, name, drive) {
    const group = new T.Group();
    group.name = name;
    if (drive) group.userData.drive = drive;
    parent.add(group);
    return group;
  }
  function anchor(parent, name, xyz) {
    const node = new T.Object3D();
    node.name = name;
    node.position.fromArray(mul(xyz, 0.001));
    parent.add(node);
  }
  function mesh(parent, type, positions, colors, indices) {
    if (!materials.has(type)) {
      const [roughness, metalness, gain] = {
        skin: [0.58, 0.04, 0.42],
        shell: [0.42, 0.22, 0.39],
        spine: [0.39, 0.24, 0.34],
        bone: [0.5, 0.08, 0.45],
        tooth: [0.38, 0.09, 0.55],
        blood: [0.32, 0.03, 0.51],
        hole: [0.52, 0.02, 0.17],
        womb: [0.35, 0.13, 0.56],
        spark: [0.26, 0.16, 0.95],
        crystal: [0.28, 0.16, 0.58],
        bladder: [0.35, 0.06, 0.37],
        lymph: [0.28, 0.08, 0.25],
      }[type];
      const wet = ['skin', 'blood', 'hole', 'womb', 'bladder', 'lymph'].includes(type);
      const lacquer = ['shell', 'spine', 'bone', 'tooth'].includes(type);
      const settings = {
        vertexColors: true,
        roughness,
        metalness,
        side: T.DoubleSide,
      };
      if (wet || lacquer) Object.assign(settings, {
        clearcoat: type === 'blood' ? 0.92 : lacquer ? 0.36 : 0.52,
        clearcoatRoughness: type === 'blood' ? 0.1 : lacquer ? 0.18 : 0.28,
      });
      const mat = new (wet || lacquer ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(settings);
      mat.name = type;
      mat.color.setRGB(gain, gain, gain);
      if (type === 'womb' || type === 'spark') {
        mat.emissive.fromArray(pigment(side ? 0xff3813 : 0x008aff));
        mat.emissiveIntensity = type === 'spark' ? 1.02 : 0.225;
      }
      if (type === 'crystal' || type === 'bladder' || type === 'lymph') {
        mat.emissive.fromArray(pigment(type === 'crystal' ? 0x00c9ff : 0x24f212));
        mat.emissiveIntensity = type === 'lymph' ? 0.034 : type === 'crystal' ? 0.29 : 0.14;
      }
      // The campaign's legacy Three renderer decodes material colors as sRGB.
      // These calibrated gains and the pigment function already produce linear light.
      if (T.ColorManagement.legacyMode) {
        mat.color.convertLinearToSRGB();
        mat.emissive.convertLinearToSRGB();
      }
      materials.set(type, mat);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const obj = new T.Mesh(geo, materials.get(type));
    obj.name = type === 'crystal' || type === 'lymph' ? 'spark' : type === 'bladder' ? 'womb' : type;
    parent.add(obj);
  }

  // The section frame is parallel transported along the spine, keeping the
  // shoulder plates and veins continuous where a hook curls past vertical.
  function grow(parent, path, palette, type = 'shell', opts = {}) {
    const { axis, n = D(14, 6), m = D(10, 5), lobes = 4, depth = 0.085, twist = 0.66, bands = 0 } = opts;
    const points = path.map(([x, y, z, w, d = w]) => [x, y, z, w, d]);
    const positions = [],
      colors = [],
      indices = [];
    let along = axis;
    for (let i = 0; i <= n; ++i) {
      const t = i / n,
        center = spline(points, t);
      const forward = unit(sub(spline(points, t + 0.0001), spline(points, t - 0.0001)));
      if (!along || hypot(...cross(forward, along)) < 0.02) along = abs(forward[0]) < 0.84 ? X : Z;
      const sideAxis = unit(cross(forward, along));
      along = unit(cross(sideAxis, forward));
      const base = tint(palette, t);
      for (let j = 0; j < m; ++j) {
        const a = (tau * j) / m,
          swirl = a * lobes + twist * t * 4;
        const ridge = cos(swirl + 0.47 * sin(a * 2 + 8 * t)),
          ring = sin(bands * t * tau + 0.58 * cos(a * 2) + 0.2 * sin(swirl));
        // The site language is reef-like: broad load-bearing ribs carry a
        // smaller scar/pore layer, which survives right down to an Ore Maw.
        const pore = sin(17 * t + 7 * a + 0.6 * sin(5 * a)) * sin(31 * t - 11 * a);
        const scar = sin(9 * t - 3 * a) * sin(23 * t + 5 * a);
        const ripple = 1 + ridge * depth + (bands ? 0.043 * ring : 0) + 0.024 * sin(19 * t + 5 * a)
          + (type === 'shell' || type === 'bone' ? 0.023 * pore : 0.016 * scar);
        const r = mul(along, max(0.09, center[3]) * cos(a) * ripple);
        const s = mul(sideAxis, max(0.09, center[4]) * sin(a) * ripple);
        const p = add(center, add(r, s));
        const scrape = sin(0.157 * p[0] - 0.032 * p[2] + 0.047 * p[1]) * sin(0.083 * p[2] + 0.052 * p[1]);
        const grit = detail ? hash(0.084 * p[0] + 0.117 * p[1] - 0.035 * p[2]) - 0.5 : 0;
        const weather = type === 'womb' || type === 'spark' ? 0.22 : type === 'tooth' ? 0.56 : 1;
        const k =
          1 + ridge * depth * 2.5 + (bands ? 0.113 * ring : 0) + weather * (0.24 * scrape + 0.47 * grit);
        let paint = mul(base, max(0.2, k));
        if (detail && scrape > 0.61 && type !== 'womb' && type !== 'spark') {
          paint = mix(
            paint,
            pigment(type === 'bone' || type === 'tooth' ? 0x681f12 : 0x905344),
            0.68 * (scrape - 0.61),
          );
        }
        if (detail && type === 'shell' && pore > 0.71) paint = mix(paint, pigment(0x140b12), min(0.34, (pore - 0.71) * 1.24));
        const wear = detail ? min(1.2, center[3] * 0.042) * grit * weather : 0;
        positions.push(
          (p[0] + wear * sin(a)) * 0.001,
          max(extraction ? -120 : -56, p[1] + wear * cos(a)) * 0.001,
          (p[2] + wear * scrape) * 0.001,
        );
        colors.push(...paint);
        if (i < n) {
          const k = i * m + j,
            l = i * m + ((j + 1) % m);
          indices.push(k, l, k + m, l, l + m, k + m);
        }
      }
    }
    for (let j = 1; j < m - 1; j++) {
      const q = n * m;
      indices.push(0, j + 1, j, q, q + j, q + j + 1);
    }
    mesh(parent, type, positions, colors, indices);
  }
  function cord(parent, path, r, colors = sinew, type = 'blood', n = D(12, 4)) {
    grow(
      parent,
      path.map((p, i) => [...p, r * (i === 0 || i === path.length - 1 ? 0.3 : 1)]),
      colors,
      type,
      { n, m: D(5, 3), depth: 0.04 },
    );
  }
  function bulb(parent, p, [w, h, d], colors = glow, type = 'womb', axis = X, size = 1) {
    const a = [0, 0.2, 0.5, 0.79, 1];
    grow(
      parent,
      a.map((t) => [
        p[0],
        p[1] + (t * 2 - 1) * h,
        p[2],
        0.1 + w * sin(PI * t) ** 0.7,
        0.1 + d * sin(PI * t) ** 0.7,
      ]),
      colors,
      type,
      {
        axis,
        n: max(4, Math.round(D(12, 5) * size)),
        m: max(5, Math.round(D(16, 7) * size)),
        lobes: 7,
        depth: 0.052,
        twist: 0.51,
      },
    );
  }
  function barb(parent, path, light = false, axis = X, size = 1) {
    grow(parent, path, light ? horn : black, light ? 'bone' : 'spine', {
      axis,
      n: max(4, Math.round(D(17, 6) * size)),
      m: max(4, Math.round(D(12, 5) * size)),
      lobes: 5,
      depth: 0.105,
      twist: 0.87,
      bands: 6,
    });
  }
  const pulse = organ(root, 'Photophores', kind === 10 ? undefined : 'pulse');
  const viscera = organ(root, 'Coelom', kind === 10 ? undefined : 'breathe');

  // The hooked flukes take the weight. Smaller vessels split from the soft
  // underside and creep across the soil, rooting the entire colony in place.
  function roots(count, height, width) {
    grow(
      root,
      [
        [0, -40, 0, 240, 230],
        [0, 10, 0, 308, 294],
        [0, 78, 0, 277, 261],
        [0, height * 0.72, 0, 207, 196],
        [0, height, 0, 95, 85],
      ],
      hide,
      'skin',
      { axis: X, n: D(15, 6), m: D(34, 12), lobes: count, depth: 0.09 },
    );
    for (let i = 0; i < count; i++) {
      const heading = (tau * (i + 0.5)) / count;
      const a =
        heading +
        0.026 * sin(i * 9) +
        (kind === 6 && cos(heading) > 0.87 ? Math.sign(sin(heading)) * 0.082 : 0);
      const s = i % 2 ? 1 : -1;
      const f = 0.85 + 0.15 * hash(i + 4),
        h = height * f,
        widthAxis = lateral(a);
      const P = (r, y, w = 0) => radial(a, r, y, w);
      const length = 472 + 18 * hash(i * 7 + 2);
      grow(
        root,
        [
          [...P(110, h * 0.57), width * 0.59, 48],
          [...P(219, h * 0.63), width, 82],
          [...P(316, 84, 14 * s), width * 0.78, 56],
          [...P(394, 38, 26 * s), width * 0.49, 41],
          [...P(425, 8, 36 * s), width * 0.32, 29],
          [...P(length, -16, 59 * s), 1],
        ],
        hide,
        'skin',
        { axis: widthAxis, n: D(15, 6), m: D(13, 5), lobes: 6 },
      );
      grow(
        root,
        [
          [...P(129, h * 0.62), width * 0.25, 19],
          [...P(217, h * 0.84), width * 0.86, 46],
          [...P(293, h * 0.56, 8 * s), width * 0.86, 57],
          [...P(368, 100, 25 * s), width * 0.53, 38],
          [...P(424, 44, 34 * s), width * 0.21, 21],
          [...P(length + 6, -11, 48 * s), 0.5],
        ],
        shell,
        'shell',
        { axis: widthAxis, n: D(19, 7), m: D(15, 6), lobes: 5, depth: 0.16, bands: 4 },
      );
      const claw = [
        [...P(270, h * 0.58, 5 * s), 32],
        [...P(327, h * 0.64, 13 * s), 26],
        [...P(381, 117, 23 * s), 19],
        [...P(427, 62, 41 * s), 11],
        [...P(length, 2, 45 * s), 0.3],
      ];
      barb(root, claw, i % 3 !== 0, widthAxis, 0.8);
      const vessel = [
        P(174, h * 0.65, -s * 28),
        P(249, 99, -s * width * 0.97),
        P(309, 61, -s * width * 0.75),
        P(367, 29 + 9 * hash(i), -s * width * 0.77),
        P(410, 9, -s * (65 + 46 * hash(i + 1))),
        P(440 + 35 * hash(i + 2), -9, -s * (51 + 68 * hash(i))),
      ];
      cord(root, vessel, 14, sinew, 'blood', D(18, 6));
      const fork = P(378, 16, -s * width * 0.72);
      grow(
        root,
        [
          [...P(288, 58, -width * 0.4 * s), 17],
          [...fork, 12],
          [...P(431, 18, -s * 46), 7],
          [...P(462, 5, -s * 41), 4],
          [...P(476, -4, -s * 24), 1],
        ],
        flesh,
        'blood',
        { n: D(15, 5), m: D(7, 3) },
      );
      if (detail) {
        cord(
          root,
          vessel.map(([x, y, z]) => [x, y + 10, z]),
          4,
          horn,
          'bone',
          13,
        );
        const cap = P(357, 106, 27 * s);
        for (let j = 0; j < 3; j++) {
          const path = [
            cap,
            P(352 + 24 * j, 62 + 11 * j, s * (41 + j * 8)),
            P(429 + 9 * j, 16, s * (69 + j * 16)),
            P(463 - j * 14, -6, s * (75 + j * 23 + 24 * hash(i + j))),
          ];
          cord(root, path, 10 - j * 2, j === 1 ? flesh : hide, 'skin');
        }
      }
    }
  }
  function citadel() {
    roots(10, 215, 83);
    anchor(root, 'Core', [0, 511, -12]);
    grow(
      viscera,
      [
        [0, 8, 0, 264, 251],
        [0, 124, 9, 309, 265],
        [0, 260, -6, 256, 242],
        [0, 353, -19, 244, 204],
        [0, 422, -23, 194, 157],
        [0, 564, -37, 81, 86],
      ],
      flesh,
      'skin',
      { axis: X, n: D(26, 9), m: D(38, 14), lobes: 10, depth: 0.074, bands: 7 },
    );
    // A single exposed heart between the paired rows of massive costae.
    bulb(pulse, [0, 516, -19], [154, 155, 140], glow, 'womb', X, 1.68);
    for (const s of signs) {
      for (let i = 0; i < 4; i++) {
        const a = s * (0.49 + 0.839 * i),
          k = 1 - 0.12 * abs(2 - i),
          h = [572, 702, 782, 716][i] - 9 * s;
        const P = (r, y, w = 0) => radial(a, r, y, w * s);
        const axis = lateral(a);
        grow(
          root,
          [
            [...P(208, 65), 69, 48],
            [...P(264, 134), 91, 75],
            [...P(279, 246, 12), 101, 62],
            [...P(244, 352, 27), 92, 53],
            [...P(197, 436, 39), 68, 59],
            [...P(158, h * 0.83, 45), 39, 28],
            [...P(132, h * 0.94, 46), 1],
          ],
          shell,
          'shell',
          { axis, n: D(22, 9), m: D(19, 7), lobes: 6, depth: 0.125, bands: 5 },
        );
        const rib = [
          [...P(243, 192, -8), 49 * k, 44],
          [...P(306, 282), 60 * k, 52],
          [...P(276, 396, 18), 48 * k, 47],
          [...P(201, h * 0.79, 24), 37 * k, 36],
          [...P(190, h * 0.92, 21), 23 * k, 19],
          [...P(227, h, 9), 0.21],
        ];
        barb(root, rib, true, axis, 1.32);
        const sac = P(260, 334, -78);
        bulb(pulse, sac, [39, 74, 36], glow, 'womb', axis, 0.94);
        if (detail) {
          for (const dir of signs) {
            const q = rib.map(([x, y, z, w, d = w]) => add([x, y, z], mul(axis, dir * w * 0.8)));
            cord(root, q, 4.3, dir === 1 ? black : sinew, dir === 1 ? 'spine' : 'blood', 18);
          }
          cord(
            root,
            [P(303, 223, -53), P(313, 303, -56), P(255, 386, -43), P(189, 461, -42)],
            10,
            flesh,
            'blood',
            15,
          );
        }
        const spike = [
          [...P(253, 158), 39],
          [...P(331, 194), 35],
          [...P(369, 264 + 11 * i), 18],
          [...P(382, 310 + 23 * i), 0.2],
        ];
        barb(root, spike, false, axis);
      }
      // The doubled dorsal crown retains an open top for overhead recognition.
      const crown = [
        [s * 109, 321, -116, 57, 65],
        [s * 139, 463, -160, 73, 61],
        [s * 129, 589, -147, 62, 56],
        [s * 87, 708, -132, 41, 39],
        [s * 91, 774, -154, 25],
        [s * 133, 819, -192, 0.13],
      ];
      barb(root, crown, false, X, 1.45);
      barb(
        root,
        [
          [s * 110, 428, -112, 23],
          [s * 118, 571, -115, 30],
          [s * 76, 686, -98, 14],
          [s * 70, 752, -119, 0.3],
        ],
        true,
        X,
        0.96,
      );
      for (let j = 0; j < 3; j++) {
        const a = s * (0.56 + j * 1.36);
        const path = [
          radial(a, 231, 310),
          radial(a + 0.18 * s, 199, 404),
          radial(a + 0.32 * s, 148, 515),
          radial(a + 0.45 * s, 128, 583),
          radial(a + 0.49 * s, 85, 632),
        ];
        cord(root, path, 14, hide, 'skin', D(16, 6));
        if (detail)
          cord(
            root,
            path.map(([x, y, z]) => [x * 1.04, y, z * 1.04]),
            4.2,
            sinew,
            'blood',
            16,
          );
      }
    }
    for (const s of signs) {
      // Overlapping throat lamellae bridge the gap between the valve and the heart.
      for (let i = 0; i < 4; i++) {
        const y = 340 + 32 * i,
          z = 236 - 25 * i;
        const path = [
          [s * 125, y + 60, z - 34, 18],
          [s * 94, y + 22, z - 15, 19, 28],
          [s * 40, y - 6, z + 22, 18, 24],
          [s * 6, y - 9, z + 33, 13],
          [s * -11, y + 5, z + 39, 0.1],
        ];
        grow(root, path, i % 2 ? black : shell, 'shell', { axis: Y, n: D(14, 6), m: D(10, 5), lobes: 4 });
      }
      for (let i = 0; i < 3; i++) {
        const x = 54 + i * 39;
        const path = [
          [s * x, 292, 221 - i * 13],
          [s * x, 337, 230 - i * 15],
          [s * (x - 14), 393, 177 - i * 8],
          [s * (x - 10), 482, 128 - i * 8],
          [s * (x - 12), 552, 111 - i * 11],
        ];
        cord(root, path, 11 + i * 1.5, hide, 'skin', D(16, 6));
        if (detail)
          cord(
            root,
            path.map(([x, y, z]) => [x, y, z + 10]),
            4.1,
            sinew,
            'blood',
            15,
          );
      }
    }
    // A brood entrance on the forward face, flanked by mandibular sabres.
    bulb(root, [0, 195, 270], [130, 146, 41], hide, 'skin', X, 1.42);
    grow(
      root,
      [
        [0, 184, 291, 73, 82],
        [0, 184, 312, 91, 100],
        [0, 184, 317, 112, 114],
        [0, 184, 313, 88, 92],
        [0, 184, 310, 58, 59],
        [0, 184, 307, 2, 2],
      ],
      pit,
      'hole',
      { axis: X, n: D(16, 7), m: D(28, 12), lobes: 13, depth: 0.051 },
    );
    for (const s of signs) {
      const palate = [
        [s * 3, 289, 314],
        [s * 72, 259, 319],
        [s * 98, 206, 324],
        [s * 78, 126, 321],
        [s * 8, 94, 328],
      ];
      cord(root, palate, 14, [0x291014, 0x470914, 0x21090b], 'blood', D(23, 8));
      if (detail)
        for (let i = 0; i < 8; i++) {
          const a = i * 0.36,
            z = 320 + 4 * sin(i * 3.1);
          const x = 91 * sin(a) * s,
            y = 185 + 100 * cos(a);
          grow(
            root,
            [
              [x, y, z, 6],
              [x * 0.85, 185 + (y - 185) * 0.85, z + 5, 4],
              [x * 0.73, 185 + (y - 185) * 0.68, z + 9, 0.1],
            ],
            [0x421113, 0x8a4839, 0xca9571],
            'tooth',
            { axis: Z, n: 7, m: 6 },
          );
        }
    }
    for (const s of signs) {
      grow(
        root,
        [
          [s * 0, 302, 331, 24],
          [s * 78, 288, 333, 27],
          [s * 122, 215, 335, 31],
          [s * 121, 142, 346, 34],
          [s * 74, 77, 365, 24],
          [s * 3, 70, 372, 18],
        ],
        sinew,
        'blood',
        { axis: Z, n: D(17, 7), m: D(14, 6) },
      );
      barb(
        root,
        [
          [s * 147, 119, 264, 43],
          [s * 167, 142, 325, 41],
          [s * 175, 201, 368, 32],
          [s * 155, 284, 385, 19],
          [s * 119, 338, 379, 0.4],
        ],
        true,
        X,
        1.3,
      );
      barb(
        root,
        [
          [s * 55, 309, 239, 39],
          [s * 99, 329, 295, 36],
          [s * 133, 293, 345, 24],
          [s * 140, 242, 390, 0.26],
        ],
        false,
      );
      for (let j = 0; j < 2; j++) {
        const feeder = [
          [s * (33 + j * 29), 89, 354, 15],
          [s * (57 + 42 * j), 47, 409, 13],
          [s * (84 + 64 * j), 23, 434, 11],
          [s * (137 + 30 * j), 18, 453, 7],
          [s * (178 + j * 16), -9, 429, 1],
        ];
        grow(root, feeder, sinew, 'blood', { n: D(18, 6), m: D(7, 4), lobes: 4 });
      }
    }
    for (const top of [false, true]) {
      const count = top ? 13 : 10;
      for (let i = 0; i < count; i++) {
        const a = (i / (count - 1) - 0.5) * PI,
          x = sin(a) * 107,
          y = top ? 191 + 103 * cos(a) : 172 - 94 * cos(a);
        const z = top ? 340 : 366 + 8 * cos(a),
          l = (top ? -1 : 1) * (23 + 26 * hash(i + 14) + (i % 3 ? 0 : 13));
        grow(
          root,
          [
            [x, y, z, 13],
            [x * 0.95, y + 0.44 * l, z + 10, 9],
            [x * 0.88, y + 0.81 * l, z + 13, 4],
            [x * 0.81, y + l, z + 11, 0.1],
          ],
          ivory,
          'tooth',
          { n: D(8, 3), m: D(8, 4), lobes: 3 },
        );
      }
    }
    for (const s of [-1, 0, 1]) {
      const p = [s * 39, 349 + 9 * cos(s * 3), 303 - 4 * abs(s)];
      bulb(root, p, [31, 28, 30], black, 'spine', X, 0.74);
      bulb(pulse, add(p, [0, 1, 18]), [17, 15, 17], glow, 'spark', X, 0.59);
    }
    {
      for (let j = 0; j < 11; j++) {
        const a = (j * tau) / 11;
        for (let k = 0; k < D(2, 1); k++) {
          const path = Array.from({ length: 7 }, (_, i) => {
            const b = -0.18 + i * 0.285,
              angle = a + 0.38 * b + 0.052 * sin(i * 3 + k) + k * 0.055;
            return add([0, 516, -19], radial(angle, 149 * cos(b), 156 * sin(b)));
          });
          cord(root, path, k ? 2.8 : 6.3, k ? sinew : hide, k ? 'blood' : 'skin', D(16, 6));
        }
      }
    }
  }

  function outpost() {
    roots(7, 153, 103);
    anchor(root, 'Core', [0, 310, -26]);
    // A lower nursery. Three heavy hatching valves part to expose the large
    // central ovum and three cradles filled with younger larvae.
    grow(
      viscera,
      [
        [0, -9, 0, 298, 304],
        [0, 109, 0, 309, 289],
        [0, 193, -9, 280, 251],
        [0, 241, -16, 201, 191],
        [0, 268, -21, 74, 59],
      ],
      flesh,
      'skin',
      { axis: X, n: D(16, 7), m: D(36, 13), lobes: 8, depth: 0.08, bands: 5 },
    );
    bulb(pulse, [0, 309, -26], [127, 114, 124], glow, 'womb', X, 1.58);
    for (let i = 0; i < 3; i++) {
      const angle = PI + (i * tau) / 3;
      const axis = lateral(angle);
      const P = (r, y, w = 0) => radial(angle, r, y, w);
      const h = i ? 457 : 523;
      grow(
        root,
        [
          [...P(231, 42), 65, 54],
          [...P(262, 131), 121, 92],
          [...P(233, 221), 127, 83],
          [...P(184, 312, 13), 103, 56],
          [...P(148, h * 0.84, 28), 75, 33],
          [...P(149, h * 0.93, 42), 46, 18],
          [...P(194, h, 62), 0.2],
        ],
        shell,
        'shell',
        { axis, n: D(23, 10), m: D(21, 8), lobes: 6, depth: 0.139, bands: 3 },
      );
      const mid = [
        [...P(330, 135), 29, 22],
        [...P(315, 219), 36, 24],
        [...P(246, 300, 8), 26, 21],
        [...P(198, h * 0.8, 23), 16, 13],
        [...P(185, h * 0.93, 45), 0.18],
      ];
      barb(root, mid, true, axis, 1.08);
      for (const s of signs) {
        barb(
          root,
          [
            [...P(273, 131, 89 * s), 40],
            [...P(307, 218, 98 * s), 38],
            [...P(301, 278, 110 * s), 22],
            [...P(274, 335, 123 * s), 1],
          ],
          false,
          axis,
          1.08,
        );
        grow(
          root,
          [
            [...P(199, 111, 121 * s), 36],
            [...P(251, 192, 121 * s), 33],
            [...P(220, 286, 101 * s), 21],
            [...P(165, 358, 67 * s), 11],
            [...P(166, 401, 53 * s), 0.2],
          ],
          horn,
          'bone',
          { axis, n: D(16, 7), m: D(10, 5), depth: 0.13, lobes: 4 },
        );
        const pinch = [
          P(302, 88, 92 * s),
          P(309, 161, 82 * s),
          P(285, 233, 68 * s),
          P(241, 291, 58 * s),
          P(187, 362, 47 * s),
        ];
        cord(root, pinch, 11, sinew, 'blood');
        if (detail)
          cord(
            root,
            pinch.map(([x, y, z]) => [x * 1.036, y, z * 1.036]),
            3,
            glow,
            'spark',
          );
      }
      const a = angle + PI / 3,
        wing = lateral(a);
      const Q = (r, y, w = 0) => radial(a, r, y, w);
      grow(
        root,
        [
          [...Q(180, 88), 75, 51],
          [...Q(271, 129), 106, 74],
          [...Q(341, 122), 84, 42],
          [...Q(401, 159), 38, 22],
          [...Q(416, 212), 1],
        ],
        black,
        'spine',
        { axis: wing, n: D(18, 7), m: D(15, 6), lobes: 5 },
      );
      const sacs = [
        [225, 219, 0, 55],
        [311, 189, -39, 39],
        [301, 201, 42, 36],
        [246, 218, 67, 22],
      ];
      for (const [r, y, w, size] of sacs) {
        bulb(pulse, Q(r, y, w), [size, size * 1.32, size], glow, 'womb', wing, 0.91);
        for (const s of detail ? signs : [-1]) {
          const path = Array.from({ length: 6 }, (_, j) => {
            const b = PI * (j / 5 - 0.48);
            return Q(r + size * cos(b) * 0.85, y + size * 1.37 * sin(b), w + s * size * cos(b) * 0.51);
          });
          cord(root, path, 4.3, flesh, 'skin', D(11, 5));
        }
      }
      for (const s of signs) {
        grow(
          root,
          [
            [...Q(104, 258, 27 * s), 19],
            [...Q(153, 244, 53 * s), 27],
            [...Q(204, 207, 85 * s), 25],
            [...Q(257, 182, 89 * s), 16],
            [...Q(302, 181, 85 * s), 1],
          ],
          shell,
          'shell',
          { axis: wing, n: D(18, 6), m: D(14, 5), lobes: 5 },
        );
        const lip = [
          Q(148, 212, 28 * s),
          Q(198, 223, 81 * s),
          Q(284, 194, 92 * s),
          Q(363, 161, 59 * s),
          Q(376, 157, 0),
        ];
        cord(root, lip, 19, hide, 'skin', D(14, 6));
        barb(
          root,
          [
            [...Q(188, 189, 97 * s), 26],
            [...Q(250, 206, 101 * s), 28],
            [...Q(289, 247, 94 * s), 17],
            [...Q(304, 281, 77 * s), 0.5],
          ],
          true,
          wing,
          0.92,
        );
        cord(
          root,
          [
            Q(144, 238, 41 * s),
            Q(173, 234, 16 * s),
            Q(191, 215, 37 * s),
            Q(208, 226, 55 * s),
            Q(225, 235, 59 * s),
          ],
          8.5,
          sinew,
          'blood',
          D(17, 6),
        );
        for (let k = 0; k < 3; k++) {
          const r = 364 - k * 29,
            y = 153 + k * 14,
            w = (34 + k * 24) * s;
          grow(
            root,
            [
              [...Q(r, y, w), 13],
              [...Q(r + 5, y + 28, w), 9],
              [...Q(r - 5, y + 43, w * 0.82), 0.2],
            ],
            ivory,
            'tooth',
            { axis: wing, n: D(8, 3), m: D(7, 4) },
          );
        }
      }
      // Arched tendons stretch diagonally across the main egg.
      for (const s of signs) {
        const path = Array.from({ length: 7 }, (_, j) => {
          const b = j * 0.253;
          return add([0, 309, -26], radial(a + 0.28 * s + 0.41 * b, 128 * cos(b), 115 * sin(b)));
        });
        cord(root, path, 8, hide, 'skin', D(15, 6));
        if (detail)
          cord(
            root,
            path.map(([x, y, z]) => [x, y + 6, z]),
            3.1,
            sinew,
            'blood',
          );
      }
    }
  }

  function spire() {
    roots(6, 193, 93);
    grow(
      root,
      [
        [0, 8, 0, 269, 246],
        [0, 123, -8, 212, 193],
        [0, 229, -24, 170, 129],
        [0, 388, -59, 103, 111],
        [0, 521, -37, 113, 115],
        [0, 601, -4, 137, 104],
        [0, 673, 0, 69, 72],
      ],
      flesh,
      'skin',
      { axis: X, n: D(28, 11), m: D(31, 12), lobes: 7, depth: 0.136, bands: 10 },
    );
    for (const s of signs) {
      const artery = [
        [s * 149, 103, 123, 49, 61],
        [s * 115, 197, 83, 55, 48],
        [s * 61, 339, 21, 37],
        [s * 60, 455, 32, 42],
        [s * 91, 562, 41, 49],
        [s * 99, 625, 12, 18],
      ];
      grow(pulse, artery, glow, 'womb', { axis: X, n: D(21, 9), m: D(14, 6), lobes: 5 });
      for (let j = 0; j < 4; j++) {
        const y = 132 + j * 97,
          x = (191 - 30 * j) * s;
        grow(
          root,
          [
            [x * 0.29, y - 52, 129 - j * 18, 40, 14],
            [x * 0.79, y - 25, 84 - j * 19, 68, 34],
            [x, y + 23, -41 - j * 5, 69, 42],
            [x * 1.07, y + 94, -112 - j * 5, 52, 38],
            [x * 0.98, y + 146, -161 - j * 13, 28, 21],
            [x * 0.74, y + 186, -194 - j * 15, 1],
          ],
          shell,
          'shell',
          { axis: Y, n: D(17, 7), m: D(15, 6), lobes: 5, depth: 0.156 },
        );
        barb(
          root,
          [
            [x * 0.77, y - 12, 72 - j * 15, 18],
            [x * 1.15, y + 51, -12 - j * 11, 29],
            [x * 1.28, y + 119, -91 - j * 19, 20],
            [x * 1.26, y + 163, -155 - j * 18, 0.2],
          ],
          true,
          X,
          0.85,
        );
        if (detail) {
          cord(
            root,
            [
              [x * 0.37, y - 42, 135 - j * 17],
              [x * 0.83, y - 12, 101 - j * 23],
              [x * 1.16, y + 28, -13 - j * 11],
              [x * 1.21, y + 89, -91 - j * 15],
            ],
            6,
            sinew,
            'blood',
            15,
          );
        }
      }
      for (const d of signs) {
        const ligament = [
          [s * 181, 98, 99 * d],
          [s * 126, 202, 95 * d],
          [s * 84, 326, 91 * d - 33],
          [s * 71, 412, 97 * d - 67],
          [s * 70, 474, 85 * d - 26],
          [s * 98, 586, 89 * d - 6],
        ];
        cord(root, ligament, 13, hide, 'skin', D(22, 8));
        if (detail)
          cord(
            root,
            ligament.map(([x, y, z]) => [x, y, z + 12 * d]),
            4,
            sinew,
            'blood',
            21,
          );
        for (let i = 0; i < 3; i++) {
          const h = 164 + 118 * i;
          const vessel = [
            [s * 70, h - 21, 115 * d - 23],
            [s * 44, h + 19, 126 * d - 47],
            [s * 17, h + 62, 141 * d - 55],
            [s * 6, h + 117, 121 * d - 52],
          ];
          cord(root, vessel, 9, flesh, 'skin', D(13, 5));
        }
      }
      const path = [
        [s * 171, 73, 171],
        [s * 107, 168, 131],
        [s * 78, 263, 65],
        [s * 48, 339, 52],
        [s * 45, 440, 71],
        [s * 78, 503, 75],
        [s * 106, 591, 63],
      ];
      cord(root, path, 15, hide, 'skin', D(20, 7));
    }
    // The collar turns on a fleshy saddle. Its hooks remain clear of the
    // recoiling jaw at both extremes of the elevation arc.
    const yaw = organ(root, 'Pivot_Atlas');
    const aim = organ(yaw, 'Muzzle_Lancet');
    anchor(root, 'YawAnchor', [0, 591, 0]);
    anchor(yaw, 'ElevationAnchor', [0, 765, 0]);
    anchor(aim, 'FocusAnchor', [0, 765, 469]);
    bulb(yaw, [0, 624, 0], [166, 100, 154], hide, 'skin', X, 1.36);
    for (const s of signs) {
      grow(
        yaw,
        [
          [s * 65, 558, 0, 49, 74],
          [s * 133, 595, -21, 65, 94],
          [s * 181, 666, -39, 58, 105],
          [s * 199, 745, -72, 43, 94],
          [s * 213, 792, -167, 29, 54],
          [s * 213, 814, -231, 0.5],
        ],
        black,
        'spine',
        { axis: X, n: D(19, 7), m: D(17, 6), lobes: 6 },
      );
      barb(
        yaw,
        [
          [s * 115, 578, 72, 27],
          [s * 178, 618, 79, 34],
          [s * 222, 698, 62, 24],
          [s * 236, 771, -7, 12],
          [s * 235, 820, -59, 0.2],
        ],
        true,
        X,
        1.01,
      );
      bulb(yaw, [s * 201, 678, 7], [38, 53, 51], glow, 'womb', X, 0.85);
    }
    grow(
      aim,
      [
        [0, 831, -365, 7],
        [0, 801, -291, 111, 115],
        [0, 778, -167, 169, 141],
        [0, 765, -18, 163, 126],
        [0, 764, 86, 127, 105],
        [0, 765, 191, 87, 86],
        [0, 765, 262, 59, 56],
      ],
      hide,
      'skin',
      { axis: X, n: D(24, 9), m: D(26, 10), lobes: 7, depth: 0.105, bands: 4 },
    );
    grow(
      aim,
      [
        [0, 797, -376, 12],
        [0, 793, -295, 111, 96],
        [0, 792, -216, 127, 113],
        [0, 787, -120, 106, 103],
      ],
      glow,
      'womb',
      { axis: X, n: D(15, 6), m: D(19, 7) },
    );
    for (const s of signs) {
      // Ridged temples and four sensory pits around the firing aperture.
      grow(
        aim,
        [
          [s * 17, 876, -387, 5],
          [s * 61, 879, -272, 72, 57],
          [s * 76, 861, -113, 82, 59],
          [s * 65, 838, 22, 77, 48],
          [s * 49, 837, 137, 58, 33],
          [s * 22, 827, 252, 15, 22],
          [s * 16, 818, 294, 0.1],
        ],
        shell,
        'shell',
        { axis: X, n: D(26, 9), m: D(18, 7), lobes: 5, depth: 0.168, bands: 6 },
      );
      barb(
        aim,
        [
          [s * 52, 863, 86, 27],
          [s * 71, 887, -46, 48, 41],
          [s * 101, 921, -194, 38, 35],
          [s * 113, 970, -309, 21, 18],
          [s * 92, 1004, -403, 0.19],
        ],
        true,
        X,
        1.16,
      );
      barb(
        aim,
        [
          [s * 98, 771, 94, 29],
          [s * 149, 814, -67, 52],
          [s * 181, 839, -222, 39],
          [s * 215, 891, -302, 15],
          [s * 223, 932, -348, 1],
        ],
        false,
        X,
        1.15,
      );
      for (let j = 0; j < 3; j++) {
        const z = 118 - j * 59,
          x = s * (123 + 20 * j);
        bulb(aim, [x, 787 + j * 3, z], [29 - j * 4, 26 - j * 4, 36 - j * 5], glow, 'spark', X, 0.7);
      }
      const mandible = [
        [s * 96, 690, -72, 59, 65],
        [s * 137, 678, 51, 71, 56],
        [s * 142, 659, 171, 58, 41],
        [s * 103, 671, 308, 39, 26],
        [s * 69, 725, 398, 22, 15],
        [s * 56, 791, 450, 0.5],
      ];
      barb(aim, mandible, true, X, 1.46);
      grow(
        aim,
        [
          [s * 111, 778, -43, 51, 49],
          [s * 131, 743, 39, 55, 63],
          [s * 122, 722, 134, 51, 43],
          [s * 99, 722, 212, 38, 27],
          [s * 72, 741, 306, 0.2],
        ],
        flesh,
        'skin',
        { axis: X, n: D(19, 6), m: D(16, 6), lobes: 5 },
      );
      grow(
        aim,
        [
          [s * 41, 797, 93, 27],
          [s * 88, 813, 143, 33],
          [s * 91, 812, 242, 31],
          [s * 76, 801, 338, 17],
          [s * 52, 781, 447, 0.19],
        ],
        black,
        'spine',
        { axis: X, n: D(16, 7), m: D(13, 5), lobes: 4 },
      );
      cord(
        aim,
        [
          [s * 117, 779, 88],
          [s * 118, 780, 169],
          [s * 94, 774, 254],
          [s * 75, 779, 353],
          [s * 55, 771, 418],
        ],
        11,
        glow,
        'spark',
        D(14, 6),
      );
      for (let i = 0; i < 5; i++) {
        const z = 138 + i * 42,
          x = s * (139 - i * 10),
          y = 672 + i * 6;
        grow(
          aim,
          [
            [x, y, z, 14],
            [x * 0.96, y + 26, z + 4, 9],
            [x * 0.86, y + 48 - i * 3, z + 12, 1],
          ],
          ivory,
          'tooth',
          { axis: Z, n: D(7, 3), m: D(7, 4) },
        );
      }
      if (detail) {
        for (const v of signs) {
          cord(
            aim,
            mandible.map(([x, y, z, r]) => [x + s * r * 0.74, y + v * r * 0.42, z]),
            4.7,
            sinew,
            'blood',
            22,
          );
          cord(
            aim,
            [
              [s * 129, 731, 44],
              [s * 138, 719, 146],
              [s * 118, 697, 220 + v * 20],
              [s * 86, 706, 283],
            ],
            6,
            hide,
            'skin',
            15,
          );
        }
      }
    }
    // A luminous median eye over the hinge is legible from directly overhead.
    bulb(aim, [0, 889, -26], [65, 28, 103], black, 'spine', X, 1.05);
    bulb(aim, [0, 900, -33], [49, 27, 94], glow, 'womb', X, 1.08);
    for (const s of signs) {
      const brow = [
        [s * 14, 891, 72],
        [s * 48, 899, 23],
        [s * 54, 915, -83],
        [s * 51, 920, -143],
        [s * 32, 902, -236],
      ];
      cord(aim, brow, 10, glow, 'spark', D(16, 7));
      cord(
        aim,
        [
          [s * 15, 866, 138],
          [s * 30, 876, 69],
          [s * 55, 886, 11],
          [s * 62, 894, -51],
          [s * 68, 914, -132],
        ],
        9,
        glow,
        'womb',
        D(17, 7),
      );
      for (let j = 0; j < 4; j++) {
        const z = 23 - j * 29;
        const path = [
          [s * 54, 895, z, 8],
          [s * 27, 916, z + 4, 7],
          [s * 13, 926, z + 16, 5],
          [s * 3, 921, z + 27, 0.2],
        ];
        grow(aim, path, black, 'spine', { axis: Z, n: D(8, 4), m: D(7, 4) });
      }
    }
    // Acid chamber and the extruded stinger face down local +Z.
    grow(
      aim,
      [
        [0, 765, 157, 77],
        [0, 765, 215, 95],
        [0, 765, 298, 71],
        [0, 765, 372, 51],
        [0, 765, 413, 44],
      ],
      glow,
      'womb',
      { axis: X, n: D(22, 8), m: D(20, 9), lobes: 7, depth: 0.073, bands: 8 },
    );
    for (let j = 0; j < 5; j++) {
      const a = (tau * j) / 5;
      const lance = (r, z, w) => [cos(a) * r, 765 + sin(a) * r, z, w];
      grow(
        aim,
        [lance(83, 171, 25), lance(82, 244, 23), lance(59, 327, 16), lance(51, 381, 12), lance(51, 437, 0.2)],
        shell,
        'shell',
        { axis: [sin(a), -cos(a), 0], n: D(16, 6), m: D(10, 5) },
      );
    }
    grow(
      aim,
      [
        [0, 765, 396, 35],
        [0, 765, 415, 43],
        [0, 765, 440, 28],
        [0, 765, 462, 6],
      ],
      glow,
      'spark',
      { axis: X, n: D(11, 5), m: D(17, 7), lobes: 6 },
    );
  }
  // A buried stomach seals the shaft. The red filaments and enamel stay in
  // place when the last crystal is prised out or a sac deflates.
  function feedingBed(count, gas) {
    const throat = gas ? 195 : 174;
    grow(
      root,
      [
        [0, -119, 0, 247, 241],
        [0, -38, 0, 313, 303],
        [0, 38, 0, 328, 320],
        [0, 76, 0, 277, 258],
        [0, 85, 0, throat, throat],
        [0, 89, 0, 101, 96],
      ],
      hide,
      'skin',
      { axis: X, n: D(21, 8), m: D(37, 15), lobes: count, depth: 0.079, bands: 6 },
    );
    grow(
      root,
      [
        [0, 75, 0, 145],
        [0, 92, 0, 153],
        [0, 97, 0, 120],
        [0, 99, 0, 42],
        [0, 100, 0, 2],
      ],
      pit,
      'hole',
      { axis: X, n: D(8, 4), m: D(26, 11), lobes: 8 },
    );
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count + 0.032 * sin(i * 1.95),
        axis = lateral(a),
        s = i % 2 ? 1 : -1;
      const p = (r, y, w = 0) => radial(a, r, y, w * s);
      const reach = 476 + 10 * hash(i + 1);
      const base = [
        [...p(128, 54), 61, 43],
        [...p(236, 111), 95, 56],
        [...p(327, 89, 13), 74, 68],
        [...p(402, 50, 42), 53, 41],
        [...p(453, 19, 54), 27, 26],
        [...p(reach, -36, 68), 1],
      ];
      grow(root, base, gas ? flesh : hide, 'skin', { axis, n: D(16, 7), m: D(12, 6), lobes: 5, bands: 5 });
      const spur = [
        [...p(206, 82), 63, 37],
        [...p(277, 142, 7), 87, 45],
        [...p(359, 113, 22), 69, 37],
        [...p(422, 71, 41), 37, 25],
        [...p(445, 31, 58), 20, 21],
        [...p(reach, 1, 63), 0.2],
      ];
      barb(root, spur, false, axis, 0.96);
      const siphon = [
        p(132, 57, -29),
        p(215, 117, -82),
        p(294, 81, -66),
        p(345, 34, -84),
        p(413, 23, -109),
        p(446, 6, -94),
        p(466, -22, -57),
      ];
      cord(root, siphon, 17, sinew, 'blood', D(18, 7));
      if (detail) {
        cord(
          root,
          siphon.map(([x, y, z]) => [x, y + 11, z]),
          4,
          hide,
          'skin',
          16,
        );
        cord(
          root,
          [p(284, 135, 69), p(338, 109, 85), p(366, 65, 65), p(421, 53, 76), p(467, 2, 117)],
          9,
          flesh,
          'blood',
          13,
        );
      }
      const lip = [
        p(throat, 103, -94),
        p(throat + 28, 129, -54),
        p(throat + 45, 148),
        p(throat + 27, 131, 48),
        p(throat, 99, 90),
      ];
      cord(viscera, lip, 31, gas ? hide : flesh, 'skin', D(13, 6));
      cord(
        root,
        [p(53, 93, -16), p(84, 104, -21), p(128, 109, 7), p(158, 128, 39), p(throat, 122, 56)],
        11,
        sinew,
        'blood',
        D(13, 5),
      );
      if (detail) {
        for (const d of signs) {
          const w = 18 * d;
          grow(
            root,
            [
              [...p(128, 104, w), 9],
              [...p(112, 119, w), 7],
              [...p(96, 122, w - 8), 4],
              [...p(87, 118, w - 12), 0.2],
            ],
            horn,
            'bone',
            { axis, n: 7, m: 7, lobes: 3 },
          );
        }
      }
      for (let k = -1; k <= 1; k++) {
        const r = throat + 18 - 18 * k * k,
          w = 44 * k;
        const height = (gas ? 41 : 74) * (1 - 0.37 * abs(k)) + hash(i * 3 + k + 9) * 16;
        grow(
          root,
          [
            [...p(r, 102, w), 17],
            [...p(r - 20, 139, w), 12],
            [...p(r - 37, 132 + 0.57 * height, w - 4), 7],
            [...p(r - 32, 128 + height, w - 7), 0.25],
          ],
          ivory,
          'tooth',
          { axis, n: D(8, 4), m: D(8, 4), lobes: 4 },
        );
      }
    }
  }

  // Broken hexagonal columns share the same growth axis. Separate facet
  // vertices keep the cleavage planes sharp in both the hero and field mesh.
  function crystal(parent, start, tip, radius, seed) {
    const up = unit(sub(tip, start)),
      axis = unit(cross(up, Z)),
      sideAxis = cross(up, axis);
    const positions = [],
      colors = [],
      indices = [];
    const n = 6,
      phase = seed * 0.71,
      crown = 1 - (0.18 * radius) / 100 - 0.07 * hash(seed);
    const faces = [0x044776, 0x0088be, 0x00d0ff, 0x2ae2f7, 0x00a5f4, 0x01599a];
    const at = (j, t, r) => {
      const angle = phase + (j * tau) / n;
      const d = mul(
        add(mul(axis, cos(angle)), mul(sideAxis, sin(angle))),
        radius * (0.9 + 0.14 * hash(j + seed * 11)) * r,
      );
      return add(mix(start, tip, t), d);
    };
    const shoulders = Array.from({ length: n }, (_, j) => crown + 0.069 * sin((j * tau) / n + seed));
    function corner(p, c) {
      positions.push(...mul(p, 0.001));
      colors.push(...c);
      return positions.length / 3 - 1;
    }
    for (let j = 0; j < n; j++) {
      const next = (j + 1) % n;
      const shade = pigment(faces[(j + seed) % n]);
      const a = shoulders[j],
        b = shoulders[next];
      const waist = 0.41 + 0.12 * sin(phase);
      const levels = detail
        ? [
            [0, 0.69, 0.08],
            [0.21, 0.89, 0.34],
            [waist, 0.96, 0.56],
            [waist + 0.018, 0.966, 0.77],
            [0.89, 1, 0.74],
            [1, 1, 0.97],
          ]
        : [
            [0, 0.7, 0.12],
            [0.46, 0.96, 0.51],
            [1, 1, 0.98],
          ];
      const k = positions.length / 3;
      for (const [t, r, f] of levels) {
        corner(at(j, t * a, r), mul(shade, f * 0.78));
        corner(at(next, t * b, r), mul(shade, f));
      }
      for (let i = 0; i < levels.length - 1; i++) {
        const h = k + 2 * i;
        indices.push(h, h + 1, h + 2, h + 1, h + 3, h + 2);
      }
      const l = corner(at(j, a, 1), mix(shade, pigment(0x01afd6), 0.45));
      corner(at(next, b, 1), mul(shade, 0.41));
      corner(tip, pigment(0x54f9ff));
      indices.push(l, l + 1, l + 2);
      const q = corner(start, mul(shade, 0.18));
      corner(at(next, 0, 0.69), mul(shade, 0.18));
      corner(at(j, 0, 0.69), mul(shade, 0.18));
      indices.push(q, q + 1, q + 2);
    }
    mesh(parent, 'crystal', positions, colors, indices);
  }

  function minerals(reservoir) {
    feedingBed(8, false);
    crystal(reservoir, [-29, 10, -34], [19, 661, -46], 102, 2);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8 + 0.18,
        height = [356, 504, 437, 542, 407, 489, 526, 361][i];
      crystal(
        reservoir,
        radial(a, 69, 9),
        radial(a + 0.12, 182 + 31 * hash(i + 6), height),
        61 + 21 * hash(i),
        i + 4,
      );
      const b = a + 0.37;
      crystal(
        reservoir,
        radial(b, 106, 39),
        radial(b, 209, 238 + 72 * hash(i + 1)),
        38 + 12 * hash(i + 2),
        i + 12,
      );
    }
    // Two opposing pairs of shears lever ore out of the jaw. The secondary
    // claw folds underneath each ivory tip and points back into the socket.
    for (const s of signs)
      for (const back of [false, true]) {
        const a = s * (back ? 2.32 : 0.82),
          axis = lateral(a);
        const p = (r, y, w = 0) => radial(a, r, y, w * s);
        const h = back ? 457 : 372;
        const muscle = [
          [...p(211, 37), 69, 57],
          [...p(318, 79), 74, 61],
          [...p(376, 154), 68, 57],
          [...p(354, 223, 14), 54, 46],
          [...p(293, h * 0.72, 25), 33, 24],
        ];
        grow(viscera, muscle, flesh, 'skin', { axis, n: D(16, 7), m: D(14, 6), lobes: 5, bands: 7 });
        barb(
          root,
          [
            [...p(282, 37), 59, 54],
            [...p(381, 99), 87, 69],
            [...p(407, 188), 83, 66],
            [...p(368, 252, 11), 71, 54],
            [...p(310, h * 0.8, 27), 34, 29],
            [...p(235, h * 0.87, 46), 0.3],
          ],
          false,
          axis,
          1.32,
        );
        barb(
          root,
          [
            [...p(394, 208, 6), 42, 29],
            [...p(379, h * 0.74, 15), 51, 42],
            [...p(331, h * 0.89, 24), 38, 26],
            [...p(255, h, 33), 17, 12],
            [...p(211, h - 4, 46), 0.3],
          ],
          true,
          axis,
          1.14,
        );
        barb(
          root,
          [
            [...p(353, 197, -27), 34, 25],
            [...p(298, 185, -39), 34, 21],
            [...p(256, 202, -50), 17, 15],
            [...p(220, 266, -61), 1],
          ],
          true,
          axis,
          0.77,
        );
        for (const d of signs) {
          const vein = [
            p(286, 61, 68 * d),
            p(357, 129, 86 * d),
            p(390, 186, 73 * d),
            p(361, h * 0.66, 63 * d),
            p(315, h * 0.82, 47 * d + 18),
          ];
          cord(root, vein, 13, sinew, 'blood', D(15, 6));
          if (detail) {
            cord(
              root,
              vein.map(([x, y, z]) => [x * 1.02, y + 7, z * 1.02]),
              3.1,
              horn,
              'bone',
              15,
            );
            for (let j = 0; j < 3; j++) {
              const y = 111 + j * 35,
                r = 409 + j * 8,
                off = 51 * d;
              barb(
                root,
                [
                  [...p(r - 35, y, off), 17],
                  [...p(r, y + 13, off + 13 * d), 14],
                  [...p(r + 24, y + 31, off + 18 * d), 8],
                  [...p(r + 30, y + 57, off + 15 * d), 0.2],
                ],
                false,
                axis,
                0.58,
              );
            }
          }
        }
      }
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2,
        axis = lateral(a);
      for (const s of signs) {
        const path = [
          [...radial(a, 380, 81, s * 35), 35, 26],
          [...radial(a, 331, 143, s * 27), 50, 23],
          [...radial(a, 309, 205, s * 33), 36, 21],
          [...radial(a, 266, 248, s * 45), 22, 12],
          [...radial(a, 218, 261, s * 56), 0.1],
        ];
        barb(root, path, false, axis, 0.86);
      }
    }
  }

  // A tilted, lobed bladder. Sample skin and capillaries from the same
  // surface so the channels follow their host even during depletion.
  function lung(reservoir, center, r, h, tilt, phase, count) {
    const sap = [0x053221, 0x11832f, 0x27c82c, 0x71ee1d, 0x3dd41e, 0x0c731f, 0x12361d];
    const positions = [],
      colors = [],
      indices = [];
    const n = D(22, 9),
      m = D(32, 12);
    const point = (t, angle) => {
      const wave = (t - 0.5) * PI;
      const bend = angle + 0.46 * t + 0.05 * sin(t * 14 + angle * 3);
      const lobe = 1 - 0.043 * cos((angle - phase) * count) + 0.013 * sin(angle * 3 + t * 17);
      const rho = max(0.14, r * max(0, cos(wave)) ** 0.79 * (1 + 0.17 * sin(wave)) * lobe);
      return add(add(center, mul(tilt, h * sin(wave))), radial(bend, rho, 0));
    };
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      for (let j = 0; j < m; j++) {
        const a = (tau * j) / m;
        const line = cos((a - phase) * count);
        const capillary = sin(6 * a - t * 9 + cos(a * 2)) * sin(15 * t + cos(a * 4));
        const shade = 1 - 0.46 * max(0, line) ** 3 + 0.19 * capillary;
        const c = tint(sap, t + 0.012 * sin(9 * a + 3 * t));
        positions.push(...mul(point(t, a), 0.001));
        colors.push(...mul(c, shade));
        if (i < n) {
          const k = i * m + j,
            l = i * m + ((j + 1) % m);
          indices.push(k, l, k + m, l, l + m, k + m);
        }
      }
    }
    for (let j = 1; j < m - 1; j++) {
      const k = n * m;
      indices.push(0, j + 1, j, k, k + j, k + j + 1);
    }
    mesh(reservoir, 'bladder', positions, colors, indices);
    for (let j = 0; j < count; j++) {
      const a = phase + (j * tau) / count;
      const strand = Array.from({ length: 11 }, (_, i) => point(0.045 + 0.092 * i, a));
      cord(reservoir, strand, r * 0.039, [0x063119, 0x0a6318, 0x3ecf34, 0x11631f], 'lymph', D(20, 9));
      if (detail) {
        const tip = [
          strand[3],
          point(0.41, a + 0.12),
          point(0.47, a + 0.3),
          point(0.55, a + 0.35),
          point(0.6, a + 0.52),
        ];
        cord(reservoir, tip, r * 0.018, [0x488817, 0x8ae241, 0x77dd38], 'lymph', 11);
      }
    }
  }
  // The red lip curves round a dark recessed lumen. Closing the end of a
  // normal swept tube here would leave a solid cap visible from above.
  function siphonLip(p, height, axis) {
    const center = p(398, height + 22, 61);
    const tangent = unit(sub(center, p(362, height - 33, 54)));
    const sideAxis = unit(cross(tangent, axis)),
      along = cross(sideAxis, tangent);
    const profile = [
      [-48, 42, 0x331619],
      [-31, 48, 0x6b2927],
      [-19, 46, 0x4b191c],
      [-12, 56, 0x69231f],
      [-2, 60, 0xbb4d38],
      [7, 49, 0x971d17],
      [9, 38, 0x57151b],
      [1, 31, 0x2b0709],
      [-15, 28, 0x170206],
      [-28, 15, 0x080205],
      [-30, 0.1, 0x090203],
    ];
    const positions = [],
      colors = [],
      indices = [];
    const m = D(24, 10);
    for (let i = 0; i < profile.length; i++) {
      const [offset, r, color] = profile[i];
      for (let j = 0; j < m; j++) {
        const a = (j * tau) / m,
          k = sin(a * 5) + 0.39 * cos(9 * a);
        const spoke = add(mul(along, cos(a)), mul(sideAxis, sin(a)));
        const v = add(add(center, mul(tangent, offset + k * 1.65)), mul(spoke, r * (1 + k * 0.045)));
        positions.push(...mul(v, 0.001));
        colors.push(...mul(pigment(color), 1 + 0.16 * k));
        if (i) {
          const k = (i - 1) * m + j,
            l = (i - 1) * m + ((j + 1) % m);
          indices.push(k, l, k + m, l, l + m, k + m);
        }
      }
    }
    mesh(root, 'blood', positions, colors, indices);
  }
  function gas(reservoir) {
    feedingBed(6, true);
    lung(reservoir, [-40, 356, -42], 169, 287, [-0.11, 1, -0.08], 0.17, 9);
    lung(reservoir, [138, 289, 46], 112, 196, [0.18, 1, 0.03], 0.56, 6);
    lung(reservoir, [-54, 249, 154], 105, 167, [-0.02, 1, 0.18], 0.38, 5);
    lung(reservoir, [-169, 222, 49], 83, 143, [-0.22, 1, -0.05], 0.04, 4);
    lung(reservoir, [77, 224, -179], 106, 139, [0.23, 1, -0.13], 0.55, 4);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6 + 0.52,
        axis = lateral(a),
        long = i % 2 === 1;
      const height = long ? 408 + 37 * hash(i) : 281 + 27 * hash(i);
      const p = (r, y, w = 0) => radial(a, r, y, w);
      // An open, recurved siphon. The lip folds back into the tube so the
      // black inside remains clearly visible from the campaign camera.
      const trunk = [
        [...p(368, 31, -91), 33],
        [...p(338, 81, -66), 72, 56],
        [...p(307, 160, -40), 68, 63],
        [...p(303, height * 0.7, -1), 49],
        [...p(333, height * 0.86, 32), 36],
        [...p(358, height - 33, 53), 39],
        [...p(373, height - 17, 56), 42],
      ];
      grow(root, trunk, hide, 'skin', { axis, n: D(19, 8), m: D(17, 7), lobes: 6, depth: 0.1, bands: 9 });
      siphonLip(p, height, axis);
      barb(
        root,
        [
          [...p(314, 42, 13), 72, 44],
          [...p(322, 118, 41), 81, 49],
          [...p(298, 194, 77), 72, 35],
          [...p(256, height * 0.72 + 22, 93), 47, 28],
          [...p(224, height * 0.8 + 37, 95), 21, 17],
          [...p(206, height + 39, 77), 1],
        ],
        false,
        axis,
        1.09,
      );
      const fold = [
        [...p(344, 102, 39), 22],
        [...p(349, 163, 76), 28],
        [...p(302, 218, 108), 22],
        [...p(268, height * 0.81, 130), 11],
        [...p(223, height * 0.91 + 18, 125), 0.3],
      ];
      barb(root, fold, true, axis, 0.87);
      const line = [
        p(373, 16, -19),
        p(319, 69, -8),
        p(270, 139, 19),
        p(265, height * 0.69, 32),
        p(272, height * 0.84, 48),
        p(282, height * 0.94, 55),
      ];
      cord(viscera, line, 14, flesh, 'skin', D(18, 7));
      if (detail) {
        for (const s of signs) {
          const vein = trunk.map(([x, y, z, w]) => add([x, y, z], mul(axis, s * w * 0.98)));
          cord(root, vein, 5.3, sinew, 'blood', 19);
        }
      }
    }
  }

  // These fixed, hooked buttresses make the Clade read as a deliberate
  // biopunk installation rather than a soft coral pile. They do not sit in
  // Reservoir, so depletion still removes only the harvestable body while the
  // black-red cradle, its veins and its silhouette remain in the field.
  function nocturneCuirass() {
    const crown = organ(root, 'Nocturne Cuirass');
    const count = kind === 6 ? 5 : kind === 'outpost' ? 3 : kind === 10 ? 4 : kind === 'gas' ? 5 : 4;
    const radius = kind === 6 ? 348 : kind === 'outpost' ? 282 : kind === 10 ? 302 : kind === 'gas' ? 337 : 316;
    const high = kind === 6 ? 705 : kind === 'outpost' ? 488 : kind === 10 ? 464 : kind === 'gas' ? 432 : 386;
    const width = kind === 6 ? 76 : kind === 'outpost' ? 64 : 58;
    for (let i = 0; i < count; ++i) {
      const a = (tau * i) / count + (kind === 10 ? PI / count : 0.18),
        axis = lateral(a),
        p = (r, y, w = 0) => radial(a, r, y, w),
        flare = i % 2 ? -1 : 1;
      // The root turns inward before it rises, creating a ribbed, hooked
      // crown that keeps an open negative space around the existing Core.
      grow(
        crown,
        [
          [...p(radius, -38, flare * width * 0.56), width * 0.76, width * 0.61],
          [...p(radius * 0.98, 42, flare * width * 0.8), width, width * 0.74],
          [...p(radius * 0.82, high * 0.31, flare * width * 0.59), width * 0.79, width * 0.63],
          [...p(radius * 0.61, high * 0.59, flare * width * 0.29), width * 0.56, width * 0.44],
          [...p(radius * 0.39, high * 0.82, flare * width * 0.08), width * 0.28, width * 0.23],
          [...p(radius * 0.31, high, 0), 2.2, 2.2],
        ],
        shell,
        'shell',
        { axis, n: D(15, 6), m: D(13, 6), lobes: 7, depth: 0.15, twist: 0.92, bands: 7 },
      );
      cord(
        crown,
        [
          p(radius * 1.01, 4, flare * width * 0.76),
          p(radius * 0.91, high * 0.24, flare * width * 0.91),
          p(radius * 0.69, high * 0.51, flare * width * 0.52),
          p(radius * 0.45, high * 0.77, flare * width * 0.14),
        ],
        D(9.2, 5.1),
        sinew,
        'blood',
        D(14, 5),
      );
      barb(
        crown,
        [
          [...p(radius * 0.92, 28, -flare * width * 0.45), width * 0.55, width * 0.4],
          [...p(radius * 0.86, high * 0.36, -flare * width * 0.68), width * 0.47, width * 0.32],
          [...p(radius * 0.66, high * 0.63, -flare * width * 0.33), width * 0.26, width * 0.19],
          [...p(radius * 0.43, high * 0.87, 0), 2.1, 2.1],
        ],
        true,
        axis,
        0.84,
      );
      if (detail || i % 2 === 0)
        bulb(
          crown,
          p(radius * 0.7, high * 0.57, flare * width * 0.27),
          [D(19, 13), D(31, 20), D(16, 11)],
          sinew,
          'womb',
          axis,
          0.78,
        );
    }
    // A low black throat and a small clutch of visible red organs keep the
    // silhouette sinister at tactical scale without consuming the deposit.
    bulb(crown, [0, high * 0.27, 0], [D(92, 62), D(34, 24), D(92, 62)], hide, 'shell', X, 0.83);
    for (let i = 0; i < count; ++i) {
      const a = (tau * i) / count + 0.18;
      bulb(
        crown,
        radial(a, radius * 0.32, high * 0.35),
        [D(15, 10), D(22, 15), D(15, 10)],
        sinew,
        'womb',
        lateral(a),
        0.64,
      );
    }
  }

  if (extraction) {
    const reservoir = organ(root, 'Reservoir', 'pulse');
    if (kind === 'minerals') minerals(reservoir);
    else gas(reservoir);
  } else if (kind === 6) citadel();
  else if (kind === 'outpost') outpost();
  else if (kind === 10) spire();
  else throw new Error('Unknown Serein site: ' + kind);
  nocturneCuirass();
  return root;
}
