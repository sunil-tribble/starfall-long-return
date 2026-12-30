// A batch shares one geometry across its instances in each projection.
// Each tier limits movement to 0.65 projected pixels on the largest unit
// in the batch. Keep the cache and the tier thresholds together.
const tiers = [[38, 36], [64, 56], [88, 68], [106, 88], [160, 128]];
// The authored near/far switch remains at the rig cutoff. This intermediate
// mesh only contracts the authored near surface after its features are below
// 0.65 pixels, so it cannot turn that authored switch into a visible pop.
// Index-only levels share the source attributes, so they keep one existing
// corner. Each cluster selects a corner only when it remains subpixel-close
// to every source point; otherwise that cluster stays native.
const unitTiers = [[230, 192]];
// In a wide Confluence view the rear formations project to a few dozen
// pixels. Collapse their subpixel hardware independently of the lead rank.
const unitFarTiers = [[72, 62], [156, 128]];
// A telephoto pass can frame hundreds of infantry at 40–56 pixels.
// Keep packed edges through that rank, including its fallen hulls.
const formationTiers = [
  [2, 2.6], [3, 3], [4, 4], [6, 5.5], [8, 7], [11, 9], [16, 13], [20, 16], [25, 20], [31, 24], [40, 31], [56, 44],
];

export const formationLimit = formationTiers.at(-1)[0];

// From orbit, a single visor or the seams between neighboring plates can
// cost more triangles than a whole squad. Cluster in the volume of the
// authored mesh so even the smallest ranks still turn, bank and articulate.
function silhouette(geo, span, resolution, orbital = false) {
  const { position } = geo.attributes;
  const p = position.array;
  const scale = resolution / span;
  if (orbital && !geo.boundingBox) geo.computeBoundingBox();
  const bounds = orbital && geo.boundingBox;
  const center = orbital && bounds.getCenter(new globalThis.THREE.Vector3());
  const size = orbital && bounds.getSize(new globalThis.THREE.Vector3());
  const side = orbital && 1.9 / (Math.max(size.x, size.y, size.z) || span);
  const axis = (value, extent) => extent * side < 1.1 ? Number(value > 0) : Math.round(value * side);
  const cells = new Map(), vertices = new Uint32Array(position.count);
  const sample = [], low = [], high = [];
  for (let i = 0; i < position.count; i++) {
    const k = 3 * i;
    const code = orbital && resolution < 3
      ? axis(p[k] - center.x, size.x) + 128 * axis(p[k + 1] - center.y, size.y)
        + 16384 * axis(p[k + 2] - center.z, size.z)
      : Math.round(p[k] * scale) + 128 * Math.round(p[k + 1] * scale)
        + 16384 * Math.round(p[k + 2] * scale);
    let v = cells.get(code);
    if (v === undefined) {
      v = cells.size;
      cells.set(code, v);
      sample.push(i);
      low.push(p[k], p[k + 1], p[k + 2]);
      high.push(p[k], p[k + 1], p[k + 2]);
    } else {
      for (let j = 0; j < 3; j++) {
        const a = 3 * v + j;
        low[a] = Math.min(low[a], p[k + j]);
        high[a] = Math.max(high[a], p[k + j]);
      }
    }
    vertices[i] = v;
  }
  const scratch = new Uint32Array(2 * position.count);
  const mesh = pack(geo, (i) => vertices[i], low, high, scratch, sample, orbital);
  // Keep long, thin hulls volumetric even at the orbital cutoff. If
  // their keel contracts into a single seam, retain the next finer tier.
  if (resolution < 3) {
    mesh.computeBoundingBox();
    const { x, y, z } = mesh.boundingBox.getSize(new globalThis.THREE.Vector3());
    const scale = orbital ? Math.max(size.x, size.y, size.z) : span;
    if (mesh === geo || Math.max(x, y, z) < (orbital ? .46 : .55) * scale || Math.min(x, y, z) < .02 * scale)
      return silhouette(geo, span, 3, orbital);
  }
  return mesh;
}

