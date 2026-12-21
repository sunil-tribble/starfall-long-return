import { design, factionOf } from '../armada/catalog.js';
import { arrival, briefings, signoffs, journals } from './adjutant-script.js';
import { alerts, monitor } from './adjutant-alerts.js';

const indexed = (group, fields) =>
  Object.fromEntries(Object.entries(fields).map(([n, text]) => [group + n, text]));

export const transmissions = {
  ...indexed('mission', briefings),
  ...indexed('act', signoffs),
  ...indexed('log', journals),
  ...alerts,
};

const adjutants = [
  { id: 'sunil', name: 'Sunil', folder: '', poster: 'sunil.jpg' },
  { id: 'serein', name: 'Vesh', folder: 'serein/', poster: 'poster.jpg' },
  { id: 'oruun', name: 'Ilyr', folder: 'oruun/', poster: 'poster.jpg' },
];

export const adjutantFor = state => adjutants[factionOf(state)];

export function transmission(key, state) {
  const actor = adjutantFor(state);
  const dir = new URL('command-link/' + actor.folder, import.meta.url);
  return {
    actor,
    src: new URL(key + '.mp4', dir).href,
    poster: new URL(actor.poster, dir).href,
    text: key === 'mission1' && actor !== adjutants[0] ? arrival : transmissions[key],
  };
}

// Keep this clock outside the 20 Hz simulation. A 4× battle should never speed
// up speech, and a warning that was missed during a conversation goes stale.
export function director(state, resume) {
  const scan = monitor(state);
  let intro = !resume;
  let waiting;
  return function next(s, occupied, crewDue) {
    const signal = scan(s);
    if (signal?.urgent) {
      waiting = null;
      return signal;
    }
    if (signal) waiting = { ...signal, expires: s.time + 7 };
    if (occupied) return;
    if (intro) {
      intro = false;
      return { key: 'mission' + s.mission };
    }
    if (crewDue || !waiting) return;
    const report = waiting;
    waiting = null;
    if (report.expires > s.time) return report;
  };
}

// The recordings use the harbor crews' old callsigns. Resolve labels at
// playback, since restoring a checkpoint can change the current fleet.
export function channelLabel({ key, urgent }, state) {
  if (urgent) return 'Priority';
  const unit = (kind) => design(kind, factionOf(state)).name;
  if (['stalled', 'idle', 'mission11', 'mission14', 'mission16', 'mission22'].includes(key))
    return 'Engineer · ' + unit(0);
  if (key === 'tier2') return unit(2) + ' + ' + unit(4);
  if (key === 'tier3') return unit(8) + ' + ' + unit(9);
  if (key.startsWith('mission')) return 'Briefing';
  if (key.startsWith('act')) return 'Debrief';
  return key.startsWith('log') ? 'Personal log' : 'Tactical';
}

// One speaker and one media element shared by the briefing, tactical channel
// and debrief. The transmitted audio and video always share the same clock.
export function commandLink(panel, channel, current) {
  const video = panel.querySelector('video');
  const text = panel.querySelector('p');
  const name = panel.querySelector('strong');
  const label = panel.querySelector('small');
  const clock = () => performance.now() / 1000;
  let until = 0, playing = false, suspended = 0;
  const live = () => !panel.hidden && panel.parentNode === channel;
  function stop() {
    if (live()) {
      channel.hidden = true;
      delete channel.dataset.actor;
    }
    playing = false;
    suspended = 0;
    panel.hidden = true;
    panel.remove();
    video.pause();
    if (video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
    }
  }
  function play() {
    const src = video.src;
    video.play().catch((e) => {
      if (e.name !== 'AbortError' && video.src === src) playing = false;
    });
  }
  function show({ key, urgent }, host = channel) {
    stop();
    const state = current();
    const cue = transmission(key, state);
    panel.dataset.actor = cue.actor.id;
    panel.setAttribute('aria-label', 'Adjutant ' + cue.actor.name);
    name.textContent = cue.actor.name;
    host.prepend(panel);
    if (host === channel) {
      channel.dataset.actor = cue.actor.id;
      host.hidden = false;
    }
    panel.hidden = false;
    panel.classList.toggle('priority', !!urgent);
    panel.classList.toggle('personal', key.startsWith('log'));
    label.textContent = channelLabel({ key, urgent }, state);
    text.textContent = cue.text;
    until = clock() + Math.max(3.2, text.textContent.split(/\s+/).length / 2.75 + 1);
    video.poster = cue.poster;
    video.hidden = false;
    playing = true;
    video.src = cue.src;
    play();
  }
  video.onended = () => { playing = false; };
  video.onerror = () => {
    if (!video.error) return;
    playing = false;
    video.hidden = true;
  };
  return {
    show, stop,
    mute(value) { video.muted = value; },
    suspend(value) {
      if (panel.hidden || value === !!suspended) return;
      if (value) {
        suspended = clock();
        video.pause();
      } else {
        until += clock() - suspended;
        suspended = 0;
        if (playing) play();
      }
    },
    busy() {
      if (!live()) return false;
      if (suspended || clock() < until || (playing && clock() < until + 12)) return true;
      stop();
      return false;
    },
  };
}
