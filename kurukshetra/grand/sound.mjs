import { mute, say } from '../voice.mjs';
import { byId } from './champions.mjs';
import { exchanges, crossing } from './sound-duel.mjs';
import { studio, limit, outputGain } from './sound-studio.mjs';
import { manifestations } from './sound-powers.mjs';

const variation = n => Math.sin(n * 177.131 + .34);
const contact = kind => kind === 1 || kind === 5 || kind === 8;
const aircraft = kind => kind === 2 || kind === 7 || kind === 9 || kind === 11 || kind === 13;

// Anchor the listener to the look-at point. At map scale an entire front
// fits in either ear. At ground level distant formations stay behind the
// featured combatant, even if it is audible across a camera cut.
function listener(field) {
  const { center, yaw, distance, camera } = field;
  const x = Math.cos(yaw), z = Math.sin(yaw);
  const frame = distance * camera.aspect * Math.tan(camera.fov * Math.PI / 360);
  const width = Math.max(4, frame);
  const close = Math.max(1.03, frame);
  const depth = Math.max(7, .69 * distance);
  const zoom = 1 / (1 + .007 * distance);
  return (px, pz, detail = false) => {
    const dx = px - center.x, dz = pz - center.z;
    const lateral = x * dx - z * dz;
    const across = lateral / width;
    const back = (z * dx + x * dz) / depth;
    const r = across * across + back * back;
    // Widen only the projected pan of nearby hands and arrows on a tight
    // lens. Their physical distance and the far battlefield stay unchanged.
    const position = detail ? lateral / close : across;
    return { pan: limit(.86 * position, -.89, .89), gain: (.54 + .46 * zoom) / (1 + .68 * r) };
  };
}

// In Cinema let the surroundings recede as the last shot approaches.
// Breath, the heartbeat and the adviser stay close. Reopen on the
// committed damage frame, including an interrupted or deflected shot.
function pressure(frame, tick) {
  const missile = frame.powers[1];
  if (missile && !missile.cancelled && !missile.count && tick < missile.end)
    return limit((tick - missile.end + 10) / 7);
  let amount = 0;
  for (const e of frame.duel?.events ?? []) {
    if (e.melee || e.kind !== 'pending' || tick < e.tick || tick >= e.impact) continue;
    const flight = (tick - e.tick) / (e.impact - e.tick);
    if (e.decisive) amount = Math.max(amount, .98 * limit(1.42 * flight));
    else if (e.defense === 'block') amount = Math.max(amount, .75 * limit(2 * flight - .72));
    else if (e.charged) amount = Math.max(amount, .58 * flight);
    if (flight > .21 && flight < .5 && frame.duel.slots.every(slot => slot === 0) &&
        crossing(e, frame.duel.events))
      amount = Math.max(amount, .76 * limit(4.6 * (flight - .21)));
  }
  return amount;
}

function volley(mix, unit, shot, locate, tick) {
  const { hero, kind, side } = unit;
  const from = locate(.01 * shot[0], .01 * shot[1]);
  const to = locate(.01 * shot[2], .01 * shot[3]);
  const level = Math.max(from.gain, to.gain);
  const strike = level < .24 ? mix.distant : hero ? mix.hero : mix.close;
  const space = hero ? .145 + .84 * level : .073 + .78 * level;
  const pitch = 1 + .13 * variation(tick + unit.id);
  const hit = (sample, gain, rate, delay, take) =>
    strike(sample, space * gain, to.pan, pitch * rate, delay, take);
  const shoot = (sample, gain, rate, take) =>
    strike(sample, space * gain, from.pan, pitch * rate, 0, take);
  const weapon = hero && byId[hero].weapon;
  if (weapon === 'sword') {
    shoot('cut', .28, 1.16)?.bend(to.pan, .81, .15);
    hit('plate', .217, .94, .104);
    hit('mail', .18, .88, .133);
  } else if (contact(kind) || weapon === 'mace') {
    const heavy = hero || kind === 8;
    shoot('rush', heavy ? .222 : .125, heavy ? .81 : 1.51)?.bend(to.pan, .85, .137);
    hit(heavy ? 'maul' : 'stone', heavy ? .327 : .193, heavy ? .74 : 1.14, .08);
    hit('strike', heavy ? .24 : .21, side ? .88 : 1.12, .094, 'steel');
    if (hero) hit(side ? 'plate' : 'fracture', .237, .79, .114);
  } else if (kind === 4 || kind === 7 || kind === 9) {
    shoot(side ? 'blast' : 'flare', .334, .96, side ? 'ordnance' : 'horizon');
    hit('blast', .303, .93, .114);
    if (kind === 4 && side) hit('maul', .23, .87, .186);
  } else if (aircraft(kind)) {
    shoot('flare', .197, .987, side ? 'rend' : 'prism');
    hit('stone', .206, .846, .084);
  } else {
    shoot('shaft', .214, 1.09);
    shoot('shaftPass', .134, 1.53)?.bend(to.pan, 1.04, .124);
    if (hero) shoot(side ? 'lance' : 'flare', .167, 1.17);
    hit('grit', .212, .94, .089);
  }
}

