// Walker hinges pitch around local X. The exported pivots are pairs
// of (forward, height) in units of hull span, so lateral splay stays intact.
import { bindGait, strideOffset } from './gait.js';
import { infantryBeltSpeed, infantryPalette, infantryPose, suitRig } from './infantry-motion.js';

const tau = 2 * Math.PI;
export function walkerBeltSpeed(kind) {
  if (kind === 5 || kind === 7) return infantryBeltSpeed(kind);
  return kind === 4 ? 0.29 : 0.69;
}

const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const direction = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);

function turn(p, from, to, angle) {
  const f = p[0] - from[0],
    h = p[1] - from[1],
    c = Math.cos(angle),
    s = Math.sin(angle);
  return [to[0] + c * f - s * h, to[1] + s * f + c * h];
}

// Intersect two circles about the planted foot and upper joint. The signed
// area of the bind triangle chooses the correct knee or hock configuration.
function fold(rows, a, b, c, start, end, span) {
  const x = end[0] - start[0],
    y = end[1] - start[1],
    d2 = x * x + y * y;
  const u = distance(a, b),
    v = distance(b, c);
  const t = (u * u - v * v + d2) / (2 * d2);
  const bend = Math.sign((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0]));
  const r = bend * Math.sqrt((u * u) / d2 - t * t);
  if (!Number.isFinite(r)) throw Error('Walker foot exceeds authored joint reach.');
  const mid = [start[0] + t * x - r * y, start[1] + t * y + r * x];
  link(rows, a, start, direction(start, mid) - direction(a, b), span);
  link(rows, b, mid, direction(mid, end) - direction(b, c), span);
}

function link(rows, from, to, angle, span) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  rows.push(
    1,
    0,
    0,
    0,
    0,
    c,
    s,
    span * (to[1] - s * from[0] - c * from[1]),
    0,
    -s,
    c,
    span * (to[0] - c * from[0] + s * from[1]),
  );
}

function biped(rows, j, phase, walking, span, stride) {
  const rise = walking ? -0.019 * Math.cos(phase * 2 - 0.99) : 0.005 * Math.sin(phase);
  const lean = walking ? -0.063 + 0.022 * Math.sin(phase * 2) : 0.018 * Math.sin(phase + 0.32);
  const axle = [j[0][0], j[0][1] + rise];
  const body = (p) => turn(p, j[0], axle, lean);
  link(rows, j[0], axle, lean, span);
  const center = (j[3][0] + j[7][0]) * 0.5;
  for (let i = 0; i < 2; i++) {
    const [base, thigh, heel, foot] = j.slice(4 * i, 4 * i + 4);
    const hip = body(base);
    const step = phase + i * Math.PI,
      reach = Math.cos(step),
      swing = Math.max(0, -Math.sin(step)) ** 2;
    const offset = strideOffset((step / tau) % 1);
    const ankle = walking ? [center + stride * offset, foot[1] + 0.112 * swing] : foot;
    const pitch = walking ? 0.19 * reach + 0.065 * swing - 0.045 : 0;
    const knee = turn(thigh, base, hip, pitch);
    link(rows, base, hip, pitch, span);
    fold(rows, thigh, heel, foot, knee, ankle, span);
    link(rows, foot, ankle, walking ? 0.52 * reach * swing : 0, span);
  }
  // Counter-swing with the opposite leg.
  for (let i = 8; i + 1 < j.length; i += 2) {
    const shoulder = j[i],
      elbow = j[i + 1],
      root = body(shoulder);
    const t = phase + (i === 8 ? 0 : Math.PI);
    const arc = 0.49;
    const pitch = lean + (walking ? -arc * Math.cos(t) : 0.033 * Math.sin(t - 0.55));
    const forearm = pitch + (walking ? 0.12 * Math.sin(t - 0.48) : 0.029 * Math.sin(t - 1.12));
    link(rows, shoulder, root, pitch, span);
    link(rows, elbow, turn(elbow, shoulder, root, pitch), forearm, span);
  }
}

