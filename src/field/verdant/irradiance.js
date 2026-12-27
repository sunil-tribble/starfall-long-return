// A single survey of the static terrain before the roster and effects enter
// the scene. Moving units can receive light from ground outside the viewport.
// Bake incident color and sky access separately so a storm can dim the bounce
// without also opening up occluded pockets between rocks.
const T = globalThis.THREE;

export function groundLight(renderer, scene, key, size) {
  const span = size + 8, mid = size / 2, half = span / 2;
  const side = Math.min(512, Math.ceil(span * 4));
  const camera = new T.OrthographicCamera(-half, half, half, -half, .1, 80.1);
  camera.position.set(mid, 64.1, mid);
  camera.up.set(0, 0, -1);
  camera.lookAt(mid, 0, mid);
  const survey = new T.WebGLRenderTarget(side, side, {
    depthTexture: new T.DepthTexture(side, side, T.UnsignedIntType),
  });
  const grid = new T.WebGLRenderTarget(side, side, { depthBuffer: false });
  const gather = new T.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      bed: { value: survey.texture },
      heights: { value: survey.depthTexture },
      scale: { value: 1 / span },
    },
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
      varying vec2 v;
      uniform sampler2D bed, heights;
      uniform float scale;
      void main(){
        float y=texture2D(heights,v).r;
        vec3 sum=vec3(0.);
        float access=0., weight=0.;
        // March out along each azimuth. Once a ridge is above the segment
        // to a sample, that texel cannot contribute to this probe.
        vec2 dir=vec2(1.,0.);
        for(int i=0;i<16;i++){
          float horizon=-12.;
          for(int j=0;j<7;j++){
            float d=.23+.135*float(j*j);
            vec2 uv=v+scale*d*dir;
            float rise=(y-texture2D(heights,uv).r)*80.;
            float slope=(rise-.57)/d;
            float k=smoothstep(horizon-.08,horizon+.02,slope)/(1.+d*d);
            sum+=texture2D(bed,uv).rgb*k;
            weight+=k;
            horizon=max(horizon,slope);
          }
          float hill=max(0.,horizon);
          access+=1./(1.+hill*hill);
          dir=mat2(.92387953,.38268343,-.38268343,.92387953)*dir;
        }
        gl_FragColor=vec4(sum/max(.01,weight),access/16.);
      }`,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), gather);
  quad.frustumCulled = false;
  const saved = renderer.getRenderTarget(), fog = scene.fog;
  const eye = key.shadow.camera;
  const { zoom, far } = eye;
  const position = key.position.clone(), target = key.target.position.clone();
  try {
    scene.fog = null;
    key.target.position.set(mid, 0, mid);
    key.position.set(-34, 22, -14).normalize().multiplyScalar(span).add(key.target.position);
    eye.zoom = 19 / (half * Math.SQRT2);
    eye.far = 2 * span;
    eye.updateProjectionMatrix();
    renderer.setRenderTarget(survey);
    renderer.render(scene, camera);
    renderer.setRenderTarget(grid);
    renderer.render(quad, camera);
  } finally {
    renderer.setRenderTarget(saved);
    scene.fog = fog;
    key.position.copy(position);
    key.target.position.copy(target);
    Object.assign(eye, { zoom, far });
    eye.updateProjectionMatrix();
    survey.dispose();
    gather.dispose();
    quad.geometry.dispose();
  }
  return grid;
}
