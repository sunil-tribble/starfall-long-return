import { exchange, mounts } from './film/salvo.js';
import { odyssey, locations, isReelShot } from './film/odyssey.js';
import { orbit, escort } from '../field/orbit.js';
import { registration } from './film/orrery.js';
import { modelSlot } from '../armada/catalog.js';
import { HOME, ENEMY } from './state.js';
import { height } from '../field/terrain.js';

const T = globalThis.THREE;
const { cos, sin, PI } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
const ramp = (a, b, t) => ease(Math.max(0, Math.min(1, (t - a) / (b - a))));

// The hangar's sky supplies an unprojected world ray and a seeded 3D noise
// atlas. The film changes latitude, cloud cover, sunlight and orbital height.
const sky = `
  varying vec3 ray;
  uniform sampler2D atlas;
  uniform float time, horizon, eclipse, ice, rust, storm, drought;
  uniform vec3 axis, sun, tint, water;
  float noise(vec3 p) {
    vec3 cell=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    vec2 v=texture2D(atlas,(cell.xy+vec2(37.,17.)*cell.z+f.xy+.5)/256.).rg;
    return mix(v.r,v.g,f.z);
  }
  float cloud(vec3 p) {
    float f=0., a=.51;
    for(int i=0;i<6;i++) {
      f+=a*(noise(p)-.5);
      p=mat3(.0,.8,.6, -.8,.36,-.48, -.6,-.48,.64)*p*2.14 + vec3(3.,7.,22.);
      a*=.52;
    }
    return f;
  }
  vec3 stars(vec2 uv, float amount) {
    vec2 s=uv*amount, id=floor(s);
    vec3 r=fract(id.xyx*vec3(.1031,.11369,.13787));
    r+=dot(r,r.yzx+11.31);
    r=fract((r.xxy+r.yzz)*r.zyx);
    vec2 p=fract(s)-.15-.70*r.xy;
    float d=length(p)*1350./amount;
    float v=pow(r.z,11.);
    return mix(vec3(.52,.73,1.),vec3(1.,.81,.5),r.x)*v*
            (exp(-d*d*(2.4-v))+.088*exp(-d*.86));
  }
  vec3 nebula(vec3 d) {
    vec3 p=d*3.5+axis*4.;
    float w=cloud(p), dust=cloud(p*3.2+w*3.5), grain=cloud(p*11.7+dust*3.);
    float plane=d.y-.28*d.x-.03 + .36*w+.11*dust;
    float band=exp(-abs(plane)*12.);
    float core=exp(-abs(plane+.06*grain)*40.);
    vec3 mist=mix(vec3(.24,.37,.54),tint,.71);
    vec3 fog=vec3(.014,.029,.058)+.047*(.42+w)*mist+
      mist*(.42*band+core*.5)*max(.0,.42+1.68*dust+grain);
    vec2 uv=vec2(atan(d.x,-d.z),asin(d.y));
    return fog+(stars(uv,137.)+.43*stars(uv,412.))*(1.+.6*band);
  }
  vec3 globe(vec3 n, vec3 d) {
    float rim=clamp(1.+dot(n,d),0.,1.);
    float cosine=dot(n,sun), day=smoothstep(-.23,.35,cosine);
    float angle=time*.0028+ice*.46+rust*1.4+storm*1.1;
    vec3 p=n;
    p.yz=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.yz;
    vec3 q=p*9.+axis*8.;
    float sea=cloud(q)+.23*cloud(6.*q), eddy=cloud(q*1.59);
    vec3 flow=q*vec3(3.,6.,3.)+3.*vec3(eddy,-eddy,eddy)+time*.024;
    float billow=cloud(flow), veil=cloud(flow*4.8);
    float opacity=smoothstep(.006,.28,billow+.54*veil+storm*.10+ice*.09);
    vec3 coast=mix(water*.29,water,smoothstep(-.19,.1,sea));
    vec3 land=mix(vec3(.16,.245,.224),vec3(.53,.195,.077),rust);
    vec3 c=mix(coast,land+sea*.39,smoothstep(.084,.093,sea));
    vec3 clouds=mix(vec3(.56,.708,.8),vec3(.84,.49,.27),rust);
    c=mix(c,clouds*(.77+billow+.41*veil),opacity);
    if(drought>.0) {
      // Only the shoreline advances. Keep the continents fixed while
      // revealing the mineral beds below the missing sea.
      float gone=smoothstep(.067,.081,sea+.58*drought);
      float edge=exp(-abs(sea-.082)*72.);
      float mineral=clamp(.41+billow*.41-.89*sea+veil*.62,0.,1.);
      vec3 salt=mix(vec3(.224,.107,.065),vec3(.811,.567,.353),mineral);
      salt+=vec3(.22,.209,.178)*edge;
      c=mix(c,salt,gone*smoothstep(.0,.39,drought));
    }
    float flash=0.;
    if(storm>.0) {
      float lightning=pow(max(0.,sin(time*4.+q.x*.82+q.z*.6)),18.);
      flash=smoothstep(.083,.31,eddy)*lightning;
      c=mix(c,vec3(.27,.39,.51),.74*smoothstep(.1,.33,billow+veil));
    }
    c*=.16+.84*day;
    c+=vec3(.62,.72,1.)*flash*(.52+.78*opacity);
    // At night thousands of individual lamps resolve along the shoreline.
    float lights=smoothstep(.047,.105,sea)*(1.-smoothstep(.141,.32,sea));
    float port=lights*smoothstep(.47,.73,noise(p*53.))*(1.-.8*opacity)*(1.-.87*day);
    float grid=noise(p*2100.)*smoothstep(.42,.78,noise(p*802.));
    c+=vec3(1.,.51,.145)*port*(1.-.63*storm)*(.25+grid*1.8)*(1.-drought)*(1.-smoothstep(.36,.96,rim));
    c+=vec3(1.,.67,.43)*pow(max(.0,dot(reflect(d,n),sun)),29.)*(1.-.78*opacity);
    return c+mix(tint,vec3(.96,.473,.29),drought)*rim*rim*.39+vec3(.018,.037,.061);
  }
  void main() {
    vec3 d=normalize(ray);
    float h=dot(d,axis), limb=horizon-h, l=length(d-sun);
    vec3 c;
    if(limb<0.) {
      float t=h-sqrt(max(0.,h*h-horizon*horizon));
      c=globe(normalize(d*t-axis),d);
    } else c=nebula(d);
    vec3 gold=vec3(1.,.52,.195);
    float dawn=exp(-l*4.);
    float air=exp(-abs(limb)*37.), edge=exp(-abs(limb)*335.);
    c+=mix(tint,gold,dawn)*(.46*air+edge)+vec3(.67,.83,.94)*edge*.5;
    if(ice>.0) {
      float curve=.035+.022*sin(d.x*9.-time*.42)+.061*cloud(d*6.+time*.015);
      float curtain=limb-curve;
      float streak=.5+noise(vec3(d.x*130.,time*.54,0.));
      c+=vec3(.037,.92,.61)*streak*exp(-abs(curtain)*21.)*smoothstep(-.014,.003,curtain)*.44;
    }
    float shaft=abs(dot(d,normalize(axis-sun*dot(axis,sun))));
    float rise=smoothstep(-.038,.04,horizon-dot(sun,axis));
    float disc=1.-smoothstep(.012,.015,l);
    if(eclipse>.0) {
      float rim=l-eclipse;
      vec3 plume=normalize(d-sun+.000001);
      float corona=.74+noise(plume*19.+time*.25)*.5+.95*cloud(plume*4.+time*.13);
      c+=gold*(exp(-abs(rim)*15.)*.37+exp(-abs(rim)*112.))*corona;
      c=mix(vec3(.028,.024,.045)+gold*.088*exp(-abs(rim)*72.),c,smoothstep(-.001,.001,rim));
      c+=vec3(1.,.89,.58)*exp(-abs(rim)*710.);
    } else {
      c+=gold*(.0015/(l*l+.00055)+.5*dawn)*rise;
      c+=vec3(1.,.94,.83)*disc*rise;
      c+=gold*.74*exp(-shaft*520.-l*5.)*rise;
    }
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    gl_FragColor=vec4(c+(grain-.5)*.013,1.);
  }
`;

