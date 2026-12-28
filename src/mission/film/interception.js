// The bow always advances towards screen left. The attack travels down and
// right to the planet. Build all cuts from one launch / impact clock.
import { parts, mount, tau, smooth, ink, steel, brass, iron, silver } from './workshop.js';
import { debrisField } from './fleet-foundry.js';
import { scar } from './scars.js';
import { interceptFx } from './intercept-fx.js';
import { moon, skiff } from './orrery.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const impacts = [
  [0, -1.41, 0.54, 0.48],
  [0.75, 0.55, 0.61, 0.57],
  [40 / 24, 1.82, 0.37, 0.38],
];
const heading = new T.Vector3(0.76, -0.61, -0.22).normalize();
const orientation = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), heading);

export function missile(stage) {
  const root = new T.Group(),
    shell = parts(stage);
  shell.tube(ink, 0, -0.05, 0, 0.069, 1.38, 0.07, null, 42);
  for (const [at, span, width, top, color] of [
    [0.59, 0.32, 0.089, 0.009, silver],
    [0.36, 0.13, 0.092, 0.088, ink],
    [0.28, 0.019, 0.094, 0.094, -0xff4415],
    [0.02, 0.48, 0.084, 0.088, steel],
    [-0.33, 0.17, 0.086, 0.086, iron],
    [-0.48, 0.101, 0.081, 0.082, brass],
    [-0.6, 0.101, 0.095, 0.078, iron],
    [-0.68, 0.071, 0.086, 0.071, steel],
  ])
    shell.tube(color, 0, at, 0, width, span, top, null, 36);
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      x = sin(a),
      z = cos(a);
    shell.rod(i % 2 ? brass : steel, [x * 0.084, -0.4, z * 0.084], [x * 0.084, 0.17, z * 0.084], 0.006, 0.006);
    if (i % 2) continue;
    shell.block(iron, x * 0.137, -0.49, z * 0.137, 0.018, 0.32, 0.16, 0.005, [0, a, 0]);
    shell.block(silver, x * 0.136, -0.355, z * 0.136, 0.019, 0.026, 0.155, 0.005, [0, a, 0]);
  }
  shell.build(root);
  const gas = new T.Mesh(
    new T.CylinderGeometry(0.016, 0.086, 5.9, 20, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;
    void main(){float f=pow(v.y,5.);float bands=pow(.5+.5*sin(v.y*83.),2.);
    gl_FragColor=vec4(mix(vec3(1.,.18,.025),vec3(1.,.97,.72),f),(.44+.42*f+.21*bands)*v.y);}`,
    }),
  );
  mount(root, gas, 0, -3.64, 0);
  const glow = stage.lamp(root, 0, -0.74, 0, true, 1.74);
  glow.material.color.setHex(0xff7a2a);
  const tip = stage.lamp(root, 0, 0.3, 0, true, 0.35);
  root.fly = (t) => {
    glow.material.opacity = 0.89 + 0.1 * sin(t * 82);
    gas.scale.x = gas.scale.z = 0.94 + 0.16 * sin(t * 71);
    tip.material.opacity = 0.34 + 0.43 * Math.pow(Math.max(0, sin(18 * t)), 4);
    root.quaternion.copy(orientation);
    root.rotateY(t * 1.68);
  };
  return root;
}

// Vale's Breakwater is a converted rescue tender. The twin service bays
// beneath its deck armour remain visible on both sides during the roll.
export function shieldShip(stage, outriggerWidth = 1.1) {
  const root = new T.Group(),
    b = parts(stage),
    lamps = [];
  const spine = skiff(stage);
  spine.rotation.y = -PI / 2;
  spine.scale.set(3.38, 2.24, 1.75);
  root.add(spine);
  for (const s of [-1, 1]) {
    const side = skiff(stage);
    side.rotation.y = -PI / 2;
    side.scale.set(2.38, 1.49, outriggerWidth);
    mount(root, side, 0.369 * s, -0.047, 0.148);
    // Armoured engine bells, recessed coolant jackets, steering vanes.
    for (const [x, y, r, z] of [
      [0.315, -0.044, 0.143, 1.38],
      [0.121, 0.074, 0.094, 1.57],
      [0.11, -0.123, 0.093, 1.57],
    ]) {
      for (const [d, length, w, h, c] of [
        [-0.34, 0.58, 0.73, 1.05, iron],
        [-0.111, 0.14, 1.14, 1.19, steel],
        [-0.017, 0.063, 0.98, 1.11, ink],
        [0.018, 0.019, 1.04, 0.96, brass],
        [0.031, 0.014, 0.87, 0.87, ink],
        [0.04, 0.013, 0.68, 0.66, -0x74d7ff],
      ]) {
        b.tube(c, x * s, y, z + d, r * w, length, r * h, [PI / 2, 0, 0], 36);
      }
      for (let j = 0; j < 24; j++) {
        const a = (j * tau) / 24;
        b.block(
          j % 2 ? silver : steel,
          x * s + r * 1.16 * sin(a),
          y + r * 1.16 * cos(a),
          z - 0.16,
          0.015,
          0.013,
          0.203,
          0.003,
          [0, 0, -a],
        );
      }
      lamps.push(stage.lamp(root, x * s, y, z + 0.086, false, 5.9 * r));
    }
    b.block(ink, s * 0.374, 0.003, 0.087, 0.204, 0.22, 1.96, 0.049);
    for (let j = 0; j < 18; j++) {
      const z = (j - 8.5) * 0.12 + 0.13;
      const x = 0.457 - 0.088 * Math.pow(Math.max(0, -z), 2);
      const y = 0.104 - 0.103 * z * z + 0.022 * cos(1.86 * j);
      // Every third shutter opens onto a bank of heat exchangers.
      if (j % 3 === 2) {
        for (let k = 0; k < 5; k++)
          b.block(steel, s * (x + 0.028), y + 0.021, z + (k - 2) * 0.022, 0.178, 0.096, 0.012, 0.004, [
            0,
            0,
            -s * 0.43,
          ]);
      } else {
        b.block(iron, s * x, y, z, 0.202, 0.133, 0.118, 0.013, [0, 0, -s * 0.43]);
        b.block(
          j === 3 || j === 5 ? 0xb6351a : j % 3 === 0 ? 0x869daa : silver,
          s * (x + 0.018),
          y + 0.037,
          z,
          0.185,
          0.084,
          0.112,
          0.012,
          [0, 0, -s * 0.43],
        );
        for (const h of [-1, 1])
          b.block(steel, s * (x + 0.084), y + 0.048, z + h * 0.037, 0.022, 0.005, 0.008, 0, [0, 0, -s * 0.43]);
      }
      b.block(ink, s * (x + 0.084), y - 0.086, z, 0.081, 0.054, 0.11, 0.007);
      for (let k = 0; k < 3; k++) {
        b.block((k + j) % 4 ? -0xffb454 : steel, s * (x + 0.126), y - 0.083, z + (k - 1) * 0.032, 0.008, 0.008, 0.018);
      }
      if (j % 3 === 0) b.rod(steel, [s * 0.488, -0.167, z], [s * (x + 0.076), y - 0.118, z - 0.092], 0.016);
    }
    for (let k = 0; k < 7; k++) {
      const frac = k / 7;
      b.block(
        k % 3 === 1 ? steel : iron,
        s * (0.37 - 0.22 * frac),
        0.01 - 0.079 * frac,
        -0.947 - 0.077 * k,
        0.14,
        0.176 - 0.089 * frac,
        0.129,
        0.028,
        [0.12, s * 0.378, -0.21 * s],
      );
      b.block(
        -0xffad61,
        s * (0.448 - 0.22 * frac),
        0.01 - 0.079 * frac,
        -0.947 - 0.077 * k,
        0.009,
        0.008,
        0.029,
        0.001,
      );
    }
    for (let j = 0; j < 6; j++) {
      b.block(steel, 0.445 * s, 0.395, 0.916 + 0.026 * j, 0.016, 0.189, 0.009, 0, [0.38, 0, -s * 0.26]);
    }
    b.block(iron, s * 0.307, 0.171, 0.857, 0.104, 0.68, 0.364, 0.032, [0.38, 0, -s * 0.26]);
    b.block(steel, s * 0.384, 0.456, 0.972, 0.06, 0.236, 0.336, 0.02, [0.38, 0, -s * 0.26]);
    b.block(-0xf13810, s * 0.418, 0.573, 1.01, 0.042, 0.014, 0.048);
  }
  for (let j = 0; j < 5; j++) {
    const w = 0.371 - 0.036 * j;
    b.block(iron, 0, 0.183 + j * 0.052, 0.426 + j * 0.041, w, 0.071, 0.644 - j * 0.09, 0.021);
    b.block(silver, 0, 0.212 + j * 0.052, 0.426 + j * 0.041, w + 0.02, 0.021, 0.653 - j * 0.09, 0.007);
    for (const s of [-1, 1])
      for (let i = 0; i < 9 - j; i++)
        b.block(
          (j + i) % 4 ? -0xffc874 : steel,
          s * w * 0.501,
          0.187 + j * 0.052,
          0.145 + j * 0.087 + 0.058 * i,
          0.008,
          0.008,
          0.035,
        );
  }
  for (let i = -1; i <= 1; i++) {
    b.rod(iron, [i * 0.061, 0.401, 0.64], [i * 0.061, 0.733 - 0.162 * Math.abs(i), 0.723], 0.023, 0.004);
    for (let j = 0; j < 3; j++) b.block(steel, i * 0.061, 0.455 + j * 0.032, 0.65 + 0.014 * j, 0.053, 0.007, 0.069);
  }
  b.build(root);
  root.animate = (t) =>
    lamps.forEach((v, i) => {
      v.material.opacity = 0.71 + 0.12 * sin(18 * t + i);
    });
  return root;
}

function warship(stage, x, y, z, yaw, pitch, roll) {
  const ship = stage.put('breakwater', shieldShip, x, y, z, 2.23, yaw, pitch, roll);
  ship.animate(stage.t);
  return ship;
}

export function intercept(stage, set, shot) {
  const { t, q, put, travel, light } = stage;
  set.orbit([0.12, 0.38, 0.61], [-0.28, 0.085, -1], [0.13, -0.805, -0.59]);
  light(0xffcd9a, 3.29, 1.54, -0.68, 0.38, -0.81);
  stage.rim.color.setHex(0x87c9ff);
  stage.fill.intensity = 0.19;
  put('moon', moon, 9.8, 4.4, -38, 6.7).signal(0.15);
  if (shot === 'incoming') {
    // Ride the first missile until the wingmen overtake the lens.
    for (let i = 0; i < 3; i++) {
      const lag = (q - 0.44) * (i === 0 ? 1.7 : i === 1 ? 13 : 21);
      const m = put(
        'spear' + i,
        missile,
        -0.3 + lag * 0.78,
        0.24 - lag * 0.61 + (i === 1 ? 1.09 : i === 2 ? -1.49 : 0),
        -0.1 - lag * 0.22 + (i === 1 ? -1.1 : i === 2 ? 0.61 : 0),
        i === 0 ? 1 : 0.64,
      );
      m.fly(t + i);
    }
    travel([-0.84, 0.3, 2.91, -0.5, 0.24, 0, -0.12, 33], [-2.42, 2.32, 5.26, 0.68, -0.94, -0.35, 0.166, 38]);
    return;
  }
  if (shot === 'turn') {
    warship(stage, 1.07 - 2.38 * q, 0.94 - 1.14 * q, 0, 2.71 - 1.48 * q, 0.09 - 0.31 * q, -0.83 + 0.94 * q);
    travel([1.83, 1.9, 5.21, 1.4, 0.97, 0.5, 0.15, 39], [0.05, 1.81, 9.63, -1.22, -0.24, 0.19, -0.19, 35]);
    return;
  }
  const dt = shot === 'impact' ? t - 3 : 6 + t;
  const kick = impacts.reduce((m, [at]) => m + (dt >= at ? Math.exp(-4.3 * (dt - at)) : 0), 0);
  const advance = Math.min(dt, 0.1);
  const hullX = -1.6 * advance - 0.24 * Math.max(0, dt);
  const hullY = advance * 0.53 - 0.083 * Math.max(0, dt);
  const ship = warship(stage, hullX, hullY, 0, 1.28 + 0.007 * dt, -0.067 + 0.005 * dt, 0.08 - 0.018 * dt);
  for (let i = 0; i < impacts.length; i++) {
    const [at, x, y, z] = impacts[i],
      age = dt - at;
    if (age < 0) {
      const speed = 4.25;
      put(
        'spear' + i,
        missile,
        x - 0.24 * at + age * speed * heading.x,
        y - 0.083 * at + age * speed * heading.y,
        z + age * speed * heading.z,
        0.63,
      ).fly(t + i);
    } else {
      // Anchor each hole to its own shutter. The stern leaves the hit
      // coordinates as the wounded ship rolls and continues its descent.
      const wound = ship.localToWorld(new T.Vector3(-0.59, 0.071, [-0.544, 0.412, 1.004][i]));
      put(
        'scar' + i,
        scar,
        wound.x,
        wound.y,
        wound.z,
        i === 0 ? 0.87 : 0.72,
        ship.rotation.y - PI / 2,
        0,
        -0.12 * i,
      ).burn(age);
      if (age < 6)
        put('rupture' + i, interceptFx, x + hullX, y + hullY, z, i === 0 ? 1 : 0.82, 0, 0, -0.13 * i).hit(age);
    }
  }
  if (shot === 'impact') {
    const tremor = kick * 0.086 * sin(76 * t);
    travel(
      [2.26, 2.49, 14.82, -0.47, 0.74, 0.4, -0.043, 38],
      [-3.6, 1.3, 7.12, -1.22, -0.28, 0.2, 0.13, 36],
      smooth(0, 6, t),
    );
    stage.camera.rotateZ(tremor * 0.38);
    stage.camera.position.x += tremor;
    stage.camera.position.y += kick * 0.098 * cos(57 * t);
  } else {
    put('fragments', debrisField, 0, 0, 0.09, 1.03).tumble(t);
    travel([-6.9, -0.07, 11.1, -1.36, -0.42, -0.64, 0.16, 39], [-7.4, 0.7, 16.37, -3.86, -0.34, -0.4, 0.22, 36]);
  }
}
