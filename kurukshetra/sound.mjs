import { seededNoise } from './src/audio/combat-cues.js';
import { effects } from './src/field/foley.mjs';
import { catalog, rules } from './data.mjs';
import { canMove, visible } from './skills.mjs';

const tau = 2 * Math.PI;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const variation = (v) => Math.sin(v * 153.617 + 17.35);
const leftRight = (value) => clamp(value, -.94, .94);
const center = { pan: 0, strength: 1 };

// Synthesize a small set of attacks once. Their short transients also carry the
// first command and volley while Starfall's longer field recordings decode.
export function transients(ctx) {
  const rate = 32000;
  const noise = seededNoise(0x4b5341, rate * 4);
  let index = 0;
  function bake(seconds, waveform) {
    const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate);
    const samples = buffer.getChannelData(0);
    let bass = 0, mid = 0, air = 0, dc = 0;
    for (let i = 0; i < samples.length; i++) {
      const random = noise[index++ % noise.length];
      bass += .044 * (random - bass);
      dc += .004 * (bass - dc);
      mid += .236 * (random - mid);
      air += .706 * (random - air);
      const value = waveform(i / rate, bass - dc, mid - bass, air - mid);
      samples[i] = Math.tanh(value) * Math.min(1, i / 16, (samples.length - i) / 170);
    }
    return buffer;
  }
  const { sin, exp, abs } = Math;
  const ring = (freq, damping, t) => sin(tau * freq * t) * exp(-t * damping);
  const strike = bake(.48, (t, low, mid, high) =>
    (low + mid * 1.3 + high * .77) * exp(-t * 105)
    + ring(593, 29, t) * .42 + ring(1571, 19, t) * .24 + ring(2561, 25, t) * .12);
  const ore = bake(.58, (t, low, mid, high) =>
    (1.6 * low + mid + high * .5) * exp(-t * 66)
    + ring(1173, 12, t) * .29 + ring(1826, 21, t) * .14
    + (high + .53 * mid) * exp(-abs(t - .086) * 67));
  const stone = bake(.44, (t, low, mid, high) =>
    (low * 2.7 + .72 * mid + high * .28) * exp(-t * 18)
    + .57 * sin(tau * (77 * t + .74 * (1 - exp(-t * 122))) + mid) * exp(-t * 26)
    + (mid + low) * exp(-abs(t - .073) * 74));
  const shaft = bake(.38, (t, low, mid, high) =>
    (mid + high + 2.2 * low) * exp(-t * 104)
    + .39 * sin(tau * (152 * t + 3.3 * (1 - exp(-t * 73))) + mid) * exp(-t * 22)
    + (low * 2.7 + mid * .62 + high * .15) * exp(-abs(t - .102) * 22));
  const rush = bake(.4, (t, low, mid, high) =>
    (1.7 * low + .8 * mid + .42 * high) * exp(-abs(t - .108) * 19));
  const blast = bake(1.8, (t, low, mid, high) => {
    const pressure = sin(tau * (41 * t + 1.62 * (1 - exp(-t * 44))) + 1.6 * low);
    return (2 * mid + high) * exp(-t * 54) + pressure * .84 * exp(-t * 6.2)
      + (4.1 * low + .86 * mid + .27 * high) * exp(-t * 3.58)
      + (mid + high * .47) * Math.max(0, sin(49 * t + 3.74 * sin(t * 14))) ** 8 * exp(-t * 4.5);
  });
  const flare = bake(.91, (t, low, mid, high) => {
    const spin = tau * (101 * t + 24.8 * (1 - exp(-17 * t)));
    return (.39 * sin(spin + mid) + .19 * sin(spin * 1.88) + 2 * low + .63 * mid + .22 * high)
      * exp(-t * 6.5);
  });
  // A single breath through a conch. Pitch settles as the lip buzz catches.
  const conch = bake(1.71, (t, low, mid, high) => {
    const pressure = clamp(t * 6) * clamp((1.45 - t) * 2.1);
    const bore = tau * (163 * t - 2.2 * (1 - exp(-t * 9))) + .48 * sin(t * 16) + .23 * low;
    const buzz = sin(bore) + .65 * sin(2 * bore) + .32 * sin(3 * bore) + .13 * sin(5 * bore);
    return .44 * pressure * buzz + (low + mid * .41 + high * .09) * (pressure + exp(-t * 11));
  });
  const wind = bake(3.66, (t, low, mid) => (1.44 * low + .19 * mid) * (.67 + .21 * sin(t * 3.4)));
  const drive = bake(2, (t, low, mid) =>
    (.9 * low + .28 * mid + .19 * sin(tau * 115 * t + .57 * sin(tau * 2 * t)))
    * (.74 + .16 * sin(tau * 18 * t)));
  return { strike, ore, stone, shaft, rush, blast, flare, conch, wind, drive };
}

