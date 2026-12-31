import { cranium, expression, planes, sitter } from './faces-likeness.mjs';
import { skinGrain, skinRelief, surveyTile, bindSurvey } from './faces-skin-texture.mjs';
import { penumbra } from './penumbra.mjs';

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
  uniform vec4 skinShape;
  uniform sampler2D skinGrain;
  uniform sampler2D skinRelief;
  uniform sampler2D skinSurvey;
  uniform vec2 skinTile;
  vec3 softNormal, poreNormal, widths, nearShare;
  vec3 penumbra=vec3(0.), transmitted=vec3(0.);
  float translucency, thin, moisture, fuzz, oilWidth, contact=0.;
  const vec3 skinWeights=vec3(.26,.63,.11);

  float skinShadow(vec3 source,float visibility) {
    // The PCF coverage gives both a soft edge and the light intercepted
    // by the tissue. Only very thin parts transmit into full shadow.
    vec3 transport=mix(vec3(.21,.36,.72),vec3(.85,.39,.16),skinStress.z);
    penumbra=source*transport*(sqrt(visibility)-visibility)*(1.27+translucency);
    // A distant bow or helmet is opaque. For a close occluder estimate
    // path length through the folded ear or nasal wing in millimetres.
    float thickness=max(1.,skinPath);
    vec3 loss=mix(vec3(.51,.35,.17),vec3(.17,.43,.62),skinStress.z);
    vec3 filterK=1./(1.+loss*thickness);
    float blocked=(1.-visibility)*(1.-smoothstep(6.,15.,thickness));
    transmitted=source*filterK*filterK*(blocked*thin);
    // A nearby brow or gorget screens part of the broad sky as well.
    // Leave the thin backlit rim open to the surrounding environment.
    contact=blocked*(1.-thin)/(1.+.115*thickness);
    skinPath=1000.;
    return visibility;
  }

  void illuminateSkin(const in IncidentLight light, const in GeometricContext g,
                      const in PhysicalMaterial m, inout ReflectedLight lit) {
    RE_Direct_Physical(light,g,m,lit);
    float hard=saturate(dot(g.normal,light.direction));
    float cosine=dot(softNormal,light.direction);
    // Integrate a clamped cosine across the terminator. This leaves the
    // lit plane intact and rounds the transition to shadow, red first.
    vec3 wrapped=clamp(cosine+widths,vec3(0.),2.*widths);
    vec3 broad=wrapped*wrapped/(4.*widths)+max(vec3(0.),cosine-widths);
    // The long red paths see the whole cheek. Shorter paths preserve
    // more of the directional relief around a crease and its shoulders.
    float fine=saturate(dot(poreNormal,light.direction));
    vec3 diffuse=mix(broad,vec3(mix(hard,fine,.36)),nearShare);
    float rim=saturate(.43-.57*dot(g.viewDir,light.direction));
    float through=saturate(.19-cosine)*rim;
    vec3 backlight=widths*(.30*translucency+1.32*thin)*through;
    lit.directDiffuse+=BRDF_Lambert(m.diffuseColor)*
      (light.color*(diffuse-hard+backlight)+penumbra*diffuse+transmitted*(2.27*through));
    penumbra=vec3(0.);
    transmitted=vec3(0.);
    // The sweat film has a tighter lobe than the rough stratum beneath.
    // Keep it in the direct-light pass so a moving bow can shade it.
    vec3 halfway=normalize(g.viewDir+light.direction);
    float nh=saturate(dot(halfway,poreNormal));
    float peak=oilWidth/(1.-(1.-oilWidth)*nh*nh);
    // Dry vellus hairs catch grazing light in scattered patches.
    float grazing=fuzz*rim*rim*saturate(.32+cosine);
    lit.directSpecular+=light.color*(fine*peak*peak*moisture+grazing);
  }
  #undef RE_Direct
  #define RE_Direct illuminateSkin
