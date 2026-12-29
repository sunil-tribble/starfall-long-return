import { height } from '../field/terrain.js';
import { design } from '../armada/catalog.js';
import { fighter, sitePlan, anchors, anchorRange, playerOrder } from './skirmish.js';
import { STATS, find, dist } from './state.js';
import { captureRadius } from './confluence.js';
import { $, colors, names } from './skirmish-menu.js';
import { commandPanel, fieldBonus } from './skirmish-panel.js';

const clamp = (n) => Math.max(0, Math.min(64, n));
const cursor = (e) => ({ x: e.clientX, z: e.clientY });
const prompts = {
  assault: 'Click a relay to capture or ground to attack-move',
  attack: 'Select an enemy unit or structure',
  move: 'Select a destination',
  rally: 'Choose where reinforcements will assemble',
  resume: 'Choose a friendly foundation',
  'build-6': 'Place an outpost in a linked sector',
  'build-10': 'Place a defensive Spire in a linked sector',
};
const ray = new THREE.Raycaster(),
  point = new THREE.Vector3();
function ground(camera, { x, z }) {
  ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (z / innerHeight) * 2 }, camera);
  const { origin, direction } = ray.ray;
  let h = 0.2;
  for (let i = 0; i < 6; i++) {
    ray.ray.at((h - origin.y) / direction.y, point);
    h = height(point.x, point.z);
  }
  return { x: clamp(point.x), z: clamp(point.z) };
}
const rect = (p, q) => [Math.min(p.x, q.x), Math.min(p.z, q.z), Math.abs(p.x - q.x), Math.abs(p.z - q.z)];
const coord = ({ sx, sy }) => ({ x: sx, z: sy });
const tau = 2 * Math.PI;

