// A missile interception beside Breakwater, then three separate wounds on
// Meridian. Ejecta leave the ship in world space. The torn lips and pressure
// leaks keep following their contact points as the ship banks away.
import { modelSlot } from '../../armada/catalog.js';
import { bayInterceptions } from './beats.js';
import { seeded, smooth } from './workshop.js';

const T = globalThis.THREE;
const { sin, cos, exp, PI, max } = Math;
const events = [
  // debris direction, spread, flash, gas travel, breadth, hot phase
  [1, 0.44, 0.93, 1.13, 0.91, 0.28, 0.17],
  [-0.92, -0.32, 0.43, 0.74, 1.21, 0.33, 0.21],
  [0.24, -0.97, 1.55, 1.22, 0.87, 0.78, 0.41],
  [0.51, 0.93, 0.63, 0.98, 1.03, 0.5, 0.23],
];

// A compression wave moves along the spine. Leave each broken rib
// permanently displaced after its first rebound. Contacts use the same
// displacement as the vertices, including when seeking across impacts.
export function deflection(z, t) {
  function buckle(hit, center, width, depth) {
    const distance = Math.abs(z - center);
    const age = t - bayInterceptions[hit] - distance * 0.68;
    if (age <= 0) return 0;
    const rebound = 0.79 + 0.41 * exp(-age * 2.4) * cos(age * 10 - 1.2);
    return depth * smooth(0, 0.104, age) * rebound * exp(-((distance / width) ** 2));
  }
  return -buckle(1, -0.2, 0.138, 0.049) - buckle(2, 0.04, 0.155, 0.133) - buckle(3, 0.24, 0.151, 0.071);
}

export function woundedCarrier(stage) {
  const rig = stage.field.roster[modelSlot(13, 1)];
  const span = rig.unit.span;
  const hull = new T.Group(), root = new T.Group();
  root.scale.setScalar(1 / span);
  root.position.y = -rig.high * 0.48 / span;
  hull.add(root);
  const state = new T.InstancedBufferAttribute(new Float32Array([0.5, 0, 0, 0.68]), 4);
  const offset = new Float32Array(257), slope = new Float32Array(257);
  const layers = rig.select(Infinity).map((geo, i) => {
    const { mat } = rig.parts[i];
    const skin = mat.clone();
    skin.envMap = stage.probe;
    skin.envMapIntensity = .46;
    skin.onBeforeCompile = mat.onBeforeCompile;
    skin.customProgramCacheKey = () => mat.customProgramCacheKey();
    const view = geo.clone();
    view.setAttribute('surfaceState', state);
    const shell = new T.InstancedMesh(view, skin, 1);
    shell.receiveShadow = true;
    shell.castShadow = !skin.transparent;
    root.add(shell);
    const { position, normal } = view.attributes;
    const { position: rest, normal: axis } = geo.attributes;
    const rib = Uint16Array.from({length: rest.count}, (_, j) =>
      Math.max(0, Math.min(256, Math.round(128 + 256 * rest.getZ(j) / span))));
    return () => {
      // For the shear y' = y + f(z), the inverse-transpose changes
      // only the normal's z component. Keep the welded bevel normals.
      for (let j = 0; j < rest.count; j++) {
        position.setY(j, rest.getY(j) + offset[rib[j]]);
        normal.setZ(j, axis.getZ(j) - axis.getY(j) * slope[rib[j]]);
      }
      position.needsUpdate = normal.needsUpdate = true;
    };
  });
  hull.bend = (t) => {
    rig.parts[0].mat.userData.clock.value = t * 20;
    for (let i = 0; i < offset.length; i++) offset[i] = span * deflection(i / 256 - 0.5, t);
    for (let i = 1; i < offset.length - 1; i++) slope[i] = (offset[i+1] - offset[i-1]) * 128 / span;
    for (const layer of layers) layer();
  };
  return hull;
}

