import {PI,tau,sin,cos,sqrt,abs,min,max,X,O,sides,joint,node,mul,span,cat} from './beasts-forge.mjs'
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
// Section widths, sagittal depth and forward displacement, proximal
// to distal. The stifle and hock bend the opposite way to the elbow
// and carpus. Keep the line of the tendon visible behind the armour.
const fore=[
  [[.916,1.21,-.01],[1.122,1.39,.031],[1.037,1.251,.091],[.786,1.066,.009],[.625,.773,-.111],[.573,.606,-.077]],
  [[.84,.922,-.043],[.929,1.055,.021],[.842,.991,.024],[.71,.863,-.068],[.653,.738,-.047],[.784,.807,0]],
  [[.983,1.079,0],[.863,.952,-.059],[.747,.871,-.106],[.68,.844,-.131],[.744,.911,-.102],[.957,1.057,-.166]]
]
const hind=[
  [[.978,1.424,-.132],[1.147,1.561,-.165],[1.08,1.487,-.207],[.942,1.247,-.131],[.696,.945,.021],[.628,.762,.041]],
  [[.988,1.286,0],[1.048,1.318,-.037],[.965,1.142,-.129],[.814,.878,-.187],[.729,.822,-.18],[.777,.963,-.182]],
  [[.968,1.136,-.255],[.882,1.024,-.139],[.752,.963,-.042],[.711,.901,.054],[.759,.939,.024],[.94,.961,-.039]]
]
const column=[
  [[1,1.121,0],[1.022,1.19,.014],[.984,1.106,.031],[.947,1.044,0],[.878,.97,-.029],[.848,.91,0]],
  [[1.045,1.11,0],[1.052,1.113,.03],[.965,1.035,.026],[.945,1.01,-.021],[.92,.999,-.035],[.96,1.041,0]],
  [[.971,1.108,0],[1,1.115,.018],[.941,1.027,.02],[.898,1.009,0],[.947,1.063,-.006],[.953,1.127,0]]
]
function strut(k,g,r,h,part,f,s,elephant){
  const {p,m,mid,full,pick,oval,hub,wire,patch}=k
  const profile=(elephant?column:f>0?fore:hind)[part]
  const n=pick(16,8,5),thigh=part===0
  const surface=(a,t,d=0)=>{
    const [w,z,offset]=cat(profile,t)
    const c=cos(a),x=sin(a)
    const swell=sin(PI*t)
    const tendon=(thigh?.045:.08)*cos(a*4+.528*t)*swell
    return [r*(x*(w+tendon+d)+s*swell*(thigh?.068:.035)),-h*t,
      r*(c*(z+d+.04*swell*cos(5*a))+offset)]
  }
  const volume=k.skin(g,thigh?m.dark:elephant?m.plate:m.steel,span(pick(12,5,3),v=>span(n-1,(_,i)=>surface(tau*i/n,v))),{reverse:true,cap:true})
  if(mid)enamel(volume,n,(u,v)=>.797+.114*sin(v*PI)-.102*cos(4*tau*u))
  if(!thigh){
    const ball=elephant?1.032:part===2?1.058:.925
    oval(g,m.dark,O,[r*ball,r*ball*.962,r*ball*1.087],pick(13,7,5))
    hub(g,[s*r*ball,0,0],mul(X,s),r*(elephant?.529:.686),p?!elephant:elephant)
  }
  if(elephant){
    // A single, deep vamplate at each joint, with the exposed flexure
    // underneath. The cuffs expand on the compression side of the leg.
    const radius=r*(thigh?1.104:1.089)
    greave(k,g,-h*.426,radius,h*(thigh?.798:.696),p||part===1?m.shell:m.plate,true,!thigh&&p)
    if(!mid)return
    const edges=pick(22,9)
    const flexure=(u,v,d=0)=>surface(tau*u,.626+.38*v,.068+.017*cos(u*tau*11)+d)
    const liner=patch(g,p?m.dark:m.plate,flexure,edges,full?5:2,true)
    enamel(liner,edges+1,(u,v)=>.44+.39*v+.096*cos(u*tau*11))
    if(full){
      wire(g,m.old,span(edges,u=>flexure(u,.763,.011)),r*.027)
      for(let j=0;j<11;j++){
        const path=span(4,v=>flexure(j/11,v,.011))
        wire(g,m.steel,path,r*.039,4)
      }
    }
    return
  }
  const metal=p?m.shell:part===1?m.plate:m.shell
  // The returned side edges follow the taper, including the twist of
  // the hamstring. The channel on the inside of the joint stays open.
  const guard=(u,v,d=0)=>{
    const x=u*2-1,a=(thigh?2.39:2.09)*x+s*.146*sin(v*PI)
    const t=.068+(thigh?.703:part===1?.62:.511)*v+.104*(1-x*x)-.074*v*x*x
    const bead=(thigh?.031:.059)*cos(a*6)*sin(PI*v)
    return surface(a,t,.138+.041*(1-v)+bead+d)
  }
  const cols=pick(16,7,4)
  const plate=patch(g,metal,guard,cols,pick(9,3,2),true)
  enamel(plate,cols+1,(u,v)=>.674+.182*sin(PI*v)+.157*cos(8*PI*u))
  if(!mid)return
  for(const edge of [0,1]){
    patch(g,m.under,(u,v)=>guard(u,edge,-v*.259),cols,1,edge===0)
    patch(g,m.gold,(u,v)=>guard(u,edge+v*(edge?-.061:.061),.017),cols,1,edge===0)
  }
  if(thigh){
    greave(k,g,-h*.297,r*1.149,h*.477,p?m.shell:m.plate,true)
  }else {
    const cannon=part===2
    greave(k,g,-h*.127,r*1.056,h*.256,p?m.plate:m.dark,true)
    if(cannon)greave(k,g,-h*.91,r*.997,h*.244,p?m.shell:m.dark,true)
    if(full){
      // Exposed polished pistons seat into recessed sleeves on each end.
      for(const side of sides){
        const path=span(7,v=>surface(side*.574,.462+v*.538,.062))
        wire(g,m.dark,path,r*.196,7)
        wire(g,p?m.steel:m.glass,span(7,v=>surface(side*.574,.449+v*.533,.145)),r*.142,7)
      }
      const seal=(u,v)=>surface(tau*u,.759+.062*v,.131)
      patch(g,m.old,seal,n,1,true)
      if(!p&&cannon)for(const d of sides){
        const edge=span(9,t=>surface(d*t*1.89,.833+.119*t+.128*sin(PI*t),.322))
        wire(g,m.glass,edge,r*.129,5)
        wire(g,m.arc,edge,r*.091,4)
      }
    }
  }
  if(!full)return
  for(const side of sides){
    const t=side<0?0:1
    patch(g,m.under,(u,v)=>guard(t,v,-.228*u),1,8,t===1)
    wire(g,m.old,span(9,v=>guard(t,v,.013)),r*.042)
    const line=span(10,v=>surface(side*(2.572+.12*v),v,.037))
    wire(g,m.steel,line,r*.088,6)
    wire(g,m.gold,span(10,v=>surface(side*(2.69+.12*v),v,.041)),r*.024,4)
    const edge=span(11,v=>guard(.5+side*(.051+.179*sin(PI*v)**2),v,.024))
    wire(g,p?m.old:m.glass,edge,r*(p?.031:.065))
    for(const v of [.069,.904]){
      const q=guard(.5+side*.305,v,.024)
      k.rivet(g,q,[side,0,.241],r*.051,m.trim)
    }
    for(const t of [.328,.736]){
      const cuff=(u,v)=>surface(side*(1.928+u*(PI-1.928)),t+v*.087,.069)
      patch(g,m.hide,cuff,7,1,side===1)
      wire(g,m.old,span(7,u=>cuff(u,.91)),r*.027)
    }
  }
  const keel=(u,v)=>guard(.5+.085*(u-.5)*sin(PI*v),.156+.691*v,.035+.093*sin(u*PI)*sin(v*PI))
  patch(g,p?m.gold:m.dark,keel,4,8,true)
  wire(g,p?m.trim:m.light,span(8,v=>keel(.5,v)),r*.029,4)
}
// A horse carries its weight on one sloping hoof wall. The U-shaped
// shoe projects below the frog, exposing its heels during suspension.
function hoof(k,g,r,h){
  const {m,full,mid,pick,loft,wire}=k
  const n=pick(26,9,5)
  loft(g,m.black,[[-h*(mid?.921:1),r*.86,r*1.13,r*.493],
    [-h*.771,r*.86,r*1.17,r*.319],[-h*.272,r*.633,r*.804,r*.023],[-h*.051,r*.562,r*.599]],n,.931)
  const wall=(u,v,d=0)=>{
    const a=tau*(u-.5), c=cos(a)
    const w=1+.081*c-.211*v+d,dx=sin(a)*w
    return [r*dx,-h*(.935-v*(.391+.079*c+.028*cos(3*a))),
      r*(.498-.454*v+c*(1.164-.377*v+d*1.26))]
  }
  const plate=k.patch(g,m.dark,wall,n,pick(6,2,1))
  enamel(plate,n+1,(u,v)=>.437+.52*v+.106*sin(tau*11*u))
  if(!mid)return
  const shoe=(t,d,y)=>{
    const a=(t-.5)*4.749,c=cos(a)
    return [r*sin(a)*(1+.081*c)*d,-h*y,r*(.498+1.179*c*d)]
  }
  k.skin(g,m.steel,span(n,t=>[shoe(t,.78,.903),shoe(t,1,.903),
    shoe(t,1.016,.976),shoe(t,.979,1),shoe(t,.761,1),shoe(t,.726,.979)]),{cap:true})
  greave(k,g,-h*.148,r*.683,h*.421,k.p?m.shell:m.plate,true)
  if(!full)return
  for(const y of [.153,.728,.836])wire(g,y===.728?m.old:m.gold,span(n,u=>wall(u,y,.018)),r*(y===.836?.021:.033))
  for(const s of sides){
    for(let i=0;i<4;i++){
      const u=.5+s*(.071+.079*i),a=tau*(u-.5)
      k.rivet(g,wall(u,.262,.013),[sin(a),.349,cos(a)],r*.066,m.steel)
      k.rivet(g,shoe(.5+s*(.112+i*.11),.88,.987),[0,-1,0],r*.043,m.old)
    }
    // Raised toe clip and quarter clips come up from the shoe's rim.
    const corner=(u,v)=>wall(.5+s*(.218+.063*(u-.5)*(1-.72*v)),v*.54,.037)
    k.patch(g,m.steel,corner,4,3,s<0)
    wire(g,m.trim,span(9,u=>corner(u,.94)),r*.023,4)
  }
  for(let i=0;i<23;i++){
    const u=(i+.37)/23
    wire(g,i%3?m.black:m.under,span(4,v=>wall(u+.008*v,.063+v*(.511+.066*sin(i)),.008)),r*.009,3)
  }
}

