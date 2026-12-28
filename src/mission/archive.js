import { reelPlan } from './film/reels.js';
import { archive as campaign, archiveKey, read, number } from './campaign.js';
import { histories, witnesses, dispatches } from './chronicle.js';

const $ = (selector) => document.querySelector(selector);
const archive = $('#warArchive');
const trigger = $('#archive');
const tabs = $('.archive-tabs');
const scroll = $('.archive-scroll');
const close = $('.archive-close');

if (!Array.isArray(histories) || histories.length !== 3)
  throw Error('War Archive needs the three fleet histories.');

let active = 0;
let returnFocus;
let paused = [];
const tabButtons = [];
const panels = [];

const art = [
  { src: 'src/mission/war-archive/cairn-combine.jpg', alt: 'Cairn Combine armored war machine' },
  { src: 'src/mission/war-archive/serein-clade.jpg', alt: 'Serein Clade winged warform' },
  { src: 'src/mission/war-archive/oruun-fold.jpg', alt: 'Oruun Fold crystalline fleet form' },
];

function node(tag, className, text) {
  const out = document.createElement(tag);
  if (className) out.className = className;
  if (text !== undefined) out.textContent = text;
  return out;
}

function external(text, href) {
  const link = node('a', null, text);
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}

const ccBy = 'https://creativecommons.org/licenses/by/4.0/';
const derelictCredits = [
  {
    title: 'XYZSchool_HW9',
    artist: 'Kotyambuss (@k.suhoveev2000)',
    source: 'https://sketchfab.com/3d-models/xyzschool-hw9-3184d9aaf534443fb30348e2c4f3b1f8',
    changes: 'Adapted for Starfall with a new finish, cinematic lighting, staging and animation.',
  },
  {
    title: 'FREE CHARACTER BOT BLAST R-325 BY Oscar CREATIVO',
    artist: 'OSCAR CREATIVO (@oscar_creativo)',
    source:
      'https://sketchfab.com/3d-models/free-character-bot-blast-r-325-by-oscar-creativo-7c3843d203aa4044ae38f7a74645b345',
    changes: 'Adapted for Starfall with a texture revision, cinematic lighting, staging and animation.',
  },
  {
    title: 'Sci-Fi Thing 01',
    artist: 'Giimann (@giimann)',
    source: 'https://sketchfab.com/3d-models/sci-fi-thing-01-9e92d6930e27476ca3fe1837c962a724',
    changes: 'Adapted for Starfall with a new finish, cinematic lighting, staging and animation.',
  },
  {
    title: 'T-108 BV',
    artist: 'Se_Oscar_Ya (@Se_Oscar_Ya)',
    source: 'https://sketchfab.com/3d-models/t-108-bv-364ede4b2b5648559cd462d9890ffefc',
    changes: 'Adapted for Starfall with cinematic lighting, staging and animation.',
  },
  {
    title: 'Machinery',
    artist: 'zhuoyi0904',
    source: 'https://sketchfab.com/3d-models/machinery-fb088e01bbbb4c41b97c2f2e4df85884',
    changes: 'Adapted for Starfall with cinematic lighting, staging and animation.',
  },
];

function derelictCreditPanel() {
  const credits = node('details', 'archive-credits');
  const summary = node('summary');
  summary.append(
    node('span', null, 'The Ninth Fleet — cinematic credits'),
    node('small', null, 'Adapted models'),
  );
  const body = node('div', 'archive-credits-body');
  body.append(
    node(
      'p',
      'archive-credits-intro',
      'Official Sketchfab downloads adapted for the Cairn Combine film sequence. Source titles, creators, licenses and Starfall changes are recorded below.',
    ),
  );
  const list = node('ul', 'archive-credit-list');
  derelictCredits.forEach(({ title, artist, source, changes }) => {
    const item = node('li', 'archive-credit-item');
    const meta = node('p', 'archive-credit-meta');
    meta.append(external(title, source), ' by ', artist, ' · ', external('CC BY 4.0', ccBy));
    item.append(meta, node('p', null, changes));
    list.append(item);
  });
  const drone = node('p', 'archive-credit-item archive-credit-drone');
  drone.append(
    external('SciFi Drone', 'https://sketchfab.com/3d-models/scifi-drone-e5efecf43ca74d2898a9053bd51f7f76'),
    ' by Badge (@badge3dart) appeared in an earlier cut of The Derelict. Used under ',
    external('Sketchfab Free Standard terms', 'https://sketchfab.com/licenses'),
    '. Starfall added lighting, staging and animation.',
  );
  const command = node('p', 'archive-credit-item archive-credit-command');
  command.append(
    'Sen’s command-frame armor adapts ',
    external(
      'IRONVEX // The Bronze Colossus',
      'https://sketchfab.com/3d-models/ironvex-the-bronze-colossus-b9624e5b205f4da8b732ac7b76f06179',
    ),
    ' by 6 (@Atahan3D), licensed under ',
    external('CC BY 4.0', ccBy),
    '. Starfall adjusts the proportions and finish, splits the sculpt into seven moving sections and adds mechanical joints, cabling, a receiver and a signal charge.',
  );
  body.append(list, drone, command);
  credits.append(summary, body);
  return credits;
}

