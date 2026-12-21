import { clamp01, ease, offsetFor } from './locomotion.js';

const T = globalThis.THREE;
const point = () => new T.Vector3();

// The authored groups share a pivot across dozens of welded meshes. Keep
// that identity when detail changes. A near-only trim piece may add a bone.
function collect(layers, groups, span, tier) {
  for (const geo of layers) {
    if (!geo) continue;
    const { joint, position } = geo.attributes;
    const a = joint.array;
    for (let i = 0; i < joint.count;) {
      const first = i,
        j = i * 4;
      const x = a[j],
        y = a[j + 1],
        z = a[j + 2],
        tag = a[j + 3];
      do i++;
      while (
        i < joint.count &&
        a[4 * i] === x &&
        a[4 * i + 1] === y &&
        a[4 * i + 2] === z &&
        a[4 * i + 3] === tag
      );
      const pivot = point().set(x, y, z);
      let group = groups.find(
        (g) =>
          g.tag === tag &&
          (!tag || g.pivot.distanceToSquared(pivot) < (g.tier === tier ? 1e-12 : (0.018 * span) ** 2)),
      );
      if (!group) {
        group = { pivot, tag, runs: [], tier, bounds: new T.Box3() };
        groups.push(group);
      }
      group.runs.push({ first, end: i, joint, position, tier });
      if (tag && tier === group.tier) {
        const p = point();
        for (let k = first; k < i; k++) group.bounds.expandByPoint(p.fromBufferAttribute(position, k));
      }
    }
  }
}

function bind(group, skin) {
  const p = point();
  for (const { position, joint, first, end } of group.runs) {
    for (let i = first; i < end; i++) {
      p.fromBufferAttribute(position, i);
      skin(p, joint, i);
    }
  }
}

// Compute the planted patch from the actual sole or talons. A second ring
// through the limb supplies its bend direction without assuming human knees.
function section(group, y, radius) {
  const result = point();
  let weight = 0;
  const p = point();
  for (const { position, first, end, tier } of group.runs) {
    if (tier !== group.tier) continue;
    for (let i = first; i < end; i++) {
      const w = 1 - Math.abs(position.getY(i) - y) / radius;
      if (w <= 0) continue;
      result.addScaledVector(p.fromBufferAttribute(position, i), w);
      weight += w;
    }
  }
  if (weight) result.divideScalar(weight);
  else group.bounds.getCenter(result);
  result.y = y;
  return result;
}

function leg(unit, g, add) {
  const { kind, faction, span } = unit;
  const hip = g.pivot;
  const bottom = g.bounds.min.y;
  const length = hip.y - bottom;
  const pad = Math.min(0.052 * span, Math.max(0.033 * span, length * 0.135));
  const foot = section(g, bottom, pad);
  const ankle = foot.clone();
  ankle.y += pad;
  const spider = !faction && (kind === 4 || kind === 8);
  const knee = section(g, bottom + length * (spider ? 0.92 : 0.55), length * 0.12);
  if (spider) {
    knee.lerpVectors(hip, ankle, 0.49);
    knee.y = hip.y + length * 0.19;
  }
  const axis = ankle.clone().sub(hip).normalize();
  const pole = knee.clone().sub(hip);
  pole.addScaledVector(axis, -axis.dot(pole));
  const side = Math.sign(foot.x) || 1;
  const bend = (faction === 1 || spider || kind === 1 ? 0.114 : 0.095) * span;
  if (pole.length() < bend) {
    // A nearly straight limb otherwise changes its bend plane as the hip
    // passes overhead. Put the pole on the leading knee or rear hock.
    const forward = faction === 1 && hip.z < 0 ? -1 : 1;
    if (pole.length() < 0.035 * span) pole.set(side * 0.37, 0, forward);
    if (spider || (faction === 1 && kind === 8)) pole.set(side * 0.5, 1, forward * 0.29);
    pole.addScaledVector(axis, -axis.dot(pole)).normalize();
    knee.lerpVectors(hip, ankle, 0.5).addScaledVector(pole, bend);
  }
  pole.normalize();
  const upper = add(),
    lower = add(),
    sole = add();
  const width = faction === 0 ? 0.11 : 0.26;
  const claw = faction === 1 && kind === 8 ? 0.034 * span : 0;
  const diff = point();
  const upperEnd = knee.clone().sub(hip).dot(axis);
  bind(g, (p, joint, i) => {
    if (p.y <= ankle.y) return joint.setXYZ(i, sole, 0, 0);
    const w = diff.subVectors(p, hip).dot(axis) - upperEnd;
    const k = ease(clamp01(0.5 + w / (width * length)));
    // Wide claws and long heels must turn with the sole or the outer
    // edges cut through the floor as the shin pitches past the ankle.
    const reach = Math.min(length * 0.53, Math.hypot(p.x - ankle.x, p.z - ankle.z));
    const shoe = ease(
      clamp01(1 - (p.y - ankle.y - claw) / Math.max(length * 0.14, 0.036 * span, reach * 0.73)),
    );
    if (shoe > 0) joint.setXYZ(i, k > 0.5 ? lower : upper, sole, shoe);
    else if (k >= 1) joint.setXYZ(i, lower, 0, 0);
    else joint.setXYZ(i, upper, lower, k);
  });
  return {
    tag: g.tag,
    hip,
    knee,
    ankle,
    foot,
    pole,
    side,
    upper,
    lower,
    sole,
    reach: hip.distanceTo(knee),
    shin: ankle.distanceTo(knee),
    offset: offsetFor(unit, g),
    contact: point(),
    target: point(),
    age: 1,
  };
}

