import { createRelief } from './territory-relief.mjs';
import { createTerritory } from './territory.mjs';
import { territorySurface } from './territory-surface.mjs';
import { apronSurface, baseAprons } from './apron.mjs';
import { loadModel } from './cargo.mjs';
import { queueStand } from './verdant/stands.mjs';
import { onQuay, quay } from './verdant/quay.mjs';
import { supportSurface } from './support.mjs';
import { reefTraffic, tide, littoral, reefs, tideMotion, apronEdge, shoalChart, fordLevel } from './coast.mjs';
import { woodland, seams } from './terrain-woodland.mjs';
import { groves } from './terrain-botany.mjs';
import { shale } from './terrain-strand.mjs';
import { fixtures, contactField } from './terrain-props.mjs';
import { alignment, curve, causeway, alluvium } from './terrain-road.mjs';
import { createGroundMaps, createShoreMap, groundRain, washMap } from './verdant/ground.mjs';
export { groundRain } from './verdant/ground.mjs';
// Presentation coordinates are engine tiles. Geometry extends past both
// headquarters so the director and the free camera can orbit the whole map.
const T = globalThis.THREE;
const clamp = (x) => Math.min(1, Math.max(0, x));
const smooth = (t) => t * t * (3 - 2 * t);
const ramp = (a, b, x) => smooth(clamp((x - a) / (b - a)));
const lerp = (a, b, t) => a + (b - a) * t;
let region, gradedQuay, traffic;
let route = alignment([
  [0, 0],
  [1, 1],
]);
const TAU = Math.PI * 2;
function noise(x, z) {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function field(x, z) {
  const i = Math.floor(x),
    j = Math.floor(z),
    u = smooth(x - i),
    v = smooth(z - j);
  return lerp(lerp(noise(i, j), noise(i + 1, j), u), lerp(noise(i, j + 1), noise(i + 1, j + 1), u), v);
}

// The dry river meanders across the diagonal. A second, slower geological
// process fractures the banks, so the cliff lines don't follow the river UVs.
function river(x, z) {
  return route.across(x, z) - curve(route.along(x, z)) + 2 * field(x * 0.19, z * 0.19) - 1;
}
function shelf(x, z) {
  return (
    field(x * 0.162 + 7, z * 0.118 + 8) * 0.68 +
    field(x * 0.37, z * 0.49) * 0.24 +
    field(x * 0.82, z * 0.72) * 0.08
  );
}
export function height(x, z) {
  if (region) return region.height(x, z);
  // Grade the promenade into the same basin that supports the actors.
  // A sheet draped over the tidal shelves buckles where the quay meets water.
  if (gradedQuay && onQuay(x, z, 1.7)) {
    const shoulder = Math.max(quay.start - z, z - quay.end, Math.abs(x - quay.center(z)) - quay.width * 0.5);
    const apron = 0.196 + 3.69 * ramp(40, 23, z);
    const blend = ramp(0.36, 1.7, shoulder);
    return blend ? lerp(apron, basinHeight(x, z), blend) : apron;
  }
  return basinHeight(x, z);
}

function basinHeight(x, z) {
  const s = route.along(x, z),
    t = route.across(x, z),
    gap = t - curve(s);
  const pad = Math.min(s, route.length - s);
  const radius = Math.hypot(pad, t);
  if (radius <= 11) return tide(pad, t, gap, field, traffic?.(x, z));
  const edge = Math.abs(gap + 2 * field(x * 0.19, z * 0.19) - 1),
    bank = ramp(3.4, 8.8, edge);
  const plain = ramp(11, 17, radius);
  const bed = ramp(4.78, 6.38, Math.abs(gap));
  // Grade the shoulder through the service covers. Their maximum exposed
  // height on a traveled tile is .016 tiles, below the vehicle clearance.
  const flood = 0.196 + 0.013 * Math.sin(s * 0.064) * ramp(6, 13, pad);
  const ridge = ramp(10, 26, edge);
  const ledge = shelf(x, z);
  return lerp(
    radius < 17 ? tide(pad, t, gap, field, traffic?.(x, z)) : 0.196,
    flood +
      bed *
        (-0.15 +
          0.096 * field(x * 0.67, z * 0.67) +
          0.12 * field(x * 0.11, z * 0.11) +
          bank * (0.18 + 0.76 * ledge + 0.42 * ramp(0.48, 0.69, ledge) + 0.39 * ramp(0.64, 0.81, ledge)) +
          ridge * (0.9 + 5.7 * field(x * 0.065, z * 0.065) + 1.35 * field(x * 0.27, z * 0.27))),
    plain,
  );
}
// The minimap and transient surface effects use the midpoint of the
// shoreline shader's wet fringe. Low inland ground must stay dry.
export function shallows(x, z, y) {
  return waterDepth(x, z, y) > 0;
}
export function waterDepth(x, z, y) {
  if (region) return region.tide?.depth(x, z, y) ?? 0;
  const s = route.along(x, z),
    pad = Math.min(s, route.length - s),
    t = route.across(x, z);
  return pad * pad + t * t < 225 ? Math.max(0, fordLevel - (y ?? height(x, z))) : 0;
}
function surface(x, z) {
  const channel = river(x, z),
    edge = Math.abs(channel),
    ledge = shelf(x, z);
  const dunes = field(x * 0.22, z * 0.22) * 0.35 + field(x * 0.071, z * 0.071) * 0.65;
  const sand = clamp(0.78 - 0.185 * edge + (dunes - 0.45) * 1.17 + (0.51 - ledge) * 0.85);
  const turf =
    ramp(3.2, 4.9, edge) *
    (0.35 + 0.65 * ramp(0.06, 0.55, field(z * 0.17, x * 0.17))) *
    (1 - ramp(0.58, 0.92, ledge));
  const light =
    (0.62 + 0.5 * field(z * 0.19, x * 0.19) + 0.13 * field(x * 0.86, z * 0.86)) *
    (0.65 + 0.44 * ramp(0.31, 0.73, ledge));
  return [sand, turf, light];
}

export function mapGround(canvas, size) {
  if (region) return region.map(canvas);
  const ctx = canvas.getContext('2d'),
    n = canvas.width;
  const pixels = ctx.createImageData(n, n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i / n) * size,
        z = (j / n) * size;
      const [sand, turf, light] = surface(x, z);
      const s = route.along(x, z);
      const d = (height(x + 0.7, z) - height(x - 0.7, z)) * 0.42;
      const l = (0.4 + light * 0.6) * (1 + d);
      const pad = Math.min(s, route.length - s),
        t = route.across(x, z);
      const deck = pad > 0 && apronEdge(pad, t, t - curve(s)) < 0.71 + 1.92 * ramp(3, 11, pad);
      const terrain = [
        (38 + 58 * sand + 10 * turf) * l,
        (51 + 28 * sand + 13 * turf) * l,
        (57 + 7 * sand) * l,
        255,
      ];
      const water = shallows(x, z);
      pixels.data.set(water ? [27, 114, 120, 255] : deck ? [93, 95, 90, 255] : terrain, (j * n + i) * 4);
    }
  ctx.putImageData(pixels, 0, 0);
}

