// Kurukshetra air wing. Sections run aft to bow. Each shell also serves
// as a coordinate system for its own armour, ribs and enamel work.
import { finishes } from './armor-patina.mjs'
const { sin, cos, PI, abs, pow } = Math
const tau = 2*PI, zero = [0,0,0]
const mix = (a,b,t) => a + (b-a)*t
const lerp = (a,b,t) => a.map((x,i)=>mix(x,b[i],t))
const signpow = (x,k) => Math.sign(x)*pow(abs(x),k)
function stroke(lo,hi,x) {
  const t=Math.max(0,Math.min(1,(x-lo)/(hi-lo)))
  return t*t*(3-2*t)
}

function curve(points, smooth=true) {
  const n=points.length-1
  const slope = smooth && points.map((p,i)=>p.map((x,k)=>{
    if (!i) return points[1][k]-x
    if (i===n) return x-points[n-1][k]
    const a=x-points[i-1][k], b=points[i+1][k]-x
    return a*b>0 ? 2*a*b/(a+b) : 0
  }))
  return t=>{
    const i=Math.max(0,Math.min(n-1,Math.floor(t*n))), u=t*n-i
    if (!smooth) return lerp(points[i],points[i+1],u)
    const s=u*u*(3-2*u), a=u*(1-u)*(1-u), b=u*u*(u-1)
    return points[i].map((x,k)=>mix(x,points[i+1][k],s)+slope[i][k]*a+slope[i+1][k]*b)
  }
}

// A piecewise ruled surface on the shell. Each row gives station, left
// and right extents. A raised patch follows the curvature even at seams.
function region(surface, sections) {
  const sample=curve(sections,false)
  return (u,v,h=0)=>{
    const [a,b,c]=sample(u)
    return surface(a,mix(b,c,v),h)
  }
}

