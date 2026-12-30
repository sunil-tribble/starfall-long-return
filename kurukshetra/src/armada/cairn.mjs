import { rollPanels } from '../field/plate-normals.mjs';

// Turn the shipyard's individual plate triangles into rolled metal. Keep the
// split vertices for wear coordinates and leave deliberate armor breaks sharp.
const T = globalThis.THREE;
const next = (i) => (i % 3 === 2 ? i - 2 : i + 1);
function plates({ geometry: g, matrixWorld }, span) {
  const { position } = g.attributes;
  const n = position.count;
  // Normalized 16-bit distances resolve subpixel nicks even on 4K displays.
  const dist = new Uint16Array(n * 3).fill(65535);
  g.setAttribute('plate', new T.BufferAttribute(dist, 3, true));
  // Indexed lathed parts already have authored normals and split end caps.
  if (g.index) return;
  const p = position.array;
  const interior = new Uint8Array(n);
  // Two triangles can share a corner without sharing an edge. Check both
  // endpoints and the winding before suppressing wear at a seam.
  function join(u, v) {
    const i = next(u) * 3,
      j = next(next(v)) * 3;
    if (p[i] === p[j] && p[i + 1] === p[j + 1] && p[i + 2] === p[j + 2]) {
      interior[u] = interior[j / 3] = 1;
    }
  }
  rollPanels(g.attributes, (u, v) => {
    join(u, v);
    join(v, u);
  });
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  const basis = new T.Matrix3().setFromMatrix4(matrixWorld);
  for (let i = 0; i < n; i++) {
    if (interior[i]) continue;
    const k = i * 3,
      end = next(i),
      opposite = next(end);
    // Interpolating all three altitudes yields true distance to the closest
    // exposed edge. This keeps scratches off the diagonal of a planar quad.
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, end).sub(a).applyMatrix3(basis);
    c.fromBufferAttribute(position, opposite).sub(a).applyMatrix3(basis);
    const channel = opposite % 3;
    dist[k + channel] = dist[end * 3 + channel] = 0;
    const altitude = c.cross(b).length() / Math.max(b.length(), 1e-8);
    dist[opposite * 3 + channel] = Math.min(65535, Math.round((65535 * altitude) / span));
  }
}

// Bake contact shading once per detailed model. A summed volume of occupied
// cells estimates how much of the hemisphere above a surface is obstructed.
const N = 96,
  slice = N * N;
function volume(meshes, box, span) {
  const grid = new Uint32Array(N * slice);
  const scale = (N - 24) / span;
  const a = new T.Vector3(),
    b = new T.Vector3(),
    c = new T.Vector3();
  const origin = box.min.clone().multiplyScalar(-scale).addScalar(12);
  function point(out, mesh, i) {
    return out
      .fromBufferAttribute(mesh.geometry.attributes.position, i)
      .applyMatrix4(mesh.matrixWorld)
      .multiplyScalar(scale)
      .add(origin);
  }
  function mark(x, y, z) {
    grid[Math.floor(x) + Math.floor(y) * N + Math.floor(z) * slice] = 1;
  }
  for (const mesh of meshes) {
    const g = mesh.geometry,
      idx = g.index?.array;
    const count = idx?.length ?? g.attributes.position.count;
    for (let i = 0; i < count; i += 3) {
      point(a, mesh, idx ? idx[i] : i);
      point(b, mesh, idx ? idx[i + 1] : i + 1).sub(a);
      point(c, mesh, idx ? idx[i + 2] : i + 2).sub(a);
      const steps = Math.ceil(Math.max(b.length(), c.length()));
      if (steps <= 1) {
        mark(a.x, a.y, a.z);
        continue;
      }
      b.divideScalar(steps);
      c.divideScalar(steps);
      for (let u = 0; u <= steps; u++) {
        for (let v = 0; v <= steps - u; v++)
          mark(a.x + b.x * u + c.x * v, a.y + b.y * u + c.y * v, a.z + b.z * u + c.z * v);
      }
    }
  }
  for (let z = 0; z < N; z++)
    for (let y = 0; y < N; y++) {
      let row = 0;
      for (let x = 0, k = z * slice + y * N; x < N; x++, k++) {
        row += grid[k];
        grid[k] =
          row + (y ? grid[k - N] : 0) + (z ? grid[k - slice] : 0) - (y && z ? grid[k - N - slice] : 0);
      }
    }
  function density(d) {
    const x = Math.floor(a.x + b.x * d * 0.6 + d * 0.5),
      y = Math.floor(a.y + b.y * d * 0.6 + d * 0.5),
      z = Math.floor(a.z + b.z * d * 0.6 + d * 0.5);
    const k = x + N * y + slice * z,
      j = k - d * slice;
    const xy = d + N * d;
    return (
      (grid[k] -
        grid[k - d] -
        grid[k - N * d] +
        grid[k - xy] -
        grid[j] +
        grid[j - d] +
        grid[j - N * d] -
        grid[j - xy]) /
      (d * d * d)
    );
  }
  const nm = new T.Matrix3();
  const materials = new Map();
  for (const mesh of meshes) {
    const g = mesh.geometry,
      mat = mesh.material;
    if (mat.emissiveIntensity > 0 && mat.emissive.getHex() !== 0) continue;
    if (!materials.has(mat)) materials.set(mat, Object.assign(mat.clone(), { vertexColors: true }));
    mesh.material = materials.get(mat);
    nm.getNormalMatrix(mesh.matrixWorld);
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) {
      point(a, mesh, i / 3);
      b.fromBufferAttribute(g.attributes.normal, i / 3).applyNormalMatrix(nm);
      const shade = Math.max(0.39, 1 - 0.77 * density(4) - 0.69 * density(8));
      colors[i] = colors[i + 1] = colors[i + 2] = shade;
    }
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
  }
}

export function finishCairn(root, detail) {
  root.updateMatrixWorld(true);
  const meshes = [];
  root.traverse((m) => {
    if (m.isMesh) meshes.push(m);
  });
  const box = new T.Box3().setFromObject(root, true);
  const dims = box.getSize(new T.Vector3());
  const span = Math.max(dims.x, dims.y, dims.z);
  for (const m of meshes) plates(m, span);
  if (detail) volume(meshes, box, span);
  return root;
}
