import { parts, turntable } from './terrain-assembly.mjs';

const T = globalThis.THREE;
const { PI, sin, cos } = Math,
  tau = PI * 2,
  both = [-1, 1];
const coal = 0x172130,
  steel = 0x566979,
  glass = 0x14394a,
  pale = 0x97afbf,
  white = 0xe6e7dc,
  ochre = 0xf3a033,
  brass = 0xd59b59,
  orange = 0xd65827,
  oxide = 0x883e24,
  enamel = 0x198b89,
  copper = 0xbd6a3b,
  verdigris = 0x397b70;
const lamp = -0xffb458,
  ice = -0x79f5ff,
  red = -0xff3b20,
  lime = -0xb0ff55,
  violet = -0xd2a0ff;

// A drum's axis faces the audience. Fittings are built in the part's local
// frame so a change of heading keeps shafts and pivots mechanically aligned.
function drum(b, x, y, z, r, d, c, top = r, n = 20) {
  b.part(new T.CylinderGeometry(top, r, d, n).rotateX(PI / 2), c, x, y, z);
}
function dome(b, x, y, z, r, h, c) {
  b.part(new T.SphereGeometry(1, 24, 10, 0, tau, 0, PI / 2).scale(r, h, r), c, x, y, z);
}
function flange(b, x, y, z, r, c) {
  for (let i = 0; i < 12; i++)
    b.tube(x + sin((i * tau) / 12) * r, y, z + cos((i * tau) / 12) * r, 0.058, 0.082, c, 0.058, 6);
}
function brace(b, x, y, z, w, h, c) {
  for (const side of both) b.rod([x - side * w, y, z], [x + side * w, y + h, z], 0.055, c);
}
function rail(b, r, y, n, c = steel) {
  b.hoop(0, y + 0.45, 0, r, 0.028, c);
  for (let i = 0; i < n; i++)
    b.tube(sin((i * tau) / n) * r, y + 0.22, cos((i * tau) / n) * r, 0.026, 0.45, c, 0.026, 6);
}
function rotor(n, r, blade, cap) {
  const b = parts();
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n;
    b.box(cos(a) * 0.57 * r, sin(a) * 0.57 * r, 0, 0.8 * r, 0.22 * r, 0.068, blade, a - 0.17);
    b.box(cos(a) * 0.82 * r, sin(a) * 0.82 * r, 0.043, 0.15 * r, 0.205 * r, 0.03, cap, a - 0.17);
  }
  drum(b, 0, 0, 0, 0.23 * r, 0.28, coal, 0.18 * r);
  drum(b, 0, 0, 0.17, 0.12 * r, 0.087, cap);
  return b.mesh();
}

// Reedbank. Eight broad copper vanes are balanced by a tail fin fixed to
// the top of a splayed, cross-braced trestle.
function mill() {
  const b = parts(),
    fan = parts();
  for (const x of both)
    for (const z of both) {
      b.rod([x * 1.22, -0.39, z * 1.22], [x * 0.37, 3.55, z * 0.37], 0.127, oxide);
      b.rod([x * 1.08, 0.29, z * 1.08], [-x * 0.53, 2.84, z * 0.53], 0.061, brass);
      b.tube(x * 1.13, 0.17, z * 1.13, 0.18, 0.25, steel);
      b.box(x * 0.94, 1.02, z * 0.94, 0.26, 0.15, 0.27, ochre);
    }
  b.box(0, 1.04, 0, 2.24, 0.18, 2.24, copper);
  b.box(0, 2.81, 0, 1.58, 0.19, 1.46, steel);
  b.tube(0, 3.22, 0, 0.55, 0.67, enamel, 0.58, 8);
  b.box(0, 3.49, -0.24, 0.94, 0.67, 1.46, white);
  b.rod([0, 3.46, -0.73], [0, 3.82, -2.23], 0.067, coal);
  b.box(0, 3.83, -2.07, 0.088, 0.94, 0.72, orange);
  b.box(0, 3.96, -2.08, 0.097, 0.15, 0.74, white);
  drum(b, 0, 3.51, 0.65, 0.28, 1.42, steel);
  fan.hoop(0, 0, 0, 2.17, 0.032, brass, 0);
  fan.hoop(0, 0, 0, 0.91, 0.041, steel, 0);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    fan.rod([0, 0, 0], [2.27 * cos(a), 2.27 * sin(a), 0], 0.044, coal);
    const wing = new T.CylinderGeometry(0.28, 0.096, 1.31, 4)
      .scale(1, 1, 0.35)
      .rotateY(0.59)
      .rotateZ(a - PI / 2);
    fan.part(wing, i % 2 ? copper : ochre, 1.59 * cos(a), 1.59 * sin(a), 0.09);
    fan.box(1.96 * cos(a), 1.96 * sin(a), 0.22, 0.14, 0.37, 0.037, white, a, 0);
  }
  drum(fan, 0, 0, 0, 0.49, 0.49, verdigris, 0.37);
  drum(fan, 0, 0, 0.27, 0.31, 0.12, brass, 0.21);
  drum(fan, 0, 0, 0.36, 0.14, 0.08, lamp);
  return [
    b.mesh(),
    fan.mesh(),
    (m, t) => {
      m.position.set(0, 3.51, 1.18);
      m.rotation.z = t * 0.81;
    },
  ];
}

function sluice() {
  const b = parts(),
    impeller = rotor(7, 0.82, steel, ice);
  b.box(0, 0.07, 0, 5.82, 0.43, 2.67, coal);
  b.box(0, 1.43, -0.53, 5.27, 2.52, 1.42, pale);
  for (const k of [-1, 0, 1]) {
    const x = k * 2.49;
    b.box(x, 1.84, 0, 0.49, 3.56, 2.34, steel);
    b.box(x, 2.66, 1.18, 0.47, 0.53, 0.088, ochre);
    b.box(x, 2.93, 1.23, 0.32, 0.074, 0.044, lamp);
    b.box(x, 3.71, 0, 0.66, 0.27, 2.56, pale);
    b.tube(x, 4.01, -0.76, 0.19, 0.38, coal);
    b.tube(x, 4.24, -0.76, 0.12, 0.104, red);
  }
  for (const side of both) {
    const x = side * 1.24;
    drum(b, x, 1.43, 0.49, 1.059, 0.71, coal);
    b.hoop(x, 1.43, 0.97, 0.97, 0.101, pale, 0);
    b.hoop(x, 1.43, 1.02, 0.845, 0.022, ice, 0);
    b.box(x, 3.03, 0, 2.12, 0.61, 1.37, enamel);
    for (let k = 0; k < 9; k++) b.box(x - 0.83 + k * 0.21, 3.01, 0.716, 0.113, 0.35, 0.063, coal);
    b.box(x, 3.43, 0, 2.27, 0.13, 1.43, white);
    b.rod([x, 0.25, 1.4], [x, 2.61, 1.4], 0.035, pale);
  }
  return [
    b.mesh(),
    [impeller, impeller],
    (m, t, i) => {
      m.position.set(i ? 1.24 : -1.24, 1.43, 1.13);
      m.rotation.z = t * (i ? 1.91 : -1.91);
    },
  ];
}