function sole(k,g,r,h,s,elephant){
  const {p,m,full,mid,loft,hub,oval,pick}=k
  const n=pick(20,8,5), dz=.06
  const at=(y,w,z=dz)=>[h*y,r*w,r*w*1.16,r*z]
  if(mid){
    oval(g,m.dark,O,[r*.7,r*.63,r*.66],n)
    hub(g,[s*r*.6,0,0],mul(X,s),r*.37,p&&!elephant)
  }
  if(!elephant)return hoof(k,g,r,h)
  loft(g,m.black,[at(-1,.96),at(-.944,1.043),at(-.84,1.03),at(-.43,.85,dz*.47),at(.01,.57,0)],n,.872)
  loft(g,m.plate,[at(-.87,1.045),at(-.76,1.056),at(-.28,.77,dz*.36),at(-.16,.68,0)],n,.831)
  if(mid)loft(g,m.gold,[at(-.85,1.057),at(-.765,1.075)],n,.81,false,false)
  if(full)for(let i=0;i<16;i++){
    const a=tau*i/16
    const lug=node(g,[r*.94*sin(a),0,r*(1.107*cos(a)+dz)],[0,a,0])
    loft(lug,m.dark,[[-h,.128*r,.036*r],[-h*.948,.152*r,.121*r],[-h*.89,.125*r,.087*r]],6,.647)
  }
  greave(k,g,-h*.384,r*.975,h*.539,p?m.shell:m.plate,true,false)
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
}
export function legs(k,elephant){
  const {body,root,motion}=k
  const h=elephant?.4:.203, stock=elephant?[.365,.309,.292]:[.21,.126,.09]
  const duty=elephant?.635:.255, stride=elephant?1.65:4.097
  k.scapula={}
  for(const f of sides)for(const s of sides){
    const tag=(f>0?'Fore':'Hind')+(s>0?' left':' right')
    const x=(elephant?.566:.246)*s, y=elephant?1.96:1.368, z=(elephant?1.045:.774)*f
    const phase=elephant?(f>0?.21:0)+(s>0?.5:0):(f>0?.375:0)+(s>0?.119:0)
    const lengths=elephant?[.552,.534,.543]:f>0?[.405,.443,.429]:[.498,.489,.395]
    const links=lengths.map((l,i)=>{
      const pivot=joint(root,O,tag+[' upper',' middle',' cannon'][i])
      strut(k,pivot,stock[i],l,i,f,s,elephant)
      return pivot
    })
    const blade=!elephant&&f>0&&k.full?joint(root,O,tag+' scapula'):null
    if(blade)k.scapula[s]=node(blade,[-x,-y,-z])
    const foot=joint(root,O,tag+' sole')
    sole(k,foot,elephant?.337:.129,h,s,elephant)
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
      // During a standing lunge the opposite forefoot takes the load.
      // Flatten the contact pad about ground level, keeping its tread
      // on the plane throughout compression and weight transfer.
      const stomp=f>0&&s>0?(attack+.23*brace)*(1-move):0
      const plant=move*sin(PI*min(1,t/duty))**2
      const weight=plant+(1-move)*(s<0?.65*attack:0)+brace*.22
      const crush=(elephant?.062:.044)*weight
      const fy=h*(1-crush)+(elephant?.232:.487)*lift+stomp*(elephant?.144:.218)
      const fz=z+rest*(1-move*.67)+(duty*.5-t+release)*stride*move+(elephant?.197:.269)*stomp
      foot.position.set(x,fy,fz)
      foot.scale.set(1+.38*crush,1-crush,1+.24*crush)
      foot.rotation.x=lift*(elephant?.24:.859)*(cos(swing*PI)+.442)+stomp*.136
      const tilt=body.rotation.x, roll=body.rotation.z
      const hx=body.position.x+x*cos(roll)-y*sin(roll), height=x*sin(roll)+y*cos(roll)
      let hy=body.position.y+height*cos(tilt)-z*sin(tilt)
      let hz=body.position.z+z*cos(tilt)+height*sin(tilt)
      // Let the shoulder and hip settle at full reach. A smooth
      // transition into extension preserves the contact point and avoids
      // stretching the three leg segments through each landing.
      const [a,b,c]=lengths, length=a+b+c
      const distance=Math.hypot(hy-fy,fz-hz),excess=distance-length
      const glide=.5*(excess+sqrt(excess*excess+.0009))/distance
      hy-=(hy-fy)*glide
      hz+=(fz-hz)*glide
      const dy=hy-fy, dz=fz-hz, d=sqrt(dy*dy+dz*dz)
      const limit=(d*d+a*a-(b+c)**2)/(2*d*a)
      const bend=min(Math.acos(max(-1,min(1,limit)))*.87,(elephant?.276:f>0?.47:.676)+lift*.49)
      const angle=Math.atan2(dz,dy)-f*bend
      const ey=hy-a*cos(angle), ez=hz+a*sin(angle), vy=ey-fy, vz=fz-ez
      const r=sqrt(vy*vy+vz*vz), along=(r*r+b*b-c*c)/(2*r)
      const pole=f*sqrt(max(0,b*b-along*along))
      const ky=ey-(along*vy-pole*vz)/r, kz=ez+(along*vz+pole*vy)/r
      // Carry the roll through the hip, then open the knee outwards
      // during the recovery without sliding the sole across the ground.
      const ex=x+(hx-x)*.68+s*.016*lift, kx=x+(hx-x)*.31+s*.026*lift
      if(blade){
        blade.position.set(hx,hy,hz)
        blade.rotation.x=.651*tilt-.349*angle
        blade.rotation.z=roll
      }
      pose(0,hx,hy,hz,ex,ey,ez)
      pose(1,ex,ey,ez,kx,ky,kz)
      pose(2,kx,ky,kz,x,fy,fz)
    })
  }
}