function usesFeet(unit, tag) {
  if (unit.air) return false;
  if (tag === 3 || tag === 4) return true;
  // Pruner bears weight on both foreclaws. Castanet balances on a third
  // rear leg authored in the right-arm group.
  return unit.faction === 1 && (unit.kind === 3 || unit.kind === 4) && (tag === 5 || tag === 6);
}

function movingHull(unit, g, add, parts, pads) {
  const { faction, kind, span } = unit;
  // Extend the living spine through the tail. The aft stations share a
  // smooth bend so the shell, spines and fins never separate in a turn.
  if (faction === 1 && (kind === 9 || kind === 13)) {
    const chain = [0];
    for (let j = 1; j <= 4; j++) {
      const index = add();
      chain.push(index);
      parts.push({
        index,
        tag: 'spine',
        segment: j,
        pivot: point().set(0, 0.15 * span, span * (0.3 - j * 0.16)),
      });
    }
    bind(g, (p, joint, i) => {
      const f = 4 * clamp01((0.14 - p.z / span) / 0.64);
      const j = Math.min(3, Math.floor(f));
      joint.setXYZ(i, chain[j], chain[j + 1], f - j);
    });
    return chain;
  }
  const jet = faction === 0 && (kind === 2 || kind === 7);
  const fold = faction === 2 && (kind === 2 || kind === 7 || kind === 13 || kind === 12);
  if (jet || fold) {
    const wings = [-1, 1].map((side) => {
      const index = add();
      const hinge = jet ? 0.21 : kind === 12 ? 0.135 : 0.061;
      const level = jet ? 0.098 : kind === 13 ? 0.32 : 0.37;
      parts.push({
        index,
        tag: jet ? 'elevon' : 'vane',
        side,
        pivot: point().set(side * hinge * span, level * span, 0),
      });
      return index;
    });
    bind(g, (p, joint, i) => {
      const x = Math.abs(p.x) / span,
        z = p.z / span;
      const mix = jet
        ? ease(clamp01((x - 0.2) / 0.076)) * ease(clamp01((-z + 0.07) / 0.14))
        : ease(clamp01((x - (kind === 12 ? 0.115 : 0.037)) / 0.092));
      joint.setXYZ(i, 0, wings[p.x > 0 ? 1 : 0], mix);
    });
    return;
  }
  // The low bellies of crouching creatures can bottom out under load.
  // Keep only the lowest sample of each patch, from either detail tier.
  const low = new Map();
  bind(g, (p, joint, i) => {
    joint.setXYZ(i, 0, 0, 0);
    if (unit.air || faction !== 1 || p.y > span * 0.18) return;
    const cell = Math.floor((p.x * 16) / span) * 32 + Math.floor((p.z * 16) / span);
    const pad = low.get(cell);
    if (!pad) low.set(cell, p.clone());
    else if (p.y < pad.y) pad.copy(p);
  });
  pads.push(...low.values());
}

export function skeleton(unit, near, far) {
  const groups = [],
    legs = [],
    parts = [],
    pads = [],
    bones = [new T.Matrix4()];
  const add = () => bones.push(new T.Matrix4()) - 1;
  collect(near.layers, groups, unit.span, 0);
  collect(far.layers, groups, unit.span, 1);
  const hull = groups.find((g) => !g.tag);
  const spine = hull && movingHull(unit, hull, add, parts, pads);
  for (const group of groups) {
    const { tag, pivot, bounds } = group;
    if (!tag) continue;
    if (usesFeet(unit, tag)) {
      legs.push(leg(unit, group, add));
      continue;
    }
    const index = add();
    const part = { tag, index, pivot, side: Math.sign(pivot.x) || 1 };
    if (spine) {
      const f = 4 * clamp01((0.14 - pivot.z / unit.span) / 0.64);
      const station = Math.min(3, Math.floor(f));
      part.parent = [spine[station], spine[station + 1], f - station];
    }
    parts.push(part);
    if (tag === 9 || (unit.air && (tag === 1 || tag === 2))) {
      const tip = (part.tip = add());
      const distal = Math.max(pivot.distanceTo(bounds.min), pivot.distanceTo(bounds.max));
      part.hinge = bounds.getCenter(point()).lerp(pivot, 0.07);
      bind(group, (p, joint, i) =>
        joint.setXYZ(i, index, tip, ease(clamp01((p.distanceTo(pivot) / distal - 0.22) / 0.51))),
      );
    } else bind(group, (_, joint, i) => joint.setXYZ(i, index, 0, 0));
  }
  return { legs, parts, pads, bones };
}
