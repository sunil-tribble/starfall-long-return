import { slotKind } from '../armada/catalog.js';
import { detailLevels } from './lod.js';

export const wreckTicks = 117, scorchTicks = 370;

// Keep debris in the original faction and model space. A wreck uses the
// same position, normal and paint streams, with independent damage rows.
const T = globalThis.THREE;
const materialColors = {
  Armor: 0x887e74,
  Graphite: 0x22262b,
};
const hash = (k) => {
  const x = Math.sin(k * 126.34) * 35387.12;
  return x - Math.floor(x);
};
// Narrow jet, split breach, brief flash and a fire spreading along the deck.
// Cache the shape at the event, independent of the order of replay draws.
const fires = [
  {
    height: 1.44,
    width: 0.84,
    spread: 0.59,
    cores: 6,
    burst: 3.7,
    life: 10,
    flame: 0xffd37d,
    spill: 0xff8029,
    soot: 0.93,
  },
  {
    height: 0.82,
    width: 0.82,
    spread: 1.42,
    cores: 7,
    burst: 3.1,
    life: 13,
    flame: 0xffae5a,
    spill: 0xff5816,
    soot: 1.14,
  },
  {
    height: 0.98,
    width: 1.08,
    spread: 0.86,
    cores: 5,
    burst: 2.2,
    life: 7,
    flame: 0xffe9a2,
    spill: 0xff923d,
    soot: 1.27,
  },
  {
    height: 0.51,
    width: 1.28,
    spread: 1.37,
    cores: 5,
    burst: 2.7,
    life: 16,
    flame: 0xff782d,
    spill: 0xff430e,
    soot: 1.08,
  },
];
export function burn(id) {
  const shape = Math.floor(hash(id * 31 + 19) * fires.length);
  const fire = fires[shape];
  return {
    ...fire,
    split: shape === 1,
    life: fire.life + 7 + hash(id + 179) * 6,
    embers: 38 + 33 * hash(id + 269),
    burst: fire.burst + 1.4 + hash(id * 17 + 8) * 1.3,
    height: fire.height * (0.85 + 0.31 * hash(id * 113 + 7)),
    draft: 0.17 + 0.45 * hash(id + 21),
    sparks: 15 + Math.floor(5 * hash(id + 37)),
  };
}
function metal(scene, geometry, capacity, tint) {
  const b = new T.InstancedMesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: tint === undefined,
      color: new T.Color(tint ?? 0xffffff).convertSRGBToLinear(),
      roughness: 0.63,
      metalness: 0.48,
      side: T.DoubleSide,
    }),
    capacity,
  );
  b.instanceMatrix.setUsage(T.DynamicDrawUsage);
  b.count = 0;
  b.frustumCulled = false;
  b.castShadow = b.receiveShadow = true;
  scene.add(b);
  return b;
}
function shell(source) {
  const geo = new T.BufferGeometry();
  if (source) {
    geo.setIndex(source.index);
    for (const name of ['position', 'normal', 'color'])
      if (source.attributes[name]) geo.setAttribute(name, source.attributes[name]);
  }
  return geo;
}

// The mobile rigs already supply a tactical silhouette. Reuse it without
// loading the live joint palette or duplicating the full hull buffers.
export function wreckDetail(solids, details) {
  const matrix = new T.Matrix4(), sphere = new T.Sphere();
  const batches = solids.filter((b) => b.userData.breach).map((batch) => {
    const { geometry: native, material: mat } = batch;
    native.computeBoundingSphere();
    const tactical = batch.userData.tactical;
    if (tactical) {
      tactical.setAttribute('wound', native.attributes.wound);
      // Fallen units keep the same distant hulls as their formation. The
      // wound stream belongs to the wreck, never to a living actor's mesh.
      const formation = details?.[batch.userData.slot]?.formation;
      const distant = formation?.tiers.map(([limit]) => {
        const geometry = shell(formation(limit)[batch.userData.surface]);
        geometry.setAttribute('wound', native.attributes.wound);
        return { limit, geometry };
      });
      // A close casualty must not promote every wreck in the army in
      // both projections. Keep the nearest fragments of the line in a
      // separate stream, with their own live wound and transform rows.
      let close;
      if (formation && batch.parent) {
        const geo = shell(native);
        geo.setAttribute('wound', native.attributes.wound.clone());
        close = new T.InstancedMesh(geo, mat, batch.instanceMatrix.count);
        close.instanceMatrix.setUsage(T.DynamicDrawUsage);
        close.frustumCulled = false;
        close.castShadow = close.receiveShadow = true;
        close.visible = false;
        close.count = 0;
        batch.parent.add(close);
        solids.push(close);
      }
      return { batch, native, small: tactical, medium: tactical, distant, close };
    }
    const select = detailLevels([{ geo: native, mat }], native.boundingSphere.radius * 2);
    const small = select(88)[0], medium = select(160)[0];
    return { batch, native, small, medium };
  });
  return (camera, visibility, focal, density) => {
    for (const { batch, native, small, medium, distant, close } of batches) {
      if (!batch.count) continue;
      const { wound } = native.attributes;
      let kept = 0, pixels = 0;
      for (let i = 0; i < batch.count; i++) {
        batch.getMatrixAt(i, matrix);
        sphere.copy(native.boundingSphere).applyMatrix4(matrix);
        const { x, y, z } = sphere.center;
        const mask = visibility.unit(x, y, z, sphere.radius);
        if (!mask) continue;
        // One batch serves both projections. A nearby shadow-only wreck
        // only needs the sun's texel density, even behind the camera.
        const diameter = 2 * sphere.radius;
        if (mask & 1) {
          const depth = -sphere.center.applyMatrix4(camera.matrixWorldInverse).z - sphere.radius;
          const span = diameter * focal / Math.max(0.01, depth);
          if (close && span > 520) {
            close.setMatrixAt(close.count, matrix);
            close.geometry.attributes.wound.copyAt(close.count++, wound, i);
            continue;
          }
          pixels = Math.max(pixels, close ? span * 0.24 : span);
        }
        if (mask & 2) pixels = Math.max(pixels, diameter * density * (close ? 0.32 : 1));
        if (i !== kept) {
          batch.setMatrixAt(kept, matrix);
          wound?.copyAt(kept, wound, i);
        }
        kept++;
      }
      batch.count = kept;
      batch.geometry = distant?.find((tier) => pixels <= tier.limit)?.geometry ??
        (pixels <= 88 ? small : close || pixels <= 160 ? medium : native);
    }
  };
}

