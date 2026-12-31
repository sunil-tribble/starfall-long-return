import {PI,tau,sin,cos,abs,sides,X,Z,mul,sub,offset,node,joint,cross,unit,frame,span,cat} from './beasts-forge.mjs'
import {enamel} from './beasts-inlay.mjs'

// A shared body scale for the lancers and the tower crews. The waist,
// rib cage and shoulders change cross-section beneath the outer shell.
const ribs=[
  [-.043,.193,.142,-.016],[.074,.194,.154,-.012],[.159,.165,.125,-.007],
  [.239,.161,.13,0],[.352,.193,.147,.005],[.458,.229,.163,.009],
  [.526,.249,.157,.012],[.588,.234,.138,.016],[.641,.161,.104,.023],
  [.674,.093,.078,.026],[.721,.074,.067,.027]
]
function chest(a,t,d=0){
  const [y,w,h,z]=cat(ribs,t)
  const x=sin(a),c=cos(a)
  const pec=.017*(1-cos(4*a))*Math.exp(-(((y-.502)/.071)**2))
  return [x*(w+d),y,z+c*(h+d+pec)]
}

// The two sloping collar folds hide the join to the mantle. Bind the
// drape to the clavicles so it stays put under a turning jaw.
function collar(k,g){
  const {p,m,wire,patch}=k
  const silk=p?m.silk:m.cloth
  for(const s of sides){
    const fold=(u,v,d=0)=>{
      const a=(u-.5)*tau,c=cos(a),x=sin(a)
      const pleat=.007*sin(PI*(5*v+s*x+.45*c))+.018*sin(PI*v)+d
      const r=.164-.061*v+pleat
      return [x*r,.616+.075*v-.054*c+.024*x*s+.013*c*c*v,
        .019+c*(r+.021-.008*v)+.012*(1-v)]
    }
    const wrap=patch(g,silk,fold,36,14)
    enamel(wrap,37,(u,v)=>.465+.287*sin(5*PI*v+s*PI*sin(tau*(u-.5)))+.191*sin(PI*v))
    wire(g,m.old,span(36,u=>fold(u,.642,.003)),.0038,4)
    wire(g,m.trim,span(36,u=>fold(u,.684,.004)),.0022,4)
  }
  const clasp=node(g,[0,.586,.224],[-.319,0,0])
  k.hub(clasp,[0,0,0],Z,.032,true)
}

// Draw the wing and its chase on the actual dome. Beneath it a second
// pointed course locks over the abdomen; the two lips meet at the keel.
function relief(k,g,plate,guard){
  const {m,p,wire,patch}=k
  for(const s of sides){
    const wing=(u,v,d=0)=>{
      const angle=.057+.291*u+.022*v*sin(PI*u)
      const rise=.184+.404*u+.152*v*sin(PI*u)+.059*u*u
      return plate(.5+s*angle,rise,.008+.018*sin(PI*u)*sin(PI*v)+d)
    }
    patch(g,p?m.plate:m.shell,wing,14,4,s<0)
    for(const v of [0,1])wire(g,v?m.gold:m.old,span(14,u=>wing(u,v,.006)),.004,4)
    if(!guard){
      const web=(u,v,d=0)=>{
        const sweep=sin(PI*u)
        return plate(.5+s*(.089+.233*u),.429+.297*u+sweep*(.048+.119*v),.006+.011*sweep*sin(PI*v)+d)
      }
      patch(g,p?m.gold:m.old,web,11,3,s<0)
      wire(g,m.trim,span(11,u=>web(u,.7,.003)),.0023,4)
      const inset=(u,v)=>plate(.5+s*(.012+.311*u),.036+v*.089,.004+.008*sin(PI*v))
      patch(g,m.plate,inset,13,2,s<0)
    }
    for(let i=0;i<5;i++){
      const a=.5+s*(.056+.062*i)
      k.rivet(g,plate(a,.087,.014),[sin((a-.5)*3.453),0,cos((a-.5)*3.453)],.007)
    }
  }
}