`;

const face = `
  float nasal=smoothstep(.344,.397,skinRest.z)*smoothstep(.218,.263,skinRest.y);
  vec2 uvSkin=skinWrap*vec2(2.,2.07)*skinProfile.x+offset;
  vec4 grain=texture2D(skinGrain,uvSkin);
  vec4 cells=texture2D(skinGrain,uvSkin.yx*vec2(.62,-.578)+offset.yx);
  // A raised droplet in the coarse repeat would paint a second, much
  // larger glint. Only the fine sample carries the convex cap.
  cells.rg=min(cells.rg,vec2(.598,.57));
  vec4 anatomy=texture2D(skinRelief,vUv+(cells.ba-.5)*.011);
  vec2 contour=vec2(abs(vUv.x-.5),vUv.y);

  // The portraits already contain fine pores. Separate that band from
  // the pigment so highlights can move without a second layer of grain.
  vec3 local=texture2D(map,vUv,1.36).rgb;
  vec3 delta=diffuseColor.rgb-local;
  float relief=dot(delta,skinWeights)/(.026+dot(local,skinWeights));
  float jaw=1.-smoothstep(.212,.344,contour.y+.076*sin(9.7*contour.x)-.13*contour.x);
  // Texture stipple and the micro-normal both contribute to contrast.
  // Keep high-frequency pigment on the beard and scar boundaries while
  // allowing softer diffusion over the cheek and forehead.
  float fineWeight=1.-(.694-.183*jaw)*anatomy.a;
  vec3 original=local+delta*mix(fineWeight,1.,smoothstep(.14,.48,abs(relief)));
  float expected=dot(skinPigment.rgb,skinWeights);
  // Below the lip some portrait paintings run out of detail. Blend the
  // stretched border into the underlying complexion at the jaw and ears.
  float edge=max(smoothstep(.351,.465,contour.x),1.-smoothstep(.007,.135,contour.y));
  float skin=smoothstep(.10,.45,dot(local,skinWeights)/expected);
  float fade=edge*mix(.93,.24+.63*skin,skinStress.z)*.23;
  original=mix(original,skinPigment.rgb,fade);
  // The tails of some painted arches extend beyond the physical brow.
  // Use a broader profile there so the surrounding skin, including any
  // war paint, supplies the low-frequency colour behind the moving hairs.
  float tail=smoothstep(.189,.304,contour.x)*smoothstep(.485,.533,contour.y);
  float arch=smoothstep(.094,.193,contour.x)*smoothstep(.521,.564,contour.y);
  float temple=skinShape.z*max(tail,arch)*(1.-smoothstep(.296,.403,contour.x))
              *(1.-smoothstep(.563,.609,contour.y));
  vec3 broad=texture2D(map,vUv,3.+3.52*temple).rgb;
  float avg=dot(broad,skinWeights);
  avg=mix(avg,expected,fade);
  float value=dot(original,skinWeights);
  float relative=value/expected;
  float mask=anatomy.a*smoothstep(.067,.37,relative);
  float gain=clamp(pow((expected+.014)/(avg+.014),.66-.31*jaw),.30,1.65);
  vec3 tone=mix(original,skinPigment.rgb*relative,.25*mask);
  diffuseColor.rgb=tone*mix(1.,gain,mask);
  // Under the epidermis the longer wavelengths mix with more neighbouring
  // pigment. Use the portrait mips as the distant side of those paths.
  vec3 spread=mix(vec3(.047,.116,.27),vec3(.27,.11,.041),skinStress.z);
  float compatible=1.-smoothstep(.11,.69,abs(value-avg)/(.03+avg));
  diffuseColor.rgb+=spread*(broad-original)*(mask*gain*compatible);
  // The brow hairs, upper lids and nasal rim now cast their own shadows.
  // Remove the duplicate occlusion in the portrait, including black
  // pixels where there is no recoverable reflectance to multiply.
  vec2 orbit=(contour-vec2(.132,.477))/vec2(.143,.047);
  float socket=exp(-dot(orbit,orbit));
  float brow=(1.-anatomy.a)*smoothstep(.478,.516,contour.y)
             *(1.-smoothstep(.531,.565,contour.y));
  vec2 nose=(vec2(abs(skinRest.x),skinRest.y)-vec2(.708*skinShape.y,.285))
            /vec2(.79*skinShape.y+.009,.029);
  float wing=exp(-dot(nose,nose))*smoothstep(.26,.331,skinRest.z);
  float dark=1.-smoothstep(.047,.69,relative);
  // A painted opening can miss the physical nostril as the wing lifts.
  // Recover the alar pigment here. Only the moving recess occludes light.
  float cavity=0.;
  diffuseColor.rgb+=skinPigment.rgb*dark*
    (.377*socket+brow*(.143+.28*(grain.r-.51))+smoothstep(.089,.651,wing)*vec3(.475,.437,.425));
  vec3 templeSkin=mix(broad,skinPigment.rgb,.17)*mix(1.,gain,.57);
  float lift=1.-smoothstep(.04,1.,value/(.015+avg));
  diffuseColor.rgb=mix(diffuseColor.rgb,templeSkin,.84*temple*lift);
  diffuseColor.rgb*=1.-.21*brow*smoothstep(.028,.086,contour.x);
  mask=max(mask,.91*temple);
  // The painted portraits include whiskers and a closed mouth. Where
  // the groom and lip rolls supply those details, recover the underlying
  // pigment before applying the moving lip's own occlusion.
  vec2 lips=vec2(skinRest.x/skinShape.x,(skinRest.y-.181)*37.);
  float lip=(1.-smoothstep(.45,1.09,dot(lips,lips)))*smoothstep(.26,.33,skinRest.z);
  // Use final displacement because Three can reorder active morph slots.
  // A rising cheek bunches along the nose, fading below the mouth.
  float front=smoothstep(.213,.30,skinRest.z);
  float cheek=saturate(109.*skinTravel.y+48.*skinTravel.z)*front;
  float descent=saturate((.293-skinRest.y)*7.8);
  float arc=mix(skinShape.y*1.17,skinShape.x*1.17,descent*(1.71-.71*descent));
  float cheekSide=abs(skinRest.x)-arc+.0021*(cells.b-.5);
  float span=smoothstep(.146,.204,skinRest.y)*(1.-smoothstep(.261,.312,skinRest.y));
  float fluting=exp(-9216.*cheekSide*cheekSide);
  float cheekRoll=exp(-1521.*(cheekSide-.024)*(cheekSide-.024));
  float raised=span*cheek*(.59+.41*skinStress.x);
  relief+=raised*(.25*cheekRoll-.54*fluting);
  float press=lip*saturate(-skinTravel.z*208.+skinTravel.y*152.);
  float parted=lip*saturate(-skinTravel.y*56.);
  float shave=skinShape.w*(1.-smoothstep(.176,.364,skinRest.y-.117*contour.x))*(1.-wing);
  vec3 base=mix(skinPigment.rgb,broad*gain,.38);
  base*=mix(vec3(.794,.856,.936),vec3(.5,.455,.614),lip);
  // The dark roots remain in the surface when the groom is cut short.
  // Preserve them while suppressing the painting's broad moustache.
  float rootBand=shave*mask*(1.-lip);
  diffuseColor.rgb=mix(diffuseColor.rgb,base,shave)
                   *(1.+.79*rootBand*clamp(relief,-.49,.18));
  // The compressed pad loses colour. The everted lower lip exposes
  // a wetter, darker inside edge on the breath after release.
  diffuseColor.rgb*=1.+press*vec3(.024,.104,.092)-parted*vec3(.01,.102,.063)
                   +raised*(.067*cheekRoll-.19*fluting);
  relief*=1.-.43*shave;
  #ifdef USE_COLOR
    vec3 occlusion=max(vColor.rgb,vec3(0.));
    diffuseColor.rgb*=mix(occlusion,sqrt(occlusion),.66);
    // Inside the new recessed nostril only bounced light arrives.
    // Let the nearby septum and upper lip tint the occluded tissue.
    float recess=wing*(1.-smoothstep(.027,.31,occlusion.r));
    diffuseColor.rgb+=skinPigment.rgb*vec3(.052,.029,.021)*recess;
    cavity=recess;
  #endif
  // The inner seam faces into the mouth when the lower lip curls. Mask
  // the reflected sky here, preserving the glint along the exposed crest.
  float innerLip=(1.-smoothstep(.004,.011,abs(skinRest.y-.181)))
                *(1.-smoothstep(.85,1.,abs(lips.x)))*(1.-smoothstep(.364,.378,skinRest.z));
  float surfaceExposure=1.-max(.954*innerLip,max(.91*cavity,.68*brow*dark));
  // Furrows fan towards the corners. The lower pad traps a narrow
  // strip of moisture, interrupted where a furrow meets the seal.
  float lipU=skinRest.x*(1.-1.93*(skinRest.y-.181))+.0028*(cells.b-.5);
  vec4 grooves=texture2D(skinGrain,vec2(lipU*1.36,skinRest.y*.19)+offset);
  float rib=clamp(1.74*(grooves.r-.51)+.54*(grooves.g-.32),-.31,.18);
  float crest=lip*(1.-smoothstep(.05,.42,abs(lips.y+.358)))*smoothstep(-.19,.09,rib);
  surfaceExposure*=1.-.41*lip+(.69+.59*parted)*crest-.138*press;
  surfaceExposure*=1.-.36*fluting*raised;
  float tension=smoothstep(.404,.558,contour.y);
  float strain=anatomy.r*(.114+.96*skinPigment.w*skinPigment.w+mix(.23,.47,tension)*skinStress.x);
  // The survey's three channels encode local curvature, roughness and
  // pigment contrast. Keep the high-frequency creases in the moving normal
  // instead of darkening the same lines twice in the front-lit portrait.
  vec2 patchUV=clamp(vec2(vUv.x,1.-vUv.y),.018,.982);
  vec3 measured=texture2D(skinSurvey,(skinTile+patchUV*(1024./3.))/2048.).rgb-128./255.;
  measured*=mask*(1.-.41*shave)*(1.-smoothstep(.002,.022,length(fwidth(vUv))));
  // Local roughness distinguishes clean skin from whiskers in the
  // portrait. Cool the pigment under the roots and break up the shine.
  float whiskers=jaw*(1.-lip)*skinStress.z*(1.-.54*skinPigment.w)*(1.-skinShape.w);
  float roots=1.-smoothstep(.193,.444,mix(cells.r,grain.r,.36));
  float stubble=whiskers*(.59+.48*smoothstep(-.011,.251,measured.g));
  float follicles=stubble*(.042+.34*roots);
  diffuseColor.rgb*=1.-stubble*vec3(.242,.117,.038);
  // Thin tissue below the lower lid reveals the cooler orbital hollow.
  // Follow the orbit as it rises at both corners.
  float orbitSide=contour.x-.131;
  float trough=contour.y-.425-1.85*orbitSide*orbitSide;
  float orbital=exp(-99.*orbitSide*orbitSide-469.*trough*trough);
  diffuseColor.rgb*=1.-orbital*vec3(.167,.172,.107);
  surfaceExposure*=1.-.27*stubble-.31*socket;
  // At portrait distances several pores share one pixel. Their pooled
  // reflection varies with the exposed area, even after the slopes fade.
  float exposed=1.13*min(.08,grain.r-.51)+.89*(cells.r-.51)+.39*(cells.g-.34)+1.46*relief;
  surfaceExposure*=clamp(.81+exposed*mask,.19,1.23);
  // Suppress the broad reflection on the brow. Perspiration collects
  // in small islands first, then spreads as the expression tightens.
  float damp=smoothstep(.32,.53,.61*cells.g+.39*grain.g+.073*skinStress.x);
  float oil=anatomy.g*(.44+.91*damp)*(1.-.56*stubble)+.28*nasal;
  float flush=anatomy.b-.47+.11*skinStress.x*anatomy.g-.15*socket;
  // The lower eyelid presses against the cheekbone in a flinch.
  float dxEye=abs(skinRest.x)-.134;
  float lower=skinRest.y-.346-.123*abs(skinRest.x)-1.46*dxEye*dxEye;
  float malar=smoothstep(.061,.131,abs(skinRest.x))*(1.-smoothstep(.203,.252,abs(skinRest.x)));
  float crease=(.29+cheek)*malar*(1.-smoothstep(.001,.012,abs(lower)));
  strain+=(.137*span+.235*raised)*fluting+.213*crease;
  flush+=.17*raised*cheekRoll+.13*cheek*malar;
  strain+=max(0.,measured.r)*(.13+.10*skinStress.x);
  relief-=.43*measured.r;
  oil=clamp(oil-.37*measured.g-.23*measured.r+.14*strain+.46*crest+.214*parted-.112*press,0.,1.);
  // Where the painted nostril runs out of texels, the pore field
  // also supplies the small pigment changes on the alar rim.
  diffuseColor.rgb*=1.+.048*measured.r-measured.b*vec3(.194,.226,.239)
                    +nasal*(.49*(grain.r-.51)+.24*(cells.a-.5));
  // The lower roll exposes lighter tissue as it turns outwards.
  diffuseColor.rgb*=1.-lip*vec3(.08,.105,.071)*clamp(lips.y*3.,-1.,1.);
  thin=.81*wing*(1.-cavity)+.39*lip;
  translucency=.16+.76*max(flush,0.)+.21*thin;
