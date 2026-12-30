// Ring lofts and surface patches share the same sampling rules. Positions on a
// patch also locate raised seams, repoussé, straps and pendants on that shell.
import {finishes,burnish} from './armor-patina.mjs'
const T=globalThis.THREE
export const {PI,sin,cos,abs,sqrt,pow,max,min}=Math, tau=PI*2, sides=[-1,1], O=[0,0,0], X=[1,0,0], Y=[0,1,0], Z=[0,0,1]
export const add=([a,b,c],[x,y,z])=>[a+x,b+y,c+z], sub=([a,b,c],[x,y,z])=>[a-x,b-y,c-z],
  mul=([a,b,c],n)=>[a*n,b*n,c*n], mix=(a,b,u)=>add(a,mul(sub(b,a),u)),
  cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a], unit=a=>mul(a,1/(Math.hypot(...a)||1)),
  offset=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z],
  sp=(x,e)=>Math.sign(x)*pow(abs(x),e), span=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export function cat(rows,u) {
  const t=max(0,min(u,1))*(rows.length-1), i=min(Math.floor(t),rows.length-2), v=t-i,
    a=rows[max(0,i-1)], b=rows[i], c=rows[i+1], d=rows[min(i+2,rows.length-1)]
  return b.map((y,j)=>y+.5*v*(c[j]-a[j]+v*(2*a[j]-5*y+4*c[j]-d[j]+v*(3*(y-c[j])+d[j]-a[j]))))
}
export function node(g,pos=O,rot=O) {
  const o=new T.Group()
  if(g) g.add(o)
  o.position.set(...pos)
  o.rotation.set(...rot)
  return o
}
export function joint(g,pos,tag) {
  const o=node(g,pos)
  o.userData.joint=true
  o.name=tag
  return o
}