async function terrainMaps(renderer) {
  return [...createGroundMaps(renderer), createShoreMap()];
}

function bedrock(maps, contact, tideFx, aprons, territory) {
  const mat = new T.MeshStandardMaterial({ map: maps[0], roughness: 0.86 });
  mat.userData.washField = washMap(mat);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.aprons = { value: aprons };
    sh.uniforms.washField = { value: mat.userData.washField };
    sh.uniforms.shoreMap = { value: maps[10] };
    Object.assign(sh.uniforms, tideFx.uniforms);
    sh.uniforms.groundRain = groundRain;
    sh.uniforms.dune = { value: maps[2] };
    sh.uniforms.grass = { value: maps[4] };
    sh.uniforms.occlusion = { value: contact.texture };
    sh.uniforms.worldSpan = { value: contact.span };
    sh.uniforms.strata = { value: maps[6] };
    sh.uniforms.basalt = { value: maps[8] };
    sh.uniforms.deck = { value: maps[9] };
    sh.uniforms.distanceToBase = { value: route.length };
    sh.uniforms.projection = { value: new T.Vector4(route.x, route.z, route.dx, route.dz) };
    sh.vertexShader =
      'attribute vec4 biome; varying vec4 weights; varying vec2 road; varying vec2 escarpment; uniform vec4 projection;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nweights=biome; escarpment=vec2(position.y,normal.y); road=mat2(projection.zw,projection.w,-projection.z)*(position.xz-projection.xy);',
      );
    sh.fragmentShader =
      'varying vec4 weights; varying vec2 escarpment; uniform sampler2D strata; uniform float worldSpan,groundRain; uniform sampler2D occlusion,dune,grass,basalt;\n' +
      apronSurface + territorySurface(sh, territory) +
      alluvium +
      causeway +
      littoral +
      sh.fragmentShader
        // Surface lights stay allocated between bursts. Skip their BRDF
        // outside their finite radius, after Three applies attenuation.
        .replace(
          '#include <lights_physical_pars_fragment>',
          `
          #include <lights_physical_pars_fragment>
          #undef RE_Direct
          #define RE_Direct(lamp,geo,surf,ref) if(lamp.color!=vec3(0.)) RE_Direct_Physical(lamp,geo,surf,ref)
          `,
        )
        .replace(
          '#include <map_fragment>',
          `
        vec2 coord=vUv+.038*sin(vUv.yx*3.8)+.011*sin(vUv.yx*8.);
        #ifdef HAS_DOMAIN
          vec4 domain=texture2D(domainMap,(vUv*vec2(1.,-1.)/.142)*domainUV.x+domainUV.y);
          coord+=refractBed(vUv*vec2(1.,-1.)/.142,domain);
        #endif
        vec2 layers=mat2(.8,.6,-.6,.8)*coord+vec2(.6,.2);
        vec4 base=texture2D(map,coord*1.47);
        vec4 sand=texture2D(dune,coord*.92);
        vec4 moss=texture2D(grass,coord*1.84);
        vec4 basaltColor=texture2D(basalt,layers*1.21);
        float mineral=basaltColor.r-basaltColor.b;
        float cracks=clamp(basaltColor.g*3.8-.18,.23,1.41);
        vec2 grit=vec2(texture2D(shoreMap,coord*5.37).b,texture2D(shoreMap,layers*1.87).b);
        float breakup=(base.g-.146)*1.06+(cracks-.55)*.26;
        float blend=smoothstep(.09,.88,weights.x+.28*(sand.r-.48)-breakup);
        float green=smoothstep(.12,.88,weights.y+.5*moss.g-.56*breakup);
        vec3 slate=mix(vec3(.032,.042,.052),vec3(.079,.089,.094),smoothstep(.035,.39,base.g));
        vec3 rock=slate*(.65+cracks*.56)+vec3(.12,.049,.014)*max(0.,mineral);
        vec3 dust=sand.rgb*vec3(.254,.264,.315)*(.86+cracks*.22);
        vec3 soil=mix(rock,dust,blend);
        vec2 world=vUv*vec2(1.,-1.)/.142;
        float ao=texture2D(occlusion,(world+24.)/worldSpan).r;
        float loam=smoothstep(.21,.72,moss.a+.31*(grit.y-.5)+.27*(1.-ao));
        vec3 growth=mix(vec3(.078,.058,.031),vec3(.026,.061,.023),loam)*(.69+4.3*moss.g);
        vec3 ground=mix(soil,growth,green*.93)*weights.z;
        // Expose the layered cliff material at sharp changes of grade.
        // Project vertically along the route to prevent stretching the beds.
        vec2 cliffUV=vec2(road.x*.28,escarpment.x*.41+road.y*.127);
        vec3 bedding=texture2D(strata,cliffUV).rgb;
        float cliff=1.-smoothstep(.836,.992,escarpment.y+.032*(cracks-.72));
        vec3 strataColor=bedding*vec3(.41,.51,.6)*(.38+.73*cracks);
        ground=mix(ground,strataColor,cliff*.93);
        float hard,lip;
        vec3 path;
        vec4 casting=texture2D(deck,road.yx*.154);
        float footprint=max(.002,.58*max(fwidth(road.x),fwidth(road.y)));
        pavement(ground,totalEmissiveRadiance,sand.rgb,base.rgb,cracks,grit,casting.rgb,footprint,hard,lip,path);
        vec4 load=texture2D(washField,world*.119);
        // Rain finds the same low-frequency seams as the material breakup.
        // It darkens porous ground first, leaving mirror-like beads in the
        // sheltered pockets.  This remains visible under every campaign sky.
        float rainField=.53*grit.y+.24*grit.x+.23*basaltColor.g;
        // Brine survives on the level, pitted concrete of the tidal road.
        float brine=hard*(1.-cliff)*smoothstep(.473,.565,rainField-.35*lip)
          *(1.-smoothstep(.13,.44,escarpment.x))*.61;
        float rainPuddle=max(brine,groundRain*smoothstep(.512,.604,rainField-.22*lip));
        ground*=1.-.05*groundRain-.14*rainPuddle;
        totalEmissiveRadiance+=vec3(.011,.022,.035)*rainPuddle;
        vec2 waveSlope;
        vec3 eye=normalize(vViewPosition)*mat3(viewMatrix);
        float sea=shoreline(ground,totalEmissiveRadiance,cracks,ao,eye,grit,load,waveSlope,lip,hard);
        // Eroded shale breaks through at the edges, then thins to fines
        // on the causeway. Keep the contact shadows on top of the dust.
        float dry=1.-sea;
        float shale=(basaltColor.a-.502)*dry*(1.-.78*hard);
        float aggregate=(casting.a-.48)*dry*hard*(1.-.84*rainPuddle);
        float fines=(.46*(grit.x-.5)+.22*(grit.y-.5))*dry*(1.-.24*hard);
        ground=mix(ground,ground*1.22+vec3(.014,.017,.016),hard*dry);
        ground*=1.+fines+.89*shale+.33*aggregate;
        lip+=.018*shale+.0022*fines+.0018*aggregate;
        float damp=1.-smoothstep(.064,.208,escarpment.x+.026*(grit.y-.5));
        float approach=smoothstep(2.1,4.5,min(road.x,distanceToBase-road.x));
        vec3 sunDir=directionalLights[0].direction*mat3(viewMatrix);
        vec3 wear=scour(ground,lip,load,vec2(road.x,path.x),world,eye,sunDir,approach*hard,path.y,
          clamp(1.-ao+.57*path.z-34.*lip,0.,1.),hard,dry*(1.-cliff)*approach,max(damp,groundRain),
          .49*(grit.y-.5)+.28*aggregate,basaltColor.g*1.63,footprint);
        float iron=path.z*(1.-wear.r)*dry*approach;
        totalEmissiveRadiance*=1.-.62*wear.r;
        layApron(world,hard*dry,grit.y,footprint,ground,totalEmissiveRadiance,lip,iron);
        #ifdef HAS_DOMAIN
          settlement(world,domain,grit.y,footprint,sea,hard,ground,totalEmissiveRadiance,lip,iron);
          sea*=1.-domainSeal;
        #endif
        diffuseColor.rgb*=ground*mix(vec3(.01,.034,.067),vec3(1.),ao);
      `,
        )
        .replace(
          '#include <metalnessmap_fragment>', 'float metalnessFactor=.56*iron;',
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
        float roughnessFactor=mix(.82-.22*hard+.14*fines+.18*shale,.345,sea);
        roughnessFactor=clamp(roughnessFactor+.14*wear.r-.19*wear.g-.26*iron-.19*damp*dry-.16*aggregate,.28,.95);
        #ifdef HAS_DOMAIN
          roughnessFactor=mix(roughnessFactor,alloyRoughness,domainSeal);
        #endif
        roughnessFactor=mix(roughnessFactor,.24,(.14*groundRain+.86*rainPuddle));
      `,
        )
        // Encode the actual water coverage into the opaque plate for the lens.
        .replace(
          '#include <output_fragment>',
          '#include <output_fragment>\ngl_FragColor.a=1.-clamp(max(sea,rainPuddle),0.,1.);',
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        // World-space rise per height unit follows the texel pitch of
        // each material. One gradient lights that bed and the cuts in it.
        float detail=mix(.123*(base.a-.49),.173*(sand.a-.40),blend);
        detail=mix(detail,.073*(moss.a-.40),green)*mix(.46,.15,hard);
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 u=cross(dy,normal),v=cross(normal,dx);
        float depth=(detail+.017*cliff*bedding.r+.0018*cracks*(1.-max(green,blend))*(1.-hard)+lip)
                    *(1.-smoothstep(.004,.013,length(fwidth(coord))));
        normal=normalize(normal-(u*dFdx(depth)+v*dFdy(depth))/max(dot(dx,u),1e-8));
        if(sea>0.) {
          vec3 waterNormal=normalize(mat3(viewMatrix)*vec3(waveSlope.x*.49,1.,waveSlope.y*.49));
          normal=normalize(mix(normal,waterNormal,sea));
        }
      `,
        );
  };
  return mat;
}

