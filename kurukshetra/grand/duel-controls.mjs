import { byId } from './champions.mjs';
import { colors, names } from './roster.mjs';
import { duelError } from './duels.mjs';
import { $, duelTitle, formatCount } from './ui.mjs';

const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
const hp = n => formatCount(Math.max(0, Math.ceil(n))) + ' HP';
const art = u => '../art/' + u.hero + '-thumb.webp';
const states = { block: 'Strike blocked', evade: 'Strike dodged', hit: 'Hit' };

function unavailable(s, u) {
  if (!duelError(s, u.side, u.slot)) return '';
  return !u.hp ? 'Fallen' : !u.profile.damage ? 'Unarmed' : 'Casting';
}

// The same modal gates keyboard, map and field orders in the marshal.
// Freeze both rosters while a player compares weapons and chooses a pair.
function challenge(s, preferred, accept, toast) {
  const dialog = $('modal'), pause = $('pause');
  const sides = [s.player, 1 - s.player], picks = [];
  for (const side of sides) {
    const roster = s.heroes[side];
    const slot = picks[s.player] ?? preferred;
    const chosen = unavailable(s, roster[slot]) ? roster.find(u => !unavailable(s, u)) : roster[slot];
    if (!chosen) return toast('No ' + (side ? 'Kaurava' : 'Pandava') + ' champion can duel right now');
    picks[side] = chosen.slot;
  }
  const running = pause.getAttribute('aria-pressed') === 'false';
  if (running) pause.click();
  dialog.classList.add('pairing');
  dialog.innerHTML = `
    <div class="eyebrow">Single combat</div>
    <h2 id="modalTitle">Choose the duelists</h2>
    <div class="picks">${sides.map((side, column) => `
      <section style="--team:${colors[side]}">
        <h3>${column ? 'Opponent' : 'Your champion'} <span>${names[side]}</span></h3>
        <div class="chosen"></div>
        <div class="choices">${s.heroes[side].map(u => {
          const { name } = byId[u.hero], reason = unavailable(s, u);
          return `<button data-side="${side}" data-slot="${u.slot}" aria-pressed="false" ${reason ? 'disabled' : ''}
              title="${name} · ${reason || hp(u.hp)}">
            <img alt="" src="${art(u)}"><span class="${name.length > 12 ? 'long' : ''}">${name}</span>
            ${reason ? '<small>' + reason + '</small>' : '<i style="width:' + u.hp / u.max * 100 + '%"></i>'}
          </button>`;
        }).join('')}</div>
      </section>`).join('')}</div>
    <p id="duelHint" role="status">Duelists cannot cast powers. Troops can still hit them. Choose Break to withdraw.</p>
    <footer>
      <button id="dismissDuel" autofocus>Cancel</button>
      <button id="startDuel" class="gold"><svg aria-hidden="true"><use href="#swords"/></svg>Start duel</button>
    </footer>`;
  for (const [i, section] of dialog.querySelectorAll('.picks section').entries()) {
    const side = sides[i];
    const select = slot => {
      picks[side] = slot;
      const u = s.heroes[side][slot], { name, base } = byId[u.hero];
      section.querySelector('.chosen').innerHTML = `<img src="${art(u)}" alt="">
        <div><strong>${name}</strong><span>${base.weapon}</span><b>${hp(u.hp)}</b></div>`;
      for (const b of section.querySelectorAll('button')) b.setAttribute('aria-pressed', Number(b.dataset.slot) === slot);
    };
    select(picks[side]);
    section.onclick = e => {
      const b = e.target.closest('button');
      if (b && !b.disabled) select(Number(b.dataset.slot));
    };
  }
  $('startDuel').onclick = () => {
    const error = accept(picks[s.player], picks[1 - s.player]);
    if (error) set($('duelHint'), error);
    else dialog.close();
  };
  $('dismissDuel').onclick = () => dialog.close();
  dialog.onclose = () => {
    dialog.classList.remove('pairing');
    if (running && pause.getAttribute('aria-pressed') === 'true' && !s.result) pause.click();
  };
  dialog.showModal();
}

function impact(d, side) {
  const e = d.events.findLast(v => v.side === side && states[v.kind]);
  if (!e) return d.phase === 'approach' ? 'Approaching' : 'Ready';
  return e.kind === 'hit' ? 'Hit · ' + Math.round(e.damage) + ' damage' : states[e.kind];
}

export function duelControls({ s, order, toast, start, ready, choose }) {
  const button = $('duel'), panel = $('duelStatus'), title = $('duelTitle'), focus = $('duelFocus');
  const dismiss = $('duelDismiss'), sides = [s.player, 1 - s.player];
  let bound, dismissed, last;
  dismiss.onclick = () => {
    dismissed = true;
    panel.hidden = true;
  };
  const live = () => s.duel && !s.duel.end;
  function action(slot) {
    if (live()) {
      const error = order(s, [], { type: 'breakDuel' });
      if (error) toast(error);
    } else challenge(s, slot, (own, rival) => {
      const error = order(s, [], { type: 'duel', slot: own, rival });
      if (error) return error;
      // Two commands can share a tick when a player breaks and
      // reopens a challenge during tactical pause.
      last = undefined;
      choose(own);
      if (ready()) start();
    }, toast);
  }
  function bind(d) {
    const stats = $('duelStats');
    stats.innerHTML = sides.map(side => {
      const u = s.heroes[side][d.slots[side]];
      return `<span style="--team:${colors[side]}">
        <img alt="" src="${art(u)}"><b>${byId[u.hero].name}</b><small></small><em></em><i></i>
      </span>`;
    }).join('');
    bound = Array.from(stats.children, (node, i) => ({
      side: sides[i], hp: node.querySelector('small'), event: node.querySelector('em'), bar: node.querySelector('i'),
    }));
    dismissed = false;
  }
  function update() {
    const d = s.duel;
    const action = live() ? 'Break' : 'Duel';
    if (button.disabled !== !!s.result) button.disabled = !!s.result;
    if (button.dataset.mode !== action) {
      button.dataset.mode = action;
      button.title = live() ? 'Break the duel (U)' : 'Choose two champions to duel (U)';
      set(button.querySelector('span'), action);
    }
    if (!d) return;
    if (last !== d.start) {
      last = d.start;
      bind(d);
    }
    if (dismissed) return;
    if (panel.hidden) panel.hidden = false;
    if (dismiss.hidden !== !d.end) dismiss.hidden = !d.end;
    if (focus.disabled !== !!d.end) {
      focus.disabled = !!d.end;
      focus.title = d.end ? 'Duel result' : 'Follow the duel';
      focus.setAttribute('aria-label', focus.title);
    }
    set(title, duelTitle(s));
    for (const row of bound) {
      const u = s.heroes[row.side][d.slots[row.side]], stats = d.stats[row.side];
      const health = d.end ? stats.hp : u.hp;
      set(row.hp, hp(health));
      set(row.event, d.end ? formatCount(Math.round(stats.damage)) + ' damage' : impact(d, row.side));
      row.bar.style.transform = 'scaleX(' + Math.max(0, health / u.max) + ')';
    }
  }
  return { action, update };
}
