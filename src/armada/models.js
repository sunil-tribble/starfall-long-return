import {
  drives,
  mechanism,
  siteSegment,
  siteRotation,
  siteVertex,
  citadelSources,
} from '../field/citadel.js';
import { animator } from './articulation.js';
import { moveVertex } from './pose-palette.js';
import { bindMobileShadow } from '../field/unit-shadows.js';
import { design, shipyard, infrastructure } from './catalog.js';
import { mineral, tissue, surface, flint, prism, enamel, sinew, dermis } from './finish.js';

export { moveVertex };

const T = globalThis.THREE;
const motion = [
  'rest',
  'wingL',
  'wingR',
  'legL',
  'legR',
  'armL',
  'armR',
  'spin',
  'wheel',
  'tendril',
  'pulse',
  'hover',
  'recoil',
];
function linear(color) {
  return T.ColorManagement.legacyMode ? color.clone().convertSRGBToLinear() : color;
}

// Field batches flatten many separately-authored plates into one material.
// Merge only byte-identical shader rows: this preserves every hard normal,
// finish, animation pivot and plate mask while avoiding repeated vertex work.
function compactVertices(geometry, indices) {
  const entries = Object.entries(geometry.attributes);
  const count = geometry.attributes.position.count;
  if (!count) return indices;
  const streams = entries.map(([, attr]) => ({
    attr,
    raw: attr.array instanceof Float32Array
      ? new Uint32Array(attr.array.buffer, attr.array.byteOffset, attr.array.length)
      : attr.array,
  }));
  const position = streams.find(({ attr }) => attr === geometry.attributes.position),
    normal = streams.find(({ attr }) => attr === geometry.attributes.normal),
    joint = streams.find(({ attr }) => attr === geometry.attributes.joint);
  const capacity = 2 ** (33 - Math.clz32(count));
  const slots = new Uint32Array(capacity);
  const rows = new Uint32Array(count), remap = new Uint32Array(count);
  const mask = capacity - 1;
  let unique = 0;
  function same(a, b) {
    for (const { attr, raw } of streams) {
      const width = attr.itemSize, A = a * width, B = b * width;
      for (let i = 0; i < width; i++) if (raw[A + i] !== raw[B + i]) return false;
    }
    return true;
  }
  for (let row = 0; row < count; row++) {
    let h = 0x811c9dc5;
    for (const { attr, raw } of [position, normal, joint]) {
      const offset = row * attr.itemSize;
      for (let i = 0; i < attr.itemSize; i++) h = Math.imul(h ^ raw[offset + i], 0x01000193);
    }
    let slot = h & mask;
    while (slots[slot]) {
      const source = slots[slot] - 1;
      if (same(row, source)) break;
      slot = (slot + 1) & mask;
    }
    if (!slots[slot]) {
      rows[unique] = row;
      slots[slot] = row + 1;
      remap[row] = unique++;
    } else remap[row] = remap[slots[slot] - 1];
  }
  if (unique === count) return indices;
  for (const [name, attr] of entries) {
    const width = attr.itemSize, array = new attr.array.constructor(unique * width);
    for (let row = 0; row < unique; row++) {
      const source = rows[row] * width, target = row * width;
      for (let i = 0; i < width; i++) array[target + i] = attr.array[source + i];
    }
    geometry.setAttribute(name, new T.BufferAttribute(array, width, attr.normalized));
  }
  const Index = unique > 65534 ? Uint32Array : Uint16Array;
  const compact = new Index(indices.length);
  for (let i = 0; i < indices.length; i++) compact[i] = remap[indices[i]];
  return compact;
}
export function articulation(mesh) {
  for (let m = mesh; m; m = m.parent) if (m.userData.motion) return m.userData;
  return { motion: 'rest' };
}

