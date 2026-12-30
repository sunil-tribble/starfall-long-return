import { apronOwner } from './apron.mjs';
import { airborne } from '../armada/catalog.mjs';
import { parts } from './terrain-assembly.mjs';
import { marshWind } from './terrain-botany.mjs';
import { apronEdge } from './coast.mjs';
import { curve } from './terrain-road.mjs';
import { onQuay } from './verdant/quay.mjs';
import { optic, pilotLight } from './verdant/harbor.mjs';

const T = globalThis.THREE;
const { sin, cos, PI, hypot, min, max } = Math;
const lantern = [0.66, 1.63, 0.233];

function cable(b, a, c, sag, radius, color) {
  let last = a;
  for (let j = 1; j <= 6; j++) {
    const t = j / 6;
    const next = a.map((v, i) => v + (c[i] - v) * t - (i === 1 ? sag * t * (1 - t) : 0));
    b.rod(last, next, radius, color);
    last = next;
  }
}

// Cut each end across the grain. Keep shared corners coincident on the
// separate box faces so the splintered silhouette also works in shadow.
function board(b, x, y, z, length, height, width, color, yaw, seed, split) {
  const geo = new T.BoxGeometry(length, height, width, 1, 1, 5);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const end = Math.sign(p.getX(i));
    const k = Math.round(5 * (p.getZ(i) / width + 0.5));
    const chip = 0.012 * (1 + sin(seed + k * 7.7 + end)) +
      (split === end ? [0.13, 0.021, 0.27, 0.087, 0.19, 0.043][k] * length : 0);
    p.setX(i, end * (length * 0.5 - chip));
    p.setY(i, p.getY(i) - (k === 0 || k === 5 ? 0.013 : 0.003 * cos(k + seed)));
  }
  geo.computeVertexNormals();
  b.part(geo.rotateY(yaw), color, x, y, z);
  // Tapered checks open at the weather end. Pale heartwood borders
  // the dark fissures, with a different runout on each board.
  for (let i = 0; i < 3; i++) {
    const a = split || (i === 1 ? -1 : 1);
    const u = a * length * (split ? 0.19 : 0.43);
    const v = width * (i - 1) * 0.18;
    const run = a * length * (0.23 + 0.145 * (1 + cos(seed * 3 + i)));
    const w = width * (i === 0 ? 0.11 : 0.066);
    const cut = new T.BufferGeometry();
    cut.setAttribute('position', new T.Float32BufferAttribute([
      u, 0, v - a * w, u - run, 0.003, v * 0.72, u, 0, v + a * w,
    ], 3));
    cut.computeVertexNormals();
    b.part(cut.rotateY(yaw), i === 0 ? 0xe0b785 : 0x472f21, x, y + height * 0.5 + 0.004, z);
  }
}

