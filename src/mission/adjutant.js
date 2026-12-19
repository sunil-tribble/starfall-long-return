import { briefings, signoffs, journals } from './adjutant-script.js';
import { alerts, monitor } from './adjutant-alerts.js';

const indexed = (group, fields) =>
  Object.fromEntries(Object.entries(fields).map(([n, text]) => [group + n, text]));

export const transmissions = {
  ...indexed('mission', briefings),
  ...indexed('act', signoffs),
  ...indexed('log', journals),
  ...alerts,
};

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

// One speaker and one media element shared by the briefing, tactical channel
// and debrief. The transmitted audio and video always share the same clock.
export function commandLink(panel, channel) {
  const video = panel.querySelector('video');
  const text = panel.querySelector('p');
  const poster = new URL('command-link/sunil.jpg', import.meta.url).href;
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
    host.prepend(panel);
    if (host === channel) {
      channel.dataset.actor = 'sunil';
      host.hidden = false;
    }
    panel.hidden = false;
    panel.classList.toggle('priority', !!urgent);
    panel.classList.toggle('personal', key.startsWith('log'));
    label.textContent = urgent ? 'Priority'
      : key.startsWith('mission') ? 'Briefing'
      : key.startsWith('act') ? 'Debrief'
      : key.startsWith('log') ? 'Personal log' : 'Tactical';
    text.textContent = transmissions[key];
    until = clock() + Math.max(3.2, text.textContent.split(/\s+/).length / 2.75 + 1);
    video.poster = poster;
    video.hidden = false;
    playing = true;
    video.src = new URL('command-link/' + key + '.mp4', import.meta.url).href;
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
