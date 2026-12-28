import { carrierHits } from './beats.js';
import { interceptFx } from './intercept-fx.js';
import { mina } from './crew-mina.js';
import { bridge, worktop } from './quay.js';
import { lerp, smooth, parts, mount, ink, iron, steel, silver, brass, cyan, gold, signal } from './workshop.js';
import { dreadnought, spectralFleet } from './fleet-foundry.js';
import { flagship, moon } from './orrery.js';
import { courier } from './keepsakes.js';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;
const TAU = PI * 2;

// The Fold is never a generic crystal cave. Its machinery is a precision
// instrument: black ceramic pressure ribs, iridescent memory glass and a
// small number of very bright seams. That gives the Oruun a readable visual
// language beside the Ninth's layered capital ships and the Serein’s living
// carriers.
function metal(stage, color, roughness = 0.34, metalness = 0.84, clearcoat = 0.12) {
  return new T.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat,
    clearcoatRoughness: 0.17,
    envMap: stage.probe,
    envMapIntensity: 0.9,
  });
}

function lamp(color, intensity = 2.2) {
  return new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.38,
  });
}

function glass(stage, color = 0x91d5e2, opacity = 0.52) {
  return new T.MeshPhysicalMaterial({
    color,
    roughness: 0.07,
    metalness: 0.12,
    transmission: 0.25,
    thickness: 0.16,
    transparent: true,
    opacity,
    envMap: stage.probe,
    envMapIntensity: 1.34,
    clearcoat: 0.72,
    clearcoatRoughness: 0.08,
    side: T.DoubleSide,
  });
}

function mesh(root, geometry, material, x = 0, y = 0, z = 0, scale, rotation) {
  const item = mount(root, new T.Mesh(geometry, material), x, y, z);
  if (scale) item.scale.fromArray(scale);
  if (rotation) item.rotation.set(...rotation);
  item.castShadow = item.receiveShadow = true;
  return item;
}

function tube(root, material, points, radius, segments = 32) {
  const path = new T.CatmullRomCurve3(points.map((point) => new T.Vector3(...point)));
  return mesh(root, new T.TubeGeometry(path, segments, radius, 10, false), material);
}

function gate(stage, mode = 'quiet') {
  const root = new T.Group();
  root.name = 'Open Hand Fold engine';
  const shell = metal(stage, 0x101723, 0.24, 0.94, 0.28);
  const scar = metal(stage, 0x262c36, 0.46, 0.65, 0.06);
  const bright = lamp(mode === 'threat' ? 0xff6b3c : 0x6ce6f1, mode === 'threat' ? 3.5 : 2.25);
  const warm = lamp(0xffbb67, 1.7);
  const membrane = glass(stage, mode === 'threat' ? 0xee8b68 : 0x8edce8, 0.39);
  const rings = new T.Group();
  const ribs = new T.Group();
  root.add(rings, ribs);
  const arcs = [
    [1.58, 0.085, shell, 0.0, 0.0, 0.0],
    [1.29, 0.041, scar, 0.31, 0.17, -0.16],
    [1.03, 0.022, bright, -0.42, -0.31, 0.24],
  ];
  arcs.forEach(([radius, width, material, yaw, pitch, roll]) => {
    const ring = mesh(rings, new T.TorusGeometry(radius, width, 14, 176), material, 0, 0, 0, undefined, [pitch, yaw, roll]);
    ring.name = 'counter-rotating Fold ring';
  });
  const lens = mesh(root, new T.SphereGeometry(0.76, 64, 38), membrane, 0, 0, -0.018, [1, 1.13, 0.22]);
  const voidMat = new T.MeshStandardMaterial({ color: 0x03070d, roughness: 0.32, metalness: 0.78, envMap: stage.probe });
  mesh(root, new T.SphereGeometry(0.53, 56, 32), voidMat, 0, 0, 0.045, [1, 1.13, 0.13]);
  for (let i = 0; i < 15; i++) {
    const a = (TAU * i) / 15;
    const radius = 1.49 + (i % 3) * 0.11;
    const rib = new T.Group();
    rib.position.set(cos(a) * radius, sin(a) * radius, ((i % 3) - 1) * 0.11);
    rib.rotation.set(0.16 * sin(a * 2), -0.22 * cos(a * 3), a - PI / 2);
    ribs.add(rib);
    mesh(rib, new T.CapsuleGeometry(0.055, 0.48 + (i % 4) * 0.075, 10, 28), i % 4 ? shell : scar, 0, 0, 0, [0.74, 1, 0.57]);
    mesh(rib, new T.CapsuleGeometry(0.012, 0.42 + (i % 4) * 0.069, 8, 20), i % 5 ? bright : warm, 0, 0.008, -0.046, [0.77, 1, 0.22]);
    if (i % 2 === 0)
      mesh(rib, new T.TorusGeometry(0.08, 0.01, 8, 32), i % 5 ? scar : bright, 0, -0.24, 0.02, undefined, [PI / 2, 0, 0]);
  }
  for (let i = 0; i < 6; i++) {
    const a = (TAU * i) / 6 + 0.18;
    tube(
      root,
      i % 2 ? bright : warm,
      [
        [cos(a) * 1.79, sin(a) * 1.79, -0.12],
        [cos(a + 0.22) * 1.27, sin(a + 0.22) * 1.18, 0.19],
        [cos(a - 0.08) * 0.83, sin(a - 0.08) * 0.83, -0.02],
      ],
      0.011,
      26,
    );
  }
  root.pulse = (time, power = 1) => {
    rings.rotation.z = time * 0.092 * power;
    rings.rotation.y = 0.1 * sin(time * 0.37);
    ribs.rotation.z = -time * 0.035 * power;
    lens.rotation.z = time * 0.11;
    bright.emissiveIntensity = (mode === 'threat' ? 2.55 : 1.6) + power * (1.1 + 0.9 * sin(time * 2.1) ** 2);
    warm.emissiveIntensity = 1.1 + 0.7 * sin(time * 1.37 + 1) ** 2;
  };
  return root;
}

