import { onQuay } from '../field/verdant/quay.js';
import { habitat } from '../field/terrain-habitat.js';
import { landmarks } from '../field/terrain-landmarks.js';
import { orbit } from '../field/orbit.js';

const T = globalThis.THREE;
// Horizon, zenith, sun, edge light, sky bounce, ground bounce and exposure.
// The colder fill preserves the team paint under the amber and red suns.
const climate = {
  2: [0xaccfe4, 0x163352, 0xd6edff, 2.13, 0x64dfff, 0.59, 0xaacdff, 0x6b8998, 0.64, 0.91],
  3: [0xeac293, 0x514258, 0xffb56e, 2.69, 0xa4caff, 0.48, 0x9ac3ec, 0xba6848, 0.61, 0.94],
  4: [0x6d648e, 0x110d2b, 0xb1b9ff, 1.48, 0xb272ff, 0.93, 0x6e7ae1, 0x673a72, 0.54, 0.91],
  5: [0x945245, 0x201b2b, 0xff8356, 1.83, 0x99bfff, 0.63, 0x91acd1, 0xff5020, 0.53, 0.91],
  6: [0xffd8a1, 0x415f8e, 0xffbd67, 2.91, 0x93afff, 0.69, 0x93b9fe, 0xe9976c, 0.67, 0.97],
  7: [0xf7d8a3, 0x4a89a0, 0xffda91, 2.56, 0x7cd6f1, 0.47, 0xb9d5ef, 0x80a14a, 0.68, 0.95],
  8: [0x829fa9, 0x23324d, 0xc1dbff, 1.67, 0x81eafd, 0.68, 0x99c1df, 0x516986, 0.58, 0.93],
  9: [0xec9e83, 0x5d3763, 0xffad68, 2.21, 0xaa8cff, 0.69, 0xb7ace9, 0x9c4f43, 0.58, 0.94],
  10: [0xf0d898, 0x688695, 0xffcd75, 2.89, 0x9ed7ff, 0.45, 0xc6dff3, 0xba9143, 0.63, 0.91],
  11: [0x295564, 0x0e122a, 0x9caeef, 1.32, 0x75ffab, 0.84, 0x737cbf, 0x49785b, 0.54, 0.96],
  12: [0xffe6cd, 0x4d85af, 0xffe5b9, 2.48, 0x9dd5f9, 0.73, 0xc5dcef, 0xac835b, 0.68, 0.91],
  13: [0x243f5c, 0x071125, 0xb5e5ff, 2.36, 0x71f4ff, 0.97, 0x9cbdea, 0x526087, 0.53, 0.91],
  14: [0x4b3440, 0x181326, 0xffac72, 2.23, 0x81b5ff, 0.93, 0x7c9ddf, 0xb76739, 0.53, 0.91],
  15: [0x4f3d74, 0x1c1436, 0xbfb5ff, 1.96, 0xf795ff, 0.79, 0x998edf, 0x6b3a76, 0.58, 0.94],
  16: [0x263249, 0x050826, 0xd1e3ff, 1.97, 0x74bcff, 0.79, 0x6379b9, 0x484b68, 0.39, 0.87],
  17: [0x54443e, 0x1c2731, 0xffca7f, 2.33, 0x8bc9ff, 0.84, 0x9bb4df, 0x975334, 0.59, 0.94],
  18: [0x385d82, 0x070f24, 0xbefaff, 2.24, 0xff96e3, 0.83, 0x8ee2ff, 0x5b4189, 0.54, 0.9],
  19: [0xe6b791, 0x496f8f, 0xffc977, 2.41, 0x94cdff, 0.57, 0x91bfef, 0xb59152, 0.63, 0.97],
  20: [0xc08566, 0x3a3a4d, 0xff995c, 2.42, 0xaec4f8, 0.61, 0xa6b7ea, 0xab6243, 0.52, 0.88],
  21: [0x6a8391, 0x20283e, 0xb5daff, 1.64, 0x7bcbe8, 0.67, 0xa5bfed, 0x66707c, 0.62, 0.93],
  22: [0xbc8bb0, 0x2e254f, 0xffbac1, 1.95, 0x70f9e6, 0.76, 0x9980df, 0x873883, 0.51, 0.91],
  23: [0xe39361, 0x674655, 0xffb562, 2.36, 0xb0c2ff, 0.68, 0xafbded, 0xc47440, 0.62, 0.92],
  24: [0xffdaa3, 0x2878a6, 0xffdfa7, 2.68, 0x86e5ff, 0.66, 0x97dfff, 0x93ae73, 0.69, 0.94],
};

