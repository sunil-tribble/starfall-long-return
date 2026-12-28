import { dressSerein } from './serein-regalia.js';

// Serein Clade · mobile brood. All lengths are in sculpt coordinates.
// Y up, teeth and claws point down +Z. The outer cuticle, contractile
// tissue and weathered bone each carry their own scale of relief.
const T = globalThis.THREE;
const {sin,cos,abs,max,min,PI} = Math, tau=2*PI, sides=[-1,1];
const add=([a,b,c],[x,y,z])=>[a+x,b+y,c+z];
const sub=([a,b,c],[x,y,z])=>[a-x,b-y,c-z];
const mul=([x,y,z],k)=>[x*k,y*k,z*k];
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const norm=p=>mul(p,1/(Math.hypot(...p)||1));
const mix=(a,b,t)=>a.map((q,i)=>q*(1-t)+b[i]*t);
const clamp=t=>max(0,min(t,1));
const X=[1,0,0], Y=[0,1,0], Z=[0,0,1];
const pal=new Map();
function rgb(c) {
  if(Array.isArray(c)) return c;
  if(!pal.has(c)) pal.set(c,new T.Color().setRGB(((c>>16)&255)/255,((c>>8)&255)/255,(c&255)/255).convertSRGBToLinear().toArray());
  return pal.get(c);
}
function grad(p,t) {
  if(!Array.isArray(p)) return rgb(p);
  const s=clamp(t)*(p.length-1), i=min(p.length-2,Math.floor(s));
  return mix(rgb(p[i]),rgb(p[i+1]),s-i);
}
function spline(P,t){
  const n=P.length-1,k=clamp(t)*n,i=min(n-1,Math.floor(k)),w=k-i;
  const a=P[max(i-1,0)],b=P[i],c=P[i+1],d=P[min(n,i+2)];
  return b.map((v,j)=>v+w*.5*((c[j]-a[j])+w*((2*a[j]-5*v+4*c[j]-d[j])+w*(3*(v-c[j])+d[j]-a[j]))));
}

const bone=0xc2966a, horn=0x815238, ivory=0xe8c497, worn=0xa27960, ash=0x69544c,
      rust=0x813d2d, gum=0x702728, liver=0x40191b, raw=0x732931, meat=0x55272a,
      hide=0x543836, soot=0x2b2020, granite=0x463c3b, basalt=0x251f21, wet=0x280609, red=0x8e1319;
const marrow=[hide,horn,ivory,bone,ivory], scale=[soot,granite,0x67524a,0x423538,ash],
      tendon=[soot,hide,meat,raw,hide,soot], barb=[hide,granite,basalt,0x131115,ash],
      tooth=[0x572421,0xb28253,0xe0bd94,0xc79f70,ivory],
      wound=[liver,red,0x51080c,red,wet];
const signal=v=>{const n=sin(v*213.1+18.53)*543.8951;return n-Math.floor(n);};
function stain([x,y,z]){
  return sin(.125*x+.08*z+sin(y*.08))+sin(.15*y+.06*z+sin(x*.13))+.6*sin(.296*z-.24*y+.11*x);
}

