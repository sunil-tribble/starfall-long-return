import { cadence } from './beats.js';
import { smooth } from './workshop.js';
import { gauntlet, mina, fishingRod } from './crew.js';
import { page, drops, whistle } from './keepsakes.js';
import { shore, bell, cleat, pierLights, float, crate } from './quay.js';
import { keys } from './instruments.js';
import { lowWater, foundry, dredger, lifeboat, capsule, pennants } from './foundry.js';
const { sin, cos, PI } = Math;

export function homecoming(stage, set, shot, choice) {
  const { t, q, put, air, particles, travel, boat, light } = stage;
  const { harbor, pier, desk, crew, authored, letter, screen, engine } = set;
  switch (shot) {
    case 'm19a':
    case 'm19b':
    case 'm19c': {
      air('salt', true, -0.21);
      put('street', lowWater);
      crew('sen', -0.91, 24.188, 5.61, 0.162, 0.47 - 0.61 * q, 0.181 + 0.392 * q, 0.28, 0.051 + 0.125 * q);
      crew('voss', 1.126, 24.106, 3.43, -0.511, 0.084 + 0.41 * q, 0.192, 0.089);
      // Original Blender workers establish that this is a populated recovery
      // dock, not a two-person tableau.  They are deliberately staged behind
      // the speaking pair so the dialogue eye-lines remain clean.
      authored?.('m19-dockhand-a', 'vale', -3.06, 24.09, 3.82, 0.76, 0.42, 0.21, 0.03, 0.12);
      authored?.('m19-dockhand-b', 'mina', 3.08, 24.1, 4.62, 0.93, -0.51, -0.18, 0.04, 0.06);
      if (shot === 'm19a') {
        boat(4, t, -8.53 + 4.01 * q, 24.083 + 1.42 * q, -4.604, 4.74, 1.36, -0.127, 0.159);
        travel(
          [2.416, 25.598, 9.671, -0.342, 25.077, 4.133, 0.113, 37],
          [-2.747, 24.377, 11.296, -0.467, 24.673, 3.058, -0.036, 41],
        );
      } else if (shot === 'm19b') {
        travel(
          [3.361, 26.529, 6.7, -0.563, 24.289, 5.433, 0.058, 42],
          [0.774, 28.511, 6.617, 1.529, 21.504, 4.79, -0.096, 46],
        );
      } else {
        boat(2, t, 5 - 5.64 * q, 1.486, 5.692, 2.971, -1.67, 0.013, -0.041);
        travel(
          [-0.266, 24.615, 8.273, 1.037, 15.681, 5.233, 0.154, 42],
          [6.838, 9.617, 34.513, 0.517, 12.446, 1.749, -0.106, 51],
        );
      }
      break;
    }
    case 'm20a': {
      air('dusk', true, 0.117);
      put('industry', shore, 0, -0.147, -8.147, 0.671).tide(t);
      const x = -1.439 + 0.5497 * t;
      put('walker', foundry, x, -0.143, 0).walk(t);
      travel(
        [8.752, 1.217, 17.459, -0.597, 3.77, 0.21, -0.061, 38],
        [-5.88, 2.042, 14.717, x, 3.547, 0, 0.051, 41],
      );
      break;
    }
    case 'm20b':
      desk('dusk');
      crew('dock', 0.042, -0.9, -1.627, -0.281, 0.031 + 0.65 * q, 0.168 - 0.214 * q, 0.819 * q);
      screen('call', -0.743, 0.279, -0.618, 0.769, 0.532, -0.184);
      travel(
        [0.536, 0.348, 0.131, 0.057, 0.591, -1.478, 0.144, 34],
        [-0.283, 0.701, -0.6, 0.013, 0.729, -1.499, -0.067, 36],
      );
      particles();
      break;
    case 'm21a':
      desk('lamps');
      screen('sonar', 0.072, 0.363, 0.013, 1.083, 0.019, -0.097);
      put('shell', whistle, 0.281, 0.059, 0.411, 0.462, -0.401, -PI / 2);
      travel(
        [-0.582, 0.473, 1.436, -0.074, 0.278, 0.148, -0.108, 36],
        [0.281, 0.371, 1.116, -0.031, 0.369, 0.247, 0.094, 33],
      );
      break;
    case 'm21c':
    case 'm21d': {
      air('storm', true, -0.23);
      const second = shot === 'm21d',
        clock = 4.2 * (stage.p + Number(second));
      put('mill', dredger, 3.84 - 1.44 * clock, 3.41, -2.654, 1, -0.123).spin(clock);
      put('rescue', (s) => lifeboat(s, 5), 0.276, 0.163, 0.11, 1, 0.316, 0.031 * sin(t), 0.159).blink(t);
      put('glass', capsule, 0.276, 0.163, 0.11, 1, 0.316, 0.031 * sin(t), 0.159);
      if (second)
        travel(
          [-0.736, 0.249, 3.656, 0.079, 0.411, 0.119, -0.13, 38],
          [1.47, 0.647, 2.725, 0.463, 0.451, -0.084, 0.081, 34],
        );
      else
        travel(
          [2.437, 1.291, 4.127, 2.286, 3.331, -2.611, 0.141, 42],
          [1.517, 0.847, 3.294, -0.287, 1.366, -1.434, -0.052, 37],
        );
      particles(true);
      break;
    }
    case 'm22a': {
      harbor('lamps', 0.228);
      for (let j = 0; j < 5; j++) {
        const k = j - 2,
          x = k * 2.844,
          y = 0.396 + 0.097 * sin(t + j),
          z = -0.733 * Math.abs(k) - 0.21 * k * k,
          yaw = -0.26 + 0.239 * k;
        put('rescue' + j, () => lifeboat(stage, 4 + j), x, y, z, 1, yaw, 0.02, 0.036 * sin(t + j)).blink(
          t + j,
        );
        put('glass' + j, capsule, x, y, z, 1, yaw, 0.02, 0.036 * sin(t + j));
      }
      travel(
        [4.731, 3.01, 13.49, 0.209, 0.478, -1.282, 0.048, 46],
        [-0.619, 0.793, 3.69, 0.193, 0.42, -0.036, -0.053, 37],
      );
      break;
    }
    case 'm22c':
      desk('lamps');
      crew('voss', -0.739, -0.9, -1.717, 0.511, 0.632 - 0.233 * q, 0.141, 0.394);
      crew('vale', 0.416, -0.9, -1.628, -0.282, -0.394 + 0.192 * q, 0.128 + 0.282 * q, 0.022);
      letter('memorial', 0.038, -0.327, 0.613, 0.22);
      travel(
        [-0.987, 0.687, 0.688, -0.19, 0.657, -1.538, 0.059, 34],
        [0.393, 0.805, -0.321, 0.246, 0.686, -1.539, -0.018, 33],
      );
      break;
    case 'm22d':
      desk('lamps');
      light(0xffddbc, 2.86, 1.29, 0.57, 0.931, 0.42);
      letter('memorial', 0, 0, 0.893, -0.033);
      travel(
        [-0.16, 0.853, 0.448, 0.016, 0.064, -0.156, 0.081, 32],
        [0.141, 0.706, 0.411, -0.057, 0.04, 0.151, -0.072, 34],
      );
      break;
    case 'm23a':
      harbor('dusk', 0.103);
      pier(0, 0.263, -0.084, 1.72);
      for (let i = 0; i < 3; i++)
        put('flags' + i, pennants, 0, 0.25, -1.5 - 3.04 * i, 1, 0, 0.089 * sin(i * 1.9 + t));
      crew('sen', -1.25, 0.263, -0.16, 0.98, -0.341 + 0.31 * q, 0.149, 0.64);
      crew('dock', 1.739, 0.263, -0.067, -1.27, -0.26, 0.121, 0.23);
      crew('voss', 0.182, 0.263, -0.328, -0.231, 0.742 - 0.463 * q, 0.226, 0.603 - 0.36 * q);
      crew('vale', 0.853, 0.263, -1.247, -0.033, -0.481, 0.043, 0.195);
      authored?.('m23-pierhand-a', 'sen', -2.47, 0.263, -1.76, 0.82, 0.31, 0.18, 0.02, 0.17);
      authored?.('m23-pierhand-b', 'voss', 2.48, 0.263, -2.11, 0.77, -0.37, -0.16, 0.04, 0.09);
      boat(2, t, 4.148 - 5.178 * q, 3.451, -8.468, 3.422, -1.468, 0.083, -0.046);
      for (let i = 0; i < 4; i++) put('crate' + i, crate, -2.828, 0.265, i - 2.35, 0.92, 0.059);
      travel(
        [-1.912, 1.739, 6.291, 0.011, 1.895, -0.297, -0.041, 37],
        [1.223, 1.457, 2.919, 0.014, 1.55, -0.207, 0.049, 36],
      );
      break;
    case 'm23b':
    case 'm23c':
      harbor('dusk');
      pier(0, 0.211, 0, 0.76);
      put('cleat', cleat, 0.201, 0.214, -0.421, 1, 0.098);
      for (let i = 0; i < 3; i++) {
        const fall = shot === 'm23c' ? 1 : smooth(0.048 * i, cadence.pass(i), q);
        put(
          'pass' + i,
          () => page('pass'),
          -0.272 + 0.289 * i + 0.047 * sin(i + 3 * fall),
          0.22 + i * 0.005 + (0.427 + 0.134 * i) * (1 - fall),
          0.027 + 0.041 * i,
          0.319,
          0.391 * i + fall * 5.79,
          -PI * 0.5 * fall,
          (1 - fall) * 3.7,
        );
      }
      if (shot === 'm23b') {
        travel(
          [-0.213, 0.846, 1.027, -0.031, 0.462, -0.038, 0.123, 37],
          [0.114, 0.921, 0.811, 0.013, 0.233, 0.043, -0.061, 35],
        );
        break;
      }
      boat(1, t, -3.51 + 4.932 * q, 1.747, -8.945, 3.338, 1.271, -0.045, -0.124);
      travel(
        [0.427, 0.697, 0.32, 0.133, 0.331, -0.417, -0.032, 37],
        [-0.542, 0.328, 0.952, 0.091, 0.486, -0.666, 0.055, 33],
      );
      break;
    case 'm24a':
      desk('morning');
      letter('ticket', 0, 0.031, 0.826, 0.046);
      put('whistle', whistle, -0.371, 0.071, 0.136, 0.411, 1.2, -PI / 2);
      put('glove', gauntlet, 0.317, 0.061, 0.704, 1.81, 0.068, -PI / 2, -0.246).grip(0.417);
      travel(
        [-0.317, 1.024, 0.792, -0.113, 0.061, 0.137, 0.072, 36],
        [0.062, 0.871, 0.436, -0.071, 0.036, -0.031, -0.038, 34],
      );
      break;
    case 'm24b':
      desk('morning');
      put('keys', keys);
      engine(-1.237, 3.771, -11.61, 3.826, -0.341, 0.067);
      travel(
        [-0.689, 0.739, 1.229, 0.056, 0.174, 0.054, 0.038, 35],
        [0.712, 0.383, 1.351, -0.029, 0.23, 0.071, -0.059, 34],
      );
      break;
    case 'm24c':
      harbor('clear');
      engine(0.219, 6.141, -2.439, 4.414, 0.119 + 0.157 * q, 0.204, -0.094);
      put('droplets', drops, 0, 2.121, 1.252, 4.65).drift(t, 0.631);
      travel(
        [-0.372, 0.536, 5.612, 0.114, 4.879, -2.631, -0.129, 48],
        [6.434, 3.541, 16.216, 0.189, 6.415, -2.514, 0.067, 38],
      );
      break;
    case 'e24a':
      harbor('morning', 0.19);
      pier(0, 0.225, 5.63, 0.927);
      put('child', mina, 0.079, 0.225, 0.406, 1, 0.223).watch(t);
      crew('sen', -0.816, 0.225, 0.824, -2.781, -0.278 + 0.331 * q, 0.364, 0.111);
      set.boat(0.173, -1.53, -0.239 + 0.261 * q, 0.371);
      travel(
        [1.534, 1.56, 4.379, -0.21, 1.175, 0.518, 0.019, 36],
        [-0.031, 0.932, 2.414, 0.022, 0.991, 0.392, -0.037, 36],
      );
      break;
    case 'e24b':
      harbor('morning', -0.47);
      if (choice === 'dismantle') {
        put('bell', bell, 0, 2.01, 0.012, 0.793, 0.17, 0, 0.143 * sin(cadence.bell * t)).ring(t);
        put('lights', pierLights);
        pier(0, 0.136, 2.946, 0.771);
        travel(
          [-0.872, 1.148, 1.969, 0.006, 1.523, 0, 0.07, 32],
          [1.146, 1.623, 2.927, -0.023, 1.65, -0.18, -0.047, 35],
        );
      } else {
        for (let i = 0; i < 3; i++) {
          put('lights' + i, pierLights, (i - 1) * 6.12, -0.028, -6.33 - 3.61 * i, 1.237);
        }
        engine(4.255, 5.353, -16.429, 3.711, 0.337, -0.167);
        boat(
          4,
          t,
          -5.11 + 10.531 * q,
          1.964 + 4.358 * q * q,
          -3.14 - 4.019 * q,
          3.571,
          1.874,
          -0.673 * q,
          0.081,
        );
        travel(
          [-0.883, 1.921, 5.2, -3.298, 2.014, -3.851, 0.119, 37],
          [0.838, 2.352, 4.371, 4.741, 5.462, -8.711, -0.048, 34],
        );
      }
      break;
    case 'e24c':
      harbor('dusk', 0.091);
      put('lights', pierLights);
      pier(0, 0.136, 2.946, 0.771);
      travel(
        [-0.927, 2.296, 2.909, -0.45, 2.29, 0.081, -0.059, 34],
        [0.51, 2.261, 3.731, 0.043, 2.219, -0.132, 0.039, 34],
      );
      break;
    case 'e24d': {
      harbor('dusk', 0.274);
      pier(0, 0.225, 5.63, 0.927);
      const child = put('child', mina, 0.079, 0.225, 0.406, 1, 0.223);
      child.watch(t);
      const sen = crew('sen', -0.867, 0.225, 0.692, -3.07, -0.47 + 0.498 * q, 0.289, 0.51);
      set.boat(0.114, -1.694, -0.238 + 0.294 * q, 0.539);
      const y =
        set.seaLevel(0.381, -1.853) - 0.146 * smooth(0.196, cadence.bite, q) + 0.148 * smooth(0.299, 0.379, q);
      const bite = put('float', float, 0.381, y, -1.853, 0.731, 0.261, 0.104, 0.176 * cos(t * 2.91));
      const still = put(
        'second',
        float,
        -0.947,
        set.seaLevel(-0.947, -2.26),
        -2.26,
        0.61,
        -0.33,
        0.04,
        -0.104 * sin(t),
      );
      put('firstRod', () => fishingRod(stage, 1)).cast(child, bite, t);
      put('otherRod', () => fishingRod(stage, -1)).cast(sen, still, t);
      // Hold the pair together for the closing line and the long fade.
      const reveal = 0.915 * smooth(0.021, 0.658, q) + 0.085 * q;
      travel(
        [0.571, 0.483, -0.662, 0.121, 0.169, -1.727, -0.074, 33],
        [1.386, 1.354, 4.36, -0.331, 1.143, 0.05, 0.005, 40],
        reveal,
      );
      break;
    }
  }
}
