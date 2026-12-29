import { rigSpan } from '../armada/catalog.js';

const T = globalThis.THREE;

// Pack adjacent slices into RG so one filtered sample gives a 3D noise cell.
// A fixed seed keeps the sky identical across cuts, ships and replay exports.
function atmosphere() {
  const data = new Uint8Array(256 * 256 * 4);
  let seed = 813522;
  for (let i = 0; i < data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    data[i] = seed >>> 24;
  }
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++)
      data[4 * (x + y * 256) + 1] = data[4 * (((x + 37) & 255) + ((y + 17) & 255) * 256)];
  const texture = new T.DataTexture(data, 256, 256);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const skyFragment = `
  uniform sampler2D atlas;
  uniform float time;
  varying vec3 ray;

  float noise3(vec3 p) {
    vec3 a = floor(p), u = fract(p);
    u = u * u * (3. - 2. * u);
    vec2 v = texture2D(atlas, (a.xy + vec2(37.,17.) * a.z + u.xy + .5) / 256.).rg;
    return mix(v.r, v.g, u.z);
  }
  float fBm(vec3 p) {
    mat3 spin = mat3(.0,.8,.6, -.8,.36,-.48, -.6,-.48,.64);
    float amp = .45, f = 0.;
    for (int i = 0; i < 7; i++) {
      f += amp * (noise3(p) - .5);
      p = spin * p * 2.09 + vec3(17., 1., 4.);
      amp *= .56;
    }
    return f;
  }

  vec3 stars(vec2 sky, float count, float radius) {
    vec2 cell = sky * count, id = floor(cell);
    id.x = mod(id.x,count);
    vec3 r = fract(id.xyx * vec3(.1031, .1030, .0973));
    r += dot(r, r.yzx + 33.33);
    r = fract((r.xxy + r.yzz) * r.zyx);
    vec2 p = (fract(cell) - (.12 + r.xy * .76)) * (6283. / count);
    float d = dot(p,p);
    float power = pow(r.z, 7.);
    float size = radius * (.62 + .7 * power);
    float flare = exp(-d/(size*size));
    flare += power * (.05 * exp(-d*.12) + smoothstep(.62,.94,radius)
             * .24 * exp(-min(abs(p.x),abs(p.y))*4. - d*.023));
    vec3 tint = mix(vec3(.51,.76,1.), vec3(1.,.84,.61), r.x);
    return tint * power * flare * radius * radius * 2.3;
  }

  vec3 space(vec3 d, vec3 sun) {
    // Turbulent extinction breaks the bright band into backlit dust lanes.
    vec3 p = d * 4.3;
    float warp = fBm(p + 5.);
    float dust = fBm(p * 1.85 + vec3(warp, -warp, warp) * 2.7);
    float wisp = fBm(3.6 * p - vec3(dust, warp, dust) * 2.5);
    float band = d.y + .46 + d.x * .16 + d.z * .105 + .32 * warp;
    float plume = exp(-abs(band - .14*dust)*5.);
    float cloud = plume * (.54 + .9 * dust + .54 * wisp);
    float light = exp(-abs(band + .06 + .16*dust)*17.);
    float ash = smoothstep(-.13,.24, wisp - .45*dust + .07);
    float warmth = smoothstep(.41,1.,dot(d,sun));
    vec3 color = vec3(.021,.043,.072) + vec3(.028,.093,.102)*(.4+warp);
    color += vec3(.015,.313,.293) * cloud;
    color += mix(vec3(.18,.53,.44), vec3(.92,.563,.202), warmth)
             * light * (.36 + 1.35*dust + .55*wisp) * (1.25 - ash);
    color *= .98 - .65 * ash * smoothstep(.16,.53,cloud);
    vec2 uv = vec2(atan(d.x,-d.z), asin(d.y)) / 6.2831853 + .5;
    color += stars(uv, 536., .51) * (.75 + cloud) + stars(uv,116.,.97);
    vec3 moon = normalize(vec3(-.543,-.314,-.802));
    float angle = dot(d,moon);
    float dist = length(cross(d,moon))/.041;
    float pixel = fwidth(dist);
    if (angle > 0. && dist < 1. + pixel) {
      vec3 n = (d * angle - moon) / .041 - d * sqrt(max(0.,1.-dist*dist));
      float crater = .78 + fBm(n*6.) + .48*fBm(n*20.);
      float day = smoothstep(-.27,.41,dot(n,sun) + .18*(crater-.75));
      vec3 disk = vec3(.046,.079,.115)*(.62+.48*crater) + vec3(.9,.76,.58)*crater*day;
      disk += vec3(.34,.59,.65) * pow(dist, 11.) * (.13+day);
      color = mix(disk,color,smoothstep(1.-.55*pixel,1.+.55*pixel,dist));
    }
    return color;
  }

  vec3 world(vec3 n, vec3 d, vec3 sun) {
    // The terrain moves beneath the formation. The light and atmospheric
    // rim stay fixed in the orbital frame as the clouds drift over the sea.
    float arc = time * .0014;
    vec3 surface = n;
    surface.yz = mat2(cos(arc),sin(arc),-sin(arc),cos(arc)) * n.yz;
    vec3 p = surface * 8.;
    float land = fBm(1.37*p) + .36*fBm(p*6.);
    float swirl = fBm(p * 1.7 + 33.);
    vec3 flow = p * vec3(3., 8., 3.) + vec3(swirl,-swirl,swirl) * 3. + vec3(time * .012,0.,0.);
    float banks = fBm(flow) + .1 * swirl;
    float cirrus = fBm(flow*5.1);
    float clouds = smoothstep(-.025,.27,banks+.59*cirrus);
    float sunward = dot(n,sun);
    float day = smoothstep(-.14,.42,sunward);
    vec3 sea = mix(vec3(.024,.083,.14),vec3(.021,.32,.36),smoothstep(-.11,.1,land));
    vec3 globe = mix(sea,vec3(.14,.24,.194)+.26*land,smoothstep(.089,.11,land));
    globe = mix(globe,vec3(.50,.62,.668)+.69*cirrus,clouds);
    globe *= .28 + .72*day;
    // Follow coastlines with clusters of warm lights. Fade high-frequency
    // detail into the haze as the surface approaches a tangent.
    float rim = clamp(1.+dot(n,d),0.,1.);
    float port = smoothstep(.065,.143,land) * (1.-smoothstep(.16,.32,land))
               * smoothstep(.45,.71,noise3(surface*49.)) * (1.-clouds) * (1.-day);
    float city = .16 + smoothstep(.46,.81,noise3(surface*837.)) *
                 (.35 + noise3(surface*1674.) * 1.1);
    globe += vec3(.97,.526,.154)*port*city*(1.-smoothstep(.37,.96,rim));
    return globe + vec3(.065,.29,.374) * rim*rim + vec3(.022,.045,.073);
  }

  void main() {
    vec3 d = normalize(ray);
    vec3 axis = normalize(vec3(-.035,-.965,-.26));
    vec3 sun = normalize(vec3(-.181,-.600,-.779));
    // Intersect the view ray with the planet. The same tangent sets the
    // silhouette, horizon haze and sunrise, including at steep camera angles.
    float h = dot(d,axis);
    const float horizon = .796;
    float limb = horizon - h;
    float sunrise = length(d-sun);
    float lit = exp(-sunrise * 3.5);
    vec3 color;
    if (limb < 0.) {
      float depth = h - sqrt(max(0., h*h - horizon*horizon));
      color = world(normalize(d*depth-axis),d,sun);
    } else {
      color = space(d,sun);
      color += vec3(1.,.528,.212) * (.00096/(sunrise*sunrise+.00045) + .41*exp(-sunrise*5.4));
      color += vec3(1.,.91,.52) * (1.-smoothstep(.011,.013,sunrise));
    }
    float shaft = abs(dot(d,normalize(axis - sun * dot(axis,sun))));
    color += vec3(1.,.57,.17)*exp(-shaft*580. - sunrise*7.)*.62;
    float air = exp(-abs(limb)*42.);
    float edge = exp(-abs(limb)*385.);
    color += mix(vec3(.012,.228,.35),vec3(.92,.38,.13),lit)*air;
    color += mix(vec3(.32,.85,1.),vec3(1.,.94,.73),lit)*edge*.85;
    float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.005837))));
    gl_FragColor = vec4(color + (grain-.5)*.009,1.);
  }`;

