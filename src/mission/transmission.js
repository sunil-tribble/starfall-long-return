import { design, factionOf } from '../armada/catalog.js';
import { cast, lines } from './script.js';
import { VOICE_SECONDS } from './voices/index.js';
import { filmFor } from './story.js';

const url = (key) =>
  new URL(
    (/^(?:\d|[me]\d+|knocks|dawn|noon|dusk)$/.test(key) ? 'score/' : 'voices/') + key + '.mp3',
    import.meta.url,
  );

export function timeline(s, closing = false) {
  const cues = filmFor(s, closing);
  const music = s.mission > 6 ? (closing ? 'e' : 'm') + s.mission : closing ? 7 : s.mission;
  let elapsed = 0;
  const shots = cues.map(([shot, key], i) => {
    const lead = i === 0 ? (music === 2 || music === 'm15' ? 2.4 : 0.9) : 0.24;
    const tail = i === cues.length - 1 ? (closing ? 3.5 : 1.1) : 0.35;
    const length = lead + VOICE_SECONDS[key] + tail;
    const item = { shot, key, start: elapsed, lead, length };
    elapsed += length;
    return item;
  });
  return { music, shots, length: elapsed };
}

// Captions stay verbatim. Put the current fleet's equivalent in the speaker
// label, including when the commander replays a previous fleet's recording.
const unitCues = {
  guard: [5, 'Queue '],
  deposits: [0, 'Engineer · '],
  drill: [0, 'Engineer · '],
  gas: [0, 'Engineer · '],
  share: [5, '2 × '],
  carriers: [12, 'Convoy · '],
  record: [2, '2 × '],
  auriga: [9, 'Tier 3 · '],
  paired: [8, 'Heavy · '],
};

export function speaker(id, state) {
  const name = cast[lines[id][0]];
  const cue = unitCues[id];
  return cue ? name + ' · ' + cue[1] + design(cue[0], factionOf(state)).name : name;
}

export function subtitle(node, id, state) {
  const [key, line] = lines[id];
  node.dataset.actor = key;
  node.querySelector('b').textContent = speaker(id, state);
  node.querySelector('p').textContent = line;
}

// Decode a chapter's takes into one audio clock. Muting, tab suspension and
// skipping a scene stop the score and speech together, including pending loads.
export function createRadio() {
  let ctx,
    enabled = false;
  const cache = new Map(),
    channels = new Map();
  function load(id) {
    if (!cache.has(id))
      cache.set(
        id,
        fetch(url(id))
          .then((res) => {
            if (!res.ok) throw new Error('Missing audio ' + id);
            return res.arrayBuffer();
          })
          .then((bytes) => ctx.decodeAudioData(bytes))
          .catch((error) => {
            console.warn('Radio unavailable', error.message);
            return null;
          }),
      );
    return cache.get(id);
  }
  function stop(bus, fade = 0) {
    const playing = channels.get(bus);
    if (!playing) return;
    channels.delete(bus);
    if (!playing.source) return;
    const { gain, source } = playing;
    const now = ctx.currentTime;
    if (fade) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, fade / 4);
    }
    source.stop(now + fade);
  }
  function clear(fade = 0, keepWhistle = false) {
    for (const bus of [...channels.keys()]) if (!keepWhistle || bus !== 'whistle') stop(bus, fade);
  }
  async function play(id, duration = 0) {
    if (!enabled) return;
    const bus = duration ? 'music' : ['dawn', 'noon', 'dusk'].includes(id) ? 'whistle' : 'speech';
    stop(bus, 0.06);
    const take = {};
    channels.set(bus, take);
    const data = await load(id);
    if (channels.get(bus) !== take) return;
    if (!data) return channels.delete(bus);
    const source = (take.source = ctx.createBufferSource());
    source.buffer = data;
    const gain = (take.gain = ctx.createGain());
    if (duration) {
      const now = ctx.currentTime;
      const seconds = Math.min(data.duration, duration);
      gain.gain.setValueAtTime(1, now + Math.max(0, seconds - 1.45));
      gain.gain.linearRampToValueAtTime(0, now + seconds);
    }
    source.connect(gain).connect(ctx.destination);
    source.onended = () => {
      if (channels.get(bus) === take) channels.delete(bus);
    };
    source.start();
  }
  function set(on) {
    if (!on) clear(0.06);
    if (on) {
      ctx ??= new AudioContext();
      ctx.resume().catch(() => {});
    }
    enabled = on;
  }
  return {
    set,
    play,
    clear,
    get occupied() {
      return channels.size > 0;
    },
    get enabled() {
      return enabled;
    },
    loadFilm({ music, shots }) {
      if (enabled) {
        load(music);
        for (const cue of shots) load(cue.key);
      }
    },
    visibility(hidden) {
      if (ctx && enabled) (hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
    },
  };
}

// Play pitches in wall time even at 4×. A correct final answer and the next
// phrase may arrive in the very same tick. Let the answer ring out first.
export function answeringCall() {
  let stage, next, due, lastEcho;
  return (o, time) => {
    const changed = stage !== o.stage;
    if (changed) {
      if (stage === undefined) lastEcho = o.echo?.time;
      stage = o.stage;
      next = 0;
      due = time + 2;
    }
    if (o.echo && lastEcho !== o.echo.time) {
      lastEcho = o.echo.time;
      if (!changed) next = o.call.length;
      return o.echo.note;
    }
    if (next < o.call.length && time >= due) {
      due = time + 0.7;
      return o.call[next++];
    }
  };
}
