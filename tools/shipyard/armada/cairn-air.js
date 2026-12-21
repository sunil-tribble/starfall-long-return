import { finishCairn } from '../../../src/armada/cairn.js';
// The Cairn yards. Length increases toward the bow. Dimensions are local to each hull.
const T = globalThis.THREE
const PI=Math.PI, TAU=2*PI, Y=[0,1,0], Z=[0,0,1], O=[0,0,0]
const pewter=0x666961, tungsten=0x52595b, ash=0x393e3f, paleIron=0x86887f, red=0x79251b, vermilion=0xa03c23, yellow=0xc68129, gold=0xa86121
const black=0x0d0c0b, coal=0x1b1d20, iron=0x2c3134, steel=0x444949, edge=0x797973, brass=0x916535, grime=0x785a43
const hotRed=0xff2605, furnace=0xff9e34, flareRed=0xff440c, bronze=0x230d0a, glass=0x34110c, shade=0x140706
const ceramic=[tungsten,pewter,ash,paleIron], alloy=[iron,steel,edge,brass,black,coal]
let D, root, batches, batch, M, reversed, seed
const v=a=>new T.Vector3(...a), plus=(a,b)=>a.map((x,i)=>x+b[i]), sub=(a,b)=>a.map((x,i)=>x-b[i]), mul=(a,s)=>a.map(x=>x*s)
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t), unit=a=>v(a).normalize().toArray(), cross=(a,b)=>v(a).cross(v(b)).toArray()
const len=a=>Math.hypot(...a), norm=q=>unit(cross(sub(q[1],q[0]),sub(q.at(-1),q[0])))
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296}
const enamel=()=>[tungsten,tungsten,pewter,tungsten,pewter,paleIron,ash][Math.floor(random()*7)]
const point=p=>v(p).applyMatrix4(M).toArray()
function place(p,r,s,fn){
 const before=M, winding=reversed
 const k=typeof s==='number'?[s,s,s]:s
 M=M.clone().multiply(new T.Matrix4().compose(v(p),new T.Quaternion().setFromEuler(new T.Euler(...r)),v(k)))
 reversed=M.determinant()<0
 fn()
 M=before;reversed=winding
}
function both(fn){for(let s of [-1,1])place(O,O,[s,1,1],()=>fn(s))}
function joint(motion,pivot,fn){
 const old=batch; batch={motion,pivot:point(pivot),colors:new Map()}; batches.push(batch)
 fn();batch=old
}
function triangle(a,b,c,m){
 let dest=batch.colors.get(m)
 if(!dest)batch.colors.set(m,dest=[])
 if(reversed)dest.push(...a,...c,...b)
 else dest.push(...a,...b,...c)
}
function face(q,m){
 let a=point(q[0]), b=point(q[1])
 for(let i=2;i<q.length;i++){let c=point(q[i]);triangle(a,b,c,m);b=c}
}
function finish(){
 const mats=new Map()
 for(let {motion,pivot,colors} of batches){
  let g=root
  if(motion){g=new T.Group();g.userData={motion,pivot};root.add(g)}
  for(let [color,positions] of colors){
   let geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.computeVertexNormals()
   if(!mats.has(color)){
    const emit=[hotRed,furnace,flareRed].includes(color), metal=alloy.includes(color), polished=[glass,bronze,shade].includes(color)
    mats.set(color,new T.MeshStandardMaterial({
     color,metalness:polished?.32:metal?.62:.23,roughness:polished?.105:metal?.36:.40,
     emissive:emit?color:polished?0x032b48:0,emissiveIntensity:emit?(color===furnace?2:1.55):polished?.45:0
    }))
   }
   g.add(new T.Mesh(geo,mats.get(color)))
  }
 }
 return root
}
function seal(a,b,m,cap=true){
 if(cap){face(a.slice().reverse(),m);face(b,m)}
 for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face([a[i],a[j],b[j],b[i]],m)}
}
function loop(c,axis,r,n,rot=0){
 const u=unit(cross(axis,Math.abs(axis[1])>.9?Z:Y)), w=cross(axis,u)
 return Array.from({length:n},(_,i)=>{let t=i*TAU/n+rot;return plus(c,plus(mul(u,r*Math.cos(t)),mul(w,r*Math.sin(t))))})
}
function rod(a,b,r,m,t=r,n=D?8:5){
 const axis=unit(sub(b,a))
 seal(loop(a,axis,r,n),loop(b,axis,t,n),m)
}
function pipe(points,r,m,n=D?7:4){for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,m,r,n)}
function hoop(a,b,r,t,inner,m,n=D?24:10){
 const axis=unit(sub(b,a)), la=loop(a,axis,r,n), lb=loop(b,axis,t,n), ia=loop(a,axis,r*inner,n), ib=loop(b,axis,t*inner,n)
 seal(la,lb,m,false);seal(lb,ib,m,false);seal(ib,ia,m,false);seal(ia,la,m,false)
}
function block(x,y,z,w,h,d,m){
 const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[x+i*w*.5,y+j*h*.5,z-d*.5])
 seal(q,q.map(a=>plus(a,[0,0,d])),m)
}
function sample(q,u,w){return mix(mix(q[0],q[1],u),mix(q[3],q[2],u),w)}
function patch(q,a,b,c,d,e=0){
 const z=mul(norm(q),e)
 return [[a,b],[c,b],[c,d],[a,d]].map(([u,w])=>plus(sample(q,u,w),z))
}
function slab(q,m,depth,bevel=.04){
 const n=norm(q), center=q.reduce((a,b)=>plus(a,mul(b,1/q.length)),O)
 const b=q.map(p=>plus(mix(p,center,bevel),mul(n,depth)))
 seal(q,b,m)
 return b
}
function panel(q,m,depth=.035,mark=true){
 const du=len(sub(q[1],q[0])),dv=len(sub(q[3],q[0]))
 if(!D){face(q,m);return q}
 const u=Math.min(.075,.012/du),w=Math.min(.075,.012/dv)
 const top=slab(patch(q,u,w,1-u,1-w),m,depth,.017)
 if(!mark||du<.19||dv<.13)return top
 const f=du<.45?.67:du>1.21?1.48:1, u1=.061*f/du, w1=.057*f/dv
 for(let a of [u1,1-u1])for(let b of [w1,1-w1]){
  if(random()>.8)continue
  const ww=.021*f/dv, uu=.019*f/du
  face(patch(top,a-uu,b-ww,a+uu,b+ww,.003),random()>.22?iron:brass)
  if(random()>.38)face(patch(top,a-uu*.65,b-ww*.75,a+uu*.35,b,.0045),edge)
  if(random()>.49&&du>.58&&dv>.45){
   const drift=b>.5?-1:1
   face([[a-uu,b],[a+uu,b],[a+uu*.31,b+ww*drift*(1.57+random()*2.62)]].map(([x,y])=>plus(sample(top,x,y),mul(norm(top),.0025))),random()>.29?grime:brass)
  }
 }
 if(random()<.5&&dv>.26&&du>.38){
  const start=.17+random()*.5
  const trim=patch(top,start,.026,start+Math.min(.12,.078/du),Math.min(.21,.055/dv),.004)
  slab(trim,random()>.4?iron:brass,.009,.1)
  if(random()>.7)face(patch(trim,.12,.1,.36,.9,.014),yellow)
 }
 if(random()<.47&&du>.45&&dv>.26){
  const u=.12+random()*.556
  face(patch(top,u,.744,u+.064,.903,.004),random()<.66?grime:edge)
  face(patch(top,u+.004,.756,u+.059,.885,.006),iron)
  face(patch(top,u+.019,.781,u+.049,.864,.008),steel)
 }
 const painted=ceramic.includes(m)||m===red||m===vermilion
 if(painted&&du>.6&&dv>.335){
  for(let j=0;j<4;j++){
   const u=.05+random()*.875, w=random()>.5?.018:.96
   face(patch(top,u,w,u+.016/du,w+.009/dv,.006),random()>.42?grime:iron)
   face(patch(top,u+.018/du,w+.004/dv,u+.04/du,w+.012/dv,.006),edge)
  }
  if(random()>.28){
   const u=.23+random()*.42,w=.14+random()*.144
   face(patch(top,u,w,u+.095/du,w+.032/dv,.004),edge)
   for(let j=0;j<3;j++)face(patch(top,u+j*.026/du,w,u+(.017+j*.026)/du,w+.019/dv,.006),j===2?yellow:iron)
  }
 }
 if(painted&&du>1.017&&dv>.762){
  const k=random()*.63+.176
  face(patch(top,k,0,k+.012/du,1,.004),iron)
  face(patch(top,k+.016/du,0,k+.024/du,1,.006),edge)
  for(let b of [.041,.943]){
   const strip=patch(top,k-.066/du,b,k+.081/du,b+.033,.008)
   slab(strip,iron,.021,.055)
   face(patch(strip,.2,.16,.81,.84,.034),brass)
  }
  if(random()>.39){
   const a=k>.5?.152:.707
   const hatch=slab(patch(top,a,.416,a+.191,.594,.011),iron,.021,.1)
   if(random()>.49)face(patch(hatch,.059,.123,.929,.869,.004),ash)
   else for(let j=0;j<5;j++)face(patch(hatch,.07+.181*j,.081,.149+.181*j,.901,.004),steel)
  }
 }
 return top
}
// Each loft station stores z, x, y, half beam, half depth, and corner cut.
function section([z,x,y,w,h,c=.32]){
 return [[c-1,1],[1-c,1],[1,1-c],[1,c-1],[1-c,-1],[c-1,-1],[-1,c-1],[-1,1-c]].map(([a,b])=>[x+a*w,y+b*h,z])
}
function hull(stations,m,paint,depth=.036){
 const s=stations.map(section)
 face(s[0],m);face(s.at(-1).slice().reverse(),m)
 for(let j=1;j<s.length;j++)for(let i=0;i<8;i++){
  const k=(i+1)%8,q=[s[j-1][i],s[j][i],s[j][k],s[j-1][k]]
  const color=typeof paint==='function'?paint(i,j-1,q):paint
  if(!color){face(q,m);continue}
  if(!D){face(q,color);continue}
  face(q,m)
  const wide=len(sub(q[3],q[0])),long=len(sub(q[1],q[0]))
  if(wide>1.34&&long>1.07){
   const k=.366+random()*.253
   panel(patch(q,0,0,1,k),color,depth)
   panel(patch(q,0,k,1,1),ceramic.includes(color)?enamel():color,depth*1.15)
  }else panel(q,color,depth)
 }
 return s
}
function pod(x,y,z,w,h,d,m,c=.3){return hull([[z-d/2,x,y,w/2,h/2,c],[z+d/2,x,y,w/2,h/2,c]],m)}
function plate(q,m,thickness=.08,mark=true){
 let n=norm(q)
 if(n[1]<0){q=q.slice().reverse();n=norm(q)}
 const top=q.map(p=>plus(p,mul(n,thickness/2))), bottom=q.map(p=>sub(p,mul(n,thickness/2)))
 seal(bottom,top,D?iron:m)
 if(D){panel(top,m,.014,mark);panel(bottom.slice().reverse(),m,.014,mark)}
 return top
}
function vent(x,y,z,w,h,n=5){
 block(x,y,z,w,h,.058,black)
 if(!D)return
 block(x-w*.49,y,z+.035,w*.06,h,.05,steel)
 block(x+w*.49,y,z+.035,w*.06,h,.05,steel)
 for(let i=0;i<n;i++)block(x,y+(i+.5-n/2)*h/n,z+.038,w*.91,h/n*.31,.04,iron)
}

function stripes(q,count=5){
 face(q,yellow)
 if(D)for(let i=0;i<count;i++){
  let a=i/count
  face([[a,0],[a+.48/count,0],[a+.95/count,1],[a+.47/count,1]].map(([x,y])=>plus(sample(q,x,y),mul(norm(q),.004))),coal)
 }
}
function drive(x,y,z,r,light=furnace){
 place([x,y,z],O,r,()=>{
  rod([0,0,-.12],[0,0,1.66],.86,iron,.93,D?20:8)
  hoop([0,0,.2],[0,0,-.54],1,1.03,.78,coal)
  hoop([0,0,-.42],[0,0,-.6],1.03,.96,.78,steel)
  rod([0,0,-.44],[0,0,-.47],.76,light,.76,D?24:10)
  if(!D)return
  for(let i=0;i<4;i++)hoop([0,0,.22+i*.29],[0,0,.34+i*.29],1.01,.99,.83,[brass,black,edge,black][i])
  for(let i=0;i<16;i++)place(O,[0,0,i*TAU/16],1,()=>{
   block(0,.971,-.102,.24,.144,.61,i%4?iron:ash)
   block(0,1.051,-.06,.046,.029,.39,i%4?steel:yellow)
   block(0,.653,-.54,.04,.21,.04,brass)
   if(!(i%2))rod([0,.92,.51],[0,.92,1.68],.085,steel)
  })
  hoop([0,0,-.495],[0,0,-.55],.59,.6,.91,brass)
  hoop([0,0,-.55],[0,0,-.58],.39,.39,.82,light)
 })
}

export function build(index,detail=true){
 D=detail;seed=442+index;root=new T.Group()
 batches=[];batch={colors:new Map()};batches.push(batch);M=new T.Matrix4();reversed=false
 ;[kestrel,kilnhammer,liftgate,lanyard,drydock,deadweight][index]()
 return finishCairn(finish(), detail)
}

// Kestrel Nine • armored pressure lens and twin rotary cannons.
function canopy(z,y,k=1,wide=1){
 place([0,y,z],O,[wide*k,k,k],()=>{
  // A continuous pressure lens with a separate internal visor under its armored brow.
  const lens=jetEllipsoid([
   [-1.82,0,.013,.147,.054],[-1.38,0,.179,.422,.291],[-.69,0,.215,.509,.421],
   [.05,0,.143,.53,.459],[.858,0,.029,.427,.346],[1.621,0,-.15,.189,.129],[1.901,0,-.21,.032,.032]
  ])
  jetGrid((u,v)=>lens(u,v-.5),bronze,D?32:7,D?44:10)
  both(()=>{
   jetTile(lens,[[.029,.153],[.518,.222],[.942,.194],[.967,.301],[.512,.349],[.028,.383]],coal,.047)
   jetTile(lens,[[.244,.194],[.524,.22],[.806,.207],[.779,.223],[.491,.239],[.224,.214]],hotRed,.051)
   if(D){
    jetTile(lens,[[.017,.002],[.243,.002],[.227,.153],[.053,.197]],iron,.024)
    jetTile(lens,[[.005,.001],[.197,.001],[.181,.143],[.016,.177]],tungsten,.038)
    jetTile(lens,[[.233,.001],[.281,.001],[.26,.184],[.209,.187]],iron,.032,2)
    jetTile(lens,[[.578,.001],[.608,.001],[.706,.209],[.671,.211]],iron,.029,2)
    for(let i=0;i<6;i++)jetBand(lens,.296+i*.058,.295,.339+i*.058,.31,brass,.051)
   }
  })
  if(D)jetGrid((u,v)=>lens(.171+u*.731,.016*v-.008,.014),iron,32,2)
 })
}

// The skins use shared vertices inside a continuous patch, split vertices at a cut line.
// Keep the smooth shading through the same GLB export as the hard-surface mechanisms.
let jetShell
function jetBegin(){jetShell=new Map()}
function jetFinish(){
 for(let [color,b] of jetShell){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  geo.setIndex(b.idx)
  geo.computeVertexNormals()
  const optic=[bronze,glass,shade].includes(color), hard=[black,coal,iron,steel,brass,gold,edge].includes(color)
  const light=[furnace,flareRed,hotRed].includes(color)
  root.add(new T.Mesh(geo,new T.MeshStandardMaterial({
    color,roughness:optic?.086:hard?.391:.49,metalness:optic?.52:hard?.696:.44,
    emissive:light?color:optic?glass:0,emissiveIntensity:light?1.32:optic?.51:0
  })))
 }
 jetShell=null
}
function jetGrid(fn,color,nu,nv,flip=false){
 let b=jetShell.get(color)
 if(!b)jetShell.set(color,b={p:[],idx:[]})
 const start=b.p.length/3,stride=nu+1
 for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
  b.p.push(...point(fn(i/nu,j/nv)))
  if(i===nu||j===nv)continue
  const a=start+j*stride+i,c=a+stride
  if(reversed!==flip)b.idx.push(a,c,a+1,a+1,c,c+1)
  else b.idx.push(a,a+1,c,a+1,c+1,c)
 }
}
// A shape-preserving cubic profile keeps knife edges sharp without creasing the crown.
function jetCurve(st){
 const n=st.length-1
 const slopes=st.map((p,i)=>p.map((x,k)=>{
  if(!i)return st[1][k]-x
  if(i===n)return x-st[n-1][k]
  let a=x-st[i-1][k],b=st[i+1][k]-x
  return a*b>0?2*a*b/(a+b):0
 }))
 return u=>{
  let h=Math.max(0,Math.min(n,u*n)),i=Math.min(n-1,Math.floor(h)),t=h-i
  const s=t*t*(3-2*t),a=t*(1-t)*(1-t),b=t*t*(t-1)
  return st[i].map((x,k)=>x*(1-s)+s*st[i+1][k]+a*slopes[i][k]+b*slopes[i+1][k])
 }
}
function jetEllipsoid(st){
 const spline=jetCurve(st)
 return (u,v,e=0)=>{
  let [z,x,y,w,h]=spline(u),a=v*TAU
  return [x+(w+e)*Math.sin(a),y+(h+e)*Math.cos(a),z]
 }
}
function jetBody(st,color=coal,thin=false){
 const shell=jetEllipsoid(st)
 jetGrid((u,v)=>shell(u,v-.5),color,D?st.length*(thin?2:4):st.length-1,D?thin?18:36:thin?6:10)
 for(let i of [0,1]){
  const n=D?thin?18:36:thin?6:10
  const q=Array.from({length:n},(_,j)=>shell(i,j/n-.5))
  face(i?q.reverse():q,color)
 }
 return shell
}
function jetLine(path,u){
 const x=Math.max(0,Math.min(1,u))*(path.length-1),j=Math.min(Math.floor(x),path.length-2)
 return mix(path[j],path[j+1],x-j)
}
// A patch can taper to a narrow tip and follow any parent surface. Its edge turns
// downward into the seam so that it stays readable from below and at grazing angles.
function jetTile(surface,outline,color,height=.032,detail=1,flip=false){
 const k=Math.ceil(outline.length/2)
 const l=outline.slice(0,k),r=outline.slice(k).reverse()
 if(r.length===1)r.push(r[0])
 const f=(u,v,e=0)=>{
  const [a,b]=mix(jetLine(l,u),jetLine(r,u),v)
  return surface(a,b,e)
 }
 const nu=D?(k-1)*(detail===2?10:detail===1?5:2):(k-1)*(detail===2?2:1)
 const nv=D?detail===2?6:detail===1?3:1:detail===2?3:2
 const roof=(u,v)=>f(u,v,height)
 jetGrid(roof,color,nu,nv,flip)
 if(D&&height>.019){
  for(let j of [0,1]){
   jetGrid((u,v)=>f(u,j,height*(v*.87+.13)),detail===2?steel:iron,nu,1,j===1?!flip:flip)
   jetGrid((u,v)=>f(j,u,height*(v*.87+.13)),detail===2?steel:iron,nv,1,j===0?!flip:flip)
  }
 }
}
function jetBand(f,u,v,x,y,m,h=.014,q=0,flip=false){jetTile(f,[[u,v],[x,v],[x,y],[u,y]],m,h,q,flip)}
function jetField(st){
 // Airfoil stations encode span, height, leading edge, trailing edge, camber, and twist.
 const curve=jetCurve(st)
 return (u,v,e=0,side=1)=>{
  const [x,y,nose,tail,r,twist=0]=curve(v)
  const thickness=r*(.074+Math.pow(Math.max(0,Math.sin(Math.PI*u)),.74)*(.622+u*.726))
  return [x,y+(u-.5)*twist+side*(thickness+e),tail+u*(nose-tail)]
 }
}
function jetFoil(st,m=coal,key=false){
 const sample=jetField(st),nu=D?(key?13:7):2,nv=D?(st.length-1)*(key?5:3):st.length-1
 for(let s of [1,-1])jetGrid((u,v)=>sample(u,v,0,s),m,nu,nv,s<0)
 for(let j of [0,1]){
  jetGrid((u,v)=>sample(j,u,0,2*v-1),steel,nv,1,j===0)
  jetGrid((u,v)=>sample(u,j,0,2*v-1),m,nu,1,j===1)
 }
 return sample
}
function jetAxis(a,b,r,m,r2=r,n=D?(r<.106?8:14):5){
 const axis=unit(sub(b,a)),u=unit(cross(axis,Math.abs(axis[1])>.88?Z:Y)),w=cross(axis,u)
 jetGrid((t,s)=>{
  let ang=t*TAU,rad=r+(r2-r)*s
  return plus(mix(a,b,s),plus(mul(u,rad*Math.cos(ang)),mul(w,rad*Math.sin(ang))))
 },m,n,1)
 face(loop(a,axis,r,n).reverse(),m);face(loop(b,axis,r2,n),m)
}
function jetRam(a,b,r){
 const at=t=>mix(a,b,t)
 jetAxis(a,b,r*.58,steel)
 if(!D)return
 jetAxis(at(.044),at(.52),r,iron,r*.904)
 jetAxis(at(.11),at(.185),r*1.03,brass)
 jetAxis(at(.497),at(.569),r*.968,edge)
 jetAxis(at(.807),at(.961),r*.883,coal)
 jetAxis(at(.886),at(.923),r*.924,gold)
 for(let i=0;i<3;i++)jetAxis(at(.267+i*.051),at(.278+i*.051),r*.981,steel)
}
function jetHose(points,r,col){
 if(!D)return
 const c=new T.CatmullRomCurve3(points.map(p=>v(p))),n=points.length*3
 const frames=c.computeFrenetFrames(n,false)
 jetGrid((u,t)=>{
  const i=Math.round(t*n),a=u*TAU
  return c.getPointAt(t).addScaledVector(frames.normals[i],r*Math.cos(a)).addScaledVector(frames.binormals[i],r*Math.sin(a)).toArray()
 },col,6,n)
}
function jetPort(x,y,z,R,depth,entry){
 place([x,y,z],O,R,()=>{
  const n=D?36:9
  const shell=jetEllipsoid([[-depth,.034,-.027,.805,.771],[-depth*.82,0,0,.899,.802],[-.381,0,0,1.151,.943],[-.117,0,.021,1.079,.916],[.013,0,.031,.961,.84]])
  const duct=(u,v,e=0)=>{
   const p=shell(u,v,e)
   p[2]+=(p[1]*.373-p[0]*.162)*u*u
   return p
  }
  jetGrid((u,v)=>duct(u,v),iron,D?14:4,n)
  jetGrid((u,v)=>duct(1-u*.44,v,-.118),coal,D?6:1,n)
  jetGrid((u,v)=>duct(1,v,-.118*(1-u)),entry,1,n)
  jetGrid((u,v)=>duct(.945+.055*u,v,.007),entry,1,n)
  jetGrid((u,v)=>duct(.917+.026*u,v,.009),hotRed,1,n)
  const turbine=-.511
  jetAxis([0,0,-.886],[0,0,turbine-.002],.813,black,.813,n)
  jetAxis([0,0,turbine],[0,0,.018],.267,steel,.029,D?24:7)
  if(!D)return
  hoop([0,0,turbine],[0,0,turbine+.092],.781,.782,.96,brass,36)
  hoop([0,0,turbine+.022],[0,0,turbine+.048],.57,.57,.895,flareRed,36)
  jetAxis([0,0,-.098],[0,0,.045],.093,hotRed,.029)
  for(let i=0;i<22;i++)place(O,[0,0,i*TAU/22],1,()=>{
   jetGrid((u,v)=>[.119*v+.163*v*v+u*(.063+.163*v),.148+.571*v,turbine+.061+u*.091+.056*Math.sin(v*PI)],i%3?steel:iron,3,5)
  })
  for(let i=0;i<6;i++){
   const u=i/6-.093
   jetTile(duct,[[.049,u+.015],[.559,u-.014],[.91,u+.007],[.923,u+.167],[.505,u+.146],[.071,u+.112]],i===3?iron:i%3===1?entry:tungsten,.051,1)
   jetTile(duct,[[.374,u+.054],[.722,u+.033],[.809,u+.105],[.407,u+.1]],coal,.072,1)
   for(let j=0;j<4;j++){
    const a=.452+j*.061
    jetTile(duct,[[a,u+.053],[a+.023,u+.051],[a+.071,u+.087],[a+.047,u+.092]],j===1?gold:steel,.097,0)
   }
  }
 })
}
function jetNozzle(x,y,z,R){
 place([x,y,z],O,R,()=>{
  const n=D?32:9
  const aft=jetEllipsoid([[-1.229,0,0,.761,.761],[-.789,0,0,.86,.86],[-.227,0,0,1.008,1.008],[.243,0,0,.971,.971],[.681,0,0,.85,.85],[1.693,0,0,.829,.831]])
  jetGrid((u,v)=>aft(u,v),coal,D?12:5,n)
  jetGrid((u,v)=>aft(.52*(1-u),v,-.133),black,D?5:2,n)
  jetGrid((u,v)=>aft(0,v,-.131*(1-u)),steel,1,n)
  jetAxis([0,0,-.661],[0,0,-.676],.778,hotRed,.785,n)
  jetAxis([0,0,-.695],[0,0,-.716],.518,furnace,.517,n)
  jetGrid((u,v)=>aft(.421+.043*u,v,.009),hotRed,1,n)
  if(!D)return
  for(let k=0;k<4;k++){
   const r=.688-k*.137,z=-.931+k*.061
   hoop([0,0,z],[0,0,z-.069],r,r*.994,.912,[steel,hotRed,brass,flareRed][k],n)
  }
  for(let j=0;j<14;j++){
   const a=j/14
   jetTile(aft,[[.013,a+.009],[.149,a-.003],[.379,a+.008],[.361,a+.064],[.201,a+.062],[.039,a+.06]],j%2?steel:edge,.071,1)
   jetTile(aft,[[.091,a+.016],[.215,a+.011],[.364,a+.015],[.344,a+.051],[.177,a+.053],[.128,a+.042]],iron,.088,1)
   jetTile(aft,[[.129,a+.024],[.285,a+.023],[.324,a+.034],[.14,a+.033]],j%2?coal:hotRed,.102,0)
   jetTile(aft,[[.495,a+.002],[.72,a+.008],[.992,a+.017],[.895,a+.062],[.703,a+.063],[.531,a+.067]],j%4?iron:pewter,.104,1)
   jetBand(aft,.596,a+.012,.836,a+.054,coal,.126,0)
   for(let f=0;f<4;f++)jetBand(aft,.607+f*.052,a+.018,.631+f*.052,a+.048,f===0?brass:edge,.142,0)
   place(O,[0,0,-a*TAU],1,()=>{
    jetAxis([0,1.051,-.319],[0,.911,.896],.046,steel,.051,8)
    jetAxis([0,1.062,-.271],[0,1.018,.22],.078,iron,.071,8)
    jetAxis([0,1.034,.184],[0,1.03,.254],.079,brass,.079,8)
   })
  }
 })
}


