import { collectStands, reachesView } from './stands.js';

// In Three r147 an InstancedMesh has no per-instance culling. Keep the
// original order and full meshes, trimming only work outside each projection.
const T = globalThis.THREE;
const matrix = new T.Matrix4();
const point = new T.Vector3();
const box = new T.Box3();

function bounds(geometry) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  return geometry.boundingBox;
}

function upload(attribute, count) {
  attribute.updateRange.count = count;
  attribute.needsUpdate = true;
}

function instances(mesh, dynamic) {
  const local = bounds(mesh.geometry);
  const main = mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const depth = mesh.castShadow ? main.clone() : null;
  const source = dynamic ? main.array : main.array.slice();
  const count = mesh.count;
  const boxes = [];
  const previous = dynamic ? null : new Uint8Array(count);
  if (!dynamic) {
    for (let i = 0; i < count; i++) {
      mesh.getMatrixAt(i, matrix);
      boxes.push(local.clone().applyMatrix4(matrix).expandByScalar(0.001));
    }
  }
  let seen = 0,
    lit = 0;
  function copy(to, from, destination) {
    for (let j = 0; j < 16; j++) to[16 * destination + j] = source[16 * from + j];
  }
  return {
    update(view, light) {
      // Life rewrites every active row before this point. Compact in place
      // after copying that row into the independent light-space batch.
      if (!mesh.parent.visible || !mesh.parent.parent.visible) return;
      const n = dynamic ? mesh.count : count;
      let writeMain = dynamic,
        writeDepth = dynamic;
      seen = lit = 0;
      for (let i = 0; i < n; i++) {
        let b = boxes[i];
        if (dynamic) {
          mesh.getMatrixAt(i, matrix);
          b = box.copy(local).applyMatrix4(matrix).expandByScalar(0.001);
        }
        const visible = view.intersectsBox(b);
        const caster = depth && light.intersectsBox(b);
        if (previous) {
          const state = (visible ? 1 : 0) | (caster ? 2 : 0);
          const change = state ^ previous[i];
          if (change & 1) writeMain = true;
          if (change & 2) writeDepth = true;
          previous[i] = state;
        }
        if (caster) {
          if (writeDepth) copy(depth.array, i, lit);
          lit++;
        }
        if (visible) {
          if (writeMain && (!dynamic || seen !== i)) copy(main.array, i, seen);
          seen++;
        }
      }
      if (seen && writeMain) upload(main, seen * 16);
      if (lit && writeDepth) upload(depth, lit * 16);
    },
    apply(shadow) {
      mesh.count = shadow ? lit : seen;
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix = shadow ? depth : main;
    },
  };
}

