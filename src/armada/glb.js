// Portable, self-contained review meshes. Keep one primitive per modeled
// material and preserve the motion channels in glTF node extras. Lighting,
// world effects and the live material shaders belong to the game.
import { mechanism, siteSegment } from '../field/citadel.js';

const T = globalThis.THREE;
const align = (n) => (n + 3) & ~3;

export function exportGLB(object, unit) {
  object.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(object, true);
  const origin = box.getCenter(new T.Vector3());
  origin.y = box.min.y;
  const longest = Math.max(...box.getSize(new T.Vector3()).toArray());
  const doc = {
    asset: { version: '2.0', generator: 'STARFALL Shipyard' },
    scene: 0,
    scenes: [{ name: unit.name, nodes: [0] }],
    nodes: [{ name: unit.name, children: [], extras: { role: unit.role, normalizedSpan: 1 } }],
    meshes: [],
    materials: [],
    buffers: [],
    bufferViews: [],
    accessors: [],
  };
  const reservoir = new Set();
  if (unit.facility) object.getObjectByName('Reservoir')?.traverse((m) => reservoir.add(m));
  const chunks = [],
    styles = new Map();
  let bytes = 0;
  function store(a, width, type, target, ranges) {
    const view = doc.bufferViews.push({ buffer: 0, byteOffset: bytes, byteLength: a.byteLength, target }) - 1;
    chunks.push([bytes, new Uint8Array(a.buffer, a.byteOffset, a.byteLength)]);
    bytes += align(a.byteLength);
    return (
      doc.accessors.push({
        bufferView: view,
        componentType: type,
        count: a.length / width,
        type: ['', 'SCALAR', 'VEC2', 'VEC3', 'VEC4'][width],
        ...ranges,
      }) - 1
    );
  }
  function style(m, name) {
    if (styles.has(m)) return styles.get(m);
    const emit = m.emissive.clone().multiplyScalar(m.emissiveIntensity);
    const power = Math.max(...emit.toArray(), 1);
    const record = {
      name: m.name || name,
      doubleSided: true,
      pbrMetallicRoughness: {
        baseColorFactor: [...m.color.toArray(), m.opacity],
        metallicFactor: m.metalness,
        roughnessFactor: m.roughness,
      },
      emissiveFactor: emit.multiplyScalar(1 / power).toArray(),
    };
    if (m.transparent) record.alphaMode = 'BLEND';
    if (power > 1) {
      doc.extensionsUsed = ['KHR_materials_emissive_strength'];
      record.extensions = { KHR_materials_emissive_strength: { emissiveStrength: power } };
    }
    const id = doc.materials.push(record) - 1;
    styles.set(m, id);
    return id;
  }
  object.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const name = mesh.name || unit.name + ' ' + (doc.meshes.length + 1);
    const geo = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld);
    geo.translate(-origin.x, -origin.y, -origin.z);
    geo.scale(1 / longest, 1 / longest, 1 / longest);
    geo.computeBoundingBox();
    const { position, normal, color } = geo.attributes;
    const count = position.count;
    const bounds = { min: geo.boundingBox.min.toArray(), max: geo.boundingBox.max.toArray() };
    if (!count || !Number.isFinite(longest) || longest <= 0) throw Error('Invalid geometry in ' + name);
    const attributes = { POSITION: store(position.array, 3, 5126, 34962, bounds) };
    if (normal) {
      // Pinched surfaces can end in a zero-area fan at the very last sample.
      for (let i = 0; i < count; i++)
        if (!normal.getX(i) && !normal.getY(i) && !normal.getZ(i)) normal.setXYZ(i, 0, 1, 0);
      attributes.NORMAL = store(normal.array, 3, 5126, 34962);
    }
    if (color) {
      // Store linear pigments at 16 bits to keep tonal separation in dark chitin.
      const channel = new Uint16Array(4 * count);
      for (let i = 0; i < count; i++) {
        for (let c = 0; c < 3; c++)
          channel[4 * i + c] = Math.round(
            65535 * Math.max(0, Math.min(1, color.array[i * color.itemSize + c])),
          );
        channel[4 * i + 3] = 65535;
      }
      attributes.COLOR_0 = store(channel, 4, 5123, 34962, { normalized: true });
    }
    const primitive = { attributes, material: style(mesh.material, name) };
    if (geo.index || mesh.matrixWorld.determinant() < 0) {
      const Index = count > 65534 ? Uint32Array : Uint16Array;
      const indices = geo.index ? new Index(geo.index.array) : Index.from({ length: count }, (_, i) => i);
      if (mesh.matrixWorld.determinant() < 0)
        for (let i = 0; i < indices.length; i += 3) {
          const a = indices[i + 1];
          indices[i + 1] = indices[i + 2];
          indices[i + 2] = a;
        }
      primitive.indices = store(indices, 1, Index === Uint16Array ? 5123 : 5125, 34963);
    }
    const node = { name, mesh: doc.meshes.push({ name, primitives: [primitive] }) - 1 };
    if (unit.site) {
      const { motion, pivot } = mechanism(mesh);
      node.extras = { segment: siteSegment(mesh), motion };
      if (reservoir.has(mesh)) node.extras.reservoir = true;
      if (pivot) {
        const axis = Array.isArray(pivot) ? new T.Vector3(...pivot) : pivot;
        node.extras.pivot = axis
          .sub(origin)
          .multiplyScalar(1 / longest)
          .toArray();
      }
    } else
      for (let m = mesh; m; m = m.parent)
        if (m.userData.motion) {
          const v = m.userData.pivot ?? [0, 0, 0];
          const pivot = Array.isArray(v) ? new T.Vector3(...v) : v.clone();
          pivot
            .applyMatrix4(object.matrixWorld)
            .sub(origin)
            .multiplyScalar(1 / longest);
          node.extras = { motion: m.userData.motion, pivot: pivot.toArray() };
          break;
        }
    doc.nodes[0].children.push(doc.nodes.push(node) - 1);
    geo.dispose();
  });
  if (unit.site) {
    // Mesh vertices are baked in normalized review space. Keep attachment points
    // there as well so the aiming layers can be posed after a GLB round trip.
    object.traverse((point) => {
      if (!/^(Core|Wake\d+|Exhaust\d+|YawAnchor|ElevationAnchor|FocusAnchor)$/.test(point.name)) return;
      const position = point
        .getWorldPosition(new T.Vector3())
        .sub(origin)
        .multiplyScalar(1 / longest);
      const node = { name: point.name, translation: position.toArray() };
      doc.nodes[0].children.push(doc.nodes.push(node) - 1);
    });
  }
  doc.buffers.push({ byteLength: bytes });
  const json = new TextEncoder().encode(JSON.stringify(doc)),
    size = align(json.length);
  const data = new Uint8Array(28 + size + bytes),
    view = new DataView(data.buffer);
  const word = (i, v) => view.setUint32(i, v, true);
  word(0, 0x46546c67);
  word(4, 2);
  word(8, data.length);
  word(12, size);
  word(16, 0x4e4f534a);
  data.fill(32, 20, 20 + size);
  data.set(json, 20);
  word(20 + size, bytes);
  word(24 + size, 0x004e4942);
  for (const [offset, chunk] of chunks) data.set(chunk, 28 + size + offset);
  return data;
}
