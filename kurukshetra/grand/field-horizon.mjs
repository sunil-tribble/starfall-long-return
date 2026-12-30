import { skyline } from './field-horizon-city.mjs';

const T = globalThis.THREE;

function seeded(state) {
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

// A single repeatable noise source supplies both the cloud banks and the
// windblown dust. Mips keep the long, near-horizontal rays from sparkling.
function weatherMap() {
  const data = new Uint8Array(256 * 256);
  const random = seeded(9173);
  for (let i = 0; i < data.length; i++) data[i] = 256 * random();
  const map = new T.DataTexture(data, 256, 256, T.RedFormat);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

// The palette is authored as display colours. Return it to linear light
// before Three selects either the sRGB canvas or Cinema's linear target.
const display = `
  vec3 c = clamp(gl_FragColor.rgb, 0., 1.);
  gl_FragColor.rgb = mix(pow((c+.055)/1.055,vec3(2.4)),c/12.92,lessThanEqual(c,vec3(.04045)));
  #include <encodings_fragment>
`;

const weather = `
  uniform sampler2D noiseMap;
  uniform float t;
  uniform vec3 sun, haze;
  float grain(vec2 p) { return texture2D(noiseMap, p / 256.).r; }
  float bank(vec2 p) {
    mat2 drift = mat2(1.74, 1.18, -1.18, 1.74);
    float f = .48*grain(p);
    p = drift*p; f += .26*grain(p);
    p = drift*p; f += .14*grain(p);
    p = drift*p; f += .08*grain(p);
    return f + .04*grain(drift*p);
  }
`;

function sunset(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        vec4 eye = inverse(projectionMatrix)*vec4(position.xy, 1., 1.);
        ray = eye.xyz * mat3(viewMatrix);
        gl_Position = vec4(position.xy, 1., 1.);
      }
    `,
    fragmentShader: weather + `
      varying vec3 ray;
      void main() {
        vec3 d = normalize(ray);
        float h = max(.0, d.y);
        float r = length(d - sun);
        float glow = exp(-3.2*r);
        vec3 sky = mix(vec3(.89,.52,.32), vec3(.12,.21,.31), smoothstep(.01,.35,h));
        sky += vec3(.19,.16,.13)*glow;
        vec2 p = d.xz * (1.62/(h+.088));
        vec2 wind = vec2(.036,.013)*t;
        float vapor = bank(p-wind+.35*grain(p*2.8-wind));
        float cirrus = bank(p*.51 + 14.6 - wind*.36);
        float edge = smoothstep(.36,.56,vapor);
        float thick = smoothstep(.43,.74,vapor);
        float streak = smoothstep(.4,.72,cirrus);
        vec3 rim = mix(vec3(.78,.53,.37),vec3(1.,.92,.68),glow);
        vec3 shadow = mix(vec3(.36,.30,.29),vec3(.135,.16,.21),smoothstep(.04,.27,h));
        vec3 clouds = mix(rim,shadow,thick);
        sky = mix(sky,rim,.58*streak);
        sky = mix(sky,clouds,edge*.91);
        sky += vec3(.17,.11,.06)*glow*(1.-thick*.66);
        sky = mix(haze,sky,smoothstep(-.009,.092,d.y));
        // High cloud breaks let fine shafts through in the sun's tangent plane.
        vec2 radial = vec2(d.x*sun.z-d.z*sun.x,d.y-sun.y)/max(.001,r);
        float shaft = grain(21.*radial+wind*.64)*.7+grain(45.*radial+wind)*.3;
        sky += vec3(.15,.102,.067)*smoothstep(.35,.95,shaft)*exp(-4.7*r);
        sky += vec3(.57,.27,.17)*exp(-18.*r);
        sky = mix(sky,vec3(1.,.997,.87), (1.-smoothstep(.050,.052,r))*(1.-.28*thick));
        gl_FragColor = vec4(sky,1.);
        ${display}
      }
    `,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  // Fill the untouched depth after opaque terrain and troops have drawn.
  mesh.renderOrder = 100;
  return mesh;
}

// Low veils gather against the bluffs. A second, much smaller scale of
// windblown chaff repeats around the lens. Both stay on simulation time.
function dust(uniforms, size) {
  const geometry = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2, 2));
  const seeds = [];
  const random = seeded(44);
  for (let i = 0; i < 92; i++) {
    const x = (Math.floor(i / 4) + random()) * size / 23;
    const z = 14 + random() * 31;
    const edge = i % 4 < 2 ? -z : size + z;
    seeds.push(i % 2 ? edge : x, random() * 12 + 3, i % 2 ? x : edge, 41 + 47 * random());
  }
  for (let i = 0; i < 320; i++) seeds.push(random() * size, random() * 2, random() * size, 8 + 19 * random());
  // Low dust strings cross the clearing from the advancing ranks.
  for (let i = 0; i < 38; i++) {
    const a = i * 2.4, r = 10 + random()*28;
    seeds.push(size*.5 + r*Math.sin(a), .15 + random()*.76, size*.5 + r*Math.cos(a), 3+8*random());
  }
  const banks = seeds.length / 4;
  for (let i = 0; i < 824; i++) seeds.push(16 * random(), .2 + random() * 2.8, 16 * random(), -random());
  geometry.setAttribute('origin', new T.InstancedBufferAttribute(new Float32Array(seeds), 4));
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      uniform vec3 haze, sun;
      uniform float t;
      attribute vec4 origin;
      varying vec4 tone;
      varying vec4 wind;
      void main() {
        vec3 p = origin.xyz;
        float scale = origin.w;
        float phase = p.z + p.x * .27;
        vec2 corner;
        if (scale>0.) {
          p.x += scale*.34*sin(phase+t*.128);
          vec3 ray = p-cameraPosition;
          float d = length(ray);
          float backlight = exp(-2.1*length(normalize(ray)-sun));
          float bank = step(36.,scale);
          float amount = smoothstep(.85*scale,2.4*scale,d);
          amount *= 1.-smoothstep(59.,128.,cameraPosition.y);
          float strength = mix(.17,.47,bank);
          tone = vec4(haze+vec3(.235,.095,.049)*(.53+backlight), strength*amount);
          corner = position.xy*vec2(scale, scale*mix(.18,.29,bank));
        } else {
          vec2 travel = vec2(.58-.44*scale,.17)*t+vec2(.14,.21)*sin(t+phase);
          vec2 offset = mod(p.xz+travel-cameraPosition.xz+8.,16.)-8.;
          p.xz = cameraPosition.xz + offset;
          p.y += .24*sin(t*1.83+phase);
          float d = length(p-cameraPosition);
          float fade = smoothstep(.54,1.7,d)*(1.-smoothstep(4.,8.,d));
          float turn = sin(phase+t*(2.-1.2*scale));
          tone = vec4(mix(vec3(.34,.168,.06),vec3(1.,.85,.52),step(-.7,scale)),fade*(.24+.29*abs(turn)));
          corner = position.xy*vec2(.007+.005*turn,.005-.001*turn);
          corner = mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*corner;
        }
        wind = vec4(position.xy,phase,scale);
        vec4 view = viewMatrix*vec4(p,1.);
        view.xy += corner;
        gl_Position = projectionMatrix*view;
      }
    `,
    fragmentShader: weather + `
      varying vec4 tone, wind;
      void main() {
        float a = max(0.,1.-dot(wind.xy,wind.xy));
        if(wind.w>0.) {
          vec2 uv = vec2(4.9,2.25)*wind.xy+wind.z-vec2(.27,.106)*t;
          a *= a*smoothstep(.21,.79,bank(uv));
        }
        gl_FragColor = vec4(tone.rgb,a*tone.w);
        ${display}
      }
    `,
  });
  const veils = new T.Mesh(geometry, material);
  veils.frustumCulled = false;
  veils.renderOrder = 1;
  veils.userData.banks = banks;
  geometry.instanceCount = seeds.length / 4;
  return veils;
}