function workshop(detail,number) {
  const root=new T.Group(), matCache=new Map();
  const D=(hi,lo)=>detail?hi:lo;
  function organ(g,name,motion,pivot) {
    const h=new T.Group();
    h.name=name;
    if(motion) h.userData={motion,pivot};
    g.add(h);
    return h;
  }
  function finish(g,geo,surf='shell'){
    if(!matCache.has(surf)){
      const [roughness,metalness,emissive=0,emissiveIntensity=0]={
        shell:[.49,.23], skin:[.55,.085], bone:[.52,.1],
        blood:[.31,.05], spine:[.43,.37], tooth:[.37,.11],
        night:[.25,.17], spark:[.3,.1,0xffb352,.72]
      }[surf];
      // Wet tissue needs a layered highlight in a cinematic close shot while
      // retaining the MeshStandard contract used by field packing.
      const wet=['skin','blood','night','spark'].includes(surf);
      // Rigid plates and teeth are lacquered keratin, not chalk. Keeping the
      // existing material buckets means this costs no additional draw calls.
      const lacquer=['shell','spine','bone','tooth'].includes(surf);
      const settings={color:0xffffff,vertexColors:true,
        roughness,metalness,emissive,emissiveIntensity,side:T.DoubleSide};
      if(wet||lacquer) Object.assign(settings,{clearcoat:surf==='blood'?.91:lacquer?.38:.58,clearcoatRoughness:surf==='blood'?.11:lacquer?.19:.31});
      matCache.set(surf,new (wet||lacquer?T.MeshPhysicalMaterial:T.MeshStandardMaterial)(settings));
    }
    const tint={skin:.29,shell:.24,bone:.30,blood:.26,spine:.13,tooth:.35,night:.24}[surf]??1;
    const col=geo.attributes.color.array;
    for(let i=0;i<col.length;i++)col[i]*=tint;
    const obj=new T.Mesh(geo,matCache.get(surf));
    obj.name=surf;
    g.add(obj);
    return obj;
  }
  // v runs around a section. A closed seam shares vertices and normals.
  function grid(g,n,m,fn,surf,closed=true,flip=false) {
    const pos=[],col=[],idx=[],w=closed?m:m+1;
    // Pits, ampullae and plates pinch to a point at a row or column
    // boundary. Share the tip so it receives a normal and a single fan
    // of triangles instead of a stack of zero-area faces.
    const ids=new Uint32Array((n+1)*w);
    const same=(id,[x,y,z])=>abs(pos[3*id]-x)+abs(pos[3*id+1]-y)+abs(pos[3*id+2]-z)<1e-5;
    function triangle(a,b,c) {
      if(a===b||b===c||c===a)return;
      if(flip)idx.push(a,c,b);
      else idx.push(a,b,c);
    }
    for(let i=0;i<=n;i++){
      for(let j=0;j<w;j++){
        let [p,c]=fn(i/n,j/m,i,j);
        if(detail&&surf!=='night'&&surf!=='spark'&&Math.hypot(...p)>2){
          const s=stain(p),r=signal(p[0]*.036+p[1]*.095+p[2]*.12)-.5;
          const d=surf==='skin'?1.04:surf==='shell'?1.18:surf==='bone'?.65:surf==='spine'?.17:.09;
          const k=(.48*s+1.08*r)*d;
          // Two frequencies separate broad healed scar tissue from the tiny
          // ridged pores that break up a clean CG silhouette in close shots.
          const pore=sin(p[0]*1.71+p[1]*.83-p[2]*1.27)*sin(p[2]*1.13-p[1]*1.92);
          const scar=sin(p[0]*.074-p[2]*.119+sin(p[1]*.082));
          const k2=(surf==='shell'||surf==='bone'?pore*.21:scar*.16)*d;
          p=add(p,[k*sin(.28*p[0]+p[2])+k2*sin(p[1]*.63),k*cos(.31*p[1]+p[0])+k2*cos(p[2]*.71),k*sin(.29*p[2]+p[1])+k2*sin(p[0]*.49)]);
          c=mul(rgb(c),max(.12,1+(.44*r+.115*s)*(d*2.5+.5)));
          if(pore>.72&&surf==='shell')c=mix(c,rgb(0x190d15),.19*(pore-.72)*3.6);
          if(s>1.26)c=mix(c,rgb(surf==='bone'?0x652d24:0x986049),d*(s-1.26)*.33);
        }
        const slot=i*w+j;
        if(j&&(i===0||i===n)&&same(ids[slot-1],p))ids[slot]=ids[slot-1];
        else if(i&&(j===0||j===w-1)&&same(ids[slot-w],p))ids[slot]=ids[slot-w];
        else {
          ids[slot]=pos.length/3;
          pos.push(...p);col.push(...rgb(c));
        }
      }
    }
    for(let i=0;i<n;i++) {
      for(let j=0;j<m;j++) {
        const a=i*w+j,b=i*w+(j+1)%w;
        triangle(ids[a],ids[b],ids[a+w]);
        triangle(ids[b],ids[b+w],ids[a+w]);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return finish(g,geo,surf);
  }
  // Cross section axes are propagated along the curve. This also avoids
  // a sudden 180 degree twist where a tendon bends past its first axis.
  function tube(g,P,palette,opt={}) {
    P=P.map(p=>p.length===4?[...p,p[3]]:p);
    const {axis=X,surf='shell',lobes=0,depth=.07,spin=0,n=D((P.length-1)*4,P.length-1),
      m=D(18,6),ribTint=.26}=opt;
    let a=axis,b,old=-1,f;
    const pose=(u,v)=>{
      if(old!==u) {
        f=spline(P,u);
        const d=norm(sub(spline(P,u+.001),spline(P,u-.001)));
        if(old<0) a=axis;
        b=norm(cross(d,a));
        if(Math.hypot(...b)<.001) b=norm(cross(d,Y));
        a=cross(b,d);old=u;
      }
      const angle=tau*v+spin*u;
      const r=lobes?cos(tau*v*lobes+.53*sin(u*9+v*tau*2)+.3*sin(v*tau*5-u*6)):0;
      const radial=add(mul(a,max(.005,f[3])*cos(angle)),mul(b,max(.005,f[4])*sin(angle)));
      const pt=add(f,mul(radial,1+r*depth+(lobes?.024*sin(v*tau*9+u*11)*sin(u*PI):0)));
      let col=grad(palette,u);
      if(lobes) col=mul(col,1+ribTint*r+.13*sin(tau*(v*13+u*.8)));
      return [pt,col];
    };
    const result=grid(g,n,m,pose,surf);
    if(detail && (surf==='skin'||surf==='shell') && m>=17 && n>=14) {
      const radius=max(...P.map(p=>p[3]));
      if(radius>12) grain(g,result.geometry,n,m,radius);
      if(opt.roughCoat) bristles(g,result,n,m,opt.roughCoat[0],opt.roughCoat[1]);
    }
    return result;
  }
  // Ridges are drawn from the sampled tissue, following a turning
  // muscle even when its cross section elongates. A shorter bifurcation
  // on one side makes the healed cuts catch a narrow, irregular highlight.
  function grain(g,geo,n,m,radius){
    const pos=geo.attributes.position,normals=geo.attributes.normal;
    const seed=pos.getX(2)*3+pos.getY(1)*2+pos.getZ(2);
    const count=min(10,Math.round(radius/7)+2);
    function surface(t,v,h){
      const row=clamp(t)*n,i=min(n-1,Math.floor(row)),col=(v-Math.floor(v))*m,j=Math.floor(col);
      function pt(i,j){
        const s=i*m+j%m;
        return [pos.getX(s)+normals.getX(s)*h,pos.getY(s)+normals.getY(s)*h,pos.getZ(s)+normals.getZ(s)*h];
      }
      return mix(mix(pt(i,j),pt(i,j+1),col-j),mix(pt(i+1,j),pt(i+1,j+1),col-j),row-i);
    }
    for(let k=0;k<count;k++){
      const phase=k*.864+seed;
      const t=.05+.54*signal(phase+2.2), v=signal(phase+.72);
      const l=.14+.29*signal(phase);
      const r=min(1.14,.03*radius)*(.72+.53*signal(phase+2));
      const split=k%4===0,stretch=split?.16:.036;
      function line(u,offset=0){
        return surface(t+l*u,v+stretch*(.52-u)+.006*sin(18*u+phase)+.015*cos(5*u+phase)+offset,r*.36);
      }
      const path=trace(u=>line(u),12);
      thread(g,path,split?[hide,0x7a2224,liver,0x732124,hide]:[hide,0x865243,0x77322b,0x632824,soot],r,'blood',12);
      if(split){
        thread(g,trace(u=>line(u,.007),12),[soot,0x92533b,0xb2896d,0x95543a,hide],r*.75,'tooth',12);
        thread(g,trace(u=>line(.28+u*.38,u*.082),7),[horn,0xab5440,raw,liver],r*.77,'blood',7);
      }
    }
  }
  function thread(g,P,color,r=.7,surf='blood',n=P.length*2) {
    if(!detail)return;
    return tube(g,P.map((p,i)=>[...p.slice(0,3),r*(.2+.8*abs(sin(PI*i/(P.length-1)))**.6)]),color,{n,m:4,surf});
  }
  function orb(g,p,r,c,surf='shell',axis=Y,across=X,steps=D(12,6),rings=D(8,4)) {
    const a=norm(across),b=norm(axis),d=norm(cross(b,a));
    return grid(g,rings,steps,(u,v)=>{
      const s=u===1?0:sin(PI*u),t=-cos(PI*u);
      const q=add(add(mul(a,s*cos(tau*v)*r[0]),mul(d,s*sin(tau*v)*r[2])),mul(b,r[1]*t));
      return [add(p,q),typeof c==='function'?c(u,v):grad(c,u)];
    },surf);
  }
  function trace(f,n,start=0,end=1) {
    return Array.from({length:n},(_,i)=>f(start+(end-start)*i/(n-1)));
  }

  // Follow the plates with short, sparse, swept bristles. Their roots
  // share the actual sculpted surface rather than an enclosing ellipsoid.
  function bristles(g,mesh,n,m,count,length){
    const pos=[],col=[],idx=[];
    const {position,normal}=mesh.geometry.attributes;
    function xyz(attr,i){ return [attr.getX(i),attr.getY(i),attr.getZ(i)]; }
    for(let k=0;k<count;k++){
      const i=Math.floor((.17+.79*signal(k+.275))*n),j=Math.floor(signal(k+.566)*m);
      const a=i*m+j,b=i*m+(j+1)%m;
      const phi=signal(k+.13),v=signal(k+.35);
      const start=mix(mix(xyz(position,a),xyz(position,a+m),v),mix(xyz(position,b),xyz(position,b+m),v),phi);
      const out=norm(mix(xyz(normal,a),xyz(normal,b),phi));
      const pull=norm([.5*sin(31*k),-1,-.69+.34*cos(k*63)]);
      const delta=norm(add(pull,mul(out,1.1+.55*signal(k+.81))));
      const width=mul(norm(cross(delta,out)),.26+.51*signal(k+.41));
      const L=length*(.24+.74*signal(k+.12));
      const knot=add(start,mul(delta,.49*L)), tip=add(add(start,mul(delta,L*.67)),mul(pull,L*.44));
      const base=add(start,mul(out,-.45));
      const x=pos.length/3;
      pos.push(...sub(base,width),...add(base,width),...sub(knot,mul(width,.6)),...add(knot,mul(width,.6)),...tip);
      const warm=signal(k+.021)>.7;
      col.push(...rgb(soot),...rgb(soot),...rgb(warm?horn:hide),...rgb(warm?horn:hide),...rgb(warm?worn:ash));
      idx.push(x,x+1,x+2,x+2,x+1,x+3,x+2,x+3,x+4);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.setIndex(idx);geo.computeVertexNormals();finish(g,geo,'skin');
  }
  function proportions(g,x,y,z){
    g.scale.set(x,y,z);
    // The animation shader consumes world-space origins even when a
    // creature has non-uniform proportions.
    g.traverse(o=>{
      if(o.userData.pivot)o.userData.pivot=o.userData.pivot.map((p,i)=>p*[x,y,z][i]);
    });
    return g;
  }
  function meatCord(g,P,colors=tendon,opt={}){
    const n=P.length-1;
    return tube(g,P,colors,{surf:'skin',lobes:6,spin:.65,depth:.064,m:D(25,7),n:D(n*5,n),...opt});
  }
  function thorn(g,P,colors=barb,opt={}){
    const n=P.length-1;
    return tube(g,P,colors,{surf:'spine',lobes:4,depth:.095,m:D(13,4),n:D(n*4,n),...opt});
  }
  function blood(g,p,length,r=1.6,i=1){
    if(!detail)return;
    const [x,y,z]=p,d=sin(i*3.83);
    const P=[[x,y,z,r*2.5],[x+d*1.2,y-length*.13,z+1.8,r],[x+2*d,y-length*.5,z+2,r*.48],
      [x+d*1.6,y-length*.89,z+2,r*.34],[x+d*1.8,y-length*.975,z+2,r*.79],[x+d*1.8,y-length,z+2,.15]];
    tube(g,P,wound,{surf:'blood',n:17,m:6,lobes:3,depth:.13});
    if(i%3===1)orb(g,[x+1.8*d,y-length-r*3.9,z+2],[r*.6,r*1.6,r*.6],red,'blood',Y,X,6,4);
  }
  function clawFoot(parent,p,r,dir=0,count=4){
    const g=organ(parent,'Metacarpals');
    g.position.set(...p);g.rotation.y=dir;
    const profile=[[.012,.19,.11],[.04,.65,.05],[.18,.76,.01],[.43,.74,-.01],[.63,.59,-.09],[.80,.45,-.14],[1.05,.36,-.16],[1.12,.14,-.15]];
    grid(g,D(16,5),D(22,7),(t,v)=>{
      const [y,w,z]=spline(profile,t);
      const f=1+.098*cos(tau*5*v+sin(7*t));
      return [[w*f*sin(tau*v),y,z+w*f*.83*cos(tau*v)],grad([basalt,soot,hide,granite,soot],t)];
    },'skin');
    const n=D(count,min(count,3));
    for(let j=0;j<n;j++){
      const a=(j/(n-1)-.5)*2,k=1-.15*a*a;
      const x=a*.71,z=k*.81-.16*a*a+.036*sin(j*16);
      meatCord(g,[[a*.24,.65,-.26,.21],[a*.46,.59,.13,.26],[x*.91,.36,z-.17,.28,.34],
        [x,.245,z,.235,.23],[x*1.02,.17,z+.12,.19,.14]],
        [soot,ash,0x473431,granite,basalt],{m:D(16,4),n:D(15,2),lobes:4,spin:a*.4,depth:.06});
      thorn(g,[[x,.24,z-.05,.19,.18],[x*1.04,.22,z+.14,.211,.211],[x*1.11,.13,z+.34,.132,.124],[x*1.22,.008,z+.55+.069*cos(j*3.62),.006,.006]],
        [soot,0x694934,0xa98058,0x604733,bone],{m:D(10,3),n:D(10,2),surf:'tooth'});
    }
    // Bake true local length into the digits so skin grain is continuous
    // across the ankle, with the underside and claws on one contact plane.
    g.traverse(mesh=>{
      if(!mesh.geometry)return;
      const geo=mesh.geometry,positions=geo.attributes.position;
      for(let i=0;i<positions.count;i++) {
        const x=positions.getX(i)*r,y=positions.getY(i)*r,z=positions.getZ(i)*r*1.08;
        const grain=detail?.52*stain([x,y,z]):0;
        positions.setXYZ(i,x+grain,max(.02,y+grain),z+grain*.72);
      }
      geo.computeVertexNormals();
    });
  }
  // A bony bridge over three black sensory pits. The frontal plate
  // wraps around the brow, growing into a different point on each cheek.
  function crown(g,flat=1,weathered=0) {
    const maskColors=[horn,ivory,bone,worn,ash,horn].map(c=>mix(rgb(c),rgb(0x603a31),weathered));
    const a=[[-61,19,-17],[-55,28,2],[-51,21,17],[-42,27,31],[-25,20,51],[0,17,66]];
    const b=[[-34,50,-33],[-29,39,-20],[-22,43,-24],[-13,48,-16],[-8,46,-21],[0,50,-26]];
    for(const s of sides) {
      const point=(u,v)=>{
        const p=mix(spline(a,u),spline(b,u),v),k=sin(PI*v);
        const f=cos(u*PI*4+sin(v*3))**4;
        p[0]*=-s*flat;
        p[1]+=k*(12+5*f)+1.8*sin(u*23+v*7);
        p[2]+=k*7+sin(u*17+v*2);
        return [p,mul(grad(maskColors,v),.83+.36*f)];
      };
      grid(g,D(30,6),D(18,3),point,'bone',false,s>0);
      tube(g,trace(t=>[...point(t,.02)[0],3.5+1.7*sin(t*14)],12),maskColors,{n:D(23,5),m:D(8,4),surf:'bone',lobes:3,depth:.21});
      for(let j=0;j<D(4,2);j++){
        const t=.05+j*.193;
        const p=point(t,.55)[0],q=point(t,.92)[0];
        thorn(g,[[...p,6,5],[...q,4,4],[q[0]+s*6,q[1]+8+5*cos(j),q[2]-12,.08]],marrow,
          {surf:'bone',n:D(7,2),m:D(8,3),depth:.15});
      }
      if(detail) {
        for(let j=0;j<5;j++){
          const curve=trace(t=>point(.079+j*.182+.026*sin(13*t+7*j)+.006*sin(28*t+4*j),t)[0],11,.01,.87);
          thread(g,curve,j%2?[rust,horn,ivory,worn]:[hide,0x633429,rust,ash],j%2?.85:.54,'bone',15);
        }
      }
    }
    for(const s of [-1,0,1]){
      const p=[s*14,s?33:39,s?50:49],a=norm([s*.28,.73,.76]),b=norm([1,-s*.37,0]),d=norm(cross(a,b));
      const shape=[[0,-6],[.55,-4],[.79,2],[.98,3.5],[1.28,1.5],[1.73,-4.7]];
      grid(g,D(12,5),D(22,7),(u,v)=>{
        const [r,h]=spline(shape,u);
        const k=1+.067*sin(v*tau*3)+.07*cos(v*tau*5);
        const pt=add(add(p,mul(a,h)),add(mul(b,(s?5.7:6.4)*cos(tau*v)*r*k),mul(d,7.1*sin(tau*v)*r*k)));
        return [pt,grad([0x10090a,0x080507,0x140b0c,0x492017,maskColors[1],maskColors[2],ash],u)];
      },'bone',true,true);
    }
  }
  // The jaw origin is the hinge. Gape, tooth orientation and cheek
  // spikes are independently set for each feeding or fighting role.
  function maw(parent,p,scale=1,{yaw=0,pitch=0,gape=65,invert=false,spurs=0,flat=1,drool=1,short=false,weathered=0,flare=1}={}){
    const g=organ(parent,'Cranium');
    g.position.set(...p);g.rotation.set(pitch,yaw,0,'YXZ');g.scale.setScalar(scale);
    meatCord(g,[[0,1,-82,12],[0,-5,-63,44,47],[0,-2,-37,65,51],[0,-1,-9,64,47],[0,5,14,54,33],[0,13,35,39,21],[0,14,51,23,11],[0,14,57,3]],
      [soot,hide,meat,0x743938,0x543334,raw,hide,meat],{n:D(32,7),m:D(42,9),lobes:7,depth:.052});
    // Recessed throat, tongue, and separate mandibular arch.
    orb(g,[0,-gape*.49,3],[40,gape*.56,19],[liver,0x160609,0x0b0608,liver],'blood',Y,X,D(24,7),D(16,4));
    meatCord(g,[[0,-gape*.6,-36,17,18],[0,-gape*.84,-7,36,20],[0,-gape,22,42,17],[0,-gape,48,37,14],[0,-gape,62,12,7]],
      [soot,hide,0x532925,raw,0x622523],{m:D(26,7),n:D(19,4),depth:.065});
    if(detail)meatCord(g,[[0,-gape*.7,13,12,8],[0,-gape+17,31,24,7],[0,-gape+14,51,19,8],[0,-gape+11,62,2,1]],
      [wet,0x732732,0x913335,liver],{m:15,n:14,surf:'blood',lobes:3});
    for(const s of sides){
      meatCord(g,[[s*34,-gape+3,39,7],[s*42,-gape+6,17,12,15],[s*53,-gape*.6,-5,14,24],
        [s*54,-14,-12,15,22],[s*44,2,4,12,15]],[liver,gum,hide,0x703a32,meat],
        {m:D(18,5),n:D(18,4),lobes:5});
      tube(g,[[s*16,20,41,5],[s*32,25,28,10,10],[s*48,18,14,11,10],[s*60,12,-5,8,12],[s*67,28,-37,1]],
        [hide,0x6e4439,ash,hide,soot],{m:D(16,5),n:D(17,4),surf:'skin',lobes:4});
      const eye=[s*45,10,27],face=norm([s*.75,.03,.67]);
      orb(g,eye,[10,5,6.4],0x140a08,'night',face,norm([.67,.12,-s*.75]),D(16,5),D(8,3));
      if(detail) {
        orb(g,add(eye,mul(face,4)),[4.7,2.7,3.8],0x312010,'night',face,norm([.67,0,-s*.75]));
        orb(g,add(eye,mul(face,6.8)),[1.34,1.31,1.23],0xd8ac6b,'spark',Y,X,7,4);
        thread(g,[[s*29,17,36],[s*40,15,34],[s*50,12,24],[s*58,10,4]],[rust,worn,ash,hide],2.1,'shell',12);
      }
      for(let j=0;j<spurs;j++){
        const x=54+j*1.4,y=11-j*13,z=-14+j*6;
        const h=28-10*j;
        thorn(g,[[s*x,y,z,6,8],[s*(x+9),y+h*.23,z-3,5],[s*(x+20),y+h*.62,z-16,3],[s*(x+34),y+h,z-39+j*3,.12]],
          [soot,ash,horn,bone,ivory],{surf:'bone',m:D(9,3),n:D(10,3)});
      }
      // The large pair, and the shorter opposed teeth below the cheeks.
      const f=invert?
        [[s*29,-gape-1,47,9],[s*39,-gape+9,57,12],[s*44,-gape+30,65,10],[s*45,-gape+53,72,6],[s*40,-gape+72,84,.1]]:
        [[s*29,-2,44,9],[s*37,-9,50,11],[s*43*flare,-26,56,10],[s*45*flare,-46,62,7],[s*44*flare,-66,63,4.5],[s*37*flare,-79,59,.1]];
      if(short)for(let i=0;i<f.length;i++){
        const p=f[i];p[1]*=.49;p[2]+=i*2;p[3]*=.61;
      }
      const fang=organ(g,'Mandibular sabre');
      const guard=f.slice(0,3).map((v,i)=>[...v.slice(0,3),(short?.67:1)*[12,13,9][i]]);
      meatCord(fang,guard,[soot,0x752f2c,liver],{m:D(18,5),n:D(10,2),lobes:5});
      thorn(fang,f,tooth,{surf:'tooth',m:D(17,5),n:D(19,5),depth:.042,spin:.3*s});
      const h=invert?
        [[s*32,1,44,5],[s*38,-7,53,6],[s*48,-11,63,4],[s*55,-25,75,.12]]:
        [[s*27,-gape,50,7],[s*29,-gape+7,60,7],[s*32,-gape+17,66,4],[s*34,-gape+32,69,.12]];
      thorn(g,h,[horn,bone,ivory],{surf:'tooth',m:D(12,4),n:D(13,3)});
      if(detail) {
        if(!invert&&!short) blood(g,[s*41*flare,-65,62],35+12*s,1.13,s+1);
        // Tapered cheek web, stretched between the hinge and rear gums.
        grid(g,10,13,(t,v)=>{
          const y=-(5+t*(gape*.62));
          const q=mix([s*51,y,-13],[s*(40-t*3),-5-t*(gape*.25),40-t*32],v);
          q[0]+=s*(2.4*cos(14*t+v*4)+1.3*sin(27*t))*sin(PI*v);
          return [q,grad([hide,gum,0x4a1b1e,raw,wet],t)];
        },'blood',false,s>0);
        for(let i=0;i<5;i++){
          const y=-8-i*4;
          thread(g,[[s*55,y,-17],[s*53,y-8,-2],[s*46,y-6,12],[s*43,y+3,25],[s*37,y+2,43-i*4]],
            [soot,meat,0x883632,liver],1.03,'blood',12);
        }
        if(short)for(let j=0;j<7;j++){
          const z=4+j*5.5,x=s*(34-j*.58);
          const b=-gape+18;
          thorn(g,[[x,b-4,z,3.9],[x,b,z+1.9,3],[x*.93,b+10+4*sin(j*3.2),z+3.1,.07]],
            [horn,bone,ivory],{surf:'tooth',n:6,m:6});
          thorn(g,[[x,-9,z,3.9],[x,-13,z+1.9,3],[x*.95,-24-5*cos(j*3.2),z+3,.07]],
            [horn,bone,ivory],{surf:'tooth',n:6,m:6});
        }
      }
    }
    // The lower lip extends past the line of incisors. A central
    // symphysis and branching tendons carry it back to the hinge.
    if(detail&&gape>60){
      for(let i=0;i<4;i++){
        const y=-.45*gape-i*4;
        const arc=trace(t=>{
          const a=PI*t;
          return [cos(a)*(32-i*2.1),y+sin(a)*(20-i*2.4),15+sin(a)*(5.4-i)];
        },14);
        thread(g,arc,[liver,wet,meat,wet,liver],1.45,'blood',18);
      }
    }
    const chinDepth=short?9:invert?15:17;
    meatCord(g,[[-38,-gape+3,33,4],[-30,-gape,49,10,11],[-17,-gape-3,57,12,13],
      [-1,-gape-5,58,chinDepth,13],[17,-gape-3,55,13,12],[31,-gape,47,11,10],[39,-gape+5,33,4]],
      [liver,hide,raw,0x622523,0x762d31,hide,liver],{axis:Y,m:D(19,5),n:D(24,6),lobes:5,depth:.094});
    for(const top of [true,false]){
      const n=D(top?[15,15,17,13,14,14][number]:[12,15,12,11,13,12][number],7);
      const arch=t=>{
        const a=(t-.5)*PI;
        const fold=.94*sin(19*t)+.63*sin(32*t+3);
        const y=top?(-5+cos(a)*4):(-gape+7+4*cos(a));
        return [36*sin(a),y+fold,36+(top?26:29)*cos(a)+.85*sin(t*14)];
      };
      tube(g,trace(t=>[...arch(t),6.1+1.35*sin(9*PI*t)],17),[liver,0x752628,0x873239,meat,liver],
        {m:D(13,4),n:D(32,7),axis:Y,lobes:5,depth:.094,surf:'blood'});
      for(let i=0;i<n;i++){
        const toothSeed=(top?157:0)+number*37+i;
        const t=(i+.5+.26*(signal(toothSeed)-.5))/n;
        const [x,y,z]=arch(t),k=top?-1:1,broken=signal(toothSeed+.33)<.12;
        const l=(top?16:14)*(.69+.52*signal(toothSeed+.2))*(broken?.57:1);
        const bend=3.2*(signal(toothSeed+.4)-.5),r=3.64+signal(toothSeed+.62)-.54;
        thorn(g,[[x,y,z,r],[x*.99+bend*.41,y+k*l*.43,z+3,r*.84],[x*.97+bend*.75,y+k*l*.77,z+4,r*.56],
          [x*.94+bend,y+k*l,z+3+1.4*sin(9*i),broken?.68:.065]],
          [horn,ivory,bone,ivory],{surf:'tooth',n:D(8,2),m:D(8,3),depth:.097});
        if(detail&&t>.16&&t<.84) {
          const base=add([x,y,z],[0,-k*.9,3]);
          orb(g,base,[r*1.1,4.3,3.3],[liver,0x762d31,raw,wet],'blood',Y,X,6,4);
        }
      }
    }
    crown(g,flat,weathered);
    if(detail){
      for(let j=-4;j<=4;j++){
        const x=j*7.15,y=-gape+1,z=69-abs(j*j)*.66;
        if(!j||j%3||invert)blood(g,[x,y,z],drool*[39,59,11,31,96,24,15,49,34][j+4],
          j?(1.01+.72*signal(j)):2.05,j+4);
        if(j%2===0)meatCord(g,[[x,-gape+2,z-2,3.4],[x*1.03,-gape-7,z+1,3.1],[x*.94,-gape-17,z-4,1.9],
          [x*.87,-gape-22-6*cos(8*j),z-9,.1]],wound,{n:9,m:6,surf:'blood',lobes:3});
        if(j<4){
          const q=[x+7.3,y,z-.57*(2*j+1)];
          const mid=[x+5,y-9-drool*(8+6*cos(j)),z+.5];
          grid(g,6,6,(t,u)=>{
            const v=mix([x,y,z],q,u),edge=spline([[x,y,z],mid,q],u);
            return [mix(v,edge,t),grad([raw,liver,red,wet],t)];
          },'blood',false);
          thread(g,[[x,y,z],mid,q],[raw,wet,red,liver],1.23,'blood',9);
        }
      }
    }
    return g;
  }
  function dorsal(g,path,size,opt={}){
    const {spread=0,lean=1,paired=false}=opt;
    for(const s of paired?sides:[0])for(let j=0;j<path.length;j++){
      const [y,z,a=1]=path[j],r=a*size*(.91+.19*signal(j+s)),x=s*spread;
      const P=[[x,y-r*.31,z+9,r*.21,r*.32],[x+s*r*.025,y,z,r*.23,r*.26],[x+s*r*.12,y+r*.29,z-r*.28*lean,r*.118,r*.141],
        [x+s*r*.22,y+r*.38,z-r*.61*lean,r*.05,r*.055],[x+s*r*.31,y+r*(.22+.13*sin(j*3.4+s)),z-r*lean,.1,.1]];
      const cant=(s||sin(j*7))*.13;
      for(let i=2;i<P.length;i++){
        P[i][0]+=sin(j*.87)*cant*r*i*.33;
        P[i][1]+=r*.024*cos(j*3.71+s)*i;
      }
      thorn(g,P,barb,{m:D(15,4),n:D(16,4),lobes:5,depth:.21,spin:s*.38});
      if(detail){
        const root=P.slice(0,2).map((p,i)=>[p[0],p[1]-r*.08,p[2],p[3]*(i?.93:1.15),p[4]*(i?.93:1.16)]);
        meatCord(g,root,[soot,hide,ash],{n:9,m:14,depth:.15});
        thread(g,P.map(p=>[p[0],p[1]+p[4]*.91,p[2]]),[horn,ash,basalt,worn],.83,'spine',15);
      }
    }
  }
  function lancet(){
    const g=organ(root,'Lancet');
    meatCord(g,[[0,127,-181,6],[0,148,-166,42,51],[0,163,-134,64,68],[0,179,-92,75,69],
      [0,187,-44,74,63],[0,183,6,78,72],[0,176,59,72,65],[0,174,102,55,53],[0,181,132,38,40]],
      [soot,hide,0x5d4841,0x40322f,0x613735,hide,meat,0x572a2a,soot],
      {m:D(67,10),n:D(62,9),lobes:9,spin:.61,depth:.048});
    for(const s of sides) {
      meatCord(g,[[s*18,115,-143,10],[s*44,138,-116,23,31],[s*51,152,-71,18,31],
        [s*52,141,-23,19,26],[s*45,133,30,19,20],[s*26,129,68,4]],[soot,granite,hide,0x6c4b3f,hide,soot],
        {m:D(22,6),n:D(22,5),lobes:6,spin:.82*s});
      for(let i=0;i<D(4,2);i++){
        const z=28-i*39;
        meatCord(g,[[s*24,202,z-42,4],[s*48,204,z-28,16,21],[s*59,188,z+1,12,23],[s*47,148,z+22,13,12],[s*29,135,z+22,3]],
          [soot,hide,granite,hide,soot],{n:D(15,4),m:D(16,4),lobes:4});
      }
      // Ankle extension and tucked elbow oppose each other during the bound.
      const front=s<0;
      const limb=organ(g,front?'Leading forelimb':'Rear hock',front?'legL':'legR',[s*45,178,front?22:-117]);
      const leg=front?[
        [40,188,21,29],[60,178,17,44,48],[75,154,7,35,40],[81,134,-10,26,32],[87,120,-10,24,26],
        [92,108,1,19,22],[96,94,25,22,23],[99,77,54,21,22],[103,53,76,17,18],[106,22,87,21,21]
      ]:[
        [-25,171,-102,30],[-43,155,-117,40,47],[-57,125,-129,33,42],[-68,99,-145,24,28],
        [-72,87,-170,17,20],[-76,97,-203,15,19],[-80,85,-220,12,16],[-84,53,-232,11,14],[-87,21,-238,17,17]
      ];
      for(let i=0;i<leg.length;i++){
        const p=leg[i]; p[0]*=-1;
        p[2]+=front?21+56*(i/9)**1.6:-18-36*i/8;
        if(front)p[0]*=1.15;
      }
      meatCord(limb,leg,[soot,hide,0x64272c,meat,0x45272b,hide,granite,0x57443f,soot],{n:D(52,9),m:D(43,8),spin:s*1.26,
        lobes:7,depth:.085,roughCoat:[180,5]});
      const end=leg.at(-1);
      clawFoot(limb,[end[0],0,end[2]+5],front?44:34,front?-.15:-.32,4);
      const muscle=leg.slice(0,6).map((p,i)=>[p[0]+s*p[3]*.66,p[1]+4,p[2]+3,p[3]*.52,p[3]*.68]);
      meatCord(limb,muscle,[soot,0x542e2d,0x74393b,raw,hide,soot],{n:D(25,6),m:D(22,5),spin:s*.92});
      if(detail){
        for(let k=0;k<5;k++){
          const arc=leg.slice(4).map((p,j)=>[p[0]+s*p[3]*cos(.57*k),p[1]+p[3]*sin(.57*k)*.52,p[2]-p[3]*sin(.57*k)*.7]);
          thread(limb,arc,k%2?[soot,hide,ash,hide]:[liver,raw,0x873730,soot],2.2,'skin',23);
        }
      }
    }
    // The recovering diagonal is tucked inward under the rib cage.
    // Staggered contacts keep all four claws readable in the flank view.
    for(const front of [true,false]){
      const limb=organ(g,front?'Retracted forelimb':'Advancing hock',front?'legR':'legL',
        front?[42,179,44]:[-34,159,-119]);
      const P=front?[
        [36,185,49,28,31],[55,168,64,37,41],[70,138,67,32,35],[79,111,45,23,24],[88,97,20,21,26],
        [91,83,2,21,21],[92,64,-21,18,21],[94,42,-54,13,15],[97,21,-63,16,19]
      ]:[
        [-23,168,-125,25,29],[-45,144,-129,38,43],[-58,114,-118,33,36],[-67,96,-108,28,30],
        [-75,84,-117,23,24],[-78,72,-141,17,18],[-82,58,-147,15,16],[-86,41,-131,13,14],
        [-90,18,-105,18,19]
      ];
      meatCord(limb,P,[soot,hide,0x58272b,meat,hide,0x483437,granite,soot],{n:D(37,8),m:D(29,7),lobes:6,depth:.068,spin:front?1.11:-.91,roughCoat:[90,4]});
      const q=P.at(-1);
      clawFoot(limb,[q[0],0,q[2]+4],front?34:33,front?.51:-.45,4);
      meatCord(limb,P.slice(0,5).map(p=>[p[0]+(front?1:-1)*p[3]*.54,p[1]+3,p[2]+5,p[3]*.51,p[4]*.61]),
        [soot,0x542e2d,0x74393b,raw,hide,soot],{n:D(20,5),m:D(20,5),spin:.73});
    }
    dorsal(g,[[238,30,.55],[251,-9,.78],[255,-49,.98],[246,-91,1.11],[233,-134,1.02],[204,-164,.8],[177,-189,.63]],
      76,{paired:false});
    dorsal(g,[[223,9,.68],[240,-41,.84],[231,-88,1.01],[211,-132,.93],[186,-161,.84]],
      73,{paired:true,spread:44});
    // The neck shares the same receding ridge as the cranial plate.
    for(let j=0;j<4;j++){
      const z=51+j*17,y=227+(3-j)*4;
      thorn(g,[[0,y-18,z+9,9,12],[0,y-3,z,8,10],[0,y+12,z-10,5,6],[0,y+23-j*1.6,z-26,.12,.1]],barb,
        {n:D(11,3),m:D(11,4),depth:.17});
    }
    const h=maw(g,[0,172,142],.86,{yaw:-.267,pitch:.041,spurs:5,drool:1.28,weathered:.36});
    for(const s of sides){
      thorn(h,[[s*41,-2,21,14],[s*52,-12,24,12],[s*60,-31,31,10],[s*60,-55,39,9],[s*54,-74,53,5],[s*49,-83,64,.1]],
        [hide,horn,bone,0xb68c62,ivory,0x7b362e],{m:D(18,5),n:D(24,5),depth:.08,surf:'tooth'});
      if(detail)blood(h,[s*49,-81,62],49,1.72,2);
    }
    return g;
  }
  function hem(){
    const g=organ(root,'Hem');
    meatCord(g,[[0,145,-207,6],[0,165,-185,28,33],[0,172,-147,40,41],[0,171,-103,37,35],
      [0,156,-57,41,37],[0,139,-14,44,45],[0,128,20,39,41],[0,133,54,32,33],
      [0,142,90,26,26],[0,140,119,25,24],[0,131,149,27,21],[0,135,168,11,12]],
      [soot,hide,granite,hide,0x562f2e,raw,hide,ash,granite,0x563731,meat],
      {m:D(37,8),n:D(59,11),lobes:7,depth:.062,spin:.64});
    for(const s of sides){
      meatCord(g,[[s*9,183,-142,5],[s*35,170,-101,15,20],[s*35,153,-62,17,24],
        [s*28,145,-22,16,19],[s*23,133,41,15,14],[s*19,140,86,9,10],[s*16,133,149,3]],
        [soot,0x614339,meat,0x662b2d,hide,0x805245,ash],{spin:s*.91,depth:.086});
      for(let j=0;j<D(4,2);j++){
        const z=29+24*j,y=169-abs(j-2)*5;
        thorn(g,[[s*5,y-12,z+8,7],[s*13,y-5,z,10,7],[s*22,y+4,z-11,5],[s*26,y+14,z-26,.2]],
          [hide,ash,0x403934,basalt],{m:D(10,4),n:D(10,3)});
      }
      for(let j=0;j<3;j++){
        const l=s<0, reach=l?1:-1;
        const P=[
          [[s*15,180,-151,22],[s*31,169,-159,27,31],[s*50,145,-166,21,23],[s*60,117,-183,15,19],
           [s*69,103,-206,11,15],[s*78,92,-229+7*reach,10,10],[s*84,85,-241+6*reach,10,11],
           [s*91,64,-249-8*reach,7,8],[s*95,36,-259-17*reach,7,7],[s*97,13,-267-19*reach,9,10]],
          [[s*21,148,-55,19],[s*46,147,-35,20,23],[s*64,133,-10,18,20],[s*75,114,-3,12,13],
           [s*83,107,-11,11,12],[s*89,89,-40,10,11],[s*96,73,-58,9,10],
           [s*102,62,-64,7,7],[s*107,36,-78+4*reach,6,7],[s*112,13,-84+9*reach,8,10]],
          [[s*19,133,19,18],[s*40,118,23,17,21],[s*61,107,14+27*reach,13,16],[s*77,94,20+35*reach,11,13],
           [s*86,86,42+42*reach,10,11],[s*92,71,73+45*reach,8,10],[s*98,66,87+48*reach,9,10],
           [s*104,43,112+49*reach,6,7],[s*110,22,129+51*reach,6,8],[s*113,12,139+51*reach,9,10]]
        ][j];
        // Near foreleg is tucked under the chest. The other reaches
        // forward while the oppositely phased median foot takes the load.
        if(j===2)for(let i=2;i<P.length;i++)P[i][2]+=(l?-1:1)*[0,0,24,33,57,72,84,93,102,110][i];
        if(j===1 && !l)for(let i=3;i<P.length;i++)P[i][2]+=59*i/9;
        if(j===2 && l)for(let i=4;i<P.length;i++)P[i][2]+=33*i/9;
        const root=P[0].slice(0,3);
        const leg=organ(g,['Hind','Median','Fore'][j]+' leg',(j===1?!l:l)?'legL':'legR',root);
        meatCord(leg,P,[soot,hide,j===1?0x672c30:ash,0x503834,granite,hide,ash,0x453738,granite,soot],
          {n:D(41,9),m:D(21,6),lobes:5,depth:.092,spin:.75*s});
        const plate=P.slice(0,5).map((p,i)=>[p[0]+s*p[3]*.51,p[1]+p[3]*.58,p[2]-1,
          p[3]*[.34,.89,.71,.56,.035][i],p[3]*[.42,.95,.86,.68,.06][i]]);
        tube(leg,plate,[hide,granite,0x675245,ash,basalt],{surf:'shell',lobes:5,depth:.16,n:D(20,4),m:D(19,4),spin:s*1.07});
        if(detail){
          for(let k=0;k<3;k++)thread(leg,P.slice(3).map(p=>[p[0]+s*p[3]*cos(k*.55),p[1]+p[3]*.3,p[2]+p[3]*sin(k*.55)]),
            k===0?[horn,ash,granite,hide]:[liver,raw,hide,ash],1.07,'skin',23);
          const knee=P[6];
          thorn(leg,[[...knee.slice(0,3),4],[knee[0]+3*s,knee[1]+6,knee[2],4],[knee[0]+7*s,knee[1]+11,knee[2]-6,.1]],
            [soot,ash,worn],{n:7,m:7,surf:'bone'});
        }
        const q=P.at(-1);
        clawFoot(leg,[q[0],0,q[2]],j===0?20:19,s*(j===0?.38:.39),3);
      }
    }
    dorsal(g,[[171,86,.85],[174,52,.93],[184,17,.98],[190,-11,1.14],[198,-43,1.23],[206,-72,1.12],
      [212,-104,1.16],[212,-142,.98],[203,-172,.99],[179,-192,.92]],38,{lean:1.02});
    dorsal(g,[[172,-61,.69],[188,-99,.88],[189,-138,.92],[179,-173,1.14],[156,-191,.95]],
      42,{paired:true,spread:29});
    const h=maw(g,[0,133,174],.6,{yaw:-.12,pitch:.227,gape:88,drool:.81,short:true,weathered:.62});
    h.scale.set(.43,.54,1.15);
    for(const s of sides){
      const A=[[s*34,28,26],[s*48,32,-8],[s*56,35,-39],[s*79,45,-71]];
      const B=[[s*34,28,26],[s*54,12,4],[s*66,7,-28],[s*79,45,-71]];
      carapace(h,A,B,[s*.96,.21,0],{surf:'bone',color:[hide,ash,worn,horn],camber:7,relief:1.7,
        n:D(16,4),m:D(12,3),lip:1.42,veins:1,flip:s<0});
      thorn(h,[[s*40,-10,2,9],[s*56,-23,-12,9],[s*73,-28,-25,6],[s*89,-35,-53,.2]],
        [hide,ash,worn,horn],{surf:'shell',n:D(14,3),m:D(10,4),depth:.16});
    }
    for(let i=-1;i<=1;i++){
      const z=153+i*10;
      thorn(g,[[i*14,147,z,4.6],[i*17,171,z-9,3.6],[i*22,201,z-26,2.5],[i*30,225,z-54,1.47],[i*36,242,z-94,.14]],
        [soot,0x5c1f22,raw,liver,0x3e1a1b],{m:D(10,4),n:D(24,5),surf:'blood',spin:.4});
    }
    return g;
  }
  function suture(){
    const g=organ(root,'Suture');
    const profile=[[7,5,30],[15,109,20],[42,168,4],[84,194,-15],[130,187,-21],[174,154,-14],
      [201,118,-9],[220,76,-4],[228,36,1],[231,1,2]];
    const back=(t,v)=>{
      const [y,r,z]=spline(profile,t),a=v*tau;
      const k=1+.038*cos(11*a+2*sin(9*t))+.019*sin(t*21+a*5)+.013*sin(26*a+t*13);
      const point=[k*r*sin(a),y+sin(PI*t)*(3.6*sin(a*9+t*12)+2.1*sin(a*14+t*8)),z+.91*k*r*cos(a)];
      const c=grad([soot,hide,meat,granite,soot,granite,0x493939,0x715448,ash,hide],t);
      return [point,mul(c,1+.39*cos(11*a+2*sin(9*t))+.23*sin(t*21+a*5))];
    };
    grid(g,D(55,10),D(106,24),back,'skin');
    // Brood polyps follow the exact ridges of the back.
    const cysts=organ(g,'Brood polyps','pulse',[0,178,-10]);
    for(let i=0;i<D(207,23);i++){
      const t=.36+.56*signal(i*4.8),v=(i*.61803398)%1;
      const [p]=back(t,v);
      if(p[2]>95&&p[1]<165&&abs(p[0])<100)continue;
      const r=1.85+8.9*signal(i+.35)**2;
      orb(cysts,p,[r,r*1.04,r*.91],i%7?[soot,hide,0x684940,0xa87350]:[soot,0x8e4825,0xb87740,bone],
        'skin',Y,X,D(8,4),D(5,3));
      if(detail&&i%4===0)orb(cysts,add(p,[0,r*.9,1]),[r*.51,r*.25,r*.43],0x85411e,'blood',Y,X,7,4);
    }
    for(const s of sides){
      for(let j=0;j<2;j++){
        const front=j===0,x=front?148:183,z=front?110:-84;
        const leg=organ(g,'Padded haunch',s*(front?1:-1)<0?'legL':'legR',[s*109,118,z]);
        meatCord(leg,[[s*75,140,z*.52,32,34],[s*116,111,z*.75,56,57],[s*x,77,z,48,50],[s*(x+5),53,z+15,41,41],[s*(x+6),25,z+23,35,34]],
          [soot,hide,0x6d3538,granite,hide,soot],{n:D(25,5),m:D(32,7),depth:.07,lobes:7,spin:.52});
        clawFoot(leg,[s*(x+6),0,z+30],front?51:48,s*(front?.3:1.13),front?4:3);
      }
    }
    const belly=organ(g,'Abdominal folds');
    const stomach=(u,v)=>{
      const a=tau*v,theta=PI*u;
      const fold=cos(PI*6*u+.49*cos(a*5)+.61*sin(a*3.0)+.31*sin(13*a));
      const w=sin(theta)**.76;
      const lobes=.049*sin(7*a+u*4)+.046*cos(11*a-7*u);
      const p=[113*sin(a)*w*(1+lobes+.046*fold),74-73*cos(theta)+3*sin(9*a)*w,119+(88+8*fold)*w*cos(a)*(1+lobes)];
      const c=grad([soot,0x54372f,0x865241,0x97624f,0x724639,hide,soot],u);
      return [p,mul(c,.87+.24*fold+.18*cos(7*a+u*4))];
    };
    grid(belly,D(36,8),D(62,12),stomach,'skin');
    if(detail) {
      for(let i=0;i<13;i++){
        const v=(i-6)*.022+.008*sin(i*9.92);
        const path=trace(t=>stomach(t,v+.006*sin(23*t+i)+.008*sin(t*8+i))[0],16,.19,.76);
        thread(belly,path,[hide,0x77322b,0x942e2c,liver],.77,'blood',15);
      }
    }
    const hooks=[
      [[-118,127,4,22],[-141,167,6,21],[-168,187,15,16],[-201,202,22,12],[-224,195,24,12],[-234,174,39,9],[-235,154,50,5],[-231,142,58,.24]],
      [[-81,181,-41,24],[-78,220,-52,18],[-87,251,-48,15],[-111,267,-30,13],[-139,264,-16,12],[-158,249,7,9],[-160,226,19,5],[-157,213,28,.18]],
      [[-9,198,-55,26],[-6,236,-61,18],[17,278,-57,14],[13,307,-43,13],[-11,323,-26,12],[-29,322,-18,9],[-43,312,-8,6],[-44,298,2,.15]],
      [[44,188,-96,25],[55,228,-117,17],[70,250,-116,15],[91,254,-104,13],[111,246,-90,11],[122,223,-79,9],[124,206,-59,5],[121,191,-50,.2]],
      [[68,182,21,24],[82,219,28,18],[105,258,44,15],[141,278,52,13],[176,278,66,12],[193,267,81,10],[201,249,95,5],[199,234,112,.19]],
      [[119,124,3,23],[141,160,18,18],[172,180,33,16],[205,189,52,13],[226,181,71,12],[238,161,86,10],[239,136,98,6],[237,116,115,.19]],
    ];
    for(const [j,P] of hooks.entries()){
      const h=organ(g,'Feeding hook '+j,'tendril',P[0].slice(0,3));
      meatCord(h,P,[hide,meat,0x61212b,0x6b2532,0x651720,0x73202b,red,wet],
        {axis:Z,n:D(33,7),m:D(23,6),lobes:6,spin:1.3,depth:.151});
      const q=P.at(-1);
      if(detail) {
        for(let i=0;i<6;i++){
          const t=.21+.109*i+.034*sin(j*21+i*16),edge=trace(v=>{
            const p=spline(P,t+.023*sin(v*PI+.5));
            return [p[0]+p[3]*cos(v*PI),p[1]+p[3]*sin(v*PI)*.59,p[2]+p[3]*sin(v*PI)];
          },8,0,1);
          thread(h,edge,[liver,0x883632,raw,wet],.59,'blood',9);
        }
        for(const k of sides) {
          const path=P.map(p=>[p[0]+k*p[3]*.49,p[1]+p[3]*.38,p[2]+p[3]*.86]);
          thread(h,path,[soot,gum,liver,red,wet],1.32,'blood',39);
        }
        blood(h,q,37+7*sin(j*4),1.18,j);
        blood(h,add(P[6],[5,-2,0]),24+9*cos(j),1.03,j+1);
        blood(h,add(P[5],[-4,-4,3]),25,1,j);
      }
    }
    const head=maw(g,[0,146,153],.91,{pitch:.026,gape:32,yaw:.064,drool:.71,weathered:.86,flare:1.25});
    head.scale.x=1.19;
    for(const s of sides){
      meatCord(head,[[s*40,23,-40,19],[s*61,10,-17,26,24],[s*67,-9,-1,17,22],[s*60,-23,18,15,22],[s*42,-29,24,5]],
        [soot,hide,0x683431,0x764133,hide],{n:D(24,5),m:D(23,6),spin:s*.78});
    }
    return g;
  }
  // A keratin blade has a convex dorsal face, a broken edge and a shallower
  // reverse. Veins and chips are evaluated on that same curved surface.
  function carapace(g,A,B,normal,opt={}){
    const {color=scale,camber=14,ribs=4,relief=2.4,rough=3.2,surf='shell',
      n=D(23,6),m=D(17,3),flip=false,lip=1.5,veins=3,back=true,edgeCut=0}=opt;
    function sample(t,u,reverse=false){
      const a=spline(A,t),b=spline(B,t),flute=cos(tau*(u*ribs+.12*sin(6*t)+.08*sin(12*t+3*u)));
      const trim=1.6*abs(u-.5)**3;
      const edge=.46*sin(29*t+2*u)+.32*sin(58*t+5*u)+.64*cos(14*t+u);
      const theta=sin(PI*u),cap=t===1?0:sin(PI*t)**.25;
      const height=cap*(camber*theta*(reverse?-.42:1)+relief*flute*(.4+.6*theta)+rough*edge*(.2+trim));
      const notch=edgeCut*cap*(.027*sin(t*31)+.021*cos(t*46)+.012*sin(t*89));
      const p=add(mix(a,b,u+notch*u**2),mul(normal,height));
      const c=mul(grad(color,t),(.82+.26*flute+.21*edge+.18*theta)*(reverse?.65:1));
      return [p,c];
    }
    grid(g,n,m,samplePoint,surf,false,flip);
    function samplePoint(t,u){return sample(t,u);}
    if(back)grid(g,n,D(max(4,Math.ceil(m*.45)),2),(t,u)=>sample(t,u,true),surf,false,!flip);
    if(detail) {
      if(lip)for(const u of [0,1]){
        thread(g,trace(t=>sample(t,u)[0],n),surf==='bone'?[horn,ivory,bone,horn,ivory]:[soot,ash,worn,hide,ash],
          lip,'bone',n);
      }
      for(let i=1;i<=veins;i++){
        const v=i/(veins+1),curve=trace(t=>sample(t,v+.042*sin(12*t+i))[0],n,.06,.92);
        thread(g,curve,i%2?[soot,hide,horn,worn,hide]:[liver,gum,wet,raw,soot],lip*(i%2?.62:.49),i%2?'bone':'blood',n);
      }
    }
    return sample;
  }
  function pruner(){
    const g=organ(root,'Pruner');
    meatCord(g,[[0,158,-183,7],[0,168,-153,65,84],[0,179,-102,100,101],[0,196,-52,104,120],
      [0,221,8,117,139],[0,246,61,119,123],[0,279,102,98,101],[0,303,136,77,81],[0,318,164,44,47]],
      [soot,hide,granite,hide,0x61403a,hide,0x612b30,meat,soot],
      {m:D(57,10),n:D(49,9),depth:.057,lobes:9,spin:.42});
    for(const s of sides){
      // Each long arm carries its own pectoral mass under the shoulder.
      meatCord(g,[[s*12,117,38,11],[s*28,158,66,38,52],[s*48,211,96,40,48],
        [s*62,257,119,45,46],[s*55,299,142,38,39],[s*34,322,156,12]],
        [soot,0x54372f,0x715345,hide,0x643939,soot],{m:D(27,6),n:D(28,5),depth:.092,spin:.59*s});
      const leg=organ(g,'Haunch',s<0?'legL':'legR',[s*62,180,-105]);
      meatCord(leg,[[s*42,193,-79,46],[s*79,166,-95,58,63],[s*99,133,-113,51,52],
        [s*98,99,-131,32,41],[s*98,76,-153,28,37],[s*101,46,-164,31,34],[s*106,23,-160,33,30]],
        [hide,granite,hide,0x5e3432,0x463639,hide,soot],{m:D(32,7),n:D(34,6),lobes:8,spin:1.2*s,roughCoat:[482,12]});
      clawFoot(leg,[s*106,0,-146],48,s*.53);
      const arm=organ(g,s<0?'Sickle forelimb':'Grasping forelimb',s<0?'armL':'armR',[s*91,269,36]);
      const upper=[[s*64,280,39,41],[s*104,281,38,65,71],[s*132,261,38,59,61],[s*147,229,41,48,55],
        [s*154,194,48,40,45],[s*161,158,69,39,41],[s*167,138,86,34,32]];
      meatCord(arm,upper,[soot,hide,0x5b3936,0x6d272a,0x532829,0x6b3336,hide],
        {m:D(39,8),n:D(39,7),lobes:8,depth:.084,spin:s*1.2,roughCoat:[555,13]});
      tube(arm,[[s*69,286,41,18],[s*103,305,44,52,62],[s*133,294,45,53,53],[s*154,267,48,31,43],[s*165,247,61,1]],
        [ash,0x524341,hide,granite,ash],{m:D(32,6),n:D(24,5),lobes:6,depth:.094,spin:s*.58,roughCoat:[175,8]});
      if(detail){
        for(let j=0;j<7;j++){
          const v=(j+.5)*PI/7;
          const path=upper.slice(1).map(p=>[p[0]+s*(.87*p[3]*sin(v)+5),p[1]+.18*p[3],p[2]+p[4]*cos(v)]);
          thread(arm,path,j%3?[soot,0x653335,raw,hide,soot]:[horn,hide,rust,meat],2.6,'skin',22);
        }
      }
      if(s>0){
        meatCord(arm,[[s*158,170,69,32],[s*162,151,93,47,51],[s*148,121,119,43,47],
          [s*133,81,135,35,38],[s*130,45,144,33,33],[s*133,33,145,21,21]],[soot,hide,granite,hide,meat],
          {m:D(34,7),n:D(27,5),spin:.71,lobes:7,roughCoat:[850,17]});
        clawFoot(arm,[s*133,0,152],59,-.24,5);
      }else{
        meatCord(arm,[[-147,183,67,30],[-157,169,91,43,52],[-151,146,112,37,40],[-142,129,132,27,28],[-128,119,145,4]],
          [soot,hide,0x602d30,meat,soot],{m:D(29,7),n:D(25,5),spin:-.81});
        thorn(arm,[[-142,149,122,15],[-134,141,146,15],[-125,133,164,10],[-107,131,179,.1]],marrow,{surf:'tooth',m:D(14,4),n:D(14,3)});
        const A=[[-169,237,12],[-188,211,10],[-204,177,4],[-209,132,11],[-202,92,33],
          [-182,52,77],[-160,27,131],[-144,12,200],[-129,3,274]];
        const B=[[-169,237,12],[-200,228,69],[-204,190,76],[-214,158,118],[-197,151,140],
          [-180,108,149],[-154,68,175],[-137,29,215],[-129,3,274]];
        const blade=carapace(arm,A,B,[-.982,.04,.16],{color:[worn,bone,0xe4b993,0xc69779,0xc49976,bone,horn,ivory],
          surf:'bone',n:D(41,10),m:D(29,5),camber:25,relief:.8,ribs:3,lip:1.25,veins:0,edgeCut:1});
        for(const t of [.17,.35,.53]){
          const p=blade(t,.92)[0];
          thorn(arm,[[...p,12],[p[0]-5,p[1]+12,p[2]+7,8],[p[0]-4,p[1]+23,p[2]+14,.08]],marrow,
            {surf:'bone',n:D(9,2),m:D(11,3)});
        }
        if(detail){
          for(let i=0;i<17;i++){
            const u=.16+.61*signal(i+.3),t=.19+.55*signal(i+.6);
            const curve=trace(v=>blade(v,u+.104*sin(v*17+i)+.018*sin(v*77))[0],16,t,min(.97,t+.06+.17*signal(i)));
            thread(arm,curve,[rust,red,liver,0x883025],.76+signal(i)*1.76,'blood',17);
          }
        }
      }
    }
    for(let i=0;i<3;i++){
      const y=218-i*42,z=90-i*29;
      meatCord(g,[[-61,y+21,z-37,5],[-38,y+11,z-7,18,19],[-8,y+3,z,28,24],
        [32,y+6,z-1,23,20],[58,y+18,z-31,5]],[soot,hide,0x715345,hide,soot],
        {axis:Y,n:D(21,4),m:D(17,5),depth:.082,lobes:5,roughCoat:[90,7]});
    }
    dorsal(g,[[363,137,.43],[371,102,.57],[368,64,.78],[354,19,.96],[330,-26,1.14],
      [302,-67,1.16],[278,-109,1.29],[253,-147,1.12],[225,-181,.82]],79);
    dorsal(g,[[338,65,.73],[320,13,.93],[311,-27,1.18],[281,-78,1.19],[249,-124,1.14],[211,-159,.93]],82,
      {paired:true,spread:68});
    const head=maw(g,[0,319,163],.96,{yaw:-.04,pitch:-.125,gape:102,invert:true,drool:1.33,weathered:.86});
    for(const s of sides){
      thorn(head,[[s*26,-95,37,11],[s*45,-99,53,12],[s*60,-96,60,9],[s*72,-85,65,5],[s*78,-70,69,.11]],
        [hide,horn,worn,bone,ivory],{surf:'tooth',m:D(16,5),n:D(17,5),depth:.073});
      if(detail)blood(head,[s*32,-103,58],64,2,s+2);
    }
    return proportions(g,.96,1.17,.95);
  }
  // Overlapping scutes share a polar profile. Each one is wider at the
  // exposed edge and has a bony keel and a toothed, downturned lip.
  function vaultback(){
    const g=organ(root,'Vaultback');
    const profile=[[7,7],[33,137],[69,194],[111,225],[155,223],[199,207],[242,176],[278,132],[308,78],[319,2]];
    function dorsalPoint(t,a,off=0) {
      const [y,r]=spline(profile,t);
      const w=r*(1+.019*sin(14*a+t*8)+.014*cos(21*a-9*t))+off;
      return [w*sin(a),y,zScale(a)*w*cos(a)-16];
    }
    function zScale(a){return 1.13+.024*cos(6*a);}
    grid(g,D(32,10),D(66,23),(t,v)=>[dorsalPoint(t,v*tau),grad([soot,basalt,hide,meat,0x451816,0x5e3032,soot,granite],t)],'skin');
    for(const s of sides){
      for(const j of [0,1,2]){
        const x=[81,175,174][j],z=[193,35,-137][j],y=j===0?131:118;
        const hip=[s*(x-24),y,z-18];
        const leg=organ(g,'Column '+j,(s<0)!==(j===1)?'legL':'legR',hip);
        meatCord(leg,[[...hip,27,29],[s*x,y-14,z,43,44],[s*(x+22),92,z+13,42,47],
          [s*(x+33),63,z+23,34,38],[s*(x+36),35,z+22,32,33],[s*(x+36),18,z+24,28,26]],
          [soot,0x562329,meat,granite,hide,soot],{n:D(24,5),m:D(24,6),depth:.086,spin:s*.75});
        const foot=[s*(x+36),0,z+29];
        clawFoot(leg,foot,43,s*(.13+j*.49),3);
        const greave=organ(leg,'Split shin');
        greave.position.set(...foot);greave.rotation.y=s*(.13+j*.49);
        grid(greave,D(14,4),D(35,8),(t,v)=>{
          const a=tau*v;
          const w=cos(a*5+.28*sin(7*t));
          const r=(33+13*t+4*sin(t*PI))*(1+.093*w);
          const y=117-t*72+(8-17*t)*w;
          return [[sin(a)*r,y,cos(a)*r*.96+t*9-9],mul(grad([hide,granite,ash,granite,0x624944,worn],t),.87+.34*w)];
        },'shell',true,true);
        if(detail) {
          for(let k=-1;k<=1;k++) {
            const a=k*1.25;
            thorn(greave,[[sin(a)*36,106,cos(a)*36-7,4],[sin(a)*43,79,cos(a)*47-2,6],[sin(a)*49,47,cos(a)*49,3.6],
              [sin(a)*51,33,cos(a)*52,.1]],[hide,horn,ash,worn],{n:12,m:8,surf:'shell'});
          }
        }
      }
    }
    const tiers=[
      [.315,.553,11,.5],[.46,.698,11,0],[.602,.814,9,.5],[.742,.937,7,0],[.862,.986,5,.5]
    ];
    for(let r=0;r<tiers.length;r++){
      const [low,high,count,phase]=tiers[r];
      for(let j=0;j<count;j++){
        const center=(j+phase)*tau/count;
        if(!r&&cos(center)>.86)continue;
        const shell=organ(g,'Carapace tier '+r);
        const sample=(t,v)=>{
          const u=2*v-1,tip=abs(u),q=cos(u*PI*3.7+sin(t*4+j));
          const relief=(1-t)**2;
          const a=center+u*(PI/count)*(1.19-.27*t+.05*sin(12*t+j))+.068*sin(PI*t+j)+.013*sin(t*22+j+u*6);
          const L=low+relief*(.033*tip-.021*(1-tip)**4-.009*q+.008*sin(v*39+j)+.006*sin(u*53+j)+.019*sin(2*j+v*4));
          const h=L+(high-L)*t;
          const peak=(1-tip)**4;
          const offset=(11+19*relief+6*sin(PI*t)+11*peak+2.8*q-8*tip*tip)*(1-.89*t*t);
          const p=dorsalPoint(h,a,offset);
          p[1]+=7+7*r/5+peak*(5+9*t)+2.7*q+4*sin(j+v*8)+2.3*sin(u*13+7*t+j)+1.4*sin(11*t);
          const c=grad([0x8f6d55,0x513d37,0x363032,0x433e3e,0x2d2828,0x4b3a31,0x322928],t);
          return [p,mul(c,.74+.19*q+.44*peak+.12*sin(7*t+v*13))];
        };
        grid(shell,D(12,4),D(22,5),sample,'shell',false);
        if(detail) {
          grid(shell,2,22,(t,v)=>{
            const [p]=sample(0,v);
            return [[p[0]*(1-t*.058),p[1]-10*t,p[2]*(1-t*.058)],grad([worn,hide,soot],t)];
          },'shell',false);
          const keel=trace(t=>sample(t,.5)[0],12,.02,.96);
          thread(shell,keel,[horn,ash,worn,granite,horn],1.55,'bone',12);
          thread(shell,trace(v=>sample(.014,v)[0],22),[hide,horn,worn,ash,bone],1.26,'bone',22);
          if((j+r)%3===0||r===4){
            const spine=sample(.73,.5)[0];
            const n=[sin(center),0,cos(center)];
            thorn(shell,[[...add(spine,mul(Y,-14)),9],[...spine,7.5],
              [...add(add(spine,mul(n,21)),mul(Y,12+5*cos(j))),.15]],[hide,granite,ash,worn],{m:8,n:7,surf:'shell'});
          }
        }
      }
    }
    // Staggered midline shields cover the seams in the radiating plates.
    for(let i=0;i<4;i++){
      const z=106-i*64,y=327-abs(z)*.114;
      const A=[[-71,y-24,z+37],[-54,y-7,z+28],[-21,y+9,z+16],[0,y+12,z+22],[27,y+10,z+10],[59,y-8,z+24],[71,y-24,z+37]];
      const B=[[-71,y-24,z+37],[-62,y-3,z-18],[-35,y+3,z-39],[0,y+9,z-64],[39,y+5,z-41],[58,y-8,z-12],[71,y-24,z+37]];
      carapace(g,A,B,Y,{camber:11,n:D(21,5),m:D(13,3),veins:1,edgeCut:1.6,lip:1.7,back:false,relief:1.4,ribs:4,color:[ash,granite,0x42373a,ash,0x312d2c,hide]});
      thorn(g,[[0,y+7,z-7,16,13],[0,y+14,z-20,11,12],[0,y+31,z-36,.1,.1]],[soot,granite,ash,worn],
        {n:D(10,2),m:D(11,3),surf:'shell'});
    }
    const head=maw(g,[0,142,257],.85,{pitch:.14,gape:51,drool:.81,weathered:.23});
    head.scale.x=.97;
    for(const s of sides){
      const A=[[s*8,45,16],[s*29,79,2],[s*54,73,-29],[s*88,53,-44],[s*121,23,-56],[s*139,-3,-65]];
      const B=[[s*8,45,16],[s*27,21,42],[s*52,18,20],[s*68,-3,15],[s*97,10,-25],[s*139,-3,-65]];
      const flange=carapace(head,A,B,[s*.24,.79,.57],{color:[bone,worn,ivory,bone,worn,ash],camber:16,
        n:D(28,6),m:D(23,3),relief:2.6,ribs:3,lip:1.82,veins:1,edgeCut:2,surf:'bone',flip:s>0});
      for(const t of [.19,.42,.66,.83]){
        if(detail){
          thread(head,trace(u=>flange(t+.036*sin(9*u+3*t)+.019*sin(27*u),u)[0],13),
            [horn,worn,0x813d2d,0x5e2927,hide],1.45,'blood',14);
        }
        const p=flange(t,.09)[0];
        thorn(head,[[...p,7],[p[0]+s*5,p[1]+8,p[2]-5,4.5],[p[0]+s*6,p[1]+17,p[2]-14,.1]],
          [worn,bone,ivory],{n:D(9,2),m:D(9,3),surf:'bone'});
      }
    }
    return g;
  }
  function castanet(){
    const g=organ(root,'Castanet');
    meatCord(g,[[0,180,-80,12],[0,230,-71,52,55],[0,269,-35,79,89],[0,283,10,72,89],
      [0,305,53,53,63],[0,337,91,41,42],[0,339,117,21,20]],
      [soot,hide,granite,hide,0x5c2a2a,meat,soot],{n:D(38,7),m:D(40,8),spin:.91,lobes:8});
    // One rear prop under the abdomen and two forward struts.
    for(const s of [-1,0,1]){
      const leg=organ(g,s?'Splayed strut':'Caudal prop',s?(s<0?'legL':'legR'):'armR',s?[s*62,245,0]:[0,249,-68]);
      const P=s?[
        [s*38,265,-4,30],[s*72,237,2,40,46],[s*95,199,19,30,41],[s*119,169,28,28,34],
        [s*128,151,34,25,28],[s*140,128,45,21,23],[s*152,103,54,15,19],
        [s*164,76,69,15,19],[s*173,56,77,18,20],[s*179,34,81,23,24],[s*184,21,84,27,25]
      ]:[
        [0,248,-41,28],[0,215,-74,46,49],[0,186,-112,41,45],[0,164,-151,33,38],[0,141,-168,24,27],
        [0,108,-175,19,20],[0,76,-181,15,18],[0,47,-181,20,24],[0,24,-182,24,26]
      ];
      meatCord(leg,P,[soot,meat,0x5f2527,hide,granite,raw,0x633032,ash,0x523632,soot],
        {n:D(40,9),m:D(24,6),lobes:6,spin:s?1.3*s:.3,depth:.103});
      const q=P.at(-1);
      clawFoot(leg,[q[0],0,q[2]],41,s*.46,4);
      const plate=P.slice(2,7).map((p,i)=>[p[0]+s*5,p[1]+6,p[2]+p[4]*.69,[8,28,31,19,.1][i],[5,17,17,10,.1][i]]);
      tube(leg,plate,[hide,ash,0x73584b,ash,worn],{lobes:4,depth:.19,n:D(19,4),m:D(21,5),spin:s*1.2});
      const shin=P.slice(-4).map((p,i)=>[p[0],p[1]+4,p[2]+p[4]*.75,[2,14,22,11][i],[3,7,12,7][i]]);
      tube(leg,shin,[hide,ash,0x73574b,worn],{m:D(20,4),n:D(17,3),lobes:5,depth:.15});
      if(detail)for(let i=-1;i<=1;i++){
        thread(leg,P.slice(1).map(p=>[p[0]+p[3]*i*.6,p[1],p[2]+p[4]*(i?.78:1)]),[liver,raw,hide,0x7b322c,worn],2,'skin',31);
      }
    }
    for(const s of sides){
      // A lobe filled with smaller pear-shaped ampullae feeds the rank
      // of tubes nested between a fixed lower valve and a hinged upper one.
      const sac=organ(g,'Venom reservoir','pulse',[s*99,268,23]);
      const sample=(u,v)=>{
        const a=tau*v,t=u*PI;
        const w=sin(t)*(1+.046*cos(a*7+t)+.013*sin(a*17-t*4));
        const p=[s*105+71*w*cos(a),268-68*cos(t),20-79*w*sin(a)];
        const c=grad([soot,0x664038,0x72463d,0x7e483e,0x622622,soot],u);
        return [p,mul(c,1+.28*sin(7*a+t))];
      };
      grid(sac,D(27,8),D(36,11),sample,'skin');
      for(let i=0;i<D(34,4);i++){
        const u=.29+.39*signal(i*.74+s*.93),v=.55+.39*((i*.618+signal(i+s)*.041)%1);
        const [p]=sample(u,v);
        const r=8+4*signal(i+.14+s);
        orb(sac,[p[0]*.973,p[1],p[2]-r*.56],[r,r*1.07,r],[soot,0x6b3534,0x955a45,0x865344,meat],
          'skin',Y,X,D(11,4),D(7,3));
      }
      if(detail)for(let j=0;j<7;j++) {
        const v=.56+.063*j;
        const path=trace(u=>sample(u,v+.031*sin(7*u+.19*j))[0],17,.14,.86);
        thread(sac,path,[soot,hide,liver,raw,hide],1.22,'blood',18);
      }
      const upper=organ(g,'Upper valve '+s,s<0?'wingL':'wingR',[s*56,333,-31]);
      const lower=organ(g,'Lower valve '+s);
      function bank(G,a,b,up){
        const plate=carapace(G,a,b,[s*.11,up?.91:-.9,.28],{color:[soot,hide,0x734136,0x67413c,0x684133,horn,ash],
          camber:up?31:19,relief:3.35,ribs:5,surf:'shell',lip:2,veins:4,edgeCut:1.4,n:D(31,8),m:D(23,5),flip:up?s>0:s<0});
        tube(G,b.map((p,i)=>[...p,[2,12,11,10,12,9,7,1][i]]),[soot,0x65312e,hide,ash,0xb68d68,0x693933,worn,horn],
          {axis:Y,m:D(17,4),n:D(30,7),lobes:5,depth:.21,spin:.47,surf:'bone'});
        // A torn secondary lamina folds back over the rim, exposing
        // pale bone, and small muscular folds run up to it from inside.
        const flange=(u,v)=>{
          const pt=plate(u,.99-.17*v,true)[0];
          const ridge=cos(23*u)+.7*cos(49*u+3*v)+.4*cos(63*u+5*v);
          pt[1]+=(up?1:-1)*(10+ridge*7.2)*sin(PI*u)*(v-.85);
          pt[2]+=sin(PI*u)*(17+2*ridge-7*v);
          return [pt,grad([horn,ivory,bone,0x813d2d,hide],v)];
        };
        grid(G,D(39,9),D(6,2),flange,'bone',false,up?s>0:s<0);
        if(detail) {
          const edge=trace(t=>flange(t,.03)[0],42,.08,.98);
          thread(G,edge,[hide,ash,ivory,horn,worn],1.62,'bone',46);
          for(let j=0;j<8;j++){
            const v=.09+j*.103;
            const path=trace(t=>plate(v+.023*sin(t*5+j),t,true)[0],14,.16,.97);
            thread(G,path,[liver,raw,0x813d2d,gum,horn],3.4,'blood',17);
          }
        }
        for(const t of [.21,.38,.55,.71,.86]){
          const p=plate(t,.96)[0];
          thorn(G,[[...p,6],[p[0]+s*8,p[1]+(up?9:-7),p[2]+3.5,4],
            [p[0]+s*14,p[1]+(up?12:-13),p[2]+7,.15]],[hide,horn,bone],{surf:'bone',m:D(9,3),n:D(10,2),depth:.16});
          if(detail&&t>.6)blood(G,p,22+13*sin(14*t),1.1,Math.floor(t*17));
        }
        if(detail){
          for(let j=0;j<7;j++){
            const u=.14+.75*signal(j+2.18);
            const curve=trace(t=>plate(t,u+.07*cos(21*t+4*j))[0],14,.05+.03*j,.52+.07*j);
            thread(G,curve,[soot,0x79312e,liver,rust],1.32,'blood',16);
          }
        }
        return plate;
      }
      const A=[[s*36,316,-1],[s*67,332,-51],[s*106,356,-74],[s*141,352,-76],
        [s*184,331,-47],[s*213,305,-21],[s*223,291,9],[s*232,281,39]];
      const B=[[s*36,316,-1],[s*63,369,42],[s*98,410,78],[s*125,430,107],
        [s*168,417,121],[s*202,394,112],[s*229,366,99],[s*232,281,39]];
      bank(upper,A,B,true);
      const C=[[s*32,307,35],[s*66,295,-40],[s*98,275,-52],[s*130,281,-64],
        [s*169,281,-39],[s*197,286,-17],[s*211,299,22],[s*219,303,49]];
      const E=[[s*32,307,35],[s*59,303,86],[s*88,318,103],[s*118,330,114],
        [s*151,334,108],[s*182,334,92],[s*207,325,69],[s*219,303,49]];
      bank(lower,C,E,false);
      // The pleural membrane closes the space aft of the tubes.
      grid(lower,D(18,4),D(31,7),(t,v)=>{
        const u=.09+v*.861;
        const q=mix(spline(C,u),spline(A,u),t);
        const wrinkle=sin(t*8+v*32);
        const y=sin(PI*v)*sin(PI*t);
        q[1]+=4*wrinkle;
        q[2]+=22*y+wrinkle*3;
        return [q,mul(grad([wet,liver,0x622523,meat,hide],t),.8+.29*wrinkle)];
      },'skin',false,s>0);
      const rack=organ(g,'Organic artillery '+s,'recoil',[s*111,328,10]);
      for(let j=0;j<5;j++){
        const x=85+j*23,y=358+10*sin(j*.86),z=78-3*j;
        const mouth=[s*x,y,z];
        const P=[[s*(56+18*j),306,0,15],[s*(62+19*j),316,24,14],
          [s*(x-22),y-27,z-41,10],[s*(x-8),y-9,z-14,8],[...mouth,7.5]];
        meatCord(rack,P,[soot,meat,0x622226,0xb73333,0xd34444],{surf:'blood',n:D(16,4),m:D(13,5),depth:.036,lobes:5});
        // Open bore and swollen lip share a perpendicular cut at the tip.
        const b=norm(sub(mouth,P[3])),a=norm(cross(Y,b)),d=cross(b,a);
        grid(rack,D(7,3),D(16,6),(t,v)=>{
          const [r,h]=spline([[.1,-13],[3,-6],[4.5,.3],[6.5,2],[7.5,.4],[8,-2]],t);
          return [add(add(mouth,mul(b,h)),mul(add(mul(a,cos(v*tau)),mul(d,sin(v*tau))),r)),
            grad([0x130408,0x1e0509,0x70141c,0xd65045,0x982733],t)];
        },'blood',true,true);
      }
      meatCord(g,[[s*16,281,44,12],[s*24,251,60,17],[s*20,225,57,12],[s*14,208,32,4]],
        [meat,0x662927,liver,soot],{n:D(17,4),m:D(18,5),lobes:5,spin:.43});
    }
    const h=maw(g,[0,345,113],.66,{pitch:.06,gape:51,drool:1.65,weathered:.81});
    for(const s of sides) {
      thorn(h,[[s*45,-3,23,9],[s*51,-15,30,11],[s*55,-43,43,8],[s*51,-73,51,5],[s*42,-91,44,.12]],
        [hide,horn,bone,ivory,0x6b3523],{m:D(14,4),n:D(19,4),surf:'tooth'});
    }
    return proportions(g,.97,1.035,1);
  }
  return [lancet,hem,suture,pruner,vaultback,castanet][number]();
}
export const views=[[-1.086,.105],[-1.17,.103],[-.13,.083],[-.73,.103],[-.38,.118],[-.035,.101]];
export function build(index,detail=true){return dressSerein(workshop(detail,index),index,detail)}