function quadruped(rows, j, phase, walking, span, stride) {
  const rise = walking ? -0.009 * Math.cos(phase * 2 - 1.16) : 0.005 * Math.sin(phase);
  link(rows, [0, 0], [0, rise], 0, span);
  for (let i = 0; i < 4; i++) {
    const [base, knee, foot] = j.slice(3 * i, 3 * i + 3);
    // Stagger the hind pair by two palette frames to roll the load off
    // each diagonal without ever losing the two-point support.
    const t = phase + (i === 1 || i === 2 ? Math.PI : 0) + (i >= 2 ? tau / 16 : 0);
    const reach = Math.cos(t),
      swing = Math.max(0, -Math.sin(t)) ** 2;
    const hip = [base[0], base[1] + rise];
    const offset = strideOffset((t / tau) % 1);
    // Splay the moving stance so the knees stay outside the hips and
    // the long shin blades clear the deck at the end of each stroke.
    const stance = i < 2 ? 0.22 : -0.22;
    const ankle = walking ? [foot[0] + stride * (offset + stance), foot[1] + 0.068 * swing] : foot;
    fold(rows, base, knee, foot, hip, ankle, span);
    link(rows, foot, ankle, walking ? 0.23 * reach * swing : 0, span);
  }
}

export function buildWalk(anchors, kind, span) {
  const T = globalThis.THREE;
  const joints = Array.from({ length: anchors.length / 2 }, (_, i) => anchors.slice(2 * i, 2 * i + 2));
  const steps = 32,
    width = 3 * (1 + joints.length),
    height = 2 * (steps + 1);
  const suit = kind === 5 || kind === 7 ? suitRig(anchors, kind, span) : null;
  const stride = suit?.stride ?? (kind === 4 ? 0.38 : 1.12);
  const rows = [];
  for (const walking of [true, false])
    for (let i = 0; i <= steps; i++) {
      const phase = (tau * (i % steps)) / steps;
      if (kind === 4) quadruped(rows, joints, phase, walking, span, stride);
      else if (suit) infantryPose(rows, suit, (i % steps) / steps, walking);
      else biped(rows, joints, phase, walking, span, stride);
    }
  const pixels = Uint16Array.from(rows, T.DataUtils.toHalfFloat);
  const map = new T.DataTexture(pixels, width, height, T.RGBAFormat, T.HalfFloatType);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return {
    map,
    width,
    height,
    steps,
    stride: stride * span,
    previewCadence: walkerBeltSpeed(kind) / (60 * stride),
    cadence: suit?.cadence ?? (kind === 4 ? 0.069 : 0.097),
    idle: suit?.idle ?? 0.0064,
  };
}

const palettes = new Map();
export function bindWalker(batch, kind) {
  const { geometry, material } = batch;
  if (!palettes.has(kind)) {
    const key = kind === 1 ? 'striderRig' : kind === 4 ? 'oracleRig' : 'infantryRig';
    const span = globalThis.StarfallRoster.lengths[kind];
    const anchors = material.userData[key];
    palettes.set(
      kind,
      key === 'infantryRig'
        ? infantryPalette(suitRig(anchors, kind, span), batch.instanceMatrix.count)
        : buildWalk(anchors, kind, span),
    );
  }
  const weights = geometry.getAttribute('_gaitbone').array;
  geometry.deleteAttribute('_gaitbone');
  const palette = palettes.get(kind);
  bindGait(batch, { ...palette, weights });
  if (palette.step) {
    const gait = geometry.getAttribute('gait');
    batch.step = (id, tick, speed, amount, preview, samples, yaw, x, z, ground, hull) => {
      const row = palette.step(id, tick, speed, preview, samples, yaw, x, z, ground, hull);
      gait.setXYZW(batch.count, row, row, 1, amount);
    };
  }
}
