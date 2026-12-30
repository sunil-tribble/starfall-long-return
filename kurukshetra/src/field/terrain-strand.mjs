import { estuary } from './terrain-fluvial.mjs';
import { parts } from './terrain-assembly.mjs';
import { sedge, marshWind } from './terrain-botany.mjs';
import { plantTraffic } from './terrain-woodland.mjs';

const T = globalThis.THREE;
const { cos, sin, min, PI } = Math;

// The broad, chipped cap and undercut edge read at battle height. Split the
// normals at each fracture so even the smaller flakes catch a rim of sun.
export function shale() {
  const outline = [
    [-0.99, -0.15],
    [-0.58, -0.82],
    [0.22, -0.78],
    [0.52, -0.41],
    [0.93, -0.29],
    [0.85, 0.31],
    [0.28, 0.96],
    [-0.71, 0.64],
  ];
  const xyz = [],
    rgb = [],
    uv = [],
    idx = [];
  const n = outline.length;
  for (const [r, y, shade] of [
    [1.04, -1.15, 0.19],
    [0.87, 0.39, 0.48],
    [1, 0.53, 0.94],
    [0.66, 0.86, 1.1],
  ]) {
    for (const [x, z] of outline) {
      const h = y - x * 0.16 + z * 0.12 + 0.12 * sin(x * 5 + z * 3 + 2.1 * y);
      const a = x * r + 0.12 * y + 0.048 * sin(8.1 * z + y);
      const b = z * r - 0.12 * x;
      const p = xyz.length / 3;
      xyz.push(a, h, b);
      uv.push(0.46 + 0.48 * a, 0.38 + 0.43 * b + 0.24 * h);
      rgb.push(shade * 0.93, shade, shade);
      if (p >= n) {
        const q = p % n === n - 1 ? p - n + 1 : p + 1;
        idx.push(p - n, p, q, q, q - n, p - n);
      }
    }
  }
  const tip = 4 * n;
  xyz.push(-0.08, 1.07, 0.15);
  uv.push(0.422, 0.704);
  rgb.push(0.83, 0.87, 0.88);
  for (let i = 0; i < n; i++) idx.push(tip, 3 * n + ((i + 1) % n), 3 * n + i);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

// A section of failed seawall. Two lengths of reinforcing steel emerge
// from the broken end and turn back into the silt. The channel in the cap
// stays exposed even where the lower half is buried in an eroded bank.
function revetment() {
  const b = parts();
  const rust = 0x9b5936,
    iron = 0x4a352d;
  b.box(-0.13, -0.043, 0, 0.71, 0.18, 0.27, 0x807b71);
  b.box(-0.18, 0.043, -0.067, 0.66, 0.048, 0.122, 0xb2aa91);
  b.box(-0.12, 0.041, 0.088, 0.72, 0.046, 0.073, 0x9a9078);
  b.box(0.18, -0.013, 0.04, 0.22, 0.118, 0.194, 0x83776c, -0.08, 0.39);
  b.box(-0.17, 0.049, 0.022, 0.59, 0.006, 0.045, 0x382d2a);
  b.box(-0.31, 0.07, -0.067, 0.057, 0.007, 0.114, 0xd69841);
  b.box(-0.22, 0.07, -0.067, 0.035, 0.007, 0.114, 0xd69841);
  b.rod([0.11, 0.025, -0.073], [0.43, 0.069, -0.103], 0.019, rust);
  b.rod([0.43, 0.069, -0.103], [0.57, -0.046, -0.061], 0.018, iron);
  b.rod([0.19, 0.031, 0.083], [0.49, 0.014, 0.071], 0.016, rust);
  return b.mesh();
}

// Surviving lift foundations on the union quay and the flooded outer
// levee. Positions, bearing and scale are in the survey's world tiles.
const lifts = {
  21: [[25.58, 42.23, 0.43, 1.01], [43.1, 37.9, -1.32, 0.8], [21, 33.8, 2.85, 0.92]],
  23: [[24.88, 43.19, 0.32, 0.88], [23.8, 31.4, 2.41, 0.84], [44.7, 19.2, -1.38, 0.95]],
};

const reeds = {
  7: 0xa5b854,
  8: 0x8ea66d,
  9: 0xbd7545,
  10: 0xdab948,
  11: 0x85aa6d,
  12: 0x819551,
  19: 0xd59d5a,
  21: 0x8eb278,
  22: 0x68ac88,
  23: 0xbab359,
  24: 0x96bf61,
};

export function strand(scene, mission, region, random, keep, stone) {
  const { patches, contact, bloom, clock } = region;
  const level = scene.userData.surfaceHeight;
  const built = [8, 11, 12, 20, 21, 23].includes(mission);
  const tawny = mission === 9 || mission === 19;
  const rock = tawny ? [0x945139, 0xc4865a, 0xe7ad71] : [0x798597, 0x8f8882, 0x948577];
  const grass =
    bloom &&
    patches(
      scene,
      sedge(),
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.86 }),
      16,
    );
  const lilies = bloom && patches(scene, bloom.geometry, bloom.material, 16);
  const wall =
    [8, 20, 21, 23].includes(mission) &&
    patches(
      scene,
      revetment(),
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.81,
        metalness: 0.12,
        map: region.maps[6],
        color: new T.Color(8, 9, 10),
        normalMap: region.maps[7],
        normalScale: new T.Vector2(0.68, 0.68),
      }),
      22,
    );
  const petals = mission === 10 ? 0xffd663 : tawny || mission === 22 ? 0xffa697 : 0xffe7b8;

  function bed(x, z, angle, size, lush) {
    // Cinder and shell fragments fan downslope from the first plate.
    // Keep the rigid caps low enough for a vehicle to cross the ford.
    const tangentX = cos(angle),
      tangentZ = sin(angle);
    const rubble = random() < (lush ? 0.51 : 0.94);
    if (wall && rubble && size > 0.32) {
      const w = 0.48 + size;
      // The intact end beds into the bank, with a slight lean seaward.
      const px = x + 0.31 * tangentZ + 0.39 * tangentX;
      const pz = z - 0.31 * tangentX + 0.39 * tangentZ;
      const y = level(px, pz);
      if (y < 0.174 && y > 0.089 && keep(px, pz, 0.62 * w)) {
        const chip = sin(x * 5.7 + z * 2.13);
        const yaw = -angle + 0.43 * chip + (cos(x * 3.48) < 0 ? PI : 0);
        wall.add(px, y - 0.023, pz, w, 0.96 + chip * 0.24, w, yaw, 0.25, chip > 0 ? 0xe4cab2 : 0xc3cdd5);
        contact.mark(px, pz, 0.53 * w, 0.73);
      }
    }
    if (rubble) {
      const count = 4 + Math.floor(random() * 4);
      const skew = random() < 0.5 ? 1 : -1;
      for (let k = 0; k < count; k++) {
        const d = k ? size * (0.76 + 0.29 * k + 0.53 * random()) : 0;
        const along = d * skew * cos(k * 2.4),
          across = d * (0.56 + 0.6 * sin(k * 2.4));
        const px = x + along * tangentX - across * tangentZ;
        const pz = z + along * tangentZ + across * tangentX;
        const w = k ? size * (0.13 + (0.47 + 0.53 * random()) / (k + 0.59)) : size;
        const y = level(px, pz);
        if (!keep(px, pz, w * 1.13) || (built && y > 0.18)) continue;
        const h = min(0.117, w * (0.35 + 0.32 * random()));
        const yaw = -angle + (random() - 0.5) * (k ? 1.42 : 0.47);
        const tint = y < 0.081 && !tawny ? 0x6d817f : rock[k % 3];
        stone.add(px, y - h * 0.24, pz, w, h, w * (0.49 + 0.31 * random()), yaw, 0, tint);
        contact.mark(px, pz, w * 1.24 + 0.042, 0.63);
      }
    }
    if (!lush) return;
    // One knot of shorter, paler outlying shoots around each mature root.
    // Keep the native lilies grouped among leaves on the dry side of the run.
    const flowering = random() < (built ? 0.054 : 0.15);
    const count = 5 + Math.floor(random() * 5);
    const width = 0.26 + random() * 0.26;
    const stalk = width * (0.83 + random() * 0.69);
    const color = random() < 0.32 ? 0x67986c : reeds[mission];
    for (let k = 0; k < count; k++) {
      const a = k * 2.4 + angle;
      const q = k / count;
      const along = (0.04 + 0.91 * q) * cos(a);
      const across = (0.08 + 0.49 * q) * sin(a) - (rubble ? 0.29 : 0.07);
      const px = x + along * tangentX - across * tangentZ;
      const pz = z + along * tangentZ + across * tangentX;
      const y = level(px, pz);
      const scale = (1 - q * 0.54) * (0.83 + 0.39 * random());
      const w = width * scale;
      if (y < 0.064 || (built && y > 0.173) || !keep(px, pz, w)) continue;
      const tint = k % 4 ? color : random() < 0.55 ? 0xc4ae68 : 0x719661;
      grass.add(px, y - 0.025, pz, w, stalk * scale, w * 0.93, a, 0, tint);
      contact.mark(px, pz, w * 0.98, 0.44);
      if (flowering && k < 3 && y > 0.103) {
        const h = min(0.5, 0.08 + stalk * scale * 0.92);
        lilies.add(px, y - 0.012, pz, w * 0.72, h, w * 0.69, -a, 0, petals);
      }
    }
  }

  // Cross the actual triangles supporting the vehicles. The local gradient
  // points inland and its perpendicular runs along the high-water mark.
  const step = built ? 1.01 : 0.84;
  function crossing(x, z, h, dx, dz) {
    const other = level(x + dx, z + dz);
    if ((h < 0.11) === (other < 0.11)) return;
    const t = (0.11 - h) / (other - h);
    x += t * dx;
    z += t * dz;
    if (!keep(x, z, 0.23)) return;
    const [shelter, seam] = region.surface(x, z);
    const exposed = random() > 0.44 + 0.53 * seam;
    if (exposed && !wall) return;
    const u = level(x + 0.31, z) - level(x - 0.31, z);
    const v = level(x, z + 0.31) - level(x, z - 0.31);
    const angle = Math.atan2(u, -v);
    if (exposed) {
      // The thin edge between concrete and a ford cannot support a full
      // bed. Let a few chips of aggregate spill out of the broken joint.
      const chips = 1 + Math.floor(3 * seam);
      for (let k = 0; k < chips; k++) {
        const a = 7.2 * x + 2.8 * z + k * 2.4;
        const px = x + 0.28 * cos(a),
          pz = z + 0.24 * sin(a);
        const y = level(px, pz),
          r = 0.09 + 0.053 * sin(3.4 * a);
        if (y > 0.174 || !keep(px, pz, r * 1.2)) continue;
        stone.add(px, y - 0.01, pz, r, r * 0.53, r * 0.76, a, 0, rock[2 - k]);
        contact.mark(px, pz, r * 1.72, 0.47);
      }
      return;
    }
    const drift = (random() - 0.5) * step * 0.6;
    const lush = grass && random() < 0.48 + 0.54 * shelter;
    bed(x + cos(angle) * drift, z + sin(angle) * drift, angle, 0.17 + 0.29 * random(), lush);
  }
  for (let x = -1.3; x < 65; x += step) {
    for (let z = -1.3; z < 65; z += step) {
      const h = level(x, z);
      crossing(x, z, h, step, 0);
      crossing(x, z, h, 0, step);
      if (!built && h > 0.18 && random() < 0.096 && keep(x, z, 0.59)) {
        bed(x, z, random() * PI, 0.19 + 0.32 * random(), grass && random() < 0.74);
      }
    }
  }
  const traffic = plantTraffic(scene);
  estuary(
    {
      scene,
      patches,
      maps: region.maps,
      mark: contact.mark,
      clock,
      mission,
      keep,
      grass,
      stone,
      lifts: lifts[mission],
      sites: region.sites.map(([x, z, r]) => [x, z, r, PI + 0.335]),
    },
    traffic,
  );
  stone.finish((mesh) => {
    mesh.name = 'Tidal shale';
  });
  if (wall)
    wall.finish((mesh) => {
      mesh.name = 'Fractured seawall';
    });
  if (grass) {
    const register = marshWind(clock, mission, traffic);
    grass.finish((mesh) => {
      mesh.name = 'Salt sedge';
      register(mesh);
    });
    lilies.finish(register);
  }
}