export function cuirass(k,g,guard=false,lead=false){
  const {p,m,mid,full,pick,patch,wire}=k
  if(guard){
    g=node(g,[0,.138,0])
    g.scale.set(.214,.184,.227)
  }
  const rich=full&&(!guard||lead)
  const n=guard?(lead?16:10):pick(28,10,6)
  const steps=guard?(lead?12:7):pick(24,9,5)
  const body=k.skin(g,m.dark,span(steps,v=>span(n-1,(_,i)=>chest(i*tau/n,v))),{cap:true})
  enamel(body,n,(u,v)=>.516+.259*sin(PI*v)+.186*cos(u*tau))
  const plate=(u,v,d=0)=>{
    const a=(u-.5)*3.453,c=cos(a),x=sin(a)
    const rise=.148*x*x*(1-.731*v)
    const t=.376+.379*v+rise
    const keel=.018*c**14+.012*cos(6*a)*sin(PI*v)**2
    return chest(a,t,.027+.012*c*c+.019*(1-v)+keel+d)
  }
  const cols=guard?(lead?18:8):pick(32,9,5)
  const shell=patch(g,p?m.shell:m.plate,plate,cols,guard?5:pick(13,4,2))
  enamel(shell,cols+1,(u,v)=>.607+.249*sin(PI*v)+.14*cos(u*PI*4))
  if(!mid)return
  for(const edge of [0,1]){
    patch(g,m.gold,(u,v)=>plate(u,edge+(edge?-.068:.047)*v,.004),cols,1,edge===1)
    if(rich){
      wire(g,m.old,span(cols,u=>plate(u,edge,.005)),.006,4)
      patch(g,m.under,(u,v)=>plate(u,edge,-.058*v),cols,1,edge===1)
    }
  }
  if(guard&&!lead){
    k.oval(g,m.gold,plate(.5,.491,.008),[.054,.065,.016],7)
    return
  }
  const crest=plate(.5,.424,.021)
  if(p||!rich)k.lotus(g,crest,guard?.068:.091)
  else{
    const star=node(g,crest)
    for(let j=0;j<10;j++){
      const ray=node(star,[0,0,0],[0,0,j*tau/10])
      k.relief(ray,j%2?m.old:m.gold,[[-.014,.033],[0,j%2?.076:.094],[.014,.033],[0,.011]],.007,.151)
    }
    k.hub(star,[0,0,.004],Z,.036,true)
  }
  if(rich)relief(k,g,plate,guard)
  if(full&&!guard)collar(k,g)
  const count=guard?2:4
  for(let i=0;i<count;i++){
    const belt=i===0&&!guard
    const surface=(u,v,d=0)=>{
      const a=tau*u,c=cos(a)
      const t=guard?.17+.11*(i+v):.097+.081*(i+v)
      const flank=sin(a)**2, point=Math.max(c,0)**8
      const cut=belt?-.012*c:.047*flank-.013*point+.018*sin(2*a)
      return chest(a,t+cut,.015+.013*(1-v)+.009*c*c+.015*point+d)
    }
    const band=patch(g,belt?m.hide:i%2?m.dark:m.plate,surface,n,full?4:2)
    enamel(band,n+1,(u,v)=>.621+.224*sin(v*PI)+.138*cos(tau*u))
    wire(g,m.gold,span(n,u=>surface(u,0,.006)),belt?.011:.005,4)
    if(!full)continue
    patch(g,m.under,(u,v)=>surface(u,0,-.043*v),n,1)
    for(const s of sides){
      const edge=span(8,v=>surface(s*(.136-.039*v),v,.008))
      wire(g,m.old,edge,.004,4)
      k.rivet(g,surface(s*.093,.402,.008),[s*.494,0,.868],.008)
      if(!belt&&!guard){
        const scale=(u,v)=>surface(s*(.007+.119*u),.141+.813*v,.007+.014*sin(PI*u))
        patch(g,p?m.plate:m.shell,scale,6,3,s<0)
        wire(g,m.trim,span(6,u=>scale(u,0)),.0028,4)
      }
    }
  }
  if(guard)return
  k.hub(g,[0,.084,.189],Z,.052,p)
  if(!full)return
  for(const s of sides){
    const skirt=(u,v,d=0)=>{
      const a=.347+1.906*u
      const w=.218+.065*v+.009*cos(u*12*PI)+d
      return [s*w*sin(a),.132-v*(.181+.087*sin(u*PI)),(.167+.062*v+d)*cos(a)+.089*v]
    }
    const sash=patch(g,m.cloth,skirt,24,7,s>0)
    enamel(sash,25,(u,v)=>.676+.157*v+.148*cos(12*PI*u))
    for(const v of [.844,1])wire(g,v===1?m.gold:m.old,span(24,u=>skirt(u,v,.005)),.006)
    for(let j=0;j<4;j++){
      const flap=(u,v)=>skirt(.023+.228*j+.213*u,.066+v*(.503+.136*sin(u*PI)),.039-.017*v)
      patch(g,j===1?m.shell:m.plate,flap,6,5,s>0)
      wire(g,m.trim,span(6,u=>flap(u,1)),.005)
      k.rivet(g,flap(.5,.116),mul(X,s),.009)
    }
  }
}