// At a couple of pixels across the whole actor, neighbouring panels
// cover the same sample. Keep the most upward-facing paint per joint
// cell so the overview does not shade each rounded bolt separately.
export function orbitalSurface(geo, span) {
  const mesh = silhouette(geo, span, 2, true);
  const { position } = mesh.attributes;
  // A collapsed panel can leave dozens of intersecting triangles
  // underneath one pixel. Keep the convex skin of the surviving cells
  // when it is cheaper, retaining their original joint and paint rows.
  const n = position.count;
  if (n > 24 || mesh.index.count <= 6 * n - 12) return mesh;
  const { Vector3, BufferGeometry } = globalThis.THREE;
  const point = Array.from({ length: n }, (_, i) => {
    const p = new Vector3().fromBufferAttribute(position, i);
    // Deterministic sub-texel tie break for coplanar groups. Only used
    // for orientation tests, never written back to the actual vertices.
    const v = Math.imul(i + 1, 0x9e3779b1);
    return p.addScaledVector(new Vector3(v & 255, (v >> 8) & 255, (v >> 16) & 255), span * 1e-8);
  });
  const normal = new Vector3(), edge = new Vector3(), offset = new Vector3(), hull = [];
  for (let a = 0; a < n - 2; a++) for (let b = a + 1; b < n - 1; b++) {
    edge.subVectors(point[b], point[a]);
    for (let c = b + 1; c < n; c++) {
      normal.crossVectors(edge, offset.subVectors(point[c], point[a]));
      let side = 0;
      for (let i = 0; i < n && side !== 3; i++) {
        if (i === a || i === b || i === c) continue;
        side |= normal.dot(offset.subVectors(point[i], point[a])) > 0 ? 1 : 2;
      }
      if (side === 1) hull.push(a, c, b);
      if (side === 2) hull.push(a, b, c);
    }
  }
  if (hull.length < 12 || hull.length >= mesh.index.count) return mesh;
  const skin = new BufferGeometry();
  skin.attributes = mesh.attributes;
  skin.setIndex(hull);
  return skin;
}

// The first 128 rows are permanently reserved by formationPoses. Bake
// each articulated corner once for those poses, keeping the authored
// weights and unposed vertex attributes for paint and surface lighting.
export function orbitalSkin(geometry, palette) {
  const { position, normal, joint } = geometry.attributes;
  const { width, data } = palette.image;
  const stride = 8 * position.count;
  const poses = new Float32Array(stride * 128);
  for (let row = 0; row < 128; row++) {
    for (let i = 0; i < position.count; i++) {
      const k = stride * row + 8 * i;
      const a = 4 * (width * row + 3 * joint.getX(i));
      const b = 4 * (width * row + 3 * joint.getY(i));
      const weight = joint.getZ(i);
      for (let axis = 0; axis < 3; axis++) {
        const p = a + 4 * axis, q = b + 4 * axis;
        const x = data[p] + weight * (data[q] - data[p]);
        const y = data[p + 1] + weight * (data[q + 1] - data[p + 1]);
        const z = data[p + 2] + weight * (data[q + 2] - data[p + 2]);
        const w = data[p + 3] + weight * (data[q + 3] - data[p + 3]);
        poses[k + axis] = x * position.getX(i) + y * position.getY(i) + z * position.getZ(i) + w;
        poses[k + axis + 4] = x * normal.getX(i) + y * normal.getY(i) + z * normal.getZ(i);
      }
    }
  }
  const T = globalThis.THREE;
  const map = new T.DataTexture(poses, position.count * 2, 128, T.RGBAFormat, T.FloatType);
  map.needsUpdate = true;
  return map;
}

// Ground ranks can turn freely but never bank. If the horizontal part of
// a face normal stays below 1.2 times its downward component in every
// pose, the steep overview cannot see the front, even at a board corner.
export function overheadIndex(index, poses) {
  const { width, data } = poses.image;
  const active = [];
  const a = new globalThis.THREE.Vector3(), b = a.clone(), c = a.clone();
  for (let i = 0; i < index.count; i += 3) {
    const u = index.array[i], v = index.array[i + 1], w = index.array[i + 2];
    for (let base = 0; base < data.length; base += width * 4) {
      a.fromArray(data, base + 8 * u);
      b.fromArray(data, base + 8 * v).sub(a);
      c.fromArray(data, base + 8 * w).sub(a);
      b.cross(c);
      if (b.y < -.0001 && b.x * b.x + b.z * b.z < 1.44 * b.y * b.y) continue;
      active.push(u, v, w);
      break;
    }
  }
  return active.length < index.count ? new globalThis.THREE.Uint16BufferAttribute(active, 1) : index;
}

// A flexible wing can have a different blend weight at every vertex,
// preventing even neighboring subpixel edges from contracting. Quantize
// only the distant copy. Preserve both joints and canonicalize rigid ends.
function formationSurface({ geo, mat }) {
  if (mat.transparent || !geo.attributes.joint) return { geo, mat };
  const joint = geo.attributes.joint.clone();
  for (let i = 0; i < joint.count; i++) {
    const weight = Math.round(joint.getZ(i) * 8) / 8;
    if (weight === 0 || weight === 1) joint.setXYZ(i, weight ? joint.getY(i) : joint.getX(i), 0, 0);
    else joint.setZ(i, weight);
  }
  const copy = new globalThis.THREE.BufferGeometry();
  copy.index = geo.index;
  copy.attributes = { ...geo.attributes, joint };
  return { geo: copy, mat };
}