// A rider tracks a moving target before turning his helmet. Keep a
// separate set of weights for each lookout and leave the shared order
// intact when several faces are posed from the same playback sample.
export function crewFace(face,seed){
  const animate=face.userData.animate
  const expression={}
  return ({time,move,attack,cast,input,brace,recoil},turn,bounce)=>{
    if(!animate)return
    expression.gazeX=input?.gazeX??turn
    expression.gazeY=input?.gazeY??(-.061*attack+.032*bounce)
    // Looking about is routine. A watch cue is an explicit startle.
    expression.watch=input?.watch??0
    expression.brace=max(brace,input?.brace??0)
    expression.strain=max(move*(.16+.118*bounce),input?.strain??0)
    expression.hit=input?.hit??0
    expression.hitSide=input?.hitSide
    expression.shock=recoil
    expression.fall=input?.fall??0
    expression.victory=input?.victory??0
    expression.anticipation=max(brace,input?.anticipation??0)
    expression.exhale=max(attack**4,input?.exhale??0)
    expression.fatigue=input?.fatigue??0
    animate(time,move,attack,seed,cast,expression)
  }
}
export function frame(g,p,u,v){
  const o=node(g,p), n=unit(cross(u,v)), a=unit(u), b=cross(n,a)
  o.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(...[a,b,n].map(t=>new T.Vector3(...t))))
  return o
}
export function along(g,p,q) {
  const y=unit(sub(q,p))
  return frame(g,p,cross(y,abs(y[2])<.96?Z:Y),y)
}
function metal(name,color,metalness=.64,roughness=.34,emissive=0,emissiveIntensity=0) {
  const m=new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity,side:T.DoubleSide})
  m.name=name
  return m
}
function palette(p){
  return {
    gold:metal('Chased gold',p?0xe1a441:0xbb7740,.78,.29),
    trim:metal('Burnished edges',p?0xffdc82:0xefad5c,.76,.24),
    old:metal('Antique brass',p?0x91511b:0x724022,.73,.39),
    shell:metal('Enamel',p?0xf5e6cf:0x801828,p?.32:.52,.31),
    edge:metal('Raised enamel',p?0xfff4de:0xb02c36,.42,.26),
    under:metal('Shadowed plates',p?0x9e9082:0x391823,.66,.4),
    plate:metal('Tempered iron',p?0xd6c7ae:0x38303b,.61,.31),
    steel:metal('Damascus',p?0x8591a4:0x756566,.81,.26),
    dark:metal('Blued steel',p?0x293048:0x221921,.72,.33),
    black:metal('Greased mechanism',0x120f16,.57,.4),
    pit:metal('Recess',0x080709,.05,.69),
    hide:metal('Reins',p?0x563321:0x30191a,.08,.61),
    cloth:metal('Brocade',p?0x192986:0x77132b,.09,.62),
    silk:metal('Silk',p?0xff960b:0xa71525,.19,.47),
    fold:metal('Fold',p?0xa23c05:0x500f1c,.15,.53),
    hair:metal('Mane',p?0xffb21b:0x951526,.27,.43),
    gleam:metal('Mane highlights',p?0xffdf70:0xcf2931,.34,.39),
    glass:metal('Gem',p?0x017b9d:0xaa2504,.35,.17,p?0x00a3d2:0xff2d04,.74),
    light:metal('Radiance',p?0x58ecff:0xff8212,.22,.16,p?0x00dcff:0xff5906,2.2),
    arc:metal('Cutting edge',p?0xc9ffff:0xff8a57,.21,.18,p?0x36ffff:0xff1501,3.5),
    ivory:metal('Ivory',0xffedd4,.15,.3),
  }
}
export function forge(id,detail){
  const p=id[0]==='P', full=detail===2, mid=detail>0, pick=(a,b,c)=>full?a:mid?b:c
  const root=node(), m=palette(p), motion=[], body=joint(root,O,'Barrel')
  if(full)finishes({gold:[m.gold,m.trim,m.old],plate:[m.plate,m.under,m.steel,m.dark,m.black],
    enamel:[m.shell,m.edge],hide:[m.hide],stone:[m.glass],silk:[m.cloth,m.silk,m.fold]})
  let serial=0
  function mesh(g,geo,mat,pt=O) {
    const o=new T.Mesh(geo,mat)
    if(full&&mat.userData.craft)o.userData.temper=(serial+=103)&255
    g.add(o)
    o.position.set(...pt)
    return o
  }
  function skin(g,mat,rings,{reverse=false,wrap=true,cap=false}={}) {
    const n=rings[0].length, count=rings.length, pos=[], idx=[], geo=new T.BufferGeometry()
    for(const row of rings)for(const pt of row)pos.push(...pt)
    const tri=(a,b,c)=>reverse?idx.push(a,c,b):idx.push(a,b,c)
    for(let j=1;j<count;j++)for(let k=0;k<(wrap?n:n-1);k++){
      const a=(j-1)*n+k,b=(j-1)*n+((k+1)%n)
      tri(a,b,b+n)
      tri(a,b+n,a+n)
    }
    if(cap)for(const end of [0,(count-1)*n]) {
      const off=pos.length/3, row=rings[end?count-1:0]
      for(const pt of row)pos.push(...pt)
      const close=(a,b,c)=>tri(off+a,off+(end?b:c),off+(end?c:b))
      if(cap===true){
        for(let j=2;j<n;j++)close(0,j-1,j)
      }else for(const [a,b,c] of cap)close(a,b,c)
    }
    geo.setIndex(idx)
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geo.computeVertexNormals()
    return mesh(g,geo,mat)
  }
  function patch(g,mat,f,u,v,rev=false) {
    return skin(g,mat,span(v,y=>span(u,x=>f(x,y))),{wrap:false,reverse:rev})
  }
  // Stations are [height, half-width, half-depth, depth offset, lateral
  // offset]. On horizontal hulls height and depth trade places.
  function loft(g,mat,rows,n=pick(16,9,6),e=1,horizontal=false,cap=true){
    const o=skin(g,mat,rows.map(([t,w,h=w,z=0,x=0])=>span(n-1,(_,i)=>{
      const a=tau*i/n, dx=x+w*sp(sin(a),e), dz=z+h*sp(cos(a),e)
      return horizontal?[dx,dz,t]:[dx,t,dz]
    })),{reverse:horizontal,cap})
    if(full&&mat.userData.craft)burnish(o,rows,n)
    return o
  }
  function shell(g,mat,rows,n,e){return loft(g,mat,rows,n,e,true)}
  function rod(g,mat,a,b,r,s=r,n=pick(10,6,4),open=false){
    const o=mesh(g,new T.CylinderGeometry(s,r,Math.hypot(...sub(b,a)),n,1,open),mat,mix(a,b,.5))
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...unit(sub(b,a))))
    return o
  }
  function oval(g,mat,pos,dims,n=pick(12,7,5),rot=O) {
    const o=mesh(g,new T.SphereGeometry(1,n,max(3,Math.ceil(n*.58))),mat,pos)
    o.scale.set(...dims)
    o.rotation.set(...rot)
    return o
  }
  // A swept ellipse with varying radii can become a strand, a horn, a
  // raised bead or the ridge running along a blade. Parallel transport
  // keeps the cross section upright through bends in the spine.
  function sweep(g,mat,rows,n=pick(7,5,3),side=X,cap=false){
    let u=side
    const rings=rows.map(([x,y,z,a,b=a],i)=>{
      const t=unit(sub(rows[min(i+1,rows.length-1)],rows[max(0,i-1)]))
      let v=cross(t,u)
      if(Math.hypot(...v)<.01)v=cross(t,abs(t[2])<.92?Z:Y)
      v=unit(v)
      u=cross(v,t)
      return span(n-1,(_,k)=>add([x,y,z],add(mul(u,a*cos(k*tau/n)),mul(v,b*sin(k*tau/n)))))
    })
    return skin(g,mat,rings,{cap})
  }
  function wire(g,mat,path,r,n=pick(5,4,3)){
    return sweep(g,mat,path.map(pt=>[...pt,r]),n)
  }
  function disk(g,mat,p,axis,r,d,n=pick(16,6,5),s=r) {
    return rod(g,mat,add(p,mul(axis,-d*.5)),add(p,mul(axis,d*.5)),r,s,n)
  }
  function rivet(g,pt,axis,r,mat=m.trim){
    disk(g,mat,pt,axis,r,r*.66,5,r*.73)
  }
  function hub(g,pt,axis,r,light=false) {
    const at=u=>add(pt,mul(axis,u*r))
    disk(g,m.black,pt,axis,r*1.17,r*.41)
    if(mid)disk(g,m.steel,at(.22),axis,r,r*.24,undefined,r*.92)
    disk(g,m.gold,at(.34),axis,r*.79,r*.17,undefined,r*.73)
    if(full)disk(g,m.old,at(.43),axis,r*.63,r*.07)
    disk(g,light?m.glass:m.dark,at(.47),axis,r*.55,r*.13)
    if(full&&light){
      // Seat a cut jewel inside a low gold bezel on the rider's collar
      // and cheek hinges.
      disk(g,m.trim,at(.55),axis,r*.426,r*.112,14,r*.378)
      const gem=mesh(g,new T.IcosahedronGeometry(1,1),m.glass,at(.602))
      gem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...unit(axis)))
      gem.scale.set(r*.357,r*.217,r*.357)
    }else if(mid)disk(g,light?m.light:m.trim,at(.56),axis,r*.33,r*.09,light?undefined:6,r*.26)
    if(full&&r>.09){
      const u=unit(cross(axis,abs(axis[1])>.9?Z:Y)), v=cross(u,axis)
      for(let i=0;i<6;i++)rivet(g,add(at(.35),add(mul(u,r*.86*sin(i*PI/3)),mul(v,r*.86*cos(i*PI/3)))),axis,r*.059)
    }
  }
  // A raised, folded outline with a separate burnished bevel.
  function relief(g,mat,coords,depth,bevel=0,edge=m.gold) {
    const poly=coords.slice()
    if(T.ShapeUtils.isClockWise(poly.map(([x,y])=>new T.Vector2(x,y))))poly.reverse()
    // Breastplates and lightning-shaped eye sockets have concave edges.
    // Triangulate once so their caps never cut across a notch.
    const cap=T.ShapeUtils.triangulateShape(poly.map(([x,y])=>new T.Vector2(x,y)),[])
    const center=mul(poly.reduce((s,[x,y])=>add(s,[x,y,0]),O),1/poly.length)
    const layer=(k,z)=>poly.map(([x,y])=>mix([x,y,z],[center[0],center[1],z],k))
    if(mid&&bevel){
      skin(g,edge,[layer(0,0),layer(0,depth*.56),layer(bevel,depth*.92)])
      skin(g,mat,[layer(bevel,depth*.92),layer(bevel*1.6,depth)],{cap})
    } else skin(g,mat,[layer(0,0),layer(0,depth)],{cap})
  }
  function lotus(g,pt,r,axis=Z) {
    const f=frame(g,pt,cross(Y,axis),Y)
    f.scale.setScalar(r)
    for(const i of (mid?[-2,-1,0,1,2]:[-1,0,1])) {
      const n=node(f,[0,-.47,(2-abs(i))*.035],[0,0,i*(mid?.65:.92)])
      const l=i===0?1.55:abs(i)===1?1.24:1.03, w=i===0?.30:.21
      const leaf=(u,v)=>[(2*u-1)*w*(.025+sin(PI*v)*(.65+.7*v)),v*l,.02+.145*sin(v*PI)*(1-abs(u*2-1))]
      patch(n,abs(i)===1?m.gold:m.trim,leaf,2,pick(6,3,2))
      if(full){
        for(const s of [0,1])wire(n,m.old,span(6,v=>leaf(s,v)),.022,4)
        wire(n,m.gold,span(5,v=>leaf(.5,v*.7)),.026,4)
      }
    }
    if(mid)for(const s of sides)sweep(f,m.gold,[[0,-.49,.06,.08],[.3*s,-.68,.04,.11],[.84*s,-.66,.01,.012]],5)
  }
  return {root,body,p,m,full,mid,pick,motion,skin,patch,loft,shell,rod,oval,sweep,wire,disk,rivet,hub,relief,lotus}
}
