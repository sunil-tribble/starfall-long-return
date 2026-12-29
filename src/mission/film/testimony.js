import {
  parts,
  hands,
  tau,
  smooth,
  ink,
  iron,
  steel,
  silver,
  brass,
  cyan,
  gold,
} from './workshop.js';
import { debrisField } from './fleet-foundry.js';
import { moon, spindrift } from './orrery.js';
import { modelSlot } from '../../armada/catalog.js';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;
const voidBlue = [0.055, 0.13, 0.22];
const ash = [0.12, 0.075, 0.065];

// The testimony has a physical witness: a hardened archive core inside a
// real court, not a generic bridge, office, paper file, or tape recorder.
function tribunal(stage) {
  const root = new T.Group();
  const shell = parts(stage);
  shell.block(ink, 0, -0.5, 0, 7.8, 0.18, 5.6, 0.06);
  shell.block(iron, 0, -0.39, -2.48, 7.8, 0.48, 0.18, 0.05);
  for (const side of hands) {
    shell.block(iron, side * 3.42, 0.66, -0.37, 0.3, 2.64, 4.35, 0.05, [0, side * 0.17, 0]);
    shell.block(steel, side * 3.24, 0.61, -0.4, 0.057, 2.41, 3.94, 0.014, [0, side * 0.17, 0]);
    shell.block(brass, side * 3.11, 0.73, -0.24, 0.013, 2.06, 3.71, 0.004, [0, side * 0.17, 0]);
    for (let i = 0; i < 8; i++) {
      const z = -1.88 + i * 0.47;
      shell.block(i % 3 ? iron : steel, side * 2.91, 0.17, z, 0.36, 0.28, 0.36, 0.036, [0, side * -0.23, 0]);
      shell.block(i % 4 === 0 ? gold : ink, side * 2.71, 0.28, z, 0.018, 0.06, 0.15, 0.004, [0, side * -0.23, 0]);
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16;
    shell.block(i % 4 ? iron : steel, 1.53 * cos(a), -0.345, 1.53 * sin(a), 0.45, 0.075, 0.22, 0.025, [0, -a, 0]);
    shell.block(i % 4 === 0 ? brass : ink, 1.22 * cos(a), -0.298, 1.22 * sin(a), 0.21, 0.027, 0.11, 0.009, [0, -a, 0]);
  }
  shell.tube(iron, 0, -0.31, 0, 0.82, 0.18, 0.82, undefined, 48);
  shell.tube(steel, 0, -0.203, 0, 0.67, 0.06, 0.67, undefined, 48);
  shell.tube(ink, 0, -0.15, 0, 0.48, 0.12, 0.48, undefined, 48);
  for (const side of hands) {
    shell.hose(brass, [[side * 0.46, -0.25, 0.1], [side * 1.25, -0.17, 0.44], [side * 2.44, -0.22, 0.31]], 0.017, 32);
    shell.hose(steel, [[side * 0.53, -0.18, -0.18], [side * 1.37, -0.07, -0.51], [side * 2.38, -0.16, -0.32]], 0.012, 32);
  }
  shell.build(root);
  const core = new T.Group();
  root.add(core);
  const witness = parts(stage);
  witness.tube(iron, 0, 0.02, 0, 0.31, 0.29, 0.25, undefined, 40);
  witness.tube(ink, 0, 0.18, 0, 0.244, 0.08, 0.244, undefined, 40);
  witness.tube(silver, 0, 0.235, 0, 0.167, 0.048, 0.167, undefined, 40);
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9;
    witness.block(i % 3 ? steel : brass, 0.269 * cos(a), 0.13, 0.269 * sin(a), 0.046, 0.128, 0.076, 0.013, [0, -a, 0]);
    witness.rod(cyan, [0.144 * cos(a), 0.19, 0.144 * sin(a)], [0.34 * cos(a), 0.285, 0.34 * sin(a)], 0.005, 0.002, 8);
  }
  witness.rim(cyan, 0, 0.182, 0, 0.282, 0.009, [PI / 2, 0, 0], tau, 64);
  witness.rim(brass, 0, 0.294, 0, 0.214, 0.006, [PI / 2, 0, 0], tau, 64);
  witness.build(core);
  const light = stage.lamp(core, 0, 0.31, 0, false, 0.72);
  light.material.color.setHex(0x64d9ff);
  const warning = stage.lamp(root, 0, 1.65, -2.29, true, 0.64);
  warning.material.color.setHex(0xff5d35);
  root.broadcast = (t, open = 0) => {
    core.rotation.y = t * (0.23 + 0.19 * open);
    core.position.y = 0.017 * sin(t * 1.4);
    light.material.opacity = 0.18 + 0.5 * open + 0.13 * sin(t * 3.7) ** 2;
    warning.material.opacity = 0.04 + 0.7 * open * (0.4 + 0.6 * sin(t * 5.2) ** 2);
  };
  return root;
}

