// The under-ice sequence is a run of physical evidence.  The camera never
// asks the audience to take a radio call on faith: each revelation has a hull,
// a valve, a record, or a live cable under it.
import { smooth, parts, label, ink, iron, steel, silver, brass, gold, cyan, signal } from './workshop.js';
import { dreadnought, brokenCapital, debrisField, spectralFleet } from './fleet-foundry.js';
import { ghost, moon, skiff } from './orrery.js';
import { diveGlove, flood } from './depths.js';
import { porthole, scanner, tacticalMemory, wireRun } from './instruments.js';
import { drops, boots, minnow, weddingBand } from './keepsakes.js';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;
const front = [PI / 2, 0, 0];

function inside(stage, color = 0x8bdfff) {
  stage.air('lamps', false);
  stage.light(color, 1.48, 1.62, -0.67, 0.61, -0.42);
  stage.rim.color.setHex(0x65cce8);
  stage.fill.color.setHex(0x28445e);
  stage.fill.intensity = 0.13;
}

function orbit(stage, set, cold = true) {
  set.orbit(cold ? [0.15, 0.43, 0.76] : [0.28, 0.5, 0.83], [0.28, 0.22, -1], [-0.24, -0.69, -0.51]);
  stage.light(cold ? 0xb7e1ff : 0xffbc8a, 2.54, 1.66, 0.53, 0.39, -0.71);
  stage.rim.color.setHex(cold ? 0x6dbde9 : 0xffad78);
}

function capital(stage, key, x, y, z, size, yaw = 0, pitch = 0, roll = 0, wreck = true) {
  const hull = stage.put(key, () => dreadnought(stage, { cold: true, wreck, fleet: false }), x, y, z, size, yaw, pitch, roll);
  hull.animate?.(stage.t);
  return hull;
}

// A real stamped registry strip makes the duplicate hulls legible at close
// range. The six amber lamps are a count, not decorative blinking lights.
function registryPlate(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, 0, 0, 1.24, 0.43, 0.075, 0.035);
  b.block(steel, 0, 0, 0.046, 1.11, 0.31, 0.021, 0.018);
  b.block(silver, -0.19, 0.03, 0.069, 0.37, 0.16, 0.012, 0.009);
  b.block(brass, 0.27, -0.034, 0.07, 0.49, 0.088, 0.014, 0.005);
  for (const side of [-1, 1]) {
    b.tube(iron, side * 0.52, 0.1, 0.075, 0.047, 0.042, 0.047, front, 20);
    b.tube(brass, side * 0.52, 0.1, 0.099, 0.034, 0.009, 0.034, front, 20);
  }
  for (let i = 0; i < 6; i++) {
    const x = -0.42 + i * 0.102;
    b.block(i < 5 ? iron : signal, x, -0.1, 0.086, 0.062, 0.041, 0.009, 0.004);
    b.block(i < 5 ? brass : gold, x, -0.1, 0.094, 0.034, 0.011, 0.004, 0.002);
  }
  for (let i = 0; i < 20; i++) {
    const x = -0.475 + i * 0.05;
    b.block(i % 5 === 4 ? gold : steel, x, 0.123, 0.086, 0.019, 0.024, 0.004, 0.002);
  }
  b.hose(iron, [[-0.54, -0.15, 0.055], [-0.61, -0.23, 0.04], [-0.51, -0.31, 0.055]], 0.015, 14);
  b.hose(brass, [[0.46, 0.13, 0.06], [0.61, 0.21, 0.043], [0.56, 0.31, 0.059]], 0.008, 14);
  b.build(root);
  label(root, 'MERIDIAN', -0.09, 0.03, 0.105, 0.66, 0.105, '#effcff', 46);
  label(root, 'SEREIN   /   06', 0.24, -0.05, 0.106, 0.42, 0.055, '#e9a35c', 30);
  const lamp = stage.lamp(root, 0.09, -0.1, 0.112, false, 0.45);
  lamp.material.color.setHex(0xff7237);
  root.read = q => {
    lamp.material.opacity = 0.14 + 0.71 * smooth(0.18, 0.64, q);
    lamp.scale.setScalar(0.75 + 0.45 * sin(q * PI));
  };
  return root;
}

// An autopsy-sized portion of the capital hull. The three wounds match the
// ship's Bay Six scar and give Sen something the camera can verify at close
// range, rather than asking the viewer to discern a mark on a distant mesh.
function hullWitness(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, 0, 0, 1.76, 1.09, 0.18, 0.06);
  b.block(steel, 0, 0, 0.12, 1.56, 0.88, 0.07, 0.035);
  for (let i = 0; i < 9; i++) {
    const x = -0.67 + i * 0.17;
    b.block(i % 4 ? iron : silver, x, 0.33, 0.226, 0.128, 0.042, 0.037, 0.012, [0, 0, -0.16]);
    b.block(iron, x, -0.34, 0.226, 0.121, 0.034, 0.032, 0.009, [0, 0, 0.12]);
  }
  for (let i = 0; i < 3; i++) {
    const x = -0.35 + i * 0.29;
    b.rod(ink, [x - 0.07, 0.32, 0.245], [x + 0.15, -0.32, 0.248], 0.041, 0.027, 14);
    b.rod(signal, [x - 0.058, 0.29, 0.301], [x + 0.136, -0.28, 0.292], 0.009, 0.005, 12);
    b.rod(brass, [x - 0.1, 0.34, 0.242], [x + 0.18, -0.36, 0.244], 0.009, 0.006, 12);
  }
  for (const side of [-1, 1]) {
    b.tube(brass, side * 0.63, 0.03, 0.23, 0.084, 0.093, 0.084, front, 28);
    b.rim(gold, side * 0.63, 0.03, 0.282, 0.071, 0.004, front, PI * 2, 24);
  }
  b.build(root);
  const heat = stage.lamp(root, 0, 0, 0.292, false, 0.88);
  heat.material.color.setHex(0xff572f);
  root.scars = q => { heat.material.opacity = 0.18 + 0.59 * smooth(0.1, 0.72, q); };
  return root;
}

