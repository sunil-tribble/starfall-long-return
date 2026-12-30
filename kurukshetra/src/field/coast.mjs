import { airborne } from '../armada/catalog.mjs';
import { surf } from './coast-surf.mjs';
import { curve } from './terrain-road.mjs';
import { onQuay } from './verdant/quay.mjs';
// A tidal flat is still a drivable surface. The film of water and the
// limestone share the actual ground mesh, including its contacts and shadows.
const blend = (x) => {
  const u = Math.min(1, Math.max(0, x));
  return u * u * (3 - 2 * u);
};
// Blend the road offset out at either pad. The far end of a short or
// rotated map can otherwise miss the apron by almost its entire width.
export function apronEdge(s, t, gap) {
  return Math.abs(t + (gap - t) * blend((s - 1.25) / 6));
}

// Replay paths include tile centers. Ease the reef down across the tread
// footprint of those tiles, preserving the tide line and wild shelves.
export function reefTraffic(size, used) {
  return (x, z) => {
    let near = 1;
    for (let i = Math.max(0, Math.floor(x)); i <= Math.min(size - 1, x + 1); i++)
      for (let j = Math.max(0, Math.floor(z)); j <= Math.min(size - 1, z + 1); j++)
        if (used.has(i + size * j)) near = Math.min(near, (x - i) ** 2 + (z - j) ** 2);
    return blend((1 - near) * 2);
  };
}

export function tide(s, t, gap, noise, traffic = 0) {
  const r = Math.hypot(s, t);
  if (r < 1.55) return 0.196;
  const grain = noise(s * 2.3 + 6, t * 2.9 - 8) - 0.5;
  const fold = noise(s * 0.87 + 3, t * 1.18) - 0.5;
  const edge = fold * 0.81 + grain * 0.39 + (noise(s * 6, t * 5) - 0.5) * 0.15;
  const pad = 2.14 + edge - r;
  // Subparallel reefs break through the shallows. The tallest lips on
  // traveled ground are broad enough for the suspension to ride over.
  const strata = Math.sin(t * 2.81 + 0.72 * s + 1.76 * fold);
  const reef = noise(0.52 * s, 0.76 * t + 4) + 0.54 * edge + 0.145 * strata;
  const island = blend((reef - 0.55) * 3.6) * blend((r - 2.52) * 1.44);
  const stack = blend((r - 3.1) / 3.6) * blend((reef - 0.66) * 3.1);
  const flat = 0.016 + (0.213 + 0.23 * stack + 0.056 * grain) * island;
  const apron = Math.max(blend(pad * 1.87 + 0.47), 1 - blend((r - 1.55) * 2));
  if (s <= 0) return worn(flat + (0.196 - flat) * apron, traffic * (1 - apron));

  // Both approaches have a submerged runout, flaring into the inland plain.
  // Clear the reef beneath the whole crossing, including the outer track.
  const shoulder = apronEdge(s, t, gap) - 0.64 - 1.96 * blend((s - 3) / 8);
  const flare = blend((s - 9.05) / 3.67);
  const offset = shoulder - 1.17 * flare;
  const cut = (1 - blend((offset - 1.2) / 0.91)) * blend(s / 2.2);
  const bed = flat + (0.016 - flat) * cut;
  const rise = 1 - blend((offset + 0.084 + 0.094 * fold) / 1.18);
  // Soften the submerged toe. Track supports sit lower than the water
  // surface and regain that depth as they climb through the shallows.
  const lane = rise * rise * (2 - rise);
  const drain = Math.max(0, Math.cos(s * 4 * Math.PI));
  const blocks = blend((s - 2.1) / 2.2) * blend(shoulder / 0.22) * blend((1.7 - shoulder) / 0.47);
  const ramp = 0.196 - 0.006 * blocks * drain * drain;
  const paving = Math.max(apron, lane);
  return worn(bed + (ramp - bed) * paving, traffic * (1 - paving));
}

