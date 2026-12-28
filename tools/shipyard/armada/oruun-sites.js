// Oruun Fold sanctuaries. The stone grows up around a suspended seam of sky.
import { finish as quarryFinish, mineral as quarryMaterial } from '../../../src/armada/finish.js';
// Construction coordinates use thousandths of one footprint across.
const T = globalThis.THREE;
const { cos, sin, abs, min, max, floor, PI, pow } = Math,
  tau = 2 * PI;
const plus = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k];
const sub = (p, q) => plus(p, q, -1);
const scale = (p, k) => [p[0] * k, p[1] * k, p[2] * k];
const mix = (p, q, t) => plus(p, sub(q, p), t);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (p) => scale(p, 1 / (Math.hypot(...p) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const frac = (x) => x - floor(x);
const grain = (p) => frac(sin(dot(p, [7.64, 1.29, 2.02])) * 913.19);
const radial = (a, r, y, x = 0) => [r * sin(a) + x * cos(a), y, r * cos(a) - x * sin(a)];
const rgb = (h) => [16, 8, 0].map((s) => pow(((h >> s) & 255) / 255, 2.2));
const night = rgb(0x121222),
  haze = rgb(0x777392),
  sun = rgb(0xffe2b7);
const fire = rgb(0xf6a752);
// The spectral layer is smoked glass caught inside basalt. These are not
// candy facets: the pale hues only survive as a faint subsurface response.
const prism = [0x423459, 0x765144, 0x6b5e61, 0x315a76, 0x5d5577, 0x704653, 0x895f38, 0x48776f].map(rgb);
// A site is pressure-grown obsidian, not seven flat crystals arranged as a
// low-poly tent.  The uneven twelve-sided section retains the hand-carved
// asymmetry while giving its dark stone enough curvature to carry a real
// highlight across the whole tower.
const pattern = Array.from({ length: 12 }, (_, i) => {
  const a = (tau * i) / 12;
  const warp = 0.92 + 0.105 * sin(a * 3 - 0.44) + 0.045 * cos(a * 5 + 0.81);
  return [cos(a) * warp, sin(a) * (0.94 + 0.08 * sin(a * 2 + 0.36))];
});
// Tactical resource housings share the game's strict combined index budget.
// Preserve their original seven-sided envelope there; the close/cinematic LOD
// alone spends the extra cross-section detail above.
const tacticalPattern = [
  [-1, 0],
  [-0.66, 0.8],
  [0.24, 1],
  [0.86, 0.58],
  [1, -0.12],
  [0.21, -0.96],
  [-0.62, -0.64],
];
const rock = ['ash', 'slate', 'dark', 'ash', 'opal', 'dark', 'slate'];
// Keep the colour inside recessed veins. Whole cyan faces read as disposable
// game crystals instead of volcanic glass under an alien field.
const nacre = ['slate', 'opal', 'dark', 'ash', 'slate', 'opal', 'dark'];
const cobalt = ['ash', 'dark', 'opal', 'opal', 'slate', 'dark', 'slate'];

function studio(detail, side) {
  const root = new T.Group(),
    batches = new Map();
  const team = side === 2 ? 0xb775ff : side ? 0xff491e : 0x1abfff;
  const pigment = rgb(side === 2 ? 0x7936df : side ? 0xe42813 : 0x0e7eea);
  const ray = rgb(side === 2 ? 0xe6bcff : side ? 0xff8138 : 0x55e5ff);
  // Share material batches within each moving part. Flecks, inscriptions and
  // filament bundles all travel with the parent surface.
  function group(name, drive, parent = root) {
    const g = new T.Group();
    g.name = name;
    if (drive) g.userData.drive = drive;
    parent.add(g);
    return g;
  }
  function anchor(name, p, parent = root) {
    const a = new T.Object3D();
    a.name = name;
    a.position.fromArray(scale(p, 0.001));
    parent.add(a);
  }
  const finishes = {
    stone: [0.51, 0.26],
    opal: [0.31, 0.27, 0x49324f, 0.021],
    gold: [0.3, 0.47, 0xff952e, 0.65],
    fire: [0.24, 0.17, 0xffe4b5, 1.84],
    team: [0.36, 0.31, team, 0.19],
    light: [0.21, 0.15, team, 1.08],
    sky: [0.82, 0.86],
    ore: [0.24, 0.31, 0x0084ff, 0.34],
    fracture: [0.18, 0.22, 0x00d7ff, 0.67],
    glint: [0.12, 0.21, 0x72ffff, 1.32],
    gas: [0.55, 0.41, 0x00e535, 0.15],
    vapor: [0.37, 0.26, 0x61ff3b, 0.68],
    spark: [0.22, 0.08, 0xcaff66, 1.07],
  };
  function shade(m, p, k) {
    const [x, y, z] = p;
    const v = x * 0.0094 + z * 0.0071 + y * 0.0058;
    if (m === 'opal') {
      const u = frac(v * 0.68 + 0.12 * sin(x * 0.029 + 1.78 * v)) * prism.length,
        i = floor(u);
      return scale(mix(night, mix(prism[i], prism[(i + 1) % prism.length], u - i), 0.46), k * (0.26 + 0.13 * sin(21 * v)));
    }
    if (m === 'ash' || m === 'slate' || m === 'dark') {
      const w = 0.112 + 0.076 * sin(v * 2.6) + 0.09 * cos(13 * v) + 0.093 * grain(p);
      return scale(mix(night, haze, max(0, w)), k * (m === 'dark' ? 0.09 : m === 'ash' ? 0.91 : 0.39));
    }
    if (m === 'ore' || m === 'fracture') {
      const cold = m === 'ore' ? [0, 0.038, 0.57] : [0.015, 0.57, 0.94];
      const glimmer = 0.33 + 0.27 * sin(6 * v) + 0.08 * sin(34 * v);
      return scale(mix(cold, [0.018, 0.94, 1], glimmer), k * (0.61 + 0.32 * cos(v * 4.4)));
    }
    if (m === 'glint') return [0.26, 0.97, 1];
    if (m === 'spark') return [0.71, 1, 0.09];
    if (m === 'vapor') return [0.08, 1, 0.21];
    if (m === 'gas') return [0, 0.54, 0.076];
    if (m === 'team') return scale(mix(pigment, ray, 0.24 + 0.19 * sin(v * 3)), k);
    return scale(m === 'light' ? ray : m === 'gold' ? fire : m === 'sky' ? night : sun, k);
  }
  function tri(g, m, a, b, c, k = 1, colors, normals) {
    const n = cross(sub(b, a), sub(c, a));
    if (dot(n, n) < 1e-8) return;
    const normal = unit(n),
      mat = finishes[m] ? m : 'stone';
    let row = batches.get(g);
    if (!row) batches.set(g, (row = new Map()));
    let data = row.get(mat);
    if (!data) row.set(mat, (data = { p: [], c: [], n: [] }));
    const points = [a, b, c];
    for (let i = 0; i < 3; i++) {
      data.p.push(...points[i]);
      // A tight fold can span more than a right angle in the tactical mesh.
      // Keep each corner normal on the visible side of its own triangle.
      const vertexNormal = normals?.[i] ?? normal;
      const alignment = normals ? dot(normal, vertexNormal) : 1;
      data.n.push(...(alignment < 0.08 ? unit(plus(vertexNormal, normal, 0.18 - alignment)) : vertexNormal));
      data.c.push(...(colors ? colors[i] : shade(m, points[i], k)));
    }
  }
  function face(g, m, a, b, c, n = 1, k = 1) {
    const steps = detail ? n : 1;
    k *= 0.72 + 0.48 * grain(plus(a, b, 0.19));
    // Branching seams follow the actual triangular cut. Lift the inner strand
    // off the surface along its normal to avoid flicker from grazing angles.
    if (n >= 3 && (m === 'slate' || m === 'ash' || m === 'dark')) {
      const axis = cross(sub(b, a), sub(c, a)),
        seed = grain(plus(b, c, 0.35));
      const area = Math.hypot(...axis);
      if (area > 5300 && seed > (detail ? 0.44 : 0.932)) {
        const light = seed > 0.63;
        const d = unit(axis),
          s = 0.18 + 0.53 * grain(b);
        const onFace = (t, h) => plus(mix(mix(a, b, s + h), c, t), d, 0.52);
        const path = [
          onFace(0, 0),
          onFace(0.268, 0.04),
          onFace(0.341, -0.037),
          onFace(0.463, -0.058),
          onFace(0.593, 0.018),
          onFace(0.967, 0.21),
        ];
        wire(g, light ? 'gold' : 'ash', path, detail ? 1.01 : 1.58, 0.19);
        if (detail) {
          wire(
            g,
            'dark',
            path.map((p, j) => plus(p, sub(a, b), 0.021 + 0.029 * sin(j))),
            1.68,
            0.11,
          );
          wire(
            g,
            light ? 'opal' : 'gold',
            [path[2], onFace(0.382, -0.123), onFace(0.361, -0.145), onFace(0.49, -s)],
            0.67,
            0.12,
          );
          if (seed > 0.75) {
            const flake = onFace(0.309, 0.011);
            tri(g, 'opal', path[1], path[2], flake);
            tri(g, 'opal', path[2], path[3], flake);
          }
        }
      }
    }
    if (steps === 1) return tri(g, m, a, b, c, k);
    const u = scale(sub(b, a), 1 / steps),
      v = scale(sub(c, a), 1 / steps);
    const normal = unit(cross(sub(b, a), sub(c, a)));
    const center = scale(plus(plus(a, b), c), 1 / 3);
    const shortest = min(Math.hypot(...sub(a, b)), Math.hypot(...sub(a, c)), Math.hypot(...sub(b, c)));
    const polished = m === 'ash' || m === 'slate' || m === 'dark' || m === 'opal' || m === 'team';
    // Broad structure faces need enough crown to read as pressure-cast glass
    // at a cinematic angle; a token displacement leaves the same old flat
    // facets even when the mesh is heavily subdivided.
    const contour = polished ? shortest * (m === 'opal' || m === 'team' ? 0.132 : 0.104) : 0;
    const pressure = (p, i, j) => {
      const x = i / steps, y = j / steps, z = 1 - x - y;
      const lift = contour * sin(PI * x) * sin(PI * y) * sin(PI * z) * (0.78 + 0.22 * grain(p));
      const planar = sub(sub(p, center), scale(normal, dot(sub(p, center), normal)));
      return {
        p: plus(p, normal, lift),
        n: unit(plus(normal, planar, -(shortest ? (4.1 * lift) / (shortest * shortest) : 0))),
      };
    };
    for (let i = 0; i < steps; i++)
      for (let j = 0; j < steps - i; j++) {
        const p = pressure(plus(plus(a, u, i), v, j), i, j),
          l = pressure(plus(plus(a, u, i + 1), v, j), i + 1, j),
          r = pressure(plus(plus(a, u, i), v, j + 1), i, j + 1);
        tri(g, m, p.p, l.p, r.p, k, undefined, [p.n, l.n, r.n]);
        if (i + j < steps - 1) {
          const d = pressure(plus(plus(a, u, i + 1), v, j + 1), i + 1, j + 1);
          tri(g, m, l.p, d.p, r.p, k, undefined, [l.n, d.n, r.n]);
        }
      }
  }
  function wire(g, m, points, r = 1.42, taper = 0.62) {
    let last, axis;
    const n = detail ? 4 : 3;
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        d = unit(sub(points[min(i + 1, points.length - 1)], points[max(i - 1, 0)]));
      if (!axis || abs(dot(d, axis)) > 0.985) axis = abs(d[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
      const v = unit(cross(d, axis));
      axis = cross(v, d);
      const size = i === 0 || i === points.length - 1 ? r * taper : r;
      const ring = Array.from({ length: n }, (_, j) =>
        plus(plus(p, axis, cos((tau * j) / n) * size), v, sin((tau * j) / n) * size),
      );
      if (last)
        for (let j = 0; j < n; j++) {
          const q = (j + 1) % n;
          tri(g, m, last[j], last[q], ring[j]);
          tri(g, m, last[q], ring[q], ring[j]);
        }
      last = ring;
    }
  }
  // Lofts can turn as they rise. A separate frame allows the same cleavage
  // planes to continue around a crown, down a root or along the firing fork.
  function loft(g, rows, frame, skin = rock, steps = 3, seams = []) {
    const section = detail ? pattern : tacticalPattern;
    const rings = rows.map(([x, y, z, w, d, tilt = 0, twist = 0]) =>
      section.map(([s, t]) =>
        frame(
          x + s * w * cos(twist) - t * d * sin(twist),
          y + tilt * t,
          z + t * d * cos(twist) + s * w * sin(twist),
        ),
      ),
    );
    for (let i = 0; i < rings.length - 1; i++) {
      const a = rings[i],
        b = rings[i + 1];
      for (let j = 0; j < a.length; j++) {
        const h = (j + 1) % a.length,
          m = skin[j];
        if ((i + j) % 2) {
          face(g, m, a[j], a[h], b[h], steps);
          face(g, m, a[j], b[h], b[j], steps, 0.8);
        } else {
          face(g, m, a[j], a[h], b[j], steps, 0.87);
          face(g, m, b[j], a[h], b[h], steps);
        }
      }
    }
    for (const i of [0, rows.length - 1]) {
      const ring = rings[i],
        p = frame(...rows[i]);
      for (let j = 0; j < ring.length; j++) {
        const a = ring[j],
          b = ring[(j + 1) % ring.length];
        if (i === 0) tri(g, 'dark', p, b, a);
        else face(g, 'opal', p, a, b, 2);
      }
    }
    for (const [index, mat, r] of seams)
      wire(
        g,
        mat,
        rings.map((row) => row[index]),
        r * (detail ? 1 : 1.36),
        0.46,
      );
    return rings;
  }
  const spire = (g, a, rows, ...options) => loft(g, rows, (x, y, z) => radial(a, z, y, x), ...options);
  function finish(name) {
    root.name = name;
    for (const [g, parts] of batches)
      for (const [m, d] of parts) {
        const mesh = new T.BufferGeometry();
        for (const [key, data] of [
          ['position', d.p],
          ['normal', d.n],
          ['color', d.c],
        ])
          mesh.setAttribute(key, new T.Float32BufferAttribute(data, 3));
        mesh.scale(0.001, 0.001, 0.001);
        const [roughness, metalness, emissive = 0, emissiveIntensity = 1] = finishes[m];
        const optical = m === 'opal' || m === 'team' || m === 'light' || m === 'glint' || m === 'fracture';
        const settings = {
          roughness,
          metalness,
          emissive,
          emissiveIntensity,
          vertexColors: true,
          side: T.DoubleSide,
        };
        if (optical) Object.assign(settings, { clearcoat: 0.9, clearcoatRoughness: 0.18, transmission: 0.032, thickness: 0.05 });
        const material = new (optical ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)(settings);
        material.name = 'Fold ' + m;
        material.dithering = true;
        // Material-scale quarrying turns the shared tactical batches into
        // ancient pressure-grown stone under moving light; no new mesh or
        // draw is introduced for the close LOD.
        if (detail) quarryFinish(material, quarryMaterial({ name: m }), 4.9);
        const item = new T.Mesh(mesh, material);
        item.name = g === root ? material.name : g.name + ' / ' + material.name;
        g.add(item);
      }
    return root;
  }
  return { detail, root, group, anchor, tri, face, wire, loft, spire, finish, ray };
}

// The seams of the geode continue beneath the site into uneven stone roots.
function foundation(S, count, high) {
  const { root: g, detail, spire, wire, face } = S;
  const foot = [
    [252, -48],
    [337, -12],
    [346, 32],
    [303, 68],
    [250, high],
    [190, high + 8],
    [143, high - 26],
    [2, high - 39],
  ];
  const n = count * 2;
  const terrace = foot.map(([r, y], j) =>
    Array.from({ length: n }, (_, i) => {
      const wave = (i % 2 ? 1 : 0) * sin((3.14 * j) / foot.length);
      return radial((tau * i) / n + 0.018 * j, r * (1 + 0.07 * wave), y + wave * 16);
    }),
  );
  const band = ['dark', 'team', 'slate', 'ash', 'dark', 'opal', 'dark'];
  for (let j = 0; j < terrace.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = terrace[j][i],
        b = terrace[j][(i + 1) % n],
        c = terrace[j + 1][(i + 1) % n],
        d = terrace[j + 1][i];
      face(g, band[j], a, b, c, 2);
      face(g, band[j], a, c, d, 2, 0.8);
      if (j === 4) wire(g, 'gold', [a, b], 2.1, 1);
      if (j === terrace.length - 2) S.tri(g, 'dark', d, c, [0, high - 39, 0]);
    }
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count,
      major = i % 2 === 0,
      t = major ? 1 : 0.8;
    const w = 406 * sin(PI / count),
      r = major ? 484 : 450;
    const root = spire(
      g,
      a,
      [
        [0, -32, r - 104, w * 0.75, 96, -9],
        [4, 20, r - 105, w, 115, 15, -0.096],
        [19, 62 * t, r - 118, w * 0.97, 124, -12, 0.19],
        [37, 115 * t, 310, w * 0.67, 86, -34, 0.24],
        [42, high + 61 * t, 232, w * 0.34, 41, -17, 0.14],
        [56, high + 76 * t, 224, 6, 8, -5],
      ],
      major ? rock : nacre,
      3,
      [
        [1, 'gold', 2.6],
        [3, 'light', 3],
      ],
    );
    const stripe = spire(
      g,
      a,
      [
        [16, 6, r - 56, w * 0.56, 57],
        [28, 43, r - 64, w * 0.64, 56, -21, 0.28],
        [55, 82 * t, 342, w * 0.42, 38, -17],
        [71, high + 16 * t, 295, 4, 3],
      ],
      cobalt,
      2,
    );
    if (detail) {
      for (const [j, p] of [
        [1, root],
        [3, root],
        [2, stripe],
      ]) {
        for (let k = 1; k < p.length - 1; k++) {
          const x = p[k][j],
            y = p[k + 1][j],
            z = p[k][j + 1];
          wire(g, k === 1 ? 'gold' : 'ash', [mix(x, z, 0.13), mix(y, z, 0.21), mix(y, z, 0.73)], 1.12, 0.12);
        }
      }
      spire(
        g,
        a - PI / count,
        [
          [0, -23, 400, 32, 36],
          [0, 13, 417, 39, 46],
          [4, 73, 378, 12, 17],
          [11, 91, 358, 3, 4],
        ],
        nacre,
        2,
        [[2, 'gold', 1.4]],
      );
    }
  }
}

// Slivers of gold overlap on inclined orbital planes. Moving only the free
// shell keeps all suspension points attached to the fixed portal.
function orbit(S, g, center, r, tilt, azimuth, start, sweep, m, w, count = 34) {
  const points = [];
  const n = S.detail ? count : Math.ceil(count * 0.54);
  for (let i = 0; i <= n; i++) {
    const a = start + (sweep * i) / n;
    points.push(plus(center, radial(azimuth, r * cos(a) * cos(tilt), r * cos(a) * sin(tilt), r * sin(a))));
  }
  S.wire(g, m, points, w, sweep === tau ? 1 : 0.21);
  return points;
}
function star(S, g, p, r, mat = 'fire') {
  for (const axis of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]) {
    const u = axis[1] ? [1, 0, 0] : [0, 1, 0],
      v = cross(axis, u);
    const equator = [u, v, scale(u, -1), scale(v, -1)].map((q) => plus(p, q, r * 0.17));
    for (let i = 0; i < 4; i++) {
      const a = equator[i],
        b = equator[(i + 1) % 4];
      S.tri(g, mat, a, b, plus(p, axis, r));
      S.tri(g, mat, b, a, plus(p, axis, -r));
    }
  }
}
function portal(S, y, r, small = false) {
  const { root, detail, group, anchor, ray, tri } = S;
  const center = [0, y, 0],
    sky = group('Celestial fold', 'reverse');
  anchor('Core', center);
  const corona = group('Accretion', 'spin');
  const flash = group('Crossing', 'pulse');
  const nu = detail ? 126 : 54,
    nv = detail ? 70 : 28;
  const black = rgb(0x100d21),
    lavender = rgb(0xc693fa);
  const pole = unit([-0.28, 0.83, 0.54]),
    east = unit(cross([0, 1, 0], pole)),
    north = cross(pole, east);
  // Two uneven spiral arms on the curved wall of the portal. Use a tilted
  // polar frame so the nucleus remains visible from both camera elevations.
  function globe(u, v) {
    const a = u * tau,
      h = (v - 0.5) * PI;
    const p = plus(center, radial(a, r * cos(h), r * sin(h)));
    const q = scale(sub(p, center), 1 / r);
    const x = dot(q, east),
      z = dot(q, north),
      l = dot(q, pole);
    const rho = Math.hypot(x, z),
      angle = Math.atan2(x, z);
    const strand = sin(31 * x + 7 * cos(z * 8)) + 0.71 * cos(41 * z + 14 * x) + 0.47 * sin(z * 93 - x * 78);
    const arm = angle * 2 + rho * 10.7 + 0.32 * cos(5 * angle) + 0.24 * strand;
    const dust = grain(p);
    const shoulder = pow(0.5 + 0.5 * cos(arm), 9) * (0.17 + 0.24 * cos(angle) + 0.16 * dust);
    const haze = pow(0.5 + 0.5 * cos(arm - 0.63), 3) * (0.06 + 0.08 * dust);
    const cloud = mix(lavender, ray, 0.53 + 0.35 * sin(arm - 0.72 + rho * 4));
    const light = scale(cloud, max(0, shoulder + haze) * abs(l) * (0.24 + dust));
    const nucleus = scale(sun, 1.48 * pow(abs(l), 138));
    return [p, plus(plus(black, light), nucleus)];
  }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = globe(i / nu, j / nv),
        b = globe((i + 1) / nu, j / nv);
      const c = globe((i + 1) / nu, (j + 1) / nv),
        d = globe(i / nu, (j + 1) / nv);
      tri(sky, 'sky', a[0], b[0], c[0], 1, [a[1], b[1], c[1]]);
      tri(sky, 'sky', a[0], c[0], d[0], 1, [a[1], c[1], d[1]]);
    }
  const stars = detail ? 366 : 104;
  for (let i = 0; i < stars; i++) {
    const a = i * 2.399963,
      h = Math.asin(((i + 0.5) / stars) * 2 - 1);
    const p = plus(center, radial(a, r * cos(h) * 1.012, r * sin(h) * 1.012));
    if (i % 19 === 0) star(S, sky, p, r * (0.043 + 0.032 * grain(p)));
    else {
      const size = (detail ? 0.56 : 0.91) + 2.021 * pow(grain(p), 4);
      tri(
        sky,
        i % 6 ? 'fire' : 'light',
        plus(p, radial(a, -size * sin(h), size * cos(h))),
        plus(p, radial(a, size * sin(h), -size * cos(h), size)),
        plus(p, radial(a, size * sin(h), -size * cos(h), -size)),
      );
    }
  }
  for (let i = 0; i < 3; i++) {
    const azimuth = i * 2.17;
    const strand = orbit(
      S,
      corona,
      center,
      r * (1.19 + 0.11 * i),
      0.32 + i * 0.89,
      azimuth,
      0,
      tau,
      i === 1 ? 'gold' : 'light',
      r * (i === 1 ? 0.015 : 0.021),
      54,
    );
    const point = strand[Math.floor(strand.length * 0.31)];
    star(S, corona, point, r * 0.18);
    if (detail) {
      orbit(S, corona, center, r * (1.23 + 0.11 * i), 0.32 + i * 0.89, azimuth, 0.8, 4.1, 'fire', 1.1);
      orbit(S, corona, center, r * (1.33 + 0.11 * i), 0.34 + i * 0.89, azimuth, 4.2, 1.7, 'gold', 0.89, 17);
    }
  }
  for (const angle of [0, PI / 2, PI, PI * 1.5]) {
    const p = plus(center, radial(angle, r * 0.963, r * 0.39));
    star(S, flash, p, r * (small ? 0.24 : 0.29));
  }
  star(S, flash, plus(center, [0, r * 1.05, 0]), r * 0.36);
  orbit(S, root, center, r * 1.027, 0.08, 0, 0, tau, 'gold', r * 0.016, 64);
}