// Sweepable spars. Each leading knife covers the hinge collar and a separate
// elevon rides on the inboard trailing edge, leaving the root mechanism visible.
function jetPivot(x,y,z,r){
 place([x,y,z],O,r,()=>{
  jetAxis([0,-.197,0],[0,.167,0],1,coal,.968,D?28:7)
  jetAxis([0,.164,0],[0,.283,0],.809,steel,.714,D?28:7)
  if(!D)return
  hoop([0,.199,0],[0,.231,0],.916,.927,.868,gold,32)
  jetAxis([0,.273,0],[0,.332,0],.583,iron,.529,28)
  hoop([0,.307,0],[0,.327,0],.621,.626,.926,hotRed,32)
  jetAxis([0,.327,0],[0,.354,0],.331,edge,.296,18)
  for(let j=0;j<14;j++)place(O,[0,TAU*j/14,0],1,()=>{
   jetAxis([0,.271,.635],[0,.326,.635],.05,coal,.043,6)
   jetAxis([0,.311,.451],[0,.359,.451],.047,j%2?gold:steel,.044,6)
  })
 })
}
function jetMissile(x,y,z,r,k,m){
 place([x,y,z],O,[r,r,k],()=>{
  const body=jetBody([[-.5,0,0,.765,.765],[-.394,0,0,1,1],[.218,0,0,1,1],[.39,0,0,.679,.679],[.497,0,0,.09,.09]],m,true)
  if(!D)return
  for(let t of [.181,.301,.563,.713]){
   jetGrid((u,v)=>body(t+u*.031,v,.017),t===.563?gold:iron,2,18)
  }
  for(let j=0;j<4;j++)place(O,[0,0,j*PI/2],1,()=>{
   const q=[[.753,-.071,-.475],[1.817,-.056,-.528],[1.824,-.049,-.451],[.827,-.054,-.294]]
   seal(q,q.map(p=>plus(p,[0,.12,0])),j%2?red:iron)
   jetTile(body,[[.316,.183],[.504,.202],[.531,.274],[.345,.278]],steel,.057,0)
  })
  jetAxis([0,0,-.486],[0,0,-.521],.628,coal,.623)
  jetAxis([0,0,-.518],[0,0,-.523],.338,hotRed,.336)
 })
}

// Cold-formed armor. Unequal corner cuts follow the direction of the load path.
// Sloped shoulders meet a raised flange, with captive fasteners on loaded corners.
function jetPlate(q,m,h=.042,style=0){
 if(!D){face(q,m);return q}
 const width=len(sub(q[1],q[0])),height=len(sub(q[3],q[0]))
 const du=Math.min(.097,.078/width),dv=Math.min(.154,.069/height)
 const t=patch(q,du*.181,dv*.181,1-du*.181,1-dv*.181)
 const vs=[[du,0],[1-du*.64,0],[1,dv*.64],[1,1-dv],[1-du,1],[du*.617,1],[0,1-dv*.91],[0,dv]]
 const edgeRing=vs.map(([a,b])=>sample(t,a,b))
 const normal=norm(t)
 const rim=edgeRing.map(p=>plus(p,mul(normal,h*.551)))
 const roof=edgeRing.map(p=>plus(mix(p,sample(t,.5,.5),.047),mul(normal,h)))
 seal(edgeRing,rim,iron,false);seal(rim,roof,m,false);face(roof,m)
 const plane=patch(t,.031,.031,.969,.969,h+.0019)
 if(style&&width>.331&&height>.181){
  for(let [a,b] of [[du,.127],[1-du,.127],[1-du,.873],[du,.873]]){
   const p=sample(plane,a,b),r=Math.min(width*.031,height*.076,.029)
   const d=loop(p,normal,r,6)
   face(d,black)
   face(loop(plus(p,mul(normal,.005)),normal,r*.61,6),steel)
  }
  if(style===2&&width>.617&&height>.312){
   const lip=patch(plane,.119,.229,.483,.716,.004)
   face(lip,black)
   for(let j=0;j<5;j++){
    const p=patch(lip,.047+j*.191,.071,.163+j*.191,.939,.004)
    slab(p,j===1?brass:steel,.019,.156)
   }
  }
 }
 return plane
}
function jetArmor(st,c=tungsten,cut=.46,decor=true){
 const rings=st.map(([z,x,y,w,h,sweep=0])=>[
   [-cut,1],[cut,1],[.924,.56],[1,-.193],[.568,-.899],[-.568,-.899],[-1,-.193],[-.924,.56]
  ].map(([a,b])=>[x+a*w,y+b*h,z+sweep*b]))
 face(rings[0],iron);face(rings.at(-1).slice().reverse(),iron)
 for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
  const k=(j+1)%8,q=[rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k]]
  const m=typeof c==='function'?c(j,i-1):c
  const body=m||iron
  face(q,D?(m?coal:iron):body)
  if(D&&m)jetPlate(q,m,.042,decor&&j!==4?j===0&&i===2?2:1:0)
 }
 return rings
}
function jetBore(z,r,n){
 const inner=r*.695
 hoop([0,0,z-.127],[0,0,z],r,r*1.064,.669,steel,n)
 jetAxis([0,0,z-.093],[0,0,z-.087],inner,black,inner,n)
}
function jetCannon(x,y,z,k=1,heavy=false){
 place([x,y,z],O,k,()=>{
  // Feed drum, lock ring, barrel guide, then the blast cage around the muzzles.
  jetAxis([0,0,-.691],[0,0,.369],.328,iron,.286,D?28:7)
  jetAxis([0,0,.321],[0,0,.699],.363,coal,.331,D?32:8)
  jetAxis([0,0,.691],[0,0,.797],.319,steel,.274,D?32:8)
  const count=heavy?6:4
  if(!D){
   jetAxis([0,0,.699],[0,0,2.124],.217,iron,.209,7)
   jetAxis([0,0,1.933],[0,0,2.139],.246,steel,.252,7)
   jetAxis([0,0,2.131],[0,0,2.151],.18,black,.176,7)
   return
  }
  jetAxis([0,0,.741],[0,0,1.937],.091,iron,.074,16)
  for(let j=0;j<count;j++)place(O,[0,0,j*TAU/count],1,()=>{
   const r=heavy?.062:.083
   place([0,.159,0],O,1,()=>{
    jetAxis([0,0,.71],[0,0,2.105],r,steel,r*.931,16)
    jetAxis([0,0,.821],[0,0,1.022],r*1.199,iron,r*1.087,12)
    jetBore(2.219,r*1.097,14)
   })
  })
  for(let t of [.793,1.033,1.586,1.953]){
   hoop([0,0,t],[0,0,t+.096],.264,.281,.772,iron,26)
   hoop([0,0,t+.041],[0,0,t+.069],.289,.297,.876,t===1.033?brass:steel,24)
  }
  for(let j=0;j<10;j++)place(O,[0,0,j*TAU/10],1,()=>{
   jetAxis([0,.302,.147],[0,.324,.562],.033,steel,.051,7)
   jetAxis([0,.32,.541],[0,.311,.682],.053,j%2?brass:iron,.048,7)
   if(j%2===0){
    const guard=[[-.076,.283,1.483],[.062,.283,1.483],[.049,.269,1.931],[-.05,.269,1.976]]
    slab(guard.reverse(),iron,.022,.086)
   }
  })
  jetRam([-.177,.278,-.431],[-.208,.239,.581],.065)
  jetRam([.177,.278,-.431],[.208,.239,.581],.065)
 })
}
function jetBlade(st,base=tungsten,accent=red,main=false){
 const f=jetFoil(st,iron,main)
 for(let side of [1,-1]){
  const g=(u,w,h)=>f(u,w,h,side)
  const t=(coords,m,h=.034,r=1)=>jetTile(g,coords,m,h,r,side<0)
  if(!D){
   t([[.111,.001],[.647,.001],[.966,.001],[.946,.864],[.671,.864],[.073,.864]],base,.049,2)
   t([[.081,.88],[.914,.88],[.936,.999],[.137,.999]],accent,.047,1)
   t([[.064,.106],[.161,.122],[.152,.829],[.053,.811]],iron,.055,1)
   t([[.401,.695],[.833,.684],[.833,.726],[.422,.749]],brass,.063,1)
   continue
  }
  const lanes=main?[0,.228,.591,.864,1]:[0,.68,.853,1]
  for(let j=0;j<lanes.length-1;j++){
   const a=lanes[j]+.005,b=lanes[j+1]-.005
   t([[.189,a],[.449,a],[.698,a],[.899,a],[.932,b],[.761,b],[.472,b],[.162,b]],j===lanes.length-2?accent:base,.041,main?2:1)
   t([[.01,a],[.153,a],[.129,b],[.017,b]],j%2?steel:ash,.034)
   t([[.921,a],[.99,a],[.996,b],[.951,b]],j===lanes.length-2?iron:ash,.027)
   if(main){
    for(let i=0;i<3;i++){
     const u=.235+i*.244
     t([[u,a+.017],[u+.037,a+.017],[u+.038,a+.027],[u,a+.027]],iron,.057,0)
     t([[u,b-.03],[u+.035,b-.03],[u+.036,b-.018],[u,b-.018]],iron,.057,0)
    }
   }
  }
  t([[.214,.029],[.316,.03],[.387,.281],[.253,.328]],coal,.066)
  for(let j=0;j<5;j++){
   const a=.074+j*.036
   t([[.237,a],[.318,a],[.329,a+.023],[.242,a+.023]],j===3?brass:steel,.081,0)
  }
  t([[.386,.729],[.853,.696],[.848,.735],[.39,.768]],iron,.058)
  t([[.426,.774],[.854,.743],[.856,.765],[.438,.803]],gold,.061)
  if(main){
   t([[.522,.078],[.681,.056],[.786,.084],[.76,.275],[.679,.384],[.587,.311]],ash,.058,2)
   t([[.409,.334],[.451,.346],[.568,.532],[.522,.53]],iron,.059)
   t([[.596,.361],[.647,.383],[.718,.513],[.703,.541]],steel,.062)
   t([[.198,.633],[.265,.628],[.302,.698],[.231,.716]],iron,.057)
   for(let j=0;j<4;j++){
    const u=.291+.117*j
    t([[u,.923],[u+.066,.922],[u+.029,.982],[u-.037,.984]],coal,.058,0)
   }
  }
 }
 return f
}
function jetPylon(x,y,z,r=.137,k=2.479){
 place([x,y,z],O,1,()=>{
  jetArmor([[-.92,0,.098,.132,.186],[-.377,0,.009,.17,.223],[.633,0,.097,.108,.164]],(i,j)=>i===0||i===4?0:i===2&&j===1?ash:iron,.47,false)
  jetMissile(0,-.258,-.043,r,k,ash)
  if(D){
   for(let j of [-.641,.316]){
    jetAxis([-.189,-.083,j],[.189,-.083,j],.116,iron,.116,12)
    jetAxis([-.207,-.083,j],[.207,-.083,j],.063,brass,.063,10)
    jetRam([.091,.179,j+.279],[.174,-.107,j],.042)
   }
   jetHose([[.113,.08,-.812],[.171,-.012,-.446],[.211,.036,-.11],[.187,.079,.471]],.031,steel)
  }
 })
}
function jetStandardTail(x,y,z,tilt,scale=1,s=1){
 place([x,y,z],[0,0,tilt],scale,()=>{
  const tail=jetBlade([[0,0,.521,-2.441,.152],[.525,0,.09,-2.597,.137],[1.412,0,-1.177,-2.865,.091],[1.808,0,-1.829,-2.911,.054],[1.967,0,-2.268,-2.764,.043]],ash,red)
  if(D){
   jetAxis([.039,0,-2.468],[1.604,0,-2.848],.054,iron,.03,9)
   const faceplate=[[.234,-.174,-1.916],[.306,-.158,-.181],[1.198,-.106,-1.369],[1.164,-.113,-2.304]]
   jetPlate(faceplate,tungsten,.027,2)
   const badge=[tail(.168,.647,.089,-1),tail(.551,.647,.089,-1),tail(.589,.462,.089,-1),tail(.151,.462,.089,-1)]
   jetMarks(s>0?patch(badge,1,0,0,1):badge,paleIron)
   for(let side of [-1,1]){
    const g=(u,v,e)=>tail(u,v,e,side)
    jetTile(g,[[.117,.128],[.178,.124],[.206,.636],[.139,.639]],iron,.077,1,side<0)
    jetTile(g,[[.118,.639],[.311,.648],[.356,.684],[.134,.68]],red,.059,1,side<0)
    for(let i=0;i<5;i++)jetBand(g,.171+i*.124,.821,.212+i*.124,.845,gold,.068,0,side<0)
   }
   jetRam([.127,-.21,-.172],[.926,-.168,-1.549],.066)
   jetAxis([.926,-.234,-1.549],[.926,-.081,-1.549],.099,steel)
   for(let i=0;i<3;i++)jetAxis([.382,-.11,-.627-i*.417],[.382,.154,-.627-i*.417],.077,i===2?brass:iron)
   jetAxis([.115,-.321,-.133],[.115,.227,-.133],.078,steel)
  }
 })
}
function jetMarks(q,ink=black){
 // Condensed airframe stencil, mapped directly to the outer cheek panel.
 const segment=(x,y,w,h)=>face(patch(q,x,y,x+w,y+h,.005),ink)
 for(let j=0;j<2;j++){
  const a=.111+j*.416
  segment(a,.143,.321,.112)
  segment(a,.741,.321,.112)
  segment(a,.182,.079,j?.348:.611)
  segment(a+.243,.19,.078,.601)
  if(j)segment(a,.442,.321,.111)
 }
}


// A bent armored inlet keeps the first-stage compressor behind the cheek flanges.
function jetCradle(x,y,z,r,strike=false){
 place([x,y,z],O,r,()=>{
  jetPort(0,0,0,1,2.19,ash)
  const frame=jetArmor([[-2.064,0,.443,.863,.439],[-1.311,.042,.588,1.057,.513],[-.379,.053,.673,1.031,.483,.169],[.153,.018,.764,.766,.238,.197]],(i,j)=>i===4||i===3||i===5?0:i===0?tungsten:j===1?ash:steel,.561)
  jetArmor([[-1.787,0,-.542,.795,.386],[-.776,.089,-.616,.928,.393],[-.077,.092,-.729,.713,.188,.187]],(i,j)=>i===0?0:j===1?tungsten:iron)
  if(!D)return
  const t=[frame[1][0],frame[2][0],frame[2][1],frame[1][1]]
  face(patch(t,.13,.126,.933,.868,.065),black)
  for(let i=0;i<7;i++)slab(patch(t,.19+i*.098,.168,.251+i*.098,.84,.077),i===0?brass:steel,.046,.068)
  const lip=[frame[3][0],frame[3][1],frame[3][2],frame[3][7]].reverse()
  const strip=slab(patch(lip,.082,.112,.915,.791,.044),black,.044)
  face(patch(strip,.085,.281,.459,.727,.005),hotRed)
  face(patch(strip,.516,.281,.947,.727,.005),hotRed)
  for(let k of [-1,1]){
   jetRam([k*.883,.519,-1.734],[k*.913,-.103,-.551],.082)
   jetAxis([k*1.087,.083,-1.382],[k*1.011,.063,-.177],.076,iron,.061)
   jetHose([[k*.942,-.103,-1.751],[k*1.146,-.103,-1.13],[k*1.046,-.182,-.487],[k*.793,-.262,-.147]],.039,brass)
  }
  if(strike)for(let i=-1;i<=1;i++){
   jetAxis([i*.32,.707,.136],[i*.388,-.706,-.536],.043,steel,.046)
   jetAxis([i*.328,.531,-.007],[i*.352,.289,-.149],.059,brass)
  }
 })
}
function jetThruster(x,y,z,r){
 place([x,y,z],O,r,()=>{
  jetNozzle(0,0,0,1)
  const barrel=jetBody([[.31,0,0,.862,.866],[1.03,0,0,.909,.916],[2.18,0,0,1.071,1.029],[3.69,0,.062,1.104,1.02],[4.63,0,.097,.83,.824]],iron)
  for(let shift of [-.184,.058,.266,.56]){
   jetTile(barrel,[[.245,shift+.029],[.61,shift],[.985,shift+.024],[.918,shift+.189],[.552,shift+.173],[.319,shift+.147]],shift>.5?ash:tungsten,.037,1)
  }
  if(!D)return
  for(let j=0;j<10;j++)place(O,[0,0,j*TAU/10],1,()=>{
   jetAxis([0,.873,.568],[0,1.048,2.284],.052,j%2?steel:brass,.056,9)
   for(let z of [1.084,1.288,1.769]){
    const r=.902+.094*(z-1.084)
    jetAxis([0,r,z],[0,r+.013,z+.129],.093,iron,.087,9)
   }
  })
  for(let j=0;j<3;j++){
   const t=.34+j*.177
   jetGrid((u,v)=>barrel(t+.031*u,v,.083),j===0?brass:iron,2,32)
   jetGrid((u,v)=>barrel(t+.012*u,v,.091),steel,2,32)
  }
 })
}
function jetMagazine(x,y,z,scale=1){
 place([x,y,z],O,scale,()=>{
  const shield=jetArmor([[-2.051,0,.151,.131,.162],[-1.341,0,.038,.396,.391],[-.401,0,0,.487,.485],[.461,0,.047,.451,.462],[.796,0,.124,.344,.344,.212]],(i,j)=>i===2&&j===2||i===4&&j===1?0:i===3||i===5?iron:j===1?ash:tungsten,.525)
  if(D){
   const a=[shield[2][2],shield[3][2],shield[3][3],shield[2][3]]
   const q=jetPlate(patch(a,.043,.033,.911,.98,.035),black,.047)
   for(let i=0;i<7;i++){
    const x=.073+i*.128
    slab(patch(q,x,.163,x+.087,.879,.006),i%2?brass:steel,.036,.077)
   }
   jetRam([.302,.266,-1.411],[.403,.379,.32],.083)
   jetRam([-.239,.357,-1.38],[-.327,.403,.335],.063)
   jetHose([[.217,-.19,-1.591],[.46,-.314,-1.069],[.467,-.306,-.572],[.434,-.339,-.329]],.04,steel)
  }
 })
}
function kestrel(){
 jetBegin()
 jetBody([[-4.313,0,.052,.453,.279],[-3.22,0,.096,.786,.481],[-1.456,0,.061,1.227,.692],[.171,0,.066,1.381,.731],[1.627,0,.052,.923,.579],[2.761,0,.011,.771,.493],[4.291,0,-.087,.529,.36],[5.341,0,-.171,.331,.233],[6.277,0,-.218,.071,.048]],coal)
 // The low canopy sits inside the armor ring, between two separate cheek cannons.
 canopy(2.526,.349,1.032,1.104)
 const nose=jetArmor([[1.073,0,.029,.987,.532],[2.091,0,.087,.872,.493],[3.223,0,.012,.741,.416],[4.416,0,-.071,.564,.344],[5.371,0,-.153,.359,.239],[6.243,0,-.215,.091,.069]],(i,j)=>i===0&&j<2?0:i===2||i===6?j===2?pewter:ash:i===4?iron:tungsten,.53)
 jetArmor([[-4.411,0,.334,.281,.21],[-3.297,0,.429,.418,.337],[-1.813,0,.526,.62,.421],[-.676,0,.588,.677,.479],[.471,0,.596,.556,.389],[1.374,0,.545,.436,.247]],(i,j)=>i===2||i===6||i===4?0:j===2?ash:tungsten,.577)
 jetArmor([[-3.973,0,-.214,.314,.223],[-1.94,0,-.473,.649,.343],[.147,0,-.52,.774,.412],[1.586,0,-.459,.566,.282],[3.474,0,-.253,.285,.209]],(i,j)=>i===4&&j===1?0:ash)
 jetAxis([0,-.214,6.058],[0,-.253,6.816],.079,steel,.011)
 both(s=>{
  const cheek=[nose[2][2],nose[3][2],nose[3][3],nose[2][3]]
  if(D){
   const placard=jetPlate(patch(cheek,.069,.069,.841,.89,.054),ash,.018)
   jetMarks(s>0?patch(placard,1,0,0,1,.015):placard,coal)
   const cut=[nose[3][2],nose[4][2],nose[4][3],nose[3][3]]
   const eye=jetPlate(patch(cut,.027,.216,.904,.812,.049),black,.026)
   face(patch(eye,.081,.28,.756,.696,.006),hotRed)
   const jaw=[nose[1][1],nose[2][1],nose[2][2],nose[1][2]]
   jetPlate(patch(jaw,.091,.158,.879,.883,.043),steel,.051,2)
   jetAxis([.69,-.234,3.187],[.383,-.251,5.327],.053,iron,.019)
   if(s===1)jetAxis([.484,-.193,4.813],[.436,-.291,5.758],.042,steel,.011)
   for(let k=0;k<4;k++)jetAxis([.431,.856,-1.427+k*.219],[.603,.856,-1.421+k*.217],.039,steel)
   jetRam([.479,-.527,2.036],[.598,-.713,.383],.083)
   jetRam([.557,-.719,.062],[.418,-.728,-1.869],.079)
  }
  jetFoil([[.385,-.068,.888,-3.784,.432],[1.378,-.068,.453,-4.01,.477],[2.329,.036,.524,-3.528,.368],[3.359,-.117,-.136,-2.318,.161]],iron)
  jetThruster(1.326,.039,-4.163,.828)
  jetCradle(1.35,-.149,1.709,.814)
  jetArmor([[-3.126,1.534,.433,.614,.421],[-2.284,1.434,.471,.773,.569],[-1.64,1.447,.481,.719,.606],[-.48,1.359,.449,.658,.473],[.348,1.361,.423,.599,.341]],(i,j)=>i===2||i===4||i===6?0:j===2?tungsten:ash,.538)
  // Hardpoints are below the front spar, exposing the barrel group along the nose.
  jetMagazine(2.439,-.236,.794,1.036)
  jetCannon(2.439,-.247,.983,1.193)
  jetPivot(2.589,.363,-.961,.562)
  jetBlade([[1.818,.198,.568,-3.349,.238,.147],[2.525,.206,.84,-3.018,.265,.211],[3.386,.151,.224,-2.919,.221,.247],[4.384,.09,-.628,-3.196,.166,.114],[5.409,.059,-1.414,-3.322,.093,-.073],[5.814,.068,-1.763,-3.168,.072,-.117]],tungsten,vermilion,true)
  jetBlade([[1.229,.09,-2.266,-4.142,.13],[2.12,.092,-2.72,-4.953,.105],[3.179,-.144,-3.641,-5.156,.087],[3.724,-.258,-4.241,-5.104,.053]],ash,iron)
  jetStandardTail(1.253,.569,-1.976,1.207,1.042,s)
  jetPylon(3.573,-.167,-.832,.154,3.43)
  jetPylon(4.383,-.182,-1.367,.173,3.71)
  jetPylon(5.669,.012,-2.178,.119,2.84)
  if(!D){
   jetAxis([.74,.499,.006],[.747,.622,-2.201],.094,iron)
   jetAxis([1.94,.412,.426],[2.279,.523,-.669],.111,steel)
   jetAxis([1.935,.486,-2.692],[2.379,.506,-1.298],.119,iron)
  }
  if(D){
   jetRam([1.94,.412,.426],[2.279,.523,-.669],.111)
   jetRam([1.935,.486,-2.692],[2.379,.506,-1.298],.119)
   jetRam([.605,.412,-2.823],[.609,.772,-1.92],.09)
   for(let j=0;j<3;j++){
    const x=.728+j*.108
    jetHose([[x,.499,.888],[x,.659,-.361],[x,.696,-1.242],[x,.639,-2.346],[x,.412,-3.141]],.047,j===1?brass:steel)
    jetHose([[x,-.48,1.433],[x,-.677,.172],[x,-.742,-1.399],[x,-.58,-2.679],[x,-.346,-3.257]],.058,j===0?brass:steel)
   }
   const rear=jetArmor([[-3.673,1.126,-.477,.406,.281],[-2.716,1.208,-.579,.524,.337],[-1.56,1.217,-.568,.621,.371],[-.778,1.192,-.54,.59,.305]],(i,j)=>i===4&&j===1?0:i===5?iron:ash)
   const q=[rear[1][4],rear[2][4],rear[2][5],rear[1][5]]
   jetPlate(q,iron,.068,2)
   jetAxis([.794,.226,-3.826],[.713,.262,-2.725],.061,gold)
   for(let z of [-1.676,-.82,.041]){
    jetAxis([.585,.75,z],[1.044,.761,z-.091],.077,iron)
    jetAxis([.763,.754,z-.03],[.86,.756,z-.048],.079,brass)
   }
   jetRam([3.139,-.239,-2.183],[3.518,-.311,-1.92],.06)
   jetAxis([1.887,.239,-2.241],[2.226,.237,-3.977],.116,iron,.061)
  }
 })
 if(D){
  for(let j=0;j<7;j++){
   const z=-1.548+.121*j
   jetPlate([[-.319,1.069,z],[-.319,1.086,z+.069],[.319,1.086,z+.069],[.319,1.069,z]],iron,.045)
  }
  jetAxis([0,-.922,-1.789],[0,-.905,.216],.126,iron,.111)
  for(let i=0;i<4;i++)hoop([0,-.922,-1.479+i*.412],[0,-.919,-1.391+i*.412],.151,.151,.787,i===3?gold:steel,14)
 }
 jetFinish()
}