// Overlap mesh preparation with district loading. Yield between rigs so
// loading and input can advance. The first live camera cut must not trigger
// a fresh edge-contraction pass for each newly visible side.
export async function prepareDetails(selectors, prepareDepth) {
  for (const [slot, select] of selectors.entries()) {
    if (!select) continue;
    for (const [span] of select.tiers ?? tiers) prepareDepth(slot, select(span));
    prepareDepth(slot, select(Infinity));
    if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
    else await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

export function detailLevels(parts, span, schedule = tiers, indexOnly = false, glazing = false) {
  const levels = new Map([[0, parts.map(({ geo }) => geo)]]);
  const select = (pixels) => {
    let resolution = 0,
      cutoff = Infinity;
    for (const [limit, level] of schedule)
      if (pixels <= limit) {
        resolution = level;
        cutoff = limit;
        break;
      }
    if (!levels.has(resolution))
      levels.set(
        resolution,
        parts.map(({ geo, mat }) => {
          if (schedule === formationTiers && (cutoff <= 6 || mat.transparent))
            return silhouette(geo, span, mat.transparent ? Math.max(3, resolution * .68) : resolution);
          return mat.name === 'Glow' || (mat.transparent && !glazing)
            ? geo : contract(geo, span, resolution, indexOnly, cutoff);
        }),
      );
    return levels.get(resolution);
  };
  select.tiers = schedule;
  return select;
}

// Skinning blends the two endpoint positions. A plane can discard an
// entire actor only if both endpoints of every blend lie beyond it.
export function poseBounds(surfaces) {
  const { Box3, Matrix4, Vector3 } = globalThis.THREE;
  const boxes = [], point = new Vector3(), world = new Matrix4();
  for (const { attributes: { position, joint } } of surfaces) {
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      (boxes[joint.getX(i)] ??= new Box3()).expandByPoint(point);
      if (joint.getZ(i) > 0) (boxes[joint.getY(i)] ??= new Box3()).expandByPoint(point);
    }
  }
  return (planes, hull, bones) => {
    outer: for (const plane of planes) {
      const { x, y, z } = plane.normal;
      for (let i = 0; i < boxes.length; i++) {
        if (!boxes[i]) continue;
        const { min, max } = boxes[i];
        const m = world.multiplyMatrices(hull, bones[i]).elements;
        // Transform the plane normal into joint space to choose the
        // extreme corner. Keep grazing faces through Float32 rounding.
        point.set(
          x * m[0] + y * m[1] + z * m[2] > 0 ? max.x : min.x,
          x * m[4] + y * m[5] + z * m[6] > 0 ? max.y : min.y,
          x * m[8] + y * m[9] + z * m[10] > 0 ? max.z : min.z,
        );
        if (plane.distanceToPoint(point.applyMatrix4(world)) >= -.005) continue outer;
      }
      return false;
    }
    return true;
  };
}

// Armada rigs already provide a deliberately authored silhouette tier. Keep
// that cutoff intact, but contract each source independently on either side
// so repeated columns do not redraw subpixel near-surface detail.
export function unitDetailLevels(parts, span, select, grand = false) {
  const full = select(Infinity);
  const far = select(0);
  // The two-sided fleet glazing can exceed the opaque hull in a flyby.
  // Contract only subpixel edges in the intermediate tier, using the
  // same joint and corner error limits as armor. Full closeups stay native.
  const fullDetail = detailLevels(parts, span, unitTiers, true, grand);
  const surfaces = far.map((geo, i) => ({ geo, mat: parts[i].mat }));
  const farDetail = detailLevels(surfaces, span, unitFarTiers, true);
  const formation = grand && detailLevels(surfaces.map(formationSurface), span, formationTiers);
  // Formation cutoffs are inclusive whole pixels. Reuse the prepared geometry
  // for each projected pixel size across ranks without walking the tier list
  // for every actor. Leave the authored close-up transition unquantized.
  const ranks = formation && new Array(formationLimit + 1);
  const detail = (pixels) => {
    if (ranks && pixels <= formationLimit) {
      const size = Math.max(0, Math.ceil(pixels));
      return ranks[size] ??= formation(size);
    }
    const native = select(pixels);
    if (native !== full) return farDetail(pixels);
    return pixels > unitTiers.at(-1)[0] ? full : fullDetail(pixels);
  };
  // `select(160)` is the authored full mesh. Prepare the exact 156px cut
  // instead so the far 128-resolution source is ready before its first use.
  detail.tiers = [...(grand ? formationTiers : []), ...unitFarTiers, ...unitTiers];
  if (formation) detail.formation = formation;
  return detail;
}

// Three r147 binds attributes for a zero-instance mesh without submitting
// triangles. Stage one near surface per moving Cinema frame so the first
// flyby doesn't upload every newly visible ship in a single camera cut.
export function prepareFlyby({ scene, roster, detail, bodies }, slots) {
  const queue = [];
  const counts = new Map();
  for (const slot of slots) counts.set(slot, (counts.get(slot) ?? 0) + 1);
  for (const [slot, count] of counts) {
    if (!roster[slot].armada || roster[slot].unit.site) continue;
    const near = detail[slot](unitTiers[0][0]);
    const far = detail[slot](0);
    const full = detail[slot](Infinity);
    near.forEach((geometry, part) => {
      const { material } = bodies[slot][part];
      // The close tiers share vertices but not indices. Only a deployed
      // formation large enough to cull faces needs a writable index too.
      if (usesFacing(material, roster[slot].deployed ?? count, geometry)) queue.push({ geometry, material, facing: true });
      if (full[part].index !== geometry.index) {
        queue.push({ geometry: full[part], material });
        if (roster[slot].deployed && usesFacing(material, roster[slot].deployed, full[part]))
          queue.push({ geometry: full[part], material, facing: true });
      }
      if (!material.transparent || geometry !== far[part]) queue.push({ geometry, material });
    });
  }
  let mesh;
  return (active = true) => {
    if (!queue.length) {
      if (mesh) {
        scene.remove(mesh);
        mesh.dispose(); // Keep the shared geometry and material owned by the roster.
        mesh = undefined;
      }
      return;
    }
    if (mesh) mesh.visible = active;
    if (!active) return;
    const { geometry: source, material, facing } = queue.pop();
    const geometry = facing ? facingState(source).view : source;
    if (!mesh) {
      mesh = new globalThis.THREE.InstancedMesh(geometry, material, 1);
      mesh.count = 0;
      mesh.frustumCulled = false;
      scene.add(mesh);
    } else {
      mesh.geometry = geometry;
      mesh.material = material;
    }
  };
}

function contract(geo, span, resolution, indexOnly, pixels) {
  const { position, gaitBone, joint, _drive, _iris, _pulsepath } = geo.attributes;
  if (_pulsepath) return geo;
  const p = position.array,
    bones = gaitBone?.array,
    joints = joint?.array,
    jointSize = joint?.itemSize ?? 0,
    index = geo.index.array;
  // A single material can cover both the housing and a rotating instrument.
  // Only its rigid housing can move without changing the authored pivot.
  const motion = (_drive ?? _iris)?.array;
  const channel = _drive ? 2 : 0;
  if (motion) {
    let active = 0;
    for (let i = channel; i < motion.length; i += 3) if (motion[i]) active++;
    if (!active || active === position.count) return geo;
  }
  const parent = new Int32Array(position.count);
  const low = p.slice(),
    high = p.slice();
  const limit = (span / resolution) ** 2;
  // Hard edges have multiple rows for a single point. Use an open-addressed
  // table at most half full and compare exact corners within a joint.
  const shift = Math.clz32(position.count) - 1;
  const weld = new Int32Array(2 ** (32 - shift));
  const mask = weld.length - 1;
  const scale = 1023 / span;
  function sameJoint(a, b) {
    if (bones && bones[a] !== bones[b]) return false;
    for (let n = 0; n < jointSize; n++)
      if (joints[jointSize * a + n] !== joints[jointSize * b + n]) return false;
    return true;
  }
  for (let v = 0; v < parent.length; v++) {
    const i = v * 3;
    parent[v] = v;
    if (motion?.[i + channel]) continue;
    const hash =
      Math.round(p[i] * scale) + 1024 * (Math.round(p[i + 1] * scale) + 1024 * Math.round(p[i + 2] * scale));
    let key = Math.imul(hash, 0x9e3779b1) >>> shift;
    while (weld[key]) {
      const first = weld[key] - 1,
        j = first * 3;
      if (p[i] === p[j] && p[i + 1] === p[j + 1] && p[i + 2] === p[j + 2] && sameJoint(v, first)) {
        parent[v] = first;
        break;
      }
      key = (key + 1) & mask;
    }
    weld[key] = parent[v] + 1;
  }
  // A bevel bordering a broad plate carries its highlight and silhouette.
  // Use the triangle's squared cross product (four times area squared) to
  // protect those corners without retaining every bolt and cooling fin.
  const wide = new Uint8Array(position.count);
  const broad = (limit * 4) ** 2;
  // The coarsest tiers would erase nearly all panel bevels at the usual
  // tolerance. Keep their movement below a quarter pixel in those tiers.
  const plateLimit = limit * (resolution <= 56 ? 0.19 : 0.46);
  for (let i = 0; i < index.length; i += 3) {
    const u = index[i],
      v = index[i + 1],
      w = index[i + 2];
    const a = 3 * u,
      b = 3 * v,
      c = 3 * w;
    const x = p[a] - p[b],
      y = p[a + 1] - p[b + 1],
      z = p[a + 2] - p[b + 2];
    const X = p[a] - p[c],
      Y = p[a + 1] - p[c + 1],
      Z = p[a + 2] - p[c + 2];
    if ((y * Z - z * Y) ** 2 + (z * X - x * Z) ** 2 + (x * Y - y * X) ** 2 > broad) {
      wide[parent[u]] = wide[parent[v]] = wide[parent[w]] = 1;
    }
  }
  function root(v) {
    while (v !== parent[v]) v = parent[v];
    return v;
  }
  function join(u, v) {
    const a = root(u),
      b = root(v);
    if (a === b || !sameJoint(a, b)) return;
    const i = a * 3,
      j = b * 3;
    const x = Math.min(low[i], low[j]),
      y = Math.min(low[i + 1], low[j + 1]),
      z = Math.min(low[i + 2], low[j + 2]);
    const X = Math.max(high[i], high[j]),
      Y = Math.max(high[i + 1], high[j + 1]),
      Z = Math.max(high[i + 2], high[j + 2]);
    // Bound the entire cluster, not just this edge, so a run of closely
    // spaced tread or bevel vertices cannot collapse into a single point.
    const cap = wide[a] || wide[b] ? plateLimit : limit;
    if ((X - x) ** 2 + (Y - y) ** 2 + (Z - z) ** 2 > cap) return;
    wide[a] |= wide[b];
    parent[b] = a;
    low[i] = x;
    low[i + 1] = y;
    low[i + 2] = z;
    high[i] = X;
    high[i + 1] = Y;
    high[i + 2] = Z;
  }
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2];
    if (motion && (motion[3 * a + channel] || motion[3 * b + channel] || motion[3 * c + channel])) continue;
    join(a, b);
    join(b, c);
    join(c, a);
  }
  if (indexOnly) {
    // A midpoint is not an indexed source row. Pick the closest source row
    // to each cluster center, and only collapse it when its farthest possible
    // member remains below the same 0.65px screen-error ceiling.
    const closest = new Int32Array(position.count).fill(-1);
    const centerDistance = new Float64Array(position.count).fill(Infinity);
    for (let v = 0; v < parent.length; v++) {
      const r = root(v), i = 3 * r, j = 3 * v;
      const d2 =
        (p[j] - (low[i] + high[i]) / 2) ** 2 +
        (p[j + 1] - (low[i + 1] + high[i + 1]) / 2) ** 2 +
        (p[j + 2] - (low[i + 2] + high[i + 2]) / 2) ** 2;
      if (d2 < centerDistance[r]) {
        centerDistance[r] = d2;
        closest[r] = v;
      }
    }
    const representative = new Int32Array(position.count).fill(-1);
    const error = (0.649 * span) / pixels;
    for (let r = 0; r < parent.length; r++) {
      if (root(r) !== r || closest[r] < 0) continue;
      const v = closest[r], i = 3 * r, j = 3 * v;
      const dx = Math.max(Math.abs(p[j] - low[i]), Math.abs(p[j] - high[i]));
      const dy = Math.max(Math.abs(p[j + 1] - low[i + 1]), Math.abs(p[j + 1] - high[i + 1]));
      const dz = Math.max(Math.abs(p[j + 2] - low[i + 2]), Math.abs(p[j + 2] - high[i + 2]));
      if (dx * dx + dy * dy + dz * dz < error * error) representative[r] = v;
    }
    const source = (v) => {
      const r = root(v);
      return representative[r] >= 0 ? representative[r] : v;
    };
    const keep = new index.constructor(index.length);
    let n = 0;
    for (let i = 0; i < index.length; i += 3) {
      const a = source(index[i]),
        b = source(index[i + 1]),
        c = source(index[i + 2]);
      if (a === b || b === c || c === a) continue;
      keep[n++] = a;
      keep[n++] = b;
      keep[n++] = c;
    }
    if (!n || n === index.length) return geo;
    const mesh = new globalThis.THREE.BufferGeometry();
    mesh.attributes = geo.attributes;
    mesh.setIndex(new globalThis.THREE.BufferAttribute(keep.subarray(0, n), 1));
    return mesh;
  }
  return pack(geo, root, low, high, weld);
}

