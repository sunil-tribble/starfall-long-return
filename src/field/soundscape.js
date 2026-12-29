import { airborne, factionOf, fallTicks, grandAltitude } from '../armada/catalog.js';
import { effects, movement, palettes } from './foley.js';
import { flight, shotActors } from './motion.js';
import { seededNoise } from '../audio/combat-cues.js';
import { battleScore, cadence, commandSignal } from './battle-score.js';

const TAU = Math.PI * 2;
const MIX_LEVEL = 0.79;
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
      (0.19 * Math.sin(t * TAU * 1402) + 0.094 * Math.sin(t * TAU * 2176) + air * 0.24) * Math.exp(-t * 17) +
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
      (0.64 * Math.sin(s) + 0.29 * Math.sin(s * 2.003) + 0.12 * Math.sin(s * 3.98)) * Math.exp(-t * 3.6) +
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
  // A short pressure doublet and a tumbling, falling-pitch wake.
  const whip = render(0.24, (t, low, mid, air, edge) => {
    const snap = Math.exp(-Math.abs(t - 0.007) * 720) - Math.exp(-Math.abs(t - 0.01) * 530);
    const pitch = TAU * (520 * t + 27 * (1 - Math.exp(-t * 35)));
    return (
      snap * (0.86 + mid + air * 1.2 + edge * 0.4) +
      (low + mid * 1.04 + air * 0.37 + Math.sin(pitch + 2 * mid) * 0.19) * Math.exp(-t * 22)
    );
  });
  // A motor catches, then the exhaust breaks up in the wake.
  const boost = render(0.39, (t, low, mid, air) => {
    const ignition = Math.exp(-t * 87);
    const jet = clamp(t * 62) * Math.exp(-t * 8) * (1 + 0.21 * Math.sin(241 * t));
    const spin = Math.sin(TAU * (205 * t + 480 * t * t) + mid);
    return (low * 3.2 + mid + air) * ignition + jet * (low * 1.9 + mid + air * 0.28 + spin * 0.13);
  });
  // The initial impact is separate. Let the ribs give way in sequence
  // under a decaying low rumble without repeating the explosion transient.
  const wreck = render(1.27, (t, low, mid) => {
    const buckling = Math.max(0, Math.sin(61 * t + 1.8 * Math.sin(19 * t))) ** 5;
    const plate = Math.sin(TAU * (84 * t + 1.6 * (1 - Math.exp(-t * 18))) + low * 4);
    const scrape = buckling * (mid * 1.75 + 0.3 * Math.sin(1391 * t + mid));
    return clamp(t * 22) * Math.exp(-t * 2.9) * (low * 2.4 + plate * 0.38 + scrape);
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
    whip,
    boost,
    wreck,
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
  compressor.threshold.value = -15;
  compressor.knee.value = 12;
  compressor.ratio.value = 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.16;
  compressor.connect(master);
  const world = gain(compressor, 0);
  const field = ctx.createBiquadFilter();
  field.type = 'lowpass';
  field.frequency.value = 14200;
  field.Q.value = -2;
  field.connect(world);
  const distant = ctx.createBiquadFilter();
  distant.type = 'lowpass';
  distant.frequency.value = 3850;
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
  field.connect(gain(verb, 0.19));
  distant.connect(gain(verb, 0.21));
  score.connect(gain(verb, 0.78));
  pulse.connect(gain(verb, 0.34));

  function play(out, name, when, volume, x = 0, rate = 1, loop = false) {
    const src = ctx.createBufferSource();
    src.buffer = typeof name === 'string' ? sounds[name] : name;
    src.playbackRate.value = rate;
    const panner = pan(out, x);
    const level = gain(panner, volume);
    src.connect(level);
    src.loop = loop;
    src.start(when);
    return { level: level.gain, x: panner.pan, rate: src.playbackRate };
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

  return { master, ui: compressor, world, field, distant, score, pulse, play, bow, ...effects(ctx, play) };
}

// The camera's local right axis rotates with the spectator. Position units
// and shots in centitiles, spawn/death events in tiles, exactly as in replay.
function listener({ center, distance, yaw = -0.55, dual, secondCenter, frame, mission }) {
  const right = Math.cos(yaw),
    back = -Math.sin(yaw);
  const radius = Math.max(2.6, distance * 0.49);
  // The Grand overview can pull back well beyond the entire battlefield.
  // Keep its flanks apart and the foreground audible at that scale.
  const width = frame.grand ? Math.min(radius, (mission?.size ?? 64) * 0.255) : radius;
  const falloff = 1 / (radius * radius);
  const zoom = clamp(1.42 - distance * 0.025, frame.grand ? 0.59 : 0.39, 1.25);
  return (x, z, out = {}) => {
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
    const r2 = (dx * dx + dz * dz) * falloff;
    const pan = clamp((dx * right + dz * back) / width, -0.88, 0.88);
    out.level = r2 >= 7 ? 0 : (zoom * (1 - r2 / 7)) / (1 + r2 * 0.8);
    out.x = dual ? side * 0.48 + pan * 0.44 : pan;
    return out;
  };
}

function conductor(mix) {
  const { field, distant, play, fx } = mix;
  const arrange = battleScore(mix);
  const windL = play(field, 'wind', 0, 0.145, -0.82, 0.72, true);
  const windR = play(field, 'wind', 0, 0.145, 0.82, 0.89, true);
  const engine = play(field, 'turbine', 0, 0, 0, 0.31, true);
  let movement = 0.7, advance = 0, last = 0, depth = 0;
  return (now, energy, zone, state, reset) => {
    const { base, engines, x, drive, march = 0, thrust } = zone;
    // Let the ranks build the pulse before contact. A stationary deployment
    // stays quiet and a camera cut alone cannot trigger an attack.
    advance = reset ? 0 : march + (advance - march) * Math.exp(-(now - last) / 2.3);
    last = now;
    arrange(now, Math.max(energy, 0.53 * advance), state, reset);
    // The field loses high frequencies across open ground. Keep interface
    // feedback and the score on their own buses through a camera cut.
    const far = state.frame.grand ? clamp((state.distance - 25) / 105) : 0;
    if (depth !== far) {
      field.frequency.setTargetAtTime(14200 - far * 7600, now, 0.072);
      distant.frequency.setTargetAtTime(3850 - far * 1550, now, 0.16);
    }
    depth = far;
    engine.x.setTargetAtTime(x, now, 0.35);
    const register = thrust ? (thrust.kind === 2 ? 1.33 : thrust.kind === 7 ? 1.04 : 0.8) : 1;
    engine.rate.setTargetAtTime((0.27 + 0.14 * drive) * register, now, 0.42);
    const space = state.frame.grand ? 1 - 0.61 * energy : 1;
    engine.level.setTargetAtTime((0.18 * engines + 0.115 * base) * space, now, 0.4);
    windL.level.setTargetAtTime((0.086 + 0.032 * Math.sin(now * 0.97)) * space, now, 0.38);
    windR.level.setTargetAtTime((0.086 + 0.035 * Math.sin(now * 0.82 + 2)) * space, now, 0.38);

    // Quiet machinery shifts position independently of the meter.
    if (!state.speaking && now >= movement && (base > 0.05 || drive > 0.05)) {
      const pan = clamp(x + Math.sin(movement * 5.7) * 0.52, -0.84, 0.84);
      const volume = 0.066 * Math.max(base, drive) * (1 - energy * 0.64);
      if (thrust) {
        // A tracked ship carries the sound of its own moving parts.
        // Slow down the faction's mechanism as the hull size increases.
        const pitch = (0.57 + 0.16 * drive) * register;
        fx(distant, palettes[thrust.faction].step, 'drive', now, volume * thrust.level * 1.9, thrust.x, pitch);
      } else if (Math.sin(now * 2.34) > 0.22) {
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
function battle({ field, distant, play, fx, report }) {
  const bus = (p) => (p.level < 0.46 ? distant : field);
  // Simultaneous volleys compete within each faction, never across armies.
  // One foreground weapon per faction can carry a moving stereo detail.
  const groups = palettes.map(() => ({ shot: 0, siege: 0, detail: 0, broadside: 0 }));
  let nextBlast = 0,
    nextSpawn = 0,
    nextShell = 0,
    nextPass = 0,
    nextFlank = 0,
    flankSide = 0,
    falling;
  const random = seededNoise(0xf14e, 2048);
  // Fold upper ID bits into the 2,048-sample noise index. Equally spaced
  // ranks in different armies would otherwise fire at identical pitches.
  const variation = (id) => id ^ (id >>> 11);
  return ({ frame, replay, speed, mission, tick = frame.t, center, distance, dual, focalActor }, first, listen, now, reset) => {
    // Follow one falling hull in simulation time. Its touchdown then survives
    // speed changes and uses the camera at impact, even after a hard cut.
    if (reset) falling = undefined;
    if (falling && tick >= falling.at) {
      const { x, z, major, faction } = falling;
      const p = listen(x, z);
      if (p.level) play(bus(p), 'boom', now, p.level * (major ? 0.32 : 0.17), p.x, major ? 0.91 : 1.32);
      if (major && p.level > 0.3) {
        const roll = play(distant, 'wreck', now + 0.065, p.level * 0.19, p.x, 0.78 + 0.11 * faction);
        roll.x.setValueAtTime(p.x, now + 0.065);
        roll.x.linearRampToValueAtTime(p.x * 0.54 + (p.x < 0 ? 0.26 : -0.26), now + 0.82);
      }
      falling = undefined;
    }
    const identity = (actor) => factionOf(mission, actor?.[2]);
    const close = frame.grand && !dual && distance < 33 && now >= nextPass;
    const wide = frame.grand && !dual && distance > 47 && now >= nextFlank;
    let blast,
      spawn,
      shell,
      crossing,
      flank,
      volleys = [],
      shots = 0,
      deaths = 0;
    const rand = (offset) => random[(frame.t * 53 + offset) & 2047];
    for (let t = first; t <= frame.t; t++) {
      const f = t === frame.t ? frame : replay?.get(t);
      if (!f) continue;
      // Grand Battle opens with one spawn event per deployed actor.
      // The entire formation is already present on the first frame.
      const events = f.grand && t === 1 ? [] : f.events;
      for (const event of events) {
        if (event[0] === 1) {
          const p = listen(event[2], event[3]);
          deaths += p.level;
          const actor = f.fallen?.get(event[1]);
          const major = [4, 6, 8, 9, 11, 13].includes(actor?.[1]);
          const score = p.level * (major ? 1.42 : 1);
          if (score > (blast?.score ?? 0)) blast = { p, actor, major, score, event, t };
        } else if (event[0] === 2 && t !== 1) {
          const p = listen(event[4], event[5]);
          if (p.level > (spawn?.p.level ?? 0.3)) spawn = { p, faction: factionOf(mission, event[3]) };
        }
      }
      if (!f.shots.length) continue;
      // Project into two scratch points. Keep only winning positions
      // from the thousands of shots that can cross a draw at 4x.
      const p = {}, target = {};
      for (const shot of shotActors(f)) {
        listen(shot.x, shot.z, p);
        listen(shot.tx, shot.tz, target);
        const level = Math.max(p.level, 0.78 * target.level);
        if (level < 0.035) continue;
        shots += level;
        const faction = identity(shot.from);
        const group = groups[faction];
        const kind = shot.from?.[1];
        // A broad shot can hear the distant flank behind the foreground
        // guns. Prefer the opposite bank if both are actively firing.
        if (wide) {
          const score = Math.abs(p.x) * p.level * (p.x * flankSide > 0 ? 0.56 : 1);
          if (score > (flank?.score ?? 0.095)) flank = { score, shot, faction, x: p.x, level: p.level };
        }
        // Missiles and close kinetic passes share one moving voice.
        // The latter must cross within two tiles of the listener.
        if (close && shot.guided) {
          const score = Math.min(p.level, target.level) * (1 + Math.abs(target.x - p.x));
          if (score > (crossing?.score ?? 0.41)) crossing = { shot, p: { ...p }, target: { ...target }, t, faction, score };
        } else if (close && (kind === 3 || kind === 5) && !shot.fatal && shot.to && p.x * target.x < 0) {
          const dx = shot.tx - shot.x, dz = shot.tz - shot.z;
          const x = center[0] - shot.x, z = center[1] - shot.z;
          const along = (x * dx + z * dz) / (dx * dx + dz * dz);
          if (along > 0 && along < 1) {
            const near = 1 - ((x - along * dx) ** 2 + (z - along * dz) ** 2) / 4;
            const score = near * Math.abs(target.x - p.x);
            if (score > (crossing?.score ?? 0.23)) crossing = { shot, p: { ...p }, target: { ...target }, t, along, score };
          }
        }
        // Let a deck gun interrupt a rifle volley. A separate cooldown
        // keeps successive battleships from drowning out the infantry.
        const capital = kind === 9 || kind === 13;
        if (frame.grand && now >= nextShell && (kind === 4 || capital || kind === 7) && target.level > 0.27) {
          const score = target.level * (kind === 4 ? 1.4 : capital ? 1 : 0.58);
          if (score > (shell?.score ?? 0)) shell = { shot, p: { ...p }, target: { ...target }, score, kind };
        }
        const broadside = frame.grand && capital && p.level > 0.2 && now >= group.broadside;
        if (now < group.shot && !broadside) continue;
        const siege = broadside || ((kind === 4 || capital) && now >= group.siege);
        const heavy = capital || [3, 4, 7, 8, 10, 11].includes(kind);
        const weight = broadside ? 2.35 : siege ? 1.6 : kind === 11 ? 1.31 : heavy ? 1.17 : 1;
        const focused = focalActor && shot.from?.[0] === focalActor;
        const score = level * (1 + 0.24 * rand(variation(shot.from?.[0] ?? 0) + t)) * (focused ? 4 : weight);
        if (score > (volleys[faction]?.score ?? 0)) {
          volleys[faction] = { shot, p: { ...p }, target: { ...target }, kind, heavy, siege, broadside, score, t };
        }
      }
    }
    if (flank && shots > 8 && volleys[flank.faction]?.shot !== flank.shot) {
      // Let the outer line arrive by range. A gun straight ahead can
      // still be hundreds of tiles farther away than a gun on the left.
      const { faction, x, level, shot } = flank;
      const kind = shot.from?.[1];
      const bank = palettes[faction];
      const voice = [4, 9, 13].includes(kind) ? bank.siege : [1, 2, 5].includes(kind) ? bank.light : bank.heavy;
      const delay = 0.115 + Math.min(0.34, 0.0016 * Math.hypot(shot.x - center[0], shot.z - center[1]));
      const pitch = 0.72 + 0.07 * faction + 0.08 * rand(36);
      fx(distant, voice, 'recoil', now + delay, 0.24 * level, x, pitch);
      nextFlank = now + 0.76 + 0.14 * rand(35);
      flankSide = x;
    }
    if (crossing?.shot.guided) {
      const { shot, p, target, t, faction, score } = crossing;
      const flightTime = Math.max(0, flight(shot) - (tick - t)) / (60 * speed);
      const pitch = 0.89 + 0.16 * faction;
      const { x, rate } = play(field, 'boost', now, 0.24 * Math.min(1, score), p.x, pitch);
      x.setValueAtTime(p.x, now);
      x.linearRampToValueAtTime(target.x, now + flightTime);
      rate.setValueAtTime(pitch, now);
      rate.linearRampToValueAtTime(pitch * 0.68, now + flightTime + 0.06);
      nextPass = now + 1.4 + 0.41 * rand(31);
    } else if (crossing) {
      const { shot, p, target, t, along, score } = crossing;
      const rate = (shot.from[1] === 3 ? 0.82 : 1.14) + 0.08 * rand(30);
      const delay = (flight(shot) * along - (tick - t)) / (60 * speed);
      const when = now + Math.max(0, delay - 0.007 / rate);
      const { x } = play(field, 'whip', when, 0.17 * Math.min(1, score), p.x, rate);
      x.setValueAtTime(p.x, when);
      x.linearRampToValueAtTime(target.x, when + 0.085 / rate);
      nextPass = now + 1.55 + 0.36 * rand(31);
    }
    if (shell) {
      // The contact flash stays on the simulation clock. Follow it with
      // one rush of air and the pressure front of the loudest nearby gun.
      const { shot, p, target, kind } = shell;
      const range = Math.hypot(shot.x - shot.tx, shot.z - shot.tz);
      const delay = 0.158 + Math.min(0.15, range * 0.011) + 0.012 * rand(26);
      const impact = now + delay;
      const level = (kind === 7 ? 0.18 : 0.28) * Math.min(1, target.level);
      const pass = play(field, 'inhale', now, level * 0.58, p.x, 0.602 / delay);
      pass.x.setValueAtTime(p.x, now);
      pass.x.linearRampToValueAtTime(target.x, impact);
      play(bus(target), 'boom', impact, level, target.x, (kind === 7 ? 1.23 : 0.91) + rand(27) * 0.09);
      nextShell = now + 1.58 + rand(28) * 0.39;
    }
    if (spawn && now >= nextSpawn) {
      const { p, faction } = spawn;
      fx(field, palettes[faction].spawn, 'drive', now, 0.19 * p.level, p.x, 1 + 0.07 * rand(20));
      play(field, 'key', now + 0.16, 0.065 * p.level, p.x, 0.75);
      nextSpawn = now + 1.64;
    }
    if (blast && now >= nextBlast) {
      const { p, actor, major, event, t } = blast;
      const faction = identity(actor);
      const palette = palettes[faction];
      const pitch = (major ? 0.79 : 1.24) + rand(5) * 0.13;
      fx(bus(p), palette.death, 'boom', now, (major ? 0.435 : 0.19) * p.level, p.x, pitch);
      if (frame.grand && airborne(actor?.[1])) {
        if (!falling || (major && !falling.major)) {
          falling = { at: t + fallTicks(grandAltitude(actor[1])), x: event[2], z: event[3], major, faction };
        }
      } else {
        // Let a fragment land just outside the central concussion.
        fx(
          bus(p),
          palette.hit,
          'strike',
          now + 0.16 + 0.08 * rand(22),
          (major ? 0.14 : 0.086) * p.level,
          p.x * 0.6 + rand(6) * 0.37,
          1.07 + rand(7) * 0.35,
        );
      }
      nextBlast = now + (major ? 0.55 : 0.325) + 0.06 * rand(8);
    }
    const overlap = volleys.filter(Boolean).length;
    for (const [faction, volley] of volleys.entries()) {
      if (!volley) continue;
      const { shot, p, target, kind, heavy, siege, broadside, t } = volley;
      const group = groups[faction],
        palette = palettes[faction];
      const seed = 29 * variation(shot.from?.[0] ?? 0);
      const pitch = kind === 9 || kind === 13 ? 0.75 : kind === 2 ? 1.18 : kind === 8 ? 0.86 : 1;
      const rate = pitch + rand(seed + 10) * 0.115;
      const power =
        ((siege ? 0.554 : heavy ? 0.342 : 0.275) + 0.04 * rand(seed + 12)) / Math.sqrt(0.55 + overlap * 0.45);
      const voice = siege ? palette.siege : heavy ? palette.heavy : palette.light;
      const synth = siege ? 'heavy' : !heavy ? 'light' : faction === 0 ? 'recoil' : 'arc';
      // One clock for the visible round and its strike. Draws between fixed
      // ticks have already traversed part of the path.
      const delay = Math.max(0, flight(shot) - (tick - t)) / (60 * speed);
      if (p.level) {
        const detail = (broadside || (p.level > 0.24 && now >= group.detail)) && report(faction, kind);
        const level = power * p.level * Math.min(1.12, 0.54 + 0.57 * p.level);
        fx(bus(p), voice, synth, now, level * (detail ? 0.61 : 0.91), p.x, rate);
        if (detail) {
          const { x: pan } = play(
            frame.grand ? bus(p) : field,
            detail,
            now,
            level * (faction === 2 ? 1.27 : 1.12),
            p.x,
            1 + 0.092 * rand(seed + 11),
          );
          pan.setValueAtTime(p.x, now);
          pan.linearRampToValueAtTime(
            p.x + (target.x - p.x) * (faction === 0 ? 0.24 : 0.76),
            now + Math.max(delay, 0.07),
          );
          group.detail = now + Math.max(0.379, detail.duration * 0.66);
        }
      }
      if (target.level && !shot.fatal) {
        const victim = palettes[identity(shot.to)];
        fx(
          bus(target),
          victim.hit,
          rand(3) > 0.14 ? 'strike' : 'shard',
          now + delay,
          (0.1 + 0.024 * rand(seed + 14)) * target.level,
          target.x,
          0.94 + rand(seed + 4) * 0.25,
        );
      }
      if (broadside) group.broadside = now + 1.85;
      if (siege) group.siege = now + 1.04;
      // Leave some air between whole ranks of overlapping fire. Stagger
      // the armies' next attacks so they don't settle onto the same beat.
      const gap = frame.grand ? 0.071 + 0.068 * rand(seed + 9) : 0.031 * rand(seed + 9);
      group.shot = now + (siege ? 0.41 : heavy ? 0.297 : 0.206) + gap + 0.006 * Math.log2(speed);
    }
    if (frame.grand) return clamp(0.078 * Math.sqrt(shots) + 0.17 * Math.sqrt(deaths));
    return clamp(0.28 * Math.sqrt(shots) + 0.41 * Math.sqrt(deaths));
  };
}

export function createSoundscape() {
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
  let ctx;
  try {
    ctx = new Audio({ latencyHint: 'interactive' });
  } catch {
    return { update() {}, dispose() {}, notify() {} };
  }
  const mix = mixer(ctx);
  const conduct = conductor(mix),
    encounter = battle(mix),
    move = movement(mix);
  let disposed = false,
    active = false,
    zone,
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
      lastTick !== undefined && (t < lastTick || (!state.mission && t - lastTick > Math.ceil(6 * speed) + 2));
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
      const level = !running ? 0 : speech ? 0.38 : 1;
      const fade = !running ? 0.022 : speech || !active ? 0.037 : 0.38;
      mix.world.gain.setTargetAtTime(level, now, fade);
      nextMix = now;
    }
    if (jump || view || !running) tension = 0;
    else tension *= Math.exp(-(now - lastTime) / 2.7);
    // Sample the initial deployment once, while paused. Charge can open
    // the score and machinery together without a second pass over that tick.
    if (!running && frame.grand && !zone) zone = move(state, listener(state), now, 0, true);
    if (running && (now >= nextMix || t !== lastTick)) {
      const listen = listener(state);
      const reset = jump || !active || lastView !== null;
      if (!view && t !== lastTick) {
        const event = encounter(state, reset ? t : lastTick + 1, listen, now, reset);
        tension = Math.max(tension, event);
      }
      if (view) zone = { base: 0.68, engines: 0.87, x: 0, drive: 0.26 };
      else if (!zone || t !== lastTick || !frame.grand) zone = move(state, listen, now, tension, reset);
      if (now >= nextMix) {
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
  function notify(event) {
    if (disposed || !active || page?.hidden) return;
    commandSignal(mix, ctx.currentTime, event);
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
  return { update, notify, dispose, ready: mix.ready };
}
