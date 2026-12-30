import { edge } from '../mission/territory.mjs';

// Shared by the tidal basin, regional ground and the raised city quay.
// Leave theater and hangar shaders free of campaign samplers.
export function territorySurface(shader, territory) {
  if (!territory) return '';
  Object.assign(shader.uniforms, territory.uniforms);
  return surface;
}

const surface = `

#define HAS_DOMAIN
uniform sampler2D domainMap;
uniform vec3 thirdBase;
uniform vec2 domainUV;
uniform float domainTime;
float alloyRoughness;
float domainSeal;

vec2 domainHash(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.xx+q.yz)*q.zy);
}

// At the Fold's edge the underlying rock and sand refract through the
// moving planes. Keep surveyed world positions untouched for shore and AO.
vec2 refractBed(vec2 p, vec4 territory){
  float cover=max(aprons[0].z>1.5 ? territory.r:0.,aprons[1].z>1.5 ? territory.g:0.);
  if(thirdBase.z>1.5) cover=max(cover,territory.b);
  if(cover<.035) return vec2(0.);
  vec2 v=vec2(.77*p.x+.64*p.y,.64*p.x-.77*p.y);
  return .067*smoothstep(.035,.22,cover)*sin(3.4*v+cover*27.-domainTime*.76);
}

void settlement(vec2 p, vec4 field, float grain, float aa, float wet, float roadbed,
    inout vec3 color, inout vec3 glow, inout float rise, inout float alloy) {
  domainSeal=0.;
  alloyRoughness=.54;
  bool home=field.r>=field.g;
  float depth=max(field.r,field.g);
  float second=min(field.r,field.g);
  bool triple=thirdBase.z>=0.;
  bool third=triple && field.b>depth;
  if(triple){
    second=max(second,min(depth,field.b));
    depth=max(depth,field.b);
  }
  if(depth<.008) return;
  vec3 capital=third ? thirdBase:(home ? aprons[0]:aprons[1]);
  float id=capital.z;
  float conduit=(home && !triple) ? field.b:field.a;
  float detail=1.-smoothstep(.036,.11,aa);
  float age=domainTime;
  const float tiles=${(255 / edge).toFixed(6)};
  float inside=depth*tiles-1.;
  vec2 v=p-capital.xy;
  vec3 body, emission=vec3(0.);
  float relief, metal, alpha;
  float dust=clamp(grain,0.,1.)-.5;
  float path=1.-smoothstep(.09,.54,1.-conduit);
  if(id>1.5){
    // Layers of cut obsidian buckle along an inward spiral. The layer
    // underneath breaks into spectral bands at the lips of the fractures.
    float curl=inside*.71+.12*sin(.46*age+inside*2.);
    vec2 q=mat2(.866,.5,-.5,.866)*v;
    q+=.18*sin(q.yx*1.41+curl)+vec2(curl*.29,-curl*.47);
    float band=inside+.20*sin(q.y*3.4)+.08*sin(q.x*4.2);
    vec3 face=vec3(.58*q.x+q.y,.58*q.x-q.y,1.16*q.x)*.78;
    vec3 edge=abs(fract(face)-.5);
    float joint=min(min(edge.x,edge.y),edge.z);
    vec2 cut=domainHash(floor(face.xy)+floor(face.z)*.33);
    float stepLine=course(band+.15,1.27);
    float fault=seamWidth(stepLine,.023,aa);
    float leaf=seamWidth(joint,.018,aa);
    float glint=clamp(.48+.47*sin(dot(q,vec2(.7,.32))+inside*3.+6.28*cut.x),0.,1.);
    vec3 spectrum=.5+.5*cos(vec3(1.4,2.8,4.6)+q.x*1.1-q.y+band*5.+.46*age);
    float ridge=exp(-13.*stepLine);
    float split=seamWidth(stepLine-.092,.022,aa);
    body=mix(vec3(.012,.009,.039),vec3(.079,.072,.15),glint)*(.56+.58*cut.y+.5*dust);
    body+=vec3(.101,.095,.165)*seamWidth(joint,.098,aa)*glint;
    body*=1.-.94*leaf;
    body+=ridge*(vec3(.084,.071,.15)+spectrum*.22);
    float star=pow(domainHash(floor(q*9.)).y,29.)*seamWidth(length(fract(q*9.)-.5),.155,aa*6.);
    float ray=seamWidth(conduit-.68,.047,aa)*smoothstep(.0,.6,inside);
    emission=vec3(.49,.31,.98)*(.13*ridge+.26*fault)+spectrum*(.16*split+.09*ridge);
    emission+=vec3(1.,.56,.135)*(.31*ray+.17*leaf*cut.y+.57*star)*detail;
    body+=vec3(.051,.034,.19)*path;
    relief=.05*glint+.074*ridge-.032*leaf-.04*fault;
    metal=.63;
    alloyRoughness=.27+.22*cut.y;
    alpha=smoothstep(-.39,.23,band+.12*dust);
  }else if(id>.5){
    // Distorted cells split into stringy fibres, then into blood vessels
    // and exposed capillaries on the growing edge of the colony.
    vec2 q=v+.27*sin(v.yx*2.1)+.096*sin(v.yx*5.3+.62*v);
    q+=.048*sin(8.*q.yx+1.3*q)+.067*dust;
    vec2 g=q*1.46;
    vec2 cell=floor(g), f=fract(g);
    float near1=4.,near2=4.;
    for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){
      vec2 o=vec2(float(i),float(j));
      vec2 delta=o+.16+.68*domainHash(cell+o)-f;
      float ds=dot(delta,delta);
      near2=min(near2,max(near1,ds));
      near1=min(near1,ds);
    }
    float vein=sqrt(near2)-sqrt(near1);
    float filaments=exp(-9.*vein);
    float spine=exp(-3.1*vein);
    float root=abs(conduit-.66+.16*sin(q.x*3.+q.y*4.)+.09*dust);
    float trace=exp(-10.*root)*smoothstep(.07,.45,conduit);
    float wave=.5+.5*sin(2.6*age+inside*4.+.87*q.x-.26*q.y);
    float pulse=wave*wave*wave;
    float curl=sin(q.x*7.5-4.*q.y+sin(q.y*9.));
    float strands=.5+.5*sin(31.*q.x+16.*q.y+13.*vein);
    float thread=seamWidth(vein-.113,.016,aa*2.);
    float pustule=1.-smoothstep(.006,.027,near1);
    float wall=inside+.9*spine+.23*curl+.34*dust-.62;
    body=mix(vec3(.029,.003,.008),vec3(.173,.023,.021),spine);
    body*=.78+.15*curl+.97*dust+.18*strands;
    body+=vec3(.19,.049,.018)*trace+vec3(.079,.027,.019)*thread;
    body+=vec3(.18,.041,.012)*pustule;
    body*=1.-.55*filaments;
    emission=vec3(.8,.061,.009)*((.026+.22*pulse)*filaments+.24*trace+.13*pustule);
    emission+=vec3(.39,.075,.019)*filaments*(1.-smoothstep(.13,.67,wall));
    relief=.056*spine-.037*filaments+.061*trace+.046*pustule+.009*strands+.02*dust;
    metal=.034;
    alloyRoughness=.39-.13*spine-.067*trace;
    alpha=smoothstep(-.36,.24,wall);
  }else{
    // Deck plates are installed in courses. The edge is stepped back
    // into the bank, exposing slotted drains and warning paint.
    vec2 q=p/.91;
    vec2 tile=floor(q), c=abs(fract(q)-.5);
    vec2 h=domainHash(tile);
    float bound=max(max(c.x,c.y),.5*(c.x+c.y+.088));
    float seam=seamWidth(.5-bound,.021,aa);
    float lip=seamWidth(.447-bound,.013,aa);
    float bolt=seamWidth(length(c-.395),.03,aa);
    vec2 cut=h.x>.5 ? c:c.yx;
    float inset=seamWidth(cut.x,.31,aa)*seamWidth(cut.y,.18,aa)*step(.65,h.y);
    float vent=seamWidth(course(cut.x,.084),.025,aa);
    float gutter=min(course(p.x,2.73),course(p.y,2.73));
    float channel=seamWidth(gutter,.095,aa);
    float k=1.-smoothstep(.2,.24,abs(conduit-.55));
    float edge=inside+dot(fract(q)-.5,vec2(.24,.175))+.36*h.y-.28;
    float zone=max(k,1.-smoothstep(.17,.56,abs(edge)));
    float paint=seamWidth(cut.y-.36,.057,aa)*zone;
    float stripe=step(.48,fract((q.x+q.y)*4.));
    float light=seamWidth(gutter-.129,.017,aa)*(1.-smoothstep(.13,.18,cut.x));
    float lamp=seamWidth(bound-.386,.027,aa)*step(.83,h.x)*step(cut.x,.19);
    body=mix(vec3(.045,.057,.067),vec3(.148,.154,.157),h.x)*(.89+.69*dust);
    body*=1.-.88*seam-.09*bolt;
    body*=1.-.51*channel;
    body*=1.-inset*(.64+.29*vent);
    body+=vec3(.103,.104,.104)*(lip+.96*bolt)*detail;
    body=mix(body,mix(vec3(.021,.019,.016),vec3(.77,.364,.051),stripe),paint*.99);
    body*=1.-.51*path;
    emission=vec3(1.,.37,.042)*(.69*light+.99*lamp+.33*paint*stripe);
    emission+=vec3(.88,.32,.058)*seamWidth(conduit-.7,.038,aa)*.67;
    relief=.017*h.y-.032*seam-.026*channel-.013*inset+.011*lip+.019*bolt;
    metal=.57+.17*channel;
    alloyRoughness=.51+.14*h.y-.15*lip;
    alpha=smoothstep(-.21,.21,edge);
  }
  alpha*=1.-.26*roadbed;
  // Let the tide show through the fringe, with intact reflections beyond it.
  alpha*=1.-wet*(.18+.56*(1.-smoothstep(-.3,1.1,inside)));
  // The closed gold contour is the no-bonus zone. A moving fault
  // traces the meeting line without obscuring units or aiming rings.
  float clash=second*tiles-1.;
  if(clash>-.22){
    float contested=smoothstep(-aa,aa+.001,clash);
    float boundary=seamWidth(clash,.046,aa);
    float line=(depth-second)*tiles*.5;
    float fault=contested*(1.-smoothstep(.012,.052+aa,line));
    float flare=.5+.5*cos(6.1*(p.x+p.y)-age*3.);
    float stripe=step(.54,fract(.94*(p.x+p.y)));
    body=mix(body,vec3(.044,.028,.034),contested*(.37+.23*stripe));
    emission*=1.-.52*contested;
    emission+=vec3(1.,.51,.075)*(boundary*(.95+.32*stripe)+fault*.72);
    emission+=vec3(1.,.76,.34)*fault*flare;
    alpha=max(alpha,max(contested,boundary));
  }
  domainSeal=alpha;
  color=mix(color,body,alpha);
  glow=mix(glow,emission*(.64+.36*detail),alpha);
  rise=mix(rise,relief*detail,alpha);
  alloy=mix(alloy,metal,alpha);
}

`;
