import { parts, hands, tau, smooth, ink, iron, steel, cream, brass, silver, gold, cyan } from './workshop.js';
import { debrisField, dreadnought, orbitalCrown } from './fleet-foundry.js';
import { moon } from './orrery.js';
import { scanner } from './instruments.js';
import { shieldShip } from './interception.js';

const T = globalThis.THREE;
const { PI, sin, cos } = Math;
const clamp = (value) => Math.max(0, Math.min(1, value));

// Combine hardware remains layered and serviceable. Oruun gatework instead
// separates into hard black masses, so its negative space reads at a distance.
function voidLight(stage, set, warm = false) {
  set.orbit(
    warm ? [0.37, 0.16, 0.11] : [0.095, 0.23, 0.42],
    warm ? [0.24, 0.08, -1] : [-0.18, 0.1, -1],
    warm ? [0.11, -0.84, -0.51] : [-0.19, -0.82, -0.52],
    { ice: 1 },
  );
  stage.light(warm ? 0xff9d59 : 0xaee8ff, warm ? 2.7 : 1.94, warm ? 1.63 : 1.34, -0.5, 0.7, -0.58);
  stage.rim.color.setHex(warm ? 0xff6e42 : 0x5dc9fb);
  stage.fill.intensity = warm ? 0.135 : 0.11;
}

function capital(stage, name, x, y, z, scale, yaw, pitch = 0, roll = 0, cold = false, wreck = false) {
  const ship = stage.put(
    name,
    () => dreadnought(stage, { cold, wreck, fleet: false }),
    x,
    y,
    z,
    scale,
    yaw,
    pitch,
    roll,
  );
  ship.animate(stage.t);
  return ship;
}

function flagship(stage, name, x, y, z, scale, yaw, pitch = 0, roll = 0) {
  const ship = stage.put(name, shieldShip, x, y, z, scale, yaw, pitch, roll);
  ship.animate(stage.t);
  return ship;
}

function fighterFlight(stage) {
  const root = new T.Group(), hull = parts(stage), lamps = [];
  for (let i = 0; i < 13; i++) {
    const row = Math.floor(i / 4), side = (i % 4) - 1.5;
    const x = side * (0.29 + row * 0.06), y = (row % 2 ? -0.08 : 0.08) + side * 0.025, z = -row * 0.39;
    hull.block(ink, x, y, z, 0.11, 0.035, 0.27, 0.017, [0, side * 0.24, 0]);
    hull.block(i % 3 ? steel : cream, x, y + 0.019, z + 0.025, 0.064, 0.012, 0.17, 0.006, [0, side * 0.24, 0]);
    hull.block(cyan, x, y, z - 0.133, 0.025, 0.013, 0.018, 0.002);
    hull.rod(brass, [x - 0.077, y, z + 0.04], [x - 0.19, y - 0.011, z + 0.11], 0.009, 0.004, 9);
    hull.rod(brass, [x + 0.077, y, z + 0.04], [x + 0.19, y - 0.011, z + 0.11], 0.009, 0.004, 9);
  }
  hull.build(root);
  for (let i = 0; i < 8; i++) {
    const lamp = stage.lamp(root, ((i % 4) - 1.5) * 0.29, i % 2 ? -0.07 : 0.07, -Math.floor(i / 4) * 0.39 - 0.15, false, 0.12);
    lamp.material.color.setHex(0x54ddff);
    lamps.push(lamp);
  }
  root.fly = (time, urgency = 0) => {
    root.position.y = 0.07 * sin(time * 0.8);
    root.rotation.z = 0.02 * sin(time * 0.55);
    lamps.forEach((lamp, i) => (lamp.material.opacity = 0.42 + urgency * 0.53 + 0.17 * sin(time * 8 + i)));
  };
  return root;
}

function censorArray(stage) {
  const root = new T.Group(), towers = [];
  for (let i = 0; i < 3; i++) {
    const tower = new T.Group(), b = parts(stage), x = (i - 1) * 1.36;
    root.add(tower);
    b.tube(ink, 0, 0.16, 0, 0.31, 0.32, 0.25, undefined, 42);
    b.tube(iron, 0, 0.39, 0, 0.18, 1.17, 0.13, undefined, 32);
    for (let ring = 0; ring < 7; ring++) {
      const y = 0.58 + ring * 0.13;
      b.rim(ring % 3 ? steel : brass, 0, y, 0, 0.196 - ring * 0.006, 0.011, [PI / 2, 0, 0], tau, 42);
      b.block(ring % 2 ? ink : gold, 0, y, 0.18, 0.18, 0.024, 0.025, 0.003);
    }
    for (const side of hands) {
      b.rod(steel, [side * 0.18, 0.29, 0], [side * 0.36, 0.82, 0.07], 0.018, 0.008, 16);
      b.block(iron, side * 0.3, 0.85, 0.07, 0.08, 0.36, 0.12, 0.014, [0, 0, side * 0.24]);
      b.block(brass, side * 0.34, 0.99, 0.1, 0.029, 0.09, 0.027, 0.004);
    }
    b.build(tower);
    const halo = stage.lamp(tower, 0, 1.14, 0.05, true, 0.73);
    halo.material.color.setHex(0xff702a);
    tower.position.set(x, 0, 0);
    towers.push({ tower, halo, phase: i * 1.7 });
  }
  root.jam = (time, focus = -1) => towers.forEach(({ tower, halo, phase }, i) => {
    const hot = focus < 0 || focus === i ? 1 : 0.28;
    tower.rotation.y = 0.14 * sin(time * 0.73 + phase);
    tower.position.y = 0.03 * sin(time + phase);
    halo.material.opacity = hot * (0.28 + 0.38 * Math.max(0, sin(time * 5 + phase)));
    halo.scale.setScalar(0.8 + hot * (0.25 + 0.18 * sin(time * 5 + phase)));
  });
  return root;
}

