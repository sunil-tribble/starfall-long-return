// One repeating, linear mask for the aprons. Bake small angular spalls with
// a dark contact skirt, a sloping face and an occasional bright broken edge.
// All four channels filter together as the camera pulls back.
export function deckWear(T) {
  const n = 1024;
  const data = new Uint8Array(n * n * 4);
  let seed = 3389;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const at = (x, y) => 4 * ((x & (n - 1)) + (y & (n - 1)) * n);
  const clamp = (x) => Math.min(1, Math.max(0, x));

  // Impact fans have a few large chips at the root and finer grit downwind.
  // R = occlusion, G = relief, B = mineral value, A = gouges.
  for (let i = 0; i < 112; i++) {
    const x = n * random(),
      y = n * random(),
      a = 6.283 * random();
    const scale = 0.37 + 0.79 * random();
    const count = 6 + Math.floor(random() * 24);
    for (let j = 0; j < count; j++) {
      const f = j / count,
        t = a + 2.8 * (random() - 0.5);
      const spread = scale * f * (20 + 75 * random());
      const cx = x + Math.cos(t) * spread,
        cy = y + Math.sin(t) * spread;
      const angle = a + 4 * random(),
        u = Math.cos(angle),
        v = Math.sin(angle);
      const w = 0.69 + scale * (1 - f) ** 3 * (1 + 5.4 * random());
      const h = w * (0.36 + 0.6 * random()),
        b = 2 * w + 1;
      const face = 0.12 + 0.8 * random() ** 2;
      for (let py = Math.floor(cy - b); py < cy + b; py++)
        for (let px = Math.floor(cx - b); px < cx + b; px++) {
          const dx = px - cx,
            dy = py - cy;
          const sx = (dx * u + dy * v) / w,
            sy = (dy * u - dx * v) / h;
          const d = Math.max(Math.abs(sx), Math.abs(sy), Math.abs(sx + sy * 0.68) - 0.22, sy - sx * 0.62);
          const k = at(px, py);
          data[k] = Math.max(data[k], 255 * clamp(1.76 - d));
          if (d > 1.12) continue;
          const chip = clamp((1.12 - d) * 4);
          data[k + 1] = chip * (162 + 76 * sx);
          data[k + 2] = 255 * chip * clamp(face + 0.42 * (d > 0.6 && sy > 0));
        }
    }
  }

  // Bundled, tapered drag marks from skids and loading jacks.
  for (let i = 0; i < 72; i++) {
    const x = n * random(),
      y = n * random(),
      a = 6.283 * random();
    const count = 1 + Math.floor(4 * random());
    const length = 18 + 116 * random() ** 2;
    for (let j = 0; j < count; j++) {
      const offset = j * (2 + 8 * random()),
        angle = a + 0.06 * random();
      const u = Math.cos(angle),
        v = Math.sin(angle),
        span = length * (0.45 + 0.55 * random());
      for (let s = 0; s < span; s += 0.5) {
        const dx = s - span * 0.5;
        const k = at(x + dx * u - offset * v + n, y + dx * v + offset * u + n) + 3;
        data[k] = Math.max(data[k], 255 * Math.sin((Math.PI * s) / span) * (0.42 + 0.58 * random()));
      }
    }
  }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.generateMipmaps = map.needsUpdate = true;
  return map;
}