function belfry() {
  const b = parts(),
    bell = parts();
  b.tube(0, 0.03, 0, 2.17, 0.54, steel, 1.84, 8);
  b.tube(0, 0.41, 0, 1.86, 0.22, white, 1.69, 8);
  for (const x of both)
    for (const z of both) {
      b.tube(1.26 * x, 2.19, z * 0.86, 0.18, 3.42, copper, 0.135, 8);
      b.tube(1.26 * x, 0.73, z * 0.86, 0.29, 0.55, brass, 0.22, 8);
      b.box(1.26 * x, 3.28, z * 0.86, 0.49, 0.18, 0.48, brass);
      b.rod([1.26 * x, 2.66, z * 0.86], [0.44 * x, 3.52, z * 0.86], 0.073, brass);
    }
  b.box(0, 3.53, 0, 3.34, 0.21, 2.41, oxide);
  b.box(0, 3.77, 0, 3.98, 0.26, 2.74, verdigris);
  b.box(0, 3.65, 1.36, 3.98, 0.062, 0.049, lamp);
  b.part(new T.CylinderGeometry(0.065, 2.06, 1.02, 4).rotateY(PI / 4).scale(1.47, 1, 1), enamel, 0, 4.37, 0);
  b.tube(0, 4.88, 0, 0.076, 0.39, brass, 0.037, 8);
  b.rod([-1.34, 3.17, 0], [1.34, 3.17, 0], 0.132, steel);
  const bowl = [
    [0.12, -0.1],
    [0.46, -0.26],
    [0.61, -0.41],
    [0.69, -0.76],
    [0.73, -1.32],
    [0.86, -1.57],
    [1.03, -1.72],
    [1.03, -1.84],
    [0.92, -1.84],
    [0.79, -1.64],
    [0.59, -1.37],
    [0.54, -0.78],
    [0.32, -0.35],
    [0.12, -0.24],
  ];
  bell.part(new T.LatheGeometry(bowl.map(([x, y]) => new T.Vector2(x, y)).reverse(), 32), brass, 0, 0, 0);
  bell.hoop(0, -0.75, 0, 0.682, 0.071, copper);
  bell.hoop(0, -1.58, 0, 0.87, 0.058, copper);
  bell.hoop(0, -1.73, 0, 1.021, 0.034, lamp);
  bell.tube(0, -0.97, 0, 0.069, 2.18, steel);
  bell.part(new T.SphereGeometry(0.184, 12, 9), copper, 0, -2.14, 0);
  return [
    b.mesh(),
    bell.mesh(),
    (m, t) => {
      m.position.y = 3.17;
      m.rotation.x = 0.46 * sin(t * 1.76);
    },
  ];
}

function harvest() {
  const b = parts();
  b.box(0, 0.078, 0, 5.37, 0.29, 2.66, steel);
  for (const s of [-1, 0, 1]) {
    const x = s * 1.69,
      z = s ? 0.073 : -0.48,
      h = s ? 3.52 : 4.27;
    b.tube(x, h / 2, z, 0.787, h, s ? white : ochre, 0.787, 20);
    for (let i = 1; i < h * 2; i++) b.hoop(x, i * 0.49, z, 0.79, 0.016, steel);
    b.tube(x, h - 0.46, z, 0.8, 0.42, s ? ochre : enamel);
    b.tube(x, h + 0.21, z, 0.89, 0.49, verdigris, 0.24, 20);
    b.tube(x, h + 0.54, z, 0.28, 0.172, brass);
    b.box(x, h - 0.46, z + 0.806, 0.46, 0.26, 0.059, coal);
    b.box(x, h - 0.46, z + 0.841, 0.31, 0.039, 0.018, lamp);
    for (const side of both)
      b.rod([x + side * 0.34, 0.1, z - 0.68], [x + side * 0.34, h + 0.62, z - 0.68], 0.051, steel);
  }
  b.box(0, 4.16, -0.65, 4.28, 0.21, 0.37, coal);
  b.box(0, 4.31, -0.68, 4.37, 0.12, 0.42, brass);
  b.box(0, 1.27, 0.91, 1.87, 2.33, 0.71, orange);
  b.box(0, 2.41, 0.96, 2.09, 0.24, 0.88, white);
  drum(b, 0, 1.48, 1.33, 0.78, 0.22, coal);
  b.hoop(0, 1.48, 1.5, 0.73, 0.064, pale, 0);
  return [
    b.mesh(),
    rotor(6, 0.68, pale, ochre),
    (m, t) => {
      m.position.set(0, 1.48, 1.5);
      m.rotation.z = -2.7 * t;
    },
  ];
}

function lantern() {
  const b = parts(),
    coil = parts();
  turntable(b, 1.31);
  b.tube(0, 3.19, 0, 0.51, 5.65, steel, 0.22, 8);
  for (const s of both) {
    b.rod([s * 0.84, 0.32, 0], [s * 0.24, 4.68, 0], 0.122, verdigris);
    b.rod([s * 0.41, 2.04, 0], [s * 1.78, 3.32, 0], 0.092, brass);
  }
  b.box(0, 3.34, 0, 4.39, 0.32, 0.81, coal);
  b.box(0, 3.51, 0, 4.52, 0.087, 0.87, brass);
  for (const s of [-1, 0, 1]) {
    const x = 1.61 * s,
      y = s ? 4.51 : 5.58;
    b.tube(x, (y + 3.14) / 2, 0, 0.23, y - 3, steel);
    b.tube(x, y, 0, 0.36, 1.2, lime, 0.36, 10);
    for (const k of both) {
      b.tube(x, y + k * 0.64, 0, 0.58, 0.21, pale, 0.51, 12);
      b.tube(x, y + k * 0.84, 0, 0.44, 0.19, coal, 0.28, 12);
      b.tube(x + k * 0.39, y, 0, 0.044, 1.17, coal);
      b.tube(x, y, k * 0.39, 0.044, 1.17, coal);
    }
    b.tube(x, y + 1.08, 0, 0.062, 0.27, brass);
    b.tube(x, y + 1.23, 0, 0.094, 0.091, red);
    for (let i = -1; i <= 1; i++) b.hoop(x, y + i * 0.24, 0, 0.414, 0.029, glass);
    if (s) b.rod([x, y + 1.12, 0], [0, 6.57, 0], 0.021, steel);
  }
  for (const s of both) {
    coil.hoop(0, 0, 0, 1.03, 0.052, lime, PI / 2, PI * 0.78, s > 0 ? 0 : PI);
    coil.box(s * 1.01, 0, 0, 0.26, 0.55, 0.25, brass);
  }
  return [
    b.mesh(),
    coil.mesh(),
    (m, t) => {
      m.position.y = 1.78 + 0.38 * sin(t * 1.84);
      m.rotation.y = 0.93 * t;
    },
  ];
}

