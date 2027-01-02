// Painted castings. Each surface was reconstructed from the unit's own
// painting and carries that painting as its texture. The near tier serves
// the Armory. The rank tier serves battles and holds every distant level.
import { rigs } from './cast-rigs.mjs';
import { available } from './cast-index.mjs';
import { wide } from './cast-unpack.mjs';

const T = globalThis.THREE;
const folder = new URL('../art/cast/', import.meta.url);
const store = new Map();
const loading = new Map();
const names = ['base', 'bump', 'orm'];

export const casts = available;
export const castFor = (id) => store.get(id);
// The complexion of a painted portrait, for the bare hands below it.
export const portraitTone = (id) => castFor(id + 'H')?.meta.skin;

// One worker opens every casting, in the order they were asked for.
let worker, jobs = 0;
const open = new Map();
function unpack(name) {
  if (!worker) {
    worker = new Worker(new URL('./cast-worker.mjs', import.meta.url), { type: 'module' });
    const settle = (job, how, value) => { open.get(job)?.[how](value); open.delete(job); };
    worker.onmessage = ({ data: { job, casting, error } }) =>
      casting ? settle(job, 'resolve', casting) : settle(job, 'reject', new Error(error));
    worker.onerror = ({ message }) => {
      for (const job of [...open.keys()]) settle(job, 'reject', new Error(message || 'No worker'));
      // A worker that never started would leave later jobs without an answer.
      worker.terminate();
      worker = null;
    };
  }
  return new Promise((resolve, reject) => {
    open.set(++jobs, { resolve, reject });
    worker.postMessage({ job: jobs, url: new URL(name, folder).href });
  });
}

function geometry({ position, normal, uv, color, surface, sway, skinIndex, skinWeight, index, low, high, radius }) {
  const geo = new T.BufferGeometry();
  const set = (name, array, size, normalized) => array && geo.setAttribute(name, new T.BufferAttribute(array, size, normalized));
  set('position', position, 3);
  set('normal', normal, 4, true);
  set('uv', uv, 2, true);
  set('color', color, 3);
  set('surface', surface, 3);
  set('skinIndex', skinIndex, 4);
  set('skinWeight', skinWeight, 4, true);
  geo.setIndex(new T.BufferAttribute(index, 1));
  if (sway) geo.userData.sway = sway;
  geo.boundingBox = new T.Box3(new T.Vector3(...low), new T.Vector3(...high));
  geo.boundingSphere = new T.Sphere(geo.boundingBox.getCenter(new T.Vector3()), radius);
  return geo;
}

async function picture(name, srgb) {
  const reply = await fetch(new URL(name, folder));
  if (!reply.ok) throw new Error(name + ' ' + reply.status);
  const bitmap = await createImageBitmap(await reply.blob(), {
    premultiplyAlpha: 'none', colorSpaceConversion: 'none',
  });
  const map = new T.Texture(bitmap);
  // The first stored row is v=0, so the upload needs no flip.
  map.flipY = false;
  map.anisotropy = 8;
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping;
  if (srgb) map.encoding = T.sRGBEncoding;
  map.needsUpdate = true;
  return map;
}

// Every head draws its hair and lashes from one sheet of strands.
let strand;

const sheets = async (stem) => {
  const [base, bump, orm] = await Promise.all(names.map((n) => picture(`${stem}.${n}.webp`, n === 'base')));
  return { base, bump, orm };
};

// The offsets of a face's expressions, as a picture of whole numbers.
function table({ data }) {
  const map = new T.DataTexture(data, wide, data.length / 4 / wide, T.RGBAIntegerFormat, T.ShortType);
  map.internalFormat = 'RGBA16I';
  map.needsUpdate = true;
  return map;
}