function skyDome(scene, mission, haze, time) {
  const dome = orbit(),
    mat = dome.material;
  dome.renderOrder = 999;
  mat.depthTest = true;
  mat.uniforms.time = time;
  // Reorient the same sky used in flight. The blue limb rises gradually
  // over the shipyard and falls away completely behind the lunar basin.
  const pitch = [-0.86, -0.51, -0.98, -1.17, -0.83, -1.02][mission - 13];
  const bank = [-0.19, 0.41, 0.17, 0.23, -0.38, 0.08][mission - 13];
  mat.uniforms.orbitPitch = { value: new T.Vector2(Math.cos(pitch), Math.sin(pitch)) };
  mat.uniforms.orbitBank = { value: new T.Vector2(Math.cos(bank), Math.sin(bank)) };
  mat.fragmentShader =
    'uniform vec2 orbitPitch, orbitBank; uniform vec3 horizonTint;\n' +
    mat.fragmentShader
      .replace(
        'vec3 d = normalize(ray);',
        `
        vec3 d=normalize(ray);
        d.xy=mat2(orbitBank.x,-orbitBank.y,orbitBank.y,orbitBank.x)*d.xy;
        d.yz=mat2(orbitPitch.x,orbitPitch.y,-orbitPitch.y,orbitPitch.x)*d.yz;
      `,
      )
      .replace('i < 7', 'i < 4')
      .replace('color + (grain-', 'color*(.79+horizonTint*.48) + (grain-');
  mat.uniforms.horizonTint = { value: new T.Color(haze) };
  scene.add(dome);
}

