import { cadence } from './beats.js';
import {
  parts,
  mount,
  label,
  hands,
  tau,
  seeded,
  smooth,
  ink,
  steel,
  iron,
  silver,
  cream,
  clay,
  brass,
  orange,
  indigo,
  red,
  teal,
  gold,
  cyan,
  signal,
} from './workshop.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;

export function lowWater(stage) {
  const root = new T.Group(),
    b = parts(stage),
    rnd = seeded(419);
  // Barnacle bands and old water marks descend the exposed piles.
  for (let i = 0; i < 11; i++) {
    const x = i === 0 ? 0 : (i % 2 ? 1 : -1) * (4 + (i + 1) * 3.1),
      h = i ? 22 + rnd() * 5 : 24,
      z = i ? -7 - rnd() * 15 : 0;
    b.block(iron, x, h - 0.61, z, 8.89, 0.88, 7.64);
    b.block(0x94604a, x, h - 0.11, z, 8.83, 0.198, 7.78);
    for (const k of hands) {
      for (const j of hands) {
        const u = x + k * 3.43,
          v = z + j * 2.83;
        b.tube(0x644137, u, h * 0.41, v, 0.639, h * 1.21, 0.414, undefined, 13);
        for (let m = 0; m < 7; m++) {
          const level = h - 1.31 - 3.44 * m;
          b.tube(m === 0 ? cream : m === 1 ? red : steel, u, level, v, 0.661, 0.303, 0.661, undefined, 12);
          b.rod(m % 2 ? 0x704939 : iron, [u, level, v], [x - k * 3.43, level - 3.44, v], 0.137);
          b.rod(steel, [u, level, v], [u, level - 3.47, z - j * 2.83], 0.131);
        }
      }
    }
    b.block(i % 3 ? cream : 0xa1a17b, x - 1, h + 1.13, z - 1, 5.48, 2.27, 3.83);
    const attic = new T.Shape();
    attic.moveTo(-2.746, 0);
    attic.lineTo(2.746, 0);
    attic.lineTo(0, 1.12);
    attic.closePath();
    b.add(
      new T.ExtrudeGeometry(attic, { depth: 3.83, bevelEnabled: false }),
      0xa1a17b,
      x - 1,
      h + 2.256,
      z - 2.911,
    );
    b.block(iron, x - 1, h + 2.531, z + 0.929, 0.633, 0.322, 0.069);
    for (let j = 0; j < 4; j++) b.block(steel, x - 1, h + 2.42 + 0.069 * j, z + 0.971, 0.571, 0.027, 0.03);
    for (const k of hands)
      b.block(clay, x - 1 + k * 1.492, h + 2.83, z - 1, 3.247, 0.19, 4.29, 0, [0, 0, -k * 0.37]);
    for (let j = 0; j < 4; j++) {
      b.block(iron, x - 2.915 + 1.29 * j, h + 1.2, z + 0.941, 0.843, 1.263, 0.076);
      for (const k of hands)
        b.block(
          i % 2 ? gold : 0x365760,
          x - 2.908 + 1.29 * j + k * 0.184,
          h + 1.29,
          z + 0.989,
          0.312,
          0.693,
          0.042,
        );
    }
    b.rod(0x724339, [x - 3.64, h + 2.031, z + 1.174], [x + 1.648, h + 2.031, z + 1.174], 0.069);
    b.rod(0x643f31, [x - 3.51, h + 0.024, z + 1.174], [x - 3.51, h + 2.251, z + 1.174], 0.078);
    b.rod(steel, [x + 1.606, h + 0.023, z + 1.174], [x + 1.606, h + 2.251, z + 1.174], 0.073);
    for (const k of hands)
      for (let j = 0; j < 6; j++)
        b.block(
          k > 0 ? 0x9e5841 : clay,
          x - 1 + k * 1.512,
          h + 2.944,
          z - 2.99 + j * 0.795,
          3.16,
          0.071,
          0.038,
          0,
          [0, 0, -k * 0.37],
        );
    for (let m = 0; m < 3; m++) {
      b.tube(iron, x + 3.08, h + 0.629, z - 2 + m * 0.956, 0.397, 1.277);
      b.tube(cream, x + 3.08, h + 0.76, z - 2 + m * 0.956, 0.405, 0.229);
    }
    b.tube(iron, x - 1.37, h + 3.65, z - 1, 0.045, 3.1, 0.029);
    b.tube(gold, x - 1.37, h + 5.22, z - 1, 0.085, 0.111);
    b.block(0x9c6343, x, h + 0.045, z + 2.97, 8.71, 0.095, 1.66);
  }
  for (const k of hands) {
    b.rod(silver, [2 + k * 0.237, 0.15, 3.958], [2 + k * 0.237, 24.418, 3.958], 0.034);
    b.hose(
      silver,
      [
        [2 + k * 0.237, 24.21, 3.957],
        [2 + k * 0.237, 24.677, 3.91],
        [2 + k * 0.237, 24.677, 3.535],
        [2 + k * 0.237, 24.018, 3.503],
      ],
      0.034,
    );
  }
  for (let i = 0; i < 66; i++)
    b.rod(i % 8 ? steel : red, [1.766, 23.86 - i * 0.35, 3.957], [2.234, 23.86 - i * 0.35, 3.957], 0.033);
  b.block(0xc58a49, -0.916, 24.111, 4.936, 0.714, 0.13, 4.416, 0.023);
  b.block(cream, -0.916, 24.178, 7.011, 0.694, 0.009, 0.182);
  b.block(red, -0.916, 24.178, 6.804, 0.694, 0.009, 0.189);
  b.build(root);
  return root;
}

