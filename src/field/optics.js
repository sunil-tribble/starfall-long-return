// Post-process only the resolved, antialiased scene. The broadcast overlay and
// tactical view stay pixel sharp. All passes stay on the GPU.
const T = globalThis.THREE;
const vertexShader = `
varying vec2 v;
void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const threshold = `
vec3 bright(vec2 p) {
  vec3 c=texture2D(source,p).rgb;
  float light=max(c.r,max(c.g,c.b));
  return c*c*smoothstep(.72,1.,light)*smoothstep(.24,.74,dot(c,vec3(.28,.58,.14)));
}
void main(){
  vec2 d=pixel*.96;
  gl_FragColor=vec4(.25*(bright(v+d)+bright(v-d)+bright(v+vec2(d.x,-d.y))+bright(v+vec2(-d.x,d.y))),1.);
}`;
const blur = `
void main(){
  vec3 c=.227027*texture2D(source,v).rgb;
  c+=.316216*(texture2D(source,v+1.384615*pixel).rgb+texture2D(source,v-1.384615*pixel).rgb);
  c+=.070270*(texture2D(source,v+3.230769*pixel).rgb+texture2D(source,v-3.230769*pixel).rgb);
  gl_FragColor=vec4(c,1.);
}`;
const grade = `
uniform sampler2D nearGlow, farGlow;
uniform float studio;
void main(){
  vec3 col=texture2D(source,v).rgb;
  vec3 hot=texture2D(nearGlow,v).rgb;
  vec3 air=texture2D(farGlow,v).rgb;
  float light=dot(col,vec3(.28,.58,.14));
  vec3 warm=vec3(1.072,1.009,.938), cool=vec3(.824,.951,1.046);
  // The film grade favors the sunlit battlefield. Keep whites neutral
  // under the softboxes and roll the shoulder off before silhouettes bloom.
  vec3 balanceRGB=mix(cool,warm,smoothstep(.1,.67,light));
  col=mix(vec3(light),col,1.045)*mix(balanceRGB,vec3(.986,1.,1.032),studio);
  // Retain the center exposure and ease the edges into cooler shadow.
  vec2 edge=(v-.5)*vec2(1.02,.96);
  float lens=smoothstep(.035,.55,dot(edge,edge));
  // Preserve the darkest two stops of the studio floor and undercarriage.
  float toe=.018-.014*studio*(1.-smoothstep(.048,.31,light));
  col=(col*(1.07-.067*col)-toe)*mix(vec3(1.),vec3(.73,.76,.816),lens);
  float horizon=smoothstep(.64,1.,v.y);
  col=mix(col,vec3(.38,.48,.59),horizon*horizon*.115);
  vec3 glow=(.68*hot+.84*air)*mix(1.,.36,studio);
  col=1.-(1.-col)*exp(-1.42*glow/(1.+1.25*glow));
  gl_FragColor=vec4(col,1.);
}`;

export class Optics {
  constructor() {
    this.screen = new T.Scene();
    this.camera = new T.Camera();
    this.pixel = new T.Vector2();
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), null);
    this.quad.frustumCulled = false;
    this.screen.add(this.quad);
    this.origin = new T.Vector2();
    const pass = (code) =>
      new T.ShaderMaterial({
        depthWrite: false,
        depthTest: false,
        toneMapped: false,
        vertexShader,
        fragmentShader: 'varying vec2 v;uniform sampler2D source;uniform vec2 pixel;\n' + code,
        uniforms: {
          source: { value: null },
          pixel: { value: this.pixel },
          nearGlow: { value: null },
          farGlow: { value: null },
        },
      });
    this.bright = pass(threshold);
    this.blur = pass(blur);
    this.compose = pass(grade);
    this.compose.uniforms.studio = { value: 0 };
    this.layers = Array.from({ length: 3 }, () => new T.WebGLRenderTarget(1, 1, { depthBuffer: false }));
  }
  apply(renderer, studio = false) {
    this.compose.uniforms.studio.value = Number(studio);
    const { width: w, height: h } = renderer.domElement;
    const [small, temp, large] = this.layers;
    if (this.color?.image.width !== w || this.color.image.height !== h) {
      this.color?.dispose();
      this.color = new T.FramebufferTexture(w, h, T.RGBAFormat);
      this.color.minFilter = this.color.magFilter = T.LinearFilter;
      for (const layer of this.layers)
        layer.setSize(Math.max(1, Math.ceil(w / 4)), Math.max(1, Math.ceil(h / 4)));
    }
    renderer.copyFramebufferToTexture(this.origin, this.color);
    const pass = (mat, src, out, x = 0, y = 0) => {
      mat.uniforms.source.value = src;
      this.pixel.set(x, y);
      this.quad.material = mat;
      renderer.setRenderTarget(out);
      renderer.render(this.screen, this.camera);
    };
    pass(this.bright, this.color, small, 1 / w, 1 / h);
    const scale = 1 / 216;
    for (const [target, radius] of [
      [small, 1],
      [large, 3.8],
    ]) {
      pass(this.blur, small.texture, temp, (scale * radius * h) / w, 0);
      pass(this.blur, temp.texture, target, 0, scale * radius);
    }
    this.compose.uniforms.nearGlow.value = small.texture;
    this.compose.uniforms.farGlow.value = large.texture;
    pass(this.compose, this.color, null);
  }
}