// Apply after mixing the submerged toe, or a dry shoulder can cross the
// tide line. At the shore the function has unit slope from both sides.
function worn(h, weight) {
  const high = Math.max(0, h - fordLevel);
  return h - weight * high * high / (high + 0.19);
}

export const fordLevel = 0.057;

// The rendered lagoon is level. Survey the surrounding dry contours once
// to recover a submerged shelf without moving the mesh or the ford supports.
// Pad each survey by its reach so an outlying reef can shade the boundary.
export function shoalChart(ends, height, { pitch = 4, reach = 2, extent = 15, level = fordLevel } = {}) {
  const radius = reach * pitch, half = extent + reach;
  const span = 2 * half * pitch + 1;
  const cells = span * span;
  const kernel = [];
  for (let j = -radius; j <= radius; j++)
    for (let i = -radius; i <= radius; i++) {
      const weight = 1 - Math.hypot(i, j) / radius;
      if (weight > 0) kernel.push([i, j * span + i, weight]);
    }
  const charts = ends.map(([x, z]) => {
    const land = new Uint8Array(cells);
    const shelf = new Float32Array(cells);
    for (let j = 0; j < span; j++)
      for (let i = 0; i < span; i++) {
        const k = j * span + i;
        if (height(x - half + i / pitch, z - half + j / pitch) >= level) land[k] = shelf[k] = 1;
      }
    // Only the exposed edges can be the closest dry point to a wet sample.
    for (let j = 1; j < span - 1; j++)
      for (let i = 1; i < span - 1; i++) {
        const k = j * span + i;
        if (!land[k] || (land[k - 1] && land[k + 1] && land[k - span] && land[k + span])) continue;
        for (const [dx, offset, weight] of kernel) {
          const t = k + offset;
          if (i + dx >= 0 && i + dx < span && t >= 0 && t < cells && weight > shelf[t]) shelf[t] = weight;
        }
      }
    return { x, z, shelf };
  });
  return (x, z) => {
    for (const chart of charts) {
      const u = (x - chart.x + half) * pitch, v = (z - chart.z + half) * pitch;
      if (u < 0 || v < 0 || u >= span - 1 || v >= span - 1) continue;
      const i = Math.floor(u), j = Math.floor(v), k = j * span + i;
      const a = u - i, b = v - j, map = chart.shelf;
      return (1 - b) * ((1 - a) * map[k] + a * map[k + 1])
        + b * ((1 - a) * map[k + span] + a * map[k + span + 1]);
    }
    return 0;
  };
}

const wakes = 12;
export function tideMotion(route, ticksPerSecond = 20) {
  const clock = { value: 0 },
    count = { value: 0 };
  const tracks = { value: Array.from({ length: wakes }, () => new globalThis.THREE.Vector3()) };
  return {
    uniforms: { waveTime: clock, trackCount: count, tracks },
    // Recompute per camera, including split-screen. Pauses and seeks stay
    // deterministic, with no previous frame positions or wall-clock inputs.
    update(screen, tick) {
      clock.value = tick / ticksPerSecond;
      count.value = 0;
      for (const { x, z, span, u } of screen.values()) {
        if (u[1] === 6 || airborne(u[1]) || u[1] === 10) continue;
        const s = route.along(x, z),
          t = route.across(x, z);
        if (Math.min(s, route.length - s) ** 2 + t * t > 225) continue;
        tracks.value[count.value++].set(s, t, span);
        if (count.value === wakes) break;
      }
    },
  };
}

