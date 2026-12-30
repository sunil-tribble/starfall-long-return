import { curve } from './terrain-road.mjs';
const T = globalThis.THREE;

// Static ambient contact is shared by every material on the ground. This
// survives shadow-map refits in free camera and doesn't require extra draws.
export function contactField(size) {
  const n = size > 128 ? 2048 : 1024,
    span = size + 48,
    scale = n / span;
  const bytes = new Uint8Array(n * n).fill(255);
  const texture = new T.DataTexture(bytes, n, n, T.RedFormat);
  texture.magFilter = T.LinearFilter;
  texture.minFilter = T.LinearMipMapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  function mark(x, z, radius, strength) {
    const cx = (x + 24) * scale - 0.5,
      cz = (z + 24) * scale - 0.5,
      r = Math.max(1, radius * scale);
    const inv = 1 / (r * r);
    for (let j = Math.max(0, Math.ceil(cz - r)); j <= Math.min(n - 1, cz + r); j++) {
      const q = 1 - (j - cz) ** 2 * inv;
      for (let i = Math.max(0, Math.ceil(cx - r)); i <= Math.min(n - 1, cx + r); i++) {
        const d = q - (i - cx) ** 2 * inv;
        if (d > 0) bytes[i + n * j] = Math.max(24, bytes[i + n * j] * (1 - strength * d * d));
      }
    }
  }
  return { mark, texture, span };
}

// Chamfered precast segments, assembled into a single reusable geometry.
// Face-local UVs keep the same density across narrow ribs and broad panels.
function hardware() {
  const xyz = [],
    uv = [],
    rgb = [];
  const tint = new T.Color();
  function tri(a, b, c, side) {
    for (const [x, y, z] of [a, b, c]) {
      xyz.push(x, y, z);
      if (side) uv.push((x + z) * 0.54 + 0.24, y * 0.54 + 0.4);
      else uv.push(x * 0.54 + 0.41, z * 0.54 + 0.29);
      rgb.push(tint.r, tint.g, tint.b);
    }
  }
  function part(x, y, z, w, h, d, hex, cut = 0.02) {
    tint.setHex(hex).convertSRGBToLinear();
    const a = w * 0.5,
      b = d * 0.5,
      q = Math.min(a * 0.8, b * 0.8, cut);
    const bevel = Math.min(0.018, h * 0.24, q * 0.7);
    const outline = [
      [-a + q, -b],
      [a - q, -b],
      [a, -b + q],
      [a, b - q],
      [a - q, b],
      [-a + q, b],
      [-a, b - q],
      [-a, -b + q],
    ];
    const bottom = outline.map(([i, j]) => [x + i, y, z + j]);
    const upper = outline.map(([i, j]) => [x + i, y + h - bevel, z + j]);
    const cap = outline.map(([i, j]) => [x + i * (1 - bevel / a), y + h, z + j * (1 - bevel / b)]);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      tri(bottom[i], upper[i], upper[j], true);
      tri(bottom[i], upper[j], bottom[j], true);
      tri(upper[i], cap[i], cap[j], true);
      tri(upper[i], cap[j], upper[j], true);
    }
    for (let i = 2; i < 8; i++) tri(cap[0], cap[i], cap[i - 1], false);
  }
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    geo.computeVertexNormals();
    return geo;
  }
  return { part, finish };
}

const frame = 0x586069,
  graphite = 0x272e36,
  cap = 0x99a5a5,
  bronze = 0xbf7b34,
  ceramic = 0xb4b4ac;