function handPatrol(stage, seed = 0, hostile = false) {
  const root = new T.Group();
  root.name = 'Open Hand autonomous patrol';
  const shell = metal(stage, 0x0a111b, 0.23, 0.94, 0.28);
  const plate = metal(stage, 0x242e3b, 0.37, 0.8, 0.1);
  const dark = metal(stage, 0x070b11, 0.33, 0.78);
  const glow = lamp(hostile ? 0xd83a34 : 0x53d8e4, hostile ? 1.55 : 1.42);
  const warm = lamp(0xf19a4d, 0.72);
  mesh(root, new T.CapsuleGeometry(0.17, 0.62, 12, 42), shell, 0, 0, 0.06, [1.02, 0.72, 1.42], [PI / 2, 0, 0]);
  mesh(root, new T.CapsuleGeometry(0.125, 0.46, 10, 36), plate, 0, 0.03, 0.02, [0.82, 0.52, 1.2], [PI / 2, 0, 0]);
  const core = mesh(root, new T.SphereGeometry(0.15, 44, 26), glass(stage, hostile ? 0x76332f : 0x3b8d9a, 0.4), 0, 0.01, -0.29, [1.16, 0.8, 0.48]);
  mesh(root, new T.SphereGeometry(0.098, 40, 22), dark, 0, 0.01, -0.314, [1.16, 0.8, 0.34]);
  const rings = new T.Group();
  root.add(rings);
  for (let j = 0; j < 3; j++)
    mesh(rings, new T.TorusGeometry(0.21 + j * 0.036, 0.009 - j * 0.001, 9, 48), j === 1 ? glow : plate, 0, 0.01, -0.24, undefined, [0.21 * j, 0.48 - j * 0.17, 0.37 * j]);
  const wings = [
    [-1, -0.34, 0.01, 0.03, -0.31],
    [1, 0.34, 0.01, 0.03, 0.31],
    [-1, -0.22, -0.08, 0.37, -0.14],
    [1, 0.22, -0.08, 0.37, 0.14],
  ];
  wings.forEach(([side, x, y, z, bank], i) => {
    const arm = new T.Group();
    arm.position.set(x, y, z);
    arm.rotation.set(0.11 * side, -0.22 * side, bank);
    root.add(arm);
    mesh(arm, new T.CapsuleGeometry(0.073, 0.51 + (i % 2) * 0.12, 10, 34), shell, 0, 0, 0, [0.72, 1, 0.36], [0.08, 0, side * PI * 0.45]);
    mesh(arm, new T.CapsuleGeometry(0.026, 0.42 + (i % 2) * 0.1, 8, 26), plate, 0, 0.011, -0.038, [0.69, 1, 0.18], [0.08, 0, side * PI * 0.45]);
    mesh(arm, new T.CapsuleGeometry(0.008, 0.35, 6, 18), i % 3 ? glow : warm, 0, 0.021, -0.075, [0.68, 1, 0.08], [0.08, 0, side * PI * 0.45]);
    mesh(arm, new T.TorusGeometry(0.052, 0.007, 8, 24), plate, 0, 0.19, 0, undefined, [PI / 2, 0, 0]);
  });
  const detail = parts(stage);
  for (const side of [-1, 1]) {
    detail.block(iron, side * 0.17, 0.16, -0.02, 0.11, 0.024, 0.37, 0.008);
    detail.block(side > 0 ? gold : steel, side * 0.24, 0.19, -0.11, 0.017, 0.012, 0.18, 0.003);
    detail.rod(brass, [side * 0.17, -0.08, -0.19], [side * 0.41, 0.04, 0.18], 0.009, 0.005, 14);
    for (let j = 0; j < 4; j++) detail.tube(j % 2 ? steel : iron, side * 0.24, 0.11, -0.16 + j * 0.1, 0.022, 0.075, 0.017, [0, 0, PI / 2], 20);
  }
  detail.build(root);
  root.fly = (time, q = 1) => {
    root.rotation.y = seed * 0.13 + 0.12 * sin(time * 0.29 + seed);
    root.rotation.z = 0.04 * sin(time * 0.71 + seed);
    core.scale.setScalar(1 + 0.045 * sin(time * 2.7 + seed));
    rings.rotation.set(time * 0.13, time * 0.08, -time * 0.11);
    glow.emissiveIntensity = (hostile ? 1.15 : 0.82) + q * (0.35 + 0.48 * sin(time * 2.2 + seed) ** 2);
  };
  return root;
}

// The weapon is attached to the patrol, while the target is fixed at
// the carrier's predicted position on the impact frame. Let the tail
// catch up to the strike before the firing ship passes the camera.
function executionRay(stage) {
  const root = new T.Group();
  const up = new T.Vector3(0, 1, 0);
  const segment = new T.Group();
  root.add(segment);
  for (const [radius, color, alpha] of [[0.006,0xfff4ce,1],[0.018,0xfa4521,0.57],[0.043,0xff290c,0.12]]) {
    const m = new T.MeshBasicMaterial({ color, transparent:true, opacity:alpha,
      blending:T.AdditiveBlending, depthWrite:false, toneMapped:false });
    segment.add(new T.Mesh(new T.CylinderGeometry(radius, radius * 0.42, 1, 8), m));
  }
  const spark = stage.lamp(root, 0, 0, 0, false, 0.36);
  spark.material.color.setHex(0xff5e37);
  root.fire = (from, target, age) => {
    root.visible = age > -0.46 && age < 0.09;
    if (!root.visible) return;
    const head = smooth(-0.21, 0, age);
    const tail = smooth(-0.05, 0.09, age);
    segment.visible = head > tail;
    segment.position.lerpVectors(from, target, (tail + head) / 2);
    segment.quaternion.setFromUnitVectors(up, target.clone().sub(from).normalize());
    segment.scale.y = Math.max(0.0001, (head - tail) * from.distanceTo(target));
    spark.position.lerpVectors(from, target, head);
    spark.material.opacity = (smooth(-0.46, -0.18, age) - tail) * 0.93;
  };
  return root;
}