export const littoral = surf + `
  uniform float waveTime;
  uniform int trackCount;
  uniform vec3 tracks[${wakes}];
  uniform sampler2D shoreMap;
  float shoreline(inout vec3 ground, inout vec3 glow, float cracks, float ao,
                  vec3 eye, vec2 grit, vec4 bedload, out vec2 slope, inout float relief, inout float hard){
    slope=vec2(0.);
    relief*=.009;
    float s=min(road.x,distanceToBase-road.x);
    vec2 p=vec2(s,road.y);
    vec2 dpdx=dFdx(p), dpdy=dFdy(p);
    float r=length(p);
    if(r>15.) return 0.;
    float coast=1.-smoothstep(10.,15.,r);
    float h=escarpment.x;
    float grade=escarpment.y;
    float edge=abs(road.y-(1.82*sin(road.x*.067)-.74*sin(road.x*.018))*smoothstep(1.25,7.25,s));
    float shoulder=edge-.64-1.96*smoothstep(3.,11.,s);
    float roadway=(1.-smoothstep(-.02,.17,shoulder))*smoothstep(1.3,2.2,s);
    float cut=1.-smoothstep(1.27,1.65,r);
    vec2 span=abs(dpdx)+abs(dpdy);
    float aa=max(.002,.61*max(span.x,span.y));
    float through=smoothstep(4.1,5.4,s);
    float grain=grit.x-.5;
    #ifdef texture2DGradEXT
      float drift=texture2DGradEXT(shoreMap,p*.074,dpdx*.074,dpdy*.074).a;
      float low=texture2DGradEXT(shoreMap,p*.021,dpdx*.021,dpdy*.021).a;
    #else
      float drift=texture2D(shoreMap,p*.074).a;
      float low=texture2D(shoreMap,p*.021).a;
    #endif
    float runout=shoulder-1.17*smoothstep(9.05,12.72,s);
    float slip=smoothstep(2.1,4.3,s)*(1.-smoothstep(.65,1.04,runout+.14*grain+.37*(drift-.5)));
    // On the fully paved span the bridge covers every submerged plate.
    if(roadway*coast==1.) slip=0.;
    #ifdef texture2DGradEXT
      vec4 plate=vec4(0.);
      if(slip>0. || (roadway>0. && through<1.))
        plate=texture2DGradEXT(deck,p*.28,dpdx*.28,dpdy*.28);
    #else
      vec4 plate=texture2D(deck,p*.28);
    #endif
    float close=1.-smoothstep(.011,.047,aa);
    float scratch=smoothstep(.28,.68,grit.x+.14*grit.y);
    // Keep texture gradients continuous across the curb. Beyond the end
    // of the bridge, through selects the original ground and relief.
    vec3 bridge=ground;
    float bridgeDepth=relief;
    if(roadway>0. && through<1.){
      vec2 seam=abs(fract(vec2(s*1.6,road.y*2.8))-.5);
      float steel=plate.g;
      bridge=vec3(.111,.155,.173)*(.41+steel*steel*1.96);
      bridge*=1.-.65*smoothstep(.44,.5,max(seam.x,seam.y));
      float rail=edge-.56-1.98*smoothstep(3.,11.,s);
      bridge+=vec3(.43,.36,.19)*strip(rail,.015,aa);
      float channel=strip(rail-.061,.034,aa);
      bridge*=1.-.83*channel;
      bridge+=channel*vec3(.24,.68,.91)*strip(repeatDistance(s,.48),.062,aa);
      bridge+=vec3(.61,.27,.044)*strip(rail+.128,.052,aa)*strip(s-2.82,.44,aa)*strip(repeatDistance(s+.65*edge,.153),.04,aa);
      // Cast curb strips hold drain covers, studs and worn amber paint.
      float joint=repeatDistance(s,.625);
      float socket=strip(rail+.203,.055,aa)*strip(joint-.268,.158,aa);
      float grid=strip(repeatDistance(s,.056),.013,aa)*close;
      float stud=strip(length(vec2(rail+.203,joint-.057)),.016,aa)*close;
      float groove=strip(abs(rail+.203)-.063,.008,aa)*close;
      bridge*=1.-.37*groove-.64*socket*(1.-.59*grid)-.62*stud;
      bridge+=vec3(.29,.205,.10)*strip(rail+.31,.014,aa)*scratch*close;
      float rubber=strip(abs(road.y)-.174,.064,.042+aa);
      bridge*=1.-.19*rubber*(.52+.89*grit.y);
      float flange=strip(joint,.013,aa)*close;
      float stitch=strip(joint-.025,.007,aa)*close;
      bridge+=vec3(.041,.049,.052)*stitch;
      bridge=mix(bridge,ground,through);
      bridgeDepth=.0012*stitch-.0045*flange-.002*channel-.003*socket-.002*groove;
    }
    // The bed stays at .016. Keep the wash inside the intertidal
    // rise so an exposed shelf can never form in the open lagoon.
    float sandbar=.52*bedload.r+.31*drift+.17*low;
    float fringe=h+.012*grain+.014*(drift-.5)+.012*(grit.y-.5);
    // Tide fingers gather in slab joints and recede at different rates
    // along a bank. Limit their reach to the surveyed low-water shelf.
    float intertidal=smoothstep(.018,.043,h)*(1.-smoothstep(.09,.158,h));
    fringe+=intertidal*(.125*(sandbar-.5)+.027*(bedload.a-.44)+.012*(bedload.g-.5)
                          +.011*sin(4.9*s+.93*waveTime+8.*low));
    float wet=1.-smoothstep(.037,.077,fringe);
    float salt=smoothstep(.086,.181,fringe+.04*(grade-.91));
    float lichens=smoothstep(.45,.68,.56*drift+.44*low+.31*grain+.2*(grit.y-.5)+.13*(1.-ao));
    float face=1.-smoothstep(.764,.982,grade);
    float ribs=.5+.5*sin(137.*h+7.*drift+1.3*grain+5.*low);
    float beds=face*(1.-smoothstep(.006,.041,aa));
    float seams=smoothstep(.57,.96,ribs)*beds;
    vec3 shale=mix(vec3(.042,.054,.052),vec3(.184,.146,.098),salt);
    shale=mix(shale,mix(vec3(.017,.045,.023),vec3(.078,.137,.041),grit.y),lichens*salt);
    shale*=.86+.47*grain+.31*(grit.y-.5)+.23*(cracks-.9);
    shale*=1.-.31*seams-.19*face;
    shale+=vec3(.026,.024,.019)*(1.-ribs)*beds;
    float bankDepth=.00061*grain-.0014*seams+.0012*grit.y;
    // Concrete launching slips continue beneath the shallows. Each broad
    // cut sits over the half-tile depression cast into the height field.
    float notch=strip(repeatDistance(s+.27*shoulder,.125),.023,aa)*close;
    float mud=smoothstep(.35,.68,drift+.52*grain+.21*(low-.5)+.19*notch);
    vec3 slabTint=vec3(0.);
    float pile=0.;
    if(slip>0.){
      float jointDist=repeatDistance(s,.5);
      float trough=strip(jointDist,.027,aa);
      float inlay=strip(jointDist-.052,.013,aa);
      float bond=strip(repeatDistance(shoulder+.09,.64),.012,aa);
      slabTint=mix(vec3(.128,.14,.144),vec3(.186,.139,.09),mud);
      slabTint*=.88+.42*grain+.34*(grit.y-.5)+.27*(cracks-.9);
      slabTint*=1.-close*(.48*trough+.31*bond)+.16*inlay*close-.13*notch;
      float deposit=smoothstep(.097,.18,fringe+.053*(low-.5)+.021*grain);
      float wrack=strip(fringe+.031*(low-.5)-.126,.008,.008);
      slabTint*=mix(vec3(.45,.55,.58),vec3(1.),deposit);
      slabTint+=vec3(.068,.062,.046)*wrack*(.42+.91*mud);
      // Tidal gravel catches in the slots. Broad iron cleats anchor every
      // other block, with a brighter rubbed crown and a stained fixing seat.
      pile=smoothstep(.52,.73,drift+.19*grain+.21*(low-.5)+.18*trough+.12*(plate.a-.5));
      float cleat=strip(repeatDistance(s-.137,1.),.067,aa)*strip(shoulder-.26,.124,aa)*close;
      float cap=strip(repeatDistance(s-.135,1.),.038,aa)*strip(shoulder-.26,.091,aa)*close;
      float pebbles=smoothstep(.59,.79,plate.a+.44*grain)*pile*close;
      slabTint*=1.-.61*cleat-.23*pebbles;
      slabTint+=vec3(.096,.068,.035)*cap*(.36+plate.a);
      slabTint=mix(slabTint,shale,pile*.54);
      slabTint+=vec3(.058,.044,.029)*pebbles;
      shale=mix(shale,slabTint,slip);
      float blockDepth=.0017*inlay-.005*trough-.004*bond-.002*notch+.004*pile
                      +.006*pebbles-.005*cleat+.009*cap;
      bankDepth=mix(bankDepth,blockDepth*close+.008*(drift-.5),slip);
    }
    // Replace the relief with the same masks as albedo. The buried pad's
    // panel rings must not protrude through the wet rock close to the base.
    relief=mix(mix(relief,bankDepth,(1.-cut)*coast),mix(bridgeDepth,relief,through),roadway*coast);
    hard=mix(hard,roadway,(1.-cut)*coast);
    hard=max(hard,coast*slip*(.64-.41*pile));

    // The capillary stain reaches above the surf. Coarse sand accumulates
    // in the same pockets above and below the water, away from steep faces.
    float runup=fringe+.105*(sandbar-.5)+.036*(bedload.a-.44);
    float strand=(1.-smoothstep(.107,.204,runup))*(1.-face);
    float sand=strand*smoothstep(.23,.62,sandbar+.15*(bedload.g-.5));
    vec3 gritTint=vec3(.294,.194,.097)*(.76+.52*bedload.a+.52*(bedload.g-.5)+.31*grain);
    shale=mix(shale,gritTint,sand*.87);
    ground=mix(ground,shale,(1.-cut)*coast);
    ground=mix(ground,bridge,roadway*coast);
    float highWater=coast*(1.-smoothstep(.065,.154,runup));
    ground*=1.-highWater*(.19+.21*mud);
    glow*=1.-coast*(1.-cut);
    float shallows=coast*wet;
    #ifdef texture2DGradEXT
      if(shallows==0.) return 0.;
      #define waveAt(q,scale,gx,gy) texture2DGradEXT(shoreMap,q,(gx)*scale,(gy)*scale)
    #else
      #define waveAt(q,scale,gx,gy) texture2D(shoreMap,q)
    #endif
    // Anisotropic wind waves and a shorter cross-swell travel independently.
    // The slope perturbs the light, the sky and the refracted bottom together.
    mat2 rotate=mat2(1.,-.27,.27,1.);
    vec2 wind=rotate*p, dx=rotate*dpdx, dy=rotate*dpdy;
    vec2 a=vec2(.138,.323), b=vec2(.61,.28), c=vec2(.71,1.37);
    vec4 swell=waveAt(wind*a+vec2(.012,-.041)*waveTime,a,dx,dy);
    vec4 chop=waveAt(wind.yx*b+vec2(.052,.019)*waveTime,b,dx.yx,dy.yx);
    vec4 ripple=waveAt(wind*c+vec2(.009,-.067)*waveTime,c,dx,dy);
    vec2 wave=(swell.rg-.5)*vec2(.36,.68)+(chop.gr-.5)*vec2(.28,.38)+(ripple.rg-.5)*.26;
    slope=wave;
    float refracted=waveAt((p+.12*wave)*.42,.42,dpdx,dpdy).a;
    #undef waveAt
    if(shallows==0.) return 0.;
    float waterline=smoothstep(.015,.062,fringe);
    float tint=clamp(.48*low+.52*drift+.29*waterline-.13*(1.-ao),0.,1.);
    vec3 lagoon=mix(vec3(.004,.027,.042),vec3(.023,.093,.091),tint);
    float sun=1.-smoothstep(.013,.065,abs(refracted-.53+.24*wave.x));
    lagoon*=.87+.24*refracted+.17*sun*(1.-smoothstep(.008,.04,aa));
    // Submerged grooves remain visible through the toe of the ramp.
    // Keep the wash and all wakes above that refracted bottom.
    float shelf=smoothstep(.019,.061,h+.014*(sandbar-.5)+.009*wave.x);
    lagoon=mix(lagoon,slabTint*vec3(.51,.88,.84)+vec3(.008,.027,.026),slip*shelf*.66);
    float crest=wave.y+.41*wave.x+.25*(swell.a-.5);
    float grazing=pow(1.-clamp(eye.y+.62*dot(wave,eye.xz),.01,1.),3.);
    float gleam=smoothstep(.04,.48,crest+.32*(low-.48));
    vec3 water=lagoon*(.79+.26*swell.a+.39*crest);
    water+=vec3(.026,.046,.058)*gleam*gleam;
    water+=vec3(.044,.084,.115)*grazing*(.45+.84*gleam);
    float froth=smoothstep(.36,.73,.45*chop.a+.31*ripple.a+.24*grit.y+.21*grain);
    float lip=fringe-.053+.016*wave.y+.019*(chop.a-.5);
    // Bathymetry fades toward open water. Sand tongues and the second
    // line of breaking waves follow that contour even on the level lagoon.
    float bank=weights.w;
    float depth=bank+bank*(.92*(sandbar-.5)+.17*wave.x+.21*(chop.a-.5));
    float shallow=smoothstep(.18,1.06,depth);
    float clear=smoothstep(.59,1.17,depth+.19*(bedload.a-.44));
    vec3 bottom=gritTint*vec3(.52,.74,.68)+vec3(.005,.039,.041);
    water+=vec3(.016,.065,.051)*shallow*(.62+.28*sun);
    water=mix(water,bottom*(.84+.25*sun)+water*.19,.72*clear);
    float surf=1.-smoothstep(.001,.016,abs(lip));
    float swirl=strip(lip+.018,.008,.008)*smoothstep(.48,.65,chop.a+.14*grain+.17*wave.y);
    breakOnShelf(water,p,bank,waveTime,sandbar,swell.a,chop.a,froth,aa);
    water+=vec3(.25,.36,.32)*(1.04*surf*froth+.42*swirl)*(.26+.95*scratch);
    water+=vec3(.024,.046,.038)*waterline*(.64+.36*sun);
    water*=.63+.37*ao;
    if(wet>.001) for(int j=0; j<${wakes}; j++) {
      if(j>=trackCount) break;
      float d=distance(road,tracks[j].xy)/tracks[j].z;
      if(d>.81) continue;
      float ring=sin(d*51.-waveTime*4.+wave.y*4.+chop.a*2.);
      float ride=1.-smoothstep(.26,.79,d);
      water*=1.-.47*ride;
      water+=vec3(.052,.09,.093)*ride*froth*smoothstep(.21,.35,d)*smoothstep(.31,.92,ring);
    }
    ground=mix(ground,water,shallows);
    glow+=water*.086*shallows;
    return shallows;
  }
`;

