// The same projection aligns the carved roadbed, minimap and PBR markings.
// The engine rotates and offsets spawn sites for each seed.
export function alignment([[x, z], [endX, endZ]]) {
  const length = Math.hypot(endX - x, endZ - z);
  const dx = (endX - x) / length,
    dz = (endZ - z) / length;
  return {
    x,
    z,
    dx,
    dz,
    length,
    along: (px, pz) => (px - x) * dx + (pz - z) * dz,
    across: (px, pz) => (px - x) * dz - (pz - z) * dx,
  };
}
export function curve(s) {
  return 1.82 * Math.sin(s * 0.067) - 0.74 * Math.sin(s * 0.018);
}

// Markings, dust and metal all share the ground shader. A separate decal
// plane would cut through the relief at the shoulders and shimmer at range.
export const causeway = `
  varying vec2 road;
  uniform sampler2D deck;
  uniform float distanceToBase;

  float strip(float distance, float width, float aa) {
    return 1.-smoothstep(width-aa,width+aa,abs(distance));
  }
  float repeatDistance(float x,float period) {
    return abs(fract(x/period+.5)-.5)*period;
  }

  void pavement(inout vec3 soil, inout vec3 glow, vec3 sand, vec3 base, float vein, vec2 grit, vec3 steel, float aa,
                out float hard, out float lip, out vec3 path) {
    float s=road.x, t=road.y;
    float nearest=min(s,distanceToBase-s);
    float u=t-(1.82*sin(s*.067)-.74*sin(s*.018))*smoothstep(1.25,7.25,nearest);
    float edge=abs(u);
    float life=1.-smoothstep(.022,.081,aa);
    float radius=length(vec2(t,nearest));
    float asphalt=strip(edge,2.61,aa)*smoothstep(1.9,3.3,nearest);
    float pad=strip(radius,3.94,aa);
    // The shoulders and riverbed still need the traffic axes for scour.
    // Every unmasked marker lies inside the pad, including its AA fringe.
    float span=.64+1.96*smoothstep(3.,11.,nearest);
    path=vec3(u-sign(u)*.43*span,abs(edge-span),0.);
    hard=lip=0.;
    if(asphalt==0. && pad==0.) return;
    float stain=smoothstep(.033,.44,base.g*.82+vein*.13);
    float chips=clamp(.22+base.g*2.1+sand.r*.41,.18,1.);
    float ash=clamp(.16+stain*.54+weights.x*.36-.28*vein,0.,1.);
    float gap=repeatDistance(s,2.55);
    float trim=strip(edge-2.43,.17,aa);
    float rough=clamp(.64+.46*vein,.48,1.22);
    float wear=clamp((.8+.25*sin(s*.63+u))*(1.-.44*ash)+.28*base.g,.18,1.);
    float weather=clamp(.71+.36*stain+.14*vein,.55,1.21);
    vec3 concrete=mix(vec3(.097,.113,.118),vec3(.151,.131,.105),ash)*weather;
    float joint=strip(gap,.012,aa)*.63+strip(edge,.015,aa)*.49;
    float traffic=strip(abs(edge-1.12)-.31,.12,.094+aa);
    concrete*=1.-.055*traffic-joint*life;
    concrete+=vec3(.019,.018,.012)*strip(gap-.026,.009,aa)*life;
    vec3 metal=steel*steel*vec3(.39,.46,.55)*rough;
    concrete=mix(concrete,metal,trim*.85);
    float rail=strip(abs(edge-2.44)-.156,.021,aa);
    concrete*=1.-rail*.8;
    float grill=strip(edge-2.44,.088,aa)*strip(gap-.54,.32,aa);
    concrete*=1.-grill*life*(.39+.53*strip(repeatDistance(s,.078),.021,aa));
    float dash=strip(edge-.069,.022,aa)*strip(gap,.69,aa);
    float stripe=strip(edge-2.151,.037,aa)+.64*strip(edge-2.048,.014,aa);
    vec3 paint=vec3(.59,.345,.066)*dash+vec3(.46,.41,.315)*stripe;
    // Double service doors just inboard of each curb. A dark seat and
    // raised ridges survive at tactical scale after the fine mesh fades.
    float bay=repeatDistance(s-.45,2.55);
    float cover=strip(edge-1.81,.151,aa)*strip(bay,.282,aa);
    float inset=strip(edge-1.81,.12,aa)*strip(bay,.245,aa);
    float slots=strip(repeatDistance(s+.24*edge,.069),.018,aa);
    float bars=strip(edge-1.81,.018,aa);
    float ticking=strip(edge-.179,.044,aa)*strip(gap-.75,.071,aa);
    float latch=strip(edge-1.54,.047,aa)*strip(gap-.21,.065,aa);
    float seat=strip(abs(edge-1.81)-.168,.009,aa)*strip(bay,.301,aa);
    float chipsNear=smoothstep(.24,.58,.71*grit.x+.29*grit.y);
    concrete*=1.-cover*.27-inset*.36+.31*inset*max(bars,slots)*life-.16*seat*life-.51*latch;
    concrete+=vec3(.027,.031,.033)*(cover-inset)*life;
    concrete+=vec3(.19,.093,.026)*(ticking+latch*.47)*chipsNear*life;
    // Lime leaches out of the expansion joints. The broad mineral stain
    // survives even where the cracks themselves disappear at a distance.
    float crumb=smoothstep(.31,.67,grit.y+.38*grit.x);
    concrete+=vec3(.043,.028,.017)*strip(gap,.059,.068)*crumb*life;
    float scuff=sin(1.08*s+.53*u)+.46*sin(3.62*s-.82*u)+.91*(vein-.67);
    float repaired=smoothstep(.62,.69,stain+.3*scuff+.23*sin(s*.45+u*1.76));
    concrete=mix(concrete,concrete*vec3(.62,.72,.77),repaired*.47);
    float flake=smoothstep(.15,.62,stain+.46*vein+.23*scuff);
    concrete+=paint*wear*chips*life*(.27+.73*flake)*(.4+.6*chipsNear);
    // Diesel and rusty fines wash out of the access covers. The sunlit
    // edge survives where the larger chips have been swept off the grate.
    float runoff=strip(edge-1.76,.51,.29)*strip(bay,.41,.24);
    float gritBed=smoothstep(.31,.69,.62*grit.y+.38*grit.x+.13*scuff);
    float oxide=life*gritBed*(.41*runoff+.22*strip(gap,.12,.12));
    // A spalled shoulder traps grit on both sides of the tread. Warm
    // fines collect on cool slabs and leave the polished channels bare.
    float siltFan=smoothstep(.32,.72,.57*grit.y+.31*grit.x+.12*vein+.17*scuff);
    float shoulder=life*smoothstep(1.17,2.49,edge+.27*scuff)*siltFan;
    concrete=mix(concrete,vec3(.125,.059,.025)*(.39+grit.y),
                 min(.84,oxide+.61*shoulder+.24*life*siltFan*strip(gap,.13,.18)));
    concrete*=1.-.12*shoulder;
    concrete+=vec3(.048,.051,.049)*life*(cover-inset)*chipsNear;
    // Worn striping breaks at the service aprons. Drain covers share
    // the inset pitch of the cast sections, even on a curved approach.
    float apron=strip(nearest-5.08,.39,.54);
    float chevrons=strip(repeatDistance(nearest+.44*edge,.33),.076,aa);
    concrete+=vec3(.19,.122,.054)*apron*chevrons*strip(edge-1.73,.34,aa)*flake*life;
    float running=strip(edge-2.43,.034,aa)*strip(gap,.148,aa);
    glow+=vec3(.98,.47,.11)*running*asphalt*(1.-pad)*life;
    // Wheel paths scour the powder away. The shoulder collects drifted ash
    // and interrupts the paint and the grilles where it reaches the road.
    float drift=smoothstep(.41,.86,ash+.27*smoothstep(1.46,2.73,edge)-.23*traffic);
    float silt=smoothstep(1.72,2.9,edge+.36*scuff+.27*stain);
    asphalt*=1.-max(drift*.77,.68*silt);
    // Annular cuts, including every emissive inset, end inside the disc.
    vec3 deckTint=vec3(0.);
    float bands=0.;
    if(pad>0.) {
      deckTint=metal*mix(.82,1.12,smoothstep(1.8,2.44,radius));
      bands=strip(radius-1.87,.08,aa)+strip(radius-3.7,.14,aa);
      float rings=strip(radius-1.62,.026,aa)+strip(radius-3.43,.033,aa);
      float spoke=repeatDistance(atan(t,nearest+.00001)*3.819719,1.);
      float tread=strip(spoke,.211,aa);
      float hazard=strip(radius-3.16,.084,aa)*tread;
      deckTint*=1.-.85*bands;
      deckTint+=vec3(.54,.281,.061)*(rings+hazard)*chips*life;
      deckTint+=vec3(.35,.36,.32)*strip(radius-2.26,.045,aa)*strip(spoke,.393,aa)*chips;
      float marker=strip(radius-3.7,.038,aa)*strip(spoke,.22,aa)*life;
      glow+=vec3(.27,.7,1.08)*marker;
      pad*=1.-smoothstep(3.36,4.08,radius)*ash*.66;
    }
    hard=mix(asphalt,1.,pad);
    path.z=max(trim,cover)*asphalt*max(0.,1.-oxide-.43*shoulder);
    // Adjacent pours expose different aggregate when the surface wears.
    float pour=fract(floor(s/2.55)*.7143+step(0.,u)*.347);
    concrete*=mix(vec3(.85,.88,.92),vec3(1.14,1.1,1.05),pour);
    soil=mix(mix(soil,concrete,asphalt),deckTint,pad);
    lip=mix((.08*weather-.47*joint-.63*rail-.31*grill-.38*inset-.26*latch+.16*slots*inset+.18*oxide+.24*shoulder)*asphalt,
      clamp(steel.g-.42,-.34,.22)-bands*.32,pad)*life;
  }
`;

