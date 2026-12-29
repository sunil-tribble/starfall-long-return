import {
  parts,
  group,
  hands,
  tau,
  smooth,
  seeded,
  ink,
  iron,
  steel,
  silver,
  cream,
  brass,
  gold,
  cyan,
  signal,
} from './workshop.js';
import { dreadnought } from './fleet-foundry.js';
import { skiff, moon } from './orrery.js';
import { gauntlet, mina } from './crew.js';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;
const vertical = [PI / 2, 0, 0];

// The final acts need machinery with a visible job.  These assemblies are
// deliberately built in nested pressure layers: hull, lock, conductor, then
// light.  A decision can therefore be photographed as an action, not a UI.
function envoyRelay(stage) {
  const root = new T.Group(), b = parts(stage), rng = seeded(231);
  b.tube(ink, 0, 0.52, 0, 0.86, 0.98, 0.74, null, 40);
  b.tube(iron, 0, 0.73, 0, 0.76, 0.68, 0.68, null, 40);
  b.rim(silver, 0, 0.38, 0, 0.86, 0.045);
  b.rim(cyan, 0, 1.09, 0, 0.61, 0.016);
  for (let i = 0; i < 48; i++) {
    const a = (tau * i) / 48;
    b.block(i % 7 ? steel : cyan, 0.78 * cos(a), 0.72, 0.78 * sin(a), 0.06, 0.16, 0.038, 0.011, [0, -a, 0]);
  }
  for (const side of hands) {
    b.rod(iron, [side * 0.64, 0.67, -0.12], [side * 1.34, 1.81, -0.42], 0.072, 0.046, 11);
    b.rod(steel, [side * 0.72, 0.75, 0.16], [side * 1.48, 1.72, 0.48], 0.041, 0.024, 10);
    b.hose(ink, [[side * 0.55, 0.76, 0.14], [side * 1.12, 1.43, -0.14], [side * 1.42, 1.77, 0.42]], 0.029, 14);
  }
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24;
    b.tube(i % 5 ? iron : brass, 0.48 * cos(a), 1.22 + rng() * 0.18, 0.48 * sin(a), 0.035, 0.22, 0.024, [0, a, 0], 12);
  }
  b.dome(cyan, 0, 1.35, 0, 0.39, 0.14, 0.39);
  b.rim(gold, 0, 1.37, 0, 0.42, 0.015, vertical);
  b.build(root);
  root.transmit = (t, q, hostile = false) => {
    root.rotation.y = 0.12 * sin(t * 0.33);
    root.children[0].rotation.y = (hostile ? -1 : 1) * (0.24 + q * 1.3) * t;
  };
  return root;
}

function detentionArray(stage) {
  const root = new T.Group(), b = parts(stage);
  b.block(ink, 0, 0.71, 0, 5.92, 1.61, 0.56, 0.14);
  b.block(iron, 0, 1.52, 0.27, 5.78, 0.11, 0.09, 0.024);
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.14;
    b.block(steel, x, 0.76, 0.31, 0.91, 1.27, 0.06, 0.035);
    b.rim(i === 2 ? signal : cyan, x, 1.24, 0.36, 0.29, 0.014, vertical);
    b.tube(iron, x, 0.43, 0.34, 0.12, 0.56, 0.09);
    b.tube(i === 2 ? signal : gold, x, 0.47, 0.38, 0.073, 0.08, 0.067);
    for (const side of hands) b.rod(silver, [x + side * 0.34, 0.26, 0.12], [x + side * 0.34, 1.42, 0.12], 0.018, 0.013, 7);
  }
  b.build(root);
  root.lock = (q) => { root.rotation.y = 0.055 * sin(q * PI); };
  return root;
}

function houseArray(stage) {
  const root = new T.Group(), b = parts(stage), nodes = [];
  b.block(ink, 0, 0.06, 0, 7.2, 0.12, 1.52, 0.055);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.52, y = 0.22 + 0.17 * ((i + 1) % 3);
    b.tube(iron, x, y, 0, 0.113, 0.31, 0.092, null, 16);
    b.rim(i % 3 ? cyan : gold, x, y + 0.172, 0, 0.086, 0.011, vertical);
    b.block(steel, x, y + 0.35, -0.04, 0.16, 0.23, 0.08, 0.012, [0, 0.17 * (i % 2 ? 1 : -1), 0]);
    nodes.push(x);
  }
  b.build(root);
  root.vote = (t, q, united) => {
    root.children[0].rotation.y = 0.025 * sin(t * 1.9);
    root.position.y = 0.014 * sin(t * 2.7);
    root.userData.live = Math.floor((united ? 13 : 7) * smooth(0.08, 0.77, q));
  };
  return root;
}