const up = new T.Vector3(0, 1, 0);
function piston(stage, parent, outer) {
  const b = parts(stage);
  b.tube(ink, 0, 0.5, 0, 0.205, 1, 0.191);
  b.tube(outer ? orange : steel, 0, 0.42, 0, 0.262, 0.626, 0.246);
  b.tube(cream, 0, 0.584, 0, 0.26, 0.064, 0.26);
  b.tube(silver, 0, 0.822, 0, 0.186, 0.363);
  b.tube(iron, 0, 0.199, 0, 0.271, 0.034);
  b.rod(brass, [0.23, 0.02, 0], [0.23, 0.889, 0], 0.038);
  b.rod(steel, [-0.22, 0.069, 0], [-0.22, 0.931, 0], 0.059);
  return b.build(parent);
}

function strider(stage, parent, x, side, alt) {
  const hip = new T.Vector3(x, 3.09, 1.21 * side);
  const upper = piston(stage, parent, true),
    lower = piston(stage, parent, false);
  const ankle = parts(stage),
    hinge = parts(stage);
  ankle.tube(iron, 0, -0.063, 0, 0.54, 0.192, 0.463);
  ankle.tube(orange, 0, 0.073, 0, 0.473, 0.137, 0.282);
  ankle.tube(steel, 0, 0.169, 0, 0.279, 0.141);
  ankle.tube(cream, 0, 0.046, 0, 0.481, 0.046, 0.439);
  const foot = ankle.build(parent);
  hinge.tube(iron, 0, 0, 0, 0.341, 0.48, 0.341, [0, 0, PI / 2]);
  hinge.tube(orange, 0, 0, 0, 0.296, 0.524, 0.296, [0, 0, PI / 2]);
  hinge.tube(steel, 0, 0, 0, 0.225, 0.567, 0.225, [0, 0, PI / 2]);
  hinge.tube(gold, 0, 0, 0, 0.086, 0.588, 0.086, [0, 0, PI / 2]);
  const knee = hinge.build(parent);
  const dir = new T.Vector3(),
    bend = new T.Vector3();
  function connect(bone, a, b) {
    bone.position.copy(a);
    dir.subVectors(b, a);
    bone.scale.y = dir.length();
    bone.quaternion.setFromUnitVectors(up, dir.normalize());
  }
  // The feet stay in the same world position on the downstroke. Swing
  // the knee away from the hull while solving the triangle from both ends.
  return (t) => {
    const p = (t * cadence.walk + alt) % 1;
    const rise = p < 0.62 ? 0 : sin(((p - 0.62) / 0.38) * PI);
    const stride = p < 0.62 ? 0.71 - (1.42 * p) / 0.62 : -0.71 + 1.42 * smooth(0.62, 1, p);
    foot.position.set(x + stride, 0.128 + 0.856 * rise, (2.61 + 0.113 * rise) * side);
    dir.subVectors(foot.position, hip);
    const height = Math.sqrt(Math.max(0, 3.91 - dir.lengthSq() * 0.25));
    dir.normalize();
    bend.set(0.27, 0, side);
    bend.addScaledVector(dir, -dir.dot(bend)).normalize();
    knee.position.lerpVectors(hip, foot.position, 0.5).addScaledVector(bend, height);
    knee.rotation.z = 0.41 * stride;
    connect(upper, hip, knee.position);
    connect(lower, knee.position, foot.position);
    return foot.position;
  };
}

