import { territorySurface } from './territory-surface.mjs';
import { apronSurface } from './apron.mjs';
import { surf } from './coast-surf.mjs';
import { deckWear } from './deck-wear.mjs';
import { itinerary } from './terrain-itinerary.mjs';
import { topography, shoreMaterial } from './terrain-shores.mjs';
import { foundations } from './terrain-landmarks.mjs';
import { groundRain, washMap } from './verdant/ground.mjs';
import { alluvium } from './terrain-road.mjs';
// Roads are surveyed in world tiles. A segment on the map, its cut in the
// terrain, and the inlaid rails in the material all use these same endpoints.
const T = globalThis.THREE;
const regions = {
  2: {
    roads: [
      [
        [11, 53],
        [14, 24],
        [53, 11],
      ],
      [
        [11, 53],
        [40, 49],
        [53, 11],
      ],
    ],
    sites: [
      [14, 24, 4.5],
      [40, 49, 4.5],
    ],
    wide: 1.35,
    relief: 1.18,
    color: [73, 116, 142],
    paint: [165, 192, 183],
  },
  3: {
    roads: [
      [
        [11, 53],
        [21, 54],
        [31, 53],
        [45, 42],
        [53, 11],
      ],
      [
        [31, 53],
        [30, 38],
        [24, 30],
      ],
    ],
    sites: [[31, 53, 4]],
    wide: 1.76,
    relief: 1.64,
    color: [159, 81, 47],
    paint: [223, 167, 113],
  },
  4: {
    roads: [
      [
        [11, 53],
        [17, 49],
        [18, 38],
        [30, 32],
        [41, 39],
        [54, 45],
        [68, 45],
      ],
    ],
    sites: [
      [18, 38, 2.75],
      [30, 32, 2.75],
      [41, 39, 2.75],
      [54, 45, 2.75],
    ],
    wide: 2.26,
    relief: 0.82,
    color: [65, 53, 114],
    paint: [146, 134, 189],
  },
  5: {
    roads: [
      [
        [11, 53],
        [13, 21],
        [27, 21],
        [33, 31],
        [46, 48],
        [53, 11],
      ],
      [
        [11, 53],
        [33, 31],
        [53, 11],
      ],
    ],
    sites: [
      [13, 21, 2.5],
      [33, 31, 2.5],
      [46, 48, 2.5],
    ],
    wide: 1.36,
    relief: 1.36,
    color: [113, 55, 47],
    paint: [144, 123, 99],
  },
  6: {
    roads: [
      [
        [11, 53],
        [29, 16],
        [53, 11],
      ],
      [
        [11, 53],
        [49, 34],
        [53, 11],
      ],
      [
        [29, 16],
        [49, 34],
      ],
    ],
    sites: [
      [29, 16, 3.5],
      [49, 34, 3.5],
    ],
    wide: 2.11,
    relief: 0.91,
    color: [111, 111, 90],
    paint: [212, 171, 110],
  },
};

export function createRegion(mission, size, route, field, ramp) {
  // Campaign layouts are the canonical survey. Keep the small legacy table as
  // a fallback for an old standalone scene with no mission plan.
  const spec = itinerary(mission) ?? regions[mission],
    clock = { value: 0 };
  if (!spec) return null;
  const { roads, sites, wide, relief } = spec;
  const lots = foundations(mission);
  const segments = roads.flatMap((road) =>
    road.slice(1).map(([a, b], i) => {
      const [x, z] = road[i],
        dx = a - x,
        dz = b - z;
      return { x, z, dx, dz, inv: 1 / (dx * dx + dz * dz) };
    }),
  );
  const pads = [
    [route.x, route.z, 3.76],
    [route.x + route.length * route.dx, route.z + route.length * route.dz, 3.76],
    ...sites,
  ];
  function roadDistance(x, z) {
    let best = Infinity;
    for (const seg of segments) {
      const a = x - seg.x,
        b = z - seg.z,
        s = Math.min(1, Math.max(0, (a * seg.dx + b * seg.dz) * seg.inv));
      best = Math.min(best, (a - s * seg.dx) ** 2 + (b - s * seg.dz) ** 2);
    }
    return Math.sqrt(best);
  }
  function margin(x, z) {
    let d = roadDistance(x, z) - wide;
    for (const [px, pz, r] of pads) d = Math.min(d, Math.sqrt((x - px) ** 2 + (z - pz) ** 2) - r);
    return d;
  }
  const edge = (x, z) => Math.max(-x, -z, x - size, z - size);
  const hill = (x, z) =>
    field(0.096 * x + mission, 0.117 * z) * 0.64 + field(0.22 * x, 0.24 * z - mission) * 0.36;
  const grade = spec.colors && topography(mission, spec, hill, field, edge, ramp);
  function height(x, z) {
    if (spec.orbital) return 0.196;
    // Once we pass all the lots and roads their grading weight is zero.
    if (grade && edge(x, z) > 7) return grade(x, z, 7);
    let cut = margin(x, z);
    for (const [px, pz, r] of lots) {
      if (Math.abs(x - px) < r + 7 && Math.abs(z - pz) < r + 7)
        cut = Math.min(cut, Math.sqrt((x - px) ** 2 + (z - pz) ** 2) - r);
    }
    if (cut < 0.24) return 0.196;
    if (grade) return grade(x, z, cut);
    const n = hill(x, z),
      grain = field(x * 0.47, z * 0.5);
    // The playable basin has shallow banks. Only the distant skyline gets
    // the full relief of the mountain range, plus its secondary ridgeline.
    const dome = ramp(0.28, 0.89, n);
    const near = (0.05 * grain + 0.14 * n + 0.7 * dome) * relief - 0.15;
    const far = ramp(2, 26, edge(x, z)) * (1.7 + dome * 5 + 13 * field(x * 0.043 + 4, z * 0.051));
    return 0.196 + near * ramp(0.24, 6.5, cut) + far;
  }
  function surface(x, z) {
    return [
      hill(x, z),
      field(x * 0.34, z * 0.42),
      field(x * 0.049 - 10, z * 0.045),
      field(x * 0.75, z * 0.71),
    ];
  }
  // Draw-down changes the water film and how far boots can submerge.
  // The map, GPU and unit contacts use the same basin depth field.
  const ebb = { value: 0 };
  const waterline = 0.11;
  const drain = (x, z) => (0.052 + 0.108 * field(0.049 * x - 10, 0.045 * z)) * (1 - ramp(0, 4, edge(x, z)));
  const tide = spec.coast
    ? {
        waterline,
        count: { value: 0 },
        wakes: Array.from({ length: 10 }, () => new T.Vector3()),
        ebb,
        depth(x, z, h = height(x, z)) {
          return Math.max(0, waterline - h - (ebb.value ? drain(x, z) * ebb.value : 0));
        },
        wet(x, z, h) {
          return this.depth(x, z, h) > 0;
        },
      }
    : null;
  function map(canvas) {
    const ctx = canvas.getContext('2d'),
      n = canvas.width,
      image = ctx.createImageData(n, n);
    const depth = mission === 8 ? new Float32Array(n * n) : null;
    const lights = depth ? new Float32Array(n * n) : null;
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = (i * size) / n,
          z = (j * size) / n,
          p = (j * n + i) * 4;
        const slope = height(x + 0.7, z) - height(x - 0.7, z);
        const road = margin(x, z) < 0,
          light = road ? 0.82 : (0.48 + 0.53 * hill(x, z)) * (1 + 0.65 * slope);
        const level = tide && !road ? height(x, z) : 0.196;
        const shallow = level < waterline;
        if (depth && shallow) {
          depth[p / 4] = (waterline - level) / drain(x, z);
          lights[p / 4] = light;
        }
        const color = road ? spec.paint : shallow ? spec.sea : spec.color;
        for (let k = 0; k < 3; k++) image.data[p + k] = light * color[k];
        image.data[p + 3] = 255;
      }
    ctx.putImageData(image, 0, 0);
    if (depth) {
      // Cache the shoreline at commissioning. Twelve small map updates
      // avoid resurveying the road cuts for each tick of pump progress.
      let stage = 0;
      tide.redraw = () => {
        const step = Math.floor(ebb.value * 12);
        if (step === stage) return;
        stage = step;
        for (let i = 0; i < depth.length; i++) {
          if (!depth[i]) continue;
          const color = depth[i] > ebb.value ? spec.sea : spec.color;
          for (let k = 0; k < 3; k++) image.data[4 * i + k] = lights[i] * color[k];
        }
        ctx.putImageData(image, 0, 0);
      };
      tide.redraw();
    }
  }
  const lanes = segments.map(({ x, z, dx, dz }) => new T.Vector4(x, z, dx, dz));
  const disks = pads.map((p) => new T.Vector3(...p));
  const material = (maps, contact, aprons, territory) =>
    pavement(maps, contact, mission, lanes, disks, wide, clock, spec.colors, tide, aprons, territory);
  return {
    height,
    surface,
    map,
    material,
    margin,
    edge,
    clock,
    sites,
    lots,
    segments,
    wide,
    tide,
    orbital: spec.orbital,
    lunar: spec.lunar,
    coast: spec.coast,
    colors: spec.colors,
  };
}

