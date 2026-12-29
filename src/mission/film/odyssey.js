import { boards } from './boards.js';
import { directions } from './directions.js';
import { blocking } from './blocking.js';
import { rescue } from './rescue.js';
import { salt } from './salt.js';
import { glass } from './glass.js';
import { homecoming } from './return.js';
import { studio } from './stage.js';

// The ground cuts use the real placements in the same terrain as the
// subsequent mission. Screen coordinates in flight are independent of it.
export const locations = {
  m7c: [
    [20.7, 35.1, 15.1, 0.82, 0.18, 2.84],
    [20.7, 35.1, 13.7, 0.12, 0.24, 2.91],
  ],
  m7d: [
    [17, 42, 11.2, 1.14, 0.55, 0.33],
    [22, 45, 26.5, 0.12, 0.82, 0],
  ],
  m8c: [
    [7, 18, 14, 0.81, 0.25, 1.72],
    [7, 18, 9.3, 0.11, 0.23, 1.6],
  ],
  m8d: [
    [14, 22, 9, -1.04, 0.47, 0.11],
    [14, 22, 3.79, -0.36, 0.32, 0.33],
  ],
  m10d: [
    [9, 12, 10.8, 0.96, 0.28, 2.19],
    [9, 12, 14, 0.13, 0.34, 1.71],
  ],
  m11c: [
    [8, 16, 14.7, 0.59, 0.18, 3.49],
    [10.2, 17.5, 17.8, 1.23, 0.25, 2.71],
  ],
  m14d: [
    [24, 20, 11.5, 0.98, 0.18, 1.55],
    [24, 20, 8.53, 0.23, 0.29, 1.42],
  ],
  m15d: [
    [18.4, 18, 16.1, 0.43, 0.136, 3.47],
    [16.1, 18.4, 18.6, -0.32, 0.199, 3.01],
  ],
  m16d: [
    [7.65, 17, 13.6, 0.62, 0.094, 2.78],
    [9, 17, 15.42, 0.16, 0.137, 2.26],
  ],
  m17d: [
    [24.5, 25, 11.4, 0.08, 0.17, 1.92],
    [24.5, 25, 14.7, 1.13, 0.45, 1.21],
  ],
  m18d: [
    [21, 42, 13.1, 0.39, 0.137, 2.85],
    [21, 42, 14.7, 0.821, 0.209, 2.79],
  ],
  m19d: [
    [9.4, 29, 14.6, 0.29, 0.22, 3.4],
    [11.2, 30, 18.8, 1.09, 0.27, 2.72],
  ],
  m20c: [
    [36, 20, 15.6, 0.84, 0.22, 2.75],
    [36, 20, 12.28, 0.05, 0.29, 2.75],
  ],
  m20d: [
    [12.9, 23, 11.9, 2.08, 0.48, 0.07],
    [11, 23, 6.46, 3.11, 0.26, 0.2],
  ],
  m21b: [
    [7.5, 27, 11.7, 1.03, 0.2, 2.06],
    [7.5, 27, 9.51, 0.34, 0.31, 2.01],
  ],
  m22b: [
    [21.5, 21.5, 12, 0.81, 0.34, 1.48],
    [21.5, 21.5, 8.41, 0.21, 0.21, 1.58],
  ],
  m23d: [
    [10, 20, 15.9, 0.48, 0.22, 3.49],
    [11.7, 21.2, 18.94, 0.99, 0.31, 2.65],
  ],
  m24d: [
    [27, 7, 18.6, 0.68, 0.18, 3.95],
    [27, 7, 16.8, 0.06, 0.14, 3.89],
  ],
};

const staged = new Set(Object.values(boards).flatMap((cuts) => cuts.map(([id]) => id)));
export const isReelShot = (shot) => staged.has(shot);

export function odyssey(api) {
  const stage = studio(api),
    set = blocking(stage);
  function act(shot, t, p, s) {
    if (shot === 'rescue') return rescue(stage, set, t);
    stage.begin(t, p);
    stage.shot = shot;
    stage.campaign = s;
    if (isReelShot(shot)) return directions[shot[0]](stage, set, shot, s);
    if (s.mission <= 12) return salt(stage, set, shot);
    if (s.mission <= 18) return glass(stage, set, shot);
    homecoming(stage, set, shot, s.choice);
  }
  return { act, shoot: stage.shoot, dispose: stage.dispose };
}
