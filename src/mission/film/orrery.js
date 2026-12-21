import { createFerry } from '../ferries.js';
import {
  parts,
  group,
  mount,
  hands,
  tau,
  seeded,
  ink,
  steel,
  iron,
  silver,
  cream,
  brass,
  orange,
  white,
  gold,
  cyan,
  signal,
} from './workshop.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const front = [PI / 2, 0, 0];

// A hub, the inner turbine and two counter-rotating habitat rings. Repeat
// each radial bay by instance so all 96 have the same recessed hatches,
// promenade lights, radiator shutters and outriggers for one draw.
function repeat(parent, b, n) {
  const shell = b.build(parent);
  parent.remove(shell);
  const band = new T.InstancedMesh(shell.geometry, shell.material, n);
  const m = new T.Matrix4();
  for (let j = 0; j < n; j++) band.setMatrixAt(j, m.makeRotationZ((tau * j) / n));
  band.castShadow = band.receiveShadow = true;
  parent.add(band);
  return band;
}

function dwellings(stage, parent) {
  const b = parts(stage);
  b.block(steel, 0.971, 0, 0, 0.079, 0.068, 0.135);
  b.block(iron, 0.948, 0, 0, 0.053, 0.071, 0.162);
  b.block(cream, 0.99, 0, 0, 0.049, 0.061, 0.142);
  b.block(iron, 1.03, 0, 0, 0.034, 0.032, 0.066);
  for (const k of hands) {
    b.block(brass, 0.94, 0, 0.083 * k, 0.042, 0.063, 0.008);
    b.block(iron, 0.987, 0, 0.071 * k, 0.048, 0.057, 0.01);
    b.block(silver, 0.992, 0, 0.083 * k, 0.032, 0.052, 0.034);
    b.block(cream, 0.992, 0, 0.096 * k, 0.024, 0.037, 0.013);
    b.block(steel, 0.907, 0, 0.039 * k, 0.041, 0.052, 0.051);
    b.block(cyan, 0.893, 0, 0.066 * k, 0.012, 0.046, 0.004);
    b.block(white, 1.015, 0, 0.049 * k, 0.002, 0.056, 0.005);
    for (let j = 0; j < 4; j++)
      b.block(j === 2 ? cyan : gold, 0.936, 0.013 * j - 0.019, 0.089 * k, 0.007, 0.009, 0.003);
  }
  repeat(parent, b, 96);
  const crane = parts(stage);
  crane.block(steel, 1.076, 0, 0, 0.222, 0.042, 0.103);
  crane.block(iron, 1.101, 0, 0, 0.091, 0.097, 0.118);
  crane.block(brass, 1.122, 0, 0, 0.098, 0.064, 0.136);
  crane.block(silver, 1.19, 0, 0, 0.103, 0.047, 0.058);
  crane.block(gold, 1.243, 0, 0, 0.008, 0.032, 0.051);
  for (const k of hands) {
    crane.block(iron, 1.12, 0, 0.069 * k, 0.053, 0.048, 0.006);
    crane.block(cream, 1.103, 0, 0.077 * k, 0.019, 0.034, 0.01);
    crane.block(white, 1.129, 0, 0.074 * k, 0.009, 0.04, 0.002);
    crane.rod(silver, [0.961, 0.097 * k, 0.061], [1.173, 0.012 * k, 0.012], 0.007);
    crane.rod(brass, [1.117, 0.024 * k, 0.03], [1.117, 0.133 * k, 0.03], 0.004);
    for (let j = 0; j < 6; j++) {
      crane.block(0x1c375a, 1.117, k * (0.073 + 0.036 * j), 0.029, 0.076, 0.033, 0.005);
      crane.block(0x3478a6, 1.117, k * (0.073 + 0.036 * j), 0.032, 0.071, 0.018, 0.001);
    }
  }
  repeat(parent, crane, 12);
  const rails = parts(stage);
  for (const k of hands) {
    rails.rim(brass, 0, 0, k * 0.067, 1.011, 0.008, undefined, tau, 132);
    rails.rim(steel, 0, 0, k * 0.031, 0.886, 0.014, undefined, tau, 132);
    rails.rim(cyan, 0, 0, k * 0.049, 0.889, 0.0027, undefined, tau, 132);
    rails.rim(silver, 0, 0, k * 0.027, 1.188, 0.0031, undefined, tau, 156);
  }
  rails.build(parent);
}

