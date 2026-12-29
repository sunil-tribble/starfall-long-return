import { siegeFactor, siegeRangeBonus } from './tactics.js';
import { design, mobile, modelKind, portrait } from '../armada/catalog.js';
import { MAX_QUEUE } from './economy.js';
import { COST, RESEARCH, citadelRate, relayRate, fieldRate } from './skirmish-prices.js';
import { DT, STATS } from './state.js';
import { $, names, colors } from './skirmish-menu.js';
import { territoryFor, groundEffect, effectText } from './territory.js';
import { objective, holdTime, resources, fighter } from './skirmish.js';

const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const row = (...buttons) => '<div class="row">' + buttons.join('') + '</div>';
const button = (action, label, hint = '') =>
  '<button data-action="' + action + '" data-hint="' + hint + '">' + label + '</button>';
const price = (c) => c.minerals + ' ore' + (c.gas ? ' · ' + c.gas + ' gas' : '') + ' · ' + c.seconds + 's';
export const fieldBonus = '+' + fieldRate.ore + ' ore · +' + fieldRate.gas + ' gas/s';
function ledger(rates) {
  const source = (name, rate, count) =>
    '<tr><th scope="row">' + name + '</th><td>' + rate.ore * count + '</td><td>' + rate.gas * count + '</td></tr>';
  return (
    '<table><thead><tr><th>Income</th><th>Ore/s</th><th>Gas/s</th></tr></thead><tbody>' +
    source('Citadel', citadelRate, 1) +
    source('Relays · ' + rates.linked + ' linked', relayRate, rates.points) +
    source('Field outposts · ' + rates.fields, fieldRate, rates.fields) +
    '</tbody><tfoot>' + source('Total', rates, 1) + '</tfoot></table>' +
    '<p>Supply · ' + (rates.used - rates.queued) + ' deployed + ' + rates.queued + ' queued / ' + rates.cap + '</p>'
  );
}
const resource = (id, label, value, rate) =>
  '<span title="' +
  label +
  '"><svg><use href="#' +
  id +
  '"/></svg>' +
  value +
  (rate ? '<small>+' + rate + '/s</small>' : '') +
  '</span>';
const put = (el, str) => {
  if (el.textContent !== str) el.textContent = str;
};

