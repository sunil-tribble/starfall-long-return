import { design, grandAltitude, portrait } from '../armada/catalog.js';
import { footprint } from '../field/telemetry.js';
import { height, mapGround } from '../field/terrain.js';
import { $, clock, colors, formatCount, names } from './skirmish-menu.js';
import { dist } from './state.js';
import { ARMY_SIZE, GRAND_SIZE as SIZE, formations, legionOrder, legionPreview, wings } from './legions.js';

const labels = {
  army: 'Army', left: 'Left', center: 'Center', right: 'Right', support: 'Support', air: 'Air', fleet: 'Fleet',
  charge: 'Charge', assault: 'Attack', move: 'Move', hold: 'Hold', rally: 'Rally',
  line: 'Line', wedge: 'Wedge', column: 'Column',
};
const hints = {
  army: 'Select all units',
  air: 'Select interceptors and strike craft',
  fleet: 'Select escorts, battleships and carriers',
  charge: 'Pursue enemies until the field is clear',
  assault: 'Select an enemy to attack or ground to advance and fight',
  move: 'Move to a point without stopping to fight',
  hold: 'Stand your ground and fire at enemies in range',
  rally: 'Regroup at your deployment point',
  line: 'Reform in broad ranks for a wide front',
  wedge: 'Reform with a spearhead to break through the center',
  column: 'Reform into a narrow, deep column',
};
const hotkeys = {
  army: 'F', left: '1', center: '2', right: '3', support: '4', air: '5', fleet: '6',
  charge: 'G', assault: 'Q', move: 'M', hold: 'H', rally: 'R',
  line: 'L', wedge: 'B', column: 'N',
};
const symbols = {
  charge: 'M3 12 12 4l9 8-9-4zM3 21l9-8 9 8-9-4z',
  assault: 'M12 2v6m0 8v6M2 12h6m8 0h6m-2 0a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  move: 'M3 10 21 3l-7 18-3-8z',
  hold: 'M12 2 3 5v5q0 7 9 12 9-5 9-12V5zm0 4v11',
  rally: 'M5 22V3m1 1q4-3 8-1t7 0v10q-3 2-7 0t-8 1',
  line: 'M2 8h4m4 0h4m4 0h4M2 15h4m4 0h4m4 0h4',
  wedge: 'M2 14l10-9 10 9M5 19l7-6 7 6',
  column: 'M8 3v4m0 3v4m0 3v4M16 3v4m0 3v4m0 3v4',
};
const orders = ['charge', 'assault', 'move', 'hold', 'rally'];
const divisions = ['army', ...wings];
const portraits = { left: 1, center: 8, right: 5, support: 4, air: 2, fleet: 9 };
const states = {
  charge: 'Charging', hold: 'Holding', assault: 'Advancing', move: 'Moving',
  rally: 'Rallying', formation: 'Reforming', attack: 'Attacking',
};
const press = (button, active) => {
  if (button.getAttribute('aria-pressed') !== String(active)) button.setAttribute('aria-pressed', active);
};
const tau = Math.PI * 2;
const bannerHalfWidth = 52;
const clamp = (n) => Math.max(0, Math.min(SIZE, n));
const cursor = (e) => ({ x: e.clientX, z: e.clientY });
const set = (el, value) => {
  if (el.textContent !== String(value)) el.textContent = value;
};
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>';