`;

const body = `
  // Arms, the neck and ears have no face UVs. Project in joint-local
  // coordinates, so the grain remains attached through swings and turns.
  vec3 q=skinRest*(1.88*skinProfile.x)+offset.xyx;
  vec3 w=skinAxes*skinAxes;
  w*=w;
  w/=max(.001,w.x+w.y+w.z);
  vec4 grain=texture2D(skinGrain,q.xy)*w.z+texture2D(skinGrain,q.zy)*w.x+texture2D(skinGrain,q.zx)*w.y;
  float follicles=0., lip=0., rib=0., relief=0., surfaceExposure=1.;
  float mask=1., strain=0., oil=.21;
  #ifdef SKIN_EAR
    vec4 cells=texture2D(skinGrain,(q.xy+q.z*vec2(.87,-.43))*.56);
    #include <color_fragment>
    // The concha is backed by the skull. The helix and outer rim
    // transmit light but remain drier and rougher than the cheek.
    float rimSkin=smoothstep(.306,.377,abs(skinRest.x));
    // Keep the finer veins and pigment visible against the smooth rim.
    float flush=.19+.26*rimSkin+.44*(cells.a-.5);
    diffuseColor.rgb*=1.-.45*(cells.b-.49)+.26*(grain.r-.51);
    translucency=.36+.47*rimSkin;
    oil=.121;
    thin=.24+.56*rimSkin;
    surfaceExposure=.664+.19*cells.g;
  #else
    // Wrap the broader pigment around the muscle so the outer arm
    // never stretches a freckle into a streak. Two repeats close the seam.
    float angle=atan(skinRest.x,skinRest.z);
    vec2 wrap=vec2(angle/PI+offset.y,q.y*.56);
    vec4 cells=mix(texture2D(skinGrain,wrap),grain,smoothstep(2.92,3.12,abs(angle)));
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
    float vessel=smoothstep(.58,.91,tissue.a);
    diffuseColor.rgb*=vec3(1.)-tanAmount*vec3(.63,.85,.96)
                      -vessel*vec3(.168,.039,.028);
    // Keep variations in the density of follicles visible on the broad
    // upper arm. The pore centres disappear naturally in the lower mips.
    float pits=1.-smoothstep(.135,.436,grain.r);
    float freckles=smoothstep(.728,.951,grain.b);
    follicles=pits*(.151+.33*cells.g)+.189*freckles;
    // Shallow horizontal tension lines curl up below the jaw. Fade
    // the wet highlight into the contact shadow left by the chin.
    float throat=smoothstep(2.61,2.72,skinRest.y);
    float line=skinRest.y+.12*skinRest.z+.012*tissue.a+.003*grain.a;
    float collar=line-.24*skinRest.x*skinRest.x+.016*cells.b;
    float ridge=min(abs(collar-2.757),abs(collar-.063*skinRest.x-2.824));
    float folds=throat*(1.-smoothstep(.0015,.008,ridge));
    float shadow=throat*smoothstep(2.74,2.89,line);
    surfaceExposure=1.-.63*shadow;
    diffuseColor.rgb*=1.-.11*folds+.19*(grain.r-.51)-.31*(cells.b-.49);
    oil=.09+.37*tissue.g+.22*(cells.a-.51);
    strain=folds*.14;
    relief=.16*vessel-.30*tanAmount-.41*folds;
    float flush=.003+.78*(tissue.a-.5);
    translucency=.195;
    thin=0.;
  #endif
