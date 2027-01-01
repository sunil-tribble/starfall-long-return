import { cranium, expression, lipLine, planes, sitter } from './faces-likeness.mjs';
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
    vec3 film=BRDF_GGX(light.direction,g.viewDir,poreNormal,vec3(.021),.45,oilWidth);
    // Dry vellus hairs catch grazing light in scattered patches.
    float grazing=fuzz*rim*rim*saturate(.32+cosine);
    lit.directSpecular+=light.color*(fine*film*moisture+grazing);
  }
  #undef RE_Direct
  #define RE_Direct illuminateSkin
`;

const face = `
  #define SKIN_PORTRAIT
  vec2 uvSkin=skinWrap.xy*vec2(2.,2.07)*skinProfile.x+offset;
  vec4 grain=texture2D(skinGrain,uvSkin);
  // The second scale supplies only the broader distribution of pigment
  // and sweat. A repeated pore at twice its diameter reads as stubble.
  vec4 cells=texture2D(skinGrain,uvSkin.yx*vec2(.39,-.35)+offset.yx,.96);
  vec4 anatomy=texture2D(skinRelief,vUv+(cells.ba-.5)*.011);
  vec2 contour=vec2(abs(vUv.x-.5),vUv.y);
  float nasal=smoothstep(.348,.398,skinRest.z)*smoothstep(.238,.277,skinRest.y);
  float jaw=1.-smoothstep(.197,.339,contour.y+.062*sin(9.7*contour.x)-.14*contour.x);
  float expected=dot(skinPigment.rgb,skinWeights);

  // Portraits span ~220 mm in 1024 texels. Keep the pigment bands at
  // the same physical scale as the camera moves. Once a pixel covers
  // a whole band the hardware's anisotropic filter supplies its mean.
  float footprintUV=length(fwidth(vUv));
  float texels=1024.*footprintUV*inversesqrt(2.);
  float mip=min(3.5,log2(max(.5,texels)));
  // Sample beyond the painted brow tail where moving hairs expose the temple.
  float tail=smoothstep(.189,.304,contour.x)*smoothstep(.485,.533,contour.y);
  float arch=smoothstep(.094,.193,contour.x)*smoothstep(.521,.564,contour.y);
  float temple=skinShape.z*max(tail,arch)*(1.-smoothstep(.296,.403,contour.x))
              *(1.-smoothstep(.563,.609,contour.y));
  vec3 paint=diffuseColor.rgb;
  vec3 local=texture2D(map,vUv,max(0.,1.86-mip)).rgb;
  vec3 broad=texture2D(map,vUv,4.1+2.45*temple-mip).rgb;
  float avg=dot(broad,skinWeights);
  float value=dot(local,skinWeights);
  float relative=value/expected;
  float gain=clamp(pow((expected+.014)/(avg+.014),.51-.13*jaw),.38,1.59);
  // A dark mark that survives the local average belongs to the sitter.
  // Preserve the tilak, mole and brow. Separate the lit pits in the
  // painting from the pigment so they can turn away from the light.
  float skin=smoothstep(.23,.68,value/(.017+avg));
  float mask=anatomy.a*smoothstep(.087,.46,relative)*skin;
  float relief=dot(paint-local,skinWeights)/(.033+value);
  vec3 spread=mix(vec3(.17,.28,.41),vec3(.41,.28,.17),skinStress.z);
  vec3 tissue=mix(local,broad,spread);
  float whiskerInk=jaw*(1.-skinShape.w);
  tissue+=clamp(paint-local,-.62*local,.29*local)*(.596+1.037*whiskerInk);
  vec3 tone=mix(tissue,skinPigment.rgb*value/expected,.19);
  diffuseColor.rgb=mix(paint,tone*gain,mask);
  // Fade the stretched border under the ear and chin into the neck.
  float edge=max(smoothstep(.36,.47,contour.x),1.-smoothstep(.007,.129,contour.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,skinPigment.rgb,.25*edge*mask);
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
  float lipRoll=skinWrap.z, lipCorner=abs(skinRest.x)/skinShape.x;
  float lipBow=exp(-27.*(lipCorner-.235)*(lipCorner-.235));
  float lipBorder=mix(.030,.022+.005*lipBow,smoothstep(-.006,.006,lipRoll));
  float lip=(1.-smoothstep(.33,1.02,lipCorner*lipCorner+pow2(lipRoll/lipBorder)))
           *smoothstep(.26,.33,skinRest.z);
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

  // The groom contributes real bristles. Take the beard shadow and
  // pigment from the broad band, leaving a fraction of fine root colour.
  float shave=skinShape.w*(1.-smoothstep(.213,.347,skinRest.y-.114*contour.x))*(1.-wing);
  vec3 base=mix(skinPigment.rgb,broad*gain,.39);
  base*=mix(vec3(.88,.934,1.),vec3(.54,.401,.594),lip);
  diffuseColor.rgb=mix(diffuseColor.rgb,base,shave*(1.-.69*lip))*(1.+.32*shave*mask*clamp(relief,-.38,.18));
  // The compressed pad loses colour. The everted lower lip exposes
  // a wetter, darker inside edge on the breath after release.
  diffuseColor.rgb*=1.+press*vec3(.024,.104,.092)-parted*vec3(.01,.102,.063)
                   +raised*(.067*cheekRoll-.19*fluting);
  relief*=1.-.31*shave;
  #ifdef USE_COLOR
    vec3 occlusion=max(vColor.rgb,vec3(0.));
    diffuseColor.rgb*=mix(occlusion,sqrt(occlusion),.66);
    // Inside the recessed nostril only bounced light arrives.
    // Let the nearby septum and upper lip tint the occluded tissue.
    float recess=smoothstep(.12,.74,wing)*(1.-smoothstep(.037,.41,occlusion.r));
    diffuseColor.rgb+=skinPigment.rgb*vec3(.036,.023,.018)*recess;
    cavity=recess;
  #endif
  // The inner seam faces into the mouth when the lower lip curls. Mask
  // the reflected sky here, preserving the glint along the exposed crest.
  float innerLip=(1.-smoothstep(.00445,.0074,abs(lipRoll)))
                *(1.-smoothstep(.82,1.,lipCorner))*smoothstep(.226,.298,skinRest.z);
  // Only the recessed lining stays dark. Fixed occlusion on both
  // outward-facing pads draws an outline even when the mouth opens.
  float pocket=innerLip*(1.-smoothstep(.306,.367,skinRest.z));
  // Near the seal, the portrait already carries a dark stripe. Light
  // scattered through the adjacent cushion reaches the outward roll.
  // Keep the return behind the teeth occluded even during a gasp.
  float cushion=innerLip*smoothstep(.298,.36,skinRest.z);
  diffuseColor.rgb+=max(vec3(0.),local*gain-diffuseColor.rgb)*(.71*cushion)
                   +skinPigment.rgb*vec3(.066,.028,.021)*cushion;
  diffuseColor.rgb*=1.-vec3(.106,.16,.139)*pocket;
  float surfaceExposure=1.-max(.959*innerLip-.29*cushion,max(.98*cavity,.68*brow*dark));
  // Furrows fan towards the corners. The lower pad traps a narrow
  // strip of moisture, interrupted where a furrow meets the seal.
  float lipU=skinRest.x*(1.-2.24*lipRoll)+.0017*(cells.b-.5);
  vec4 grooves=texture2D(skinGrain,vec2(lipU*1.29,lipRoll*.182)+offset);
  float rib=clamp(1.69*(grooves.r-.51)+.53*(grooves.g-.32),-.36,.17);
  float crest=lip*(1.-smoothstep(.001,.011,abs(lipRoll+.013)))*smoothstep(-.17,.12,rib);
  surfaceExposure*=1.-.41*lip+(.45+.45*parted)*crest-.118*press;
  surfaceExposure*=1.-.36*fluting*raised;
  float tension=smoothstep(.404,.558,contour.y);
  float strain=anatomy.r*(.114+.96*skinPigment.w*skinPigment.w+mix(.23,.47,tension)*skinStress.x);

  // Curvature and local variance from the portrait survey belong to
  // surface relief and roughness. The pigment channel holds the deeper
  // irregularities, most visible at a closely shaven root.
  vec2 patchUV=clamp(vec2(vUv.x,1.-vUv.y),.018,.982);
  vec3 measured=texture2D(skinSurvey,(skinTile+patchUV*(1024./3.))/2048.).rgb-128./255.;
  measured*=mask*(1.-.61*shave)*(1.-smoothstep(.002,.019,footprintUV));
  float whiskers=whiskerInk*(1.-lip)*skinStress.z*(1.-.54*skinPigment.w);
  float stubble=whiskers*(.64+.36*smoothstep(-.01,.216,measured.g));
  float follicles=stubble*(.039+.21*measured.b);
  diffuseColor.rgb*=1.-stubble*vec3(.27,.155,.092);
  // The thin lower lid and hollow of the orbit run cooler. The cheeks,
  // nasal wing and lips carry more blood than the forehead or temples.
  float orbitSide=contour.x-.131;
  float trough=contour.y-.425-1.85*orbitSide*orbitSide;
  float orbital=exp(-99.*orbitSide*orbitSide-469.*trough*trough);
  diffuseColor.rgb*=1.-orbital*vec3(.229,.219,.123);
  surfaceExposure*=1.-.49*stubble-.43*socket;
  float damp=smoothstep(.298,.49,cells.g+.069*skinStress.x);
  float oil=anatomy.g*(.47+.74*damp)*(1.-.66*stubble)+.36*nasal;
  // Preserve the broad irregularities of the sitter between close-up
  // and medium shot. The low-frequency field survives once individual
  // pores blur away. Keep specular breakup on the finer survey instead.
  float cheekSkin=mask*front*(1.-lip)*(1.-nasal)*(1.-socket)*
                  smoothstep(.217,.315,skinRest.y)*(1.-smoothstep(.416,.457,skinRest.y));
  float mottling=dot(local-broad,skinWeights)/(.052+avg);
  diffuseColor.rgb*=1.+cheekSkin*clamp(.376*mottling+.161*(cells.r-.51),-.21,.16);
  oil*=1.-cheekSkin*clamp(1.34*measured.g,-.23,.32);
  float flush=anatomy.b-.47+.17*skinStress.x*anatomy.g-.23*socket;
  // The lower eyelid presses against the cheekbone in a flinch.
  float dxEye=abs(skinRest.x)-.134;
  // Follow the sculpted trough under the lid. At rest the roll is
  // broad. When the cheek rises it pinches a fine crease into the pad.
  float lower=skinRest.y-.422+.017*exp(-198.*dxEye*dxEye)+.003*(cells.a-.5);
  float malar=smoothstep(.061,.131,abs(skinRest.x))*(1.-smoothstep(.203,.252,abs(skinRest.x)))*front;
  float pinch=malar*saturate(cheek+.34*skinStress.x);
  float crease=(.173*malar+.94*pinch)*(1.-smoothstep(.001,.012-.005*pinch,abs(lower)));
  float pad=pinch*(1.-smoothstep(.002,.021,abs(lower+.013)));
  strain+=(.137*span+.235*raised)*fluting+.29*crease;
  relief+=.11*pad-.19*crease;
  flush+=.17*raised*cheekRoll+.22*pad;
  // The mouth corner rolls inward under pull. Its surroundings stay
  // matte while the lip turning out into the light picks up a wet edge.
  float knot=1.-smoothstep(.04,.25,abs(lipCorner-.98));
  float dimple=knot*front*(1.-smoothstep(.004,.029,abs(lipRoll)))*
              saturate(-132.*skinTravel.z+45.*abs(skinTravel.x));
  float roll=lip*saturate(112.*skinTravel.z-54.*skinTravel.y);
  surfaceExposure*=(1.-.53*dimple)*(1.+.21*roll);
  diffuseColor.rgb*=1.-.22*dimple+roll*vec3(.062,-.036,-.064);
  relief-=.13*dimple;

  relief=clamp(relief-.36*measured.r,-.31,.29)*(.38+.33*anatomy.g);
  oil=clamp(oil-.32*measured.g+.37*crest+.19*parted-.12*press,0.,1.);
  // The lower roll exposes lighter tissue as it turns outwards.
  diffuseColor.rgb*=1.+lip*(vec3(.018,.017,.011)-vec3(.084,.098,.083)*clamp(lipRoll*107.,-1.,1.));
  thin=.59*wing*(1.-cavity)+.39*lip;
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
    // The shooting shoulder can turn through half a circle in one
    // draw. Project both scales over the complete muscle surface.
    vec3 field=q*.514+offset.yxy;
    vec4 cells=texture2D(skinGrain,field.yx)*w.z+texture2D(skinGrain,field.yz)*w.x
              +texture2D(skinGrain,field.xz)*w.y;
    diffuseColor.rgb=mix(diffuseColor.rgb,skinPigment.rgb*.87,.22);
    #ifdef USE_COLOR
      // Neck and upper-arm pigments already contain a sculpted contact
      // shadow before the volume bake. Soften their combined attenuation.
      diffuseColor.rgb*=mix(vColor.rgb,sqrt(max(vColor.rgb,vec3(0.))),.34);
    #endif
    // Neck and arm contours are large enough to show patches of tan and
    // subcutaneous vessels at distances where individual pores disappear.
    vec3 layer=q*.237;
    vec4 tissue=texture2D(skinGrain,layer.xy)*w.z+texture2D(skinGrain,layer.zy)*w.x
               +texture2D(skinGrain,layer.zx)*w.y;
    float tanAmount=tissue.b-.49;
    float vessel=smoothstep(.522,.824,tissue.a);
    diffuseColor.rgb*=vec3(1.)-tanAmount*vec3(.63,.85,.96)
                      -vessel*vec3(.216,.068,.031);
    // Keep variations in the density of follicles visible on the broad
    // upper arm. The pore centres disappear naturally in the lower mips.
    float pits=1.-smoothstep(.173,.458,cells.r);
    float freckles=smoothstep(.676,.91,cells.b);
    follicles=pits*(.28+.39*grain.g)+.27*freckles;
    // Shallow horizontal tension lines curl up below the jaw. Fade
    // the wet highlight into the contact shadow left by the chin.
    float throat=smoothstep(2.61,2.72,skinRest.y);
    float line=skinRest.y+.12*skinRest.z+.012*tissue.a+.003*grain.a;
    float collar=line-.24*skinRest.x*skinRest.x+.016*cells.b;
    float ridge=min(abs(collar-2.757),abs(collar-.063*skinRest.x-2.824));
    // Small creases break into the grain and fade over the nape.
    float foldDepth=smoothstep(.308,.652,tissue.g+.31*(cells.a-.5));
    float folds=throat*foldDepth*smoothstep(-.141,.152,skinRest.z)*(1.-smoothstep(.0015,.01,ridge));
    float shadow=throat*smoothstep(2.74,2.89,line);
    surfaceExposure=1.-.63*shadow;
    diffuseColor.rgb*=.99-.067*folds+.84*(grain.r-.51)+.64*(cells.r-.51)
                         -.48*(cells.b-.49)-.35*(grain.b-.49);
    diffuseColor.rgb*=1.-.26*shadow;
    oil=.14+.41*tissue.g+.23*(cells.a-.51);
    strain=folds*.088;
    relief=.16*vessel-.30*tanAmount-.29*folds;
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
  float pigment=skinProfile.w*(.14*(grain.b-.49)+.54*(cells.b-.49));
  float colour=skinProfile.z*(flush+.31*(grain.a-.5)+.73*(cells.a-.5));
  vec3 blood=mix(vec3(.084,.054,.19),vec3(.143,-.165,-.227),skinStress.z);
  vec3 undertone=vec3(1.)+blood*colour-pigment*vec3(.36,.493,.57);
  undertone-=follicles*vec3(1.04,.86,.79);
  undertone-=resolution*.39*strain;
  diffuseColor.rgb*=mix(vec3(1.),max(undertone,vec3(.24)),mask);
  diffuseColor.rgb*=1.+lip*(resolution*rib*.48-.069);
  float desaturate=skinStress.z*(.082+.018*skinPigment.w+.049*lip);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,skinWeights)),desaturate);
  diffuseColor.rgb*=mix(vec3(.97,1.,1.),vec3(.504,.585,.571),skinStress.z);
  // The hydrated patches collect into a narrower, brighter reflection
  // on the nose, cheekbone and brow. Keep the dry jaw diffusely lit.
  float film=skinProfile.y*(.84+.29*skinStress.x)*(.09+oil)*mask;
  float roughnessFactor=clamp(roughness+.048-.114*film-.09*(cells.g-.33)
                         +.054*strain+.091*(1.-mask)-.062*lip,.362,.79);
  // Give the two reflections independent slopes. The broad lobe rests
  // on the ridges between folds. Moisture rounds over the finer pits.
  float foldHeight=(relief*.00073*mask-strain*.002+lip*rib*.0025)*resolution;
  #ifdef SKIN_PORTRAIT
    // Evaluate the slope in the rest-pose texture. Screen derivatives
    // would assign all four pixels of a fragment quad a shared glint.
    vec2 uvX=dFdx(uvSkin),uvY=dFdy(uvSkin);
    const float stepUV=1.5/2048.;
    const vec2 pitch=vec2(stepUV,0.);
    vec2 gx=texture2D(skinGrain,uvSkin+pitch.xy).rg;
    vec2 gy=texture2D(skinGrain,uvSkin+pitch.yx).rg;
    vec2 slopeUV=(vec2(gx.r,gy.r)-grain.r)*.0021
               +(smoothstep(.621,.95,vec2(gx.g,gy.g))*resolution*mask-wet)*.0022;
    vec2 poreSlope=vec2(dot(slopeUV,uvX),dot(slopeUV,uvY))*resolution/stepUV;
  #else
    float poreHeight=((grain.r-.51)*.00184+wet*.00274)*resolution;
    #ifdef SKIN_BODY
      poreHeight+=(cells.r-.51)*.00162*resolution;
    #endif
    vec2 poreSlope=vec2(dFdx(poreHeight),dFdy(poreHeight));
  #endif
  float slick=saturate(film*.75);
  float ridgeTop=smoothstep(.27,.557,grain.r);
  surfaceExposure*=.72+.26*ridgeTop;
  moisture=resolution*(.46*film*(.19+.74*ridgeTop)+.24*wet+.105*lip);
  oilWidth=mix(.384,.251,saturate(slick+.58*wet))+.063*(1.-fineDetail);
  float fuzzDensity=(1.-slick)*(1.-lip)*mask*(.31+cells.g);