// The motes move in world space even during a pan. Wrap them around the camera
// target and soften the edges of that volume to conceal the wrap during a cut.
function weather(field, mission, clock, random) {
  const count = [
    0, 0, 3100, 960, 4900, 2150, 920, 1180, 4300, 1460, 1900, 1190, 630, 670, 970, 960, 370, 1040, 1330, 1070,
    1640, 5160, 1430, 1210, 950,
  ][mission];
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(Float32Array.from({ length: 3 * count }, random), 3));
  const mat = new T.ShaderMaterial({
    defines: { REGION: mission },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: mission === 5 ? T.AdditiveBlending : T.NormalBlending,
    uniforms: { clock, focus: { value: field.center } },
    vertexShader: `
      uniform float clock;
      uniform vec3 focus;
      varying float strength;
      varying vec3 pigment;
      void main(){
        vec3 drift=vec3(1.23,-.69,.22);
        pigment=vec3(.89,.97,1.);
        float diameter=46.,alpha=.81;
        #if REGION == 3
          drift=vec3(2.43,.14,.34);
          pigment=vec3(1.,.71,.41); alpha=.49;
        #elif REGION == 4 || REGION == 8 || REGION == 21
          drift=vec3(-2.6,-8.7,1.1);
          pigment=vec3(.74,.77,1.); diameter=347.; alpha=.46;
          #if REGION == 21
            drift=vec3(4.1,-9.,2.); pigment=vec3(.68,.83,.87); alpha=.59;
          #endif
        #elif REGION == 5
          drift=vec3(.43,.71,.16);
          pigment=mix(vec3(1.,.27,.067),vec3(1.,.86,.42),position.x);
          alpha=.93;
        #elif REGION == 6
          drift=vec3(.75,.19,-.21); pigment=vec3(1.,.84,.43); alpha=.54;
        #elif REGION == 7 || REGION == 10 || REGION == 12 || REGION == 24
          drift=vec3(1.23,-.34,.41);
          pigment=mix(vec3(.88,.55,.11),vec3(1.,.96,.72),position.x);
          diameter=57.;alpha=.63;
        #elif REGION == 9 || REGION == 11 || REGION == 22
          drift=vec3(.48,.34,.27);
          pigment=mix(vec3(1.,.88,.38),vec3(.48,1.,.66),position.x);
          diameter=78.;alpha=.51+.36*sin(2.76*clock+position.z*41.);
          #if REGION==9
            pigment=vec3(1.,.56,.24);
          #endif
        #elif REGION >= 13 && REGION <= 18
          drift=vec3(-.31,.17,.11);
          pigment=mix(vec3(.47,.86,1.),vec3(.94,.87,1.),position.x);
          diameter=39.;alpha=.76;
          #if REGION == 14 || REGION == 17
            pigment=mix(vec3(1.,.58,.28),vec3(.64,.72,.8),position.x);
          #endif
        #elif REGION == 19
          drift=vec3(1.96,.06,.24);pigment=vec3(1.,.78,.46);alpha=.46;
        #elif REGION == 20 || REGION == 23
          drift=vec3(1.16,1.04,.13);pigment=vec3(1.,.49,.17);alpha=.82;
        #endif
        vec3 p=position*vec3(45.,11.,45.)+clock*drift*(.69+.52*position.z);
        #if REGION != 4 && REGION != 8 && REGION != 21
          p.x+=.61*sin(position.x*64.+clock*.91);
          p.z+=.37*sin(position.z*47.+clock*1.6);
        #endif
        p.y=mod(p.y,11.);
        p.xz=focus.xz+mod(p.xz-focus.xz+22.5,45.)-22.5;
        vec4 view=modelViewMatrix*vec4(p,1.);
        float range=-view.z;
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((.43+1.47*position.y)*diameter/max(1.,range),1.1,33.);
        strength=alpha*(1.-smoothstep(16.,22.,length(p.xz-focus.xz)))*smoothstep(1.,6.,range);
        strength*=smoothstep(.02,1.4,p.y)*(1.-smoothstep(7.,11.,p.y));
      }`,
    fragmentShader: `
      varying float strength;
      varying vec3 pigment;
      void main(){
        vec2 v=gl_PointCoord.xy*2.-1.;
        #if REGION == 4 || REGION == 8
          v.x=(v.x+v.y*.37)*12.;
        #elif REGION == 21
          v.x=(v.x-v.y*.53)*11.;
        #elif REGION == 10 || REGION == 19
          v.y=(v.y+v.x*.27)*2.91;
        #endif
        float a=max(0.,1.-dot(v,v));
        gl_FragColor=vec4(pigment,a*a*strength);
      }`,
  });
  const snow = new T.Points(geo, mat);
  snow.frustumCulled = false;
  snow.renderOrder = 4;
  field.scene.add(snow);
}

export function dressField(field, mission, nodes = [], state) {
  if (!climate[mission]) return () => {};
  const { scene, key, renderer } = field;
  const region = scene.userData.region;
  let seed = mission * 1014;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const [haze, , sun, power, edge, fill, skyLight, bounce, ambient, exposure] = climate[mission];
  const rim = scene.children.find((o) => o.isDirectionalLight && o !== key);
  const hemi = scene.children.find((o) => o.isHemisphereLight);
  key.color.setHex(sun);
  key.intensity = power;
  rim.color.setHex(edge);
  rim.intensity = fill;
  hemi.color.setHex(skyLight);
  hemi.groundColor.setHex(bounce);
  hemi.intensity = ambient;
  scene.background.setHex(haze);
  scene.fog.color.setHex(haze);
  renderer.toneMappingExposure = exposure;
  const scenery = landmarks(field, mission, region, state);
  const drift = (mission < 7 ? banks : habitat)(scene, mission, region, random, nodes);
  if (region.orbital || region.lunar) {
    skyDome(scene, mission, haze, region.clock);
    scene.userData.orbitalSky = true;
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) weather(field, mission, region.clock, random);
  return (time, film = false) => {
    region.clock.value = time;
    if (mission === 8 && state) {
      const { stage, sites } = state.objective;
      const lift = stage === 1 ? 0 : stage === 2 ? Math.min(sites[0].progress, sites[1].progress) : 1;
      region.tide.ebb.value = lift;
      region.tide.redraw?.();
      key.intensity = power + lift * 0.37;
    }
    scenery(time, film);
    drift?.(time);
    if (mission === 4 || mission === 8 || mission === 21) {
      // Soft cloud illumination is periodic in simulation time, including saves.
      const storm = Math.max(0, Math.sin(time * 0.631) * Math.cos(time * 0.241));
      rim.intensity = fill + 0.57 * storm ** 24;
    }
  };
}

