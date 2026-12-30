import { byId } from './champions.mjs';
import { DT } from '../src/mission/state.mjs';
import { duelPoint } from './field-duel-effects.mjs';
import { limit } from './sound-studio.mjs';

// Listen to the actual speed of the projectile for slow-motion shots.
// Measure over a few frames to ignore fractional visual tick jitter.
function dilation(state, tick, now) {
  const span = state.clock == null ? Infinity : now - state.clock;
  if (span >= .084) {
    state.slow = span <= .21 ? limit(1 - (tick - state.frame) * DT / span, 0, .65) : 0;
    state.clock = now;
    state.frame = tick;
  }
  return state.slow;
}

// The camera can follow the archer, the projectile, or the defender in
// successive frames. Pan the fletching in that frame's reference system.
function flight(mix, state, e, tick, locate, hero, rate, field) {
  if (e.melee || tick < e.tick || tick >= e.impact) return;
  const position = (tick - e.tick) / (e.impact - e.tick);
  const rig = field?.actors?.[e.from];
  // Share the renderer's forward shield offset and late chest tracking.
  // Simulation endpoints remain available before the first rig update.
  const tip = rig?.launchTick === e.tick
    ? duelPoint(state.tip ??= rig.sockets.launch.clone(), field, e, tick) : null;
  const x = tip?.x ?? e.x + (e.tx - e.x) * position;
  const z = tip?.z ?? e.z + (e.tz - e.z) * position;
  // Project the actual arrow position each frame. Interpolating the two
  // already-clamped screen edges would leave a close flyby stuck in one ear.
  const { pan, gain } = locate(x, z);
  // Listen for the tip under the lens. A wide shot gets only the feather
  // rustle, and the answering arrow should not whistle under a close-up.
  const tracking = field?.focalActor === e.from && field.distance < 6
    ? limit(1 - Math.hypot(field.center.x - x, field.center.z - z) * .56) : 0;
  const variation = Math.sin(e.start * 3.47 + e.side);
  const peak = Math.sin(Math.PI * position) ** (2.4 + variation * 1.13);
  const slow = e.charged || field?.filming ? dilation(state, tick, mix.ctx.currentTime) : 0;
  const pitch = rate * (1.09 + .23 * variation - (.37 + .14 * variation) * position) * (1 - .51 * slow);
  const divine = e.charged || e.defense === 'block';
  const trail = hero === 'P13' ? 'frost' : hero === 'K13' ? 'cinder' : variation > .12 ? 'feathers' : 'wake';
  const wake = divine ? e.side ? 'furnace' : 'arc' : trail;
  state.air ??= mix.loop(wake, mix.duel);
  const air = divine ? .043 + .118 * position + .061 * peak : .011 + (.091 + .036 * variation) * peak;
  state.air.ride(air * (.52 + .48 * gain + .65 * tracking), pan, pitch, slow ? .053 : .024);
  if (tracking > 0 && peak > .18) state.whistle ??= mix.loop('flight', mix.duel);
  state.whistle?.ride(.156 * tracking * peak, pan, pitch * 1.15, .026);
  // The camera follows just one of the last two arrows. Keep a single
  // heartbeat and a low sand wake audible underneath that held close-up.
  if (e.decisive && field?.filming && field.focalActor === e.from && slow > .25) {
    state.dust ??= mix.loop('wake', mix.detail);
    if (!state.pulse && position >= .39 && position <= .59) {
      state.pulse = true;
      mix.touch('heartbeat', .287, 0, .71);
    }
  }
  state.dust?.ride(.091 * peak, pan * .47, .61 + .27 * position, .043);
}

function hush(state) {
  state.air?.fade();
  state.whistle?.fade();
  state.dust?.fade();
  state.air = state.whistle = state.dust = null;
}

// The arrows can pass each other during a simultaneous exchange. Each
// wake travels on through the crossing. Neither arrow has hit yet.
function crossfire(play, state, e, events, tick, locate) {
  if (state.crossed || e.side || e.melee || e.kind !== 'pending') return;
  const center = (e.tick + e.impact) * .5;
  if (tick < center || tick > center + 2) return;
  const other = events.find(v => v.from === e.to && !v.melee && v.kind === 'pending' &&
    v.tick === e.tick && v.impact === e.impact);
  if (!other) return;
  state.crossed = true;
  const a = locate(e.x, e.z), b = locate(e.tx, e.tz);
  const pan = (a.pan + b.pan) / 2;
  const stretch = 1 + (state.slow ?? 0);
  play('split', .312, pan, 1.34 / stretch);
  play('rush', .378, a.pan, 1.44 / stretch)?.bend(b.pan, .67, .214 * stretch);
  play('rush', .344, b.pan, 1.15 / stretch, .013)?.bend(a.pan, .51, .241 * stretch);
}

