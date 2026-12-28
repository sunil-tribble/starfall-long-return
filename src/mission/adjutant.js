import { design, factionOf } from '../armada/catalog.js';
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

// The web pack stamps each edited clip independently of its transcript.
const clipVersions = {"act12":"?v=0ed42b091def","act18":"?v=478d1eb5ee70","act24":"?v=bee5ec64b7a1","act6":"?v=b1b54b2fe2fa","citadel":"?v=c44e8ea174b7","convoy":"?v=2919ec05de62","critical":"?v=0ab717c894ff","flanks":"?v=fa9db4573362","idle":"?v=78330f492ffe","log1":"?v=2cf248396b47","log2":"?v=a9fd27629ae6","log3":"?v=f7cf0db6d56f","log4":"?v=fbc7020f0f61","mission1":"?v=7ba34a2f33d9","mission10":"?v=0f27798e58bc","mission11":"?v=82a656fa6039","mission12":"?v=c75e8b99daaf","mission13":"?v=676b4f7b3f8b","mission14":"?v=bc2534ac7493","mission15":"?v=f27ce6b9338b","mission16":"?v=dd63447dd502","mission17":"?v=92fc2615d6f3","mission18":"?v=9bcf235b8059","mission19":"?v=62d4432024ff","mission2":"?v=e7026feb694f","mission20":"?v=99318f1b83c6","mission21":"?v=ec2e887d6cdd","mission22":"?v=8d4bb8e7ef9c","mission23":"?v=b6d88fd627ec","mission24":"?v=62d4432024ff","mission3":"?v=55592602a10e","mission4":"?v=04d2f889793b","mission5":"?v=4357fce73bde","mission6":"?v=bcc212c51e16","mission7":"?v=183248290109","mission8":"?v=6816e2a27e86","mission9":"?v=5b5e84718be5","oruun/act12":"?v=364e59a32f3e","oruun/act18":"?v=f0c72b1294f0","oruun/act24":"?v=8d535862f288","oruun/act6":"?v=8d04b552c8a5","oruun/citadel":"?v=c72553f8d561","oruun/convoy":"?v=4a3ac6590f03","oruun/critical":"?v=04912ba08ba3","oruun/flanks":"?v=53472597b090","oruun/idle":"?v=e55e6618c0ec","oruun/log1":"?v=8284dcd0e411","oruun/log2":"?v=f4692659770c","oruun/log3":"?v=36a7df48d25f","oruun/log4":"?v=2ef5aaca97de","oruun/mission1":"?v=49037bfa8e26","oruun/mission10":"?v=3c5977332edb","oruun/mission11":"?v=898d04b6ae08","oruun/mission12":"?v=8a521fc17e16","oruun/mission13":"?v=013d0ade0df7","oruun/mission14":"?v=1f3759c1046d","oruun/mission15":"?v=2e87f654b20f","oruun/mission16":"?v=8f6395f73260","oruun/mission17":"?v=60a07959f626","oruun/mission18":"?v=b5f8d0fbe791","oruun/mission19":"?v=78881a75ee37","oruun/mission2":"?v=7e769db3d738","oruun/mission20":"?v=21ff84cf7d87","oruun/mission21":"?v=75e2a006d412","oruun/mission22":"?v=f6ddd3954df3","oruun/mission23":"?v=5ebcfb03b295","oruun/mission24":"?v=78881a75ee37","oruun/mission3":"?v=fb9a87429b89","oruun/mission4":"?v=c5e907efb1f7","oruun/mission5":"?v=d8173aad3996","oruun/mission6":"?v=a96df7e4b0f0","oruun/mission7":"?v=37f74af2fc20","oruun/mission8":"?v=eee906d458b7","oruun/mission9":"?v=bbb105f358b2","oruun/stalled":"?v=df0d42ee468e","oruun/supply":"?v=5706ab63bbed","oruun/tier2":"?v=c405b8ff4b4a","oruun/tier3":"?v=484501b08ced","oruun/wave":"?v=a571cbe76792","serein/act12":"?v=3d41843d428a","serein/act18":"?v=94e1d2c62553","serein/act24":"?v=50ce735df9fa","serein/act6":"?v=4e6d0285d2d1","serein/citadel":"?v=2c81f855d2fa","serein/convoy":"?v=5546733b25c1","serein/critical":"?v=9ebf6798bfee","serein/flanks":"?v=ad7eaa24b8c1","serein/idle":"?v=468bb0d27289","serein/log1":"?v=0833cc27d453","serein/log2":"?v=9a51d9b55174","serein/log3":"?v=fbe91c823c7e","serein/log4":"?v=6e67b4f5336c","serein/mission1":"?v=71e1ab3dd98b","serein/mission10":"?v=ae98eba23e37","serein/mission11":"?v=c8293ef81f37","serein/mission12":"?v=755d0a6bd727","serein/mission13":"?v=2b5e06f9d1a6","serein/mission14":"?v=46d23d6bbb9a","serein/mission15":"?v=96cb1d341a46","serein/mission16":"?v=f830d232524b","serein/mission17":"?v=14a764218429","serein/mission18":"?v=a7dd19ade257","serein/mission19":"?v=79b0a94f0e18","serein/mission2":"?v=85202cf87922","serein/mission20":"?v=c17bd0230ce5","serein/mission21":"?v=1d0c8df31063","serein/mission22":"?v=cf5a387ee841","serein/mission23":"?v=85774a595840","serein/mission24":"?v=79b0a94f0e18","serein/mission3":"?v=1e7042c5aade","serein/mission4":"?v=ec9ae5e5ab19","serein/mission5":"?v=aa6336ee591a","serein/mission6":"?v=b22969e1a15c","serein/mission7":"?v=8052214daa4c","serein/mission8":"?v=05143e1643a6","serein/mission9":"?v=c99a2df55b66","serein/stalled":"?v=1d398f24cf82","serein/supply":"?v=e090c3a00ba6","serein/tier2":"?v=5edf5a8c0e71","serein/tier3":"?v=7ce1aab88cc5","serein/wave":"?v=92b7b7b41ede","stalled":"?v=daf0cc1d7742","supply":"?v=e94dd4fb5c30","tier2":"?v=b456f0fbf250","tier3":"?v=49f00f7518b4","wave":"?v=cff1d6edae30"};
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
    src: new URL(key + '.mp4' + (clipVersions[actor.folder + key] ?? ''), dir).href,
    poster: new URL(actor.poster, dir).href,
    text: transmissions[key],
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

// The recordings use the fleet’s original callsigns. Resolve labels at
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