// Broken pressure ridges on the ice, stepped sediment in the salt pans,
// columnar basalt around the caldera. Back faces are buried inside the bank.
function outcrop(mission, random) {
  const ice = mission === 2,
    sand = mission === 3,
    lava = mission === 5;
  const rings = ice
    ? [
        [1, -0.61],
        [1.04, 0.28],
        [0.76, 0.86],
        [0.52, 1],
      ]
    : sand
      ? [
          [1.31, -0.65],
          [1.18, 0.13],
          [0.87, 0.31],
          [0.89, 0.38],
          [0.74, 0.49],
          [0.72, 0.77],
          [0.81, 0.81],
          [0.79, 0.94],
          [0.61, 1],
        ]
      : [
          [1.12, -0.67],
          [1, 0.46],
          [0.97, 0.93],
          [0.87, 1],
        ];
  const n = ice ? 5 : sand ? 9 : 6;
  const pts = [],
    uv = [],
    indices = [];
  const radii = Array.from({ length: n }, () => 1 - (lava ? 0.057 : 0.25) * random());
  for (let k = 0; k < rings.length; k++)
    for (let i = 0; i <= n; i++) {
      const a = (i * Math.PI * 2) / n,
        radius = radii[i % n] * rings[k][0];
      const x = radius * Math.cos(a),
        z = radius * Math.sin(a);
      const y = rings[k][1] + (ice ? 0.26 : 0.053) * Math.sin(a + 1.3);
      pts.push(x + y * (ice ? 0.53 : 0.1), y, z);
      uv.push((i / n) * 2, y);
      const j = pts.length / 3 - 1;
      if (i && k) indices.push(j - n - 2, j - 1, j, j, j - n - 1, j - n - 2);
    }
  const last = (rings.length - 1) * (n + 1);
  for (let i = 1; i < n - 1; i++) indices.push(last, last + i + 1, last + i);
  const mesh = new T.BufferGeometry();
  mesh.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  mesh.setIndex(indices);
  const result = mesh.toNonIndexed();
  result.computeVertexNormals();
  return result;
}

const palettes = {
  2: [0xd9eef4, 0x92c5d9, 0x69adcb, 0xbddee6],
  3: [0xad593d, 0xce7954, 0xac6545, 0xf7c992],
  4: [0x454061, 0x614c73, 0x383248, 0x59608b],
  5: [0x342e36, 0x554849, 0x663a2b, 0x232430],
  6: [0x8f7b5b, 0x686051, 0x665e54, 0xb5a38c],
};

