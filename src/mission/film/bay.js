import { bayContact } from './beats.js';
import { exterior } from './batteries.js';
// Bay Six interior coverage.  The orbital action is staged by the companion
// exterior reel; this module owns the human-scale proof of what changed the
// battle: a bad readout, Ivo's camera, Voss's plea, and Vale's hand on the
// order that reverses the guns.
import { smooth, parts, hands, ink, iron, steel, silver, brass, cyan, gold, signal } from './workshop.js';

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
  b.block(iron, 0, 0.056, -0.04, 0.6, 0.09, 0.35, 0.018, [0.37, 0, 0]);
  b.block(steel, 0, 0.079, -0.19, 0.59, 0.15, 0.064, 0.012);
  b.block(ink, 0, 0.158, -0.155, 0.55, 0.045, 0.096, 0.009, [0.37, 0, 0]);
  for (const side of hands) {
    b.block(steel, side * 0.288, 0.109, -0.137, 0.042, 0.15, 0.178, 0.013, [0.37, 0, 0]);
    for (let j = 0; j < 6; j++) {
      b.block(brass, side * 0.288, 0.159 + 0.009 * j, -0.046 - j * 0.024, 0.031, 0.006, 0.007, 0.002);
    }
  }
  // Machine the switch collars into the inclined rail. The bright cores
  // retract into their sockets when the command is acknowledged.
  const wells = [];
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.085;
    b.rim(steel, x, 0.185, -0.151, 0.033, 0.004, [0.37 + PI / 2, 0, 0], PI * 2, 32);
    b.rim(brass, x, 0.179, -0.154, 0.026, 0.003, [0.37 + PI / 2, 0, 0], PI * 2, 32);
    mesh(root, new T.CylinderGeometry(0.029, 0.032, 0.031, 32), dark, x, 0.177, -0.156, [0.37, 0, 0]);
    wells.push(mesh(root, new T.CylinderGeometry(0.018, 0.023, 0.022, 32), amber, x, 0.2, -0.148, [0.37, 0, 0]));
  }
  b.build(root);
  mesh(root, new T.BoxGeometry(0.57, 0.015, 0.31), lens, 0, 0.105, -0.04, [0.37, 0, 0]);
  const trace = mesh(root, new T.BoxGeometry(0.44, 0.008, 0.008), amber, 0, 0.13, -0.068, [0.37, 0, 0]);
  const wave = wells.map((well, i) =>
    mesh(root, new T.BoxGeometry(0.032, 0.002, 0.082), amber, well.position.x, 0.108, -0.013, [0.37, 0, 0]));
  alive.color.setHex(0x00a6d8);
  alive.emissive.setHex(0x00cbff);
  alarm.color.setHex(0xcb1400);
  alarm.emissive.setHex(0xff1600);
  root.read = (time, state, press) => {
    const pulse = 0.52 + 0.48 * sin(time * 3.7);
    const material = state === 'contradiction' ? alarm : state === 'empty' ? amber : alive;
    trace.material = material;
    trace.scale.x = 0.7 + 0.24 * pulse;
    wells.forEach((well, i) => {
      wave[i].material = well.material = material;
      wave[i].scale.z = 0.55 + 0.37 * sin(9 * time + 2 * i);
      well.position.y = 0.206 - 0.018 * press;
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

function setBridge(stage, set, state) {
  set.orbit([0.112, 0.23, 0.42], [-0.27, 0.11, -1], [-0.1, -0.8, -0.51]);
  set.desk();
  stage.light(state === 'contradiction' ? 0xff8b4e : 0xffc795, state === 'contradiction' ? 2.2 : 1.72, 1.4, -0.78, 0.58, -0.18);
  stage.rim.color.setHex(0x69c9ff);
  stage.fill.color.setHex(0x7b91b6);
  stage.fill.intensity = 0.086;
  const panel = stage.put('bay-witness-console', witnessConsole, -0.35, 0.032, -1.05, 0.84, 0.09);
  const cancel = state === 'cut';
  const time = stage.t - (cancel ? bayContact.cancel : bayContact.verify);
  const verified = time >= 0;
  const mode = cancel ? (verified ? 'cut' : 'contradiction') : state === 'contradiction' && !verified ? 'empty' : state;
  panel.read(stage.t, mode, cancel || state === 'contradiction' ? smooth(-0.1, 0, time) - smooth(0.26, 0.46, time) : 0);
  return panel;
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

function cancelOrVerify(stage, set, cancel) {
  const t = stage.t;
  const at = cancel ? bayContact.cancel : bayContact.verify;
  const drive = smooth(0, at, t);
  const release = smooth(at + 0.28, at + 1.25, t);
  const panel = setBridge(stage, set, cancel ? 'cut' : 'contradiction');
  const look = cancel ? smooth(1.87, 2.58, t) : 0;
  const alarm = cancel ? smooth(3.16, 3.61, t) : 0;
  const actor = vale(stage, set, stage.q, 0.46 + 0.28 * (drive - release),
    -0.43 + 0.55 * release + 0.91 * look - 1.36 * alarm);
  const target = panel.localToWorld(new T.Vector3(-0.037, 0.305 + 0.21 * (1 - drive) + 0.16 * release, -0.145));
  actor.position.z += 0.13 * (drive - release);
  actor.touch(target, -0.99 * (1 - release) - 0.18 * (drive - release), 1 - smooth(at + 0.74, at + 1.66, t));
  const wash = stage.put('bay-switch', () => new T.PointLight(0xff4227, 0, 1.25, 2), -0.33, 0.31, -1);
  wash.color.setHex(cancel && t >= at ? 0x5ceaff : 0xff3417);
  wash.intensity = (cancel ? 0.19 : 0.08) + 0.57 * Math.exp(-5 * Math.abs(t - at));
  const lift = smooth(at + 0.12, at + 2.14, t);
  if (cancel) {
    stage.rim.color.setHex(0x73dbff);
    stage.rim.intensity = 2.12;
    // Cut on Vale's turn. The gunner follows her gaze to the salvo beyond
    // the window, so the incoming light leads us back to the battlefield.
    const response = smooth(2.42, 2.79, t);
    const brace = smooth(3.06, 3.41, t);
    const flinch = smooth(3.08, 3.34, t) - smooth(3.47, 4.07, t);
    const gunner = set.crew('dock', 0.95 + 0.085 * flinch, -0.9 - 0.12 * flinch, -1.83 - 0.06 * flinch,
      -0.52 + 0.24 * brace, -0.1 - 0.68 * response + 1.06 * brace,
      0.46 - 0.53 * response + 0.58 * flinch, 0.66 - 0.29 * response, 0.15 + 0.32 * flinch, 0.96, 0.08 * flinch);
    // The fire crosses the window from port. Protect the optics on the first
    // flash, then lower the guard just far enough to see the next salvo.
    const guard = smooth(3.06, 3.36, t) - 0.81 * smooth(3.58, 4.26, t);
    gunner.touch(new T.Vector3(0.56 + 0.36 * guard, 0.11 + 0.47 * guard, -1.38 - 0.08 * guard),
      -0.66 * guard, guard);
    if (t >= 2.25) {
      const flash = stage.put('bay-return-fire', () => new T.PointLight(0xff762c, 0, 4, 2), -0.61, 0.92, -1.09);
      const first = smooth(2.97, 3.05, t) * (1 - smooth(3.05, 3.52, t));
      const second = smooth(3.5, 3.57, t) * (1 - smooth(3.57, 4, t));
      const salvo = first + 0.61 * second;
      flash.position.set(0.27 + 0.36 * second, 0.86, -1.09);
      flash.intensity = 7.6 * salvo;
      stage.rim.color.lerp(new T.Color(0xff6c32), salvo);
      stage.rim.intensity += 4.4 * salvo;
      const kick = 0.027 * (first * sin(29 * (t - 3.05)) + second * sin(23 * (t - 3.57)));
      stage.travel([-0.37, 0.64, 0.1, 0.47, 0.61 - kick, -1.74, 0.022 + kick, 27],
        [0.41, 0.57, -0.35, 0.51, 0.61 - kick, -1.74, -0.027 + kick, 29], smooth(2.06, 4.57, t));
      stage.focus(2.19 - 0.86 * smooth(2.92, 3.5, t), 3.1);
      return;
    }
    stage.travel([-0.82, 0.52, -0.57, -0.32, 0.262, -1.19, 0.057, 34],
      [-0.23, 0.654, -0.87, 0.04, 0.737, -1.64, -0.013, 27], lift * 0.82 + 0.18 * stage.q);
  } else {
    stage.travel([0.71, 0.87, -0.19, -0.19, 0.436, -1.33, -0.036, 39],
      [0.54, 0.76, -0.81, 0.044, 0.709, -1.61, 0.016, 28], lift * 0.72 + 0.28 * stage.q);
  }
  stage.focus(cancel ? 0.89 - 0.16 * lift : 1.53 - 0.69 * lift, 3.3);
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
      setBridge(stage, set, 'empty');
      vale(stage, set, q, 0.26, -0.28);
      travel([0.98, 0.66, -0.73, 0.12, 0.667, -1.59, 0.023, 27], [0.14, 0.561, -0.82, 0.047, 0.698, -1.67, -0.019, 30]);
      stage.focus(1.15, 2.9);
      break;
    case 'b-pods':
      setBridge(stage, set, 'people');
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
    case 'b-decide':
      cancelOrVerify(stage, set, shot === 'b-decide');
      break;
    default:
      if (!exterior(stage, set, shot)) throw new Error('Unknown Bay Six shot ' + shot);
  }
}