// Little rope ferries used to work the short crossings between pads.
// The headstock, bollards, parted painter and old tyre fenders all share
// a single indexed draw. The +z face looks out into the channel.
function landing() {
  const b = parts();
  const tar = 0x272629,
    rust = 0xad5332,
    wood = 0x8b6a4c,
    end = 0xb1946f,
    yellow = 0xf7ae37,
    cream = 0xffeaba,
    steel = 0x566272;
  for (const side of [-1, 1]) {
    b.box(side * 0.48, 0.093, -0.08, 0.139, 0.183, 1.68, 0x463932);
    for (const edge of [-1, 1]) {
      const x = side * 0.716,
        z = edge * 0.533;
      const h = edge > 0 ? 0.61 : 0.37;
      b.tube(x, h / 2 - 0.16, z, 0.082, h + 0.32, 0x654637, 0.078, 8);
      b.tube(x, h, z, 0.09, 0.035, end, 0.09, 8);
      b.part(new T.CylinderGeometry(0.087, 0.087, 0.063, 8, 1, true), tar, x, h - 0.073, z);
      if (edge > 0) b.part(new T.CylinderGeometry(0.085, 0.085, 0.055, 8, 1, true), cream, x, h - 0.132, z);
    }
    const x = side * 0.461;
    b.part(new T.TorusGeometry(0.142, 0.053, 5, 12).rotateX(-0.19), tar, x, 0.133, 0.76);
    b.rod([x - 0.093, 0.252, 0.572], [x - 0.019, 0.248, 0.781], 0.016, wood);
    b.rod([x + 0.069, 0.252, 0.573], [x + 0.009, 0.248, 0.781], 0.016, wood);
  }
  b.box(0, 0.128, 0.628, 1.61, 0.148, 0.126, 0x52352a);
  for (let j = 0; j < 11; j++) {
    const split = j === 0 || j === 7 ? 1 : j === 9 ? -1 : 0;
    const z = 0.589 - j * 0.131;
    const yaw = j === 0 ? 0.048 : 0.008 * sin(2.1 * j);
    board(b, 0.019 * cos(4.7 * j), 0.192 + 0.007 * sin(2.6 * j), z,
      1.35 + 0.04 * cos(j * 2), 0.084, 0.122,
      [0xae8358, 0xb79d79, 0x735542, 0x977456, 0x886c53][j % 5], yaw, j, split);
    for (const side of [-1, 1]) {
      if (side !== split)
        b.part(new T.PlaneGeometry(0.029, 0.029).rotateX(-PI / 2).rotateY(1.2 * j),
          tar, side * 0.48, 0.239 + 0.007 * sin(2.6 * j), z - side * 0.48 * yaw);
    }
  }
  // Geared hauling drum and brake wheel.
  b.box(-0.231, 0.266, -0.078, 0.686, 0.12, 0.509, tar);
  b.rod([-0.486, 0.487, -0.069], [0.094, 0.487, -0.069], 0.148, 0x48362d);
  for (const x of [-0.48, -0.41, -0.084, -0.02]) {
    b.rod([x, 0.487, -0.069], [x + 0.039, 0.487, -0.069], 0.213, x === -0.48 || x === -0.02 ? rust : steel);
    b.box(x, 0.38, -0.058, 0.051, 0.205, 0.28, steel);
  }
  for (let j = 0; j < 5; j++) {
    const x = -0.36 + j * 0.054;
    b.part(
      new T.CylinderGeometry(0.155, 0.155, 0.036, 7, 1, true).rotateZ(PI / 2),
      j % 2 ? 0x766054 : wood,
      x + 0.018,
      0.487,
      -0.069,
    );
  }
  b.part(new T.TorusGeometry(0.132, 0.019, 4, 10).rotateY(PI / 2), yellow, 0.123, 0.487, -0.069);
  b.box(0.123, 0.487, -0.069, 0.028, 0.269, 0.029, rust);
  // Water gauge and hooded storm light. Pitch-dark piling below the
  // usual tide line, cream index marks above it.
  b.box(0.66, 0.624, 0.235, 0.143, 1.86, 0.133, 0x503f33);
  b.box(0.66, 1.122, 0.235, 0.152, 0.633, 0.145, rust);
  for (const y of [0.88, 1.26]) b.box(0.66, y, 0.235, 0.155, 0.121, 0.15, cream);
  b.box(0.66, 1.516, 0.234, 0.24, 0.088, 0.208, tar);
  b.tube(...lantern, 0.081, 0.163, -0xffb443, 0.081, 8);
  b.tube(0.66, 1.735, 0.233, 0.13, 0.071, tar, 0.071, 8);
  b.box(0.66, 1.34, 0.228, 0.596, 0.068, 0.083, wood);
  for (const x of [0.418, 0.531, 0.87]) b.box(x, 1.379, 0.228, 0.027, 0.024, 0.039, steel);
  b.box(0.66, 0.967, 0.306, 0.101, 0.718, 0.016, 0x111c22);
  for (let i = 0; i < 9; i++)
    b.box(0.64, 0.655 + 0.071 * i, 0.319, 0.064, 0.026, 0.013, i % 2 ? end : cream);
  b.rod([0.66, 0.945, 0.237], [0.41, 1.34, 0.237], 0.025, wood);
  // Loose cables hang with a sag between the piles.
  for (const [a, c] of [
    [
      [-0.716, 0.51, 0.533],
      [0.66, 1.34, 0.228],
    ],
    [
      [0.66, 0.943, 0.228],
      [0.716, 0.31, -0.533],
    ],
  ]) {
    cable(b, a, c, 0.73, 0.012, tar);
  }
  b.box(0.337, 0.407, -0.315, 0.341, 0.364, 0.445, 0x95734a);
  b.box(0.337, 0.586, -0.315, 0.359, 0.071, 0.467, 0xc6934d);
  for (const x of [0.24, 0.437]) b.box(x, 0.424, -0.315, 0.039, 0.412, 0.473, tar);
  return b.mesh();
}

// Split sleepers with a corroded cable strap. The low tips are sunk
// into the wrack so diagonal cuts in the bank cannot leave floating ends.
function driftwood() {
  const b = parts();
  board(b, 0, -0.014, 0, 1.29, 0.241, 0.209, 0xac7b51, 0, 3, 1);
  board(b, 0.11, -0.024, 0.198, 0.88, 0.194, 0.123, 0xd0a977, -0.29, 2, -1);
  board(b, -0.11, -0.041, -0.196, 0.81, 0.181, 0.109, 0x876046, -0.22, 7, 1);
  b.box(-0.386, 0.024, 0, 0.091, 0.188, 0.221, 0x683d2b);
  b.box(-0.386, 0.119, 0.022, 0.044, 0.018, 0.048, 0xbc7945);
  return b.mesh();
}

