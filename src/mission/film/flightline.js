import { debrisField } from './fleet-foundry.js';
import { interceptFx } from './intercept-fx.js';
import { moon, skiff } from './orrery.js';
import {
  parts,
  smooth,
  hands,
  tau,
  ink,
  iron,
  steel,
  silver,
  cream,
  brass,
  gold,
  cyan,
} from './workshop.js';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;
const front = [PI / 2, 0, 0];
const pulse = (q, phase = 0) => 0.5 + 0.5 * sin(tau * (q + phase));

function lamp(stage, parent, x, y, z, color, size = 0.42) {
  const flare = stage.lamp(parent, x, y, z, false, size);
  flare.material.color.setHex(color);
  return flare;
}

// Three independent phase locks, coolant rails, antenna frames and a protected
// witness core keep the relay a physical machine rather than a glowing prop.
function relaySpire(stage) {
  const root = new T.Group(), b = parts(stage), rotors = [];
  for (const [y, r, h, c] of [
    [-0.46, 0.31, 0.19, ink],
    [-0.31, 0.27, 0.12, steel],
    [-0.12, 0.19, 0.27, iron],
    [0.15, 0.17, 0.34, steel],
    [0.43, 0.1, 0.22, iron],
  ]) b.tube(c, 0, y, 0, r, h, r * 0.86, null, 44);
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3;
    b.rod(steel, [0.12 * cos(a), -0.42, 0.12 * sin(a)], [0.37 * cos(a), -0.04, 0.37 * sin(a)], 0.018, 0.009, 14);
    b.rod(brass, [0.13 * cos(a), -0.16, 0.13 * sin(a)], [0.28 * cos(a), 0.35, 0.28 * sin(a)], 0.008, 0.004, 12);
    for (let j = 0; j < 5; j++) {
      const y = -0.35 + j * 0.17;
      b.block(j === 2 ? gold : iron, 0.22 * cos(a), y, 0.22 * sin(a), 0.038, 0.024, 0.063, 0.007, [0, -a, 0]);
      b.block(cyan, 0.25 * cos(a), y, 0.25 * sin(a), 0.012, 0.008, 0.028, 0.002, [0, -a, 0]);
    }
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    b.block(i % 3 ? steel : cream, 0.34 * cos(a), -0.42, 0.34 * sin(a), 0.055, 0.055, 0.1, 0.012, [0, -a, 0]);
  }
  b.rim(brass, 0, -0.2, 0, 0.255, 0.014, front, tau, 72);
  b.rim(silver, 0, 0.19, 0, 0.178, 0.008, front, tau, 72);
  b.build(root);
  const coreMat = new T.MeshPhysicalMaterial({
    color: 0x4adcf2, emissive: 0x35bce6, emissiveIntensity: 1.8, roughness: 0.13,
    metalness: 0.22, transmission: 0.2, transparent: true, opacity: 0.84, envMap: stage.probe,
  });
  const core = new T.Mesh(new T.IcosahedronGeometry(0.113, 3), coreMat);
  core.position.y = 0.095;
  root.add(core);
  const haloMat = new T.MeshBasicMaterial({ color: 0x69eaff, transparent: true, opacity: 0.52, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const rotor = new T.Group();
    const ring = new T.Mesh(new T.TorusGeometry(0.264 + i * 0.058, 0.008, 8, 56), haloMat.clone());
    ring.rotation.x = PI / 2;
    rotor.add(ring);
    rotor.position.y = -0.02 + i * 0.13;
    rotor.rotation.set(i * 0.31, i * 0.67, i * 0.14);
    root.add(rotor);
    rotors.push(rotor);
  }
  const flare = lamp(stage, root, 0, 0.11, 0, 0x68efff, 0.74);
  root.broadcast = (q, hostile = false) => {
    const live = 0.34 + 0.66 * pulse(q * 0.62, hostile ? 0.18 : 0.0);
    core.rotation.set(q * 4.7, q * 2.1, q * 3.3);
    core.scale.setScalar(0.84 + live * 0.28);
    coreMat.emissiveIntensity = hostile ? 1.1 + live * 2.1 : 0.9 + live * 1.7;
    coreMat.color.setHex(hostile ? 0xff734a : 0x54e7ff);
    flare.material.color.setHex(hostile ? 0xff5c38 : 0x64efff);
    flare.material.opacity = 0.2 + live * 0.78;
    rotors.forEach((rotor, i) => {
      rotor.rotation.y = (i & 1 ? -1 : 1) * q * (2.4 + i * 1.37);
      rotor.scale.setScalar(0.88 + live * 0.15 + i * 0.025);
    });
  };
  return root;
}

