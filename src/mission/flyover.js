import { height as ground } from '../field/terrain.js';
const T = globalThis.THREE;
const $ = (id) => document.getElementById(id);
const clip = (n, a, b) => Math.max(a, Math.min(n, b));
const vec = (a, b, p) => new T.Vector3(...a).lerp(new T.Vector3(...b), p);

// Each rail lives in the same terrain coordinates as the combat camera.
// Separate camera and target tracks let foreground objects move against the skyline.
const tracks = [
  ['Over the viaduct', 14, [-12, 14.8, 60], [-8, 17.6, 32], [-2, 12, 50], [6, 10, 11], 48],
  ['The western spillway', 11, [7.3, 5.3, 47.6], [3.9, 4, 44.8], [1.8, 2.46, 39], [1.8, 4.1, 39], 57],
  ['Lantern Quay', 14, [5.87, 1.28, 49.9], [6.4, 1.32, 43.2], [7.21, 1.57, 43.3], [8.31, 1.59, 37.6], 51],
  ['The last orchard', 12, null, null, null, null, 39],
  ['Caretakers', 10, null, null, null, null, 43],
  ['Ember station', 12, [14.9, 2.97, 57.7], [7.31, 1.85, 57.66], [11, 1.08, 53], [11, 1.18, 53], 39],
  ['The high gardens', 15, [16, 8.1, 40], [31, 14.5, 11], [6, 9, -9], [40, 14.2, -12], 54],
  ['Harbor Line', 11, null, null, null, null, 44],
  ['Across the divide', 13, [55, 23, 29], [45, 14, 40], [10, 9, 33], [-8, 10, 37], 47],
];