export function orbit() {
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, atlas: { value: atmosphere() } },
    extensions: { derivatives: true },
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        // Unproject in camera space. Ignore translation as the ship moves.
        vec2 plane = (position.xy + projectionMatrix[2].xy) /
                     vec2(projectionMatrix[0].x,projectionMatrix[1].y);
        ray = vec3(plane, -1.) * mat3(viewMatrix);
        gl_Position = vec4(position.xy, 1., 1.);
      }`,
    fragmentShader: skyFragment,
  });
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  sky.frustumCulled = false;
  sky.renderOrder = -10000;
  return sky;
}

// All ten wakes share a draw. Each is a closed, tapered tube swept through
// three positions of its own nozzle in the carrier's moving reference frame.
function exhaust(count, side) {
  const shell = new T.SphereGeometry(1, 12, 28);
  const geometry = new T.InstancedBufferGeometry();
  geometry.setIndex(shell.index);
  geometry.setAttribute('position', shell.attributes.position);
  geometry.instanceCount = count;
  const samples = ['nozzle', 'middle', 'endPoint'].map((name) => {
    const attribute = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3);
    attribute.setUsage(T.DynamicDrawUsage);
    geometry.setAttribute(name, attribute);
    return attribute;
  });
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    uniforms: {
      heat: { value: new T.Color(side ? 0xff5120 : 0x32baff) },
      clock: { value: 0 },
    },
    vertexShader: `
      attribute vec3 nozzle, middle, endPoint;
      varying vec3 eye, start, travel, bend;
      varying float phase;
      void main() {
        float t = .5 - .5 * position.y;
        float age = t * 1.1 - .1;
        phase = nozzle.x * 28.;
        // Keep all distances in carrier spans, including on a scaled parent.
        float span = length(modelViewMatrix[0].xyz);
        mat3 rotation = mat3(modelViewMatrix) / span;
        start = (modelViewMatrix * vec4(nozzle,1.)).xyz / span;
        travel = rotation * (endPoint - nozzle);
        bend = rotation * (2. * (endPoint + nozzle - 2. * middle));
        vec3 center = start + age * (travel + (age - 1.) * bend);
        float width = .016 * smoothstep(0.,.05,t);
        vec3 radial = vec3(position.x,-position.z,0.) / max(length(position.xz),.001);
        eye = center + width * (rotation * radial);
        gl_Position = projectionMatrix * vec4(eye * span,1.);
      }`,
    fragmentShader: `
      uniform vec3 heat;
      uniform float clock;
      varying vec3 eye, start, travel, bend;
      varying float phase;
      void main() {
        // Find the nearest point on the curved wake to the viewing ray.
        // The shell only bounds the light. Looking into either end should
        // reveal the luminous core, with no rings around the nozzle.
        vec3 v = normalize(eye);
        vec3 a = cross(v,start), b = cross(v,travel), c = cross(v,bend);
        float t = clamp(-dot(a,b)/max(dot(b,b),1e-6),0.,1.);
        vec3 offset = a + t*(b + (t-1.)*c);
        vec3 tangent = b + (2.*t-1.)*c;
        t = clamp(t-dot(offset,tangent)/max(dot(tangent,tangent),1e-6),0.,1.);
        offset = a + t*(b + (t-1.)*c);
        float d = dot(offset,offset);
        float flame = exp(-t*16.);
        float wave = .94 + .06*sin(phase + t*69. - clock*8.);
        float fade = (1.-t)*(1.-t)*wave;
        float width = .00141 + .0027*flame + .0008*t;
        float haze = exp(-d*42000.) * (.19 + .4*flame);
        float spark = exp(-d/(width*width)) * (.69 + .63*flame);
        float glow = exp(-dot(a,a)*24500.);
        vec3 light = (heat * (haze + spark) + vec3(.91,.97,1.) * flame * spark) * fade;
        gl_FragColor = vec4(light + heat * glow * .68,1.);
      }`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.frustumCulled = false;
  return { mesh, samples };
}

// Share the tactical interceptor buffers without inheriting battle damage or
// including the formation in the inspected hull's triangle count.
export function escort(field, side) {
  const slot = 4 + side;
  const wing = new T.Group();
  const stations = [
    [-0.365, 0.342, 0.013],
    [-0.64, 0.352, 0.083],
    [-0.492, 0.392, -0.152],
    [0.435, 0.255, -0.145],
    [0.55, 0.308, -0.303],
  ];
  const state = new T.InstancedBufferAttribute(new Float32Array(stations.length * 4), 4);
  const ship = new T.Object3D();
  const rig = field.roster[slot];
  ship.scale.setScalar(0.096 / rigSpan(rig, 2));
  const clock = rig.parts[0].mat.userData.clock;
  stations.forEach((_, i) => state.setXYZW(i, i / stations.length, 0, 0, rig.armada ? 0.76 : 0));
  // Every hull material uses the same formation, so upload one set of poses.
  const poses = new T.InstancedBufferAttribute(new Float32Array(stations.length * 16), 16);
  poses.setUsage(T.DynamicDrawUsage);
  field.detail[slot](88).forEach((source, i) => {
    const geometry = new T.BufferGeometry();
    geometry.setIndex(source.index);
    geometry.attributes = { ...source.attributes, surfaceState: state };
    const ships = new T.InstancedMesh(geometry, field.roster[slot].parts[i].mat, stations.length);
    ships.instanceMatrix = poses;
    wing.add(ships);
  });
  const jets = rig.jets;
  const wake = jets?.length ? exhaust(stations.length * jets.length, side) : null;
  if (wake) wing.add(wake.mesh);
  const tip = new T.Vector3();

  // Sample absolute time, including the short history behind each nozzle.
  // Seeking or skipping a frame cannot stretch a trail across the formation.
  wing.fly = (seconds, maneuver) => {
    if (clock) clock.value = seconds * 20;
    for (let i = 0; i < stations.length; i++) {
      const [x, y, z] = stations[i];
      const hand = Math.sign(x);
      for (let k = 0; k < (wake?.samples.length ?? 1); k++) {
        const t = seconds - 0.29 * k;
        const turn = t * 0.77 + i * 1.63;
        const climb = t * 0.91 + i * 1.06;
        ship.position.set(
          x + 0.017 * Math.sin(turn),
          y + 0.015 * Math.sin(climb),
          z + 0.037 * Math.sin(t * 0.52 + hand + i * 0.53) - 0.105 * k,
        );
        ship.rotation.set(
          -0.038 * Math.cos(climb),
          0.036 * Math.cos(turn),
          hand * 0.15 + 0.126 * Math.sin(turn),
          'YXZ',
        );
        maneuver?.(ship, i, t);
        ship.updateMatrix();
        if (!k) ship.matrix.toArray(poses.array, i * 16);
        if (!wake) continue;
        for (let j = 0; j < jets.length; j++) {
          tip.copy(jets[j]).applyMatrix4(ship.matrix);
          wake.samples[k].setXYZ(i * jets.length + j, tip.x, tip.y, tip.z);
        }
      }
    }
    poses.needsUpdate = true;
    if (!wake) return;
    for (const sample of wake.samples) sample.needsUpdate = true;
    wake.mesh.material.uniforms.clock.value = seconds;
  };
  wing.fly(0);
  return wing;
}