`;

const micro = `
  #ifdef USE_COLOR
    // The volume bake already shades diffuse pigment. Keep sky reflections
    // out of the same recesses, especially under helmets and behind ears.
    surfaceExposure*=.52+.48*smoothstep(.037,.58,vColor.r);
  #endif
  float footprint=length(fwidth(skinRest));
  float resolution=1.-smoothstep(.0022,.023,footprint);
  float fineDetail=1.-smoothstep(.0014,.0068,footprint);
  // A bead's shoulder reflects only the light at its own angle. Keep
  // its extra energy out of the underlying broad specular lobe.
  float wet=smoothstep(.621,.95,grain.g)*resolution*mask;
  // Keep broader blotches and fine pigment on different length scales.
  // The former stay visible in a two-shot as the pores mip away.
  float pigment=skinProfile.w*(.32*(grain.b-.49)+.61*(cells.b-.49));
  float colour=skinProfile.z*(flush+.62*(grain.a-.5)+.82*(cells.a-.5));
  float spots=smoothstep(.714,.984,cells.b)*(.052+.13*skinPigment.w);
  float height=min(.08,grain.r-.51)+.39*(cells.r-.51);
  vec3 blood=mix(vec3(.084,.054,.19),vec3(.145,-.172,-.214),skinStress.z);
  vec3 undertone=vec3(1.)+blood*colour-pigment*vec3(.431,.568,.614);
  undertone-=follicles*vec3(1.04,.86,.79);
  undertone+=resolution*(height*.32-spots-.38*strain);
  diffuseColor.rgb*=mix(vec3(1.),max(undertone,vec3(.24)),mask);
  diffuseColor.rgb*=1.+lip*(resolution*rib*.79-.084);
  float desaturate=skinStress.z*(.119+.018*skinPigment.w+.073*lip);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,skinWeights)),desaturate);
  diffuseColor.rgb*=mix(vec3(.97,1.,1.),vec3(.5,.55,.532),skinStress.z);
  // The hydrated patches collect into a narrower, brighter reflection
  // on the nose, cheekbone and brow. Keep the dry jaw diffusely lit.
  float film=skinProfile.y*(.92+.24*skinStress.x)*(.16+oil)*mask;
  float roughnessFactor=clamp(roughness+.032-.096*film-.107*min(.23,grain.g-.33)-.128*(cells.g-.33)
                         +.054*strain+.106*(1.-mask)-.072*lip,.354,.79);
  // The wide reflection follows wrinkles and lip folds. An oil film
  // bridges the smaller depressions without filling those deep folds.
  float foldHeight=(.00082*(cells.r-.51)+clamp(relief,-.28,.28)*.00078*mask
                   -strain*.00183+lip*rib*.00227)*resolution;
  float poreHeight=((grain.r-.51)*.00184+wet*.00274)*resolution;
  float slick=saturate(film*.75);
  moisture=resolution*(.144*film*(.196+1.57*cells.g)+.152*wet+.077*lip);
  oilWidth=mix(.022,.006,saturate(slick+.64*wet))+.009*(1.-fineDetail);
  float fuzzDensity=(1.-slick)*(1.-lip)*mask*(.31+cells.g);