export function commandUI({ s, field, display, project, go, follow, refreshUnits, target, paused, notify }) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const side = s.player,
    core = s.armies[side].core,
    own = colors[side];
  const home = s.relays.slice().sort((a, b) => dist(a, core) - dist(b, core))[0];
  const refresh = commandPanel(s, action, go);
  const selected = new Set(),
    keys = new Set(),
    pointers = new Map();
  const mine = (u) => u.side === side;
  const friends = () => s.units.filter(mine);
  const group = () => s.units.filter((u) => selected.has(u.id) && mine(u));
  const ppm = () => innerHeight / (field.distance * 0.69);
  let clean = false,
    tracking = null,
    mode = '',
    preview = null,
    box,
    pinch,
    mouse,
    latest,
    feedback = '',
    until = 0,
    beacon,
    crew = -1;
  let alarm = -Infinity,
    history = s.history.length,
    links = new Set(),
    hp = core.hp;
  const radar = $('radar'),
    map = radar.getContext('2d');
  const scale = radar.width / 64;
  function toast(str, ms = 2600) {
    feedback = str;
    until = performance.now() + ms;
  }
  function setMode(value) {
    mode = value;
    feedback = '';
    preview = null;
    display.style.cursor = mode ? 'crosshair' : 'default';
  }
  function select(units, add = false) {
    if (!add) selected.clear();
    setMode('');
    for (const u of units) if (mine(u)) selected.add(u.id);
  }
  function showField(value) {
    clean = value;
    $('tools').hidden = $('command').hidden = value;
  }
  function pan(t, x, z, d = t.d) {
    const c = Math.cos(field.yaw),
      sn = Math.sin(field.yaw);
    go(t.x + c * x + sn * z, t.z - sn * x + c * z, d);
  }
  function homeView() {
    field.yaw = 0;
    select([core]);
    const fraction = innerWidth < innerHeight ? 0.3 : 0.43;
    go(
      core.x + (32 - core.x) * fraction,
      core.z < 32 ? 20 : innerHeight < 540 ? 40 : 38.4,
      Math.max(31, (innerHeight / innerWidth) * 24),
    );
  }
  homeView();
  $('army').onclick = () => select(friends().filter(fighter));
  $('crew').onclick = () => {
    const all = friends().filter((u) => u.kind === 0);
    if (!all.length) return toast('Train an engineer at a base.');
    const free = all.filter((u) => u.order?.type !== 'build');
    const list = free.length ? free : all;
    const u = list[++crew % list.length];
    select([u]);
    go(u.x, u.z, Math.max(target().d > 40 ? 26 : target().d, 18));
  };
  $('base').onclick = homeView;
  function submit(cmd, count = 1) {
    for (let i = 0; i < count; i++) {
      const error = playerOrder(s, [...selected], cmd);
      if (error) {
        toast((i ? i + ' of ' + count + ' queued · ' : '') + error);
        return false;
      }
    }
    if (['build', 'load', 'unload', 'deploy'].includes(cmd.type)) refreshUnits();
    setMode('');
    return true;
  }
  function action(key, shift) {
    if (key === 'follow') {
      const u = group()[0];
      if (!u) return toast('Select a unit first.');
      if (tracking === u.id) go(u.x, u.z, 23);
      else {
        tracking = u.id;
        follow(u);
      }
      return;
    }
    if (key in prompts) {
      setMode(mode === key ? '' : key);
      return;
    }
    const [type, kind] = key.split('-');
    const count = shift && type === 'train' ? 5 : 1;
    const army = s.armies[side];
    const { minerals, gas } = army;
    if (!submit({ type, kind: +kind }, count)) return;
    if (type === 'train') toast(design(+kind, side).name + (count > 1 ? ' ×' + count : '') + ' queued', 1300);
    if (type === 'research') toast('Tier ' + (army.tier + 1) + ' research queued');
    if (type === 'cancel') toast('Refunded ' + (army.minerals - minerals) + ' ore · ' + (army.gas - gas) + ' gas');
  }
  function hit(p, match) {
    let best = null,
      score = Infinity;
    for (const [id, screen] of field.screen) {
      const d = dist(coord(screen), p);
      if (d < score && d <= Math.max(14, screen.span * ppm() * 0.54)) {
        const unit = find(s, id);
        if (unit && match(unit)) {
          best = unit;
          score = d;
        }
      }
    }
    return best;
  }
  function relayAt(p) {
    return s.relays.find((r) => {
      const [x, y] = project(r);
      return Math.hypot(p.x - x, p.z - y) < 19 || (Math.abs(x - p.x) < 32 && p.z > y - 45 && p.z < y);
    });
  }
  function order(p, append, relay, unit) {
    if (!selected.size) return toast('Select units first. F selects the army.');
    const units = group();
    let cmd;
    const at = relay ? { x: relay.x, z: relay.z } : p;
    if (mode.startsWith('build-')) cmd = { type: 'build', kind: +mode.slice(6), ...p };
    else if (
      mode === 'resume' ||
      (!mode && unit?.building && mine(unit) && units.some((u) => u.kind === 0))
    ) {
      if (!unit?.building || !mine(unit)) return toast('Select a friendly foundation.');
      cmd = { type: 'build', target: unit.id };
    } else if (mode === 'rally' || (!mode && units.every((u) => u.kind === 6)))
      cmd = { type: 'rally', ...at };
    else if (mode === 'attack' || (!mode && !relay && unit && !mine(unit))) {
      if (!unit || mine(unit)) return toast('Select an enemy.');
      cmd = { type: 'attack', target: unit.id };
    } else {
      const assault = mode === 'assault' || (!mode && relay && units.some(fighter));
      cmd = { type: assault ? 'assault' : 'move', ...at, append };
    }
    if (!submit(cmd)) return;
    beacon = { ...((cmd.target && unit) || at), start: performance.now() };
    if (relay && cmd.type === 'assault') {
      if (!units.some((u) => fighter(u) && !STATS[u.kind].air))
        toast('Bring armed ground units to claim ' + relay.name);
      else toast((relay.side === side ? 'Defend ' : 'Capture ') + relay.name, 1500);
    }
  }
  function tap(p, right, shift) {
    if (right && mode) {
      setMode('');
      return;
    }
    const focus =
      mode === 'attack' ? (u) => !mine(u) : mode === 'resume' ? (u) => mine(u) && u.building : () => true;
    const unit = hit(p, focus);
    const relay = relayAt(p);
    if (right || mode) {
      order(ground(field.camera, p), shift, relay, unit);
      return;
    }
    if (unit && mine(unit)) {
      const now = performance.now();
      if (latest?.id === unit.id && now - latest.at < 380)
        select(
          friends().filter((u) => field.screen.has(u.id) && u.kind === unit.kind),
          shift,
        );
      else if (shift && selected.has(unit.id)) selected.delete(unit.id);
      else select([unit], shift);
      latest = { id: unit.id, at: now };
    } else if (relay) {
      const owner =
        relay.side < 0
          ? 'Neutral'
          : names[relay.side] + (relay.link === null ? ' · Supply cut' : ' · Linked');
      toast(relay.name + ' · ' + owner + ' · Right-click with troops to capture');
    } else if (unit)
      toast(
        names[unit.side] + ' · ' + design(unit.kind, unit.side).name + ' · ' + Math.ceil(unit.hp) + ' HP',
      );
    else select([], shift);
  }
  display.oncontextmenu = radar.oncontextmenu = (e) => e.preventDefault();
  display.onpointerdown = (e) => {
    if ($('economy').contains(document.activeElement)) document.activeElement.blur();
    e.preventDefault();
    display.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, cursor(e));
    if (pointers.size >= 2) {
      const [a, b] = [...pointers.values()];
      pinch = { a, b, shot: target() };
      box = null;
    } else box = { start: cursor(e), button: e.button, shot: target(), shift: e.shiftKey };
    mouse = cursor(e);
  };
  display.onpointermove = (e) => {
    mouse = cursor(e);
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, mouse);
    if (pinch) {
      const [a, b] = [...pointers.values()];
      if (!b) return;
      const t = pinch.shot;
      pan(
        t,
        (pinch.a.x + pinch.b.x - a.x - b.x) / (2 * ppm()),
        (pinch.a.z + pinch.b.z - a.z - b.z) / (2 * ppm()),
        (t.d * dist(pinch.a, pinch.b)) / Math.max(1, dist(a, b)),
      );
    } else if (box?.button === 1) {
      pan(
        box.shot,
        (box.start.x - mouse.x) / ppm(),
        (box.start.z - mouse.z) / (ppm() * Math.sin(field.pitch)),
      );
    }
  };
  display.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) pinch = null;
    if (!box) return;
    const { start, button, shift } = box;
    box = null;
    const p = cursor(e);
    if (button === 1) return;
    if (!mode && !button && dist(start, p) > 6) {
      const [x, y, w, h] = rect(start, p);
      const enclosed = friends().filter((u) => {
        const v = field.screen.get(u.id);
        return v && v.sx >= x && v.sx <= x + w && v.sy >= y && v.sy <= y + h;
      });
      select(enclosed.some(fighter) ? enclosed.filter(fighter) : enclosed, shift);
    } else tap(p, button === 2, shift);
  };
  display.onpointercancel = () => {
    pointers.clear();
    box = pinch = null;
  };
  display.onpointerleave = () => {
    if (!box) mouse = null;
  };
  function navigate(e) {
    const b = radar.getBoundingClientRect();
    const p = {
      x: clamp(((e.clientX - b.left) * 64) / b.width),
      z: clamp(((e.clientY - b.top) * 64) / b.height),
    };
    if (e.button === 2 || mode) {
      if (e.type === 'pointerdown')
        order(
          p,
          e.shiftKey,
          s.relays.find((r) => dist(r, p) < 2.6),
          s.units.find((u) => !mine(u) && dist(u, p) < 1.6),
        );
    } else go(p.x, p.z, Math.min(target().d, 32));
  }
  radar.onpointerdown = (e) => {
    radar.setPointerCapture(e.pointerId);
    navigate(e);
  };
  radar.onpointermove = (e) => {
    if (e.buttons === 1 && radar.hasPointerCapture(e.pointerId)) navigate(e);
  };
  addEventListener('keydown', (e) => {
    if ($('modal').open || e.altKey || e.metaKey) return;
    if (/^Digit[1-9]$/.test(e.code)) {
      e.preventDefault();
      const n = e.code.slice(-1);
      if (e.ctrlKey) {
        s.groups[n] = [...selected];
        toast('Group ' + n + ' · ' + selected.size + ' units');
      } else if (s.groups[n])
        select(
          friends().filter((u) => s.groups[n].includes(u.id)),
          e.shiftKey,
        );
      return;
    }
    if (e.ctrlKey) return;
    const actions = { Space: 'pause', KeyF: 'army', KeyE: 'crew', KeyH: 'base', Tab: 'wide' };
    if (actions[e.code]) {
      e.preventDefault();
      if (!e.repeat) $(actions[e.code]).click();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      if (clean) showField(false);
      else if (mode) setMode('');
      else $('menu').click();
    } else if (e.code === 'KeyV' && !e.repeat) showField(!clean);
    else if (e.code === 'KeyC' && !e.repeat) action('follow');
    else if (e.code === 'KeyQ' && !e.repeat) action('assault');
    else keys.add(e.code);
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  addEventListener('blur', () => {
    keys.clear();
    display.onpointercancel();
  });
  function update(dt) {
    const horizontal = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const vertical = Number(keys.has('KeyS')) - Number(keys.has('KeyW'));
    const t = target();
    if (!$('modal').open) {
      if (horizontal || vertical) pan(t, horizontal * dt * t.d * 0.74, vertical * dt * t.d * 0.74);
      field.yaw += (Number(keys.has('KeyX')) - Number(keys.has('KeyZ'))) * dt * 1.65;
    }
    if (clean && s.result) showField(false);
    if (tracking !== null) {
      const u = find(s, tracking);
      if (u && selected.has(u.id)) follow(u);
      else go(t.x, t.z, 22);
    }
    if (selected.size) {
      const active = new Set(s.units.map((u) => u.id));
      for (const id of selected) if (!active.has(id)) selected.delete(id);
    }
    if (!selected.size && mode) setMode('');
    if (mode.startsWith('build-') && mouse) {
      const p = ground(field.camera, mouse),
        kind = +mode.slice(6);
      const { error, anchor } = sitePlan(s, side, kind, p);
      const income = kind === 6 && anchor && (anchor.core ? 'Home · Safe queue' : anchor.name + ' · ' + fieldBonus);
      preview = { ...p, kind, valid: !error, error, income };
    } else preview = null;
    let signal;
    if (history < s.history.length) {
      for (const change of s.history.slice(history)) {
        if (change.to === side || change.from === side) {
          signal = change.to === side ? 'capture' : 'loss';
          toast(s.relays.find((r) => r.id === change.id).name + ' · ' + names[change.to] + ' took control');
        }
      }
      history = s.history.length;
    }
    const held = s.relays.filter((r) => r.side === side);
    for (const r of held)
      if (links.has(r.id) && r.link === null) {
        signal = 'cut';
        toast('Supply cut · ' + r.name + ' offline');
      }
    links = new Set(held.filter((r) => r.link !== null).map((r) => r.id));
    if (core.hp < hp && s.time - alarm > 15) {
      alarm = s.time;
      signal = 'alarm';
      toast('Citadel under attack · H to return', 4500);
    }
    // One broken link can take several relays down. Sound only the
    // highest-priority alert accompanying the final visible message.
    if (signal) notify(signal);
    hp = core.hp;
  }

  function minimap() {
    map.setTransform(scale, 0, 0, scale, 0, 0);
    map.fillStyle = '#081623';
    map.fillRect(0, 0, 64, 64);
    map.lineWidth = 0.18;
    map.strokeStyle = '#203340';
    for (let i = 0; i <= 64; i += 8) {
      map.beginPath();
      map.moveTo(i, 0);
      map.lineTo(i, 64);
      map.moveTo(0, i);
      map.lineTo(64, i);
      map.stroke();
    }
    for (const r of s.relays) {
      if (!r.link) continue;
      const from = s.relays.find((n) => n.id === r.link) ?? s.armies[r.side].core;
      map.lineWidth = 0.55;
      map.strokeStyle = colors[r.side];
      map.beginPath();
      map.moveTo(from.x, from.z);
      map.lineTo(r.x, r.z);
      map.stroke();
    }
    for (const u of s.units) {
      const size = u.core ? 3.3 : u.kind === 6 ? 2 : u.kind === 10 ? 1.5 : 0.93;
      map.fillStyle = selected.has(u.id) ? '#fff' : colors[u.side];
      map.fillRect(u.x - size / 2, u.z - size / 2, size, size);
    }
    for (const r of s.relays) {
      map.fillStyle = colors[r.side] ?? '#8295a1';
      map.strokeStyle = r.side >= 0 && !r.link ? '#ff5444' : '#040d16';
      map.lineWidth = 0.42;
      map.beginPath();
      map.arc(r.x, r.z, 1.5, 0, tau);
      map.fill();
      map.stroke();
    }
    map.strokeStyle = '#d5ecffae';
    map.lineWidth = 0.38;
    map.beginPath();
    for (const [x, z] of [
      [0, 0],
      [innerWidth, 0],
      [innerWidth, innerHeight],
      [0, innerHeight],
    ]) {
      const p = ground(field.camera, { x, z });
      map.lineTo(p.x, p.z);
    }
    map.closePath();
    map.stroke();
  }
  function draw(ctx) {
    const units = group();
    const now = performance.now();
    refresh(units, mode, paused(), tracking);
    const message =
      now < until
        ? feedback
        : mode
          ? preview?.error || preview?.income || prompts[mode]
          : paused() && !s.result
            ? s.tick
              ? touch
                ? 'Paused · Tap Resume to continue'
                : 'Paused · Space to resume'
              : touch
                ? 'Army → Attack-move → ' + home.name + ' → Start'
                : 'F selects your army · Right-click ' + home.name + ' · Space to begin'
            : '';
    if ($('notice').textContent !== message) $('notice').textContent = message;
    minimap();
    ctx.save();
    function circle(p, r, color, fill = false) {
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (let i = 0; i <= 48; i++) {
        const angle = (i * tau) / 48;
        ctx.lineTo(...project({ x: p.x + Math.cos(angle) * r, z: p.z + Math.sin(angle) * r }));
      }
      ctx.closePath();
      ctx.stroke();
      if (fill) {
        ctx.fillStyle = color.slice(0, 7) + '15';
        ctx.fill();
      }
    }
    if (mode.startsWith('build-')) {
      for (const anchor of anchors(s, side)) circle(anchor, anchorRange(anchor), own, true);
    } else if (mode === 'assault' || (mouse && selected.size)) {
      const relay = mouse && relayAt(mouse);
      if (relay) circle(relay, captureRadius, '#ffe3ab', true);
    }
    if (beacon && now - beacon.start < 900) circle(beacon, 0.42 + (now - beacon.start) / 640, '#ffdf99');
    ctx.lineWidth = 1.5;
    for (const u of s.units) {
      const v = field.screen.get(u.id);
      if (!v) continue;
      const { sx, sy, span, high } = v,
        chosen = selected.has(u.id),
        accent = colors[u.side];
      if (chosen) {
        const [a, b] = project(v, v.base);
        const radius = Math.max(8, span * ppm() * 0.46);
        ctx.strokeStyle = own;
        ctx.beginPath();
        // Leave the rear arc open up close so it can't cut through a walking rig.
        const close = field.distance < 12;
        ctx.ellipse(
          a,
          b,
          radius,
          radius * Math.sin(field.pitch),
          0,
          close ? -0.32 : 0,
          close ? Math.PI + 0.32 : tau,
        );
        ctx.stroke();
        const end = u.rally ?? u.order?.waypoint ?? u.order;
        if (!close && Number.isFinite(end?.x) && (units.length < 6 || u === units[0])) {
          ctx.beginPath();
          ctx.strokeStyle = own + '99';
          ctx.setLineDash([4, 4]);
          ctx.moveTo(a, b);
          ctx.lineTo(...project(end));
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      const y = sy - high * ppm() * 0.52 - 6;
      if (u.core || chosen || u.hp < u.max || u.building || u.link === null) {
        const w = u.core ? 64 : Math.max(16, Math.min(47, span * ppm() * 0.58));
        ctx.fillStyle = '#03101ecd';
        ctx.fillRect(sx - w / 2 - 1, y - 1, w + 2, 5);
        ctx.fillStyle = u.link === null ? '#f0773e' : accent;
        ctx.fillRect(sx - w / 2, y, w * Math.max(0, u.hp / u.max), 3);
        if (u.building) {
          ctx.fillStyle = '#ffcc8a';
          ctx.fillRect(sx - w / 2, y + 5, w * (1 - u.building.remaining / u.building.seconds), 2);
        }
      } else {
        ctx.fillStyle = accent;
        ctx.fillRect(sx - 2, y, 4, 2.5);
      }
    }
    if (box?.button === 0 && mouse && !mode && dist(box.start, mouse) > 6) {
      const area = rect(box.start, mouse);
      ctx.strokeStyle = own;
      ctx.fillStyle = own + '22';
      ctx.fillRect(...area);
      ctx.strokeRect(...area);
    }
    ctx.restore();
  }
  function status() {
    return {
      tracking,
      player: side,
      selected: [...selected],
      mode,
      preview,
      tier: s.armies[side].tier,
      relays: s.relays.map((r) => ({ ...r, screen: project(r) })),
      units: s.units.map((u) => ({
        id: u.id,
        kind: u.kind,
        side: u.side,
        x: u.x,
        z: u.z,
        hp: u.hp,
        order: u.order,
        queue: u.queue,
        building: u.building,
        link: u.link,
        screen: field.screen.has(u.id) ? coord(field.screen.get(u.id)) : null,
      })),
    };
  }
  return {
    get clean() {
      return clean;
    },
    detach() {
      tracking = null;
    },
    get preview() {
      return preview;
    },
    update,
    draw,
    status,
  };
}