function steam(stage) {
  const pos = [];
  for (let j = 0; j < 44; j++) pos.push((j % 3) * 0.788 - 3.21, (j * 0.381) % 1, j % 2 ? 0.91 : -0.91);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  const time = { value: 0 };
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { time, atlas: stage.mesh.material.uniforms.atlas },
    vertexShader: `
      uniform float time;
      varying float life;
      void main(){
        float h=fract(position.y+.31*time);
        vec3 q=position;
        q.x-=h*(1.87+h)+.21*sin(6.*h);
        q.y=6.242+2.61*h;
        vec4 p=modelViewMatrix*vec4(q,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=(271.+811.*h)/max(.1,-p.z);
        life=h;
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      varying float life;
      void main(){
        vec2 uv=gl_PointCoord;
        vec2 p=uv-.5;
        float v=texture2D(atlas,.056*uv+.02*life).r;
        v+=texture2D(atlas,.123*uv+.21*life).g*.48;
        float alpha=(1.-smoothstep(.11,.48,length(p)))*(1.-life)*.29;
        gl_FragColor=vec4(.61,.59,.64,alpha*smoothstep(.36,1.,v));
      }`,
  });
  const smoke = new T.Points(geo, mat);
  smoke.frustumCulled = false;
  smoke.userData.time = time;
  return smoke;
}

export function foundry(stage) {
  const root = new T.Group(),
    b = parts(stage),
    legs = [];
  b.block(iron, 0, 3.29, 0, 8.761, 1.201, 2.93, 0.227);
  b.block(orange, 0, 3.51, 0, 8.67, 0.484, 3.07, 0.061);
  b.block(steel, -0.11, 3.96, 0, 9.16, 0.283, 3.76, 0.055);
  b.block(silver, -0.561, 4.308, 0, 6.081, 0.772, 2.817, 0.111);
  for (const k of hands) {
    for (let i = 0; i < 4; i++) {
      const x = -3.24 + i * 2.16;
      legs.push(strider(stage, root, x, k, (i % 2) * 0.5 + (k === 1 ? 0.5 : 0)));
      b.tube(iron, x, 3.163, k * 1.449, 0.429, 0.492, 0.43, [PI / 2, 0, 0]);
      b.tube(orange, x, 3.163, k * 1.709, 0.34, 0.082, 0.34, [PI / 2, 0, 0]);
      for (let j = 0; j < 5; j++) {
        b.block(j === 1 ? gold : ink, x - 0.74 + j * 0.378, 3.52, k * 1.546, 0.292, 0.149, 0.039);
      }
    }
    for (let j = 0; j < 19; j++) {
      b.tube(iron, -4.47 + 0.49 * j, 4.307, 1.802 * k, 0.032, 0.439, 0.028, undefined, 6);
      b.block(j % 4 ? 0x3c4d67 : gold, -4.471 + 0.49 * j, 3.944, 1.889 * k, 0.336, 0.084, 0.027);
    }
    b.rod(brass, [-4.51, 4.51, 1.802 * k], [4.4, 4.51, 1.802 * k], 0.033);
    for (let i = 0; i < 3; i++) {
      const x = -3.221 + i * 0.783;
      b.tube(iron, x, 5.133, k * 0.889, 0.278, 2.256, 0.199);
      b.tube(clay, x, 5.481, k * 0.889, 0.247, 1.301, 0.205);
      for (let j = 0; j < 3; j++)
        b.tube(j === 1 ? cream : steel, x, 5.879 + j * 0.172, k * 0.889, 0.242, 0.093, 0.237);
      b.tube(signal, x, 6.281, k * 0.889, 0.159, 0.049);
      stage.lamp(root, x, 6.329, k * 0.889, true, 0.676);
    }
    b.block(iron, 2.721, 4.907, k * 0.171, 2.911, 1.589, 1.921, 0.141);
    b.block(orange, 2.805, 5.413, k * 0.241, 3.043, 0.626, 2.254, 0.119);
    for (let i = 0; i < 6; i++) {
      b.block(ink, 1.726 + 0.434 * i, 5.396, 1.364 * k, 0.391, 0.419, 0.068);
      b.block(i === 4 ? cyan : gold, 1.726 + 0.434 * i, 5.417, 1.407 * k, 0.301, 0.309, 0.041);
    }
    for (let j = 0; j < 4; j++) b.block(cream, 2 + j * 0.58, 4.717, k * 1.155, 0.5, 0.279, 0.094, 0.023);
    b.hose(
      steel,
      [
        [-3.55, 4.246, k * 1.341],
        [-3.572, 4.684, k * 1.341],
        [0.43, 4.784, k * 1.341],
        [0.832, 5.831, k * 1.341],
      ],
      0.12,
    );
  }
  b.block(iron, 2.792, 5.824, 0, 3.591, 0.208, 2.972, 0.057);
  b.block(cream, 2.792, 5.969, 0, 2.941, 0.137, 2.512, 0.028);
  b.tube(steel, 3.12, 6.486, 0, 0.086, 1.17, 0.032);
  b.tube(signal, 3.12, 7.07, 0, 0.071, 0.128);
  b.tube(steel, 0.016, 5.717, 0, 0.721, 2.392, 0.663);
  b.tube(cream, 0.016, 6.595, 0, 0.69, 0.376);
  const hoist = parts(stage);
  hoist.block(orange, 1.19, 0, 0, 6.841, 0.213, 0.499, 0.052);
  for (const k of hands) {
    hoist.rod(iron, [-1.836, 0.093, 0.199 * k], [0, 1.222, 0], 0.058);
    hoist.rod(iron, [4.287, 0.093, 0.199 * k], [0, 1.222, 0], 0.058);
    hoist.rod(steel, [4.273, 0, 0.127 * k], [4.273, -1.35, 0.127 * k], 0.026);
  }
  hoist.block(steel, -1.939, 0.359, 0, 0.551, 0.557, 0.613, 0.061);
  hoist.block(orange, 4.279, -1.37, 0, 0.467, 0.324, 0.521, 0.052);
  const swivel = hoist.build(root, 0, 6.926, 0);
  b.build(root);
  label(root, 'KEEL   /   03', 2.998, 4.277, 1.234, 1.447, 0.243, '#fff1ba');
  const fumes = steam(stage);
  root.add(fumes);
  root.walk = (t) => {
    swivel.rotation.y = -1.121 + 0.79 * sin(t * 0.44);
    legs.forEach((animate, i) => stage.feet[i].copy(animate(t)).add(root.position));
    fumes.userData.time.value = t;
  };
  return root;
}

