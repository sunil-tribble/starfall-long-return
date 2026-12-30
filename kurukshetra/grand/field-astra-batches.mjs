import {
  flowFragment,
  sparksGeometry,
  sparksVertex,
  sparksFragment,
  vaneVertex,
  vaneFragment,
} from './field-astra-flow.mjs';
import { clipGeometry, skinShader } from './field-palette.mjs';
// The grand field can contain several overlapping casts. These streams
// are shared across both armies. No hero owns a per-particle scene graph.
const T = globalThis.THREE;

// Suppress foreground glints that cross the eyes in a close portrait.
// The field and Cinema composite use the same physical-pixel viewport.
const portraitFade = `
  uniform vec3 portrait;
  float faceClearance(){
    if(portrait.z<=0.)return 1.;
    float r=length(gl_FragCoord.xy-portrait.xy)/portrait.z;
    return .043+.957*smoothstep(.47,1.,r);
  }
`;

class Layer {
  constructor(scene, uniforms, source, capacity, attributes, vertex, fragment, order, additive) {
    const geometry = new T.InstancedBufferGeometry();
    geometry.index = source.index;
    geometry.attributes = { ...source.attributes };
    const stride = attributes.length * 4;
    const rows = new T.InstancedInterleavedBuffer(new Float32Array(stride * capacity), stride);
    rows.setUsage(T.DynamicDrawUsage);
    attributes.forEach((name, i) => {
      geometry.setAttribute(name, new T.InterleavedBufferAttribute(rows, 4, i * 4));
    });
    const material = new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: portraitFade + fragment,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
    });
    material.extensions.derivatives = fragment.includes('fwidth(');
    const mesh = new T.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    geometry.instanceCount = 0;
    scene.add(mesh);
    this.mesh = mesh;
    this.rows = rows;
    this.cursor = 0;
  }
  submit() {
    const { mesh, rows, cursor } = this;
    mesh.visible = cursor !== 0;
    if (cursor) {
      mesh.geometry.instanceCount = cursor / rows.stride;
      rows.updateRange.count = cursor;
      rows.needsUpdate = true;
    }
    this.cursor = 0;
  }
}

const noise = `
  float hash(vec2 p){
    vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float grain(vec2 p){
    vec2 d=floor(p), t=fract(p);
    t=t*t*(3.-2.*t);
    return mix(mix(hash(d),hash(d+vec2(1.,0.)),t.x),
               mix(hash(d+vec2(0.,1.)),hash(d+1.),t.x),t.y);
  }
  float wisp(vec2 p){
    mat2 m=mat2(1.72,1.23,-1.23,1.72);
    return .53*grain(p)+.31*grain(m*p)+.16*grain(m*m*p);
  }
  float stroke(float dist, float thickness, float aa) {
    return 1.-smoothstep(thickness,thickness+aa,abs(dist));
  }
`;

const lineVertex = `
  attribute vec4 startPoint, endPoint, colorFade, bend;
  uniform float focal;
  varying vec4 paint;
  varying vec2 q;
  varying float seed;
  void main(){
    float u=uv.x;
    vec3 a=startPoint.xyz, b=endPoint.xyz;
    vec3 p=mix(a,b,u)+bend.xyz*(4.*u*(1.-u));
    vec3 axis=b-a+bend.xyz*(4.-8.*u);
    vec3 across=normalize(cross(axis,cameraPosition-p)+vec3(.000001));
    float r=mix(startPoint.w,endPoint.w,u);
    float depth=-(viewMatrix*vec4(p,1.)).z;
    float stepWidth=max(depth*.001,depth/focal*1.16);
    p+=across*(2.*uv.y-1.)*max(r,stepWidth);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    paint=colorFade;
    paint.a*=smoothstep(.31,2.31,depth/max(.01,r));
    seed=bend.w;
    q=vec2(u,uv.y*2.-1.);
  }
`;

const lineFragment = `
  uniform float clock;
  varying vec4 paint;
  varying vec2 q;
  varying float seed;
  void main(){
    float u=q.x, v=abs(q.y);
    float drift=sin((u*15.+seed-clock*3.5)*3.14159)*.12+.83;
    float core=1.-smoothstep(.015,.18,v);
    float glow=(1.-v)*(1.-v);
    float caps=smoothstep(0.,.042,min(u,1.-u));
    gl_FragColor=vec4(paint.rgb*drift+core*.71,paint.a*faceClearance()*caps*(glow*.72+core*.42));
  }
`;

// A single billboard stream carries atmospheric dust. The additive stream
// handles sparks and flares independently so smoke can darken a daylight sky.
const spriteVertex = `
  attribute vec4 origin, colorFade, shape;
  uniform float focal;
  varying vec2 q;
  varying vec4 paint;
  varying vec2 detail;
  void main(){
    q=uv*2.-1.;
    float s=sin(shape.x),c=cos(shape.x);
    vec4 p=viewMatrix*vec4(origin.xyz,1.);
    float rad=max(origin.w,-p.z*1.35/focal);
    p.xy+=(mat2(c,s,-s,c)*vec2(q.x,q.y*shape.y))*rad;
    gl_Position=projectionMatrix*p;
    paint=colorFade;
    paint.a*=smoothstep(.27,1.41,-p.z/max(.01,origin.w));
    detail=shape.zw;
  }
`;

