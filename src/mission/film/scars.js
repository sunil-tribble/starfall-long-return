// Sustained hull damage for the surviving frigate. The impact system owns the
// first flash. This keeps the consequence in frame after the blast passes.
const T = globalThis.THREE;
const { PI, sin, cos, exp, max, min } = Math;

const clamp = (value, low = 0, high = 1) => min(high, max(low, value));

function random(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

function firePoints(count, seed) {
  const rnd = random(seed);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const a = rnd() * PI * 2;
    const r = 0.02 + 0.29 * Math.sqrt(rnd());
    positions.set([cos(a) * r, sin(a) * r, 0.02 + rnd() * 0.035], i * 3);
    seeds.set([rnd(), rnd(), rnd(), 0.43 + rnd() * 0.57], i * 4);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('seed', new T.BufferAttribute(seeds, 4));
  const material = new T.ShaderMaterial({
    uniforms: { age: { value: 0 }, hot: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader: `
      attribute vec4 seed; uniform float age,hot; varying float vHeat,vLife;
      void main(){
        float start=seed.x*.37;
        // The secondary leaks last into the recovery shot. Their oxygen-rich
        // tips die first while the deeper fuel fire keeps breathing.
        float t=max(0.,age-start),life=seed.w*(2.2+seed.y*4.2);
        float rise=t*(.24+.58*seed.y)-t*t*.078;
        vec3 p=position;
        p.x+=sin(t*(7.+seed.z*9.)+seed.y*31.)*(.018+.06*t)*(seed.x-.5);
        p.y+=rise;
        p.z+=.06+.17*t*(.25+seed.z);
        vLife=clamp(1.-t/life,0.,1.);
        vHeat=hot*exp(-t*(.38+seed.z*.62));
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((14.+48.*seed.y)*vLife/max(.08,-eye.z),1.,48.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying float vHeat,vLife;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);
        float body=exp(-d*4.7),rim=exp(-abs(length(p)-.72)*12.);
        vec3 c=mix(vec3(.39,.018,.003),vec3(1.,.38,.06),vHeat);
        c=mix(c,vec3(1.,.88,.57),pow(vHeat,3.)*body);
        gl_FragColor=vec4(c,(body*.74+rim*.17)*vLife);
      }`,
  });
  return new T.Points(geo, material);
}

function smokePoints(count, seed) {
  const rnd = random(seed);
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const a = rnd() * PI * 2;
    const r = 0.06 + Math.sqrt(rnd()) * 0.28;
    positions.set([cos(a) * r, sin(a) * r, 0.012 + rnd() * 0.028], i * 3);
    seeds.set([rnd(), rnd(), rnd(), 0.58 + rnd() * 0.42], i * 4);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  geo.setAttribute('seed', new T.BufferAttribute(seeds, 4));
  const material = new T.ShaderMaterial({
    uniforms: { age: { value: 0 }, density: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.NormalBlending,
    vertexShader: `
      attribute vec4 seed;uniform float age,density;varying float vLife,vShade;
      void main(){
        float start=.23+seed.x*1.1,t=max(0.,age-start),life=seed.w*5.2;
        vec3 p=position;
        p.x+=sin(seed.y*31.+t*(.8+seed.z*1.3))*(.08+.07*t)+(.5-seed.x)*.05*t;
        p.y+=t*(.17+.24*seed.y)+t*t*.019;
        p.z+=.11+t*(.055+.12*seed.z);
        vLife=clamp(1.-t/life,0.,1.);vShade=seed.z;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_PointSize=clamp((44.+109.*seed.y)*(1.+t*.24)/max(.08,-eye.z),1.,196.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      uniform float density;varying float vLife,vShade;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p),soft=exp(-d*2.8);
        float torn=.75+.25*sin(p.x*13.+p.y*17.+vShade*19.);
        vec3 c=mix(vec3(.025,.032,.039),vec3(.13,.15,.16),vShade);
        gl_FragColor=vec4(c,soft*torn*vLife*vLife*.34*density);
      }`,
  });
  return new T.Points(geo, material);
}

function arc(root) {
  const positions = new Float32Array(3 * 12 * 2 * 3);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3));
  const material = new T.LineBasicMaterial({
    color: 0xffbd69,
    transparent: true,
    opacity: 0,
    blending: T.AdditiveBlending,
    toneMapped: false,
  });
  const line = new T.LineSegments(geo, material);
  line.renderOrder = 8;
  root.add(line);
  const update = (age) => {
    const visible = age < 3.8 && Math.sin(age * 15.4) > 0.14;
    line.visible = visible;
    if (!visible) return;
    const p = geo.attributes.position;
    let n = 0;
    for (let strand = 0; strand < 3; strand++) {
      const a = strand * 2.07 + age * 1.9;
      let lastX = cos(a) * 0.055,
        lastY = sin(a) * 0.055;
      for (let i = 1; i <= 12; i++) {
        const u = i / 12;
        const x = cos(a) * (0.055 + 0.31 * u) + sin(age * 53 + i * 8.1) * 0.027 * (1 - u);
        const y = sin(a) * (0.055 + 0.31 * u) + cos(age * 47 + i * 7.3) * 0.027 * (1 - u);
        p.setXYZ(n++, lastX, lastY, 0.19 + 0.035 * u);
        p.setXYZ(n++, x, y, 0.19 + 0.035 * u);
        lastX = x;
        lastY = y;
      }
    }
    p.needsUpdate = true;
    material.opacity = 0.09 + 0.72 * exp(-age * 0.82);
  };
  return update;
}

function craterGeometry() {
  // A concave, off-round patch is visibly a depression in the hull. The edge
  // is intentionally uneven so it cannot read as a decal or target mark.
  const rnd = random(0x4f3d),
    points = [[0, 0, -0.019]],
    rings = 19;
  for (let i = 0; i < rings; i++) {
    const a = (i * PI * 2) / rings,
      r = 0.21 + rnd() * 0.16;
    points.push([
      cos(a) * r * (1.1 + 0.12 * sin(a * 3)),
      sin(a) * r * (0.67 + 0.13 * cos(a * 2)),
      0.017 + rnd() * 0.023,
    ]);
  }
  const geo = new T.BufferGeometry(),
    index = [];
  geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3));
  for (let i = 0; i < rings; i++) index.push(0, i + 1, ((i + 1) % rings) + 1);
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

