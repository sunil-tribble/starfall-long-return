import { DT } from '../src/mission/state.mjs';
import { createLegions, GRAND_SIZE } from './runtime/legions.mjs';
import { legionStream } from './runtime/legion-stream.mjs';
import { BattleFeed } from './feed.mjs';
import { marshalUI } from './runtime/marshal.mjs';
import { legionCamera } from './runtime/legion-camera.mjs';
import { duelCamera } from './field-duel-camera.mjs';
import { powerCamera } from './field-power-camera.mjs';
import { GrandField } from './field.mjs';
import { colors } from './roster.mjs';
import { battleSounds } from './sound.mjs';
import { $, menu } from './ui.mjs';

const clamp = (v, low, high) => Math.max(low, Math.min(high, v));
const query = new URLSearchParams(location.search);
const side = query.get('side') === '1' ? 1 : 0;
const cinematic = query.get('cinema') === '1';
const openingDuel = cinematic && query.get('duel') === '1';
const display = $('display'),
  ctx = display.getContext('2d');
const vector = new THREE.Vector3();
document.body.style.setProperty('--own', colors[side]);

let field, s, feed, stream, ui, sound, worker, heroes;
let paused = true,
  begun = false,
  speed = 1,
  last,
  debt = 0,
  failed = false;
let x, z, commandFov, restored, sleepControls, lastView, openingOrder;
const wide = { d: 820, x: GRAND_SIZE / 2, z: GRAND_SIZE / 2, pitch: 1.21, lift: 0.23 };
let shot = wide,
  lastDuel;
