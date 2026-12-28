// Shared finish work for Cairn's procedural shipyard. The workshop emits
// intentionally split triangles so paint wear can find each plate edge. A
// normal per triangle made the rolled castings read as faceted game props,
// though: this restores the broad, continuous highlights of sintered ceramic
// and machined steel while preserving real hard seams.
//
// The normal solve is area weighted.  A tiny bolt or bevel triangle must not
// tilt the reflection on an entire mantlet: that is the tell that makes a
// dense procedural chassis still look low-poly in a close cinematic lens.
const T = globalThis.THREE;

const key = (x, y, z) =>
  `${Math.round(x * 100000)},${Math.round(y * 100000)},${Math.round(z * 100000)}`;

export function smoothHardSurface(geometry, crease = 0.5) {
  const position = geometry.getAttribute('position');
  if (!position || geometry.index || position.count % 3) {
    geometry.computeVertexNormals();
    return geometry;
  }

  const faces = new Float32Array(position.count * 3);
  const areas = new Float32Array(position.count);
  const atVertex = new Map();
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), normal = new T.Vector3();
  for (let i = 0; i < position.count; i += 3) {
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);
    normal.crossVectors(b.sub(a), c.sub(a));
    // Preserve the pre-normalization magnitude as the local face weight.
    // Clamping prevents a large hull quad from erasing every intentional
    // rolled edge while still letting it outrank micro greebles.
    const area = Math.min(12, Math.sqrt(normal.lengthSq())) || 1;
    if (normal.lengthSq() > 1e-12) normal.normalize();
    for (let j = 0; j < 3; j++) {
      const offset = (i + j) * 3;
      faces[offset] = normal.x;
      faces[offset + 1] = normal.y;
      faces[offset + 2] = normal.z;
      areas[i + j] = area;
      const p = position.array;
      const id = key(p[offset], p[offset + 1], p[offset + 2]);
      const peers = atVertex.get(id);
      if (peers) peers.push(i + j);
      else atVertex.set(id, [i + j]);
    }
  }

  const normals = new Float32Array(position.count * 3);
  for (const peers of atVertex.values()) {
    for (const vertex of peers) {
      const offset = vertex * 3;
      const x = faces[offset], y = faces[offset + 1], z = faces[offset + 2];
      let nx = 0, ny = 0, nz = 0;
      for (const other of peers) {
        const o = other * 3;
        if (x * faces[o] + y * faces[o + 1] + z * faces[o + 2] >= crease) {
          const weight = areas[other];
          nx += faces[o] * weight;
          ny += faces[o + 1] * weight;
          nz += faces[o + 2] * weight;
        }
      }
      const length = Math.hypot(nx, ny, nz) || 1;
      normals[offset] = nx / length;
      normals[offset + 1] = ny / length;
      normals[offset + 2] = nz / length;
    }
  }
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  return geometry;
}

// Physical clearcoat is reserved for the small number of exposed armor
// materials. Structural metals stay standard materials, so a field battle
// does not create a new expensive shader family for every bolt and hose.
export function ceramicMaterial(name, color, roughness = 0.31, clearcoat = 0.38) {
  const material = new T.MeshPhysicalMaterial({
    color,
    metalness: 0.12,
    roughness,
    clearcoat,
    clearcoatRoughness: Math.min(0.62, roughness + 0.16),
  });
  material.name = `Combine ${name}`;
  return material;
}