// Position it at impact + (0, 0, 0.16) on the camera-facing hull. `burn`
// accepts the same world-clock age as the initial explosion and does not
// change the ship transform, so a long drifting shot retains the wound.
export function scar(stage) {
  const root = new T.Group();
  root.name = 'surviving frigate — punctured armor and sustained fire';
  root.visible = false;
  const burnt = new T.MeshStandardMaterial({
    color: 0x111419,
    roughness: 0.62,
    metalness: 0.76,
    envMap: stage.probe,
    envMapIntensity: 0.32,
  });
  const hot = new T.MeshStandardMaterial({
    color: 0x6e2515,
    emissive: 0xff3d0c,
    emissiveIntensity: 0,
    roughness: 0.35,
    metalness: 0.82,
    envMap: stage.probe,
    envMapIntensity: 0.44,
  });

  // The wound has a concave steel patch and an uneven fractured lip. It stays
  // dark in the recovery shot, rather than becoming a bright circular decal.
  const crater = new T.Group();
  root.add(crater);
  const dent = new T.Mesh(craterGeometry(), burnt);
  dent.position.z = 0.015;
  crater.add(dent);
  const fracture = random(0xb647);
  for (let i = 0; i < 13; i++) {
    const a = -1.86 + fracture() * 4.1;
    const reach = 0.08 + fracture() * 0.31;
    const plate = new T.Mesh(
      new T.BoxGeometry(0.07 + fracture() * 0.11, 0.018 + fracture() * 0.032, 0.018),
      i % 5 ? burnt : hot,
    );
    plate.position.set(cos(a) * reach, sin(a) * reach * 0.62, 0.032 + fracture() * 0.038);
    plate.rotation.set(0.13 * (fracture() - 0.5), 0.33 * (fracture() - 0.5), a + PI / 2 + 0.65 * (fracture() - 0.5));
    crater.add(plate);
  }
  for (let i = 0; i < 5; i++) {
    const x = -0.18 + i * 0.09,
      y = -0.08 + 0.07 * sin(i * 3.4);
    const curve = new T.CatmullRomCurve3([
      new T.Vector3(x, y, 0.056),
      new T.Vector3(x + 0.025 * sin(i * 7), y + 0.065, 0.063),
      new T.Vector3(x + 0.07 * cos(i * 5), y + 0.14 + 0.026 * cos(i), 0.058),
    ]);
    const seam = new T.Mesh(new T.TubeGeometry(curve, 12, 0.006 + 0.002 * (i % 2), 6, false), hot);
    crater.add(seam);
  }

  const fire = firePoints(74, 0x6295);
  fire.renderOrder = 7;
  root.add(fire);
  const smoke = smokePoints(48, 0x9da1);
  smoke.renderOrder = 5;
  root.add(smoke);
  // Mesh cinders remain legible on an HDR hull after the point-based flame
  // has thinned out. One instanced draw carries the whole persistent leak.
  const cinderRandom = random(0x23aa);
  const cinders = Array.from({ length: 148 }, () => {
    const a = cinderRandom() * PI * 2;
    return [
      cos(a) * (0.07 + cinderRandom() * 0.24),
      sin(a) * (0.04 + cinderRandom() * 0.18),
      0.2 + cinderRandom() * 0.8,
      cinderRandom(),
      cinderRandom(),
    ];
  });
  const cinderMaterial = new T.MeshStandardMaterial({
    color: 0xff5d17,
    emissive: 0xff3510,
    emissiveIntensity: 0,
    metalness: 0.22,
    roughness: 0.28,
  });
  const cinderBatch = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), cinderMaterial, cinders.length);
  cinderBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  cinderBatch.frustumCulled = false;
  root.add(cinderBatch);
  const cinderPose = new T.Object3D();
  const updateArc = arc(root);
  const leakLight = new T.PointLight(0xff5321, 0, 3.8, 2);
  leakLight.position.set(0, 0.06, 0.44);
  root.add(leakLight);

  root.burn = (age) => {
    const visible = age >= 0 && age <= 10;
    root.visible = visible;
    if (!visible) return root;
    const early = exp(-age * 0.74);
    const coals = exp(-max(0, age - 2.1) * 0.17);
    const heat = 0.13 + 2.74 * early + 0.5 * coals;
    hot.emissiveIntensity = heat;
    const rattle = exp(-age * 2.6);
    crater.rotation.z = 0.008 * sin(age * 43) * rattle;
    crater.position.z = 0.011 + 0.007 * sin(age * 27) * rattle;
    fire.material.uniforms.age.value = age;
    fire.material.uniforms.hot.value = 0.28 + 0.72 * early;
    smoke.material.uniforms.age.value = age;
    smoke.material.uniforms.density.value = 0.43 + 0.57 * clamp(age / 0.8) * coals;
    cinderMaterial.emissiveIntensity = 0.16 + 3.1 * early + 0.33 * coals;
    let cinderCount = 0;
    for (const [x, y, z, phase, size] of cinders) {
      const life = 1 - clamp((age - phase * 0.48) / (2.9 + size * 4.8));
      if (life <= 0.01) continue;
      const t = max(0, age - phase * 0.48);
      cinderPose.position.set(x * (1 + t * 1.3), y + t * (0.15 + size * 0.27), 0.13 + z * t * 0.48);
      cinderPose.rotation.set(t * (7 + phase * 11), t * (5 + size * 13), phase * PI * 2 + t * 3);
      const radius = (0.001 + 0.004 * size) * life;
      cinderPose.scale.set(radius, radius * (1 + phase * 3), radius * 0.73);
      cinderPose.updateMatrix();
      cinderBatch.setMatrixAt(cinderCount++, cinderPose.matrix);
    }
    cinderBatch.count = cinderCount;
    cinderBatch.instanceMatrix.needsUpdate = true;
    updateArc(age);
    leakLight.intensity = 3.6 * early + 0.34 * coals;
    leakLight.distance = 2.8 + 1.5 * early;
    return root;
  };
  return root;
}
