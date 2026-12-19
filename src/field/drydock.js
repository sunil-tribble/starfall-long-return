// All dimensions are in units of one hull length. Only the player at the
// center receives a detailed floor. The outer shop stays clear for orbit.
const T = globalThis.THREE;
function plating() {
  const sheet = document.createElement('canvas');
  const n = (sheet.width = sheet.height = 2048);
  const ctx = sheet.getContext('2d');
  function box(x, y, w, h, paint) {
    ctx.fillStyle = paint;
    ctx.fillRect(x, y, w, h);
  }
  let seed = 1973;
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  box(0, 0, n, n, '#141819');
  for (let y = 0; y < n; y += 256)
    for (let x = 0; x < n; x += 512) {
      const v = 59 + Math.floor(random() * 13);
      box(x + 2, y + 2, 509, 252, '#858c8b');
      box(x + 3, y + 4, 506, 251, 'rgb(' + v + ',' + (v + 5) + ',' + (v + 8) + ')');
      for (const sx of [x + 12, x + 500])
        for (const sy of [y + 11, y + 245]) {
          box(sx - 3, sy - 3, 7, 7, '#282e30');
          box(sx - 2, sy - 2, 5, 5, '#596266');
          box(sx - 1, sy - 1, 3, 3, '#343537');
        }
      for (const q of [x + 32, x + 460]) {
        box(q, y + 118, 18, 23, '#333639');
        box(q + 3, y + 121, 12, 16, '#4c5359');
        box(q + 5, y + 123, 8, 6, '#2c3032');
      }
    }
  for (const x of [408, 1640]) {
    box(x - 5, 0, 10, n, '#a37e3d');
    box(x + 10, 0, 2, n, '#a37e3d');
    for (let y = 0; y < n; y += 64) box(x - 16, y, 6, 28, '#ab864c');
  }
  for (const y of [251, 1782]) {
    box(0, y, n, 9, '#212529');
    for (let x = 90; x < n; x += 256) {
      box(x, y - 9, 74, 28, '#201e1b');
      for (let i = 0; i < 11; i++) box(x + 4 + i * 6, y - 6, 3, 22, '#464c4c');
    }
  }
  for (let i = 0; i < 6500; i++) {
    const x = random() * n,
      y = random() * n;
    ctx.strokeStyle = random() < 0.55 ? 'rgba(10,16,19,.16)' : 'rgba(209,214,215,.11)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4 + random() ** 3 * 44, y + (random() - 0.5) * 28);
    ctx.stroke();
  }
  const map = new T.CanvasTexture(sheet);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(3, 3);
  map.anisotropy = 8;
  map.encoding = T.sRGBEncoding;
  return map;
}

// Project contact from the original bind pose once per distinct hull. Struts
// and treads cast a tight footprint. Higher parts only contribute soft occlusion.
export function contact(parts, span) {
  const n = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  const out = canvas.cloneNode();
  const target = out.getContext('2d');
  for (const [max, blur, alpha] of [
    [0.45, 13, 0.59],
    [0.117, 4, 0.8],
    [0.045, 1.5, 1],
  ]) {
    ctx.clearRect(0, 0, n, n);
    for (const { geo } of parts) {
      const p = geo.attributes.position;
      const idx = geo.index;
      ctx.beginPath();
      for (let j = 0; j < (idx?.count ?? p.count); j += 3) {
        const a = idx ? idx.getX(j) : j,
          b = idx ? idx.getX(j + 1) : j + 1,
          c = idx ? idx.getX(j + 2) : j + 2;
        if (Math.min(p.getY(a), p.getY(b), p.getY(c)) > span * max) continue;
        // Project downward faces only. Opposite winding on a closed mesh
        // would cancel the interior when the entire path is filled.
        const nx = p.getX(b) - p.getX(a),
          nz = p.getZ(b) - p.getZ(a);
        if (nx * (p.getZ(c) - p.getZ(a)) < nz * (p.getX(c) - p.getX(a))) continue;
        const k = n / (span * 1.42);
        ctx.moveTo(n / 2 + k * p.getX(a), n / 2 + k * p.getZ(a));
        ctx.lineTo(n / 2 + k * p.getX(b), n / 2 + k * p.getZ(b));
        ctx.lineTo(n / 2 + k * p.getX(c), n / 2 + k * p.getZ(c));
        ctx.closePath();
      }
      ctx.fill();
      ctx.strokeStyle = 'white';
      ctx.stroke();
    }
    target.filter = 'blur(' + blur + 'px)';
    target.globalAlpha = alpha;
    target.drawImage(canvas, 0, 0);
  }
  return new T.CanvasTexture(out);
}