function createMixer() {
  const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
  if (!Context) return;
  let ctx;
  try {
    ctx = new Context({ latencyHint: 'interactive' });
  } catch {
    return;
  }
  const samples = transients(ctx);
  const gain = (target, level) => {
    const node = ctx.createGain();
    node.gain.value = level;
    node.connect(target);
    return node;
  };
  const master = gain(ctx.destination, 0);
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -17;
  compressor.knee.value = 11;
  compressor.ratio.value = 5;
  compressor.attack.value = .003;
  compressor.release.value = .19;
  compressor.connect(master);
  const direct = gain(compressor, .86);
  const world = gain(compressor, 1);
  const field = gain(world, 1);
  const powers = gain(field, 1);
  const distant = ctx.createBiquadFilter();
  distant.type = 'lowpass';
  distant.frequency.value = 3040;
  distant.Q.value = -2;
  distant.connect(field);

  // A single stereo impulse for the field. Commands bypass it, so a close
  // melee and the long decay of a barrage leave the interface distinct.
  const space = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, Math.round(1.27 * ctx.sampleRate), ctx.sampleRate);
  for (let i = 0; i < 2; i++) {
    const data = impulse.getChannelData(i);
    const random = seededNoise(0x1987 + i, data.length);
    let tap = 0;
    for (let j = 0; j < data.length; j++) {
      const t = j / ctx.sampleRate;
      tap += .27 * (random[j] - tap);
      data[j] = tap * Math.exp(-t * 5.1) * clamp(37 * (t - .021));
    }
    for (const t of [.042, .093, .151]) data[Math.floor((t + .013 * i) * ctx.sampleRate)] += 2.4;
  }
  space.buffer = impulse;
  field.connect(gain(space, .18));
  space.connect(world);

  // Reserve separate slots for orders and ultimate abilities. A full set of
  // ordinary impacts must leave room for both heroes charging together.
  const combat = new Set(), heroes = new Set(), commands = new Set();
  function play(out, sound, when, level, x, pitch = 1, loop = false) {
    const voices = out === direct ? commands : out === powers ? heroes : combat;
    const limit = voices === commands ? 8 : voices === heroes ? 10 : 32;
    if (!loop && (level < .002 || voices.size >= limit)) return;
    const src = ctx.createBufferSource();
    src.buffer = typeof sound === 'string' ? samples[sound] : sound;
    src.playbackRate.value = pitch;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = leftRight(x);
    stereo.connect(out);
    const amp = gain(stereo, level);
    src.connect(amp);
    src.loop = loop;
    if (!loop) {
      voices.add(src);
      src.onended = () => voices.delete(src);
    }
    src.start(when);
    return { level: amp.gain, pan: stereo.pan, rate: src.playbackRate };
  }
  const { fx, report } = effects(ctx, play);
  const wind = [-1, 1].map((s) => play(field, 'wind', 0, 0, .79 * s, .84 + .101 * s, true));
  const drone = play(field, 'drive', 0, 0, 0, .74, true);
  const descent = play(field, 'drive', 0, 0, 0, .37, true);
  function at(point, sound, volume, pitch = 1, delay = 0, take, bus) {
    const out = bus ?? (point.strength < .45 ? distant : field);
    const when = ctx.currentTime + delay;
    const amount = point.strength * volume;
    return take
      ? fx(out, take, sound, when, amount, point.pan, pitch)
      : play(out, sound, when, amount, point.pan, pitch);
  }
  let enabled = false, sleep;
  function set(flag) {
    enabled = flag;
    clearTimeout(sleep);
    const open = enabled && !globalThis.document?.hidden;
    if (open && ctx.state !== 'running') ctx.resume().catch(() => {});
    const now = ctx.currentTime;
    master.gain.setTargetAtTime(open ? .73 : 0, now, .015);
    if (!open) {
      sleep = setTimeout(() => ctx.suspend().catch(() => {}), 168);
      for (const group of [combat, heroes, commands]) {
        for (const source of group) source.stop(now + .072);
        group.clear();
      }
      for (const loop of [...wind, drone, descent]) loop.level.setTargetAtTime(0, now, .014);
    }
  }
  globalThis.document?.addEventListener('visibilitychange', () => set(enabled));
  return { ctx, direct, world, powers, at, report, wind, drone, descent, set };
}

