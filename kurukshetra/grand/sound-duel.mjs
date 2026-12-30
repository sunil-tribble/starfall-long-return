import { byId } from './champions.mjs';
import { limit } from './sound-studio.mjs';

// The camera can follow the archer, the projectile, or the defender in
// successive frames. Pan the fletching in that frame's reference system.
function flight(mix, state, e, tick, from, to, rate, field) {
  if (e.melee || tick < e.tick || tick >= e.impact) return;
  const position = (tick - e.tick) / (e.impact - e.tick);
  const x = e.x + (e.tx - e.x) * position;
  const z = e.z + (e.tz - e.z) * position;
  const pan = from + (to - from) * position;
  // Listen for the tip under the lens. A wide shot gets only the feather
  // rustle, and the answering arrow should not whistle under a close-up.
  const tracking = field?.focalActor === e.from && field.distance < 6
    ? limit(1 - Math.hypot(field.center.x - x, field.center.z - z) * .56) : 0;
  const variation = Math.sin(e.start * 3.47 + e.side);
  const peak = Math.sin(Math.PI * position) ** (2.4 + variation * 1.13);
  const pitch = rate * (1.09 + .23 * variation - (.37 + .14 * variation) * position);
  state.air ??= mix.loop(variation > .12 ? 'feathers' : 'wake', mix.duel);
  state.air.ride(.018 + (.103 + .04 * variation) * peak, pan, pitch, .024);
  if (tracking > 0 && peak > .18) state.whistle ??= mix.loop('flight', mix.duel);
  state.whistle?.ride(.216 * tracking * peak, pan, pitch * 1.15, .026);
}

function hush(state) {
  state.air?.fade();
  state.whistle?.fade();
  state.air = state.whistle = null;
}

function drawWeapon(play, weapon, x, rate) {
  play('mail', .232, x, .84 * rate);
  if (weapon === 'bow') {
    play('nock', .274, x, 1.08 * rate);
    play('flex', .178, x, .97 * rate, .062);
  } else {
    play('stone', .253, x, .83 * rate);
    play(weapon === 'sword' ? 'plate' : 'rush', .16, x, .59 * rate, .096);
  }
}

function release(play, weapon, from, to, rate, e, near) {
  if (weapon === 'bow') {
    const variant = Math.sin(e.start * 7.14 + e.side);
    const level = (.48 + .52 * near) * (.94 + .18 * variant);
    play('bow', .43 * level, from, rate * (1 + .14 * variant));
    play(variant < -.3 ? 'nock' : 'mail', .28 * level, from, rate * 1.21, .006);
    if (variant > .48) play('shaft', .164 * level, from, .87 * rate, .023);
  } else {
    const melee = weapon === 'mace' || weapon === 'sword';
    play(weapon === 'mace' ? 'rush' : 'cut', .48, from, .95 * rate)
      ?.bend(to, .7 * rate, melee ? .15 : .46);
    play(melee ? 'stone' : 'flare', .227, from, .82 * rate);
  }
}

function land(play, e, weapon, from, to, rate) {
  const sign = from > to ? 1 : -1;
  if (e.kind === 'evade') {
    play('shaftPass', .35, to, 1.17 * rate)?.bend(to - sign * .75, .63, .32);
    play('grit', .173, to, .91 * rate, .079);
  } else if (e.kind === 'block') {
    play('plate', .42, to, .814 * rate);
    play('maul', .289, to, .91 * rate);
    play('ricochet', .221, to, rate, .099)?.bend(to + sign * .86, .71 * rate, .294);
    play('shards', .19, to, 1.317 * rate, .12);
  } else if (e.kind === 'hit') {
    const force = limit(.73 + e.damage / 137, .73, 1.36);
    const heavy = weapon === 'mace';
    play(heavy ? 'maul' : 'pierce', .39 * force, to, .89 * rate);
    play('strike', .216, to, .82 * rate, .008, 'steel');
    play('shock', .198 * force, to * .52, 1.33 * rate, .018);
    play(heavy ? 'rubble' : 'mail', .263, to, .817 * rate, .071);
  }
}

function exchange(mix, state, e, tick, locate, hero, field) {
  const { weapon } = byId[hero];
  const shooter = locate(e.x, e.z);
  const from = shooter.pan * .84, to = locate(e.tx, e.tz).pan * .84;
  const rate = (e.side ? .869 : 1.121) + .064 * Math.sin(e.start * 193.71);
  const play = mix.clash;
  // Each committed snapshot contains the entire recent exchange, rebuilt
  // in the worker. A camera cut or a paused frame must not replay a stage.
  if (!state.drawn && tick >= e.start) {
    state.drawn = true;
    if (tick < e.start + 6) drawWeapon(play, weapon, from, rate);
  }
  if (!state.charged && tick >= e.tick - 8) {
    state.charged = true;
    if (tick < e.tick && shooter.gain > .42) {
      play('rush', .138, from, .627 * rate);
      play(e.side ? 'ore' : 'glass', .077, from, 1.32 * rate);
    }
  }
  if (!state.fired && tick >= e.tick) {
    state.fired = true;
    if (tick < e.impact) release(play, weapon, from, to, rate, e, shooter.gain);
  }
  flight(mix, state, e, tick, from, to, rate, field);
  if (tick < e.impact || e.kind === 'pending' || state.landed) return;
  hush(state);
  state.landed = true;
  if (tick < e.impact + 7) land(play, e, weapon, from, to, rate);
}

export function exchanges(mix, roster, announce) {
  const events = new Map();
  let start = -1, contact, finished, named, parried;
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
    if (!duel || tick < duel.start || (duel.end && tick > duel.end + 32)) return 0;
    const { ids } = duel;
    if (fresh) {
      start = duel.start;
      contact = finished = parried = false;
      named = roster[ids[0]].hero === 'P13' && roster[ids[1]].hero === 'K13';
      if (tick - start < 12) {
        if (named) announce('challenge');
        mix.clash('conch', .234, -.12, .88);
        mix.clash('shock', .247, .064, .94);
        mix.clash('mail', .196, .31, .77, .397);
      }
    }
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
      exchange(mix, state, e, tick, locate, roster[e.from].hero, field);
      if (named && !parried && e.kind === 'block' && e.impact >= start + 100 &&
          tick >= e.impact && tick < e.impact + 7 && !duel.end) {
        parried = true;
        announce('parried');
      }
    }
    if (duel.end && tick >= duel.end) {
      if (!finished) {
        finished = true;
        for (const [id, state] of events) finishFlight(id, state);
        if (duel.winner != null && tick - duel.end < 12) {
          mix.clash('shock', .364, 0, .71);
          mix.clash('mail', .324, duel.winner ? -.34 : .34, .59, .194);
          if (named) announce(duel.winner ? 'karnaWins' : 'arjunaWins');
        }
      }
      return limit(1 - (tick - duel.end) / 32);
    }
    return .8;
  };
}
