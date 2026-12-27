import { clearanceLevel } from '../voices/index.js';
import { cadence } from './beats.js';
import {
  parts,
  mount,
  label,
  paint,
  hands,
  tau,
  seeded,
  ink,
  steel,
  iron,
  silver,
  cream,
  brass,
  indigo,
  red,
  teal,
  gold,
  cyan,
  signal,
} from './workshop.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const front = [PI / 2, 0, 0];

function screws(b, w, h, z, r = 0.011) {
  for (const k of hands)
    for (const j of hands) {
      b.tube(silver, w * k, h * j, z, r, r * 0.43, undefined, front, 8);
      b.block(ink, w * k, h * j, z + r * 0.23, 0.98 * r, 0.21 * r, 0.11 * r, 0, [0, 0, k * 0.39]);
    }
}

export function punch(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(iron, 0, 0.142, -0.591, 1.14, 0.283, 0.261, 0.052);
  for (const k of hands) {
    b.block(teal, k * 0.533, 0.374, -0.346, 0.141, 0.746, 0.731, 0.027);
    b.block(steel, k * 0.533, 0.503, -0.078, 0.151, 0.387, 0.118, 0.018);
    b.block(brass, k * 0.533, 0.337, -0.01, 0.138, 0.062, 0.059);
  }
  b.block(teal, 0, 0.539, -0.332, 1.124, 0.454, 0.612, 0.088);
  b.block(iron, 0, 0.323, -0.31, 1.029, 0.083, 0.509, 0.016);
  b.block(ink, 0, 0.431, -0.04, 0.706, 0.148, 0.116, 0.011);
  b.block(cream, 0, 0.431, 0.02, 0.661, 0.123, 0.008);
  b.tube(iron, -0.35, 0.623, -0.01, 0.126, 0.062, 0.126, front);
  b.tube(cream, -0.35, 0.623, 0.024, 0.103, 0.017, 0.106, front);
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12;
    b.block(iron, -0.35 + 0.083 * cos(a), 0.623 + 0.083 * sin(a), 0.035, 0.018, 0.005, 0.007, 0, [0, 0, a]);
  }
  b.block(red, -0.324, 0.645, 0.04, 0.091, 0.009, 0.008, 0, [0, 0, 0.711]);
  b.block(iron, 0.305, 0.624, -0.013, 0.242, 0.101, 0.106, 0.019);
  for (let j = 0; j < 3; j++)
    b.tube(j === 1 ? signal : gold, 0.226 + j * 0.08, 0.626, 0.054, 0.025, 0.034, 0.021, front);
  for (const k of hands) b.block(brass, k * 0.402, 0.021, 0.198, 0.039, 0.011, 0.886, 0.004);
  b.build(root);
  label(root, 'BELL CUT  /  04', 0, 0.434, 0.026, 0.592, 0.093, '#1c3031', 68);
  const die = parts(stage);
  die.tube(silver, 0.158, 0.265, -0.144, 0.074, 0.324);
  die.block(iron, 0.158, 0.092, -0.144, 0.356, 0.096, 0.182, 0.011);
  die.block(red, 0.158, 0.031, -0.144, 0.328, 0.043, 0.157, 0.005);
  const head = die.build(root);
  root.punch = (t) => (head.position.y = 0.112 - 0.106 * Math.pow(Math.max(0, cos(t * cadence.stamp)), 4));
  return root;
}

export function porthole(stage) {
  const root = new T.Group(),
    b = parts(stage);
  const opening = new T.Shape();
  opening.moveTo(-1, -1);
  opening.lineTo(1, -1);
  opening.lineTo(1, 1);
  opening.lineTo(-1, 1);
  opening.closePath();
  const hole = new T.Path();
  hole.absarc(0, 0, 0.371, 0, tau);
  opening.holes.push(hole);
  b.add(
    new T.ExtrudeGeometry(opening, {
      depth: 0.079,
      bevelThickness: 0.009,
      bevelSize: 0.013,
      bevelSegments: 2,
    }),
    teal,
    0,
    0,
    -0.096,
  );
  for (const [r, w, z, c] of [
    [0.441, 0.054, 0.018, iron],
    [0.398, 0.029, 0.032, brass],
    [0.373, 0.012, 0.014, steel],
    [0.357, 0.008, 0.011, ink],
  ]) {
    b.rim(c, 0, 0, z, r, w, undefined, tau, 56);
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      x = 0.439 * cos(a),
      y = 0.439 * sin(a);
    b.tube(silver, x, y, 0.069, 0.019, 0.018, 0.019, front, 6);
    b.block(ink, x, y, 0.08, 0.018, 0.003, 0.002, 0, [0, 0, a]);
  }
  b.build(root);
  const pane = new T.Mesh(
    new T.CircleGeometry(0.357, 56),
    new T.MeshStandardMaterial({
      color: 0xa6e8ff,
      transparent: true,
      opacity: 0.141,
      depthWrite: false,
      metalness: 0.58,
      roughness: 0.24,
      envMap: stage.probe,
      envMapIntensity: 2.4,
    }),
  );
  root.add(pane);
  // Condensation catches small highlights even in the shadow of the seal.
  const rain = parts(stage),
    rng = seeded(351);
  for (let i = 0; i < 48; i++) {
    const a = rng() * tau,
      r = 0.348 * Math.sqrt(rng()),
      w = rng() ** 3 * 0.0043 + 0.0009;
    rain.dome(0x9fbfce, r * cos(a), r * sin(a), 0.002, w, w * 1.24, w);
  }
  rain.build(root);
  return root;
}

