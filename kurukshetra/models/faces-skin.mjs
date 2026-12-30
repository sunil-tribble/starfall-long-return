import { cranium, expression } from './faces-likeness.mjs';
import { skinGrain, skinRelief } from './faces-skin-texture.mjs';

const T = globalThis.THREE;

// r147 attenuates all wavelengths with the same PCF coverage before
// RE_Direct. Recover the penumbra here without repeating the shadow taps.
const lights = T.ShaderChunk.lights_fragment_begin.replace(
  /getShadow\( directionalShadowMap[^)]+\)/,
  'skinShadow(directionalLight.color,$&)'
);

// Keep r147's visibility, shadow maps, GGX highlights and environment lights.
// Longer red wavelengths scatter farther into the shadow than green
// or blue. Preserve the sharper surface normal for the oil highlights.
const scatter = `
  uniform vec3 skinStress;
  uniform vec4 skinPigment;
  uniform vec4 skinProfile;
  uniform float mouthWidth;
  uniform sampler2D skinGrain;
  uniform sampler2D skinRelief;
  vec3 softNormal, penumbra=vec3(0.);
  float translucency, moisture;
  const vec3 skinWeights=vec3(.26,.63,.11);

  float skinShadow(vec3 source,float visibility) {
    vec3 transport=mix(vec3(.19,.36,.64),vec3(.68,.34,.16),skinStress.z);
    penumbra=source*transport*(sqrt(visibility)-visibility)*(.83+translucency);
    return visibility;
  }

  void illuminateSkin(const in IncidentLight light, const in GeometricContext g,
                      const in PhysicalMaterial m, inout ReflectedLight lit) {
    RE_Direct_Physical(light,g,m,lit);
    float hard=saturate(dot(g.normal,light.direction));
    float cosine=dot(softNormal,light.direction);
    vec3 widths=mix(vec3(.18,.22,.34),vec3(.395,.21,.136),skinStress.z);
    widths*=.68+translucency;
    // Integrate a clamped cosine across the terminator. This leaves the
    // lit plane intact and rounds the transition to shadow, red first.
    vec3 wrapped=clamp(cosine+widths,vec3(0.),2.*widths);
    vec3 diffuse=wrapped*wrapped/(4.*widths)+max(vec3(0.),cosine-widths);
    // Thin tissue transmits a little of a light behind the ear or nostril.
    float rim=saturate(-dot(g.viewDir,light.direction));
    vec3 backlight=widths*translucency*rim*rim*saturate(-cosine)*1.15;
    lit.directDiffuse+=BRDF_Lambert(m.diffuseColor)*
      (light.color*(diffuse-hard+backlight)+penumbra*diffuse);
    penumbra=vec3(0.);
    // The sweat film has a tighter lobe than the rough stratum beneath.
    // Keep it in the direct-light pass so a moving bow can shade it.
    vec3 halfway=normalize(g.viewDir+light.direction);
    float glint=pow(saturate(dot(halfway,normalize(mix(softNormal,g.normal,.64)))),146.);
    lit.directSpecular+=light.color*(hard*glint*moisture);
  }
  #undef RE_Direct
  #define RE_Direct illuminateSkin
`;

