import { names } from './roster.mjs';
import { champions } from './champions.mjs';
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
  if (p.healed) results.push(formatCount(Math.round(p.healed)) + ' HP restored');
  if (p.moved != null) results.push(p.moved + (p.moved === 1 ? ' ally moved' : ' allies moved'));
  if (p.hits) results.push(formatCount(p.hits) + ' hit');
  if (p.absorbed || p.kind === 'K16' && p.count)
    results.push(formatCount(Math.round(p.absorbed)) + (p.kind === 'K16' ? ' prevented' : ' absorbed'));
  if (p.damage) results.push(formatCount(Math.round(p.damage)) + ' damage');
  if (!results.length && p.count && p.kind === 'K23' && p.regular) return 'No HP restored';
  if (!results.length) return p.count ? 'No hits' : 'Invoked';
  return brief ? results[0] : results.join(' · ');
}

function powers(s, side) {
  return s.heroes[side].map((_, slot) => {
    const p = powerState(s, side, slot);
    return p ? '<span><strong>' + powerSpec(side, slot).name + '</strong><br>' + impact(p) + '</span>' : '';
  }).join('');
}

const duelist = (d, side) => champions[side][d.slots[side]].name;
export function duelTitle(s) {
  const d = s.duel;
  if (d.winner != null) return duelist(d, d.winner) + ' wins · ' + duelist(d, 1 - d.winner) + ' fell';
  if (d.reason === 'draw') return 'Draw · Both champions fell';
  if (d.reason === 'broken') return 'Duel ended · Both withdrew';
  if (s.result) return 'Duel ended with the battle';
  return d.phase === 'approach' ? 'Champions approaching' : 'Duel in progress';
}

function duelReport(s) {
  const d = s.duel;
  if (!d) return '';
  const count = (value, word) => formatCount(value) + ' ' + word + (value === 1 ? '' : 's');
  const note = d.outside ? 'Outside fire ended the duel. ' : '';
  return `<section class="duel-report"><h3>${duelTitle(s)}</h3>
    <div class="tallies">${d.stats.map((t, side) => `
      <div><strong>${duelist(d, side)}</strong>
        <b>${t.hp ? Math.ceil(t.hp) + ' HP' : 'Fallen'}</b>
        <span>${count(t.hits, 'hit')} · ${formatCount(Math.round(t.damage))} damage</span>
        <span>${count(t.blocks, 'block')} · ${count(t.evades, 'dodge')}</span>
      </div>`).join('')}</div><p>${note}Damage totals count only strikes between the duelists.</p></section>`;
}

export function menu(s, resume) {
  const dialog = $('modal');
  const ended = s.result;
  const title = ended ? ended < 0 ? 'Draw' : ended === s.player + 1 ? 'Victory' : 'Defeat' : 'War council';
  dialog.innerHTML = `
    <div class="eyebrow">Grand Battle &nbsp; · &nbsp; ${clock(s.time)}</div>
    <h2 id="modalTitle">${title}</h2>
    <div class="report">
    ${duelReport(s)}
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
    <p>Use the arrows or <strong>[ ]</strong> to browse your champions. Tap a portrait or press <strong>7, 8, 9, 0</strong> to follow a hero on that page. <strong>E</strong> returns to ${s.player ? 'Ashwatthama' : 'Krishna'}.</p>
    <p><strong>U</strong> opens the duel roster. Choose both fighters and press Start duel. Tap their health bars to follow the fight. Press <strong>U</strong> again to withdraw.</p>
    <p><strong>Y</strong> uses a skill that recharges. <strong>R</strong> spends the champion’s one divine charge, shown as a gold diamond. Tap the info button to see effects and results.</p>
    <p><strong>P</strong> toggles Auto for both powers. Select a champion to cast manually. Press <strong>F</strong> to return control to the army. Champions finish individual orders first. Auto waits during duels.</p>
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