function resize() {
  field.resize();
  lastView = undefined;
  const w = innerWidth,
    h = innerHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  display.width = w * ratio;
  display.height = h * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  fitOverview();
}
function fitOverview() {
  const top = Math.max(52, $('standings').getBoundingClientRect().bottom) + 8;
  const bottom = $('dock').offsetHeight + $('summon').offsetHeight + 55;
  const lens = Math.tan((commandFov * Math.PI) / 360);
  const sine = Math.sin(wide.pitch),
    cosine = Math.cos(wide.pitch);
  const a = lens * (1 - (2 * top) / innerHeight);
  const b = lens * ((2 * bottom) / innerHeight - 1);
  const north = a / (sine - a * cosine),
    south = b / (sine - b * cosine);
  // Zoom out as the two formations expand. The opening ranks leave a clear
  // margin on both edges, even on portrait displays.
  const depth = s.tick ? GRAND_SIZE + 3 : 425;
  const width = s.tick ? GRAND_SIZE + 3 : 530;
  const fit = depth / Math.max(0.18, north - south);
  wide.d = Math.min(
    field.camera.far - s.size,
    Math.max(fit, width / (2 * lens * field.camera.aspect) + depth * 0.18),
  );
  const sign = side ? -1 : 1;
  wide.z = s.size * 0.5 + sign * 0.5 * (north + south) * fit;
}
function project({ x, z }, elevation = field.scene.userData.surfaceHeight(x, z) + 0.24) {
  vector.set(x, elevation, z).project(field.camera);
  return [(1 + vector.x) * innerWidth * 0.5, (1 - vector.y) * innerHeight * 0.5, vector.z];
}
function overview() {
  if (field.filming) cinema(false);
  fitOverview();
  field.yaw = side ? Math.PI : 0;
  shot = wide;
  $('wide').setAttribute('aria-pressed', true);
}
function go(x, z, d = shot.d, lift = shot.lift, pitch, focalActor = 0) {
  shot = {
    x: clamp(x, 0, s.size),
    z: clamp(z, 0, s.size),
    d: clamp(d, 3.4, Math.max(3 * s.size, wide.d)),
    pitch: pitch ?? clamp(0.41 + d * 0.019, 0.49, 1.12),
    lift,
    subject: heroes.get(focalActor),
  };
  $('wide').setAttribute('aria-pressed', false);
}
function focusDuel() {
  if (!s.duel || s.duel.end || field.filming) return;
  go(x, z);
  shot.duel = s.duel.start;
  trackDuel();
}
function trackDuel() {
  const d = s.duel;
  if (!d || d.start !== shot.duel || d.end) {
    delete shot.duel;
    field.focalTarget = 0;
    return;
  }
  const [a, b] = d.slots.map((slot, team) => s.heroes[team][slot]);
  const span = Math.hypot(b.x - a.x, b.z - a.z);
  shot.x = (a.x + b.x) / 2;
  shot.z = (a.z + b.z) / 2;
  field.yaw = Math.atan2(a.x - b.x, a.z - b.z) + ((side ? -1 : 1) * Math.PI) / 2;
  shot.lift = 0.75;
  shot.pitch = 0.35;
  shot.d = Math.max(6, (span + 4) / Math.min(1.1, field.camera.aspect * 0.71));
  field.focalActor = a.id;
  field.focalTarget = b.id;
}
function wake() {
  clearTimeout(sleepControls);
  document.body.classList.remove('quiet');
  if (field.filming && !paused) sleepControls = setTimeout(() => document.body.classList.add('quiet'), 2400);
}
function cinema(active) {
  if (active === field.filming) return;
  field.filming = active;
  stream.direct(active);
  if (active) {
    restored = { shot, yaw: field.yaw };
    ui.hide(false);
    $('command').hidden = true;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  } else {
    $('command').hidden = false;
    fitOverview();
    field.camera.fov = commandFov;
    field.camera.updateProjectionMatrix();
    field.focalActor = field.focalTarget = 0;
    field.heroYaw = undefined;
    field.face = 0;
    shot = restored.shot;
    field.yaw = restored.yaw;
    snap();
  }
  $('cinema').textContent = active ? 'Command' : 'Cinema';
  $('cinema').title = active ? 'Return to the field (J)' : 'Follow the fighting (J)';
  $('cinema').setAttribute('aria-pressed', active);
  $('wide').setAttribute('aria-pressed', !active && shot === wide);
  document.body.classList.toggle('filming', active);
  wake();
}
function snap() {
  x = shot.x;
  z = shot.z;
  field.distance = shot.d;
  field.pitch = shot.pitch;
}
function pause(value) {
  // A player can pause during the first worker request. Orders entered
  // in that window must stay queued until the player explicitly resumes.
  if (!value && !begun) {
    begun = true;
    // A deployment order invalidates the workers' preview. Keep the HUD
    // responsive but start interpolation from the fresh pose, with no debt
    // for the time spent resolving the opening formation.
    debt = DT;
    if (!cinematic) {
      openingOrder = stream.ready();
      openingOrder?.then(() => {
        openingOrder = undefined;
        last = undefined;
      }, fail);
      last = undefined;
    }
  }
  paused = value;
  $('pause').setAttribute('aria-pressed', value);
  $('pause').textContent = value ? (begun ? 'Resume' : 'Start') : 'Pause';
  wake();
}
function showMenu() {
  const prior = paused;
  pause(true);
  menu(s, () => {
    if (!s.result) pause(prior);
  });
}
function advance() {
  if (failed || paused || openingOrder || s.result) return;
  while (debt >= DT && !s.result) {
    if (!stream.commit()) return;
    debt -= DT;
  }
  if (s.result) {
    $('pause').disabled = true;
    cinema(false);
    if (s.result > 0) sound.cue(s.result === side + 1 ? 'victory' : 'defeat');
    showMenu();
  }
}
function frame(now, prime = false) {
  if (failed) return;
  try {
    const dt = last === undefined ? 0 : clamp((now - last) / 1000, 0, 0.2);
    last = prime ? undefined : now;
    const moving = !paused && !openingOrder;
    if (moving && !s.result) {
      // Briefly stretch a decisive arrow's flight only in default-speed
      // Cinema. The fixed step, orders, and audio all follow the same tick.
      const pace = field.filming && speed === 1 ? shot.pace ?? 1 : speed;
      debt = Math.min(debt + dt * pace, 0.2 * Math.max(1, speed));
      advance();
    }
    const tick = prime ? feed.latest : feed.time(s.result ? 1 : debt / DT);
    ui.update(dt);
    if (s.duel && s.duel.start !== lastDuel) {
      lastDuel = s.duel.start;
      focusDuel();
    }
    if (field.filming) {
      shot =
        duelCamera(s, tick, field.camera.aspect, feed.view, field) ??
        powerCamera(s, tick, field.camera.aspect, feed.view, field) ??
        legionCamera(s, (tick - 1) * DT, field.camera.aspect, feed.view);
      snap();
      field.yaw = shot.yaw;
      field.heroYaw = shot.heroYaw;
      field.face = shot.face ?? 0;
      field.title = shot.title;
      field.focalActor = shot.focalActor;
      field.focalTarget = shot.focalTarget;
      if (field.camera.fov !== shot.fov) {
        field.camera.fov = shot.fov;
        field.camera.updateProjectionMatrix();
      }
    } else {
      // A portrait follows the same actor across compaction. Any free
      // camera gesture creates a shot without a subject and releases it.
      if (shot.duel) trackDuel();
      if (!shot.duel) {
        field.focalTarget = 0;
        const hero = shot.subject;
        field.focalActor = hero?.hp ? hero.id : 0;
        if (field.focalActor) {
          shot.x = hero.x;
          shot.z = hero.z;
        }
      }
      const ease = 1 - Math.exp(-dt * 7);
      x += (shot.x - x) * ease;
      z += (shot.z - z) * ease;
      field.distance += (shot.d - field.distance) * ease;
      field.pitch += (shot.pitch - field.pitch) * ease;
    }
    // A tactical pause keeps its last WebGL image while the cursor moves.
    // Redraw the ranks only if the camera moves or another tick arrives.
    const view = [
      tick,
      x,
      z,
      field.distance,
      field.pitch,
      field.yaw,
      shot.lift,
      field.filming,
      field.focalActor,
    ];
    if (moving || !lastView || view.some((v, i) => v !== lastView[i])) {
      field.pose(x, z, shot.lift ?? 0.23);
      field.draw(feed.view, tick);
      lastView = view;
    }
    if (!field.filming) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      if (!ui.clean) ui.draw(ctx);
    }
    if (prime) return;
    sound.update(feed, tick, field, moving && !s.result);
    requestAnimationFrame(frame);
  } catch (err) {
    fail(err);
  }
}
function controls() {
  $('cinema').onclick = () => cinema(!field.filming);
  $('wide').onclick = overview;
  $('duelFocus').onclick = focusDuel;
  $('pause').onclick = () => {
    if (!begun) sound.cue('start');
    pause(!paused);
  };
  $('menu').onclick = showMenu;
  $('rate').onclick = () => {
    speed = speed === 4 ? 0.5 : speed * 2;
    $('rate').textContent = speed + '×';
  };
  function audioLabel() {
    $('audio').setAttribute('aria-pressed', sound.enabled);
    $('audio').textContent = sound.enabled ? 'Sound on' : 'Sound off';
  }
  audioLabel();
  $('audio').onclick = () => {
    sound.set(!sound.enabled);
    audioLabel();
    try {
      localStorage.setItem('astra.sound', sound.enabled ? 'on' : 'off');
    } catch {
      /* Storage may be disabled. */
    }
  };
  addEventListener('keydown', (e) => {
    if ($('modal').open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'KeyJ' || (field.filming && e.code === 'Escape')) {
      e.preventDefault();
      if (!e.repeat) cinema(!field.filming);
    }
  });
  addEventListener('pointermove', () => {
    if (field.filming) wake();
  });
  addEventListener('pointerdown', wake);
  $('tools').addEventListener('focusin', wake);
  display.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (!field.filming) go(shot.x, shot.z, shot.d * Math.exp(e.deltaY * 0.0015));
    },
    { passive: false },
  );
}
function fail(err) {
  failed = true;
  worker?.terminate();
  $('boot').hidden = false;
  $('load').hidden = true;
  $('phase').textContent = 'Battle stopped. Refresh to retry. ' + err.message;
  console.error(err);
}
async function start() {
  s = createLegions(side);
  heroes = new Map(s.heroes.flat().map((u) => [u.id, u]));
  worker = new Worker(new URL('./runtime/legion-worker.mjs', import.meta.url), { type: 'module' });
  sound = battleSounds(s, openingDuel);
  try {
    if (localStorage.getItem('astra.sound') === 'off') sound.set(false);
  } catch {
    /* Use the page default. */
  }
  feed = new BattleFeed(s);
  stream = legionStream(s, feed, worker, fail, advance, cinematic);
  $('load').value = 1;
  $('phase').textContent = 'Preparing formations and terrain…';
  field = new GrandField($('world'), s);
  commandFov = field.camera.fov;
  await field.init(cinematic);
  $('load').value = 3;
  await stream.ready();
  $('tools').hidden = $('command').hidden = false;
  resize();
  addEventListener('resize', resize);
  controls();
  ui = marshalUI({
    s,
    field,
    feed,
    display,
    project,
    go,
    target: () => shot,
    paused: () => paused,
    ready: () => !begun,
    start: () => pause(false),
    control: stream.control,
    order: stream.order,
    notify: sound.cue,
  });
  fitOverview();
  snap();
  // Build the procedural sample bank during the loading screen. Deferring
  // synthesis to the first pointer event can stall Charge for several ticks.
  // The gesture listener resumes any context blocked by autoplay policy.
  sound.unlock();
  if (cinematic) {
    if (openingDuel) stream.order(s, [], { type: 'duel', slot: 0, rival: 0 });
    ui.charge();
    cinema(true);
    await stream.ready();
    // The opening duel introduces posed archers on the second snapshot.
    // Bind its real geometry and light passes under the loading screen,
    // before the playback clock starts or the announcer enters.
    if (openingDuel) {
      frame(0, true);
      if (failed) return;
      await field.finishOpeningDraw();
    }
  }
  $('load').value = 4;
  // Use the browser's animation clock from the first presentation. An
  // eager draw can be newer than the next callback's vsync timestamp.
  frame(await new Promise(requestAnimationFrame));
  if (failed) return;
  $('boot').hidden = true;
  window.warfront = {
    ready: stream.ready,
    status: (detail = true) => ({
      ...(detail && ui.status()),
      player: side,
      tick: s.tick,
      time: s.time,
      paused,
      speed,
      duel: s.duel,
      powers: s.powers,
      skills: s.skills,
      abilities: s.abilities,
      heroes: s.heroes.map((team) =>
        team.map(({ id, slot, hero, hp, max, x, z, focus, order }) => ({
          id,
          slot,
          hero,
          hp,
          max,
          x,
          z,
          focus,
          order,
        })),
      ),
      commanders: s.commanders.map(({ id, hp, x, z }) => ({ id, hp, x, z })),
      peak: s.nextId - 1,
      alive: s.units.length,
      shots: s.shots.length,
      scores: s.armies.map((a) => a.count),
      losses: s.losses,
      result: s.result,
      camera: field.filming ? 'cinema' : shot === wide ? 'wide' : 'manual',
      center: [x, z],
      distance: field.distance,
      focalActor: field.focalActor,
    }),
  };
}
start().catch(fail);