// Kilnhammer carries a central four-round siege cradle. The outboard revolver
// packs index smaller airburst charges independently of the long central bombs.
function jetRotaryRack(x,y,z,k){
 place([x,y,z],O,k,()=>{
  jetAxis([0,0,-1.917],[0,0,.711],.511,coal,.631,D?28:8)
  const shroud=jetArmor([[-2.342,0,.182,.343,.426],[-1.51,0,.121,.603,.627],[-.353,0,.082,.721,.744],[.499,0,.061,.692,.741,.113]],(i,j)=>i===0||i===4&&j===1?0:j===2?ash:i===2?iron:tungsten)
  jetAxis([0,0,.543],[0,0,.727],.63,steel,.618,D?28:8)
  jetAxis([0,0,.725],[0,0,.763],.589,black,.584,D?28:8)
  if(!D){
   for(let j=0;j<6;j++)place(O,[0,0,j*TAU/6],1,()=>jetAxis([0,.36,.754],[0,.36,.823],.126,edge,.061,4))
   return
  }
  hoop([0,0,.734],[0,0,.824],.608,.597,.926,iron,32)
  hoop([0,0,.762],[0,0,.788],.619,.617,.956,brass,32)
  for(let j=0;j<6;j++)place(O,[0,0,j*TAU/6],1,()=>{
   hoop([0,.363,.722],[0,.363,.851],.164,.16,.79,edge,14)
   jetAxis([0,.363,.755],[0,.363,.926],.119,iron,.083,12)
   jetAxis([0,.363,.913],[0,.363,.972],.086,j%2?ash:brass,.033,10)
   jetAxis([.13,.487,.795],[.13,.487,.84],.028,steel,.02,6)
   jetAxis([-.114,.489,.799],[-.114,.489,.842],.028,steel,.022,6)
  })
  jetAxis([0,0,.765],[0,0,.884],.15,steel,.131)
  jetAxis([0,0,.883],[0,0,.919],.092,hotRed,.069)
  const locks=[shroud[1][4],shroud[2][4],shroud[2][5],shroud[1][5]]
  jetPlate(locks,steel,.09,2)
  for(let s of [-1,1]){
   jetRam([s*.479,-.348,-1.788],[s*.654,-.214,-.122],.081)
   jetHose([[s*.559,.071,-1.852],[s*.738,-.195,-1.11],[s*.766,-.122,-.339],[s*.631,.143,.391]],.042,steel)
  }
 })
}
function jetBlastRail(x,y,z){
 place([x,y,z],O,1,()=>{
  jetArmor([[-3.292,0,.327,.172,.334],[-2.571,0,.097,.355,.471],[-1.541,0,.018,.396,.495],[.24,0,.011,.373,.492],[1.756,0,.014,.339,.455],[2.699,0,.107,.334,.407],[3.237,0,.331,.213,.192]],(i,j)=>i===6||i===2||i===4?0:i===3&&j===4?red:ash)
  if(!D){
   jetAxis([-.227,-.314,-2.628],[-.227,-.314,2.591],.057,gold)
   return
  }
  jetAxis([0,-.434,-2.753],[0,-.403,2.762],.102,iron)
  for(let i=0;i<8;i++){
   const z=-2.454+i*.681
   jetAxis([0,-.431,z],[0,-.433,z+.348],.118,i===2?brass:steel)
   jetAxis([-.18,-.327,z],[.162,-.329,z+.019],.082,steel)
   const pad=[[-.278,-.314,z],[-.084,-.504,z],[.143,-.463,z+.407],[-.246,-.326,z+.432]]
   slab(pad,iron,.046)
   face(patch(pad,.147,.17,.376,.769,.057),hotRed)
  }
  jetRam([.212,-.299,2.45],[.312,-.312,.631],.072)
  jetRam([.213,-.301,-2.532],[.317,-.324,-.683],.076)
  for(let j=0;j<3;j++){
   const rise=.091*j
   jetHose([[.269,rise,2.461],[.383,rise+.031,1.861],[.438,rise-.029,.571],[.431,rise-.092,-1.33],[.333,rise,-2.53]],.04,j===2?brass:steel)
  }
 })
}
function jetWarhead(x,y,z,r){
 place([x,y,z],O,1,()=>{
  jetMissile(0,0,0,r,4.473,ash)
  if(!D)return
  for(let i=0;i<3;i++){
   const z=-1.491+i*1.105
   hoop([0,0,z],[0,0,z+.124],r*1.067,r*1.071,.891,i===2?yellow:iron,20)
   hoop([0,0,z+.157],[0,0,z+.199],r*1.046,r*1.056,.897,edge,20)
   jetAxis([0,.114,z],[0,.587,z],.077,steel,.067)
  }
  jetAxis([0,0,1.89],[0,0,2.123],r*.518,iron,r*.316)
  jetAxis([0,0,2.094],[0,0,2.223],r*.297,brass,r*.081)
  jetAxis([0,-r,-1.453],[0,-r,.792],.027,iron,.027,7)
 })
}
function jetBooster(x,y,z,r){
 place([x,y,z],O,r,()=>{
  const body=jetBody([[-.814,0,0,.872,.871],[-.007,0,0,.966,.966],[1.21,0,0,1.096,1.096],[2.947,0,0,.895,.895]],iron,true)
  jetAxis([0,0,-.808],[0,0,-.851],.782,hotRed,.756,D?26:8)
  jetAxis([0,0,-.85],[0,0,-.874],.514,furnace,.5,D?24:6)
  hoop([0,0,-.62],[0,0,-1.117],.916,.803,.831,steel,D?28:8)
  if(!D)return
  for(let j=0;j<10;j++){
   const a=j*.1
   jetTile(body,[[.024,a+.013],[.277,a+.002],[.736,a+.004],[.681,a+.085],[.218,a+.081],[.073,a+.087]],j%2?iron:steel,.096,1)
   jetBand(body,.11,a+.023,.227,a+.064,hotRed,.112,0)
   jetBand(body,.329,a+.011,.647,a+.071,coal,.116,1)
   for(let i=0;i<3;i++)jetBand(body,.358+i*.091,a+.022,.39+i*.091,a+.06,i===0?brass:steel,.128,0)
  }
  hoop([0,0,-.857],[0,0,-.923],.584,.536,.899,brass,24)
 })
}
function kilnhammer(){
 jetBegin()
 // Deep V-shaped center section. The sides are full-depth empennage spars.
 const carapace=jetArmor([[-4.82,0,.14,.817,.441],[-3.719,0,.131,1.871,.776],[-2.139,0,.236,2.071,.918],[-.141,0,.344,2.263,.872],[1.765,0,.429,2.089,.721],[3.192,0,.408,1.567,.713],[4.218,0,.273,1.036,.654],[5.061,0,.192,.721,.396,.149]],(i,j)=>i===4&&j>0&&j<5?0:i===2||i===6?ash:j===0?iron:tungsten,.61)
 jetArmor([[-3.941,0,.781,.429,.291],[-2.74,0,.987,.819,.436],[-1.432,0,1.088,.901,.514],[-.244,0,1.147,.789,.492],[.733,0,1.144,.656,.268]],(i,j)=>i===2||i===6||i===4?0:j===2?ash:pewter,.495)
 canopy(1.761,.992,1.034,1.511)
 // Reinforced chin and a low, wide rangefinder protected by a projecting brow.
 jetArmor([[2.29,0,-.286,1.196,.368],[3.318,0,-.391,.997,.379],[4.418,0,-.306,.728,.319],[5.232,0,-.17,.602,.199,.101]],(i,j)=>i===4?iron:j===1?ash:tungsten,.572)
 const nose=jetArmor([[3.817,0,.492,1.014,.326],[4.641,0,.417,.817,.308],[5.322,0,.316,.574,.154,.14]],(i,j)=>i===4?0:j===1?tungsten:ash,.81)
 const faceShield=[[-.757,-.197,5.146],[.757,-.197,5.146],[.672,.254,5.337],[-.672,.254,5.337]]
 jetPlate(faceShield,coal,.041)
 const eye=patch(faceShield,.081,.372,.919,.73,.054)
 face(eye,black)
 for(let j=0;j<3;j++)face(patch(eye,.057+j*.304,.264,.319+j*.304,.713,.009),j===1?furnace:hotRed)
 if(D){
  const vent=[carapace[1][0],carapace[2][0],carapace[2][1],carapace[1][1]]
  jetPlate(patch(vent,.095,.026,.791,.978,.096),iron,.056,2)
  jetAxis([0,-.599,4.563],[0,-.591,4.932],.169,iron,.128)
  jetAxis([0,-.591,4.932],[0,-.59,4.969],.087,hotRed,.083)
  for(let p of [-.333,.333]){
   jetAxis([p,-.346,4.769],[p,-.279,5.269],.091,steel,.062)
   jetAxis([p,-.279,5.265],[p,-.279,5.302],.054,brass,.059)
  }
 }
 both(s=>{
  jetFoil([[1.118,.071,3.175,-4.191,.535],[2.124,.143,1.833,-4.044,.492],[3.3,.204,1.537,-3.697,.384],[4.556,.246,.773,-2.71,.121]],iron)
  // Deep engine nacelles and smaller trim thrusters share cooling bypass ducts.
  jetThruster(1.84,.266,-3.991,.945)
  jetBooster(3.106,.056,-3.542,.597)
  jetCradle(2.198,.046,3.086,.942,true)
  jetArmor([[-3.146,1.906,.619,.621,.524],[-1.913,2.001,.636,.857,.686],[-.226,2.097,.679,.932,.734],[.841,2.173,.627,.823,.664],[1.694,2.201,.473,.718,.546]],(i,j)=>i===2||i===6||i===4?0:j===3?ash:tungsten,.564)
  jetBlade([[2.516,.184,2.538,-3.618,.436,.114],[3.604,.312,2.167,-3.597,.393,.141],[4.694,.423,1.405,-3.229,.32,.081],[5.871,.509,.554,-3.352,.243,-.154],[6.899,.383,-.221,-3.711,.183,-.183],[7.318,.143,-.612,-3.693,.113,-.303]],tungsten,red,true)
  // The outer droop tips are pressure fences, with exposed reinforcing ribs.
  jetBlade([[6.821,.409,-.189,-3.537,.146,-.161],[7.264,.103,-.54,-3.696,.147,-.329],[7.571,-.465,-.864,-3.857,.108,-.375],[7.602,-1.186,-1.412,-3.879,.085,-.406]],iron,red)
  jetArmor([[-4.279,4.369,.216,.311,.291],[-3.161,4.344,.333,.412,.421],[-1.682,4.348,.361,.463,.481],[.023,4.346,.494,.451,.363],[1.528,4.323,.419,.269,.232]],(i,j)=>i===2||i===6?0:j===3?red:ash,.446)
  jetRotaryRack(4.316,-.186,1.167,.978)
  jetPylon(5.267,-.039,-.087,.216,3.947)
  jetPylon(5.932,-.028,-.638,.196,3.878)
  jetBlastRail(1.61,-.818,-.194)
  jetWarhead(.36,-.928,-.415,.287)
  jetWarhead(1.051,-.935,-.569,.284)
  jetArmor([[-3.855,2.284,-.541,.212,.21],[-2.763,2.373,-.592,.415,.366],[-1.516,2.433,-.619,.572,.448],[.295,2.452,-.607,.603,.373],[1.686,2.384,-.482,.407,.301]],(i,j)=>i===2||i===6?0:j===2?ash:tungsten,.547)
  jetMagazine(1.104,-.219,2.854,.811)
  jetCannon(1.105,-.264,3.181,.831,true)
  if(!D){
   jetAxis([3.187,.643,-2.791],[3.663,.741,.192],.136,iron)
   jetAxis([3.223,.687,-2.268],[3.341,.706,-1.514],.148,steel)
   jetAxis([3.218,.68,-2.429],[3.261,.697,-2.291],.149,gold)
  }
  if(D){
   jetRam([3.187,.643,-2.791],[3.663,.741,.192],.136)
   jetRam([3.262,-.307,-2.836],[3.584,-.208,.209],.111)
   jetRam([1.383,1.101,-1.269],[1.489,1.042,1.052],.076)
   jetRam([.882,-.308,2.519],[.737,-.64,3.889],.081)
   for(let j=0;j<3;j++){
    const x=3.09+j*.179
    jetHose([[x,.478,1.759],[x,.686,.652],[x,.768,-.748],[x,.663,-1.767],[x,.422,-3.482]],.058,j===1?brass:steel)
    jetHose([[x,-.517,1.652],[x,-.674,.855],[x,-.729,-.541],[x,-.642,-2.653],[x,-.376,-3.672]],.057,j===0?brass:steel)
   }
   const cover=jetArmor([[-2.214,3.165,.587,.331,.154],[-.36,3.193,.713,.37,.162],[.813,3.23,.617,.287,.137]],(i,j)=>i===4?0:iron,.732)
   const grille=[cover[0][0],cover[1][0],cover[1][1],cover[0][1]]
   face(patch(grille,.064,.041,.967,.953,.049),black)
   for(let j=0;j<10;j++)slab(patch(grille,.086+j*.084,.13,.143+j*.084,.864,.057),j===1?brass:steel,.032,.027)
   jetAxis([3.461,-.429,.193],[3.583,-.458,2.447],.079,iron,.064)
   jetAxis([3.578,-.455,2.323],[3.588,-.461,2.573],.074,steel,.063)
   jetAxis([3.511,-.443,1.218],[3.937,-.349,1.113],.061,steel,.081)
   jetAxis([3.488,-.444,.627],[3.977,-.352,.776],.063,iron,.084)
   for(let j=0;j<5;j++){
    const z=-2.927+j*.866
    jetAxis([1.888,-.776,z],[2.054,-.543,z],.081,steel)
    jetAxis([2.031,-.574,z],[2.117,-.447,z],.079,brass)
    jetAxis([2.83,-.562,z],[3.306,-.562,z],.064,steel)
   }
   for(let j=0;j<5;j++){
    const z=-3.324+j*.419
    jetAxis([7.342,.102,z],[7.592,-.815,z-.117],.053,j===2?gold:steel,.042)
   }
   const eyebrow=[nose[1][1],nose[2][1],nose[2][2],nose[1][2]]
   face(patch(eyebrow,.187,.281,.835,.551,.054),hotRed)
   if(s===1){
    jetAxis([.979,.971,1.097],[1.106,1.532,1.118],.061,iron,.042)
    jetAxis([1.105,1.513,1.118],[1.184,1.843,1.086],.031,steel,.017)
   }else{
    jetAxis([.856,.888,1.082],[.906,1.24,1.039],.104,iron,.093)
    jetAxis([.907,1.207,1.042],[.924,1.33,1.019],.051,hotRed,.046)
   }
  }
 })
 jetFinish()
}


function liftFan(x,y,z){
 // Rotor, stator and the flared thrust collar share one vertical axis.
 // Only the swept impeller turns. Fixed service petals bridge the casing.
 place([x,y,z],O,1,()=>{
  const n=D?52:15
  escortLathe(D?[
   [.836,-.296,coal],[.893,-.334,steel],[1.019,-.326,ash],
   [1.071,-.258,iron],[1.105,-.147,coal],[1.130,.126,iron],
   [1.091,.264,pewter],[1.002,.318,paleIron],[.872,.309,tungsten],
   [.811,.243,steel],[.796,.176,coal],[.803,.089,black],
   [.813,-.143,iron],[.836,-.296]
  ]:[
   [.83,-.258,steel],[1.049,-.267,iron],[1.222,.149,ash],
   [1.105,.347,tungsten],[.833,.288,steel],[.807,.157,coal],[.83,-.258]
  ],n)
  if(D) {
   // Inlet lips are split into four long swept cowls with service gaps.
   for(let i=0;i<4;i++) place(O,[0,i*PI/2,0],1,()=>{
    const span=PI/2
    escortLathe([[1.012,-.259,iron],[1.122,-.241,ash],[1.194,-.148,i===1?red:ash],
     [1.197,.104,i===1?vermilion:steel],[1.162,.237,i===1?red:ash],[1.083,.318,tungsten],
     [.979,.354,tungsten],[.841,.325,ash],[.813,.271,steel],[.921,.197,iron],[1.012,-.259]],
     13,-.638,.659,.32,true)
    escortLathe([[1.186,-.078,coal],[1.203,-.061,iron],[1.207,.021,steel],[1.183,.034]],9,-.444,.32,.32)
    escortLathe([[1.208,-.043,hotRed],[1.210,-.018]],8,-.394,.214,.32)
    for(const t of [-.41,.513])place(O,[0,t,0],1,()=>{
     rod([1.019,.305,0],[1.019,.355,0],.026,iron,.023,8)
     rod([1.019,.348,0],[1.019,.36,0],.014,brass,.011,7)
    })
    // The wheel mounts are locked into four split yokes. Red telltales
    // sit under each brow with interrupted yellow no-step stripes.
    place(O,[0,.788,0],1,()=>{
     escortLathe([[.907,.294,coal],[.929,.417,ash],[1.064,.444,iron],
      [1.188,.314,steel],[1.246,.124,iron],[1.258,-.111,coal],
      [1.211,-.259,iron],[1.073,-.311,steel],[1.039,-.198,iron],[.907,.294]],
      4,-.101,.101,0,true)
     for(const z of [-.056,.056]){
      rod([1.112,.334,z],[1.147,.379,z],.033,coal,.028,8)
      rod([1.146,.378,z],[1.158,.389,z],.018,brass,.018,7)
     }
     const slot=[[1.264,-.151,.062],[1.264,-.151,-.062],[1.254,.074,-.062],[1.254,.074,.062]]
     slab(slot,black,.021,.06)
     for(let j=0;j<3;j++)face(patch(slot,.139,.09+.289*j,.847,.217+.289*j,.024),j===2?hotRed:steel)
    })
    for(let j=0;j<6;j++){
     const a=-.581+j*.101
     escortLathe([[1.047,.339,j%2?iron:yellow],[.985,.361]],3,a,a+.065,-.592)
    }
    // Louver plates cover the actuator between the outer shells.
    for(let k=0;k<4;k++)place(O,[0,.715+.053*k,0],1,()=>{
     rod([1.089,-.178,-.06],[1.112,.197,.056],.026,k%2?steel:brass,.035,5)
    })
    escortLathe([[.797,.154,hotRed],[.797,.183]],12,-span*.43,span*.38)
    escortLathe([[.806,-.116,brass],[.81,-.149]],12,-span*.475,span*.467)
    escortLathe([[.856,-.296,flareRed],[.912,-.345]],11,-span*.426,span*.436)
   })
   for(let j=0;j<11;j++)place(O,[0,j*TAU/11,0],1,()=>{
    const vanes=[[.182,-.17,-.028],[.739,-.232,-.191],[.825,-.201,-.104],[.192,-.168,.032]]
    slab(vanes,j%2?iron:steel,.023,.065)
    rod([.399,-.171,-.081],[.825,-.202,-.179],.014,brass,.021,6)
   })
  }else{
   for(let k=0;k<4;k++)place(O,[0,k*PI/2+.785,0],1,()=>{
    escortLathe([[.925,.302,ash],[1.001,.406,coal],[1.231,.226,iron],[1.237,-.174,steel],[1.103,-.243]],1,-.123,.123)
    escortLathe([[1.193,.061,hotRed],[1.205,.087]],3,.198,1.228)
   })
   escortLathe([[.793,.132,hotRed],[.794,.192]],n)
  }
  joint('spin',O,()=>{
   const blades=D?17:9
   for(let i=0;i<blades;i++)place(O,[0,i*TAU/blades,0],1,()=>{
    if(!D){face([[.154,.04,-.048],[.744,.03,-.211],[.753,-.025,.091],[.188,.075,.062]],steel);return}
    const segments=6
    let before
    for(let j=0;j<=segments;j++){
     const u=j/segments, r=.17+.576*u, camber=.193*u*u-.09*u
     const q=[[-.089,.03],[0,.062],[.107,-.02],[.039,-.051]].map(([w,h])=>
      [r,h+.037*(1-u),w*(.55+.47*u)-camber])
     if(before){
      seal(before,q,j===6?brass:i%4?iron:steel,false)
      face([before[0],q[0],q[1],before[1]].map(a=>plus(a,[0,.003,0])),j===6?gold:steel)
     }
     before=q
    }
   })
   rod([0,-.262,0],[0,.067,0],.206,iron,.261,D?28:7)
   rod([0,.049,0],[0,.214,0],.248,steel,.148,D?28:7)
   rod([0,.214,0],[0,.254,0],.148,hotRed,.097,D?28:6)
   if(D){
    escortLathe([[.252,.038,coal],[.269,.053,brass],[.267,.081,iron],[.239,.095]],32)
    rod([0,.253,0],[0,.343,0],.107,iron,.051,22)
    rod([0,-.266,0],[0,-.349,0],.193,brass,.14,22)
    rod([0,-.344,0],[0,-.352,0],.118,flareRed,.117,20)
   }
  })
  // Split thrust vanes sit outside the rotor disk and toe out below it.
  for(let i=0;i<(D?12:4);i++)place(O,[0,i*TAU/(D?12:4),0],1,()=>{
   if(D){
    const q=[[.916,-.247,.22],[.934,-.251,-.22],[1.007,-.571,-.102],[1.007,-.513,.148]]
    slab(q,i%3?iron:ash,-.039,.064)
    face(patch(q,.2,.62,.79,.747,.003),i%3?steel:hotRed)
   }else face([[.94,-.211,.28],[.94,-.211,-.28],[1.007,-.524,-.144],[1.007,-.473,.152]],steel)
  })
 })
}

// Radii are revolved in the local XZ plane. An axial rake lets the
// armored sectors slide across each other without radial seams.
function escortLathe(profile,n,start=0,end=TAU,rake=0,cap=false){
 let previous
 for(let j=0;j<=n;j++){
  const theta=start+(end-start)*j/n
  const row=profile.map(([r,h])=>[r*Math.cos(theta+h*rake),h,-r*Math.sin(theta+h*rake)])
  if(previous)for(let k=1;k<profile.length;k++){
   face([previous[k-1],row[k-1],row[k],previous[k]],profile[k-1][2])
  }
  if(cap&&j===0)face(row.slice(0,-1).reverse(),iron)
  if(cap&&j===n)face(row.slice(0,-1),iron)
  previous=row
 }
}