// Both the original ford and the surveyed coastal roads use the same
// deposition profile. The masks govern pigment, relief and gloss together.
// The traffic axes are local to a lane; the wash always stays in world space.
export const alluvium = `
  uniform sampler2D washField;
  // A second, coarser bed of broken flagstone. Look along the view ray
  // for a raised lip before sampling the floor, so the crests occlude
  // their foundations at grazing angles. Take the mip gradients before
  // skipping the four samples in open water and on swept concrete.
  const mat2 projectBed=mat2(.048,.036,-.036,.048);
  vec3 scree(vec2 uv,vec2 gx,vec2 gy,vec3 eye,vec3 sun,float stretch,float spill,vec2 grain) {
    #ifdef texture2DGradEXT
      if(spill<=0.) return vec3(0.);
      #define stoneAt(q) texture2DGradEXT(washField,q,gx,gy)
    #else
      #define stoneAt(q) texture2D(washField,q)
    #endif
    // Break up the texel grid on close, steep flanks. A sub-texel flake
    // displaces all probes together, including the shadow on the lower face.
    uv+=grain*(.00135*stretch);
    vec2 ray=projectBed*eye.xz*(.061*stretch/max(.40,eye.y));
    vec4 top=stoneAt(uv+ray);
    vec4 mid=stoneAt(uv+.49*ray);
    vec4 base=stoneAt(uv);
    float slab=smoothstep(.53,.73,mid.g);
    vec4 field=mix(mix(base,mid,slab),top,smoothstep(.69,.88,top.g));
    vec2 lightStep=projectBed*sun.xz*(.044*stretch/max(.28,sun.y));
    float occluder=stoneAt(uv+lightStep).g;
    #undef stoneAt
    float shade=smoothstep(.09,.39,occluder-max(.48,field.g));
    return vec3(field.g-.502,shade,field.r);
  }
  vec3 scour(inout vec3 color,inout float height,vec4 bedload,vec2 lane,vec2 p,vec3 eyeDir,vec3 sun,
             float traffic,float edge,float trap,float hard,float land,
             float damp,float grain,float bank,float aa){
    float nearField=1.-smoothstep(.021,.058,aa);
    float face=bedload.a-.44;
    // Old cuts sweep across fresh deposits. The raised shoulder catches
    // grit above a narrower, scalloped trench with alternating metal lugs.
    float wander=.129*sin(.79*lane.x)+.048*sin(1.86*lane.x+.38)+.032*face;
    float crossRoad=lane.y+wander;
    float rut=abs(crossRoad)-.234;
    // Stretched grain follows the steering arc. Fine ridges are smeared
    // along the road where successive vehicles follow the same track.
    vec2 shear=vec2(lane.x*.117,crossRoad*.43);
    // A submerged or sealed pixel contributes nothing to the deposit.
    // Resolve the texture footprint before neighboring lanes diverge.
    vec2 uv=projectBed*p, gx=dFdx(uv), gy=dFdy(uv);
    #ifdef texture2DGradEXT
      vec2 sx=dFdx(shear), sy=dFdy(shear);
      if(land==0.) return vec3(0.);
    #else
      vec4 drag=texture2D(washField,shear);
    #endif
    float stone=bedload.g-.502;
    float crest=bedload.r+.37*grain+.21*face+.17*(bank-.5);
    // Dried silt breaks into fans that reach the outer wheel paths.
    // Vary their reach with the deposits rather than raising the tread.
    float outwash=traffic*(1.-damp)*smoothstep(.29,.67,crest);
    float littoral=1.-smoothstep(.08,1.16,edge+.42*face+.18*grain-.43*outwash);
    // A heavy wash can strand patches of gravel even on open plates.
    // Between those islands only seams and shoulders retain much silt.
    float deposit=hard*smoothstep(.43,.70,crest+.15*face);
    float pocket=clamp(1.-hard+.87*littoral+.83*trap+.63*deposit,0.,1.);
    float fill=crest+.28*littoral+.16*trap+.036*damp-.19*(1.-pocket)*(1.-deposit);
    float fan=smoothstep(.71,.92,fill);
    float stain=smoothstep(.46,.86,fill);
    float crust=(1.-smoothstep(.009,.072,abs(fill-.824)))*nearField;
    float sweptBed=0., groove=0., track=0., banked=0., furrow=0.;
    float print=traffic*nearField;
    if(print>0. && abs(rut)<.44){
      #ifdef texture2DGradEXT
        vec4 drag=texture2DGradEXT(washField,shear,sx,sy);
      #endif
      // Continuous compression under an intermittent metal lug. The
      // displaced bank rises above loose soil and crumbles on hardpan.
      // Only the fines and crushed stone stretch under a tread. The
      // tide ripples in alpha would turn the lane into parallel ridges.
      furrow=.84*(drag.r-.5)+.14*(drag.g-.502)+.21*grain;
      float cut=abs(rut+.063*furrow)+.039*grain+.035*face;
      float tread=abs(fract((lane.x+.42*rut*sign(crossRoad))/.154+.5)-.5)*.154;
      float lug=1.-smoothstep(.032-aa,.032+aa,tread+.032*furrow);
      float berm=1.-smoothstep(.017,.088+aa,abs(cut-.147)+.061*face);
      print*=.32+.68*smoothstep(.17,.59,crest+.31*littoral+.18*furrow);
      sweptBed=print*(1.-smoothstep(.116,.335,cut));
      groove=1.-smoothstep(.046-aa,.133+aa,cut);
      track=print*groove*(.53+.47*lug);
      banked=print*berm*(.30+.70*stain);
    }
    float drift=clamp(fan+.33*banked*stain,0.,1.)*(1.-.82*track);
    float sand=land*drift;
    float roots=land*nearField*(.82+.18*bank);
    float rubble=roots*clamp(.10+.61*drift+.25*banked+.69*pocket,0.,1.);
    // Only exposed ridges break through. Coherent pockets of humus
    // swallow whole gravel fans, leaving quiet gaps between the outcrops.
    float exposure=smoothstep(.29,.68,crest+.23*littoral+.29*(bank-.5));
    float spill=roots*(1.-sweptBed)*pocket*(.24+.76*exposure);
    vec3 ridge=scree(uv,gx,gy,eyeDir,sun,nearField,spill,vec2(grain,face));
    float mass=spill*max(0.,ridge.x);
    float foot=spill*max(0.,-ridge.x);
    float fissures=roots*(1.-.76*drift)*(.77+.23*pocket);
    float split=bedload.b*fissures;
    float chalk=fissures*(1.-damp)*smoothstep(.04,.26,bedload.b)
                *(1.-smoothstep(.28,.6,bedload.b));
    float ripples=face*drift*pocket;
    float pits=max(0.,-stone)*rubble;
    float teeth=max(0.,stone)*rubble;
    // Compact clay darkens between the stones. Pale broken tips dry
    // first while damp recesses keep a trace of iron-rich mud.
    float clay=clamp(.44*damp+.41*stain+.16*track-.67*stone-.38*face,0.,1.);
    vec3 dust=mix(vec3(.097,.069,.046),vec3(.229,.182,.125),smoothstep(.19,.82,bank+.31*face));
    dust*=mix(vec3(1.),vec3(.34,.28,.25),clay)*(.98+.41*face+.53*grain);
    color*=1.-land*stain*(.18+.14*damp);
    color=mix(color,dust,sand*.94);
    color+=vec3(.077,.065,.042)*chalk;
    color*=1.-.87*split;
    color*=1.-land*track*(.26+.21*stain+.09*outwash);
    color*=1.-land*sweptBed*(.073+.095*stain+.051*outwash-.38*furrow);
    // Dry wheel paths lose the dark fines. The lee side of each ridge
    // keeps the heavier grains and stays dark as the sun crosses the road.
    float powder=land*(1.-damp)*sweptBed*(1.-.87*groove);
    color+=vec3(.013,.009,.005)*powder*(1.+face);
    color+=vec3(.033,.028,.021)*land*crust*(.47+.67*bank);
    color+=vec3(.062,.043,.022)*land*banked*(.26+.74*stain)*(1.-.73*damp);
    color*=1.-1.12*pits;
    color+=vec3(.109,.084,.059)*teeth*(.69+grain);
    height+=land*nearField*(.012*drift+.018*ripples+banked*(.006+.017*stain+.018*furrow)
                           -.023*track*(.27+.69*stain)+.008*sweptBed*furrow);
    height+=.024*teeth-.012*pits-.007*split;
    // Dry tips stay pale above the wet, sheltered mud. Tying albedo and
    // slope to the same height prevents an embossed print at low angles.
    vec3 flint=mix(vec3(.055,.049,.044),vec3(.172,.156,.135),ridge.z);
    color=mix(color,flint*(.72+1.58*mass-.33*damp+.69*grain),min(.91,3.58*mass));
    color*=max(.26,1.-1.32*foot-.56*spill*ridge.y);
    height+=.135*mass-.017*foot;
    // A waterline spans adjacent imprints, even when the bottom is ridged.
    return vec3(sand,print*land*groove,stain*land);
  }
`;
