// The rasterised basin is piecewise planar. At a shore its face can be
// several centimetres away from the continuous function used to create it.
// Keep the original position arrays and index 8-tile cells, with no raycasts.
export function supportSurface(fallback) {
  const cells = new Map();
  function add(ox, oz, size, n, xyz) {
    const tile = { ox, oz, n, scale: n / size, xyz };
    for (let i = ox; i < ox + size; i += 8)
      for (let j = oz; j < oz + size; j += 8) cells.set((i / 8) * 65536 + j / 8, tile);
  }
  function sample(x, z) {
    const cell = cells.get(Math.floor(x / 8) * 65536 + Math.floor(z / 8));
    if (!cell) return fallback(x, z);
    const { ox, oz, scale, n, xyz } = cell;
    const u = (x - ox) * scale,
      v = (z - oz) * scale;
    const i = Math.floor(u),
      j = Math.floor(v);
    const s = 3 * (n + 1),
      p = j * s + 3 * i;
    const a = u - i,
      b = v - j;
    // PlaneGeometry splits each cell across the lower-left/upper-right
    // diagonal. At a coastal seam vertices collapse onto the coarse grid.
    if ((i === 0 || i === n - 1 || j === 0 || j === n - 1) && n === 64) {
      for (let row = Math.max(0, j - 2); row <= Math.min(n - 1, j + 2); row++) {
        for (let col = Math.max(0, i - 2); col <= Math.min(n - 1, i + 2); col++) {
          const k = row * s + 3 * col;
          const hit = triangle(xyz, k, k + 3, k + s, x, z) ?? triangle(xyz, k + s + 3, k + s, k + 3, x, z);
          if (hit !== undefined) return hit;
        }
      }
      return fallback(x, z);
    }
    if (a + b <= 1) return xyz[p + 1] * (1 - a - b) + xyz[p + 4] * a + xyz[p + s + 1] * b;
    return xyz[p + s + 4] * (a + b - 1) + xyz[p + s + 1] * (1 - a) + xyz[p + 4] * (1 - b);
  }
  return { add, sample };
}

function triangle(xyz, p, q, r, x, z) {
  const ax = xyz[q] - xyz[p],
    az = xyz[q + 2] - xyz[p + 2];
  const bx = xyz[r] - xyz[p],
    bz = xyz[r + 2] - xyz[p + 2];
  const det = ax * bz - az * bx;
  if (!det) return;
  x -= xyz[p];
  z -= xyz[p + 2];
  const u = (x * bz - z * bx) / det,
    v = (ax * z - az * x) / det;
  if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001)
    return (1 - u - v) * xyz[p + 1] + u * xyz[q + 1] + v * xyz[r + 1];
}

// Filter the shader's signed scree profile over a road wheel footprint.
// A belt bridges small pits. Keep some peak load from the tallest stone
// but never let a single texel kick the chassis through its full travel.
const beds = new WeakMap();
function treadBed(map) {
  if (beds.has(map)) return beds.get(map);
  const { width, data } = map.image;
  const n = width / 4, mask = n - 1;
  const surface = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let peak = 0, total = 0;
      for (let v = 0; v < 4; v++) {
        let k = 4 * ((4 * j + v) * width + 4 * i) + 1;
        for (let u = 0; u < 4; u++, k += 4) {
          const h = Math.max(0, data[k] - 128);
          peak = Math.max(peak, h);
          total += h;
        }
      }
      surface[j * n + i] = (0.32 * peak + 0.68 * total / 16) * (0.135 / 255);
    }
  }
  function sample(x, z, y) {
    if (y <= 0.04) return 0;
    // terrain-road.mjs scree() at the base of the viewing ray, before
    // parallax. Use the submerged wheel level to fade out in the ford.
    const u = (0.048 * x - 0.036 * z) * n - 0.5;
    const v = (0.036 * x + 0.048 * z) * n - 0.5;
    const i = Math.floor(u), j = Math.floor(v);
    const a = i & mask, b = (i + 1) & mask;
    const row = (j & mask) * n, next = ((j + 1) & mask) * n;
    const left = surface[row + a] * (1 - v + j) + surface[next + a] * (v - j);
    const right = surface[row + b] * (1 - v + j) + surface[next + b] * (v - j);
    const dry = Math.min(1, (y - 0.04) / 0.12);
    return (left + (right - left) * (u - i)) * dry * dry * (3 - 2 * dry);
  }
  beds.set(map, sample);
  return sample;
}

// The belt spans three loaded axle pairs. Fit the grade across both rails,
// then raise the hull only enough to clear the most compressed roller.
export function runningGear(sample, x, z, yaw, span, motion) {
  const w = (motion?.kind === 3 ? 0.17 : 0.264) * span;
  const d = (motion?.kind === 8 ? 0.394 : 0.32) * span;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const bed = motion?.washField && treadBed(motion.washField);
  function load(px, pz) {
    let heave = 0, fore = 0, lateral = 0;
    function axle(side, end) {
      const x = px + side * w * c + end * d * s;
      const z = pz - side * w * s + end * d * c;
      const y = sample(x, z);
      const lift = bed ? 0.68 * bed(x, z, y) : 0;
      heave += lift;
      fore += end * (y + lift);
      lateral += side * (y + lift);
      return y;
    }
    const a = axle(-1, 1), b = axle(1, 1);
    const e = axle(-1, -1), f = axle(1, -1);
    const l = axle(-1, 0), r = axle(1, 0);
    return { a, b, e, f, l, r, along: fore / (4 * d), across: lateral / (6 * w), heave: heave / 6 };
  }
  const now = load(x, z);
  let { along, across, heave } = now;
  if (motion?.speed && motion.samples.rows[9].steering) {
    // Rebuild the delayed load and weaker rebound from two earlier
    // footprints on the 50 ms feed. No render-frame or camera history.
    const { rows, alpha } = motion.samples;
    const { id, speed } = motion;
    for (let i = 7; i >= 5; i -= 2) {
      const a = rows[i]?.live.get(id), b = rows[i + 1]?.live.get(id);
      if (!a || !b) break;
      const px = (a[3] + alpha * (b[3] - a[3])) / 100;
      const pz = (a[4] + alpha * (b[4] - a[4])) / 100;
      const prev = load(px, pz);
      const weight = (i === 7 ? 0.54 : -0.18) * speed * (rows[i - 1]?.live.has(id) ? 1 : alpha);
      along += weight * (prev.along - now.along);
      across += weight * (prev.across - now.across);
      heave += weight * (prev.heave - now.heave);
    }
  }
  const front = d * (along - (motion?.drive ?? 0));
  const side = w * (across + (motion?.bank ?? 0));
  const y = Math.max(
    now.a + side - front, now.b - side - front,
    now.e + side + front, now.f - side + front,
    now.l + side, now.r - side,
  );
  return {
    // Keep the rigid belt above the mesh. Only the mean load of the
    // displaced grit lifts both tracks together, not the highest pebble.
    y: Math.max(y, (now.a + now.b + now.e + now.f + now.l + now.r) / 6 + heave),
    pitch: Math.atan(s * across - c * along),
    roll: Math.atan(c * across + s * along),
  };
}
