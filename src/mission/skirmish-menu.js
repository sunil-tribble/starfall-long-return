import { factions, portrait } from '../armada/catalog.js';
import { createConfluence } from './confluence.js';
import { createSkirmish, restoreSkirmish, objective, holdTime } from './skirmish.js';
export const $ = (id) => document.getElementById(id);
export const colors = ['#73e1ff', '#ff896c', '#d3a5ff'];
export const names = factions.map((label) => label.split(' ')[0]);
const slot = 'starfall.confluence.1';
const tips = ['Armored hulls  ·  +10% health', 'Living armor  ·  +10% speed', 'Fold optics  ·  +8% range'];
function readSave() {
  try {
    return restoreSkirmish(JSON.parse(localStorage.getItem(slot)));
  } catch {
    return null;
  }
}
export function save(s) {
  if (s.player == null || s.result) return false;
  try {
    localStorage.setItem(slot, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function openMenu(title, copy, actions, onClose = () => {}) {
  const dialog = $('modal');
  dialog.innerHTML = '<h2>' + title + '</h2>' + copy + '<footer></footer>';
  const footer = dialog.querySelector('footer');
  for (const [label, act] of actions) {
    const b = document.createElement('button');
    if (!footer.children.length) b.className = 'gold';
    b.textContent = label;
    b.onclick = () => {
      dialog.close();
      act?.();
    };
    footer.append(b);
  }
  dialog.oncancel = onClose;
  if (!dialog.open) dialog.showModal();
}
export function showRules(done) {
  openMenu(
    'Command guide',
    `
  <p><strong>Hold the line.</strong> Send armed ground troops into a relay to capture it. Aircraft support them. A growing ring shows the challenger. Crown pays double. Take the enemy's link to their Citadel and the isolated relays, factories and turrets go offline.</p>
  <p><strong>Expand.</strong> Select an engineer with E and place an outpost or a defensive Spire in a linked sector. Outposts add 20 supply and another production queue. Ore and gas arrive automatically every second.</p>
  <p><strong>Orders.</strong> Click or box-select, Shift to add, double-click for the same type. Right-click ground to move, an enemy to attack or a relay to capture. Q then click to attack-move. Shift queues waypoints. On touch, select an order and tap the map.</p>
  <p><strong>Reinforce.</strong> H selects your Citadel. Click a portrait to train. Shift-click orders five. Right-click terrain with a base selected to rally new troops. F selects your army. Ctrl + 1–9 saves a group, number recalls it.</p>
  <p><strong>Camera.</strong> WASD, middle drag, two-finger pan or click the minimap. Scroll or pinch to zoom. C follows a selected unit. Z and X orbit. V toggles the HUD. Tab resets the view. Space pauses while you give orders. Esc cancels targeting or opens the menu.</p>`,
    [['Return', done]],
    done,
  );
}
export async function choose() {
  const query = new URLSearchParams(location.search);
  const prior = readSave();
  let selected = prior?.player ?? 0;
  const modes = ['conquest', 'race'],
    levels = ['standard', 'cadet', 'veteran'];
  if (prior) {
    $('resume').hidden = false;
    $('resume').textContent =
      'Resume ' +
      names[selected] +
      ' · ' +
      Math.floor(prior.time / 60) +
      ':' +
      String(Math.floor(prior.time % 60)).padStart(2, '0');
  }
  $('choices').innerHTML = factions
    .map(
      (name, i) =>
        `<button style="--accent:${colors[i]}"><img src="${portrait(3, i)}" alt=""><b></b><span><strong><svg><use href="#fleet-${i}"/></svg>${name}</strong><em>${tips[i]}</em></span></button>`,
    )
    .join('');
  function select(i) {
    selected = i;
    [...$('choices').children].forEach((b, k) => {
      b.setAttribute('aria-pressed', i === k);
      b.querySelector('b').textContent = i === k ? 'YOU' : 'AI';
      b.onclick = () => select(k);
    });
  }
  select(selected);
  $('mode').onchange = () => {
    $('objective').textContent =
      'Destroy both enemy Citadels or link all seven relays for ' +
      holdTime +
      ' seconds.' +
      ($('mode').value === 'race' ? ' Reaching ' + objective + ' points also wins.' : ' No time limit.');
  };
  $('mode').onchange();
  $('rules').onclick = () => showRules();
  const s = await new Promise((resolve) => {
    $('watch').onclick = () => resolve(createConfluence());
    $('playMatch').onclick = () => {
      const begin = () => resolve(createSkirmish(selected, $('mode').value, $('difficulty').value));
      if (prior)
        openMenu(
          'Start a new match?',
          '<p>Saving this match will replace your previous skirmish. Campaign saves stay separate.</p>',
          [['New match', begin], ['Go back']],
        );
      else begin();
    };
    $('resume').onclick = () => resolve(prior);
    if (query.get('watch') === '1') $('watch').click();
    else if (prior && query.has('resume')) resolve(prior);
    else if (['0', '1', '2'].includes(query.get('faction'))) {
      resolve(
        createSkirmish(
          +query.get('faction'),
          modes.find((m) => query.get('mode') === m),
          levels.find((l) => query.get('difficulty') === l),
        ),
      );
    }
  });
  $('lobby').hidden = true;
  $('boot').hidden = false;
  if (s.player != null) {
    $('mobilize').textContent = factions[s.player];
    document.documentElement.style.setProperty('--own', colors[s.player]);
  }
  return s;
}
export function pauseMenu(s, setPause, paused) {
  setPause(true);
  const back = () => setPause(paused);
  const menu = () => pauseMenu(s, setPause, paused);
  const store = (leave) => {
    if (save(s)) {
      if (leave) location.assign('warfront.html');
      else
        openMenu(
          'Match saved',
          '<p>Resume from this browser on the skirmish screen.</p>',
          [['Continue', back]],
          back,
        );
    } else
      openMenu(
        'Unable to save',
        '<p>Browser storage is unavailable. Your current battle is still running locally.</p>',
        [['Return', back]],
        back,
      );
  };
  openMenu(
    'Tactical pause',
    '<p>' +
      factions[s.player] +
      ' · ' +
      s.difficulty +
      ' · ' +
      (s.mode === 'race' ? 'Relay race' : 'Conquest') +
      '</p>',
    [
      ['Continue', () => setPause(false)],
      ['Controls', () => showRules(menu)],
      ['Save', () => store(false)],
      ['Save & exit', () => store(true)],
      [
        'Surrender',
        () =>
          openMenu(
            'Surrender this battle?',
            '<p>Your last manual save will remain available.</p>',
            [
              ['Keep fighting', back],
              ['Surrender', () => location.assign('warfront.html')],
            ],
            back,
          ),
      ],
    ],
    back,
  );
}
export function ending(s) {
  const victor = s.result > 0 ? factions[s.result - 1] : '';
  const headline =
    s.result === s.player + 1 ? 'Victory' : s.reason === 'Mutual destruction' ? 'Draw' : 'Defeat';
  const breakdown = s.armies
    .map(
      (a) =>
        '<p><strong style="color:' +
        colors[a.side] +
        '">' +
        factions[a.side] +
        '</strong> &nbsp; ' +
        a.score +
        ' points · ' +
        s.losses[a.side] +
        ' lost</p>',
    )
    .join('');
  openMenu(headline, '<p>' + s.reason + (victor ? ' · ' + victor : '') + '</p>' + breakdown, [
    [
      'Rematch',
      () =>
        location.assign(
          'warfront.html?faction=' + s.player + '&difficulty=' + s.difficulty + '&mode=' + s.mode,
        ),
    ],
    ['Choose faction', () => location.assign('warfront.html')],
    ['View field'],
  ]);
}
