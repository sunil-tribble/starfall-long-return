import { bayContact, bayInterceptions, bayLaunches, carrierHits, cadence, salvos, screenTime } from './beats.js';
import { dialogueURL, speechIntervals } from './dialogue.js';
import { clips, harbor } from './harbor.js';

export const effectsURL = new URL(harbor, import.meta.url);
const tau = Math.PI * 2;
const engine = ['turbine', 'muscle', 'harmonic'];
const weapon = ['shell', 'burst', 'lance', 'blast'];
const armor = ['scrape', 'peel', 'crack', 'implode'];
const power = ['drill', 'sap', 'fold'];
const projectionShots = new Set('evidence m12a m12b m12c m12d m14b m14c'.split(' '));
const glassSurfaceShots = new Set('m11a m13b m13c m16a m18a m18b m18c m23b m24a'.split(' '));

// Boards keep the camera identifier and acoustic space separate. That lets a
// replacement cut inherit a proven sound family without teaching this mixer
// every production-only shot name.
const stageOf = ({ shot, fx }) => fx ?? shot;
// The camera feed sees the launch cradle from inside. Keep the airlock
// rumble but leave the repeating relay chatter on the bridge.
const inCradle = (shot) => shot === 'b-truth' || shot === 'b-eye';

// Ambiences crossfade instead of looping a seam. A camera crossing a hull
// pans the take, while impacts remain fixed to the point of contact.
const interiors = new Set(
  'evidence m9a m9b m10b m10c m11a m11b m11d m12a m12b m12c m12d e12a m13b m13c m15b m16a m17b m18a m18b m18c e18b m20b m21a m22c m22d m24a m24b'.split(
    ' ',
  ),
);
const piers = new Set(
  'm8a m8b m10a m19a m19b m19c m20a m21c m21d m22a m23a m23b m23c m24c e24a e24b e24c e24d'.split(' '),
);
const orbits = new Set(
  'orbit ice-orbit storm-orbit rust-orbit ash-orbit dawn-orbit fleet after passage homebound coda e12b e12c e12d m7a m7b m13a m13d m14a m14b m14c m15a m15c m16b m16c m17a m17c e18a e18c e18d'.split(
    ' ',
  ),
);