// A recovered order lives in a combat-qualified data reliquary.  The visible
// silhouette is a broken, armoured shard around an optical spine, never a
// consumer recorder, suitcase, tablet, or tape deck.
function flightCore(stage) {
  const root = new T.Group();
  root.name = 'Ninth Fleet • recovered order reliquary';
  const shard = new T.Group();
  root.add(shard);
  const body = parts(stage);
  // A six-sided, off-centre spine gives the core a deliberate hard-surface
  // profile. Its narrow ends expose the lock cradle instead of a blank face.
  body.loft(ink, [
    [-0.42, 0.105, 0.12, 0.028], [-0.27, 0.255, 0.18, -0.028],
    [0.04, 0.335, 0.16, -0.078], [0.27, 0.245, 0.2, -0.025], [0.42, 0.095, 0.115, 0.028],
  ], 6);
  body.loft(iron, [
    [-0.31, 0.063, 0.08, 0.028], [-0.18, 0.19, 0.115, -0.032],
    [0.12, 0.205, 0.13, -0.075], [0.31, 0.065, 0.08, 0.027],
  ], 6);
  for (const side of hands) {
    body.block(iron, side * 0.3, 0.035, 0.012, 0.135, 0.57, 0.34, 0.018, [0.04, side * 0.29, -side * 0.14]);
    body.block(steel, side * 0.36, 0.045, -0.02, 0.044, 0.45, 0.27, 0.009, [0.04, side * 0.3, -side * 0.14]);
    body.block(ink, side * 0.255, -0.01, -0.295, 0.145, 0.36, 0.052, 0.013, [0.03, 0, side * 0.12]);
    body.rod(brass, [side * 0.205, -0.25, -0.275], [side * 0.42, 0.19, -0.19], 0.009, 0.003, 9);
    body.rod(steel, [side * 0.27, 0.28, 0.16], [side * 0.46, -0.11, 0.225], 0.013, 0.005, 10);
    body.hose(iron, [[side * 0.3, -0.18, 0.21], [side * 0.46, 0.04, 0.115], [side * 0.28, 0.25, 0.16]], 0.008, 24);
  }
  body.block(iron, 0, 0.02, -0.315, 0.255, 0.5, 0.055, 0.021, [0.02, 0, -0.1]);
  body.block(steel, 0.018, 0.04, -0.352, 0.12, 0.31, 0.014, 0.005, [0.02, 0, -0.1]);
  for (let i = 0; i < 5; i++) {
    const y = -0.145 + i * 0.078;
    body.block(i === 2 ? cyan : gold, 0.018, y, -0.365, 0.084 - Math.abs(i - 2) * 0.011, 0.009, 0.012, 0.002, [0.02, 0, -0.1]);
  }
  body.build(shard);
  const cradle = new T.Group();
  root.add(cradle);
  const cage = parts(stage);
  // The braced, open silhouette lets the viewer see machinery through it;
  // no circular consumer housing survives the close dialogue coverage.
  for (const side of hands) {
    cage.rod(iron, [side * 0.48, -0.35, -0.19], [side * 0.48, 0.34, 0.17], 0.022, 0.01, 10);
    cage.rod(steel, [side * 0.42, -0.29, 0.24], [side * 0.52, 0.23, -0.23], 0.011, 0.004, 9);
    cage.block(brass, side * 0.48, -0.34, -0.19, 0.105, 0.058, 0.1, 0.013, [0.1, side * 0.13, 0]);
    cage.block(iron, side * 0.48, 0.34, 0.17, 0.12, 0.06, 0.108, 0.015, [-0.1, side * 0.13, 0]);
  }
  cage.rod(steel, [-0.43, -0.31, -0.26], [0.43, -0.31, -0.26], 0.014, 0.006, 10);
  cage.rod(iron, [-0.43, 0.31, 0.23], [0.43, 0.31, 0.23], 0.017, 0.007, 10);
  cage.build(cradle);
  const eye = stage.lamp(root, 0.018, 0.035, -0.378, false, 0.51);
  eye.material.color.setHex(0x71eaff);
  root.play = (t, signal = 0.3, index = 0) => {
    shard.rotation.set(0.05 * sin(t * 0.49 + index), t * (0.2 + index * 0.012), 0.045 * cos(t * 0.63 + index));
    cradle.rotation.z = 0.035 * sin(t * 0.67 + index);
    eye.material.opacity = 0.1 + signal * (0.34 + 0.57 * sin(t * 3.1 + index) ** 2);
  };
  return root;
}

// The reset source is not a human orbital station. It is a broken crown of
// black, mineral-like locks around a fault-lit aperture: an alien machine
// whose individual pieces never quite line up after a loop.
function voidGate(stage) {
  const root = new T.Group();
  root.name = 'Oruun reset gate';
  const crown = new T.Group();
  root.add(crown);
  const b = parts(stage);
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13;
    const r = 1.15 + 0.08 * sin(i * 2.71);
    const side = i % 2 ? 1 : -1;
    b.block(i % 3 ? ink : iron, cos(a) * r, sin(a) * r, 0.02 * side, 0.19, 0.56 + 0.12 * sin(i * 1.41), 0.19, 0.022, [0.07 * side, 0.09 * sin(i), a + PI / 2 + 0.08 * sin(i * 1.9)]);
    b.block(iron, cos(a) * (r - 0.08), sin(a) * (r - 0.08), -0.11 * side, 0.064, 0.38, 0.25, 0.009, [0.08 * side, 0.11 * sin(i), a + PI / 2]);
    if (i % 2 === 0)
      b.rod(i % 4 === 0 ? cyan : gold, [cos(a) * (r - 0.18), sin(a) * (r - 0.18), 0.13], [cos(a) * (r + 0.18), sin(a) * (r + 0.18), -0.1], 0.008, 0.003, 8);
  }
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7 + 0.21;
    b.rod(iron, [cos(a) * 0.49, sin(a) * 0.49, 0.05], [cos(a) * 0.9, sin(a) * 0.9, -0.08], 0.025, 0.009, 10);
    b.rod(i % 3 ? steel : cyan, [cos(a) * 0.58, sin(a) * 0.58, -0.14], [cos(a) * 0.78, sin(a) * 0.78, -0.16], 0.006, 0.002, 8);
  }
  b.dome(ink, 0, 0, 0.05, 0.55, 0.55, 0.12);
  b.dome(iron, 0, 0, -0.075, 0.43, 0.43, 0.045);
  b.build(crown);
  const fissure = parts(stage);
  for (let i = 0; i < 5; i++) {
    const a = -0.77 + i * 0.39;
    fissure.rod(i === 2 ? cyan : gold, [0.05 * sin(i), -0.34 + i * 0.13, -0.145], [0.12 * cos(a), 0.07 + i * 0.075, -0.165], 0.008, 0.002, 8);
  }
  fissure.build(root);
  const eye = stage.lamp(root, 0, 0, -0.17, false, 0.86);
  eye.material.color.setHex(0x7ee8ff);
  root.roll = (t, q = 0) => {
    crown.rotation.z = t * 0.037 + q * 0.14;
    crown.rotation.x = 0.07 * sin(t * 0.2);
    eye.material.opacity = 0.08 + 0.38 * (0.35 + 0.65 * sin(t * 1.3 + q * 3) ** 2);
  };
  return root;
}

