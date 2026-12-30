import { apronOwner } from './apron.mjs';
import { relay } from './verdant/harbor.mjs';
import { airborne } from '../armada/catalog.mjs';
import { monuments, dredger, salvageModels } from './terrain-monuments.mjs';
import { parts, turntable } from './terrain-assembly.mjs';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const tau = PI * 2,
  both = [-1, 1];
const coal = 0x202836,
  steel = 0x566575,
  pale = 0xbccbd2,
  ivory = 0xe7e5d9,
  amber = 0xe88a30,
  iron = 0x733824;
const lamp = -0xffb34a,
  blue = -0x76e7ff,
  red = -0xff3b19;
// A tracking reflector. The ribs and feed rotate with the parabolic bowl,
// independently of the two trunnions and the stationary pedestal.
function receiver() {
  const b = parts(),
    dish = parts();
  turntable(b, 1.21);
  b.tube(0, 0.75, 0, 0.81, 0.86, pale, 0.49, 10);
  b.tube(0, 0.84, 0, 0.657, 0.22, amber, 0.572, 10);
  b.tube(0, 1.23, 0, 0.55, 0.19, coal);
  b.tube(0, 1.45, 0, 0.47, 0.26, steel);
  for (const side of both) {
    const x = 0.59 * side;
    b.rod([x, 1.24, 0], [x, 2.09, 0], 0.15, pale);
    b.rod([x, 2.03, 0], [x, 2.03, 0.43], 0.18, steel);
    b.box(x, 1.7, 0, 0.29, 0.14, 0.36, coal);
    b.box(x, 1.74, 0.19, 0.16, 0.043, 0.03, blue);
  }
  const bowl = [];
  for (let i = 0; i <= 10; i++) bowl.push(new T.Vector2(0.07 + 0.182 * i, 0.0066 * i * i));
  for (let i = 10; i >= 0; i--) bowl.push(new T.Vector2(0.07 + 0.182 * i, 0.0066 * i * i - 0.064));
  const n = 24;
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n;
    dish.part(new T.LatheGeometry(bowl, 4, a + 0.005, tau / n - 0.01), i % 6 === 0 ? pale : ivory, 0, 0, 0);
    const q = (r, h) => [sin(a) * r, h, cos(a) * r];
    dish.rod(q(0.38, -0.09), q(1.81, 0.55), 0.025, steel);
    dish.rod(q(1.63, 0.414), q(1.63, 0.54), 0.027, coal);
    if (i % 6 === 0) {
      dish.rod(q(1.41, 0.37), [0.091 * sin(a), 1.59, 0.091 * cos(a)], 0.024, coal);
      dish.rod(q(1.45, 0.387), [0.091 * sin(a), 1.59, 0.091 * cos(a)], 0.012, amber);
    }
  }
  dish.hoop(0, 0.622, 0, 1.88, 0.065, steel);
  dish.hoop(0, 0.58, 0, 1.888, 0.024, blue);
  dish.hoop(0, 0.456, 0, 1.551, 0.014, amber);
  dish.hoop(0, 0.204, 0, 1.024, 0.011, steel);
  dish.tube(0, 0.03, 0, 0.4, 0.29, coal, 0.25);
  dish.tube(0, 0.19, 0, 0.183, 0.07, blue);
  dish.tube(0, 1.48, 0, 0.189, 0.19, coal, 0.121);
  dish.tube(0, 1.66, 0, 0.112, 0.22, amber);
  dish.tube(0, 1.81, 0, 0.058, 0.094, red);
  return [
    b.mesh(),
    dish.mesh(),
    (m, t) => {
      m.position.set(0, 2.11, 0.38);
      m.rotation.set(0.84 + 0.073 * sin(t * 0.39), 0.25 * sin(t * 0.197), 0, 'YXZ');
    },
  ];
}