// Build two batches at most. Normals are transformed before welding the
// draw streams so mirrored parts, moving pivots and split edges survive.
function batch(meshes, unit, origin, size) {
  let n = 0,
    f = 0;
  for (const { geometry: g } of meshes) {
    n += g.attributes.position.count;
    f += g.index?.count ?? g.attributes.position.count;
  }
  const g = new T.BufferGeometry();
  function buffer(key, width, Type = Float32Array) {
    const a = new T.BufferAttribute(new Type(n * width), width, Type !== Float32Array);
    g.setAttribute(key, a);
    return a;
  }
  const positions = buffer('position', 3),
    normals = buffer('normal', 3);
  const colors = buffer('color', 3, Uint8Array),
    finish = buffer('finish', 4, Uint8Array);
  const plate = unit.faction === 0 ? buffer('plate', 3, Uint16Array) : null;
  const bone = buffer('joint', 4),
    light = buffer('glow', 3, Uint8Array);
  const indices = new (n > 65534 ? Uint32Array : Uint16Array)(f);
  const vec = new T.Vector3(),
    normal = new T.Matrix3();
  let base = 0,
    at = 0;
  for (const mesh of meshes) {
    const { geometry: geo, material: mat, matrixWorld: matrix } = mesh;
    const { motion: tag, pivot = [0, 0, 0] } = unit.site ? mechanism(mesh) : articulation(mesh);
    const joint = (unit.site ? drives : motion).indexOf(tag);
    if (joint < 0) throw Error(unit.name + ' unknown motion ' + tag);
    const xyz = Array.isArray(pivot) ? pivot : pivot.toArray();
    const ox = (xyz[0] - origin.x) * size,
      oy = (xyz[1] - origin.y) * size,
      oz = (xyz[2] - origin.z) * size;
    const c = linear(mat.color),
      glow = linear(mat.emissive).clone().multiplyScalar(mat.emissiveIntensity);
    const type =
      unit.faction === 2 ? mineral(mesh) : unit.faction === 1 ? tissue(mesh) : mat.roughness > 0.28 ? 3 : 0;
    const p = geo.attributes.position,
      v = geo.attributes.color;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (plate) {
      if (geo.attributes.plate) plate.array.set(geo.attributes.plate.array, base * 3);
      else plate.array.fill(65535, base * 3, (base + p.count) * 3);
    }
    normal.getNormalMatrix(matrix);
    for (let i = 0; i < p.count; i++) {
      const j = i + base;
      vec.fromBufferAttribute(p, i).applyMatrix4(matrix).sub(origin).multiplyScalar(size);
      positions.setXYZ(j, vec.x, vec.y, vec.z);
      vec.fromBufferAttribute(geo.attributes.normal, i).applyNormalMatrix(normal);
      normals.setXYZ(j, vec.x, vec.y, vec.z);
      // Encode light and pigment as square roots to preserve dark chitin
      // and basalt transitions in byte-sized vertex attributes.
      colors.setXYZ(
        j,
        Math.sqrt(Math.min(1, c.r * (v ? v.getX(i) : 1))),
        Math.sqrt(Math.min(1, c.g * (v ? v.getY(i) : 1))),
        Math.sqrt(Math.min(1, c.b * (v ? v.getZ(i) : 1))),
      );
      finish.setXYZW(j, mat.roughness, mat.metalness, mat.opacity, type / 5);
      bone.setXYZW(j, ox, oy, oz, joint);
      light.setXYZ(
        j,
        Math.sqrt(Math.min(1, glow.r / 5)),
        Math.sqrt(Math.min(1, glow.g / 5)),
        Math.sqrt(Math.min(1, glow.b / 5)),
      );
    }
    const index = geo.index?.array;
    for (let i = 0; i < (index?.length ?? p.count); i += 3) {
      const a = base + (index ? index[i] : i),
        b = base + (index ? index[i + 1] : i + 1),
        c = base + (index ? index[i + 2] : i + 2);
      const A = 3 * a,
        B = 3 * b,
        C = 3 * c;
      const x = (positions.array[B + 1] - positions.array[A + 1]) * (positions.array[C + 2] - positions.array[A + 2]) -
        (positions.array[B + 2] - positions.array[A + 2]) * (positions.array[C + 1] - positions.array[A + 1]);
      const y = (positions.array[B + 2] - positions.array[A + 2]) * (positions.array[C] - positions.array[A]) -
        (positions.array[B] - positions.array[A]) * (positions.array[C + 2] - positions.array[A + 2]);
      const z = (positions.array[B] - positions.array[A]) * (positions.array[C + 1] - positions.array[A + 1]) -
        (positions.array[B + 1] - positions.array[A + 1]) * (positions.array[C] - positions.array[A]);
      // Source kits can contain a locally mirrored seam even when their
      // object transform is not mirrored. Match every welded triangle to
      // its authored vertex normals before front-face culling it.
      const outward = x * (normals.array[A] + normals.array[B] + normals.array[C]) +
        y * (normals.array[A + 1] + normals.array[B + 1] + normals.array[C + 1]) +
        z * (normals.array[A + 2] + normals.array[B + 2] + normals.array[C + 2]);
      indices[at++] = a;
      indices[at++] = outward < 0 ? c : b;
      indices[at++] = outward < 0 ? b : c;
    }
    base += p.count;
  }
  g.setIndex(new T.BufferAttribute(compactVertices(g, indices), 1));
  return g;
}
export function assemble(obj, unit) {
  obj.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(obj, true),
    size = box.getSize(new T.Vector3());
  const span = Math.max(size.x, size.y, size.z);
  if (!(span > 0 && Number.isFinite(span))) throw Error('No geometry for ' + unit.name);
  const origin = box.getCenter(new T.Vector3());
  origin.y = box.min.y;
  const lists = [[], []];
  obj.traverse((m) => {
    if (m.isMesh) lists[m.material.transparent ? 1 : 0].push(m);
  });
  return {
    high: (size.y * unit.span) / span,
    layers: lists.map((l) => (l.length ? batch(l, unit, origin, unit.span / span) : null)),
  };
}

