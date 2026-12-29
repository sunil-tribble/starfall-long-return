// The prison begins as the same round viewport used in Ana's first signal.
// Pulling back turns one familiar light into a physical consequence: an
// entire drowned block answers her three knocks.  Keep the lights and cages
// instanced so this six-second reveal stays a cinematic set, not a frame-time
// spike.
import { officer } from './officer.js';
import { parts, seeded, tau, hands, ink, iron, steel, brass, smooth } from './workshop.js';

const T = globalThis.THREE;
const { sin, cos, PI, exp, max, abs } = Math;

const knockTimes = [1.28, 1.72, 2.16];
const clamp = (value) => Math.min(1, Math.max(0, value));
const bell = (time, at, width = 0.09) => exp(-(((time - at) / width) ** 2));

function shimmer(stage, root) {
  const random = seeded(8117);
  const position = new Float32Array(1560 * 3);
  const phase = new Float32Array(1560);
  for (let i = 0; i < phase.length; i++) {
    position[3 * i] = (random() - 0.5) * 15;
    position[3 * i + 1] = random() * 14 - 4.2;
    position[3 * i + 2] = -random() * 22 - 0.3;
    phase[i] = random();
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(position, 3));
  geometry.setAttribute('phase', new T.BufferAttribute(phase, 1));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, reveal: { value: 0 } },
    vertexShader: `
      attribute float phase;
      uniform float time,reveal;
      varying float glow;
      void main(){
        vec3 p=position;
        p.x+=sin(time*.47+phase*31.)*(.035+.13*reveal);
        p.y+=fract(time*(.025+.07*phase)+phase)*.52;
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((.65+3.1*phase*phase)/max(.12,-v.z),1.,12.);
        glow=(.15+.72*phase)*(1.-smoothstep(9.,24.,-v.z));
      }`,
    fragmentShader: `
      varying float glow;
      void main(){
        float r=length(gl_PointCoord-.5);
        float a=(1.-smoothstep(.07,.5,r))*glow;
        gl_FragColor=vec4(.23,.75,1.,a);
      }`,
  });
  const cloud = new T.Points(geometry, material);
  cloud.frustumCulled = false;
  root.add(cloud);
  return (time, reveal) => {
    material.uniforms.time.value = time;
    material.uniforms.reveal.value = reveal;
  };
}

function shafts(root) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { time: { value: 0 }, reveal: { value: 0 } },
    vertexShader: `
      varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      uniform float time,reveal;
      varying vec2 v;
      void main(){
        float wedge=(1.-abs(v.x-.5)*2.);
        float broken=.53+.47*sin(v.y*47.+time*1.31+v.x*19.);
        float a=pow(max(0.,wedge),1.9)*broken*(.06+.16*reveal)*(1.-v.y);
        gl_FragColor=vec4(.16,.66,1.,a);
      }`,
  });
  const rays = new T.Group();
  for (let i = 0; i < 5; i++) {
    const ray = new T.Mesh(new T.PlaneGeometry(1.1 + i * 0.28, 10.5), material);
    ray.position.set(-4.8 + i * 2.48, 3.7 + i * 0.34, -8.6 - i * 0.87);
    ray.rotation.set(-0.18 - i * 0.045, 0.1 * sin(i * 1.7), 0.02 * cos(i));
    rays.add(ray);
  }
  root.add(rays);
  return (time, reveal) => {
    material.uniforms.time.value = time;
    material.uniforms.reveal.value = reveal;
  };
}