function assembly() {
  const b = parts(),
    vane = parts();
  b.tube(0, 0.01, 0, 2.87, 0.43, steel, 2.68, 12);
  b.tube(0, 0.32, 0, 2.59, 0.25, white, 2.44, 12);
  b.tube(0, 1.36, 0, 1.68, 1.92, glass, 1.68, 16);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * tau) / 16,
      x = sin(a),
      z = cos(a);
    b.tube(x * 2.08, 1.43, z * 2.08, 0.146, 1.94, white, 0.113, 8);
    b.tube(x * 2.08, 2.26, z * 2.08, 0.227, 0.21, brass, 0.24, 8);
    b.tube(x * 2.08, 0.62, z * 2.08, 0.241, 0.34, pale, 0.18, 8);
    b.box(x * 1.69, 1.23, z * 1.69, 0.24, 1.26, 0.07, i % 2 ? lamp : copper, 0, a);
  }
  for (let i = 0; i < 4; i++) b.box(0, 0.47 - 0.11 * i, 2.27 + i * 0.19, 1.29, 0.16, 0.36, pale);
  b.tube(0, 2.46, 0, 2.52, 0.31, white, 2.64, 16);
  b.tube(0, 2.72, 0, 2.37, 0.28, verdigris, 2.04, 16);
  b.hoop(0, 2.55, 0, 2.618, 0.034, lamp);
  dome(b, 0, 2.78, 0, 2.13, 1.11, copper);
  for (let i = 0; i < 12; i++) {
    const rib = new T.TorusGeometry(1, 0.024, 5, 16, PI / 2).scale(2.14, 1.158, 1).rotateY((tau * i) / 12);
    b.part(rib, brass, 0, 2.78, 0);
  }
  b.tube(0, 3.94, 0, 0.34, 0.28, verdigris, 0.25, 12);
  b.tube(0, 4.31, 0, 0.036, 0.71, brass);
  vane.box(0.31, 0, 0, 0.62, 0.24, 0.037, enamel);
  vane.box(0.31, 0.026, 0.024, 0.62, 0.047, 0.023, white);
  return [
    b.mesh(),
    vane.mesh(),
    (m, t) => {
      m.position.y = 4.47;
      m.rotation.y = 0.42 * sin(0.78 * t);
    },
  ];
}

// Nacre. Open petals reveal a luminous throat behind the primary reflector.
// The whole acoustic assembly nods around two stationary side bearings.
function conch() {
  const b = parts(),
    shell = parts();
  turntable(b, 1.8);
  b.tube(0, 0.89, 0, 1.02, 1.08, pale, 0.79, 12);
  for (const s of both) {
    b.rod([s * 0.54, 0.98, 0], [s * 1.36, 2.91, 0], 0.22, coal);
    b.rod([s * 1.22, 0.36, 0.17], [s * 1.48, 2.43, 0.17], 0.094, white);
    b.rod([s * 0.44, 2.94, 0], [s * 1.62, 2.94, 0], 0.26, steel);
  }
  drum(shell, 0, 0, -0.44, 0.62, 1.81, coal, 0.43);
  drum(shell, 0, 0, 0.45, 0.37, 0.14, ice, 0.23);
  const ribs = [
    [0.53, -1.02],
    [0.69, -0.57],
    [1.02, -0.16],
    [1.52, 0.24],
    [2.26, 0.51],
    [2.36, 0.67],
    [2.36, 0.76],
    [1.57, 0.46],
    [0.87, 0.03],
    [0.54, -0.46],
    [0.53, -1.02],
  ].map(([r, z]) => new T.Vector2(r, z));
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20;
    shell.part(new T.LatheGeometry(ribs, 4, a, 0.289).rotateX(PI / 2), i % 4 === 0 ? enamel : white, 0, 0, 0);
    shell.rod([0.68 * sin(a), -0.68 * cos(a), -0.57], [2.35 * sin(a), -2.35 * cos(a), 0.64], 0.027, pale);
    if (i % 4 === 0) shell.box(2.31 * sin(a), -2.31 * cos(a), 0.77, 0.27, 0.11, 0.13, ice, a);
  }
  shell.hoop(0, 0, 0.14, 1.16, 0.061, ice, 0);
  shell.hoop(0, 0, 0.48, 1.68, 0.033, copper, 0);
  shell.hoop(0, 0, 0.72, 2.32, 0.054, pale, 0);
  shell.hoop(0, 0, 0.79, 2.29, 0.019, ice, 0);
  shell.hoop(0, 0, -1.13, 0.72, 0.051, steel, 0);
  return [
    b.mesh(),
    shell.mesh(),
    (m, t) => {
      m.position.y = 2.94;
      m.rotation.x = -0.29 + 0.18 * sin(0.61 * t);
    },
  ];
}

// Tern Graveyard. The frame is cracked where its missing panels were torn
// away. Only the docking clamps and the ring below the wreck remain fixed.
function derelict() {
  const b = parts(),
    ship = parts();
  b.tube(0, 0.03, 0, 1.64, 0.27, coal, 1.45, 10);
  b.hoop(0, 0.16, 0, 1.27, 0.036, red);
  for (const s of both) b.box(1.67 * s, 0.22, 0, 0.59, 0.41, 2.41, oxide);
  drum(ship, 0, 0, 0, 0.75, 3.33, steel, 0.84, 10);
  drum(ship, 0, 0, 1.61, 0.91, 0.65, orange, 0.52, 10);
  drum(ship, 0, 0, 1.94, 0.48, 0.23, pale, 0.38, 10);
  drum(ship, 0, 0, 2.03, 0.25, 0.26, glass, 0.21, 10);
  drum(ship, 0, 0, -1.68, 0.52, 0.57, coal, 0.76, 12);
  for (let i = -2; i <= 2; i++) ship.hoop(0, 0, 0.61 * i, 0.84, 0.069, i % 2 ? oxide : white, 0);
  for (const s of both) {
    ship.box(s * 1.86, 0, 0, 3.43, 0.12, 0.23, copper);
    ship.box(s * 0.87, 0, 0, 0.46, 0.68, 0.78, oxide);
    for (let k = 0; k < 3; k++) {
      for (let j = -2; j <= 2; j++) {
        if ((s === 1 && k === 2 && j >= 0) || (s === -1 && k >= 1 && j === -2)) continue;
        ship.box(s * (1.46 + 0.77 * k), 0, 0.49 * j, 0.717, 0.084, 0.46, 0x344562);
        ship.box(s * (1.46 + 0.77 * k), 0.051, 0.49 * j, 0.663, 0.023, 0.033, 0x699baf);
        ship.box(s * (1.84 + 0.77 * k), 0, 0.49 * j, 0.049, 0.141, 0.51, brass);
      }
    }
    ship.box(s * 2.39, 0.04, -1.18, 2.48, 0.067, 0.065, brass);
  }
  ship.box(0, 0.76, 0, 1.11, 0.37, 1.31, white);
  ship.box(0, 0.95, 0.22, 0.86, 0.14, 0.72, oxide);
  ship.tube(0, 1.27, 0.2, 0.034, 0.54, pale);
  ship.tube(0, 1.58, 0.2, 0.067, 0.12, red);
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7;
    ship.box(
      1.72 * cos(a),
      1.23 * sin(a),
      1.53 + 0.82 * sin(5 * a),
      0.14,
      0.084,
      0.33,
      i % 2 ? oxide : pale,
      a,
    );
  }
  return [
    b.mesh(),
    ship.mesh(),
    (m, t) => {
      m.position.y = 2.16 + 0.142 * sin(0.83 * t);
      m.rotation.set(0.21 + 0.14 * sin(0.23 * t), 0.087 * t, 0.16 + 0.18 * cos(0.31 * t), 'YXZ');
    },
  ];
}