// The listener rests on the ground under the center of the lens. This uses
// the same camera transform as the battlefield, including rotated overviews.
function listener(camera) {
  if (!camera) return () => center;
  camera.updateMatrixWorld();
  const m = camera.matrixWorld.elements;
  const distance = Math.abs(m[13]) / Math.max(.16, Math.abs(m[9]));
  const x = m[12] - m[8] * distance, z = m[14] - m[10] * distance;
  const radius = Math.max(3, distance * Math.tan(camera.fov * Math.PI / 360) / camera.zoom);
  const width = radius * camera.aspect;
  const height = radius / Math.max(.46, Math.abs(m[9]));
  const zoom = clamp(1.36 - distance * .019, .49, 1.19);
  return (u) => {
    const dx = u.x - x, dz = u.z - z;
    const across = (dx * m[0] + dz * m[2]) / width;
    const away = (dz * m[0] - dx * m[2]) / height;
    const r2 = across * across + away * away;
    return { pan: leftRight(.84 * across), strength: zoom * clamp(1 - .19 * r2) / (1 + .81 * r2) };
  };
}

function command(mix, key) {
  const hit = (sound, volume, pitch, delay = 0, pan = 0, take) =>
    mix.at({ ...center, pan }, sound, volume, pitch, delay, take, mix.direct);
  switch (key) {
    case 'move': case 'rally':
      hit('stone', .18, 1.58); hit('strike', .102, 1.29, .036); break;
    case 'attack': case 'assault':
      hit('rush', .18, 1.56); hit('strike', .203, .88, .039); break;
    case 'hold': case 'stop': case 'cancel': case 'cancelSkill':
      hit('stone', .24, .85); break;
    case 'gather': case 'ore':
      hit('ore', .197, 1.17); hit('stone', .095, 1.44, .043); break;
    case 'build': case 'train': case 'research':
      hit('stone', .18, 1.14); hit('strike', .133, .72, .087); break;
    case 'skill': case 'hero':
      hit('flare', .208, 1.07); hit('ore', .13, .79, .016); break;
    case 'start': case 'charge': case 'victory':
      hit('conch', .186, key === 'charge' ? .94 : 1.03); hit('stone', .24, .64); break;
    case 'defeat':
      hit('blast', .216, .71); hit('strike', .115, .51, .209); break;
    case 'impact':
      hit('stone', .344, .88); hit('strike', .26, .64, .021, .09, 'steel'); break;
    case 'ultimate':
      hit('flare', .22, .61, 0, 0, 'horizon'); hit('rush', .114, .46, .042); break;
    case 'siege': case 'blast':
      hit('blast', .42, .82, 0, -.13, key === 'siege' ? 'ordnance' : 'breakup');
      hit('blast', .32, .734, .094, .17);
      break;
    default:
      hit('strike', .086, 1.53);
  }
}