// A target order is a secured weapon witness: mechanical locks and an optical
// reticle, never a paper prop or vintage display.
function orderArray(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, -0.04, 0, 1.38, 0.076, 0.13, 0.026);
  b.block(steel, 0, 0.018, 0.02, 1.26, 0.019, 0.038, 0.009);
  for (const side of hands) {
    b.block(iron, side * 0.64, 0.075, 0, 0.12, 0.24, 0.13, 0.021, [0, 0, side * 0.2]);
    b.rod(brass, [side * 0.59, -0.02, 0.04], [side * 0.47, 0.31, 0.01], 0.013, 0.007, 14);
    b.block(cyan, side * 0.48, 0.25, 0.03, 0.053, 0.021, 0.012, 0.003);
  }
  for (let i = 0; i < 29; i++) {
    const x = -0.51 + i * 0.036;
    b.block(i % 5 === 0 ? gold : steel, x, 0.095 + 0.017 * sin(i * 2.1), 0.066, 0.012, 0.009, 0.009, 0.002);
  }
  b.build(root);
  const glyph = new T.Group(), rings = [];
  root.add(glyph);
  const cold = new T.MeshBasicMaterial({ color: 0x64efff, transparent: true, opacity: 0.82, depthWrite: false });
  const hot = new T.MeshBasicMaterial({ color: 0xff603c, transparent: true, opacity: 0.82, depthWrite: false });
  for (const r of [0.14, 0.23, 0.33]) {
    const ring = new T.Mesh(new T.TorusGeometry(r, 0.006, 8, 64), cold.clone());
    ring.rotation.x = PI / 2;
    glyph.add(ring);
    rings.push(ring);
  }
  const reticle = new T.Mesh(new T.RingGeometry(0.042, 0.061, 28), cold.clone());
  reticle.rotation.x = PI / 2;
  glyph.add(reticle);
  glyph.position.set(0, 0.29, 0.075);
  const scan = new T.Mesh(new T.PlaneGeometry(0.71, 0.007), cold.clone());
  scan.rotation.x = -PI / 2;
  scan.position.z = 0.079;
  glyph.add(scan);
  const flare = lamp(stage, glyph, 0, 0, 0.079, 0x64efff, 0.58);
  root.read = (q, danger = false) => {
    const color = danger ? 0xff603c : 0x64efff;
    const beat = 0.3 + 0.7 * pulse(q * 1.13, danger ? 0.2 : 0);
    rings.forEach((ring, i) => {
      ring.rotation.z = (i & 1 ? -1 : 1) * q * (1.2 + i * 0.92);
      ring.material = danger ? hot : cold;
      ring.scale.setScalar(0.9 + beat * 0.17 + i * 0.03);
    });
    reticle.material = danger ? hot : cold;
    scan.material = danger ? hot : cold;
    scan.position.y = -0.23 + 0.46 * ((q * 1.7) % 1);
    flare.material.color.setHex(color);
    flare.material.opacity = 0.16 + beat * 0.71;
  };
  return root;
}

// This plant is built as a close-up machine: every large pipe carries a valve
// collar, service cage, actuator, and separate liquid sight glass.
function fuelSpine(stage) {
  const root = new T.Group(), b = parts(stage), wheels = [];
  b.block(ink, 0, -0.38, 0, 1.72, 0.15, 0.72, 0.08);
  for (const side of hands) {
    b.block(steel, side * 0.72, -0.15, 0, 0.18, 0.49, 0.46, 0.037, [0, 0, side * 0.07]);
    b.block(cream, side * 0.79, 0.03, -0.11, 0.077, 0.31, 0.29, 0.022);
    b.block(brass, side * 0.84, 0.19, -0.14, 0.022, 0.09, 0.17, 0.004);
    b.hose(iron, [[side * 0.61, -0.17, -0.21], [side * 0.36, 0.2, -0.06], [side * 0.17, 0.29, 0.27]], 0.024, 26);
    b.hose(brass, [[side * 0.84, 0.1, 0.19], [side * 0.56, 0.42, 0.13], [side * 0.19, 0.44, -0.17]], 0.011, 24);
  }
  for (let i = 0; i < 7; i++) {
    const x = -0.54 + i * 0.18;
    b.tube(i % 2 ? steel : iron, x, 0.06, -0.02, 0.061, 0.72, 0.061, null, 24);
    b.rim(i % 3 ? brass : gold, x, -0.2, -0.02, 0.071, 0.008, front, tau, 36);
    b.block(cyan, x, 0.27, 0.055, 0.028, 0.11, 0.009, 0.003);
  }
  for (let i = 0; i < 3; i++) {
    const z = -0.29 + i * 0.29;
    b.tube(iron, 0, 0.09, z, 0.18, 0.17, 0.18, front, 36);
    b.tube(steel, 0, 0.09, z, 0.13, 0.2, 0.13, front, 36);
    b.rim(gold, 0, 0.09, z - 0.11, 0.151, 0.009, front, tau, 48);
  }
  b.build(root);
  const fluidMat = new T.MeshPhysicalMaterial({
    color: 0xff842f, emissive: 0xd85a1d, emissiveIntensity: 1.25, roughness: 0.18,
    metalness: 0.12, transmission: 0.18, transparent: true, opacity: 0.9,
  });
  const stream = new T.Mesh(new T.CylinderGeometry(0.037, 0.037, 0.82, 28), fluidMat);
  stream.rotation.z = PI / 2;
  stream.position.set(0, 0.09, 0.37);
  root.add(stream);
  for (const side of hands) {
    const wheel = new T.Group();
    const wheelMat = new T.MeshStandardMaterial({ color: 0xbf7440, metalness: 0.87, roughness: 0.31, envMap: stage.probe });
    const hub = new T.Mesh(new T.TorusGeometry(0.12, 0.018, 8, 36), wheelMat);
    hub.rotation.y = PI / 2;
    wheel.add(hub);
    for (let i = 0; i < 6; i++) {
      const spoke = new T.Mesh(new T.BoxGeometry(0.017, 0.18, 0.013), wheelMat);
      spoke.rotation.z = (tau * i) / 6;
      wheel.add(spoke);
    }
    wheel.position.set(side * 0.29, 0.08, 0.39);
    root.add(wheel);
    wheels.push(wheel);
  }
  const flare = lamp(stage, root, 0, 0.1, 0.43, 0xff8b37, 0.63);
  root.flow = (q, urgent = false) => {
    const rate = urgent ? 16 : 7;
    wheels.forEach((wheel, i) => (wheel.rotation.z = q * rate * (i ? -1 : 1)));
    stream.scale.x = 0.82 + 0.22 * pulse(q * 3.7);
    fluidMat.emissiveIntensity = urgent ? 2.3 : 1.25 + 0.65 * pulse(q * 2.1);
    flare.material.opacity = 0.31 + 0.65 * pulse(q * 2.1);
  };
  return root;
}

