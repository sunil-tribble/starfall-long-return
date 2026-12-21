import { airborne, factionOf } from '../armada/catalog.js';
import { shotActors } from './motion.js';
import { seededNoise } from '../audio/combat-cues.js';
import { battleScore, cadence } from './battle-score.js';

const TAU = Math.PI * 2;
const MIX_LEVEL = 0.45;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const hz = (semitones) => 73.4162 * 2 ** (semitones / 12); // relative to D2

// A small, deterministic bank. Bake each transient once, then repitch it on
// the audio thread. One volley can contain dozens of overlapping shot rows.
function instruments(ctx) {
  const rate = 32000;
  const noise = seededNoise(0x5df411, rate * 4);
  let pos = 0;
  function render(seconds, synth) {
    const buffer = ctx.createBuffer(1, Math.ceil(seconds * rate), rate);
    const data = buffer.getChannelData(0);
    let low = 0,
      mid = 0,
      air = 0,
      dc = 0;
    for (let i = 0; i < data.length; i++) {
      const n = noise[pos++ % noise.length];
      low += 0.04 * (n - low);
      mid += 0.24 * (n - mid);
      air += 0.68 * (n - air);
      dc += 0.005 * (low - dc);
      const sample = synth(i / rate, low - dc, mid - low, air - mid, n - air);
      data[i] = Math.tanh(sample) * Math.min(1, i / 12, (data.length - i) / 320);
    }
    return buffer;
  }
  // Separate attacks and decays so the massed formations remain legible.
  // Short, bright pairs sit above the low, delayed pressure of heavy units.
  const light = render(0.28, (t, low, mid, air, edge) => {
    const zip = TAU * (310 * t + 10 * (1 - Math.exp(-t * 64)));
    const transient = Math.exp(-t * 126) + 0.58 * Math.exp(-Math.abs(t - 0.023) * 184);
    return (
      (mid * 1.6 + air + edge * 0.42) * transient +
      (0.27 * Math.sin(zip + mid * 2) + mid * 0.53 + low * 1.8) * Math.exp(-t * 24)
    );
  });
  const heavy = render(0.82, (t, low, mid, air, edge) => {
    const phase = TAU * (67 * t + 0.78 * (1 - Math.exp(-t * 135)));
    const weight = clamp(t * 78) * Math.exp(-t * 12);
    const body = (Math.sin(phase) + 0.39 * Math.sin(phase * 1.73 + mid)) * 0.69;
    const slap = Math.exp(-Math.abs(t - 0.096) * 96);
    return (
      (mid * 2 + air * 1.14 + edge * 0.29) * Math.exp(-t * 182) +
      (low * 2.4 + mid * 0.62 + air * 0.12) * Math.exp(-t * 8) +
      body * weight +
      (mid + air * 0.46) * slap
    );
  });
  // Arc and recoil transients distinguish projecting weapons from guns.
  const arc = render(0.53, (t, low, mid, air) => {
    const pitch = TAU * (176 * t + 23 * (1 - Math.exp(-t * 42)));
    const coil = Math.sin(pitch + mid * 2.1) + 0.49 * Math.sin(pitch * 1.51 + air);
    const pulse = Math.exp(-Math.abs(t - 0.037) * 48);
    return (
      (mid * 1.48 + air * 0.8) * Math.exp(-t * 93) +
      (low * 1.74 + mid * 0.4) * Math.exp(-t * 12) +
      0.28 * coil * Math.exp(-t * 21) +
      pulse * (0.41 * Math.sin(t * TAU * 95) + air * 0.71)
    );
  });
  const recoil = render(0.79, (t, low, mid, air) => {
    const click = Math.exp(-Math.abs(t - 0.067) * 216);
    const pitch = TAU * (65 * t + 0.94 * (1 - Math.exp(-t * 79)));
    return (
      (low * 2.71 + mid * 0.38) * Math.exp(-t * 8.7) +
      Math.sin(pitch + low * 2.13) * Math.exp(-t * 14) * 0.62 +
      (mid * 1.8 + air) * (Math.exp(-t * 185) + click * 0.9)
    );
  });
  const boom = render(1.65, (t, low, mid, air, edge) => {
    const blast = Math.exp(-t * 6);
    const shock = Math.sin(TAU * (48 * t + 1.35 * (1 - Math.exp(-t * 39))) + 0.55 * mid);
    const scatter = Math.max(0, Math.sin(39 * t + 7 * Math.sin(t * 19))) ** 6;
    return (
      (air * 0.63 + mid + edge * 0.15) * Math.exp(-t * 22) +
      shock * blast * 0.61 +
      (low * 2.9 + mid * 0.58 + air * 0.09) * Math.exp(-t * 3.4) +
      scatter * (mid * 0.91 + air * 0.32) * Math.exp(-t * 4.8)
    );
  });
  const strike = render(
    0.37,
    (t, low, mid, air, edge) =>
      (mid + air * 0.82 + edge * 0.43) * Math.exp(-t * 87) +
      (0.19 * Math.sin(t * TAU * 1402) + 0.094 * Math.sin(t * TAU * 2176) + air * 0.24) *
        Math.exp(-t * 17) +
      (low + mid) * Math.exp(-t * 34),
  );
  const shard = render(0.45, (t, low, mid, air) => {
    const s = TAU * t;
    return (
      (air * 0.69 + mid + low) * Math.exp(-t * 58) +
      (0.23 * Math.sin(s * 817) + 0.135 * Math.sin(s * 2420) + 0.07 * Math.sin(s * 3951)) *
        Math.exp(-t * 24) +
      (0.44 * air + 0.33 * mid) * Math.exp(-Math.abs(t - 0.091) * 76)
    );
  });
  const click = strike.getChannelData(0);
  const drive = render(
    0.67,
    (t, low, mid, air) =>
      Math.sin((Math.PI * t) / 0.67) *
        ((mid + air * 0.34) * 0.19 + low * 0.55 + 0.135 * Math.sin(TAU * (t * 277 + 50 * t * t) + mid)) +
      (click[Math.floor(t * rate)] ?? 0) * 0.38,
  );
  const drum = render(
    0.88,
    (t, low, mid, air) =>
      (Math.sin(TAU * 56 * t + 1.7 * (1 - Math.exp(-t * 93))) + 0.42 * Math.sin(TAU * 91 * t)) *
        Math.exp(-t * 6.8) +
      (low + mid + 0.6 * air) * Math.exp(-t * 23),
  );
  const key = render(
    0.48,
    (t, low, mid, air) =>
      (mid + air) * Math.exp(-t * 85) +
      0.42 * Math.sin(TAU * 587.33 * t) * Math.exp(-t * 11) +
      0.17 * Math.sin(TAU * 1479 * t) * Math.exp(-t * 23),
  );
  const glass = render(1.9, (t, low, mid, air) => {
    const s = TAU * 293.665 * t;
    return (
      (0.64 * Math.sin(s) + 0.29 * Math.sin(s * 2.003) + 0.12 * Math.sin(s * 3.98)) *
        Math.exp(-t * 3.6) +
      (0.23 * Math.sin(s * 5.86) + 0.1 * Math.sin(s * 8.2)) * Math.exp(-t * 11) +
      (mid + air * 0.66) * Math.exp(-t * 98)
    );
  });
  // A soft hammer, paired strings drifting apart and a short woody
  // knock. All notes share the D4 recording, including the final cadence.
  const felt = render(2.51, (t, low, mid) => {
    const phase = TAU * 293.665 * t;
    const touch = (mid * 0.28 + low) * Math.exp(-t * 86);
    const pair = Math.sin(phase) + Math.sin(phase * 1.0023);
    const body = Math.sin(phase * 2.001) + 0.43 * Math.sin(phase * 3.006);
    const wire = Math.sin(phase * 4.019) + 0.37 * Math.sin(phase * 6.058);
    return (
      touch +
      clamp(t * 162) *
        (pair * 0.36 * Math.exp(-t * 2.28) +
          body * 0.21 * Math.exp(-t * 4.13) +
          wire * 0.094 * Math.exp(-t * 12))
    );
  });
  const inhale = render(0.81, (t, low, mid, air) => {
    const contour = Math.exp(-Math.abs(t - 0.602) * (t < 0.602 ? 6 : 27));
    const resonator = Math.sin(TAU * (57 * t + 44 * t * t) + 0.67 * mid);
    return (low * 1.7 + mid * 0.56 + air * 0.14 + resonator * 0.16) * contour;
  });
  const wind = render(3.47, (_, low, mid, air) => low + mid * 0.14 + air * 0.028);
  const turbine = render(2.4, (t, low, mid) => {
    const phase = TAU * 195 * t + 0.91 * Math.sin(TAU * 1.25 * t);
    const stroke = 0.84 + 0.14 * Math.sin(TAU * 23.75 * t);
    return stroke * (low * 0.93 + mid * 0.24 + 0.12 * Math.sin(phase) + 0.064 * Math.sin(phase * 2.05));
  });
  return {
    light,
    heavy,
    boom,
    strike,
    drive,
    drum,
    key,
    wind,
    turbine,
    arc,
    recoil,
    shard,
    glass,
    felt,
    inhale,
  };
}

