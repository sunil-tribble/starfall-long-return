// Verdant Cataract: a deliberately scenic, non-tactical water system. The
// source kit is authored in Blender; moving water stays in a few GPU draws.
const T = globalThis.THREE;
const TAU = Math.PI * 2;
function hash(n) {
  const x = Math.sin(n * 127.1 + 71.7) * 43758.5453123;
  return x - Math.floor(x);
}

function mistTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 63);
  g.addColorStop(0, 'rgba(246,255,250,.76)');
  g.addColorStop(0.25, 'rgba(171,246,232,.28)');
  g.addColorStop(0.64, 'rgba(94,203,194,.06)');
  g.addColorStop(1, 'rgba(70,170,170,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new T.CanvasTexture(canvas);
  texture.minFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

function waterMaterial(night, env, shoreMap) {
  const options = {
    color: new T.Color(night ? 0x073e4d : 0x135552).convertSRGBToLinear(),
    metalness: 0.02,
    roughness: 0.39,
    transparent: true,
    depthWrite: false,
    opacity: 0.88,
    normalMap: shoreMap,
  };
  if (env?.isTexture) Object.assign(options, { envMap: env, envMapIntensity: 0.15 });
  const material = new T.MeshStandardMaterial(options);
  const flow = { value: 0 };
  material.userData.flow = flow;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.flow = flow;
    shader.vertexShader =
      'attribute vec2 bank; varying vec2 current;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncurrent=bank;');
    shader.fragmentShader =
      'uniform float flow; varying vec2 current;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec2 st=vUv*vec2(.64,.184);
        vec4 eddy=texture2D(normalMap,st*vec2(.38,.61)-vec2(.014,.061)*flow);
        vec4 rapid=texture2D(normalMap,st*vec2(1.41,.92)-vec2(-.03,.133)*flow+.061*eddy.rg);
        vec2 slope=(eddy.rg-.5)*.66+(rapid.rg-.5)*.48;
        float margin=abs(vUv.x)+.24*(eddy.a-.5)+.13*(rapid.a-.5);
        float wash=smoothstep(.42,.88,margin);
        float foam=smoothstep(.53,.79,.38*eddy.a+.48*rapid.a+.14*rapid.b+.107*wash);
        diffuseColor.rgb*=.74+.43*eddy.a+.31*slope.y;
        diffuseColor.rgb+=vec3(.011,.018,.026)*rapid.a;
        diffuseColor.rgb+=vec3(.17,.24,.23)*foam*(.14+current.y+.47*wash);
        diffuseColor.a*=current.x*(1.-smoothstep(.54,.95,margin));
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        normal=perturbNormal2Arb(-vViewPosition,normal,vec3(.58*slope,1.),faceDirection);
      `,
        );
  };
  return material;
}

// Follow the actual rasterized banks. At the estuary the tidal material
// takes over, so no second surface can overpaint islands or vehicle wakes.
function riverGeometry(size, curve, height, sign) {
  const rows = Math.ceil((size + 28) / 0.24);
  const pos = [],
    uv = [],
    bank = [],
    index = [];
  const strips = 16;
  for (let i = 0; i <= rows; i++) {
    const z = -12 + i * 0.24;
    const center = curve(z);
    const width = 1.73 + 0.24 * Math.sin(0.81 * z) + 0.11 * Math.sin(2.35 * z);
    const grade = height(center, z);
    const rapid = Math.min(1, 2.25 * Math.abs(height(center, z + 0.5) - height(center, z - 0.5)));
    const mouth = Math.min(1, Math.max(0, (grade - 0.14) / 0.57));
    for (let j = 0; j <= strips; j++) {
      const side = (j * 2) / strips - 1;
      const x = center + side * width;
      const h = height(x, z);
      pos.push(x, h + 0.048 - 0.079 * side ** 6, z);
      uv.push(side, sign * z);
      bank.push(mouth * Math.min(1, Math.max(0, (h - 0.056) / 0.18)), rapid);
      if (i && j) {
        const a = i * (strips + 1) + j,
          b = a - strips - 1;
        index.push(a - 1, a, b, a - 1, b, b - 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute('bank', new T.Float32BufferAttribute(bank, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function waterfallGeometry(width, drop, depth = 1.18) {
  const columns = 82,
    rows = 35,
    positions = [],
    uvs = [],
    indices = [];
  for (let y = 0; y <= rows; y++)
    for (let x = 0; x <= columns; x++) {
      const u = x / columns,
        v = y / rows;
      const edge = 1 - Math.pow(Math.abs(u * 2 - 1), 3.6);
      const wobble = Math.sin(u * 29 + v * 7) * 0.051 + Math.sin(u * 7 - v * 18) * 0.021;
      const plunge = depth * Math.sqrt(v) + 0.072 * Math.sin(u * 34);
      positions.push((u - 0.5) * width + wobble * edge, (1 - v) * drop - v * 1.36, plunge);
      uvs.push(u, v);
    }
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < columns; x++) {
      const a = y * (columns + 1) + x,
        b = a + 1,
        c = a + columns + 1,
        d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function waterfallMaterial(weather, phase, opacity = 0.86) {
  const uniforms = {
    time: { value: 0 },
    phase: { value: phase },
    night: { value: weather.darkness },
    opacity: { value: opacity },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      uniform float time,phase; varying vec2 vUv; varying float vFlow;
      void main(){
        vUv=uv; vec3 p=position;
        float a=sin(uv.x*21.+uv.y*14.-time*4.2+phase);
        float b=sin(uv.x*57.-uv.y*36.-time*7.4+phase*1.7);
        p.x+=(a*.05+b*.025)*(1.-uv.y*.25);
        p.z+=sin(uv.y*23.-time*4.+uv.x*9.+phase)*.055;
        vFlow=a*.5+b*.5;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform float time,phase,night,opacity; varying vec2 vUv; varying float vFlow;
      float hash21(vec2 p){
        vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),
                   mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y);
      }
      void main(){
        // Inverse free-fall time stretches the filaments as they accelerate.
        float v=vUv.y,x=vUv.x;
        float t=sqrt(v+.038)-time*.72;
        float meander=noise(vec2(x*14.+phase,t*3.));
        x+=.011*v*vFlow+(meander-.5)*.024;
        float run=noise(vec2(27.*x+phase,3.*t));
        float spray=noise(vec2(96.*x,11.*t+phase));
        float thread=noise(vec2(260.*x+meander,26.*t));
        float air=noise(vec2(160.*x,100.*t+phase));
        float bubbles=smoothstep(.37,.88,v)*air;
        float foam=clamp(.43*run+.32*spray+.31*thread+.39*bubbles,0.,1.);
        float gaps=smoothstep(.08,.36,noise(vec2(x*15.,phase))+.22*run);
        float edge=smoothstep(0.,.075,min(x,1.-x));
        vec3 color=mix(vec3(.022,.099,.121),vec3(.72,.88,.91),smoothstep(.16,.99,foam));
        color*=mix(vec3(1.,.985,.9),vec3(.24,.49,.63),night);
        float impact=smoothstep(.68,.99,v+.13*(spray-.5));
        gl_FragColor=vec4(color,edge*gaps*opacity*(.51+.48*foam)*(1.-.79*impact));
        #include <encodings_fragment>
      }`,
  });
  material.userData = { uniforms };
  return material;
}

