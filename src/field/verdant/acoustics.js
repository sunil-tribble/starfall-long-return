import { seededNoise } from '../../audio/combat-cues.js';

const tau = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const rate = 24000;
function effects(audio) {
  const white = seededNoise(0x512d3, rate * 8);
  function print(seconds, form) {
    const sample = audio.createBuffer(1, Math.ceil(seconds * rate), rate);
    const out = sample.getChannelData(0);
    let bass = 0,
      high = 0,
      low = 0;
    for (let i = 0; i < out.length; i++) {
      const v = white[i % white.length];
      bass += 0.034 * (v - bass);
      low += 0.115 * (v - low);
      high += 0.64 * (v - high);
      const gain =
        seconds > 2
          ? Math.min(1, i / 800, (out.length - i) / 800)
          : Math.min(1, i / 5, (out.length - i) / 160);
      out[i] = gain * Math.tanh(form(i / rate, bass, low - bass, high - low, v - high));
    }
    return sample;
  }
  const tone = (t, f) => Math.sin(t * tau * f);
  return {
    metal: print(
      0.34,
      (t, b, m, h, e) =>
        (0.44 * tone(t, 1540) + 0.22 * tone(t, 3697) + e * 2) * Math.exp(-28 * t) + h * Math.exp(-100 * t),
    ),
    soil: print(0.145, (t, b, m, h) => (m + h) * Math.exp(-62 * t)),
    water: print(0.209, (t, b, m, h) => (0.28 * tone(t, 770 + t * 3070) + h * 0.54) * Math.exp(-37 * t)),
    reed: print(0.72, (t, b, m, h) => {
      const flute = tone(t, 1560 + 185 * t + 6 * Math.sin(t * 24));
      return (
        (flute * 0.3 + h * 0.05) *
        (Math.exp(-22 * Math.abs(t - 0.14)) + 0.39 * Math.exp(-19 * Math.abs(t - 0.37)))
      );
    }),
    carriage: print(6, (t, b, m, h) => {
      const motor = tone(t, 110) + 0.33 * tone(t, 220.5) + 0.157 * tone(t, 440);
      const crossing = t % 0.5;
      const clatter = Math.exp(-50 * crossing) + 0.62 * Math.exp(-49 * Math.abs(crossing - 0.085));
      return 0.13 * motor + b * 1.28 + m * 0.44 + h * 0.061 + clatter * (0.63 * m + 0.27 * h);
    }),
    turbine: print(
      6,
      (t, b, m, h) =>
        0.16 * tone(t, 55) + 0.12 * tone(t, 82.5) + 0.045 * tone(t, 330) + b * 1.92 + m * 0.14 + h * 0.025,
    ),
    breeze: print(7, (t, b, m, h) => (b * 1.8 + m * 0.3 + h * 0.045) * (0.81 + 0.18 * tone(t, 0.247))),
    falls: print(6.34, (t, b, m, h, e) => b * 2.13 + m * 0.83 + h * 0.44 + e * 0.158),
    rain: print(5.65, (t, b, m, h, e) => (0.44 * m + 0.31 * h + 0.176 * e) * (1 + 0.16 * tone(t, 0.385))),
  };
}

// Sample terrain between emitter and listener. A ridge rolls off high
// frequencies before attenuating the lower mechanical hum.
export function obstruction(ear, emitter, height, blocks) {
  const dx = ear.x - emitter.x,
    dz = ear.z - emitter.z;
  const span = dx * dx + dz * dz;
  if (span < 0.5) return 0;
  const y = (t) => emitter.y + (ear.y - emitter.y) * t;
  for (let k = 1; k < 9; k++) {
    const t = k / 9;
    if (height(emitter.x + dx * t, emitter.z + dz * t) > y(t)) return 1;
  }
  for (const wall of blocks) {
    const x = wall.x - emitter.x,
      z = wall.z - emitter.z;
    const t = (dx * x + dz * z) / span;
    if (t < 0.02 || t > 0.98) continue;
    if (
      (x - dx * t) ** 2 + (z - dz * t) ** 2 < wall.r * wall.r &&
      y(t) < height(wall.x, wall.z) + wall.r * 1.75
    )
      return 0.83;
  }
  return 0;
}

