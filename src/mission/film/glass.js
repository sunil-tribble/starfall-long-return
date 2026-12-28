import { cadence } from './beats.js';
import { smooth, lerp } from './workshop.js';
import { drops, whistle, courier } from './keepsakes.js';
import { coffee } from './quay.js';
import { flagship, stranded, spindrift, graveyard, lifeline, moon } from './orrery.js';
import { brokenCapital, dreadnought, spectralFleet } from './fleet-foundry.js';

const { sin, cos, PI } = Math;
const violet = [0.49, 0.32, 0.91],
  mint = [0.09, 0.81, 0.71],
  dawn = [0.88, 0.53, 0.21];

// Keep both ends of the two-shot inside the frame. The chapter card
// takes the left side in landscape and the lower portion in portrait.
function frameApproach({ camera, preview }) {
  const wide = camera.aspect >= 1;
  const span = preview && wide ? 2.74 : 1.72;
  camera.zoom = Math.min(camera.zoom, camera.aspect / span);
  if (preview && !wide) camera.view.offsetY = 28;
  camera.updateProjectionMatrix();
}

export function glass(stage, set, shot) {
  const { t, q, put, expose, travel, particles, ship, boat, light, rocks } = stage;
  const { desk, crew, letter, reconstruction, screen, orbit, nacre, engine } = set;
  // The late-space-opera shots deliberately do not borrow skirmish hulls:
  // these are camera-close Ninth Fleet capital ships with their own relief,
  // engine plumbing and silhouette. Earlier campaign cuts retain their
  // original staging and trailer timing.
  function capital(name, x, y, z, size, yaw, pitch = 0, roll = 0, cold = false) {
    const actor = put(
      name,
      () => dreadnought(stage, { cold, fleet: false }),
      x,
      y,
      z,
      size,
      yaw,
      pitch,
      roll,
    );
    actor.animate(t);
    return actor;
  }
  switch (shot) {
    case 'm13a': {
      orbit(mint, [0.064, -0.178, -1], [-0.24, -0.77, -0.613], { ice: 1 });
      light(0xffac53, 4.13, 1.73, 0.67, 0.37, -0.84);
      stage.rim.color.setHex(0x58b9dc);
      stage.fill.intensity = 0.189;
      const scale = [3.37, 4.02, 3.124][stage.field.roster[0].unit.faction];
      put('stranded', stranded, 2.99, 1.402, -11.35, scale * 1.57, -0.38 - 0.24 * q, 0.52, -0.327).flash(t);
      put('drift', spindrift, -0.34 * q, 0.016 * q, 0.51 - 0.15 * q, 1, 0, 0, 0.067 * q);
      const vale = crew(
        'vale',
        -0.714 + 0.083 * q,
        -0.511 + 0.064 * q,
        1.1 - 0.64 * q,
        2.51 - 0.15 * q,
        -0.41 + 0.48 * q,
        -0.11,
        0.49 + 0.44 * q,
        -0.08,
        0.52,
        0.27 + 0.29 * q,
      );
      put('line', lifeline).tow(vale, q);
      travel(
        [-0.3, 0.28, 2.28, -0.1, 0.22, 0.65, -0.042, 36],
        [0.27, 0.08, 3.62, 0.15, 0.137, 1.24, 0.036, 36],
      );
      frameApproach(stage);
      // Pull focus in diopters as both subjects recede. Interpolating
      // metres would throw Vale out of focus in the first few frames.
      const rack = smooth(0.34, 0.67, q);
      const visor = 1.04 + 1.89 * q;
      const deck = 13.68 + 1.34 * q;
      const blur = stage.preview ? 0.94 : lerp(3.62, 1.17, rack) * stage.camera.zoom;
      stage.focus(1 / lerp(1 / visor, 1 / deck, rack), blur);
      break;
    }
    case 'm13b':
      orbit(mint, [-0.063, 0.047, -1], [-0.18, -0.78, -0.63], { ice: 1 });
      light(0xffb56a, 1.69, 0.86, -0.86, 0.56, -0.59);
      stage.rim.color.setHex(0x52b9ff);
      stage.fill.intensity = 0.085;
      desk();
      crew('sen', -0.033, -0.9, -1.65, -0.11, -0.37 + 0.38 * q, 0.115 + 0.43 * q, 0.5 + 0.26 * q, 0.127);
      put('cup', coffee, 0.536, 0.014, -0.19, 1.4, 0.39);
      letter('roster', 0, 0, 0.743, -0.093, 0.045);
      travel(
        // Stay with Sen as he reads his own sentence. The next cut
        // supplies the names. A tilt down lost his face between lines.
        [-0.32, 0.72, 0.025, 0.02, 0.635, -1.48, 0.042, 30],
        [0.145, 0.594, -0.43, -0.023, 0.663, -1.45, -0.019, 26],
        smooth(-0.23, 1.23, q),
      );
      break;
    case 'm13c':
      orbit(mint);
      desk();
      letter('roster', 0, 0, 0.743, -0.093, 0.045);
      put('cup', coffee, 0.536, 0.014, -0.19, 1.4, 0.39);
      travel(
        [0.046, 0.644, 0.41, 0, 0.046, -0.078, -0.071, 32],
        [-0.063, 0.562, 0.244, 0, 0.045, 0.025, 0.052, 31],
      );
      break;
    case 'm13d': {
      const eclipse = smooth(0.18, 0.83, q);
      orbit(mint, [0.226, 0.012, -1], [-0.21, -0.73, -0.683], { ice: 1 });
      put('stranded', stranded, -0.46, 0.97, -12, 4.38, -0.62 - 0.073 * q, 0.49, -0.286).flash(t);
      crew('vale', 0.14, -1.59, 0.047, -0.76, -0.31 + 0.76 * q, -0.21 + 0.47 * q, 0.16, 0.07, 1, -0.066);
      light(0xff9139, 4.31 - 3.97 * eclipse, 1.21, -0.77, 0.02, -0.48);
      stage.rim.color.setHex(0x51b8f7);
      stage.fill.intensity = 0.129;
      travel(
        [-0.45, 0.015, 1.55, -0.056, 0.053, 0.114, -0.023, 33.6],
        [-0.133, 0.116, 1.063, 0.055, 0.057, 0.13, 0.018, 30.5],
      );
      frameApproach(stage);
      stage.focus(1.397 - 0.56 * q, 4.36 * stage.camera.zoom);
      break;
    }
    case 'm14a':
      orbit([0.692, 0.341, 0.214], [0.12, 0.08, -1]);
      light(0xffcf91, 2.44, 1.39, 0.49, 0.74, 0.167);
      rocks(false, q);
      put('scrap', graveyard).tumble(t);
      put('fracture', brokenCapital, 0.087, 0.028, -1, 1.31, 1.364 + 0.23 * q, -0.14, 0.68 + 0.44 * q).drift(
        t,
      );
      travel(
        [-1.145, 1.71, 3.619, 0.014, 0.077, -1.1, -0.199, 44],
        [2.613, 0.414, 2.498, 0.441, 0.031, -1.631, 0.096, 44],
      );
      break;
    case 'm14b':
      orbit([0.692, 0.341, 0.214]);
      put('scrap', graveyard).tumble(t + 6);
      reconstruction(
        true,
        0,
        0.081 * cos(t * 0.68),
        -0.141,
        0.894,
        -0.63 + q,
        -0.427 + 0.622 * q,
        0.53 - 0.622 * q,
      );
      put('bubbles', drops, 0.03, 0.046, -0.069, 1.031).drift(t, 0.58);
      travel(
        [-0.416, 0.173, 2.243, 0, 0.077, -0.126, -0.107, 35],
        [0.18, -0.197, 1.166, 0.066, -0.036, -0.129, 0.043, 37],
      );
      break;
    case 'm14c':
      orbit([0.69, 0.34, 0.214]);
      put('scrap', graveyard, 0, 0, -1).tumble(t);
      crew('voss', 0.084, -1.663, 0, -0.43, -0.14 + 0.52 * q, 0.02 + 0.279 * q, 0.87 - 0.39 * q, 0.013);
      reconstruction(true, -0.287, -0.338, 0.412, 0.311, 0.28, -0.24, 0.075);
      travel(
        [-0.211, -0.131, 1.293, -0.071, -0.124, 0.172, -0.094, 33],
        [-0.781, 0.039, 0.692, -0.036, 0.012, 0.11, -0.021, 31],
      );
      break;
    case 'm15a':
      orbit(violet, [-0.28, 0.078, -1], [0.18, -0.731, -0.589], { ice: 1 });
      light(0xffc86a, 4.13, 2.46, -0.21, 0.51, 0.88);
      put('whistle', whistle, 0, 0, 0, 1, -0.43 + 0.792 * q, -0.313 + 0.401 * q, -0.199 + 0.26 * q);
      put('bubbles', drops, 0.056, 0.019, -0.187, 1.081).drift(t, 0.59);
      travel(
        [0.62, 0.29, 1.231, -0.045, 0.016, 0.055, 0.081, 31],
        [-0.52, 0.04, 1.304, -0.067, 0.018, -0.037, -0.139, 34],
      );
      break;
    case 'm15b':
      orbit(violet);
      desk();
      screen('call', 0, 0.36, -0.041, 1, 0.084, -0.054);
      put('whistle', whistle, -0.26, 0.047, 0.368, 0.46, -0.24, -PI / 2);
      travel(
        [-0.572, 0.189, 0.934, -0.229, 0.171, 0.139, 0.072, 33],
        [0.341, 0.351, 1.191, -0.088, 0.392, 0.196, -0.048, 31],
      );
      break;
    case 'm15c': {
      orbit(violet, [0.369, 0.184, -1], [0.19, -0.935, -0.211]);
      const tune = [
        [-4.715, -0.606, -6.92, 1.739],
        [0, 0.41, -12, 1.86],
        [5.82, 1.424, -19, 2.34],
      ];
      tune.forEach(([x, y, z, r], i) => {
        const delay = t - cadence.moon(i);
        const glow = smooth(-0.136, 0.128, delay) * (1 - smooth(0.128, 1.26, delay));
        put('world' + i, moon, x, y, z, r, 0.11 * sin(i), -0.18 + i * 0.07, 0.193 - 0.09 * i).signal(
          glow + 0.065,
        );
      });
      rocks(true, q);
      travel(
        [-1.21, 0.206, 3.361, -0.687, 0.1, -8.67, -0.126, 32],
        [1.013, 0.123, 4.492, 0.341, 0.176, -11.82, 0.054, 31],
      );
      break;
    }
    case 'm16a':
      orbit([0.271, 0.513, 0.854]);
      desk();
      put('whistle', whistle, 0.461, 0.081, 0.03, 0.58, 1.245, -PI / 2);
      letter('charter', -0.069, 0, 1, 0.056);
      travel(
        [-0.513, 0.988, 0.853, 0.033, 0.046, 0.021, 0.124, 37],
        [0.123, 0.747, 0.351, -0.082, 0.044, 0.107, -0.081, 33],
      );
      break;
    case 'm16b':
      orbit([0.42, 0.57, 0.76], [-0.35, -0.149, -1], [-0.066, -0.861, -0.611], { eclipse: 0.14 });
      crew('sen', 0.266, -1.662, -0.374, -0.42, 0.068 - 0.42 * q, 0.321, 0.844, 0.08);
      put('whistle', whistle, -0.157, -0.298, 0.201, 0.298, 0.446, -0.28, 0.09 + 0.16 * q);
      put('bubbles', drops, -0.192, -0.072, -0.266, 0.712).drift(t, 0.23);
      travel(
        [-0.219, -0.224, 0.749, -0.107, -0.283, 0.174, 0.098, 34],
        [-0.692, -0.04, 0.971, 0.012, -0.141, 0.017, -0.042, 34],
      );
      break;
    case 'm16c': {
      orbit([0.34, 0.487, 0.821], [-0.287, 0.18, -1], [-0.122, -0.81, -0.55]);
      engine(0.051, 0.106, -6.64, 4.391, -0.09, 0.154);
      const run = q * q;
      capital(
        'm16-meridian',
        -0.288 - 0.49 * q,
        -0.473 + 0.633 * q,
        -4.41 + 7.684 * run,
        2.117,
        -0.241,
        -0.071,
        -0.27 * q,
        true,
      );
      travel(
        [-1.316, 0.262, 5.357, 0, 0.163, -5.691, 0.029, 36],
        [0.398, 0.65, 5.661, -0.664, 0.028, 3.089, -0.237, 45],
      );
      break;
    }
    case 'm17a': {
      orbit(dawn, [0.419, 0.031, -1], [0.187, -0.886, -0.414]);
      light(0xffab67, 2.7, 1.8, -0.77, 0.464, -0.12);
      nacre(-4.19, 1.21, -13.21, 5.09, 0.747, -0.282, -0.264);
      const formation = [
        [0, 0, -0.39],
        [-1.813, 0.613, -1.839],
        [1.852, 0.917, -1.37],
        [-1.433, -0.93, -1.57],
        [1.233, -0.845, -1.66],
      ];
      const lead = capital(
        'm17-lead',
        -1.121 + 2.281 * q,
        0.093 * sin(0.63 * t),
        -0.05 + 0.34 * q,
        2.23,
        0.952,
        0.057,
        0.29 - 0.44 * q,
        true,
      );
      formation.slice(1).forEach(([x, y, z], i) => {
        const bank = 0.29 - 0.44 * q + 0.062 * sin(0.71 * t + 2.1 * i);
        const rise = 0.093 * sin(0.63 * t + 1.7 * i);
        put(
          'm17-wing-' + i,
          () => lead.clone(),
          -1.121 + 2.281 * q + x,
          y + rise,
          z + 0.34 * q,
          0.941,
          0.952,
          0.057,
          bank,
        );
      });
      travel(
        [0.74, 1.07, 4.139, -1.017, -0.017, -1.177, 0.063, 38],
        [0.17, -0.519, 3.793, 1.167, -0.049, -0.91, -0.125, 36],
      );
      break;
    }
    case 'm17b':
      orbit(dawn);
      desk();
      screen('watch', -0.187, 0.36, -0.328, 1.13, -0.212, -0.089);
      crew('sen', -0.619, -0.89, 0.826, 2.623, 0.018, 0.262, 0.469);
      travel(
        [-0.049, 0.441, 1.09, -0.213, 0.356, -0.084, 0.07, 31],
        [0.75, 0.703, 1.527, -0.361, 0.417, 0.163, -0.102, 34],
      );
      break;
    case 'm17c':
      orbit(dawn);
      nacre(-3.62, 0.91, -8.1, 5.35, 0.391, 0.17);
      crew('voss', 0.31, -1.644, 0.11, -0.667, -0.474 + 0.57 * q, 0.1 + 0.111 * q, 0.59 + 0.37 * q, 0.037);
      travel(
        [-0.084, 0.137, 1.318, 0.216, -0.103, 0.276, -0.091, 34],
        [-0.431, 0.05, 0.779, 0.154, 0.017, 0.247, 0.043, 32],
      );
      break;
    case 'm18a':
      orbit(mint, [0.256, 0.071, -1], [-0.15, -0.731, -0.621], { ice: 1 });
      desk();
      light(0xffcdaa, 3.87, 3.19, 0.84, 0.53, -0.17);
      stage.fill.intensity = 0.14;
      stage.rim.color.setHex(0x49a3de);
      put('courier', courier, 0.063, 0.057, 0.106, 0.676, 0.8 - 0.682 * q).scan(t);
      letter('uplink', 0.094, 0.121, 0.4, 0.041, 0.012);
      travel(
        [1.289, 0.492, 1.381, 0.066, 0.171, 0.053, -0.061, 34],
        [0.039, 0.188, 0.991, 0.053, 0.127, 0.163, 0.008, 32],
      );
      particles();
      break;
    case 'm18b':
      orbit(mint);
      desk();
      light(0xffcdaa, 3.87, 3.19, 0.84, 0.53, -0.17);
      stage.fill.intensity = 0.14;
      stage.rim.color.setHex(0x49a3de);
      put('courier', courier, 0.063, 0.057, 0.106, 0.676, 0.118).scan(t);
      letter('uplink', 0.094, 0.121, 0.4, 0.041, 0.012);
      travel(
        [-0.17, 0.304, 0.681, 0.034, 0.156, 0.137, 0.064, 37],
        [-0.512, 0.271, 0.292, 0.071, 0.155, 0.14, -0.138, 32],
      );
      break;
    case 'm18c':
      orbit(mint);
      desk();
      light(0xffcdaa, 3.87, 3.19, 0.84, 0.53, -0.17);
      stage.fill.intensity = 0.14;
      stage.rim.color.setHex(0x49a3de);
      put('courier', courier, 0.063, 0.057, 0.106, 0.676, 0.118).scan(t);
      letter('market', 0.094, 0.121 + 0.427 * smooth(0.041, 0.617, q), 0.4, 0.041, 0.012);
      travel(
        [0.087, 0.837, 0.611, 0.074, 0.09, 0.345, 0.053, 38],
        [0.121, 0.596, 0.762, 0.092, 0.042, 0.537, -0.038, 37],
        smooth(0, 0.56, q),
      );
      break;
    case 'e18a':
      orbit(mint);
      engine(-1.014, 0.471, -8.311, 4.916, 0.55, 0.201);
      put('ghost', flagship, 0.698, 0.417, -1.527, 1.283, 1.471, 0.053, 0.316);
      put('copies', spectralFleet, 0.092, -0.215, 0.514, 1.121, 1.471, 0.053, 0.316).print(t, q);
      travel(
        [1.014, 1.682, 4.461, 0.046, -0.125, -0.245, 0.103, 37],
        [-2.111, 0.523, 4.586, -0.002, -0.104, -0.716, -0.17, 36],
      );
      break;
    case 'e18b':
      orbit(mint, [0.13, 0.05, -1], [0.098, -0.709, -0.679]);
      desk();
      screen('forecast', -0.048, 0.373, -0.281, 1.133, -0.101, -0.048);
      travel(
        [-0.718, 0.734, 1.654, -0.087, 0.382, -0.018, 0.078, 37],
        [0.136, 0.363, 0.868, -0.171, 0.378, -0.03, -0.029, 33],
      );
      break;
    case 'e18c': {
      const drought = smooth(0.037, 0.693, q);
      expose(
        t,
        [0.028, -0.064, -1],
        0.961,
        [0.641, 0.409, 0.136],
        [lerp(0.038, 0.732, drought), lerp(0.445, 0.342, drought), lerp(0.792, 0.16, drought)],
        [0.012, 0.345, 0.714],
        { drought },
      );
      travel(
        [0.023, 0.098, 3.84, -0.219, 0, 0, -0.08, 44],
        [-0.162, 0.206, 4.773, 0.093, 0.018, -0.001, 0.09, 33],
      );
      break;
    }
    case 'e18d':
      orbit(mint, [0.184, 0.106, -1], [0.146, -0.714, -0.664], { ice: 1 });
      engine(0.072, 0.316, -8.793, 4.497, -0.13, 0.104);
      ship(0, t, -1.184 + 0.69 * q, 0.031, -7.5 * q, 2.21, 2.932, -0.079, -0.131);
      ship(1, t, 1.236 - 0.65 * q, -0.263, 0.468 - 7.5 * q, 2.21, 3.339, -0.078, 0.147);
      travel(
        [-1.317, 0.669, 4.384, -0.113, 0.049, -2.798, 0.114, 37],
        [0.239, 0.581, 0.352, 0.117, 0.109, -8.687, -0.172, 42],
      );
      break;
  }
}