function memoryKey(stage) {
  const root = new T.Group(), b = parts(stage);
  b.tube(ink, 0, 0.22, 0, 0.31, 0.44, 0.27, null, 32);
  b.tube(steel, 0, 0.32, 0, 0.248, 0.51, 0.219, null, 32);
  b.rim(brass, 0, 0.12, 0, 0.286, 0.021);
  b.rim(cyan, 0, 0.55, 0, 0.231, 0.016);
  for (const side of hands) {
    b.rod(iron, [side * 0.23, 0.19, 0], [side * 0.49, 0.76, -0.08], 0.039, 0.022, 8);
    b.hose(ink, [[side * 0.18, 0.36, 0.19], [side * 0.4, 0.58, 0.13], [side * 0.53, 0.7, -0.06]], 0.016, 10);
  }
  for (let i = 0; i < 18; i++) {
    const a = (tau * i) / 18;
    b.block(i % 4 ? silver : gold, 0.273 * cos(a), 0.46, 0.273 * sin(a), 0.026, 0.073, 0.017, 0.004, [0, -a, 0]);
  }
  b.dome(cyan, 0, 0.58, 0, 0.125, 0.07, 0.125);
  b.build(root);
  root.remember = (t, q) => { root.rotation.y = 0.42 * sin(t * 0.37) + q * 0.72; };
  return root;
}

function accordGate(stage) {
  const root = new T.Group(), rings = [];
  const radii = [2.56, 2.06, 1.53];
  radii.forEach((r, k) => {
    const ring = group(root), b = parts(stage);
    b.rim(k === 1 ? steel : iron, 0, 0, 0, r, 0.105 - k * 0.012, vertical, tau, 96);
    b.rim(k === 1 ? cyan : gold, 0, 0, 0, r + 0.025, 0.019, vertical, tau * 0.79, 72);
    for (let i = 0; i < 20 + k * 4; i++) {
      const a = (tau * i) / (20 + k * 4);
      b.block(i % 6 ? steel : silver, r * cos(a), r * sin(a), 0, 0.17, 0.072, 0.18, 0.015, [0, 0, -a]);
      if (i % 4 === 0) b.rod(iron, [r * cos(a), r * sin(a), -0.07], [(r + 0.27) * cos(a), (r + 0.27) * sin(a), -0.18], 0.027, 0.016, 7);
    }
    b.build(ring);
    rings.push(ring);
  });
  const core = parts(stage);
  core.tube(ink, 0, 0, 0, 0.68, 0.18, 0.68, vertical, 48);
  core.rim(cyan, 0, 0, 0.11, 0.51, 0.03, vertical);
  core.dome(cyan, 0, 0, 0.12, 0.41, 0.41, 0.11);
  for (const side of hands) {
    core.rod(iron, [side * 0.64, 0.12, -0.1], [side * 1.44, 1.12, -0.13], 0.09, 0.062, 12);
    core.rod(steel, [side * 0.56, -0.18, 0.13], [side * 1.26, -1.19, 0.03], 0.055, 0.038, 10);
  }
  core.build(root);
  root.state = (t, q, mode = 'waiting') => {
    const lock = smooth(0.16, 0.82, q);
    const breaking = mode === 'dismantle';
    rings.forEach((ring, i) => {
      // An opened road stays concentric and legible.  Only the dismantled
      // branch shears the rings apart; it never becomes an atom-shaped prop.
      ring.rotation.y = (i - 1) * (breaking ? 0.68 * lock : 0.11 * sin(t * 0.34));
      ring.rotation.z = breaking ? (i - 1) * 0.18 * lock : 0;
      ring.position.x = breaking ? (i - 1) * lock * 1.38 : 0;
      ring.position.y = breaking ? (i - 1) * lock * 0.73 : 0;
    });
    root.rotation.y = breaking ? 0.34 * lock : 0.08 * sin(t * 0.3);
  };
  return root;
}

