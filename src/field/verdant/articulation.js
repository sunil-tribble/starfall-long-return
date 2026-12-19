// Each rigid part keeps its Blender transform as a joint. Vertices carry a
// single full-strength weight, so batching cannot bend the armour at hinges.
const T = globalThis.THREE;

function bindGeometry(parts, bones) {
  const geometry = new T.BufferGeometry();
  let total = 0,
    faces = 0;
  for (const item of parts) {
    const g = item.geometry;
    total += g.attributes.position.count;
    faces += g.index?.count ?? g.attributes.position.count;
  }
  const p = new Float32Array(total * 3),
    n = new Float32Array(total * 3),
    uv = new Float32Array(total * 2);
  const indices = total > 65535 ? new Uint32Array(faces) : new Uint16Array(faces);
  const joints = new Uint16Array(total * 4),
    weights = new Uint8Array(total * 4);
  let begin = 0,
    k = 0;
  for (const o of parts) {
    // Bake non-uniform scale and its inverse transpose into the rest mesh.
    // Later poses are rigid deltas in bind space, shared by every material.
    const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const { position, normal, uv: map } = g.attributes;
    p.set(position.array, begin * 3);
    n.set(normal.array, begin * 3);
    if (map) uv.set(map.array, begin * 2);
    const bone = bones.get(o);
    for (let j = begin; j < begin + position.count; j++) {
      joints[j * 4] = bone;
      weights[j * 4] = 255;
    }
    const count = g.index?.count ?? position.count;
    const order = o.matrixWorld.determinant() < 0 ? [2, 1] : [1, 2];
    for (let i = 0; i < count; i += 3) {
      indices[k++] = begin + (g.index?.getX(i) ?? i);
      for (const offset of order) indices[k++] = begin + (g.index?.getX(i + offset) ?? i + offset);
    }
    begin += position.count;
    g.dispose();
  }
  geometry.setIndex(new T.BufferAttribute(indices, 1));
  geometry.setAttribute('position', new T.BufferAttribute(p, 3));
  geometry.setAttribute('normal', new T.BufferAttribute(n, 3));
  geometry.setAttribute('uv', new T.BufferAttribute(uv, 2));
  geometry.setAttribute('skinIndex', new T.BufferAttribute(joints, 4));
  geometry.setAttribute('skinWeight', new T.BufferAttribute(weights, 4, true));
  return geometry;
}

export function articulate(root) {
  root.updateWorldMatrix(true, true);
  const buckets = new Map(),
    bones = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
    const { material: m, geometry: g } = o;
    if (
      !m.isMeshStandardMaterial ||
      m.transparent ||
      m.vertexColors ||
      !g.attributes.normal ||
      g.attributes.position.isInterleavedBufferAttribute ||
      g.attributes.position.normalized ||
      !m.name ||
      g.groups.length ||
      o.morphTargetInfluences
    )
      return;
    const key = [
      m.name,
      m.color.getHex(),
      m.metalness,
      m.roughness,
      m.emissive.getHex(),
      m.map?.uuid,
      o.castShadow,
      o.receiveShadow,
    ].join('/');
    const group = buckets.get(key) ?? [];
    group.push(o);
    buckets.set(key, group);
  });
  for (const batch of buckets.values()) if (batch.length > 1) for (const o of batch) bones.set(o, bones.size);
  if (bones.size < 4 || bones.size > 65535) return;
  const skin = new T.Skeleton([...bones.keys()]);
  for (const batch of buckets.values()) {
    if (batch.length < 2) continue;
    const source = batch[0];
    const part = new T.SkinnedMesh(bindGeometry(batch, bones), source.material);
    part.name = 'Articulation / ' + source.material.name;
    part.bind(skin, new T.Matrix4());
    part.frustumCulled = false;
    part.castShadow = source.castShadow;
    part.receiveShadow = source.receiveShadow;
    // Keep local matrices and authored parent chains available to animation.
    // Only the consolidated surfaces take part in the colour and depth passes.
    for (const obj of batch) obj.layers.disableAll();
    root.add(part);
  }
}
