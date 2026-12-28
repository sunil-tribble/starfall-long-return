import { pose } from './beats.js';
import { bayLight } from './bay-light.js';
import { lens } from './lens.js';
import { coating, mount, lerp, smooth, seeded } from './workshop.js';

const T = globalThis.THREE;
const { sin, cos } = Math;
const palettes = {
  morning: [0xffe3ad, 0x5896ae, 0x0c716f, 0x96d9bd, 0xffd4a1],
  storm: [0x878eac, 0x112035, 0x0e263a, 0x678ea2, 0xcac8ef],
  dusk: [0xfbae7f, 0x543852, 0x233c5b, 0x67919e, 0xff8d57],
  lamps: [0x3b6261, 0x030c19, 0x0b1b29, 0x258487, 0x4cf8c2],
  salt: [0xe9bc8d, 0x436981, 0x31464a, 0xb3a584, 0xffbe75],
  clear: [0xfff2c9, 0x267fae, 0x054669, 0x65d3be, 0xffda98],
};

const common = `
uniform sampler2D atlas;
uniform float seconds, squall, still;
uniform vec3 sun, air, zenith, deep, shore, lightColor;
float noise(vec2 p) {
  return texture2D(atlas,(p+.5)/256.).r;
}
float weather(vec2 p) {
  float a=.52,f=0.;
  for(int i=0;i<6;i++){
    f+=a*noise(p);
    p=mat2(1.71,-1.19,1.19,1.71)*p+17.;
    a*=.51;
  }
  return f;
}
`;
function atmosphere(sky, uniforms) {
  const dome = new T.Mesh(
    sky.geometry,
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms,
      vertexShader: sky.material.vertexShader,
      fragmentShader:
        common +
        `
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        vec2 p=d.xz/max(.064,d.y+.068)*2.2+vec2(seconds*(.024+.063*squall),-.014*seconds);
        float s=length(d-sun);
        float mist=weather(p), vapor=weather(2.83*p+mist*2.);
        float silver=weather(p+.064*sun.xz);
        float cover=smoothstep(.36,.67,mist*.67+vapor*.33+squall*.14);
        float horizon=smoothstep(-.038,.53,d.y);
        vec3 color=mix(air,zenith,horizon);
        float glare=exp(-s*3.4);
        vec3 clouds=mix(air,lightColor,glare*.66)*(.73+clamp(3.*(mist-silver),-.3,.25));
        color=mix(color,clouds*(1.-squall*.37),cover);
        color+=lightColor*(.006/(.003+s*s)+.37*glare)*(1.-.7*cover);
        color+=lightColor*(1.-smoothstep(.029,.033,s))*.82;
        color+=lightColor*exp(-abs(d.y-sun.y)*540.-s*4.)*.41;
        color=mix(air,color,smoothstep(-.018,.044,d.y));
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        gl_FragColor=vec4(color+(grain-.5)*.013,1.);
      }
    `,
    }),
  );
  dome.renderOrder = -10001;
  dome.frustumCulled = false;
  return dome;
}

