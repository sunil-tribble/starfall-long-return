import { altitude, grandAltitude } from '../armada/catalog.js';
import { Field } from '../field/scene.js';
import { height } from '../field/terrain.js';
import { createSoundscape } from '../field/soundscape.js';
import { LiveFeed } from './live-feed.js';
import { DT, SIZE } from './state.js';
import { trackingShot } from './camera-track.js';
import { front } from './fronts.js';
import { stepConfluence, citadels } from './confluence.js';

import { $, names, colors, choose, pauseMenu, ending } from './skirmish-menu.js';
import { captureLayout, stepSkirmish } from './skirmish.js';
import { legionCamera } from './legion-camera.js';
import { legionStream } from './legion-stream.js';
import { marshalUI } from './marshal.js';
import { createDeposits } from './deposits.js';
import { commandUI } from './skirmish-command.js';
const display = $('display'),
  ctx = display.getContext('2d');
const ink = '#eff9ff',
  slate = '#b2c7d8';
const tint = (side) => colors[side] ?? slate;
let sound = null;
function setSound(enabled) {
  if (enabled) sound ??= createSoundscape();
  else {
    sound?.dispose();
    sound = null;
  }
  $('audio').setAttribute('aria-pressed', !!sound);
  $('audio').textContent = sound ? 'Sound on' : 'Sound off';
}
let cinematicCharge = false;
const s = await choose(() => {
  cinematicCharge = true;
  setSound(true);
});
const live = s.player != null,
  grand = s.mode === 'legions',
  size = grand ? s.size : SIZE,
  step = live ? stepSkirmish : stepConfluence;
const field = new Field($('world')),
  feed = new LiveFeed(s);
let ui, stream;
let camera = 'auto',
  paused = false,
  speed = 1,
  drag,
  last,
  acc = 0;
const wide = { x: size / 2, z: size / 2, d: 46, pitch: 1.04, yaw: 0.12 };
let shot = wide,
  nextShot,
  x = wide.x,
  z = wide.z;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let w, h, scale;
function resize() {
  field.resize();
  w = innerWidth;
  h = innerHeight;
  const dpr = Math.min(devicePixelRatio, 2);
  display.width = w * dpr;
  display.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  scale = clamp(Math.min(w / 1350, h / 790), 0.78, 1.6);
  fitOverview();
}
function fitOverview() {
  wide.d = clamp((52 * h) / w, 46, 82);
  if (live) {
    const dock = Math.min(0.43, ($('dock').offsetHeight || 184) / h);
    wide.d = clamp(Math.max((55 * h) / w, 54 / (1 - dock)), 66, 115);
    wide.z = 30 + wide.d * Math.max(0, dock - 0.2) * 0.35;
    if (grand) {
      // Frame the far fleet's flight deck and near infantry between the
      // standings and order strip. Both depend on the viewport aspect.
      wide.yaw = 0;
      wide.pitch = 1.25;
      const sine = Math.sin(wide.pitch), cosine = Math.cos(wide.pitch);
      const lens = Math.tan(commandFov * Math.PI / 360);
      const top = lens * (1 - 2 * (Math.max(50, $('standings').getBoundingClientRect().bottom) + 8) / h);
      const bottom = lens * (2 * (dock + (h > 630 ? 60 : 44) / h) - 1);
      const north = top / (sine - top * cosine);
      const south = bottom / (sine - bottom * cosine);
      const high = 5.8 * (cosine + top * sine) / (sine - top * cosine);
      const depth = size + 1 + high;
      const fit = depth / Math.max(0.2, north - south);
      wide.d = Math.min(field.camera.far - size, Math.max(fit, (size + 1) * h / (2 * lens * w) + size * 0.2));
      wide.z = (size - high + (north + south) * fit) / 2;
    }
  }
}
let recent = [],
  shotIndex = 0,
  lastCut = -Infinity;
let take;
const commandFov = field.camera.fov;
let commandView;
function setLens(fov) {
  if (field.camera.fov === fov) return;
  field.camera.fov = fov;
  field.camera.updateProjectionMatrix();
}

