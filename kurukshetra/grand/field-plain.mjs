const T = globalThis.THREE;

// The engine owns the survey, collision, contact atlas and outer terrain.
// Use the same bed and biome coordinates for the visible field and skirt.
export function dressPlain(scene, clay, { t, noiseMap }) {
  const { contact, maps } = scene.userData.region;
  const ground = scene.children.find((o) => o.geometry?.attributes.biome);
  const material = ground.material;
  clay.wrapS = clay.wrapT = T.RepeatWrapping;
  clay.anisotropy = 4;
  material.map = clay;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      earthTime: t,
      weather: noiseMap,
      ash: { value: maps[8] },
      scree: { value: maps[6] },
      stamp: { value: contact.texture },
      width: { value: contact.span },
    });
    shader.vertexShader =
      "attribute vec4 biome; varying vec4 soil; varying vec3 bed;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsoil=biome; bed=position;",
      );
    shader.fragmentShader =
      "varying vec4 soil; varying vec3 bed; uniform sampler2D ash,scree,stamp,weather; uniform float earthTime,width;\n" +
      shader.fragmentShader
        .replace("#include <map_fragment>", plain)
        .replace("#include <normal_fragment_maps>", relief)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor=.97-.33*pressed;");
  };
  material.addEventListener("dispose", () => clay.dispose());
}

const plain = `
  vec2 p = bed.xz;
  vec2 d = p - (width-48.)*.5;
  float r = length(d);
  float reach = max(abs(d.x),abs(d.y))-(width-48.)*.5;
  // Three overlapping scales. Distort the closest one with the coarse
  // texture to break up repeating prints on a long raking shot.
  vec2 wheel = abs(d);
  vec4 drift = texture2D(ash, p*.021);
  vec3 base = texture2D(map, mat2(.8,.6,-.6,.8)*p*.075 + .32*drift.rg).rgb;
  vec2 uvClay = .54*p+.36*base.rg + .7*drift.rg;
  vec3 gravel = texture2D(map, uvClay).rgb;
  vec3 rock = texture2D(scree, vec2(.094*p.x+.069*p.y,.24*bed.y+.053*p.x-.066*p.y)).rgb;
  vec3 pigment = gravel*gravel;
  vec3 albedo = mix(pigment, base*base, .32)*vec3(.47,.54,.57);
  float path = min(wheel.x,abs(.5*wheel.x-.8660254*wheel.y));
  float packed = smoothstep(.31,1.22,soil.x+.53*(base.r-.56));
  float erosion = smoothstep(.3,.85,gravel.r + .49*base.g + drift.a*.38 - .35);
  float irregular = .24*(drift.g-.4)+.093*(base.r-.58);
  float aa = .7*length(fwidth(p));
  // The two chariot wheels cut paired furrows along the earth.
  float rut = abs(abs(path + irregular * 2. - 1.18) - .43);
  float track = (1.-smoothstep(.012,.078+aa,rut))*soil.w*smoothstep(9.,15.,r);
  float worn = (1.-smoothstep(.16,.64,aa))*erosion;
  float pressed = track*worn;
  albedo *= mix(vec3(.48,.62,.68),vec3(1.15,1.08,.96),packed);
  albedo *= (.84+.27*drift.a)*soil.z;
  albedo *= 1.-.25*pressed;
  // A broken powder line left by the chariot turning in the clearing.
  float ring = abs(r+irregular*2.-19.6);
  float chalk = (1.-smoothstep(.04,.135+aa,abs(ring-.36)))*worn;
  albedo += vec3(.117,.082,.043)*chalk;
  float ridge = clamp(soil.y+.7*smoothstep(.22,1.4,bed.y),0.,1.);
  albedo = mix(albedo,rock*vec3(.29,.285,.33)*soil.z,ridge);
  float ao = texture2D(stamp,(p+24.)/width).r;
  vec2 cloud = p*.0052-vec2(.0031,.0012)*earthTime;
  // Wind carries the broken cloud shadow across the field. Keep the
  // low octaves independent of the repeating ground relief.
  vec2 air = mat2(.8,-.6,.6,.8)*cloud;
  float gap = .62*texture2D(weather,air*.017).r +
    .27*texture2D(weather,cloud*.051).r + .11*texture2D(weather,air*.135).r;
  float shade = .69+.42*smoothstep(.22,.67,gap);
  diffuseColor.rgb *= albedo*mix(ao,1.,smoothstep(16.,23.,reach))*shade;
`;

const relief = `
  float lift = dot(gravel,vec3(.24,.64,.12))*.0045 + base.g*.018 - .003*pressed;
  lift *= 1.-smoothstep(.012,.088,length(fwidth(uvClay)));
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 u=cross(dy,normal),v=cross(normal,dx);
  normal=normalize(normal-(u*dFdx(lift)+v*dFdy(lift))/max(dot(dx,u),1e-8));
`;