function vapor(stage, random, cold) {
  const geometry = new T.PlaneGeometry(1, 1);
  const count = 60;
  const numbers = Float32Array.from({ length: count * 4 }, random);
  geometry.setAttribute('variation', new T.InstancedBufferAttribute(numbers, 4));
  const mat = new T.ShaderMaterial({
    toneMapped: false,
    transparent: true,
    depthWrite: false,
    uniforms: {
      noiseMap: stage.field.fx.stream.hot.mesh.material.uniforms.turbulence,
      gas: { value: new T.Color(cold ? 0x4ec5ff : 0xff570f) },
      age: { value: 0 },
    },
    vertexShader: `
      varying vec2 v;
      varying vec4 seed; varying float cooling,density;
      attribute vec4 variation;
      void main(){
        v=uv;
        seed=variation; cooling=instanceMatrix[1].y; density=instanceMatrix[2].z;
        vec4 p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
        p.xy+=position.xy*instanceMatrix[0].x;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec2 v;
      varying vec4 seed; varying float cooling,density;
      uniform sampler2D noiseMap;
      uniform vec3 gas;
      uniform float age;
      void main(){
        vec2 p=v-.5;
        vec2 q=.68*p+seed.xy+vec2(age*.09,-age*.18);
        float n=texture2D(noiseMap,q).r;
        n+=.52*(texture2D(noiseMap,2.7*q+vec2(.14*n,age*.12)).r-.5);
        float body=.43-length(p)+.52*(n-.5);
        float alpha=smoothstep(.012,.265,body);
        float heat=body*1.73+seed.z*.39+.26*n-cooling;
        vec3 ash=mix(vec3(.006,.01,.016),vec3(.19,.20,.22),smoothstep(.22,.88,n));
        vec3 c=mix(ash,gas,smoothstep(.04,.61,heat));
        c=mix(c,vec3(1.62,1.18,.86),smoothstep(.65,1.01,heat));
        gl_FragColor=vec4(c,alpha*density*(.46+.32*seed.w)*(1.-smoothstep(1.14,2.15,cooling)));
      }`,
  });
  const cloud = new T.InstancedMesh(geometry, mat, count);
  cloud.renderOrder = 4;
  cloud.frustumCulled = false;
  return cloud;
}

function rupture(random) {
  const g = new T.Group(),
    points = [],
    faces = [];
  // The three diagonal rents are the signature Sen recognizes under the ice.
  for (let j = 0; j <= 20; j++) {
    const u = j / 20 - 0.5;
    const w = (0.02 + random() * 0.053) * (1 - 2 * Math.abs(u));
    const z = random() * 0.016,
      x = 0.026 * random() - 0.087 * u;
    points.push(x - w, u * 0.311, z, x + w, u * 0.311, z + 0.01);
    if (j) faces.push(2 * j - 2, 2 * j - 1, 2 * j, 2 * j, 2 * j - 1, 2 * j + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(faces);
  const char = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0x0d090b, side: T.DoubleSide }));
  char.scale.set(2.5, 1.17, 1);
  g.add(char);
  const hot = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xff841c, side: T.DoubleSide, toneMapped: false }));
  hot.position.z = 0.022;
  g.add(hot);
  g.cool = (age) => {
    hot.scale.x = 0.36 + 0.49 * exp(-age * 3);
    hot.material.color.setRGB(1.7, 0.25 + 0.56 * exp(-age * 4), 0.036).multiplyScalar(0.72 + exp(-age * 0.85));
  };
  return g;
}

