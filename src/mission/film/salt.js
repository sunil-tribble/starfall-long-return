import { debrisField, dreadnought } from './fleet-foundry.js';
import { cadence } from './beats.js';
import { smooth, parts, ink, iron, steel, brass, gold } from './workshop.js';
import { diveGlove, flood } from './depths.js';
import { officer } from './officer.js';
import { boots, minnow, drops, loaf, weddingBand, whistle } from './keepsakes.js';
import { crate, coffee, rainGlass } from './quay.js';
import { scanner, porthole, pen, wireRun, pickup, badge } from './instruments.js';
import { flagship, moon, skiff } from './orrery.js';

const { PI, sin, cos } = Math;

// The buoy is the first thing in the debris field that answers. Match the
// three pulses and horizontal scan line to the medical display on the cut.
function survivorBeacon(stage) {
  const T=globalThis.THREE;
  const root = new T.Group(), b = parts(stage);
  const axis = [PI/2,0,0];
  for(const [z,r,d,c] of [[-.171,.059,.22,iron],[-.106,.113,.019,brass],[-.022,.106,.144,steel],[.059,.125,.021,ink],[.071,.12,.007,brass],[.086,.088,.021,ink],[.102,.059,.01,-0x2cc9ba]]){
    b.tube(c,0,0,z,r,d,r,axis,48);
  }
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    b.block(i%3?steel:brass,.107*cos(a),.107*sin(a),-.032,.019,.022,.104,.003,[0,0,a]);
    if(i%4)continue;
    b.rod(steel,[.09*cos(a),.09*sin(a),-.068],[.36*cos(a),.36*sin(a),-.201],.008,.004);
    b.block(ink,.247*cos(a),.247*sin(a),-.143,.141,.076,.013,.005,[0,.45,a,'ZYX']);
    for(let k=0;k<6;k++){
      const r=.19+.022*k;
      b.block(0x3f5b78,r*cos(a),r*sin(a),-.13-(r-.18)*.46,.016,.066,.006,0,[0,.45,a,'ZYX']);
    }
  }
  b.build(root);
  const beam=stage.lamp(root,0,0,.131,false,.62), bloom=stage.lamp(root,0,0,.14,false,1.1);
  for(const glow of [beam,bloom])glow.material.color.setHex(0x47ffdd);
  root.acquire=q=>{
    const gain=smooth(.24,.9,q);
    const pulse=Math.exp(-540*(q-.45)**2)+Math.exp(-540*(q-.66)**2)+Math.exp(-300*(q-.926)**2);
    beam.material.opacity=.2+.68*gain+pulse*.68;
    bloom.material.opacity=gain*.06+pulse*.81;
    bloom.scale.set(1.25+2*pulse,.058+.08*pulse,1);
  };
  return root;
}

function queue(stage) {
  const root = new globalThis.THREE.Group();
  for (let i = 0; i < 8; i++) {
    const worker = officer(stage, 'dock');
    worker.act(i * 0.74, 0.12 * cos(i), 0.18 * sin(i), 0.46 * sin(i) ** 2, 0.021);
    const k = 0.84 + i * 1.12;
    worker.position.set(0.172 * cos(i), 0, -k);
    worker.rotation.y = sin(i * 2.13) * 0.62;
    root.add(worker);
  }
  return root;
}

// The two reverse angles see beyond the end of the window. The archive
// cabinets return along both walls, at the same height as the evidence desk.
function archive(stage) {
  const root = new globalThis.THREE.Group(),
    b = parts(stage);
  for (const side of [-1, 1]) {
    b.block(ink, side * 2.72, 0.46, 0, 0.2, 4.6, 5.5);
    for (let i = 0; i < 8; i++) {
      const z = i * 0.56 - 2.14;
      b.block(steel, side * 2.6, 0.44, z, 0.048, 3.87, 0.044);
      for (let j = 0; j < 9; j++) {
        const y = 0.217 * j - 0.32;
        b.block(iron, side * 2.59, y, z + 0.28, 0.082, 0.21, 0.51);
        b.block(brass, side * 2.54, y, z + 0.28, 0.031, 0.029, 0.154);
        if ((i + 2 * j) % 5 === 0) b.block(gold, side * 2.54, y, z + 0.48, 0.012, 0.012, 0.018);
      }
    }
  }
  b.build(root);
  return root;
}

