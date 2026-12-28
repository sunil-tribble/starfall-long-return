// Oruun Fold / ground. Obsidian split along iridescent mineral strata.
import { finish as quarryFinish, mineral as quarryMaterial } from '../../../src/armada/finish.js';
const T = globalThis.THREE;
const {sin, cos, PI, abs, max, min, sqrt, floor, pow} = Math;
const TAU = 2 * PI, X = [1,0,0], Y = [0,1,0], SIDE = [-1,0,0];
const plus = (a,b,k=1) => [a[0]+b[0]*k, a[1]+b[1]*k, a[2]+b[2]*k];
const sub = (a,b) => plus(a,b,-1);
const mul = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const len = a => sqrt(dot(a,a));
const unit = a => mul(a,1/(len(a)||1));
const mix = (a,b,t) => plus(a,sub(b,a),t);
const frac = x => x-floor(x);
const hash = a => frac(sin(dot(a,[137.941,46.71,201.337]))*10441.24);
const linear = n => [16,8,0].map(s => pow((n >> s & 255) / 255,2.2));
// Fold crystal should read as a vein caught inside black stone, never as a
// white plastic shell.  Reserve the high values for the etched gold seams.
const dark = linear(0x080a12), shine = linear(0x283042), light = linear(0xd9ae62);
const prism = [0x41265e,0x173858,0x23697a,0x9a5d25,0x70384c,0x482568,0x236b78,0x63508a,0xc18a39].map(linear);
const bloom = [0x8d4d32,0xbd8c49,0x75404d,0x633d79,0x39809a,0x31576f,0x4c6d9c,0x7c3d76,0xbe7131].map(linear);
function spectral(x,palette = prism) {
  const v = frac(x)*palette.length, i = floor(v);
  return mix(palette[i%palette.length],palette[(i+1)%palette.length],v-i);
}
const finishes = {
  // The Fold is polished volcanic glass, not painted game-plastic. Keep the
  // broad load-bearing material dark and reserve the optical response for
  // deeply inset mineral seams.
  // Basalt is a dielectric glass, not brushed chrome. Low metalness stops a
  // single studio key from bleaching every broad hull plane into silver paper.
  stone: [0.48,0.035], shade: [0.56,0.025], ash:[0.52,0.035],
  opal:[0.24,0.47,0x4d3767,0.014], crystal:[0.22,0.51,0x496a82,0.019,0.61],
  gold:[0.24,0.69,0xc46e16,0.72], ice:[0.28,0.44,0x537b9a,0.22],
  fire:[0.23,0.42,0xbe6019,1.12], arc:[0.27,0.31,0x916a45,0.31], spectral:[0.41,0.21,0x9c7044,0.075],
  shell:[0.54,0.35], flesh:[0.64,0.24], nerve:[0.42,0.22,0xb47dd6,0.063],
  petal:[0.48,0.31,0x77587f,0.014,0.66], sail:[0.31,0.30,0x946438,0.044,0.42],
  // Fields are optical pressure wakes, not an opaque white sheet over the
  // hull. Their interference only appears at a grazing edge.
  field:[0.38,0.03,0x263a55,0.018,0.18], lens:[0.23,0.51,0x58758b,0.035,0.62],
};
const primaries = {gold: 0xc47a23, fire:0xcf7830, ice:0x5f87a0, arc:0xa47a45,
  flesh:0x151527, shell:0x24263c, nerve:0x684d91};
const tones = Object.fromEntries(Object.entries(primaries).map(([k,v])=>[k,linear(v)]));
function surfaceColor(m,p,k=1) {
  const [x,y,z] = p;
  const band = x*1.17+y*0.45+z*0.88;
  let c = tones[m];
  if (m==='stone'||m==='shade'||m==='ash') {
    const q = 0.115 + 0.12*sin(band*5.9) + 0.055*sin(band*123.4) + 0.138*hash(p);
    c = mix(dark,shine,q);
    // Ash is a broken charcoal face, not a white fill light.  Brightness is
    // carried by the gold filaments and crystal seams instead.
    // The field key light is intentionally hard; cap basalt albedo here so
    // it stays obsidian at the hottest angle instead of flashing paper-white.
    k *= m==='shade' ? 0.22 : m==='ash' ? 0.39 : 0.44;
  } else if(m==='crystal'||m==='opal'||m==='lens'||m==='petal') {
    const w = 0.53*band+sin(3.63*y+6.5*x-0.6*z)*0.18+0.065*sin(21*band);
    const r = sin(w*19);
    // Bright pastel planes were reading as a toy crystal kit.  The spectrum
    // now lives below a smoked obsidian coat, with a thin warm caustic only at
    // the most exposed part of an inlay.
    c = mix(dark,mix(spectral(w, m==='petal'?bloom:prism),light,0.025+0.045*r),0.43);
    k *= (0.21+0.092*sin(band*10.5+x*2.9)+0.036*sin(76*band))*(m==='petal'?0.55:1);
  } else if(m==='sail'||m==='field') {
    const interference=spectral(0.43*band+sin(5*y+3*x)*0.13,bloom);
    if(m==='field') {
      c=mix(dark,interference,0.18);
      k*=0.16+0.035*sin(17*band);
    } else c=mix(interference,linear(0xe1a464),0.55);
  }
  return mul(c||light,k);
}
function catmull(list,t) {
  const u = Math.min(t*(list.length-1),list.length-1), i = Math.min(floor(u),list.length-2), s = u-i;
  const a=list[max(i-1,0)], b=list[i], c=list[i+1], d=list[min(i+2,list.length-1)];
  return b.map((v,j)=>v+0.5*s*(c[j]-a[j]+s*(2*a[j]-5*v+4*c[j]-d[j]+s*(3*(v-c[j])+d[j]-a[j]))));
}
function makeStudio(detail,{span,width,depth}) {
  const root = new T.Group(), pieces = new Map();
  // A few real pressure-cast volumes sit beneath the cleaved armor.  The old
  // Fold kit was composed exclusively from split planes, which meant even a
  // high triangle count still caught light as a low-poly paper model.  These
  // shells are deliberately sparse: their job is to give a unit a readable
  // mass and a continuous highlight, while the authored blades keep its
  // asymmetric carved silhouette.
  const shellMaterials = new Map();
  function shellMaterial(m) {
    if (shellMaterials.has(m)) return shellMaterials.get(m);
    const [roughness,metalness,emissive=0,emissiveIntensity=1,opacity=1] = finishes[m];
    const optical=['opal','crystal','ice','spectral','lens','petal','sail','field'].includes(m);
    const body={
      stone:0x10131d, shade:0x060912, ash:0x252938, opal:0x24234a,
      crystal:0x31506a, gold:0xb56d22, ice:0x3c708d, fire:0xa54a1b,
    }[m] ?? 0x1a1f2b;
    const rgb=linear(body), glow=linear(emissive);
    const settings={
      color:new T.Color(rgb[0],rgb[1],rgb[2]), roughness, metalness,
      emissive:new T.Color(glow[0],glow[1],glow[2]), emissiveIntensity,
      opacity, transparent:opacity<1, side:T.DoubleSide,
    };
    if(optical) Object.assign(settings,{clearcoat:0.96,clearcoatRoughness:0.11,ior:1.34,reflectivity:0.7,transmission:0.045,thickness:0.09});
    const material=new (optical?T.MeshPhysicalMaterial:T.MeshStandardMaterial)(settings);
    material.name='Oruun '+m;
    material.dithering=true;
    // The high LOD adds micro-quarry relief in the shader rather than another
    // shell of geometry. That keeps the tactic mesh at its existing draw count
    // while a moving light resolves basalt, crystalline strata and etched age.
    if(detail) quarryFinish(material,quarryMaterial({name:m}),5.7);
    shellMaterials.set(m,material);
    return material;
  }
  function smoothShell(parent,m,center,size,{turn=[0,0,0],segments=detail?28:9,rings=detail?18:7,name}={}) {
    const mesh=new T.Mesh(new T.SphereGeometry(1,segments,rings),shellMaterial(m));
    mesh.name='Oruun / '+(name??m);
    mesh.position.set(center[0]*span,center[1],center[2]);
    mesh.rotation.set(...turn);
    mesh.scale.set(size[0]*span,size[1],size[2]);
    parent.add(mesh);
    return mesh;
  }
  function crownRing(parent,m,center,major,minor,{turn=[0,0,0],arc=TAU,segments=detail?32:10,tubeSegments=detail?10:4,name}={}) {
    const mesh=new T.Mesh(new T.TorusGeometry(major,minor,tubeSegments,segments,arc),shellMaterial(m));
    mesh.name='Oruun / '+(name??m);
    mesh.position.set(center[0]*span,center[1],center[2]);
    mesh.rotation.set(...turn);
    mesh.scale.x=span;
    parent.add(mesh);
    return mesh;
  }
  function rig(motion, pivot, parent=root) {
    const g = new T.Group();
    g.userData = {motion,pivot:[pivot[0]*span,pivot[1],pivot[2]]}; parent.add(g); return g;
  }
  function batch(parent,m) {
    let group = pieces.get(parent);
    if(!group) pieces.set(parent, group=new Map());
    if(!group.has(m)) group.set(m,{p:[],n:[],c:[]});
    return group.get(m);
  }
  function tri(parent,m,a,b,c,ca,cb,cc,na,nb,nc) {
    const face=cross(sub(b,a),sub(c,a));
    // Crown margins converge to a single tip. Discard the collapsed half-cell
    // before packing to float32 and keep winding consistent around tight tendons.
    if(dot(face,face)<1e-22) return;
    if(!na) na=nb=nc=unit(face);
    else if(dot(face,plus(plus(na,nb),nc))<0) {
      [b,c]=[c,b]; [cb,cc]=[cc,cb]; [nb,nc]=[nc,nb];
    }
    const section=batch(parent,m);
    section.p.push(...a,...b,...c);
    section.c.push(...ca,...cb,...cc);
    section.n.push(...na,...nb,...nc);
  }
  function finish() {
    for(const [parent,group] of pieces) for(const [m,{p,n,c}] of group) {
      const geo = new T.BufferGeometry();
      for (const [key,data] of [['position',p],['normal',n],['color',c]])
        geo.setAttribute(key,new T.Float32BufferAttribute(data,3));
      // Bake the same transverse stretch into geometry and motion pivots.
      if(span!==1) geo.scale(span,1,1);
      const [roughness,metalness,emissive=0,emissiveIntensity=1,opacity=1] = finishes[m];
      const optical=['opal','crystal','ice','spectral','lens','petal','sail','field'].includes(m);
      const settings={
        color:0xffffff, roughness,metalness,emissive,emissiveIntensity,opacity,transparent:opacity<1,vertexColors:true,side:T.DoubleSide
      };
      if(optical) Object.assign(settings,{clearcoat:0.94,clearcoatRoughness:0.16,transmission:0.036,thickness:0.065});
      const material=new (optical?T.MeshPhysicalMaterial:T.MeshStandardMaterial)(settings);
      material.name='Oruun '+m;
      material.dithering=true;
      if(detail) quarryFinish(material,quarryMaterial({name:m}),5.7);
      const mesh = new T.Mesh(geo,material);
      mesh.name = 'Oruun / '+m; parent.add(mesh);
    }
    return root;
  }
  // Preserve carved seams while softening the toy-like low-poly read. Every
  // triangular panel is now a shallow, sealed pressure skin: edges still meet
  // exactly, but its interior has a continuous convex normal field like cut
  // obsidian that has been heat-polished under stress.
  function facet(g,m,a,b,c,steps=5,k=1,out) {
    const ab=sub(b,a), ac=sub(c,a);
    if(out && dot(cross(ab,ac),out)<0) return facet(g,m,a,c,b,steps,k);
    const n = detail ? steps : 1;
    const grain = (m==='stone'||m==='ash'||m==='shade');
    const l = k*(0.72 + hash(plus(a,b,0.31))*(grain?0.91:0.46));
    const normal=unit(cross(ab,ac));
    const centroid=mul(plus(plus(a,b),c),1/3);
    const shortest=min(len(ab),len(ac),len(sub(c,b)));
    const polished=['stone','shade','ash','opal','crystal','lens','petal','sail','field'].includes(m);
    const contour=polished?shortest*(m==='opal'||m==='crystal'||m==='lens'?0.108:0.078):0;
    const rows=[];
    for(let i=0;i<=n;i++) {
      const row=[];
      for(let j=0;j<=n-i;j++) {
        const u=i/n,v=j/n,w=1-u-v;
        const base=plus(plus(a,ab,u),ac,v);
        const crown=sin(PI*u)*sin(PI*v)*sin(PI*w);
        const lift=contour*crown*(0.78+0.22*hash(base));
        const point=plus(base,normal,lift);
        const tangent=sub(base,centroid),onPlane=sub(tangent,mul(normal,dot(tangent,normal)));
        // The slope follows the pressure crown. This avoids adding more faces
        // solely to fake a high-resolution highlight.
        const smooth=unit(plus(normal,onPlane,-(shortest?lift*4.2/(shortest*shortest):0)));
        row.push({v:point,c:surfaceColor(m,point,l),n:smooth});
      }
      rows.push(row);
    }
    function emit(a,b,c) {tri(g,m,a.v,b.v,c.v,a.c,b.c,c.c,a.n,b.n,c.n)}
    for(let i=0;i<n;i++) for(let j=0;j<n-i;j++) {
      emit(rows[i][j],rows[i+1][j],rows[i][j+1]);
      if (i+j+1<n) emit(rows[i+1][j],rows[i+1][j+1],rows[i][j+1]);
    }
  }
  function membrane(g,m,grid,n,h,brightness=()=>1,flipped=false) {
    let last;
    for(let i=0;i<=n;i++) {
      const row=[];
      for(let j=0;j<=h;j++) {
        const u=i/n,v=j/h;
        const p=grid(u,v);
        const color=brightness(u,v);
        row.push([p,Array.isArray(color)?color:surfaceColor(m,p,color)]);
        if(i&&j) {
          const a=last[j-1],b=row[j-1],c=row[j],d=last[j];
          const put=(p,q,r)=>tri(g,m,p[0],q[0],r[0],p[1],q[1],r[1]);
          if(flipped) {put(a,c,b);put(a,d,c)} else {put(a,b,c);put(a,c,d)}
        }
      }
      last=row;
    }
  }
  // Transport the radial frame along each tendon to keep its long striations continuous.
  function tube(g,m,controls,sides=9,res=4,axis,k=1,flat=false) {
    const n=(controls.length-1)*(detail ? res : 1), count=detail?sides:min(sides,5);
    let last, across=axis;
    for(let i=0;i<=n;i++) {
      const t=i/n, q=catmull(controls,t), p=q.slice(0,3), r=max(1e-5,q[3]), s=max(1e-5,q[4]??r);
      const dir=unit(sub(catmull(controls,min(1,t+0.001)),catmull(controls,max(0,t-0.001))));
      if(!across || abs(dot(across,dir))>0.997) across=abs(dir[0])<0.91?X:Y;
      const along=unit(cross(dir,across)); across=unit(cross(along,dir));
      const ring=[];
      for(let j=0;j<count;j++) {
        const theta=TAU*j/count;
        const point=plus(plus(p,across,r*cos(theta)),along,s*sin(theta));
        const normal=unit(plus(mul(across,s*cos(theta)),along,r*sin(theta)));
        const color=surfaceColor(m,point,k*(1+0.12*sin(theta*3+1.7*t)));
        ring.push([point,color,normal]);
      }
      const put=(a,b,c)=>tri(g,m,a[0],b[0],c[0],a[1],b[1],c[1],flat?undefined:a[2],b[2],c[2]);
      for(let j=0;j<count;j++) {
        const next=(j+1)%count;
        if(i) {
          put(last[j],last[next],ring[next]);
          put(last[j],ring[next],ring[j]);
        }
        if(i===0||i===n) {
          const a=ring[j],b=ring[next],norm=mul(dir,i===0?-1:1);
          if(i===0) tri(g,m,p,b[0],a[0],a[1],b[1],a[1],norm,norm,norm);
          else tri(g,m,p,a[0],b[0],a[1],a[1],b[1],norm,norm,norm);
        }
      }
      last=ring;
    }
  }
  function line(g,m,points,r=0.004,ends=0.12,res=1,k=1) {
    tube(g,m,points.map((p,i)=>[...p,r*((i===0||i===points.length-1)?ends:1)]),4,res,undefined,k);
  }
  const profile=[[0.14,1],[-0.91,0.4],[-1,-0.14],[-0.12,-1],[0.89,-0.52],[1,0.01]];
  // A prism can bend and change its cross section over its length. Its fracture
  // planes deliberately run diagonally from one ridge to the next.
  function blade(g,controls,normal=SIDE,{skin=['stone','gold','shade','stone','opal','ash'],edges=[1,5],r=0.005,steps=6,k=1,profile:shape=profile,tip='stone',cuts=true}={}) {
    const centers=controls.map(q=>q.slice(0,3));
    const rings=controls.map(([x,y,z,w,d,theta=0,skew=0],i)=>{
      const dir=unit(sub(centers[min(i+1,centers.length-1)],centers[max(0,i-1)]));
      const tangent=unit(cross(normal,dir)), up=unit(cross(dir,tangent));
      const ux=plus(mul(tangent,cos(theta)),up,sin(theta));
      const uy=plus(mul(up,cos(theta)),tangent,-sin(theta));
      return shape.map(([h,s])=>plus(plus(plus([x,y,z],ux,h*w*width),uy,s*d*depth),dir,h*skew));
    });
    const n=shape.length;
    for(let i=1;i<rings.length;i++) {
      const a=rings[i-1],b=rings[i];
      for(let j=0;j<n;j++) {
        const l=(j+1)%n;
        const m=typeof skin==='string'?skin:skin[j%skin.length];
        const q=(j===1||j===4)?max(1,floor(steps*0.65)):steps;
        const flip=(i+j)%2;
        if(flip) {
          facet(g,m,a[j],a[l],b[l],q,k);
          facet(g,m,a[j],b[l],b[j],q,k);
        } else {
          facet(g,m,a[j],a[l],b[j],q,k);
          facet(g,m,a[l],b[l],b[j],q,k);
        }
        if(detail&&cuts&&(m==='stone'||m==='ash')&&len(sub(b[j],a[j]))>0.53) {
          const p=flip?b[l]:b[j],q=flip?a[j]:a[l],h=hash(p);
          const color=h>0.84?'gold':h>0.49?'ash':'shade';
          line(g,color,[mix(p,q,h*0.17),mix(p,q,0.54),mix(p,q,0.96)],r*0.41,0.04);
        }
      }
    }
    for(const i of [0,rings.length-1]) {
      const out=sub(centers[i],centers[i===0?1:i-1]);
      for(let j=0;j<n;j++) facet(g,tip,centers[i],rings[i][j],rings[i][(j+1)%n],max(1,floor(steps*0.5)),k,out);
    }
    // Keep primary blade edges bright at tactical scale. Skip the short
    // prongs and flecks, whose outlines would swamp the facets themselves.
    if(detail||len(sub(centers.at(-1),centers[0]))>0.79) for(const edge of edges) {
      const [j,m='gold',strength=1] = Array.isArray(edge)?edge:[edge];
      line(g,m,rings.map(t=>t[j]),r*strength*(detail?1:3.4),rings.length===2?0.72:0.32);
    }
    return rings;
  }
  return {root,rig,tri,finish,tube,line,blade,membrane,facet,smoothShell,crownRing,detail};
}

