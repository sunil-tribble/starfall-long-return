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
  totalEmissiveRadiance = opticTint * power;
  // The imported pupils have no bone weights. Run the shutter in rest
  // space on the glass, keeping the suit lamps independent of eye focus.
  #ifdef IRONVEX
    vec2 visor = platePoint.xy - vec2(-.041,.065);
    if (platePoint.w>.5 && platePoint.z>.071) {
      // The bronze visor runs obliquely across both halves of the helm.
      // Follow the V under the brow, above the fixed vertical power bus.
      float brow = visor.y - abs(visor.x)*(visor.x<0. ? .63 : .38);
      float line = 1.-smoothstep(.003,.007,abs(brow+.002*sight.y)+.006*sight.z);
      float width = smoothstep(.006,.012,abs(visor.x))*(1.-smoothstep(.038,.05,abs(visor.x)));
      float offset = (visor.x-.027*sign(visor.x)-.013*sight.x)/.009;
      float lens = exp(-offset*offset);
      totalEmissiveRadiance *= .74+.53*opticGain;
      totalEmissiveRadiance += width*line*opticGain*(opticTint*(.85+4.*lens)+vec3(1.,.83,.51)*lens);
    }
  #elif defined(WARDEN_EYES)
    float side = abs(platePoint.x);
    if (platePoint.z>.06 && side<.08 && platePoint.y>1.716 && platePoint.y<1.769) {
      float row = platePoint.y - 1.740 - .4*(side-.038);
      float shutter = 1.-smoothstep(.006,.011,abs(row)+sight.z*.012);
      vec2 target = (vec2(platePoint.x-sign(platePoint.x)*.055,row)
        - vec2(.011,-.003)*sight.xy)/vec2(.005,.0047);
      #ifdef SEREIN
        // A warm annular aperture and the catchlight on the outer glass.
        float radius = length(target);
        float iris = smoothstep(.31,.69,radius);
        float ring = iris*(1.-smoothstep(.76,1.43,radius));
        float glint = 1.-smoothstep(.1,.38,length(target+vec2(.27,-.21)));
        totalEmissiveRadiance *= opticGain*shutter*(.04+.052*iris+2.67*ring);
        totalEmissiveRadiance += vec3(1.,.86,.62)*optic*shutter*(3.7*glint+.7*ring);
        diffuseColor.rgb *= mix(1.,shutter*iris*.54,optic);
      #else
        float lens = exp(-dot(target,target));
        totalEmissiveRadiance *= opticGain*shutter*(.21+3.65*lens);
        totalEmissiveRadiance += vec3(2.2,1.4,.82)*lens*lens*optic*shutter;
        diffuseColor.rgb *= mix(1.,shutter,optic);
      #endif
    }
  #else
    totalEmissiveRadiance *= opticGain;
  #endif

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
  if (spec.ironvex) {
    skin.defines.IRONVEX = 1;
    skin.defaultAttributeValues = { visor: [0] };
  }
  if (spec.eyes) skin.defines.WARDEN_EYES = 1;
  if (spec.eyes === 'serein') skin.defines.SEREIN = 1;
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
    shader.uniforms.sight = opticGain.sight;
    shader.uniforms.wear = { value: spec.wear };
    shader.vertexShader = 'varying vec4 platePoint;\n#ifdef IRONVEX\nattribute float visor;\n#endif\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       #ifdef IRONVEX
         platePoint = vec4(position,visor);
       #else
         platePoint = vec4(position.xzy*vec3(.01,.01,-.01),0.);
       #endif`);
    shader.fragmentShader = `
      varying vec4 platePoint;
      uniform sampler2D armorGrain;
      uniform vec3 opticTint, sight;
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

const optics = () => ({ value: 1, sight: { value: new T.Vector3() } });

export function materialize(skin, stage, spec) {
  const gain = optics();
  const finish = (material) => armor(material, stage, spec, gain);
  skin.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = part.receiveShadow = true;
    part.material = Array.isArray(part.material) ? part.material.map(finish) : finish(part.material);
  });
  return gain;
}

export function foundry(source, stage) {
  return armor(source, stage, { body: 0xffffff, edge: 0xffa74c, wear: 0.62, ironvex: true }, optics());
}