// Section radii follow the deltoid, upper arm, forearm and narrow
// wrist. The offset shifts the belly of the calf behind the shin.
const profiles={
  arm:[[1,1,0],[1.08,1.06,0],[.94,.87,-.03],[.95,.96,.012],[.91,.92,.018],[.73,.74,0],[.68,.71,0]],
  forearm:[[.86,.83,0],[.93,.91,.04],[.95,.9,.06],[.856,.811,.026],[.679,.667,.017],[.549,.58,0],[.57,.56,0]],
  thigh:[[1.01,1.03,0],[1.09,1.08,.03],[1.088,1.01,.04],[1.06,.964,.05],[.919,.88,.02],[.811,.769,0],[.707,.664,0]],
  shin:[[.848,.846,0],[.898,.871,-.042],[.96,.916,-.113],[.819,.844,-.134],[.667,.699,-.051],[.576,.603,0],[.646,.673,0]]
}

// The shoulder hood and raised facing share the upper arm's local
// frame. The hem opens under the armpit as the arm swings overhead.
function pauldron(k,g,r,guard,rich){
  const {m,p,pick,patch,wire}=k
  const n=guard?(rich?22:9):pick(28,9,5)
  const arch=(u,v,d=0)=>{
    const a=(u-.5)*tau,c=cos(a),edge=Math.max(c,0)
    const radius=Math.sqrt(1-(1-v)**2.8)*(.998+.233*v+.18*sin(PI*v))+.027+d
    const roll=.1*(1+cos(4*a))*v*v, lift=.34*edge**5+.16*sin(a)**6
    return [r*1.142*radius*sin(a),r*(-1.275+v*(1.554+.698*c+lift)),r*(.127*v+(radius+roll)*c)]
  }
  const hood=patch(g,m.shell,arch,n,guard?(rich?7:4):pick(10,4,2))
  enamel(hood,n+1,(u,v)=>.774+.208*cos(PI*(v-.1))+.066*cos(8*tau*u))
  if(!k.mid)return
  patch(g,m.gold,(u,v)=>arch(u,.873+.124*v,.019),n,1)
  if(!rich)return
  patch(g,m.under,(u,v)=>arch(u,1,.022-.236*v),n,1)
  wire(g,m.old,span(n,u=>arch(u,.865,.038)),r*.049,4)
  for(const s of sides){
    const rib=(u,v,d=0)=>arch(.5+s*(.022+u*.308),.793-.451*u+.134*sin(PI*u)*v,.025+.043*sin(PI*u)+d)
    patch(g,p?m.plate:m.dark,rib,13,3,s<0)
    for(const v of [0,1])wire(g,v?m.gold:m.old,span(13,u=>rib(u,v,.015)),r*.037,4)
    for(const j of [0,1,2]){
      const a=s*(.091+.082*j)
      k.rivet(g,arch(.5+a,.926,.024),[sin(tau*a),0,cos(tau*a)],r*.071,m.trim)
    }
  }
  const at=arch(.5,.65,.059)
  k.lotus(node(g,at,[0,0,PI]),[0,0,0],r*.534)
}

