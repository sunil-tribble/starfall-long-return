import {
  parts,
  group,
  mount,
  hands,
  ink,
  steel,
  iron,
  silver,
  cream,
  brass,
  orange,
  indigo,
  red,
  teal,
  white,
  gold,
  cyan,
  signal,
  label,
} from './workshop.js';
import { helmet } from './mask.js';
import { finishCrew } from './crew-detail.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;

// Knife-edged articulated hands keep the pressure-window contact readable
// without reverting the silhouette to a padded glove.
export function gauntlet(stage) {
  const root = new T.Group(),
    palm = parts(stage);
  // A folded wrist cuff and palm blade, all as low-profile cut sheet rather
  // than a round pressure glove. The middle seam is deliberately offset so
  // the open hand has a readable predatory silhouette in m9.
  palm.loft(ink, [
    [-0.042, 0.049, 0.045],
    [-0.015, 0.061, 0.052],
    [0.021, 0.057, 0.043, 0.008],
  ], 6);
  palm.loft(steel, [
    [0.005, 0.057, 0.019, 0.031],
    [0.055, 0.065, 0.016, 0.037],
    [0.094, 0.051, 0.012, 0.029],
  ], 5);
  palm.loft(iron, [
    [-0.015, 0.075, 0.015, -0.018],
    [0.071, 0.081, 0.013, -0.006],
    [0.112, 0.056, 0.009, 0.018],
  ], 5);
  palm.block(steel, -0.028, 0.054, 0.051, 0.036, 0.098, 0.006, 0.003, [0, 0.28, -0.12]);
  palm.block(ink, 0.033, 0.062, 0.052, 0.013, 0.119, 0.005, 0.002, [0, -0.2, 0.09]);
  palm.block(cyan, 0.015, 0.076, 0.057, 0.029, 0.006, 0.003, 0.001, [0, 0.17, 0]);
  palm.build(root);
  const joints = [];
  for (let k = 0; k < 4; k++) {
    const f = parts(stage),
      h = [0.088, 0.101, 0.096, 0.073][k],
      blade = k === 3 ? steel : silver;
    const finger = group(root, (k - 1.5) * 0.025, 0.091 - 0.004 * Math.abs(k - 1.5), 0.009);
    f.loft(ink, [
      [0, 0.014, 0.016],
      [h * 0.33, 0.016, 0.014, 0.003],
      [h * 0.67, 0.013, 0.012, 0.008],
      [h, 0.009, 0.008, 0.015],
    ], 4);
    f.loft(blade, [
      [h * 0.08, 0.016, 0.005, 0.018],
      [h * 0.45, 0.018, 0.004, 0.021],
      [h * 0.71, 0.014, 0.003, 0.023],
      [h * 0.95, 0.006, 0.002, 0.025],
    ], 4);
    f.block(k === 3 ? steel : iron, 0, h * 0.31, 0.019, 0.027, 0.007, 0.004, 0.001);
    f.block(k === 3 ? gold : cyan, 0, h * 0.68, 0.018, 0.019, 0.004, 0.003, 0.001);
    f.build(finger);
    joints.push(finger);
  }
  root.grip = (bend, touch = 0) => {
    joints.forEach((f, i) => {
      f.rotation.z = (1.5 - i) * (0.171 - 0.142 * bend);
      f.rotation.x = i === 3 ? -1.28 : -0.22 - 1.03 * bend + touch;
    });
  };
  root.grip(0.72);
  return root;
}

const uniforms = {
  vale: [indigo, 0x1b3953, cyan, 'S. VALE'],
  sen: [orange, 0x594133, gold, 'I. SEN'],
  voss: [red, 0x462530, signal, 'N. VOSS'],
  dock: [teal, 0x235159, white, 'WING 04'],
};