export function wrecks(scene, roster, limit = Infinity) {
  const remains = {}, structures = {};
  roster.forEach((rig, slot) => {
    const kind = slotKind(slot);
    if (rig.unit?.site || kind === 6 || kind === 10) {
      // Cold shells retain the silhouette and articulated sections, with no active drives.
      const cold = rig.select?.(0);
      structures[slot] = rig.parts.flatMap(({ geo, mat, segment }, index) => {
        if (!materialColors[mat.name]) return [];
        const mesh = metal(scene, cold?.[index] ?? geo, 16, materialColors[mat.name]);
        mesh.userData.top = !!segment;
        return [mesh];
      });
      return;
    }
    const surface = rig.parts.findIndex(({ mat }) => !mat.transparent);
    const geo = shell(rig.parts[surface]?.geo);
    // Each formation draw admits a bounded set of losses across all
    // designs. Neither camera tier can need more than that many rows.
    const body = metal(scene, geo, Math.min(rig.deployed ?? 48, limit));
    body.userData.breach = true;
    body.userData.slot = slot;
    body.userData.surface = surface;
    body.userData.pivot = rig.high / 2;
    if (rig.select) body.userData.tactical = shell(rig.select(0)[surface]);
    body.material.color.setRGB(0.45, 0.39, 0.34);
    body.material.roughness = 0.82;
    remains[slot] = body;
  });
  // A torn plate has an irregular leading edge and a lighter sheared lip.
  const outline = new T.Shape();
  outline.moveTo(-0.51, -0.36);
  for (const [x, y] of [
    [-0.23, -0.46],
    [0.45, -0.33],
    [0.33, 0.02],
    [0.51, 0.14],
    [0.15, 0.41],
    [0.05, 0.3],
    [-0.18, 0.49],
    [-0.46, 0.38],
  ])
    outline.lineTo(x, y);
  outline.closePath();
  const geo = new T.ExtrudeGeometry(outline, { depth: 0.47, bevelEnabled: false })
    .translate(0, 0, -0.235)
    .rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const color = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    p.setXYZ(i, x + Math.sin(13 * z) * 0.09, y + x * z * 1.15, z + 0.19 * Math.sin(x * 13));
    const c = new T.Color(
      Math.abs(geo.attributes.normal.getY(i)) < 0.3 ? 0xd38550 : y > 0 ? 0x6b6560 : 0x2b2e31,
    )
      .convertSRGBToLinear()
      .multiplyScalar(0.54 + hash(i));
    color.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.computeVertexNormals();
  const fragments = metal(scene, geo, 640);
  // Upload only the torn edge temperature and original paint. The lip,
  // fasteners and enamel stripe are fixed in the spinning panel's frame.
  const state = new T.InstancedBufferAttribute(new Float32Array(fragments.instanceMatrix.count * 2), 2);
  geo.setAttribute('tear', state.setUsage(T.DynamicDrawUsage));
  fragments.material.roughness = 0.41;
  fragments.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 tear; varying vec2 condition; varying vec3 sheet; varying float lip;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        condition=tear;
        sheet=position;
        lip=1.-smoothstep(.2,.76,abs(normal.y));`,
      );
    shader.fragmentShader =
      'varying vec2 condition; varying vec3 sheet; varying float lip;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if(condition.y!=0.){
          float top=smoothstep(-.1,.2,sheet.y)*(1.-lip);
          vec3 paint=condition.y<0. ? vec3(.017,.093,.31) : vec3(.35,.025,.009);
          float band=1.-smoothstep(.06,.104,abs(sheet.x+.115));
          float bolt=length(abs(sheet.xz)-vec2(.28,.21));
          diffuseColor.rgb=mix(diffuseColor.rgb,paint,top*band);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),top*(1.-smoothstep(.052,.081,bolt)));
          diffuseColor.rgb+=vec3(.44,.38,.29)*top*(1.-smoothstep(.017,.045,bolt));
        }
        float hot=condition.x*lip*(.36+.64*smoothstep(-.34,.38,sheet.x));
        totalEmissiveRadiance+=vec3(2.6,.61*hot,.05*hot)*hot;`,
      );
  };
  // Six flats around a narrow shank. A single short-lived batch replaces
  // the two smallest chips in a heavy salvo, including their shadow pass.
  const profile = [
    [0, -0.7], [0.19, -0.7], [0.24, -0.58], [0.24, 0.18],
    [0.49, 0.18], [0.49, 0.55], [0.39, 0.65], [0, 0.65],
  ].map(([radius, y]) => new T.Vector2(radius, y));
  const bolts = metal(scene, new T.LatheGeometry(profile, 6).toNonIndexed(), 96, 0xcc925e);
  bolts.geometry.computeVertexNormals();
  bolts.material.roughness = 0.35;
  return {
    fragments,
    bolts,
    remains,
    structures,
    solids: [fragments, bolts, ...Object.values(remains), ...Object.values(structures).flat()],
  };
}