export function shotSounds(cue, pair, choice) {
  const originalShot = cue.shot;
  const shot = stageOf(cue);
  const { length } = cue;
  const cues = [];
  const q = (point) => screenTime(point, length);
  function add(name, at, db, pan = 0, rate = 1, duration = Infinity, rise = 0.001, trim = 0) {
    // Trim is in source seconds. A pitched close-up must stay inside its take.
    const [start, span] = clips[name];
    const offset = start + trim;
    const seconds = Math.min(duration, (span - trim) / rate, length - at + 0.15);
    if (at < 0 || at >= length || seconds < 0.015) return;
    cues.push({ name, at, db, pan, rate, offset, seconds, rise });
  }
  function bed(name, db, rate = 0.82, pan = 0) {
    const span = clips[name][1] / rate;
    for (let i = 0; i * (span - 0.42) < length; i++) {
      const start = i * (span - 0.42);
      add(name, start, db, pan, rate * (i % 2 ? 0.94 : 1), span, i ? 0.4 : 0.19);
    }
  }
  function cycle(period, fn, offset = 0) {
    for (let i = 0; offset + i * period < length; i++) fn(offset + i * period, i);
  }
  function sweep(at, dir = 1, db = -14) {
    add('skiff', at, db, [-0.76 * dir, 0.74 * dir], 0.84, 2.55, 0.17);
  }
  const home = pair[0],
    other = pair[1];
  if (originalShot === 'b-black') return cues;
  // These proof cuts deliberately leave air around a single visual fact.
  // Their IDs are camera-specific, so do not let a broad legacy stage bed
  // turn an archive room or a wreck field into wallpaper.
  if (originalShot.startsWith('u7-')) {
    bed('ring', -27, 0.69);
    bed('gale', -34, 0.76, -0.08);
  } else if (originalShot === 'r18-sea') {
    bed('bath', -24, 0.77, -0.11);
    bed('gale', -29, 0.72, 0.17);
  } else if (originalShot === 'r18-mina' || originalShot === 'r18-order') {
    bed('interior', -27, 0.86, -0.12);
  } else if (originalShot === 'r18-answer') {
    bed('ring', -25, 0.73, 0.08);
  } else if (originalShot.startsWith('b-')) {
    if (shot === 'evidence' || shot === 'order') bed('interior', -23, 0.9);
    else if (shot === 'orbit' || shot === 'home') bed('ring', -24, 0.72);
    else bed('gale', -26, 0.76);
  } else if (shot === 'm9c' || shot === 'm9d') bed('bath', shot === 'm9c' ? -12 : -15, 0.84);
  else if (interiors.has(shot)) bed('interior', -19, 0.91);
  else if (piers.has(shot)) bed('tide', -15, 0.88);
  else if (orbits.has(shot)) bed('ring', -18, 0.69);
  else {
    // The last cut looks down at the actual playable map. The industrial
    // loop belongs to the machinery in the shot, independent of team color.
    const enemy = ['jammer', 'jammer-east', 'shield', 'citadel'].includes(shot);
    const side = enemy ? other : home;
    bed('gale', -20, 0.79);
    add(engine[side], 0.03, -14, [-0.32, 0.29], 0.78, length, 0.35);
    add(power[side], length * 0.49, -16, 0.23, 0.77);
  }
  if (!inCradle(originalShot) && originalShot !== 'b-verify' && (shot === 'evidence' || shot.startsWith('m12')))
    bed('shower', -24, 0.83, -0.12);
  switch (shot) {
    case 'orbit':
    case 'ice-orbit':
    case 'ash-orbit': {
      const who = shot === 'ash-orbit' ? other : home;
      bed(engine[who], -13, 0.78);
      if (shot === 'ice-orbit') add('ice', 2.1, -15, [-0.47, 0.39], 0.67);
      else add(power[who], q(0.47), -13, 0.37, 0.76);
      break;
    }
    case 'ferries':
    case 'convoy':
    case 'crossing':
    case 'exit':
      // Bay Six has its own bridge interiors and a six-ship launch.
      if (originalShot === 'b-pods' || originalShot === 'b-serein' || originalShot === 'b-launch') break;
      sweep(0.29, shot === 'exit' ? -1 : 1, -17);
      add('rope', q(0.39), -19, -0.3);
      break;
    case 'order':
      bed('interior', -22, 0.88);
      if (originalShot !== 'b-decide') add('relay', 0.13, -20, -0.16, 0.78);
      break;
    case 'salvo':
      if (originalShot.startsWith('b-')) break;
      bed('gale', -25, 0.76);
      cycle(1.06, (at, i) => {
        const pan = i % 2 ? 0.42 : -0.36;
        add('charge', Math.max(0, at - 0.18), -19, pan, 0.84, 0.54, 0.04);
        add('shell', at, -11.5, pan, 0.88, 0.92, 0.016);
        add('rush', at + 0.04, -17, [pan, -pan], 0.93, 0.7, 0.03);
      }, 0.18);
      break;
    case 'blast':
      if (originalShot.startsWith('b-')) break;
      bed('gale', -26, 0.72);
      add('blast', q(0.16), -9.5, [-0.22, 0.2], 0.79, 1.44, 0.02);
      add('undertow', q(0.21), -15, [0.13, -0.1], 0.81, 1.82, 0.04);
      break;
    case 'home':
      bed('ring', -21, 0.72);
      bed('turbine', -23, 0.78);
      add('foldgate', q(0.62), -20, [0.18, -0.14], 0.73, 1.72, 0.16);
      break;
    case 'relay-north':
    case 'relay-east':
      cycle(
        2.14,
        (at, i) => add('echo', at, -19, shot === 'relay-east' ? 0.47 : -0.39, [1, 1.19, 0.88][i % 3]),
        0.2,
      );
      break;
    case 'rust-orbit':
    case 'storm-orbit':
      bed('turbine', -15, 0.82);
      if (shot === 'storm-orbit') bed('gale', -20, 0.76);
      else for (let i = 0; i < 3; i++) add('knuckle', 0.15 + 0.23 * i, -7, -0.37, 0.67 - 0.04 * i);
      add('hull', q(0.56), -16, 0.28, 0.94);
      break;
    case 'mine':
    case 'workers':
    case 'expansion':
      add('winch', 0.19, -21, -0.37, 0.82);
      add('steam', q(0.59), -19, 0.4, 0.8);
      break;
    case 'jammer':
    case 'jammer-east':
      cycle(1 / 0.76, (at) => {
        add('ripple', at, -14, 0, 1.41);
        add('contact', at, -18, 0.36, 0.8);
      });
      break;
    case 'dawn-orbit':
      bed('turbine', -14, 0.69);
      add('foldgate', 0.23, -12, [-0.24, 0.25], 0.68);
      add('ripple', q(0.67), -15, -0.15, 0.78);
      add('winch', length - 1.4, -16, 0.38, 0.72);
      break;
    case 'fleet': {
      const actors = [...pair, 3],
        pan = [-0.57, 0.46, 0.02];
      for (const side of [0, 1]) bed(engine[pair[side]], -14.5, 0.82, pan[side]);
      for (const { from, to, mount, start, hit, power } of salvos) {
        const a = actors[from],
          b = actors[to],
          heavy = power > 1;
        const db = -6.8 + 12 * Math.log10(power),
          rate = heavy ? 0.68 : 0.9 + 0.08 * mount;
        const x = pan[from],
          y = pan[to];
        if (heavy) {
          add(['steam', 'throat', 'charge'][a], start - 0.85, -9, x, 1.12, 0.86, 0.06);
          add('undertow', start, -5.5, x, 0.79);
        }
        if (a === 1) add('throat', start - 0.19, db - 5, x, 1.74, 0.24);
        if (a === 0) add('lock', start - 0.14, db - 4, x, 1.23, 0.18);
        if (a === 2) add('glassTone', start - 0.19, db - 10, x, 1.1 + 0.16 * mount, 0.46, 0.18);
        add(weapon[a], start, db, x, rate, heavy ? 1.63 : 0.84);
        add(['rush', 'sap', 'fold', 'pressure'][a], start, db - 3, [x, y], rate, hit - start + 0.17);
        if (a === 2) {
          add('ripple', start, db, [x, y], rate * 1.2, 1.24);
          add('prism', start, db + 0.9, [x, y], rate, 1.51);
          add('prism', start + 0.137, db - 8, [y, -x], rate * 0.91, 1.26);
        }
        add(armor[b], hit, db - 0.8, y, 0.82 + 0.06 * mount, 1.28);
        if (b !== 3) add(['hull', 'burst', 'harmonic'][b], hit, db - 1.6, y, 0.93, 1.28);
        add('undertow', hit, db - 3, y, rate + 0.23, 0.93);
      }
      break;
    }
    case 'shield':
    case 'citadel':
      cycle(tau / 3, (at) => add('ripple', at, -11, -0.14, 1.12));
      if (shot === 'shield') add('harmonic', 0.02, -9.5, 0.12, 0.8);
      break;
    case 'vanguard':
    case 'army':
    case 'scouts':
      add(power[home], 0.41, -16, -0.28, 0.84);
      if (shot === 'vanguard') {
        add(engine[home], q(0.6), -10, [-0.62, 0.32], 0.87);
        add(['lock', 'sap', 'ripple'][home], q(0.39), -11, [-0.32, 0.22], 0.9);
      }
      break;
    case 'after':
      add('charge', 0.09, -10, 0, 0.96);
      add('foldgate', 0.04 * length, -7, 0, 0.72);
      add('undertow', 0.41 * length, -9);
      sweep(length * 0.53);
      break;
    case 'passage':
      if (choice === 'merge') add('rope', 0.08, -13, 0.09, 0.7);
      add('ripple', (length * 8) / 17, -9, 0, 0.65);
      sweep(length * 0.36, -1, -12);
      break;
    case 'homebound':
    case 'coda':
      bed('turbine', -16, 0.71);
      sweep(q(0.17), -1, -16);
      add('jet', q(0.49), -16, [0.2, -0.54], 0.69);
      break;
    case 'm7a':
      sweep(q(0.24));
      add('sonar', 1.67, -16, 0.41);
      break;
    case 'm7b':
      add('jet', q(0.35), -15, [0.72,-0.53]);
      break;
    case 'm8a':
    case 'm8b':
      bed('shower', -17);
      bed('gale', -18);
      if (shot === 'm8a') add('bath', 0.17, -16, [-0.16, 0.28]);
      else add('foldgate', q(0.22), -11, 0, 0.81);
      break;
    case 'm9d':
      add('knuckle', q(cadence.press), -15, -0.16, 0.69);
      add('cloth', q(0.58), -16, -0.16, 0.85);
      add('hull', q(cadence.strain), -8, -0.24, 0.69);
      add('relay', q(cadence.strain + 0.015), -14, 0.27, 0.86);
      break;
    case 'm9c':
      add('bubble', q(0.21), -17, [0.46, 0.38], 0.84);
      add('cloth', 0.04, -15, 0.2);
      cadence.taps.forEach((at, i) => add('knuckle', q(at), -3.5, 0.13, 1 - 0.094 * i));
      break;
    case 'm11b':
      for (let i = 0; i < 3; i++)
        cycle(
          1 / cadence.cable,
          (at) => {
            add('spark', at, -18, 0.66, 1.1 + 0.14 * i, 0.17);
            add('ping', at, -19, 0.64, 0.73 + 0.125 * i);
          },
          (1 - i * cadence.stagger) / cadence.cable,
        );
      break;
    case 'm11d':
      cycle(1 / 1.6, (at, i) => add('relay', at, -16, 0.12, 1 + (i % 4) * 0.08, 0.14));
      break;
    case 'm14b':
    case 'm14c':
      if (shot.startsWith('m14')) add('hull', q(0.28), -15, -0.57, 0.79);
      break;
    case 'm13d':
      add('helmet', 0.02, -13, -0.13, 0.68);
      break;
    case 'm13b':
    case 'm13c':
    case 'm16a':
    case 'm18a':
    case 'm18b':
    case 'm18c':
    case 'm24a':
      if (shot === 'm18c') add('cloth', q(0.49), -17, 0.27);
      break;
    case 'e12a':
      for (let i = 0; i < 4; i++)
        add('knuckle', q(cadence.badge + (i * Math.PI) / 18), -7 - 5 * i, 0.2, 1.21 + 0.04 * i);
      add('coin', q(cadence.badge), -14, 0.23, 1.51, 0.47);
      break;
    case 'e12b':
    case 'm17a':
      sweep(q(0.13), 1, -12);
      add('ring', 0.19, -17, -0.13, 0.78);
      break;
    case 'e12c':
    case 'e12d':
    case 'm13a':
      add('hull', 0.22, -13, [-0.36, 0.31], 0.52);
      add(shot === 'm13a' ? 'helmet' : 'bath', q(0.22), -14, 0.07, 0.72);
      break;
    case 'm14a':
      add('peel', 0.21, -11, 0.18, 0.49);
      add('hull', 0.39, -11, [0.4, -0.39], 0.56);
      add('ice', q(0.62), -15, -0.61);
      break;
    case 'm15a':
      add('bath', q(0.32), -19, 0.38, 0.81);
      break;
    case 'm15b':
    case 'm17b':
    case 'm20b':
      add('contact', 0.08, -17, 0.23);
      add('relay', q(0.64), -16, 0.07);
      break;
    case 'm15c':
      for (let i = 0; i < 3; i++) add('glassTone', cadence.moon(i), -13, (i - 1) * 0.6, [1, 0.84, 0.668][i]);
      break;
    case 'm16b':
    case 'm17c':
      add('helmet', 0.02, -16, -0.13, 0.91);
      add('cloth', q(0.48), -14, 0.21);
      break;
    case 'm16c':
      add('charge', 0.06, -14);
      add('jet', q(0.57), -9, [-0.13, 0.27], 1);
      break;
    case 'e18a':
      add('foldgate', 0.01, -12, -0.36, 0.72);
      for (let i = 0; i < 4; i++) add('fold', q(0.11 + 0.21 * i), -14, 0.24 - i * 0.16, 0.84 + i * 0.19, 1.7);
      break;
    case 'e18b':
      for (let i = 1; i < 20; i++) add('ping', q(i / 20), -22, 0, 0.6 + i * 0.032, 0.072);
      break;
    case 'e18c':
      add('rush', q(0.037), -8, [-0.47, 0.47]);
      add('undertow', q(0.693), -12);
      break;
    case 'e18d':
      bed('foldgate', -10, 0.76);
      for (let i = 0; i < 2; i++) add(engine[pair[i]], 0.03, -10, i ? 0.54 : -0.54, 0.72);
      break;
    case 'm19a':
    case 'm19b':
    case 'm19c':
      bed('gale', -17);
      if (shot !== 'm19c') sweep(0.13, shot === 'm19a' ? 1 : -1, -13);
      break;
    case 'm20a':
      bed('winch', -17, 0.78);
      cycle(0.5 / cadence.walk, (at, i) => {
        const p = i % 2 ? 0.42 : -0.27;
        add('boot', at, -9, p, 0.67);
        add('splash', at, -10, p, 0.76);
        add('undertow', at, -10, p, 1.33);
        add('steam', at + 0.25, -15, p, 0.81);
      });
      break;
    case 'm21a':
      cycle(0.4 / 0.7, (at, i) => add('sonar', at, i % 5 ? -24 : -13, -0.37, 0.76, 0.89));
      break;
    case 'm21c':
    case 'm21d':
      bed('shower', -18);
      bed('winch', -15, 0.81);
      cycle(tau / cadence.beacon, (at) => add('ping', at, -15, 0.12, 0.73));
      break;
    case 'm22a':
      for (let j = 0; j < 5; j++) {
        const period = tau / cadence.beacon;
        cycle(
          period,
          (at) => add('ping', at, j === 2 ? -19 : -26, (j - 2) * 0.36, 0.5 + 0.13 * j, 0.122),
          Math.ceil(j / period) * period - j,
        );
      }
      break;
    case 'm22c':
    case 'm22d':
      add('cloth', q(0.27), -16, shot === 'm22c' ? 0.37 : -0.41);
      break;
    case 'm23a':
      add('gale', 0, -17, 0.43);
      sweep(0.55, -1, -17);
      break;
    case 'm23c':
      sweep(0.21, 1, -18);
      add('rope', q(0.45), -19, 0.27);
      break;
    case 'm24b':
      add('relay', 0.22, -14, 0.12);
      add('foldgate', q(0.19), -17, -0.4);
      break;
    case 'm24c':
      bed('foldgate', -12);
      add('bath', q(0.24), -15, -0.1);
      break;
    case 'e24a':
      add('timber', 0.24, -17, -0.47);
      add('bubble', q(0.67), -18, 0.24);
      break;
    case 'e24b':
      if (choice === 'dismantle')
        cycle(
          Math.PI / cadence.bell,
          (at, i) => add('brass', at, -13 - i * 1.4, 0.1, 0.82, 2.47),
          (Math.PI / 2 + cadence.clapper) / cadence.bell,
        );
      else {
        add('foldgate', 0, -15, 0.32, 0.91);
        sweep(q(0.3), 1, -10);
      }
      break;
    case 'e24c':
      break;
    case 'e24d':
      break;
  }
  // Bay Six is deliberately sparse. Reports and impacts identify the action
  // at the cut, while their level and pan keep the civilian evacuation clear
  // of the Combine's fire rather than turning it into a generic battle bed.
  if (originalShot.startsWith('b-')) {
    const master = (time, fallback) => (Number.isFinite(cue.start) ? time - cue.start : fallback);
    // The iris takes just the sliding part of the piston. Heavier joints
    // carry pneumatic pressure, then the buckle catches as the plates settle.
    const iris = (at, pan, db, rate) => add('drill', at, db, pan, rate, 0.21 / rate, 0.008, 0.62);
    const shift = (at, pan, db, rate) => {
      add('steam', at, db - 4, pan, 1.8 * rate, 0.29 / rate, 0.05, 0.17);
      add('cloth', at + 0.12 / rate, db - 3, pan, rate, 0.27 / rate, 0.014, 0.847);
    };
    const press = (at, pan, cancel) => {
      // Keep the fingertip on the physical contact frame. The full lock and
      // relay takes have lead-in clicks 140 and 230 ms ahead of their strikes.
      iris(at - 0.22, pan, -20, 1.04);
      add('knuckle', at, cancel ? -17 : -20, pan, cancel ? 0.76 : 1.15);
      if (cancel) add('lock', at, -13, pan, 0.84, 0.36, 0.001, 0.132);
      else add('relay', at, -17, pan, 0.76, 0.16, 0.001, 0.22);
      add('drill', at + 0.28, -23, pan, cancel ? 1.15 : 1.41, 0.18, 0.003);
    };
    switch (originalShot) {
      case 'b-order':
        add('relay', 0.12, -13, -0.18, 0.79);
        iris(0.62, -0.08, -10, 1.47);
        shift(2.75, 0.1, -17, 1.22);
        iris(3.4, 0.06, -15, 1.19);
        add('harmonic', q(0.61), -25, 0.24, 0.75, 1.32, 0.14);
        break;
      case 'b-guns':
        // The rack opens once. Four rails pass left to right under the
        // camera, from a close breech slam to the last round crossing us.
        add('charge', 0, -13, -0.48, 1.36, 0.47, 0.08, 0.65);
        add('lock', 0.18, -11, -0.43, 0.74, 0.26);
        add('shell', 0.43, -5.5, -0.53, 0.73, 0.72, 0.006);
        add('undertow', 0.43, -9, -0.09, 1.17, 0.84, 0.006);
        add('pressure', 0.48, -12, [-0.51, 0.29], 1.24, 0.54);
        add('shell', 1.31, -10, -0.21, 1.28, 0.48, 0.004, 0.11);
        add('peel', 1.31, -8, -0.21, 1.14, 0.22, 0.002, 0.022);
        add('jet', 1.36, -12, [-0.2, 0.66], 2.32, 0.61, 0.029, 0.81);
        add('shell', 2.07, -7, 0.14, 0.96, 0.52, 0.003, 0.024);
        add('blast', 2.07, -10, 0.14, 1.47, 0.39);
        add('drill', 2.26, -13, -0.05, 0.73, 0.34);
        add('shell', 2.79, -11, 0.46, 1.49, 0.37, 0.007, 0.26);
        add('skiff', 2.57, -10, [-0.57, 0.83], 2.1, 0.72, 0.064);
        // This near miss lands at 10.60 seconds in the locked 24 fps cut.
        const gunsNear = master(10.6, 2.8);
        add('rush', gunsNear, -9, [-0.72, 0.68], 0.83, 0.29, 0.007, 0.635);
        add('scrape', gunsNear + 0.07, -17, 0.57, 0.89, 0.44, 0.02);
        break;
      case 'b-impact':
        // Concrete gives way first, then the stays part. Leave the gap
        // after the second hit for the fragments to cross the lens.
        add('blast', 0.18, -5, -0.46, 0.83, 1.27, 0.005);
        add('burst', 0.18, -11, [-0.43, 0.23], 0.68, 0.81, 0.004);
        add('undertow', 0.21, -10, -0.11, 1.06, 1.61, 0.02);
        add('hull', 0.39, -12, -0.29, 0.87, 0.67, 0.009, 0.398);
        add('implode', 1.12, -8, -0.15, 1.18, 0.58, 0.004, 0.009);
        add('ice', 1.16, -10, [-0.16, 0.74], 0.81, 0.98, 0.007);
        add('brass', 1.37, -23, [0.05, 0.69], 1.73, 0.54, 0.018);
        add('crack', 1.83, -16, [0.15, -0.77], 1.21, 0.48, 0.005, 0.106);
        add('scrape', 2.44, -9, 0.25, 0.75, 0.63, 0.008, 0.019);
        add('blast', 2.44, -8, 0.23, 1.17, 0.68, 0.012);
        add('blast', 3.03, -13, 0.51, 0.78, 0.35, 0.006, 0.249);
        add('peel', 3.03, -13, 0.53, 0.82, 0.36, 0.002, 0.029);
        // The distant second impact is exactly 14.20 seconds in the master.
        const impactNear = master(14.2, 3);
        add('blast', impactNear, -12, -0.46, 0.83, 0.36, 0.015);
        add('undertow', impactNear + 0.055, -19, [-0.46, 0.35], 0.86, 0.34, 0.02);
        break;
      case 'b-pods':
        add('sonar', 0.34, -23, [-0.42, 0.22], 0.72, 1.31, 0.11);
        iris(0.4, 0.13, -14, 1.62);
        shift(0.85, -0.13, -18, 1.31);
        add('steam', 1.36, -18, [0.11, -0.26], 1.89, 0.31, 0.07, 0.06);
        add('knuckle', 1.67, -12, -0.26, 0.72);
        add('drill', 1.67, -17, -0.26, 0.91, 0.24);
        add('hull', 1.72, -19, -0.33, 1.46, 0.21, 0.007, 1.324);
        add('cloth', 2.1, -20, [0.18, -0.09], 1.11, 0.39, 0.028, 0.31);
        add('pressure', q(0.56), -21, [0.38, -0.17], 0.89, 0.84, 0.08);
        iris(3.25, -0.09, -21, 1.28);
        break;
      case 'b-serein':
        // The deck moves before Voss does. The second flash folds the
        // breastplate back under the raised arm, then the fingers open.
        add('blast', 0.42, -8, 0.36, 0.79, 0.81, 0.009);
        add('shell', 0.42, -12, 0.29, 0.73, 0.46, 0.003);
        add('ice', 0.48, -14, [0.5, -0.28], 1.3, 0.83, 0.014);
        add('boot', 0.46, -17, 0.14, 0.75, 0.36, 0.018);
        add('muscle', 0.51, -19, -0.25, 1.01, 0.79, 0.1, 0.32);
        add('drill', 0.77, -16, 0.11, 0.82, 0.28, 0.011, 0.86);
        add('cloth', 1.75, -20, -0.15, 0.77, 0.36, 0.044, 0.25);
        add('scrape', 2.12, -18, -0.26, 0.66, 0.3, 0.026, 0.073);
        add('steam', 2.77, -18, [0.08, -0.24], 1.43, 0.36, 0.046, 0.39);
        add('rush', 2.65, -12, 0.34, 0.74, 0.31, 0.005, 0.64);
        add('muscle', 2.66, -15, 0.08, 1.16, 0.64, 0.041, 0.89);
        add('drill', 2.84, -11, -0.25, 0.91, 0.29, 0.012, 0.904);
        add('cloth', 3.16, -20, -0.31, 1.64, 0.19, 0.01, 0.851);
        break;
      case 'b-truth':
        iris(0.5, 0.14, -19, 1.69);
        add('cloth', 1.03, -23, [-0.29, 0.05], 0.9, 0.43, 0.05, 0.18);
        // The first hit drives the floor. Loose plating answers later,
        // with smaller reports travelling back along the escort.
        add('shell', 1.45, -7.5, 0.52, 0.81, 0.52, 0.004);
        add('blast', 1.45, -9, 0.28, 0.76, 0.91, 0.006);
        add('undertow', 1.469, -9, 0.08, 0.97, 1.64, 0.015);
        add('lock', 1.56, -15, -0.13, 1.15, 0.22, 0.004, 0.133);
        add('hull', 1.65, -15, [0.38, -0.12], 0.78, 0.89, 0.012, 0.416);
        add('implode', 1.81, -14, 0.36, 1.07, 0.52, 0.009);
        add('blast', 2.17, -12, 0.17, 0.95, 1.41, 0.008);
        add('ice', 2.24, -19, [0.21, -0.52], 0.74, 1.12, 0.016);
        add('steam', 2.89, -26, -0.09, 0.72, 0.77, 0.11, 0.81);
        break;
      case 'b-verify':
        press(bayContact.verify, 0.16, false);
        iris(1.32, -0.04, -16, 1.68);
        add('steam', 2.55, -28, -0.12, 1.46, 0.3, 0.05, 0.24);
        add('sonar', q(0.62), -24, [-0.1, 0.14], 0.71, 1.14, 0.12);
        iris(3.35, 0.07, -20, 1.23);
        add('ping', bayContact.connect, -19, 0.07, 1.14, 0.21);
        break;
      case 'b-eye':
        // Felt through the glove. The mother holds through the flash,
        // then opens her hand as Mina turns back toward the camera.
        iris(0.35, 0.14, -20, 1.78);
        add('drill', 0.89, -19, 0.19, 1.3, 0.2, 0.023, 0.867);
        add('cloth', 1.12, -17, [-0.21, 0.04], 1.04, 0.38, 0.032, 0.31);
        add('blast', 1.2, -15, -0.44, 0.85, 0.86, 0.018);
        add('rush', 1.46, -19, 0.04, 0.71, 0.31, 0.021, 0.64);
        add('knuckle', 1.57, -21, -0.13, 1.61, 0.14);
        add('steam', 2.21, -27, -0.11, 1.31, 0.34, 0.052, 0.83);
        add('cloth', 2.64, -21, [0.06, -0.27], 0.83, 0.45, 0.039, 0.124);
        iris(3.05, 0.09, -16, 1.36);
        add('drill', 3.53, -21, 0.06, 1.92, 0.108, 0.009, 0.931);
        break;
      case 'b-decide':
        press(bayContact.cancel, -0.2, true);
        add('cloth', 1, -23, -0.1, 0.93, 0.43, 0.026, 0.28);
        shift(2.1, [-0.14, 0.19], -20, 1.07);
        add('shell', 3.05, -19, -0.6, 0.64, 1, 0.012);
        add('drill', 3.1, -18, 0.37, 0.76, 0.31);
        add('blast', 3.05, -13, -0.41, 0.83, 0.48, 0.002);
        add('blast', 3.57, -11, 0.29, 0.76, 0.61, 0.002);
        add('hull', 3.57, -21, -0.24, 0.71, 0.63, 0.024);
        add('cloth', 3.57, -19, 0.27, 0.86, 0.28, 0.012, 0.85);
        add('hull', q(0.56), -22, 0.11, 0.78, 1.16, 0.12);
        break;
      case 'b-counter': {
        // The tube stays on the rolling hull. Its exhaust hangs there
        // while each interceptor races out of frame to port.
        const [first, second, last] = bayLaunches;
        add('steam', 0.03, -14, [0.36, 0.57], 1.43, 0.52, 0.09, 0.34);
        add('lock', first - 0.13, -13, 0.51, 1.27, 0.19, 0.005, 0.126);
        add('shell', first, -13, 0.51, 0.68, 0.51, 0.003, 0.008);
        add('blast', first, -16, 0.34, 1.22, 0.84, 0.006);
        add('jet', first + 0.02, -14, [0.48, -0.86], 2.43, 0.79, 0.018, 0.69);
        add('scrape', first + 0.27, -16, 0.44, 1.52, 0.3);
        add('shell', second, -12, 0.32, 1.43, 0.41, 0.005, 0.18);
        add('pressure', second, -10, [0.32, -0.79], 0.84, 0.8, 0.004, 0.029);
        add('rush', second, -9, 0.21, 0.71, 0.26, 0.005, 0.64);
        add('undertow', second + 0.012, -11, 0.18, 1.38, 0.64, 0.014);
        add('hull', second + 0.12, -13, 0.21, 1.25, 0.31, 0.01, 1.32);
        add('jet', second + 0.065, -14, [0.35, -0.88], 1.36, 0.84, 0.064, 0.41);
        add('charge', last - 0.4, -15, -0.03, 1.69, 0.42, 0.06, 0.59);
        add('shell', last, -5, 0.04, 0.84, 1.07, 0.005);
        add('undertow', last, -8, 0, 0.98, 1.35, 0.015);
        add('skiff', last + 0.06, -9, [0.1, -0.93], 1.85, 0.88, 0.023, 0.38);
        add('blast', last + 0.02, -10, [0.15, -0.43], 0.75, 1.32, 0.02);
        add('hull', last + 0.18, -15, -0.14, 0.83, 0.79, 0.024, 0.4);
        add('jet', 3.6, -18, [-0.8, 0.63], 1.11, 0.43, 0.07, 0.43);
        break;
      }
      case 'b-sweep': {
        const [intercept, stern, flank, bow] = bayInterceptions;
        // Breakwater catches one in flight. The splinters whistle past to
        // starboard while the pressure wave stays at the point of contact.
        add('jet', intercept - 0.38, -14, [0.73, -0.65], 2.01, 0.45, 0.08, 0.32);
        add('blast', intercept, -6, -0.67, 1.16, 0.57, 0.004);
        add('peel', intercept, -10, -0.67, 1.37, 0.24, 0.003, 0.023);
        add('undertow', intercept + 0.018, -11, -0.09, 1.12, 0.67, 0.008);
        add('ice', intercept + 0.06, -12, [-0.63, 0.69], 1.36, 0.7);
        add('brass', intercept + 0.19, -19, [-0.12, 0.77], 2.41, 0.43);

        // The next round punches through Meridian's stern. A narrow vent
        // hisses behind it, then the broadside comes apart in heavier sheets.
        add('skiff', stern - 0.35, -17, [-0.82, 0.22], 1.94, 0.41, 0.08, 0.13);
        add('rush', stern, -8, 0.22, 0.92, 0.23, 0.004, 0.643);
        add('scrape', stern, -10, 0.22, 1.63, 0.29, 0.003, 0.028);
        add('pressure', stern + 0.06, -13, [0.22, -0.46], 1.08, 0.76, 0.03);
        add('hull', stern + 0.26, -15, -0.4, 0.85, 0.38, 0.005, 1.33);
        add('implode', flank, -6, 0.25, 1.14, 0.49, 0.004, 0.012);
        add('burst', flank + 0.012, -11, [0.26, -0.14], 0.76, 0.47, 0.005);
        add('undertow', flank, -10, 0.13, 0.95, 0.44, 0.006);
        add('hull', flank + 0.035, -10, [0.26, -0.2], 0.79, 0.5, 0.008, 0.423);
        add('crack', flank + 0.09, -10, [0.28, 0.8], 1.72, 0.42);
        add('brass', flank + 0.14, -19, [0.21, -0.5], 0.78, 0.37);

        // Leave a breath before the bow goes. The secondary ignition is
        // 200 ms later. Let the low wave roll under the falling fragments.
        add('jet', bow - 0.32, -13, [-0.52, 0.54], 2.24, 0.26, 0.045, 0.61);
        add('shell', bow, -6, 0.48, 0.76, 0.43, 0.004);
        add('undertow', bow, -7, 0.08, 1.21, length - bow, 0.01);
        add('peel', bow, -11, 0.46, 0.76, 0.32, 0.003, 0.021);
        add('blast', bow + 0.2, -9, 0.37, 0.72, 0.23, 0.005);
        add('spark', bow + 0.2, -16, [0.47, -0.16], 1.61, 0.19, 0.012);
        add('brass', bow + 0.24, -21, [0.52, -0.23], 2.01, 0.66, 0.049, 0.023);
        add('crack', bow + 0.39, -20, [0.46, -0.5], 1.36, 0.51, 0.014);
        add('hull', bow + 0.57, -22, -0.31, 0.76, 0.35, 0.012, 1.33);
        break;
      }
      case 'b-launch':
        // Each tender spools up on its release mark in flight(). The lens
        // follows the fourth bell, so the other five stay behind its wash.
        for (let i = 0; i < 6; i++) {
          const pan = ((i % 3) - 1) * 0.47;
          add('turbine', (i * 0.118) / 0.55, i === 3 ? -13 : -23, [pan, pan + 0.32], 0.73 + i * 0.076, 1.82, 0.19, 0.27 * i);
        }
        add('jet', q(0.53), -11, [-0.59, 0.64], 0.83, 2.06, 0.11, 0.34);
        break;
      case 'b-climb':
        add('jet', 0.24, -13, [-0.38, 0.56], 0.72, 2.48, 0.13);
        add('ring', q(0.64), -25, 0.04, 0.76, 1.52, 0.2);
        break;
      case 'b-handoff':
        add('foldgate', q(0.48), -18, [-0.18, 0.25], 0.7, 1.98, 0.18);
        add('turbine', q(0.66), -23, [0.21, -0.16], 0.74, 1.82, 0.18);
        break;
    }
  }
  // Named proof shots earn their own acoustic punctuation. Keep the quiet
  // before a discovery, then put the transient on the visual mechanism—not
  // on a subtitle or a generic battle loop.
  switch (originalShot) {
    case 'u7-void':
      add('sonar', 0.38, -24, [-0.19, 0.16], 0.72, 1.24, 0.12);
      add('ripple', q(0.66), -29, -0.08, 0.8, 1.18, 0.16);
      break;
    case 'u7-mark':
      add('contact', q(0.41), -21, -0.27, 0.79, 0.39, 0.06);
      add('hull', q(0.72), -27, 0.28, 0.88, 0.72, 0.04);
      break;
    case 'u7-scar':
      add('scrape', q(0.34), -16, [-0.43, 0.21], 0.84, 0.94, 0.025);
      add('hull', q(0.55), -23, -0.18, 0.89, 1.08, 0.04);
      break;
    case 'u7-count':
      for (let i = 0; i < 6; i++) {
        add('ping', q(0.18 + i * 0.116), i === 2 ? -19 : -26, (i - 2.5) * 0.25, 0.82 + i * 0.035, 0.19, 0.018);
      }
      break;
    case 'u7-grave':
      add('harmonic', q(0.38), -26, [-0.26, 0.19], 0.76, 1.48, 0.12);
      add('undertow', q(0.71), -30, 0.09, 0.79, 1.34, 0.1);
      break;
    case 'u7-record':
      add('relay', q(0.18), -21, -0.18, 0.76, 0.32, 0.05);
      for (let i = 0; i < 6; i++) add('echo', q(0.14 + i * 0.118), i === 5 ? -22 : -28, (i - 2.5) * 0.22, 0.73 + i * 0.035, 0.48, 0.05);
      add('undertow', q(0.73), -29, [0.14, -0.1], 0.82, 1.22, 0.1);
      break;
    case 'u7-landing':
      sweep(q(0.23), 1, -18);
      add('pressure', q(0.62), -20, [0.42, -0.17], 0.84, 0.78, 0.07);
      break;
    case 'u7-order':
      add('charge', q(0.48), -23, -0.14, 0.82, 0.58, 0.06);
      add('lock', q(0.7), -18, 0.18, 0.85, 0.32, 0.05);
      break;
    case 'r18-mina':
      // Hologram begins at 1.00; tactile projection follows from 2.20–3.20.
      add('relay', 1, -22, -0.15, 0.78, 0.29, 0.05);
      add('ripple', 1.02, -28, [-0.19, 0.15], 0.83, 1.12, 0.13);
      add('glassTone', 2.2, -25, 0.24, 0.8, 0.68, 0.1);
      add('prism', 3.56, -27, [-0.12, 0.28], 0.78, 0.52, 0.11);
      break;
    case 'r18-order':
      add('contact', 0.2, -24, -0.19, 0.78, 0.34, 0.05);
      add('glassTone', 1.64, -28, 0.17, 0.76, 0.62, 0.11);
      add('prism', 3.6, -24, [0.17, -0.26], 0.79, 0.6, 0.1);
      break;
    case 'r18-answer': {
      const hit = (time, pan, db) => {
        add('blast', time, db, pan, 0.83, 1.16, 0.014);
        add('implode', time + 0.03, db - 2.5, pan, 0.72, 1.52, 0.018);
        add('peel', time + 0.025, db - 3, pan, 0.88, 0.7, 0.018);
        add('undertow', time + 0.07, db - 7, [pan, -pan], 0.82, 1.28, 0.04);
      };
      add('charge', 1.29, -22, -0.37, 0.84, 0.42, 0.045);
      add('lance', 1.46, -13, -0.34, 0.88, 0.7, 0.012);
      add('lance', 2.12, -15, 0.18, 0.9, 0.62, 0.012);
      add('burst', 2.57, -17, -0.11, 0.86, 0.58, 0.014);
      hit(carrierHits[0], -0.3, -12);
      hit(carrierHits[1], 0.18, -14);
      hit(carrierHits[2], -0.12, -16);
      hit(carrierHits[3], 0.47, -10);
      break;
    }
    case 'r18-vault':
      add('foldgate', q(0.28), -20, [-0.22, 0.19], 0.72, 1.45, 0.12);
      sweep(q(0.61), 1, -22);
      break;
    case 'r18-order2':
      add('lock', q(0.22), -19, -0.13, 0.82, 0.35, 0.04);
      add('charge', q(0.68), -22, 0.18, 0.82, 0.56, 0.06);
      break;
    case 'd6-guns':
      add('charge', 0.6, -20, -0.38, 0.82, 0.54, 0.05);
      add('lance', 1.6, -12, -0.31, 0.87, 0.76, 0.012);
      add('blast', 2.92, -14, 0.3, 0.82, 0.98, 0.015);
      add('hull', 3.18, -23, 0.21, 0.87, 0.86, 0.04);
      break;
    case 'd6-breach':
      add('charge', 0.6, -21, 0.31, 0.82, 0.54, 0.05);
      add('lance', 1.6, -13, 0.27, 0.87, 0.76, 0.012);
      add('blast', 2.8, -13, -0.21, 0.82, 1.04, 0.015);
      add('undertow', 3.18, -21, [-0.16, 0.22], 0.8, 1.1, 0.05);
      break;
    case 'd6e-order':
    case 'd6e-cross':
      add('charge', 0.6, -24, -0.25, 0.82, 0.52, 0.05);
      add('jet', 1.6, -19, [-0.31, 0.42], 0.78, 0.94, 0.06);
      add('foldgate', 2.9, -18, [0.18, -0.16], 0.74, 1.1, 0.09);
      add('undertow', 3.25, -24, [0.12, -0.1], 0.8, 0.62, 0.07);
      break;
    case 'h24j':
      add('charge', 0.6, -25, -0.15, 0.82, 0.52, 0.05);
      add('lance', 1.6, -19, 0.08, 0.87, 0.72, 0.012);
      add('blast', 2.86, -19, -0.18, 0.82, 0.92, 0.015);
      add('foldgate', 3.24, -21, [0.12, -0.16], 0.75, 0.72, 0.08);
      break;
    case 'h24k':
      add('charge', 0.6, -26, 0.11, 0.82, 0.52, 0.05);
      add('jet', 1.6, -20, [-0.17, 0.34], 0.79, 0.82, 0.06);
      add('foldgate', 2.9, -18, [0.15, -0.21], 0.73, 1.02, 0.09);
      add('undertow', 3.26, -24, [0.08, -0.11], 0.8, 0.62, 0.07);
      break;
  }
  return cues;
}