// Swept diamond sections. Rake and roll move the knife edge independently
// of the central spine. Each ring narrows to its own keel and shoulder.
function escortBlade(frames,paint,depth=.029,mark=true){
 const ring=frames.map(([z,x,y,w,h,rake=0,roll=0,camber=0])=>
  [[camber,1],[.63,.734],[1,.093],[.751,-.529],[-camber,-.88],
   [-.751,-.529],[-1,.093],[-.63,.734]].map(([u,b])=>[x+w*u,y+h*b+roll*u,z+rake*Math.abs(u)]))
 face(ring[0],iron)
 face(ring.at(-1).slice().reverse(),iron)
 for(let j=1;j<ring.length;j++)for(let i=0;i<8;i++){
  const m=typeof paint==='function'?paint(i,j):Array.isArray(paint)?paint[i]:paint
  const k=(i+1)%8
  const q=[ring[j-1][i],ring[j][i],ring[j][k],ring[j-1][k]]
  if(D&&depth>0){
   face(q,coal)
   const dash=len(sub(q[1],q[0])),width=len(sub(q[3],q[0]))
   if(dash>.29&&width>.105)panel(q,m,depth,mark)
   else slab(patch(q,.011,.024,.985,.984),m,depth*.61,.043)
  }else face(q,m)
 }
 return ring
}
function escortJoin(rings,i,t=0){
 return rings.map(r=>mix(r[i],r[(i+1)%r.length],t))
}
function escortTrim(rings,i,t,r,m,from=0,end=rings.length){
 const path=escortJoin(rings,i,t).slice(from,end)
 if(!D){
  for(let j=1;j<path.length;j++){
   const rise=[0,r*1.7,0]
   face([path[j-1],path[j],plus(path[j],rise),plus(path[j-1],rise)],m)
  }
 }else pipe(path,r,m,6)
}
function escortPiston(a,b,r,casing=iron){
 rod(a,b,r*.677,edge,r*.654,D?12:5)
 rod(a,mix(a,b,.625),r,casing,r*.884,D?14:5)
 if(D){
  for(const [t,l,rr,col] of [[.014,.082,1.193,coal],[.149,.035,1.081,steel],[.52,.079,1.072,brass],
   [.603,.019,.943,black],[.83,.044,.823,steel],[.923,.077,.991,iron]]){
   rod(mix(a,b,t),mix(a,b,t+l),r*rr,col,r*rr*.934,12)
  }
 }
}
function escortBearing(x,y,z,r){
 rod([x-r*.62,y,z],[x+r*.39,y,z],r,iron,r*.943,D?24:7)
 rod([x+r*.37,y,z],[x+r*.47,y,z],r*.677,D?steel:gold,r*.57,D?20:7)
 if(!D)return
 place([x+r*.435,y,z],[0,0,-PI/2],r,()=>{
  escortLathe([[.4,0,iron],[.48,.062,brass],[.62,.069,coal],[.73,.041,steel],[.764,-.122]],28)
  escortLathe([[.29,.058,flareRed],[.373,.058]],26)
  rod([0,0,0],[0,.139,0],.265,steel,.217,8)
  for(let i=0;i<6;i++)place(O,[0,i*TAU/6,0],1,()=>{
   rod([.561,.023,0],[.561,.093,0],.056,ash,.047,6)
  })
 })
}
function escortFace(q,color,thick,inner=iron){
 const border=slab(q,inner,thick,.049)
 return D?panel(border,color,thick*.23,true):slab(border,color,thick*.24,.045)
}
function escortCluster(x,y,z,size){
 // The revolver housing rides on independent trunnions. Its six bores
 // surround a central tie rod with three removable retaining collars.
 place([x,y,z],O,size,()=>{
  rod([0,0,-.493],[0,0,.113],.294,iron,.268,D?28:7)
  rod([0,0,.101],[0,0,.212],.285,steel,.227,D?22:7)
  joint('recoil',[0,0,.089],()=>{
   if(!D){
    rod([0,0,.171],[0,0,1.217],.181,coal,.163,8)
    rod([0,0,1.041],[0,0,1.218],.219,steel,.206,8)
    rod([0,0,1.214],[0,0,1.233],.163,black,.163,8)
    for(let j=0;j<6;j++)place(O,[0,0,j*PI/3],1,()=>{
     face(loop([0,.111,1.237],Z,.059,5),steel)
     face(loop([0,.111,1.241],Z,.036,5),black)
    })
    return
   }
   rod([0,0,.139],[0,0,1.193],.075,black,.047,12)
   for(let i=0;i<6;i++)place(O,[0,0,i*PI/3],1,()=>{
    rod([0,.139,.097],[0,.139,1.237],.064,iron,.056,12)
    rod([0,.139,.144],[0,.139,.427],.071,steel,.067,12)
    rod([0,.139,.921],[0,.139,1.177],.063,steel,.059,12)
    hoop([0,.139,1.229],[0,.139,1.276],.061,.062,.676,edge,12)
    rod([0,.139,1.236],[0,.139,1.247],.046,black,.041,12)
   })
   for(const t of [.321,.742,1.097]){
    hoop([0,0,t],[0,0,t+.103],.232,.221,.817,steel,24)
    hoop([0,0,t+.041],[0,0,t+.078],.238,.237,.93,t===.742?brass:coal,24)
    for(let i=0;i<6;i++)place(O,[0,0,(i+.5)*PI/3],1,()=>{
     rod([0,.218,t+.024],[0,.249,t+.027],.028,edge,.023,6)
    })
   }
   hoop([0,0,.196],[0,0,.293],.293,.248,.693,coal,24)
  })
 })
}
function escortMagazine(x,y,z,scale=1){
 place([x,y,z],O,scale,()=>{
  // Chamfered blast shield with individual sleeved launch cells.
  hull([[-1.018,0,-.077,.23,.168,.63],[-.707,0,.018,.384,.361,.48],
   [-.021,0,.004,.416,.363,.45],[.172,0,-.031,.369,.321,.4]],
   coal,(i,j)=>i===4?iron:i===0&&j===1?red:i===2?steel:ash,.022)
  if(!D){
   rod([0,0,.173],[0,0,.193],.25,black,.25,7)
   for(let j=0;j<7;j++){
    const a=j*PI/3,r=j===6?0:.181,x=r*Math.cos(a),y=r*Math.sin(a)-.021
    face(loop([x,y,.198],Z,.076,6),steel)
    face(loop([x,y,.201],Z,.046,5),j===6?hotRed:brass)
   }
   return
  }
  for(let j=0;j<7;j++){
   const a=j*PI/3,t=j===6?0:.178,p=t*Math.cos(a),q=t*Math.sin(a)-.03
   hoop([p,q,.169],[p,q,.261],.094,.099,.78,iron,12)
   rod([p,q,.178],[p,q,.204],.072,black,.074,12)
   rod([p,q,.201],[p,q,.244],.056,brass,.036,10)
   rod([p,q,.243],[p,q,.263],.038,j===6?hotRed:ash,.013,10)
  }
  for(let k=0;k<5;k++){
   const z=-.598+k*.11
   rod([.398,.131,z],[.403,-.12,z+.056],.027,iron,.035,6)
  }
  const q=[[-.191,.381,-.602],[-.211,.39,-.113],[.213,.39,-.113],[.189,.381,-.602]]
  stripes(q,5)
 })
}
function liftgate(){
 // A shallow armored saddle bridges the winch frames. The keel is recessed
 // under the flight deck to preserve the pod's full release envelope.
 escortBlade([
  [-3.229,0,1.30,.683,.354],[-2.44,0,1.337,1.272,.557,-.172],
  [-1.263,0,1.367,1.512,.638,-.219],[.492,0,1.373,1.496,.651,-.206],
  [1.661,0,1.376,1.446,.642,-.222],[2.529,0,1.39,1.193,.604,-.257],
  [3.17,0,1.352,.86,.411,-.122]
 ],(i,j)=>i===2||i===5?iron:i===3||i===4?steel:j===1?red:j===2?ash:tungsten,.049)
 // Interlocking dorsal armor and exposed longitudinal cooling slots.
 hull([[-2.993,0,1.686,.403,.167,.54],[-2.221,0,1.864,.577,.309,.49],
  [-.623,0,1.995,.721,.391,.63],[.727,0,1.99,.74,.429,.51],
  [1.586,0,1.858,.806,.326,.42]],iron,(i,j)=>i===0?steel:i===2||i===6?coal:ash,.029)
 hull([[1.107,0,1.683,1.03,.561,.51],[2.16,0,1.569,1.201,.63,.486],
  [2.879,0,1.541,1.12,.493,.49],[3.488,0,1.477,.833,.391,.46]],black,
  (i,j)=>i===2||i===6?shade:i===4?iron:coal,.021)
 escortBlade([
  [.381,0,2.083,.613,.251,-.153],[1.324,0,2.065,1.091,.36,-.319],
  [2.128,0,2.028,1.297,.335,-.319],[2.913,0,1.946,1.217,.282,-.327],
  [3.672,0,1.828,.909,.196,-.32]
 ],[pewter,tungsten,ash,iron,iron,ash,tungsten,pewter],.042)
 hull([[1.753,0,1.054,.833,.246,.32],[2.608,0,1.01,1.111,.349,.53],
  [3.369,0,1.126,.763,.23,.54],[3.594,0,1.137,.456,.116,.47]],coal,
  (i,j)=>i===4?steel:j===2?ash:iron,.023)
 if(!D){
  for(let j=0;j<8;j++){
   const z=-2.004+.284*j,y=Math.min(2.216+.038*j,2.456)
   const q=[[-.399,y-.051,z],[-.429,y+.059,z+.194],[.429,y+.059,z+.194],[.399,y-.051,z]]
   slab(q,j===7?red:coal,.021)
  }
 }
 if(D){
  // Recesses run perpendicular to the central spine, a reinforced brow
  // runs above the optical slit. The center block houses a rangefinder.
  for(let j=0;j<9;j++){
   const z=-2.521+j*.267,y=2.129+.178*(z+2.52)
   const h=Math.min(y,2.451)
   const q=[[-.399,h-.119,z],[-.429,h+.011,z+.204],[.429,h+.011,z+.204],[.399,h-.119,z]]
   const rib=slab(q,j===8?red:iron,.054,.073)
   face(patch(rib,.638,.106,.742,.894,.003),steel)
  }
  vent(0,1.119,3.591,.477,.177,4)
  for(let k=0;k<3;k++)rod([-.085+k*.085,1.842,3.677],[-.085+k*.085,1.842,3.706],.036,k===1?hotRed:coal,.029,10)
 }
 both(()=>{
  const cheek=escortBlade([
   [.762,.971,1.453,.327,.339,-.146],[1.491,1.193,1.457,.475,.449,-.152,-.031],
   [2.278,1.206,1.391,.447,.426,-.191,.074],[2.919,1.148,1.253,.372,.358,-.13,.049],
   [3.19,1.12,1.169,.314,.286,-.109]
  ],(i,j)=>i<2?j===2?red:tungsten:i===2?ash:i===6?coal:steel,.026)
  const forehead=[
   [.031,1.826,3.708],[.791,1.819,3.496],[1.081,2.097,2.487],[.209,2.319,2.437]
  ]
  const q=[[.064,1.391,3.553],[.748,1.431,3.511],[.876,1.669,3.534],[.077,1.616,3.61]]
  seal(q.map(a=>plus(a,[0,0,-.337])),q,iron)
  const socket=slab(q,coal,.092,.047)
  const inset=slab(patch(socket,.029,.11,.958,.924),shade,.037,.04)
  face(patch(inset,.082,.306,.917,.766,.004),hotRed)
  if(D){
   for(let i=0;i<3;i++){
    const a=.267+.214*i
    slab(patch(inset,a,.201,a+.036,.834,.011),iron,.013)
   }
   face(patch(inset,.099,.517,.896,.677,.008),furnace)
   seal(forehead.map(a=>plus(a,[0,-.099,-.101])),forehead,iron)
   const ridge=escortFace(forehead,tungsten,.082)
   const slit=slab(patch(ridge,.361,.349,.749,.911),coal,.017)
   for(let i=0;i<6;i++)slab(patch(slit,.071,.039+.157*i,.931,.141+.157*i),steel,.023)
   escortBearing(1.486,1.346,2.654,.221)
   escortPiston([1.397,1.146,2.056],[1.454,1.033,3.023],.086,iron)
   const ledge=escortBlade([
    [1.994,1.187,1.929,.233,.19,-.077],[2.643,1.083,1.747,.291,.171,-.119],
    [3.274,.911,1.622,.188,.187,-.113],[3.513,.702,1.706,.152,.092,-.134]
   ],[pewter,tungsten,ash,steel,iron,steel,ash,pewter],.021)
   escortTrim(ledge,2,.31,.024,brass)
   escortTrim(cheek,0,.19,.022,iron,1)
   for(let i=0;i<4;i++){
    const a=.146*i
    rod([1.482,1.48,1.862+a],[1.467,1.739,2.051+a],.029,steel,.032,6)
   }
   const side=[.583,2.157,-2.014],end=[.66,2.272,.782]
   escortPiston(side,end,.086,coal)
   pipe([[.882,1.928,-2.081],[.931,2.063,-1.623],[.893,2.113,.671],[.736,2.088,1.102]],.054,brass)
  }
  if(!D){
   slab(forehead,ash,.068)
   for(let i=0;i<3;i++)face(patch(inset,.237+.237*i,.199,.296+.236*i,.814,.016),black)
  }
  escortCluster(1.12,1.13,3.123,1.065)
  escortMagazine(1.589,1.931,1.808,1.146)

  if(!D){
   rod([.71,1.31,-3.538],[.71,1.31,-2.431],.424,iron,.459,7)
   rod([.71,1.31,-3.545],[.71,1.31,-3.523],.311,hotRed,.308,7)
  }
  // Two swept hoist yokes. The rotor lip is buried in the fork of each
  // shoulder rather than mounted on an isolated shaft above the wing.
  for(let sign of [-1,1]){
   const fore=sign===1,X=fore?3.98:3.385,Z0=fore?1.718:-2.068,H=fore?1.732:2.176
   liftFan(X,H,Z0)
   place([0,0,Z0],[0,PI/2,0],1,()=>{
    const dz=fore?.778:-.794
    const arm=escortBlade([
      [.595,dz,1.258,.666,.399,-.118],
      [1.271,dz*.783,1.387,.744,.499,-.184,.173*sign],
      [1.875,dz*.436,1.577,.497,.343,-.168,.1*sign],
      [X-1.453,.071*sign,H-.119,.434,.234,-.166],
      [X-1.026,.004,H-.041,.578,.164,-.088]
    ],(i,j)=>i===2||i===5?coal:i===4||i===3?iron:j===2?red:tungsten,.025)
    escortTrim(arm,2,0,.034,flareRed,1)
    if(D){
     for(const f of [-1,1]){
      const a=[dz*.842+f*.31,1.098,1.073],b=[f*.289,H-.285,X-.969]
      escortPiston(a,b,.121,iron)
      const c=plus(a,[f*.106,.066,0]),d=plus(b,[f*.164,.021,0])
      escortPiston(d,c,.056,brass)
      const tine=escortBlade([
       [X-1.884,.13*sign+f*.16,H-.218,.144,.136],
       [X-1.357,f*.414,H-.104,.182,.215,-.078],
       [X-.867,f*.814,H-.051,.125,.149,-.083],
       [X-.453,f*1.103,H+.021,.016,.039]
      ],(i,j)=>j===1?steel:i===2?red:tungsten,.012,false)
      escortTrim(tine,2,.27,.021,steel,1)
     }
     const pad=escortBlade([
      [1.107,dz*.82,1.838,.214,.091],[1.492,dz*.74,1.902,.381,.139,-.139],
      [X-1.271,.154*sign,H+.043,.289,.122,-.121],
      [X-1.001,0,H+.053,.104,.039]
     ],[paleIron,pewter,ash,iron,iron,ash,pewter,tungsten],.013)
     for(let j=0;j<5;j++){
      const q=[pad[1][0],pad[2][0],pad[2][1],pad[1][1]]
      slab(patch(q,.119+.116*j,.142,.202+.116*j,.847,.023),j===0?red:iron,.012)
     }
    }
   })
   // Telescopic pod locks. The exposed collars and hoses are seated at
   // the axes of the upper and lower trunnions.
   const z=sign*1.537
   const upper=[1.051,1.291,z*.675],lower=[1.386,-.019,z]
   escortPiston(upper,lower,.191)
   escortBearing(1.502,-.038,z,.243)
   if(!D){
    escortBlade([[z-.257,1.412,-.393,.173,.283],[z,1.445,-.203,.292,.333],[z+.241,1.407,-.341,.162,.228]],iron,0)
    rod(plus(upper,[.132,0,.138]),plus(lower,[.174,-.013,.156]),.059,brass,.048,5)
   }
   if(D){
    escortBearing(1.329,1.101,z*.724,.216)
    const lockA=plus(upper,[.341,-.249,0]),lockB=plus(lower,[.342,.18,-.078*sign])
    const lock=[plus(lockA,[0,-.008,-.179]),plus(lockA,[0,-.008,.172]),
     plus(lockB,[0,-.015,.149]),plus(lockB,[0,-.015,-.16])]
    const shield=escortFace(lock,ash,.093)
    const guide=slab(patch(shield,.317,.159,.771,.849),iron,.032)
    stripes(patch(guide,.091,.109,.93,.917,.004),3)
    for(let i=0;i<3;i++){
     const a=mix(lockA,lockB,.205+i*.259)
     rod(plus(a,[.072,0,-.128]),plus(a,[.119,0,-.128]),.041,steel,.037,8)
    }
    for(const f of [-1,1]){
     const a=plus(upper,[.203,0,.237*f]),b=plus(lower,[.034,-.12,.194*f])
     escortPiston(a,b,.084,steel)
     pipe([plus(a,[.093,0,0]),plus(mix(a,b,.32),[.136,0,.151*f]),plus(b,[.14,0,.029*f])],.036,f===1?brass:black)
    }
    for(let k=0;k<3;k++){
     const loc=mix(upper,lower,.279+k*.131)
     rod(loc,plus(loc,[.193,-.023,0]),.091,iron,.112,12)
    }
   }
  }
  if(D){
   drive(.68,1.317,-3.121,.451,flareRed)
   escortBlade([[-3.584,.864,1.812,.231,.169],[-2.875,.954,1.763,.241,.221,-.183],
    [-2.006,.931,1.732,.311,.243,-.138],[-.833,.944,1.649,.231,.167,-.196]],(i,j)=>i===0?red:i===1?tungsten:iron,.018)
  }
 })
 liftCapsule()
}

function liftCapsule(){
 const ctr=-1.241
 // A continuous pressure vessel with a genuine loading aperture. Ring
 // sections change shape at the two clamps, the throat and the aft plug.
 const stations=[[-2.714,1.252,.832],[-2.093,1.615,1.166],[-1.527,1.705,1.219],
  [-.397,1.661,1.148],[.547,1.674,1.153],[1.546,1.711,1.237],[2.139,1.531,1.132],[2.622,1.339,.976]]
 const contour=[[0,1],[.611,.954],[.893,.692],[1,.131],[.881,-.639],[.635,-.947],
  [0,-1],[-.635,-.947],[-.881,-.639],[-1,.131],[-.893,.692],[-.611,.954]]
 const ribs=stations.map(([z,w,h])=>contour.map(([a,b])=>[a*w,ctr+b*h,z-(b<0?.11:0)*Math.abs(a)]))
 const inside=z=>contour.map(([a,b])=>[a*1.087,ctr+b*.827,z])
 face(ribs[0],coal)
 for(let i=0;i<12;i++){
  const j=(i+1)%12
  const q=[inside(-2.465)[i],inside(-2.465)[j],inside(2.595)[j],inside(2.595)[i]]
  face(q,i===5||i===6?coal:iron)
  const lip=[ribs.at(-1)[j],inside(2.595)[j],inside(2.595)[i],ribs.at(-1)[i]]
  face(lip,steel)
  panel(lip,i===2||i===9?red:tungsten,.069)
  for(let k=1;k<ribs.length;k++){
   const skin=[ribs[k-1][i],ribs[k][i],ribs[k][j],ribs[k-1][j]]
   const col=k===5||k===2?iron:i===3||i===8?steel:i>3&&i<8?coal:ash
   face(skin,col)
   if(D)panel(skin,col,.019,false)
  }
 }
 face(inside(-2.46).reverse(),coal)
 if(D){
  for(let j=0;j<9;j++){
   const a=inside(-2.28+.568*j),b=inside(-2.183+.568*j)
   for(let i=0;i<a.length;i++){
    const k=(i+1)%a.length
    const q=[a[i],a[k],b[k],b[i]]
    slab(q,j%2?steel:coal,.043)
    if(i===0||i===11||i===3||i===8)slab(patch(q,.28,.07,.69,.93,.045),i<=1||i===11?furnace:hotRed,.014)
   }
  }
  for(let j=0;j<7;j++)rod([-.77,ctr-.531+.171*j,-2.441],[.77,ctr-.531+.171*j,-2.441],.046,steel,.046,6)
 }
 // Thin paired pressure shields overlap the side conduits. Dark gaps
 // expose the copper feed lines and load-bearing central spine.
 both(()=>{
  const cage=escortBlade([
    [-2.927,.967,-1.05,.133,.211,-.116],[-2.487,1.303,-.898,.316,.586,-.121],
    [-1.809,1.426,-.81,.414,.691,-.233],[-1.109,1.44,-.744,.411,.665,-.183],
    [.116,1.463,-.865,.374,.521,-.241],[1.199,1.442,-.808,.412,.614,-.19],
    [1.915,1.389,-.821,.389,.639,-.217],[2.637,1.247,-.883,.167,.351,-.113],
    [2.878,1.152,-.992,.026,.091]
  ],(i,j)=>i===3||i===4?iron:j===2||j===7?red:i===1||i===6?paleIron:tungsten,.022)
  const lower=escortBlade([
    [-2.804,.803,-1.692,.109,.078],[-2.229,1.32,-1.667,.291,.36,-.178],
    [-1.437,1.417,-1.716,.331,.432,-.148],
    [.076,1.452,-1.685,.358,.365,-.162],[.982,1.354,-1.781,.327,.414,-.231],
    [1.694,1.319,-1.78,.321,.377,-.118],[2.516,1.198,-1.752,.211,.322,-.106],
    [2.802,.976,-1.992,.056,.071]
  ],(i,j)=>i>=3&&i<=5?coal:j===5?red:i===1?tungsten:ash,.023)
  escortTrim(lower,0,.66,.026,hotRed,1,7)
  escortTrim(cage,3,.138,.029,brass,1,8)
  if(!D){
   for(let j=1;j<7;j++){
    const u=cage[j][2],w=cage[j+1][2]
    for(let k=0;k<4;k++){
     const a=mix(u,w,(k+.033)/4),b=mix(u,w,(k+.716)/4)
     face([a,b,plus(b,[.061,-.297,-.08]),plus(a,[.061,-.297,-.08])],iron)
    }
   }
   for(let j=0;j<6;j++){
    const q=[[.984,-1.606,-1.971+j*.741],[.984,-1.617,-1.854+j*.741],
     [1.053,-1.277,-1.854+j*.741],[1.053,-1.277,-1.971+j*.741]]
    face(q,hotRed)
   }
   rod([1.221,-1.299,2.571],[1.221,-1.299,2.703],.105,iron,.118,6)
   face(loop([1.221,-1.299,2.704],Z,.073,6),hotRed)
  }
  // Ribbed hatch jaws, hydraulic hooks and deployable sole rails.
  if(D){
   for(let j=1;j<7;j++){
    const u=cage[j][2],w=cage[j+1][2]
    const a=plus(u,[.039,-.123,0]),b=plus(w,[.039,-.123,0])
    const n=Math.max(2,Math.floor(len(sub(a,b))/.156))
    for(let k=0;k<n;k++){
     const h=mix(a,b,(k+.166)/n),q=mix(a,b,(k+.812)/n)
     const fall=[.036,-.177,-.058]
     slab([h,q,plus(q,fall),plus(h,fall)],j===5&&k<2?gold:iron,.027)
    }
   }
   // Raised sill box and vertical lugs shelter the quick-release banks.
   for(const j of [2,4,6]){
    const q=[cage[j][0],cage[j+1][0],cage[j+1][1],cage[j][1]]
    const panel=slab(patch(q,.188,.11,.923,.874,.041),iron,.038,.092)
    const bottom=slab(patch(panel,.083,.107,.93,.861),black,.023,.123)
    for(let k=0;k<5;k++){
     const clip=slab(patch(bottom,.038+k*.183,.086,.186+k*.182,.94),k===4&&j===4?red:steel,.039)
     face(patch(clip,.19,.161,.81,.49,.003),j===6&&k>2?hotRed:iron)
    }
   }
   rod([1.689,-1.334,-1.956],[1.693,-1.287,1.867],.076,black,.081,10)
   rod([1.763,-1.287,-1.911],[1.783,-1.229,1.894],.027,brass,.029)
   for(let sign of [-1,1]){
    const z=sign*1.503
    escortBlade([[z-.223,1.491,-.279,.233,.311],[z-.068,1.533,-.334,.348,.473],
     [z+.196,1.49,-.319,.293,.409],[z+.381,1.468,-.389,.156,.237]],iron,.024)
    for(let t of [-.072,.074])escortPiston([1.761,-.433,z+t],[1.884,-1.01,z+t-.198],.073,coal)
    escortBearing(1.873,-.895,z-.192,.107)
    const skid=escortBlade([
     [z-.639,1.004,-2.219,.061,.057],[z-.36,1.063,-2.341,.154,.178,-.095],
     [z+.298,1.113,-2.342,.138,.146],[z+.546,1.109,-2.301,.082,.031]
    ],steel,.011)
    escortTrim(skid,4,0,.054,black)
   }
   escortBlade([[2.338,1.226,-1.295,.224,.373],[2.607,1.228,-1.326,.201,.357],
    [2.892,1.173,-1.269,.081,.221]],coal,.017)
   rod([1.181,-1.171,2.871],[1.166,-1.187,2.916],.093,steel,.075,20)
   rod([1.166,-1.187,2.914],[1.166,-1.187,2.94],.064,hotRed,.061,18)
   for(let j=0;j<4;j++){
    const y=-1.281-j*.061
    rod([1.114,y,2.874],[1.244,y,2.844],.014,edge,.021,5)
   }
  }
 })
 // Rear plug doors have reinforced stiles, exterior latches and a
 // baffled exhaust plenum. The launch ramp on the other side stays open.
 place([0,ctr,-2.666],[0,PI,0],1,()=>{
  hull([[-.141,0,0,1.194,.848,.531],[.159,0,.011,1.071,.779,.441]],coal)
  both(()=>{
   const door=[[.039,-.689,.17],[.773,-.633,.17],[.996,-.286,.17],[.989,.296,.17],[.718,.64,.17],[.039,.682,.17]]
   slab(door,ash,.079,.103)
   if(!D)return
   rod([.087,-.621,.255],[.087,.61,.255],.043,iron,.037)
   escortPiston([.765,-.451,.255],[.781,.495,.255],.049,steel)
   for(let i=0;i<6;i++){
    const y=-.449+i*.156
    const q=[[.171,y,.251],[.636,y,.251],[.69,y+.117,.251],[.216,y+.117,.251]]
    const panel=slab(q,iron,.05,.081)
    face(patch(panel,.079,.451,.857,.679,.004),i===5?hotRed:steel)
   }
   for(let y of [-.398,.329]){
    const q=[[.878,y,.193],[1.109,y-.054,.193],[1.149,y+.032,.193],[.913,y+.162,.193]]
    slab(q,iron,.092)
    rod([.988,y+.031,.211],[.988,y+.031,.313],.058,brass,.046,7)
   }
   const keel=escortBlade([[-4.73,.602,-1.197,.17,.038],[-3.494,.619,-1.174,.231,.09],
    [-1.521,.639,-1.174,.209,.114],[-.391,.64,-1.11,.201,.091]],iron,.012)
   escortTrim(keel,3,.69,.028,steel)
  })
 })
 // Lowered ramp and hinge line. The two outside treadways take the
 // transport loads, while narrow light strips guide the docking pilot.
 place([0,-2.047,2.533],[.263,0,0],1,()=>{
  const q=[[-.791,0,0],[-1.031,0,1.726],[1.031,0,1.726],[.791,0,0]]
  slab(q,iron,-.129,.052)
  if(!D){
   for(let i=0;i<10;i++)face(patch(q,i*.099,.03,i*.099+.064,.971,.006),steel)
   for(let t of [.012,.927])face(patch(q,.031,t,.931,t+.057,.009),gold)
  }
  both(()=>{
   const runner=escortBlade([[-.096,.811,.027,.061,.084],[.891,.911,.016,.078,.067],
    [1.744,1.047,-.043,.074,.081]],ash,.016,false)
   escortTrim(runner,0,0,.022,gold)
   rod([.667,0,0],[.929,0,0],.109,steel,.107,D?16:5)
   if(D){
    for(let i=0;i<15;i++){
     const t=i/15
     const tread=slab(patch(q,t,.025,t+.06,.49,.004),i%2?steel:iron,.021,.037)
     face(patch(tread,.18,.13,.842,.188,.002),i%4?brass:hotRed)
     face(patch(tread,.09,.719,.495,.751,.003),coal)
    }
    // High-contrast hazard edge and a recessed center runner.
    const lane=slab(patch(q,.021,.011,.991,.104,.044),coal,.024,.081)
    stripes(patch(lane,.011,.126,.989,.858,.005),11)
    escortPiston([1.053,.576,.039],[1.011,.047,1.109],.036,brass)
    rod([.044,.007,.049],[.044,.022,1.616],.016,steel)
   }
  })
 })
}

function rail(a,b,h=.099,n=5){
 if(!D)return
 rod(plus(a,[0,h,0]),plus(b,[0,h,0]),.011,brass,.011,5)
 for(let j=0;j<=n;j++){
  const q=mix(a,b,j/n)
  rod(q,plus(q,[0,h,0]),.014,steel,.014,5)
 }
}

function antenna(x,y,z,k=1){
 place([x,y,z],O,k,()=>{
  rod(O,[0,.733,0],.06,iron,.041)
  rod([0,.691,0],[0,1.751,0],.027,steel,.011)
  if(D){
   for(let t of [.19,.345,.591])rod([0,t,0],[0,t+.061,0],.084,t===.345?brass:steel)
   rod([0,1.717,0],[0,1.756,0],.018,furnace)
  }
 })
}