// Use the very same child from Bay Six. One material ties the scan to
// her world position as she turns inside the projector.
function childSignal(stage) {
  const root = mina(stage);
  const clock = { value: 0 };
  const light = new T.ShaderMaterial({
    uniforms: { clock },
    transparent: true,
    vertexShader: `varying vec3 n, v;
      varying float height;
      void main() {
        n = normalize(normalMatrix * normal);
        vec4 p = modelViewMatrix * vec4(position, 1.);
        v = -p.xyz;
        height = (modelMatrix * vec4(position, 1.)).y;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `varying vec3 n, v;
      varying float height;
      uniform float clock;
      void main() {
        float rim = pow(1. - abs(dot(normalize(n), normalize(v))), 1.45);
        float wave = .5 + .5 * cos(680. * height - 7. * clock);
        float beam = exp(-95. * abs(fract(.38 * clock) - height));
        vec3 c = mix(vec3(.05,.29,.46), vec3(.7,1.,1.), rim);
        c += vec3(.25,.52,.64) * (beam + .3 * wave + .36 * max(n.y,0.));
        float level = smoothstep(.84, 1.40, clock) - smoothstep(8.84, 9.3, clock);
        float edge = mix(.19, .85, level) - height;
        if (edge < 0.) discard;
        c += vec3(.5,1.3,1.5) * exp(-85. * edge);
        gl_FragColor = vec4(c, .54 + .4 * rim + .06 * wave);
      }`,
  });
  root.traverse(part => {
    if (!part.isMesh) return;
    part.material = light;
    part.castShadow = false;
  });
  root.clock = clock;
  return root;
}

function memoryKey(stage) {
  const root = new T.Group();
  root.name = 'Oren Voss memory key';
  const dark = metal(stage, 0x17222f, 0.26, 0.89, 0.24);
  const trim = metal(stage, 0x9b683f, 0.24, 0.91, 0.22);
  const glow = lamp(0x73e8ef, 2.6);
  const code = lamp(0xffbb65, 1.35);
  const heart = mesh(root, new T.OctahedronGeometry(0.2, 3), glass(stage, 0x8de4eb, 0.68));
  const rings = new T.Group();
  root.add(rings);
  for (let i = 0; i < 4; i++)
    mesh(rings, new T.TorusGeometry(0.27 + i * 0.042, 0.013, 10, 64), i % 2 ? trim : dark, 0, 0, 0, undefined, [0.27 * i, 0.57 - i * 0.16, 0.41 * i]);
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10;
    mesh(root, new T.CylinderGeometry(0.012, 0.018, 0.22, 18), i % 3 ? dark : code, cos(a) * 0.29, sin(a) * 0.29, 0.03, undefined, [0, 0, a + PI / 2]);
    mesh(root, new T.SphereGeometry(0.021, 16, 10), i % 2 ? glow : code, cos(a) * 0.4, sin(a) * 0.4, -0.03);
  }
  root.pulse = (time) => {
    rings.rotation.set(time * 0.23, -time * 0.31, time * 0.17);
    heart.rotation.set(time * 0.17, time * 0.31, -time * 0.11);
    glow.emissiveIntensity = 1.7 + 1.2 * sin(time * 2.1) ** 2;
  };
  return root;
}

function memoryTwins(stage) {
  const root = new T.Group();
  root.name = 'two stolen Oren copies';
  const amber = lamp(0xffba63, 1.15);
  const cyanLight = lamp(0x76e9f1, 1.85);
  const dark = metal(stage, 0x111a25, 0.28, 0.86, 0.18);
  const scan = glass(stage, 0x7bdfe9, 0.44);
  const heads = [];
  for (const side of [-1, 1]) {
    const echo = new T.Group();
    echo.position.x = side * 0.45;
    root.add(echo);
    const face = mesh(echo, new T.SphereGeometry(0.18, 40, 26), scan, 0, 0.12, 0, [0.82, 1.12, 0.62]);
    heads.push(face);
    mesh(echo, new T.TorusGeometry(0.23, 0.018, 10, 48), dark, 0, 0.12, 0, undefined, [PI / 2, 0, 0]);
    mesh(echo, new T.TorusGeometry(0.27, 0.007, 8, 48), side < 0 ? cyanLight : amber, 0, 0.12, 0, undefined, [0.18, 0.4, 0]);
    for (let i = 0; i < 5; i++)
      mesh(echo, new T.CapsuleGeometry(0.016, 0.17, 7, 18), i % 2 ? dark : amber, side * 0.035, -0.1 - i * 0.07, (i % 2) * 0.04 - 0.03, undefined, [0.17 * i, 0, 0.2 * side]);
  }
  root.answer = (time) => {
    root.rotation.y = 0.11 * sin(time * 0.37);
    heads.forEach((head, i) => (head.position.y = 0.12 + 0.02 * sin(time * 1.8 + i * 2.1)));
    cyanLight.emissiveIntensity = 1.3 + sin(time * 2.3) ** 2;
    amber.emissiveIntensity = 0.7 + sin(time * 1.7 + 0.6) ** 2;
  };
  return root;
}

function commandCage(stage) {
  const root = new T.Group();
  root.name = 'pilot lock cage';
  const dark = metal(stage, 0x111824, 0.31, 0.86, 0.14);
  const glow = lamp(0xff7149, 2.25);
  const cold = lamp(0x6ee8f0, 1.5);
  const patrol = handPatrol(stage, 9, true);
  patrol.scale.setScalar(0.72);
  root.add(patrol);
  for (let i = 0; i < 4; i++) {
    const a = (TAU * i) / 4;
    mesh(root, new T.TorusGeometry(0.47 + i * 0.08, 0.023, 10, 68), i === 2 ? glow : dark, 0, 0, 0, undefined, [a * 0.17, a * 0.21, a]);
    mesh(root, new T.CylinderGeometry(0.014, 0.021, 0.84, 18), i % 2 ? cold : glow, cos(a) * 0.52, sin(a) * 0.52, 0, undefined, [0, 0, a + PI / 2]);
  }
  root.lock = (time) => {
    patrol.fly(time, 1);
    root.rotation.z = time * 0.12;
    glow.emissiveIntensity = 1.5 + sin(time * 3.1) ** 2;
  };
  return root;
}

function archive(stage) {
  const root = new T.Group();
  root.name = 'Open Hand outcome archive';
  const shell = metal(stage, 0x151c28, 0.27, 0.88, 0.2);
  const collar = metal(stage, 0x4a5363, 0.33, 0.72, 0.1);
  const cyanLight = lamp(0x72e9f0, 2.25);
  const amber = lamp(0xffb86a, 1.35);
  const cores = [];
  for (let i = 0; i < 3; i++) {
    const a = (TAU * i) / 3 + 0.2;
    const core = new T.Group();
    core.position.set(cos(a) * 0.84, 0.05 * sin(a * 3), sin(a) * 0.42);
    core.rotation.y = -a + PI / 2;
    root.add(core);
    mesh(core, new T.CapsuleGeometry(0.16, 0.5, 12, 36), shell, 0, 0, 0, [0.74, 1, 0.53], [0, 0, PI / 2]);
    mesh(core, new T.CapsuleGeometry(0.086, 0.38, 10, 28), glass(stage, 0x8ee5eb, 0.62), 0, 0.013, -0.005, [0.68, 1, 0.31], [0, 0, PI / 2]);
    for (let j = 0; j < 4; j++) {
      mesh(core, new T.TorusGeometry(0.14 + j * 0.022, 0.009, 8, 42), j % 2 ? collar : cyanLight, 0, (j - 1.5) * 0.09, 0, undefined, [PI / 2, 0.12 * j, 0]);
      mesh(core, new T.SphereGeometry(0.016, 14, 9), j % 2 ? amber : cyanLight, 0.18, (j - 1.5) * 0.09, -0.022);
    }
    cores.push(core);
  }
  for (let i = 0; i < 18; i++) {
    const a = (TAU * i) / 18;
    mesh(root, new T.CapsuleGeometry(0.022, 0.34 + (i % 3) * 0.1, 8, 24), i % 4 ? shell : collar, cos(a) * 1.23, -0.12, sin(a) * 0.62, [0.69, 1, 0.38], [0.28 * sin(a), -a, 0.14 * cos(a)]);
  }
  root.turn = (time, power = 1) => {
    root.rotation.y = time * 0.075;
    cores.forEach((core, i) => {
      core.position.y = 0.055 * sin(time * (0.9 + i * 0.11) + i);
      core.rotation.z = 0.05 * sin(time + i);
    });
    cyanLight.emissiveIntensity = 1.35 + power * (0.8 + sin(time * 1.9) ** 2);
    amber.emissiveIntensity = 0.85 + 0.5 * sin(time * 1.3 + 1) ** 2;
  };
  return root;
}

function waterSiphon(stage) {
  const root = new T.Group();
  root.name = 'Carthis ocean drain';
  const water = new T.MeshPhysicalMaterial({
    color: 0x126a8c,
    emissive: 0x083a58,
    emissiveIntensity: 0.24,
    roughness: 0.08,
    metalness: 0.08,
    transmission: 0.18,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    envMap: stage.probe,
    envMapIntensity: 1.1,
  });
  const foam = lamp(0x4ea8bf, 0.38);
  const threads = [];
  for (let i = 0; i < 9; i++) {
    const a = (TAU * i) / 9;
    const item = tube(
      root,
      i % 4 ? water : foam,
      [
        [cos(a) * (1.54 + (i % 3) * 0.08), -1.16 - (i % 2) * 0.14, sin(a) * 0.7],
        [cos(a + 0.48) * 0.98, -0.31, sin(a + 0.48) * 0.36],
        [cos(a + 1.08) * 0.22, 0.36, sin(a + 1.08) * 0.09],
      ],
      0.016 - (i % 3) * 0.002,
      38,
    );
    threads.push(item);
  }
  root.flow = (time, power = 1) => {
    root.rotation.y = time * 0.11;
    root.position.y = -0.08 + 0.04 * sin(time * 0.71);
    threads.forEach((item, i) => (item.rotation.z = 0.12 * sin(time * 1.4 + i)));
    foam.emissiveIntensity = 0.18 + power * (0.19 + 0.24 * sin(time * 2.4) ** 2);
  };
  return root;
}

function capital(stage, name, x, y, z, size, yaw, pitch = 0, roll = 0, cold = true) {
  const actor = stage.put(name, () => dreadnought(stage, { cold, fleet: false }), x, y, z, size, yaw, pitch, roll);
  actor.animate(stage.t);
  return actor;
}

function orbit(stage, set, tint = [0.19, 0.5, 0.76], danger = false) {
  set.orbit(tint, danger ? [0.34, 0.09, -1] : [-0.31, 0.15, -1], danger ? [0.12, -0.84, -0.52] : [-0.15, -0.82, -0.55], {
    ice: danger ? 0 : 1,
  });
  stage.light(danger ? 0xff9354 : 0xd0edff, danger ? 3.25 : 2.35, danger ? 1.46 : 1.12, -0.3, 0.64, -0.59);
  stage.rim.color.setHex(danger ? 0xff6a4b : 0x67d9ed);
  stage.fill.intensity = danger ? 0.17 : 0.11;
}

function threeMoons(stage, offset = 0, threat = false) {
  const data = [
    [-3.92, -0.29, -7.66, 1.38],
    [0.03, 0.38, -11.31, 1.69],
    [4.72, 1.08, -16.42, 2.02],
  ];
  data.forEach(([x, y, z, scale], index) => {
    const signalPower = 0.1 + 0.52 * sin(stage.t * 1.25 + index * 1.9 + offset) ** 2;
    stage
      .put('reckoning-moon-' + index, moon, x, y, z, scale, 0.12 * index, -0.14 + index * 0.08, 0.1 * index)
      .signal(signalPower + (threat && index === 1 ? 0.32 : 0));
  });
}

// Directing is deliberately explicit: every frame is an authored event and
// every event either establishes evidence, asks a human question, reveals a
// consequence, or hands the player a concrete job.
export function direct(stage, set, shot, s) {
  const { t, q, put, travel, focus, particles, ship } = stage;
  const { desk, crew, screen, reconstruction } = set;
  switch (shot) {
    case 'r15-arrival': {
      orbit(stage, set, [0.22, 0.42, 0.8]);
      put('r15-fold', () => gate(stage), 0.2, 0.24, -7.92, 3.18, 0.03, 0.11).pulse(t, 0.78);
      threeMoons(stage, 0.1);
      travel([-2.63, 1.43, 4.82, -0.23, 0.2, -7.71, 0.1, 39], [1.42, 0.59, 3.32, 0.21, 0.12, -7.81, -0.08, 36]);
      break;
    }
    case 'r15-memory': {
      orbit(stage, set, [0.18, 0.49, 0.74]);
      desk();
      crew('voss', -0.22, -0.9, -1.65, -0.08, 0.34 - 0.51 * q, 0.12 + 0.13 * q, 0.69, 0.08);
      put('r15-key', () => memoryKey(stage), 0.31, 0.13, 0.16, 0.66, 0.29, -0.13, -0.06).pulse(t);
      travel([1.07, 0.87, 0.96, -0.08, 0.72, -1.5, 0.06, 32], [-0.19, 0.56, 0.66, -0.13, 0.48, 0.08, -0.05, 29]);
      focus(1.17, 2.9);
      break;
    }
    case 'r15-three-moons': {
      orbit(stage, set, [0.3, 0.34, 0.88]);
      threeMoons(stage, 0.9);
      // A copied identity is the transmitter. The three moons remain visible
      // behind it, instead of asking a second giant gate to tell the story.
      put('r15-relay-key', () => memoryKey(stage), -0.14, 0.18, -8.37, 1.34, 0.18, 0.08).pulse(t);
      travel([-1.72, 0.57, 3.26, -1.26, -0.04, -8.65, -0.08, 35], [1.51, 0.89, 4.54, 0.62, 0.22, -11.4, 0.08, 37]);
      break;
    }
    case 'r15-breath': {
      orbit(stage, set, [0.16, 0.53, 0.8]);
      desk();
      crew('voss', 0.38, -0.9, -1.75, -0.55, -0.22 + 0.44 * q, 0.1, 0.51, 0.04);
      screen('call', -0.79, 0.34, -0.91, 0.39, 0.15, -0.05);
      put('r15-breath-key', () => memoryKey(stage), -0.22, 0.17, -0.14, 0.44, -0.42).pulse(t + 0.5);
      travel([-0.45, 0.74, 0.62, 0.24, 0.68, -1.54, -0.03, 29], [0.31, 0.56, 0.39, 0.27, 0.46, -1.57, 0.04, 27]);
      focus(1.16, 2.7);
      break;
    }
    case 'r15-hunt': {
      orbit(stage, set, [0.28, 0.25, 0.76], true);
      threeMoons(stage, 1.6, true);
      capital(stage, 'r15-choir-a', -1.96 + 1.08 * q, -0.52, -3.4 - 4.2 * q, 1.12, 0.38, 0.08, -0.12, true);
      capital(stage, 'r15-choir-b', 1.84 - 1.21 * q, 0.38, -5.65 - 3.2 * q, 0.82, -0.46, 0.02, 0.19, true);
      put('r15-hunter', () => handPatrol(stage, 4, true), 0.01, 0.6, -2.2 - 3.6 * q, 1.12, 0.2).fly(t, 1);
      travel([2.61, 1.42, 4.18, -0.4, 0.12, -5.57, 0.13, 39], [-1.12, 0.47, 3.35, 0.16, 0.05, -7.33, -0.1, 36]);
      break;
    }
    case 'r15-order': {
      orbit(stage, set, [0.16, 0.38, 0.69], true);
      desk();
      crew('vale', -0.31, -0.9, -1.66, -0.17, 0.35 - 0.4 * q, 0.08, 0.48, 0.02);
      put('r15-order-key', () => memoryKey(stage), 0.46, 0.16, -0.11, 0.37, -0.14).pulse(t);
      travel([0.84, 0.78, 0.74, -0.15, 0.68, -1.55, 0.03, 29], [-0.35, 0.61, 0.49, -0.14, 0.49, -1.53, -0.04, 28]);
      break;
    }
    case 'r16-key': {
      orbit(stage, set, [0.31, 0.45, 0.85]);
      desk();
      crew('voss', -0.52, -0.9, -1.72, 0.47, 0.32 - 0.47 * q, 0.1, 0.74, 0.05);
      put('r16-key', () => memoryKey(stage), 0.13, 0.13, 0.19, 0.98, 0.24, -0.1, 0.08).pulse(t);
      travel([-1.12, 0.97, 0.98, -0.26, 0.74, -1.55, 0.04, 33], [0.05, 0.61, 0.7, 0.1, 0.47, 0.09, -0.06, 30]);
      focus(1.15, 2.6);
      break;
    }
    case 'r16-warning': {
      orbit(stage, set, [0.25, 0.5, 0.81]);
      desk();
      crew('sen', -0.42, -0.9, -1.64, 0.39, 0.12 - 0.43 * q, 0.17, 0.48, 0.07);
      put('r16-warning-gate', () => gate(stage), 0.67, 0.34, -3.62, 1.56, -0.13, 0.03).pulse(t, 0.62);
      travel([0.91, 0.97, 1.08, -0.16, 0.73, -1.45, 0.1, 33], [-0.39, 0.62, 0.72, -0.1, 0.48, -1.44, -0.06, 30]);
      break;
    }
    case 'r16-twins': {
      orbit(stage, set, [0.23, 0.4, 0.78]);
      put('r16-twins', () => memoryTwins(stage), 0.08, 0.04, -1.74, 2.24, 0.1).answer(t);
      travel([-1.15, 0.67, 2.23, 0.03, 0.1, -1.73, 0.1, 36], [0.86, 0.34, 1.35, 0.08, 0.09, -1.75, -0.05, 34]);
      focus(3.18, 2.1);
      break;
    }
    case 'r16-terms': {
      orbit(stage, set, [0.2, 0.39, 0.78], true);
      put('r16-cage', () => commandCage(stage), 0.02, 0.11, -3.21, 2.33, 0.2, 0.18).lock(t);
      put('r16-back-gate', () => gate(stage, 'threat'), 0.22, 0.11, -8.25, 3.05, -0.19, 0.08).pulse(t, 0.84);
      travel([1.72, 0.83, 3.93, 0.02, 0.12, -3.21, -0.11, 38], [-1.16, 0.16, 2.36, 0.02, 0.08, -3.21, 0.08, 34]);
      break;
    }
    case 'r16-power': {
      orbit(stage, set, [0.05, 0.3, 0.59], true);
      put('r16-drain', () => waterSiphon(stage), 0.02, -0.23, -4.72, 2.31, 0.06, 0.2).flow(t, 1);
      put('r16-power-gate', () => gate(stage, 'threat'), 0.04, 1.04, -6.68, 2.32, 0.08, 0.08).pulse(t, 1);
      travel([-2.12, 0.63, 3.88, 0.07, 0.25, -5.34, 0.06, 41], [1.08, 1.07, 2.92, 0.04, 0.31, -5.5, -0.1, 37]);
      break;
    }
    case 'r16-order': {
      orbit(stage, set, [0.18, 0.29, 0.68], true);
      capital(stage, 'r16-ninth', -0.7 + 0.77 * q, -0.22, -2.85 - 2.75 * q, 1.52, -0.2, 0.03, 0.08, false);
      for (let i = 0; i < 3; i++) put('r16-sentry-' + i, () => handPatrol(stage, 11 + i, true), (i - 1) * 0.88, 0.29 * sin(t + i), -3.8 - i * 1.14, 0.67, 0.23 * i).fly(t, 1);
      travel([2.27, 1.08, 4.51, -0.02, 0.07, -5.69, -0.13, 40], [-1.2, 0.37, 3.16, 0.12, 0.06, -5.42, 0.07, 36]);
      break;
    }
    case 'r17-yard': {
      orbit(stage, set, [0.31, 0.22, 0.58], true);
      put('r17-yards-gate', () => gate(stage, 'threat'), 0.11, 0.25, -8.1, 3.61, 0.01, 0.12).pulse(t, 0.92);
      for (let i = 0; i < 7; i++) {
        const rank = Math.floor(i / 3);
        put('r17-patrol-' + i, () => handPatrol(stage, i + 22, true), (i % 3 - 1) * 1.2 + 0.16 * sin(t + i), (rank - 1) * 0.52, -2.9 - rank * 1.42 - 0.08 * sin(t * 0.5 + i), 0.74, 0.1 * i).fly(t, 0.86);
      }
      travel([2.75, 1.32, 5.08, -0.05, 0.06, -5.34, 0.11, 40], [-1.64, 0.38, 3.3, 0.07, -0.03, -5.23, -0.09, 36]);
      break;
    }
    case 'r17-patrol': {
      orbit(stage, set, [0.25, 0.22, 0.57], true);
      for (let i = 0; i < 5; i++) put('r17-hand-' + i, () => handPatrol(stage, 33 + i, true), (i - 2) * 0.54, 0.13 * sin(t + i), -2.22 - 0.35 * Math.abs(i - 2), 1.12 - i * 0.05, -0.17 + i * 0.1).fly(t, 1);
      travel([-2.09, 0.71, 3.04, 0, 0.1, -2.65, -0.13, 38], [1.21, 0.28, 2.21, 0.1, 0.08, -2.46, 0.08, 34]);
      focus(4.7, 1.9);
      break;
    }
    case 'r17-offer': {
      orbit(stage, set, [0.2, 0.37, 0.67], true);
      desk();
      crew('sen', -0.42, -0.9, -1.66, 0.38, -0.18 + 0.37 * q, 0.2, 0.55, 0.07);
      put('r17-offer-patrol', () => handPatrol(stage, 47, true), 0.82, 0.3, -1.11, 0.38, -0.12).fly(t, 0.7);
      put('r17-offer-key', () => memoryKey(stage), -0.52, 0.17, -0.26, 0.33, 0.11).pulse(t);
      travel([0.72, 0.79, 0.71, -0.17, 0.68, -1.55, 0.05, 29], [-0.42, 0.59, 0.47, -0.13, 0.47, -1.54, -0.04, 28]);
      break;
    }
    case 'r17-lie': {
      orbit(stage, set, [0.19, 0.33, 0.66], true);
      desk();
      crew('voss', 0.34, -0.9, -1.72, -0.48, -0.19 + 0.44 * q, 0.1, 0.58, 0.05);
      put('r17-voices', () => memoryTwins(stage), -0.5, 0.28, -1.02, 0.49, -0.17).answer(t);
      travel([-0.38, 0.76, 0.62, 0.25, 0.68, -1.55, -0.03, 29], [0.35, 0.57, 0.4, 0.24, 0.46, -1.58, 0.04, 27]);
      focus(1.13, 2.7);
      break;
    }
    case 'r17-reveal': {
      orbit(stage, set, [0.25, 0.18, 0.56], true);
      put('r17-loop-gate-a', () => gate(stage, 'threat'), -1.59, 0.2, -7.4, 1.55, 0.33, 0.12).pulse(t, 0.9);
      put('r17-loop-gate-b', () => gate(stage, 'threat'), 1.66, 0.64, -10.1, 1.85, -0.32, 0.07).pulse(t + 1.4, 0.9);
      put('r17-ghosts', spectralFleet, 0, -0.18, -1.5, 2.4, 0.08, 0.02, 0.12).print(t, q);
      capital(stage, 'r17-past-ninth', -0.52 + 0.94 * q, 0.1, -3.05, 1.06, 0.18, 0.08, 0.12, false);
      travel([2.37, 1.65, 5.7, 0.01, 0.07, -6.55, -0.11, 41], [-1.41, 0.53, 3.8, 0.04, 0.07, -6.74, 0.1, 38]);
      break;
    }
    case 'r17-order': {
      orbit(stage, set, [0.22, 0.18, 0.49], true);
      desk();
      crew('vale', -0.27, -0.9, -1.63, -0.16, 0.26 - 0.41 * q, 0.08, 0.48, 0.03);
      put('r17-command-archive', () => archive(stage), 1.15, 0.32, -4.7, 1.35, -0.33).turn(t, 1);
      put('r17-order-key', () => memoryKey(stage), -0.51, 0.17, -0.28, 0.32, 0.1).pulse(t);
      travel([0.84, 0.78, 0.72, -0.13, 0.68, -1.55, 0.04, 29], [-0.39, 0.6, 0.5, -0.12, 0.49, -1.54, -0.04, 28]);
      break;
    }
    case 'r18-sea': {
      stage.air('storm', true, -0.27, 0.09);
      stage.light(0xbde9ff, 2.38, 1.55, -0.26, 0.6, -0.64);
      put('r18-sea-gate', () => gate(stage, 'threat'), 0.18, 1.78, -5.47, 2.87, 0.13, 0.06).pulse(t, 0.94);
      put('r18-sea-archive', () => archive(stage), -0.17, 0.13, -1.46, 1.63, 0.04).turn(t, 0.84);
      put('r18-sea-drain', () => waterSiphon(stage), 0.11, 0.12, -3.12, 1.31, 0.05).flow(t, 0.82);
      travel([2.26, 1.48, 5.44, 0.06, 0.42, -3.73, 0.11, 39], [-1.43, 0.66, 3.72, 0.01, 0.34, -3.18, -0.08, 36]);
      particles(true);
      break;
    }
    case 'r18-mina':
    case 'r18-order': {
      // Stay on one side of the line. Match Sen's lifted head across
      // the reverse, then follow Vale's eyes back down to the child.
      const reverse = shot === 'r18-order';
      const time = reverse ? t + 5.5 : t;
      const lookUp = smooth(3.48, 4.52, time);
      const answer = smooth(5.6, 6.48, time);
      const lookDown = smooth(7.36, 8.35, time);
      orbit(stage, set, [0.12, 0.37, 0.61]);
      stage.light(0xffc696, 3.46, 2.04, -0.53, 0.44, -0.37);
      stage.rim.color.setHex(0x72daff);
      put('r18-gallery', bridge, 0, -0.9, -1.42, 1.38);
      put('desk', worktop);
      const sen = crew('sen', -0.67, -0.9, -1.62, 0.84, -0.23 + 0.78 * lookUp,
        0.38 - 0.49 * lookUp, 0.2, 0.22 - 0.17 * lookUp);
      // Reach with the hand nearest the projection. He stops short and
      // drops his hand on the second half of the line.
      const reach = smooth(0.36, 2.2, time) - smooth(3.21, 4.83, time);
      const { shoulder, forearm } = sen.arms[1];
      shoulder.rotation.set(-0.18 - 0.87 * reach, -0.15 - 0.76 * reach, -0.08);
      forearm.rotation.set(-0.18 - 0.48 * reach, -0.14 - 0.3 * reach, 0.16);
      crew('vale', 0.76, -0.9, -1.58, -0.89, 0.14 - 0.7 * answer + 0.63 * lookDown,
        0.34 - 0.39 * answer + 0.43 * lookDown, 0.15 + 0.59 * lookDown, 0.06 + 0.17 * lookDown);
      put('r18-mina-seal', memoryKey, 0, 0.1, -0.88, 0.27, 0.21).pulse(time);
      const echo = put('r18-child', childSignal, 0, 0.24, -0.88, 0.46, -0.87 + 0.44 * sin(time));
      echo.watch(time);
      echo.clock.value = time;
      const signal = smooth(0.8, 1.2, time) - smooth(8.89, 9.31, time);
      const spill = put('r18-signal-light', () => new T.PointLight(0x58eeff, 0, 1.55, 2), 0, 0.48, -0.88);
      spill.intensity = signal * (0.53 + 0.06 * sin(19 * time));
      if (reverse) {
        travel([-1.06, 0.96, -0.75, 0.62, 0.74, -1.53, -0.012, 29],
          [-0.08, 0.62, 0.25, 0.33, 0.59, -1.38, 0.014, 34]);
        focus(2.27 - 0.97 * lookDown, 3.6);
      } else {
        travel([0.43, 0.73, 0.32, -0.26, 0.46, -1.16, 0.024, 36],
          [-0.05, 0.74, -0.26, -0.52, 0.71, -1.55, -0.014, 25], 0.52 * q + 0.48 * lookUp);
        focus(1.27 + 0.27 * lookUp, 4.2);
      }
      break;
    }
    case 'r18-answer': {
      orbit(stage, set, [0.28, 0.16, 0.43], true);
      stage.light(0xffca9a, 3.78, 2.34, 0.48, 0.59, 0.44);
      stage.rim.color.setHex(0x78e4ef);
      stage.fill.color.setHex(0x364b68);
      stage.fill.intensity = 0.31;
      const roll = smooth(carrierHits[0], 5.8, t);
      const sink = smooth(carrierHits[3], 6.4, t);
      ship(1, t, -0.38 + 0.14 * t, -0.1 - 0.42 * sink, -2.68, 4.22,
        1.37 + 0.18 * roll, 0.03 + 0.29 * roll, -0.05 - 0.89 * roll);
      const patrols = [
        [-1.82, 0.48, -2.06, 0.56, 0.31],
        [1.88, 0.33, -2.28, 0.51, -0.33],
        [-1.23, -0.48, -2.32, 0.44, 0.16],
        [1.27, -0.28, -3.54, 0.42, -0.19],
      ].map(([x, y, z, size, yaw], i) => {
        const pass = smooth(2 + 0.4 * i, 5.95, t);
        const patrol = put('r18-execution-' + i, () => handPatrol(stage, 61 + i, true),
          x * (1.21 - 0.16 * t) + pass * yaw * 2, y + 0.09 * sin(t + i) + pass * y, z + pass * 4.1, size, yaw);
        patrol.fly(t, 1);
        patrol.rotation.y += yaw * 2.8 * pass;
        return patrol;
      });
      let jolt = 0;
      for (const [i, [dx, y, z, scale]] of [
        [-0.73, 0.04, -2.39, 0.29],
        [0.78, -0.06, -2.28, 0.39],
        [-0.27, -0.17, -2.31, 0.34],
        [0.14, 0.08, -2.42, 0.68],
      ].entries()) {
        const at = carrierHits[i];
        const age = t - at;
        const x = -0.38 + 0.14 * at + dx;
        if (i < 3) put('r18-ray-' + i, executionRay).fire(patrols[i].position, new T.Vector3(x, y, z), age);
        const burst = put('r18-burst-' + i, interceptFx, x + 0.13 * age, y - 0.39 * sink, z, scale);
        burst.hit(age);
        if (age >= 0) {
          burst.children.find(n => n.isPointLight).intensity *= scale * scale;
          jolt += scale * Math.exp(-6 * age) * sin(age * 52);
        }
      }
      travel([1.42, 0.68, 3.57, -0.1, 0.03, -2.76, -0.08, 34],
        [-0.83, 0.09, 2.42, 0.22, -0.17, -2.72, 0.05, 32]);
      stage.camera.rotateZ(0.025 * jolt);
      stage.camera.rotateX(-0.012 * jolt);
      focus(5.98 - 1.19 * q, 2.25);
      break;
    }
    case 'r18-vault': {
      orbit(stage, set, [0.22, 0.33, 0.71], true);
      put('r18-vault', () => archive(stage), 0.03, 0.18, -3.74, 2.86, 0.08, 0.11).turn(t, 1);
      put('r18-vault-gate', () => gate(stage, 'threat'), -0.21, 0.64, -8.18, 2.88, -0.1, 0.08).pulse(t, 0.78);
      put('r18-vault-courier', courier, 1.36 - 1.21 * q, 0.48, -1.35 - 1.9 * q, 0.43, -0.31, 0.08).scan(t);
      travel([-1.98, 1.12, 4.51, 0.02, 0.15, -4.15, 0.11, 39], [1.03, 0.39, 2.84, 0.06, 0.1, -3.69, -0.08, 35]);
      break;
    }
    case 'r18-order2': {
      orbit(stage, set, [0.17, 0.31, 0.65], true);
      desk();
      crew('vale', -0.27, -0.9, -1.65, -0.16, 0.29 - 0.39 * q, 0.08, 0.48, 0.03);
      put('r18-mission-cores', () => archive(stage), 1.06, 0.31, -4.38, 1.29, -0.36).turn(t, 1.2);
      put('r18-order-key', () => memoryKey(stage), -0.51, 0.17, -0.28, 0.33, 0.1).pulse(t);
      travel([0.84, 0.78, 0.72, -0.13, 0.68, -1.55, 0.04, 29], [-0.39, 0.6, 0.5, -0.12, 0.49, -1.54, -0.04, 28]);
      break;
    }
    case 'r18e-loop': {
      orbit(stage, set, [0.27, 0.16, 0.52], true);
      put('r18-loop-gate-a', () => gate(stage, 'threat'), -1.51, 0.25, -7.58, 1.66, 0.21, 0.13).pulse(t, 1);
      put('r18-loop-gate-b', () => gate(stage, 'threat'), 1.56, 0.66, -10.57, 1.88, -0.24, 0.08).pulse(t + 0.9, 0.97);
      put('r18-loop-ghosts', spectralFleet, 0, -0.16, -1.42, 2.54, 0.07, 0.02, 0.11).print(t, q);
      capital(stage, 'r18-loop-ninth', -0.41 + 0.87 * q, 0.08, -3.18, 1.11, 0.16, 0.05, 0.08, false);
      travel([2.64, 1.58, 5.92, 0.02, 0.04, -6.85, -0.12, 41], [-1.54, 0.47, 3.67, 0.03, 0.06, -6.88, 0.1, 37]);
      break;
    }
    case 'r18e-price': {
      orbit(stage, set, [0.18, 0.34, 0.7], true);
      desk();
      crew('voss', -0.39, -0.9, -1.71, 0.39, 0.27 - 0.43 * q, 0.08, 0.56, 0.06);
      ship(1, t, 0.73, 0.36, -3.82, 1.26, -0.2, 0.03, 0.02);
      put('r18-price-key', () => memoryKey(stage), -0.5, 0.17, -0.28, 0.31, 0.11).pulse(t);
      travel([0.78, 0.78, 0.74, -0.14, 0.68, -1.55, 0.04, 29], [-0.43, 0.6, 0.5, -0.11, 0.49, -1.54, -0.04, 28]);
      break;
    }
    case 'r18e-genocide': {
      orbit(stage, set, [0.31, 0.1, 0.32], true);
      stage.light(0xffb976, 3.84, 2.36, 0.51, 0.61, 0.42);
      stage.rim.color.setHex(0x74dce8);
      stage.fill.color.setHex(0x3b405e);
      stage.fill.intensity = 0.32;
      ship(1, t, -0.02 + 0.06 * q, -0.15, -2.7, 4.38, 1.39, 0.02, -0.06);
      const killRing = [
        [-1.94, 0.54, -2.01, 0.52, 0.36],
        [1.96, 0.39, -2.23, 0.51, -0.38],
        [-1.38, -0.12, -3.33, 0.43, 0.17],
        [1.42, -0.04, -3.56, 0.43, -0.18],
        [0.08, 0.85, -4.76, 0.39, 0.02],
      ];
      killRing.forEach(([x, y, z, size, yaw], i) =>
        put('r18e-hand-' + i, () => handPatrol(stage, 77 + i, true), x, y + 0.045 * sin(t + i), z, size, yaw).fly(t, 1),
      );
      particles(true);
      travel([1.58, 0.76, 3.72, 0.03, 0.02, -2.81, -0.09, 35], [-0.54, 0.39, 2.65, 0.03, -0.04, -2.76, 0.06, 32]);
      focus(1.04, 2.1);
      break;
    }
    case 'r18e-ocean': {
      const drought = smooth(0.08, 0.81, q);
      stage.expose(t, [0.04, -0.11, -1], 0.89, [0.55, 0.23, -1], [lerp(0.05, 0.58, drought), lerp(0.4, 0.19, drought), lerp(0.73, 0.12, drought)], [0.02, 0.18, 0.28], { drought });
      put('r18e-ocean-drain', () => waterSiphon(stage), 0.05, -0.17, -3.26, 2.84, 0.12, 0.07).flow(t, 1.2);
      put('r18e-ocean-gate', () => gate(stage, 'threat'), 0.08, 1.51, -5.57, 2.5, 0.08, 0.09).pulse(t, 1.24);
      travel([-2.03, 0.8, 4.34, 0.06, 0.24, -4.21, 0.07, 41], [1.23, 1.12, 3.18, 0.05, 0.34, -4.28, -0.08, 37]);
      break;
    }
    case 'r18e-return': {
      orbit(stage, set, [0.16, 0.41, 0.75]);
      capital(stage, 'r18e-ninth-a', -1.24 + 0.91 * q, -0.14, -2.28 - 4.44 * q, 1.62, 2.88, -0.04, -0.1, false);
      capital(stage, 'r18e-ninth-b', 1.17 - 0.78 * q, 0.24, -3.21 - 4.58 * q, 1.18, 3.23, 0.03, 0.1, false);
      ship(1, t, 0.11, -0.08, -1.92 - 4.11 * q, 1.31, 3.08, 0.03, -0.07);
      travel([-1.94, 0.85, 4.78, 0, 0.05, -4.48, 0.11, 39], [0.86, 0.59, 2.94, 0.04, 0.05, -7.85, -0.1, 37]);
      break;
    }
    default:
      // This module only owns the fixed-board r-shots. Leaving unknown shots
      // untouched lets the main director retain its normal fallback safely.
      break;
  }
}