// Both sides of the glass share the same reach and contact. Turning the
// stage 180 degrees swaps the camera side without resetting either wrist.
export function touchGlass(put, q, facingAna = false) {
  const reach = smooth(0.39, 0.76, q);
  const press = smooth(0.68, cadence.press, q);
  const sign = facingAna ? -1 : 1, yaw = facingAna ? PI : 0;
  // Slide along the glass on the crack. Hold through Ana's last word,
  // then let Ivo draw back first while her fingertips trail his.
  const slip = smooth(0.893, 0.939, q);
  const release = smooth(0.91, 0.952, q);
  const follow = smooth(0.922, 0.964, q);
  put('hand', diveGlove, sign * (-0.098 - 0.058 * slip), -0.137 - 0.055 * slip,
    sign * (0.07 + 0.085 * follow), 1.22, yaw + 0.04 + 0.26 * follow, -0.146, -0.063 - 0.08 * follow)
    .grip(0.05 + 0.61 * follow, -0.125);
  put(
    'reply',
    diveGlove,
    sign * (0.025 - 0.117 * reach + 0.049 * slip + 0.017 * release),
    -0.365 + 0.228 * reach - 0.255 * release,
    sign * (-0.163 + 0.092 * press - 0.131 * release),
    1.26,
    yaw + PI - 0.04 - 0.44 * release,
    -0.146 - 0.14 * release,
    0.22 - 0.26 * reach + 0.34 * release,
  ).grip(0.53 - 0.49 * reach + 0.87 * release, -0.128 * press);
  return { reach, press };
}