function pack(geo, root, low, high, weld, sample, orbital = false) {
  const position = geo.attributes.position, index = geo.index.array;
  const faces = sample && new Set();
  // Reuse the half-full weld table for both directions of the packing
  // map. Draw surviving corners in the original order, numbering each on
  // first use. Hard edges and wear splits still need separate color rows.
  const remap = weld.subarray(0, position.count).fill(0);
  const rows = weld.subarray(position.count);
  const keep = new index.constructor(index.length);
  let n = 0,
    count = 0;
  for (let i = 0; i < index.length; i += 3) {
    const a = root(index[i]),
      b = root(index[i + 1]),
      c = root(index[i + 2]);
    if (a === b || b === c || c === a) continue;
    if (faces) {
      // Keep opposite windings for thin wings. A pile of subpixel
      // fittings that maps onto one face needs only its first surface.
      const size = sample.length;
      const key = a < b && a < c ? a + size * (b + size * c)
        : b < c ? b + size * (c + size * a) : c + size * (a + size * b);
      if (faces.has(key)) continue;
      faces.add(key);
    }
    for (let j = i; j < i + 3; j++) {
      const v = index[j];
      const cell = orbital ? root(v) : v;
      if (!remap[cell]) {
        rows[count] = v;
        remap[cell] = ++count;
      } else if (orbital) {
        const prev = remap[cell] - 1, normal = geo.attributes.normal;
        if (normal.getY(v) > normal.getY(rows[prev])) rows[prev] = v;
      }
      keep[n++] = remap[cell] - 1;
    }
  }
  if (!n || n === index.length) return geo;

  const T = globalThis.THREE;
  const mesh = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(3 * count), 3);
  for (let v = 0; v < count; v++) {
    const i = 3 * root(rows[v]);
    points.setXYZ(v, (low[i] + high[i]) / 2, (low[i + 1] + high[i + 1]) / 2, (low[i + 2] + high[i + 2]) / 2);
  }
  mesh.setAttribute('position', points);
  for (const [name, attr] of Object.entries(geo.attributes)) {
    if (name === 'position') continue;
    // The instance streams remain live across tiers and both passes.
    if (attr.isInstancedBufferAttribute) {
      mesh.setAttribute(name, attr);
      continue;
    }
    const array = new attr.array.constructor(count * attr.itemSize);
    const packed = new T.BufferAttribute(array, attr.itemSize, attr.normalized);
    // Keep a cell on one articulated joint, leaving each original
    // corner its own paint and split normal.
    const bind = sample && name === 'joint';
    for (let v = 0; v < count; v++) packed.copyAt(v, attr, bind ? sample[root(rows[v])] : rows[v]);
    // Average the subpixel surfaces. A tiny running light must not
    // become a whole glowing wing when the two land in the same cell.
    if (orbital && (name === 'color' || name === 'glow')) {
      const sum = new Float64Array(4 * count);
      for (let i = 0; i < attr.count; i++) {
        const j = 4 * (remap[root(i)] - 1);
        if (j < 0) continue;
        const weight = 1 + geo.attributes.normal.getY(i) * .8;
        for (let k = 0; k < 3; k++) sum[j + k] += weight * attr.array[3 * i + k];
        sum[j + 3] += weight;
      }
      for (let i = 0; i < count; i++)
        for (let k = 0; k < 3; k++) array[3 * i + k] = sum[4 * i + k] / sum[4 * i + 3];
    }
    mesh.setAttribute(name, packed);
  }
  // WebGL reserves 0xffff for primitive restart with 16-bit indices.
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  mesh.setIndex(new T.BufferAttribute(new Index(keep.subarray(0, n)), 1));
  return mesh;
}