// AudioBuffers contain samples only. Reuse them across mute/unmute and
// flyover transitions without retaining any of the old context's nodes.
let bank;
function mixer(ctx) {
  const sounds = (bank ??= instruments(ctx));
  function gain(out, level) {
    const bus = ctx.createGain();
    bus.gain.value = level;
    bus.connect(out);
    return bus;
  }
  function pan(out, value) {
    const node = ctx.createStereoPanner();
    node.pan.value = value;
    node.connect(out);
    return node;
  }
  const master = gain(ctx.destination, MIX_LEVEL);
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -18;
  compressor.knee.value = 12;
  compressor.ratio.value = 5;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.22;
  compressor.connect(master);
  const world = gain(compressor, 0);
  const field = ctx.createBiquadFilter();
  field.type = 'lowpass';
  field.frequency.value = 6450;
  field.Q.value = -2;
  field.connect(world);
  const distant = ctx.createBiquadFilter();
  distant.type = 'lowpass';
  distant.frequency.value = 1870;
  distant.Q.value = -3;
  distant.connect(field);
  const score = gain(world, 1);
  const pulse = gain(world, 0);

  // Stereo early reflections and a diffuse, dark tail. UI stays dry. One
  // shared impulse keeps the CPU cost independent of the size of a battle.
  const verb = ctx.createConvolver();
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 1.48), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = impulse.getChannelData(c);
    const white = seededNoise(0x5486 + c, data.length);
    let low = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      low += 0.36 * (white[i] - low);
      data[i] = low * Math.exp(-t * 4.6) * clamp((t - 0.026) * 33);
    }
    for (const time of [0.038, 0.084, 0.119]) data[Math.floor((time + c * 0.014) * ctx.sampleRate)] += 3;
  }
  verb.buffer = impulse;
  verb.connect(world);
  field.connect(gain(verb, 0.36));
  distant.connect(gain(verb, 0.37));
  score.connect(gain(verb, 0.78));
  pulse.connect(gain(verb, 0.34));

  function play(out, name, when, volume, x = 0, rate = 1, loop = false) {
    const src = ctx.createBufferSource();
    src.buffer = sounds[name];
    src.playbackRate.value = rate;
    const panner = pan(out, x);
    const level = gain(panner, volume);
    src.connect(level);
    src.loop = loop;
    src.start(when);
    if (loop) return { level: level.gain, x: panner.pan, rate: src.playbackRate };
  }
  const strings = ctx.createPeriodicWave(
    new Float32Array(13),
    new Float32Array([0, 1, 0.62, 0.39, 0.13, 0.24, 0.09, 0.08, 0.075, 0.04, 0.035, 0.025, 0.02]),
  );
  const muted = ctx.createPeriodicWave(
    new Float32Array(7),
    new Float32Array([0, 1, 0.46, 0.22, 0.065, 0.071, 0.025]),
  );
  function bow(out, time, pitch, strength, attack, duration, x) {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(attack > 0.1 ? muted : strings);
    osc.frequency.value = hz(pitch);
    // A slight scoop into sustained tones keeps the two desks from
    // phasing identically each time the same chord returns.
    if (attack > 0.1) {
      osc.frequency.setValueAtTime(hz(pitch - 0.09), time);
      osc.frequency.linearRampToValueAtTime(hz(pitch), time + attack);
    }
    const amp = gain(pan(out, x), 0);
    amp.gain.setValueAtTime(0, time);
    amp.gain.linearRampToValueAtTime(strength, time + attack);
    if (duration > 1) amp.gain.linearRampToValueAtTime(strength * 0.61, time + duration * 0.62);
    amp.gain.exponentialRampToValueAtTime(0.00001, time + duration);
    osc.connect(amp);
    osc.start(time);
    osc.stop(time + duration);
  }

  return { master, ui: compressor, world, field, distant, score, pulse, play, bow };
}