const face = `
  // Displace the fold layout a little per character. Sampling the rest
  // surface keeps the tissue fixed as the jaw and cheek muscles move.
  vec2 uvSkin=vUv*vec2(2.07,2.17)*skinProfile.x+offset;
  vec4 grain=texture2D(skinGrain,uvSkin);
  vec4 cells=texture2D(skinGrain,uvSkin.yx*vec2(.62,-.578)+offset.yx);
  vec4 anatomy=texture2D(skinRelief,vUv+(cells.ba-.5)*.011);
  vec2 contour=vec2(abs(vUv.x-.5),vUv.y);

  // The portraits already contain fine pores. Separate that band from
  // the pigment so highlights can move without a second layer of grain.
  vec3 local=texture2D(map,vUv,1.36).rgb;
  vec3 delta=diffuseColor.rgb-local;
  float relief=dot(delta,skinWeights)/(.026+dot(local,skinWeights));
  float jaw=1.-smoothstep(.212,.344,contour.y+.076*sin(9.7*contour.x)-.13*contour.x);
  float fineWeight=1.-(.45+.14*jaw)*anatomy.a;
  vec3 original=local+delta*mix(fineWeight,1.,smoothstep(.14,.48,abs(relief)));
  float expected=dot(skinPigment.rgb,skinWeights);
  // Below the lip some portrait paintings run out of detail. Blend the
  // stretched border into the underlying complexion at the jaw and ears.
  float edge=max(smoothstep(.351,.465,contour.x),1.-smoothstep(.007,.135,contour.y));
  float skin=smoothstep(.10,.45,dot(local,skinWeights)/expected);
  float fade=edge*mix(.93,.24+.63*skin,skinStress.z)*.23;
  original=mix(original,skinPigment.rgb,fade);
  float avg=dot(texture2D(map,vUv,3.).rgb,skinWeights);
  avg=mix(avg,expected,fade);
  float value=dot(original,skinWeights);
  float mask=anatomy.a*smoothstep(.067,.37,value/expected);
  float gain=clamp(pow((expected+.014)/(avg+.014),.84),.30,1.73);
  vec3 tone=mix(original,skinPigment.rgb*(value/expected),.337*mask);
  diffuseColor.rgb=tone*mix(1.,gain,mask);
  // Relieve the baked orbital shadow where the articulated upper lid
  // now produces its own occlusion. Keep the arch of the brow dark.
  vec2 orbit=(contour-vec2(.138,.468))/vec2(.125,.036);
  float socket=exp(-dot(orbit,orbit));
  diffuseColor.rgb+=skinPigment.rgb*.236*socket*(1.-smoothstep(.07,.68,value/expected));
  #ifdef USE_COLOR
    vec3 occlusion=max(vColor.rgb,vec3(0.));
    diffuseColor.rgb*=mix(occlusion,sqrt(occlusion),.66);
  #endif
  // Pigment coordinates stretch at the mouth, particularly on a smile.
  // Use the resting lip contour for its lateral grooves and moist crest.
  vec2 lips=vec2(skinRest.x/mouthWidth,(skinRest.y-.181)*37.);
  float lip=(1.-smoothstep(.45,1.09,dot(lips,lips)))*smoothstep(.26,.33,skinRest.z);
  // The inner seam faces into the mouth when the lower lip curls. Mask
  // the reflected sky here, preserving the glint along the exposed crest.
  float innerLip=(1.-smoothstep(.003,.008,abs(skinRest.y-.181)))
                *(1.-smoothstep(.88,1.,abs(lips.x)))*(1.-smoothstep(.346,.357,skinRest.z));
  float surfaceExposure=1.-.94*innerLip;
  float lipU=skinRest.x*(1.-.86*(skinRest.y-.181))+.0028*(cells.b-.5);
  vec4 grooves=texture2D(skinGrain,vec2(lipU*1.94,skinRest.y*.38)+offset);
  float rib=.71*(grooves.r-.49)+.72*(grooves.g-.32);
  float tension=smoothstep(.404,.558,contour.y);
  float strain=anatomy.r*(.095+.96*skinPigment.w*skinPigment.w+mix(.23,.47,tension)*skinStress.x);
  // The finest dark hairs occur in clusters around depressions. Sample
  // pore depth separately from freckles to avoid oversized black dots.
  float whiskers=jaw*(1.-lip)*skinStress.z*(1.-.54*skinPigment.w);
  float roots=1.-smoothstep(.193,.444,mix(cells.r,grain.r,.26));
  float follicles=whiskers*(.093+.38*roots)*.115;
  float oil=anatomy.g;
  float flush=anatomy.b-.45+.10*skinStress.x*anatomy.g;
  translucency=.17+.84*max(flush,0.);
`;