function citadel(S) {
  const { root: g, detail, wire, spire, face } = S;
  foundation(S, 8, 156);
  portal(S, 448, 133);
  // The rear arch towers above two open jaws. The lips remain unjoined,
  // giving the sphere an unobstructed sightline through the main entrance.
  for (const [a, height, lean] of [
    [PI, 817, 1],
    [1.31, 648, 1],
    [-1.31, 683, -1],
  ]) {
    const tower = spire(
      g,
      a,
      [
        [0, 33, 292, 148, 108, -12],
        [-22, 170, 310, 164, 119, -43, -0.12],
        [-24, 0.42 * height, 327, 131, 93, -18, 0.18],
        [18 * lean, 0.68 * height, 303, 112, 80, -47, 0.043],
        [66 * lean, 0.858 * height, 231, 79, 61, -43, 0.19],
        [96 * lean, 0.966 * height, 164, 45, 33, -18],
        [117 * lean, height, 96, 4, 3, -1],
      ],
      rock,
      6,
      [
        [0, 'gold', 2.8],
        [3, 'gold', 2.1],
        [5, 'light', 4.1],
      ],
    );
    spire(
      g,
      a,
      [
        [56, 112, 362, 61, 61, -18],
        [91, 235, 366, 94, 82, -13, -0.11],
        [126, height * 0.48, 371, 62, 55, -19, -0.18],
        [157, height * 0.659, 329, 42, 33, -41],
        [162, height * 0.774, 281, 6, 5, -8],
      ],
      nacre,
      4,
      [
        [1, 'gold', 2.1],
        [4, 'light', 3.6],
      ],
    );
    spire(
      g,
      a,
      [
        [-115, 78, 301, 62, 54],
        [-126, 169, 325, 81, 74, -22, 0.14],
        [-134, height * 0.43, 321, 84, 64, -40],
        [-143, height * 0.65, 293, 59, 45, -11, 0.18],
        [-121, height * 0.82, 231, 9, 8, -14],
      ],
      cobalt,
      4,
      [
        [0, 'gold', 3.2],
        [2, 'light', 2.6],
      ],
    );
    // Inlaid sheets running just outside the cut stone, with forked ends.
    for (let i = 1; i < 5; i++) {
      const u = tower[i],
        v = tower[i + 1],
        w = 1 + (i % 2);
      const lift = (p) => plus(p, radial(a, 2, 1));
      const p = lift(mix(u[w], u[w + 1], 0.08)),
        q = lift(mix(u[w], u[w + 1], 0.28)),
        r = lift(mix(v[w], v[w + 1], 0.31));
      face(g, i % 2 ? 'team' : 'opal', p, q, r, 4);
      wire(g, 'gold', [p, r], 1.8, 0.91);
      if (detail) {
        for (let j = 0; j < 5; j++) {
          const t = 0.32 + j * 0.054;
          wire(
            g,
            j === 2 ? 'light' : 'ash',
            [lift(mix(u[w], u[w + 1], t)), lift(mix(v[w], v[w + 1], t + 0.092))],
            0.89,
            1,
          );
        }
      }
    }
    for (const s of [-1, 1]) {
      const frame = tower.map((row) => row[s < 0 ? 6 : 4]);
      const arc = [frame[1], radial(a, 206, 216, 152 * s), radial(a, 169, 284, 141 * s), frame[4]];
      wire(g, 'gold', arc, 3.2);
      if (detail)
        for (let i = 1; i < 4; i++)
          wire(
            g,
            i === 2 ? 'light' : 'gold',
            arc.map((p, j) => mix(p, frame[j + 1], i * 0.17)),
            1.48,
          );
    }
  }
  for (const s of [-1, 1]) {
    const a = s * 0.43;
    spire(
      g,
      a,
      [
        [0, 3, 322, 103, 114],
        [0, 131, 335, 97, 91, -37],
        [16 * s, 207, 296, 69, 63, -21],
        [31 * s, 301, 250, 46, 58, -30],
        [38 * s, 371, 227, 7, 8],
      ],
      cobalt,
      4,
      [
        [1, 'gold', 3.8],
        [4, 'light', 3.2],
      ],
    );
  }
  // Distant fractured tips repeat the spiral of the central aperture.
  const halo = S.group('Crown satellites', 'float');
  for (const a of [2.178, -2.178]) {
    spire(
      g,
      a,
      [
        [-43, 42, 327, 69, 71],
        [-18, 138, 356, 88, 82, -29],
        [12, 211, 331, 69, 64, -24],
        [32, 361, 302, 47, 35, -15],
        [56, 444, 246, 8, 6],
      ],
      rock,
      4,
      [
        [1, 'gold', 2.3],
        [4, 'light', 3.8],
      ],
    );
    spire(
      halo,
      a,
      [
        [60, 474, 234, 3, 4],
        [68, 517, 214, 29, 32, -12],
        [77, 548, 186, 22, 26, -23],
        [81, 591, 153, 2, 4],
      ],
      nacre,
      3,
      [[2, 'gold', 2.2]],
    );
    wire(
      g,
      'gold',
      [
        radial(a, 336, 329, 36),
        radial(a, 365, 392, 43),
        radial(a, 333, 512, 64),
        radial(a, 252, 579, 117),
        radial(a, 167, 597, 180),
      ],
      2.43,
    );
  }
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9;
    spire(
      halo,
      a,
      [
        [0, 158, 157, 3, 5],
        [0, 217, 178, 31, 39, -15],
        [10, 254, 163, 19, 21, -9],
        [24, 293, 150, 2, 3],
      ],
      nacre,
      2,
      [[2, 'gold', 1.82]],
    );
  }
  orbit(S, g, [0, 212, 0], 183, 0.083, 0, 0, tau, 'light', 4);
  orbit(S, g, [0, 232, 0], 154, -0.037, 0, 0, tau, 'gold', 2.3);
}
// Thick, split obsidian is deliberately kept in the fixed structure group:
// its gold sutures frame the Fold without riding the turret pivots or the
// resource Reservoir. At a distance the angled black crown is the Oruun
// silhouette; up close, each seam remains a separately modeled crack.
function obsidianWarCrown(S, kind) {
  const { root: g, detail, group, spire, wire } = S;
  const crown = group('Obsidian War Crown');
  const count = kind === 6 ? 6 : kind === 'outpost' ? 4 : kind === 10 ? 5 : kind === 'gas' ? 5 : 4;
  const radius = kind === 6 ? 344 : kind === 'outpost' ? 294 : kind === 10 ? 306 : kind === 'gas' ? 328 : 314;
  const high = kind === 6 ? 716 : kind === 'outpost' ? 486 : kind === 10 ? 455 : kind === 'gas' ? 426 : 376;
  const wide = kind === 6 ? 98 : kind === 'outpost' ? 82 : 72;
  const obsidian = ['dark', 'dark', 'ash', 'dark', 'slate', 'dark', 'opal'];
  for (let i = 0; i < count; ++i) {
    const a = (tau * i) / count + (kind === 10 ? PI / count : 0.1),
      lean = i % 2 ? -1 : 1;
    spire(
      crown,
      a,
      [
        [-wide * 0.27, -42, radius + 2, wide, wide * 0.82, -11, lean * 0.08],
        [-wide * 0.15, 42, radius + 17, wide * 0.98, wide * 0.9, 18, lean * 0.16],
        [wide * 0.18, high * 0.38, radius * 0.77, wide * 0.76, wide * 0.63, -33, lean * 0.28],
        [wide * 0.31, high * 0.68, radius * 0.43, wide * 0.49, wide * 0.4, 21, lean * 0.46],
        [wide * 0.18, high * 0.89, radius * 0.17, wide * 0.23, wide * 0.2, -18, lean * 0.32],
        [0, high, 0, 4, 5, 0],
      ],
      obsidian,
      2,
      [
        [0, 'gold', 3.15],
        [3, 'gold', 2.34],
        [5, 'light', 1.36],
      ],
    );
    // A broken secondary shard makes each support read as a crystal grown
    // through a plated Japanese sci-fi buttress, rather than a smooth tower.
    spire(
      crown,
      a + lean * 0.115,
      [
        [wide * 0.46, -24, radius * 0.94, wide * 0.35, wide * 0.29],
        [wide * 0.65, high * 0.26, radius * 0.83, wide * 0.28, wide * 0.25, -16],
        [wide * 0.39, high * 0.51, radius * 0.61, wide * 0.17, wide * 0.14, 11],
        [wide * 0.11, high * 0.68, radius * 0.44, 2.2, 3],
      ],
      ['dark', 'ash', 'dark', 'slate', 'dark', 'dark', 'opal'],
      1,
      [[2, 'gold', 1.72]],
    );
    const crack = [
      radial(a, radius + 5, 14, wide * 0.22),
      radial(a, radius * 0.88, high * 0.22, -wide * 0.13),
      radial(a, radius * 0.68, high * 0.47, wide * 0.2),
      radial(a, radius * 0.47, high * 0.69, -wide * 0.07),
      radial(a, radius * 0.23, high * 0.88, 0),
    ];
    wire(crown, 'gold', crack, detail ? 2.22 : 2.66, 0.24);
    if (detail) wire(crown, 'opal', crack.slice(1, 4), 0.76, 0.14);
  }
  // The counter-rotated gold braces produce a clear sacred-machine read from
  // above, while the intervening dark ring holds the crown together.
  orbit(S, crown, [0, high * 0.31, 0], radius * 0.48, 0.23, 0, 0, tau, 'gold', detail ? 2.8 : 3.4, 17);
  orbit(S, crown, [0, high * 0.54, 0], radius * 0.35, -0.31, PI / count, 0, tau, 'dark', detail ? 4.7 : 5.6, 15);
}