// The camera's local right axis rotates with the spectator. Position units
// and shots in centitiles, spawn/death events in tiles, exactly as in replay.
function listener({ center, distance, yaw = -0.55, dual, secondCenter }) {
  const right = Math.cos(yaw),
    back = -Math.sin(yaw);
  const radius = Math.max(2.6, distance * 0.49);
  const zoom = clamp(1.37 - distance * 0.021, 0.48, 1.25);
  return (x, z) => {
    let dx = x - center[0],
      dz = z - center[1],
      side = -1;
    // A shared event near both cameras should sound once, on the nearer one.
    if (dual && secondCenter) {
      const x2 = x - secondCenter[0],
        z2 = z - secondCenter[1];
      if (x2 * x2 + z2 * z2 < dx * dx + dz * dz) {
        dx = x2;
        dz = z2;
        side = 1;
      }
    }
    const r2 = (dx * dx + dz * dz) / (radius * radius);
    const pan = clamp((dx * right + dz * back) / radius, -0.88, 0.88);
    return {
      level: (zoom * clamp(1 - r2 / 7)) / (1 + r2 * 0.8),
      x: dual ? side * 0.48 + pan * 0.44 : pan,
    };
  };
}

function activity(frame, listen) {
  let base = 0,
    engines = 0,
    x = 0,
    drive = 0;
  for (const [, kind, , px, pz, , , pose] of frame.units) {
    const p = listen(px / 100, pz / 100);
    if (!p.level) continue;
    if (kind === 6 || kind === 0) base += p.level * (kind === 6 ? 1 : 0.12);
    const power = p.level * (kind === 9 || kind === 13 ? 1 : airborne(kind) ? (pose === 1 ? 0.43 : 0.15) : 0);
    engines += power;
    x += power * p.x;
    if (pose === 1) drive += power;
  }
  return { base: clamp(base), engines: clamp(engines), x: x / (engines + 0.001), drive: clamp(drive) };
}