function front(mix, roster) {
  const air = mix.loop('drive');
  const wind = mix.loop('wind', mix.ranks);
  const march = mix.loop('ranks');
  const clash = mix.loop('front');
  const next = new Map();
  let tension = 0, stamp = 0;
  function admit(key, interval) {
    const now = mix.ctx.currentTime;
    if (now < next.get(key)) return false;
    next.set(key, now + interval);
    return true;
  }
  return function draw(feed, frame, since, field, locate) {
    const { live, steering, t } = frame;
    const now = mix.ctx.currentTime;
    const zoom = 1 / (1 + .013 * field.distance);
    let feet = 0, lift = 0, bearing = 0, nearest, overhead;
    // Rotate a bounded sample with the front and always follow the subject.
    // Accessing frame.units here would expand the full 150,000-row army.
    const stride = Math.max(1, Math.ceil(live.size / 384));
    for (let i = -1; i < live.size; i = i < 0 ? (113 * t) % stride : i + stride) {
      const id = i < 0 ? field.focalActor : live.details[i * 4];
      if (!id) continue;
      const actor = steering.sample(id);
      if (!actor || actor.speed < .11) continue;
      const unit = roster[id], flying = aircraft(unit.kind);
      const p = locate(actor.x, actor.z);
      if (flying) {
        lift += actor.speed;
        bearing += actor.speed * p.pan;
        if (p.gain > (overhead?.gain ?? .41)) overhead = { ...p, unit };
      } else {
        feet += actor.speed;
        if (!field.actors[id]?.duelist && p.gain > (nearest?.gain ?? .14)) nearest = { ...p, unit };
      }
    }
    let deaths = 0, shots = 0, wreck;
    const reports = new Map();
    for (let k = Math.max(t - 5, since + 1); k <= t; k++) {
      const wave = k === t ? frame : feed.view.get(k);
      if (!wave) continue;
      shots += wave.shots.length;
      deaths += wave.events.length;
      // Resolve every hero shot, then thin regular volleys before computing
      // camera coordinates. Pick one foreground report per weapon family.
      const stride = Math.max(1, Math.ceil(wave.shots.length / 241));
      for (let j = 0; j < wave.shotIds.length; j++) {
        const id = wave.shotIds[j][0], unit = roster[id];
        const featured = unit.hero || id === field.focalActor;
        if (!featured && (j + k) % stride) continue;
        const shot = wave.shots[j];
        const kind = unit.kind;
        const family = unit.hero || (kind === 4 ? 'siege' : contact(kind) ? 'blade' : kind === 3 ? 'bow' : 'air');
        const score = locate(.01 * shot[0], .01 * shot[1]).gain + Number(!!featured);
        if (score > (reports.get(family)?.score ?? -1)) reports.set(family, { shot, unit, score });
      }
      for (const [type, id, x, z] of wave.events) {
        if (type !== 1) continue;
        const unit = roster[id], p = locate(x, z);
        const large = unit.kind === 4 || unit.kind >= 8;
        const score = unit.hero ? 4 : p.gain * (large ? 1.46 : 1);
        if (!wreck || score > wreck.score) wreck = { score, p, large, unit };
      }
    }
    for (const [key, report] of reports) {
      const interval = { siege: .486, blade: .177, bow: .226, air: .294 }[key] ?? .21;
      if (admit(key, interval * (1 + .35 * variation(t + report.unit.id))))
        volley(mix, report.unit, report.shot, locate, t);
    }
    if (wreck && (wreck.unit.hero || admit('fall', .287))) {
      const { p, large, unit } = wreck;
      if (unit.hero) mix.hero('plate', .317, p.pan, .58);
      const play = p.gain > .31 ? mix.close : mix.distant;
      play(large ? 'blast' : 'maul', .077 + .21 * p.gain, p.pan, .84, .08, large ? 'breakup' : 'tread');
    }
    const gap = Math.max(1, t - since);
    const intensity = Math.sqrt((shots + 4 * deaths) / (131 * gap));
    tension = Math.max(limit(intensity), tension * Math.exp(-(now - stamp) * 1.34));
    stamp = now;
    if (nearest && admit('step', .137 + .033 * variation(t))) {
      const kind = nearest.unit.kind;
      const mass = kind === 8 || kind === 4;
      const p = nearest.pan, level = nearest.gain * (.14 - .084 * tension);
      const rate = (mass ? .71 : 1.22) + .09 * variation(t);
      mix.close('stone', level, p, rate, 0, mass ? 'tread' : 'talon');
      if (mass || kind === 1) mix.close('stone', level * 1.13, p, rate * .77, .069);
    }
    if (overhead && admit('pass', 2.31)) {
      const x = overhead.pan, side = overhead.unit.side ? 1 : -1;
      mix.close('rush', .181 * overhead.gain, x - side * .51, 1.03, 0, side > 0 ? 'burn' : 'wings')
        ?.bend(x + side * .51, .76, 1.21);
    }
    const speed = Math.min(1, 5 * feet * stride / Math.max(1, live.size));
    const liftSpeed = Math.min(1, 9 * lift * stride / Math.max(1, live.size));
    wind.ride(.107 + .019 * Math.cos(now * .77), .42 * Math.sin(now * .46), .87, .32);
    march.ride(.337 * speed * (1 - .39 * tension), 0, .81 + .19 * speed, .153);
    clash.ride(.311 * tension, 0, .87 + .14 * tension, .249);
    air.ride(.115 * liftSpeed, .6 * bearing / (.001 + lift), .73 + .29 * liftSpeed, .284);
    mix.far.frequency.setTargetAtTime(1270 + 2390 * zoom, now, .14);
  };
}

