// Painted castings in the ranks. A machine brings its own pivots. A soldier
// wears the casting over the game's skeleton and keeps the sculpted weapons.
import { modelGeometry } from '../models/index.mjs';
import { castFor, outfit, skeleton } from '../models/cast.mjs';
import { strideLength } from '../models/footwork.mjs';
import { infantryRegions, rankStyles, track } from './field-palette.mjs';
import { surfaces } from './field-armor.mjs';

const T = globalThis.THREE;
const closeCutoff = 286;

export function castClips(id, liveSlots = 0, ranks = false, renderer) {
  const cast = castFor(id);
  if (!cast?.rank) return;
  return (cast.meta.box ? soldier : machine)(id, cast, liveSlots, ranks, renderer);
}

// A casting ships its own detail levels. They share one set of pivots, so
// a single palette drives them all and a change of level keeps the pose.
function machine(id, { rank: cast, meta }, liveSlots, ranks, renderer) {
  const root = skeleton(id), joints = root.userData.nodes, shared = {};
  const styles = ranks && /0[49]$/.test(id) ? rankStyles : 1;
  const boxes = ranks && joints.map(() => new T.Box3());
  const point = new T.Vector3();
  const levels = cast.levels.map((level, i) => {
    const geo = new T.BufferGeometry();
    geo.index = level.index;
    geo.attributes = { ...level.attributes };
    const { skinIndex, skinWeight, position } = geo.attributes;
    delete geo.attributes.skinIndex;
    delete geo.attributes.skinWeight;
    const joint = new Uint8Array(4 * position.count);
    for (let v = 0; v < position.count; v++) {
      const near = skinIndex.array[4 * v], far = skinIndex.array[4 * v + 1];
      const weight = skinWeight.array[4 * v];
      joint[4 * v] = near;
      joint[4 * v + 1] = weight < 255 ? far : near;
      joint[4 * v + 2] = weight;
      if (!boxes || i) continue;
      point.fromBufferAttribute(position, v);
      boxes[near].expandByPoint(point);
      if (weight < 255) boxes[far].expandByPoint(point);
    }
    geo.setAttribute('joint', new T.BufferAttribute(joint, 4));
    geo.userData = shared;
    return geo;
  });
  const palette = track(shared, { id, root, joints, styles, boxes, liveSlots, ranks, renderer });
  Object.assign(palette.userData, { fixedJoint: -1, blended: true, veil: meta.veil });
  const { drives } = root.userData;
  if (drives) shared.drives = drives;
  shared.strideLength = 0;
  levels[0].addEventListener('dispose', () => palette.dispose());
  // The file lists the nearest level first. Ranks count up from a speck.
  return { levels: levels.reverse(), textures: cast.textures, mid: cast.mid };
}


// The sculpted weapon moves into the casting's own stance, so a fist and
// the haft inside it follow one joint. Anything that flies or slides on
// its own, such as an arrow or a bowstring, keeps a joint of its own.
function kit(id, meta, detail, liveSlots, ranks, renderer) {
  let root, meshes;
  const geo = modelGeometry(id, detail, 0, (group, parts) => {
    root = group;
    meshes = parts;
  }, meta);
  infantryRegions(geo, root, meshes, id);
  const { nodes, inverse } = outfit(root, meta);
  root.updateMatrixWorld(true);
  const joints = nodes.slice(), binds = inverse.slice();
  const { position, normal } = geo.attributes;
  const joint = new Float32Array(position.count), v = new T.Vector3();
  let start = 0;
  for (const mesh of meshes) {
    let node = mesh;
    while (node !== root && !node.userData.joint) node = node.parent;
    const end = start + mesh.geometry.attributes.position.count;
    let at = nodes.indexOf(node);
    if (at >= 0) {
      const move = inverse[at].clone().invert().multiply(node.matrixWorld.clone().invert());
      const turn = new T.Matrix3().getNormalMatrix(move);
      for (let i = start; i < end; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(move).toArray(position.array, 3 * i);
        v.fromBufferAttribute(normal, i).applyNormalMatrix(turn).toArray(normal.array, 3 * i);
      }
    } else {
      at = joints.indexOf(node);
      if (at < 0) {
        at = joints.length;
        joints.push(node);
        binds.push(node.matrixWorld.clone().invert());
      }
    }
    joint.fill(at, start, end);
    start = end;
  }
  geo.setAttribute('joint', new T.BufferAttribute(joint, 1));
  geo.computeBoundingSphere();
  geo.userData.parts = meshes.map((mesh) => mesh.geometry.attributes.position.count);
  // A scarf may be longer than a sword. Far away the sword still comes first.
  geo.userData.silks = meshes.map((mesh) => {
    let node = mesh;
    while (node !== root && !node.userData.rankRole) node = node.parent;
    return /plume|skirt/.test(node.userData.rankRole);
  });
  geo.userData.wisps = meshes.map((mesh) => !!mesh.userData.wisp);
  const pin = (name) => {
    const at = nodes.indexOf(root.children[0].children[0].userData.frame[name]);
    return new T.Vector3().applyMatrix4(inverse[at].clone().invert());
  };
  const landmarks = { neck: pin('head'), leftGrip: pin('handL'), rightGrip: pin('handR') };
  const palette = track(geo.userData, {
    id, root, joints, inverse: binds, landmarks, liveSlots, ranks, renderer,
    styles: ranks ? rankStyles : 1, boxes: false,
  });
  Object.assign(palette.userData, { fixedJoint: -1, blended: true });
  geo.userData.strideLength = strideLength(id, root.children[0].scale.x);
  return geo;
}

