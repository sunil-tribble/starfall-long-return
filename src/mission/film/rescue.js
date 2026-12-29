// Three Knocks, Mission 9. Build the entire rescue in the same physical
// space as the campaign. All decisions are absolute so seeking is safe.
import { intercept } from './interception.js';
import { cellblock } from './cellblock.js';
import { salt, touchGlass } from './salt.js';
import { pose } from './beats.js';
import { articulation } from './dialogue.js';
import { delivery } from './delivery.js';
import { porthole } from './instruments.js';
import { flood } from './depths.js';
import { smooth } from './workshop.js';

const cuts = [
  [0, 'm9a'],
  [137, 'm9b'],
  [279, 'm9c'],
  [383, 'm9d'],
  [523, 'cells'],
  [667, 'warning'],
  [775, 'incoming'],
  [846, 'link'],
  [907, 'question'],
  [1006, 'order'],
  [1114, 'turn'],
  [1222, 'brace'],
  [1282, 'impact'],
  [1498, 'drift'],
  [1582, 'wait'],
  [1654, 'reply'],
  [1759, 'title'],
];

// The theatrical edit has its own caption clock. One line can cross a
// camera cut and one shot can carry several lines. Keep stage.t available
// for the camera and the hands while speech follows the recording.
const starts = Object.entries(delivery.m9.starts).sort((a, b) => a[1] - b[1]);
function performance(set, seconds) {
  const cue = starts.findLast(([, start]) => start <= seconds);
  if (!cue) return set;
  const [key, start] = cue;
  return {
    ...set,
    crew(role, ...args) {
      const actor = set.crew(role, ...args);
      actor.speak?.(...articulation(key, role, seconds - start));
      return actor;
    },
  };
}

function plea(stage, set, reach) {
  const { t, q } = stage;
  stage.air('lamps', false);
  stage.light(0x97dcff, 1.86, 1.75, -0.73, 0.52, 0.32);
  stage.fill.intensity = 0.17;
  stage.rim.color.setHex(0x4ec3f2);
  stage.put('seal', porthole);
  const glance = smooth(0.22, 0.64, q);
  set.crew('ana', -0.139, -1.657, -0.389, 0.18, -0.09 + 0.26 * glance,
    -0.02 + 0.09 * glance, 0.112, 0.024).pulse(0.17);
  touchGlass(stage.put, reach, true);
  stage.put('flood', flood).flow(t, 0);
  stage.travel(
    [-0.042, 0.026, 0.438, -0.077, -0.007, -0.31, 0.014, 30],
    [-0.083, 0.018, 0.367, -0.09, -0.008, -0.313, -0.012, 29],
  );
  stage.focus(0.65 - 0.071 * q, 3.6);
}

function onBridge(stage, set, shot) {
  const { q, t } = stage;
  const brace = shot === 'brace',
    warning = shot === 'warning';
  const pulse = 0.5 + 0.5 * Math.cos(6 * t);
  set.orbit([0.132, 0.33, 0.56], [-0.27, 0.057, -1], [0.076, -0.76, -0.63]);
  set.desk();
  stage.light(0xffd5a8, 2.04, 1.23, -0.78, 0.53, 0.46);
  stage.fill.intensity = 0.12 + pulse * 0.35;
  stage.fill.color.setHex(0xff3817);
  stage.rim.color.setHex(0x79ccff);
  if (shot === 'link') {
    // Vale tries the console once, catches herself, then looks back at Ivo.
    const lift = smooth(0.11, 0.51, t);
    const check = smooth(0.84, 1.19, t) - smooth(1.26, 1.71, t);
    const commit = smooth(1.21, 2.11, t);
    set.crew('vale', 0.037, -0.9, -1.67, -0.12, 0.21 - 0.36 * lift + 0.19 * check - 0.12 * commit,
      0.39 - 0.39 * lift + 0.16 * check + 0.08 * commit, 0.43 + 0.17 * check,
      0.13 - 0.044 * lift + 0.049 * commit);
    stage.travel(
      [-0.43, 0.773, -0.806, 0.013, 0.743, -1.55, 0.033, 25],
      [-0.24, 0.724, -0.913, 0.027, 0.743, -1.52, -0.014, 25],
    );
    return;
  }
  const turn = smooth(0.16, 0.72, q);
  set.crew(
    'vale',
    0.037,
    -0.9,
    -1.67,
    -0.12,
    warning ? 0.38 - 0.68 * turn : -0.26 + 0.46 * turn,
    warning ? 0.49 - 0.48 * turn : brace ? 0.06 + 0.31 * q : 0.19 - 0.24 * turn,
    0.21 + 0.17 * turn,
    0.06 + 0.08 * q,
  );
  if (warning) {
    set.reconstruction(false, -0.42, 0.18, -0.81, 0.58, 0.076, -0.22);
    stage.travel(
      [-0.74, 0.62, -0.41, 0.05, 0.642, -1.61, 0.046, 28],
      [-0.426, 0.69, -0.67, 0.017, 0.715, -1.59, 0.006, 26],
    );
  } else if (brace) {
    stage.travel(
      [0.16, 0.73, -0.791, 0.033, 0.762, -1.585, -0.03, 25],
      [0.12, 0.712, -0.901, 0.034, 0.738, -1.53, 0.013, 24],
    );
  } else {
    stage.travel(
      [0.813, 0.691, -0.73, 0.08, 0.712, -1.595, 0.023, 27],
      [0.14, 0.681, -0.756, 0.047, 0.76, -1.595, -0.019, 28],
    );
  }
}

