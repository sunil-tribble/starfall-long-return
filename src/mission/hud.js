import { STATS, dist, find } from './state.js';
import { controls, fieldTargets, soldier } from './controls.js';
import { clock } from './campaign.js';
import { COST, RESEARCH, supply, workerOnMission, workerStatus } from './economy.js';
import { FUEL, goalText, guidance, markers } from './objectives.js';

const $ = (id) => document.getElementById(id);
const glyph = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
const role = [
  'Gather and build',
  'Fast scout',
  'Fast strike craft',
  'Frontline armor',
  'Long range',
  'Line infantry',
  'Base and production',
  'Light infantry',
  'Heavy armor',
  'Capital ship',
  'Fixed defense',
];
const hints = {
  move: 'Choose a destination',
  assault: 'Choose an attack route or enemy',
  gather: 'Choose a blue mineral field or green gas vent',
  build6: 'Place outpost near fresh deposits',
  build10: 'Place a defensive Spire',
};
function progress(left, seconds) {
  return '<div class="progress"><i style="width:' + Math.round(100 * (1 - left / seconds)) + '%"></i></div>';
}
function html(id, text) {
  const el = $(id);
  if (el.lastMarkup !== text) {
    el.innerHTML = text;
    el.lastMarkup = text;
  }
}
function setIcon(id, icon, title) {
  const el = $(id);
  if (el.title === title) return;
  html(id, glyph(icon));
  el.title = title;
  el.setAttribute('aria-label', title);
}
const images = (k) => 'progress/fleet/menu/' + k + '.jpg';

