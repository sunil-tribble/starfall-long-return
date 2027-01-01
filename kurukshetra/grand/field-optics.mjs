import { titles } from './field-titles.mjs';

const T = globalThis.THREE;

function setLensTarget(renderer, target, maxLevel) {
  renderer.setRenderTarget(target);
  // r147 creates a new texture and properties on resize or context restore.
  // Limit generateMipmap once per allocation, using Three's binding cache.
  const texture = renderer.properties.get(target.texture);
  if (texture.lensMaxLevel === maxLevel) return;
  const gl = renderer.getContext();
  renderer.state.bindTexture(gl.TEXTURE_2D, texture.__webglTexture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, maxLevel);
  renderer.state.unbindTexture();
  texture.lensMaxLevel = maxLevel;
}

// ACES is applied by the scene materials. Composite in linear light before the
// single conversion to the display's sRGB colour space.
export class CinemaLens {
  constructor(renderer) {
    if (!renderer.capabilities.isWebGL2) return;
    this.target = new T.WebGLRenderTarget(1, 1, {
      samples: Math.min(renderer.capabilities.maxSamples, 4),
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
    });
    this.target.texture.userData.hairTransmission = true;
    // Keep the bright pass small. Its mip chain diffuses the hottest
    // highlights across the silhouette without blurring the actual actor.
    this.halo = new T.WebGLRenderTarget(1, 1, {
      depthBuffer: false,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    this.credits = titles();
    const uniforms = (this.uniforms = {
      frame: { value: this.target.texture },
      halo: { value: this.halo.texture },
      depth: { value: this.target.depthTexture },
      lens: { value: new T.Vector4(.1, 100, 10, 0) },
      titles: { value: this.credits.texture },
      label: { value: new T.Vector4() },
      pitch: { value: new T.Vector2() },
      cone: { value: 0 },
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
    this.glow = new T.ShaderMaterial({
      uniforms: { frame: uniforms.frame, pitch: uniforms.pitch },
      vertexShader: material.vertexShader,
      fragmentShader: threshold,
      depthTest: false, depthWrite: false, toneMapped: false,
    });
    this.composite = material;
    this.screen = new T.Mesh(new T.PlaneGeometry(2, 2), material);
    this.screen.frustumCulled = false;
    this.camera = new T.Camera();
  }
  prepare(renderer) {
    if (!this.target) return;
    // Allocate the multisample attachments and link both fullscreen programs
    // during scene warmup, before the audio and camera clocks start.
    this.resize(renderer);
    setLensTarget(renderer, this.target, 2);
    renderer.clear();
    this.present(renderer);
  }
  resize(renderer) {
    const { width, height } = renderer.domElement;
    this.target.setSize(width, height);
    this.halo.setSize(Math.ceil(width / 4), Math.ceil(height / 4));

    this.uniforms.pitch.value.set(height / (720 * width), 1 / 720);
  }
  render({ renderer, scene, camera, distance, focus, title }) {
    if (!this.target) return renderer.render(scene, camera);
    this.resize(renderer);
    const { width, height } = renderer.domElement;
    this.uniforms.cone.value = 2 / (720 * camera.projectionMatrix.elements[5]);
    this.uniforms.lens.value.set(camera.near, camera.far, focus, Math.min(1, 7.2 / distance));
    const scale = Math.min(height / 1080, width / 790);
    this.credits.update(title);
    this.uniforms.label.value.set(
      width / (768 * scale),
      height / (256 * scale),
      title?.row ?? 0,
      title?.alpha ?? 0,
    );
    // Defocus and hair transmission sample at most level two. Below the
    // .31 blur threshold with near blur off, both use only level zero.
    setLensTarget(renderer, this.target, 2);
    this.target.texture.generateMipmaps = this.uniforms.lens.value.w > .30 || focus < 2.5;
    renderer.render(scene, camera);
    this.target.texture.generateMipmaps = true;
    this.present(renderer);
  }
  present(renderer) {
    this.screen.material = this.glow;
    // Quarter-size glow plus the 2.7 bias samples LOD .7. Allow the full
    // bias on tiny canvases where rounding can dominate the size ratio.
    setLensTarget(renderer, this.halo, Math.min(this.halo.width, this.halo.height) >= 8 ? 1 : 3);
    renderer.render(this.screen, this.camera);
    this.screen.material = this.composite;
    renderer.setRenderTarget(null);
    renderer.render(this.screen, this.camera);
  }
}

const threshold = `
varying vec2 v;
uniform sampler2D frame;
uniform vec2 pitch;
vec3 glint(vec2 off) {
  // Threshold the original highlights before downsampling. The quarter
  // resolution glow pass would otherwise read mip 2 and lose small glints.
  vec3 c = textureLod(frame, v + off * pitch * .69, 0.).rgb;
  float peak = max(c.r, max(c.g,c.b));
  return c * smoothstep(.60, 1., peak);
}
void main() {
  gl_FragColor = vec4(.25 * (glint(vec2(-1.,-1.)) + glint(vec2(1.,-1.))
    + glint(vec2(-1.,1.)) + glint(vec2(1.,1.))), 1.);
}`;

const develop = `
varying vec2 v;
uniform sampler2D frame, depth, titles, halo;
uniform vec4 label;
uniform vec4 lens;
uniform vec2 pitch;
float viewRange(vec2 p) {
  return (lens.x * lens.y) / (lens.y - texture2D(depth, p).r * (lens.y - lens.x));
}
// Estimate occlusion in opposing pairs. A plane seen at a grazing angle
// contributes opposite slopes that cancel. Reject far silhouettes so the
// foreground bow cannot darken the character or the sky behind it.
uniform float cone;
float rise(vec2 offset, float z, float radius) {
  float delta = (z-viewRange(v + offset)) / radius;
  return clamp(delta,-1.,1.)*(1.-smoothstep(2.,6.,abs(delta)));
}
float cavity(float z) {
  vec2 axis = vec2(.93,.367);
  float result = 0.;
  for (int i=0; i<5; ++i) {
    float r = 1.75 + float(i) * 1.38;
    float radius = max(.00001, z*r*cone);
    vec2 shift = pitch*axis*r;
    float bend = rise(shift,z,radius) + rise(-shift,z,radius);
    result += smoothstep(.12,1.46,bend);
    axis = mat2(-.73737,.67549,-.67549,-.73737)*axis;
  }
  return result * .2;
}
void main() {
  vec4 pixel = textureLod(frame, v, 0.);
  vec3 rgb = pixel.rgb;
  // The depth discontinuity at an archer's profile must stay sharp. Reject
  // taps from in front of the focal plane when diffusing the distant army.
  float focus = lens.z;
  float distanceToLens = viewRange(v);
  float macro = 1. - smoothstep(.58, 1.63, focus);
  float coc = smoothstep(.19 - .123 * macro, .86 - .54 * macro, 1. - focus / distanceToLens) * lens.w;
  // Defocus the bow passing the near side of the lens on tight shots.
  float nearBlur = smoothstep(.22 - .126 * macro, .61 - .28 * macro, 1. - distanceToLens / focus) * (1. - smoothstep(1.3, 2.5, lens.z));
  coc = max(nearBlur, coc);
  if (coc > .025) {
    // A far defocus sample covers several pixels. Filter its colour footprint
    // before gathering, but use full-resolution depth to keep fine hairs sharp.
    float level = 2. * smoothstep(.31, .94, coc);
    float weight = .667 - .28 * coc;
    vec3 light = weight * rgb;
    vec2 d = vec2(1., 0.);
    for (int i = 0; i < 10; ++i) {
      d = mat2(-.73737, .67549, -.67549, -.73737) * d;
      vec2 tap = v + d * sqrt((float(i) + 1.) * 1.5) * pitch * coc * (1.65 + .48 * macro);
      float ratio = viewRange(tap) / focus;
      float alpha = nearBlur > .025 ? 1. - smoothstep(.74, .96, ratio) : smoothstep(1.04, 1.42, ratio);
      vec3 tapColor = textureLod(frame, tap, level).rgb;
      // The bright rim of a blurred lamp carries more light than the rim
      // of a dark silhouette, which keeps distant metal glints alive.
      alpha *= 1. + .68 * dot(tapColor, vec3(.26,.65,.09));
      light += tapColor * alpha;
      weight += alpha;
    }
    rgb = light / weight;
  }
  // A fine shaft covers only part of a pixel but writes its full depth.
  // Refilter the uncovered army through the hair, using only nearby taps
  // beyond the focal plane. Solid surfaces leave alpha at one.
  if (pixel.a < .999 && pixel.a > .03 && distanceToLens < 9. && lens.w > .31 && coc < .3) {
    vec3 back = vec3(0.);
    float weight = 0.;
    vec2 d = vec2(.93,.367);
    for (int i = 0; i < 6; ++i) {
      vec2 tap = v + d * pitch * (2.4 + float(i)*.88);
      float farSide = smoothstep(1.28, 2., viewRange(tap) / focus);
      back += textureLod(frame,tap,2.).rgb * farSide;
      weight += farSide;
      d = mat2(-.73737,.67549,-.67549,-.73737) * d;
    }
    back /= max(.01,weight);
    float transmission = pixel.a;
    vec3 filtered = transmission * back + min(rgb,vec3(.062)) * (1.-transmission);
    rgb = mix(rgb, filtered, smoothstep(.08,.88,transmission)*smoothstep(0.,1.8,weight));
  }
  if (distanceToLens < 9. && coc < .22) {
    float strength = (1.-smoothstep(4.,9.,distanceToLens))*(1.-smoothstep(.025,.22,coc));
    rgb *= 1. - strength * cavity(distanceToLens) * vec3(.49,.59,.66);
  }
  vec2 p = v * 2. - 1.;
  vec3 fringe = texture2D(halo, v, 1.).rgb * .115 + texture2D(halo, v, 2.7).rgb * .14;
  rgb += fringe * vec3(1.,.83,.62) * (1. - .81 * rgb);
  float luma = dot(rgb, vec3(.2126,.7152,.0722));
  vec3 grade = mix(vec3(.77,.957,1.13), vec3(1.084,1.025,.948), smoothstep(.006,.42,luma));
  rgb = mix(vec3(luma), rgb, .84) * grade;
  // Compress the shoulder above diffuse white and keep detail in steel and hair.
  rgb *= .74 + .39*smoothstep(.012, .39, luma);
  rgb /= 1. + .31 * max(vec3(0.), rgb - .59);
  rgb = mix(rgb, vec3(dot(rgb,vec3(.26,.65,.09))), .16 * smoothstep(.5,.99,luma));
  rgb *= 1. - .31 * smoothstep(.28, 1.94, dot(p,p));
  rgb += vec3(.002,.003,.005) * (1. - luma);
  gl_FragColor = vec4(rgb, 1.);
  #include <encodings_fragment>
  vec2 uv = v * label.xy;
  if (label.w > 0. && uv.x < 1. && uv.y < 1.) {
    vec4 ink = texture2D(titles, vec2(uv.x, clamp(uv.y,.012,.988)));
    gl_FragColor.rgb = mix(gl_FragColor.rgb, ink.rgb, ink.a * label.w * (1. - smoothstep(.79, 1., uv.y)) * (1. - smoothstep(.91, 1., uv.x)));
  }
}`;
