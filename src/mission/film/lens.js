const T = globalThis.THREE;

// Get the same resolved, color-managed plate as the tactical renderer.
// One inexpensive half-scale depth pass supplies signed defocus. Rendering
// the silhouettes separately keeps transparent visors, spray and projector
// light from punching holes in the focus map.
export function lens({ scene, camera, field }) {
  const { renderer } = field,
    origin = new T.Vector2(),
    clear = new T.Color();
  const depth = new T.WebGLRenderTarget(1, 1);
  const focus = { value: 1 };
  const aperture = new T.ShaderMaterial({
    uniforms: { focus },
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: `
      varying float distanceToEye;
      void main(){
        vec4 p=vec4(position,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        p=modelViewMatrix*p;
        distanceToEye=-p.z;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform float focus;
      varying float distanceToEye;
      void main(){
        float d=distanceToEye/focus;
        gl_FragColor=vec4(.5/max(.01,d),.5*d,0.,1.);
      }`,
  });
  const screen = new T.Scene(),
    flat = new T.Camera();
  const grade = new T.ShaderMaterial({
    toneMapped: false,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      source: { value: null },
      lensMap: { value: depth.texture },
      pixel: { value: new T.Vector2() },
      radius: { value: 0 },
      clock: { value: 0 },
    },
    vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D source,lensMap;
      uniform float radius, clock;
      uniform vec2 pixel;
      varying vec2 v;
      float rand(vec2 p) {
        return fract(52.982*fract(dot(p,vec2(.06711,.005837))));
      }
      float contact(vec2 delta,float depth){
        float gap=depth-texture2D(lensMap,v+delta*pixel).g;
        return smoothstep(.005,.024,gap)*(1.-smoothstep(.05,.128,gap));
      }
      void main(){
        vec2 focal=texture2D(lensMap,v).rg;
        float defocus=abs(focal.x*2.-1.);
        float blur=radius*smoothstep(.082,1.,defocus);
        vec3 c=texture2D(source,v).rgb;
        if(blur>.48) {
          float phi=rand(gl_FragCoord.xy)*6.283185;
          vec2 o=vec2(cos(phi),sin(phi));
          vec3 sum=c*c;
          for(int i=0;i<12;i++){
            vec2 dir=o*sqrt((float(i)+.5)/12.);
            vec3 s=texture2D(source,v+dir*pixel*blur).rgb;
            sum+=s*s;
            o=mat2(-.73737,.67549,-.67549,-.73737)*o;
          }
          c=sqrt(sum/13.);
        }
        float d=focal.y;
        float shade=contact(vec2(6.,0.),d)+contact(vec2(-6.,0.),d)
          +contact(vec2(0.,6.),d)+contact(vec2(0.,-6.),d);
        c*=1.-shade*.063*(1.-smoothstep(.42,.86,defocus));
        float l=dot(c,vec3(.24,.69,.07));
        float grain=(rand(gl_FragCoord.xy+67.*clock)+rand(gl_FragCoord.yx-19.*clock)-1.);
        c=mix(vec3(l),c,.918);
        c+=vec3(.009,.021,.029)*(1.-smoothstep(.04,.38,l));
        c=c*(.904+.101*smoothstep(.169,.58,l))-.051*smoothstep(.716,1.,l);
        c+=grain*(.024-.014*l);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), grade);
  quad.frustumCulled = false;
  screen.add(quad);
  const hidden = [];
  let plate;
  function shoot(distance, radius, t) {
    const { width: w, height: h } = renderer.domElement;
    if (plate?.image.width !== w || plate.image.height !== h) {
      plate?.dispose();
      plate = new T.FramebufferTexture(w, h, T.RGBAFormat);
      plate.minFilter = plate.magFilter = T.LinearFilter;
      grade.uniforms.source.value = plate;
      grade.uniforms.pixel.value.set(1 / w, 1 / h);
      depth.setSize(Math.ceil(w / 2), Math.ceil(h / 2));
    }
    renderer.render(scene, camera);
    renderer.copyFramebufferToTexture(origin, plate);
    focus.value = distance;
    grade.uniforms.radius.value = (radius * h) / 720;
    grade.uniforms.clock.value = Math.floor(t * 24);
    const auto = renderer.shadowMap.autoUpdate;
    const alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    try {
      renderer.shadowMap.autoUpdate = false;
      renderer.setClearColor(0x00ff00, 1);
      renderer.setRenderTarget(depth);
      scene.overrideMaterial = aperture;
      scene.traverseVisible((o) => {
        if (o.material && (o.material.transparent || !o.material.depthWrite)) {
          o.visible = false;
          hidden.push(o);
        }
      });
      renderer.render(scene, camera);
    } finally {
      renderer.shadowMap.autoUpdate = auto;
      renderer.setRenderTarget(null);
      renderer.setClearColor(clear, alpha);
      for (const o of hidden) o.visible = true;
      hidden.length = 0;
      scene.overrideMaterial = null;
    }
    renderer.render(screen, flat);
  }
  function dispose() {
    depth.dispose();
    grade.dispose();
    plate?.dispose();
    aperture.dispose();
    quad.geometry.dispose();
  }
  return { shoot, dispose };
}