// Weapon travel and the inter-hit interval match the traces in fx.mjs.
// Schedule the impact with the launch so one audio frame can span several
// simulation ticks without losing a short projectile or a same-tick kill.
function volley(mix, shot, tick, speed) {
  const { unit, from, to, distance } = shot;
  const { base } = catalog[unit.code];
  const melee = base.reach <= rules.combat.geometry.melee_max_range_tiles;
  const siege = base.min > 0;
  const missile = base.target === 'A' || unit.code === 'K10';
  const heavy = siege || base.supply >= 4;
  const time = (melee ? .13 : Math.min(.329, .061 + distance * (missile ? .036 : .021))) / speed;
  const interval = .052 / speed;
  const pitch = 1 + .091 * variation(tick + 31 * unit.id);
  const launch = (sound, level, rate, take, delay = 0) =>
    mix.at(from, sound, level, rate * pitch, delay, take);
  const impact = (sound, level, rate, take, delay = 0) =>
    mix.at(to, sound, level, rate * pitch, time + delay, take);
  const sweep = (sound, level, rate) => {
    const pass = mix.at({ ...from, strength: Math.max(from.strength, to.strength) }, sound, level, rate);
    const now = mix.ctx.currentTime;
    pass?.pan.setValueAtTime(from.pan, now).linearRampToValueAtTime(to.pan, now + time);
    pass?.rate.setValueAtTime(rate, now).linearRampToValueAtTime(.82 * rate, now + time);
  };
  if (melee) {
    sweep('rush', heavy ? .224 : .132, 1.13);
    impact('stone', heavy ? .37 : .158, heavy ? .64 : 1.03);
    impact('strike', heavy ? .263 : .19, heavy ? .71 : 1.13, heavy ? 'tread' : 'steel', .014);
    if (base.hits > 1) impact('strike', .124, 1.36, null, interval);
  } else if (siege) {
    const rail = unit.code === 'P10';
    launch(rail ? 'flare' : 'blast', .32, .83, rail ? 'horizon' : 'ordnance');
    launch(mix.report(rail ? 2 : 0, 4) ?? 'stone', .157, .94);
    sweep('rush', .23, .108 / time);
    impact('blast', .367, .93);
    if (base.hits > 1) {
      launch('stone', .271, .69, null, interval);
      impact('blast', .207, 1.24, 'breakup', interval);
    }
  } else if (missile || base.air) {
    const flak = unit.code === 'K06';
    launch(mix.report(flak ? 0 : 2, missile ? 7 : 2) ?? 'flare', .205, .94);
    for (let i = 0; i < base.hits; i++) {
      launch('shaft', .121, 1.03 + .067 * i, flak ? 'riveter' : 'prism', i * interval);
    }
    sweep('rush', .147, .69);
    impact('blast', heavy ? .278 : .195, heavy ? 1.06 : 1.41);
  } else {
    // Let the snap of a bowstring cross the stereo field with its arrow.
    launch('shaft', .205, 1.05);
    sweep('rush', .115, 1.13);
    if (unit.hero || base.tag === 'X') launch('flare', .199, 1.06, unit.side ? 'rend' : 'shear');
    for (let i = 0; i < base.hits; i++) impact('strike', .149, 1.28 - .091 * i, 'steel', i * interval);
  }
}

