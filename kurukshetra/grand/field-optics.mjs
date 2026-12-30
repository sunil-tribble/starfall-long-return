import { titles } from './field-titles.mjs';

const T = globalThis.THREE;

// ACES is applied by the scene materials. Composite in linear light before the
// single conversion to the display's sRGB colour space.
export class CinemaLens {
  constructor(renderer) {
    if (!renderer.capabilities.isWebGL2) return;
    this.target = new T.WebGLRenderTarget(1, 1, {
      samples: Math.min(renderer.capabilities.maxSamples, 4),
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    });
    this.credits = titles();
    const uniforms = (this.uniforms = {
      frame: { value: this.target.texture },
      depth: { value: this.target.depthTexture },
      lens: { value: new T.Vector4() },
      titles: { value: this.credits.texture },
      label: { value: new T.Vector4() },
      pitch: { value: new T.Vector2() },
    });
    const material = new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      vertexShader: `varying vec2 v;
      void main() {
        v = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }`,
      fragmentShader: develop,
    });
    this.screen = new T.Mesh(new T.PlaneGeometry(2, 2), material);
    this.screen.frustumCulled = false;
    this.camera = new T.Camera();
  }
  render({ renderer, scene, camera, distance, title }) {
    if (!this.target) return renderer.render(scene, camera);
    const { width, height } = renderer.domElement;
    this.target.setSize(width, height);
    this.uniforms.lens.value.set(camera.near, camera.far, distance, Math.min(1, 6 / distance));
    this.uniforms.pitch.value.set(height / (720 * width), 1 / 720);
    const scale = Math.min(height / 1080, width / 790);
    this.credits.update(title);
    this.uniforms.label.value.set(
      width / (768 * scale),
      height / (256 * scale),
      title?.row ?? 0,
      title?.alpha ?? 0,
    );
    renderer.setRenderTarget(this.target);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(this.screen, this.camera);
  }
}

const develop = `
varying vec2 v;
uniform sampler2D frame, depth, titles;
uniform vec4 label;
uniform vec4 lens;
uniform vec2 pitch;
float viewRange(vec2 p) {
  return (lens.x * lens.y) / (lens.y - texture2D(depth, p).r * (lens.y - lens.x));
}
void main() {
  vec3 rgb = texture2D(frame, v).rgb;
  // The depth discontinuity at an archer's profile must stay sharp. Reject
  // taps from in front of the focal plane when diffusing the distant army.
  float focus = lens.z * .95;
  float distanceToLens = viewRange(v);
  float coc = smoothstep(.23, .92, 1. - focus / distanceToLens) * lens.w;
  if (coc > .025) {
    vec3 light = rgb;
    float weight = 1.;
    vec2 d = vec2(1., 0.);
    for (int i = 0; i < 15; ++i) {
      d = mat2(-.73737, .67549, -.67549, -.73737) * d;
      vec2 tap = v + d * sqrt(float(i) + 1.) * pitch * coc * 1.04;
      float alpha = smoothstep(1.05, 1.55, viewRange(tap) / focus);
      light += texture2D(frame, tap).rgb * alpha;
      weight += alpha;
    }
    rgb = light / weight;
  }
  vec2 p = v * 2. - 1.;
  float luma = dot(rgb, vec3(.2126,.7152,.0722));
  vec3 grade = mix(vec3(.76,.93,1.14), vec3(1.08,1.02,.97), smoothstep(.015,.65,luma));
  rgb = mix(vec3(luma), rgb, .88) * grade;
  // Compress the shoulder above diffuse white and keep detail in steel and hair.
  rgb *= .86 + .32*smoothstep(.064, .42, luma);
  rgb /= 1. + .24 * max(vec3(0.), rgb - .56);
  rgb *= 1. - .31 * smoothstep(.28, 1.94, dot(p,p));
  rgb += vec3(.002,.004,.007) * (1. - luma);
  gl_FragColor = vec4(rgb, 1.);
  #include <encodings_fragment>
  vec2 uv = v * label.xy;
  if (label.w > 0. && uv.x < 1. && uv.y < 1.) {
    vec4 ink = texture2D(titles, vec2(uv.x, clamp(uv.y,.012,.988)));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, ink.rgb, ink.a * label.w * (1. - smoothstep(.79, 1., uv.y)) * (1. - smoothstep(.91, 1., uv.x)));
  }
}`;
