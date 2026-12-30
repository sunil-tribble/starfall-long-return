import { DT } from '../src/mission/state.mjs';
import { byId } from './champions.mjs';
import { duelControls } from './duel-controls.mjs';
import { canAutoCast } from './power-orders.mjs';
import { active, powerError, powerSpec, powerState, powerTarget } from './powers.mjs';
import { $, impact } from './ui.mjs';
import { colors } from './roster.mjs';

const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
const attr = (node, key, value) => {
  if (node.getAttribute(key) !== String(value)) node.setAttribute(key, value);
};
const seconds = (end, now) => (Math.max(0, end - now) * DT).toFixed(1) + 's';
const cost = spec => spec.cooldown ? spec.cooldown + 's cooldown' : 'Once per battle';
const target = spec => spec.input === 'point' ? 'Aim' : 'Self';
const perPage = 4;
const pageOf = slot => Math.floor(slot / perPage);

// Project the same radii as the simulation. Clip the far arc when terrain
// crosses the camera at command zoom.
function ring(ctx, p, radius, project, tint, fill, heading = 0, arc = Math.PI, hole = 0) {
  ctx.beginPath();
  let open = arc === Math.PI;
  if (!open) {
    const [x, y] = project(p);
    ctx.moveTo(x, y);
  }
  for (let i = 0; i <= 96; i++) {
    const t = heading - arc + i * arc / 48;
    const [x, y, z] = project({ x: p.x + radius * Math.cos(t), z: p.z + radius * Math.sin(t) });
    if (z > 1 || z < -1) { open = true; continue; }
    if (open) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
    open = false;
  }
  if (arc !== Math.PI) ctx.closePath();
  if (hole) {
    for (let i = 0; i <= 48; i++) {
      const t = i * Math.PI / 24;
      const [x, y] = project({ x: p.x + hole * Math.cos(t), z: p.z + hole * Math.sin(t) });
      if (!i) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = tint;
  ctx.stroke();
  if (fill) {
    ctx.fillStyle = tint + '28';
    ctx.fill('evenodd');
  }
}

function preview(ctx, s, u, spec, point, project) {
  ctx.setLineDash([6, 5]);
  ring(ctx, u, spec.range, project, '#ffda87');
  ctx.setLineDash([]);
  if (!point) return;
  const valid = Math.hypot(point.x - u.x, point.z - u.z) <= spec.range;
  const tint = valid ? '#ff833d' : '#ad9f9f';
  const end = powerTarget(s, u, spec, point);
  const dx = end.x - u.x, dz = end.z - u.z, length = Math.hypot(dx, dz);
  if (spec.shape === 'ring') return ring(ctx, end, spec.radius, project, tint, true, 0, Math.PI, spec.innerRadius);
  if (spec.shape === 'cross') {
    const r = spec.radius, w = spec.halfWidth;
    ctx.beginPath();
    for (const [i, j] of [[w, w], [r, w], [r, -w], [w, -w], [w, -r], [-w, -r],
      [-w, -w], [-r, -w], [-r, w], [-w, w], [-w, r], [w, r]]) {
      const [x, y] = project({ x: end.x + i, z: end.z + j });
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = tint;
    ctx.fillStyle = tint + '38';
    ctx.stroke(); ctx.fill();
    return;
  }
  if (spec.halfAngle) {
    const heading = Math.atan2(dz, dx);
    ring(ctx, u, length, project, tint, true, heading, spec.halfAngle);
    if (spec.coreAngle) ring(ctx, u, length, project, valid ? '#ffe891' : tint, true, heading, spec.coreAngle);
    return;
  }
  if (spec.halfWidth && length) {
    const nx = -dz * spec.halfWidth / length, nz = dx * spec.halfWidth / length;
    ctx.beginPath();
    for (const [p, sign] of [[u, 1], [end, 1], [end, -1], [u, -1]]) {
      const [x, y] = project({ x: p.x + nx * sign, z: p.z + nz * sign });
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle = tint;
    ctx.fillStyle = tint + '38';
    ctx.stroke(); ctx.fill();
    if (spec.code === 'P14' || spec.shape === 'line') return;
  }
  if (spec.code === 'P16') {
    // Divine passage selects nearby companions at departure.
    ring(ctx, u, spec.radius, project, '#77e2ff', true);
    const [x, y] = project(u), [tx, ty] = project(point);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty);
    ctx.strokeStyle = tint;
    ctx.stroke();
  }
  if (spec.code === 'P16' || !spec.radius) {
    const [x, y] = project(end);
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, 2 * Math.PI);
    ctx.strokeStyle = tint;
    ctx.stroke();
    return;
  }
  ring(ctx, end, spec.radius, project, tint, true);
  if (spec.innerRadius) ring(ctx, end, spec.innerRadius, project, valid ? '#ffe891' : tint, true);
}

function champion(u, slot, action) {
  const button = document.createElement('button'), hero = byId[u.hero];
  const key = (slot % perPage + 7) % 10;
  if (slot === 3) button.id = 'commander';
  button.dataset.command = 'hero' + slot;
  button.dataset.hero = u.hero;
  button.hidden = pageOf(slot) !== 0;
  button.setAttribute('aria-keyshortcuts', slot === 3 ? '0 E' : key);
  button.innerHTML = `<img alt="" draggable="false" src="../art/${u.hero}-thumb.webp">
    <kbd>${slot === 3 ? '0 / E' : key}</kbd><b class="${hero.name.length > 12 ? 'long' : ''}">${hero.name}</b><i></i>`;
  button.onclick = () => action('hero' + (slot % perPage));
  $('champions').append(button);
  const bar = button.querySelector('i');
  return { button, bar, u, name: hero.name, key };
}

// Match the tactical map's rotation for the Kaurava player. A separate
// layer keeps the range ring visible between radar refreshes during pause.
function mapRange(s) {
  const overlay = $('mapRange'), radar = $('radar'), ctx = overlay.getContext('2d');
  overlay.width = overlay.height = s.size;
  let width, height;
  return (u, radius) => {
    if (!u) {
      if (!overlay.hidden) overlay.hidden = true;
      return;
    }
    if (overlay.hidden || width !== innerWidth || height !== innerHeight) {
      const rect = radar.getBoundingClientRect();
      Object.assign(overlay.style, { left: rect.left + 'px', top: rect.top + 'px',
        width: rect.width + 'px', height: rect.height + 'px', transform: radar.style.transform });
      width = innerWidth;
      height = innerHeight;
      overlay.hidden = false;
    }
    ctx.clearRect(0, 0, s.size, s.size);
    ctx.beginPath();
    ctx.arc(u.x, u.z, radius, 0, Math.PI * 2);
    ctx.lineWidth = 15;
    ctx.strokeStyle = '#21121e';
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffdf78';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(u.x, u.z, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#ffdf78';
    ctx.fill();
  };
}

export function powerControls({ s, aim, mode, toast, select, project, order, go, ready, start, control }) {
  const side = s.player, heroes = s.heroes[side], cards = heroes.map((u, i) => champion(u, i, action));
  const guide = $('guide'), insight = $('insight'), omen = $('omen');
  const markMap = mapRange(s);
  const pages = Math.ceil(cards.length / perPage);
  const duel = duelControls({ s, order, toast, start, ready, choose });
  for (const name of ['pagePrev', 'pageNext', 'duel', 'auto']) $(name).onclick = () => action(name);
  const spells = [true, false].map(regular => {
    const id = regular ? 'skill' : 'ultimate';
    const cast = $(id), cancel = $(regular ? 'cancelSkill' : 'cancelPower');
    cast.onclick = () => action(id);
    cancel.onclick = () => {
      if (mode() === 'ultimate' && regular === targeting) return aim();
      const error = order(s, [], { type: 'cancelPower', slot, regular });
      toast(error || powerSpec(side, slot, regular).name + ' ended');
    };
    return { cast, cancel, regular };
  });

  // The active champion persists independently of wing orders. A single
  // hero selected on the field also becomes the caster for the two keys.
  let slot = 3, shown, previous, targeting, pinned = false;
  const auto = $('auto'), all = (1 << heroes.length) - 1;
  let enabled = true, reserved = 0, aiming, available = all;
  function sync(selected) {
    if (selected) {
      reserved = 0;
      if (selected.size < s.armies[side].count)
        for (const u of heroes) if (selected.has(u.id)) reserved |= 1 << u.slot;
    }
    const before = aiming;
    aiming = mode() === 'ultimate' ? slot : undefined;
    available = enabled ? all & ~reserved : 0;
    if (aiming != null) available &= ~(1 << aiming);
    control(available, before !== aiming ? before : undefined);
  }
  function focus(p) {
    const scale = Math.max(1, innerHeight / innerWidth);
    if (p.hero) {
      const h = byId[p.hero].high;
      go(p.x, p.z, Math.max(8.5, h * 4.05), h * .4, .44, p.id);
    }
    else if (p.kind === 'P17') go(p.x, p.z, 171 * scale, 11, .47);
    else if (p.kind === 'K17') go(p.x, p.z, 242 * scale, 9, .73);
    else if (p.angle || p.width && p.shape !== 'cross') {
      const length = Math.hypot(p.x - p.fromX, p.z - p.fromZ);
      go((p.x + p.fromX) / 2, (p.z + p.fromZ) / 2, Math.max(95, length * 2.75) * scale, .23);
    } else go(p.x, p.z, Math.max(16, (p.radius ?? 0) * 3.6) * scale, .23);
  }
  function tip() {
    const spec = powerSpec(side, slot, targeting);
    return spec.name + ' · Aim inside the gold ring';
  }
  function invoke(point) {
    const error = order(s, [], { type: targeting ? 'skill' : 'ultimate', slot, ...point });
    if (error) return toast(error);
    aim();
    const p = powerState(s, side, slot, targeting);
    focus(p);
    toast(cards[slot].name + ' · ' + powerSpec(side, slot, targeting).name);
    if (ready()) start();
  }
  function choose(index) {
    slot = index;
    select([heroes[slot]]);
  }
  function action(id) {
    if (s.result) return;
    hideGuide();
    if (id === 'auto') {
      enabled = !enabled;
      attr(auto, 'aria-pressed', enabled);
      set(auto.querySelector('span'), enabled ? 'On' : 'Off');
      sync();
      toast(enabled ? 'Auto on · Select a champion for manual control' : 'Auto off · Cast with Y and R');
      return;
    }
    if (id === 'duel') {
      aim();
      return duel.action(slot);
    }
    if (id === 'pageNext' || id === 'pagePrev') {
      aim();
      const page = (pageOf(slot) + (id === 'pageNext' ? 1 : -1) + pages) % pages;
      const first = page * perPage;
      const alive = heroes.slice(first, first + perPage).find(u => u.hp);
      slot = alive?.slot ?? first;
      if (previous?.length === 1 && previous[0].hero) select(alive ? [alive] : []);
      toast('Champions ' + (page + 1) + ' / ' + pages + ' · ' + (alive ? cards[slot].name : 'All fallen'));
      return;
    }
    if (id === 'commander' || id.startsWith('hero')) {
      const index = id === 'commander' ? 3 : pageOf(slot) * perPage + Number(id.slice(4));
      const { u, name } = cards[index];
      if (!u.hp) return toast(name + ' has fallen');
      choose(index);
      const live = active(s, side, slot);
      focus(live?.kind === 'P17' ? live : u);
      toast(name + ' · Manual · ' + Math.ceil(u.hp) + ' / ' + u.max + ' HP');
      return;
    }
    const regular = id === 'skill';
    if (mode() === 'ultimate' && targeting === regular) return aim();
    const live = active(s, side, slot, regular);
    if (live) { aim(); return focus(live); }
    const error = powerError(s, side, slot, regular);
    if (error) return toast(error);
    const spec = powerSpec(side, slot, regular);
    targeting = regular;
    if (spec.input === 'self') {
      aim();
      return invoke();
    }
    const u = heroes[slot];
    go(u.x, u.z, Math.max(1, innerHeight / innerWidth) * spec.range * 3.8, .23);
    aim('ultimate');
  }

  function hideGuide() {
    pinned = false;
    insight.hidden = true;
    attr(guide, 'aria-expanded', false);
  }
  guide.onclick = () => {
    if (pinned) return hideGuide();
    pinned = true;
    attr(guide, 'aria-expanded', true);
    insight.hidden = false;
  };
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('#summon')) hideGuide();
  });
  document.addEventListener('keydown', e => {
    if (e.code === 'Escape' && pinned) {
      e.preventDefault();
      hideGuide();
    } else if (!['Enter', 'Space'].includes(e.code)) hideGuide();
  });
  for (const { cast } of spells) {
    cast.parentElement.onpointerenter = e => {
      if (e.pointerType === 'mouse' && !mode()) insight.hidden = false;
    };
    cast.parentElement.onpointerleave = () => { if (!pinned) hideGuide(); };
  }

  function bind() {
    const { name, u } = cards[slot];
    const page = pageOf(slot);
    for (const card of cards) card.button.hidden = pageOf(card.u.slot) !== page;
    set($('heroPage'), (page + 1) + '/' + pages);
    insight.innerHTML = `<h3><img alt="" src="../art/${u.hero}-thumb.webp">${name}<span></span></h3>`;
    for (const spell of spells) {
      const { cast, regular } = spell, spec = powerSpec(side, slot, regular);
      const mark = !regular && slot === 3 ? `<img alt="" src="../art/${side ? 'K' : 'P'}17-thumb.webp">`
        : `<svg aria-hidden="true" viewBox="0 0 40 40"><use href="#${regular ? 'bow' : 'star'}"/></svg>`;
      cast.innerHTML = mark + `<span>${spec.name}<small></small></span><kbd>${regular ? 'Y' : 'R'}</kbd><i></i>`;
      spell.label = cast.querySelector('small');
      spell.bar = cast.querySelector('i');
      spell.spec = spec;
      const section = document.createElement('section');
      section.innerHTML = `<h4>${spec.name}<span>${cost(spec)}</span></h4><p>${spec.description}</p><b></b>`;
      insight.append(section);
      spell.result = section.querySelector('b');
    }
    shown = slot;
  }
  function updateSpell({ regular, cast, label, bar, cancel, result, spec }, tick) {
    const p = powerState(s, side, slot, regular), live = active(s, side, slot, regular);
    const aiming = mode() === 'ultimate' && regular === targeting;
    const cooldown = regular && p?.ready > tick;
    const error = powerError(s, side, slot, regular);
    const status = aiming ? 'Choose target' : live ? seconds(p.end, tick) + ' active' :
      p && !regular ? p.cancelled ? 'Interrupted' : impact(p, true) :
      !heroes[slot].hp ? 'Fallen' : cooldown ? seconds(p.ready, tick) + ' left' :
      error ? s.duel && !s.duel.end && s.duel.slots[side] === slot ? 'Dueling' : 'Unavailable' :
      target(spec) + ' · ' + (regular ? spec.cooldown + 's' : 'Once');
    set(label, status);
    set(result, p ? impact(p) : '');
    attr(cast, 'aria-pressed', aiming || !!live);
    attr(cast, 'aria-label', spec.name + ' · ' + status + '. ' + cost(spec) + '. ' + spec.description);
    const disabled = !!s.result || !!error && !live;
    const hideCancel = !!s.result || !aiming && !live;
    if (cast.disabled !== disabled) cast.disabled = disabled;
    if (cancel.hidden !== hideCancel) cancel.hidden = hideCancel;
    if (!cancel.hidden) {
      attr(cancel, 'title', aiming ? 'Cancel aim' : 'End ' + spec.name + (regular ? '' : ' without restoring the charge'));
      attr(cancel, 'aria-label', cancel.title);
    }
    const fraction = live ? (p.end - tick) / (p.end - p.start) : cooldown ? (tick - p.start) / (p.ready - p.start) : 0;
    bar.style.transform = 'scaleX(' + fraction + ')';
  }

  function alertPower() {
    // Preserve the blast warning even when several powers overlap.
    const commander = active(s, 1) ?? active(s, 0);
    if (commander) return commander;
    for (const team of [1 - side, side]) {
      for (let i = 0; i < heroes.length; i++) {
        const p = active(s, team, i);
        if (p) return p;
      }
    }
  }
  omen.onclick = () => {
    const p = alertPower();
    if (p) focus(p);
  };
  function update(chosen) {
    if (chosen !== previous && chosen.length === 1 && chosen[0].hero) slot = chosen[0].slot;
    previous = chosen;
    if (slot !== shown) bind();
    duel.update();
    if (mode() === 'ultimate' && powerError(s, side, slot, targeting)) aim();
    const tick = s.tick + 1;
    for (const [i, { button, bar, u, name, key }] of cards.entries()) {
      if (button.hidden) continue;
      const spent = !!powerState(s, side, i);
      const life = u.hp ? Math.ceil(u.hp) + ' / ' + u.max + ' HP' : 'Fallen';
      const use = spent ? 'Divine power used' : 'Divine power ready';
      attr(button, 'aria-pressed', i === slot);
      const setting = canAutoCast(s, u, available) ? 'Auto' : 'Manual';
      const detail = life + (u.hp ? ' · ' + use + ' · ' + setting : '');
      attr(button, 'aria-label', name + ' · ' + detail);
      attr(button, 'title', name + ' (' + key + ') · ' + detail);
      if (button.disabled !== !u.hp) button.disabled = !u.hp;
      bar.style.transform = 'scaleX(' + u.hp / u.max + ')';
      button.classList.toggle('reserved', enabled && !!u.hp && setting === 'Manual');
      button.classList.toggle('spent', spent);
      button.classList.toggle('casting', !!(active(s, side, i) || active(s, side, i, true)));
      if (i === slot) set(insight.querySelector('h3 span'), u.hp ? setting + ' · ' + life : life);
    }
    for (const spell of spells) updateSpell(spell, tick);
    const p = alertPower();
    if (omen.hidden !== !p) omen.hidden = !p;
    if (p) {
      const name = powerSpec(p.side, p.slot).name;
      const info = p.kind === 'K17' ? (side ? 'Impact in ' : 'Evacuate · ') :
        p.pulses.length > 1 ? 'Pulse ' + (p.count + 1) + ' in ' : 'Cast in ';
      set(omen, name + ' · ' + info + seconds(p.pulses[p.count], tick));
      omen.style.setProperty('--alert', colors[p.side]);
    }
  }
  function draw(ctx, point) {
    ctx.save();
    if (mode() === 'ultimate') {
      const spec = powerSpec(side, slot, targeting);
      markMap(heroes[slot], spec.range);
      preview(ctx, s, heroes[slot], spec, point, project);
    } else markMap();
    ctx.lineWidth = 1.6;
    ctx.shadowBlur = 4;
    ctx.shadowColor = '#000';
    for (const u of heroes) {
      if (!u.hp || active(s, side, u.slot) || pageOf(u.slot) !== pageOf(slot)) continue;
      const [x, y, depth] = project(u, 2.4);
      if (Math.abs(depth) > 1) continue;
      const focused = slot === u.slot;
      ctx.save();
      ctx.translate(x, y - 16);
      ctx.beginPath();
      const r = focused ? 7 : 4;
      ctx.moveTo(0, r + 2); ctx.lineTo(-r, 0); ctx.lineTo(0, -r - 2); ctx.lineTo(r, 0); ctx.closePath();
      ctx.strokeStyle = focused ? '#fff3bf' : '#381f09';
      ctx.fillStyle = focused ? colors[side] : '#ffd883';
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  return { action, invoke, update, draw, tip, control: sync };
}