async function fetchCast(id, tier) {
  // A portrait comes in parts, each with a sheet of its own.
  const split = id.endsWith('H');
  const [{ meta, surfaces }, textures] = await Promise.all([
    unpack(`${id}.${tier}.bin`), split ? null : sheets(`${id}.${tier}`),
  ]);
  const cast = store.get(id) ?? { id };
  cast.meta = meta;
  if (split) {
    cast[tier] = { parts: await Promise.all(meta.parts.map(async ({ tex }, i) => {
      const { moods } = surfaces[i];
      const textures = tex === 'strand' ? { strand: await (strand ??= picture('strand.webp', true)) } : await sheets(`${id}.${tex}`);
      if (moods) textures.moods = table(moods);
      return { kind: tex.replace(/\d+$/, ''), geometry: geometry(surfaces[i]), textures, moods };
    })) };
  } else if (tier === 'near') cast.near = { geometry: geometry(surfaces[0]), textures };
  else {
    // The two levels behind the nearest share a smaller sheet of their own.
    cast.rank = { levels: surfaces.map(geometry), textures, mid: meta.mid && await sheets(`${id}.mid`) };
  }
  store.set(id, cast);
}

// A part of a face with everything its shader reads and nothing to see.
export function blank(kind) {
  const pixel = (encoding) => Object.assign(new T.DataTexture(new Uint8Array(4), 1, 1), { encoding, needsUpdate: true });
  const moods = { data: new Int16Array(4 * wide), rows: 0, stride: kind === 'strand' ? 1 : 2, moving: 0, reach: 0 };
  return {
    kind, moods,
    geometry: geometry({
      position: new Float32Array(9), normal: new Int8Array(12), uv: new Uint16Array(6),
      color: kind === 'strand' && new Float32Array(9), skinIndex: new Uint8Array(12),
      skinWeight: new Uint8Array(12), index: new Uint16Array(3), low: [0, 0, 0], high: [0, 0, 0], radius: 0,
    }),
    textures: {
      base: pixel(T.sRGBEncoding), strand: pixel(T.sRGBEncoding),
      bump: pixel(T.LinearEncoding), orm: pixel(T.LinearEncoding), moods: table(moods),
    },
  };
}

// A champion is cast in two pieces, the armor and the portrait. Krishna
// lends his portrait to the form he reveals. The Brahmastra has its rings.
const second = { P17: 'P16H', K17: 'K17R' };
const pieces = (id) => [id, second[id] ?? id + 'H'].filter((part) => available.has(part));
export const ready = (id, tier = 'rank') => pieces(id).every((part) => store.get(part)?.[tier]);
// How many of them have arrived. A model built earlier has to be built again.
export const arrived = (id, tier = 'rank') => pieces(id).filter((part) => store.get(part)?.[tier]).length;

// A missing or unreadable casting leaves the sculpted model in service.
export async function preload(ids, tier = 'rank') {
  await Promise.all([...new Set(ids.flatMap(pieces))].map((id) => {
    if (store.get(id)?.[tier]) return;
    const key = id + tier;
    if (!loading.has(key)) loading.set(key, fetchCast(id, tier).catch((error) => {
      console.warn('Casting unavailable:', id, error.message);
      loading.delete(key);
    }));
    return loading.get(key);
  }));
}

// Everything a unit has to hand to the graphics card, piece by piece.
export const cargo = (unit, tier) => pieces(unit).flatMap((id) => {
  const part = store.get(id)?.[tier];
  return part?.parts ?? part ?? [];
});

export function release(unit, tier, worn = []) {
  // Krishna and the form he reveals may be on show together.
  const shared = new Set(worn.flatMap(pieces));
  for (const id of pieces(unit)) {
    const cast = store.get(id), part = cast?.[tier];
    if (!part || shared.has(id)) continue;
    for (const { textures, mid, geometry, levels, finish } of part.parts ?? [part]) {
      for (const [name, map] of [...Object.entries(textures), ...Object.entries(mid || {})]) {
        if (name === 'strand') continue;
        map.dispose();
        map.image?.close?.();
      }
      (levels ?? [geometry]).forEach((g) => g.dispose());
      finish?.dispose();
    }
    delete cast[tier];
    loading.delete(id + tier);
    if (!cast.near && !cast.rank) store.delete(id);
  }
}