function meridianGate(stage) {
  const root = new T.Group(), ring = new T.Group(), scaffold = parts(stage), shards = [];
  root.add(ring);
  scaffold.rim(ink, 0, 0, 0, 3.14, 0.14, undefined, tau, 192);
  scaffold.rim(iron, 0, 0, 0.035, 3.32, 0.042, undefined, tau, 192);
  scaffold.rim(brass, 0, 0, -0.052, 2.96, 0.018, undefined, tau, 192);
  for (let i = 0; i < 72; i++) {
    const a = (i * tau) / 72, r = 3.14 + (i % 3) * 0.075;
    scaffold.block(i % 7 === 0 ? gold : i % 3 ? iron : steel, cos(a) * r, sin(a) * r, 0.02, 0.11, 0.052, 0.17, 0.016, [0, 0, a]);
    if (i % 3 === 0) scaffold.rod(steel, [cos(a) * 2.76, sin(a) * 2.76, -0.04], [cos(a) * 3.31, sin(a) * 3.31, 0.08], 0.012, 0.005, 10);
  }
  scaffold.build(ring);
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10, shard = new T.Group(), b = parts(stage);
    root.add(shard);
    b.block(ink, 0, 0, 0, 0.32, 0.9, 0.28, 0.06, [0, 0, 0.34]);
    b.block(iron, 0.06, 0.05, 0.17, 0.22, 0.73, 0.063, 0.018, [0, 0, 0.34]);
    b.block(cream, 0.115, -0.07, 0.212, 0.036, 0.48, 0.018, 0.005, [0, 0, 0.34]);
    for (let k = 0; k < 5; k++) {
      b.block(k % 2 ? steel : brass, -0.07, -0.29 + k * 0.145, 0.2, 0.19, 0.031, 0.035, 0.005, [0, 0, 0.34]);
      b.rod(steel, [-0.12, -0.37 + k * 0.15, -0.08], [0.14, -0.29 + k * 0.15, 0.22], 0.011, 0.006, 10);
    }
    b.build(shard);
    const node = stage.lamp(shard, 0.15, 0.26, 0.24, false, 0.2);
    node.material.color.setHex(0xbad5ff);
    shards.push({ shard, node, a });
  }
  const portal = new T.Mesh(
    new T.CircleGeometry(2.72, 96),
    new T.MeshBasicMaterial({ color: 0x2f9dff, transparent: true, opacity: 0.06, depthWrite: false, blending: T.AdditiveBlending }),
  );
  portal.position.z = -0.1;
  root.add(portal);
  const throat = stage.lamp(root, 0, 0, -0.07, false, 5.8);
  throat.material.color.setHex(0x70d8ff);
  root.open = (time, amount = 0) => {
    const awake = clamp(amount);
    ring.rotation.z = time * (0.042 + awake * 0.13);
    portal.material.opacity = 0.025 + awake * 0.22;
    portal.scale.setScalar(0.72 + awake * 0.31 + 0.018 * sin(time * 5));
    throat.material.opacity = awake * (0.12 + 0.1 * sin(time * 7));
    shards.forEach(({ shard, node, a }, i) => {
      const r = 3.0 + awake * 0.7 + 0.08 * sin(time + i);
      shard.position.set(cos(a) * r, sin(a) * r, 0.12 + 0.08 * sin(time * 0.7 + i));
      shard.rotation.z = a + PI * 0.5 + awake * (i % 2 ? 0.17 : -0.13);
      node.material.opacity = 0.18 + awake * (0.36 + 0.26 * sin(time * 4 + i));
    });
  };
  return root;
}