export function limb(k,g,a,b,r,s,role,guard=false,lead=false){
  const {m,p,full,mid,pick,wire,patch}=k
  const leg=role==='thigh'||role==='shin',upper=role==='thigh'||role==='arm'
  const profile=profiles[role],rich=full&&(!guard||lead)
  const bone=sub(b,a),axis=unit(bone),l=Math.hypot(...bone)
  const facing=leg?[.823*s,0,.749]:[s,0,0]
  const o=frame(g,a,cross(axis,facing),axis)
  const n=guard?(lead?12:7):pick(16,6,4)
  const line=(a,t,d=0)=>{
    const [w,h,shift]=cat(profile,t)
    return [r*(w+d)*sin(a),l*t,r*((h+d)*cos(a)+shift)]
  }
  if(role==='arm')pauldron(k,o,r,guard,rich)
  else k.oval(g,m.dark,a,[r*.891,r*.872,r*.898],guard?6:pick(11,6,4))
  const body=k.skin(o,role==='thigh'?m.cloth:m.dark,span(guard?5:pick(10,4,2),v=>span(n-1,(_,i)=>line(i*tau/n,v))),{cap:true})
  enamel(body,n,(u,v)=>.707+.106*cos(3*tau*u)+.137*sin(PI*v))
  // Straps go under the flared side plates. On the inside the cloth
  // and straps stay exposed so the elbow and knee can close.
  const metal=role==='thigh'||role==='forearm'?m.shell:m.plate
  const width=role==='thigh'?1.704:upper?2.146:2.293
  const layers=rich&&!guard&&upper?2:1
  for(let i=0;i<layers;i++){
    const plate=(u,v,d=0)=>{
      const x=2*u-1,point=(1-abs(x))**2,t=(i+v)/layers
      const lo=upper?.204:.097,hi=upper?.809:.866
      const y=lo+(hi-lo)*t+.102*point*(v-.313)+.039*sin(PI*x)-.034*(1-v)
      const ridge=.083*point+.067*sin(PI*v)+.104*v
      return line(x*(width+.17*v),y,.073+ridge+d)
    }
    const part=patch(o,i===0?metal:p?m.plate:m.dark,plate,n,rich?6:guard?3:pick(5,3,1))
    enamel(part,n+1,(u,v)=>.559+.36*sin(PI*v*.82)+.101*cos(tau*2*u))
    if(!mid)continue
    patch(o,m.gold,(u,v)=>plate(u,.916+.081*v,.012),n,1)
    if(!rich)continue
    patch(o,m.under,(u,v)=>plate(u,1,.018-.288*v),n,1)
    wire(o,m.old,span(n,u=>plate(u,.891,.029)),r*.03,4)
    if(!guard)for(const side of sides){
      const edge=span(7,v=>plate(.5+side*(.214-.168*v),.107+.71*v,.025))
      wire(o,m.gold,edge,r*.023,4)
      k.rivet(o,plate(.5+.252*side,.769,.033),[.884*side,0,.47],r*.067)
    }
  }
  if(!rich)return
  for(const t of [.179,.692]){
    patch(o,m.hide,(u,v)=>line(tau*u,t+v*.097,.047),n,1)
    if(!guard)wire(o,m.old,span(n,u=>line(tau*u,t+.092,.055)),r*.019,4)
  }
  if(upper)return
  // The fan bridges the flexion gap. Mount its boss on the same dome.
  const cup=(u,v,d=0)=>{
    const x=2*u-1,a=x*1.437,c=cos(a),y=2*v-1
    const radius=1.056-.233*y*y+.113*c+d
    return [r*sin(a)*radius,r*(.701+.383*c*c)*y,r*(cos(a)*radius+.024+.13*(1-abs(x))**3)]
  }
  patch(o,leg?m.shell:m.plate,cup,n,6)
  for(const v of [0,1])wire(o,m.gold,span(n,u=>cup(u,v,.012)),r*.038,4)
  k.hub(o,cup(.5,.5,-.061),Z,r*(leg?.34:.298))
}

