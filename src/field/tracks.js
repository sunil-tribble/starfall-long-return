import { unitMotion } from './motion.js';

// Anchor the phase at each recorded tile. A seek can enter on any sample,
// including the first in a block where no earlier odometer is available.
export function trackTravel(u, samples, x, z, yaw, previewTick = null) {
  if (previewTick !== null) return { distance: previewTick * 0.0025, correction: 0, fraction: 0, turn: 0 };
  const [id, , side, a, b] = u;
  const next = samples.rows[10]?.live.get(id) ?? u;
  const home = side ? -Math.SQRT1_2 : Math.SQRT1_2;
  const anchor = ((a + b) * home) / 100;
  const dx = (next[3] - a) / 100,
    dz = (next[4] - b) / 100;
  const turn = yaw - (side ? Math.PI : 0) - Math.PI * 0.25;
  if (!dx && !dz) return { distance: anchor, correction: 0, fraction: 0, turn };
  const mid = unitMotion(u, { rows: samples.rows, alpha: 0.5 }, true);
  const direction = Math.sign(dx * Math.sin(mid.yaw) + dz * Math.cos(mid.yaw)) || 1;
  const left = Math.hypot(x - a / 100, z - b / 100);
  const right = Math.hypot(next[3] / 100 - x, next[4] / 100 - z);
  const fraction = left / (left + right);
  const travel =
    direction *
    (Math.hypot(mid.x - a / 100, mid.z - b / 100) + Math.hypot(next[3] / 100 - mid.x, next[4] / 100 - mid.z));
  return { distance: anchor + travel * fraction, correction: (dx + dz) * home - travel, fraction, turn };
}

// Every tracked material in a roster slot uses the same surface-state
// buffer. Share the motion texture too, including the welded shadow pass.
const palettes = new WeakMap();

function trackPalette(batch, scale) {
  const T = globalThis.THREE;
  const [reach, radius, pitch, halfWidth] = batch.material.userData.trackRig;
  const { _track } = batch.geometry.attributes;
  const values = new Set();
  for (let i = 0; i < _track.count; i++) values.add(_track.getZ(i));
  const links = [...values]
    .filter((v) => v < 0)
    .map((v) => -v)
    .sort((a, b) => a - b);
  const wheels = [...values].filter((v) => v > 0).sort((a, b) => a - b);
  const width = 2 * (links.length + wheels.length);
  const height = batch.instanceMatrix.count;
  const pixels = new Float32Array(width * height * 4);
  const map = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.FloatType);
  const straight = 2 * reach,
    flight = straight + Math.PI * radius;
  // The two straights meet tangent semicircles. Cache the authored
  // origins once, leaving only the displaced frame to solve on a seek.
  function frame(t, out) {
    const d = t - 2 * flight * Math.floor(t / (2 * flight));
    const flip = d >= flight;
    const u = flip ? d - flight : d;
    const a = Math.max(0, (u - straight) / radius);
    const sign = flip ? -1 : 1;
    out[0] = sign * (Math.min(u, straight) - reach + radius * Math.sin(a));
    out[1] = -sign * radius * Math.cos(a);
    out[2] = a + (flip ? Math.PI : 0);
    return out;
  }
  const origins = links.map((t) => frame(t, []));
  const target = [0, 0, 0];
  const wrap = (x, period) => x - period * Math.floor(x / period + 0.5);
  let previous, current, count;
  function row(travel, samples) {
    const key = samples ?? travel;
    if (current !== key) {
      current = key;
      previous = null;
      count = 0;
      map.needsUpdate = true;
    }
    // The color row may be reused immediately by the next shadow-only
    // unit. Both passes retain this independent palette coordinate.
    if (previous !== travel) {
      previous = travel;
      let k = count++ * width * 4;
      const { distance, turn, correction, fraction } = travel;
      for (let side = -1; side <= 1; side += 2) {
        const base = distance / scale - side * halfWidth * turn;
        const shift = wrap(base + fraction * wrap(correction / scale, pitch), pitch);
        for (let i = 0; i < links.length; i++) {
          const from = origins[i];
          frame(links[i] - shift, target);
          const angle = target[2] - from[2];
          pixels[k++] = Math.cos(angle);
          pixels[k++] = Math.sin(angle);
          pixels[k++] = target[0] - from[0];
          pixels[k++] = target[1] - from[1];
        }
        for (const r of wheels) {
          const angle = -(base + fraction * wrap(correction / scale, 2 * Math.PI * r)) / r;
          pixels[k++] = Math.cos(angle);
          pixels[k++] = Math.sin(angle);
          k += 2;
        }
      }
    }
    return (count - 0.5) / height;
  }
  // Shoes are centered on half pitches. Wheel radii identify the other
  // columns without adding a vertex attribute or changing the weld key.
  const wheel = wheels
    .slice(1)
    .map((r, i) => ' + step(' + (r + wheels[i]) / 2 + ', _track.z)')
    .join('');
  const column = '_track.z < 0. ? floor(-_track.z / ' + pitch + ') : ' + links.length + '.' + wheel;
  return { map, row, width, column };
}