// A tiling distance-to-fracture field supplies broken ice, salt polygons,
// and lava veins. Bake it once so even the wide establishing shot needs
// only one filtered texture read per layer instead of a cell search.
function fractures() {
  const n = 512,
    cells = 12,
    data = new Uint8Array(n * n * 4);
  let seed = 712;
  const points = Float32Array.from(
    { length: cells * cells * 2 },
    () => 0.12 + 0.76 * ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296),
  );
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i * cells) / n,
        z = (j * cells) / n,
        a = Math.floor(x),
        b = Math.floor(z);
      let d1 = 9,
        d2 = 9,
        id = 0;
      for (let k = a - 1; k <= a + 1; k++)
        for (let l = b - 1; l <= b + 1; l++) {
          const p = 2 * (((k + cells) % cells) + ((l + cells) % cells) * cells);
          const d = (x - k - points[p]) ** 2 + (z - l - points[p + 1]) ** 2;
          if (d < d1) {
            d2 = d1;
            d1 = d;
            id = p;
          } else d2 = Math.min(d, d2);
        }
      const q = 4 * (j * n + i);
      data[q] = Math.min(255, 470 * (Math.sqrt(d2) - Math.sqrt(d1)));
      data[q + 1] = points[id] * 255;
      data[q + 2] = Math.min(255, 255 * Math.sqrt(d1));
      // Alpha stores a smooth independent surface field. Sample it with
      // several scales and directions to keep distant water from tiling.
      const u = (x - a) ** 2 * (3 - 2 * (x - a)),
        v = (z - b) ** 2 * (3 - 2 * (z - b));
      const c = (a + 1) % cells,
        d = (b + 1) % cells;
      const row = 2 * b * cells,
        next = 2 * d * cells;
      const top = points[row + 2 * a] * (1 - u) + points[row + 2 * c] * u;
      const bottom = points[next + 2 * a] * (1 - u) + points[next + 2 * c] * u;
      data[q + 3] = 255 * (top * (1 - v) + bottom * v);
    }
  const tex = new T.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.generateMipmaps = tex.needsUpdate = true;
  return tex;
}