function banks(scene, mission, region, random, nodes) {
  const { maps, patches, crag, fronds, margin, height, edge, contact, lots } = region;
  const ice = mission === 2,
    sand = mission === 3,
    lava = mission === 5;
  const tints = palettes[mission];
  const surface = new T.MeshStandardMaterial({
    map: maps[6],
    normalMap: maps[7],
    roughness: ice ? 0.31 : 0.78,
    normalScale: new T.Vector2(0.76, 0.76),
  });
  surface.defines = { REGION: mission };
  surface.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec3 stone=texture2D(map,vUv).rgb;
      float detail=clamp(.33+stone.g*1.9,.21,1.26);
      float foot=smoothstep(.0,.98,vUv.y);
      #if REGION==2
        diffuseColor.rgb*=mix(vec3(.11,.33,.54),vec3(1.02,1.,1.),foot)*(.613+.5*detail);
        diffuseColor.rgb+=vec3(.23,.32,.39)*smoothstep(.78,.94,vUv.y);
      #elif REGION==3
        float band=sin(vUv.y*55.+stone.r*2.);
        diffuseColor.rgb*=(.73+.46*foot)*detail*(.87+.17*band);
        diffuseColor.rgb+=vec3(.11,.061,.03)*smoothstep(.65,.92,band);
      #else
        diffuseColor.rgb*=detail*(.46+.74*foot);
      #endif
    `,
    );
  };
  const chips = patches(scene, crag(), surface, 14);
  const cliffs = patches(scene, outcrop(mission, random), surface, 21);
  const grass =
    mission === 4 || mission === 6
      ? patches(
          scene,
          fronds(),
          new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.94 }),
          14,
        )
      : null;
  const clearLots = lots.concat(nodes.map(({ x, z }) => [x, z, 1.19]));
  const keep = (x, z, r) =>
    margin(x, z) > r && !clearLots.some(([a, b, w]) => (x - a) ** 2 + (z - b) ** 2 < (w + r) ** 2);
  // Scatter short scree fans across the traversable area. The high silhouettes
  // begin beyond the command boundary, with gaps for the cinematic cameras.
  for (let i = -17; i < 82; i += 2.1)
    for (let j = -17; j < 82; j += 2.1) {
      const x = i + random() * 2,
        z = j + random() * 2,
        d = edge(x, z);
      const far = d > 2.4,
        high = far && random() < 0.45;
      const face = region.surface(x, z)[0];
      if (!far && (random() > 0.61 || !keep(x, z, 0.21))) continue;
      const tint = tints[Math.floor(random() * tints.length)],
        a = random() * Math.PI;
      const w = high ? 0.94 + random() ** 1.5 * 2.56 : 0.179 + random() ** 3 * 0.439;
      const count = high ? 6 : 11;
      if (high && !keep(x, z, w)) continue;
      for (let k = 0; k < count; k++) {
        const angle = k * 2.4 + a,
          r = high ? random() * 2.2 : random() ** 1.36 * 1.76;
        const px = x + r * Math.cos(angle),
          pz = z + r * Math.sin(angle);
        const q = high ? w * (1 - 0.088 * k) : w * (0.12 + 0.91 * random() ** 3);
        if (q < 0.046 || !keep(px, pz, q * 0.81)) continue;
        const tall = high && edge(px, pz) > q + 1.01;
        const h = tall ? q * (0.47 + 1.81 * random()) : Math.min(0.193, q * (0.19 + 0.41 * random()));
        const deep = q * (0.43 + 0.51 * random()),
          lean = ice ? -0.44 + random() * 0.61 : 0.05;
        const model = tall || ((ice || lava) && k % 3 === 1) ? cliffs : chips;
        // Consume the same seeded draws before excluding a paved site so
        // all the unrelated fans and grass tufts stay in place.
        const yaw = a + 0.57 * random();
        if (onQuay(px, pz, q)) continue;
        contact.mark(px, pz, 1.62 * q + 0.096, 0.66);
        model.add(
          px,
          height(px, pz) - h * 0.27,
          pz,
          q,
          h,
          deep,
          yaw,
          lean,
          k % 3 ? tint : tints[k % 4],
        );
      }
      if (!grass || face < 0.48 || far) continue;
      const g = mission === 4 ? 0x9685d3 : 0xbc9c53;
      for (let k = 0; k < 8; k++) {
        const px = x + random() * 1.58,
          pz = z + random() * 0.74,
          r = 0.15 + random() * 0.32;
        if (!keep(px, pz, r)) continue;
        const tall = r * (0.58 + random() * 0.58);
        if (onQuay(px, pz, r)) continue;
        grass.add(
          px,
          height(px, pz) - 0.019,
          pz,
          r,
          tall,
          r,
          k * 2.4,
          0,
          k % 4 ? g : tints[1],
        );
        contact.mark(px, pz, r * 1.08, 0.48);
      }
    }
  chips.finish();
  cliffs.finish();
  grass?.finish();
}
