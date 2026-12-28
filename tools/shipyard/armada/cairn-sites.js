import { finishCairn } from '../../../src/armada/cairn.js';
import { smoothHardSurface } from './cairn-ceramic.js';

// Castings are dimensioned in hundredths of the site footprint. The same foundry
// makes the trunnions, inspection covers and furnace jackets for all sites.
const T = globalThis.THREE;
const PI = Math.PI,
  TAU = 2 * PI,
  sides = [-1, 1];
const O = [0, 0, 0],
  Y = [0, 1, 0];
const vec = (p) => new T.Vector3(...p);
const mid = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t);

function node(p, at = O, rot = O, name = '') {
  const n = new T.Group();
  n.position.set(...at);
  n.rotation.set(...rot);
  n.name = name;
  p.add(n);
  return n;
}
function drive(p, type, at = O) {
  const g = node(p, at);
  g.userData.drive = type;
  return g;
}
function radial(g, n, fn, start = 0) {
  for (let i = 0; i < n; i++) fn(node(g, O, [0, start + (i * TAU) / n, 0]), i);
}
function mesh(g, geo, m, p = O) {
  const obj = new T.Mesh(geo, m);
  obj.position.set(...p);
  g.add(obj);
  return obj;
}
function facets(g, points, m) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  smoothHardSurface(geo);
  return mesh(g, geo, m);
}
function quad(out, a, b, c, d) {
  out.push(...a, ...b, ...c, ...a, ...c, ...d);
}
function loft(g, rings, m, cap = true) {
  const points = [],
    n = rings[0].length;
  for (let i = 1; i < rings.length; i++) {
    const u = rings[i - 1],
      v = rings[i];
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      quad(points, u[j], u[k], v[k], v[j]);
    }
  }
  if (cap) {
    const u = rings[0],
      v = rings.at(-1);
    for (let j = 1; j < n - 1; j++) points.push(...u[0], ...u[j + 1], ...u[j], ...v[0], ...v[j], ...v[j + 1]);
  }
  return facets(g, points, m);
}
function octagon(w, d, c) {
  const a = w / 2,
    b = d / 2,
    t = Math.min(w, d) * c;
  return [
    [-a + t, -b],
    [a - t, -b],
    [a, -b + t],
    [a, b - t],
    [a - t, b],
    [-a + t, b],
    [-a, b - t],
    [-a, -b + t],
  ];
}
// Each course has an independent plan, centre and corner cut. Sloping the
// whole wall leaves room for pipe chases under the overhanging armor.
function casting(g, m, rows) {
  return loft(
    g,
    rows.map(([y, w, d, z = 0, x = 0, c = 0.18]) => octagon(w, d, c).map(([u, v]) => [x + u, y, z - v])),
    m,
  );
}
function slab(g, m, x, y, z, w, h, d, c = 0.14) {
  if (!c) return mesh(g, new T.BoxGeometry(w, h, d), m, [x, y, z]);
  return casting(g, m, [
    [y - h / 2, w, d, z, x, c],
    [y + h / 2, w, d, z, x, c],
  ]);
}
function panel(g, m, x, y, z, w, h, d, c = 0.16) {
  return loft(
    g,
    [z - 0.5 * d, z + 0.5 * d].map((k) => octagon(w, h, c).map(([u, v]) => [u + x, v + y, k])),
    m,
  );
}
function block(g, m, x, y, z, w, h, d) {
  return slab(g, m, x, y, z, w, h, d, 0);
}
function pipe(g, m, a, b, r, s = r, n = 10, open = false) {
  const dir = vec(b).sub(vec(a));
  const obj = mesh(g, new T.CylinderGeometry(s, r, dir.length(), n, 1, open), m, mid(a, b));
  obj.quaternion.setFromUnitVectors(vec(Y), dir.normalize());
  return obj;
}
function disc(g, m, r, y, h, n = 24, s = r) {
  return pipe(g, m, [0, y - h / 2, 0], [0, y + h / 2, 0], r, s, n);
}
function skin(g, m, profile, n = 24, a = 0, b = TAU) {
  const pts = [],
    ring = profile.map(([r, y]) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = a + ((b - a) * i) / n;
        return [r * Math.sin(t), y, r * Math.cos(t)];
      }),
    );
  for (let j = 0; j < ring.length; j++) {
    const u = ring[j],
      v = ring[(j + 1) % ring.length];
    for (let i = 0; i < n; i++) quad(pts, u[i], u[i + 1], v[i + 1], v[i]);
  }
  if (b - a < TAU - 1e-5) {
    for (let k = 1; k < ring.length - 1; k++)
      pts.push(
        ...ring[0][0],
        ...ring[k][0],
        ...ring[k + 1][0],
        ...ring[0][n],
        ...ring[k + 1][n],
        ...ring[k][n],
      );
  }
  return facets(g, pts, m);
}
function collar(g, m, r, w, y, h, n = 28) {
  return skin(
    g,
    m,
    [
      [r, y - h / 2],
      [r, y + h / 2],
      [r - w, y + h / 2],
      [r - w, y - h / 2],
    ],
    n,
  );
}

