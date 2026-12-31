import { facingGeometry } from './lod.mjs';

// Most of a deployed army lies outside the finite sun atlas. Keep a
// separate contact pass for small projected actors so the last ranks get
// the same grounding as the first, without spending the impact stream.
export function formationContacts(scene, capacity) {
  const T = globalThis.THREE;
  const plane = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const geo = new T.InstancedBufferGeometry();
  geo.index = plane.index;
  geo.attributes = plane.attributes;
  const data = new Float32Array(4 * capacity);
  const shades = new T.InstancedBufferAttribute(data, 4).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('footprint', shades);
  const mesh = new T.Mesh(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 footprint;
      varying vec3 shade;
      void main(){
        shade=vec3(uv*2.-1.,footprint.w<0.?.27:.63);
        vec3 p=footprint.xyz+position*abs(footprint.w);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 shade;
      void main(){
        gl_FragColor=vec4(.001,.002,.005,shade.z*(1.-smoothstep(.03,1.,dot(shade.xy,shade.xy))));
      }`,
  }));
  mesh.frustumCulled = mesh.visible = false;
  mesh.renderOrder = -1;
  scene.add(mesh);
  return {
    data,
    flush(n) {
      geo.instanceCount = n;
      mesh.visible = n > 0;
      if (n) {
        shades.updateRange.count = n * 4;
        shades.needsUpdate = true;
      }
    },
  };
}

// The body and its shadow execute the same articulation program. The
// light and color cameras can see different units, so instance rows are
// copied by casterRows before color batches split into detail tiers.
export function bindMobileShadow(batch, span, moveVertex) {
  const T = globalThis.THREE;
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking });
  depth.customProgramCacheKey = () => 'depth-' + batch.material.customProgramCacheKey();
  depth.onBeforeCompile = (shader) => {
    shader.uniforms.unitSpan = { value: span };
    shader.uniforms.clockTick = batch.material.userData.clock;
    shader.vertexShader =
      'uniform float clockTick, unitSpan; attribute vec4 joint, surfaceState;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + moveVertex);
  };
  batch.customDepthMaterial = depth;
}

function sameMotion(attribute, v, w) {
  if (!attribute) return true;
  const { array, itemSize } = attribute;
  for (let j = 0; j < itemSize; j++)
    if (array[v * itemSize + j] !== array[w * itemSize + j]) return false;
  return true;
}

// A hard edge, paint seam or wear mark splits a vertex in the color mesh.
// The depth shader only needs its position and the inputs to its animation.
// Weld those rows exactly, keeping every triangle, in its original order.
function weld(geometry) {
  const { position, joint, gaitBone, _track, _drive, _iris, flex } = geometry.attributes;
  // Each rig has at most one local mechanism in addition to the common
  // joint palette. An Oracle blade, for example, uses both at once.
  const motion = _track ?? _drive ?? _iris ?? flex;
  const p = position.array;
  const bits = new Uint32Array(p.buffer, p.byteOffset, p.length);
  const indices = geometry.index.array;
  const count = Math.min(position.count, indices.length);
  const table = new Uint32Array(2 ** (33 - Math.clz32(count)));
  const mask = table.length - 1;
  const rows = new Uint32Array(count);
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const remap = joint ? new indices.constructor(indices.length) : new Index(indices.length);
  let size = 0;
  for (let i = 0; i < indices.length; i++) {
    const v = indices[i],
      a = 3 * v;
    // Fold the exponents into the low bits too. Flat panels often have
    // repeated coordinates and perfectly aligned mantissas.
    let key = Math.imul(bits[a], 0x9e3779b1) ^ Math.imul(bits[a + 1], 0x85ebca6b) ^ bits[a + 2];
    key = (key ^ (key >>> 16)) & mask;
    while (table[key]) {
      const w = rows[table[key] - 1],
        b = 3 * w;
      if (
        v === w ||
        (bits[a] === bits[b] &&
          bits[a + 1] === bits[b + 1] &&
          bits[a + 2] === bits[b + 2] &&
          sameMotion(joint, v, w) &&
          sameMotion(gaitBone, v, w) &&
          sameMotion(motion, v, w))
      )
        break;
      key = (key + 1) & mask;
    }
    if (!table[key]) {
      rows[size] = v;
      table[key] = ++size;
    }
    remap[i] = joint ? rows[table[key] - 1] : table[key] - 1;
  }

  return { remap, rows, size };
}

// A palette mesh keeps the original attributes. Its shadow index can
// share positions only when every input to the vertex motion agrees.
export function jointDepthIndex(source) {
  return new globalThis.THREE.BufferAttribute(weld(source).remap, 1);
}

export function depthMesh(sources) {
  const T = globalThis.THREE;
  const depth = new T.BufferGeometry();
  const [source] = sources;
  if (source.attributes.joint) {
    // Reuse palette reads along paint seams with identical joint inputs.
    // Cap each extra index at 128 KiB. The rarely shadowed close-up meshes
    // otherwise retain over 70 MB of duplicate buffers for the full roster.
    depth.setIndex(source.index.array.byteLength <= 128 * 1024
      ? jointDepthIndex(source)
      : source.index);
    const { position, joint, surfaceState } = source.attributes;
    depth.attributes = { position, joint, surfaceState };
    return depth;
  }
  const tables = sources.map(weld);
  const count = tables.reduce((sum, t) => sum + t.size, 0);
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const index = new Index(tables.reduce((sum, t) => sum + t.remap.length, 0));
  const attributes = sources[0].attributes;
  const keys = ['position', 'gaitBone', '_track', '_drive', '_iris'].filter((name) => attributes[name]);
  for (const name of keys) {
    const attr = attributes[name];
    const array = new attr.array.constructor(count * attr.itemSize);
    depth.setAttribute(name, new T.BufferAttribute(array, attr.itemSize, attr.normalized));
  }
  let offset = 0,
    vertex = 0;
  for (let part = 0; part < sources.length; part++) {
    const { remap, rows, size } = tables[part];
    for (let i = 0; i < remap.length; i++) index[offset++] = vertex + remap[i];
    for (const name of keys) {
      const attr = sources[part].attributes[name];
      const array = depth.attributes[name].array,
        n = attr.itemSize;
      for (let i = 0; i < size; i++)
        for (let j = 0; j < n; j++) array[n * (vertex + i) + j] = attr.array[n * rows[i] + j];
    }
    vertex += size;
  }
  if (attributes.gait) depth.setAttribute('gait', attributes.gait);
  depth.setIndex(new T.BufferAttribute(index, 1));
  return depth;
}

// The sun's projected scale is constant over its frustum. Preserve the
// existing contraction bound in shadow texels, even for asymmetric maps.
export function shadowDensity({ camera, mapSize }) {
  const p = camera.projectionMatrix.elements;
  return 0.5 * Math.max(mapSize.x * Math.abs(p[0]), mapSize.y * Math.abs(p[5]));
}

// PCF Soft resolves each receiver from a four-by-four texel neighborhood.
// The color-tier error stays at 0.65 pixels, while the shadow-only tier can
// tolerate a sub-texel wider bound inside that existing filter footprint.
// Other shadow modes retain the exact color-tier bound.
export function shadowDetailDensity(shadow, type) {
  const density = shadowDensity(shadow);
  return type === globalThis.THREE.PCFSoftShadowMap ? density * 0.8 : density;
}

function casterGroups(roster, bodies) {
  const groups = [];
  bodies.forEach((batches, slot) => {
    // Adjacent surfaces with the same pose and shader share all instance
    // transforms within this slot. Keep submission order for depth ties.
    let group;
    batches.forEach((batch, part) => {
      if (!batch.castShadow) return;
      const pose = roster[slot].parts[part].pose;
      const key = batch.customDepthMaterial?.customProgramCacheKey();
      if (!group || group.pose !== pose || group.key !== key) {
        group = { pose, key, slot, indices: [], parts: [], levels: [] };
        groups.push(group);
      }
      group.indices.push(part);
      group.parts.push(batch);
    });
  });
  return groups;
}

function cacheDepth(group, sources) {
  const depth = depthMesh(sources);
  group.levels.push({ sources, depth });
  return depth;
}

// The color and shadow frusta can contain different subsets of a squad.
// Write one stream per welded group. The hangar uses the original rows.
function casterRows(first) {
  const matrices = first.instanceMatrix.clone();
  const gait = first.geometry.attributes.gait?.clone();
  const state = first.geometry.attributes.joint && first.geometry.attributes.surfaceState.clone();
  function upload(buffer, count) {
    buffer.updateRange.count = count * buffer.itemSize;
    buffer.needsUpdate = true;
  }
  return {
    count: -1,
    write(pose) {
      if (this.count >= matrices.count) return;
      const n = this.count++;
      pose.toArray(matrices.array, 16 * n);
      // The motion atlas already solved this pose for contact and exhaust.
      // Read its row before a later visible unit reuses the color slot.
      if (gait) gait.copyAt(n, first.geometry.attributes.gait, first.count);
      if (state) state.copyAt(n, first.geometry.attributes.surfaceState, first.count);
    },
    apply(mesh) {
      if (this.count < 0) {
        if (gait) mesh.attributes.gait = first.geometry.attributes.gait;
        if (state) mesh.attributes.surfaceState = first.geometry.attributes.surfaceState;
        return;
      }
      first.instanceMatrix = matrices;
      first.count = this.count;
      if (gait) mesh.attributes.gait = gait;
      if (state) mesh.attributes.surfaceState = state;
      if (!this.count) return;
      upload(matrices, this.count);
      if (gait) upload(gait, this.count);
      if (state) upload(state, this.count);
    },
  };
}

function casts(batch) {
  return batch.castShadow && batch.geometry.index;
}

export function bindUnitShadows({ renderer, scene, roster, bodies, fx }) {
  const fragments = fx?.fragments;
  const shells = Object.values(fx?.remains ?? {});
  const shellIndices = new Map();
  const swapped = [];
  const shadow = renderer.shadowMap;
  const render = shadow.render;
  const groups = casterGroups(roster, bodies);
  for (const { parts } of groups) parts[0].caster = casterRows(parts[0]);
  const saved = [];
  const ray = new globalThis.THREE.Vector3();
  let cold = true;
  // Three r147 has no per-object shadow callback. Swap only for this
  // scene's depth pass and restore before a reflection or second camera.
  shadow.render = function (lights, target) {
    if (target !== scene || !lights.length || !this.enabled || !(this.autoUpdate || this.needsUpdate))
      return render.apply(this, arguments);
    // r147 reverses the material side for PCF shadow maps. An orthographic
    // sun therefore sees the opposite winding to the color camera.
    const light = lights.length === 1 && lights[0].isDirectionalLight && lights[0];
    const direction = light && this.type !== globalThis.THREE.VSMShadowMap &&
      ray.subVectors(light.target.position, light.position);
    // Wreckage uses a separate double-sided instanced depth program. Bind it
    // with zero instances here so the first hit never has to link it in combat.
    const warmDebris = cold && fragments && !fragments.visible && !fragments.count;
    try {
      if (warmDebris) fragments.visible = true;
      for (const group of groups) {
        const { parts, levels } = group;
        const first = parts[0];
        // Wireframe inspection uses an unindexed, temporary corner mesh.
        // Three r147's compile() omits custom depth programs. On the first
        // pass it binds those programs even for a zero-instance batch, then
        // skips the draw. No hidden instances enter the sunlight map.
        const warm = cold && !first.visible && !first.count && first.customDepthMaterial;
        if (!warm && first.caster.count <= 0 && !parts.every((p) => p.visible)) continue;
        if (!parts.every(casts)) continue;
        const tier = first.caster.sources;
        const source = (part, i) => tier ? tier[group.indices[i]] : part.geometry;
        const level = levels.find((l) => parts.every((part, i) => l.sources[i] === source(part, i)));
        const depth = level?.depth ?? cacheDepth(group, parts.map(source));
        saved.push(group, first.geometry, first.visible, first.instanceMatrix, first.count);
        first.visible = true;
        first.caster.apply(depth);
        first.geometry = direction && first.caster.count > 0 && first.material.shadowSide === null
          ? facingGeometry(first, depth, direction, true)
          : depth;
        for (let i = 1; i < parts.length; i++) parts[i].castShadow = false;
      }
      // Wrecks retain the original hull's positions and index. Their depth
      // shader is rigid, so every shared corner of the live rig is valid here.
      for (const shell of shells) {
        if (!shell.visible || !shell.count) continue;
        const geo = shell.geometry;
        const index = shellIndices.get(geo.index);
        if (index) {
          swapped.push(geo, geo.index);
          geo.index = index;
        }
      }
      const result = render.apply(this, arguments);
      cold = false;
      return result;
    } finally {
      while (swapped.length) {
        const index = swapped.pop();
        swapped.pop().index = index;
      }
      if (warmDebris) fragments.visible = false;
      while (saved.length) {
        const count = saved.pop();
        const matrices = saved.pop();
        const visible = saved.pop();
        const source = saved.pop();
        const { parts } = saved.pop();
        parts[0].count = count;
        parts[0].instanceMatrix = matrices;
        parts[0].visible = visible;
        parts[0].geometry = source;
        for (let i = 1; i < parts.length; i++) parts[i].castShadow = true;
      }
    }
  };

  return (slot, tier) => {
    for (const group of groups) {
      if (group.slot !== slot) continue;
      // Rigid and transparent parts can share sources across tiers.
      const sources = group.indices.map((index) => tier[index]);
      if (!group.levels.some((l) => sources.every((geo, i) => geo === l.sources[i]))) {
        const depth = cacheDepth(group, sources);
        const source = sources[0];
        if (source.attributes.joint && source.index !== depth.index) shellIndices.set(source.index, depth.index);
      }
    }
  };
}
