const T = globalThis.THREE;

// The bottom of the plate sits on the horizon. Blend the two ends over
// the unlit sector and converge on a single zenith above the clouds.
export const daylight = `
  uniform sampler2D monsoon;
  vec3 skyLight(vec3 ray) {
    float h = max(0., ray.y);
    float a = atan(ray.x*.967+ray.z*.255, -ray.z*.967+ray.x*.255);
    float u = .517 + a*.145;
    float v = .021 + h*(1.88-.84*h);
    vec3 air = texture2D(monsoon, vec2(u, v)).rgb;
    float blend = smoothstep(.89,.975,u);
    air = mix(air, texture2D(monsoon, vec2(max(0., u-.911062), v)).rgb, blend);
    return mix(air, vec3(.108,.171,.243), smoothstep(.32,.83,h));
  }
`;

// Bake just once. Preserve the direct sun as a shadow caster and rebuild
// radiance in the small bright cloud breaks for metals and the wet cornea.
export function reflections(renderer, uniforms, clay, districts, half) {
  const world = new T.Scene();
  const dome = new T.Mesh(
    new T.SphereGeometry(12, 32, 16),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, clay: { value: clay } },
      depthWrite: false,
      side: T.BackSide,
      toneMapped: false,
      vertexShader: `varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
      fragmentShader:
        daylight +
        `
      varying vec3 ray;
      uniform sampler2D clay;
      void main() {
        vec3 d = normalize(ray);
        vec3 plate = skyLight(d);
        float bright = dot(plate, vec3(.27,.64,.09));
        vec3 radiance = pow(plate, vec3(2.2))*(2.2 + 7.*bright*bright);
        radiance += vec3(.13,.22,.34)*smoothstep(.0,.53,d.y);
        float az = atan(d.x,d.z);
        float peak = .026+.012*sin(az*11.)+.006*cos(az*63.);
        // Project the same clay as the plain from shoulder height. Keep
        // the oblique horizon finite and mipped for the roughness chain.
        vec2 patchUV = 1.6*d.xz/max(.035,-d.y);
        vec3 sand = texture2D(clay,patchUV*.54).rgb;
        vec3 strata = texture2D(clay,mat2(.8,.6,-.6,.8)*patchUV*.075).rgb;
        vec3 soil = mix(sand*sand,strata*strata,.42)*vec3(.45,.62,.73);
        soil *= .34+.66*smoothstep(.0,.21,-d.y);
        gl_FragColor = vec4(mix(soil,radiance,smoothstep(peak,peak+.012,d.y)),1.);
      }`,
    }),
  );
  // PMREM r147 captures around (0,0,0). Move the real skyline into that
  // space once, before the view frustum starts compacting its instances.
  const ridge = new T.Group();
  ridge.position.set(-half, -1.6, -half);
  ridge.add(...districts);
  dome.renderOrder = -1;
  world.add(dome, ridge);
  const filter = new T.PMREMGenerator(renderer);
  try {
    return filter.fromScene(world, 0, 0.1, half * 3);
  } finally {
    ridge.clear();
    filter.dispose();
    dome.geometry.dispose();
    dome.material.dispose();
  }
}