export function drydock(root, roster) {
  const deck = plating();
  const time = { value: 0 };
  const belt = { value: new T.Vector2() };
  const finish = new T.TextureLoader().load('./tools/materials/ceramic.png');
  finish.wrapS = finish.wrapT = T.RepeatWrapping;
  finish.anisotropy = 8;
  const probe = roster[0].parts[0].mat.envMap;
  const reflection = new T.WebGLRenderTarget(1, 1);
  reflection.texture.generateMipmaps = true;
  reflection.texture.minFilter = T.LinearMipmapLinearFilter;
  const mirror = new T.PerspectiveCamera();
  const aim = new T.Vector3();
  const ground = new T.MeshStandardMaterial({
    map: deck,
    metalness: 0.52,
    roughness: 0.52,
    envMap: probe,
    envMapIntensity: 0.31,
    bumpMap: deck,
    bumpScale: 0.002,
  });
  ground.onBeforeCompile = (sh) => {
    sh.uniforms.slab = { value: finish };
    sh.uniforms.belt = belt;
    sh.uniforms.underside = { value: reflection.texture };
    sh.vertexShader =
      'varying vec4 floorClip;\n' +
      sh.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nfloorClip=gl_Position;',
      );
    sh.fragmentShader =
      'uniform vec2 belt; uniform sampler2D slab,underside; varying vec4 floorClip;\n' +
      sh.fragmentShader
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
        vec2 slabXY=vUv-vec2(1.5);
        vec3 oxide=texture2D(slab,vUv*1.1).rgb;
        float scuff=texture2D(slab,slabXY.yx*2.18).b;
        float vignette=1.-smoothstep(.13,.83,length(slabXY));
        float seam=clamp(1.21*oxide.g+.6*scuff,.1,1.2);
        diffuseColor.rgb*=seam*.67;
        // The test stand moves beneath the chassis, while both gantries
        // and the inspection lights stay fixed in world space.
        if(belt.x>0.){
          vec2 local=slabXY*2.56;
          float lane=(1.-smoothstep(.48,.5,abs(local.x)))*(1.-smoothstep(.86,.92,abs(local.y)));
          float line=fract((local.y-belt.y)*19.);
          float ribs=smoothstep(.025,.12,line)*(1.-smoothstep(.83,.99,line));
          float rail=1.-smoothstep(.005,.012,abs(abs(local.x)-.447));
          vec3 rubber=vec3(.034,.045,.056)*(.32+.68*ribs)*(.6+oxide.r);
          rubber+=rail*vec3(.32,.19,.051)*smoothstep(.21,.28,fract((local.y-belt.y)*5.));
          diffuseColor.rgb=mix(diffuseColor.rgb,rubber,lane*belt.x);
        }`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        roughnessFactor=clamp(.89-.46*oxide.g+.3*(scuff-.52),.48,.9);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
        normal=normalize(normal+.28*vec3(dFdx(seam),dFdy(seam),0.));`,
        )
        .replace(
          '#include <output_fragment>',
          `
        outgoingLight*=mix(.026,.67,vignette);
        vec2 projected=floorClip.xy/floorClip.w*vec2(.5,-.5)+.5;
        float grazed=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);
        float puddle=smoothstep(.19,.77,.5*oxide.r+.41*scuff+.22*oxide.b);
        vec3 reflectedDeck=texture2D(underside,projected+.009*(oxide.rg-.5),3.65-2.4*puddle).rgb;
        outgoingLight+=reflectedDeck*(.045+.33*grazed)*(.39+.61*puddle)*vignette;
        #include <output_fragment>`,
        );
  };
  const floor = new T.Mesh(new T.PlaneGeometry(7.68, 7.68), ground);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  const contactMat = new T.MeshBasicMaterial({
    color: 0x010101,
    fog: false,
    toneMapped: false,
    transparent: true,
    depthWrite: false,
  });
  const footprint = new T.Mesh(new T.PlaneGeometry(1.42, 1.42), contactMat);
  footprint.rotation.x = -Math.PI / 2;
  footprint.position.y = 0.00034;
  root.add(footprint);

  const backdrop = new T.TextureLoader().load('./tools/materials/dock.png');
  backdrop.encoding = T.sRGBEncoding;
  const steel = new T.MeshBasicMaterial({ map: backdrop, toneMapped: false });
  steel.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace(
      '#include <map_fragment>',
      `
      // Keep distant structures soft and let just the practicals bloom.
      vec3 wall=texture2D(map,vUv,2.85).rgb;
      // Dust catches the light falling across the service gantries.
      vec2 uv=vec2(vUv.x,vUv.y*.4);
      float falloff=smoothstep(.005,.39,uv.y);
      float slit=abs(fract((uv.x-.27*uv.y)*5.+.21)-.5);
      float shaft=exp(-slit*slit*(14.+falloff*22.));
      wall+=vec3(.013,.035,.063)*falloff*(.46+shaft);
      wall+=vec3(.005,.013,.022)*smoothstep(.0,.08,uv.y)*(1.-falloff);
      float high=smoothstep(.03,.47,wall.g);
      wall*=.74;
      // Diffused work lights behind the service well.
      vec2 loc=vec2(fract(vUv.x*4.)-.5, (vUv.y-.482)*2.17);
      float energy=exp(-dot(loc,loc)*13.);
      wall+=energy*vec3(.018,.066,.118);
      float neon=exp(-dot(loc,loc)*390.);
      wall+=neon*vec3(.135,.22,.28);
      diffuseColor.rgb*=wall*mix(vec3(.44,.62,.77),vec3(1.25,1.11,.93),high);`,
    );
  };
  const steelWall = new T.PlaneGeometry(4.8, 2.62);
  const geometry = new T.BoxGeometry();
  const racks = [];
  const lamp = new T.Color(0xd5f0ff).convertSRGBToLinear();
  const amber = new T.Color(0xffaf56).convertSRGBToLinear();
  for (let face = 0; face < 4; face++) {
    const a = (face * Math.PI) / 2;
    const wall = new T.Mesh(steelWall, steel);
    wall.position.set(-Math.sin(a) * 2.4, 1.296, -Math.cos(a) * 2.4);
    wall.rotation.y = a;
    root.add(wall);
    const rail = (x, y, z, w, h, d, c) => {
      const o = new T.Object3D();
      o.rotation.y = a;
      o.position.set(x, y, z).applyAxisAngle(new T.Vector3(0, 1, 0), a);
      o.scale.set(w, h, d);
      o.updateMatrix();
      racks.push([o.matrix, c]);
    };
    rail(0, 0.017, -2.31, 4.77, 0.034, 0.12, 0x0b0f12);
    for (let b = -2; b <= 2; b++) {
      const x = b * 0.92;
      rail(x, 0.048, -2.29, 0.81, 0.051, 0.074, 0x080b0c);
      rail(x, 0.076, -2.271, 0.8, 0.006, 0.049, 0x202224);
      for (let k = -1; k <= 1; k++)
        rail(x + k * 0.041, 0.05, -2.249, 0.037, 0.006, 0.002, b % 2 ? lamp : amber);
    }
    for (const s of [-1, 1]) {
      rail(s * 0.887, 0.001, -0.989, 0.165, 0.006, 0.184, 0x181b1d);
      rail(s * 0.887, 0.004, -0.989, 0.115, 0.006, 0.034, 0x465256);
      rail(s * 0.887, 0.008, -0.989, 0.095, 0.002, 0.009, amber);
    }
  }
  const frames = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ toneMapped: false }), racks.length);
  racks.forEach(([matrix, color], i) => {
    frames.setMatrixAt(i, matrix);
    frames.setColorAt(i, color.isColor ? color : new T.Color(color).convertSRGBToLinear());
  });
  root.add(frames);
  // Light scattered by haze close to the recessed perimeter beacons.
  const plane = new T.PlaneGeometry(0.63, 0.19);
  const haze = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 at;
    void main(){ at=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `varying vec2 at;
    void main(){
      float d=length(at*vec2(1.,.79));
      float lamp=.31*exp(-28.*d*d)+.16*exp(-5.*d*d);
      gl_FragColor=vec4(1.,.41,.095,lamp);
    }`,
  });
  for (let i = 0; i < 4; i++) {
    const theta = i * Math.PI * 0.5;
    const light = new T.Mesh(plane, haze);
    light.position.set(-2.24 * Math.sin(theta), 0.05, -2.24 * Math.cos(theta));
    light.rotation.y = theta;
    root.add(light);
  }
  // Reflect the actual articulated mesh. The mirror and the final pass
  // share one shadow map. Keep this pass bounded even at Retina resolutions.
  function reflect({ scene, camera, renderer }) {
    const { width, height } = renderer.domElement;
    const ratio = Math.min(0.5, 768 / Math.max(width, height));
    reflection.setSize(Math.max(1, Math.floor(width * ratio)), Math.max(1, Math.floor(height * ratio)));
    mirror.copy(camera);
    mirror.position.y *= -1;
    camera.getWorldDirection(aim);
    aim.y *= -1;
    mirror.lookAt(aim.add(mirror.position));
    const target = renderer.getRenderTarget();
    floor.visible = footprint.visible = false;
    try {
      renderer.setRenderTarget(reflection);
      renderer.render(scene, mirror);
    } finally {
      renderer.setRenderTarget(target);
      floor.visible = footprint.visible = true;
    }
  }
  // Sparse flecks suspended in the backlight. The deterministic field is
  // anchored inside the bay for parallax and stays behind solid surfaces.
  const motes = new T.BufferGeometry();
  const points = new Float32Array(3 * 860);
  for (let n = 0; n < points.length; n++) {
    const u = Math.sin((n + 18) * 93.37) * 4314.746;
    points[n] = u - Math.floor(u);
  }
  motes.setAttribute('position', new T.BufferAttribute(points, 3));
  const beam = new T.ShaderMaterial({
    uniforms: { time },
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      varying float light;
      void main(){
        vec3 p=(position-vec3(.5,0.,.5))*vec3(3.8,1.8,3.8);
        p.y=mod(p.y-time*(.017+.013*position.x),1.8);
        p.x+=.14*sin(time*.36+7.*position.y);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float z=-eye.z/length(modelMatrix[0].xyz);
        float glow=.5+.5*sin(p.x*6.+p.z*7.+time*.43);
        light=(.06+.26*glow*glow)*smoothstep(.15,.57,z)*smoothstep(.01,.25,p.y);
        gl_PointSize=clamp(2.65/max(.1,z)+1.,1.,7.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying float light;
      void main(){
        vec2 u=gl_PointCoord-.5;
        gl_FragColor=vec4(.68,.86,1.,light*exp(-dot(u,u)*17.));
      }`,
  });
  const dust = new T.Points(motes, beam);
  dust.frustumCulled = false;
  root.add(dust);
  return { footprint, reflect, time, belt };
}