// Light enters skin and leaves it again a little further on, red furthest
// of all. The shadow's edge turns warm and the pores only show in the shine.
const lighting = () => T.ShaderChunk.lights_physical_pars_fragment.replace(
  'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
  `#ifdef CAST_SKIN
    vec3 bleed=vec3(.21,.10,.06)*castDepth;
    vec3 lit=saturate((dot(castSoft,directLight.direction)+bleed)/(1.+bleed));
    reflectedLight.directDiffuse+=mix(irradiance,directLight.color*lit,castDepth)*BRDF_Lambert(material.diffuseColor);
  #elif defined(CAST_HAIR)
    if(castStrand.w>.5){
      // A strand is a thin cylinder. It shines in a band across its length,
      // once from its surface and once, tinted, from inside.
      vec3 across=normalize(directLight.direction+geometry.viewDir);
      float slip=(castShift-.5)*.5,glint=.2+1.6*castShift*castShift;
      float first=dot(normalize(castStrand.xyz+geometry.normal*(slip-.07)),across);
      float second=dot(normalize(castStrand.xyz+geometry.normal*(slip+.13)),across);
      float facing=saturate(dot(geometry.normal,directLight.direction)*.7+.3);
      reflectedLight.directSpecular-=irradiance*BRDF_GGX(directLight.direction,geometry.viewDir,geometry.normal,material.specularColor,material.specularF90,material.roughness);
      reflectedLight.directSpecular+=directLight.color*facing*glint*(vec3(.016)*pow(max(0.,1.-first*first),46.)+(material.diffuseColor*.45+.0025)*pow(max(0.,1.-second*second),11.));
      reflectedLight.directDiffuse+=directLight.color*facing*facing*BRDF_Lambert(material.diffuseColor);
      // With the sun behind it, the loose edge of a head of hair lights up.
      float rim=1.-saturate(dot(geometry.normal,geometry.viewDir));
      float through=pow(saturate(dot(directLight.direction,-geometry.viewDir)*.85+.15),6.);
      reflectedLight.directSpecular+=directLight.color*(through*rim*rim*castThin)*sqrt(material.diffuseColor)*vec3(.46,.26,.13);
    }else reflectedLight.directDiffuse+=irradiance*BRDF_Lambert(material.diffuseColor);
  #else
    reflectedLight.directDiffuse+=irradiance*BRDF_Lambert(material.diffuseColor);
  #endif`);

// Light returned by the ground. A battlefield sets it; a studio floor is dark.
export const bounce = { value: new T.Color(0, 0, 0) };

