import { cadence } from './beats.js';
import { smooth } from './workshop.js';
import { gauntlet, suit } from './crew.js';
import { boots, minnow, drops, loaf, weddingBand, whistle } from './keepsakes.js';
import { crate, coffee, rainGlass } from './quay.js';
import { punch, porthole, pen, wireRun, microphone, badge } from './instruments.js';
import { ghost, barnacles, moon } from './orrery.js';

const { PI, sin, cos } = Math;

function queue(stage) {
  const root = new globalThis.THREE.Group(),
    first = suit(stage, 'dock');
  for (let i = 0; i < 8; i++) {
    first.act(i * 0.74, 0.12 * cos(i), 0.18 * sin(i), 0.46 * sin(i) ** 2, 0.021);
    const worker = first.clone();
    const k = 0.84 + i * 1.12;
    worker.position.set(0.172 * cos(i), 0, -k);
    worker.rotation.y = sin(i * 2.13) * 0.62;
    root.add(worker);
  }
  return root;
}

export function salt(stage, set, shot) {
  const { t, q, put, travel, air, boat, particles, light } = stage;
  const { harbor, pier, desk, letter, crew, reel, screen, orbit, engine, nacre } = set;
  function hearing() {
    air('storm', false);
    desk();
    put('hearing-window', rainGlass, 0, 0.65, -2.57).play(t);
    light(0xffa065, 1.32, 2.65, -0.84, 1.1, -0.39);
  }
  switch (shot) {
    case 'm7a':
      harbor('morning', -0.19);
      set.reeds();
      set.boat(0.126 * q - 0.069, 0.018 * sin(t), -0.31 + 0.57 * q);
      boat(2, t, -5.7 + 7 * q, 1.51 + 0.23 * sin(t), -10, 2.94, 1.32, 0.071, -0.045);
      travel([0.624, 0.49, 1.77, 0, 0.132, 0, -0.046, 34], [-0.169, 0.308, 1.27, 0.052, 0.163, 0, 0, 35]);
      break;
    case 'm7b':
      harbor('morning', 0.41);
      set.reeds();
      set.boat(0, 0, 0.87 + 2.33 * smooth(0, 0.67, q));
      travel([0.12, 1.87, 1.167, 0, 0.138, 0, 0.093, 39], [-0.316, 0.577, 1.24, 0, 0.154, 0, -0.027, 34]);
      break;
    case 'm8a':
      harbor('storm');
      pier(0, -0.096, 0, 0.72, -0.31);
      put('boots', boots, 0, -0.096, 0, 1.1);
      put('fish', minnow, 0.169, 0.427, -0.194).swim(t);
      set.reeds();
      travel(
        [0.54, 1.149, 0.701, 0.091, 0.237, -0.061, 0.09, 39],
        [-0.513, 0.611, 1.434, 0.012, 0.194, -0.017, -0.049, 41],
      );
      particles(true);
      break;
    case 'm8b':
      harbor('storm', -0.11);
      engine(2.81, 6.31, -15, 4.91, 0.279, 0.26, -0.22);
      put('droplets', drops, 0, 0.57, -0.31, 2.17).drift(t, 1.34);
      boat(2, t, -5.21 + 2 * q, 1.71, -6.5, 2.4, 0.92, 0.012, -0.18);
      travel(
        [0.68, 0.986, 2.1, 0, 0.712, 0, -0.17, 48],
        [-0.1, 1.03, 3.88, 0.67, 4.896, -9, 0.018, 42],
        smooth(0, 0.78, q),
      );
      particles(true);
      break;
    case 'm9a': {
      desk('dusk');
      put('clock', punch).punch(t);
      const advance = smooth(0, 0.94, q);
      letter('ledger', 0, 0.147 + 0.57 * advance, 0.92, 0, 0.015);
      put('brass', whistle, -0.72, 0.042, 0.32, 0.39, -0.51, -PI / 2);
      travel(
        [0.623, 0.487, 1.47, 0.077, 0.276, -0.011, 0.074, 32],
        [-0.336, 0.76, 1.237, 0.004, 0.055, 0.39, -0.07, 38],
      );
      break;
    }
    case 'm9b':
      desk('dusk');
      put('clock', punch).punch(t);
      letter('ledger', 0, 0.72, 0.92, -0.056, 0.015);
      put('brass', whistle, -0.378, 0.058, 0.72, 0.412, 0.14, -PI / 2);
      travel(
        [-0.212, 0.897, 1.12, 0, 0.028, 0.701, -0.11, 36],
        [0.013, 0.638, 0.801, 0.027, 0.033, 0.689, 0.034, 31],
      );
      break;
    case 'm9c': {
      air('lamps', false);
      light(0xc5edff, 2.64, 1.15, 0.62, 0.21, 0.88);
      put('seal', porthole);
      crew('dock', -0.119, -1.635, -0.41, 0.27, 0.2 + 0.14 * q, 0.09, 0.35);
      const tap = cadence.taps.reduce((peak, at) => Math.max(peak, Math.exp(-970 * (q - at) ** 2)), 0);
      const lift = smooth(0.15, 0.51, q);
      const fingers = put(
        'hand',
        gauntlet,
        0.084,
        -0.316 + 0.199 * lift,
        -0.082 + 0.061 * tap,
        1.28,
        -0.013,
        0,
        -0.09,
      );
      fingers.grip(0.062, 0.236 * tap);
      put('bubbles', drops, 0, -0.088, 0.042, 0.312).drift(t, 1.1);
      travel(
        [-0.192, 0.04, 0.892, 0.011, 0, 0, 0.047, 41],
        [0.153, -0.045, 0.463, 0.064, -0.007, -0.031, -0.033, 36],
      );
      break;
    }
    case 'm9d': {
      // On the reverse, her three fingertips are still against the pane.
      // Sen answers by laying his glove against hers as he says her name.
      air('lamps', false);
      put('seal', porthole);
      const lean = smooth(0.12, 0.78, q);
      const reach = smooth(0.39, 0.76, q);
      const press = smooth(0.68, 0.83, q);
      crew('sen', 0.055, -1.615, -0.58 + 0.15 * lean, 0.1, -0.45 + 0.31 * lean,
        0.27 - 0.22 * lean, 0.14 + 0.56 * reach, 0.075);
      // The hull groans under pressure. Power dips, then the alarm light comes on.
      const hit = q - cadence.strain;
      const tremor = hit < 0 ? 0 : 0.011 * Math.exp(-38 * hit) * sin(219 * hit);
      const alarm = smooth(0.012, 0.045, hit);
      const power = 1 - smooth(-0.001, 0.011, hit);
      light(hit < 0.012 ? 0x89e7ff : 0xff411c, 2.21 * power + 4.6 * alarm, 0.7 + 0.7 * power, -0.62, 0.4, 0.38);
      put('hand', gauntlet, -0.098, -0.137, 0.048, 1.18, 0.04, -0.031, -0.063).grip(0.05);
      put('reply', gauntlet, 0.025 - 0.117 * reach, -0.365 + 0.228 * reach, -0.14 + 0.092 * press,
        1.26, PI - 0.04, -0.013, 0.22 - 0.26 * reach).grip(0.53 - 0.49 * reach);
      put('bubbles', drops, 0, -0.088, 0.042, 0.312).drift(t, 0.59);
      travel(
        [0.199, -0.018, 0.415, 0.011, -0.01, -0.35, -0.033, 33],
        [-0.117 + tremor, 0.038, 0.421, -0.008, 0.012, -0.255, 0.011 + tremor, 35],
      );
      break;
    }
    case 'm10a':
      harbor('dusk', 0.13);
      pier(0, 0.146, -0.19, 1.89);
      put('queue', queue, 0.122, 0.148, -0.137);
      crew('voss', 0.09, 0.146, 0, 0.62, -0.77 + 0.96 * q, 0.19, 0.25 + 0.31 * q);
      crew('sen', 1.41, 0.146, 0.167, -1.16, -0.24, 0.12, 0.31);
      for (let i = 0; i < 5; i++)
        put(
          'crate' + i,
          crate,
          -1.11 - 0.61 * (i % 2),
          0.146 + (i === 1 ? 0.69 : 0),
          -0.114 - 0.66 * Math.max(0, i - 1),
          0.691,
          0.16 * i,
        );
      boat(1, t, 7.34 - 1.77 * q, 1.53, -4.33, 5.72, -0.61, 0.066, 0.017);
      travel(
        [-1.87, 2.96, 4.18, 0.16, 1.21, -1.84, 0.072, 44],
        [1.282, 1.53, 2.71, 0.198, 1.34, -0.21, -0.04, 38],
      );
      break;
    case 'm10b':
    case 'm10c': {
      desk('dusk');
      crew('voss', 0.36, -0.9, -1.69, -0.08, -0.29, 0.41, 0.76, 0.05);
      const close = shot === 'm10c';
      const tilt = (1 - smooth(0.051, cadence.tumble, q)) * (1.154 + 0.054 * sin(t * 7)) + 0.014 * cos(8 * t);
      const x = close ? -0.37 + 0.439 * smooth(0, 0.745, q) : -0.713 + 0.343 * q;
      const a = close ? tilt : 1.15 + 0.05 * sin(t * 3);
      const yaw = close ? 1.47 + 8.607 * q : 0.93 + 0.54 * q;
      put(
        'band',
        weddingBand,
        x,
        0.007 + 0.55 * (0.114 * Math.abs(sin(a)) + 0.021 * cos(a)),
        0.159,
        0.55,
        yaw,
        a,
      );
      const first = put('loaf0', loaf, -0.421, 0.042, -0.181, 0.83, -0.073);
      for (let i = 1; i < 6; i++) {
        put(
          'loaf' + i,
          () => first.clone(),
          ((i % 3) - 1) * 0.421,
          0.042,
          -0.181 - 0.274 * Math.floor(i / 3),
          0.83,
          -0.073 + 0.129 * sin(i),
        );
      }
      if (close)
        travel(
          [-0.262, 0.16, 0.419, -0.341, 0.05, 0.159, 0.051, 29],
          [0.516, 0.438, 0.891, 0.03, 0.074, -0.133, -0.038, 34],
        );
      else
        travel(
          [-0.63, 0.411, 1.24, -0.441, 0.128, 0.011, -0.084, 33],
          [-0.249, 0.186, 0.493, -0.361, 0.08, 0.15, 0.023, 32],
        );
      break;
    }
    case 'm11a':
      desk('lamps');
      light(0xb4eddd, 2.84, 1.12, 0.53, 0.86, 0.19);
      letter('medical', 0, 0, 1, -0.045);
      put(
        'stylus',
        pen,
        -0.236 + 0.477 * q,
        0.0438,
        0.157 - 0.062 * smooth(0.32, 0.53, q),
        0.87,
        0.116,
        0.588,
        -0.59,
      );
      put('cup', coffee, -0.543, 0.011, 0.218, 1.31, -1.9);
      travel(
        [-0.387, 1.257, 0.45, 0.007, 0.063, -0.011, -0.091, 38],
        [0.116, 0.671, 0.334, 0.047, 0.027, 0.115, 0.052, 33],
      );
      break;
    case 'm11b':
      air('lamps', false);
      put('cable', wireRun).pulse(t);
      travel(
        [-1.837, 0.504, 0.732, -1.18, 0.102, 0.04, -0.151, 38],
        [1.209, 0.651, 0.559, 1.502, 0.104, 0.339, 0.029, 41],
      );
      break;
    case 'm11d':
      desk('lamps');
      screen('refuse', 0, 0.356, -0.26, 1, -0.149, -0.104);
      crew('vale', -0.763, -0.891, 0.721, 2.47, 0.039 - 0.48 * q, 0.277, 0.28);
      travel(
        [-0.697, 1.08, 1.647, -0.256, 0.507, -0.097, 0.031, 39],
        [0.171, 0.578, 0.883, -0.113, 0.372, -0.046, 0, 31],
      );
      break;
    case 'evidence':
      hearing();
      reel(false, -0.414, 0.181, -0.691, 0.571, 0.088, -0.24);
      put('mic', microphone, 0.263, 0.007, -0.942, 1.13);
      letter('filter', -0.096, -0.079, 0.57, 0.144);
      travel(
        [0.061, 0.376, 0.242, -0.407, 0.18, -0.68, 0.027, 31],
        [-0.533, 0.265, -0.028, -0.425, 0.194, -0.622, -0.014, 31],
      );
      break;
    case 'm12a':
      hearing();
      crew('vale', 0.098, -0.9, -1.689, 0.042, -0.429 + 0.598 * q, 0.388 - 0.254 * q, 0.64 - 0.52 * q, 0.085);
      reel(false, -0.414, 0.181, -0.691, 0.571, 0.088, -0.24);
      put('mic', microphone, 0.263, 0.007, -0.942, 1.13);
      letter('filter', -0.096, -0.079, 0.57, 0.144);
      travel(
        [-0.933, 0.477, 0.77, 0.041, 0.536, -1.316, -0.036, 36],
        [0.41, 0.833, -0.25, 0.108, 0.733, -1.52, 0.032, 31],
      );
      break;
    case 'm12b':
    case 'm12c': {
      // The archive has no return channel. Cross the table to Sen for the
      // missing question and hold the reverse on Vale through her answer.
      const question = shot === 'm12b';
      const turn = smooth(0.24, 0.73, q);
      hearing();
      letter('filter', -0.096, -0.079, 0.57, 0.144);
      put('stylus', pen, 0.507, 0.051, -0.168, 0.91, 0, PI / 2, -0.15);
      reel(false, -0.414, 0.181, -0.691, 0.571, 0.088, -0.24);
      put('mic', microphone, 0.263, 0.007, -0.942, 1.13);
      crew('vale', 0.098, -0.9, -1.689, 0.12, question ? 0.32 : 0.32 - 0.41 * turn,
        question ? 0.12 : 0.12 + 0.31 * turn, 0.22, 0.067);
      crew('sen', 1.129, -0.9, -1.026, -1.14, 0.23 - 0.67 * turn, 0.163, 0.19);
      if (question) {
        travel(
          [0.204, 0.676, 0.402, 1.072, 0.688, -1.003, -0.015, 23],
          [0.181, 0.654, -0.129, 1.023, 0.72, -1.03, 0.01, 25],
        );
      } else {
        travel(
          [0.802, 0.443, -0.742, 0.164, 0.683, -1.543, 0.022, 32],
          [0.416, 0.657, -0.986, 0.106, 0.696, -1.508, -0.011, 31],
        );
      }
      break;
    }
    case 'm12d':
      hearing();
      reel(false, -0.414, 0.181, -0.691, 0.571, 0.088, -0.24);
      put('mic', microphone, 0.263, 0.007, -0.942, 1.13);
      crew('vale', 0.098, -0.9, -1.689, 0.042, 0.47, 0.21, 0.23);
      crew('voss', -0.916, -0.9, -1.711, 0.638, 0.59 - 0.66 * q, 0.22, 0.42 * q);
      travel(
        [-0.37, 0.247, 0.028, -0.42, 0.179, -0.611, 0.011, 36],
        [-0.256, 0.691, 0.917, -0.42, 0.565, -1.103, -0.038, 36],
      );
      break;
    case 'e12a': {
      desk('dusk');
      letter('filter', -0.061, -0.159, 0.689, 0.117);
      const fall = smooth(0, cadence.badge, q);
      const bounce = 0.102 * Math.abs(sin(18 * (q - cadence.badge))) * Math.exp(-8 * Math.max(0, q - 0.29)) * fall;
      put(
        'badge',
        badge,
        0.236 - 0.185 * q,
        0.053 + 0.343 * (1 - fall) + bounce,
        0.066,
        0.471,
        0.13 + 1.47 * q,
        -0.98 * (1 - fall) + 3.67 * bounce,
      );
      travel(
        [0.481, 0.334, 0.934, 0.159, 0.164, 0.07, -0.067, 33],
        [-0.13, 0.401, 0.512, 0.053, 0.08, 0.01, 0.019, 34],
      );
      break;
    }
    case 'e12b':
      orbit();
      nacre(-3.08, 1, -13.2, 5.89, 0.61, 0.41, 0.21);
      put('moon', moon, 9.4, 1.3, -32, 9.93).signal(0.26);
      put('ghost', ghost, 0.91 - 0.34 * q, 0.32, -0.13, 0.993, 0.72, 0.117, 0.142);
      boat(1, t, -3.41 + 2.59 * q, -0.873, -2.07 * q + 2.18, 2.18, 2.7, -0.149, 0.134);
      travel(
        [0.41, 0.344, 7.82, 0, 0, -1, 0.078, 38],
        [-0.877, 0.461, 5.27, 0.54, 0.271, -0.467, -0.048, 33],
      );
      break;
    case 'e12c':
      orbit();
      nacre(-4.6, 1, -12.9, 5.96, 0.61, 0.47, 0.31);
      put('ghost', ghost, 0, 0, 0, 1, 1.31 + 0.18 * q, 0.067, 0.23 + 0.39 * q);
      travel(
        [1.17, 1.73, 2.13, 0.041, 0.021, 0, 0.119, 34],
        [-0.76, 0.48, 1.5, 0.256, 0.033, 0.021, -0.091, 33],
      );
      break;
    case 'e12d':
      orbit([0.119, 0.365, 0.563]);
      light(0xffdc9a, 3.28, 1.91, 0.28, -0.53, 0.48);
      put('ghost', ghost, 0, 0, 0, 1, PI / 2, 0, -0.487);
      put('shells', barnacles, 0, 0, 0, 1, PI / 2, 0, -0.487);
      put('droplets', drops, 0, -0.381, 0.151, 0.266).drift(t, 0.45);
      travel(
        [-0.393, -1.118, 1.221, -0.221, -0.168, 0.071, 0.14, 32],
        [0.264, -0.484, 0.314, 0.093, -0.203, 0.116, -0.13, 29],
      );
      break;
  }
}
