import { airborne } from '../armada/catalog.mjs';
import { basinLandings } from './terrain-fluvial.mjs';
import { curve } from './terrain-road.mjs';
const T = globalThis.THREE;

// Recurved tree ferns have an exposed trunk and a skirt of old copper leaves.
// Each pinna twists from the underside of a branch toward the light.
function fern(noise) {
  const position = [],
    color = [],
    uv = [],
    index = [];
  function vertex([x, y, z, albedo, u, v], tint) {
    position.push(x, y, z);
    color.push(tint[0] * albedo, tint[1] * albedo, tint[2] * albedo);
    uv.push(u, v);
    return position.length / 3 - 1;
  }
  const bark = [0.49, 0.34, 0.28];
  const stem = (j, h, r, l) => [Math.cos(j) * r + 0.07 * h, h, Math.sin(j) * r, l, j * 0.17, h * 2];
  for (let i = 0; i <= 7; i++) {
    const a = (i * Math.PI * 2) / 7;
    const p = vertex(stem(a, -0.16, 0.073, 0.25), bark);
    vertex(stem(a, 0.55, 0.032, 0.57), bark);
    if (i) index.push(p - 2, p - 1, p, p, p - 1, p + 1);
  }
  for (let j = 0; j < 17; j++) {
    const a = j * 2.39996,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const tier = j / 16,
      reach = (0.56 + 0.26 * noise(j, 211)) * (1 - 0.65 * tier);
    const lift = 0.17 + 0.48 * tier,
      droop = 0.47 - 0.4 * tier + 0.08 * noise(j, 58);
    const tint = j < 3 ? [1.26, 0.78, 0.41] : [0.79 + 0.28 * noise(4, j), 1.04, 0.84];
    function point(u, v, y, l) {
      const r = reach * u,
        bend = v + 0.082 * u * u;
      return vertex([
        dx * r - dz * bend + 0.034,
        0.34 + 0.28 * tier + lift * u - droop * u * u + y,
        dz * r + dx * bend,
        l,
        0.29 * v,
        0.61 * u,
      ], tint);
    }
    const bright = 0.42 + 0.45 * tier + 0.14 * noise(j, -1);
    // Share the rachis along the whole frond. A split or missing
    // leaflet changes the shadow without adding any alpha coverage.
    let p = point(0, 0, 0, bright * 0.37);
    for (let i = 0; i < 7; i++) {
      const u = i / 7,
        q = point(u + 1 / 7, 0, 0, bright * (0.65 + 0.42 * u));
      for (const sign of [-1, 1]) {
        const cut = noise(j, sign * (i + 31));
        const width = (0.034 + 0.081 * Math.sin(Math.PI * u)) * (1 - 0.26 * tier);
        const w = sign * width * (0.61 + 0.56 * cut);
        const r = point(u + 0.12, w * 0.84, 0.01, bright * 0.65);
        if (sign > 0) index.push(p, r, q);
        else index.push(p, q, r);
        if (cut < 0.12) continue;
        const tip = point(u + 0.19 + 0.071 * cut, w * 1.1, 0.037 * cut, bright * 1.26);
        if (sign > 0) index.push(q, r, tip);
        else index.push(q, tip, r);
      }
      p = q;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

export function sightlineScale(x, z, y, h, radius, ux, uz, span, rise) {
  const along = ux * x + uz * z;
  if (along <= 0 || along >= span + radius) return 1;
  const gap = Math.abs(x * uz - z * ux) - radius;
  if (gap >= 1.9) return 1;
  const room = (((along - radius) * rise) / span - y - 0.42) / (1.42 * h);
  if (room >= 1) return 1;
  const clear = Math.min(1, Math.max(0, gap - 0.9, 1 - along, (along - span) / radius));
  return 1 - (1 - Math.max(0.055, room)) * (1 - clear * clear * (3 - 2 * clear));
}

// Local buckets keep soft vegetation clear of the displayed formation.
// Restore only the previously displaced stems. Every pose is computed from
// its rest matrix so a seek or a second camera never inherits a prior bend.
export function plantTraffic(scene, update = scene.userData.terrainTraffic) {
  const grid = new Map(),
    dirty = new Set(),
    bent = new Set();
  function register(mesh) {
    const data = mesh.instanceMatrix.array;
    for (let p = 0; p < data.length; p += 16) {
      const x = data[p + 12],
        z = data[p + 14],
        key = Math.floor(x / 3) * 4096 + Math.floor(z / 3);
      if (!grid.has(key)) grid.set(key, []);
      grid
        .get(key)
        .push({ mesh, p, x, z, h: data[p + 5], radius: 0.71 * Math.hypot(data[p], data[p + 2]) });
    }
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  scene.userData.terrainTraffic = (screen, center, eye, tick) => {
    update?.(screen, center, eye, tick);
    for (const { mesh, p, h } of bent) {
      const a = mesh.instanceMatrix.array;
      a[p + 4] = a[p + 6] = 0;
      a[p + 5] = h;
      dirty.add(mesh);
    }
    bent.clear();
    for (const unit of screen.values()) {
      const { x, z, span } = unit,
        reach = span * 0.56 + 1.76;
      if (airborne(unit.u[1])) continue;
      for (let i = Math.floor((x - reach) / 3); i <= Math.floor((x + reach) / 3); i++)
        for (let j = Math.floor((z - reach) / 3); j <= Math.floor((z + reach) / 3); j++) {
          const group = grid.get(i * 4096 + j);
          if (!group) continue;
          for (const tree of group) {
            const dx = tree.x - x,
              dz = tree.z - z,
              r = span * 0.56 + tree.radius;
            const sq = dx * dx + dz * dz;
            if (sq > (r + 0.76) ** 2) continue;
            const { mesh, p, h } = tree,
              a = mesh.instanceMatrix.array;
            const d = Math.sqrt(sq),
              q = Math.min(1, Math.max(0, (d - r + 0.12) / 0.88));
            const scale = 0.032 + 0.968 * q * q * (3 - 2 * q);
            if (a[p + 5] <= h * scale) continue;
            const push = ((1 - scale) * h * 0.68) / Math.max(d, 0.45);
            a[p + 4] = push * dx;
            a[p + 5] = h * scale;
            a[p + 6] = push * dz;
            bent.add(tree);
            dirty.add(mesh);
          }
        }
    }
    // Keep tall fronds out of the ray to the engagement. Only scan the
    // near stretch where a plant can actually reach the line of sight.
    const ex = eye.x - center.x,
      ez = eye.z - center.z;
    // Directly overhead the horizontal ray has no direction or occluders.
    const span = Math.hypot(ex, ez) || 1;
    const reach = Math.min(span, 10) + 3;
    for (let i = Math.floor((center.x - reach) / 3); i <= Math.floor((center.x + reach) / 3); i++)
      for (let j = Math.floor((center.z - reach) / 3); j <= Math.floor((center.z + reach) / 3); j++) {
        const trees = grid.get(i * 4096 + j);
        if (!trees) continue;
        for (const tree of trees) {
          const { mesh, p, h, x, z, radius } = tree;
          const a = mesh.instanceMatrix.array;
          const factor = sightlineScale(
            x - center.x,
            z - center.z,
            a[p + 13] - center.y,
            h,
            radius,
            ex / span,
            ez / span,
            span,
            eye.y - center.y,
          );
          if (factor === 1 || a[p + 5] <= h * factor) continue;
          a[p + 5] = h * factor;
          bent.add(tree);
          dirty.add(mesh);
        }
      }
    for (const mesh of dirty) mesh.instanceMatrix.needsUpdate = true;
    dirty.clear();
  };
  return register;
}

export function woodland(area) {
  const { scene, patches, route, noise, height, maps, mark, protectedRoad, water } = area;
  const register = plantTraffic(scene, (screen, center, eye, tick) => water.update(screen, tick));
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    map: maps[4],
    roughness: 0.97,
    vertexColors: true,
  });
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      `
      float pigment=texture2D(map,vUv).g;
      diffuseColor.rgb*=clamp(.51+pigment*4.2,.54,1.25);
    `,
    );
  };
  const stands = patches(scene, fern(noise), material);
  function thicket(s, t, seed, scale) {
    for (let k = 0; k < 11; k++) {
      const a = k * 2.39996 + seed,
        r = 0.12 + k * 0.224;
      const along = s + r * Math.cos(a),
        across = t + r * 0.52 * Math.sin(a);
      const x = route.x + route.dx * along + route.dz * across;
      const z = route.z + route.dz * along - route.dx * across;
      if (protectedRoad(x, z)) continue;
      const w = scale * (1 - 0.22 * r) * (0.64 + 0.54 * noise(seed, k + 62));
      const h = w * (1.03 + 0.67 * noise(k + 311, seed));
      const tint = noise(seed, k + 89) > 0.84 ? 0xa08152 : k % 3 ? 0x789268 : 0x567d63;
      mark(x, z, w * 0.94, 0.58);
      stands.add(x, height(x, z) - 0.026, z, w, h, w, a, 0, tint);
    }
  }
  // A sheltered band above the landing apron and a wilder broken treeline
  // along the bluffs. Preserve sightlines down the two long traffic strips.
  for (const side of [-1, 1]) {
    for (let i = 1; i < route.length / 11; i++) {
      const s = i * 11 + noise(i, side) * 3;
      thicket(s, curve(s) + side * (5.7 + noise(side, i) * 1.62), i * 17 + side, 0.97);
    }
    for (const base of [0, route.length]) {
      const dir = base === 0 ? 1 : -1;
      thicket(base + dir * 7.58, curve(base + dir * 7.58) + side * 4.78, 38 + side, 1.07);
      thicket(base + dir * 3.77, side * 5.91, 57 + side, 1.34);
      thicket(base - dir * 3.7, side * 5.56, 63 + side, 1.03);
    }
  }
  stands.finish(register);
  basinLandings(area, register);
  return register;
}

