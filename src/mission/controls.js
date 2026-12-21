import { height } from '../field/terrain.js';
import { STATS, SIZE, HOME, dist, find, note } from './state.js';
import { design, factionOf } from '../armada/catalog.js';
import { order } from './game.js';
import { workerOnMission } from './economy.js';
import { buildSite, placement } from './placement.js';
import { isControllable } from './objectives.js';

const clamp = (v, min = 0, max = SIZE) => Math.min(max, Math.max(min, v));
export const mobile = (u) => isControllable(u) && !!STATS[u.kind].speed;
export const soldier = (u) => mobile(u) && !!STATS[u.kind].damage;
export const transport = (u) => isControllable(u) && u.kind === 12;

// The field tags and Locate action share one target per convoy and one
// destination. Only the full map shows extraction before the last leg.
export function fieldTargets(markers) {
  const active = markers.filter((m) => !m.done);
  const hulls = active.filter((m) => m.convoy);
  if (!hulls.length) return active;
  const lead = hulls[Math.floor(hulls.length / 2)];
  const gate = active.some((m) => m.checkpoint);
  return active.filter((m) => (!m.convoy || m === lead) && !(gate && m.extraction));
}

const hasWorker = (s, ui) => ui.ids.some((id) => find(s, id)?.kind === 0);

// Fetch one spare engineer without pulling a courier away from a loaded
// delivery or an unfinished pickup. Manual unit selection stays unrestricted.
export function spareWorker(s, ui) {
  const free = ui.ids
    .map((id) => find(s, id))
    .filter(
      (u) =>
        isControllable(u) &&
        u.kind === 0 &&
        (!u.order || u.order.type === 'gather') &&
        !workerOnMission(u, ui.targets),
    );
  return free.find((u) => !u.order) ?? free.find((u) => !u.cargo) ?? free[0];
}

// Touch players cannot box-select. Keep both halves stable when alternating
// orders, with reinforcements filling the smaller squad first.
export function splitArmy(s, prior = [[], []]) {
  const troops = s.units.filter(soldier);
  const available = new Set(troops.map((u) => u.id));
  const squads = prior.map((ids) => ids.filter((id) => available.delete(id)));
  for (const u of troops) {
    if (!available.has(u.id)) continue;
    squads[squads[0].length <= squads[1].length ? 0 : 1].push(u.id);
  }
  if (troops.length > 1 && squads.some((ids) => !ids.length)) return splitArmy(s);
  return squads;
}

// Keep ground placement exact. A fully blocked ring previews the original
// point so that the commander sees why the order failed.
function previewSite(s, site, kind) {
  return (site.build && buildSite(s, site, kind)) || { x: site.x, z: site.z };
}

// Marked pick-ups can share a tiny part of the map with a mine or a build
// site. Resolve by distance among the targets appropriate for this command.
export function mapTarget(s, ui, point, radius, issuing = true) {
  let best = point,
    nearest = Infinity;
  function consider(target, reach) {
    const d = dist(point, target);
    if (d < reach && d < nearest) {
      nearest = d;
      best = target;
    }
  }
  if (ui.mode !== 'gather') {
    for (const m of ui.markers) if (!m.done && !m.convoy) consider(m, radius);
  }
  if (!issuing) return best;
  const workers = !ui.mode && hasWorker(s, ui);
  if (ui.mode === 'gather' || workers) {
    for (const n of s.nodes)
      if (n.remaining) consider(n, ui.mode ? Math.max(radius, 2.5) : Math.max(radius / 2, 2));
  }
  if (!ui.mode || ui.mode === 'assault') {
    for (const u of s.units) {
      if (u.side || (workers && u.building)) consider(u, 1.5);
    }
  }
  return best;
}

