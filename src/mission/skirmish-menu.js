import { siegeFactor, siegeRangeBonus } from './tactics.js';
import { factions, portrait } from '../armada/catalog.js';
import { createConfluence } from './confluence.js';
import { createSkirmish, restoreSkirmish, objective, holdTime } from './skirmish.js';
import { fieldRate } from './skirmish-prices.js';
import { ARMY_SIZE, GRAND_SIZE, createLegions } from './legions.js';
export const $ = (id) => document.getElementById(id);
export const colors = ['#73e1ff', '#ff896c', '#d3a5ff'];
export const names = factions.map((label) => label.split(' ')[0]);
export const formatCount = new Intl.NumberFormat('en-US').format;
export const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const slot = 'starfall.confluence.1';
const tips = ['+10% hull · Base resupply', '+10% speed · Pack healing', '+8% range in formation'];
function readSave() {
  try {
    return restoreSkirmish(JSON.parse(localStorage.getItem(slot)));
  } catch {
    return null;
  }
}
export function save(s) {
  if (s.player == null || s.result || s.mode === 'legions') return false;
  try {
    localStorage.setItem(slot, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function openMenu(title, copy, actions, onClose = () => {}) {
  const dialog = $('modal');
  dialog.innerHTML = '<h2 id="modalTitle">' + title + '</h2>' + copy + '<footer></footer>';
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
  // On a long guide the browser focuses Return and scrolls past the
  // instructions. Start at the heading and leave Return one Tab away.
  if (dialog.scrollTop) {
    const heading = $('modalTitle');
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    dialog.scrollTop = 0;
  }
}
export function showRules(done) {
  openMenu(
    'Command guide',
    `
  <p><strong>Hold the line.</strong> Send armed ground troops into a relay to capture it. Aircraft support them. A growing ring shows the challenger. Crown pays double. Take the enemy's link to their Citadel and the isolated relays, factories and turrets go offline.</p>
  <p><strong>Expand.</strong> Press E to place a defensive Spire or an outpost. Each outpost adds 20 supply and a queue. Build at a linked relay to earn an extra ${fieldRate.ore} ore and ${fieldRate.gas} gas per second. A home outpost stays online through supply cuts. Select the resource bar for a breakdown.</p>
  <p><strong>Research.</strong> A tier upgrade occupies one queue and unlocks units at all bases. Tier 2 adds siege and air support. Tier 3 brings heavy armor and capital ships.</p>
  <p><strong>Siege.</strong> Tier 2 guns gain ${siegeRangeBonus} tiles of range and deal ${siegeFactor}× base damage against buildings. Use Focus fire on a Spire or Citadel. On the way, guns stop to fire at nearby ground troops and then resume the attack. Keep infantry on your relays.</p>
  <p><strong>Cairn.</strong> Reload 8% faster within 9 tiles of a connected base. Outside, reload 8% slower. Ground troops on your uncontested territory halve that penalty.</p>
  <p><strong>Serein.</strong> Keep fighters within 5 tiles of a squadmate to heal 1 HP per second. Hit one target together for 10% more damage.</p>
  <p><strong>Oruun.</strong> Stay within 5 tiles of another fighter for 8% more range. If enemies get behind you, crossfire deals 12% more damage.</p>
  <p><strong>Orders.</strong> Click or box-select, Shift to add, double-click for the same type. Right-click ground to move, an enemy to attack or a relay to capture. Q then click to attack-move. Shift queues waypoints. On touch, select an order and tap the map.</p>
  <p><strong>Reinforce.</strong> H selects your Citadel. Click a portrait to train. Shift-click orders five. Right-click terrain with a base selected to rally new troops. F selects your army. Ctrl + 1–9 saves a group, number recalls it.</p>
  <p><strong>Camera.</strong> WASD, middle drag, two-finger pan or click the minimap. Scroll or pinch to zoom. C follows a selected unit. Z and X orbit. V toggles the HUD. Tab resets the view. Space pauses while you give orders. Esc cancels targeting or opens the menu.</p>`,
    [['Return', done]],
    done,
  );
}
export async function choose(onCinematicCharge) {
  const query = new URLSearchParams(location.search);
  const grand = query.get('mode') === 'legions';
  const prior = !grand && readSave();
  document.body.classList.toggle('grand', grand);
  if (grand) {
    document.title = 'Starfall · Grand Battle';
    document.querySelector('.fronts a').removeAttribute('aria-current');
    document.querySelector('.fronts a:last-child').setAttribute('aria-current', 'page');
    document.querySelector('h1').textContent = 'GRAND BATTLE';
    document.querySelector('#boot .eyebrow').textContent = 'STARFALL  /  GRAND BATTLE';
    document.querySelector('#boot a').href = 'warfront.html?mode=legions';
    $('display').setAttribute('aria-label', 'Grand Battle battlefield');
    $('cinema').title = 'Follow the fighting without the HUD (J)';
    $('cinema').setAttribute('aria-keyshortcuts', 'J');
    $('intro').textContent = 'Lead 36,000 ground troops, 10,000 aircraft and 4,000 ships. Destroy both rival armies to win.';
    $('phase').textContent = 'Deploying ' + formatCount(ARMY_SIZE * factions.length) + ' units…';
    document.querySelector('.settings').hidden = true;
    $('watch').textContent = 'Watch with sound';
    $('watch').title = 'Start a full charge in Cinema. Press J to take command.';
    $('doctrine').hidden = false;
    $('playMatch').firstChild.textContent = 'Command army ';
  }
  let selected = prior?.player ?? 0;
  const modes = ['conquest', 'race'],
    levels = ['standard', 'cadet', 'veteran'];
  if (prior) {
    $('resume').hidden = false;
    $('resume').textContent = 'Resume ' + names[selected] + ' · ' + clock(prior.time);
  }
  const fronts = ['Southwest ridge', 'Southeast ridge', 'Northern approach'];
  $('choices').innerHTML = factions
    .map(
      (name, i) =>
        `<button style="--accent:${colors[i]}"><img src="${portrait(grand ? 9 : 3, i)}" alt=""><b></b><span><strong><svg><use href="#fleet-${i}"/></svg>${name}</strong><em>${grand ? fronts[i] : tips[i]}</em></span></button>`,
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
  $('rules').onclick = () => grand ? battleGuide() : showRules();
  const s = await new Promise((resolve) => {
    $('watch').onclick = () => {
      if (!grand) return resolve(createConfluence());
      // Unlock audio on the initiating gesture, before the roster loads.
      onCinematicCharge();
      resolve(createLegions(selected));
    };
    $('playMatch').onclick = () => {
      if (grand) return resolve(createLegions(selected));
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
    if (!grand && query.get('watch') === '1') $('watch').click();
    else if (prior && query.has('resume')) resolve(prior);
    else if (['0', '1', '2'].includes(query.get('faction'))) {
      resolve(
        grand ? createLegions(+query.get('faction')) : createSkirmish(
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
  if (s.mode === 'legions') {
    openMenu('Grand Battle', '<p>Orders given during a pause take effect when you resume. Leaving this battle ends it.</p>', [
      ['Continue', () => setPause(false)],
      ['Controls', () => battleGuide(menu)],
      ['Restart', () => rematch(s)],
      ['Leave battle', () => location.assign('warfront.html?mode=legions')],
    ], back);
    return;
  }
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
function battleGuide(done) {
  openMenu('Grand Battle', `
    <p>Your ${formatCount(ARMY_SIZE)} units start in formation on a ${GRAND_SIZE} × ${GRAND_SIZE} field. Defeat both rivals without reinforcements. Choose <strong>Charge (G)</strong> to attack, or <strong>Start</strong> to hold the line.</p>
    <p><strong>Timing.</strong> Each wing needs time to form up when it leaves the line. Sending the fleet alone can draw both rivals toward your reserves. Keep an escort screen and time the ground advance to meet it.</p>
    <p><strong>Flanks.</strong> Send a wing or artillery ahead and watch the enemy aircraft. Your rivals can hold back their center and send an extra flight to the threatened flank. Watch for Oruun escorts ahead of their battleships. After the first air pass, advance your center to draw out the reserves.</p>
    <p><strong>Cairn.</strong> Keep a heavy, siege battery, battleship or carrier near your front line to supply ammunition. Isolated troops reload more slowly.</p>
    <p><strong>Serein.</strong> Close with both wings. After reloading, fighters regenerate within 5 tiles of a squadmate. Pull back to heal. Synchronized volleys still deal extra damage.</p>
    <p><strong>Oruun.</strong> Use your longer range to fire first. Guard your rear. You take 6% more damage if a second unit from the attacking army gets at least 1 tile behind you and stays within 5 tiles.</p>
    <p><strong>Take command.</strong> Tap a group or press 1–4 for left, center, right or support. <strong>5</strong> selects the air wing. <strong>6</strong> selects the fleet. F selects everyone. Drag a box for a smaller force. Hold Shift to add units.</p>
    <p><strong>Orders.</strong> Tap Attack (Q), then an enemy or destination. You can also right-click to attack or right-drag to set facing. Move (M) avoids combat. H holds position and R regroups. L, B and N form a line, wedge or column.</p>
    <p><strong>View.</strong> Scroll or pinch to zoom. Pan with WASD, two fingers or the minimap. Press C or tap a group twice to center it. Tab shows the field. <strong>Cinema (J)</strong> follows the action. Space pauses for orders.</p>`,
    [['Return', done]], done);
}
function rematch(s) {
  const url = new URL('warfront.html', location.href);
  url.searchParams.set('mode', s.mode);
  url.searchParams.set('faction', s.player);
  if (s.difficulty) url.searchParams.set('difficulty', s.difficulty);
  location.assign(url);
}
export function battleReport(s) {
  const survivors = s.units.length;
  const air = s.units.filter((u) => u.wing === 'air').length;
  const fleet = s.units.filter((u) => u.wing === 'fleet').length;
  const standing = survivors
    ? `<p>Survivors &nbsp; ${formatCount(survivors - air - fleet)} ground · ${formatCount(air)} aircraft · ${formatCount(fleet)} ${fleet === 1 ? 'ship' : 'ships'}</p>`
    : '';
  return `<table class="battle-report">
    <thead><tr><th>Army</th><th>Standing</th><th>Lost</th><th>Kills</th></tr></thead>
    <tbody>${s.armies.map(({ side, count: left, kills }) => `<tr>
      <th scope="row" style="color:${colors[side]}">${names[side]}${side === s.player ? ' (You)' : ''}</th>
      <td>${formatCount(left)}</td><td>${formatCount(s.losses[side])}</td><td>${formatCount(kills)}</td>
    </tr>`).join('')}</tbody>
  </table>${standing}`;
}
export function ending(s) {
  const grand = s.mode === 'legions';
  const victor = s.result > 0 ? factions[s.result - 1] : '';
  const headline =
    s.result === s.player + 1 ? 'Victory' : (grand ? s.result < 0 : s.reason === 'Mutual destruction') ? 'Draw' : 'Defeat';
  const breakdown = grand ? battleReport(s) : s.armies
    .map(
      (a) =>
        '<p><strong style="color:' +
        colors[a.side] +
        '">' +
        factions[a.side] +
        '</strong> &nbsp; ' +
        a.score + ' points · ' +
        s.losses[a.side] +
        ' lost</p>',
    )
    .join('');
  const summary = s.reason + (victor ? ' · ' + victor : '') + (grand ? ' · ' + clock(s.time) : '');
  openMenu(headline, '<p>' + summary + '</p>' + breakdown, [
    ['Rematch', () => rematch(s)],
    ['Choose faction', () => location.assign(grand ? 'warfront.html?mode=legions' : 'warfront.html')],
    ['View field'],
  ]);
}
