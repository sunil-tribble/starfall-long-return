import { exterior } from './batteries.js';
// Bay Six interior coverage.  The orbital action is staged by the companion
// exterior reel; this module owns the human-scale proof of what changed the
// battle: a bad readout, Ivo's camera, Voss's plea, and Vale's hand on the
// order that reverses the guns.
import { parts, hands, ink, iron, steel, silver, brass, cyan, gold, signal } from './workshop.js';

const T = globalThis.THREE;
const { PI, sin } = Math;

function glow(color, strength = 1.2) {
  return new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: strength,
    metalness: 0.18,
    roughness: 0.24,
    toneMapped: true,
  });
}

function solid(stage, color, roughness = 0.24) {
  return new T.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0.84,
    clearcoat: 0.32,
    clearcoatRoughness: 0.16,
    envMap: stage.probe,
    envMapIntensity: 1.06,
  });
}

function mesh(parent, geometry, material, x = 0, y = 0, z = 0, rotation) {
  const item = new T.Mesh(geometry, material);
  item.position.set(x, y, z);
  if (rotation) item.rotation.set(...rotation);
  item.castShadow = item.receiveShadow = true;
  parent.add(item);
  return item;
}

// This is deliberately compact and low in frame. It never replaces an actor
// close-up with an interface. The six inset wells are a physical, auditable
// fact: when they wake, a viewer understands that six transports contain life.
function witnessConsole(stage) {
  const root = new T.Group();
  root.name = 'Bay Six witness console';
  const b = parts(stage);
  const amber = glow(0xffaa58, 1.15);
  const alive = glow(0x65dff3, 1.4);
  const alarm = glow(0xff4e36, 1.35);
  const dark = solid(stage, 0x0b121a, 0.22);
  const lens = new T.MeshPhysicalMaterial({
    color: 0x101d27,
    roughness: 0.09,
    metalness: 0.5,
    clearcoat: 0.92,
    clearcoatRoughness: 0.06,
    envMap: stage.probe,
    envMapIntensity: 1.42,
  });
  b.block(ink, 0, -0.14, 0, 0.78, 0.15, 0.48, 0.05);
  b.block(iron, 0, -0.046, 0, 0.69, 0.065, 0.4, 0.028);
  b.block(steel, 0, -0.005, 0, 0.61, 0.023, 0.34, 0.011);
  for (const side of hands) {
    b.block(iron, side * 0.31, -0.018, 0.04, 0.11, 0.16, 0.36, 0.024, [0, side * 0.16, 0]);
    b.rod(steel, [side * 0.23, -0.11, 0.16], [side * 0.39, 0.105, -0.1], 0.018, 0.01, 13);
    b.hose(side > 0 ? brass : iron, [[side * 0.21, -0.02, 0.16], [side * 0.39, 0.075, 0.07], [side * 0.33, 0.125, -0.13]], 0.009, 14);
  }
  for (let i = 0; i < 9; i++) {
    const x = -0.24 + i * 0.06;
    b.block(i === 4 ? gold : steel, x, 0.024, 0.18, 0.024, 0.008, 0.09, 0.003);
  }
  b.build(root);
  // The black-glass plane is shallow and angled down from the actor's face,
  // so a rack can travel from visor to fingers without hiding either.
  mesh(root, new T.BoxGeometry(0.57, 0.015, 0.31), lens, 0, 0.098, -0.04, [-0.37, 0, 0]);
  const trace = mesh(root, new T.BoxGeometry(0.44, 0.008, 0.015), amber, 0, 0.127, -0.166, [-0.37, 0, 0]);
  const wells = [];
  for (let i = 0; i < 6; i++) {
    const x = -0.19 + i * 0.076;
    wells.push(mesh(root, new T.CylinderGeometry(0.018, 0.024, 0.008, 18), amber, x, 0.134, -0.158, [PI / 2 - 0.37, 0, 0]));
  }
  const eye = mesh(root, new T.CircleGeometry(0.027, 24), amber, 0, 0.03, -0.252);
  const ring = mesh(root, new T.TorusGeometry(0.055, 0.006, 8, 28), dark, 0, 0.03, -0.247, [0, 0, 0]);
  ring.rotation.x = PI / 2;
  root.read = (time, state = 'empty', fade = 0) => {
    const pulse = 0.52 + 0.48 * sin(time * 3.7);
    const lit = state !== 'empty';
    const bad = state === 'contradiction';
    const material = bad ? alarm : lit ? alive : amber;
    trace.material = material;
    trace.position.z = -0.159 + 0.13 * sin(time * 1.7);
    trace.scale.x = 0.7 + 0.24 * pulse;
    eye.material = material;
    eye.scale.setScalar(1 + pulse * 0.11);
    wells.forEach((well, i) => {
      well.material = bad && i % 2 ? alarm : material;
      well.scale.setScalar((lit ? 1 : 0.28 + (i === 2 ? pulse * 0.12 : 0)) * (1 - fade));
    });
  };
  return root;
}

