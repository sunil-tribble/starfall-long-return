import { finishCairn } from '../../../src/armada/cairn.js';
import { smoothHardSurface } from './cairn-ceramic.js';
// The Cairn yards. Length increases toward the bow. Dimensions are local to each hull.
const T = globalThis.THREE
const PI=Math.PI, TAU=2*PI, Y=[0,1,0], Z=[0,0,1], O=[0,0,0]
const pewter=0x475166, tungsten=0x283344, ash=0x151e2c, paleIron=0x8b9197
const red=0x691e21, vermilion=0x9d3428, yellow=0xaa7652, gold=0x84654a
const black=0x03060b, coal=0x0a1019, iron=0x1a2230, steel=0x373f4c, edge=0x717c88, brass=0x806554, grime=0x584335
const hotRed=0xff4a0c, furnace=0xffb543, flareRed=0xff6914, bronze=0x53200a, glass=0x140f1a, shade=0x05101d
const bone=0xada492
const ceramic=[tungsten,pewter,ash,paleIron], alloy=[iron,steel,edge,brass,black,coal]
let D, root, batches, batch, M, reversed, seed, jetShell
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
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));smoothHardSurface(geo)
   if(!mats.has(color)){
    const emit=[hotRed,furnace,flareRed].includes(color), metal=alloy.includes(color), polished=[glass,bronze,shade].includes(color)
    mats.set(color,new T.MeshStandardMaterial({
     color,metalness:polished?.32:metal?.58:.12,roughness:polished?.105:metal?.48:.68,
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
function jetBegin(){jetShell=new Map()}
function jetFinish(){
 for(let [color,b] of jetShell){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  geo.setIndex(b.idx)
  smoothHardSurface(geo)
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

export const views=[[.676,.497],[.67,.47],[.655,.357],[.914,.344],[.541,.54],[.779,.394]]

// High-LOD service hardware is deliberately built into the existing colour
// batches.  These are functional load paths rather than surface noise: each
// run either braces a weapon/fan, carries coolant to a hot section, or gives
// a crew-accessible rail around a real service deck.  Keeping it here means
// a battle formation pays triangles, not a fresh draw-call family.
function flightHardware(index){
 if(!D)return
 // This pass runs after a craft closes its jet shell batch, so retain a
 // standalone cylinder implementation rather than reopening that builder.
 const piston=(a,b,r)=>{
  const at=t=>mix(a,b,t)
  rod(a,b,r*.56,steel,r*.56,9)
  rod(at(.045),at(.52),r,iron,r*.9,10)
  rod(at(.11),at(.19),r*1.04,brass,r*1.04,10)
  rod(at(.5),at(.57),r*.97,edge,r*.97,10)
  rod(at(.81),at(.96),r*.88,coal,r*.88,9)
 }
 const hose=(points,r,m)=>pipe(points,r,m,8)
 const bus=(x,y,a,b,r=.047)=>{
  rod([x,y,a],[x,y,b],r,steel,r*.72,8)
  for(let z=a+.16;z<b-.08;z+=.29)rod([x,y-.018,z],[x,y+.09,z],r*.57,brass,r*.57,7)
 }
 const rail=(x,y,a,b)=>{
  rod([x,y,a],[x,y,b],.034,steel,.027,7)
  for(let z=a;z<=b+.001;z+=.34)rod([x,y-.12,z],[x,y,z],.025,iron,.025,7)
 }
 if(index===0)both(()=>{
  // Kestrel's guns now visibly hang from two shock-isolated wing roots.
  piston([1.31,.041,.824],[1.86,.105,1.537],.064)
  piston([1.48,.064,-.584],[2.17,.106,.034],.057)
  hose([[1.206,.211,-1.814],[1.43,.335,-1.346],[1.604,.249,-.522],[1.884,.157,.041]],.034,steel)
  rail(1.076,.587,-1.566,-.412)
 })
 else if(index===1)both(()=>{
  // Bomb-bay pressure pipes and a positive mechanical release rail.
  bus(1.153,-.613,-2.686,.592,.054)
  piston([1.384,-.562,-1.892],[1.88,-.913,-.977],.071)
  hose([[1.099,.126,-3.28],[1.42,.275,-2.391],[1.602,.112,-.873],[1.506,-.113,.37]],.043,brass)
  rail(1.026,.259,-2.272,.418)
 })
 else if(index===2)both(()=>{
  // Liftgate's cargo tunnel gets handrails and paired ramp locking cylinders.
  rail(1.103,-1.727,-2.218,2.498)
  piston([1.263,-1.59,1.664],[1.36,-2.286,2.817],.068)
  piston([1.474,-1.604,-1.932],[1.528,-2.18,-2.913],.058)
  hose([[1.118,-.775,-2.097],[1.392,-1.102,-1.202],[1.438,-1.098,.884],[1.29,-.834,1.873]],.048,steel)
 })
 else if(index===3)both(()=>{
  // Lanyard's mast is a pressure-bearing weapons bus, not a decorative sail.
  bus(1.129,.031,-3.694,.996,.053)
  piston([1.208,-.408,-2.357],[1.541,-.911,-1.247],.066)
  hose([[1.052,.487,-3.611],[1.297,.631,-2.611],[1.38,.416,-1.182],[1.265,.132,.317]],.047,brass)
  rail(1.203,.417,-2.994,-.613)
 })
 else if(index===4)both(()=>{
  // Drydock's flight deck has a flush arrestor/service rail and turret feeds.
  rail(3.072,1.127,-7.404,7.492)
  bus(3.457,-.703,-5.906,5.697,.068)
  piston([3.355,.653,-2.215],[4.111,1.227,-1.371],.081)
  hose([[3.237,.93,-8.019],[3.566,1.132,-5.921],[3.533,.912,-3.678],[3.217,.651,-1.634]],.058,steel)
 })
 else if(index===5)both(()=>{
  // Deadweight exposes the accelerator's coolant manifolds and rail clamps.
  bus(2.866,-1.392,-10.428,8.927,.077)
  rail(2.645,.836,-8.994,8.955)
  piston([3.009,-1.208,-7.606],[3.596,-.55,-6.204],.091)
  hose([[2.707,.515,-10.163],[3.091,.716,-7.912],[3.266,.482,-4.516],[3.015,.109,-1.337]],.067,brass)
 })
}

export function build(index,detail=true){
 D=detail;seed=442+index;root=new T.Group()
 batches=[];batch={colors:new Map()};batches.push(batch);M=new T.Matrix4();reversed=false
 ;[kestrel,kilnhammer,liftgate,lanyard,drydock,deadweight][index]()
 flightHardware(index)
 return finishCairn(finish(),detail)
}

// Choose the metal at the ridge, chine and keel of each station. Keep the
// structure visible through the gaps where adjacent courses change rake.
function armor(rows,top=tungsten,cheek=ash,lip=steel,depth=.032){
 return hull(rows,coal,(i,j)=>{
  if(i===0)return top
  if(i===1||i===7)return j%3===2?pewter:lip
  if(i===2||i===6)return cheek
  return i===4?ash:iron
 },depth)
}

// A folded spar has a chisel edge, a faceted crown and a separate
// trailing control surface. Thickness tapers toward the outer point.
// Corners run from the leading root out to the tip and back along the cut.
function foil(q,h,color=tungsten,band=null,style=0){
 const n=norm(q)
 const vertex=(u,v,e)=>plus(sample(q,u,v),mul(n,e*h*(1-.79*u)))
 const rails=[[0,.054],[.116,.69],[.28,1],[.81,.47],[1,.065]]
 for(const side of [1,-1]){
  let last
  for(let k=0;k<rails.length;k++){
   const [v,e]=rails[k], pair=[0,1].map(u=>vertex(u,v,side*e))
   if(last){
    const strip=[...last,...pair.slice().reverse()]
    const upper=side>0?strip:strip.slice().reverse()
    face(upper,k===1?edge:k===2?steel:k===4?iron:color)
    if(k===3){
     if(band)face(patch(upper,.711,.011,.781,.98,.003),band)
     if(!D){last=pair;continue}
     const cuts=style?[.01,.319,.591,.876,.993]:[.009,.318,.762,.994]
     for(let j=1;j<cuts.length;j++){
      const r=cuts[j-1],s=cuts[j],skew=(j%2?.043:-.039)
      const shell=[[r+.003,.019],[s-.003,.019],[Math.min(.998,s-.004+skew),.969],[Math.max(.002,r+.005-skew),.969]]
       .map(([u,t])=>sample(upper,u,t))
      const plate=panel(shell,j===2&&style?ash:color,Math.min(.017,h*.12))
      if(j===2&&style){
       const well=slab(patch(plate,.08,.204,.766,.745,.002),black,.012)
       for(let a=0;a<8;a++){
        const t=.023+a*.121
        slab(patch(well,t,.064,t+.061,.936),a===6?red:steel,.014)
       }
      }
      if(j===cuts.length-1&&band){
       face(patch(plate,.024,.011,.203,.986,.004),band)
       face(patch(plate,.226,.021,.255,.961,.004),bone)
      }
     }
    }else if(D&&k===2){
     face(patch(upper,.007,.71,.976,.827,.003),coal)
     for(let j=0;j<4;j++){
      const a=.056+j*.033
      face(patch(upper,a,.173,a+.013,.521,.005),j===2?bone:iron)
     }
    }
   }
   last=pair
  }
 }
 for(let i=1;i<rails.length;i++)for(const u of [0,1]){
  const [v,e]=rails[i-1],[w,f]=rails[i]
  const cap=[vertex(u,v,e),vertex(u,w,f),vertex(u,w,-f),vertex(u,v,-e)]
  face(u?cap.reverse():cap,iron)
 }
 for(const [v,e] of [rails[0],rails.at(-1)]){
  const edgeLine=[vertex(0,v,e),vertex(1,v,e),vertex(1,v,-e),vertex(0,v,-e)]
  face(v?edgeLine:edgeLine.reverse(),steel)
 }
}

// Follow the actual hull seam around a side or deck, including flared
// surfaces. The window, shutter and heat sink all share this socket.
function inset(q,count,light=flareRed,window=false,depth=.021){
 const seat=slab(patch(q,.047,.096,.953,.903,.014),iron,depth,.052)
 const well=slab(patch(seat,.023,.081,.977,.919,.002),black,depth*.4,.021)
 const glow=patch(well,.028,window?.21:.38,.973,window?.77:.653,.004)
 if(!D){
  face(glow,light)
  if(window)for(let i=1;i<count;i++)face(patch(glow,(i-.072)/count,0,(i+.074)/count,1,.004),coal)
  return
 }
 for(let i=0;i<count;i++){
  const a=(i+.08)/count,b=(i+.92)/count
  face(patch(glow,a,.078,b,.932,.003),window&&i%5===1?bronze:light)
  if(window){
   face(patch(glow,a,.765,b,.924,.005),furnace)
   slab(patch(well,a,.11,a+.064/count,.92,.002),steel,depth*.81)
  }else{
   const tooth=slab(patch(well,a,.037,b,.331,.001),steel,depth*.97)
   face(patch(tooth,.016,.122,.975,.385,.003),ash)
   slab(patch(well,a,.68,b,.956,.001),i%4?ash:tungsten,depth*.82)
  }
 }
 face(patch(well,.02,.037,.981,.083,.004),brass)
}
function course(rows,j,facet){
 const k=(facet+1)%8
 return [rows[j][facet],rows[j+1][facet],rows[j+1][k],rows[j][k]]
}
function grilleRow(rows,j,facet,n,light=flareRed,window=false){
 inset(patch(course(rows,j,facet),.016,.052,.984,.948,D?.059:0),n,light,window)
}

// A recessed thrust chamber with a blade-shaped magnetic shroud. Long
// cooling rails project past the bell to protect it during docking.
function reactor(x,y,z,r){
 capEngine(x,y,z,r)
 place([x,y,z],O,r,()=>{
  for(let j=0;j<6;j++)place(O,[0,0,(j+.5)*TAU/6],1,()=>{
   const fin=[[-.37,.88,1.87],[-.17,1.231,-.486],[.118,1.255,-.58],[.318,.891,1.862]]
   slab(fin,j%3?ash:tungsten,.121,.033)
   face(patch(fin,.144,.44,.899,.55,.139),j%2?steel:red)
   if(D){
    for(let i=0;i<3;i++)slab(patch(fin,.151+i*.114,.096,.224+i*.114,.331,.117),steel,.046)
    rod([0,1.054,1.884],[0,1.339,-.541],.04,brass,.022)
   }
  })
 })
}
function cradle(x,y,z,r){
 place([x,y,z],O,r,()=>{
  armor([[-2.213,0,.039,.061,.109],[-1.164,0,.106,.381,.311],[.521,0,.013,.463,.239],[2.188,0,-.116,.077,.084]],ash,iron)
  const panes=hull([[-1.76,0,.21,.11,.127,.553],[-.799,0,.393,.444,.299,.62],[.286,0,.34,.459,.288,.67],[1.454,0,.103,.303,.173,.62],[2.09,0,-.04,.034,.053,.34]],glass)
  both(()=>{
   foil([[.027,.688,-.687],[.389,.524,-.389],[.478,.274,-.647],[.082,.408,-1.647]],.057,ash)
   const rail=[[.087,.011,2.286],[.447,.148,.467],[.496,.199,-.914],[.289,.208,-1.723]]
   pipe(rail,.059,iron)
   pipe(rail.map(([x,y,z])=>[x+.032,y+.041,z]),.019,hotRed)
  })
  if(D)for(let j of [1,2]){
   for(let k=0;k<8;k++)slab(patch(course(panes,j,k),.013,.019,.047,.978,.007),iron,.017,.021)
  }
 })
}

// Tension rods and triangular housings across an open spar. The blade
// is clear of the load path so the hot headers remain visible in profile.
function conduit(a,b,r,n=7){
 const at=t=>mix(a,b,t)
 rod(a,b,r,iron,r,6)
 if(!D)return
 for(let i=0;i<n;i++){
  const t=(i+.12)/n
  rod(at(t),at(t+.59/n),r*1.33,i%4?steel:brass,r*1.23,8)
  rod(at(t+.48/n),at(t+.56/n),r*1.41,i%4?coal:red,r*1.42,8)
 }
}
function gills(a,b,h,slope,n,w){
 const at=t=>mix(a,b,t)
 conduit(a,b,w*1.6,n)
 for(let i=0;i<n;i++){
  const p=at((i+.34)/n),q=plus(p,[0,h,slope])
  rod(p,q,w,i%5?steel:brass,w*.65,5)
  if(D){
   rod(mix(p,q,.125),mix(p,q,.679),w*1.61,ash,w*1.14,7)
   rod(mix(p,q,.716),mix(p,q,.82),w*1.21,i%4?edge:flareRed,w,7)
  }
 }
}



// Kestrel Nine. A narrow central dart hangs between two independent
// gun carriages. The outboard scissors fold aft with the driven elevons.
function kestrel(){
 jetBegin()
 const prow=armor([
  [-4.63,0,.29,.111,.093],[-2.41,0,.33,.525,.556],[-.6,0,.244,.842,.569],
  [1.71,0,.08,.715,.514],[3.726,0,-.132,.564,.365],[5.11,0,-.205,.303,.188],[6.718,0,-.289,.025,.024]
 ],ash,tungsten)
 armor([[-3.68,0,-.127,.113,.147],[-1.067,0,-.206,.674,.433],[1.96,0,-.22,.424,.357],[5.684,0,-.326,.061,.047]],ash,iron)
 cradle(0,.405,2.392,1.036)
 for(const k of [2,6])grilleRow(prow,4,k,3,hotRed)
 both(()=>{
  // Triangular carry-through and a distinct shoulder intake displaced
  // above the rotary gun leave an open slot either side of the cockpit.
  foil([[.34,.097,2.05],[2.67,.111,.88],[2.982,.053,-1.797],[.321,.14,-3.961]],.349,ash,null,1)
  armor([[-4.162,1.394,.031,.635,.614],[-2.817,1.366,.041,.736,.762],[-1.046,1.345,.127,.795,.672],[.598,1.34,.062,.712,.497],[1.241,1.137,.044,.273,.249]],ash,iron)
  reactor(1.394,.029,-4.411,.727)
  // The dorsal rails and the fairing never cross the gun travel.
  const rail=armor([[-3.704,1.726,.457,.096,.071],[-1.538,1.809,.735,.431,.291],[.446,1.624,.588,.453,.318],[1.736,1.318,.221,.114,.046]],tungsten,ash)
  grilleRow(rail,1,0,7)
  const socket=armor([[-3.118,2.238,-.026,.096,.11],[-1.834,2.471,.024,.393,.421],[.51,2.439,-.134,.547,.531],[1.502,2.439,-.219,.394,.391]],tungsten,coal)
  grilleRow(socket,1,2,7)
  jetCannon(2.439,-.247,.983,1.193)
  foil([[1.873,.188,1.254],[2.266,.104,3.476],[2.823,.117,1.095],[2.484,.384,-1.972]],.185,ash,red)
  foil([[1.029,.163,1.731],[1.137,.092,3.891],[1.481,.13,1.899],[1.244,.36,-.731]],.133,tungsten)
  // Leading knife and separated outboard scissor.
  foil([[1.974,.102,1.03],[4.054,.161,.316],[4.309,.117,-1.638],[2.041,.19,-2.921]],.185,tungsten,null,1)
  foil([[3.218,.062,.371],[5.937,.553,2.184],[5.381,.41,.643],[3.681,.093,-1.427]],.132,tungsten,red)
  foil([[3.829,.049,-.707],[5.707,.272,.286],[5.264,.189,-.51],[4.029,.029,-1.672]],.09,ash)
  foil([[1.584,.112,-1.789],[4.647,-.109,-2.467],[5.51,-.342,-3.778],[2.72,.103,-3.022]],.151,ash,vermilion,1)
  foil([[1.483,.384,-1.821],[3.73,1.926,-5.19],[3.108,1.897,-5.026],[1.406,.737,-3.194]],.161,tungsten,red)
  foil([[.778,.478,-1.669],[1.38,1.988,-4.318],[1.245,1.576,-4.623],[.907,.658,-3.366]],.086,ash)
  foil([[1.43,-.417,-2.124],[2.05,-1.099,-4.385],[1.835,-.92,-4.432],[1.26,-.536,-3.667]],.095,ash)
  jetPylon(3.411,-.215,-.392,.139,2.922)
  jetPylon(4.104,-.159,-.061,.123,2.486)
  if(D){
   jetRam([1.52,.039,1.179],[2.17,.039,1.319],.093)
   jetRam([1.39,.421,-2.898],[2.275,.516,-1.021],.079)
   gills([.683,.069,-2.783],[.703,.271,-.389],.321,.106,8,.054)
   jetHose([[1.821,-.316,-2.641],[2.129,-.37,-2.123],[2.162,-.399,-.529],[2.33,-.396,.205]],.049,brass)
   rod([.335,-.19,4.615],[.136,-.262,6.177],.047,steel,.013)
  }
 })
 jetFinish()
}


// Kilnhammer. A broad cranked arrow with an uninterrupted bomb channel
// below its spine. The hanging stores are visible between the skids.
function kilnhammer(){
 jetBegin()
 const spine=armor([
  [-4.86,0,.041,.351,.177],[-3.226,0,.11,1.356,.747],[-1.404,0,.297,1.898,.823],
  [.918,0,.286,1.787,.807],[2.659,0,.261,1.271,.616],[4.688,0,.081,.578,.417],[5.442,0,-.019,.124,.067]
 ],tungsten,ash)
 armor([[-4.573,0,.478,.171,.161],[-2.219,0,.832,.833,.571],[.209,0,1.012,.781,.267],[2.157,0,.784,.343,.173]],ash,tungsten)
 grilleRow(spine,5,2,4,hotRed)
 grilleRow(spine,5,6,4,hotRed)
 cradle(0,.874,2.138,1.005)
 both(()=>{
  // The descending leading edges terminate in long aft-facing sickles.
  foil([[.416,.203,4.533],[4.823,.108,.433],[4.147,.067,-2.361],[.618,.117,-3.993]],.656,ash,null,1)
  foil([[3.049,.13,2.132],[7.626,-.447,-4.328],[7.307,-.697,-4.782],[3.292,.075,-.639]],.302,tungsten,red,1)
  foil([[3.004,.072,.492],[6.218,-.26,-3.266],[5.994,-.38,-3.992],[3.107,.011,-2.283]],.207,ash,vermilion)
  foil([[2.232,.116,-1.372],[4.063,.093,-1.91],[4.864,.032,-4.734],[2.48,.151,-3.176]],.212,tungsten)
  foil([[2.577,.517,-1.674],[4.611,1.818,-4.919],[4.399,1.092,-4.817],[2.888,.318,-3.629]],.156,ash,red)
  foil([[1.089,.491,1.934],[1.935,.628,1.05],[2.747,.749,-3.621],[1.002,.723,-1.037]],.385,tungsten,red,1)
  foil([[.331,.81,-.218],[1.246,1.694,-4.024],[1.393,1.279,-4.812],[.423,.818,-3.106]],.16,ash)
  const hood=armor([[-4.342,1.932,.156,.691,.547],[-2.785,1.931,.217,.811,.787],[-.508,2.134,.241,.846,.72],[1.306,2.245,.128,.613,.501],[2.181,2.057,.083,.295,.22]],ash,iron)
  grilleRow(hood,1,0,11)
  grilleRow(hood,2,2,6)
  reactor(1.93,.162,-4.403,.796)
  reactor(3.152,.006,-3.416,.533)
  armor([[-3.619,3.12,0,.488,.437],[-2.297,3.151,.071,.585,.477],[-.077,3.308,.068,.715,.467],[.975,3.37,.062,.283,.298]],tungsten,ash)
  const sled=armor([[-3.981,1.505,-.517,.173,.205],[-2.193,1.428,-.728,.347,.479],[1.652,1.379,-.598,.337,.522],[3.699,1.103,-.277,.384,.291]],ash,iron)
  grilleRow(sled,1,2,12,hotRed)
  jetCannon(1.105,-.264,3.181,.831,true)
  jetWarhead(.37,-.943,-.396,.297)
  jetWarhead(1.01,-.944,-.562,.279)
  jetPylon(3.992,-.335,-.475,.212,3.612)
  jetPylon(4.689,-.303,-.882,.174,3.083)
  foil([[1.439,-.46,1.962],[1.956,-1.541,.029],[2.021,-1.278,-2.847],[1.481,-.652,-3.393]],.143,tungsten,red)
  if(D){
   conduit([.717,.972,-3.339],[.946,1.15,.916],.051,9)
   gills([1.192,.697,-2.742],[1.24,.834,.491],.297,.175,9,.068)
   jetHose([[.525,-.433,-2.961],[.698,-.736,-2.023],[.674,-.843,.678],[.425,-.431,1.912]],.068,steel)
   jetRam([1.266,-.515,-2.939],[1.982,-.941,-1.039],.078)
   jetRam([1.907,-.682,1.78],[1.401,-.444,3.097],.084)
  }
 })
 jetFinish()
}


// Liftgate. Four turbine rings stand proud of a narrow fuselage. The
// cargo cradle is an open-ended passage, with a separate ramp and sill.
function liftgate(){
 const crown=armor([[-3.33,0,1.43,.375,.316],[-1.66,0,1.38,1.39,.737],[.655,0,1.24,1.693,.884],[2.704,0,1.12,1.508,.598],[4.46,0,.697,.087,.144]],ash,tungsten)
 grilleRow(crown,1,0,9)
 cradle(0,1.686,2.119,.934)
 const mouth=section([2.596,0,-1.036,1.475,1.184,.414])
 const tunnel=section([2.605,0,-1.035,1.169,.914,.454])
 const inner=section([-.825,0,-1.035,1.08,.787,.454])
 const pod=armor([[-3.272,0,-.892,.71,.718],[-2.163,0,-1.06,1.31,1.179],[-.825,0,-1.035,1.434,1.214]],tungsten,iron)
 for(let i=0;i<8;i++){
  panel(course([pod.at(-1),mouth],0,i),i%2?steel:tungsten)
  panel(course([mouth,tunnel],0,i),i%3?edge:red)
  const q=course([tunnel,inner],0,i)
  face(q,coal)
  if(i===2||i===6)inset(patch(q,.044,.125,.978,.54,.02),9,hotRed)
  if(D)for(let j=1;j<8;j++)slab(patch(q,j/8,.002,j/8+.044,.998),iron,.043)
 }
 slab([[-.782,-1.945,2.469],[-1.043,-2.433,3.413],[1.043,-2.433,3.413],[.782,-1.945,2.469]],iron,.089)
 both(()=>{
  escortCluster(1.12,1.13,3.123,1.065)
  armor([[.211,1.031,1.104,.537,.583],[1.62,1.132,1.18,.681,.585],[3.111,1.121,1.131,.456,.381]],ash,iron)
  for(const [x,y,z] of [[3.385,2.176,-2.068],[3.98,1.732,1.718]]){
   liftFan(x,y,z)
   foil([[.559,1.231,z+1.653],[x-.79,y,z+.55],[x-.811,y,z-.761],[.661,1.114,z-1.362]],.438,tungsten,red,1)
   escortPiston([1.213,.037,z*.719],[x-.893,y-.13,z],.164)
   escortPiston([1.169,.289,z*.848],[x-.91,y-.139,z-.408],.091)
   place([x,y,z],O,1,()=>{
    foil([[-.563,.044,.984],[1.114,.217,1.847],[1.065,.097,.835],[.245,.051,.883]],.199,tungsten,red)
    foil([[.854,.029,.536],[1.252,.118,1.354],[1.391,.237,-1.619],[.886,.074,-.798]],.227,ash)
    foil([[-.598,.039,-.846],[1.19,.159,-1.679],[.615,.096,-1.815],[-.715,.124,-1.102]],.172,tungsten)
    if(D)conduit([1.218,.078,-1.2],[1.16,.051,.916],.058)
   })
   const brace=armor([[z*.748-.761,1.123,-.681,.136,.859],[z*.748,1.459,-.993,.489,1.441],[z*.748+.502,1.502,-.689,.345,1.145]],ash,iron)
   grilleRow(brace,1,2,4)
   escortPiston([1.49,-1.048,z*.736],[1.431,-2.53,z*.857],.119)
   hull([[z*.854-.47,1.43,-2.566,.176,.056],[z*.854+.484,1.43,-2.526,.191,.105]],steel)
  }
  foil([[1.517,-.113,2.549],[1.935,-.638,3.998],[2.194,-.499,.523],[1.464,-.21,-1.866]],.229,tungsten,red,1)
  foil([[1.432,-1.23,1.371],[2.155,-2.049,-2.929],[2.027,-1.42,-3.389],[1.418,-.924,-1.324]],.158,ash)
  drive(.69,.934,-3.141,.595)
  if(D){
   gills([1.56,-.861,-.914],[1.563,-.86,.813],.777,.31,8,.077)
   conduit([1.218,.226,-2.439],[1.346,.247,2.38],.171,12)
   conduit([1.319,-1.892,-2.327],[1.354,-1.885,2.482],.084,12)
   for(let i=0;i<7;i++){
    const x=.101+.118*i
    rod([x,-1.822,2.602],[x,-2.334,3.367],.029,i===6?flareRed:steel)
   }
  }
 })
}


// A laminated mast and visor carry a narrow watch gallery. The antenna
// rake and the roof screens leave an unobstructed field over the guns.
function watch(x,y,z,k){
 place([x,y,z],O,k,()=>{
  place(O,[-PI/2,0,0],1,()=>armor([
   [-.573,0,.136,1.211,1.645],[.649,0,.292,.892,1.083],[1.81,0,.691,.603,.968],
   [2.811,0,1.087,.341,.514],[4.668,0,1.922,.044,.073]
  ],tungsten,ash))
  const visor=armor([[-2.369,0,1.994,.099,.129],[-1.089,0,2.127,1.247,.433],[.327,0,2.103,1.103,.391],[1.267,0,1.95,.414,.079]],ash,iron)
  for(const side of [2,6]){
   grilleRow(visor,1,side,9,flareRed,true)
   grilleRow(visor,2,side,7,furnace,true)
  }
  both(()=>{
   foil([[.208,1.907,.732],[1.699,2.461,-1.366],[1.141,2.413,-1.472],[.176,2.399,-.225]],.157,tungsten,red)
   foil([[.617,.311,1.212],[.639,3.248,-.883],[.512,2.318,-1.426],[.435,.174,-1.012]],.118,ash,null,1)
   foil([[.551,.279,-.439],[1.064,3.667,-2.92],[.721,2.581,-2.479],[.443,.348,-1.672]],.107,tungsten,red)
   rod([.331,2.15,-1.173],[.353,4.12,-2.174],.067,steel,.013)
   rod([.353,4.12,-2.174],[.353,4.189,-2.204],.029,hotRed,.021)
   if(D){
    gills([.945,.569,-1.057],[.916,.581,.778],.824,-.496,7,.049)
    conduit([.392,2.569,-.722],[.175,4.133,-1.679],.036)
    for(let j=0;j<4;j++){
     const q=[.396,2.68+.254*j,-1.126-.149*j]
     rod(q,plus(q,[.738-.119*j,0,-.43]),.054,iron,.014)
    }
   }
  })
 })
}

// Lanyard. A high mast balances split ventral keels. The stepped battery
// is cradled between two continuous bow blades.
function lanyard(){
 const spine=armor([
  [-5.217,0,.491,.823,.791],[-3.467,0,.181,1.409,1.396],[-1.413,0,.448,1.491,1.639],
  [.804,0,.305,1.191,1.797],[1.664,0,.061,1.034,1.422],[3.79,0,-.094,.903,1.094],[5.726,0,-.081,.245,.443]
 ],ash,iron)
 watch(0,1.642,-1.873,.995)
 for(const k of [2,6])grilleRow(spine,4,k,11,hotRed)
 lanyardTurret(0,1.036,3.972,.922,3)
 lanyardTurret(0,1.518,1.91,1.087,2)
 lanyardTurret(0,2.227,.548,.789,2)
 reactor(0,.506,-5.398,1.075)
 both(()=>{
  reactor(1.378,.051,-4.771,.723)
  const belt=armor([[-4.98,1.449,.214,.49,.517],[-3.071,1.478,.474,.732,.797],[-.756,1.271,.369,.733,1.157],[1.688,1.261,.333,.484,.849],[2.514,1.138,.394,.149,.285]],ash,tungsten)
  grilleRow(belt,1,2,13)
  grilleRow(belt,2,1,9)
  const tine=armor([[-1.619,1.172,-.266,.388,.836],[1.475,1.251,-.498,.677,.923],[3.281,1.059,-.445,.392,.748],[5.217,.872,-.131,.293,.438],[6.457,.767,.228,.057,.035]],ash,iron)
  grilleRow(tine,2,2,12,flareRed,true)
  foil([[.727,.017,5.896],[1.587,.09,3.732],[1.672,.317,1.238],[1.08,.062,2.49]],.184,tungsten,red)
  foil([[.712,-.573,3.94],[1.573,-4.118,.378],[1.394,-3.727,-.438],[.631,-.824,.125]],.33,ash,red,1)
  foil([[.852,-.842,1.112],[1.244,-3.039,-1.613],[1.083,-2.807,-2.278],[.657,-.659,-1.897]],.168,tungsten,vermilion)
  foil([[.814,-.783,-1.139],[1.551,-2.039,-4.807],[1.417,-1.407,-4.868],[.611,-.582,-3.677]],.228,ash)
  foil([[1.376,.854,.231],[2.763,2.454,-5.925],[2.247,1.701,-5.493],[1.521,.622,-3.143]],.196,tungsten,red,1)
  foil([[1.718,.29,-.814],[2.721,.156,-4.516],[2.574,.003,-5.471],[1.69,.178,-3.271]],.16,ash)
  conduit([1.965,-.273,-3.887],[1.901,-.399,-.619],.119,11)
  if(D){
   gills([1.436,-.693,-3.622],[1.461,-.868,-.092],.635,.487,14,.088)
   gills([1.363,-1.489,-.274],[1.347,-2.486,.55],.775,.412,7,.068)
   escortPiston([1.373,-1.401,2.491],[1.508,-3.542,.316],.121)
   conduit([1.109,-1.043,2.249],[.954,-.21,5.823],.096)
   conduit([1.882,1.086,-3.38],[1.673,1.141,-.524],.086)
  }
 })
}


// Drydock. The runway runs between two independent crescent-shaped
// hangars. Port carries the island, starboard the heavy defense battery.
function drydock(){
 capDeck()
 watch(-4.151,1.833,-2.994,1.072)
 both(side=>{
  const flank=armor([
   [-10.564,3.344,.257,1.281,1.075],[-8.111,4.145,.368,1.543,1.581],
   [-4.827,4.218,.396,1.637,1.879],[-1.417,4.216,.311,1.613,1.995],
   [2.721,4.116,.293,1.579,1.657],[5.14,3.884,.163,1.314,1.522],
   [8.584,3.492,.068,1.003,1.117],[10.243,3.351,.094,.736,.733],
   [13.131,2.812,-.126,.054,.041]
  ],ash,iron)
  for(const j of [2,3,4,5,6]){
   grilleRow(flank,j,6,j===3?13:8,flareRed,true)
   grilleRow(flank,j,2,j===3?15:12,j<5?hotRed:flareRed)
  }
  foil([[2.649,.183,8.784],[2.957,.009,11.788],[3.756,.566,8.911],[3.108,.924,5.564]],.249,tungsten,red)
  foil([[3.134,-.505,12.042],[5.942,-.771,6.669],[6.775,-1.019,2.955],[3.317,-.49,6.196]],.361,tungsten,red,1)
  foil([[3.872,-.432,7.287],[6.742,-.273,-.114],[6.539,-.261,-3.818],[3.803,-.496,1.319]],.45,ash,null,1)
  foil([[4.344,.098,3.064],[6.889,2.095,-7.941],[6.465,1.864,-10.938],[4.147,.542,-5.171]],.513,tungsten,red,1)
  foil([[4.702,.675,-.738],[6.092,3.713,-11.369],[5.69,2.435,-10.816],[4.163,1.112,-5.789]],.34,ash,vermilion,1)
  foil([[2.943,1.503,-4.512],[3.468,3.546,-10.569],[2.989,2.617,-10.648],[2.443,1.117,-8.253]],.3,tungsten,red)
  const outer=armor([[-10.363,5.169,.071,.818,.893],[-6.649,5.438,.11,1.043,1.219],[-2.269,5.734,.017,.827,1.074],[.28,5.884,.061,.318,.372]],ash,iron)
  grilleRow(outer,1,2,16)
  reactor(5.277,.163,-10.515,.831)
  reactor(3.393,.163,-11.411,.973)
  reactor(1.277,-.118,-10.966,.763)
  capTurret(3.879,1.711,4.626,.877)
  capTurret(3.491,1.159,8.708,.654)
  if(side>0){
   capTurret(4.14,2.313,-2.724,1.073,true)
   capTurret(3.936,2.025,1.241,.903,true)
  }else{
   const radar=armor([[-1.624,4.237,2.038,.437,.297],[.14,4.062,2.394,1.017,.606],[1.617,4.109,2.095,.917,.419],[2.991,3.994,1.852,.281,.124]],ash,steel)
   grilleRow(radar,1,2,10,furnace,true)
   grilleRow(radar,1,6,10,flareRed,true)
  }
  conduit([5.636,-.697,-1.977],[5.451,-.481,3.427],.157,14)
  if(D){
   gills([5.893,-.507,-1.598],[5.659,-.458,2.482],.741,.289,17,.071)
   gills([4.88,-.585,5.485],[4.097,-.618,9.113],.66,.154,11,.084)
   conduit([5.973,.723,-8.217],[6.104,.651,-1.089],.129,17)
   conduit([3.985,-.593,8.481],[3.243,-.135,11.474],.116)
   for(let i=0;i<6;i++){
    const z=-5.513+i*1.481
    escortPiston([3.792,-1.053,z-.729],[4.878,-1.135,z+.158],.156)
    escortPiston([3.128,-1.224,z-.121],[4.647,-1.251,z+.174],.127)
   }
  }
 })
 capTurret(0,2.187,-8.731,1.054,true)
}


// Deadweight. A two-storey keel houses the spinal accelerator. Rails
// extend beyond the armored core and frame the slot at its muzzle.
function deadweight(){
 const nave=armor([
  [-12.763,0,.214,2.613,1.901],[-10.011,0,.098,3.88,2.689],
  [-5.452,0,.179,3.826,3.153],[-1.411,0,.088,3.316,2.91],
  [1.427,0,-.138,2.676,2.398],[4.152,0,-.127,1.796,2.091],
  [7.778,0,-.589,1.538,1.741],[11.791,0,-.342,1.059,1.063],[14.416,0,-.219,.518,.493]
 ],ash,iron)
 for(const k of [2,6])grilleRow(nave,6,k,14,flareRed)
 watch(0,3.101,-5.393,1.126)
 armor([[-14.287,0,1.194,.169,.189],[-11.901,0,2.096,1.128,1.13],[-8.037,0,2.443,1.649,1.258],[-5.343,0,2.543,1.31,.863]],tungsten,ash)
 armor([[-12.741,0,-1.074,.776,.89],[-9.143,0,-2.022,1.314,1.348],[.973,0,-1.949,1.23,1.213],[8.679,0,-1.316,.853,.823],[13.992,0,-.493,.164,.287]],iron,ash)
 both(()=>{
  // Heavy belt is separated from the deck by a long segmented heat sink.
  const shell=armor([
   [-12.942,3.269,.04,1.233,1.529],[-10.441,3.596,.093,1.498,2.113],
   [-7.183,3.328,-.247,1.792,2.114],[-3.314,3.23,-.21,1.776,1.796],
   [.753,2.833,-.225,1.216,1.684],[3.633,2.102,-.187,1.112,1.668],[6.512,1.644,-.391,.536,.923]
  ],ash,iron)
  grilleRow(shell,1,2,14,hotRed)
  grilleRow(shell,2,2,16)
  grilleRow(shell,4,2,13,flareRed,true)
  grilleRow(shell,5,2,11,hotRed)
  const ridge=armor([[-12.319,2.79,1.544,.596,.688],[-8.451,2.758,2.058,1.276,1.064],[-5.627,2.908,2.313,1.057,1.033],[-2.004,2.779,1.314,.572,.362]],tungsten,ash)
  grilleRow(ridge,1,0,14)
  grilleRow(ridge,2,2,13,furnace,true)
  foil([[2.081,2.048,-3.364],[4.911,6.69,-13.551],[4.837,5.747,-14.381],[2.719,1.429,-10.519]],.411,tungsten,red,1)
  foil([[3.313,1.576,-4.721],[5.663,4.518,-12.411],[5.269,3.065,-12.874],[3.063,.964,-10.709]],.288,ash,vermilion,1)
  foil([[3.107,-.276,2.532],[5.772,.165,-5.541],[5.681,.062,-9.073],[3.861,-.009,-4.813]],.366,tungsten,red,1)
  foil([[3.074,-.867,.332],[5.462,-3.441,-10.833],[5.079,-3.12,-12.618],[3.32,-1.584,-7.218]],.327,ash,red)
  const tine=armor([[-1.509,2.544,-.977,.583,.951],[3.214,2.447,-.918,1.177,1.377],[6.451,2.062,-.633,1.101,1.284],[9.102,1.814,-.493,.846,1.24],[12.493,1.293,-.461,.729,1.018],[14.93,.991,-.167,.511,.714],[17.038,.811,.463,.079,.036]],ash,tungsten)
  grilleRow(tine,2,2,14)
  grilleRow(tine,4,2,12,hotRed,true)
  foil([[1.343,.014,14.477],[3.551,.166,7.421],[3.331,.218,4.765],[1.542,.187,8.886]],.279,tungsten,red,1)
  foil([[1.526,-.722,11.613],[3.093,-2.878,4.199],[2.912,-2.245,1.652],[1.396,-1.484,4.736]],.338,ash,red)
  conduit([.393,-.142,12.448],[.561,.254,16.357],.133)
  rod([.296,-.129,13.369],[.5,.277,16.312],.044,hotRed,.017)
  capTurret(2.763,1.499,-.141,.963)
  capTurret(2.086,1.531,3.667,.813)
  reactor(3.361,.094,-13.886,1.327)
  reactor(1.406,-1.481,-13.349,.976)
  reactor(1.639,1.814,-13.104,.831)
  conduit([4.287,1.912,-10.823],[4.293,1.989,-5.236],.185,17)
  if(D){
   gills([4.836,1.321,-10.21],[4.662,1.123,-3.844],.882,-.837,16,.107)
   gills([4.679,-1.764,-8.634],[3.94,-1.439,.127],.761,.498,19,.143)
   conduit([2.151,-1.124,9.877],[1.437,-.776,14.402],.168,11)
   conduit([3.411,-1.039,1.171],[2.956,-.861,7.254],.126,17)
   for(let i=0;i<8;i++){
    const z=-10.488+i*1.782
    escortPiston([.852,-2.863,z],[2.173,-2.164,z+.72],.186)
   }
  }
 })
 capTurret(0,3.123,-1.138,1.74,true)
 capTurret(0,2.077,3.442,1.449,true)
 capTurret(0,1.243,7.491,1.263,true)
 capTurret(0,.833,11.184,1.031,true)
 reactor(0,.216,-14.454,1.617)
}


// Keelhaul. The ferry keeps chain-lit observation windows above the
// turbine plane, with a deep baggage hold below the passenger gallery.
export function buildFerry(detail=true){
 D=detail;seed=871;root=new T.Group()
 root.name='Cairn Combine • Keelhaul'
 batch={colors:new Map()};batches=[batch];M=new T.Matrix4();reversed=false
 const fanX=2.749,fanZ=-.321,fanY=-.119
 const jetX=1.546,jetY=-.057
 place(O,O,.1,()=>{
  const deck=armor([
   [-4.384,0,.13,.665,.612],[-3.164,0,.458,1.194,.984],[-1.178,0,.587,1.363,1.075],
   [1.013,0,.578,1.397,.99],[2.888,0,.431,1.167,.827],[4.342,0,.051,.733,.523],[5,0,-.059,.311,.169]
  ],ash,iron)
  const hold=armor([[-4.437,0,-.462,.864,.543],[-2.117,0,-.61,1.443,.988],[.526,0,-.632,1.514,1.019],[2.933,0,-.532,1.169,.825],[4.433,0,-.216,.661,.391]],tungsten,ash)
  armor([[-3.174,0,1.275,.167,.153],[-2.071,0,1.488,.957,.337],[.317,0,1.563,1.088,.279],[2.873,0,1.133,.538,.156]],ash,iron)
  cradle(0,1.149,2.733,.694)
  const door=[[-.598,-.862,-4.444],[ -.598,-.111,-4.444],[.598,-.111,-4.444],[.598,-.862,-4.444]]
  const frame=slab(door,steel,.028)
  inset(frame,8,hotRed,false,.035)
  if(D)for(const k of [-1,1]){
   const sill=slab(patch(frame,.035,k<0?.024:.926,.965,k<0?.069:.974,.02),iron,.023)
   face(patch(sill,.067,.126,.873,.967,.003),flareRed)
  }
  both(()=>{
   joint('pulse',[.805,1.852,-2.119],()=>{
    rod([.805,1.808,-2.119],[.805,1.896,-2.119],.088,flareRed,.079,8)
   })
  })
  both(()=>{
   place([fanX,fanY,fanZ],O,.943,()=>liftFan(0,0,0))
   drive(jetX,jetY,-4.619,.635,flareRed)
   const shroud=armor([[-4.452,1.572,.019,.587,.588],[-3.231,1.61,.039,.684,.759],[-2.147,1.734,.072,.685,.689],[-1.317,1.54,.017,.269,.466]],ash,iron)
   grilleRow(shroud,1,2,7)
   foil([[1.093,.193,-2.561],[2.994,1.797,-4.879],[2.834,1.143,-4.888],[1.235,.38,-4.123]],.167,tungsten,red)
   foil([[.881,.126,3.126],[3.893,.123,1.131],[3.364,.013,.386],[.927,.172,.071]],.291,ash,red,1)
   foil([[1.128,.081,-.929],[3.63,-.217,-1.169],[3.824,-.53,-3.238],[1.011,.065,-3.811]],.307,tungsten,null,1)
   foil([[3.662,.041,1.726],[3.996,.164,.082],[3.948,.059,-1.978],[3.581,-.136,-.633]],.135,tungsten,red)
   foil([[1.028,-.411,4.052],[1.993,-.967,.921],[1.746,-.831,-1.319],[1.112,-.478,.824]],.211,ash,red,1)
   escortPiston([1.102,-.767,.676],[1.966,-.19,-.133],.138)
   for(const z of [-2.336,1.976]){
    escortPiston([1.131,-.416,z],[1.415,-1.786,z-.226],.141)
    escortPiston([1.269,-.739,z-.659],[1.416,-1.729,z-.211],.087)
    armor([[z-.683,1.407,-1.841,.163,.082],[z+.009,1.421,-1.807,.238,.121],[z+.404,1.393,-1.761,.139,.044]],tungsten,iron)
   }
   if(D){
    conduit([1.293,1.164,-2.819],[1.37,1.183,1.034],.059,17)
    gills([1.277,-1.211,-1.813],[1.34,-1.226,1.277],.596,.151,16,.066)
    conduit([.976,-1.463,-2.5],[1.03,-1.41,1.973],.077,12)
   }
  })
  for(const k of [2,6]){
   for(const j of [1,2,3,4])grilleRow(deck,j,k,j===4?6:9,furnace,true)
   grilleRow(hold,2,k,10,flareRed)
  }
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
 return finishCairn(root,detail)
}