// Serein carriers do not resemble human freighters. Pressure hulls grow around
// luminous memory capsules; separated armor ribs read in an RTS shot and hold
// up on a close cinematic pass.
function memoryCarrier(stage, seed = 0, wounded = false) {
  const root = new T.Group(), b = parts(stage), cells = [];
  b.tube(ink, 0, 0, 0.02, 0.31, 2.42, 0.19, front, 52);
  b.tube(iron, 0, 0.01, -0.02, 0.255, 2.18, 0.148, front, 52);
  for (const side of hands) {
    for (let i = 0; i < 9; i++) {
      const z = -0.93 + i * 0.23;
      const width = 0.27 + 0.035 * sin(i * 1.3 + seed);
      b.block(i % 3 ? steel : cream, side * width, 0.03 + 0.024 * sin(i), z, 0.11, 0.068, 0.16, 0.023, [0, side * 0.23, side * 0.08]);
      b.block(i % 4 ? iron : brass, side * (width + 0.053), -0.04, z, 0.027, 0.13, 0.1, 0.006, [0, side * 0.27, 0]);
      b.rod(steel, [side * 0.2, 0.08, z - 0.08], [side * 0.38, 0.16, z + 0.085], 0.009, 0.005, 12);
    }
    b.hose(side > 0 ? brass : steel, [[side * 0.16, -0.09, -0.76], [side * 0.42, 0.11, -0.25], [side * 0.31, 0.14, 0.43], [side * 0.16, -0.07, 0.82]], 0.012, 28);
  }
  for (let i = 0; i < 4; i++) {
    const z = -0.63 + i * 0.42;
    b.block(cream, 0, 0.24, z, 0.23, 0.059, 0.15, 0.018, [0, 0, 0.13 * sin(i + seed)]);
    b.block(gold, 0, 0.282, z, 0.14, 0.008, 0.08, 0.002);
  }
  b.build(root);
  const membrane = new T.MeshPhysicalMaterial({
    color: 0x6bd6ce, emissive: 0x2caaa2, emissiveIntensity: 1.15, roughness: 0.16,
    metalness: 0.04, transmission: 0.31, transparent: true, opacity: 0.83, envMap: stage.probe,
  });
  for (let i = 0; i < 5; i++) {
    const cell = new T.Mesh(new T.CapsuleGeometry(0.088, 0.19, 8, 28), membrane.clone());
    cell.rotation.x = PI / 2;
    cell.position.set(0, 0.04 + 0.018 * sin(i + seed), -0.68 + i * 0.34);
    root.add(cell);
    cells.push(cell);
  }
  const engineMat = new T.MeshStandardMaterial({ color: 0x4ce6dd, emissive: 0x27bdb7, emissiveIntensity: 1.5, roughness: 0.19, metalness: 0.32 });
  for (const side of hands) {
    const engine = new T.Mesh(new T.CylinderGeometry(0.097, 0.119, 0.17, 36), engineMat);
    engine.rotation.x = PI / 2;
    engine.position.set(side * 0.17, -0.02, 1.17);
    root.add(engine);
  }
  const flare = lamp(stage, root, 0, 0.04, 1.29, wounded ? 0xff7046 : 0x66f4e6, 0.48);
  root.transit = (q, stress = 0) => {
    root.rotation.z = 0.025 * sin(q * 5.3 + seed);
    cells.forEach((cell, i) => {
      const life = 0.54 + 0.46 * pulse(q * (0.73 + i * 0.06), seed + i * 0.17);
      cell.scale.setScalar(0.9 + life * 0.13 - stress * 0.08);
      cell.material.emissiveIntensity = 0.55 + life * 1.3 - stress * 0.35;
      cell.material.color.setHex(stress > 0.35 && i === 3 ? 0xd66b4d : 0x6bd6ce);
    });
    flare.material.opacity = 0.22 + 0.66 * (1 - stress) * pulse(q * 0.7);
  };
  return root;
}

function memoryCell(stage) {
  const root = new T.Group(), b = parts(stage);
  b.tube(ink, 0, 0, 0, 0.33, 0.94, 0.33, null, 48);
  b.tube(steel, 0, -0.28, 0, 0.36, 0.08, 0.36, null, 48);
  b.tube(iron, 0, 0.29, 0, 0.29, 0.12, 0.29, null, 48);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    b.block(i % 3 ? steel : brass, 0.33 * cos(a), -0.03, 0.33 * sin(a), 0.04, 0.5, 0.064, 0.009, [0, -a, 0]);
    b.block(cyan, 0.35 * cos(a), 0.14, 0.35 * sin(a), 0.012, 0.11, 0.018, 0.002, [0, -a, 0]);
  }
  b.rim(gold, 0, 0.22, 0, 0.292, 0.008, front, tau, 64);
  b.build(root);
  const memoryMat = new T.MeshPhysicalMaterial({
    color: 0x93f2de, emissive: 0x3ecfbd, emissiveIntensity: 1.45, metalness: 0.02,
    roughness: 0.11, transmission: 0.48, transparent: true, opacity: 0.86, envMap: stage.probe,
  });
  const memory = new T.Mesh(new T.IcosahedronGeometry(0.17, 4), memoryMat);
  root.add(memory);
  const flare = lamp(stage, root, 0, 0.03, 0.02, 0x8bf8e4, 0.77);
  root.remember = (q, danger = 0) => {
    const beat = 0.38 + 0.62 * pulse(q * 0.84);
    memory.rotation.set(q * 1.21, q * 2.7, q * 0.64);
    memory.scale.setScalar(0.79 + beat * 0.33);
    memoryMat.emissiveIntensity = 0.6 + beat * 1.7 - danger * 0.52;
    memoryMat.color.setHex(danger > 0.5 ? 0xff735a : 0x93f2de);
    flare.material.color.setHex(danger > 0.5 ? 0xff6047 : 0x8bf8e4);
    flare.material.opacity = 0.2 + beat * 0.73;
  };
  return root;
}