export function dredger(stage) {
  const root = new T.Group(),
    wheel = parts(stage),
    strut = parts(stage);
  for (const k of hands) {
    wheel.rim(steel, 0, 0, k * 0.661, 2.349, 0.177, undefined, tau, 72);
    wheel.rim(iron, 0, 0, k * 0.747, 2.611, 0.103, undefined, tau, 72);
    wheel.rim(orange, 0, 0, k * 0.782, 2.104, 0.076, undefined, tau, 72);
    wheel.rim(iron, 0, 0, k * 0.461, 0.981, 0.131);
    strut.rod(iron, [0, 0, k * 0.894], [6.321, 3.711, k * 0.894], 0.287, 0.349);
    strut.rod(orange, [-0.087, 0.219, k * 0.893], [6.234, 3.992, k * 0.893], 0.113);
  }
  for (let j = 0; j < 18; j++) {
    const a = (tau * j) / 18,
      c = cos(a),
      s = sin(a);
    wheel.block(j % 3 ? clay : orange, 2.54 * c, 2.54 * s, 0, 0.756, 0.561, 1.474, 0.041, [0, 0, a + 0.436]);
    wheel.block(iron, 2.892 * c, 2.892 * s, 0, 0.136, 0.441, 1.397, 0, [0, 0, a + 0.436]);
    for (let k = -2; k <= 2; k++)
      wheel.block(steel, 3.02 * c, 3.02 * s, 0.302 * k, 0.231, 0.224, 0.197, 0, [0, 0, a + 0.436]);
    if (j % 2)
      for (const k of hands) wheel.rod(iron, [0, 0, k * 0.622], [2.41 * c, 2.41 * s, k * 0.628], 0.171);
  }
  wheel.tube(0x834531, 0, 0, 0, 0.568, 2.126, 0.568, [PI / 2, 0, 0]);
  wheel.tube(steel, 0, 0, 0, 0.408, 2.223, 0.408, [PI / 2, 0, 0]);
  wheel.tube(signal, 0, 0, 0, 0.185, 2.237, 0.185, [PI / 2, 0, 0]);
  const drum = wheel.build(root);
  strut.build(root);
  root.spin = (t) => (drum.rotation.z = 0.484 * t);
  return root;
}