// A sealed battery pack, coiled hose and ceramic transfer canisters ride
// a forklift skid. The runners extend into the sloped embankment.
function freight() {
  const b = parts();
  const rubber = 0x1c2123, zinc = 0x98a0a1, strap = 0xe3a644;
  for (const x of [-0.45, 0.45]) b.box(x, 0.006, 0, 0.12, 0.19, 0.79, 0x48352a);
  b.box(0, 0.106, 0, 1.24, 0.069, 0.84, 0x735644);
  b.box(-0.223, 0.331, 0.025, 0.726, 0.394, 0.664, 0x40535b);
  b.box(-0.223, 0.544, 0.025, 0.75, 0.071, 0.688, 0x667d80);
  for (const x of [-0.48, 0.03]) {
    b.box(x, 0.369, 0.025, 0.056, 0.475, 0.707, rubber);
    b.box(x, 0.387, 0.025, 0.033, 0.45, 0.718, strap);
    b.box(x, 0.411, 0.025, 0.088, 0.08, 0.734, zinc);
  }
  for (const s of [-1, 1]) {
    b.box(-0.225, 0.34, 0.025 + 0.333 * s, 0.239, 0.121, 0.013, 0xe0d7bf);
    b.tube(0.365, 0.342, s * 0.197, 0.184, 0.403, s < 0 ? 0xa33e26 : 0xdcb78b, 0.179, 10);
    for (const y of [0.189, 0.474])
      b.part(new T.CylinderGeometry(0.188, 0.188, 0.033, 10, 1, true), rubber, 0.365, y, s * 0.197);
    b.tube(0.429, 0.55, s * 0.161, 0.039, 0.027, zinc, 0.039, 6);
    b.part(new T.TorusGeometry(0.158, 0.023, 5, 14).rotateX(1.58), rubber, -0.24, 0.63 + s * 0.022, 0);
  }
  return b.mesh();
}

// A salt-water lift abandoned after the intake failed. The shed has
// folded over its flywheel, leaving the header tank and riser exposed.
function pumpWreck() {
  const b = parts();
  const tar = 0x242524, iron = 0x465152, enamel = 0x678181, oxide = 0x9f4827,
    brass = 0xc98943, chalk = 0xe1c995;
  b.box(-0.15, -0.066, 0, 2.07, 0.44, 1.12, 0x716653);
  b.box(0.96, -0.078, -0.07, 0.61, 0.33, 0.98, 0x817361, -0.13, 0.16);
  b.box(-0.18, 0.157, 0, 1.96, 0.099, 1.03, iron);
  // Riveted header tank, collar bands, filler neck and inspection hatch.
  const x = -0.61, z = -0.06;
  b.tube(x, 0.77, z, 0.462, 1.16, enamel, 0.462, 12);
  for (const y of [0.27, 0.61, 1.17, 1.34])
    b.part(new T.CylinderGeometry(0.479, 0.479, 0.054, 12, 1, true), y === 0.61 ? oxide : iron, x, y, z);
  b.tube(x, 1.385, z, 0.49, 0.11, 0x829391, 0.30, 12);
  b.tube(x, 1.46, z, 0.18, 0.09, tar, 0.18, 10);
  b.tube(x, 1.51, z, 0.20, 0.035, oxide, 0.20, 10);
  b.rod([x, 0.88, 0.37], [x, 0.88, 0.46], 0.192, iron);
  b.rod([x, 0.88, 0.46], [x, 0.88, 0.49], 0.144, tar);
  b.box(x, 0.88, 0.50, 0.21, 0.039, 0.04, brass, 0.39);
  for (const u of [-0.33, -0.12]) b.box(u, 0.8, 0.41, 0.038, 1.24, 0.038, oxide);
  for (let i = 0; i < 7; i++) b.box(-0.225, 0.31 + 0.174 * i, 0.41, 0.23, 0.026, 0.032, brass);
  b.rod([-1.04, 0.07, -0.33], [-1.04, 1.91, -0.33], 0.102, oxide);
  b.tube(-1.04, 1.94, -0.33, 0.143, 0.075, tar, 0.143, 8);
  b.tube(-1.04, 1.64, -0.33, 0.108, 0.124, chalk, 0.108, 8);
  b.rod([-1.04, 1.29, -0.33], [-0.75, 1.29, -0.33], 0.078, iron);
  b.rod([-0.84, 0.45, 0.39], [-1.23, 0.45, 0.39], 0.079, brass);
  b.rod([-1.23, 0.45, 0.39], [-1.23, -0.23, 0.39], 0.085, oxide);
  // The upper sheeting has slipped off two broken uprights.
  for (const side of [-1, 1]) {
    b.box(-0.024, 0.67, side * 0.415, 0.064, 1.02, 0.068, iron);
    b.box(0.91, 0.28, side * 0.415, 0.076, 0.47, 0.068, oxide, 0.21);
    b.box(0.49, 0.82, side * 0.415, 1.35, 0.091, 0.071, tar, -0.58);
  }
  for (let j = 0; j < 8; j++) {
    if (j === 2 || j === 6) continue;
    const u = 0.48 + 0.083 * cos(7 * j);
    b.box(u, 0.89 - (u - 0.49) * 0.655, 0.49 - j * 0.14, 1.36, 0.051, 0.135,
      [0x93492c, 0x6c5a48, 0xb65f37, 0x8c7561][j % 4], -0.58);
  }
  b.part(new T.TorusGeometry(0.251, 0.052, 5, 14), oxide, 0.33, 0.51, 0.33);
  b.rod([0.33, 0.51, -0.21], [0.33, 0.51, 0.41], 0.088, iron);
  for (let j = 0; j < 3; j++) b.box(0.33, 0.51, 0.33, 0.49, 0.037, 0.038, brass, j * PI / 3);
  b.box(1.24, 0.39, -0.31, 0.103, 1.47, 0.101, 0x5c402e, -0.079);
  b.box(1.29, 1.038, -0.31, 0.107, 0.11, 0.108, chalk, -0.079);
  cable(b, [-1.04, 1.79, -0.33], [1.29, 1.08, -0.31], 1.46, 0.023, tar);
  cable(b, [-0.02, 1.15, 0.41], [1.16, 0.17, 0.49], 1.68, 0.019, tar);
  b.box(1.15, 0.08, 0.49, 0.135, 0.52, 0.113, iron, 0.19);
  // Free end of the delivery line has pulled the front curb loose.
  b.rod([-0.91, 0.11, 0.87], [0.56, 0.21, 0.69], 0.094, oxide);
  for (const u of [-0.85, 0.24, 0.49])
    b.rod([u, 0.17 + u * 0.068, 0.76 - u * 0.122],
      [u + 0.05, 0.174 + u * 0.068, 0.754 - u * 0.122], 0.122, iron);
  b.box(-0.35, -0.047, 0.69, 0.88, 0.22, 0.26, 0x84776a, -0.04, -0.2);
  b.box(0.36, 0.01, 0.81, 0.46, 0.21, 0.25, 0x877968, 0.18, 0.43);
  b.box(0.59, 0.022, 0.96, 0.37, 0.18, 0.16, 0x6f684d, 0.08, -0.21);
  for (let j = 0; j < 4; j++)
    b.box(0.76, 0.21 + 0.022 * j, 0.67 + j * 0.049, 0.53 + j * 0.03, 0.035, 0.064,
      j % 2 ? brass : 0x755539, -0.46, 0.13 * j);
  return b.mesh();
}