// Three culls back faces after running the vertex shader. In a column,
// many plates face away from every eye in the batch. Keep one ordered
// index view per projection, sharing all static and animated vertex data.
const facing = new WeakMap();
// Keep short squads and small fittings on their shared immutable index.
const columnSize = 8;
const minFaces = 128;
function facingNormals(source) {
  const { position, _track, _drive, gaitBone } = source.attributes;
  const motion = _track ?? _drive ?? gaitBone;
  const channel = gaitBone ? 0 : 2;
  const animated = (v) => motion.array[v * motion.itemSize + channel];
  const index = source.index.array;
  const normals = new Float32Array(index.length);
  const p = position.array;
  for (let i = 0; i < index.length; i += 3) {
    const u = index[i], v = index[i + 1], w = index[i + 2];
    // Zero normal retains moving corners and mixed seams. Foragers
    // explicitly bind joint zero to the identity in both pose palettes.
    if (motion && (animated(u) || animated(v) || animated(w))) continue;
    // A cut can introduce an entire hull and its welded shadow at once.
    // Read packed positions directly and match Vector3.normalize on zero-area faces.
    const a = 3 * u, b = 3 * v, c = 3 * w;
    const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
    const X = p[c] - p[a], Y = p[c + 1] - p[a + 1], Z = p[c + 2] - p[a + 2];
    const nx = y * Z - z * Y, ny = z * X - x * Z, nz = x * Y - y * X;
    const scale = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
    normals[i] = nx * scale;
    normals[i + 1] = ny * scale;
    normals[i + 2] = nz * scale;
  }
  if (!source.boundingSphere) source.computeBoundingSphere();
  const sphere = source.boundingSphere;
  return { normals, radius: sphere.center.length() + sphere.radius };
}

