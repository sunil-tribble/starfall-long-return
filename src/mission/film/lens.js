const T = globalThis.THREE;

// Get the same resolved, color-managed plate as the tactical renderer.
// One inexpensive half-scale depth pass supplies signed defocus. Rendering
// the silhouettes separately keeps transparent visors, spray and projector
// light from punching holes in the focus map.
export function lens({ scene, camera, field, key }) {
  const { renderer } = field,
    origin = new T.Vector2(),
    clear = new T.Color();
  const depth = new T.WebGLRenderTarget(1, 1);
  const focus = { value: 1 };
  const aperture = new T.ShaderMaterial({
    uniforms: {
      focus,
      occluders: { value: null },
      eyeToSun: { value: new T.Matrix4() },
      scattering: { value: 0 },
    },
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: `
      #include <skinning_pars_vertex>
      varying vec3 eye;
      void main(){
        // Match the color pass on animated hands and helmets. The bind
        // pose otherwise punches a false silhouette into the depth map.
        #include <skinbase_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 p=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        p=modelViewMatrix*p;
        eye=p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      #include <packing>
      uniform float focus,scattering;
      uniform mat4 eyeToSun;
      uniform sampler2D occluders;
      varying vec3 eye;
      void main(){
        float d=-eye.z/focus;
        float lit=0.;
        // The overhead gantry, crew and passing ferries all cut the same
        // column of light. Sample it only in shots with a physical atmosphere.
        if(scattering>0.){
          vec3 a=eyeToSun[3].xyz;
          vec3 b=mat3(eyeToSun)*eye*min(1.,3./max(.01,d));
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
          for(int i=0;i<12;i++){
            vec3 p=a+b*((float(i)+noise)/12.);
            if(all(lessThan(abs(p-.5),vec3(.5)))){
              float z=unpackRGBAToDepth(texture2D(occluders,p.xy));
              lit+=step(p.z-.00032,z);
            }
          }
          lit*=min(1.,scattering*min(d,3.))/12.;
        }
        gl_FragColor=vec4(.5/max(.01,d),.5*d,lit,1.);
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
      keyLight: { value: new T.Color() },
      keyView: { value: new T.Vector3() },
      inverseLens: { value: camera.projectionMatrixInverse },
      lensMap: { value: depth.texture },
      pixel: { value: new T.Vector2() },
      radius: { value: 0 },
      clock: { value: 0 },
      cabin: { value: 0 },
    },
    vertexShader: `
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D source,lensMap;
      uniform vec3 keyLight,keyView;
      uniform mat4 inverseLens;
      uniform float radius, clock, cabin;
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
        vec3 focal=texture2D(lensMap,v).rgb;
        float defocus=abs(focal.x*2.-1.);
        float blur=radius*smoothstep(.082,1.,defocus);
        vec3 c=texture2D(source,v).rgb;
        if(blur>.48) {
          float phi=rand(gl_FragCoord.xy)*6.283185;
          vec2 o=vec2(cos(phi),sin(phi));
          vec3 sum=c*c;
          float weight=1.;
          for(int i=0;i<16;i++){
            vec2 dir=o*sqrt((float(i)+.5)/16.);
            vec2 q=v+dir*pixel*blur*vec2(.88,1.17);
            vec3 s=texture2D(source,q).rgb;
            // A bright face in focus must not leak into the background blur.
            float layer=smoothstep(-.10,.0,texture2D(lensMap,q).g-focal.g);
            float w=layer*(1.+dot(s,s));
            sum+=w*s*s;
            weight+=w;
            o=mat2(-.73737,.67549,-.67549,-.73737)*o;
          }
          c=sqrt(sum/weight);
        }
        float d=focal.y;
        float shade=contact(vec2(6.,0.),d)+contact(vec2(-6.,0.),d)
          +contact(vec2(0.,6.),d)+contact(vec2(0.,-6.),d);
        c*=1.-shade*.063*(1.-smoothstep(.42,.86,defocus));
        vec3 view=normalize((inverseLens*vec4(v*2.-1.,0.,1.)).xyz);
        float phase=pow(max(0.,dot(keyView,view)),5.);
        vec2 offset=pixel*2.4;
        float shafts=.5*focal.b+.125*(texture2D(lensMap,v+offset).b+texture2D(lensMap,v-offset).b+
          texture2D(lensMap,v+vec2(offset.x,-offset.y)).b+texture2D(lensMap,v+vec2(-offset.x,offset.y)).b);
        // Smoke picks up a little of the key, but not enough to turn a white
        // helmet or paperwork into its own light source.
        vec3 air=keyLight*shafts*(.022+.19*phase);
        c=1.-(1.-c)*exp(-air);
        if(cabin>0.){
          // Colored scatter from the practicals. Use the resolved source
          // so a hatch or hand can fully occlude the hot specular core.
          vec3 glare=vec3(0.);
          vec2 ray=vec2(.94,.34);
          for(int i=0;i<12;i++){
            float f=(float(i)+.5)/12.;
            vec3 hot=texture2D(source,v+ray*pixel*radius*(.35+3.4*f*f)*vec2(1.7,.86)).rgb;
            glare+=hot*hot*smoothstep(.62,.95,max(hot.r,max(hot.g,hot.b)))*(1.-.54*f);
            ray=mat2(-.73737,.67549,-.67549,-.73737)*ray;
          }
          c=1.-(1.-c)*exp(-glare*cabin*.087);
        }
        float l=dot(c,vec3(.24,.69,.07));
        float grain=(rand(gl_FragCoord.xy+67.*clock)+rand(gl_FragCoord.yx-19.*clock)-1.);
        float mids=smoothstep(.07,.59,l);
        c=mix(vec3(l),c,.967);
        c*=mix(vec3(.78,.91,1.02),vec3(1.07,1.015,.964),mids);
        c+=vec3(.003,.012,.022)*(1.-mids);
        c=c*(.842+.19*mids)-.069*smoothstep(.71,1.,l);
        float highlights=smoothstep(.49,.91,l);
        // The renderer already supplies ACES; this is just the negative-film
        // shoulder that protects bright suits, paper and windows after bloom.
        c=mix(c,c/(1.+.17*c),.84*highlights);
        c=mix(c,vec3(dot(c,vec3(.24,.69,.07))),.055*highlights);
        c+=grain*(.012-.006*l);
        // Keep the lens treatment physical rather than conspicuous: a tiny
        // edge separation and negative-film vignette hold bright practicals
        // together and keep an intimate faceplate from floating in a flat
        // digital frame.
        vec2 lens=v-.5;
        float edge=smoothstep(.16,.49,dot(lens,lens));
        vec2 fringe=lens*pixel*(.38+1.9*edge);
        vec3 split=vec3(texture2D(source,v+fringe).r,c.g,texture2D(source,v-fringe).b);
        c=mix(c,split,.075*edge);
        c*=1.-.115*edge*edge;
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), grade);
  quad.frustumCulled = false;
  screen.add(quad);
  const hidden = [];
  let plate;
  function shoot(distance, radius, t, cabin = 0) {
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
    const shadow = key.shadow;
    aperture.uniforms.occluders.value = shadow.map?.texture ?? null;
    grade.uniforms.cabin.value = cabin;
    aperture.uniforms.scattering.value = shadow.map ? cabin || (scene.fog?.density ?? 0) * distance * 2.9 : 0;
    aperture.uniforms.eyeToSun.value.multiplyMatrices(shadow.matrix, camera.matrixWorld);
    grade.uniforms.keyLight.value.copy(key.color).multiplyScalar(key.intensity);
    grade.uniforms.keyView.value.subVectors(key.position, key.target.position)
      .transformDirection(camera.matrixWorldInverse);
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