function drawWeapon(mix, weapon, x, rate, e, near) {
  const play = mix.clash;
  const weight = .19 + .81 * near;
  play('mail', .183 * weight, x, .84 * rate);
  mix.touch('silk', .261 * weight, x, 1.04 * rate);
  if (near > .38 && (e.charged || (e.sequence + e.side) % 2 === 0)) {
    mix.touch('inhale', .263 * near, x, rate * (1 + .093 * Math.sin(e.start * 17.61)));
  }
  if (weapon === 'bow') {
    play('flex', .17 * weight, x, (.97 + .073 * Math.sin(e.start)) * rate, .062);
  } else {
    play('stone', .253, x, .83 * rate);
    play(weapon === 'sword' ? 'plate' : 'rush', .16, x, .59 * rate, .096);
  }
}

function release(mix, hero, from, to, rate, e, near) {
  const { weapon } = byId[hero];
  const play = mix.clash;
  const dramatic = e.charged || e.defense === 'block';
  if (near > .35 && (dramatic || weapon !== 'bow' || e.sequence % 3 === 1))
    mix.touch('effort', .287 * near, from, rate * (1 + .138 * Math.cos(e.start * 1.78)), .031);
  if (dramatic) {
    play(e.side ? 'flame' : 'split', .352, from, .87 * rate);
    play('cuirass', .24, from, .68 * rate);
  }
  if (weapon === 'bow') {
    const variant = Math.sin(e.start * 7.14 + e.side);
    const level = (.37 + .63 * near) * (.94 + .17 * variant);
    const bow = hero === 'P13' ? 'gandiva' : hero === 'K13' ? 'vijaya' : 'bow';
    play(bow, .542 * level, from, rate * (1 + .12 * variant));
    mix.touch('grip', .242 * level, from, 1.27 * rate, .045);
    play(variant < -.3 ? 'nock' : 'mail', .28 * level, from, rate * 1.21, .006);
    if (variant > .48) play('shaft', .164 * level, from, .87 * rate, .023);
  } else {
    const melee = weapon === 'mace' || weapon === 'sword';
    play(weapon === 'mace' ? 'rush' : 'cut', .48, from, .95 * rate)
      ?.bend(to, .7 * rate, melee ? .15 : .46);
    play(melee ? 'stone' : 'flare', .227, from, .82 * rate);
  }
}

function land(mix, e, weapon, from, to, rate, near) {
  const play = mix.clash;
  const sign = from > to ? 1 : -1;
  if (e.kind === 'evade') {
    play('shaftPass', .35, to, 1.17 * rate)?.bend(to - sign * .75, .63, .32);
    play('grit', .173, to, .91 * rate, .079);
    mix.touch('plant', .308 * near, to, 1.06 * rate, .136);
  } else if (e.kind === 'block') {
    if (weapon === 'bow') {
      play('split', .53, to, .79 * rate);
      play('splinters', .473, to, .97 * rate, .047)?.bend(to - sign * .73, .77 * rate, .46);
      play('rebound', .383, to, .92 / rate, .021)?.bend(-sign * .72, .49, .38);
      play(e.side ? 'frostChips' : 'embers', .448, to, .86, .145)?.bend(.81 * sign, 1.25, .36);
    }
    play('plate', .42, to, .814 * rate);
    play('concussion', .413, to * .37, 1.16 * rate, .013);
    play('ricochet', .221, to, rate, .099)?.bend(to + sign * .86, .71 * rate, .294);
    play('halo', .257, to, .79 * rate, .054);
  } else if (e.kind === 'hit') {
    const force = limit(.73 + e.damage / 137, .73, 1.36) * (.34 + .66 * near);
    const heavy = weapon === 'mace';
    const weight = 1 + .16 * Math.sin(e.start * 2.4);
    play(heavy ? 'maul' : 'pierce', .414 * force, to, .91 * rate * weight);
    if (e.sequence % 3) play('strike', .189 * force, to, .82 * rate, .008, 'steel');
    else play('cuirass', .41 * force, to, rate, .011);
    if (e.charged) {
      play('concussion', e.decisive ? .62 : .417, to * .27, rate * weight);
      play('thunder', e.decisive ? .477 : .267, to * .53, .89 * rate, .062);
      play(e.side ? 'embers' : 'shards', .475, to, .89 * rate, .061)?.bend(-sign * .76, .58, .61);
      play(e.side ? 'flame' : 'fracture', .29, .37 * sign, .96 * rate, .119);
    } else if (weight > .97) {
      play('concussion', .266 * force, to * .52, 1.21 * rate * weight, .018);
    } else if (weapon === 'bow') {
      play(e.side ? 'embers' : 'frostChips', .34 * force, to, 1.07 * weight, .027);
    }
    if (near > .39 && (e.charged || e.sequence % 2 === 0))
      mix.touch('effort', .338 * near, to, .98 * weight / rate, .061);
    play(heavy ? 'rubble' : 'mail', .218 * force, to, .817 * rate, .071);
  }
}