function arm(stage, torso, side, color, cloth, light) {
  const shoulder = group(torso, 0.238 * side, 0.479, 0.008),
    forearm = group(shoulder, 0, -0.313, 0);
  const upper = parts(stage),
    sleeve = parts(stage);
  // One angular shoulder shell contains the pauldron blade, upper arm and
  // recessed linkage. It is a sheet-metal exoframe rather than a padded tube.
  upper.loft(ink, [
    [-0.318, 0.034, 0.042],
    [-0.251, 0.044, 0.052, 0.004],
    [-0.106, 0.052, 0.058, 0.006],
    [0.026, 0.061, 0.062, 0.002],
    [0.09, 0.081, 0.067, -0.004],
    [0.13, 0.094, 0.052, -0.009],
  ], 5);
  upper.loft(iron, [
    [-0.272, 0.041, 0.021, 0.066],
    [-0.092, 0.055, 0.018, 0.074],
    [0.059, 0.067, 0.012, 0.079],
    [0.122, 0.078, 0.007, 0.066],
  ], 4);
  // Raised facets interrupt the broad pauldron highlight. Their thin silver
  // lands are deliberate inspection / warning marks, not painted toy decals.
  upper.loft(steel, [
    [-0.245, 0.031, 0.011, 0.077],
    [-0.104, 0.043, 0.01, 0.083],
    [0.032, 0.052, 0.008, 0.081],
    [0.118, 0.061, 0.006, 0.07],
  ], 4);
  upper.block(ink, -0.007, 0.084, 0.094, 0.238, 0.038, 0.019, 0.004, [0.04, -0.19, 0.14]);
  upper.block(steel, -0.004, 0.095, 0.108, 0.172, 0.008, 0.006, 0.002, [0.04, -0.19, 0.14]);
  for (let i = 0; i < 3; i++) {
    upper.block(i === 1 ? signal : light, 0.061 - i * 0.031, -0.016 - i * 0.051, 0.102, 0.019, 0.006, 0.004, 0.001, [0, 0, -0.28]);
    upper.block(silver, 0.048 - i * 0.033, -0.041 - i * 0.049, 0.097, 0.038, 0.004, 0.004, 0.001, [0, 0, -0.28]);
  }
  // Three offset pauldron sheets produce a high asymmetrical blade without
  // the former deep cone that caught like a tin bell in front light.
  upper.block(iron, 0.004, 0.094, -0.022, 0.298, 0.032, 0.112, 0.006, [0, -0.16, 0.09]);
  upper.block(ink, -0.026, 0.121, 0.004, 0.241, 0.019, 0.095, 0.004, [0.02, -0.31, 0.15]);
  upper.block(steel, 0.019, 0.112, 0.022, 0.208, 0.009, 0.062, 0.002, [0.02, -0.31, 0.15]);
  upper.block(color, 0.044, 0.119, 0.055, 0.122, 0.006, 0.005, 0.001, [0.02, -0.31, 0.15]);
  for (let i = 0; i < 3; i++) {
    upper.block(ink, -0.071 + i * 0.048, 0.071 + i * 0.013, 0.087, 0.025, 0.036, 0.006, 0.001, [0, 0, -0.23]);
    upper.block(silver, -0.071 + i * 0.048, 0.072 + i * 0.013, 0.095, 0.014, 0.019, 0.003, 0.001, [0, 0, -0.23]);
  }
  upper.block(iron, -0.064, -0.094, 0.073, 0.025, 0.175, 0.022, 0.004, [0.05, 0.13, -0.11]);
  upper.block(silver, -0.069, -0.083, 0.087, 0.007, 0.131, 0.005, 0.001, [0.05, 0.13, -0.11]);
  upper.block(light, -0.071, -0.116, 0.094, 0.004, 0.046, 0.003, 0.001, [0.05, 0.13, -0.11]);
  // Reflect the rigid upper arm only. Its elbow and wrist have their own pivots.
  upper.build(shoulder).scale.x = side;
  sleeve.loft(iron, [
    [-0.275, 0.041, 0.049],
    [-0.231, 0.057, 0.058, -0.004],
    [-0.115, 0.064, 0.063, 0.001],
    [-0.027, 0.053, 0.052, 0.009],
  ], 6);
  sleeve.loft(steel, [
    [-0.257, 0.047, 0.018, 0.057],
    [-0.121, 0.061, 0.014, 0.067],
    [-0.044, 0.043, 0.009, 0.052],
  ], 5);
  sleeve.block(ink, -0.012, -0.141, 0.066, 0.107, 0.153, 0.019, 0.005, [0.08, -0.21, 0.04]);
  sleeve.block(color, -0.019, -0.138, 0.079, 0.072, 0.104, 0.005, 0.001, [0.08, -0.21, 0.04]);
  sleeve.block(light, -0.021, -0.189, 0.083, 0.029, 0.006, 0.003, 0.001, [0.08, -0.21, 0.04]);
  sleeve.block(ink, 0.019, -0.138, 0.091, 0.083, 0.191, 0.014, 0.004, [0.05, -0.12, -0.1]);
  sleeve.block(steel, 0.028, -0.146, 0.102, 0.054, 0.142, 0.006, 0.001, [0.05, -0.12, -0.1]);
  sleeve.block(signal, 0.03, -0.174, 0.109, 0.011, 0.089, 0.004, 0.001, [0.05, -0.12, -0.1]);
  // The exposed chrome rams make the elbow read as a machine joint even
  // when the black plate vanishes against the archive-room wall.
  sleeve.rod(silver, [0.053, -0.228, 0.081], [0.053, -0.057, 0.081], 0.009, 0.006, 6);
  sleeve.rod(iron, [0.034, -0.231, 0.071], [0.034, -0.061, 0.071], 0.012, 0.008, 6);
  sleeve.rod(silver, [-0.049, -0.222, 0.068], [-0.049, -0.087, 0.074], 0.006, 0.004, 6);
  for (let i = 0; i < 3; i++)
    sleeve.block(silver, 0.053, -0.072 - i * 0.044, 0.057, 0.006, 0.009, 0.057, 0.001, [0.05, -0.1, 0]);
  sleeve.build(forearm).scale.x = side;
  const hand = mount(forearm, gauntlet(stage), 0, -0.261, 0);
  hand.rotation.z = PI;
  hand.scale.x = side;
  return { shoulder, forearm, hand };
}

