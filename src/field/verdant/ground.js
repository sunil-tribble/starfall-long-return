// Entirely authored in code so the playable field never depends on a stock
// scan.  The maps combine several non-repeating geological frequencies with
// hand-tuned material palettes.  Keeping the source procedural makes the
// same materials available offline in the local Mac kit.
const T = globalThis.THREE;

// Weather and the ground share this uniform object.  Campaign weather and the
// director can fade rain without rebuilding any of the terrain materials.
export const groundRain = { value: 0 };

const clamp = (x) => Math.min(1, Math.max(0, x));
const fade = (x) => x * x * (3 - 2 * x);
const mix = (a, b, t) => a + (b - a) * t;

function hash(x, y, seed) {
  let n = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ seed;
  n = Math.imul(n ^ (n >>> 15), 2246822519);
  return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
}

// Each octave closes over a whole number of cells. Wrap the lattice before
// interpolation so even a displaced lookup has the same slope at both ends.
function sample(x, y, n, seed) {
  const a = (x - Math.floor(x)) * n,
    b = (y - Math.floor(y)) * n;
  const l = Math.floor(a),
    t = Math.floor(b);
  const u = fade(a - l),
    v = fade(b - t);
  const r = l + 1 === n ? 0 : l + 1,
    d = t + 1 === n ? 0 : t + 1;
  return mix(mix(hash(l, t, seed), hash(r, t, seed), u), mix(hash(l, d, seed), hash(r, d, seed), u), v);
}

function fbm(x, y, cells, seed, octaves = 4) {
  let sum = 0;
  let strength = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += strength * sample(x, y, cells, seed + i * 98317);
    total += strength;
    cells *= 2;
    strength *= 0.5;
  }
  return sum / total;
}

const turn = Math.PI * 2;
const joint = (x, y) => Math.max(Math.abs(((x * 8) % 1) - 0.5), Math.abs(((y * 8) % 1) - 0.5));

// Neighbors wrap on both axes. Reusing the baked relief avoids computing
// every octave of the same height five separate times per texel.
function normals(data, height, size, scale) {
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = x + y * size;
      const dx =
        scale * (height[((x + 1) & (size - 1)) + y * size] - height[((x - 1) & (size - 1)) + y * size]);
      const dy =
        scale * (height[x + ((y + 1) & (size - 1)) * size] - height[x + ((y - 1) & (size - 1)) * size]);
      const z = 1 / Math.sqrt(1 + dx * dx + dy * dy);
      set(data, 4 * i, bytes([0.5 - 0.5 * dx * z, 0.5 - 0.5 * dy * z, 0.5 + 0.5 * z]));
    }
}

function bytes(rgb, alpha = 1) {
  return [
    Math.round(clamp(rgb[0]) * 255),
    Math.round(clamp(rgb[1]) * 255),
    Math.round(clamp(rgb[2]) * 255),
    Math.round(clamp(alpha) * 255),
  ];
}