export function build(kind, detail = true, side = 0) {
  const S = studio(detail, side);
  if (kind === 6) citadel(S);
  else if (kind === 'outpost') outpost(S);
  else if (kind === 10) watchtower(S);
  else if (kind === 'minerals' || kind === 'gas') {
    const ore = kind === 'minerals';
    extractionSeam(S, ore);
    if (ore) mineralSite(S);
    else gasSite(S);
    obsidianWarCrown(S, kind);
    return S.finish(ore ? 'Oruun Mineral Fold' : 'Oruun Gas Fold');
  } else throw new RangeError('Unknown Oruun site ' + kind);
  obsidianWarCrown(S, kind);
  return S.finish(kind === 6 ? 'Oruun Citadel' : kind === 10 ? 'Oruun Spire' : 'Oruun Outpost');
}

// A small Fold in a cradle of three counter-rotated shelves. The flat inner
// terraces create a visible break between the shelves and the star itself.
function outpost(S) {
  const { root: g, detail, wire, spire, group, face } = S;
  foundation(S, 8, 93);
  portal(S, 335, 103, true);
  const ring = group('Asterism', 'spin');
  for (let j = 0; j < 3; j++) {
    const a = PI + (j * tau) / 3;
    const riser = spire(
      g,
      a,
      [
        [-72, 37, 258, 128, 123, 13, -0.12],
        [-60, 113, 306, 155, 111, -22],
        [-8, 212, 317, 148, 84, -57, 0.174],
        [85, 334, 291, 126, 99, -36, -0.094],
        [162, 403, 208, 81, 57, -19, 0.42],
        [189, 472, 104, 41, 32, 19, 0.311],
        [177, 515, 8, 5, 7, -1],
      ],
      rock,
      5,
      [
        [0, 'light', 3.4],
        [2, 'gold', 3.2],
        [4, 'gold', 2.1],
      ],
    );
    const halo = spire(
      g,
      a,
      [
        [-171, 69, 286, 61, 91, -27],
        [-142, 121, 344, 76, 74, -33],
        [-111, 177, 378, 69, 53, -29],
        [-56, 272, 347, 73, 41, -20, -0.17],
        [60, 376, 321, 12, 6, 4],
      ],
      cobalt,
      4,
      [
        [2, 'gold', 2.9],
        [4, 'light', 2.7],
      ],
    );
    // The white edge is folded back, leaving a broad dark blade behind it.
    spire(
      g,
      a,
      [
        [82, 139, 196, 54, 61, -14],
        [142, 221, 219, 91, 71, -28, 0.34],
        [203, 295, 163, 75, 62, -21, 0.58],
        [247, 353, 58, 43, 51, -14, 0.733],
        [212, 409, -29, 6, 4, -6],
      ],
      nacre,
      4,
      [[3, 'gold', 2.4]],
    );
    for (const p of [riser, halo])
      for (let i = 1; i < p.length - 1; i++) {
        const left = p[i][1],
          right = p[i][2],
          next = p[i + 1][2];
        const mid = mix(left, right, 0.34);
        const apex = mix(mid, next, 0.53);
        const edge = plus(apex, radial(a, 3, 0));
        face(g, 'team', left, edge, next, 4);
        wire(g, 'gold', [mid, edge, next], 1.7);
        if (detail)
          for (let k = 1; k <= 4; k++) {
            const t = k * 0.12;
            wire(
              g,
              k === 3 ? 'gold' : 'ash',
              [mix(right, left, t), mix(right, next, t), mix(edge, next, 0.77)],
              1.1,
              0.41,
            );
          }
      }
    for (const d of [-1, 1]) {
      const trace = [
        radial(a, 216, 162, -41 * d),
        radial(a, 153, 208, -64 * d),
        radial(a, 139, 319, 3 * d),
        radial(a, 152, 397, 131),
      ];
      wire(g, 'gold', trace, 2.7, 0.91);
      if (detail)
        wire(
          g,
          'light',
          trace.map((p, i) => mix(p, riser[i + 1][5], 0.3)),
          1.2,
        );
    }
    orbit(S, ring, [0, 287, 0], 143, 0.046, 0, a - 0.79, 1.63, 'gold', 2.4, 21);
    star(S, ring, radial(a, 143, 288), 18, 'light');
  }
  orbit(S, g, [0, 166, 0], 171, 0.05, 0, 0, tau, 'light', 3.7, 46);
}