export function suit(stage, role) {
  if (stage.enamel) stage = { ...stage, skin: stage.enamel };
  const root = new T.Group(),
    lower = group(root),
    trunk = group(root, 0, 0.965, 0),
    b = parts(stage),
    pants = parts(stage);
  const [color, cloth, light, name] = uniforms[role];
  // The legs are a five-sided internal spar buried under tapered cut plates.
  // Their narrow gap and heel blades keep the frame reading as a person,
  // rather than a heroic, inflated spacesuit, in the long hearing shots.
  for (const side of hands) {
    const x = side * 0.112;
    pants.loft(ink, [
      [0.047, 0.084, 0.101, 0.01, x * 1.08],
      [0.147, 0.102, 0.111, 0.005, x * 1.04],
      [0.248, 0.059, 0.069, 0.008, x],
      [0.337, 0.064, 0.072, 0.003, x],
      [0.48, 0.079, 0.082, 0, x * 0.98],
      [0.651, 0.072, 0.076, 0.004, x * 0.94],
      [0.824, 0.09, 0.09, 0, x * 0.91],
      [0.927, 0.11, 0.09, -0.008, x * 0.86],
    ], 5);
    pants.loft(iron, [
      [0.166, 0.071, 0.036, 0.091, x],
      [0.288, 0.044, 0.018, 0.098, x],
      [0.479, 0.062, 0.022, 0.093, x * 0.98],
      [0.746, 0.057, 0.018, 0.085, x * 0.93],
      [0.877, 0.072, 0.015, 0.075, x * 0.89],
    ], 4);
    // Toe and shin are long thin sheets, with a deliberately exposed knee
    // gap. A few dimensional service slashes give broad frames scale.
    pants.block(iron, x * 1.05, 0.056, 0.078, 0.124, 0.061, 0.226, 0.009, [0, side * 0.13, -0.07 * side]);
    pants.block(steel, x * 1.14, 0.069, 0.165, 0.151, 0.021, 0.035, 0.004, [0, side * 0.16, -0.09 * side]);
    pants.block(ink, x * 1.08, 0.341, 0.103, 0.116, 0.25, 0.017, 0.005, [0.08, side * 0.11, -0.1 * side]);
    pants.block(steel, x * 1.12, 0.41, 0.122, 0.083, 0.17, 0.012, 0.003, [0.08, side * 0.11, -0.1 * side]);
    pants.block(signal, x * 1.14, 0.388, 0.131, 0.011, 0.114, 0.004, 0.001, [0.08, side * 0.11, -0.1 * side]);
    pants.block(iron, x * 1.27, 0.693, 0.035, 0.031, 0.28, 0.121, 0.006, [0.02, side * 0.19, -0.12 * side]);
    pants.block(steel, x * 1.29, 0.71, 0.106, 0.023, 0.207, 0.015, 0.003, [0.02, side * 0.19, -0.12 * side]);
    pants.block(color, x * 1.31, 0.75, 0.116, 0.007, 0.093, 0.005, 0.001, [0.02, side * 0.19, -0.12 * side]);
    pants.block(silver, x * 0.67, 0.59, 0.097, 0.006, 0.12, 0.022, 0.001, [0, 0.1, 0]);
  }
  pants.loft(iron, [
    [0.83, 0.153, 0.1],
    [0.908, 0.181, 0.11, -0.005],
    [0.972, 0.154, 0.091, -0.012],
  ], 6);
  pants.block(steel, 0, 0.919, 0.112, 0.189, 0.044, 0.015, 0.005, [0, 0, 0]);
  pants.block(signal, 0, 0.925, 0.123, 0.035, 0.023, 0.004, 0.001, [0, 0, 0]);
  pants.build(lower);
  // A long, narrow ribcage and a separately exposed waist make the head and
  // shoulder blades feel suspended on a skeletal mechanism, not sealed into
  // a pressure suit. Front plates overlap like cut armour, not box panels.
  b.loft(ink, [
    [-0.006, 0.151, 0.087, -0.004],
    [0.064, 0.172, 0.095],
    [0.13, 0.157, 0.087, 0.004],
    [0.192, 0.188, 0.095, 0.003],
    [0.284, 0.209, 0.101, -0.003],
    [0.36, 0.185, 0.09, -0.01],
    [0.414, 0.139, 0.071, -0.018],
  ], 6);
  b.loft(iron, [
    [0.036, 0.136, 0.041, 0.087],
    [0.11, 0.145, 0.035, 0.096],
    [0.21, 0.168, 0.03, 0.099],
    [0.326, 0.158, 0.026, 0.095],
  ], 5);
  b.loft(steel, [
    [0.081, 0.122, 0.016, 0.117],
    [0.174, 0.142, 0.012, 0.125],
    [0.297, 0.131, 0.01, 0.118],
  ], 4);
  for (const side of hands) {
    b.block(iron, side * 0.177, 0.278, 0.104, 0.047, 0.277, 0.019, 0.006, [0.03, side * 0.34, 0.11 * side]);
    b.block(steel, side * 0.154, 0.306, 0.125, 0.028, 0.239, 0.008, 0.002, [0.03, side * 0.34, 0.11 * side]);
    b.block(silver, side * 0.176, 0.347, 0.132, 0.006, 0.149, 0.004, 0.001, [0.03, side * 0.34, 0.11 * side]);
    b.block(iron, side * 0.17, 0.117, 0.107, 0.073, 0.102, 0.028, 0.006, [0, side * 0.31, 0]);
    b.block(color, side * 0.175, 0.12, 0.131, 0.048, 0.052, 0.005, 0.001, [0, side * 0.31, 0]);
    // Staggered bright tendons deliberately lead toward the shoulder socket.
    for (let i = 0; i < 3; i++) {
      b.block(i === 1 ? signal : light, side * (0.064 + i * 0.026), 0.158 + i * 0.039, 0.132, 0.007, 0.05, 0.004, 0.001, [0, 0, side * (-0.43 + i * 0.08)]);
    }
  }
  b.block(iron, 0, 0.047, 0.008, 0.263, 0.041, 0.166, 0.01);
  for (let i = 0; i < 3; i++) b.block(steel, 0, 0.056 + i * 0.032, 0.109, 0.172 - i * 0.013, 0.008, 0.01, 0.002);
  b.block(steel, -0.087, 0.272, 0.131, 0.116, 0.203, 0.013, 0.003, [0, 0, 0.31]);
  b.block(steel, 0.087, 0.272, 0.131, 0.116, 0.203, 0.013, 0.003, [0, 0, -0.31]);
  b.block(silver, -0.098, 0.299, 0.143, 0.066, 0.124, 0.004, 0.001, [0, 0, 0.31]);
  b.block(silver, 0.098, 0.299, 0.143, 0.066, 0.124, 0.004, 0.001, [0, 0, -0.31]);
  b.block(signal, 0, 0.265, 0.151, 0.013, 0.229, 0.005, 0.001, [0, 0, 0]);
  b.block(signal, -0.054, 0.232, 0.155, 0.054, 0.007, 0.004, 0.001, [0, 0, 0.48]);
  b.block(signal, 0.054, 0.232, 0.155, 0.054, 0.007, 0.004, 0.001, [0, 0, -0.48]);
  b.block(color, 0, 0.365, 0.123, 0.115, 0.01, 0.006, 0.001, [0, 0, 0]);
  b.block(silver, -0.029, 0.365, 0.134, 0.018, 0.058, 0.004, 0.001, [0, 0, 0.39]);
  b.block(silver, 0.029, 0.365, 0.134, 0.018, 0.058, 0.004, 0.001, [0, 0, -0.39]);
  b.build(trunk);
  label(trunk, name, 0, 0.116, 0.157, 0.118, 0.019, '#e7edf1', 58);
  const head = helmet(stage, trunk, role, color, light);
  const arms = hands.map((k) => arm(stage, trunk, k, color, cloth, light));
  root.arms = arms;
  const phase = { vale: 0, sen: 1.9, voss: 3.8, dock: 5.2 }[role] ?? 0;
  root.act = (t, turn = 0, nod = 0, reach = 0, lean = 0) => {
    const breath = sin(t * 0.81 + phase),
      settle = sin(t * 0.43 + phase),
      pulse = sin(t * (role === 'voss' ? 0.59 : 0.71) + phase * 1.7),
      brace = Math.min(1, Math.abs(reach) * 0.9 + Math.abs(turn) * 0.24);
    // Keep the planted feet, but let the pelvis absorb weight before the
    // chest and head answer.  It gives every dialogue pose a small physical
    // preparation instead of a mannequin torso pivot.
    lower.position.y = -0.006 * brace + 0.003 * breath;
    lower.rotation.set(0.011 * pulse - 0.014 * brace, -0.035 * turn + 0.012 * settle, 0.014 * sin(t * 0.57 + phase));
    trunk.rotation.set(
      lean + 0.012 * breath - 0.018 * brace,
      turn * 0.15 + 0.018 * settle + 0.013 * pulse,
      0.011 * cos(t * 0.67 + phase) - 0.021 * lean,
    );
    trunk.position.y = 0.965 + 0.0062 * breath + 0.0024 * pulse;
    head.rotation.set(
      nod + 0.031 * sin(t * 0.67 + phase) - 0.014 * brace,
      turn * 0.79 + 0.041 * sin(t * 0.71 + phase) + 0.018 * pulse,
      -0.028 * turn + 0.012 * sin(t * 0.49 + phase),
    );
    arms.forEach(({ shoulder, forearm, hand }, i) => {
      const k = hands[i],
        // The blocking contract drives one explicit reach hand. Keep the
        // opposite wrist independent so contact shots retain their authored
        // planted hand and mirrored-arm pivot semantics.
        r = i === 0 ? reach : 0,
        gesture = sin(t * (1.17 + i * 0.12) + phase + i * 2.4);
      shoulder.rotation.set(
        -0.17 - 0.51 * r + 0.023 * breath + 0.011 * gesture,
        k * (0.058 + 0.014 * settle + 0.018 * gesture),
        k * (0.118 + 0.088 * r) + 0.014 * pulse,
      );
      forearm.rotation.set(-0.22 - 1.65 * r - 0.019 * breath + 0.016 * gesture, -k * (0.11 + 0.43 * r), 0.04 * k);
      hand.rotation.y = -k * (0.98 - 0.46 * r) + 0.029 * gesture;
      hand.rotation.z = PI + k * (0.018 * settle + 0.032 * r);
    });
  };
  finishCrew(stage, root, trunk, role, color, light, head);
  root.gripPoint = mount(arms[0].hand, new T.Object3D(), 0, 0.089, -0.026);
  root.act(0);
  return root;
}

