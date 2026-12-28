import { design, airborne, rigSpan, spans } from '../armada/catalog.js';
import { dolly, lens } from './lens.js';
import { countHull } from './inspection.js';
import { lineup as fleet } from './fleet.js';
import { poseWindow, unitMotion } from './motion.js';
import { Optics } from './optics.js';
import { Hangar } from './hangar.js';
import { Replay, readJson, focus, Tracking, otherFront, formationCenter } from './replay.js';
import { Field } from './scene.js';
import { $, clamp, panels, matchSetup, names, icon, ink } from './panels.js';
import { createSoundscape } from './soundscape.js';

const query = new URLSearchParams(location.search);
const match = query.get('match');
const exhibition = query.get('vanguard') === '1';
const directory =
  match && /^[0-9a-f-]{36}$/.test(match)
    ? '/matches/' + match + '/'
    : exhibition
      ? './tools/vanguard/'
      : './tools/';
const status = (window.starfall = { ready: false });
function fail(error) {
  status.error = error.message;
  $('loading').hidden = false;
  $('progress').textContent = 'Battlefield unavailable. ' + error.message;
  $('loading').querySelector('a').hidden = false;
  console.error(error);
}
async function boot() {
  const [index, story, reel, verified, trails] = await Promise.all(
    [
      'hour_feed.jsonl.idx',
      'story_graph.json',
      'highlight_reel.json',
      'verify_commentary.json',
      'trails.json',
    ].map((n) => readJson(directory + n)),
  );
  const replay = new Replay(directory, index);
  const canvas = $('world'),
    field = new Field(canvas);
  const scenes = trails.scenes ?? [];
  let shot = scenes.length && query.get('reel') === '1' && !query.has('unit') ? 0 : -1;
  const coast = query.get('coast') === '1' && shot < 0 && !query.has('unit') && !query.has('tour');
  const start = match || coast ? 1 : exhibition ? 51 : 45627;
  const valid = (t) => clamp(Math.round(t) || 1, 1, replay.total);
  let tick = shot >= 0 ? scenes[shot] : valid(Number(query.get('tick')) || start);
  let playing = query.has('play') ? query.get('play') === '1' : !query.has('tick');
  let cinema = shot >= 0 || query.get('cam') === 'film';
  let tacticalSpeed = match ? 2 : 0.25;
  const filmRate = 1 / 16;
  let speed = cinema ? filmRate : tacticalSpeed,
    auto = true,
    dual = false,
    busy = false,
    wideFollow = false,
    hover = null,
    selected = null;
  if (story.hdr.ticks !== replay.total || trails.map !== replay.size)
    throw Error('Match data is out of sync.');
  await replay.load(0);
  trails.bases = replay
    .get(1)
    .units.filter((u) => u[1] === 6)
    .map((u) => [u[3] / 100, u[4] / 100]);
  const [, initial] = await Promise.all([field.init(index.map, trails), replay.seek(tick)]);
  let center = focus(initial) || [index.map / 2, index.map / 2],
    frame = initial;
  const primary = new Tracking(),
    secondary = new Tracking();
  primary.reset(center);
  let secondCenter = null;
  let pointer,
    manualBefore,
    dragged,
    dirty = true,
    view = null;
  let sound = null,
    prevTime = performance.now(),
    lastFocus = 0,
    chunk = -1;
  const update = panels(replay, story, reel, verified, seek, (x, z) => {
    center = [x, z];
    manual();
  });
  function cutTo(i) {
    dual = false;
    playing = true;
    if (!cinema) tacticalSpeed = speed;
    cinema = true;
    speed = filmRate;
    seek(scenes[i], i);
  }
  $('playReel').hidden = !scenes.length;
  $('playReel').onclick = () => cutTo(0);
  const speedOptions = [0.0625, 0.125, 0.25, 0.5, 1, 2, 4, 8, 16];
  function controls() {
    $('speed').textContent = speed === 0.0625 ? '¹⁄₁₆×' : speed === 0.125 ? '⅛×' : speed + '×';
    icon('toggle', playing ? 'pause' : 'play');
    $('toggle').setAttribute('aria-label', playing ? 'Pause' : 'Play');
    $('director').setAttribute('aria-pressed', auto && !cinema);
    $('director').querySelector('span').textContent = auto ? 'Director' : wideFollow ? 'Formation' : selected !== null ? 'Follow' : 'Free cam';
    $('cinema').toggleAttribute('data-reel', shot >= 0);
    $('cinema').querySelector('span').textContent = shot >= 0 ? shot + 1 + ' / ' + scenes.length : 'Cinema';
    $('cinema').title = shot >= 0 ? 'End reel (C)' : 'Cinema camera (C)';
    $('cinema').setAttribute('aria-pressed', auto && cinema);
    $('dual').setAttribute('aria-pressed', dual);
    dirty = true;
  }
  function manual() {
    shot = -1;
    auto = false;
    dual = false;
    selected = null;
    wideFollow = false;
    controls();
  }
  function follow() {
    auto = true;
    selected = null;
    wideFollow = false;
    center = primary.reset(focus(frame) || center);
    secondCenter = null;
    field.distance = cinema ? 10.2 : 18;
    // Lift a crowded shot at the cut. Holding pitch through the following
    // pan avoids pumping as units cross the circle or leave the battle.
    let mass = 0;
    if (cinema)
      for (const u of frame.units) {
        if ((u[3] / 100 - center[0]) ** 2 + (u[4] / 100 - center[1]) ** 2 < 61) mass++;
      }
    const clearance = clamp((mass - 17) / 21, 0, 1);
    field.pitch = cinema ? 0.48 + 0.3 * clearance : 0.96;
    field.yaw = cinema ? -0.72 : -0.55;
    if (shot >= 0) {
      // Keep the screen direction consistent between cuts. Alternate between
      // establishing shots and lower views of the same simulated formations.
      field.pitch = [0.55, 0.4, 0.63, 0.43, 0.49][shot] + 0.3 * clearance;
      field.distance = [11, 8.6, 12, 8.35, 10.3][shot];
      field.yaw = [-0.69, -0.94, -0.46, -0.79, -1.01][shot];
    }
    controls();
  }
  function curtain(open) {
    $('recap').hidden = !open;
    $('moments').setAttribute('aria-expanded', open);
  }
  function resize() {
    field.resize();
    if (view && !tour) frameView(view.close);
    const dpr = Math.min(2, devicePixelRatio);
    $('hud').width = innerWidth * dpr;
    $('hud').height = innerHeight * dpr;
    $('hud').getContext('2d').scale(dpr, dpr);
    dirty = true;
  }
  function finish() {
    playing = false;
    const verdict = story.result.winner;
    $('finish').querySelector('h2').textContent =
      verdict === null ? (story.result.terminal ? 'Draw' : 'Time limit reached') : names[verdict] + ' wins';
    $('finish').hidden = false;
    controls();
  }
  function play() {
    if (tick >= replay.total) {
      playing = true;
      seek(1);
      return;
    }
    playing = !playing;
    controls();
  }
  // Serialize seeks. Dragging a slider across an hour should not start
  // hundreds of folds, evict the active range or snap back to a stale result.
  let requested = null;
  async function seek(t, scene = -1) {
    requested = { t: valid(t), scene };
    if (busy) return;
    busy = true;
    curtain(false);
    $('finish').hidden = true;
    try {
      while (requested !== null) {
        const { t: target, scene } = requested;
        requested = null;
        const snapshot = await replay.seek(target);
        if (requested !== null) continue;
        tick = target;
        frame = snapshot;
        shot = scene;
        chunk = replay.chunkAt(tick);
        lastFocus = tick;
        follow();
        if (tick === replay.total) finish();
      }
    } catch (e) {
      fail(e);
    } finally {
      busy = false;
      prevTime = performance.now();
    }
  }
  function chapter(sign) {
    const list = reel.highlights.map((m) => m.t);
    const t = sign === 1 ? list.find((t) => t > tick + 1) : list.reverse().find((t) => t < tick - 1);
    seek(t ?? (sign === 1 ? replay.total : 1));
  }
  function point(e) {
    let id = null,
      best = Infinity;
    for (const [key, u] of field.screen) {
      const d = Math.hypot(e.clientX - u.sx, e.clientY - u.sy);
      if (d < best && d < Math.max(13, (u.span * innerHeight * 0.7) / field.distance)) {
        id = key;
        best = d;
      }
    }
    return id;
  }
  function pan(dx, dy) {
    const r = (field.distance * 0.7) / innerHeight;
    const a = field.yaw;
    const y = dy / Math.sin(field.pitch);
    center = [
      clamp(center[0] - r * (dx * Math.cos(a) + y * Math.sin(a)), 0, replay.size),
      clamp(center[1] + r * (dx * Math.sin(a) - y * Math.cos(a)), 0, replay.size),
    ];
    manual();
  }
  function navigate(e) {
    if (view) return;
    const rect = $('minimap').getBoundingClientRect();
    center = [
      clamp((e.clientX - rect.x) / rect.width, 0, 1) * replay.size,
      clamp((e.clientY - rect.y) / rect.height, 0, 1) * replay.size,
    ];
    manual();
  }
  $('minimap').onpointerdown = (e) => {
    $('minimap').setPointerCapture(e.pointerId);
    navigate(e);
  };
  $('minimap').onpointermove = (e) => {
    if (e.buttons) navigate(e);
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    stopTour();
    if (view) view.push = null;
    canvas.setPointerCapture(e.pointerId);
    pointer = { x: e.clientX, y: e.clientY, orbit: e.button === 2 || e.shiftKey };
    dragged = false;
  };
  canvas.onpointermove = (e) => {
    if (!pointer) {
      const id = point(e);
      if (id !== hover) {
        hover = id;
        dirty = true;
      }
      return;
    }
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (!dragged && Math.abs(dx) + Math.abs(dy) < 4) return;
    dragged = true;
    if (view && pointer.orbit) {
      const scale = viewScale(field.distance);
      shift(-dx * scale, dy * scale);
    } else if (pointer.orbit || view) {
      field.yaw -= dx * 0.008;
      field.pitch = clamp(field.pitch + dy * 0.005, view ? 0.055 : 0.26, 1.47);
      if (!view) manual();
    } else pan(dx, dy);
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    dirty = true;
  };
  canvas.onpointercancel = () => {
    pointer = null;
  };
  canvas.onpointerup = (e) => {
    pointer = null;
    if (view || dual || dragged || e.button !== 0) return;
    const id = point(e);
    manual();
    selected = id;
    wideFollow = id !== null && e.shiftKey;
    if (wideFollow) primary.reset(center);
    if (id !== null && !wideFollow) field.distance = Math.min(field.distance, 10);
    controls();
  };
  // Pixels at the center plane of the model map to world-space distance.
  const viewScale = (distance) => (2 * distance * Math.tan((field.camera.fov * Math.PI) / 360)) / innerHeight;
  function shift(x, y) {
    const radius = view.span * 0.46;
    view.offsetX = clamp(view.offsetX + x, -radius, radius);
    view.offsetY = clamp(view.offsetY + y, -radius, radius);
  }
  canvas.ondblclick = () => {
    if (view) {
      stopTour();
      showcase(view.kind, view.side);
    }
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    stopTour();
    if (view) view.push = null;
    const span = view?.span ?? 0;
    const before = field.distance;
    field.distance = clamp(
      field.distance * Math.exp(e.deltaY * 0.0016),
      view ? 0.53 * span : 2.1,
      view ? 4.4 * span : 56,
    );
    if (view) {
      const delta = viewScale(before - field.distance);
      if (delta > 0) shift((e.clientX - innerWidth / 2) * delta, (innerHeight / 2 - e.clientY) * delta);
      else {
        const remainder = clamp(
          (fit(view.kind) - field.distance) / Math.max(0.001, fit(view.kind) - before),
          0,
          1,
        );
        view.offsetX *= remainder;
        view.offsetY *= remainder;
      }
    }
    dirty = true;
  };
  window.onresize = resize;
  $('scrub').oninput = (e) => seek(Number(e.target.value));
  $('toggle').onclick = play;
  $('speed').onclick = () => {
    shot = -1;
    speed = speedOptions[(speedOptions.indexOf(speed) + 1) % speedOptions.length];
    controls();
  };
  $('back').onclick = () => chapter(-1);
  $('next').onclick = () => chapter(1);
  $('moments').onclick = () => curtain($('recap').hidden);
  $('dismiss').onclick = () => curtain(false);
  $('restart').onclick = () => {
    playing = true;
    seek(1);
  };
  function cameraMode(film) {
    shot = -1;
    if (film !== cinema) {
      if (film) {
        tacticalSpeed = speed;
        speed = filmRate;
      } else speed = tacticalSpeed;
    }
    cinema = film;
    follow();
  }
  $('cinema').onclick = () => cameraMode(!cinema || !auto);
  $('director').onclick = () => {
    if (auto && !cinema) manual();
    else cameraMode(false);
  };
  $('director').title = 'Director (D) · Cinema (C)';
  $('dual').onclick = () => {
    shot = -1;
    dual = !dual;
    follow();
  };
  $('sound').onclick = () => {
    if (sound) {
      sound.dispose();
      sound = null;
    } else sound = createSoundscape();
    icon('sound', sound ? 'on' : 'off');
    $('sound').title = sound ? 'Mute audio' : 'Enable audio';
    $('sound').setAttribute('aria-label', $('sound').title);
  };
  $('fullscreen').onclick = () =>
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  matchSetup(
    () => {
      manualBefore = playing;
      playing = false;
      controls();
    },
    () => {
      playing = manualBefore;
      controls();
    },
  );
  let dock, tour;
  function stopTour() {
    if (!tour) return;
    tour = null;
    $('hangar').classList.remove('tour');
    $('inspect').hidden = $('filmLabel').hidden = true;
  }
  $('inspect').onclick = stopTour;
  function advanceTour(dt) {
    const duration = 3.6;
    tour.time += dt;
    const index = Math.floor(tour.time / duration);
    if (index === fleet.length) {
      stopTour();
      return;
    }
    const [kind, side, name, role] = fleet[index];
    if (index !== tour.index) {
      showcase(kind, side);
      tour.index = index;
      $('filmLabel').firstElementChild.textContent =
        String(index + 1).padStart(2, '0') +
        ' / ' +
        fleet.length +
        '     ' +
        names[side] +
        '     •     ' +
        role;
      $('filmLabel').lastElementChild.textContent = name;
    }
    const t = tour.time / duration - index;
    const aspect = innerWidth / innerHeight;
    const wide = lens(kind, side, aspect, false);
    const detail = lens(kind, side, aspect, true);
    // Alternate reveals with push-ins. A small orbit continues through
    // the eased ends, so we never freeze a cut on a static photograph.
    const reverse = index % 2 === 1;
    const u = reverse ? 1 - t : t;
    const flying = airborne(kind);
    const sign = detail.yaw < 0 ? -1 : 1;
    wide.yaw = sign * (flying ? 2.43 : 1.08);
    if (flying) wide.pitch = 0.39;
    if (aspect > 1.17) wide.distance *= flying ? 0.86 : 0.955;
    const shot = dolly(detail, wide, (u - 0.05) / 0.86);
    shot.yaw += sign * (u - 0.5) * 0.55;
    if (aspect > 1.17 && !flying) shot.lateral -= 0.078;
    applyView(shot);
  }
  function fit(kind) {
    return view.span * lens(kind, view.side, innerWidth / innerHeight, false).distance;
  }
  function applyView(shot) {
    const { span } = view;
    field.pitch = shot.pitch;
    field.yaw = shot.yaw;
    field.distance = shot.distance * span;
    view.offsetX = shot.lateral * span;
    view.offsetY = shot.vertical * span;
  }
  function frameView(close, glide = false) {
    view.close = close;
    $('closeup').setAttribute('aria-pressed', close);
    view.push = null;
    const end = lens(view.kind, view.side, innerWidth / innerHeight, close);
    if (!glide || matchMedia('(prefers-reduced-motion: reduce)').matches) return applyView(end);
    const { span } = view;
    // Take the short arc after a manual orbit, even after multiple turns.
    const arc = field.yaw - end.yaw;
    const start = {
      pitch: field.pitch,
      yaw: end.yaw + Math.atan2(Math.sin(arc), Math.cos(arc)),
      distance: field.distance / span,
      vertical: view.offsetY / span,
      lateral: view.offsetX / span,
    };
    view.push = { start, end, t: 0 };
  }
  function moving(active) {
    view.moving = !$('gait').hidden && active;
    $('gait').setAttribute('aria-pressed', view.moving);
  }
  function freeze(active) {
    view.paused = active;
    if (active) view.push = null;
    icon('freeze', active ? 'play' : 'pause');
    const name = active ? 'Resume pose' : 'Pause pose';
    $('freeze').setAttribute('aria-label', name);
    $('freeze').title = name + ' (P)';
  }
  $('closeup').onclick = () => frameView(!view.close, true);
  $('gait').onclick = () => {
    moving(!view.moving);
    freeze(false);
  };
  $('freeze').onclick = () => freeze(!view.paused);
  const designs = spans.map((_, kind) => fleet.find(([id]) => id === kind));
  function showcase(kind, side, close = false, motion = false) {
    if (!view) {
      dock ??= new Hangar(field);
      dock.enter();
      view = { wasPlaying: playing, pose: [field.distance, field.pitch, field.yaw] };
      playing = false;
      curtain(false);
      $('hangar').hidden = false;
      $('interface').hidden = true;
      $('hud').hidden = true;
    }
    view.kind = kind;
    view.side = side;
    const rig = field.roster[2 * kind + side];
    view.span = rigSpan(rig, kind);
    view.wire = $('wire').getAttribute('aria-pressed') === 'true';
    $('tris').textContent = countHull(rig.parts).toLocaleString('en-US') + ' tris';
    const p = replay.size / 2;
    view.units = [[1, kind, side, p * 100, p * 100, 1, 1, 0]];
    view.offsetX = view.offsetY = 0;
    view.t = 0;
    view.tick = 0;
    $('type').textContent = design(kind,side).name;
    [...$('types').children].forEach((button,i) => {
      const item=design(i,side);
      button.textContent=item.name;
      button.title=item.role;
    });
    $('side').textContent = names[side] + '  ⇄';
    $('side').style.color = ink[side];
    [...$('types').children].forEach((b, i) => b.setAttribute('aria-pressed', i === kind));
    update.showcase(kind, side, frame);
    $('gait').hidden = ![0, 1, 3, 4, 5, 7, 8].includes(kind);
    view.travelTick = view.blend = 0;
    moving(motion);
    freeze(false);
    frameView(close);
    dirty = true;
  }
  for (const [kind, , name, role] of designs) {
    const b = document.createElement('button');
    b.textContent = name;
    b.title = role;
    b.onclick = () => showcase(kind, view.side, view.close, view.moving);
    $('types').append(b);
  }
  $('roster').onclick = () => showcase(9, 0);
  $('wire').onclick = () => {
    view.wire = !view.wire;
    $('wire').setAttribute('aria-pressed', view.wire);
  };
  $('side').onclick = () => showcase(view.kind, 1 - view.side, view.close, view.moving);
  $('exit').onclick = () => {
    stopTour();
    playing = view.wasPlaying;
    [field.distance, field.pitch, field.yaw] = view.pose;
    $('hangar').hidden = true;
    $('interface').hidden = false;
    $('hud').hidden = false;
    $('wire').setAttribute('aria-pressed', false);
    dock.exit();
    view = null;
    controls();
  };
  window.onkeydown = (e) => {
    if (e.defaultPrevented || $('setup').open) return;
    if (e.key === 'Escape') {
      if (view) $('exit').click();
      else if (!$('recap').hidden) curtain(false);
      else {
        dual = false;
        follow();
      }
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (view) {
      if (e.code === 'KeyH' && !e.repeat) $('hangar').hidden = !$('hangar').hidden;
      const action = { KeyW: 'wire', KeyF: 'closeup', KeyG: 'gait', KeyP: 'freeze' }[e.code];
      if (action && !e.repeat && !$(action).hidden) {
        stopTour();
        $(action).click();
      }
      return;
    }
    if (e.code === 'KeyR' && scenes.length) cutTo(0);
    if (e.code === 'Space' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      play();
    }
    if (e.target.tagName === 'INPUT') return;
    if (e.code === 'KeyC') cameraMode(!cinema || !auto);
    if (e.code === 'KeyD') cameraMode(false);
    if (e.code === 'ArrowLeft') seek(tick - 600);
    if (e.code === 'ArrowRight') seek(tick + 600);
    if (e.code === 'KeyH' && !e.repeat) {
      $('interface').hidden = !$('interface').hidden;
      $('hud').hidden = $('interface').hidden;
    }
  };
  let optics,
    triangles = 0;
  function draw() {
    if (view) {
      dock.draw(replay, view);
      triangles = field.renderer.info.render.triangles;
      (optics ??= new Optics()).apply(field.renderer, true);
      return;
    }
    const { camera, renderer } = field;
    if (dual) {
      const w = Math.floor(innerWidth / 2),
        h = innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setScissorTest(true);
      renderer.setViewport(w, 0, w, h);
      renderer.setScissor(w, 0, w, h);
      field.pose(...secondCenter);
      field.draw(replay, tick, null);
      renderer.setViewport(0, 0, w, h);
      renderer.setScissor(0, 0, w, h);
      field.pose(...center);
      field.draw(replay, tick, null);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, innerWidth, h);
      camera.aspect = innerWidth / h;
      camera.updateProjectionMatrix();
    } else {
      field.pose(...center);
      field.draw(replay, tick, selected);
    }
    triangles = renderer.info.render.triangles;
    if (cinema && auto && !dual && field.world.low) (optics ??= new Optics()).apply(renderer);
    update(frame, field, selected, hover, dual, secondCenter);
  }
  function animate(now) {
    const dt = clamp((now - prevTime) / 1000, 0, 0.1);
    prevTime = now;
    if (!busy && !view && playing) {
      const target = Math.min(tick + 60 * speed * dt, replay.total);
      const sample = replay.get(Math.floor(target));
      if (sample) {
        frame = sample;
        tick = target;
        dirty = true;
        const ci = replay.chunkAt(frame.t);
        if (ci !== chunk) {
          chunk = ci;
          replay.load(ci + 1)?.catch(fail);
        }
        if (tick === replay.total) finish();
        else if (shot >= 0 && tick >= scenes[shot] + 18) {
          if (shot + 1 < scenes.length) cutTo(shot + 1);
          else {
            shot = -1;
            playing = false;
            controls();
            curtain(true);
          }
        }
      }
    }
    if (tour) advanceTour(dt);
    if (view) {
      if (view.push) {
        const push = view.push;
        push.t += dt / 0.52;
        applyView(dolly(push.start, push.end, push.t));
        if (push.t >= 1) view.push = null;
      }
      if (!view.paused) {
        view.tick += dt * 60;
        const old = view.blend;
        view.blend = clamp(old + (view.moving ? 1 : -1) * dt * 3, 0, 1);
        view.travelTick += (old + view.blend) * dt * 30;
      }
      dirty = true;
    }
    if (!busy && dirty) {
      dirty = false;
      if (!view) {
        const rethink = frame.t - lastFocus >= 4;
        if (rethink) lastFocus = frame.t;
        if (auto && playing) {
          const crowd = cinema ? 0 : clamp((field.screen.size - 32) / 48, 0, 1);
          center = primary.advance(center, rethink ? focus(frame, primary.target) : null, dt, field.distance, crowd);
          if (cinema) field.yaw += dt * 0.052;
        }
        if (dual) {
          const other = !secondCenter || rethink ? otherFront(frame, center, field.distance) : null;
          if (!secondCenter) secondCenter = secondary.reset(other);
          else if (playing) secondCenter = secondary.advance(secondCenter, other, dt, field.distance);
        } else secondCenter = null;
        if (selected !== null) {
          const u = frame.units.find((u) => u[0] === selected);
          if (u) {
            const samples = poseWindow(replay, tick);
            const { x, z } = unitMotion(u, samples);
            if (wideFollow && playing) center = primary.formation(center, field, selected, samples, dt, speed);
            center = wideFollow ? formationCenter(center, x, z, field) : [x, z];
          } else follow();
        }
      }
      draw();
      if (!status.ready) {
        status.ready = true;
        $('loading').hidden = true;
      }
    }
    sound?.update({
      frame,
      tick,
      center,
      distance: field.distance,
      yaw: field.yaw,
      playing,
      view,
      speed,
      replay,
      selected,
      dual,
      secondCenter,
    });
    requestAnimationFrame(animate);
  }
  status.status = () => ({
    tick: frame.t,
    total: replay.total,
    visible: field.screen.size,
    playing,
    shot,
    speed,
    auto,
    selected,
    wideFollow,
    distance: field.distance,
    dual,
    models: field.roster.length,
    tour: tour?.index,
    kind: view?.kind,
    closeup: view?.close,
    moving: view?.moving,
    frozen: view?.paused,
    center,
    triangles,
  });
  resize();
  follow();
  if (coast) {
    const side = query.get('side') === '1' ? 1 : 0;
    center = trails.bases[side].slice();
    field.pitch = 0.66;
    field.yaw = side ? Math.PI - 0.14 : 0.16;
    field.distance = 11.65;
    manual();
  }
  if (tick === replay.total) finish();
  if (query.get('tour') === '1') {
    tour = { time: 0 };
    $('hangar').classList.add('tour');
    $('inspect').hidden = $('filmLabel').hidden = false;
    advanceTour(0);
  } else if (query.has('unit'))
    showcase(
      clamp(Math.round(Number(query.get('unit'))) || 0, 0, designs.length-1),
      query.get('side') === '1' ? 1 : 0,
      query.get('close') === '1',
      query.get('move') === '1',
    );
  if (view && !tour && query.get('wire') === '1') $('wire').click();
  // A director cut can cross the map in one frame. r147 compile() skips
  // buffer uploads and custom depth programs. Visit both home districts
  // behind the loading screen before starting the replay clock.
  if (!view && auto && !field.world.low) {
    for (const base of trails.bases) {
      field.pose(...base);
      field.draw(replay, tick, null);
    }
  }
  prevTime = performance.now();
  requestAnimationFrame(animate);
}
boot().catch(fail);