function organ() {
  const b = parts(),
    note = parts();
  b.box(0, 0.06, 0, 5.57, 0.36, 2.37, coal);
  b.box(0, 0.36, 0, 5.12, 0.28, 2.11, pale);
  b.box(0, 0.57, 0, 4.79, 0.21, 1.77, 0x715573);
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.697,
      z = 0.26 * Math.abs(i) - 0.46,
      h = 6.48 - 0.81 * Math.abs(i);
    b.tube(x, h * 0.5, z, 0.284, h, glass, 0.284, 12);
    b.tube(x, 1.23, z, 0.331, 1.21, white, 0.324, 12);
    b.tube(x, h - 0.057, z, 0.332, 0.259, brass, 0.302, 12);
    b.tube(x, h + 0.088, z, 0.224, 0.056, coal, 0.221, 12);
    b.tube(x, h + 0.13, z, 0.19, 0.037, violet, 0.19, 12);
    b.box(x, 1.3, z + 0.329, 0.14, 0.56, 0.058, coal);
    b.box(x, 1.24, z + 0.366, 0.076, 0.32, 0.04, i % 2 ? ice : violet);
    for (const side of both)
      b.box(x + side * 0.184, (h + 1.66) * 0.5, z + 0.223, 0.052, h - 1.74, 0.091, pale);
    for (let k = 0; k < 3; k++) b.hoop(x, h - 0.29 - k * 0.091, z, 0.293, 0.024, brass);
    b.box(x, h * 0.51 + 0.71, z + 0.278, 0.047, h - 2, 0.041, i % 2 ? ice : violet);
    b.box(x, 0.72, 0.79, 0.34, 0.16, 0.78, coal);
    b.box(x, 0.84, 1.03, 0.27, 0.067, 0.37, white);
  }
  note.tube(0, 0, 0, 0.296, 0.37, violet, 0.296, 12);
  note.hoop(0, 0.24, 0, 0.307, 0.032, white);
  note.hoop(0, -0.24, 0, 0.307, 0.032, white);
  return [
    b.mesh(),
    Array(7).fill(note.mesh()),
    (m, t, i) => {
      const n = Math.abs(i - 3);
      m.position.set(
        (i - 3) * 0.697,
        2.16 + (3.68 - 0.81 * n) * (0.5 + 0.5 * sin(1.77 * t - i * 1.34)),
        0.26 * n - 0.46,
      );
    },
  ];
}

function shutter() {
  const b = parts(),
    iris = parts();
  turntable(b, 1.73);
  b.box(0, 0.59, 0, 2.37, 0.54, 1.49, pale);
  for (const k of both) {
    b.rod([k * 0.58, 0.43, -0.22], [k * 2.19, 2.72, -0.22], 0.18, steel);
    b.rod([k * 1.19, 0.46, 0.18], [k * 2.23, 3.07, 0.18], 0.072, white);
    drum(b, k * 2.32, 3.14, 0, 0.27, 0.74, pale);
    drum(b, k * 2.32, 3.14, 0.41, 0.12, 0.082, ice);
  }
  b.hoop(0, 3.14, 0, 2.25, 0.168, pale, 0);
  b.hoop(0, 3.14, 0.109, 2.28, 0.051, coal, 0);
  b.hoop(0, 3.14, 0.213, 2.12, 0.023, ice, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    iris.box(cos(a) * 1.29, sin(a) * 1.29, 0.13, 0.87, 1.46, 0.084, i % 3 ? 0x0f121b : 0x222a3a, a - 1.99);
    iris.box(cos(a) * 1.67, sin(a) * 1.67, 0.21, 0.29, 0.49, 0.045, i % 3 ? steel : pale, a - 1.99);
    iris.box(cos(a) * 0.98, sin(a) * 0.98, 0.24, 0.072, 0.79, 0.036, i % 3 ? glass : ice, a - 1.99);
    b.box(cos(a) * 2.29, 3.14 + sin(a) * 2.29, 0.19, 0.37, 0.33, 0.24, coal, a);
    b.box(cos(a) * 2.29, 3.14 + sin(a) * 2.29, 0.34, 0.24, 0.18, 0.07, white, a);
  }
  iris.hoop(0, 0, 0.19, 0.68, 0.049, ice, 0);
  drum(iris, 0, 0, 0, 0.51, 0.29, coal, 0.41);
  drum(iris, 0, 0, 0.18, 0.35, 0.14, glass, 0.23);
  drum(iris, 0, 0, 0.29, 0.17, 0.094, ice);
  return [
    b.mesh(),
    iris.mesh(),
    (m, t) => {
      m.position.y = 3.14;
      m.rotation.z = 0.38 * t + 0.41 * sin(0.83 * t);
    },
  ];
}

function drydock() {
  const b = parts(),
    boat = parts();
  b.box(0, 0.03, 0, 6.48, 0.35, 3.51, coal);
  b.box(0, 0.31, 0, 6.23, 0.25, 3.13, steel);
  for (const s of both) {
    b.box(0, 0.48, s * 1.46, 6.35, 0.18, 0.19, ochre);
    b.box(0, 3.98, s * 1.43, 5.83, 0.29, 0.31, ochre);
    b.box(0, 4.18, s * 1.43, 6.17, 0.13, 0.14, pale);
    for (let i = -2; i <= 2; i++) {
      const x = 1.35 * i;
      b.rod([x, 0.31, s * 1.31], [x, 1.31, s * 2.14], 0.17, brass);
      b.rod([x, 1.31, s * 2.14], [x, 3.1, s * 2.14], 0.17, steel);
      b.rod([x, 3.1, s * 2.14], [x, 4.04, s * 1.43], 0.17, white);
      b.box(x, 2.97, s * 2.14, 0.41, 0.59, 0.41, coal);
      b.box(x, 2.97, s * 2.35, 0.19, 0.27, 0.045, lamp);
      b.rod([x, 0.67, s * 1.5], [x, 1.15, s * 0.64], 0.12, pale);
      if (i % 2) b.rod([x, 4.03, s * 1.43], [x, 4.63, 0], 0.103, white);
    }
  }
  b.box(0, 4.64, 0, 3.24, 0.21, 0.37, steel);
  b.box(0, 4.49, 0, 2.78, 0.082, 0.32, lamp);
  boat.part(new T.CylinderGeometry(0.37, 0.73, 4.53, 8).rotateZ(-PI / 2), pale, 0, 0, 0);
  boat.part(new T.CylinderGeometry(0.073, 0.39, 0.69, 8).rotateZ(-PI / 2), ochre, 2.49, 0, 0);
  boat.box(-0.73, 0.52, 0, 1.65, 0.53, 0.63, white);
  boat.box(-0.72, 0.78, 0, 0.91, 0.27, 0.61, glass);
  for (const s of both) {
    boat.box(-0.76, 0, 0.62 * s, 2.71, 0.28, 0.43, oxide);
    boat.box(-0.41, 0.064, 0.85 * s, 1.31, 0.079, 0.03, lamp);
    boat.box(-2.13, 0, 0.61 * s, 0.46, 0.41, 0.57, coal);
  }
  return [
    b.mesh(),
    boat.mesh(),
    (m, t) => {
      m.position.set(0.23 * sin(t * 0.51), 2.32 + 0.27 * sin(t * 0.84), 0);
      m.rotation.x = 0.073 * cos(t * 0.79);
    },
  ];
}