// The pair of spillways are manufactured objects, not a flat glowing lock.
// Their welded braces can visibly restrain the wheel until the player breaks
// them in the following mission.
function spillway(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, 0, 0, 1.72, 1.92, 0.17, 0.05);
  b.block(iron, 0, 0, 0.11, 1.49, 1.63, 0.12, 0.03);
  for (const side of [-1, 1]) {
    b.block(steel, side * 0.53, 0.04, 0.19, 0.23, 1.42, 0.13, 0.025);
    b.rod(brass, [side * 0.61, -0.63, 0.25], [side * 0.61, 0.59, 0.25], 0.023, 0.014, 14);
    b.rod(steel, [side * 0.71, -0.52, 0.21], [side * 0.33, 0.43, 0.23], 0.04, 0.027, 16);
    b.block(signal, side * 0.61, -0.04, 0.276, 0.068, 0.11, 0.013, 0.007);
  }
  for (let i = 0; i < 18; i++) {
    const a = (PI * i) / 9;
    const x = 0.31 * cos(a), y = 0.31 * sin(a);
    b.rod(steel, [0, 0, 0.24], [x, y, 0.27], 0.019, 0.014, 10);
    b.block(i % 3 ? iron : brass, x, y, 0.288, 0.064, 0.064, 0.035, 0.01);
  }
  b.tube(iron, 0, 0, 0.285, 0.39, 0.11, 0.39, front, 40);
  b.tube(brass, 0, 0, 0.353, 0.267, 0.019, 0.267, front, 40);
  b.tube(ink, 0, 0, 0.371, 0.18, 0.05, 0.18, front, 36);
  for (let i = 0; i < 7; i++) b.block(steel, -0.19 + i * 0.063, -0.5, 0.32, 0.043, 0.59, 0.025, 0.006);
  b.build(root);
  const warning = stage.lamp(root, 0.61, -0.04, 0.303, false, 0.53);
  warning.material.color.setHex(0xff563b);
  root.jam = q => {
    root.rotation.z = 0.012 * sin(stage.t * 8) * (1 - q);
    warning.material.opacity = 0.18 + 0.66 * (0.5 + 0.5 * sin(stage.t * 5));
  };
  return root;
}

// Eight empty cells: their evenly spaced restraint collars and untouched
// bedding sockets say "prison" before anyone speaks. A cut cable at the wall
// makes clear that the roster was erased on purpose, not lost to the flood.
function drownedCells(stage) {
  const root = new T.Group(), b = parts(stage);
  // Treat this as a pressure-rack recovered from a drowned hold: a deep
  // bulkhead, individual lock collars, service rails, and a severed census
  // lead.  The face stays empty—the people are deliberately *not* found
  // until Three Knocks—but it should never read as an abstract eight-square
  // status screen.
  b.block(ink, 0, 0, 0, 2.48, 1.54, 0.22, 0.062);
  b.block(iron, 0, 0, 0.126, 2.31, 1.37, 0.076, 0.029);
  for (const side of [-1, 1]) {
    b.block(steel, side * 1.08, 0, 0.192, 0.105, 1.28, 0.098, 0.021);
    b.rod(brass, [side * 1.18, -0.61, 0.245], [side * 1.18, 0.62, 0.245], 0.014, 0.008, 14);
  }
  for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
    const x = -0.76 + col * 0.51, y = 0.27 - row * 0.56;
    b.block(iron, x, y, 0.175, 0.465, 0.48, 0.082, 0.021);
    b.block(steel, x, y, 0.227, 0.394, 0.412, 0.026, 0.012);
    b.block(ink, x, y, 0.245, 0.337, 0.33, 0.014, 0.005);
    // Two restraint halves, not a decorative ring: the open centre remains
    // plainly unoccupied while the cameras can read a manufactured prison.
    b.rim(row ? brass : steel, x, y + 0.055, 0.265, 0.142, 0.013, undefined, PI * 0.78, 24);
    b.rim(iron, x, y - 0.098, 0.266, 0.142, 0.02, undefined, PI * 0.68, 24);
    for (const side of [-1, 1]) {
      b.block(steel, x + side * 0.164, y - 0.015, 0.276, 0.032, 0.265, 0.028, 0.008);
      b.tube(iron, x + side * 0.16, y - 0.18, 0.294, 0.03, 0.045, 0.03, front, 18);
    }
    for (let rail = 0; rail < 3; rail++)
      b.block(steel, x, y - 0.15 + rail * 0.105, 0.271, 0.267, 0.012, 0.009, 0.003);
    for (const side of [-1, 1]) for (const high of [-1, 1])
      b.tube(side > 0 && high > 0 ? brass : iron, x + side * 0.182, y + high * 0.192, 0.281, 0.024, 0.016, 0.024, front, 14);
    b.block(col === 2 && row ? signal : cyan, x + 0.151, y + 0.16, 0.294, 0.042, 0.027, 0.006, 0.002);
    b.block(silver, x - 0.135, y - 0.179, 0.291, 0.075, 0.016, 0.006, 0.002);
    b.rod(brass, [x - 0.19, y + 0.21, 0.274], [x + 0.19, y + 0.21, 0.274], 0.006, 0.003, 10);
  }
  for (const side of [-1, 1]) {
    b.hose(iron, [[side * 1.08, -0.57, 0.16], [side * 1.25, -0.14, 0.24], [side * 1.09, 0.62, 0.2]], 0.038, 20);
    b.hose(steel, [[side * 1.14, -0.49, 0.225], [side * 1.28, -0.08, 0.292], [side * 1.13, 0.56, 0.256]], 0.012, 18);
    b.rod(brass, [side * 0.94, -0.59, 0.29], [side * 1.09, 0.58, 0.29], 0.012, 0.007, 12);
  }
  b.hose(signal, [[-0.13, -0.67, 0.284], [0.01, -0.55, 0.31], [0.18, -0.64, 0.3]], 0.01, 12);
  b.build(root);
  const leak = stage.lamp(root, 0.2, -0.58, 0.24, false, 0.46);
  leak.material.color.setHex(0xff6138);
  root.rise = q => { leak.material.opacity = 0.12 + 0.74 * smooth(0.16, 0.86, q); };
  return root;
}