function excavator() {
  const b = parts(),
    wheel = parts();
  turntable(b, 1.57);
  b.box(-0.9, 1.04, 0, 2.23, 1.32, 1.69, steel);
  b.box(-0.9, 1.68, 0, 2.43, 0.16, 1.76, amber);
  b.box(-1.14, 1.98, 0, 1.49, 0.6, 1.53, iron);
  b.box(-1.21, 2.21, 0, 1.49, 0.19, 1.61, pale);
  for (let j = 0; j < 8; j++) b.box(-1.76 + j * 0.139, 1.91, 0, 0.07, 0.31, 1.57, coal);
  for (const side of both) {
    const z = 0.79 * side;
    b.box(-0.9, 0.54, z, 3.17, 0.69, 0.54, coal);
    for (let j = 0; j < 7; j++)
      b.rod([-2.17 + 0.411 * j, 0.54, z], [-2.17 + 0.411 * j, 0.54, z * 1.39], 0.152, steel);
    b.box(0.39, 1.86, z, 0.88, 0.96, 0.62, amber);
    b.box(0.39, 2.04, z, 0.944, 0.32, 0.667, coal);
    b.box(0.39, 2.3, z, 1.03, 0.11, 0.72, pale);
    b.box(0.39, 2.34, z, 0.36, 0.027, 0.74, lamp);
    b.rod([-0.93, 1.63, z], [0.15, 3.63, z * 0.71], 0.114, amber);
    b.rod([0.15, 3.63, z * 0.71], [0.73, 1.62, z * 0.82], 0.132, steel);
    for (const h of [0, 0.063]) {
      b.rod([0.16, 3.71 + h, z * 0.71], [2.97, 1.74 + h, z * 0.51], 0.018, coal);
      b.rod([0.12, 3.71 + h, z * 0.71], [-2.19, 1.43 + h, z], 0.018, coal);
    }
    b.tube(0.15, 3.88, z * 0.71, 0.048, 0.141, red);
    for (const y of [1.29, 1.72]) b.box(1.73, y, z * 0.58, 3.11, 0.135, 0.116, amber);
    for (let j = 0; j < 7; j++)
      b.box(0.41 + 0.427 * j, 1.51, z * 0.58, 0.075, 0.592, 0.116, steel, j % 2 ? 0.76 : -0.76);
  }
  b.rod([0.16, 3.66, -0.79], [0.16, 3.66, 0.79], 0.143, coal);
  b.rod([2.96, 1.54, -0.73], [2.96, 1.54, 0.73], 0.19, coal);
  for (let j = 0; j < 16; j++) b.box(0.13 + 0.147 * j, 1.47, 0, 0.12, 0.17, 0.85, coal);
  for (const side of both) {
    const z = side * 0.277;
    for (const r of [0.86, 1.15]) wheel.hoop(0, 0, z, r, 0.088, r > 1 ? coal : amber, 0);
    wheel.hoop(0, 0, z, 0.54, 0.038, steel, 0);
    wheel.rod([0, 0, 0], [0, 0, side * 0.47], 0.21, amber);
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12;
      wheel.box(0.645 * cos(a), 0.645 * sin(a), z, 0.98, 0.087, 0.084, j % 3 ? steel : amber, a);
      if (side === 1) {
        wheel.box(1.231 * cos(a), 1.231 * sin(a), 0, 0.26, 0.43, 0.744, iron, a + 0.41);
        wheel.box(1.34 * cos(a), 1.34 * sin(a), 0, 0.112, 0.35, 0.773, amber, a + 0.41);
      }
    }
  }
  return [
    b.mesh(),
    wheel.mesh(),
    (m, t) => {
      m.position.set(2.96, 1.54, 0);
      m.rotation.z = -t * 0.42;
    },
  ];
}