function command(mix, key) {
  const play = mix.command;
  switch (key) {
    case 'start': case 'charge': case 'victory':
      play('conch', .281, -.07, key === 'charge' ? .89 : 1.04);
      play('maul', .26, .09, .78);
      break;
    case 'attack':
      play('rush', .227, .07, 1.09);
      play('strike', .209, -.07, .76, .074);
      break;
    case 'loss': case 'defeat':
      play('shock', .263, 0, .78); play('plate', .156, .06, .54, .127);
      break;
    case 'capture':
      play('shards', .248, .03, 1.322); break;
    case 'hold': case 'cancelPower':
      play('maul', .213, 0, 1.04); break;
    default:
      play('stone', .183, 0, 1.47); play('strike', .124, -.08, 1.17, .048);
  }
}

export function battleSounds(s, openingDuel = false) {
  // Capture identities before the first casualty. Sound can be enabled far
  // into a battle, after the simulation has already compacted its army.
  const roster = [null, ...s.units];
  let mix, powers, army, duels, speaker, enabled = true, playing = false, last = 0, sleep;
  let priorityUntil = 0, follow, announcement;
  const speaking = () => speaker && !speaker.paused && !speaker.ended;
  function speak(key, duringDuel = false) {
    const now = mix.ctx.currentTime;
    if (duringDuel) priorityUntil = now + 4;
    else if (now < priorityUntil && key !== 'victory' && key !== 'defeat') return;
    announcement = follow = null;
    say(key, s.player);
    speaker ??= document.querySelector('#saarthi video');
  }
  function duelLine(key, pause = 0) {
    // Leave the crisp leading edge of the block or final impact uncovered.
    // Keep the same four seconds of dialogue priority after that breath.
    if (!pause) return speak(key, true);
    const at = mix.ctx.currentTime + pause;
    announcement = { at, key };
    priorityUntil = at + 4;
    follow = null;
  }
  function callPower(key) {
    // At normal speed the first divine cast begins before the last word
    // of the general charge. Drop a late report on accelerated playback.
    const now = mix.ctx.currentTime;
    if (speaking() || now < priorityUntil) {
      follow = { key, expires: now + 1.5 };
    } else speak(key);
  }
  function unlock() {
    if (!enabled || document.hidden) return;
    if (!mix) {
      const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Audio) return;
      let ctx;
      try { ctx = new Audio({ latencyHint: 'interactive' }); } catch { return; }
      mix = studio(ctx);
      powers = manifestations(mix, s.player, callPower);
      duels = exchanges(mix, roster, duelLine);
      army = front(mix, roster);
    }
    if (mix.ctx.state !== 'running') mix.ctx.resume().catch(() => {});
  }
  function volume() {
    const on = enabled && !document.hidden;
    clearTimeout(sleep);
    if (on) unlock();
    if (!mix) return;
    const { ctx, main } = mix;
    main.gain.setTargetAtTime(on ? outputGain : 0, ctx.currentTime, .015);
    if (!on) {
      announcement = follow = null;
      priorityUntil = 0;
      mix.stop();
      sleep = setTimeout(() => ctx.suspend().catch(() => {}), 166);
    }
  }
  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });
  document.addEventListener('visibilitychange', volume);
  function set(flag) {
    enabled = flag;
    mute(!flag);
    volume();
  }
  function cue(event) {
    if (!enabled || !mix) return;
    const key = event === 'assault' ? 'attack' : event;
    // Starting and charging can both precede the worker's first snapshot.
    // Give an opening challenge its own conch and a full line of dialogue.
    if ((key === 'charge' || key === 'start') && ((openingDuel && !last) || (s.duel && !s.duel.end))) return;
    command(mix, key);
    if (['start', 'charge', 'move', 'hold', 'rally', 'attack', 'victory', 'defeat'].includes(key))
      speak(key);
  }
  function update(feed, tick, field, running) {
    const t = Math.floor(tick);
    // Autoplay can leave the context suspended for an entire cinematic.
    // Never accumulate clips at time zero to unleash on the next gesture.
    if (!enabled || !mix || document.hidden || mix.ctx.state !== 'running') {
      last = t;
      return;
    }
    const { ctx, world, ranks, powers: divine } = mix;
    const now = ctx.currentTime;
    if (running !== playing) {
      playing = running;
      world.gain.setTargetAtTime(playing ? 1 : 0, now, playing ? .027 : .016);
    }
    if (!playing) return;
    const frame = feed.get(t);
    if (!frame) return;
    const locate = listener(field);
    const focus = duels(frame.duel, tick, locate, field);
    const cast = powers(frame, tick, locate, field);
    const weight = Math.max(focus, cast);
    if (last !== t) army(feed, frame, last, field, locate);
    last = t;
    if (announcement && now >= announcement.at) speak(announcement.key, true);
    if (follow && now > follow.expires) follow = null;
    if (follow && now >= priorityUntil && !speaking()) speak(follow.key);
    const voice = speaking();
    const hush = field.filming ? pressure(frame, tick) : 0;
    const portrait = field.filming ? field.face || 0 : 0;
    mix.horizon.frequency.setTargetAtTime(19800 * .024 ** hush, now, hush ? .038 : .001);
    mix.sky.gain.setTargetAtTime(1 - .77 * hush ** 1.57, now, hush ? .033 : .001);
    ranks.gain.setTargetAtTime((1 - .86 * weight) * (voice ? .39 : .81) * (1 - .68 * portrait), now, .067);
    divine.gain.setTargetAtTime((1 - .78 * focus) * (voice ? .57 : 1), now, .032);
    mix.skirmish.gain.setTargetAtTime((.63 - .47 * cast) * (1 - .73 * portrait), now, .068);
    mix.duel.gain.setTargetAtTime(voice ? .49 : 1, now, .035);
    mix.detail.gain.setTargetAtTime(voice ? .54 : 1, now, .037);
    mix.presence.gain.setTargetAtTime(voice ? -8.5 : 0, now, voice ? .018 : .16);
  }
  return { unlock, set, cue, update, get enabled() { return enabled; } };
}
