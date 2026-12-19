import { height } from '../field/terrain.js';
import { particles } from '../field/particles.js';
import { STATS } from './state.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const tau = PI * 2;
const ore = 0x43deff,
  gas = 0x9dff43,
  weld = 0xffad47;
const graphite = 0x1c2430,
  steel = 0x566574,
  alloy = 0xadbabe,
  brass = 0xe89743;
const frac = (n) => n - Math.floor(n);

// Bake the stone, casings, and small fittings into a single draw per site.
function assembly() {
  const points = [],
    normals = [],
    colors = [],
    uv = [];
  const tint = new T.Color();
  function add(geo, color, x, y, z, angle = 0, facets = false) {
    geo.rotateY(-angle).translate(x, y, z);
    const { position, normal } = geo.attributes;
    tint.setHex(color).convertSRGBToLinear();
    const count = geo.index?.count ?? position.count;
    for (let i = 0; i < count; i++) {
      const j = geo.index ? geo.index.getX(i) : i;
      const px = position.getX(j),
        py = position.getY(j),
        pz = position.getZ(j);
      points.push(px, py, pz);
      if (facets) uv.push(geo.attributes.uv.getX(j) * 6, geo.attributes.uv.getY(j));
      else uv.push(px + pz * 0.7, py + 0.52 * pz - 0.48 * px);
      normals.push(normal.getX(j), normal.getY(j), normal.getZ(j));
      colors.push(tint.r, tint.g, tint.b);
    }
  }
  function drum(y, r, h, color, x = 0, z = 0, bottom = r, n = 24) {
    add(new T.CylinderGeometry(r, bottom, h, n), color, x, y, z);
  }
  function ring(y, r, thickness, color, x = 0, z = 0) {
    add(new T.TorusGeometry(r, thickness, 6, 36).rotateX(PI / 2), color, x, y, z);
  }
  function plate(a, r, y, w, h, d, color) {
    add(new T.BoxGeometry(w, h, d), color, r * cos(a), y, r * sin(a), a);
  }
  function mesh(material) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    return new T.Mesh(geo, material);
  }
  return { add, drum, ring, plate, mesh };
}