// Two banks of freestanding cable stays. The deck remains clear at every
// camera height, including the lower chase camera during the convoy run.
function pylon() {
  const b = parts();
  for (const side of both) {
    const x = side * 0.42;
    b.box(x, 0.21, 0, 0.59, 0.91, 0.77, coal);
    b.rod([x, 0.43, 0], [x * 0.38, 4.22, 0], 0.178, steel);
    b.rod([x, 0.94, 0], [x * 0.35, 3.87, 0], 0.137, pale);
    b.rod([x, 1.21, 0.169], [x * 0.33, 3.85, 0.169], 0.032, blue);
    for (let i = 0; i < 5; i++) {
      const end = side * (0.834 + i * 0.271),
        y = 2.6 + 0.35 * i;
      b.rod([side * 0.204, y, 0], [end, 0.18, 0], 0.026, steel);
      b.box(end, 0.018, 0, 0.3, 0.43, 0.43, coal);
      b.box(end, 0.237, 0, 0.17, 0.043, 0.22, lamp);
    }
  }
  for (const y of [0.47, 1.18, 3.7, 4.22]) b.box(0, y, 0, y < 2 ? 1.15 : 0.79, 0.13, 0.51, coal);
  b.box(0, 3.85, 0, 0.78, 0.105, 0.53, blue);
  b.box(0, 4.34, 0, 0.65, 0.143, 0.42, pale);
  b.box(0, 4.45, 0, 0.41, 0.09, 0.33, red);
  return [b.mesh()];
}

function broadcaster() {
  const b = parts(),
    arc = 1.73 * PI,
    start = 0.42 * PI;
  turntable(b, 1.54);
  for (const side of both) {
    const x = 1.93 * side;
    b.box(x, 0.055, 0, 0.92, 0.46, 1.59, coal);
    b.box(x, 0.32, 0, 0.74, 0.18, 1.37, iron);
    b.rod([x, 0.41, -0.51], [x, 2.84, 0], 0.13, steel);
    b.rod([x, 0.41, 0.51], [x, 2.84, 0], 0.13, steel);
    b.box(x, 2.66, 0, 0.57, 0.91, 0.78, coal);
    b.box(x, 2.66, 0, 0.6, 0.12, 0.8, amber);
    b.rod([x, 2.66, 0], [x, 2.66, 0.45], 0.29, steel);
    b.rod([x, 2.66, 0.46], [x, 2.66, 0.51], 0.179, red);
    b.rod([0, 0.16, 0], [0.58 * side, 2.41, 0], 0.092, steel);
    b.rod([0, 0.16, 0], [0.32 * side, 2.49, 0], 0.034, red);
  }
  for (const r of [1.69, 2.08]) {
    b.hoop(0, 2.66, 0, r, 0.083, coal, 0, arc, start);
    b.hoop(0, 2.66, 0.09, r, 0.021, red, 0, arc, start);
  }
  for (let j = 0; j <= 48; j++) {
    const a = start + (arc * j) / 48;
    b.box(1.88 * cos(a), 2.66 + 1.88 * sin(a), 0, 0.51, 0.174, 0.236, j % 4 ? steel : iron, a);
    b.box(1.88 * cos(a), 2.66 + 1.88 * sin(a), 0, 0.17, 0.125, 0.282, j % 5 === 0 ? red : coal, a);
    if (j % 4 === 0) {
      b.box(2.26 * cos(a), 2.66 + 2.26 * sin(a), 0, 0.46, 0.166, 0.311, iron, a);
      b.box(2.46 * cos(a), 2.66 + 2.46 * sin(a), 0, 0.29, 0.043, 0.062, amber, a);
    }
  }
  b.rod([0, 2.66, -0.32], [0, 2.66, 0.39], 0.42, coal);
  b.hoop(0, 2.66, 0.401, 0.29, 0.045, red, 0);
  b.rod([0, 2.66, 0.39], [0, 2.66, 0.51], 0.136, amber);
  for (let i = 0; i < 5; i++) b.tube(0, 1.61 + 0.174 * i, 0, 0.31 - 0.033 * i, 0.103, coal);
  return [b.mesh()];
}

