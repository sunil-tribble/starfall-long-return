// The same sculpts drive the articulated viewer, close battles and the army batches.
import { byId } from "../grand/champions.mjs";
import { build as divine } from "./divine.mjs";
import { finishCairn } from "../src/armada/cairn.mjs";
import { penumbra } from "./penumbra.mjs";
import { patinate } from "./armor-patina.mjs";
import { build as armor } from "./armor.mjs";
import { build as beasts } from "./beasts.mjs";
import { build as fleet } from "./fleet.mjs";
import { build as machines } from "./machines.mjs";
import { build as palaces } from "./palaces.mjs";
import { castFor, castModel, dress } from "./cast.mjs";
const T = globalThis.THREE;
T.ColorManagement.legacyMode = false;
const builders = {
  1: machines,
  2: armor,
  3: armor,
  4: beasts,
  5: armor,
  6: machines,
  7: fleet,
  8: armor,
  9: beasts,
  10: machines,
  11: fleet,
  12: fleet,
  17: divine,
};

const factoryOf = (id) => (byId[id] ? armor : builders[+id.slice(1)]);

// A figure is the meta record of a painted casting that wears this rig. The
// recorded bounds of the full sculpt keep its scale and its stride.
function sculpt(id, detail, side, figure) {
  const factory = factoryOf(id);
  const raw = figure?.box ? armor(id, detail, castFor(id).near && detail > 1 ? "near" : "rank") : factory ? factory(id, detail) : palaces(id, side, detail);
  // Painted castings bring their own shading. The volume bake would clone
  // their materials and lose the shader that reads their sheets.
  const { portrait, casting } = raw.userData;
  const castings = portrait ? [portrait] : [];
  raw.traverse((o) => {
    if (o.isSkinnedMesh) castings.push(o);
  });
  const apart = castings.map((o) => [o, o.parent]);
  for (const [o] of apart) o.removeFromParent();
  if (detail === 2) {
    // Starfall's volume bake shades the seams under armor. Preserve pigments
    // already painted by the sculptor and keep shared source geometry clean.
    const painted = new Map();
    raw.traverse((o) => {
      if (!o.isMesh) return;
      o.geometry = o.geometry.clone();
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      if (o.geometry.attributes.color) painted.set(o.geometry, o.geometry.attributes.color);
    });
    finishCairn(raw, true);
    for (const [g, c] of painted) {
      const ao = g.attributes.color;
      if (c === ao) continue;
      for (let i = 0; i < ao.count; i++) {
        const k = ao.getX(i);
        ao.setXYZ(i, k * c.getX(i), k * c.getY(i), k * c.getZ(i));
      }
    }
  }
  for (const [o, parent] of apart) parent.add(o);
  const box = figure?.box
      ? new T.Box3(new T.Vector3(...figure.box[0]), new T.Vector3(...figure.box[1]))
      : new T.Box3().setFromObject(raw),
    c = box.getCenter(new T.Vector3()),
    size = box.getSize(new T.Vector3());
  const k = 1 / Math.max(size.x, size.y, size.z),
    root = new T.Group(),
    pivot = new T.Group();
  pivot.scale.setScalar(k);
  pivot.position.set(-c.x * k, -box.min.y * k, -c.z * k);
  root.name = id;
  root.add(pivot);
  pivot.add(raw);
  root.userData.animate = raw.userData.animate ?? (() => {});
  if (raw.userData.sockets) root.userData.sockets = raw.userData.sockets;
  if (raw.userData.hands) root.userData.hands = raw.userData.hands;
  root.userData.portrait = portrait;
  root.userData.casting = casting;
  root.userData.size = size.multiplyScalar(k);
  root.updateMatrixWorld(true);
  return root;
}