function prism() {
  const b = parts(),
    gem = parts();
  turntable(b, 1.98);
  b.tube(0, 0.57, 0, 1.26, 0.51, verdigris, 0.73, 6);
  b.hoop(0, 0.81, 0, 0.81, 0.063, ice);
  for (let i = 0; i < 3; i++) {
    const a = ((i + 0.5) * tau) / 3,
      x = sin(a),
      z = cos(a);
    const point = (r, y) => [r * x, y, r * z];
    b.rod(point(1, 0.21), point(2.24, 2.48), 0.247, glass);
    b.rod(point(2.24, 2.48), point(1.84, 5.19), 0.18, pale);
    b.rod(point(1.84, 5.19), point(1.4, 5.83), 0.14, brass);
    b.rod(point(2.02, 2.48), point(1.65, 5.01), 0.038, ice);
    b.rod(point(1.41, 5.83), point(1.14, 5.88), 0.085, ice);
    b.tube(2.21 * x, 2.46, 2.21 * z, 0.294, 0.61, brass, 0.28, 6);
    b.tube(2.21 * x, 2.46, 2.21 * z, 0.299, 0.153, ice, 0.29, 6);
    b.rod(point(1.94, 2.37), point(1.16, 0.63), 0.044, ice);
  }
  gem.part(new T.OctahedronGeometry(1).scale(1.14, 1.88, 1.14), 0x2ab6ce, 0, 0, 0);
  for (const k of both) {
    for (let i = 0; i < 4; i++) {
      const x = cos((i * PI) / 2),
        z = sin((i * PI) / 2);
      gem.rod([1.16 * x, 0, 1.16 * z], [0, k * 1.91, 0], 0.047, ice);
      gem.rod([1.16 * x, 0, 1.16 * z], [-z * 1.16, 0, x * 1.16], 0.03, brass);
    }
    gem.tube(0, k * 1.61, 0, k > 0 ? 0.284 : 0, 0.71, white, k > 0 ? 0 : 0.284, 4);
  }
  gem.hoop(0, 0, 0, 1.41, 0.043, ice, 0.76, PI * 1.73);
  gem.hoop(0, 0, 0, 1.29, 0.031, violet, -0.94, PI * 1.46);
  return [
    b.mesh(),
    gem.mesh(),
    (m, t) => {
      m.position.y = 3.31 + 0.17 * cos(t * 1.21);
      m.rotation.y = t * 0.73;
    },
  ];
}

// A lightkeeper's cottage, once reachable only at low tide.
function beacon() {
  const b = parts(),
    lens = parts();
  b.tube(0, 0.014, 0, 2.12, 0.52, steel, 1.81, 12);
  b.tube(0, 0.41, 0, 1.77, 0.27, pale, 1.59, 12);
  for (let i = 0; i < 5; i++) {
    const r = 1.02 - i * 0.084;
    b.tube(0, 0.96 + i * 0.94, 0, r, 0.944, i % 2 ? 0xc43a26 : white, r - 0.084, 18);
  }
  b.tube(0, 5.21, 0, 0.71, 0.26, coal, 1.16);
  b.tube(0, 5.41, 0, 1.19, 0.16, white, 1.07);
  rail(b, 1.04, 5.48, 15);
  b.tube(0, 5.62, 0, 0.66, 0.29, coal);
  for (let i = 0; i < 6; i++)
    b.tube(sin((i * tau) / 6) * 0.62, 6.06, cos((i * tau) / 6) * 0.62, 0.039, 0.94, brass);
  b.tube(0, 6.54, 0, 0.86, 0.22, oxide, 0.59);
  dome(b, 0, 6.62, 0, 0.62, 0.29, orange);
  b.tube(0, 7, 0, 0.051, 0.42, brass, 0.021, 8);
  b.tube(0, 7.2, 0, 0.067, 0.081, red);
  b.box(-1.25, 0.98, 0.33, 1.06, 1.31, 1.79, white);
  for (const s of both) b.box(-1.25 + s * 0.33, 1.73, 0.33, 0.91, 0.156, 1.94, oxide, -s * 0.53);
  b.box(-1.25, 0.97, 1.24, 0.48, 0.91, 0.084, enamel);
  b.box(0, 1.22, 0.94, 0.51, 1.31, 0.18, verdigris);
  for (let i = 0; i < 3; i++) b.box(0, 2.76 + i * 0.93, 0.86 - i * 0.091, 0.16, 0.33, 0.064, glass);
  lens.tube(0, 6.08, 0, 0.31, 0.65, lamp, 0.31, 12);
  for (const s of both) {
    drum(lens, 0, 6.08, s * 0.34, 0.31, 0.29, brass);
    drum(lens, 0, 6.08, s * 0.52, 0.27, 0.13, lamp);
    for (let i = -2; i <= 2; i++) lens.box(0, 6.08 + i * 0.092, s * 0.59, 0.37, 0.021, 0.087, white);
  }
  return [b.mesh(), lens.mesh(), (m, t) => (m.rotation.y = t * 1.08)];
}

function crane() {
  const b = parts(),
    trolley = parts();
  for (const x of [-2.16, 2.16])
    for (const z of both) {
      b.box(x, 0.16, z * 0.99, 1.18, 0.58, 0.81, coal);
      b.box(x, 0.52, z * 0.99, 0.91, 0.18, 0.97, steel);
      b.rod([x, 0.61, z * 0.99], [x * 0.86, 5.13, z * 0.44], 0.207, ochre);
      b.rod([x, 0.61, z * 0.99], [x * 0.86, 5.13, -z * 0.44], 0.064, copper);
      b.rod([x, 0.61, z * 0.99], [x, 2.36, -z * 0.72], 0.086, white);
      b.rod([x * 0.94, 3.31, z * 0.68], [x * 0.59, 5.09, z * 0.49], 0.123, ochre);
    }
  for (const s of both) {
    b.box(0, 5.02, s * 0.51, 8.07, 0.31, 0.25, ochre);
    b.box(0, 5.91, s * 0.51, 8.16, 0.21, 0.21, ochre);
    b.box(0, 6.04, s * 0.51, 8.16, 0.066, 0.16, pale);
    for (let i = 0; i < 10; i++)
      b.rod(
        [-3.95 + 0.79 * i, i % 2 ? 5.12 : 5.81, s * 0.51],
        [-3.16 + 0.79 * i, i % 2 ? 5.81 : 5.12, s * 0.51],
        0.086,
        ochre,
      );
    b.box(3.93 * s, 5.51, 0, 0.29, 1.14, 1.26, oxide);
    b.tube(3.92 * s, 6.29, 0, 0.074, 0.51, pale);
    b.tube(3.92 * s, 6.57, 0, 0.087, 0.09, red);
  }
  b.box(-2.86, 4.24, 0, 1.33, 1.34, 1.18, ochre);
  b.box(-2.86, 4.35, 0.58, 1.14, 0.72, 0.16, glass);
  b.box(-2.86, 4.36, 0.69, 0.079, 0.73, 0.079, white);
  b.box(-2.86, 3.78, 0.64, 0.86, 0.12, 0.12, lamp);
  trolley.box(0, 4.81, 0, 1.21, 0.47, 1.41, coal);
  for (const s of both) {
    trolley.tube(0.36 * s, 3.46, 0, 0.037, 2.3, steel);
    trolley.box(0.27 * s, 2.56, 0, 0.14, 0.36, 0.61, coal, -0.44);
  }
  trolley.box(0, 2.56, 0, 0.95, 0.47, 0.56, ochre);
  trolley.box(0, 2.64, 0.31, 0.27, 0.081, 0.062, lamp);
  trolley.hoop(0, 2.06, 0, 0.27, 0.074, pale, 0, PI * 1.69, 1.41);
  return [
    b.mesh(),
    trolley.mesh(),
    (m, t) => {
      m.position.x = 1.31 * sin(0.57 * t);
      m.rotation.z = 0.021 * sin(t * 0.92);
    },
  ];
}