function shellMaterial(envMap, grain) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    envMap,
    envMapIntensity: 0.64,
    roughness: 0.45,
    metalness: 0.42,
    bumpMap: grain,
    bumpScale: 0.009,
  });
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      vec2 grain=texture2D(bumpMap,vUv).rg;
      float vein=texture2D(bumpMap,vec2(vUv.x*.52,vUv.y*3.6+.29*grain.x)).g;
      float wear=clamp(.29+1.38*grain.x+.75*(grain.y-.4)+.88*(vein-.4),.27,1.45);
      diffuseColor.rgb*=wear;
      diffuseColor.rgb+=vec3(.11,.079,.052)*smoothstep(.65,.85,vein);
    `,
    );
  };
  return mat;
}

function vent(shell, core) {
  shell.drum(0, 0.84, 0.45, graphite, 0, 0, 1.01, 12);
  shell.drum(0.22, 0.79, 0.11, steel, 0, 0, 0.91, 12);
  shell.drum(0.33, 0.62, 0.16, graphite);
  shell.ring(0.37, 0.58, 0.047, brass);
  shell.drum(0.48, 0.45, 0.21, steel, 0, 0, 0.52);
  shell.drum(0.56, 0.45, 0.1, graphite);
  shell.ring(0.539, 0.451, 0.012, brass);
  shell.ring(0.271, 0.734, 0.026, graphite);
  shell.ring(0.61, 0.41, 0.046, alloy);
  core.drum(0.614, 0.35, 0.03, 0x92ff13);
  shell.drum(0.637, 0.222, 0.027, graphite);
  core.drum(0.654, 0.156, 0.021, 0xbbff56);
  shell.ring(0.641, 0.17, 0.016, steel);
  core.ring(0.47, 0.49, 0.021, 0xcaff7c);
  core.ring(0.63, 0.25, 0.023, 0xeeffb0);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    shell.plate(a, 0.79, 0.17, 0.43, 0.25, 0.2, steel);
    shell.plate(a, 0.985, 0.162, 0.055, 0.213, 0.118, graphite);
    shell.plate(a, 1.013, 0.217, 0.01, 0.038, 0.104, brass);
    shell.drum(0.348, 0.026, 0.027, graphite, 0.94 * cos(a), 0.94 * sin(a), 0.03, 6);
    shell.plate(a, 0.331, 0.634, 0.072, 0.028, 0.036, graphite);
    shell.drum(0.66, 0.016, 0.023, brass, 0.33 * cos(a), 0.33 * sin(a), 0.017, 6);
    shell.plate(a, 0.79, 0.31, 0.36, 0.049, 0.16, i % 3 ? alloy : brass);
    shell.plate(a, 0.51, 0.482, 0.085, 0.13, 0.084, graphite);
    if (i % 3) {
      for (let j = -1; j <= 1; j++) shell.plate(a, 0.81 + j * 0.076, 0.34, 0.037, 0.016, 0.124, graphite);
      continue;
    }
    // Reinforced collection cylinders surround the open pressure well.
    const x = 0.785 * cos(a),
      z = 0.785 * sin(a);
    shell.drum(0.37, 0.211, 0.19, graphite, x, z, 0.242, 8);
    shell.drum(0.377, 0.23, 0.037, brass, x, z, 0.236, 8);
    shell.drum(0.418, 0.202, 0.015, steel, x, z, 0.215, 8);
    shell.drum(0.552, 0.145, 0.013, steel, x, z, 0.145, 16);
    shell.drum(0.706, 0.145, 0.013, steel, x, z, 0.145, 16);
    core.drum(0.612, 0.133, 0.34, 0x96ff2a, x, z, 0.133, 16);
    for (const y of [0.466, 0.771]) {
      shell.drum(y, 0.18, 0.067, alloy, x, z, 0.18, 12);
      shell.drum(y + 0.025, 0.148, 0.057, graphite, x, z, 0.148, 12);
    }
    for (let j = 0; j < 4; j++) {
      const b = a + PI * (j * 0.5 + 0.25);
      shell.drum(0.619, 0.018, 0.32, steel, x + 0.14 * cos(b), z + 0.14 * sin(b), 0.018, 6);
    }
    shell.drum(0.846, 0.103, 0.056, brass, x, z, 0.135, 8);
    core.drum(0.88, 0.066, 0.018, 0xbbff54, x, z);
  }
}

// Deposits are city infrastructure, not anonymous glowing rocks.  The gas
// harvesters were retrofitted from old port equipment, with a tower for each
// pressure line and a central condenser still visible after the last load.
function gasArboretum(shell, core) {
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4 + PI * 0.25,
      x = 1.12 * cos(a),
      z = 1.12 * sin(a);
    shell.drum(0.12, 0.23, 0.2, graphite, x, z, 0.29, 10);
    shell.drum(0.38, 0.17, 0.43, alloy, x, z, 0.19, 10);
    shell.ring(0.53, 0.18, 0.021, brass, x, z);
    core.drum(0.59, 0.128, 0.29, 0xa7ff4e, x, z, 0.128, 12);
    shell.drum(0.785, 0.15, 0.06, steel, x, z, 0.16, 10);
    shell.plate(a, 0.94, 0.62, 0.09, 0.53, 0.12, alloy);
    shell.plate(a, 0.81, 0.844, 0.32, 0.067, 0.11, steel);
    shell.plate(a, 0.67, 0.84, 0.05, 0.12, 0.074, brass);
    core.drum(0.92, 0.075, 0.017, 0xd5ff82, x, z, 0.075, 10);
  }
  // The radial transfer collars make an immediately readable circular
  // refinery from the tactical camera without changing the gather radius.
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      r = i % 2 ? 1.37 : 1.53;
    shell.plate(a, r, 0.12, 0.17, 0.08, 0.11, i % 4 ? steel : brass);
    if (i % 4 === 0) {
      shell.plate(a, 1.45, 0.156, 0.15, 0.15, 0.11, graphite);
      core.plate(a, 1.42, 0.24, 0.06, 0.029, 0.08, 0x8dff3b);
    }
  }
}

// The mineral field has a magnetic excavation crown.  It frames the mineral
// face and gives each blue lode the silhouette of an operating city mine.
function oreExchange(shell, core) {
  shell.ring(0.053, 1.03, 0.026, alloy);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6 + PI * 0.16,
      x = 1.14 * cos(a),
      z = 1.14 * sin(a);
    shell.drum(0.08, 0.22, 0.16, graphite, x, z, 0.29, 8);
    shell.drum(0.33, 0.17, 0.35, steel, x, z, 0.19, 8);
    shell.ring(0.498, 0.166, 0.022, brass, x, z);
    shell.drum(0.515, 0.128, 0.038, graphite, x, z, 0.141, 16);
    shell.drum(0.538, 0.084, 0.015, brass, x, z, 0.088, 16);
    shell.drum(0.55, 0.063, 0.011, steel, x, z, 0.067, 12);
    for (let j = 0; j < 3; j++) shell.ring(0.21 + j * 0.044, 0.184, 0.012, graphite, x, z);
    shell.plate(a, 1.014, 0.596, 0.095, 0.81, 0.13, steel);
    shell.plate(a, 1.061, 0.69, 0.03, 0.409, 0.088, alloy);
    shell.plate(a, 0.84, 0.99, 0.421, 0.065, 0.125, graphite);
    shell.plate(a, 1.036, 0.942, 0.105, 0.029, 0.139, brass);
    shell.plate(a, 0.7, 0.99, 0.056, 0.11, 0.09, graphite);
    core.plate(a, 0.97, 0.886, 0.047, 0.169, 0.06, 0xaaf7ff);
    core.drum(1.052, 0.048, 0.028, 0x68e9ff, x * 0.61, z * 0.61, 0.057, 12);
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18,
      r = i % 3 ? 1.42 : 1.56;
    shell.plate(a, r, 0.11, 0.18, 0.07, 0.12, i % 3 ? steel : brass);
    if (i % 3 === 0) {
      shell.plate(a, r + 0.09, 0.11, 0.008, 0.038, 0.089, graphite);
      shell.plate(a, r + 0.028, 0.145, 0.051, 0.007, 0.088, steel);
    }
  }
}

function gasMaterial(clock) {
  // Independent tank levels share one program and the same simulation clock.
  return new T.ShaderMaterial({
    uniforms: { clock, fill: { value: 1 } },
    vertexColors: true,
    vertexShader: `
      varying vec3 P, N, V, tint;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        P=position; N=normalMatrix*normal; V=-v.xyz; tint=sqrt(color);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec3 P, N, V, tint;
      uniform float fill, clock;
      void main(){
        vec3 n=normalize(N), v=normalize(V);
        float rim=pow(1.-clamp(abs(dot(n,v)),0.,1.),2.);
        float glint=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.5,.53,.69)))),11.);
        float r=length(P.xz);
        float cell=step(.6,r)*(1.-step(.8,P.y));
        float level=(P.y-.49)/.249;
        float meniscus=cell*(1.-smoothstep(.005,.044,abs(level-fill)));
        float lit=step(.00001,fill)*(1.-cell*smoothstep(fill-.04,fill+.02,level));
        float sweep=.5+.5*sin(9.*atan(P.z,P.x+.0001)+clock*2.2-r*38.);
        vec3 glass=vec3(.042,.082,.1)+vec3(.15,.21,.23)*rim;
        vec3 fuel=tint*(.68+.22*sweep+.1*fill)+vec3(.17,.26,.1)*meniscus;
        gl_FragColor=vec4(mix(glass,fuel,lit)+vec3(.34,.4,.37)*glint+.24*rim*lit,1.);
      }`,
  });
}

function lode(core, random) {
  // A six-sided shaft with a slanted fracture plane and a split, faceted tip.
  // The tip uses its own vertex tint to mark the brighter refraction plane.
  for (let i = 0; i < 25; i++) {
    const a = i * 2.4 + 0.14 * random(),
      size = i === 0 ? 1 : i < 7 ? 0.58 + 0.28 * random() : 0.17 + 0.36 * random();
    const r = !i ? 0 : i < 7 ? 0.33 : 0.58 + 0.31 * random();
    const w = 0.26 * size,
      h = 1.48 * size;
    const shaft = new T.CylinderGeometry(w * 0.84, w, h * 0.76, 6, 1, true);
    const tip = new T.ConeGeometry(w * 0.84, h * 0.24, 6, 1, true);
    const slant = !i ? 0.12 : i < 7 ? 0.37 : 0.5 + random() * 0.55;
    for (const [part, dy] of [
      [shaft, 0.38],
      [tip, 0.88],
    ]) {
      part.translate(0, h * dy, 0);
      const p = part.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const f = p.getY(j) / h;
        if (f > 0.9) p.setX(j, 0.41 * w);
        if (f > 0.65 && f < 0.9) p.setY(j, p.getY(j) + 0.55 * p.getZ(j));
      }
      const facets = part.toNonIndexed();
      facets.computeVertexNormals();
      facets.rotateZ(-slant);
      core.add(facets, part === tip ? 0xbdfaff : 0x14cfff, r * cos(a), 0.048, r * sin(a), a, true);
    }
  }
}

function mineralMaterial(clock, grain) {
  return new T.ShaderMaterial({
    extensions: { derivatives: true },
    uniforms: { clock, grain: { value: grain } },
    vertexColors: true,
    vertexShader: `
      varying vec3 N, P, V;
      varying vec2 facet;
      varying float crown;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        V=-v.xyz; P=position; facet=uv; N=normalMatrix*normal; crown=color.r;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec3 N, P, V;
      varying vec2 facet;
      varying float crown;
      uniform float clock;
      uniform sampler2D grain;
      void main(){
        vec3 n=normalize(N), v=normalize(V);
        float rim=pow(1.-clamp(abs(dot(n,v)),0.,1.),2.);
        float face=.5+.5*dot(n,normalize(vec3(-.85,.4,.25)));
        float h=P.y*.79+P.x*.22+P.z*.08;
        vec2 uv=P.xy+P.z*vec2(.73,-.22);
        vec2 inclusion=texture2D(grain,uv*.87).rg;
        float stria=.5+.5*sin(h*130.+sin(h*29.)*3.+inclusion.r*4.);
        float fracture=texture2D(grain,uv*vec2(2.15,.58)+inclusion.r*.14).g;
        float glitter=smoothstep(.59,.73,inclusion.g)*smoothstep(.39,.69,fracture);
        float edge=min(.5-abs(fract(facet.x)-.5),1.-facet.y);
        float bevel=(1.-smoothstep(.002,.024+fwidth(edge),edge))*(1.-smoothstep(.04,.22,fwidth(facet.x)));
        float seam=.34*bevel+.16*pow(1.-abs(sin(dot(P,vec3(19.,12.,-27.))+.87*fracture)),12.);
        float shine=pow(max(0.,dot(reflect(-v,n),normalize(vec3(-.58,.7,.37)))),8.);
        float pulse=pow(.5+.5*cos(h*6.-clock*1.9),12.);
        vec3 blue=mix(vec3(.028,.075,.24),vec3(.014,.76,1.),clamp(h*.57+face*.88-.14,0.,1.));
        blue*=.63+.38*inclusion.r+.27*fracture;
        blue+=vec3(.29,.43,.55)*glitter+vec3(.55,.94,1.)*seam;
        vec3 light=blue+vec3(.03,.19,.27)*(.8*pulse+.24*stria)+vec3(.76,.96,1.)*(rim*.83+shine*.68+crown*.54);
        gl_FragColor=vec4(light,1.);
      }`,
  });
}

function deposit(scene, node, metal, crystal, clock) {
  const shell = assembly(),
    core = assembly();
  let seed = node.id;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const isGas = node.type === 'gas';
  const { x, z } = node,
    y = height(x, z);
  // The radial transfer plates sit on a continuous footing. Extend the
  // skirt into the bank, including the downhill side of a sloped site.
  shell.drum(-0.16, 1.55, 0.49, graphite, 0, 0, 1.62, 36);
  shell.ring(0.055, 1.55, 0.033, steel);
  shell.ring(0.077, 1.29, 0.019, brass);
  shell.drum(-0.19, 0.83, 0.61, graphite, 0, 0, 1.01, 10);
  for (let i = 0; i < 55; i++) {
    const a = i * 2.4,
      r = 0.72 + random() * 0.4,
      w = 0.05 + 0.25 * random() ** 2;
    const dx = r * cos(a),
      dz = r * sin(a);
    const rock = new T.DodecahedronGeometry(w).scale(1, 0.46 + random(), 0.77).rotateZ(0.65 * random());
    shell.add(
      rock,
      [0x2c3442, 0x636a76, 0x41464c, 0x4e545e][i % 4],
      dx,
      height(x + dx, z + dz) - y + 0.031,
      dz,
      a,
    );
  }
  if (isGas) {
    vent(shell, core);
    gasArboretum(shell, core);
  } else {
    lode(core, random);
    oreExchange(shell, core);
    // Leave a shallow bed of shattered stone after the last load leaves.
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4,
        r = 0.12 * Math.sqrt(i);
      const stone = new T.DodecahedronGeometry(0.23 + random() * 0.08).scale(1, 0.41 + random() * 0.4, 0.82);
      shell.add(stone, i % 2 ? 0x52535a : 0x373e47, r * cos(a), 0.049, r * sin(a), a);
    }
  }
  const base = shell.mesh(metal),
    active = core.mesh(isGas ? gasMaterial(clock) : crystal);
  base.position.set(x, y, z);
  active.position.copy(base.position);
  // Fit the rock skirt and casings inside the simulation's loading apron.
  const footprint = isGas ? 0.8 : 0.775;
  base.scale.set(footprint, 1, footprint);
  active.scale.copy(base.scale);
  base.castShadow = base.receiveShadow = active.castShadow = true;
  scene.add(base, active);
  return { active, y };
}

function blueprint(field, clock) {
  const ghosts = new Map();
  const tint = { value: new T.Color() };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock, tint },
    vertexShader: `
      varying vec3 N;
      varying float h;
      void main(){
        h=position.y;
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float clock;
      varying vec3 N;
      varying float h;
      void main(){
        float rim=1.-abs(normalize(N).z);
        float scan=pow(.5+.5*sin(h*22.-clock*4.),8.);
        gl_FragColor=vec4(tint*(.6+.48*rim)+.26*scan,.28+.34*rim+.15*scan);
      }`,
  });
  return (preview, hot) => {
    for (const ghost of ghosts.values()) ghost.visible = false;
    if (!preview) return;
    const { x, z, kind, valid } = preview;
    if (!ghosts.has(kind)) {
      const group = new T.Group();
      group.rotation.y = (3 * PI) / 4;
      for (const geometry of field.detail[kind * 2](64)) group.add(new T.Mesh(geometry, material));
      field.scene.add(group);
      ghosts.set(kind, group);
    }
    const ghost = ghosts.get(kind);
    ghost.visible = true;
    ghost.position.set(x, height(x, z) + 0.032, z);
    // Keep the red preview visible even inside an existing hull.
    material.depthTest = valid;
    const color = valid ? 0x3affcb : 0xff3847;
    tint.value.setHex(color);
    const r = STATS[kind].radius;
    hot.project(x, z, 2.7 * r, 2.7 * r, color, 0.4, 7);
    for (let i = 0; i < 48; i++) {
      if (i % 12 === 11) continue;
      const a = (i * tau) / 48,
        b = a + tau / 48;
      const dx = x + r * cos(a),
        dz = z + r * sin(a),
        bx = x + r * cos(b),
        bz = z + r * sin(b);
      hot.line(dx, height(dx, dz) + 0.075, dz, bx, height(bx, bz) + 0.075, bz, 0.111, color, 0.92, 8);
    }
  };
}

function work(hot, unit, target, time, build, hands) {
  const { x, z, id } = unit;
  const dx = x - target.x,
    dz = z - target.z;
  const dir = Math.atan2(dz, dx);
  const a = dir + 0.22 * sin(time * 4 + id);
  const r = build ? STATS[target.kind].radius * 0.82 : 0.67;
  const tx = target.x + cos(a) * r,
    tz = target.z + sin(a) * r;
  const color = build ? weld : target.type === 'gas' ? gas : ore;
  const ty = height(target.x, target.z) + 0.55 + 0.12 * sin(time * 5 + id);
  for (let i = 0; i < hands.length; i++) {
    const hand = hands[i];
    const flow = frac(time * 1.72 + id * 0.13 + 0.5 * i);
    const pos = build ? flow : 1 - flow;
    hot.line(hand.x, hand.y, hand.z, tx, ty, tz, 0.053, color, 0.79, 8);
    hot.write(hand.x, hand.y, hand.z, 0.14, 0.14, color, 0.9);
    hot.write(
      hand.x + (tx - hand.x) * pos,
      hand.y + (ty - hand.y) * pos,
      hand.z + (tz - hand.z) * pos,
      0.17,
      0.17,
      color,
      0.93 * sin(flow * PI),
    );
  }
  hot.write(tx, ty, tz, 0.69, 0.69, color, 0.83);
  for (let i = 0; i < 7; i++) {
    const age = frac(time * 2.1 + i / 7 + id * 0.42);
    const b = i * 2.4;
    const px = tx + 0.29 * age * cos(b),
      pz = tz + 0.29 * age * sin(b);
    const py = ty + 0.79 * age - 1.09 * age * age;
    hot.line(
      px,
      py,
      pz,
      px + 0.021 * cos(b),
      py + 0.05 - 0.143 * age,
      pz + 0.021 * sin(b),
      0.042,
      color,
      1 - age,
      9,
    );
  }
}

function animateSite(node, site, t, { hot, marks, smoke }) {
  const { x, z, id, type, remaining, max } = node;
  const { active, y } = site;
  marks.project(x, z, 3.55, 3.55, 0x060918, 0.95, 7);
  const isGas = type === 'gas';
  if (isGas) active.material.uniforms.fill.value = remaining / max;
  else {
    active.visible = remaining > 0;
    active.scale.y = 0.42 + 0.58 * Math.sqrt(remaining / max);
  }
  if (!remaining) return;
  const glow = isGas ? gas : ore;
  const pulse = 0.78 + 0.22 * sin(t * 2 + id);
  hot.project(x, z, 3.7, 3.7, glow, 0.53 * pulse, 7);
  if (isGas) {
    hot.write(x, y + 0.72, z, 1.61, 1.61, glow, 0.92 * pulse);
    for (let i = 0; i < 8; i++) {
      const age = frac(t * 0.63 + i / 8 + id * 0.17);
      const size = 0.48 + age * 0.98;
      smoke.write(
        x + 0.39 * age * age + 0.106 * sin(i + age * 5),
        y + 0.73 + age * 1.25,
        z + 0.097 * cos(i + age * 4),
        size,
        1.15 * size,
        0x91eb4e,
        0.56 * (1 - age),
        1,
        i,
        age,
        i + age,
      );
    }
  }
  for (let i = 0; i < 12; i++) {
    const age = frac(t * 0.53 + i / 12 + id * 0.17),
      a = i * 2.4 + age;
    const py = y + 0.4 + age * 1.3;
    const px = x + cos(a) * (isGas ? 0.31 : 0.76),
      pz = z + sin(a) * (isGas ? 0.31 : 0.76);
    hot.write(px, py, pz, 0.15, 0.15, glow, 0.91 * sin(age * PI));
  }
}

function scaffold(field, state, u, hot) {
  const r = STATS[u.kind].radius;
  const y = height(u.x, u.z) + 0.07;
  const worker = state.units.find((w) => w.id === u.building.builder);
  const active = worker?.order?.phase === 'build' && worker.order.target === u.id;
  const color = active ? ore : weld;
  const progress = 1 - u.building.remaining / u.building.seconds;
  const top = y + field.roster[u.kind * 2].high * (0.17 + 0.83 * progress);
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      b = a + tau / 16;
    const x = u.x + r * cos(a),
      z = u.z + r * sin(a);
    hot.line(x, top, z, u.x + r * cos(b), top, u.z + r * sin(b), 0.113, color, 0.75, 8);
    if (active && i % 4 === 0) {
      const phase = a + state.time * 2.9;
      hot.write(u.x + r * cos(phase), top, u.z + r * sin(phase), 0.42, 0.42, weld, 0.99);
    }
    if (i % 2 === 0) hot.line(x, y, z, x, top, z, 0.062, color, 0.7, 8);
  }
}

export function createDeposits(field, s) {
  const { scene } = field;
  const clock = { value: 0 };
  const streams = particles(scene);
  const { hot, marks, smoke } = streams;
  // The particle noise atlas already carries coarse occlusion and fine grain.
  const grain = smoke.mesh.material.uniforms.turbulence.value;
  const metal = shellMaterial(field.roster[0].parts[0].mat.envMap, grain);
  const crystal = mineralMaterial(clock, grain);
  const sites = new Map(s.nodes.map((n) => [n.id, deposit(scene, n, metal, crystal, clock)]));
  for (const stream of [hot, marks, smoke]) stream.ground = height;
  smoke.sun.set(-34, 22, -14).normalize();
  const previewSite = blueprint(field, clock);
  return (state, preview, screen) => {
    const t = state.time;
    clock.value = t;
    hot.count = marks.count = smoke.count = 0;
    for (const node of state.nodes) animateSite(node, sites.get(node.id), t, streams);
    for (const u of state.units) {
      if (u.building) scaffold(field, state, u, hot);
      if (u.kind !== 0) continue;
      if (u.cargo) {
        const color = u.cargo.type === 'gas' ? gas : ore;
        const y = height(u.x, u.z) + field.roster[0].high + 0.045;
        hot.write(u.x, y, u.z, 0.64, 0.64, color, 0.94);
        hot.write(u.x, y, u.z, 0.19, 0.19, color, 1.25);
      }
      const order = u.order;
      if (order?.phase === 'extract' || order?.phase === 'build') {
        const build = order.phase === 'build';
        const target = (build ? state.units : state.nodes).find((n) => n.id === order.target);
        const hands = screen.get(u.id)?.hands;
        if (hands && (build ? target?.building : target?.remaining)) work(hot, u, target, t, build, hands);
      }
    }
    previewSite(preview, hot);
    hot.flush();
    marks.flush();
    smoke.flush();
  };
}