const obsidian=['stone','shade','shade','stone','opal','stone'];
const brightEdge=['stone','opal','shade','stone','ash','stone'];
// Crystal is a seam inside the armor now; broad load-bearing faces stay basalt.
const nacre=['stone','opal','shade','stone','opal','ash'];
const midnight=['shade','stone','shade','shade','stone','stone'];
// The Fold speaker wears the same crest, turned face-on.
export function votaryCrown() {
  const studio=makeStudio(true,proportions[0]);
  crown(studio);
  return studio.finish();
}

function crown({root:g,line,membrane,detail}) {
  // Each crown leaf has a cupped, translucent lamina, two asymmetric margins,
  // an arching central rib, and veins growing out towards the serrated lip.
  const petals=[
    [[0.16,2.34],[0.03,2.73],[-0.62,2.599],[-1.09,3.021],0.176,-0.23],
    [[0.16,2.35],[-0.028,2.94],[-0.68,3.07],[-1.269,3.125],0.213,0.14],
    [[0.16,2.36],[0.092,2.851],[-0.448,3.501],[-1.134,3.445],0.274,-0.12],
    [[0.16,2.347],[0.152,2.986],[-0.247,3.387],[-0.676,3.59],0.227,0.19],
    [[0.16,2.343],[0.231,2.872],[0.126,3.335],[-0.308,3.517],0.247,-0.31],
    [[0.16,2.35],[0.178,2.94],[0.647,3.395],[0.051,3.63],0.204,0.01],
    [[0.16,2.35],[0.243,2.779],[0.985,3.03],[0.543,3.46],0.225,0.18],
    [[0.16,2.342],[0.281,2.759],[0.987,2.761],[0.896,3.11],0.195,-0.174],
    [[0.16,2.348],[0.474,2.774],[0.836,2.418],[1.059,2.833],0.151,0.056],
    [[0.16,2.341],[0.194,2.89],[-0.131,2.85],[-0.429,3.19],0.143,-0.49],
    [[0.16,2.347],[0.124,2.67],[-0.245,3.047],[-0.446,3.28],0.169,0.55],
    [[0.16,2.347],[0.26,2.688],[0.59,2.882],[0.46,3.211],0.159,0.41],
  ];
  for(const [j,[o,a,b,c,width,drift]] of petals.entries()) {
    const center=t=>o.map((v,i)=>v*(1-t)**3+3*a[i]*t*(1-t)**2+3*b[i]*t*t*(1-t)+c[i]*t**3);
    function leaf(t,v) {
      const [z,y]=center(t),[z1,y1]=center(t+0.001),l=Math.hypot(z1-z,y1-y);
      const u=2*v-1;
      const wave=width*pow(max(0,sin(PI*t**1.58)),0.79)*(1+0.09*sin(16*t+j));
      const d=u*wave;
      const x=drift*pow(t,0.82)+wave*(0.33*u*u+u*sin(j*1.13+t*1.4)*0.56)+0.014*sin(24*d+3*t)*t;
      return [x,y+d*(z1-z)/l,z-d*(y1-y)/l];
    }
    membrane(g,'petal',leaf,detail?23:6,detail?12:3,(t,v)=>{
      const glow=0.53+0.36*sin(13*t+7*v+j)+0.13*sin(74*t+5*j+17*v);
      const shade=mix(linear(0x251a41),spectral(t*0.63+0.18*v+0.29*j+sin(t*6.1+v)*0.16,bloom),min(0.94,t*1.37));
      return mul(mix(shade,light,0.26*pow(abs(v*2-1),4)*t),detail?0.13+0.384*glow:0.42+0.6*glow);
    });
    if(!detail) {
      // Keep a continuous luminous rib when the fine veins are subpixel.
      line(g,j%3?'ice':'gold',Array.from({length:7},(_,i)=>leaf(i/6,0.5)),0.033,0.43);
    } else {
      const filament=(m,f,n,r,k=1)=>line(g,m,Array.from({length:n+1},(_,i)=>f(i/n)),r,0.11,1,k);
      filament('opal',t=>leaf(t,0.5),19,0.0093);
      for(const edge of [0,1]) {
        filament('ice',t=>leaf(t,edge),21,0.0032,0.87);
        for(let v=0;v<6;v++) {
          const start=0.031+v*0.132+0.011*sin(j+v);
          filament(v===3?'gold':'opal',s=>leaf(start+s*(0.218+0.038*sin(j+v)),0.5+(edge-0.5)*pow(s,1.42)),8,0.0029,0.91);
        }
      }
    }
  }
}

