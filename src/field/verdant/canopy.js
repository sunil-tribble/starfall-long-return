import { loadModel } from '../cargo.js';
// The Verdant Foundry botanical layer is built around a native Blender kit.
// It is deliberately separate from terrain foliage so campaign maps gain a
// recognisable, lush biophilic city without changing simulation collision.
const T = globalThis.THREE;
// Retain the asset revision in the URL so an in-flight chapter refresh
// cannot pair an old canopy with the placement table for new geometry.
const assetURL = new URL('./canopy-sculpt.glb?verdant=20261214-ground-bloom', import.meta.url).href;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const hash = (a, b = 0) => {
  let n = Math.imul((a | 0) ^ Math.imul(b | 0, 1597334677), 2246822519);
  n = Math.imul(n ^ (n >>> 13), 3266489917);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const g = canvas.getContext('2d');
  const radial = g.createRadialGradient(32, 32, 0, 32, 32, 31);
  radial.addColorStop(0, 'rgba(244,255,220,1)');
  radial.addColorStop(0.12, 'rgba(130,255,185,.96)');
  radial.addColorStop(0.42, 'rgba(46,236,168,.35)');
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = radial;
  g.fillRect(0, 0, 64, 64);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace ?? undefined;
  return texture;
}

function configureMaterials(root, env) {
  const wind = { value: 0 };
  const seen = new Set();
  root.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = /Trunk|Branch|Palm|Fern/.test(node.name);
    node.receiveShadow = false;
    const mats = Array.isArray(node.material) ? node.material : [node.material];
    for (const mat of mats) {
      if (!mat || seen.has(mat)) continue;
      seen.add(mat);
      mat.side = T.DoubleSide;
      mat.envMap = env ?? mat.envMap;
      mat.envMapIntensity = mat.name.includes('Leaf') ? 0.16 : 0.36;
      if (mat.name.includes('Leaf')) {
        // The Blender-authored atlas carries a soft alpha edge. Mask it here
        // so the forest keeps contact-shadow depth instead of sorting like
        // transparent confetti from a moving RTS camera.
        mat.alphaTest = 0.22;
        mat.transparent = false;
        mat.depthWrite = true;
      }
      if (mat.name.includes('Bloom')) {
        mat.emissive?.setRGB(0.012, 0.95, 0.28);
        mat.emissiveIntensity = 2.4;
      }
      if (!mat.name.includes('Leaf')) continue;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.verdantWind = wind;
        shader.vertexShader = `uniform float verdantWind;\n${shader.vertexShader}`.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float leafPhase=position.x*2.73+position.z*1.91+position.y*.77;
          transformed.x+=sin(verdantWind*.73+leafPhase)*(.018+.022*clamp(position.y*.17,0.,1.));
          transformed.z+=cos(verdantWind*.91+leafPhase*1.27)*(.012+.019*clamp(position.y*.17,0.,1.));`,
        );
      };
      mat.customProgramCacheKey = () => 'starfall-verdant-leaf-wind-2';
      mat.needsUpdate = true;
    }
  });
  return wind;
}

function prototype(root, name) {
  const found = root.getObjectByName(name);
  if (!found) throw Error(`Missing Verdant Foundry asset ${name}`);
  found.removeFromParent();
  return found;
}

function pointAt(layout, side, z, size) {
  const x = layout?.[side]?.(z);
  return Number.isFinite(x) ? x : side === 'west' ? 2.5 : size - 2.5;
}

function canPlace(layout, x, z, radius = 1) {
  if (x < -10 || z < -10 || x > 74 || z > 74) return false;
  if (layout?.lanes?.(x, z)) return false;
  // The first command view begins near this landing circle. Keep its play
  // space clear while building a grove just beyond the camera's edge.
  if (Math.hypot(x - 11, z - 53) < radius + 5) return false;
  return true;
}

// Cinematic rails are deliberately part of the dressing contract. A close
// camera can look through a planted district, but it must never fly inside a
// crown or have a trunk erase its composed shot. These are the ground-space
// projections of src/mission/flyover.js's eye and target splines.
const TOUR_RAILS = [
  [
    [6.9, 48],
    [4.9, 39.8],
  ],
  [
    [-5, 37],
    [-6.9, 38.1],
  ],
  [
    [5.87, 49.9],
    [5.62, 39.3],
  ],
  [
    [7.21, 43.3],
    [6.8, 32.4],
  ],
  [
    [23.8, 63],
    [28.4, 62.4],
  ],
  [
    [26.6, 58.2],
    [25.6, 58.8],
  ],
  [
    [7.8, 48.6],
    [11.91, 47.46],
  ],
  [
    [10, 44],
    [10.22, 44],
  ],
  [
    [14.3, 56.5],
    [7.84, 55.86],
  ],
  [
    [11, 53],
    [11, 53],
  ],
  [
    [16, 8.1],
    [31, 14.5],
  ],
  [
    [6, -9],
    [40, -12],
  ],
  [
    [55, 23],
    [45, 40],
  ],
  [
    [10, 33],
    [-8, 37],
  ],
];

function railDistance(x, z, [[ax, az], [bx, bz]]) {
  const dx = bx - ax,
    dz = bz - az;
  const length = dx * dx + dz * dz || 1;
  const t = clamp(((x - ax) * dx + (z - az) * dz) / length, 0, 1);
  return Math.hypot(x - (ax + dx * t), z - (az + dz * t));
}

function clearsTourRail(x, z, radius) {
  // Brush can frame a lens at a metre; a tree canopy gets a much wider berth.
  return TOUR_RAILS.every((rail) => railDistance(x, z, rail) > radius + 1.65);
}

function emberMotes(group, size, height) {
  const count = 148;
  const base = new Float32Array(count * 3);
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 7 + hash(i, 12) * (size - 14);
    const x = side < 0 ? 4 + hash(i, 4) * 8 : size - 12 + hash(i, 8) * 8;
    base[i * 3] = x;
    base[i * 3 + 1] = height(x, z) + 0.35 + hash(i, 13) * 2.4;
    base[i * 3 + 2] = z;
    pos.set(base.subarray(i * 3, i * 3 + 3), i * 3);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(pos, 3));
  const material = new T.PointsMaterial({
    map: glowTexture(),
    color: 0xa8ffd3,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    size: 0.34,
    sizeAttenuation: true,
    blending: T.AdditiveBlending,
  });
  const points = new T.Points(geometry, material);
  points.name = 'Verdant fireflies';
  group.add(points);
  return (time) => {
    const a = geometry.attributes.position.array;
    for (let i = 0; i < count; i++) {
      const q = i * 3;
      const phase = time * (0.42 + hash(i, 21) * 0.31) + i * 1.731;
      a[q] = base[q] + Math.sin(phase) * (0.19 + 0.32 * hash(i, 8));
      a[q + 1] = base[q + 1] + Math.sin(phase * 1.61) * 0.28;
      a[q + 2] = base[q + 2] + Math.cos(phase * 0.77) * 0.27;
    }
    geometry.attributes.position.needsUpdate = true;
  };
}

/**
 * Adds forests, rooftop gardens, pendant vines, ferns, lily pools and tiny
 * pollinators.  It only draws decoration, so unit placement and navigation
 * remain owned by the deterministic simulation.
 */
export async function canopy(ctx) {
  const { scene, size = 64, height = () => 0.2, layout = {}, mission = 1 } = ctx;
  const loaded = await loadModel(assetURL);
  const source = loaded.scene;
  const wind = configureMaterials(source, ctx.env ?? ctx.field?.env);
  const models = {
    tree: prototype(source, 'Verdant_MatureTree'),
    maple: prototype(source, 'Verdant_CopperMaple'),
    jacaranda: prototype(source, 'Verdant_Jacaranda'),
    palm: prototype(source, 'Verdant_Palm'),
    fern: prototype(source, 'Verdant_TreeFern'),
    reed: prototype(source, 'Verdant_ReedClump'),
    ground: prototype(source, 'Verdant_GroundBloom'),
    vine: prototype(source, 'Verdant_VineCurtain'),
    lily: prototype(source, 'Verdant_LilyPod'),
  };
  source.clear();
  const world = new T.Group();
  world.name = 'Verdant Canopy and Wetlands';
  world.renderOrder = -2;
  scene.add(world);
  // The native .glb preserves authoring hierarchy. Once positioned, its
  // static branches and leaves are flattened into material batches. A whole
  // forest therefore costs a handful of draw calls rather than one per twig.
  const batches = new Map();
  const batch = (node, shadow) => {
    node.updateMatrixWorld(true);
    const { x, z } = node.position;
    const grove = `${Math.floor(x / 12)},${Math.floor(z / 12)}`;
    node.traverse((child) => {
      if (!child.isMesh) return;
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        if (!material) continue;
        const key = `${child.geometry.uuid}/${material.uuid}`;
        let item = batches.get(key);
        if (!item) {
          const { geometry, name } = child;
          item = { geometry, material, cells: new Map(), shadow: false, name };
          batches.set(key, item);
        }
        // Only the dense bark and foliage justify splitting into 12 m groves.
        // Keep the inexpensive brush and blossoms in single instanced draws.
        const cell = item.geometry.index.count / 3 > 1000 ? grove : 0;
        if (!item.cells.has(cell)) item.cells.set(cell, []);
        item.cells.get(cell).push(child.matrixWorld.clone());
        item.shadow ||= shadow && !child.name.includes('Leaf');
      }
    });
  };
  const add = (type, x, z, scale = 1, yaw = 0, lift = 0, shadow = false) => {
    const crown = ['tree', 'maple', 'jacaranda'].includes(type)
      ? 5.6 * scale
      : type === 'palm'
        ? 2.4 * scale
        : 0.38;
    const clear = type === 'ground' || clearsTourRail(x, z, crown);
    if (!models[type] || !canPlace(layout, x, z, crown) || !clear) return null;
    const node = models[type].clone(true);
    node.position.set(x, height(x, z) + lift, z);
    node.rotation.y = yaw;
    node.scale.setScalar(scale);
    batch(node, shadow);
    return node;
  };

  // The orchard is a framed destination rather than a wall of foliage. The
  // track can glide through its clearing while copper maples and jacarandas
  // sit on the two shoulders of the shot.
  const orchard = [
    ['jacaranda', 19.4, 60.9, 0.72],
    ['tree', 18.2, 58.4, 0.58],
    ['maple', 20.7, 63.1, 0.6],
    ['jacaranda', 32.0, 61.5, 0.74],
    ['tree', 34.0, 58.1, 0.61],
    ['maple', 31.6, 56.2, 0.57],
    ['palm', 35.2, 63.0, 0.68],
    ['fern', 21.7, 60.1, 0.7],
    ['fern', 30.6, 61.7, 0.62],
    ['reed', 22.4, 62.4, 0.58],
  ];
  orchard.forEach(([type, x, z, scale], i) => add(type, x, z, scale, i * 1.71, 0, i < 4));
  // The camera can safely skim through this ankle-high planting. It gives the
  // orchard a cultivated floor without reintroducing a canopy obstruction.
  for (let i = 0; i < 76; i++) {
    const x = 17.2 + hash(i, 911) * 18.7;
    const z = 55.2 + hash(i, 977) * 8.6;
    if (Math.hypot(x - 26, z - 59.2) > 1.3 || i % 3 === 0)
      add('ground', x, z, 0.52 + hash(i, 991) * 0.44, i * 2.31);
  }

  // Riverbank groves counterbalance the city towers without turning every
  // metre of shore into the same asset. Reed beds and ferns supply the dense
  // lower story; mature trees are deliberately spaced as silhouette moments.
  for (let i = 0; i < 20; i++) {
    const z = 6.5 + i * 2.82;
    for (const side of ['west', 'east']) {
      const center = pointAt(layout, side, z, size);
      const sign = side === 'west' ? 1 : -1;
      const x = center + sign * (3.45 + hash(i, sign * 5) * 3.15);
      const variation = i % 9;
      const type =
        variation === 0 ? 'palm' : variation === 3 ? 'jacaranda' : variation === 6 ? 'maple' : 'tree';
      const scale = 0.43 + hash(i, sign * 13) * 0.29;
      add(type, x, z + (hash(i, 33) - 0.5) * 0.82, scale, i * 2.11 + sign, 0, i < 3);
      add('reed', center + sign * (2.8 + hash(i, 78) * 0.45), z + 0.35, 0.55 + hash(i, 12) * 0.26, i);
      if (i % 2 === 0) add('fern', x - sign * (1.05 + hash(i, 78)), z + 0.68, 0.36 + hash(i, 12) * 0.22, i);
      if (i % 3 === 0 && layout?.wet?.(center + sign * 1.9, z))
        add('lily', center + sign * 2.05, z, 0.35 + hash(i, 31) * 0.18, i);
    }
  }

  // Garden pockets populate arcology courtyards, but curation matters more
  // than raw count: the layout exposes many possible plots, so take a stable
  // staggered subset that leaves plazas, units and the skyline readable.
  const gardens = layout.gardens?.length
    ? layout.gardens
    : [
        { x: 35, z: 8, r: 3 },
        { x: 51, z: 27, r: 4 },
        { x: 26, z: 20, r: 3 },
        { x: 43, z: 52, r: 3 },
      ];
  const curatedGardens = gardens.filter((_, i) => i % 5 === mission % 5).slice(0, 26);
  for (let i = 0; i < curatedGardens.length; i++) {
    const g = curatedGardens[i];
    for (let k = 0; k < 4; k++) {
      const a = k * 2.399963 + i;
      const r = g.r * (0.25 + 0.56 * hash(i, k));
      const x = g.x + Math.cos(a) * r,
        z = g.z + Math.sin(a) * r;
      const type =
        k === 0
          ? i % 3 === 0
            ? 'maple'
            : i % 3 === 1
              ? 'jacaranda'
              : 'tree'
          : k === 1
            ? 'fern'
            : k === 2
              ? 'reed'
              : 'lily';
      add(type, x, z, (k === 0 ? 0.42 : 0.28) + hash(i, k + 19) * 0.21, a, 0, false);
    }
  }
  // The asset kit contains weeping vine curtains for anchored architecture,
  // but this generic world layer deliberately does not guess at a facade.
  // Unanchored plants read as floating in a rail shot; the arcology layer can
  // attach this prototype when it owns the supporting geometry.
  for (const { geometry, material, cells, shadow, name } of batches.values()) {
    // The glTF box diagonal overestimates thin trunks. Measure each prototype once.
    geometry.computeBoundingSphere();
    const plant = geometry.boundingSphere.clone();
    // Wind moves leaf vertices up to .040 on x and .031 on z before instancing.
    if (material.name.includes('Leaf')) plant.radius += 0.051;
    const placed = new T.Sphere();
    for (const entries of cells.values()) {
      // Three r147 tests geometry.boundingSphere independently for the view and
      // the light. Share GPU buffers, but give each grove its own local bounds.
      const grove = new T.BufferGeometry();
      grove.setIndex(geometry.index);
      grove.attributes = geometry.attributes;
      grove.boundingSphere = new T.Sphere();
      const instances = new T.InstancedMesh(grove, material, entries.length);
      instances.name = `Verdant batch / ${name}`;
      entries.forEach((matrix, i) => {
        instances.setMatrixAt(i, matrix);
        grove.boundingSphere.union(placed.copy(plant).applyMatrix4(matrix));
      });
      // Preserve the original material-wide shadow policy across cell boundaries.
      instances.castShadow = shadow;
      instances.frustumCulled = true;
      world.add(instances);
    }
  }
  const updateMotes = emberMotes(world, size, height);
  function update(time = 0, camera, mode = 'battle') {
    wind.value = time;
    updateMotes(time);
    world.visible = mode !== 'none';
  }
  update(0, null, 'battle');
  return { world, update, dispose: () => world.removeFromParent() };
}
