// The belts stay planted. The two independent lift arms take turns checking
// their grip, and the cameras acquire the next hand just ahead of the cab.
import { bindGait } from './gait.js';

function buildPalette(anchors, span) {
  const T = globalThis.THREE;
  const pivots = Array.from({ length: anchors.length / 3 }, (_, i) =>
    new T.Vector3().fromArray(anchors, 3 * i).multiplyScalar(span),
  );
  const steps = 64,
    width = pivots.length * 3,
    height = 2 * (steps + 1);
  const rows = [], hands = [[], []];
  // The rectangular work lamp is inside each palm, between the thumb
  // hinge and the opposing pair. Cache its path in the same two palettes.
  const sockets = [5, 11].map((k) => {
    const center = pivots[k + 1].clone().lerp(pivots[k + 2], 0.5);
    center.y = pivots[k + 1].y - 0.007 * span;
    center.z += 0.019 * span;
    return center;
  });
  const push = (m) => rows.push(...m.clone().transpose().elements.slice(0, 12));
  const translate = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z);
  function hinge(parent, index, pitch, yaw, roll = 0) {
    const { x, y, z } = pivots[index];
    const spin = new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, 'YXZ'));
    return parent
      .clone()
      .multiply(translate(x, y, z))
      .multiply(spin)
      .multiply(translate(-x, -y, -z));
  }
  const fixed = new T.Matrix4();
  for (const travel of [true, false])
    for (let i = 0; i <= steps; i++) {
      const phase = (2 * Math.PI * (i % steps)) / steps;
      const aim = Math.tanh(1.64 * Math.sin(phase + 0.51));
      const look = Math.tanh(3.1 * Math.sin(phase + 0.95));
      push(fixed);
      const cab = hinge(fixed, 1, 0.023 - 0.028 * Math.cos(2 * phase), aim * (travel ? 0.083 : 0.208));
      push(cab);
      push(cab.clone().multiply(translate(0.005 * look * span, -0.002 * Math.sin(2 * phase) * span, 0)));
      for (const side of [-1, 1]) {
        const k = side < 0 ? 3 : 9;
        const t = phase + (side < 0 ? Math.PI : 0);
        const lift = (0.5 + 0.5 * Math.sin(t)) ** 2;
        const carry = travel ? 0.54 + 0.33 * Math.sin(t) : lift;
        const shoulder = hinge(fixed, k, -0.096 - 0.069 * carry, 0.045 * side, 0.06 * side);
        const arm = hinge(shoulder, k + 1, -0.014 - 0.143 * carry, 0.032 * side);
        const wrist = hinge(arm, k + 2, 0.067 + 0.105 * carry + 0.042 * Math.cos(t), -0.021 * side);
        push(shoulder);
        push(arm);
        push(wrist);
        const hand = side < 0 ? 0 : 1;
        hands[hand].push(sockets[hand].clone().applyMatrix4(wrist));
        // The thumb opposes a staggered pair. Close just after the lift so that
        // the working stroke and release are distinct even in silhouette.
        for (let finger = 0; finger < 3; finger++) {
          const grip = (0.5 + 0.5 * Math.sin(t - 0.35 - finger * 0.19)) ** 3;
          const close = travel ? 0.112 + 0.039 * Math.cos(t) : -0.028 + 0.204 * grip;
          push(hinge(wrist, k + 3 + finger, 0, (finger === 0 ? 1 : -1) * side * close));
        }
      }
    }
  const pixels = Uint16Array.from(rows, T.DataUtils.toHalfFloat);
  const map = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.HalfFloatType);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return { map, width, height, steps, hands };
}

const phaseAt = (id, tick) => (tick / 198 + id * 0.61803398875) % 1;
let palette;
export function workLights(id, tick, speed, hull) {
  const { steps, hands } = palette;
  const t = phaseAt(id, tick) * steps;
  const i = Math.floor(t);
  const j = i + steps + 1;
  return hands.map((path) => {
    const rolling = path[i].clone().lerp(path[i + 1], t - i);
    return path[j].clone().lerp(path[j + 1], t - i).lerp(rolling, speed).applyMatrix4(hull);
  });
}
export function bindForager(batch) {
  const { geometry, material } = batch;
  palette ??= buildPalette(material.userData.foragerRig, globalThis.StarfallRoster.lengths[0]);
  const weights = geometry.getAttribute('_gaitbone').array;
  geometry.deleteAttribute('_gaitbone');
  bindGait(batch, { ...palette, weights });
  const { steps, height } = palette;
  const gait = geometry.getAttribute('gait');
  // Absolute tick and unit identity keep replay seeks deterministic. One clock
  // for both poses avoids a discontinuity when the crawler starts to move.
  batch.step = (id, tick, speed) => {
    const phase = phaseAt(id, tick);
    const row = (phase * steps + 0.5) / height;
    gait.setXYZW(batch.count, row, 0.5 + row, speed, 1);
  };
}