function ability(mix, fx, point) {
  const { phase, code, side } = fx;
  const bus = code.endsWith('17') ? mix.powers : undefined;
  const layer = (name, level, rate, delay, take) => mix.at(point, name, level, rate, delay, take, bus);
  if (code === 'K17') {
    if (phase === 'zone') {
      layer('conch', .191, .72);
      layer('flare', .25, .63, 0, 'horizon');
    } else {
      layer('blast', .53, .76);
      layer('blast', .39, .77, .067, 'ordnance');
      layer('blast', .245, .69, .222, 'breakup');
    }
  } else if (code === 'P17') {
    if (phase === 'zone') layer('conch', .246, 1.09);
    layer('flare', .301, .703, .019, phase === 'pulse' ? 'shear' : 'open');
    layer('blast', .273, .769, .075);
  } else if (phase === 'impact') {
    if (code === 'P14' || code === 'K09' || code === 'P12') {
      layer('blast', .34, .86);
      layer('stone', .237, .74, .058, 'driver');
    } else if (code === 'P13' || code === 'K15') {
      for (let i = 0; i < 3; i++) layer('shaft', .127, 1 + .13 * i, i * .038);
      layer('strike', .166, 1.06, .137, 'steel');
    } else layer('strike', .215, .87, .014, side ? 'steel' : 'crystal');
  } else if (phase === 'dash') {
    layer('rush', .236, .79);
    layer('stone', .117, .846, .114, 'tread');
  } else if (phase === 'beam' || phase === 'zone') {
    layer('flare', .224, side ? .79 : .983, 0, side ? 'rend' : 'veil');
    layer('ore', .121, .714, .08);
  } else if (phase === 'cast') {
    layer('flare', .163, 1.14, 0, side ? 'spit' : 'prism');
  }
}

let mixer;
let owner;