`;

const contours = `
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 tx=cross(dy,normal),ty=cross(normal,dx);
  float area=dot(dx,tx)*faceDirection;
  vec3 foldsG=(dFdx(foldHeight)*tx+dFdy(foldHeight)*ty)*skinUnit;
  vec3 poresG=(dFdx(poreHeight)*tx+dFdy(poreHeight)*ty)*skinUnit;
  // Derivatives span a 2x2 quad. Reduce their contribution when a
  // quad spans a whole pore, or a glancing light reveals square facets.
  float slope=1.-.79*smoothstep(.00066,.00213,footprint);
  float invArea=slope*sign(area)/max(1.e-12,abs(area)+1.34*(length(foldsG)+length(poresG)));
  vec3 folded=normal-invArea*foldsG;
  normal=normalize(folded-invArea*poresG*.37);
  poreNormal=normalize(folded-invArea*poresG*(1.37-.53*slick));
  softNormal=normalize(mix(geometryNormal,folded,.29));
  float edgeView=1.-saturate(dot(softNormal,normalize(vViewPosition)));
  fuzz=.121*fuzzDensity*edgeView*edgeView;
  // Estimate local radius from the *smooth* surface, before pore relief.
  // A millimetre of scatter wraps farther around a nostril than a cheek.
  float bend=length(fwidth(geometryNormal))*skinUnit/max(.0001,length(dx)+length(dy));
  float curve=smoothstep(1.1,12.,bend);
  // The nose and lips carry more light past the terminator than the
  // broad cheek. Preserve their sharp surface in the specular lobe.
  nearShare=mix(vec3(.53,.39,.16),vec3(.14,.39,.57),skinStress.z)*(1.-.44*thin);
  widths=mix(vec3(.16,.27,.48),vec3(.535,.26,.156),skinStress.z)
        *(.49+.41*translucency+.49*curve+.29*thin-.102*skinPigment.w);