function exchange(mix, state, e, tick, locate, hero, field) {
  const { weapon } = byId[hero];
  const shooter = locate(e.x, e.z), target = locate(e.tx, e.tz);
  const from = shooter.pan * .84, to = target.pan * .84;
  const rate = (e.side ? .869 : 1.121) + .064 * Math.sin(e.start * 193.71);
  const play = mix.clash;
  // Each committed snapshot contains the entire recent exchange, rebuilt
  // in the worker. A camera cut or a paused frame must not replay a stage.
  if (!state.drawn && tick >= e.start) {
    state.drawn = true;
    if (tick < e.start + 6) drawWeapon(mix, weapon, from, rate, e, shooter.gain);
  }
  // The shaft clears the quiver at 12% of the windup. Its click belongs
  // to the nocking hand, several frames after the arm starts moving.
  if (!state.nocked && weapon === 'bow' && tick >= e.start + 3) {
    state.nocked = true;
    if (tick < e.start + 8) {
      mix.touch('nock', .314 * (.33 + .67 * shooter.gain), from, 1.08 * rate);
      mix.touch('grip', .205 * shooter.gain, from, .93 * rate, .068);
    }
  }
  if (!state.charged && tick >= e.tick - 8) {
    state.charged = true;
    if (tick < e.tick && e.charged) {
      play('suction', .372, from, 2.44);
      play(e.side ? 'flame' : 'halo', .173, from, 1.13 * rate);
    } else if (tick < e.tick && shooter.gain > .42) {
      play('rush', .119, from, .627 * rate);
      if (hero === 'P13' || hero === 'K13') {
        const flecks = e.sequence % 3 === 1 ? 'grip' : e.side ? 'embers' : 'frostChips';
        play(flecks, .173 * shooter.gain, from, rate * (.88 + .18 * Math.sin(e.start * 3.91)), .022);
      } else if (e.sequence % 2 === 0) play(e.side ? 'ore' : 'glass', .077, from, 1.32 * rate);
    }
  }
  if (!state.fired && tick >= e.tick) {
    state.fired = true;
    if (tick < e.impact) release(mix, hero, from, to, rate, e, shooter.gain);
  }
  if (e.defense && !state.braced && tick >= e.impact - 5 && tick < e.impact) {
    state.braced = true;
    const dir = e.start % 2 ? 1 : -1;
    mix.touch('silk', .385 * target.gain, to, 1.22 / rate)?.bend(to + dir * .42, .83, .32);
    if (e.defense === 'block') play('wheel', .185, to, 1.57 / rate);
    else mix.touch('grip', .329 * target.gain, to, 1.32 / rate);
  }
  flight(mix, state, e, tick, locate, hero, rate, field);
  if (tick < e.impact || e.kind === 'pending' || state.landed) return;
  hush(state);
  state.landed = true;
  if (tick < e.impact + 7) land(mix, e, weapon, from, to, rate, target.gain);
}

// The armor rig lifts opposing heels on opposite half-cycles. Sample
// only these two poses, even with the entire army marching behind them.
function approach(mix, footsteps, ids, tick, locate, field) {
  for (const [side, id] of ids.entries()) {
    const rig = field?.actors?.[id];
    if (!rig?.pose.speed) continue;
    const { x, z, speed } = rig.pose;
    const phase = ((tick - 1) * DT + rig.seed * 6.089) * (rig.unit.weapon === 'mace' ? 7.5 : 9.58);
    const plant = Math.floor(phase / Math.PI + .5);
    if (plant === footsteps[side]) continue;
    footsteps[side] = plant;
    const p = locate(x, z), rate = (side ? .88 : 1.07) + .15 * Math.sin(plant);
    const level = Math.min(speed, 1) * p.gain * limit(34 / field.distance, .22);
    mix.touch('plant', .376 * level, p.pan, rate);
    mix.touch(plant % 2 ? 'mail' : 'silk', .273 * level, p.pan, .91 * rate, .051);
  }
}