// A distant blade is thinner than any cluster grid. Redraw the longest parts
// of the kit as tapered bars, bent where the part bends, so swords, shields
// and bows keep their outline down to a few pixels.
function outline(geo, bends, limit) {
  const { position: p, color, surface, joint, flex } = geo.attributes;
  const bars = [], v = new T.Vector3(), d = new T.Vector3();
  let start = 0;
  for (const [part, count] of geo.userData.parts.entries()) {
    const from = start, end = (start += count), mid = new T.Vector3();
    // A loop of light has an outline but no body: as a bar it would be a slab.
    if (geo.userData.wisps[part]) continue;
    for (let i = from; i < end; i++) mid.add(v.fromBufferAttribute(p, i));
    mid.divideScalar(count);
    // The first axis runs to the farthest corner, the second across it.
    const along = new T.Vector3(), across = new T.Vector3();
    for (let i = from; i < end; i++)
      if (d.fromBufferAttribute(p, i).sub(mid).lengthSq() > along.lengthSq()) along.copy(d);
    if (along.lengthSq() < 1e-10) continue;
    along.normalize();
    for (let i = from; i < end; i++) {
      d.fromBufferAttribute(p, i).sub(mid).addScaledVector(along, -d.dot(along));
      if (d.lengthSq() > across.lengthSq()) across.copy(d);
    }
    if (across.lengthSq() < 1e-12) across.set(along.y, along.z, along.x).cross(along);
    across.normalize();
    const axes = [along, across, new T.Vector3().crossVectors(along, across)];
    const low = [9, 9, 9], high = [-9, -9, -9];
    for (let i = from; i < end; i++) {
      d.fromBufferAttribute(p, i).sub(mid);
      axes.forEach((axis, k) => {
        const t = d.dot(axis);
        low[k] = Math.min(low[k], t);
        high[k] = Math.max(high[k], t);
      });
    }
    bars.push({ from, end, mid, axes, low, high, silk: geo.userData.silks[part], length: Math.hypot(...high.map((h, k) => h - low[k])) });
  }
  bars.sort((a, b) => a.silk - b.silk || b.length - a.length);
  const kept = [];
  for (const bar of bars) {
    if (kept.length === limit || bar.length < 0.16 * bars[0].length) break;
    // Rims, rivets and gems disappear inside the part that carries them.
    const host = kept.find(({ mid, axes, low, high }) => axes.every((axis, k) => {
      const t = d.copy(bar.mid).sub(mid).dot(axis), room = 0.04 * bars[0].length;
      return t > low[k] - room && t < high[k] + room;
    }));
    if (host) host.trim.push(bar);
    else kept.push(Object.assign(bar, { trim: [bar] }));
  }
  // Every facet lends its pigment to the bar that stands for it, so a
  // distant shield keeps the average of its enamel, gold and ivory.
  const count = geo.index ? geo.index.count : p.count;
  const corner = (i) => (geo.index ? geo.index.getX(i) : i);
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  const facets = [];
  for (let i = 0; i < count; i += 3) {
    const at = [corner(i), corner(i + 1), corner(i + 2)];
    [a, b, c].forEach((q, k) => q.fromBufferAttribute(p, at[k]));
    const mid = a.clone().add(b).add(c).divideScalar(3);
    facets.push({ at, mid, area: b.sub(a).cross(c.sub(a)).multiplyScalar(0.5).clone() });
  }
  const out = { position: [], normal: [], color: [], surface: [], joint: [], flex: [] }, index = [];
  for (const { from, end, mid, axes: [along, across, depth], low, high, trim } of kept) {
    const base = out.joint.length, step = (high[0] - low[0]) / bends;
    // The side turned away from the bearer is the one an enemy sees.
    const outward = depth.clone().multiplyScalar(depth.x * mid.x + depth.z * mid.z < 0 ? -1 : 1);
    const worn = facets.filter(({ at: [i] }) => trim.some((part) => i >= part.from && i < part.end));
    for (let r = 0; r <= bends; r++) {
      const at = low[0] + r * step, box = [9, -9, 9, -9], tint = [0, 0, 0], skin = [0, 0, 0];
      let total = 0;
      for (const facet of worn) {
        const away = (d.copy(facet.mid).sub(mid).dot(along) - at) / (0.7 * step);
        const share = (Math.max(0, facet.area.dot(outward)) + 0.03 * facet.area.length()) * Math.exp(-away * away) + 1e-12;
        total += 3 * share;
        for (const i of facet.at) for (let k = 0; k < 3; k++) {
          const value = surface.array[3 * i + k];
          tint[k] += share * color.array[3 * i + k];
          // A hot edge burns out on film. Averaged as raw light, the
          // thin strip would set the whole blade aglow.
          skin[k] += share * (k === 2 ? value / (1 + value) : value);
        }
      }
      for (let k = 0; k < 3; k++) {
        tint[k] /= total;
        skin[k] /= total;
      }
      skin[2] /= 1 - skin[2];
      for (let i = from; i < end; i++) {
        d.fromBufferAttribute(p, i).sub(mid);
        if (Math.abs(d.dot(along) - at) > 0.36 * step) continue;
        const s = d.dot(across), t = d.dot(depth);
        box[0] = Math.min(box[0], s); box[1] = Math.max(box[1], s);
        box[2] = Math.min(box[2], t); box[3] = Math.max(box[3], t);
      }
      if (box[0] > box[1]) box.splice(0, 4, low[1], high[1], low[2], high[2]);
      for (const [s, t] of [[0, 2], [1, 2], [1, 3], [0, 3]]) {
        v.copy(mid).addScaledVector(along, at).addScaledVector(across, box[s]).addScaledVector(depth, box[t]);
        d.set(0, 0, 0).addScaledVector(across, s ? 1 : -1).addScaledVector(depth, t > 2 ? 1 : -1).normalize();
        out.position.push(v.x, v.y, v.z);
        out.normal.push(d.x, d.y, d.z);
        out.color.push(...tint);
        out.surface.push(...skin);
        out.joint.push(joint.getX(from));
        for (let k = 0; k < 4; k++) out.flex.push(flex.array[4 * from + k]);
      }
      for (let k = 0; r < bends && k < 4; k++) {
        const a = base + 4 * r + k, b = base + 4 * r + ((k + 1) % 4);
        index.push(a, b, a + 4, b, b + 4, a + 4);
      }
    }
    const top = base + 4 * bends;
    index.push(base, base + 2, base + 1, base, base + 3, base + 2, top, top + 1, top + 2, top, top + 2, top + 3);
  }
  const bar = new T.BufferGeometry();
  for (const [name, data] of Object.entries(out))
    bar.setAttribute(name, new T.BufferAttribute(new Float32Array(data), { joint: 1, flex: 4 }[name] ?? 3));
  bar.setIndex(index);
  return bar;
}