function facingState(source, shared) {
  const cached = facing.get(source);
  if (cached) return cached;
  const T = globalThis.THREE;
  const { normals, radius } = shared ?? facingNormals(source);
  const index = source.index.array;
  const view = new T.BufferGeometry();
  view.attributes = source.attributes;
  view.setIndex(new T.BufferAttribute(new index.constructor(index.length), 1).setUsage(T.DynamicDrawUsage));
  const state = {
    normals, view, radius,
    direction: new T.Vector3(), bounds: new T.Box3(), previous: new T.Box3(),
  };
  facing.set(source, state);
  return state;
}

function usesFacing(material, count, source) {
  if (!source.index || source.index.count < 3 * minFaces) return false;
  const { gaitBone, _drive, _iris } = source.attributes;
  return (count >= 4 || _drive) && (!gaitBone || material.userData.foragerRig) &&
    !_iris && material.side === globalThis.THREE.FrontSide && !material.wireframe && !material.transparent;
}

export function facingGeometry(mesh, source, eye, directional = false) {
  const { material, count } = mesh;
  if (!eye || !count || !usesFacing(material, count, source)) return source;
  const state = facingState(source);
  const { bounds, previous, direction, view, normals } = state;
  bounds.makeEmpty();
  let nearest = Infinity;
  // Field poses are rigid. Apply the transposed rotation directly to
  // each ray without copying or inverting a matrix for every surface.
  const m = mesh.instanceMatrix.array;
  for (let i = 0; i < count * 16; i += 16) {
    const x = directional ? eye.x : eye.x - m[i + 12];
    const y = directional ? eye.y : eye.y - m[i + 13];
    const z = directional ? eye.z : eye.z - m[i + 14];
    direction.set(
      x * m[i] + y * m[i + 1] + z * m[i + 2],
      x * m[i + 4] + y * m[i + 5] + z * m[i + 6],
      x * m[i + 8] + y * m[i + 9] + z * m[i + 10],
    );
    if (!directional) nearest = Math.min(nearest, direction.lengthSq());
    bounds.expandByPoint(direction.normalize());
  }
  // The difference between n·eye and n·(eye - vertex), divided by
  // eye distance, is at most radius / distance for a unit normal.
  const { min, max } = bounds;
  // Leave grazing faces to the rasterizer, including in the sun pass.
  const margin = Math.ceil((16 * state.radius) / Math.sqrt(nearest)) / 16 + 0.04;
  // Reuse a slightly padded envelope while every new angle fits.
  // Tighten it when a cut or a departing outlier narrows the column.
  if (
    state.margin === margin && previous.containsBox(bounds) &&
    previous.min.distanceToSquared(min) + previous.max.distanceToSquared(max) < 0.25
  ) return state.output;
  bounds.expandByScalar(0.035);
  previous.copy(bounds);
  state.margin = margin;
  const index = source.index.array, out = view.index.array;
  let n = 0;
  for (let i = 0; i < index.length; i += 3) {
    const x = normals[i], y = normals[i + 1], z = normals[i + 2];
    const dot =
      x * (x < 0 ? min.x : max.x) + y * (y < 0 ? min.y : max.y) + z * (z < 0 ? min.z : max.z);
    if (dot < -margin) continue;
    out[n++] = index[i];
    out[n++] = index[i + 1];
    out[n++] = index[i + 2];
  }
  // Opposing headings may require every triangle. Leave that immutable
  // index on the GPU instead of resubmitting an identical copy each turn.
  state.output = n === index.length ? source : view;
  if (state.output === source) return source;
  view.drawRange.count = n;
  if (n) {
    view.index.updateRange.count = n;
    view.index.needsUpdate = true;
  }
  return view;
}