// Group neighboring terrain quads, including all four displaced corners.
// A single draw reuses the original positions, normals and seam topology.
// The welded street is already ordered by prop, so contiguous runs suffice.
function surface(mesh) {
  const geo = mesh.geometry;
  const { position, biome } = geo.attributes;
  const cells = [];
  const width = biome ? geo.parameters.widthSegments : 1;
  const height = biome ? geo.parameters.heightSegments : 1;
  const Index = position.count > 65535 ? Uint32Array : Uint16Array;
  const source = geo.index?.array ?? Index.from({ length: position.count }, (_, i) => i);
  const whole = bounds(geo).clone().expandByScalar(0.001);
  if (biome) {
    for (let y = 0; y < height; y += 8) {
      for (let x = 0; x < width; x += 8) {
        const end = Math.min(x + 8, width);
        const bottom = Math.min(y + 8, height);
        const b = new T.Box3();
        for (let j = y; j <= bottom; j++)
          for (let i = x; i <= end; i++)
            b.expandByPoint(point.fromBufferAttribute(position, j * (width + 1) + i));
        cells.push({ b, first: 6 * (y * width + x), span: 6 * (end - x), rows: bottom - y });
      }
    }
  } else {
    for (let first = 0; first < position.count; first += 384) {
      const b = new T.Box3();
      const span = Math.min(384, position.count - first);
      for (let i = first; i < first + span; i++) b.expandByPoint(point.fromBufferAttribute(position, i));
      cells.push({ b, first, span, rows: 1 });
    }
  }
  for (const cell of cells) cell.b.expandByScalar(0.001);
  const list = () => ({
    index: new T.BufferAttribute(new source.constructor(source.length), 1).setUsage(T.DynamicDrawUsage),
    active: new Uint8Array(cells.length),
    count: 0,
  });
  const main = list(),
    depth = list();
  function collect(pass, frustum) {
    if (!frustum.intersectsBox(whole)) return false;
    let changed = false;
    for (let i = 0; i < cells.length; i++) {
      const active = Number(frustum.intersectsBox(cells[i].b));
      if (pass.active[i] !== active) {
        pass.active[i] = active;
        changed = true;
      }
    }
    if (changed) {
      const indices = pass.index.array;
      let n = 0;
      for (let i = 0; i < cells.length; i++) {
        if (!pass.active[i]) continue;
        const { first, span, rows } = cells[i];
        for (let j = 0, k = first; j < rows; j++, k += width * 6) {
          for (let l = k; l < k + span; l++) indices[n++] = source[l];
        }
      }
      pass.count = n;
      if (n) upload(pass.index, n);
    }
    return pass.count !== 0;
  }
  let seen, lit;
  return {
    update(view, light) {
      seen = collect(main, view);
      lit = collect(depth, light);
    },
    apply(shadow) {
      mesh.visible = shadow ? lit : seen;
      const pass = shadow ? depth : main;
      geo.index = pass.index;
      geo.drawRange.count = pass.count;
    },
  };
}

// The arcology is rigid. articulate() bakes its vertices in world space,
// while retaining the Blender hierarchy as an identity skin at rest.
function building(mesh) {
  const b = bounds(mesh.geometry);
  let seen, lit;
  return {
    update(view, light) {
      seen = view.intersectsBox(b);
      lit = light.intersectsBox(b);
    },
    apply(shadow) {
      mesh.visible = shadow ? lit : seen;
    },
  };
}

// The opaque basin stops both visible geometry and the lens's mist march.
// If all four edge rays strike that continuous bed, every shadow lookup is
// inside the pyramid from the eye to the bed's lowest possible elevation.
function receiverBounds(camera, basin, sun, cropped, pad) {
  const eye = camera.position;
  const { min, max } = basin;
  if (!camera.isPerspectiveCamera || basin.isEmpty() || eye.y <= max.y) return sun;
  cropped.copy(sun);
  for (let i = 0; i < 4; i++) {
    const plane = cropped.planes[i];
    plane.constant = pad - plane.normal.dot(eye);
  }
  for (let i = 0; i < 4; i++) {
    point.set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, -1).unproject(camera);
    if (point.y <= max.y || point.x <= min.x || point.x >= max.x || point.z <= min.z || point.z >= max.z)
      return sun;
    point.sub(eye);
    if (point.y >= 0) return sun;
    point.multiplyScalar((min.y - eye.y) / point.y).add(eye);
    if (point.x <= min.x || point.x >= max.x || point.z <= min.z || point.z >= max.z) return sun;
    for (let j = 0; j < 4; j++) {
      const plane = cropped.planes[j];
      plane.constant = Math.max(plane.constant, pad - plane.normal.dot(point));
    }
  }
  // Keep the atlas itself intact. Only restrict the caster search in
  // light space, including the full normal bias and PCF footprint.
  for (let i = 0; i < 4; i++)
    cropped.planes[i].constant = Math.min(cropped.planes[i].constant, sun.planes[i].constant);
  // For a descending sun, a shadow swept below the bed cannot enter
  // the picture. Use the floor as the culling frustum's far plane (r147).
  if (sun.planes[4].normal.y > 0) cropped.planes[4].setComponents(0, 1, 0, pad - min.y);
  return cropped;
}

