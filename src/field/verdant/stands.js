// The traffic solver keeps references to the original matrices by cell. Keep
// that storage stable, and compact only the rows sent to each projection.
const T = globalThis.THREE;
const planting = new WeakMap();
export function queueStand(scene, geometry, cells) {
  if (!cells.length) return;
  if (!planting.has(scene)) planting.set(scene, []);
  planting.get(scene).push({ geometry, cells });
}

// Intersect the caster’s swept sphere with the eye frustum. A directional
// atlas can only shade receivers in its own finite projection too, so an
// optional receiver frustum bounds the sweep to their real overlap. Normal
// bias and the PCF kernel can reach slightly to either side of the geometry.
export function reachesView(sphere, camera, ray, pad, receiver) {
  let entry = 0,
    exit = Infinity;
  for (let f = 0; f < (receiver ? 2 : 1); f++) {
    const planes = (f ? receiver : camera).planes;
    for (const plane of planes) {
      const d = plane.distanceToPoint(sphere.center) + sphere.radius + pad;
      const speed = plane.normal.dot(ray);
      if (speed < 0) exit = Math.min(exit, -d / speed);
      else if (speed > 0) entry = Math.max(entry, -d / speed);
      else if (d < 0) return false;
      if (exit < entry) return false;
    }
  }
  return true;
}

function stand(scene, { geometry, cells }, add) {
  const source = cells[0];
  const n = cells.reduce((sum, cell) => sum + cell.count, 0);
  const mesh = new T.InstancedMesh(geometry, source.material, n);
  mesh.frustumCulled = false;
  mesh.castShadow = source.castShadow;
  mesh.receiveShadow = source.receiveShadow;
  mesh.customDepthMaterial = source.customDepthMaterial;
  const local = geometry.boundingSphere;
  // Allow the whole tip excursion of the strongest marshWind gust, even
  // between CPU updates. The traffic solver can shear the vertical axis.
  const extent = local.radius + local.center.length();
  const extra = mesh.customDepthMaterial ? 0.29 * extent * extent : 0;
  const bounds = [];
  for (const cell of cells) {
    scene.remove(cell);
    for (let i = 0; i < cell.count; i++) bounds.push(new T.Sphere());
  }
  scene.add(mesh);
  const buffer = (width) =>
    new T.InstancedBufferAttribute(new Float32Array(n * width), width).setUsage(T.DynamicDrawUsage);
  const view = { matrices: mesh.instanceMatrix.setUsage(T.DynamicDrawUsage), colors: buffer(3), count: 0 };
  const sun = mesh.castShadow && { matrices: buffer(16), count: 0 };
  const matrix = new T.Matrix4();
  const versions = new Int32Array(cells.length).fill(-1);
  const clusters = cells.map(() => new T.Sphere());
  function upload(pass, frustum, camera, ray, pad) {
    let count = 0,
      row = 0;
    const to = pass.matrices.array,
      colors = pass.colors?.array;
    for (let c = 0; c < cells.length; c++) {
      const cell = cells[c],
        cluster = clusters[c];
      // A distant hillside can hold thousands of stems. Reject its cells
      // before visiting individual rows, preserving the source draw order.
      if (!frustum.intersectsSphere(cluster) || (ray && !reachesView(cluster, camera, ray, pad, frustum))) {
        row += cell.count;
        continue;
      }
      const from = cell.instanceMatrix.array,
        rgb = cell.instanceColor.array;
      for (let i = 0; i < cell.count; i++, row++) {
        if (!frustum.intersectsSphere(bounds[row])) continue;
        if (ray && !reachesView(bounds[row], camera, ray, pad, frustum)) continue;
        for (let j = 0; j < 16; j++) to[16 * count + j] = from[16 * i + j];
        if (colors) for (let j = 0; j < 3; j++) colors[3 * count + j] = rgb[3 * i + j];
        count++;
      }
    }
    pass.count = count;
    if (!count) return;
    pass.matrices.updateRange.count = 16 * count;
    pass.matrices.needsUpdate = true;
    if (colors) {
      pass.colors.updateRange.count = 3 * count;
      pass.colors.needsUpdate = true;
    }
  }
  const last = new T.Frustum(),
    lastLight = new T.Frustum();
  function changed(now, before) {
    for (let i = 0; i < 6; i++) if (!now.planes[i].equals(before.planes[i])) return true;
    return false;
  }
  add(mesh, {
    update(camera, light, ray, pad) {
      let dirty = false,
        row = 0;
      for (let c = 0; c < cells.length; c++) {
        const cell = cells[c];
        if (versions[c] === cell.instanceMatrix.version) {
          row += cell.count;
          continue;
        }
        versions[c] = cell.instanceMatrix.version;
        dirty = true;
        for (let i = 0; i < cell.count; i++, row++) {
          cell.getMatrixAt(i, matrix);
          // A sheared frond needs a bound on the operator norm, not just
          // the longest column. Static instances have orthogonal axes.
          const b = bounds[row].copy(local);
          const m = matrix.elements;
          const scale =
            cell.instanceMatrix.usage === T.DynamicDrawUsage
              ? Math.hypot(m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10])
              : matrix.getMaxScaleOnAxis();
          b.center.applyMatrix4(matrix);
          b.radius = (b.radius + extra) * scale + 0.001;
          if (!i) clusters[c].copy(b);
          else clusters[c].union(b);
        }
      }
      const moved = dirty || changed(camera, last);
      if (moved) upload(view, last.copy(camera));
      if (sun && (moved || changed(light, lastLight))) {
        // The six atlas planes are enough to track light changes. The live
        // volume also carries the camera's swept silhouette when available.
        lastLight.copy(light);
        upload(sun, light, camera, ray, pad);
      }
    },
    apply(shadow) {
      const pass = shadow ? sun : view;
      mesh.count = pass.count;
      mesh.visible = pass.count > 0;
      mesh.instanceMatrix = pass.matrices;
      mesh.instanceColor = pass.colors ?? null;
    },
  });
}

export function collectStands(scene, add) {
  const queue = planting.get(scene);
  if (!queue) return;
  for (const entry of queue) stand(scene, entry, add);
  planting.delete(scene);
}
