// The inspection camera scatters light from the hot cores of the sensors.
// Extract after occlusion so the glow follows louvers as the machine turns.
const T = globalThis.THREE;
export function lens(renderer) {
  const zero = new T.Vector2();
  const camera = new T.Camera();
  const quad = new T.PlaneGeometry(2, 2);
  const size = new T.Vector2();
  const light = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    depthBuffer: false,
  });
  let frame;
  const input = { value: null };
  function pass(fragmentShader, additive) {
    const mat = new T.ShaderMaterial({
      uniforms: { frame: input, glow: { value: light.texture }, px: { value: size } },
      vertexShader: `
        varying vec2 st;
        void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader,
      depthTest: false,
      depthWrite: false,
      // Preserve the transparent floor outside the machine's silhouette.
      transparent: additive,
      blending: additive ? T.CustomBlending : T.NoBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.ZeroFactor,
      blendDstAlpha: T.OneFactor,
    });
    const mesh = new T.Mesh(quad, mat);
    mesh.frustumCulled = false;
    return mesh;
  }
  const isolate = pass(
    `
    varying vec2 st;
    uniform sampler2D frame;
    uniform vec2 px;
    float hot(vec2 p){
      vec3 c=texture2D(frame,p).rgb;
      return smoothstep(.84,.974,c.r)*smoothstep(.23,.61,c.r-c.b);
    }
    void main(){
      vec2 d=px*vec2(1.,-1.);
      gl_FragColor=vec4(.25*(hot(st-px)+hot(st+px)+hot(st+d)+hot(st-d)));
    }`,
    false,
  );
  const scatter = pass(
    `
    varying vec2 st;
    uniform sampler2D glow;
    void main(){
      float red=texture2D(glow,st,2.).r*.48+texture2D(glow,st,3.7).r*.88+texture2D(glow,st,5.6).r*.74;
      gl_FragColor=vec4(vec3(1.,.084,.009)*red,1.);
    }`,
    true,
  );
  return () => {
    const { width, height } = renderer.domElement;
    if (frame?.image.width !== width || frame.image.height !== height) {
      frame?.dispose();
      frame = new T.FramebufferTexture(width, height, T.RGBAFormat);
      frame.minFilter = frame.magFilter = T.LinearFilter;
      input.value = frame;
      size.set(0.75 / width, 0.75 / height);
      light.setSize(Math.ceil(width / 3), Math.ceil(height / 3));
    }
    renderer.copyFramebufferToTexture(zero, frame);
    renderer.setRenderTarget(light);
    renderer.render(isolate, camera);
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.render(scatter, camera);
    renderer.autoClear = true;
  };
}
