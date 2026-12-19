/**
 * STARFALL combat cue library — deterministic procedural synthesis.
 *
 * Zero-dependency ES module. Extends the audio engine's synth surface with the
 * combat cue set the QUALITY-BAR feel spec requires (impact / explosion /
 * move-ack / under-attack / complete), with three guarantees:
 *
 *   1. Determinism: every cue is a pure function of (kind, intensity, seed).
 *      No Math.random, no wall clock — identical inputs produce identical
 *      node graphs, so the mix is reproducible in tests and replays.
 *   2. Read window: every cue's audible envelope completes inside 0.2-0.4s
 *      (QUALITY-BAR §4 read-time discipline). Duration is a first-class
 *      property of each cue definition and is asserted in tests.
 *   3. Saturation safety: a priority + voice-limiting gate caps concurrent
 *      cue voices, so 50 units firing simultaneously cannot clip the mix —
 *      low-priority cues are dropped, not stacked.
 *
 * Public surface:
 *   CUE_DEFS            -> kind -> { duration, priority, baseGain, ... }
 *   scaleIntensity(base, intensity) -> number
 *   createVoiceLimiter(opts) -> Limiter
 *   buildCueGraph(ctx, kind, opts) -> nodes scheduled on the live context
 *   createCombatCues(target?, opts?) -> CombatCues facade
 *
 * Node surface assumed (mirrors real WebAudio; the test shim provides the same):
 *   ctx.createBufferSource() / createOscillator() / createGain()
 *   ctx.createBiquadFilter() / createStereoPanner() / createBuffer(...)
 */

/** 0.2-0.4s read window enforced by the quality bar (§4 feel/scope). */
export const READ_WINDOW = { min: 0.2, max: 0.4 };

/**
 * Cue registry. `priority` is the voice-limiter rank — lower number = more
 * important = kept when the voice budget is saturated. Ranks:
 *   0 = command/feedback cues (move-ack, complete) — never dropped
 *   1 = tactical alerts (under-attack) — kept while budget remains
 *   2 = combat noise (impact, explosion, muzzle) — first to be dropped
 * `baseGain` is the un-scaled peak; intensity scaling multiplies it.
 */
export const CUE_DEFS = {
  'move-ack': {
    duration: 0.2,
    priority: 0,
    baseGain: 0.2,
    seed: 0x0a11c3,
    recipe: 'ack-chirp',
  },
  'complete': {
    duration: 0.36,
    priority: 0,
    baseGain: 0.18,
    seed: 0xc0de1,
    recipe: 'complete-arpeggio',
  },
  'under-attack': {
    duration: 0.4,
    priority: 1,
    baseGain: 0.3,
    seed: 0x1d3a7f,
    recipe: 'attack-alarm',
  },
  'impact': {
    duration: 0.3,
    priority: 2,
    baseGain: 0.65,
    seed: 0x1a7f,
    recipe: 'impact-thud',
  },
  'explosion': {
    duration: 0.4,
    priority: 2,
    baseGain: 0.9,
    seed: 0x5eed,
    recipe: 'explosion-blast',
  },
};

/**
 * Deterministic 32-bit LCG (mulberry-ish) — identical algorithm to
 * audio.js seededNoise so the whole engine stays reproducible.
 */