function weldBrace(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(iron, 0, 0, 0, 1.38, 0.83, 0.06, 0.026);
  for (let i = 0; i < 3; i++) {
    const x = -0.3 + i * 0.3;
    b.rod(steel, [x - 0.09, 0.31, 0.07], [x + 0.16, -0.31, 0.071], 0.057, 0.038, 14);
    b.rod(0xe54d2d, [x - 0.076, 0.29, 0.13], [x + 0.146, -0.28, 0.131], 0.018, 0.011, 14);
    b.rod(0xffad57, [x - 0.11, 0.33, 0.149], [x + 0.18, -0.34, 0.15], 0.006, 0.003, 12);
  }
  for (const side of [-1, 1]) {
    b.block(steel, side * 0.57, 0, 0.095, 0.16, 0.59, 0.036, 0.013);
    b.tube(brass, side * 0.57, -0.28, 0.122, 0.056, 0.042, 0.056, front, 24);
  }
  b.build(root);
  const heat = stage.lamp(root, 0, 0, 0.18, false, 0.64);
  heat.material.color.setHex(0xff5632);
  root.burn = q => { heat.material.opacity = 0.25 + 0.61 * (0.5 + 0.5 * sin(stage.t * 5 + q * 3)); };
  return root;
}

// Prop inserts live in a drowned service bay rather than against the open
// sky.  This stays behind the action (unlike the old bridge desk), so it
// supplies scale, wet metal and practical depth without ever cutting a face
// or a hand out of frame.
function floodedBulkhead(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, 0.08, 0, 4.38, 3.16, 0.22, 0.08);
  b.block(iron, 0, 0.08, 0.135, 4.14, 2.91, 0.061, 0.026);
  for (const side of [-1, 1]) {
    b.block(steel, side * 1.75, 0.1, 0.2, 0.29, 2.64, 0.095, 0.025);
    b.tube(iron, side * 1.47, -0.12, 0.23, 0.118, 2.46, 0.102, undefined, 30);
    b.rim(brass, side * 1.47, 0.61, 0.24, 0.121, 0.012, undefined, PI * 2, 28);
    b.hose(steel, [[side * 1.55, -1.1, 0.26], [side * 1.38, -0.2, 0.29], [side * 1.58, 0.86, 0.25], [side * 1.4, 1.28, 0.22]], 0.031, 22);
  }
  for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
    const x = -1.12 + col * 0.75, y = 0.83 - row * 0.72;
    b.block((row + col) % 3 ? steel : iron, x, y, 0.205, 0.58, 0.46, 0.026, 0.011);
    b.block(ink, x, y - 0.085, 0.224, 0.43, 0.19, 0.014, 0.005);
    b.block((row + col) % 4 ? iron : brass, x - 0.19, y + 0.148, 0.23, 0.16, 0.018, 0.01, 0.003);
  }
  for (let i = 0; i < 9; i++) {
    const x = -1.25 + i * 0.31;
    b.rod(i % 4 ? iron : brass, [x, -1.22, 0.25], [x + 0.13, 1.3, 0.245], 0.012, 0.007, 12);
  }
  b.build(root);
  const lamp = stage.lamp(root, -1.47, .62, .29, false, .72);
  lamp.material.color.setHex(0xff6d3e);
  root.drown = q => { lamp.material.opacity = 0.12 + 0.39 * (0.5 + 0.5 * sin(stage.t * 2.6 + q * 4)); };
  return root;
}

// The final Delta shot needs a readable fork in one frame. The two handwheels
// drive different pipes; colour supports the spoken stakes but the geometry
// carries the choice even with audio muted.
function valveManifold(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, 0, 0, 2.24, 1.12, 0.15, 0.052);
  b.block(iron, 0, 0, 0.103, 2.02, 0.94, 0.055, 0.023);
  for (const side of [-1, 1]) {
    const x = side * 0.62;
    b.tube(steel, x, 0.02, 0.16, 0.31, 0.094, 0.31, front, 40);
    b.rim(side < 0 ? cyan : signal, x, 0.02, 0.216, 0.25, 0.012, front, PI * 2, 40);
    b.rim(brass, x, 0.02, 0.23, 0.19, 0.011, front, PI * 2, 36);
    for (let i = 0; i < 8; i++) {
      const a = i * PI / 4;
      b.rod(steel, [x, 0.02, 0.228], [x + .2 * cos(a), .02 + .2 * sin(a), .23], 0.013, 0.008, 10);
    }
    b.hose(side < 0 ? cyan : signal, [[x, -0.28, 0.14], [side * 0.92, -0.43, 0.18], [side * 1.02, -0.65, 0.09]], 0.034, 16);
    b.block(side < 0 ? cyan : signal, side * .95, -0.66, .124, .17, .06, .014, .006);
  }
  b.tube(brass, 0, 0.03, 0.22, 0.096, 0.13, 0.096, front, 28);
  b.rod(silver, [0, .03, .27], [0, .47, .27], .028, .017, 14);
  b.block(gold, 0, .49, .27, .26, .07, .04, .011);
  b.build(root);
  const oxygen = stage.lamp(root, -.62, .02, .25, false, .54), thrust = stage.lamp(root, .62, .02, .25, false, .54);
  oxygen.material.color.setHex(0x51eaff); thrust.material.color.setHex(0xff5935);
  root.turn = q => {
    oxygen.material.opacity = .22 + .67 * (1 - q);
    thrust.material.opacity = .22 + .67 * q;
  };
  return root;
}

