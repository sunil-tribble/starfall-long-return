import { airborne, design, factionOf } from '../armada/catalog.mjs';
import { gait, stridePosition, strideSeed } from '../armada/locomotion.mjs';
import { file, weapons } from './foley/weapons.mjs';
import { cues, source } from './foley/cues.mjs';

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
const loading = new Map();
async function decode(ctx, url) {
  const response = await fetch(new URL(url, import.meta.url));
  if (!response.ok) throw Error('Sound bank HTTP ' + response.status);
  const audio = await ctx.decodeAudioData(await response.arrayBuffer());
  const rate = audio.sampleRate;
  function clip([offset, duration]) {
    const from = Math.round(offset * rate);
    const length = Math.round(duration * rate);
    const sample = ctx.createBuffer(audio.numberOfChannels, length, rate);
    for (let ch = 0; ch < audio.numberOfChannels; ch++) {
      const data = audio.getChannelData(ch);
      if (from + length > data.length) throw Error('Incomplete sound bank');
      sample.getChannelData(ch).set(data.subarray(from, from + length));
    }
    return sample;
  }
  const map = (group, fn) =>
    Object.fromEntries(Object.entries(group).map(([key, value]) => [key, fn(value)]));
  if (url === file) return weapons.map((group) => map(group, clip));
  return map(cues, (takes) => takes.map(clip));
}

function load(ctx, url) {
  if (!loading.has(url)) {
    loading.set(
      url,
      decode(ctx, url).catch((error) => {
        loading.delete(url);
        console.warn('Sound bank unavailable', url, error);
      }),
    );
  }
  return loading.get(url);
}

export function effects(ctx, play) {
  let bank, details;
  const counts = {};
  // Each layer can start independently. Slow downloads never delay a shot
  // or replay a missed sound after the camera has moved.
  const ready =
    ctx.decodeAudioData &&
    Promise.all([
      load(ctx, source).then((samples) => (bank = samples)),
      load(ctx, file).then((samples) => (details = samples)),
    ]).then(([base, weapons]) => !!(base && weapons));

  function report(side, kind) {
    return details?.[side]?.[kind];
  }
  function fx(out, cue, synth, when, level, pan, pitch) {
    const takes = bank?.[cue];
    if (!takes) return play(out, synth, when, level, pan, pitch);
    const i = counts[cue] ?? 0;
    counts[cue] = (i + 1) % takes.length;
    return play(out, takes[i], when, level, pan, pitch);
  }
  return { ready, fx, report };
}