// A fractured hexagonal prism with an asymmetrical crown. The saturated
// interior is exposed at the broken tip, while the buried foot stays dark.
function prism() {
  const position = [],
    color = [],
    uv = [];
  function vertex(a, h, r, l) {
    const x = r * Math.cos(a),
      z = r * Math.sin(a);
    position.push(x + h * 0.21, h, z);
    color.push(l * (0.53 + 0.42 * h), l, l * (0.81 + 0.31 * h));
    uv.push(a * 0.26, h);
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      b = a + Math.PI / 3;
    const h = 0.71 + 0.096 * Math.sin(a),
      k = 0.71 + 0.096 * Math.sin(b),
      v = 0.53 + 0.25 * Math.cos(4 * a);
    vertex(a, -0.32, 1, 0.04);
    vertex(a, h, 0.92, v);
    vertex(b, k, 0.92, v);
    vertex(a, -0.32, 1, 0.04);
    vertex(b, k, 0.92, v);
    vertex(b, -0.32, 1, 0.1);
    vertex(a, h, 0.92, v + 0.12);
    vertex(0.8, 1, 0.24, 1.5);
    vertex(b, k, 0.92, v + 0.29);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

export function seams({ scene, patches, height, noise, route, mark, clear, maps }, stone) {
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.29,
    metalness: 0.18,
    map: maps[8],
  });
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      float inclusion=texture2D(map,vUv).g;
      diffuseColor.rgb*=clamp(.64+inclusion*3.,.59,1.);
    `,
      )
      .replace(
        '#include <output_fragment>',
        `
      outgoingLight+=diffuseColor.rgb*(.19+.37*smoothstep(.36,.95,vUv.y));
      #include <output_fragment>
    `,
      );
  };
  const crystals = patches(scene, prism(), material);
  for (const origin of [0, route.length])
    for (const side of [-1, 1]) {
      // Follow the first clear ledge around each base. No part of a fixed
      // crystal cluster is allowed inside the recorded travel envelope.
      let point;
      for (let r = 5.8; r < 20 && !point; r += 0.56)
        for (let i = -6; i <= 4; i++) {
          const a = i * 0.19,
            s = origin + Math.sin(a) * r * (origin === 0 ? 1 : -1),
            t = side * Math.cos(a) * r;
          if (Math.abs(t) < 4.94) continue;
          const x = route.x + route.dx * s + route.dz * t,
            z = route.z + route.dz * s - route.dx * t;
          if (clear(x, z, 2.05)) {
            point = { x, z };
            break;
          }
        }
      if (!point) continue;
      for (let i = 0; i < 23; i++) {
        const a = i * 2.4,
          r = 0.09 + i * 0.053;
        const x = point.x + Math.cos(a) * r,
          z = point.z + Math.sin(a) * r;
        const w = (0.36 - 0.18 * r) * (0.6 + 0.54 * noise(i, side)),
          h = (2.55 - r * 1.4) * (0.51 + 0.57 * noise(i + 33, side));
        const y = height(x, z);
        mark(x, z, w * 2.64, 0.82);
        stone.add(x, y - 0.056, z, w * 1.53, w * 0.98, w * 1.87, a, 0, 0x789293);
        crystals.add(x, y, z, w, h, w, a, 0.11 + 0.24 * r, i % 3 ? 0x59dabe : 0x8ce6d4);
      }
    }
  crystals.finish();
}