function atWindow(stage, set, waiting) {
  const { q, t } = stage;
  stage.air('lamps', false);
  stage.light(waiting ? 0x91dafa : 0xff582d, waiting ? 1.81 : 2.95, 1.84, -0.83, 0.49, 0.17);
  stage.put('seal', porthole);
  const look = smooth(0.09, 0.62, q);
  set.crew(
    'sen',
    0.089,
    -1.642,
    -0.49,
    0.08,
    waiting ? 0.14 - 0.19 * q : -0.1 - 0.53 * look,
    0.17 - 0.22 * look,
    0.65,
    0.091,
  );
  stage.put('flood', flood).flow(t, 0, 0);
  if (waiting)
    stage.travel(
      [0.076, 0.04, 0.486, 0.087, -0.014, -0.46, 0.046, 26],
      [0.01, 0.02, 0.203, 0.073, -0.02, -0.46, 0, 28],
    );
  else
    stage.travel(
      [-0.55, 0.079, 0.71, 0.041, -0.042, -0.52, -0.031, 32],
      [-0.31, 0.041, 0.453, 0.018, -0.02, -0.465, 0.018, 27],
    );
}

export function rescue(stage, set, seconds) {
  const frame = Math.min(1758.999, Math.max(0, seconds * 24));
  const index = cuts.findLastIndex(([at]) => at <= frame);
  const [at, shot] = cuts[index],
    length = cuts[index + 1][0] - at;
  // The original reverse is cut on the pressure alarm, before the tail.
  const poseLength = shot === 'm9d' ? 153 : shot === 'reply' ? 104 : length;
  set = performance(set, seconds);
  // Cut back just before the fingertips meet at frame 502. The reach
  // keeps advancing through Ana's close-up on the original reverse clock.
  if (frame >= 464 && frame < 500) {
    stage.begin((frame - 464) / 24, (frame - 464) / 36);
    stage.shot = 'plea';
    return plea(stage, set, pose((frame - at) / poseLength));
  }
  stage.begin((frame - at) / 24, Math.min(1, (frame - at) / poseLength));
  stage.shot = shot;
  if (index < 4) return salt(stage, set, shot);
  if (shot === 'cells') return cellblock(stage);
  if (shot === 'warning' || shot === 'link' || shot === 'order' || shot === 'brace') return onBridge(stage, set, shot);
  if (shot === 'question' || shot === 'wait') return atWindow(stage, set, shot === 'wait');
  if (shot === 'reply') {
    salt(stage, set, 'm9c');
    stage.light(0x8fdfff, 1.54, 0.91, 0.25, 0.71, 0.33);
    stage.travel(
      [0.057, -0.056, 0.52, -0.065, -0.013, -0.131, 0.03, 29],
      [-0.12, 0.007, 0.667, -0.032, -0.017, -0.122, -0.018, 34],
    );
    stage.focus(0.938 - 0.32 * smooth(0.17, 0.53, stage.q), 2.4);
    return;
  }
  intercept(stage, set, shot);
}