// The line adept is an armored reliquary, not a person wearing a floral
// costume: a low, predatory shogun walker with an empty mask and a ritual
// cutting arm.  The four legacy joint names/pivots stay intact so field poses
// continue to drive the same shoulders and hips.
function legacyVotary(S) {
  const {root:g,rig,blade,tube,line,facet,smoothShell,crownRing,detail}=S;
  const armor=['stone','shade','stone','opal','ash','shade'];
  const lacquer=['stone','gold','shade','stone','opal','ash'];
  const crystal=['shade','opal','crystal','stone','opal','ash'];
  const edge=detail?0.0062:0.023;
  const plate=(parent,points,normal=SIDE,skin=armor,edges=[[1,'gold'],[5,'ice',0.52]],steps=6)=>
    blade(parent,points,normal,{skin,steps,edges,r:detail?0.006:0.017,k:0.92});

  // This is a pressure-cast battle frame, not a petal-bodied humanoid. The
  // nested, smooth thorax catches one continuous black-glass highlight; its
  // small opal aperture and exposed seams are deliberately the only colour.
  smoothShell(g,'shade',[0,1.92,-.04],[.54,.76,.47]);
  smoothShell(g,'stone',[0,2.10,.20],[.41,.43,.28],{turn:[-.08,0,0]});
  smoothShell(g,'stone',[0,1.37,-.36],[.39,.27,.33],{turn:[.18,0,0]});
  smoothShell(g,'shade',[0,2.65,.21],[.285,.30,.24],{turn:[-.08,0,0]});
  smoothShell(g,'opal',[0,2.65,.435],[.115,.082,.029],{turn:[-.08,0,0]});
  crownRing(g,'gold',[0,2.65,.42],.164,.012,{turn:[-.08,0,0],segments:detail?28:9});
  for(const s of [-1,1]) {
    smoothShell(g,'stone',[s*.56,2.20,-.19],[.245,.28,.32],{turn:[0,s*.13,0]});
    smoothShell(g,'shade',[s*.38,1.64,-.30],[.18,.23,.24],{turn:[0,s*.17,0]});
  }
  line(g,'gold',[[0,1.48,-.21],[0,1.91,.02],[0,2.31,.20],[0,2.57,.22]],detail?.008:.022,.08,3,.82);

  // Reverse-jointed, armored legs put the weight visibly under the temple.
  for(const s of [-1,1]) {
    const leg=rig(s<0?'legL':'legR',[0.176*s,1.68,-0.29]);
    const outer=[s,0,0], front=[0,0,1];
    plate(leg,[
      [s*.165,1.83,-.30,.17,.15],[s*.335,1.61,-.15,.26,.22,-.12],
      [s*.39,1.30,-.40,.30,.25,-.18],[s*.31,1.12,-.70,.20,.18,-.11]
    ],outer,lacquer,[[1,'gold'],[5,'opal',.62]],7);
    plate(leg,[
      [s*.30,1.14,-.69,.19,.17],[s*.43,.84,-.92,.23,.20,.14],
      [s*.39,.45,-1.07,.17,.16,.18],[s*.32,.17,-1.00,.13,.11]
    ],outer,armor,[[1,'gold'],[5,'ice',.46]],7);
    // A second, offset shin reads as a hinged armored cleaver rather than a tube limb.
    plate(leg,[
      [s*.17,1.44,-.46,.07,.08],[s*.24,1.04,-.75,.16,.14,-.08],
      [s*.24,.57,-1.02,.13,.13,.12],[s*.20,.20,-1.11,.03,.025]
    ],outer,crystal,[[1,'gold',.71]],5);
    tube(leg,'shell',[
      [s*.13,1.77,-.26,.075,.065],[s*.19,1.40,-.43,.12,.10],
      [s*.27,1.08,-.73,.09,.08],[s*.32,.64,-1.0,.056,.052]
    ],detail?8:4,3,front,.72);
    for(const j of [-1,0,1]) {
      plate(leg,[
        [s*(.32+j*.065),.20,-1.04,.06,.05],[s*(.37+j*.09),.10,-1.22,.13,.10,-.08*j],
        [s*(.40+j*.10),.024,-1.47,.03,.015]
      ],Y,j===0?lacquer:armor,[[1,'gold',.52]],4);
    }
    line(leg,'gold',[[s*.35,1.62,-.11],[s*.46,1.24,-.43],[s*.43,.83,-.91],[s*.36,.27,-1.16]],edge,.08,3,.85);
  }

  // The torso is a stack of offset shrine plates surrounding an unlit void.
  plate(g,[[-.33,1.45,-.49,.18,.16],[0,1.66,-.25,.48,.32],[0,2.08,-.05,.52,.36],[0,2.39,.12,.27,.21],[0,2.57,.19,.06,.05]],Y,lacquer,[[1,'gold'],[5,'ice',.52]],9);
  plate(g,[[.32,1.48,-.48,.12,.12],[.48,1.80,-.13,.27,.25],[.51,2.15,.09,.33,.29],[.36,2.43,.17,.16,.14],[.08,2.62,.20,.02,.02]],SIDE,armor,[[1,'gold'],[5,'opal',.48]],7);
  plate(g,[[-.32,1.48,-.48,.12,.12],[-.48,1.80,-.13,.27,.25],[-.51,2.15,.09,.33,.29],[-.36,2.43,.17,.16,.14],[-.08,2.62,.20,.02,.02]],SIDE,armor,[[1,'gold'],[5,'opal',.48]],7);
  for(const s of [-1,1]) {
    // Stepped pauldrons make the shoulder line a deliberate sharp silhouette.
    plate(g,[
      [s*.24,2.10,-.03,.17,.16],[s*.53,2.29,-.18,.35,.29,-.08],
      [s*.71,2.45,-.48,.32,.25],[s*.83,2.30,-.83,.055,.05]
    ],[s,0,0],lacquer,[[1,'gold'],[5,'opal',.54]],8);
    plate(g,[
      [s*.35,1.88,-.24,.10,.10],[s*.66,1.96,-.52,.31,.22],[s*.86,1.81,-.86,.26,.16],
      [s*1.08,1.49,-1.15,.025,.02]
    ],[s,0,0],armor,[[1,'gold',.82]],6);
  }
  // A thin, faceted black mask faces down the spear line; its gold cracks are eyes,
  // not a humanoid face.
  const mask=rig('pulse',[0,2.64,.24]);
  const brow=[0,2.83,.28], chin=[0,2.47,.49];
  for(const s of [-1,1]) {
    const temple=[s*.27,2.69,.24], cheek=[s*.18,2.49,.44], horn=[s*.39,3.05,-.02];
    facet(mask,'stone',brow,temple,cheek,8,.94,[0,0,1]);
    facet(mask,'shade',brow,cheek,chin,7,.78,[0,0,1]);
    facet(mask,'opal',brow,horn,temple,6,.54,[0,0,1]);
    line(mask,'gold',[temple,[s*.14,2.69,.40],chin],edge*.74,.09,3,.85);
    plate(mask,[[s*.17,2.77,.15,.055,.055],[s*.38,3.03,-.03,.13,.10],[s*.52,3.37,-.19,.018,.015]],SIDE,crystal,[[1,'gold',.5]],5);
  }
  plate(mask,[[0,2.78,.17,.09,.075],[0,3.10,.05,.17,.15],[0,3.50,-.12,.024,.018]],Y,lacquer,[[1,'gold'],[5,'ice',.48]],7);

  // Both named arm rigs now carry asymmetrical ritual weapons, retaining their
  // pivots for attack animation instead of growing a static statue around them.
  const spear=rig('armR',[.213,2.18,.064]);
  plate(spear,[[.22,2.20,.02,.12,.12],[.39,2.02,.26,.21,.17], [.28,1.86,.74,.17,.14], [.08,1.99,1.22,.045,.035]],SIDE,lacquer,[[1,'gold'],[5,'ice',.55]],8);
  plate(spear,[[.07,1.96,.92,.065,.055],[.02,2.10,1.43,.14,.11],[-.02,2.24,1.98,.075,.055],[-.03,2.34,2.65,.012,.008]],SIDE,armor,[[1,'gold']],7);
  for(const s of [-1,1]) plate(spear,[[s*.045,2.18,1.85,.025,.025],[s*.17,2.37,2.18,.12,.09],[s*.11,2.45,2.86,.012,.008]],SIDE,crystal,[[1,'gold',.5]],5);
  line(spear,'fire',[[0,2.27,1.55],[0,2.37,2.23],[0,2.43,3.10]],detail?.018:.044,.04,3,.88);

  const guard=rig('armL',[-.188,2.17,-.036]);
  plate(guard,[[-.19,2.20,-.03,.12,.11],[-.42,2.01,-.30,.22,.19],[-.58,1.82,-.72,.19,.15],[-.74,1.67,-1.13,.036,.028]],SIDE,armor,[[1,'gold'],[5,'opal',.51]],8);
  plate(guard,[[-.60,1.88,-.58,.13,.11],[-.88,1.76,-.93,.31,.19],[-1.10,1.58,-1.22,.28,.16],[-1.34,1.35,-1.49,.018,.012]],SIDE,lacquer,[[1,'gold']],7);
  tube(guard,'shell',[[-.20,2.15,-.03,.07],[-.42,1.99,-.31,.10],[-.61,1.79,-.74,.064],[-.92,1.61,-1.06,.026]],detail?7:4,3,Y,.72);
  line(guard,'gold',[[-.29,2.05,-.17],[-.58,1.84,-.65],[-.93,1.66,-1.10],[-1.30,1.38,-1.45]],edge,.06,3,.84);

  // Rear banner blades make the crown a fractured military standard, not petals.
  for(const s of [-1,1]) for(const j of [0,1,2]) {
    const spread=s*(.32+j*.19);
    plate(g,[
      [s*.18,2.42,-.08,.055,.05],[spread,2.71,-.48,.16,.12,.07*j],
      [spread+s*.12,3.12,-.83,.12,.09],[spread+s*.17,3.58,-1.10,.015,.011]
    ],[s,0,0],j===1?crystal:armor,[[1,'gold',.62]],6);
  }
}

