import { dressSerein } from './serein-regalia.js';

// Serein Clade / predator air fleet. Coordinates follow the long axis of the animal (+Z).
const T = globalThis.THREE;
const {sin, cos, pow, abs, sqrt, PI, max, min, floor, exp} = Math;
const TAU = PI * 2, X = [1,0,0], Y = [0,1,0], Z = [0,0,1], O = [0,0,0], both = [-1,1];
const clamp = t => max(0, min(1, t));
const mix = (a,b,t) => a+(b-a)*t;
const hump = t => max(0, sin(PI*t));
const add = (a,b,s=1) => [a[0]+b[0]*s, a[1]+b[1]*s, a[2]+b[2]*s];
const mul = (a,k) => [a[0]*k, a[1]*k, a[2]*k];
const lerp = (a,b,t) => [mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)];
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot = (a,b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm = a => mul(a,1/max(1e-9,sqrt(dot(a,a))));
const frame = (o,u,v,w) => (x,y,z) => [o[0]+x*u[0]+y*v[0]+z*w[0],o[1]+x*u[1]+y*v[1]+z*w[1],o[2]+x*u[2]+y*v[2]+z*w[2]];
const mirror = (a,s) => [s*a[0],a[1],a[2]];
const curve = pts => t => {
  const q = clamp(t)*(pts.length-1), i=min(pts.length-2,floor(q)), h=q-i;
  const a=pts[max(0,i-1)],b=pts[i],c=pts[i+1],d=pts[min(pts.length-1,i+2)];
  return b.map((v,k)=> v+.5*h*((c[k]-a[k])+h*((2*a[k]-5*v+4*c[k]-d[k])+h*(-a[k]+3*v-3*c[k]+d[k]))));
};
const rgb = hex => (T.ColorManagement.legacyMode ? new T.Color(hex).convertSRGBToLinear() : new T.Color(hex)).toArray();
const bone=rgb(0x9d7a5e),ivory=rgb(0xd0ab72),sand=rgb(0x906442),
      horn=rgb(0x30272b),cinder=rgb(0x19151b),ash=rgb(0x635456),umber=rgb(0x48332b),
      smoke=rgb(0x62473d),oat=rgb(0x986c58),clay=rgb(0x69362d),skin=rgb(0x533e36),
      wine=rgb(0x380b0e),dried=rgb(0x3e0407),clot=rgb(0x6b0d12),blood=rgb(0xaf1b12),
      lip=rgb(0x74231e),sinew=rgb(0x863332),mouth=rgb(0x130406),
      pit=rgb(0x050304),ember=rgb(0xeb0b08);
const tint = (a,b,k) => lerp(a,b,clamp(k));
const ridge = (u,n=4) => pow(.5+.5*cos(TAU*u),n);
const spec={
  hide:[.65,.21], scar:[.54,.25], scales:[.54,.29], bone:[.57,.21], talon:[.41,.28],
  sinew:[.381,.17], meat:[.46,.17], blood:[.24,.02], eye:[.22,.02], hole:[.82,.01],
  wing:[.49,.11], yolk:[.28,.12], spark:[.3,.0,1,0xff0301,1.31],
  coal:[.21,.06,1,0xff1a06,.5]
};

// Same deterministic pigment field across tissue boundaries. Dense folds retain their own grain.
function hash(x,y,z) {
  let h=Math.imul(7919,x)^Math.imul(104729,y)^Math.imul(174209,z);
  h=Math.imul(h^(h>>>16),0x85ebca6b);
  return ((h^(h>>>13))>>>0)/2147483648-1;
}
function noise(p,s) {
  const x=p[0]*s+14.87,y=p[1]*s+5.51,z=p[2]*s+36.33,i=floor(x),j=floor(y),k=floor(z);
  const h=x-i,g=y-j,f=z-k;
  const a=(y,z)=>mix(hash(i,y,z),hash(i+1,y,z),h);
  return mix(mix(a(j,k),a(j+1,k),g),mix(a(j,k+1),a(j+1,k+1),g),f);
}
const fracture=p=>noise(p,3.6)*.68+noise(p,10.12)*.4+noise(p,23)*.21;
const pigment=(a,b,k=1)=> (u,v,p)=>{
  const mottled=.41+.61*noise(p,1.71)+.57*noise(p,6.12)+.34*noise(p,27);
  return mul(tint(a,b,mottled),max(.095,k*(.64+.56*noise(p,39)+.21*cos(TAU*(v*8+u*.62)))));
};
const leather=pigment(umber,smoke,.86), bruised=pigment(wine,smoke,.84), dark=pigment(cinder,ash,.73),
      raw=pigment(dried,sinew), fossil=pigment(umber,bone,.82), gore=pigment(dried,blood), chitin=pigment(horn,skin),
      muscle=(u,v,p)=>tint(raw(u,v,p),lip,.26*ridge(v*11+u*.78)), tooth=(u,v,p)=>tint(tint(sand,ivory,.32+u*.97),clot,
        .67*u**4*(.56+.63*noise(p,19)+.4*cos(v*31+u*7))+.76*exp(-u*11));
const tusk=(u,v,p)=>tint(tooth(u,v,p),clot,clamp(3.1*u-1.6)*(.93+.25*noise(p,18))+.37*ridge(v*4+.61*u));
function atelier(detail) {
  const root = new T.Group(), mats={}, batches=new Map();
  let node=root, seed=6417;
  const random = () => (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const res=(a,b)=>detail ? a : b;
  function batch(kind) {
    if (!batches.has(node)) batches.set(node,{});
    return batches.get(node)[kind] ??= {pos:[],clr:[],idx:[]};
  }
  function finish() {
    for (const [parent,parts] of batches) for(const [kind,{pos,clr,idx}] of Object.entries(parts)) {
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(clr,3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const [roughness,metalness,opacity=1,emissive=0,emissiveIntensity=0]=spec[kind];
      const wet=['hide','scar','sinew','meat','blood','eye','hole'].includes(kind);
      // Bone, talon and scale buckets retain their shared batches, but gain a
      // thin wet-mineral coat so the flying brood reads as living deep-water
      // armour instead of flat matte props under grazing light.
      const lacquer=['scales','bone','talon'].includes(kind);
      const settings={color:0xffffff,roughness,metalness,vertexColors:true,
        opacity, transparent:opacity<1, depthWrite:opacity===1, side:T.DoubleSide,emissive,emissiveIntensity};
      if(wet||lacquer) Object.assign(settings,{clearcoat:kind==='blood'||kind==='eye'?.9:lacquer?.34:.46,clearcoatRoughness:kind==='blood'||kind==='eye'?.09:lacquer?.18:.29});
      const mat=mats[kind]??=new (wet||lacquer?T.MeshPhysicalMaterial:T.MeshStandardMaterial)(settings);
      const mesh=new T.Mesh(geo,mat);
      mesh.name=kind;
      parent.add(mesh);
    }
    return root;
  }
  function rig(motion,pivot,fn) {
    const base=node;
    node=new T.Group();
    node.userData={motion,pivot};
    node.name=motion;
    base.add(node);
    fn();
    node=base;
  }
  function grid(kind,n,m,fn,col,wrap=false,flip=false,hole=null) {
    const {pos,clr,idx}=batch(kind), start=pos.length/3, stride=m+!wrap;
    for(let i=0;i<=n;i++) for(let j=0;j<stride;j++) {
      const u=i/n,v=j/m,p=fn(u,v,i,j);
      pos.push(...p);
      clr.push(...(typeof col==='function'?col(u,v,p):col));
      if(i===n||j===m||hole?.((i+.5)/n,(j+.5)/m)) continue;
      const a=start+i*stride+j, b=a+stride, c=start+i*stride+(j+1)%stride,d=c+stride;
      if(flip) idx.push(a,c,b,b,c,d);
      else idx.push(a,b,c,b,d,c);
    }
    return fn;
  }
  // Parallel transport the cross-section so twisting filaments keep a smooth highlight.
  function tube(kind,path,r,col=bone,n=18,m=6,aspect=1,axis=null,relief=0) {
    const f=typeof path==='function'?path:curve(path), pts=[], rad=[], a=[], b=[];
    for (let i=0;i<=n;i++) {
      const u=i/n, p=f(u);
      pts.push(p);
      const w=norm(add(f(u+.0001>1?1:u+.0001),f(max(0,u-.0001)),-1));
      const ref=axis??a[i-1]??(abs(w[1])>.94?X:Y);
      b.push(norm(cross(w,ref)));
      a.push(cross(b[i],w));
      rad.push(max(.00008,typeof r==='function'?r(u):r));
    }

    const at=(u,v,i)=>{
      if(i===undefined){
        const h=clamp(u)*n, k=min(n-1,floor(h));
        return lerp(at(u,v,k),at(u,v,k+1),h-k);
      }
      const lateral=typeof aspect==='function'?aspect(u):aspect;
      const dir=add(mul(a[i],cos(TAU*v)),b[i],lateral*sin(TAU*v));
      const p=add(pts[i],dir,rad[i]);
      if(!relief)return p;
      return add(p,dir,rad[i]*relief*(.65*fracture(p)+.24*cos(5*TAU*v+2.3*u)+.19*sin(21*u+4*v)));
    };
    grid(kind,n,m,at,col,true,true);
    if(detail) {
      const {idx,pos}=batch(kind),start=pos.length/3-(n+1)*m;
      for(let i=1;i<m-1;i++){
        if(rad[0]>.003)idx.push(start,start+i+1,start+i);
        if(rad[n]>.003)idx.push(start+n*m,start+n*m+i,start+n*m+i+1);
      }
    }
    return at;
  }
  function orb(kind,p,scale,col,n=8,m=14,transform=null) {
    return grid(kind,n,m,(u,v)=>{
      const x=sin(PI*u)*cos(TAU*v)*scale[0],y=cos(PI*u)*scale[1],z=sin(PI*u)*sin(TAU*v)*scale[2];
      return transform?transform(x,y,z):add(p,[x,y,z]);
    },col,true,true);
  }
  function bead(kind,p,r,col=ember,elong=1) {
    const {pos,clr,idx}=batch(kind),start=pos.length/3;
    for(const k of both) for(const a of [X,Y,Z]) {
      pos.push(...add(p,a,k*r*(a===Z?elong:1)));
      clr.push(...col);
    }
    for (const x of [0,3]) for (const y of [1,4]) for(const z of [2,5])
      if ((x+y+z)%2) idx.push(start+x,start+z,start+y);
      else idx.push(start+x,start+y,start+z);
  }
  function seam(path,r,col=muscle,n=15,kind='scar') {
    if(!detail)return;
    return tube(kind,path,t=>r*(.04+.96*hump(t)**.53),col,n,5,.8);
  }
  // Closed loft along the back. Control rings specify height, station, beam and depth.
  function hull(points,n,m,kind,col,relief=.065,offset=O) {
    const path=curve(points);
    const at=(u,v)=>{
      const [y,z,w,h]=path(u),a=v*TAU,d=[sin(a)*w,cos(a)*h,0];
      const p=add(add([0,y,z],d),offset);
      return add(p,d,relief*(fracture(p)+.2*cos(6*a+u*4.17)+.16*cos(11*a-.84*u)));
    };
    return grid(kind,n,m,at,col,true,points[0][1]>points.at(-1)[1]);
  }
  function spike(path,r,col=dark,n=10,m=7,flatten=1,lod=4) {
    return tube('talon',path,t=>r*(1-t)**.87*(.9+.21*hump(1.4*t)),
      col,res(n,lod),res(m,4),flatten,null,.089);
  }
  function drip(p,len,r=.019) {
    if(!detail)return;
    const q=add(p,Y,-len);
    const a=add(lerp(p,q,.22),[random()-.5,0,random()-.5],r*1.45);
    tube('blood',[p,a,q],t=>r*(.21+1.44*exp(-t*11)+.27*t**7),gore,7,4);
    orb('blood',q,[r*.76,r*1.55,r*.73],clot,4,5);
  }
  // Punched socket with an irregular ridged orbital rim.
  function socket(p,w,h,normal=Z,brow=fossil,amt=.2) {
    const z=norm(normal),x=norm(cross(Y,z)),y=cross(z,x),at=frame(p,x,y,z);
    const disk=(u,v)=>{
      const a=v*TAU, r=1+amt*cos(u*TAU)+.081*cos(3*a+.85)+.043*cos(5*a),d=sin(u*TAU)*h*amt;
      return at(w*r*sin(a),h*r*cos(a),d+.1*h*cos(3*a+.25)+.12*h*cos(a));
    };
    if(detail) grid('bone',7,17,disk,brow,true);
    orb('hole',O,[w,h,.32*h],pit,res(7,3),res(12,6),(a,b,c)=>at(a,b,c-.04*h));

  }
  return {root,finish,detail,res,rig,grid,tube,orb,bead,seam,hull,spike,drip,socket,random};
}

// Projecting vomer, tapering dentary and two rows of broken teeth leave a deep irregular gape.
function maw(a,origin,r,opt={}) {
  const {res,detail,grid,tube,spike,seam,drip,socket,hull,random}=a;
  const {small=false,lower=false,canine=1,skinTone=fossil,open=1}=opt;
  const q=(n,l)=>res(small?Math.ceil(n*.53):n,small&&l>4?l-1:l),f=(x,y,z)=>add(origin,[x,y,z],r);
  const dry=(u,v,p)=>tint(tint(skinTone(u,v,p),bruised(u,v,p),.38),chitin(u,v,p),.24);
  const roof=hull([[.31,-2.17,.18,.216],[.468,-1.75,.939,.548],[.47,-1.11,.991,.501],
    [.462,-.56,.82,.486],[.487,-.071,.641,.345],[.517,.323,.506,.246],
    [.505,.54,.323,.187],[.446,.592,.102,.061]].map(p=>p.map(h=>h*r)),
    q(39,9),q(31,8),'bone',(u,v,p)=>tint(dry(u,v,p),bruised(u,v,p),.81*clamp(-cos(v*TAU))+.16*ridge(v*3+u)),
    .159,origin);
  const jaw=(v,k)=>{
    const x=2*v-1,arch=max(0,1-x*x),y=k>0?-.136+.536*arch**.663:.001-open*.553*arch**.6;
    return f((k>0?.773:.714)*x,y+.027*sin(43*v+k*4)+.018*cos(14*v),-1.076+1.644*arch**.96+(k<0?-.176:0));
  };
  const throat=(u,v)=>{
    const p=lerp(jaw(v,1),jaw(v,-1),u);
    return add(p,Z,-r*(.055+1.037*hump(u)*hump(v)));
  };
  grid('hole',q(13,4),q(31,8),throat,(u,v)=>tint(pit,wine,.55*ridge(u)*hump(v)+.22*u**5));
  const fangCol=(u,v,p)=>tint(mul(tooth(u,v,p),.88),dried,.58*exp(-2.21*u)+.19*noise(p,11));
  for(const k of both) {
    tube(k===1?'scar':'meat',v=>jaw(v,k),v=>r*(.054+.026*(1-hump(v))+.029*(k<0)+.023*ridge(18*v)),
      (u,v,p)=>tint(tint(bruised(u,v,p),wine,.5),umber,.39*ridge(v+.6)),q(38,8),q(9,4),1.05,null,.231);
    if(!detail) {
      // A short zig-zag gum edge keeps the open mouth legible at tactical distance.
      const count=small?5:9;
      grid('talon',count*2,1,(u,v)=>{
        const p=jaw(.183+.634*u,k);
        return add(p,[0,-k*(.079+.251*ridge(u*count+.5))*v,.059],r);
      },tooth,false,k>0);
    } else {
      const n=small?11:19;
      for(let j=1;j<n;j++) {
        if(!small&&((k===1&&j===9)||(k===-1&&(j===7||j===15))))continue;
        const v=(j+(k<0?.22:-.12)+.309*(random()-.5))/n,x=2*v-1;
        const base=add(jaw(v,k),Z,r*(k===1?.029:.032));
        const length=r*(.228+.192*random())*(.87+.17*hump(v));
        const tip=add(base,[-.265*x+.18*sin(9*j),-k,.09-.31*abs(x)],length);
        spike([base,add(lerp(base,tip,.46),Z,.037*r),tip],r*(.041+.042*random()),fangCol,small?4:7,small?4:6);
        if(j%3===0&&!small) {
          const b=add(base,Z,-.102*r);
          spike([b,add(b,[-.16*x,-k,.07],length*.89)],.053*r,tusk,5,5);
        }
      }
    }
  }
  if(detail) {
    const tongue=(u,v)=>{
      const h=hump(u),x=v*2-1;
      return f(x*.408*h**.38,-.403*open-.128*u+.109*h-.097*x*x,-1.13+1.507*u);
    };
    grid('meat',q(14,4),q(13,4),tongue,(u,v,p)=>tint(dried,mouth,.62));
    seam(t=>tongue(t,.5),r*.023,dried);
    // Ragged bony apron hides the bases of the incisors.
    const snout=(u,v)=>{
      const x=2*v-1,p=jaw(.21+.58*v,1),q=f(.511*x,.668-.189*x*x,.471-.41*x*x);
      return add(lerp(p,q,u),[0,-.023,.089],r*(.54+.83*hump(u)+.18*sin(v*53)));
    };
    grid('bone',q(8,3),q(23,8),snout,(u,v,p)=>tint(dry(u,v,p),bruised(u,v,p),.51*ridge(v*12+u*.4)+.28*(1-u)),false,true);
  }
  for(const s of both) {
    const path=pts=>curve(pts.map(([x,y,z])=>f(x*s,y,z)));
    const zygoma=path([[.337,.396,.41],[.567,.331,.075],[.767,.153,-.429],[.961,.061,-.959],[.942,.337,-1.801]]);
    tube('bone',zygoma,t=>r*(.114+.037*cos(6.61*t))*hump(t)**.49,
      dry,q(27,5),q(10,4),1.3,null,.231);
    const jawBone=path([[.029,-.515*open,.387],[.33,-.541*open,.136],[.617,-.412*open,-.506],
      [.787,-.137,-1.02],[.729,.168,-1.69]]);
    tube('hide',jawBone,t=>r*(.083+.104*hump(t)**.72),bruised,q(23,6),q(11,4),.889,null,.197);
    const caninePath=path([[.404,.409,.193],[.532,.226,.389],[.621,-.042*canine,.496],
      [.679,-.336*canine,.664],[.693,-.798*canine,.864]]);
    const canineSurface=spike(caninePath,r*.164,tusk,q(24,6),q(11,4),.963,5);
    if(!small) for(let k=0;k<4;k++) seam(t=>canineSurface(.22+.764*t,.25*k+.047*sin(t*7+k)),.011*r,
      k%2?clot:bruised,13,'blood');
    if(lower) spike(path([[.463,-.452,-.026],[.712,-.36,.089],[.813,-.046,.264],[.846,.238,.381]]),
      .137*r,tooth,16,9,.914,4);
    socket(f(.136*s,.593,.57),.111*r,.104*r,[.201*s,.297,.96],dry,.237);
    if(detail) {
      const nasal=path([[.037,.492,.555],[.147,.692,.532],[.294,.628,.427],[.47,.475,.321]]);
      tube('bone',nasal,t=>.046*r*hump(t)**.7,dry,14,6,.83,null,.171);
      const hi=path([[.461,.398,.253],[.717,.221,-.196],[.87,.118,-.79],[.837,.209,-1.53]]);
      const lo=path([[.387,-.461*open,.121],[.583,-.458*open,-.331],[.839,-.206,-.95],[.739,.04,-1.57]]);
      const hinge=(u,v)=>add(lerp(hi(u),lo(u),v),X,s*r*(.032*cos(u*47+v*5)-.138*hump(v)*(1-u)));
      grid('meat',q(17,5),q(9,3),hinge,(u,v,p)=>tint(muscle(u,v,p),dried,.51*(1-u)),false,s>0);
      for(let j=0;j<5;j++)seam(t=>hinge(.046+j*.118+t*.184,t),.017*r,j%2?bruised:clot,11);
      tube('scar',path([[.257,.412,.535],[.414,.423,.317],[.538,.271,.218],[.512,.086,.112]]),
        t=>r*.073*hump(t)**.45,bruised,q(16,4),q(7,3),1.1,null,.25);
      if(!small) {
        const hollow=path([[.654,.485,-.108],[.826,.445,-.426],[.958,.377,-.99]]);
        tube('hole',hollow,t=>r*.067*hump(t)**.86,mouth,15,6,.757);
        for(let j=0;j<5;j++){
          seam(t=>roof(.078+.734*t,s*(.021+j*.038+.045*hump(t))),r*.024,dry,19);
          seam(path([[.668,.041,-.391],[.939,.111+j*.054,-.907],[.985,.071+j*.093,-1.641],[.716,.21+j*.081,-1.97]]),
            r*(.026+.006*j),j%2?fossil:bruised,17);
        }
        for(let j=0;j<5;j++) {
          const p=jaw(.5+(.029+j*.061)*s,-1),len=.07+.21*random();
          const gum=[add(p,[.027*s,.036,.021],r),add(p,[.024*s,-.06,.079],r),add(p,[.061*s,-len,.047],r)];
          seam(gum,r*(.011+.017*random()),j%2?bruised:clot,7,'blood');
          if(j%3===0)drip(gum[1],r*(.151+.224*random()),.011*r);
        }
        drip(caninePath(.962),r*(s<0?.338:.417),.024*r);
        if(lower)drip(jaw(.5+.082*s,-1),r*(s<0?.41:.621),.026*r);
        const saliva=jaw(.5+s*.163,1);
        seam([saliva,add(lerp(saliva,jaw(.5+s*.13,-1),.63),Z,r*.023),jaw(.5+s*.13,-1)],.009*r,dried,10,'blood');
      }
    }
  }
  drip(jaw(.5,-1),r*.387,.018*r);
}

// Bent forelimb and digitigrade hindquarter. Knuckles, nails and palm move together.
function limb(a,s,anchors,width,rear=false,digits=4,scale=1) {
  const {rig,tube,spike,seam,orb,res,detail,random}=a;
  const pts=anchors.map(p=>mirror(p,s)),base=pts[0],foot=pts.at(-1),joint=pts[2];
  const tag=(rear?'leg':'arm')+(s<0?'L':'R');
  rig(tag,base,()=>{
    const radius=curve(width.map(r=>[r])), center=curve(pts);
    const r=t=>radius(t)[0];
    const surface=tube('hide',center,r,(u,v,p)=>tint(leather(u,v,p),bruised(u,v,p),.23+.58*hump(1.85*u)),
      res(45,10),res(25,8),t=>.94+.1*sin(PI*3*t),null,.116);
    const thick=width[1], palm=width.at(-1);
    const digitBase=add(foot,[0,0,.12],scale);
    orb('hide',digitBase,[palm*1.23,foot[1]*1.053,palm*1.193],leather,res(10,4),res(17,7));
    for(let j=0;j<digits;j++){
      const offset=(j/(digits-1)-.5)*2;
      const b=add(foot,[s*offset*palm*.574,0,.019]);
      const w=palm*(.519-.072*abs(offset));
      const pos=(x,y,z)=>[foot[0]+s*offset*x*palm,y,foot[2]+z*palm*(1.14-.27*abs(offset))];
      const knuckle=pos(.89,w*1.08,.81),nail=pos(1.12,w*.93,1.29),tip=pos(1.487,.011,2.283);
      const curveToe=[b,knuckle,nail,lerp(nail,tip,.34)];
      tube('hide',curveToe,t=>w*(.81+.31*hump(t)-.37*t*t),leather,res(13,3),res(9,4),1.05,null,.13);
      spike([lerp(knuckle,nail,.71),lerp(nail,tip,.32),add(lerp(nail,tip,.72),Y,w*.15),tip],
        w*.88,(u,v,p)=>tint(dark(u,v,p),sand,u*u*.32),14,9,1.09,3);
      if(detail) {
        seam([add(b,Y,.22*scale),add(knuckle,Y,w*.999),add(nail,Y,.61*w)],w*.113,smoke,11);
        seam([add(knuckle,[w*.78,w*.44,0]),add(knuckle,Y,w*.91),add(knuckle,[-w*.8,w*.45,0])],
          w*.09,umber,11);
      }
    }
    if(detail) {
      // Muscle bellies and cords pull into the joint, with short crossed scars at the elbow.
      for(let j=0;j<6;j++){
        const v=.092+j*.144;
        const strand=t=>surface(t*.435+.045,v+.066*hump(t));
        const flex=t=>surface(t*.45+.482,v-.093*t);
        tube('hide',strand,t=>thick*.122*hump(t)**.86,j%2?bruised:leather,16,8,1.26,null,.12);
        tube('scar',flex,t=>thick*(.037+.042*(j%2))*hump(t)**.86,j%2?leather:bruised,17,7,1.43,null,.075);
        seam(t=>surface(.51+t*.436,v+.053-.081*t),.023*scale,j%2?skin:clay,16);
      }
      for(let j=0;j<4;j++) seam(t=>surface(.66+.058*j+.051*t,.18+.21*t),.019*scale,clay,9);
      const pad=add(joint,[s*.33,.146,-.42],width[2]);
      orb('scales',pad,[.59*width[2],.68*width[2],.64*width[2]],bruised,9,13);
      for(let j=0;j<4;j++) {
        const path=t=>surface(.4+.41*t,(s===1?.17:.63)+.042*j+.06*hump(t)+.027*sin(11*t+j));
        seam(path,.021*scale,j===1?raw:bruised,17,'sinew');
      }
      const elbow=add(joint,[s*.461,.21,-.593],width[2]);
      spike([elbow,add(elbow,[s*.18,.26,-.51],scale),add(elbow,[s*.24,.43,-.72],scale)],.178*scale,chitin,13,8,.84);
      for(let j=0;j<3;j++) {
        const p=surface(.24+j*.053,s>0?.222:.771);
        const q=add(p,[.19*s,.33,-.13],scale*(.45+random()*.89));
        spike([p,lerp(p,q,.64),q],scale*.078,dark,7,6);
      }
    }
  });
}

// Torn, hooked sails with a sculpted leading bone, exposed finger rays and irregular perforations.
function blade(a,s,lead,tail,bow,thickness,folds=4,kind='wing') {
  const {detail,grid,tube,spike,res,seam}=a;
  const l=curve(lead),r=curve(tail);
  const ribs=u=>folds*u+.133*sin(PI*u*3);
  const sail=(u,v)=>{
    const base=l(u),tip=r(u),j=ribs(u),wave=ridge(j,3),d=fracture(tip);
    const t=v*(1-.22*v**4*(1-wave)-.089*d*v**5);
    const p=add(lerp(base,tip,t),bow,hump(v)*hump(.85*u+.1)+(.218*wave+.082*d)*v*(1-u));
    return mirror(add(p,Y,.007*noise(p,16)),s);
  };
  grid(kind,res(42,6),res(16,3),sail,(u,v,p)=>tint(tint(bruised(u,v,p),dark(u,v,p),
    .43+.46*ridge(ribs(u),2)),gore(u,v,p),.63*v*v),false,s<0,
    detail?(u,v)=>v>.39&&u>.12&&u<.85&&noise([u,v,0],14)>.567:null);
  spike(t=>mirror(l(t),s),thickness,dark,res(29,7),res(12,4),.69,6);
  for(let j=1;j<folds;j++){
    const u=j/folds;
    const p=sail(u,0),b=sail(u,1),tip=add(b,add(b,p,-1),.36);
    const path=[add(p,Y,-.058),sail(u,.54),b,add(tip,Z,-.36)];
    if(detail||j===2) spike(path,thickness*(.46-.31*u),dark,15,7,.7,3);
  }
  seam(t=>sail(t,1),.025,gore,32);
  if(detail) for(let j=0;j<6;j++) seam(t=>sail(.083+j*.124+.12*t,t),.023,j%2?dark:clay,12);
}

function shearfin(a) {
  const {detail,res,hull,rig,tube,spike,seam,drip}=a;
  const back=hull([[1.73,-3.33,.01,.02],[1.79,-2.66,.88,.65],[1.88,-1.65,1.09,.89],
    [1.91,-.74,1.05,1.13],[2.01,.22,1.34,1.19],[1.93,.95,1.28,1.11],[1.86,1.69,.85,.81],
    [1.91,2.37,.63,.59],[1.81,2.91,.23,.23]],res(71,14),res(42,9),'hide',
    (u,v,p)=>tint(leather(u,v,p),bruised(u,v,p),.34-.41*cos(v*TAU)),.10);
  maw(a,[0,1.34,3.14],.983,{lower:true,canine:1.16,open:1.08});
  for(const s of both) {
    limb(a,s,[[.79,2.32,.81],[1.26,1.86,.57],[1.51,1.31,.32],[1.637,.857,1.31],[1.622,.309,2.23]],
      [.576,.672,.486,.492,.39],false,4,1);
    limb(a,s,[[.479,1.941,-2.01],[.91,1.64,-1.83],[1.13,1.06,-2.36],[1.24,.684,-3.04],[1.34,.237,-3.36]],
      [.63,.62,.41,.37,.28],true,3,.82);
    rig(s<0?'wingL':'wingR',[s*.45,2.9,.84],()=>{
      blade(a,s,[[.41,2.42,1.15],[.61,3.46,.71],[.85,4.16,.03],[1.11,4.55,-.81],[1.46,4.73,-1.94]],
        [[.28,2.82,-.65],[.53,3.12,-.83],[.88,3.75,-.91],[1.13,4.38,-1.16],[1.46,4.73,-1.94]],
        [.21,.22,-.08],.22,5);
      blade(a,s,[[.55,2.211,.43],[1.27,3.04,-.29],[1.93,3.49,-1.27],[2.34,3.48,-2.59]],
        [[.7,2.49,-1.72],[1.27,2.83,-1.83],[1.89,3.22,-1.92],[2.34,3.48,-2.59]],
        [.12,.12,-.055],.154,4);
      blade(a,s,[[.564,1.942,-.98],[1.067,2.497,-1.78],[1.72,2.85,-2.68],[1.86,2.59,-3.39]],
        [[.6,2.13,-2.67],[1.14,2.3,-2.71],[1.59,2.58,-2.95],[1.86,2.59,-3.39]],
        [.067,.04,-.06],.116,3);
    });
    spike([[.77*s,2.13,2.01],[.98*s,2.56,1.82],[1.21*s,2.93,1.58],[1.36*s,3.28,1.19]],
      .186,(u,v,p)=>tint(fossil(u,v,p),dark(u,v,p),.61+.42*u),17,10,.81);
    for(let k=0;k<5;k++){
      const p=back(.18+k*.105,s*(.12+.033*k));
      const q=add(p,[s*.26,.54,-.54],.49+.11*k);
      if(detail||k%2===0) spike([add(p,X,-.09*s),p,lerp(p,q,.61),q],.138,dark,10,6);
    }
    if(detail) {
      for(let j=0;j<7;j++) {
        const path=t=>back(.15+t*.683,s*(.066+j*.044+.049*hump(t)));
        seam(path,.026+j*.002,j%3?leather:bruised,34);
        seam(t=>back(.23+t*.39,s*(.28+.031*j+.039*sin(2*t))),.019,j%3?umber:clot,18);
      }
      for(let j=0;j<5;j++) {
        const p=back(.28+j*.072,s*.43);
        spike([p,add(p,[s*.06,-.24,-.11]),add(p,[s*.11,-.36,-.32])],.126,raw,9,6);
        if(j%2)drip(add(p,[0,-.13,-.09]),.26,.018);
      }
    }
  }
  for(let j=0;j<9;j++) {
    const u=.08+j*.089, anchor=back(u,0),length=.24+.62*(1-abs(u-.69));
    const p=add(anchor,Y,-.105),q=add(anchor,[0,.66,-.54],length);
    if(detail||j%2===0) spike([p,lerp(anchor,q,.45),q],length*.164,dark,12,8,.76);
  }
}

export const views=[[.967,.066],[-.478,.04],[-.317,.076],[-.583,.038],[-.549,.128],[-.891,-.032]];
export function build(index,detail=true) {
  const a=atelier(detail);
  [shearfin,glassveil,cradlewing,bellkite,nursery,choirwhale][index](a);
  return dressSerein(a.finish(),index,detail,true);
}

function glassveil(a) {
  const {detail,res,grid,hull,spike,tube,seam,rig,drip,random,bead}=a;
  const body=hull([[1.39,-4.96,.03,.06],[1.78,-4.03,.41,.39],[2.21,-2.92,.71,.72],
    [2.53,-1.92,1.03,.99],[2.98,-.67,1.23,1.24],[3.44,.28,1.32,1.32],[3.89,1.19,.96,1.06],
    [4.33,1.91,.70,.76],[4.55,2.69,.55,.46],[4.62,3.13,.14,.16]],res(50,15),res(35,9),
    'hide',(u,v,p)=>tint(bruised(u,v,p),muscle(u,v,p),.34-.38*cos(v*TAU)),.113);
  maw(a,[0,4.71,3.14],.756,{canine:.848,open:.935});
  for(let j=0;j<11;j++){
    const u=.07+j*.067,p=body(u,.5),size=.39+hump(u*1.2)*.46;
    spike([add(p,Y,.138),add(p,[0,-.34,-.12],size),add(p,[0,-.94,-.31],size)],
      size*.23,j%2?raw:bruised,10,7,.71,3);
    if(detail&&j%2===0)drip(add(p,[0,-.69,-.16],size),.51,.03);
    if(j>2) {
      const spine=body(u,0);
      spike([add(spine,Y,-.12),add(spine,[0,.29,-.17]),add(spine,[0,.57,-.44])],.147,dark,9,6,.8,3);
    }
  }
  for(const s of both) {
    limb(a,s,[[.9,3.38,.23],[1.61,2.79,.12],[2.1,1.76,-.25],[2.5,1.08,.46],[2.99,.326,1.09]],
      [.578,.65,.505,.401,.376],false,4,1.09);
    limb(a,s,[[.56,2.16,-2.27],[.91,1.67,-2.59],[1.05,1.11,-3.26],[1.13,.62,-3.57],[1.41,.202,-3.97]],
      [.53,.48,.337,.275,.234],true,3,.78);
    if(detail)for(let j=0;j<8;j++){
      const lane=t=>body(.18+t*.65,s*(.19+.036*j+.083*hump(t)));
      seam(lane,.059+(j%3)*.021,j%3?muscle:leather,29,'meat');
    }
    const pivot=[.93*s,3.92,.58];
    rig(s<0?'wingL':'wingR',pivot,()=>{
      const wrist=[2.51,7.58,1.42], w=mirror(wrist,s);
      const arm=curve([[.72,3.89,.76],[1.46,4.68,.44],[2.26,5.38,.74],[2.41,6.47,1.14],wrist]);
      const fork=curve([wrist,[3.73,7.31,1.12],[5.26,6.84,.75],[6.79,6.17,.23],[7.83,4.81,-.28]]);
      const hem=curve([[1.17,2.83,-1.06],[2.31,2.08,-1.68],[3.13,2.74,-2.17],[4.67,.84,-2.53],
        [5.12,2.89,-2.18],[6.21,2.05,-1.79],[6.36,4.06,-1.41],[7.07,3.67,-1.05],[7.26,5.23,-.44],[7.83,4.81,-.28]]);
      const rays=9, holes=[[.263,.779,.032,.073],[.437,.647,.011,.022],[.606,.766,.031,.076],
        [.743,.622,.041,.068],[.796,.793,.019,.045],[.184,.49,.017,.035],[.543,.82,.024,.044],[.343,.74,.014,.05]];
      const swath=(u,v)=>{
        const p=hem(u),phase=rays*u,flutter=sin(89*u+.418*s)*.057+.08*noise(p,4.7);
        const origin=lerp(wrist,arm(.61),.39*exp(-u*16));
        const t=v*(1-v**3*(.131*(1-ridge(phase,1.3))+flutter+.041*noise(p,23.1)));
        const q=lerp(origin,p,t),c=hump(v);
        const slack=fracture(q);
        q[2]+=c*(.83+.32*sin(TAU*phase)+.09*slack)-.18*v*ridge(phase,2);
        q[0]+=c*(.27+.17*u)+.049*slack*v;
        q[1]+=c*(.26+.11*sin(phase*PI))+.07*slack*v+.116*noise(q,13)*v**4;
        return mirror(q,s);
      };
      const holesAt=(u,v)=>holes.some(([x,y,w,h])=>((u-x)/w)**2+((v-y)/h)**2<1+.22*sin(441*u+33*v))||
        (v>.87&&noise([u,v,0],41.2)>.52);
      const web=(u,v,p)=>{
        const light=.32+.49*v+.29*noise(p,3.4)+.17*noise(p,21);
        const stain=.14+.43*ridge(u*rays+.12*hump(v),3)+.16*ridge(31*u+.24*sin(v*4))+.54*v**12;
        return tint(tint(umber,smoke,light),wine,stain);
      };
      grid('wing',res(104,15),res(44,5),swath,web,false,s>0,detail?holesAt:null);
      // Fair the spar into both the shoulder web and the long outer finger.
      const leading=(u,v)=>{
        const p=swath(1,u);
        return lerp(p,mirror(fork(u),s),v);
      };
      const elbow=(u,v)=>lerp(swath(0,u),mirror(arm((1-u)*.8),s),v);
      grid('wing',res(25,5),res(7,2),leading,bruised,false,s>0);
      grid('meat',res(25,6),res(8,2),elbow,bruised,false,s<0);
      tube('hide',u=>mirror(arm(u),s),t=>.426-.24*t,bruised,res(29,7),res(14,5),1.26,null,.146);
      tube('scales',u=>mirror(fork(u),s),t=>.23*(1-t)**.63,dark,res(30,7),res(11,4),.89,null,.107);
      for(let j=0;j<=rays;j++) {
        const v=j/rays, rib=t=>swath(v,t);
        if(j%2===1||detail) tube('sinew',rib,t=>(.033+.086*(1-t)**2)*(j%2?1.22:.67),j%2?bruised:raw,
          res(33,6),res(7,3),.91,null,.09);
        if(detail) {
          for(let k=1;k<4;k++) {
            if(j<rays) seam(t=>swath((j+k*.245+.06*sin(t*9+k))/rays,t*(.64+k*.041)),.016,
              j%2?bruised:raw,18,'sinew');
          }
          if(j%2===1) {
            const anchor=rib(.957);
            const point=add(rib(1),[s*.04,-.148,-.03]);
            spike([anchor,rib(1),point],.052,clot,8,5);
            drip(point,min(point[1]-.072,.163+.28*random()),.019);
          }
        }
      }
      if(detail) {
        for(let j=0;j<8;j++) {
          const t=j/9+.058,p=mirror(fork(t),s);
          spike([p,add(p,[s*.038,.105,0]),add(p,[s*.27,.16,-.15])],.079,dark,9,6);
          bead('spark',add(p,Y,.171*(1-t)),.032);
          seam(u=>swath((j+.3*u)/9,.91+.073*hump(u)),.017,gore,11,'blood');
        }
        const emberline=t=>add(mirror(fork(t),s),[.029*s,.197*(1-t)+.036+.039*sin(t*46),.037]);
        seam(emberline,.026,ember,69,'spark');
        const arc=(path,width,n)=>{
          const charge=t=>{
            const p=path(t),gain=hump(t)**.57;
            return add(p,[s*.083*noise(p,21),.116*noise(p,9.7),.054*noise(p,17)],gain);
          };
          tube('spark',charge,t=>width*(.26+.61*hump(t)+.161*sin(19*t)),ember,n,4);
        };
        arc(t=>add(emberline(t),Y,.079*hump(t)),.018,81);
        const sparkRise=curve([add(w,[-.18*s,.076,.169]),add(w,[-.51*s,-.092,.311]),
          add(w,[-.97*s,-.299,.398]),add(w,[-1.538*s,-.379,.437]),add(w,[-2.387*s,-.447,.482])]);
        arc(sparkRise,.009,31);
        for(let k=0;k<rays;k++) {
          const rim=t=>add(swath((k+t)/rays,.991),[.05*s,-.043,.027],hump(t));
          arc(rim,.014,26);
          if(k%2===0) {
            const p=rim(.438),q=add(p,[s*.116,-.317,.028]);
            arc(t=>lerp(p,q,t),.009,11);
          }
        }
        for(const [x,y,w,h] of holes) {
          const wound=t=>swath(x+1.076*w*cos(TAU*t),y+1.075*h*sin(TAU*t));
          tube('sinew',wound,t=>.019+.009*ridge(t*3),gore,19,4);
          if(y>.64)seam(t=>wound(t*.34),.009,ember,12,'coal');
        }
        for(let j=0;j<3;j++) seam(t=>add(mirror(arm(t),s),[s*(.18-.12*t),.058*j,.22-.12*t]),.053,
          j?muscle:leather,25);
      }
      const apex=add(w,[0,.016,.157]);
      if(detail) {
        for(let k=0;k<3;k++) {
          const tendril=curve([add(w,[s*.14,-.064,-.16]),add(w,[s*(.25+.11*k),-.079,.104]),add(w,[s*.91,-.213-.036*k,.19])]);
          seam(tendril,.062,k?bruised:fossil,15);
        }
      }
      maw(a,apex,.382,{small:true,canine:.8,open:.71,skinTone:chitin});
    });
  }
}

function cradlewing(a) {
  const {detail,res,grid,hull,spike,tube,seam,rig,drip,orb,random}=a;
  const back=hull([[2.74,-3.49,.08,.13],[2.84,-2.41,1.29,1.12],[3.18,-1.27,1.94,1.81],
    [3.52,.01,2.32,2.04],[3.91,1.18,1.98,1.56],[4.42,2.14,1.16,.86],[4.72,2.73,.54,.46]],
    res(50,11),res(47,10),'hide',(u,v,p)=>tint(leather(u,v,p),muscle(u,v,p),.61-.55*cos(v*TAU)),.102);
  maw(a,[0,4.982,3.31],.769,{canine:.81,open:.785});
  for(const s of both) {
    limb(a,s,[[1.32,3.81,.57],[2.07,3.27,.91],[2.49,2.07,.36],[2.97,1.16,.86],[3.27,.388,1.36]],
      [.99,.86,.636,.58,.481],false,4,1.27);
    limb(a,s,[[.98,2.82,-1.38],[1.41,2.07,-1.27],[1.96,1.36,-2.21],[2.17,.76,-2.75],[2.26,.279,-2.86]],
      [.81,.744,.501,.43,.356],true,3,1.01);
    if(detail){
      for(let j=0;j<7;j++) seam(t=>back(.19+t*.703,s*(.15+j*.033+.03*sin(t*PI*3))),.088,
        j%2?leather:muscle,29);
      const pec=curve([[.61,4.77,2.15],[1.17,4.41,1.86],[1.63,3.81,1.53],[1.46,3.24,1.72],[.41,3.22,1.99]]);
      tube('hide',t=>mirror(pec(t),s),t=>.516*hump(t)**.77,leather,26,15,1.16,null,.127);
    }
    rig(s<0?'wingL':'wingR',[1.28*s,4.76,.58],()=>{
      const crown=curve([[.65,5.06,1.63],[1.78,5.35,.92],[2.75,5.02,.53],[3.76,4.53,.27],[4.58,3.72,-.07],[4.956,2.759,-.572],[4.446,1.491,-1.351]]);
      const front=curve([[1.08,4.95,1.69],[1.63,4.46,2.01],[2.37,4.09,1.97],[3.61,3.62,1.69],[4.13,3.01,.986],[4.573,2.294,-.031],[4.446,1.491,-1.351]]);
      const aft=curve([[1.26,4.32,-1.03],[1.89,4.02,-1.86],[2.56,3.57,-2.48],[3.35,3.08,-2.88],[4.06,2.12,-2.16],[4.502,2.188,-1.644],[4.446,1.491,-1.351]]);
      const carapace=(u,v)=>{
        const root=crown(u),q=v<.5?front(u):aft(u),w=abs(2*v-1),base=lerp(root,q,w**1.56);
        const k=min(1,(1-u)*2.51),grain=fracture(base),fract=abs(cos(7*PI*u+.2*sin(v*9)));
        base[0]+=k*(.13*hump(w)+.084*grain);
        base[1]+=k*(.052*grain-.21*w**5*fract+.052*ridge(9*u+.41*v));
        base[2]+=k*((.08*grain+.063*fract)*w**3+(v<.5?.30:-.27)*hump(w));
        return mirror(base,s);
      };
      grid('scales',res(55,10),res(34,6),carapace,
        (u,v,p)=>tint(tint(chitin(u,v,p),bruised(u,v,p),.32+.4*abs(v-.5)),smoke,.32*ridge(u*6+.23*v)),false,s<0);
      const under=(u,v)=>{
        const p=lerp(carapace(u,0),carapace(u,1),v);
        return add(p,[s*-.57,-.43,0],hump(v)*(1-u*u));
      };
      grid('meat',res(39,7),res(13,3),under,bruised,false,s>0);
      for(let j=0;j<5;j++) {
        const lobe=(u,v)=>{
          const t=j*.156+u*.345+.018*hump(u)*v,k=.44+.11*cos(t*PI);
          const p=carapace(t,k*v);
          const winglet=pow(hump(u),.6)*(.72+.28*hump(v)),scute=.115*noise(p,8);
          return add(p,[s*(.11+.108*u),.128-.385*(1-v)**6-.091*u+.12*sin(v*PI),.145+scute],winglet);
        };
        grid('scales',res(18,3),res(15,2),lobe,(u,v,p)=>tint(leather(u,v,p),fossil(u,v,p),.37*(1-u)+.18*v),false,s>0);
        if(detail) {
          seam(t=>lobe(t,0),.031,umber,20);
          for(let k=0;k<3;k++) seam(t=>lobe(.39+.12*k+.24*t,t),.013,k===1?bone:clay,12);
        }
      }
      for(let j=0;j<4;j++) {
        const root=carapace(.123+.091*j,.536),q=add(root,[-s*.41,.146,-.01]);
        const tip=add(q,[s*(.81+.42*j),.715-j*.139,-.92]);
        spike([add(root,Y,-.22),q,add(lerp(root,tip,.48),Y,.295),tip],.239-j*.017,dark,18,10,.74,4);
      }
      if(detail) {
        for(let j=0;j<9;j++){
          const t=j*.089+.104;
          seam(v=>carapace(t+.106*v,v),.026,j%3?chitin:smoke,29);
          seam(v=>under(t+.16*v,v),.072,j%2?leather:bruised,23);
        }
        drip(carapace(.76,0),.48,.025);
      }
    });
  }
  if(detail)for(const s of both) for(let j=0;j<6;j++){
    const path=t=>back(.11+t*.604,s*(.04+.032*j+.03*hump(t)));
    seam(path,.053,j%2?bruised:leather,28);
  }
  for(let j=0;j<6;j++){
    const p=back(.29+.085*j,0);
    spike([add(p,Y,-.19),add(p,[0,.43,-.32]),add(p,[0,.64,-.88])],.178,dark,14,8,.89,3);
  }
  // Individual pouches are suspended below the bridge of the adult's jaw.
  for(let i=-1;i<=1;i++) {
    const x=i*1.123,dy=i===0?0:.072,dz=i===0?0:-.311;
    const cradle=(u,v)=>{
      const angle=v*TAU,flute=1+.082*cos(8*angle+.85*u),radius=sin(1.92*u)*flute;
      return [x+.778*radius*sin(angle),.639+dy+1.29*u**1.38+.37*u**5*(1.13-cos(angle)+sin(angle)**2),
        2.02+dz+.951*radius*cos(angle)];
    };
    grid('meat',res(19,5),res(34,9),cradle,(u,v,p)=>tint(muscle(u,v,p),clot,.46*ridge(v*8+u)),true);
    tube('sinew',t=>cradle(1,t),.064,raw,res(34,7),res(8,3),1,null,.167);
    orb('hide',[x,1.94+dy,1.99+dz],[.629,.79,.776],bruised,res(14,4),res(22,6));
    maw(a,[x,2.19+dy,2.759+dz],.403,{small:true,open:1.14,canine:1.18,skinTone:leather});
    if(detail) {
      for(let k=0;k<10;k++) seam(t=>cradle(t,k*.1+.081*t),.032,k%2?bruised:gore,18,'sinew');
      for(const s of both) {
        const arm=curve([[x+.49*s,2.31+dy,2.03+dz],[x+.51*s,1.96+dy,2.54+dz],[x+.37*s,1.90+dy,2.91+dz]]);
        tube('hide',arm,t=>.155-.061*t,leather,13,8);
        for(let k=0;k<3;k++){
          const p=add(arm(1),X,.081*(k-1));
          spike([p,add(p,[0,-.04,.06]),add(p,[.022*s,-.164,.116])],.049,fossil,8,5);
        }
      }
      drip(cradle(0,0),.28+random()*.21,.029);
      drip(cradle(.36,.31),.319,.021);
    }
  }
  for(const s of both) for(const j of [0,1]) {
    const x=.61+1.19*j,z=3.02-j*.514;
    const suspension=curve([[.24+j*.18,4.86,2.72],[.28+j*.51,4.21,2.92],[.43+.96*j,3.44,3.04-j*.22],
      [x,2.67,z],[x,1.84,z+.09],[x-.15,1.12,z-.27],[x-.42,.76,z-.81]]);
    tube('bone',t=>mirror(suspension(t),s),t=>.073+.042*ridge(t*3.4,3)+.022*t,
      (u,v,p)=>tint(fossil(u,v,p),muscle(u,v,p),.66*u+.28*ridge(4*v+u)),res(31,6),res(9,4),1.22,null,.115);
    if(detail) {
      for(let k=0;k<3;k++) seam(t=>add(mirror(suspension(t),s),[.082*s*cos(k*2),0,.123*sin(k*2)]),
        .039,k?muscle:bone,29);
      spike([mirror(suspension(.39),s),add(mirror(suspension(.43),s),[s*.12,.11,.17])],.058,bone,7,5);
    }
  }
}

// Triple sockets reappear on the shell of the escort and the armoured prow of the battleship.
function pits(a,center,r,tilt=0) {
  const {socket,grid,detail,res,seam,spike,random}=a;
  const at=frame(center,mul(X,r),[0,r*cos(tilt),-r*sin(tilt)],[0,r*sin(tilt),r*cos(tilt)]);
  const head=(u,v)=>{
    const angle=v*TAU,flute=1+.057*sin(7*angle+u*3);
    return at(hump(u)*1.23*sin(angle)*flute,.751*cos(PI*u),.648*hump(u)*cos(angle)*flute-.304);
  };
  grid('bone',res(15,5),res(27,9),head,(u,v,p)=>tint(fossil(u,v,p),sand,.27*ridge(v*6+u)),true);
  for(let j=-1;j<=1;j++){
    const p=at(j*.541,.074-.114*abs(j),.349-.038*abs(j));
    socket(p,.238*r,.237*r,[j*.311,sin(tilt),cos(tilt)],fossil,.32);
    if(detail) for(let k=0;k<3;k++) {
      const offset=(k-1)*.10;
      seam(t=>at(j*.531+offset+t*.011,-.181-t*.48,.31-t*.29),.057*r,
        k%2?fossil:raw,12,'bone');
      const p=at(j*.56+offset,-.53,.104);
      spike([p,add(p,[.024,-.34,.03],r*(.6+random()*.76))],.063*r,fossil,8,5);
    }
  }
}

function bellkite(a) {
  const {detail,res,grid,rig,orb,tube,spike,seam,drip,random}=a;
  const profile=curve([[.01,8.62],[.51,8.025],[1.186,7.326],[1.97,6.59],[2.96,5.68],[3.78,4.59]]);
  const dome=(u,v)=>{
    const angle=v*TAU,front=ridge(v,2.3),[radius,y]=profile(u);
    const r=radius*(1-.457*front*u+.052*cos(angle*8+u*2.41)+.065*ridge(14*v+.27*u))* (1+.047*sin(5*angle));
    const z=r*cos(angle)+.54*(1-u);
    const p=[r*sin(angle),y+1.99*front*u**2+.213*u**2*sin(3*angle-.26)+.11*ridge(14*v+.27*u)*u,z];
    return add(p,[sin(angle),.76,cos(angle)],u*(fracture(p)*.224+.154*u**6*noise(p,3)));
  };
  const shellPigment=(u,v,p)=>{
    const shade=fracture(p)+.32*ridge(v*14+u*.27)+.25*u+.076;
    return tint(tint(chitin(u,v,p),fossil(u,v,p),.56+shade),wine,.51*ridge(v*6+u*.63));
  };
  grid('bone',res(46,10),res(121,24),dome,shellPigment,true);
  const gills=(u,v)=>{
    const a=v*TAU,fold=cos(22*a+u*.93)+.21*sin(3*a),end=dome(1,v);
    const p=lerp([.56*sin(a),4.38,.56*cos(a)],end,u);
    p[1]+=.178*fold*hump(u)-.74*hump(u);
    return p;
  };
  grid('meat',res(15,4),res(121,24),gills,(u,v,p)=>tint(tint(raw(u,v,p),dried,.47),fossil(u,v,p),u**3),true,true);
  if(detail) {
    for(let j=0;j<13;j++){
      const v=j/13;
      const flap=(u,w)=>{
        const x=.29+.68*u+.028*noise([j,u,w],4),k=v+(w-.5)*.111-.024*hump(u*.83);
        const p=dome(x,k);
        return add(p,[sin(k*TAU),.68,cos(k*TAU)],(.081+.163*u+.061*sin(w*PI*7))*hump(w)**.41);
      };
      grid('scales',19,11,flap,(u,v,p)=>tint(fossil(u,v,p),chitin(u,v,p),.222+.51*ridge(u*1.76-v*.44)),false);
      seam(t=>flap(t,.56),.044,fossil,20,'bone');
      const p=dome(.58+.28*random(),v+.016);
      spike([p,add(p,[.13*sin(v*TAU),.294,.13*cos(v*TAU)]),add(p,[.28*sin(v*TAU),.51,.28*cos(v*TAU)])],.111,chitin,12,7);
      const edge=dome(.992,v);
      if(j!==0)drip(edge,.29+random()*.84,.029);
      const rib=t=>gills(t,v);
      seam(rib,.088,j%2?leather:raw,22,'sinew');
    }
    for (let k=0;k<36;k++) {
      const v=k/36,p=gills(.51,v);
      spike([p,add(p,[0,-.218,0]),add(p,[.09,-.28-.52*random(),-.11])],.098,bruised,9,6);
      if(k%3===0)drip(p,.88,.018);
      const target=[1.42*sin(TAU*v),3.57+.321*cos(7*TAU*v),1.27*cos(TAU*v)];
      const strap=curve([gills(.88,v),gills(.51,v),lerp(gills(.51,v),target,.57),target]);
      tube('meat',strap,t=>(.094+.07*noise(target,17))*hump(t)**.62,k%3?raw:bruised,16,6,1,null,.17);
    }
  }
  orb('meat',[0,4.88,.16],[1.91,1.41,1.89],muscle,res(21,6),res(32,11));
  pits(a,[0,6.928,2.24],.612,.292);
  if(detail)for(const s of both) {
    for(let k=0;k<4;k++){
      const joint=curve([[.16,7.76,.62],[.40,7.04,1.81],[.41+.083*k,6.616,2.268],
        [.61+.117*k,6.037,2.196],[1.12+.18*k,5.16,1.388],[1.61+.17*k,4.82,.94]]);
      seam(t=>mirror(joint(t),s),.058,k%2?fossil:muscle,23,k===0?'bone':'sinew');
    }
  }
  const paths=[
    [[-.33,6.49,1.96],[-.81,5.46,2.004],[-1.25,4.36,1.56],[-1.75,3.39,.38],[-2.56,2.49,-.74],[-3.39,1.63,-1.52],[-3.56,.89,-2.08],[-3.33,.38,-2.03]],
    [[.12,6.38,1.97],[-.32,5.23,2.23],[-.52,4.16,1.59],[-.99,3.32,.86],[-1.53,2.45,-.76],[-2.56,1.49,-1.96],[-2.99,.58,-2.81],[-2.58,.17,-2.62]],
    [[.25,6.39,1.79],[.42,5.21,2.11],[.04,3.99,1.86],[-.19,2.71,.93],[-.62,1.83,-.41],[-1.31,1.09,-1.62],[-2.24,.33,-1.93],[-1.69,.109,-1.19]],
    [[.05,6.08,1.76],[.31,5.38,2.14],[.39,4.33,2.26],[.38,3.28,1.69],[.21,2.24,1.18],[-.66,1.43,.54],[-1.43,.75,-.39],[-1.89,.04,-.21]],
    [[.51,5.97,1.62],[.81,5.13,1.95],[.97,3.82,1.86],[1.23,2.61,2.05],[1.77,1.58,2.204],[1.87,.772,1.91],[1.27,.25,1.13],[.59,.11,.63]],
    [[1.06,5.45,.86],[1.49,4.66,1.03],[1.68,3.57,.72],[1.86,2.71,.37],[2.18,1.52,-.15],[2.14,.63,-.91],[1.43,.21,-1.35],[.61,.14,-1.02]],
    [[.81,5.09,-.82],[1.11,4.13,-1.11],[1.48,2.64,-1.49],[1.99,1.89,-2.06],[2.52,1.31,-2.69],[2.66,.52,-3.17],[1.87,.11,-3.63],[1.21,.22,-3.85]],
    [[-.69,5.09,-1.02],[-.57,4.16,-1.4],[-.31,3.33,-1.63],[-.26,2.49,-2.27],[.13,1.88,-2.67],[.34,1.19,-2.79],[.19,.88,-2.83],[.04,.53,-3.14]],
    [[-1.13,5.18,-.03],[-1.77,4.16,-.44],[-2.31,3.58,-.96],[-3.36,3.22,-1.43],[-3.83,2.73,-1.94],[-4.06,2.16,-2.12],[-3.92,1.59,-2.11],[-3.68,1.21,-2.27]]
  ];
  paths.forEach((controls,j)=>{
    const center=curve(controls),size=j===3||j===4?.307:.253;
    rig('tendril',controls[0],()=>{
      const arm=tube('sinew',center,t=>size*(1-t)**.83*(1+.09*sin(t*PI*11+j)),
        (u,v,p)=>tint(muscle(u,v,p),fossil(u,v,p),u**2*.73+.18*ridge(v*6+u)),
        res(52,14),res(13,5),1.09,null,.15);
      const tip=center(1);
      spike([center(.89),center(.96),tip],size*.197,tusk,12,7,.87,3);
      if(!detail) {
        for(let k=0;k<7;k++) {
          const u=.29+k*.078,p=arm(u,.5*(k%2)+.09*j);
          const out=norm(add(p,center(u),-1));
          spike([p,add(add(p,out,.13),Y,.094)],.061,fossil,4,4,.72,2);
        }
      } else {
        for(let k=0;k<5;k++) {
          const fiber=t=>arm(t*.958,k*.20+.28*t+.041*sin(11*t));
          seam(fiber,.031,k%2?clot:sinew,35,'sinew');
        }
        for(let k=0;k<24;k++){
          const u=.23+k*.029,v=.49*(k%2)+.07*j+.17*u;
          const p=arm(u,v),d=norm(add(p,center(u),-1)),w=.24*(1-u*.8)*(.73+.5*random());
          const q=add(p,d,w);
          spike([add(p,d,-.053),add(p,d,.79*w),add(q,Y,.95*w)],.46*w,k%3?fossil:raw,7,5,.72);
          if(k%7===0&&u<.72)drip(q,.18+random()*.26,.018);
        }
      }
    });
  });
}

function nursery(a) {
  const {detail,res,grid,rig,tube,orb,seam,hull,spike,drip,socket,random}=a;
  const sections=[],radii=[2.36,2.10,1.812,1.56,1.339,1.125,.945,.746,.591,.43];
  let station=6.32;
  for(const [i,r] of radii.entries()) {
    const y=.18*sin(.69*i)+.241*i, x=.27*sin(i*.79);
    sections.push({i,r,x,y,z:station});
    station-=r*1.361;
  }
  const end=[0,2.67,station-.34];
  const axis=[...sections.map(({x,y,z,r})=>[x,y-r*.47,z]),end];
  const radius=curve([...radii.map(r=>[r]),[0]]);
  tube('meat',axis,t=>.655*radius(t)[0],bruised,res(85,24),res(21,7),1.3,null,.156);
  const glow=rgb(0x894d1c),sacTone=pigment(rgb(0x351c17),rgb(0x76422b));
  sections.forEach(({i,x,y,z,r})=>{
    const c=[x,y,z],f=(x,y,z)=>add(c,[x,y,z],r);
    const q=(n,l)=>res(i===0?n:Math.max(l,Math.ceil(n*(i<4?.735:.55))),l);
    const pod=(u,v)=>{
      const a=TAU*v,h=hump(u);
      return f(h*sin(a),h*cos(a)*.925-.091,.835*cos(u*PI));
    };
    // A sling beneath the reproductive chamber leaves both flanks open to the young.
    const sling=(u,v)=>{
      const t=.193+.612*u;
      const k=.307+.386*v-.036*sin(3*PI*u+v*5.3);
      const p=pod(t,k);
      const relief=.051*fracture(p)+.039*ridge(11*v+.39*u);
      return add(c,add(p,c,-1),1.036+relief);
    };
    grid('sinew',q(21,5),q(31,6),sling,(u,v,p)=>tint(muscle(u,v,p),leather(u,v,p),.55*ridge(6*v-u*.68)),false,true);
    for(const s of both) {
      tube('meat',t=>sling(t,s===1?0:1),t=>r*(.048+.081*hump(t)),raw,q(18,4),q(8,3),.8,null,.14);
      if(detail) {
        for(let j=0;j<3;j++)seam(t=>sling(t,.5+s*(.11+.14*j)),.031*r,j%2?clot:bruised,q(16,5),'sinew');
        drip(sling(.31,.41),.44*r,r*.016);
      }
    }
    const embryos=i===0?
      [[-.68,-.124,.21,.307],[.67,-.145,.214,.32],[-.34,-.035,.597,.344],[.28,-.051,.627,.365],
        [-.05,.204,.043,.455],[-.412,-.164,-.297,.29],[.427,-.161,-.32,.293]]:
      [[-.641,-.121,.112,.335],[.627,-.161,.037,.358],[.063,.173,.037,.418]];
    rig('pulse',c,()=>{
      embryos.forEach(([a,b,d,w],k)=>{
        const pos=f(a,b,d),rad=r*w;
        const egg=(u,v)=>{
          const h=hump(u),p=add(pos,[h*sin(v*TAU),cos(PI*u),1.08*h*cos(v*TAU)],rad);
          return add(p,add(p,pos,-1),.056*fracture(p));
        };
        grid('yolk',q(16,5),q(24,7),egg,(u,v,p)=>tint(sacTone(u,v,p),glow,
          .14+.21*ridge(v*5+u*1.33)+.22*ridge(u*4+v*.51)+.17*noise(p,11)),true);
        if(detail&&(i<5||k<2)) {
          const vein=t=>egg(.1+.77*t,.32+.27*k+.31*t+.052*sin(t*PI*5+k));
          seam(vein,rad*.036,clay,14,'blood');
          seam(t=>egg(.13+.65*t,.26*k-.19*t+.037*sin(t*TAU)),rad*.017,sinew,13,'scar');
          if(i===0||i===1) {
            for(let j=0;j<4;j++) {
              const start=j*.197+.07,theta=k*.13+j*.256;
              seam(t=>egg(.42+.183*sin((start+.54*t)*10+.3*k),theta+t*.41),rad*.018,j%2?clay:sand,19,'scar');
              seam(t=>egg(.22+.34*t,theta+.071*sin(t*14)),rad*.010,lip,16,'blood');
            }
          }
        }
      });
    });
    // Two interlocking hoops and lenticular fenestrae form the exoskeleton.
    const arch=(u,v)=>{
      const a=TAU*v,flare=1+.051*cos(a*4)+.07*ridge(6*v+u*.74);
      const rr=flare*(.891+.12*hump(u)+.023*sin(a*12+u*4)),dx=.16*cos(3*a+u);
      const p=f(rr*sin(a),rr*cos(a),.17+.35*cos(a)-1.13*u+dx);
      return add(p,[sin(a),cos(a),.41],r*.071*fracture(p));
    };
    for(const side of both) {
      const ring=(u,v)=>{
        const a=v*TAU, angle=.145+.106*cos(a)*(.542+u*.58),z=.555+.469*sin(a)*(.591+u*.49);
        const p=arch(z,side*angle);
        return add(p,[side*.74,.69,.12],r*(.035*hump(u)+.039*ridge(v*8+.51*u)));
      };
      grid('bone',q(8,2),q(34,9),ring,(u,v,p)=>tint(fossil(u,v,p),bone,.19*ridge(v*3+u)),true,side<0);
      tube('bone',t=>ring(0,t),t=>r*(.038+.022*ridge(5*t)),fossil,q(34,9),q(7,3),1,null,.151);
      const sideArch=curve([[.082,.88,.41],[.45,.878,.424],[.749,.614,.451],[.947,.31,.681],[1.06,-.27,.694]]);
      const map=t=>{const [x,y,z]=sideArch(t);return f(side*x,y,z)};
      spike(map,.139*r,fossil,q(25,6),q(10,4),1.08,5);
      const horn=curve([[.83,.32,-.17],[1.056,.18,-.342],[1.277,.083,-.609],[1.388,.03,-.917]]);
      spike(t=>{const [x,y,z]=horn(t);return f(side*x,y,z)},r*.114,chitin,q(13,5),q(8,4),.77,4);
      if(detail) {
        const hook=(v,d=0)=>arch(.11+d,side*(.15+.168*v));
        seam(t=>hook(t,.21),r*.036,leather,14);
        seam(t=>ring(.99,t),r*.032,fossil,q(33,8),'bone');
        for(let j=0;j<4;j++){
          const start=ring(.61,.041+j*.069),mid=f(side*(1.064+.026*j),.19-j*.108,.12-.198*j);
          const tendon=curve([start,mid,f(side*(1.031+.014*j),-.079-.12*j,.213-.146*j),sling(.277+j*.12,side===1?.02:.98)]);
          seam(tendon,(j%2?.034:.018)*r,j%2?raw:dried,q(16,8),'sinew');
        }
        for(let j=0;j<3;j++) {
          const b=hook(.37+.216*j,.15);
          spike([b,add(b,[side*.109,-.14,-.15],r),add(b,[side*.174,-.225,-.383],r)],r*.064,
            j%2?fossil:dark,8,5,.62);
        }
        const lower=curve([[.91,-.16,.32],[.83,-.58,.06],[.64,-.857,-.35],[.31,-.94,-.6]]);
        seam(t=>{const [x,y,z]=lower(t);return f(side*x,y,z)},r*.067,raw,16,'sinew');
      }
    }
    const hoop=t=>arch(.634,t);
    tube('scales',hoop,t=>r*(.118+.029*cos(t*TAU*6+.53)),i===0?fossil:chitin,q(43,13),q(9,4),.87,null,.19);
    const crown=(u,v)=>arch(u,.058*(2*v-1));
    grid('bone',q(13,3),q(9,3),crown,fossil,false,true);
    spike([f(0,.831,-.03),f(0,1.13,-.063),f(0,1.32,-.303),f(0,1.437,-.594)],
      .177*r,(u,v,p)=>tint(chitin(u,v,p),fossil(u,v,p),.28+.52*u),q(16,4),q(9,4),.76,4);
    spike([f(0,-.76,.17),f(0,-1.008,-.06),f(0,-1.23,-.39)],r*.132,bruised,q(12,3),q(8,4),.83,3);
    if(detail) {
      for(let j=0;j<7;j++) {
        const p=arch(.167,.22+j*.079);
        drip(p,r*(.16+.29*random()),r*.01);
      }
      seam(t=>arch(.545,t),r*.036,bruised,q(43,12),'sinew');
    }
  });
  const [{x,y,z,r}]=sections;
  const f=(a,b,c)=>[x+a*r,y+b*r,z+c*r];
  const casque=(u,v)=>{
    const a=(2*v-1)*1.51,b=1-.108*hump(u),p=f(b*sin(a),b*cos(a)+.01,
      -.36+1.24*u+.174*cos(a*4)*u);
    return add(p,[sin(a),cos(a),.42],.15*fracture(p)+.11*ridge(8*v+.69*u));
  };
  grid('bone',res(29,7),res(58,16),casque,(u,v,p)=>tint(fossil(u,v,p),bone,.29*ridge(v*11+u)),
    false,false,(u,v)=>(((u-.777)/.103)**2+((abs(v-.5)-.17)/.065)**2<1));
  for(const s of both) {
    const rim=(t,v)=>{
      const a=t*TAU,d=1+.69*v+.121*cos(3*a+.37*s)+.058*cos(5*a);
      const p=f(s*(.334+d*.178*cos(a)),.817+d*.096*sin(a)+.048*cos(a),1.013-.093*v-.087*cos(a));
      return add(p,[s*.017,.096,.126],.73*hump(v)+fracture(p)*.42);
    };
    grid('bone',res(26,9),res(6,2),rim,fossil,false,s<0);
    grid('hole',res(26,9),res(4,2),(t,v)=>lerp(rim(t,0),f(.334*s,.817,.67),v),pit,false,s<0);
    const visor=curve([[.023,.914,.869],[.32,.948,.871],[.681,.747,.68],[.935,.389,.51],[.962,.023,.103]]);
    tube('bone',t=>{const [x,y,z]=visor(t);return f(x*s,y,z)},t=>r*.127*hump(t)**.34,fossil,res(24,6),res(10,4),1.56,null,.201);
    const sabre=curve([[.208,.738,.919],[.507,.619,.907],[.829,.29,.834],[.946,-.298,.691],[.845,-.669,.671],[.684,-.983,.723]]);
    spike(t=>{const [x,y,z]=sabre(t);return f(x*s,y,z)},.389,fossil,22,9,.83,6);
    const webbed=(u,v)=>{
      const [x,y,z]=sabre(u),p=f(x*s,y,z),q=casque(.33+.51*u,.5+s*(.064+.415*u));
      return add(lerp(p,q,v),[s*.091,0,.183],hump(v)*hump(u));
    };
    grid('bone',res(26,6),res(18,4),webbed,(u,v,p)=>tint(fossil(u,v,p),chitin(u,v,p),.39*u+.056*v),
      false,s>0,(u,v)=>((u-.512)/.143)**2+((v-.461)/.32)**2<1);
    if(detail) {
      const chevron=(u,v)=>{
        const w=.014+.748*u,k=.89-.328*u-.165*v+.121*sin(PI*u);
        const p=f(s*w,k,1.043+.062*cos(u*8)-.27*u*u-.14*v);
        return add(p,[s*.036,.118,.092],fracture(p));
      };
      grid('bone',22,11,chevron,fossil,false,s<0);
      const crest=curve([[.034,.747,1.19],[.039,1.049,.916],[.075,1.253,.651],[.118,1.465,.226]]);
      spike(t=>{const [x,y,z]=crest(t);return f(s*x,y,z)},.277,fossil,16,8,.63);
      const lip=curve([[.012,.133,1.246],[.23,.061,1.205],[.50,-.133,1.051],[.742,-.201,.917],[.913,-.07,.731]]);
      const sling=(u,v)=>{
        const [x,y,z]=lip(u);
        return lerp(f(s*x,y,z),f(s*(x+.124*u),y-.14*hump(u),z-.318),v);
      };
      grid('bone',21,9,sling,fossil,false,s>0);
      seam(t=>sling(t,0),.058,bruised,21,'bone');
    }
    const fang=curve([[.031,.668,.982],[.291,.632,1.01],[.607,.49,.911],[.815,.31,.92],[.97,-.116,.864]]);
    spike(t=>{const [x,y,z]=fang(t);return f(x*s,y,z)},.299,fossil,21,11,.84,5);
    spike([f(.49*s,.846,.31),f(.591*s,1.091,.122),f(.633*s,1.333,-.146),f(.637*s,1.42,-.56)],.286,dark,22,10,.7,5);
    for(let j=0;j<3;j++) {
      const p=casque(.71,.5+s*(.196+.081*j));
      if(detail)spike([p,add(p,[s*.26,-.136,-.125]),add(p,[s*.404,-.412,-.421])],.169,chitin,12,7,.87);
    }
  }
  const exit=(u,v)=>{
    const a=TAU*v,w=.427-.116*hump(u)+.027*sin(5*a+u*.57);
    return f(w*sin(a),-.254+w*.552*cos(a),.31+.895*u+.105*cos(a));
  };
  grid('meat',res(18,6),res(33,12),exit,muscle,true);
  tube('bone',v=>exit(1,v),.092,bruised,res(38,14),res(8,3),1.22,null,.107);
  orb('hole',f(0,-.27,1.147),[.998,.576,.146],mouth,res(8,4),res(19,8));
  if(detail)for(let j=0;j<23;j++) {
    const p=exit(1,j/23);
    spike([p,add(p,[0,0,.139]),lerp(p,f(0,-.27,1.43),.24+.16*random())],.061,tusk,9,6);
  }
  for(let j=0;j<7;j++) {
    const angle=j/7*TAU,base=exit(1,j/7),length=1.92+1.238*sin(j*43);
    const path=[base,add(base,[.171*sin(angle),-.368,.613]),add(base,[1.018*sin(angle),-1.406,.78*length]),
      add(base,[1.416*sin(angle),-1.75,1.2*length]),add(base,[1.93*sin(angle),-1.49,1.56*length])];
    rig('tendril',base,()=>tube('sinew',path,t=>.046*(1-t)**.548,j%2?bruised:fossil,res(23,6),res(6,3),.71));
  }
}

function choirwhale(a) {
  const {detail,res,grid,rig,tube,orb,bead,hull,seam,spike,drip,random}=a;
  const anatomy=[[-.83,-10.9,.016,.022],[-.88,-9.34,.45,.54],[-.93,-7.85,.82,.95],
    [-.82,-6.04,1.24,1.26],[-.69,-4.15,1.73,1.59],[-.58,-2.23,2.09,1.86],
    [-.31,-.27,2.33,2.08],[.064,1.59,2.45,2.24],[.492,3.45,2.58,2.28],[.95,5.27,2.55,2.23],
    [1.38,6.82,2.19,1.98],[1.69,7.98,1.56,1.43],[1.85,8.73,.64,.76],[1.92,8.98,.14,.21]];
  const path=curve(anatomy);
  const flesh=hull(anatomy,res(96,27),res(58,13),'meat',
    (u,v,p)=>tint(tint(raw(u,v,p),bruised(u,v,p),.41*cos(v*TAU)+.21),
      dried,.28*ridge(v*12+.38*u)+.21*ridge(u*11-.88*v)),.082);
  const carapace=(u,v)=>{
    const [y,z,w,h]=path(u),a=v*TAU;
    const p=[w*sin(a)*1.073,y+1.073*h*cos(a)+.065+.068*u,z];
    const groove=.076*fracture(p)+.017*cos(22*a+u*16)+.017*ridge(u*16+v*2.1);
    p[0]+=w*sin(a)*groove;p[1]+=h*cos(a)*groove;
    return p;
  };
  const plate=(u,v)=>{
    const t=.026+.97*u,border=.243+.017*cos(19*u)+.016*sin(TAU*u*10);
    return carapace(t,(2*v-1)*border);
  };
  const hide=(u,v,p)=>tint(tint(chitin(u,v,p),bruised(u,v,p),.34*ridge(3*u-.55*v)),fossil(u,v,p),
    .11+.23*u+.27*ridge(u*5-v*.4)+.093*noise(p,1.33));
  grid('scales',res(102,28),res(42,9),plate,hide);
  // Dorsal arches narrow with each vertebra. Their backward hooks are load-bearing horn.
  for(let j=0;j<10;j++){
    const u=.068+j*.063,[y,z,w,h]=path(u),c=[0,y,z],size=h+.18;
    const hoop=(q,v)=>{
      const t=PI*(q-.5),lobe=hump(q),side=sin(t),lift=cos(t);
      const base=[w*1.038*side*(1-.28*lift),y+h*(.784+.977*lift),z+size*(.081-.138*lift)];
      const r=size*(.047+.063*ridge(q*3,2)+.029*(1-lobe)),d=[sin(t)*cos(v*TAU),cos(t)*cos(v*TAU),sin(v*TAU)];
      return add(base,d,r*(1+.13*fracture(base)));
    };
    grid('bone',res(28,9),res(9,4),hoop,
      (u,v,p)=>tint(fossil(u,v,p),chitin(u,v,p),.163+.54*(1-hump(u))),true,true);
    for(const s of both) {
      const q=s<0?.206:.794,anchor=hoop(q,.1),root=carapace(u+.009,.13*s);
      const weld=curve([root,lerp(root,anchor,.31),anchor]);
      tube('bone',weld,t=>size*(.077-.037*hump(t)),fossil,res(11,4),res(8,4),.89,null,.128);
      const hook=curve([add(anchor,Y,-.115*size),anchor,add(anchor,[s*.062,.229,-.179],size),
        add(anchor,[s*.159,.294,-.427],size),add(anchor,[s*.218,.22,-.923],size)]);
      spike(hook,size*.146,(u,v,p)=>tint(fossil(u,v,p),chitin(u,v,p),.83*u**4),19,9,.766,5);
      if(detail) {
        const barb=hook(.731);
        spike([barb,add(barb,[.031*s,-.068,-.047],size),add(barb,[.059*s,-.124,-.12],size)],
          size*.041,fossil,8,5);
        seam(t=>hoop(.5+s*.48*t,.13),.025*size,bone,19,'bone');
        seam(t=>hoop(.5+s*.46*t,.57),.039*size,bruised,19);
      }
    }
    if(detail) {
      const root=carapace(u,0);
      spike([root,add(root,[0,.291,-.14],size),add(root,[0,.452,-.39],size)],.142*size,dark,14,7,.69);
    }
  }
  for(const s of both) {
    // Layered flanks overlap like hooked scutes over the exposed red pleura.
    for(let j=0;j<9;j++) {
      const u=.172+j*.084;
      const flap=(t,v)=>{
        const k=u+.101-.149*t-.031*t*t*hump(v),angle=.086+.136*v+.074*t*t;
        const p=carapace(k,s*angle),crack=fracture(p);
        const point=carapace(u-.131,s*(.321+.033*sin(j)));
        point[0]+=s*.35;point[1]-=.732*u;point[2]-=.268;
        const b=lerp(p,point,t**3.35);
        return add(b,[.34*s,.42,-.14],hump(t)**.72*(.21+.58*hump(v)+.131*crack+.11*ridge(7*v+.13*t)));
      };
      grid('scales',res(22,7),res(13,4),flap,(t,v,p)=>tint(hide(u,v,p),dark(t,v,p),.37*t+.28*v),false,s>0);
      const length=.067+.13*u;
      spike(t=>flap(t,.978),length,chitin,18,8,.71,5);
      if(detail) {
        for(let k=1;k<=4;k++) seam(t=>flap(t,k*.207+.05*hump(t)),.032,k===1?smoke:leather,22,'scales');
        seam(t=>flap(t,.06),.048,tint(umber,smoke,.43),22,'scales');
      }
    }
    // Long muscle bundles curl aft under the armour, exposing a line of hot photophores.
    for(let j=0;j<14;j++) {
      const u=.19+j*.052,r=path(u)[3],v=.206+.025*sin(j*2.29);
      const pathOfFiber=(t,k=0)=>{
        const q=u-.092*t-.056*t*t,angle=v+t*(.231+.054*sin(j*2.27))+k;
        const p=flesh(q,s*angle),flare=.21+.14*sin(PI*j*.504);
        return add(p,[s*(.025+.084*hump(t)),-.19-.55*t,-.19],r*(.026+.129*hump(t)**.67+flare*t**4));
      };
      const bundle=tube('sinew',t=>pathOfFiber(t),t=>r*(.068+.047*hump(t))*(1-t**2.71),
        (u,v,p)=>tint(muscle(u,v,p),dried,.37+.28*ridge(5*v+.29*u)),res(24,7),res(10,4),.71,null,.126);
      if(detail) {
        for(let k=0;k<3;k++) seam(t=>bundle(t,.281*k+.216*hump(t)),r*.018,k===1?raw:clot,21,'sinew');
        if(j%3===0) drip(pathOfFiber(.78),r*.296,.018*r);
        const membrane=(t,w)=>{
          const p=pathOfFiber(t),q=pathOfFiber(t,w*.042);
          const web=lerp(p,q,w);
          return add(web,[.093*s,-.046,-.13],r*(.59+.34*cos(TAU*w*4+t)+.16*fracture(web))*hump(t));
        };
        grid('meat',14,8,membrane,(u,v,p)=>tint(muscle(u,v,p),dried,.26+.63*ridge(v*5+u*.34)),false,s>0);
        for(let k=0;k<2;k++)seam(t=>membrane(t,.26+.39*k),r*.012,k?raw:clot,15,'sinew');
      }
    }
    const photic=t=>add(flesh(.142+.735*t,s*(.303+.034*sin(PI*t*3.17))),[s*.242,-.09,0],.48+.69*t);
    tube('meat',photic,t=>.087*hump(t)**.52,gore,res(52,12),res(7,3),1.03);
    if(detail)for(let j=1;j<63;j++) {
      const p=photic(j/64),radius=.022+.038*random();
      bead(j%4?'spark':'coal',add(p,X,s*.071),radius,ember,1.4);
      if(j%3===0)bead('spark',add(p,[s*.08,-.107,.03]),radius*.52,ember);
    }
    // Heavy, curved twin tusks have dark blood furrows and chipped enamel at the root.
    const fang=curve([[s*.91,1.45,8.079],[s*1.004,.92,8.24],[s*1.147,-.19,8.111],
      [s*1.37,-1.34,7.55],[s*1.51,-2.22,6.49],[s*1.58,-2.88,5.07],[s*1.51,-3.28,3.86]]);
    const surface=tube('bone',fang,t=>.43*(1-t)**.857,
      (u,v,p)=>tint(tooth(u,v,p),gore(u,v,p),.32*ridge(v*7+.69*u)+.21*noise(p,6.51)+.57*u**4),
      res(48,13),res(19,6),.87,null,.067);
    tube('meat',[add(fang(.242),Y,.242),fang(.076),[s*1.36,1.04,7.516],[s*1.78,.884,6.92]],
      t=>.373+.103*hump(t),(u,v,p)=>tint(bruised(u,v,p),dried,.41),res(14,5),res(12,5),1.09,null,.213);
    if(detail) {
      const plates=(t,v)=>{
        const p=lerp([s*.64,1.087,8.796],[s*1.981,.733,6.945],t);
        const q=lerp([s*.54,1.903,8.901],[s*2.193,2.045,6.71],t);
        const g=lerp(p,q,v);
        return add(g,[s*.57,-.146,.325],hump(t)*(.85+.19*fracture(g)));
      };
      grid('scales',25,13,plates,(u,v,p)=>tint(chitin(u,v,p),leather(u,v,p),.63*v),false,s<0);
      for(let k=0;k<7;k++) {
        const top=plates(k/8+.071,.09),end=add(top,[s*.18,-.33-.45*random(),-.139]);
        spike([add(top,Y,.153),top,end],.085,k%2?leather:fossil,8,5);
      }
    }
    if(detail) {
      for(let j=0;j<7;j++) {
        const v=j/7;
        seam(t=>surface(.086+.572*t,v+.081*sin(t*5+j)),.021,j%3?gore:bruised,28,'blood');
      }
      for(let j=0;j<5;j++) {
        const q=.206+j*.089;
        seam(t=>surface(q+.031*sin(TAU*t*2.6),t*.52+.158*j),.012,j%2?clot:clay,14);
      }
      drip(surface(.74,s===1?.16:.61),1.02,.025);
    }
    rig('tendril',[s*1.77,.74,6.22],()=>{
      const baleen=curve([[s*1.62,1.52,6.41],[s*2.068,.33,5.55],[s*2.264,-.787,4.46],
        [s*2.401,-1.63,3.08],[s*2.341,-2.17,1.67],[s*2.04,-3.24,.66]]);
      tube('sinew',baleen,t=>.364*(1-t**1.59),muscle,res(34,10),res(13,4),1.21,null,.226);
      if(detail)for(let k=0;k<6;k++) {
        const lane=t=>add(baleen(t),[s*.28*cos(k*TAU/6),.05,.293*sin(k*TAU/6)],1-t*t);
        seam(lane,.088,k%3?raw:fossil,34,'sinew');
      }
    });
  }
  for(let j=0;j<12;j++) {
    const u=.17+j*.063,p=flesh(u,.497),end=add(p,[0,-.27-1.12*u,-.318-.99*u]);
    spike([add(p,Y,.26),p,lerp(p,end,.46),end],.084+.239*u,j%2?muscle:bruised,14,8,.693,4);
    if(detail) {
      drip(p,.29+random()*.748,.032);
      for (const s of both) {
        const k=.047+.034*random(),tip=add(end,[s*(.29+.32*random()),.238,-.54]);
        const fold=[flesh(u+.042,.5+s*k),flesh(u,.5+s*k),lerp(add(p,X,.22*s),tip,.52),tip];
        tube('sinew',fold,t=>.119*(1-t)**.82,j%2?bruised:raw,12,6,.673,null,.142);
      }
    }
  }
  for(let j=0;j<4;j++) {
    const u=.661+j*.043,root=carapace(u,0);
    spike([add(root,Y,-.12),add(root,[0,.61,-.29]),add(root,[0,1.01,-1.01])],
      .276-j*.024,dark,18,10,.843,4);
  }
  // Reinforced nasal shield projects over a fringe of small downward-facing teeth.
  const brow=(u,v)=>{
    const z=.738+.248*u,t=(2*v-1),k=t*(.263-.043*u),p=carapace(z,k);
    const flare=.184*hump(u)+.077*ridge(v*12+.76*u);
    return add(p,[t,.77-.85*abs(t),.37],(flare+.092)*hump(u)**.42);
  };
  grid('bone',res(37,9),res(48,12),brow,(u,v,p)=>tint(chitin(u,v,p),fossil(u,v,p),.14+.131*u+.21*ridge(v*7+.38*u)));
  pits(a,[0,2.233,8.997],.841,.153);
  if(detail) {
    // Long furrows blend the three forward pits into the upper shield.
    for (const s of both) for(let k=0;k<4;k++) {
      const shield=curve([[.16,2.438,9.021],[.45+.06*k,2.632,8.88],[.79+.11*k,2.878,8.423],
        [1.163+.152*k,2.837,7.613],[1.746+.141*k,2.393,6.533]]);
      seam(t=>mirror(shield(t),s),.069,k%2?fossil:leather,21,'scales');
    }
  }
  const throat=t=>[1.092*cos(TAU*t),1.277+.497*sin(TAU*t),8.551+.24*sin(TAU*t)];
  tube('meat',throat,.19,bruised,res(34,11),res(9,4),.84,null,.203);
  orb('hole',[0,1.24,8.371],[1.06,.468,.357],mouth,res(12,5),res(25,9));
  if(detail)for(let j=0;j<33;j++){
    const p=throat(.5*j/32);
    spike([p,add(p,[0,-.23,.116]),add(p,[-.053,-.261-.38*random(),.018])],.067,
      (u,v,p)=>tint(tusk(u,v,p),bruised(u,v,p),.54),9,6);
    if(j%6===0) drip(add(p,[0,-.27,.025]),1.19+random()*.95,.027);
  }
}

// Serein evacuation glider. Pale costae protect the clutch above, while the
// keel and the paired siphons hang below the two broad pectoral fins.
export function buildFerry(detail=true,side=0) {
  const a=atelier(detail),{rig,grid,hull,tube,spike,orb,seam,res}=a;
  const glint=rgb(side?0xff8852:0x23d0ff),light=rgb(side?0xff4111:0x0089ee);
  const deep=rgb(side?0x400610:0x011655),night=rgb(0x19121b),maroon=rgb(0x6c222b);
  const shell=(u,v,p)=>tint(tint(night,skin,.11+.27*fracture(p)+.16*ridge(v*4-u*.41)),cinder,.51*ridge(v*6+.7*u));
  const warm=rgb(0x8a422a),tip=rgb(0xe6b979);
  const horn=(t,v,p)=>tint(tint(warm,tip,.08+.98*t+.24*fracture(p)),
    clay,.14*ridge(v*9+t*.28)+.39*exp(-t*6)+.14*noise(p,21));
  const organ=(u,v,p)=>tint(tint(wine,maroon,.68+.54*noise(p,3)),dried,.68*ridge(8*v+.18*u));
  const line=(s,pts)=>curve(pts.map(p=>mirror(p,s))), wakes=[];

  const back=hull([[-.27,-3.67,.034,.025],[-.22,-3.21,.56,.45],[-.16,-2.59,1.04,.76],
    [-.11,-1.63,1.43,.94],[-.04,-.53,1.66,1.02],[-.06,.67,1.73,1.09],[-.01,1.69,1.51,.99],
    [.019,2.57,1.34,.88],[.06,3.45,1.03,.69],[.046,4.02,.72,.44],[-.044,4.38,.18,.16]],
    res(45,25),res(28,14),'hide',(u,v,p)=>tint(shell(u,v,p),organ(u,v,p),clamp(-cos(TAU*v)*1.17)),.094);

  // Alternating rays under each fin meet a deeply scalloped, partly
  // perforated web. The heavy outer spar curves back into a single hook.
  for(const s of both) rig(s<0?'flapL':'flapR',O,()=>{
    const lead=line(s,[[1.02,.03,2.87],[1.96,.21,2.49],[2.87,.42,1.75],[3.67,.37,.73],
      [4.02,.08,-.41],[4.14,.04,-1.51],[3.97,.29,-2.53],[3.47,.68,-3.29]]);
    const hem=line(s,[[.92,-.3,-1.31],[1.44,-.56,-1.89],[1.84,-.4,-2.42],
      [2.13,-.18,-1.57],[2.47,-.11,-1.37],[2.69,-.03,-1.61],[2.78,.04,-2.56],
      [3.04,.03,-2.21],[3.29,.13,-2.26],[3.47,.68,-3.29]]);
    const web=(u,v)=>{
      const p=lerp(lead(u),hem(u),v);
      const membrane=hump(v)*hump(.78*u+.21);
      const rays=ridge(9*u+.29*sin(v*PI),2);
      return add(p,[s*.158,-.183+.12*rays+.063*fracture(p),.227*rays-.082],membrane);
    };
    const vents=[[.45,.61,.034,.118],[.49,.70,.018,.062],[.79,.54,.028,.079],[.564,.83,.022,.058]];
    grid('wing',res(45,18),res(18,6),web,(u,v,p)=>tint(tint(shell(u,v,p),organ(u,v,p),
      .42+.43*v+.28*noise(p,8)),night,.46*ridge(9*u+.29*sin(v*PI),3)),false,s<0,
      (u,v)=>vents.some(([x,y,w,h])=>((u-x)/w)**2+((v-y)/h)**2<1));
    const edge=tube('scales',lead,t=>(.189+.172*hump(t*1.61))*(1-t**1.23)**.75,
      shell,res(40,15),res(16,7),1.17,Y,.123);
    const hornLine=t=>add(lead(.021+.979*t),[s*.189,.219,.191],(1-t)**.76*clamp(12*t));
    tube('bone',hornLine,t=>(.09+.141*hump(t*1.54))*(1-t)**.61,horn,res(36,13),res(10,5),1.34,Y,.075);
    // The dark cuff encloses both ends of the shoulder joint as it rolls.
    const cuff=line(s,[[.86,.014,2.743],[1.266,.15,2.741],[1.715,.371,2.432],[2.229,.621,2.033]]);
    tube('scales',cuff,t=>(.281+.082*hump(t))*(1-t**1.8)**.59,shell,res(18,6),res(9,5),1.15,Y,.083);
    if(detail)for(let j=0;j<3;j++){
      const fiber=t=>add(lead(.016+.363*t),[s*(.106+.043*j),.192-.042*j,.199+.052*j],hump(t));
      seam(fiber,.034,organ,14,'sinew');
    }
    for(let j=0;j<3;j++){
      const base=.161+.155*j;
      const claw=t=>add(lead(base+t*.197),[s*(.26+.18*t),.051+.136*t,.139-.239*t],hump(.69*t+.09));
      spike(claw,.214-.029*j,shell,16,8,1.46,5);
      if(detail)seam(t=>add(claw(t*.92),[s*.115,.044,.042],1-t),.034,smoke,14,'bone');
    }
    for(let i=1;i<=7;i++){
      const v=i/9,ray=t=>web(v+.041*hump(t),t);
      const band= i===2||i===6;
      tube('scales',ray,t=>(band?.153:.071)*(.14+(1-t)**.8),band?shell:bruised,
        res(16,7),res(7,4),1.32,Y,.132);
      if(band)spike([ray(.46),ray(.73),ray(1),add(ray(1),[s*.024,-.068,-.354])],.073,
        horn,13,7,1.28,5);
      if(detail)seam(t=>web(v+.041*hump(t)+.028,.13+.85*t),.023,i%2?raw:leather,15,'sinew');
    }
    for(let j=0;j<4;j++){
      const u=.072+j*.137;
      const plate=(t,v)=>{
        const p=web(u+t*.162+v*.098,.052+.389*v);
        const q=add(web(u+.26,.528),[s*.076,.15,-.071]);
        return add(lerp(p,q,t**3),Y,(.082+.34*hump(v*.88+.06)+.068*fracture(p))*(1-t**4));
      };
      grid('scales',res(14,6),res(10,4),plate,(u,v,p)=>tint(shell(u,v,p),smoke,.16+.33*ridge(5*v+.46*u)),false,s<0);
      spike(t=>plate(t,.075),.093,horn,14,7,1.23,5);
    }
    if(detail){
      seam(t=>web(t,.998),.044,organ,51,'sinew');
      seam(t=>edge(.061+.873*t,.747),.048,dark,37,'scales');
      for(const [x,y,w,h] of vents)seam(t=>web(x+w*cos(t*TAU),y+h*sin(t*TAU)),.022,organ,20,'blood');
    }
  });

  // The central brood chamber is flanked by two smaller pairs of eggs.
  // Painted blood vessels and raised cords converge at each umbilicus.
  function clutch(o,w,h,d,rays) {
    rig('pulse',o,()=>{
      const sac=(u,v)=>{
        const a=TAU*v,r=hump(u)**1.14*(1-.197*cos(PI*u))*(1+.061*cos(a*rays+u*1.17));
        const p=[r*w*sin(a),h*cos(u*PI),r*d*cos(a)-.084*w*cos(PI*u)];
        return add(o,p,1+.029*fracture(add(o,p)));
      };
      grid('yolk',res(rays===8?21:12,8),res(rays===8?34:18,12),sac,
        (u,v,p)=>tint(tint(deep,light,1.19-u*.959+.16*fracture(p)-.17*ridge(v*rays+.21*u)),
          glint,.29*ridge(4*v+.45*u,2)*hump(u*1.61)+.21*exp(-u*4)),true);
      for(let j=0;j<rays;j++){
        const vein=t=>sac(.012+.671*t,j/rays-.088*t+.036*sin(5.31*t+j));
        tube('sinew',vein,t=>w*(.034+.021*hump(t))*(.79+.82*t),j%3?organ:shell,res(15,6),res(5,3),.8);
        if(detail&&rays===8)seam(t=>sac(.21+.336*t,j/rays-.031+.131*t),.014,maroon,11,'blood');
      }
      orb('scar',sac(0,0),[w*.101,w*.033,d*.078],shell,res(5,3),res(10,6));
    });
  }
  clutch([0,.756,.23],1.096,1.097,1.27,8);
  for(const s of both){
    clutch(mirror([.644,.572,-1.535],s),.559,.771,.78,5);
    clutch(mirror([.734,.627,1.814],s),.549,.668,.726,5);
    // Paired horn shields sweep over the brood, leaving the tops exposed.
    for(const [z,x,h] of [[2.404,1.06,1.39],[1.359,1.53,1.79],[.06,1.66,2.133],
      [-1.18,1.46,1.924],[-2.155,1.054,1.45]]){
      const k=h*.53;
      const rib=line(s,[[x*.81,-.614,z+.19],[x+.062,-.172,z+.247],[x+.147,.383,z+.09],
        [x*.846,h*.624,z-.064],[x*.722,h*.847,z-.317],[x*.813,h,z-.767]]);
      const b=tube('scales',rib,t=>k*(.345+.133*hump(t*1.6))*(1-t**1.47)**.73,
        shell,res(22,9),res(13,6),1.35,Z,.127);
      const blade=t=>add(rib(.204+.796*t),[s*.358,.072,.169],k*(1-t**1.61));
      const boneFace=tube('bone',blade,t=>k*(.103+.147*hump(.914*t))*(1-t**2.8)**.63,
        horn,res(19,8),res(10,5),.879,Z,.093);
      if(detail){
        seam(t=>boneFace(.062+.804*t,.234+.07*t),.021*k,sand,14,'bone');
        seam(t=>b(.133+.72*t,.047+.082*t),.052*k,maroon,15,'sinew');
      }
      const base=rib(.46);
      spike([base,add(base,[s*.338,.134,-.197],k),add(base,[s*.421,.224,-.584],k)],
        .131*k,shell,11,7,.87,4);
    }
  }

  // A broad sensory brow overhangs the valve. Short inward teeth protect
  // the intake, with longer flanking mandibles like those on the Citadel.
  const mask=(u,v)=>{
    const a=(v-.5)*2.861,k=hump(u*.73+.26);
    const p=[(1.19-.586*u)*sin(a),.066+(.52+.361*k)*cos(a)+.382*(1-u),2.231+2.159*u-.458*sin(a)**2];
    return add(p,Y,.084*ridge(9*v+.21*u)+.032*fracture(p));
  };
  grid('scales',res(26,10),res(27,14),mask,shell);
  const throat=t=>[.64*sin(TAU*t),-.18+.397*cos(TAU*t),4.274+.116*cos(TAU*t)-.057*cos(3*TAU*t)];
  orb('hole',[0,-.18,4.236],[.633,.404,.149],pit,res(8,4),res(16,7));
  tube('meat',throat,t=>.126+.021*ridge(t*9),organ,res(28,13),res(9,4),1.153,Z,.101);
  for(let j=0;j<16;j++){
    const p=throat(j/16+.006*sin(j*1.74)),q=lerp(p,[.09*sin(j*2.12),-.18,4.706],.34+.29*hump(j*.76+.14));
    spike([add(p,Z,.042),add(lerp(p,q,.51),Z,.049),q],.072,horn,7,5,.87,3);
  }
  for(const s of both){
    const cheek=line(s,[[.87,-.25,2.987],[1.053,-.16,3.511],[.942,.104,4.051],
      [.631,.344,4.228],[.235,.338,4.348],[-.047,.264,4.369]]);
    tube('scales',cheek,t=>.098+.17*hump(t*1.46),shell,res(19,7),res(10,5),.93,Y,.116);
    const beak=line(s,[[.71,.095,3.476],[.914,-.076,4.039],[.846,-.426,4.668],
      [.627,-.732,4.922],[.295,-.898,5]]);
    tube('bone',beak,t=>.219*(1-t**1.65)**.83,horn,res(19,9),res(10,5),.834,Y,.057);
    for(let i=0;i<3;i++){
      const r=[.13,.112,.086][i],p=mask(.938-.113*i,.5+s*(.158+.104*i));
      const socket=add(p,[s*.023,-.016,.047]);
      const reach=norm([s*(.31+.38*i),.84,.97-.25*i]),side=norm(cross(Y,reach)),up=cross(reach,side);
      const pt=frame(socket,side,up,reach);
      orb('hole',O,[r*1.55,r*1.04,r*.767],pit,res(6,4),res(11,6),pt);
      orb('eye',O,[r*1.064,r*.682,r*.717],(u,v)=>tint(light,glint,.11+.46*cos(PI*u)),
        res(8,4),res(13,7),(x,y,z)=>pt(x,y,z+r*.583));
      const lid=t=>pt(s*r*(3.87*t-1.831),r*(.229+1.214*hump(t)),r*(.19+.41*hump(t)));
      tube('scales',lid,t=>r*(.312+.437*hump(t)),shell,res(13,6),res(7,4),.99);
    }
    const brow=t=>add(mask(.91-.78*t,.5+s*(.269-.148*t)),Y,.176*hump(t));
    tube('scales',brow,t=>.183*hump(t)**.58,shell,res(19,7),res(8,4),1.211);
    const crest=line(s,[[.043,.548,4.181],[.053,.911,3.897],[.104,1.127,3.664],
      [.171,1.324,3.36],[.196,1.647,2.553]]);
    spike(crest,.117,shell,21,9,.8,7);
    if(detail)for(let i=0;i<4;i++){
      const v=.052+i*.051;
      seam(t=>add(mask(.076+.754*t,.5+s*(v+.019*hump(t))),Y,.017),.036,
        i===0?warm:bruised,17,'scales');
    }
    for(let i=0;i<3;i++){
      const p=mask(.48-i*.144,.5+s*.254);
      spike([p,add(p,[s*.081,.298,-.097]),add(p,[s*.176,.411,-.611])],.161,shell,12,7,.901,4);
    }
    for(let i=0;i<3;i++){
      const strand=line(s,[[.751,-.104,3.484],[1.048,-.344,3.72],[1.211+.174*i,-.572-i*.147,3.644],
        [1.29+.248*i,-.662-.133*i,3.168],[1.571+.213*i,-.485-.173*i,2.518+.122*i]]);
      tube('blood',strand,t=>(.094-.012*i)*(1-t)**.663,organ,res(16,6),res(6,4));
    }
    // Lateral folds return towards the keel in a series of swept gills.
    for(let j=0;j<7;j++){
      const u=.273+.079*j;
      const fold=t=>add(back(u-.096*t,s*(.237+.248*t)),[s*.241,-.116,-.076],hump(t));
      tube('meat',fold,t=>.129*hump(t)**.58,organ,res(12,6),res(7,4),1.428,Z,.101);
      if(detail)seam(t=>add(fold(t),[s*.087,-.084,.02],hump(t)),.045,shell,10,'scales');
    }
    if(detail)for(let j=0;j<5;j++) {
      const u=.314+.089*j;
      const claw=t=>add(back(u-.101*t,s*(.491-.143*t)),[s*.11,-.195,-.146],hump(t));
      spike(claw,.114,shell,10,6,1.379);
    }
    // Open siphons flare out of the rear muscle bundles. Their luminous
    // inner valves are stable attachment points for the two wake ribbons.
    const siphon=line(s,[[.916,.104,-1.482],[1.106,.073,-2.047],[1.026,-.186,-2.702],
      [.847,-.293,-3.381],[.899,-.21,-3.822],[1.034,-.111,-4.152]]);
    tube('hide',siphon,t=>.518-.257*t+.052*sin(3*t*PI),organ,res(25,9),res(14,6),.952,Y,.104);
    for(let j=0;j<3;j++){
      const t=j*.227+.138;
      const collar=u=>add(siphon(t+.114*u),[s*.079,.25,0]);
      spike([collar(0),add(collar(.6),[s*.148,.18,-.01]),add(collar(1),[s*.167,.39,-.57])],
        .278-.042*j,j===1?horn:shell,13,8,1.69,5);
      const stern=mirror([.497,.167,-2.053-j*.391],s);
      spike([stern,add(stern,[s*.067,.313,-.197]),add(stern,[s*.19,.492,-.758])],.214-.026*j,
        shell,14,7,1.649,5);
    }
    const keel=line(s,[[.397,.055,-2.056],[.282,.273,-2.523],[.129,.108,-3.178],
      [.044,-.072,-3.584],[.119,.083,-3.943]]);
    tube('scales',keel,t=>(.234+.051*hump(t))*(1-t**1.4)**.73,shell,res(15,6),res(8,5),1.349,Z,.114);
    const collar=line(s,[[.84,.13,-1.954],[.895,.115,-2.535],[.827,-.072,-3.118],
      [1.001,-.056,-3.484],[1.079,.107,-3.847]]);
    tube('scales',collar,t=>(.286-.166*t)*(1-t**2.3)**.481,shell,res(18,7),res(9,5),1.367,Y,.163);
    if(detail)for(let i=0;i<3;i++)seam(t=>add(siphon(.113+.833*t),[s*(.222+.121*i),.177-.131*i,.031],
      (1-.441*t)),.059,i===2?organ:shell,21,'sinew');
    const lip=t=>add(siphon(1),[s*.247*cos(TAU*t),.293*sin(TAU*t),.039*cos(5*TAU*t)]);
    tube('scales',lip,.085,shell,res(21,10),res(7,4),1.232,Z,.092);
    orb('eye',siphon(1),[.204,.264,.091],light,res(8,4),res(12,6));
    wakes.push(add(siphon(1),Z,-.089));
    const stem=mirror([.28,-.613,-2.763],s);
    rig('tendril',stem,()=>{
      for(let i=0;i<3;i++){
        const path=line(s,[[.28,-.613,-2.763],[.529+.101*i,-.742,-3.451],
          [.538+.337*i,-.764,-3.982],[.437+.543*i,-.735+.117*i,-4.52+.16*i],
          [.243+.641*i,-.41+.183*i,-5+.272*i]]);
        tube('sinew',path,t=>(.123-.028*i)*(1-t)**.676,i===0?shell:organ,res(16,8),res(7,4),1.077);
      }
    });
  }
  const root=a.finish();
  root.name='Serein Broodwing';
  // Bake diameter coordinates into the geometry. The site shader and its
  // depth pass roll both fins about the same longitudinal axis at (0,0,0).
  const box=new T.Box3().setFromObject(root,true),center=box.getCenter(new T.Vector3());
  const k=1/(box.max.z-box.min.z),scale=new T.Vector3(.85/(box.max.x-box.min.x),k,k);
  const gains={womb:.47,eye:.66,hole:.24,bone:.53,scales:.53,hide:.58,wing:.68};
  root.traverse(m=>{
    if(m.isGroup&&m!==root)m.userData={drive:m.userData.motion};
    if(!m.isMesh)return;
    m.geometry.translate(-center.x,-center.y,-center.z).scale(scale.x,scale.y,scale.z);
    if(m.name==='yolk')m.name='womb';
    const mat=m.material;
    mat.name=m.name;
    const gain=gains[m.name]??.59;
    mat.color.setRGB(gain,gain,gain);
    if(T.ColorManagement.legacyMode)mat.color.convertLinearToSRGB();
    if(m.name==='eye'||m.name==='womb'){
      mat.emissive.setHex(side?0xff3914:0x008aff);
      mat.emissiveIntensity=m.name==='eye'?.96:.173;
    }
  });
  for(const [i,point] of wakes.entries()){
    const wake=new T.Object3D();
    wake.name='Wake'+i;
    wake.position.fromArray(point).sub(center).multiply(scale);
    root.add(wake);
  }
  return root;
}
