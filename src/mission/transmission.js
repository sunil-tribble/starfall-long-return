import { cadence } from './film/beats.js';
import { delivery } from './film/delivery.js';
import { dialogueURL } from './film/dialogue.js';
import { effectsURL, scheduleFilm } from './film/sound.js';
import { design, factionOf } from '../armada/catalog.js';
import { cast, lines } from './script.js';
import { VOICE_SECONDS } from './voices/index.js';
import { filmFor } from './story.js';

// The packaged client hashes the score independently from the timing index.
const scoreVersions = {"1":"?v=5c2ce49ca877","2":"?v=46f1adf15e47","3":"?v=65f72bf2fadb","4":"?v=bde4c90a32b5","5":"?v=c32ef5388520","6":"?v=e88a9de753b0","7":"?v=b8dd3e4e784a","dawn":"?v=0802c42beb35","dusk":"?v=c3c12a823632","e12":"?v=62cd298a022f","e18":"?v=52f22714b43e","e24":"?v=9cd0ae1e103e","knocks":"?v=05a128c5ef7e","long-return":"?v=ef55c131bd4c","m10":"?v=0f4b2b9d9ab4","m11":"?v=98ff81c59c74","m12":"?v=e43074ae591f","m13":"?v=ca36690e14c0","m14":"?v=905ae092667e","m15":"?v=2f2bb133df8b","m16":"?v=948cebc3a11a","m17":"?v=524e07bc213f","m18":"?v=436a9e37ff38","m19":"?v=eb008a088677","m20":"?v=cf5ecf05e1dc","m21":"?v=5b642c4b4d58","m22":"?v=d72a487a290e","m23":"?v=ebc09b9e00d3","m24":"?v=e79be8e5b9ff","m7":"?v=85101f03f92f","m8":"?v=54e8d9567526","m9":"?v=39337b54463b","noon":"?v=b65b6ab4e7d5"};
const url = (key) => new URL('score/' + key + '.mp3' + (scoreVersions[key] ?? ''), import.meta.url);

// The rescue is one continuous stage clock. Captions can cross camera
// cuts, and the campaign ends before the trailer's title card.
const handoff = 1759 / 24;
export const rescuePlan = {
  reel: 'm9', mix: 'long-return', length: handoff,
  shots: [{ shot: 'rescue', start: 0, length: handoff }],
  captions: delivery.m9.captions,
};

// The locked picture has 478 frames. Make room for the pier collapse and
// the three gun reports between calls, also in the real-time fallback.
const opening = [
  [0.86, 6.32],
  [0.42, 12.28],
  [0.45, 478 / 24],
];
// Leave room for a reaction, a sound in the room, or a cut to silence.
const reaction = {
  evidence: 0.97, m9c: 2.38, m12b: 0.91, m12c: 1.04, m13c: 0.68,
  m17c: 0.87, m19b: 0.91, m21c: 0.87, m22c: 1.22, e24c: 0.89,
};

export function timeline(s, closing = false) {
  const cues = filmFor(s, closing);
  const music = s.mission > 6 ? (closing ? 'e' : 'm') + s.mission : closing ? 7 : s.mission;
  let elapsed = 0;
  const shots = cues.map(([shot, key], i) => {
    const locked = music === 1 && opening[i];
    const first = shot === 'evidence' ? cadence.testimony : music === 2 || music === 'm15' ? 2.4 : 0.9;
    const lead = locked ? locked[0] : i === 0 ? first : 0.14;
    const tail = i === cues.length - 1 ? (closing ? 3.5 : 1.1) : reaction[shot] ?? 0.22;
    const spoken = lead + VOICE_SECONDS[key] + tail;
    // The gate broadside finishes independently of the dockmaster's delivery.
    const length = locked ? locked[1] - elapsed : shot === 'fleet' ? Math.max(9.45, spoken) : spoken;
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

// Captions and effects use the same sample clock. Skipping cancels pending loads.
export function createRadio() {
  let ctx,
    enabled = false;
  const cache = new Map(),
    channels = new Map();
  function load(id) {
    if (!cache.has(id))
      cache.set(
        id,
        fetch(id instanceof URL ? id : url(id))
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
    if (!playing.stop) return;
    const { gain } = playing;
    const now = ctx.currentTime;
    if (fade) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, fade / 4);
    }
    playing.stop(now + fade);
  }
  function clear(fade = 0, keepWhistle = false) {
    for (const bus of [...channels.keys()]) if (!keepWhistle || bus !== 'whistle') stop(bus, fade);
  }
  function playClip(take, data, at = 0, offset = 0) {
    const source = ctx.createBufferSource();
    take.stop = (when) => source.stop(when);
    source.buffer = data;
    const gain = (take.gain = ctx.createGain());
    source.connect(gain).connect(ctx.destination);
    source.start(at, offset);
    return source;
  }
  async function play(id) {
    if (!enabled) return;
    const bus = id === 'knocks' ? 'knocks' : 'whistle';
    stop(bus, 0.06);
    const take = {};
    channels.set(bus, take);
    const data = await load(id);
    if (channels.get(bus) !== take) return;
    if (!data) return channels.delete(bus);
    const source = playClip(take, data);
    source.onended = () => {
      if (channels.get(bus) === take) channels.delete(bus);
    };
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
    film(plan, state, offset = 0) {
      if (!enabled) return null;
      clear(0.06);
      const take = {};
      channels.set('film', take);
      const ids = plan.mix ? [plan.mix] : [plan.music, effectsURL, dialogueURL(plan)].filter(Boolean);
      let start, shown = offset;
      Promise.all(ids.map(load)).then((data) => {
        // A skipped scene must never restart after a late fetch.
        if (channels.get('film') !== take) return;
        start = ctx.currentTime + 0.065;
        if (plan.mix) {
          if (data[0]) playClip(take, data[0], start, offset);
          return;
        }
        const buffers = new Map(ids.map((id, i) => [id, data[i]]));
        Object.assign(take, scheduleFilm(ctx, plan, state, buffers, start));
      });
      return () => {
        if (!enabled || channels.get('film') !== take) return null;
        if (start === undefined) return shown;
        // The audio device plays a few buffers behind the rendering thread.
        const time = ctx.getOutputTimestamp?.().contextTime ?? ctx.currentTime;
        // A device switch can temporarily reset the output timestamp.
        shown = Math.max(shown, offset + time - start);
        return shown;
      };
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