export function hitEffect(stage, index) {
  const random = seeded(853 + index * 661);
  const [ax, ay, spread, power, travel, width, burn] = events[index];
  const root = new T.Group(),
    cold = index === 1;
  const spray = vapor(stage, random, cold);
  const flash = stage.lamp(root, 0, 0, 0.065, false, 1);
  flash.material.color.setHex(cold ? 0xacffff : 0xffc16f);
  flash.renderOrder = 8;
  const wake = stage.lamp(root, 0, 0, 0.092, true, 1);
  wake.material.color.setHex(cold ? 0x62ccff : 0xff632b);
  wake.renderOrder = 7;
  const breach = rupture(random);
  root.add(breach, spray);
  const sectors = Array.from({ length: spray.count }, (_, i) => {
    const cross = (random() - 0.5) * spread;
    return {
      speed: random() * 0.84 + 0.16,
      cross,
      depth: random() * 0.36,
      delay: i < 34 ? random() * 0.08 : random() * 0.45,
      size: random() * 0.76 + 0.49,
    };
  });
  const chips = new T.InstancedMesh(
    new T.TetrahedronGeometry(1),
    new T.MeshStandardMaterial({
      color: 0x503c2d,
      roughness: 0.41,
      metalness: 0.67,
      envMap: stage.probe,
      emissive: cold ? 0x5fabcc : 0xff5615,
    }),
    30,
  );
  chips.frustumCulled = false;
  root.add(chips);
  const sparks = Array.from({ length: index === 0 ? 226 : 124 }, (_, i) => {
    const angle = Math.atan2(ay, ax) + (random() - 0.5) * spread * (i % 4 ? 1.3 : 4.1);
    const speed = (i < chips.count ? 1.53 : 6.4) * (0.2 + 0.94 * random());
    return {
      v: new T.Vector3(cos(angle) * speed, sin(angle) * speed, random() * 1.55 + 0.22),
      life: 0.23 + random() * 0.57,
      size: 0.008 + random() * 0.044,
      spin: random() * 23 - 12,
      // The rail tears lengthwise. The last sparks leave the falling
      // shutter well after the first burst has cleared the contact.
      delay: random() * (index === 0 && i % 3 === 0 ? 0.26 : 0.045),
    };
  });
  const lines = new T.BufferGeometry();
  const trails = new T.BufferAttribute(new Float32Array(sparks.length * 6), 3);
  const colors = new T.BufferAttribute(new Float32Array(sparks.length * 6), 3);
  lines.setAttribute('position', trails);
  lines.setAttribute('color', colors);
  const shower = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: T.AdditiveBlending,
    }),
  );
  shower.renderOrder = 9;
  shower.frustumCulled = false;
  root.add(shower);
  // The cinema releases mesh and point buffers. Tie the line batch to
  // its companion mesh so retiring the shot releases the streaks too.
  chips.geometry.addEventListener('dispose', () => {
    lines.dispose();
    shower.material.dispose();
  });
  const pose = new T.Object3D();
  const whiteHot = new T.Color(cold ? 0xdffbff : 0xffe6b6);
  root.detonate = (age, anchor, rotation, bounce) => {
    const aftershock = index === 3 ? exp(-22 * Math.abs(age - 0.2)) : 0;
    const flare = power * (exp(-age * 11) + 0.61 * aftershock);
    flash.position.copy(anchor);
    flash.position.z += 0.084;
    flash.scale.setScalar(2.3 * power + 1.1 * aftershock);
    flash.material.opacity = flare * 1.63;
    wake.position.copy(flash.position);
    wake.material.opacity = (0.72 + 0.19 * sin(31 * age)) * exp(-0.32 * age);
    wake.scale.setScalar(0.95 + aftershock);
    breach.position.copy(anchor);
    breach.quaternion.copy(rotation);
    breach.cool(age);
    breach.scale.setScalar((index === 1 ? 0.71 : index === 2 ? 1.14 : 0.94) * (0.48 + 0.52 * smooth(0, 0.14, age)));

    // Thrust from the puncture outlives the flash. The brief bow
    // flare comes from a second pocket igniting along the fracture.
    const pulse = age / burn;
    // The most recent blast owns the point light. Its centre travels with
    // the hot gas, raking the turning armour after the white flash clears.
    const spread = travel * 0.43 * (1 - exp(-age * 7));
    bounce.position.copy(root.position).add(anchor);
    bounce.position.x += ax * spread;
    bounce.position.y += ay * spread;
    bounce.position.z += 0.55 + 0.26 * spread;
    bounce.color.setHex(cold ? 0x328fff : 0xff5616).lerp(whiteHot, 0.8 * exp(-age * 13) + 0.44 * aftershock);
    const flicker = 0.91 + 0.13 * cos(39 * age) + 0.09 * sin(25 * age);
    bounce.intensity = 8 * flare + 11 * power * flicker * (exp(-1.32 * pulse) + 0.43 * aftershock);

    spray.material.uniforms.age.value = 0.63 * pulse - 0.41 * aftershock;
    spray.visible = index !== 0 || pulse < 3.4;
    if (spray.visible) {
      pose.rotation.set(0, 0, 0);
      for (const [i, s] of sectors.entries()) {
        const leak = index !== 0 && i >= 34;
        const elapsed = max(0, age - s.delay);
        const u = leak ? elapsed % 0.73 : elapsed;
        const dist = travel * s.speed * (leak ? u * 1.79 : 1 - exp(-u * 8));
        const cross = dist * s.cross * (leak ? 0.34 : 1);
        pose.position.copy(anchor).multiplyScalar(leak ? 1 : 1 - smooth(0, 0.65, u));
        pose.position.x += ax * dist - ay * cross;
        pose.position.y += ay * dist + ax * cross;
        pose.position.z += 0.08 + u * (0.22 + s.depth);
        const cooling = leak ? 0.45 + 2.3 * u + 0.17 * age : 0.63 * pulse - 0.41 * aftershock;
        const radius = width * s.size * (1 - exp(-32 * u)) * (1 + u * 0.68);
        pose.scale.set(
          leak ? radius * (0.48 + 0.43 * u) : radius,
          cooling,
          leak ? 0.23 : 1 - 0.67 * smooth(0.65, 1.32, cooling),
        );
        pose.updateMatrix();
        spray.setMatrixAt(i, pose.matrix);
      }
      spray.instanceMatrix.needsUpdate = true;
    }
    const fade = 1 - smooth(0.53, 1.67, age);
    chips.visible = fade > 0;
    chips.material.emissiveIntensity = 2.4 * exp(-age * 5);
    let live = 0;
    for (const [i, s] of sparks.entries()) {
      const u = age - s.delay;
      if (i < chips.count && fade > 0) {
        pose.position.copy(s.v).multiplyScalar(max(0, u));
        pose.rotation.set(s.spin * u, 0.7 * s.spin * u, 0.79 * s.spin);
        const r = s.size * fade;
        pose.scale.set(r * 1.7, r * 0.28, r * 0.57);
        pose.updateMatrix();
        chips.setMatrixAt(i, pose.matrix);
      }
      if (i < chips.count || u <= 0 || u > s.life) continue;
      const v = s.v,
        f = 1 - u / s.life;
      const trail = max(0, u - 0.039 * f);
      // Transport each streak to its release point on the moving hull.
      const carry = index === 0 ? s.delay / age : 0;
      const x = anchor.x * carry, y = anchor.y * carry, z = anchor.z * carry + 0.023;
      trails.setXYZ(live, x + v.x * trail, y + v.y * trail, z + v.z * trail);
      colors.setXYZ(live++, 0, 0, 0);
      trails.setXYZ(live, x + v.x * u, y + v.y * u, z + v.z * u);
      colors.setXYZ(live++, 1.4 * f, (0.48 + s.life) * f, (cold ? 1.5 : 0.31) * f);
    }
    chips.instanceMatrix.needsUpdate = true;
    lines.setDrawRange(0, live);
    colors.needsUpdate = trails.needsUpdate = true;
    return flare;
  };
  return root;
}

