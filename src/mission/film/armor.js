// Both imported rigs keep their authored UV wear. The finer spray, milling
// marks and chips live in bind space so the acting can't move them over a plate.
const T = globalThis.THREE;

const layers = `
  #include <normal_fragment_maps>
  vec3 paint = sampledDiffuseColor.rgb;
  float steel = metalnessFactor;
  float tooth = roughnessFactor;
  #ifdef IRONVEX
    // Sen's atlas already contains the oxidised bronze and pale ceramic.
    float optic = smoothstep(.41,.88,paint.r) * smoothstep(.105,.42,paint.g)
      * smoothstep(.19,.55,paint.r-paint.b);
    float shell = smoothstep(.031,.15,paint.g)*(1.-smoothstep(.01,.102,paint.r-paint.b));
    vec3 enamel = mix(paint*vec3(.96,.94,.93),sqrt(paint)*vec3(.96,1.,1.04),shell*.43);
    float baseRoughness = tooth + .034;
    float baseMetal = clamp(steel+.13-.51*shell,.09,.79);
    float power = optic*1.84;
  #else
    // The R-325 maps have a 16/255 sRGB graphite floor. Unpack the
    // manufactured contrast in linear light, leaving gaskets unpainted.
    float plate = smoothstep(.0054,.015,paint.g);
    float shell = smoothstep(.13,.74,steel)*plate;
    vec3 phosphate = vec3(.013,.017,.022) + paint.g*vec3(1.85,2.1,2.4);
    float transfer = smoothstep(.021,.052,paint.g);
    vec3 enamel = mix(phosphate,diffuse*(.153+3.2*paint.g),shell);
    enamel = mix(enamel,vec3(.121,.119,.107),transfer*.49);
    float baseRoughness = .549 + (tooth-.30)*1.12 - .111*shell + .045*transfer;
    float baseMetal = mix(.46+.38*steel,.165,shell);
    float optic = 0.;
    float power = 0.;
    #ifdef USE_EMISSIVEMAP
      float lamp = texture2D(emissiveMap,vUv).r;
      optic = smoothstep(.0007,.017,lamp);
      power = 32.*lamp + .65*optic;
    #endif
  #endif

  // Convexity in inverse metres. Normal variation alone also marks inside
  // corners and increases with camera distance, making edge chips crawl.
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
  float curve = (dot(dx,dFdx(geometryNormal))+dot(dy,dFdy(geometryNormal)))
    / max(1.e-10,dot(dx,dx)+dot(dy,dy));
  float edge = smoothstep(18.,130.,curve);
  float recess = smoothstep(18.,140.,-curve);

  vec2 plateUV = vec2(platePoint.x-.57*platePoint.z,platePoint.y+.71*platePoint.z) + wear;
  vec3 patina = texture2D(armorGrain,plateUV*2.73).rgb;
  vec3 grit = texture2D(armorGrain,plateUV*8.37+.031*patina.rg).rgb;
  float file = texture2D(armorGrain,plateUV*vec2(.71,14.3)+.023*patina.gr).g;
  float cut = smoothstep(.53,.69,file) * smoothstep(.42,.67,patina.r);
  float damage = .46*grit.g + .21*grit.b + .33*patina.r;
  float chip = smoothstep(.623,.76,damage + .21*edge + .115*cut + .09*(wear-.6));
  float polish = clamp(chip+.42*edge*(.45+grit.g),0.,1.)*(1.-optic);
  float scale = 1.+.33*(patina.r-.5)+.4*(grit.g-.4)+.16*(grit.b-.5)-.38*recess;
  enamel *= scale * (1.-.23*cut);
  vec3 exposed = mix(vec3(.15,.119,.089),vec3(.44,.47,.50),smoothstep(.1,.72,polish));
  diffuseColor.rgb = mix(mix(enamel,exposed,polish),opticTint*.36,optic);
  metalnessFactor = mix(mix(baseMetal,.84,polish),.04,optic);
  roughnessFactor = clamp(baseRoughness + .15*(patina.g-.4)+.17*(grit.g-.4)
    + .16*(file-.4) + .15*recess + .09*cut - .156*polish,.32,.84);
  roughnessFactor = mix(roughnessFactor,.24,optic);
  totalEmissiveRadiance = opticTint * power * opticGain;

  // Thin deposits sit above the existing tangent-space bolts. Chip depth
  // and grain height are in metres. Mip filtering removes subpixel chatter.
  float height = (.000089*grit.b+.00018*grit.g-.000145*chip-.000091*cut)*(1.-optic);
  vec3 tx = cross(dy,normal), ty = cross(normal,dx);
  float area = dot(dx,tx);
  vec3 slope = tx*dFdx(height)+ty*dFdy(height);
  normal = normalize(normal-sign(area)*slope/max(1.e-9,abs(area)));
`;

function armor(source, { probe, grain }, spec, opticGain) {
  const skin = new T.MeshPhysicalMaterial({
    name: source.name,
    map: source.map,
    normalMap: source.normalMap,
    normalScale: source.normalScale.clone().multiplyScalar(0.94),
    roughnessMap: source.roughnessMap,
    metalnessMap: source.metalnessMap,
    emissiveMap: source.emissiveMap,
    side: source.side,
    roughness: 1,
    metalness: 1,
    color: spec.body,
    envMap: probe,
    envMapIntensity: 0.65,
    clearcoat: 0.38,
    clearcoatRoughness: 0.295,
  });
  if (spec.ironvex) skin.defines.IRONVEX = 1;
  const tint = new T.Color(spec.edge);
  if (T.ColorManagement.legacyMode) {
    tint.convertSRGBToLinear();
    skin.color.convertSRGBToLinear();
  }
  skin.userData.opticGain = opticGain;
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.armorGrain = grain;
    shader.uniforms.opticTint = { value: tint };
    shader.uniforms.opticGain = opticGain;
    shader.uniforms.wear = { value: spec.wear };
    shader.vertexShader = 'varying vec3 platePoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef IRONVEX
         platePoint = position;
       #else
         platePoint = position.xzy*vec3(.01,.01,-.01);
       #endif`);
    shader.fragmentShader = `
      varying vec3 platePoint;
      uniform sampler2D armorGrain;
      uniform vec3 opticTint;
      uniform float opticGain, wear;
    ` + shader.fragmentShader
      .replace('#include <normal_fragment_maps>', layers)
      .replace('#include <emissivemap_fragment>', '')
      .replace('#include <lights_physical_fragment>', `
        #include <lights_physical_fragment>
        material.clearcoat *= mix(shell*(1.-polish),1.,optic);
        material.clearcoatRoughness = min(1.,material.clearcoatRoughness + .1*cut);
      `);
  };
  return skin;
}

export function materialize(skin, stage, spec) {
  const gain = { value: 1 };
  const finish = (material) => armor(material, stage, spec, gain);
  skin.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = part.receiveShadow = true;
    part.material = Array.isArray(part.material) ? part.material.map(finish) : finish(part.material);
  });
  return gain;
}

export function foundry(source, stage) {
  return armor(source, stage, { body: 0xffffff, edge: 0xffa74c, wear: 0.62, ironvex: true }, { value: 1 });
}