export function pen(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(brass, 0, 0.08, 0, 0.003, 0.156, 0.022);
  b.tube(teal, 0, 0.329, 0, 0.022, 0.457, 0.023);
  b.tube(brass, 0, 0.565, 0, 0.026, 0.037);
  b.tube(ink, 0, 0.611, 0, 0.025, 0.059);
  b.rod(brass, [0, 0.589, 0.024], [0, 0.452, 0.031], 0.007);
  b.build(root);
  return root;
}

export function recorder(stage, green = false) {
  const root = new T.Group(),
    b = parts(stage),
    spindles = [];
  b.block(iron, 0, 0, 0, 0.927, 0.591, 0.251, 0.069);
  b.block(green ? teal : 0x7e3921, 0, 0, 0.021, 0.94, 0.597, 0.114, 0.023);
  b.block(silver, 0, 0, 0.109, 0.891, 0.557, 0.087, 0.043);
  b.block(ink, 0, 0.051, 0.149, 0.824, 0.379, 0.047, 0.028);
  b.block(iron, 0, -0.196, 0.134, 0.744, 0.115, 0.067, 0.011);
  b.block(green ? 0x00bd41 : red, 0, -0.243, 0.164, 0.819, green ? 0.047 : 0.03, 0.013);
  if (green) {
    for (const k of hands) b.block(0x07c853, k * 0.429, 0.019, 0.155, 0.026, 0.386, 0.012);
  }
  for (const k of hands) {
    b.tube(0x613826, k * 0.205, 0.068, 0.19, 0.153, 0.054, k > 0 ? 0.14 : 0.16, front, 38);
    // Oxide layers and winding guides show through the rotating cutouts.
    b.tube(ink, k * 0.205, 0.068, 0.221, 0.177, 0.01, 0.179, front, 76);
    const roll = k < 0 ? 0.148 : 0.104;
    b.tube(0x492a1d, k * 0.205, 0.068, 0.227, roll, 0.003, roll, front, 88);
    for (let j = 0; j < 12; j++) {
      b.rim(j % 3 ? 0x38241e : 0x765443, k * 0.205, 0.068, 0.228, roll - j * 0.004, 0.0007);
    }
    for (const [x, y, r] of [
      [0.188, -0.091, 0.026],
      [0.071, -0.091, 0.032],
    ]) {
      b.tube(silver, k * x, y, 0.189, r, 0.043, r, front);
      b.tube(ink, k * x, y, 0.215, r * 0.56, 0.012, r * 0.56, front);
    }
    const hub = parts(stage);
    hub.rim(silver, 0, 0, 0.019, 0.155, 0.009);
    hub.rim(steel, 0, 0, 0.018, 0.119, 0.007);
    hub.tube(cream, 0, 0, 0.013, 0.052, 0.023, 0.052, front);
    hub.tube(ink, 0, 0, 0.036, 0.021, 0.03, 0.021, front, 6);
    for (let j = 0; j < 3; j++) {
      const a = (tau * j) / 3;
      hub.block(cream, 0.094 * cos(a), 0.094 * sin(a), 0.017, 0.126, 0.048, 0.019, 0.004, [0, 0, a]);
    }
    hub.rim(brass, 0, 0, 0.056, 0.031, 0.002);
    hub.tube(ink, 0, 0, 0.058, 0.013, 0.005, 0.013, front, 12);
    for (let j = 0; j < 36; j++) {
      const a = j * tau / 36;
      hub.block(j % 6 ? ink : brass, 0.136 * cos(a), 0.136 * sin(a), 0.024,
        j % 6 ? 0.008 : 0.017, 0.003, 0.004, 0, [0, 0, a]);
    }
    spindles.push(hub.build(root, k * 0.205, 0.069, 0.231));
  }
  b.rod(0x392721, [-0.191, -0.119, 0.203], [0.191, -0.119, 0.203], 0.005);
  b.block(steel, 0, -0.089, 0.185, 0.082, 0.062, 0.064, 0.009);
  for (let j = 0; j < 4; j++) {
    b.block(j === 0 ? red : cream, -0.279 + j * 0.061, -0.186, 0.182, 0.056, 0.059, 0.027, 0.008);
  }
  for (let j = 0; j < 16; j++)
    b.block(j < 4 ? gold : steel, 0.004 + j * 0.019, -0.183, 0.176, 0.012, 0.043, 0.012);
  b.tube(signal, -0.388, -0.181, 0.172, 0.021, 0.029, 0.022, front);
  screws(b, 0.409, 0.234, 0.156);
  b.build(root);
  if (!green) {
    // The hearing's evidence number survives the cut to the burning pier.
    const strip = parts(stage);
    strip.block(0xc8ac76, 0, 0.276, 0.158, 0.593, 0.052, 0.011);
    strip.build(root);
    label(root, 'EXHIBIT 03   /   EAST PIER', 0, 0.276, 0.165, 0.549, 0.053, '#231d17', 66);
  }
  label(root, green ? 'SALVAGE   /   06' : 'EAST PIER  /  03', -0.19, -0.221, 0.19, 0.326, 0.029, '#ccd4ce');
  label(root, '−24    −12    −6    0   +3', 0.15, -0.218, 0.191, 0.282, 0.029, '#e1dccb');
  for (let i = 0; i < 4; i++) {
    label(root, ['■', '◀◀', '▶', '▶▶'][i], -0.279 + i * 0.061, -0.186, 0.198, 0.083, 0.037, '#151a23', 51);
  }
  const meter = parts(stage);
  for (let j = 0; j < 10; j++) meter.block(j > 6 ? signal : gold, 0.019 * j, 0, 0, 0.012, 0.04, 0.012);
  const pulses = meter.build(root, 0.079, -0.184, 0.185);
  const glow = stage.lamp(root, -0.388, -0.181, 0.191, true, 0.167);
  root.play = (t) => {
    const evidence = stage.shot === 'evidence';
    const stopped = stage.shot.startsWith('m12');
    const end = clearanceLevel.length / 24;
    const time = evidence ? Math.min(end, Math.max(0, t - cadence.testimony)) : stopped ? end : t;
    spindles[0].rotation.z = -2.02 * time;
    spindles[1].rotation.z = -2.88 * time;
    const level = evidence || stopped
      ? (clearanceLevel[Math.floor(time * 24)] ?? 0) / 100
      : Math.abs(cos(t * 7.1) * sin(2.1 * t));
    pulses.scale.x = 0.04 + 0.96 * level;
    glow.material.opacity = 0.28 + 0.71 * level;
  };
  return root;
}