function shieldRelay(stage) {
  const root = new T.Group(), b = parts(stage);
  b.tube(ink, 0, 0.11, 0, 0.48, 0.22, 0.42, undefined, 56);
  b.tube(iron, 0, 0.33, 0, 0.26, 1.17, 0.19, undefined, 44);
  for (let ring = 0; ring < 8; ring++) {
    const y = 0.52 + ring * 0.1;
    b.rim(ring % 3 ? steel : brass, 0, y, 0, 0.27 - ring * 0.012, 0.014, [PI / 2, 0, 0], tau, 48);
  }
  for (const side of hands) {
    b.rod(iron, [side * 0.18, 0.43, 0], [side * 0.74, 1.01, 0.11], 0.045, 0.018, 14);
    b.rod(steel, [side * 0.23, 0.62, -0.09], [side * 0.88, 0.72, 0.18], 0.023, 0.008, 14);
    b.block(steel, side * 0.67, 0.91, 0.1, 0.15, 0.32, 0.24, 0.028, [0, 0, side * 0.46]);
    b.block(cream, side * 0.74, 0.99, 0.21, 0.09, 0.17, 0.041, 0.008, [0, 0, side * 0.46]);
  }
  b.build(root);
  const shield = new T.Mesh(
    new T.SphereGeometry(0.86, 42, 28),
    new T.MeshBasicMaterial({ color: 0x55c8ff, transparent: true, opacity: 0.13, depthWrite: false, blending: T.AdditiveBlending }),
  );
  shield.position.y = 0.76;
  root.add(shield);
  const lamp = stage.lamp(root, 0, 0.82, 0.02, false, 1.85);
  lamp.material.color.setHex(0x5edbff);
  root.charge = (time, live = 1) => {
    const power = live * (0.71 + 0.29 * sin(time * 5));
    shield.material.opacity = 0.028 + power * 0.17;
    shield.scale.setScalar(0.9 + power * 0.16);
    lamp.material.opacity = power * 0.47;
    root.rotation.y = time * 0.11;
  };
  return root;
}

function citadel(stage) {
  const root = new T.Group(), b = parts(stage);
  b.tube(ink, 0, 0.2, 0, 0.82, 0.4, 0.65, undefined, 56);
  for (let tier = 0; tier < 8; tier++) {
    const y = 0.43 + tier * 0.17, radius = 0.66 - tier * 0.057;
    b.tube(tier % 3 ? iron : steel, 0, y, 0, radius, 0.14, radius * 0.91, undefined, 52);
    b.rim(tier % 2 ? brass : gold, 0, y + 0.074, 0, radius * 1.01, 0.013, [PI / 2, 0, 0], tau, 56);
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8;
      b.block(i % 3 ? ink : steel, cos(a) * radius * 0.86, y + 0.1, sin(a) * radius * 0.86, 0.08, 0.13, 0.14, 0.012, [0, -a, 0]);
    }
  }
  for (const side of hands) {
    b.rod(steel, [side * 0.42, 0.84, 0], [side * 1.16, 1.74, 0.11], 0.052, 0.026, 18);
    b.tube(iron, side * 1.21, 1.75, 0.13, 0.14, 0.94, 0.1, [0, 0, side * 0.76], 36);
    b.tube(brass, side * 1.33, 1.84, 0.15, 0.062, 0.72, 0.048, [0, 0, side * 0.76], 30);
  }
  b.build(root);
  const core = stage.lamp(root, 0, 1.81, 0.04, true, 1.52);
  core.material.color.setHex(0xff5b25);
  root.arm = (time, damage = 0) => {
    root.rotation.y = time * 0.07;
    core.material.opacity = (1 - damage) * (0.48 + 0.31 * sin(time * 7));
    root.rotation.z = damage * 0.12 * sin(time * 11);
  };
  return root;
}

function beaconField(stage) {
  const root = new T.Group(), b = parts(stage), lamps = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 12 - 0.5) * 2.28, r = 1.25 + 0.14 * (i % 3);
    const x = sin(a) * r, y = cos(a) * r * 0.32, z = -0.13 * i;
    b.tube(iron, x, y, z, 0.05, 0.26, 0.034, undefined, 18);
    b.block(steel, x, y + 0.14, z, 0.11, 0.029, 0.1, 0.012);
    const lamp = stage.lamp(root, x, y + 0.27, z, false, 0.34);
    lamp.material.color.setHex(i % 2 ? 0x71dfff : 0xffb65f);
    lamps.push(lamp);
  }
  b.build(root);
  root.light = (time, gain = 1) => lamps.forEach((lamp, i) => (lamp.material.opacity = gain * (0.31 + 0.64 * Math.max(0, sin(time * 4.2 + i * 0.79)))));
  return root;
}

function lance(stage, color = 0xff6232) {
  const root = new T.Group();
  const mat = new T.MeshBasicMaterial({ color, transparent: true, opacity: 0.45, depthWrite: false, blending: T.AdditiveBlending });
  const core = new T.Mesh(new T.CylinderGeometry(0.032, 0.032, 1, 14, 1, true), mat);
  root.add(core);
  const flare = stage.lamp(root, 0, 0.5, 0, true, 0.65);
  flare.material.color.setHex(color);
  root.strike = (from, to, power = 1) => {
    const a = new T.Vector3(...from), b = new T.Vector3(...to), line = b.sub(a);
    root.position.copy(a).addScaledVector(line, 0.5);
    root.scale.set(1, line.length(), 1);
    root.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), line.normalize());
    core.material.opacity = 0.32 + power * 0.49;
    flare.material.opacity = 0.42 + power * 0.5;
  };
  return root;
}