function departureShip(stage) {
  const root = new T.Group(), b = parts(stage);
  // It is a side-on long-haul vessel: a pressure spine with radiator wings,
  // three repairable drives and an armored bridge.  No vertical loft means it
  // cannot collapse into the old black-pod silhouette in an orbital frame.
  b.dome(iron, 0, 0, 0, 2.36, 0.42, 0.67);
  b.dome(steel, 0.05, 0.13, -0.04, 1.94, 0.29, 0.49);
  b.block(ink, 0.41, 0.38, -0.03, 1.82, 0.16, 0.56, 0.058, [0, 0.09, 0]);
  b.block(silver, 0.78, 0.49, -0.06, 0.68, 0.095, 0.38, 0.034, [0, 0.12, 0]);
  b.dome(cream, 2.04, 0.08, 0, 0.31, 0.24, 0.38);
  b.rim(cyan, 2.23, 0.08, 0, 0.19, 0.016, [0, PI / 2, 0]);
  for (const side of hands) {
    b.block(ink, -0.22, 0.08, side * 0.78, 2.42, 0.075, 0.38, 0.046, [0, side * 0.1, 0]);
    b.block(silver, 0.06, 0.17, side * 0.96, 1.38, 0.046, 0.19, 0.018, [0, side * 0.16, 0]);
    b.rod(iron, [-0.68, 0.21, side * 0.48], [1.42, 0.46, side * 1.04], 0.032, 0.021, 9);
    b.rod(brass, [-1.11, 0.14, side * 0.67], [0.87, 0.2, side * 1.02], 0.012, 0.006, 8);
  }
  for (let i = 0; i < 3; i++) {
    const z = (i - 1) * 0.34;
    b.tube(ink, -2.04, 0.02, z, 0.21, 0.28, 0.17, [0, 0, PI / 2], 24);
    b.rim(i === 1 ? cyan : gold, -2.2, 0.02, z, 0.15, 0.018, [0, PI / 2, 0]);
    b.rim(steel, -2.12, 0.02, z, 0.2, 0.025, [0, PI / 2, 0]);
  }
  for (let i = 0; i < 18; i++) b.block(i % 3 ? steel : brass, -0.84 + i * 0.11, 0.54, -0.27, 0.074, 0.022, 0.49, 0.006, [0, 0.12, 0]);
  b.build(root);
  root.cruise = (t, q) => {
    root.position.y += 0.04 * sin(t * 1.4);
    root.rotation.z = -0.03 + 0.015 * sin(t * 0.63);
    root.rotation.y = -0.12 + q * 0.12;
  };
  return root;
}

function dock(stage, set, climate = 'lamps') {
  set.harbor(climate, climate === 'dusk' ? 0.19 : -0.37);
  set.pier(0, 0.21, -1.18, 1.25);
  stage.fill.intensity = climate === 'lamps' ? 0.32 : 0.24;
}

function spaceStage(stage, set, warm = false) {
  set.orbit(
    warm ? [0.22, 0.1, 0.07] : [0.045, 0.14, 0.29],
    warm ? [0.31, 0.08, -1] : [-0.24, 0.14, -1],
    [-0.15, -0.81, -0.56],
    { ice: 1 },
  );
  stage.light(warm ? 0xff9c5b : 0xa9ddff, warm ? 2.45 : 1.78, warm ? 1.44 : 1.18, -0.36, 0.58, -0.72);
  stage.rim.color.setHex(warm ? 0xff7549 : 0x5fbef8);
  stage.fill.intensity = 0.1;
}

function crew(set, role, x, y, z, yaw, turn = 0, nod = 0, reach = 0, lean = 0, scale = 1) {
  return set.crew(role, x, y, z, yaw, turn, nod, reach, lean, scale);
}

function ships(stage, q, arriving = false) {
  const capital = stage.put('h-capital', () => dreadnought(stage, { fleet: false }), -4.9 + (arriving ? 3.2 * q : 0), 2.4, -12.6 + 2.5 * q, 7.8, 0.22);
  capital.animate(stage.t);
  capital.rotation.x = -0.04;
  capital.rotation.z = -0.1;
  const scout = stage.put('h-scout', skiff, 2.8 - 1.8 * q, 1.1, -7.3 + 1.1 * q, 2.4, -0.3);
  scout.rotation.z = 0.04 * sin(stage.t * 1.6);
}

