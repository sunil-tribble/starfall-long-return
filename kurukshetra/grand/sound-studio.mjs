import { seededNoise } from '../src/audio/combat-cues.js';
import { effects } from '../src/field/foley.mjs';
import { transients } from '../sound.mjs';
import { foley } from './sound-foley.mjs';

export const limit = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const outputGain = .472;
const pan = x => limit(x, -.96, .96);
const { exp, sin, cos, abs, PI } = Math;

// Short pressure waves, tension, metal and debris. Build the individual
// grains once at unlock so the main thread can leave 150k poses to WebGL.
export function forge(ctx) {
  const bank = transients(ctx);
  const hz = 24000;
  const noise = seededNoise(0x64defa, hz * 7);
  let i = 0;
  const random = () => noise[i++ % noise.length];
  function render(key, duration, sample) {
    const buffer = bank[key] = ctx.createBuffer(1, Math.floor(duration * hz), hz);
    const data = buffer.getChannelData(0);
    let sub = 0, body = 0, mid = 0, high = 0;
    for (let j = 0; j < data.length; j++) {
      const n = random();
      sub += .016 * (n - sub);
      body += .09 * (n - body);
      mid += .44 * (n - mid);
      high += .77 * (n - high);
      const value = sample(j / hz, sub, body - sub, mid - body, high - mid);
      data[j] = Math.tanh(value) * Math.min(1, j / 9, (data.length - j) / 260);
    }
  }
  const ring = (f, t, decay) => sin(2 * PI * t * f) * exp(-decay * t);
  render('shaftPass', .37, (t, sub, body, mid, air) => {
    const envelope = exp(-abs(t - .166) * 27);
    const whistle = 2 * PI * t * (1471 - t * 1292);
    return (2.9 * body + mid + .73 * air + .18 * sin(whistle + .28 * body)) * envelope;
  });
  render('tension', .83, (t, sub, body, mid) => {
    const slip = (1 + sin(t * 122 - t * t * 62 + body)) ** 5 * .026;
    const fiber = sin(2 * PI * t * (282 + 197 * t) + .41 * body);
    return (.63 * fiber + 2.2 * body + .46 * mid) * slip * limit(18 * t) * limit((.8 - t) * 8);
  });
  // A string sheds tension in the first few cycles. The two limbs and
  // the arrow rest vibrate longer than the initial snap of the release.
  render('bow', .529, (t, sub, body, mid, air) => {
    const cycles = 2 * PI * (114 * t + 1.19 * (1 - exp(-104 * t)));
    const cord = sin(cycles + .24 * body) + .58 * sin(2.08 * cycles) + .47 * sin(4.11 * cycles);
    return .46 * cord * exp(-32 * t) + (body + mid * 3 + air * 4) * exp(-97 * t)
      + .24 * ring(332, t, 25) + .15 * ring(690, t, 27)
      + (body * 1.5 + mid + air * .67) * exp(-abs(t - .033) * 89);
  });
  render('nock', .246, (t, sub, body, mid, air) =>
    (1.8 * body + mid * 2.8 + air * .8) * exp(-126 * t)
    + .43 * ring(801, t, 50) + .29 * ring(1463, t, 61)
    + (body + .8 * mid) * exp(-abs(t - .051) * 129));
  // Irregular slips between the grip, limbs and binding under strain.
  // The interval narrows as the string approaches full draw.
  let slip = .038, timber = 0, phase = 0, resonance = 0;
  render('flex', .916, (t, sub, body, mid, air) => {
    if (t > slip) {
      slip += (.065 + .053 * random()) * (1.2 - .6 * t);
      timber = .21 + .37 * random();
    }
    timber *= .9979;
    phase += (219 + 103 * t + 18 * body + 22 * sin(18 * t)) * 2 * PI / hz;
    resonance += .012 * (mid - resonance);
    const grain = .37 * sin(phase) + .29 * sin(2.16 * phase) + 1.81 * body + 1.27 * mid;
    return (grain * timber + 2.3 * resonance + .63 * body + .21 * mid + .14 * air)
      * limit(t * 14) * limit((.9 - t) * 11);
  });
  render('flight', .768, (t, sub, body, mid, air) => {
    const wake = sin(2 * PI * 1024 * t + .41 * body + .46 * sin(94 * t));
    return 1.81 * body + .63 * mid + .24 * air + .249 * wake;
  });
  render('feathers', .793, (t, sub, body, mid, air) =>
    (2.31 * body + .82 * mid + .56 * air) * (.91 + .18 * sin(44 * t + 4 * sub)));
  render('wake', .847, (t, sub, body, mid) =>
    (4.21 * sub + 1.38 * body + .28 * mid) * (.77 + .27 * sin(31 * t + 2 * body)));
  render('ricochet', .569, (t, sub, body, mid, air) => {
    const pitch = 2 * PI * t * (2348 - 1547 * t) + .34 * sin(147 * t);
    return (.43 * sin(pitch) + .25 * sin(pitch * 1.472) + .53 * (air + mid)) * exp(-t * 9.4)
      + 2.63 * body * exp(-t * 13);
  });
  render('pierce', .616, (t, sub, body, mid, air) =>
    (2.1 * mid + 1.53 * air) * exp(-64 * t)
    + .65 * ring(102, t, 21) + .37 * ring(254, t, 23)
    + (sub * 4 + body * 2) * exp(-abs(t - .045) * 29)
    + (mid + .69 * body) * exp(-abs(t - .123) * 67));
  render('cut', .352, (t, sub, body, mid, air) =>
    exp(-abs(t - .122) * 24) * (2.4 * body + 1.18 * mid + .78 * air
      + .24 * sin(2 * PI * (621 + 590 * t) * t + mid)));
  render('wheel', .81, (t, sub, body, mid, air) => {
    const spin = 2 * PI * (22 * t - 8 * t * t);
    const edge = .3 + (.5 + .5 * cos(spin)) ** 3;
    return edge * (2.4 * body + mid + .84 * air + .29 * sin(73 * spin + .68 * mid))
      * limit(t * 21) * exp(-2.7 * t);
  });
  render('bone', .127, (t, sub, body, mid, air) =>
    (mid * 3 + air) * exp(-141 * t) + ring(1120, t, 74) + .68 * ring(1661, t, 83));
  render('hoof', .312, (t, sub, body, mid) =>
    (body + mid * 2.1) * exp(-106 * t) + .71 * ring(119, t, 19) + .48 * ring(434, t, 29)
    + .4 * ring(579, t, 37) + (body * 1.9 + .6 * mid) * exp(-abs(t - .043) * 56));
  render('flame', 1.69, (t, sub, body, mid, air) => {
    const pop = Math.max(0, sin(173.2 * t + 2.8 * cos(93 * t)) + 1.25 * sub) ** 11;
    return ((4.8 * sub + 2.15 * body + .54 * mid) * (.81 + .21 * cos(37 * t))
      + (mid + air) * pop) * limit(47 * t) * exp(-2.28 * t);
  });
  render('maul', .9, (t, sub, body, mid) =>
    (3 * mid + body) * exp(-74 * t) + ring(85, t, 11) + .68 * ring(157, t, 12)
    + .33 * ring(524, t, 14) + .13 * ring(781, t, 7.6) + (sub * 4 + body) * exp(-t * 7.2));
  render('plate', 1.36, (t, sub, body, mid, air) =>
    (5 * body + mid + 2 * air) * exp(-t * 76) + .49 * ring(222, t, 9.6)
    + .38 * ring(483, t, 8) + .29 * ring(795, t, 5.5) + .138 * ring(1283, t, 4.7)
    + .12 * ring(1495, t, 6.4) + .174 * ring(2853, t, 8));
  render('glass', .81, (t, sub, body, mid, air) =>
    (.88 * mid + 1.7 * air) * exp(-81 * t) + .42 * ring(2341, t, 8.1)
    + .28 * ring(3794, t, 10) + .21 * ring(3050, t, 11.2) + .24 * ring(6511, t, 17));
  render('grit', .29, (t, sub, body, mid, air) =>
    (6 * body + 1.97 * mid + .73 * air) * exp(-52 * t)
    + .46 * ring(449, t, 31) + (mid + .46 * body) * exp(-abs(t - .071) * 84));
  render('fracture', 1.2, (t, sub, body, mid, air) => {
    const split = Math.max(0, sin(77 * t + 5 * cos(17 * t))) ** 7;
    return (8 * sub + 1.36 * body) * exp(-t * 4) + (4 * body + 2.2 * mid + air) * split * exp(-t * 2.7);
  });
  render('lance', .874, (t, sub, body, mid, air) => {
    const pitch = 2 * PI * (224 * t + 58.1 * (1 - exp(-68 * t)));
    const burn = (mid + .82 * air) * (1.26 + sin(t * 97.6 + 4 * body));
    return (sin(pitch + mid) + .6 * sin(1.62 * pitch) + 2.4 * body) * exp(-14 * t)
      + (3 * sub + burn) * exp(-t * 6.1);
  });
  render('shock', 2.492, (t, sub, body, mid) => {
    // The positive front drops through the bass band. Retain a second
    // harmonic so the impact still reads on a phone speaker.
    const wave = 2 * PI * (34 * t + 3.7 * (1 - exp(-35 * t)) + .1 * sub);
    return (1.15 * sin(wave) + .68 * sin(2 * wave + .48 * body)) * exp(-5.18 * t)
      + (sub * 5.8 + body * 1.3 + mid * .25) * exp(-2.5 * t);
  });
  render('vortex', 2.077, (t, sub, body, mid) => {
    const air = 1 + .5 * sin(41 * t + sin(22 * t) * 2.7);
    return air * (3.9 * sub + 1.34 * body + .43 * mid);
  });
  render('ember', 1.914, (t, sub, body, mid, air) =>
    (mid * .82 + .28 * air + 2.34 * body) * (.63 + .43 * sin(23 * t + 16 * sub)));
  render('suction', 1.31, (t, sub, body, mid) =>
    (4.1 * sub + 1.1 * body + .31 * mid) * exp(-abs(t - .92) * (t < .92 ? 4 : 25)));

  // Stamp hundreds of independent contacts into a stereo field. Use
  // wraparound for a continuous line of moving ranks and finite tails for
  // actual arrow showers, falling gravel and collapsing shields.
  function scatter(key, seconds, density, list, loop) {
    const size = Math.round(seconds * hz);
    const buffer = bank[key] = ctx.createBuffer(2, size, hz);
    const channels = [buffer.getChannelData(0), buffer.getChannelData(1)];
    for (let j = 0; j < density; j++) {
      const [name, pitch, volume] = list[j % list.length];
      const grain = bank[name];
      const src = grain.getChannelData(0);
      const step = grain.sampleRate / hz * pitch * (1 + .29 * random());
      const shift = .5 + .45 * random();
      const place = (j + .5 + .48 * random()) / density;
      const offset = Math.floor(size * (loop ? place : .76 * place ** 1.64));
      const envelope = loop ? 1 : (1 - place) ** 1.13;
      for (let ch = 0; ch < 2; ch++) {
        const strength = volume * envelope * Math.sqrt(ch ? shift : 1 - shift);
        const dst = channels[ch];
        const origin = offset + Math.round(17 * (ch ? 1 - shift : shift));
        for (let k = 0; k * step < src.length; k++) {
          const index = origin + k;
          if (!loop && index >= size) break;
          dst[index % size] += strength * src[Math.floor(k * step)];
        }
      }
    }
    for (const channel of channels) {
      for (let j = 0; j < size; j++) channel[j] = Math.tanh(channel[j]) * (loop ? 1 : limit((size - j) / 1200));
    }
  }
  scatter('mail', .571, 18, [['nock', .76, .34], ['strike', .84, .13], ['grit', 1.37, .21]]);
  scatter('dice', .792, 22, [['bone', .78, .65], ['nock', 1.17, .46], ['bone', .99, .68]]);
  scatter('chains', 1.272, 31, [['plate', 1.66, .32], ['mail', 1.11, .47], ['strike', 1.3, .34]]);
  scatter('herd', 2.274, 89, [['hoof', .97, .41], ['stone', .88, .26], ['hoof', .74, .53]]);
  scatter('ranks', 4.79, 476, [['stone', .84, .3], ['grit', .68, .1], ['strike', .88, .055]], true);
  scatter('front', 5.43, 161, [['plate', .73, .104], ['blast', .87, .16], ['strike', .94, .22],
    ['shaft', 1.05, .18], ['maul', .86, .17], ['fracture', 1.13, .108]], true);
  scatter('volley', .96, 34, [['shaftPass', 1.1, .38], ['shaft', 1.03, .35], ['grit', .89, .28]]);
  scatter('shards', 1.61, 39, [['glass', .89, .25], ['ore', 1.14, .32]]);
  scatter('rubble', 2.17, 61, [['grit', .8, .43], ['stone', .79, .26], ['grit', 1.17, .33]]);
  foley(render, scatter, random, hz);
  return bank;
}