export function commandPanel(s, onAction, go) {
  const side = s.player,
    a = s.armies[side],
    info = (k) => design(k, side);
  const hint = $('hint'),
    orders = $('orders');
  // Refresh only the contents so the report stays open as income changes.
  const economy = $('economy');
  economy.innerHTML = '<details><summary title="Show income and supply" aria-label="Income and supply"></summary><div></div></details>';
  const report = economy.firstElementChild;
  // A mouse or touch inspection must return Space to tactical pause.
  // Leave keyboard focus intact for users navigating the report by key.
  report.firstElementChild.onclick = (e) => {
    if (e.detail) e.currentTarget.blur();
  };
  report.onkeydown = (e) => {
    if (e.code === 'Space') e.stopPropagation();
    if (e.code === 'Escape' && report.open) {
      report.open = false;
      report.firstElementChild.blur();
      e.stopPropagation();
    }
  };
  let panelKey, econKey, badgeKey;
  for (const b of s.armies) {
    const el = document.createElement('button');
    el.style.setProperty('--accent', colors[b.side]);
    el.innerHTML = names[b.side] + (b.side === side ? ' · You' : '') + '<b></b><small></small>';
    el.classList.toggle('mine', b.side === side);
    el.title = 'Focus ' + names[b.side] + ' Citadel';
    el.onclick = () => go(b.core.x, b.core.z, 24);
    $('standings').append(el);
  }
  orders.onclick = (e) => {
    const btn = e.target.closest('button');
    if (btn) {
      hint.hidden = true;
      onAction(btn.dataset.action, e.shiftKey);
    }
  };
  orders.onfocusin = orders.onpointerover = (e) => {
    const str = e.target.closest('button')?.dataset.hint;
    hint.hidden = !str;
    if (str) hint.textContent = str;
  };
  orders.onfocusout = orders.onpointerleave = () => (hint.hidden = true);
  function production() {
    const portraits = mobile
      .map((k) => {
        const unit = info(k),
          c = COST[k],
          locked = c.tier > a.tier,
          bonus = k === 4 ? ` · Buildings +${siegeRangeBonus} range, ${siegeFactor}× damage` : '';
        return `<button data-action="train-${k}" data-hint="${unit.role} · ${price(c)} · ${STATS[k].supply} supply${bonus}" class="${locked ? 'locked' : ''}"><img src="${portrait(k, side)}" alt=""><span>${unit.name}</span>${locked ? '<i>T' + c.tier + '</i>' : ''}</button>`;
      })
      .join('');
    const tech = RESEARCH[a.tier + 1];
    return (
      '<div class="grid">' +
      portraits +
      '</div><div id="production"></div>' +
      row(
        tech
          ? button(
              'research',
              'Tier ' + (a.tier + 1) + ' ↑',
              price(tech) + (tech.tier === 2
                ? ' · Unlock siege, interceptors, strike craft, escorts and transports'
                : ' · Unlock heavy armor, battleships and carriers'),
            )
          : '',
        button('rally', 'Rally', 'Send new units to a point'),
        button('cancel', 'Refund last', 'Refund the newest job across all selected bases'),
      )
    );
  }
  function controls(units, tracking) {
    const u = units[0];
    if (!u)
      return '<p>Select a unit or drag a box. Press F for the army and right-click a relay to capture it. Press H to train reinforcements.</p>';
    if (u.building)
      return '<p>Construction needs an engineer and a supply link. Select an engineer and right-click this foundation to resume work.</p>';
    if (u.kind === 6) return production();
    const has = (k) => units.some((v) => v.kind === k);
    const combat = units.some(fighter);
    const engineer = has(0);
    return (
      (engineer
        ? row(
            ...[6, 10].map((k) =>
              button(
                'build-' + k,
                (k === 6 ? 'Outpost' : 'Spire') + ' · ' + COST[k].minerals + ' ore',
                price(COST[k]) + (k === 6 ? ' · Queue and +20 supply · On a linked relay ' + fieldBonus : ' · Automatic defense'),
              ),
            ),
            button('resume', 'Resume build'),
          )
        : '') +
      row(
        u.kind !== 10 ? button('move', 'Move') : '',
        combat ? button('assault', 'Attack-move <kbd>Q</kbd>') : '',
        combat || u.kind === 10 ? button('attack', 'Focus fire') : '',
        button('hold', 'Hold'),
        button('stop', 'Stop'),
        u.kind !== 10
          ? button('follow', tracking ? 'Leave <kbd>C</kbd>' : 'Follow <kbd>C</kbd>', 'Track a unit up close')
          : '',
      ) +
      (has(12) || has(13)
        ? row(
            has(12) ? button('load', 'Load nearby') + button('unload', 'Unload') : '',
            has(13) ? button('deploy', 'Launch wing') : '',
          )
        : '') +
      '<p>' +
      (engineer
        ? 'Outposts on linked relays earn ' + fieldBonus + '. Idle engineers repair nearby allies.'
        : combat
          ? 'Right-click a relay to capture it with ground troops. Hold Shift to queue waypoints.'
          : info(u.kind).ability) +
      '</p>'
    );
  }
  function unitBadge(units) {
    const u = units[0];
    if (!u) {
      if (badgeKey) {
        $('selection').innerHTML = '';
        badgeKey = null;
      }
      return;
    }
    const kind = modelKind(u);
    if (kind !== badgeKey) {
      badgeKey = kind;
      $('selection').innerHTML =
        '<img src="' + portrait(kind, side) + '" alt=""><div><strong></strong><span></span></div>';
    }
    const meta = info(kind);
    const sum = (key) => Math.ceil(units.reduce((n, p) => n + p[key], 0));
    put($('selection').querySelector('strong'), units.length > 1 ? units.length + ' selected' : meta.name);
    const branch =
      units.length > 1
        ? units.filter((v) => !STATS[v.kind].air).length +
          ' ground · ' +
          units.filter((v) => STATS[v.kind].air).length +
          ' air'
        : u.link === null
          ? 'Supply cut'
          : u.building
            ? u.building.builder
              ? 'Building · ' + Math.ceil(u.building.remaining) + 's'
              : 'Needs engineer'
            : u.kind === 6
              ? 'Tier ' + a.tier + ' · ' + (u.core ? 'Citadel' : u.anchor === a.core.id ? 'Home outpost' : fieldBonus)
              : u.passengers
                ? u.passengers.length + ' aboard'
                : (u.order?.type ?? meta.role);
    const ground = territoryFor(s);
    const active = units.filter((v) => groundEffect(ground, v) === side).length;
    put(
      $('selection').querySelector('span'),
      sum('hp') +
        ' / ' +
        sum('max') +
        ' HP · ' +
        branch +
        (active ? ' · ' + effectText(side) + (units.length > 1 ? ' ×' + active : '') : ''),
    );
  }
  return function refresh(units, mode, paused, tracking) {
    const rates = s.armies.map((b) => resources(s, b.side)),
      own = rates[side];
    const key = [a.minerals, a.gas, own.points, own.linked, own.fields, own.used, own.queued, own.cap].join();
    if (econKey !== key) {
      econKey = key;
      report.firstElementChild.innerHTML =
        resource('ore', 'Ore', a.minerals, own.ore) +
        resource('vent', 'Gas', a.gas, own.gas) +
        resource('cap', 'Supply reserved / maximum', own.used + '/' + own.cap);
      report.lastElementChild.innerHTML = ledger(own);
    }
    for (const b of s.armies) {
      const el = $('standings').children[b.side];
      put(el.firstElementChild, b.score + '');
      put(
        el.lastElementChild,
        b.defeated
          ? 'Defeated'
          : b.heldTicks
            ? 'Hold · ' + Math.ceil(holdTime - b.heldTicks * DT) + 's'
            : rates[b.side].linked +
              ' linked · ' +
              s.units.filter((u) => u.side === b.side && fighter(u)).length +
              ' troops',
      );
    }
    put(
      $('battleInfo'),
      clock(s.time) +
        '  ·  ' +
        (s.result
          ? 'Match over'
          : paused
            ? 'Tactical pause'
            : s.mode === 'race'
              ? 'Race to ' + objective
              : 'Hold all 7 for ' + holdTime + 's'),
    );
    unitBadge(units);
    const u = units[0];
    const next =
      units.map((v) => v.id).join(',') + '/' + a.tier + '/' + !!u?.building + '/' + mode + '/' + tracking;
    if (next !== panelKey) {
      hint.hidden = true;
      panelKey = next;
      orders.innerHTML = controls(units, tracking);
      for (const b of orders.querySelectorAll('button'))
        b.classList.toggle('active', b.dataset.action === mode);
      for (const [k, test] of [
        ['army', fighter],
        ['crew', (v) => v.kind === 0],
        ['base', (v) => v.core],
      ])
        $(k).classList.toggle('active', !!u && units.every(test));
    }
    if (u?.kind === 6 && !u.building) {
      const bar = $('production'),
        job = u.queue[0];
      const list = u.queue
        .map(
          (j, i) =>
            (j.kind < 0 ? 'Tier ' + j.tier : info(j.kind).name) +
            (i === 0 ? ' ' + Math.ceil(j.remaining) + 's' : ''),
        )
        .join(' → ');
      put(
        bar,
        u.link === null
          ? 'Supply cut · Queue suspended'
          : job
            ? u.queue.length + '/' + MAX_QUEUE + ' · ' + list
            : 'Choose a unit to train · Shift-click for five',
      );
      bar.style.backgroundSize = job ? 100 * (1 - job.remaining / job.seconds) + '% 100%' : '0% 100%';
    }
  };
}
