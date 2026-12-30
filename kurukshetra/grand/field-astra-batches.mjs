// The grand field can contain several overlapping casts. These streams
// are shared across both armies. No hero owns a per-particle scene graph.
const T = globalThis.THREE;

class Layer {
  constructor(scene, uniforms, source, capacity, attributes, vertex, fragment, order, additive) {
    const geometry = new T.InstancedBufferGeometry().copy(source);
    const stride = attributes.length * 4;
    const rows = new T.InstancedInterleavedBuffer(new Float32Array(stride * capacity), stride);
    rows.setUsage(T.DynamicDrawUsage);
    attributes.forEach((name, i) => {
      geometry.setAttribute(name, new T.InterleavedBufferAttribute(rows, 4, i * 4));
    });
    const material = new T.ShaderMaterial({
      uniforms,
      vertexShader: vertex,
      fragmentShader: fragment,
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
    paint.a*=smoothstep(.08,.52,depth/max(.01,r));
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
    gl_FragColor=vec4(paint.rgb*drift+core*.71,paint.a*caps*(glow*.72+core*.42));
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
    paint.a*=smoothstep(.05,.83,-p.z/max(.01,origin.w));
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
    gl_FragColor=vec4(paint.rgb+core*.83,paint.a*(core+f*f*f*.63+streak));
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
    float soot=wisp(q*3.05+detail.y);
    float a=1.-smoothstep(.04,.94,r+(.55-soot)*.54);
    gl_FragColor=vec4(paint.rgb*(1.24-.25*q.y-.47*soot),paint.a*a*(.53+.65*soot));
  }
`;

function fracturedStone() {
  const geo = new T.IcosahedronGeometry(1);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const cut = 0.8 + 0.24 * Math.sin(67 * x + 27 * y - 41 * z);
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
    const a = ring(i, 0.089, -0.216),
      b = ring(i + 1, 0.089, -0.216);
    face(a, b, [0, 0, 0]);
    face(b, a, [0, 0, -0.157]);
    face(ring(i, 0.011, -0.952), ring(i + 1, 0.011, -0.952), ring(i, 0.011, -0.14));
    face(ring(i + 1, 0.011, -0.952), ring(i + 1, 0.011, -0.14), ring(i, 0.011, -0.14));
    face(ring(i, 0, -0.693), ring(i, 0.061, -1), ring(i, 0, -0.938));
    face(ring(i, 0, -0.693), ring(i, 0.05, -0.847), ring(i, 0.061, -1));
    face(ring(i, 0, -0.111), ring(i, 0.128, -0.31), ring(i, 0.039, -0.196));
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.computeVertexNormals();
  return geo;
}

const solidVertex = `
  attribute vec4 origin, axis, colorFade;
  varying vec4 paint;
  varying vec3 n;
  void main(){
    vec3 forward=normalize(axis.xyz);
    vec3 guide=abs(forward.y)>.96?vec3(0.,0.,1.):vec3(0.,1.,0.);
    vec3 side=normalize(cross(guide,forward));
    mat3 basis=mat3(side,cross(forward,side),forward);
    vec3 scale=vec3(axis.w,axis.w,1.);
    vec3 p=origin.xyz+basis*(position*scale)*origin.w;
    n=normalize(basis*(normal/scale));
    paint=colorFade;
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

// Faint outlines run over the surveyed ground. Only the near surface is
// biased forward, never the aerial parts of the weapon or shield.
const sealVertex = `
  attribute vec4 origin, colorFade, params;
  varying vec2 q;
  varying vec4 paint, dial;
  void main() {
    q=uv*2.-1.;
    vec3 p=position*origin.w;
    if(params.w>2.5) {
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
    if(params.w<.5||params.w>2.5){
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
  varying vec2 q;
  varying vec4 paint, dial;
  void main(){
    if(dial.w>2.5) {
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
    vec3 rgb=tint*(.29+.64*ink+.41*halo)+vec3(.92,.76,.35)*(.71*ink+.23*pulse);
    gl_FragColor=vec4(rgb,paint.a*min(1.,ink+mist+pulse*.57));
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
      float crest=.88+.09*sin(15.*angle)+.09*sin(23.*angle+params.z*8.);
      vec2 rim=vec2(sin(angle),cos(angle));
      p.xz=origin.xz+rim*origin.w*(1.-h*.24+.043*sin(8.*h));
      p.y=origin.y+params.x*h*crest;
      local.xz=rim;
    }
    vec3 normalWS=normalize(position/vec3(origin.w,params.x,origin.w));
    fresnel=pow(1.-abs(dot(normalWS,normalize(cameraPosition-p))),2.);
    paint=colorFade;
    dial=params;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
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
    float highlight=0.;
    float opacity=0.;
    if(dial.w<-.5) {
      vec2 flow=local.xz*7.+vec2(.32*t,y*2.8-3.61*t);
      float smoke=wisp(flow);
      float ridge=y-(smoke*.82+.13);
      float veil=1.-smoothstep(-.24,.13,ridge);
      float fire=pow(max(0.,1.-abs(ridge)),12.);
      vec3 heat=mix(vec3(.38,.008,.012),paint.rgb,smoke);
      vec3 surge=heat+vec3(1.,.38,.089)*(fire+.95*exp(-9.*y));
      gl_FragColor=vec4(surge,paint.a*veil*(.18+.46*smoke+fire));
      return;
    }
    if(dial.w>.5) {
      highlight=min(1.,rib+scallop+petal+.74*crown);
      opacity=.083+.055*fold+.055*glint;
    } else {
      float fog=wisp(local.xz*6.+vec2(t*.19,y*9.-t*1.7));
      highlight=glint*.42+.81*smoothstep(.61,.82,fog);
      opacity=.12+.28*fog;
    }
    vec3 gold=vec3(1.,.73,.19);
    vec3 rgb=paint.rgb*(.48+.39*fold+fresnel)+gold*highlight+vec3(.54,.51,.4)*fresnel;
    gl_FragColor=vec4(rgb,paint.a*min(1.,opacity+.72*highlight+.75*fresnel+skirt));
  }
`;

export class AstraBatches {
  constructor(scene) {
    this.floor = scene.userData.surfaceHeight;
    this.uniforms = {
      clock: { value: 0 },
      focal: { value: 0 },
      heightMap: { value: scene.userData.heightMap },
    };
    const layer = (...args) => new Layer(scene, this.uniforms, ...args);
    const source = ['origin', 'colorFade', 'params'],
      body = ['origin', 'colorFade', 'axis'];
    const sprites = ['origin', 'colorFade', 'shape'];
    // Reserve enough stream rows for concurrent volleys and residual
    // shields. Layers upload only the prefix touched on this frame.
    this.marks = layer(
      new T.PlaneGeometry(2, 2, 24, 24),
      160,
      source,
      scene.userData.surfaceShader + sealVertex,
      sealFragment,
      5,
      false
    );
    this.shards = layer(fracturedStone(), 1536, body, solidVertex, solidFragment, 6, false);
    this.arrows = layer(arrowhead(), 768, body, solidVertex, solidFragment, 7, false);
    this.domes = layer(
      new T.SphereGeometry(1, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2),
      28,
      source,
      domeVertex,
      domeFragment,
      8,
      false
    );
    this.dust = layer(new T.PlaneGeometry(2, 2), 768, sprites, spriteVertex, dustFragment, 9, false);
    this.lines = layer(
      new T.PlaneGeometry(1, 1, 12, 1),
      7168,
      ['startPoint', 'endPoint', 'colorFade', 'bend'],
      lineVertex,
      lineFragment,
      10,
      true
    );
    this.glows = layer(new T.PlaneGeometry(2, 2), 7168, sprites, spriteVertex, glowFragment, 11, true);
    this.layers = [this.marks, this.shards, this.arrows, this.domes, this.dust, this.lines, this.glows];
  }
  time(t, focal) {
    this.uniforms.clock.value = t;
    this.uniforms.focal.value = focal;
  }
  finish() {
    for (const layer of this.layers) layer.submit();
  }
  ray(a, b, width, color, alpha, to = width, bendX = 0, bendY = 0, bendZ = 0) {
    const batch = this.lines,
      data = batch.rows.array;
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
    data[i++] = a.z + 2.37 * b.x;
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