const glowFragment = `
  varying vec2 q;
  varying vec4 paint;
  varying vec2 detail;
  void main(){
    float r=length(q);
    if(r>1.)discard;
    float f=1.-r;
    float core=exp(-15.*r);
    float streak=detail.x*pow(max(0.,1.-abs(q.y)),50.)*f*f;
    gl_FragColor=vec4(paint.rgb+core*.83,paint.a*faceClearance()*(core+f*f*f*.63+streak));
  }
`;

const dustFragment =
  noise +
  `
  varying vec2 q;
  varying vec4 paint;
  varying vec2 detail;
  void main() {
    float r=length(q);
    if(r>1.) discard;
    vec2 p=q*3.19+detail.y;
    float soot=wisp(p+1.12*grain(p*1.36));
    float a=1.-smoothstep(.04,.94,r+(.55-soot)*.54);
    gl_FragColor=vec4(paint.rgb*(1.37+.33*q.y-.78*soot),paint.a*faceClearance()*a*(.53+.65*soot));
  }
`;

function fracturedStone(detail = 0) {
  const geo = new T.IcosahedronGeometry(1, detail);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const cut = detail
      ? 0.86 + 0.15 * Math.sin(2 * x + 7 * y + 3 * z) + 0.07 * Math.cos(15 * z - 13 * x + 8 * y)
      : 0.8 + 0.24 * Math.sin(67 * x + 27 * y - 41 * z);
    p.setXYZ(i, (x + 0.24 * z) * cut, y * 0.82 * cut, z > 0 ? z * cut : z);
  }
  geo.computeVertexNormals();
  return geo;
}