// Legs keep their stride through a strike. The head may glance aside with
// its crest, and loose cloth takes the wind.
const roles = { thigh: 0, shin: 0, foot: 0, head: 2, crest: 3 };
function regions(level, meta, guard) {
  const { skinIndex } = level.attributes, { sway } = level.userData;
  const table = meta.joints.map(({ n }) => {
    const part = n.replace(/[RL]$/, '');
    if (guard && part === 'hand') return n === 'handL' ? 6 : 7;
    return roles[part] ?? 1;
  });
  const flex = new Uint8Array(4 * skinIndex.count);
  for (let i = 0; i < skinIndex.count; i++) {
    const role = table[skinIndex.array[4 * i]];
    const loose = sway?.[i] ?? 0;
    flex[4 * i] = loose ? (role === 2 || role === 3 ? 3 : 5) : role === 3 ? 2 : role;
    flex[4 * i + 1] = loose;
  }
  return flex;
}

// One draw per level. The body comes first and carries a roughness of zero
// where its finish comes from the textures.
function arm(level, meta, weapon, guard) {
  const fine = Boolean(level.attributes.uv);
  const used = new Map(), rows = [];
  const { index, attributes: w } = weapon;
  for (let i = 0; i < index.count; i++) {
    const v = index.getX(i);
    if (!used.has(v)) used.set(v, rows.push(v) - 1);
  }
  const b = level.attributes, n = b.position.count, total = n + rows.length;
  const position = new Float32Array(3 * total), normal = new Int8Array(4 * total);
  const color = new Float32Array(3 * total).fill(1), surface = new Float32Array(3 * total);
  const joint = new Uint8Array(4 * total), flex = new Uint8Array(4 * total);
  position.set(b.position.array);
  normal.set(b.normal.array);
  if (!fine) {
    color.set(b.color.array);
    surface.set(b.surface.array);
  }
  flex.set(regions(level, meta, guard));
  for (let i = 0; i < n; i++) {
    const near = b.skinIndex.array[4 * i], weight = b.skinWeight.array[4 * i];
    joint[4 * i] = near;
    joint[4 * i + 1] = weight < 255 ? b.skinIndex.array[4 * i + 1] : near;
    joint[4 * i + 2] = weight;
  }
  for (const [i, v] of rows.entries()) {
    const at = n + i;
    for (let k = 0; k < 3; k++) {
      position[3 * at + k] = w.position.array[3 * v + k];
      normal[4 * at + k] = Math.round(127 * w.normal.array[3 * v + k]);
      color[3 * at + k] = w.color.array[3 * v + k];
      surface[3 * at + k] = w.surface.array[3 * v + k];
    }
    surface[3 * at + 1] = Math.max(0.05, surface[3 * at + 1]);
    joint[4 * at] = joint[4 * at + 1] = w.joint.getX(v);
    joint[4 * at + 2] = 255;
    for (let k = 0; k < 4; k++) flex[4 * at + k] = w.flex.array[4 * v + k];
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(position, 3));
  geo.setAttribute('normal', new T.BufferAttribute(normal, 4, true));
  geo.setAttribute('color', new T.BufferAttribute(color, 3));
  geo.setAttribute('surface', new T.BufferAttribute(surface, 3));
  geo.setAttribute('joint', new T.BufferAttribute(joint, 4));
  geo.setAttribute('flex', new T.BufferAttribute(flex, 4));
  if (fine) {
    const uv = new Uint16Array(2 * total);
    uv.set(b.uv.array);
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2, true));
  }
  const triangles = new (total < 65536 ? Uint16Array : Uint32Array)(level.index.count + index.count);
  triangles.set(level.index.array);
  for (let i = 0; i < index.count; i++) triangles[level.index.count + i] = n + used.get(index.getX(i));
  geo.setIndex(new T.BufferAttribute(triangles, 1));
  geo.userData = weapon.userData;
  return geo;
}

