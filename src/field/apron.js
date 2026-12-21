// Both campaign terrain shaders and the separate quay skin share one surveyed
// footprint. Only the hard surface changes. Shore masks, grade and contact stay put.
export function baseAprons(route, factions) {
  const T = globalThis.THREE;
  return [0, 1].map((side) => {
    const d = side * route.length;
    return new T.Vector3(route.x + d * route.dx, route.z + d * route.dz, factions?.[side] ?? -1);
  });
}

export function apronOwner(aprons, x, z) {
  const base = aprons?.find((base) => Math.hypot(x - base.x, z - base.y) <= 9);
  return base?.z >= 0 ? base.z : undefined;
}

export const apronSurface = `
  uniform vec3 aprons[2];
  float seamWidth(float distanceToLine, float width, float aa) {
    return 1.-smoothstep(width-aa,width+aa,abs(distanceToLine));
  }
  float course(float x, float pitch) {
    return abs(fract(x/pitch+.5)-.5)*pitch;
  }
  void layApron(vec2 p, float hard, float grain, float aa,
      inout vec3 color, inout vec3 glow, inout float relief, inout float metal) {
    if(hard<=.001) return;
    vec2 a=p-aprons[0].xy, b=p-aprons[1].xy;
    bool home=dot(a,a)<dot(b,b);
    vec2 d=home?a:b;
    float id=home?aprons[0].z:aprons[1].z;
    if(id<0. || dot(d,d)>121.) return;
    float radius=length(d);
    float opacity=hard*(1.-smoothstep(7.25,10.8,radius+.25*grain));
    vec2 q=mat2(.707107,.707107,-.707107,.707107)*d;
    float x=abs(q.x), y=abs(q.y);
    float k=.82+.38*grain;
    float sharp=1.-smoothstep(.055,.16,aa);
    vec3 base,lit;
    float rise,alloy;
    if(id>1.5) {
      // Nested obsidian vanes. Pale facets split along a diagonal gold cleft.
      float v=y+.58*x;
      float h=course(v,1.58);
      float j=course(y-.58*x,1.58);
      float cut=seamWidth(min(h,j),.023,aa);
      float vein=seamWidth(h-.091,.018,aa)*smoothstep(.15,.32,j);
      float blade=seamWidth(j,.13,aa)*smoothstep(.03,.41,h);
      float compass=seamWidth(radius-2.39,.032,aa)+.38*seamWidth(radius-2.49,.013,aa);
      float shade=fract(floor(v/1.58)*.713+floor((y-.58*x)/1.58)*.383);
      base=mix(vec3(.021,.023,.044),vec3(.109,.097,.154),shade)*k;
      base=mix(base,vec3(.38,.36,.49)*k,blade*.75);
      base*=1.-.87*cut;
      base+=vec3(.52,.28,.077)*(vein+compass)*sharp;
      lit=(vec3(.47,.22,.053)*vein+vec3(.65,.43,.21)*compass)*sharp;
      rise=.023*blade-.032*cut+.008*vein;
      alloy=.61;
    } else if(id>.5) {
      // Overlapping maroon scutes and amber capillaries follow the approach.
      float bend=.27*sin(3.1*y+1.3*x)+.14*sin(6.7*x-2.5*y)+.17*(grain-.5);
      float ribs=course(x+.15*y*y/(1.+.19*y)+.65*bend,.96);
      float ridge=exp(-10.*ribs);
      float marrow=abs(y-.19-.52*bend);
      float artery=seamWidth(marrow,.036,aa);
      float spine=seamWidth(marrow-.12,.063,aa);
      float forks=seamWidth(ribs-.147,.015,aa)*(1.-smoothstep(.14,1.4,y));
      base=mix(vec3(.062,.012,.022),vec3(.235,.053,.041),.87*ridge+.13*k)*k;
      float skin=sin(16.*x-7.*y+4.*bend)*sin(22.*y+7.*bend);
      base*=.69+.36*grain+.12*skin;
      base=mix(base,vec3(.245,.096,.064),.43*spine+.19*ridge);
      base*=1.-.52*seamWidth(ribs,.035,aa);
      lit=vec3(.66,.077,.024)*(.83*artery+.65*forks)*sharp;
      rise=.008*skin+.066*ridge+.03*spine-.02*artery;
      alloy=.075;
    } else {
      // Recessed iron tracks with amber service strips and cast teeth.
      float rail=abs(y-.61);
      float joint=course(x,1.28);
      float plate=seamWidth(rail,.125,aa);
      float teeth=seamWidth(course(x+.52*y,.32),.076,aa)*plate;
      float run=seamWidth(rail-.16,.021,aa)*smoothstep(.12,.24,joint);
      base=color*vec3(.65,.67,.69)*(1.-.66*plate-.44*seamWidth(joint,.02,aa));
      base+=vec3(.42,.189,.039)*teeth*k*sharp;
      lit=glow*.56+vec3(.82,.26,.035)*run*sharp;
      rise=relief*.58-.025*plate+.018*teeth;
      alloy=.48;
    }
    color=mix(color,base,opacity);
    glow=mix(glow,lit,opacity);
    relief=mix(relief,rise*sharp,opacity);
    metal=mix(metal,alloy,opacity);
  }
`;