function foamGeometry(rx, rz, waterline) {
  const segments = 48,
    rings = 13,
    pos = [],
    uv = [],
    idx = [];
  for (let r = 0; r <= rings; r++)
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * TAU,
        f = r / rings;
      const x = Math.cos(a) * rx * f,
        z = Math.sin(a) * rz * f;
      pos.push(x, waterline(x, z), z);
      uv.push(0.5 + Math.cos(a) * f * 0.5, 0.5 + Math.sin(a) * f * 0.5);
    }
  for (let r = 0; r < rings; r++)
    for (let s = 0; s < segments; s++) {
      const a = r * (segments + 1) + s,
        b = a + 1,
        c = a + segments + 1,
        d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(idx);
  return geometry;
}

function foamMaterial(phase, shoreMap) {
  const uniforms = { time: { value: 0 }, phase: { value: phase }, shoreMap: { value: shoreMap } };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `uniform float time; varying vec2 vUv; void main(){vUv=uv;vec3 p=position;p.y+=sin(uv.x*28.+time*2.)*.022;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `
      uniform float time,phase; uniform sampler2D shoreMap; varying vec2 vUv;
      void main(){
        vec2 p=vUv-.5;
        vec2 radial=p/max(.08,length(p));
        float ring=length(p)*2.;
        vec4 white=texture2D(shoreMap,p-radial*.061*sin(1.7*time)-vec2(.044,.092)*time+phase*.07);
        vec4 spray=texture2D(shoreMap,p*2.6-vec2(.024,.37)*time+.106*white.rg);
        float froth=smoothstep(.21,.71,.57*white.a+.33*spray.a+.1*spray.b+.18*(1.-ring));
        float edge=1.-smoothstep(.26,.93,ring+.28*(white.a-.5));
        gl_FragColor=vec4(mix(vec3(.057,.189,.173),vec3(.73,.85,.82),froth),edge*froth*.94);
        #include <encodings_fragment>
      }`,
  });
  material.userData = { uniforms };
  return material;
}

function mist(group, x, y, z, count, texture, seed) {
  const positions = new Float32Array(count * 3),
    origin = new Float32Array(count * 3),
    seeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = hash(seed + i) * TAU,
      r = 0.18 + hash(seed + i * 7) * 2.8;
    origin[i * 3] = positions[i * 3] = x + Math.cos(a) * r;
    origin[i * 3 + 1] = positions[i * 3 + 1] = y + hash(seed + i * 3) * 0.77;
    origin[i * 3 + 2] = positions[i * 3 + 2] = z + Math.sin(a) * r * 0.42;
    seeds[i] = seed + i * 11.3;
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  const material = new T.PointsMaterial({
    map: texture,
    color: 0xc7fff2,
    transparent: true,
    opacity: 0.17,
    size: 1.96,
    sizeAttenuation: true,
    depthWrite: false,
  });
  const points = new T.Points(geometry, material);
  points.name = 'low drifting cataract mist';
  points.renderOrder = 6;
  group.add(points);
  return { points, positions, origin, seeds, count };
}

function spillwayHead(group, center, floor, z, drop, width, water) {
  const head = new T.Group();
  head.name = 'raised cataract feeder pool';
  group.add(head);
  // The static lip is the Blender crest. This local water run gives it a real
  // origin without stretching a high reflective plane across a flyover.
  const feeder = new T.Mesh(new T.PlaneGeometry(width * 0.86, 2.15, 14, 6), water);
  const uv = feeder.geometry.attributes.uv;
  const bank = new Float32Array(uv.count * 2);
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * 2 - 1, -uv.getY(i) * 2);
    bank[2 * i] = 1;
  }
  feeder.geometry.setAttribute('bank', new T.BufferAttribute(bank, 2));
  feeder.rotation.x = -Math.PI / 2;
  feeder.position.set(center, floor + drop + 0.035, z - 1.04);
  feeder.name = 'raised waterfall feeder water';
  head.add(feeder);
  return head;
}

function cloneCrest(template, position, scale) {
  const hero = template.clone(true);
  hero.name = 'Blender-authored stratified cataract crest';
  hero.position.set(...position);
  hero.scale.setScalar(scale);
  hero.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = node.receiveShadow = true;
  });
  return hero;
}

async function loadCrest() {
  const loader = new T.GLTFLoader();
  return (
    await loader.loadAsync(new URL('../../../tools/verdant/falls/cataract_crest.glb', import.meta.url).href)
  ).scene;
}

function disposeGroup(group) {
  group.traverse((node) => {
    if (!node.isMesh && !node.isPoints) return;
    node.geometry?.dispose?.();
    if (Array.isArray(node.material)) node.material.forEach((m) => m.dispose?.());
    else node.material?.dispose?.();
  });
}

export async function falls(ctx) {
  const { scene, size = 64, layout = {}, height = () => 0.196, env, mission = 1 } = ctx;
  const group = new T.Group();
  group.name = 'Verdant Cataract / physically lit rivers and plunge pools';
  scene.add(group);
  const night = !!layout.night || [11, 17, 23].includes(mission);
  const westZ = 39,
    eastZ = 26,
    westX = layout.west(westZ),
    eastX = layout.east(eastZ);
  const westFloor = (height(westX, westZ) ?? 0.196) + 0.078,
    eastFloor = (height(eastX, eastZ) ?? 0.196) + 0.078;
  const westTop = 6.15,
    eastTop = 3.85;
  const { surfaceMaps: maps, surfaceHeight } = ctx.field.scene.userData;
  const water = waterMaterial(night, env, maps[10]);
  const rivers = [];
  // The elevated source is masked by its stone crest instead of becoming an
  // implausible high water ceiling across a tactical camera's sight line.
  for (const side of ['west', 'east']) {
    const direction = side === 'west' ? 1 : -1;
    const river = new T.Mesh(riverGeometry(size, layout[side], surfaceHeight, direction), water);
    river.name = side + ' reflective living river';
    river.receiveShadow = true;
    group.add(river);
    rivers.push(river);
  }
  const materials = [],
    foamMaterials = [],
    mistSystems = [];
  function cataract(center, floor, z, drop, angle, phase) {
    const width = 5.25;
    const scale = drop / westTop;
    const cradle = new T.Group();
    cradle.name = 'continuous waterfall and plunge basin';
    cradle.position.set(center, floor, z);
    group.add(cradle);
    for (const [offset, breadth, alpha] of [
      [0.04, 1, 0.9],
      [0.22, 0.82, 0.48],
    ]) {
      const material = waterfallMaterial(ctx.weather, phase + offset * 17, alpha);
      const sheet = new T.Mesh(waterfallGeometry(width * breadth, westTop - offset * 0.5), material);
      sheet.position.set(0, offset * 0.5, offset);
      sheet.name = 'wide turbulent waterfall curtain';
      sheet.renderOrder = 4;
      cradle.add(sheet);
      materials.push(material);
    }
    const foamMat = foamMaterial(phase, maps[10]);
    // The impact fan follows the downhill grade instead of hovering on a
    // plane crossing the curtain. Reverse both axes at the eastern crest.
    const sign = Math.cos(angle);
    const waterline = (x, dz) =>
      (surfaceHeight(center + sign * x * scale, z + sign * (1.38 + dz) * scale) + 0.089 - floor) / scale;
    const foam = new T.Mesh(foamGeometry(width * 0.53, width * 0.39, waterline), foamMat);
    foam.position.z = 1.38;
    foam.name = 'continuous impact foam';
    foam.renderOrder = 5;
    cradle.add(foam);
    foamMaterials.push(foamMat);
    spillwayHead(cradle, 0, 0, 0, westTop, width, water);
    return cradle;
  }
  const crest = await loadCrest();
  // Project the same striated rock and leaf relief as the surrounding valley.
  // The cliff is static, so the projection and tangent frame can be baked once.
  crest.updateMatrixWorld(true);
  crest.traverse((o) => {
    if (!o.isMesh || !/basalt|moss/.test(o.material.name)) return;
    const moss = o.material.name.includes('moss');
    const p = o.geometry.attributes.position,
      coords = new Float32Array(p.count * 2),
      v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      coords[2 * i] = v.x * 0.37 + v.z * 0.24;
      coords[2 * i + 1] = v.y * 0.48 + v.z * 0.08;
    }
    o.geometry.setAttribute('uv', new T.BufferAttribute(coords, 2));
    o.material.color.setHex(moss ? 0xa6af72 : 0xb9d3df);
    o.material.emissive.multiplyScalar(0.08);
    o.material.map = maps[moss ? 4 : 6];
    o.material.normalMap = maps[moss ? 5 : 7];
    o.material.normalScale.setScalar(0.68);
    o.material.envMap = env;
    o.material.envMapIntensity = 0.28;
  });
  const spray = mistTexture();
  for (const [x, y, z, drop, angle, seed] of [
    [westX, westFloor, westZ, westTop, 0, 113],
    [eastX, eastFloor, eastZ, eastTop, Math.PI, 251],
  ]) {
    const falls = cataract(x, y, z, drop, angle, seed);
    falls.rotation.y = angle;
    falls.scale.setScalar(drop / westTop);
    falls.add(cloneCrest(crest, [0, 0, 0], 1));
    mistSystems.push(mist(falls, 0, -0.61, 1.86, ctx.low ? 21 : 44, spray, seed));
  }
  const aquaLight = new T.PointLight(0x9cf9e8, 1.15, 11, 2);
  aquaLight.position.set(westX, westFloor + 1.5, westZ + 2.2);
  group.add(aquaLight);

  function update(t = 0) {
    water.userData.flow.value = t;
    for (const material of materials) {
      material.uniforms.time.value = t;
      material.uniforms.night.value = ctx.weather.darkness;
    }
    for (const material of foamMaterials) material.userData.uniforms.time.value = t;
    for (const system of mistSystems) {
      const attr = system.points.geometry.attributes.position;
      for (let i = 0; i < system.count; i++) {
        const seed = system.seeds[i],
          phase = t * (0.18 + hash(seed) * 0.16) + seed;
        attr.array[i * 3] = system.origin[i * 3] + Math.sin(phase) * 0.23;
        attr.array[i * 3 + 1] = system.origin[i * 3 + 1] + (phase % 4.3) * 0.13;
        attr.array[i * 3 + 2] = system.origin[i * 3 + 2] + Math.cos(phase * 0.83) * 0.2;
      }
      attr.needsUpdate = true;
      system.points.material.opacity = (0.23 + 0.06 * Math.sin(t * 0.7)) * (ctx.low ? 0.68 : 1);
    }
    aquaLight.intensity = (night ? 1.7 : 1.05) * (0.86 + 0.14 * Math.sin(t * 1.2));
  }

  function dispose() {
    group.removeFromParent();
    spray.dispose();
    disposeGroup(group);
  }
  return { update, dispose, group, rivers: { west: westX, east: eastX } };
}
