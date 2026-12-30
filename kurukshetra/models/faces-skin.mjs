import { cranium, expression } from './faces-likeness.mjs';
import { skinGrain, skinRelief } from './faces-skin-texture.mjs';

const T = globalThis.THREE;

// Keep r147's visibility, shadow maps, GGX highlights and environment lights.
// Longer red wavelengths scatter farther into the shadow than green
// or blue. Preserve the sharper surface normal for the oil highlights.
const scatter = `
  uniform vec3 skinStress;
  uniform vec4 skinPigment;
  uniform sampler2D skinGrain;
  uniform sampler2D skinRelief;
  vec3 softNormal;
  float translucency;
  const vec3 skinWeights=vec3(.26,.63,.11);

  void illuminateSkin(const in IncidentLight light, const in GeometricContext g,
                      const in PhysicalMaterial m, inout ReflectedLight lit) {
    RE_Direct_Physical(light,g,m,lit);
    float hard=saturate(dot(g.normal,light.direction));
    float cosine=dot(softNormal,light.direction);
    vec3 widths=mix(vec3(.16,.17,.26),vec3(.26,.169,.118),skinStress.z);
    widths*=.68+translucency;
    vec3 wrap=saturate((cosine+widths)/(1.+widths));
    vec3 diffuse=wrap*(1.-.62*widths*(1.-wrap));
    // Thin tissue transmits a little of a light behind the ear or nostril.
    float rim=saturate(-dot(g.viewDir,light.direction));
    vec3 backlight=widths*translucency*rim*rim*saturate(-cosine)*1.15;
    lit.directDiffuse+=light.color*BRDF_Lambert(m.diffuseColor)*(diffuse-hard+backlight);
  }
  #undef RE_Direct
  #define RE_Direct illuminateSkin
`;

const face = `
  vec4 anatomy=texture2D(skinRelief,vUv);
  vec2 uvSkin=vUv*vec2(2.29,2.17)+offset;
  vec4 grain=texture2D(skinGrain,uvSkin);
  // Recover pigment from the broad lighting painted into the portrait.
  // Bias toward a coarser mip, so stubble and marks survive re-lighting.
  vec3 original=diffuseColor.rgb;
  float avg=dot(texture2D(map,vUv,3.).rgb,skinWeights);
  float expected=dot(skinPigment.rgb,skinWeights);
  float value=dot(original,skinWeights);
  float mask=anatomy.a*smoothstep(.067,.37,value/expected);
  float gain=clamp(pow((expected+.014)/(avg+.014),.74),.385,1.76);
  vec3 tone=mix(original,skinPigment.rgb*(value/expected),.33*mask);
  diffuseColor.rgb=tone*mix(1.,gain,mask);
  // Relieve the baked orbital shadow where the articulated upper lid
  // now produces its own occlusion. Keep the arch of the brow dark.
  vec2 orbit=(vec2(abs(vUv.x-.5),vUv.y)-vec2(.138,.468))/vec2(.125,.036);
  float socket=exp(-dot(orbit,orbit));
  diffuseColor.rgb+=skinPigment.rgb*.178*socket*(1.-smoothstep(.07,.68,value/expected));
  #ifdef USE_COLOR
    vec3 occlusion=max(vColor.rgb,vec3(0.));
    diffuseColor.rgb*=mix(occlusion,sqrt(occlusion),.66);
  #endif
  float strain=anatomy.r*(.12+.52*skinPigment.w+.42*skinStress.x);
  float oil=anatomy.g;
  float flush=anatomy.b-.45;
  translucency=.19+.85*max(flush,0.);
`;

const body = `
  // Arms, the neck and ears have no face UVs. Project in joint-local
  // coordinates, so the grain remains attached through swings and turns.
  vec3 q=skinRest*1.88+offset.xyx;
  vec3 w=skinAxes*skinAxes;
  w*=w;
  w/=max(.001,w.x+w.y+w.z);
  vec4 grain=texture2D(skinGrain,q.xy)*w.z+texture2D(skinGrain,q.yz)*w.x+texture2D(skinGrain,q.zx)*w.y;
  float mask=1., strain=0., oil=.21;
  #ifdef SKIN_EAR
    #include <color_fragment>
    float flush=.42;
    translucency=.9;
  #else
    #ifdef USE_COLOR
      // Neck and upper-arm pigments already contain a sculpted contact
      // shadow before the volume bake. Soften their combined attenuation.
      diffuseColor.rgb*=mix(vColor.rgb,sqrt(max(vColor.rgb,vec3(0.))),.48);
    #endif
    float flush=.027;
    translucency=.18;
  #endif
`;