function watchtower(S) {
  const { root: g, anchor, group, detail, wire, loft, spire, face } = S;
  foundation(S, 8, 134);
  const crown = group('Pivot_Crown');
  const fork = group('Muzzle_Cleft', null, crown);
  const axis = 599,
    eye = 776;
  anchor('YawAnchor', [0, axis, 0]);
  anchor('ElevationAnchor', [0, eye, 0], crown);
  anchor('FocusAnchor', [0, eye, 480], fork);
  // Four tall tusks encircle a hollow, iridescent column.
  spire(
    g,
    0,
    [
      [0, 98, 0, 249, 256],
      [0, 208, 0, 190, 208, -3, 0.3],
      [0, 317, 0, 101, 108, 2, 0.6],
      [0, 434, 0, 78, 78, 0, 0.9],
      [0, 514, 0, 108, 112, 0, 1.31],
      [0, 565, 0, 99, 97, 0, 1.57],
    ],
    cobalt,
    4,
    [
      [1, 'light', 4],
      [3, 'gold', 3],
      [6, 'light', 3],
    ],
  );
  for (let i = 0; i < 4; i++) {
    const a = PI / 4 + (i * PI) / 2;
    const spine = spire(
      g,
      a,
      [
        [28, 26, 323, 103, 98, -12],
        [-21, 137, 292, 117, 113, -21, -0.233],
        [-71, 243, 231, 101, 102, -47, -0.153],
        [-69, 328, 162, 67, 61, -32],
        [-11, 424, 113, 52, 61, -21, 0.27],
        [49, 509, 134, 46, 57, 16],
        [86, 588, 168, 9, 8, 3],
      ],
      rock,
      4,
      [
        [0, 'gold', 2.5],
        [3, 'light', 3.9],
      ],
    );
    spire(
      g,
      a,
      [
        [72, 72, 352, 53, 62, -1],
        [91, 141, 319, 63, 51, -14],
        [91, 252, 251, 51, 53, -19],
        [51, 349, 212, 23, 38, -11],
        [39, 463, 146, 4, 4, -3],
      ],
      nacre,
      3,
      [[3, 'gold', 2.9]],
    );
    if (detail)
      for (let n = 0; n < 4; n++) {
        const strand = spine.map((row, k) => mix(row[1], row[2], 0.189 * n + 0.11 * sin(k * 0.82)));
        wire(g, n === 2 ? 'gold' : 'ash', strand, 1.12);
      }
  }
  orbit(S, g, [0, 522, 0], 176, 0.04, 0, 0, tau, 'gold', 3.1, 48);
  orbit(S, crown, [0, 565, 0], 135, 0.024, 0, 0, tau, 'light', 4.7, 42);
  spire(
    crown,
    0,
    [
      [0, 545, 0, 48, 51],
      [0, 587, 0, 169, 163, 0, 0.18],
      [0, 649, 0, 122, 137, 28, 0.27],
      [0, 723, -54, 66, 95, -18, 0.33],
    ],
    nacre,
    4,
    [[4, 'light', 3]],
  );
  // The fork sits between two flared shields. Leave the forward half open
  // across the pitch range so the muzzle reads clearly from above.
  for (const s of [-1, 1]) {
    const a = (s * PI) / 2;
    const fin = spire(
      crown,
      a,
      [
        [0, 567, 91, 52, 59],
        [3, 634, 152, 102, 75, 21],
        [64 * s, 756, 208, 154, 68, 39],
        [144 * s, 868, 194, 102, 53, 17],
        [241 * s, 986, 131, 46, 29, 7],
        [295 * s, 1026, 84, 4, 4, 2],
      ],
      rock,
      5,
      [
        [0, 'light', 3.9],
        [2, 'gold', 2.8],
        [4, 'gold', 3.2],
      ],
    );
    spire(
      crown,
      a,
      [
        [12 * s, 589, 122, 21, 32],
        [-74 * s, 657, 219, 64, 48, -21],
        [-117 * s, 742, 211, 49, 52, -7],
        [-103 * s, 808, 184, 9, 7, 4],
      ],
      cobalt,
      3,
      [[1, 'gold', 2.3]],
    );
    for (let i = 1; i < 4; i++) {
      const [a, b, c] = [fin[i][1], fin[i][2], fin[i + 1][2]];
      const mid = plus(mix(a, b, 0.34), [s * 3, 0, 0]);
      face(crown, 'team', a, mid, c, 4);
      wire(crown, 'gold', [a, mid, c], 1.9, 0.27);
    }
  }
  const barrel = (x, z, h) => [x, eye - h, z];
  loft(
    fork,
    [
      [0, -355, 0, 7, 9],
      [0, -241, 0, 76, 82, -32],
      [0, -106, 0, 114, 121, 0, 0.41],
      [0, 28, 0, 126, 114, 33, -0.131],
      [0, 152, 0, 84, 73, 20],
      [0, 247, 0, 42, 32, -4],
      [0, 312, 0, 9, 7],
    ],
    barrel,
    cobalt,
    4,
    [
      [0, 'gold', 2.7],
      [3, 'light', 3.9],
      [5, 'gold', 2.4],
    ],
  );
  for (const s of [-1, 1]) {
    const blade = loft(
      fork,
      [
        [s * 44, -166, -27, 38, 43, -26],
        [s * 94, -33, -17, 58, 76, -23],
        [s * 123, 139, -4, 54, 81, -38, -0.18],
        [s * 132, 253, 7, 48, 58, -29],
        [s * 107, 369, 14, 37, 54, -17],
        [s * 79, 466, 20, 4, 5, 1],
      ],
      barrel,
      ['ash', 'opal', 'dark', 'slate', 'ash', 'team', 'opal'],
      4,
      [
        [2, 'light', 4.1],
        [5, 'gold', 3.6],
      ],
    );
    const inner = blade.map((p) => p[s > 0 ? 0 : 4]);
    wire(fork, 'gold', inner, 3.8);
    if (detail)
      for (const j of [0, 2, 5]) {
        for (let i = 1; i < 5; i++) {
          const p = blade[i],
            q = blade[i + 1];
          wire(fork, 'gold', [mix(p[j], p[j + 1], 0.71), mix(q[j], p[j + 1], 0.08), q[j]], 1.04);
        }
      }
  }
  loft(
    fork,
    [
      [0, 263, 0, 6, 7],
      [0, 362, 0, 44, 48, 7],
      [0, 398, 0, 38, 41, -7],
      [0, 472, 0, 2, 3],
    ],
    barrel,
    ['team', 'light', 'opal', 'light', 'team', 'light', 'opal'],
    4,
  );
  for (const z of [313, 404]) {
    orbit(S, fork, [0, eye, z], z === 404 ? 57 : 77, PI / 2, 0, 0, tau, z === 404 ? 'gold' : 'light', 3.2);
  }
  star(S, fork, [0, eye, 456], 24);
}