// The Votary is the Fold's readable ground-scale ambassador. It is not a
// humanoid in a costume: an obsidian pressure frame carries a blind mask,
// reversed legs and one ritual cutting arm. The moving groups deliberately
// retain the original pivots so attack and locomotion animation stay intact.
function votary(S) {
  const {root:g,rig,blade,tube,line,smoothShell,detail}=S;
  const armor=['stone','shade','stone','opal','ash','shade'];
  const lacquer=['shade','gold','stone','shade','opal','ash'];
  const inset=['stone','opal','shade','stone','opal','ash'];
  const edge=detail?0.0054:0.019;
  const plate=(parent,points,normal=SIDE,skin=armor,edges=[[1,'gold'],[5,'ice',.48]],steps=6)=>
    blade(parent,points,normal,{skin,edges,steps,r:detail?.0048:.015,k:.78});

  // Tapered core volumes make a single strong dark silhouette. Their flattened
  // faces are immediately buried under overlapping armor rather than exposed
  // as primitive spheres or a flower-like crystal bodice.
  smoothShell(g,'shade',[0,1.72,-.12],[.29,.49,.19],{turn:[.19,0,0]});
  smoothShell(g,'ash',[0,2.06,.03],[.35,.57,.18],{turn:[-.10,0,0]});
  smoothShell(g,'shade',[0,2.40,.15],[.19,.31,.12],{turn:[-.12,0,0]});
  for(const [y,z,w,h] of [[1.68,.19,.31,.075],[1.92,.27,.38,.085],[2.18,.27,.33,.076]]) {
    smoothShell(g,'ash',[0,y,z],[w,h,.052],{turn:[-.12,0,0]});
    line(g,'gold',[[-w*.72,y,z+.073],[0,y+h*.12,z+.097],[w*.72,y,z+.073]],edge,.08,2,.72);
  }
  // Three armor leaves close around the chest. They give the core a ribbed,
  // machined read rather than a single smooth toy silhouette.
  for(const s of [-1,1]) {
    plate(g,[
      [s*.06,1.62,.13,.06,.045],[s*.30,1.79,.29,.17,.105,-.08*s],
      [s*.37,2.09,.25,.18,.13,-.11*s],[s*.22,2.34,.19,.12,.08],
      [s*.05,2.46,.16,.025,.016]
    ],[s,0,0],s<0?lacquer:armor,[[1,'gold',.72],[5,'opal',.39]],7);
    plate(g,[
      [s*.29,2.15,.06,.05,.04],[s*.54,2.31,-.09,.17,.13],
      [s*.67,2.16,-.30,.15,.12],[s*.76,1.98,-.52,.024,.018]
    ],[s,0,0],lacquer,[[1,'gold',.66]],6);
  }

  const mask=rig('pulse',[0,2.67,.23]);
  smoothShell(mask,'shade',[0,2.66,.20],[.155,.275,.105],{turn:[-.16,0,0]});
  plate(mask,[[-.17,2.73,.34,.035,.022],[0,2.81,.40,.18,.11],[.17,2.73,.34,.035,.022]],Y,
    ['stone','shade','opal','stone','ash','shade'],[[1,'gold',.42]],7);
  // The Fold sees through a recessed triad, not a face or a bright cartoon eye.
  for(const s of [-1,0,1]) {
    const x=s*.078, y=2.66+(s===0?.038:0);
    smoothShell(mask,'opal',[x,y,.385],[.029,.036,.013],{turn:[-.16,0,0]});
  }
  line(mask,'gold',[[-.16,2.71,.37],[0,2.77,.42],[.16,2.71,.37]],edge*.56,.08,2,.68);
  // Compact counterweight fins keep the nonhuman outline, but avoid the
  // old fan of giant paper shards behind its head.
  for(const s of [-1,1]) for(const j of [0,1]) plate(g,[
    [s*.12,2.47,-.10,.035,.03],[s*(.36+j*.10),2.69,-.28,.13,.09],
    [s*(.51+j*.11),3.04,-.46,.10,.07],[s*(.57+j*.11),3.31,-.55,.014,.009]
  ],[s,0,0],j?inset:armor,[[1,'gold',.46]],5);

  for(const s of [-1,1]) {
    const leg=rig(s<0?'legL':'legR',[s*.24,1.54,-.16]);
    // Lean, reverse-jointed locomotion remains a true two-bone silhouette.
    tube(leg,'shade',[
      [s*.22,1.55,-.15,.105,.09],[s*.38,1.30,-.29,.155,.12],
      [s*.43,.94,-.55,.135,.11],[s*.35,.62,-.77,.082,.07]
    ],detail?14:6,detail?4:2,Y,.82);
    plate(leg,[
      [s*.21,1.56,-.19,.06,.05],[s*.43,1.35,-.30,.15,.11],
      [s*.49,.98,-.57,.16,.12],[s*.38,.66,-.82,.085,.07]
    ],[s,0,0],armor,[[1,'gold',.64],[5,'opal',.38]],7);
    plate(leg,[
      [s*.34,.70,-.78,.055,.045],[s*.49,.48,-.98,.16,.11],
      [s*.47,.22,-1.19,.13,.09],[s*.38,.075,-1.34,.027,.016]
    ],[s,0,0],lacquer,[[1,'gold',.58]],6);
    line(leg,'gold',[[s*.30,1.47,-.17],[s*.48,1.09,-.43],[s*.45,.68,-.79],[s*.41,.20,-1.20]],edge,.08,3,.72);
  }

  const guard=rig('armL',[-.34,2.08,.03]);
  tube(guard,'shade',[
    [-.33,2.12,.02,.09,.08],[-.57,1.92,-.22,.12,.10],[-.73,1.65,-.49,.09,.075]
  ],detail?12:5,detail?4:2,Y,.78);
  plate(guard,[
    [-.34,2.13,.03,.05,.04],[-.61,1.94,-.24,.14,.11],[-.79,1.70,-.54,.18,.13],
    [-.95,1.42,-.84,.025,.018]
  ],SIDE,lacquer,[[1,'gold',.7],[5,'opal',.40]],7);
  // Its guard is an oblique folding shield, not a conventional hand-held sword.
  plate(guard,[
    [-.65,1.89,-.42,.08,.06],[-.95,1.79,-.69,.27,.18],[-1.10,1.55,-.98,.24,.16],
    [-1.21,1.31,-1.18,.018,.012]
  ],SIDE,armor,[[1,'gold',.62]],7);

  const lance=rig('armR',[.34,2.10,.03]);
  tube(lance,'shade',[
    [.33,2.11,.02,.085,.07],[.52,1.98,.23,.12,.10],[.45,1.91,.56,.09,.075]
  ],detail?12:5,detail?4:2,Y,.78);
  plate(lance,[
    [.34,2.10,.03,.05,.04],[.55,1.97,.24,.13,.10],[.46,1.86,.57,.13,.11],
    [.25,1.98,.97,.028,.02]
  ],SIDE,inset,[[1,'gold',.66],[5,'ice',.38]],7);
  plate(lance,[
    [.27,1.95,.78,.04,.03],[.13,2.09,1.23,.11,.08],[.06,2.20,1.73,.08,.06],
    [.02,2.27,2.35,.011,.007]
  ],SIDE,lacquer,[[1,'gold',.7]],7);
  line(lance,'fire',[[.10,2.15,1.10],[.05,2.23,1.64],[.02,2.28,2.32]],detail?.011:.032,.04,3,.74);
}

export const views = [[-1.184,0.092],[-1.12,0.132],[-1.25,0.136],[-1.084,0.145],[-1.111,0.132],[-1.151,0.082]];
// The scout, jaws and sails are nearly edge-on from the field camera. Widen
// those hulls while thickening the individual limbs of the broad tripod instead.
const proportions = [
  {span:1,    width:1.24, depth:1.18}, // Votary reads as a battle reliquary, not a thin statue
  {span:1.86, width:1.26, depth:1.37},
  {span:1.83, width:1.21, depth:1.41},
  {span:1.06, width:1.58, depth:1.71},
  {span:1.48, width:1.1,  depth:1.2},
  {span:1.28, width:1.21, depth:1.39},
];

// The individual frames keep their original articulation, but their static
// shells now share a military Fold vocabulary: black shrine blades, clipped
// gold sutures and crystal only where a seam needs to catch the light.
function foldArmature(S,index) {
  if(index===0) return;
  const {root:g,blade,line,detail}=S;
  const stone=['stone','shade','stone','opal','ash','shade'];
  const seal=['shade','gold','stone','shade','opal','ash'];
  const jewel=['stone','opal','crystal','shade','opal','ash'];
  const plate=(points,normal=SIDE,skin=stone,edges=[[1,'gold'],[5,'ice',.5]],steps=6)=>
    blade(g,points,normal,{skin,steps,edges,r:detail?0.005:0.016,k:.86});
  const stitch=(points,m='gold')=>line(g,m,points,detail?.0048:.018,.08,3,.8);
  if(index===1) {
    // Parallax: split reconnaissance shrine, not a white paper dart.
    plate([[-.04,.58,-2.68,.055,.035],[-.02,1.33,-1.55,.22,.15],[-.06,2.13,-.56,.28,.24],[-.11,2.84,.55,.16,.12],[-.14,3.54,1.66,.018,.014]],SIDE,seal,[[1,'gold'],[5,'opal',.58]],8);
    plate([[.12,1.31,-1.74,.045,.036],[.29,2.04,-.55,.22,.17],[.37,2.68,.61,.24,.18],[.29,3.44,1.79,.018,.014]],SIDE,jewel,[[1,'gold',.72]],7);
    plate([[.04,1.28,-1.42,.05,.04],[-.43,1.60,-.72,.28,.19],[-.69,1.97,-.02,.29,.20],[-.89,2.18,.71,.018,.014]],Y,stone,[[1,'gold']],6);
    stitch([[-.02,.91,-2.32],[.05,1.67,-1.26],[.09,2.48,-.14],[.03,3.19,.88]]);
  } else if(index===2) {
    // Weft: a crossed reliquary spine gives the two jaws a single hard silhouette.
    plate([[-.02,.68,-1.38,.05,.04],[-.28,1.51,-.88,.19,.16],[-.37,2.39,-.13,.25,.20],[-.19,3.43,.57,.022,.018]],SIDE,seal,[[1,'gold'],[5,'opal',.48]],7);
    plate([[.03,.93,1.82,.045,.035],[.28,1.52,1.11,.19,.16],[.34,2.34,.34,.25,.20],[.17,3.29,-.31,.022,.018]],SIDE,jewel,[[1,'gold',.75]],7);
    for(const s of [-1,1]) plate([[s*.13,1.41,.07,.035,.03],[s*.58,1.83,.21,.19,.13],[s*.73,2.17,.43,.12,.08],[s*.92,2.55,.73,.014,.011]],[s,0,0],stone,[[1,'gold',.62]],5);
    stitch([[0,1.06,-1.15],[0,1.84,-.56],[0,2.63,.10],[0,3.30,.55]],'ice');
  } else if(index===3) {
    // Fulcrum: an armored pagoda canopy above the existing articulated tripod.
    for(const s of [-1,1]) {
      plate([[s*.07,2.14,-.08,.05,.05],[s*.47,2.54,-.39,.25,.21],[s*.68,3.11,-.56,.22,.18],[s*.88,3.76,-.78,.018,.014]],[s,0,0],s>0?seal:jewel,[[1,'gold'],[5,'ice',.5]],7);
      plate([[s*.18,2.42,.06,.04,.04],[s*.64,2.92,.22,.22,.17],[s*.92,3.46,.40,.15,.11],[s*1.08,4.02,.57,.017,.012]],[s,0,0],stone,[[1,'gold',.66]],6);
    }
    stitch([[0,2.36,-.05],[0,2.92,.02],[0,3.51,.15],[0,4.08,.28]]);
  } else if(index===4) {
    // Stillhouse: dorsal banners turn the exposed sail into an armored bastion.
    for(const s of [-1,1]) {
      plate([[s*.16,.74,-1.82,.045,.04],[s*.59,1.25,-1.08,.24,.20],[s*.69,1.94,-.16,.25,.20],[s*.42,2.87,.75,.018,.014]],[s,0,0],seal,[[1,'gold'],[5,'opal',.47]],7);
      plate([[s*.14,.75,.18,.04,.035],[s*.52,1.29,.79,.22,.17],[s*.57,2.00,1.52,.22,.18],[s*.38,3.05,2.19,.016,.012]],[s,0,0],jewel,[[1,'gold',.66]],6);
    }
    stitch([[0,.77,-2.18],[0,1.19,-1.05],[0,1.67,.05],[0,2.27,1.12]],'gold');
  } else if(index===5) {
    // Far Chord: broken shrine blades ring the projector's firing aperture.
    for(const s of [-1,1]) for(const j of [0]) {
      const x=s*(.22+j*.28);
      plate([[x,.68,-1.88,.05,.04],[x+s*.16,1.54,-1.30,.19,.16],[x+s*.22,2.51,-.67,.22,.18],[x+s*.17,3.62,-.27,.018,.014]],[s,0,0],j===0?seal:stone,[[1,'gold'],[5,'opal',.46]],5);
    }
    plate([[0,.79,-2.26,.08,.06],[0,1.82,-1.46,.27,.21],[0,2.93,-.66,.24,.19],[0,4.05,-.18,.018,.014]],Y,jewel,[[1,'gold'],[5,'ice',.45]],5);
    stitch([[0,.91,-2.06],[0,1.76,-1.36],[0,2.61,-.73],[0,3.55,-.31]],'gold');
  }
}