// The steppe has an independent outer skirt beyond the surveyed grid.
// Compress only that decorative range so the city and setting sun can
// clear the crest. Actor heights and the camera survey stay untouched.
function distantRange(scene, half) {
  const { apron, cells } = scene.userData.region;
  const ring = scene.children.find(o => o.geometry?.attributes.biome &&
    o.geometry.parameters.widthSegments === 4 * cells);
  const { position, normal } = ring.geometry.attributes;
  const original = position.array.slice(), normals = normal.array.slice();
  const n = new T.Vector3();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) - half, z = position.getZ(i) - half;
    const reach = Math.max(Math.abs(x), Math.abs(z));
    const u = T.MathUtils.clamp((reach - half - apron) / 96, 0, 1);
    const y = position.getY(i), scale = 1 - .64 * u * u * (3 - 2 * u);
    position.setY(i, y * scale);
    // Inverse-transpose the height change including its slope, preserving
    // the edge normals shared with the last row of the survey.
    n.fromBufferAttribute(normal, i);
    const slope = .64 * 6 * u * (1 - u) / 96 * y * n.y;
    n.x = scale * n.x + (Math.abs(x) === reach ? Math.sign(x) * slope : 0);
    n.z = scale * n.z + (Math.abs(z) === reach ? Math.sign(z) * slope : 0);
    n.normalize().toArray(normal.array, 3 * i);
  }
  position.needsUpdate = normal.needsUpdate = true;
  return () => {
    position.array.set(original);
    normal.array.set(normals);
    position.needsUpdate = normal.needsUpdate = true;
  };
}

export function horizon(scene, size) {
  const half = size * .5;
  const restoreRange = distantRange(scene, half);
  const uniforms = {
    noiseMap: { value: weatherMap() },
    t: { value: 0 },
    density: { value: scene.fog.density },
    sun: { value: new T.Vector3(.26, .075, -1).normalize() },
    haze: { value: scene.fog.color.clone().convertLinearToSRGB() },
  };
  const sky = sunset(uniforms);
  const city = skyline(uniforms, half, display);
  const veils = dust(uniforms, size);
  scene.add(sky, veils, ...city.meshes);
  return {
    update(time, camera) {
      uniforms.t.value = time;
      uniforms.density.value = scene.fog.density;
      const down = camera.matrixWorld.elements[9];
      sky.visible = down < .66;
      veils.visible = camera.position.y < 128 && down < .77;
      veils.geometry.instanceCount = camera.position.y < 12
        ? veils.geometry.attributes.origin.count : veils.userData.banks;
      city.update(camera);
    },
    dispose() {
      restoreRange();
      scene.remove(sky, veils, ...city.meshes);
      veils.geometry.dispose();
      veils.material.dispose();
      city.dispose();
      sky.geometry.dispose();
      sky.material.dispose();
      uniforms.noiseMap.value.dispose();
    },
  };
}