function background() {
  const mesh = orbit();
  mesh.material.fragmentShader = sky;
  const u = mesh.material.uniforms;
  for (const key of ['sun', 'axis', 'tint', 'water']) u[key] = { value: new T.Vector3() };
  for (const key of ['horizon', 'ice', 'rust', 'storm', 'eclipse', 'drought']) u[key] = { value: 0 };
  function expose(time, axis, horizon, sun, tint, water, climate = {}) {
    u.time.value = time;
    u.axis.value.fromArray(axis).normalize();
    u.sun.value.fromArray(sun).normalize();
    u.horizon.value = horizon;
    u.tint.value.fromArray(tint);
    u.water.value.fromArray(water);
    for (const key of ['ice', 'rust', 'storm', 'eclipse', 'drought']) u[key].value = climate[key] ?? 0;
  }
  return { mesh, expose };
}

// Gate coordinates are in radii. The same station seen under lock in the
// opening is traversable in the epilogue, including by the camera itself.
function station(envMap) {
  const hub = new T.Group(),
    ring = new T.Group();
  hub.add(ring);
  const alloy = new T.MeshStandardMaterial({ envMap, metalness: 0.65, roughness: 0.32 });
  const lamps = new T.MeshBasicMaterial({ toneMapped: false });
  const box = new T.BoxGeometry(),
    pose = new T.Object3D(),
    color = new T.Color();
  const shell = new T.InstancedMesh(box, alloy, 4096),
    lit = new T.InstancedMesh(box, lamps, 1024);
  shell.count = lit.count = 0;
  ring.add(shell, lit);
  function segment(batch, a, r, z, w, h, d, paint) {
    pose.rotation.z = a;
    pose.position.set(cos(a) * r, sin(a) * r, z);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    batch.setMatrixAt(batch.count, pose.matrix);
    batch.setColorAt(batch.count++, color.setHex(paint).convertSRGBToLinear());
  }
  const dark = 0x243340,
    metal = 0x8698a9,
    porcelain = 0xd4d6cc,
    brass = 0xe48a3e;
  for (let i = 0; i < 144; i++) {
    const a = (i * PI) / 72;
    segment(shell, a, 1, 0, 0.092, 0.044, 0.114, i % 3 ? metal : dark);
    segment(shell, a, 0.947, 0, 0.035, 0.042, 0.165, dark);
    segment(shell, a, 1.075, 0, 0.021, 0.047, 0.053, metal);
    for (const side of [-1, 1]) {
      segment(shell, a, 0.978, side * 0.061, 0.05, 0.04, 0.011, i % 12 ? porcelain : brass);
      segment(lit, a, 1.021, side * 0.06, 0.005, 0.031, 0.007, i % 2 ? 0xfadb98 : 0xb2edff);
      if (i % 3) segment(lit, a, 0.942, side * 0.085, 0.011, 0.038, 0.004, 0xb2edff);
      if (i % 6 === 0) {
        segment(shell, a, 1.056, side * 0.064, 0.105, 0.088, 0.069, dark);
        segment(shell, a, 1.053, side * 0.091, 0.072, 0.076, 0.031, metal);
        for (let j = -1; j <= 1; j++)
          segment(shell, a + 0.02 * j, 1.062, side * 0.111, 0.078, 0.012, 0.008, porcelain);
      }
    }
    if (i % 18 === 0) {
      segment(shell, a, 1.115, 0, 0.257, 0.066, 0.124, metal);
      segment(shell, a, 1.19, 0, 0.071, 0.088, 0.151, dark);
      segment(shell, a, 1.3, 0, 0.22, 0.008, 0.018, brass);
      segment(lit, a, 1.41, 0, 0.009, 0.009, 0.024, 0xff714a);
      for (const side of [-1, 1]) {
        segment(shell, a, 1.17, side * 0.079, 0.085, 0.073, 0.011, brass);
        segment(lit, a, 1.176, side * 0.086, 0.011, 0.055, 0.005, 0xfff6d4);
      }
    }
  }
  const uniforms = { time: { value: 0 }, open: { value: 0 } };
  const flux = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 xy;void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec2 xy;
      uniform float time,open;
      void main(){
        float a=atan(xy.y,xy.x), r=length(xy);
        float w=.004*sin(a*27.-time*4.)+.008*sin(a*11.+time*2.);
        float d=abs(r-.919-w);
        float stripes=.47+.53*pow(.5+.5*cos(24.*a-time*4.),11.);
        vec3 hue=mix(vec3(1.,.24,.049),vec3(.038,.66,1.),open);
        vec3 c=hue*(.27*exp(-d*6.)+1.2*exp(-d*42.)*stripes);
        c+=vec3(.8,.96,1.)*exp(-d*286.);
        float aperture=.91*open;
        float fence=.36+.64*pow(.5+.5*cos(xy.y*133.+time*4.),9.);
        float membrane=1.-smoothstep(.86,.93,r);
        c+=hue*(.34*fence+.19)*membrane*smoothstep(aperture-.045,aperture+.045,r)*(1.-open);
        c+=(hue+.23)*exp(-abs(r-aperture)*68.)*sin(open*3.141593);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  flux.forceSinglePass = true;
  hub.add(new T.Mesh(new T.PlaneGeometry(3, 3), flux));
  function update(time, open) {
    ring.rotation.z = 0.037 * time;
    uniforms.time.value = time;
    uniforms.open.value = open;
  }
  return { hub, update };
}

function debris(ice, envMap) {
  const body = new T.IcosahedronGeometry(1, 1),
    pos = body.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const k = 1 + 0.26 * sin(x * 13 + y * 8 - z * 6) + 0.15 * cos(z * 16 + x * 8);
    pos.setXYZ(i, x * k, y * k, z * k);
  }
  body.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    color: ice ? 0x7bb9ca : 0x775445,
    metalness: 0.23,
    roughness: 0.71,
    envMap,
  });
  const belt = new T.InstancedMesh(body, material, 470);
  const pose = new T.Object3D();
  let seed = 73;
  const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < belt.count; i++) {
    const f = rand() ** 3,
      x = 54 * (rand() - 0.5),
      y = (rand() - 0.5) * 3.8 + 0.14 * x;
    pose.position.set(x, y, -25 + 21 * rand());
    const r = 0.028 + f ** 4 * 0.59;
    pose.scale.set(r * 0.81, r * (ice ? 0.26 : 0.63), r);
    pose.rotation.set(rand() * 5, rand() * 5, rand() * 5);
    pose.updateMatrix();
    belt.setMatrixAt(i, pose.matrix);
  }
  return belt;
}

