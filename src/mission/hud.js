import { effectCounts, effectText, groundEffect, territoryFor } from './territory.js';
import { STATS, CAPACITY, LOAD_RADIUS, REPAIR_RADIUS, WING_SIZE, dist, find, stats } from './state.js';
import { design, factionOf, factions, mobile, modelKind, portrait } from '../armada/catalog.js';
import { controls, fieldTargets, soldier, transport } from './controls.js';
import { clock } from './campaign.js';
import { COST, MAX_QUEUE, RESEARCH, online, supply, workerOnMission, workerStatus } from './economy.js';
import { FUEL, goalText, guidance, markers } from './objectives.js';

const $ = (id) => document.getElementById(id);
const glyph = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';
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
const symbols = {
  load: 'M3 14v6h18v-6M12 3v13m-5-5 5 5 5-5',
  unload: 'M3 14v6h18v-6M12 3v13M7 8l5-5 5 5',
  deploy: 'M3 17 12 3l9 14-9-4zM6 21l6-3 6 3',
  squadA: 'M2 19 8 5l6 14M4 14h8m4-9 6 7-6 7',
  squadB: 'M3 5v14h6a3.5 3.5 0 0 0 0-7H3h6a3.5 3.5 0 0 0 0-7zM16 5l6 7-6 7',
  assault: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5m8-8 5 5-5 5-5-5z',
  move: 'm3 10 18-7-7 18-3-8z',
  hold: 'M12 2 3 6v4q0 8 9 12 9-4 9-12V6ZM8 11h8',
  stop: 'M6 6h12v12H6z',
  single: 'M5 20v-2q0-5 7-5t7 5v2M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  cancel: 'M4 10h11a5 5 0 0 1 0 10H9M9 5l-5 5 5 5',
  lock: 'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3',
};
function icon(id) {
  if (symbols[id])
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + symbols[id] + '"/></svg>';
  return glyph(id === 'gather' ? 'ore' : 'cap');
}
const keys = { assault: 'Q', move: 'M', stop: 'X', load: 'B', unload: 'N', deploy: 'G' };
const keycap = (key) => key ? '<kbd aria-hidden="true">' + key + '</kbd>' : '';

// Keep the actual production order visible. Several selected bases run in
// parallel, so combining their jobs into a single ordered queue would mislead.
export function queueView(bases) {
  const count = bases.reduce((n, base) => n + base.queue.length, 0);
  if (bases.length > 1)
    return '<span>' + count + (count === 1 ? ' job · ' : ' jobs · ') + bases.length + ' bases</span>';
  const jobs = bases[0].queue;
  const faction = bases[0].faction;
  const jobName = (job) => job.kind === -1 ? 'Tier ' + job.tier : design(job.kind, faction).name;
  const slots = jobs.map((job) => {
    const picture = job.kind === -1 ? glyph('logo') : '<img alt="" src="' + portrait(job.kind, faction) + '">';
    return '<li title="' + jobName(job) + '" aria-label="' + jobName(job) + '">' + picture + '</li>';
  });
  const label = count ? jobName(jobs[0]) + ' · ' + Math.ceil(jobs[0].remaining) + 's' : 'Queue empty';
  const empty = '<li aria-hidden="true"></li>'.repeat(MAX_QUEUE - count);
  return '<span>' + label + '</span><ol aria-label="Production queue">' + slots.join('') + empty + '</ol>';
}

export function shortfall(s, stock, cost, kind) {
  const missing = [];
  if (cost.minerals > s.minerals) missing.push(cost.minerals - s.minerals + ' minerals');
  if (cost.gas > s.gas) missing.push(cost.gas - s.gas + ' gas');
  const capacity = stock.cap - stock.used;
  const required = STATS[kind]?.supply;
  if (required && required > capacity) missing.push(required - capacity + ' supply');
  return missing.length ? 'Need ' + missing.join(' and ') : '';
}