function booster() {
  const b = parts();
  turntable(b, 2.3);
  const x = 0.52;
  const stages = [
    [0.73, 0.73, 0.62, 0.66, coal],
    [1.23, 0.68, 0.63, 0.62, amber],
    [2.67, 0.633, 2.24, 0.633, ivory],
    [3.97, 0.642, 0.361, 0.642, coal],
    [4.42, 0.652, 0.54, 0.582, ivory],
    [5.31, 0.582, 1.26, 0.582, pale],
    [6.06, 0.59, 0.24, 0.59, coal],
    [6.3, 0.59, 0.241, 0.738, amber],
    [6.99, 0.738, 1.15, 0.738, ivory],
    [7.79, 0.738, 0.47, 0.591, ivory],
    [8.28, 0.591, 0.51, 0.29, ivory],
    [8.699, 0.29, 0.35, 0.037, ivory],
  ];
  for (const [y, r, h, top, c] of stages) b.tube(x, y, 0, r, h, c, top, 32);
  for (const angle of [0, PI / 2, PI, 1.5 * PI]) {
    const a = x + cos(angle) * 0.88,
      z = sin(angle) * 0.88;
    b.tube(a, 1.96, z, 0.259, 2.8, ivory);
    b.tube(a, 3.66, z, 0.26, 0.611, amber, 0.035);
    b.tube(a, 0.64, z, 0.281, 0.54, coal, 0.21);
    b.tube(a, 1.32, z, 0.27, 0.169, coal);
    b.tube(a, 2.82, z, 0.268, 0.073, steel);
    b.box(x + 0.588 * cos(angle), 5.33, 0.588 * sin(angle), 0.051, 0.782, 0.15, coal, 0, -angle);
    b.box(x + 0.634 * cos(angle), 3.339, 0.634 * sin(angle), 0.061, 0.591, 0.187, amber, 0, -angle);
    b.box(x + 1.191 * cos(angle), 0.764, 1.191 * sin(angle), 0.431, 0.571, 0.059, steel, 0, -angle);
  }
  for (const y of [1.07, 1.17, 1.27, 3.42, 3.71, 4.21, 5.84, 6.02, 7.36])
    b.hoop(x, y, 0, y > 7 ? 0.739 : y > 4.34 ? 0.585 : 0.659, 0.017, steel);
  const tower = -1.49;
  for (const side of both)
    for (const edge of both) {
      const xx = tower + 0.44 * side,
        z = 0.51 * edge;
      b.box(xx, 3.7, z, 0.114, 7.49, 0.126, iron);
      b.tube(xx, 7.59, z, 0.047, 0.36, steel);
      b.tube(xx, 7.82, z, 0.058, 0.11, red);
      for (let i = 0; i < 7; i++) b.rod([xx, 0.53 + i, z], [tower - 0.44 * side, 1.48 + i, z], 0.042, amber);
    }
  for (let j = 0; j < 8; j++) {
    const y = 0.463 + j;
    b.box(tower, y, 0, 1.21, 0.133, 1.33, steel);
    b.box(tower, y + 0.039, 0, 1.29, 0.054, 1.37, amber);
    b.box(tower, y + 0.121, 0.69, 0.61, 0.043, 0.05, lamp);
    if (j === 2 || j === 4 || j === 6) b.box(-0.6, y, 0, 1.03, 0.199, 0.66, pale);
  }
  b.box(tower, 3.85, 0, 0.351, 7.14, 0.58, coal);
  b.box(tower, 7.629, 0, 0.61, 0.28, 0.61, ivory);
  b.tube(tower, 8.118, 0, 0.05, 0.87, steel, 0.019);
  b.tube(tower, 8.59, 0, 0.044, 0.106, red);
  return [b.mesh()];
}

export function foundations(mission) {
  const [, radius, , locations] = scenery[mission];
  return locations.map(([x, z, , scale = 1]) => [x, z, radius * scale]);
}