function pump() {
  const b = parts(),
    beam = parts();
  b.box(0, 0.12, 0, 5.54, 0.57, 2.72, steel);
  b.box(0, 0.44, 0, 5.01, 0.17, 2.44, pale);
  for (const s of both) {
    b.rod([s * 1.33, 0.43, 0.5], [0, 3.58, 0.5], 0.153, oxide);
    b.rod([s * 1.33, 0.43, -0.5], [0, 3.58, -0.5], 0.153, oxide);
    b.box(0, 1.44, s * 0.5, 1.84, 0.12, 0.21, ochre);
    b.tube(s * 1.92, 1.16, 0.03, 0.42, 1.54, steel);
    b.tube(s * 1.92, 1.69, 0.03, 0.54, 0.29, copper);
    b.tube(s * 1.92, 1.97, 0.03, 0.39, 0.27, coal);
    b.tube(s * 1.92, 2.13, 0.03, 0.31, 0.09, lamp);
    b.tube(s * 2.23, 2.18, -0.77, 0.27, 3.83, pale);
    b.tube(s * 2.23, 3.77, -0.77, 0.31, 0.27, orange);
    b.tube(s * 2.23, 4.18, -0.77, 0.34, 0.24, coal);
  }
  b.rod([-2.23, 3.74, -0.77], [2.23, 3.74, -0.77], 0.16, pale);
  drum(b, 0, 3.52, 0, 0.42, 1.49, steel);
  drum(b, 0, 3.52, 0.76, 0.34, 0.18, brass);
  drum(b, 0, 3.52, 0.87, 0.18, 0.13, coal);
  beam.box(0, 0, 0, 4.33, 0.42, 0.84, orange);
  beam.box(0, 0.27, 0, 4.58, 0.12, 0.94, brass);
  for (const s of both) {
    beam.box(s * 2.18, -0.29, 0, 0.63, 1.41, 0.86, ochre, s * 0.19);
    beam.box(s * 2.18, -0.11, 0.44, 0.42, 0.55, 0.09, coal, s * 0.19);
    beam.tube(s * 1.97, -1.13, 0.03, 0.117, 1.98, white);
  }
  return [
    b.mesh(),
    beam.mesh(),
    (m, t) => {
      m.position.y = 3.52;
      m.rotation.z = 0.302 * sin(0.82 * t);
    },
  ];
}

function lifeboat() {
  const b = parts(),
    float = parts();
  const hull = (x, k) => {
    const r = 1 - 0.061 * x * x;
    return [x, 0.13 + 0.102 * x * x + r * (1 - cos(k)) * 1.74 + 0.26 * sin(x), 1.83 * r * sin(k)];
  };
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.795;
    for (const s of both) {
      const broken = (i === -1 || i === 2) && s === 1;
      for (let j = 0; j < (broken ? 2 : 4); j++) {
        const a = 0.36 * s * j,
          c = 0.36 * s * (j + 1);
        b.rod(hull(x, a), hull(x, c), 0.122, copper);
        if (i < 4 && (j < 2 || s < 0 || i < -3)) {
          const from = hull(x, c - 0.14 * s),
            to = hull(x + 0.795, c - 0.14 * s);
          b.rod(from, to, 0.24, j === 2 ? white : verdigris);
        }
      }
      if (!broken) b.rod(hull(x, 1.39 * s), hull(x, 1.57 * s), 0.13, pale);
    }
  }
  b.box(-1.78, 1.61, -0.16, 1.53, 1.78, 1.52, white, 0.134);
  b.box(-1.94, 2.03, 0.62, 1.29, 0.54, 0.18, glass, 0.134);
  b.box(-2.01, 2.57, -0.16, 1.78, 0.22, 1.79, oxide, 0.134);
  b.rod([-2.01, 2.58, -0.16], [-2.53, 3.81, -0.16], 0.047, steel);
  b.rod([-2.53, 3.81, -0.16], [2.77, 1.24, -0.21], 0.018, brass);
  b.hoop(-2.31, 1.49, 0.94, 0.39, 0.084, orange, 0);
  b.box(1.98, 1.23, 0, 1.16, 0.18, 1.96, oxide);
  float.tube(0, 0, 0, 0.28, 0.49, copper, 0.23, 10);
  float.tube(0, 0.36, 0, 0.176, 0.31, ice, 0.176, 10);
  float.tube(0, 0.56, 0, 0.23, 0.108, white, 0.15, 10);
  return [
    b.mesh(),
    float.mesh(),
    (m, t) => {
      m.position.set(1.36, 0.23 + 0.064 * cos(1.84 * t), 2.04);
      m.rotation.z = 0.113 * sin(1.63 * t);
    },
  ];
}

function guild() {
  const b = parts(),
    hand = parts(),
    hour = parts();
  b.box(0, 0.07, 0, 4.37, 0.41, 3.07, steel);
  b.box(0, 2.31, 0, 2.39, 4.55, 2.14, oxide);
  b.box(0, 1.64, 1.12, 1.53, 2.72, 0.22, glass);
  b.box(0, 1.67, 1.27, 0.087, 2.74, 0.11, brass);
  for (const s of both) {
    b.box(1.14 * s, 2.13, 1.01, 0.27, 4.12, 0.31, white);
    b.box(1.77 * s, 0.94, 0, 0.84, 1.71, 2.63, copper);
    b.box(1.79 * s, 1.86, 0, 1.06, 0.27, 2.93, brass);
    b.rod([s * 0.97, 4.37, 0.69], [s * 2.71, 4.37, 0.69], 0.074, brass);
    b.box(s * 2.01, 3.24, 0.67, 1.06, 2.17, 0.074, s === 1 ? enamel : 0xc63025);
    b.box(s * 2.01, 2.49, 0.72, 1.05, 0.09, 0.034, white);
    b.box(s * 2.01, 2.73, 0.72, 1.05, 0.09, 0.034, brass);
    b.box(s * 2.01, 3.62, 0.72, 0.48, 0.48, 0.056, white, PI / 4);
    b.box(s * 2.01, 3.62, 0.78, 0.25, 0.25, 0.042, s === 1 ? enamel : orange, PI / 4);
  }
  b.box(0, 4.47, 0, 2.77, 2.54, 2.71, copper);
  b.box(0, 5.79, 0, 3.03, 0.24, 2.96, white);
  b.part(new T.CylinderGeometry(0.28, 2.17, 0.86, 4).rotateY(PI / 4), verdigris, 0, 6.27, 0);
  b.tube(0, 6.75, 0, 0.119, 0.66, brass, 0.044);
  drum(b, 0, 4.53, 1.45, 1.23, 0.32, coal, 1.14, 32);
  drum(b, 0, 4.53, 1.63, 1.05, 0.074, 0xffdda0, 1.05, 32);
  b.hoop(0, 4.53, 1.66, 1.074, 0.069, brass, 0);
  b.hoop(0, 4.53, 1.721, 1.02, 0.028, lamp, 0);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b.box(0.87 * cos(a), 4.53 + 0.87 * sin(a), 1.68, 0.22, 0.068, 0.073, oxide, a);
  }
  hand.box(0, 0.34, 0, 0.074, 1.02, 0.071, coal);
  hour.box(0, 0.23, 0, 0.11, 0.81, 0.081, oxide);
  drum(hour, 0, 0, 0, 0.146, 0.12, brass);
  return [
    b.mesh(),
    [hand.mesh(), hour.mesh()],
    (m, t, i) => {
      m.position.set(0, 4.53, 1.77 + 0.079 * i);
      m.rotation.z = i ? 1.18 - t * 0.014 : -t * 0.168;
    },
  ];
}

