import { names } from './roster.mjs';
import { ultimates } from './powers.mjs';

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

function impact(s, side) {
  const p = s.powers[side];
  if (!p) return '';
  const outcome = p.cancelled && !p.count ? 'Interrupted' : formatCount(p.kills) + ' slain';
  const secondary = side ? formatCount(p.hits) + ' hit' : formatCount(p.shielded) + ' shielded';
  return '<span>' + ultimates[side].name + '</span><span>' + outcome + ' · ' + secondary + '</span>';
}

export function menu(s, resume) {
  const dialog = $('modal');
  const ended = s.result;
  const title = ended ? ended < 0 ? 'Draw' : ended === s.player + 1 ? 'Victory' : 'Defeat' : 'War council';
  dialog.innerHTML = `
    <div class="eyebrow">Grand Battle &nbsp; · &nbsp; ${clock(s.time)}</div>
    <h2 id="modalTitle">${title}</h2>
    <div class="tallies">${s.armies.map(a => `<div>
      <strong>${names[a.side]}</strong><b>${formatCount(a.count)} left</b>
      <span>${formatCount(s.losses[a.side])} fallen</span>
      ${impact(s, a.side)}
    </div>`).join('')}</div>
    ${ended ? '<p>' + (ended < 0 ? s.reason + '.' : 'The ' + names[ended - 1] + ' hold the field.') + '</p>' : `
    <p>Destroy the enemy army. You command 75,000 units across six wings. The enemy advances as soon as the battle starts.</p>
    <p>${s.player
      ? 'Kauravas move 10% faster. Keep them together to recover health between volleys and focus fire for extra damage.'
      : 'Pandavas have 10% more health. Keep troops near elephants, artillery or capital ships to maintain their firing rate.'}</p>
    <p><strong>F</strong> selects the army. <strong>1–6</strong> select a wing. Drag a box or double-click a unit to select its kind. Hold Shift to add.</p>
    <p><strong>G</strong> charges. <strong>T</strong> rallies. Right-click to advance and fight, or drag with the right button to face the ranks. On touch, tap Attack or Move before picking a target.</p>
    <p>Pan with <strong>WASD</strong>, middle drag or the map. Scroll or pinch to zoom. Press <strong>C</strong> to center, <strong>Z / X</strong> to orbit, <strong>V</strong> to hide controls and <strong>J</strong> for Cinema.</p>
    <p><strong>E</strong> selects your commander. <strong>R</strong> casts once per battle. ${s.player
      ? 'Aim inside the gold ring. Ashwatthama must live for four seconds to deal 260 damage in the core and 100 in the outer ring.'
      : 'Krishna transforms for 12 seconds. His first pulse shields allies. Each of six pulses deals 32 damage to nearby enemies.'} Cinema casts automatically.</p>
    <p><strong>Space</strong> pauses the battle so you can give orders.</p>`}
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