// The envoy’s smaller helmet must still read against the sky beside Sen.
export function mina(stage) {
  const root = new T.Group(),
    graphite = 0x182027,
    tungsten = 0x5b6265,
    ochre = 0xb67a36,
    ember = -0xf0792e,
    amber = -0xffbd50,
    lower = parts(stage);
  // Keep Mina slight and faceted. The narrow stance and knife-edge boots read
  // as a child before the face resolves, instead of a scaled-down EVA suit.
  for (const k of hands) {
    const x = k * 0.096;
    lower.loft(
      graphite,
      [
        [0.042, 0.075, 0.097, -0.023, x * 1.17],
        [0.119, 0.067, 0.073, -0.008, x * 1.1],
        [0.219, 0.061, 0.064, 0.008, x],
        [0.291, 0.079, 0.074, 0.017, x * 0.95],
        [0.36, 0.069, 0.062, 0.011, x * 0.91],
      ],
      10,
      0.3,
    );
    lower.block(ink, x * 1.28, 0.041, -0.059, 0.131, 0.073, 0.228, 0.027, [0, k * 0.09, 0]);
    lower.block(tungsten, x * 0.98, 0.212, 0.06, 0.117, 0.083, 0.037, 0.016, [0, k * 0.23, 0]);
    lower.block(iron, x * 0.96, 0.212, 0.085, 0.064, 0.046, 0.011, 0.004);
    lower.block(ember, x * 0.96, 0.205, 0.093, 0.038, 0.008, 0.005, 0.002);
    lower.block(steel, x * 1.13, 0.329, 0.033, 0.047, 0.087, 0.092, 0.012, [0, k * 0.26, 0]);
    lower.block(ochre, x * 1.22, 0.347, 0.069, 0.014, 0.045, 0.047, 0.003);
    lower.rod(iron, [x * 1.19, 0.101, -0.082], [x * 1.05, 0.278, -0.087], 0.008, 0.006, 6);
  }
  lower.block(graphite, 0, 0.373, -0.012, 0.184, 0.111, 0.144, 0.023);
  lower.block(tungsten, 0, 0.398, 0.088, 0.132, 0.049, 0.024, 0.008);
  lower.block(ochre, 0, 0.417, 0.105, 0.059, 0.009, 0.006, 0.002);
  lower.build(root);

  const upper = group(root, 0, 0.405),
    torso = parts(stage);
  torso.loft(
    graphite,
    [
      [-0.028, 0.121, 0.095],
      [0.055, 0.174, 0.122, -0.002],
      [0.206, 0.183, 0.129, 0.008],
      [0.323, 0.139, 0.105, 0.003],
    ],
    12,
    0.27,
  );
  torso.block(tungsten, 0, 0.206, 0.116, 0.251, 0.192, 0.041, 0.024);
  torso.block(ink, 0, 0.182, 0.145, 0.142, 0.101, 0.012, 0.005);
  torso.block(ochre, 0, 0.255, 0.148, 0.161, 0.014, 0.008, 0.003);
  torso.block(amber, 0, 0.181, 0.154, 0.053, 0.008, 0.005, 0.002);
  torso.tube(iron, 0, 0.335, 0.002, 0.137, 0.041, 0.145, null, 12);
  for (const k of hands) {
    torso.block(tungsten, k * 0.168, 0.288, 0.004, 0.099, 0.064, 0.109, 0.014, [0, k * 0.2, k * 0.12]);
    torso.rod(graphite, [k * 0.17, 0.268, -0.014], [k * 0.163, 0.16, -0.128], 0.042, 0.031, 8);
    torso.block(iron, k * 0.16, 0.151, -0.168, 0.073, 0.078, 0.067, 0.014, [0, k * 0.15, 0]);
    torso.block(ink, k * 0.16, 0.15, -0.216, 0.061, 0.035, 0.046, 0.008);
    torso.block(k > 0 ? amber : ochre, k * 0.183, 0.174, -0.201, 0.009, 0.021, 0.011, 0.002);
  }
  torso.build(upper);

  const mantle = group(upper, 0, 0.198, -0.119),
    cape = parts(stage);
  // The mantle is a short, layered shell rather than a cape: its split panels
  // leave the fishing arm readable while giving Mina one unmistakable silhouette.
  cape.block(graphite, 0, 0.032, -0.017, 0.297, 0.31, 0.052, 0.026);
  cape.block(ink, 0, 0.061, -0.051, 0.182, 0.211, 0.023, 0.009);
  for (const k of hands) {
    cape.block(tungsten, k * 0.166, 0.038, -0.014, 0.119, 0.331, 0.041, 0.018, [0, 0, -k * 0.27]);
    cape.block(graphite, k * 0.188, 0.062, 0.019, 0.066, 0.268, 0.034, 0.011, [0, 0, -k * 0.36]);
    cape.block(ochre, k * 0.128, 0.109, 0.017, 0.009, 0.189, 0.009, 0.002, [0, 0, -k * 0.15]);
    cape.block(k > 0 ? amber : ember, k * 0.151, -0.069, 0.019, 0.011, 0.035, 0.007, 0.002);
  }
  cape.block(tungsten, 0, -0.113, -0.005, 0.076, 0.109, 0.036, 0.011);
  cape.build(mantle);

  const head = group(upper, 0, 0.37),
    mask = parts(stage),
    ear = new T.ConeGeometry(0.057, 0.161, 4),
    inset = new T.ConeGeometry(0.026, 0.094, 4);
  // A faceted core, twin ears, inset eyes and divided cheeks make the mask read
  // as a protective fox face at distance, then as service hardware up close.
  mask.add(new T.IcosahedronGeometry(1, 1), graphite, 0, 0.166, -0.001, null, 0.148, 0.177, 0.142, 0.28);
  mask.block(tungsten, 0, 0.189, 0.123, 0.193, 0.136, 0.057, 0.023);
  mask.block(ink, 0, 0.167, 0.157, 0.132, 0.081, 0.013, 0.005);
  for (const k of hands) {
    mask.add(ear, graphite, k * 0.104, 0.319, 0.011, [0, 0, -k * 0.28], 1, 1, 1, 0.39);
    mask.add(inset, ochre, k * 0.106, 0.323, 0.063, [0, 0, -k * 0.28], 1, 1, 1, 0.24);
    mask.block(iron, k * 0.057, 0.224, 0.159, 0.105, 0.038, 0.041, 0.009, [0, 0, k * 0.18]);
    mask.block(amber, k * 0.053, 0.193, 0.175, 0.053, 0.011, 0.008, 0.002, [0, 0, -k * 0.17]);
    mask.block(ink, k * 0.115, 0.139, 0.147, 0.061, 0.094, 0.055, 0.014, [0, 0, k * 0.48]);
    mask.block(tungsten, k * 0.135, 0.168, 0.041, 0.038, 0.085, 0.083, 0.011);
    mask.tube(steel, k * 0.156, 0.176, 0.011, 0.037, 0.049, 0.034, [0, 0, PI / 2], 10);
    mask.block(k > 0 ? ember : ochre, k * 0.124, 0.128, 0.176, 0.009, 0.034, 0.008, 0.002, [0, 0, k * 0.38]);
  }
  mask.block(graphite, 0, 0.112, 0.181, 0.097, 0.052, 0.047, 0.012);
  mask.block(ochre, 0, 0.113, 0.208, 0.019, 0.027, 0.008, 0.003);
  mask.block(tungsten, 0, 0.293, -0.073, 0.045, 0.134, 0.112, 0.009);
  mask.block(amber, 0, 0.334, -0.091, 0.011, 0.042, 0.012, 0.002);
  mask.hose(iron, [[-0.129, 0.093, 0.09], [-0.157, 0.051, 0.013], [-0.117, 0.02, -0.07]], 0.005, 8);
  mask.hose(iron, [[0.129, 0.093, 0.09], [0.157, 0.051, 0.013], [0.117, 0.02, -0.07]], 0.005, 8);
  mask.build(head);
  root.gripPoint = mount(upper, new T.Object3D(), 0.16, 0.173, -0.234);
  root.watch = (t) => {
    upper.rotation.set(-0.061 + 0.036 * cos(t * 0.79), 0.149 * sin(t * 0.713), -0.029 * cos(t * 1.11));
    head.rotation.set(-0.06 + 0.092 * sin(t * 0.71), 0.19 * cos(t * 0.61), 0.031 * sin(t * 0.73));
    mantle.rotation.set(0.015 * cos(t * 1.33), 0.018 * sin(t * 1.04), 0);
  };
  return root;
}