export function destinationOrder(s, ui, point, id) {
  const { x, z } = point;
  const { mode } = ui;
  const target = find(s, id);
  if (mode?.startsWith('build')) {
    const kind = Number(mode.slice(5));
    return { type: 'build', kind, ...previewSite(s, point, kind) };
  }
  if (mode === 'move') return { type: 'move', x, z };
  if (mode === 'gather' || (!mode && id < 0 && hasWorker(s, ui))) return { type: 'gather', target: id, x, z };
  if (target?.side) {
    if (target.boardable && target.shielded)
      return {
        type: ui.ids.some((key) => soldier(find(s, key))) ? 'assault' : 'move',
        x: target.x,
        z: target.z,
      };
    return { type: 'attack', target: id, x, z };
  }
  if (target?.building && !mode && hasWorker(s, ui)) return { type: 'build', target: id, x, z };
  return { type: mode === 'assault' ? 'assault' : 'move', x, z };
}

// Keep the overview steep enough for orders. As the commander moves in,
// lower the boom with the zoom so side armor and terrain relief become
// legible. Apply the new angle before reprojecting the mouse anchor.
export function commandZoom(field, distance) {
  field.distance = clamp(distance, 7, 60);
  const t = clamp((19 - field.distance) / 12, 0, 1);
  field.pitch = 0.93 - 0.415 * t * t * (3 - 2 * t);
}