function ferryMaterial(map, shore) {
  const mat = new T.MeshStandardMaterial({
    map,
    transparent: true,
    vertexColors: true,
    roughness: 0.74,
    metalness: 0.16,
  });
  mat.onBeforeCompile = (sh) => {
    // The tide line belongs to the water, not the origin of each assembly.
    sh.uniforms.highWater = { value: shore };
    sh.vertexShader =
      'uniform float highWater; attribute float lamp; varying vec3 pier;\n' +
      sh.vertexShader.replace('#include <color_vertex>', 'vColor=color;').replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      pier=vec3(lamp,(instanceMatrix*vec4(position,1.)).y-highWater,instanceColor.r);
    `,
      );
    sh.fragmentShader =
      'varying vec3 pier;\n' +
      sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      if(pier.z<=.001)discard;
      diffuseColor.a=smoothstep(0.,1.,pier.z);
      vec4 flecks=texture2D(map,vUv);
      float fibre=texture2D(map,vUv*vec2(.39,2.44)).a;
      float salt=smoothstep(.64,.88,flecks.a+.33*(fibre-.5));
      diffuseColor.rgb*=clamp(.03+.83*flecks.g+.52*flecks.a+.67*fibre,.28,1.38);
      diffuseColor.rgb+=vec3(.14,.13,.10)*salt;
      diffuseColor.rgb*=mix(vec3(.17,.22,.23),vec3(1.),smoothstep(-.015,.124,pier.y+.051*(flecks.g-.5)));
    `,
        )
        .replace(
          '#include <color_fragment>',
          `
      diffuseColor.rgb*=vColor.rgb;
      totalEmissiveRadiance+=diffuseColor.rgb*pier.x*2.8;
    `,
        );
  };
  return mat;
}

