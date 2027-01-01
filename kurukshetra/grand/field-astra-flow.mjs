// A sheet follows the quadratic centreline of its projectile. Noise travels
// with the ejected material, leaving a cooler fringe around the hot vein.
export const flowFragment = `
  varying vec4 paint;
  varying vec2 q;
  varying float seed;
  uniform float clock;
  void main(){
    float u=q.x, v=q.y;
    float t=clock*1.94;
    vec2 p=vec2(7.1*u-t*3.23,2.13*v)+seed;
    float curl=wisp(p*.61-vec2(.86*t,.21*t));
    float n=wisp(p+2.18*curl);
    float ridges=grain(2.32*p+n*3.41);
    float flame=1.-abs(v+.71*(curl-.5));
    float heat=flame*(.44+.68*n+.22*ridges);
    float edge=smoothstep(.09,.74,heat);
    float thread=smoothstep(.68,.99,heat);
    float halo=1.-v*v;
    float envelope=smoothstep(0.,.13,u)*(1.-smoothstep(.68,1.,u));
    float ice=step(paint.r,paint.b);
    vec3 sparks=mix(vec3(1.,.69,.16),vec3(.48,.84,1.),ice);
    vec3 surge=paint.rgb*(.12+.93*n)+sparks*.86*thread;
    vec3 haze=mix(vec3(.098,.055,.034),paint.rgb*.32,ice);
    vec3 col=mix(haze,surge,edge)+.39*thread*thread;
    gl_FragColor=vec4(col,paint.a*faceClearance()*halo*envelope*(.16+.67*edge+.56*thread));
  }
`;

// One instanced packet contains coherent, independently timed particles.
// The short tangent at the point of emission drives streak direction at any
// frame rate. Gravity pulls both ends of each ribbon along the same arc.
export function sparksGeometry(T) {
  const geo = new T.BufferGeometry();
  const vertices = [],
    noise = [],
    indices = [];
  for (let i = 0; i < 48; i++) {
    const turn = i * 2.399963,
      k = ((i * 17 + 5) % 47) / 47,
      r = Math.sqrt(1 - k * k),
      j = i * 4;
    indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3);
    for (const x of [0, 1])
      for (const y of [-1, 1]) {
        vertices.push(x, y, ((i * 29) % 48) / 48);
        noise.push(Math.sin(turn) * r, k, Math.cos(turn) * r, ((i * 7) % 47) / 47);
      }
  }
  geo.setIndex(indices);
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('randomness', new T.Float32BufferAttribute(noise, 4));
  return geo;
}

export const sparksVertex = `
  attribute vec4 origin, colorFade, velocity, params, randomness;
  varying vec4 paint;
  varying vec2 q;
  uniform float focal;
  void main(){
    float phase=position.z;
    float k=randomness.w;
    float age=(params.x-phase*.099)/(.53+.46*k);
    float u=clamp(age,0.,1.);
    // All four corners share the lifetime fade. Clip only its zero
    // endpoints, before head and tail take different ballistic paths.
    if(u==0.||u==1.){
      gl_Position=vec4(0.,0.,2.,1.);
      return;
    }
    vec3 bias=randomness.xyz;
    float s=sin(params.z),c=cos(params.z);
    bias.xz=mat2(c,s,-s,c)*bias.xz;
    vec3 dir=velocity.xyz*(.56+.46*phase)+bias*velocity.w;
    float t=max(0.,u-(.023+.078*k)*(1.-position.x));
    vec3 p=origin.xyz+dir*t*(1.22-.22*t);
    p.y-=params.y*t*t;
    vec3 tangent=dir*(1.22-.44*t)-vec3(0.,2.*params.y*t,0.);
    vec3 across=normalize(cross(tangent,cameraPosition-p)+vec3(.000001));
    float depth=-(viewMatrix*vec4(p,1.)).z;
    float w=max(origin.w*(.45+.59*phase),depth/focal*.91);
    p+=across*position.y*w*(.48+.52*position.x);
    paint=vec4(mix(colorFade.rgb,vec3(1.,.87,.62),k*k*.42),colorFade.a);
    paint.a*=smoothstep(0.,.046,u)*(1.-smoothstep(.42,1.,u))*(.73+.27*sin(52.*u+91.*phase));
    paint.a*=smoothstep(.25,2.3,depth/max(.0001,w));
    q=position.xy;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;
export const sparksFragment = `
  varying vec4 paint;
  varying vec2 q;
  void main(){
    float fall=1.-abs(q.y);
    gl_FragColor=vec4(paint.rgb+.24*fall,paint.a*faceClearance()*fall*smoothstep(0.,.56,q.x));
  }
`;

// Folding vanes are two-sided curved surfaces. A shared longitudinal
// coordinate runs from the hinge to the sharpened or flowered tip.
export const vaneVertex = `
  attribute vec4 origin,colorFade,params;
  varying vec2 local;
  varying vec4 paint;
  varying float mode;
  varying vec3 world;
  void main(){
    float k=uv.x, s=2.*uv.y-1.;
    float bow=sin(3.14159265*k);
    float angle=params.x;
    mode=params.w;
    float x,y,z;
    if(mode<.5){
      // The two folds follow the arms of the flower while the crown opens.
      float span=params.y;
      x=.17*s*bow;
      y=k*(.64-.36*span)+1.36*k*(1.-k)+(.051-.073*s*s)*bow;
      z=mix(.11,.87*span,k);
    }else{
      float side=params.y;
      x=side*(k*k*.37+.096*s*pow(max(.0,1.-k),.61));
      y=.021*(1.-abs(s))+.043*k+params.z*k;
      z=k;
    }
    world=origin.xyz+origin.w*vec3(cos(angle)*x+sin(angle)*z,y,cos(angle)*z-sin(angle)*x);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    paint=colorFade;
    local=vec2(k,s);
  }
`;
export const vaneFragment = `
  varying vec2 local;
  varying vec4 paint;
  varying float mode;
  varying vec3 world;
  uniform float clock;
  void main(){
    float k=local.x,s=abs(local.y);
    float aa=clamp(fwidth(s),.001,.091);
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    vec3 eye=normalize(cameraPosition-world);
    float spec=pow(abs(dot(n,normalize(eye+vec3(-.47,.71,-.52)))),23.);
    float rim=pow(1.-abs(dot(n,eye)),2.);
    float vein=stroke(s,.031,aa);
    float gilt=stroke(s-.91,.038,aa)+stroke(s-.77,.009,aa);
    float brush=grain(local*vec2(12.,78.));
    float filaments=pow(.5+.5*cos(k*116.-14.*s+1.1*sin(33.*k)),13.);
    float gloss=pow(.5+.5*sin(13.*k-clock*5.31),8.);
    vec3 gold=vec3(1.,.68,.16);
    float level=.17+abs(n.y)*.36+.13*brush;
    vec3 color;
    float a=1.;
    if(mode<.5){
      color=paint.rgb*(level+.21*filaments+.47*gloss+rim*.47)+gold*(.61*vein+.41*gilt)+spec;
      a=.23+.31*s+.32*vein+.22*gloss;
    }else{
      color=mix(vec3(.104,.046,.018),paint.rgb,level)+gold*(vein*.81+gilt)+.13*filaments+.11*gloss+spec+rim*.27;
      color+=vec3(.87,.79,.59)*smoothstep(.84,.99,s);
    }
    gl_FragColor=vec4(color,a*paint.a);
  }
`;