export function controls(field, s, ui, actions) {
  const name = (kind) => design(kind, factionOf(s)).name;
  const world = field.renderer.domElement,
    map = document.getElementById('map');
  const keys = new Set();
  const groups = (s.groups ??= {});
  const ray = new THREE.Raycaster();
  const point = new THREE.Vector3();
  let drag,
    cursor,
    lastTap = 0,
    lastId,
    lastKey;
  function cancel() {
    ui.mode = null;
    ui.preview = null;
    ui.box = null;
    drag = null;
    world.classList.remove('aim');
  }
  function screenPoint(x, y) {
    ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, field.camera);
    const { origin, direction } = ray.ray;
    let h = 0.2;
    for (let i = 0; i < 6; i++) {
      ray.ray.at((h - origin.y) / direction.y, point);
      h = height(point.x, point.z);
    }
    return { x: clamp(point.x), z: clamp(point.z) };
  }
  function hit(x, y) {
    let id = null,
      best = Infinity;
    const ppm = innerHeight / (field.distance * 0.69);
    function consider(key, sx, sy, r) {
      const d = Math.hypot(x - sx, y - sy);
      if (d < r && d < best) {
        id = key;
        best = d;
      }
    }
    if (ui.mode !== 'gather')
      for (const [id, u] of field.screen) consider(id, u.sx, u.sy, Math.max(15, ppm * u.span * 0.63));
    for (const n of s.nodes) {
      if (!n.remaining) continue;
      point.set(n.x, height(n.x, n.z) + 0.6, n.z).project(field.camera);
      if (point.z < 1)
        consider(
          n.id,
          ((point.x + 1) * innerWidth) / 2,
          ((1 - point.y) * innerHeight) / 2,
          Math.max(15, ppm * 1.15),
        );
    }
    return id;
  }
  function preview() {
    if (!cursor || !ui.mode?.startsWith('build')) return;
    const kind = Number(ui.mode.slice(5));
    const { x, z } = previewSite(s, guideAt(...cursor) ?? screenPoint(...cursor), kind);
    ui.preview = { x, z, kind, valid: !placement(s, kind, x, z) };
  }
  function select(ids, add = false) {
    cancel();
    ui.squad = null;
    const next = new Set(add ? ui.ids : []);
    for (const id of ids) {
      if (!isControllable(find(s, id))) continue;
      if (add && next.has(id)) next.delete(id);
      else next.add(id);
    }
    ui.ids = [...next];
    ui.focus = ui.ids[0] ?? null;
  }
  function camera(x, z) {
    ui.center = [clamp(x), clamp(z)];
  }
  // A camera jump must leave the current squad and any pending order intact.
  function objective() {
    if (s.mission === 1) return group('home');
    const next = ui.targets.filter((m) => !m.shielded);
    const index = next.findIndex((m) => (m.id ?? m.label) === ui.lastObjective);
    locate(next[index + 1] ?? next[0] ?? ui.markers[0]);
  }
  function locate(marker) {
    if (!marker) return;
    ui.lastObjective = marker.id ?? marker.label;
    camera(marker.x, marker.z);
  }
  function guideAt(x, y) {
    return ui.guides?.find((g) => x >= g.left && x <= g.right && y >= g.top && y <= g.bottom)?.marker;
  }
  function aim(mode) {
    if (ui.mode === mode) return cancel();
    cancel();
    ui.mode = mode;
    world.classList.add('aim');
    preview();
  }
  function issue(cmd) {
    const count = s.units.length;
    const err = order(s, ui.ids, cmd);
    if (err) {
      ui.invalidSite = cmd.type === 'build' ? placement(s, cmd.kind, cmd.x, cmd.z) : null;
      note(s, err);
      return;
    }
    if (cmd.type === 'build')
      note(
        s,
        cmd.target
          ? 'Construction resumed.'
          : name(0) + ' en route to build ' + (cmd.kind === 6 ? 'an outpost.' : 'a Spire.'),
      );
    if (cmd.x != null) ui.ping = { x: cmd.x, z: cmd.z, type: cmd.type, age: 0 };
    if (cmd.type === 'train') note(s, name(cmd.kind) + ' queued.');
    if (cmd.type === 'reassign') note(s, name(0) + ' assigned to ' + cmd.resource + '.');
    if (cmd.type === 'load') select(ui.ids.filter((id) => transport(find(s, id))));
    // Foundations, boarding and launches change the field before the next
    // simulation step. During tactical pause that step can be minutes away.
    if (s.units.length !== count) actions.refreshUnits();
    if (cmd.type === 'research') note(s, 'Tier ' + (s.tier + 1) + ' research queued.');
    if (cmd.type === 'cancel') note(s, 'Last order refunded.');
    cancel();
  }
  function destination(pos, id, shift) {
    const cmd = destinationOrder(s, ui, pos, id);
    if (shift && (cmd.type === 'move' || cmd.type === 'assault')) cmd.append = true;
    issue(cmd);
  }
  function tap(e, right, marker) {
    const x = e.clientX,
      y = e.clientY;
    if (right && ui.mode) return cancel();
    if (marker) {
      if (!right && !ui.mode) {
        if (marker.ally && isControllable(find(s, marker.id))) select([marker.id]);
        return locate(marker);
      }
      return destination(marker, marker.id, e.shiftKey);
    }
    const id = hit(x, y);
    const unit = find(s, id);
    const resumeSite = unit?.building && hasWorker(s, ui);
    if (
      ui.mode ||
      right ||
      (ui.ids.length && (id < 0 || unit?.side || resumeSite) && e.pointerType === 'touch')
    )
      return destination(screenPoint(x, y), id, e.shiftKey);
    if (unit?.side || unit?.convoy || id < 0) {
      select([]);
      ui.focus = id;
      return;
    }
    if (unit && performance.now() - lastTap < 330 && lastId === id) {
      select([...field.screen.keys()].filter((key) => find(s, key)?.kind === unit.kind));
    } else select(id ? [id] : [], e.shiftKey);
    lastId = id;
    lastTap = performance.now();
  }
  world.oncontextmenu = map.oncontextmenu = (e) => e.preventDefault();
  const touches = new Map();
  const span = () => {
    const [a, b] = [...touches.values()];
    return Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]));
  };
  world.onpointerdown = (e) => {
    if (actions.active() && e.pointerType === 'touch') {
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      world.setPointerCapture(e.pointerId);
      if (touches.size > 1) {
        drag = null;
        return;
      }
    }
    if (!actions.active() || !e.isPrimary) return;
    e.preventDefault();
    world.setPointerCapture(e.pointerId);
    drag = {
      x: e.clientX,
      y: e.clientY,
      // A radio panel can move a tag while the player's finger is down.
      marker: guideAt(e.clientX, e.clientY),
      button: e.button,
      center: ui.center,
      pan: e.button === 1 || e.button === 2 || e.altKey || (e.pointerType === 'touch' && !ui.mode),
    };
  };
  world.onpointermove = (e) => {
    if (touches.has(e.pointerId)) {
      const old = touches.size === 2 ? span() : 0;
      touches.set(e.pointerId, [e.clientX, e.clientY]);
      if (old) {
        commandZoom(field, (field.distance * old) / span());
        return;
      }
    }
    if (!actions.active() || !e.isPrimary) return;
    cursor = [e.clientX, e.clientY];
    ui.hover = hit(...cursor);
    if (!drag) return;
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) < 5 && !drag.moved) return;
    drag.moved = true;
    if (drag.pan) {
      const scale = (field.distance * 0.69) / innerHeight;
      camera(drag.center[0] - dx * scale, drag.center[1] - (dy * scale) / Math.sin(field.pitch));
    } else if (!ui.mode) ui.box = { x: drag.x, y: drag.y, x2: e.clientX, y2: e.clientY };
  };
  world.onpointerup = (e) => {
    touches.delete(e.pointerId);
    if (!drag || !e.isPrimary) return;
    const { button, moved, marker } = drag;
    drag = null;
    if (!actions.active()) return;
    if (ui.box) {
      const { x, y, x2, y2 } = ui.box;
      const units = [];
      for (const [id, { sx, sy }] of field.screen) {
        const u = find(s, id);
        if (u && mobile(u) && (sx - x) * (sx - x2) <= 0 && (sy - y) * (sy - y2) <= 0) units.push(u);
      }
      select(
        (units.some((u) => u.kind !== 0) ? units.filter((u) => u.kind !== 0) : units).map((u) => u.id),
        e.shiftKey,
      );
    } else if ((!moved || (ui.mode && e.pointerType === 'touch')) && button !== 1)
      tap(e, button === 2, moved ? guideAt(e.clientX, e.clientY) : marker);
  };
  world.onpointercancel = (e) => {
    touches.delete(e.pointerId);
    cancel();
  };
  world.onpointerleave = () => {
    cursor = null;
    ui.hover = null;
    ui.preview = null;
    world.style.cursor = '';
  };
  world.onwheel = (e) => {
    e.preventDefault();
    if (!actions.active()) return;
    field.pose(...ui.center);
    const before = screenPoint(e.clientX, e.clientY);
    commandZoom(field, field.distance * Math.exp(clamp(e.deltaY, -160, 160) * 0.0018));
    field.pose(...ui.center);
    const after = screenPoint(e.clientX, e.clientY);
    camera(ui.center[0] + before.x - after.x, ui.center[1] + before.z - after.z);
  };
  function mapPoint(e) {
    const r = map.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - r.left) / r.width) * SIZE),
      z: clamp(((e.clientY - r.top) / r.height) * SIZE),
    };
  }
  map.onpointerdown = (e) => {
    if (!actions.active()) return;
    const p = mapPoint(e);
    // Match the drawn waypoint footprint even on the smallest tactical map.
    const radius = (7 * SIZE) / map.clientWidth;
    const issuing = e.button === 2 || !!ui.mode;
    const target = mapTarget(s, ui, p, radius, issuing);
    if (issuing) return destination(target, target.id, e.shiftKey);
    map.setPointerCapture(e.pointerId);
    if (target !== p) return locate(target);
    camera(p.x, p.z);
  };
  map.onpointermove = (e) => {
    if (map.hasPointerCapture(e.pointerId) && actions.active()) {
      const p = mapPoint(e);
      camera(p.x, p.z);
    }
  };
  function group(type) {
    if (type === 'squadA' || type === 'squadB') {
      const squads = splitArmy(s, groups.squads);
      groups.squads = squads;
      const ids = squads[type === 'squadA' ? 0 : 1];
      if (!ids.length) return note(s, 'Train at least two combat units to divide your army.');
      select(ids);
      ui.squad = type;
      note(s, 'Squad ' + type.at(-1) + ' selected · ' + ids.length);
      return;
    }
    if (type === 'single') {
      const worker = spareWorker(s, ui);
      if (!worker) return note(s, 'No spare engineers. Select one directly or train one at the base.');
      select([worker.id]);
      note(s, name(0) + ' selected.');
      return;
    }
    if (type === 'home') {
      ui.lastObjective = null;
      select(s.units.filter((u) => u.core && !u.side).map((u) => u.id));
      camera(HOME[0] + 1, HOME[1] + 0.5);
      return;
    }
    if (type === 'transports') {
      const ships = s.units.filter(transport);
      if (!ships.length) return note(s, 'Train a transport at the Citadel in Tier 2.');
      select(ships.map((ship) => ship.id));
      return;
    }
    const ids = s.units
      .filter((u) =>
        type === 'army'
          ? soldier(u)
          : isControllable(u) &&
            u.kind === 0 &&
            (type === 'workers' || (!u.order && !workerOnMission(u, ui.targets))),
      )
      .map((u) => u.id);
    if (!ids.length) {
      note(s, type === 'idle' ? 'No idle engineers.' : 'No units available.');
      return;
    }
    select(ids);
    if (type === 'idle') focus();
  }
  function focus() {
    const units = ui.ids.map((id) => find(s, id)).filter(Boolean);
    if (!units.length) return;
    const avg = (k) => units.reduce((a, u) => a + u[k], 0) / units.length;
    camera(avg('x'), avg('z'));
  }
  window.addEventListener('keydown', (e) => {
    if (!actions.active()) return;
    const code = e.code;
    if (/^Digit[1-9]$/.test(code)) {
      e.preventDefault();
      if (e.ctrlKey || e.metaKey) {
        groups[code] = ui.ids;
        note(
          s,
          'Group ' +
            code.slice(-1) +
            (ui.ids.length ? ' assigned · ' + ui.ids.length + ' units' : ' cleared'),
        );
      } else if (groups[code]) {
        select(groups[code]);
        if (lastKey === code) focus();
      }
      lastKey = code;
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyS', 'KeyW'].includes(code)) {
      e.preventDefault();
      keys.add(code);
      return;
    }
    const hotkeys = {
      Space: actions.pause,
      Escape: () => (ui.mode ? cancel() : actions.menu()),
      KeyH: () => group('home'),
      KeyO: objective,
      KeyF: () => group('army'),
      KeyT: () => group('transports'),
      KeyB: () => issue({ type: 'load' }),
      KeyN: () => issue({ type: 'unload' }),
      KeyG: () => issue({ type: 'deploy' }),
      KeyI: () => group('idle'),
      KeyQ: () => aim('assault'),
      KeyM: () => aim('move'),
      KeyX: () => issue({ type: 'stop' }),
      KeyC: focus,
    };
    if (hotkeys[code]) {
      e.preventDefault();
      if (!e.repeat) hotkeys[code]();
    }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => {
    keys.clear();
    cancel();
  });
  function update(dt) {
    if (ui.ping && (ui.ping.age += dt) > 1.15) ui.ping = null;
    if (!actions.active()) return;
    const down = (a, b) => Number(keys.has('Key' + a) || keys.has('Arrow' + b));
    const dx = down('D', 'Right') - down('A', 'Left'),
      dz = down('S', 'Down') - down('W', 'Up');
    if (dx || dz)
      camera(ui.center[0] + dx * dt * field.distance * 0.7, ui.center[1] + dz * dt * field.distance * 0.7);
    ui.ids = ui.ids.filter((id) => find(s, id));
    if (ui.focus > 0 && !find(s, ui.focus)) ui.focus = ui.ids[0] ?? null;
    if (!ui.ids.length && ui.mode) cancel();
    if (cursor) {
      const guide = guideAt(...cursor);
      world.style.cursor = guide && !ui.mode ? 'pointer' : '';
      ui.hover = guide ? null : hit(...cursor);
    }
    preview();
  }
  group('home');
  return { group, aim, issue, cancel, focus, objective, update };
}