function skin(unit, side, transparent, clock, animation) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    // `batch()` repairs every welded winding against its authored normal.
    // Opaque hulls therefore keep their physical outside face; glazing is
    // intentionally thin and remains two-sided.
    side: transparent ? T.DoubleSide : T.FrontSide,
    transparent,
    depthWrite: !transparent,
    roughness: 1,
    metalness: 1,
    name: transparent ? 'Glazing' : 'Armor',
  });
  mat.userData.clock = clock;
  mat.customProgramCacheKey = () =>
    (unit.facility ? 'harbor-' : unit.site ? 'site-' : 'armada-') + unit.faction;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.unitSpan = { value: unit.span };
    sh.uniforms.clockTick = clock;
    sh.uniforms.teamLight = { value: new T.Color().setRGB(...(side === 2 ? [0.56, 0.18, 1] : side ? [1, 0.155, 0.04] : [0.038, 0.41, 1])) };
    sh.vertexShader =
      `
      ${unit.faction === 0 ? 'attribute vec3 plate; varying vec3 vPlate;' : ''}
      uniform float clockTick, unitSpan;
      attribute vec4 finish, joint, surfaceState;
      attribute vec3 glow;
      varying vec4 vFinish;
      varying vec3 vGlow,vQuarry;
      varying vec2 vHealth;
    ` +
      sh.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          unit.site
            ? '#include <beginnormal_vertex>' +
                siteRotation +
                'objectNormal.xz = spin*objectNormal.xz; objectNormal.xy = flap*objectNormal.xy;'
            : '#include <beginnormal_vertex>\nvec3 transformed=position;\n' + moveVertex,
        )
        .replace(
          '#include <begin_vertex>',
          `${unit.site ? '#include <begin_vertex>' : ''}
      vFinish=finish;vGlow=glow*glow*5.;vQuarry=position/unitSpan;
      ${unit.faction === 0 ? 'vPlate=plate;' : ''}
      vHealth=${unit.facility ? 'vec2(0.)' : 'surfaceState.yz'};
      ${unit.site ? siteVertex + 'if(circuit==5. || circuit==6.) vGlow*=.965-.65*cos(phase);' : 'vGlow*=1.+.36*surfaceState.w+.62*surfaceState.z;'}`,
        );
    animation?.atlas.bind(sh, true);
    sh.fragmentShader =
      surface +
      `
      varying vec4 vFinish;
      varying vec3 vGlow;
      varying vec2 vHealth;
      ${unit.faction === 0 ? 'varying vec3 vPlate;' : ''}
      uniform vec3 teamLight;
    ` +
      sh.fragmentShader
        // A muzzle flash lights very few of the deployed ranks. Three has
        // already computed range attenuation and visibility, so avoid a full
        // GGX evaluation for every out-of-range light on every hull fragment.
        .replace(
          '#include <lights_physical_pars_fragment>',
          `#include <lights_physical_pars_fragment>
          void directHull(IncidentLight lamp, GeometricContext geo, PhysicalMaterial plate,
                          inout ReflectedLight light) {
            if(lamp.visible && dot(geo.normal,lamp.direction)>0.)
              RE_Direct_Physical(lamp,geo,plate,light);
          }
          #undef RE_Direct
          #define RE_Direct directHull`,
        )
        .replace(
          '#include <color_fragment>',
          `diffuseColor.rgb*=vColor.rgb*vColor.rgb;
        diffuseColor.a*=vFinish.z;
        diffuseColor.rgb*=1.-vHealth.x*.48;
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*teamLight,.23);`,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFinish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFinish.y;')
        .replace(
          '#include <emissivemap_fragment>',
          `
        totalEmissiveRadiance+=vGlow;
        float pixels=length(fwidth(vQuarry));
        if(pixels<.02){
          ${unit.faction === 2 ? 'if(vFinish.w>.10 && vFinish.w<.3){' + flint + '}else if(vFinish.w>.9){' + dermis + '}else if(vFinish.w>.3){' + prism + '}' : unit.faction === 0 ? 'if(vFinish.w>.5){' + enamel + '}' : 'if(vFinish.w>.1){float tissue=vFinish.w;' + sinew + '}'}
        }
        float rim=1.-abs(dot(normal,normalize(vViewPosition)));
        ${
          unit.faction === 1
            ? `
        // Warm wrap light keeps the face readable against the cold, backlit river.
        vec3 bounce=sqrt(max(diffuseColor.rgb,vec3(0.)))*vec3(.41,.29,.245);
        totalEmissiveRadiance+=bounce*(.32+.66*max(normal.y,0.)+.56*rim);
        `
            : ''
        }
        ${
          unit.faction === 0
            ? `
          // Keep the machined silhouette and hot sights visible against dark ground
          // when the full-resolution materials collapse below a pixel.
          float tactical=smoothstep(.004,.023,pixels);
          // Broad sky and deck reflections separate plates in shadow. Resolve
          // the cold strip on the shoulder and the warm return below it.
          vec3 reflected=reflect(-normalize(vViewPosition),normal);
          float sky=smoothstep(-.23,.74,reflected.y-.25*reflected.x);
          float deck=smoothstep(.35,.85,-reflected.y);
          vec3 steel=mix(vec3(.032),sqrt(max(vec3(0.),diffuseColor.rgb)),.76);
          float polish=metalnessFactor*(1.-.56*roughnessFactor);
          vec3 sheen=vec3(.44,.62,.86)*sky+vec3(.46,.25,.13)*deck;
          totalEmissiveRadiance+=steel*(.073+.19*max(0.,normal.y)+sheen*(.56+polish));
          totalEmissiveRadiance+=tactical*(.12*rim*rim*vec3(.98,.82,.68)+vGlow*.54);
        `
            : ''
        }
        ${
          unit.faction === 2
            ? `
          // At tactical scale, pick out the sunward facets in gold and the
          // opposing edges in fleet color. Preserve black stone in the valleys.
          float tactical=smoothstep(.004,.021,pixels);
          float facet=max(0.,dot(normal,vec3(-.66,.56,.5)));
          vec3 gold=vec3(1.,.47,.084)*facet*facet;
          float dark=1.-smoothstep(.04,.38,max(diffuseColor.r,diffuseColor.b));
          totalEmissiveRadiance+=tactical*(gold*(.24+.32*dark)+teamLight*(.038+.37*rim)+vGlow*.7);
        `
            : ''
        }
        // Resolve fleet color on opposing shoulders, keeping the center
        // of each plate clear for its own material and damage response.
        float flank=clamp(.72*normal.x+.46*normal.y+.14,0.,1.);
        float distanceMix=smoothstep(.002,.025,pixels);
        totalEmissiveRadiance+=teamLight*((.011+.065*flank)*flank+
          distanceMix*(.025+.26*rim*rim+.18*flank*flank));
        totalEmissiveRadiance+=vec3(.73,.15,.012)*vHealth.x*vHealth.y;
      `,
        );
  };
  return mat;
}
// Bases are authored around a fixed apron, with their own below-ground
// foundations. Never recenter a turret around its extended weapon.
function assembleSite(root, unit) {
  root.updateMatrixWorld(true);
  const high = new T.Box3().setFromObject(root, true).max.y * unit.span;
  const lists = Array.from({ length: 6 }, () => []);
  root.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const segment = siteSegment(mesh);
    lists[segment * 2 + Number(mesh.material.transparent)].push(mesh);
  });
  const origin = new T.Vector3();
  return {
    high,
    layers: lists.map((group) => (group.length ? batch(group, unit, origin, unit.span) : null)),
    anchor: (name) => root.getObjectByName(name)?.getWorldPosition(new T.Vector3()).multiplyScalar(unit.span),
  };
}