// A lens of night remains in the fracture even when the resource is exhausted.
// The permanent rims follow the fault lines beneath the four or two folds.
function extractionSeam(S, ore) {
  const { root: g, face, tri, wire, detail } = S;
  const n = 24,
    lobes = ore ? 4 : 2;
  const strata = [
    [288, -113],
    [342, -29],
    [369, 21],
    [348, 49],
    [303, 64],
    [251, 77],
    [225, 42],
  ];
  const shelf = strata.map(([r, y], j) =>
    Array.from({ length: n }, (_, i) => {
      const a = (tau * i) / n,
        fault = cos(lobes * a + 0.06 * j);
      return radial(
        a + 0.017 * j,
        r + fault * (j < 5 ? 47 : 8),
        y + (i % 2 ? 6 : 0) + 0.047 * j * r * fault * 0.27,
      );
    }),
  );
  const bed = ['dark', 'slate', 'ash', 'dark', 'opal', 'slate'];
  for (let j = 0; j < shelf.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const h = (i + 1) % n,
        a = shelf[j][i],
        b = shelf[j][h],
        c = shelf[j + 1][h],
        d = shelf[j + 1][i];
      face(g, bed[j], a, b, d, 2, 0.74);
      face(g, j === 4 ? 'slate' : bed[j], b, c, d, 2, 0.51);
      if (j === 4 || j === 5) wire(g, 'gold', [a, b], j === 4 ? 2.4 : 1.8, 1);
      if (j === 5) tri(g, 'dark', d, c, [0, 25, 0]);
    }
  const sky = S.group('Veil', 'reverse');
  const field = (a, u) => {
    const r = u * 246,
      p = radial(a, r, 42 + 9 * u * u);
    const spiral = pow(max(0, cos(a * 2 + 10 * u + 0.18 * sin(a * 9))), 5);
    const light = 0.13 * spiral + 0.31 * pow(1 - u, 9);
    return [p, mix(night, [0.94, 0.45, 0.71], light * (0.37 + grain(p)))];
  };
  const w = detail ? 58 : 24,
    h = detail ? 19 : 7;
  for (let i = 0; i < w; i++)
    for (let j = 0; j < h; j++) {
      const a = field((i * tau) / w, j / h),
        b = field(((i + 1) * tau) / w, j / h);
      const c = field(((i + 1) * tau) / w, (j + 1) / h),
        d = field((i * tau) / w, (j + 1) / h);
      tri(sky, 'sky', a[0], b[0], c[0], 1, [a[1], b[1], c[1]]);
      tri(sky, 'sky', a[0], c[0], d[0], 1, [a[1], c[1], d[1]]);
    }
  for (let i = 0; i < (detail ? 74 : 26); i++) {
    const p = field(i * 2.399963, frac(i * 0.371 + 0.12))[0];
    p[1] += 2;
    if (i % 7 === 1) star(S, sky, p, 6 + 8 * grain(p));
    else tri(sky, 'fire', plus(p, [-2, 0, 0]), plus(p, [1, 0, 1.7]), plus(p, [0, 0, -2]));
  }
}