// Choose one foreground gait and one flyby. Never allocate a looping voice
// per actor, even when a tightly packed army crosses the camera together.
export function movement({ field, fx }) {
  let nextFoot = 0,
    nextAir = 0,
    nextLaunch = 0,
    launched = 0,
    lastAir,
    lastFoot,
    previous;
  return ({ frame, mission, distance, focalActor }, listen, now, tension, reset) => {
    const before = previous;
    previous = frame.steering;
    const moving = !reset && before && previous && before !== previous;
    const { grand } = frame;
    // A packed frame's units getter expands the entire army. Hot ranks
    // carry IDs in details. Archived ranks retain only the ID lookup.
    const live = grand && frame.live?.details ? frame.live : null;
    const units = live ? null : frame.live?.rows ?? frame.units;
    const archived = live?.march !== undefined;
    const size = archived ? live.order.length - 1 : live?.size ?? units.length;
    // Sample across every army, rotating the file each tick. The close
    // camera covers fewer tiles, so give it a denser sample of the ranks.
    const samples = distance < 24 ? 384 : distance < 100 ? 192 : 96;
    const step = grand ? Math.max(1, Math.ceil(size / samples)) : 1;
    const focus = grand && focalActor && frame.live?.current(focalActor);
    const deploying = grand && moving && launched !== (1 << palettes.length) - 1 && now >= nextLaunch && tension < 0.28;
    const neighbors = focus && step > 1 && distance < 32 ? 8 : 0;
    const point = {};
    let foot, air, launch, base = 0, engines = 0, pan = 0, drive = 0, march = 0, thrust;
    // Ships deploy with consecutive IDs. Sample the subject's formation
    // first, with normal distance checks in case the wing has dispersed.
    for (let i = focus ? -2 * neighbors - 1 : 0; i < size; i += i < 0 ? 1 : step) {
      let row;
      if (i < 0) {
        const id = focalActor + i + neighbors + 1;
        row = id === focalActor ? focus : frame.live.current(id);
        if (!row) continue;
      } else {
        // Stagger each block's starting file. A fixed even interval can
        // alternate entire ticks of air and ground in paired ranks.
        const offset = step === 1 ? 0 : (frame.t + Math.floor(step * strideSeed(i))) % step;
        const index = i + offset;
        if (index >= size) break;
        row = live ? live.current(archived ? index + 1 : live.details[4 * index]) : units[index];
        if (!row || (focus && Math.abs(row[0] - focalActor) <= neighbors)) continue;
      }
      const id = row[0], kind = row[1];
      const flying = airborne(kind);
      const accent = moving && now >= (flying ? nextAir : nextFoot);
      const machinery = kind === 6 || kind === 0;
      if (!accent && !flying && !machinery && !grand) continue;
      const p = listen(row[3] / 100, row[4] / 100, point);
      if (!p.level) continue;
      const advancing = row[7] === 1;
      if (deploying && advancing && p.level > (launch?.level ?? 0.23)) {
        const faction = factionOf(mission, row[2]);
        if (!(launched & (1 << faction))) launch = { faction, level: p.level, x: p.x };
      }
      if (machinery) base += p.level * (kind === 6 ? 1 : 0.12);
      if (flying) {
        const power = p.level * (kind === 9 || kind === 13 ? 1 : advancing ? 0.43 : 0.15);
        engines += power;
        pan += power * p.x;
        if (advancing) drive += power;
        if (id === focalActor && grand && distance < 32) {
          thrust = { faction: factionOf(mission, row[2]), kind, level: p.level, x: p.x };
        }
      }
      if (grand && advancing) march += p.level;
      if (!accent || p.level < 0.36) continue;
      const pose = previous.sample ? previous.sample(id) : previous.get(id),
        old = before.sample ? before.sample(id) : before.get(id);
      if (!old || !pose?.speed || pose.travel <= old.travel) continue;
      const faction = factionOf(mission, row[2]);
      const priority = id === focalActor ? 4 : 1;
      if (flying) {
        if (pose.drive <= 0.4) continue;
        const prior = listen(old.x, old.z);
        const crossing = (prior.x < 0) !== (p.x < 0);
        const entering = p.level > 0.74 && prior.level <= 0.74;
        const overhead = grand && p.level > 0.81 && pose.drive > 0.7;
        if (!crossing && !entering && !overhead && old.drive > 0.4) continue;
        // Distance along the route keeps a pass the same width even
        // when a slow draw crosses several replay ticks.
        const width = grand ? 18 : 11;
        const drift = (listen(pose.x, pose.z).x - prior.x) / (pose.travel - old.travel);
        const sweep = Math.max(-0.68, Math.min(0.68, width * drift));
        const wing = kind === 2 || kind === 7;
        const score = priority * p.level * (wing ? 1 : 0.62) * (1 + Math.abs(sweep)) * (lastAir === faction ? 0.65 : 1);
        if (score > (air?.score ?? 0)) air = { faction, kind, p: { ...p }, score, sweep };
        continue;
      }
      const profile = gait[faction]?.[kind];
      if (!profile) continue;
      const span = design(kind, faction).span;
      const seed = strideSeed(id);
      const plants = (faction === 2 && kind === 3) || (faction === 1 && kind === 4) ? 3 : 2;
      const mark = Math.floor(plants * stridePosition(profile, pose.travel / span, pose.corner, seed, grand));
      if (mark === Math.floor(plants * stridePosition(profile, old.travel / span, old.corner, seed, grand)))
        continue;
      const mass = kind === 8 || kind === 4 ? 1.25 : kind === 3 ? 1.1 : 0.83;
      const power = mass * p.level * p.level;
      const score = priority * power * (grand && faction === lastFoot ? 0.65 : 1);
      if (score > (foot?.score ?? 0)) foot = { p: { ...p }, power, score, mass, seed, faction, mark };
    }
    if (launch && march > 1.25) {
      const { faction, x, level } = launch;
      fx(field, palettes[faction].spawn, 'drive', now, 0.25 * level, x, 0.86 + 0.09 * faction);
      launched |= 1 << faction;
      nextLaunch = now + 1.14;
    }
    if (foot) {
      const { p, power, mass, seed, faction, mark } = foot;
      const pitch = (0.91 + 0.12 * seed + (mark % 2) * 0.085) / mass;
      const gain = Math.min(0.26, (grand ? 0.25 : 0.157) * power) * (1 - 0.74 * tension);
      fx(field, palettes[faction].step, 'drive', now, gain, p.x, pitch);
      lastFoot = faction;
      nextFoot = now + 0.113 * mass + 0.04 * seed + 0.06 * tension;
    }
    if (air) {
      const { p, faction, kind, sweep } = air;
      const pitch = kind === 2 ? 1.24 : kind === 7 ? 1.03 : grand ? 0.74 : 0.86;
      const side = (x) => Math.max(-0.92, Math.min(0.92, x));
      const start = side(p.x - sweep * 0.67);
      const gain = (grand ? 0.32 : 0.28) * p.level * (1 - 0.22 * tension);
      const { x, rate, level } = fx(field, palettes[faction].air, 'drive', now, gain, start, pitch);
      const duration = grand ? 0.78 / pitch : 0.74;
      if (grand) {
        // Faster wings reach and leave the camera before a carrier would.
        level.setValueAtTime(gain * 0.54, now);
        level.linearRampToValueAtTime(gain * 1.27, now + duration * 0.4);
        level.linearRampToValueAtTime(gain * 0.38, now + duration * 1.4);
      }
      x.setValueAtTime(start, now);
      x.linearRampToValueAtTime(side(p.x + sweep), now + duration);
      rate.setValueAtTime(pitch, now);
      rate.linearRampToValueAtTime(pitch * 0.77, now + duration);
      lastAir = faction;
      nextAir = now + 2.7;
    }
    return {
      base: Math.min(1, base),
      engines: Math.min(1, engines),
      x: pan / (engines + 0.001),
      drive: Math.min(1, drive),
      march: Math.min(1, march / 8),
      thrust,
    };
  };
}