export async function fieldRig(kind, faction, side, poses) {
  const unit = design(kind, faction);
  const { build } = await shipyard(unit);
  const tier = (detail) =>
    unit.site ? assembleSite(build(detail, side), unit) : assemble(build(detail), unit);
  const far = tier(false),
    near = tier(true);
  const weapon = kind === 10;
  const animation = unit.site ? null : animator(unit, near, far);
  const clock = { value: 0 },
    parts = [],
    low = [],
    full = [];
  for (let i = 0; i < near.layers.length; i++) {
    if (!near.layers[i] && !far.layers[i]) continue;
    const geo = near.layers[i] ?? far.layers[i];
    full.push(geo);
    low.push(far.layers[i] ?? geo);
    const segment = i >> 1;
    parts.push({ geo, mat: skin(unit, side, !!(i & 1), clock, animation), pose: poses[segment], segment });
  }
  return {
    armada: !unit.site,
    animation,
    unit,
    parts,
    high: near.high,
    axis: weapon ? near.anchor('YawAnchor') : null,
    elevation: weapon ? near.anchor('ElevationAnchor') : null,
    jets: null,
    emitters: weapon ? [near.anchor('FocusAnchor')] : null,
    hover: faction === 2 && [0, 1, 8].includes(kind),
    power: unit.site && !weapon ? citadelSources(unit, side, near.anchor) : null,
    rotors: [],
    select: (pixels) => (pixels > (unit.site ? 230 : 156) ? full : low),
  };
}