// Independent terrain patches let the renderer cull most of the world.
// Sample one ring beyond each patch so adjacent normals meet at the seam.
function basin(scene, size, maps, contact, tideFx) {
  const steppe = region?.steppe;
  const floor = steppe ? region : supportSurface(height);
  scene.userData.surfaceHeight = floor.sample;
  // The mesh renders the waterline. Foot soles and drive wheels touch the
  // ford below it. Keep spray, wakes and aiming on the visible surface.
  scene.userData.fordHeight = steppe ? floor.sample : (x, z) => {
    const y = floor.sample(x, z);
    return y - 0.052 * ramp(0, region ? 0.076 : 0.041, waterDepth(x, z, y));
  };
  const { aprons, territory } = scene.userData;
  const material = region ? region.material(maps, contact, aprons, territory) : bedrock(maps, contact, tideFx, aprons, territory);
  if (territory) {
    const relief = createRelief(scene, territory, size);
    scene.userData.expand = relief.expand;
    material.addEventListener('dispose', () => {
      relief.dispose();
      territory.uniforms.domainMap.value.dispose();
    });
  }
  // The suspension samples the same mineral field as the road shader.
  scene.userData.washField = material.userData.washField;
  const span = 24;
  const ends = [
    [route.x, route.z],
    [route.x + route.dx * route.length, route.z + route.dz * route.length],
  ];
  const shelfDepth = !region && shoalChart(ends, height);
  // Survey the regional coast at the mesh pitch, including its offshore
  // islands. The pumped basin changes water coverage over this fixed bed.
  const offshore = region?.tide && shoalChart([[size / 2, size / 2]], height, {
    pitch: 2, reach: 3, extent: size / 2 + 8, level: region.tide.waterline,
  });
  const gridSize = steppe ? region.cells : 64;
  const heights = steppe ? region.survey : new Float32Array((gridSize + 3) ** 2);
  // Match patch resolution only where a coastline can enter the patch.
  // Smaller cells keep offscreen water out of both the camera and shadow pass.
  const near = (ox, oz, width) =>
    ends.some(
      ([x, z]) =>
        Math.max(ox - x, x - ox - width, 0) ** 2 + Math.max(oz - z, z - oz - width, 0) ** 2 < 13 ** 2,
    );
  function patch(ox, oz, span) {
    const coastal = !region && near(ox, oz, span);
    const grid = coastal || steppe ? gridSize : span * 2,
      stride = grid + 3,
      step = span / grid;
    const west = coastal && !near(ox - span, oz, span),
      east = coastal && !near(ox + span, oz, span);
    const north = coastal && !near(ox, oz - span, span),
      south = coastal && !near(ox, oz + span, span);
    const geo = new T.PlaneGeometry(span, span, grid, grid);
    const { position, uv, normal } = geo.attributes;
    const mix = new Float32Array(4 * position.count);
    for (let i = 0; i < stride; i++)
      for (let j = 0; j < stride; j++)
        heights[i + j * stride] = height(ox + (i - 1) * step, oz + (j - 1) * step);
    for (let i = 0; i < position.count; i++) {
      const col = i % (grid + 1),
        row = Math.floor(i / (grid + 1));
      // Collapse extra boundary vertices onto the half-tile grid to meet
      // neighboring low-resolution patches without open cracks.
      const joinX = (north && row === 0) || (south && row === grid);
      const joinZ = (west && col === 0) || (east && col === grid);
      const a = joinX ? Math.round(col / 4) * 4 : col;
      const b = joinZ ? Math.round(row / 4) * 4 : row;
      const x = ox + a * step,
        z = oz + b * step,
        p = a + 1 + (b + 1) * stride;
      // Both tiles must shade the shared edge at the coarser sample pitch.
      const dx =
        joinX || joinZ
          ? height(x - 0.5, z) - height(x + 0.5, z)
          : (heights[p - 1] - heights[p + 1]) / (step * 2);
      const dz =
        joinX || joinZ
          ? height(x, z - 0.5) - height(x, z + 0.5)
          : (heights[p - stride] - heights[p + stride]) / (step * 2);
      const k = 1 / Math.sqrt(dx * dx + dz * dz + 1);
      position.setXYZ(i, x, heights[p], z);
      normal.setXYZ(i, dx * k, k, dz * k);
      mix.set(region ? region.surface(x, z) : surface(x, z), 4 * i);
      // The shader projects both route axes from xz, leaving biome.w
      // available for the static bathymetry without another texture fetch.
      if (shelfDepth) mix[4 * i + 3] = shelfDepth(x, z);
      // Regional materials project all textures from bed.xz. Carry their
      // contour in the unused UV instead of allocating another attribute.
      if (offshore) uv.setXY(i, offshore(x, z), 0);
      else uv.setXY(i, x * 0.142, -z * 0.142);
    }
    if (!steppe && !region?.orbital) floor.add(ox, oz, span, grid, position.array);
    geo.setAttribute('biome', new T.BufferAttribute(mix, 4));
    addGround(geo);
  }
  function addGround(geo) {
    const ground = new T.Mesh(geo, material);
    ground.receiveShadow = ground.castShadow = true;
    scene.add(ground);
  }
  if (steppe) {
    // The level battlefield needs no shore tessellation. Share one survey
    // with picking, cameras and running gear, then wrap it in a distant range.
    patch(-region.apron, -region.apron, size + 2 * region.apron);
    addGround(region.horizon());
    region.bindSurface(scene, material);
    region.height = floor.sample;
    return;
  }
  if (region?.orbital) {
    // A finite, level hull ends exactly one tile outside the command grid.
    // Nothing beyond it should block the planet, debris or their shadows.
    const span = (size + 2) / 3;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) patch(i * span - 1, j * span - 1, span);
    return;
  }
  for (let ox = -72; ox < size + 64; ox += span)
    for (let oz = -72; oz < size + 64; oz += span) {
      if (region || !near(ox, oz, span)) patch(ox, oz, span);
      else {
        for (let i = 0; i < span; i += 8) for (let j = 0; j < span; j += 8) patch(ox + i, oz + j, 8);
      }
    }
}
// A broken cap and sheared strata give each outcrop a lit upper shelf.
// Split the rock along bedding planes, with wider ledges on one side
// and a broken cap. Smooth within a layer while preserving the cut edges.
export function crag() {
  const xyz = [],
    uv = [],
    idx = [],
    colors = [];
  const count = 14,
    stride = count + 1;
  const rings = [
    [1.03, -0.84, 0.38],
    [1.06, 0.08, 0.57],
    [0.87, 0.37, 0.68],
    [0.95, 0.44, 0.97],
    [0.81, 0.57, 0.77],
    [0.72, 0.65, 0.61],
    [0.78, 0.72, 0.94],
    [0.59, 0.91, 1],
    [0.46, 0.97, 1],
    [0.19, 1.01, 0.93],
  ];
  for (const [i, [width, h, occlusion]] of rings.entries()) {
    for (let j = 0; j <= count; j++) {
      const k = j % count,
        a = (TAU * k) / count,
        x = Math.cos(a),
        z = Math.sin(a);
      const edge = 0.91 + 0.25 * noise(k, 31) + 0.09 * Math.sin(a * 3.0);
      const chip = 0.047 * noise(i, k) - 0.043 * noise(i, 3 * k + 1);
      const radius = width * edge + chip;
      const y = h + width * (0.152 * z - 0.09 * x + 0.124 * (noise(k, 17) - 0.5)) + 0.46 * chip;
      const px = radius * x + 0.12 * y,
        pz = radius * z * 0.76;
      xyz.push(px, y, pz);
      if (i < 8) uv.push((2 * j) / count, 0.69 * y);
      else uv.push(0.5 + px * 0.69, 0.5 + pz * 0.69);
      const v = occlusion * (0.77 + 0.33 * noise(k + 51, i));
      colors.push(v, v, v);
      if (i && j) {
        const t = i * stride + j;
        idx.push(t - stride - 1, t - 1, t, t, t - stride, t - stride - 1);
      }
    }
  }
  const tip = xyz.length / 3;
  xyz.push(0.12, 1.04, 0);
  uv.push(0.58, 0.5);
  colors.push(0.98, 0.98, 0.98);
  for (let i = tip - stride; i < tip - 1; i++) idx.push(tip, i + 1, i);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  const t = new T.Vector3();
  for (let i = 0; i < tip; i += stride) {
    t.fromBufferAttribute(n, i)
      .add(new T.Vector3().fromBufferAttribute(n, i + count))
      .normalize();
    n.setXYZ(i, t.x, t.y, t.z);
    n.setXYZ(i + count, t.x, t.y, t.z);
  }
  return geo;
}