export function makeHud(field, s, ui, actions) {
  const input = controls(field, s, ui, actions);
  const touch = matchMedia('(pointer: coarse)').matches;
  const objective = $('objective');
  objective.onclick = input.objective;
  const goal = document.createElement('span');
  const staged = s.mission >= 7;
  const wave = $('wave');
  if (staged) {
    $('hud').classList.add('staged');
    wave.innerHTML = '<small id="phase"></small><span id="incoming"></span><p id="guidance"></p>';
    objective.setAttribute('aria-describedby', 'guidance');
  }
  if (s.mission > 1) {
    const heading = $('evac');
    heading.parentElement.replaceChildren(heading, goal);
    heading.innerHTML = 'Locate <kbd>O</kbd>';
    objective.classList.add('locate');
    objective.querySelector('use').setAttribute('href', '#target');
    objective.setAttribute('aria-keyshortcuts', 'O');
  }
  $('hud').dataset.mission = s.mission;
  $('info').onclick = input.focus;
  for (const [id, fn] of Object.entries({
    menu: actions.menu,
    sound: actions.audio,
    rate: actions.speed,
    pause: actions.pause,
  }))
    $(id).onclick = fn;
  const selectors = [
    ['home', 'base', 'Base', 'H'],
    ['army', 'cap', 'Army', 'F'],
    ['workers', 'labor', 'Workers', ''],
    ['idle', 'target', 'Idle', 'I'],
  ];
  for (const [name, icon, label, key] of selectors) {
    const button = document.createElement('button');
    button.dataset.select = name;
    button.innerHTML = glyph(icon) + label + '<b></b>';
    button.title = 'Select ' + label + (key ? ' (' + key + ')' : '');
    button.onclick = () => input.group(name);
    $('groups').append(button);
  }
  const card = $('commands');
  let fingerprint = '',
    previousNote,
    previousStage,
    noticeTime = 0;
  function action(label, id, run, description, kind, cost, locked = false) {
    const b = document.createElement('button');
    b.dataset.action = id;
    b.setAttribute('aria-label', label);
    if (cost) {
      b.price = cost;
      const tag = locked
        ? 'Tier ' + cost.tier
        : '<span>' + cost.minerals + '</span>' + (cost.gas ? ' <em>' + cost.gas + '</em>' : '');
      b.innerHTML =
        (kind >= 0 ? '<img alt="" src="' + images(kind) + '">' : glyph('logo')) +
        '<span>' +
        label +
        '</span><small>' +
        tag +
        '</small>';
      const stats = STATS[kind];
      if (locked) description += ' · Requires Tier ' + cost.tier;
      description += ' · ' + cost.minerals + ' minerals' + (cost.gas ? ' · ' + cost.gas + ' gas' : '');
      description += ' · ' + cost.seconds + 's' + (stats?.supply ? ' · ' + stats.supply + ' supply' : '');
      if (stats) description += ' · ' + stats.hp + ' HP';
      if (stats?.range) description += ' · ' + stats.range + ' range';
      if (locked) b.className = 'locked';
    } else b.innerHTML = label;
    b.setAttribute('aria-description', description);
    b.onclick = () => {
      run();
      $('tip').hidden = true;
    };
    function showTip() {
      const rect = b.getBoundingClientRect();
      $('tip').textContent = label + '  /  ' + description;
      $('tip').style.bottom = innerHeight - card.getBoundingClientRect().top + 15 + 'px';
      $('tip').style.right = Math.max(12, innerWidth - rect.right) + 'px';
      $('tip').hidden = false;
    }
    b.onpointerenter = (e) => {
      if (e.pointerType !== 'touch') showTip();
    };
    b.onfocus = () => {
      if (b.matches(':focus-visible')) showTip();
    };
    b.onpointerleave = b.onblur = () => {
      $('tip').hidden = true;
    };
    card.append(b);
    return b;
  }
  function buildCard(u, units) {
    const base = u?.kind === 6 && !u.building,
      workers = units.some((v) => v.kind === 0);
    const mode = !units.length
      ? 'none'
      : u.building
        ? 'site'
        : base
          ? 'produce'
          : workers
            ? 'workers'
            : u.kind === 10
              ? 'tower'
              : 'army';
    const split = staged && workers && units.length > 1;
    const next = [
      mode,
      split,
      s.tier,
      !!u?.convoy,
      !!u?.building?.builder,
      units.some((v) => v.queue.length),
    ].join();
    if (next === fingerprint) return;
    fingerprint = next;
    card.replaceChildren();
    card.className = mode;
    $('tip').hidden = true;
    const modeButton = (label, id) => action(label, id, () => input.aim(id), hints[id]);
    if (mode === 'produce') {
      for (const k of [0, 5, 7, 1, 3, 2, 4, 8, 9]) {
        const cost = COST[k];
        action(
          STATS[k].name,
          'train' + k,
          () => input.issue({ type: 'train', kind: k }),
          role[k],
          k,
          cost,
          s.tier < cost.tier,
        );
      }
      const research = RESEARCH[s.tier + 1];
      if (research)
        action(
          'Tier ' + (s.tier + 1),
          'research',
          () => input.issue({ type: 'research' }),
          s.tier === 1 ? 'Unlock Raider and Oracle' : 'Unlock Bastion and Auriga',
          -1,
          research,
        );
      if (units.some((v) => v.queue.length))
        action(
          'Undo last',
          'cancel',
          () => input.issue({ type: 'cancel' }),
          'Cancel the last item for a full refund',
        );
      return;
    }
    if (mode === 'none' || mode === 'site') {
      card.textContent =
        mode === 'none'
          ? u?.convoy
            ? 'Transports follow the route. Send your army ahead to clear the way.'
            : 'Select a unit or drag a box around your forces.'
          : u.building.builder
            ? 'Forager assigned. Construction will continue while the crew is here.'
            : 'Select a Forager, then right-click this site or tap it to resume.';
      return;
    }
    if (workers) {
      for (const k of [10, 6])
        action(
          k === 10 ? 'Spire' : 'Outpost',
          'build' + k,
          () => input.aim('build' + k),
          k === 10 ? 'Defend a road' : 'Drop-off, production and +20 supply',
          k,
          COST[k],
        );
      for (const [resource, icon, label] of [
        ['minerals', 'ore', 'To ore +1'],
        ['gas', 'vent', 'To gas +1'],
      ]) {
        const button = action(
          label,
          'reassign-' + resource,
          () => input.issue({ type: 'reassign', resource }),
          'Assign one selected Forager to ' + resource,
        );
        button.dataset.resource = resource;
        button.innerHTML =
          '<span>' + glyph(icon) + label + '</span><small id="crew-' + resource + '"></small>';
        button.setAttribute('aria-describedby', 'crew-' + resource);
      }
      if (split) {
        card.classList.add('split');
        action(
          'Pick one',
          'single',
          () => input.group('single'),
          'Select one spare Forager for a separate task',
        );
      }
      modeButton('Gather', 'gather');
    } else modeButton(mode === 'tower' ? 'Focus' : 'Attack move', 'assault');
    if (mode !== 'tower') modeButton('Move', 'move');
    if (!workers)
      action('Hold', 'hold', () => input.issue({ type: 'hold' }), 'Stay here and engage in range');
    action('Stop', 'stop', () => input.issue({ type: 'stop' }), 'Clear orders and guard here');
    if (staged && mode === 'army') {
      for (const label of ['A', 'B']) {
        const id = 'squad' + label;
        action('Squad ' + label, id, () => input.group(id), 'Select one half of your army');
      }
    }
  }

  function details(u, units) {
    if (!u) {
      const n = s.nodes.find((n) => n.id === ui.focus);
      if (n)
        return (
          '<small>Deposit</small><strong>' +
          (n.type === 'gas' ? 'Gas vent' : 'Minerals') +
          '</strong>' +
          n.remaining +
          ' of ' +
          n.max +
          ' remaining'
        );
      return '<small>Aureon</small><strong>Command</strong>H for Citadel · F for army';
    }
    const many = units.length > 1;
    const job = u.building || u.queue[0];
    let name = STATS[u.kind].name;
    if (u.convoy) name = 'Transport ' + u.convoy;
    if (u.kind === 6 && !u.core) name = 'Outpost';
    let detail = many ? (touch ? 'Pick order, then tap' : 'Right-click to give orders') : role[u.kind];
    if (u.convoy) detail = 'Civilian convoy';
    if (u.shielded) detail = 'Shield active';
    if (u.kind === 0 && !many) {
      const target = s.nodes.find((n) => n.id === u.order?.target);
      detail = target
        ? 'Hauling ' + target.type
        : { build: 'Building', hold: 'Holding', move: 'Moving' }[u.order?.type] ||
          (workerOnMission(u, ui.targets) ? 'On assignment' : 'Idle');
    }
    let sub =
      (u.side ? 'Vespra' : 'Aureon') +
      '  /  ' +
      (many ? units.length + ' selected' : Math.ceil(u.hp) + ' HP');
    let foot = progress(u.max - u.hp, u.max);
    if (many) {
      const kinds = new Set(units.map((v) => v.kind));
      name = kinds.size === 1 ? name + ' × ' + units.length : 'Task force';
      const max = units.reduce((n, v) => n + v.max, 0);
      foot = progress(max - units.reduce((n, v) => n + v.hp, 0), max);
    } else if (job) {
      detail = u.building
        ? job.builder
          ? 'Building'
          : 'Paused'
        : job.kind === -1
          ? 'Tier ' + job.tier
          : STATS[job.kind].name;
      detail +=
        ' · ' + Math.ceil(job.remaining) + 's' + (u.queue.length > 1 ? ' +' + (u.queue.length - 1) : '');
      foot = progress(job.remaining, job.seconds);
    }
    return '<small>' + sub + '</small><strong>' + name + '</strong>' + foot + '<div>' + detail + '</div>';
  }
  function aiming() {
    const site = ui.targets[0];
    if (
      staged &&
      ui.mode === 'move' &&
      ui.targets.some((m) => m.worker && !m.id) &&
      ui.ids.some((id) => find(s, id)?.kind === 0)
    )
      return 'Choose a marked site to send the selected Foragers.';
    if (s.mission === 3 && site && ui.mode === 'build6') {
      return ui.preview && dist(ui.preview, site) > site.radius
        ? 'Outside the east ring. Choose East outpost to build there.'
        : 'Choose East outpost or place inside its ring.';
    }
    if (ui.mode === 'assault' && site && ui.ids.some((id) => soldier(find(s, id)))) {
      if (s.mission === 2) return 'Choose a relay. Keep troops inside its ring.';
      if (s.mission === 4)
        return ui.targets.some((m) => m.checkpoint)
          ? 'Choose the next gate to clear the route.'
          : 'Choose Extraction to clear the final stretch.';
      if (s.mission === 5) return 'Choose a marked jammer.';
      if (s.mission === 6)
        return site.id && find(s, site.id)?.core ? 'Choose the enemy Citadel.' : 'Choose a shield relay.';
    }
    return hints[ui.mode] + (touch ? '' : '  ·  Esc to cancel');
  }
  function update(dt, { paused, speed, sound }) {
    ui.markers = markers(s);
    ui.targets = fieldTargets(ui.markers);
    if (staged) {
      const current = s.objective.stage;
      if (previousStage !== current) {
        $('phase').textContent = 'Phase ' + String(current).padStart(2, '0');
        if (previousStage != null && !matchMedia('(prefers-reduced-motion: reduce)').matches)
          wave.animate(
            [{ boxShadow: '0 0 24px #ffd59466, inset 0 0 18px #ffd59455' }, { boxShadow: 'none' }],
            1800,
          );
        previousStage = current;
        ui.lastObjective = null;
        ui.guides = [];
      }
      const instructions = guidance(s);
      if ($('guidance').textContent !== instructions) $('guidance').textContent = instructions;
    }
    input.update(dt);
    const stock = supply(s),
      work = workerStatus(s, ui.targets);
    const hq = s.units.find((u) => u.core && !u.side);
    const fuel = s.mission === 3;
    const resource = (key) => s[key] + (fuel ? '<span class="quota"> / ' + FUEL[key] + '</span>' : '');
    html(
      'stock',
      [
        ['ore', 'Minerals', resource('minerals')],
        ['vent', 'Gas', resource('gas')],
        ['cap', 'Supply', stock.used + ' / ' + stock.cap],
        ['logo', 'Tech', 'Tier ' + s.tier],
      ]
        .map(
          ([icon, name, value]) =>
            '<div class="' +
            icon +
            '">' +
            glyph(icon) +
            '<span><small>' +
            name +
            '</small><b>' +
            value +
            '</b></span></div>',
        )
        .join(''),
    );
    const left = Math.max(0, Math.ceil(s.duration - s.time));
    html('clock', clock(left));
    if (s.mission > 1) {
      const text = goalText(s);
      const headline = fuel ? (ui.markers[0].done ? 'Stockpile fuel' : 'Build east outpost') : text;
      if (goal.textContent !== headline) goal.textContent = headline;
      const disabled = ui.markers.length === 0;
      if (objective.disabled !== disabled) {
        objective.disabled = disabled;
        $('evac').innerHTML = disabled ? 'Objective' : 'Locate <kbd>O</kbd>';
      }
      const title = disabled ? text : 'Locate next objective (O) · ' + text;
      if (objective.title !== title) objective.title = title;
      objective.classList.toggle('urgent', left <= 60);
    }
    $('life').style.width = (hq ? (100 * hq.hp) / hq.max : 0) + '%';
    html('rate', speed + '×');
    setIcon('sound', sound ? 'audio' : 'mute', sound ? 'Mute audio' : 'Enable audio');
    setIcon('pause', paused ? 'goIcon' : 'pauseIcon', paused ? 'Resume' : 'Pause');
    const eta = Math.ceil(s.nextWave - s.time);
    wave.classList.toggle('danger', s.nextWave != null && eta <= 20);
    html(
      staged ? 'incoming' : 'wave',
      s.nextWave
        ? 'Wave ' +
            (s.wave + 1) +
            ' / ' +
            s.wavesTotal +
            ' &nbsp; · &nbsp; ' +
            s.waveRoute +
            ' &nbsp; <b>' +
            clock(eta) +
            '</b>'
        : s.wave < s.wavesTotal
          ? 'Launches halted · No more waves'
          : s.wavesTotal
            ? 'Final wave launched'
            : 'No waves scheduled',
    );
    const units = ui.ids.map((id) => find(s, id)).filter(Boolean),
      u = find(s, ui.focus);
    const groups = $('groups').children;
    const army = s.units.filter(soldier).length;
    const danger = s.time - s.lastAlarm < 12 || (hq && hq.hp < hq.max * 0.35);
    groups[0].classList.toggle('danger', danger);
    $('life').classList.toggle('danger', danger);
    [null, army, work.total, work.idle].forEach((n, i) => {
      if (i === 3) groups[i].hidden = !n;
      if (n != null && groups[i].lastChild.textContent !== String(n)) groups[i].lastChild.textContent = n;
    });
    html('info', details(u, units));
    buildCard(u, units);
    for (const b of card.children) {
      const resource = b.dataset.resource;
      if (resource) html('crew-' + resource, work[resource] + ' assigned');
      if (b.dataset.action.startsWith('squad')) {
        const pressed = String(ui.squad === b.dataset.action);
        if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed);
      }
      const c = b.price;
      b.classList.toggle('short', !!c && (c.minerals > s.minerals || c.gas > s.gas));
      b.classList.toggle('armed', ui.mode === b.dataset.action);
    }
    const note = s.notes.at(-1),
      message = $('notice');
    if (note !== previousNote) {
      previousNote = note;
      noticeTime = note && s.time - note.time < 3 ? 2.6 : 0;
    }
    noticeTime -= dt;
    const recent = noticeTime > 0 && !(ui.preview?.valid && note?.text === ui.invalidSite);
    // Losing the last Forager can leave a crew watching an unwinnable siege.
    // Keep playing when a convoy or fixed defenses might still win on their own.
    const stranded =
      !army &&
      !work.total &&
      s.minerals < COST[7].minerals &&
      !s.units.some((v) => !v.side && v.queue.length);
    const text = [
      paused ? 'Tactical pause' : null,
      recent
        ? note.text
        : ui.mode
          ? aiming()
          : stranded
            ? 'No crew or income. Open the mission menu to restart.'
            : null,
    ]
      .filter(Boolean)
      .join('   /   ');
    if (message.textContent !== text) message.textContent = text;
    message.hidden = !text;
  }
  return { update };
}