function texture(data, size, color) {
  const map = new T.DataTexture(data, size, size, T.RGBAFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.generateMipmaps = true;
  map.unpackAlignment = 1;
  if (color) map.encoding = T.sRGBEncoding;
  map.needsUpdate = true;
  return map;
}

function set(data, index, rgba) {
  data[index] = rgba[0];
  data[index + 1] = rgba[1];
  data[index + 2] = rgba[2];
  data[index + 3] = rgba[3];
}

// A bank of angular flakes sorted by the current. Each fan thins into grit.
// Spare alpha in the mineral mask holds a signed profile around 128 so a
// single filtered read gives both the recessed skirt and the exposed face.
function scree(data, size) {
  let seed = 703;
  const draw = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const scale = size / 512;
  for (let fan = 0; fan < 98; fan++) {
    const cx = size * draw(),
      cy = size * draw();
    const bend = (draw() - 0.5) * 1.2;
    const width = 0.48 + 0.7 * draw();
    for (let j = 0; j < 31; j++) {
      const t = j / 31;
      const x = cx + t * scale * (18 + 66 * draw());
      const y = cy + t * scale * (24 * bend + 37 * (draw() - 0.5));
      const a = bend + 1.65 * (draw() - 0.5);
      const u = Math.cos(a),
        v = Math.sin(a);
      const w = scale * (0.76 + width * (1 - t) ** 3 * (1.6 + 6.8 * draw()));
      const h = w * (0.38 + 0.52 * draw());
      const b = 1.85 * w,
        lift = 0.58 + 0.4 * draw();
      for (let py = Math.floor(y - b); py <= y + b; py++)
        for (let px = Math.floor(x - b); px <= x + b; px++) {
          const s = ((px - x) * u + (py - y) * v) / w;
          const r = ((py - y) * u - (px - x) * v) / h;
          const d = Math.max(Math.abs(s), Math.abs(r), 0.78 * Math.abs(s + r), 0.72 * Math.abs(r - s));
          if (d >= 1.42) continue;
          const k = 4 * ((px & (size - 1)) + size * (py & (size - 1))) + 3;
          const face = lift * clamp((1.06 - d) * 4.8) * (0.84 + 0.22 * s);
          const level = 128 + 123 * face - 95 * clamp(1 - Math.abs(d - 1.03) * 2.6);
          data[k] = level < 128 && data[k] <= 128 ? Math.min(data[k], level) : Math.max(data[k], level);
        }
    }
  }
}

// Angular chert and small voids left where a stone pulled free. Embed the
// faces in the mortar profile so even a grazing close-up can resolve a
// polished top, a porous rim and a shadowed socket from one filtered read.
function castAggregate(data, size) {
  const scale = size / 512;
  for (let i = 0; i < 6100; i++) {
    const x = hash(i, 0, 439) * size - 0.5, y = hash(i, 1, 439) * size - 0.5;
    const a = turn * hash(i, 2, 439);
    const c = Math.cos(a), s = Math.sin(a);
    const w = scale * (0.93 + 2.65 * hash(i, 3, 439) ** 2);
    const h = w * (0.48 + 0.48 * hash(i, 4, 439));
    const pit = hash(i, 5, 439) < 0.36;
    const level = pit ? 22 : 205 + 37 * hash(i, 6, 439);
    const span = 1.48 * w;
    for (let j = Math.floor(y - span); j <= y + span; j++)
      for (let k = Math.floor(x - span); k <= x + span; k++) {
        const u = ((k - x) * c + (j - y) * s) / w;
        const v = ((j - y) * c - (k - x) * s) / h;
        const r = Math.max(Math.abs(u), Math.abs(v), Math.abs(u + 0.68 * v) - 0.23, v - 0.6 * u);
        if (r > 1.18) continue;
        const p = 4 * ((k & (size - 1)) + size * (j & (size - 1))) + 3;
        const face = mix(level + 18 * u, pit ? 176 : 65, clamp(4 * (r - 0.71)));
        data[p] = mix(data[p], face, clamp(4 * (1.18 - r)));
      }
  }
}

// The ten-map order intentionally mirrors the former terrain slots so all
// existing materials, geography and mission shaders receive authored PBR
// input without a compatibility layer.
export function createGroundMaps(renderer) {
  const maxTextureSize = renderer?.capabilities?.maxTextureSize ?? 2048;
  const size = maxTextureSize >= 4096 ? 512 : 256;
  const maps = Array.from({ length: 10 }, () => new Uint8Array(size * size * 4));
  const heights = Array.from({ length: 4 }, () => new Float32Array(size * size));
  const step = 1 / size;
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      // Texel centers straddle a wrap symmetrically, including deck joints
      // narrower than two pixels in the reduced-resolution material kit.
      const x = (i + 0.5) * step;
      const y = (j + 0.5) * step;
      const k = j * size + i;
      const at = 4 * k;
      const broad = fbm(x, y, 3, 701);
      const warm = fbm(x, y, 4, 702, 3);
      const wet = fbm(x, y, 5, 703, 3);
      const u = x + (broad - 0.5) * 0.117;
      const v = y + (warm - 0.5) * 0.096;
      const stone = fbm(u, v, 7, 17, 3);
      const ridge = 1 - Math.abs(2 * stone - 1);
      const vein = Math.abs(Math.sin(turn * (3 * u + v + wet * 0.94)));
      const mica = fbm(u, v, 56, 109, 2);
      const rock = (heights[0][k] =
        0.45 * ridge + 0.3 * fbm(u, v, 13, 311, 3) + 0.13 * mica - 0.13 * clamp((vein - 0.92) * 12));
      const oxide = clamp((fbm(u, v, 6, 43, 3) - 0.63) * 3.2);
      // Alpha stays linear in the sRGB maps. Reuse each baked height in
      // the basin's combined relief, leaving tangent normals for props.
      set(
        maps[0],
        at,
        bytes([
          0.053 + rock * 0.115 + oxide * 0.105,
          0.074 + rock * 0.14 + oxide * 0.034,
          0.102 + rock * 0.175 + mica * 0.041,
        ], rock),
      );

      const sediment = (heights[1][k] =
        0.49 * fbm(x, y, 4, 91) +
        0.26 * fbm(u, v, 20, 211, 3) +
        0.115 * Math.sin(turn * (6 * u + v + broad * 0.76)) +
        0.05 * mica);
      const salt = clamp((fbm(u, v, 6, 67, 3) - 0.72) * 4.5);
      const soil = [
        0.16 + sediment * 0.22 + warm * 0.08 + salt * 0.22,
        0.108 + sediment * 0.16 + warm * 0.052 + salt * 0.2,
        0.068 + sediment * 0.092 + salt * 0.17,
      ];
      set(maps[2], at, bytes(soil, sediment));

      const leaf = (heights[2][k] =
        0.48 * fbm(u, v, 7, 181) +
        0.24 * fbm(u, v, 35, 9, 2) +
        0.045 * (1 + Math.sin(turn * (4 * u - 3 * v))));
      const chlorophyll = clamp(0.18 + leaf * 0.87 + (wet - 0.48) * 0.33);
      const amber = clamp((warm - 0.64) * 4);
      set(
        maps[4],
        at,
        bytes([
          0.035 + chlorophyll * 0.16 + amber * 0.16,
          0.088 + chlorophyll * 0.36 - amber * 0.06,
          0.041 + chlorophyll * 0.135,
        ], leaf),
      );

      const strata = (heights[3][k] =
        0.43 * fbm(u, v, 6, 47) +
        0.17 * (1 + Math.sin(turn * (5 * y + broad * 0.92))) +
        0.15 * fbm(u, v, 42, 29, 2));
      const layer = 0.5 + 0.5 * Math.sin(turn * (7 * y + broad * 1.2 + x));
      const lichen = clamp((wet - 0.67) * 3);
      set(
        maps[6],
        at,
        bytes([
          0.12 + strata * 0.29 + layer * 0.09 + lichen * 0.03,
          0.105 + strata * 0.23 + layer * 0.075 + lichen * 0.12,
          0.082 + strata * 0.17 + layer * 0.045 + lichen * 0.045,
        ]),
      );

      const fissure = Math.abs(Math.sin(turn * (5 * u + 2 * v + 1.6 * wet)));
      const basalt =
        0.43 * (1 - Math.abs(2 * fbm(u, v, 4, 201, 3) - 1)) +
        0.2 * fbm(u, v, 31, 281, 2) -
        0.26 * clamp((fissure - 0.94) * 16);
      const fracture = clamp((fbm(u, v, 17, 503, 2) - 0.69) * 4.5);
      // R drives mineral veins, G carries chipped-edge roughness and B
      // offsets the mineral mix.  Existing shader code turns those into rust,
      // cracks, lava lines and embedded crystals as appropriate per map.
      set(
        maps[8],
        at,
        bytes(
          [
            0.12 + basalt * 0.44 + fracture * 0.29,
            0.085 + basalt * 0.56,
            0.065 + wet * 0.22 + (1 - basalt) * 0.14,
          ],
          128 / 255,
        ),
      );

      const seam = joint(x, y);
      const deck =
        0.42 * fbm(u, v, 11, 437, 3) + 0.19 * fbm(x, y, 64, 15, 2) - 0.23 * (1 - clamp((seam - 0.435) * 21));
      const worn = clamp((wet - 0.58) * 2.7);
      // The exposed aggregate belongs to the casting, separate from the
      // pigment in RGB. Mip filtering dissolves the pores at campaign scale.
      const pore = hash(i, j, 17);
      const aggregate = 0.481 + 0.39 * (pore - 0.5) + 0.67 * (mica - 0.5) - (pore < 0.056 ? 0.17 : 0);
      set(
        maps[9],
        at,
        bytes(
          [
            0.105 + deck * 0.18 + worn * 0.07,
            0.16 + deck * 0.38 + worn * 0.21 - clamp((seam - 0.44) * 28) * 0.13,
            0.18 + deck * 0.2 + worn * 0.12,
          ],
          aggregate,
        ),
      );
    }
  scree(maps[8], size);
  castAggregate(maps[9], size);
  [6.6, 5.8, 4.9, 7.1].forEach((scale, i) =>
    normals(maps[2 * i + 1], heights[i], size, (scale * size) / 512),
  );
  // 8 and 9 are shader masks (mineral/plate data), not display albedo. Do
  // not sRGB-decode them or their calibrated crack and puddle thresholds shift.
  return maps.map((data, index) =>
    texture(data, size, index === 0 || index === 2 || index === 4 || index === 6),
  );
}