export function build(id,detail=2) {
  const T=globalThis.THREE, high=detail===2, mid=detail>0
  const lod=(far,medium,near)=>high?near:mid?medium:far
  const light=id[0]==='P'
  const root=new T.Group(), materials=new Map(), batches=new Map(), motions=[]
  let group=root, matrix=new T.Matrix4()
  function alloy(color, metalness=.58, roughness=.36, emissive=0, emissiveIntensity=1) {
    const m=new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity})
    materials.set(color,m)
    return color
  }
  const gold=alloy(light?0xe0a64e:0xc78a48,.82,.31), gilt=alloy(light?0xffd886:0xe9ac6a,.75,.24)
  const copper=alloy(light?0x905923:0x7d4130,.72,.41), iron=alloy(0x262732,.73,.37)
  const deep=alloy(0x080b16,.54,.37), steel=alloy(light?0x657288:0x554654,.77,.36)
  const silk=alloy(light?0xff9717:0xb00d20,.07,.58), glass=alloy(light?0x153778:0x650719,.47,.115)
  const white=alloy(0xc6beb0,.44,.389), pearl=alloy(0xe6dccb,.38,.339), blue=alloy(0x14337b,.56,.33)
  const navy=alloy(0x0c1f51,.52,.36), black=alloy(0x302731,.67,.45), red=alloy(0x901926,.56,.41)
  const garnet=alloy(0x6a101c,.49,.39), trim=light?gold:copper, main=light?white:red
  const armor=light?blue:black
  const glow=alloy(light?0x3ddfff:0xff6914,.15,.24,light?0x14ceff:0xff4303,2.1)
  const fire=alloy(light?0xc5faff:0xffc063,.13,.25,light?0x6feeff:0xff9611,3)
  const violet=alloy(0xc873ff,.16,.3,0xbb12ff,2.5)
  const energy=id==='K11'?violet:glow
  const tip=alloy(0xdb57a6,.17,.23,0xff50ba,.29)
  const nacre=alloy(0xa1b2ba,.58,.31), jade=alloy(light?0x156380:0x542133,.52,.19)
  const leaf=alloy(0x425438,.056,.856), sun=alloy(0x8f9c42,.047,.788)

  if(high){
    const stock=(...colors)=>colors.map(c=>materials.get(c))
    finishes({
      gold:stock(gold,gilt,copper), plate:stock(white,pearl,iron,deep,steel,nacre),
      enamel:stock(red,garnet,navy,blue,black), silk:stock(silk), stone:stock(glass,jade), hide:[]
    })
  }

  function place(p,r,s,draw) {
    const parent=matrix
    matrix=matrix.clone().multiply(new T.Matrix4().compose(new T.Vector3(...p),
      new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...(Array.isArray(s)?s:[s,s,s]))))
    draw()
    matrix=parent
  }
  function pair(draw) {
    for (const side of [1,-1]) place(zero,zero,[side,1,1],()=>draw(side))
  }
  function radial(n,draw) {
    for(let i=0;i<n;i++) place(zero,[0,tau*i/n,0],1,()=>draw(i))
  }
  function joint(name,pivot,drive,draw) {
    const parent=group, frame=matrix
    group=new T.Group()
    group.name=name
    group.userData.joint=true
    group.position.fromArray(pivot).applyMatrix4(frame)
    parent.add(group)
    // Geometry remains in parent axes, including reflected assemblies.
    matrix=new T.Matrix4().makeTranslation(...group.position.toArray().map(x=>-x)).multiply(frame)
    motions.push(drive.bind(null,group))
    draw()
    group=parent
    matrix=frame
  }

  function grid(color,n,m,fn,flip=false) {
    if (!batches.has(group)) batches.set(group,new Map())
    const batch=batches.get(group)
    if(!batch.has(color)) {
      const m=materials.get(color)
      const tint=m.emissive.getHex()===0&&(high||m.metalness>.2)
      batch.set(color,{positions:[],indices:[],tint:tint?[]:null,rims:m.userData.craft?[]:null})
    }
    const {positions,indices,tint,rims}=batch.get(color)
    const start=positions.length/3, reverse=(matrix.determinant()<0)!==flip
    const pt=new T.Vector3()
    // The low-detail ranks retain one baked shade per panel. Only the
    // close model carries the wear mask sampled by the armor shader.
    const sheet=n>=4 && m>=3, edge=!sheet && (n>=4 || m>=4)
    const panel=.948+.075*cos(start*1.937+n*2.44+color*.31)
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++){
      pt.fromArray(fn(i/n,j/m)).applyMatrix4(matrix)
      positions.push(pt.x,pt.y,pt.z)
      if(tint){
        // Dull the enamel in the rolled joints. Recesses retain a warmer
        // oxide tint than the rubbed high points of the same metal.
        const margin=Math.min(i,n-i,j,m-j)
        const stain=sheet ? margin===0?.238:margin===1?.089:.016 : .023
        const wear=high?sin(16*pt.x+6*pt.z)*sin(7*pt.z-15*pt.y)*.058:0
        const tone=panel-stain+wear
        tint.push(tone,tone-stain*.18,tone-stain*.32)
        if(rims)rims.push(sheet?(margin===0?38:margin===1?163:107):edge?(j===0?102:213):121)
      }
      if(i===n || j===m) continue
      const a=start+j*(n+1)+i,b=a+n+1
      if(reverse) indices.push(a,b,a+1,a+1,b,b+1)
      else indices.push(a,a+1,b,a+1,b+1,b)
    }
  }
  function finish(){
    let temper=0
    for (const [owner,batch] of batches) for (const [color,{positions,indices,tint,rims}] of batch) {
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      if(tint){
        materials.get(color).vertexColors=true
        g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
      }
      g.setIndex(indices)
      g.computeVertexNormals()
      const part=new T.Mesh(g,materials.get(color))
      if(rims){
        part.userData.rims=rims
        part.userData.band=1
        part.userData.temper=(temper+=71)&255
      }
      owner.add(part)
    }
    batches.clear()
    root.userData.animate=(t,m=0,a=0,s=0)=>{for(const fn of motions)fn(t,m,a,s)}
    return root
  }

  // Swaged plate with a cut bevel. Trim and crown share the same vertices
  // along the boundary so the trim stays watertight on tight radii.
  function plate(surface,rows,color,h=.03,edge=trim,w=.055,n=lod(1,2,4),m=lod(1,3,6)) {
    const f=region(surface,rows), k=(rows.length-1)*n
    const surf=(u,v,e=0)=>f(u,v,e+h)
    if (!mid || !edge) {
      grid(color,k,m,(u,v)=>surf(u,v))
      return surf
    }
    const seam=Math.min(.033,w*.38)
    const rim=(u,v,e=0)=>surf(mix(seam,1-seam,u),mix(w,1-w,v),e)
    grid(color,k,m,(u,v)=>rim(u,v))
    for(const side of [0,1]) {
      grid(edge,k,1,(u,v)=>v ? rim(u,side) : f(u,side,h*.25),!!side)
      grid(edge,1,m,(u,v)=>u ? rim(side,v) : f(side,v,h*.25),!!side)
      if(high && h>.028){
        grid(iron,k,1,(u,v)=>f(u,side,mix(-.011,h*.25,v)),!!side)
        grid(iron,1,m,(u,v)=>f(side,v,mix(-.011,h*.25,u)),!!side)
      }
    }
    return rim
  }
  function stripe(s,u0,u1,v0,v1,color,h=.01,n=lod(1,3,7),m=1) {
    grid(color,n,m,(u,v)=>s(mix(u0,u1,u),mix(v0,v1,v),h))
  }
  function hull(st,color,k=1,segments=lod(8,16,32),steps=lod(1,2,4)) {
    const sample=curve(st)
    const s=(u,v,h=0)=>{
      const [z,y,w,r,x=0]=sample(u)
      return [x+(w+h)*signpow(sin(v*tau),k),y+(r+h)*signpow(cos(v*tau),k),z]
    }
    grid(color,steps*(st.length-1),segments,(u,v)=>s(u,v))
    for (const side of [0,1]){
      const [z,y,,,x=0]=sample(side)
      grid(color,1,segments,(u,v)=>u?s(side,v):[x,y,z],!!side)
    }
    return s
  }
  // Axial profiles lie along +Y. A single profile can include recessed
  // interiors, retaining rings and the lip of an exhaust.
  function turn(st,color,n=lod(7,12,24),start=0,span=1) {
    for(let i=1;i<st.length;i++){
      const [y0,r0]=st[i-1], [y1,r1,c=color]=st[i]
      grid(c,n,1,(u,v)=>{
        const a=tau*(start+span*u),r=mix(r0,r1,v)
        return [sin(a)*r,mix(y0,y1,v),cos(a)*r]
      })
    }
  }
  function rod(a,b,r,color,r1=r,n=lod(4,6,9)) {
    const up=new T.Vector3(0,1,0),d=new T.Vector3(...b).sub(new T.Vector3(...a))
    const length=d.length()
    const ang=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up,d.normalize()))
    place(a,[ang.x,ang.y,ang.z],1,()=>turn([[0,r],[length,r1]],color,n))
  }
  function vein(s,pts,r,color=gold,h=.024,n=4){
    for(let i=1;i<pts.length;i++) rod(s(...pts[i-1],h),s(...pts[i],h),r,color,r,n)
  }
  function box(x,y,z,w,h,d,c){
    const a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y+h/2,z+d/2]
    for(let i=0;i<3;i++)for(let side=0;side<2;side++){
      grid(c,1,1,(u,v)=>{
        const q=[]
        q[i]=side?b[i]:a[i]
        q[(i+1)%3]=mix(a[(i+1)%3],b[(i+1)%3],u)
        q[(i+2)%3]=mix(a[(i+2)%3],b[(i+2)%3],v)
        return q
      },!side)
    }
  }
  function lotus(s,x,y,sx,sy,h=.022,c=gold){
    if(!mid)return
    for(const j of [-3,-2,-1,0,1,2,3]){
      const ang=j*.47, l=1-abs(j)*.092
      const f=(u,v,e=0)=>{
        const a=l*(.052+u), b=(v-.5)*.371*l*pow(Math.max(0,sin(PI*u)),.78)
        return s(x+sx*(a*cos(ang)-b*sin(ang)),y+sy*(a*sin(ang)+b*cos(ang)),h+e+.012*(1-abs(v*2-1)))
      }
      grid(c,high?7:4,2,(u,v)=>f(u,v))
      if(high)stripe(f,.12,.86,.43,.55,gilt,.003,5)
    }
  }
  function crest(s,x,y,sx,sy) {
    if(!mid)return
    const f=(u,v,h=0)=>s(x+sx*(u-.5),y+sy*(v-.5),h+.025)
    plate(f,[[0,.5,.5],[.52,.04,.96],[1,.5,.5]],garnet,.012,gold,.11,2,3)
    for(const side of [-1,1]){
      const path=[[.11,.5],[.52,.5+.31*side],[.88,.5],[.52,.5+.19*side],[.31,.5],[.52,.5+.08*side],[.68,.5]]
      vein(f,path,.014,gilt)
      if(high)vein(f,[[.05,.5],[.46,.5+.46*side],[.64,.5+.38*side],[.82,.5+.13*side]],.008,gold)
    }
  }

  // Sculpted blades with a changing chord, twist and camber. The line
  // down each feather is an embossed rachis, not a painted shadow.
  function blade(st,color,edge=trim,angle=0,feather=false) {
    const sample=curve(st)
    const shell=(u,v,h=0,face=1)=>{
      const [x,y,z,w,r,phi=angle,twist=0]=sample(u), t=2*v-1
      const p=t*w, crown=r*(.13+.87*(1-abs(t)**1.42))
      return [x-p*sin(phi),y+twist*t+face*(h+crown),z-p*cos(phi)]
    }
    const n=(st.length-1)*lod(1,2,4), m=lod(2,4,8)
    grid(color,n,m,(u,v)=>shell(u,v))
    grid(color,n,mid?4:2,(u,v)=>shell(u,v,0,-1),true)
    for(const side of [0,1]){
      grid(edge,n,1,(u,v)=>shell(u,side,0,v?1:-1),!!side)
      if(mid) stripe(shell,0,1,side?.93:0,side?1:.07,edge,.006,n)
    }
    if(feather && mid){
      stripe(shell,0,.99,.481,.516,copper,.012,n)
      if(!high)stripe((a,b,h)=>shell(a,1-b,h,-1),.16,.88,.448,.562,gold,.016,2)
      plate(shell,[[.72,.045,.052],[.87,.068,.255],[.995,.37,.53]],gold,.012,false,.03,3,2)
      plate(shell,[[.72,.948,.955],[.87,.745,.932],[.995,.47,.63]],gold,.012,false,.03,3,2)
      if(high){
        const underside=(u,v,h)=>shell(u,1-v,h,-1)
        stripe(underside,.037,.97,.468,.532,gold,.008,n)
        for(const v of [.051,.896])stripe(underside,.132,.965,v,v+.053,trim,.004,n)
        for(const u of [.286,.403,.529,.651,.77]){
          for(const v of [.041,.952]){
            plate(underside,[[u,.49,.51],[u+.117,v-.012,v+.012]],copper,.009,false,.05,4,1)
          }
        }
      }
      if(high){
        // Successive vanes lap over the next barb, tipping from warm
        // ivory to cool silver across the rachis. End at the gilt cuff.
        for(const side of [-1,1])for(let j=0;j<15;j++){
          const base=.162+j*.041, spread=.393-.043*sin(j*1.937)
          grid(j%4===1?nacre:j%3?white:pearl,6,2,(u,v)=>{
            const b=v-.5
            return shell(base+.111*u+.033*b*(1-u**3),.5+side*(.025+u*spread),
              .008+.019*(1-abs(2*b))*sin(PI*u))
          },side>0)
        }
        for(const v of [.461,.521])stripe(shell,.145,.892,v,v+.014,gilt,.017,n)
      }
      if(high)for(const t of [.34,.56,.775]) for(const side of [0,1]){
        const end=side?.94:.06
        plate(shell,[[t,.5,.5],[t+.12,end-.009,end+.009]],steel,.013,false,0,5,1)
        plate(shell,[[t+.013,.5,.5],[t+.136,end-.009,end+.009]],pearl,.014,false,0,5,1)
      }
    }
    return shell
  }
  function fan(ark) {
    // Linked sets of flight feathers unfold in sequence as the load
    // shifts outboard. The spars stay on the main wing hinge.
    const count=ark?7:11, mirror=Math.sign(matrix.determinant())
    const bands=mid?3:1
    for(let k=0;k<bands;k++) {
      const first=Math.floor(count*k/bands),end=Math.floor(count*(k+1)/bands)
      const pivot=[1.63,.03,.08-(ark?1.62:.82)*k/bands]
      joint('Quills',pivot,(g,t,m,a,s)=>{
        const phase=t*2.17+s*4-k*.73
        const flex=sin(phase)*.029+cos(phase*.5)*.016
        g.rotation.x=.049*sin(phase+.96)+k*.043*m-.077*a
        g.rotation.y=mirror*((k-1)*.063*m+k*.019*a)
        g.rotation.z=mirror*(flex+k*.021*stroke(.12+.127*k,.68+.137*k,a))
      },()=>{for(let i=first;i<end;i++)feather(i)})
    }
    function feather(i) {
      const t=i/(count-1)
      const p0=ark?[1.52+t*.43,.02,.2-t*1.8]:[1.53+t*.49,.084,.205-t*.97]
      const p1=ark?[3.63+t*.38,.68-t*.43,-.88-t*1.55]:[3.48+t*.38,.56-t*.43,-.43-t*1.7]
      const p2=ark?[8.1-5.63*pow(t,1.54),1.35-.9*t,-1.42-4.46*sin(1.53*t)]:[8.36-5.93*pow(t,1.31),1.17-1.25*t,-2.26-1.48*sin(2.1*t)]
      const phi=Math.atan2(p1[2]-p2[2],p2[0]-p1[0]),w=ark?.73:.436
      const a=lerp(p0,p1,.86), b=lerp(a,p2,.566), c=lerp(a,p2,.834)
      b[1]+=.135
      blade([[...p0,w*.46,.097,phi*.45,-.051],[...a,w*.93,.121,phi,-.082],[...b,w*.767,.084,phi,-.047],[...c,w*.35,.047,phi,-.018],[...p2,.003,.004,phi,0]],i%3?white:pearl,gold,phi,true)
    }
    for(let i=0;i<(ark?6:8);i++){
      const t=i/(ark?5:7),x=(ark?2.1:1.83)+t*(ark?2.19:3.22),z=.43-t*(ark?1.83:1.32)
      const y=.39+t*.39, phi=1.08-t*.55
      blade([[x-.44,y-.054,z,.25,.081],[x,y,z-.42,.392,.118],[x+.57,y-.03,z-.88,.28,.09],[x+1.04,y-.19,z-1.27,.006,.006]],ark?(i%2?blue:white):gold,ark?gold:copper,phi)
    }
    const wing=blade(ark?[
      [.7,-.06,.08,1.02,.26],[1.84,.16,-.31,1.074,.302],[3.53,.664,-.83,1.053,.27],[5.238,.92,-1.18,.57,.151],[7.352,1.27,-1.625,.012,.013]
    ]:[
      [.51,.01,.42,.97,.28],[1.97,.26,.149,.92,.346],[3.36,.542,-.228,.843,.298],[5.481,.86,-1.109,.615,.202],[7.906,1.081,-2.119,.009,.012]
    ],blue,gold,.27)
    plate(wing,[[.066,.12,.66],[.363,.065,.915],[.536,.094,.803],[.929,.43,.595]],ark?white:blue,.052,gold,.064,3,5)
    flightMechanism(wing,ark)
    lotus(wing,.456,.48,.165,.294,.084)
    const shoulder=blade([[.54,.24,.838,.993,.19],[1.47,.54,.41,.947,.194],[2.393,.643,.222,.721,.178],[3.36,.801,-.369,.049,.04]],white,gold,.39)
    plate(shoulder,[[.052,.18,.7],[.33,.04,.931],[.674,.087,.794],[.97,.32,.57]],pearl,.035,gold,.074)
    if(!ark)lotus(shoulder,.34,.459,.23,.296,.075)
    if(high){
      for(const u of [.268,.408,.72,.825]){
        stripe(wing,u,u+.006,.09,.905,trim,.019,1,8)
        stripe(shoulder,u,u+.004,.16,.838,copper,.051,1,8)
      }
      machineWing(wing,.077)
      for(const u of [.321,.624,.83]){
        panelLine(shoulder,u,.091,.843,.047)
        fastener(shoulder,u,.491,.051)
      }
      for(const v of [.141,.844]) stripe(wing,.456,.974,v,v+.021,gilt,.013,8)
    }
  }

  function streamer(p,len,w,tilt=0,flag=false){
    const c=flag?(light?blue:red):silk
    joint('Pennant',p,(g,t,m,a,s)=>{
      g.rotation.z=.08*sin(t*2.93+s+p[0])
      g.rotation.y=.064*cos(t*2.31+s+p[2])
      g.rotation.x=.093*sin(t*3.56+s+p[1])+.09*m
    },()=>{
      const f=(u,v,h=0)=>{
        const amp=w*(flag?.15:.57), phase=tilt+(flag?.33:.87)*sin(u*8.31+tilt)+.22*u
        const across=(v-.5)*w*(flag?1:1-.84*u*u), k=u*(1-(1-abs(v*2-1))*(flag?.21:.078)*u*u)
        return [p[0]+k*((flag?.133:.286)*sin(k*8)+tilt)+across*sin(phase)+h*cos(phase),
          p[1]+k*amp*sin(7*k+tilt)+across*cos(phase)-h*sin(phase),p[2]-k*len]
      }
      for(const side of [-1,1]){
        grid(c,lod(5,11,22),mid?3:1,(u,v)=>f(u,v),side<0)
        if(mid)for(const v of [0,.92])grid(gold,high?19:9,1,(a,b)=>f(a,v+b*.078,.004*side),side<0)
      }
      if(high && flag) {
        const seal=(u,v,h)=>f(.39+(v-.5)*.39,.25+u*.51,h*.42)
        if(light)lotus(seal,0,.5,1,.53)
        else crest(seal,.5,.5,1,.9)
      }
    })
  }
  // Scale just the luminous core. The nozzle and its Grand Field trail
  // socket stay on the rigid hull at every throttle and detail level.
  function exhaust(p,r,power) {
    const lip=[p[0],p[1],p[2]-.116*r]
    joint('Exhaust',lip,(g,t,m,a,s)=>{
      const flicker=.059*sin(15.19*t+2.93*s+p[0])+.037*cos(21.14*t+p[2])
      const width=.81+.21*m+flicker
      g.scale.set(width,width,.17+1.09*m+.32*a+flicker)
      g.rotation.z=.23*sin(t*7.44+s)
    },()=>place(lip,[-PI/2,0,0],r,()=>{
      turn([[-.105,.301],[.062,.386,power],[.39,.17],[.681,.073,power],[.903,0,power]],fire,lod(4,8,15))
      if(mid)radial(high?11:5,i=>{
        const len=.59+.182*sin(i*7.4)
        grid(i%4?power:fire,high?6:3,1,(u,v)=>{
          const a=.139*u+.093*v*(1-u),d=.416-.23*u+.057*sin(9*u)
          return [d*sin(a),-.08+len*u,d*cos(a)]
        })
      })
    }))
  }
  // The luminous filaments emerge from the recoiling bore. Their short
  // rest length keeps the normalization box that of the ship.
  function muzzle(p,r,lance=false) {
    joint('Discharge',p,(g,t,m,a,s)=>{
      const flash=stroke(.74,.97,a)
      const wide=.003+(1+.093*sin(t*31+s))*flash
      g.scale.set(wide,wide,.003+flash*(lance?4.15:11.27))
      g.rotation.z=t*3.64+s*7
    },()=>place(p,[PI/2,0,0],r,()=>{
      turn([[0,.25],[.135,.41],[.273,.241],[.861,0,glow]],fire,lod(5,9,16))
      if(mid)radial(high?17:7,i=>{
        const length=.184+.607*abs(sin(i*4.67)),size=.272+.458*abs(cos(i*5.21))
        grid(i%3?glow:fire,high?8:3,1,(u,v)=>{
          const d=.241+size*sin(u*1.67),a=.112*v*(1-u)+u*(.38+.31*sin(i*1.31))
          return [sin(a)*d,u*length,cos(a)*d]
        })
      })
    }))
  }
  function drive(p,r,rot=[-PI/2,0,0],power=energy,large=true) {
    // Grand Field attaches flight trails at the nozzle lips. Lift cells
    // and forward projectors share the hardware but never emit a wake.
    if(rot[0]===-PI/2) {
      const exits=root.userData.drives??=[]
      const radii=root.userData.driveRadii??=[]
      exits.push(new T.Vector3(p[0],p[1],p[2]-.116*r).applyMatrix4(matrix))
      radii.push(r*.624)
      exhaust(p,r,power)
    }
    const n=lod(8,12,28)
    place(p,rot,r,()=>{
      const lift=rot[0]===PI
      turn([[-1.7,.84],[-.51,1],[-.36,1.026,steel],[.08,.898],[.115,.766,lift?power:trim],[-.16,.624,deep],[-.14,0,power]],iron,n)
      if(mid) {
        turn([[-1.41,.9],[-1.18,1.017,steel],[-.84,.982],[-.811,.927,trim]],iron,n)
        turn([[-.41,1.02],[-.33,1.056,copper],[-.267,1.031,gold],[-.224,.985]],steel,n)
        turn([[-.13,.547],[-.05,.47,steel],[.035,.31,deep],[.042,0,power]],iron,n)
      }
      if(high) {
        if(lift) liftCollar(power)
        radial(16,i=>{
          box(0,-.751,.966,.22,.42,.104,i%2?iron:steel)
          box(0,-.728,1.021,.072,.28,.024,i%4?copper:power)
        })
        turn([[-.056,.426],[.029,.385,trim],[.037,.361,gilt]],iron,n)
        for(let i=0;i<3;i++) turn([[-1.52+i*.191,.927],[-1.46+i*.191,1.029],[-1.4+i*.191,.96]],i===1?gold:steel,n)
      }
    })
    if(!large)return
    joint('Aperture',p,(g,t,m,a,s)=>{
      const spin=t*1.73+s*3
      if(rot[0]===PI)g.rotation.y=-spin
      else g.rotation.z=spin
      g.scale.setScalar(.96+.042*m+.026*sin(t*6+s)+.083*a)
    },()=>place(p,rot,r,()=>{
      if(mid) radial(high?12:7,i=>{
        place([0,-.058,.673],[0,.32,0],1,()=>box(0,0,0,.092,.181,.211,i%3?gold:gilt))
      })
      turn([[-.111,.319],[.094,.191,power],[.128,0,light?fire:power]],deep,n)
    }))
  }
  function gun(p,r) {
    place(p,[PI/2,0,0],r,()=>{
      turn([[-1.87,.79],[-1.54,1.1],[-.32,.986,steel],[-.1,.796,trim],[0,.65],[.076,0,deep]],iron)
      if(high)radial(8,()=>box(0,-.91,1.015,.22,.82,.113,trim))
    })
    joint('Recoil',p,(g,t,m,a)=>{
      // A short take-up, then the fast slide into the recoil sleeve.
      g.position.z=p[2]+r*(.209*stroke(.19,.55,a)-1.178*stroke(.67,.96,a))
      g.rotation.z=.29*a
    },()=>{
      muzzle([p[0],p[1],p[2]+r*1.538],r*1.94)
      place(p,[PI/2,0,0],r,()=>{
        turn([[-1.28,.57],[.475,.58],[.653,.638,gold],[1.354,.641],[1.621,.513,trim],[1.621,.36,steel],[1.45,.26,deep],[1.45,0,glow]],iron,lod(6,10,18))
        if(high){
          for(const y of [.17,.76,.96,1.16])turn([[y,.57],[y+.045,.69],[y+.101,.57]],y===.17?glow:steel,14)
          radial(12,i=>{
            box(0,1.299,.588,.084,.409,.067,i%3?copper:gilt)
            box(0,.558,.592,.057,.209,.046,i%2?deep:glow)
          })
        }
      })
    })
  }

  function flightMechanism(wing,ark=false) {
    const back=(u,v,h)=>wing(u,1-v,h,-1)
    if(mid)for(let i=0;i<7;i++){
      const u=.266+i*.079
      stripe(back,u,u+.047,.787,.828,i===6?fire:energy,high?.094:.031,high?6:1)
    }
    if(!high)return
    const shell=plate(back,[[.034,.109,.541],[.212,.089,.817],[.435,.133,.912],[.681,.264,.826],[.947,.397,.666]],light?navy:iron,.063,trim,.061,6,9)
    for(const u of [.079,.167,.283,.429,.566,.694,.816,.891]){
      panelLine(shell,u,.041,.954,.017)
      for(const v of [.144,.794])fastener(shell,u+.027,v,.019,.017)
    }
    for(const v of [.039,.717])stripe(shell,.106,.847,v,v+.027,gold,.029,19)
    for(let j=0;j<4;j++){
      const u=.067+j*.192
      const p=plate(shell,[[u,.189,.582],[u+.059,.092,.656],[u+.162,.213,.614],[u+.181,.251,.474]],light?white:garnet,.047,trim,.088,4,6)
      if(j<3)radiator(p,.103,.164,.553,.416,.036,7)
      stripe(p,.024,.782,.786,.842,steel,.032,9)
      if(j<2){
        const x=.291+j*.287
        const a=back(x,.16,.081),b=back(x+.163,.173,.086),z=lerp(a,b,.634)
        rod(a,z,.047,steel)
        rod(z,b,.032,gilt)
        rod(lerp(a,b,.579),z,.061,gold)
      }
    }
    if(ark){
      turbine(back(.353,.707,.072),.213)
      turbine(back(.189,.79,.063),.268)
    }
  }
  // The pursuit craft breathes through a pair of forward inlets. A
  // canted aperture and overlapping guide vanes mask the hot chamber.
  function intakes() {
    place([1.511,-.303,2.039],[.093,.293,-.097],1,()=>{
      const profile=curve([[-.982,.023,.087,.053],[-.617,.113,.341,.13],[-.289,.089,.497,.231],[0,.014,.473,.256]])
      const port=(u,v,h=0)=>{
        const [z,y,w,r]=profile(u), x=signpow(sin(v*tau),.74), k=signpow(cos(v*tau),.78)
        return [x*(w+h),y+k*(r+h)+x*.066,z+.21*k-.111*x]
      }
      if(!high){
        grid(iron,1,8,(u,v)=>port(u,v))
        grid(copper,1,8,(u,v)=>port(1,v,.029-u*.096))
        grid(deep,1,8,(u,v)=>lerp([0,0,-.139],port(1,v,-.067),u))
        for(let i=-2;i<3;i++){
          const x=i*.112
          grid(glow,1,1,(u,v)=>[x+.052*(v-.5)+.038*u,.274*(u-.5),.318*(u-.5)-.111*x-.048])
        }
        return
      }
      grid(steel,10,26,(u,v)=>port(u,v))
      stripe(port,.376,.829,.23,.837,black,.023,9,14)
      for(const [a,b,c] of [[.638,.683,copper],[.831,.978,iron],[.98,1,gold]]){
        stripe(port,a,b,0,1,c,.032,4,24)
      }
      grid(gold,1,28,(u,v)=>port(1,v,.039-u*.084))
      grid(iron,1,28,(u,v)=>port(1-u*.137,v,-.046))
      grid(deep,1,28,(u,v)=>lerp([0,0,-.163],port(.863,v,-.042),u))
      for(let i=-3;i<=3;i++){
        const x=i*.111,d=.192-.007*i*i
        const a=[x-.053,-d+.147*x,-.316-.207*x],b=[x+.053,d+.147*x,d*.624-.207*x]
        rod(a,b,.027,steel,.039,5)
        rod([a[0],a[1],a[2]+.036],[b[0],b[1],b[2]+.036],.018,glow,.009,5)
      }
    })
  }
  function pursuitWing() {
    const wing=blade([
      [.52,-.085,.792,1.799,.297,.136],[1.548,.021,.369,1.944,.348,.405],[2.94,.169,-.519,1.506,.21,.58],
      [4.385,.182,-1.571,.914,.163,.691],[5.617,.012,-2.436,.482,.119,.649],[7.34,-.42,-4.277,.005,.009,.72]
    ],black,copper)
    flightMechanism(wing)
    const a=plate(wing,[[.019,.127,.734],[.204,.057,.518],[.443,.033,.686],[.693,.051,.631],[.973,.146,.615]],red,.062,gold,.034,4,6)
    plate(wing,[[.061,.531,.953],[.265,.451,.937],[.426,.651,.932],[.714,.594,.914],[.87,.65,.765]],garnet,.069,copper,.046)
    plate(wing,[[.273,.115,.135],[.402,.079,.474],[.61,.207,.48],[.731,.22,.33]],garnet,.095,trim)
    crest(a,.409,.423,.31,.759)
    const talon=blade([
      [.53,.219,.998,.61,.217,.721],[1.43,.423,.527,.69,.179,.71],[2.32,.41,-.189,.631,.182,.867],[3.84,.39,-1.532,.005,.012,.76]
    ],black,copper)
    const fluke=blade([[.62,.129,2.677,.21,.084,.35],[1.403,.238,1.74,.67,.168,.575],[2.04,.214,.974,.725,.14,.624],[3.087,.389,-.384,.044,.031,.821]],red,gold)
    plate(fluke,[[.041,.269,.761],[.321,.048,.922],[.74,.072,.88],[.954,.383,.685]],red,.036,copper)
    if(mid)stripe(talon,.196,.736,.132,.152,gilt,.039)
    for(let j=0;j<4;j++){
      const u=.236+j*.121
      const [x,y,z]=wing(u,.79)
      const vane=()=>{
        const f=blade([[x-.22,y-.097,z+.316,.38,.089,.56],[x+.169,y-.143,z-.249,.57,.086,.698],[x+.68,y-.152,z-1.032+.096*j,.006,.008,.681]],j%2?red:garnet,trim)
        if(high) {
          stripe(f,.196,.96,.159,.209,gold,.021,9)
          stripe(f,.117,.89,.211,.237,steel,.013,9)
          for(const a of [.291,.491,.691])stripe(f,a,a+.041,.233,.821,black,.016,2,4)
          const base=[x-.12,y-.107,z+.23],end=[x+.195,y-.094,z-.116]
          rod(base,end,.087,iron)
          for(const u of [.06,.19,.74,.91])rod(lerp(base,end,u),lerp(base,end,u+.064),.092,gold)
        }
      }
      if(mid)joint('Air brake',[x-.1,y-.099,z+.201],(g,t,m,a,s)=>{
        const lift=stroke(.12+.1*j,.64+.09*j,a)
        g.rotation.x=.046*sin(t*2.17+s-j*.81)+.36*lift-.136*m
      },vane)
      else vane()
      if(mid)stripe(wing,u,u+.006,.035,.929,deep,.107,1,high?9:5)
    }
    if(mid)intakes()
    if(high) {
      machineWing(wing,.113)
      machineWing(talon,.064)
      // Overlapping rolled plates reinforce the hooked leading edge.
      for(let j=0;j<8;j++){
        const u=.174+.084*j
        const edge=plate(wing,[[u,.024,.057],[u+.049,.018,.141],[u+.103,.038,.093]],
          j%2?black:iron,.112,copper,.108,4,5)
        stripe(edge,.239,.847,.136,.219,gilt,.011,6)
        for(const v of [.373,.561,.749])fastener(edge,.502,v,.019,.013)
      }
      for(let j=0;j<5;j++){
        const u=.271+.071*j
        plate(fluke,[[u,.154,.181],[u+.044,.151,.282],[u+.113,.289,.655]],garnet,.056,gold,.093,4,5)
      }
      for(const v of [.079,.634])stripe(a,.18,.842,v,v+.013,gold,.056,23)
      for(const u of [.134,.254,.493,.623,.742]){
        for(const v of [.128,.816])stripe(wing,u,u+.016,v,v+.028,gilt,.114)
        stripe(wing,u+.008,u+.011,.072,.895,gold,.113,1,8)
      }
      for(let i=0;i<11;i++){
        const u=.168+i*.036
        const [x,y,z]=wing(u,.045)
        rod([x,y-.19,z],[x+.021,y-.12,z],.019,i%4?glow:steel)
      }
    }
  }

  function mask(bird) {
    // Eagle, falcon and swan have distinct culmen and gape profiles.
    const beak=hull(bird?[
      [-.24,.076,.435,.296],[.26,.064,.41,.237],[.72,.008,.272,.157],[1.02,-.079,.141,.107],[1.298,-.194,.005,.005]
    ]:[
      [-.483,.062,.56,.351],[.036,.067,.501,.374],[.59,.038,.359,.269],[.915,-.093,.226,.208],[1.134,-.316,.117,.137],[1.259,-.662,.006,.008]
    ],light?gold:copper,.843)
    pair(()=>{
      plate(beak,[[.032,.016,.26],[.346,.006,.319],[.727,.004,.246],[.957,.031,.176]],light?gold:copper,.027,trim,.032)
      if(mid) {
        stripe(beak,.074,.867,.294,.313,deep,.026,12)
        plate(beak,[[.275,.128,.132],[.315,.116,.154],[.38,.139,.148]],iron,.048,false,.04,3,2)
        stripe(beak,.056,.936,.012,.026,gilt,.046,12)
        stripe(beak,.205,.216,.016,.34,copper,.039,1,8)
        if(high){
          const slit=plate(beak,[[.158,.116,.119],[.243,.083,.165],[.341,.059,.142],[.418,.072,.076]],deep,.054,gilt,.107,5,6)
          for(let j=0;j<6;j++){
            const u=.143+j*.113
            stripe(slit,u,u+.037,.08,.909,steel,.006,1,4)
          }
          for(const v of [.223,.251])stripe(beak,.087,.749,v,v+.009,gilt,.042,17)
        }
      }
    })
  }

  function interceptor() {
    const fighter=hull([
      [-4.26,.159,.114,.121],[-3.21,.11,.749,.363],[-1.754,-.051,1.09,.603],[.267,-.029,1.258,.721],[1.96,-.031,.869,.621],
      [2.74,.009,.673,.46],[3.352,-.032,.411,.262]
    ],deep,.825)
    const canopy=hull([
      [.771,.428,.206,.087],[1.427,.545,.595,.318],[2.029,.556,.573,.394],[2.654,.432,.472,.309],[3.068,.294,.241,.124]
    ],glass,.861)
    for(const t of [0,.316,.721,.947])stripe(canopy,t,t+.036,-.288,.288,iron,.022,1,lod(6,12,24))
    const dorsal=hull([[-4.42,.091,.018,.027],[-3.191,.37,.418,.29],[-1.093,.513,.481,.357],[.314,.599,.589,.245],[1.484,.555,.35,.163]],armor,.671)
    place([0,.008,3.236],zero,light?1:[.86,.893,1.12],()=>mask(false))
    pair(side=>{
      plate(fighter,[[.072,.046,.338],[.336,.04,.384],[.553,.032,.296],[.764,.101,.267],[.973,.16,.185]],armor,.068,trim,.081,5,7)
      const fairing=plate(fighter,[[.415,.054,.38],[.571,.038,.346],[.728,.062,.321],[.789,.104,.352],[.883,.143,.225]],main,.133,gold,.066,4,6)
      plate(fighter,[[.722,.029,.169],[.783,.044,.188],[.941,.069,.204],[.995,.088,.117]],main,.149,trim)
      plate(fighter,[[.691,.265,.38],[.822,.23,.39],[.899,.322,.424],[.976,.317,.427]],light?white:garnet,.094,copper)
      plate(fighter,[[.2,.331,.499],[.53,.324,.491],[.673,.332,.42],[.75,.34,.419],[.864,.398,.451]],iron,.079,steel)
      plate(dorsal,[[.08,.025,.305],[.407,.013,.263],[.659,.013,.327],[.872,.097,.202]],main,.043,trim)
      if(mid){
        stripe(canopy,.034,.98,.23,.264,gold,.033,14)
        stripe(canopy,.027,.973,.009,.022,steel,.016,17)
        for(let i=0;i<7;i++){
          const u=.088+i*.039
          stripe(dorsal,u,u+.015,.107,.296,iron,.068,1,5)
          if(high)stripe(dorsal,u,u+.01,.13,.213,i%3?steel:glow,.074,1,4)
        }
        if(light)lotus(fairing,.447,.5,.207,.298,.018)
        else crest(fairing,.453,.497,.508,.782)
        plate(fighter,[[.789,.212,.215],[.873,.152,.286],[.975,.233,.253]],deep,.121,gold,.084,5,4)
      }
      plate(fighter,[[.818,.202,.217],[.874,.202,.245],[.951,.235,.241]],glow,.165,false,.02,4,3)
      if(high)plate(fighter,[[.831,.213,.217],[.874,.218,.23],[.936,.231,.237]],fire,.17,false,.02,4,2)
      const engine=hull([[-3.55,-.098,.368,.369,.767],[-2.66,-.086,.498,.486,.836],[-1.421,-.047,.546,.511,.896],[-.46,-.081,.507,.367,1.039],[.628,-.034,.078,.092,1.09]],iron,.856)
      for(const v of [-.136,.102,.348]){
        plate(engine,[[.006,v+.018,v+.175],[.305,v,v+.228],[.614,v+.046,v+.212],[.896,v+.061,v+.138]],v===.102?armor:main,.045,trim,.1,4,4)
        if(high)for(const u of [.239,.391,.423,.711])stripe(engine,u,u+.009,v+.026,v+.2,copper,.058,1,7)
      }
      drive([.763,-.097,-3.93],.431)
      joint('Stabilizer',[.769,.179,-1.373],(g,t,m,a,s)=>{
        g.rotation.z=side*(.15*a+.068*m+.037*sin(2.17*t+s))
        g.rotation.y=side*(.22*a-.094*m)
      },()=>{
        if(!light){
          rod([1.037,1.009,-2.437],[1.107,1.712,-2.898],.031,gold,.013)
          streamer([1.097,1.512,-2.811],3.491,.439,side*.393)
        }
        place([.769,.179,-1.373],[0,.159,1.156],1,()=>{
          const s=blade([[0,0,0,.957,.106],[.373,.012,-.51,.861,.111],[1.039,.052,-1.09,.413,.069],[1.638,.079,-1.546,.03,.025]],armor,trim)
          plate(s,[[.028,.083,.75],[.284,.079,.862],[.715,.138,.765],[.944,.26,.53]],light?blue:black,.03,gold)
          if(high){
            stripe(s,.091,.973,.29,.328,gilt,.041)
            for(const u of [.129,.371,.613])stripe(s,u,u+.017,.102,.918,steel,.037,1,7)
            for(let j=0;j<6;j++)stripe(s,.121+j*.081,.159+j*.081,.826,.869,j%3?gold:glow,.024,2,1)
          }
        })
      })
      place([.623,-.317,-.688],[0,.08,-1.054],1,()=>blade([[0,0,.413,1.103,.142],[.717,.01,-.276,.544,.093],[1.399,0,-1.263,.027,.018]],armor,gold))
      joint('Wing',[.831,.057,0],(g,t,m,a,s)=>{
        g.rotation.z=side*(.048*sin(t*2.17+s*4)+m*.046-a*.045)
        g.rotation.y=side*(.147*m+.033*a)
      },()=>{
        if(light)fan(false)
        else pursuitWing()
        const mount=hull([[-1.07,-.193,.18,.126,1.566],[-.316,-.251,.361,.318,1.6],[.513,-.231,.272,.264,1.668],[.883,-.223,.157,.17,1.683]],iron,.75)
        plate(mount,[[.083,.029,.457],[.534,.106,.436],[.966,.163,.367]],armor,.036,trim)
        if(mid)for(let i=0;i<5;i++)stripe(mount,.423+.088*i,.449+.088*i,.178,.44,glow,.057,1,7)
        if(high){
          turbine([2.661,.325,light?.591:.453],.218)
          turbine([1.969,.101,.947],.132)
        }
        gun([1.681,-.23,.947],.168)
      })
      if(high) {
        for(const z of [-2.88,-2.53,-2.19]){
          rod([.393,.383,z],[.756,.401,z+.109],.045,steel)
          rod([.421,.397,z],[.649,.415,z+.069],.025,gilt)
        }
        for(let i=0;i<5;i++){
          const u=.369+i*.047
          stripe(fighter,u,u+.018,.392,.471,deep,.103,2,5)
          stripe(fighter,u,u+.009,.405,.458,i%2?gold:glow,.11,1,4)
        }
      }
      if(high) interceptorTrim(fighter,canopy,dorsal)
      if(light&&side===1)streamer([.036,.869,-.532],5.539,.259,.393)
    })
  }

  // The upper decks are fitted with an octagonal plinth and projecting
  // eaves. Dimensions are half-widths, including the clipped corners.
  function plinth(w,d,h,y,color,flare=.95) {
    const q=[[.84,1],[1,.84],[1,-.84],[.84,-1],[-.84,-1],[-1,-.84],[-1,.84],[-.84,1]]
    const p=(i,r,a)=>[w*q[i%8][0]*r,a,d*q[i%8][1]*r]
    for(let i=0;i<8;i++){
      grid(color,1,1,(u,v)=>p(i+u,mix(flare,1,v),y+h*v))
      grid(color,1,1,(u,v)=>p(i+u,1-v,y+h))
      grid(color,1,1,(u,v)=>p(i+u,v*flare,y))
    }
  }
  function spire(p,r,h,tall=false) {
    place(p,zero,[r,h,r],()=>{
      turn([[0,1],[.21,.78],[.246,.893,trim],[.378,.464],[.734,.211],[1,0,gold]],armor,lod(5,8,12))
      if(mid)turn([[.31,.58],[.4,.501,copper],[.451,.502,gold],[.51,.381],[.571,.368,trim],[.61,.279]],steel,8)
      if(high) {
        turn([[.653,.287],[.706,.34,gold],[.748,.214,gilt],[.827,.134]],trim,8)
        if(tall)radial(6,()=>rod([0,.08,.667],[0,.518,.59],.11,gold,.004,5))
      }
    })
  }
  // A pointed arch with a recessed reveal. The two spring points sit
  // squarely atop the column capitals even on the narrowing upper storeys.
  const lamp=alloy(0xffb039,.19,.42,0xff820a,.78)
  function arch(x,y,z,w,h,d,stone){
    const archPoint=(t,k,a)=>{
      const u=2*t-1, q=1-abs(u)
      return [x+u*(w+k),y+h*Math.sqrt(q)*(.88+.12*cos(4*PI*q))+.76*k,z+a]
    }
    grid(stone,16,1,(u,v)=>archPoint(u,v*d,v*.017))
    grid(copper,16,1,(u,v)=>archPoint(u,0,-v*.081))
    grid(gilt,16,1,(u,v)=>archPoint(u,d*(.71+.17*v),.019))
  }
  function pavilion(x,y,z,r,levels=1) {
    place([x,y,z],zero,r,()=>{
      for(let i=0;i<levels;i++){
        place([0,i*.911,0],zero,[1-i*.117,1,1-i*.117],()=>{
          plinth(high?.639:.882,high?.639:.882,.817,0,navy)
          plinth(1.125,1.125,.183,.744,gold,.779)
          if(!mid)return
          plinth(1.083,1.083,.142,.906,white,1.02)
          plinth(.946,.946,.098,.047,gold,1.066)
          radial(4,()=>{
            for(const dx of high?[-.74,0,.74]:[-.657,.657]){
              place([dx,0,.918],zero,1,()=>{
                turn([[.108,.131],[.26,.086,gold],[.637,.08,pearl],[.772,.157,gold]],white,high?7:4)
                if(high) {
                  turn([[.512,.083],[.573,.091,gold],[.597,.089,white],[.622,.1,trim]],white,6)
                  if(dx<.72){
                    arch(.37,.487,.049,.305,.222,.083,white)
                    box(.37,.194,.057,.613,.089,.047,gilt)
                    for(let k=-2;k<3;k++)box(.37+.102*k,.154,.059,.027,.152,.032,copper)
                    turn([[.166,.097],[.19,.128,gold],[.213,.112]],white,6)
                    // Pierced bronze oil lamp beneath the vaulted ceiling.
                    place([.37,.442,-.075],zero,1,()=>{
                      turn([[0,0],[.042,.071],[.157,.057,lamp],[.201,.017],[.345,.009]],gold,6)
                    })
                  }
                }
              })
            }
          })
        })
      }
      const top=levels*.911, s=1-(levels-1)*.117
      place([0,top,0],zero,s,()=>{
        const profile=high?
          [[0,.938],[.164,.955,gilt],[.216,.865],[.349,.853],[.481,.795],[.638,.651],[.747,.459],[.813,.238],[.891,.084,gold]]:
          [[0,.938],[.164,.955,gilt],[.216,.865],[.474,.744],[.724,.453],[.848,.163]]
        turn(profile,pearl,lod(7,12,24))
        spire([0,.782,0],.211,.628)
        if(!mid)return
        turn([[.164,.948],[.206,.948],[.277,.858,gilt]],gold,high?24:12)
        radial(high?12:6,()=>{
          for(let j=3;j<profile.length;j++){
            const [a,r]=profile[j-1],[b,s]=profile[j]
            rod([0,a,r],[0,b,s],.023,gold,.022,high?5:4)
          }
        })
        if(high)radial(4,()=>spire([.817,.091,.817],.1,.474))
      })
    })
  }
  function mast(p,h,scale=1) {
    const [x,y,z]=p
    rod(p,[x,y+h,z],.039*scale,steel,.02*scale)
    spire([x,y+h-.046,z],.08*scale,.226*scale)
    streamer([x,y+h-.347*scale,z],1.117*scale,.634*scale,.11,true)
    streamer([x,y+h-.052*scale,z],(light?3.45:2.49)*scale,.133*scale,.25)
  }

  function citadel(x,y,z,r,h) {
    place([x,y,z],zero,r,()=>{
      plinth(.681,.759,.856,-.841,black,.871)
      plinth(.772,.878,.436,0,black,.817)
      turn([[.339,.755],[.546,.853,copper],[.646,.631],[.903,.43,black],[.948,.321,trim]],iron,lod(6,8,12))
      spire([0,.846,0],.391,h,true)
      if(mid)radial(4,()=>{
        spire([.571,.392,.579],.136,.647)
        for(let i=0;i<4;i++)box(-.418+.27*i,.245,.863,.082,.153,.048,glow)
        if(high){
          box(0,.39,.886,1.31,.057,.048,trim)
          for(let i=0;i<5;i++)box(-.531+.27*i,.251,.883,.043,.37,.043,steel)
        }
      })
    })
  }

  function neck(st,cobra) {
    const profile=curve(st)
    const s=(u,v,h=0)=>{
      const [y,z,w,r,tilt]=profile(u),rho=(r+h)*cos(v*tau)
      return [-(w+h)*sin(v*tau),y-rho*sin(tilt),z+rho*cos(tilt)]
    }
    grid(cobra?black:navy,lod(7,16,38),lod(6,12,32),(u,v)=>s(u,v))
    const count=lod(4,6,11)
    for(let i=0;i<count;i++){
      const u=i/count, len=.982/count
      const breast=plate(s,[[u,-.043,.043],[u+len*.304,-.148,.148],[u+len*.685,-.181,.181],[u+len*1.03,-.132,.132]],cobra?black:i%2?white:pearl,.046,trim,.056,high?2:1,lod(3,5,10))
      if(high) {
        stripe(breast,.056,.109,.057,.951,gilt,.009,1,8)
        if(cobra)for(const side of [1,-1]){
          const scroll=[[.061,.478],[.236,.348],[.471,.162],[.729,.082],[.922,.174],[.937,.308],[.788,.391],[.636,.33],[.661,.223],[.768,.243]]
          vein(breast,scroll.map(([a,b])=>[a,.5+(b-.5)*side]),.012,gold,.015)
        }
      }
      if(!cobra) pair(()=>{
        plate(s,[[u-.021,.132,.328],[u+len*.427,.091,.382],[u+len*.968,.145,.405]],i%3?white:pearl,.032,gold,.068,high?3:1,lod(2,4,6))
      })
      if(mid)plate(s,[[u,.419,.581],[u+len*.493,.383,.617],[u+len,.41,.59]],cobra?black:white,.043,gold,.082,2,5)
    }
    return s
  }
  function eyes(s,cobra) {
    pair(()=>{
      const orbit=plate(s,[[.219,.052,.241],[.487,.119,.356],[.712,.19,.342],[.907,.207,.266]],deep,.058,trim,.046,lod(1,2,4),lod(2,3,6))
      const iris=plate(orbit,[[.307,.179,.224],[.447,.217,.597],[.609,.349,.613],[.805,.459,.473]],glow,.024,false,.02,lod(1,2,4),lod(1,2,3))
      if(mid) {
        if(cobra)plate(iris,[[.402,.507,.53],[.443,.053,.934],[.545,.462,.543]],deep,.016,false,.01,3,2)
        stripe(iris,.261,.387,.392,.634,fire,.021,2,2)
      }
      plate(s,[[.133,.063,.202],[.447,.031,.154],[.783,.004,.186],[.93,.022,.231]],cobra?black:white,.079,gold,.076,lod(1,2,5),lod(2,3,5))
      plate(s,[[.035,.178,.213],[.254,.128,.368],[.51,.258,.421],[.789,.306,.391]],cobra?iron:pearl,.074,copper,.058,lod(1,2,4),lod(2,3,5))
      if(high)stripe(s,.163,.87,.043,.053,gilt,.096,9)
    })
  }
  function swan() {
    const shaft=neck([
      [-.338,-.59,1.016,.714,.73],[.094,.024,.799,.669,.682],[.876,.342,.59,.5,-.044],
      [1.562,.098,.444,.369,-.499],[2.188,-.278,.365,.303,-.296],[2.738,-.324,.357,.304,.348],
      [3.214,.123,.412,.321,1.027],[3.31,.579,.427,.357,1.57]
    ],false)
    if(mid)lotus(shaft,.257,0,.117,.122,.083)
    if(high)pair(()=>{
      fuelLine(shaft,.121,.731,.277,.021,.041)
      for(let i=0;i<7;i++)fastener(shaft,.201+i*.089,.216,.059,.019)
    })
    joint('Swan head',[0,3.277,.521],(g,t,m,a,s)=>{
      g.rotation.x=.1*sin(t*1.67+s*4)+.081*m-.114*a
      g.rotation.y=.118*cos(t*1.29+s*7)
    },()=>{
      const face=hull([[.132,3.24,.319,.29],[.507,3.375,.49,.402],[.913,3.342,.442,.355],[1.234,3.243,.289,.232],[1.403,3.19,.16,.158]],white,.84)
      eyes(face,false)
      place([0,3.161,1.124],[.171,0,0],.789,()=>mask(true))
      pair(()=>{
        for(let i=0;i<4;i++){
          const x=.117+i*.123,y=3.638-.123*i,z=.899-.165*i
          place([x,y,z],[.353-.221*i,1.327,.021],1,()=>{
            blade([[0,.036,0,.1,.047],[.53,.091,.046,.137,.112],[.874,.115,.084,.123,.081],[1.616-i*.08,.329-.139*i,.088,.007,.009]],gold,gilt)
          })
        }
      })
    })
  }

  function aegis() {
    const pivot=[0,-.411,3.019]
    place(pivot,[PI/2,0,0],1,()=>{
      turn([[-.517,.41],[-.212,.53,navy],[-.118,.519,gold],[.039,.451,white],[.104,.413,gold],[.089,.336,copper],[.073,.301,navy],[.089,.176,glow],[.122,0,fire]],iron,lod(6,12,32))
      if(high)radial(20,i=>{
        box(0,.083,.396,.044,.099,.089,i%2?gilt:gold)
        box(0,.074,.357,.028,.052,.034,i%4?navy:fire)
      })
    })
    if(mid)joint('Aegis vanes',pivot,(g,t,m,a,s)=>{
      g.rotation.z=t*.617+s+2.19*a
      g.position.z=pivot[2]+.193*stroke(.06,.67,a)
    },()=>place(pivot,[PI/2,0,0],1,()=>{
      radial(9,i=>{
        grid(i%3?gilt:fire,high?12:5,high?4:2,(u,v)=>{
          const angle=u*.937+(v-.5)*.532*sin(PI*u),r=.109+.247*u
          return [r*sin(angle),.174-.079*u+.043*sin(PI*v),r*cos(angle)]
        })
      })
      turn([[.149,.119],[.239,.087,gold],[.239,.064,glow],[.257,0,fire]],navy,high?24:12)
    }))
    // Keep the shield open between the illuminated ribs so the figurehead
    // stays legible during the attack.
    joint('Aegis lattice',pivot,(g,t,m,a,s)=>{
      const spread=stroke(.43,.99,a)
      const r=.018+spread*4.89
      g.scale.set(r,r,.011+spread*2.91)
      g.position.z=pivot[2]+.11+.419*stroke(.03,.57,a)
      g.rotation.z=t*.37+s+1.568*a
    },()=>place(pivot,zero,1,()=>{
      const point=(angle,r)=>[sin(angle)*r,cos(angle)*r,.39*(1-r*r)]
      const ring=(r,w,c)=>{
        grid(c,lod(14,48,96),1,(u,v)=>point(u*tau,r+w*v))
      }
      ring(.516,.019,glow)
      if(mid){
        ring(.434,.009,fire)
        ring(.203,.007,glow)
      }
      for(let i=0;i<(mid?16:6);i++){
        const angle=i*tau/(mid?16:6)
        grid(i%2?glow:fire,lod(4,9,22),1,(u,v)=>{
          const a=angle+u*(mid?.3927:1.0472),r=.512-.219*sin(u*PI)+.008*v
          return point(a,r)
        })
        if(high){
          grid(gold,5,3,(u,v)=>point(angle+.057*(v-.5)*sin(PI*u),.469+.113*u))
          grid(glow,14,1,(u,v)=>point(angle+.57*u+.024*v,.091+.427*u))
          grid(fire,13,1,(u,v)=>point(angle+.346*u+.022*v*(1-u),.511+.113*u))
          grid(glow,18,1,(u,v)=>point(angle+.397*u,.351+.098*sin(u*PI)+.004*v))
        }
      }
    }))
  }
  function ark() {
    const keel=hull([[-3.782,-.597,.877,.484],[-3.38,-.567,1.625,.79],[-1.617,-.532,1.95,.94],[.311,-.48,1.786,.832],[1.729,-.413,1.385,.792],[2.67,-.381,.706,.619],[3.06,-.272,.038,.059]],navy,.627)
    pair(side=>{
      if(high) arkTrim(keel)
      plate(keel,[[.005,.028,.248],[.311,.011,.214],[.568,.033,.233],[.864,.063,.216],[.969,.098,.194]],white,.053,gold,.073,5,7)
      plate(keel,[[.012,.282,.36],[.326,.248,.361],[.556,.311,.387],[.72,.24,.415],[.879,.257,.334]],white,.077,gold,.086,5,5)
      plate(keel,[[.094,.36,.489],[.378,.391,.483],[.708,.433,.488],[.892,.347,.407]],pearl,.052,trim,.096,4,5)
      if(mid) {
        stripe(keel,.091,.746,.236,.253,steel,.059,14)
        for(let j=0;j<13;j++){
          const u=.129+j*.044
          stripe(keel,u,u+.027,.238,.251,energy,.075,2)
          if(high)stripe(keel,u,u+.014,.359,.421,trim,.084,1,5)
        }
      }
      joint('Pinion',[1.032,-.074,0],(g,t,m,a,s)=>{
        g.rotation.z=side*(.074*sin(t*1.12+s*6)+.088*m+.13*a)
        g.rotation.y=side*(m*.117-a*.086)
      },()=>fan(true))
      if(mid){
        pavilion(.847,.386,-1.861,.336)
        pavilion(.757,.376,.685,.318)
        mast([.782,.471,-2.901],1.326,.679)
      }
      drive([1.108,-.676,-3.702],.501,[-PI/2,0,0],glow,false)
    })
    aegis()
    joint('Aegis neck',[0,-.345,2.092],(g,t,m,a,s)=>{
      g.rotation.x=.037*sin(t*1.707+s*3)+.061*m-.079*a
      g.rotation.z=.036*sin(t*.907+s*4)
    },()=>place([0,-.134,2.211],zero,.875,swan))
    place([0,.198,-.958],zero,1,()=>{
      plinth(1.367,2.341,.208,0,gold)
      plinth(1.271,2.326,.132,.122,white)
    })
    pavilion(0,.43,-.826,.727)
    pavilion(0,.433,-2.18,.554)
    mast([0,.471,-2.937],1.988,1.075)
    drive([0,-1.776,-.352],1.364,[PI,0,0])
    drive([0,-.61,-3.891],.724)
    if(mid){
      const disc=(u,v,h=0)=>[v*1.592,-1.797-h,u*1.286-.873]
      lotus(disc,0,0,.761,.603,.016,fire)
      for(let j=0;j<13;j++){
        const u=.198+.047*j
        pair(()=>stripe(keel,u,u+.005,.087,.209,copper,.082,1,6))
      }
    }
  }

  function cobra() {
    const path=[
      [-.51,-.42,.613,.439,.8],[.072,.091,.486,.467,.71],[.731,.391,.333,.346,-.064],
      [1.431,.156,.296,.342,-.519],[2.113,-.169,.326,.341,-.382],[2.526,-.193,.37,.341,.463],
      [2.916,.127,.389,.386,1.036],[2.989,.498,.417,.32,1.57]
    ]
    const bib=neck(path,true)
    if(high)pair(()=>fuelLine(bib,.091,.799,.156,-.008,.051))
    const hoodWidths=[.403,.589,.626,.871,1.216,1.123,.773,.372]
    const fanShape=curve(path.map(([y,z,,r,tilt],i)=>[y,z-.059,hoodWidths[i],r*.7,tilt]))
    const hood=(u,v,h=0)=>{
      const [y,z,w,r,tilt]=fanShape(u), x=-(w+h)*sin(v*tau)
      const bow=(r+h)*cos(v*tau)+x*x*.324
      return [x,y-bow*sin(tilt),z+bow*cos(tilt)]
    }
    grid(iron,lod(6,12,32),lod(8,14,38),(u,v)=>hood(u,v))
    const count=lod(4,6,11)
    for(let j=0;j<count;j++){
      const u=.071+.924*j/count,l=.894/count
      pair(()=>{
        for(const [v,end] of high?[[.024,.213],[.212,.377],[.37,.486]]:[[.019,.248],[.247,.477]]){
          const color=!mid||v>.3||v<.1?red:garnet
          const tile=plate(hood,[[u,v,end-.036],[u+.367*l,v,end],[u+l,v+.008,end]],color,.032,copper,.036,high?3:1,lod(2,3,6))
          if(high){
            stripe(tile,.046,.084,.053,.928,gold,.006,1,5)
            stripe(tile,.934,.979,.03,.978,black,.007,1,5)
            if(v<.1 || v>.3){
              // Keel-shaped scales laid on the flaring face of the hood.
              for(let n=0;n<3;n++){
                const t=.191+.314*n
                grid(n===1?garnet:black,3,2,(x,y)=>{
                  const w=sin(PI*x)
                  return tile(.109+.741*x,t+.239*w*(y-.5),.009+w*.026*(1-abs(2*y-1)))
                })
                stripe(tile,.241,.762,t-.013,t+.013,n===1?gilt:copper,.031,3)
              }
            }
          }
        }
      })
    }
    if(mid) {
      const spine=plate(hood,[[.014,.427,.573],[.347,.451,.549],[.717,.463,.537],[.973,.432,.568]],black,.067,gold,.089,high?8:5,5)
      pair(()=>stripe(hood,.071,.964,.228,.244,gold,.05,23))
      if(high)for(const u of [.203,.439,.711,.878]) crest(spine,u,.5,.252,.768)
    }
    joint('Cobra skull',[0,2.925,.332],(g,t,m,a,s)=>{
      g.rotation.x=.085*sin(t*1.91+s*3)-a*.163+.19*stroke(.71,.987,a)
      g.rotation.y=.139*cos(t*1.42+s*8)
    },()=>{
      const skull=hull([[.161,2.901,.285,.292],[.572,3.039,.576,.366],[1.024,3.032,.517,.308],[1.382,2.936,.345,.216],[1.51,2.907,.156,.095],[1.591,2.886,.045,.019]],black,.685)
      eyes(skull,true)
      plate(skull,[[.042,-.132,.132],[.439,-.106,.106],[.667,-.083,.083],[.934,-.009,.009]],iron,.057,copper,.083,lod(1,2,4),lod(2,4,6))
      if(high)crest(skull,.364,0,.58,.114)
      hull([[.543,2.774,.284,.138],[.917,2.738,.427,.088],[1.297,2.729,.301,.076],[1.394,2.74,.151,.044]],garnet,.778,lod(6,10,16),high?3:1)
      pair(()=>{
        const tooth=gilt
        rod([.234,2.799,1.286],[.226,2.549,1.286],.072,tooth,.038)
        rod([.226,2.549,1.286],[.194,2.358,1.146],.039,tooth,.002)
        if(mid)for(let j=0;j<6;j++){
          const x=.398-j*.021,z=.787+j*.074
          rod([x,2.789,z],[x*.957,2.584-.039*(j%2),z-.024],.038,gold,.002,5)
        }
        if(high) {
          // A recessed sensor sits under the swept upper orbital plate.
          const visor=plate(skull,[[.145,.051,.066],[.273,.087,.189],[.481,.121,.201],[.663,.124,.142]],black,.105,steel,.093,3,5)
          stripe(visor,.231,.821,.791,.849,gilt,.007,8)
          rod([.139,2.973,1.46],[.119,2.951,1.502],.036,deep,.012,6)
          for(let j=0;j<5;j++){
            const u=.09+j*.083
            stripe(skull,u,u+.009,.05,.235,steel,.089,1,6)
          }
        }
      })
      joint('Fangs',[0,2.74,.67],(g,t,m,a,s)=>{
        g.rotation.x=.051*sin(t*2.08+s*7)+.319*stroke(.23,.69,a)-.078*stroke(.78,.99,a)
      },()=>{
        const jaw=hull([[.464,2.726,.241,.128],[.776,2.548,.378,.141],[.987,2.338,.253,.101],[1.182,2.212,.157,.06]],black,.739,lod(6,10,16),high?3:1)
        stripe(jaw,.108,.961,-.143,.143,garnet,.021,6,4)
        if(mid)pair(()=>stripe(jaw,.217,.964,.214,.298,gold,.016,9,2))
        joint('Tongue',[0,2.391,1.029],(g,t,m,a,s)=>{
          g.rotation.y=.136*sin(t*6.661+s*8)
          g.scale.z=.86+.127*sin(t*4.117+s)+.159*a
        },()=>{
          rod([0,2.416,.948],[0,2.243,1.287],.048,tip,.032)
          rod([0,2.243,1.287],[0,2.082,1.354],.033,tip,.024)
          pair(()=>rod([0,2.082,1.354],[.074,1.979,1.59],.021,tip,.003))
        })
      })
    })
  }

  function coil(p,r) {
    place(p,zero,r,()=>{
      turn([[-.38,.825],[-.052,1],[.096,.774,steel],[.118,.727,gold],[.063,.585,deep],[.093,.417,violet],[.05,0,deep]],iron,lod(7,12,24))
      if(high) {
        turn([[.093,.283],[.125,.239,copper],[.159,.113,violet],[.129,0]],black,14)
        radial(16,i=>box(0,.061,.852,.039,.046,.133,i%3?gold:violet))
      }
    })
  }
  // Each induction coil discharges below its actual lift aperture. The
  // three strokes have distinct forks and resolve in rapid succession.
  function lightning(x,z,r) {
    const lip=[x,-1.642,z]
    joint('Coil discharge',lip,(g,t,m,a,s)=>{
      const energy=stroke(.49+.051*x,.864+.06*x,a)
      const flicker=sin(t*23.87+s+x)
      const wide=.012+energy*(1+.131*flicker)
      g.scale.set(wide,.013+energy*(6.72+flicker),wide)
      g.rotation.y=sin(17.72*t+s+x)*.469
    },()=>place(lip,zero,[r,r/6.72,r],()=>{
      const count=lod(4,7,17)
      const pt=u=>[sin(8*u+x)*u+sin(76*u)*.156,-3.83*u,cos(17*u+z)*u*.397+u*.581]
      let prev=pt(0)
      for(let i=1;i<=count;i++){
        const u=i/count,cur=pt(u)
        rod(prev,cur,.046*(1-.72*u),violet,.041*(1-.78*u),high?5:3)
        if(high&&i%3===0){
          const fork=[cur[0]+.29*sin(i),cur[1]-.491,cur[2]+.19]
          rod(cur,fork,.021,violet,.014,4)
          rod(fork,[fork[0]+.19*cos(i),fork[1]-.544,fork[2]+.076],.014,violet,.002,4)
        }
        prev=cur
      }
    }))
  }
  function naga() {
    const bottom=hull([[-3.747,-.509,1.183,.684],[-2.37,-.428,2.617,1.028],[-.413,-.49,3.051,1.007],[1.461,-.419,2.73,.879],[2.541,-.467,1.62,.69],[3.123,-.421,.18,.152]],iron,.581)
    const positions=[[0,.013,2.573,1.037],[-2.138,-.127,1.489,.784],[2.138,-.127,1.489,.784]]
    for(const [x,y,z,r] of positions){
      joint('Coil array',[x,y,z],(g,t,m,a,s)=>{
        const phase=t*1.619+x*1.167+s*4
        g.rotation.z=.037*sin(phase)-x*.011
        const charge=stroke(.19+.078*x,.579+.067*x,a)
        const kick=stroke(.653+.05*x,.863+.048*x,a)
        g.rotation.y=.11*sin(phase*.873)+x*.074*charge
        g.rotation.x=.074*sin(phase+1)+.087*m-.221*charge+.251*kick
      },()=>place([x,y,z],[0,x*.139,0],r,cobra))
      drive([x*.869,-1.566,z-.84],.709*r,[PI,0,0],violet,false)
      lightning(x*.869,z-.84,.709*r)
    }
    pair(()=>{
      plate(bottom,[[.016,.044,.306],[.361,.014,.279],[.712,.036,.24],[.961,.079,.258]],black,.038,copper,.07,lod(1,3,6),lod(2,4,8))
      plate(bottom,[[.083,.207,.222],[.346,.207,.269],[.71,.169,.235],[.951,.167,.207]],red,.072,gold,.073,lod(1,2,4),lod(2,3,4))
      plate(bottom,[[.093,.294,.357],[.384,.311,.406],[.61,.276,.413],[.897,.297,.398]],black,.054,steel,.046,lod(1,2,4),lod(2,3,5))
      if(mid)for(let j=0;j<16;j++){
        const u=.145+.047*j
        stripe(bottom,u,u+.033,.255,.28,deep,.057,1,2)
        stripe(bottom,u,u+.012,.268,.275,j%3?glow:gold,.073,1,2)
        if(high)stripe(bottom,u+.019,u+.026,.206,.4,copper,.084,1,6)
      }
      const pod=hull([[-3.382,-.418,.743,.693,2.01],[-2.349,-.347,.91,.819,2.115],[-.587,-.312,.763,.731,2.266],[.777,-.38,.71,.637,2.304],[1.517,-.237,.461,.428,2.18]],iron,.843)
      plate(pod,[[.035,-.156,.139],[.629,-.217,.256],[.942,-.24,.201]],black,.045,copper,.036,lod(1,3,7),lod(3,4,8))
      const dorsal=hull([[-4.291,.039,.031,.039,1.26],[-3.141,.468,.488,.266,1.16],[-1.287,.664,.756,.301,1.211],[.732,.589,.659,.296,1.628],[1.451,.069,.426,.324,2.084]],black,.718)
      plate(dorsal,[[.028,-.052,.066],[.287,-.129,.123],[.527,-.209,.188],[.871,-.152,.134],[.961,-.196,.176]],red,.067,gold,.071,lod(2,3,5),lod(3,4,7))
      if(mid)for(let j=0;j<8;j++){
        const u=.176+.079*j
        stripe(dorsal,u,u+.009,-.179,.178,iron,.084,1,9)
        if(high)stripe(dorsal,u+.015,u+.019,-.16,.167,copper,.089,1,9)
      }
      if(high)nagaTrim(bottom,pod,dorsal)
      drive([2.021,-.414,-3.858],.846)
      if(mid) {
        coil([2.143,.53,-2.579],.401)
        coil([2.309,.481,-1.225],.311)
        coil([2.403,.407,.156],.384)
        rod([2.143,.46,-2.436],[2.411,.406,.077],.087,violet)
        citadel(1.001,.912,-.583,.369,1.953)
        mast([1.542,.798,-1.309],1.575,.761)
      } else coil([2.143,.53,-2.579],.424)
      if(mid)place([1.399,-1.284,-1.765],[PI,0,0],1,()=>spire(zero,.243,.979))
      streamer([2.753,-.199,-1.388],2.961,.507,.844)
    })
    drive([0,-.408,-4.333],1.098)
    citadel(0,.447,.648,.839,1.684)
    citadel(0,.535,-1.621,.686,1.839)
    mast([0,.569,-2.571],2.229,1)
    if(mid)coil([0,.592,-2.974],.511)
    // Preserve the keel datum across LOD changes. The field draws every
    // wake from the normalized drive sockets on the far mesh.
    place([0,-1.452,-.433],[PI,0,0],1,()=>spire(zero,.446,1.111,true))
  }

  function bombBay(x,y,z,w,d) {
    // Door hinges, power channels and the stowed ordnance share a local
    // frame. Only the door and rack descend when the weapon fires.
    place([x,y,z],zero,1,()=>{
      box(0,.141,0,w*2.07,.079,d*2.04,deep)
      if(mid)for(const side of [-1,1]){
        box(0,.027,side*d,.96*w*2,.209,.067,iron)
        box(side*.943*w,.039,0,.081,.202,d*1.963,steel)
      }
      pair(()=>{
        // Both bays already live in mirrored hull assemblies. The hinge
        // sign must include both reflections, or one pair opens inward.
        const side=Math.sign(matrix.determinant())
        box(.953*w,-.105,0,.101*w,.179,d*2,steel)
        if(mid){
          box(.892*w,-.147,0,.031*w,.083,d*1.759,glow)
          for(let j=0;j<6;j++){
            const z=d*(j-2.5)/3
            box(.769*w,-.108,z,.29*w,.08,.06,gold)
            if(high)box(.771*w,-.176,z,.128*w,.097,.041,fire)
          }
        }
        joint('Bay door',[w,-.137,0],(g,t,m,a)=>{
          g.rotation.z=side*(.051+1.512*stroke(.06,.55,a))
        },()=>{
          const leaf=hull([[-d,-.139,.267*w,.034,.643*w],[-.749*d,-.139,.395*w,.112,.612*w],[.61*d,-.139,.401*w,.125,.622*w],[.967*d,-.139,.227*w,.069,.695*w]],armor,.519,lod(6,10,16),high?3:1)
          plate(leaf,[[.037,.342,.613],[.277,.26,.692],[.789,.256,.699],[.937,.361,.567]],main,.026,trim,.089,high?4:1,lod(2,4,6))
          if(high) {
            for(let j=0;j<6;j++){
              const u=j*.131+.086
              plate(leaf,[[u,.093,.208],[u+.042,.074,.234],[u+.117,.127,.195]],steel,.014,trim,.14,3,3)
              stripe(leaf,u+.031,u+.083,.108,.151,glow,.023,3,1)
              const z=d*(j-2.5)/3
              rod([.979*w,-.137,z-.106],[.979*w,-.137,z+.106],.069,copper)
              rod([.979*w,-.137,z-.064],[.979*w,-.137,z+.064],.077,steel)
            }
            stripe(leaf,.041,.979,.417,.457,gold,.041,7,2)
            for(const u of [.246,.313,.721,.829])stripe(leaf,u,u+.012,.258,.737,iron,.051,1,9)
          }
        })
      })
      joint('Rack',zero,(g,t,m,a)=>{
        // Stow the nose cones above the door seam. The lowering stroke
        // begins only after the two leaves clear the diameter of a round.
        g.position.y=y+mix(light?.347:.453,light?-.275:-.29,stroke(.44,.82,a))
      },()=>{
        const count=light?3:5
        const station=i=>(i-(count-1)/2)*d*1.593/count
        if(mid){
          box(0,.024,0,.591*w,.16,d*1.83,steel)
          pair(()=>{
            box(.352*w,.039,0,.073,.109,d*1.86,gold)
            for(const sign of [-1,1]){
              rod([.286*w,.061,d*.79*sign],[.286*w,.481,d*.79*sign],.036,steel)
              rod([.286*w,.151,d*.79*sign],[.286*w,.269,d*.79*sign],.047,copper)
            }
            if(high)for(let j=0;j<12;j++){
              const z=(j-5.5)*d*.149
              box(.389*w,.036,z,.066,.17,.044,iron)
              box(.432*w,.041,z,.021,.073,.024,j%3?glow:gilt)
            }
          })
        }
        const bore=-.097-w*(light?.447:.463)
        joint('Bomb release',[0,bore,0],(g,t,m,a,s)=>{
          const fire=stroke(.815,.998,a)
          g.scale.x=.018+.982*fire
          g.scale.y=.001+(2.47+.184*sin(t*7.5+s))*fire
        },()=>{
          for(let i=0;i<count;i++){
            const len=1+.28*sin(i*4.27),r=w*(light?.167:.096)
            const z=station(i)
            // The simplified plume reaches the same endpoint as the
            // four outer filaments used by the nearer models.
            rod([0,bore,z],[0,bore-len*(mid?.77:1),z],r,fire,.001,lod(4,7,12))
            if(mid)for(let j=0;j<4;j++){
              const a=j*PI/2
              const vent=[r*sin(a),bore,z+r*cos(a)]
              rod(vent,[r*2.39*sin(a+.7),bore-len,z+r*2.39*cos(a+.7)],r*.27,glow,.001,4)
            }
          }
        })
        for(let i=0;i<count;i++) {
          const offset=station(i)
          place([0,-.097,offset],[PI,0,0],w*(light?.447:.306),()=>{
            if(light){
              turn([[-.575,.493],[-.16,.984],[.283,.969],[.762,.676],[.918,.416,gold],[1,0,fire]],blue,lod(5,9,16))
              if(high) {
                turn([[.116,1],[.236,1]],gold,16)
                radial(6,()=>rod([0,.207,.981],[0,.869,.512],.051,gilt))
              }
            } else {
              turn([[-.37,.563],[.73,.566],[.874,.617,steel],[1.217,.467,red],[1.496,.21,garnet],[1.513,0,glow]],red,lod(5,8,12))
              if(high)turn([[.09,.561],[.203,.591,gold],[.299,.563],[.424,.571,iron]],black,12)
            }
          })
        }
      })
    })
  }
  function gateway() {
    plinth(1.121,1.09,.19,0,gold,.93)
    const n=lod(4,5,7)
    for(let j=0;j<n;j++) {
      const radius=1-j*(.572/n), h=1.876/n
      place([0,.169+j*h,0],zero,[radius,h,radius],()=>{
        plinth(.964,.879,.901,.025,mid?navy:copper,1.073)
        plinth(1.06,.961,.216,.8,gilt,.843)
        if(!mid)return
        radial(4,()=>{
          if(high){
            box(0,.141,1.018,1.739,.085,.089,gold)
            box(0,.836,1.021,1.756,.047,.042,blue)
          }
          const count=high?7:5
          for(let i=0;i<count;i++){
            const t=(i-(count-1)/2)/count, x=t*1.728
            if(high){
              const broad=i===3
              box(x,.427,.946,.247,.756,.157,broad?jade:navy)
              arch(x,.506,1.047,.084,.236,.038,broad?pearl:gold)
              box(x-.119,.396,1.045,.056,.569,.059,gilt)
              box(x-.119,.537,1.046,.081,.084,.083,gold)
              box(x,.323,1.029,.031,broad?.31:.17,.008,broad?lamp:copper)
            }else{
              // Flat arcade relief in the army batch. Keep the same navy
              // openings, highlighted cornices and warm central doorway.
              grid(gold,1,1,(u,v)=>[x-.17+.061*u,.097+.657*v,1.044])
              grid(copper,1,1,(u,v)=>[x-.17+.151*u,.533+.139*u+.061*v,1.047])
              grid(gilt,1,1,(u,v)=>[x-.019+.182*u,.674-.141*u+.059*v,1.048])
              grid(i===2?jade:navy,1,1,(u,v)=>[x-.172+.347*u,.092+.665*v,1.036])
              grid(i===2?lamp:gold,1,1,(u,v)=>[x-.047+.069*u,.118+.252*v,1.063])
              grid(gold,1,1,(u,v)=>[x-.172+.347*u,.071+.081*v,1.051])
            }
          }
        })
      })
    }
    place([0,2.071,0],zero,1,()=>{
      plinth(.483,.457,.179,0,gold)
      spire([0,.113,0],.208,.491)
      if(mid)radial(4,()=>spire([.383,.157,.367],.105,.347))
      if(high){
        plinth(.512,.49,.063,.158,gilt)
        turn([[.194,.371],[.261,.379,gold],[.428,.286],[.513,.099,gilt]],gold,20)
        spire([0,.447,0],.097,.273)
        radial(4,()=>{for(let i=-2;i<3;i++)box(.138*i,.048,.452,.047,.141,.053,navy)})
      }
    })
  }
  function grove(x,y,z,r) {
    place([x,y,z],zero,r,()=>{
      rod(zero,[0,.968,0],.099,copper,.069,5)
      for(let k=0;k<7;k++){
        const a=2.243*k
        place([k===6?0:cos(a)*.375,k===6?1.355:.994+.15*sin(a+z),k===6?0:sin(a)*.375],[a,sin(a),0],.385+.061*cos(x+z+a),()=>{
          // Star-shaped whorls of leaves around each branch. The lower
          // clusters stay cool under the lighter, sun-facing crown.
          for(let i=0;i<7;i++){
            const p=i*2.39, tilt=.264+.51*sin(p+z+k)
            grid(i%3===1||k===6?sun:leaf,2,2,(u,v)=>{
              const b=(v-.5)*(.04+.792*sin(PI*u)), r=u*(1.07+.236*cos(p+k))
              return [r*sin(p)+b*cos(p),tilt*u+.491*sin(u*2.49)-.38*abs(b),r*cos(p)-b*sin(p)]
            })
          }
        })
      }
    })
  }
  function vimana() {
    // The chine is deliberately a hard break. The inlaid rails on the
    // two faces meet over a dark service trench.
    const sheer=curve([[-4.469,.019,1.646,1.073],[-3.518,.044,2.831,1.376],[-1.601,.017,3.063,1.719],[.891,.025,2.874,1.776],[2.663,.106,2.041,1.392],[4.659,.343,.037,.089]],false)
    const beam=curve([[.906,0],[1,.176],[.973,.477],[.823,.68],[.692,.952],[.503,1]],false)
    const flank=(u,v,h=0)=>{
      const [z,y,w,d]=sheer(u)
      const [x,k]=beam(v)
      return [x*w+h,y-d*k-h*v,z]
    }
    pair(()=>{
      for(let i=0;i<5;i++) {
        const f=(u,v,h=0)=>flank(u,(v+i)/5,h)
        grid(i<2?white:i===2?navy:iron,5,1,(u,v)=>f(u,v))
        if(i<3)stripe(f,0,1,.886,.999,i===2?copper:gold,.014,5)
      }
      for(const top of [0,1])grid(top?pearl:iron,5,1,(u,v)=>{
        const [x,y,z]=flank(u,top?0:1)
        return [x*v,y,z]
      },!top)
      for(const end of [0,1]) grid(white,1,5,(u,v)=>{
        const [x,y,z]=flank(end,v)
        return [x*u,y,z]
      },!!end)
      for(const [a,b] of [[.043,.297],[.358,.626],[.689,.924]]){
        plate(flank,[[a,.173,.199],[a+.039,.096,.218],[b-.042,.091,.211],[b,.105,.129]],blue,.054,gold,.126,high?3:1,3)
        if(mid)for(let i=0;i<5;i++) {
          const u=mix(a,b,.187+i*.15)
          stripe(flank,u,u+.012,.137,.16,gilt,.064,1)
        }
      }
      plate(flank,[[.005,.262,.469],[.224,.223,.469],[.354,.273,.707],[.476,.278,.707],[.529,.212,.487]],white,.062,gold,.067,4,4)
      const ram=plate(flank,[[.506,.223,.429],[.622,.225,.611],[.791,.207,.684],[.919,.199,.443],[.975,.204,.283]],pearl,.071,gold,.061,4,5)
      lotus(ram,.528,.472,.174,.411,.024)
      plate(flank,[[.038,.585,.717],[.22,.571,.693],[.362,.781,.896],[.51,.656,.83],[.559,.563,.703],[.741,.726,.837],[.864,.632,.708]],white,.069,gold,.131,3,3)
      if(mid) {
        for(let j=0;j<15;j++){
          const u=.037+j*.056
          stripe(flank,u,u+.005,.019,.383,copper,.076,1,6)
          stripe(flank,u,u+.021,.518,.575,steel,.042,1,3)
          stripe(flank,u,u+.013,.54,.558,glow,.051,1,2)
          if(high) {
            stripe(flank,u+.028,u+.039,.718,.897,steel,.033,1,4)
            stripe(flank,u+.046,u+.052,.684,.896,gold,.044,1,4)
            stripe(flank,u+.024,u+.033,.351,.363,gilt,.084,1)
          }
        }
      }
      place([1.969,-1.061,-.319],[.084,.171,-1.332],1,()=>{
        const skeg=blade([[0,0,0,1.749,.159],[.597,.016,-.163,1.596,.199],[1.03,.024,-.431,1.091,.121],[1.747,.087,-1.664,.006,.009]],white,gold)
        plate(skeg,[[.069,.136,.822],[.314,.084,.896],[.813,.212,.826],[.957,.482,.503]],blue,.032,trim)
      })
      vimanaTrim(flank,sheer)
      drive([1.121,-1.794,1.546],.762,[PI,0,0])
      drive([1.346,-1.739,-2.261],.727,[PI,0,0])
      bombBay(.522,-1.731,-.427,.478,1.121)
      drive([.881,-.513,-4.671],.524,[-PI/2,0,0],glow,false)
    })
    place([0,.014,-.901],zero,1,()=>{
      plinth(2.326,2.889,.203,0,gold,.934)
      plinth(2.192,2.837,.106,.114,pearl)
      plinth(1.772,2.038,.343,.147,blue)
      plinth(1.87,2.196,.131,.469,gold)
      plinth(1.81,2.144,.084,.581,white)
      if(mid)radial(4,i=>{
        const z=i%2?1.767:2.052
        for(let j=-4;j<5;j++){
          box(j*.368,.343,z,.078,.281,.081,gilt)
          if(high)box(j*.368,.378,z+.043,.043,.164,.082,white)
        }
      })
    })
    place([0,.671,-.962],zero,1.133,gateway)
    pair(()=>{
      pavilion(1.779,.231,-2.804,.628,mid?2:1)
      pavilion(1.649,.221,.846,.547)
      if(mid)mast([1.387,.742,-1.997],1.763,.896)
      if(mid){
        pavilion(.864,.679,1.003,.423)
        pavilion(1.626,.641,-.926,.399)
      }
      if(high) {
        for(let i=0;i<7;i++){
          grove(2.136,.218,-2.013+i*.44,.286+.067*sin(i*3.156))
          grove(1.051+i*.149,.238,-3.477,.196)
        }
      }
    })
    if(high)processionalGate()
    if(mid)pavilion(0,.224,-3.265,.468)
    // The aft pennant defines the stern bound used to center the hull.
    mast([0,.421,-3.48],1.63,.661)
  }

  // A segmented sickle face and a heat-sunk lower race. The ring and
  // its rooted teeth stay on the blade when it folds into the wing.
  function sickleEdge(claw){
    const underside=(u,v,h)=>claw(u,1-v,h,-1)
    for(const s of [claw,underside]){
      for(let i=0;i<13;i++){
        const u=.108+.061*i, heat=i%4===0
        const scale=plate(s,[[u,.091,.113],[u+.031,.073,.273],[u+.074,.086,.362],[u+.092,.241,.314]],i%2?iron:black,.061,steel,.084,4,4)
        stripe(scale,.163,.806,.487,.546,heat?glow:copper,.012,6)
        for(const v of [.211,.712])fastener(scale,.589,v,.02,.018)
      }
      stripe(s,.121,.932,.048,.072,gilt,.017,32)
      stripe(s,.126,.916,.078,.134,copper,.022,31)
      plate(s,[[.283,.708,.724],[.445,.626,.907],[.589,.526,.837],[.794,.363,.452]],black,.062,gold,.078,7,6)
      for(const u of [.347,.426,.617,.679]) {
        stripe(s,u,u+.031,.611,.767,deep,.079,2,5)
        stripe(s,u+.006,u+.017,.621,.751,glow,.084,1,5)
      }
    }
    const center=claw(.475,.698,.043)
    place(center,[0,.214,0],1,()=>{
      turn([[-.114,.227],[.083,.286,iron],[.127,.265,gold],[.13,.214,steel],[.062,.179,copper],[.059,0,deep]],black,24)
      radial(18,i=>box(0,.09,.196,.042,.11,.061,i%3===0?steel:copper))
      turn([[.05,.157],[.113,.124,glow],[.171,.111,iron],[.193,.085,gold],[.195,0,black]],steel,18)
    })
  }

  function crescent(side) {
    const bow=blade([
      [.44,-.042,.102,3.234,.684,.034],[1.428,.094,-.411,2.713,.622,.234],[2.463,.094,-.977,1.962,.416,.357],
      [3.847,.058,-1.449,1.336,.312,.183],[5.374,.082,-1.565,.829,.237,.037],[6.419,.123,-1.46,.467,.176,.025]
    ],black,steel)
    const mantle=plate(bow,[[.022,.037,.703],[.196,.057,.81],[.39,.082,.865],[.612,.091,.796],[.954,.163,.801]],iron,.067,copper,.042,5,9)
    const redWing=plate(mantle,[[.073,.073,.117],[.247,.052,.229],[.316,.087,.433],[.456,.168,.426],[.679,.043,.357],[.947,.158,.369]],red,.051,gold,.047,4,5)
    plate(mantle,[[.273,.769,.914],[.458,.467,.744],[.642,.386,.76],[.844,.289,.693],[.974,.253,.395]],garnet,.053,copper,.064,4,5)
    crest(redWing,.451,.514,.403,.836)
    if(high){
      machineWing(mantle,.078)
      const cowl=plate(bow,[[.343,.151,.229],[.434,.096,.286],[.509,.134,.215],[.626,.136,.157]],black,.161,copper,.073,5,7)
      radiator(cowl,.079,.204,.485,.473,.027,7)
      for(const v of [.082,.831])stripe(cowl,.127,.846,v,v+.021,gold,.031,9)
      // Split suspension rods bridge the wing root to the lance housing.
      for(const v of [.383,.441]){
        const a=mantle(.338,v,.092),b=mantle(.476,v-.107,.124)
        rod(a,b,.041,steel,.037)
        for(const q of [.194,.263,.698,.834])rod(lerp(a,b,q),lerp(a,b,q+.041),.056,gilt)
      }
      const under=(u,v,h)=>bow(u,1-v,h,-1)
      plate(under,[[.204,.102,.663],[.316,.072,.739],[.67,.158,.881],[.947,.258,.73]],black,.072,copper,.053,7,7)
      for(let j=0;j<8;j++)panelLine(under,.198+j*.099,.156,.827,.084)
      radiator(under,.627,.17,.207,.194,.12,12)
      radiator(under,.254,.622,.327,.131,.119,9)
      fuelLine(under,.219,.56,.521,-.164,.097)
    }
    const chevron=blade([[.407,.243,1.163,1.731,.36,.316],[1.116,.44,.999,1.267,.36,.543],[2.127,.496,-.003,.737,.216,.713],[3.122,.467,-1.172,.183,.102,.843],[4.433,.399,-1.924,.022,.034,.684]],black,trim)
    plate(chevron,[[.124,.084,.114],[.307,.039,.308],[.461,.123,.56],[.611,.103,.633],[.921,.307,.517]],red,.059,gold,.061,high?5:2,4)
    if(high) {
      for(const u of [.176,.317,.445,.611,.771]) panelLine(chevron,u,.027,.939,.074)
      radiator(chevron,.237,.579,.327,.157,.109,9)
    }
    if(mid) {
      for(let i=0;i<8;i++){
        const u=.174+i*.087
        stripe(bow,u,u+.008,.049,.868,deep,.13,1,8)
        if(high) {
          stripe(bow,u+.009,u+.012,.15,.834,gold,.135,1,8)
          for(const v of [.332,.653,.781])stripe(bow,u+.014,u+.022,v,v+.026,gilt,.136,1,1)
        }
      }
      for(let i=0;i<22;i++) {
        const u=.219+i*.029, [x,y,z]=bow(u,.01)
        box(x,y-.159,z-.016,.059,.119,.068,i%5?glow:gilt)
        if(high)box(x,y-.246,z-.036,.029,.027,.045,i%3?steel:fire)
      }
    }
    joint('Sickle',[5.897,.114,-1.484],(g,t,m,a,s)=>{
      g.rotation.y=side*(a*.171-.079*m+.021*sin(t*1.85+s*4))
      g.rotation.z=side*(a*.074+.049*sin(t*1.76+s*5))
    },()=>{
      const claw=blade([
        [5.497,-.592,1.664,.007,.006,.943],[6.513,-.147,.184,.351,.142,1.13],[6.963,.105,-1.343,.638,.257,1.524],
        [6.894,.429,-2.373,.561,.193,1.909],[6.593,.627,-3.381,.312,.111,2.187],[5.688,.925,-4.392,.009,.009,2.45]
      ],black,steel)
      if(high)sickleEdge(claw)
      if(mid)for(let i=0;i<7;i++){
        const u=.273+i*.062
        stripe((a,b,h)=>claw(a,1-b,h,-1),u,u+.031,.347,.423,i%3?glow:fire,.047,2)
      }
      plate(claw,[[.167,.52,.627],[.386,.439,.861],[.534,.368,.961],[.729,.203,.956],[.934,.391,.894]],red,.04,gold,.041,high?5:2,4)
      if(mid) {
        for(const u of [.208,.316,.512,.681,.811]){
          stripe(claw,u,u+.009,.053,.951,iron,.053,1,7)
          if(high)stripe(claw,u+.012,u+.018,.465,.904,gold,.058,1,6)
        }
        stripe(claw,.091,.927,.054,.081,copper,.016,17)
      }
    })
    place([1.547,-.316,.59],[.183,-.569,-1.148],1,()=>{
      blade([[0,0,0,1.23,.212],[.382,.023,.418,.823,.167],[1.313,.072,1.343,.011,.027]],black,copper)
    })
    if(mid) {
      place([3.336,-.107,-1.378],[.103,-.347,-1.217],1,()=>blade([[0,0,0,.717,.097],[.736,.061,.955,.013,.028]],black,trim))
      citadel(3.92,.371,-1.637,.389,1.181)
      mast([3.946,.597,-1.947],1.114,.608)
    }
    drive([2.697,-.517,-1.092],.583,[PI,0,0],glow,false)
    drive([1.731,-.136,-3.139],.627)
  }

  function eclipse() {
    const ridge=hull([[-3.587,-.062,.269,.412],[-2.869,-.057,1.653,.799],[-1.293,.103,1.817,.994],[.816,.11,1.363,.991],[1.917,-.037,.984,.843],[2.627,-.294,.392,.446]],iron,.672)
    const spear=hull([[.481,-.343,1.084,.664],[1.659,-.557,.916,.563],[2.774,-.684,.511,.347],[3.377,-.839,.291,.233],[4.461,-1.377,.006,.009]],black,.723)
    pair(side=>{
      plate(ridge,[[.017,.011,.238],[.214,.006,.304],[.673,.02,.243],[.858,.029,.257],[.955,.131,.225]],black,.047,copper,.074,high?8:2,6)
      plate(ridge,[[.359,.037,.068],[.522,.014,.129],[.762,.061,.179],[.897,.019,.047]],red,.112,gold,.071,4,4)
      plate(spear,[[.038,.133,.309],[.331,.108,.378],[.514,.121,.318],[.917,.028,.247]],black,.083,trim,.097)
      stripe(spear,.251,.978,.061,.097,gold,.067,13)
      if(high)eclipseTrim(ridge,spear)
      crescent(side)
      bombBay(.817,-.973,-.617,.72,1.338)
      const talon=hull([[.412,-.213,.471,.537,1.374],[1.758,-.293,.389,.431,1.086],[2.981,-.616,.166,.183,.689],[3.774,-1.09,.014,.011,.437]],iron,.693)
      plate(talon,[[.04,-.124,.241],[.421,-.178,.233],[.694,-.133,.124],[.939,-.018,.049]],red,.047,trim,.044,high?5:2,4)
      if(high) {
        for(let j=0;j<9;j++){
          const u=.096+j*.061
          stripe(talon,u,u+.016,.232,.267,glow,.071)
          stripe(talon,u+.033,u+.039,.137,.313,copper,.076,1,7)
        }
      }
      citadel(1.386,.779,-1.771,.511,1.497)
      mast([1.838,.704,-1.794],1.511,.791)
    })
    drive([0,.053,2.686],.761,[PI/2,0,0])
    muzzle([0,.053,2.938],.697,true)
    drive([0,-.097,-3.54],.822)
    citadel(0,1.054,-.878,.604,1.891)
    if(mid) {
      citadel(0,.87,-2.043,.401,1.496)
      place([0,.053,2.706],[PI/2,0,0],1,()=>{
        turn([[.007,.473],[.083,.446,copper],[.109,.411,iron],[.106,.397,gold],[.076,.382,deep],[.078,0,glow]],iron,high?32:16)
        radial(high?19:11,i=>{
          box(0,.11,.436,.019,.041,.113,i%3?trim:steel)
          if(high)box(0,.132,.469,.012,.017,.049,gilt)
        })
      })
      joint('Solar lance',[0,.053,2.772],(g,t,m,a,s)=>{
        g.rotation.z=-t*.673-s
        g.scale.setScalar(.956+.039*sin(t*6.41+s)+a*.176)
      },()=>place([0,.053,2.772],[PI/2,0,0],1,()=>{
        // The hot centre comes forward through the iris on the firing stroke.
        const plasma=alloy(0xff4909,.19,.35,0xff3501,1.19)
        const sqrtCore=v=>Math.sqrt(v*(2-v))
        grid(plasma,high?32:16,high?10:6,(u,v)=>{
          const t=u*tau, r=.381*(1-v)
          return [sin(t)*r,.014+.161*sqrtCore(v),cos(t)*r]
        })
        radial(high?23:13,i=>{
          const span=.087+.059*sin(i*3.32), drift=.39*cos(i*7)
          grid(i%3?glow:fire,high?7:4,2,(u,v)=>{
            const t=v*.191+u*(.921+drift), r=.017+u*(i%3?.33:.195)+v*span*.083
            return [sin(t)*r,.023+.161*sqrtCore(1-r/.381),cos(t)*r]
          })
        })
        turn([[.167,.104],[.183,.068],[.194,0]],fire,high?17:8)
      }))
    }
  }

  // Access panels inherit the shell's own stand-off direction. This keeps
  // recessed bolts and strip lights flush on both the keel and its mirror.
  function fastener(s,u,v,h=.013,r=.023) {
    const a=s(u,v,h), b=s(u,v,h+.009), c=s(u,v,h+.017)
    rod(a,b,r*1.18,deep,r,6)
    rod(b,c,r*.771,gilt,r*.487,6)
    rod(c,s(u,v,h+.018),r*.489,steel,.001,6)
  }
  function panelLine(s,u,v0,v1,h,trimColor=gold) {
    stripe(s,u,u+.005,v0,v1,deep,h,1,8)
    stripe(s,u+.005,u+.0071,v0,v1,trimColor,h+.003,1,8)
    for(const t of [.074,.926])fastener(s,u+.021,mix(v0,v1,t),h,.018)
  }
  function radiator(s,u,v,du,dv,h,n,lit=glow) {
    const f=plate(s,[[u,v+.08*dv,v+.982*dv],[u+du*.11,v,v+dv],[u+du*.904,v,v+dv],[u+du,v+.117*dv,v+.866*dv]],deep,h,steel,.099,3,5)
    for(let j=0;j<n;j++){
      const a=.078+.871*j/n
      stripe(f,a,a+.341/n,.126,.874,iron,.013,1,4)
      stripe(f,a,a+.123/n,.156,.826,gold,.018,1,4)
      stripe(f,a+.482/n,a+.684/n,.207,.783,j%4?lit:steel,.009,1,4)
    }
  }
  function fuelLine(s,u,du,v,dv,h) {
    let p=s(u,v,h)
    for(let j=1;j<=14;j++) {
      const q=s(u+du*j/14,v+dv*(1-cos(PI*j/14))*.5,h)
      rod(p,q,.027,steel)
      if(j%3===0) rod(lerp(p,q,.62),lerp(p,q,.86),.031,copper)
      p=q
    }
  }
  function machineWing(s,h) {
    for(const u of [.131,.248,.353,.617,.789]){
      panelLine(s,u,.061,.904,h)
    }
    for(const v of [.126,.881]){
      stripe(s,.073,.885,v,v+.016,gold,h+.003,17)
      for(let j=0;j<12;j++)fastener(s,.088+j*.061,v+.018,h+.003,.015)
    }
    radiator(s,.157,.243,.129,.209,h+.032,6)
    radiator(s,.632,.613,.147,.123,h+.032,8)
  }
  function turbine(p,r) {
    place(p,[PI/2,0,0],r,()=>{
      turn([[-.64,.469],[-.35,.869,steel],[-.12,1],[.059,.847,copper],[.073,.672,gold],[-.154,.512,deep],[-.173,.016,glow]],iron,20)
      turn([[-.16,.36],[.021,.231,steel],[.039,.129,glow],[.063,0,fire]],iron,16)
      radial(12,i=>{
        place([0,-.071,.483],[0,.329,0],1,()=>box(0,0,0,.079,.109,.293,i%4?steel:trim))
        box(0,-.241,.922,.075,.177,.08,steel)
      })
    })
  }
  function interceptorTrim(fighter,canopy,dorsal) {
    // Reflective panels between the dark canopy ribs.
    for(const [a,b] of [[.062,.296],[.359,.704],[.763,.921]]){
      const pane=plate(canopy,[[a,.031,.143],[a+.018,.028,.154],[b-.024,.03,.159],[b,.051,.139]],jade,.017,steel,.047,4,9)
      for(let j=0;j<9;j++){
        const u=.112+j*.088
        stripe(pane,u,u+.031,.848,.921,j%4===1?glow:iron,.005,1)
      }
      stripe(pane,.027,.912,.089,.12,glass,.004,11)
      for(const u of [.08,.857])fastener(pane,u,.782,.009,.012)
    }
    stripe(canopy,.012,.973,.171,.186,steel,.024,17)
    stripe(canopy,.036,.969,.159,.168,gold,.031,17)
    stripe(canopy,.082,.904,.132,.141,deep,.022,17)
    for(const u of [.052,.329,.739,.936]) {
      stripe(canopy,u,u+.006,.008,.212,gold,.036,1,7)
      fastener(canopy,u+.018,.193,.041,.019)
    }
    for(const u of [.161,.248,.349,.472,.594,.72,.803]){
      panelLine(fighter,u,.052,.389,.159,copper)
      panelLine(dorsal,u,.023,.292,.058)
    }
    plate(dorsal,[[.083,.023,.071],[.402,.047,.139],[.618,.019,.122],[.856,.031,.042]],light?navy:black,.09,gold,.089,6,4)
    radiator(dorsal,.426,.104,.153,.139,.119,7)
    fuelLine(dorsal,.071,.74,.323,.008,.054)
    fuelLine(fighter,.16,.54,.306,.083,.171)
    radiator(fighter,.378,.137,.162,.114,.156,8)
    const cowl=plate(fighter,[[.531,.127,.318],[.629,.072,.329],[.673,.052,.263],[.809,.179,.271]],light?white:red,.208,trim,.049,5,6)
    panelLine(cowl,.397,.058,.867,.019)
    for(const v of [.099,.832])for(const u of [.204,.521,.646,.8])fastener(cowl,u,v)
    plate(fighter,[[.677,.198,.318],[.757,.169,.283],[.857,.126,.154]],light?navy:black,.163,gold,.077,5,4)
    stripe(fighter,.819,.941,.265,.28,gilt,.149,9)
    const cheek=plate(fighter,[[.742,.292,.342],[.852,.299,.386],[.956,.284,.363]],main,.138,copper,.123,5,5)
    radiator(cheek,.224,.179,.532,.591,.044,5)
    for(let i=0;i<3;i++){
      const u=.492+.047*i
      plate(fighter,[[u,.271,.364],[u+.011,.27,.374],[u+.04,.266,.303]],steel,.21,copper,.098,2,4)
    }
    const pinion=hull([[-2.789,.408,.058,.041,.893],[-1.898,.462,.228,.17,.998],[-.516,.533,.267,.218,1.147],[.664,.552,.058,.029,1.133]],iron,.847,16,3)
    plate(pinion,[[.07,-.173,.123],[.354,-.229,.156],[.691,-.178,.134],[.87,-.098,.104]],main,.057,trim,.088,4,5)
    radiator(pinion,.341,-.077,.397,.141,.089,9)
    for(let i=0;i<3;i++){
      const z=-2.091+.419*i
      rod([.857,.478,z],[1.171,.533,z+.261],.061,steel)
      rod([.973,.498,z+.088],[1.089,.546,z+.189],.071,gold)
    }
  }

  function liftCollar(power) {
    turn([[-.493,.998],[-.384,1.166],[-.317,1.143,steel],[-.287,1.037,gold],[-.103,1.025],[.041,.951,copper],[.116,.852],[.127,.759,gilt]],iron,28)
    turn([[.128,.756],[.142,.731,power],[.152,.679,power],[.128,.645,steel]],power,28)
    radial(20,i=>{
      box(0,-.116,1.021,.152,.309,.077,i%3?steel:iron)
      box(0,-.103,1.069,.059,.154,.037,i%4?power:gilt)
      box(0,.087,.88,.083,.078,.164,i%2?copper:gold)
    })
  }
  function arkTrim(keel) {
    const side=plate(keel,[[.021,.163,.273],[.176,.173,.224],[.472,.146,.193],[.669,.152,.197],[.835,.141,.236],[.931,.193,.271]],white,.117,trim,.109,6,6)
    for(let i=0;i<9;i++)panelLine(side,.049+i*.107,.079,.91,.017)
    radiator(side,.247,.307,.136,.374,.053,7)
    radiator(side,.623,.224,.193,.512,.049,8)
    fuelLine(keel,.106,.67,.272,.034,.082)
    fuelLine(keel,.164,.596,.339,.044,.064)
    for(let i=0;i<8;i++){
      const u=.109+i*.089
      panelLine(keel,u,.329,.488,.083)
      fastener(keel,u,.291,.093,.029)
    }
    turbine([1.183,-.741,2.167],.193)
    const deck=(u,v,h)=>[v,.449+h,u]
    for(let j=0;j<8;j++)stripe(deck,-3.077+j*.561,-3.061+j*.561,0,1.217,copper,.013,1)
    for(const x of [.658,1.161,1.23])stripe(deck,-3.091,1.211,x,x+.031,gold,.017,1)
    for(let j=0;j<6;j++) {
      const z=-2.856+j*.698
      spire([1.229,.473,z],.049,.142)
      if(j===5)continue
      rod([1.228,.537,z],[1.229,.537,z+.698],.013,trim)
    }
  }
  function nagaTrim(bottom,pod,dorsal) {
    plate(pod,[[.111,.095,.316],[.337,.112,.273],[.583,.103,.314],[.887,.161,.256]],black,.124,trim,.052,6,7)
    for(const u of [.156,.268,.473,.574,.771])panelLine(pod,u,.028,.331,.147)
    for(const u of [.171,.449,.67])radiator(pod,u,.179,.161,.081,.179,6,violet)
    fuelLine(pod,.109,.784,.117,-.046,.099)
    fuelLine(dorsal,.051,.761,.136,.083,.067)
    stripe(dorsal,.044,.937,-.018,.018,copper,.089,23)
    stripe(dorsal,.107,.914,-.005,.005,gilt,.093,20)
    const rib=plate(bottom,[[.294,.032,.112],[.661,.038,.173],[.857,.079,.249],[.962,.123,.187]],black,.111,copper,.067,8,7)
    for(const u of [.26,.398,.507,.628,.719,.834])panelLine(rib,u,.083,.867,.018)
    radiator(rib,.352,.247,.251,.237,.049,7)
    radiator(rib,.672,.316,.143,.204,.048,7)
    const bow=plate(bottom,[[.124,.329,.406],[.387,.336,.428],[.791,.328,.473],[.951,.245,.392]],iron,.084,copper,.089,6,5)
    for(let i=0;i<7;i++)panelLine(bow,.086+i*.134,.094,.895,.013)
    fuelLine(bottom,.129,.678,.406,.056,.097)
    for(let i=0;i<3;i++)coil([.97+i*.214,-1.151+.037*i,.244-i*.38],.22)
  }
  function vimanaTrim(flank,sheer) {
    const floor=(u,v,h=0)=>{
      const [z,y,w]=sheer(u)
      return [v*w,y+h,z]
    }
    const bow=plate(floor,[[.724,.007,.668],[.807,.006,.839],[.944,.013,.777],[.994,.016,.38]],blue,.046,gold,.082,lod(1,3,6),lod(2,3,7))
    if(!high)return
    const base=(u,v,h=0)=>{
      const [z,y,w,d]=sheer(u)
      return [v*w*.504,y-d-h,z]
    }
    for(let j=0;j<20;j++){
      const t=.008+j*.048
      stripe(floor,t,t+.0019,.002,.904,copper,.018,1)
      stripe(base,t,t+.004,.001,.978,steel,.042,1)
    }
    for(const v of [.019,.291,.53,.77,.836]){
      stripe(floor,.04,.981,v,v+.009,gold,.019,17)
      stripe(base,.04,.963,v,v+.024,copper,.057,17)
    }
    for(const u of [.19,.331,.593,.873])panelLine(bow,u,.064,.942,.031)
    stripe(bow,.024,.967,.109,.133,gilt,.048,18)
    for(const t of [.11,.256,.446,.594,.713,.824])fastener(bow,t,.754,.042,.026)
    for(const u of [.041,.23,.334,.478,.655,.811]){
      panelLine(flank,u,.014,.552,.109)
      fastener(flank,u+.028,.19,.117,.029)
    }
    const windows=plate(flank,[[.133,.448,.538],[.299,.468,.578],[.376,.541,.624],[.563,.421,.526],[.736,.483,.583],[.884,.389,.489]],navy,.097,trim,.112,5,5)
    for(let j=0;j<36;j++) {
      const t=.031+j*.026
      stripe(windows,t,t+.014,.291,.583,j%5?glow:gilt,.031,1,2)
    }
    fuelLine(flank,.071,.667,.743,.134,.079)
    radiator(base,.12,.171,.186,.223,.092,9)
    radiator(base,.619,.321,.231,.279,.111,10)
    for(const t of [.11,.193,.284,.53,.598])panelLine(base,t,.12,.932,.08)
    const seam=[[-3.387,1.719],[-2.012,1.826],[-.471,1.787],[.763,1.594],[2.283,1.282]]
    for(let i=1;i<seam.length;i++) {
      const [a,x]=seam[i-1],[b,z]=seam[i]
      rod([x,-1.173,a],[z,-1.267,b],.094,steel)
      rod([x,-1.247,a],[z,-1.337,b],.026,glow)
    }
  }
  function eclipseTrim(ridge,spear) {
    const brow=plate(ridge,[[.124,.029,.202],[.294,.013,.29],[.542,.017,.236],[.681,.135,.232],[.937,.15,.182]],black,.129,trim,.056,6,6)
    for(const u of [.147,.243,.434,.586,.696,.853]){
      panelLine(ridge,u,.011,.349,.143,copper)
      panelLine(brow,u,.046,.967,.024)
    }
    radiator(brow,.198,.396,.159,.257,.068,6)
    radiator(brow,.629,.517,.203,.171,.044,9)
    stripe(ridge,.347,.954,.007,.016,gilt,.139,18)
    fuelLine(spear,.079,.593,.318,-.172,.109)
    radiator(spear,.187,.275,.296,.104,.141,8)
    for(let j=0;j<9;j++)panelLine(spear,.121+.084*j,.083,.399,.128,steel)
    turbine([.944,-.416,1.994],.213)
  }

  function processionalGate() {
    // The stairs climb to an open arcade set into the temple's front wall.
    place([0,.661,.883],zero,1,()=>{
      plinth(.594,.476,.053,0,navy)
      plinth(.625,.459,.092,.649,gold,.913)
      plinth(.643,.483,.046,.741,pearl)
      for(const x of [-.492,-.301,.301,.492]){
        place([x,.028,.384],zero,1,()=>{
          turn([[0,.094],[.059,.091],[.11,.059,pearl],[.483,.058,pearl],[.56,.086,gold],[.621,.094]],gold,8)
          spire([0,.733,0],.063,.174)
        })
      }
      box(0,.404,-.377,.559,.74,.177,navy)
      for(let j=0;j<7;j++)box(-.188+j*.063,.341,-.286,.012,.517,.016,gold)
      turn([[.776,.398],[.803,.394,gilt],[.951,.266],[1.019,.061,pearl]],gold,18)
      spire([0,.986,0],.068,.223)
    })
    pair(()=>{
      for(let j=0;j<9;j++){
        const y=.233+.058*j,z=2.533-.145*j
        box(.61,y-.061,z,.053,.173,.15,gold)
        box(.297,y-.086,z,.594,.172,.151,white)
        // Each tread carries the runner over its nose to the next riser.
        box(.148,y+.002,z,.296,.012,.151,navy)
        box(.148,y-.021,z+.078,.296,.061,.009,blue)
        for(const x of [.194,.263]){
          box(x,y+.011,z,.018,.006,.151,gilt)
          box(x,y-.021,z+.085,.018,.061,.005,gold)
        }
        box(.431,y+.002,z+.075,.263,.011,.012,gold)
        rod([.61,y,z],[.61,y+.137,z],.023,gilt,.016)
        if(j<8)rod([.61,y+.137,z],[.61,y+.195,z-.145],.015,gold)
      }
      for(const x of [.746,1.334,1.879]){
        place([x,.218,1.791-.098*x],zero,1,()=>{
          turn([[0,.053],[.042,.063],[.073,.031],[.174,.027],[.239,.067],[.243,.056],[.227,.021]],gold,9)
          turn([[.231,.012],[.289,.043],[.374,.017],[.41,0]],lamp,6)
        })
      }
      const walk=(u,v,h)=>[v,.674+h,u]
      for(const v of [.033,.523,1.346])stripe(walk,-2.9,1.219,v,v+.016,gold,.001,1)
      for(let j=0;j<7;j++)stripe(walk,-2.836+j*.611,-2.82+j*.611,.134,1.682,copper,.002,1)
    })
  }
  if(id==='P07' || id==='K07')interceptor()
  else if(id==='P11')ark()
  else if(id==='K11')naga()
  else if(id==='P12')vimana()
  else if(id==='K12')eclipse()
  else throw new Error('Unknown air unit '+id)
  return finish()
}