export function salt(stage, set, shot) {
  const { t, q, put, travel, air, boat, particles, light } = stage;
  const { harbor, pier, desk, letter, crew, reconstruction, screen, orbit, engine, nacre } = set;
  function hearing() {
    air('storm', false);
    desk();
    put('archive', archive);
    put('hearing-window', rainGlass, 0, 0.65, -2.57).play(t);
    light(0xffaf6a, 1.48, 0.37, -0.87, 0.44, -0.74);
    stage.rim.color.setHex(0x5d9bff);
    stage.fill.color.setHex(0xaccbec);
    stage.fill.intensity = 0.063;
  }
  switch (shot) {
    case 'm7a':
    case 'm7b': {
      const reverse = shot === 'm7b';
      orbit([0.234, 0.52, 0.84], [0.37, 0.25, -1], [-0.22, -0.76, -0.41]);
      light(0xffcca2, 2.88, 1.42, 0.81, 0.58, 0.22);
      put('shards', debrisField, 0, 0, 0, 0.57).tumble(t);
      put(
        'ruin',
        (s) => dreadnought(s, { cold: true, wreck: true, fleet: false }),
        0.12,
        0.36,
        -2.8,
        1.31,
        1.05,
        0.34,
        -0.23,
      );
      put(
        'interceptor',
        skiff,
        0.25 - 0.53 * q,
        0.064 * sin(t * 1.74),
        0.31 * q,
        1.6,
        -0.36 + q * 0.67,
        0.12,
        -0.24 + 0.39 * q,
      );
      if (reverse)
        travel([0.3, 0.76, -1.47, 0, 0.3, -0.17, 0.036, 39], [-1.18, 0.49, -0.98, 0, 0.02, 0, -0.15, 42]);
      else
        travel(
          [0.87, 0.61, 1.48, 0, 0.12, -0.08, -0.08, 39],
          [-0.84, 0.22, 2.43, -0.12, 0.06, -0.48, 0.1, 37],
        );
      break;
    }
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
      // Put the wreck against the moon before cutting to the one live pulse.
      if (q < 0.65) {
        const drift = q / 0.65;
        orbit([0.128, 0.38, 0.68], [0.36, 0.29, -1], [-0.37, -0.51, -0.87]);
        light(0xffc693, 3.25, 1.73, 0.71, 0.43, -0.6);
        stage.rim.color.setHex(0x64acdf);
        put('moon', moon, 6.83, 3.1, -34, 11.72).signal(0.17);
        put('shards', debrisField, 0, -0.1, 0, 0.94).tumble(t);
        put('ninth', skiff, -1.66+1.51*drift, .5-.56*drift, -2.7-4.83*drift, 3.86,
          .97-.73*drift,.09+.63*drift,-.51+.71*drift);
        put('locator',survivorBeacon,1.69-1.51*drift,-.17+.22*drift,-3.18+3.06*drift,
          1.26,-.52+.18*drift,.19,-.79+1.12*drift).acquire(drift);
        travel([-1.49, 0.33, 1.87, 0.05, 0.17, -2.12, -0.052, 38],
          [-0.73, 0.21, 1.27, 0.187, 0.14, -2.47, -0.024, 38], drift);
        break;
      }
      desk('dusk');
      put('bioscan', scanner).scan(t);
      const advance = smooth(0.65, 0.97, q);
      letter('ledger', 0, 0.147 + 0.57 * advance, 0.92, 0, 0.015);
      put('brass', whistle, -0.72, 0.042, 0.32, 0.39, -0.51, -PI / 2);
      travel(
        [0.623, 0.487, 1.47, 0.077, 0.276, -0.011, 0.074, 32],
        [-0.336, 0.76, 1.237, 0.004, 0.055, 0.39, -0.07, 38],
      );
      break;
    }
    case 'm9b': {
      desk('dusk');
      // Give the interruption a face. The insert lands in the silence
      // between Sen's false start and the name he finally manages to read.
      const lookDown = smooth(0.12, 0.38, q);
      if (q < 0.436) {
        put('hearing-window', rainGlass, 0, 0.65, -2.57).play(t);
        light(0xffab63, 1.53, 0.64, 0.74, 0.57, -0.47);
        stage.fill.intensity = 0.11;
        crew(
          'sen',
          0.376,
          -0.9,
          -1.731,
          -0.32,
          0.47 - 0.47 * lookDown,
          0.04 + 0.48 * lookDown,
          0.24 + 0.44 * lookDown,
          0.078 + 0.071 * lookDown,
        );
        travel(
          [-0.369, 0.737, -0.524, 0.263, 0.709, -1.606, -0.018, 25],
          [0.103, 0.561, -0.707, 0.309, 0.672, -1.507, 0.015, 27],
          q / 0.436,
        );
        break;
      }
      put('bioscan', scanner).scan(t);
      letter('ledger', 0, 0.72, 0.92, -0.056, 0.015);
      put('brass', whistle, -0.378, 0.058, 0.72, 0.412, 0.14, -PI / 2);
      travel(
        [-0.212, 0.897, 1.12, 0, 0.028, 0.701, -0.11, 36],
        [0.013, 0.638, 0.801, 0.027, 0.033, 0.689, 0.034, 31],
        smooth(0.436, 0.97, q),
      );
      break;
    }
    case 'm9c': {
      air('lamps', false);
      const knock = (at) => Math.exp(-970 * (q - at) ** 2);
      // Each tap wakes the one thing that distinguishes Ana from a dock
      // worker: her recovered vault key and its three-lens witness head.
      const impulse = Math.max(...cadence.taps.map(knock));
      light(0x76dfff, 1.14 + 2.73 * impulse, 2.4, 0.67, 0.81, -0.13);
      stage.fill.intensity = 0.17 + 0.13 * impulse;
      stage.rim.color.setHex(0x4ec3f2);
      put('seal', porthole);
      // Hold her in the clear space to the left of the hand. No reflected
      // command face crosses the reveal: the cell opens on Ana herself.
      const ana = crew('ana', -0.139, -1.657, -0.42 + 0.031 * q, 0.18, 0.08 - 0.17 * q, 0.09 - 0.11 * q, 0.112, 0.024);
      ana.pulse(0.08 + 0.92 * impulse);
      // Stay in contact after the third knock for the reverse.
      const tap = q >= cadence.taps.at(-1) ? 1 : impulse;
      const lift = smooth(0.15, 0.51, q);
      const fingers = put(
        'hand',
        diveGlove,
        0.084,
        -0.316 + 0.199 * lift,
        -0.113 + 0.044 * tap,
        1.22,
        PI - 0.015,
        -0.146,
        -0.09,
      );
      fingers.grip(0.04, -0.135 * tap);
      // Shift focus from the survivor to her fingertips on the first knock.
      const pane = smooth(0.33, 0.62, q);
      stage.focus?.(0.892 - 0.389 * q + 0.32 - 0.282 * pane, 2.6);
      put('flood', flood).flow(t, 0, impulse);
      travel(
        [-0.192, 0.04, 0.892, 0.011, 0, 0, 0.047, 41],
        [0.051, -0.034, 0.503, 0.029, -0.002, -0.031, -0.033, 36],
      );
      break;
    }
    case 'm9d': {
      // On the reverse, her three fingertips are still against the pane.
      // Sen answers by laying his glove against hers as he says her name.
      air('lamps', false);
      put('seal', porthole);
      // He catches sight of the hand, recoils, then recognizes the signal.
      const catchBreath = smooth(0.04, 0.14, q) - smooth(0.23, 0.41, q);
      const lean = smooth(0.29, 0.74, q);
      const { reach, press } = touchGlass(put, q);
      crew(
        'sen',
        0.116 - 0.084 * lean,
        -1.642 + 0.029 * catchBreath,
        -0.55 + 0.14 * lean - 0.09 * catchBreath,
        0.21 - 0.18 * lean,
        -0.73 + 0.59 * lean,
        0.29 - 0.26 * lean - 0.3 * catchBreath + 0.11 * press,
        0.14 + 0.56 * reach,
        0.035 + 0.09 * lean - 0.12 * catchBreath,
        1,
        -0.044 + 0.09 * catchBreath,
      );
      // The hull groans under pressure. Power dips, then the alarm light comes on.
      const hit = q - cadence.strain;
      const tremor = hit < 0 ? 0 : 0.011 * Math.exp(-38 * hit) * sin(219 * hit);
      const alarm = smooth(0.012, 0.045, hit);
      const power = 1 - smooth(-0.001, 0.011, hit);
      light(
        hit < 0.012 ? 0x89e7ff : 0xff411c,
        1.53 * power + 3.3 * alarm,
        0.52 + 1.5 * power,
        -0.87,
        0.46,
        0.045,
      );
      put('flood', flood).flow(t, 1, 0, alarm, hit);
      stage.fill.intensity = 0.078;
      stage.rim.color.setHex(0x6ecaf3);
      travel(
        [0.199, -0.018, 0.415, 0.011, -0.01, -0.35, -0.033, 33],
        [-0.084 + tremor, 0.038, 0.457, 0.006, 0.012, -0.14, 0.011 + tremor, 35],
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
      reconstruction(false, -0.414, 0.181, -0.691, 0.571, 0.088, -0.24);
      put('mic', pickup, 0.263, 0.007, -0.942, 1.13).track(t);
      letter('filter', -0.096, -0.079, 0.57, 0.144);
      travel(
        [0.061, 0.376, 0.242, -0.407, 0.18, -0.68, 0.027, 31],
        [-0.533, 0.265, -0.028, -0.425, 0.194, -0.622, -0.014, 31],
      );
      break;
    case 'm12a':
      hearing();
      light(0x4eb9e8, 1.18, 1.54, -0.31, 0.52, -0.37);
      stage.rim.color.setHex(0xc78344);
      stage.fill.intensity = 0.094;
      // Place both witnesses before cutting in. The machine, between them,
      // is the one thing neither can talk over.
      crew('vale', 0.098, -0.9, -1.689, 0.29, -0.579 + 1.318 * q, 0.388 - 0.268 * q, 0.64 - 0.42 * q, 0.067);
      crew('sen', 1.183, -0.9, -1.851, -0.76, 0.06 - 0.18 * q, 0.25 - 0.087 * q, 0.19);
      reconstruction(false, -0.414, 0.181, -0.691, 0.571, 0.088, -0.24);
      put('mic', pickup, 0.263, 0.007, -0.942, 1.13).track(t);
      letter('filter', -0.096, -0.079, 0.57, 0.144);
      travel(
        [-0.66, 0.574, 1.06, 0.407, 0.466, -1.204, -0.027, 32],
        [-0.084, 0.652, 0.846, 0.489, 0.542, -1.303, 0.003, 31],
      );
      break;
    case 'm12b':
    case 'm12c': {
      // The archive has no return channel. Cross the table to Sen for the
      // missing question and hold the reverse on Vale through her answer.
      const question = shot === 'm12b';
      const turn = smooth(0.24, 0.73, q);
      const recoil = question ? 0 : smooth(0.07, 0.24, q) - smooth(0.45, 0.81, q);
      hearing();
      // Cold archive light hits Vale from the record while a warm edge holds
      // Sen's reaction apart. The reverse reads as an argument, not a room.
      light(question ? 0x5ec9f3 : 0xff9a4b, question ? 1.46 : 1.71, 1.35, question ? 0.57 : -0.66, 0.56, -0.42);
      stage.rim.color.setHex(question ? 0x6ed7ff : 0xe97a42);
      stage.fill.intensity = question ? 0.084 : 0.11;
      letter('filter', -0.096, -0.079, 0.57, 0.144);
      put('stylus', pen, 0.507, 0.051, -0.168, 0.91, 0, PI / 2, -0.15);
      reconstruction(false, -0.414, 0.181, -0.691, 0.571, 0.088, -0.24);
      put('mic', pickup, 0.263, 0.007, -0.942, 1.13).track(t);
      crew(
        'vale',
        0.098,
        -0.9,
        -1.689,
        0.29,
        question ? 0.739 : 0.739 - 1.18 * turn,
        question ? 0.12 : 0.12 + 0.33 * turn - 0.18 * recoil,
        0.22 + 0.41 * recoil,
        0.067 - 0.14 * recoil,
      );
      crew('sen', 1.183, -0.9, -1.851, -0.76, question ? -0.12 - 0.52 * turn : -0.64, 0.163, 0.19);
      if (question) {
        travel(
          [-0.082, 0.731, -0.992, 0.997, 0.672, -1.946, -0.014, 24],
          [0.362, 0.709, -1.082, 1.077, 0.714, -1.88, 0.004, 26],
        );
      } else {
        travel(
          [1.867, 0.748, -1.029, 0.232, 0.735, -1.685, 0.012, 24],
          [0.576, 0.716, -0.937, 0.134, 0.765, -1.63, -0.009, 30],
        );
      }
      break;
    }
    case 'm12d':
      hearing();
      light(0xffa143, 1.91, 1.23, -0.72, 0.41, -0.36);
      stage.rim.color.setHex(0xf5b44b);
      stage.fill.intensity = 0.102;
      reconstruction(false, -0.414, 0.181, -0.691, 0.571, 0.088, -0.24);
      put('mic', pickup, 0.263, 0.007, -0.942, 1.13).track(t);
      const vale = crew('vale', 0.098, -0.9, -1.689, 0.042, 0.47, 0.21, 0.23);
      const voss = crew('voss', -0.916, -0.9, -1.711, 0.638, 0.59 - 0.66 * q, 0.22, 0.42 * q);
      vale.pulse(0.16);
      voss.pulse(0.23 + 0.19 * smooth(0.42, 0.78, q));
      travel(
        [-0.37, 0.247, 0.028, -0.42, 0.179, -0.611, 0.011, 36],
        [-0.256, 0.691, 0.917, -0.42, 0.565, -1.103, -0.038, 36],
      );
      break;
    case 'e12a': {
      desk('dusk');
      letter('filter', -0.061, -0.159, 0.689, 0.117);
      const fall = smooth(0, cadence.badge, q);
      const bounce =
        0.102 * Math.abs(sin(18 * (q - cadence.badge))) * Math.exp(-8 * Math.max(0, q - 0.29)) * fall;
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
      orbit([0.119, 0.365, 0.563], [-0.43, 0.17, -1]);
      light(0xffca91, 3.74, 2.16, -0.59, 0.47, -0.48);
      nacre(-5.48, 0.25, -17.2, 4.87, 0.83, 0.41, 0.21);
      put('moon', moon, 9.4, 1.3, -32, 9.93).signal(0.18);
      put('ghost', flagship, 1.08 - 0.31 * q, 0.44, -0.47, 1, -0.74 - 0.22 * q, 0.17, -0.24);
      boat(1, t, -3.13 + 1.91 * q, -0.577, 2.18 - 1.83 * q, 2.18, 2.04, -0.062, -0.126);
      travel(
        [0.41, 0.344, 7.82, 0, 0, -1, 0.078, 38],
        [-0.877, 0.461, 5.61, 0.09, 0.098, -0.467, -0.048, 33],
      );
      break;
    case 'e12c':
      orbit([0.119, 0.365, 0.563], [-0.43, 0.17, -1]);
      light(0xffd1ac, 2.9, 2.41, -0.59, 0.47, -0.48);
      put('moon', moon, 9.4, 1.3, -32, 9.93).signal(0.18);
      put('ghost', flagship, 0, 0, 0, 1, -0.961 - q * 0.31, 0.171, -0.237);
      travel(
        [-1.047, 1.417, 3.651, -0.061, 0.023, 0.03, 0.103, 32],
        [0.408, 0.283, 2.517, 0.083, -0.038, 0.082, -0.064, 35],
      );
      break;
    case 'e12d': {
      orbit([0.119, 0.365, 0.563], [-0.43, 0.17, -1]);
      light(0xffd8a1, 2.18, 1.51, 0.73 - 1.14 * q, 0.69, 0.32);
      const wreck = put('ghost', flagship, 0, 0, 0, 1, -1.27 - 0.18 * q, 0.171, -0.237);
      // Focus on the hull's own identifier. The three carriers mount
      // this plate on different decks and at different rakes.
      const plate = wreck.getObjectByName('Starboard');
      const frame = (x, y, z) => plate.localToWorld(new globalThis.THREE.Vector3(x, y, z)).toArray();
      travel(
        [...frame(-0.283, 0.113, 0.628), ...frame(-0.053, 0.011, 0), -0.059, 31],
        [...frame(0.075, -0.039, 0.437), ...frame(0.009, -0.002, 0), 0.089, 30],
      );
      break;
    }
  }
}