function wreckField(stage, id, count = 1) {
  const root = new T.Group();
  // M7 must recognize the silhouette immediately: these are not anonymous
  // scraps, they are full Ninth Fleet hulls with the same impossible damage.
  const lead = dreadnought(stage, { cold: true, wreck: true, fleet: false });
  const hulls = [lead];
  root.add(lead);
  for (let i = 0; i < count; i++) {
    if (i) {
      const wreck = lead.clone();
      root.add(wreck);
      hulls.push(wreck);
    }
  }
  root.drift = (time) => hulls.forEach((wreck, i) => {
    wreck.position.set((i % 3 - 1) * 2.18, (Math.floor(i / 3) - 0.5) * 1.22 + 0.08 * sin(time + i), -i * 0.91);
    wreck.rotation.set(0.12 * i, 0.42 * i + time * 0.016, -0.1 - 0.13 * i);
    if (!i) wreck.animate(time);
  });
  root.name = id;
  return root;
}

// A single readable formation is more useful than a pile of unrelated hulls.
// The lead tells the audience where the line is going; the offset escorts,
// screens and strike flights create the scale and parallax around that choice.
function passageFleet(stage) {
  const root = new T.Group();
  root.name = 'Meridian response formation';
  const lead = dreadnought(stage, { cold: true, fleet: false });
  const port = lead.clone(true), starboard = lead.clone(true);
  const screen = shieldShip(stage);
  const wings = [fighterFlight(stage), fighterFlight(stage), fighterFlight(stage)];
  root.add(lead, port, starboard, screen, ...wings);
  root.surge = (time, q, urgency = 0) => {
    const run = -0.45 - q * (2.58 + urgency * 1.12);
    const ships = [
      [lead, -1.37 + q * 0.76, 0.16 + 0.1 * sin(time * 0.71), run, 0.71, -0.035, -0.08],
      [port, 1.51 - q * 0.35, 0.71 + 0.08 * sin(time * 0.59 + 1), run - 1.7, 0.66, 0.022, 0.1],
      [starboard, -2.86 + q * 1.05, -0.58 + 0.07 * sin(time * 0.63 + 2), run - 3.31, 0.75, -0.026, -0.14],
    ];
    ships.forEach(([ship, x, y, z, yaw, pitch, roll]) => {
      ship.position.set(x, y, z);
      ship.rotation.set(pitch, yaw, roll, 'YXZ');
    });
    lead.animate(time);
    screen.position.set(0.92 + q * 0.47, -0.08, run - 0.81);
    screen.rotation.set(0.035, -0.54, 0.075, 'YXZ');
    screen.animate(time);
    wings.forEach((wing, i) => {
      const side = i - 1;
      wing.position.set(side * 1.57 + q * (side ? -0.42 * side : 0.27), 0.61 + side * 0.31, run - 1.04 - i * 1.18);
      wing.rotation.set(0.05 * side, 0.3 + side * 0.21, -0.09 * side, 'YXZ');
      wing.fly(time + i * 0.37, 0.34 + urgency * 0.62);
    });
  };
  return root;
}

function bridgeShot(stage, set, role, q, screen = 'watch') {
  set.desk('storm');
  set.screen(screen, 0.06, 0.34, -0.52, 1.12, 0.08, -0.05);
  set.crew(role, role === 'voss' ? 0.21 : -0.16, -0.9, -1.65, role === 'voss' ? -0.51 : -0.2, -0.22 + q * 0.4, 0.11 + q * 0.2, 0.72, 0.04, 1, 0.02);
  stage.light(0xffbf7c, 2.24, 1.31, -0.57, 0.52, -0.46);
  stage.rim.color.setHex(0x5ccfff);
  stage.fill.intensity = 0.09;
}

function face(stage, role, q, reverse = false) {
  const x = role === 'voss' ? 0.21 : -0.16, side = reverse ? -1 : 1;
  stage.travel(
    [x + side * 0.75, 0.72, 0.02, x, 0.61, -1.48, side * 0.055, 31],
    [x + side * 0.28, 0.6, -0.54, x, 0.56, -1.5, -side * 0.017, 28],
    0.13 + q * 0.77,
  );
}