// Static geometry is shared between installations. When a freely ordered
// unit passes behind a tall landmark, only that installation is screened out.
function material(field, cover, clock) {
  const mat = new T.MeshStandardMaterial({
    envMap: field.roster[0].parts[0].mat.envMap,
    envMapIntensity: 0.56,
    vertexColors: true,
    map: field.scene.userData.region.maps[9],
    roughness: 0.55,
    metalness: 0.29,
  });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.cover = cover;
    sh.uniforms.watch = clock;
    sh.vertexShader =
      'attribute float lamp; varying float bulb;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nbulb=lamp;');
    sh.fragmentShader =
      'varying float bulb; uniform float cover,watch;\n' +
      sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      if(cover<1. && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>cover)discard;
      vec3 tile=texture2D(map,vUv).rgb;
      float wear=clamp(.42+.73*tile.g+.43*tile.r,.4,1.19);
      diffuseColor.rgb*=wear;
    `,
        )
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      totalEmissiveRadiance+=diffuseColor.rgb*bulb*(2.1+.56*sin(watch*3.3));
    `,
        );
  };
  return mat;
}

const scenery = {
  ...monuments,
  2: [
    receiver,
    2.01,
    4.1,
    [
      [9, 20, 0.66],
      [45, 45, -0.29],
      [0.1, 46.2, 0.66, 0.81],
      [-3.2, 42, 0.52, 0.61],
      [60.2, 5.2, -0.53, 0.86],
      [25, 4, 0.63, 0.79],
      [17, 3, 0.61, 0.63],
      [50, 65, -0.55, 1.18],
    ],
  ],
  3: [
    excavator,
    3.5,
    4.1,
    [
      [36, 58.5, 0.15],
      [0.6, 46, 0.34, 0.67],
      [59, 26, -0.34, 0.91],
      [47, 60, -0.1, 0.69],
      [20, 19, 0.56, 0.8],
      [66, 60, 0.12, 1.25],
    ],
  ],
  4: [
    pylon,
    0.74,
    4.64,
    [
      [21.9, 32.2, 0.464],
      [25.1, 38.4, 0.464 + PI],
      [40.14, 34.55, -0.567],
      [36.42, 40.37, PI - 0.567],
      [48.84, 38.98, -0.432],
      [46.16, 45.02, PI - 0.432],
      [14.05, 43.2, 1.48],
      [21, 43.84, PI + 1.48],
      [59, 41.45, 0],
      [59, 48.55, PI],
      [0.7, 47.9, 1.47, 0.78],
    ],
  ],
  5: [
    broadcaster,
    2.39,
    5.22,
    [
      [26.5, 27.5, 0.28],
      [8, 16, 0.8, 0.66],
      [50.1, 42, -0.51, 0.81],
      [1.17, 46.81, 0.54, 0.76],
      [59.2, 13, -0.6, 0.76],
      [25, 66, -0.27, 1.2],
    ],
  ],
  6: [
    booster,
    2.21,
    8.91,
    [
      [22, 11, 0.36],
      [56, 30, -0.52],
      [0.81, 47, 0.53, 0.76],
      [-4.92, 42, 0.53, 0.89],
      [64, 25, -0.48, 0.83],
      [14, 5, 0.36, 0.87],
      [6, 1, 0.36, 0.76],
      [43, 63, -0.2, 1.1],
    ],
  ],
};