export function soundField(height, plan) {
  const T = globalThis.THREE;
  const audio = new AudioContext({ latencyHint: 'interactive' });
  const bus = audio.createGain();
  const limiter = audio.createDynamicsCompressor();
  bus.gain.value = 0;
  bus.connect(limiter).connect(audio.destination);
  const fx = effects(audio);
  const ear = new T.Vector3(),
    right = new T.Vector3(),
    offset = new T.Vector3();
  const pan = (at) => clamp(offset.subVectors(at, ear).normalize().dot(right), -1, 1);
  const bodies = [...plan.blocks, ...plan.stalls];
  let drops = 0,
    audible = false;
  function play(key, loop = false) {
    const src = audio.createBufferSource(),
      gain = audio.createGain(),
      side = audio.createStereoPanner();
    src.buffer = fx[key];
    src.loop = loop;
    gain.gain.value = 0;
    src.connect(side).connect(gain);
    let low;
    if (loop) {
      low = audio.createBiquadFilter();
      low.type = 'lowpass';
      low.Q.value = -3;
      gain.connect(low).connect(bus);
      src.start();
    } else gain.connect(bus);
    return { src, gain: gain.gain, pan: side.pan, cutoff: low?.frequency };
  }
  const breeze = play('breeze', true),
    cascade = play('falls', true),
    rainfall = play('rain', true),
    turbine = play('turbine', true),
    carriage = play('carriage', true);
  const falls = [
    new T.Vector3(plan.west(39), height(plan.west(39), 39) + 0.62, 40),
    new T.Vector3(plan.east(26), height(plan.east(26), 26) + 0.62, 25),
  ];
  const port = new T.Vector3(7.25, height(7.25, 43) + 1.2, 43);
  const drop = new T.Vector3();
  let nextCall = 4,
    tLast = -1;
  function transient(name, point, amp, rate) {
    const v = play(name);
    v.pan.value = pan(point);
    v.gain.value = amp;
    v.src.playbackRate.value = rate;
    v.src.start();
  }
  function impact(x, y, z, intensity, material) {
    if (!audible || !fx[material]) return;
    const dist = drop.set(x, y, z).distanceTo(ear);
    if (dist > 28) return;
    drops++;
    transient(
      material,
      drop,
      (0.24 * intensity) / (1 + dist * 0.16),
      0.81 + 0.39 * Math.abs(Math.sin(z * x)),
    );
  }
  function update(t, camera, weather, train) {
    if (!audible || t === tLast) return;
    ear.copy(camera.position);
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    const now = audio.currentTime;
    if (t < tLast || t > tLast + 2) nextCall = t + 1.43;
    tLast = t;
    function place(source, gain, depth, at, span) {
      let damping = 0;
      if (at) {
        gain /= 1 + ear.distanceToSquared(at) / (span * span);
        damping = obstruction(ear, at, height, bodies);
        source.pan.setTargetAtTime(pan(at), now, 0.11);
      }
      source.cutoff.setTargetAtTime(depth * (1 - damping * 0.91), now, 0.19);
      source.gain.setTargetAtTime(gain * (1 - damping * 0.56), now, 0.13);
    }
    place(breeze, 0.089 + 0.12 * clamp(ear.y / 18, 0, 1), 820 + 230 * Math.sin(t * 0.69));
    const fall = ear.distanceToSquared(falls[0]) < ear.distanceToSquared(falls[1]) ? falls[0] : falls[1];
    place(cascade, 0.43, 7600, fall, 10.5);
    place(rainfall, weather.rain * 0.3, 9300);
    place(carriage, 0.42, 3880, train.position, 9.25);
    const radial = offset.subVectors(ear, train.position).normalize().dot(train.forward);
    carriage.src.playbackRate.setTargetAtTime(1 + 0.083 * radial, now, 0.24);
    place(turbine, 0.24, 1740, port, 7.6);
    if (t >= nextCall) {
      if (!weather.rain && ear.y < 10) transient('reed', fall, 0.052, 1 + 0.114 * Math.sin(t * 2));
      nextCall = t + 4.1 + 2.1 * Math.cos(t * 0.64);
    }
  }
  function set(active) {
    if (audible === active) return;
    audible = active;
    if (active) audio.resume().catch(() => {});
    bus.gain.setTargetAtTime(active ? 0.82 : 0, audio.currentTime, 0.044);
    if (!active)
      setTimeout(() => {
        if (!audible && audio.state === 'running') audio.suspend().catch(() => {});
      }, 260);
  }
  return {
    impact,
    update,
    set,
    stats: () => ({ state: audio.state, drops, audible }),
    dispose: () => audio.close(),
  };
}