function pavement(maps, contact, mission, lanes, disks, wide, clock, colors, tide, aprons, territory) {
  const mat = new T.MeshStandardMaterial({ map: maps[0], normalMap: maps[1] });
  mat.defines = {
    REGION: mission,
    SEGMENTS: lanes.length,
    PADS: disks.length,
    WAKE_COUNT: tide?.wakes.length ?? 0,
  };
  const crust = fractures(),
    wear = deckWear(T);
  mat.userData.washField = tide && washMap(mat);
  mat.addEventListener('dispose', () => {
    crust.dispose();
    wear.dispose();
  });
  // Tangency at the two road mouths puts each old turning arc inside
  // its own pad. Straight through-routes approach a line as radius grows.
  const turns = disks.map(({ x, y, z: radius }) => {
    const mouths = [];
    for (const lane of lanes) {
      const offset = new T.Vector2(lane.x - x, lane.y - y);
      const heading = new T.Vector2(lane.z, lane.w);
      if (offset.lengthSq() < 0.001) mouths.push(heading.normalize());
      else if (offset.add(heading).lengthSq() < 0.001) mouths.push(heading.normalize().negate());
    }
    if (mouths.length < 2) return new T.Vector3(0, 0, -1);
    const [a, b] = mouths;
    const half = Math.min(1.55, Math.acos(Math.max(-1, Math.min(1, a.dot(b)))) / 2);
    const center = a.clone().add(b);
    if (center.lengthSq() < 0.0001) center.set(-a.y, a.x);
    center.setLength(radius / Math.cos(half));
    return new T.Vector3(center.x, center.y, radius * Math.tan(half));
  });
  // The segment directions are constant across every pixel of the map.
  // Keep the distance along the selected lane in world units for its markings.
  const spans = lanes.map(({ z, w }) => Math.hypot(z, w));
  const roads = lanes.map(({ x, y, z, w }, i) => new T.Vector4(x, y, z / spans[i], w / spans[i]));
  mat.onBeforeCompile = (sh) => {
    const inputs = {
      aprons,
      sediment: maps[2],
      fineNormal: maps[3],
      stone: maps[8],
      plating: maps[9],
      crust,
      wear,
      grainField: maps[10],
      washField: mat.userData.washField,
      contactMap: contact.texture,
      contactSpan: contact.span,
      lanes: roads,
      spans,
      disks,
      turns,
      wide,
    };
    if (colors) {
      const names = ['shore', 'highland', 'deep', 'causeway', 'beacon'];
      colors.forEach((color, i) => {
        inputs[names[i]] = new T.Color(color).convertSRGBToLinear();
      });
    }
    for (const [name, value] of Object.entries(inputs)) sh.uniforms[name] = { value };
    sh.uniforms.groundRain = groundRain;
    if (tide) {
      sh.uniforms.ebb = tide.ebb;
      sh.uniforms.wetUnits = tide.count;
      sh.uniforms.wakes = { value: tide.wakes };
    }
    sh.uniforms.season = clock;
    sh.vertexShader =
      'attribute vec4 biome; varying vec4 soil; varying vec3 bed;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nsoil=biome; bed=position;',
      );
    sh.fragmentShader =
      'uniform sampler2D grainField;\n' +
      common +
      (tide ? surf : '') +
      apronSurface + territorySurface(sh, territory) +
      alluvium +
      sh.fragmentShader
        .replace('#include <map_fragment>', ground)
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=exposedMetal;')
        // The opaque ground owns the plate's spare alpha. Only actual water
        // and puddles should reflect passing units in the depth pass.
        .replace(
          '#include <output_fragment>',
          '#include <output_fragment>\ngl_FragColor.a=1.-clamp(poolGloss,0.,1.);',
        )
        .replace(
          '#include <lights_fragment_end>',
          `
          #include <lights_fragment_end>
          #if WAKE_COUNT>0
            // Leave room for the reflected flash in the lens pass. Roll
            // off all channels together to keep the color of the light.
            vec3 glint=reflectedLight.directSpecular;
            float peak=max(glint.r,max(glint.g,glint.b));
            reflectedLight.directSpecular*=(1.-.86*poolGloss*(1.-wetDeck))
                /(1.+wetDeck*2.6*max(0.,peak-.10));
          #endif
        `,
        )
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(grit,.19,.96);')
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 coarse=texture2D(normalMap,uv*1.61).xyz;
        vec3 fine=texture2D(fineNormal,uv*1.17).xyz;
        // Both maps use world xz. Combine their gradients with the cast
        // panel relief before projecting once into the sloping ground plane.
        vec3 detail=mix(coarse,fine,softness)*2.-1.;
        vec2 slope=detail.xy*(strength/max(.4,detail.z));
        vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
        vec3 u=cross(dy,normal), v=cross(normal,dx);
        vec2 dh=vec2(dFdx(relief)-dot(dFdx(p),slope),dFdy(relief)-dot(dFdy(p),slope));
        #if WAKE_COUNT > 0
          // Rain softens the casting without erasing drop rings and
          // the roughness that breaks up the edge of a reflected flash.
          dh*=1.-(.87-.29*wetDeck)*max(film,trough);
        #endif
        normal=normalize(normal-(u*dh.x+v*dh.y)/max(dot(dx,u),.00000001));
      `,
        );
  };
  return mat;
}

const common = `
  varying vec4 soil;
  varying vec3 bed;
  uniform sampler2D sediment,fineNormal,stone,plating,crust,contactMap,wear;
  uniform float contactSpan,wide,season,groundRain;
  uniform vec4 lanes[SEGMENTS];
  uniform float spans[SEGMENTS];
  uniform vec3 shore,highland,deep,causeway,beacon;
  #if WAKE_COUNT > 0
    uniform vec3 wakes[WAKE_COUNT];
    uniform int wetUnits;
    uniform float ebb;
  #endif
  uniform vec3 disks[PADS],turns[PADS];
  float line(float x,float r,float aa) {return 1.-smoothstep(r-aa,r+aa,abs(x));}
  float distTo(float x,float period) {return abs(fract(x/period+.5)-.5)*period;}
  vec3 corridor(vec2 p) {
    vec3 result=vec3(1.e8,0.,0.);
    for(int i=0;i<SEGMENTS;i++) {
      vec2 d=lanes[i].zw, a=p-lanes[i].xy;
      float t=clamp(dot(a,d),0.,spans[i]);
      vec2 delta=a-t*d;
      float r=dot(delta,delta);
      if(r<result.x) result=vec3(r,t,dot(a,vec2(-d.y,d.x)));
    }
    return vec3(sqrt(result.x),result.yz);
  }
`;

const ground = `
  vec2 p=bed.xz, uv=p*.142+sin(p.yx*.59)*.04;
  #ifdef HAS_DOMAIN
    vec4 domain=texture2D(domainMap,p*domainUV.x+domainUV.y);
    uv+=refractBed(p,domain);
  #endif
  vec4 etched=texture2D(grainField,p*.142);
  vec4 scar=texture2D(grainField,p.yx*.043+etched.rg*.0025);
  #if WAKE_COUNT > 0
    vec4 bedload=texture2D(washField,p*.119);
  #endif
  float aa=max(.002,.56*max(fwidth(p.x),fwidth(p.y)));
  float hi=1.-smoothstep(.019,.064,aa);
  vec2 rock=texture2D(map,uv*1.61).rg;
  vec2 sand=texture2D(sediment,uv*1.17).rg;
  vec4 vein=texture2D(stone,uv.yx*1.41);
  float shale=hi*(vein.a-.502);
  vec2 warped=p+vec2(soil.w,soil.y)*.89+(sand-.41)*.46;
  warped+=.47*sin(p.yx*vec2(.49,.69)+vec2(soil.y,soil.w))+.19*cos(p*.92+soil.x*11.);
  vec4 plate=texture2D(crust,warped*.024);
  vec3 tile=texture2D(crust,mat2(.8,.6,-.6,.8)*warped*.086).rgb;
  float value=clamp(.49+vein.g*1.8+rock.g*.78+sand.g*.2,.36,1.47);
  float grit=.81, strength=.53, softness=.37;
  float relief=.009*vein.g+.005*rock.g;
  float heightMix=soil.x+.28*(soil.z-.5);
  float mask=heightMix+.21*(soil.y-.5)+.24*(value-.77);
  float ao=texture2D(contactMap,(p+24.)/contactSpan).r;
  vec3 road=corridor(p);
  float edge=road.x, s=road.y;
  float hazard=distTo(s+.53*edge,.42);
  float side=line(edge-wide+.2,.035,aa);
  float tracks=line(abs(edge-.53*wide)-.21,.095,aa+.036);
  float rail=line(edge-wide+.065,.069,aa);
  float channel=line(edge-wide+.34,.078,aa);
  float station=line(distTo(s,2.14),.013,aa);
  float deck=line(edge,wide,aa);
  // The channels of the fracture map carry joint distance, aggregate,
  // pitting and turbulence. Work at three scales so grunge doesn't swim.
  vec4 gritMap=texture2D(crust,p*.43+tile.xy*.024);
  float abrasion=clamp(.54*(tile.b-.43)+.37*(gritMap.b-.48)+.43*(plate.a-.48),-.38,.38);
  float oil=.51+.41*smoothstep(.23,.87,mask);
  float wash=clamp(.39+sand.r*.77+vein.g*.48+1.36*abrasion,.08,1.03);

  vec3 under,base,glow=vec3(0.),paint=vec3(.78,.48,.12);
  vec3 lamps=vec3(1.12,.5,.088);
  float joint=station*.56+line(edge,.01,aa)*.56;
  vec4 metal=texture2D(plating,p*.32);
  float aggregate=hi*(metal.a-.48);
  float alloy=.55+metal.g*metal.g*1.34;
  float laneMark=line(edge-.061,.022,aa)*line(distTo(s,1.61),.42,aa);
  float drain=rail*line(distTo(s,.115),.027,aa);
  float dash=line(distTo(s,1.37),.14,aa);
  float lamp=rail*dash;
  float poolGloss=0.;
  float sparkle=.5+.5*sin(season*.98+soil.x*3.);
  #if REGION == 2
    // Wind-packed snow over blue ice and pressure cracks.
    float drift=sin(p.x*2.12+p.y*4.41+soil.y*6.+soil.w*2.);
    float snow=smoothstep(.34,.61,mask+.043*drift+.19*(sand.g-.28));
    float slip=smoothstep(.16,.53,heightMix+.19*(plate.g-.5));
    float split=1.-smoothstep(.006,.076,plate.r);
    vec3 ice=mix(vec3(.014,.086,.157),vec3(.097,.295,.42),slip);
    ice+=vec3(.021,.035,.039)*tile.b+vec3(.05,.13,.14)*smoothstep(.38,.88,plate.g);
    ice+=vec3(.25,.36,.38)*(1.-smoothstep(.012,.048,tile.r))*.53;
    ice+=vec3(.1,.29,.37)*line(plate.r-.095,.034,.034);
    ice*=1.-.82*split;
    under=mix(ice,vec3(.414,.53,.611)*(.94+.048*drift),snow)*(.51+.58*value);
    under=mix(under,vec3(.047,.099,.135)*value,smoothstep(.82,1.03,mask));
    deck*=1.-.88*smoothstep(.45,.79,mask+.17*edge-.35*tracks-.14);
    base=mix(vec3(.039,.074,.115),vec3(.196,.259,.31),oil)*alloy;
    base+=vec3(.79,.225,.041)*line(edge-wide+.27,.096,aa)*line(hazard,.112,aa);
    lamps=vec3(.1,.82,1.43);
    grit=.32+.57*snow; softness=.81; strength=.21+.14*snow;
    relief+=.011*drift*soil.x-.028*split;
  #elif REGION == 3
    // Dry ochre riverbeds with rings of white evaporite in the troughs.
    float fold=mask+.09*sin(12.*soil.x+1.4*soil.w);
    float salt=1.-smoothstep(.275,.38,fold);
    float terrace=sin(heightMix*59.+3.2*vein.g+.37*soil.w);
    float ripple=sin(15.*p.y+6.*soil.x+1.61*p.x+8.*soil.w);
    vec3 rust=mix(vec3(.367,.143,.048),vec3(.174,.045,.021),smoothstep(.43,.76,mask));
    rust+=vec3(.09,.059,.033)*terrace*smoothstep(.73,.98,mask);
    rust+=vec3(.015,.007,.003)*ripple;
    vec3 clay=vec3(.487,.365,.251)*(.88+.19*tile.g);
    clay*=.7+.3*smoothstep(.0,.096,tile.r);
    under=mix(rust,clay,salt)*(.21+.93*value)*(.67+.34*plate.g+.24*tile.g);
    under+=vec3(.145,.102,.077)*line(fold-.355,.012,.017);
    float trail=1.-smoothstep(wide*.56,wide+.46,edge+.66*(value-.82));
    base=mix(vec3(.32,.162,.068),vec3(.218,.089,.027),tracks)*value;
    base*=1.-.19*tracks*line(distTo(s+edge*.41,.184),.03,aa);
    base+=vec3(.049,.041,.029)*line(edge-wide+.17,.055,aa);
    deck=trail; lamp=0.; rail=0.; drain=0.; joint=0.; laneMark=0.; side=0.;
    relief+=.006*terrace+.004*ripple-.017*tracks;
    softness=.69; strength=.46;
  #elif REGION == 4
    // Rain catches the embankments and the pools between the pylons.
    float water=1.-smoothstep(.401,.48,mask+.25*(soil.w-.47));
    float ripple=.51+.41*sin(19.*tile.z-season*3.9+plate.g*3.)*smoothstep(.31,.67,tile.g);
    float gleam=smoothstep(.37,.81,soil.z+.31*(plate.g-.5)+.14*tile.r);
    vec3 wet=mix(vec3(.012,.029,.069),vec3(.136,.088,.216),gleam);
    wet+=vec3(.026,.049,.082)*ripple*soil.w;
    under=mix(vec3(.053,.04,.084)*value,wet,water);
    under+=vec3(.115,.083,.146)*line(mask-.445,.023,.026);
    base=mix(vec3(.048,.045,.094),vec3(.089,.094,.143),soil.y)*alloy;
    base+=vec3(.078,.137,.22)*line(edge-.66,.035,aa);
    lamps=vec3(.18,.73,1.72);
    lamp+=.32*channel+.53*side*line(distTo(s,2.74),.53,aa);
    glow+=vec3(.035,.13,.28)*exp(-3.*abs(edge-wide))*(.29+dash);
    relief+=.003*water*ripple;
    grit=.62-.34*water; strength=.41-.32*water;
  #elif REGION == 5
    float fissure=min(plate.r,tile.r*.67+.107);
    float burn=1.-smoothstep(.127,.283,fissure+heightMix*.37+.31*(soil.w-.5)+.17*(value-.75));
    float heat=smoothstep(.28,.69,soil.y+.36*(plate.g-.5));
    float scatter=1.-smoothstep(.043,.074,plate.r);
    vec3 basalt=mix(vec3(.019,.021,.032),vec3(.087,.063,.061),smoothstep(.21,.74,mask));
    under=basalt*value*(.52+.67*plate.g+.27*tile.b);
    under+=vec3(.119,.029,.012)*(1.-smoothstep(.0,.24,plate.r))*heat;
    under*=1.-.48*(1.-smoothstep(.013,.128,tile.r));
    glow+=vec3(1.21,.094,.005)*burn*(.52+heat+sparkle*.52);
    glow+=vec3(1.12,.287,.031)*scatter*burn;
    glow+=vec3(.097,.012,.003)*burn*tile.b;
    base=vec3(.064,.052,.059)*alloy*value;
    base+=vec3(.191,.064,.021)*channel;
    base*=.45+.55*smoothstep(.013,.135,plate.r);
    lamp*=.5; laneMark=0.; side=0.;
    relief-=.034*scatter+.016*(1.-smoothstep(.013,.09,tile.r));
    softness=.071; strength=.73;
  #elif REGION==6
    // Long metal launch beds, square pressure plates and glassy turf.
    float quilt=max(distTo(p.x,2.72),distTo(p.y,2.72));
    float seam=line(quilt-1.36,.019,aa);
    float plaza=(1.-smoothstep(.31,.54,mask+.22*(soil.y-.5)))*(1.-smoothstep(.47,1.31,bed.y));
    vec3 grass=mix(vec3(.058,.079,.038),vec3(.202,.146,.042),soil.w)*value;
    vec3 ceramic=vec3(.244,.219,.166)*alloy*(1.-.81*seam);
    under=mix(grass,ceramic,plaza);
    base=mix(vec3(.093,.098,.103),vec3(.171,.148,.113),channel)*alloy;
    base+=vec3(.34,.249,.137)*line(edge-1.21,.035,aa);
    base+=vec3(.25,.153,.047)*line(edge-1.52,.111,aa)*line(hazard,.09,aa);
    lamps=vec3(1.36,.64,.12);
    lamp+=.24*channel+.94*line(edge-.52,.05,aa)*line(distTo(s,3.28),.34,aa);
    grit=.69-.28*plaza; strength=.39; relief-=.013*seam*plaza;
  #else
    { ${shoreMaterial} }
  #endif
  // Expose bedrock where the horizon rises above the graded field.
  float upland=smoothstep(.8,3.,bed.y);
  vec3 cliff=texture2D(stone,uv*.69+vec2(.07,.23)*bed.y).rgb;
  #if REGION == 2
    vec3 escarpment=vec3(.051,.167,.226)+vec3(.54,.72,.89)*cliff.r;
  #elif REGION == 3
    vec3 escarpment=vec3(.112,.021,.011)+vec3(.62,.32,.144)*cliff.r;
  #else
    vec3 escarpment=vec3(.031,.027,.046)+vec3(.25,.23,.34)*cliff.g;
  #endif
  under=mix(under,escarpment*(.34+.87*value),upland);
  glow*=1.-upland*.85;
  float gap=clamp(.39*rail+.32*drain*hi+.53*joint*hi+.072*tracks,0.,.78);
  base*=1.-gap;
  base+=paint*(.64*laneMark+.35*side)*oil*wash;
  #if WAKE_COUNT > 0
    // Old paint survives in islands. Exposed cement between them keeps
    // the long approach legible even where a whole stripe has worn off.
    float enamel=smoothstep(.37,.60,.46*scar.a+.38*etched.a+.16*etched.b
                            -.17*bedload.b-.13*tracks);
    base=mix(.78*causeway*alloy*(1.-gap),base,.24+.76*enamel);
    lamp*=.08+.65*smoothstep(.17,.96,enamel);
  #endif
  vec3 paved=mix(under,base,deck);
  glow=mix(glow,lamps*lamp*.51,deck);
  strength=mix(strength,.09,deck);
  grit=mix(grit,REGION==4?.26:.64,deck);
  relief=mix(relief,.005*metal.g-.014*gap,deck);
  // Recessed landing circles. Slugs of light are separated by service joints.
  vec2 pad=vec2(1.e4,1.), radial=vec2(0.);
  vec3 curve=vec3(0.);
  for(int i=0;i<PADS;i++) {
    vec2 d=p-disks[i].xy;
    float r=length(d);
    if(r-pad.x<disks[i].z-pad.y) {
      pad=vec2(r,disks[i].z);
      radial=d;
      curve=vec3(d-turns[i].xy,turns[i].z);
    }
  }
  float r=pad.x,R=pad.y,angle=atan(radial.y,radial.x+.00001);
  #if REGION>=7
    // Different dock plans keep the circular mission HUD legible. The
    // play radius stays exact along the main axes of the paving pattern.
    #if REGION==8 || REGION==10 || REGION==12 || REGION==20 || REGION==21 || REGION==23
      r*=.981+.019*cos(angle*8.);
    #elif REGION==13 || REGION==14 || REGION==15 || REGION==17
      r*=cos(distTo(angle,.785398));
    #endif
  #endif
  float inside=line(r,R,aa);
  // Leave filtered reads outside the varying branch so their mip gradients
  // stay valid at the lip. Only pad fragments evaluate the panel hardware.
  vec4 debris=texture2D(wear,p*.123);
  float grain=.64*metal.a+.36*etched.b;
  float bare=grain+.36*(etched.a-.5);
  float chipped=.9*debris.a+.48*debris.r;
  float drainBed=gap*deck, shelter=.4+.57*channel-.31*tracks;
  float exposedMetal=.29*deck*rail;
  #if WAKE_COUNT > 0
    bedload.b*=1.-inside*.71;
    vec2 axle=vec2(s,road.z-sign(road.z)*wide*.54);
    float swept=deck;
  #endif
  if(inside>0.) {
    float spoke=distTo(angle*R,6.2831853*R/28.);
    float band=line(r-R+.24,.084,aa);
    float rim=line(r-R+.61,.031,aa)+line(r-R*.52,.016,aa);
    float groove=.73*band+.28*line(r-R*.695,.032,aa)+.27*line(spoke,.009,aa)*smoothstep(.51,.69,r/R);
    float stripe=line(r-R+.82,.115,aa)*line(spoke,.138,aa);
    vec3 landing=vec3(.102,.113,.128)*alloy*(1.-.68*groove)*(.71+.38*value);
    #if REGION>=7
      landing=mix(causeway,deep,.48)*alloy*(1.-.62*groove)*(.66+.44*value);
      #if WAKE_COUNT > 0
        landing=mix(landing,vec3(.079,.084,.085),.36);
        stripe*=enamel;
        rim*=enamel;
      #endif
      #if REGION==7 || REGION==9 || REGION==10 || REGION==19 || REGION==22
        landing=mix(causeway,highland,.17)*value*(1.-.47*groove);
        landing*=1.-.28*line(distTo(p.x-.21*p.y,.37),.019,aa)*hi;
        stripe*=.58;
      #elif REGION==13 || REGION==15 || REGION==18
        landing+=.091*beacon*line(r-R*.42,.069,aa);
        stripe*=.53;
      #endif
    #endif
    // Interlocking deck sections around the arrival beacons. Each panel
    // has a recessed edge, paired fasteners, tire wear and a drainage lip.
    vec2 spin=mat2(.8,.6,-.6,.8)*p;
    vec2 local=abs(fract(spin/vec2(1.28,2.56)+.5)-.5)*vec2(1.28,2.56);
    vec2 margin=vec2(.64,1.28)-local;
    float bevel=min(min(margin.x,margin.y),.707*(margin.x+margin.y-.11));
    float jointLine=line(bevel,.012,aa);
    float cover=line(bevel-.031,.012,aa);
    float fixing=line(length(margin-vec2(.104)),.024,aa);
    vec2 panelID=floor(spin/vec2(1.28,2.56)+.5);
    float access=line(margin.x-.13,.09,aa)*line(margin.y-.5,.21,aa)
                *step(.5,fract(dot(panelID,vec2(.391,.79))))*step(.0,fract(spin.x/1.28)-.5);
    float vent=access*line(distTo(margin.y,.066),.017,aa);
    float shoulder=line(r-R+.51,.12,aa);
    float grate=shoulder*(.14+.41*line(distTo(angle*R,.126),.026,aa));
    float fastener=clamp(.34*jointLine+.56*fixing+.51*vent+grate,0.,.77);
    float traffic=line(r-R+1.01,.068,.047+aa)+line(r-R+1.31,.065,.059+aa);
    float rimDirt=exp(-abs(r-R+.25)*3.1);
    float batch=fract(sin(dot(panelID,vec2(7.71,47.43)))*179.35);
    float plateShade=.36*(batch-.5);
    // Isolated access hatches, lifting rings and patches of chipped primer
    // share the panel grid. Keep the stripes away from the objective rim.
    vec2 hinge=abs(spin-panelID*vec2(1.28,2.56)-vec2(.31,sign(batch-.75)*.68));
    float latchR=length(hinge);
    float lid=max(hinge.x,hinge.y-.069);
    float hatch=step(.52,batch)*hi*(1.-smoothstep(.63,.79,r/R));
    float inset=hatch*line(lid,.144,aa);
    float lock=hatch*line(latchR-.068,.021,aa);
    float tab=hatch*line(lid-.158,.013,aa);
    float caution=hatch*line(lid-.224,.034,aa)*line(distTo(spin.y+.4*spin.x,.13),.031,aa);
    // Twin wheel paths cut across the apron, leaving dark rubber and
    // polished streaks interrupted by old repair plates and grit.
    float turn=length(curve.xy)-curve.z+.021*(etched.a-.5);
    float rub=line(abs(turn)-.224,.083,aa+.019)*smoothstep(.67,1.2,curve.z);
    rub*=1.-smoothstep(.68,.96,r/R);
    #if WAKE_COUNT > 0
      // A convoy cuts through the dirt at the two surveyed mouths, then
      // turns across the pad. Break the prints at the recessed rim.
      axle=mix(axle,vec2(dot(p,vec2(.77,.84)),turn),smoothstep(.67,1.2,curve.z));
      float press=smoothstep(.67,1.2,curve.z)*(1.-smoothstep(.73,.91,r/R));
      swept=mix(swept,press*(.22+.69*smoothstep(.31,.71,bedload.r)),inside);
    #endif
    float score=line(distTo(turn,.039),.009,aa);
    float rubber=hi*rub*smoothstep(.21,.59,scar.a+.52*(gritMap.a-.5))*(.56+.44*score);
    // Bare patches spread along wheel paths. Loose chips and gouges also
    // break the paint where they alter the normal and roughness below.
    float flake=hi*min(1.,smoothstep(.53,.69,bare+.22*rubber)+chipped);
    float stain=smoothstep(.2,.68,scar.a+.41*(etched.b-.49));
    float crevice=exp(-abs(bevel)*5.6);
    float corrosion=hi*stain*stain*crevice*smoothstep(.32,.58,tile.g);
    #if WAKE_COUNT > 0
      // The pale binder survives in the field of a plate. Its perimeter
      // exposes darker steel where the edges hammer against one another.
      landing+=vec3(.038,.041,.043)*(1.-.72*groove);
    #else
      landing+=vec3(.062,.068,.069)*(1.-.68*groove);
    #endif
    // Rust bleeds from the sheltered side of each joint. Oxidation
    // follows the actual plate boundaries, never the camera or sun.
    float bleed=hi*exp(-9.*max(0.,bevel)) * smoothstep(.39,.65,
      .48*stain+.33*gritMap.a+.19*grain+.09*fixing+.14*vent);
    float scale=max(corrosion,bleed);
    float oxide=smoothstep(.21,.76,scale+.43*(grain-.5));
    vec3 patina=mix(vec3(.222,.095,.029),vec3(.074,.028,.016),oxide);
    landing=mix(landing,patina*(.48+grain),.88*scale);
    landing*=1.-.42*inset-.41*tab-.47*rubber;
    landing*=1.-hi*(.21*rimDirt+.12*scale);
    landing+=vec3(.078,.087,.096)*lock+paint*caution*stain*.31;
    float saltCrust=smoothstep(.53,.74,scar.a+.21*(etched.a-.5)+.16*(etched.b-.5));
    float wearEdge=(1.-smoothstep(.006,.082,abs(bevel)))*smoothstep(.32,.59,etched.a);
    float spill=smoothstep(.60,.76,scar.a+.17*(gritMap.a-.5)+.19*(etched.a-.5)+.17*rimDirt);
    landing=mix(landing,vec3(.041,.032,.027),.49*spill+.29*wearEdge);
    landing*=clamp(.98+plateShade+abrasion*.41+.06*cover*hi-.093*rimDirt
                   -.089*traffic*smoothstep(.13,.67,plate.a)-fastener*hi,.24,1.22);
    landing+=paint*(rim+stripe)*oil*wash*(1.-hi*fastener)*(.64-.42*saltCrust)*(1.-.83*flake);
    landing+=vec3(.051,.058,.065)*cover*hi*wash*(1.-oxide);
    // The steel retaining lip and its narrow shadow sit above the approach.
    float seat=line(r-R+.035,.025,aa)*hi;
    landing*=1.-.36*seat;
    // Sunken gutter around the pad. A lower band moves with the eye
    // beneath the immobile cover slats. Openings expose the copper return
    // and a narrow shadow along the retaining wall.
    vec2 viewSlope=(cameraPosition.xz-p)/max(.72,abs(cameraPosition.y-bed.y));
    float spacing=6.2831853*R/(28.*max(1.,floor(.2244*R/.118+.5)));
    vec2 radialDir=radial/max(.0001,length(radial));
    float floorR=r-R+.249-.077*dot(viewSlope,radialDir);
    float channelWidth=line(r-R+.249,.154,aa)*hi;
    float pipe=line(floorR,.039,aa);
    float lands=line(spoke,.092,aa);
    float fin=1.-smoothstep(.012,.027+aa,distTo(spoke,spacing));
    float railFace=line(abs(r-R+.249)-.146,.027,aa)*hi;
    float grille=max(fin,lands);
    vec3 under=mix(vec3(.011,.015,.019),vec3(.217,.074,.027),pipe);
    vec3 surface=mix(vec3(.089,.103,.115),vec3(.176,.167,.131),lands);
    float grime=smoothstep(.23,.71,.8*etched.a+.5*scar.a+.26*grain-.21);
    landing=mix(landing,mix(under,surface,grille)*(.42+.77*grime),channelWidth);
    landing=mix(landing,vec3(.251,.23,.183)*(.48+.67*grime),railFace);
    float wornSteel=clamp(railFace+.82*channelWidth*grille+.54*lock+.72*wearEdge,0.,1.)*(1.-oxide);
    exposedMetal=mix(exposedMetal,wornSteel*.73,inside);
    #if WAKE_COUNT > 0
      landing*=1.-.22*crevice-.13*rimDirt;
      landing*=1.-hi*(.23*channelWidth+.36*vent);
    #endif
    paved=mix(paved,landing,inside);
    glow=mix(glow,.48*lamps*line(r-R+.24,.028,aa)*line(spoke,.102,aa),inside);
    relief=mix(relief,.006*metal.g-.007*groove+.0015*abrasion
                      +hi*(.002*cover-.010*fastener),inside);
    relief+=inside*(.003*lock-.006*inset-.004*tab+.0045*scale*(.63+grain)-.0035*seat
       +.009*railFace-.013*channelWidth*(1.-.91*grille));
    strength=mix(strength,.075,inside);
    grit=mix(grit,clamp(.54+.37*abrasion-.16*traffic-.17*groundRain
                  -.15*rubber+.27*scale+.39*(batch-.5)-.18*wornSteel,.23,.85),inside);
    drainBed=mix(drainBed,fastener+.34*groove,inside);
    shelter=mix(shelter,.42+.44*rimDirt+.61*crevice-.36*rubber,inside);
  }
  // Pools follow the cast depressions and drainage slots. Keep the boundary
  // fixed on the slab as silhouettes pass through the reflection.
  float hard=max(deck,inside);
  float strandWet=poolGloss*(1.-hard);
  #if WAKE_COUNT > 0
    // Water gathers in broad connected hollows, clear of loose gravel.
    float rainCell=.47*scar.a+.29*plate.a+.14*etched.a+.10*(1.-bedload.r)+.13*drainBed;
  #else
    float rainCell=.46*scar.a+.31*etched.a+.23*tile.b+.29*drainBed-.082*aggregate;
  #endif
  float wetDeck=groundRain*hard;
  float puddle=groundRain*smoothstep(.482,.54,rainCell)*(1.-upland);
  poolGloss=max(strandWet,puddle);
  grit=mix(grit,.26,.12*groundRain+.76*puddle);
  float scuff=.45*(etched.b-.5)+.17*(etched.a-.5)+.15*(scar.a-.5);
  paved*=1.+(.32*abrasion*(1.-inside)+scuff)*(1.-.8*poolGloss);
  // Water fills fine pores across the binder before it pools. That
  // continuous damp band darkens the stone between separate reflections.
  float wick=wetDeck*(.31+.69*smoothstep(.376,.521,rainCell));
  paved*=1.-.39*wick-.24*puddle;
  grit+=.135*(1.-wick)*wetDeck;
  #if WAKE_COUNT > 0
    paved*=1.-.09*deck*(1.-inside)-.08*wick;
  #else
    paved+=vec3(.032,.036,.037)*deck*(1.-inside)*(1.-gap);
  #endif
  paved+=vec3(.005,.011,.014)*wetDeck*(1.-.62*drainBed);
  // Slow rings and their capillary wake cross the specular lobe only
  // where water collects. Anchor births to the deck, independent of the
  // camera and the simulation rate, and filter them out at command range.
  #if REGION==4 || REGION==8 || REGION==11 || REGION==21
    if(puddle>.01 && hi>.0){
      vec2 drop=p*3.15;
      vec2 id=floor(drop);
      float seed=fract(52.982*fract(dot(id,vec2(.06711056,.00583715))));
      float age=fract(season*1.67+seed);
      vec2 offset=.28+.44*fract(seed*vec2(13.78,61.04));
      float dist=length(fract(drop)-offset);
      float ring=dist-.275*age;
      float envelope=puddle*hi*(1.-age)*smoothstep(.0,.09,age);
      float ripple=envelope*line(ring,.031,aa*3.15)*smoothstep(.24,.82,seed);
      relief+=.0028*ripple;
      glow+=ripple*vec3(.015,.028,.036);
    }
  #endif
  // Pooled water obscures the grain and reflects a strip of cool sky.
  glow+=vec3(.007,.021,.026)*puddle;
  strength*=1.-.77*puddle;
  relief+=hi*.0022*scuff*(1.-poolGloss);
  // The grooves trap loose material. Keep wheel paths swept and let
  // surface markings show through the fine grit on the approach roads.
  float hardDetail=hi*hard;
  float spalls=hardDetail*clamp(shelter+.6*(etched.a-.5),0.,1.);
  // Traction strips the paint on the approach. Wider transverse
  // lugs leave brief impressions only where the lane is already dirty.
  float flake=min(1.,smoothstep(.53,.69,bare)+chipped);
  float roadWear=deck*(1.-inside)*hi;
  float tread=line(distTo(s+edge*.49,.119),.036,aa);
  float skid=roadWear*tracks*smoothstep(.34,.66,scar.a+.33*(etched.a-.5));
  paved*=1.-skid*(.09+.14*tread)-.12*roadWear*flake;
  glow*=1.-.28*roadWear*flake;
  grit-=.095*skid;
  float scrape=debris.a*hardDetail;
  paved*=1.-.77*spalls*debris.r+.22*hardDetail*(grain-.5);
  paved+=spalls*debris.b*vec3(.32,.273,.204)+scrape*vec3(.084,.092,.096);
  grit+=.24*debris.r*spalls-.23*scrape;
  relief+=.016*spalls*debris.g-.003*scrape;
  // Water floods the open pores first. Elsewhere the rough aggregate and
  // scattered flakes catch the raking light along the pavement shoulders.
  float casting=aggregate*hard*(1.-.86*poolGloss);
  float gravel=shale*(1.-.93*poolGloss)*(1.-hard+.47*hard*drainBed);
  #if WAKE_COUNT > 0
    // Retreating water exposes the same gravel bed across the boundary
    // of the quay. Preserve unbroken blue water beyond the wet sand.
    float bankDistance=min(abs(r-R),abs(edge-wide)+inside*2.);
    float humidity=max(groundRain,strandWet);
    float dry=1.-smoothstep(.53,.99,strandWet);
    float trapped=clamp(.76*drainBed+.54*(1.-ao)+.31*channel*deck*(1.-inside),0.,1.);
    float front=bankDistance+.26*inside+.14*aggregate;
    vec3 sunDir=directionalLights[0].direction*mat3(viewMatrix);
    vec3 wearMask=scour(paved,relief,bedload,axle,p,normalize(vViewPosition)*mat3(viewMatrix),sunDir,swept,front,trapped,hard,dry,humidity,
                        .31*aggregate+.32*(etched.b-.5),scar.a,aa);
    // A narrow water film lies below the raised grit in the wheel cuts.
    // Smooth the normals in that film so light reads as a long reflection.
    float trough=wearMask.g*smoothstep(.37,.73,wearMask.b+.24*humidity);
    float film=max(max(puddle,.64*wick)*(1.-.83*wearMask.r)*dry,trough*(.48+.52*humidity));
    poolGloss=max(strandWet,film);
    // Exposed steel takes a polish in broad, contiguous patches. Oxide
    // and sand interrupt the highlight at the same crevices that trap grit.
    float buff=smoothstep(.41,.68,.48*scar.a+.31*plate.a+.21*etched.a
                          +.26*wearMask.g-.42*wearMask.r-.29*drainBed);
    grit=mix(grit,mix(.76,.315,buff),hard*(1.-film)*.76);
    grit=mix(grit,.26-.043*wetDeck,film);
    gravel*=dry*(.33+.67*wearMask.b);
    grit+=(.13*wearMask.r-.18*wearMask.g-.11*humidity*wearMask.b)*(1.-film);
    // The wet flanks are churned mud. Only the very bottom goes smooth.
    grit=max(grit,.33+.29*drainBed-(.058+.054*wetDeck)*film+.16*wearMask.g*(1.-film));
    // The center of a swept plate reflects pale sky. Keep the shoulders
    // dark with trapped earth, especially alongside the submerged apron.
    float exposed=hard*dry*(1.-.74*trapped)*(1.-.82*wearMask.r);
    casting*=.83*(1.-wearMask.r);
    paved*=1.-.09*dry*wearMask.b-.08*trough;
    paved+=vec3(.023,.025,.026)*exposed*(1.-.66*humidity)*(.76+.46*buff);
    grit+=.087*exposed*(1.-film)*(1.-buff);
    glow*=1.-.64*wearMask.r;
    exposedMetal*=1.-wearMask.r;
  #endif
  paved*=1.+.36*casting+.91*gravel;
  relief+=.00165*casting+.019*gravel;
  grit+=.12*gravel-.16*casting;
  glow*=1.+.58*abrasion;
  layApron(p,hard,grain,aa,paved,glow,relief,exposedMetal);
  #ifdef HAS_DOMAIN
    settlement(p,domain,grain,aa,poolGloss,hard,paved,glow,relief,exposedMetal);
    poolGloss*=1.-domainSeal;
    grit=mix(grit,alloyRoughness,domainSeal);
  #endif
  diffuseColor.rgb*=paved*mix(vec3(.018,.038,.064),vec3(1.),ao);
  totalEmissiveRadiance+=glow*ao;
`;