// Three gimbals with different bearings. The gyroscope stays centred while
// its outboard collector sweeps through the break between the two pylons.
function tideEngine() {
  const b = parts(),
    core = parts();
  turntable(b, 2.46);
  b.tube(0, 0.43, 0, 1.93, 0.21, brass, 1.61);
  b.tube(0, 0.59, 0, 1.4, 0.152, ice, 1.27);
  for (const s of both) {
    b.box(s * 2.94, 0.14, 0, 1.57, 0.69, 2.33, coal);
    b.box(s * 2.94, 0.57, 0, 1.36, 0.27, 2.16, brass);
    for (const z of both) {
      b.rod([s * 2.69, 0.53, z * 0.84], [s * 3.44, 4.37, z * 0.39], 0.226, white);
      b.rod([s * 3.41, 0.63, z * 0.79], [s * 3.44, 4.41, z * 0.27], 0.14, verdigris);
      b.rod([s * 3.11, 0.96, z * 0.86], [s * 3.32, 3.84, z * 0.52], 0.061, ice);
    }
    drum(b, s * 3.41, 4.33, 0, 0.54, 1.18, brass);
    drum(b, s * 3.41, 4.33, 0.66, 0.42, 0.21, steel);
    drum(b, s * 3.41, 4.33, 0.79, 0.25, 0.13, ice);
  }
  b.hoop(0, 4.33, 0, 3.21, 0.143, white, 0);
  b.hoop(0, 4.33, 0.12, 3.22, 0.045, brass, 0);
  core.part(new T.IcosahedronGeometry(0.72, 1), ice, 0, 0, 0);
  for (let i = 0; i < 5; i++) core.hoop(0, 0, 0, 0.91, 0.059, brass, (PI * i) / 5);
  const rings = [core.mesh()];
  for (let i = 0; i < 3; i++) {
    const wheel = parts(),
      r = 1.34 + 0.72 * i;
    wheel.hoop(0, 0, 0, r, 0.14, i === 1 ? brass : steel, 0);
    wheel.hoop(0, 0, 0, r - 0.139, 0.057, i === 1 ? lamp : ice, 0);
    for (let j = 0; j < 18; j++) {
      const a = (tau * j) / 18;
      wheel.box(r * cos(a), r * sin(a), 0, 0.48, 0.22, 0.36, j % 3 ? white : brass, a);
      wheel.box(r * cos(a), r * sin(a), 0.19, 0.26, 0.059, 0.046, j % 3 ? ice : lamp, a);
    }
    rings.push(wheel.mesh());
  }
  return [
    b.mesh(),
    rings,
    (m, t, i) => {
      m.position.y = 4.33;
      m.rotation.set(
        0.57 * sin(t * 0.46 + i),
        i === 3 ? 0.25 * cos(0.31 * t) : 0.83 * sin(t * 0.79 + 2 * i),
        t * (i % 2 ? 0.27 : -0.41),
      );
    },
  ];
}

// Primary installations are individually placed for each opening shot.
// Smaller working copies on the far shore establish scale from the base.
function sites(build, radius, height, main, east, north) {
  // From the starting view this apron sits between the mission panel
  // and radar. Keep a clear channel to the western mineral deposit.
  const west = [2.21, 53.32, 0.37, Math.min(0.72, 2.33 / radius)];
  return [build, radius, height, [main, west, east, north]];
}
export const monuments = {
  7: sites(mill, 2.08, 5.84, [20.7, 35.1, 0.22], [58, 44, -0.53, 0.86], [44, 5, 0.79, 0.83]),
  8: sites(sluice, 2.9, 4.31, [7, 18, -0.14], [54, 48, 0.28, 0.83], [34, 7, -0.31, 1.07]),
  9: sites(belfry, 2.2, 4.99, [18.5, 17.5, 0.17], [57, 44, -0.64, 0.81], [43, 4, 0.24, 0.62]),
  10: sites(harvest, 2.71, 5, [9, 12, 0.04], [56, 42, -0.44, 0.85], [39, 6, -0.26, 0.89]),
  11: sites(lantern, 2.28, 6.86, [8, 16, 0.24], [55, 47, -0.37, 0.79], [29, 6, 0.18, 0.87]),
  12: sites(assembly, 2.9, 4.63, [14, 43, 0.04], [54, 48, -0.13, 0.72], [31, 7, 0.3, 0.81]),
  13: sites(conch, 2.46, 5.46, [5, 21, 0.08], [58, 52, -0.49, 0.88], [24, 4, 0.63, 0.73]),
  14: sites(derelict, 3.56, 4.3, [24, 20, -0.32], [56, 45, -0.82, 0.79], [16, 4, 0.17, 0.59]),
  15: sites(organ, 2.8, 6.76, [18.4, 18, -0.04], [57, 49, -0.64, 0.91], [39, 5, 0.39, 0.72]),
  16: sites(shutter, 2.45, 5.71, [7.65, 17, 0.18], [57, 52, -0.32, 0.68], [42, 6, 0.29, 0.72]),
  17: sites(drydock, 3.29, 4.82, [24.5, 25, 0.11], [57, 58, -0.47, 0.81], [25, 4, 0.31, 0.84]),
  18: sites(prism, 2.41, 5.96, [21, 42, 0.17], [55, 55, -0.46, 0.83], [21, 6, 0.13, 0.74]),
  19: sites(beacon, 2.23, 7.29, [9.4, 29, 0.18], [58, 39, -0.56, 0.95], [8, 6, 0.28, 0.68]),
  20: sites(crane, 3.31, 6.67, [36, 20, 0.57], [45, 61, -0.54, 0.75], [20, 5, 0.31, 0.81]),
  21: sites(pump, 2.74, 4.89, [7.5, 27, 0.14], [59, 55, -0.54, 0.85], [39, 6, 0.31, 0.73]),
  22: sites(lifeboat, 3.46, 3.86, [21.8, 21.5, -0.19], [52, 47, -0.55, 0.95], [37, 6, 0.24, 0.73]),
  23: sites(guild, 2.7, 7.1, [10, 20, 0.03], [57, 49, -0.67, 0.76], [35, 5, 0.22, 0.62]),
  24: sites(tideEngine, 3.79, 7.91, [27, 7, 0.14], [54, 54, -0.46, 0.9], [7, 17, 0.67, 0.65]),
};