// RG stores wave slope, B the eroded stone grain and A the crest height.
// Wrapping the lattice before interpolation and the gradient after baking
// keeps opposite edges continuous as wind moves the surface past the bank.
export function createShoreMap() {
  const size = 512;
  const heights = new Float32Array(size * size);
  const data = new Uint8Array(4 * heights.length);
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / size,
        y = (j + 0.5) / size,
        k = i + j * size;
      const drift = sample(x, y, 8, 492) - 0.5;
      const u = x + drift * 0.034;
      const v = y + sample(x, y, 16, 338) * 0.017;
      heights[k] = 0.56 * sample(u, v, 16, 142) + 0.29 * sample(u, v, 32, 272) + 0.15 * sample(u, v, 64, 39);
      const stones = sample(u, v, 32, 511) - 0.5;
      const grain = sample(x, y, 128, 802) - 0.5;
      const silt = hash(i, j, 28) - 0.5;
      data[4 * k + 2] = clamp(0.5 + 0.45 * stones + 0.49 * grain + 0.36 * silt) * 255;
      data[4 * k + 3] = heights[k] * 255;
    }
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const k = i + j * size;
      const dx = heights[((i - 1) & (size - 1)) + j * size] - heights[((i + 1) & (size - 1)) + j * size];
      const dy = heights[i + ((j - 1) & (size - 1)) * size] - heights[i + ((j + 1) & (size - 1)) * size];
      data[4 * k] = clamp(0.5 + 5.7 * dx) * 255;
      data[4 * k + 1] = clamp(0.5 + 5.7 * dy) * 255;
    }
  return texture(data, size, false);
}

