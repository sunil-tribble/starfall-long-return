// Three Knocks, Mission 9. Build the entire rescue in the same physical
// space as the campaign. All decisions are absolute so seeking is safe.
import { intercept } from './interception.js';
import { cellblock } from './cellblock.js';
import { salt } from './salt.js';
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

function onBridge(stage, set, shot) {
  const { q, t } = stage;
  const brace = shot === 'brace',
    warning = shot === 'warning';
  const pulse = 0.5 + 0.5 * Math.cos(6 * t);
  set.orbit([0.132, 0.33, 0.56], [-0.27, 0.057, -1], [0.076, -0.76, -0.63]);
  set.desk();
  stage.light(0xffc98c, 1.47, 1.17, -0.78, 0.65, -0.16);
  stage.fill.intensity = 0.12 + pulse * 0.35;
  stage.fill.color.setHex(0xff3817);
  stage.rim.color.setHex(0x79ccff);
  const turn = smooth(0.16, 0.72, q);
  set.crew(
    'vale',
    0.037,
    -0.9,
    -1.67,
    -0.12,
    warning ? 0.48 - 0.71 * turn : -0.26 + 0.46 * turn,
    warning ? 0.49 - 0.48 * turn : brace ? 0.06 + 0.31 * q : 0.19 - 0.24 * turn,
    0.21 + 0.17 * turn,
    0.06 + 0.08 * q,
  );
  if (warning) {
    set.reconstruction(false, -0.42, 0.18, -0.81, 0.58, 0.076, -0.22);
    stage.travel(
      [-0.92, 0.57, -0.23, 0.026, 0.545, -1.62, 0.046, 31],
      [-0.48, 0.65, -0.56, 0, 0.673, -1.65, 0.006, 27],
    );
  } else if (brace) {
    stage.travel(
      [0.16, 0.73, -0.791, 0.033, 0.729, -1.64, -0.03, 24],
      [0.12, 0.712, -0.935, 0.034, 0.704, -1.64, 0.013, 24],
    );
  } else {
    stage.travel(
      [0.98, 0.66, -0.73, 0.12, 0.667, -1.59, 0.023, 27],
      [0.14, 0.561, -0.82, 0.047, 0.671, -1.67, -0.019, 28],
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
  stage.begin((frame - at) / 24, Math.min(1, (frame - at) / poseLength));
  stage.shot = shot;
  if (index < 4) return salt(stage, set, shot);
  if (shot === 'cells') return cellblock(stage);
  if (shot === 'warning' || shot === 'order' || shot === 'brace') return onBridge(stage, set, shot);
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