// The cheeks turn on the temple pins. A small rise in the hinge slot
// clears the projecting brow as the visor swings on top of the helmet.
export function visor(k,h){
  const {m,p,pick,mid,full,wire,patch}=k
  const hinge=joint(h,[0,.029,-.02],'Visor')
  const n=pick(24,8,4)
  const shape=(u,v,d=0)=>{
    const x=u*2-1,edge=abs(x),beak=(1-edge)**3
    return [x*(.099+.053*v),-.157+.183*v+.055*edge*(1-.67*v)-.012*beak,
      .161+.049*v-.051*x*x+.019*beak+.002*cos(PI*3*x)*sin(v*PI)+d]
  }
  const plate=patch(hinge,p?m.shell:m.plate,shape,n,pick(10,3,2))
  enamel(plate,n+1,(u,v)=>.581+.323*sin(v*PI)+.131*cos(PI*4*u))
  patch(hinge,m.pit,(u,v)=>shape(u,.698+.268*v,.005),n,1)
  patch(hinge,m.light,(u,v)=>shape(u,.781+.115*v,.008),n,1)
  if(mid){
    wire(hinge,m.gold,span(n,u=>shape(u,.989,.006)),.006)
    wire(hinge,m.old,span(n,u=>shape(u,.014,.003)),.004)
    for(const s of sides){
      const side=s===1?1:0
      const ear=(u,v)=>{
        const [x,y,z]=shape(side,.471+.529*v)
        return [x*u+s*(.155+.012*sin(PI*u))*(1-u),(.047*v-.028)*(1-u)+y*u,z*u+.019*(1-u)]
      }
      patch(hinge,m.plate,ear,pick(7,3),2,s===1)
      wire(hinge,m.gold,span(pick(7,3),u=>ear(u,1)),.005)
      if(!full)continue
      wire(hinge,m.old,span(10,v=>shape(.5+.482*s*(1-.451*v),.014+.659*v,.005)),.003)
      for(let i=0;i<3;i++){
        const vent=(u,v)=>shape(.5+s*(.102+.173*u-.016*i),.225+.121*i+.084*u+.034*v,.004)
        patch(hinge,m.pit,vent,7,1,s<0)
        wire(hinge,m.old,span(7,u=>vent(u,1)),.0015,4)
      }
      wire(hinge,m.old,span(7,v=>shape(side,v)),.004)
      k.rivet(hinge,shape(.5+s*.459,.584,.003),[s*.641,0,.741],.007)
    }
    if(full){
      const keel=(u,v)=>shape(.5+(2*u-1)*(.013+.047*sin(PI*v)),.023+.679*v,.004+.009*sin(PI*u))
      patch(hinge,m.gold,keel,4,9)
      wire(hinge,m.trim,span(9,v=>keel(.5,v)),.0023)
    }
  }
  k.motion.push(({move,attack,brace})=>{
    const t=Math.min(1,Math.max(move*1.43,attack*2.17,brace*1.49))
    const open=1-t*t*(3-2*t)
    hinge.rotation.x=-1.231*open
    hinge.position.y=.029+.009*open
    hinge.position.z=-.02+.026*open
  })
}

// The sun lance comes forward from the ribs, the hook from an overhand
// wind-up. Solve both paths with the same upper arm and forearm, keeping
// the elbow on the outside of the breastplate at the top of the arc.
export function lanceStroke(p,limb,hinge,weapon){
  const T=globalThis.THREE
  const upper=hinge.position.clone().sub(limb.position),lower=weapon.position.clone().sub(hinge.position)
  const l=upper.length(),r=lower.length()
  upper.normalize()
  lower.normalize()
  const hand=new T.Vector3(),elbow=hand.clone(),aim=hand.clone(),inverse=new T.Quaternion()
  return ({breath,phase,move,attack:t,style,brace,recoil})=>{
    const carry=(style===1?-.988:style===2?.235:style===3?-.474:0)*(1-t)**2*(1-.49*move)
    const arc=sin(PI*t),ride=move*sin(phase*tau+.174),bob=.013*cos(breath)+.018*ride
    hand.set(-.582+.103*t-.064*arc+.037*carry,
      (p?.419+.086*t-.024*arc:.932-.387*t+.24*arc)+bob+.041*brace-.047*recoil-.063*carry,
      (p?.26+.343*t-.09*arc:-.203+.808*t+.036*arc)-.081*brace-.078*recoil+.012*ride)
    aim.subVectors(hand,limb.position)
    const reach=Math.min(l+r-.006,aim.length())
    aim.normalize()
    const along=(l*l-r*r+reach*reach)/(2*reach)
    elbow.set(p?.27:-.868+1.33*t*t,p?-.937:-.348-.52*t,p?-.943:-.651)
    elbow.addScaledVector(aim,-aim.dot(elbow)).setLength(Math.sqrt(l*l-along*along)).addScaledVector(aim,along)
    limb.quaternion.setFromUnitVectors(upper,elbow.normalize())
    hand.copy(aim).multiplyScalar(reach).addScaledVector(elbow,-l)
    hinge.quaternion.setFromUnitVectors(lower,hand.normalize())
    // Aim in chest space. Counter-rotate at the grip to keep the haft
    // and closed fingers together as the elbow folds under the shaft.
    weapon.rotation.set(carry+(p?-.321:-.229)+.024*cos(breath)-move*(.156+.048*sin(phase*tau))+
      (p?.01:-.037)*t+.081*arc*t-.115*brace-.199*recoil,
      -.062-.081*carry+.263*t+.027*cos(breath),
      -.29*carry+.069*ride+(p?.129:-.263)*arc*t,'YXZ')
    weapon.quaternion.premultiply(inverse.copy(hinge.quaternion).invert())
    hinge.quaternion.premultiply(inverse.copy(limb.quaternion).invert())
  }
}