export function battleAudio(initial) {
  const session = {};
  const timers = new Map(), tracks = new WeakMap(), heard = new WeakSet();
  let previous = initial, lastTick = -1, playing = true, lastMix = -1, energy = 0;
  let flight = 0, bearing = 0, speed = 1;
  function set(on) {
    if (!on && owner !== session) return;
    if (on) {
      mixer ??= createMixer();
      if (!mixer) return;
      if (owner !== session) {
        timers.clear();
        mixer.world.gain.setTargetAtTime(playing ? 1 : 0, mixer.ctx.currentTime, .02);
      }
    }
    owner = on ? session : null;
    mixer.set(on);
  }
  const active = () => owner === session && !globalThis.document?.hidden;
  function admit(kind, duration) {
    const now = mixer.ctx.currentTime;
    if (now < timers.get(kind)) return false;
    timers.set(kind, now + duration);
    return true;
  }
  function cue(event) {
    if (!active()) return;
    const kind = typeof event === 'string' ? event : event.type;
    if (admit('ui/' + kind, .072)) command(mixer, kind);
  }

  function tick(s, camera) {
    // A resumed battle steps before its first frame reopens the world bus.
    if (!active() || (s === previous && s.tick === lastTick)) return;
    if (previous !== s || s.tick < lastTick) {
      timers.clear();
      energy = 0;
    }
    previous = s;
    lastTick = s.tick;
    const hear = listener(camera);
    const known = (u) => s.spectator || s.ai === 'both' || visible(s, u);
    const actors = new Map();
    const shots = new Map();
    let foot, pass, work, arrival, wreck;
    flight = bearing = 0;

    // Cadence follows distance travelled. A halted formation, a paused
    // builder and a pan over an idle base produce no spurious contacts.
    for (const u of s.units) {
      actors.set(u.id, u);
      if (u.structure) continue;
      const old = tracks.get(u) ?? { x: u.x, z: u.z, stride: u.id * .157, phase: 0 };
      const dx = u.x - old.x, dz = u.z - old.z;
      old.x = u.x;
      old.z = u.z;
      tracks.set(u, old);
      const p = hear(u);
      if (p.strength < .068 || !known(u)) continue;
      const distance = Math.hypot(dx, dz);
      const moving = distance > .009;
      if (u.air) {
        const power = p.strength * (moving ? .54 : .092);
        flight += power;
        bearing += p.pan * power;
        if (moving && p.strength > (pass?.p.strength ?? .47)) {
          const prior = hear({ x: u.x - dx * 8, z: u.z - dz * 8 });
          pass = { p, sweep: clamp((p.pan - prior.pan) * 3.4, -.76, .76), code: u.code };
        }
      } else if (moving) {
        const type = +u.code.slice(1);
        const heavy = type === 6 || type === 9 || type === 10;
        const previousStride = old.stride;
        old.stride += distance / (heavy ? .94 : type === 4 ? .683 : .631);
        const score = p.strength * (heavy ? 1.32 : 1);
        if (Math.floor(old.stride) !== Math.floor(previousStride) && score > (foot?.score ?? .19)) {
          foot = { p, score, type, heavy, id: u.id };
        }
      }
      const phase = u.order?.phase;
      if (u.worker && (phase === 'extract' || phase === 'build') && canMove(s, u)) {
        const stroke = Math.floor(1.78 * s.time + .41 * u.id);
        if (stroke !== old.phase && p.strength > (work?.p.strength ?? .12)) {
          work = { p, phase, id: u.id };
        }
        old.phase = stroke;
      }
    }
    const { at } = mixer;
    if (s.winner != null) cue(s.winner === s.player ? 'victory' : 'defeat');
    for (const e of s.events) {
      // A combatant removed by this volley still owns its launch or strike.
      if (e.type === 'death') actors.set(e.id, e);
      if (e.type === 'win' || e.x == null || !known(e)) continue;
      const p = hear(e);
      if (e.type === 'underAttack' && e.side === s.player && admit('alert', 1.6)) {
        at(center, 'strike', .18, .637, 0, null, mixer.direct);
        at(center, 'stone', .21, .83, .086, null, mixer.direct);
      }
      if (p.strength < .07) continue;
      const data = catalog[e.code]?.base;
      if (e.type === 'death') {
        const large = !data || data.supply >= 4 || data.tag === 'X';
        const score = p.strength * (large ? 1.8 : 1);
        if (score > (wreck?.score ?? 0)) wreck = { p, score, large };
      } else if (e.side === s.player && s.tick > 0 &&
          (e.type === 'tier' || e.type === 'build' || (e.type === 'spawn' && data))) {
        const major = e.type !== 'spawn' || data.tag === 'X';
        const score = p.strength * (major ? 2 : 1);
        if (score > (arrival?.score ?? 0)) arrival = { p, score, major };
      }
    }

    // Budget by wall-clock time, per side and weapon family. A formation of
    // archers can't bury the opposite army's mortar report or a hero cast.
    let strength = 0;
    for (const [a, b] of s.shots) {
      const unit = actors.get(a), target = actors.get(b);
      if (!unit || !target || !known(unit) || !known(target)) continue;
      const base = catalog[unit.code]?.base;
      if (!base) continue;
      const from = hear(unit), to = hear(target);
      const level = Math.max(from.strength, to.strength);
      if (level < .066) continue;
      const family = base.min > 0 ? 'siege' : base.reach <= rules.combat.geometry.melee_max_range_tiles
        ? 'blade' : base.target === 'A' || base.air ? 'aerial' : 'arrow';
      const key = family + unit.side;
      const score = level * (base.tag === 'X' ? 1.43 : 1 + .083 * variation(s.tick + a));
      strength += level;
      if (score > (shots.get(key)?.score ?? 0)) {
        shots.set(key, { unit, from, to, family, score, distance: Math.hypot(unit.x - target.x, unit.z - target.z) });
      }
    }
    energy = Math.max(energy, clamp(.31 * Math.sqrt(strength) + (wreck ? .32 : 0)));
    for (const fx of s.skillFX) {
      if (heard.has(fx)) continue;
      heard.add(fx);
      if (s.time - fx.start > .12 || (fx.code !== 'K17' && !known(fx))) continue;
      const point = hear(fx);
      const ultimate = fx.code.endsWith('17');
      if (fx.code === 'K17') point.strength = Math.max(.5, point.strength);
      if (point.strength < .07 || !admit('power/' + (ultimate ? fx.code : fx.phase), .176)) continue;
      ability(mixer, fx, point);
    }
    if (wreck && admit('wreck', wreck.large ? .384 : .214)) {
      at(wreck.p, 'blast', wreck.large ? .39 : .188, wreck.large ? .87 : 1.22, .05, 'breakup');
      if (wreck.large) at(wreck.p, 'blast', .272, .8, .099);
    }
    for (const [key, shot] of shots) {
      const interval = { siege: .39, blade: .151, arrow: .139, aerial: .209 }[shot.family];
      if (admit(key, interval + .03 * variation(s.tick + shot.unit.id))) volley(mixer, shot, s.tick, speed);
    }
    if (arrival && admit('arrival', .721)) {
      at(arrival.p, 'stone', .161, 1.161, 0, 'start');
      if (arrival.major) at(arrival.p, 'ore', .118, .831, .119);
    }
    const room = 1 - .68 * energy;
    if (foot && admit('foot', .119)) {
      const pitch = (foot.heavy ? .738 : 1.167) + .099 * variation(foot.id + s.tick);
      at(foot.p, 'stone', room * (foot.heavy ? .152 : .096), pitch, 0,
        foot.heavy || foot.type === 1 ? 'tread' : 'talon');
      if (foot.type === 4) at(foot.p, 'stone', room * .097, 1.14, .069);
    }
    if (work && admit('work', .338)) {
      const mine = work.phase === 'extract';
      const pitch = .91 + .19 * variation(work.id + s.tick);
      at(work.p, 'stone', room * .112, pitch, 0, mine ? 'steel' : 'tread');
      at(work.p, mine ? 'ore' : 'strike', room * .109, 1.18 * pitch, .041);
    }
    if (pass && admit('pass', 2.32)) {
      const activePass = at(pass.p, 'rush', room * .225, .918, 0, pass.code === 'P07' ? 'wings' : 'burn');
      const now = mixer.ctx.currentTime;
      activePass?.pan.setValueAtTime(leftRight(pass.p.pan - pass.sweep), now)
        .linearRampToValueAtTime(leftRight(pass.p.pan + pass.sweep), now + .91);
      activePass?.rate.setValueAtTime(.918, now).linearRampToValueAtTime(.732, now + .92);
    }
  }

  function frame(s, camera, running, rate = 1) {
    if (!active()) return;
    speed = rate;
    const { ctx, world, wind, drone, descent } = mixer;
    const now = ctx.currentTime;
    if (playing !== !!running) {
      playing = !!running;
      world.gain.setTargetAtTime(playing ? 1 : 0, now, playing ? .062 : .018);
      lastMix = -1;
    }
    if (!playing || now - lastMix < .06) return;
    energy *= Math.exp(-(now - lastMix) / 1.29);
    lastMix = now;
    for (let i = 0; i < wind.length; i++) {
      const air = .069 + .022 * Math.cos(now * (.821 + i * .17) + i * 2);
      wind[i].level.setTargetAtTime(air * (1 - .56 * energy), now, .29);
    }
    drone.pan.setTargetAtTime(bearing / (.001 + flight), now, .29);
    drone.level.setTargetAtTime(.114 * clamp(flight) * (1 - .59 * energy), now, .24);
    // Track the live telegraph instead of scheduling a four-second blast.
    // Interrupting Ashwatthama stops the descent and cannot leave a ghost hit.
    const warning = s?.skillFX?.find((fx) => fx.code === 'K17' && fx.phase === 'zone');
    if (warning) {
      const age = clamp((s.time - warning.start) / (warning.end - warning.start));
      descent.pan.setTargetAtTime(listener(camera)(warning).pan, now, .111);
      descent.rate.setTargetAtTime(.57 + 1.82 * age * age, now, .08);
      descent.level.setTargetAtTime(.091 + .36 * age ** 3, now, .086);
    } else descent.level.setTargetAtTime(0, now, .046);
  }
  return { set, cue, tick, frame };
}