// The Narrows is a weather gate: armored jaws and pressure hoops closing down
// a real corridor, not an unexplained magic portal.
function stormMouth(stage) {
  const root = new T.Group(), jaws = [];
  const ringMat = new T.MeshStandardMaterial({ color: 0x1d2d3c, metalness: 0.88, roughness: 0.28, envMap: stage.probe });
  const warnMat = new T.MeshStandardMaterial({ color: 0x4ad7e8, emissive: 0x2aaebf, emissiveIntensity: 1.4, metalness: 0.38, roughness: 0.18 });
  for (const side of hands) {
    const jaw = new T.Group();
    jaw.position.x = side * 0.83;
    const blade = new T.Mesh(new T.CapsuleGeometry(0.19, 1.12, 10, 36), ringMat);
    blade.rotation.z = side * 0.2;
    jaw.add(blade);
    for (let i = 0; i < 7; i++) {
      const rib = new T.Mesh(new T.BoxGeometry(0.19, 0.035, 0.18), ringMat);
      rib.position.set(side * 0.1, -0.46 + i * 0.15, 0.08 + 0.022 * sin(i));
      rib.rotation.z = side * 0.1;
      jaw.add(rib);
    }
    const rail = new T.Mesh(new T.TorusGeometry(0.76, 0.025, 10, 72, PI * 0.96), warnMat);
    rail.rotation.y = PI / 2;
    rail.rotation.z = side > 0 ? PI * 0.02 : PI * 1.02;
    jaw.add(rail);
    root.add(jaw);
    jaws.push(jaw);
  }
  const mistMat = new T.MeshBasicMaterial({ color: 0x4189a7, transparent: true, opacity: 0.24, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  const mist = new T.Mesh(new T.CircleGeometry(0.92, 72), mistMat);
  mist.rotation.y = PI / 2;
  mist.position.z = -0.05;
  root.add(mist);
  const flare = lamp(stage, root, 0, 0, 0.11, 0x59dced, 1.34);
  root.close = (q, danger = 0) => {
    const crush = smooth(0.14, 1, q) * (0.16 + danger * 0.38);
    jaws.forEach((jaw, i) => {
      const side = i ? 1 : -1;
      jaw.position.x = side * (0.83 - crush);
      jaw.rotation.z = side * (0.11 + crush * 0.41);
    });
    mist.rotation.z = q * 0.87;
    mistMat.opacity = 0.12 + danger * 0.25 + 0.12 * pulse(q * 0.6);
    warnMat.emissiveIntensity = 0.8 + danger * 2.5;
    flare.material.opacity = 0.21 + 0.6 * (1 - danger * 0.24);
  };
  return root;
}

function space(stage, set, tint, sun, axis, lightColor = 0xa8d7ff) {
  set.orbit(tint, sun, axis);
  stage.light(lightColor, 2.65, 1.42, sun[0], sun[1], sun[2]);
  stage.rim.color.setHex(0x6ec9ed);
  stage.fill.color.setHex(0x97c7ef);
  stage.fill.intensity = 0.1;
}

function bridge(stage, set, climate = 'lamps') {
  stage.air(climate, false);
  // Never put a command desk between the lens and the cast. These are face
  // scenes: the armored operator gets the frame and the command bay stays
  // behind their shoulders.
  const bay = stage.put(`flightline-bay-${stage.shot}`, commandBay, 0, -0.16, -2.2, 1.14);
  bay.live(stage.q, climate === 'dusk');
  stage.fill.intensity = climate === 'dusk' ? 0.13 : 0.09;
  stage.rim.color.setHex(climate === 'dusk' ? 0xffaa73 : 0x66d4e6);
}

function commandBay(stage) {
  const root = new T.Group(), b = parts(stage), strips = [];
  for (const side of hands) {
    b.block(ink, side * 1.18, 0.34, 0, 0.24, 1.96, 0.14, 0.045, [0, 0, side * 0.03]);
    b.block(steel, side * 0.99, 0.39, 0.03, 0.12, 1.72, 0.08, 0.021);
    b.rod(brass, [side * 1.03, -0.31, 0.06], [side * 0.8, 1.04, 0.04], 0.018, 0.008, 15);
    for (let i = 0; i < 6; i++) {
      const y = -0.28 + i * 0.24;
      b.block(i % 3 ? iron : cream, side * 0.86, y, 0.1, 0.14, 0.034, 0.04, 0.009, [0, 0, side * 0.12]);
      b.block(cyan, side * 0.82, y + 0.018, 0.13, 0.067, 0.005, 0.006, 0.001);
    }
  }
  b.block(iron, 0, 1.1, 0.04, 2.5, 0.12, 0.16, 0.031);
  b.block(steel, 0, -0.47, 0.04, 2.19, 0.1, 0.12, 0.026);
  b.build(root);
  const mat = new T.MeshBasicMaterial({ color: 0x5ee8ff, transparent: true, opacity: 0.52, depthWrite: false });
  for (let i = 0; i < 5; i++) {
    const strip = new T.Mesh(new T.BoxGeometry(0.48, 0.016, 0.012), mat.clone());
    strip.position.set(0, -0.16 + i * 0.28, 0.15);
    root.add(strip);
    strips.push(strip);
  }
  const flare = lamp(stage, root, 0, 0.48, 0.14, 0x66eaff, 0.62);
  root.live = (q, warm = false) => {
    const beat = 0.28 + 0.72 * pulse(q * 0.53);
    strips.forEach((strip, i) => {
      strip.material.color.setHex(warm ? 0xffad6d : 0x5ee8ff);
      strip.material.opacity = 0.18 + beat * (0.18 + i * 0.025);
      strip.scale.x = 0.76 + 0.18 * pulse(q * 0.8, i * 0.11);
    });
    flare.material.color.setHex(warm ? 0xffad6d : 0x66eaff);
    flare.material.opacity = 0.14 + beat * 0.42;
  };
  return root;
}

function portrait(stage, set, role, x, yaw, turn, nod, reach, lean = 0, climate = 'lamps') {
  bridge(stage, set, climate);
  const actor = set.crew(role, x, -0.88, -1.43, yaw, turn, nod, reach, lean, 1.03);
  // Keep room above the crest as the lens pushes in. Sen's shorter
  // chassis puts the brow below the other two captains.
  const eye = role === 'sen' ? 0.71 : 0.8;
  const q = stage.q;
  stage.travel(
    [x - 0.28, 0.72, -0.03, x - 0.015, eye, -1.42, 0.004, 29],
    [x + 0.06, 0.69, -0.19, x + 0.03, eye + 0.028, -1.44, -0.012, 28],
    q,
  );
  stage.focus?.(1.42, 0.34);
  return actor;
}

function serein(stage, t, x, y, z, size, yaw, pitch = 0, roll = 0) {
  stage.ship(1, t, x, y, z, size, yaw, pitch, roll);
}

// The nearer, aft escort loses thrust first. Sample the same path for
// each exhaust point so the trail bends into the roll with the hull.
function fallBehind(ship, index, t) {
  if (index !== 4) return;
  const pitch = smooth(0.34, 1.17, t) - smooth(1.21, 2.18, t);
  const lag = smooth(0.24, 3.85, t);
  const hit = smooth(2.48, 2.75, t) - smooth(2.8, 3.59, t);
  ship.position.x += 0.11 * lag;
  ship.position.z -= 0.34 * lag;
  ship.position.y -= 0.21 * smooth(0.49, 1.9, t) + 0.09 * smooth(2.61, 3.89, t);
  ship.rotation.x += 0.38 * pitch + 0.28 * hit;
  ship.rotation.z += 0.58 * pitch - 0.8 * hit - 0.16 * lag;
}

// A shearing edge of ionised cloud passes between the lens and the
// straggler. The flash is local to the cloud and lights the banking hull.
function squall(stage) {
  const uniforms = { atlas: stage.mesh.material.uniforms.atlas, time: { value: 0 }, flash: { value: 0 } };
  const cloud = new T.Mesh(new T.PlaneGeometry(14, 12), new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, toneMapped: false,
    vertexShader: `
      varying vec2 p;
      void main() {
        p = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform sampler2D atlas;
      uniform float time, flash;
      float vapor(vec2 at) {
        float n = 0., weight = .5;
        for (int i = 0; i < 6; i++) {
          n += weight * (texture2D(atlas, at/256.).r - .5);
          at = mat2(1.58, 1.36, -1.36, 1.58)*at + 32.;
          weight *= .54;
        }
        return n;
      }
      void main() {
        vec2 q = p + vec2(.36*p.y, .61*time);
        if (q.x < -1.6) discard;
        float swell = vapor(q*2.9 + 15.);
        float wisps = vapor(q*vec2(4.2, 9.1) + swell*2.1 + time*.29);
        float d = q.x + swell*.89 + wisps*.3;
        float density = smoothstep(-.39, .45, d) * (.57 + wisps*.96);
        float rim = exp(-abs(d)*6.) * (.46 + swell + .57*wisps);
        float arc = exp(-abs(d+.21*wisps-.08)*82.);
        vec3 c = mix(vec3(.032,.07,.17),vec3(.26,.48,.69),density);
        c += vec3(.27,.7,1.)*rim + vec3(.66,.83,1.)*flash*(rim*2.+arc);
        gl_FragColor = vec4(c, min(.94,density+rim+arc*flash));
      }`,
  }));
  const light = new T.PointLight(0x77caff, 0, 3.5, 2);
  cloud.add(light);
  cloud.renderOrder = 8;
  cloud.roll = (t) => {
    uniforms.time.value = t;
    const flash = Math.exp(-14 * Math.abs(t - 2.63)) + .67 * Math.exp(-11 * Math.abs(t - 2.91));
    uniforms.flash.value = flash;
    light.intensity = 1.4 + flash * 13;
  };
  return cloud;
}