function recovery(field, mission, region, state) {
  const [wreck, special] = salvageModels(mission);
  const space = mission === 14;
  const count = space ? 2 : state.objective.sites.length + 1;
  const slots = Array.from({ length: count }, () => {
    const cover = { value: 1 };
    const mesh = new T.Mesh(wreck, material(field, cover, region.clock));
    mesh.castShadow = mesh.receiveShadow = true;
    field.scene.add(mesh);
    return { mesh, cover };
  });
  return (screen, film) => {
    const { sites, stage, keeper } = state.objective;
    const time = region.clock.value;
    for (let i = 0; i < slots.length; i++) {
      const { mesh, cover } = slots[i];
      const site = sites[i] ?? (stage >= 3 ? keeper : null);
      mesh.visible =
        !!site && !site.done && !site.boat && !site.id && (space || stage < 3 || site.keeper || !!site.ticks);
      if (!mesh.visible) continue;
      const { x, z } = site;
      const token = space ? site.dropped || stage === 4 : site.keeper;
      mesh.geometry = token ? special : wreck;
      const drift = space && !site.latched && !token;
      const lift = space && !token ? 0.33 + 0.054 * Math.sin(time * 1.64 + i) : 0;
      mesh.position.set(x, region.height(x, z) + lift, z);
      mesh.rotation.set(
        0,
        token ? 0 : 0.43 + 2.2 * i + (drift ? 0.29 * time : 0),
        drift ? 0.14 * Math.sin(time) : 0,
      );
      cover.value = 1;
      if (!film)
        for (const actor of screen.values()) {
          if ((actor.x - x) ** 2 + (actor.z - z) ** 2 < 1.16) {
            cover.value = 0.19;
            break;
          }
        }
    }
  };
}

export function landmarks(field, mission, region, state) {
  const [make, radius, tall, locations] = scenery[mission];
  const landmark = make();
  const sites = locations.map(([x, z, a, k = 1]) => {
    const cover = { value: 1 },
      mat = material(field, cover, region.clock);
    // The western working copy can sit inside a faction base. The primary
    // landmark and all off-base copies keep their mission-specific silhouette.
    const owner = apronOwner(field.scene.userData.aprons, x, z);
    const [body, moving, animate] = owner == null ? landmark : relay(owner, radius, tall, mission);
    const obj = new T.Mesh(body, mat);
    if (owner != null) obj.name = 'Perimeter relay';
    const y = region.height(x, z);
    obj.position.set(x, y, z);
    obj.rotation.y = a;
    obj.scale.setScalar(k);
    obj.castShadow = obj.receiveShadow = true;
    field.scene.add(obj);
    const pivots = [].concat(moving ?? []).map((geometry) => {
      const pivot = new T.Mesh(geometry, mat);
      pivot.castShadow = pivot.receiveShadow = true;
      obj.add(pivot);
      return pivot;
    });
    const r = radius * k;
    region.contact.mark(x, z, r * 1.79, 0.79);
    return { x, z, y, r, h: tall * k, cover, pivots, animate };
  });
  const cutter =
    mission === 21 && state?.objective?.body
      ? dredger(field.scene, material(field, { value: 1 }, region.clock), state, region.clock)
      : null;
  const wrecks = (mission === 14 || mission === 22) && state ? recovery(field, mission, region, state) : null;
  let cinematic = false;
  field.scene.userData.terrainTraffic = (screen, center, eye) => {
    cutter?.(screen);
    wrecks?.(screen, cinematic);
    const { tide } = region;
    if (tide) {
      tide.count.value = 0;
      for (const { x, z, span, u } of screen.values()) {
        if (u[1] === 6 || airborne(u[1]) || u[1] === 10 || !tide.wet(x, z)) continue;
        tide.wakes[tide.count.value++].set(x, z, span);
        if (tide.count.value === tide.wakes.length) break;
      }
    }
    for (const site of sites) {
      const { x, y, z, r, h, cover } = site;
      cover.value = 1;
      if (!cinematic)
        for (const u of screen.values()) {
          const dx = eye.x - u.x,
            dz = eye.z - u.z;
          const t = Math.min(
            1,
            h / Math.max(0.1, eye.y - y),
            Math.max(0, ((x - u.x) * dx + (z - u.z) * dz) / (dx * dx + dz * dz + 0.0001)),
          );
          const gap = Math.hypot(u.x + t * dx - x, u.z + t * dz - z) - r - u.span * 0.54;
          cover.value = Math.min(cover.value, Math.min(1, 0.14 + Math.max(0, gap) * 1.28));
        }
    }
  };
  return (time, film) => {
    cinematic = film;
    for (const site of sites)
      for (let i = 0; i < site.pivots.length; i++) site.animate(site.pivots[i], time + site.x, i);
  };
}