export function prepareVisibility({ scene, camera, key, renderer }, layers) {
  const ray = new T.Vector3();
  const view = new T.Frustum(),
    projection = new T.Matrix4();
  const basin = new T.Box3(), cropped = new T.Frustum();
  const batches = [],
    casters = [];
  function add(node, batch) {
    batches.push(batch);
    if (node.castShadow) casters.push(batch);
  }
  for (const node of scene.children) {
    if (node.geometry?.attributes.biome) {
      add(node, surface(node));
      // Regional maps can have cutouts and finite hulls beyond the shore.
      if (!scene.userData.region) basin.union(bounds(node.geometry));
    }
    if (node.name === 'Verdant / district' || node.name === 'Verdant / express') {
      node.traverse((o) => {
        if (o.isInstancedMesh) add(o, instances(o, false));
      });
    }
  }
  layers.canopy?.world.traverse((o) => {
    // Only rigid trunks cast shadows. Wind-animated leaves keep the
    // displaced grove bounds prepared by the canopy layer.
    if (o.isInstancedMesh && o.castShadow) add(o, instances(o, false));
  });
  layers.city.vista.traverse((o) => {
    if (o.isInstancedMesh && o.material.isShaderMaterial) add(o, instances(o, false));
    if (o.isSkinnedMesh) add(o, building(o));
  });
  layers.life.root.traverse((o) => {
    if (o.isInstancedMesh) add(o, instances(o, true));
  });
  layers.street.group.traverse((o) => {
    if (o.isMesh && o.castShadow && !o.isInstancedMesh && !o.geometry.index) add(o, surface(o));
  });
  // r147 projects the colour list first, then traverses the scene again
  // for the shadow map. Offscreen casters must survive that second traversal.
  // A hangar render shares the renderer but never arms this world pass.
  const map = renderer.shadowMap,
    render = map.render;
  let pending = false;
  map.render = function (lights, world, eye) {
    if (!pending || world !== scene || eye !== camera) return render.apply(this, arguments);
    pending = false;
    try {
      for (const batch of casters) batch.apply(true);
      return render.apply(this, arguments);
    } finally {
      for (const batch of casters) batch.apply(false);
    }
  };
  const envelope = new T.Sphere();
  let pad, light;
  function project() {
    view.setFromProjectionMatrix(
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    key.updateWorldMatrix(true, false);
    key.target.updateWorldMatrix(true, false);
    key.shadow.updateMatrices(key);
    // Units submit before vegetation. Both need this frame's sun direction
    // and shadow filter footprint, including immediately after a camera cut.
    const { camera: sun, normalBias, mapSize } = key.shadow;
    pad = normalBias + 3 * (sun.right - sun.left) / (sun.zoom * mapSize.x);
    light = key.shadow.getFrustum();
    ray.subVectors(key.target.position, key.position).normalize();
  }
  // The tactical margin also drives the HUD, terrain traffic and particles.
  // A sunlit hull outside the picture still needs a depth pass if its
  // shadow can reach a receiver inside the camera frustum.
  function unit(x, y, z, radius) {
    envelope.center.set(x, y, z);
    envelope.radius = radius;
    const seen = view.intersectsSphere(envelope);
    // An off-camera hull is worth a depth draw only when its projected
    // shadow can reach a visible receiver inside this finite sun atlas.
    // The overlap test is conservative by the PCF/bias pad in reachesView.
    const casts = light.intersectsSphere(envelope) &&
      (seen || reachesView(envelope, view, ray, pad, light));
    return (seen ? 1 : 0) | (casts ? 2 : 0);
  }
  function update() {
    collectStands(scene, add);
    const shadow = receiverBounds(camera, basin, light, cropped, pad);
    for (const batch of batches) {
      batch.update(view, shadow, ray, pad);
      batch.apply(false);
    }
    pending = true;
  }
  return { project, unit, update };
}