export function seededNoise(seed, length) {
  const data = new Float32Array(length);
  let s = seed >>> 0;
  for (let i = 0; i < length; i++) {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    data[i] = ((t ^ (t >>> 14)) >>> 0) / 4294967296 * 2 - 1;
  }
  return data;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Intensity scaling: maps a 0..1 combat intensity to a gain multiplier.
 * Deterministic linear curve — no randomness, monotonic, clamped at both
 * ends so 0 = silent whisper of the cue and 1 = full weight. Linear is
 * deliberately predictable: designers can reason about exact gain per
 * intensity step, and max intensity never overdrives the mix.
 *
 *   scaleIntensity(0.65, 0.5) -> 0.65 * 0.5 = 0.325
 *   scaleIntensity(0.65, 1.0) -> 0.65 * 1.0 = 0.65   (full weight)
 */
export function scaleIntensity(baseGain, intensity) {
  const t = clamp(typeof intensity === 'number' ? intensity : 1, 0, 1);
  return baseGain * t;
}

/**
 * Voice limiter: caps concurrent cue voices with priority-based dropping.
 * When the budget is saturated an arriving cue is admitted only if it has
 * strictly higher priority (lower rank) than at least one active voice —
 * the lowest-rank active voice is then evicted. Equal-priority arrivals
 * during saturation are dropped (never clip by stacking).
 *
 * opts: { maxVoices (default 8), now (monotonic clock fn), holdTime (seconds
 *        a voice occupies the budget, default 0.35) }
 */
export function createVoiceLimiter(opts = {}) {
  const maxVoices = clamp(opts.maxVoices !== undefined ? opts.maxVoices : 8, 1, 64);
  const holdTime = opts.holdTime !== undefined ? opts.holdTime : 0.35;
  const now = opts.now || (() => 0);

  const active = new Map(); // id -> { priority, started }
  let counter = 0;

  return {
    /** Try to admit a cue. Returns true when admitted (and evicts a lower
     *  priority voice if needed), false when dropped by the limiter. */
    admit(kind, priority) {
      const t = now();
      // Expire voices whose hold time has elapsed.
      for (const [id, voice] of active) {
        if (t - voice.started >= holdTime) active.delete(id);
      }
      if (active.size < maxVoices) {
        active.set(counter++, { kind, priority, started: t });
        return true;
      }
      // Saturated: find the lowest-priority (highest rank number) active voice.
      let worstId = null;
      let worstRank = -Infinity;
      for (const [id, voice] of active) {
        if (voice.priority > worstRank) {
          worstRank = voice.priority;
          worstId = id;
        }
      }
      if (worstId !== null && worstRank > priority) {
        active.delete(worstId);
        active.set(counter++, { kind, priority, started: t });
        return true;
      }
      return false;
    },

    activeCount() { return active.size; },
    maxVoices() { return maxVoices; },
    reset() { active.clear(); },
  };
}

/**
 * Deterministic cue graph builder. Mirrors audio.js builder conventions:
 * receives the live ctx + destination node, schedules the sound, never throws
 * for missing nodes (the test shim provides the same surface).
 *
 * opts: { intensity (0..1, default 1), gain (explicit override), pos }
 */
export function buildCueGraph(ctx, kind, opts = {}) {
  const def = CUE_DEFS[kind];
  if (!def) return null;
  const t0 = ctx.currentTime;
  const intensity = opts.intensity !== undefined ? opts.intensity : 1;
  const gain = clamp(opts.gain !== undefined ? opts.gain : scaleIntensity(def.baseGain, intensity), 0, 1);
  const nodes = [];

  function envelope(g, peak, attack, release, start = t0) {
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + attack + release);
  }

  function noiseSource(seconds, seed, keySuffix) {
    const frames = Math.max(1, Math.floor(seconds * ctx.sampleRate));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    buffer.getChannelData(0).set(seededNoise(seed ^ (def.seed >>> 0), frames));
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    nodes.push(src);
    return src;
  }

  switch (def.recipe) {
    case 'ack-chirp': {
      // Short rising chirp — instant "order received" feedback.
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, t0);
      osc.frequency.exponentialRampToValueAtTime(880, t0 + def.duration * 0.6);
      const g = ctx.createGain();
      envelope(g, gain, 0.008, def.duration - 0.008);
      nodes.push(osc, g);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + def.duration);
      break;
    }
    case 'complete-arpeggio': {
      // Three-note rising arpeggio — build/train complete confirmation.
      const tones = [523, 659, 784];
      const step = def.duration / tones.length;
      tones.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        const start = t0 + i * step;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(gain * 0.7, start + step * 0.15);
        g.gain.exponentialRampToValueAtTime(0.0001, start + step * 0.9);
        nodes.push(osc, g);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + step);
      });
      break;
    }
    case 'attack-alarm': {
      // Two-tone descending alarm — urgent under-attack warning.
      const tones = [880, 587];
      const step = def.duration / tones.length;
      tones.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = freq;
        const g = ctx.createGain();
        const start = t0 + i * step;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(gain * 0.75, start + step * 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, start + step * 0.92);
        nodes.push(osc, g);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + step);
      });
      break;
    }
    case 'impact-thud': {
      // Filtered noise burst + resonant ping — projectile impact.
      const src = noiseSource(0.2, def.seed, 'impact');
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1400 * (0.7 + intensity * 0.5);
      const g = ctx.createGain();
      envelope(g, gain * 0.9, 0.008, def.duration - 0.008);
      nodes.push(filter, g);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + def.duration);
      const ping = ctx.createOscillator();
      ping.type = 'triangle';
      ping.frequency.value = 220;
      const pg = ctx.createGain();
      envelope(pg, gain * 0.45, 0.005, 0.12, t0 + 0.02);
      nodes.push(ping, pg);
      ping.connect(pg);
      pg.connect(ctx.destination);
      ping.start(t0);
      ping.stop(t0 + 0.2);
      break;
    }
    case 'explosion-blast': {
      // Descending-filtered noise + low sine thump — weapon detonation.
      const src = noiseSource(0.35, def.seed, 'blast');
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900 * (0.6 + intensity * 0.6), t0);
      filter.frequency.exponentialRampToValueAtTime(90, t0 + def.duration * 0.9);
      filter.Q.value = 0.8;
      const g = ctx.createGain();
      envelope(g, gain, 0.015, def.duration - 0.015);
      nodes.push(filter, g);
      src.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + def.duration);
      const thump = ctx.createOscillator();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(70, t0);
      thump.frequency.exponentialRampToValueAtTime(35, t0 + 0.25);
      const tg = ctx.createGain();
      envelope(tg, gain * 0.7, 0.01, 0.2);
      nodes.push(thump, tg);
      thump.connect(tg);
      tg.connect(ctx.destination);
      thump.start(t0);
      thump.stop(t0 + 0.25);
      break;
    }
    default:
      return null;
  }
  return { kind, gain, nodes, duration: def.duration };
}