// A Serein command bay is made of tensioned, grown conduits over a deliberately
// industrial floor. It gives Voss a species-specific silhouette and a warm
// eye light while leaving the frame around her head empty.
function sereinCabin(stage) {
  const root = new T.Group();
  root.name = 'Serein command bay';
  const b = parts(stage);
  b.block(ink, 0, -0.16, -1.91, 4.7, 0.28, 1.46, 0.07);
  b.block(iron, 0, -0.025, -1.92, 4.41, 0.055, 1.34, 0.026);
  for (const side of hands) {
    for (let i = 0; i < 4; i++) {
      const x = side * (0.7 + i * 0.27);
      b.hose(0x653044, [[x, -0.02, -1.78], [x + side * 0.07, 0.35 + i * 0.12, -1.99], [x + side * 0.02, 0.82 + i * 0.12, -2.24]], 0.045 - i * 0.005, 22);
      b.rod(i % 2 ? brass : steel, [x, 0.02, -1.75], [x + side * 0.04, 0.65 + i * 0.1, -2.12], 0.013, 0.005, 12);
    }
    b.block(iron, side * 1.52, 0.42, -2.13, 0.16, 1.1, 0.27, 0.038, [0, side * 0.13, 0]);
    b.block(side > 0 ? cyan : gold, side * 1.45, 0.52, -1.94, 0.015, 0.65, 0.019, 0.005, [0, side * 0.13, 0]);
  }
  b.loft(0x542a3d, [[-0.12, 1.0, 0.64], [0.16, 1.24, 0.88], [0.43, 1.15, 0.79], [0.61, 0.94, 0.58]], 52, 0.15);
  b.rim(cyan, 0, 0.36, -1.83, 0.43, 0.013, [PI / 2, 0, 0], PI * 1.33, 44);
  b.build(root);
  const core = mesh(root, new T.SphereGeometry(0.1, 24, 16), glow(0xd97942, 1.35), 0, 0.18, -1.74);
  root.breathe = (time) => core.scale.setScalar(0.9 + 0.11 * sin(time * 2.3));
  return root;
}

function setBridge(stage, set, q, state) {
  set.orbit([0.112, 0.23, 0.42], [-0.27, 0.11, -1], [-0.1, -0.8, -0.51]);
  set.desk();
  stage.light(state === 'contradiction' ? 0xff8b4e : 0xffc795, state === 'contradiction' ? 2.2 : 1.72, 1.4, -0.78, 0.58, -0.18);
  stage.rim.color.setHex(0x69c9ff);
  stage.fill.color.setHex(0x7b91b6);
  stage.fill.intensity = 0.086;
  const console = stage.put('bay-witness-console', witnessConsole, 0.51, -0.042, -1.03, 0.72, -0.14, 0, 0);
  console.read(stage.t, state, state === 'cut' ? q : 0);
}