export function build(kind, detail = true, side = 0) {
  const root = new T.Group();
  root.name =
    kind === 6 ? 'Cairn • Kiln Citadel' : kind === 10 ? 'Cairn • Hammer Spire' : 'Cairn • Ironworks Outpost';
  root.scale.setScalar(0.01);
  function metal(name, c, m = 0.48, r = 0.51, glow = 0, power = 0) {
    const mat = new T.MeshStandardMaterial({
      color: c,
      metalness: m,
      roughness: r,
      emissive: glow,
      emissiveIntensity: power,
    });
    mat.name = 'Combine ' + name;
    return mat;
  }
  const black = metal('slag', 0x111315, 0.24, 0.76),
    cavity = metal('recess', 0x080807, 0.17, 0.8);
  const iron = metal('gunmetal', 0x373b3c, 0.61, 0.45),
    graphite = metal('cast iron', 0x25292b, 0.54, 0.54);
  const steel = metal('rolled plate', 0x5f6360, 0.48, 0.49),
    nickel = metal('piston', 0x969389, 0.76, 0.29);
  const armor = metal('tungsten', 0x474d4d, 0.5, 0.51),
    copper = metal('copper', 0x94643f, 0.61, 0.48);
  const paint = metal('squadron', side ? 0xa42819 : 0x126c9b, 0.38, 0.5, side ? 0x771705 : 0x00396c, 0.28);
  const lamp = metal(
    'identification',
    side ? 0xff4b1c : 0x25cfff,
    0.17,
    0.29,
    side ? 0xff2506 : 0x009cff,
    1.7,
  );
  const ember = metal('heat', 0xff5611, 0.15, 0.38, 0xff2401, 1.02);
  const core = metal('molten', 0xffb542, 0.13, 0.29, 0xff5804, 1.95);
  const yellow = metal('ochre', 0xdc8d24, 0.33, 0.57),
    white = metal('stencil', 0xc1bdac, 0.16, 0.65);
  const N = detail ? 32 : 16;
  function ram(g, a, b, r) {
    pipe(g, nickel, a, b, r * 0.63, r * 0.63, detail ? 12 : 6);
    pipe(g, graphite, a, mid(a, b, 0.58), r, r, detail ? 12 : 6);
    if (detail)
      for (const t of [0.08, 0.45, 0.56, 0.87])
        pipe(
          g,
          t === 0.45 ? copper : steel,
          mid(a, b, t),
          mid(a, b, t + 0.05),
          t > 0.8 ? r * 0.8 : r * 1.16,
          t > 0.8 ? r * 0.8 : r * 1.16,
          10,
          true,
        );
  }
  function hose(g, m, r, path) {
    if (!detail) return;
    const curve = new T.CatmullRomCurve3(path.map(vec));
    mesh(g, new T.TubeGeometry(curve, path.length * 3, r, 7, false), m);
    for (const t of [0.055, 0.85])
      pipe(
        g,
        steel,
        curve.getPointAt(t).toArray(),
        curve.getPointAt(t + 0.078).toArray(),
        r * 1.19,
        r * 1.19,
        8,
        true,
      );
  }
  function studs(g, x, y, z, d, n, r = 0.45) {
    if (!detail) return;
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n,
        u = x + d * Math.sin(a),
        v = z + d * Math.cos(a);
      pipe(g, nickel, [u, y - 0.07, v], [u, y + 0.18, v], r, r * 0.86, 6);
    }
  }
  function warning(g, x, y, z, w, h, n = 6) {
    const pts = [],
      s = w / n;
    block(g, black, x, y, z, w, h, 0.16);
    for (let i = 0; i < n; i++) {
      const u = x - w / 2 + s * i,
        v = y - h / 2;
      quad(
        pts,
        [u, v, z + 0.1],
        [u + s * 0.56, v, z + 0.1],
        [u + s * 0.98, v + h, z + 0.1],
        [u + s * 0.42, v + h, z + 0.1],
      );
    }
    facets(g, pts, yellow);
  }
  function grille(g, x, y, z, w, h, n = 8, hot = false) {
    panel(g, cavity, x, y, z, w, h, 0.7, 0.08);
    if (hot) block(g, ember, x, y, z + 0.43, w * 0.86, h * 0.75, 0.15);
    const count = detail ? n : Math.max(3, Math.floor(n * 0.54));
    for (let i = 0; i < count; i++)
      block(
        g,
        iron,
        x + ((i - (count - 1) * 0.5) * w * 0.86) / count,
        y,
        z + 0.54,
        (w * 0.55) / count,
        h * 0.92,
        1.09,
      ).rotation.y = 0.23;
    if (detail)
      for (const s of sides) block(g, steel, x, y + s * h * 0.47, z + 0.61, w * 0.87, h * 0.09, 0.66);
  }
  function mark(g, x, y, z, scale = 1) {
    const p = node(g, [x, y, z]);
    p.scale.setScalar(scale);
    const pts = [];
    for (const s of sides) {
      const j =
        s > 0
          ? [
              [0.46, -2.2],
              [4.4, 1],
              [4.4, 3.1],
              [0.46, -0.2],
            ]
          : [
              [-4.4, 1],
              [-0.46, -2.2],
              [-0.46, -0.2],
              [-4.4, 3.1],
            ];
      quad(pts, ...j.map(([x, y]) => [x, y, 0.02]));
    }
    facets(p, pts, white);
    if (detail) for (let i = 0; i < 3; i++) block(p, white, 2.1 + i * 1.1, -2.6, 0, 0.63, 1.1, 0.14);
  }
  function exhaust(g, at, h, r, index) {
    const p = node(g, at);
    disc(p, iron, r, h * 0.44, h * 0.91, N * 0.5, r * 0.83);
    disc(p, black, r * 0.9, h * 0.85, h * 0.26, N * 0.5);
    disc(p, ember, r * 0.92, h * 0.833, h * 0.037, N * 0.5);
    disc(p, armor, r * 1.05, h * 0.89, h * 0.078, N * 0.5);
    collar(p, steel, r * 0.98, r * 0.18, h * 0.963, h * 0.074, N * 0.5);
    disc(p, cavity, r * 0.82, h * 0.984, 0.23, N * 0.5);
    disc(drive(p, 'pulse'), ember, r * 0.56, h * 0.99, 0.15, N * 0.5);
    if (detail) {
      for (const t of [0.24, 0.36, 0.65, 0.79])
        disc(p, t === 0.65 ? copper : graphite, r * (1.16 - 0.2 * t), h * t, h * 0.052, 16);
      radial(p, 8, (q) => block(q, graphite, 0, h * 0.49, r * 0.91, r * 0.164, h * 0.63, r * 0.23));
      for (let j = -1; j <= 1; j++) block(p, graphite, r * 0.33 * j, h * 0.998, 0, r * 0.088, 0.34, r * 1.22);
    }
    node(p, [0, h, 0], O, 'Exhaust' + index);
  }
  function fan(g, at, r) {
    const p = node(g, at);
    disc(p, cavity, r, 0, 1, N);
    collar(p, steel, r, r * 0.104, 0.73, 1.69, N);
    disc(p, ember, r * 0.83, 0.53, 0.09, N);
    const wheel = drive(p, 'fan', [0, 0.94, 0]);
    radial(wheel, detail ? 12 : 7, (q) => {
      const fin = slab(
        q,
        iron,
        r * 0.06,
        0,
        r * 0.53,
        r * (detail ? 0.276 : 0.42),
        r * 0.074,
        r * 0.68,
        detail ? 0.11 : 0,
      );
      fin.rotation.set(0.05, 0.31, 0.54);
    });
    disc(wheel, graphite, r * 0.31, 0.12, 1.53, 12, r * 0.23);
    disc(wheel, nickel, r * 0.16, 1, 0.4, 10);
    if (detail) studs(p, 0, 1.61, 0, r * 0.948, 9, r * 0.029);
  }
  // Standard inspection cover, grease fittings and guide rollers.
  function hatch(g, x, y, z, r) {
    const p = node(g, [x, y, z], [PI / 2, 0, 0]);
    disc(p, graphite, r, 0, 0.81, detail ? 16 : 8);
    disc(p, steel, r * 0.85, 0.56, 0.49, detail ? 16 : 8);
    disc(p, black, r * 0.61, 0.83, 0.41, detail ? 16 : 8);
    disc(p, copper, r * 0.41, 1.13, 0.41, 8);
    if (detail) {
      studs(p, 0, 0.82, 0, r * 0.72, 8, 0.18);
      block(p, graphite, 0, 1.46, 0, r * 0.58, 0.27, r * 0.19);
    }
  }
  function foothold(g, w, z) {
    panel(g, iron, 0, 4.46, z, w, 5.61, 1.11);
    grille(g, 0, 4.59, z + 0.62, w * 0.51, 3.67, 9);
    for (const s of sides) {
      hatch(g, s * w * 0.375, 4.72, z + 0.71, 2.06);
      if (detail) {
        for (const y of [2.63, 6.58])
          for (const x of [0.24, 0.46])
            pipe(g, nickel, [s * w * x, y, z + 0.55], [s * w * x, y, z + 0.85], 0.31, 0.31, 6);
      }
    }
  }
  function aerial(g, x, y, z, h) {
    const p = node(g, [x, y, z]);
    disc(p, graphite, 1.1, 0, 3.26, 8);
    disc(p, nickel, 0.55, 2.4, 3.87, 8);
    disc(p, iron, 0.31, h * 0.5 + 1.64, h - 3.26, 6, 0.16);
    disc(p, core, 0.29, h, 0.7, 8);
    if (detail) for (const y of [1.44, 3.1, 4.1]) disc(p, steel, 0.84, y, 0.56, 8);
  }
  function plinth(g, w, d) {
    casting(g, graphite, [
      [-4, w, d, 0, 0, 0.25],
      [2, w, d, 0, 0, 0.25],
      [5, w * 0.95, d * 0.95, 0, 0, 0.25],
    ]);
    casting(g, iron, [
      [5, w * 0.94, d * 0.94, 0, 0, 0.25],
      [8, w * 0.94, d * 0.94, 0, 0, 0.25],
      [9, w * 0.88, d * 0.88, 0, 0, 0.25],
    ]);
  }
  // A blast gate under a projecting armored lintel. Paired cheeks leave the
  // individual shutter tracks accessible from the service ramp.
  function gate(g) {
    casting(g, graphite, [
      [0.1, 31, 19, 38],
      [6, 30, 19, 38],
      [21, 25, 16, 37],
      [26, 22, 13, 36],
    ]);
    panel(g, iron, 0, 12, 45, 25, 17, 5, 0.16);
    panel(g, black, 0, 11, 47, 20, 15, 2.2, 0.13);
    panel(g, cavity, 0, 11, 48, 18, 13, 0.66, 0.17);
    for (const s of sides) {
      casting(g, armor, [
        [1, 6, 14, 42, s * 12.4],
        [6, 6, 14, 42, s * 12.4],
        [19, 5, 10, 41, s * 10.1],
        [21, 4, 9, 40, s * 10],
      ]);
      panel(g, iron, 4.19 * s, 10.7, 48.36, 8, 11, 0.7, 0.08);
      block(g, lamp, s * 8.91, 12, 48.24, 0.52, 6.1, 0.56);
      if (detail) {
        for (let j = 0; j < 4; j++) block(g, graphite, 4.2 * s, 7 + j * 2.62, 48.85, 7.8, 0.48, 0.37);
        block(g, steel, s * 0.82, 11, 48.94, 0.86, 9.6, 0.45);
        ram(g, [s * 12.4, 4, 48.6], [s * 10.1, 19.3, 45.35], 0.87);
        hose(g, copper, 0.56, [
          [s * 14, 8, 42],
          [s * 15.4, 13, 39],
          [s * 15.1, 20, 34],
          [s * 11.8, 24, 31],
        ]);
      }
    }
    warning(g, 0, 17.9, 48.24, 15.3, 1.6, 9);
    panel(g, paint, 0, 20.26, 46.29, 22.8, 3.65, 4.1);
    block(g, lamp, 0, 20.8, 48.42, 12, 0.75, 0.41);
    casting(g, armor, [
      [17, 28, 15, 38],
      [22, 28, 15, 38],
      [26, 23, 12, 37],
      [27.5, 19, 9, 36],
    ]);
    grille(g, 0, 24.2, 44.25, 16, 3.4, 13);
    slab(g, iron, 0, 2.25, 45.5, 21, 4.3, 9);
    if (detail) {
      for (let j = 0; j < 3; j++) block(g, steel, 0, 4.5, 47.3 + j * 0.94, 17, 0.27, 0.5);
      for (const s of sides)
        for (let j = 0; j < 4; j++) block(g, steel, s * 8, 27.66, 33 + j * 1.85, 2.7, 0.53, 0.74);
    }
  }

  function buttress(g) {
    casting(g, graphite, [
      [-4, 31, 28, 40],
      [5, 31, 28, 40],
      [8, 28, 26, 40],
      [23, 26, 21, 36],
      [40, 21, 15, 31],
      [44, 16, 13, 29],
    ]);
    casting(g, iron, [
      [2, 30, 24, 42],
      [8, 30, 24, 42],
      [12, 27, 19, 42],
    ]);
    casting(g, armor, [
      [12, 27, 19, 42],
      [15, 27, 18, 42],
      [22, 25, 17, 40],
      [25, 20, 16, 39],
    ]);
    grille(g, 0, 17.45, 50, 17, 6.5, 12, true);
    warning(g, 0, 9.54, 53.39, 20, 2.1, 10);
    foothold(g, 20, 54.28);
    if (detail) {
      for (const s of sides) {
        const q = node(g, [s * 13.12, 17.4, 40], [0, s * 1.43, 0]);
        hatch(q, 0, 0, 0, 3.49);
        const side = node(g, [s * 8.47, 36.8, 35.7], [0, (s * PI) / 2, 0]);
        grille(side, 0, 0, 0, 7.72, 12.7, 5, true);
        for (let j = 0; j < 4; j++)
          pipe(g, iron, [s * 10.43, 21 + j * 2.69, 30], [s * 11.2, 21 + j * 2.69, 35], 1.14, 1.14, 8);
      }
      for (let j = 0; j < 5; j++) block(g, steel, (j - 2) * 3.72, 12.33, 51.59, 2.45, 0.66, 1.8);
    }
    casting(g, graphite, [
      [23, 21, 17, 38],
      [35, 20, 15, 36],
      [55, 14, 13, 31],
    ]);
    for (const s of sides) {
      const x = 10.6 * s;
      ram(g, [x, 14, 42], [s * 7.4, 52, 32], 2.2);
      casting(g, steel, [
        [6, 6, 15, 45, s * 12.1],
        [12, 6.5, 14.8, 45, s * 12.1],
        [19, 5.9, 12, 44, s * 11.8],
        [21, 4, 9, 44, s * 11.8],
      ]);
      hose(g, black, 1.16, [
        [s * 14, 9, 39],
        [s * 15.5, 19, 33],
        [s * 13, 30, 26],
        [s * 9.8, 41, 23],
      ]);
      hose(g, copper, 0.69, [
        [s * 12.8, 8, 42],
        [s * 14.7, 19, 36],
        [s * 14, 29, 32],
        [s * 10, 46, 27],
      ]);
      if (detail) {
        pipe(g, iron, [s * 11, 4, 51], [s * 11, 5, 51], 1.4, 1.4, 8);
        for (let j = 0; j < 3; j++) block(g, graphite, x, 9 + j * 2.44, 52.18, 2.36, 1.16, 0.72);
        block(g, ember, x, 17.6, 50.56, 1.45, 1.3, 0.64);
      }
    }
    // Sloping armored shroud over the expansion joint.
    casting(g, armor, [
      [21, 17, 15, 39],
      [26, 21, 16, 38],
      [43, 18, 15, 34],
      [53, 16, 14, 31],
      [56, 13, 12, 30],
    ]);
    casting(g, paint, [
      [27, 14, 4, 44.4],
      [31, 17, 5, 43.2],
      [46, 14, 4.8, 39.4],
      [49, 10, 3.8, 38.4],
    ]);
    const face = node(g, [0, 37, 44.34], [-0.252, 0, 0]);
    mark(face, 0, 1, 0.58, 1.03);
    for (const s of sides) block(face, lamp, s * 5.78, 0, 0.37, 0.84, 10.7, 0.53);
    if (detail) {
      panel(face, graphite, 0, -7.11, 0.35, 12.3, 2.6, 0.93);
      grille(face, 0, -7.1, 0.7, 10, 1.8, 9);
      for (const s of sides) {
        block(face, steel, 7.8 * s, -1.4, -0.85, 0.8, 13.9, 1.37);
        for (let j = 0; j < 3; j++)
          pipe(face, nickel, [6 * s, 5.5 + j * 0.92, -0.36], [6 * s, 5.5 + j * 0.92, 0.64], 0.28, 0.28, 6);
      }
      for (let i = 0; i < 3; i++) slab(g, graphite, 0, 47 + i * 2.12, 39.4 - i * 0.65, 12.2 - i, 1.18, 3);
    }
  }

  function citadel() {
    plinth(root, 89, 89);
    disc(root, graphite, 37, 16, 27, 16, 32);
    disc(root, black, 33, 28, 10, 16, 28);
    disc(root, iron, 30, 37, 16, 16, 27);
    disc(root, black, 25, 51, 23, N, 22);
    radial(root, 4, (p) => {
      gate(p);
      if (detail) {
        for (const s of sides) {
          const cover = node(p, [s * 11.5, 23.25, 40], [0, s * 0.43, 0]);
          hatch(cover, 0, 0, 0.92, 2.48);
          for (let j = 0; j < 4; j++) {
            const a = [s * 8.34, 26.8, 31.4 + j * 2.36];
            pipe(p, nickel, a, [a[0], 27.98, a[2]], 0.46, 0.46, 6);
          }
          const support = node(p, [s * 15.3, 8.1, 34.2], [0, s * 0.41, 0]);
          pipe(support, steel, [0, 1.5, 0], [0, 9, 0], 1.78, 1.32, 10);
          for (let j = 0; j < 3; j++) disc(support, graphite, 1.87, 2.33 + 2.67 * j, 0.82, 10);
          hose(p, graphite, 1.04, [
            [s * 13.6, 8.1, 35],
            [s * 15.8, 16.1, 33.3],
            [s * 16.7, 21.9, 31],
            [s * 13, 27.4, 30],
          ]);
        }
      }
      casting(p, graphite, [
        [23, 27, 14, 28],
        [32, 28, 14, 28],
        [42, 22, 10, 28],
        [46, 17, 8, 26],
      ]);
      casting(p, steel, [
        [27, 28, 11, 30],
        [31, 27, 11, 30],
        [37, 23, 11, 28.6],
        [39, 21, 8, 28],
      ]);
      grille(p, 0, 32.33, 35, 19.3, 6.4, 15, true);
      panel(p, iron, 0, 40.7, 30.25, 21, 7.51, 5.18);
      panel(p, cavity, 0, 41.16, 32.51, 18, 4.3, 1.19);
      panel(p, lamp, 0, 41.4, 33, 15.6, 1.23, 0.84);
      for (const s of sides) {
        ram(p, [s * 12.3, 23, 35], [s * 9.4, 47, 24.4], 1.65);
        if (detail) {
          hose(p, copper, 0.73, [
            [s * 7, 29, 31],
            [s * 14, 33, 28],
            [s * 14.21, 43, 24],
            [s * 9.97, 47, 20],
          ]);
          hose(p, black, 0.97, [
            [s * 11.7, 25, 31],
            [s * 15.5, 34, 31],
            [s * 15, 43, 28],
            [s * 12, 51, 21],
          ]);
          for (let j = 0; j < 3; j++) block(p, graphite, s * (4.4 + j * 2.15), 41, 33.6, 0.64, 3.6, 0.5);
        }
      }
    });
    radial(
      root,
      4,
      (p, i) => {
        buttress(p);
        exhaust(p, [0, 50, 30], i === 1 || i === 2 ? 31 : 18, 5.52, i);
        if (i === 1 || i === 2) {
          aerial(p, -5.19, 53.61, 33.92, 19.2);
          aerial(p, -6.42, 52.76, 34.4, 14.2);
        }
        if (detail) {
          for (const s of sides) {
            const p2 = node(p, [s * 11, 0, 20]);
            pipe(p2, iron, [0, 32, 0], [0, 58, 0], 2.68, 2.05, 12);
            for (let j = 0; j < 4; j++) disc(p2, j === 3 ? copper : steel, 2.8, 46 + j * 3.6, 1, 12);
            hose(p, copper, 0.83, [
              [s * 5.3, 49, 31],
              [s * 8.88, 57, 28],
              [s * 8.88, 59, 20],
              [s * 7, 55, 18],
            ]);
          }
        }
      },
      PI / 4,
    );
    disc(root, graphite, 23, 56, 16, N);
    disc(drive(root, 'pulse'), ember, 23.31, 53, 8, N);
    radial(root, 12, (p) => {
      casting(p, iron, [
        [43, 11.4, 6, 23],
        [48, 12.3, 6, 23],
        [51, 9.6, 4, 23],
        [57, 8.7, 4, 23],
        [61, 10.5, 5, 23],
      ]);
      block(p, steel, 0, 52, 25.6, 4.6, 14, 2.1);
      if (detail) {
        block(p, black, 0, 52, 26.77, 2.3, 10, 0.6);
        block(p, copper, 0, 52, 27.1, 1.23, 8.9, 0.3);
        for (const s of sides) pipe(p, steel, [s * 4.65, 47, 24], [s * 4.65, 58, 24], 0.61, 0.61, 8);
      }
    });
    disc(root, graphite, 25, 60, 4, N);
    disc(root, steel, 25.8, 61.7, 1, N);
    disc(root, black, 24.4, 64, 4, N);
    const drum = drive(root, 'reverse');
    radial(drum, 12, (p, i) => {
      skin(
        p,
        i % 3 === 0 ? paint : armor,
        [
          [25.1, 62.4],
          [26.3, 63.7],
          [26.3, 67.9],
          [24.2, 69.7],
          [20.5, 69.7],
          [20.5, 62.4],
        ],
        3,
        -0.244,
        0.244,
      );
      panel(p, cavity, 0, 65.62, 26.25, 9.5, 2.59, 0.69);
      block(p, i % 3 === 0 ? lamp : ember, 0, 65.74, 26.7, 7.3, 1, 0.31);
      if (detail) {
        for (const s of sides) block(p, steel, s * 2.76, 65.8, 27, 0.42, 2.35, 0.44);
        for (let j = 0; j < 3; j++) block(p, graphite, (j - 1) * 2.14, 69.77, 22.6, 1.3, 0.22, 2.82);
      }
    });
    skin(
      root,
      graphite,
      [
        [20.6, 63],
        [20.6, 70.3],
        [19.5, 71.4],
        [17, 71.4],
        [16, 69],
        [16, 63],
      ],
      N,
    );
    collar(root, copper, 17.55, 1.08, 71.1, 1.03, N);
    disc(root, black, 16.35, 66.4, 1.4, N);
    disc(drive(root, 'pulse'), ember, 15.89, 67.3, 0.65, N);
    const blades = drive(root, 'spin');
    radial(blades, detail ? 18 : 12, (p) => {
      block(p, iron, 0, 68.66, 11.6, 2.99, 0.97, 7.3).rotation.set(0.16, 0.45, 0.65);
    });
    skin(
      root,
      iron,
      [
        [9.55, 67],
        [9.55, 71],
        [8.4, 73],
        [7, 73],
        [6.32, 72],
        [6.32, 67],
      ],
      N,
    );
    disc(drive(root, 'pulse'), core, 6.7, 70.9, 1, N);
    collar(root, ember, 7.34, 0.82, 73, 0.61, N);
    studs(root, 0, 71.45, 0, 18.9, 24, 0.42);
    if (detail) {
      radial(root, 12, (q) => {
        block(q, steel, 0, 72.78, 8.28, 1.35, 0.77, 1.2);
        pipe(q, iron, [0, 68, 18.48], [0, 71.88, 18.48], 0.68, 0.58, 8);
        pipe(q, copper, [0, 71.7, 18.48], [0, 72.2, 18.48], 0.47, 0.47, 8);
      });
      radial(
        root,
        8,
        (q) => {
          const guide = node(q, [0, 17.11, 41.4], [0, 0.14, 0]);
          disc(guide, graphite, 2.23, -1.97, 16.77, 12);
          disc(guide, copper, 1.87, 5.04, 1.56, 12);
          for (let j = 0; j < 4; j++)
            pipe(guide, steel, [0, j * 1.38, 0], [0, j * 1.38 + 0.62, 0], 2.62, 2.67, 12);
        },
        PI / 8,
      );
    }
    node(root, [0, 73, 0], O, 'Core');
  }
  function outpost() {
    plinth(root, 88, 84);
    casting(root, graphite, [
      [4, 72, 73],
      [18, 70, 69],
      [24, 61, 62],
      [27, 49, 49],
    ]);
    const dock = node(root, [0, 0, 0]);
    dock.scale.x = 1.34;
    gate(dock);
    // Loading sponsons, each carrying a pair of armored gas reservoirs.
    for (const s of sides) {
      const p = node(root, [s * 34, 0, 0]);
      casting(p, black, [
        [-3, 31, 80, 1],
        [6, 31, 80, 1],
        [13, 29, 75, 1],
        [17, 24, 64, 1],
      ]);
      casting(p, iron, [
        [3, 30, 79, 1],
        [7, 30, 79, 1],
        [10, 30, 77, 1],
      ]);
      for (const end of sides) {
        const q = node(p, O, [0, end < 0 ? PI : 0, 0]);
        casting(q, armor, [
          [8, 29, 33, 26],
          [14, 29, 33, 26],
          [23, 25, 28, 24],
          [25, 23, 26, 23],
        ]);
        panel(q, graphite, 0, 14, 41, 22, 12, 3.3);
        grille(q, 0, 15, 42.45, 18, 7.6, 15, true);
        warning(q, 0, 8.97, 42.8, 15, 1.8, 9);
        for (const k of sides) {
          ram(q, [k * 12.04, 7, 40], [k * 10.2, 23, 34], 1.43);
          if (detail) {
            block(q, lamp, k * 10.24, 15, 42.66, 0.76, 4.9, 0.58);
            for (let j = 0; j < 3; j++) block(q, black, k * 12.4, 22.1, 18 + 5 * j, 1.2, 2.7, 2.3);
          }
        }
        fan(q, [0, 25, 27], 7.33);
      }
      const track = node(p, [s * 15.5, 0, 0], [0, (s * PI) / 2, 0]);
      track.scale.z = 0.25;
      for (let j = -2; j <= 2; j++) {
        const sideFrame = node(track, [j * 12.69, 0, 0]);
        panel(sideFrame, j === 0 ? paint : iron, 0, 5.82, -0.09, 11.81, 9.96, 0.98);
        if (detail) {
          hatch(sideFrame, 0, 5.62, 0.29, 3.41);
          for (const e of sides) {
            block(sideFrame, steel, e * 4, 6.21, 0.57, 0.76, 6.4, 0.43);
            for (const y of [2.7, 9.1])
              pipe(sideFrame, nickel, [e * 4, y, 0.48], [e * 4, y, 1.01], 0.38, 0.38, 6);
          }
        }
      }
      for (const end of sides) {
        const housingFace = node(p, O, [0, end < 0 ? PI : 0, 0]);
        for (const u of sides) hatch(housingFace, u * 9.25, 9.62, 42, 1.73);
        if (detail) {
          for (const u of sides) {
            const housing = node(p, [u * 8, 25, end * 26]);
            for (let j = 0; j < 5; j++) block(housing, steel, 0, 0, (j - 2) * 2.72, 1.85, 1.38, 1.3);
          }
        }
      }
      // Transverse process drums are cinched into saddles below the hull rails.
      pipe(p, graphite, [0, 20, -24], [0, 20, 24], 13.46, 13.46, N);
      for (const z of [-17, -8, 8, 17])
        pipe(p, z === 8 ? copper : steel, [0, 20, z - 1], [0, 20, z + 1], 13.87, 13.87, N);
      casting(p, paint, [
        [22, 29, 26],
        [29, 28, 25],
        [36, 20, 25],
        [37.5, 16, 21],
      ]);
      const cover = node(p, [s * 12.93, 30.6, 0], [-0.001, (s * PI) / 2, 0]);
      const crest = node(cover, [0, 0.6, -0.28], [-0.504, 0, 0]);
      mark(crest, 0, 0, 0.29, 1.17);
      for (const u of sides) block(crest, lamp, u * 8, 0, 0.21, 1.17, 7.8, 0.47);
      slab(p, graphite, 0, 37.7, 0, 13, 1.5, 19);
      for (let i = 0; i < 7; i++)
        block(p, i === 2 || i === 3 ? lamp : steel, 0, 38.46, (i - 3) * 2.47, 10, 0.9, 1.21).rotation.x =
          0.38;
      if (detail) {
        for (const j of sides) {
          hose(p, black, 1.24, [
            [s * 8, 11, j * 22],
            [s * 13.1, 18, j * 20],
            [s * 14.1, 24, j * 18],
            [s * 11, 28, j * 14],
            [s * 9.5, 30, j * 8],
          ]);
          hose(p, copper, 0.63, [
            [s * 10, 10, j * 26],
            [s * 14, 18, j * 24],
            [s * 14, 24, j * 21],
            [s * 11.4, 28, j * 19],
            [s * 10, 30, j * 8],
          ]);
        }
        const grill = node(p, [s * 14.1, 12, 0], [0, (s * PI) / 2, 0]);
        grille(grill, 0, 0, 0, 28, 5.2, 15);
      }
    }
    casting(root, iron, [
      [18, 43, 56, -7],
      [33, 42, 52, -7],
      [36, 37, 45, -8],
    ]);
    casting(root, graphite, [
      [23, 37, 21, 21],
      [30, 40, 22, 20],
      [36, 34, 19, 18],
      [39, 29, 15, 15],
    ]);
    panel(root, steel, 0, 31.6, 30.4, 36, 8, 4.4);
    panel(root, black, 0, 31.64, 32.65, 32, 5.28, 1.4);
    panel(root, lamp, 0, 31.51, 33.44, 28, 2, 0.25, 0.09);
    for (const s of sides) {
      for (let j = 0; j < 3; j++)
        block(root, iron, s * (5.1 + 3.3 * j), 31.7, 33.86, 1.18, 5.84, 1.12).rotation.z = s * 0.26;
      casting(root, paint, [
        [27, 9.3, 20, 21, s * 17],
        [35, 8.2, 18, 20, s * 16],
        [39, 5.2, 13, 18, s * 15],
      ]);
      hose(root, black, 1.21, [
        [s * 9, 25, 31],
        [s * 14, 35, 30],
        [s * 14, 40, 20],
        [s * 14, 37, 8],
      ]);
      if (detail) {
        hose(root, copper, 0.78, [
          [s * 14, 28, 28],
          [s * 17, 34, 25],
          [s * 17.2, 38, 22],
          [s * 16, 37, 11],
        ]);
        for (let j = 0; j < 3; j++) block(root, steel, 6 * s, 39.4, 13 + 3 * j, 9, 1.12, 1.83);
      }
    }
    const fanDeck = node(root, [0, 0, -4.2]);
    disc(fanDeck, black, 19.4, 34.96, 5.73, N);
    disc(fanDeck, armor, 19.81, 37.49, 3.64, N, 18.52);
    fan(fanDeck, [0, 39.38, 0], 15.74);
    radial(fanDeck, 8, (p, i) => {
      skin(
        p,
        i % 2 === 0 ? paint : iron,
        [
          [19.29, 38.4],
          [19.29, 40.51],
          [18.61, 41.54],
          [16.24, 41.54],
          [16.24, 38.4],
        ],
        3,
        -0.34,
        0.34,
      );
      if (detail) {
        for (let j = 0; j < 4; j++) block(p, graphite, (j - 1.5) * 1.53, 41.59, 17.4, 0.82, 0.28, 1.79);
      }
    });
    node(fanDeck, [0, 40.78, 0], O, 'Core');
    casting(root, graphite, [
      [7, 46, 24, -37],
      [14, 46, 24, -37],
      [28, 41, 21, -35],
      [31, 36, 16, -34],
    ]);
    const aft = node(root, O, [0, PI, 0]);
    grille(aft, 0, 18.1, 47.36, 31.7, 9.51, 19, true);
    for (const s of sides) {
      exhaust(root, [s * 12.7, 28, -33.66], 24, 6.13, s < 0 ? 0 : 1);
      aerial(root, s * 19.22, 25, -35.56, s < 0 ? 24 : 18);
      if (detail) {
        for (let j = 0; j < 3; j++) {
          const port = node(root, [s * (3.9 + j * 5.61), 22.53, -44], [0, PI, 0]);
          hatch(port, 0, 0, 0, 2.43);
        }
        ram(root, [s * 20, 15, -41], [s * 18.4, 27, -27], 1.34);
        hose(root, black, 1.44, [
          [s * 23, 20, -35],
          [s * 25, 28, -32],
          [s * 22, 32, -21],
          [s * 15, 33, -18],
        ]);
      }
      for (let i = 0; i < 2; i++)
        hose(root, i === 1 ? black : copper, 1.17, [
          [s * (6 + i * 3), 31, -38],
          [s * (4 + i * 3), 37, -32],
          [s * (4 + i * 2), 37, -25],
          [s * (6 + i * 2), 35, -18],
        ]);
      if (detail) for (let j = 0; j < 4; j++) block(aft, steel, s * (5 + 3.73 * j), 9.3, 49, 2, 3.3, 1.3);
    }
  }

  function spire() {
    plinth(root, 70, 70);
    disc(root, black, 29, 15, 21, 12, 24);
    disc(root, iron, 24, 27, 19, 12, 18);
    radial(root, 4, (p) => {
      casting(p, graphite, [
        [-3, 29, 28, 34],
        [5, 29, 28, 34],
        [9, 26, 29, 35],
        [17, 25, 20, 32],
        [37, 17, 13, 19],
        [41, 13, 10, 17],
      ]);
      casting(p, iron, [
        [1, 31, 17, 39],
        [6, 31, 17, 39],
        [9, 29, 20, 39],
      ]);
      warning(p, 0, 7.71, 49.49, 19.3, 1.7, 10);
      block(p, iron, 0, 7.6, 48.62, 20.1, 2, 1.6);
      const foot = node(p, [0, 0, 0]);
      foot.scale.set(1, 0.72, 0.935);
      foothold(foot, 22, 51.16);
      casting(p, armor, [
        [8, 22, 16, 38],
        [13, 24, 15, 37],
        [24, 20, 12, 30],
        [39, 14, 10, 18],
      ]);
      for (const s of sides) {
        ram(p, [s * 11.72, 8.26, 40], [s * 8, 34, 15], 2.18);
        hose(p, copper, 0.88, [
          [s * 13, 7, 37],
          [s * 12.4, 14, 31],
          [s * 12.4, 19, 23],
          [s * 11.2, 27, 12],
        ]);
        if (detail) {
          pipe(p, nickel, [s * 12, 8, 43.8], [s * 12, 9.78, 43.8], 1.28, 1.28, 8);
          hose(p, black, 1.33, [
            [s * 13.2, 7, 28],
            [s * 13.4, 14, 25],
            [s * 12.3, 22, 17],
            [s * 8, 26, 14],
          ]);
        }
      }
      const face = node(p, [0, 21, 38], [-0.631, 0, 0]);
      panel(face, iron, 0, 0, 0, 17.7, 19, 2.8);
      grille(face, 0, -4, 1.37, 14, 6, 9, true);
      panel(face, paint, 0, 3.52, 1.3, 14, 7.73, 1.18);
      mark(face, 0, 3.4, 2.03, 0.93);
      for (const s of sides) block(face, lamp, s * 5.61, 3.47, 1.93, 0.72, 4.74, 0.74);
    });
    radial(
      root,
      4,
      (p) => {
        casting(p, iron, [
          [5, 20, 11, 30],
          [15, 17, 10, 26],
          [25, 12, 7, 22],
        ]);
        const port = node(p, [0, 16, 30.5], [-0.384, 0, 0]);
        grille(port, 0, 0, 0, 11.91, 9.63, 8, true);
        for (const s of sides) {
          ram(p, [s * 7.7, 10, 29], [s * 4, 40, 16], 1.71);
          if (detail) {
            hose(p, black, 1.18, [
              [s * 10, 7, 32],
              [s * 9.7, 19, 27],
              [s * 10.1, 22, 22],
              [s * 9, 34, 17],
            ]);
            hose(p, copper, 0.72, [
              [s * 9, 7, 35],
              [s * 8, 18, 30],
              [s * 7.4, 25, 26],
              [s * 5.6, 32, 19],
            ]);
          }
        }
        if (detail) {
          hatch(port, 0, -8.47, -0.84, 3.05);
          for (let j = 0; j < 4; j++) block(p, steel, 0, 24 + j * 1.94, 25.2 - j * 0.79, 8.3, 1, 2.52);
        }
      },
      PI / 4,
    );
    disc(root, black, 17.2, 41, 18, N);
    for (const y of [36.9, 39.1, 41.3]) disc(root, y === 39.1 ? copper : steel, 19.3, y, 1.01, N);
    disc(root, lamp, 18.9, 44.67, 1.91, N);
    disc(root, armor, 19.5, 47.58, 4.6, N, 22.3);
    disc(root, graphite, 22.37, 51.12, 3.2, N);
    radial(root, 12, (p, i) => {
      panel(p, iron, 0, 50.69, 22.32, 9, 4.1, 1.19);
      if (i % 3 === 0) block(p, paint, 0, 50.67, 23.01, 6.43, 2.61, 0.56);
      else if (detail) grille(p, 0, 50.7, 22.9, 7, 2.82, 6);
      if (detail)
        for (const s of sides)
          pipe(p, nickel, [s * 3.72, 50.2, 22.52], [s * 3.72, 50.2, 23.33], 0.35, 0.35, 6);
    });
    node(root, [0, 52, 0], O, 'YawAnchor');
    const turret = node(root, [0, 52, 0], O, 'Pivot_Cradle');
    disc(turret, black, 22.6, 2.2, 4.69, N);
    disc(turret, steel, 23.3, 3.48, 0.9, N);
    casting(turret, iron, [
      [3.8, 38, 35, -1],
      [7, 48, 37, -1],
      [12, 49, 37, -1],
      [16, 43, 34, -1],
    ]);
    grille(turret, 0, 10.8, 17.5, 18.3, 5.31, 13, true);
    for (const s of sides) {
      const p = node(turret, [s * 18.7, 0, -3]);
      casting(p, graphite, [
        [8, 16, 30],
        [14, 18, 35],
        [31, 18, 33],
        [39, 12, 25],
      ]);
      casting(p, armor, [
        [12, 14, 35],
        [18, 18, 39],
        [34, 17, 37],
        [41, 13, 28],
        [43, 9, 22],
      ]);
      casting(p, paint, [
        [17, 13, 8, 16],
        [22, 14, 9, 16],
        [33, 13, 8, 16],
        [39, 10, 9, 12],
      ]);
      grille(p, 0, 22.2, 20, 9.5, 5.9, 9);
      panel(p, black, 0, 31.2, 20, 10.23, 5.87, 1.1);
      block(p, lamp, 0, 31, 20.83, 8, 2, 0.62);
      const trunnion = node(p, [s * 7.2, 28, 0], [0, 0, (-s * PI) / 2]);
      disc(trunnion, iron, 12.6, 0, 4, N);
      disc(trunnion, black, 10.4, 2, 2.2, N);
      disc(trunnion, steel, 8.14, 3.6, 1.76, N, 7.49);
      disc(trunnion, graphite, 5.9, 4.9, 1.3, 12);
      disc(trunnion, copper, 3.2, 5.8, 1.29, 8);
      studs(trunnion, 0, 4.6, 0, 6.7, 10, 0.53);
      if (detail) {
        collar(trunnion, paint, 11.7, 1.46, 2.42, 1.21, N);
        studs(trunnion, 0, 3.1, 0, 10.96, 14, 0.46);
        hose(p, black, 1.43, [
          [s * 3, 17, -13],
          [s * 3, 14, -21],
          [s * 1, 8, -20],
          [-s * 8, 8, -14],
        ]);
        hose(p, copper, 0.91, [
          [s * 6, 24, -13],
          [s * 5, 15, -23],
          [s * 2, 9, -23],
          [-s * 7, 8, -16],
        ]);
        for (let i = 0; i < 5; i++) block(p, iron, 0, 43.3, (i - 2) * 3.4, 7.2, 1.07, 2.32);
        warning(p, 0, 27, 20.47, 10, 1.52, 7);
      }
      if (detail) {
        radial(trunnion, 8, (t) => {
          block(t, iron, 0, 5.5, 4.42, 1.36, 0.7, 2.02);
          block(t, nickel, 0, 6.02, 4.42, 0.43, 0.42, 1.39);
        });
        collar(trunnion, black, 3.52, 0.74, 6.85, 1.22, 14);
        disc(trunnion, steel, 1.73, 6.69, 1.17, 8);
        for (const q of sides) {
          pipe(p, nickel, [q * 5.9, 26, 20], [q * 5.9, 26, 20.8], 0.56, 0.56, 8);
          hose(p, graphite, 0.72, [
            [q * 4, 29, 20],
            [q * 5.72, 31, 20.1],
            [q * 5.26, 37.6, 17],
            [q * 4.3, 41.4, 11],
          ]);
        }
      }
      const rear = node(p, O, [0, PI, 0]);
      grille(rear, 0, 26, 18.8, 12.5, 11.31, 9, true);
    }
    node(turret, [0, 28, -3], O, 'ElevationAnchor');
    const gun = node(turret, [0, 28, -3], O, 'Muzzle_PileDriver');
    node(gun, [0, 0, 53], O, 'FocusAnchor');
    // The recuperator, barrel sleeve and vented brake pivot as one casting.
    const bore = node(gun, O, [PI / 2, 0, 0]);
    disc(bore, graphite, 11.53, 4, 47, N);
    disc(bore, steel, 12.56, 18, 5, N, 11.78);
    disc(bore, black, 10.31, 31.5, 19, N);
    for (const z of [23, 26, 29, 32, 35]) disc(bore, z === 26 ? copper : iron, 10.96, z, 1.11, N);
    disc(bore, graphite, 10.22, 36.3, 4, N, 11.84);
    disc(bore, armor, 11.94, 43, 11, N, 11.77);
    disc(bore, iron, 11.78, 49.6, 2.6, N, 10.35);
    disc(bore, black, 9.01, 50.98, 1.12, N);
    collar(bore, steel, 8.11, 1.03, 51.84, 1.22, N);
    collar(bore, ember, 6.1, 0.83, 51.77, 0.68, N);
    disc(bore, cavity, 4.91, 51.93, 0.52, N);
    studs(bore, 0, 51.07, 0, 9.55, 14, 0.48);
    radial(bore, 8, (p) => {
      block(p, cavity, 0, 42.9, 11.92, 5.53, 7.26, 0.65);
      for (let j = 0; j < 3; j++) block(p, iron, 0, 40.5 + j * 2.41, 12.44, 5.82, 1.01, 0.56);
      if (detail) block(p, ember, 0, 41.67, 12.25, 4.67, 0.81, 0.19);
    });
    panel(gun, graphite, 0, 0, -14, 27, 28, 35, 0.28);
    panel(gun, armor, 0, 3, -16, 25, 25, 31, 0.23);
    panel(gun, paint, 0, 9, -15, 22, 14, 30, 0.28);
    slab(gun, graphite, 0, 15.84, -11, 17, 2.5, 24);
    for (let i = 0; i < 7; i++) block(gun, steel, 0, 17.4, -20 + 3 * i, 13, 0.9, 1.8).rotation.x = 0.32;
    for (const s of sides) {
      ram(gun, [s * 7.6, 8, 0], [s * 7.6, 8, 34], 1.81);
      ram(gun, [s * 7, -8.2, 0], [s * 7, -8.2, 34], 1.71);
      if (detail) {
        hose(gun, copper, 0.92, [
          [s * 8, 7, -28],
          [s * 7.4, 3, -35],
          [s * 8.8, -8, -36],
          [s * 8, -10, -27],
        ]);
        for (let j = 0; j < 5; j++) block(gun, steel, s * 8, 10.8, 3.31 + j * 2.95, 2.37, 1.89, 1.83);
      }
    }
    radial(bore, 4, (p) => {
      panel(p, paint, 0, 18.1, 12.44, 8.76, 4.21, 1.25);
      block(p, lamp, 0, 18.4, 13.14, 5.7, 0.88, 0.41);
      if (detail) {
        for (const s of sides) {
          pipe(p, steel, [s * 3.52, 16.71, 12.87], [s * 3.52, 16.71, 13.56], 0.43, 0.43, 6);
          pipe(p, copper, [s * 1.72, 21, 10.69], [s * 1.72, 37, 10.69], 0.67, 0.67, 10);
          for (let j = 0; j < 3; j++) block(p, graphite, s * 1.71, 24 + j * 5.1, 10.91, 2.08, 0.87, 1.67);
        }
      }
    });
    const scope = node(gun, [0, 12.1, 4]);
    panel(scope, iron, 0, 0, 0, 12.3, 9.4, 17, 0.28);
    panel(scope, black, 0, 0, 8.61, 10.2, 6.1, 1.2);
    panel(scope, lamp, 0, 0.3, 9.53, 7.1, 2.46, 0.73);
    const rear = node(gun, O, [0, PI, 0]);
    grille(rear, 0, 0, 31.65, 18, 13, 12, true);
  }

  // The pier is a single sunk casting. Its continuous shoulder carries the
  // transfer gear between radial bays, even on the downhill side of the pad.
  function wellhead(mineral) {
    disc(root, graphite, 49.8, -4.8, 20.4, 32, 48.8);
    disc(root, iron, 50, 2.3, 2.6, 32, 49.87);
    disc(root, black, 43.7, 5.8, 2.5, N);
    disc(root, iron, 41.9, 7.7, 2.4, N, 40);
    radial(
      root,
      12,
      (p, i) => {
        const heavy = i % (mineral ? 4 : 3) === 0;
        skin(
          p,
          heavy ? armor : iron,
          [
            [49.41, 3.1],
            [49.41, 6.9],
            [48.1, 8.2],
            [39.3, 8.2],
            [39.3, 4.6],
          ],
          detail ? 4 : 2,
          -0.249,
          0.249,
        );
        if (i % 2) warning(p, 0, 5.54, 49.46, 9.9, 1.92, 6);
        else panel(p, graphite, 0, 5.57, 49.19, 9, 2.43, 0.94);
        if (detail) {
          for (const s of sides) {
            const at = node(p, [s * 8.15, 8.21, 45.3]);
            disc(at, black, 0.91, 0, 0.19, 8);
            disc(at, nickel, 0.59, 0.23, 0.41, 6);
            block(p, steel, s * 5.68, 8.4, 46.32, 1.13, 0.59, 3.91).rotation.y = s * 0.11;
          }
          if (!heavy) {
            block(p, graphite, 0, 8.18, 46.62, 8.77, 0.44, 3.3);
            for (let j = -2; j <= 2; j++)
              block(p, steel, j * 1.62, 8.6, 46.62, 0.91, 0.52, 2.83).rotation.y = 0.21;
          }
        }
      },
      PI / 12,
    );
  }

  // Split the mineral along a few uneven cleavage planes. Each facet carries
  // its own depth tint, so the prismatic silhouette survives the distant LOD.
  function vein(reservoir) {
    const facetsOf = [
      metal('azurite', 0x0596cc, 0.23, 0.22, 0x003589, 0.53),
      metal('ore', 0x27d5ff, 0.19, 0.21, 0x0070d9, 0.43),
      metal('cleavage', 0x41ffff, 0.23, 0.17, 0x00bccd, 0.48),
      metal('ice', 0xacffff, 0.3, 0.19, 0x44dfff, 0.78),
    ];
    const chips = facetsOf.map(() => []);
    function shard(x, z, height, r, dx, dz, turn, seed) {
      const outline = [];
      for (let j = 0; j < 6; j++) {
        const a = turn + (j * TAU) / 6;
        const q = r * (1 + 0.12 * Math.cos(11 * j + seed));
        const wx = q * Math.sin(a),
          wz = q * Math.cos(a);
        const point = (y, w) => [x + wx * w + dx * y, y * (height - 9) + 9, z + wz * w + dz * y];
        outline.push([point(0, 0.69), point(0.27, 1), point(0.79 + 0.071 * Math.cos(a + seed), 0.86)]);
      }
      const tip = [x + dx + r * 0.28 * Math.cos(turn), height, z + dz - r * 0.29 * Math.sin(turn)];
      for (let j = 0; j < 6; j++) {
        const a = outline[j],
          b = outline[(j + 1) % 6],
          shade = (j + seed) % 3;
        quad(chips[(j + seed) % 2], a[0], b[0], b[1], a[1]);
        if (!detail || r < 3) {
          quad(chips[shade], a[1], b[1], b[2], a[2]);
          chips[1 + ((shade + 1) % 3)].push(...a[2], ...b[2], ...tip);
          continue;
        }
        // The split follows the true ridgeline. A raised central fracture
        // produces a glint as the camera crosses the two cut planes.
        const lip = mid(a[2], b[2], 0.035);
        const foot = mid(a[1], b[1], 0.018);
        const left = mid(foot, lip, 0.49 + 0.24 * Math.sin(j * 2.51 + seed));
        const right = mid(b[1], b[2], 0.46 + 0.22 * Math.cos(j * 5.3 - seed));
        const ridge = mid(left, right, 0.37 + 0.21 * Math.cos(j + seed));
        ridge[0] += 0.046 * r * Math.sin(turn + ((j + 0.5) * TAU) / 6);
        ridge[2] += 0.046 * r * Math.cos(turn + ((j + 0.5) * TAU) / 6);
        quad(chips[2], a[1], foot, lip, a[2]);
        chips[shade].push(...foot, ...b[1], ...ridge, ...right, ...b[2], ...ridge, ...lip, ...left, ...ridge);
        chips[(shade + 1) % 3].push(...b[1], ...right, ...ridge, ...left, ...foot, ...ridge);
        chips[1 + (seed % 2)].push(...b[2], ...lip, ...ridge);
        chips[3].push(...a[2], ...lip, ...tip);
        chips[1 + ((shade + 1) % 3)].push(...lip, ...b[2], ...tip);
      }
    }
    shard(-1, -2, 66.1, 8.53, -3.6, -1.1, 0.31, 2);
    shard(5, 1, 53, 6.77, 7.71, 2.1, 0.71, 3);
    shard(-7, 5, 49.5, 6.41, -7.56, 3.61, 0.12, 1);
    shard(-5, -8, 42, 5.55, -6.85, -6.67, 0.44, 4);
    shard(1, 7, 41, 5.25, 1.32, 8.84, 0.17, 3);
    shard(7, -6, 47.1, 5.77, 6.8, -7.2, 0.93, 5);
    for (let j = 0; j < (detail ? 11 : 5); j++) {
      const a = 2.4 * j;
      shard(
        Math.sin(a) * 11,
        Math.cos(a) * 11,
        23 + 8 * (0.5 + 0.5 * Math.cos(j * 11)),
        2.8,
        Math.sin(a) * 6,
        Math.cos(a) * 6,
        a,
        j,
      );
    }
    chips.forEach((points, i) => {
      const ore = facets(reservoir, points, facetsOf[i]);
      const shade = [];
      for (let j = 0; j < points.length; j += 3) {
        const x = points[j],
          y = points[j + 1],
          z = points[j + 2];
        const q = T.MathUtils.smoothstep(y, 14, 58);
        const depth = 0.23 + 0.64 * q + 0.13 * Math.cos(0.15 * y + 0.22 * x + 0.33 * z);
        shade.push(0.12 + 0.88 * q, depth, Math.min(1, depth + 0.26));
      }
      ore.geometry.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
      ore.material.vertexColors = true;
    });
  }

  // A forged knuckle is bored through both side plates. The paired pistons
  // and braided feed attach to the same hinge centres as the breaker jaw.
  function knuckle(g, x, y, z, r, reach) {
    pipe(g, black, [x - reach, y, z], [x + reach, y, z], r, r, detail ? 20 : 8);
    for (const s of sides) {
      const p = node(g, [x + s * reach, y, z], [0, 0, (-s * PI) / 2]);
      disc(p, steel, r * 0.92, 0.38, 1.34, detail ? 18 : 8, r * 0.82);
      disc(p, graphite, r * 0.67, 1.05, 0.82, detail ? 16 : 8);
      disc(p, copper, r * 0.41, 1.51, 0.63, 8);
      if (detail) {
        disc(p, black, r * 0.27, 1.89, 0.45, 8);
        disc(p, nickel, r * 0.18, 2.21, 0.33, 6);
        studs(p, 0, 1.13, 0, r * 0.737, 8, r * 0.073);
      }
    }
  }
  function breaker(p) {
    casting(p, graphite, [
      [6, 26, 21, 33],
      [13, 26, 21, 33],
      [19, 21, 19, 33],
      [23, 16, 13, 34],
    ]);
    casting(p, armor, [
      [8, 24, 10, 39],
      [13, 24, 10, 39],
      [17, 19, 9, 38],
      [19, 16, 6, 37],
    ]);
    grille(p, 0, 12.9, 43.94, 15.9, 4.8, 12, true);
    for (const s of sides) {
      ram(p, [s * 10.67, 11, 28.9], [s * 6.92, 39, 32.72], 1.97);
      hose(p, black, 1.15, [
        [s * 9.21, 8, 32],
        [s * 13.32, 16, 31],
        [s * 11.2, 25, 27.3],
        [s * 7.5, 36, 26],
        [s * 5.6, 38, 29],
      ]);
      hose(p, copper, 0.76, [
        [s * 8.2, 9, 30],
        [s * 11.32, 17, 28],
        [s * 10.21, 25, 25],
        [s * 6.55, 29, 24.8],
      ]);
      if (detail) {
        block(p, nickel, s * 9.38, 12.71, 43.58, 1.13, 4.19, 1.12);
        pipe(p, graphite, [s * 7.44, 22, 39.5], [s * 6.7, 34.65, 35.1], 1.24, 1.24, 10);
      }
    }
    knuckle(p, 0, 19, 33.2, 5.14, 9.92);
    casting(p, iron, [
      [16, 14, 13, 34],
      [21, 16, 14, 34],
      [35, 13, 12, 31],
      [42, 11, 9, 31],
    ]);
    casting(p, paint, [
      [19, 12, 7, 39],
      [24, 14, 7, 38],
      [31, 12, 6, 36],
      [35, 9, 4, 35],
    ]);
    const plate = node(p, [0, 26.8, 40.65], [-0.31, 0, 0]);
    mark(plate, 0, 0.29, 0.21, 0.86);
    for (const s of sides) block(plate, lamp, s * 4.8, 0.1, 0.33, 0.71, 5.91, 0.43);
    knuckle(p, 0, 39, 30.6, 5.7, 7.17);
    // Hardened jaws hang over the crusher. Their deep inset and replaceable
    // teeth leave the central well readable after the last shard is gone.
    casting(p, graphite, [
      [31, 11, 3, 20.5],
      [37, 12, 10, 24],
      [41, 13, 17, 26],
      [46, 11, 13, 27],
    ]);
    casting(p, steel, [
      [39, 13.2, 14, 26],
      [43, 14.2, 17, 26.2],
      [47, 12, 14, 26.2],
      [48.25, 9.6, 10.8, 26],
    ]);
    const face = node(p, [0, 45.9, 33.75], [-0.35, 0, 0]);
    warning(face, 0, -0.7, 0.51, 10.12, 2.79, 6);
    for (const s of sides) {
      casting(p, iron, [
        [31, 3.3, 4, 19.9, s * 3.36],
        [39, 4.51, 7, 20.5, s * 3.52],
        [44, 4.51, 6, 20.52, s * 3.52],
      ]);
      if (detail) {
        ram(p, [s * 4.66, 29.74, 28.55], [s * 4.7, 34.65, 22.63], 1.22);
        hose(p, black, 0.79, [
          [s * 5, 29, 34],
          [s * 5.86, 36.24, 38.44],
          [s * 5.26, 43, 36.17],
          [s * 4.81, 46, 31.44],
        ]);
        for (let j = 0; j < 3; j++)
          pipe(p, nickel, [s * 4.3, 47, 23 + 3.1 * j], [s * 4.3, 48.54, 23 + 3.1 * j], 0.41, 0.41, 6);
      }
    }
    slab(p, black, 0, 48.3, 26, 6.67, 0.61, 9.17);
    for (let j = 0; j < 5; j++) block(p, iron, 0, 48.91, 22.8 + j * 1.62, 6, 0.63, 1).rotation.x = 0.37;
  }
  function excavator() {
    root.name = 'Cairn • Rift Breaker';
    wellhead(true);
    disc(root, black, 24.9, 11.07, 7.3, N);
    collar(root, armor, 24.74, 4.81, 14.3, 5.33, N);
    // The capture throat stays open after the ore is lifted out. Its
    // eccentric cutter turns inside the counter-rotating toothed collar.
    disc(root, cavity, 20, 14.18, 1.36, N);
    skin(
      root,
      graphite,
      [
        [20, 14.1],
        [20, 16.21],
        [17.52, 16.45],
        [14.87, 15.33],
        [14.87, 14.1],
      ],
      N,
    );
    const cutter = drive(root, 'spin');
    radial(cutter, detail ? 12 : 8, (p) => {
      block(p, iron, 0, 15.33, 9.28, 2.28, 1.06, 10.71).rotation.set(0.07, 0.26, 0.34);
      if (detail) block(p, steel, 0.81, 15.79, 12.71, 1.53, 1.14, 3.71).rotation.y = 0.26;
    });
    disc(cutter, graphite, 5.92, 15.41, 1.41, 12, 4.83);
    disc(cutter, iron, 4.74, 16.37, 0.88, 12, 3.89);
    disc(cutter, cavity, 2.96, 16.93, 0.43, 10);
    studs(cutter, 0, 16.81, 0, 3.51, 8, 0.36);
    const crown = drive(root, 'reverse');
    radial(crown, detail ? 18 : 12, (p, i) => {
      const edges = detail ? 0.16 : 0.24;
      skin(
        p,
        i % 3 === 0 ? copper : steel,
        [
          [23.87, 16.73],
          [23.87, 18.29],
          [21.46, 19.92],
          [19.3, 19.52],
          [19.42, 16.72],
        ],
        2,
        -edges,
        edges,
      );
      if (detail) block(p, iron, 0.14, 19.77, 21.37, 2.41, 0.92, 3.54).rotation.y = -0.39;
    });
    studs(root, 0, 16.11, 0, 16.78, 20, 0.47);
    radial(root, 3, breaker, PI);
    if (detail)
      radial(
        root,
        6,
        (p) => {
          panel(p, graphite, 0, 9.05, 34, 8.21, 1.6, 13.44);
          warning(node(p, [0, 10.01, 37.38], [-PI / 2, 0, 0]), 0, 0, 0, 6, 1.78, 4);
          for (let j = 0; j < 4; j++) block(p, iron, 0, 10.06, 29.32 + j * 1.67, 5.56, 0.67, 0.87);
          for (const s of sides) pipe(p, steel, [s * 2.61, 10, 34.97], [s * 2.61, 10.61, 34.97], 0.39, 0.39, 6);
        },
        PI / 6,
      );
    radial(root, 3, (p) => {
      casting(p, graphite, [
        [6.7, 24, 18, 33],
        [10, 24, 18, 33],
        [17, 22, 16, 33],
        [20, 19, 13, 32],
      ]);
      fan(p, [0, 20.22, 32.4], 6.82);
      panel(p, iron, 0, 13, 40.46, 21, 9.8, 4.45);
      warning(p, 0, 15.42, 42.8, 15.6, 2.25, 8);
      grille(p, 0, 11.77, 42.7, 14.91, 3.22, 11);
      for (const s of sides) {
        if (detail) {
          hatch(p, s * 8.8, 12.13, 42.7, 1.61);
          for (let j = 0; j < 4; j++) block(p, steel, s * 8.1, 20.4, 28.3 + j * 2.62, 1.61, 1.16, 1.36);
        }
        hose(p, iron, 1.21, [
          [s * 8, 14, 34],
          [s * 13.21, 13.1, 29],
          [s * 14.22, 11.68, 24],
          [s * 10, 11.41, 21],
        ]);
      }
    });
    vein(node(root, O, O, 'Reservoir'));
  }
  // A green gas column and its meniscus lower independently of the risers,
  // gauges, collars and cap. All inner surfaces remain opaque when empty.
  function refinery() {
    root.name = 'Cairn • Methane Works';
    wellhead(false);
    const reservoir = node(root, O, O, 'Reservoir');
    const bottle = metal('compressed vapor', 0x70ff91, 0.15, 0.22, 0x00ac39, 0.58);
    const mist = metal('condensate', 0x93ff63, 0.1, 0.21, 0x65ff26, 1.02);
    const vapor = metal('dense gas', 0x0c733f, 0.18, 0.21, 0x00872e, 0.81);
    disc(root, graphite, 32, 10.71, 7.68, N, 30.4);
    disc(root, black, 29.8, 15.16, 3.73, N);
    collar(root, steel, 30.34, 1.53, 14.55, 1.71, N);
    function vessel(x, z, h, r, yaw) {
      const p = node(root, [x, 0, z], [0, yaw, 0]);
      const fluid = node(reservoir, [x, 0, z], [0, yaw, 0]);
      disc(p, iron, 1.21 * r, 16.45, 6.72, N, r * 1.13);
      disc(p, black, r * 1.061, 20.15, 3.41, N);
      disc(p, steel, r * 1.137, 21.2, 1.77, N);
      disc(p, cavity, r * 0.968, 22.21, 0.62, N);
      disc(p, iron, r * 0.229, (h + 17) * 0.5, h - 18, 8);
      // A narrow bright edge stays visible from above between the girders.
      const top = h - 0.43;
      disc(fluid, vapor, r * 0.888, 19, 9.8, N);
      const column = mesh(
        fluid,
        new T.CylinderGeometry(r * 0.893, r * 0.893, top - 23, N, detail ? 12 : 5),
        bottle,
        [0, (23 + top) * 0.5, 0],
      );
      // Dark condensate at the foot, luminous density bands up the side.
      const colors = [],
        position = column.geometry.attributes.position;
      for (let j = 0; j < position.count; j++) {
        const phase = Math.atan2(position.getX(j), position.getZ(j));
        const t = position.getY(j) / (top - 23) + 0.5;
        const vapor = 0.5 + 0.5 * Math.cos(phase * 3 + 13 * t + 1.1 * Math.sin(5 * phase + t));
        const fresnel = Math.pow(Math.abs(Math.sin(phase * 2 + 0.3)), 6);
        colors.push(
          0.07 + 0.25 * vapor + 0.68 * fresnel,
          0.09 + 0.51 * t + 0.24 * vapor + 0.16 * fresnel,
          0.2 + 0.56 * t + 0.24 * fresnel,
        );
      }
      column.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      bottle.vertexColors = true;
      disc(fluid, mist, r * 0.878, top, 0.85, N, r * 0.711);
      disc(fluid, vapor, r * 0.693, top + 0.28, 0.78, N, r * 0.61);
      disc(fluid, mist, r * 0.497, top + 0.57, 0.31, N, r * 0.42);
      if (detail) {
        collar(fluid, mist, r * 0.584, 0.26, top + 0.74, 0.16, N);
        collar(p, iron, r * 0.771, 0.61, h, 0.81, N);
        disc(p, black, r * 0.34, 25.72, 6.3, 16);
        disc(p, steel, r * 0.31, 29, 1.12, 16);
        for (let j = 0; j < 3; j++) disc(p, steel, r * 0.286, 30 + j * 2, 1, 12);
      }
      for (const phase of [0.32, 0.74]) {
        const y = 23 + (top - 26) * phase;
        disc(fluid, mist, r * 0.903, y, detail ? 0.46 : 0.81, N);
      }
      const cap = h - 2.15;
      collar(p, black, r * 1.027, r * 0.193, cap - 1.68, 3.43, N);
      collar(p, armor, r * 1.111, r * 0.266, cap, 2.38, N);
      skin(
        p,
        steel,
        [
          [r * 1.051, cap + 0.85],
          [r * 0.94, h + 0.19],
          [r * 0.752, h + 0.19],
          [r * 0.704, cap + 0.85],
        ],
        N,
      );
      studs(p, 0, h + 0.25, 0, r * 0.857, 12, 0.41);
      // The unfilled cell reveals a central check valve and its seat.
      disc(p, graphite, r * 0.37, cap - 1, 1.91, detail ? 16 : 8);
      disc(p, steel, r * 0.31, cap - 0.26, 0.95, detail ? 16 : 8, r * 0.24);
      disc(p, cavity, r * 0.17, cap + 0.29, 0.26, 8);
      if (detail) {
        collar(p, steel, r * 0.88, 0.73, 22.84, 1.36, N);
        studs(p, 0, 22.63, 0, r * 0.713, 10, 0.42);
        for (let j = 0; j < 3; j++)
          disc(p, j === 1 ? copper : steel, r * 0.27, cap - 3.07 - j * 1.51, 0.68, 12);
      }
      const mid = (cap + 20) * 0.5;
      collar(p, graphite, r * 1.031, r * 0.107, mid, 1.54, N);
      if (detail) {
        collar(p, copper, r * 1.039, r * 0.084, mid + 0.58, 0.51, N);
        collar(p, iron, r * 1.008, r * 0.163, cap - 4.52, 0.83, N);
        collar(p, nickel, r * 1.007, r * 0.063, 24.11, 0.92, N);
      }
      radial(
        p,
        4,
        (q, i) => {
          const axis = r * 0.956;
          casting(q, graphite, [
            [21, 4.7, 3.71, axis],
            [25, 3.71, 2.88, axis],
            [cap - 5, 3.3, 2.63, axis],
            [cap, 4.72, 3.67, axis],
          ]);
          block(q, steel, 0, (cap + 22) * 0.5, axis + 1.46, 1.82, cap - 21.4, 1.11);
          if (detail) {
            const gauge = mid + (i === 1 ? 1 : -1) * 1.6;
            panel(q, iron, 0, gauge, axis + 2.02, 3.44, 8.64, 1.42);
            block(q, black, 0, gauge, axis + 2.79, 1.92, 7, 0.41);
            for (let j = 0; j < 5; j++)
              block(
                q,
                j === 3 ? yellow : nickel,
                0,
                gauge + (j - 2) * 1.28,
                axis + 3.06,
                j % 2 === 0 ? 1.28 : 0.76,
                0.47,
                0.25,
              );
            for (const y of [23, cap - 2.41])
              pipe(q, nickel, [0, y, axis + 1.91], [0, y, axis + 2.58], 0.56, 0.56, 6);
          }
        },
        PI / 4,
      );
      radial(p, 4, (q) => {
        if (detail) {
          for (let j = -1; j <= 1; j++) block(q, graphite, j * 1.72, cap, r * 1.096, 0.88, 1.83, 0.81);
          block(q, copper, 0, cap - 2.67, r * 1.03, 4.3, 0.51, 0.61);
        }
      });
    }
    vessel(0, -13.1, 65.5, 12.14, 0);
    vessel(-14.55, 9.2, 53, 10.65, -0.41);
    vessel(14.55, 9.2, 49.8, 10.65, 0.41);
    // Armored compressor skid on the low side. The angled corner units
    // feed a common manifold on the rear service spine.
    for (const s of sides) {
      const duct = node(root, O, [0, s * 0.78, 0]);
      casting(duct, iron, [
        [8, 12, 15, 34],
        [11.83, 11.46, 14, 34],
        [14.27, 9.42, 11.17, 33],
      ]);
      grille(duct, 0, 10.71, 40.97, 8.11, 3.66, 7);
      if (detail) {
        block(duct, black, 0, 14.59, 33.48, 6.73, 0.68, 7.82);
        for (let j = 0; j < 4; j++)
          block(duct, steel, 0, 15, 30.7 + j * 1.73, 5.63, 0.54, 1.02).rotation.x = 0.34;
        hose(duct, copper, 0.66, [
          [3.77, 11.6, 37.71],
          [6.41, 13.62, 34.82],
          [7.81, 13.64, 30.71],
          [7, 14.3, 26],
        ]);
        hose(duct, iron, 1.01, [
          [-2.76, 11.6, 37.74],
          [-6.37, 13.71, 34.82],
          [-7.56, 13.55, 30.21],
          [-7, 14.3, 26],
        ]);
      }
    }
    const bow = node(root, [0, 0, 31.67]);
    casting(bow, graphite, [
      [6.8, 36, 16.4],
      [18, 35, 16.4],
      [24, 28.1, 15.86, -0.68],
      [26, 24, 13.64, -1.53],
    ]);
    panel(bow, iron, 0, 15.44, 8.25, 30.4, 12.04, 3.87);
    panel(bow, paint, 0, 17.15, 9.92, 18, 8.33, 2.34);
    mark(bow, 0, 17.5, 11.14, 1.09);
    for (const s of sides) {
      grille(bow, s * 11.55, 15.44, 10.12, 4.92, 8.87, 4, true);
      block(bow, lamp, s * 6.71, 17.03, 11.16, 0.93, 5.64, 0.62);
      ram(bow, [s * 15.74, 10, 7.76], [s * 12.1, 23.3, 4.82], 1.26);
      if (detail) {
        panel(bow, graphite, s * 14.1, 26.69, -12.61, 8.7, 6, 2.41);
        for (const k of sides) {
          const x = s * (14.1 + k * 2.43);
          pipe(bow, steel, [x, 27, -12.11], [x, 27, -10.74], 1.79, 1.71, 10);
          pipe(bow, iron, [x, 27, -10.76], [x, 27, -9.61], 1.34, 1.24, 10);
        }
      }
      hose(bow, black, 1.21, [
        [s * 10, 22, 0],
        [s * 12.46, 28, -3.31],
        [s * 12.56, 30.44, -6.26],
        [s * 11.64, 27, -10.82],
      ]);
      if (detail) {
        hatch(bow, s * 10.8, 10.64, 10.55, 1.56);
        hose(bow, copper, 0.72, [
          [s * 14.1, 18, -0.71],
          [s * 16.1, 26, -3.86],
          [s * 16, 28, -8.4],
          [s * 16.56, 26.94, -10.8],
        ]);
      }
    }
    warning(bow, 0, 11.31, 10.32, 15.41, 2.31, 8);
    fan(bow, [0, 26.31, -1.1], 6.46);

    casting(root, graphite, [
      [7, 36, 17, -31],
      [17, 34.1, 16.58, -31],
      [26, 28, 11.54, -30],
      [29, 25, 10.13, -30],
    ]);
    const aft = node(root, O, [0, PI, 0]);
    grille(aft, 0, 16.17, 39.52, 24, 11, 15, true);
    warning(aft, 0, 9.12, 39.7, 19.8, 2.16, 11);
    for (const s of sides) {
      // A continuous rising line remains visible in the tactical version.
      const route = [
        [s * 34.4, 19, -6.1],
        [s * 33.32, 29, -8.51],
        [s * 27.74, 35, -12.51],
        [s * 18.9, 35.41, -13.34],
        [s * 11.56, 34.31, -13.16],
      ];
      pipe(root, iron, [s * 10.53, 34.4, -13], [s * 15.4, 34.4, -13], 3.91, 3.41, detail ? 16 : 8);
      pipe(root, steel, [s * 15.23, 34.4, -13], [s * 16.48, 34.4, -13], 2.84, 2.71, detail ? 12 : 6);
      if (detail) hose(root, copper, 1.71, route);
      else for (let i = 1; i < route.length; i++) pipe(root, copper, route[i - 1], route[i], 1.71, 1.71, 6);
      const p = node(root, [s * 34, 0, -1.7], [0, (s * PI) / 2, 0]);
      casting(p, iron, [
        [6, 34, 17],
        [11, 34, 17],
        [22, 29, 15, -0.71],
        [26, 24, 14, -1.7],
        [28, 20, 10, -2.66],
      ]);
      casting(p, armor, [
        [12, 24, 9, 4],
        [18, 26, 8, 4],
        [24, 21, 7, 2],
        [28, 15, 6, 0.6],
      ]);
      panel(p, paint, 0, 19.53, 7.57, 14.2, 8.82, 2.02);
      mark(p, 0, 19.53, 8.64, 1.14);
      grille(p, 0, 12.59, 8.7, 18.3, 4, 12);
      for (const k of sides) {
        pipe(p, graphite, [k * 10.66, 10, 8], [k * 8.54, 23, 5], 1.59, 1.59, detail ? 10 : 6);
        if (detail) {
          hatch(p, k * 9, 16.4, 8.86, 2.16);
          for (let i = 0; i < 4; i++) block(p, iron, k * 6.51, 28, 2.41 * i - 6.11, 3.27, 1.3, 1.16);
        }
      }
      // Twin fractionating columns and the insulated return to the tall cell.
      const stack = node(root, [s * 10.51, 0, -30.6]);
      disc(stack, iron, 4.7, 35.8, 23, detail ? 18 : 10, 4.23);
      disc(stack, black, 5.43, 41.83, 6.7, detail ? 16 : 8);
      disc(stack, armor, 5.12, 46.91, 3.8, detail ? 16 : 8, 3.14);
      const highLine = [
        [s * 10.49, 47.72, -30.52],
        [s * 10.49, 55.1, -29.6],
        [s * 8.86, 58.28, -26.92],
        [s * 5.88, 58.51, -21.54],
      ];
      if (detail) hose(root, steel, 1.47, highLine);
      else
        for (let i = 1; i < highLine.length; i++)
          pipe(root, steel, highLine[i - 1], highLine[i], 1.47, 1.47, 6);
      if (detail) {
        for (let j = 0; j < 5; j++) disc(stack, j === 1 ? copper : graphite, 4.93, 29.57 + 1.96 * j, 0.98, 16);
        for (const k of sides) {
          pipe(stack, nickel, [k * 3.9, 31, -2.65], [k * 3.9, 42, -2.65], 0.56, 0.56, 8);
          hose(root, black, 1.25, [
            [s * 29.8, 24, -7.51 + k * 4],
            [s * 27.8, 31, -9.47 + k * 4],
            [s * 19.3, 31.3, -13.5 + k * 4],
            [s * 11, 32.01, -13.21 + k * 4],
          ]);
        }
        hose(root, copper, 1.04, [
          [s * 8.52, 27, -31],
          [s * 6.66, 40, -30.62],
          [s * 4.1, 44, -29.3],
          [s * 3.73, 45, -21.81],
        ]);
        hose(root, graphite, 1.77, [
          [s * 33.41, 15, -13.21],
          [s * 32.32, 19, -20.61],
          [s * 25.64, 23, -26.23],
          [s * 18.84, 24, -29.42],
          [s * 11.86, 26, -30.64],
        ]);
        hose(root, copper, 1.04, [
          [s * 32, 17, -12.32],
          [s * 30.31, 24, -22.17],
          [s * 23.88, 25, -25.62],
          [s * 11.23, 23, -28.33],
        ]);
      }
    }
  }

  // A dark, stepped crown gives every Combine installation a shared
  // silhouette at battle distance: armored shrine, heat slot, and a pair of
  // tungsten horns. It lives on the fixed foundation so construction, the
  // Core and the independently aimed Spire stay on their existing contracts.
  function noirCrown() {
    const g = node(root, O, O, 'Noir Combine Crown');
    // Refineries are already the densest tactical housing; three fins retain
    // the silhouette without pushing the shared casing/payload LOD over its
    // extraction draw budget.
    const count = kind === 6 ? 4 : kind === 'outpost' ? 3 : kind === 10 ? 4 : kind === 'gas' ? 3 : 4;
    const radius = kind === 6 ? 26 : kind === 'outpost' ? 22 : kind === 10 ? 25 : kind === 'gas' ? 30 : 28;
    const high = kind === 6 ? 48 : kind === 'outpost' ? 34 : kind === 10 ? 28 : kind === 'gas' ? 31 : 27;
    const throat = kind === 6 ? 8.7 : kind === 'outpost' ? 7 : 6.3;
    disc(g, black, radius + 7, 4.4, 3.2, detail ? 20 : 10, radius + 2.8);
    radial(g, count, (p, i) => {
      const a = (TAU * i) / count;
      p.rotation.y = a;
      // Broad, sloped bases make the hard-surface mass read as a mecha
      // fortress rather than a collection of pipes from the top-down camera.
      casting(p, black, [
        [4, throat * 2.45, 11.5, radius],
        [high * 0.42, throat * 1.84, 9.1, radius - 2.2],
        [high * 0.76, throat * 1.27, 6.7, radius - 5.5],
        [high, throat * 0.42, 3.5, radius - 7.7],
      ]);
      panel(p, armor, 0, high * 0.46, radius + 5.6, throat * 1.39, high * 0.45, 1.26);
      panel(p, cavity, 0, high * 0.5, radius + 6.32, throat * 0.94, high * 0.29, 0.38);
      panel(p, ember, 0, high * 0.5, radius + 6.57, throat * 0.19, high * 0.22, 0.18);
      panel(p, paint, 0, high * 0.77, radius + 5.98, throat * 0.71, 1.14, 0.24);
      if (detail) {
        for (const s of sides) {
          slab(p, armor, s * throat * 0.69, high * 0.78, radius - 0.6, 1.18, high * 0.51, 3.54, 0.08);
          pipe(
            p,
            nickel,
            [s * throat * 0.73, high * 0.54, radius + 3.8],
            [s * throat * 0.73, high * 0.91, radius - 3.4],
            0.47,
            0.47,
            7,
          );
        }
        warning(p, 0, high * 0.22, radius + 6.31, throat * 1.5, 1.44, 4);
      } else block(p, lamp, 0, high * 0.53, radius + 6.63, throat * 0.21, high * 0.21, 0.16);
    }, PI / count);
    // The pinched central lantern guarantees a hot tactical read while the
    // secondary colour still distinguishes allies from their mirror opponent.
    disc(g, graphite, kind === 10 ? 7.4 : 9.6, high * 0.32, 4.3, detail ? 18 : 9);
    disc(g, cavity, kind === 10 ? 5.9 : 7.6, high * 0.34, 4.62, detail ? 16 : 8);
    disc(g, core, kind === 10 ? 3.8 : 5.1, high * 0.35, 2.3, detail ? 14 : 7);
    for (const s of sides) pipe(g, lamp, [s * 4.8, high * 0.34, 0], [s * 7.1, high * 0.58, 0], 0.39, 0.39, 6);
    if (detail) {
      // A visible utility perimeter lets the terrain-facing sites read as
      // machines doing work: ore/gas transport, coolant, and structural
      // reaction loads all meet the same armored root. This also gives the
      // mobile miner an intelligible destination instead of a generic pad.
      const utility = node(g, O, O, 'Armored service perimeter');
      const legs = kind === 6 ? 6 : kind === 'outpost' ? 3 : 4;
      radial(utility, legs, (p, i) => {
        const inner = radius * 0.37;
        const outer = radius + 11;
        // `radial` already owns the world yaw. These are deliberately local
        // +Z coordinates so a pipe cannot be rotated around the crown twice.
        const x0 = 0,
          z0 = inner,
          x1 = 0,
          z1 = outer;
        pipe(p, graphite, [x0, high * 0.2, z0], [x1, 5.2, z1], 0.62, 0.62, 9);
        pipe(p, nickel, [x0 * 1.05, high * 0.31, z0 * 1.05], [x1 * 0.92, 7.1, z1 * 0.92], 0.27, 0.27, 8);
        slab(p, armor, x1, 4.1, z1, 4.1, 2.5, 2.9, 0.18);
        panel(p, cavity, x1 * 1.01, 4.55, z1 * 1.01, 2.46, 0.52, 0.28);
        panel(p, ember, x1 * 1.02, 4.56, z1 * 1.03, 0.43, 0.2, 0.1);
      }, PI / legs);
    }
  }

  if (kind === 'minerals') excavator();
  else if (kind === 'gas') refinery();
  else if (kind === 6) citadel();
  else if (kind === 10) spire();
  else outpost();
  noirCrown();
  return finishCairn(root, detail);
}