// Delta's refinery is a machine with two mutually exclusive output trunks:
// blue emergency oxygen on one side, hot thrust feed on the other.
function refinery(stage) {
  const root = new T.Group(), b = parts(stage);
  b.tube(ink, 0, 0, 0, 0.43, 1.91, 0.38, null, 52);
  b.tube(steel, 0, 0.03, 0, 0.37, 1.67, 0.34, null, 48);
  for (let j = 0; j < 6; j++) {
    const y = -0.68 + j * 0.26;
    b.rim(j === 3 ? brass : iron, 0, y, 0, 0.39 - j * 0.009, 0.018, [PI / 2, 0, 0], PI * 2, 48);
  }
  for (const side of [-1, 1]) {
    b.rod(steel, [side * 0.23, -0.36, 0], [side * 0.82, -0.68, 0.19], 0.053, 0.034, 20);
    b.rod(iron, [side * 0.29, 0.24, 0], [side * 0.92, 0.55, 0.14], 0.071, 0.049, 20);
    b.hose(side < 0 ? cyan : signal, [[side * 0.22, -0.16, 0.08], [side * 0.62, -0.16, 0.19], [side * 0.99, -0.51, 0.15]], 0.024, 18);
    b.tube(side < 0 ? cyan : brass, side * 1.02, -0.54, 0.15, 0.113, 0.077, 0.113, [0, 0, PI / 2], 32);
    b.block(steel, side * 0.93, 0.51, 0.15, 0.18, 0.17, 0.23, 0.024);
    b.block(side < 0 ? cyan : signal, side * 0.93, 0.51, 0.278, 0.092, 0.052, 0.006, 0.004);
  }
  for (let i = 0; i < 12; i++) {
    const a = (PI * 2 * i) / 12;
    b.block(i % 4 ? iron : gold, 0.41 * cos(a), 0.61, 0.41 * sin(a), 0.072, 0.09, 0.029, 0.008, [0, -a, 0]);
  }
  b.build(root);
  const oxygen = stage.lamp(root, -1.01, -0.54, 0.265, false, 0.71), thrust = stage.lamp(root, 1.01, -0.54, 0.265, false, 0.71);
  oxygen.material.color.setHex(0x4eeaff); thrust.material.color.setHex(0xff5d2e);
  root.flow = q => {
    const bias = 0.5 + 0.5 * sin(q * PI);
    oxygen.material.opacity = 0.24 + 0.61 * (1 - bias);
    thrust.material.opacity = 0.24 + 0.61 * bias;
  };
  return root;
}

// This is the physical root of the Choir's authority. It has a shielded data
// spine, real couplers and a travelling packet of light—not magic holograms.
function predictionCable(stage) {
  const root = new T.Group(), b = parts(stage);
  // A real armoured trunk, not a row of upright tubes.  It visibly runs
  // between two gate-side couplers, and each clamp holds a layered bundle
  // with fibre, power and command cores.  That gives the severing shot a
  // physical target and makes its travelling packet easy to follow.
  b.block(ink, 0, -0.42, -0.03, 2.56, 0.48, 0.35, 0.052);
  b.block(iron, 0, -0.43, 0.16, 2.33, 0.31, 0.048, 0.019);
  const main = [[-1.12, -0.08, 0.08], [-0.73, 0.01, 0.15], [-0.24, -0.04, 0.18], [0.29, 0.08, 0.16], [0.79, 0.01, 0.14], [1.13, 0.14, 0.08]];
  b.hose(ink, main, 0.104, 38);
  b.hose(steel, main, 0.077, 38);
  b.hose(iron, main, 0.055, 38);
  b.hose(cyan, main.map(([x, y, z]) => [x, y + 0.063, z + 0.056]), 0.012, 38);
  b.hose(brass, main.map(([x, y, z]) => [x, y - 0.06, z + 0.061]), 0.009, 38);
  for (let i = 0; i < 9; i++) {
    const f = i / 8, x = -0.98 + 1.96 * f, y = -0.03 + 0.075 * sin(f * PI * 2.2), z = 0.168;
    b.rim(i % 3 ? steel : brass, x, y, z, 0.118, 0.018, [0, PI / 2, 0], PI * 2, 28);
    b.rim(iron, x, y, z, 0.096, 0.009, [0, PI / 2, 0], PI * 2, 24);
    b.block(ink, x, y + 0.13, z, 0.05, 0.083, 0.075, 0.012);
  }
  for (const side of [-1, 1]) {
    b.block(steel, side * 1.28, 0.08, 0.04, 0.27, 0.43, 0.29, 0.036);
    b.block(ink, side * 1.28, 0.08, 0.201, 0.17, 0.25, 0.028, 0.011);
    b.tube(brass, side * 1.12, 0.11, 0.09, 0.126, 0.088, 0.126, [0, PI / 2, 0], 32);
    b.rim(gold, side * 1.16, 0.12, 0.215, 0.067, 0.006, front, PI * 2, 22);
    b.hose(iron, [[side * 1.16, 0.18, 0.07], [side * 1.33, 0.42, 0.18], [side * 1.19, 0.57, 0.11]], 0.032, 18);
    b.hose(steel, [[side * 1.09, -0.04, 0.15], [side * 1.31, -0.17, 0.25], [side * 1.2, -0.36, 0.17]], 0.018, 16);
  }
  b.build(root);
  const packet = stage.lamp(root, -1.02, -0.055, 0.27, false, 0.63);
  packet.material.color.setHex(0x7ff5ff);
  root.signal = q => {
    const f = smooth(0.06, 0.93, q);
    packet.position.x = -1.02 + 2.04 * f;
    packet.position.y = -0.055 + 0.11 * sin(f * PI * 2.2);
    packet.material.opacity = 0.15 + 0.77 * smooth(0.12, 0.42, q) * (1 - smooth(0.75, 0.99, q));
  };
  return root;
}

function breathingPair(stage) {
  const root = new T.Group(), b = parts(stage);
  // These are two spent breathing masks clipped to the same regulator after
  // a pilot shares one line with a prisoner.  The asymmetric filter cans and
  // hanging umbilicals keep them readable as equipment rather than faces.
  b.block(ink, 0, -0.37, 0.02, 0.45, 0.18, 0.24, 0.045);
  b.tube(iron, 0, -0.29, 0.15, 0.106, 0.15, 0.106, front, 30);
  b.rim(brass, 0, -0.29, 0.242, 0.08, 0.009, front, PI * 2, 28);
  for (const side of [-1, 1]) {
    const x = side * 0.34, y = side * 0.026;
    b.block(iron, x, y, 0.055, 0.245, 0.34, 0.118, 0.046, [0, 0, side * 0.11]);
    b.block(steel, x, y + 0.028, 0.126, 0.188, 0.255, 0.024, 0.021, [0, 0, side * 0.11]);
    b.block(ink, x, y + 0.014, 0.148, 0.132, 0.186, 0.015, 0.009, [0, 0, side * 0.11]);
    b.rim(steel, x, y + 0.02, 0.164, 0.104, 0.013, undefined, PI * 2, 30);
    b.rim(silver, x, y + 0.02, 0.17, 0.076, 0.004, undefined, PI * 2, 26);
    // A cheek filter and five protective ribs mark these as respirators.
    b.tube(iron, x + side * 0.102, y - 0.04, 0.17, 0.055, 0.071, 0.05, [0, PI / 2, 0], 26);
    b.rim(brass, x + side * 0.145, y - 0.04, 0.17, 0.043, 0.006, [0, PI / 2, 0], PI * 2, 22);
    for (let i = 0; i < 5; i++) b.block(i === 2 ? cyan : steel, x, y - 0.069 + i * 0.034, 0.183, 0.118, 0.008, 0.006, 0.002, [0, 0, side * 0.11]);
    b.hose(iron, [[x + side * .09, y - .11, .08], [x + side * .23, -.16, .09], [side * .13, -.29, .13]], .019, 16);
    b.hose(silver, [[x - side * .085, y + .13, .12], [x - side * .17, .22, .08], [side * .07, .28, .05]], .008, 14);
    b.rod(brass, [x - side * .086, y - .13, .145], [x - side * .12, y + .12, .145], .006, .003, 10);
  }
  b.hose(cyan, [[-.34, -.22, .125], [0, -.34, .21], [.34, -.22, .125]], .018, 26);
  b.build(root);
  const pulse = stage.lamp(root, 0, -0.34, 0.257, false, 0.55);
  pulse.material.color.setHex(0x4fe9ff);
  root.breathe = q => { pulse.material.opacity = 0.2 + 0.7 * (0.5 + 0.5 * sin(stage.t * 3.2 + q * 4)); };
  return root;
}