function vale(stage, set, q, reach = 0.3, turn = -0.2) {
  const actor = set.crew(
    'vale',
    0.037,
    -0.9,
    -1.67,
    -0.12,
    turn + q * 0.22,
    0.19 + q * 0.08,
    reach,
    0.062 + q * 0.025,
  );
  actor.pulse(0.22 + reach * 0.46);
  return actor;
}

function sen(stage, set, q) {
  const actor = set.crew('sen', 0.053, -0.9, -1.66, -0.14, -0.22 + q * 0.34, 0.18 + q * 0.12, 0.52 + q * 0.24, 0.065);
  actor.pulse?.(0.42 + q * 0.28);
  return actor;
}

function voss(stage, set, q) {
  set.orbit([0.11, 0.17, 0.28], [-0.29, 0.16, -1], [-0.11, -0.81, -0.48]);
  const cabin = stage.put('bay-serein-cabin', sereinCabin);
  cabin.breathe(stage.t);
  stage.light(0xff9e66, 1.93, 1.67, -0.69, 0.55, -0.48);
  stage.rim.color.setHex(0x5bd2c4);
  stage.fill.color.setHex(0x573b5e);
  stage.fill.intensity = 0.108;
  const actor = set.crew('voss', 0.055, -0.9, -1.67, -0.12, -0.22 + q * 0.29, 0.18, 0.45 + q * 0.22, 0.064);
  actor.pulse(0.44 + q * 0.27);
  return actor;
}

export function direct(stage, set, shot, s) {
  const { q, travel } = stage;
  switch (shot) {
    case 'b-order':
      setBridge(stage, set, q, 'empty');
      vale(stage, set, q, 0.26, -0.28);
      travel([0.98, 0.66, -0.73, 0.12, 0.667, -1.59, 0.023, 27], [0.14, 0.561, -0.82, 0.047, 0.698, -1.67, -0.019, 30]);
      stage.focus(1.15, 2.9);
      break;
    case 'b-pods':
      setBridge(stage, set, q, 'people');
      sen(stage, set, q);
      // Drop just far enough to keep Ivo's reaching forearm and all six lit
      // wells in frame; his face remains the focus, not the hardware.
      travel([-0.88, 0.7, -0.6, 0.04, 0.65, -1.5, 0.018, 32], [-0.3, 0.76, -0.76, 0.04, 0.62, -1.52, -0.015, 31]);
      stage.focus(1.42, 2.75);
      break;
    case 'b-serein':
      voss(stage, set, q);
      travel([-0.86, 0.67, -0.72, 0.055, 0.674, -1.62, 0.024, 28], [-0.25, 0.62, -0.9, 0.055, 0.67, -1.66, -0.017, 28]);
      stage.focus(1.22, 2.7);
      break;
    case 'b-verify':
      setBridge(stage, set, q, 'contradiction');
      vale(stage, set, q, 0.79, -0.18);
      // The hand moves across the console, then the focus returns to Vale's
      // optical assembly. The physical relationship proves this is a choice.
      travel([0.94, 0.98, -0.43, 0.12, 0.42, -1.5, -0.021, 39], [0.57, 0.75, -0.74, 0.1, 0.67, -1.59, 0.016, 29]);
      stage.focus(1.48, 2.45);
      break;
    case 'b-decide':
      setBridge(stage, set, q, 'cut');
      vale(stage, set, q, 0.42 + q * 0.25, -0.32 + q * 0.46);
      travel([-0.98, 0.63, -0.46, -0.08, 0.59, -1.53, 0.021, 32], [-0.19, 0.59, -0.79, 0.06, 0.668, -1.63, -0.016, 24]);
      stage.focus(1.46, 2.72);
      break;
    default:
      if (!exterior(stage, set, shot)) throw new Error('Unknown Bay Six shot ' + shot);
  }
}