function batch(parent, meshes, detailed = false) {
  let n = 0,
    m = 0;
  for (const { geometry: g } of meshes) {
    n += g.attributes.position.count;
    m += g.index?.count ?? g.attributes.position.count;
  }
  const pos = new Float32Array(n * 3),
    norm = new Float32Array(n * 3),
    col = new Float32Array(n * 3),
    surface = new Float32Array(n * 3);
  // Four normalized bytes for close forged parts only. The crowd palette,
  // skin, UV fabrics and modelGeometry exports keep their existing format.
  const inlay = detailed ? new Uint8Array(n * 4) : null;
  const index = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  const base = parent.matrixWorld.clone().invert(),
    mat = new T.Matrix4(),
    normal = new T.Matrix3(),
    p = new T.Vector3();
  let v = 0,
    i = 0;
  for (const obj of meshes) {
    const g = obj.geometry,
      a = obj.material,
      { position } = g.attributes;
    // A UV portrait supplies its own vertex paint for textureless rank batches.
    const color = g.attributes.batchColor ?? g.attributes.color;
    if (!g.attributes.normal) g.computeVertexNormals();
    mat.multiplyMatrices(base, obj.matrixWorld);
    normal.getNormalMatrix(mat);
    const flip = mat.determinant() < 0,
      ix = g.index?.array;
    const end = ix?.length ?? position.count;
    for (let j = 0; j < end; j += 3) {
      index[i++] = v + (ix ? ix[j] : j);
      const b = j + (flip ? 2 : 1),
        c = j + (flip ? 1 : 2);
      index[i++] = v + (ix ? ix[b] : b);
      index[i++] = v + (ix ? ix[c] : c);
    }
    const tint =
        obj.userData.baseTone != null
          ? new T.Color(obj.userData.baseTone)
          : (a.color ?? { r: 1, g: 1, b: 1 }),
      e = a.emissive;
    const intensity = e ? Math.max(e.r, e.g, e.b) * (a.emissiveIntensity ?? 1) : 0;
    const { rims, band, temper, course, heat } = obj.userData;
    for (let j = 0; j < position.count; j++) {
      if (inlay) {
        const i = v * 4;
        inlay[i] = a.userData.craft ?? 0;
        inlay[i + 1] = rims ? rims[course ? j % course : Math.floor(j / band)] : 114;
        inlay[i + 2] = temper ?? 0;
        inlay[i + 3] = color && !heat ? 255 * Math.min(1, color.getX(j)) : 255;
      }
      const o = v++ * 3;
      p.fromBufferAttribute(position, j).applyMatrix4(mat).toArray(pos, o);
      p.fromBufferAttribute(g.attributes.normal, j).applyNormalMatrix(normal).toArray(norm, o);
      col[o] = tint.r * (color ? color.getX(j) : 1);
      col[o + 1] = tint.g * (color ? color.getY(j) : 1);
      col[o + 2] = tint.b * (color ? color.getZ(j) : 1);
      surface[o] = a.metalness ?? 0.2;
      surface[o + 1] = a.roughness ?? 0.5;
      surface[o + 2] = heat ? intensity * heat[j] : intensity;
    }
  }
  const geom = new T.BufferGeometry();
  for (const [key, data] of Object.entries({ position: pos, normal: norm, color: col, surface }))
    geom.setAttribute(key, new T.BufferAttribute(data, 3));
  if (inlay) geom.setAttribute("inlay", new T.BufferAttribute(inlay, 4, true));
  geom.setIndex(new T.BufferAttribute(index, 1));
  geom.computeBoundingSphere();
  return geom;
}

export function finish() {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    envMapIntensity: 1.2,
  });
  m.onBeforeCompile = patinate;
  return m;
}
const metal = finish(), chased = finish();
chased.onBeforeCompile = (shader) => {
  patinate(shader);
  penumbra(shader);
};
chased.defines = { ...chased.defines, ASTRA_CHASED: 1 };
export function model(id, detail = 1, side = 0) {
  const figure = castFor(id)?.meta;
  if (figure && !figure.box && factoryOf(id) !== divine) return castModel(id);
  const root = sculpt(id, detail, side, figure),
    groups = new Map();
  // Keep the actual pivots referenced by animation closures. Static trim between
  // two pivots is welded in the upper pivot's rest space.
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = o.receiveShadow = true;
    // Preserve the skin shader on exposed surfaces. Keep tiny static
    // details such as fingertips inside the existing joint batches.
    if (o.material.isSkinMaterial && o.geometry.attributes.position.count > 160) {
      // Freeze the projection weights with their coordinates. Using the
      // moving normal would crossfade between pore patterns as an arm turns.
      if (o.material.region === 'body') {
        const { position, normal } = o.geometry.attributes;
        o.geometry.setAttribute('dermis', o.userData.joint ? position.clone() : position);
        o.geometry.setAttribute('dermalAxis', o.userData.joint ? normal.clone() : normal);
      }
      return;
    }
    if (o.userData.joint || o.material.map || o.material.transparent || o.children.length) return;
    let joint = o.parent;
    while (joint !== root && !joint.userData.joint) joint = joint.parent;
    if (!groups.has(joint)) groups.set(joint, []);
    groups.get(joint).push(o);
  });
  for (const [joint, meshes] of groups) {
    const detailed = detail === 2 && meshes.some((o) => o.material.userData.craft);
    const mesh = new T.Mesh(batch(joint, meshes, detailed), detailed ? chased : metal);
    mesh.castShadow = mesh.receiveShadow = true;
    for (const o of meshes) o.removeFromParent();
    joint.add(mesh);
  }
  if (figure?.box) dress(root, id);
  // A champion on the field trades the surface of the ranks for the
  // Armory's while the camera is on him. Nothing else is rebuilt.
  const { casting, portrait } = root.userData;
  const wear = root.userData.wear ?? casting?.userData.refine, shed = root.userData.shed ?? casting?.userData.shed;
  if (wear || portrait) {
    root.userData.refine = (tier) => {
      const body = wear ? wear(tier) : true;
      return (portrait?.userData.refine(tier) ?? true) && body;
    };
    root.userData.shed = (tier) => { shed?.(tier); portrait?.userData.shed(tier); };
  }
  return root;
}
export function modelGeometry(id, detail = 0, side = 0, capture, figure) {
  const root = sculpt(id, detail, side, figure),
    meshes = [];
  root.traverse((o) => {
    if (o.isMesh) meshes.push(o);
  });
  capture?.(root, meshes);
  return batch(root, meshes);
}