const starts = tracks.map((_, i) => tracks.slice(0, i).reduce((t, shot) => t + shot[1], 0));
export function flyover(field, allowed, onChange, audio, canHear) {
  const { camera } = field,
    panel = $('airspace');
  let saved,
    index = 0,
    seconds = 0,
    held = false,
    duration,
    running = false,
    sound = false;
  let yaw = 0,
    tilt = 0,
    zoom = 1,
    pointer,
    forecast = null,
    subject = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function shot(n) {
    yaw = tilt = 0;
    zoom = 1;
    if (subject) {
      subject.cycle(n);
      return;
    }
    index = (n + tracks.length) % tracks.length;
    seconds = 0;
    duration = tracks[index][1];
    $('district').textContent = tracks[index][0];
    $('leg').textContent = '0' + (index + 1) + '   /   0' + tracks.length;
    season();
  }
  function season() {
    const rain = forecast ?? (index === 2 || index === 4 || field.world.baseline.rain === 1);
    field.world.weather.rain = rain ? 1 : 0;
    field.world.weather.darkness = rain ? 1 : forecast === null && index === 7 ? 0.51 : 0;
    $('rainfall').textContent = rain ? 'Clear skies' : 'Bring rain';
    $('rainfall').setAttribute('aria-pressed', String(rain));
  }
  function soundOn(enabled) {
    sound = enabled;
    audio(enabled);
    $('flightAudio').textContent = enabled ? 'Mute' : 'Sound on';
  }
  function freeze(v) {
    held = v;
    $('hold').textContent = v ? 'Play' : 'Pause';
  }
  function enter(n = 0, autoplay = false, follow = null) {
    if (!allowed() || running) return;
    running = true;
    saved = { distance: field.distance, pitch: field.pitch, yaw: field.yaw, fov: camera.fov };
    panel.hidden = false;
    panel.classList.remove('clean');
    forecast = null;
    subject = follow;
    $('rainfall').hidden = !!subject;
    $('flightAudio').hidden = !!subject;
    panel.setAttribute('aria-label', subject ? 'Unit camera' : 'City flyover');
    index = 0;
    shot(clip(Math.trunc(n), 0, tracks.length - 1));
    freeze(subject ? subject.paused : reduced);
    onChange(true);
    if (!subject) soundOn(!autoplay && canHear());
  }
  function exit() {
    if (!running) return;
    running = false;
    pointer = null;
    if (!subject) soundOn(false);
    subject = null;
    field.unitView = null;
    panel.hidden = true;
    restore();
    onChange(false);
  }
  function restore() {
    if (saved) {
      field.distance = saved.distance;
      field.pitch = saved.pitch;
      field.yaw = saved.yaw;
      camera.fov = saved.fov;
      saved = undefined;
    } else camera.fov = 38;
    camera.updateProjectionMatrix();
    field.world.restore();
  }
  function followUnit(tick, dt) {
    const result = subject.frame(tick, dt, yaw, tilt, zoom);
    if (!result) return exit();
    if ($('district').textContent !== result.name) $('district').textContent = result.name;
    if ($('leg').textContent !== result.caption) $('leg').textContent = result.caption;
    $('reading').style.transform = 'scaleX(' + result.integrity + ')';
  }
  function frame(dt) {
    if (!held) {
      seconds += dt;
      if (seconds >= duration) shot(index + 1);
    }
    const p = seconds / duration;
    // Harbor Line returns to the opening train pass for a close tracking shot.
    const t = seconds + (index === 7 ? 0 : starts[index]);
    const [, , start, end, look, finish, fov] = tracks[index];
    let eye, target;
    if (index === 7) {
      const { position, forward, right } = field.world.layers.express.focus(t);
      target = position.clone().addScaledVector(forward, -0.85);
      target.y += 0.53;
      eye = position
        .clone()
        .addScaledVector(forward, 5.1 - 3.6 * p)
        .addScaledVector(right, -2.9 - 3.8 * p);
      eye.y += 0.92 + 2.2 * p;
    } else if (index === 3 || index === 4) {
      const orchard = index === 3;
      target = field.world.layers.life.focus(t, orchard);
      target.y += orchard ? 0.57 : 0.47;
      const angle = orchard ? -0.44 + 1.23 * p : -0.64 + 1.51 * p;
      const span = (orchard ? 4.62 - 1.36 * p : 3.9 - 1.52 * p) * (camera.aspect < 1 ? 1.36 : 1);
      eye = new T.Vector3(target.x + span * Math.sin(angle), 0, target.z + span * Math.cos(angle));
      eye.y = Math.max(target.y + 0.27, ground(eye.x, eye.z) + (orchard ? 0.89 : 1.22));
    } else {
      eye = vec(start, end, p);
      target = vec(look, finish, p);
      // Pan toward the bend on narrower screens as the train clears the falls.
      if (index === 0) target.x -= 7 * p * clip(1.5 - camera.aspect, 0, 1);
      else if (index <= 5) {
        // Street shots cross different ridges in each chapter. Grade both ends.
        eye.y += ground(eye.x, eye.z);
        target.y += ground(target.x, target.z);
      }
    }
    if (yaw || tilt || zoom !== 1) {
      const sph = new T.Spherical().setFromVector3(eye.sub(target));
      sph.radius *= zoom;
      sph.theta += yaw;
      sph.phi = clip(sph.phi + tilt, 0.06, Math.PI - 0.08);
      eye.setFromSpherical(sph).add(target);
    }
    eye.y = Math.max(ground(eye.x, eye.z) + 0.48, eye.y);
    camera.fov = fov;
    camera.updateProjectionMatrix();
    field.distance = eye.distanceTo(target);
    field.pitch = Math.atan2(eye.y - target.y, Math.hypot(eye.x - target.x, eye.z - target.z));
    field.pose(target.x, target.z, true);
    field.center.copy(target);
    field.key.target.position.copy(target);
    field.key.position.set(-34, 22, -14).add(target);
    camera.position.copy(eye);
    camera.lookAt(target);
    camera.rotateZ((!start ? 0.036 : 0.009) * Math.sin(0.29 * t));
    camera.updateMatrixWorld();
    field.world.frame('tour', t);
    $('reading').style.transform = 'scaleX(' + p + ')';
  }
  $('explore').onclick = () => enter();
  $('land').onclick = exit;
  $('previousFlight').onclick = () => shot(index - 1);
  $('nextFlight').onclick = () => shot(index + 1);
  $('hold').onclick = () => {
    freeze(!held);
    if (subject) subject.paused = held;
  };
  $('flightAudio').onclick = () => soundOn(!sound);
  $('rainfall').onclick = () => {
    forecast = !field.world.weather.rain;
    season();
  };
  $('hideFlight').onclick = () => panel.classList.toggle('clean');
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (!running) {
        if (event.code === 'KeyV' && allowed() && !event.repeat) {
          event.preventDefault();
          event.stopImmediatePropagation();
          enter();
        }
        return;
      }
      const action = {
        Escape: exit,
        KeyV: exit,
        KeyU: subject && exit,
        ArrowLeft: $('previousFlight').onclick,
        ArrowRight: $('nextFlight').onclick,
        KeyH: $('hideFlight').onclick,
        Space: $('hold').onclick,
        KeyR: !subject && $('rainfall').onclick,
        KeyM: !subject && $('flightAudio').onclick,
      }[event.code];
      if (!action) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat) action();
    },
    true,
  );
  panel.onpointerdown = (e) => {
    if (e.target.closest('button')) return;
    pointer = { x: e.clientX, y: e.clientY, yaw, tilt };
    panel.setPointerCapture(e.pointerId);
  };
  panel.onpointermove = (e) => {
    if (!pointer) return;
    yaw = pointer.yaw + (pointer.x - e.clientX) * 0.006;
    tilt = pointer.tilt + (pointer.y - e.clientY) * 0.006;
  };
  panel.onpointerup = (e) => {
    if (pointer && Math.hypot(pointer.x - e.clientX, pointer.y - e.clientY) < 5)
      panel.classList.remove('clean');
    pointer = null;
  };
  panel.onpointercancel = () => (pointer = null);
  panel.onwheel = (e) => {
    e.preventDefault();
    zoom = clip(zoom * Math.exp(0.001 * e.deltaY), subject ? 0.48 : 0.22, 3.5);
  };
  return {
    get active() {
      return running;
    },
    get following() {
      return !!subject;
    },
    followUnit,
    enter,
    exit,
    restore,
    frame,
    status() {
      if (subject) return { unit: subject.id, held };
      return running ? { index, seconds, held, sound } : null;
    },
  };
}