function conductor(mix) {
  const { field, play } = mix;
  const arrange = battleScore(mix);
  const windL = play(field, 'wind', 0, 0.145, -0.82, 0.72, true);
  const windR = play(field, 'wind', 0, 0.145, 0.82, 0.89, true);
  const engine = play(field, 'turbine', 0, 0, 0, 0.31, true);
  let movement = 0.7;
  return (now, energy, zone, state, reset) => {
    const { base, engines, x, drive } = zone;
    arrange(now, energy, state, reset);
    engine.x.setTargetAtTime(x, now, 0.35);
    engine.rate.setTargetAtTime(0.27 + 0.14 * drive, now, 0.42);
    engine.level.setTargetAtTime(0.18 * engines + 0.115 * base, now, 0.4);
    windL.level.setTargetAtTime(0.086 + 0.032 * Math.sin(now * 0.97), now, 0.38);
    windR.level.setTargetAtTime(0.086 + 0.035 * Math.sin(now * 0.82 + 2), now, 0.38);

    // Quiet machinery shifts position independently of the meter.
    if (!state.speaking && now >= movement && (base > 0.05 || drive > 0.05)) {
      const pan = clamp(x + Math.sin(movement * 5.7) * 0.52, -0.84, 0.84);
      const volume = 0.066 * Math.max(base, drive) * (1 - energy * 0.64);
      if (Math.sin(now * 2.34) > 0.22) {
        play(field, 'drive', now, volume, pan, 0.73 + Math.cos(now * 9) * 0.17 + drive * 0.39);
      } else {
        play(field, 'strike', now, volume, pan, 0.49 + Math.cos(now) * 0.15);
        play(field, 'strike', now + 0.114, volume * 0.64, pan, 0.85);
      }
      movement = now + 1.4 + base * 1.7 + 0.57 * Math.cos(now * 2.1);
    }
  };
}