function tacticalVerdict(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, 0, 0, 1.32, 0.73, 0.08, 0.04);
  b.block(steel, 0, 0, 0.055, 1.17, 0.58, 0.018, 0.012);
  for (let i = 0; i < 8; i++) {
    const y = 0.2 - i * 0.065;
    b.block(i === 3 || i === 6 ? signal : cyan, -0.37, y, 0.076, 0.26, 0.016, 0.006, 0.003);
    b.block(iron, 0.11, y, 0.077, 0.54, 0.011, 0.005, 0.002);
    b.block(i === 3 || i === 6 ? brass : steel, 0.45, y, 0.078, 0.08, 0.028, 0.007, 0.002);
  }
  b.tube(brass, -0.54, 0.225, 0.094, 0.053, 0.043, 0.053, front, 20);
  b.tube(brass, -0.54, -0.225, 0.094, 0.053, 0.043, 0.053, front, 20);
  b.build(root);
  const cursor = stage.lamp(root, -0.43, 0.2, 0.106, false, 0.42);
  cursor.material.color.setHex(0xff553f);
  root.predict = q => {
    cursor.position.y = 0.2 - 0.39 * smooth(0.08, 0.92, q);
    cursor.material.opacity = 0.25 + 0.68 * smooth(0.08, 0.32, q);
  };
  return root;
}

function cells(stage) {
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const row = (i >> 1) - 1.5;
    const cell = stage.put('u-cell-' + i, porthole, side * 0.78, -0.12 + row * 0.31, -0.84 - Math.abs(row) * 0.13, 0.31, side * 0.2, 0, side * 0.14);
    cell.rotation.y += side * 0.23;
  }
}

function commandTable(stage, set, q, green = false) {
  set.desk('lamps');
  stage.put('u-memory', () => tacticalMemory(stage, green), 0.16, -0.36, 0.21, 0.79, -0.02, -0.42).play(stage.t);
  stage.put('u-wire', wireRun, -0.72, -0.49, 0.49, 0.69, -0.41, 0.08).pulse?.(stage.t, q);
}

// Unlike the older bridge helper, this wall sits behind the performer rather
// than between the lens and the performer. It keeps the close-ups human-scale
// (in this world: machine-scale) while retaining a live command environment.
function briefingWall(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, 0.19, 0, 3.76, 2.44, 0.14, 0.08);
  for (const side of [-1, 1]) {
    b.block(iron, side * 1.42, 0.22, 0.104, 0.48, 2.13, 0.12, 0.035);
    b.rod(steel, [side * 1.58, -0.78, 0.17], [side * 1.58, 1.11, 0.17], 0.031, 0.022, 20);
    b.hose(brass, [[side * 1.12, -0.81, 0.16], [side * 1.31, -0.2, 0.23], [side * 1.2, 0.75, 0.16]], 0.019, 16);
  }
  for (let row = 0; row < 3; row++) for (let col = 0; col < 5; col++) {
    const x = -0.96 + col * 0.48, y = 0.75 - row * 0.44;
    b.block(row === 1 && col === 2 ? cyan : steel, x, y, 0.091, 0.31, 0.17, 0.014, 0.009);
    b.block(iron, x, y - 0.12, 0.112, 0.24, 0.036, 0.018, 0.005);
  }
  b.build(root);
  return root;
}

function clearBriefing(stage, set, role, q, accent = 0x8edff4) {
  inside(stage, accent);
  stage.put('u-brief-wall', briefingWall, 0, -0.08, -2.22);
  const pose = {
    vale: [-0.09, 0.18, 0.09, 0.28],
    voss: [0.13, 0.06, 0.08, 0.28],
    ana: [-0.13, 0.1, 0.09, 0.34],
    sen: [-0.07, 0.07, 0.05, 0.31],
  }[role] ?? [0, 0.05, 0.04, 0.26];
  set.crew(role, 0.037, -0.9, -1.67, -0.12, pose[0] + q * pose[1], pose[2], pose[3], 0.045);
  // Proven coverage from the Three Knocks rescue: the eye line targets the
  // head, not the desk lip. This is deliberately stable under seeking.
  stage.travel(
    [0.98, 0.66, -0.73, 0.12, 0.667, -1.59, 0.023, 27],
    [0.14, 0.561, -0.82, 0.047, 0.671, -1.67, -0.019, 28],
  );
}

function propFrame(stage, from = [1.18, 0.55, 2.05, 0, -0.05, -0.55, -0.02, 36], to = [-0.46, 0.38, 1.42, 0, -0.04, -0.55, 0.015, 34]) {
  stage.travel(from, to);
}

function riverbank(stage, set, q) {
  set.harbor('storm', -0.16);
  set.pier(0, -0.11, -0.13, 1.3, 0.04);
  stage.put('u-banklock', spillway, 0.76, 0.29, -1.19, 0.52, -0.05).jam(q);
  stage.put('u-landing-skiff', skiff, -0.16 + 0.34 * q, 0.13 + 0.04 * sin(stage.t), -0.05 + 0.12 * q, 0.49, -0.53 + 0.21 * q, 0.09, -0.15);
  stage.particles(true);
}