function fronds(count = 26) {
  const xyz = [],
    color = [],
    idx = [];
  for (let j = 0; j < count; j++) {
    const a = j * 2.4,
      x = Math.cos(a),
      z = Math.sin(a);
    const length = 0.37 + 0.64 * noise(1, j),
      reach = 0.14 + 0.67 * noise(4, j);
    const k = xyz.length / 3,
      bend = noise(j, 11) * 0.4;
    for (let b = 0; b <= 3; b++) {
      const t = b / 3,
        r = reach * (0.21 + 0.81 * t * t);
      const h = length * (t - bend * t * t * t);
      const width = 0.021 + 0.028 * noise(9, j);
      const light = 0.08 + (1 - (1 - t) ** 2) * (0.56 + 0.42 * noise(j, 67));
      for (const side of [-1, 1]) {
        const d = width * side * (1 - t);
        xyz.push(x * r - z * d, h, z * r + x * d);
        color.push(light * (0.66 + 0.6 * t), light, light * 0.76);
      }
      if (b > 0) {
        const p = k + b * 2;
        idx.push(p - 2, p - 1, p);
        if (b < 3) idx.push(p - 1, p + 1, p);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Three r147 disables instance culling by default. Give each patch its own
// world bounds while sharing all of the vertex buffers for that species.
function patches(scene, geometry, material, cellSpan = 16) {
  const cells = new Map(),
    color = new T.Color(),
    obj = new T.Object3D();
  geometry.computeBoundingSphere();
  const radius = geometry.boundingSphere.radius + geometry.boundingSphere.center.length();
  return {
    add(x, y, z, w, h, d, angle, tilt, tint) {
      const key = Math.floor(x / cellSpan) * 1024 + Math.floor(z / cellSpan);
      if (!cells.has(key)) cells.set(key, { items: [], box: new T.Box3(), margin: 0 });
      const cell = cells.get(key);
      obj.position.set(x, y, z);
      obj.rotation.set(tilt, angle, 0, 'YXZ');
      obj.scale.set(w, h, d);
      obj.updateMatrix();
      cell.items.push([obj.matrix.clone(), tint]);
      cell.box.expandByPoint(obj.position);
      cell.margin = Math.max(cell.margin, radius * Math.max(w, h, d));
    },
    finish(register) {
      const group = [];
      for (const { items, box, margin } of cells.values()) {
        const geo = new T.BufferGeometry();
        geo.index = geometry.index;
        geo.attributes = geometry.attributes;
        geo.boundingSphere = box.getBoundingSphere(new T.Sphere());
        geo.boundingSphere.radius += margin;
        const mesh = new T.InstancedMesh(geo, material, items.length);
        items.forEach(([matrix, tint], i) => {
          mesh.setMatrixAt(i, matrix);
          mesh.setColorAt(i, color.setHex(tint).convertSRGBToLinear());
        });
        mesh.frustumCulled = mesh.castShadow = mesh.receiveShadow = true;
        register?.(mesh);
        scene.add(mesh);
        group.push(mesh);
      }
      queueStand(scene, geometry, group);
    },
  };
}

function scatter(scene, size, maps, trails, visited, mark, water) {
  function clear(x, z, radius) {
    const r = radius + 0.71;
    for (let i = Math.max(0, Math.ceil(x - r)); i <= Math.min(size - 1, x + r); i++)
      for (let j = Math.max(0, Math.ceil(z - r)); j <= Math.min(size - 1, z + r); j++)
        if (visited.has(i + size * j) && (x - i) ** 2 + (z - j) ** 2 < r * r) return false;
    return true;
  }
  function protectedRoad(x, z) {
    const s = route.along(x, z),
      t = route.across(x, z);
    return (
      onQuay(x, z, 0.32) || Math.abs(t - curve(s)) < 3.47 || Math.min(s, route.length - s) ** 2 + t * t < 109
    );
  }
  // The procedural height between vertices can sit well above the actual
  // triangle at a break in the slope. Anchor every root to the rendered bed.
  const floor = scene.userData.surfaceHeight;
  const strata = new T.MeshStandardMaterial({
    vertexColors: true,
    map: maps[6],
    normalMap: maps[7],
    roughness: 0.82,
    normalScale: new T.Vector2(0.82, 0.82),
  });
  const stone = patches(scene, crag(), strata, 8);
  // Reserve the UV-seamed cliff for tall stacks. Exposed chips use the
  // scoured coastal cap and a lighter finish for the dried sediment.
  const dust = strata.clone();
  dust.color.setRGB(4.12, 5.02, 6.35);
  const chips = patches(scene, shale(), dust, 8);
  const reeds = patches(
    scene,
    fronds(),
    new T.MeshStandardMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.9,
    }),
    8,
  );
  // Talus fans and grasses grow in pockets. Only low exposed flakes and
  // short grasses can occupy the traversable bed of the valley.
  for (let i = -36; i < size + 36; i += 2)
    for (let j = -19; j <= 19; j++) {
      const s = i * 1.41 + noise(i, j) * 2,
        t = j * 1.98 + noise(j, i) * 2;
      const x = route.x + route.dx * s + route.dz * t,
        z = route.z + route.dz * s - route.dx * t;
      const edge = Math.abs(river(x, z));
      const peak = edge > 7 && noise(i, j + 11) > 0.54;
      const flat = peak && clear(x, z, 1.96);
      const patch = shelf(x, z);
      const sizeRock = flat
        ? 0.75 + noise(i, j + 51) * 1.88
        : edge > 3.4 && patch > 0.41
          ? 0.135 + 0.29 * noise(i, j + 24)
          : 0.046 + 0.06 * noise(i, j);
      const count = flat ? 10 : 7;
      const drift = noise(i + 77, j) > 0.5 ? 0x77859a : 0x7c7b7a;
      const angle = noise(j + 60, i) * 0.8 - 0.97;
      const fan = noise(i, j + 102) > 0.5 ? 1 : -1;
      for (let k = 0; k < count; k++) {
        const a = noise(i + k, j - 51) * TAU,
          r = noise(j + k, i);
        const sizeFactor = flat
          ? 0.12 + 0.92 * noise(i + k, j + 92) ** 3
          : (0.81 + 0.19 * r) / (1 + k * (0.47 + 0.6 * noise(i, j + k)));
        const sc = sizeRock * sizeFactor;
        if (sc < 0.042) continue;
        // Keep the largest plate near the break. The small chips
        // spread farther along the same bedding plane as the cap.
        const along = flat ? r * 1.87 : fan * sizeRock * (k * 0.59 + r * 0.67);
        const cross = flat ? 0 : sizeRock * (0.37 + k * 0.18) * Math.sin(a);
        const yaw = flat ? a : -angle;
        const px = x + along * Math.cos(yaw) - cross * Math.sin(yaw),
          pz = z + along * Math.sin(yaw) + cross * Math.cos(yaw);
        if ((flat && !clear(px, pz, sc * 1.47)) || protectedRoad(px, pz)) continue;
        const h = flat
          ? sc * (0.54 + noise(i - k, j))
          : Math.min(0.113, sc * (0.29 + 0.26 * noise(i - k, j)));
        mark(px, pz, sc * 1.42 + 0.064, 0.62);
        (flat ? stone : chips).add(
          px, floor(px, pz) - h * (flat ? 0.47 : 0.34), pz,
          sc, h, sc * (0.47 + 0.43 * noise(j, i + k)),
          angle + 0.58 * noise(i + k, j + 22), 0,
          flat ? drift : k % 3 ? 0x938e83 : fan < 0 ? 0x777d7b : 0x857c72,
        );
      }
      if (edge < 3.4 || patch > 0.68 || noise(j + 17, i) < 0.32) continue;
      const tint = noise(i, j) > 0.71 ? 0xb08f56 : 0x84915f;
      for (let k = 0; k < 7; k++) {
        const a = k * 2.4 + angle,
          r = noise(i + k + 91, j) * 0.93;
        const px = x + r * Math.cos(a),
          pz = z + r * Math.sin(a);
        if (protectedRoad(px, pz)) continue;
        const w = (0.18 + 0.26 * noise(i - k, j)) * (1 - r * 0.42);
        mark(px, pz, w * 1.1, 0.38);
        reeds.add(px, floor(px, pz) - 0.036, pz, w, w * (0.65 + 0.5 * noise(k, j)), w, a, 0, tint);
      }
    }
  const area = {
    scene, patches, route, height: floor, noise, maps, clear, mark, protectedRoad, water,
    nodes: trails.nodes ?? [], grass: reeds, stone: chips,
  };
  reefs(area);
  if (!trails.deposits) seams(area, stone);
  stone.finish();
  fixtures(area);
  const register = woodland(area);
  // The landing survey also plants reeds and chips around its moorings.
  chips.finish((mesh) => {
    mesh.name = 'Valley shale';
  });
  reeds.finish((mesh) => {
    mesh.name = 'Basin grass';
    register(mesh);
  });
  groves(area, register);
}
export async function landscape(scene, renderer, size, trails) {
  const grand = trails.grand === true;
  gradedQuay = !grand && trails.mission === 1;
  const visited = new Set(trails.tiles);
  traffic = !trails.mission && visited.size ? reefTraffic(size, visited) : null;
  route = alignment(
    trails.bases ?? [
      [0, 0],
      [size, size],
    ],
  );
  // Grand Battle shares the first mission's roster but no harbor or bases.
  // Picking, vehicle contact and the minimap all use the same region.
  region = grand
    ? (await import('./terrain-steppe.mjs')).steppe(size, field, ramp)
    : trails.mission > 1
      ? (await import('./terrain-regions.mjs')).createRegion(trails.mission, size, route, field, ramp)
      : null;
  const [maps, marsh] = await Promise.all([
    terrainMaps(renderer),
    region?.coast && trails.mission !== 20
      ? loadModel('./tools/verdant/life/strand.glb')
      : null,
  ]);
  if (marsh) region.bloom = marsh.scene.children[0];
  const contact = contactField(size);
  // Theater replays run at 60 Hz, campaign commands at 20 Hz. Match the
  // wind and weather clock in verdant/world across both time bases.
  const water = region ? null : tideMotion(route, trails.mission ? 20 : 60);
  if (!grand) scene.userData.aprons = baseAprons(route, trails.factions);
  if (!grand && trails.mission && trails.factions)
    scene.userData.territory = createTerritory(size, trails.factions, trails.nodes, trails.bases?.[2]);
  scene.userData.surfaceMaps = maps;
  scene.userData.markContact = contact.mark;
  basin(scene, size, maps, contact, water);
  if (region) {
    scene.userData.region = { ...region, maps, contact, patches, crag, fronds };
    region.scatter?.(scene, scene.userData.region, noise);
  } else scatter(scene, size, maps, trails, visited, contact.mark, water);
  scene.background = new T.Color(0xaabfd2);
  scene.fog = new T.FogExp2(0x89a1b2, 0.014);
  const key = new T.DirectionalLight(0xffebc7, 2.43);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { near: 0.1, far: 100, top: 19, bottom: -19, left: -19, right: 19 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -0.00024;
  key.shadow.normalBias = 0.022;
  const rim = new T.DirectionalLight(0x8bc5ff, 0.51);
  rim.position.set(5, 3, -6);
  scene.add(key, key.target, rim, new T.HemisphereLight(0xa9ccf1, 0x7b8884, 0.67));
  return key;
}

// For each ridge the eye can rise above it or swing in front of it on the
// orbit sphere. Taking the smaller angle avoids snapping to a vertical view
// for hills that are already behind the camera. The three rays leave room
// for the lower frame and for rocks beside the central line of sight.
export function clearPitch(center, yaw, pitch, distance, ground = region?.clearance ?? height) {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  const step = Math.min(0.36, distance / 16);
  // The portrait overview can travel five field widths. No rising ray can
  // meet the range after it clears the highest crest plus the full margin.
  const limit = ground === region?.clearance && pitch > 0
    ? (region.ceiling + 1.94 - center.y) / Math.tan(pitch)
    : Infinity;
  for (let d = step; d < limit && d < distance * Math.cos(pitch); d += step) {
    const range = d / distance,
      spread = Math.min(1.7, d * 0.21);
    const x = center.x + d * dx,
      z = center.z + d * dz;
    const margin = Math.min(0.195 * d, 0.36 + 1.58 * range * range);
    for (const offset of [-spread, 0, spread]) {
      const rise = ground(x + offset * dz, z - offset * dx) - center.y + margin;
      if (rise > d * Math.tan(pitch)) {
        pitch = Math.max(pitch, Math.min(Math.atan2(rise, d), Math.acos(range)));
      }
    }
  }
  return pitch;
}