`;

const contours = `
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 tx=cross(dy,normal),ty=cross(normal,dx);
  float area=dot(dx,tx)*faceDirection;
  vec3 foldsG=(dFdx(foldHeight)*tx+dFdy(foldHeight)*ty)*skinUnit;
  vec3 poresG=(poreSlope.x*tx+poreSlope.y*ty)*skinUnit;
  // Derivatives span a 2x2 quad. Reduce their contribution when a
  // quad spans a whole pore, or a glancing light reveals square facets.
  float slope=1.-.64*smoothstep(.00064,.0022,footprint);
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
    this.contactLine=original.contactLine;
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
      shader.uniforms.contactLine={value:this.contactLine};
      bindSurvey(shader.uniforms,this.tile);
    }
    const limb=this.region==='body';
    const skinVaryings=portrait?varyings+'varying vec3 skinTravel; varying vec3 skinWrap; uniform vec3 contactLine;\n':varyings;
    shader.vertexShader=(limb?'attribute vec3 dermis, dermalAxis;\n':'')+skinVaryings+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skinUnit=length(modelMatrix[0].xyz);
      // r147 maps the orthographic key's depth linearly into [0,1].
      // The third row gives depth per world unit. Heads span ~220 mm.
      #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
        mat4 sun=directionalShadowMatrix[0];
        skinDepthScale=220./(skinUnit*length(vec3(sun[0].z,sun[1].z,sun[2].z)));
      #endif
      skinRest=${limb?'dermis':'position'};
      skinAxes=${limb?'dermalAxis':'normal'};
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
      skinWrap.xy=mix(uv,arc,outer*smoothstep(-.29,-.12,position.z));
      // Signed distance to the registered seam stays continuous around
      // the fold, where resting height doubles back toward the gums.
      float angle=abs(uv.x-.5)*PI;
      float line=mix(contactLine.x,contactLine.y,smoothstep(0.,.16,angle));
      skinWrap.z=uv.y-mix(line,contactLine.z,smoothstep(.207,.384,angle));
    `);
    const define=this.region==='ear'?'#define SKIN_EAR\n':limb?'#define SKIN_BODY\n':'';
    const surface='vec2 offset=vec2(skinStress.y,skinStress.y*.637);\n'+(portrait?face:body)+micro;
    shader.fragmentShader=define+skinVaryings+shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+scatter)
      .replace('#include <lights_fragment_begin>',lights)
      .replace('#include <color_fragment>','')
      .replace('#include <roughnessmap_fragment>',surface)
      .replace('#include <normal_fragment_maps>',contours)
      .replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.specularColor=vec3(.008+.006*mask+.002*film+.004*lip);
        material.specularF90=.43;
      `)
      .replace('#include <transmission_fragment>',`
        // Balance broad sky fill against sunlight before adding the film.
        // Scale all channels together to retain the pigment of bright skin.
        float level=dot(totalDiffuse,skinWeights);
        float shade=1.-smoothstep(.026,.15,level);
        vec3 bounce=mix(vec3(.34,.42,.49),vec3(.61,.51,.428),skinStress.z);
        totalDiffuse+=reflectedLight.indirectDiffuse*
          (bounce*shade*(.42-.17*skinPigment.w)-.34*contact);
        surfaceExposure*=1.-.24*contact;
        float shoulder=max(0.,max3(totalDiffuse)-.49);
        totalDiffuse/=1.+(.18+.154*mask)*smoothstep(.082,.59,level)+.36*shoulder;
        float shine=max3(totalSpecular);
        float headroom=.131+.28*level+.103*wet;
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
  if(region==='face'){
    material.tile=surveyTile(portrait);
    material.contactLine=lipLine[portrait];
  }
  const tail=portrait==='P19'?0:portrait==='P14'||portrait==='P16'?1:.63;
  // Match the physical bristles in faces-strands. Arjuna has a close
  // shave, while Karna retains a shadow of stubble through the jaw.
  const shave=portrait==='P13'?.60:portrait==='K13'?.22:0;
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