function cellFrames(stage, root) {
  const locations = [];
  // Three offset layers give the retreat real parallax.  The tiny variations
  // stop them reading as a hotel facade: this is a pressure prison, not a
  // decorative wall of identical portholes.
  const banks = [
    { x: -0.18, z: -8.34, scale: 1.06, delay: 0.11 },
    { x: 0.78, z: -11.86, scale: 0.86, delay: 1.12 },
    { x: -0.64, z: -16.21, scale: 0.69, delay: 2.14 },
  ];
  for (const [bank, layer] of banks.entries())
    for (let deck = -4; deck <= 4; deck++) {
      for (let column = -4; column <= 4; column++) {
        // Ana owns the only clear aperture in the near layer.
        if (!bank && !deck && !column) continue;
        const serial = bank * 137 + (deck + 4) * 19 + (column + 4) * 7;
        locations.push({
          x: layer.x + column * 1.46 + 0.085 * sin(deck * 2.71 + column * 1.17 + bank),
          y: deck * 1.14 + 0.065 * sin(column * 1.91 + bank * 3.4),
          z: layer.z - 0.2 * abs(column) - 0.07 * (deck & 1),
          scale: layer.scale * (1 - 0.025 * abs(deck)),
          delay: layer.delay + Math.hypot(column, deck) * 0.16 + 0.026 * sin(column * 3.7 + deck),
          // A silent third never answers.  The pattern is fixed so seeking a
          // replay preserves which cells held living witnesses.
          live: serial % 3 !== 0 && serial % 5 !== 0,
          occupied: serial % 5 !== 0,
          serial,
        });
      }
    }
  const hardware = new T.InstancedMesh(
    new T.TorusGeometry(0.49, 0.064, 8, 32),
    new T.MeshStandardMaterial({ color: 0x173748, metalness: 0.89, roughness: 0.28 }),
    locations.length,
  );
  const lip = new T.InstancedMesh(
    new T.TorusGeometry(0.416, 0.016, 6, 28),
    new T.MeshStandardMaterial({ color: 0x8d7241, metalness: 0.93, roughness: 0.22 }),
    locations.length,
  );
  const shutters = new T.InstancedMesh(
    new T.CircleGeometry(0.414, 28),
    new T.MeshBasicMaterial({ color: 0x03070b, depthWrite: true }),
    locations.length,
  );
  const matrix = new T.Matrix4();
  for (const [index, cell] of locations.entries()) {
    matrix.compose(
      new T.Vector3(cell.x, cell.y, cell.z),
      new T.Quaternion().setFromEuler(new T.Euler(0, 0, 0.022 * sin(index * 1.73))),
      new T.Vector3(cell.scale, cell.scale, cell.scale),
    );
    hardware.setMatrixAt(index, matrix);
    lip.setMatrixAt(index, matrix);
    matrix.makeTranslation(cell.x, cell.y, cell.z + 0.011);
    matrix.scale(new T.Vector3(cell.scale, cell.scale, cell.scale));
    shutters.setMatrixAt(index, matrix);
  }
  hardware.instanceMatrix.needsUpdate = true;
  lip.instanceMatrix.needsUpdate = shutters.instanceMatrix.needsUpdate = true;
  hardware.castShadow = hardware.receiveShadow = lip.castShadow = lip.receiveShadow = true;
  root.add(hardware);
  root.add(lip);
  root.add(shutters);

  // Each aperture is a room, not an indicator lamp: three recessed grille
  // rails, a shoulder mass, and a skull-shaped head are enough to read as a
  // captive when a cyan reply sweeps behind it.
  const grilles = new T.InstancedMesh(
    new T.BoxGeometry(0.49, 0.022, 0.018),
    new T.MeshStandardMaterial({ color: 0x16232d, metalness: 0.74, roughness: 0.5 }),
    locations.length * 3,
  );
  const bodies = new T.InstancedMesh(
    new T.CylinderGeometry(0.38, 0.53, 1, 9),
    new T.MeshStandardMaterial({ color: 0x020b12, metalness: 0.12, roughness: 0.84 }),
    locations.filter((cell) => cell.occupied).length,
  );
  const heads = new T.InstancedMesh(
    new T.SphereGeometry(0.5, 12, 9),
    new T.MeshStandardMaterial({ color: 0x01070d, metalness: 0.1, roughness: 0.7 }),
    bodies.count,
  );
  let bodyIndex = 0;
  for (const [index, cell] of locations.entries()) {
    for (let rail = 0; rail < 3; rail++) {
      matrix.compose(
        new T.Vector3(cell.x, cell.y + (rail - 1) * 0.215 * cell.scale, cell.z + 0.097),
        new T.Quaternion(),
        new T.Vector3(cell.scale, cell.scale, cell.scale),
      );
      grilles.setMatrixAt(index * 3 + rail, matrix);
    }
    if (!cell.occupied) continue;
    const shift = 0.067 * sin(cell.serial * 1.913);
    cell.occupant = bodyIndex;
    matrix.compose(
      new T.Vector3(cell.x + shift, cell.y - 0.176 * cell.scale, cell.z + 0.045),
      new T.Quaternion(),
      new T.Vector3(0.452 * cell.scale, 0.396 * cell.scale, 0.043),
    );
    bodies.setMatrixAt(bodyIndex, matrix);
    matrix.compose(
      new T.Vector3(cell.x + shift, cell.y + (0.084 + 0.028 * sin(index * 4.1)) * cell.scale, cell.z + 0.065),
      new T.Quaternion(),
      new T.Vector3(0.155 * cell.scale, 0.21 * cell.scale, 0.052),
    );
    heads.setMatrixAt(bodyIndex, matrix);
    bodyIndex++;
  }
  grilles.instanceMatrix.needsUpdate = bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true;
  root.add(bodies);
  root.add(heads);
  root.add(grilles);

  const window = new T.CircleGeometry(0.364, 32);
  const lamps = new T.InstancedMesh(
    window,
    new T.MeshBasicMaterial({
      color: 0x339cd6,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
    locations.length,
  );
  lamps.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec2 pane;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n pane = uv;');
    shader.fragmentShader =
      'varying vec2 pane;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float falloff=1.-smoothstep(.12,.52,distance(pane,vec2(.5,.66)));
      diffuseColor.rgb*=.14+falloff*(.88+.07*sin(pane.y*122.));
    `,
      );
  };
  const halos = new T.InstancedMesh(
    new T.TorusGeometry(0.334, 0.03, 6, 24),
    new T.MeshBasicMaterial({
      color: 0x55eaff,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
    locations.length,
  );
  const pin = new T.InstancedMesh(
    new T.CircleGeometry(0.021, 14),
    new T.MeshBasicMaterial({
      color: 0x37d8ff,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    }),
    bodies.count,
  );
  const color = new T.Color();
  for (const [index, cell] of locations.entries()) {
    matrix.makeTranslation(cell.x, cell.y, cell.z + 0.022);
    matrix.scale(new T.Vector3(cell.scale, cell.scale, cell.scale));
    lamps.setMatrixAt(index, matrix);
    matrix.makeTranslation(cell.x, cell.y, cell.z + 0.062);
    matrix.scale(new T.Vector3(0, 0, 0));
    halos.setMatrixAt(index, matrix);
    lamps.setColorAt(index, color.setRGB(0.012, 0.004, 0.001));
    if (cell.occupied) {
      const shift = 0.067 * sin(cell.serial * 1.913);
      matrix.makeTranslation(cell.x + shift, cell.y + (0.106 + 0.028 * sin(index * 4.1)) * cell.scale, cell.z + 0.108);
      matrix.scale(new T.Vector3(cell.scale, cell.scale, cell.scale));
      pin.setMatrixAt(cell.occupant, matrix);
      pin.setColorAt(cell.occupant, color.setRGB(0.001, 0.002, 0.004));
    }
  }
  lamps.instanceMatrix.needsUpdate = true;
  halos.instanceMatrix.needsUpdate = true;
  pin.instanceMatrix.needsUpdate = true;
  lamps.instanceColor.needsUpdate = pin.instanceColor.needsUpdate = true;
  root.add(lamps);
  root.add(halos);
  root.add(pin);
  return (time) => {
    for (const [index, cell] of locations.entries()) {
      const delay = 2.23 + cell.delay + 0.035 * sin(index * 1.13);
      const wake = cell.live ? exp(-(((time - delay) / 0.47) ** 2)) : 0;
      const awake = cell.live ? clamp((time - delay) * 0.92) : 0;
      const amber = 0.02 + 0.035 * sin(index * 6.7 + time * 0.38) ** 2;
      color.setRGB(
        0.001 * amber + 0.025 * wake + 0.003 * awake,
        0.004 * amber + 1.95 * wake + 0.69 * awake,
        0.002 * amber + 2.4 * wake + 0.92 * awake,
      );
      lamps.setColorAt(index, color);
      const waveAge = clamp((time - delay + 0.5) / 0.97);
      const flash = wake > 0.018 ? cell.scale * (0.62 + 0.7 * waveAge) : 0;
      matrix.compose(
        new T.Vector3(cell.x, cell.y, cell.z + 0.062),
        new T.Quaternion(),
        new T.Vector3(flash, flash, flash),
      );
      halos.setMatrixAt(index, matrix);
      if (cell.occupied) {
        color.setRGB(0.002 + 0.02 * awake, 0.035 + 0.72 * wake + 0.1 * awake, 0.06 + 1.72 * wake + 0.25 * awake);
        pin.setColorAt(cell.occupant, color);
      }
    }
    lamps.instanceColor.needsUpdate = pin.instanceColor.needsUpdate = true;
    halos.instanceMatrix.needsUpdate = true;
  };
}

function prison(stage) {
  const root = new T.Group();
  const walls = parts(stage);
  // The prison has deliberately empty centre space.  A viewer first reads
  // Ana, then a canyon of cells around her; rails belong at the edges, never
  // laid across a survivor's face like a HUD line.
  for (const side of hands) {
    walls.block(ink, side * 7.18, 1.55, -15.5, 0.74, 13.8, 22.8, 0.13);
    walls.block(iron, side * 6.72, 1.67, -15.2, 0.19, 12.8, 22.1, 0.026);
    walls.block(steel, side * 6.53, 1.75, -15.05, 0.052, 12.6, 21.8, 0.009);
    walls.block(brass, side * 6.35, 1.82, -15.02, 0.016, 12.3, 21.5, 0.003);
    for (let level = 0; level < 9; level++) {
      const y = level * 1.15 - 4.55;
      // short docking collars imply infrastructure without turning into bars
      walls.block(iron, side * 5.75, y, -13.62, 1.18, 0.104, 0.22, 0.018);
      walls.block(steel, side * 5.35, y + 0.093, -13.84, 0.36, 0.024, 0.062, 0.007);
    }
    for (let lane = 0; lane < 4; lane++) {
      const z = -6.5 - lane * 5.35;
      walls.hose(
        ink,
        [
          [side * 6.31, 8.1, z],
          [side * 5.86, 2.5, z + 0.27],
          [side * 6.1, -4.7, z - 0.16],
        ],
        0.043 - lane * 0.005,
        28,
      );
      walls.hose(
        lane % 2 ? steel : brass,
        [
          [side * 6.16, 7.9, z + 0.09],
          [side * 5.7, 2.0, z],
          [side * 5.94, -4.55, z + 0.12],
        ],
        0.012,
        25,
      );
    }
  }
  for (let i = 0; i < 5; i++) {
    const z = -7.1 - i * 4.2;
    // Heavy ceiling ribs read as depth only once the camera clears Ana.
    walls.block(ink, 0, 6.84, z, 14.1, 0.31, 0.24, 0.045);
    walls.block(steel, 0, 6.58, z, 12.7, 0.07, 0.08, 0.011);
    walls.block(brass, 0, 6.48, z, 11.9, 0.018, 0.03, 0.002);
  }
  // The matte far wall keeps the prison submerged and makes the cyan wave
  // legible.  Its ribs run vertically, so nothing bisects the cell faces.
  walls.block(ink, 0, 1.42, -27.22, 15.2, 14.9, 0.18, 0.08);
  for (let i = -6; i <= 6; i++) {
    const x = i * 1.08;
    walls.block(i % 3 ? iron : brass, x, 1.25, -27.01, 0.055, 13.6, 0.038, 0.012);
    walls.block(steel, x + 0.075, 1.3, -26.95, 0.018, 12.7, 0.02, 0.004);
  }
  walls.build(root);

  // This follows the exact proportion, bolt cadence and nested-pressure-ring
  // language of the Mission 9 porthole, though it omits that prop's square
  // bulkhead so the camera can drift cleanly through the surrounding prison.
  const seal = parts(stage);
  for (const [radius, color, width] of [
    [0.441, iron, 0.054],
    [0.398, brass, 0.029],
    [0.373, steel, 0.012],
    [0.357, ink, 0.008],
  ])
    seal.rim(color, 0, 0.25, -0.08, radius, width, undefined, tau, 72);
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24;
    seal.block(i % 4 ? steel : brass, 0.439 * cos(a), 0.25 + 0.439 * sin(a), 0.018, 0.041, 0.018, 0.025, 0.006, [
      0,
      0,
      a,
    ]);
  }
  // Give the near capsule a back and two rails so that the pullback
  // reveals the other cells behind it without seeing through its floor.
  seal.tube(iron, 0, 0.25, -0.567, 0.417, 0.18, 0.467, [PI / 2, 0, 0], 64);
  seal.rim(-0x227c99, 0, 0.25, -0.463, 0.308, 0.019);
  seal.block(ink, 0, -0.35, -0.185, 0.566, 0.55, 0.454, 0.06);
  for (const hand of hands) {
    seal.block(iron, hand * 0.199, -0.46, 0.037, 0.044, 0.88, 0.032, 0.009);
    seal.rod(steel, [hand * 0.349, -0.054, -0.126], [hand * 0.212, -0.337, -0.402], 0.039);
    seal.rod(steel, [hand * 0.37, 0.546, -0.097], [hand * 0.37, 0.546, -0.57], 0.022);
    seal.rod(iron, [hand * 0.195, 0.64, -0.257], [hand * 0.195, 4.36, -0.257], 0.019);
  }
  seal.build(root);
  const pane = new T.Mesh(
    new T.CircleGeometry(0.352, 72),
    new T.MeshBasicMaterial({ color: 0x02111b, transparent: true, opacity: 0.12, depthWrite: false }),
  );
  pane.position.set(0, 0.25, -0.061);
  root.add(pane);

  const ana = officer(stage, 'ana');
  ana.name = 'Ana Sen / surviving engineer';
  ana.position.set(0, -0.383, -0.225);
  ana.scale.setScalar(0.425);
  root.add(ana);
  // Ana has no glowing status pole or UI overlay.  Her faceplate is the
  // signal: three tiny cold lamps that flare exactly with the knocks.
  const beacon = stage.lamp(ana, 0, 1.42, 0.18, false, 0.11);
  const pressure = stage.lamp(ana, 0.105, 1.42, 0.181, false, 0.032);
  const witness = stage.lamp(ana, -0.105, 1.42, 0.181, false, 0.032);
  const updateCells = cellFrames(stage, root);
  const drift = shimmer(stage, root);
  const rays = shafts(root);
  root.play = (time, reveal) => {
    const taps = knockTimes.map((at) => bell(time, at));
    const tap = max(...taps);
    const held = clamp((time - knockTimes.at(-1)) / 0.34);
    const recoil = 1 - smooth(0.11, 0.85, time);
    ana.act(time, 0.06 * sin(time) + 0.19 * recoil, 0.07 + 0.045 * sin(time * 0.8) + 0.12 * recoil,
      0.11 * held, 0.025 - 0.09 * recoil, stage.shot);
    ana.speak();
    ana.pulse(0.12 + 0.88 * (tap + 0.25 * held));
    ana.rotation.y = 0.04 * sin(time * 0.42);
    ana.withdraw(smooth(-0.09, 0.55, time), 1 - smooth(0.32, 0.79, time));
    beacon.material.opacity = 0.42 + 0.58 * (tap + 0.24 * held);
    beacon.scale.setScalar(0.09 + 0.16 * (tap + 0.22 * held));
    pressure.material.opacity = witness.material.opacity = 0.08 + 0.92 * tap;
    pressure.scale.setScalar(0.026 + 0.055 * tap);
    witness.scale.setScalar(0.026 + 0.055 * tap);
    updateCells(time);
    drift(time, reveal);
    rays(time, reveal);
  };
  return root;
}

export function cellblock(stage) {
  const { put, air, particles, travel, focus } = stage;
  air('lamps', false);
  stage.scene.fog = new T.FogExp2(0x020a12, 0.039);
  // Carry the same red flash across the cut while her arm drops.
  const alarm = 1 - smooth(0.09, 0.79, stage.t);
  const wash = new T.Color(0xb9efff).lerp(new T.Color(0xff1712), alarm);
  stage.light(wash.getHex(), 1.46 + 1.3 * alarm, 2.8, -0.31, 0.93, -0.23);
  stage.rim.color.setHex(0x5ee8ff).lerp(new T.Color(0xff1c0f), alarm);
  stage.rim.intensity = 1.48 + 0.9 * alarm;
  stage.fill.color.setHex(0x071b31);
  stage.fill.intensity = 0.19;
  const prisonSet = put('ana-cellblock', prison);
  prisonSet.play(stage.t, stage.q);
  // The main aperture begins as a face-height answer.  The later high-side
  // angle makes the vertical depth and hundreds of unseen bays unmistakable.
  travel([0, 0.3, 0.43, 0, 0.278, -0.19, 0.002, 30], [2.44, 1.85, 6.35, -0.12, 0.62, -9.11, -0.028, 38], stage.q);
  focus(0.79 + 8.4 * stage.q, 1.38 - 0.55 * stage.q);
  particles(false);
  return prisonSet;
}