`;
const varyings = `
  #define ASTRA_SKIN
  float skinPath=1000.;
  varying float skinDepthScale;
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
    this.shape=original.shape;
    this.tile=original.tile;
    return this;
  }
  customProgramCacheKey() { return 'skin/'+this.region; }
  onBeforeCompile(shader) {
    const portrait=this.region==='face';
    shader.uniforms.skinStress={value:this.stress};
    shader.uniforms.skinPigment={value:this.pigment};
    shader.uniforms.skinProfile={value:this.profile};
    shader.uniforms.skinShape={value:this.shape};
    shader.uniforms.skinGrain={value:skinGrain()};
    if(portrait) {
      shader.uniforms.skinRelief={value:skinRelief()};
      bindSurvey(shader.uniforms,this.tile);
    }
    const limb=this.region==='body';
    const skinVaryings=portrait?varyings+'varying vec3 skinTravel; varying vec2 skinWrap;\n':varyings;
    shader.vertexShader=(limb?'attribute vec3 dermis;\n':'')+skinVaryings+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skinUnit=length(modelMatrix[0].xyz);
      // r147 maps the orthographic key's depth linearly into [0,1].
      // The third row gives depth per world unit. Heads span ~220 mm.
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        mat4 sun=directionalShadowMatrix[0];
        skinDepthScale=220./(skinUnit*length(vec3(sun[0].z,sun[1].z,sun[2].z)));
      #endif
      skinRest=${limb?'dermis':'position'};
      skinAxes=normal;
    `);
    if(portrait)shader.vertexShader=shader.vertexShader.replace('#include <morphtarget_vertex>',`
      #include <morphtarget_vertex>
      skinTravel=transformed-position;
      // Fitting the painted eye and nostril pinches the UVs. Wrap the
      // pores on the resting head with more arc length over the bridge.
      float azimuth=.355*atan(position.x,position.z);
      float bridge=.31*position.x*smoothstep(.271,.378,position.z);
      vec2 arc=vec2(.5+azimuth+bridge,position.y+.18*max(0.,position.z-.337));
      // The lip lining folds back inside the mouth. Only the original
      // coordinates follow that fold and close the seam behind the ears.
      float outer=max(smoothstep(.119,.2,abs(position.x)),smoothstep(.025,.061,abs(position.y-.181)));
      skinWrap=mix(uv,arc,outer*smoothstep(-.29,-.12,position.z));
    `);
    const define=this.region==='ear'?'#define SKIN_EAR\n':'';
    const surface='vec2 offset=vec2(skinStress.y,skinStress.y*.637);\n'+(portrait?face:body)+micro;
    shader.fragmentShader=define+skinVaryings+shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+scatter)
      .replace('#include <lights_fragment_begin>',lights)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>',surface)
      .replace('#include <normal_fragment_maps>',contours)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.specularColor=vec3(.009+.006*mask+.004*film+.005*lip);
        material.specularF90=.43;
      `)
      .replace('#include <transmission_fragment>',`
        // Balance broad sky fill against sunlight before adding the film.
        // Scale all channels together to retain the pigment of bright skin.
        float level=dot(totalDiffuse,skinWeights);
        float shade=1.-smoothstep(.026,.15,level);
        vec3 bounce=mix(vec3(.34,.42,.49),vec3(.61,.51,.428),skinStress.z);
        totalDiffuse+=reflectedLight.indirectDiffuse*
          (bounce*shade*(.67-.21*skinPigment.w)-.31*contact);
        surfaceExposure*=1.-.24*contact;
        float shoulder=max(0.,max3(totalDiffuse)-.49);
        totalDiffuse/=1.+(.18+.154*mask)*smoothstep(.082,.59,level)+.36*shoulder;
        float shine=max3(totalSpecular);
        float headroom=.105+.28*level+.076*wet;
        totalSpecular*=surfaceExposure/(1.+.78*shine+2.47*max(0.,shine-headroom));
        #include <transmission_fragment>
      `);
    penumbra(shader);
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
  tone.multiplyScalar(T.MathUtils.clamp((.146/value)**.46,.70,1.15));
  const features=expression(id);
  // The third measurement controls the painted brow tail. Bhima and
  // Krishna have long arches, Ghatotkacha has a temple tattoo to retain.
  const portrait=sitter(id);
  if(region==='face') material.tile=surveyTile(portrait);
  const tail=portrait==='P19'?0:portrait==='P14'||portrait==='P16'?1:.63;
  // Match the physical bristles in faces-strands. Arjuna has a close
  // shave, while Karna retains a shadow of stubble through the jaw.
  const shave=portrait==='P13'?.51:portrait==='K13'?.28:0;
  material.shape=new T.Vector4(features[0],planes[portrait][2],tail,shave);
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

// Rank meshes and fingertips share the armor batch. Its brighter sky
// reflection needs a broader lobe to match the exposed forearm.
export function bodySkin(id,tone,high) {
  const Material=high?SkinMaterial:T.MeshStandardMaterial;
  const skin=new Material({color:tone,metalness:0,roughness:.655});
  if(T.ColorManagement.legacyMode)skin.color.convertSRGBToLinear();
  skin.color.multiplyScalar(high?.82:.703);
  if(high) complexionMaterial(skin,id,'body');
  return skin;
}