const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
function filmCamera(tick, dt) {
  if (grand) {
    // The feed leads simulation time by one frame. Cut all lens channels
    // together so a hard cut never sweeps through the formations.
    shot = legionCamera(s, (tick - 1) * DT, field.camera.aspect, feed);
    x = shot.x;
    z = shot.z;
    field.yaw = shot.yaw;
    field.pitch = shot.pitch;
    field.distance = shot.d;
    field.focalActor = shot.focalActor || 0;
    field.focalTarget = shot.focalTarget || 0;
    setLens(shot.fov);
    return;
  }
  const elapsed = take && (s.tick - take.start) * DT;
  // An active relay earns one extended take. Hold the firing lane across a
  // response volley, then release it when the actor falls or the front moves.
  if (
    take &&
    elapsed >= take.duration &&
    elapsed < take.maxDuration &&
    take.alive(tick) &&
    front(s, feed, [])?.id === take.site
  )
    take.duration = Math.min(take.maxDuration, take.duration + 3.2);
  if (!take || elapsed >= take.duration || !take.alive(tick)) {
    take = trackingShot(s, feed, recent, shotIndex++, wide, take);
    if (take.site != null) recent = [take.site, recent[0]];
  }
  shot = take.pose(tick, field.camera.aspect);
  // Blend all four pose channels with wall time. A fixed simulation step here
  // snapped the lens on high-refresh displays and made a calm cut read as a
  // sudden reframe.
  const ease = 1 - Math.exp(-dt * 3.6);
  field.distance += (shot.d - field.distance) * ease;
  field.pitch += (shot.pitch - field.pitch) * ease;
  field.yaw += turn(field.yaw, shot.yaw ?? 0) * ease;
  x += (shot.x - x) * ease;
  z += (shot.z - z) * ease;
}
function directCamera() {
  if (camera !== 'auto' || s.time < nextShot) return;
  // Return to the network for a supply cut, then let the viewer hear the
  // armies close up again even when the isolated relay stays contested.
  const cut = s.relays.some((r) => r.side >= 0 && r.link === null) && s.time - lastCut > 23;
  if (cut) lastCut = s.time;
  const subject = !cut && shotIndex % 5 !== 4 && s.time < 175 && front(s, feed, recent);
  if (subject) {
    recent = [subject.id, recent[0]];
    const close = shotIndex % 2 === 0;
    const d = close ? 10.2 : 15.6;
    const yaw = Number.isFinite(subject.bearing)
      ? subject.bearing + (shotIndex % 2 ? Math.PI / 2 : -Math.PI / 2)
      : field.yaw;
    shot = { ...subject, d, pitch: close ? 0.56 : 0.77, lift: close ? 0.61 : 0.38, yaw };
    nextShot = s.time + (close ? 6 : 7);
  } else {
    shot = wide;
    nextShot = s.time + 5;
  }
  shotIndex++;
}
function setCamera(mode, target = wide) {
  if (grand && mode === 'cinema') {
    commandView = { camera, shot, yaw: field.yaw };
    ui.hide(false);
    $('command').hidden = true;
  } else if (grand && field.filming) {
    $('command').hidden = false;
    // The player may have rotated the screen while the deck was hidden.
    fitOverview();
    field.focalActor = 0;
    field.focalTarget = 0;
    setLens(commandFov);
    // Restore the player's orders view immediately, including manual orbit.
    x = target.x;
    z = target.z;
    field.yaw = commandView.yaw;
    field.pitch = target.pitch;
    field.distance = target.d;
    commandView = null;
  }
  if (mode !== 'follow') ui?.detach();
  if (mode === 'wide') field.yaw = target.yaw ?? 0;
  field.filming = mode === 'cinema';
  field.director = mode === 'auto';
  if (!live) field.world.weather.darkness = field.filming ? 0.68 : field.world.baseline.darkness;
  if (field.filming) {
    // Clear the tactical canvas once on entry. Repainting a transparent
    // full-screen layer would compete with every frame of the flyby.
    ctx.clearRect(0, 0, w, h);
    take = null;
    shotIndex = 0;
    recent = [];
  }
  wakeControls();
  document.body.classList.toggle('filming', field.filming);
  if (grand) {
    $('cinema').textContent = field.filming ? 'Command' : 'Cinema';
    $('cinema').title = field.filming ? 'Return to the battlefield (J)' : 'Follow the fighting without the HUD (J)';
  }
  camera = mode;
  shot = target;
  nextShot = s.time + 3;
  for (const id of ['wide', 'auto', 'cinema']) $(id).setAttribute('aria-pressed', camera === id);
}
const v = new THREE.Vector3();
function project({ x, z }, elevation = height(x, z) + 0.24) {
  v.set(x, elevation, z).project(field.camera);
  return [((1 + v.x) * w) / 2, ((1 - v.y) * h) / 2];
}
function text(str, x, y, size, color = ink, align = 'center', weight = 650) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.font = weight + ' ' + size * scale + 'px -apple-system,BlinkMacSystemFont,Arial,sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function panel(x, y, width, height, fill = '#020c18da') {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 4 * scale);
  ctx.fill();
}
function route(r) {
  if (!r.link) return;
  const source = s.relays.find((n) => n.id === r.link) ?? s.armies[r.side].core;
  const [a, b] = project(source),
    [c, d] = project(r);
  ctx.strokeStyle = tint(r.side) + 'ab';
  ctx.lineWidth = 1.55 * scale;
  ctx.setLineDash([6 * scale, 5 * scale]);
  ctx.lineDashOffset = -s.time * 6;
  ctx.beginPath();
  ctx.moveTo(a, b);
  ctx.lineTo(c, d);
  ctx.stroke();
  ctx.setLineDash([]);
}
function marker(r) {
  const [a, b] = project(r);
  if (a < 0 || a > w || b < 0 || b > h) return;
  const color = tint(r.side),
    offline = r.side >= 0 && r.link === null;
  ctx.save();
  ctx.translate(a, b);
  ctx.scale(scale, scale);
  const size = field.distance < 21 ? 16 : 11;
  ctx.fillStyle = '#020d19cc';
  ctx.strokeStyle = offline ? slate : color;
  ctx.lineWidth = 1.8;
  if (offline) ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(0, 0, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  if (r.progress) {
    ctx.beginPath();
    ctx.strokeStyle = tint(r.claim);
    ctx.lineWidth = 4;
    ctx.arc(0, 0, size + 4, -Math.PI / 2, r.progress * Math.PI * 2 - Math.PI / 2);
    ctx.stroke();
  }
  const age = (s.tick - r.changed) * DT;
  if (r.changed && age < 3) {
    ctx.globalAlpha = (1 - age / 3) * 0.88;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, size + 6 + age * 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = color;
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
  const caption = r.name.toUpperCase() + (offline ? ' / CUT' : r.id === -1 ? '  ×2' : '');
  const width = (caption.length * 7.7 + 12) * scale;
  const y = b - (size + 15) * scale;
  panel(a - width / 2, y - 9 * scale, width, 18 * scale);
  text(caption, a, y + scale, 11, color);
}

const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function overlay() {
  if (field.filming) return;
  const k = scale,
    compact = w < 820;
  ctx.clearRect(0, 0, w, h);
  if (ui?.clean) return;
  if (grand) return ui.draw(ctx);
  for (const relay of s.relays) route(relay);
  for (const relay of s.relays) marker(relay);
  if (live) {
    ui.draw(ctx);
    return;
  }
  const fade = ctx.createLinearGradient(0, 0, 0, h);
  fade.addColorStop(0, '#010710fa');
  fade.addColorStop(0.17, '#01071000');
  fade.addColorStop(0.78, '#01071000');
  fade.addColorStop(1, '#010710f5');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, w, h);
  const counts = [0, 0, 0];
  for (const u of s.units) if (!u.core) counts[u.side]++;
  const isolated = s.relays.filter((r) => r.side >= 0 && r.link === null);
  const gap = Math.min(238 * k, w / (compact ? 3 : 4.8));
  for (const a of s.armies) {
    const i = a.side,
      color = colors[i],
      mid = w / 2 + (i - 1) * gap;
    const held = s.relays.filter((r) => r.side === i && r.link).length;
    panel(mid - gap * 0.47, 10 * k, gap * 0.94, 54 * k, '#05111ef0');
    ctx.fillStyle = color;
    ctx.fillRect(mid - gap * 0.47, 10 * k, gap * 0.94, 2 * k);
    text(names[i].toUpperCase(), mid - gap * 0.405, 31 * k, compact ? 13 : 16, color, 'left', 800);
    text(Math.floor(a.score), mid + gap * 0.405, 31 * k, 21, ink, 'right', 800);
    text(counts[i] + ' active    /    ' + held + ' linked', mid, 51 * k, compact ? 11 : 12, slate);
    const cut = isolated.filter((r) => r.side === i);
    if (cut.length) {
      panel(mid - gap * 0.47, 66 * k, gap * 0.94, 22 * k, '#421011ef');
      text('CUT   /   ' + cut.map((r) => r.name).join(' · '), mid, 77 * k, compact ? 10 : 12, '#ffce95');
    }
  }
  const time = clock(s.time) + '  /  3:00    ' + (paused ? 'Ⅱ' : speed + '×');
  if (!compact) {
    text('CONFLUENCE', 25 * k, 30 * k, 17, ink, 'left', 800);
    text('TERRITORY CONTROL', 25 * k, 51 * k, 11, slate, 'left');
    text(time, w - 25 * k, 31 * k, 16, ink, 'right');
    text(counts.reduce((sum, n) => sum + n, 0) + ' UNITS IN PLAY', w - 25 * k, 51 * k, 11, slate, 'right');
  } else text(time, w / 2, 101 * k, 13);
  const flips = s.history.filter((e) => e.from >= 0);
  const last = flips.at(-1);
  const e =
    flips.findLast((event) => event.tick === last.tick && event.id === -1) ?? last ?? s.history.at(-1);
  let headline = 'Link relays to your base to score';
  if (s.result) headline = names[s.result - 1] + ' controls the field';
  else if (e) {
    const name = s.relays.find((r) => r.id === e.id).name;
    headline = name + '    /    ' + (e.from >= 0 ? names[e.from] + '   →   ' : '') + names[e.to];
  }
  const middle = h - 87 * k - (compact ? 15 : 0),
    cw = Math.min(w - 8, 363 * k);
  panel((w - cw) / 2, middle - 32 * k, cw, 58 * k);
  text(
    s.result
      ? 'FINAL   /   ' + flips.length + ' TRANSFERS'
      : e
        ? clock(e.tick * DT) + '     /     ' + flips.length + ' TRANSFERS'
        : 'SEVEN RELAYS    /    CROWN SCORES DOUBLE',
    w / 2,
    middle - 16 * k,
    11,
    slate,
  );
  text(headline, w / 2, middle + 6 * k, 18, s.result ? tint(s.result - 1) : tint(e?.to), 'center', 750);
}

function advance() {
  if (paused || s.result) return;
  while (acc >= DT && !s.result) {
    if (stream) {
      if (!stream.commit()) return;
    } else {
      step(s);
      feed.record(s);
    }
    acc -= DT;
  }
  if (s.result) {
    $('pause').disabled = true;
    if (field.filming) setCamera('wide');
    if (live) ending(s);
  }
}

function frame(now) {
  const dt = last === undefined ? 0 : clamp((now - last) / 1000, 0, 0.2);
  last = now;
  if (!paused && !s.result) {
    acc += dt * speed;
    // Limit backlog after a suspension. Never skip a combat tick.
    if (stream) acc = Math.min(acc, 0.2 * Math.max(1, speed));
    advance();
  }
  const tick = feed.time(s.result ? 1 : acc / DT);
  ui?.update(dt);
  if (field.filming) filmCamera(tick, dt);
  else {
    directCamera();
    const ease = 1 - Math.exp(-dt * (camera === 'auto' ? speed * 0.98 : 6));
    x += (shot.x - x) * ease;
    z += (shot.z - z) * ease;
    field.distance += (shot.d - field.distance) * ease;
    field.pitch += (shot.pitch - field.pitch) * ease;
    field.yaw += turn(field.yaw, shot.yaw ?? field.yaw) * ease;
  }
  field.pose(x, z, false, shot.lift ?? 0.23);
  if (!grand) field.scene.userData.expand(s, captureLayout);
  // Keep the full formation at native resolution in motion. Pausing restores
  // supersampling for unit inspection on smaller screens.
  field.motionPlate = !paused && (grand || camera === 'auto' || camera === 'cinema');
  field.draw(feed, tick, null);
  overlay();
  sound?.update({
    mission: s,
    frame: feed.get(Math.floor(tick)),
    tick,
    replay: feed,
    speaking: false,
    focalActor: field.filming ? field.focalActor : 0,
    playing: !paused && !s.result,
    center: [x, z],
    distance: field.distance,
    yaw: field.yaw,
    speed: speed / 3,
    dual: false,
  });
  requestAnimationFrame(frame);
}
let sleepControls;
function wakeControls() {
  clearTimeout(sleepControls);
  document.body.classList.remove('quiet');
  if (field.filming && !paused) sleepControls = setTimeout(() => document.body.classList.add('quiet'), 2300);
}
if (!live || grand) {
  addEventListener('pointermove', () => { if (field.filming) wakeControls(); });
  addEventListener('pointerdown', wakeControls);
  $('tools').addEventListener('focusin', wakeControls);
}
$('cinema').onclick = () => {
  if (grand && commandView) setCamera(commandView.camera, commandView.shot);
  else setCamera(field.filming ? 'auto' : 'cinema');
};
$('wide').onclick = () => setCamera('wide');
$('auto').onclick = () => setCamera('auto');
$('pause').onclick = () => setPause(!paused);
function setPause(value) {
  paused = value;
  if (field.filming) wakeControls();
  $('pause').setAttribute('aria-pressed', paused);
  $('pause').textContent = paused ? (s.tick ? 'Resume' : 'Start') : 'Pause';
}
$('rate').onclick = () => {
  speed = speed === 4 ? 0.5 : speed * 2;
  $('rate').textContent = speed + '×';
};
$('audio').onclick = () => setSound(!sound);
$('restart').onclick = () => location.reload();
addEventListener('keydown', (e) => {
  if (grand && ui && !$('modal').open && !e.altKey && !e.ctrlKey && !e.metaKey &&
      (e.code === 'KeyJ' || (field.filming && e.code === 'Escape'))) {
    e.preventDefault();
    if (!e.repeat) $('cinema').click();
    return;
  }
  if (live) return;
  if (e.code === 'Escape' && field.filming) setCamera('auto');
  if (e.code === 'KeyC' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey) $('cinema').click();
  if (e.code === 'Space' && !e.repeat && e.target === document.body) {
    e.preventDefault();
    $('pause').click();
  }
});
display.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    if (grand && field.filming) return;
    if (live) {
      if (camera === 'follow') shot.d = clamp(shot.d * Math.exp(e.deltaY * 0.0015), 3.4, 40);
      else go(shot.x, shot.z, shot.d * Math.exp(e.deltaY * 0.0015));
      return;
    }
    setCamera('manual', {
      x,
      z,
      d: clamp((camera === 'manual' ? shot.d : field.distance) * Math.exp(e.deltaY * 0.0015), 6, 82),
      pitch: field.pitch,
    });
  },
  { passive: false },
);
function follow(u) {
  const d = camera === 'follow' ? shot.d : 6.5;
  setCamera('follow', {
    x: u.x,
    z: u.z,
    d,
    pitch: clamp(0.2 + d * 0.042, 0.34, 1.05),
    lift: (grand ? grandAltitude : altitude)(u.kind) + 0.29,
  });
}
function go(x, z, d = shot.d, lift = grand ? shot.lift : undefined) {
  setCamera('manual', {
    x: clamp(x, 0, size),
    z: clamp(z, 0, size),
    d: clamp(d, 5, grand ? Math.max(3 * size, wide.d) : 82),
    lift,
    pitch: clamp(0.51 + d * 0.016, 0.58, 1.12),
  });
}
if (!live) {
  display.onpointerdown = (e) => {
    display.setPointerCapture(e.pointerId);
    drag = { x, z, a: e.clientX, b: e.clientY };
  };
  display.onpointermove = (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.a,
      dy = e.clientY - drag.b;
    if (Math.hypot(dx, dy) < 4) return;
    drag.dragged = true;
    const unit = (field.distance * 0.69) / h;
    setCamera('manual', {
      x: clamp(drag.x - dx * unit, 0, size),
      z: clamp(drag.z - (dy * unit) / Math.sin(field.pitch), 0, size),
      d: field.distance,
      pitch: field.pitch,
    });
  };
  display.onpointerup = (e) => {
    if (!field.filming && drag && !drag.dragged)
      for (const r of s.relays) {
        const [a, b] = project(r);
        if (Math.hypot(e.clientX - a, e.clientY - b) < 38 * scale)
          setCamera('manual', { ...r, d: 16, pitch: 0.81 });
      }
    drag = null;
  };
  display.onpointercancel = () => {
    drag = null;
  };
}
async function start() {
  if (grand) {
    const worker = new Worker(import.meta.resolve('./legion-worker.js'), { type: 'module' });
    stream = legionStream(s, feed, worker, (event) => {
      setPause(true);
      $('boot').hidden = false;
      $('phase').textContent = 'Battle simulation stopped. Refresh to restart.';
      console.error('Grand Battle simulation stopped', event.message);
    }, advance);
  }
  await field.init(
    size,
    {
      mission: 1,
      grand,
      deployed: grand ? s.units : undefined,
      bases: citadels,
      factions: s.factions,
      nodes: [],
      tiles: grand ? [] : Array.from({ length: size * size }, (_, i) => i),
    },
    (n, total) => {
      $('load').max = total;
      $('load').value = n;
    },
  );
  await stream?.ready();
  resize();
  addEventListener('resize', resize);
  field.world.frame('battle');
  field.yaw = 0;
  field.pitch = wide.pitch;
  field.distance = wide.d;
  $('tools').hidden = false;
  if (live) {
    for (const id of ['auto', 'cinema', 'exitWatch', 'restart']) $(id).hidden = true;
    $('cinema').hidden = !grand;
    $('tools').classList.add('live');
    $('menu').hidden = $('command').hidden = false;
    resize();
    $('menu').onclick = () => (s.result ? ending(s) : pauseMenu(s, setPause, paused));
    const controls = grand ? marshalUI : commandUI;
    setPause(true);
    ui = controls({
      feed,
      order: stream?.order,
      start: () => setPause(false),
      s,
      field,
      display,
      project,
      go,
      follow,
      notify: (event) => sound?.notify(event),
      refreshUnits: () => feed.record(s),
      target: () => shot,
      paused: () => paused,
    });
    if (grand) {
      fitOverview();
      if (cinematicCharge) {
        setCamera('wide');
        ui.charge();
        setCamera('cinema');
      }
    } else {
      const deposits = createDeposits(field, s);
      field.afterPose = (screen) => deposits(s, ui.preview, screen);
    }
    x = shot.x;
    z = shot.z;
    field.pitch = shot.pitch;
    field.distance = shot.d;
  } else {
    setCamera(new URLSearchParams(location.search).get('cinema') === '1' ? 'cinema' : 'auto');
    nextShot = 3.65;
  }
  if (grand && cinematicCharge) {
    // Charge replaces the worker's speculative opening. Stage the actual
    // lens and shaders during that request so startup cost never becomes
    // a jump through the opening formation.
    filmCamera(feed.latest, 0);
    field.pose(x, z, false, shot.lift);
    field.motionPlate = true;
    field.draw(feed, feed.latest, null);
    await stream.ready();
  }
  $('boot').hidden = true;
  window.warfront = {
    ready: stream?.ready,
    status: (detail = true) => ({
      ...(detail && ui?.status()),
      paused,
      tick: s.tick,
      peak: s.peak ?? s.units.length + s.losses.reduce((a, b) => a + b, 0),
      camera,
      scores: s.armies.map((a) => grand ? a.count : Math.floor(a.score)),
      history: s.history,
      losses: s.losses,
      result: s.result,
      center: [x, z],
      distance: field.distance,
    }),
  };
  requestAnimationFrame(frame);
}
start().catch((error) => {
  $('phase').textContent = 'Battle failed to load. Refresh to retry.';
  console.error(error);
});