export function mobileRig(kind, faction, side, hull) {
  return fieldRig(kind, faction, side, [hull]);
}

// Resource sites belong to the expedition. Share geometry within one field,
// never fill levels or clocks. A spent mine leaves its socket in the terrain.
function harborTier(unit, root) {
  root.updateMatrixWorld(true);
  const payload = new Set(),
    bins = [[], []],
    wakes = [];
  root.getObjectByName('Reservoir')?.traverse((m) => payload.add(m));
  root.traverse((m) => {
    if (m.isMesh) bins[Number(payload.has(m))].push(m);
    if (/^Wake\d+$/.test(m.name)) wakes.push(m.getWorldPosition(new T.Vector3()).multiplyScalar(unit.span));
  });
  if (!bins[0].length || !(unit.air ? wakes.length : bins[1].length)) throw Error('Incomplete ' + unit.name);
  const layers = bins.filter((b) => b.length).map((b) => batch(b, unit, new T.Vector3(), unit.span));
  return { unit, layers, wakes };
}

export async function loadHarbor(faction) {
  const factories = await Promise.all(
    infrastructure.map(async (kind) => {
      const unit = design(kind, faction);
      const { build } = await shipyard(unit);
      const tiers = [];
      return [kind, (detail) => (tiers[+detail] ??= harborTier(unit, build(detail)))];
    }),
  );
  return Object.fromEntries(factories);
}

export function harborModel(field, kind, clock) {
  const tier = field.harbor[kind];
  const { unit, layers, wakes } = tier(false);
  const mat = skin(unit, 0, false, clock);
  mat.envMap = field.roster[0].parts[0].mat.envMap;
  const parts = layers.map((geo, i) => {
    const mesh = new T.Mesh(geo, mat);
    mesh.name = i ? 'Reservoir' : unit.name;
    mesh.castShadow = mesh.receiveShadow = true;
    bindMobileShadow(mesh, unit.span, siteRotation + siteVertex);
    return mesh;
  });
  let high = false;
  function detail(next) {
    if (next === high) return;
    high = next;
    const { layers } = tier(next);
    for (let i = 0; i < parts.length; i++) parts[i].geometry = layers[i];
  }
  return { unit, parts, wakes, detail };
}