// Long double-terminated crystals hold a sharp blue shadow down one edge and a
// slanted luminous fracture across the top. All facets vanish with the deposit.
function mineralSite(S) {
  const { root: g, group, detail, spire, wire, face } = S;
  const ore = group('Reservoir', 'reverse');
  function shard(angle, foot, tip, rise, width, drift, lean) {
    const point = (t, q, l) =>
      radial(
        angle,
        foot + (tip - foot) * t + l * width,
        rise[0] + (rise[1] - rise[0]) * t,
        drift + t * lean + q * width,
      );
    const flanks = [
      [-0.81, 0.52],
      [-0.09, 0.78],
      [0.72, 0.67],
      [1, 0.02],
      [0.32, -0.87],
      [-0.78, -0.67],
    ];
    const lo = flanks.map(([s, t]) => point(0.235 + t * 0.067, s * 0.74, t * 0.74));
    const hi = flanks.map(([s, t]) => point(0.724 - 0.1 * s + 0.05 * t, s, t));
    const apex = point(1, -0.26, -0.13),
      keel = point(0, 0.19, 0.23);
    const steps = width > 48 ? 5 : 2;
    for (let j = 0; j < 6; j++) {
      const k = (j + 1) % 6;
      const mat = j % 3 === 0 ? 'fracture' : 'ore';
      face(ore, 'ore', keel, lo[k], lo[j], steps, 0.34);
      face(ore, mat, lo[j], lo[k], hi[j], steps, j % 2 ? 0.37 : 1.1);
      face(ore, mat, lo[k], hi[k], hi[j], steps, j % 2 ? 0.99 : 0.56);
      face(ore, j % 2 ? 'fracture' : 'ore', hi[j], hi[k], apex, steps, 1.13);
      if (width > 35 && (j === 0 || j === 4)) wire(ore, 'glint', [keel, lo[j], hi[j], apex], 2.6, 0.17);
      if (detail && width > 45) {
        for (const t of [0.27, 0.32, 0.77])
          wire(
            ore,
            'fracture',
            [mix(lo[j], hi[j], t), mix(lo[k], hi[j], t + 0.15), mix(lo[k], hi[k], t + 0.1)],
            0.87,
            0.31,
          );
      }
    }
  }
  shard(0, -3, -46, [143, 662], 112, 23, -59);
  const heights = [466, 518, 396, 561, 412, 486];
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6 + 0.21;
    shard(a, 74, 207 + (i % 2) * 26, [148 + 11 * i, heights[i]], i % 2 ? 65 : 55, -24, 24);
    shard(a + 0.39, 181, 241, [237 + 18 * i, 359 + 20 * i], 27, 5, 26);
    if (detail) shard(a + 0.26, 213, 234, [191, 242 + 6 * i], 14, -2, 6);
  }
  const facets = ['ash', 'slate', 'dark', 'opal', 'slate', 'dark', 'ash'];
  const fingers = group('Suspended teeth', 'float');
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2;
    // The open points leave the four diagonal approach lanes visible.
    spire(
      g,
      a,
      [
        [-5, -101, 327, 123, 117, -13],
        [0, -11, 358, 159, 127, -6],
        [0, 48, 364, 162, 128, -21],
        [0, 112, 331, 113, 104, -41],
        [0, 148, 283, 68, 54, -16],
        [0, 167, 251, 8, 6],
      ],
      facets,
      3,
      [
        [1, 'gold', 2.8],
        [3, 'gold', 2.3],
      ],
    );
    for (const s of [-1, 1]) {
      const wall = spire(
        g,
        a,
        [
          [92 * s, -76, 322, 71, 81],
          [118 * s, 16, 349, 79, 85, -16],
          [122 * s, 79, 377, 66, 92, -24, s * 0.22],
          [77 * s, 157, 364, 67, 71, 6, s * 0.13],
          [58 * s, 224, 333, 52, 58, 23],
          [28 * s, 292, 322, 7, 4, 9],
        ],
        s > 0 ? facets : rock,
        3,
        [
          [0, 'gold', 2.35],
          [3, 'gold', 1.85],
        ],
      );
      spire(
        fingers,
        a,
        [
          [68 * s, 164, 377, 10, 14],
          [72 * s, 236, 377, 57, 47, 13],
          [46 * s, 283, 351, 41, 27, 21],
          [24 * s, 347, 304, 5, 4, 3],
        ],
        ['slate', 'opal', 'ash', 'dark', 'opal', 'opal', 'dark'],
        3,
        [[2, 'gold', 2.4]],
      );
      if (detail) {
        const edge = wall.map((q) => mix(q[1], q[2], 0.35));
        wire(g, 'opal', edge, 1.63);
        wire(
          g,
          'gold',
          edge.slice(2).map((p, j) => mix(p, wall[j + 2][2], 0.17)),
          1.25,
        );
      }
      const paths = detail ? 3 : 1;
      for (let q = 0; q < paths; q++) {
        const strand = Array.from({ length: detail ? 25 : 12 }, (_, k) => {
          const t = k / (detail ? 24 : 11),
            y = 125 + 124 * t - 62 * sin(t * PI) + q * 5;
          return radial(a + (s * PI * t) / 2, 301 + 33 * sin(PI * t) - q * 9, y);
        });
        wire(g, q === 1 ? 'opal' : 'gold', strand, q === 0 ? 3.27 : 1.32, 0.63);
      }
    }
    const ridge = spire(
      g,
      a,
      [
        [0, 4, 437, 44, 48],
        [0, 54, 446, 51, 49, -14],
        [0, 106, 418, 38, 39, -12],
        [0, 172, 386, 5, 8],
      ],
      ['dark', 'opal', 'ash', 'slate', 'ash', 'dark', 'opal'],
      3,
      [[1, 'gold', 1.97]],
    );
    face(g, 'opal', ridge[1][1], ridge[1][2], plus(ridge[2][2], radial(a, 3, 0)), 4);
    star(S, fingers, radial(a, 324, 253), 21);
  }
  orbit(S, g, [0, 114, 0], 226, 0.085, 0, 0, tau, 'gold', 3.6, 56);
}