// Swells displace a physical grid. The reflected light uses the same height
// field plus short capillary ripples, including the bow wave of the paper boat.
function estuary(uniforms) {
  const waves = `
    float waves(vec2 p) {
      float t=seconds;
      return (.052*sin(.97*p.x+.53*p.y+t*1.28)+.029*sin(-.74*p.x+1.24*p.y+t*1.7)+
              .018*cos(1.92*p.x+.92*p.y-t*2.03))*(1.+3.4*squall)*(1.-.93*still);
    }`;
  const geometry = new T.PlaneGeometry(120, 120, 138, 138).rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      z = pos.getZ(i);
    pos.setXYZ(i, x * (0.095 + (0.905 * Math.abs(x)) / 60), 0, z * (0.095 + (0.905 * Math.abs(z)) / 60));
  }
  return new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      toneMapped: false,
      side: T.DoubleSide,
      vertexShader:
        common +
        waves +
        `
      varying vec3 world;
      void main(){
        world=position;
        world.y=waves(world.xz);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
      fragmentShader:
        common +
        waves +
        `
      uniform vec4 keel;
      uniform vec3 feet[8];
      uniform float foundry;
      varying vec3 world;
      float chop(vec2 p) {
        float t=seconds*.13;
        return waves(p)+.012*noise(p*3.6+t)+.007*noise(p*8.9-t)+.0016*noise(p*29.+t);
      }
      void main(){
        vec2 p=world.xz;
        vec3 eye=cameraPosition-world;
        float dist=length(eye);
        vec3 v=normalize(eye);
        float dp=.006+.0009*dist;
        vec2 stepX=vec2(dp,0.);
        vec3 n=normalize(vec3(chop(p-stepX)-chop(p+stepX),2.*dp,chop(p-stepX.yx)-chop(p+stepX.yx)));
        vec3 r=reflect(-v,n);
        float f=pow(1.-clamp(dot(n,v),0.,1.),4.);
        float glitter=max(0.,dot(r,sun));
        float tide=noise(p*.4+.23*seconds);
        vec3 sea=mix(deep,shore,.17+.42*tide+.32*world.y);
        vec3 sky=mix(air,zenith,smoothstep(.02,.62,r.y));
        vec3 c=mix(sea,sky,.18+.75*f);
        c+=lightColor*(.39*pow(glitter,24.)+1.35*pow(glitter,375.));
        c+=vec3(.33,.47,.52)*smoothstep(.2,.41,world.y+tide*.081)*squall;
        if(keel.w>.0){
          vec2 across=vec2(cos(keel.z),-sin(keel.z));
          vec2 along=vec2(-across.y,across.x);
          vec2 offset=p-keel.xy;
          float x=dot(offset,across)/keel.w;
          float z=dot(offset,along)/keel.w;
          float hull=length(vec2(2.77*x,7.3*z));
          c*=1.-.49*(1.-smoothstep(.61,1.57,hull));
          float wake=abs(hull-1.03-.24*noise(p*8.+seconds*.11));
          c+=vec3(.19,.25,.23)*exp(-wake*44.);
          float bias=sign(dot(along,v.xz));
          float reach=length(vec2(x*2.63,z*6.4-bias*.94)+1.74*n.xz);
          vec3 reflection=mix(vec3(.024,.17,.37),vec3(.48,.12,.061),step(bias,0.));
          c=mix(c,reflection,.49*(1.-smoothstep(.38,1.51,reach)));
        }
        if(foundry>.0){
          vec2 delta=(p-vec2(feet[1].x+1.,.63))*vec2(.187,.294);
          c*=1.-.57*(1.-smoothstep(.13,1.46,length(delta)));
          for(int i=0;i<8;i++) {
            vec3 foot=feet[i];
            vec2 off=p-foot.xz;
            float dist=length(off);
            float shadow=1.-smoothstep(.35,.98+.18*foot.y,dist);
            float strength=1.-smoothstep(.03,.73,foot.y);
            c*=1.-shadow*(.33+.43*strength);
            float wave=fract(length(off)*1.84-.36*seconds);
            float foam=pow(1.-abs(wave-.5)*2.,3.);
            float rise=abs(dist-.61-.16*noise(p*2.+seconds*.4));
            c+=vec3(.68,.76,.77)*(exp(-14.*rise)+.51*foam)*strength
              *(1.-smoothstep(.54,1.83,dist))*noise(p*2.+seconds*.063);
          }
        }
        if(still>.5){
          // Refraction through the disturbed shallows offsets the small
          // silver school, while the boots stay anchored at the waterline.
          vec2 bed=p+.103*n.xz;
          for(int j=0;j<7;j++) {
            float id=float(j), a=2.73*id+seconds*(.49+.073*sin(id));
            vec2 centre=vec2(.74*sin(a),.578*cos(a)+.061);
            vec2 vel=normalize(vec2(.74*cos(a),-.578*sin(a)));
            vec2 f=bed-centre;
            f=vec2(dot(f,vel),dot(f,vec2(-vel.y,vel.x)));
            f.y+=.011*sin(a*17.+f.x*17.);
            float mask=1.-smoothstep(.78,1.,length(f*vec2(12.,53.)));
            mask+=1.-smoothstep(.69,1.,length((f+vec2(.074,0.))*vec2(65.,43.)));
            c=mix(c,vec3(.32,.59,.51),.68*mask);
          }
          for(int j=0;j<2;j++){
            float k=float(j)*2.-1.;
            vec2 foot=p-vec2(.181*k,-.082*k);
            float mark=length(foot*vec2(6.14,3.36));
            c*=1.-.59*(1.-smoothstep(.84,1.36,mark));
            float wake=abs(mark-1.041-.31*noise(p*7.+seconds*.14));
            c+=vec3(.09,.18,.19)*exp(-wake*32.);
            float shine=length(vec2(foot.x+1.42*n.x,foot.y-.283+.64*n.z)*vec2(5.33,2.82));
            c=mix(c,vec3(.12,.071,.046),.59*(1.-smoothstep(.4,1.57,shine)));
          }
        }
        gl_FragColor=vec4(mix(c,air,smoothstep(10.,56.,dist)),1.);
      }`,
    }),
  );
}

function drizzle() {
  const rng = seeded(736);
  const positions = new Float32Array(2600 * 3);
  for (let i = 0; i < positions.length; i++) positions[i] = rng();
  const geom = new T.BufferGeometry();
  geom.setAttribute('position', new T.BufferAttribute(positions, 3));
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, rain: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying float alpha;
      uniform float time,rain;
      void main(){
        vec3 a=position;
        vec3 move=mix(vec3(.031,.021,.005),vec3(-.084,-.48,.014),rain);
        vec3 p=(fract(a+time*move*(.64+position.z*.4))-.5)*vec3(23.,14.,23.);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((.4+position.x)*mix(21.,186.,rain)/max(.2,-view.z),1.,39.);
        alpha=smoothstep(.19,2.,-view.z)*(.24+.46*a.y)*(1.-smoothstep(8.,11.,length(p)));
      }`,
    fragmentShader: `
      varying float alpha;
      uniform float rain;
      void main(){
        vec2 p=gl_PointCoord.xy*2.-1.;
        p.x=(p.x+.28*p.y*rain)*(1.+9.*rain);
        float g=max(0.,1.-dot(p,p));
        gl_FragColor=vec4(mix(vec3(.81,.65,.31),vec3(.43,.53,.61),rain),g*g*alpha);
      }`,
  });
  const cloud = new T.Points(geom, mat);
  cloud.frustumCulled = false;
  return cloud;
}