export function microphone(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(iron, 0, 0.03, 0, 0.127, 0.06, 0.109);
  b.tube(brass, 0, 0.064, 0, 0.084, 0.021, 0.071);
  b.tube(steel, 0, 0.197, 0, 0.023, 0.258);
  b.block(iron, 0, 0.403, 0, 0.136, 0.224, 0.092, 0.044);
  b.block(silver, 0, 0.399, 0, 0.154, 0.241, 0.101, 0.042);
  for (let j = -5; j <= 5; j++)
    b.block(ink, 0, 0.397 + j * 0.017, 0.052, 0.106 - 0.0022 * j * j, 0.009, 0.009, 0.002);
  b.block(brass, 0, 0.392, 0.061, 0.018, 0.189, 0.016, 0.004);
  b.block(signal, 0, 0.28, 0.024, 0.051, 0.014, 0.029);
  b.hose(
    ink,
    [
      [0, 0.03, -0.061],
      [0.247, 0.02, -0.216],
      [0.162, 0.018, -0.441],
      [0.307, 0.018, -0.616],
    ],
    0.013,
  );
  b.build(root);
  return root;
}

export function wireRun(stage) {
  const root = new T.Group(),
    b = parts(stage),
    pulses = [];
  b.block(iron, 0, -0.088, 0, 5.47, 0.15, 1.593, 0.031);
  for (let i = 0; i < 8; i++) {
    const x = i * 0.72 - 2.52;
    b.block(steel, x, 0.002, 0, 0.094, 0.02, 1.551, 0.006);
    for (const k of hands) b.tube(brass, x, 0.023, k * 0.691, 0.03, 0.03, 0.03, undefined, 8);
  }
  for (let j = 0; j < 3; j++) {
    const z = (j - 1) * 0.354;
    const points = [
      [-2.72, 0.088, z],
      [-1.021, 0.091, z],
      [0.03, 0.177, z - 0.089],
      [1.117, 0.091, z],
      [2.71, 0.088, z],
    ];
    b.hose([indigo, 0x988e63, red][j], points, 0.079, 46);
    for (const k of hands) {
      b.tube(iron, 1.63 * k, 0.094, z, 0.119, 0.52, 0.119, [0, 0, PI / 2]);
      b.tube(silver, 1.63 * k, 0.094, z, 0.124, 0.25, 0.124, [0, 0, PI / 2]);
      b.tube(j === 2 ? signal : cyan, 1.63 * k, 0.094, z, 0.126, 0.138, 0.126, [0, 0, PI / 2]);
    }
    const bead = parts(stage);
    bead.rim(j === 2 ? signal : cyan, 0, 0, 0, 0.082, 0.009, [0, PI / 2, 0]);
    const signalHead = bead.build(root);
    stage.lamp(signalHead, 0, 0.093, 0, j === 2, 0.58);
    pulses.push([new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a))), signalHead]);
  }
  b.build(root);
  root.pulse = (t) =>
    pulses.forEach(([path, m], i) => path.getPointAt((t * cadence.cable + i * cadence.stagger) % 1, m.position));
  return root;
}