// Geometry, not a normal-map substitute: each mobile frame carries an
// optical mechanism in its existing root/material batches, so it adds no draw
// stream while a close banking camera resolves real nested construction.
function heroMicrostructure(S,index) {
  const {root:g,blade,line,tube,detail}=S;
  const skin=['stone','gold','shade','stone','opal','ash'];
  const plate=(points,normal=SIDE,steps=4)=>blade(g,points,normal,{
    skin,steps,edges:[[1,'gold',.56],[5,'opal',.34]],r:detail?.0026:.009,k:.63
  });
  const trace=(points,m='gold',r=detail?.00245:.008)=>line(g,m,points,r,.11,2,.72);
  if(index===0) {
    // Votary: blind three-channel sternum instrument beneath the mask.
    for(const s of [-1,0,1]) trace([[s*.10,2.12,.272],[s*.074,2.235,.325],[s*.042,2.36,.286]],s?'gold':'opal');
    plate([[-.16,2.16,.25,.022,.015],[0,2.30,.33,.096,.057],[.16,2.16,.25,.022,.015]],Y,5);
  } else if(index===1) {
    // Parallax: offset rangefinder vanes along the reconnaissance spine.
    for(const s of [-1,1]) plate([[s*.08,1.73,-.67,.016,.012],[s*.23,1.98,-.24,.073,.042],
      [s*.18,2.23,.17,.053,.034],[s*.05,2.47,.44,.008,.006]],[s,0,0],4);
    trace([[0,1.61,-.84],[0,2.09,-.22],[0,2.48,.37],[0,2.76,.65]],'opal');
  } else if(index===2) {
    // Weft: paired counter-rotating seam rails inside the folding jaws.
    for(const s of [-1,1]) {
      trace([[s*.16,1.36,-.56],[s*.30,1.76,-.13],[s*.24,2.16,.34],[s*.10,2.46,.76]]);
      plate([[s*.11,1.69,-.20,.017,.012],[s*.31,1.96,.08,.071,.043],
        [s*.22,2.20,.36,.049,.032],[s*.06,2.42,.60,.007,.005]],[s,0,0],4);
    }
  } else if(index===3) {
    // Fulcrum: load calculator suspended in the central tripod cup.
    for(const s of [-1,1]) {
      tube(g,'shade',[[s*.12,2.30,-.12,.021],[s*.21,2.52,.05,.018],[s*.15,2.74,.20,.011]],detail?6:4,2,Y,.68);
      trace([[s*.16,2.36,-.10],[s*.23,2.58,.04],[s*.15,2.75,.18]],'gold');
    }
    plate([[0,2.34,-.14,.018,.011],[0,2.58,.04,.104,.063],[0,2.77,.19,.014,.009]],Y,4);
  } else if(index===4) {
    // Stillhouse: buried shield regulator follows the whole central split.
    for(const s of [-1,1]) {
      trace([[s*.11,.78,-1.56],[s*.18,.94,-.66],[s*.15,1.03,.21],[s*.09,.92,1.14]],s>0?'gold':'opal');
      plate([[s*.10,.79,-1.38,.014,.011],[s*.24,.94,-.56,.067,.041],
        [s*.18,1.06,.22,.061,.038],[s*.07,.92,1.09,.008,.006]],[s,0,0],4);
    }
  } else {
    // Far Chord: nested firing rails resolve its long projector barrel.
    for(const s of [-1,1]) {
      trace([[s*.13,1.54,-1.58],[s*.19,2.06,-1.07],[s*.14,2.58,-.61],[s*.05,3.02,-.30]]);
      plate([[s*.11,1.63,-1.48,.014,.01],[s*.22,2.10,-1.03,.064,.041],
        [s*.15,2.57,-.62,.052,.035],[s*.04,2.97,-.34,.007,.005]],[s,0,0],4);
    }
  }
}
export function build(index,detail=true) {
  const S=makeStudio(detail,proportions[index]);
  [votary,parallax,weft,fulcrum,stillhouse,farChord][index](S);
  foldArmature(S,index);
  heroMicrostructure(S,index);
  return S.finish();
}
// Circular cleavages form the revolving bearing, pilot bowl and stepped rims.
function gem(S,g,sections,count,skin,{phase=0,steps=4,edge,cap='shade',k=1}={}) {
  const {facet,line,detail}=S;
  const n=detail?count:min(count,8);
  const rings=sections.map(([x,y,z,w,h,a=0])=>Array.from({length:n},(_,i)=>{
    const theta=TAU*i/n+phase+a;
    return [x+cos(theta)*w,y,z+sin(theta)*h];
  }));
  for(let i=0;i<rings.length;i++) {
    const a=rings[i],b=rings[i+1];
    const center=sections[i].slice(0,3);
    const m=Array.isArray(skin)?skin[i%skin.length]:skin;
    for(let j=0;j<n;j++) {
      const l=(j+1)%n;
      if(b) {
        facet(g,m,a[j],b[j],b[l],steps,k);
        facet(g,m,a[j],b[l],a[l],steps,k);
      }
      if((i===0||!b)&&cap) facet(g,cap,center,a[j],a[l],max(1,steps-1),k,i===0?[0,-1,0]:Y);
      if(detail&&edge?.includes(i)) line(g,'gold',[a[j],a[l]],0.005,0.95);
    }
  }
  return rings;
}
function foldPilot(S) {
  const {root:g,tube,detail,line,membrane}=S;
  tube(g,'flesh',[[0,2.538,-0.08,0.093],[0,2.648,-0.036,0.048],[0,2.737,0.002,0.067],
    [0,2.784,0.013,0.025],[0,2.831,0.017,0.012]],9,3,X);
  for(const s of [-1,1]) {
    const reach=(r,h)=>[s*0.158*r,h,s*0.244*r+0.017];
    tube(g,'shell',[[0,2.751,0,0.029],[...reach(0.29,2.729),0.025],
      [...reach(0.58,2.671),0.016],[...reach(0.82,2.719),0.013],
      [...reach(1,2.714),0.011]],8,3);
    if(detail) {
      line(g,'gold',[reach(1,2.702),reach(0.93,2.673),reach(0.83,2.617)],0.003);
      for(let j=-1;j<=1;j++)
        line(g,'nerve',[reach(0.988,2.711),reach(1.049+j*0.024,2.714+j*0.004),reach(1.109+j*0.031,2.697+j*0.007)],0.0043);
    }
  }
  for(let j=0;j<(detail?13:7);j++) {
    const a=TAU*j/(detail?13:7);
    const shape=(t,v)=>{
      const r=0.141*pow(t,1.47);
      const u=v-0.5;
      const w=0.092*sin(PI*pow(t,1.53));
      return [cos(a)*r+sin(a)*u*w,2.795+0.137*sin(t*1.79)+0.031*sin(a*3)*t+u*u*w,0.013+sin(a)*r-cos(a)*u*w];
    };
    membrane(g,'petal',shape,detail?10:3,detail?4:2);
    if(detail) line(g,'ice',Array.from({length:9},(_,i)=>shape(i/8,0.5)),0.0022);
  }
}
function fulcrum(S) {
  const {root:g,rig,blade,detail,line}=S;
  const left=rig('legL',[-0.81,3.716,-0.572]),right=rig('legR',[0.189,2.382,0.473]);
  const rear=rig('legR',[0.232,2.238,-0.231]);
  const foot=(p,x,z,w,d,skew=0)=>{
    gem(S,p,[[x,0.002,z,w,d,0.14],[x,0.073,z,w*0.79,d*0.86,0.18],
      [x+skew*0.31,0.224,z+0.028,w*0.74,d*0.68],[x+skew,0.456,z+0.071,w*0.98,d*0.71,0.31],
      [x+skew,0.562,z+0.096,w*0.54,d*0.47]],7,['stone','shade','stone','ash'],{steps:4,edge:[2,3]});
    for(let j=0;j<4;j++) {
      const a=TAU*j/4+0.714;
      const prong=(r,y,l)=>[x+cos(a)*w*r+skew*y*2,y,z+sin(a)*d*r,l*w,l*d*0.61];
      blade(p,[prong(0.73,0.32,0.086),prong(0.96,0.219,0.36),
        prong(1.18,0.097,0.514),prong(1.37,0.007,0.649)],[sin(a),0,-cos(a)],
        {skin:['opal','ash','shade','opal','ash','opal'],edges:[[4,'gold',0.53]],steps:3,tip:'shade'});
    }
  };
  foot(left,-1.713,-2.358,0.216,0.281,0.032);
  foot(right,0.275,1.579,0.159,0.173,-0.011);
  foot(rear,1.689,-1.068,0.145,0.169,0.031);

  function strut(p,points,skin,normal=SIDE,width=0.007) {
    const rim=points.map(([x,y,z,w,d,spin,slip])=>[x,y,z,w*1.045,d*0.84,spin,slip]);
    blade(p,rim,normal,{skin:nacre,steps:5,k:0.82,edges:[[1,'gold'],[5,'ice',0.64]],r:width});
    const cap=points.map(([x,y,z,w,d,spin,slip])=>[x+normal[0]*d*0.49,y,z+normal[2]*d*0.49,w*0.87,d*0.92,spin,slip]);
    return blade(p,cap,normal,{skin,steps:7,k:0.86,edges:[[1,'gold',0.71],[5,'ash',1.24]],r:width});
  }
  // Far leg. The high hip is set behind the cup so the pilot stays visible.
  strut(rear,[[1.704,0.254,-1.004,0.062,0.058],[1.639,0.706,-1.021,0.091,0.128],
    [1.453,1.399,-0.902,0.142,0.173],[1.231,1.747,-0.818,0.141,0.142],
    [0.624,2.023,-0.401,0.171,0.151],[0.249,2.26,-0.174,0.097,0.083]],brightEdge,[0.399,0,-0.918]);
  blade(rear,[[1.41,1.04,-0.894,0.032,0.016],[1.328,1.416,-0.858,0.119,0.105],
    [1.074,1.741,-0.782,0.185,0.105],[0.583,2.075,-0.37,0.101,0.062]],SIDE,
    {skin:obsidian,steps:5});
  strut(right,[[0.265,0.308,1.601,0.054,0.064],[0.241,0.938,1.442,0.081,0.078,-0.093],
    [0.163,1.51,1.225,0.14,0.116,-0.21],[0.122,1.947,0.976,0.199,0.181,-0.32,0.092],
    [0.129,2.369,0.624,0.251,0.185,-0.18,0.058],[0.064,2.536,0.519,0.112,0.103]],brightEdge);
  blade(right,[[0.272,0.408,1.627,0.012,0.003],[0.249,1.413,1.409,0.128,0.11,0.022],
    [0.22,1.976,1.184,0.141,0.153,-0.127,0.093],[0.177,2.514,0.849,0.14,0.123,-0.17,0.067],
    [0.136,2.722,0.664,0.019,0.036]],SIDE,{skin:midnight,edges:[[1,'gold',0.72]],steps:7});
  // Near strider leg has a long backward elbow over a narrow, crystal tibia.
  blade(left,[[-1.697,0.324,-2.354,0.138,0.078],[-1.675,0.596,-2.253,0.22,0.192],
    [-1.601,1.006,-2.037,0.103,0.137,-0.151],[-1.461,1.537,-1.721,0.113,0.176,-0.209],
    [-1.318,1.948,-1.422,0.165,0.157],[-1.202,2.239,-1.257,0.159,0.107]],SIDE,
    {skin:nacre,steps:7,edges:[1,[5,'ice',0.59]]});
  blade(left,[[-1.726,0.546,-2.398,0.046,0.063],[-1.761,0.769,-2.299,0.184,0.166,-0.17,0.04],
    [-1.646,1.238,-2.092,0.207,0.163,-0.311,0.067],[-1.485,1.659,-1.816,0.216,0.184,-0.28,0.112],
    [-1.328,2.032,-1.455,0.179,0.146,-0.463,0.056],[-1.264,2.192,-1.208,0.035,0.038]],SIDE,
    {skin:obsidian,steps:9,edges:[[1,'gold',1.05],[5,'ice',0.55]],r:0.009});
  blade(left,[[-1.301,1.856,-1.476,0.128,0.097],[-1.238,2.174,-1.334,0.246,0.256,0.076],
    [-1.124,2.643,-1.131,0.182,0.204,0.118],[-1.028,3.132,-0.861,0.229,0.25,-0.113],
    [-0.854,3.551,-0.624,0.193,0.218],[-0.713,3.707,-0.484,0.146,0.137]],SIDE,
    {skin:nacre,steps:7,edges:[1,[5,'ice',0.69]]});
  blade(left,[[-1.406,1.976,-1.306,0.059,0.075],[-1.415,2.103,-1.224,0.249,0.173,0.04,0.08],
    [-1.32,2.615,-1.034,0.288,0.223,-0.084,-0.018],[-1.19,3.263,-0.792,0.266,0.234,-0.086,0.042],
    [-0.941,3.661,-0.623,0.177,0.159,-0.117,0.088],[-0.803,3.757,-0.476,0.042,0.028]],SIDE,
    {skin:midnight,edges:[[1,'gold',0.81],[5,'ice',0.5]],steps:9});
  blade(g,[[-0.922,3.285,-0.832,0.071,0.095],[-0.789,3.477,-0.631,0.217,0.247,-0.098,0.117],
    [-0.462,3.792,-0.213,0.259,0.297,0.055],[-0.264,3.914,0.168,0.182,0.159,-0.067],
    [-0.109,4.082,0.292,0.06,0.057]],SIDE,
    {skin:['opal','shade','opal','opal','opal','ash'],steps:8,edges:[[1,'ice'],[5,'gold',0.64]]});
  // A narrow tension brace curves between the heavy forward knee and the
  // aft fork, beyond the operator's line of sight.
  blade(g,[[-1.249,2.184,-1.264,0.059,0.039],[-0.968,2.398,-0.973,0.095,0.072,-0.118],
    [-0.574,2.483,-0.723,0.057,0.038,-0.246],[-0.281,2.452,-0.551,0.068,0.053],
    [0.003,2.366,-0.477,0.08,0.099]],[-0.685,0,0.728],
    {skin:nacre,steps:7,edges:[[1,'gold',0.74],[5,'ice',0.51]]});
  // The command cup is open on both sides, cradled between two twisted forks.
  gem(S,g,[[0.03,1.941,-0.032,0.083,0.184],[0.015,2.099,0.035,0.292,0.407,0.119],
    [0,2.268,0.008,0.427,0.606,-0.023],[0,2.438,0,0.463,0.631,0.118]],9,
    ['shade','stone','shade'],{edge:[2],steps:5});
  gem(S,g,[[0,2.216,0,0.106,0.157],[0,2.374,0,0.279,0.316,0.14],
    [0,2.55,0,0.375,0.453],[0,2.612,0,0.398,0.472,0.01]],10,['opal','crystal','opal'],
    {edge:[1,3],cap:'ash',steps:6});
  for(const s of [-1,1]) {
    blade(g,[[0.031,2.242,s*0.351,0.045,0.043],[0.031,2.509,s*0.554,0.127,0.143,0.128],
      [0.004,2.738,s*0.538,0.064,0.076,0.321],[-0.004,3.122,s*0.429,0.073,0.079],
      [-0.011,3.455,s*0.268,0.135,0.125],[0,3.604,s*0.221,0.07,0.07]],SIDE,
      {skin: s===-1?brightEdge:['opal','stone','shade','stone','ash','opal'],steps:5,edges:[1,[5,'ice',0.74]]});
    if(detail) line(g,'gold',[[0.01,2.587,s*0.442],[0.015,2.786,s*0.479],[0.012,3.18,s*0.323]],0.008,0.13,5);
  }
  gem(S,g,[[0,3.021,0.059,0.205,0.315],[0,3.089,0.051,0.257,0.352],
    [0,3.359,0.055,0.35,0.418,-0.144],[0,3.649,0.098,0.312,0.361]],7,
    ['opal','shade','stone'],{cap:'opal',steps:5,edge:[0,1]});
  blade(g,[[0,3.057,0.782,0.016,0.023],[0,3.386,0.552,0.217,0.257,0.065],
    [0,3.796,0.324,0.31,0.284,0.183,-0.094],[0,4.117,0.303,0.146,0.168,-0.08],
    [0,4.214,0.255,0.029,0.042]],SIDE,{skin:obsidian,steps:8,edges:[1,[5,'ice',0.38]]});
  blade(g,[[-0.291,3.131,-0.436,0.009,0.023],[-0.317,3.501,-0.114,0.157,0.126],
    [-0.301,3.768,0.123,0.136,0.113],[-0.079,4.111,0.251,0.05,0.043]],SIDE,
    {skin:midnight,steps:6,edges:[[5,'ice',0.59]]});
  if(detail) {
    gem(S,g,[[0,2.605,0,0.372,0.442],[0,2.631,0,0.369,0.428]],13,'opal',{cap:'shade',edge:[1],steps:3});
    for(const s of [-1,1]) {
      line(g,'gold',[[0,2.239,0.034],[s*0.261,2.364,0.052],[s*0.377,2.561,0.01]],0.0064);
      line(g,'ice',[[s*0.238,3.13,0.064],[s*0.173,3.051,0.031],[s*0.047,3.019,0.043]],0.0056);
    }
  }
  foldPilot(S);
}
// A broad detached flake, fully closed front to back. Each boundary point gives
// its own cleavage depth, so the folded crystal rim can taper into the parent rock.
function flake(S,g,rim,front,back,{outer='stone',inner='shade',edge='opal',gold=[],white=[],steps=12,k=1}={}) {
  const {facet,line,detail}=S;
  const n=rim.length;
  const pick=(m,j)=>Array.isArray(m)?m[j%m.length]:m;
  const seams=(m,a,b,r)=>line(g,m,[a,b],detail?r:0.014,0.97);
  for(let i=0;i<n;i++) {
    const [a,b]=rim[i],[c,d]=rim[(i+1)%n];
    const out=unit(sub(mix(a,c,0.5),mix(front,back,0.5)));
    const main=pick(outer,i);
    facet(g,main,front,a,c,steps,k,sub(front,back));
    facet(g,pick(inner,i),back,b,d,max(3,steps-3),k,sub(back,front));
    const side=pick(edge,i);
    facet(g,side,a,b,c,max(2,steps-4),k,out);
    facet(g,side,b,c,d,max(2,steps-4),k*0.81,out);
    if(gold.includes(i)) seams('gold',a,c,0.0065);
    if(white.includes(i)) seams('ice',b,d,0.0043);
    if(detail) {
      if(i%3===0) line(g,main==='stone'?'ash':'opal',[a,mix(a,front,0.41),mix(a,front,0.88)],0.0026,0.02);
      if(i%4===1) line(g,'gold',[a,mix(a,b,0.16),mix(a,b,0.94)],0.0036,0.07);
    }
  }
}
function parallax(S) {
  const {root:g,line,blade,detail,membrane,rig}=S;
  const near=[
    [[-0.046,0.013,-2.675],[-0.011,0.019,-2.659]],
    [[-0.243,0.757,-1.837],[0.146,0.847,-1.928]],
    [[-0.339,1.415,-1.035],[0.247,1.621,-0.948]],
    [[-0.295,1.834,-0.306],[0.181,2.017,-0.258]],
    [[-0.176,2.091,0.324],[0.223,2.188,0.261]],
    [[-0.189,1.49,0.192],[0.208,1.415,0.007]],
    [[-0.359,1.049,-0.655],[0.19,0.749,-0.877]],
    [[-0.222,0.603,-1.54],[0.114,0.335,-1.968]]
  ];
  flake(S,g,near,[-0.646,1.214,-0.889],[0.456,1.408,-0.812],{
    outer:['stone','stone','ash','stone','shade','stone','shade','stone'],
    edge:['ash','stone','stone','ash','shade','opal','opal','crystal'],gold:[0,5,7],white:[2,3,6],steps:16,k:0.83});
  blade(g,[[-0.013,0.9,-1.431,0.009,0.014],[-0.051,1.071,-0.946,0.092,0.089],
    [-0.022,1.214,-0.228,0.136,0.131],[0.014,1.328,0.151,0.129,0.074],
    [0.02,1.333,0.243,0.073,0.036]],SIDE,{skin:nacre,edges:[[1,'gold'],[5,'ice']],steps:7});
  blade(g,[[0.055,1.453,-0.222,0.136,0.149],[0.138,1.577,0.092,0.122,0.133],
    [0.189,1.638,0.447,0.011,0.008]],SIDE,{skin:brightEdge,edges:[[5,'ice']],steps:6});

  const far=[
    [[0.048,2.061,-0.478],[0.137,2.014,-0.469]],
    [[0.092,2.338,-0.068],[0.392,2.458,-0.063]],
    [[0.113,2.953,0.827],[0.435,3.058,0.768]],
    [[0.142,3.224,1.484],[0.363,3.359,1.484]],
    [[0.079,3.764,2.868],[0.097,3.77,2.858]],
    [[0.018,3.042,1.815],[0.391,2.918,1.724]],
    [[-0.067,2.636,1.289],[0.471,2.462,1.198]],
    [[-0.043,2.147,0.499],[0.398,2.054,0.287]],
    [[0.035,1.889,0.082],[0.276,1.879,0.05]]
  ];
  flake(S,g,far,[-0.243,2.587,1.048],[0.693,2.719,1.068],{
    outer:['stone','stone','stone','ash','stone','shade','shade','stone','shade'],
    edge:['stone','ash','ash','ash','opal','shade','opal','stone','ash'],gold:[0,3,4,8],white:[1,2,3],steps:15,k:0.85});
  blade(g,[[0.252,1.547,0.52,0.009,0.006],[0.232,2.064,0.781,0.126,0.096],
    [0.188,2.396,1.073,0.138,0.104],[0.217,2.723,1.531,0.064,0.074],
    [0.197,2.908,1.729,0.007,0.005]],SIDE,
    {skin:nacre,edges:[1,[5,'ice',0.79]],steps:9});
  if(detail) {
    for(const [rim,i,m] of [[near,0,'gold'],[near,1,'ice'],[near,3,'ice'],[far,2,'ice'],[far,3,'ice']]) {
      const [a,b]=rim[i],[c,d]=rim[i+1];
      line(g,m,[a,mix(b,d,0.44),d],0.0042);
      line(g,m,[a,mix(a,c,0.48),c],0.0051);
    }
  }
  // The scout's paired lenses have a convex light-facing surface, a narrow bevel
  // and a displaced, subdued echo. A compressed reflected horizon runs through both.
  const lenses=rig('pulse',[0,1.757,1.602]);
  for(const ghost of [false,true]) {
    const center=ghost?[0.839,1.804,1.786]:[-0.384,1.909,1.584];
    const axisA=unit([0.144,0.839,0.529]),norm=unit([-1,0.11,-0.039]),axisB=unit(cross(norm,axisA));
    const lens=(a,r,back=false)=>{
      const h=sqrt(max(0,1-r*r));
      return plus(plus(plus(center,axisA,(ghost?0.822:1.023)*cos(a)*r),axisB,0.339*sin(a)*r),norm,(back?-1:1)*0.143*h);
    };
    const color=(u,v)=>{
      const a=u*TAU;
      const y=v*(cos(a)*0.839+sin(a)*0.138);
      const b=v*sin(a),x=v*cos(a);
      const h=y+0.029*sin(18*b+7*x)+0.017*sin(35*b+5*x)+0.076*v*v-0.037;
      const f=0.067*sin(a*3)+b*0.39+x*0.33+0.084*sin(11*b)+v*0.094;
      const sky=mix(linear(0xe6be96),linear(0x79789c),min(1,abs(h)*1.4));
      const rock=mix(linear(0x171728),linear(0x4a4053),0.49+0.44*cos(13*x-12*b));
      const land=mix(rock,linear(0x9ba0ba),0.29+0.21*sin(61*h+1.6*sin(b*6)));
      const base=h>0?sky:h>-0.18?rock:land;
      const color=mix(base,spectral(f),min(1,0.062+0.53*v*v+0.072*sin(14*b-32*x)));
      return mul(mix(color,light,pow(v,10)*0.51),ghost?0.37:0.61);
    };
    const n=detail?137:22,radial=detail?49:6;
    for(const back of [false,true]) {
      if(ghost&&back) continue;
      // The reflected scout is a near-black shock-glass echo. Feeding it the
      // same bright landscape sample as the primary lens made it look like a
      // second white paper hull rather than a displaced refraction.
      membrane(lenses,ghost?'field':'lens',(u,v)=>lens(TAU*u,v,back),n,radial,
        (u,v)=>mul(color(u,v),ghost?.075:.43),!back);
    }
    if(detail) {
      const curve=(r,a,b,m,radius,k=1)=>line(lenses,m,Array.from({length:37},(_,i)=>lens(a+(b-a)*i/36,r)),radius,0.12,1,k);
      if(!ghost) {
        curve(1,0,TAU,'gold',0.0069);
        curve(0.993,-2.887,-0.617,'gold',0.0091);
        curve(0.997,2.72,4.18,'ice',0.012);
        curve(0.988,0.04,1.27,'ice',0.009);
        curve(0.961,0.571,1.97,'opal',0.0054);
      } else {
        curve(0.99,-0.72,1.69,'crystal',0.0035,0.63);
        curve(0.99,2.62,4.1,'crystal',0.0035,0.56);
      }
    }
  }
}
function weft(S) {
  const {root:g,rig,blade,line,detail,membrane}=S;
  const stoneSkin=['stone','opal','shade','stone','ash','stone'];
  const brightSkin=['opal','opal','stone','shade','opal','crystal'];
  const backJaw=rig('hover',[0,2.067,-0.966]);
  const frontJaw=rig('recoil',[0,1.207,1.756]);
  // Two long, inward-facing counterweights emerge from the fractured bearing.
  blade(backJaw,[[0.051,2.176,-1.124,0.141,0.144],[0.009,2.434,-0.79,0.211,0.181,-0.14,0.088],
    [-0.103,2.894,-0.218,0.241,0.216,-0.162,0.078],[-0.077,3.281,0.157,0.152,0.145,-0.141],
    [0.019,3.531,0.428,0.091,0.056],[0.025,3.655,0.559,0.017,0.019]],SIDE,
    {skin:stoneSkin,steps:10,edges:[[1,'gold',1.22],[5,'ice',0.64]],r:0.0074});
  blade(backJaw,[[0.193,2.39,-0.79,0.104,0.097],[0.184,2.605,-0.362,0.201,0.216,0.118],
    [0.178,2.94,-0.096,0.224,0.174,0.201],[0.159,3.224,0.167,0.145,0.117,0.123],
    [0.108,3.623,0.572,0.033,0.026]],SIDE,
    {skin:nacre,steps:9,edges:[[1,'gold'],[5,'ice',0.61]]});
  blade(backJaw,[[0.157,2.526,-0.411,0.009,0.01],[0.097,2.689,-0.122,0.128,0.104],
    [0.105,2.727,-0.052,0.123,0.112,-0.059],[0.089,2.527,0.075,0.073,0.073,-0.132],
    [0.063,2.406,0.096,0.021,0.018]],SIDE,{skin:nacre,steps:7,edges:[[5,'ice']]});
  blade(backJaw,[[0.154,2.653,-0.914,0.009,0.011],[0.049,2.941,-0.545,0.145,0.128],
    [-0.027,3.366,-0.198,0.146,0.134,-0.116,0.078],[-0.016,3.535,0.196,0.082,0.057,-0.13,0.018],
    [0.011,3.693,0.548,0.016,0.007]],SIDE,{skin:['opal','ash','shade','opal','opal','opal'],steps:7,edges:[[5,'ice']]});
  blade(backJaw,[[0.007,2.056,-1.152,0.118,0.102],[-0.059,1.513,-1.229,0.141,0.157,-0.061],
    [-0.067,0.863,-1.528,0.162,0.141,-0.104,-0.091],[-0.052,0.522,-1.628,0.103,0.094],
    [-0.032,0.112,-1.561,0.049,0.053],[0,0.01,-1.51,0.023,0.013]],SIDE,
    {skin:['stone','opal','ash','stone','opal','opal'],steps:10,edges:[[1,'ice',0.62],[5,'gold',1.36]]});
  blade(backJaw,[[0.116,1.873,-1.111,0.109,0.125],[0.106,1.409,-1.108,0.145,0.145,-0.03],
    [0.051,0.843,-1.355,0.171,0.139,-0.176,-0.087],[0.046,0.474,-1.484,0.074,0.084],
    [0.026,0.031,-1.496,0.023,0.023]],SIDE,{skin:nacre,steps:7,edges:[1,[5,'gold']]});
  blade(backJaw,[[0.044,1.403,-1.125,0.075,0.061],[0.099,1.202,-0.991,0.151,0.111,-0.147],
    [0.044,1.093,-0.843,0.079,0.069],[0.024,1.069,-0.562,0.074,0.056],
    [0.011,1.162,-0.459,0.006,0.003]],SIDE,{skin:nacre,steps:6,edges:[[5,'ice']]});
  // The knuckle is a cluster of interlocking, separately cleaved polyhedra.
  gem(S,backJaw,[[0,1.677,-1.004,0.246,0.312,0.19],[0,1.962,-0.974,0.461,0.495,0.57],
    [0,2.222,-1.03,0.358,0.493,0.11],[0,2.427,-1.108,0.217,0.281,0.45]],6,
    ['shade','stone','stone'],{cap:'stone',steps:8,edge:[0]});
  blade(backJaw,[[-0.051,2.043,-1.446,0.094,0.064],[-0.201,2.174,-1.241,0.159,0.201,0.34],
    [-0.225,2.352,-1.048,0.187,0.176,0.217,-0.054],[-0.139,2.559,-0.952,0.035,0.042]],SIDE,
    {skin:midnight,steps:7,edges:[[1,'gold',0.61],[5,'ice',0.58]]});
  blade(backJaw,[[-0.111,1.656,-1.259,0.064,0.082],[-0.177,1.776,-1.078,0.218,0.182],
    [-0.219,1.911,-0.916,0.213,0.221,0.193,0.09],[-0.113,2.13,-0.681,0.124,0.145],
    [-0.064,2.183,-0.569,0.02,0.011]],SIDE,{skin:obsidian,steps:7,edges:[[1,'gold',0.71]]});
  // The opposing fork floats without a solid bridge across its field.
  blade(frontJaw,[[0.026,0.844,0.101,0.012,0.01],[0.025,0.792,0.492,0.074,0.093,-0.19],
    [-0.013,0.833,1.068,0.131,0.174,-0.19],[0.022,0.947,1.636,0.233,0.251,-0.257,0.077],
    [0.076,0.934,1.942,0.228,0.218,-0.187,-0.054],[0.073,0.862,2.127,0.038,0.029]],SIDE,
    {skin:obsidian,edges:[[1,'gold'],[5,'ice',0.52]],steps:9,k:0.8});
  blade(frontJaw,[[-0.032,0.883,0.122,0.017,0.01],[-0.053,0.873,0.547,0.067,0.115,-0.027],
    [-0.075,0.991,1.064,0.122,0.182,-0.089],[-0.068,1.205,1.555,0.158,0.196,-0.143,0.098],
    [-0.052,1.118,1.867,0.129,0.108,-0.098],[0.011,0.881,2.089,0.02,0.018]],SIDE,
    {skin:nacre,edges:[[1,'gold',1.21],[5,'ice',0.68]],steps:9});
  blade(frontJaw,[[0.051,0.847,2.13,0.02,0.019],[0.02,1.113,1.956,0.185,0.164,-0.13,0.084],
    [-0.016,1.45,1.836,0.221,0.131,-0.241],[0.002,1.798,1.714,0.156,0.131,-0.219],
    [0.038,2.098,1.492,0.107,0.095,-0.24],[0.057,2.376,1.253,0.036,0.024]],SIDE,
    {skin:stoneSkin,steps:9,edges:[1,[5,'gold',0.85]]});
  blade(frontJaw,[[0.033,1.112,1.419,0.011,0.016],[0.012,1.375,1.588,0.072,0.099],
    [-0.01,1.576,1.676,0.098,0.151,-0.117],[-0.036,1.801,1.652,0.128,0.149,-0.124],
    [-0.021,2.099,1.491,0.089,0.119,-0.131],[0.014,2.336,1.255,0.041,0.047]],SIDE,
    {skin:brightSkin,steps:8,edges:[[1,'ice'],[5,'gold',0.72]]});

  const field=rig('pulse',[0,1.608,0.287]);
  const focus=(t,v)=>{
    const u=2*v-1;
    const h=0.224+0.519*pow(1-t,3.48)+0.201*pow(t,4.01);
    const p=0.036*sin(2*PI*t+0.4)+0.013*cos(4*PI*t);
    const bow=pow(abs(u),2.4)*(0.217*(1-t)-0.145*t);
    return [0.052+0.237*cos(u*PI+t*2.64)+0.106*sin(6.11*t),
      1.686+p+u*h+0.169*(1-t)**3,-1.074+t*2.754+bow];
  };
  membrane(field,'field',focus,detail?157:22,detail?69:11,(t,v)=>{
    const u=v*2-1,r=abs(u);
    const mountains=0.19*abs(sin(19*t+1.23))+0.067*sin(37*t)+0.029*sin(147*t);
    const horizon=0.113*cos(t*7.41)-0.06;
    const elevation=u-horizon;
    const air=mix(linear(0xad866a),linear(0x303043),max(0,min(1,elevation*1.6)));
    const land=mix(linear(0x211c2b),linear(0x57516b),0.47+0.31*sin(64*elevation+3*sin(8*t)));
    const floor=mix(linear(0x4c4551),linear(0xb99d7f),0.36+0.187*sin(106*elevation+0.62*cos(45*t+22*u)));
    const base=elevation>mountains?air:elevation>0?land:floor;
    const fringe=pow(max(0,(r-0.677)*3.1),3.3);
    return mul(mix(base,spectral((1-r)*4.1+0.064*sin(11*t),bloom),fringe),0.66+0.41*fringe);
  });
  if(detail) {
    for(const v of [0,1]) {
      line(field,'crystal',Array.from({length:64},(_,i)=>focus(i/63,v)),0.0032,0.04,1,0.61);
      for(const end of [0,1]) line(field,'gold',Array.from({length:19},(_,i)=>focus(end+(end?-1:1)*0.013*i,v)),0.0024,0.04);
    }
  }
}
function stillhouse(S) {
  const {root:g,detail,blade,membrane,line,rig}=S;
  // A split hull. The outer keels leave a narrow cleft framing the bright core.
  const hull=[[-0.007,0.714,-2.508,0.464,0.075],[-0.009,0.71,-1.781,0.911,0.281],
    [0,0.636,-0.959,1.019,0.464],[0,0.593,-0.308,0.986,0.548],
    [0,0.695,0.591,0.827,0.399],[0,0.718,1.472,0.467,0.248],
    [0,0.747,2.234,0.192,0.098],[0,0.748,2.696,0.019,0.013]];
  blade(g,hull,Y,{skin:['stone','opal','shade','stone','opal','ash'],steps:8,edges:[[1,'gold'],[5,'gold']],r:0.009});
  for(const s of [-1,1]) {
    const normal=[s,0,0];
    const rim=[
      [[0.987,0.539,-1.724],[0.482,0.534,-1.924]],
      [[0.984,1.394,-0.923],[0.519,1.265,-1.014]],
      [[0.913,1.318,-0.231],[0.267,1.314,-0.319]],
      [[0.821,1.213,0.64],[0.19,1.271,0.571]],
      [[0.568,1.037,1.534],[0.152,1.106,1.411]],
      [[0.047,0.742,2.691],[0.012,0.721,2.678]],
      [[0.486,0.717,1.322],[0.189,0.543,1.261]],
      [[0.711,0.699,0.385],[0.316,0.49,0.411]],
      [[0.876,0.648,-0.481],[0.52,0.418,-0.391]],
      [[0.994,0.473,-1.163],[0.717,0.314,-1.177]]
    ].map(c=>c.map(([x,y,z])=>[x*s,y,z]));
    flake(S,g,rim,[s*1.117,0.977,0.006],[s*0.106,0.967,-0.14],
      {outer:['stone','stone','ash','stone','stone','shade','shade','stone','shade','shade'],
      edge:['opal','ash','ash','ash','stone','opal','opal','crystal','shade','stone'],
      gold:[0,5,6,9],white:[1,2,3],steps:12,k:0.72});
    blade(g,[[s*0.731,0.296,-0.805,0.018,0.011],[s*0.814,0.501,-0.369,0.117,0.183],
      [s*0.788,0.586,0.02,0.116,0.206],[s*0.635,0.621,0.712,0.066,0.121],
      [s*0.481,0.721,1.673,0.011,0.004]],normal,{skin:nacre,steps:6,edges:[[5,'gold']]});
    blade(g,[[s*0.6,0.493,-2.418,0.058,0.01],[s*0.771,0.669,-1.963,0.194,0.175],
      [s*0.814,0.998,-1.384,0.204,0.196],[s*0.696,1.128,-0.916,0.133,0.091],
      [s*0.612,1.239,-0.62,0.052,0.021]],normal,{skin:nacre,steps:7,edges:[[1,'gold'],[5,'ice',0.56]]});
    blade(g,[[s*0.45,0.979,-2.367,0.012,0.011],[s*0.571,1.06,-2.111,0.105,0.122],
      [s*0.641,1.12,-1.63,0.146,0.167],[s*0.638,1.174,-1.067,0.091,0.057]],normal,
      {skin:brightEdge,steps:6,edges:[1]});
    blade(g,[[s*0.297,0.081,-0.661,0.023,0.014],[s*0.46,0.271,-0.368,0.123,0.134],
      [s*0.501,0.419,0.089,0.172,0.177],[s*0.495,0.482,0.537,0.084,0.064]],normal,
      {skin:['stone','opal','opal','shade','shade','opal'],steps:6,edges:[1,[5,'gold']]});
  }
  gem(S,g,[[0,1.128,-0.367,0.67,1.003,0.098],[0,1.249,-0.391,0.587,0.932,-0.057],
    [0,1.426,-0.418,0.374,0.567,0.074],[0,1.771,-0.371,0.194,0.492,-0.141]],7,
    ['shade','stone','stone'],{cap:'ash',edge:[1,3],steps:5});
  const shields=rig('pulse',[0,1.258,-0.221]);
  const planes=[
    [[0.231,0.991,-2.256],[0.397,1.191,-1.091],[0.595,2.085,-0.632],[0.521,1.613,-1.984]],
    [[0.218,1.363,-1.589],[0.268,1.447,0.113],[0.78,2.893,1.042],[0.663,2.393,-0.967]],
    [[-0.637,1.363,-0.547],[-0.598,1.284,1.981],[-0.036,3.91,2.873],[-0.153,3.411,1.106]]
  ];
  for(const [i,[a,b,c,d]] of planes.entries()) {
    // Slight convexity separates the impact sparks from the optical reflection.
    const panel=(u,v)=>plus(mix(mix(a,b,u),mix(d,c,u),v),X,-0.103*sin(PI*u)*sin(PI*v));
    const n=detail?(i===2?95:53):10;
    membrane(shields,'sail',panel,n,n,(u,v)=>{
      const p=panel(u,v),q=0.998*u-0.481*v+0.033*sin(18*u+7*v)+0.021*cos(11*u+v);
      const edge=pow(max(abs(2*u-1),abs(2*v-1)),9);
      const opal=spectral(q+0.121*cos(5.42*v+2.46*i)+0.026*sin(35*q),bloom);
      const band=0.233*pow(0.5+0.5*sin(39*q+2.46*v),3);
      const bronze=mix(linear(0x8f725e),linear(0xffb24c),0.08+0.31*edge);
      const body=mix(bronze,opal,0.24+band+0.119*hash(p));
      const gleam=pow(1-u,5)*pow(1-v,4)+pow(u,9)*v;
      return mul(mix(body,linear(0xffb84e),0.23*edge),0.358+1.02*gleam+0.485*edge);
    });
    const corners=[a,b,c,d,a];
    for(let j=0;j<4;j++) {
      const start=corners[j],end=corners[j+1];
      line(shields,'gold',[start,mix(start,end,0.54),end],i===2?0.0076:0.0054,0.82);
      if(detail) {
        line(shields,'fire',[start,mix(start,end,0.084),mix(start,end,0.269)],0.0059,0.07);
        line(shields,'fire',[end,mix(end,start,0.18),mix(end,start,0.314)],0.0046,0.07);
        if(i===2) {
          const center=panel(0.5,0.5);
          line(shields,'arc',[mix(start,center,0.003),mix(mix(start,end,0.52),center,0.003),mix(end,center,0.003)],0.0027);
        }
      }
    }
    if(i===2) for(const [u,v,w] of [[0.478,0.314,1.12],[0.531,0.552,0.98],[0.659,0.682,0.93],[0.834,0.41,0.78],[0.802,0.201,0.63]]) {
      const pos=plus(panel(u,v),X,-0.061);
      const local=(x,y,z)=>plus(pos,[x,y,z],w);
      blade(shields,[[...local(-0.018,-0.037,-0.063),0.019*w,0.012*w],[...local(-0.021,-0.008,-0.011),0.041*w,0.042*w,0.32],
        [...local(0,0.026,0.033),0.038*w,0.029*w],[...local(0.037,0.048,0.076),0.011*w,0.008*w]],SIDE,
        {skin:midnight,steps:3,edges:[[5,'gold',0.72]],r:0.005});
      if(detail) {
        const wave=(t,l)=>local(0.036*t,0.016+0.19*t+l*0.048*sin(PI*t)*(1.43-t),0.033+0.437*t);
        membrane(shields,'sail',(t,l)=>wave(t,2*l-1),16,7,
          (t,l)=>mul(linear(0xffb838),1.46*pow(1-t,2)+0.17*abs(2*l-1)));
        for(const j of [-1,0,1]) {
          line(shields,j===0?'gold':'sail',Array.from({length:11},(_,q)=>wave(q/10*(j===0?0.736:1),j)),j===0?0.0073:0.0048,0.05);
        }
        line(shields,'sail',Array.from({length:20},(_,q)=>{
          const t=1.6*PI*q/19-0.37;
          return local(0.009,0.081*sin(t)+0.054*cos(t),0.138*cos(t));
        }),0.004,0.04);
      }
    }
  }
}
function farChord(S) {
  const {root:g,detail,blade,line,membrane,rig}=S;
  // Low, wide projector plinth with an unbroken luminous skirt.
  const {facet}=S;
  for(const s of [-1,1]) {
    // Each radial section runs from the foot of the projector to the central ridge.
    const strata=[
      [[0,0.052,-2.949],[0,0.094,-2.823],[0,0.352,-2.304],[0,0.451,-2.134]],
      [[0.932,0.032,-2.127],[0.946,0.097,-2.061],[0.671,0.407,-1.857],[0.488,0.609,-1.516]],
      [[1.338,0.037,-1.443],[1.263,0.083,-1.303],[1.00,0.476,-1.272],[0.767,0.758,-0.657]],
      [[1.547,0.031,-0.887],[1.51,0.062,-0.889],[1.307,0.403,-0.466],[0.859,0.829,-0.103]],
      [[1.53,0.042,-0.133],[1.467,0.111,0.021],[1.293,0.375,0.138],[0.968,0.814,0.297]],
      [[1.361,0.041,0.984],[1.348,0.071,0.971],[1.086,0.354,1.496],[0.712,0.67,1.313]],
      [[1.064,0.055,1.689],[1.051,0.107,1.756],[0.736,0.262,2.021],[0.464,0.428,1.97]],
      [[0.533,0.033,2.381],[0.451,0.097,2.338],[0.358,0.204,2.485],[0.214,0.293,2.451]],
      [[0,0.026,2.91],[0,0.082,2.88],[0,0.134,2.748],[0,0.256,2.609]]
    ].map(slice=>slice.map(([x,y,z])=>[s*x,y,z]));
    for(let i=0;i<strata.length-1;i++) {
      const left=strata[i],right=strata[i+1];
      const palette=[['stone','opal','opal'],['stone','opal','opal'],['shade','opal','opal'],
        ['stone','opal','opal'],['stone','opal','opal'],['stone','shade','opal'],['stone','stone','opal'],['shade','stone','opal']][i];
      for(let j=0;j<3;j++) {
        const a=left[j],b=left[j+1],c=right[j+1],d=right[j];
        const out=unit([s,0.44,(i-3)*0.46]),m=palette[j];
        const n=j===0?5:14,k=j===0?0.92:0.51;
        if((i+j)%2) {
          facet(g,m,a,b,c,n,k,out);
          facet(g,m,a,c,d,n,k*0.83,out);
        }else {
          facet(g,m,a,b,d,n,k*0.94,out);
          facet(g,m,b,c,d,n,k*0.81,out);
        }
        if(detail&&(j===1||j===2&&i%2===1)) {
          line(g,j===1?'gold':'ice',[a,d],j===1?0.0048:0.003,0.91);
          if(j===1&&i<5)line(g,'ice',[a,b],0.0034,0.94);
        }
      }
      facet(g,'shade',left[0],right[0],[0,0,0],4,0.87,[0,-1,0]);
      facet(g,'stone',left[3],right[3],[0,0.782,0],8,0.73,Y);
      if(detail) line(g,'gold',[left[3],right[3]],0.005,0.92);
    }
    blade(g,[[s*0.769,0.689,-0.886,0.084,0.031],[s*0.727,0.81,-0.388,0.13,0.063],
      [s*0.728,0.827,0.302,0.122,0.084],[s*0.747,0.823,0.778,0.084,0.056]],Y,
      {skin:midnight,steps:5,edges:[[1,'gold']]});
    blade(g,[[s*0.707,0.776,0.857,0.102,0.059],[s*0.688,0.769,1.387,0.105,0.063],
      [s*0.513,0.603,1.844,0.112,0.041]],Y,{skin:midnight,steps:4,edges:[5]});
    blade(g,[[s*0.474,0.143,-2.316,0.07,0.067],[s*0.407,0.703,-2.207,0.169,0.131,0.096],
      [s*0.368,1.003,-2.1,0.141,0.137,0.131],[s*0.287,1.068,-1.944,0.02,0.021]],SIDE,
      {skin:nacre,steps:6,edges:[1]});
    blade(g,[[s*0.71,0.624,-0.612,0.194,0.12],[s*0.694,1.182,-0.466,0.115,0.118,-0.157],
      [s*0.623,1.782,-0.252,0.037,0.06]],SIDE,
      {skin:brightEdge,steps:5,edges:[[1,'gold'],[5,'ice']]});
    blade(g,[[s*0.56,0.626,1.116,0.212,0.138],[s*0.521,1.032,0.974,0.133,0.094],
      [s*0.445,1.425,0.824,0.018,0.027]],SIDE,{skin:midnight,steps:5,edges:[1]});
  }
  const source=rig('recoil',[0,0.614,-1.375]);
  const tower=rim=>rim.map(pair=>pair.map(([x,y,z])=>[x*1.47,y,z]));
  const rearRim=[
    [[-0.452,0.448,-2.007],[0.422,0.398,-2.196]],
    [[-0.427,1.281,-1.696],[0.467,1.344,-1.777]],
    [[-0.381,2.105,-1.383],[0.421,2.237,-1.312]],
    [[-0.27,3.171,-0.867],[0.311,3.244,-0.844]],
    [[-0.098,3.806,-0.508],[0.108,3.793,-0.469]],
    [[-0.054,4.192,-0.252],[0.017,4.217,-0.245]],
    [[-0.115,3.366,-0.347],[0.174,3.318,-0.194]],
    [[-0.221,2.655,-0.48],[0.242,2.782,-0.248]],
    [[-0.271,2.346,-0.602],[0.214,2.284,-0.321]],
    [[-0.436,1.371,-0.698],[0.376,1.366,-0.419]],
    [[-0.5,0.93,-0.756],[0.394,0.794,-0.554]],
    [[-0.511,0.584,-1.502],[0.431,0.438,-1.433]]
  ];
  flake(S,source,tower(rearRim),[-0.829,1.976,-1.074],[0.784,2.025,-1.103],
    {outer:['stone','stone','stone','stone','ash','shade','shade','stone','shade','stone','stone','stone'],
      inner:['stone','stone','ash','stone','ash','stone','shade','stone','stone','shade','stone','shade'],
      edge:['stone','stone','ash','ash','ash','opal','opal','opal','opal','opal','stone','shade'],
      steps:13,gold:[4,5,6,7,9,11],white:[2,3,4,5,7,9],k:0.76});
  blade(source,[[0.019,0.744,-0.693,0.172,0.17],[0.009,1.634,-0.446,0.146,0.185,-0.048],
    [0.003,2.287,-0.347,0.147,0.139,-0.069],[0.013,2.897,-0.232,0.091,0.079],
    [0.019,3.491,-0.188,0.074,0.061],[0.012,4.196,-0.238,0.018,0.006]],SIDE,
    {skin:nacre,steps:7,edges:[[5,'gold'],[1,'ice',0.54]]});
  blade(source,[[-0.401,0.741,-0.986,0.08,0.082],[-0.349,1.294,-0.815,0.175,0.153],
    [-0.308,1.884,-0.701,0.158,0.136,-0.12],[-0.179,2.451,-0.556,0.063,0.031]],SIDE,
    {skin:midnight,steps:6,edges:[[1,'gold']]});
  const jaw=[
    [[-0.271,0.528,1.827],[0.337,0.539,1.692]],
    [[-0.249,1.023,1.642],[0.276,1.116,1.193]],
    [[-0.319,1.783,1.291],[0.258,1.817,0.98]],
    [[-0.27,2.483,1.128],[0.239,2.417,0.768]],
    [[0.01,2.554,1.672],[0.319,2.48,1.524]],
    [[-0.264,1.966,2.104],[0.257,1.924,1.933]],
    [[-0.417,1.209,2.294],[0.318,1.284,2.193]],
    [[-0.418,0.342,2.578],[0.432,0.394,2.29]]
  ];
  flake(S,g,tower(jaw),[-0.725,1.634,1.86],[0.791,1.72,1.641],
    {outer:['stone','shade','shade','stone','stone','stone','shade','shade'],inner:'stone',
    edge:['opal','opal','opal','stone','ash','stone','stone','shade'],gold:[1,2,7],white:[0,1,2,3],steps:12,k:0.83});
  blade(g,[[0.009,0.58,1.543,0.13,0.114],[0.019,0.988,1.424,0.169,0.194,-0.097],
    [0.038,1.693,1.107,0.141,0.179,-0.112],[0.02,2.116,0.932,0.122,0.131,-0.139],
    [0.011,2.431,0.903,0.041,0.058]],SIDE,{skin:nacre,steps:7,edges:[[5,'gold']]});
  const start=[0,3.257,-0.143],end=[0,2.968,2.928];
  const beam=rig('pulse',start);
  const ray=(u,v)=>plus(mix(start,end,u),[sin(TAU*v),cos(TAU*v),cos(TAU*v)*0.096],
    0.029*pow(max(0,sin(PI*u)),0.49));
  const hues=[0x78c7fc,0xeb9969,0x88edff,0xfcd072,0xf79d84,0xa2c5ff,0xffb26e,0xfcdee4].map(linear);
  membrane(beam,'spectral',ray,detail?141:20,detail?9:4,
    (u,v)=>mul(spectral(u*1.67+0.069*sin(15*u)+0.034*v,hues),1.28+0.58*sin(36*u)));
  if(detail) {
    line(source,'gold',[[-0.121,3.589,-0.32],start,[-0.099,2.733,-0.304]],0.0096);
    line(beam,'ice',[start,mix(start,end,0.52),end],0.0039);
  }
}