function echoes(ctx) {
  const rate = ctx.sampleRate;
  const result = ctx.createBuffer(2, Math.ceil(1.9 * rate), rate);
  for (let i = 0; i < 2; i++) {
    const data = result.getChannelData(i);
    const noise = seededNoise(0x317dc + i, data.length);
    let tone = 0;
    for (let j = 0; j < data.length; j++) {
      const t = j / rate;
      tone += .33 * (noise[j] - tone);
      data[j] = tone * exp(-3.67 * t) * limit((t - .039) * 39);
    }
    for (const t of [.066, .124, .209, .343]) data[Math.floor((t + .014 * i) * rate)] += 3.2;
  }
  return result;
}

export function studio(ctx) {
  const bank = forge(ctx);
  const gain = (out, amount = 1) => {
    const g = ctx.createGain();
    g.gain.value = amount;
    g.connect(out);
    return g;
  };
  // One destination, also used by the game recorder. Catch fast impacts
  // that get through the compressor, reserving headroom for dialogue.
  const main = gain(ctx.destination, outputGain);
  const ceiling = ctx.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh(1.36 * (i / 1024 - 1)));
  ceiling.connect(main);
  const compressor = ctx.createDynamicsCompressor();
  // Let the first few milliseconds of string, wood and armor through.
  // The slower tails then release before the next exchange.
  compressor.threshold.value = -13;
  compressor.knee.value = 8;
  compressor.ratio.value = 3.6;
  compressor.attack.value = .006;
  compressor.release.value = .121;
  compressor.connect(ceiling);
  // Dialogue plays through the adviser's video. Open a space in the
  // battle's presence band for its consonants without losing the bass.
  const presence = ctx.createBiquadFilter();
  presence.type = 'peaking';
  presence.frequency.value = 1920;
  presence.Q.value = .62;
  // Inaudible pressure from distant formations must not trigger a gain
  // reduction just before the foreground archer releases.
  const rumble = ctx.createBiquadFilter();
  rumble.type = 'highpass';
  rumble.frequency.value = 27;
  rumble.Q.value = -3;
  presence.connect(rumble);
  rumble.connect(compressor);
  const world = gain(presence, 0);
  const convolver = ctx.createConvolver();
  convolver.buffer = echoes(ctx);
  convolver.connect(world);
  const horizon = ctx.createBiquadFilter();
  horizon.type = 'lowpass';
  horizon.frequency.value = 19800;
  horizon.Q.value = -4;
  horizon.connect(world);
  const sky = gain(horizon);
  sky.connect(gain(convolver, .184));
  const ranks = gain(sky);
  const far = ctx.createBiquadFilter();
  far.type = 'lowpass';
  far.frequency.value = 2350;
  far.Q.value = -2;
  far.connect(ranks);
  const powers = gain(sky);
  const skirmish = gain(powers);
  const duel = gain(sky);
  // Keep breath and cloth dry, apart from the long battlefield tail.
  const detail = gain(world);
  const commands = gain(compressor);

  const pools = {
    ranks: { limit: 31, voices: new Set() },
    heroes: { limit: 15, voices: new Set() },
    skills: { limit: 22, voices: new Set() },
    divine: { limit: 32, voices: new Set() },
    duel: { limit: 30, voices: new Set() },
    foley: { limit: 16, voices: new Set() },
    orders: { limit: 8, voices: new Set() },
  };
  function play(bus, sample, when, strength, x, pitch, loop = false) {
    const { voices, limit } = bus.pool;
    if (!loop && (voices.size >= limit || strength < .002)) return;
    const source = ctx.createBufferSource();
    source.buffer = typeof sample === 'string' ? bank[sample] : sample;
    source.loop = loop;
    source.playbackRate.value = pitch;
    const panner = ctx.createStereoPanner();
    panner.pan.value = pan(x);
    panner.connect(bus.node);
    const amp = gain(panner, strength);
    source.connect(amp);
    if (!loop) {
      voices.add(source);
      source.onended = () => voices.delete(source);
    }
    source.start(when);
    return {
      bend(targetPan, rate, duration) {
        panner.pan.setValueAtTime(pan(x), when).linearRampToValueAtTime(pan(targetPan), when + duration);
        source.playbackRate.setValueAtTime(pitch, when).linearRampToValueAtTime(rate, when + duration);
      },
      ride(value, position, rate, time) {
        const now = ctx.currentTime;
        amp.gain.setTargetAtTime(value, now, time);
        panner.pan.setTargetAtTime(pan(position), now, time);
        source.playbackRate.setTargetAtTime(rate, now, time);
      },
      fade() {
        const now = ctx.currentTime;
        amp.gain.setTargetAtTime(0, now, .016);
        source.stop(now + .089);
      },
    };
  }
  const records = effects(ctx, play);
  function bus(node, pool) {
    const destination = { node, pool };
    return (id, volume, x = 0, pitch = 1, delay = 0, take) => {
      const when = ctx.currentTime + delay;
      if (take) return records.fx(destination, take, id, when, volume, x, pitch);
      return play(destination, id, when, volume, x, pitch);
    };
  }
  function stop() {
    for (const { voices } of Object.values(pools)) {
      for (const src of voices) src.stop(ctx.currentTime + .091);
      voices.clear();
    }
  }
  return {
    ctx, main, ranks, powers, world, far, stop, duel, clash: bus(duel, pools.duel),
    detail, horizon, sky, presence, touch: bus(detail, pools.foley),
    command: bus(commands, pools.orders), hero: bus(skirmish, pools.heroes),
    skirmish, skill: bus(skirmish, pools.skills), divine: bus(powers, pools.divine),
    close: bus(ranks, pools.ranks), distant: bus(far, pools.ranks),
    loop(key, target = far) {
      return play({ node: target, pool: pools.ranks }, key, 0, 0, 0, 1, true);
    },
  };
}