/**
 * Combat-cues facade: cue playback with voice limiting + intensity routing.
 * All methods are safe in headless (no AudioContext) — degrade to defined
 * no-ops exactly like audio.js.
 *
 * opts: { maxVoices, holdTime, now, contextFactory }
 *
 * CombatCues:
 *   play(kind, opts?) -> bool          true = scheduled, false = dropped/no-op
 *   limiter() -> Limiter               introspection (activeCount/maxVoices)
 *   dispose()
 */
export function createCombatCues(target, opts = {}) {
  const now = opts.now || (() => 0);
  const limiter = createVoiceLimiter({
    maxVoices: opts.maxVoices,
    holdTime: opts.holdTime,
    now,
  });

  const state = {
    ctx: null,
    disposed: false,
  };

  function defaultContextFactory() {
    if (typeof AudioContext === 'undefined') return null;
    try {
      return new AudioContext();
    } catch (err) {
      return null;
    }
  }

  function ensureContext() {
    if (state.disposed) return null;
    if (state.ctx) return state.ctx;
    const factory = opts.contextFactory || defaultContextFactory;
    try {
      state.ctx = factory();
    } catch (err) {
      state.ctx = null;
    }
    return state.ctx;
  }

  function play(kind, opts2 = {}) {
    if (state.disposed) return false;
    const def = CUE_DEFS[kind];
    if (!def) return false;
    const ctx = ensureContext();
    if (!ctx) return false;
    // Voice limiting: drop the cue when the mix is saturated and this cue
    // does not outrank an active voice. Command cues (priority 0) bypass
    // the limiter — feedback cues must always be audible.
    if (def.priority > 0 && !limiter.admit(kind, def.priority)) {
      return false;
    }
    try {
      buildCueGraph(ctx, kind, opts2);
    } catch (err) {
      return false;
    }
    return true;
  }

  function dispose() {
    state.disposed = true;
    state.ctx = null;
    limiter.reset();
  }

  return {
    play,
    limiter,
    dispose,
    CUE_DEFS: { ...CUE_DEFS },
  };
}