// The existing hull remains the clickable centre of the dredger. Build
// the two casings and the bucket wheel around that live actor. All motion
// comes from the mission clock, including the pause and resume paths.
export function dredger(scene, material, state, clock) {
  const b = parts(),
    wheel = parts();
  const black = 0x272328,
    scarlet = 0xbb3725;
  b.box(0, 0.21, -0.81, 2.39, 0.32, 0.77, black);
  b.box(0, 0.69, -0.71, 1.41, 0.96, 0.8, scarlet);
  b.box(0, 1.21, -0.75, 1.67, 0.14, 1.06, steel);
  b.box(0, 1.36, -0.79, 1.21, 0.22, 0.69, glass);
  b.box(0, 1.52, -0.78, 1.41, 0.11, 0.81, ochre);
  b.box(0, 1.35, -0.43, 0.91, 0.05, 0.044, red);
  for (const s of both) {
    b.box(s * 0.89, 0.41, 0.24, 0.64, 0.68, 2.09, black);
    b.box(s * 0.89, 0.79, -0.11, 0.73, 0.27, 1.81, scarlet);
    b.box(s * 0.91, 0.91, -0.11, 0.57, 0.12, 1.68, oxide);
    b.tube(s * 1.03, 1.19, -0.75, 0.127, 0.89, steel, 0.127, 10);
    b.tube(s * 1.03, 1.51, -0.75, 0.143, 0.14, scarlet, 0.143, 10);
    b.tube(s * 1.03, 1.66, -0.75, 0.093, 0.11, red, 0.093, 10);
    b.box(s * 0.91, 0.89, 0.79, 0.67, 0.51, 0.48, scarlet);
    b.box(s * 0.91, 1, 0.98, 0.58, 0.19, 0.17, coal);
    b.box(s * 0.91, 1.02, 1.08, 0.42, 0.096, 0.07, lamp);
    b.rod([s * 1.16, 0.26, 0.43], [s * 1.39, 0.49, 1.51], 0.141, ochre);
    b.rod([s * 1.14, 0.66, 0.39], [s * 1.39, 0.49, 1.51], 0.094, steel);
    b.rod([s * 1.31, 0.49, 1.51], [s * 1.54, 0.49, 1.51], 0.199, scarlet);
    for (let k = 0; k < 6; k++) {
      b.box(s * 1.22, 0.43, -0.64 + 0.29 * k, 0.089, 0.31, 0.14, k % 2 ? steel : scarlet);
      b.box(s * 0.91, 1, 0.11 * k - 0.38, 0.43, 0.064, 0.056, coal);
    }
  }
  wheel.rod([-1.26, 0, 0], [1.26, 0, 0], 0.36, coal);
  for (let i = -4; i <= 4; i++) {
    const x = i * 0.28;
    wheel.rod([x - 0.043, 0, 0], [x + 0.043, 0, 0], 0.42, i % 2 ? steel : ochre);
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6 + i * 0.46;
      const tooth = new T.BoxGeometry(0.21, 0.09, 0.17).rotateX(a);
      wheel.part(tooth, pale, x, 0.433 * cos(a), 0.433 * sin(a));
    }
  }
  const shell = new T.Mesh(b.mesh(), material),
    drum = new T.Mesh(wheel.mesh(), material);
  shell.add(drum);
  drum.position.set(0, 0.49, 1.51);
  shell.castShadow = drum.castShadow = shell.receiveShadow = drum.receiveShadow = true;
  scene.add(shell);

  const sparks = new T.BufferGeometry();
  const points = Float32Array.from(
    { length: 261 },
    (_, i) => (i * 0.754877666 + sin(i * 13.17) * 0.39 + 1) % 1,
  );
  sparks.setAttribute('position', new T.BufferAttribute(points, 3));
  shell.add(
    new T.Points(
      sparks,
      new T.ShaderMaterial({
        uniforms: { clock },
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `
      uniform float clock;
      varying float life;
      void main(){
        float t=fract(position.x+clock*(.93+.71*position.y));
        vec3 p=vec3((position.z-.5)*(2.47+1.13*t),.12+(1.63+1.41*position.y)*t-3.31*t*t,1.89+.7*t);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(46./max(-v.z,1.),1.,8.);
        life=1.-t;
      }`,
        fragmentShader: `
      varying float life;
      void main(){
        float power=max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor=vec4(1.,.59,.14,power*life);
      }`,
      }),
    ),
  );
  const id = state.objective.body.id;
  return (screen) => {
    const actor = screen.get(id);
    shell.visible = !!actor;
    if (!actor) return;
    const { x, z, base } = actor;
    shell.position.set(x, base, z);
    const order = state.units.find((u) => u.id === id)?.order;
    if (order && Number.isFinite(order.x)) shell.rotation.y = Math.atan2(order.x - x, order.z - z);
    drum.rotation.x = clock.value * 2.43;
  };
}

// The recovery sites change location and ownership during play. Their
// physical models are separate from the scenery on the skyline.
export function salvageModels(mission) {
  const wreck = parts(),
    special = parts();
  if (mission === 14) {
    drum(wreck, 0, 0.12, 0, 0.34, 1.32, pale, 0.29, 8);
    drum(wreck, 0, 0.12, -0.71, 0.32, 0.27, oxide, 0.37, 8);
    drum(wreck, 0, 0.12, 0.73, 0.31, 0.22, orange, 0.17, 8);
    for (const s of both) {
      wreck.hoop(0, 0.12, s * 0.41, 0.35, 0.042, brass, 0);
      wreck.box(s * 0.59, 0.16, 0, 0.72, 0.071, 0.096, copper);
      for (let i = 0; i < (s > 0 ? 2 : 3); i++) {
        wreck.box(0.72 * s, 0.17, 0.29 * (i - 1), 0.66, 0.04, 0.26, 0x345d8a);
        wreck.box(0.72 * s, 0.21, 0.29 * (i - 1), 0.66, 0.02, 0.031, brass);
      }
    }
    wreck.box(0, 0.46, 0, 0.28, 0.11, 0.34, coal);
    wreck.box(0, 0.53, 0, 0.19, 0.079, 0.24, lamp);
    special.box(0, 0.23, 0, 0.87, 0.56, 0.74, coal);
    special.box(0, 0.52, 0, 0.79, 0.071, 0.67, orange);
    special.box(0, 0.59, 0, 0.47, 0.092, 0.31, lamp);
    for (const s of both) special.box(0.31 * s, 0.24, 0, 0.098, 0.57, 0.82, pale);
  } else {
    const hull = new T.CylinderGeometry(1.28, 0.84, 0.36, 6).rotateY(PI / 6).scale(1, 1, 0.43);
    wreck.part(hull, orange, 0, 0.17, 0);
    for (const s of both) {
      wreck.box(0, 0.39, 0.46 * s, 1.28, 0.094, 0.093, white);
      wreck.rod([0.64, 0.39, 0.46 * s], [1.28, 0.45, 0], 0.054, white);
      wreck.rod([-0.64, 0.39, 0.46 * s], [-1.28, 0.45, 0], 0.054, white);
      wreck.box(0.53 * s, 0.43, 0, 0.12, 0.13, 0.95, steel);
    }
    wreck.box(-0.24, 0.46, 0, 0.54, 0.31, 0.64, white);
    wreck.box(-0.24, 0.64, 0, 0.58, 0.132, 0.68, glass);
    wreck.box(-0.24, 0.74, 0, 0.67, 0.092, 0.71, orange);
    wreck.box(-0.24, 0.84, 0, 0.18, 0.11, 0.17, lamp);
    wreck.hoop(0.14, 0.39, 0.49, 0.223, 0.047, white, 0);
    wreck.rod([-0.92, 0.37, 0], [-0.92, 0.96, 0], 0.031, steel);
    wreck.box(-0.79, 0.87, 0, 0.26, 0.16, 0.039, orange);
    special.tube(0, 0.09, 0, 0.64, 0.21, steel, 0.57, 10);
    special.tube(0, 0.59, 0, 0.39, 0.89, white, 0.23, 10);
    special.tube(0, 0.54, 0, 0.34, 0.24, orange, 0.31, 10);
    special.tube(0, 1.07, 0, 0.39, 0.14, steel, 0.39, 10);
    special.tube(0, 1.31, 0, 0.21, 0.34, lamp, 0.21, 10);
    special.tube(0, 1.55, 0, 0.36, 0.17, oxide, 0.076, 10);
  }
  return [wreck.mesh(), special.mesh()];
}