const body = `
  // Arms, the neck and ears have no face UVs. Project in joint-local
  // coordinates, so the grain remains attached through swings and turns.
  vec3 q=skinRest*(1.88*skinProfile.x)+offset.xyx;
  vec3 w=skinAxes*skinAxes;
  w*=w;
  w/=max(.001,w.x+w.y+w.z);
  vec4 grain=texture2D(skinGrain,q.xy)*w.z+texture2D(skinGrain,q.yz)*w.x+texture2D(skinGrain,q.zx)*w.y;
  vec4 cells=texture2D(skinGrain,(q.xy+q.z*vec2(.87,-.43))*.56);
  float follicles=0., lip=0., rib=0., relief=0., surfaceExposure=1.;
  float mask=1., strain=0., oil=.21;
  #ifdef SKIN_EAR
    #include <color_fragment>
    float flush=.42;
    translucency=.9;
  #else
    diffuseColor.rgb=mix(diffuseColor.rgb,skinPigment.rgb*.87,.22);
    #ifdef USE_COLOR
      // Neck and upper-arm pigments already contain a sculpted contact
      // shadow before the volume bake. Soften their combined attenuation.
      diffuseColor.rgb*=mix(vColor.rgb,sqrt(max(vColor.rgb,vec3(0.))),.61);
    #endif
    // Neck and arm contours are large enough to show patches of tan and
    // subcutaneous vessels at distances where individual pores disappear.
    vec2 plane=q.yz+q.x*vec2(.39,1.);
    vec4 tissue=texture2D(skinGrain,plane*vec2(.145,.258));
    float tanAmount=tissue.b-.49;
    float vessel=smoothstep(.64,.955,tissue.a);
    diffuseColor.rgb*=vec3(1.)-tanAmount*vec3(.52,.72,.84)
                      -vessel*vec3(.123,.026,.039);
    // Shallow horizontal tension lines curl up below the jaw. Fade
    // the wet highlight into the contact shadow left by the chin.
    float throat=smoothstep(2.61,2.72,skinRest.y);
    float line=skinRest.y+.12*skinRest.z+.012*tissue.a+.003*grain.a;
    float collar=line-.24*skinRest.x*skinRest.x+.016*cells.b;
    float ridge=min(abs(collar-2.757),abs(collar-.063*skinRest.x-2.824));
    float folds=throat*(1.-smoothstep(.0015,.008,ridge));
    float shadow=throat*smoothstep(2.74,2.89,line);
    surfaceExposure=1.-.63*shadow;
    diffuseColor.rgb*=1.-.086*folds+.88*(cells.b-.49)+.31*(tissue.b-.49);
    oil=.11+.32*tissue.g;
    strain=folds*.14;
    relief=.16*vessel-.30*tanAmount-.41*folds;
    float flush=.027+.52*(tissue.a-.5);
    translucency=.195;
  #endif
`;

const micro = `
  float resolution=1.-smoothstep(.0022,.023,length(fwidth(skinRest)));
  float wet=smoothstep(.595,.941,grain.g)*resolution*mask;
  // Keep broader blotches and fine pigment on different length scales.
  // The former stay visible in a two-shot as the pores mip away.
  float pigment=skinProfile.w*(.52*(grain.b-.49)+.65*(cells.b-.49));
  float colour=skinProfile.z*(flush+.58*(grain.a-.5)+.53*(cells.a-.5));
  float spots=smoothstep(.714,.984,cells.b)*(.066+.19*skinPigment.w);
  float height=grain.r-.51+.39*(cells.r-.51);
  vec3 blood=mix(vec3(.085,.054,.16),vec3(.117,-.103,-.116),skinStress.z);
  vec3 undertone=vec3(1.)+blood*colour-pigment*vec3(.431,.568,.614);
  undertone-=follicles*vec3(1.04,.86,.79);
  undertone+=resolution*(height*.144-spots-.29*strain);
  diffuseColor.rgb*=mix(vec3(1.),max(undertone,vec3(.24)),mask);
  diffuseColor.rgb*=1.+lip*resolution*rib*.48;
  float desaturate=skinStress.z*(.073+.032*skinPigment.w)*(1.-lip);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,skinWeights)),desaturate);
  diffuseColor.rgb*=mix(vec3(.97,1.,1.),vec3(.814,.88,.919),skinStress.z);
  float film=skinProfile.y*(.96+.21*skinStress.x)*(.21+oil)*mask;
  float roughnessFactor=clamp(roughness-.104*film-.177*(grain.g-.33)-.136*(cells.g-.33)
                         +.048*strain-.133*wet+.106*(1.-mask)-.131*lip,.308,.78);
  float skinHeight=(height*.00097+clamp(relief,-.23,.23)*.00031*mask
                   +wet*.0012-strain*.00156+lip*rib*.00139)*resolution;
  moisture=resolution*(.048*film*(.38+1.27*cells.g)+.113*wet+.022*lip);
`;