// The main batch owns pose evaluation and the independent caster rows.
// A long column can straddle several detail levels. Partition only color
// rows after animation, keeping pose, wear, damage and suspension together.
export function columnDetail(scene, bodies, condition, select) {
  const T = globalThis.THREE;
  const cache = new Map();
  const spans = new Float32Array(condition.count);
  function create(level) {
    const state = select.formation ? null : condition.clone();
    const meshes = level.map((source, i) => {
      // Share static buffers, including the index, with the prepared tier.
      // A shallow geometry view owns only the instance streams.
      const geo = new T.BufferGeometry();
      geo.index = source.index;
      geo.attributes = { ...source.attributes, surfaceState: state };
      if (geo.attributes.gait) geo.attributes.gait = geo.attributes.gait.clone();
      // Keep the precomputed face normals. Each split still owns its
      // writable index because the formations can face opposite ways.
      const prepared = facing.get(source);
      if (prepared) facingState(geo, prepared);
      const mesh = new T.InstancedMesh(geo, bodies[i].material, state?.count ?? 0);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled = false;
      mesh.receiveShadow = bodies[i].receiveShadow;
      if (mesh.material.transparent)
        mesh.renderOrder = select.tiers.findIndex(([limit]) => select(limit) === level) - select.tiers.length;
      mesh.visible = false;
      mesh.count = 0;
      scene.add(mesh);
      return mesh;
    });
    const group = { state, meshes, sources: meshes.map((mesh) => mesh.geometry) };
    cache.set(level, group);
    return group;
  }

  // Formation hull and glazing use the same rigid transform. Grow their
  // shared rows before the first write of a new view. A telephoto shot may
  // show only a few dozen actors from a deployment of tens of thousands.
  function reserve(group, count) {
    if (group.state?.count >= count) return;
    const capacity = Math.min(condition.count, T.MathUtils.ceilPowerOfTwo(count));
    const stream = size => new T.InstancedBufferAttribute(new Float32Array(capacity * size), size)
      .setUsage(T.DynamicDrawUsage);
    group.state = stream(condition.itemSize);
    const matrices = stream(16);
    for (const mesh of group.meshes) {
      mesh.instanceMatrix = matrices;
      mesh.geometry.setAttribute('surfaceState', group.state);
    }
  }

  function upload(buffer, count) {
    buffer.updateRange.count = count * buffer.itemSize;
    buffer.needsUpdate = true;
  }
  // Prune after tier selection and facing analysis. Dropping an actor
  // earlier can reorder transparent wings and change another hull's index.
  const hidden = new Set();
  function trim(meshes, state, count) {
    if (!hidden.size) return count;
    let n = 0;
    for (let i = 0; i < count; i++) {
      if (hidden.has(state.getX(i))) continue;
      if (n !== i) {
        state.copyAt(n, state, i);
        for (let j = 0; j < meshes.length; j++) {
          const m = meshes[j].instanceMatrix;
          if (!j || m !== meshes[0].instanceMatrix) m.copyAt(n, m, i);
        }
      }
      n++;
    }
    for (const b of meshes) b.count = n;
    return n;
  }
  return {
    spans, hidden,
    reset() {
      hidden.clear();
      for (const { meshes } of cache.values())
        for (const b of meshes) {
          b.visible = false;
          b.count = 0;
        }
    },
    split(near, count, camera) {
      // Grand formations overlap in depth. Sort their glass back to
      // front by tier instead of letting one canopy promote a whole wing.
      if (select.formation ? count < 2 || near === select(0) : count < columnSize || bodies.some((b) => b.material.transparent)) {
        for (let j = 0; j < bodies.length; j++) {
          const b = bodies[j];
          b.geometry = facingGeometry(b, near[j], camera?.position);
        }
        return trim(bodies, condition, count);
      }
      let kept = 0;
      for (let i = 0; i < count; i++) {
        const tier = select(spans[i]);
        const group = tier === near ? null : cache.get(tier) ?? create(tier);
        const target = group?.meshes ?? bodies;
        const row = group ? target[0].count : kept++;
        if (!group && row === i) continue;
        if (group && !row) reserve(group, count);
        (group?.state ?? condition).copyAt(row, condition, i);
        for (let j = 0; j < bodies.length; j++) {
          const to = target[j], from = bodies[j];
          if (!j || to.instanceMatrix !== target[0].instanceMatrix)
            to.instanceMatrix.copyAt(row, from.instanceMatrix, i);
          if (from.step) to.geometry.attributes.gait.copyAt(row, from.geometry.attributes.gait, i);
          if (group) to.count++;
        }
      }
      for (let j = 0; j < bodies.length; j++) {
        const b = bodies[j];
        b.count = kept;
        b.geometry = facingGeometry(b, near[j], camera?.position);
      }
      for (const { meshes, state, sources } of cache.values()) {
        if (!meshes[0].count) continue;
        for (let j = 0; j < meshes.length; j++)
          meshes[j].geometry = facingGeometry(meshes[j], sources[j], camera?.position);
        const n = trim(meshes, state, meshes[0].count);
        if (!n) continue;
        upload(state, n);
        for (let j = 0; j < meshes.length; j++) {
          const mesh = meshes[j];
          mesh.visible = true;
          if (!j || mesh.instanceMatrix !== meshes[0].instanceMatrix) upload(mesh.instanceMatrix, n);
          if (mesh.geometry.attributes.gait) upload(mesh.geometry.attributes.gait, n);
        }
      }
      return trim(bodies, condition, kept);
    },
  };
}
