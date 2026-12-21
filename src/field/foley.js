import { airborne, design, factionOf } from '../armada/catalog.js';
import { gait, stridePosition, strideSeed } from '../armada/locomotion.js';
import { cues, source } from './foley/cues.js';

export const palettes = [
  {
    light: 'riveter',
    heavy: 'driver',
    siege: 'ordnance',
    step: 'tread',
    hit: 'steel',
    death: 'breakup',
    air: 'burn',
    spawn: 'start',
  },
  {
    light: 'spit',
    heavy: 'rend',
    siege: 'gorge',
    step: 'talon',
    hit: 'hide',
    death: 'expire',
    air: 'wings',
    spawn: 'hatch',
  },
  {
    light: 'prism',
    heavy: 'shear',
    siege: 'horizon',
    step: 'drift',
    hit: 'crystal',
    death: 'vanish',
    air: 'veil',
    spawn: 'open',
  },
];

// Decode only on audio opt-in. Copy once at the actual output rate, so slow
// playback can't bleed into a neighboring cue. No AudioNodes in this cache.
let loading;
async function decode(ctx) {
  const response = await fetch(new URL(source, import.meta.url));
  if (!response.ok) throw Error('Sound bank HTTP ' + response.status);
  const audio = await ctx.decodeAudioData(await response.arrayBuffer());
  const data = audio.getChannelData(0);
  const rate = audio.sampleRate;
  const bank = {};
  for (const [name, slices] of Object.entries(cues)) {
    bank[name] = slices.map(([offset, duration]) => {
      const from = Math.round(offset * rate);
      const length = Math.round(duration * rate);
      if (from + length > data.length) throw Error('Incomplete sound bank');
      const sample = ctx.createBuffer(1, length, rate);
      sample.getChannelData(0).set(data.subarray(from, from + length));
      return sample;
    });
  }
  return bank;
}

export function effects(ctx, play) {
  let bank;
  const counts = {};
  const ready =
    ctx.decodeAudioData &&
    (loading ??= decode(ctx)).then(
      (samples) => {
        bank = samples;
        return true;
      },
      (error) => {
        loading = undefined;
        console.warn('Using synthesized combat audio', error);
        return false;
      },
    );
  function fx(out, cue, synth, when, level, pan, pitch) {
    const takes = bank?.[cue];
    if (!takes) return play(out, synth, when, level, pan, pitch);
    const i = counts[cue] ?? 0;
    counts[cue] = (i + 1) % takes.length;
    return play(out, takes[i], when, level, pan, pitch);
  }
  return { ready, fx };
}

// Choose one foreground gait and one flyby. Never allocate a looping voice
// per actor, even when a tightly packed army crosses the camera together.
export function movement({ field, fx }) {
  let nextFoot = 0,
    nextAir = 0,
    previous;
  return ({ frame, mission }, listen, now, tension, reset) => {
    const before = previous;
    previous = frame.steering;
    if (reset || !before || !previous || (now < nextFoot && now < nextAir)) return;
    let foot, air;
    for (const [id, kind, side, x, z] of frame.units) {
      const flying = airborne(kind);
      if (now < (flying ? nextAir : nextFoot)) continue;
      const pose = previous.get(id),
        old = before.get(id);
      if (!old || !pose?.speed || pose.travel <= old.travel) continue;
      const p = listen(x / 100, z / 100);
      if (p.level < 0.36) continue;
      const faction = factionOf(mission, side);
      if (flying) {
        // The sustained hum lives in the conductor. Accent entering the
        // near field or accelerating, never a stationary hovering unit.
        if (
          pose.drive > 0.4 &&
          (old.drive <= 0.4 || (p.level > 0.74 && listen(old.x, old.z).level <= 0.74)) &&
          p.level > (air?.p.level ?? 0)
        )
          air = {
            faction,
            kind,
            p,
            end: listen(pose.x + 14 * (pose.x - old.x), pose.z + 14 * (pose.z - old.z)).x,
          };
        continue;
      }
      const profile = gait[faction]?.[kind];
      if (!profile) continue;
      const span = design(kind, faction).span;
      const seed = strideSeed(id);
      const plants = (faction === 2 && kind === 3) || (faction === 1 && kind === 4) ? 3 : 2;
      const mark = Math.floor(plants * stridePosition(profile, pose.travel / span, pose.corner, seed));
      if (mark === Math.floor(plants * stridePosition(profile, old.travel / span, old.corner, seed)))
        continue;
      const mass = kind === 8 || kind === 4 ? 1.25 : kind === 3 ? 1.1 : 0.83;
      const score = mass * p.level * p.level;
      if (score > (foot?.score ?? 0)) foot = { p, score, mass, seed, faction, mark };
    }
    if (foot) {
      const { p, score, mass, seed, faction, mark } = foot;
      const pitch = (0.91 + 0.12 * seed + (mark % 2) * 0.085) / mass;
      const gain = Math.min(0.26, 0.157 * score) * (1 - 0.74 * tension);
      fx(field, palettes[faction].step, 'drive', now, gain, p.x, pitch);
      nextFoot = now + 0.113 * mass + 0.04 * seed + 0.06 * tension;
    }
    if (air) {
      const { p, faction, kind } = air;
      const pan = fx(
        field,
        palettes[faction].air,
        'drive',
        now,
        0.22 * p.level * (1 - 0.52 * tension),
        p.x,
        kind === 2 ? 1.24 : 0.86,
      );
      pan.setValueAtTime(p.x, now);
      pan.linearRampToValueAtTime(air.end, now + 0.74);
      nextAir = now + 2.7;
    }
  };
}