export function badge(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(brass, 0, 0, 0, 0.156, 0.037, 0.157, undefined, 6);
  b.tube(indigo, 0, 0.021, 0, 0.136, 0.012, 0.136, undefined, 6);
  b.tube(iron, 0, 0.028, 0, 0.088, 0.011);
  b.tube(brass, 0, 0.036, 0, 0.06, 0.011);
  b.block(indigo, 0, 0.044, 0, 0.015, 0.009, 0.124);
  for (const k of hands) {
    b.block(brass, k * 0.189, 0.015, 0, 0.197, 0.033, 0.084, 0.011, [0, k * 0.136, 0]);
    b.block(brass, k * 0.161, 0.015, 0.053, 0.142, 0.031, 0.043, 0.009, [0, k * 0.136, 0]);
  }
  b.build(root);
  return root;
}

export function keys(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(iron, 0, 0.036, 0, 0.502, 0.074, 0.472, undefined, 36);
  b.rim(silver, 0, 0.077, 0, 0.456, 0.021, [PI / 2, 0, 0]);
  b.tube(teal, 0, 0.077, 0, 0.386, 0.013, 0.386);
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3 + 0.32,
      x = 0.294 * sin(a),
      z = 0.294 * cos(a);
    b.tube(brass, x, 0.108, z, 0.077, 0.061);
    b.tube(ink, x, 0.147, z, 0.061, 0.019);
    b.tube(silver, x, 0.227, z, 0.018, 0.178);
    b.rim(brass, x, 0.344, z, 0.076, 0.022, [0, a + 0.4, 0]);
    b.block(brass, x, 0.289, z, 0.079, 0.041, 0.061, 0.008, [0, a, 0]);
    b.tube([gold, cyan, signal][j], x, 0.147, z, 0.064, 0.008);
    b.rod(cyan, [0.29 * x, 0.088, 0.29 * z], [0.77 * x, 0.088, 0.77 * z], 0.006);
  }
  b.dome(cyan, 0, 0.106, 0, 0.091, 0.051, 0.091);
  b.build(root);
  return root;
}

