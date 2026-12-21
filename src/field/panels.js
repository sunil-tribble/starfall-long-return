import { design, factions } from '../armada/catalog.js';
import { mapGround } from './terrain.js';
import { clock, footprint, policies, probabilityAt, snapshot } from './telemetry.js';
export { clock };
export const $ = (id) => document.getElementById(id);
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
export const ink = ['#51c7ff', '#ff6b56', '#bf9bff'];
export const names = factions.map((name) => name.split(' ')[0]);
export function icon(id, glyph) {
  $(id)
    .querySelector('use')
    .setAttribute('href', '#' + glyph);
}

const set = (element, value) => {
  if (element.textContent !== String(value)) element.textContent = value;
};
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const exact = new Intl.NumberFormat('en');
const meter = (v, max) => (max ? Math.round((100 * v) / max) + '%' : '—');

function score(replay, story, move) {
  const { personas, seed } = replay.header;
  const pair = personas.split(':');
  $('matchSeed').textContent =
    (replay.header.vanguard ? 'Vanguard · ' : replay.header.raids ? 'Raids trial · ' : '') + 'Seed ' + seed;
  for (const i of [0, 1]) {
    const [name, description] = policies[pair[i]];
    $('policy' + i).textContent = name + ' AI';
    $('strategy' + i).textContent = description;
  }
  const weights = story.hdr.model;
  $('estimate').textContent =
    'Win estimate weighs army value ' +
    meter(weights.w_army, 1) +
    ', economy ' +
    meter(weights.w_econ, 1) +
    ' and HQ health ' +
    meter(weights.w_hq, 1) +
    '.';
  const metrics = [
    ['Combat units', (s) => exact.format(s.army)],
    ['Engineers', (s) => exact.format(s.workers)],
    ['Minerals', (s) => exact.format(s.minerals)],
    ['Gas', (s) => exact.format(s.gas)],
    ['Supply', (s) => s.supply + ' / ' + s.cap],
    ['HQ health', (s) => (s.hq ? meter(s.hp, s.max) : 'No HQ')],
  ];
  const fields = metrics.map(([name, format]) => {
    const label = document.createElement('span');
    label.textContent = name;
    const values = [document.createElement('b'), document.createElement('b')];
    $('comparison').append(values[0], label, values[1]);
    return { values, format };
  });
  const open = (show) => {
    $('economy').hidden = !show;
    $('compare').setAttribute('aria-expanded', show);
  };
  $('compare').onclick = () => open($('economy').hidden);
  $('closeEconomy').onclick = () => open(false);
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#score,#economy')) open(false);
  });
  let sides;
  for (const i of [0, 1])
    $('base' + i).onclick = () => {
      if (!sides[i].hq) return;
      move(...sides[i].hq);
      open(false);
    };
  return (stats, prob) => {
    sides = stats;
    $('prob').style.width = prob / 100 + '%';
    const blue = Math.round(prob / 100);
    for (let i = 0; i < 2; i++) {
      const team = stats[i];
      set($('army' + i), team.army);
      set($('bank' + i), compact.format(team.minerals));
      set($('supply' + i), team.supply + '/' + team.cap);
      set($('odds' + i), (i ? 100 - blue : blue) + '%');
      $('base' + i).disabled = !team.hq;
      for (const { values, format } of fields) set(values[i], format(team));
    }
  };
}