export function studio(api) {
  const optics = lens(api);
  const { scene, camera, key, rim, fill, mesh: sky, dock, field, preview } = api;
  const { atlas } = sky.material.uniforms;
  const uniforms = { atlas, seconds: { value: 0 }, squall: { value: 0 }, still: { value: 0 } };
  for (const k of ['sun', 'air', 'zenith', 'deep', 'shore', 'lightColor'])
    uniforms[k] = { value: new T.Color() };
  uniforms.sun.value = new T.Vector3();
  const keel = new T.Vector4(0, 0, 0, 0),
    feet = Array.from({ length: 8 }, () => new T.Vector3());
  uniforms.keel = { value: keel };
  uniforms.feet = { value: feet };
  uniforms.foundry = { value: 0 };
  const grain = field.fx.stream.hot.mesh.material.uniforms.turbulence;
  const skin = coating(dock.probe, grain);
  const enamel = coating(dock.probe, grain, true);
  // The probe is an edge cue, not a second sky painted over every surface.
  // Keeping it below the direct key separates metal, cloth and ceramic in
  // the close actor shots.
  skin.envMapIntensity = 0.47;
  const cache = new Map();
  const haze = new T.FogExp2(0x75859a, 0.018);
  const aim = new T.Vector3(),
    cinemaSide = new T.Vector3(),
    cinemaEye = new T.Vector3(),
    cinemaUp = new T.Vector3(0, 1, 0);
  const lamp = new T.Object3D();
  // Cinema already supplies a broad hemisphere. Grade that source instead of
  // stacking another wash over the set, then use two tiny practical returns
  // to keep dark enamel from collapsing into a black cutout in close coverage.
  const hemisphere = scene.children.find((node) => node.isHemisphereLight);
  const ownHemisphere = !hemisphere;
  const hemi = hemisphere ?? new T.HemisphereLight(0xb7d9ee, 0x1a202b, 0.39);
  const hemiStart = ownHemisphere
    ? undefined
    : { color: hemi.color.clone(), ground: hemi.groundColor.clone(), intensity: hemi.intensity };
  const eyeLight = new T.PointLight(0xc5ddf3, 0, 1, 2);
  const edgeLight = new T.PointLight(0xffc28a, 0, 1, 2);
  eyeLight.castShadow = edgeLight.castShadow = false;
  scene.add(lamp);
  if (ownHemisphere) scene.add(hemi);
  scene.add(eyeLight, edgeLight);
  // Aim every directional source at the active composition. The old rim and
  // fill stayed aimed at the world origin, so close dialogue coverage lost
  // its cheek/shoulder separation whenever the camera moved down the table.
  key.target = rim.target = fill.target = lamp;
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.bias = -0.00028;
  key.shadow.radius = 1.18;
  let skyDome, sea, motes, focusPlane, focusRadius, hasCast;
  function put(name, build, x = 0, y = 0, z = 0, size = 1, yaw = 0, pitch = 0, roll = 0) {
    if (!cache.has(name)) {
      const actor = build(stage);
      cache.set(name, actor);
      scene.add(actor);
    }
    const actor = cache.get(name);
    if (actor.act || actor.watch) hasCast = true;
    actor.visible = true;
    actor.position.set(x, y, z);
    actor.rotation.set(pitch, yaw, roll, 'YXZ');
    actor.scale.setScalar(size);
    return actor;
  }
  function begin(t, p) {
    for (const actor of cache.values()) actor.visible = false;
    if (skyDome) skyDome.visible = false;
    if (sea) sea.visible = false;
    if (motes) motes.visible = false;
    hasCast = false;
    keel.w = 0;
    stage.t = t;
    stage.p = p;
    stage.q = pose(p);
    focusPlane = focusRadius = undefined;
    sky.visible = true;
    scene.fog = null;
    camera.fov = 36;
    camera.near = 0.014;
    camera.far = 160;
    camera.clearViewOffset();
    camera.zoom = 1;
    rim.color.setHex(0x86bfff);
    fill.color.setHex(0x93bafa);
    fill.intensity = 0.22;
    stage.sun.set(-0.81, 0.82, 0.46).normalize();
  }
  function sun(warm, keyStrength = 2.7, rimStrength = 1.52, x = -0.81, y = 0.82, z = 0.46) {
    stage.sun.set(x, y, z).normalize();
    key.color.setHex(warm);
    key.intensity = keyStrength;
    rim.intensity = rimStrength;
  }
  function sculpt(r) {
    // Preserve the authored hue hierarchy. The hemisphere is a sky/floor
    // return, while the camera-side source is deliberately below the direct
    // key. This makes layered armor legible in a close two-shot without
    // flattening a distant station or fleet silhouette.
    const near = 1 - Math.min(1, Math.max(0, (r - 1.05) / 7.8));
    hemi.color.copy(fill.color).lerp(rim.color, 0.29);
    hemi.groundColor.copy(key.color).lerp(fill.color, 0.78);
    hemi.intensity = 0.31 + 0.12 * near + Math.min(0.08, fill.intensity * 0.2);
    eyeLight.color.copy(fill.color).lerp(key.color, 0.16);
    eyeLight.intensity = (0.26 + fill.intensity * 0.72) * (0.38 + 0.62 * near);
    eyeLight.distance = Math.max(2.2, Math.min(10, r * 1.35));
    eyeLight.position
      .copy(aim)
      .addScaledVector(cinemaEye, Math.min(4.8, r * 0.64))
      .addScaledVector(cinemaSide, -Math.min(0.48, r * 0.075))
      .addScaledVector(cinemaUp, Math.min(0.35, r * 0.055));
    edgeLight.color.copy(key.color).lerp(rim.color, 0.22);
    edgeLight.intensity = (0.075 + rim.intensity * 0.082) * (0.24 + 0.76 * near);
    edgeLight.distance = Math.max(2.6, Math.min(13, r * 2.08));
    edgeLight.position
      .copy(aim)
      .addScaledVector(cinemaSide, Math.min(2.6, r * 0.48))
      .addScaledVector(cinemaUp, Math.min(1.34, r * 0.22))
      .addScaledVector(cinemaEye, -Math.min(1.58, r * 0.31));
  }
  function air(climate, water = true, sunX = -0.31, sunY = 0.094) {
    if (!skyDome) skyDome = mount(scene, atmosphere(sky, uniforms));
    sky.visible = false;
    skyDome.visible = true;
    const palette = palettes[climate];
    ['air', 'zenith', 'deep', 'shore', 'lightColor'].forEach((key, i) =>
      uniforms[key].value.setHex(palette[i]),
    );
    uniforms.sun.value.set(sunX, sunY, -1).normalize();
    uniforms.seconds.value = stage.t;
    uniforms.still.value = stage.shot === 'm8a' ? 1 : 0;
    uniforms.foundry.value = stage.shot === 'm20a' ? 1 : 0;
    uniforms.squall.value = climate === 'storm' ? 1 : 0;
    haze.color.setHex(palette[0]);
    const fillLight = {
      lamps: [0x59798a, 0.12, 0.012],
      storm: [0x6e8399, 0.2, 0.026],
      dusk: [0x855f66, 0.18, 0.019],
    }[climate] ?? [0x899daa, 0.21, 0.015];
    fill.color.setHex(fillLight[0]);
    fill.intensity = fillLight[1];
    rim.color.setHex(
      {
        lamps: 0x77e0df,
        storm: 0x9cb8f2,
        dusk: 0xffb38b,
        salt: 0xf2cba8,
      }[climate] ?? 0x9bd6ef,
    );
    haze.density = fillLight[2];
    scene.fog = haze;
    if (water) {
      if (!sea) sea = mount(scene, estuary(uniforms));
      sea.visible = true;
    }
    if (climate === 'lamps') sun(0xb1ffeb, 0.68, 1.16);
    else if (climate === 'storm') sun(0xaccfff, 1.47, 1.08);
    else if (climate === 'dusk') sun(0xffae69, 2.08, 1.22);
    else sun(0xffe4ba, 2.2, 0.86);
  }
  function particles(rain = false) {
    if (!motes) motes = mount(scene, drizzle());
    motes.visible = true;
    motes.position.copy(aim);
    motes.material.uniforms.time.value = stage.t;
    motes.material.uniforms.rain.value = Number(rain);
  }
  function look(x, y, z, tx, ty, tz, roll = 0, fov = 36) {
    aim.set(tx, ty, tz);
    camera.position.set(x, y, z);
    cinemaEye.subVectors(camera.position, aim);
    const cameraDistance = cinemaEye.length();
    cinemaEye.divideScalar(Math.max(cameraDistance, 0.001));
    // The intimate cuts get a slow, body-held correction rather than a
    // synthetic shake. It is only millimetres in stage space, enough for
    // parallax over a visor or recorder without changing authored eyelines.
    const intimate = /^(m9[cd]|m12[a-d]|m13[bc])$/.test(stage.shot);
    if (intimate) {
      cinemaSide.crossVectors(cinemaUp, cinemaEye).normalize();
      const drift = 0.0055 + Math.min(0.007, cameraDistance * 0.0031);
      camera.position.addScaledVector(cinemaSide, drift * sin(stage.t * 0.71 + cameraDistance * 2.3));
      camera.position.y += drift * 0.47 * cos(stage.t * 0.53 + cameraDistance);
      aim.addScaledVector(cinemaSide, drift * 0.18 * sin(stage.t * 0.43 + 1.7));
    }
    camera.lookAt(aim);
    camera.rotateZ(roll + (intimate ? 0.004 * sin(stage.t * 0.59 + x * 3.1) : 0));
    camera.fov = fov;
    // A title card occupies the left portion in landscape and the lower
    // portion in portrait. Move the lens, keeping parallax and horizon level.
    const aspect = field.camera.aspect,
      wide = aspect >= 1;
    const wideInsert = ['m15a', 'm16a', 'm21a', 'm24a'].includes(stage.shot);
    const zoom = wideInsert ? 0.704 : stage.shot === 'm22a' ? 0.79 : 0.88;
    camera.zoom = Math.min(1, aspect / 1.13) * (preview ? zoom : 1);
    if (preview) {
      const margin = stage.shot === 'm24a' || stage.shot === 'm13a' ? 20 : 17;
      camera.setViewOffset(100 * aspect, 100, wide ? -margin * aspect : 0, wide ? 6 : 19, 100 * aspect, 100);
    }
    camera.updateProjectionMatrix();
    const r = Math.max(0.5, camera.position.distanceTo(aim));
    lamp.position.copy(aim);
    key.position.copy(aim).addScaledVector(stage.sun, r * 3);
    cinemaSide.set(stage.sun.z, 0.24, -stage.sun.x).normalize();
    rim.position
      .copy(aim)
      .addScaledVector(stage.sun, -r * 1.46)
      .addScaledVector(cinemaSide, r * 1.82)
      .addScaledVector(cinemaUp, r * 0.82);
    fill.position
      .copy(aim)
      .addScaledVector(cinemaEye, r * 1.55)
      .addScaledVector(cinemaSide, -r * 0.61)
      .addScaledVector(cinemaUp, r * 0.46);
    sculpt(r);
    const shadow = key.shadow.camera;
    const w = r * 0.92;
    Object.assign(shadow, { left: -w, right: w, top: w, bottom: -w, near: 0.01, far: r * 6 });
    key.shadow.normalBias = r * 0.0012;
    shadow.updateProjectionMatrix();
    if (scene.fog) haze.density = Math.min(haze.density, 0.182 / r);
  }
  function travel(from, to, q = stage.q) {
    look(...from.map((v, i) => lerp(v, to[i], q)));
  }
  // A shot may deliberately pull away from the subject after framing. Keep
  // that optical intent local to the stage instead of coupling lens policy to
  // a named scene or letting a hard distance threshold pop the aperture.
  function focus(plane, radius) {
    focusPlane = Number.isFinite(plane) && plane > 0 ? plane : undefined;
    focusRadius = Number.isFinite(radius) && radius >= 0 ? radius : undefined;
  }
  function shoot() {
    const d = camera.position.distanceTo(aim);
    const closeCoverage = /^(m9[cd]|m12[a-d]|m13[bc])$/.test(stage.shot);
    const focalDistance = focusPlane ?? d * (closeCoverage ? 0.988 + 0.008 * sin(stage.t * 0.57) : 1);
    const aperture = focusRadius ?? (d < 1.86 ? 5.8 : d < 4 ? 3.9 : 1.3);
    const volume = bayLight(stage, { hemi, eyeLight, edgeLight });
    if (hasCast && !volume) {
      // Set a cross-light behind the cast opposite the key, even on the
      // reverse angle. Broad window fill should leave a readable dark side.
      const across = cinemaSide.crossVectors(cinemaUp, cinemaEye).normalize();
      const side = stage.sun.dot(across);
      rim.position.copy(aim).addScaledVector(cinemaEye, -d)
        .addScaledVector(across, d * (side > 0 ? -1.36 : 1.36))
        .addScaledVector(cinemaUp, d * 0.41);
      rim.intensity *= 1.38;
      hemi.intensity *= 0.58;
      fill.intensity *= 0.73;
      eyeLight.intensity *= 0.7;
    }
    optics.shoot(focalDistance, volume ? Math.max(aperture, 5.4) : aperture, stage.t, volume);
  }
  function dispose() {
    optics.dispose();
    key.shadow.dispose();
    enamel.dispose();
    scene.remove(lamp, eyeLight, edgeLight);
    if (ownHemisphere) scene.remove(hemi);
    else {
      hemi.color.copy(hemiStart.color);
      hemi.groundColor.copy(hemiStart.ground);
      hemi.intensity = hemiStart.intensity;
    }
  }
  const stage = {
    ...api,
    shoot,
    skin,
    enamel,
    grain,
    keel,
    feet,
    probe: dock.probe,
    put,
    air,
    particles,
    sun: new T.Vector3(),
    begin,
    light: sun,
    look,
    travel,
    focus,
    dispose,
  };
  return stage;
}
