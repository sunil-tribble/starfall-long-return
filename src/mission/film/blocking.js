import { suit } from './crew.js';
import { crewInstance } from './crew-assets.js';
import { page, paperBoat } from './keepsakes.js';
import { terminal, recorder } from './instruments.js';
import { bridge, worktop, shore, rushes, jetty } from './quay.js';
import { ring } from './orrery.js';

const { PI, sin, cos } = Math;

export function blocking(stage) {
  const { put } = stage;
  function town() {
    put('quay', shore).tide(stage.t);
  }
  function harbor(climate, sunX = -0.38) {
    stage.air(climate, true, sunX);
    town();
  }
  function pier(x = 0, y = 0.21, z = 0, size = 1, yaw = 0) {
    put('deck', jetty, x, y, z, size, yaw);
  }
  function desk(sky) {
    if (sky) {
      stage.air(sky, false);
      town();
    }
    put('window', bridge, 0, -0.9, 0);
    put('desk', worktop);
  }
  function letter(id, x = 0, z = 0, scale = 1, yaw = 0, y = 0.014, pitch = -PI / 2, roll = 0) {
    return put(id, () => page(id), x, y, z, scale, yaw, pitch, roll);
  }
  function crew(role, x, y, z, yaw, turn, nod, reach, lean = 0, scale = 1, roll = 0) {
    const actor = put(role, () => suit(stage, role), x, y, z, scale, yaw, 0, roll);
    actor.act(stage.t, turn, nod, reach, lean);
    return actor;
  }
  // The authored Blender people are used as actual staged extras, rather than
  // a dormant model library.  They share the live shot clock and same ground
  // placement contract as hero suits, so an establishing crowd remains alive
  // without adding a separate playback system.
  function authored(id, name, x, y, z, scale = 1, yaw = 0, turn = 0, nod = 0, reach = 0, lean = 0, roll = 0) {
    if (!stage.crewAssets) return null;
    const actor = put(id, () => crewInstance(stage.crewAssets, name), x, y, z, scale, yaw, 0, roll);
    actor.act(stage.t, turn, nod, reach, lean);
    return actor;
  }
  function screen(mode, x, y, z, scale = 1, yaw = 0, pitch = 0, roll = 0) {
    put(mode, () => terminal(stage, mode), x, y, z, scale, yaw, pitch, roll).read(stage.t, stage.q);
  }
  function reel(green, ...pose) {
    put(green ? 'greenReel' : 'reel', () => recorder(stage, green), ...pose).play(stage.t);
  }
  function seaLevel(x = 0, z = 0, t = stage.t) {
    return (
      0.052 * sin(0.97 * x + 0.53 * z + t * 1.28) +
      0.029 * sin(-0.74 * x + 1.24 * z + t * 1.7) +
      0.018 * cos(1.92 * x + 0.92 * z - t * 2.03)
    );
  }
  function boat(x, z, yaw, scale = 1) {
    // Use the actual gradient under the keel. Pitch and roll change as
    // the bow crosses the crest instead of cycling with the camera.
    const y = seaLevel(x, z);
    const forward = (seaLevel(x + 0.13 * sin(yaw), z + 0.13 * cos(yaw)) - y) / 0.13;
    const across = (seaLevel(x + 0.13 * cos(yaw), z - 0.13 * sin(yaw)) - y) / 0.13;
    stage.keel.set(x, z, yaw, scale);
    put('card', paperBoat, x, y + 0.003 * scale, z, scale, yaw, -forward, across);
  }
  function reeds() {
    put('plants', rushes, 0, seaLevel() * 0.73, 0, 1, 0, 0.03 * sin(stage.t));
  }
  function orbit(
    tint = [0.25, 0.51, 0.83],
    sun = [-0.41, 0.16, -1],
    axis = [-0.12, -0.91, -0.36],
    climate = {},
  ) {
    stage.expose(stage.t, axis, 0.724, sun, tint, [0.018, 0.21, 0.31], climate);
  }
  function engine(...pose) {
    put('engine', () => ring(stage, true), ...pose).roll(stage.t, stage.q);
  }
  function nacre(...pose) {
    put('nacre', ring, ...pose).roll(stage.t, 0.61);
  }
  return {
    town,
    harbor,
    pier,
    desk,
    letter,
    crew,
    authored,
    screen,
    reel,
    seaLevel,
    boat,
    reeds,
    orbit,
    engine,
    nacre,
  };
}