// The rounded shoulder catches a broad reflection. Stagger the breaks
// across rings so an exposed pebble has no continuous horizontal ledge.
function limestone(noise) {
  const T = globalThis.THREE;
  const pos = [], uv = [], color = [], index = [];
  const rings = [
    [0.97, -1.76, 0.18],
    [1, 0.08, 0.36],
    [0.93, 0.39, 0.61],
    [0.76, 0.66, 0.84],
    [0.5, 0.86, 0.96],
    [0.27, 0.93, 1.02],
  ];
  const count = 13;
  for (const [i, [radius, h, light]] of rings.entries()) {
    for (let j = 0; j < count; j++) {
      const a = (j * Math.PI * 2) / count + 0.11 * Math.sin(i * 1.9 + j);
      const r = radius * (0.79 + 0.28 * noise(j, 9) + 0.12 * noise(j, 16 + i));
      const cut = Math.sin(a * 3.0) * 0.11 + 0.19 * Math.cos(a) + 0.13 * (noise(j, i) - 0.5);
      const y = h + cut * radius;
      const x = r * Math.cos(a) - 0.14 * (1 - radius),
        z = r * Math.sin(a) + 0.12 * (1 - radius);
      const value = light * (0.71 + 0.47 * noise(j, i * 3));
      pos.push(x, y, z);
      uv.push(0.5 + 0.33 * x, 0.5 + 0.33 * z + 0.23 * y);
      color.push(value * 0.94, value, value * 0.98);
      if (!i) continue;
      const u = i * count + j,
        v = i * count + ((j + 1) % count);
      index.push(u - count, u, v, v, v - count, u - count);
    }
  }
  const c = pos.length / 3;
  pos.push(-0.14, 0.998, 0.12);
  uv.push(0.454, 0.769);
  color.push(0.93, 0.95, 0.89);
  for (let j = 0; j < count; j++) index.push(c, c - count + ((j + 1) % count), c - count + j);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function reefs({ scene, patches, route, height, clear, mark, noise, maps, nodes, grass: reeds }) {
  const T = globalThis.THREE;
  const material = new T.MeshStandardMaterial({
    map: maps[6],
    normalMap: maps[7],
    normalScale: new T.Vector2(0.72, 0.72),
    vertexColors: true,
    roughness: 0.83,
  });
  material.onBeforeCompile = (sh) => {
    // Sample the same sediment and mineral masks as the bank at world
    // scale. Each exposed cap wears a different scar and tide stain.
    sh.uniforms.fissure = { value: maps[8] };
    sh.vertexShader = 'varying vec3 cobble;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ncobble=(instanceMatrix*vec4(position,1.)).xyz;',
    );
    sh.fragmentShader = 'varying vec3 cobble; uniform sampler2D fissure;\n' + sh.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
        vec2 grain=cobble.xz+vec2(.63,.87)*cobble.y;
        vec4 seam=texture2D(fissure,grain*1.53);
        vec3 rock=texture2D(map,grain*2.37).rgb;
        float dry=smoothstep(.037,.117,cobble.y+.073*(seam.g-.31)+.11*(rock.g-.06));
        float mottling=clamp(.66+2.9*(rock.g-.06)+1.74*(seam.g-.31)+.46*(seam.a-.5),.19,1.14);
        diffuseColor.rgb*=mix(vec3(.46,.63,.63),vec3(1.,.94,.83),dry)*mottling;
        `,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.43,.83,dry);');
  };
  const rock = patches(scene, limestone(noise), material, 6);
  const open = (x, z, w) =>
    !onQuay(x, z, w + 0.32) && !nodes.some((n) => Math.hypot(n.x - x, n.z - z) < 2 + w);
  function place(x, y, z, w, h, yaw, color) {
    const seed = Math.floor(x * 79 + z * 137);
    const depth = w * (0.39 + 0.56 * noise(seed, 58));
    const buried = 0.23 + 0.36 * noise(seed, 41);
    // Read the grade across the short axis, where the water normally
    // falls away from the shoulder. Bank the chip into the same plane.
    const u = Math.sin(yaw) * depth, v = Math.cos(yaw) * depth;
    const slope = Math.atan2(height(x - u, z - v) - height(x + u, z + v), 2 * depth);
    const tilt = Math.min(0.24, Math.max(-0.24, slope * 0.86));
    rock.add(x, y - buried * h, z, w, h, depth, yaw, tilt, color);
    mark(x, z, w * 0.83 + depth * 0.58 + 0.032, 0.68);
  }
  const bearing = -Math.atan2(route.dz, route.dx);
  for (const end of [0, route.length]) {
    const sign = end === 0 ? 1 : -1;
    // Follow the waterline across the launch slip. The dry apron and
    // the outer runout stay clear. Only low fragments reach the ford.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 17; i++) {
        const pad = 2.28 + 0.63 * i + 0.31 * noise(i, side);
        const seed = noise(i, 31 + side);
        if (seed < 0.35) continue;
        const s = end + sign * pad;
        const middle = curve(s) * blend((pad - 1.25) / 6);
        const edge = 0.64 + 1.96 * blend((pad - 3) / 8) + 1.17 * blend((pad - 9.05) / 3.67);
        const length = 0.23 + 0.44 * noise(i, side * 28);
        const count = 6 + Math.floor(7 * noise(i, side + 42));
        for (let j = 0; j < count; j++) {
          const q = j / count;
          const u = s + q * length * (seed > 0.67 ? 1 : -1) + 0.11 * Math.sin(j * 7.9);
          const t = middle + side * (edge + 0.63 + (0.06 + 0.28 * q) * Math.sin(j * 2.4 + i));
          const x = route.x + route.dx * u + route.dz * t;
          const z = route.z + route.dz * u - route.dx * t;
          const y = height(x, z);
          const w = 0.012 + (0.044 + 0.061 * seed) * (1 - q) ** 2 * (0.57 + 0.59 * noise(j, i));
          if (y < 0.02 || y > 0.15 || !open(x, z, w * 1.3)) continue;
          const tint = [0x858477, 0x90846f, 0x67696a, 0x7a7b75, 0x9a9588][(j + i) % 5];
          const h = Math.min(0.037, w * (0.31 + 0.43 * noise(i + 3, j)));
          place(x, y, z, w, h, bearing + 1.74 * Math.sin(j * 3.7 + pad), tint);
        }
      }
    }
    for (let i = 0; i < 420; i++) {
      const a = i * 2.39996;
      const r = 1.91 + 9.3 * (i / 420) ** 0.84;
      const s = r * Math.cos(a);
      const t = r * Math.sin(a);
      const u = end + sign * s;
      const x = route.x + route.dx * u + route.dz * t;
      const z = route.z + route.dz * u - route.dx * t;
      const y = height(x, z);
      if (y < 0.051 || (y > 0.209 && noise(i, 5) > 0.43)) continue;
      const high = clear(x, z, 1.66);
      const w = high ? 0.36 + 0.35 * noise(8, i) : 0.125 + 0.22 * noise(9, i);
      if (s > 0 && apronEdge(s, t, t - curve(u)) < 1.7 + Math.max(0, s - 2) * 0.3 + w) continue;
      if (!open(x, z, w * 1.3)) continue;
      const h = high ? w * (0.48 + 0.65 * noise(i, 13)) : 0.046 + 0.064 * noise(i, 22);
      const theta = -0.75 + noise(i, 84) * 0.56;
      const tint = noise(8, i) > 0.63 ? 0x7b8b77 : 0xaea99d;
      place(x, y, z, w, h, theta, tint);
      for (let j = 1; j <= 4; j++) {
        const px = x + (0.57 - noise(i, j + 2)) * w * 2.6;
        const pz = z + (0.48 - noise(j + 15, i)) * w * 1.8;
        const k = w * (0.14 + 0.36 * noise(j + 7, i));
        if (!open(px, pz, k * 1.3) || (high && !clear(px, pz, k * 1.6))) continue;
        place(px, height(px, pz), pz, k, Math.min(h * 0.51, k * 0.72), theta + 0.34 * j, tint);
      }
      if (noise(23, i) < 0.27) continue;
      // Each shoot starts in the actual crevice at its own position.
      // A shared height leaves roots hovering above the downhill face.
      const grass = high ? 0.53 : 0.21 + 0.13 * noise(i, 7);
      for (let j = 1; j <= 7; j++) {
        const px = x + (0.68 - noise(i, j)) * w * 1.88;
        const pz = z + (0.49 - noise(i + 56, j)) * w * 1.49;
        const g = height(px, pz);
        const scale = grass * (0.48 + 0.79 * noise(i, j + 23));
        if (g < 0.042 || !open(px, pz, scale)) continue;
        reeds.add(px, g - 0.024, pz, scale * 0.94, scale, scale * 0.87, j, 0, j % 4 ? 0x659268 : 0xb79a5a);
        mark(px, pz, scale, 0.39);
      }
    }
  }
  rock.finish((mesh) => {
    mesh.name = 'Reef limestone';
  });
}
