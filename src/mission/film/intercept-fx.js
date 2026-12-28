// A single close-range interception is allowed to be denser than the field
// battle effects.  It stays bounded, though: all debris is instance-drawn and
// the blast is built from lit volume, expanding gas and physical fragments.
import { seeded } from './workshop.js';

const T = globalThis.THREE;
const { PI, sin, cos, exp, max, min } = Math;

const clamp = (value, low = 0, high = 1) => min(high, max(low, value));
const easeOut = (value) => 1 - (1 - clamp(value)) ** 3;

function additive(color, opacity = 1) {
  return new T.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    side: T.DoubleSide,
  });
}

function hotMaterial(color, roughness = 0.42) {
  return new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0,
    metalness: 0.76,
    roughness,
    envMapIntensity: 0.38,
  });
}

// The debris is deterministic. A retake at the same edit frame must show the
// same plate distribution, or a camera cut makes the physical hit feel fake.
function fragments(count, seed, kind) {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, index) => {
    const angle = random() * PI * 2;
    const spread = 0.13 + 0.87 * random() ** 0.57;
    return {
      index,
      x: cos(angle) * spread * (0.39 + random() * 0.48),
      y: 0.32 + sin(angle) * spread * (0.25 + random() * 0.62),
      z: 0.33 + random() * 0.94,
      drift: 0.2 + random() * 1.13,
      roll: random() * PI * 2,
      spin: (random() - 0.5) * (kind === 'plate' ? 16 : 27),
      size: (kind === 'plate' ? 0.024 : 0.0045) * (0.43 + random() ** 2.2),
      life: 0.67 + random() * 0.33,
      color: random(),
    };
  });
}