export function makeHud(field, s, ui, actions) {
  const faction = factionOf(s);
  const engineer = design(0, faction);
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
  $('info').title = 'Center on selection (C)';
  $('stock').setAttribute('aria-keyshortcuts', 'L');
  $('pause').setAttribute('aria-keyshortcuts', 'Space');
  $('groups').setAttribute('aria-label', 'Select units');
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
    ['workers', 'labor', 'Engineers', ''],
    ['idle', 'target', 'Idle', 'I'],
    ['transports', 'forward', 'Lift', 'T'],
  ];
  for (const [name, icon, label, key] of selectors) {
    const button = document.createElement('button');
    button.dataset.select = name;
    button.innerHTML = glyph(icon) + label + keycap(key) + '<b></b>';
    if (key) button.setAttribute('aria-keyshortcuts', key);
    button.title = 'Select ' + (name === 'transports' ? 'transports' : label) + (key ? ' (' + key + ')' : '');
    button.onclick = () => input.group(name);
    $('groups').append(button);
  }
  const card = $('commands');
  const line = document.createElement('div');
  line.id = 'production';
  line.innerHTML = '<div id="queue"></div>';
  const undo = document.createElement('button');
  undo.dataset.action = 'cancel';
  undo.innerHTML = icon('cancel') + 'Undo last';
  undo.title = 'Cancel the last order for a full refund';
  undo.onclick = () => input.issue({ type: 'cancel' });
  line.append(undo);
  card.before(line);
  let fingerprint = '',
    previousNote,
    previousStage,
    noticeTime = 0;
  function action(label, id, run, description, kind, cost, locked = false) {
    const b = document.createElement('button');
    b.dataset.action = id;
    b.setAttribute('aria-label', label);
    // The engineer builds a forward base. Its simulation cost and build
    // command share kind 6 with the Citadel, but its artwork is distinct.
    const preview = kind >= 0 ? '<img alt="" src="' + portrait(modelKind({ kind }), faction) + '">' : '';
    if (cost) {
      b.price = cost;
      b.kind = kind;
      b.className = 'purchase';
      const tag = locked
        ? icon('lock') + 'Tier ' + cost.tier
        : '<span>' + glyph('ore') + cost.minerals + '</span>' +
          (cost.gas ? '<em>' + glyph('vent') + cost.gas + '</em>' : '');
      b.innerHTML =
        (preview || glyph('logo')) +
        '<span>' +
        label +
        '</span><small>' +
        tag +
        '</small>';
      const values = kind >= 0 ? stats({ kind, faction }) : null;
      if (locked) description += ' · Requires Tier ' + cost.tier;
      description += ' · ' + cost.minerals + ' minerals' + (cost.gas ? ' · ' + cost.gas + ' gas' : '');
      description += ' · ' + cost.seconds + 's' + (values?.supply ? ' · ' + values.supply + ' supply' : '');
      if (values) description += ' · ' + values.hp + ' HP';
      if (values?.range) description += ' · ' + Number(values.range.toFixed(2)) + ' range';
      if (locked) b.classList.add('locked');
    } else {
      const key = keys[id];
      b.innerHTML = icon(id) + '<span>' + label + '</span>' + keycap(key);
      if (key) b.setAttribute('aria-keyshortcuts', key);
    }
    b.setAttribute('aria-description', description);
    b.onclick = () => {
      run();
      $('tip').hidden = true;
    };
    function showTip() {
      const rect = b.getBoundingClientRect();
      $('tip').innerHTML = preview + '<strong>' + label + '</strong>' + description + '<div id="shortfall"></div>';
      $('tip').dataset.action = id;
      $('tip').style.bottom = innerHeight - $('console').getBoundingClientRect().top + 8 + 'px';
      $('tip').style.right = Math.min(innerWidth - 300, Math.max(12, innerWidth - rect.right)) + 'px';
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
    const lift = units.some(transport);
    const carrier = units.some((v) => v.kind === 13);
    const combat = units.some(soldier);
    const base = u?.kind === 6 && !u.building && !lift && !carrier;
    const workers = !lift && !carrier && units.some((v) => v.kind === 0);
    const mode = !units.length
      ? 'none'
      : u.building
        ? 'site'
        : base
          ? 'produce'
          : workers
            ? 'workers'
            : u.kind === 10 && !lift && !carrier
              ? 'tower'
              : 'army';
    const split = staged && workers && units.length > 1;
    const next = [
      mode,
      split,
      lift,
      carrier,
      combat,
      s.tier,
      u && modelKind(u),
      u?.faction,
      !!u?.convoy,
      !!u?.building?.builder,
    ].join();
    if (next === fingerprint) return;
    fingerprint = next;
    card.replaceChildren();
    card.className = mode;
    line.hidden = mode !== 'produce';
    $('tip').hidden = true;
    const modeButton = (label, id) => {
      const route = mode === 'army' && !touch ? ' · Shift-click ground to add a waypoint' : '';
      return action(label, id, () => input.aim(id), hints[id] + route);
    };
    if (mode === 'produce') {
      for (const k of mobile) {
        const cost = COST[k];
        const unit = design(k, faction);
        action(
          unit.name,
          'train' + k,
          () => input.issue({ type: 'train', kind: k }),
          unit.role + ' · ' + unit.ability,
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
          'Unlock ' + mobile.filter((k) => COST[k].tier === s.tier + 1)
            .map((k) => design(k, faction).name).join(', '),
          -1,
          research,
        );
      return;
    }
    if (mode === 'none' || mode === 'site') {
      card.textContent =
        mode === 'none'
          ? u?.convoy
            ? 'Transports follow the route. Send your army ahead to clear the way.'
            : u
              ? design(modelKind(u), u.faction).ability
              : 'Select a unit or drag a box around your forces.'
          : u.building.builder
            ? engineer.name + ' assigned. Construction will continue while the crew is here.'
            : 'Select ' + engineer.name + ', then right-click this site or tap it to resume.';
      return;
    }
    if (workers) {
      for (const kind of [10, 6]) {
        const site = design(modelKind({ kind }), faction);
        action(site.name, 'build' + kind, () => input.aim('build' + kind), site.ability, kind, COST[kind]);
      }
      for (const [resource, icon, label] of [
        ['minerals', 'ore', 'To ore +1'],
        ['gas', 'vent', 'To gas +1'],
      ]) {
        const button = action(
          label,
          'reassign-' + resource,
          () => input.issue({ type: 'reassign', resource }),
          'Assign one selected engineer to ' + resource,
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
          'Select one spare engineer for a separate task',
        );
      }
      modeButton('Gather', 'gather');
    } else if (combat || mode === 'tower') modeButton(mode === 'tower' ? 'Focus' : 'Attack move', 'assault');
    if (mode !== 'tower') modeButton('Move', 'move');
    if (lift) {
      action('Load', 'load', () => input.issue({ type: 'load' }),
        'Board up to ' + CAPACITY + ' troops within ' + LOAD_RADIUS + ' tiles. Select specific troops with the transport to load only those.');
      action('Unload', 'unload', () => input.issue({ type: 'unload' }), 'Land all passengers on clear ground beside each transport.');
    }
    if (carrier)
      action('Launch wing', 'deploy', () => input.issue({ type: 'deploy' }),
        'Deploy up to ' + WING_SIZE + ' interceptors from each carrier. Carriers also launch automatically in combat.');
    if (!workers)
      action('Hold', 'hold', () => input.issue({ type: 'hold' }), 'Stay here and engage any threats in range');
    action(workers ? 'Stop & repair' : 'Stop', 'stop', () => input.issue({ type: 'stop' }), workers
      ? 'Stop work and repair damaged allies within ' + REPAIR_RADIUS + ' tiles'
      : 'Clear orders and guard here');
    if (staged && mode === 'army' && combat) {
      for (const label of ['A', 'B']) {
        const id = 'squad' + label;
        action('Squad ' + label, id, () => input.group(id), 'Select one half of your army');
      }
    }
    if (card.childElementCount > 6) card.classList.add('wide');
    if (card.childElementCount > 8) card.classList.add('full');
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
      return '<small>' + factions[faction] + '</small><strong>Command</strong>H for Citadel · F for army';
    }
    const many = units.length > 1;
    const job = u.building;
    const unit = design(modelKind(u), u.faction);
    let name = unit.name;
    if (u.convoy) name = 'Transport ' + u.convoy;
    let detail = many ? (touch ? 'Pick order, then tap' : 'Right-click to give orders') : unit.role;
    if (many && !touch && units.every(soldier))
      detail = 'Shift + right-click to add waypoints';
    if (u.convoy) detail = 'Civilian convoy';
    if (u.shielded) detail = 'Shield active';
    if (u.kind === 0 && !many) {
      const target = s.nodes.find((n) => n.id === u.order?.target);
      detail = u.repairing ? 'Repairing ally' : target
        ? 'Hauling ' + target.type
        : { build: 'Building', hold: 'Holding', move: 'Moving' }[u.order?.type] ||
          (workerOnMission(u, ui.targets) ? 'On assignment' : 'Idle · Auto-repair');
    }
    if (!many && u.kind === 12 && !u.convoy) {
      detail = u.passengers.length + ' / ' + CAPACITY + ' aboard';
      detail += u.passengers.length
        ? '<div class="passengers">' + u.passengers.map((v) => '<img src="' + portrait(v.kind, v.faction) +
          '" alt="' + stats(v).name + '" title="' + stats(v).name + '">').join('') + '</div>'
        : ' · Range ' + LOAD_RADIUS;
    }
    if (!many && u.kind === 13) {
      const count = s.units.filter((v) => v.carrierId === u.id).length;
      detail = count + ' / ' + WING_SIZE + ' airborne' +
        (count < WING_SIZE ? (u.launchCooldown ? ' · ' + Math.ceil(u.launchCooldown) + 's' : ' · Ready') : '');
    }
    let sub =
      (u.side ? 'Enemy · ' : '') + factions[u.faction] +
      '  /  ' +
      (many ? units.length + ' selected' : Math.ceil(u.hp) + ' HP');
    let foot = progress(u.max - u.hp, u.max);
    if (many) {
      const kinds = new Set(units.map(modelKind));
      name = kinds.size === 1 ? name + ' × ' + units.length : 'Task force';
      const max = units.reduce((n, v) => n + v.max, 0);
      foot = progress(max - units.reduce((n, v) => n + v.hp, 0), max);
    } else if (job) {
      detail = (job.builder ? 'Building' : 'Paused') + ' · ' + Math.ceil(job.remaining) + 's';
      foot = progress(job.remaining, job.seconds);
    }
    const ground = territoryFor(s);
    if (!many) detail = effectText(groundEffect(ground, u)) || detail;
    else {
      const { active, contested } = effectCounts(ground, units);
      if (contested || active)
        detail = active + ' boosted · ' + (contested ? contested + ' contested' : effectText(faction));
    }
    const summary = online(u) && units.length ? '' : '<div>' + detail + '</div>';
    const picture = !many && !u.convoy
      ? '<img class="portrait" alt="" src="' + portrait(unit.kind, u.faction) + '">' : '';
    return picture + '<small>' + sub + '</small><strong>' + name + '</strong>' + foot + summary;
  }
  function aiming() {
    const site = ui.targets[0];
    if (
      staged &&
      ui.mode === 'move' &&
      ui.targets.some((m) => m.worker && !m.id) &&
      ui.ids.some((id) => find(s, id)?.kind === 0)
    )
      return 'Choose a marked site to send the selected engineers.';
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
        ['ore', 'Minerals', resource('minerals'), work.minerals],
        ['vent', 'Gas', resource('gas'), work.gas],
        ['cap', 'Supply', stock.used + ' / ' + stock.cap],
        ['logo', 'Tech', 'Tier ' + s.tier],
      ]
        .map(
          ([icon, name, value, crew]) =>
            '<div class="' +
            icon +
            '">' +
            glyph(icon) +
            '<span><small>' +
            name +
            '</small><b>' +
            value +
            '</b></span>' +
            (crew == null ? '' : '<i aria-label="' + crew + ' hauling">' + glyph('labor') + crew + '</i>') +
            '</div>',
        )
        .join('') + keycap('L'),
    );
    $('stock').classList.toggle('full', stock.used >= stock.cap);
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
    const ships = s.units.filter(transport).length;
    const workers = s.units.filter((v) => !v.side && v.kind === 0).length;
    const danger = s.time - s.lastAlarm < 12 || (hq && hq.hp < hq.max * 0.35);
    groups[0].classList.toggle('danger', danger);
    $('life').classList.toggle('danger', danger);
    [null, army, workers, work.idle, ships].forEach((n, i) => {
      if (i >= 3) groups[i].hidden = !n;
      if (n != null && groups[i].lastChild.textContent !== String(n)) groups[i].lastChild.textContent = n;
    });
    const selected = [
      u === hq && units.length === 1,
      units.length === army && units.every(soldier),
      units.length === workers && units.every((v) => v.kind === 0),
      units.length === work.idle &&
        units.every((v) => v.kind === 0 && !v.order && !workerOnMission(v, ui.targets)),
      units.length === ships && units.every(transport),
    ];
    for (let i = 0; i < groups.length; i++)
      groups[i].classList.toggle('selected', units.length > 0 && selected[i]);
    html('info', details(u, units));
    buildCard(u, units);
    if (!line.hidden) {
      const bases = units.filter(online);
      html('queue', queueView(bases));
      undo.hidden = !bases.some((base) => base.queue.length);
      const job = bases.length === 1 && bases[0].queue[0];
      const percent = job ? Math.round(100 * (1 - job.remaining / job.seconds)) : 0;
      if (line.lastPercent !== percent) {
        line.style.setProperty('--complete', percent + '%');
        line.lastPercent = percent;
      }
    }
    for (const b of card.children) {
      const resource = b.dataset.resource;
      if (resource) html('crew-' + resource, work[resource] + ' assigned');
      if (b.dataset.action.startsWith('squad')) {
        const pressed = String(ui.squad === b.dataset.action);
        if (b.getAttribute('aria-pressed') !== pressed) b.setAttribute('aria-pressed', pressed);
      }
      const c = b.price;
      if (c && !b.classList.contains('locked')) {
        b.classList.toggle('low-ore', c.minerals > s.minerals);
        b.classList.toggle('low-gas', c.gas > s.gas);
        if (!$('tip').hidden && $('tip').dataset.action === b.dataset.action) {
          html('shortfall', shortfall(s, stock, c, b.kind));
        }
      }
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
    // Losing the last engineer can leave a crew watching an unwinnable siege.
    // Keep playing when a convoy or fixed defenses might still win on their own.
    const stranded =
      !army &&
      !work.total &&
      s.minerals < COST[5].minerals &&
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