// Choose representative voices from the visible action, including ticks
// crossed between draws. Budget by audio time, never by replay speed.
function battle({ field, distant, play }) {
  const bus = (p) => (p.level < 0.46 ? distant : field);
  let nextShot = 0,
    nextBlast = 0,
    nextSpawn = 0,
    previous;
  const random = seededNoise(0xf14e, 2048);
  return ({ frame, replay, speed, mission }, first, listen, now) => {
    let blast,
      spawn,
      volley,
      shots = 0,
      deaths = 0;
    const rand = (offset) => random[(frame.t * 53 + offset) & 2047];
    for (let t = first; t <= frame.t; t++) {
      const f = t === frame.t ? frame : replay?.get(t);
      if (!f) continue;
      for (const event of f.events) {
        if (event[0] === 1) {
          const p = listen(event[2], event[3]);
          deaths += p.level;
          if (p.level > (blast?.level ?? 0)) blast = p;
        } else if (event[0] === 2 && t !== 1) {
          const p = listen(event[4], event[5]);
          if (p.level > (spawn?.level ?? 0.3)) spawn = p;
        }
      }
      for (let i = 0; i < f.shots.length; i++) {
        const [a, b, c, d] = f.shots[i];
        const p = listen(a / 100, b / 100);
        if (!p.level) continue;
        shots += p.level;
        const score = p.level * (1 + 0.54 * rand(a + b + c + d + t));
        if (now >= nextShot && score > (volley?.score ?? 0)) {
          volley = { f, i, c, d, score, p };
        }
      }
    }
    if (spawn && now >= nextSpawn) {
      play(field, 'drive', now, 0.2 * spawn.level, spawn.x, 1.14);
      play(field, 'key', now + 0.16, 0.092 * spawn.level, spawn.x, 0.75);
      nextSpawn = now + 1.64;
    }
    if (blast && now >= nextBlast) {
      const { x, level } = blast;
      play(bus(blast), 'boom', now, 0.52 * level, x, 0.89 + rand(5) * 0.22);
      play(
        bus(blast),
        'strike',
        now + 0.075 + 0.025 * rand(22),
        0.18 * level,
        x * 0.6 + rand(6) * 0.37,
        1.2 + rand(7) * 0.35,
      );
      nextBlast = now + 0.23 + 0.068 * rand(8);
    }
    if (volley) {
      const { f, i, c, d, p } = volley;
      const target = listen(c / 100, d / 100);
      const unit = shotActors(f)[i].from;
      const kind = unit?.[1], faction = factionOf(mission, unit?.[2]);
      const heavy = [3, 4, 7, 8, 9, 10, 13].includes(kind);
      const pitch = kind === 9 || kind === 13 ? 0.7 : kind === 2 ? 1.2 : 1;
      const rate = pitch + rand(10) * 0.2 + (faction === 2 ? 0.14 : faction === 1 ? -0.05 : 0.05);
      const power = 0.32 + 0.095 * rand(12);
      const signature = faction === 0 ? 'recoil' : 'arc';
      let voice = heavy ? signature : 'light';
      if (heavy && (previous === voice || (previous !== 'heavy' && rand(13) > 0.46))) voice = 'heavy';
      previous = voice;
      play(bus(p), voice, now, power * p.level, p.x, rate);
      play(
        bus(target),
        rand(3) > 0.14 ? 'strike' : 'shard',
        now + 0.043 + 0.027 * rand(15),
        (0.18 + 0.05 * rand(14)) * target.level,
        target.x,
        0.92 + rand(4) * 0.33,
      );
      if (shots > 3) {
        play(
          bus(p),
          'light',
          now + 0.061 + 0.025 * rand(2),
          0.19 * p.level,
          p.x * 0.54 + rand(1) * 0.46,
          1.15 + rand(2) * 0.27,
        );
      }
      nextShot = now + (heavy ? 0.143 : 0.097) + rand(9) * 0.039 + 0.006 * Math.log2(speed);
    }
    return clamp(0.28 * Math.sqrt(shots) + 0.41 * Math.sqrt(deaths));
  };
}