// The ending needs a real convoy, not one nominal capital against a gate.
// Every shape has an assigned job in the silhouette: heavy vanguard, two
// line escorts, civilian recovery ships and a screen that can cross frame.
function unitedFleet(stage) {
  const root = new T.Group();
  root.name = 'Three-world transit convoy';
  const lead = dreadnought(stage, { cold: true, fleet: false });
  const port = lead.clone(true), starboard = lead.clone(true);
  const recovery = [departureShip(stage), departureShip(stage)];
  const scouts = Array.from({ length: 6 }, () => skiff(stage));
  root.add(lead, port, starboard, ...recovery, ...scouts);
  root.transit = (time, q, evacuating = false) => {
    const split = evacuating ? 0.82 * q : 0.24 * q;
    const run = -0.36 - q * (evacuating ? 10.25 : 9.48);
    const capitals = [
      [lead, -1.26 + q * 2.05, 0.13 + 0.1 * sin(time * 0.64), run, 0.72, -0.03, -0.06],
      [port, 1.62 + split - q * 0.68, 0.78 + 0.08 * sin(time * 0.57 + 1), run - 1.86, 0.93, 0.018, 0.1],
      [starboard, -2.84 - split + q * 1.2, -0.57 + 0.08 * sin(time * 0.61 + 2), run - 3.52, 0.51, -0.025, -0.14],
    ];
    capitals.forEach(([ship, x, y, z, yaw, pitch, roll]) => {
      ship.position.set(x, y, z);
      ship.rotation.set(pitch, yaw, roll, 'YXZ');
    });
    lead.scale.setScalar(1.23);
    port.scale.setScalar(0.88);
    starboard.scale.setScalar(0.78);
    lead.animate(time);
    recovery.forEach((ship, i) => {
      const side = i ? 1 : -1;
      ship.position.set(side * (2.25 + split) + q * side * 0.28, -0.08 + i * 0.4 + 0.05 * sin(time * 0.8 + i), run - 1.18 - i * 2.36);
      ship.rotation.set(0.04 * side, -PI / 2 + side * 0.12, -0.06 * side, 'YXZ');
      ship.scale.setScalar(0.75 - i * 0.08);
    });
    scouts.forEach((ship, i) => {
      const side = i % 2 ? 1 : -1, row = Math.floor(i / 2);
      ship.position.set(side * (0.68 + row * 1.16) + q * side * (0.38 + row * 0.12), 0.44 + (i % 3) * 0.31 + 0.055 * sin(time * 1.1 + i), run - 0.47 - row * 1.62 - (i % 2) * 0.34);
      ship.rotation.set(-0.035 * side, 0.36 + side * 0.21, 0.085 * side, 'YXZ');
      ship.scale.setScalar(0.86 - row * 0.09);
    });
  };
  return root;
}