const contours = `
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 tx=cross(dy,normal),ty=cross(normal,dx);
  float area=dot(dx,tx)*faceDirection;
  vec3 slope=(dFdx(skinHeight)*tx+dFdy(skinHeight)*ty)*skinUnit;
  // Limit the surface gradient on strongly foreshortened patches to avoid
  // unstable one-pixel highlights along the nose and the line of the jaw.
  normal=normalize(normal-sign(area)*slope/max(1.e-12,abs(area)+1.52*length(slope)));
  softNormal=normalize(mix(geometryNormal,normal,.11));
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
    this.profile=original.profile;
    this.mouthWidth=original.mouthWidth;
    return this;
  }
  customProgramCacheKey() { return 'skin/'+this.region; }
  onBeforeCompile(shader) {
    const portrait=this.region==='face';
    shader.uniforms.skinStress={value:this.stress};
    shader.uniforms.skinPigment={value:this.pigment};
    shader.uniforms.skinProfile={value:this.profile};
    shader.uniforms.mouthWidth={value:this.mouthWidth};
    shader.uniforms.skinGrain={value:skinGrain()};
    if(portrait) shader.uniforms.skinRelief={value:skinRelief()};
    const limb=this.region==='body';
    shader.vertexShader=(limb?'attribute vec3 dermis;\n':'')+varyings+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skinUnit=length(modelMatrix[0].xyz);
      skinRest=${limb?'dermis':'position'};
      skinAxes=normal;
    `);
    const define=this.region==='ear'?'#define SKIN_EAR\n':'';
    const surface='vec2 offset=vec2(skinStress.y,skinStress.y*.637);\n'+(portrait?face:body)+micro;
    shader.fragmentShader=define+varyings+shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+scatter)
      .replace('#include <lights_fragment_begin>',lights)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>',surface)
      .replace('#include <normal_fragment_maps>',contours)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.specularColor=vec3(.012+.010*mask+.004*film+.006*wet+.006*lip);
        material.specularF90=.61+.25*wet;
      `)
      .replace('#include <transmission_fragment>',`
        // Balance broad sky fill against sunlight before adding the film.
        // Scale all channels together to retain the pigment of bright skin.
        float level=dot(totalDiffuse,skinWeights);
        float shade=1.-smoothstep(.026,.15,level);
        totalDiffuse+=reflectedLight.indirectDiffuse*(.33*shade);
        totalDiffuse/=1.+(.197+.156*mask)*smoothstep(.112,.62,level);
        totalSpecular*=surfaceExposure/(1.+1.1*max3(totalSpecular));
        #include <transmission_fragment>
      `);
  }
}

export function complexionMaterial(material,id,region='face') {
  material.region=region;
  material.roughness=region==='body'?.593:.567;
  const tone=new T.Color(cranium(id)[3]);
  if(T.ColorManagement.legacyMode) tone.convertSRGBToLinear();
  // Compress the extremes of the painted midtones without equalising
  // individual complexions. Preserve the RGB ratios of the chosen palette.
  const value=.26*tone.r+.63*tone.g+.11*tone.b;
  tone.multiplyScalar(T.MathUtils.clamp((.153/value)**.75,.70,1.15));
  const features=expression(id);
  material.mouthWidth=features[0];
  material.pigment=new T.Vector4(tone.r,tone.g,tone.b,features[6]);
  const variant=(id[0]==='K'?97:37)+Number(id.slice(1))*211;
  // Stable variation follows the actor into every lighting rig, including
  // independently constructed eyelids, ears and neck. Larger pores and
  // a drier surface on older faces, with independent vascular and pigment tints.
  const sample=n=>((variant*n)%101)/101;
  material.profile=new T.Vector4(1.04+.21*sample(41)-.285*features[6],
    .96+.28*sample(29)-.28*features[6],.87+.31*sample(57),.76+.48*sample(73));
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
