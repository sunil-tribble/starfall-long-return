// The capital ships are authored as a family rather than borrowed from the
// skirmish roster.  Their large forms stay readable at a distance, while the
// nested armour, cooling trunks and service lights hold up when the camera
// reaches a hull.  Nothing here is a billboard or a low-resolution proxy.
import {
  group,
  mount,
  parts,
  hands,
  tau,
  seeded,
  ink,
  iron,
  steel,
  cream,
  brass,
  orange,
  cyan,
  gold,
} from './workshop.js';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;

function weathered(material, phase) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      `varying vec3 fleetLocal;\n` +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfleetLocal=position;');
    shader.fragmentShader =
      `varying vec3 fleetLocal;\n` +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
      vec3 fleetCell=fleetLocal*vec3(31.7,47.3,29.1)+vec3(${phase}.13,${phase}.71,${phase}.37);
      float etched=abs(sin(fleetCell.z*.43+.13*sin(fleetCell.x*.37)));
      float crossCut=abs(sin(fleetCell.x*.17+fleetCell.z*.081));
      float seam=max(smoothstep(.996,.9995,etched),.46*smoothstep(.998,.9997,crossCut));
      float micro=fract(sin(dot(floor(fleetCell*2.7),vec3(12.9898,78.233,37.719)))*43758.5453);
      float scar=smoothstep(.79,.965,micro)*smoothstep(.36,.83,abs(sin(fleetCell.x*2.7-fleetCell.z)));
      diffuseColor.rgb*=1.-.09*seam-.075*scar;
      roughnessFactor=clamp(roughnessFactor+.11*seam+.1*scar,0.,1.);`,
      );
  };
  material.customProgramCacheKey = () => `fleet-weathered-${phase}`;
  return material;
}

function materials(stage, cold = false) {
  const envMap = stage.probe;
  const physical = (color, roughness, metalness = 0.9, clearcoat = 0) =>
    weathered(
      new T.MeshPhysicalMaterial({
        color,
        roughness,
        metalness,
        clearcoat,
        clearcoatRoughness: 0.16,
        envMap,
        envMapIntensity: 0.88,
      }),
      Math.round(color),
    );
  const lamps = (color, intensity = 2.5) =>
    new T.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: intensity,
      roughness: 0.2,
      metalness: 0.28,
    });
  return {
    hull: physical(cold ? 0x0b111b : 0x0d141f, cold ? 0.31 : 0.28, 0.94, 0.24),
    armor: physical(cold ? 0x1b2832 : 0x202c38, 0.37, 0.86, 0.1),
    ceramic: physical(cold ? 0x1c2a2f : 0x202a30, cold ? 0.52 : 0.54, 0.57, 0.08),
    shadow: physical(0x070b11, 0.46, 0.67),
    copper: physical(0x9e5b30, 0.27, 0.92, 0.16),
    glass: new T.MeshPhysicalMaterial({
      color: cold ? 0x65b9d0 : 0x568db4,
      metalness: 0.12,
      roughness: 0.09,
      transmission: 0.11,
      transparent: true,
      opacity: 0.88,
      envMap,
      envMapIntensity: 1.3,
    }),
    cyan: lamps(cold ? 0x4bc9e6 : 0x2d80b7, 1.28),
    amber: lamps(0xe16c28, 1.45),
    red: lamps(0xc72d24, 1.18),
    pale: lamps(0x9cc9d1, 0.9),
  };
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0, scale, rotation) {
  const item = mount(parent, new T.Mesh(geometry, material), x, y, z);
  if (scale) item.scale.fromArray(scale);
  if (rotation) item.rotation.set(...rotation);
  item.castShadow = item.receiveShadow = true;
  return item;
}

function cylinder(
  parent,
  material,
  radius,
  length,
  x,
  y,
  z,
  rotation = [PI / 2, 0, 0],
  top = radius,
  radial = 40,
) {
  return mesh(
    parent,
    new T.CylinderGeometry(top, radius, length, radial, 2),
    material,
    x,
    y,
    z,
    undefined,
    rotation,
  );
}

function capsule(parent, material, radius, length, x, y, z, scale = [1, 1, 1], rotation = [PI / 2, 0, 0]) {
  return mesh(parent, new T.CapsuleGeometry(radius, length, 10, 42), material, x, y, z, scale, rotation);
}

function panel(parent, material, points, depth, x = 0, y = 0, z = 0, rotation) {
  const shape = new T.Shape();
  shape.moveTo(...points[0]);
  for (let i = 1; i < points.length; i++) shape.lineTo(...points[i]);
  shape.closePath();
  const geometry = new T.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: Math.min(0.018, depth * 0.36),
    bevelThickness: Math.min(0.018, depth * 0.36),
    curveSegments: 8,
  });
  geometry.center();
  return mesh(parent, geometry, material, x, y, z, undefined, rotation);
}

function louver(parent, materials, x, y, z, yaw = 0, scale = 1) {
  const detail = parts(materials.stage);
  for (let i = 0; i < 9; i++) {
    const dz = (i - 4) * 0.019 * scale;
    detail.block(iron, 0, 0, dz, 0.13 * scale, 0.006 * scale, 0.038 * scale, 0.003 * scale, [0.12, 0, 0]);
    detail.block(
      i % 3 === 1 ? orange : ink,
      0,
      0.006 * scale,
      dz + 0.003 * scale,
      0.115 * scale,
      0.002 * scale,
      0.01 * scale,
    );
  }
  const root = group(parent, x, y, z);
  root.rotation.y = yaw;
  detail.build(root);
  return root;
}

function greebleBelt(stage, parent, materials, y = 0) {
  const b = parts(stage);
  // Recessed gun deck, cable runs, hatch lips and antenna bases.  They are
  // deliberately very thin so their shadows read as machining rather than
  // a stack of toy blocks.
  for (const side of hands) {
    for (let i = 0; i < 11; i++) {
      const z = -0.99 + i * 0.19;
      const x = side * (0.23 + 0.035 * sin(i * 1.71));
      b.block(i % 4 === 0 ? cream : iron, x, y + 0.026 * (i % 2), z, 0.046, 0.021, 0.088, 0.009);
      b.block(i % 5 === 0 ? gold : ink, side * 0.255, y + 0.048, z, 0.008, 0.009, 0.054, 0.003);
      b.rod(
        steel,
        [side * 0.188, y + 0.035, z - 0.052],
        [side * 0.285, y + 0.075, z + 0.049],
        0.007,
        0.005,
        12,
      );
    }
    for (let i = 0; i < 4; i++) {
      const z = -0.63 + i * 0.43;
      b.hose(
        side > 0 ? brass : steel,
        [
          [side * 0.16, y + 0.035, z - 0.1],
          [side * 0.33, y + 0.069, z - 0.037],
          [side * 0.31, y + 0.026, z + 0.095],
        ],
        0.006,
        14,
      );
    }
  }
  return b.build(parent);
}

function engine(parent, materials, x, y, z, size = 1, cold = false) {
  const throat = group(parent, x, y, z);
  cylinder(throat, materials.shadow, 0.13 * size, 0.14 * size, 0, 0, 0, [PI / 2, 0, 0], 0.17 * size, 48);
  cylinder(
    throat,
    materials.armor,
    0.17 * size,
    0.11 * size,
    0,
    0,
    0.024 * size,
    [PI / 2, 0, 0],
    0.15 * size,
    48,
  );
  for (let i = 0; i < 4; i++) {
    const z0 = -0.05 + i * 0.034;
    const ring = mesh(
      throat,
      new T.TorusGeometry((0.151 - i * 0.011) * size, 0.008 * size, 10, 48),
      i % 2 ? materials.copper : materials.ceramic,
      0,
      0,
      z0,
      undefined,
      [PI / 2, 0, 0],
    );
    ring.castShadow = ring.receiveShadow = true;
  }
  const glow = cylinder(
    throat,
    cold ? materials.cyan : materials.amber,
    0.108 * size,
    0.006 * size,
    0,
    0,
    -0.079 * size,
    [PI / 2, 0, 0],
    0.108 * size,
    48,
  );
  const core = cylinder(
    throat,
    materials.pale,
    0.056 * size,
    0.009 * size,
    0,
    0,
    -0.086 * size,
    [PI / 2, 0, 0],
    0.056 * size,
    40,
  );
  return { throat, glow: [glow.material, core.material] };
}

function turret(parent, materials, x, y, z, yaw = 0, cold = false) {
  const root = group(parent, x, y, z);
  root.rotation.y = yaw;
  mesh(root, new T.SphereGeometry(0.087, 34, 18, 0, tau, 0, PI * 0.56), materials.armor, 0, -0.013, 0);
  cylinder(root, materials.shadow, 0.043, 0.12, -0.038, 0.035, -0.056, [PI / 2 - 0.11, 0, 0], 0.035, 30);
  cylinder(root, materials.shadow, 0.043, 0.12, 0.038, 0.035, -0.056, [PI / 2 - 0.11, 0, 0], 0.035, 30);
  cylinder(
    root,
    cold ? materials.cyan : materials.amber,
    0.012,
    0.004,
    0,
    0.077,
    -0.015,
    [PI / 2, 0, 0],
    0.012,
    24,
  );
  return root;
}

function fighterCloud(parent, materials, cold = false) {
  const root = group(parent);
  // Rounded strike silhouettes stay readable as motion, never as a field of
  // low-poly arrowheads when the camera sees the whole armada.
  const geometry = new T.CapsuleGeometry(0.018, 0.09, 4, 16).rotateX(PI / 2);
  const batch = new T.InstancedMesh(geometry, materials.hull, 39);
  const pose = new T.Object3D();
  const rng = seeded(913);
  for (let i = 0; i < batch.count; i++) {
    const rank = Math.floor(i / 5),
      slot = (i % 5) - 2;
    pose.position.set(
      slot * (0.2 + rank * 0.035) + (rng() - 0.5) * 0.05,
      (rng() - 0.5) * (0.22 + rank * 0.03),
      0.88 + rank * 0.28 + rng() * 0.13,
    );
    pose.rotation.set((rng() - 0.5) * 0.19, (rng() - 0.5) * 0.23, (rng() - 0.5) * 0.12);
    const s = 0.43 + rng() * 0.45;
    pose.scale.set(s * 1.6, s * 0.5, s * 1.65);
    pose.updateMatrix();
    batch.setMatrixAt(i, pose.matrix);
  }
  batch.instanceMatrix.needsUpdate = true;
  batch.castShadow = true;
  root.add(batch);
  return root;
}

function exhaustTrails(parent, color, count = 90) {
  const positions = new Float32Array(count * 3);
  const rng = seeded(392);
  for (let i = 0; i < count; i++) {
    const a = rng() * tau;
    const r = Math.sqrt(rng()) * 0.15;
    positions[i * 3] = cos(a) * r;
    positions[i * 3 + 1] = sin(a) * r;
    positions[i * 3 + 2] = rng() * 1.6;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { pulse: { value: 0 }, color: { value: new T.Color(color) } },
    vertexShader: `
      varying float fade; uniform float pulse;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        fade=(1.-position.z/1.6)*(.55+.45*sin(pulse*3.+position.x*37.));
        gl_PointSize=clamp(28.*fade/max(.11,-eye.z),1.,18.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying float fade; uniform vec3 color;
      void main(){float d=length(gl_PointCoord*2.-1.);gl_FragColor=vec4(color,fade*exp(-d*d*5.));}`,
  });
  const points = new T.Points(geo, mat);
  parent.add(points);
  return points;
}

export function dreadnought(stage, { cold = false, wreck = false, fleet = true } = {}) {
  const root = new T.Group();
  root.name = cold ? 'Ninth Fleet • Meridian Dreadnought' : 'Ninth Fleet • Iron Reliquary';
  const m = materials(stage, cold);
  m.stage = stage;
  const hull = group(root);
  const armor = group(root);
  const machinery = group(root);
  const glow = group(root);

  // A deep, smooth pressure hull carries the silhouette.  Armour is then
  // floated over it in separated courses so every edge catches light.
  capsule(hull, m.hull, 0.31, 1.86, 0, 0, -0.05, [1.3, 0.72, 1]);
  capsule(hull, m.shadow, 0.245, 1.98, 0, -0.032, -0.02, [1.1, 0.58, 1]);
  const prow = mesh(
    hull,
    new T.ConeGeometry(0.32, 0.79, 48, 5),
    m.hull,
    0,
    0,
    -1.42,
    [1.14, 0.76, 1],
    [PI / 2, 0, 0],
  );
  prow.rotation.x = -PI / 2;
  capsule(hull, m.armor, 0.17, 0.56, 0, 0.12, -0.72, [0.95, 0.46, 1]);

  // Broad swept casemates make the ship fearsome from its plan view, without
  // asking the player to read a forest of cubes at RTS distance.
  for (const side of hands) {
    const wing = panel(
      armor,
      m.armor,
      [
        [-0.12, -0.13],
        [-0.51, -0.045],
        [-0.62, 0.025],
        [-0.55, 0.15],
        [-0.17, 0.19],
        [0.04, 0.12],
        [0.06, -0.045],
      ],
      0.09,
      side * 0.34,
      0.01,
      -0.13,
      [0, side * PI * 0.5, 0],
    );
    wing.scale.z = 1.38;
    panel(
      armor,
      m.ceramic,
      [
        [-0.12, -0.08],
        [-0.44, -0.01],
        [-0.49, 0.05],
        [-0.34, 0.1],
        [-0.1, 0.085],
        [0.03, 0.035],
      ],
      0.04,
      side * 0.443,
      0.075,
      -0.21,
      [0, side * PI * 0.5, 0],
    );
    const shoulder = capsule(
      armor,
      m.hull,
      0.12,
      0.58,
      side * 0.49,
      0.025,
      0.27,
      [0.72, 0.86, 1],
      [PI / 2, side * 0.21, side * 0.31],
    );
    shoulder.castShadow = shoulder.receiveShadow = true;
    louver(armor, m, side * 0.51, -0.02, 0.37, side * 0.17, 1);
  }

  // A single long pressure hull read as a ferry from the rescue camera.
  // These two layered delta decks break that outline into a proper capital
  // silhouette and give the light a large, deliberate armour plane to travel.
  const delta = [
    [0.04, -1.22],
    [0.42, -1.01],
    [1.16, -0.22],
    [1.28, 0.29],
    [0.79, 0.78],
    [0.22, 1.0],
    [-0.02, 0.65],
    [-0.07, -0.4],
  ];
  const inset = [
    [0.03, -1.05],
    [0.31, -0.82],
    [0.82, -0.17],
    [0.88, 0.2],
    [0.55, 0.58],
    [0.16, 0.7],
    [-0.015, 0.45],
    [-0.04, -0.3],
  ];
  for (const side of hands) {
    const outline = delta.map(([x, z]) => [side * x, z]);
    const inner = inset.map(([x, z]) => [side * x, z]);
    panel(armor, m.armor, outline, 0.062, 0, 0.075, -0.02, [PI / 2, 0, 0]);
    panel(armor, m.hull, inner, 0.022, 0, 0.121, -0.025, [PI / 2, 0, 0]);
    panel(
      armor,
      m.ceramic,
      [
        [side * 0.05, -0.85],
        [side * 0.32, -0.57],
        [side * 0.59, -0.06],
        [side * 0.45, 0.23],
        [side * 0.14, 0.39],
        [side * -0.02, 0.17],
      ],
      0.018,
      0,
      0.16,
      -0.06,
      [PI / 2, 0, 0],
    );
  }
  for (const side of hands) {
    const fin = panel(
      armor,
      m.armor,
      [
        [-0.04, -0.66],
        [-0.2, -0.31],
        [-0.16, 0.53],
        [0.0, 0.84],
        [0.09, 0.31],
        [0.08, -0.45],
      ],
      0.036,
      side * 0.59,
      0.13,
      0.16,
      [0, side * PI * 0.5, side * 0.08],
    );
    fin.scale.z = 1.18;
    capsule(
      armor,
      m.copper,
      0.028,
      0.47,
      side * 0.66,
      0.12,
      0.17,
      [0.72, 0.7, 1],
      [PI / 2, side * 0.08, side * 0.11],
    );
  }

  const bridge = capsule(armor, m.ceramic, 0.134, 0.44, 0, 0.17, -0.58, [1.18, 0.54, 1], [PI / 2, 0, 0]);
  bridge.name = 'armoured command blister';
  mesh(armor, new T.SphereGeometry(0.123, 48, 26), m.glass, 0, 0.205, -0.8, [1.24, 0.52, 1.08]);
  for (const side of hands) {
    capsule(
      armor,
      m.ceramic,
      0.052,
      0.54,
      side * 0.183,
      0.18,
      -0.59,
      [0.68, 0.6, 1],
      [PI / 2, 0, side * 0.11],
    );
    cylinder(armor, m.copper, 0.052, 0.026, side * 0.22, 0.17, -0.37, [PI / 2, 0, 0], 0.052, 36);
  }
  // Dorsal command machinery has meaningful depth, not a helmet-shaped
  // bump.  The staggered rings and exposed conduit survive the closest shot.
  capsule(armor, m.hull, 0.106, 0.69, 0, 0.292, 0.08, [0.85, 0.53, 1], [PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const z = -0.17 + i * 0.13;
    mesh(
      armor,
      new T.TorusGeometry(0.102 - i * 0.004, 0.008, 9, 38),
      i % 2 ? m.copper : m.armor,
      0,
      0.292,
      z,
      undefined,
      [PI / 2, 0, 0],
    );
    cylinder(armor, i === 2 ? m.cyan : m.shadow, 0.024, 0.11, 0, 0.372, z, [PI / 2, 0, 0], 0.018, 24);
  }

  // Vented machinery reads as multiple subsystems rather than a single toy
  // shell.  Keep it in a merged mesh so a fleet remains inexpensive.
  greebleBelt(stage, machinery, m, -0.075);
  const fittings = parts(stage);
  for (const side of hands) {
    for (let i = 0; i < 8; i++) {
      const z = -1.06 + i * 0.265;
      fittings.tube(
        i % 3 ? steel : brass,
        side * 0.38,
        -0.03 + 0.03 * (i % 2),
        z,
        0.024,
        0.11,
        0.019,
        [0, 0, PI / 2],
        28,
      );
      fittings.rim(ink, side * 0.435, -0.03 + 0.03 * (i % 2), z, 0.027, 0.005, [0, PI / 2, 0], tau, 32);
      fittings.block(i % 4 === 0 ? gold : iron, side * 0.42, 0.09, z, 0.011, 0.022, 0.054, 0.004);
    }
    for (let i = 0; i < 3; i++) {
      fittings.hose(
        i === 1 ? brass : steel,
        [
          [side * 0.16, 0.02, -0.9 + i * 0.5],
          [side * 0.37, 0.09, -0.82 + i * 0.5],
          [side * 0.43, -0.04, -0.66 + i * 0.5],
        ],
        0.008 - i * 0.001,
        17,
      );
    }
  }
  fittings.tube(iron, 0, -0.095, 0.82, 0.22, 0.46, 0.18, [PI / 2, 0, 0], 42);
  fittings.rim(brass, 0, -0.095, 1.04, 0.184, 0.011, [PI / 2, 0, 0], tau, 52);
  fittings.build(machinery);

  for (const [x, y, z, yaw] of [
    [-0.33, 0.19, -0.09, -0.21],
    [0.33, 0.19, -0.09, 0.21],
    [-0.22, 0.13, 0.53, -0.08],
    [0.22, 0.13, 0.53, 0.08],
  ])
    turret(armor, m, x, y, z, yaw, cold);

  const engines = [];
  for (const [x, y, s] of [
    [0, 0.01, 1.13],
    [-0.245, -0.045, 0.76],
    [0.245, -0.045, 0.76],
  ]) {
    const { throat: nozzle, glow } = engine(root, m, x, y, 1.18, s, cold);
    const plume = exhaustTrails(nozzle, cold ? 0x7feaff : 0xff9d41, Math.round(70 * s));
    plume.position.z = -0.075 * s;
    engines.push({ glow, plume });
  }

  for (const side of hands) {
    for (let i = 0; i < 7; i++) {
      const z = -0.95 + i * 0.26;
      const window = mesh(
        glow,
        new T.BoxGeometry(0.016, 0.014, 0.065),
        i % 3 ? m.cyan : m.amber,
        side * 0.51,
        0.042 + (i % 2) * 0.027,
        z,
      );
      window.rotation.y = side * 0.13;
    }
  }
  const crown = mesh(glow, new T.TorusGeometry(0.143, 0.008, 10, 46), m.cyan, 0, 0.2, -0.82, undefined, [
    PI / 2,
    0,
    0,
  ]);
  crown.name = 'command halo';

  if (fleet) {
    const fighters = fighterCloud(root, m, cold);
    fighters.position.set(0, 0.08, 0.4);
  }
  if (wreck) {
    hull.rotation.z = -0.035;
    armor.rotation.z = 0.025;
    machinery.rotation.z = -0.017;
    glow.children.forEach((item, i) => {
      if (i % 2) item.visible = false;
    });
  }
  // Keep live material and emitter references outside userData. Cloning the
  // formation would otherwise serialize the engine subtree for each hull.
  root.animate = (time) => {
    engines.forEach((nozzle, i) => {
      const pulse = 0.68 + 0.32 * sin(time * (2.2 + i * 0.31) + i);
      nozzle.glow.forEach((mat) => (mat.emissiveIntensity = 1.8 + 2.4 * pulse));
      nozzle.plume.material.uniforms.pulse.value = time + i * 0.37;
    });
    crown.rotation.z = time * 0.31;
  };
  return root;
}

function chunk(stage, m, index) {
  const root = new T.Group();
  const shift = [-0.72, 0.03, 0.78][index];
  // Wrecks need a cut, plate-and-truss silhouette.  Capsules made the old
  // debris read like a bag of pods instead of a once-enormous warship.
  const slab = [
    [-0.13, -0.43],
    [-0.42, -0.28],
    [-0.52, 0.06],
    [-0.34, 0.35],
    [-0.05, 0.48],
    [0.28, 0.27],
    [0.42, -0.05],
    [0.27, -0.39],
  ];
  panel(root, m.hull, slab, 0.13, 0, 0.01, shift, [PI / 2, 0, index * 0.23]);
  panel(
    root,
    m.armor,
    slab.map(([x, z]) => [x * 0.86, z * 0.83]),
    0.052,
    0,
    0.092,
    shift - 0.03,
    [PI / 2, 0, index * 0.23],
  );
  panel(
    root,
    m.shadow,
    [
      [-0.08, -0.3],
      [-0.29, -0.1],
      [-0.25, 0.2],
      [0.01, 0.33],
      [0.19, 0.08],
      [0.1, -0.25],
    ],
    0.026,
    0,
    -0.08,
    shift + 0.02,
    [PI / 2, 0, index * 0.23],
  );
  for (const side of hands) {
    panel(
      root,
      m.armor,
      [
        [-0.03, -0.31],
        [-0.16, -0.08],
        [-0.12, 0.29],
        [0.05, 0.37],
        [0.13, 0.04],
        [0.09, -0.24],
      ],
      0.058,
      side * 0.31,
      -0.01,
      shift,
      [0, side * PI * 0.5, side * 0.17],
    );
    for (let j = 0; j < 4; j++) {
      const z = shift - 0.18 + j * 0.1;
      cylinder(
        root,
        j % 2 ? m.copper : m.armor,
        0.027,
        0.13,
        side * 0.36,
        -0.06,
        z,
        [0, 0, PI / 2],
        0.02,
        28,
      );
      mesh(
        root,
        new T.TorusGeometry(0.031, 0.004, 8, 28),
        j % 2 ? m.copper : m.shadow,
        side * 0.42,
        -0.06,
        z,
        undefined,
        [0, PI / 2, 0],
      );
    }
  }
  if (index === 2) engine(root, m, 0, -0.02, shift + 0.29, 0.82, false);
  const b = parts(stage);
  for (let i = 0; i < 7; i++) {
    const z = shift - 0.25 + i * 0.085;
    b.block(ink, 0, 0.102, z, 0.39 - 0.018 * Math.abs(i - 3), 0.007, 0.012, 0.002);
    b.block(i % 3 === 0 ? gold : iron, 0, 0.111, z + 0.005, 0.23, 0.004, 0.004, 0.001);
    for (const side of hands) {
      b.block(steel, side * (0.17 + 0.012 * (i % 2)), 0.126, z, 0.009, 0.012, 0.029, 0.003);
      b.block(i % 2 ? ink : brass, side * 0.27, 0.124, z, 0.011, 0.01, 0.016, 0.002);
    }
  }
  for (const side of hands) {
    b.hose(
      brass,
      [
        [side * 0.08, 0.04, shift - 0.26],
        [side * 0.31, 0.12, shift],
        [side * 0.42, -0.1, shift + 0.22],
      ],
      0.009,
      17,
    );
    b.rod(steel, [side * 0.12, -0.05, shift - 0.25], [side * 0.38, 0.03, shift + 0.25], 0.012, 0.007);
    b.block(index === 1 ? gold : iron, side * 0.16, 0.12, shift + 0.04, 0.009, 0.012, 0.23, 0.003);
  }
  // A torn machinery deck breaks the broad armour planes into cavities,
  // couplings and service lines. It is only used by the three hero chunks,
  // so the close wreck earns its detail without burdening the debris field.
  for (let i = 0; i < 13; i++) {
    const column = (i % 4) - 1.5;
    const row = Math.floor(i / 4) - 1;
    const x = column * 0.092 + (row % 2) * 0.018;
    const z = shift + row * 0.16 + (i % 2) * 0.028;
    b.block(ink, x, 0.136, z, 0.052, 0.016, 0.041, 0.007);
    b.tube(i % 4 ? steel : brass, x, 0.153, z, 0.014, 0.038, 0.011, [0, 0, PI / 2], 18);
    b.rim(i % 3 ? iron : gold, x, 0.176, z, 0.017, 0.003, [PI / 2, 0, 0], tau, 20);
  }
  for (const side of hands)
    b.hose(
      side > 0 ? brass : steel,
      [
        [side * 0.31, 0.14, shift - 0.23],
        [side * 0.12, 0.19, shift - 0.06],
        [side * 0.2, 0.16, shift + 0.18],
      ],
      0.008,
      18,
    );
  b.build(root);
  return root;
}

export function brokenCapital(stage) {
  const root = new T.Group();
  const m = materials(stage, false);
  const pieces = [0, 1, 2].map((i) => {
    const piece = chunk(stage, m, i);
    root.add(piece);
    return piece;
  });
  root.drift = (time) => {
    pieces[0].position.set(-0.18, 0.07 + 0.025 * sin(time), 0.22 + 0.025 * time);
    pieces[0].rotation.set(-0.04 * time, 0.18 + 0.05 * time, -0.22);
    pieces[1].position.set(0.04, -0.1, -0.13 - 0.02 * time);
    pieces[1].rotation.set(0.18 + 0.03 * time, -0.21, 0.08 * time);
    pieces[2].position.set(0.34 + 0.03 * time, 0.13, -0.37);
    pieces[2].rotation.set(-0.46, 0.46 + 0.16 * time, 0.24);
  };
  return root;
}

function fragmentGeometry(stage, kind) {
  const holder = new T.Group();
  const b = parts(stage);
  const length = [0.42, 0.31, 0.54][kind];
  const width = [0.18, 0.27, 0.12][kind];
  b.block(iron, 0, 0, 0, width, 0.105, length, 0.026);
  b.block(steel, 0, 0.061, -0.012, width * 0.83, 0.024, length * 0.72, 0.009);
  b.block(ink, 0, 0.079, 0, width * 0.62, 0.009, length * 0.84, 0.003);
  for (const side of hands) {
    b.block(cream, side * width * 0.42, 0.016, 0, 0.026, 0.056, length * 0.75, 0.006);
    b.rod(
      brass,
      [side * width * 0.34, -0.035, -length * 0.34],
      [side * width * 0.49, 0.07, length * 0.27],
      0.01,
      0.006,
      14,
    );
    for (let i = 0; i < 4; i++) {
      const z = -length * 0.28 + i * length * 0.18;
      b.tube(i === 2 ? gold : steel, side * width * 0.47, 0.043, z, 0.021, 0.073, 0.016, [0, 0, PI / 2], 20);
      b.rim(ink, side * width * 0.51, 0.043, z, 0.023, 0.003, [0, PI / 2, 0], tau, 24);
    }
  }
  for (let i = 0; i < 6; i++) {
    const z = -length * 0.32 + i * length * 0.13;
    b.block(i % 3 === 0 ? orange : ink, 0, 0.093, z, width * 0.58, 0.006, 0.011, 0.002);
    b.block(steel, 0, -0.059, z, width * 0.44, 0.006, 0.018, 0.003);
  }
  b.hose(
    brass,
    [
      [-width * 0.25, 0.075, -length * 0.32],
      [0, 0.116, 0],
      [width * 0.22, 0.06, length * 0.3],
    ],
    0.007,
    13,
  );
  return b.build(holder).geometry;
}

// The close wreck keeps individual hoses and pressure plates. The wide
// battle shot uses three high-detail instanced fragment families instead of
// hundreds of cloned scene graphs, retaining parallax at fleet scale.
export function debrisField(stage) {
  const root = new T.Group();
  const types = [
    [fragmentGeometry(stage, 0), 48],
    [fragmentGeometry(stage, 1), 44],
    [fragmentGeometry(stage, 2), 38],
  ];
  const pose = new T.Object3D();
  const rng = seeded(618);
  const fields = types.map(([geometry, count], type) => {
    const mesh = new T.InstancedMesh(geometry, stage.skin, count);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
    return Array.from({ length: count }, (_, i) => ({
      mesh,
      type,
      i,
      x: rng() * 31 - 15.5,
      y: rng() * 10 - 5,
      z: -6 - rng() * 27,
      size: 0.28 + rng() * 0.94,
      spin: rng() * tau,
      pitch: rng() * tau,
    }));
  });
  root.tumble = (time) => {
    fields.flat().forEach((piece) => {
      const a = piece.spin + time * (0.073 + piece.type * 0.021);
      pose.position.set(piece.x + time * 0.084, piece.y + 0.19 * sin(a * 1.7), piece.z);
      pose.rotation.set(piece.pitch + a * 0.61, a, a * 0.47);
      const stretch = piece.type === 0 ? 1.38 : piece.type === 1 ? 0.86 : 1.18;
      pose.scale.set(piece.size, piece.size * (0.73 + piece.type * 0.08), piece.size * stretch);
      pose.updateMatrix();
      piece.mesh.setMatrixAt(piece.i, pose.matrix);
    });
    fields.forEach((set) => (set[0].mesh.instanceMatrix.needsUpdate = true));
  };
  root.tumble(0);
  return root;
}

export function orbitalCrown(stage, tidal = false) {
  const root = new T.Group();
  root.name = tidal ? 'Vesper Gate • tidal core' : 'Ninth Fleet • orbital crown';
  const m = materials(stage, tidal);
  const ring = group(root);
  const inner = group(root);
  const collar = group(root);

  // The station has three separate pressure rings.  Their high radial
  // segmentation gives a clean silhouette even in the long orbital shots.
  for (const [r, tube, material] of [
    [1.1, 0.083, m.armor],
    [1.018, 0.032, m.shadow],
    [1.17, 0.022, m.ceramic],
  ])
    mesh(ring, new T.TorusGeometry(r, tube, 18, 224), material);
  for (const side of hands)
    mesh(ring, new T.TorusGeometry(1.1, 0.0035, 8, 224), tidal ? m.cyan : m.amber, 0, 0, side * 0.077);
  const bayGeometry = new T.CapsuleGeometry(0.03, 0.13, 5, 16);
  const bays = new T.InstancedMesh(bayGeometry, m.hull, 104);
  const windowGeometry = new T.BoxGeometry(0.016, 0.011, 0.04);
  const windows = new T.InstancedMesh(windowGeometry, tidal ? m.cyan : m.amber, 188);
  const pose = new T.Object3D();
  for (let i = 0; i < 104; i++) {
    const a = (tau * i) / 104;
    pose.position.set(cos(a) * 1.104, sin(a) * 1.104, ((i % 4) - 1.5) * 0.037);
    pose.rotation.set(0, 0, a - PI / 2);
    pose.scale.set(0.8, 0.74, 0.9);
    pose.updateMatrix();
    bays.setMatrixAt(i, pose.matrix);
  }
  for (let i = 0; i < 188; i++) {
    const a = (tau * i) / 188;
    pose.position.set(cos(a) * 1.167, sin(a) * 1.167, ((i % 5) - 2) * 0.018);
    pose.rotation.set(0, 0, a - PI / 2);
    pose.updateMatrix();
    windows.setMatrixAt(i, pose.matrix);
  }
  bays.instanceMatrix.needsUpdate = windows.instanceMatrix.needsUpdate = true;
  bays.castShadow = windows.castShadow = true;
  ring.add(bays, windows);
  const ringWorks = parts(stage);
  for (let i = 0; i < 72; i++) {
    const a = (tau * i) / 72;
    const x = cos(a),
      y = sin(a);
    ringWorks.block(
      i % 5 === 0 ? brass : iron,
      x * 1.098,
      y * 1.098,
      ((i % 3) - 1) * 0.054,
      0.052,
      0.022,
      0.078,
      0.007,
      [0, 0, a],
    );
    ringWorks.block(
      i % 4 === 0 ? cyan : ink,
      x * 1.18,
      y * 1.18,
      i % 2 ? 0.073 : -0.073,
      0.012,
      0.009,
      0.048,
      0.002,
      [0, 0, a],
    );
    if (i % 3 === 0)
      ringWorks.rod(steel, [x * 0.88, y * 0.88, -0.08], [x * 1.2, y * 1.2, 0.08], 0.006, 0.004, 10);
  }
  ringWorks.build(ring);

  cylinder(inner, m.hull, 0.22, 0.92, 0, 0, 0, [PI / 2, 0, 0], 0.22, 56);
  cylinder(inner, m.shadow, 0.18, 0.21, 0, 0, -0.39, [PI / 2, 0, 0], 0.18, 48);
  cylinder(inner, m.shadow, 0.18, 0.21, 0, 0, 0.39, [PI / 2, 0, 0], 0.18, 48);
  for (const z of [-0.45, -0.34, 0.34, 0.45])
    mesh(inner, new T.TorusGeometry(0.19, 0.011, 10, 64), tidal ? m.cyan : m.copper, 0, 0, z, undefined, [
      PI / 2,
      0,
      0,
    ]);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    const arm = cylinder(
      inner,
      m.hull,
      0.03,
      0.82,
      cos(a) * 0.42,
      sin(a) * 0.42,
      0,
      [0, PI / 2, a],
      0.021,
      28,
    );
    arm.rotation.z = a;
    // A gimballed service pod replaces the old flat shard.  The nested
    // bearing, conduit and counterweight make the core legible as machinery
    // from every camera angle instead of a set of floating polygons.
    const pod = group(inner, cos(a) * 0.78, sin(a) * 0.78, 0.04);
    pod.rotation.z = a;
    capsule(pod, m.hull, 0.055, 0.22, 0, 0, 0, [0.9, 0.72, 1], [0, PI / 2, 0]);
    mesh(pod, new T.TorusGeometry(0.072, 0.009, 10, 38), i % 2 ? m.cyan : m.copper, 0, 0, 0, undefined, [
      0,
      PI / 2,
      0,
    ]);
    cylinder(pod, m.shadow, 0.025, 0.19, 0, 0.042, 0, [0, PI / 2, 0], 0.02, 24);
    for (const side of hands)
      cylinder(pod, m.armor, 0.017, 0.1, side * 0.072, -0.038, 0, [PI / 2, 0, 0], 0.013, 20);
  }
  for (const side of hands) {
    for (let i = 0; i < 3; i++) {
      const a = side * (0.36 + i * 0.27);
      // Radiators are slatted, recessed machinery rather than blank white
      // solar cards.  At distance they make a heavy crown, up close they
      // resolve into a believable cooling assembly.
      const dock = group(collar, cos(a) * 1.38, sin(a) * 1.38, side * 0.14);
      dock.rotation.z = a;
      for (let j = 0; j < 9; j++) {
        const offset = (j - 4) * 0.041;
        mesh(dock, new T.BoxGeometry(0.18, 0.014, 0.032), m.hull, offset, 0, 0);
        mesh(dock, new T.BoxGeometry(0.145, 0.004, 0.014), tidal ? m.cyan : m.amber, offset, 0.011, -0.021);
      }
      cylinder(dock, m.armor, 0.032, 0.41, 0, -0.031, 0, [0, PI / 2, 0], 0.024, 30);
    }
  }
  const core = mesh(inner, new T.SphereGeometry(0.31, 58, 36), tidal ? m.cyan : m.armor);
  const aura = mesh(inner, new T.SphereGeometry(0.327, 42, 28), tidal ? m.pale : m.amber);
  aura.material.transparent = true;
  aura.material.opacity = tidal ? 0.22 : 0.08;
  aura.material.depthWrite = false;
  const shuttles = fighterCloud(root, m, tidal);
  shuttles.scale.setScalar(0.65);
  shuttles.position.set(-0.14, 0.12, 0.15);
  root.roll = (time, open = 0.5) => {
    ring.rotation.z = time * (tidal ? 0.132 : 0.043);
    inner.rotation.set(0.16 * sin(time * 0.27), 0.16 + open * 0.33, -time * (tidal ? 0.5 : 0.22));
    collar.rotation.set(0.11 * sin(time * 0.17), 0.11 * cos(time * 0.19), time * 0.064);
    aura.material.opacity = (tidal ? 0.16 : 0.045) + open * (tidal ? 0.24 : 0.08);
  };
  return root;
}

export function spectralFleet(stage) {
  const root = new T.Group();
  const solid = dreadnought(stage, { cold: true, fleet: false });
  const holo = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { clock: { value: 0 }, fill: { value: 0 } },
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 p;uniform float clock,fill;void main(){float scan=.42+.58*sin(p.z*106.+clock*9.);float edge=smoothstep(.68,.15,abs(fract(p.z*9.+clock*.6)-.5));vec3 c=mix(vec3(.02,.25,.39),vec3(.25,.94,1.),scan);gl_FragColor=vec4(c,fill*(.19+.49*edge));}`,
  });
  solid.traverse((node) => {
    if (!node.isMesh && !node.isInstancedMesh) return;
    node.material = holo;
  });
  root.add(solid);
  const copies = [];
  for (let i = 0; i < 4; i++) {
    const copy = solid.clone();
    root.add(copy);
    copies.push(copy);
  }
  root.print = (time, fill) => {
    holo.uniforms.clock.value = time;
    holo.uniforms.fill.value = Math.min(1, 0.3 + fill * 0.7);
    copies.forEach((copy, i) => {
      copy.position.set(-0.18 * (i + 1), -0.16 * (i + 1), -0.23 * (i + 1) - fill * 0.41 * (i + 1));
      copy.rotation.y = 0.011 * i;
    });
  };
  return root;
}