export function direct(stage, set, shot, s = {}) {
  const { t, q, put, travel, particles } = stage;
  const dismantle = s.choice === 'dismantle';
  switch (shot) {
    case 'h23a':
      dock(stage, set, 'storm');
      put('h-relay', envoyRelay, 0, 0.22, -3.58, 1.48, 0.07).transmit(t, q, true);
      put('h-cells', detentionArray, 0, 0.21, -7.35, 1.08).lock(q);
      crew(set, 'voss', -1.18, 0.21, 1.06, -2.79, 0.2 + 0.31 * q, 0.22, 0.04, 0.1);
      crew(set, 'sen', 1.08, 0.21, 0.86, 2.71, -0.31, -0.11, 0.04);
      travel([2.6, 1.95, 7.1, 0, 1.2, -3.1, 0.035, 39], [-0.48, 1.37, 4.12, -0.07, 1.14, -1.08, -0.025, 34]);
      particles(true);
      break;
    case 'h23b':
      dock(stage, set, 'storm');
      put('h-relay', envoyRelay, 0, 0.22, -3.62, 1.5, 0.06).transmit(t, q, true);
      crew(set, 'sen', -0.12, 0.21, 0.76, 0, -0.3 + 0.26 * q, 0.22, 0.1, 0.03, 1.18);
      crew(set, 'voss', 1.45, 0.21, -0.54, -2.42, 0.28, 0.04, 0.02);
      travel([1.11, 2.2, 3.42, -0.18, 1.91, 0.76, -0.026, 34], [0.25, 2.04, 2.46, -0.17, 2.04, 0.76, 0.019, 31]);
      stage.focus(undefined, 3.1);
      break;
    case 'h23c':
      dock(stage, set, 'lamps');
      put('h-cells', detentionArray, 0, 0.21, -1.75, 1.24).lock(q);
      put('h-relay', envoyRelay, 0, 0.21, -5.58, 1.05, PI).transmit(t, q, true);
      crew(set, 'voss', -1.62, 0.21, 1.17, -2.9, 0.13, 0.09, 0.03);
      travel([3.05, 1.61, 4.31, 0, 1.01, -1.73, 0.025, 42], [0.39, 1.13, 2.56, 0, 0.98, -1.55, -0.016, 45]);
      break;
    case 'h23d':
      dock(stage, set, 'lamps');
      put('h-votes', houseArray, 0, 0.31, -1.35, 1.33).vote(t, q, false);
      put('h-relay', envoyRelay, 0, 0.23, -5.05, 0.91, PI).transmit(t, q);
      crew(set, 'vale', -1.18, 0.21, 0.83, -2.92, 0.15 + 0.33 * q, 0.04, 0.25, 0.07);
      crew(set, 'sen', 1.31, 0.21, 0.51, 2.59, -0.24, 0.06, 0.1);
      travel([3.18, 2.25, 5.6, 0, 0.9, -1.46, 0.04, 41], [-1.71, 1.5, 3.11, -0.17, 0.91, -1.27, -0.025, 37]);
      break;
    case 'h23e':
      dock(stage, set, 'lamps');
      put('h-votes', houseArray, 0, 0.31, -0.6, 1.55).vote(t, q, true);
      put('h-cells', detentionArray, 0, 0.21, -5.34, 0.77).lock(1 - q);
      travel([0.11, 1.32, 3.45, 0, 0.61, -0.59, 0, 38], [0.14, 1.66, 2.41, 0, 0.74, -0.44, 0, 43]);
      stage.focus(undefined, 1.1);
      break;
    case 'h23f':
      dock(stage, set, 'lamps');
      put('h-votes', houseArray, 0, 0.31, -2.75, 1.18).vote(t, 1, true);
      crew(set, 'voss', -0.02, 0.21, 0.82, 0, -0.22 + 0.34 * q, 0.18, 0.16, 0.05, 1.17);
      crew(set, 'vale', 1.45, 0.21, -0.16, -2.63, 0.24, 0.06, 0.02);
      travel([1.22, 2.25, 3.59, -0.09, 1.94, 0.82, -0.029, 34], [0.39, 2.09, 2.55, 0.01, 2.06, 0.82, 0.018, 31]);
      stage.focus(undefined, 3.04);
      break;
    case 'h23g':
      dock(stage, set, 'dusk');
      ships(stage, q, true);
      put('h-relay', envoyRelay, -0.12, 0.22, -3.3, 0.8).transmit(t, q);
      crew(set, 'vale', 0.43, 0.21, 0.89, PI, -0.15 + 0.32 * q, 0.08, 0.21);
      crew(set, 'sen', -1.24, 0.21, 0.24, -2.72, 0.24, 0.05, 0.08);
      travel([6.3, 3.2, 12.8, -2.6, 1.48, -6.73, 0.06, 43], [1.18, 1.73, 5.42, -0.42, 1.05, -2.44, -0.02, 39]);
      break;
    case 'h23h':
      dock(stage, set, 'dusk');
      ships(stage, q, true);
      put('h-cells', detentionArray, 0, 0.21, -3.48, 0.89).lock(1);
      set.formation?.('h23-dock-a', -2.58, 0.21, -0.26, 0.83, 0.42, 0.12, 0.07);
      set.formation?.('h23-dock-b', 2.58, 0.21, -0.67, 0.79, -0.35, 0.08, 0.04);
      travel([8.21, 4.11, 14.9, -0.44, 1.07, -3.24, 0.039, 46], [3.25, 2.17, 8.36, -0.12, 0.79, -2.56, -0.013, 41]);
      break;
    case 'h24a':
      dock(stage, set, 'lamps');
      put('h-gate', accordGate, 0, 3.35, -6.6, 1.31).state(t, q, 'waiting');
      put('h-key-a', memoryKey, -1.44, 0.21, -1.16, 0.91, 0.18).remember(t, q);
      put('h-key-b', memoryKey, 0, 0.21, -1.16, 0.91, 0).remember(t + 1.7, q);
      put('h-key-c', memoryKey, 1.44, 0.21, -1.16, 0.91, -0.18).remember(t + 3.1, q);
      crew(set, 'ana', -0.94, 0.21, 0.76, -2.89, 0.13 + 0.26 * q, 0.11, 0.2, 0.04);
      crew(set, 'voss', 1.15, 0.21, 0.58, 2.71, -0.24, 0.06, 0.07);
      travel([4.56, 2.86, 7.9, 0, 1.72, -4.53, 0.042, 41], [-1.68, 1.7, 4.02, -0.62, 1.18, -0.96, -0.018, 35]);
      break;
    case 'h24b':
      dock(stage, set, 'lamps');
      put('h-father-key', memoryKey, 0.02, 0.21, -0.36, 2.07, 0.16).remember(t, q);
      put('h-key-gauntlet', gauntlet, -0.55, 0.33, 0.7, 3.6, -0.33, -PI / 2, 0.08).grip(0.24 + 0.42 * q);
      crew(set, 'voss', 1.1, 0.21, 1.03, -0.29, -0.24 + 0.26 * q, 0.22, 0.11, 0.03, 1.17);
      travel([2.62, 2.23, 3.82, 1.01, 1.89, 1.03, 0.019, 31], [1.34, 2.18, 2.58, 1.01, 2.09, 1.03, -0.015, 28]);
      stage.focus(undefined, 3.15);
      break;
    case 'h24c':
      dock(stage, set, 'lamps');
      put('h-gate', accordGate, 0, 4.33, -10.8, 2.03).state(t, q, 'waiting');
      crew(set, 'sen', -0.78, 0.21, 1.0, 0.28, 0.2 + 0.31 * q, 0.13, 0.08, 0.04);
      put('h-scout', skiff, 2.17 + 0.41 * q, 0.87, -3.4, 2.7, -0.48).rotation.z = 0.035 * sin(t);
      travel([0.59, 2.03, 3.79, -0.78, 1.66, 1.0, 0.021, 31], [-0.21, 1.78, 2.7, -0.78, 1.61, 1.0, -0.014, 29]);
      stage.focus(undefined, 3.3);
      break;
    case 'h24d':
      dock(stage, set, 'lamps');
      put('h-gate', accordGate, 0, 4.05, -9.4, 1.76).state(t, q, 'dismantle');
      put('h-votes', houseArray, 0, 0.31, -0.78, 1.48).vote(t, q, true);
      crew(set, 'vale', -1.17, 0.21, 0.98, 0.23, 0.15 + 0.31 * q, 0.12, 0.21, 0.05);
      crew(set, 'ana', 1.16, 0.21, 0.7, -0.39, -0.23, 0.04, 0.1);
      travel([1.72, 2.07, 3.75, -1.17, 1.61, 0.98, 0.028, 32], [0.92, 1.8, 2.89, -1.17, 1.57, 0.98, -0.019, 29]);
      stage.focus(undefined, 3.2);
      break;
    case 'h24e':
      dock(stage, set, 'lamps');
      put('h-gate', accordGate, 0, 3.4, -7.37, 1.35).state(t, q, 'commons');
      for (let i = 0; i < 3; i++) put('h-seat-' + i, memoryKey, (i - 1) * 1.65, 0.21, -1.44, 1.02, (i - 1) * 0.21).remember(t + i, q);
      crew(set, 'ana', -1.06, 0.21, 0.78, -2.84, 0.16, 0.12, 0.23 + q * 0.16, 0.03);
      crew(set, 'sen', 1.13, 0.21, 0.49, 2.72, -0.21, 0.06, 0.08);
      travel([3.86, 2.32, 6.3, 0, 1.34, -3.02, 0.038, 38], [-1.36, 1.65, 3.62, -0.49, 1.06, -1.0, -0.021, 34]);
      break;
    case 'h24f':
      dock(stage, set, 'lamps');
      put('h-key-gauntlet', gauntlet, -0.36, 0.31, -0.14, 3.8, 0.23, -PI / 2, -0.09).grip(0.81 - q * 0.31, q * 0.23);
      put('h-father-key', memoryKey, 0.45, 0.2 + 0.47 * q, -0.52, 1.6, 0.08).remember(t, q);
      crew(set, 'voss', 1.11, 0.21, 0.89, -0.32, -0.25 + 0.37 * q, 0.24, 0.29, 0.08, 1.18);
      travel([1.76, 2.1, 3.62, 1.01, 1.95, 0.89, -0.023, 31], [0.79, 2.04, 2.49, 1.08, 2.08, 0.89, 0.019, 28]);
      stage.focus(undefined, 3.1);
      break;
    case 'h24g':
      dock(stage, set, 'lamps');
      put('h-gate', accordGate, 0, 4.01, -10.06, 1.85).state(t, q, 'waiting');
      for (let i = 0; i < 3; i++) put('h-key-' + i, memoryKey, (i - 1) * 1.57, 0.24, -1.07 - 0.14 * Math.abs(i - 1), 1.04, (i - 1) * 0.15).remember(t + i, q);
      crew(set, 'vale', -0.96, 0.21, 0.82, -2.92, 0.11, 0.07, 0.2);
      crew(set, 'sen', 1.06, 0.21, 0.46, 2.76, -0.18, 0.08, 0.04);
      travel([4.92, 3.01, 8.83, 0, 1.97, -6.7, 0.034, 42], [-0.36, 1.55, 4.46, 0, 1.05, -0.8, -0.018, 38]);
      break;
    case 'h24h':
      dock(stage, set, 'lamps');
      put('h-gate', accordGate, 0, 4.51, -11.7, 2.22).state(t, q, 'waiting');
      for (let i = 0; i < 3; i++) put('h-key-' + i, memoryKey, (i - 1) * 1.74, 0.22, -1.21, 1.12, (i - 1) * 0.14).remember(t + i, 0.37);
      travel([7.88, 4.47, 15.6, 0, 2.37, -8.2, 0.035, 45], [3.72, 3.03, 10.42, 0, 1.73, -7.54, -0.017, 42]);
      break;
    case 'h24i':
      dock(stage, set, 'morning');
      put('h-mina', mina, 0.32, 0.21, 0.5, 1.16, -0.13).watch(t);
      crew(set, 'sen', -0.92, 0.21, 0.9, 0.25, 0.18 + q * 0.24, 0.2, 0.11, 0.03);
      put('h-scout', skiff, 3.08, 0.72, -4.02, 2.2, -0.39).rotation.z = 0.026 * sin(t * 1.2);
      travel([2.23, 1.55, 4.56, -0.2, 1.04, 0.38, 0.022, 38], [0.68, 1.24, 2.75, -0.24, 1.36, 0.5, -0.018, 42]);
      stage.focus(undefined, 1.77);
      break;
    case 'h24j':
      spaceStage(stage, set, dismantle);
      // Put the first three hulls in the camera's light before they reach the
      // gate. Their depth is the point of this cut; the ring must not swallow
      // the convoy into a single dark silhouette.
      stage.light(dismantle ? 0xffa15b : 0xc9ecff, 2.58, 1.82, -0.1, 0.33, -1);
      stage.fill.intensity = 0.16;
      put('h-world', moon, -5.8, 1.28, -19.4, 5.7, 0.14).signal(dismantle ? 0.18 : 0.46);
      put('h-gate', accordGate, 0, 0.03, -15.8, 1.82).state(t, q, dismantle ? 'dismantle' : 'commons');
      put('h24-united-fleet', unitedFleet, -2.8, -0.44, -1.82, 1.08, -0.025).transit(t, 0.08 + q * 0.64, dismantle);
      travel([2.82, 1.58, 5.82, -2.72, 0.03, -7.12, 0.034, 39], [-0.42, 0.76, 3.14, -1.58, 0.05, -8.92, -0.018, 37]);
      break;
    case 'h24k':
      spaceStage(stage, set, dismantle);
      stage.light(dismantle ? 0xffa15b : 0xc9ecff, 2.62, 1.88, -0.1, 0.33, -1);
      stage.fill.intensity = 0.16;
      put('h-world', moon, -5.8, 1.28, -19.4, 5.7, 0.14).signal(dismantle ? 0.12 : 0.51);
      if (dismantle) {
        put('h-gate', accordGate, -4.2, 0.72, -15.3, 2.01).state(t, q, 'dismantle');
      } else {
        put('h-gate', accordGate, 0, 0.03, -13.08, 2.45).state(t, q, 'commons');
      }
      put('h24-united-fleet', unitedFleet, -1.25, -0.44, -3.2, 1.02, -0.025).transit(t, 0.68 + q * 0.32, dismantle);
      travel([5.84, 2.74, 13.1, -1.42, 0.38, -10.82, 0.028, 45], [1.92, 1.17, 6.9, -0.2, 0.14, -12.34, -0.018, 40]);
      break;
    case 'h24l':
      dock(stage, set, 'morning');
      put('h-landing', departureShip, -3.9 + 6.8 * q, 1.05, -5.75 + 2.05 * q, 1.03, -0.43).cruise(t, q);
      put('h-capital', dreadnought, -5.4, 2.75, -12.2, 7.52, 0.2);
      crew(set, 'vale', -0.91, 0.21, 0.84, 0.26, 0.18, 0.07, 0.13);
      travel([1.4, 1.98, 3.61, -0.91, 1.63, 0.84, 0.021, 31], [0.59, 1.72, 2.65, -0.91, 1.59, 0.84, -0.016, 28]);
      stage.focus(undefined, 3.05);
      break;
    case 'h24m':
      dock(stage, set, 'morning');
      put('h-landing', departureShip, -4.8 + 8.1 * q, 1.03, -6.1 + 3.35 * q, 1.08, -0.38).cruise(t, q);
      crew(set, 'vale', -0.76, 0.21, 0.74, 0.22, 0.13 + 0.25 * q, 0.17, 0.23, 0.05);
      set.formation?.('h24-deck-a', 1.55, 0.21, 0.18, 0.91, -0.44, 0.1, 0.08);
      travel([1.28, 1.93, 3.32, -0.76, 1.61, 0.74, -0.02, 30], [0.43, 1.68, 2.43, -0.76, 1.57, 0.74, 0.017, 28]);
      stage.focus(undefined, 2.98);
      break;
    case 'h24n':
      dock(stage, set, 'morning');
      put('h-landing', departureShip, -4.8 + 8.6 * q, 1.0, -6.9 + 4.78 * q, 1.24, -0.33).cruise(t, q);
      put('h-mina', mina, -0.16, 0.21, 0.62, 1.03, PI).watch(t);
      crew(set, 'sen', -1.13, 0.21, 0.92, 0.27, 0.11 + 0.34 * q, 0.17, 0.18, 0.04);
      crew(set, 'ana', 1.12, 0.21, 0.64, -0.44, -0.22, 0.07, 0.12);
      set.formation?.('h24-deck-b', 2.21, 0.21, -0.58, 0.78, -0.4, 0.07, 0.05);
      travel([4.5, 2.13, 7.2, 0, 1.13, -2.64, 0.029, 40], [1.31, 1.38, 4.03, -0.12, 1.05, -0.6, -0.016, 38]);
      break;
    case 'h24o':
      dock(stage, set, 'morning');
      put('h-landing', departureShip, 2.45, 0.85, -5.6, 1.08, -0.22).cruise(t, q);
      put('h-capital', dreadnought, -5.16, 2.81, -12.13, 7.32, 0.18);
      put('h-scout', skiff, 3.12, 0.98, -6.42, 1.9, -0.41);
      put('h-mina', mina, -0.34, 0.21, 0.59, 1.03, PI).watch(t);
      crew(set, 'sen', -1.18, 0.21, 0.91, -2.9, 0.16, 0.19, 0.11);
      crew(set, 'vale', 1.17, 0.21, 0.59, 2.72, -0.18, 0.08, 0.12);
      travel([9.41, 4.8, 16.34, -0.18, 1.08, -3.18, 0.034, 47], [4.04, 2.45, 9.25, 0, 0.8, -2.58, -0.013, 42]);
      break;
  }
}