function roll(material, palette, scale) {
  const compile = material.onBeforeCompile.bind(material);
  const { column, width, map } = palette;
  const key = material.customProgramCacheKey() + '-tracks-' + column + '-' + width;
  material.customProgramCacheKey = () => key;
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer);
    shader.uniforms.trackPoses = { value: map };
    shader.uniforms.trackScale = { value: scale };
    shader.vertexShader =
      'attribute vec3 _track; attribute vec4 gait; uniform sampler2D trackPoses; uniform float trackScale;\n' +
      shader.vertexShader
        .replace(
          'void main() {',
          `void main() {
        mat2 spin=mat2(1.);
        vec2 shift=vec2(0.);
        if (_track.z!=0.) {
          float column=${column};
          float x=(column+.5)/${width}. + .5*step(0.,position.x);
          vec4 pose=texture2D(trackPoses,vec2(x,gait.w));
          spin=mat2(pose.x,pose.y,-pose.y,pose.x);
          shift=pose.zw;
        }
      `,
        )
        .replace(
          '#include <beginnormal_vertex>',
          '#include <beginnormal_vertex>\nobjectNormal.zy=spin*objectNormal.zy;',
        )
        .replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvec2 arm=position.zy-_track.xy; transformed.zy+=spin*arm-arm+trackScale*shift;',
        );
  };
}

export function bindTracks(batch, kind, span) {
  const T = globalThis.THREE;
  const scale = span / batch.material.userData.trackRig[4];
  const slot = batch.geometry.attributes.surfaceState ?? batch.geometry;
  if (!palettes.has(slot)) palettes.set(slot, trackPalette(batch, scale));
  const palette = palettes.get(slot);
  // Convert the authored lever arms to pivots in the normalized mesh. A
  // tactical detail level can now contract the corners without pulling the
  // two sides of a hard edge apart as they turn.
  const { position, _track } = batch.geometry.attributes;
  for (let vertex = 0; vertex < _track.count; vertex++) {
    if (!_track.getZ(vertex)) continue;
    _track.setXY(
      vertex,
      position.getZ(vertex) - _track.getX(vertex) * scale,
      position.getY(vertex) - _track.getY(vertex) * scale,
    );
  }
  const gait = new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count * 4), 4);
  batch.geometry.setAttribute('gait', gait.setUsage(T.DynamicDrawUsage));
  batch.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  roll(batch.material, palette, scale);
  roll(batch.customDepthMaterial, palette, scale);
  batch.step = (id, tick, speed, amount, travel, samples) => {
    gait.setXYZW(
      batch.count,
      travel.distance / scale,
      travel.correction / scale,
      travel.fraction,
      palette.row(travel, samples),
    );
  };
}