function commandDeck(stage, dead = false) {
  const root = new T.Group();
  const b = parts(stage);
  b.block(ink, 0, -0.54, 0, 7.2, 0.22, 5.2, 0.08);
  b.block(iron, 0, 0.46, -2.33, 7.2, 2.2, 0.16, 0.05);
  for (const side of hands) {
    b.block(iron, side * 2.97, 0.31, -0.17, 0.24, 1.74, 4.49, 0.04, [0, side * 0.12, 0]);
    b.block(steel, side * 2.78, 0.29, -0.22, 0.036, 1.43, 4.08, 0.009, [0, side * 0.12, 0]);
    for (let i = 0; i < 9; i++) {
      const z = -1.92 + i * 0.49;
      b.block(i % 4 ? iron : steel, side * 2.58, 0.08, z, 0.37, 0.29, 0.34, 0.036, [0, side * 0.18, 0]);
      b.block(i % 3 === 0 ? gold : ink, side * 2.39, 0.2, z, 0.013, 0.038, 0.144, 0.002, [0, side * 0.18, 0]);
    }
    b.hose(dead ? iron : brass, [[side * 2.48, -0.28, -1.98], [side * 2.08, 0.13, -0.72], [side * 2.43, -0.13, 0.54], [side * 2.35, 0.18, 1.96]], 0.034, 48);
    b.hose(steel, [[side * 1.95, -0.32, -2.03], [side * 1.69, 0.11, -0.64], [side * 1.91, -0.19, 0.89], [side * 1.77, 0.12, 2.08]], 0.019, 44);
  }
  for (let i = 0; i < 14; i++) {
    const x = -2.37 + i * 0.365;
    b.block(i % 5 ? iron : steel, x, -0.37, 0.18, 0.24, 0.21, 3.44, 0.025);
    b.block(i % 6 === 0 ? gold : ink, x, -0.246, -1.41, 0.121, 0.012, 0.049, 0.003);
  }
  b.tube(iron, 0, -0.19, 0.24, 0.98, 0.13, 0.98, undefined, 64);
  b.tube(steel, 0, -0.113, 0.24, 0.76, 0.054, 0.76, undefined, 64);
  b.tube(ink, 0, -0.06, 0.24, 0.52, 0.11, 0.52, undefined, 64);
  b.build(root);
  const fixtures = [];
  for (let i = 0; i < 7; i++) {
    const lamp = stage.lamp(root, -1.5 + i * 0.5, 0.82, -2.12, i % 2 === 0, 0.38);
    lamp.material.color.setHex(dead ? 0x6c1c1c : i % 2 ? 0x57bcdf : 0xee792e);
    fixtures.push(lamp);
  }
  root.live = (t, danger = 0) => fixtures.forEach((lamp, i) => {
    lamp.material.opacity = dead ? 0.025 + 0.12 * (i === 2) : 0.14 + 0.27 * danger + 0.11 * sin(t * 2.7 + i) ** 2;
  });
  return root;
}

// Ninth capital ships in this chapter are authored here, not borrowed from
// the early ferry hull.  A pressure-spine runs through layered armour, gun
// bays and hot engine trunks so the silhouette reads as a brutal war machine
// at distance and remains dense when a censor closes on the camera.
function reliquary(stage, wreck = false) {
  const root = new T.Group();
  const frame = new T.Group();
  root.add(frame);
  // The pointed prow faces the audience on the recurring standoff angles;
  // engine trunks stay behind the armour rather than reading as round pods.
  frame.rotation.x = -PI / 2;
  const b = parts(stage);
  b.loft(ink, [
    [-1.86, 0.055, 0.07], [-1.54, 0.31, 0.19], [-1.06, 0.61, 0.34],
    [-0.18, 0.73, 0.43], [0.73, 0.67, 0.45], [1.37, 0.44, 0.29], [1.76, 0.14, 0.12],
  ], 52);
  b.loft(iron, [
    [-1.48, 0.28, 0.15, 0, 0], [-0.83, 0.55, 0.27, 0.01, 0],
    [0.13, 0.64, 0.34, -0.015, 0], [0.92, 0.52, 0.31, 0.02, 0], [1.43, 0.26, 0.18, 0.01, 0],
  ], 52);
  for (const side of hands) {
    for (let i = 0; i < 14; i++) {
      const y = -1.24 + i * 0.183;
      const width = 0.68 - 0.16 * Math.abs(y - 0.15);
      const z = -0.035 + 0.04 * sin(i * 1.7);
      b.block(i % 4 ? steel : iron, side * (width + 0.07), y, z, 0.075, 0.13 + 0.012 * (i % 3), 0.255, 0.028, [0.08, 0, side * (0.12 + 0.08 * sin(i))]);
      b.block(i % 5 === 0 ? gold : ink, side * (width + 0.112), y + 0.008, z - 0.13, 0.009, 0.028, 0.062, 0.002, [0, 0, side * 0.13]);
      b.rod(iron, [side * (width - 0.03), y - 0.09, -0.23], [side * (width + 0.12), y + 0.08, -0.19], 0.012, 0.006, 8);
    }
    // Swept wing armour leaves a deep, serviceable machinery canyon below it.
    b.block(iron, side * 0.89, 0.21, 0.05, 0.56, 0.09, 0.62, 0.035, [0.12, 0, side * 0.22]);
    b.block(steel, side * 0.98, 0.28, 0.08, 0.39, 0.039, 0.5, 0.018, [0.12, 0, side * 0.22]);
    b.block(ink, side * 0.91, -0.12, -0.24, 0.28, 0.18, 0.45, 0.028, [0, 0, side * 0.18]);
    b.hose(brass, [[side * 0.43, -0.43, -0.18], [side * 0.79, -0.26, -0.36], [side * 1.1, 0.02, -0.24], [side * 0.92, 0.37, -0.12]], 0.013, 32);
  }
  // Bridge prow, sensor shutters, missile doors, and a recessed keel gun.
  b.dome(steel, 0, -0.58, -0.31, 0.33, 0.21, 0.42);
  b.dome(ink, 0, -0.79, -0.38, 0.24, 0.12, 0.29);
  b.block(steel, 0, -0.91, -0.12, 0.37, 0.09, 0.22, 0.037, [0.14, 0, 0]);
  b.block(gold, 0, -1.035, -0.138, 0.22, 0.011, 0.035, 0.003, [0.14, 0, 0]);
  for (let i = 0; i < 8; i++) {
    const y = -0.24 + i * 0.15;
    b.block(i % 3 ? iron : steel, 0, y, -0.47, 0.39, 0.035, 0.07, 0.008);
    b.block(i % 4 === 0 ? cyan : ink, 0, y + 0.026, -0.518, 0.29, 0.008, 0.013, 0.002);
  }
  for (const side of hands) {
    b.tube(iron, side * 0.44, 0.59, 0.11, 0.11, 0.31, 0.105, undefined, 24);
    b.tube(steel, side * 0.44, 0.77, 0.11, 0.13, 0.084, 0.118, undefined, 32);
    b.rim(gold, side * 0.44, 0.818, 0.11, 0.115, 0.005);
    b.block(iron, side * 0.56, 0.24, -0.36, 0.16, 0.22, 0.18, 0.024, [0, 0, side * 0.28]);
    b.rod(steel, [side * 0.54, 0.11, -0.21], [side * 0.76, 0.33, -0.1], 0.018, 0.009, 10);
  }
  // The engines are nested heat trunks at the stern, never cartoon discs.
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.165;
    b.tube(ink, x, 1.58, 0.08 + 0.03 * Math.abs(i), 0.102, 0.34, 0.088, undefined, 32);
    b.tube(steel, x, 1.77, 0.08 + 0.03 * Math.abs(i), 0.127, 0.082, 0.116, undefined, 32);
    b.rim(i % 2 ? brass : gold, x, 1.824, 0.08 + 0.03 * Math.abs(i), 0.104, 0.007);
  }
  if (wreck) {
    for (const side of hands) {
      b.rod(brass, [side * 0.56, 0.15, 0.23], [side * 1.22, -0.22, 0.51], 0.026, 0.008, 7);
      b.hose(iron, [[side * 0.43, -0.18, 0.24], [side * 0.98, 0.01, 0.53], [side * 1.42, -0.28, 0.31]], 0.028, 24);
    }
  }
  b.build(frame);
  const lamps = [];
  for (let i = -2; i <= 2; i++) {
    const lamp = stage.lamp(frame, i * 0.165, 1.84, 0.08 + 0.03 * Math.abs(i), false, 0.22);
    lamp.material.color.setHex(wreck ? 0xad3928 : 0x65dfff);
    lamps.push(lamp);
  }
  for (const side of hands) {
    const lamp = stage.lamp(frame, side * 0.74, -0.66, -0.31, false, 0.16);
    lamp.material.color.setHex(wreck ? 0x7b3028 : 0xff863e);
    lamps.push(lamp);
  }
  root.animate = (t) => lamps.forEach((lamp, i) => {
    lamp.material.opacity = wreck ? 0.025 + 0.09 * (i === 1) : 0.17 + 0.13 * sin(t * 2.1 + i) ** 2;
  });
  return root;
}