function tacticalMap(size, move) {
  const map = $('minimap'),
    ctx = map.getContext('2d');
  const bg = document.createElement('canvas'),
    ground = bg.getContext('2d');
  const n = (bg.width = bg.height = map.width),
    scale = n / size;
  mapGround(bg, size);
  ground.save();
  ground.globalCompositeOperation = 'lighter';
  ground.globalAlpha = 0.17;
  ground.drawImage(bg, 0, 0);
  ground.restore();
  ground.strokeStyle = '#c9edff38';
  ground.lineWidth = 1.5;
  ground.beginPath();
  for (let i = 1; i < 8; i++) {
    const x = (n * i) / 8;
    ground.moveTo(x, 0);
    ground.lineTo(x, n);
    ground.moveTo(0, x);
    ground.lineTo(n, x);
  }
  ground.stroke();
  $('grid').textContent = size + '²';
  const resize = $('mapTitle');
  let lastView;
  resize.onclick = () => {
    const big = $('atlas').classList.toggle('expanded');
    resize.setAttribute('aria-expanded', big);
    resize.title = (big ? 'Shrink' : 'Expand') + ' tactical map (M)';
    resize.setAttribute('aria-label', resize.title);
    // A paused replay has no animation redraw when the map expands.
    if (lastView) render(...lastView);
  };
  let target;
  const directions = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  map.onkeydown = (e) => {
    if (!directions[e.key]) return;
    e.preventDefault();
    const [dx, dz] = directions[e.key],
      step = size / (e.shiftKey ? 8 : 32);
    move(clamp(target.x + dx * step, 0, size), clamp(target.z + dz * step, 0, size));
  };
  function ring(x, z, r, color, width) {
    ctx.beginPath();
    ctx.arc(x, z, r, 0, 2 * Math.PI);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function sector(x, z, bases) {
    const hq = bases.find(([bx, bz]) => Math.hypot(bx - x * scale, bz - z * scale) <= scale * 6);
    if (hq) return names[hq[2]] + ' HQ';
    const cell = (v) => clamp(Math.floor((v * 8) / size), 0, 7);
    return 'Sector ' + String.fromCharCode(65 + cell(x)) + (cell(z) + 1);
  }
  function cameraBox(x, z, yaw, corners, color) {
    ctx.save();
    ctx.translate(x * scale, z * scale);
    ctx.rotate(-yaw);
    ctx.beginPath();
    // Tiny frustums obscure the fight. Keep the exact footprint in the expanded view.
    if (!$('atlas').classList.contains('expanded') && Math.abs(corners[0][0]) * scale < 32) {
      ctx.arc(0, 0, 20, 0, Math.PI * 2);
    } else {
      for (const [dx, dz] of corners) ctx.lineTo(dx * scale, dz * scale);
      ctx.closePath();
      ctx.lineJoin = 'round';
      ctx.fillStyle = color + '0f';
      ctx.fill();
    }
    ctx.strokeStyle = '#061421d9';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }
  function render({ units, shots }, field, selected, dual, second) {
    target = field.center;
    ctx.drawImage(bg, 0, 0);
    // Draw the HQs last so workers at spawn never cover their map symbols.
    const bases = [];
    let focus;
    ctx.fillStyle = '#020a12d9';
    for (const [, , , x, z] of units) ctx.fillRect(x * 0.01 * scale - 5, z * 0.01 * scale - 5, 10, 10);
    for (const [id, kind, side, x, z] of units) {
      const px = x * 0.01 * scale,
        pz = z * 0.01 * scale;
      if (kind === 6) bases.push([px, pz, side]);
      else {
        const d = kind === 9 ? 11 : kind === 0 ? 5 : 7;
        ctx.fillStyle = side ? '#ff624b' : '#4ecbff';
        ctx.fillRect(px - d / 2, pz - d / 2, d, d);
      }
      if (id === selected) focus = [px, pz];
    }
    for (const [px, pz, side] of bases) {
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#040f1b';
      ctx.fillRect(-10, -10, 20, 20);
      ctx.strokeStyle = ink[side];
      ctx.lineWidth = 5;
      ctx.strokeRect(-9, -9, 18, 18);
      ctx.fillStyle = ink[side];
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
    for (const [, , x, z] of shots) {
      ctx.fillStyle = '#ffda84';
      ctx.fillRect(x * 0.01 * scale - 1.8, z * 0.01 * scale - 1.8, 3.6, 3.6);
    }
    if (focus) ring(...focus, 10, '#ffe7a5', 3);
    const corners = footprint(field, dual);
    cameraBox(target.x, target.z, field.yaw, corners, '#ffffff');
    $('views').hidden = !dual;
    if (dual) {
      cameraBox(...second, field.yaw, corners, '#ffd17c');
      const first = sector(target.x, target.z, bases),
        other = sector(...second, bases);
      const tile = (x, z) => 'Tile ' + Math.round(x) + ', ' + Math.round(z);
      set($('view0'), first === other ? tile(target.x, target.z) : first);
      set($('view1'), first === other ? tile(...second) : other);
    }
  }
  // The map draws recorded tiles, not subframe poses. At slow speed a
  // volley can hold one frame for sixteen renders. Field vectors mutate
  // in place, so compare their scalar values along with the frame identity.
  let lastMap;
  return (frame, field, selected, dual, second) => {
    const { center, camera, distance, pitch, yaw } = field;
    const key = [
      frame, selected, dual, second?.[0], second?.[1], center.x, center.z,
      distance, pitch, yaw, camera.aspect, camera.fov, camera.far,
    ];
    if (lastMap && key.every((v, i) => v === lastMap[i])) return;
    lastMap = key;
    lastView = [frame, field, selected, dual, second];
    render(...lastView);
  };
}

function drawCurve(story, total) {
  const graph = $('curve'),
    g = graph.getContext('2d');
  const w = graph.width,
    h = graph.height;
  g.strokeStyle = '#bce4ff47';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(0, h / 2);
  g.lineTo(w, h / 2);
  g.stroke();
  for (let i = 0; i < 2; i++) {
    g.save();
    g.beginPath();
    g.rect(0, (i * h) / 2, w, h / 2);
    g.clip();
    g.beginPath();
    for (const [t, prob] of story.series) g.lineTo((w * t) / total, h * (1 - prob / 10000));
    g.strokeStyle = ink[i];
    g.lineWidth = 2.5;
    g.stroke();
    g.lineTo(w, h / 2);
    g.lineTo(0, h / 2);
    g.closePath();
    g.fillStyle = ink[i] + '43';
    g.fill();
    g.restore();
  }
  // A short match may be one continuous engagement. Use the sampled net
  // declines in each army to show the action inside that interval.
  const strip = $('activity'),
    a = strip.getContext('2d');
  const { ticks, army_count: armies } = story.curves;
  const drops = armies.map(([blue, red], i) =>
    i ? Math.max(0, armies[i - 1][0] - blue) + Math.max(0, armies[i - 1][1] - red) : 0,
  );
  const peak = Math.max(1, ...drops);
  a.fillStyle = '#91afc4';
  for (let i = 1; i < ticks.length; i++) {
    const height = Math.sqrt(drops[i] / peak) * strip.height;
    const w = Math.max(3, (((ticks[i] - ticks[i - 1]) * strip.width) / total) * 0.84);
    a.fillRect((ticks[i - 1] / total) * strip.width, strip.height - height, w, height);
  }
}

export function highlightText(m, tech) {
  let line = m.commentary.lines[m.kind === 'fight' ? 1 : 0].text;
  if (m.kind === 'tier3_unfurl') {
    // The saved reel omits the spawn ID. Both sides can field several kinds
    // on tick one, so join the recorded label and side to the tech ledger.
    const arrival = tech.find(({ first_t, owner, name }) =>
      first_t === m.t && line.includes((owner ? 'RED' : 'BLUE') + ' fields its first ' + name + '.'),
    );
    if (arrival) line = line.replace(arrival.name, design(arrival.kind, arrival.owner).name);
  }
  return line
    .replace(/^\d+:\d+ — /, '')
    .replace(/^[a-z]/, (c) => c.toUpperCase())
    .replaceAll('BLUE', names[0])
    .replaceAll('RED', names[1]);
}

function timeline(story, reel, verify, total, seek) {
  const cursor = $('cursor'),
    scrub = $('scrub'),
    preview = $('preview');
  $('duration').textContent = clock(total);
  scrub.max = total;
  const labels = {
    comeback_flip: 'Comeback',
    lead_flip: 'Lead change',
    tier3_unfurl: 'First deployment',
    fight: 'Clash',
    march: 'Advance',
    swing: 'Momentum shift',
  };
  const moments = reel.highlights;
  for (const m of moments) {
    const label = labels[m.kind] || m.label;
    const btn = document.createElement('button');
    const stamp = document.createElement('time');
    stamp.textContent = clock(m.t);
    const description = document.createElement('small');
    description.textContent = highlightText(m, story.tech);
    btn.append(stamp, label, description);
    btn.onclick = () => seek(m.t);
    $('clips').append(btn);
    const dot = document.createElement('button');
    dot.setAttribute('aria-label', label + ' · ' + clock(m.t));
    dot.dataset.name = label;
    dot.dataset.tick = m.t;
    dot.style.left = (100 * m.t) / total + '%';
    dot.onclick = btn.onclick;
    $('markers').append(dot);
  }
  if (!moments.length) $('clips').textContent = 'No highlights recorded in this match.';
  $('verified').textContent =
    verify.verdict === 'PASS'
      ? verify.facts_ok + ' / ' + verify.facts_checked + ' commentary facts verified against the replay'
      : 'Commentary unverified';
  drawCurve(story, total);
  const graph = $('curve');
  graph.onclick = (e) => seek(Math.round((e.offsetX / graph.clientWidth) * total));
  const track = $('track');
  track.onpointermove = (e) => {
    const rect = track.getBoundingClientRect();
    const button = e.target.closest('#markers button');
    const ratio = clamp((e.clientX - rect.left) / rect.width, 0, 1);
    const t = button ? Number(button.dataset.tick) : Math.round(total * ratio);
    const battle = story.engagements.find((b) => b.t0 <= t && b.t1 >= t);
    const label = button ? button.dataset.name : battle ? 'Engagement' : '';
    preview.textContent = clock(t) + (label ? '  ·  ' + label : '');
    preview.style.left = clamp(e.clientX - rect.left, 96 - rect.left, innerWidth - rect.left - 96) + 'px';
    preview.hidden = false;
  };
  track.onpointerleave = () => (preview.hidden = true);
  track.onpointerup = (e) => {
    if (e.pointerType === 'touch') preview.hidden = true;
  };
  return (t) => {
    set($('now'), clock(t));
    if (!scrub.matches(':active')) scrub.value = t;
    scrub.setAttribute('aria-valuetext', clock(t));
    track.style.setProperty('--filled', (100 * t) / total + '%');
    cursor.style.left = (100 * t) / total + '%';
  };
}

function inspectionLink(node, unit, label) {
  // Keep the link in place while the selected unit moves or takes damage.
  if (node.dataset.design === unit.slug) return;
  node.dataset.design = unit.slug;
  if (unit.index < 0) {
    node.textContent = label;
    return;
  }
  const link = document.createElement('a');
  link.href = './atelier.html?group=' + unit.group + '&i=' + unit.index;
  link.target = '_blank';
  link.rel = 'noopener';
  link.title = 'Inspect ' + unit.name + ' in 3D (new tab)';
  link.textContent = label + ' ↗';
  node.replaceChildren(link);
}

function hangar(story, frame, stats, kind, side) {
  $('hangar').style.setProperty('--accent', ink[side]);
  $('side').setAttribute('aria-label', names[side] + ' · Switch faction');
  $('side').innerHTML =
    `<svg class="crest"><use href="#fleet-${side}"/></svg>${names[side]}<svg><use href="#swap"/></svg>`;
  const unit = design(kind, side);
  inspectionLink($('role'), unit, unit.role);
  const first = story.tech.find((item) => item.owner === side && item.kind === kind)?.first_t;
  if (first == null) return set($('deployment'), 'Not in this replay');
  const count = stats[side].counts[kind] || 0;
  set(
    $('deployment'),
    first <= frame.t
      ? count + ' in play  ·  First fielded ' + clock(first)
      : 'Not yet fielded at ' + clock(frame.t),
  );
}

export function panels(replay, story, reel, verify, seek, move) {
  const board = score(replay, story, move);
  const map = tacticalMap(replay.size, move);
  const transport = timeline(story, reel, verify, replay.total, seek);
  const { winner, kills } = story.result;
  $('finish')
    .querySelector('use')
    .setAttribute('href', winner === null ? '#mark' : '#fleet-' + winner);
  $('finish').style.setProperty('--accent', winner === null ? 'var(--gold)' : ink[winner]);
  $('finalStats').textContent =
    `Units lost   ·   ${names[0]} ${exact.format(kills[1])}   /   ${names[1]} ${exact.format(kills[0])}`;
  $('rematch').onclick = () => $('create').click();
  document.addEventListener('keydown', (e) => {
    if ($('setup').open || $('interface').hidden) return;
    if (e.code === 'KeyM' && !e.metaKey && !e.ctrlKey) $('mapTitle').click();
    if (e.key !== 'Escape') return;
    if (!$('economy').hidden) $('closeEconomy').click();
    else if ($('atlas').classList.contains('expanded')) $('mapTitle').click();
    else return;
    e.preventDefault();
  });
  let sample, stats, hasOverlay = false;
  function update(frame, field, selected, hover, dual, second) {
    if (frame !== sample) {
      sample = frame;
      stats = snapshot(frame);
      board(stats, probabilityAt(story.series, frame.t));
      transport(frame.t);
    }
    map(frame, field, selected, dual, second);
    const unit = field.screen.get(selected);
    $('unit').hidden = !unit || dual;
    if (unit && !dual) {
      const { u } = unit;
      $('unit').style.color = ink[u[2]];
      const model = design(u[1], u[2]);
      inspectionLink($('unit').querySelector('b'), model, model.name);
      $('unit').querySelector('span').textContent =
        names[u[2]] + '  ·  ' + Math.ceil(u[5] / 10) + ' / ' + Math.ceil(u[6] / 10) + ' HP';
      $('unit').querySelector('i').style.width = (u[5] / u[6]) * 100 + '%';
    }
    const h = $('hud').getContext('2d');
    // Leave a blank full-screen canvas untouched when no bars are due.
    if (hasOverlay) h.clearRect(0, 0, innerWidth, innerHeight);
    hasOverlay = dual;
    if (dual) {
      h.fillStyle = '#070e18';
      h.fillRect(innerWidth / 2 - 2, 0, 4, innerHeight);
      return;
    }
    for (const [id, { u, sx, sy, hp, max, high }] of field.screen) {
      const active = id === selected || id === hover;
      if (!active && (hp / max > 0.28 || hp === 0 || field.distance > 26)) continue;
      hasOverlay = true;
      const w = active ? 51 : Math.min(19, Math.max(12, Math.round(315 / field.distance)));
      const x = Math.floor(sx - w / 2),
        y = Math.floor(sy - (high * innerHeight * 0.72) / field.distance - 10);
      h.fillStyle = active ? '#040911e5' : '#03091298';
      h.fillRect(x - 1, y - 1, w + 2, active ? 5 : 4);
      h.fillStyle = ink[u[2]];
      h.fillRect(x, y, active ? (w * hp) / max : Math.max(1, (w * hp) / max), active ? 3 : 2);
      if (active) {
        h.font = '600 11px sans-serif';
        h.textAlign = 'center';
        const name = design(u[1], u[2]).name + (id === selected ? ` · ${id}` : '');
        const width = h.measureText(name).width + 14;
        h.fillStyle = '#050c17da';
        h.fillRect(sx - width / 2, y - 24, width, 20);
        h.fillStyle = 'white';
        h.fillText(name, sx, y - 10);
      }
    }
  }

  update.showcase = (kind, side, frame) => {
    // A roster deep-link can open before the first battlefield draw.
    hangar(story, frame, sample === frame ? stats : snapshot(frame), kind, side);
  };
  return update;
}

export function matchSetup(pause, resume) {
  const setup = $('setup');
  // The fullgame feed runs with two unswapped slots. --hard selects seed % 2.
  const seed = $('seed');
  seed.oninput = () => {
    const side = seed.valueAsNumber % 2;
    set(
      $('hardSlot'),
      seed.validity.valid
        ? 'This seed puts ' + names[side] + ' on Hard and ' + names[1 - side] + ' on Normal.'
        : 'Enter a whole seed to determine the Hard AI.',
    );
  };
  const randomize = () => {
    seed.value = 1 + (crypto.getRandomValues(new Uint32Array(1))[0] % 2147483647);
    seed.oninput();
  };
  $('random').onclick = randomize;
  const describeOpening = () => {
    const pair = [$('blue').value, $('red').value];
    const eligible = pair.includes('aggro') && pair.includes('econ');
    $('raids').disabled = !eligible;
    if (!eligible && $('raids').checked) $('standard').checked = true;
    const description = $('raids').checked
      ? 'Aggro probes earlier and can split attacks across exposed engineers. Experimental balance varies by seed and faction.'
      : $('vanguard').checked
        ? 'Each side gains 4 interceptors, 4 strike craft and 2 siege units at the start.'
        : 'Each side starts with a Citadel and 4 engineers.';
    set($('openingDetails'), description + (!eligible ? ' Raids trial requires Aggro versus Econ.' : ''));
  };
  $('openings').onchange = describeOpening;
  for (const color of ['blue', 'red']) {
    const select = $(color);
    select.onchange = () => {
      set($(color + 'Details'), policies[select.value][1]);
      describeOpening();
    };
    select.onchange();
  }
  $('create').onclick = () => {
    randomize();
    $('message').textContent = '';
    pause();
    setup.showModal();
  };
  setup.onclose = resume;
  $('cancel').onclick = () => setup.close();
  const fields = [...$('parameters').querySelectorAll('input,select,button')];
  function pending(active) {
    for (const el of fields) el.disabled = active;
    if (!active) describeOpening();
    $('start').setAttribute('aria-busy', active);
    set($('start').querySelector('span'), active ? 'Preparing replay…' : 'Simulate match');
    setup.oncancel = active ? (event) => event.preventDefault() : null;
  }
  $('parameters').onsubmit = async (e) => {
    e.preventDefault();
    const body = { seed: Number($('seed').value), blue: $('blue').value, red: $('red').value };
    if ($('vanguard').checked) body.vanguard = true;
    if ($('raids').checked) body.raids = true;
    pending(true);
    $('message').textContent = 'Running the simulation and checking commentary…';
    try {
      const response = await fetch('/matches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.headers.get('content-type')?.includes('application/json'))
        throw Error('Launch with node tools/serve.js to create matches.');
      const value = await response.json();
      if (response.status === 409)
        throw Error('Another match is running. Wait for it to finish, then try again.');
      if (!response.ok) throw Error(value.error);
      location.search = '?match=' + value.base.split('/')[2];
    } catch (error) {
      $('message').textContent = error.message;
      pending(false);
    }
  };
}