// A tide leaves fans of gravel behind the retreating, rippled water.
// Bake the signed stone profiles and branching cracks once per field so
// the shader can filter all four layers with a single anisotropic read.
export function washMap(material) {
  const size = 1024;
  const data = new Uint8Array(size * size * 4);
  const at = (i, j) => 4 * ((i & (size - 1)) + (j & (size - 1)) * size);
  let seed = 18457;
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  // Sediment tongues and oblique ripples. Use integer windings through
  // the lattice so even the narrow slip faces cross the wrap continuously.
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const k = at(i, j);
      const x = i / size, y = j / size;
      const a = sample(x, y, 7, 609) - 0.5;
      const b = sample(x, y, 19, 719) - 0.5;
      const g = sample(x, y, 64, 881) - 0.5;
      const u = x + 0.08 * a + 0.025 * b + 0.006 * g;
      const v = y + 0.036 * b + 0.012 * g;
      const flow = sample(u + v, v, 5, 718) - 0.5;
      const ridge = Math.abs(sample(u, v, 22, 157) - 0.5);
      const tilt = 11 * x - 49 * y + 3.2 * a + 1.3 * b + 0.19 * g;
      const face = Math.abs(tilt - Math.floor(tilt) - 0.5);
      data[k] = 255 * clamp(0.5 + 0.68 * flow + 0.39 * a + 0.36 * b + 0.24 * g + 0.26 * (ridge - 0.18));
      data[k + 1] = 128;
      data[k + 3] = 255 * clamp(0.33 + 1.9 * face ** 3 + 0.21 * g + 0.24 * b + ridge * 0.29);
    }

  // Tapered offshoots break away from the main split. A crushed shoulder
  // around the dark center doubles as exposed aggregate in the material.
  function split(x, y, angle, span, width) {
    const heading = angle;
    for (let i = 0; i < span; i++) {
      if (i % 7 === 0) angle = heading + 1.43 * (next() - 0.5);
      x += Math.cos(angle) + next() - 0.5;
      y += Math.sin(angle) + next() - 0.5;
      const w = width * (1.09 - i / span) * (0.65 + 0.75 * next());
      const radius = Math.ceil(2.7 * w);
      for (let j = -radius; j <= radius; j++)
        for (let l = -radius; l <= radius; l++) {
          const k = at(Math.floor(x) + l, Math.floor(y) + j) + 2;
          const dist = (l * l + j * j) / (w * w);
          data[k] = Math.max(data[k], 255 / (1 + 1.9 * dist));
        }
      if (span > 85 && next() < 0.022) split(x, y, heading + (next() > 0.5 ? 1 : -1), 19 + next() * 64, 1.3);
    }
  }
  for (let i = 0; i < 42; i++) split(next() * size, next() * size, turn * next(), 81 + 198 * next(), 1.5 + 2 * next());

  // Neighbouring stones shelter one another. Each profile has an occluded
  // foot, a sheared face and a thin crest above it, independent of sunlight.
  for (let i = 0; i < 430; i++) {
    const x = next() * size, y = next() * size, angle = next() * turn;
    const scale = 0.34 + 0.84 * next();
    for (let j = 0; j < 47; j++) {
      const f = j / 47;
      const a = angle + (next() - 0.5) * 2.41;
      const r = f * (22 + 94 * next());
      const cx = x + r * Math.cos(a), cy = y + r * Math.sin(a);
      const w = 0.8 + scale * (1 - f) ** 3 * (1 + 12 * next());
      const h = w * (0.38 + 0.47 * next());
      const tilt = angle + next() * 1.72;
      const c = Math.cos(tilt), s = Math.sin(tilt);
      const lift = 0.45 + next() * 0.54;
      const bound = Math.ceil(1.55 * w);
      for (let py = Math.floor(cy) - bound; py <= cy + bound; py++)
        for (let px = Math.floor(cx) - bound; px <= cx + bound; px++) {
          const u = ((px - cx) * c + (py - cy) * s) / w;
          const v = ((py - cy) * c - (px - cx) * s) / h;
          const d = Math.max(Math.abs(u), Math.abs(v), 0.76 * Math.abs(v + u), 0.68 * Math.abs(u - v));
          if (d > 1.45) continue;
          const k = at(px, py) + 1;
          const rock = lift * clamp((1.03 - d) * 5) * (0.8 + 0.24 * u + 0.19 * v);
          const foot = clamp(1 - Math.abs(d - 1.02) * 2.4);
          const value = 128 + Math.round(121 * rock - 111 * foot);
          data[k] = value < 128 && data[k] <= 128 ? Math.min(value, data[k]) : Math.max(value, data[k]);
        }
    }
  }
  const map = texture(data, size, false);
  map.anisotropy = 4;
  material.addEventListener('dispose', () => map.dispose());
  return map;
}