function control(id, image = '') {
  const label = labels[id], key = hotkeys[id];
  const symbol = symbols[id];
  const title = hints[id] || 'Select ' + label.toLowerCase() + ' wing';
  return `<button data-command="${id}" aria-keyshortcuts="${key}" title="${title} (${key})">
    ${symbol ? `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${symbol}"/></svg>` : image}
    <span>${label}</span><kbd>${key}</kbd>${symbol ? '' : '<b></b><i></i>'}
  </button>`;
}

function commandDeck(s, units, go, act) {
  const side = s.player;
  const radar = $('radar');
  const roster = divisions.map((id) => ({ id, count: 0, alive: 0, picked: 0 }));
  const byWing = Object.fromEntries(roster.map((card) => [card.id, card]));
  // The health bars retain their opening denominators after casualties.
  for (const u of units) byWing[u.wing].count++;
  byWing.army.count = units.length;
  for (const card of roster) card.alive = card.count;
  $('economy').innerHTML = icon('star') + '<div>Grand battle<small id="strength"></small></div>';
  const standings = s.armies.map((a) => {
    const button = document.createElement('button');
    button.style.setProperty('--accent', colors[a.side]);
    button.innerHTML = icon('fleet-' + a.side) + '<span>' + names[a.side] +
      (side === a.side ? ' <em>You</em>' : '') + '</span><b></b><i></i>';
    button.title = 'Center on ' + names[a.side];
    button.onclick = () => go(a.x, a.z, 36, .23);
    $('standings').append(button);
    return { button, army: a };
  });
  const dock = $('dock');
  dock.innerHTML = `
    <div class="ranks">
      <div class="formation-status"><strong id="picked"></strong><span id="stance"></span></div>
      <div class="wings">${roster.map(({ id }) => control(id, id === 'army'
        ? icon('fleet-' + side)
        : `<img alt="" draggable="false" src="${portrait(portraits[id], side)}">`)).join('')}</div>
    </div>
    <div class="tactics">
      <div class="shapes">${formations.map((id) => control(id)).join('')}</div>
      <div class="commands">${orders.map((id) => control(id)).join('')}</div>
    </div>`;
  radar.title = 'Pan the camera or target an order on the map';
  dock.prepend(radar);
  const buttons = new Map([...dock.querySelectorAll('button')].map((b) => [b.dataset.command, b]));
  dock.onclick = (e) => {
    const b = e.target.closest('button');
    if (b) act(b.dataset.command, e.shiftKey, b.getAttribute('aria-pressed') === 'true');
  };
  function strength(button, value, full) {
    if (button.dataset.value === String(value)) return;
    button.dataset.value = value;
    button.disabled = !value;
    set(button.querySelector('b'), formatCount(value));
    button.querySelector('i').style.transform = 'scaleX(' + value / full + ')';
  }
  function refresh(chosen, formation, mode, changed) {
    for (const { button, army: a } of standings) strength(button, a.count, ARMY_SIZE);
    set($('strength'), clock(s.time) + '  ·  ' + formatCount(s.units.length) + ' units');
    // Unit membership changes only on casualties or an explicit selection.
    if (changed) {
      byWing.army.alive = units.length;
      if (chosen === units) {
        for (const card of roster) card.picked = card.alive;
      } else {
        for (const card of roster) card.picked = 0;
        for (const u of chosen) byWing[u.wing].picked++;
      }
      byWing.army.picked = chosen.length;
      for (const { id, count, alive, picked } of roster) {
        const button = buttons.get(id);
        strength(button, alive, count);
        press(button, !!picked && picked === alive && (id === 'army' || chosen.length < units.length));
        button.classList.toggle('partial', !!picked && picked < alive);
      }
      set($('picked'), chosen.length === 1 ? design(chosen[0].kind, side).name : formatCount(chosen.length) + ' selected');
    }
    for (const id of [...orders, ...formations]) {
      const button = buttons.get(id);
      const disabled = !chosen.length || !!s.result;
      if (disabled !== button.disabled) button.disabled = disabled;
      press(button, id === mode || id === formation);
    }
    const type = chosen[0]?.order.type;
    const mixed = chosen.some((u) => u.order.type !== type);
    set($('stance'), !chosen.length ? 'Choose a wing' : mixed ? 'Split orders' : states[type] ?? 'Ready');
  }
  return { refresh, byWing };
}

// The live frame is already dense in army order, even after casualties.
// Read each position once and apply partial selections last so overlapping
// ranks cannot hide a selected unit under another side's marker.
export function paintRanks(pixels, live, armies, colors, selected, highlight) {
  const { coords, order } = live;
  const n = SIZE / 2;
  let i = 0;
  for (const army of armies) {
    const end = i + army.count * 2, tint = colors[army.side];
    for (; i < end; i += 2) pixels[(coords[i + 1] >> 1) * n + (coords[i] >> 1)] = tint;
  }
  if (selected) for (const u of selected) {
    const j = 2 * order[u.id];
    if (j) pixels[(coords[j - 1] >> 1) * n + (coords[j - 2] >> 1)] = highlight;
  }
}

function tacticalMap(field, s, feed) {
  const radar = $('radar'), ctx = radar.getContext('2d');
  // Two tiles per pixel still supersample the largest dock by 2×.
  const n = SIZE / 2;
  radar.width = radar.height = n;
  mapGround(radar, SIZE);
  ctx.scale(.5, .5);
  ctx.fillStyle = '#03142692';
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.strokeStyle = '#add8ef45';
  ctx.lineWidth = .5;
  ctx.beginPath();
  for (let i = SIZE / 8; i < SIZE; i += SIZE / 8) {
    ctx.moveTo(i, 0);
    ctx.lineTo(i, SIZE);
    ctx.moveTo(0, i);
    ctx.lineTo(SIZE, i);
  }
  ctx.stroke();
  const map = ctx.getImageData(0, 0, n, n);
  const pixels = new Uint32Array(map.data.buffer), terrain = pixels.slice();
  const tints = [...colors, '#f2fbff'].map((hex) => {
    const rgb = Number.parseInt(hex.slice(1), 16);
    return new Uint32Array(Uint8Array.of(rgb >> 16, rgb >> 8, rgb, 255).buffer)[0];
  });
  const own = tints[s.player], highlight = tints[colors.length];
  let tick, selection;
  return (chosen) => {
    // During tactical pause, panning moves the footprint only. A new
    // partial selection gets its own array even when the count is unchanged.
    if (s.tick !== tick || selection !== chosen) {
      tick = s.tick;
      selection = chosen;
      pixels.set(terrain);
      const all = chosen.length === s.armies[s.player].count;
      tints[s.player] = all ? highlight : own;
      paintRanks(pixels, feed.get(feed.latest).live, s.armies, tints, all ? null : chosen, highlight);
    }
    ctx.putImageData(map, 0, 0);
    const c = Math.cos(field.yaw), d = Math.sin(field.yaw);
    ctx.beginPath();
    for (const [x, z] of footprint(field, false))
      ctx.lineTo(field.center.x + c * x + d * z, field.center.z - d * x + c * z);
    ctx.closePath();
    ctx.fillStyle = '#9bd8ff19';
    ctx.fill();
    ctx.strokeStyle = '#061320bf';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#ffdfab';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  };
}

// Both the preview and release use the press point for the center of a drag.
// Aiming across an enemy must not turn a deployment into a pursuit.
export function marshalOrder({ mode, formation, from, to, ground, enemy }) {
  const facing = dist(from, to) > 8;
  if (!facing && mode !== 'move') {
    const u = enemy(to);
    if (u) return { type: 'attack', target: u.id };
  }
  const at = ground(facing ? from : to);
  const cmd = { ...at, type: mode || 'assault', formation };
  if (facing) {
    const ahead = ground(to);
    cmd.rotation = Math.atan2(ahead.x - at.x, ahead.z - at.z);
  }
  return cmd;
}

// Mixed formations march on the ground point. Flying groups aim on their
// own plane so an angled close-up doesn't put a carrier far past the cursor.
export function formationLift(units, selected) {
  let total = 0;
  for (const u of units) {
    if (!selected.has(u.id)) continue;
    const lift = grandAltitude(u.kind);
    if (!lift) return 0;
    total += lift;
  }
  return selected.size ? total / selected.size : 0;
}

export function marshalUI({ s, field, feed, display, project, go, target, paused, start, notify, order = legionOrder }) {
  const side = s.player, army = s.armies[side], own = colors[side];
  const touch = matchMedia('(pointer: coarse)').matches;
  const units = s.units.filter((u) => u.side === side);
  // Thin only the distant full-army dashes. A stable sample of ids keeps
  // the marks from reshuffling on casualties. Picking uses the full roster.
  const overviewMarks = units.filter((u) => (Math.imul(u.id, 0x9e3779b1) >>> 28) === 0);
  const { refresh, byWing } = commandDeck(s, units, go, action);
  const selected = new Set(), keys = new Set(), pointers = new Map();
  const minimap = tacticalMap(field, s, feed);
  const fallen = new Set(), banners = [];
  const ray = new THREE.Raycaster(), point = new THREE.Vector3(), projection = new THREE.Matrix4();
  let chosen = units, changed = true, lastTick = -1, lift = 0, plan, mode = '', formation = formations[0],
    clean = false, drag, pinch, mouse, tap, beacon, message, until = 0;
  const ppm = () => innerHeight / (field.distance * .69);
  const ready = () => !s.tick && paused();
  const inactive = () => $('modal').open || !!s.result;
  function toast(str) {
    message = str;
    until = performance.now() + 1950;
  }
  function aim(value = '') {
    mode = value;
    plan = null;
    lastTick = -1;
    display.style.cursor = mode ? 'crosshair' : '';
    until = 0;
  }
  function syncSelection(group) {
    chosen = selected.size === units.length ? units : group ?? units.filter((u) => selected.has(u.id));
    lift = formationLift(chosen, selected);
    changed = true;
    plan = null;
  }
  function select(group, add = false) {
    aim();
    if (selected.size === units.length && (group === units || add)) return;
    if (!add) selected.clear();
    for (const u of group) selected.add(u.id);
    syncSelection(add ? undefined : group);
  }
  function frame(group, lift, minimum) {
    if (group.length === 1) return go(group[0].x, group[0].z, minimum, lift + .23);
    const c = Math.cos(field.yaw), sn = Math.sin(field.yaw);
    let left = Infinity, right = -Infinity, front = Infinity, rear = -Infinity;
    // Measure across and along the camera. The fleet needs more room than
    // an equally sized group of infantry, especially in portrait.
    for (const u of group) {
      const x = c * u.x - sn * u.z, z = sn * u.x + c * u.z;
      left = Math.min(left, x);
      right = Math.max(right, x);
      front = Math.min(front, z);
      rear = Math.max(rear, z);
    }
    const dock = $('dock').offsetHeight;
    const focal = .5 * innerHeight * field.camera.projectionMatrix.elements[5];
    const depth = rear - front;
    // At deployment pitch the nearest rank can be cos(1.12) × depth
    // closer to the lens than the far edge of the formation.
    const distance = Math.max(minimum, (right - left + 4) * focal / innerWidth + depth * .45,
      (depth + 4) * focal * .9 / Math.max(1, innerHeight - dock - 100));
    const space = .5 - (dock + 64) / innerHeight;
    const x = (left + right) * .5;
    const z = Math.max(front, rear + 1.5 - space * distance * .66);
    go(c * x + sn * z, c * z - sn * x, distance, lift + .23);
  }
  function center() {
    if (!selected.size) return toast('Choose a wing or press F for the army');
    frame(chosen, lift, 12);
  }
  function submit(cmd) {
    if (!selected.size) return toast('Choose a wing or press F for the army');
    const error = order(s, selected, cmd);
    if (error) return toast(error);
    aim();
    const target = cmd.type === 'attack' ? s.units.find((u) => u.id === cmd.target) :
      cmd.type === 'rally' ? army.home : cmd;
    if (target?.x != null) {
      const altitude = cmd.type === 'attack' ? grandAltitude(target.kind) : lift;
      beacon = { id: target.id, x: target.x, z: target.z, lift: altitude, at: performance.now() };
    }
    if (cmd.type === 'formation') formation = cmd.formation;
    else if (ready()) start();
    const caption = cmd.type === 'attack' ? 'Attack ' + names[target.side] :
      cmd.type === 'formation' ? labels[formation] + ' formation' :
      cmd.type === 'assault' ? 'Advance and fight' : labels[cmd.type];
    toast(caption + '  ·  ' + formatCount(selected.size) + (selected.size === 1 ? ' unit' : ' units'));
  }
  function action(id, add, pressed) {
    if (divisions.includes(id)) {
      const group = id === 'army' ? units : units.filter((u) => u.wing === id);
      if (!group.length) return toast(labels[id] + ' has fallen');
      // A second tap gives touch players the same camera shortcut as C.
      const focus = pressed && !add && selected.size === group.length;
      select(group, add);
      if (focus) center();
    } else if (!inactive()) {
      if (id === 'assault' || id === 'move') {
        if (!selected.size) return toast('Select troops first');
        aim(id === mode ? '' : id);
      } else if (formations.includes(id)) submit({ type: 'formation', formation: id });
      else submit({ type: id, formation });
    }
  }
  function pan(t, x, z, d = t.d) {
    const c = Math.cos(field.yaw), sn = Math.sin(field.yaw);
    go(t.x + c * x + sn * z, t.z - sn * x + c * z, d);
  }
  function cursorRay(x, y) {
    ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, field.camera);
    return ray.ray;
  }
  function ground(p, lift) {
    const { origin, direction } = cursorRay(p.x, p.z);
    // A very low ground camera may look underneath the fleet.
    if (origin.y < lift + .4) lift = 0;
    let h = .2 + lift;
    for (let i = 0; i < 6; i++) {
      ray.ray.at((h - origin.y) / direction.y, point);
      h = height(point.x, point.z) + lift;
    }
    return { x: clamp(point.x), z: clamp(point.z) };
  }
  // Bound the pick cone from below the terrain to above the highest flight
  // lane. Leave two tiles for interpolated motion before exact projection.
  function pickBounds(p, radius) {
    let left = Infinity, right = -Infinity, front = Infinity, rear = -Infinity;
    for (const x of [p.x - radius, p.x + radius]) for (const y of [p.z - radius, p.z + radius]) {
      const r = cursorRay(x, y);
      if (r.direction.y >= 0 || r.origin.y < 10) return;
      for (const h of [-2, 10]) {
        r.at((h - r.origin.y) / r.direction.y, point);
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
        front = Math.min(front, point.z);
        rear = Math.max(rear, point.z);
      }
    }
    return { left: left - 2, right: right + 2, front: front - 2, rear: rear + 2 };
  }
  function hit(p, hostile = false) {
    let best, closest = Infinity;
    const scale = .54 * ppm();
    const banner = !clean && banners.find((b) => Math.abs(p.x - b.x) < bannerHalfWidth && Math.abs(p.z - b.y) < 13);
    const bounds = !banner && pickBounds(p, Math.max(touch ? 16 : 9, 4 * scale));
    for (const u of s.units) {
      if (hostile && u.side === side) continue;
      if (bounds && (u.x < bounds.left || u.x > bounds.right || u.z < bounds.front || u.z > bounds.rear)) continue;
      if (banner) {
        if (u.side !== banner.a.side) continue;
        const d = (u.x - banner.a.x) ** 2 + (u.z - banner.a.z) ** 2;
        if (d < closest) {
          best = u;
          closest = d;
        }
        continue;
      }
      const v = field.screen.get(u.id);
      if (!v) continue;
      const d = (v.sx - p.x) ** 2 + (v.sy - p.z) ** 2;
      if (d < closest && d < Math.max(touch ? 16 : 9, v.span * scale) ** 2) {
        best = u;
        closest = d;
      }
    }
    return best;
  }
  const enemy = (p) => hit(p, true);
  function destination(p) {
    return marshalOrder({ mode, formation, from: drag?.from ?? p, to: p, ground: (q) => ground(q, lift), enemy });
  }
  function release(p) {
    const { button, from, shift } = drag;
    if (button === 1 || inactive()) return;
    if (mode || button === 2) return submit(destination(p));
    if (dist(from, p) > 6) {
      const enclosed = units.filter((u) => {
        const v = field.screen.get(u.id);
        return v && (v.sx - from.x) * (v.sx - p.x) <= 0 && (v.sy - from.z) * (v.sy - p.z) <= 0;
      });
      return select(enclosed, shift);
    }
    const u = hit(p);
    if (!u) return select([], shift);
    if (u.side !== side) return submit({ type: 'attack', target: u.id });
    const now = performance.now();
    if (u.id === tap?.id && now - tap.at < 380)
      select(units.filter((v) => v.kind === u.kind), shift);
    else if (shift && selected.delete(u.id)) syncSelection();
    else select([u], shift);
    tap = { id: u.id, at: now };
  }
  const radar = $('radar');
  display.oncontextmenu = radar.oncontextmenu = (e) => e.preventDefault();
  display.onpointerdown = (e) => {
    if (field.filming) return;
    e.preventDefault();
    display.setPointerCapture(e.pointerId);
    mouse = cursor(e);
    pointers.set(e.pointerId, mouse);
    if (pointers.size > 1) {
      const [a, b] = pointers.values();
      pinch = { a, b, shot: target() };
      drag = null;
    } else drag = { from: mouse, button: e.button, shift: e.shiftKey, shot: target() };
  };
  display.onpointermove = (e) => {
    mouse = cursor(e);
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, mouse);
    if (pinch) {
      const [a, b] = pointers.values();
      if (!b) return;
      const t = pinch.shot;
      const scale = .69 * t.d / (2 * innerHeight);
      pan(t, (pinch.a.x + pinch.b.x - a.x - b.x) * scale,
        (pinch.a.z + pinch.b.z - a.z - b.z) * scale / Math.sin(field.pitch),
        t.d * dist(pinch.a, pinch.b) / Math.max(1, dist(a, b)));
    } else if (drag?.button === 1) {
      pan(drag.shot, (drag.from.x - mouse.x) / ppm(),
        (drag.from.z - mouse.z) / (ppm() * Math.sin(field.pitch)));
    }
  };
  display.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) pinch = null;
    if (drag) release(cursor(e));
    drag = null;
  };
  display.onpointercancel = () => {
    pointers.clear();
    pinch = drag = null;
  };
  display.onpointerleave = () => { if (!drag) mouse = null; };
  function navigate(e) {
    const b = radar.getBoundingClientRect();
    const p = { x: clamp((e.clientX - b.left) * SIZE / b.width), z: clamp((e.clientY - b.top) * SIZE / b.height) };
    if ((mode || e.button === 2) && !inactive()) {
      // Touch implicitly captures the pointer. Releasing it keeps the rest
      // of this gesture from panning the map after the order clears mode.
      if (radar.hasPointerCapture(e.pointerId)) radar.releasePointerCapture(e.pointerId);
      submit({ ...p, type: mode || 'assault', formation });
    } else {
      radar.setPointerCapture(e.pointerId);
      go(p.x, p.z, Math.min(36, target().d), .23);
    }
  }
  radar.onpointerdown = navigate;
  radar.onpointermove = (e) => {
    if (radar.hasPointerCapture(e.pointerId)) navigate(e);
  };

  function hide(value) {
    aim();
    keys.clear();
    display.onpointercancel();
    clean = value;
    $('tools').hidden = $('command').hidden = value;
  }
  const shortcuts = new Map(Object.entries(hotkeys).map(([id, key]) => [
    (Number(key) ? 'Digit' : 'Key') + key, id,
  ]));
  addEventListener('keydown', (e) => {
    if (e.defaultPrevented || $('modal').open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (field.filming && e.code !== 'KeyG' && e.code !== 'Space') return;
    if (/^(Key[WASDZX]|Arrow(Up|Left|Down|Right))$/.test(e.code)) {
      keys.add(e.code);
      return;
    }
    const cmd = shortcuts.get(e.code);
    const button = { Space: 'pause', Tab: 'wide' }[e.code];
    if (!cmd && !button && !['Escape', 'KeyV', 'KeyC'].includes(e.code)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (cmd) action(cmd, e.shiftKey);
    else if (button) $(button).click();
    else if (e.code === 'KeyV') hide(!clean);
    else if (e.code === 'KeyC') center();
    else if (clean) hide(false);
    else if (mode || drag) {
      aim();
      display.onpointercancel();
    } else $('menu').click();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => {
    keys.clear();
    display.onpointercancel();
  });
  function update(dt) {
    if (!$('modal').open && keys.size) {
      const x = Number(keys.has('KeyD') || keys.has('ArrowRight')) - Number(keys.has('KeyA') || keys.has('ArrowLeft'));
      const z = Number(keys.has('KeyS') || keys.has('ArrowDown')) - Number(keys.has('KeyW') || keys.has('ArrowUp'));
      const orbit = Number(keys.has('KeyX')) - Number(keys.has('KeyZ'));
      const t = target();
      if (x || z || orbit) pan(t, x * dt * t.d * .74, z * dt * t.d * .74);
      field.yaw += orbit * dt * 1.65;
    }
    if (units.length !== army.count) {
      // No reinforcements. Compact the player's ranks in place even when
      // fast-forward stepped over several volleys between display frames.
      const { order } = feed.get(feed.latest).live;
      let n = 0;
      for (const u of units) {
        if (order[u.id]) units[n++] = u;
        else {
          byWing[u.wing].alive--;
          selected.delete(u.id);
        }
      }
      units.length = n;
      syncSelection(chosen === units ? units : chosen.filter((u) => order[u.id]));
      if (!selected.size && mode) aim();
    }
    for (const a of s.armies) {
      if (!a.defeated || fallen.has(a.side)) continue;
      fallen.add(a.side);
      notify(a.side === side ? 'loss' : 'capture');
      toast(names[a.side] + ' defeated');
    }
    if (s.result && clean) hide(false);
  }
  function instructions(now) {
    if (s.result) return 'Battle over  ·  Open Menu for results';
    if (now < until) return message;
    if (!selected.size) return touch ? 'Tap Army or choose a wing' : 'Choose a wing or press F for the army';
    if (mode) {
      const tip = mode === 'move' ? 'Choose a destination' : 'Target an enemy or advance on ground';
      return tip + '  ·  Drag to set facing';
    }
    if (ready()) return touch ? 'Charge now, or tap Attack and choose a target' :
      'Charge now  ·  Right-click to advance  ·  Right-drag to set facing';
    if (paused()) return 'Tactical pause  ·  Give orders, then resume';
    return '';
  }

  function projectedSlots(cmd) {
    // Reuse the projected path between simulation steps, especially during
    // tactical pause. Changing orders or selection also clears the plan.
    const key = [s.tick, cmd?.x, cmd?.z, cmd?.rotation, field.distance, field.pitch, field.yaw,
      field.center.x, field.center.y, field.center.z, innerWidth, innerHeight];
    if (plan && key.every((v, i) => v === plan.key[i])) return plan.path;
    const path = new Path2D();
    const radius = Math.min(3, Math.max(.48, ppm() * .12));
    // Match the renderer's terrain samples and camera transform. Reuse
    // one vector for the entire formation, including off-screen slots.
    const ground = field.scene.userData.surfaceHeight;
    projection.multiplyMatrices(field.camera.projectionMatrix, field.camera.matrixWorldInverse);
    const w = innerWidth / 2, h = innerHeight / 2;
    // A paused march already has exact slots, even when a different wing
    // is selected for the next maneuver.
    for (const u of cmd ? legionPreview(s, chosen, cmd) : units) {
      const slot = cmd ? u : u.order;
      if (slot.x == null) continue;
      point.set(slot.x, ground(slot.x, slot.z) + grandAltitude(u.kind), slot.z).applyMatrix4(projection);
      const x = (1 + point.x) * w, y = (1 - point.y) * h;
      if (Math.abs(point.z) > 1 || x < -radius || y < -radius || x > 2 * w + radius || y > 2 * h + radius) continue;
      path.rect(x - radius, y - radius, 2 * radius, 2 * radius);
    }
    plan = { key, path };
    return path;
  }
  function preview(ctx, cmd) {
    if (cmd?.type === 'attack') {
      const v = field.screen.get(cmd.target);
      if (!v) return;
      ctx.strokeStyle = '#ffb588';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(v.sx, v.sy, Math.max(11, v.span * ppm() * .6), 0, tau);
      ctx.stroke();
      return;
    }
    const path = projectedSlots(cmd);
    const scale = ppm(), detail = scale > 9;
    ctx.fillStyle = detail ? '#fdde9a' : scale < 1.6 ? '#ffdb8f80' : '#ffdb8fd9';
    ctx.fill(path);
    // At overview scale the outlines of adjacent slots would merge and
    // obscure the troops underneath a full-army preview.
    ctx.strokeStyle = '#151310cc';
    if (detail) {
      ctx.lineWidth = 1;
      ctx.stroke(path);
    }
    if (cmd?.rotation == null) return;
    const [x, y] = project(cmd, height(cmd.x, cmd.z) + lift);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.atan2(mouse.z - y, mouse.x - x));
    const length = Math.max(26, Math.hypot(mouse.z - y, mouse.x - x));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.moveTo(length - 10, -6);
    ctx.lineTo(length, 0);
    ctx.lineTo(length - 10, 6);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffe4ab';
    ctx.stroke();
    ctx.restore();
  }
  function marks(ctx) {
    const scale = ppm(), detail = selected.size < 45 || field.distance < 15;
    // Keep a gap between selected ranks even below one pixel per tile.
    const marker = Math.min(.72, scale * .25);
    ctx.lineWidth = detail ? 1.5 : Math.min(1.5, Math.max(marker, scale * .14));
    ctx.strokeStyle = own;
    ctx.beginPath();
    const distant = chosen === units && scale < 6.5 && chosen.length > overviewMarks.length;
    for (const u of distant ? overviewMarks : chosen) {
      if (u.hp <= 0) continue;
      const v = field.screen.get(u.id);
      if (!v) continue;
      const r = Math.max(4, scale * v.span * .57);
      const y = v.sy + v.high * scale * .35;
      // A full ring on every soldier obscures the formation at command zoom.
      if (detail) {
        ctx.moveTo(v.sx + r, y);
        ctx.ellipse(v.sx, y, r, r * Math.sin(field.pitch), 0, 0, tau);
        const bar = v.sy - v.high * scale * .46 - 6;
        ctx.fillStyle = '#07121fce';
        ctx.fillRect(v.sx - r - 1, bar - 1, r * 2 + 2, 4);
        ctx.fillStyle = own;
        ctx.fillRect(v.sx - r, bar, r * 2 * (u.hp / u.max), 2);
      } else {
        const w = Math.max(marker, scale * v.span * .2);
        ctx.moveTo(v.sx - w, y + r * .35);
        ctx.lineTo(v.sx + w, y + r * .35);
      }
    }
    ctx.stroke();
    banners.length = 0;
    if (field.distance < 21) return;
    for (const a of s.armies) {
      if (a.side === side || a.defeated) continue;
      const [px, py] = project(a);
      if (px < 0 || px > innerWidth || py < 0 || py > innerHeight) continue;
      const edge = bannerHalfWidth + 3;
      const x = Math.max(edge, Math.min(innerWidth - edge, px));
      let y = py - 24;
      if (banners.some((b) => Math.abs(b.x - x) < 2 * edge && Math.abs(b.y - y) < 31)) y -= 32;
      if (y < bannerTop) continue;
      banners.push({ x, y, a });
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = '#040f1de6';
      ctx.beginPath();
      ctx.roundRect(-bannerHalfWidth, -12, 2 * bannerHalfWidth, 23, 3);
      ctx.fill();
      ctx.fillStyle = colors[a.side];
      ctx.beginPath();
      ctx.moveTo(-5, 11);
      ctx.lineTo(0, 17);
      ctx.lineTo(5, 11);
      ctx.fill();
      ctx.font = 'bold 12px "Avenir Next", Arial';
      ctx.textAlign = 'center';
      ctx.fillText(names[a.side] + '  ' + formatCount(a.count), 0, 4);
      ctx.restore();
    }
  }
  let nextMap = 0;
  function draw(ctx) {
    const now = performance.now();
    if (changed || lastTick !== s.tick) {
      refresh(chosen, formation, mode, changed);
      lastTick = s.tick;
      changed = false;
    }
    set($('notice'), instructions(now));
    if (now >= nextMap) {
      minimap(chosen);
      nextMap = now + 65;
    }
    ctx.save();
    marks(ctx);
    if (beacon && now < beacon.at + 1400) {
      const t = (now - beacon.at) / 1400;
      const v = field.screen.get(beacon.id);
      const [x, y] = v ? [v.sx, v.sy] : project(beacon, height(beacon.x, beacon.z) + beacon.lift);
      ctx.save();
      ctx.globalAlpha = 1 - t * t;
      ctx.strokeStyle = '#ffe4a6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, tau);
      ctx.moveTo(x + 10 + 24 * t, y);
      ctx.arc(x, y, 10 + 24 * t, 0, tau);
      ctx.stroke();
      ctx.restore();
    }
    if (mouse && drag?.button === 0 && !mode && dist(drag.from, mouse) > 6) {
      const { x, z } = drag.from;
      ctx.fillStyle = own + '26';
      ctx.strokeStyle = own;
      ctx.fillRect(x, z, mouse.x - x, mouse.z - z);
      ctx.strokeRect(x, z, mouse.x - x, mouse.z - z);
    } else if (mouse && (mode || drag?.button === 2) && !pinch && selected.size && !inactive())
      preview(ctx, destination(mouse));
    else if (paused() && !s.result) preview(ctx);
    ctx.restore();
  }
  function status() {
    return {
      player: side, selected: [...selected], mode, formation,
      units: s.units.map(({ id, side, kind, wing, hp, x, z, order }) => {
        const v = field.screen.get(id);
        return { id, side, kind, wing, hp, x, z, order, screen: v ? { x: v.sx, z: v.sy } : null };
      }),
    };
  }

  select(units);
  const home = army.home;
  field.yaw = Math.atan2(home.x - SIZE / 2, home.z - SIZE / 2);
  // Frame the entire deployment above the dock. A phone rotation should
  // refit the opening shot until the player takes control of the camera.
  let opening, bannerTop;
  function frameRanks() {
    bannerTop = $('standings').getBoundingClientRect().bottom + 16;
    if (opening && (!ready() || clean || target() !== opening)) return;
    frame(units, 0, 50);
    opening = target();
  }
  frameRanks();
  addEventListener('resize', frameRanks);
  return {
    get clean() { return clean; },
    detach() {},
    get preview() { return null; },
    charge: () => action('charge'),
    update, draw, status, hide,
  };
}