// Prefer the actual current battlecruiser surface over a parallel cinematic
// proxy. It means a close-up and live play share the same armour language;
// the authored Reliquary is only a safe fallback for sparse test rosters.
function combatCapital(stage, wreck = false) {
  const rig = stage.field.roster[modelSlot(13, 0)];
  if (!rig?.select) return reliquary(stage, wreck);
  const outer = new T.Group();
  const root = new T.Group();
  outer.add(root);
  root.scale.setScalar(1 / rig.unit.span);
  root.position.y = -rig.high * root.scale.y * 0.48;
  const state = new T.InstancedBufferAttribute(new Float32Array([0.5, 0, 0, wreck ? 0.15 : 0.68]), 4);
  rig.select(Infinity).forEach((geo, i) => {
    const view = new T.BufferGeometry();
    view.setIndex(geo.index);
    view.attributes = { ...geo.attributes, surfaceState: state };
    const shell = new T.InstancedMesh(view, rig.parts[i].mat, 1);
    shell.castShadow = shell.receiveShadow = true;
    root.add(shell);
  });
  const clock = rig.parts[0]?.mat?.userData?.clock;
  outer.animate = (t) => {
    if (clock) clock.value = t * 20;
    outer.rotation.z += wreck ? 0.0007 * sin(t * 0.41) : 0;
  };
  return outer;
}

function capital(stage, name, x, y, z, size, yaw, pitch = 0, roll = 0, wreck = false) {
  const ship = stage.put(name, () => combatCapital(stage, wreck), x, y, z, size, yaw, pitch, roll);
  ship.animate(stage.t);
  return ship;
}

function orbit(stage, set, tint = voidBlue, sun = [-0.2, 0.14, -1]) {
  set.orbit(tint, sun, [-0.18, -0.78, -0.6], { ice: 0.48 });
  stage.light(0x9dd5ff, 2.1, 1.36, sun[0], Math.max(0.16, sun[1]), 0.62);
  stage.rim.color.setHex(0x5ec5e9);
  stage.fill.color.setHex(0x476384);
  stage.fill.intensity = 0.105;
}

function court(stage, set, live = 0) {
  orbit(stage, set, [0.05, 0.11, 0.17], [-0.3, 0.28, -1]);
  stage.light(0xff9754, 2.17, 1.31, -0.43, 0.65, 0.54);
  stage.rim.color.setHex(0x72d6ff);
  stage.fill.color.setHex(0x6684a2);
  stage.fill.intensity = 0.13;
  stage.put('t-court', tribunal, 0, -0.15, -1.46, 1, 0).broadcast(stage.t, live);
}

function deck(stage, set, dead = false, danger = 0) {
  orbit(stage, set, dead ? ash : [0.045, 0.1, 0.16], dead ? [0.25, 0.04, -1] : [-0.31, 0.16, -1]);
  stage.light(dead ? 0xa64c37 : 0xffa057, dead ? 0.63 : 2.47, dead ? 0.82 : 1.27, -0.48, 0.46, 0.41);
  stage.rim.color.setHex(dead ? 0x5d637b : 0x68d8ff);
  stage.fill.color.setHex(dead ? 0x3b2e35 : 0x54708e);
  stage.fill.intensity = dead ? 0.05 : 0.125;
  stage.put(dead ? 't-dead-deck' : 't-deck', () => commandDeck(stage, dead), 0, -0.15, -1.62, 1, 0).live(stage.t, danger);
}

function gate(stage, x, y, z, size, yaw, roll = 0) {
  const crown = stage.put('t-gate', () => voidGate(stage), x, y, z, size, yaw, 0, roll);
  crown.roll?.(stage.t, stage.q);
  return crown;
}

function custody(s) {
  return s?.history?.[12] ?? s?.choice;
}