// High, split palm leaves curve up to the midrib, then down over the
// shoreline. Cut the pinnae in geometry for open silhouettes in shadow too.
function palm() {
  const xyz = [],
    rgb = [],
    uv = [],
    idx = [];
  function vertex(x, y, z, r, g, b) {
    xyz.push(x, y, z);
    rgb.push(r, g, b);
    uv.push(0.7 * x - 0.42 * z, 0.59 * z + 0.87 * y);
    return xyz.length / 3 - 1;
  }
  const trunk = (t) => 0.188 * t * t - 0.05 * t;
  for (let j = 0; j <= 8; j++) {
    const y = j === 0 ? -0.22 : j * 0.085,
      radius = [0.088, 0.073, 0.051, 0.041, 0.038, 0.036, 0.034, 0.061, 0.043][j];
    for (let k = 0; k < 7; k++) {
      const angle = (k * PI * 2) / 7,
        v = (j < 2 ? 0.19 : 0.57 + 0.17 * sin(j * 4.3)) * (1 + 0.23 * cos(angle));
      const i = vertex(
        trunk(y / 0.68) + cos(angle) * radius,
        y,
        sin(angle) * radius,
        v * 1.27,
        v * 0.53,
        v * 0.29,
      );
      const q = k === 6 ? i - 6 : i + 1;
      if (j) idx.push(i - 7, i, q, q, q - 7, i - 7);
    }
  }
  for (let j = 0; j < 14; j++) {
    const a = j * 2.39996 + 0.13 * sin(j * 4.7),
      dx = cos(a),
      dz = sin(a),
      tier = j / 13;
    const reach = (0.73 + 0.089 * cos(j * 4.18)) * (1 - 0.57 * tier * tier);
    const lift = 0.26 + 0.41 * tier,
      drop = 0.56 - 0.24 * tier + 0.086 * sin(j * 2.1);
    const l = 0.34 + 0.36 * tier + 0.12 * sin(j * 3.8);
    function point(t, s, v) {
      const r = reach * t,
        u = s + 0.105 * t * t * sin(j * 7.2);
      const fold = 0.42 - 0.22 * tier + 0.18 * sin(j * 1.3 + t * 7);
      const y = 0.674 + lift * t - drop * t * t - Math.abs(s) * fold + s * 0.19 * cos(j + 8 * t);
      const w = v * l * (0.91 + 0.16 * cos(73 * t + 42 * s));
      return vertex(
        trunk(1) + dx * r - dz * u,
        y,
        dz * r + dx * u,
        j < 2 ? w * 1.38 : w * (0.55 + 0.46 * t),
        j < 2 ? w * 0.68 : w,
        j < 2 ? w * 0.41 : w * (0.97 - 0.38 * t),
      );
    }
    // Narrow stalk, open blade, then just the torn tip. Mirror the
    // winding too, so normals on the shared midrib reinforce one another.
    let p = point(0, 0, 0.28);
    const pairs = 14 - Math.floor(5 * tier);
    for (let k = 1; k <= pairs; k++) {
      const t = k / pairs;
      const q = point(t, 0, 0.6 + 0.69 * t);
      for (const sign of [-1, 1]) {
        const torn = cos(k * 8.8 + j * 2.4 + sign);
        const width = (0.011 + 0.116 * sin(PI * (t - 0.045))) * (1 - 0.31 * tier);
        const w = width * (torn < -0.91 ? 0.36 : 0.86 + 0.21 * torn);
        const b = point(t + 0.016 + 0.022 * torn, sign * w * 0.71, 0.51 + 0.33 * t);
        if (sign > 0) idx.push(p, b, q);
        else idx.push(p, q, b);
        if (k === 1 || k === pairs || torn < -0.91) continue;
        const c = point(t + 0.113 + 0.017 * sin(k * 6.9 + j), sign * w, 0.92 + 0.53 * t);
        if (sign > 0) idx.push(q, b, c);
        else idx.push(q, c, b);
      }
      p = q;
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// All command tiles can receive a move order. Screen each rigid structure
// when a unit crosses behind it. The stand compactor copies instanceColor
// on matrix revisions, so only dirty the cell if coverage actually changed.
function clearSight(scene, piers) {
  const previous = scene.userData.terrainTraffic;
  scene.userData.terrainTraffic = (screen, center, eye, tick) => {
    previous?.(screen, center, eye, tick);
    for (const { mesh, i, x, y, z, w, height = 1.81, radius = 0.51 } of piers) {
      let cover = 1;
      for (const unit of screen.values()) {
        if (airborne(unit.u[1])) continue;
        const dx = eye.x - unit.x,
          dz = eye.z - unit.z;
        const t = max(
          0,
          min(
            1,
            (height * w) / max(0.1, eye.y - y),
            ((x - unit.x) * dx + (z - unit.z) * dz) / (dx * dx + dz * dz + 0.0001),
          ),
        );
        const gap = hypot(x - unit.x - t * dx, z - unit.z - t * dz) - radius * w - unit.span * 0.38;
        cover = min(cover, max(0, gap * 3.25));
      }
      if (mesh.instanceColor.getX(i) === Math.fround(cover)) continue;
      mesh.instanceColor.setX(i, cover);
      mesh.instanceColor.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

export function estuary(
  { scene, patches, maps, mark, clock, mission, keep, sites, grass, stone, lifts, berthAt },
  register,
) {
  const level = scene.userData.surfaceHeight;
  const shore = mission === 1 ? 0.057 : 0.11;
  const timber = ferryMaterial(maps[9], shore);
  // Survey once, then instance only the fittings used on this shoreline.
  // Matching factions share a batch even when their berths face opposite ways.
  const docks = new Map();
  function landingAt(x, z) {
    const faction = berthAt?.(x, z);
    if (!docks.has(faction)) {
      const model = faction == null ? landing() : pilotLight(faction);
      docks.set(faction, patches(scene, model, timber, 12));
    }
    return docks.get(faction);
  }
  const beams = patches(scene, driftwood(), timber, 12);
  const supplies = patches(scene, freight(), timber, 12);
  const leaf = new T.MeshStandardMaterial({
    map: maps[9],
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.84,
  });
  const palms = mission !== 20 && patches(scene, palm(), leaf, 12);
  const occupied = [],
    piers = [];
  const open = (x, z, r) =>
    keep(x, z, r) && !occupied.some(([a, b, q]) => (x - a) ** 2 + (z - b) ** 2 < (r + q) ** 2);
  const warm = [9, 10, 19, 23].includes(mission);
  function grove(x, z, yaw, width) {
    if (!palms) return;
    for (let j = 0; j < 2; j++) {
      const a = yaw + j * 2.4,
        r = j * 0.86;
      let px = x + cos(a) * r,
        pz = z + sin(a) * r;
      if (mission !== 1 || level(px, pz) < shore) {
        // Work across the contour so trees root in exposed sediment.
        for (let n = 0; n < 10; n++) {
          const h = level(px, pz) - shore;
          const step = (h > 0.045 ? 1 : h < 0.003 ? -1 : 0) * 0.138;
          if (!step) break;
          px += sin(yaw) * step;
          pz += cos(yaw) * step;
        }
      }
      const w = width * (j ? 0.62 : 1);
      const y = level(px, pz);
      // Include the longest split pinna plus its full wind excursion.
      if (!open(px, pz, w * 1.065) || y < shore - 0.014 || y > (mission === 1 ? 0.49 : 0.173)) continue;
      const h = w * (j ? 1.57 : 1.84);
      palms.add(
        px,
        y - 0.016,
        pz,
        w,
        h,
        w,
        a,
        0,
        warm ? (j ? 0x798d54 : 0x8e964d) : j ? 0x617f56 : 0x6f905c,
      );
      mark(px, pz, w * 0.92, 0.78);
      if (!grass) continue;
      for (let k = 0; k < 10; k++) {
        const b = a + k * 2.4,
          r = (0.12 + 0.066 * k) * w,
          q = px + cos(b) * r,
          t = pz + sin(b) * r;
        const g = level(q, t),
          l = w * (0.36 - 0.016 * k);
        if (g < shore - 0.026 || g > (mission === 1 ? 0.44 : 0.173) || !open(q, t, l * 1.2)) continue;
        if (k % 3 === 0) stone.add(q, g - 0.023, t, l * 0.82, min(0.12, l * 0.37), l * 0.66, b, 0, 0x83867c);
        else grass.add(q, g - 0.025, t, l, l * 1.38, l, b, 0, k % 2 ? 0x92ac5c : 0x6e995e);
        mark(q, t, l * 1.21, 0.56);
      }
    }
  }
  for (const [cx, cz, radius, angle] of sites) {
    // Survey outward from each pad, giving priority to the nearest
    // protected water. A pier must straddle actual wet and dry triangles.
    for (let i = 0; i < 4; i++) {
      let found = false;
      for (let j = 0; j < 11 && !found; j++) {
        const a =
          angle +
          (i * PI) / 2 +
          (mission === 1
            ? 0.117 * Math.ceil(j / 2) * (j % 2 ? 1 : -1)
            : [0, 0.47, 0.35, -0.18, -0.29, 0.24, -0.43, 0.12, -0.56, 0.58, -0.69][j]);
        for (
          let d = radius + (mission === 1 ? 1.42 : j === 0 ? 3.04 : 1.42);
          d < radius + 5.38;
          d += 0.235
        ) {
          const x = cx + cos(a) * d,
            z = cz + sin(a) * d;
          const w = 0.94 + 0.126 * sin(cx + cz + i * 4.17);
          if (!open(x, z, 1.21 * w) || level(x, z) > shore + 0.028) continue;
          const u = level(x - 0.7, z) - level(x + 0.7, z),
            v = level(x, z - 0.7) - level(x, z + 0.7);
          if (hypot(u, v) < 0.06) continue;
          const yaw = Math.atan2(u, v),
            dx = sin(yaw),
            dz = cos(yaw);
          if (
            level(x - dx * 0.83, z - dz * 0.83) < shore + 0.018 ||
            level(x + dx * 0.65, z + dz * 0.65) > shore
          )
            continue;
          const pier = !occupied.some(([a, b]) => hypot(a - x, b - z) < 8.5);
          if (pier) {
            // Bury the landward end into the bank. Leave a clear berth
            // along the wet side and preserve the complete lane margin.
            let u = x,
              v = z;
            for (let k = 1; k <= 4; k++) {
              const q = x - dx * k * 0.14 * w,
                t = z - dz * k * 0.14 * w;
              if (!open(q, t, w * 1.16) || level(q, t) > shore + 0.064) break;
              u = q;
              v = t;
            }
            landingAt(u, v).add(u, level(u, v) - 0.031, v, w, w, w, yaw, 0, 0xffffff);
            for (const s of [-0.56, 0, 0.56]) mark(u + dz * s * w, v - dx * s * w, 0.96 * w, 0.67);
            occupied.push([u, v, w * 1.06]);
          }
          for (const side of pier ? [-1, 1] : [0]) {
            const t = side * (2.29 + 0.19 * cos(x + z));
            grove(
              x + dz * t - dx * 0.44,
              z - dx * t - dz * 0.44,
              yaw,
              1.15 + 0.26 * sin(3.4 * x + z + side),
            );
          }
          found = true;
          break;
        }
      }
    }
  }
  // The beam line follows the back of each landing, where the tide
  // strands pieces of broken decking beside the palm beds.
  const lights = (scene.userData.harborLights = []);
  const pose = new T.Matrix4();
  for (const [faction, batch] of docks) batch.finish((mesh) => {
    mesh.name = 'Ferry landing';
    const sourcePoint = faction == null ? lantern : optic;
    const m = mesh.instanceMatrix.array;
    for (let i = 0; i < mesh.count; i++) {
      const p = i * 16;
      const x = m[p + 12],
        z = m[p + 14],
        w = m[p + 5];
      piers.push({ mesh, i, x, y: m[p + 13], z, w });
      // The hood aims out over the berth. Keep the original cell's
      // opacity so a landing screened by traffic also loses its beam.
      mesh.getMatrixAt(i, pose);
      const source = new T.Vector3(...sourcePoint).applyMatrix4(pose);
      const pool = new T.Vector3(sourcePoint[0] + 0.3, 0, 1.92).applyMatrix4(pose);
      pool.y = shore;
      lights.push({ source, beam: pool.sub(source), cover: mesh.instanceColor, i });
      const dx = m[p + 8] / w,
        dz = m[p + 10] / w;
      // Search along the back of each berth. Reserve the entire skid,
      // and leave the centerline to people coming off the boat.
      for (const shift of [1.41, -1.56, 2.38, -2.43, 3.18, -3.12]) {
        const distance = 1.34 + 0.51 * cos(x + z + shift);
        const u = x + shift * dz - distance * dx;
        const v = z - shift * dx - distance * dz;
        const h = level(u, v), scale = 0.81 + 0.17 * sin(2.42 * x - z);
        if (h < shore + 0.022 || h > 0.28 || !open(u, v, scale * 0.79)) continue;
        if ([0, 1, 2, 3].some(k => Math.abs(level(u + 0.5 * cos(k * PI / 2),
          v + 0.5 * sin(k * PI / 2)) - h) > 0.071)) continue;
        const yaw = Math.atan2(dx, dz) + 0.34 * sin(u + v);
        supplies.add(u, h - 0.025, v, scale, scale, scale, yaw, 0, 0xffffff);
        occupied.push([u, v, scale * 0.78]);
        for (const t of [-0.31, 0.31])
          mark(u + cos(yaw) * t, v - sin(yaw) * t, 0.73 * scale, 0.84);
        break;
      }
      // Search the shoulders independently. A full timber must rest on
      // both ends and leave room for the pump foundations surveyed below.
      for (const sign of [-1, 1]) {
        for (let j = 0; j < 36; j++) {
          const a = x + 2.31 * z + j * 4.1 + sign;
          const scale = 1.13 + 0.24 * sin(a) - j * 0.008;
          const shift = sign * (0.91 + 0.51 * (j % 6) + 0.17 * sin(a * 2));
          const depth = 0.59 + 0.31 * Math.floor(j / 6) + 0.29 * cos(a);
          const u = x + shift * dz - depth * dx,
            v = z - shift * dx - depth * dz;
          const h = level(u, v), r = scale * 0.69;
          if (h < shore + 0.012 || h > 0.257 || !open(u, v, r)) continue;
          if (lifts?.some(([px, pz, , size]) => hypot(px - u, pz - v) < r + 1.45 * size)) continue;
          const yaw = Math.atan2(dx, dz) + 0.73 * sin(3.4 * a) + (cos(a) > 0 ? PI : 0);
          const c = cos(yaw), s = sin(yaw);
          const end = (t) => level(u + c * t * scale, v - s * t * scale);
          if (max(Math.abs(end(-0.6) - h), Math.abs(end(0.53) - h)) > 0.076) continue;
          const tilt = Math.atan2(level(u - s * 0.27, v - c * 0.27) -
            level(u + s * 0.27, v + c * 0.27), 0.54);
          beams.add(u, h - 0.017, v, scale, 0.97 + 0.14 * cos(a), scale, yaw, tilt, 0xffffff);
          occupied.push([u, v, r]);
          for (const t of [-0.46, -0.17, 0.12, 0.39])
            mark(u + c * t * scale, v - s * t * scale, 0.39 * scale + 0.07, 0.77);
          break;
        }
        if (!stone) continue;
        // The washout widens behind each pile. Lodge the largest slab
        // against the abutment and trail smaller, pale chips into the bank.
        for (let j = 0; j < 19; j++) {
          const a = 1.26 * x + z + j * 2.4 + sign;
          const shift = sign * (1.13 * w + 0.083 * j + 0.47 * cos(a));
          const depth = 0.52 * w + 0.095 * Math.sqrt(j) + 0.53 * sin(a);
          const u = x + shift * dz - depth * dx, v = z - shift * dx - depth * dz;
          const h = level(u, v), size = (0.32 + 0.076 * cos(3.1 * a)) / (1 + 0.27 * j);
          if (h < shore - 0.022 || h > 0.179 || !open(u, v, size * 1.14)) continue;
          stone.add(u, h - 0.018, v, size, min(0.127, size * 0.56), size * 0.69,
            a, 0, [0x837564, 0xab9078, 0x646565, 0xb0a392, 0x756453][j % 5]);
          mark(u, v, size * 1.29 + 0.064, 0.69);
        }
      }
    }
  });
  supplies.finish((mesh) => {
    mesh.name = 'Quay supplies';
    const m = mesh.instanceMatrix.array;
    for (let i = 0; i < mesh.count; i++) {
      const p = i * 16;
      piers.push({ mesh, i, x: m[p + 12], y: m[p + 13], z: m[p + 14], w: m[p + 5], height: 0.68 });
    }
  });
  beams.finish((mesh) => {
    mesh.name = 'Driftwood';
  });
  if (lifts) {
    const ruins = patches(scene, pumpWreck(), timber, 12);
    for (const [x, z, yaw, w] of lifts) {
      const radius = 1.45 * w;
      if (!open(x, z, radius)) continue;
      const y = level(x, z);
      ruins.add(x, y - 0.024, z, w, w, w, yaw, 0, 0xffffff);
      for (const u of [-0.86, -0.34, 0.21, 0.77])
        mark(x + u * w * cos(yaw), z - u * w * sin(yaw), 1.03 * w, 0.83);
      // Riprap protrudes through the shallows at the ends of the footing.
      for (let i = 0; i < 23; i++) {
        const a = i * 2.4, d = 0.81 + 0.65 * sin(4.6 * i);
        const u = (1.24 + d * 0.61) * cos(a) * w, v = (0.42 + d * 0.63) * sin(a) * w;
        const px = x + u * cos(yaw) + v * sin(yaw), pz = z - u * sin(yaw) + v * cos(yaw);
        const h = level(px, pz), size = (0.33 + 0.13 * cos(i * 5.3)) * w;
        if (h > 0.173 || !open(px, pz, size * 1.3)) continue;
        if (grass && h > 0.064 && i % 3)
          grass.add(px, h - 0.025, pz, size, size * 1.25, size, a, 0, 0x99ac59);
        else stone.add(px, h - 0.026, pz, size, size * 0.52, size * 0.73, a, 0, i % 3 ? 0x918574 : 0x716f64);
        mark(px, pz, size * 1.25, 0.63);
      }
      occupied.push([x, z, radius]);
    }
    ruins.finish((mesh) => {
      mesh.name = 'Pump wreck';
      const m = mesh.instanceMatrix.array;
      for (let i = 0; i < mesh.count; i++) {
        const p = i * 16;
        piers.push({ mesh, i, x: m[p + 12], y: m[p + 13], z: m[p + 14], w: m[p + 5], height: 2, radius: 1.45 });
      }
    });
  }
  clearSight(scene, piers);
  if (palms) {
    const wind = marshWind(clock, mission, register);
    palms.finish((mesh) => {
      mesh.name = 'Tide palm';
      wind(mesh);
    });
    const sway = leaf.onBeforeCompile;
    leaf.onBeforeCompile = (sh) => {
      sway(sh);
      sh.fragmentShader = sh.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec4 veins=texture2D(map,vUv*.71);
        float ribs=cos(467.*vUv.y+54.*vUv.x+8.*veins.g);
        diffuseColor.rgb*=.28+.89*veins.g+.42*veins.a+.12*ribs*(1.-smoothstep(.003,.014,fwidth(vUv.y)));
      `,
      );
    };
  }
}

export function basinLandings({ scene, patches, maps, mark, route, water, nodes, grass, stone }, register) {
  // Limit faction fittings to the two base aprons. Use the surveyed landing
  // position, not its search seed, to leave the adjoining market independent.
  const berthAt = (x, z) => apronOwner(scene.userData.aprons, x, z);
  const sites = [0, route.length].flatMap((s, i) =>
    [3.86, 9.14].map((d) => {
      const q = s + (i ? -d : d);
      return [route.x + route.dx * q, route.z + route.dz * q, 2.58, Math.atan2(-route.dx, route.dz)];
    }),
  );
  const keep = (x, z, r) => {
    const s = route.along(x, z),
      t = route.across(x, z),
      pad = min(s, route.length - s);
    return (
      pad > 1.53 + r &&
      apronEdge(pad, t, t - curve(s)) > 2.81 + r &&
      !onQuay(x, z, r + 0.32) &&
      !nodes.some((n) => hypot(x - n.x, z - n.z) < 2 + r)
    );
  };
  estuary(
    { scene, patches, maps, mark, clock: water.uniforms.waveTime, mission: 1, sites, keep, grass, stone, berthAt },
    register,
  );
}