export function lifeboat(stage, number = 6) {
  const root = new T.Group(),
    b = parts(stage);
  b.loft(
    0xaf4626,
    [
      [-0.501, 0.011, 0.011],
      [-0.438, 0.705, 0.179],
      [-0.291, 1.047, 0.366],
      [-0.031, 1.29, 0.424],
      [0.089, 1.335, 0.413],
      [0.156, 1.243, 0.399],
      [0.177, 1.039, 0.39],
    ],
    36,
    0.26,
  );
  b.loft(
    cream,
    [
      [0.11, 1.271, 0.41],
      [0.236, 1.054, 0.361],
      [0.355, 0.771, 0.299],
      [0.36, 0, 0],
    ],
    36,
    0.11,
  );
  b.loft(
    iron,
    [
      [-0.046, 1.27, 0.426],
      [-0.041, 1.306, 0.449],
      [0.019, 1.357, 0.448],
      [0.026, 1.331, 0.42],
    ],
    36,
  );
  b.block(iron, -0.091, 0.326, 0, 1.421, 0.249, 0.493, 0.106);
  b.block(cream, -0.091, 0.497, 0, 1.046, 0.178, 0.42, 0.054);
  b.tube(steel, 0.064, 0.607, 0, 0.161, 0.067, 0.137);
  for (let j = 0; j < 4; j++)
    for (const k of hands) {
      b.block(j % 2 ? gold : cyan, -0.526 + 0.296 * j, 0.354, k * 0.249, 0.223, 0.114, 0.019, 0.004);
    }
  for (const k of hands) {
    b.hose(
      0xc7a474,
      [
        [-1.112, 0.106, k * 0.228],
        [-0.637, 0.017, k * 0.369],
        [0, 0.093, k * 0.448],
        [0.729, 0.019, k * 0.381],
        [1.081, 0.14, k * 0.222],
      ],
      0.011,
    );
    b.tube(iron, k * 0.932, 0.211, 0.023, 0.041, 0.163);
  }
  b.build(root);
  const sign = label(root, '0' + number, 0.343, -0.159, 0.428, 0.697, 0.336, '#fff6d5', 98);
  sign.rotation.set(-0.203, 0.039, number === 6 ? -0.224 : 0);
  const beacon = stage.lamp(root, 0.061, 0.67, 0.041, true, 0.647);
  root.blink = (t) => (beacon.material.opacity = 0.12 + 0.81 * Math.pow(Math.max(0, cos(cadence.beacon * t)), 6));
  return root;
}

export function capsule(stage) {
  const hull = new T.SphereGeometry(1, 64, 34);
  const mat = new T.ShaderMaterial({
    uniforms: { atlas: stage.mesh.material.uniforms.atlas },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 n,v;
      varying vec2 h;
      void main(){
        n=normalMatrix*normal;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        v=-eye.xyz;
        h=uv;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec3 n,v;
      varying vec2 h;
      uniform sampler2D atlas;
      void main(){
        float f=1.-max(.0,dot(normalize(n),normalize(v)));
        float r=abs(f-.751);
        float g=texture2D(atlas,h*.421).r;
        float lum=.03+.588*f*f+.125*g*g+.26*exp(-38.*r);
        vec3 refl=reflect(-normalize(v),normalize(n));
        float line=abs(refl.y-.45+.14*refl.x);
        vec3 c=vec3(.166,.775,.796)*lum+vec3(.277,.239,.211)*exp(-line*27.);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const root = new T.Group(),
    glass = mount(root, new T.Mesh(hull, mat));
  glass.scale.set(1.618, 0.923, 0.849);
  return root;
}

export function pennants(stage) {
  const root = new T.Group(),
    b = parts(stage);
  for (const k of hands) {
    b.tube(iron, k * 3.644, 2.59, 0, 0.081, 5.316, 0.041);
    b.tube(brass, k * 3.644, 5.287, 0, 0.102, 0.179, 0.076);
  }
  const line = [];
  for (let i = 0; i < 31; i++) {
    const x = 7.25 * (i / 30 - 0.5),
      y = 4.84 - 1.297 * sin((PI * i) / 30);
    line.push([x, y, 0]);
    if (i > 0 && i < 30) {
      const shape = new T.Shape();
      shape.moveTo(-0.11, 0);
      shape.lineTo(0.11, 0);
      shape.lineTo(0, -0.373);
      shape.closePath();
      b.add(
        new T.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false }),
        [red, indigo, cream, orange, teal][i % 5],
        x,
        y,
        0,
        [0.091 * sin(i * 1.91), 0.124 * cos(i), -0.38 * cos((i * PI) / 30)],
      );
    }
  }
  b.hose(0x7d513a, line, 0.017, 39);
  b.build(root);
  return root;
}
