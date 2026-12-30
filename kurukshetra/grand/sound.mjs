import { mute, say } from '../voice.mjs';

// One acoustic scene for the whole formation. Resolve a small sample of
// actual volleys in camera space instead of allocating a node per shot.
export function battleSounds(s) {
  let audio, output, noise, wind, enabled = true, lastTick = 0, nextShot = 0, nextImpact = 0;
  const unlock = () => {
    if (!enabled) return;
    if (!audio) {
      const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!Context) return;
      audio = new Context();
      output = audio.createGain();
      output.gain.value = .42;
      const limit = audio.createDynamicsCompressor();
      output.connect(limit).connect(audio.destination);
      noise = audio.createBuffer(1, 2 * audio.sampleRate, audio.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const air = audio.createBufferSource();
      air.buffer = noise;
      air.loop = true;
      const filter = audio.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 230;
      wind = audio.createGain();
      wind.gain.value = 0;
      air.connect(filter).connect(wind).connect(output);
      air.start();
    }
    if (audio.state === 'suspended') audio.resume();
  };
  addEventListener('pointerdown', unlock, { capture: true });
  addEventListener('keydown', unlock, { capture: true });
  function burst(from, to, life, volume, pan, hiss = false) {
    if (!audio || !enabled) return;
    const now = audio.currentTime;
    const source = hiss ? audio.createBufferSource() : audio.createOscillator();
    let pitch = source.frequency;
    const gain = audio.createGain();
    if (hiss) {
      source.buffer = noise;
      const filter = audio.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.1;
      pitch = filter.frequency;
      source.connect(filter).connect(gain);
    } else source.connect(gain);
    const stereo = audio.createStereoPanner();
    stereo.pan.value = pan;
    pitch.setValueAtTime(from, now);
    pitch.exponentialRampToValueAtTime(to, now + life);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + .006);
    gain.gain.exponentialRampToValueAtTime(.0001, now + life);
    gain.connect(stereo).connect(output);
    source.start(now);
    source.stop(now + life);
  }
  function set(flag) {
    enabled = flag;
    if (flag) unlock();
    if (audio) output.gain.setTargetAtTime(flag ? .42 : 0, audio.currentTime, .015);
    mute(!flag);
  }
  function cue(event) {
    if (!enabled || !audio) return;
    const key = event === 'assault' ? 'attack' : event;
    const strong = key === 'start' || key === 'charge';
    burst(strong ? 180 : 350, strong ? 53 : 144, strong ? .43 : .12, .18, 0);
    burst(2400, 610, .16, .07, 0, true);
    if (['start', 'charge', 'move', 'hold', 'rally', 'attack', 'victory', 'defeat'].includes(key))
      say(key, s.player);
  }
  const announced = [false, false], lastPulse = [0, 0];
  let remaining = 0;
  function powers(frame, field) {
    for (let side = 0; side < 2; side++) {
      const p = frame.powers?.[side];
      if (!p || p.cancelled || frame.t > p.end + 3) continue;
      const dx = p.x - field.center.x, dz = p.z - field.center.z;
      const pan = Math.max(-.66, Math.min(.66, (dx * Math.cos(field.yaw) - dz * Math.sin(field.yaw)) / field.distance));
      if (!announced[side]) {
        announced[side] = true;
        if (!side || !s.player) say(side ? 'warning' : 'vishva', s.player);
        burst(85, side ? 185 : 490, .93, .15, pan);
        burst(230, 1720, 1.05, .32, pan, true);
      }
      if (side && p.end > frame.t) {
        const left = Math.ceil((p.end - frame.t) / 20);
        if (remaining !== left) {
          remaining = left;
          burst(280 - 30 * left, 58, .46, .28, pan);
          burst(2750, 340, .5, .4, pan, true);
        }
      }
      if (p.count <= lastPulse[side]) continue;
      lastPulse[side] = p.count;
      burst(side ? 122 : 181, side ? 31 : 52, side ? 1.88 : .91, .46, pan);
      burst(side ? 3600 : 1750, 83, side ? 2.1 : .85, .77, pan, true);
      burst(110, side ? 540 : 1440, side ? 1.37 : .65, .44, -.5 * pan, true);
    }
  }
  function update(feed, tick, field, playing) {
    if (!audio || !enabled) return;
    const now = audio.currentTime;
    const frame = feed.get(Math.floor(tick));
    const strength = Math.min(1, frame.shots.length / 75);
    wind.gain.setTargetAtTime(playing ? .07 + .13 * strength : 0, now, .1);
    if (!playing || frame.t === lastTick) return;
    lastTick = frame.t;
    powers(frame, field);
    const { center, distance, yaw } = field;
    function closest(entries, x, z, scale) {
      let best, d = Infinity;
      for (let i = 0, stride = Math.max(1, Math.floor(entries.length / 100)); i < entries.length; i += stride) {
        const dx = entries[i][x] * scale - center.x, dz = entries[i][z] * scale - center.z;
        const r = dx * dx + dz * dz;
        if (r >= d) continue;
        d = r;
        best = { dx, dz };
      }
      if (!best) return;
      const pan = (best.dx * Math.cos(yaw) - best.dz * Math.sin(yaw)) / Math.max(3, distance * .45);
      return { pan: Math.max(-.93, Math.min(.93, pan)), amp: .13 + .87 / (1 + Math.sqrt(d) / Math.max(distance * .6, 7)) };
    }
    if (frame.shots.length && now > nextShot) {
      const { pan, amp } = closest(frame.shots, 0, 1, .01);
      burst(650 + Math.random() * 850, 123, .2, .052 * amp, pan);
      burst(3600 + Math.random() * 1800, 490, .23, .28 * amp, pan, true);
      nextShot = now + .045 + .07 * Math.random();
    }
    if (frame.t > 1 && frame.events.length && now > nextImpact) {
      const { pan, amp } = closest(frame.events, 2, 3, 1);
      burst(136 + Math.random() * 45, 32, .58, .28 * amp, pan);
      burst(1700, 60, .74, .51 * amp, pan, true);
      nextImpact = now + .13 + .15 * Math.random();
    }
  }
  return { unlock, set, cue, update, get enabled() { return enabled; } };
}
