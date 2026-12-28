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
    const credit = node('p', 'archive-credit');
    const source = node('a', null, 'Ironvex // The Bronze Colossus');
    source.href =
      'https://sketchfab.com/3d-models/ironvex-the-bronze-colossus-b9624e5b205f4da8b732ac7b76f06179';
    const license = node('a', null, 'CC BY 4.0');
    license.href = 'https://creativecommons.org/licenses/by/4.0/';
    for (const link of [source, license]) {
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    credit.append(
      'Sen’s armor adapts ',
      source,
      ' by 6 (@Atahan3D), licensed under ',
      license,
      '. Starfall changed the proportions, surface finish and joints and animated the model.',
    );
    panel.append(credit);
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
  resumeVideo();
  if (returnFocus?.isConnected) returnFocus.focus();
  returnFocus = undefined;
});

show(0);