const modes = {
  refuse: ['EAST PIER   /      HARBOR', 'CLASSIFICATION', '#f47651'],
  call: ['HARBOR   /   CALL    03', 'REPLY', '#71fbd9'],
  listen: ['EAST PIER   /    AUDIO', 'CHANNEL  01', '#e4bd70'],
  watch: ['NACRE   /   RELAY    05', 'RETURN', '#ff9b53'],
  sonar: ['SHELF    /    DEPTH', 'METRES', '#7deedf'],
  forecast: ['TIDE ENGINE  /  MODEL', 'YEARS', '#54d7ff'],
};
function display(mode) {
  const [name, title, tint] = modes[mode];
  const map = paint(768, 384, () => {});
  const g = map.image.getContext('2d');
  const screen = new T.Mesh(
    new T.PlaneGeometry(0.897, 0.446),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  let tick = -1;
  screen.read = (t, q) => {
    if (tick === Math.floor(t * 18)) return;
    tick = Math.floor(t * 18);
    g.fillStyle = '#071c21';
    g.fillRect(0, 0, 768, 384);
    g.strokeStyle = '#204146';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 1; i < 24; i++) {
      g.moveTo(32 * i, 68);
      g.lineTo(32 * i, 353);
    }
    for (let i = 2; i <= 11; i++) {
      g.moveTo(32, 32 * i);
      g.lineTo(736, 32 * i);
    }
    g.stroke();
    g.fillStyle = tint;
    g.font = 'bold 24px monospace';
    g.fillText(name, 32, 44);
    g.fillText(title, 497, 44);
    g.fillRect(29, 57, 710, 4);
    g.strokeStyle = tint;
    g.lineWidth = 4;
    if (mode === 'refuse') {
      g.font = 'bold 32px monospace';
      for (let i = 0; i < 5; i++) {
        const j = i + Math.floor(t * 1.6),
          h = 129 + i * 49;
        g.fillStyle = j % 4 ? tint : '#76cfd2';
        g.fillText('PIER  ' + (12 + j) + '    ' + (j % 4 ? 'RED' : 'BLUE'), 74, h);
        g.fillText(j % 4 ? 'REJECT' : 'CLEAR', 521, h);
      }
    } else if (mode === 'forecast') {
      g.font = 'bold 152px monospace';
      g.fillText('+ ' + String(Math.floor(20 * q)).padStart(2, '0'), 172, 253);
      for (let j = 0; j < 20; j++) {
        g.fillStyle = j < 20 * q ? tint : '#153c4a';
        g.fillRect(54 + 33 * j, 302, 26, 19);
      }
    } else if (mode === 'sonar') {
      for (let j = 0; j < 5; j++) {
        const r = (t * 0.7 + j * 0.4) % 2;
        g.strokeStyle = 'rgba(149,248,208,' + (0.91 - r * 0.45) + ')';
        g.beginPath();
        g.arc(208, 208, 69 * r, 0, tau);
        g.stroke();
      }
      g.fillRect(205, 136, 7, 7);
      for (const x of [438, 618]) {
        const phase = x === 438 ? 0 : 1;
        for (let j = 0; j < 24; j++) {
          const v = sin(j * 2.344 + phase) + sin(t * 0.77 + j);
          const wave = 52 * (1 + 0.19 * v) + 0.075 * j;
          const h = phase ? wave * 0.37 : wave;
          g.fillRect(x + j * 4, 214 - h, 3, h * 2);
        }
      }
    } else {
      for (let line = 0; line < 2; line++) {
        g.beginPath();
        for (let i = 0; i < 663; i++) {
          const x = i / 663,
            f = 0.62 + sin(t * 2.4 - x * 5.2) * 0.32;
          const n = Math.floor(x * 3);
          const pitch = line ? 3 - n : n + 1;
          const y = 149 + line * 126 + f * 63 * sin(55 * x * pitch - t * 3.7) * Math.pow(sin(3 * PI * x), 2);
          if (i === 0) g.moveTo(51 + i, y);
          else g.lineTo(51 + i, y);
        }
        g.strokeStyle = line === 0 ? tint : '#ffcf87';
        g.stroke();
      }
    }
    g.fillStyle = '#0003';
    for (let j = 0; j < 384; j += 4) g.fillRect(0, j, 768, 1);
    map.needsUpdate = true;
  };
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  return screen;
}

export function terminal(stage, mode) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(iron, 0, 0, 0, 1.35, 0.668, 0.376, 0.084);
  b.block(steel, 0, 0, 0.101, 1.331, 0.65, 0.157, 0.043);
  b.block(ink, -0.127, 0, 0.17, 0.997, 0.542, 0.104, 0.041);
  b.block(iron, 0.498, 0, 0.18, 0.239, 0.556, 0.081, 0.026);
  for (const k of hands) {
    b.tube(ink, 0.496, 0.173 * k, 0.239, 0.082, 0.055, 0.081, front);
    b.tube(brass, 0.496, 0.173 * k, 0.268, 0.067, 0.039, 0.061, front);
    b.block(cream, 0.486, 0.173 * k + 0.031, 0.29, 0.01, 0.04, 0.012, 0, [0, 0, 0.46 * k]);
  }
  for (let j = 0; j < 4; j++)
    b.block(j === 1 ? signal : gold, 0.428 + j * 0.046, 0, 0.226, 0.026, 0.042, 0.016, 0.004);
  b.hose(
    ink,
    [
      [0.618, -0.161, 0],
      [0.89, -0.19, -0.031],
      [1.14, -0.08, 0.036],
      [1.68, -0.318, 0],
    ],
    0.023,
  );
  screws(b, 0.621, 0.279, 0.184);
  b.build(root);
  const lcd = mount(root, display(mode), -0.126, 0, 0.225);
  root.read = lcd.read;
  return root;
}
