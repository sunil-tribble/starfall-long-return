// The r147 directional shadow stores orthographic depth packed in RGBA.
// Use its existing depth texture and bias, so skin and armor stay in register.
export function penumbra(shader) {
  shader.fragmentShader = shader.fragmentShader.replace('#include <shadowmap_pars_fragment>',
    '#include <shadowmap_pars_fragment>\n' + filter);
}

const filter = /* glsl */ `
#ifdef USE_SHADOWMAP
float filteredSun(sampler2D depth, vec2 size, float bias, float radius, vec4 coord) {
  if (radius <= 1.) return getShadow(depth, size, bias, radius, coord);
  vec3 q = coord.xyz / coord.w;
  if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.;
  q.z += bias;
  vec2 texel = 1. / size;
  // Probe the occluder gap on a small cross. A brow close to its lid
  // casts a sharper edge than a raised bow falling across a chest.
  vec2 stepUV = texel * 1.45;
  vec4 offset = vec4(stepUV, -stepUV);
  vec4 z = vec4(unpackRGBAToDepth(texture2D(depth, q.xy + offset.xy)),
                unpackRGBAToDepth(texture2D(depth, q.xy + offset.zy)),
                unpackRGBAToDepth(texture2D(depth, q.xy + offset.xw)),
                unpackRGBAToDepth(texture2D(depth, q.xy + offset.zw)));
  vec4 gap = clamp(q.z - z, 0., .08);
  #ifdef ASTRA_SKIN
    // Reuse the blocker probe to estimate the thickness of a backlit
    // surface. Uncovered taps at the silhouette carry no thickness.
    vec4 covered = step(vec4(.000001), gap);
    skinPath = skinDepthScale * dot(gap, covered) / max(1., dot(covered, vec4(1.)));
  #endif
  float width = 1.08 + min(4.4, dot(gap, vec4(radius * .25)));
  vec2 tap = vec2(.893, .45) * width * texel;
  float sum = 0.;
  // A fixed-angle disk avoids screen-space noise crawling over motion.
  for (int i = 0; i < 16; i++) {
    sum += texture2DCompare(depth, q.xy + tap * sqrt((float(i) + .5) / 16.), q.z);
    tap = mat2(-.737369, .67549, -.67549, -.737369) * tap;
  }
  return sum * .0625;
}
#define getShadow filteredSun
#endif
`;