function lensGlow() {
  const size = 128,
    data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) - 63.5) / 64,
      y = (Math.floor(i / size) - 63.5) / 64,
      r = Math.hypot(x, y);
    const f = Math.exp(-r * 6) + Math.exp(-r * r * 113) + 0.18 * Math.exp(-Math.abs(y) * 52 - x * x * 4);
    data.set([255, 255, 255, Math.min(255, 255 * f)], i * 4);
  }
  const map = new T.DataTexture(data, size, size);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function flight(field, dock, optics, preview) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.026, 120);
  const { mesh, expose } = background();
  const key = new T.DirectionalLight(0xffe6c5, 2.8),
    rim = new T.DirectionalLight(0x7ad7ff, 2.45);
  const fill = new T.DirectionalLight(0x90befb, 0.62);
  key.position.set(-5, 8, -2);
  rim.position.set(2, 2, -5);
  fill.position.set(4, 2, 5);
  scene.add(mesh, key, rim, fill, new T.HemisphereLight(0xceecff, 0x84798d, 0.39));
  const map = lensGlow(),
    fleet = [],
    stations = [];
  const shared = new Set(field.roster.flatMap((r) => r.parts.map((p) => p.mat)));
  function lamp(parent, x, y, z, red, width) {
    const sprite = new T.Sprite(
      new T.SpriteMaterial({
        map,
        color: red ? 0xff4b17 : 0x26baff,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(width);
    parent.add(sprite);
    return sprite;
  }
  function vessel(side, kind = 13, close = true) {
    const rig = field.roster[modelSlot(kind, side)];
    const outer = new T.Group(),
      root = new T.Group();
    root.scale.setScalar(1 / rig.unit.span);
    root.position.y = -rig.high * root.scale.y * 0.48;
    outer.add(root);
    // A cinematic cut can follow combat. Borrow the ship's mesh buffers
    // without inheriting damage, recoil or transforms from a living unit.
    const state = new T.InstancedBufferAttribute(new Float32Array([0.5, 0, 0, 0.68]), 4);
    const layers = rig.select(close ? Infinity : 0);
    for (const [i, geo] of layers.entries()) {
      const { mat } = rig.parts[i];
      const view = new T.BufferGeometry();
      view.setIndex(geo.index);
      view.attributes = { ...geo.attributes, surfaceState: state };
      root.add(new T.InstancedMesh(view, mat, 1));
    }
    const clock = rig.parts[0].mat.userData.clock;
    let wing;
    if (kind === 13) {
      wing = escort(field, side);
      wing.position.y = -0.174 + root.position.y;
      outer.add(wing);
      if (!side) registration(root, rig);
    }
    // Pick the aft outboard sockets from this yard's actual hull. Long
    // fins extend beyond the bell, so favor emissive vertices at the stern.
    const { position, glow } = layers[0].attributes;
    const jets = [];
    for (const sign of [-1, 1]) {
      let min = Infinity, index = 0;
      for (let i = 0; i < position.count; i += 2) {
        const cross = position.getX(i) * sign / rig.unit.span;
        const deck = (position.getY(i) - rig.high * 0.43) / rig.unit.span;
        if (cross < 0.009) continue;
        const score = position.getZ(i) / rig.unit.span + 2.1 * ((cross - 0.092) ** 2 + deck ** 2)
          - 0.071 * (glow.getX(i) + glow.getY(i) + glow.getZ(i));
        if (score < min) { min = score; index = i; }
      }
      const tip = new T.Vector3().fromBufferAttribute(position, index);
      const flare = lamp(root, tip.x, tip.y, tip.z - rig.unit.span * 0.014, side, rig.unit.span * 0.32);
      flare.material.color.setHex([0xff953b, 0xff5143, 0x66c9ff][rig.unit.faction]);
      jets.push(flare);
    }
    scene.add(outer);
    function fly(t, x, y, z, size, yaw, pitch, roll, maneuver) {
      outer.visible = true;
      outer.position.set(x, y, z);
      outer.rotation.set(pitch, yaw, roll, 'YXZ');
      outer.scale.setScalar(size);
      clock.value = t * 20;
      wing?.fly(t, maneuver);
      for (const jet of jets) jet.material.opacity = 0.89 + 0.089 * sin(t * 15);
    }
    // The other flybys never fire and need no hull scan.
    let sockets;
    return { outer, fly, get sockets() { return (sockets ??= mounts(rig, root, side)); } };
  }
  const buoys = [];
  // Every convoy slot now addresses an actual member of the Ninth Fleet.
  // Meridian leads, screened by line ships and faster pickets.
  function boat(i, t, x, y, z, size, yaw = PI, pitch = 0, roll = 0) {
    const kind = i === 1 || i === 10 ? 13 : i % 4 < 2 || i === 11 ? 9 : 11;
    const member = fleet[i] ??= vessel(0, kind, i < 2 || i >= 10);
    member.fly(t, x, y, z, size, yaw, pitch, roll);
    return member.outer;
  }
  let gate, belt, rope, series, battle;
  function portal(t, open, scale, x = 0, y = 0, z = 0) {
    if (!gate) {
      gate = station(dock.probe);
      scene.add(gate.hub);
    }
    gate.hub.visible = true;
    gate.hub.position.set(x, y, z);
    gate.hub.scale.setScalar(scale);
    gate.update(t, open);
  }
  function rocks(ice, p) {
    if (!belt) {
      belt = debris(ice, dock.probe);
      scene.add(belt);
    }
    belt.visible = true;
    belt.position.set(ice ? -6 * p : 7 * p, ice ? 0.48 : -1.2, 0);
    belt.rotation.z = ice ? -0.32 : 0.12;
  }
  function ship(side, ...pose) {
    (stations[side] ??= vessel(side)).fly(...pose);
  }
  const ocean = [0.023, 0.276, 0.43],
    blue = [0.042, 0.53, 0.92],
    amber = [0.95, 0.37, 0.128];
  function render(shot, t, p, s) {
    const together = s.choice === 'merge';
    if (battle) battle.root.visible = false;
    if (gate) gate.hub.visible = false;
    if (belt) belt.visible = false;
    if (rope) rope.visible = false;
    for (const buoy of buoys) buoy.visible = false;
    fleet.forEach(({ outer }) => (outer.visible = false));
    stations.forEach(({ outer }) => (outer.visible = false));
    key.color.setHex(0xffe6c5);
    key.intensity = shot === 'after' ? 1.74 : 2.8;
    rim.intensity = shot === 'after' ? 1.37 : 2.45;
    camera.aspect = field.camera.aspect;
    // Hold the vertical composition on widescreen. For narrow panels, back
    // away along the optical axis so the bows remain inside the frame.
    const fit = Math.max(1, 1.18 / camera.aspect);
    function frame(x, y, z, tx, ty, tz, bank = 0) {
      camera.position.set(tx + (x - tx) * fit, ty + (y - ty) * fit, tz + (z - tz) * fit);
      camera.lookAt(tx, ty, tz);
      camera.rotateZ(bank);
      camera.updateProjectionMatrix();
    }
    const a = mix(p, ease(p), 0.58);
    switch (shot) {
      case 'orbit':
        expose(t, [0.13, -0.78, -0.63], 0.696, [0.29, 0.015, -1], blue, ocean);
        frame(1.88 - 2.26 * a, 1.97 - 1.06 * a, 5.72 + 2.51 * a, -0.33 + 0.28 * a, -0.28, 0, 0.08 - 0.19 * a);
        ship(0, t, -0.28 + 0.56 * a, 0.056 * sin(t), 0, 5.32, 0.98 + 0.71 * a, -0.02, -0.059 + 0.14 * a);
        break;
      case 'ice-orbit':
        expose(t, [-0.21, -0.84, -0.52], 0.633, [-0.29, 0.135, -1], [0.17, 0.74, 0.86], ocean, { ice: 1 });
        key.color.setHex(0xadeaff);
        frame(1.28 - 0.81 * a, 1.9 - 0.8 * a, 7.8 - 2 * a, 0, 0, 0, 0.18 - 0.14 * a);
        rocks(true, p);
        ship(0, t, 0.5 - a, 0.27 - 0.36 * a, 0, 4, -2.27 - 0.56 * a, 0.04, 0.32 - 0.38 * a);
        break;
      case 'rust-orbit':
        expose(t, [0.51, -0.59, -0.64], 0.708, [0.24, -0.009, -1], amber, [0.51, 0.18, 0.055], { rust: 1 });
        key.color.setHex(0xffce90);
        frame(-1.62 + 2.86 * a, 0.82 + 0.39 * p, 4.19 + 0.98 * a, 0, 0, 0, -0.135);
        rocks(false, p);
        boat(1, t, -0.59 + 1.43 * p, 0.08 * sin(t), 0.12, 2.64, 1.26, -0.06, 0.14 * sin(t * 0.83));
        boat(3, t, -2.51 + 2.13 * p, -1.48, -2.68, 2.64, 1.26, -0.08, 0.02);
        break;
      case 'storm-orbit':
        expose(t, [0.045, -0.75, -0.69], 0.643, [-0.53, -0.28, -1], [0.34, 0.32, 0.91], ocean, { storm: 1 });
        key.color.setHex(0xddcaff);
        frame(1.2 - 2.7 * a, 1.05 + 0.42 * a, 3.72 + 4.8 * a, 0, -0.25, 0, 0.14 - 0.22 * p);
        for (let i = 0; i < 3; i++) {
          const k = i - 1;
          boat(
            1 + i * 2,
            t,
            k * 2.79 + 0.19 * sin(t * 0.58 + i),
            -k * 0.46,
            -Math.abs(k) * 2.09 - 0.04,
            2.02,
            -0.14,
            -0.1,
            0.092 * cos(t + i),
          );
        }
        break;
      case 'ash-orbit':
        expose(t, [0.17, -0.94, -0.3], 0.757, [-0.21 + 0.051 * p, -0.078, -1], amber, [0.51, 0.17, 0.07], {
          eclipse: 0.148,
        });
        key.color.setHex(0xff9961);
        frame(-1.1 + 2.6 * a, 0.07 + 1.11 * a, 7.38 - 1.5 * a, 0, 0, 0, -0.035);
        ship(1, t, 1.84 - 1.63 * a, -0.27 - 0.03 * p, 0, 4.1, -1.45 - 0.49 * a, 0.07, -0.19);
        break;
      case 'dawn-orbit':
        expose(t, [0.16, -0.75, -0.64], 0.688, [-0.25, -0.13 + 0.16 * a, -1], blue, ocean);
        frame(7.28 - 4.15 * a, 1.15 + 0.3 * p, 8.33 + 6.14 * a, -1.1 + 0.61 * p, -0.18, 0, 0.27 - 0.28 * a);
        portal(t, 0, 3.14);
        break;
      case 'fleet':
        expose(t, [0.19, -0.78, -0.61], 0.688, [0.21, 0.032, -1], blue, ocean);
        frame(1.44 - 1.61 * a, 1.18, 5.5 + 2.12 * a, 0, -0.08, -1.5, -0.158 + 0.13 * a);
        portal(t + 5, 0, 3.14, 0, 0, -14);
        ship(0, t, -2.1 + 0.37 * p, 0.22, -1.72 * a, 3.31, 2.86, 0, -0.03);
        ship(1, t, 2.18 - 0.46 * p, -0.14, -2.53 + 1.23 * a, 3.66, -0.36, 0.044, 0.15);
        battle ??= exchange(scene, lamp);
        battle.draw(t, stations, s.factions, camera);
        break;
      case 'after':
        expose(t, [-0.18, -0.75, 0.64], 0.691, [0.34, 0.023, 1], blue, ocean);
        frame(-6.21 + 5.7 * a, 0.7 - 0.25 * a, -17.1 + 3.2 * a, 0.6, -0.2, 0, 0.08 - 0.16 * a);
        portal(t, ramp(0.04, 0.41, p), 3.51);
        for (let i = 0; i < 6; i++) {
          const row = i % 3,
            col = Math.floor(i / 3);
          const z = 2.44 + (2 - row) * 1.66 - 10.8 * a;
          boat(
            2 * i,
            t,
            (col ? 1 : -1) * (1.08 - 0.12 * Math.min(0, z)),
            0.72 - 0.74 * row - 0.18 * z,
            z,
            1.49,
            PI,
            0.14,
            0.12 * sin(i + t),
          );
        }
        for (let i = 0; i < 48; i++) {
          const light = (buoys[i] ??= lamp(scene, 0, 0, 0, true, 1.33));
          light.visible = true;
          light.position.set(sin(0.44 * i) * 1.12, -0.33 - i * 0.26 + 0.17 * sin(i), 4 + i * 0.85 - 2.3 * a);
        }
        break;
      case 'passage': {
        expose(t, [0.11, -0.81, -0.59], 0.68, [-0.27, 0.08, -1], blue, ocean);
        const z = 8 - 17 * p,
          y = 0.09 * sin(t);
        frame(0.41 - 1.36 * a, 1.66 - 0.67 * a, z + 6.4 + 0.85 * a, 0, y - 0.28, z - 0.87, 0.12 - 0.25 * a);
        portal(t + 9, 1, 3.51);
        boat(10, t, -1.19, y, z, 1.86);
        boat(11, t, 1.19, y, together ? z : z + 1.65 - 0.83 * a, 1.86);
        if (together) {
          if (!rope) {
            rope = new T.Mesh(
              new T.CylinderGeometry(0.015, 0.015, 0.81, 8),
              new T.MeshBasicMaterial({ color: 0xffbd52 }),
            );
            rope.rotation.z = PI / 2;
            scene.add(rope);
          }
          rope.visible = true;
          rope.position.set(0, y + 0.112, z + 0.482);
        }
        for (let i = 0; i < 6; i++) {
          const row = Math.floor(i / 2),
            side = i % 2;
          boat(
            i,
            t,
            (side ? 1 : -1) * (0.94 + 0.35 * row),
            0.28 + 0.26 * row,
            z - 4.4 - row * 3.4 + (side && !together ? 4 : 0),
            1.53,
          );
        }
        break;
      }
      case 'homebound':
        expose(t, [-0.21, -0.71, -0.68], 0.676, [-0.32, 0.09, -1], blue, ocean);
        frame(0.61 - 1.92 * a, 0.88 - 0.31 * a, 2.76 + 2.38 * a, 0, 0, 0, 0.1 - 0.15 * a);
        boat(10, t, 0.73 - 1.5 * a, 0.06 * sin(t * 0.85), 0, 2.29, -1.04 - 0.68 * a, -0.029, 0.11);
        boat(11, t, 3.27 - 2.54 * a, -0.13, -2.27, 2.29, -1.04 - 0.68 * a, -0.029, -0.12);
        for (let i = 0; i < 6; i++)
          boat(
            i,
            t,
            2.6 - i * 2.24 + 0.95 * p,
            0.22 + 0.55 * sin(i * 1.64),
            -7 - i * 0.74,
            1.86,
            -1.69,
            -0.14,
            0.14,
          );
        break;
      case 'coda':
        expose(t, [-0.17, -0.27, -1], 0.924, [0.221, 0.042, -1], [0.045, 0.54, 1], ocean);
        frame(0.31 - 0.96 * a, 1.27 - 0.46 * a, 6 + 4 * a, 0, -0.68, -2, 0.09 - 0.18 * a);
        for (let i = 0; i < 12; i++) {
          const row = Math.floor(i / 2),
            side = i % 2;
          const z = -a * 12 - row * 3.9;
          const x = (side ? 1 : -1) * (1.28 + row * 0.61 + p * 0.62);
          boat(
            i,
            t,
            x + 0.37 * sin(row),
            0.33 * sin(row * 2.1) - 0.8 * a + 0.17 * row,
            z,
            1.94,
            PI + (side ? -0.12 : 0.12),
            0.035,
            -0.11 * sin(i + 0.3 * t),
          );
        }
        break;
      default:
        series ??= odyssey({
          scene,
          camera,
          key,
          rim,
          fill,
          mesh,
          map,
          dock,
          field,
          preview,
          expose,
          ship,
          portal,
          boat,
          lamp,
          rocks,
        });
        series.act(shot, t, p, s);
    }
    const old = field.renderer.toneMappingExposure;
    try {
      field.renderer.toneMappingExposure = 0.75;
      if (series) series.shoot();
      else field.renderer.render(scene, camera);
      optics.apply(field.renderer);
    } finally {
      field.renderer.toneMappingExposure = old;
    }
  }
  function dispose() {
    // Hull meshes and the reflected environment still belong to the game.
    // Release only this scene's draw buffers, materials and paint textures.
    series?.dispose();
    const own = new Set([map, mesh.material.uniforms.atlas.value]);
    scene.traverse((o) => {
      if (o.isInstancedMesh) own.add(o);
      if (!o.isMesh && !o.isPoints && !o.isLine) {
        if (o.isSprite) own.add(o.material);
        return;
      }
      if (shared.has(o.material)) {
        // Neither the carrier nor the escort owns the field's index and
        // vertex buffers. Release only their private surface-state stream.
        o.geometry.index = null;
        o.geometry.attributes = { surfaceState: o.geometry.attributes.surfaceState };
      }
      own.add(o.geometry);
      if (!shared.has(o.material)) {
        own.add(o.material);
        if (o.material.map) own.add(o.material.map);
        if (o.material.metalnessMap) own.add(o.material.metalnessMap);
        if (o.material.roughnessMap) own.add(o.material.roughnessMap);
      }
    });
    for (const item of own) item.dispose();
  }
  return { render, dispose };
}

const spaceShots = new Set([
  'orbit',
  'ice-orbit',
  'rust-orbit',
  'storm-orbit',
  'ash-orbit',
  'dawn-orbit',
  'fleet',
  'after',
  'passage',
  'homebound',
  'coda',
]);

export function createCinema({ field, dock, optics, s, leaveOrbit, drawGround }) {
  let space, signal;
  function draw(shot, t, length) {
    const p = Math.max(0, Math.min(1, t / length));
    if (isReelShot(shot) || spaceShots.has(shot) || (s.mission > 6 && !locations[shot])) {
      space ??= flight(field, dock, optics, !drawGround);
      space.render(shot, t, p, s);
      return;
    }
    leaveOrbit();
    groundCamera(field, shot, p);
    if (s.mission === 1 || s.mission === 5 || s.mission === 6) {
      signal ??= transmission(field, s);
      signal.update(shot, t);
    }
    drawGround();
  }
  draw.dispose = () => {
    space?.dispose();
    signal?.dispose();
    space = signal = null;
  };
  return draw;
}

// [x, z, distance, heading, pitch, lift]. Camera and focus track together
// above the rendered terrain. End on real starting units and landmarks.
const groundShots = {
  ferries: [
    [6.23, 48.47, 6.44, -0.86, 0.31, 0.39],
    [6.78, 48.74, 3.44, 0.54, 0.33, 0.43],
  ],
  home: [
    [...HOME, 6.3, 1.68, 0.38, 0.81],
    [...HOME, 23, 0, 0.93, 0.1],
  ],
  'relay-north': [
    [9, 20, 9.1, 1.79, 0.29, 1.22],
    [12, 22.5, 15.5, 1.03, 0.51, 0.36],
  ],
  'relay-east': [
    [41, 48, 17.5, -0.13, 0.76, -0.21],
    [40, 49, 5.3, -0.93, 0.27, 0.25],
  ],
  scouts: [
    [14, 48, 2.45, 2.68, 0.23, 0.08],
    [12, 51, 17, 1.13, 0.89, 0],
  ],
  mine: [
    [36, 58, 8.98, 3.62, 0.44, 1.35],
    [35, 58, 12.5, 2.87, 0.37, 0.82],
  ],
  expansion: [
    [26, 51, 5.1, -1.6, 0.29, 0.5],
    [30.7, 52.8, 18, -2.3, 0.73, 0.23],
  ],
  workers: [
    [8, 51.5, 2.8, 2.76, 0.29, 0.08],
    [9.15, 52.2, 10.8, 4.12, 0.75, 0],
  ],
  convoy: [
    [15.5, 49, 1.62, 2.28, 0.21, 0.02],
    [17.35, 49, 5.39, 3.48, 0.36, 0.02],
  ],
  crossing: [
    [21.9, 32.2, 9.79, 0.22, 0.45, 1.58],
    [24.7, 34.9, 16.4, 1.22, 0.59, 0.72],
  ],
  exit: [
    [43, 39, 16.73, -0.7, 0.69, 0.34],
    [54, 45, 13.79, -1.6, 0.52, 0.28],
  ],
  jammer: [
    [26.5, 27.5, 11.85, 0.58, 0.36, 1.97],
    [33, 31, 7.2, 1.34, 0.31, 0.33],
  ],
  'jammer-east': [
    [46, 48, 9, 2.27, 0.59, 0.24],
    [46, 48, 3.88, 3.44, 0.33, 0.33],
  ],
  army: [
    [13, 49, 1.61, 2.31, 0.24, 0.05],
    [13, 50, 7.6, 3.79, 0.56, 0.0],
  ],
  shield: [
    [22, 11, 20.5, 0.44, 0.26, 3.5],
    [29, 16, 9.5, 1.26, 0.28, 0.38],
  ],
  citadel: [
    [...ENEMY, 14.5, -1.04, 0.53, 0.31],
    [...ENEMY, 7.21, -0.41, 0.31, 0.78],
  ],
  vanguard: [
    [14, 48, 2.22, 2.18, 0.29, 0.03],
    [12, 51.8, 22, 0.14, 0.91, 0.14],
  ],
};

function groundCamera(field, shot, p) {
  const [start, end] = groundShots[shot] ?? locations[shot];
  const q = 0.3 * p + 0.7 * ease(p);
  const [x, z, r, yaw, pitch, lift] = start.map((v, i) => mix(v, end[i], q));
  field.distance = r * Math.max(1, 0.94 / field.camera.aspect);
  field.pitch = pitch;
  field.yaw = yaw;
  field.pose(x, z);
  field.camera.position.y += lift;
  field.center.y += lift;
  field.camera.updateMatrixWorld();
}

// These effects are an insert over the frozen opening formation. They own
// no simulation state and are detached before the command camera takes over.
function transmission(field, s) {
  const root = new T.Group(),
    time = { value: 0 };
  const beacon = s.mission === 1,
    jammer = s.mission === 5;
  const material = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: T.AdditiveBlending,
    side: beacon || jammer ? T.DoubleSide : T.FrontSide,
    defines: { CHAPTER: s.mission },
    vertexShader: `
      varying vec2 coord;
      varying vec3 pos,normalView,eye;
      void main(){
        coord=uv;
        vec4 v=modelViewMatrix*vec4(position,1.);
        pos=position;normalView=normalMatrix*normal;eye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      varying vec2 coord;
      varying vec3 pos,normalView,eye;
      uniform float time;
      void main() {
        #if CHAPTER == 1
          float x=abs(coord.x-.5), h=coord.y;
          float pulse=.83+.17*sin(3.*time);
          float focus=exp(-x*189.)+.38*exp(-x*30.);
          float flare=exp(-x*9.-h*44.)+.67*exp(-x*4.-h*330.);
          float glow=(focus*exp(-h*5.)+1.56*flare)*pulse;
          gl_FragColor=vec4(vec3(.071,.67,1.)*glow+vec3(.91,.95,1.)*focus*exp(-h*72.),1.);
        #elif CHAPTER == 5
          vec2 v=coord-.5;
          float d=length(v), a=atan(v.y,v.x);
          float phase=fract(d*6.5-time*.76);
          float pulse=exp(-phase*9.)*(1.-smoothstep(.22,.48,d));
          float ring=pow(.5+.5*cos(41.*d-time*4.78),37.);
          float antenna=.61+.39*cos(a*4.-2.*time);
          vec3 signal=vec3(1.,.22,.044)*pulse*antenna;
          signal+=vec3(.81,.37,.059)*ring*antenna*(1.-smoothstep(.06,.49,d));
          gl_FragColor=vec4(signal+vec3(.91,.21,.026)*exp(-d*12.),1.);
        #else
          float rim=1.-clamp(dot(normalize(normalView),normalize(eye)),0.,1.);
          float ring=pow(.5+.5*cos(19.*pos.y-3.*time),18.);
          float ripple=pow(.5+.5*cos(67.*pos.y-time*5.),8.);
          vec2 tile=coord*vec2(34.,8.);
          tile.x+=.5*mod(floor(tile.y),2.);
          vec2 gap=abs(fract(tile)-.5);
          float grid=smoothstep(.466,.498,max(gap.x,gap.y));
          vec3 color=vec3(.63,.46,1.);
          float haze=pow(rim,2.)*.81+.035;
          float scan=.15*ring+.041*ripple+grid*rim*.29;
          gl_FragColor=vec4(color*(haze+scan)+vec3(.55,.79,1.)*pow(rim,9.)*.52,1.);
        #endif
      }
    `,
  });
  material.forceSinglePass = true;
  const geometry = beacon
    ? new T.PlaneGeometry(2.8, 14)
    : jammer
      ? new T.PlaneGeometry(5.85, 5.85).rotateX(-PI / 2)
      : new T.SphereGeometry(1, 80, 40, 0, 2 * PI, 0, PI / 2);
  if (beacon) {
    const glow = new T.Mesh(geometry, material);
    const pos = field.roster[12].power.core;
    glow.position.set(HOME[0] + pos.x, height(...HOME) + pos.y + 7, HOME[1] + pos.z);
    root.add(glow);
  } else {
    for (const { x, z, shielded } of s.objective.sites) {
      const effect = new T.Mesh(geometry, material);
      effect.position.set(x, height(x, z), z);
      if (jammer) effect.position.y += field.roster[21].high - 0.08;
      else {
        const r = shielded ? 3.19 : 1.52;
        effect.scale.set(r, r * 1.16, r);
      }
      root.add(effect);
    }
  }
  field.scene.add(root);
  return {
    update(shot, t) {
      root.visible = ['home', 'jammer', 'jammer-east', 'shield', 'citadel'].includes(shot);
      if (beacon) root.children[0].rotation.y = field.yaw;
      time.value = t;
    },
    dispose() {
      root.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