function arrowhead() {
  // Profile in local +Z. A sharpened diamond, four barbs, bronze shaft
  // and split fletching remain legible when the camera overtakes a salvo.
  const geo = new T.BufferGeometry(),
    points = [];
  const face = (a, b, c) => points.push(...a, ...b, ...c);
  const ring = (i, r, z) => [Math.cos((i * Math.PI) / 2) * r, Math.sin((i * Math.PI) / 2) * r, z];
  for (let i = 0; i < 4; i++) {
    const a = ring(i, 0.077, -0.138),
      b = ring(i + 1, 0.077, -0.138);
    face(a, b, [0, 0, 0]);
    face(b, a, [0, 0, -0.106]);
    face(ring(i, 0.011, -0.952), ring(i + 1, 0.011, -0.952), ring(i, 0.011, -0.14));
    face(ring(i + 1, 0.011, -0.952), ring(i + 1, 0.011, -0.14), ring(i, 0.011, -0.14));
    face(ring(i, 0, -0.693), ring(i, 0.061, -1), ring(i, 0, -0.938));
    face(ring(i, 0, -0.693), ring(i, 0.05, -0.847), ring(i, 0.061, -1));
    face(ring(i, 0, -0.111), ring(i, 0.092, -0.183), ring(i, 0.039, -0.134));
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.computeVertexNormals();
  return geo;
}

// The camera can travel alongside this arrow. The point is local +Z,
// so its world position always coincides with the ballistic solution.
function castSteel(saber = false) {
  const g = new T.BufferGeometry(),
    pos = [],
    pigments = [];
  const bronze = [0.82, 0.438, 0.117, 0],
    steel = [0.81, 0.864, 0.93, 0],
    dark = [0.071, 0.039, 0.021, 0];
  const lacquer = [0.12, 0.092, 0.071, 0.27],
    enameled = [0.49, 0.71, 1, 0.89];
  const tri = (a, b, c, finish) => {
    pos.push(...a, ...b, ...c);
    pigments.push(...finish, ...finish, ...finish);
  };
  const ring = (i, r, z, n = 10) => [Math.cos((i * 6.2831853) / n) * r, Math.sin((i * 6.2831853) / n) * r, z];
  const sleeve = (z0, z1, r0, r1, finish) => {
    for (let i = 0; i < 10; i++) {
      const a = ring(i, r0, z0),
        b = ring(i + 1, r0, z0);
      const c = ring(i, r1, z1),
        d = ring(i + 1, r1, z1);
      tri(a, b, c, finish);
      if (r1) tri(c, b, d, finish);
    }
  };
  if (saber) {
    // The fuller, edge bevels and ridge follow the blade's shallow curve.
    const profile = [
      [0, 0.0023],
      [0.58, 0.019],
      [0.69, 0.022],
      [1, 0.0028],
      [1, -0.0028],
      [0.69, -0.022],
      [0.58, -0.019],
      [0, -0.0023],
    ];
    const stations = [
      [0, 0],
      [-0.052, 0.058],
      [-0.146, 0.083],
      [-0.37, 0.079],
      [-0.66, 0.071],
      [-0.89, 0.082],
      [-0.981, 0.103],
    ];
    for (const side of [-1, 1]) {
      for (let i = 1; i < stations.length; i++) {
        const at = (n, j) => {
          const [z, w] = stations[n],
            [x, y] = profile[j];
          return [x * w * side + 0.153 * z * (1 + z), y, z];
        };
        for (let j = 0; j < profile.length - 1; j++) {
          const a = at(i - 1, j),
            b = at(i, j),
            c = at(i, j + 1),
            d = at(i - 1, j + 1);
          const finish = j === 0 || j === 6 ? lacquer : j === 1 || j === 5 ? bronze : steel;
          tri(a, b, c, finish);
          tri(c, d, a, finish);
        }
      }
      for (let i = 0; i < 10; i++) {
        const at = (n, k) => {
          const t = n / 10;
          const a = (k * 6.2831853) / 8;
          return [
            side * 0.246 * t,
            Math.cos(a) * 0.046 * (1 - 0.64 * t),
            -0.98 + 0.083 * t * t + Math.sin(a) * 0.049 * (1 - 0.64 * t),
          ];
        };
        for (let j = 0; j < 8; j++) {
          tri(at(i, j), at(i, j + 1), at(i + 1, j), bronze);
          tri(at(i + 1, j), at(i, j + 1), at(i + 1, j + 1), i > 7 ? enameled : bronze);
        }
      }
    }
    sleeve(-1.024, -0.956, 0.041, 0.063, bronze);
    sleeve(-1.22, -1.024, 0.022, 0.027, dark);
    for (let i = 0; i < 8; i++) sleeve(-1.22 + i * 0.023, -1.214 + i * 0.023, 0.028, 0.028, bronze);
    sleeve(-1.26, -1.22, 0.049, 0.049, bronze);
    sleeve(-1.32, -1.26, 0.003, 0.049, enameled);
  } else {
    sleeve(-0.987, -0.091, 0.008, 0.0071, lacquer);
    sleeve(-1, -0.982, 0.0061, 0.0092, bronze);
    sleeve(-0.982, -0.966, 0.0092, 0.0086, dark);
    for (const z of [-0.96, -0.94, -0.747, -0.736, -0.171, -0.163, -0.156]) {
      sleeve(z, z + 0.004, 0.0093, 0.0093, bronze);
    }
    sleeve(-0.136, -0.109, 0.009, 0.014, enameled);
    sleeve(-0.109, -0.076, 0.014, 0.009, bronze);
    sleeve(-0.076, 0, 0.009, 0, steel);
    for (let i = 0; i < 4; i++) {
      const point = [0, 0, 0],
        edge = ring(i, 0.038, -0.107, 4);
      const spur = ring(i, 0.014, -0.079, 4),
        jewel = ring(i, 0.018, -0.067, 4);
      for (const sign of [-1, 1]) {
        const keel = ring(i + sign, 0.011, -0.084, 4);
        tri(edge, point, jewel, steel);
        tri(jewel, point, keel, enameled);
        tri(jewel, keel, spur, bronze);
        tri(jewel, spur, edge, bronze);
      }
      // Slight helical camber and individually cut vane tips.
      for (let j = 0; j < 14; j++) {
        const vane = (u, r) => ring(i + u * 0.128, r, -0.955 + 0.19 * u, 4);
        const f = j / 14,
          t = (j + 1) / 14,
          r = 0.039 * (1 - f * f) + 0.006;
        const a = vane(f, 0.007),
          b = vane(t, 0.007),
          c = vane(f - 0.074, r);
        tri(a, b, c, enameled);
        tri(b, vane(t - 0.079, r - 0.003), c, j % 4 ? steel : bronze);
      }
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('pigment', new T.Float32BufferAttribute(pigments, 4));
  g.computeVertexNormals();
  return g;
}

const solidVertex = `
  attribute vec4 origin, axis, colorFade;
  #ifdef VOLCANIC
  varying vec3 stone;
  #endif
  #ifdef FLETCHED
  attribute vec4 pigment;
  #endif
  varying vec4 paint;
  varying vec3 n;
  void main(){
    vec3 forward=normalize(axis.xyz);
    #ifdef SABER
    vec3 guide=vec3(0.,1.,0.);
    #else
    vec3 guide=abs(forward.y)>.96?vec3(0.,0.,1.):vec3(0.,1.,0.);
    #endif
    vec3 side=normalize(cross(guide,forward));
    mat3 basis=mat3(side,cross(forward,side),forward);
    vec3 scale=vec3(axis.w,axis.w,1.);
    vec3 p=origin.xyz+basis*(position*scale)*origin.w;
    n=normalize(basis*(normal/scale));
    #ifdef VOLCANIC
    stone=position;
    #endif
    paint=colorFade;
    #ifdef FLETCHED
    vec3 v=normalize(cameraPosition-p);
    vec3 key=normalize(vec3(-.61,.77,-.31));
    float spec=pow(abs(dot(n,normalize(v+key))),29.);
    paint.rgb=mix(pigment.rgb,colorFade.rgb,pigment.w)+vec3(.98,.82,.53)*spec;
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;
const solidFragment = `
  varying vec4 paint;
  varying vec3 n;
  void main(){
    float k=dot(normalize(n),normalize(vec3(-.61,.77,-.31)));
    float light=.39+.75*abs(k)+.42*max(k,0.);
    gl_FragColor=vec4(paint.rgb*light+max(0.,light-1.)*.17,paint.a);
  }
`;

const cragFragment =
  noise +
  `
  varying vec4 paint;
  varying vec3 n,stone;
  void main(){
    vec2 q=stone.xy+stone.z*vec2(.47,-.72);
    float detail=wisp(q*18.);
    float seam=wisp(q*2.47+.19*detail);
    float heat=exp(-81.*abs(seam-.53));
    float shade=max(.0,dot(normalize(n),normalize(vec3(-.48,.69,-.43))));
    vec3 basalt=vec3(.071,.048,.068)*(.41+1.42*shade)*(.41+detail);
    vec3 lava=(paint.rgb*1.26+vec3(.26,.11,.75))*heat;
    gl_FragColor=vec4(basalt+lava+paint.rgb*.17*seam,paint.a);
  }
`;

// Faint outlines run over the surveyed ground. Only the near surface is
// biased forward, never the aerial parts of the weapon or shield.
const sealVertex = `
  attribute vec4 origin, colorFade, params;
  varying vec2 q;
  varying vec4 paint, dial;
  void main() {
    q=uv*2.-1.;
    vec3 p=position*origin.w;
    if(params.w>3.5) {
      float a=params.x;
      float curve=dot(q,q)*origin.w*.236;
      p=origin.xyz+vec3(cos(a)*p.x+sin(a)*curve,p.y,-sin(a)*p.x+cos(a)*curve);
    } else if(params.w>2.5) {
      float a=params.x;
      q=vec2(q.x*params.y,(q.y+1.)*.5*origin.w);
      p=origin.xyz+vec3(mat2(cos(a),-sin(a),sin(a),cos(a))*q,0.).xzy;
      p.y=surfaceHeight(p.xz)+.067;
    } else if(params.w<.5) {
      p=origin.xyz+vec3(p.x,0.,p.y);
      p.y=surfaceHeight(p.xz)+.053;
    } else {
      p=origin.xyz+vec3(p.x,0.,p.y);
    }
    vec4 eye=viewMatrix*vec4(p,1.);
    if(params.w>.5&&params.w<1.5)
      eye=viewMatrix*vec4(origin.xyz,1.)+vec4(position.xy*origin.w,0.,0.);
    gl_Position=projectionMatrix*eye;
    if(params.w<.5||(params.w>2.5&&params.w<3.5)){
      float lift=min(.048*origin.w,min(params.w>2.5?.45:2.,max(0.,gl_Position.w*.12)));
      gl_Position.z+=projectionMatrix[3][2]*lift/max(.03,gl_Position.w-lift);
    }
    paint=colorFade;
    dial=params;
  }
`;
const sealFragment =
  noise +
  `
  uniform float clock;
  varying vec2 q;
  varying vec4 paint, dial;
  void main(){
    if(dial.w>2.5&&dial.w<3.5) {
      float center=1.33*sin(q.y*.63)+1.03*sin(q.y*1.24+.31);
      float rough=wisp(q*.89);
      float edge=abs(q.x-center+rough*2.4-1.2)-(.72+rough*2.41);
      float vein=exp(-3.9*abs(edge));
      float cracks=pow(abs(sin(rough*8.+q.y)),18.);
      vec3 stone=paint.rgb*(.35+rough);
      vec3 lava=vec3(1.,.19,.012)*(vein+cracks*.68)*(1.48-.81*rough);
      float fog=1.-smoothstep(.23,4.,edge+2.61*rough-.83);
      gl_FragColor=vec4(stone+lava,paint.a*fog);
      return;
    }
    float r=length(q);
    if(r>1.) discard;
    float aa=clamp(fwidth(r)*.84,.001,.053);
    float a=atan(q.y,q.x+.000001)+dial.x;
    float n=dial.y;
    if(dial.w<.5) {
      // Dust lifted from the footprint picks up grazing light. A broken
      // rim follows the exact hit radius even on an uneven battlefield.
      vec2 tangent=q/max(.002,r);
      float plume=wisp(q*9.1-tangent*clock*.62);
      float grit=grain(q*61.+plume);
      float heat=plume+.49*(grit-.5);
      float lip=abs(r-.93+.032*(heat-.5));
      float ridge=exp(-lip*49.)*smoothstep(.29,.64,heat);
      float shine=exp(-lip*12.)*(.13+.62*heat);
      float fronts=exp(-12.*abs(r-dial.z*.93+.11*(plume-.5)))*step(.001,dial.z);
      float rays=grain(tangent*21.+cos(clock*.71))*grain(tangent*53.+sin(clock*.64));
      float creases=pow(max(0.,cos(a*n+plume*3.)),7.)*step(3.,n)*.43;
      float inner=(.12+creases+.46*rays)*smoothstep(.25,.88,r);
      float sparks=pow(smoothstep(.58,.97,heat),4.)*(ridge+fronts);
      vec3 tint=paint.rgb;
      vec3 glow=tint*(.08+shine+1.11*fronts+inner)+vec3(1.,.77,.37)*(.68*ridge+sparks);
      float alpha=min(1.,ridge+.48*shine+fronts*.68+inner*(.29+.5*plume));
      gl_FragColor=vec4(glow,alpha*paint.a*(1.-smoothstep(.94,1.,r)));
      return;
    }
    float edge=abs(r-.93);
    float halo=exp(-25.*edge);
    float edgeLine=stroke(edge,.005,aa)+.61*stroke(r-.891,.002,aa);
    float teeth=stroke(r-.85,.016,aa)*smoothstep(.65,.9,cos(a*n*4.));
    float ribs=stroke(sin(n*a)*r,.003,aa)*smoothstep(.746,.802,r)*(1.-smoothstep(.94,.967,r));
    float shape=.651+.142*cos(a*n);
    float lotus=stroke(r-shape,.003,aa)+stroke(r-1.302+shape,.003,aa);
    float inner=stroke(r-.477,.005,aa);
    float filigree=(lotus*.57+inner*.8+teeth*.83+ribs*.64)*step(3.,n);
    float pulse=exp(-17.*abs(r-dial.z*.925))*step(.001,dial.z);
    float mist=.066*(1.-smoothstep(.66,.93,r));
    vec3 tint=paint.rgb;
    float ink=min(1.,edgeLine+filigree+.31*halo);
    if(dial.w<2.5){
      // The light above a weapon is cut into engraved, hammered leaves.
      float bend=sin(a*max(6.,n));
      float leaf=r+.11*abs(bend);
      float chisel=stroke(leaf-.96,.007,aa)*smoothstep(.08,.41,abs(bend));
      float light=grain(q*21.+dial.x*.53);
      float flare=pow(max(0.,cos(a*3.+clock*1.8)),7.);
      float ray=grain(q/max(.004,r)*37.)*smoothstep(.46,.89,r);
      float foil=chisel+lotus*.48+teeth*.37+inner*.12;
      ink=min(1.,(.38+light+.39*flare)*(foil+.33*ribs)+(.15+.36*flare)*edgeLine);
      pulse*=.69;
      mist=.35*halo*(.12+.68*ray)+.43*ray*(1.-smoothstep(.77,.98,r));
    }
    vec3 rgb=tint*(.29+.64*ink+.41*halo)+vec3(.92,.76,.35)*(.71*ink+.23*pulse);
    if(dial.w>3.5) {
      float frame=stroke(r-.81,.009,aa)+stroke(r-.966,.004,aa);
      float glint=pow(max(0.,cos(a*12.+dial.z*4.)),7.);
      rgb+=tint*(.36*frame+.24*glint)+vec3(.97,.74,.28)*frame;
      ink+=frame+.19*glint;
      mist+=.19*(1.-smoothstep(.77,.97,r));
    }
    gl_FragColor=vec4(rgb,paint.a*faceClearance()*min(1.,ink+mist+pulse*.57));
  }
`;
const domeVertex = `
  attribute vec4 origin,colorFade,params;
  varying vec3 local;
  varying vec4 paint,dial;
  varying float fresnel;
  void main(){
    local=position;
    vec3 p=origin.xyz+position*vec3(origin.w,params.x,origin.w);
    if(params.w<-.5) {
      float angle=(uv.x-.25)*6.2831853, h=position.y;
      float crest=.81+.13*sin(15.*angle+params.z*4.3)+.17*sin(23.*angle+params.z*8.);
      angle+=.27*h*sin(params.z+3.*angle)+.11*h;
      vec2 rim=vec2(sin(angle),cos(angle));
      p.xz=origin.xz+rim*origin.w*(1.-h*.24+.043*sin(8.*h)+h*.071*sin(angle*13.+params.z*3.25));
      p.y=origin.y+params.x*h*crest;
      local.xz=rim;
    }
    vec3 normalWS=normalize(position/vec3(origin.w,params.x,origin.w));
    fresnel=pow(1.-abs(dot(normalWS,normalize(cameraPosition-p))),2.);
    paint=colorFade;
    dial=params;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    paint.a*=smoothstep(.014,.207,gl_Position.w/max(.02,origin.w));
  }
`;
const domeFragment =
  noise +
  `
  varying vec3 local;
  varying vec4 paint,dial;
  varying float fresnel;
  void main(){
    float a=atan(local.x,local.z+.000001)+dial.y;
    float y=local.y;
    float aa=clamp(fwidth(y),.003,.055);
    float t=dial.z;
    float wav=cos(a*16.)*.061;
    float rib=stroke(sin(a*8.)*length(local.xz),.007,aa);
    float scallop=stroke(y-.19-wav,.004,aa)+stroke(y-.241-wav,.008,aa);
    float petal=stroke(y-.65-.194*cos(a*8.),.006,aa);
    float crown=stroke(y-.895,.006,aa);
    float skirt=.53*exp(-18.*y);
    float glint=pow(max(0.,cos(17.*y-t*5.)),9.);
    float fold=.5+.5*cos(a*16.);
    float edgeLight=fresnel;
    float highlight=0.;
    float opacity=0.;
    if(dial.w<-.5) {
      vec2 flow=local.xz*7.+vec2(.32*t,y*2.8-3.61*t);
      float smoke=wisp(flow+wisp(flow*1.87+t));
      float ridge=y-(smoke*.82+.13);
      float veil=1.-smoothstep(-.24,.13,ridge);
      float fire=pow(max(0.,1.-abs(ridge)),9.)+.51*smoothstep(.37,.71,smoke);
      vec3 heat=mix(vec3(.38,.008,.012),paint.rgb,smoke);
      vec3 surge=heat+vec3(1.,.38,.089)*(fire+.95*exp(-9.*y));
      gl_FragColor=vec4(surge,paint.a*veil*(.18+.46*smoke+fire));
      return;
    }
    if(dial.w>.5) {
      float fabric=wisp(local.xz*9.+vec2(t*.47,y*6.44));
      float gilt=stroke(abs(sin(a*8.))-.74*cos(12.*y),.013,aa);
      highlight=min(1.,rib+scallop+petal+.74*crown+.39*gilt)*(.38+.72*fabric);
      glint*=.71+fabric;
      opacity=(.056+.055*fold+.055*glint)*(.45+.84*fabric);
    } else {
      float fog=wisp(local.xz*6.+vec2(t*.19,y*9.-t*1.7));
      highlight=glint*.21+.81*smoothstep(.56,.82,fog);
      edgeLight*=.17+.79*fog;
      opacity=.12+.28*fog;
    }
    vec3 gold=vec3(1.,.73,.19);
    vec3 rgb=paint.rgb*(.48+.39*fold+edgeLight)+gold*highlight+vec3(.54,.51,.4)*edgeLight;
    gl_FragColor=vec4(rgb,paint.a*min(1.,opacity+.72*highlight+.75*edgeLight+skirt));
  }
`;

// The die is bone around a lacquer core. Retain flat-face coordinates
// after rounding so the opposite pip counts can add up to seven.
const dieVertex = `
  attribute vec4 origin,colorFade,params;
  varying vec4 paint;
  varying vec3 n,local;
  varying float face;
  mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    face=dot(normal,vec3(1.,2.,3.));
    local=position;
    vec3 inset=clamp(local,-.79,.79);
    n=normalize(local-inset);
    vec3 p=inset+n*.21;
    p.yz=rot(params.x)*p.yz; n.yz=rot(params.x)*n.yz;
    p.xy=rot(params.y)*p.xy; n.xy=rot(params.y)*n.xy;
    p.xz=rot(params.z)*p.xz; n.xz=rot(params.z)*n.xz;
    paint=colorFade;
    gl_Position=projectionMatrix*viewMatrix*vec4(origin.xyz+p*origin.w,1.);
  }
`;
const dieFragment =
  noise +
  `
  varying vec4 paint;
  varying vec3 n,local;
  varying float face;
  void main(){
    vec2 p=abs(face)<1.5?local.yz:(abs(face)<2.5?local.xz:local.xy);
    float num=face>0.?face:7.+face;
    float shade=max(.0,dot(n,normalize(vec3(-.6,.9,-.4))));
    float d=abs(mod(num,2.)-1.)<.1?length(p):2.;
    if(num>1.5){
      d=min(d,num>3.5?length(abs(p)-.46):length(p-sign(p.x)*.46));
      if(num>5.5)d=min(d,length(abs(p)-vec2(.46,0.)));
    }
    float edge=max(abs(p.x),abs(p.y));
    float trim=stroke(edge-.79,.021,.017)+stroke(edge-.71,.007,.014);
    float pip=1.-smoothstep(.139,.165,d);
    float ivory=wisp(p*vec2(8.,18.))*.33+.45;
    vec3 bone=ivory*vec3(1.,.77,.52)*(.27+.58*shade);
    vec3 lacquer=mix(vec3(.063,.008,.103),bone,1.-smoothstep(.77,.82,edge));
    vec3 inlay=vec3(.012,.003,.024)+paint.rgb*.51*exp(-22.*d);
    vec3 c=mix(lacquer,inlay,pip)+vec3(.91,.56,.24)*(trim+.64*stroke(d-.177,.012,.014));
    gl_FragColor=vec4(c,paint.a);
  }
`;
const riderVertex =
  skinShader +
  `
  attribute vec4 origin,colorFade,params;
  varying vec4 paint;
  attribute vec3 color, surface;
  void main(){
    vec3 p=position,n=normal;
    skin(params.y,p,n);
    float s=sin(params.x),c=cos(params.x);
    mat3 basis=mat3(vec3(c,0.,-s),vec3(0.,1.,0.),vec3(s,0.,c));
    p=origin.xyz+(basis*p)*origin.w;
    n=basis*n;
    vec3 v=normalize(cameraPosition-p);
    float rim=pow(1.-abs(dot(v,n)),2.);
    float sun=dot(n,normalize(vec3(-.41,.7,-.34)));
    float glint=pow(abs(dot(n,normalize(v+vec3(-.48,.75,-.41)))),19.);
    float band=smoothstep(.86,.99,sin(position.y*75.+params.z+position.z*6.));
    // Keep the lacquer, leather and metal from the cavalry mesh visible
    // within the hot edge light of the summoned cohort.
    float warmth=clamp(.031+.27*sun+.61*rim,0.,1.);
    vec3 base=color*(.47+1.12*max(0.,sun)+.24*rim);
    vec3 rgb=base+colorFade.rgb*(warmth+.41*surface.z);
    float gloss=mix(.066,.96,surface.x);
    paint=vec4(rgb+vec3(1.,.76,.28)*(gloss*glint+.34*rim+.061*band),colorFade.a);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`;
const riderFragment = `
  varying vec4 paint;
  void main(){gl_FragColor=paint;}
`;

export class AstraBatches {
  constructor(scene, cavalry) {
    this.floor = scene.userData.surfaceHeight;
    this.uniforms = {
      clock: { value: 0 },
      portrait: { value: new T.Vector3() },
      focal: { value: 0 },
      heightMap: { value: scene.userData.heightMap },
    };
    const layer = (...args) => new Layer(scene, this.uniforms, ...args);
    const source = ['origin', 'colorFade', 'params'],
      body = ['origin', 'colorFade', 'axis'];
    const sprites = ['origin', 'colorFade', 'shape'];
    // Reserve enough stream rows for concurrent volleys and residual
    // shields. Layers upload only the prefix touched on this frame.
    // Keep the lights present through prewarm. Changing the light count
    // during a power cut would recompile every affected surface shader.
    this.bounce = new T.PointLight(0xffffff, 0, 2, 2);
    scene.add(this.bounce);
    this.marks = layer(
      new T.PlaneGeometry(2, 2, 24, 24),
      480,
      source,
      scene.userData.surfaceShader + sealVertex,
      sealFragment,
      5,
      false
    );
    this.shards = layer(fracturedStone(), 3072, body, solidVertex, solidFragment, 6, false);
    this.crags = layer(
      fracturedStone(5),
      20,
      body,
      '#define VOLCANIC\n' + solidVertex,
      cragFragment,
      6,
      false
    );
    this.arrows = layer(arrowhead(), 1280, body, solidVertex, solidFragment, 7, false);
    const forged = (saber) =>
      layer(
        castSteel(saber),
        saber ? 16 : 256,
        body,
        (saber ? '#define SABER\n' : '') + '#define FLETCHED\n' + solidVertex,
        solidFragment,
        7,
        false
      );
    this.shafts = forged(false);
    this.sabers = forged(true);
    // Keep the actual metal in the lens depth buffer. The surrounding
    // light and wake can still soften behind the focal plane.
    this.shafts.mesh.material.depthWrite = this.sabers.mesh.material.depthWrite = true;
    this.domes = layer(
      new T.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      64,
      source,
      domeVertex,
      domeFragment,
      8,
      false
    );
    this.vanes = layer(
      new T.PlaneGeometry(1, 1, 19, 10),
      196,
      source,
      vaneVertex,
      noise + vaneFragment,
      7,
      false
    );
    const chain = new T.TorusGeometry(0.31, 0.079, 6, 16);
    chain.rotateY(Math.PI * 0.5);
    chain.scale(0.81, 0.74, 1.52);
    this.links = layer(chain, 320, body, solidVertex, solidFragment, 7, false);
    this.links.mesh.material.depthWrite = true;
    this.dust = layer(new T.PlaneGeometry(2, 2), 2048, sprites, spriteVertex, dustFragment, 9, false);
    this.flow = layer(
      new T.PlaneGeometry(1, 1, 12, 1),
      3200,
      ['startPoint', 'endPoint', 'colorFade', 'bend'],
      lineVertex,
      noise + flowFragment,
      9,
      false
    );
    this.spray = layer(
      sparksGeometry(T),
      1792,
      ['origin', 'colorFade', 'velocity', 'params'],
      sparksVertex,
      sparksFragment,
      11,
      true
    );
    this.lines = layer(
      new T.PlaneGeometry(1, 1, 12, 1),
      12288,
      ['startPoint', 'endPoint', 'colorFade', 'bend'],
      lineVertex,
      lineFragment,
      10,
      true
    );
    this.glows = layer(new T.PlaneGeometry(2, 2), 13312, sprites, spriteVertex, glowFragment, 11, true);
    this.dice = layer(new T.BoxGeometry(2, 2, 2, 10, 10, 10), 20, source, dieVertex, dieFragment, 7, false);
    // Share the ground cavalry's vertex and joint streams where the
    // army includes them. A small scenario may omit cavalry altogether.
    const mount = cavalry?.geometry ?? clipGeometry('K04', 0, 1);
    this.riders = layer(mount, 24, source, riderVertex, riderFragment, 7, false);
    this.riders.mesh.material.depthWrite = true;
    const palette = cavalry?.material.userData.palette ?? { value: mount.userData.palette };
    this.riders.mesh.material.uniforms = { ...this.uniforms, palette };
    if (!cavalry) this.riders.mesh.geometry.addEventListener('dispose', () => mount.dispose());
    this.dice.mesh.material.side = this.riders.mesh.material.side = T.FrontSide;
    this.dice.mesh.material.depthWrite = this.crags.mesh.material.depthWrite = true;
    this.layers = [
      this.sabers,
      this.dice,
      this.riders,
      this.marks,
      this.shards,
      this.crags,
      this.arrows,
      this.shafts,
      this.domes,
      this.dust,
      this.lines,
      this.glows,
      this.flow,
      this.spray,
      this.vanes,
      this.links,
    ];
  }
  time(t, focal) {
    this.uniforms.clock.value = t;
    this.uniforms.portrait.value.z = 0;
    this.strongest = 0;
    this.bounce.intensity = 0;
    this.uniforms.focal.value = focal;
  }
  finish() {
    for (const layer of this.layers) layer.submit();
  }
  illuminate(p, color, power, radius) {
    if (power < 0.005 || radius < 0.01) return;
    const distance = this.field.camera.position.distanceTo(p);
    const score = power * Math.min(1, radius / Math.max(0.1, distance));
    if (score <= this.strongest) return;
    this.strongest = score;
    this.bounce.color.fromArray(color);
    this.bounce.distance = radius;
    this.bounce.position.copy(p);
    this.bounce.intensity = power;
  }
  // At normal distances, all loose sparks for one localized blast or
  // ricochet share a single row. Time is elapsed fraction of its life.
  sparks(p, time, radius, c, alpha, dx = 0, dy = 0, dz = 0, gravity = radius, width = radius * 0.006) {
    const batch = this.spray,
      data = batch.rows.array;
    if (time <= 0 || time > 1.1 || radius < 0.001 || alpha < 0.003 || batch.cursor >= data.length) return;
    let i = batch.cursor;
    data[i++] = p.x;
    data[i++] = p.y;
    data[i++] = p.z;
    data[i++] = width;
    data[i++] = c[0];
    data[i++] = c[1];
    data[i++] = c[2];
    data[i++] = alpha;
    data[i++] = dx;
    data[i++] = dy;
    data[i++] = dz;
    data[i++] = radius;
    data[i++] = time;
    data[i++] = gravity;
    data[i++] = p.x + p.z;
    data[i++] = 0;
    batch.cursor = i;
  }
  plume(a, b, width, color, alpha, to = width, bendX = 0, bendY = 0, bendZ = 0, seed = 0) {
    this.ray(a, b, width, color, alpha, to, bendX, bendY, bendZ, this.flow, seed);
  }
  ray(a, b, width, color, alpha, to = width, bendX = 0, bendY = 0, bendZ = 0, batch = this.lines, seed) {
    const data = batch.rows.array;
    if (alpha < 0.003 || width <= 0 || batch.cursor >= data.length) return;
    let i = batch.cursor;
    data[i++] = a.x;
    data[i++] = a.y;
    data[i++] = a.z;
    data[i++] = width;
    data[i++] = b.x;
    data[i++] = b.y;
    data[i++] = b.z;
    data[i++] = to;
    data[i++] = color[0];
    data[i++] = color[1];
    data[i++] = color[2];
    data[i++] = alpha;
    data[i++] = bendX;
    data[i++] = bendY;
    data[i++] = bendZ;
    data[i++] = seed ?? a.z + 2.37 * b.x;
    batch.cursor = i;
  }
  put(batch, p, r, c, a, u, v, w, k) {
    const data = batch.rows.array;
    if (a < 0.003 || r < 0.001 || batch.cursor >= data.length) return;
    let i = batch.cursor;
    data[i++] = p.x;
    data[i++] = p.y;
    data[i++] = p.z;
    data[i++] = r;
    data[i++] = c[0];
    data[i++] = c[1];
    data[i++] = c[2];
    data[i++] = a;
    data[i++] = u;
    data[i++] = v;
    data[i++] = w;
    data[i++] = k;
    batch.cursor = i;
  }
  solid(batch, p, length, c, a, x, y, z, aspect = 1) {
    // Solid rows use the direction as their third attribute.
    this.put(batch, p, length, c, a, x, y, z, aspect);
  }
  light(p, r, c, a, aspect = 1, angle = 0, flare = 0) {
    this.put(this.glows, p, r, c, a, angle, aspect, flare, 0);
  }
  smoke(p, r, c, a, seed) {
    this.put(this.dust, p, r, c, a, seed, 0.86, 0, seed);
  }
  seal(p, r, c, a, spin, petals = 0, wave = 0, mode = 0) {
    this.put(this.marks, p, r / 0.93, c, a, spin, petals, wave, mode);
  }
  buckler(p, r, bearing, c, a, t) {
    this.put(this.marks, p, r / 0.93, c, a, bearing, 10, t, 4);
  }
  rift(p, length, angle, c, a) {
    this.put(this.marks, p, length, c, a, angle, 8, 0, 3);
  }
  crest(p, r, h, c, a, t) {
    this.put(this.domes, p, r, c, a, h, 0, t, -1);
  }
  dome(p, r, h, c, a, spin, t, royal = false) {
    this.put(this.domes, p, r, c, a, Math.max(0.001, h), spin, t, royal ? 1 : 0);
  }
}