// The t-series replaces the old four-card cuts. Each cut proves the current
// line with a body, a hull, a core, or a gun, then hands play back to the RTS.
export function direct(stage, set, shot, s) {
  const { t, q, put, travel } = stage;
  const { crew, reconstruction } = set;
  switch (shot) {
    case 't12-gallery':
      court(stage, set, 0.18);
      put('t12-evidence', flightCore, 0, -0.075, -0.61, 1.12, 0.17).play(t, 0.34);
      travel([-3.08, 1.66, 4.42, 0, 0.13, -1.47, -0.02, 37], [-1.5, 0.82, 2.22, 0, 0.06, -1.37, 0.01, 34]);
      break;
    case 't12-witness': {
      court(stage, set, 0.26);
      // Voss glances at the evidence before opening her hand toward it.
      // Keep both faces in shot for the beat where Vale looks away.
      const point = smooth(1.61, 2.39, t) - smooth(3.18, 4.11, t);
      const lower = smooth(2.35, 2.81, t);
      const glance = smooth(1.62, 1.99, t) - smooth(2.32, 2.81, t);
      const recoil = smooth(2.13, 2.45, t) - smooth(2.57, 3.19, t);
      const drop = smooth(2.64, 3.35, t) - smooth(3.94, 4.49, t);
      const voss = crew('voss', -0.66, -0.9, -1.46, 0.26, 0.44 - 0.26*q - 0.51*glance,
        0.15 + 0.61*glance, 0.26 + 0.2*q, 0.02 + 0.09*point);
      voss.present(new T.Vector3(-0.31 + 0.09*lower, 0.52 - 0.076*lower, -1.12), lower, point);
      crew('vale', 0.65, -0.9, -1.64, -0.46, -0.28 + 0.2*q + 0.26*drop,
        0.08 - 0.28*recoil + 0.34*drop, 0.12, -0.03 - 0.18*recoil + 0.07*drop);
      voss.pulse(0.14 + 0.27 * Math.min(1, q * 1.55));
      reconstruction(false, 0.04, 0.2, -1.01, 0.72, -0.16, 0.03);
      travel([-0.54, 0.93, 1.32, -0.18, 0.49, -1.42, -0.021, 31],
        [0.03, 0.82, 0.83, 0.09, 0.52, -1.46, 0.006, 30]);
      stage.focus(undefined, 2.1);
      break;
    }
    case 't12-carthis': {
      court(stage, set, 0.39);
      const admit = smooth(0.12, 0.34, t) - smooth(0.35, 0.68, t);
      const vale = crew('vale', 0.04, -0.9, -1.42, -0.12, 0.18 - 0.45*q,
        0.11 + 0.32*admit, 0.15, 0.03 + 0.07*admit);
      vale.pulse(0.22);
      reconstruction(false, -0.38, 0.2, -0.84, 0.76, -0.16, 0.03);
      put('t12-core', flightCore, -0.73, -0.08, -0.78, 0.42, 0.1).play(t, 0.52);
      travel([0.46, 0.81, 0.45, -0.11, 0.61, -1.36, 0.017, 29],
        [-0.05, 0.7, -0.14, -0.03, 0.7, -1.38, -0.006, 27]);
      stage.focus(undefined, 3.4);
      break;
    }
    case 't12-choice': {
      court(stage, set, 0.57 + 0.24 * q);
      const vale = crew('vale', 0.12, -0.9, -1.42, -0.08, -0.32 + 0.43 * q, 0.18, 0.12 + 0.42 * q, 0.04);
      vale.pulse?.(0.36 + 0.15 * q);
      const core = put('t12-core', flightCore, -0.1, -0.075, -0.76, 1.02, -0.19);
      core.play(t, 0.62 + 0.27 * q);
      travel([1.27, 0.44, 0.91, 0.07, 0.15, -1.18, -0.04, 32], [0.77, 0.33, 0.57, 0.02, 0.11, -0.82, 0.018, 34]);
      stage.focus(1.16, 2.2);
      break;
    }
    case 't12-broadcast':
      court(stage, set, 1);
      put('t12-relay', flightCore, 0, -0.06, -0.67, 1.3, t * 0.07).play(t, 1);
      crew('sen', 0.99, -0.9, -1.61, -0.73, -0.3 + 0.34 * q, 0.12, 0.36, 0.03).pulse?.(0.15);
      travel([-1.86, 1.22, 2.81, 0, 0.12, -1.39, -0.05, 37], [-0.35, 0.73, 1.3, 0, 0.12, -1.21, 0.02, 33]);
      break;
    case 't12-censor': {
      orbit(stage, set, [0.09, 0.065, 0.07], [0.48, 0.11, -1]);
      stage.light(0xff874e, 2.8, 1.53, 0.48, 0.31, 0.53);
      const courtShip = capital(stage, 't12-court-ship', -0.21, -0.12, -2.25, 2.1, 0.28, 0.03, -0.05);
      capital(stage, 't12-censor-left', -2.5 + 0.39 * q, 0.67, -5.54 + 1.61 * q, 2.12, 0.6, 0.06, 0.17);
      capital(stage, 't12-censor-right', 2.31 - 0.34 * q, -0.43, -5.1 + 1.36 * q, 1.86, -0.71, -0.12, -0.21);
      put('t12-spindrift', spindrift, 0.1, -0.04, -1.57, 1.54, 0.1);
      courtShip.rotation.z += 0.011 * sin(t * 0.9);
      travel([0.16, 1.64, 5.87, 0, 0.05, -2.6, -0.025, 39], [-0.5, 0.52, 3.49, -0.11, -0.02, -2.21, 0.02, 39]);
      break;
    }
    case 't12-hold': {
      deck(stage, set, false, 0.78);
      const sen = crew('sen', -0.58, -0.9, -1.46, 0.24, -0.37 + 0.55 * q, 0.15, 0.4, 0.02);
      crew('vale', 0.42, -0.9, -1.51, -0.49, 0.22 - 0.26 * q, 0.11, 0.28 + 0.17 * q, 0.02).pulse?.(0.32);
      sen.pulse?.(0.3);
      put('t12-order-core', flightCore, 0.04, -0.1, -0.87, 0.7, 0.19).play(t, 0.72);
      travel([-1.72, 0.78, 1.78, -0.17, 0.31, -1.49, -0.04, 31], [-0.76, 0.59, 1.08, -0.1, 0.24, -1.42, 0.011, 31]);
      stage.focus(2.31, 3.3);
      break;
    }
    case 't12-hand-off':
      orbit(stage, set, [0.065, 0.1, 0.15], [-0.29, 0.12, -1]);
      capital(stage, 't12-court-ship', 0.05, -0.06, -2.75, 2.42, 0.29, 0.03, -0.05);
      capital(stage, 't12-censor-left', -2.1, 0.53, -4.21, 1.59, 0.73, 0.07, 0.13);
      capital(stage, 't12-censor-right', 2.13, -0.39, -4.0, 1.49, -0.73, -0.13, -0.18);
      gate(stage, 0.05, 0.08, -8.14, 3.17, 0.1, 0.04);
      travel([0.19, 1.32, 5.32, 0.03, 0.01, -3.19, 0.02, 38], [0.46, 0.57, 3.66, 0.05, -0.03, -3.04, -0.012, 38]);
      break;

    // E12 shows who now carries Vale's admission before revealing the copy.
    // The choice is visible as fleet transmission hardware or kin custody.
    case 't12-verdict': {
      court(stage, set, 0.58);
      const core = put('t12-rank-core', flightCore, 0.09, -0.065 - 0.29 * Math.min(1, q * 1.4), -0.75, 0.76, 0.3);
      core.play(t, 0.13);
      crew('vale', -0.53, -0.9, -1.42, 0.37, 0.17 - 0.48 * q, 0.1, 0.07, 0.03).pulse?.(0.08);
      travel([0.57, 0.29, 1.05, 0.07, -0.08, -0.76, 0.04, 30], [0.11, 0.19, 0.66, 0.06, -0.17, -0.77, -0.018, 31]);
      stage.focus(1.05, 1.88);
      break;
    }
    case 't12-crew': {
      const kin = custody(s) === 'kin';
      if (kin) {
        court(stage, set, 0.22);
        put('t12-kin-seal-a', flightCore, -0.48, -0.075, -0.72, 0.42, -0.28).play(t, 0.2, 1);
        put('t12-kin-seal-b', flightCore, 0.48, -0.075, -0.72, 0.42, 0.28).play(t, 0.2, 2);
        crew('vale', 0.56, -0.9, -1.48, -0.38, -0.17, 0.07, 0.08, -0.04).pulse?.(0.08);
        crew('sen', -0.54, -0.9, -1.43, 0.21, 0.47 - 0.36 * q, 0.2, 0.3 + 0.18 * q, 0.03).pulse?.(0.24);
        travel([-1.47, 0.76, 1.68, -0.17, 0.29, -1.4, -0.05, 30], [-0.71, 0.56, 0.96, -0.18, 0.24, -1.41, 0.009, 30]);
      } else {
        deck(stage, set, false, 0.28);
        crew('vale', 0.39, -0.9, -1.48, -0.41, -0.19, 0.07, 0.08, -0.04).pulse?.(0.08);
        crew('sen', -0.57, -0.9, -1.43, 0.2, 0.47 - 0.36 * q, 0.2, 0.3 + 0.18 * q, 0.03).pulse?.(0.24);
        put('t12-fleet-core', flightCore, -0.06, -0.1, -0.82, 0.61, -0.1).play(t, 0.67);
        travel([-1.47, 0.76, 1.68, -0.27, 0.29, -1.4, -0.05, 30], [-0.71, 0.56, 0.96, -0.29, 0.24, -1.41, 0.009, 30]);
      }
      break;
    }
    case 't12-far-call':
      orbit(stage, set, [0.06, 0.16, 0.27], [-0.42, 0.22, -1]);
      put('t12-moon', moon, 4.5, 1.2, -23, 8.1).signal(0.36);
      capital(stage, 't12-meridian-live', -1.15, -0.23, -2.23, 1.93, 0.53, 0.04, 0.1);
      capital(stage, 't12-meridian-far', 2.42 - 0.62 * q, 0.74, -8.4 + 2.6 * q, 2.34, -0.57, 0.06, -0.17);
      put(custody(s) === 'kin' ? 't12-kin-call' : 't12-open-call', flightCore, 0.61, 0.26, -3.18, 0.44, 0.17).play(t, custody(s) === 'kin' ? 0.22 : 0.73);
      travel([0.37, 1.31, 5.91, 0.13, 0.21, -3.92, -0.03, 37], [0.04, 0.61, 3.49, 0.17, 0.17, -3.89, 0.012, 39]);
      break;
    case 't12-here':
      deck(stage, set, false, 0.44);
      crew('voss', -0.13, -0.9, -1.37, 0.14, 0.18 + 0.27 * q, 0.11, 0.24, 0.01).pulse?.(0.22);
      put('t12-call-core', flightCore, 0.61, -0.04, -0.71, 0.58, 0.43).play(t, 0.57);
      travel([0.74, 0.66, 1.03, -0.08, 0.46, -1.33, 0.02, 29], [0.44, 0.51, 0.74, -0.06, 0.5, -1.35, -0.01, 30]);
      stage.focus(1.45, 2.2);
      break;
    case 't12-twin':
      orbit(stage, set, [0.045, 0.13, 0.24], [-0.34, 0.21, -1]);
      put('t12-moon', moon, 5.1, 1.64, -27, 9.4).signal(0.14);
      capital(stage, 't12-meridian-live', -1.01, -0.21, -2.96, 1.76, 0.61, 0.04, 0.11);
      capital(stage, 't12-meridian-far', 1.24, 0.55, -4.72, 1.76, -0.61, -0.04, -0.11);
      put('t12-identity-left', flightCore, -0.99, -0.25, -2.17, 0.37, 0.61).play(t, 0.6);
      put('t12-identity-right', flightCore, 1.24, 0.51, -3.92, 0.37, -0.61).play(t + 0.29, 0.6, 1);
      travel([0.22, 1.1, 5.4, 0.11, 0.11, -3.36, 0.03, 38], [-0.06, 0.44, 3.76, 0.09, 0.11, -3.35, -0.01, 38]);
      break;
    case 't12-guns':
      orbit(stage, set, [0.07, 0.11, 0.18], [-0.25, 0.2, -1]);
      capital(stage, 't12-meridian-live', -1.11, -0.2, -2.68, 1.9, 0.58 + 0.09 * q, 0.04, 0.11);
      capital(stage, 't12-meridian-far', 1.13, 0.52, -4.28, 1.9, -0.58 - 0.07 * q, -0.04, -0.11);
      put('t12-threat', spindrift, 0.02, 0.05, -3.28, 1.66);
      travel([0.03, 1.38, 5.22, 0.03, 0.08, -3.19, -0.02, 41], [-0.03, 0.52, 3.45, 0.03, 0.07, -3.1, 0.01, 42]);
      break;

    case 't13-approach':
      orbit(stage, set, [0.045, 0.11, 0.2], [-0.29, 0.18, -1]);
      capital(stage, 't13-live', -1.24, -0.42, -2.56, 1.93, 0.58, 0.04, 0.15);
      capital(stage, 't13-duplicate', 1.43, 0.52, -4.81, 2.08, -0.58, -0.05, -0.17);
      put('t13-drift', spindrift, 0.06, 0.07, -2.9, 1.37);
      travel([0.04, 1.43, 5.77, 0.1, 0.08, -3.4, -0.02, 39], [0.21, 0.61, 4.02, 0.08, 0.07, -3.35, 0.01, 39]);
      break;
    case 't13-standdown':
      deck(stage, set, false, 0.76);
      crew('vale', -0.18, -0.9, -1.44, 0.19, 0.4 - 0.53 * q, 0.14, 0.29, 0.02).pulse?.(0.31);
      put('t13-standdown-core', flightCore, 0.76, -0.08, -0.77, 0.62, 0.13).play(t, 0.82);
      travel([0.73, 0.66, 1.14, -0.13, 0.4, -1.39, 0.025, 30], [0.4, 0.48, 0.75, -0.13, 0.45, -1.4, -0.012, 31]);
      stage.focus(1.41, 2.4);
      break;
    case 't13-answer':
      deck(stage, set, false, 0.42);
      crew('voss', 0.04, -0.9, -1.37, -0.09, -0.31 + 0.42 * q, 0.12, 0.25, 0.01).pulse?.(0.27);
      put('t13-call-core', flightCore, -0.62, -0.08, -0.8, 0.56, -0.19).play(t, 0.58);
      travel([-0.72, 0.61, 1.05, 0.04, 0.44, -1.34, -0.025, 30], [-0.39, 0.46, 0.73, 0.03, 0.49, -1.36, 0.01, 31]);
      stage.focus(1.42, 2.15);
      break;
    case 't13-list':
      deck(stage, set, false, 0.54);
      crew('sen', -0.13, -0.9, -1.48, 0.19, 0.16 + 0.41 * q, 0.2, 0.38, 0.03).pulse?.(0.12);
      put('t13-kill-list', flightCore, 0.58, -0.07, -0.75, 1.06, -0.16).play(t, 0.79);
      travel([-1.11, 0.71, 1.39, 0.14, 0.32, -1.45, -0.03, 31], [-0.48, 0.53, 0.86, 0.15, 0.36, -1.42, 0.014, 32]);
      break;
    case 't13-name':
      deck(stage, set, false, 0.61);
      crew('voss', 0.02, -0.9, -1.43, 0.08, 0.24 - 0.52 * q, 0.11, 0.17, -0.02).pulse?.(0.24);
      put('t13-kill-list', flightCore, -0.62, -0.06, -0.75, 0.93, 0.24).play(t, 0.93);
      travel([0.77, 0.67, 1.08, 0.01, 0.43, -1.4, 0.026, 30], [0.37, 0.48, 0.74, 0.01, 0.48, -1.4, -0.014, 31]);
      stage.focus(1.44, 2.3);
      break;
    case 't13-no-fire':
      deck(stage, set, false, 0.93);
      crew('vale', -0.03, -0.9, -1.45, 0.1, -0.39 + 0.57 * q, 0.13, 0.17 + 0.48 * q, 0.03).pulse?.(0.41);
      put('t13-no-fire-core', flightCore, 0.68, -0.08, -0.77, 0.59, 0.1).play(t, 0.93);
      travel([0.85, 0.61, 1.18, -0.06, 0.4, -1.4, 0.025, 30], [0.45, 0.47, 0.77, -0.05, 0.45, -1.41, -0.014, 31]);
      stage.focus(1.47, 2.4);
      break;
    case 't13-breach': {
      orbit(stage, set, [0.045, 0.1, 0.16], [-0.18, 0.17, -1]);
      const duplicate = capital(stage, 't13-duplicate', 0.93, 0.09, -3.93, 3.05, -0.55, -0.05, -0.08);
      capital(stage, 't13-live', -2.15, -0.37, -6.21, 1.4, 0.58, 0.04, 0.12);
      put('t13-boarder', spindrift, -1.8 + 1.62 * q, -0.2 + 0.3 * q, -1.31 - 1.97 * q, 0.85, 0.43 + 0.16 * q);
      duplicate.rotation.z += 0.013 * sin(t * 0.88);
      travel([-0.73, 0.84, 4.86, 0.54, 0.03, -3.79, -0.03, 39], [-0.22, 0.34, 2.67, 0.66, 0.04, -3.54, 0.015, 39]);
      break;
    }
    case 't13-dead':
      deck(stage, set, true, 0.21);
      put('t13-dead-core', flightCore, -0.03, -0.08, -0.77, 0.91, 0.08).play(t, 0.19);
      crew('sen', 0.66, -0.9, -1.54, -0.41, -0.08 + 0.26 * q, 0.12, 0.25, 0.02).pulse?.(0.08);
      travel([-1.31, 0.63, 1.54, 0, 0.18, -1.38, -0.04, 32], [-0.67, 0.48, 0.94, 0, 0.14, -1.26, 0.014, 34]);
      stage.focus(1.75, 3.0);
      break;
    case 't13-hand-off':
      orbit(stage, set, [0.08, 0.055, 0.055], [0.45, 0.12, -1]);
      capital(stage, 't13-duplicate', 0.06, 0.1, -3.38, 3.25, -0.56 - 0.17 * q, -0.04, -0.08);
      put('t13-wake', spindrift, 0.23, -0.06, -1.9, 1.41);
      travel([0.62, 1.09, 4.75, 0.08, 0.07, -3.24, -0.02, 40], [-0.19, 0.42, 3.0, 0.08, 0.04, -3.11, 0.018, 40]);
      break;

    // M14 proves that the copy came from a reset, then points through the gate.
    case 't14-field': {
      orbit(stage, set, [0.11, 0.075, 0.065], [0.31, 0.18, -1]);
      const lead = capital(stage, 't14-hulk-lead', -0.84, -0.18, -3.35, 2.37, 0.47, 0.08, 0.44, true);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.37 + 0.36;
        const clone = put('t14-hulk-' + i, () => lead.clone(), 2.12 * cos(a), 0.54 * sin(a * 1.7), -5.42 - i * 0.69, 0.64 + i * 0.06, a + 0.4, 0.07 * sin(a), 0.31 * cos(a));
        clone.rotation.z += 0.04 * sin(t * 0.3 + i);
      }
      put('t14-debris', debrisField, 0, 0, -2.2, 1.08).tumble(t);
      travel([-0.61, 1.74, 6.41, 0, 0.03, -4.07, -0.03, 43], [0.8, 0.66, 4.62, 0.06, 0.04, -4.03, 0.014, 43]);
      break;
    }
    case 't14-salvage':
      orbit(stage, set, [0.11, 0.075, 0.065], [0.38, 0.16, -1]);
      capital(stage, 't14-ruin', 0.18, 0.11, -3.73, 1.91, 0.51, -0.11, 0.37, true);
      capital(stage, 't14-salvage-left', -2.12 + 0.37 * q, 0.71, -6.01 + 1.62 * q, 1.51, 0.51, 0.07, 0.17);
      capital(stage, 't14-salvage-right', 2.21 - 0.32 * q, -0.58, -5.72 + 1.39 * q, 1.37, -0.59, -0.08, -0.21);
      put('t14-debris', debrisField, 0, 0, -2.25, 0.8).tumble(t + 2.2);
      travel([0.11, 1.28, 5.64, 0.05, 0.06, -3.92, -0.02, 40], [-0.23, 0.51, 3.66, 0.04, 0.03, -3.74, 0.014, 40]);
      break;
    case 't14-recorder': {
      deck(stage, set, true, 0.36);
      const recovered = put('t14-recovered-core', flightCore, 0.08, -0.06 + 0.11 * Math.min(1, q * 1.33), -0.68, 1.09, -0.21 + 0.2 * q);
      recovered.play(t, 0.49 + 0.28 * q);
      crew('vale', -0.59, -0.9, -1.51, 0.41, 0.21 - 0.39 * q, 0.12, 0.3, 0.04).pulse?.(0.18);
      travel([1.08, 0.68, 1.34, 0.05, 0.19, -0.72, 0.029, 31], [0.55, 0.41, 0.84, 0.03, 0.13, -0.72, -0.012, 33]);
      stage.focus(1.48, 2.55);
      break;
    }
    case 't14-voice':
      deck(stage, set, false, 0.5);
      crew('voss', 0.05, -0.9, -1.42, -0.05, -0.21 + 0.38 * q, 0.1, 0.14, -0.02).pulse?.(0.22);
      put('t14-voice-core', flightCore, -0.68, -0.06, -0.79, 0.89, 0.29).play(t, 0.86);
      travel([-0.72, 0.62, 1.07, 0.04, 0.43, -1.39, -0.024, 30], [-0.4, 0.47, 0.74, 0.03, 0.48, -1.39, 0.011, 31]);
      stage.focus(1.45, 2.25);
      break;
    case 't14-pause':
      deck(stage, set, false, 0.6);
      crew('vale', 0.08, -0.9, -1.42, -0.12, 0.21 - 0.34 * q, 0.16, 0.21, 0.02).pulse?.(0.23);
      put('t14-pause-core', flightCore, -0.69, -0.06, -0.77, 0.98, 0.25).play(t, 0.96);
      travel([0.9, 0.62, 1.17, 0.03, 0.4, -1.38, 0.022, 30], [0.42, 0.45, 0.72, 0.01, 0.45, -1.38, -0.012, 31]);
      stage.focus(1.42, 2.25);
      break;
    case 't14-six': {
      deck(stage, set, true, 0.24);
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 0.49;
        const core = put('t14-six-core-' + i, flightCore, x, -0.03 + 0.09 * sin(t * 0.7 + i), -0.88 - 0.08 * Math.abs(i - 2.5), 0.39, i * 0.41);
        core.play(t + i * 0.17, 0.22 + 0.58 * Math.max(0, sin(t * 1.9 - i * 0.51)) ** 6, i);
      }
      travel([-1.48, 0.62, 1.97, 0, 0.05, -0.86, -0.03, 34], [0, 0.29, 1.38, 0, 0.02, -0.87, 0.008, 36]);
      stage.focus(2.2, 3.4);
      break;
    }
    case 't14-source':
      deck(stage, set, false, 0.62);
      crew('sen', -0.38, -0.9, -1.47, 0.29, -0.24 + 0.46 * q, 0.15, 0.35, 0.02).pulse?.(0.23);
      for (let i = 0; i < 6; i++) put('t14-source-core-' + i, flightCore, (i - 2.5) * 0.21, 0.02, -0.77 - 0.17 * Math.abs(i - 2.5), 0.29, i * 0.28).play(t + i * 0.15, 0.58, i);
      travel([-1.49, 0.73, 1.68, -0.23, 0.32, -1.43, -0.03, 31], [-0.68, 0.53, 0.93, -0.22, 0.36, -1.42, 0.011, 32]);
      break;
    case 't14-gate':
      orbit(stage, set, [0.08, 0.055, 0.1], [0.32, 0.15, -1]);
      gate(stage, 0, 0.18, -5.7, 4.62, 0.08, 0.06);
      put('t14-signal-core', flightCore, 0.01, -0.15 + 0.28 * q, -1.73 - 2.21 * q, 0.73, 0.22).play(t, 0.91);
      travel([0.07, 1.21, 5.72, 0, 0.12, -4.5, -0.025, 40], [0.02, 0.53, 3.59, 0, 0.09, -4.71, 0.012, 41]);
      break;
    case 't14-hand-off':
      orbit(stage, set, [0.075, 0.05, 0.08], [0.37, 0.12, -1]);
      gate(stage, 0.13, 0.07, -6.92, 4.87, -0.12, -0.04);
      capital(stage, 't14-live', -0.76 + 0.83 * q, -0.24 + 0.16 * q, -2.54 - 1.73 * q, 1.56, 0.5, 0.04, 0.13);
      put('t14-core-run', flightCore, -0.43 + 0.62 * q, 0.1, -2.1 - 1.4 * q, 0.54, 0.23).play(t, 0.96);
      travel([0.38, 1.2, 5.32, 0.03, 0.07, -4.31, -0.02, 40], [-0.12, 0.49, 3.82, 0.04, 0.04, -4.8, 0.011, 40]);
      break;
  }
}