function spindle(stage, parent) {
  const b = parts(stage),
    arms = parts(stage);
  b.tube(iron, 0, 0, 0, 0.179, 0.755, 0.179, front, 32);
  for (const k of hands) {
    b.tube(cream, 0, 0, 0.24 * k, 0.205, 0.243, 0.197, front, 32);
    for (let i = 0; i < 3; i++) b.rim(i === 1 ? cyan : brass, 0, 0, k * (0.257 + 0.026 * i), 0.201, 0.009);
    b.tube(steel, 0, 0, 0.395 * k, 0.14, 0.104, 0.141, front, 32);
    b.rim(gold, 0, 0, 0.45 * k, 0.126, 0.006);
    b.tube(iron, 0, 0, 0.464 * k, 0.087, 0.101, 0.087, front, 36);
    b.tube(cyan, 0, 0, 0.513 * k, 0.055, 0.012, 0.055, front, 36);
    stage.lamp(parent, 0, 0, 0.549 * k, false, 0.57);
    for (let j = 0; j < 3; j++) {
      const z = k * (0.2 + 0.037 * j);
      arms.rod(j === 1 ? brass : cream, [0.15, 0, z], [0.889, 0.032, 0.041 * k], 0.023 - j * 0.003, 0.009);
    }
    arms.rod(iron, [0.181, 0, 0.134 * k], [0.856, 0.017, 0.022 * k], 0.044, 0.026);
    arms.block(steel, 0.561, 0, 0.109 * k, 0.102, 0.048, 0.081, 0.009);
    arms.block(cream, 0.561, 0, 0.149 * k, 0.087, 0.041, 0.026, 0.006);
    arms.block(gold, 0.561, 0, 0.163 * k, 0.069, 0.013, 0.003);
  }
  repeat(parent, arms, 6);
  b.build(parent);
}

function vanes(stage, parent) {
  const b = parts(stage);
  b.block(iron, 0.744, 0, 0, 0.055, 0.084, 0.084);
  b.block(brass, 0.751, 0, 0.029, 0.016, 0.089, 0.027);
  b.block(cyan, 0.724, 0, 0.041, 0.013, 0.061, 0.01);
  b.block(cream, 0.672, 0.029, 0, 0.126, 0.048, 0.011, 0, [0.36, 0, -0.43]);
  b.block(gold, 0.608, 0.054, 0, 0.021, 0.043, 0.018);
  repeat(parent, b, 56);
  const rails = parts(stage);
  for (const k of hands) {
    rails.rim(brass, 0, 0, k * 0.057, 0.747, 0.02, undefined, tau, 96);
    rails.rim(cyan, 0, 0, k * 0.041, 0.606, 0.004, undefined, tau, 96);
  }
  rails.build(parent);
}