export function createSoundscape() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  let ctx;
  try {
    ctx = new Audio({ latencyHint: 'interactive' });
  } catch {
    return { update() {}, dispose() {} };
  }
  const mix = mixer(ctx);
  const conduct = conductor(mix),
    encounter = battle(mix);
  let disposed = false,
    active = false,
    lastTick,
    lastView,
    lastSpeed,
    lastUnit,
    lastDual,
    lastSpeech;
  let lastTime = 0,
    nextMix = 0,
    tension = 0,
    nextClick = 0;
  const page = globalThis.document;
  let idleTimer,
    asleep = false;
  ctx.resume().catch(() => {});
  // Let short interface sounds finish before parking all the looping sources
  // and convolution. The clock then holds the musical phase through a pause.
  function idle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      asleep = true;
      ctx.suspend().catch(() => {});
    }, 620);
  }
  function wake() {
    clearTimeout(idleTimer);
    if (asleep) ctx.resume().catch(() => {});
    asleep = false;
  }
  function visibility() {
    mix.master.gain.setTargetAtTime(page.hidden ? 0 : MIX_LEVEL, ctx.currentTime, 0.017);
    if (page.hidden) idle();
    else if (active) wake();
  }
  page?.addEventListener('visibilitychange', visibility);
  function cue(rate, double = false) {
    const now = ctx.currentTime;
    if (now < nextClick) return;
    wake();
    if (!active) idle();
    mix.play(mix.ui, 'key', now, 0.15, 0, rate);
    if (double) mix.play(mix.ui, 'key', now + 0.078, 0.11, 0, rate * 1.5);
    nextClick = now + 0.087;
  }
  cue(0.75, true);

  function update(state) {
    if (disposed || page?.hidden) return;
    const { frame, view, playing, speed, selected, dual } = state;
    const now = ctx.currentTime,
      t = frame.t;
    const running = Boolean(playing || view);
    const speech = Boolean(state.speaking);
    const hangar = view ? view.kind * 2 + view.side : null;
    // A mission cannot seek forward. At 4× a slow draw crosses many
    // simulation ticks and must still hear the wave that just launched.
    const jump =
      lastTick !== undefined &&
      (t < lastTick || (!state.mission && t - lastTick > Math.ceil(6 * speed) + 2));
    if (lastTick !== undefined) {
      if (running !== active) cue(running ? 1 : 0.65);
      else if (hangar !== lastView || selected !== lastUnit) cue(1.18, true);
      else if (dual !== lastDual || speed !== lastSpeed || jump) cue(0.8);
    }
    if (active !== running) {
      if (running) wake();
      else idle();
    }
    // Radio and the adjutant use their own clocks. Lower the whole field
    // quickly on speech, then let it breathe back between transmissions.
    if (active !== running || lastSpeech !== speech || jump) {
      const level = !running ? 0 : speech ? 0.53 : 1;
      const fade = !running ? 0.022 : speech || !active ? 0.037 : 0.38;
      mix.world.gain.setTargetAtTime(level, now, fade);
      nextMix = now;
    }
    if (jump || view || !running) tension = 0;
    else tension *= Math.exp(-(now - lastTime) / 2.7);
    if (running && (now >= nextMix || t !== lastTick)) {
      const listen = listener(state);
      if (!view && t !== lastTick) {
        const first = jump || lastTick === undefined || !active || lastView !== null ? t : lastTick + 1;
        const event = encounter(state, first, listen, now);
        tension = Math.max(tension, event);
      }
      if (now >= nextMix) {
        const zone = view ? { base: 0.68, engines: 0.87, x: 0, drive: 0.26 } : activity(frame, listen);
        conduct(now, tension, zone, state, jump || !active);
        nextMix = now + 0.056;
      }
    }
    active = running;
    lastTime = now;
    lastTick = t;
    lastView = hangar;
    lastUnit = selected;
    lastSpeed = speed;
    lastDual = dual;
    lastSpeech = speech;
  }
  function dispose(result) {
    if (disposed) return;
    disposed = true;
    clearTimeout(idleTimer);
    page?.removeEventListener('visibilitychange', visibility);
    const now = ctx.currentTime;
    const resolve = active && !page?.hidden && (result === 'victory' || result === 'defeat');
    if (resolve) {
      mix.world.gain.setTargetAtTime(0, now, 0.065);
      cadence(mix, now, result === 'victory');
    }
    mix.master.gain.setTargetAtTime(0, now + (resolve ? 2.1 : 0), resolve ? 0.065 : 0.009);
    setTimeout(() => ctx.close().catch(() => {}), resolve ? 2500 : 73);
  }
  return { update, dispose };
}