// Ignition leaves a fan of hot propellant in the well. Keep the flash
// short and let grey vapour vent from the rolling deck behind the missile.
export function blowback(stage, index) {
  const root = new T.Group(),
    random = seeded(518 + index);
  const cloud = vapor(stage, random, false);
  root.add(cloud);
  const glow = stage.lamp(root, 0, 0.04, 0, true, 1);
  glow.material.color.setHex(0xff9a46);
  glow.renderOrder = 8;
  const puff = new T.Matrix4();
  const samples = Array.from({ length: cloud.count }, () => [random(), random(), random()]);
  root.fire = (age) => {
    const heat = exp(-age * 14);
    glow.material.opacity = heat * 2.6;
    glow.scale.setScalar(1.23 + heat * 1.4);
    cloud.material.uniforms.age.value = age;
    samples.forEach(([x, y, z], i) => {
      const r = 0.06 + 0.41 * (1 - exp(-age * 8)) * (y + 0.33);
      puff.makeScale(r, age * (2.36 + y), 1);
      puff.setPosition((x - 0.5) * (0.11 + age), 0.04 + age * (0.21 + 0.59 * y), (z - 0.5) * (0.11 + age));
      cloud.setMatrixAt(i, puff);
    });
    cloud.instanceMatrix.needsUpdate = true;
  };
  return root;
}