// The bump sheet stores the tangent normal in red and green and the lamps
// in blue. The finish sheet stores exposure, roughness and metal. Weapons
// joined to a body carry their finish per vertex, where the casting has 0.
export function painted(shader) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef CAST_ARMS
        vPigment=color;
        vArms=surface;
      #endif`)
    .replace('void main() {', `
      #ifdef CAST_ARMS
        attribute vec3 color,surface;
        varying vec3 vPigment,vArms;
      #endif
      void main() {`);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef CAST_ARMS
        bool forged=vArms.y>.004;
        if(forged) diffuseColor.rgb=vPigment;
      #endif`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      #ifdef CAST_ARMS
        if(forged){ roughnessFactor=vArms.y; metalnessFactor=vArms.x; }
      #endif`)
    .replace('#include <normal_fragment_maps>', `
      vec3 mapN=texture2D(normalMap,vUv).xyz;
      float castGlow=mapN.z;
      mapN.xy=(mapN.xy*2.-1.)*normalScale;
      #ifdef CAST_ARMS
        if(forged){ mapN.xy=vec2(0.); castGlow=0.; }
      #endif
      #ifdef CAST_HAIR
        // The sheet holds the run of the strands, except on metal and on
        // the cloth of a turban, the only surface that is this rough.
        if(metalnessFactor<.5&&roughnessFactor<.76){
          float turn=.5*atan(mapN.y,mapN.x);
          vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
          vec2 s0=dFdx(vUv),s1=dFdy(vUv);
          vec3 a=cross(q1,normal),b=cross(normal,q0);
          vec3 along=(a*s0.x+b*s1.x)*cos(turn)+(a*s0.y+b*s1.y)*sin(turn);
          along-=normal*dot(along,normal);
          castStrand=vec4(along*inversesqrt(max(dot(along,along),1e-16)),1.);
          if(castStrand.y>0.) castStrand.xyz*=-1.;
          castShift=castGlow;
          mapN.xy=vec2(0.);
        }
        castGlow=0.;
      #endif
      mapN.z=sqrt(max(.04,1.-dot(mapN.xy,mapN.xy)));
      normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);
      #ifdef CAST_SKIN
        castDepth=castGlow;
        castGlow=0.;
        castSoft=normalize(mix(normal,geometryNormal,.7*castDepth));
      #endif`)
    // Broad wings and decks are seen at shallow angles. Weathered paint must
    // not turn into a white mirror there, as polished metal and glass do.
    .replace('#include <lights_physical_fragment>', `
      #if !defined(CAST_SKIN)&&!defined(CAST_HAIR)
        float castCloth=smoothstep(.58,.72,roughnessFactor)*(1.-smoothstep(.12,.4,metalnessFactor));
        #ifdef CAST_SUIT
          // A plate is painted on the outside only. A bent knee or a raised arm
          // can open a view into the shell, and that is dark. Cloth has two sides.
          if(!gl_FrontFacing){
            float castHollow=1.-castCloth;
            diffuseColor.rgb*=1.-.985*castHollow;
            metalnessFactor*=1.-castHollow;
            roughnessFactor=mix(roughnessFactor,.9,castHollow);
          }
        #endif
      #endif
      #include <lights_physical_fragment>
      #ifdef CAST_VEIL
        material.specularF90=mix(CAST_VEIL,1.,smoothstep(.5,.85,metalnessFactor));
      #endif
      #if !defined(CAST_SKIN)&&!defined(CAST_HAIR)
        // Woven cloth swallows most of the light that lacquer throws back.
        // With a plastic's gloss, black and maroon would wash out to grey.
        material.specularColor*=1.-.72*castCloth;
        material.specularF90*=1.-.72*castCloth;
      #endif`)
    .replace('#include <lights_physical_pars_fragment>', () => `
      #ifdef CAST_SKIN
        float castDepth=0.;
        vec3 castSoft=vec3(0.,0.,1.);
      #endif
      #ifdef CAST_HAIR
        vec4 castStrand=vec4(0.);
        float castShift=.5,castThin=.3;
      #endif
      ${lighting()}`)
    .replace('#include <emissivemap_fragment>', `
      castGlow*=castGlow;
      totalEmissiveRadiance+=diffuseColor.rgb*castGlow*castLamp;
      #ifdef CAST_ARMS
        if(forged) totalEmissiveRadiance+=vPigment*vArms.z;
      #endif
      diffuseColor.rgb*=1.-.8*castGlow;`)
    .replace('#include <aomap_fragment>', `
      float exposure=texture2D(roughnessMap,vUv).r;
      #ifdef CAST_ARMS
        if(forged) exposure=1.;
      #endif
      reflectedLight.indirectDiffuse*=mix(.55,1.,exposure);
      reflectedLight.indirectSpecular*=mix(.12,1.,exposure*exposure);
      // Sunlit ground throws light back up at whatever hangs above it.
      float castUnder=max(0.,-inverseTransformDirection(normal,viewMatrix).y)*(.3+.7*exposure);
      reflectedLight.indirectDiffuse+=material.diffuseColor*castBounce*castUnder;
      reflectedLight.indirectSpecular+=material.specularColor*castBounce*castUnder*.7;
      #ifdef CAST_SKIN
        // Nothing glints at the back of an open mouth.
        reflectedLight.directSpecular*=.75*smoothstep(.10,.62,exposure);
        reflectedLight.directDiffuse*=smoothstep(-.1,.45,exposure);
      #elif defined(CAST_FIELD)
        // The sun's shadow map is too coarse for the seams of an armor.
        reflectedLight.directSpecular*=.75*smoothstep(.10,.62,exposure);
        reflectedLight.directDiffuse*=smoothstep(-.1,.45,exposure);
      #else
        reflectedLight.directSpecular*=mix(.4,1.,exposure);
      #endif
      #ifdef CAST_HAIR
        if(castStrand.w>.5) reflectedLight.indirectSpecular*=.28*(.6+.8*castShift);
      #endif`)
    .replace('void main() {', `uniform float castLamp;
      uniform vec3 castBounce;
      #ifdef CAST_ARMS
        varying vec3 vPigment,vArms;
      #endif
      void main() {`);
  shader.uniforms.castLamp = { value: 3.4 };
  shader.uniforms.castBounce = bounce;
}

