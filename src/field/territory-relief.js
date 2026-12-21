// The same growing mask that reveals the new rock also lifts its ridges,
// feeders and rim fittings. Only a change in the set of sites needs a mesh.
const T = globalThis.THREE;
const { cos, sin, hypot, PI } = Math;
const tau = 2 * PI;

function finishMaterial(uniforms) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.51,
    metalness: 0.29,
  });
  mat.userData.stage = { value: 0 };
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.stage = mat.userData.stage;
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader =
      `
      attribute vec4 bed;
      attribute vec3 response;
      uniform sampler2D domainMap;
      uniform vec2 domainUV;
      uniform vec3 thirdBase;
      uniform float domainTime, stage;
      varying vec3 lamps;
      varying float emergence;
    ` +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec4 field=texture2D(domainMap,bed.xy*domainUV.x+domainUV.y);
      bool triple=thirdBase.z>=0.;
      vec2 feed=bed.w<.5 ? (triple ? field.ra : field.rb) : (bed.w<1.5 ? field.ga : field.ba);
      float pulse=sin(domainTime*1.82+dot(bed.xy,vec2(3.2,1.45)));
      float wake=smoothstep(.096,.29,feed.x);
      // A foundation inside an existing yard inherits the ground, but
      // its own perimeter must still wait for the engineers.
      float grow=smoothstep(.47,.95,stage);
      float rival=bed.w<.5 ? field.g : field.r;
      if(triple) rival=max(rival,bed.w<1.5 ? field.b : field.g);
      float own=feed.x-rival;
      emergence=wake*mix(grow,smoothstep(.035,.44,feed.y),response.z)*smoothstep(-.03,.03,own);
      vec3 transformed=position;
      transformed.y=bed.z-.09*(1.-emergence)+emergence*(position.y-bed.z+response.y*pulse);
      lamps=color*response.x*(.92+.24*pulse);
    `,
      );
    sh.fragmentShader =
      'varying vec3 lamps; varying float emergence;\n' +
      sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nif(emergence<.02) discard;')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=lamps*emergence;');
  };
  return mat;
}

function landforms(site, links, faction, clear, height) {
  const points = [],
    colors = [],
    indices = [],
    bed = [],
    response = [];
  const tint = new T.Color();
  let onRoute = 0;
  // A cross-section sweeps horizontally along a supply line or vertically
  // through a stack. Every ring shares a root so free fragments stay rigid.
  function ring(prev, n, x, z, base, color, glow, drift, point) {
    const start = points.length / 3;
    tint.setHex(color).convertSRGBToLinear();
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      const [dx, dy, dz] = point(cos(a), sin(a), i);
      points.push(x + dx, base + dy, z + dz);
      colors.push(tint.r, tint.g, tint.b);
      bed.push(x, z, base, site.side);
      response.push(glow, drift, onRoute);
      if (prev >= 0) {
        const j = (i + 1) % n;
        indices.push(prev + i, start + i, prev + j, prev + j, start + i, start + j);
      }
    }
    return start;
  }
  function stack(x, z, y, n, layers, angle = 0, drift = 0) {
    let prev = -1;
    const u = cos(angle),
      v = sin(angle);
    for (const [h, w, paint, glow = 0, offset = 0, depth = w] of layers)
      prev = ring(prev, n, x, z, y, paint, glow, drift, (c, s) => {
        const a = w * c + offset,
          b = depth * s;
        return [u * a - v * b, h, v * a + u * b];
      });
  }
  function tendon(x, z, a, length, width, bend, seed) {
    const u = cos(a),
      v = sin(a);
    let prev = -1;
    const steps = Math.ceil(9 * length);
    for (let j = 0; j <= steps; j++) {
      const t = j / steps;
      const turn = bend * sin(PI * t) * sin(6 * t + seed);
      const ax = x + length * t * u - v * turn,
        az = z + length * t * v + u * turn;
      const r = width * (1 - 0.97 * t) * (0.88 + 0.12 * cos(j * 2.4));
      prev = ring(prev, 8, ax, az, height(ax, az), j % 4 === 2 ? 0x8f4637 : 0x732129, 0, 0.09 * r, (c, s) => [
        -v * c * r,
        0.35 * r + 0.84 * r * s,
        u * c * r,
      ]);
    }
  }
  function line({ source, target, mine }) {
    const dx = target.x - source.x,
      dz = target.z - source.z,
      length = hypot(dx, dz);
    const start = 1.32,
      end = length - (mine ? 0.97 : target.kind === 10 ? 0.57 : 1.38);
    if (end <= start) return;
    const u = dx / length,
      v = dz / length;
    const tracks = faction === 0 ? [-0.24, -0.095, 0.24] : [-0.22, 0, 0.22];
    for (const lane of tracks) {
      const steps = Math.ceil((end - start) * 10);
      let prev = -1;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps,
          along = start + (end - start) * t;
        const k = sin(13 * t + 13 * lane),
          clamp = i % 6 === 1;
        let offset = lane,
          r,
          color,
          glow = 0;
        if (faction === 0) {
          r = (lane === -0.095 ? 0.043 : 0.073) * (clamp ? 1.32 : 1);
          color = clamp ? 0xad884f : lane === -0.095 ? 0xb47938 : 0x495464;
        } else if (faction === 1) {
          offset += 0.11 * k + 0.046 * sin(t * 31);
          r = (lane ? 0.071 : 0.124) * (0.85 + 0.24 * k * k);
          color = lane ? 0x922835 : i % 4 === 1 ? 0x984031 : 0x591826;
        } else {
          if (!lane) continue;
          offset += 0.08 * k;
          r = 0.024;
          color = 0xffd695;
          glow = 0.48;
        }
        const x = source.x + along * u - v * offset,
          z = source.z + along * v + u * offset;
        prev = ring(prev, 8, x, z, height(x, z), color, glow, faction === 1 ? 0.008 : 0, (c, s) => [
          -v * c * r,
          r * (0.71 + s),
          u * c * r,
        ]);
      }
    }
  }
  onRoute = 1;
  for (const link of links) line(link);
  onRoute = 0;
  // Keep the perimeter open at working faces, mines and causeways.
  let seed;
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  const small = site.kind === 10,
    radius = small ? 2.25 : site.core ? 4.46 : 3.49;
  const count = small ? 4 : faction === 0 ? 10 : 14;
  for (let i = 0; i < count; i++) {
    seed = ((site.id * 16807) ^ (i * 16777619)) >>> 0;
    const a = ((i + 0.16 + rand() * 0.47) * tau) / count,
      co = cos(a),
      si = sin(a);
    const r =
      (radius * (0.87 + 0.16 * rand())) /
      (faction === 0 ? Math.max(Math.abs(co), Math.abs(si), 0.72 * (Math.abs(co) + Math.abs(si))) : 1);
    let x = site.x + co * r,
      z = site.z + si * r;
    if (faction === 0) {
      x = (Math.floor(x / 0.91) + 0.5) * 0.91;
      z = (Math.floor(z / 0.91) + 0.5) * 0.91;
    }
    if (!clear(x, z)) continue;
    const y = height(x, z),
      h = (small ? 0.43 : 0.84) * (0.53 + 0.76 * rand());
    if (faction === 2) {
      // Buckled black strata. A luminous cleavage and a hovering sliver
      // separate the upper facet from the roots of the broken slab.
      const w = 0.37 + 0.31 * rand();
      stack(
        x,
        z,
        y,
        5,
        [
          [-0.19, w, 0x161328, 0, 0, 0.41 * w],
          [0.13 * h, 0.97 * w, 0x34334a, 0, 0.03, 0.38 * w],
          [0.31 * h, 0.86 * w, 0x292743, 0, 0.13, 0.27 * w],
          [0.34 * h, 0.86 * w, 0xffb957, 0.84, 0.15, 0.27 * w],
          [0.37 * h, 0.84 * w, 0x44375c, 0, 0.16, 0.28 * w],
          [0.78 * h, 0.26 * w, 0x787796, 0, 0.39, 0.12 * w],
          [1.17 * h, 0, 0xc7c2e2, 0, 0.52],
        ],
        a + 0.79,
      );
      stack(
        x - 0.21 * si,
        z + 0.21 * co,
        y,
        4,
        [
          [0.39 * h, 0, 0xffc07b, 0.9, -0.22],
          [0.75 * h, 0.15, 0x554e85, 0, -0.07, 0.081],
          [0.78 * h, 0.149, 0xffdeb7, 0.37, -0.06, 0.08],
          [1.47 * h, 0, 0xa6c0ef, 0, 0.21],
        ],
        a + 0.79,
        0.079,
      );
      const b = 0.19 + 0.23 * rand();
      stack(
        x + 0.36 * si,
        z - 0.36 * co,
        y,
        4,
        [
          [0.18 * h, 0, 0xffc77d, 0.35, -0.27],
          [0.53 * h, b * 0.41, 0x8477b0, 0, -0.13, 0.062],
          [0.88 * h, 0, 0xe1dfff, 0.15, 0.11],
        ],
        a + 0.84,
        0.041,
      );
    } else if (faction === 1) {
      for (let j = -1; j < 2; j++)
        tendon(x, z, a + j * 0.73, h * (1.34 + 0.66 * rand()), 0.048 + 0.06 * rand(), 0.24, j + 2);
      for (let j = 0, n = 1 + Math.floor(rand() * 3); j < n; j++) {
        const b = tau * rand(),
          size = (0.074 + 0.109 * rand()) * Math.sqrt(h);
        const px = x + 0.25 * cos(b),
          pz = z + 0.25 * sin(b);
        stack(
          px,
          pz,
          height(px, pz),
          8,
          [
            [-0.09, size * 0.88, 0x311525],
            [size * 0.37, size, 0x641729],
            [size * 0.82, 0.91 * size, 0x992634],
            [size * 1.34, 0.63 * size, 0xa73523, 0.14],
            [size * 1.53, 0, 0xf38b46, 0.35],
          ],
          b,
          0.016,
        );
      }
      stack(
        x,
        z,
        y,
        7,
        [
          [-0.15, 0.28, 0x381223],
          [h * 0.23, 0.19, 0x581a24, 0, 0.07],
          [h * 0.39, 0.13, 0x8a3c2c, 0, 0.15],
          [h * 0.45, 0.105, 0xae7358, 0, 0.17],
          [h * 0.71, 0.06, 0xa97b66, 0, 0.29],
          [h * 0.84, 0, 0x321827, 0, 0.46],
        ],
        a,
      );
    } else {
      const kind = Math.floor(rand() * 3),
        a = PI * 0.25;
      // Flanged cooling towers, stepped vents and low transformer banks
      // share the deck grid. Vary the equipment without moving its footings.
      stack(
        x,
        z,
        y,
        4,
        [
          [-0.21, 0.54, 0x101725],
          [0.072, 0.54, 0x303747],
          [0.112, 0.5, 0x505b62],
          [0.113, 0.45, 0x141929],
          [0.114, 0, 0x1d2330],
        ],
        a,
      );
      if (kind === 0) {
        for (const sign of [-1, 1]) {
          const top = 0.25 + h * (sign > 0 ? 0.57 : 0.31);
          stack(x + sign * 0.163, z, y, 12, [
            [0.1, 0.146, 0x29323c],
            [0.2, 0.146, 0x12181e],
            [0.24, 0.13, 0xb87222],
            [top - 0.09, 0.112, 0x576271],
            [top - 0.072, 0.144, 0xa96921],
            [top - 0.04, 0.145, 0x121721],
            [top, 0.14, 0x5e6874],
            [top, 0.093, 0x282a34],
            [top - 0.032, 0.093, 0xff8629, 0.67],
            [top - 0.035, 0, 0x431c0d],
          ]);
        }
      } else if (kind === 1) {
        const deck = 0.21 + 0.1 * h;
        stack(
          x,
          z,
          y,
          4,
          [
            [0.11, 0.438, 0x323d4a],
            [deck - 0.04, 0.433, 0x222c37],
            [deck, 0.39, 0x657286],
            [deck, 0.32, 0x111821],
            [deck, 0, 0x080e1c],
          ],
          a,
        );
        for (let k = -2; k <= 2; k++) {
          stack(
            x,
            z + k * 0.088,
            y,
            4,
            [
              [deck, 0.26, 0x121922, 0, 0, 0.034],
              [deck + 0.05, 0.26, 0x434e57, 0, 0, 0.034],
              [deck + 0.051, 0, 0x677788],
            ],
            a,
          );
        }
      } else {
        for (const sign of [-1, 1]) {
          const deck = 0.14 + 0.18 * h;
          stack(
            x,
            z + sign * 0.174,
            y,
            4,
            [
              [0.11, 0.21, 0x171a28, 0, 0, 0.41],
              [deck, 0.21, 0x48505b, 0, 0, 0.41],
              [deck + 0.025, 0.19, 0x6c3b19, 0, 0, 0.36],
              [deck + 0.034, 0, 0xe39228, 0.16],
            ],
            a,
          );
          stack(x + sign * 0.26, z, y, 8, [
            [0.12, 0.068, 0x313b48],
            [deck + 0.09, 0.064, 0x434957],
            [deck + 0.115, 0.059, 0xffb44e, 1.55],
            [deck + 0.121, 0, 0xc67527, 0.83],
          ]);
        }
      }
    }
  }
  const geo = new T.BufferGeometry();
  for (const [name, values, n] of [
    ['position', points, 3],
    ['color', colors, 3],
    ['bed', bed, 4],
    ['response', response, 3],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(values, n));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// One draw per visible site. The renderer can cull whole compounds instead
// of submitting all the remote fortifications to the shadow and main passes.
export function createRelief(scene, territory, size) {
  const { factions, nodes } = territory;
  const meshes = new Map();
  function refresh() {
    const { sites, links } = territory;
    const keep = new Set();
    for (const site of sites) {
      const near = sites.filter((s) => s !== site && hypot(s.x - site.x, s.z - site.z) < 9);
      const routes = links.filter((link) => link.source === site);
      const key = [
        site.x,
        site.z,
        site.side,
        site.kind,
        site.core,
        ...near.flatMap((s) => [s.x, s.z, s.kind]),
        '/',
        ...routes.flatMap((l) => [l.target.x, l.target.z]),
      ].join(':');
      keep.add(site.id);
      const existing = meshes.get(site.id);
      if (existing?.name === key) continue;
      function clear(x, z) {
        if (Math.min(x, z, size - x, size - z) < 0.64) return false;
        if (nodes.some((n) => hypot(x - n.x, z - n.z) < 1.82)) return false;
        if (near.some((n) => hypot(x - n.x, z - n.z) < (n.kind === 10 ? 1.48 : 2.58))) return false;
        return !routes.some(({ target }) => {
          const dx = target.x - site.x,
            dz = target.z - site.z;
          return Math.abs((x - site.x) * dz - (z - site.z) * dx) < 0.79 * hypot(dx, dz);
        });
      }
      const geo = landforms(site, routes, factions[site.side], clear, scene.userData.surfaceHeight);
      const mesh = new T.Mesh(geo, finishMaterial(territory.uniforms));
      mesh.receiveShadow = true;
      mesh.name = key;
      if (existing) remove(existing);
      meshes.set(site.id, mesh);
      scene.add(mesh);
    }
    for (const [id, mesh] of meshes)
      if (!keep.has(id)) {
        remove(mesh);
        meshes.delete(id);
      }
  }
  function remove(mesh) {
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
  function dispose() {
    for (const mesh of meshes.values()) remove(mesh);
    meshes.clear();
  }
  function expand(state) {
    if (territory.update(state)) refresh();
    for (const site of territory.sites) meshes.get(site.id).material.userData.stage.value = site.growth;
  }
  return { expand, dispose };
}