// Follow the hips, shoulder, weapon and victor in simulation time.
// An interruption or a camera seek cannot queue a later fall.
function aftermath(mix, duel, age, previous, field, locate) {
  const { winner, ids } = duel;
  if (winner == null) return;
  function at(side) {
    const p = field?.actors?.[ids[side]]?.pose;
    return p ? locate(p.x, p.z).pan : side ? .4 : -.4;
  }
  const enters = start => previous < start && age >= start && age < start + .23;
  if (enters(.27)) {
    const x = at(1 - winner);
    mix.touch('silk', .34, x, .67);
    mix.touch('grip', .231, x, .71);
  }
  if (enters(.746)) {
    const x = at(1 - winner);
    mix.clash('cuirass', .52, x, .62);
    mix.touch('plant', .39, x, .58);
    mix.clash('mail', .345, x, .71, .071);
    mix.touch('grit', .29, x, .76, .152);
  }
  if (enters(1.29)) {
    const x = at(winner);
    mix.touch('exhale', .42, x, winner ? .88 : 1.03);
    mix.touch('silk', .197, x, .69, .076);
  }
  if (enters(2.11)) {
    mix.touch('grip', .223, at(winner), .73);
    mix.clash('mail', .174, at(winner), .837, .065);
  }
  if (enters(3.36)) mix.clash('rush', .253, at(winner), .42)?.bend(0, .69, .61);
}

export function exchanges(mix, roster, announce) {
  const events = new Map();
  const footsteps = [];
  let start = -1, contact, finished, named, parried, beat, lastAge;
  function finishFlight(id, state) {
    hush(state);
    events.delete(id);
  }
  return (duel, tick, locate, field) => {
    const fresh = duel && duel.start !== start;
    for (const [id, state] of events) {
      if (!duel || fresh || tick > state.impact + 24)
        finishFlight(id, state);
    }
    if (!duel || tick < duel.start || (duel.end && (tick - duel.end) * DT > 3.85)) return 0;
    const { ids } = duel;
    if (fresh) {
      start = duel.start;
      contact = finished = parried = false;
      footsteps.length = 0;
      beat = lastAge = -1;
      named = roster[ids[0]].hero === 'P13' && roster[ids[1]].hero === 'K13';
      if (tick - start < 12) {
        if (named) announce('challenge');
        mix.clash('conch', .234, -.12, .88);
        mix.clash('shock', .247, .064, .94);
        mix.clash('mail', .196, .31, .77, .397);
        mix.clash('rush', .275, -.68, .37, .17)?.bend(.72, .59, .72);
      }
    }
    if (!duel.end && !duel.contact) approach(mix, footsteps, ids, tick, locate, field);
    if (duel.contact && !contact && tick >= duel.contact) {
      contact = true;
      if (tick - duel.contact < 7) {
        mix.clash('stone', .253, -.41, .68);
        mix.clash('mail', .261, .37, .92, .058);
      }
    }
    for (const e of duel.events) {
      const id = e.start * 2 + e.side;
      let state = events.get(id);
      if (e.kind === 'cancelled') {
        if (state) finishFlight(id, state);
        continue;
      }
      if (finished) continue;
      if (!state) {
        state = { impact: e.impact };
        events.set(id, state);
      }
      if (e.charged && !duel.end && tick >= e.start && tick < e.start + 5 && e.start > beat) {
        mix.touch('heartbeat', .31, 0, beat < 0 ? .87 : 1.19);
        beat = e.start + 10;
      }
      exchange(mix, state, e, tick, locate, roster[e.from].hero, field);
      if (named) crossfire(mix.clash, state, e, duel.events, tick, locate);
      if (named && !parried && e.kind === 'block' && e.impact >= start + 100 &&
          tick >= e.impact && tick < e.impact + 7 && !duel.end) {
        parried = true;
        announce('parried', .147);
      }
    }
    if (duel.end && tick >= duel.end) {
      if (!finished) {
        finished = true;
        for (const [id, state] of events) finishFlight(id, state);
        if (duel.winner != null && tick - duel.end < 12) {
          mix.clash('shock', .414, 0, .71);
          mix.clash('plate', .241, duel.winner ? -.24 : .24, .49, .087);
          if (named) announce(duel.winner ? 'karnaWins' : 'arjunaWins', .286);
        }
      }
      if (duel.winner == null) return 0;
      const age = (tick - duel.end) * DT;
      aftermath(mix, duel, age, lastAge, field, locate);
      lastAge = age;
      return limit((3.85 - age) / 2.21);
    }
    return beat < 0 ? .8 : 1;
  };
}