function heart(stage) {
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, atlas: stage.mesh.material.uniforms.atlas },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    toneMapped: false,
    vertexShader: `
      varying vec3 n;
      varying vec3 v;
      void main(){
        n=normalize(normalMatrix*normal);
        vec4 p=modelViewMatrix*vec4(position,1.);
        v=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 n;
      varying vec3 v;
      uniform float time;
      uniform sampler2D atlas;
      void main(){
        float h=clamp(dot(normalize(n),normalize(v)),0.,1.);
        float a=atan(n.y,n.x);
        vec2 q=vec2(.07*a+.003*time,.14*h-.025*time);
        vec2 drift=texture2D(atlas,q).rg;
        vec2 swell=texture2D(atlas,2.4*q+.012*drift).rg;
        float s=.42*drift.x+.21*drift.y+.37*swell.x;
        float ring=pow(abs(sin(25.*h-3.*time+5.*s)),8.);
        vec3 c=mix(vec3(.09,.44,.52),vec3(.46,.99,1.),s*s);
        c*=.16+.39*ring*s+.72*pow(1.-h,2.)+1.9*pow(h,19.);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const globe = new T.Mesh(new T.SphereGeometry(0.535, 66, 41), mat);
  globe.pulse = (t) => (mat.uniforms.time.value = t);
  return globe;
}

export function ring(stage, tidal = false) {
  const root = new T.Group(),
    station = group(root),
    inner = group(root),
    gyroscope = group(root);
  dwellings(stage, station);
  vanes(stage, inner);
  const core = tidal ? mount(root, heart(stage)) : null;
  if (!tidal) spindle(stage, root);
  const band = parts(stage);
  for (const k of hands) {
    band.rim(k > 0 ? silver : brass, 0, 0, k * 0.026, 0.567, 0.013, undefined, tau, 96);
    band.rim(white, 0, 0, k * 0.04, 0.567, 0.003, undefined, tau, 96);
  }
  band.build(gyroscope);
  const shuttles = [];
  for (let j = 0; j < 5; j++) {
    const ship = group(root),
      pod = parts(stage);
    pod.block(iron, 0, 0, 0, 0.064, 0.034, 0.031);
    pod.block(cream, 0.012, 0, 0, 0.058, 0.029, 0.033);
    pod.block(j % 2 ? gold : cyan, -0.031, 0, 0, 0.012, 0.024, 0.027);
    pod.build(ship);
    stage.lamp(ship, -0.047, 0, 0, j % 2, 0.117);
    shuttles.push(ship);
  }
  root.roll = (t, open = 0.5) => {
    station.rotation.z = t * (tidal ? 0.113 : 0.043);
    inner.rotation.set(0.114 * cos(t * 0.29), 0.12 + 0.42 * open, -t * (tidal ? 0.51 : 0.22));
    gyroscope.rotation.set(t * 0.279 + 0.15, t * 0.46 + 0.52, -t * 0.2);
    core?.pulse(t);
    shuttles.forEach((pod, i) => {
      const a = i * 2.22 + t * (0.119 + 0.0141 * i),
        r = 1.27 + 0.28 * (i % 2);
      pod.position.set(r * cos(a), r * sin(a), 0.32 * sin(a * 2.3 + i));
      pod.rotation.z = a + PI / 2;
    });
  };
  return root;
}

// Build the duplicate from the same airframe as the Act I refugees, with
// the same registration. Its engines are cold, even as it slowly tumbles.
export function ghost(stage) {
  const { body, identify } = createFerry(stage.field, 0x2877bc);
  identify(5);
  body.children.find((o) => o.isInstancedMesh).visible = false;
  return body;
}

export function barnacles(stage) {
  const root = new T.Group(),
    b = parts(stage),
    rnd = seeded(331);
  for (let i = 0; i < 153; i++) {
    const x = 0.251 * (rnd() - 0.5),
      z = rnd() - 0.6;
    const r = 0.005 + 0.038 * rnd() ** 2;
    const ax = (rnd() - 0.5) * 0.56,
      az = (rnd() - 0.5) * 0.56;
    const side = [ax, 0, az];
    const shell = [cream, 0x968272, 0xb59174, 0x746350][i % 4];
    b.tube(shell, x, -0.195 - r * 0.61, z, r * 0.65, r * 1.23, r, side, 8);
    b.tube(ink, x, -0.196 - r * 1.21, z, r * 0.49, 0.006, r * 0.44, side, 8);
    if (r > 0.023)
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8;
        b.rod(
          j % 3 === 1 ? 0xac8267 : 0xd4c3a1,
          [x + 0.874 * r * cos(a), -0.203, z + 0.874 * r * sin(a)],
          [x + 0.578 * r * cos(a), -0.195 - r * 1.216, z + 0.578 * r * sin(a)],
          0.003,
          0.0012,
          5,
        );
      }
    b.tube(0xad9c7a, x, -0.194 - r * 1.28, z, r * 0.29, 0.005, r * 0.18, side, 8);
    if (i % 7 === 1) {
      const len = 0.063 + 0.117 * rnd();
      b.hose(
        i % 3 ? 0x426346 : 0x715438,
        [
          [x, -0.19, z],
          [x - 0.021, -0.206 - len * 0.46, z + 0.053],
          [x + len * 0.511, -0.218 - len * 0.771, z + 0.064],
          [x - 0.046, -0.222 - len, z + 0.011],
        ],
        0.0039,
        21,
      );
    }
  }
  b.build(root);
  return root;
}

// Tear an actual ferry into bow, aft section and outboard debris. Only
// the selected triangles get submitted. Repeating those sections gives
// the graveyard its rows of broken windows and telltale half-moon fins.
export function brokenFerry(stage) {
  const root = new T.Group(),
    hull = ghost(stage),
    chunks = [group(root), group(root), group(root)];
  const rnd = seeded(337);
  for (const skin of hull.children.filter((o) => o.isMesh && !o.isInstancedMesh)) {
    const { position: p } = skin.geometry.attributes,
      indices = [[], [], []];
    const tris = skin.geometry.index.array;
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i], b = tris[i+1], c = tris[i+2];
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3;
      const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      const k = x > 0.337 ? 2 : z > 0.041 ? (rnd() < 0.94 ? 0 : -1) : 1;
      if (k >= 0) indices[k].push(a, b, c);
    }
    indices.forEach((ix, k) => {
      if (!ix.length) return;
      const geo = new T.BufferGeometry();
      for (const [name, data] of Object.entries(skin.geometry.attributes)) geo.setAttribute(name, data);
      geo.setIndex(ix);
      const piece = mount(chunks[k], new T.Mesh(geo, skin.material));
      piece.castShadow = piece.receiveShadow = true;
    });
  }
  // Exposed hoses and steel partitions belong only to the Combine hull.
  if (stage.field.harbor.ferry(false).unit.faction === 0) for (let i = 0; i < 2; i++) {
    const b = parts(stage);
    const k = i ? 1 : -1;
    b.block(iron, 0, 0, 0.043, 0.431, 0.349, 0.066, 0.041);
    b.block(ink, 0, 0, 0.043 + k * 0.036, 0.345, 0.273, 0.041, 0.02);
    for (let j = 0; j < 12; j++) {
      const a = (tau * j) / 12,
        c = 0.196 * cos(a),
        s = 0.143 * sin(a);
      b.rod(
        [steel, cream, orange][j % 3],
        [c, s, 0],
        [c * (1 + rnd() * 0.36), s * (1 + rnd() * 0.52), k * (0.09 + rnd() * 0.111)],
        j % 3 ? 0.012 : 0.021,
      );
    }
    for (let j = 0; j < 3; j++)
      b.hose(
        j === 0 ? orange : steel,
        [
          [-0.116 + j * 0.06, -0.112, 0],
          [-0.142 + j * 0.067, -0.127, k * 0.143],
          [-0.091 + j * 0.05, -0.311, k * 0.217],
          [-0.095 + j * 0.056, -0.333, k * 0.147],
        ],
        0.007,
      );
    b.build(chunks[i]);
  }
  root.drift = (t) => {
    chunks[0].position.set(-0.087, 0.052 + 0.042 * sin(t), 0.316 + 0.036 * t);
    chunks[0].rotation.set(-0.029 * t, 0.126 + 0.029 * t, -0.201);
    chunks[1].position.set(0.028, -0.134, -0.14 - 0.02 * t);
    chunks[1].rotation.set(0.241 + 0.029 * t, -0.262, 0.091 * t);
    chunks[2].position.set(0.379 + 0.041 * t, 0.16 + 0.033 * t, -0.459);
    chunks[2].rotation.set(-0.6, 0.561 + 0.211 * t, 0.312);
  };
  return root;
}

export function graveyard(stage) {
  const root = new T.Group(),
    path = [],
    seed = seeded(618);
  const hull = brokenFerry(stage);
  for (let j = 0; j < 66; j++) {
    const piece = hull.children[j % 3].clone();
    path.push([piece, seed() * 33 - 16, seed() * 10 - 5, -6 - seed() * 27, seed() * 1.23 + 0.53]);
    root.add(piece);
  }
  root.tumble = (t) =>
    path.forEach(([p, x, y, z, s], j) => {
      const a = j * 2.67 + t * 0.117;
      p.rotation.set(0.56 * cos(a), a, 0.56 * a);
      p.position.set(x + t * 0.092, y + 0.2 * sin(a), z);
      p.scale.setScalar(s);
    });
  return root;
}

export function projections(stage) {
  const root = new T.Group(),
    hull = ghost(stage);
  const uniforms = { clock: { value: 0 }, fill: { value: 0 } };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying vec3 object;
      varying float facing;
      void main(){
        object=position;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        facing=abs(dot(normalize(normalMatrix*normal),normalize(eye.xyz)));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec3 object;
      varying float facing;
      uniform float clock,fill;
      void main(){
        float d=object.z+1.17-2.36*fill;
        if(d>.021)discard;
        float cut=exp(-abs(d)*65.);
        float beam=smoothstep(.66,.91,cos(146.*object.z-3.*clock));
        float edge=1.-facing;
        vec3 glow=vec3(.17,.84,1.)*(beam*.45+.037+edge*edge*.83);
        gl_FragColor=vec4(glow+cut*vec3(1.,.47,.09),.86);
      }`,
  });
  const copies = [];
  for (let j = 0; j < 4; j++) copies.push(mount(root, new T.Mesh(hull.children[0].geometry, material)));
  root.print = (t, p) => {
    uniforms.clock.value = t;
    uniforms.fill.value = 0.12 + p * 0.92;
    copies.forEach((m, j) => m.position.set(-0.21 * j, -0.18 * j, -0.204 * j - p * 0.49 * j));
  };
  return root;
}

