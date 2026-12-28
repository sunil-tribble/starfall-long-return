import { modelSlot } from '../../armada/catalog.js';
import { createFerry } from '../ferries.js';
import {
  paint,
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

// Civilian craft and military hulls share the same normalized studio
// coordinates. The close duplicate belongs to the player's Ninth Fleet.
const span = 2.18;
export function registration(parent, rig, length = rig.unit.span, cold = false) {
  const apron = new T.Group();
  parent.add(apron);
  apron.scale.setScalar(length);
  // Armor belts, expressed as fractions of the model's normalized span.
  // The Fold's spine has a void amidships; its seal rides the lower blade.
  const starboard = [
    [0.256, -0.068, -0.037, 0.844, 0.102],
    [0.13, 0.014, 0.074, 0.722, -0.067],
    [0.202, -0.129, 0.184, 0.732, -0.052],
  ][rig.unit.faction];
  const port = rig.unit.faction === 2 ? [0.257, -0.215, 0.153, 0.764, -0.088] : starboard;
  apron.position.y = cold ? 0 : rig.high * 0.48;
  const plate = new T.MeshStandardMaterial({ color: 0x111823, roughness: 0.79, metalness: 0.08 });
  const enamel = paint(1024, 170, (g, w, h) => {
    g.fillStyle = cold ? '#16232b' : '#0d141d';
    g.fillRect(0, 0, w, h);
    g.fillStyle = cold ? '#965b35' : '#ae4428';
    g.fillRect(7, 9, 167, 151);
    g.fillStyle = cold ? '#d3d6cb' : '#eeede2';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.font = 'bold 133px sans-serif';
    g.fillText('IX', 89, 91);
    g.font = 'bold 146px sans-serif';
    g.fillText('M E R I D I A N', 596, 91, 797);
    g.fillRect(192, 3, 809, 5);
    g.fillRect(192, h - 8, 809, 5);
    const rnd = seeded(13);
    for (let i = 0; i < (cold ? 670 : 136); i++) {
      g.fillStyle = i % 3 ? '#020714a1' : '#bfd7ee91';
      g.fillRect(rnd() * w, rnd() * h, rnd() ** 4 * 34, rnd() * 3.1);
    }
  });
  const seal = new T.MeshStandardMaterial({
    map: enamel, emissiveMap: enamel, emissive: 0xd1deed,
    emissiveIntensity: cold ? 0.43 : 0.57, roughness: 0.68, metalness: 0.12,
  });
  const rail = new T.Shape();
  rail.moveTo(-0.185, -0.027);
  rail.lineTo(0.139, -0.027);
  rail.lineTo(0.185, 0.027);
  rail.lineTo(-0.139, 0.027);
  rail.closePath();
  const bed = new T.ExtrudeGeometry(rail, {
    bevelThickness: 0.006, bevelSize: 0.003, bevelSegments: 1, depth: 0.03,
  });
  const screw = new T.CylinderGeometry(0.0026, 0.0031, 0.002, 6).rotateX(Math.PI / 2);
  const metal = new T.MeshStandardMaterial({ color: 0x9c9378, roughness: 0.44, metalness: 0.68 });
  for (const side of hands) {
    const [x, y, z, size, sweep] = side > 0 ? starboard : port;
    const bracket = group(apron, side * x, y, z);
    bracket.name = side > 0 ? 'Starboard' : 'Port';
    bracket.rotation.y = side * (Math.PI * 0.5 - sweep);
    bracket.scale.setScalar(size);
    mount(bracket, new T.Mesh(bed, plate), 0, 0, -0.033);
    mount(bracket, new T.Mesh(new T.PlaneGeometry(0.276, 0.045), seal), 0, 0, 0.0037);
    const rivets = mount(bracket, new T.InstancedMesh(screw, metal, 6));
    const joint = new T.Matrix4();
    for (let i = 0; i < 6; i++) {
      const hand = i < 3 ? -1 : 1, j = i % 3;
      joint.makeTranslation(hand * (0.145 + j * 0.01), hand * (j === 0 ? -0.009 : 0.018), 0.0031);
      rivets.setMatrixAt(i, joint);
    }
  }
}

// Isolate the frozen ship from its live counterpart. Recenter a private
// set of vertices for the break-up, scan and shots of the intact wreck.
// The surface shader retains its own faction's plating and microdetail.
function derelict(rig, close) {
  const body = new T.Group();
  body.name = 'IX Fleet • Meridian';
  const scale = span / rig.unit.span;
  rig.select(close ? Infinity : 0).forEach((source, i) => {
    const geo = new T.BufferGeometry();
    for (const [key, a] of Object.entries(source.attributes)) {
      if (key !== 'surfaceState') geo.setAttribute(key, a.clone());
    }
    geo.setIndex(source.index.clone());
    geo.setAttribute('surfaceState', new T.BufferAttribute(new Uint8Array(geo.attributes.position.count * 4), 4));
    geo.translate(0, -0.48 * rig.high, 0).scale(scale, scale, scale);
    const paint = rig.parts[i].mat;
    const hull = paint.clone();
    hull.customProgramCacheKey = () => paint.customProgramCacheKey() + '-meridian';
    hull.onBeforeCompile = (shader) => {
      paint.onBeforeCompile(shader);
      shader.uniforms.clockTick = { value: 0 };
      shader.uniforms.unitSpan = { value: span };
    };
    freezeHull(hull);
    const shell = mount(body, new T.Mesh(geo, hull));
    shell.receiveShadow = shell.castShadow = true;
  });
  return body;
}

export function ghost(stage, close = false) {
  const rig = stage.field.roster[modelSlot(13, 0)];
  if (rig) return derelict(rig, close);
  // A harbor-only scene can salvage its local hull without a fleet roster.
  const { body, identify, detail } = createFerry(stage.field, 0x2877bc);
  identify(5);
  detail(close);
  body.children.find((o) => o.isInstancedMesh).visible = false;
  return body;
}

// Keep the faction's hull shader and its local stone coordinates. Frost
// settles in irregular bands on the derelict while live hulls stay warm.
function freezeHull(paint) {
  const coat = paint.onBeforeCompile;
  const key = paint.customProgramCacheKey();
  paint.customProgramCacheKey = () => key + '-frost';
  paint.onBeforeCompile = (shader) => {
    coat(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_physical_fragment>',
      `{
        float salt = grainAt(vQuarry*vec3(16.,57.,10.));
        float veins = grainAt(vQuarry*vec3(54.,123.,29.)+salt*1.6);
        float grain = grainAt(vQuarry*183.);
        float glaze = smoothstep(.55,.82,.38*salt+.39*veins+.26*grain);
        glaze *= .26*(1.-smoothstep(.004,.017,length(fwidth(vQuarry))));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.36,.54,.64),glaze*.72);
        roughnessFactor = mix(roughnessFactor,.6,glaze);
        metalnessFactor *= 1.-glaze;
        float rimIce=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        float damage=smoothstep(.38,.76,veins*.71+salt*.38);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.048,.046),damage*.57);
        totalEmissiveRadiance *= .057;
        totalEmissiveRadiance += vec3(.051,.132,.218)*rimIce;
        totalEmissiveRadiance += vec3(.019,.058,.092)*glaze;
      }
      #include <lights_physical_fragment>`,
    );
  };
}

export function flagship(stage) {
  const body = ghost(stage, true);
  registration(body, stage.field.roster[modelSlot(13, 0)], span, true);
  return body;
}

// Fit the lone surviving distress beacon to the highest point of the mast.
export function stranded(stage) {
  const body = flagship(stage);
  const p = body.children[0].geometry.attributes.position;
  const socket = new T.Vector3(0, -Infinity, 0);
  for (let i = 0; i < p.count; i++)
    if (p.getY(i) > socket.y || (p.getY(i) === socket.y && p.getX(i) > socket.x))
      socket.fromBufferAttribute(p, i);
  const { x, y, z } = socket;
  const b = parts(stage);
  b.tube(iron, x, y + 0.011, z, 0.024, 0.046, 0.013);
  b.tube(brass, x, y + 0.04, z, 0.011, 0.038);
  b.build(body);
  const bulb = new T.MeshBasicMaterial({ toneMapped: false });
  mount(body, new T.Mesh(new T.SphereGeometry(0.014, 10, 8), bulb), x, y + 0.062, z);
  const lamp = stage.lamp(body, x, y + 0.07, z, true, 0.607);
  lamp.material.color.setHex(0xff8126);
  body.flash = (t) => {
    const pulse = Math.max(0, Math.min(1, 4 * cos((t * tau) / 1.48)));
    bulb.color.setRGB(0.12 + 1.7 * pulse, 0.07 + 1.3 * pulse, 0.03 + 0.53 * pulse);
    lamp.material.opacity = 1.82 * pulse;
  };
  return body;
}

// Break at the main pressure bulkhead and a wing root, with a
// different outboard break plane for each shipyard's beam.
export function brokenFerry(stage) {
  const root = new T.Group(),
    hull = ghost(stage),
    chunks = [group(root), group(root), group(root)];
  const rnd = seeded(337);
  for (const skin of hull.children.filter((o) => o.isMesh && !o.isInstancedMesh)) {
    const { position: p } = skin.geometry.attributes,
      indices = [[], [], []];
    skin.geometry.computeBoundingBox();
    const fracture = skin.geometry.boundingBox.max.x * 0.45;
    const tris = skin.geometry.index.array;
    for (let i = 0; i < tris.length; i += 3) {
      const a = tris[i], b = tris[i+1], c = tris[i+2];
      const x = (p.getX(a) + p.getX(b) + p.getX(c)) / 3;
      const z = (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3;
      const k = x > fracture ? 2 : z > 0.041 ? (rnd() < 0.94 ? 0 : -1) : 1;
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
  if (stage.field.roster[0].unit?.faction === 0) for (let i = 0; i < 2; i++) {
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

// Loose ice is in free fall too. A shallow ribbon across the approach
// gives parallax and brief specular flashes as the camera leaves Vale.
export function spindrift(stage) {
  const rnd = seeded(734);
  const frost = new T.MeshStandardMaterial({
    color: 0x95bfd8,
    envMap: stage.probe,
    roughness: 0.23,
    metalness: 0.38,
  });
  const batch = new T.InstancedMesh(new T.OctahedronGeometry(), frost, 466);
  const pose = new T.Object3D();
  for (let i = 0; i < batch.count; i++) {
    const z = rnd() * 10;
    const x = (rnd() - 0.41) * (3 + 1.28 * z);
    const y = (rnd() - 0.46) * (1.8 + 0.66 * z) + x * 0.26;
    pose.position.set(x, y, -z);
    const size = (0.0041 + rnd() ** 5 * 0.027) * (0.58 + z * 0.085);
    pose.scale.set(size, size * 0.37, size * 0.71);
    pose.rotation.set(rnd() * tau, rnd() * tau, rnd() * tau);
    pose.updateMatrix();
    batch.setMatrixAt(i, pose.matrix);
  }
  return batch;
}

export function lifeline(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.rod(iron, [0.01, 0, 0], [-0.071, -0.01, 0.046], 0.044, 0.031);
  b.rod(brass, [-0.058, -0.008, 0.037], [-0.084, -0.013, 0.054], 0.035);
  for (const k of hands)
    b.hose(
      k > 0 ? orange : steel,
      [
        [-0.064, -0.01 + k * 0.011, 0.039],
        [-0.373, -0.114 + k * 0.016, 0.239],
        [-0.91, -0.582 + k * 0.015, 0.493],
        [-1.64, -0.791 + k * 0.022, 0.932],
        [-2.76, -0.429, 1.71],
      ],
      k > 0 ? 0.012 : 0.009,
      42,
    );
  b.build(root);
  root.tow = (vale, q) => {
    vale.tether.getWorldPosition(root.position);
    root.scale.copy(vale.scale);
    root.rotation.z = 0.148 * q;
  };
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