function turretRun(stage, q, z = -2.8, spread = 1) {
  for (let i = 0; i < 3; i++) {
    const offset = i - 1;
    stage.put(
      `flightline-hunter-${stage.shot}-${i}`,
      skiff,
      offset * 0.41 * spread - 0.16 + q * 0.28,
      0.11 * sin(q * 4 + i),
      z - i * 0.37,
      0.52,
      -0.27 + offset * 0.18,
      0.13,
      0.04 * offset,
    );
  }
}

export function direct(stage, set, shot, s) {
  const { q, t, put, travel, particles } = stage;
  switch (shot) {
    case 'f2-vigil': {
      space(stage, set, [0.16, 0.42, 0.71], [0.29, 0.4, -1], [-0.28, -0.74, -0.44], 0xc6e8ff);
      put('f2-moon', moon, 6.8, 2.8, -27, 10.8).signal(0.13 + 0.18 * pulse(q));
      put('f2-shards', debrisField, 0, -0.13, -5.1, 0.72).tumble(t);
      serein(stage, t, 0.82 - q * 1.06, 0.52, -1.82, 4.62, -1.17, 0.03, 0.11);
      const relay = put('f2-vigil-relay', relaySpire, 0.72, 0.04, -1.96, 0.76, 0.22, 0.09, 0.03);
      relay.broadcast(q * 0.8);
      travel([-2.42, 1.62, 6.35, -0.42, 0.46, -0.62, 0.012, 39], [1.11, 1.08, 5.06, 0.37, 0.39, -1.12, -0.02, 41]);
      break;
    }
    case 'f2-empty': {
      const read = put('f2-order', orderArray, -0.57, -0.02, -1.92, 0.55, 0.06, 0.02);
      read.read(q, true);
      portrait(stage, set, 'sen', 0.36, -0.3, -0.21 + 0.25 * q, -0.12, 0.33, 0.06);
      stage.light(0xff764c, 1.84, 1.14, 0.61, 0.53, -0.32);
      break;
    }
    case 'f2-voss': {
      const mark = put('f2-family-mark', orderArray, -0.57, 0.02, -1.93, 0.46, -0.12, 0.03);
      mark.read(q * 0.8, false);
      portrait(stage, set, 'voss', 0.3, 0.18, 0.19 - 0.32 * q, 0.11, 0.22 + 0.22 * q, 0.04);
      stage.light(0x6de7e1, 1.48, 1.35, -0.71, 0.51, -0.37);
      break;
    }
    case 'f2-hunters': {
      space(stage, set, [0.12, 0.37, 0.66], [0.42, 0.31, -1], [-0.19, -0.71, -0.49], 0xc4e6ff);
      serein(stage, t, 0.2 - q * 0.77, 0.46, -1.98, 4.34, -1.08, 0.08, 0.07);
      turretRun(stage, q, -2.08, 1.05);
      const lock = put('f2-hunt-lock', orderArray, 0.11, 0.36, -0.83, 0.68, 0.03, 0.06);
      lock.read(q * 1.2, true);
      travel([2.71, 1.42, 6.17, 0.1, 0.34, -0.8, -0.07, 39], [1.18, 1.04, 5.01, -0.08, 0.3, -1.15, -0.02, 42]);
      break;
    }
    case 'f2-proof': {
      space(stage, set, [0.12, 0.43, 0.68], [0.19, 0.58, -1], [-0.14, -0.81, -0.32], 0xb8e7ff);
      // The evidence relay is a sealed gate-array: thousands of keyed plates
      // retain the firing order, so it reads as strategic infrastructure.
      stage.portal(t, 0.08 + 0.14 * q, 1.84, -0.33, 0.03, -2.53);
      const witness = put('f2-proof-witness', orderArray, 0.55, 0.11, -1.94, 0.39, -0.11, 0.03);
      witness.read(q * 1.3, false);
      serein(stage, t, 0.72 - q * 0.41, 0.34, -3.35, 2.72, -1.13, 0.02, 0.04);
      put('f2-proof-skiff', skiff, -0.91 + 0.45 * q, -0.2, -2.31, 0.5, -0.73, 0.18, 0.13);
      put('f2-proof-shards', debrisField, 0, -0.31, -5.4, 0.28).tumble(t);
      travel([1.46, 0.78, 3.41, 0, 0.09, -1.61, -0.04, 37], [0.85, 0.56, 2.48, 0.02, 0.09, -1.73, 0.02, 39]);
      break;
    }
    case 'f2-interdict': {
      space(stage, set, [0.15, 0.35, 0.59], [0.38, 0.42, -1], [-0.31, -0.64, -0.54], 0xb6ddff);
      serein(stage, t, -0.36 + q * 0.41, 0.43, -2.13, 4.08, -1.24, 0.05, 0.05);
      put('f2-brake-hunter', skiff, 0.34 - 0.48 * q, 0.05 + 0.09 * q, -1.64, 0.75, 0.39, -0.12, 0.1);
      put('f2-brake-impact', interceptFx, 0.08, 0.03, -1.38, 0.58, 0.22, 0.11).hit(0.08 + q * 0.57);
      travel([2.26, 1.15, 5.71, 0.03, 0.31, -0.92, -0.04, 38], [0.87, 0.98, 4.69, -0.08, 0.25, -1.13, 0.03, 40]);
      break;
    }
    case 'f2-decision': {
      const read = put('f2-decision-order', orderArray, -0.57, -0.02, -1.92, 0.54, 0.03, 0.02);
      read.read(q * 1.08, false);
      portrait(stage, set, 'vale', 0.36, -0.3, -0.19 + 0.33 * q, -0.06 + 0.16 * q, 0.38, 0.09, 'dusk');
      stage.light(0x66e2ff, 1.93, 1.37, 0.46, 0.61, -0.43);
      break;
    }
    case 'f2-handoff': {
      space(stage, set, [0.15, 0.43, 0.72], [0.26, 0.49, -1], [-0.12, -0.79, -0.45], 0xc0ecff);
      const west = put('f2-west-relay', relaySpire, -0.77, -0.14, -2.76, 0.67, -0.32, 0.16, 0.06);
      const east = put('f2-east-relay', relaySpire, 0.78, 0.08, -2.63, 0.67, 0.43, -0.11, -0.04);
      west.broadcast(q * 0.9);
      east.broadcast(q * 0.9 + 0.32);
      serein(stage, t, -0.97 + q * 1.23, 0.42, -2.18 - q * 0.18, 4.5, -1.18, 0.05, 0.04);
      put('f2-route-escort', skiff, -0.1 + q * 0.48, -0.08, -2.43, 0.59, -0.07, 0.08, -0.04);
      travel([-2.04, 1.42, 6.45, 0, 0.35, -0.93, 0, 38], [1.15, 1.09, 5.17, 0.25, 0.29, -1.31, -0.02, 40]);
      break;
    }

    case 'f3-salt': {
      space(stage, set, [0.33, 0.31, 0.43], [0.61, 0.2, -1], [-0.19, -0.7, -0.51], 0xf1b488);
      put('f3-moon', moon, 6.4, 2.3, -28, 9.7).signal(0.06);
      const plant = put('f3-refinery', fuelSpine, 0.67, -0.16, -2.78, 0.58, -0.13, 0.1, -0.04);
      plant.flow(q * 0.45);
      serein(stage, t, 0.76 - q * 0.52, 0.48, -2.12, 4.23, -1.11, 0.03, 0.07);
      stage.ship(0, t, -1.7 + q * 0.21, 0.26, -3.38, 2.82, 1.47, -0.03, 0.06);
      put('f3-wake', debrisField, 0, -0.44, -6.2, 0.23).tumble(t);
      travel([-2.12, 1.48, 6.14, -0.18, 0.36, -1.03, 0.02, 38], [1.02, 1.1, 4.96, 0.23, 0.31, -1.27, -0.03, 40]);
      break;
    }
    case 'f3-unlock': {
      const console = put('f3-access', orderArray, -0.55, -0.02, -1.93, 0.53, 0.02, 0.02);
      console.read(q * 1.2, q > 0.42);
      const pipe = put('f3-access-pipe', fuelSpine, -0.68, -0.43, -2.03, 0.3, 0.23, 0, 0.03);
      pipe.flow(q * 0.84, q > 0.56);
      portrait(stage, set, 'sen', 0.35, -0.3, -0.18 + 0.22 * q, -0.13, 0.42, 0.09, 'dusk');
      stage.light(q > 0.44 ? 0xff764c : 0xffb05c, 1.94, 1.15, 0.57, 0.55, -0.41);
      break;
    }
    case 'f3-voss': {
      const pipe = put('f3-voss-pipe', fuelSpine, -0.66, -0.42, -2.02, 0.34, -0.13, 0.02, 0.04);
      pipe.flow(q * 0.97, true);
      portrait(stage, set, 'voss', 0.31, 0.18, 0.19 - 0.2 * q, 0.08, 0.34, 0.07);
      stage.light(0xffa14f, 1.57, 1.3, -0.67, 0.59, -0.41);
      break;
    }
    case 'f3-distress': {
      space(stage, set, [0.3, 0.28, 0.42], [0.58, 0.26, -1], [-0.25, -0.68, -0.47], 0xe7af86);
      const plant = put('f3-distress-plant', fuelSpine, -0.52, -0.11, -2.69, 0.86, 0.13, 0.14, -0.05);
      plant.flow(q * 0.7, true);
      serein(stage, t, 0.51 - q * 0.36, 0.43, -2.16, 3.76, -1.12, 0.03, 0.06);
      put('f3-raft', skiff, 0.49 - q * 0.1, -0.06 + 0.12 * sin(q * 6), -1.54, 0.42, 0.57, 0.1, 0.17);
      const beacon = put('f3-raft-relay', relaySpire, 0.47, 0.03, -1.31, 0.23, 0, 0.1);
      beacon.broadcast(q * 2.1, true);
      travel([2.35, 1.16, 5.88, 0.02, 0.2, -1.16, 0.01, 43], [0.91, 0.91, 4.69, 0.06, 0.16, -1.38, -0.02, 46]);
      break;
    }
    case 'f3-valves': {
      const left = put('f3-air-valve', fuelSpine, -0.74, -0.4, -2.07, 0.31, -0.19, 0.04, 0.02);
      const right = put('f3-fuel-valve', fuelSpine, 0.69, -0.4, -2.04, 0.31, 0.21, -0.05, -0.02);
      left.flow(q * 0.8, false);
      right.flow(q * 0.8 + 0.28, true);
      portrait(stage, set, 'vale', 0.06, 0.04, -0.18, 0.58, 0.13, 0.13, 'dusk');
      stage.light(0xff9445, 1.72, 1.22, 0.19, 0.67, -0.39);
      break;
    }
    case 'f3-transfer': {
      space(stage, set, [0.3, 0.28, 0.42], [0.54, 0.3, -1], [-0.19, -0.76, -0.43], 0xf0bd8f);
      const plant = put('f3-transfer-plant', fuelSpine, 0, 0.02, -1.34, 1.08, 0.02, 0.04, 0.04);
      plant.flow(q * 1.15, true);
      serein(stage, t, -0.48 + q * 0.72, 0.42, -2.04, 4.05, -1.14, 0.05, 0.05);
      put('f3-transfer-raft', skiff, 0.84 - q * 0.42, 0.02, -2.02, 0.43, 0.17, 0.08, -0.07);
      travel([2.24, 1.18, 5.71, 0.02, 0.25, -1.15, 0.02, 41], [0.84, 0.99, 4.65, 0, 0.2, -1.38, -0.02, 43]);
      break;
    }
    case 'f3-promise': {
      const mark = put('f3-route-mark', orderArray, -0.57, -0.02, -1.92, 0.46, -0.23, 0.04);
      mark.read(q * 0.78, false);
      portrait(stage, set, 'voss', 0.31, 0.22, 0.16 - 0.23 * q, 0.05, 0.36, 0.07);
      stage.light(0x6ee0d5, 1.63, 1.35, -0.7, 0.54, -0.42);
      break;
    }
    case 'f3-handoff': {
      space(stage, set, [0.27, 0.31, 0.49], [0.42, 0.39, -1], [-0.2, -0.73, -0.49], 0xd5e8ff);
      const line = put('f3-departure-relay', relaySpire, 0, -0.06, -1.98, 0.71, 0.06, 0.04);
      line.broadcast(q * 0.86);
      serein(stage, t, -1.02 + q * 1.36, 0.43, -2.11 - q * 0.14, 4.48, -1.17, 0.05, 0.03);
      put('f3-departure-wing', skiff, -0.09 + q * 0.75, -0.06, -2.44, 0.62, -0.08, 0.08, -0.05);
      put('f3-departure-raft', skiff, -0.67 + q * 0.82, 0.2, -2.67, 0.35, -0.13, 0.04, 0.02);
      travel([-2.01, 1.39, 6.34, 0, 0.34, -0.94, 0, 38], [1.16, 1.08, 5.08, 0.25, 0.29, -1.31, -0.02, 40]);
      break;
    }

    case 'f4-gate': {
      space(stage, set, [0.13, 0.32, 0.48], [0.17, 0.35, -1], [-0.28, -0.77, -0.43], 0x9ed8ef);
      particles(true);
      stage.portal(t, 0.16 + 0.25 * q, 3.38, 0.08, 0.02, -5.34);
      serein(stage, t, -0.72 + q * 1.12, 0.58, -2.1 - q * 0.22, 4.85, -1.14, 0.04, 0.06);
      put('f4-gate-escort-a', skiff, -1.31 + q * 0.52, 0.06, -2.9, 0.35, -0.31, 0.1, -0.03);
      put('f4-gate-escort-b', skiff, 0.96 + q * 0.42, 0.19, -3.08, 0.29, 0.15, 0.06, 0.03);
      travel([-2.3, 1.57, 6.5, -0.18, 0.39, -1.09, 0.015, 39], [1.2, 1.13, 5.12, 0.21, 0.34, -1.43, -0.02, 42]);
      break;
    }
    case 'f4-blood': {
      const mark = put('f4-blood-mark', orderArray, -0.57, -0.02, -1.92, 0.48, -0.19, 0.02);
      mark.read(q * 0.78, false);
      portrait(stage, set, 'voss', 0.31, 0.2, 0.15 - 0.29 * q, 0.05, 0.27, 0.08);
      stage.light(0x76e7d8, 1.68, 1.43, -0.66, 0.57, -0.43);
      break;
    }
    case 'f4-oren': {
      const mark = put('f4-oren-mark', orderArray, -0.52, -0.03, -1.94, 0.48, 0.05, 0.03);
      mark.read(q * 0.67, false);
      portrait(stage, set, 'voss', 0.34, 0.31, -0.25 + 0.2 * q, -0.18 + 0.21 * q, 0.32, 0.11, 'dusk');
      stage.light(0xffb16b, 1.35, 1.21, -0.42, 0.64, -0.35);
      break;
    }
    case 'f4-clock': {
      space(stage, set, [0.11, 0.28, 0.42], [0.11, 0.3, -1], [-0.29, -0.79, -0.41], 0xa0d7ed);
      particles(true);
      stage.portal(t, 0.76 - 0.64 * smooth(1.22, 3.94, t), 3.08, 0.15, 0.02, -4.34);
      stage.ship(1, t, -0.42 - 1.88 * q, 0.62, -1.91, 4.38, -1.18, 0.04, 0.05, fallBehind);
      put('f4-squall', squall, 4.76 - 3.31 * smooth(0.56, 3.23, t), -0.4, 0.91).roll(t);
      put('f4-clock-debris', debrisField, 0, -0.25, -5.2, 0.32).tumble(t);
      travel([2.34, 1.43, 5.32, 0.15, 0.28, -1.0, 0.04, 38], [1.54, 0.76, 3.72, -0.19, 0.03, -0.95, -0.04, 41]);
      break;
    }
    case 'f4-warning': {
      space(stage, set, [0.12, 0.3, 0.45], [0.21, 0.31, -1], [-0.22, -0.77, -0.45], 0xb1dbef);
      const glyph = put('f4-warning-order', orderArray, 0.02, 0.32, -0.82, 0.83, 0.02, 0.02);
      glyph.read(q * 1.42, true);
      serein(stage, t, 0.36 - q * 0.54, 0.5, -1.92, 4.38, -1.13, 0.04, 0.05);
      travel([2.1, 1.3, 5.9, 0, 0.29, -1.03, 0.02, 39], [0.68, 1.04, 4.74, 0, 0.23, -1.27, -0.01, 42]);
      break;
    }
    case 'f4-attack': {
      space(stage, set, [0.12, 0.29, 0.43], [0.28, 0.32, -1], [-0.25, -0.74, -0.45], 0xb3d9ee);
      particles(true);
      serein(stage, t, -0.42 + q * 0.34, 0.5, -1.96, 4.31, -1.19, 0.05, 0.05);
      turretRun(stage, q, -1.53, 0.94);
      put('f4-impact', interceptFx, -0.12, 0.07, -1.87, 0.66, 0.12, 0.08).hit(q * 0.88);
      travel([2.3, 1.2, 5.91, 0.02, 0.25, -1.07, -0.05, 39], [0.81, 0.98, 4.72, -0.08, 0.19, -1.31, 0.02, 42]);
      break;
    }
    case 'f4-promise': {
      const read = put('f4-rear-order', orderArray, -0.57, -0.02, -1.92, 0.53, 0.04, 0.02);
      read.read(q * 0.9, false);
      portrait(stage, set, 'vale', 0.35, -0.3, -0.2 + 0.29 * q, -0.1 + 0.13 * q, 0.44, 0.1, 'dusk');
      stage.light(0x69dffc, 2.02, 1.39, 0.48, 0.63, -0.43);
      break;
    }
    case 'f4-cross': {
      space(stage, set, [0.12, 0.31, 0.47], [0.17, 0.39, -1], [-0.24, -0.78, -0.42], 0xb4e3f2);
      particles(true);
      stage.portal(t, 0.42 + 0.32 * q, 3.48, 0.08, 0.02, -5.08);
      serein(stage, t, -0.91 + q * 1.37, 0.51, -2.1 - q * 0.31, 4.75, -1.15, 0.04, 0.04);
      put('f4-cross-escort', skiff, -0.66 + q * 0.64, 0.07, -2.38 - q * 0.35, 0.57, -0.11, 0.08, -0.04);
      travel([-2.24, 1.49, 6.46, 0, 0.35, -1.03, 0.01, 38], [1.19, 1.08, 5.12, 0.26, 0.29, -1.39, -0.02, 41]);
      break;
    }
    default:
      break;
  }
}
