import {PI,tau,sin,cos,sqrt,abs,min,max,X,O,sides,joint,node,mul,mix,span} from './beasts-forge.mjs'
import {enamel} from './beasts-inlay.mjs'

// Interleaved bell-shaped greaves. The apex at the front clears the
// hinge on flexion, while the rear edge slots behind the return piston.
function greave(k,g,y,r,h,mat,flared=false,insignia=false){
  const {pick,full,mid,m,p,loft,patch,wire,rivet,lotus}=k
  const n=pick(24,8,6)
  const surface=(u,v,delta=0)=>{
    const a=(u-.5)*tau, point=max(0,1-abs(a)*1.9), lobe=cos(4*a)
    const radius=r*(1+.022*lobe+(flared?.23:.08)*(1-v)+.056*sin(v*PI))+delta
    return [radius*sin(a),y+h*(v-.5+point*(v*.31-.13)+(cos(a)-1)*.095),radius*1.06*cos(a)]
  }
  const outer=patch(g,mat,surface,n,pick(6,3,1))
  if(mid)enamel(outer,n+1,(u,v)=>.63+.311*sin(v*PI)+.075*cos(tau*4*u))
  if(mid) {
    for(const e of [0,1]){
      const edge=(u,v)=>surface(u,e+(.075*(1-2*e))*v,r*(.016+.014*sin(PI*v)))
      patch(g,e===1||flared?m.gold:m.under,edge,n,full?2:1,e===1)
      patch(g,m.under,(u,v)=>surface(u,e,-v*r*.28),n,1,e===0)
    }
    if(insignia)lotus(g,[0,y-(full?h*.07:0),r*(flared?1.31:1.22)],min(r*.43,h*.36))
    if(full)for(const s of sides){
      for(const a of [.06,.21,.37]){
        const u=.5+a*s
        wire(g,m.under,span(4,v=>surface(u,v,r*.003)),r*.011,4)
        for(const t of [.16,.84])rivet(g,surface(u+.018*s,t,r*.007),[sin(a*s*tau),0,cos(a*tau)],r*.033)
      }
      if(!p)wire(g,m.old,span(4,v=>surface(.5+s*(.095+.08*v),v,r*.008)),r*.018)
      if(flared){
        // A rolled return catches the light along each fluted cuff.
        const cut=(u,v,d=0)=>surface(.5+s*(.078+.121*u),.23+.493*v+.162*sin(PI*u),r*(.011+.047*sin(PI*u)*sin(v*PI)+d))
        const plate=patch(g,p?m.plate:m.dark,cut,6,2,s<0)
        enamel(plate,7,(u,v)=>.658+.367*sin(PI*u)+.13*v)
        wire(g,m.old,span(7,u=>cut(u,0,.003)),r*.024,4)
        wire(g,m.gold,span(7,u=>cut(u,1,.003)),r*.023,4)
        k.rivet(g,cut(.5,.5,.005),[s*.767,0,.644],r*.046,m.trim)
      }
    }
  }else if(insignia)loft(g,m.gold,[[y-h*.48,r*1.16,r*1.2],[y-h*.32,r*1.14,r*1.19]],n,1,false,false)
}
function strut(k,g,r,h,part,f,s,elephant){
  const {p,m,mid,full,pick,oval,rod,loft,hub,wire,sweep}=k
  const n=pick(14,8,5)
  const shoulder=part===0, knee=part===1
  const shade=shoulder||elephant?m.dark:m.steel
  const at=(y,w,z=0)=>[-h*y,r*w,r*w*.98,z*r]
  loft(g,shade,[at(.99,.72),at(.76,.66),at(.3,.76),at(.06,.79)],n,.77,false,false)
  if(mid){
    for(const side of sides){
      const a=[r*.4*side,-h*.08,-r*.6], b=[r*.38*side,-h*.89,-r*.58]
      rod(g,m.black,a,b,r*.212,undefined,n,true)
      rod(g,m.steel,mix(a,b,.35),mix(a,b,.89),r*.204,undefined,n,true)
      rod(g,m.old,mix(a,b,.3),mix(a,b,.4),r*.24,undefined,n)
      if(full)wire(g,m.hide,[[r*.5*side,0,-r*.41],[r*.76*side,-h*.36,-r*.67],[r*.76*side,-h*.84,-r*.63],[r*.5*side,-h,-r*.41]],r*.072)
    }
  }
  if(!shoulder||elephant){
    const scale=elephant?1:.92
    oval(g,m.black,O,[r*scale,r*.89,r*.88],n)
    hub(g,[s*r*.76,0,0],mul(X,s),r*.68,p?!elephant:elephant&&!shoulder)
    if(full)hub(g,[-s*r*.76,0,0],mul(X,-s),r*.48)
  }
  if(elephant){
    const armor=knee&&!p?m.plate:m.shell
    const skirt=full?(knee?.729:.674):(knee?.628:.507)
    greave(k,g,-h*(knee?.538:.478),r*(full?1.026:knee?.91:1),h*skirt,armor,true,!shoulder&&p)
    if(mid){
      loft(g,m.black,[at(.939,.808),at(.816,.831),at(.768,.748)],n,.817,false,false)
      loft(g,m.steel,[at(.912,.822),at(.873,.843)],n,.81,false,false)
      if(full)for(const t of sides) {
        const a=[t*r*.583,-h*.76,r*.577], b=[t*r*.554,-h*.973,r*.534]
        rod(g,m.steel,a,b,r*.089,undefined,7,true)
      }
    }
    if(full)for(const dir of sides) {
      const x=r*.87*dir
      sweep(g,m.old,[[x,-h*.05,0,r*.05],[x,-h*.33,-r*.29,r*.057],[x,-h*.78,-r*.25,r*.049]],6)
    }
  } else if(shoulder) {
    oval(g,m.dark,[0,-h*.2,0],[r*1.14,h*.67,r*1.3],n)
    greave(k,g,-h*.47,r,h*.67,p?m.shell:f===1?m.plate:m.dark,true)
    if(mid)greave(k,g,-h*.13,r*1.21,h*.48,f===1?m.shell:m.plate,true)
  } else {
    const metal=p?m.shell:knee?m.plate:m.dark
    // Swept point over the knee and a narrow keel over each cannon.
    loft(g,metal,[at(.95,.39,.47),at(.71,.58,.55),at(.25,.8,.5),at(.07,.76,.33),at(.005,.5,.28)],n,.75)
    if(mid)greave(k,g,-h*.12,r*.98,h*.27,metal,false)
    if(full){
      for(const side of sides){
        wire(g,m.old,[[side*r*.52,-h*.22,r*.98],[side*r*.5,-h*.6,r*.98],[side*r*.23,-h*.88,r*.91]],r*.031)
        rod(g,m.black,[side*r*.74,-h*.14,-r*.1],[side*r*.55,-h*.84,-r*.16],r*.152,undefined,8,true)
      }
      loft(g,m.gold,[at(.85,.73),at(.81,.74)],n,.8,false,false)
      const keel=(u,v,d=0)=>{
        const t=2*u-1,w=(.58-.28*v)*(.85+.18*sin(PI*v))
        return [t*r*w,-h*(.178+.679*v+.068*(1-abs(t))),(1.287-.326*v-.193*abs(t)+.095*sin(PI*v)+d)*r]
      }
      const plate=k.patch(g,p?m.plate:m.dark,keel,6,8,true)
      enamel(plate,7,(u,v)=>.551+.377*sin(PI*u)+.144*sin(PI*v))
      for(const side of sides) {
        wire(g,p?m.gold:m.old,span(8,t=>keel(side<0?0:1,t,.01)),r*.043)
        const bar=span(8,t=>keel(.5+side*(.054+.19*sin(PI*t)),.134+t*.736,.046))
        wire(g,p?m.gold:m.light,bar,r*.036,4)
      }
      for(const t of [.088,.89])k.rivet(g,keel(.5,t,.006),[0,-.219,1],r*.059,m.trim)
    }
    if(!p&&!knee)for(const side of sides){
      wire(g,m.arc,[[r*.07*side,-h*.916,r*.933],[r*.569*side,-h*.687,r*.928],[r*.77*side,-h*.591,r*.59],[r*.798*side,-h*.276,r*.63]],r*.089)
      if(mid)wire(g,m.glass,[[r*.075*side,-h*.886,r*.941],[r*.45*side,-h*.744,r*.98],[r*.561*side,-h*.588,r*.991],[r*.646*side,-h*.406,r*1.019]],r*.045)
    }
  }
}
function sole(k,g,r,h,s,elephant){
  const {p,m,full,mid,loft,hub,oval,wire,pick}=k
  const n=pick(20,8,5), dz=elephant?.06:.42
  const at=(y,w,z=dz)=>[h*y,r*w,r*w*1.16,r*z]
  loft(g,m.black,[at(-1,1),at(-.84,1.03),at(-.43,.85,dz*.47),at(.01,.57,0)],n,.77)
  loft(g,elephant?m.plate:m.dark,[at(-.87,1.045),at(-.76,1.056),at(-.28,.77,dz*.36),at(-.16,.68,0)],n,.74)
  if(mid){
    oval(g,m.dark,O,[r*.7,r*.63,r*.66],n)
    hub(g,[s*r*.6,0,0],mul(X,s),r*.37,p&&!elephant)
    loft(g,m.gold,[at(-.85,1.057),at(-.765,1.075)],n,.74,false,false)
  }
  if(elephant){
    greave(k,g,-h*.292,r*.96,h*.596,p?m.shell:m.plate,true,false)
    if(mid)for(let i=-2;i<=2;i++) {
      const a=i*.49
      if(full){
        // Each toe cap follows the sloped front of the sabot and
        // terminates a little above the tread. Outside plates are smaller.
        const cap=node(g,[r*1.029*sin(a),0,r*(1.19*cos(a)+.066)],[0,a,0])
        const scale=r*(1-.072*abs(i))
        const row=(y,w,d,z)=>[-h*y,scale*w,r*d,r*z]
        loft(cap,p?m.gold:m.steel,[
          row(.848,.203,.097,.012),row(.777,.217,.12,.01),
          row(.632,.18,.113,-.026),row(.477,.064,.035,-.113),
        ],7,.709)
        k.rivet(cap,[0,-h*.722,r*.122],[0,.21,1],r*.038,p?m.old:m.gold)
      }else oval(g,p?m.gold:m.steel,[r*sin(a),-h*.697,r*(1.145*cos(a)+.11)],[r*.215,h*.2,r*.125],5,[.27,a,0])
    }
  }else{
    if(mid)greave(k,g,-h*.13,r*.77,h*.41,p?m.shell:m.plate,true)
    if(!p||full)wire(g,p?m.gold:m.arc,[[-r*.96,-h*.72,r*.79],[0,-h*.42,r*1.27],[r*.96,-h*.72,r*.79]],r*.049)
    if(full)for(let i=-2;i<=2;i++){
      const a=i*.489
      const cap=node(g,[r*sin(a),0,r*(1.17*cos(a)+dz)],[0,a,0])
      const row=(y,w,z)=>[-h*y,r*w,r*.087,r*z]
      loft(cap,p?m.plate:m.steel,[row(.853,.195,.074),row(.761,.204,.055),row(.577,.173,-.182),row(.474,.038,-.288)],7,.71)
      k.rivet(cap,[0,-h*.749,r*.14],[0,.33,1],r*.046,m.old)
    }
  }
}
export function legs(k,elephant){
  const {body,root,motion}=k
  const h=elephant?.4:.203, stock=elephant?[.33,.264,.255]:[.195,.109,.084]
  const duty=elephant?.635:.255, stride=elephant?1.65:4.097
  for(const f of sides)for(const s of sides){
    const tag=(f>0?'Fore':'Hind')+(s>0?' left':' right')
    const x=(elephant?.566:.246)*s, y=elephant?1.96:1.368, z=(elephant?1.045:.774)*f
    const phase=elephant?(f>0?.21:0)+(s>0?.5:0):(f>0?.375:0)+(s>0?.119:0)
    const lengths=elephant?[.552,.539,.553]:f>0?[.431,.447,.427]:[.459,.518,.418]
    const links=lengths.map((l,i)=>{
      const pivot=joint(root,O,tag+[' upper',' middle',' cannon'][i])
      strut(k,pivot,stock[i],l,i,f,s,elephant)
      return pivot
    })
    const foot=joint(root,O,tag+' sole')
    sole(k,foot,elephant?.299:.115,h,s,elephant)
    function pose(i,x0,y0,z0,x1,y1,z1) {
      const o=links[i], dx=x1-x0, dy=y0-y1, dz=z1-z0
      o.position.set(x0,y0,z0)
      o.rotation.x=-Math.atan2(dz,dy)
      o.rotation.z=Math.atan2(dx,Math.hypot(dy,dz))
      o.scale.y=Math.hypot(dx,dy,dz)/lengths[i]
    }
    // Plant the feet independently of the body. Solve the stifle angle
    // first, then intersect two links in the plane of the hock. Opposite
    // poles keep a foreleg folding under and a hind leg sweeping back.
    motion.push(({phase:beat,move,attack,brace})=>{
      const t=beat+phase-Math.floor(beat+phase), swing=max(0,(t-duty)/(1-duty))
      const release=swing**3*(10+swing*(6*swing-15))
      const lift=sin(PI*(swing+.24*swing*(1-swing)))**2*move
      const rest=(f===1?.037:-.19)+.085*s
      const stomp=(attack+.23*brace)*(1-move)*max(0,f)*(.65+.35*s)
      const fy=h+(elephant?.238:.507)*lift+stomp*(elephant?.19:.22)
      const fz=z+rest*(1-move*.67)+(duty*.5-t+release)*stride*move+.262*stomp
      foot.position.set(x,fy,fz)
      foot.rotation.x=lift*(elephant?.22:.89)*(cos(swing*PI)+.44)+stomp*.14
      const tilt=body.rotation.x, roll=body.rotation.z
      const hx=body.position.x+x*cos(roll)-y*sin(roll), height=x*sin(roll)+y*cos(roll)
      const hy=body.position.y+height*cos(tilt)-z*sin(tilt)
      const hz=body.position.z+z*cos(tilt)+height*sin(tilt)
      const dy=hy-fy, dz=fz-hz, d=sqrt(dy*dy+dz*dz)
      const [a,b,c]=lengths, extension=max(1,d/(a+b+c)*1.001)
      const reach=a*extension, limit=(d*d+reach*reach-((b+c)*extension)**2)/(2*d*reach)
      const bend=min(Math.acos(max(-1,min(1,limit)))*.87,(elephant?.276:f>0?.47:.676)+lift*.49)
      const angle=Math.atan2(dz,dy)-f*bend
      const ey=hy-reach*cos(angle), ez=hz+reach*sin(angle), vy=ey-fy, vz=fz-ez
      const r=sqrt(vy*vy+vz*vz), along=(r*r+(b*b-c*c)*extension*extension)/(2*r)
      const pole=f*sqrt(max(0,(b*extension)**2-along*along))
      const ky=ey-(along*vy-pole*vz)/r, kz=ez+(along*vz+pole*vy)/r
      // Carry the roll through the hip, then open the knee outwards
      // during the recovery without sliding the sole across the ground.
      const ex=x+(hx-x)*.68+s*.016*lift, kx=x+(hx-x)*.31+s*.026*lift
      pose(0,hx,hy,hz,ex,ey,ez)
      pose(1,ex,ey,ez,kx,ky,kz)
      pose(2,kx,ky,kz,x,fy,fz)
    })
  }
}