const micro = `
  float resolution=1.-smoothstep(.0022,.023,length(fwidth(skinRest)));
  float wet=smoothstep(.59,.93,grain.g)*resolution*mask;
  float pigment=grain.b-.5;
  float colour=flush+.71*(grain.a-.5);
  float spots=smoothstep(.69,.94,grain.b)*(.19+.28*skinPigment.w);
  float height=grain.r-.51;
  vec3 blood=mix(vec3(.02,.01,.12),vec3(.082,-.088,-.097),skinStress.z);
  vec3 undertone=vec3(1.)+blood*colour-pigment*vec3(.27,.36,.398);
  undertone+=resolution*(height*.29-spots-.19*strain);
  diffuseColor.rgb*=mix(vec3(1.),undertone,mask);
  float desaturate=skinStress.z*(.044+.042*skinPigment.w);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,skinWeights)),desaturate);
  diffuseColor.rgb*=mix(vec3(.97,1.,1.),vec3(.84,.926,.97),skinStress.z);
  float roughnessFactor=clamp(roughness-.10*oil-.255*(grain.g-.33)
                         +.056*strain-.14*wet+.11*(1.-mask),.235,.76);
  float skinHeight=(height*.00152+wet*.00125-strain*.00122)*resolution;
`;

const contours = `
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 tx=cross(dy,normal),ty=cross(normal,dx);
  float area=dot(dx,tx)*faceDirection;
  vec3 slope=(dFdx(skinHeight)*tx+dFdy(skinHeight)*ty)*skinUnit;
  normal=normalize(normal-sign(area)*slope/max(1.e-12,abs(area)));
  softNormal=normalize(mix(geometryNormal,normal,.25));
`;
const varyings = `
  varying vec3 skinRest;
  varying vec3 skinAxes;
  varying float skinUnit;
`;

// finishCairn clones the material for its ambient occlusion pass. Share the
// expression vector so the clone follows changes to the animated brow.
export class SkinMaterial extends T.MeshStandardMaterial {
  get isSkinMaterial() { return true; }
  copy(original) {
    super.copy(original);
    this.stress=original.stress;
    this.region=original.region;
    this.pigment=original.pigment;
    return this;
  }
  customProgramCacheKey() { return 'skin/'+this.region; }
  onBeforeCompile(shader) {
    const portrait=this.region==='face';
    shader.uniforms.skinStress={value:this.stress};
    shader.uniforms.skinPigment={value:this.pigment};
    shader.uniforms.skinGrain={value:skinGrain()};
    if(portrait) shader.uniforms.skinRelief={value:skinRelief()};
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skinUnit=length(modelMatrix[0].xyz);
      skinRest=position;
      skinAxes=normal;
    `);
    const define=this.region==='ear'?'#define SKIN_EAR\n':'';
    const surface='vec2 offset=vec2(skinStress.y,skinStress.y*.637);\n'+(portrait?face:body)+micro;
    shader.fragmentShader=define+varyings+shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+scatter)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>',surface)
      .replace('#include <normal_fragment_maps>',contours)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.specularColor=vec3(.011+.012*mask+.007*wet);
      `)
      .replace('#include <transmission_fragment>',`
        totalSpecular/=1.+.72*max3(totalSpecular);
        #include <transmission_fragment>
      `);
  }
}

export function complexionMaterial(material,id,region='face') {
  material.region=region;
  material.roughness=region==='body'?.59:.557;
  const tone=new T.Color(cranium(id)[3]);
  if(T.ColorManagement.legacyMode) tone.convertSRGBToLinear();
  // Compress the extremes of the painted midtones without equalising
  // individual complexions. Preserve the RGB ratios of the chosen palette.
  const value=.26*tone.r+.63*tone.g+.11*tone.b;
  tone.multiplyScalar(T.MathUtils.clamp((.153/value)**.75,.70,1.15));
  material.pigment=new T.Vector4(tone.r,tone.g,tone.b,expression(id)[6]);
  const variant=(id[0]==='K'?97:37)+Number(id.slice(1))*211;
  material.stress=new T.Vector3(.13,(variant%73)/73,id==='P16'?0:1);
  return material.stress;
}

// Distant actors carry the same base reflectance in their vertex palette.
export function bodySkin(id,tone,high) {
  const Material=high?SkinMaterial:T.MeshStandardMaterial;
  const skin=new Material({color:tone,metalness:0,roughness:.54});
  if(T.ColorManagement.legacyMode)skin.color.convertSRGBToLinear();
  skin.color.multiplyScalar(.82);
  if(high) complexionMaterial(skin,id,'body');
  return skin;
}