// A thread of light is finer than a cluster and would go out one level
// before the next draws it again. This level takes it over unreduced.
function relight(geo, full) {
  const { parts, wisps } = full.userData;
  if (!wisps.includes(true)) return geo;
  const lit = new Uint8Array(full.attributes.position.count), used = new Map(), index = [...geo.index.array];
  parts.reduce((at, count, i) => lit.fill(wisps[i], at, at + count) && at + count, 0);
  const base = geo.attributes.position.count;
  for (const v of full.index.array) if (lit[v]) {
    if (!used.has(v)) used.set(v, base + used.size);
    index.push(used.get(v));
  }
  const out = new T.BufferGeometry();
  for (const [name, { array, itemSize, normalized }] of Object.entries(geo.attributes)) {
    const source = full.attributes[name].array, data = new array.constructor(itemSize * (base + used.size));
    data.set(array);
    for (const [v, at] of used) for (let k = 0; k < itemSize; k++) data[itemSize * at + k] = source[itemSize * v + k];
    out.setAttribute(name, new T.BufferAttribute(data, itemSize, normalized));
  }
  out.setIndex(index);
  out.userData = geo.userData;
  return out;
}

function soldier(id, { meta, rank }, liveSlots, ranks, renderer) {
  const low = kit(id, meta, 0, 0, ranks), high = kit(id, meta, 1, liveSlots, ranks, renderer);
  const guard = id.endsWith('02'), last = rank.levels.length - 1;
  const kits = surfaces(low, high, closeCutoff);
  kits[5] = relight(kits[5], high);
  [[1, 2], [1, 2], [2, 3], [3, 6]].forEach(([bends, parts], i) => { kits[i] = outline(low, bends, parts); });
  const levels = kits.map((weapon, i) => {
    weapon.userData = i < 5 ? low.userData : high.userData;
    return arm(rank.levels[last - i], meta, weapon, guard);
  });
  for (const [geo, { userData }] of [[levels[0], low], [levels[last], high]])
    geo.addEventListener('dispose', () => userData.palette.dispose());
  return { levels, textures: rank.textures, mid: rank.mid, arms: true };
}
