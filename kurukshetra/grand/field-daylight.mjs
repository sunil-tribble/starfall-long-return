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
export function reflections(renderer, uniforms) {
  const world = new T.Scene();
  const dome = new T.Mesh(
    new T.SphereGeometry(12, 32, 16),
    new T.ShaderMaterial({
      uniforms,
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
      void main() {
        vec3 d = normalize(ray);
        vec3 plate = skyLight(d);
        float bright = dot(plate, vec3(.27,.64,.09));
        vec3 radiance = pow(plate, vec3(2.2))*(2.2 + 7.*bright*bright);
        radiance += vec3(.13,.22,.34)*smoothstep(.0,.53,d.y);
        float az = atan(d.x,d.z);
        float peak = .026+.012*sin(az*11.)+.006*cos(az*63.);
        float relief = sin(az*26.)*.028+cos(az*7.)*.017;
        vec3 soil = vec3(.133,.091,.063) + vec3(relief);
        soil *= .42+.58*smoothstep(.0,.18,-d.y);
        gl_FragColor = vec4(mix(soil,radiance,smoothstep(peak,peak+.012,d.y)),1.);
      }`,
    }),
  );
  world.add(dome);
  const filter = new T.PMREMGenerator(renderer);
  const result = filter.fromScene(world, 0, 0.1, 32);
  filter.dispose();
  dome.geometry.dispose();
  dome.material.dispose();
  return result;
}