const recording = node('details', 'archive-film');
const reel = node('video');
reel.controls = reel.playsInline = true;
reel.setAttribute('aria-label', 'The Derelict, opening of The Grave of Fleets');
recording.append(node('summary', null, 'Watch The Derelict   /   Mission 07   ·   ' + Math.round(reelPlan({ mission: 7 }).length) + ' sec'), reel);
recording.addEventListener('toggle', () => {
  if (!recording.open) return reel.pause();
  if (!reel.src) {
    const track = node('track');
    track.kind = 'captions';
    track.srclang = 'en';
    track.label = 'English';
    track.default = true;
    track.src = 'src/mission/derelict.vtt?v=7ffd6755df5b';
    reel.append(track);
    reel.src = 'src/mission/derelict.mp4?v=35f0b8587ff3';
  }
  recording.scrollIntoView({ block: 'nearest' });
  reel.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
});

function portrait(index) {
  const frame = node('figure', 'archive-portrait archive-portrait-' + index);
  const image = document.createElement('img');
  image.src = art[index].src;
  image.alt = art[index].alt;
  image.decoding = 'async';
  frame.append(image);
  return frame;
}

function show(index, focus = false) {
  recording.open = false;
  active = (index + histories.length) % histories.length;
  tabButtons.forEach((tab, n) => {
    const selected = n === active;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panels[n].hidden = !selected;
  });
  scroll.scrollTop = 0;
  if (focus) tabButtons[active].focus();
}

function pauseVideo() {
  paused = [...document.querySelectorAll('video')].filter((video) => !video.paused && !video.ended);
  paused.forEach((video) => video.pause());
}

function resumeVideo() {
  // A menu refresh can toggle hidden while the dossier is open; restore the
  // exact media that was playing when the player entered the archive.
  paused.filter((video) => video.isConnected).forEach((video) => video.play().catch(() => {}));
  paused = [];
}

histories.forEach((history, index) => {
  const tab = node('button', 'archive-tab');
  tab.type = 'button';
  tab.id = 'archive-tab-' + index;
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', 'archive-panel-' + index);
  tab.append(node('b', null, String(index + 1).padStart(2, '0')), node('span', null, history.name));
  tab.addEventListener('click', () => show(index));
  tab.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      show(index + 1, true);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      show(index - 1, true);
    } else if (event.key === 'Home') {
      event.preventDefault();
      show(0, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      show(histories.length - 1, true);
    }
  });
  tabs.append(tab);
  tabButtons.push(tab);

  const panel = node('article', 'archive-panel archive-faction-' + index);
  panel.id = 'archive-panel-' + index;
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  panel.tabIndex = 0;
  const hero = node('header', 'archive-hero');
  const identity = node('div', 'archive-identity');
  identity.append(
    node('small', 'archive-classification', 'FLEET DOSSIER  /  ' + String(index + 1).padStart(2, '0')),
    node('h3', null, history.name),
    node('p', 'archive-epithet', history.epithet),
    node('p', 'archive-prologue', history.prologue),
  );
  hero.append(portrait(index), identity);
  const chronicle = node('ol', 'archive-chronicle');
  history.chapters.forEach(([title, copy], chapter) => {
    const entry = node('li');
    const meta = node('small', null, 'RECORD ' + String(chapter + 1).padStart(2, '0'));
    entry.append(meta, node('h4', null, title), node('p', null, copy));
    chronicle.append(entry);
  });
  const maxim = node('blockquote', 'archive-maxim');
  maxim.append(node('small', null, 'COMMON OATH'), node('p', null, history.maxim));
  const signals = node('section', 'archive-signals');
  signals.hidden = true;
  panel.append(hero, signals, chronicle, maxim);
  if (index === 0) {
    hero.after(recording);
    panel.append(derelictCreditPanel());
  }
  scroll.append(panel);
  panels.push(panel);
});

trigger.addEventListener('click', () => {
  // Snapshot the winning routes each time. A replay can change one of them.
  const { cleared } = campaign(read(archiveKey));
  panels.forEach((panel, faction) => {
    const signals = panel.querySelector('.archive-signals');
    const accounts = dispatches(cleared, faction).reverse();
    signals.replaceChildren();
    signals.hidden = !accounts.length;
    if (signals.hidden) return;
    signals.append(node('h4', null, witnesses[faction]));
    accounts.forEach(([mission, text], i) => {
      const entry = node('details');
      entry.open = i === 0;
      entry.append(
        node('summary', null, 'Intercept  /  Operation ' + number(mission)),
        node('p', null, text),
      );
      signals.append(entry);
    });
  });
  returnFocus = document.activeElement;
  pauseVideo();
  show(active);
  archive.showModal();
  close.focus();
});

close.addEventListener('click', () => archive.close());
archive.addEventListener('cancel', (event) => {
  event.preventDefault();
  archive.close();
});
archive.addEventListener('close', () => {
  recording.open = false;
  reel.pause();
  resumeVideo();
  if (returnFocus?.isConnected) returnFocus.focus();
  returnFocus = undefined;
});

show(0);