// The caller owns begin/shot state. This director only stages the authored
// d- sequence, so ordinary campaign film retains its own runtime contract.
export function direct(stage, set, shot, s = {}) {
  const { t, q, put, travel } = stage;
  const named = s.history?.[5] === 'name';
  const merged = s.choice === 'merge';
  switch (shot) {
    case 'd5-approach': {
      voidLight(stage, set, true);
      put('d5-array', censorArray, 0, -0.2, -8.2, 1.55).jam(t);
      flagship(stage, 'd5-meridian', -1.93 + q * 0.71, -0.37, -2.1, 1.18, 0.72, 0.03, -0.09);
      put('d5-wing', fighterFlight, 0.76, 0.29, -2.58, 1.18, 0.37, 0, -0.1).fly(t, 0.24);
      travel([1.44, 0.88, 4.98, 0, 0.26, -6.6, -0.05, 38], [-0.47, 0.38, 3.44, 0.04, 0.34, -7.45, 0.03, 35]);
      break;
    }
    case 'd5-warrant':
      bridgeShot(stage, set, 'voss', q, 'call');
      put('d5-warrant', censorArray, -0.53, -0.24, -1.94, 0.37, -0.15).jam(t, 1);
      face(stage, 'voss', q);
      break;
    case 'd5-admit':
      bridgeShot(stage, set, 'vale', q, 'watch');
      put('d5-record', censorArray, 0.47, -0.31, -1.94, 0.29, 0.19).jam(t, 0);
      face(stage, 'vale', q, true);
      stage.focus(0.85, 4.2);
      break;
    case 'd5-family': {
      // Keep Vale's copper armour in the near edge of the reverse. The
      // helmet turns to her as the arm falls away from the evidence.
      set.desk('storm');
      set.crew('sen', -0.25, -0.9, -2.04, 0.22, 0.08 + 0.07 * q, 0.015, 0, 0.02);
      set.crew('vale', 0.64, -0.9, -1.51, -2.12, -0.15 + 0.19 * smooth(1.5, 2.3, t),
        0.11 + 0.25 * smooth(2.47, 3.48, t), 0.07, 0.03);
      stage.light(0xffbf7c, 2.24, 1.31, -0.57, 0.52, -0.46);
      stage.rim.color.setHex(0x5ccfff);
      stage.fill.intensity = 0.09;
      travel([-0.21, 0.76, 0.04, -0.04, 0.5, -1.88, 0.018, 31],
        [0.28, 0.72, -0.35, 0.016, 0.601, -1.89, -0.007, 28]);
      stage.focus(1.95 - 0.32 * q, 5);
      break;
    }
    case 'd5-censors': {
      voidLight(stage, set, true);
      const array = put('d5-censors', censorArray, 0, -0.73, -5.2, 2.02);
      array.jam(t, Math.min(2, Math.floor(q * 3)));
      put('d5-scrap', debrisField, 0, 0, 0, 0.29).tumble(t);
      travel([3.87, 1.11, 4.67, 0, 0.08, -5.2, -0.08, 41], [-2.32, 0.54, 3.4, 0, 0.16, -5.11, 0.07, 38]);
      break;
    }
    case 'd5-name':
      bridgeShot(stage, set, 'vale', q, 'call');
      put('d5-name-array', censorArray, 0.61, -0.31, -1.78, 0.25, -0.4).jam(t, 2);
      face(stage, 'vale', q);
      stage.focus(0.68, 4.7);
      break;
    case 'd5-launch': {
      voidLight(stage, set, true);
      put('d5-launch-array', censorArray, -0.06, -0.72, -8, 1.37).jam(t, -1);
      flagship(stage, 'd5-launch-hull', -1.8 + q * 1.21, -0.31, -2.52 - q * 1.3, 1.22, 0.76, 0.04, -0.12);
      put('d5-launch-wing', fighterFlight, 0.86 + q * 1.18, 0.24, -1.31 - q * 2.7, 1.07, 0.42, 0, -0.16).fly(t, 1);
      travel([-0.64, 0.72, 3.12, -0.4, 0.04, -1.67, -0.04, 38], [1.13, 0.35, 4.24, 0.28, 0.11, -4.4, 0.04, 36]);
      break;
    }
    case 'd5-task': {
      voidLight(stage, set, true);
      put('d5-task-array', censorArray, 0, -0.8, -6.3, 1.75).jam(t, Math.floor(q * 3));
      flagship(stage, 'd5-task-hull', -1.37, -0.36, -1.76, 1.02, 0.68, 0.04, -0.08);
      put('d5-task-wing', fighterFlight, 1.21, 0.26, -1.77, 0.97, 0.4, 0, -0.11).fly(t, 0.65);
      travel([2.44, 0.96, 4.23, 0, -0.02, -4.9, 0.04, 39], [-0.34, 0.61, 3.84, 0, 0.06, -5.43, -0.02, 37]);
      break;
    }
    case 'd6-gate': {
      voidLight(stage, set, false);
      const gate = put('d6-gate', meridianGate, 0, 0.08, -8.82, 1.76, 0.03, 0, 0.01);
      gate.open(t, 0.11 + q * 0.13);
      put('d6-moon', moon, -4.39, 2.04, -13.8, 3.1, 0.18, -0.11).signal(0.12);
      put('d6-arrival-fleet', passageFleet, 0.12, -0.47, -1.16, 0.96, -0.035).surge(t, q, 0.16);
      travel([4.26, 1.88, 7.08, 0, 0.19, -8.37, -0.075, 42], [-1.92, 0.76, 4.5, 0, 0.12, -8.55, 0.035, 38]);
      break;
    }
    case 'd6-guns': {
      voidLight(stage, set, false);
      const volley = smooth(0.31, 0.51, q), impact = smooth(0.72, 0.9, q);
      put('d6-gun-gate', meridianGate, 0.43, 0.08, -6.32, 1.34, -0.12).open(t, 0.2 + volley * 0.19);
      put('d6-gun-fleet', passageFleet, -0.12, -0.48, -0.45, 0.86, -0.075).surge(t, 0.14 + q * 0.43, 0.92);
      const lances = [
        [[0.41, 0.66, -5.47], [-1.1, 0.02, -1.82], 1.12],
        [[-0.28, -0.46, -5.4], [1.16, 0.14, -2.09], 0.78],
        [[0.96, 0.21, -5.5], [0.12, 0.58, -2.66], 0.61],
        [[-0.78, 0.41, -5.42], [-2.03, -0.22, -2.94], 0.55],
      ];
      lances.forEach(([from, to, power], i) => {
        const beam = put(`d6-lance-${i}`, () => lance(stage, 0xff642c), 0, 0, 0);
        beam.visible = volley > 0.025;
        beam.strike(from, to, power * volley);
      });
      put('d6-gun-fragment', debrisField, -1.14 + impact * 0.22, 0.02 + impact * 0.16, -2.26 - impact * 0.61, 0.37 + impact * 0.18).tumble(t * (1.1 + impact));
      travel([2.92, 1.06, 4.48, -0.14, 0.08, -3.87, 0.035, 39], [-1.58, 0.34, 2.64, -0.08, 0.02, -3.43, -0.045, 41]);
      break;
    }
    case 'd6-shields': {
      voidLight(stage, set, false);
      put('d6-shield-gate', meridianGate, 0, 0.05, -9.4, 1.35).open(t, 0.15);
      put('d6-relay-left', shieldRelay, -2.16, -0.7, -3.92, 1.14, 0.1).charge(t, 1);
      put('d6-relay-right', shieldRelay, 2.16, -0.7, -3.92, 1.14, -0.1).charge(t + 0.4, 1);
      put('d6-citadel', citadel, 0, -0.95, -5.31, 1.09, 0.11).arm(t, 0);
      travel([4.44, 1.74, 5.56, 0, -0.08, -4.2, -0.08, 43], [-3.8, 0.72, 4.31, 0, -0.22, -4.28, 0.05, 40]);
      break;
    }
    case 'd6-storm': {
      voidLight(stage, set, false);
      put('d6-storm-gate', meridianGate, 0.18, -0.04, -8.13, 1.55).open(t, 0.15);
      put('d6-storm-debris', debrisField, 0.12, 0, -0.22, 0.72).tumble(t * 1.5);
      capital(stage, 'd6-storm-hull', -1.5, -0.2, -1.5, 0.9, 0.76, 0.04, -0.1, true);
      travel([-3.66, 2.5, 5.8, 0, 0.05, -6.82, -0.14, 44], [2.56, 0.87, 4.34, 0, -0.16, -7.2, 0.09, 40]);
      break;
    }
    case 'd6-pair':
      bridgeShot(stage, set, 'voss', q, 'watch');
      put('d6-pair-gate', meridianGate, 0.54, -0.21, -1.74, 0.26, -0.08).open(t, 0.17);
      put('d6-pair-formation', fighterFlight, -0.55, -0.22, -1.7, 0.31, 0.64).fly(t, 0.18);
      face(stage, 'voss', q, true);
      break;
    case 'd6-answer':
      bridgeShot(stage, set, 'vale', q, 'call');
      put('d6-answer-gate', meridianGate, -0.55, -0.24, -1.72, 0.27, 0.14).open(t, 0.3);
      put('d6-answer-relay', shieldRelay, 0.5, -0.38, -1.66, 0.19, -0.2).charge(t, 1);
      face(stage, 'vale', q);
      stage.focus(0.75, 4.2);
      break;
    case 'd6-breach': {
      voidLight(stage, set, false);
      const breach = smooth(0.28, 0.58, q), collapse = smooth(0.7, 0.93, q);
      put('d6-breach-gate', meridianGate, 0, 0.1, -9.1, 1.47).open(t, 0.33 + q * 0.44);
      put('d6-breach-fleet', passageFleet, -0.09, -0.48, -1.13, 0.91, -0.06).surge(t, 0.13 + q * 0.65, 1);
      put('d6-breach-left', shieldRelay, -1.94, -0.66, -4.48, 1.03, 0.15).charge(t, 1 - smooth(0.18, 0.61, q));
      put('d6-breach-right', shieldRelay, 1.94, -0.66, -4.48, 1.03, -0.15).charge(t + 0.3, 1 - smooth(0.42, 0.82, q));
      put('d6-breach-citadel', citadel, 0, -0.99, -5.52, 0.99, 0.08).arm(t, collapse);
      const answer = [
        [[-0.84, 0.2, -1.3], [-1.78, 0.08, -4.14], 1.25],
        [[0.73, -0.1, -1.4], [1.74, 0.03, -4.18], 0.94],
        [[-0.16, 0.64, -1.93], [0.1, 0.61, -4.93], 0.76],
      ];
      answer.forEach(([from, to, power], i) => {
        const beam = put(`d6-breach-shot-${i}`, () => lance(stage, 0x6be4ff), 0, 0, 0);
        beam.visible = breach > 0.02;
        beam.strike(from, to, power * breach);
      });
      put('d6-breach-debris', debrisField, -0.09, 0.11 + collapse * 0.29, -4.84 - collapse * 0.44, 0.49 + collapse * 0.22).tumble(t * (1.18 + collapse));
      travel([3.31, 1.0, 4.82, 0, -0.08, -4.88, 0.035, 41], [-1.31, 0.28, 2.58, 0, -0.18, -5.28, -0.03, 43]);
      break;
    }
    case 'd6-beacons': {
      voidLight(stage, set, false);
      put('d6-beacon-gate', meridianGate, 0, 0.05, -8.22, 1.57).open(t, 0.7);
      put('d6-beacon-field', beaconField, 0, -0.39, -2.48, 1.53).light(t, 1);
      capital(stage, 'd6-beacon-hull', -1.48 + q * 0.9, -0.24, -1.21 - q * 0.66, 0.78, 0.77, 0.04, -0.11, true);
      put('d6-beacon-wing', fighterFlight, 0.92 + q * 0.62, 0.33, -2.06, 0.82, 0.35).fly(t, 0.91);
      travel([-2.2, 1.11, 4.15, 0, 0.01, -4.1, -0.05, 41], [1.2, 0.64, 3.72, 0, 0.11, -5.24, 0.04, 38]);
      break;
    }
    case 'd6-play': {
      voidLight(stage, set, false);
      put('d6-play-gate', meridianGate, 0.1, 0.05, -8.51, 1.58).open(t, 0.69);
      put('d6-play-left', shieldRelay, -2.03, -0.75, -4.77, 0.91).charge(t, 0.12);
      put('d6-play-right', shieldRelay, 2.03, -0.75, -4.77, 0.91).charge(t, 0.1);
      put('d6-play-citadel', citadel, 0, -1.02, -5.51, 0.91).arm(t, 0.79);
      put('d6-play-beacons', beaconField, 0, -0.47, -2.2, 1.34).light(t, 1);
      capital(stage, 'd6-play-hull', -1.24, -0.29, -1.41, 0.74, 0.72, 0.04, -0.08, true);
      put('d6-play-wing', fighterFlight, 1.11, 0.31, -1.88, 0.8, 0.37).fly(t, 0.95);
      travel([2.13, 1.22, 4.54, 0, -0.06, -4.65, 0.04, 40], [-0.64, 0.64, 3.68, 0, -0.11, -5.04, -0.02, 39]);
      break;
    }
    case 'd6e-open': {
      voidLight(stage, set, false);
      put('d6e-gate', meridianGate, 0, 0.05, -8.6, 1.67).open(t, 0.94);
      put('d6e-beacons', beaconField, 0, -0.43, -2.25, 1.43).light(t, 1);
      put('d6e-station', orbitalCrown, 3.4, 0.83, -6.7, 0.56, 0.24, 0.07).roll(t, 0.82);
      capital(stage, 'd6e-open-hull', -1.52, -0.27, -1.77, 0.88, 0.73, 0.05, -0.08, true);
      travel([3.48, 1.52, 5.51, 0, 0.04, -6.28, -0.05, 41], [-1.38, 0.73, 4.04, 0, 0.07, -7.21, 0.04, 38]);
      break;
    }
    case 'd6e-order': {
      voidLight(stage, set, false);
      put('d6e-order-gate', meridianGate, 0, 0.02, -8.72, 1.64).open(t, 1);
      const order = smooth(0.18, 0.47, q), reply = smooth(0.54, 0.77, q);
      put('d6e-order-fleet', passageFleet, merged ? -0.12 : -0.46, -0.49, -1.16, 0.92, -0.06).surge(t, 0.12 + q * 0.69, merged ? 0.55 : 0.94);
      // The two branches retain their tactical meaning: a merged coalition
      // closes into one moving wall, while the refusal leaves its command ship
      // visibly exposed to the side of the transit line.
      if (merged) flagship(stage, 'd6e-order-command', 1.22 + q * 0.35, -0.08, -2.39 - q * 2.04, 0.54, 0.66, 0.04, 0.08);
      else flagship(stage, 'd6e-order-command', 2.03, -0.2, -0.83 + q * 0.54, 0.69, 0.66, 0.04, 0.08);
      const orderShot = put('d6e-order-volley', () => lance(stage, merged ? 0x6be4ff : 0xff642c), 0, 0, 0);
      orderShot.visible = order > 0.02;
      orderShot.strike([-1.38, 0.12, -2.0], [-0.16, 0.25, -5.22], 0.66 * order);
      put('d6e-order-scrap', debrisField, -0.12, 0.12 + reply * 0.23, -5.03, 0.31 + reply * 0.14).tumble(t * (0.78 + reply));
      travel([3.24, 1.26, 5.12, 0, -0.02, -5.41, -0.05, 41], [-1.13, 0.48, 3.7, 0, 0.02, -6.06, 0.04, 39]);
      break;
    }
    case 'd6e-record':
      bridgeShot(stage, set, named ? 'vale' : 'sen', q, named ? 'call' : 'watch');
      put('d6e-record-gate', meridianGate, 0.53, -0.23, -1.78, 0.25, -0.12).open(t, 0.95);
      put('d6e-record-beacon', beaconField, -0.46, -0.37, -1.6, 0.21, 0.24).light(t, named ? 1 : 0.52);
      face(stage, named ? 'vale' : 'sen', q, !named);
      break;
    case 'd6e-cross': {
      voidLight(stage, set, false);
      // Hold the ring in frame while the hull cuts through it. The old
      // push enlarged it past the lens and made the actual passage vanish.
      put('d6e-cross-gate', meridianGate, 0, 0.02, -6.82 + q * 0.66, 1.24 + q * 0.33).open(t, 1);
      put('d6e-cross-fleet', passageFleet, 0.05, -0.28, -2.31, 0.83, -0.025).surge(t, q, 1.16);
      const crossfire = smooth(0.38, 0.58, q), wake = smooth(0.73, 0.95, q);
      const beam = put('d6e-cross-cover', () => lance(stage, 0x6be4ff), 0, 0, 0);
      beam.visible = crossfire > 0.02;
      beam.strike([0.92, 0.27, -2.47], [-0.44, 0.42, -5.8], 0.78 * crossfire);
      put('d6e-cross-wake', debrisField, -0.18 + wake * 0.33, 0.01 + wake * 0.19, -5.53 - wake * 0.54, 0.22 + wake * 0.19).tumble(t * (0.9 + wake));
      travel([1.42, 0.82, 5.62, 0, 0, -4.91, 0.02, 42], [-0.68, 0.18, 4.18, 0, 0.02, -5.94, -0.01, 44]);
      break;
    }
    case 'd6e-static':
      bridgeShot(stage, set, 'sen', q, 'watch');
      put('d6e-scanner', scanner, 0.25, -0.12, -0.63, 0.9, -0.14).scan(t);
      put('d6e-static-gate', meridianGate, -0.55, -0.24, -1.81, 0.23, 0.18).open(t, 1);
      face(stage, 'sen', q, true);
      break;
    case 'd6e-wreck': {
      voidLight(stage, set, false);
      put('d6e-wreck-moon', moon, -3.82, 1.78, -11.9, 2.38, 0.13, -0.09).signal(0.16);
      put('d6e-one-wreck', () => wreckField(stage, 'meridian echo', 1), 0.45, 0.12, -4.5, 1.7, -0.27, 0.11, -0.17).drift(t);
      capital(stage, 'd6e-live-hull', -1.63, -0.35, -1.22, 0.76, 0.76, 0.03, -0.09, true);
      travel([1.86, 0.93, 3.8, 0.35, 0.1, -4.34, -0.06, 40], [0.53, 0.48, 2.83, 0.32, 0.02, -4.5, 0.04, 42]);
      break;
    }
    case 'd6e-count': {
      voidLight(stage, set, false);
      const wrecks = put('d6e-six-wrecks', () => wreckField(stage, 'six Meridian echoes', 6), 0, 0.07, -6.5, 1.56, 0.12, 0.02, -0.11);
      wrecks.drift(t);
      put('d6e-count-scrap', debrisField, 0, 0, 0, 0.32).tumble(t);
      capital(stage, 'd6e-count-hull', -1.45, -0.28, -1.32, 0.69, 0.76, 0.04, -0.09, true);
      travel([3.7, 1.63, 5.8, 0, 0.13, -6.51, -0.1, 45], [-3.13, 0.62, 4.92, 0, 0, -6.42, 0.05, 42]);
      break;
    }
    case 'd6e-six': {
      voidLight(stage, set, false);
      const wrecks = put('d6e-six-hero', () => wreckField(stage, 'wreck mirror', 6), -0.13, -0.04, -6.8, 1.66, -0.08, 0.02, -0.13);
      wrecks.drift(t);
      put('d6e-six-live', fighterFlight, 1.24, 0.33, -1.53, 0.93, 0.35).fly(t, 0.45);
      travel([-3.96, 1.65, 5.93, 0, 0.09, -6.55, -0.08, 45], [3.46, 0.67, 5.11, 0, 0, -6.71, 0.06, 42]);
      break;
    }
    case 'd6e-next': {
      voidLight(stage, set, false);
      const wrecks = put('d6e-next-wrecks', () => wreckField(stage, 'far wreck corridor', 6), -0.1, 0.1, -8.3, 1.54, 0.12, 0.02, -0.11);
      wrecks.drift(t);
      capital(stage, 'd6e-next-hull', -1.46 + q * 2.18, -0.24 + q * 0.18, -1.3 - q * 2.31, 0.83, 0.75, 0.04, -0.1, true);
      put('d6e-next-wing', fighterFlight, 0.94 + q * 1.34, 0.22 + q * 0.14, -1.88 - q * 2.16, 0.91, 0.32).fly(t, 0.92);
      travel([-0.42, 0.64, 3.98, 0, 0.05, -6.22, 0.03, 40], [1.08, 0.42, 4.36, 0.45, 0.02, -7.65, -0.03, 39]);
      break;
    }
    default:
      voidLight(stage, set, false);
      travel([0, 0.4, 3.2, 0, 0, -3, 0, 38], [0, 0.4, 3.2, 0, 0, -3, 0, 38]);
  }
}