function lanyard(){
 // Picket frigate. The ram, sloping citadel and the ventral intercept
 // keels lock around a common armored magazine and its thermal spine.
 hull([
   [-4.72,0,.032,.911,.612,.56],[-3.427,0,.019,1.331,.945,.44],
   [-2.205,0,-.021,1.561,1.176,.49],[-.705,0,-.037,1.704,1.217,.46],
   [1.216,0,.033,1.598,1.154,.41],[2.899,0,.098,1.476,1.042,.47],
   [4.389,0,.194,1.335,.736,.54],[5.687,0,.139,.825,.413,.47]
 ],coal,(i,j)=>i===2||i===6?black:i===4?iron:j===6?ash:steel,.032)
 escortBlade([
   [-1.326,0,.611,1.181,.677,-.247],[.223,0,.582,1.699,.739,-.341],
   [1.739,0,.604,1.871,.656,-.507],[3.247,0,.624,1.749,.577,-.461],
   [4.708,0,.692,1.348,.417,-.435],[5.912,0,.617,.827,.291,-.258],
   [6.457,0,.591,.413,.166,-.174]
 ],(i,j)=>i===0||i===7?j>4?tungsten:ash:i===1||i===6?j===3?ash:tungsten:i===2||i===5?iron:coal,.038)
 escortBlade([
   [-2.302,0,-.657,.881,.609,-.229],[-1.198,0,-.806,1.172,.727,-.345],
   [.215,0,-.753,1.297,.651,-.184],[1.852,0,-.637,1.542,.584,-.233],
   [3.105,0,-.46,1.436,.542,-.291],[4.597,0,-.278,1.214,.412,-.408],
   [5.772,0,-.073,.749,.283,-.268],[6.189,0,.026,.297,.113,-.146]
 ],(i,j)=>i===0||i===7?black:i===1||i===6?iron:j===3?red:ash,.041)
 hull([[4.118,0,.27,1.134,.279,.44],[5.67,0,.301,.945,.306,.5],[6.272,0,.317,.421,.171,.39]],black)
 // A low central casemate carries guns in superfiring pairs above the jaws.
 lanyardTurret(0,1.036,3.972,.922,3)
 hull([[.397,0,1.197,1.023,.378,.38],[1.056,0,1.236,1.086,.362,.51],
  [1.859,0,1.197,.928,.316,.53],[2.918,0,1.106,.734,.188,.46]],coal,(i,j)=>i===2||i===6?iron:ash)
 lanyardTurret(0,1.518,1.91,1.087,2)
 both(()=>{
  // Bow apertures are recessed into the stepped ram,
  // above a row of bevelled countermeasure ejectors in the lower beak.
  const optic=[
    [.034,.187,6.326],[.644,.221,6.027],[.779,.503,6.041],[.029,.444,6.351]
  ]
  lanyardSlot(optic,5)
  const cheek=escortBlade([
    [.514,1.297,.438,.481,.449,-.19],[1.509,1.528,.484,.494,.501,-.31],
    [2.313,1.522,.48,.497,.487,-.327],[3.584,1.294,.478,.463,.404,-.364],
    [4.617,1.073,.435,.396,.291,-.334],[5.586,.768,.437,.237,.19,-.162],
    [6.016,.581,.428,.146,.149,-.142]
  ],(i,j)=>i===0?j===2?red:tungsten:i===1?j===2?red:ash:i===2?steel:coal,.029)
  const belt=escortBlade([
    [-3.337,1.124,-.338,.397,.522],[-2.281,1.299,-.382,.542,.552,-.21],
    [-1.11,1.472,-.414,.464,.634,-.202],[.354,1.485,-.291,.469,.512,-.311],
    [1.621,1.437,-.312,.459,.497,-.259],[2.873,1.25,-.289,.386,.409,-.227],
    [3.968,1.071,-.293,.317,.317,-.221],[5.251,.838,-.232,.197,.174,-.126]
  ],(i,j)=>i===1||i===2?j===1||j===2?red:ash:i===0?iron:i===3?steel:coal,.035)
  escortTrim(cheek,2,.479,.029,hotRed,2)
  escortTrim(belt,0,0,.028,brass,2,7)
  if(!D){
   lanyardSlot([[.914,-.264,5.311],[1.331,-.312,4.171],[1.376,.09,4.189],[.959,.088,5.356]],3)
   for(let j=0;j<8;j++){
    const z=-1.636+j*.461
    const a=[1.982,-.221,z],b=[1.97,.337,z+.181]
    rod(a,b,.072,iron,.084,4)
   }
  }
  if(D){
   const lower=[[.914,-.264,5.311],[1.331,-.312,4.171],[1.376,.09,4.189],[.959,.088,5.356]]
   lanyardSlot(lower,6)
   for(let j=0;j<7;j++){
    const t=j/7,z=4.836-t*1.624
    const p=[1.189+.486*t,.179,z]
    const q=plus(p,[.041,-.411,-.279])
    escortPiston(p,q,.064,j===0?red:iron)
   }
   for(const [j,g] of [[1,6],[2,8],[3,9],[4,8]]){
    const q=[cheek[j][1],cheek[j+1][1],cheek[j+1][2],cheek[j][2]]
    const plenum=slab(patch(q,.109,.199,.877,.753,.045),coal,.028,.068)
    if(j===2)stripes(patch(plenum,.048,.16,.951,.839,.005),6)
    else for(let i=0;i<g;i++){
     const t=i/g
     const fin=slab(patch(plenum,t+.002,.116,t+.51/g,.906,.006),iron,.042)
     face(patch(fin,.01,.367,.873,.511,.006),j===4&&i<3?hotRed:edge)
    }
   }
   for(let j=1;j<6;j++){
    const q=[belt[j][2],belt[j+1][2],belt[j+1][3],belt[j][3]]
    const hatch=slab(patch(q,.116,.196,.828,.853,.054),iron,.035)
    for(let k=0;k<6;k++)slab(patch(hatch,.081+k*.149,.114,.143+k*.149,.869),k===2?brass:steel,.023)
   }
   rail([.82,1.246,1.84],[.652,1.044,3.815],.082,9)
   rail([.626,1.056,3.969],[.472,.863,5.411],.081,7)
   // Independent flank feeds descend from the magazine into the
   // armored anti-air casemates, tucked behind a broadside shock bar.
   for(let k=0;k<3;k++){
    const y=.179-.087*k
    const path=[[1.564,y-.018,-3.184],[1.971,y,-1.799],[2.018,y,.137],
      [1.948,y,2.135],[1.697,y+.043,3.233]]
    pipe(path,k===1?.034:.052,k===1?brass:iron,9)
   }
   for(let j=0;j<11;j++){
    const t=j/11
    const a=[1.926+.088*Math.sin(PI*t),-.216,-1.71+3.691*t]
    const b=plus(a,[.027,.53,.146])
    escortPiston(a,b,.088,coal)
    rod(plus(a,[.089,.01,0]),plus(b,[.094,0,0]),.023,j%5?steel:brass,.029,6)
   }
  }
  // Shock raft and braided umbilical feed the two launchers.
  escortBlade([
    [-2.615,1.211,.611,.431,.127,-.142],[-1.856,1.596,.552,.582,.276,-.017],
    [-1.088,1.763,.452,.638,.244,-.137],[-.283,1.723,.473,.674,.157,-.13],
    [.36,1.636,.444,.317,.121,-.051]
  ],(i,j)=>i===0?iron:j===2?red:ash,.018,false)
  if(D){
   for(let j=0;j<3;j++){
    const y=.653+j*.14
    pipe([[1.504,y-.2,-2.521],[1.947,y,-1.979],[2.071,y,-1.811],[2.093,y-.09,-1.217]],
     .036,j===1?brass:steel,8)
   }
   escortBearing(2.247,.759,-.712,.171)
   for(let k=0;k<4;k++){
    const z=2.192+k*.528
    const x=1.523-k*.122, y=.96-k*.012
    const q=[[x-.441,y+.131,z],[x-.49,y+.123,z+.42],[x-.066,y-.009,z+.441],[x,y,z]]
    const cap=escortFace(q,k===1?red:ash,.061)
    const back=slab(patch(cap,.11,.208,.922,.83),coal,.021,.068)
    for(let m=0;m<4;m++)slab(patch(back,.057+.234*m,.118,.19+.234*m,.911),m===0&&k===1?brass:iron,.057,.094)
   }
  }
  lanyardKeel()
  lanyardReactor()
  lanyardRadiator()
  // Dual short-range racks are shielded by the side armored shoulders.
  escortMagazine(1.943,.916,-.226,1.187)
  if(D)escortMagazine(1.299,1.037,-.401,.784)
 })
 lanyardBridge()
 lanyardDrive(0,.149,-5.666,.952)
 lanyardStack()
 if(D){
  for(let j=0;j<7;j++){
   const z=-1.499+j*.368
   const q=[[-.761,-1.361,z],[.761,-1.361,z],[.673,-1.292,z+.321],[-.718,-1.292,z+.321]]
   const skid=slab(q,j===1?red:steel,.157,.083)
   const brake=slab(patch(skid,.258,.139,.75,.861),coal,.047)
   for(let k=0;k<6;k++)slab(patch(brake,.015+k*.166,.12,.117+k*.166,.889),iron,.022)
  }
 }
}

function lanyardSlot(q,count){
 const inward=mul(norm(q),-.291)
 seal(q.map(p=>plus(p,inward)),q,iron)
 const socket=slab(q,coal,.081,.044)
 if(!D){for(let j=0;j<count;j++)face(patch(socket,(j+.073)/count,.278,(j+.895)/count,.748,.004),hotRed);return}
 const glass=slab(patch(socket,.032,.171,.969,.849),shade,.039,.103)
 for(let i=0;i<count;i++){
  const cell=patch(glass,(i+.083)/count,.239,(i+.934)/count,.793,.007)
  face(cell,hotRed)
  face(patch(cell,.038,.627,.973,.867,.006),furnace)
 }
}

function lanyardTurret(x,y,z,size,count=2){
 place([x,y,z],O,size,()=>{
  // Sloped armored barbette with a visible roller path and a coaxial
  // rangefinder. Independent barrel groups recoil clear of the mantlet.
  rod([0,-.168,0],[0,.104,0],.714,iron,.63,D?28:8)
  rod([0,.098,0],[0,.185,0],.634,coal,.616,D?28:8)
  if(D){
   escortLathe([[.612,.037,steel],[.69,.067,brass],[.688,.099,black],[.626,.118]],32)
   for(let j=0;j<20;j++)place(O,[0,j*TAU/20,0],1,()=>{
    rod([.591,.138,-.064],[.621,.17,.046],.027,j%4?steel:gold,.035,6)
   })
  }
  hull([[-.822,0,.403,.39,.178,.5],[-.546,0,.492,.61,.361,.45],
   [.019,0,.511,.668,.397,.423],[.476,0,.449,.537,.294,.49],
   [.62,0,.443,.459,.233,.469]],coal,(i,j)=>i===2||i===6?iron:i===4?steel:j===0?red:ash,.026)
  escortBlade([[-.779,0,.711,.33,.118,-.079],[-.27,0,.799,.595,.179,-.136],
   [.127,0,.773,.662,.171,-.196],[.673,0,.679,.451,.073,-.176]],(i,j)=>i===0||i===7?tungsten:i===3||i===4?coal:ash,.018)
  if(D){
   for(let i=0;i<5;i++){
    const a=-.36+i*.131
    rod([a,.896,-.396],[a+.06,.921,-.104],.037,iron,.028,6)
   }
   both(()=>{
    escortBearing(.629,.497,.081,.22)
    escortPiston([.58,.336,-.407],[.643,.55,.109],.067,iron)
    rod([.408,.658,.398],[.408,.652,.66],.068,coal,.071,14)
    rod([.408,.652,.652],[.408,.652,.682],.048,hotRed,.039,12)
    rod([.422,.688,-.429],[.461,1.014,-.582],.028,iron,.014,6)
   })
  }
  joint('recoil',[0,.466,.496],()=>{
   for(let j=0;j<count;j++){
    const pos=(j-(count-1)*.5)*(count===3?.299:.408)
    place([pos,.464,.382],[-.108,0,0],1,()=>{
     rod([0,0,.04],[0,0,1.834],.126,iron,.089,D?16:6)
     rod([0,0,.075],[0,0,.708],.164,steel,.135,D?16:6)
     if(!D){
      rod([0,0,1.626],[0,0,1.963],.123,coal,.133,6)
      return
     }
     for(const [t,r,l,m] of [[.22,.18,.12,coal],[.582,.161,.096,brass],[.838,.131,.12,steel],[1.396,.119,.077,steel]]){
      rod([0,0,t],[0,0,t+l],r,m,r*.956,14)
     }
     for(let k=0;k<5;k++)place(O,[0,0,k*TAU/5],1,()=>{
      rod([0,.152,.297],[0,.119,.857],.021,coal,.018,5)
     })
     hoop([0,0,1.516],[0,0,1.783],.091,.139,.72,steel,14)
     hoop([0,0,1.776],[0,0,1.942],.141,.131,.68,ash,14)
     hoop([0,0,1.929],[0,0,1.981],.136,.127,.744,edge,14)
     rod([0,0,1.832],[0,0,1.844],.092,black,.094,14)
     for(let k=0;k<4;k++)place(O,[0,0,k*PI/2],1,()=>{
      const q=[[-.038,.14,1.819],[-.038,.133,1.907],[.038,.133,1.907],[.038,.14,1.819]]
      face(q,coal)
     })
    })
   }
  })
 })
}

function lanyardKeel(){
 place([.714,-.34,3.18],[PI/2,0,-.046],1,()=>{
  // Twin rams enclose a protected vertical sensor rack, aft-swept
  // toward the belly rather than extending in front of the main guns.
  const keel=escortBlade([
   [-.319,0,-.025,.482,1.169,.138], [.496,.074,.052,.621,1.212,-.049],
   [1.111,.106,.012,.609,.991,-.257],[1.806,.089,-.193,.537,.873,-.216],
   [2.613,.027,-.627,.415,.717,-.299],[3.162,-.064,-.902,.336,.428,-.187],
   [3.54,-.105,-1.162,.217,.251,-.261]
  ],(i,j)=>i===0||i===7?coal:i===1||i===6?j===4?red:steel:i===2?ash:iron,.032)
  const shoe=escortBlade([[.136,.261,.853,.177,.423,-.142],
   [.913,.239,.912,.319,.299,-.227],[1.689,.182,.61,.271,.297,-.12],
   [2.582,.091,.162,.253,.244,-.179],[3.318,-.026,-.46,.117,.165,-.099]],
   (i,j)=>i===1||i===2?tungsten:j===2?red:ash,.023)
  escortTrim(shoe,2,.37,.031,hotRed,1)
  if(!D)rod([-.107,-1.147,3.138],[-.105,-1.301,3.773],.061,hotRed,.021,4)
  if(D){
   escortTrim(keel,5,.3,.054,brass,1)
   for(let i=0;i<2;i++){
    const x=.167+i*.146
    pipe([[x,-.835,.359],[x,-1.137,1.278],[x-.14,-1.303,2.404],[x-.215,-1.371,3.377]],.054,i?iron:steel)
   }
   for(let j=1;j<5;j++){
    const q=[keel[j][2],keel[j+1][2],keel[j+1][3],keel[j][3]]
    const socket=slab(patch(q,.123,.151,.851,.871,.039),coal,.056,.057)
    for(let i=0;i<5;i++)slab(patch(socket,.044+i*.19,.12,.103+i*.19,.91),j===4&&i%2===0?gold:steel,.044)
   }
   const rib=[[.279,.768,.988],[.382,.311,1.416],[.295,-.026,2.623],[.109,-.433,3.112]]
   pipe(rib,.047,black)
   for(let i=0;i<7;i++){
    const t=i/7,p=mix(rib[1],rib[2],t)
    rod(p,plus(p,[.172,.043,.011]),.048,i<2?hotRed:brass,.039,8)
   }
   rod([-.107,-1.147,3.138],[-.109,-1.269,3.669],.087,steel,.069)
   rod([-.109,-1.269,3.657],[-.105,-1.301,3.773],.066,hotRed,.031)
  }
 })
}

function lanyardDrive(x,y,z,r){
 place([x,y,z],[PI/2,0,0],r,()=>{
  // Nested bell, thermal liner, throttling petals and the inner trap.
  const n=D?36:10
  escortLathe([[.83,1.806,iron],[.792,.771,coal],[.926,.164,steel],[1,-.287,iron],
   [1.007,-.624,steel],[.924,-.702,ash],[.825,-.692,black],[.66,-.393,red],[.63,.117]],n)
  rod([0,-.298,0],[0,.228,0],.709,hotRed,.678,n)
  if(!D)return
  for(const [y,a,m] of [[.24,.931,brass],[.019,1.004,iron],[-.373,1.037,steel],[-.491,1.039,coal]]){
   escortLathe([[a-.147,y+.033,m],[a,y+.037,m],[a+.019,y,steel],[a-.04,y-.089,m],[a-.169,y-.071]],n)
  }
  escortLathe([[.317,-.312,furnace],[.545,-.351,hotRed],[.59,-.419,brass],[.625,-.436]],n)
  escortLathe([[.697,-.473,flareRed],[.744,-.537,hotRed],[.774,-.554]],n)
  rod([0,-.334,0],[0,-.446,0],.312,brass,.277,n)
  rod([0,-.443,0],[0,-.551,0],.268,iron,.206,n)
  rod([0,-.548,0],[0,-.579,0],.177,furnace,.117,n)
  for(let j=0;j<16;j++)place(O,[0,j*TAU/16,0],1,()=>{
   const fin=[[.906,.323,.111],[.891,.317,-.107],[1.067,-.657,-.146],[1.062,-.79,.103]]
   slab(fin,j%4?steel:ash,.051,.109)
   const vane=[[.641,-.279,.019],[.626,-.288,-.039],[.843,-.638,-.055],[.847,-.673,.045]]
   slab(vane,coal,.017,.041)
   if(j%2===0){
    rod([.798,.926,.005],[1.049,-.147,.011],.061,iron,.083,8)
    rod([1.074,-.531,0],[1.083,-.679,0],.022,brass,.026,6)
   }
  })
 })
}

function lanyardReactor(){
 // The shaft is visible through the split housing. Two banks of pumps
 // run lengthwise under the cowl and feed the outboard drive.
 const core=[1.241,.068,-3.246]
 place(core,[PI/2,0,0],1,()=>{
  rod([0,-1.613,0],[0,1.713,0],.589,black,.721,D?28:9)
  const n=D?11:4
  for(let j=0;j<n;j++){
   const t=-1.246+j*2.717/n
   if(D)escortLathe([[.57,t,iron],[.711,t-.016,steel],[.776,t+.018,ash],
     [.765,t+.077,coal],[.709,t+.113,iron],[.601,t+.148]],28)
   else rod([0,t,0],[0,t+.147,0],.754,j%3?steel:red,.766,8)
  }
  if(D)for(let j=0;j<8;j++)place(O,[0,j*PI/4,0],1,()=>{
   rod([.681,-1.382,0],[.701,1.182,0],.074,brass,.085,8)
   rod([.721,-1.186,.038],[.739,1.166,.042],.037,j%2?hotRed:iron,.041,8)
  })
 })
 lanyardDrive(1.172,.062,-4.966,.682)
 const cover=escortBlade([
  [-5.083,1.054,.516,.416,.194,-.178],[-4.431,1.254,.693,.516,.258,-.172],
  [-3.579,1.289,.743,.634,.291,-.19],[-2.729,1.343,.743,.627,.293,-.106],
  [-1.883,1.32,.771,.714,.336,-.231],[-1.089,1.166,.705,.612,.269,-.151]
 ],(i,j)=>j===2||j===3?red:i===1?tungsten:i===2?ash:iron,.041)
 escortBlade([
  [-5.213,1.085,-.399,.293,.156,-.141],[-4.237,1.214,-.583,.532,.237,-.203],
  [-3.178,1.209,-.707,.531,.296,-.227],[-2.291,1.287,-.714,.627,.312,-.218],
  [-1.339,1.294,-.717,.543,.341,-.106],[-.141,1.229,-.637,.328,.258,-.19]
 ],(i,j)=>i===1?j===2?red:ash:iron,.041)
 escortTrim(cover,2,.14,.023,hotRed,1,5)
 if(!D)return
 for(let i=0;i<3;i++){
  const shift=i*.149
  pipe([[1.382,.414+shift,-5.053],[1.853,.233+shift,-4.424],[2.019,.194+shift,-3.523],
   [2.041,.217+shift,-2.921],[1.899,.301+shift,-2.101],[1.58,.281+shift,-1.644]],i===1?.068:.056,i===1?brass:iron,8)
 }
 for(const z of [-4.028,-2.312,-1.963]){
  escortPiston([1.747,.691,z],[1.894,-.516,z+.11],.096,iron)
  escortBearing(1.924,-.451,z+.112,.167)
 }
 // Extra armored shutters leave the center of the feed visible from
 // abeam even when fully closed over the upper thermal jacket.
 for(let j=0;j<5;j++){
  const z=-3.886+j*.311
  const q=[[1.842,.874,z],[1.911,.791,z+.278],[2.067,.49,z+.346],[2.039,.493,z+.114]]
  const flap=escortFace(q,j===0?red:ash,.059)
  face(patch(flap,.137,.734,.779,.831,.003),j===0?gold:steel)
 }
}

function lanyardRadiator(){
 // Raked vane packs sit behind the citadel. Unequal chord and rake
 // expose the reverse-side coolant headers in three-quarter views.
 for(const k of [0,1]){
  const z=-2.526-k*1.127
  place([1.18-k*.256,.671,z],[-PI/2-.339-k*.061,.176-k*.079,-.219-k*.104],k?.863:1,()=>{
   const blade=escortBlade([
    [-.237,0,.115,.328,.442,-.039],[.517,.15,.216,.327,.72,-.101],
    [1.284,.396,.278,.263,.686,-.14],
    [2.043,.575,.468,.221,.529,-.14],[2.739,.714,.816,.116,.36,-.196],
    [2.921,.686,1.004,.064,.209,-.081]
   ],(i,j)=>i===2||i===1||i===5||i===6?coal:i===0&&j===5?red:iron,.024,false)
   escortTrim(blade,0,0,.059,ash)
   escortTrim(blade,4,0,.043,brass,1)
   if(!D){
    for(let j=1;j<5;j++){
     const q=[blade[j][1],blade[j+1][1],blade[j+1][2],blade[j][2]]
     for(let t=0;t<4;t++)face(patch(q,.249*t,.036,.249*t+.111,.831,.027),steel)
    }
    return
   }
   for(let j=1;j<5;j++){
    for(const i of [1,2,5,6]){
     const q=[blade[j][i],blade[j+1][i],blade[j+1][i+1],blade[j][i+1]]
     for(let t=0;t<6;t++){
      const rib=slab(patch(q,(t+.078)/6,.044,(t+.717)/6,.996,.032),t%2?iron:steel,.037,.093)
      if(i===1&&t%4===0)face(patch(rib,.183,.074,.724,.272,.004),hotRed)
     }
    }
   }
   const hinge=[.236,.593,.297]
   escortPiston(hinge,[.557,.568,1.147],.092,iron)
   for(const i of [0,3,4])escortTrim(blade,i,.139,.022,i===3?brass:steel,1)
  })
 }
}

function lanyardBridge(){
 // Three tiers, two armored galleries and a central interception radar.
 // The tall heat-resistant casing shields the bridge from its own battery.
 place([0,.739,-.574],[-PI/2,0,0],1,()=>{
  hull([[-.134,0,0,1.13,1.302,.422],[.683,0,.012,1.204,1.166,.372],
   [1.319,0,.141,.933,.953,.491],[2.342,0,.331,.749,.84,.521],
   [3.27,0,.451,.51,.582,.417],[3.812,0,.582,.414,.393,.497],
   [4.258,0,.793,.309,.32,.63]],coal,(i,j)=>i===2||i===6?iron:j===2?ash:steel,.047)
  both(()=>{
   const buttress=escortBlade([
    [-.041,.884,.107,.472,.889,-.189],[.866,1.028,.028,.342,.854,-.118],
    [1.758,.779,.144,.318,.827,-.121],[2.623,.591,.233,.267,.616,-.273],
    [3.137,.447,.431,.193,.399,-.219]
   ],(i,j)=>j===2?red:i===1?tungsten:i===2?ash:iron,.028)
   if(!D)return
   escortTrim(buttress,3,0,.041,brass,0,4)
   escortTrim(buttress,0,0,.053,steel)
   for(let j=0;j<8;j++){
    const z=1.166+j*.176
    const a=[1.341-j*.058,-.319+.047*j,z],b=plus(a,[-.012,.632-j*.028,.08])
    rod(a,b,.057,iron,.069,6)
    rod(a,plus(a,[.032,.123,.021]),.06,j===0?hotRed:steel,.061,6)
   }
  })
 })
 // Forward control bulwark carries the third anti-air mounting.
 hull([[-1.342,0,1.963,.728,.347,.564],[-.355,0,2.11,.979,.412,.466],
   [.576,0,2.022,.771,.302,.43],[1.362,0,1.931,.613,.188,.461]],iron,(i,j)=>j===1?ash:steel,.027)
 lanyardTurret(0,2.227,.548,.789,2)
 hull([[-2.437,0,3.151,.554,.214,.417],[-1.395,0,3.252,1.023,.348,.48],
  [-.337,0,3.313,.958,.324,.427],[.412,0,3.208,.669,.268,.369]],coal,(i,j)=>i===0||i===4?ash:iron,.036)
 escortBlade([[-2.351,0,3.478,.58,.176,-.104],[-1.384,0,3.586,1.108,.214,-.183],
  [-.276,0,3.59,1.019,.231,-.196],[.601,0,3.432,.763,.151,-.243]],(i,j)=>i===2||i===5?coal:ash,.023)
 lanyardSlot([[-.569,3.133,.428],[.567,3.133,.428],[.613,3.322,.428],[-.616,3.322,.428]],9)
 both(()=>{
  const q=[[.693,3.128,.42],[1.008,3.174,-.318],[1.007,3.41,-.323],[.729,3.361,.412]]
  lanyardSlot(q,6)
  lanyardSlot([[1.017,3.174,-.326],[1.078,3.102,-1.411],[1.081,3.396,-1.397],[1.024,3.41,-.323]],9)
  if(D){

   rail([.773,3.521,.217],[1.128,3.618,-1.263],.072,11)
   escortPiston([.689,2.291,-.51],[.923,3.153,-.359],.078)
   escortPiston([.702,2.401,-1.167],[.988,3.101,-1.261],.069)
   place([.816,3.51,-1.119],O,.773,()=>antenna(0,0,0,.895))
  }
 })
 hull([[-1.951,0,4.091,.379,.319,.41],[-1.327,0,4.327,.597,.469,.41],
  [-.716,0,4.299,.473,.359,.54],[-.487,0,4.213,.33,.299,.51]],coal,
  (i,j)=>i===4?iron:j===1?ash:steel,.024)
 antenna(.164,4.741,-1.344,.881)
 antenna(-.187,4.719,-1.571,.652)
 rod([-.955,4.512,-1.034],[.955,4.512,-1.034],.077,steel,.071,D?12:5)
 if(D){
  // Bent sensor booms, rear thermal shutters and a caged
  // aperture at the crown of the fire-control mast.
  rod([0,4.748,-1.35],[0,5.198,-1.35],.298,iron,.239,18)
  rod([0,5.119,-1.35],[0,5.21,-1.35],.265,brass,.261,24)
  rod([0,5.211,-1.35],[0,5.311,-1.35],.221,steel,.166,20)
  for(let k=0;k<8;k++)place([0,4.85,-1.35],[0,k*PI/4,0],1,()=>{
   rod([.266,0,0],[.228,.269,0],.034,steel,.022,6)
   rod([.269,.061,0],[.251,.126,0],.035,k%2?hotRed:brass,.035,6)
  })
  place([0,3.15,-2.453],[0,PI,0],1,()=>{
   const door=[[-.566,-.154,0],[.566,-.154,0],[.521,.157,0],[-.484,.157,0]]
   const lip=slab(door,iron,.053)
   for(let j=0;j<9;j++){
    const rib=slab(patch(lip,(j+.104)/9,.117,(j+.717)/9,.912),steel,.059)
    face(patch(rib,.087,.492,.87,.704,.002),j===4?hotRed:coal)
   }
  })
  place([0,4.108,-1.972],[0,PI,0],1,()=>vent(0,0,0,.521,.296,5))
  for(let j=0;j<7;j++){
   const x=(j-3)*.262
   rod([x,4.502,-1.053],[x,4.682,-1.082],.023,brass,.026,6)
   rod([x,4.651,-1.127],[x,4.677,-.883],.026,iron,.016,6)
  }
  both(()=>{
   escortBearing(.546,4.309,-1.167,.192)
   for(let j=0;j<3;j++)rod([.451,4.134+j*.101,-1.726],[.479,4.197+j*.111,-.789],.043,steel,.034,6)
   const brow=[[.021,4.171,-.435],[.329,4.177,-.479],[.331,4.317,-.479],[.023,4.298,-.435]]
   lanyardSlot(brow,3)
  })
 }
}