function conduit() {
  const { part, finish } = hardware();
  part(0, -0.135, 0, 1.54, 0.187, 0.51, graphite, 0.092);
  part(0, 0.04, 0, 1.51, 0.054, 0.462, frame, 0.06);
  part(0, 0.088, -0.145, 1.38, 0.041, 0.111, graphite);
  part(0, 0.112, -0.145, 1.38, 0.042, 0.046, bronze);
  part(0, 0.089, 0.052, 1.16, 0.067, 0.213, cap, 0.059);
  for (let j = -2; j <= 2; j++) part(j * 0.081, 0.151, 0.052, 0.041, 0.022, 0.163, frame, 0.01);
  for (const side of [-1, 1]) part(side * 0.467, 0.152, 0.052, 0.118, 0.015, 0.058, graphite, 0.009);
  for (const side of [-1, 1]) {
    part(side * 0.617, 0.074, 0, 0.168, 0.117, 0.433, frame, 0.047);
    part(side * 0.617, 0.176, 0, 0.084, 0.023, 0.36, ceramic, 0.016);
  }
  return finish();
}
function relay() {
  const { part, finish } = hardware();
  part(0, -0.13, 0, 0.73, 0.201, 0.81, graphite, 0.09);
  part(0, 0.06, 0, 0.67, 0.067, 0.746, frame, 0.08);
  part(0, 0.116, 0, 0.59, 0.094, 0.671, ceramic, 0.095);
  part(0, 0.196, 0, 0.411, 0.027, 0.42, graphite);
  for (let i = -2; i <= 2; i++) part(i * 0.074, 0.218, 0, 0.039, 0.017, 0.32, frame, 0.007);
  for (const sign of [-1, 1]) part(sign * 0.247, 0.193, 0, 0.038, 0.05, 0.45, bronze, 0.011);
  return finish();
}

// The low covers sit flush enough to cross. Full-height pylons only occupy
// untraversed ground. Open gaps divide the spans into readable sections.
export function fixtures({ scene, patches, height, route, noise, maps, mark, clear }) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.66,
    metalness: 0.29,
    map: maps[9],
  });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 tile=texture2D(map,vUv).rgb;
      diffuseColor.rgb*=clamp(1.8*tile*tile+.19,.08,1.15);
      diffuseColor.rgb+=smoothstep(.73,.96,tile.g)*.018;
    `,
    );
  };
  const duct = patches(scene, conduit(), mat);
  const hub = patches(scene, relay(), mat);
  function place(model, s, t, yaw, w, h, d, color) {
    const x = route.x + route.dx * s + route.dz * t,
      z = route.z + route.dz * s - route.dx * t;
    // Test the entire footprint plus a neighboring vehicle. Visited lanes
    // use a flush service grille, with at most .016 tiles of exposed metal.
    const open = clear(x, z, 1.75);
    const scaleY = open ? h : model === duct ? 0.058 : 0.049;
    model.add(x, height(x, z) + (open ? -0.009 : 0.002), z, w, scaleY, d, yaw, 0, color);
    if (model === duct)
      for (let i = -2; i <= 2; i++)
        mark(
          x + i * 0.318 * w * Math.cos(yaw),
          z - i * 0.318 * w * Math.sin(yaw),
          0.49 * d,
          open ? 0.48 : 0.33,
        );
    else mark(x, z, 0.73 * d, open ? 0.73 : 0.55);
  }
  const angle = -Math.atan2(route.dz, route.dx);
  for (const side of [-1, 1]) {
    for (let k = 0; k * 1.594 < route.length - 12; k++) {
      const s = 5.7 + k * 1.594;
      if (Math.min(s, route.length - s) < 10) continue;
      const rhythm = (k + (side > 0 ? 3 : 11)) % 16;
      if ((rhythm >= 6 && rhythm < 10) || rhythm >= 14) continue;
      const slope = curve(s + 0.5) - curve(s - 0.5);
      const yaw = angle + Math.atan(slope) + (side > 0 ? Math.PI : 0);
      const t = curve(s) + side * 3.04;
      place(duct, s, t, yaw, 1, 0.9, 0.96, noise(k, side) > 0.5 ? 0xcaccce : 0xa89987);
      if (rhythm === 0 || rhythm === 13) {
        place(hub, s, t + side * 0.67, yaw, 1, 2.4, 1, 0xaaa79d);
      }
    }
  }
  duct.finish();
  hub.finish();
}