// Ribbons take their light from the head of hair they lie on, whichever
// side of the ribbon is seen.
function combed(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <alphatest_fragment>', `
      // Strands thinner than a pixel stay whole instead of breaking up.
      vec2 step2=vUv*1024.;
      float shrink=.5*log2(max(1.,max(dot(dFdx(step2),dFdx(step2)),dot(dFdy(step2),dFdy(step2)))));
      diffuseColor.a*=1.+.3*shrink;
      #include <alphatest_fragment>`)
    .replace('#include <normal_fragment_maps>', `
      normal=normalize(vNormal);
      vec3 q0=dFdx(-vViewPosition),q1=dFdy(-vViewPosition);
      vec2 s0=dFdx(vUv),s1=dFdy(vUv);
      vec3 along=cross(q1,normal)*s0.y+cross(normal,q0)*s1.y;
      castStrand=vec4(along*inversesqrt(max(dot(along,along),1e-16)),1.);
      if(castStrand.y>0.) castStrand.xyz*=-1.;
      castShift=saturate((texture2D(map,vUv).r-.68)*1.5+.5);`)
    .replace('#include <lights_physical_pars_fragment>', () => `
      vec4 castStrand=vec4(0.);
      float castShift=.5,castThin=1.;
      ${lighting()}`)
    .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular*=.15;');
}

export function finishFor({ base, bump, orm, strand: hair }, arms = false, kind = '', veil = 0) {
  if (kind === 'strand') {
    const m = new T.MeshStandardMaterial({
      map: hair, vertexColors: true, alphaTest: 0.32, alphaToCoverage: true,
      roughness: 0.62, metalness: 0, side: T.DoubleSide,
    });
    m.defines = { ...m.defines, CAST_HAIR: 1 };
    m.onBeforeCompile = combed;
    m.customProgramCacheKey = () => 'comb';
    return m;
  }
  const m = new T.MeshStandardMaterial({
    map: base, normalMap: bump, roughnessMap: orm, metalnessMap: orm,
    roughness: 1, metalness: 1, side: T.DoubleSide, envMapIntensity: 1.15,
  });
  if (arms) m.defines = { ...m.defines, CAST_ARMS: 1 };
  if (veil) m.defines = { ...m.defines, CAST_VEIL: veil.toFixed(3) };
  if (kind === 'skin') m.defines = { ...m.defines, CAST_SKIN: 1 };
  if (kind === 'mane') m.defines = { ...m.defines, CAST_HAIR: 1 };
  if (kind === 'suit') m.defines = { ...m.defines, CAST_SUIT: 1 };
  m.onBeforeCompile = painted;
  m.customProgramCacheKey = () => 'cast';
  return m;
}