// Paired crescents follow the gas eddy. Their cross sections are vertical
// slices through a bent shard, with the gilded cleavage running up the curve.
function gasSite(S) {
  const { root: g, detail, group, loft, wire, spire } = S;
  const shells = group('Tidal crescents', 'float');
  const crowns = ['opal', 'ash', 'slate', 'dark', 'opal', 'dark', 'slate'];
  const edges = ['slate', 'opal', 'ash', 'opal', 'slate', 'dark', 'ash'];
  for (const a of [0, PI]) {
    const bend = (x, u, r) => radial(a + u * 0.001, r, 140 - x);
    loft(
      g,
      [
        [138, -1140, 319, 86, 54],
        [102, -823, 363, 106, 87, -37],
        [86, -310, 374, 159, 99, -62],
        [90, 112, 362, 161, 116, -64],
        [101, 614, 341, 128, 102, -45],
        [95, 936, 323, 86, 84, -42],
        [87, 1328, 298, 26, 35, 1],
      ],
      bend,
      crowns,
      3,
      [
        [1, 'gold', 3.8],
        [5, 'gold', 2.9],
      ],
    );
    const rim = loft(
      shells,
      [
        [9, -1188, 347, 4, 5, 0],
        [-22, -866, 387, 38, 47, -97],
        [-93, -367, 389, 63, 103, -81],
        [-138, 123, 385, 72, 96, -114],
        [-151, 538, 358, 46, 72, -95],
        [-149, 922, 323, 32, 42, -61],
        [-129, 1314, 285, 5, 6, 2],
      ],
      bend,
      ['opal', 'slate', 'dark', 'ash', 'opal', 'dark', 'slate'],
      3,
      [
        [0, 'gold', 3.6],
        [3, 'gold', 2.8],
        [6, 'gold', 2.9],
      ],
    );
    loft(
      shells,
      [
        [59, -814, 372, 5, 6],
        [12, -379, 436, 32, 35, -23],
        [-56, 83, 454, 49, 41, -92],
        [-117, 521, 427, 32, 49, -55],
        [-172, 901, 392, 28, 44, -34],
        [-217, 1194, 314, 5, 5],
      ],
      bend,
      edges,
      3,
      [
        [0, 'gold', 2.3],
        [2, 'gold', 2.8],
      ],
    );
    for (const t of [0.11, 0.32, 0.53]) {
      if (t !== 0.11 && !detail) continue;
      const arc = Array.from({ length: detail ? 43 : 18 }, (_, k) => {
        const q = k / (detail ? 42 : 17),
          u = q * 2.39 - 0.83;
        return radial(a + u, 389 + 61 * sin(q * PI) - 107 * q + 29 * t, 98 + 287 * q + 29 * t * sin(q * PI));
      });
      wire(g, t === 0.32 ? 'opal' : 'gold', arc, t === 0.11 ? 4.3 : 1.84, 0.08);
    }
    for (const j of [0, 1]) {
      const b = a + 1.25 + j * 0.43;
      spire(
        g,
        b,
        [
          [0, -65, 331, 78, 79],
          [0, 12, 369, 104, 97, -19, -0.13],
          [-27, 86, 366, 98, 107, -32],
          [-64, 143, 332, 57, 46, -14],
          [-92, 183, 282, 5, 3],
        ],
        j ? rock : crowns,
        3,
        [[2, 'gold', 2.9]],
      );
    }
    for (let i = 0; i < 4; i++) {
      const b = a + i * 0.23 - 0.59;
      spire(
        shells,
        b,
        [
          [0, 128 + i * 19, 306, 5, 4],
          [-41, 184 + i * 27, 284, 31, 27, 13, 0.23],
          [-53, 203 + i * 26, 269, 19, 24, 8],
          [-78, 241 + i * 21, 259, 3, 4],
        ],
        edges,
        2,
        [[1, 'gold', 1.91]],
      );
    }
    if (detail)
      for (let i = 1; i < rim.length - 1; i++) {
        const u = rim[i],
          v = rim[i + 1];
        for (const p of [0.19, 0.25, 0.61])
          wire(
            shells,
            p === 0.25 ? 'gold' : 'ash',
            [mix(u[0], u[1], p), mix(v[0], u[1], p + 0.11), mix(v[0], v[1], p + 0.04)],
            1.31,
            0.16,
          );
      }
  }
  const tides = group('Tides', 'reverse');
  for (const a of [0, PI]) {
    const wave = orbit(S, tides, [0, 211, 0], 284, 0.47, 0.91, a, 2.831, 'gold', 3.37, 39);
    star(S, tides, wave[floor(wave.length * 0.86)], 16);
  }
  gasReservoir(S);
}