// Armored heat exchanger tied into the centerline drive. Staggered leaves
// and plumbing remain visible in the overhead tactical silhouette.
function lanyardStack(){
 escortBlade([
   [-5.694,0,.729,.491,.301,-.167],[-5.016,0,.809,.69,.48,-.119],
   [-3.866,0,.968,.783,.439,-.159],[-2.973,0,1.066,.792,.511,-.245],
   [-1.448,0,1.113,.859,.631,-.218]
 ],(i,j)=>i===1||i===6?j===2?red:ash:i===0||i===7?coal:iron,.024)
 both(()=>{
  if(D){
   const conduit=[[.617,.843,-5.454],[.658,1.251,-4.177],[.746,1.308,-3.522],[.769,1.545,-2.206],[.856,1.773,-1.349]]
   pipe(conduit,.079,steel,8)
   pipe(conduit.map(a=>plus(a,[-.14,-.011,0])),.063,brass,8)
   for(let j=1;j<conduit.length;j++){
    const p=conduit[j]
    rod(plus(p,[-.237,.039,0]),plus(p,[.124,.071,-.081]),.051,iron,.066,8)
   }
   rod([.796,1.11,-3.163],[1.631,1.613,-3.196],.092,steel,.063,7)
   escortPiston([.653,1.314,-2.109],[1.863,1.729,-3.331],.084,iron)
  }
 })
 if(!D)return
 for(let k=0;k<12;k++){
  const z=-5.181+k*.221,y=1.257+.145*(z+5.181)
  const q=[[-.481,y-.089,z],[-.46,y+.057,z+.186],[.46,y+.057,z+.186],[.481,y-.089,z]]
  const louver=slab(q,k%3?steel:iron,.059)
  face(patch(louver,.171,.104,.26,.892,.004),k%4?coal:hotRed)
  for(let x of [.219,.784])slab(patch(louver,.17,x,.798,x+.073),ash,.041)
 }
}

function crane(x,y,z,reach,side){
 place([x,y,z],O,[side,1,1],()=>{
  rod([0,-.48,0],[0,.09,0],.13,iron,.18,D?16:6)
  const elbow=[reach*.49,.59,-.38], tip=[reach,.34,-.55]
  for(const [a,b] of [[O,elbow],[elbow,tip]]){
   rod(a,b,.103,iron,.076,D?12:5)
   rod(plus(a,[0,.083,0]),plus(b,[0,.083,0]),.073,gold,.053,D?10:4)
   if(!D)continue
   for(const s of [-1,1]){
    const p=plus(a,[0,-.143,s*.089]),q=plus(b,[0,-.11,s*.089])
    rod(p,q,.032,edge)
    rod(p,mix(p,q,.58),.051,steel)
    rod(plus(a,[0,.13,s*.063]),plus(b,[0,.12,s*.054]),.019,brass)
   }
   rod(plus(a,[0,0,-.146]),plus(a,[0,0,.146]),.155,iron,.155,16)
   rod(plus(a,[0,0,.149]),plus(a,[0,0,.17]),.112,brass,.112,16)
   rod(plus(a,[0,0,.171]),plus(a,[0,0,.19]),.058,hotRed)
  }
  if(D){
   rod(tip,plus(tip,[0,-.196,0]),.12,steel,.064)
   for(const s of [-1,1])pipe([tip,plus(tip,[.17*s,-.207,0]),plus(tip,[.081*s,-.335,0])],.032,yellow)
  }
 })
}

// Fair a spine through arbitrary sections. A quarter turn runs from the
// dorsal ridge to the starboard chine. Offsets follow the local contour.
function capFairing(rows,color=coal,power=.77,rings=32){
 const profile=z=>{
  let k=0
  while(k<rows.length-2 && z>rows[k+1][0])k++
  const a=rows[k],b=rows[k+1],p=rows[Math.max(k-1,0)],q=rows[Math.min(rows.length-1,k+2)]
  const span=b[0]-a[0], t=(z-a[0])/span, u=1-t
  return [1,2,3,4].map(i=>a[i]*u*u*(1+2*t)+b[i]*t*t*(3-2*t)+span*t*u*(u*(b[i]-p[i])/(b[0]-p[0])-t*(q[i]-a[i])/(q[0]-a[0])))
 }
 const rounded=x=>Math.sign(x)*Math.pow(Math.abs(x),power)
 const surface=(z,a,h=0)=>{
  const [x,y,w,r]=profile(z),phi=a*PI*.5
  return [x+(w+h)*rounded(Math.sin(phi)),y+(r+h)*rounded(Math.cos(phi)),z]
 }
 let prev
 const n=D?rings:8
 for(let i=0;i<rows.length;i++){
  const z=rows[i][0],cnt=i&&D?3:1
  for(let j=1;j<=cnt;j++){
   const zz=i?rows[i-1][0]+(z-rows[i-1][0])*j/cnt:z
   const ring=Array.from({length:n},(_,k)=>surface(zz,4*k/n))
   if(prev)seal(ring,prev,color,false)
   else face(ring,color)
   prev=ring
  }
 }
 face(prev.slice().reverse(),color)
 return surface
}

// An armor course has separate rake at each end. Short return faces turn
// in toward the hull at each plate boundary, keeping the seams closed.
function capCourse(s,z0,z1,a,b,h,col,r0=0,r1=r0,kind=0){
 const p=(u,v,d=0)=>s(z0+(z1-z0)*u+(r0+(r1-r0)*u)*(v-.5),a+(b-a)*v,h+d)
 const nx=D?Math.max(3,Math.ceil((z1-z0)*2.3)):Math.ceil((z1-z0)/1.79)
 const ny=D?Math.max(2,Math.ceil(Math.abs(b-a)*8)):Math.max(1,Math.ceil(Math.abs(b-a)*2))
 const quad=(u,w,v,t,d)=>[p(u,v,d),p(w,v,d),p(w,t,d),p(u,t,d)]
 for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
  const u=i/nx,w=(i+1)/nx,v=j/ny,t=(j+1)/ny
  face(quad(u,w,v,t,0),col)
  if(!D||h<.03)continue
  const returnEdge=(u,w,v,t)=>{
   const l=p(u,v),r=p(w,t),k=p(w,t,-h-.024),f=p(u,v,-h-.024)
   face([l,r,k,f],iron)
  }
  if(!j)returnEdge(w,u,v,v)
  if(j===ny-1)returnEdge(u,w,t,t)
  if(!i)returnEdge(u,u,v,t)
  if(i===nx-1)returnEdge(w,w,t,v)
 }
 if(!D&&kind===2)for(let i=0;i<nx;i++)face(quad((i+.14)/nx,(i+.81)/nx,.59,.726,.031),hotRed)
 if(!D||!kind)return
 const strip=(u,w,v,t,d,m,n=1)=>{
  for(let i=0;i<n;i++)face(quad(u+(w-u)*i/n,u+(w-u)*(i+1)/n,v,t,d),m)
 }
 if(kind===1){
  // Contour-following tongue and a recessed bank of cooling louvers.
  strip(.055,.44,.56,.77,.012,coal,6)
  for(let i=0;i<7;i++){
   const u=.069+i*.052
   strip(u,u+.024,.595,.739,.022,i===6?brass:steel)
  }
  strip(.051,.84,.854,.884,.011,iron,nx)
  strip(.51,.63,.849,.887,.017,gold,2)
 }else if(kind===2){
  strip(.038,.938,.54,.79,.016,black,nx)
  const n=Math.max(5,Math.ceil((z1-z0)*3.2))
  for(let i=0;i<n;i++){
   const u=.053+.864*i/n
   strip(u,u+.628/n,.61,.706,.029,i%6===3?steel:hotRed)
  }
 }else{
  strip(.08,.88,.201,.242,.015,steel,nx)
  strip(.54,.76,.208,.239,.023,hotRed,4)
 }
 for(const u of [.057,.924])for(const v of [.112,.891]){
  const du=Math.min(.023,.032/(z1-z0)),dv=.025
  strip(u-du,u+du,v-dv,v+dv,.013,iron)
  strip(u-du*.44,u+du*.44,v-dv*.77,v+dv*.77,.021,edge)
 }
}

// Canted missile trays. Individual reload canisters nest inside a sloped
// casting held by the two transverse hydraulic jacks.
function capRack(x,y,z,k,angle=0){
 place([x,y,z],[-.38,angle,0],k,()=>{
  hull([[-1,0,-.065,.531,.401],[-.623,0,.02,.774,.578],[.547,0,0,.828,.522],[.883,0,0,.74,.447]],iron)
  pod(0,0,.882,1.38,.808,.051,black)
  for(const s of [-1,1]){
   hull([[-.794,.664*s,.01,.119,.391],[-.192,.741*s,.022,.137,.56],[.769,.776*s,.037,.123,.492],[1.061,.73*s,.042,.081,.326]],tungsten)
   rod([.617*s,-.782,-.209],[.617*s,-.262,.61],.089,steel,.116,D?12:4)
  }
  if(!D){
   for(const x of [-.416,0,.416])for(const y of [-.199,.199])face(loop([x,y,.913],Z,.153,6),red)
   return
  }
  for(let i=-1;i<=1;i++)for(const j of [-1,1]){
   const p=z=>[.416*i,.199*j,z]
   hoop(p(.91),p(.99),.191,.178,.766,steel,14)
   rod(p(.915),p(.953),.136,coal,.125,12)
   rod(p(.958),p(1.029),.107,red,.078,12)
   rod(p(1.03),p(1.057),.065,brass,.036,10)
  }
  const q=slab([[-.569,.601,-.477],[-.592,.527,.562],[.592,.527,.562],[.569,.601,-.477]],ash,.033)
  for(let i=0;i<6;i++)slab(patch(q,.105+i*.108,.152,.168+i*.108,.807,.011),coal,.021)
  stripes(patch(q,.843,.117,.954,.896,.01))
  for(const s of [-1,1]){
   rod([s*.701,.142,.411],[s*.991,.142,.411],.156,iron,.137,16)
   rod([s*.995,.142,.411],[s*1.038,.142,.411],.094,brass,.083,12)
   rod([s*.693,-.311,.951],[s*.689,.286,.951],.03,steel)
  }
 })
}

// Radiator fins sit inside a cuirass. The yellow seam follows the hinge
// where the heavier frame overhangs the rear exhaust manifold.
function capCooler(x,y,z,k,roll){
 place([x,y,z],[-.406,-.033,roll],k,()=>{
  const q=[[-.277,0,-1.225],[-.241,1.521,-1.272],[-.194,2.221,-.711],[-.148,2.204,.644],[-.203,1.702,1.096],[-.265,0,1.631]]
  const outer=q.map(p=>[-p[0],p[1],p[2]])
  seal(q,outer,iron)
  rod([-.426,.134,.104],[.426,.134,.104],.403,steel,.403,D?24:6)
  both(()=>{
   const pad=[[.302,.236,-1.055],[.256,1.802,-.965],[.212,1.835,.796],[.274,.233,1.339]]
   const border=slab(pad,ash,.046)
   const inset=slab(patch(border,.073,.065,.919,.934),black,.019)
   const rail=[[.296,.03,1.37],[.239,1.837,.689],[.199,1.761,1.113],[.266,.18,1.627]]
   slab(rail,tungsten,.098)
   const tip=slab([[.281,1.808,-1.036],[.208,2.284,-.712],[.202,2.28,.617],[.284,1.836,.938]],tungsten,.06)
   if(!D)return
   stripes(patch(tip,.036,.093,.287,.929,.01),12)
   for(let i=0;i<13;i++){
    const t=.034+i*.071
    slab(patch(inset,t,.027,t+.037,.983,.015),i%5?steel:ash,.05)
   }
   for(const v of [.29,.68])slab(patch(inset,.006,v,.996,v+.03,.092),iron,.035)
   for(let i=0;i<3;i++)rod([.364,.061,-.818+i*.31],[.335,.559,-.934+i*.305],.056,brass)
   rod([.428,.134,.104],[.492,.134,.104],.216,iron,.216,18)
   rod([.494,.134,.104],[.511,.134,.104],.141,brass,.141,12)
  })
 })
}

// Recessed annular engines. The annuli and stator vanes are visible
// between the expanding exhaust petals from oblique stern angles.
function capEngine(x,y,z,r){
 place([x,y,z],O,r,()=>{
  const n=D?40:8
  rod([0,0,0],[0,0,2.6],.92,black,.79,n)
  hoop([0,0,.24],[0,0,-.51],1,1.14,.83,iron,n)
  hoop([0,0,-.42],[0,0,-.58],1.15,1.11,.84,edge,n)
  rod([0,0,.05],[0,0,-.064],.901,flareRed,.91,n)
  hoop([0,0,-.06],[0,0,-.096],.81,.804,.63,furnace,n)
  if(!D)return
  hoop([0,0,-.12],[0,0,-.48],.915,.952,.94,brass,n)
  hoop([0,0,-.355],[0,0,-.384],.903,.906,.949,hotRed,n)
  hoop([0,0,-.144],[0,0,-.19],.624,.597,.88,iron,n)
  rod([0,0,-.08],[0,0,-.42],.43,coal,.252,32)
  rod([0,0,-.421],[0,0,-.51],.201,furnace,.131,24)
  for(const [start,end,rad,c] of [[.13,.29,1.045,steel],[.31,.47,.988,brass],[.53,1.18,1.032,iron],[1.19,1.32,1.079,ash],[1.34,1.54,.994,coal]]){
   rod([0,0,start],[0,0,end],rad,c,rad,n)
  }
  for(let j=0;j<20;j++)place(O,[0,0,j*TAU/20],1,()=>{
   const q=[[-.122,1.132,-.47],[.122,1.132,-.47],[.093,1.01,.197],[-.093,1.01,.197]]
   slab(q.reverse(),j%5?steel:tungsten,.061,.12)
   rod([0,1.071,-.241],[0,1.108,-.362],.021,j%5?iron:hotRed)
   rod([0,1.025,.616],[0,1.025,1.103],.071,j%2?coal:steel,.061,6)
   rod([0,.91,-.361],[.174,.721,-.12],.045,iron,.032,5)
   if(!(j%2))rod([0,.981,1.357],[0,.86,2.321],.084,steel,.043,8)
  })
 })
}

// Stabilized twin or triple rail mount. Only the sliding barrel group
// recoils. The cradle, elevation bearings and rangefinder stay on deck.
function capTurret(x,y,z,k,main=false){
 place([x,y,z],O,k,()=>{
  const n=D?24:8
  rod([0,-.34,0],[0,.107,0],.738,coal,.715,n)
  rod([0,.1,0],[0,.22,0],.74,steel,.61,n)
  hull([[-.819,0,.32,.441,.195],[-.273,0,.45,.691,.331],[.41,0,.406,.637,.272],[.701,0,.342,.502,.199]],iron)
  if(D){
   hoop([0,.041,0],[0,.114,0],.746,.749,.945,brass,n)
   const q=[[-.412,.526,-.81],[-.461,.785,-.269],[.461,.785,-.269],[.412,.526,-.81]]
   slab(q,ash,.017)
   const top=slab([[-.467,.791,-.267],[-.352,.669,.459],[.352,.669,.459],[.467,.791,-.267]],pewter,.03)
   face(patch(top,.21,.08,.9,.188,.009),red)
   for(let i=0;i<5;i++)face(patch(top,.092+.063*i,.31,.122+.063*i,.71,.011),iron)
   both(()=>{
    const a=[.49,.398,.057],b=[.728,.398,.057]
    rod(a,b,.281,black,.276,20)
    rod(b,[.761,.398,.057],.22,ash,.201,20)
    rod([.763,.398,.057],[.799,.398,.057],.113,brass,.113,12)
    hull([[-.791,.52,.58,.102,.098],[-.27,.58,.624,.158,.18],[.436,.506,.541,.108,.109],[.763,.449,.452,.052,.072]],tungsten)
    rod([.483,.595,.451],[.478,.493,.74],.035,hotRed)
    // Segmented collars around the elevation pin, with two feed lines
    // running back to the turret rim.
    for(let i=0;i<8;i++){
     const a=i*PI/4, y=.398+.164*Math.sin(a), z=.057+.164*Math.cos(a)
     rod([.751,y,z],[.795,y,z],.022,iron,.021,6)
    }
    pipe([[.436,.319,-.713],[.604,.227,-.692],[.694,.193,-.501],[.652,.173,-.22]],.042,steel)
    pipe([[.491,.383,-.618],[.671,.26,-.601],[.738,.197,-.435],[.682,.158,-.223]],.029,brass)
    if(main){
     rod([.282,.438,.406],[.294,.427,.812],.13,iron,.123,12)
     rod([.571,.571,-.361],[.647,.753,-.52],.072,steel,.059,10)
     rod([.647,.753,-.52],[.647,.753,-.211],.085,coal,.068,12)
     rod([.647,.753,-.212],[.647,.753,-.188],.047,hotRed,.039,10)
    }
   })
  }else rod([0,.52,0],[0,.73,-.06],.61,tungsten,.407,6)
  const slope=.053, elevation=z=>.414+z*slope
  joint('recoil',[0,elevation(.574),.574],()=>{
   for(const a of main?[-.322,0,.322]:[-.221,.221]){
    const l=main?2.984:2.207, c=z=>[a,elevation(z),z]
    rod(c(.426),c(l),.116,coal,.087,D?16:5)
    rod(c(.603),c(1.208),.147,steel,.134,D?16:5)
    if(!D)continue
    for(const [u,v,r,m] of [[.747,.825,.153,brass],[1.14,1.29,.14,iron],[1.31,1.411,.121,edge],[l-.563,l-.41,.107,steel],[l-.39,l-.319,.104,brass]]){
     rod(c(u),c(v),r,m,r,14)
    }
    hoop(c(l-.29),c(l+.075),.109,.126,.68,steel,16)
    rod(c(l-.014),c(l+.014),.085,black,.077,12)
    rod(c(l+.015),c(l+.016),.042,hotRed,.041,10)
    rod(plus(c(1.38),[0,.104,0]),plus(c(l-.446),[0,.093,0]),.019,edge,.013,6)
    if(main){
     for(const off of [-1,1])rod(plus(c(.855),[.074*off,.126,0]),plus(c(1.348),[.071*off,.101,0]),.023,iron,.017,6)
     for(let i=0;i<3;i++)rod(c(1.619+i*.119),c(1.658+i*.119),.102,steel,.101,12)
     for(let i=0;i<4;i++)place(c(l-.104),[-Math.atan(slope),0,i*PI/2],1,()=>{
      block(0,.119,0,.073,.034,.165,coal)
      block(0,.139,.01,.027,.009,.109,brass)
     })
    }
   }
  })
 })
}

// A low armored conning tower. Each tier has a forward observation slit,
// recessed fire-control optics and independent rangefinder heads.
function capTower(x,y,z,k){
 place([x,y,z],O,k,()=>{
  hull([[-1.92,0,.233,.438,.446],[-1.279,0,.803,.906,1.039],[.041,0,.661,.967,.896],[1.293,0,.278,.786,.571],[2.048,0,.141,.54,.349]],iron)
  for(const [e,f,g] of [[.819,.513,1],[1.458,-.19,.922],[2.059,-.711,.662]]){
   place([0,e,f],O,g,()=>{
    hull([[-1.372,0,.024,.741,.268],[-.755,0,.03,1.092,.364],[.658,0,-.053,1.158,.347],[1.311,0,-.077,.91,.281]],coal)
    hull([[-1.43,0,.267,.766,.13],[-.481,0,.322,1.237,.166],[.724,0,.185,1.298,.133],[1.574,0,.109,.922,.114]],tungsten)
    block(0,-.073,1.337,1.469,.091,.048,hotRed)
    if(!D)return
    // Lift lugs and transverse hinges tie the sloped brow into its cheeks.
    for(const s of [-1,1]){
     rod([s*.973,.228,.405],[s*1.072,.237,1.023],.059,steel,.041)
     rod([s*.992,.258,.499],[s*1.067,.246,.809],.073,iron,.063)
     for(let i=0;i<3;i++){
      const x=s*(.42+.132*i)
      rod([x,.157,1.456],[x,.261,1.456],.033,brass,.026,6)
     }
    }
    for(let i=-4;i<=4;i++)block(i*.172,-.071,1.371,.034,.159,.04,iron)
    const brow=[[-.871,.231,1.564],[-1.192,.329,.741],[1.192,.329,.741],[.871,.231,1.564]]
    const top=slab(brow.reverse(),ash,.024)
    for(const s of [-1,1]){
     const cheek=[[1.144*s,-.16,-.711],[1.116*s,.068,-.699],[1.157*s,.02,.594],[1.155*s,-.214,.607]]
     const outer=slab(s<0?cheek.reverse():cheek,iron,.063)
     for(let j=0;j<6;j++)face(patch(outer,.26,.033+j*.157,.68,.139+j*.157,.008),j===2?edge:hotRed)
     rod([s*.982,.332,.257],[s*1.033,.238,.836],.036,brass)
     for(let j=0;j<3;j++)block(s*(.571+.111*j),.395,.588,.049,.037,.471,steel)
     rod([s*1.091,-.04,-.644],[s*1.381,-.039,-.793],.187,steel,.168,14)
     rod([s*1.369,-.046,-.8],[s*1.383,-.061,-.369],.164,iron,.139,12)
     rod([s*1.385,-.066,-.36],[s*1.387,-.066,-.316],.093,hotRed,.081,10)
    }
    face(patch(top,.061,.057,.119,.86,.013),red)
   })
  }
  hull([[-1.754,0,1.926,.383,.67],[-1.218,0,2.038,.477,.711],[-.499,0,2.182,.326,.432]],steel)
  rod([0,2.379,-1.161],[0,2.994,-1.268],.283,coal,.223,D?16:6)
  pod(0,2.996,-1.243,1.89,.377,.502,iron)
  block(0,3.035,-.982,1.403,.081,.028,hotRed)
  both(()=>{
   hull([[-1.768,.762,.898,.242,.643],[-1.208,.872,1.213,.303,1.064],[-.843,.88,1.029,.307,.788],[-.297,.894,.72,.182,.36]],ash)
   rod([.762,1.453,-1.353],[.851,3.193,-1.538],.064,steel,.022)
   if(!D)return
   pod(.841,2.996,-1.251,.279,.47,.53,tungsten)
   rod([.783,3.129,-1.351],[.796,3.956,-1.519],.035,iron,.009)
   rod([.762,1.632,-1.341],[.821,2.297,-1.414],.087,brass,.081)
   for(let i=0;i<3;i++)block(1.195,1.354-.193*i,-1.178,.064,.067,.399,coal)
   pipe([[1.139,.493,-1.491],[1.208,.741,-1.116],[1.209,1.224,-.992]],.035,brass)
   for(let i=0;i<4;i++)rod([.383,2.729,-1.552+i*.145],[.415,2.751,-1.401+i*.145],.044,ash)
  })
  rod([0,3.143,-1.317],[0,4.152,-1.385],.041,steel,.009)
  if(D){
   rod([0,3.143,-1.317],[0,3.807,-1.351],.073,steel,.031)
   for(let j=0;j<4;j++)block(0,3.168,-1.396+.111*j,1.163,.074,.046,steel)
  }
 })
}

// Small interceptors show the scale of the rails and hangar doors.
function deckFighter(x,z,y=.191,angle=0,k=.185){
 place([x,y,z],[0,angle,0],k,()=>{
  hull([[-3.638,0,.014,.59,.406],[-1.215,0,.099,.78,.571],[1.691,0,.021,.538,.381],[5.963,0,-.073,.038,.049]],pewter)
  rod([0,.348,.25],[0,.301,2.58],.368,glass,.115,D?12:4)
  both(()=>{
   const wing=[[.414,.093,2.166],[4.352,.322,-1.958],[4.441,.377,-3.117],[.371,.206,-2.937]]
   if(!D){face(wing,tungsten);return}
   const top=slab(wing,paleIron,.119)
   face(patch(top,.76,0,1,.99,.021),vermilion)
   face(patch(top,.082,.613,.79,.717,.026),iron)
   rod([1.446,.279,-2.627],[1.266,.257,.596],.148,iron,.104)
   rod([1.439,.279,-2.623],[1.46,.259,-2.954],.166,hotRed,.107)
   rod([.558,.225,-3.211],[1.241,1.365,-3.816],.066,vermilion,.053)
   rod([.811,.09,-3.91],[.726,.1,.583],.43,iron,.273)
   rod([.811,.09,-4.223],[.811,.09,-3.911],.348,hotRed,.454)
   plate([[.589,.184,-.794],[.77,.211,-3.445],[1.661,1.745,-3.909],[1.479,1.604,-3.207]],red,.104,false)
   rod([.508,-.309,.723],[.508,-.888,.723],.089,steel)
   rod([.588,-.309,-1.47],[.627,-.889,-1.47],.089,steel)
   rod([.682,.127,-1.72],[.608,.12,2.062],.09,red,.042)
  })
 })
}