// A face moves on the graphics card. Every vertex adds up its offsets, each
// weighted by how strongly the champion feels that expression.
export function expressive(material, { moods: { rows, stride, moving, reach }, textures }, feel) {
  const paint = material.onBeforeCompile;
  material.defines = { ...material.defines, CAST_MOOD: stride };
  material.onBeforeCompile = (shader) => {
    paint(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <morphnormal_vertex>', `
        #if CAST_MOOD>1
          objectNormal+=castMoved(1)*(1./16383.);
        #endif`)
      .replace('#include <morphtarget_vertex>', 'transformed+=castMoved(0)*castReach;')
      .replace('void main() {', `
        uniform highp isampler2D castMoods;
        uniform float castFeel[${feel.length}],castReach;
        uniform ivec2 castTable;
        vec3 castMoved(int slot){
          vec3 sum=vec3(0.);
          if(gl_VertexID>=castTable.x) return sum;
          int at=gl_VertexID*CAST_MOOD+slot;
          ivec2 cell=ivec2(at%${wide},at/${wide});
          for(int i=0;i<${feel.length};i++) if(castFeel[i]!=0.)
            sum+=castFeel[i]*vec3(texelFetch(castMoods,cell+ivec2(0,i*castTable.y),0).xyz);
          return sum;
        }
        void main() {`);
    Object.assign(shader.uniforms, {
      castMoods: { value: textures.moods }, castFeel: { value: feel },
      castReach: { value: reach }, castTable: { value: [moving, rows] },
    });
  };
  return material;
}

// Pivots only. The caller binds one skin or samples them into a palette.
export function skeleton(id) {
  const cast = store.get(id);
  const { joints, sockets = {} } = cast.meta;
  const root = new T.Group(), nodes = [], at = {};
  for (const { n, p, ax, at: [x, y, z] } of joints) {
    const node = new T.Group();
    node.name = n;
    node.userData.joint = true;
    if (ax) node.userData.axis = new T.Vector3(...ax).normalize();
    const origin = p < 0 ? [0, 0, 0] : joints[p].at;
    node.position.set(x - origin[0], y - origin[1], z - origin[2]);
    node.userData.rest = node.position.clone();
    node.userData.pivot = new T.Vector3(x, y, z);
    (p < 0 ? root : nodes[p]).add(node);
    nodes.push(node);
    at[n] = node;
  }
  root.name = id;
  root.userData.size = new T.Vector3(...cast.meta.size);
  const points = {};
  for (const [name, { j, at: [x, y, z], to }] of Object.entries(sockets)) {
    const point = new T.Group(), host = nodes[j];
    if (to) point.userData.toward = to;
    point.position.set(x, y, z).sub(host.userData.pivot);
    host.add(point);
    points[name] = point;
  }
  if (Object.keys(points).length) root.userData.sockets = points;
  root.userData.nodes = nodes;
  root.updateMatrixWorld(true);
  root.userData.animate = rigs(id, at, root);
  return root;
}

// Each model owns its buffers' lifetime but shares the arrays.
function wrap(part, { suit, veil } = {}) {
  const source = part.geometry ?? part.levels[0];
  const geometry = new T.BufferGeometry();
  geometry.index = source.index;
  geometry.attributes = { ...source.attributes };
  geometry.boundingBox = source.boundingBox;
  geometry.boundingSphere = source.boundingSphere;
  const skin = new T.SkinnedMesh(geometry, (part.finish ??= finishFor(part.textures, false, suit ? 'suit' : '', veil)));
  skin.castShadow = skin.receiveShadow = true;
  skin.frustumCulled = false;
  return skin;
}

export function castModel(id) {
  const cast = store.get(id);
  const part = cast?.near ?? cast?.rank;
  if (!part) return null;
  const root = skeleton(id), skins = {};
  root.updateMatrixWorld(true);
  const bones = new T.Skeleton(root.userData.nodes);
  // The same bones carry the surface of the battles and the one up close.
  root.userData.refine = (tier) => {
    const next = store.get(id)?.[tier];
    if (!skins[tier]) {
      if (!next) return false;
      const skin = (skins[tier] = wrap(next, cast.meta));
      root.add(skin);
      skin.bind(bones, new T.Matrix4());
    }
    for (const [name, skin] of Object.entries(skins)) skin.visible = name === tier;
    return true;
  };
  root.userData.refine(part === cast.near ? 'near' : 'rank');
  root.userData.shed = (tier) => {
    skins[tier]?.removeFromParent();
    skins[tier]?.geometry.dispose();
    delete skins[tier];
  };
  root.userData.animate(0, 0, 0, 0);
  root.updateMatrixWorld(true);
  return root;
}

// A soldier or a champion keeps the game's own skeleton, weapons and
// portrait. The casting stands at ease with its arms held clear, and each
// joint records the matrix from that stance into the joint's own frame.
export function outfit(root, meta) {
  const { frame } = root.children[0].children[0].userData;
  const turn = {}, inverse = [], nodes = [], hung = [];
  for (const { n, m, q, on, at } of meta.joints) {
    let bind, node = frame[n];
    if (on) {
      // Cloth hangs from a pivot of its own on the hips or the ribs.
      const host = meta.joints.findIndex((j) => j.n === on);
      node = new T.Group();
      node.name = n;
      node.userData.joint = true;
      node.position.set(...at).applyMatrix4(inverse[host]);
      bind = new T.Matrix4().makeTranslation(-node.position.x, -node.position.y, -node.position.z);
      bind.multiply(inverse[host]);
      nodes[host].add(node);
      turn[n] = turn[on];
      hung.push([n, node]);
    } else {
      bind = new T.Matrix4().fromArray(m);
      turn[n] = new T.Quaternion(...q);
    }
    nodes.push(node);
    inverse.push(bind);
  }
  const cloth = Object.fromEntries(hung);
  const ribs = new T.Quaternion(), arm = new T.Quaternion(), leg = new T.Vector3();
  const animate = root.userData.animate;
  const fall = (bone) => {
    arm.copy(frame.hip.parent.quaternion).multiply(frame.hip.quaternion).invert();
    return leg.set(0, -1, 0).applyQuaternion(bone.quaternion).applyQuaternion(arm);
  };
  // How far a thigh leans ahead of the hips, in radians.
  const lean = (thigh) => Math.atan2(fall(thigh).z, Math.max(0.2, -leg.y));
  // How far the lower half of a cloak has to swing to stay behind a leg.
  const trail = (s, kneeDrop = 2.3, heelDrop = 3.9, slack = 0.05) => {
    const swing = -fall(frame['thigh' + s]).z, knee = 1.84 * swing;
    const heel = knee - 1.83 * fall(frame['shin' + s]).z;
    return Math.max(0, Math.atan2(knee - 1.6 * slack, kneeDrop), Math.atan2(heel - slack, heelDrop));
  };
  // The plate over a hip rides on the thigh. When the leg goes behind, the
  // plate lags a little, as if it were hanging from the belt.
  const hips = new T.Quaternion(), lead = new T.Quaternion(), held = new T.Quaternion(), still = new T.Quaternion();
  const plate = (s) => {
    const behind = Math.min(1, Math.max(0, -fall(frame['thigh' + s]).z * 4));
    hips.copy(turn.hip).invert().premultiply(turn['thigh' + s]);
    arm.multiply(frame['thigh' + s].quaternion);
    lead.copy(arm).multiply(hips);
    held.slerpQuaternions(still, lead, 1 - 0.3 * behind);
    cloth['skirt' + s].quaternion.copy(arm.invert()).multiply(held).multiply(hips.invert());
  };
  root.userData.animate = (time, move = 0, attack = 0, seed = 0, ...rest) => {
    const result = animate(time, move, attack, seed, ...rest);
    ribs.copy(frame.chest.quaternion).multiply(turn.chest);
    for (const s of ['R', 'L']) {
      if (!turn['pad' + s]) continue;
      // A pauldron rides between the ribs and the raised arm.
      arm.copy(frame['arm' + s].quaternion).multiply(turn['arm' + s]);
      frame['pad' + s].quaternion.slerpQuaternions(ribs, arm, 0.45);
    }
    if (hung.length) {
      const right = lean(frame.thighR), left = lean(frame.thighL);
      const t = time + seed * 6.089, flow = 0.035 * Math.sin(t * 2.3) + 0.05 * move * Math.sin(t * 9.58 - 0.8);
      const set = (n, x, z = 0, y = 0) => cloth[n]?.rotation.set(x, y, z);
      for (const s of ['R', 'L']) if (cloth['skirt' + s]) plate(s);
      set('flapF', -Math.max(right, left, 0) * 0.92 + flow * 0.5);
      set('flapB', -Math.min(right, left, 0) * 0.92 + 0.12 * move + flow);
      // Long coat-tails reach below the knees, so they stay behind the heels too.
      if (cloth.tails) set('tails', Math.max(trail('R', 1.8, 3.2, -0.05), trail('L', 1.8, 3.2, -0.05), -Math.min(right, left, 0) * 0.92 + 0.16 * move) + flow);
      // A cloak hangs plumb behind a leaning back and lifts at a run.
      // Over a low crouch it follows the turn of the hips and swings free of them.
      // Its lower half hangs over the hips, however far the chest turns to aim.
      const { x: bow, y: turned } = frame.chest.rotation, low = Math.min(1, Math.max(0, bow - 0.25) * 5);
      // The corner of a turned hip pushes the cloth out. Below it hangs plumb again.
      const push = 0.16 * (1 - low) * Math.min(1, Math.abs(turned));
      const back = 0.34 * move * (1 - 0.45 * low) - bow * (0.55 - 0.34 * low) + flow + push;
      set('capeA', back, 0.05 * move * Math.sin(t * 4.79), -0.42 * low * turned);
      if (cloth.capeB) set('capeB', Math.max(trail('R') - back - bow,
        0.3 * move - bow * 0.2 + 0.05 * Math.sin(t * 2.3 - 0.9) + 0.09 * move * Math.sin(t * 9.58 - 1.9) - push, trail('L') - back - bow), 0, -0.55 * (1 - low) * turned);
      set('crest', -0.16 * move + 0.03 * Math.sin(t * 2.7) + 0.05 * move * Math.sin(t * 9.58 - 1.2));
    }
    return result;
  };
  return { nodes, inverse };
}

export function dress(root, id) {
  const cast = store.get(id);
  const { nodes, inverse } = outfit(root, cast.meta), skeleton = new T.Skeleton(nodes, inverse);
  const skins = {}, { hands } = root.userData;
  root.userData.animate(0);
  root.updateMatrixWorld(true);
  // The same bones carry either surface. The ranks' own one has hands of
  // its own, the other is cast for the sculpted pair.
  const wear = root.userData.wear = (tier) => {
    const part = store.get(id)?.[tier];
    if (!skins[tier]) {
      if (!part) return false;
      skins[tier] = wrap(part, cast.meta);
      root.add(skins[tier]);
      skins[tier].bind(skeleton, new T.Matrix4());
    }
    for (const [name, skin] of Object.entries(skins)) skin.visible = name === tier;
    hands?.forEach((hand) => { hand.visible = tier === 'near'; });
    return true;
  };
  wear(cast.near ? 'near' : 'rank');
  root.userData.shed = (tier) => {
    skins[tier]?.removeFromParent();
    skins[tier]?.geometry.dispose();
    delete skins[tier];
  };
}