export function direct(stage, set, shot, s) {
  const { t, q, put, travel, light } = stage;
  const { harbor, pier, desk, crew, reconstruction, screen, orbit: orbital } = set;
  switch (shot) {
    // M7: a physical duplicate is the proof that the gate did not merely
    // throw the Ninth off course. Each successive angle makes the same fact
    // less deniable before the player has to claim both banks.
    case 'u7-void':
      orbit(stage, set);
      put('u7-shards', debrisField, 0, -0.14, 0, 0.91).tumble(t);
      put('u7-flag-wreck', st => ghost(st, true, 1), -.2,.07,-2.74,1.9,1.23+.12*q,.13,-.32+.05*q);
      stage.light(0xffe3bf,3.64,2.6,-.44,.8,.34);
      put('u7-registry', registryPlate,-.28,-.12,-2.12,.19,-.07,.13,-.14).read(q);
      put('u7-mark-light', st => {
        const root = new T.Group();
        st.lamp(root,0,0,0,true,.21).material.color.setHex(0xffa34b);
        return root;
      },-.28,-.118,-2.04);
      put('u7-moon', moon, 9.38, 5.76, -34, 9.3).signal(0.2);
      put('u7-probe',skiff,-1.21+q*1.65,-.73+.55*q,-.8-q*.87,.64-.21*q,.41,.13,.04);
      travel([1.4, 1.1, 3.47, -0.14, .19, -2.15, -0.03, 36], [.47, -.17, -.35, -.25, -.075, -2.12, -.05, 39]);
      break;
    case 'u7-mark':
      orbit(stage, set);
      put('u7-flag-wreck', st => ghost(st, true, 1), 0.21,-.19,-1.75,3.91,1.21,.46,-.1);
      put('u7-registry', registryPlate, -0.1, 0.12, -0.46, 1.08, -0.04, 0.08).read(q);
      put('u7-probe', skiff, .98 - q * .11, .16, .13, .64, -.61, .1, -.24);
      travel([.96,.52,1.08,.23,.08,-.49,-.12,35],[.14,.22,.73,-.17,.1,-.47,.03,26]);
      stage.focus(1.57-.43*q, 1.81);
      break;
    case 'u7-scar': {
      orbit(stage, set);
      capital(stage, 'u7-scar-hull', 0.86, -0.09, -2.21, 1.3, 0.59, 0.19, -0.16);
      put('u7-scar-witness', hullWitness, -0.02, 0.05, -0.23, 1.05, -0.05, 0.01).scars(q);
      put('u7-scar-tag', registryPlate, -0.68, -0.32, 0.11, 0.31, 0.16, -0.04).read(0.7 + q * 0.3);
      const glove = put('u7-scar-glove', diveGlove, 0.62, -0.49 + 0.1 * q, 0.33, 1.31, PI - 0.16, -0.18, -0.12);
      glove.grip(0.21 + 0.41 * q, -0.12 * q);
      travel([0.26, 0.18, 1.45, -0.03, 0.03, -0.23, -0.02, 34], [-0.25, 0.21, 1.24, -0.01, 0.035, 0, 0.03, 34]);
      stage.focus(1.0, 1.25);
      break;
    }
    case 'u7-count':
      orbit(stage, set);
      // Six hulls seen through parallax. All carry the same wounds.
      for(let i=0;i<6;i++) {
        const x=(i%3-1)*3.14, y=i<3?.88:-.93;
        put('u7-six-'+i, st=>ghost(st,false,1), x+.31*y,y+.079*sin(i+t*.54),-3.53+.44*cos(i),
          1.21,1.24+.09*i,.14*sin(i),.1*i-.19);
      }
      put('u7-count-shards', debrisField, 0, -0.33, -1.51, 0.78).tumble(t);
      put('u7-moon',moon,10.83,5.46,-34,7.86).signal(.18);
      travel([2.07, 1.27, 5.42, 0, 0.02, -3.53, -0.074, 39], [-1.65, -.14, 3.84, 0, 0.02, -3.53, 0.059, 41]);
      break;
    case 'u7-grave':
      orbit(stage,set);
      set.desk();
      stage.light(0xf5bc8b,2.04,1.57,-.91,.29,-.28);
      stage.fill.intensity=.17;
      crew('voss', .04,-.9,-1.67,-.17,-.41+.63*q,.19-.21*q,.38,.05);
      travel([.81,.68,-.77,.078,.71,-1.6,.04,26],[.14,.715,-.936,.038,.72,-1.64,-.021,22]);
      break;
    case 'u7-record':
      orbit(stage,set);
      for(let i=0;i<6;i++) put('u7-six-'+i, st=>ghost(st,false,1), i%2?-2.28:2.28,.59*sin(i),-3.75*Math.floor(i/2)-q*1.37,
        1.27,1.84,-.17+.036*i,.15*i-.45);
      put('u7-shards',debrisField).tumble(t+5);
      put('u7-probe',skiff,.61-.91*q,.18-.23*q,.63-4.66*q,.8,1.29,.075,-.34+.8*q);
      travel([.58,.18,2.1,0,.17,-1.34,.09,51],[-.84,.37,-.89,-.46,.08,-4.69,-.18,47]);
      break;
    case 'u7-landing':
      set.harbor('storm',-.16);
      stage.particles(true);
      put('u7-probe',skiff,-.66+1.59*q,2.42-1.26*q,-3.9+3.85*q,1.62,.5,-.21+.18*q,-.26+.3*q);
      stage.ship(1,t,-1.7,3.2-q*.46,-9.64,7.44,1.44,.055,-.08);
      travel([-2.51,.93,3.89,-.78,2.37,-2.83,.102,39],[2.43,1.03,2.3,.84,1.11,.23,-.053,34]);
      break;
    case 'u7-order':
      set.harbor('storm',-.16);
      stage.particles(true);
      put('u7-probe',skiff,-1.6,.67,-2.44,3.3,.41,.12,-.16);
      stage.light(0xffcc91,2.03,2.18,-.84,.34,.06);
      crew('vale',.044,-.9,-.91,-.09,.45-.69*q,.16-.19*q,.14+.53*q,.04);
      travel([-.69,.64,.23,-.09,.6,-.89,.04,32],[-.16,.74,-.03,.05,.734,-.86,-.012,27]);
      break;

    // M8: no prisoner is revealed here. The evidence is an empty facility,
    // deleted records and water deliberately sent down to erase both.
    case 'u8-flood':
      inside(stage, 0x65c7df);
      put('u-service-bulkhead', floodedBulkhead, 0, 0.02, -1.76, 1.02).drown(q);
      put('u8-flood-cells', drownedCells, -0.05, -0.03, -0.88, 0.94).rise(q);
      put('u8-flood-water', flood, 0, -0.42, -0.18, 1.53).flow(t, 0.21, 0.6 + q * 0.34);
      put('u8-flood-drops', drops, 0.04, 0.61, -0.22, 1.41).drift(t, 1.2);
      propFrame(stage, [1.37, 0.72, 2.43, 0, -0.05, -0.87, -0.02, 38], [-0.69, 0.48, 1.66, 0, -0.04, -0.88, 0.02, 35]);
      break;
    case 'u8-cells':
      inside(stage, 0x75cfee);
      put('u-service-bulkhead', floodedBulkhead, 0, 0.02, -1.77, 1.02).drown(q);
      put('u8-cellbank', drownedCells, -0.12, -0.05, -0.93, 0.93).rise(q);
      put('u8-cell-gate', spillway, 0.87, -0.3, -0.8, 0.39, -0.14).jam(0.3);
      put('u8-cell-drops', drops, 0.02, 0.53, -0.26, 1.56).drift(t, 0.76);
      propFrame(stage, [1.46, 0.74, 2.52, -0.04, -0.04, -0.88, -0.03, 39], [-0.78, 0.49, 1.7, -0.08, -0.03, -0.9, 0.01, 36]);
      break;
    case 'u8-pumps':
      inside(stage, 0x54bbdc);
      put('u-service-bulkhead', floodedBulkhead, 0, 0.02, -1.76, 1.02).drown(q);
      put('u8-pump-cells', drownedCells, -0.57, -0.03, -0.82, 0.56).rise(q);
      put('u8-pump-gate', spillway, 0.48, -0.14, -0.79, 0.69, -0.03).jam(1 - q * 0.3);
      put('u8-pump-flood', flood, 0.12, -0.49, -0.27, 1.35).flow(t, 0.16, 0.43 + q * 0.52);
      put('u8-pump-drops', drops, 0.21, 0.61, -0.27, 1.53).drift(t, 1.42);
      crew('sen', -0.5, -0.9, -1.2, 0.36, 0.11, 0.02, 0.28, 0.04);
      propFrame(stage, [1.49, 0.71, 2.5, 0.02, -0.05, -0.78, -0.04, 39], [-0.67, 0.48, 1.64, -0.08, -0.05, -0.78, 0.02, 36]);
      break;
    case 'u8-ways':
      clearBriefing(stage, set, 'vale', q, 0x72d9ee);
      put('u8-ways-map', tacticalVerdict, -1.06, 0.15, -2.01, 0.33, -0.05, -0.03).predict(q);
      break;
    case 'u8-welds': {
      inside(stage, 0x73cae6);
      put('u-service-bulkhead', floodedBulkhead, 0, 0.02, -1.67, 1.02).drown(q);
      const gate = put('u8-weld-gate', spillway, -0.02, -0.1, -0.46, 1.08);
      gate.jam(0.2);
      put('u8-weld-brace', weldBrace, -0.02, -0.12, 0.08, 1.03).burn(q);
      const glove = put('u8-weld-glove', diveGlove, 0.52, -0.46 + q * 0.1, 0.29, 1.37, PI - 0.03, -0.12, -0.18);
      glove.grip(0.06 + q * 0.7, -0.17 * q);
      gate.rotation.z = -0.013 * sin(t * 12);
      propFrame(stage, [0.83, 0.38, 1.77, 0, -0.05, -0.45, -0.02, 36], [-0.35, 0.25, 1.2, 0, -0.06, -0.43, 0.03, 33]);
      stage.focus(1.33, 1.24);
      break;
    }
    case 'u8-locks':
      clearBriefing(stage, set, 'sen', q, 0x6ecce8);
      put('u8-locks-gate', spillway, -1.04, -0.14, -2.07, 0.34, 0.06).jam(q);
      put('u8-locks-sparks', drops, -1.0, 0.23, -1.87, 0.31).drift(t, 0.71);
      break;
    case 'u8-order':
      clearBriefing(stage, set, 'vale', q, 0x93dbf7);
      put('u8-order-gate', spillway, -1.05, -0.14, -2.07, 0.34, 0.06).jam(0.72);
      break;

    // M10: this is not a vague "resource choice." The audience sees a
    // single plant route power to breathable air or enough thrust to shield
    // the carriers. The player is left with the valves, not a solved moral.
    case 'u10-mask':
      inside(stage, 0x84d8ed);
      put('u-service-bulkhead', floodedBulkhead, 0, 0.02, -1.57, 1.02).drown(q);
      put('u10-pair', breathingPair, 0.03, -0.16, -0.48, 0.91, 0.05).breathe(q);
      put('u10-ring', weddingBand, -0.27, -0.38, -0.17, 0.46, -0.08, -PI / 2).roll?.(t, q);
      put('u10-water', drops, 0.42, 0.45, -0.25, 0.91).drift(t, 0.49);
      propFrame(stage, [0.88, 0.35, 1.67, 0, -0.16, -0.48, -0.04, 35], [-0.29, 0.2, 1.15, 0.01, -0.17, -0.47, 0.01, 32]);
      stage.focus(1.55, 1.3);
      break;
    case 'u10-share':
      clearBriefing(stage, set, 'voss', q, 0x92dff1);
      put('u10-share-pair', breathingPair, -1.08, 0.18, -2.04, 0.34, 0.08).breathe(q);
      put('u10-share-ring', weddingBand, -0.89, -0.06, -1.88, 0.21, -0.16, -PI / 2).roll?.(t, q);
      break;
    case 'u10-route':
      clearBriefing(stage, set, 'sen', q, 0x75cce6);
      put('u10-refinery', refinery, -1.08, 0.16, -2.02, 0.32, 0.03).flow(q);
      put('u10-scan', scanner, 1.05, 0.2, -2.02, 0.22, -0.15, -0.08).scan(t);
      break;
    case 'u10-shelters':
      clearBriefing(stage, set, 'ana', q, 0x62c4e6);
      put('u10-shelter-plant', refinery, -1.05, 0.14, -2.03, 0.3, -0.28).flow(1 - q);
      put('u10-shelter-clock', tacticalVerdict, 1.04, 0.18, -2.0, 0.25, -0.18, -0.06).predict(q);
      break;
    case 'u10-fleet':
      orbit(stage, set, false);
      put('u10-debris', debrisField, 0, -0.12, 0, 0.61).tumble(t);
      capital(stage, 'u10-carrier', -0.13, 0.21, -2.69, 1.64, -0.08, 0.05, -0.1, false);
      capital(stage, 'u10-damaged', 1.46, -0.4 + 0.08 * sin(t), -1.15, 0.72, 0.61, 0.12, 0.17, true);
      put('u10-skiff', skiff, -0.62 + q * 0.49, 0.13, 0.19, 0.83, 0.28, 0.02, -0.12);
      travel([1.16, 0.63, 2.25, 0, 0.07, -2.01, -0.04, 38], [-0.58, 0.46, 1.4, 0.04, 0.04, -1.98, 0.02, 37]);
      break;
    case 'u10-choice':
      clearBriefing(stage, set, 'voss', q, 0x8edff4);
      put('u10-choice-plant', refinery, -1.06, 0.14, -2.02, 0.29, -0.28).flow(q);
      put('u10-choice-map', tacticalVerdict, 1.04, 0.18, -2.0, 0.25, -0.18, -0.06).predict(q);
      break;
    case 'u10-valves': {
      inside(stage, 0x7cd5ee);
      put('u-service-bulkhead', floodedBulkhead, 0, 0.02, -1.68, 1.02).drown(q);
      const plant = put('u10-valve-plant', valveManifold, 0.03, -0.08, -0.57, 0.91, 0.02);
      plant.turn(q);
      const glove = put('u10-valve-glove', diveGlove, 0.5 + q * 0.06, -0.43, 0.22 - q * 0.06, 1.29, PI - 0.13, -0.16, 0.14);
      glove.grip(0.19 + q * 0.65, -0.18 * q);
      propFrame(stage, [0.92, 0.38, 1.84, 0, -0.11, -0.54, -0.03, 36], [-0.34, 0.22, 1.25, 0, -0.12, -0.54, 0.02, 33]);
      stage.focus(1.53, 1.22);
      break;
    }

    // M11 turns the abstract threat into a cable that can be followed,
    // read, and eventually cut. The target screen never creates a future—it
    // merely shows what the Choir has already been instructed to attempt.
    case 'u11-cable':
      inside(stage, 0x82d7f1);
      put('u-service-bulkhead', floodedBulkhead, 0, 0.02, -1.68, 1.02).drown(q);
      put('u11-cable', predictionCable, 0, -0.12, -0.56, 0.69).signal(q);
      put('u11-port', porthole, -0.88, 0.11, -0.47, 0.32, -0.32);
      propFrame(stage, [1.25, 0.62, 2.25, 0, -0.1, -0.56, -0.04, 38], [-0.58, 0.38, 1.58, 0, -0.1, -0.55, 0.01, 35]);
      break;
    case 'u11-route':
      clearBriefing(stage, set, 'ana', q, 0x73d0ee);
      put('u11-route-cable', predictionCable, -1.08, 0.17, -2.04, 0.31).signal(q);
      put('u11-route-wire', wireRun, 1.04, 0.18, -2.02, 0.24, -0.14, 0.08).pulse?.(t, q);
      break;
    case 'u11-carth':
      clearBriefing(stage, set, 'vale', q, 0x87d9ef);
      put('u11-carth-cable', predictionCable, -1.05, 0.16, -2.04, 0.3, -0.22).signal(q);
      put('u11-carth-board', tacticalVerdict, 1.05, 0.18, -2.0, 0.25, -0.2, -0.05).predict(q);
      break;
    case 'u11-future':
      clearBriefing(stage, set, 'sen', q, 0x7fd2ec);
      put('u11-future-board', tacticalVerdict, -1.05, 0.19, -2.0, 0.28, 0, -0.03).predict(q);
      put('u11-future-cable', predictionCable, 1.08, 0.14, -2.03, 0.24, -0.16).signal(q);
      break;
    case 'u11-voss':
      clearBriefing(stage, set, 'voss', q, 0x88d8f0);
      put('u11-voss-board', tacticalVerdict, -1.04, 0.18, -2.0, 0.27, -0.02, -0.03).predict(0.54 + q * 0.45);
      break;
    case 'u11-name':
      clearBriefing(stage, set, 'vale', q, 0x9ce3f8);
      put('u11-name-board', tacticalVerdict, -1.04, 0.18, -2.0, 0.27, 0, -0.03).predict(0.68 + q * 0.28);
      put('u11-name-cable', predictionCable, 1.08, 0.14, -2.03, 0.23, -0.18).signal(q);
      break;
    case 'u11-sever': {
      inside(stage, 0xa8e9fc);
      put('u-service-bulkhead', floodedBulkhead, 0, 0.02, -1.68, 1.02).drown(q);
      const cable = put('u11-sever-cable', predictionCable, 0, -0.12, -0.54, 0.78);
      cable.signal(1 - q);
      const glove = put('u11-sever-glove', diveGlove, 0.52, -0.43 + q * 0.12, 0.23 - q * 0.08, 1.31, PI - 0.04, -0.13, -0.06);
      glove.grip(0.2 + q * 0.73, -0.19 * q);
      put('u11-sever-drops', drops, -0.23, 0.36, -0.15, 0.76).drift(t, 0.58 + q);
      propFrame(stage, [0.95, 0.4, 1.89, 0, -0.1, -0.53, -0.03, 36], [-0.36, 0.23, 1.29, 0, -0.12, -0.53, 0.02, 33]);
      stage.focus(1.52, 1.2);
      break;
    }
    default:
      orbit(stage, set);
      travel([0.6, 0.4, 1.6, 0, 0, 0, 0, 36], [-0.6, 0.3, 1.4, 0, 0, 0, 0, 36]);
  }
}