function capDeck(){
 hull([[-10.1,0,-.704,2.161,.619],[-7.63,0,-.746,3.626,.689],[-1.1,0,-.654,3.659,.608],[5.62,0,-.47,3.343,.424],[7.996,0,-.401,2.331,.354]],iron)
 // Non-reflective thermal concrete keeps the aircraft distinct against the ramp.
 const ramp=0x171615
 const floor=(x,w,z,d,c,y=.008)=>face([[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]],c)
 pod(0,-.121,.106,5.176,.19,15.768,coal,.065)
 both(()=>{
  const lane=1.211
  floor(lane,2.028,.1,15.721,ramp,-.016)
  floor(lane,.283,.1,15.698,black)
  for(const x of [.239,2.228])floor(x,.043,.112,15.612,gold,.027)
  for(const s of [-1,1]){
   floor(lane+s*.134,.054,.102,15.742,steel,.022)
   floor(lane+s*.071,.037,.102,15.742,hotRed,.023)
  }
  if(!D)return
  for(let i=0;i<24;i++){
   const z=7.639-i*.647
   for(const s of [-1,1]){
    floor(lane+s*.566,.739,z,.629,i%5===3?0x24211f:ramp,.002)
    floor(lane+s*.482,.219,z,.031,ash,.015)
    floor(lane+s*.776,.04,z,.363,edge,.015)
    floor(lane+s*.167,.022,z,.105,brass,.032)
    floor(lane+s*.711,.175,z-.225,.033,i%4?steel:tungsten,.018)
   }
   floor(lane,.061,z,.391,steel,.024)
   floor(.086,.081,z,.202,i%4?steel:furnace,.029)
   if(i%3===0)stripes([[2.059,.022,z-.247],[2.059,.022,z+.248],[2.177,.022,z+.248],[2.177,.022,z-.247]],6)
   block(2.41,.039,z,.298,.119,.628,iron)
   block(2.32,.093,z,.079,.056,.143,i%4?hotRed:furnace)
  }
  for(let i=0;i<7;i++){
   const z=7.765-i*.41
   for(const s of [-1,1]){
    const cx=lane+s*.213
    const q=[[cx,.018,z],[cx,.018,z+.103],[cx+s*.361,.018,z-.144],[cx+s*.361,.018,z-.252]]
    face(s>0?q:q.reverse(),i<2?yellow:pewter)
   }
  }
  for(let j=0;j<3;j++){
   const z=6.213-j*4.269
   floor(lane,.249,z,.357,steel,.038)
   for(const s of [-1,1]){
    rod([lane+.08*s,.053,z],[lane+.337*s,.1,z-.157],.043,iron)
    floor(lane+s*.302,.103,z-.147,.083,gold,.055)
   }
  }
  for(let i=0;i<7;i++){
   const x=.181+.306*i
   rod([x,-.052,7.991],[x+.277,-.52,7.987],.029,steel)
   rod([x,-.519,7.993],[x+.266,-.056,7.996],.025,steel)
   block(x,-.09,8.019,.177,.062,.047,hotRed)
  }
  // Under each catapult the return carriage runs in a protected keel.
  rod([.316,-.983,7.69],[.316,-1.638,-8.06],.111,steel,.172,10)
  for(const [y,z] of [[-.923,7.704],[-1.577,-8.058]]){
   pod(.323,y+.148,z,.577,.697,.533,iron)
   pod(.323,y-.133,z,.429,.187,.466,ash)
   block(.323,y-.223,z,.257,.029,.066,hotRed)
  }
  for(let i=0;i<6;i++){
   const z=6.17-2.481*i, y=-1.147-.095*i
   for(let m=0;m<3;m++)rod([.311,y+.109*m,z+.284],[2.857,y+.208+.122*m,z-.738],.066,m===1?brass:steel)
   hull([[z-1.45,1.273,y+.157,.872,.295],[z-.547,1.521,y+.11,.992,.407],[z+.513,1.58,y+.211,.601,.261]],i%3?steel:red)
   const vent=slab([[.827,y-.301,z-.531],[2.182,y-.301,z-.531],[1.99,y-.065,z+.482],[1.166,y-.065,z+.482]],iron,.057)
   const grate=slab(patch(vent,.091,.082,.916,.931),black,.03)
   for(let j=0;j<8;j++)slab(patch(grate,.043+j*.114,.038,.102+j*.114,.961,.014),j===2?brass:steel,.043)
   for(let j=0;j<3;j++)slab(patch(vent,.561+j*.116,.013,.641+j*.116,.061,.012),hotRed,.017)
   rod([.32,y+.151,z-.273],[.32,y+.086,z-.92],.19,iron,.194,14)
   rod([.32,y+.16,z-.162],[.32,y+.151,z-.271],.196,brass,.19,14)
  }
 })
 // The aft pressure doors sit behind an illuminated clear opening.
 hull([[-10.58,0,.094,2.943,.929],[-9.87,0,.143,3.601,1.339],[-9.151,0,.354,3.376,1.716]],coal)
 hull([[-10.49,0,.894,2.117,.472],[-8.982,0,1.786,3.27,.439],[-7.269,0,1.908,3.584,.395],[-6.493,0,1.774,2.991,.18]],tungsten)
 block(0,1.553,-7.239,5.889,.129,1.362,iron)
 block(0,1.512,-6.578,4.725,.063,.056,hotRed)
 if(D){
  for(let i=0;i<11;i++){
   const x=(i-5)*.402
   block(x,.707,-9.144,.368,1.305,.037,iron)
   block(x,1.189,-9.112,.244,.042,.036,hotRed)
   block(x,1.533,-7.682,.02,.079,2.737,steel)
   block(x,1.478,-6.938,.116,.022,.451,furnace)
   block(x,1.819,-6.549,.348,.119,.082,coal)
   block(x,1.819,-6.501,.251,.053,.017,hotRed)
  }
 }
 deckFighter(-1.21,2.189)
 deckFighter(1.21,5.316)
 if(D){
  deckFighter(1.21,-1.032)
  deckFighter(-1.211,-4.844)
  deckFighter(1.21,-6.16)
  // Blast shields separate queued aircraft from the active catapults.
  for(const [x,z] of [[1.21,4.16],[-1.21,1.056],[1.21,-2.17]]){
   const shield=slab([[x-.77,.047,z],[x+.77,.047,z],[x+.683,.498,z-.251],[x-.683,.498,z-.251]],iron,.046)
   stripes(patch(shield,.026,.83,.971,.972,.011),13)
   for(let j=0;j<9;j++)slab(patch(shield,.041+.105*j,.107,.104+.105*j,.733,.013),steel,.022)
   for(const s of [-1,1]){
    rod([x+s*.557,.056,z-.449],[x+s*.557,.434,z-.201],.049,brass,.034)
    block(x+s*.611,.072,z-.022,.217,.071,.16,red)
   }
  }
 }
}

function capGallery(){
 block(2.833,.708,-.953,.17,1.493,12.013,black)
 block(2.546,1.562,-1.004,.704,.188,11.941,iron)
 block(2.187,1.511,-.971,.042,.041,11.931,hotRed)
 for(let j=0;j<7;j++){
  const z=-6.025+j*1.646
  rod([2.579,.003,z-.76],[2.421,1.506,z-.565],.087,steel,.126,D?8:4)
  if(!D)continue
  block(2.733,.733,z,.048,1.279,1.29,coal)
  block(2.658,1.25,z,.106,.075,1.214,hotRed)
  if(j%2){
   for(let i=0;i<7;i++)block(2.647,.228+.134*i,z,.121,.077,1.067,iron)
  }else{
   for(let s of [-1,1]){
    rod([2.699,.077,z+.48*s],[2.604,1.118,z+.44*s],.061,brass)
    rod([2.604,1.118,z+.44*s],[2.397,1.39,z+.33*s],.059,steel)
   }
   block(2.698,.466,z,.095,.6,.569,iron)
   for(let k=0;k<3;k++)block(2.644,.612,z+(k-1)*.157,.033,.073,.101,furnace)
  }
  block(2.324,1.447,z,.303,.146,.926,steel)
  block(2.155,1.528,z,.028,.166,.582,iron)
  for(let i=0;i<6;i++)block(2.131,1.527,z+(i-2.5)*.087,.027,.052,.046,i===3?steel:hotRed)
  rod([2.405,1.315,z-.596],[2.644,.22,z-.771],.037,brass)
  rod([2.36,1.325,z-.541],[2.252,1.647,z-.561],.048,ash)
  rod([2.341,.69,z-.687],[2.295,1.393,z-.631],.032,edge)
  block(2.241,1.364,z-.547,.11,.104,.194,gold)
 }
}

// Drydock • split flight deck carried between two flared, hollow booms.
function drydock(){
 capDeck()
 both(side=>{
  const skiff=capFairing([[-10.64,3.417,.131,.927,.897],[-9.163,3.716,.307,1.126,1.164],[-7.14,4.003,.495,1.452,1.568],[-4.761,4.122,.49,1.505,1.819],[-1.64,4.045,.393,1.423,1.737],[1.895,3.944,.254,1.277,1.519],[4.783,3.903,.138,1.277,1.477],[6.973,3.818,-.073,1.202,1.301],[9.647,3.377,-.129,1.059,1.119],[11.436,2.934,-.16,.872,.941],[12.377,2.754,-.192,.668,.737]],coal,.55)
  capGallery()
  for(const [u,w,paint,sweep,t] of [[-10.45,-8.34,ash,.3,.57],[-8.262,-6.084,tungsten,.57,.91],[-6.004,-2.398,pewter,.91,1.371],[-2.318,.572,tungsten,1.371,1.68],[.652,3.072,red,1.68,1.91],[3.151,5.664,pewter,1.91,1.386],[5.755,8.96,tungsten,1.386,1.01],[9.047,11.381,paleIron,1.01,.41]]){
   capCourse(skiff,u,w,-.369,.26,.082,paint,sweep*.26,t*.26,1)
   capCourse(skiff,u+.16,w+.16,.281,.803,.117,paint,sweep,t,3)
   capCourse(skiff,u+.225,w+.225,.834,1.149,.031,steel,sweep*.42,t*.42,2)
   capCourse(skiff,u-.031,w-.031,1.17,1.794,.09,paint===red?vermilion:paint===ash?steel:tungsten,-sweep*.72,-t*.72,1)
   capCourse(skiff,u,w,1.842,2.474,.057,paint===red?red:steel,-sweep*.32,-t*.32)
  }
  capCourse(skiff,4.791,9.73,2.501,3.408,.049,ash,-.24,-1.09,2)
  capCourse(skiff,9.829,11.847,2.511,3.503,.047,tungsten,-1.09,-.31,3)
  capCourse(skiff,11.633,12.353,-.486,1.742,.099,steel,.221,.015)
  capCourse(skiff,8.13,11.537,-.028,.074,.135,red,.12,.182)
  // Twin projector ports and spaced hull armor protect each bow.
  const jaw=capFairing([[4.93,3.124,-.993,.446,.439],[6.411,2.87,-1.008,.678,.71],[8.763,2.621,-.938,.762,.671],[10.696,2.48,-.881,.644,.656],[11.983,2.428,-.777,.477,.544]],iron,.51,20)
  capCourse(jaw,5.55,9.376,.677,1.966,.074,red,.891,1.017,3)
  capCourse(jaw,9.43,11.813,.677,1.966,.063,ash,1.017,.097,2)
  capCourse(jaw,7.539,11.426,-1.07,.117,.039,tungsten)
  hull([[11.676,2.767,-.131,.78,.766],[12.437,2.749,-.187,.759,.697],[12.826,2.647,-.183,.662,.579]],iron)
  pod(2.643,-.143,12.824,1.063,.802,.118,black)
  for(const off of [-1,1]){
   const x=2.63+off*.231
   rod([x,.018,12.857],[x,.018,13.013],.188,steel,.16,D?20:6)
   rod([x,.018,13.016],[x,.018,13.054],.117,hotRed,.093,D?20:6)
   if(!D)continue
   hoop([x,.018,13.027],[x,.018,13.146],.155,.172,.733,iron,16)
   rod([x,.018,13.057],[x,.018,13.069],.043,furnace,.037,12)
   rod([x,-.234,12.921],[x,-.239,13.096],.067,brass,.049)
  }
  if(D){
   for(let i=0;i<4;i++)block(2.654,-.259-i*.086,12.904,.811,.041,.094,steel)
   const visor=slab([[2.083,.49,12.187],[2.167,.413,12.922],[3.132,.413,12.922],[3.449,.49,12.187]],tungsten,.064)
   stripes(patch(visor,.732,.071,.983,.921,.017),9)
   for(let i=0;i<3;i++)capCourse(skiff,9.506+i*.261,9.635+i*.261,.152,.711,.156,i===0?brass:iron,.566,.54)
   for(let i=0;i<7;i++){
    const z=4.897+i*.78
    const a=skiff(z,.642,.146),b=skiff(z+.031,1.224,.09)
    const top=skiff(z,.538,.062),toe=skiff(z-.146,1.334,.045),mid=skiff(z-.051,.984,.181)
    pipe([top,a,mid,b,toe],.066,steel)
    rod(a,mix(a,mid,.773),.096,ash,.078)
    rod(b,mix(b,mid,.379),.079,brass,.075)
   }
  }
  // Recessed dorsal bays, each with slotted hatches on the raised spine.
  if(D){
   for(let i=0;i<11;i++){
    const u=-7.681+i*1.167
    capCourse(skiff,u,u+.967,-.349,-.132,.126,iron,.111,.129,2)
    for(let j=0;j<4;j++)capCourse(skiff,u+.136+j*.181,u+.209+j*.181,-.304,-.179,.15,edge,.053,.052)
   }
   for(let i=0;i<8;i++){
    const u=-7.347+i*1.274
    const p0=skiff(u,1.023,.069),p1=skiff(u+.913,1.031,.093)
    rod(p0,p1,.044,brass)
    rod(skiff(u,.863,.077),skiff(u+.218,1.212,.135),.061,steel,.045)
    rod(skiff(u+.19,1.193,.16),skiff(u+.341,1.454,.209),.041,brass,.029)
   }
  }
  // Armored equipment sponsons around a transverse motor and cooler.
  hull([[-9.921,4.873,.143,.822,.654],[-8.639,5.109,.288,1.168,1.21],[-5.369,5.32,.283,1.261,1.347],[-3.966,5.312,.181,1.229,1.128],[-2.601,5.151,-.15,1.039,.762],[-1.75,5.102,-.294,.674,.514]],iron)
  capCooler(4.519,1.616,-6.826,1.083,-.338)
  capRack(5.953,1.754,-4.513,.854,.173)
  capEngine(5.277,.163,-10.515,.831)
  if(D){
   hull([[-8.518,5.951,.159,.454,.784],[-7.867,6.104,.201,.458,.902],[-4.121,6.062,.173,.439,.961],[-3.312,5.973,.085,.531,.754]],iron)
   for(let i=0;i<4;i++){
    const z=-8.427+i*1.288
    const a=[[6.26,-.617,z],[6.188,1.007,z-.224],[6.534,1.013,z+.768],[6.486,-.503,z+.911]]
    const b=slab(a,i%3?ash:tungsten,.17,.08)
    const c=slab(patch(b,.127,.056,.761,.944),black,.048,.04)
    for(let j=0;j<8;j++)slab(patch(c,.037+.121*j,.024,.084+.121*j,.964,.023),j===2?brass:steel,.041,.066)
    stripes(patch(b,.843,.104,.961,.942,.013),6)
    for(let j=0;j<3;j++)slab(patch(b,.047,.117+j*.244,.101,.293+j*.244,.011),j===0?hotRed:steel,.039)
    rod([5.919,-.314,z+.296],[6.361,-.31,z+.319],.137,steel,.112,10)
   }
   for(let i=0;i<4;i++)pipe([[6.062,-.237+i*.224,-3.331],[6.291,-.44+i*.22,-2.766],[5.754,-.655+i*.19,-1.226],[5.076,-.392+i*.172,-.675]],.064,i===1?brass:steel)
   for(let j=0;j<3;j++){
    const x=5.146+j*.263
    pipe([[x,1.394,-8.131],[x,1.489,-7.582],[x+.176,1.591,-6.752],[x+.241,1.488,-5.72]],.094,j===2?brass:steel)
   }
  }
  capEngine(3.393,.163,-11.411,.973)
  capEngine(1.277,-.118,-10.966,.763)
  if(D){
   for(let j=0;j<3;j++){
    const x=3.08+j*.423
    pipe([[x,.723,-10.768],[x,1.258,-9.833],[x+.151,1.653,-8.997],[x+.479,1.681,-8.114]],.059,j===1?brass:steel)
   }
  }
  if(D){
   for(let i=0;i<4;i++){
    const z=8.148+i*.623
    capCourse(jaw,z,z+.338,-1.251,-.661,.095,iron,-.217,-.227,2)
   }
   for(let i=0;i<4;i++){
    const z=-1.527+i*1.46
    const q=[skiff(z,.819,.113),skiff(z-.538,.438,.149),skiff(z+.394,.426,.136),skiff(z+1.061,.81,.113)]
    const hatch=slab(q,iron,.067)
    const inset=slab(patch(hatch,.12,.131,.817,.922),black,.027)
    for(let j=0;j<5;j++)slab(patch(inset,.033,.041+j*.191,.947,.124+j*.191),j===1?brass:steel,.042)
    stripes(patch(hatch,.861,.131,.967,.907,.011),9)
   }
  }
  capTurret(3.879,1.711,4.626,.877)
  capTurret(3.491,1.159,8.708,.654)
  if(side>0){
   capTurret(4.14,2.313,-2.724,1.073,true)
   capTurret(3.936,2.025,1.241,.903,true)
  }
 })
 crane(-2.378,1.866,1.246,1.381,1)
 crane(2.356,1.871,-2.689,2.508,-1)
 crane(-2.346,1.864,-5.599,2.471,1)
 const island=capFairing([[-6.193,-3.88,2.005,.544,.443],[-4.221,-3.926,2.397,.963,.821],[-2.221,-3.951,2.243,.982,.768],[.77,-3.863,1.971,.771,.476],[2.993,-3.913,1.666,.16,.115]],iron,.71)
 capCourse(island,-5.541,2.731,-.72,.739,.051,pewter,1.041,.337,1)
 capCourse(island,-5.613,1.839,-1.014,-.745,.048,steel,.182,.41,2)
 capCourse(island,-5.471,1.958,.772,1.026,.049,steel,.182,.41,2)
 capTower(-3.957,2.894,-3.009,.943)
 capRack(-3.933,2.468,.468,.853,-.051)
 capTurret(0,2.187,-8.731,1.054,true)
 if(D)both(()=>{
  for(let j=0;j<6;j++){
   const z=-7.151-j*.322
   block(1.843,2.259,z,1.278,.079,.291,iron)
   block(1.843,2.299,z,.986,.056,.104,steel)
  }
 })
}

export const views=[[.565,.407],[-.61,-.495],[.56,.28],[.824,.2],[.524,.461],[2.538,.398]]

// Deadweight • heavy centerline batteries, paired armored launchers and an
// axial siege gun. The ventral keel carries the loads back to the engines.
function deadweight(){
 const spine=capFairing([
  [-12.934,0,.146,2.54,1.957],[-11.339,0,.171,2.956,2.424],[-8.976,0,.31,3.326,2.681],
  [-6.52,0,.384,3.394,2.698],[-3.593,0,.259,3.092,2.496],[-1.661,0,.084,2.918,2.317],
  [.772,0,-.153,2.728,2.122],[4.493,0,-.416,2.506,1.879],[7.562,0,-.607,2.252,1.672],
  [10.779,0,-.731,2.012,1.516],[13.493,0,-.756,1.627,1.311],[15.361,0,-.491,1.171,1.067]
 ],coal,.583,40)
 const bow=capFairing([
  [5.617,0,-1.411,1.521,.587],[9.876,0,-1.436,1.468,.711],[13.554,0,-1.175,1.456,.849],
  [15.051,0,-.885,1.278,.781],[16.319,0,-.657,.932,.586]
 ],iron,.533,24)
 const bridge=capFairing([
  [-11.027,0,2.144,1.306,.756],[-9.571,0,2.314,1.568,.955],[-7.31,0,2.43,1.679,1.038],
  [-4.614,0,2.268,1.767,1.119],[-1.886,0,2.026,1.541,.994],[.28,0,1.596,1.446,.906],
  [3.286,0,1.224,1.33,.698],[6.826,0,.842,1.038,.399],[9.711,0,.532,.639,.349]
 ],steel,.523,24)
 const keel=capFairing([
  [-12.186,0,-1.532,1.159,.534],[-9.612,0,-1.83,1.693,.876],[-5.132,0,-1.926,1.726,1.137],
  [-.949,0,-2.172,1.58,1.094],[4.167,0,-2.296,1.46,.921],[9.531,0,-2.074,1.274,.614],[13.506,0,-1.527,.896,.536]
 ],iron,.59,20)
 both(()=>{
  const courses=[
   [-12.267,-10.809,ash,.859,.833],[-10.72,-8.478,tungsten,.833,.709],[-8.378,-5.029,ash,.709,1.104],
   [-4.926,-2.58,tungsten,1.104,1.267],[-2.471,.257,red,1.267,1.758],[.344,3.27,pewter,1.758,1.577],
   [3.395,6.123,tungsten,1.577,1.109],[6.206,8.997,ash,1.109,1.719],[9.118,11.84,tungsten,1.719,1.053],[11.962,14.924,pewter,1.053,.639]
  ]
  for(const [a,b,paint,u,w] of courses){
   capCourse(spine,a,b,.067,.58,.096,paint===red?ash:paint,u*.677,w*.677,1)
   capCourse(spine,a,b,.597,.945,.137,paint,u,w,3)
   capCourse(spine,a+.093,b+.093,.972,1.133,.058,iron,u*.41,w*.41,2)
   capCourse(spine,a,b,1.208,1.591,.099,a>11?ash:a>6?tungsten:a<-.1?red:vermilion,-u,-w,1)
   capCourse(spine,a,b,1.61,1.96,.079,a>6?steel:iron,-u*.53,-w*.53,3)
   if(a<-10||!D)continue
   for(let i=0;i<2;i++){
    const t=a+(b-a)*(.231+.45*i)
    rod(spine(t,1.145,.146),spine(t+.197,1.342,.107),.092,steel,.116)
    rod(spine(t-.21,.764,.148),spine(t,.933,.151),.064,ash,.073)
    rod(spine(t-.142,.785,.166),spine(t-.031,.934,.174),.044,brass,.037)
    rod(spine(t+1.038,.871,.179),spine(t+1.117,.964,.146),.044,edge,.066)
   }
   rod(spine(a+.301,1.156,.093),spine(b-.129,1.154,.107),.044,brass,.043)
   rod(spine(a+.317,1.181,.071),spine(b-.101,1.179,.076),.061,iron,.052)
   if(a>0){
    const q=[spine(a+.444,1.19,.196),spine(a+.302,.937,.232),spine(a+.632,.944,.21),spine(a+.941,1.196,.171)]
    const cleat=slab(q,steel,.036)
    slab(patch(cleat,.132,.371,.885,.665,.012),ash,.043)
    face(patch(cleat,.183,.368,.371,.694,.061),gold)
   }
  }
  for(let j=0;j<7;j++){
   const a=-10.596+j*2.821
   capCourse(bridge,a,a+2.706,.019,.696,.099,j===2?red:tungsten,.25,.25,1)
   capCourse(bridge,a,a+2.706,.722,1.217,.077,iron,-.503,-.503,2)
   capCourse(keel,a,a+2.696,.673,1.879,.094,j%2?steel:ash,-.743,-.743,1)
   if(D){
    const p=keel(a+.116,1.637,.193),q=keel(a+2.416,1.637,.186)
    rod(p,q,.077,steel)
    rod(plus(p,[.084,.145,0]),plus(q,[.084,.145,0]),.054,brass)
    for(let l=0;l<3;l++)rod(mix(p,q,l*.37),mix(p,q,l*.37+.081),.124,iron)
   }
  }
  // A second, overlapping cheek runs clear of the barrel shroud.
  const jaw=capFairing([[7.241,1.668,-.789,.475,.67],[9.877,1.962,-.838,.692,1.147],[12.668,1.664,-.771,.689,1.183],[14.857,1.406,-.582,.468,.97],[16.609,1.108,-.221,.256,.591],[17.038,1.017,.008,.161,.339]],iron,.503,20)
  for(const [a,b,c] of [[8.361,10.409,ash],[10.499,13.023,tungsten],[13.113,15.526,pewter],[15.615,16.7,ash]]){
   const f=a>15?.419:1.197
   capCourse(jaw,a,b,-.424,.841,.106,c,f*.313,f*.317,1)
   capCourse(jaw,a,b,.844,1.186,.053,black,.267,.268,2)
   capCourse(jaw,a,b,1.201,1.83,.073,a>15?red:steel,-f*.377,-f*.378,3)
  }
  capCourse(bow,8.09,15.804,.589,1.94,.087,tungsten,-.429,-.597,3)
  capCourse(bow,12.966,16.114,.847,1.077,.118,red,.268,.157)
  if(D){
   for(const a of [11.381,11.696,12.014,12.331])capCourse(jaw,a,a+.139,.082,.684,.162,iron,.426,.436)
   for(const a of [13.677,14.129,14.581])capCourse(jaw,a,a+.269,.081,.784,.136,red,.436,.43)
   for(let j=0;j<3;j++)rod(jaw(15.344,.783+j*.067,.127),jaw(16.633,.761+j*.071,.103),.023,j===0?brass:edge)
  }
  // Offset engine nacelles carry armored banks of reloadable missiles.
  const casing=capFairing([
   [-12.979,3.327,.074,1.087,1.233],[-11.564,3.485,.256,1.318,1.513],[-9.406,3.659,.49,1.549,1.891],
   [-6.138,3.581,.496,1.481,1.758],[-3.25,3.149,.321,1.371,1.51],[-1.122,2.849,.161,1.217,1.322],
   [1.449,2.612,-.092,.959,.934],[3.612,2.373,-.359,.564,.653],[4.891,2.214,-.493,.38,.427]
  ],coal,.542,28)
  for(const [a,b,c] of [[-12.522,-10.894,ash],[-10.763,-7.703,tungsten],[-7.582,-4.846,steel],[-4.724,-2.107,tungsten],[-1.983,.864,red],[.948,3.149,ash],[3.246,4.639,tungsten]]){
   capCourse(casing,a,b,-.419,.361,.093,c,.423,.417,1)
   capCourse(casing,a,b,.376,.86,.118,c,-.79,-.831,3)
   capCourse(casing,a,b,.898,1.34,.043,steel,.317,.318,2)
   capCourse(casing,a,b,1.39,1.951,.113,c,-.471,-.401,1)
   if(D&&a<0){
    const u=a+.471,v=b-.05
    const q=[casing(u,1.366,.137),casing(u-.351,.872,.172),casing(v-.331,.872,.179),casing(v,1.366,.152)]
    const port=slab(q,ash,.061)
    const intake=slab(patch(port,.081,.076,.864,.949),black,.074)
    for(let j=0;j<9;j++)slab(patch(intake,.063,.031+j*.106,.956,.076+j*.106),j===4?brass:steel,.058)
    stripes(patch(port,.914,.117,.984,.891,.017),11)
    rod(casing(a+.212,.617,.156),casing(a+.556,.919,.249),.077,steel,.093)
   }
  }
  capCooler(3.872,1.713,-9.029,1.316,-.56)
  capCooler(3.55,-1.018,-10.167,1.022,-2.515)
  capEngine(3.361,.094,-13.886,1.327)
  capEngine(1.406,-1.481,-13.349,.976)
  capEngine(1.639,1.814,-13.104,.831)
  capRack(3.686,2.173,-5.823,1.229,.299)
  capRack(3.218,1.948,-3.226,.993,.246)
  capTurret(2.763,1.499,-.141,.963)
  capTurret(2.086,1.531,3.667,.813)
  if(D){
   for(let i=0;i<4;i++){
    const x=2.941+.334*i,y=1.206-i*.136
    pipe([[x,y,-13.489],[x+.356,y+.629,-12.394],[x+.611,y+.735,-11.939],[x+.807,y+.793,-10.629]],.104,i===1?brass:steel)
    rod([x+.403,y+.637,-12.311],[x+.526,y+.66,-12.082],.144,iron)
    pipe([[x,-1.018,-13.344],[x+.059,-1.289,-12.514],[x+.129,-1.388,-11.725],[x+.201,-1.447,-10.703]],.089,i===2?brass:steel)
   }
   for(let i=0;i<4;i++){
    const z=-9.973+i*.728
    hull([[z-.289,1.904,2.327,.344,.322],[z+.243,1.879,2.391,.371,.364]],iron)
    const q=[[1.531,2.681,z-.228],[1.517,2.77,z+.174],[2.224,2.77,z+.174],[2.237,2.681,z-.228]]
    const lid=slab(q,ash,.037)
    stripes(patch(lid,.687,.103,.886,.902,.019),6)
    rod([2.248,2.583,z-.159],[2.248,2.583,z+.159],.094,steel)
   }
   for(let i=0;i<5;i++){
    const z=-8.995+1.866*i
    const a=keel(z,1.094,.067),b=casing(z,1.609,.042)
    const u=keel(z+.25,1.152,.041),w=casing(z+.249,1.626,.056)
    rod(a,b,.103,brass)
    rod(u,w,.151,steel)
    for(const t of [.069,.793]){
     rod(mix(a,b,t),mix(a,b,t+.104),.149,iron)
     rod(mix(u,w,t),mix(u,w,t+.138),.195,ash)
    }
   }
  }
 })
 capEngine(0,.216,-14.454,1.617)
 // Toothed restraint collar around the fixed forward driver.
 place([0,-.281,15.57],O,1,()=>{
  const n=D?32:8
  rod([0,0,-1.423],[0,0,.664],1.166,iron,.941,n)
  hoop([0,0,.426],[0,0,1.06],.992,.872,.761,steel,n)
  hoop([0,0,.776],[0,0,1.142],.734,.726,.868,iron,n)
  rod([0,0,.697],[0,0,.751],.689,black,.683,n)
  hoop([0,0,.776],[0,0,.824],.513,.491,.72,hotRed,n)
  if(D){
   hoop([0,0,.856],[0,0,.91],.351,.324,.783,brass,28)
   rod([0,0,.741],[0,0,.817],.189,furnace,.14,20)
   for(let j=0;j<16;j++)place(O,[0,0,j*PI/8],1,()=>{
    rod([0,.97,.104],[0,.827,1.02],.056,steel,.041,8)
    block(0,.762,1.148,.151,.137,.077,j%4?ash:brass)
    block(0,.587,.916,.042,.063,.267,brass)
   })
  }
 })
 capTower(0,3.101,-5.393,1.267)
 capTurret(0,3.123,-1.138,1.74,true)
 capTurret(0,2.077,3.442,1.449,true)
 capTurret(0,1.243,7.491,1.263,true)
 capTurret(0,.833,11.184,1.031,true)
 if(D){
  for(let i=0;i<8;i++){
   const z=-9.167+i*2.518
   const q=[keel(z,2.327,.118),keel(z,1.673,.117),keel(z+1.936,1.673,.132),keel(z+1.936,2.327,.133)]
   const hatch=slab(q,ash,.064)
   const inset=slab(patch(hatch,.075,.066,.924,.917),coal,.063)
   for(let j=0;j<7;j++)slab(patch(inset,.113,.053+j*.131,.879,.129+j*.131),j===1?brass:steel,.052)
  }
 }
}