// Build the graph once per screening. All tracks use one sample clock, even
// when a shot needs a new shader or the player backgrounds the tab.
export function scheduleFilm(ctx, plan, state, buffers, at, output = ctx.destination) {
  const master = ctx.createGain(),
    ceiling = ctx.createWaveShaper(),
    scoreBus = ctx.createGain(),
    nodes = [];
  // Round just the coincident peaks of a broadside and the orchestra.
  ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => {
    const x = i / 1024 - 1,
      a = Math.abs(x);
    return a <= 0.74 ? x : Math.sign(x) * (0.74 + 0.21 * Math.tanh((a - 0.74) / 0.21));
  });
  ceiling.connect(master).connect(output);
  const dialogue = dialogueURL(plan);
  const speaking = dialogue && buffers.get(dialogue);
  const bed = speaking ? ctx.createGain() : ceiling;
  if (speaking) {
    bed.connect(ceiling);
    // Leave gaps open for impacts. Duck only when the voice actually plays.
    for (const [from, to] of speechIntervals(plan)) {
      bed.gain.setValueAtTime(1, at + Math.max(0, from - 0.12));
      bed.gain.linearRampToValueAtTime(0.58, at + from);
      bed.gain.setValueAtTime(0.58, at + to);
      bed.gain.linearRampToValueAtTime(1, at + to + 0.27);
    }
  }
  scoreBus.connect(bed);
  const end = at + plan.length;
  function track(id, start, db, bus, offset = 0, seconds = Infinity, rate = 1, pan = 0, rise = 0, tail = 0.01) {
    const data = buffers.get(id);
    if (!data) return;
    const span = Math.min(seconds, (data.duration - offset) / rate, end - start);
    if (span <= 0) return;
    const source = ctx.createBufferSource(),
      gain = ctx.createGain();
    source.buffer = data;
    source.playbackRate.value = rate;
    const level = 10 ** (db / 20);
    const stop = start + span;
    gain.gain.setValueAtTime(rise ? 0 : level, start);
    if (rise) gain.gain.linearRampToValueAtTime(level, start + Math.min(span * 0.4, rise));
    gain.gain.setValueAtTime(level, stop - Math.min(span * 0.45, tail));
    gain.gain.linearRampToValueAtTime(0, stop);
    source.connect(gain);
    if (pan) {
      const stereo = ctx.createStereoPanner();
      if (Array.isArray(pan)) {
        stereo.pan.setValueAtTime(pan[0], start);
        stereo.pan.linearRampToValueAtTime(pan[1], start + span * 0.77);
      } else stereo.pan.value = pan;
      gain.connect(stereo).connect(bus);
    } else gain.connect(bus);
    source.start(start, offset);
    source.stop(stop);
    nodes.push(source);
  }
  function spectral(start, seconds, db, pan, partials, glide = 1, floor = 80) {
    const stop = Math.min(start + seconds, end);
    if (stop - start < 0.015) return;
    const mix = ctx.createGain(),
      envelope = ctx.createGain(),
      filter = ctx.createBiquadFilter(),
      stereo = ctx.createStereoPanner();
    const span = stop - start,
      level = 10 ** (db / 20),
      attack = Math.min(0.052, span * 0.24),
      release = Math.min(0.14, span * 0.32),
      hold = Math.max(start + attack, stop - release),
      [from, to] = Array.isArray(pan) ? pan : [pan, pan];
    mix.gain.value = 1 / Math.sqrt(partials.length);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(level, start + attack);
    envelope.gain.setValueAtTime(level, hold);
    envelope.gain.linearRampToValueAtTime(0, stop);
    filter.type = 'highpass';
    filter.frequency.value = floor;
    filter.Q.value = 0.707;
    stereo.pan.setValueAtTime(from, start);
    stereo.pan.linearRampToValueAtTime(to, start + span * 0.82);
    mix.connect(envelope).connect(filter).connect(stereo).connect(bed);
    partials.forEach((hz, i) => {
      const source = ctx.createOscillator();
      source.type = i ? 'sine' : 'triangle';
      source.frequency.setValueAtTime(hz, start);
      source.frequency.exponentialRampToValueAtTime(hz * glide, stop);
      source.detune.value = (i - (partials.length - 1) / 2) * 4.7;
      source.connect(mix);
      source.start(start);
      source.stop(stop);
      nodes.push(source);
    });
  }
  function futureCue(cue, base) {
    if (inCradle(cue.shot)) return;
    const shot = stageOf(cue);
    const q = (point) => screenTime(point, cue.length);
    if (cue.shot === 'b-decide') {
      spectral(base + 3.05, .31, -15, [-.36, .29], [116, 176], .34, 36);
      spectral(base + 3.57, .37, -14, [.29, .48], [94, 145], .41, 32);
      return;
    }
    if (cue.shot === 'b-counter') {
      // Each accelerating slug flexes the deck. Keep the descending
      // pressure transient below the consonants of Sen's warning.
      for (const [index, launch] of bayLaunches.entries()) {
        spectral(base + launch, 0.23 + index * 0.062, -19 + 2.7 * index,
          [0.27, -0.33], [118 - index * 13, 171 - index * 9], 0.37, 34);
      }
      return;
    }
    if (cue.shot === 'b-sweep') {
      const ring = bayInterceptions[3] + 0.22;
      spectral(base + ring, cue.length - ring, -35, 0, [3170, 3174], 0.963, 1550);
      return;
    }
    if (projectionShots.has(shot)) {
      // A low rotating triad puts the Meridian replay in the room; its short
      // high doublet follows the hovering pickup without masking testimony.
      const first = shot === 'evidence' ? 0.38 : 0.108;
      const core = shot.startsWith('m14') ? [146, 219, 328] : [196, 294, 441];
      for (let at = first, i = 0; at < cue.length; at += 1.36, i++) {
        const span = Math.min(0.78, cue.length - at);
        spectral(base + at, span, -32, [-0.34 + 0.07 * (i % 2), 0.31 - 0.08 * (i % 2)], core, i % 2 ? 0.972 : 1.034);
        if (i % 2 === 0) spectral(base + at + 0.14, Math.min(0.26, cue.length - at - 0.14), -37, [0.18, -0.21], [734, 1101], 1.12);
      }
      if (shot === 'evidence' || shot.startsWith('m12'))
        spectral(base + first + 0.04, Math.min(1.22, cue.length - first - 0.04), -38, [-0.16, 0.17], [518, 1036], 0.91);
      return;
    }
    if (shot === 'm9a' || shot === 'm9b') {
      const first = shot === 'm9b' ? q(0.436) : 0.04;
      const period = tau / cadence.stamp;
      for (let at = first, i = 0; at < cue.length; at += period, i++)
        spectral(base + at, Math.min(0.12, cue.length - at), shot === 'm9a' ? -28 : -34, [-0.57, 0.5], [880, 1320], 1.14 + 0.018 * i);
      spectral(base + first + 0.04, Math.min(q(0.75) - first, cue.length - first - 0.04), -39, [-0.72, 0.72], [222, 444], 3.7);
      return;
    }
    if (shot === 'm10a') {
      // Sealed O2 cells answer in a small pressure chord as they move ashore.
      for (let i = 0; i < 3; i++) {
        const at = q(0.17 + i * 0.19);
        spectral(base + at, Math.min(0.36, cue.length - at), -31, [-0.46 + i * 0.31, -0.19 + i * 0.31], [96, 192, 384], 1.035);
      }
      return;
    }
    if (shot === 'm10b' || shot === 'm10c') {
      const cap = shot === 'm10c' ? q(cadence.tumble) : q(0.72);
      for (let i = 0; i < 6; i++) {
        const at = 0.06 + ((cap - 0.12) * i) / 6;
        spectral(base + at, Math.min(0.26, cue.length - at), -33, [-0.46 + 0.18 * (i % 3), -0.34 + 0.18 * (i % 3)], [104 + 13 * i, 208 + 26 * i, 416 + 52 * i], 1.06);
      }
      if (shot === 'm10c') spectral(base + cap, Math.min(0.46, cue.length - cap), -26, [-0.1, 0.27], [128, 256, 512], 1.56);
      return;
    }
    if (shot === 'e24c' || shot === 'e24d') {
      // The returning escort rises; the looming carrier descends. Both cross
      // the shore late in the shot, leaving the human-scale tide intact.
      const descent = q(shot === 'e24c' ? 0.42 : 0.48);
      const span = cue.length - descent;
      const glide = shot === 'e24c' ? 1.27 : 0.71;
      spectral(base + descent, span, shot === 'e24c' ? -24 : -20, [-0.78, 0.58], [48, 96, 192], glide, 32);
      spectral(base + descent + span * 0.34, Math.min(0.92, span * 0.48), -31, [0.29, -0.34], [192, 288], glide, 58);
      return;
    }
    if (!glassSurfaceShots.has(shot)) return;
    const passes = shot === 'm23b' ? 3 : 1;
    for (let i = 0; i < passes; i++) {
      const at = shot === 'm23b' ? q(cadence.pass(i)) : q(0.08);
      spectral(base + at, Math.min(0.42, cue.length - at), -31 - 2 * i, [-0.31 + 0.31 * i, 0.24 - 0.2 * i], [684, 1026, 1539], 1.18 - 0.04 * i);
    }
  }
  function scorePass(start, offset, seconds, db = -1, rise = 0.64, tail = 0.64) {
    track(plan.music, at + start, db, scoreBus, offset, seconds, 1, 0, rise, tail);
  }
  function score() {
    const data = buffers.get(plan.music);
    if (!data || plan.length <= 0) return;
    // Preserve the archived cuts byte-for-beat. Reels name themselves, so
    // their longer locked pictures can make musical edits instead of ending
    // in the silent tail of a short legacy cue.
    if (!plan.reel) return scorePass(0, 0, plan.length, -1, 0.025, 0.58);
    if (plan.reel === 'm1') {
      // The existing M1 cue already builds from pulse to pressure. Its tail
      // clears just as Sen identifies the families; a restrained fragment
      // returns only for Vale's decision before the protective counterfire.
      scorePass(0, 0, Math.min(18.2, plan.length), -1.4, 0.04, 0.72);
      scorePass(17.54, Math.min(14.2, data.duration * 0.72), Math.min(5.84, Math.max(0, plan.length - 17.54)), -5.5, 0.7, 0.84);
      scorePass(30.9, Math.min(10.8, data.duration * 0.54), Math.min(5.9, Math.max(0, plan.length - 30.9)), -16, 0.9, 0.95);
      scorePass(39.16, Math.min(0.68, data.duration * 0.04), Math.max(0, plan.length - 39.16), -3.2, 0.92, 1.04);
      scorePass(57.56, Math.min(14.4, data.duration * 0.73), Math.max(0, plan.length - 57.56), -7.5, 0.88, 1.06);
      return;
    }
    const overlap = Math.min(0.94, Math.max(0.38, data.duration * 0.047));
    let start = 0;
    for (let pass = 0; start < plan.length - 0.015; pass++) {
      // Change the entrance point after every edit. A crossfade masks the
      // join, and the non-periodic offset avoids the audible loop a replay
      // would otherwise expose during a longer modern reel.
      const offset = pass ? Math.min(data.duration * 0.42, 0.67 + ((pass * 1.37) % Math.max(0.7, data.duration * 0.24))) : 0;
      const span = Math.min(data.duration - offset, plan.length - start);
      if (span <= 0.015) break;
      scorePass(start, offset, span, -1.7, pass ? overlap : 0.04, overlap);
      if (span >= plan.length - start - 0.015) break;
      start += Math.max(0.18, span - overlap);
    }
  }
  function duckScore(start, db, hold = 0.14, release = 0.38) {
    const lead = 0.045,
      floor = 10 ** (db / 20),
      begin = Math.max(at, start - lead);
    scoreBus.gain.setValueAtTime(1, begin);
    scoreBus.gain.linearRampToValueAtTime(floor, start);
    scoreBus.gain.setValueAtTime(floor, start + hold);
    scoreBus.gain.linearRampToValueAtTime(1, start + hold + release);
  }
  function scoreDucks() {
    for (const cue of plan.shots) {
      const base = at + cue.start;
      if (cue.shot === 'b-sweep') {
        const [intercept, stern, flank, bow] = bayInterceptions;
        duckScore(base + intercept, -8, 0.17, 0.36);
        duckScore(base + stern, -9, 0.29, 0.42);
        duckScore(base + flank, -12, 0.23, 0.27);
        duckScore(base + bow, -28, 0.7, cue.length - bow - 0.7);
      } else if (cue.shot === 'r18-answer') {
        for (const hit of carrierHits.slice(0, 3)) duckScore(base + hit, -7.5, 0.16, 0.24);
        duckScore(base + carrierHits[3], -11, 0.24, 0.58);
      }
    }
  }
  if (speaking) track(dialogue, at, 0, ceiling);
  score();
  scoreDucks();
  for (const cue of plan.shots) {
    const base = at + cue.start;
    for (const fx of shotSounds(cue, state.factions, state.choice)) {
      track(
        effectsURL,
        base + fx.at,
        fx.db,
        bed,
        fx.offset,
        fx.seconds,
        fx.rate,
        fx.pan,
        fx.rise,
        fx.rise > 0.05 ? 0.41 : 0.085,
      );
    }
    futureCue(cue, base);
  }
  return {
    gain: master,
    stop(when) {
      master.gain.setValueAtTime(0, when);
      for (const src of nodes) src.stop(when);
    },
  };
}
