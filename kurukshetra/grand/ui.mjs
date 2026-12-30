import { names } from './roster.mjs';
import { powerSpec, powerState } from './powers.mjs';

export const $ = id => document.getElementById(id);
export const formatCount = new Intl.NumberFormat('en-US').format;
export const clock = time => Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0');

export function mapGround(canvas) {
  const ctx = canvas.getContext('2d');
  const n = canvas.width;
  const wash = ctx.createRadialGradient(n * .5, n * .5, 0, n * .5, n * .5, n * .72);
  wash.addColorStop(0, '#946a3d');
  wash.addColorStop(1, '#36281d');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, n, n);
  ctx.strokeStyle = '#fdd89045';
  ctx.lineWidth = .8;
  for (const r of [n / 6, n / 3]) {
    ctx.beginPath();
    ctx.arc(n / 2, n / 2, r, 0, 2 * Math.PI);
    ctx.stroke();
  }
}

export function impact(p, brief = false) {
  const results = [];
  if (p.cancelled) results.push('Interrupted');
  if (p.kills) results.push(formatCount(p.kills) + ' slain');
  if (p.shielded) results.push(formatCount(p.shielded) + ' shielded');
  if (p.moved != null) results.push(p.moved + (p.moved === 1 ? ' ally moved' : ' allies moved'));
  if (p.hits) results.push(formatCount(p.hits) + ' hit');
  if (p.absorbed || p.kind === 'K16' && p.count)
    results.push(formatCount(Math.round(p.absorbed)) + (p.kind === 'K16' ? ' prevented' : ' absorbed'));
  if (p.damage) results.push(formatCount(Math.round(p.damage)) + ' damage');
  if (!results.length) return p.count ? 'No hits' : 'Invoked';
  return brief ? results[0] : results.join(' · ');
}

function powers(s, side) {
  return s.heroes[side].map((_, slot) => {
    const p = powerState(s, side, slot);
    return p ? '<span><strong>' + powerSpec(side, slot).name + '</strong><br>' + impact(p) + '</span>' : '';
  }).join('');
}

export function menu(s, resume) {
  const dialog = $('modal');
  const ended = s.result;
  const title = ended ? ended < 0 ? 'Draw' : ended === s.player + 1 ? 'Victory' : 'Defeat' : 'War council';
  dialog.innerHTML = `
    <div class="eyebrow">Grand Battle &nbsp; · &nbsp; ${clock(s.time)}</div>
    <h2 id="modalTitle">${title}</h2>
    <div class="report">
    <div class="tallies">${s.armies.map(a => `<div>
      <strong>${names[a.side]}</strong><b>${formatCount(a.count)} left</b>
      <span>${formatCount(s.losses[a.side])} fallen</span>
      ${powers(s, a.side)}
    </div>`).join('')}</div>
    ${ended ? '<p>' + (ended < 0 ? s.reason + '.' : 'The ' + names[ended - 1] + ' hold the field.') + '</p>' : `
    <p>Destroy the enemy army. You command 75,000 units across six wings.</p>
    <p>${s.player
      ? 'Kauravas move 10% faster. Keep them together to recover health between volleys and focus fire for extra damage.'
      : 'Pandavas have 10% more health. Keep troops near elephants, artillery or capital ships to maintain their firing rate.'}</p>
    <p><strong>7, 8, 9, 0</strong> or a portrait tap selects a champion. <strong>E</strong> selects ${s.player ? 'Ashwatthama' : 'Krishna'}. Giving wing orders keeps your chosen champion ready.</p>
    <p><strong>Y</strong> uses a skill that recharges. <strong>R</strong> spends the champion’s one divine charge, shown as a gold diamond. Tap the info button to see effects and results.</p>
    <p>Aim inside the gold ring on the field or map. Cancel aim with <strong>×</strong> or <strong>Esc</strong>. Ending an active power with <strong>×</strong> spends its charge.</p>
    <p><strong>F</strong> selects the army. <strong>1–6</strong> select a wing. Drag a box or double-click a unit to select its kind. Hold Shift to add.</p>
    <p><strong>G</strong> charges. <strong>T</strong> rallies. Right-click to advance and fight, or right-drag to face the ranks. On touch, tap Attack or Move before picking a target.</p>
    <p>Pan with <strong>WASD</strong>, middle drag or the map. Scroll or pinch to zoom. Press <strong>C</strong> to center, <strong>Z / X</strong> to orbit, <strong>V</strong> to hide controls and <strong>Space</strong> to pause.</p>
    <p><strong>J</strong> toggles Cinema. Champions cast automatically in Cinema.</p>`}
    </div>
    <footer>
      <button class="gold" id="return">${ended ? 'View field' : 'Return'}</button>
      <button id="restart">Restart</button>
      <a href="?side=${1 - s.player}">Switch sides</a>
      <a href="../index.html">Exit</a>
    </footer>`;
  $('restart').onclick = () => location.reload();
  $('return').onclick = () => dialog.close();
  dialog.onclose = resume;
  dialog.showModal();
  dialog.scrollTop = 0;
}