// Civilian harbor ferry. The low lift ducts leave a continuous view out of
// the gallery, and the two aft bells flank a clear path to the boarding ramp.
export function buildFerry(detail=true){
 D=detail;seed=871;root=new T.Group()
 root.name='Cairn Combine • Keelhaul'
 batch={colors:new Map()};batches=[batch];M=new T.Matrix4();reversed=false
 const blue=0x126c9b,mark=0xc1bdac,lamp=0xffc270,pane=0xf49748,
  tint=0x6c341a,beacon=0x5ad0ff,armor=0x474d4d
 const fanX=2.749,fanZ=-.321,fanY=-.119
 const jetX=1.546,jetY=-.057
 function warning(q,n){
  face(q,black)
  for(let j=0;j<n;j++){
   const a=j/n
   face([[a,0],[a+.54/n,0],[a+.98/n,1],[a+.44/n,1]].map(([s,t])=>
    plus(sample(q,s,t),mul(norm(q),.006))),0xdc8d24)
  }
 }
 function grille(q,n,accent=false){
  const frame=slab(q,steel,.037,.032)
  const bay=slab(patch(frame,.028,.059,.972,.941),black,.019,.013)
  if(accent)face(patch(bay,.062,.2,.938,.42,.004),flareRed)
  for(let i=0;i<n;i++){
   const blade=patch(bay,(i+.16)/n,.049,(i+.61)/n,.969,.009)
   if(D)slab(blade,iron,.037,.045)
   else face(blade,ash)
  }
 }
 function windowRow(q,n,bridge=false){
  const sill=slab(patch(q,.007,.032,.993,.966),iron,.036,.02)
  const socket=slab(patch(sill,.009,.047,.991,.942),black,.028,.01)
  face(patch(socket,.005,.06,.995,.116,.005),brass)
  for(let i=0;i<n;i++){
   const a=(i+.071)/n,b=(i+.929)/n
   const rim=slab(patch(socket,a,.145,b,.928),steel,.033,.048)
   const window=slab(patch(rim,.045,.055,.955,.954),bronze,.014,.035)
   const lit=bridge||i%4===2?pane:lamp
   face(patch(window,.041,bridge?.42:.169,.959,.904,.004),lit)
   if(D){
    face(patch(window,.041,.062,.959,bridge?.4:.144,.004),tint)
    face(patch(window,.041,.866,.959,.939,.006),lamp)
    if(!bridge){
     face(patch(window,.041,.155,.959,.323,.008),pane)
     slab(patch(window,.019,.288,.981,.336,.013),brass,.013,.028)
     if(i%4===2)slab(patch(window,.487,.317,.545,.987,.014),coal,.012,.01)
    }
    if(bridge){
     slab(patch(window,.568,.004,.601,.993,.012),coal,.026,.034)
     face(patch(window,.056,.113,.947,.245,.009),shade)
    }
    if(i>0)slab(patch(socket,(i-.036)/n,-.019,(i+.036)/n,1.022),ash,.072,.04)
   }
  }
 }
 // The gallery is a succession of raked rings. Every window is inset on
 // the corresponding wall, so the cockpit stays aligned with its visor.
 function gallery(){
  const plans=[
   [.155,1.021,4.846,1.405,4.304,1.634,2.79,-2.237,1.366,-3.17,.943,-4.091],
   [.383,1.014,4.831,1.41,4.25,1.635,2.747,-2.221,1.358,-3.139,.956,-4.066],
   [1.148,.901,3.992,1.245,3.561,1.351,2.51,-2.22,1.147,-3.068,.751,-3.625],
   [1.296,.947,4.106,1.323,3.61,1.436,2.568,-2.309,1.223,-3.163,.796,-3.689],
   [1.497,.791,3.827,1.071,3.395,1.2,2.423,-2.239,1.024,-3.022,.722,-3.547]
  ]
  const rings=plans.map(([y,x,z,a,b,w,f,t,c,d,k,l])=>{
   const right=[[x,y,z],[a,y,b],[w,y,f],[w,y,t],[c,y,d],[k,y,l]]
   return right.concat(right.slice().reverse().map(([x,y,z])=>[-x,y,z]))
  })
  for(let j=0;j<rings.length-1;j++){
   const low=rings[j],high=rings[j+1]
   for(let i=0;i<low.length;i++){
    const k=(i+1)%low.length,q=[low[i],low[k],high[k],high[i]]
    const zone=Math.min(i,10-i),front=i===11
    if(D||j!==1||zone!==4)face(q,coal)
    if(j===1){
     if(front||zone<3)windowRow(q,front?3:zone===2?10:zone===1?2:1,front||zone<2)
     else if(zone===3)grille(patch(q,.06,.084,.94,.914),6)
     else if(i===5){
      const rear=slab(patch(q,.013,.046,.985,.942),ash,.048,.017)
      const recess=slab(patch(rear,.161,.177,.841,.867),iron,.039,.037)
      const beaconStrip=slab(patch(recess,.081,.146,.921,.829),black,.034,.031)
      for(let j=0;j<5;j++){
       const u=.038+.191*j
       face(patch(beaconStrip,u,.212,u+.157,.769,.007),j===0||j===4?flareRed:pane)
      }
     }else panel(q,ash,.042)
    }else if(j===0){
     const rim=slab(patch(q,.012,.017,.988,.958),zone===3?steel:armor,.052,.032)
     if(front)warning(patch(rim,.134,.13,.866,.868,.01),9)
     if(zone===2){
      for(let u of [.034,.778])face(patch(rim,u,.31,u+.191,.696,.008),mark)
     }
    }else{
     const crown=slab(patch(q,.008,.023,.992,.977),j===2?iron:zone===3?blue:tungsten,.037,.029)
     if(j===2&&zone===2){
      face(patch(crown,.035,.15,.965,.285,.004),brass)
      for(let v of [.067,.451,.84])face(patch(crown,v,.39,v+.083,.779,.006),lamp)
     }
    }
   }
  }
  face(rings.at(-1),iron)
  face(rings[0].slice().reverse(),iron)
 }
 function roof(){
  // A registration chevron on the forward cowl matches the berth doors.
  hull([[2.039,0,1.527,.973,.119,.32],[2.91,0,1.566,1.015,.151,.29],
   [3.711,0,1.506,.793,.097,.245]],iron,(i,j)=>i===0?blue:i===1||i===7?ash:iron,.024)
  const q=[[.629,1.709,2.914],[-.629,1.709,2.914],[-.539,1.597,3.69],[.539,1.597,3.69]]
  const badge=slab(q,blue,.057,.018)
  for(let j=0;j<3;j++){
   const u=.127+.052*j
   face(patch(badge,u,.639,u+.036,.771,.007),mark)
  }
  both(()=>{
   const stripe=[[.471,.719],[.143,.331],[.143,.106],[.471,.493]]
   face(stripe.map(([u,v])=>plus(sample(badge,u,v),mul(norm(badge),.007))),mark)
   block(.831,1.648,2.512,.138,.062,.481,iron)
   block(.831,1.683,2.512,.063,.016,.361,beacon)
  })
  hull([[-3.473,0,1.44,.634,.112],[-2.809,0,1.489,.91,.181],
   [-2.132,0,1.5,.94,.204],[-1.506,0,1.502,.914,.137]],iron,armor,.022)
  grille([[-.609,1.704,-2.08],[-.608,1.676,-2.761],[.608,1.676,-2.761],[.609,1.704,-2.08]].reverse(),9,true)
  // Roof escape latch and paired guardrails above the evacuation doors.
  place([0,1.645,-3.019],[-.146,0,0],1,()=>{
   const n=D?26:10
   rod([0,-.136,0],[0,.058,0],.303,iron,.271,n)
   rod([0,.055,0],[0,.094,0],.249,steel,.232,n)
   hoop([0,.056,0],[0,.114,0],.207,.202,.792,brass,n)
   block(0,.106,0,.193,.037,.077,black)
   if(D)for(let i=0;i<8;i++)place(O,[0,i*PI/4,0],1,()=>{
    rod([.238,.071,0],[.238,.105,0],.018,coal,.016,6)
   })
  })
  for(let j=0;j<4;j++){
   const z=-1.521+.871*j
   hull([[z,0,1.486,1.013,.111,.345],[z+.188,0,1.512,1.057,.156,.316],
    [z+.799,0,1.497,1.021,.131,.316]],iron,(i)=>i===0?j===2?ash:armor:i===1||i===7?tungsten:iron,.023)
   both(()=>{
    const q=[[.617,1.657,z+.259],[.217,1.657,z+.259],[.217,1.624,z+.728],[.617,1.624,z+.728]]
    const frame=slab(q,coal,.047,.063)
    const paneFrame=slab(patch(frame,.064,.064,.932,.933),brass,.018,.029)
    face(patch(paneFrame,.082,.051,.923,.937,.006),glass)
    face(patch(paneFrame,.081,.407,.924,.879,.011),pane)
    if(D)slab(patch(paneFrame,.461,.019,.532,.976,.016),steel,.014)
   })
  }
  both(()=>{
   for(const z of [-2.239,-.897,.441,1.779]){
    hull([[z,1.049,1.448,.168,.132],[z+1.217,1.049,1.466,.159,.128]],
     iron,(i)=>i===0?steel:i===1?armor:ash,.017)
    if(D)for(let k=0;k<2;k++)block(1.052,1.611,z+.147+k*.936,.149,.055,.069,iron)
   }
   pipe([[.874,1.478,-3.092],[1.009,1.645,-2.783],[1.009,1.662,-2.274],[.989,1.533,-2.056]],.044,brass)
   rod([.805,1.524,-2.119],[.805,1.816,-2.119],.11,iron,.096,8)
   joint('pulse',[.805,1.852,-2.119],()=>{
    rod([.805,1.808,-2.119],[.805,1.896,-2.119],.088,flareRed,.079,8)
   })
   rod([.805,1.892,-2.119],[.805,1.926,-2.119],.092,steel,.083,8)
   pipe([[1.048,1.522,1.489],[1.048,1.742,1.602],[1.028,1.742,2.556],[.976,1.542,2.687]],.037,brass)
   if(D){
    rod([1.05,1.458,2.067],[1.038,1.747,2.067],.025,steel,.031,8)
    for(let j=0;j<3;j++){
     const z=1.468+j*.544
     block(1.056,1.591,z,.146,.104,.087,coal)
    }
   }
  })
 }
 function carbody(){
  hull([[-4.495,0,-.324,1.117,.794,.279],[-3.613,0,-.421,1.418,.905,.3],
   [-2.538,0,-.492,1.517,.914,.326],[-1.022,0,-.492,1.532,.898,.322],
   [1.107,0,-.492,1.532,.898,.322],[2.53,0,-.454,1.508,.861,.322],
   [3.534,0,-.38,1.465,.786,.345],[4.178,0,-.316,1.345,.687,.324],
   [4.888,0,-.177,1.068,.538,.226]],coal,
   (i,j)=>i===0?iron:i===4?ash:i===2||i===6?j===6?blue:armor:steel,.032)
  hull([[-3.697,0,-1.125,.689,.153],[-2.392,0,-1.295,.748,.178],
   [1.944,0,-1.255,.747,.165],[3.55,0,-.983,.663,.19]],coal,iron,.026)
  both(()=>{
   // The forward doors clear the fan shrouds and land over a folding tread.
   place([1.509,-.382,1.954],[0,PI*.5,0],1,()=>{
    pod(0,.026,.009,1.112,1.246,.141,iron,.123)
    for(let s of [-1,1]){
     pod(s*.242,.03,.077,.46,1.124,.101,ash,.113)
     pod(s*.236,.288,.129,.347,.375,.066,black,.229)
     pod(s*.236,.29,.161,.277,.304,.031,pane,.169)
     if(D){
      block(s*.24,-.221,.14,.362,.389,.061,armor)
      block(s*.065,-.008,.159,.044,.137,.083,brass)
      for(let i=0;i<3;i++)block(s*.24,-.321+i*.097,.176,.266,.028,.031,iron)
     }
    }
    block(0,-.605,.084,1.235,.114,.429,iron)
    if(D)for(let j=0;j<3;j++)block(0,-.547,.116+.083*j,1.149,.042,.032,steel)
    warning([[-.545,-.649,.309],[.545,-.649,.309],[.545,-.557,.309],[-.545,-.557,.309]],8)
    for(let x of [-.531,.531]){
     rod([x,-.38,.097],[x,.409,.097],.031,brass,.031,D?9:4)
     block(x,.4,.083,.067,.165,.154,iron)
     block(x,-.378,.082,.067,.118,.157,steel)
    }
   })
   for(let j=0;j<2;j++){
    const z=2.535+j*.467,x=1.443-.091*j
    hull([[z,x,-.337,.179,.519,.298],[z+.437,x-.071,-.29,.173,.495,.317]],
     coal,(i)=>i===2?j===0?blue:ash:i===1?steel:iron,.024)
    if(D){
     rod([x+.203,.052,z+.048],[x+.119,-.548,z+.339],.046,steel)
     rod([x+.199,.001,z+.087],[x+.168,-.25,z+.213],.072,brass)
    }
   }
   // The wing roots anchor to the lower pressure shell, below the windows.
   hull([[-2.116,1.449,-.37,.264,.457],[-1.452,1.582,-.269,.343,.433],
    [.6,1.604,-.224,.319,.395],[1.143,1.453,-.293,.242,.361]],iron,ash,.031)
   for(let s of [-1,1])place([1.278,-.199,fanZ],[0,PI/2,0],1,()=>{
    hull([[.061,s*1.32,-.121,.237,.36],[.581,s*1.098,.009,.296,.327],
     [1.425,s*1.026,.067,.193,.244]],coal,(i)=>i===0?blue:i===1?armor:iron,.025)
    if(D)escortPiston([s*1.494,-.25,.22],[s*1.138,-.066,1.452],.08)
   })
   // Armored cheek with inset running light and a crash rail.
   hull([[3.427,1.305,-.265,.242,.411],[4.199,1.278,-.181,.233,.385],
    [4.871,.998,-.126,.201,.326]],iron,(i)=>i===2?blue:i===1?tungsten:ash,.024)
   pod(1,-.129,4.914,.361,.528,.104,iron,.29)
   pod(1,-.094,4.965,.26,.322,.044,black)
   for(let i=0;i<2;i++)block(1,-.169+i*.148,4.991,.212,.101,.018,lamp)
   if(D){
    for(let s of [-1,1])rod([.871,s*.184-.1,4.823],[.871,s*.184-.1,4.989],.023,steel,.018,7)
    // Recessed tie-down sockets and the flexible conduit under each cheek.
    place([1.416,-.153,4.526],[0,1.174,0],1,()=>{
     rod([0,0,-.052],[0,0,.034],.148,iron,.129,12)
     hoop([0,0,.019],[0,0,.063],.111,.108,.674,steel,12)
     block(0,0,.062,.181,.029,.049,brass)
    })
    pipe([[1.331,-.764,3.614],[1.412,-.709,3.745],[1.39,-.68,4.078],[1.232,-.564,4.433]],.036,brass)
   }
   pipe([[.821,-.517,4.839],[1.13,-.471,4.825],[1.463,-.524,4.143],
    [1.501,-.577,3.703],[1.409,-.618,3.496]],.069,iron)
  })
  pod(0,-.177,4.894,1.556,.617,.113,armor,.182)
  place([0,0,4.947],O,[1,1,.48],()=>grille([[-.692,-.401,0],[.692,-.401,0],[.692,.049,0],[-.692,.049,0]],13))
  hull([[4.079,0,-.874,.698,.21],[4.734,0,-.599,.903,.17],
   [4.986,0,-.502,.796,.124]],iron,(i)=>i===0?armor:ash,.02)
  if(D)for(let i=0;i<6;i++)block((i-2.5)*.21,-.512,4.989,.149,.073,.016,steel)
 }
 function undercarriage(){
  both(()=>{
   for(let z of [-2.436,2.176])place([1.029,0,z],O,1,()=>{
    hull([[-.752,.087,-1.743,.21,.124],[-.473,.102,-1.787,.242,.121],
     [.501,.102,-1.787,.242,.121],[.788,.083,-1.701,.166,.095]],iron,
     (i)=>i===0?steel:i===2?armor:null,.017)
    block(.102,-1.889,.011,.343,.074,1.144,black)
    escortPiston([.17,-.859,.221],[.042,-1.756,-.17],.154)
    escortPiston([-.164,-1.176,-.379],[.093,-1.746,.287],.111,steel)
    if(D){
     escortBearing(.247,-1.711,.136,.183)
     for(let i=0;i<6;i++)block(.316,-1.807,(i-2.5)*.177,.096,.102,.089,black)
    }
   })
   if(D){
    pipe([[.811,-1.25,-2.489],[.831,-1.389,-2.166],[.873,-1.396,1.847],[.879,-1.225,2.377]],.049,brass)
    for(let i=0;i<6;i++)block(.853,-1.373,-1.988+i*.724,.177,.16,.09,iron)
   }
  })
  pod(0,-1.428,-.218,1.248,.114,4.807,iron,.161)
  for(let i=0;i<8;i++){
   const z=-2.562+.598*i
   const q=[[-.581,-1.48,z],[.581,-1.48,z],[.581,-1.48,z+.527],[-.581,-1.48,z+.527]]
   const plate=slab(q,i===1||i===6?steel:ash,.066,.069)
   if(D)for(let j of [.146,.774])slab(patch(plate,j,.032,j+.046,.971),iron,.027,.02)
  }
 }
 function turbine(){
  place([fanX,fanY,fanZ],O,.943,()=>{
   liftFan(0,0,0)
   // Paired blue service lids at the front and rear of the cold duct.
   for(let s of [-1,1])place(O,[0,s*PI/2,0],1,()=>{
    escortLathe([[.927,.322,blue],[.959,.387,blue],[1.099,.35,blue],[1.176,.244,blue],
     [1.224,.091,iron],[1.224,-.174,ash],[1.147,-.236,coal],[1.081,-.178,iron],[.927,.322]],D?12:5,-.353,.377,.2,true)
    escortLathe([[.967,.395,mark],[1.066,.369]],D?9:4,-.28,.29,.2)
    escortLathe([[1.199,.214,black],[1.244,.09]],D?8:4,-.184,.174,.2)
    escortLathe([[1.221,.176,beacon],[1.239,.128]],D?8:4,-.152,.142,.2)
   })
   if(!D){
    for(let i=0;i<9;i++)place(O,[0,i*TAU/9,0],1,()=>{
     const vane=[[.175,-.173,.029],[.782,-.188,.252],[.795,-.178,.152],[.17,-.136,-.025]]
     slab(vane,iron,.037,.041)
     face(patch(vane,.85,.08,.99,.927,.049),brass)
    })
    escortLathe([[.822,.312,yellow],[.916,.354]],21)
    escortLathe([[1.063,.366,steel],[1.133,.289,ash],[1.229,.101]],21)
   }
  })
 }
 function stern(){
  // Captive split doors slide behind the parallel runner tracks.
  place([0,-.112,-4.46],[0,PI,0],1,()=>{
   pod(0,0,.034,1.93,2.091,.239,iron,.131)
   pod(0,-.063,.171,1.738,1.941,.149,black,.137)
   both(()=>{
    pod(.388,-.103,.232,.718,1.667,.089,armor,.127)
    block(.089,-.139,.299,.083,1.456,.066,steel)
    block(.691,-.137,.291,.039,1.222,.041,brass)
    for(let j=0;j<5;j++)block(.39,-.746+j*.237,.281,.491,.058,.043,iron)
    pod(.377,.456,.281,.482,.253,.07,black,.139)
    block(.377,.456,.329,.374,.151,.029,lamp)
    block(.829,.027,.231,.063,1.221,.063,beacon)
    if(D){
     for(let j=0;j<3;j++)block(.781,-.759+j*.635,.289,.173,.125,.109,steel)
     escortPiston([.904,.496,.196],[.923,-.947,.254],.061,black)
    }
   })
   pod(0,.984,.167,1.891,.335,.281,blue,.145)
   warning([[-.769,.889,.317],[.769,.889,.317],[.769,1.064,.317],[-.769,1.064,.317]],10)
   pod(0,-1.069,.116,1.918,.208,.673,ash,.193)
   if(D)for(let i=0;i<6;i++)block(0,-.966,.013+i*.073,1.719,.038,.035,steel)
  })
  both(()=>{
   hull([[-4.314,jetX,-.049,.668,.71,.44],[-3.873,1.631,.041,.764,.831,.451],
    [-2.739,1.744,.054,.722,.821,.44],[-2.076,1.789,.016,.609,.686,.391],
    [-1.662,1.683,-.022,.382,.438,.36]],iron,
    (i,j)=>i===0?armor:i===1||i===3?steel:i===2?j===2?blue:ash:iron,.033)
   drive(jetX,jetY,-4.619,.635,beacon)
   if(D)place([jetX,jetY,-4.909],O,1,()=>{
    rod([0,0,.101],[0,0,-.079],.121,coal,.094,16)
    rod([0,0,-.074],[0,0,-.086],.074,beacon,.061,14)
    for(let i=0;i<6;i++)place(O,[0,0,TAU*i/6],1,()=>{
     rod([0,.082,-.047],[0,.349,-.044],.013,iron,.023,6)
    })
   })
   hull([[-4.508,1.516,.523,.331,.207,.296],[-3.753,1.616,.873,.461,.348,.373],
    [-2.914,1.704,.912,.426,.345,.392],[-2.212,1.716,.568,.343,.282,.311]],
    iron,(i)=>i===0||i===1?armor:i===2?blue:ash,.027)
   const q=[[2.007,1.246,-3.653],[1.357,1.246,-3.653],[1.391,1.274,-2.984],[2.059,1.274,-2.984]]
   grille(q,7,true)
   const tie=[[2.157,.474,-3.626],[2.346,.51,-3.498],[2.425,.478,-2.721],[2.338,.246,-2.293],[2.118,.191,-1.965]]
   pipe(tie,.064,brass)
   place([2.453,.049,-3.337],[0,1.669,0],1,()=>{
    pod(0,0,.004,1.043,.757,.181,iron,.158)
    grille([[-.438,-.241,.089],[.438,-.241,.089],[.438,.244,.089],[-.438,.244,.089]],8,true)
    warning([[-.409,-.343,.101],[.409,-.343,.101],[.409,-.261,.101],[-.409,-.261,.101]],6)
   })
   if(D){
    for(let h of [.431,-.326])pipe([[2.076,h,-4.135],[2.201,h,-3.877],[2.337,h,-2.786],[2.259,h,-2.618]],.039,iron)
    for(let i=0;i<2;i++){
     const x=1.482+.203*i
     rod([x,.558,-4.564],[x,1.04,-3.72],.063,coal,.084,8)
    }
   }
  })
 }
 place(O,O,.1,()=>{
  carbody()
  gallery()
  roof()
  both(turbine)
  stern()
  undercarriage()
 })
 finish()
 // Shipyard joints store vertices in bind space. Drive nodes instead expose
 // their world origin as the pivot to both battle and shadow passes.
 let rotor=0,light=0
 for(const child of root.children){
  if(!child.userData.motion)continue
  child.position.fromArray(child.userData.pivot)
  const pulse=child.userData.motion==='pulse'
  child.name=pulse?'Beacon'+light++:'Impeller'+rotor++
  child.userData={drive:pulse?'pulse':'fan'}
  const {x,y,z}=child.position
  for(const {geometry} of child.children)geometry.translate(-x,-y,-z)
 }
 for(const side of [-1,1]){
  const wake=new T.Object3D()
  wake.name='Wake'+(side<0?0:1)
  wake.position.set(side*jetX*.1,jetY*.1,-.5)
  root.add(wake)
 }
 // Compare the authored colors directly. Converting linear pigments back
 // to 8-bit hex can lose a channel step when color management is enabled.
 const lamps=[[new T.Color(lamp),0xffa34c,.79],[new T.Color(pane),0xff701e,.76],
  [new T.Color(beacon),0x009cff,1.59]]
 root.traverse(m=>{
  if(!m.isMesh)return
  const mat=m.material
  for(const [color,emit,power] of lamps)if(mat.color.equals(color)){
   mat.emissive.setHex(emit)
   mat.emissiveIntensity=power
   mat.metalness=.16
   mat.roughness=.219
  }
 })
 return finishCairn(root,detail)
}