// Tapered tongues of gas curl inwards as they rise. Keep the bright filaments
// on the same parametric surface as the billows, including at low detail.
function gasReservoir(S) {
  const { detail, group, tri, wire } = S;
  const gas = group('Reservoir', 'spin');
  const deep = rgb(0x006449),
    mid = rgb(0x10ed4a),
    hot = rgb(0xccff54);
  function plume(a, bottom, h, radius, span, turn, body) {
    const n = detail ? 38 : 17,
      k = body ? (detail ? 38 : 19) : detail ? 16 : 9;
    const center = (t) =>
      radial(
        a + turn * t + 0.12 * sin(7.2 * t + a),
        radius * (0.46 + 0.54 * sin(PI * t) + 0.16 * sin(8 * t + a) + 0.34 * t * t),
        bottom + h * t,
      );
    function sample(t, v) {
      const phase = a + t * turn + v * tau;
      const swell = 0.88 + 0.168 * sin(14 * t + 0.9 * a) + 0.085 * cos(23 * t - 3 * v * tau);
      const envelope = pow(max(0, sin(PI * t)), 0.69) * (1.27 - 0.84 * t);
      const radialNoise = 1 + 0.162 * sin(3 * phase - 7 * t) + 0.071 * sin(5 * phase + 9 * t);
      const r = span * envelope * swell * radialNoise;
      const p = plus(
        center(t),
        radial(phase, r, 0.28 * r * cos(phase - 0.66 * a) + 0.13 * r * sin(3 * phase - 4 * t)),
      );
      const pulse =
        0.51 +
        0.32 * sin(2 * phase - 8 * t) +
        0.15 * sin(3 * phase - 13 * t) +
        0.05 * sin(61 * t + 4 * phase);
      const luminous = mix(mix(deep, mid, pulse), hot, 0.73 * pow(max(0, pulse), 5) + 0.092 * t);
      return [p, scale(luminous, 0.62 + 0.45 * cos(6 * t + phase))];
    }
    // Differentiate the shared surface in both directions. The first and
    // last rings converge, so take their tangents one ring in from the tip.
    const rows = Array.from({ length: n + 1 }, (_, i) =>
      Array.from({ length: k }, (_, j) => sample(i / n, j / k)),
    );
    for (let i = 0; i <= n; i++) {
      const row = rows[i],
        prev = rows[i - 1];
      const around = rows[min(n - 1, max(1, i))];
      for (let j = 0; j < k; j++) {
        const run = sub(rows[min(n, i + 1)][j][0], rows[max(0, i - 1)][j][0]);
        const tangent = sub(around[(j + 1) % k][0], around[(j + k - 1) % k][0]);
        row[j].push(unit(cross(tangent, run)));
      }
      if (prev)
        for (let j = 0; j < k; j++) {
          const l = (j + 1) % k;
          const p = prev[j],
            q = prev[l],
            r = row[l],
            s = row[j];
          const mat = !body && j === 1 ? 'vapor' : 'gas';
          tri(gas, mat, p[0], q[0], r[0], 1, [p[1], q[1], r[1]], [p[2], q[2], r[2]]);
          tri(gas, mat, r[0], s[0], p[0], 1, [r[1], s[1], p[1]], [r[2], s[2], p[2]]);
        }
    }
    const strands = body ? 4 : 2;
    for (let j = 0; j < strands; j++) {
      const arc = Array.from({ length: n + 1 }, (_, i) => sample(i / n, (j / strands + 0.39) % 1)[0]);
      wire(gas, j % 2 ? 'vapor' : 'spark', arc, body ? 3.7 : 2.42, 0.02);
    }
  }
  plume(0.62, 51, 601, 66, 164, 4.61, true);
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    plume(
      a,
      66,
      304 + 226 * (0.5 + 0.5 * cos(a * 2 + 0.76)),
      164,
      64 + 20 * cos(a),
      3.16 + 0.51 * cos(a),
      false,
    );
    // Thin escaping trails give the vapor a ragged silhouette.
    const stream = Array.from({ length: detail ? 35 : 16 }, (_, j) => {
      const t = j / (detail ? 34 : 15);
      const r = 159 + 72 * sin(PI * t) + 20 * sin(t * 7 + a);
      return radial(a + 3.86 * t, r, 115 + t * (377 + 94 * cos(a)));
    });
    wire(gas, 'vapor', stream, 6.7, 0.09);
    star(S, gas, radial(a + 1.04, 212, 312 + 123 * sin(a)), 8.7 + 4.4 * sin(13 * a), 'spark');
    if (detail)
      for (let j = 0; j < 8; j++) {
        const p = radial(a + j * 0.17, 232 + 13 * sin(j * 6.2), 243 + 122 * sin(a) + 27 * j);
        star(S, gas, p, 4.7 + 5.23 * grain(p), 'vapor');
      }
  }
}