function fireMaterial(color, phase) {
  // March the local ellipsoid from the visible shell to its back wall.
  // Plumes expand and cool in place so particles can pass through the cloud.
  return new T.ShaderMaterial({
    uniforms: {
      age: { value: 0 },
      tint: { value: new T.Color(color) },
      phase: { value: phase },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 surface,ray;
      void main(){
        surface = position;
        vec4 view = modelViewMatrix * vec4(position,1.);
        ray = view.xyz * normalMatrix;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      uniform float age,phase;
      uniform vec3 tint;
      varying vec3 surface,ray;
      float hash(vec3 p) {
        p = fract(p * .1031);
        p += dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float noise(vec3 p) {
        vec3 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        vec3 x=vec3(1,0,0),y=x.zxy,z=x.yzx;
        vec4 n=mix(vec4(hash(i),hash(i+y),hash(i+z),hash(i+y+z)),
                   vec4(hash(i+x),hash(i+x+y),hash(i+x+z),hash(i+x+y+z)),f.x);
        return mix(mix(n.x,n.y,f.y),mix(n.z,n.w,f.y),f.z);
      }
      void main(){
        vec3 d=normalize(ray);
        float stepSize=max(0.,-2.*dot(surface,d))/16.;
        vec3 p=surface+d*stepSize*.5;
        vec3 drift=vec3(phase*32.+age*.23,-age*.83,phase*11.-age*.49);
        vec4 sum=vec4(0.);
        for(int i=0;i<16;i++){
          vec3 q=p*3.3+drift;
          float f=noise(q)*.58+noise(q*2.4+phase)*.28+noise(q*5.3)*.14;
          float cloud=1.-length(p)+1.48*(f-.52);
          float a=smoothstep(.14,.54,cloud)*stepSize*4.6;
          float temp=cloud*.49+f*1.63-.41-age*.79;
          vec3 c=mix(vec3(.046,.036,.034),tint,smoothstep(.14,.69,temp));
          c=mix(c,vec3(1.68,1.06,.51),smoothstep(.67,1.22,temp));
          sum+=vec4(c,1.)*a*(1.-sum.a);
          p+=d*stepSize;
          if(sum.a>.98)break;
        }
        gl_FragColor=vec4(sum.rgb/max(.001,sum.a),sum.a*(1.-smoothstep(.72,2.3,age)));
      }`,
  });
}

export function interceptFx(stage) {
  const root = new T.Group();
  root.name = 'interceptor strike — thermal bloom and armor debris';
  root.visible = false;

  const coreGlow = additive(0xffdf9f),
    sparkGlow = additive(0xffc56b, 0.92);
  const soot = new T.MeshStandardMaterial({
    color: 0x151819,
    metalness: 0.78,
    roughness: 0.56,
    envMap: stage.probe,
    envMapIntensity: 0.28,
  });
  const heat = hotMaterial(0xe35724),
    molten = hotMaterial(0xffa350, 0.27);

  const scar = new T.Group();
  root.add(scar);
  const carbon = new T.Mesh(new T.CircleGeometry(0.48, 48), soot);
  carbon.rotation.x = PI / 2;
  carbon.position.set(0, -0.01, -0.025);
  carbon.scale.set(1.42, 0.76, 1);
  scar.add(carbon);
  for (let i = 0; i < 10; i++) {
    const a = (i * PI * 2) / 10 + 0.16 * sin(i * 4.7);
    const plate = new T.Mesh(new T.BoxGeometry(0.14, 0.019, 0.065), i & 1 ? soot : heat);
    plate.position.set(cos(a) * 0.43, 0.007, sin(a) * 0.3);
    plate.rotation.set(0.07 * sin(i), a + PI / 2, 0.14 * cos(i * 3));
    scar.add(plate);
  }

  const blast = new T.Group();
  root.add(blast);
  const smoothVolume = new T.SphereGeometry(1, 48, 28);
  const core = new T.Mesh(new T.SphereGeometry(1, 44, 26), coreGlow);
  const volume = new T.Mesh(smoothVolume, fireMaterial(0xff3515, 0.17));
  const lobeA = new T.Mesh(smoothVolume, fireMaterial(0xff731c, 0.61));
  const lobeB = new T.Mesh(smoothVolume, fireMaterial(0xff9c35, 0.93));
  for (const mesh of [core, volume, lobeA, lobeB]) {
    mesh.renderOrder = 6;
    blast.add(mesh);
  }
  core.position.set(0, 0.025, 0.26);
  volume.position.set(0, 0.07, 0.18);
  const light = new T.PointLight(0xff6b27, 0, 5.7, 2);
  light.position.set(0, 0.32, 0.78);
  root.add(light);

  const pose = new T.Object3D();
  const plates = fragments(60, 0x7a1f, 'plate');
  const plateBatch = new T.InstancedMesh(new T.BoxGeometry(1, 0.22, 0.63), soot, plates.length);
  plateBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  plateBatch.frustumCulled = false;
  plateBatch.castShadow = true;
  root.add(plateBatch);

  const embers = fragments(320, 0xac91, 'ember');
  const emberBatch = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), molten, embers.length);
  emberBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  emberBatch.frustumCulled = false;
  root.add(emberBatch);

  const streaks = fragments(148, 0x1043, 'ember');
  const streakBatch = new T.InstancedMesh(new T.CylinderGeometry(0.38, 1, 1, 7, 1, true), sparkGlow, streaks.length);
  streakBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  streakBatch.frustumCulled = false;
  streakBatch.renderOrder = 7;
  root.add(streakBatch);
  const up = new T.Vector3(0, 1, 0),
    direction = new T.Vector3();

  function placePlate(spec, age) {
    const speed = spec.drift * (0.21 + 0.84 * spec.life);
    pose.position.set(spec.x * age * (1.13 + speed), 0.03 + spec.y * age * 1.65, 0.08 + spec.z * age * 1.23);
    pose.rotation.set(spec.roll + spec.spin * age, 0.7 * spec.spin * age, 0.39 * spec.spin * age);
    pose.scale.set(spec.size * 7.6, spec.size * 2.4, spec.size * 5.1 * (0.65 + speed));
    pose.updateMatrix();
  }

  function placeEmber(spec, age, streak = false) {
    const burn = clamp(1 - age / (1.02 + 2.24 * spec.life));
    const advance = age * (0.4 + spec.drift * 1.34);
    const x = spec.x * advance * 1.58;
    const y = spec.y * advance * 1.63;
    const z = 0.18 + spec.z * advance * 1.76;
    pose.position.set(x, y, z);
    if (streak) {
      direction.set(spec.x * 1.58, spec.y * 1.63, spec.z * 1.76).normalize();
      pose.quaternion.setFromUnitVectors(up, direction);
      pose.scale.set(spec.size * (2.7 + 4.2 * burn), spec.size * (15 + 33 * burn), spec.size * (2.7 + 4.2 * burn));
    } else {
      pose.rotation.set(spec.roll + age * spec.spin, age * spec.spin * 0.61, -age * spec.spin * 0.36);
      pose.scale.setScalar(spec.size * (1.3 + 3.7 * burn));
    }
    pose.updateMatrix();
    return burn;
  }

  function hit(age) {
    const visible = age >= -0.035 && age <= 4;
    root.visible = visible;
    if (!visible) return root;
    const t = max(0, age);
    const flash = exp(-t * 8.8);
    const rush = easeOut(t / 0.34);
    const burn = exp(-t * 1.15);
    const after = exp(-max(0, t - 0.62) * 0.61);
    const pulse = 0.62 + 0.38 * sin(t * 31) * exp(-t * 4.8);
    carbon.visible = t > 0.038;
    scar.rotation.z = t * 0.03;
    core.visible = t < 0.92;
    core.scale.setScalar(0.08 + 0.57 * rush + 0.17 * flash);
    core.material.opacity = clamp(1.28 * flash + 0.17 * burn);
    blast.visible = t < 2.3;
    lobeA.position.set(-0.13 - 0.72 * rush, 0.11 + t * 0.53, 0.25 + t * 0.17);
    lobeB.position.set(0.16 + 0.31 * rush, 0.18 + t * 0.23, 0.31 + t * 0.67);
    volume.scale.set(0.16 + 1.26 * rush, 0.1 + 0.94 * rush, 0.13 + 1.22 * rush);
    volume.rotation.set(t * 0.26, t * 0.33, -t * 0.28);
    volume.material.uniforms.age.value = t;
    lobeA.scale.set(0.08 + 1.13 * rush, 0.07 + 0.69 * rush, 0.08 + 1.33 * rush);
    lobeA.rotation.set(-t * 0.43, 0.7 + t * 0.41, 0.31 + t * 0.32);
    lobeA.material.uniforms.age.value = t + 0.071;
    lobeB.scale.set(0.06 + 0.96 * rush, 0.05 + 0.82 * rush, 0.08 + 1.06 * rush);
    lobeB.rotation.set(0.44 + t * 0.47, -0.63 - t * 0.29, -0.37 + t * 0.39);
    lobeB.material.uniforms.age.value = t + 0.13;
    light.intensity = 17 * flash + 3.9 * burn + 0.75 * after;
    light.distance = 2.7 + 5.2 * rush;
    heat.emissiveIntensity = 0.36 + 3.2 * burn;
    molten.emissiveIntensity = 0.6 + 8.1 * flash + 2.4 * burn;

    let plateCount = 0;
    for (const spec of plates) {
      if (t > 2.35 * spec.life) continue;
      placePlate(spec, t);
      plateBatch.setMatrixAt(plateCount++, pose.matrix);
    }
    plateBatch.count = plateCount;
    plateBatch.instanceMatrix.needsUpdate = true;
    let emberCount = 0;
    for (const spec of embers) {
      if (t > 2.4 * spec.life) continue;
      const life = placeEmber(spec, t);
      if (life < 0.015) continue;
      emberBatch.setMatrixAt(emberCount++, pose.matrix);
    }
    emberBatch.count = emberCount;
    emberBatch.instanceMatrix.needsUpdate = true;
    let streakCount = 0;
    for (const spec of streaks) {
      if (t > 0.93 * spec.life) continue;
      const life = placeEmber(spec, t, true);
      if (life < 0.03) continue;
      streakBatch.setMatrixAt(streakCount++, pose.matrix);
    }
    streakBatch.count = streakCount;
    streakBatch.instanceMatrix.needsUpdate = true;
    sparkGlow.opacity = 0.12 + 0.68 * exp(-t * 2.7);
    // A small high-frequency imbalance makes the hull react to impact while
    // preserving a stable silhouette for the camera and rack focus.
    blast.position.set(0.012 * pulse * exp(-t * 3.2), 0.007 * sin(t * 47) * flash, 0);
    return root;
  }

  root.hit = hit;
  return root;
}