export function lifeline(stage) {
  const root = new T.Group(),
    b = parts(stage);
  for (const k of hands)
    b.hose(
      k > 0 ? orange : steel,
      [
        [0, 0.035 * k, 0],
        [-0.366, 0.04 * k, 0.16],
        [-1.15, -0.72 + 0.035 * k, 0.36],
        [-1.93, -0.86 + 0.034 * k, 0.982],
        [-2.15, -0.64, 2.051],
      ],
      0.019,
      42,
    );
  b.build(root);
  return root;
}

export function moon(stage) {
  const uniforms = { atlas: stage.mesh.material.uniforms.atlas, lit: { value: 0 } };
  const mat = new T.ShaderMaterial({
    uniforms,
    toneMapped: false,
    vertexShader: `
      varying vec3 p,n,v;
      void main(){
        p=position;
        n=normalize(normalMatrix*normal);
        vec4 eye=modelViewMatrix*vec4(position,1.);
        v=-eye.xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec3 p,n,v;
      uniform sampler2D atlas;
      uniform float lit;
      float noise(vec3 p) {
        vec3 c=floor(p), f=fract(p);f=f*f*(3.-2.*f);
        vec2 q=texture2D(atlas,(c.xy+vec2(37.,17.)*c.z+f.xy+.5)/256.).rg;
        return mix(q.r,q.g,f.z);
      }
      void main(){
        float dust=0.,rough=0.;
        vec3 q=p*4.5;
        for(int j=0;j<7;j++){
          float x=noise(q)-.5;
          dust+=x*exp2(-float(j)*.75);
          rough+=x*.093;
          q=vec3(.64*q.x-.77*q.y,.77*q.x+.64*q.y,q.z)*2.23+13.;
        }
        float a=max(.0,dot(normalize(n),vec3(-.771,.53,-.36))+rough);
        float h=1.-max(0.,dot(normalize(n),normalize(v)));
        vec3 color=mix(vec3(.21,.184,.197),vec3(.83,.69,.61),dust+.55);
        color*=a+.085+rough;
        color+=vec3(.27,.51,.77)*h*h*(.35+.8*lit);
        color+=vec3(.048,.71,1.)*lit*(.03+exp(-abs(p.y)*61.));
        gl_FragColor=vec4(color,1.);
      }`,
  });
  const root = new T.Group();
  root.add(new T.Mesh(new T.SphereGeometry(1, 84, 56), mat));
  const flare = stage.lamp(root, 0, 0, 1.017, false, 2.9);
  root.signal = (q) => (flare.material.opacity = uniforms.lit.value = q);
  return root;
}
