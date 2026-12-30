import {PI,tau,sin,cos,abs,sides,X,Y,Z,O,mul,mix,sub,offset,node,joint,frame,along,span,cat} from './beasts-forge.mjs'
import {locks,barding,banner} from './beasts-textiles.mjs'

function chanfron(k){
  const {body,p,m,pick,full,mid,shell,patch,wire,oval,relief,rivet,hub,sweep,motion}=k
  const skull=joint(body,[0,2.381,1.482],'Poll')
  const rows=[[-.255,.087,.119,.016],[-.194,.184,.187,.004],[.002,.222,.252,.01],[.17,.203,.213,.038],[.341,.137,.156,.026],[.466,.12,.121,.011],[.563,.111,.093,-.001],[.616,.067,.078,-.021]]
  shell(skull,m.black,rows,pick(22,12,7),.84)
  shell(skull,p?m.plate:m.dark,[[.323,.088,.065,-.116],[.49,.115,.105,-.093],[.58,.106,.091,-.078],[.609,.075,.051,-.066]],pick(12,6,4),.79)
  // Raised axial spine and the changing cross-section of the chamfron.
  const face=(u,v,d=0)=>{
    const [z,w,y,h]=cat([[-.171,.153,.136,.123],[-.07,.214,.195,.113],[.059,.229,.213,.081],[.18,.138,.219,.069],[.295,.145,.165,.087],[.414,.137,.114,.092],[.512,.111,.101,.066],[.568,.075,.09,.05]],v)
    const s=2*u-1
    return [s*w,y+h*(1-abs(s)**1.42)+d,z-(1-v)*abs(s)*.073+abs(s)*v*.024]
  }
  patch(skull,p?m.shell:m.plate,face,pick(10,6,4),pick(17,8,5),true)
  if(mid)for(const u of [0,.5,1])wire(skull,u===.5?m.under:m.gold,span(16,v=>face(u,v,.003)),u===.5?.004:.008)
  const crown=(u,v,d=0)=>{
    const a=2*u-1
    return [a*(.177+.05*v),.307+.057*sin(v*PI)-.093*abs(a)+d,-.183+.443*v-.166*v*abs(a)]
  }
  patch(skull,p?m.plate:m.shell,crown,pick(10,4,2),pick(8,4,2),true)
  wire(skull,m.gold,span(pick(14,6,4),u=>crown(u,1)),.012)
  if(mid){
    const shield=node(skull,[0,.351,.088],[-1.31,0,0])
    if(p){
      relief(shield,m.cloth,[[0,-.13],[.081,0],[0,.181],[-.081,0]],.018,.148)
      relief(shield,m.glass,[[0,-.083],[.039,-.025],[0,.023],[-.039,-.025]],.034,.15,m.trim)
      oval(shield,m.light,[0,-.026,.038],[.018,.031,.009],pick(10,5))
    }else k.lotus(shield,[0,-.05,.012],.091)
  }
  for(const s of sides){
    const side=mul(X,s)
    // The triangular luminous slit sits in a recessed socket under a
    // projecting eyebrow. The two cheek plates leave a gap for the bit.
    const mask=frame(skull,[s*.173,.171,.184],[.66,0,-s*.76],[-s*.43,.82,-.31])
    const outline=[[.113,.044],[-.008,.041],[-.093,.005],[-.117,-.051],[.038,-.019],[.089,.003]]
    const mirrored=(sc)=>outline.map(([x,y])=>[s*x*sc,y*sc])
    relief(mask,m.pit,mirrored(1.16),.021,.077,m.under)
    relief(mask,m.glass,mirrored(.89),.029)
    relief(mask,m.light,mirrored(.68),.033)
    if(full)wire(mask,m.trim,[[.104*s,.057,.033],[-.011*s,.058,.033],[-.121*s,-.002,.027]],.007)
    const cheek=frame(skull,[s*.169,-.016,.102],[0,0,-s],Y)
    const sidePlate=[[-.279,.019],[-.12,.118],[.057,.153],[.198,.125],[.222,-.051],[.089,-.206],[-.024,-.196],[-.117,-.112]]
    relief(cheek,p?m.shell:m.dark,sidePlate.map(([x,y])=>[s*x,y]),.055,.096,m.steel)
    if(mid) {
      hub(cheek,[.073*s,-.072,.06],Z,.048)
      wire(cheek,m.gold,[[-.225*s,-.01,.057],[-.112*s,-.095,.058],[.054*s,-.157,.058],[.133*s,-.097,.058]],.006)
      if(full){
        relief(cheek,m.plate,[[-.134*s,.039],[.012*s,.129],[.138*s,.101],[.183*s,-.051],[.079*s,.008],[-.095*s,-.042]],.067,.106,m.gold)
        for(const [x,y] of [[-.149,.002],[.164,.09],[.085,-.15]])rivet(cheek,[x*s,y,.062],Z,.01,m.old)
      }
      wire(skull,m.hide,[[s*.223,-.015,.07],[s*.177,-.056,.264],[s*.137,-.073,.489]],.021)
      hub(skull,[s*.132,-.079,.491],side,.037)
      const nostril=frame(skull,[s*.084,.035,.574],[.774,0,-s*.635],[-.218*s,.989,-.267])
      relief(nostril,p?m.plate:m.dark,[[s*-.033,.064],[s*.033,.053],[s*.047,-.034],[0,-.069],[s*-.034,-.048]],.018,.069,m.steel)
      relief(nostril,m.pit,[[s*-.016,.034],[s*.014,.046],[s*.027,-.029],[0,-.043]],.022)
      wire(skull,m.under,[[s*.147,.121,.266],[s*.152,.107,.357],[s*.133,.064,.487],[s*.099,.027,.554]],.011)
      if(full) {
        wire(skull,m.gold,[[s*.124,.003,.441],[s*.109,.007,.546],[s*.055,-.014,.611],[0,-.02,.625]],.008)
        for(const v of [.14,.34,.58,.83])rivet(skull,face(.5+s*.384,v,.006),Y,.009,m.old)
      }
    }
    sweep(skull,m.dark,[[s*.131,.117,-.074,.067,.065],[s*.157,.221,-.096,.072,.064],[s*.193,.328,-.146,.049,.037],[s*.202,.425,-.184,.004,.004]],pick(10,6,4),X,true)
    if(mid) {
      wire(skull,p?m.gold:m.steel,[[s*.115,.205,-.055],[s*.155,.282,-.089],[s*.202,.425,-.184]],.008)
      sweep(skull,m.under,[[s*.151,.214,-.033,.019,.012],[s*.172,.299,-.085,.033,.013],[s*.201,.41,-.17,.002,.002]])
    }
    if(p&&mid)sweep(skull,m.gold,[[s*.013,.307,.048,.018],[s*.056,.367,-.038,.019],[s*.084,.425,-.144,.003]])
  }
  if(full){
    for(const dir of sides) {
      wire(skull,m.gold,span(9,t=>face(.5+dir*.367,.431+t*.557,.004)),.004)
      wire(skull,m.gold,span(9,t=>face(.5+dir*(.193*abs(sin(t*PI))),.626+t*.341,.004)),.003)
      wire(skull,m.old,span(12,t=>crown(.5+dir*.308+.041*sin(PI*t*3),t,.004)),.005)
    }
  }
  motion.push(({breath,phase,move,attack})=>{
    skull.rotation.x=.722+.029*sin(breath)+.078*move*sin(phase*tau+.541)+.139*attack
    skull.rotation.y=.045*cos(.64*breath)
  })
  return skull
}

function mount(k) {
  const {p,m,body,mid,full,pick,loft,shell,patch,wire,oval,rivet,hub,relief,lotus}=k
  const contours=[[-1.342,.089,.131,1.32],[-1.235,.274,.293,1.38],[-1.024,.377,.427,1.362],[-.758,.387,.446,1.34],[-.512,.327,.364,1.341],[-.302,.324,.391,1.284],[.051,.349,.442,1.264],[.366,.331,.422,1.278],[.673,.399,.449,1.306],[.922,.364,.406,1.346],[1.103,.176,.281,1.422]]
  shell(body,m.dark,contours,pick(24,11,7),.863)
  // Arched cervical stack and overlapping laminae.
  const neck=[[1.448,.323,.336,.769],[1.675,.337,.342,.807],[1.893,.272,.304,.893],[2.101,.239,.296,.986],[2.279,.211,.289,1.122],[2.414,.185,.266,1.299],[2.509,.136,.179,1.411]]
  loft(body,m.black,neck,pick(20,10,7))
  const scale=(u,v,d=0)=>{
    const a=tau*(u-.5)
    const [y,w,h,z]=cat(neck,v)
    return [(w+d)*sin(a),y-.107*abs(sin(a))-.068*cos(a),z+(h+d)*cos(a)]
  }
  const segments=pick(7,5,3)
  for(let i=0;i<segments;i++){
    const cuff=(u,v,d=0)=>scale(u,(i+.056+.94*v)/segments,.028*(1-v)+.029+d)
    patch(body,p?m.shell:m.plate,cuff,pick(24,12,6),mid?2:1)
    if(mid){
      patch(body,m.under,(u,v)=>cuff(u,v*.111,.004),pick(24,12),1)
      if(full) {
        wire(body,m.gold,span(24,u=>cuff(u,0)),.007)
        for(const f of [.262,.738])rivet(body,cuff(f,.332,.002),mul(X,f>.5?1:-1),.009)
      }
    }
  }
  const front=frame(body,[0,1.279,1.094],X,[0,1,.176])
  relief(front,p?m.cloth:m.shell,[[-.269,.131],[-.217,-.116],[0,-.353],[.217,-.116],[.269,.131],[0,.071]],.031,.104)
  if(mid)lotus(front,[0,-.125,.037],.105)
  hub(front,[0,.125,.043],Z,.123,p)
  if(mid)for(const t of [-.451,-.326,.31]){
    const [,w,h,y]=cat(contours,t<-.4?.425:t<0?.516:.68)
    patch(body,m.hide,(u,v)=>[(w+.028)*sin(u*tau),y+(h+.029)*cos(u*tau),t+v*.095],pick(18,9),1,true)
  }
  const flank=(t,a,d=0)=>{
    const [z,w,h,y]=cat(contours,t)
    return [(w+d)*sin(a),y+(h+d)*cos(a),z]
  }
  for(const s of sides){
    const outward=mul(X,s)
    oval(body,m.black,[s*.212,1.314,.724],[.267,.417,.364],pick(16,9,6))
    const shoulder=(u,v,d=0)=>{
      const a=(u-.482)*PI*1.24
      const r=.272+.033*cos(a)+d+.079*(1-v)
      return [s*(.202+r*cos(a)),1.196+.462*v-.074*abs(sin(a))-.076*cos(4*a)*(1-v)-.093*v*v*cos(a),.724+.416*sin(a)]
    }
    patch(body,m.shell,shoulder,pick(18,9,5),pick(6,3,2),s===1)
    const mantle=(u,v,d=0)=>{
      const a=(u-.482)*PI*1.24
      const foot=shoulder(u,.748+.252*v,d+.037*(1-v))
      const top=[.31*s*cos(a),1.757-.077*abs(sin(a)),.718+.331*sin(a)]
      return mix(foot,top,v**2)
    }
    patch(body,p?m.shell:m.plate,mantle,pick(20,10,5),pick(7,4,2),s===1)
    wire(body,m.old,span(pick(20,10,5),u=>mantle(u,0)),.015)
    if(mid){
      patch(body,m.gold,(u,v)=>shoulder(u,.669+.177*v,.009),pick(18,9),2,s===1)
      for(const v of [0,.684,.854])wire(body,v?m.trim:m.under,span(pick(18,9),u=>shoulder(u,v,.01)),.013)
      wire(body,m.gold,[[s*.521,1.49,.909],[s*.458,1.506,1.023],[s*.214,1.467,1.129],[0,1.395,1.152]],.036)
      hub(body,[s*.571,1.295,.706],outward,.083,p)
      if(full){
        for(let j=0;j<9;j++){
          const t=.082+j*.102
          const studs=span(11,v=>mantle(t+.032*cos(tau*v),.273+.122*sin(tau*v),.011))
          wire(body,p?m.gold:m.old,studs,.009)
        }
        for(const t of [.283,.67])wire(body,m.gold,span(9,u=>mantle(t,.784*u,.007)),.009)
      }
      if(full)for(let j=0;j<7;j++){
        const u=.126+j*.122
        rivet(body,shoulder(u,.754,.025),[s*cos(PI*(u-.47)),0,sin(PI*(u-.47))],.017)
        wire(body,m.under,span(6,v=>shoulder(u,.645*v,.002)),.003)
      }
    }
    const hind=(u,v,d=0)=>flank(.082+.278*u,s*(.026+v*(1.87-.142*cos(5*PI*u))),d)
    patch(body,p?m.shell:m.plate,(u,v)=>hind(u,v,.038),pick(11,6,4),pick(9,4,2),s===-1)
    if(mid) {
      const count=pick(7,4)
      for(let j=0;j<2;j++)for(let i=0;i<count;i++){
        const tile=(u,v,d=0)=>hind((i+.035+u*.93)/count,.201+.257*j+(.228+.062*sin(u*PI))*v,.065+.021*v+d)
        patch(body,p?m.gold:m.dark,tile,full?5:3,2,s===-1)
        if(full)wire(body,p?m.trim:m.old,span(5,u=>tile(u,1)),.006)
      }
      hub(body,[s*.391,1.265,-.88],outward,.092,p)
    }
    barding(k,body,s,[.344,1.697,p?-.111:-.344],p?.693:.881,p?.761:.659,false)
  }
  if(mid){
    const tailGuard=frame(body,[0,1.381,-1.313],mul(X,-1),Y)
    relief(tailGuard,p?m.shell:m.plate,[[-.211,.114],[-.166,-.099],[0,-.236],[.166,-.099],[.211,.114],[0,.199]],.047,.127)
    hub(tailGuard,[0,.061,.051],Z,.109,p)
    for(const s of sides){
      const crupper=span(pick(16,7),u=>flank(.016+.307*u,s*(2.002-.289*u),.071))
      wire(body,m.hide,crupper,.038)
      if(full){
        wire(body,m.gold,crupper.map(q=>offset(q,s*.019,-.024,-.013)),.009)
        for(let i=1;i<15;i+=3)rivet(body,offset(crupper[i],.027*s,-.015,-.017),mul(X,s),.015)
      }
    }
  }
  loft(body,m.dark,[[1.609,.333,.379,-.089],[1.666,.374,.475,-.089],[1.75,.334,.402,-.097],[1.781,.261,.337,-.098]],pick(20,11,7),.663)
  if(mid){
    loft(body,m.gold,[[1.638,.358,.445,-.089],[1.661,.379,.48,-.089]],pick(20,11),.664,false,false)
    for(const s of sides){
      const handle=span(16,t=>[s*(.284-.133*abs(2*t-1)**3),1.647+.125*sin(PI*t),-.457+.759*t])
      wire(body,m.old,handle,.018)
      if(full){
        for(const j of [1,2,14,15])oval(body,m.gold,handle[j],[.024,.026,.028],8)
        for(const f of sides){
          const rib=[0,1.814,-.075+f*.388]
          wire(body,m.gold,[rib,[.136*s,1.791,-.075+f*.378],[.221*s,1.711,-.075+f*.311],[.257*s,1.664,-.075+f*.271]],.022)
        }
      }
    }
  }
  locks(k,body,[0,1.539,-1.249],[[0,0,0,1],[0,.062,-.247,1.16],[.09,-.051,-.526,1.27],[.111,-.219,-.968,1.08],[.026,-.161,-1.425,.81]],.099,38,.29)
  locks(k,body,[0,2.494,1.355],[[0,0,0,.96],[0,.135,-.172,1.2],[.026,.111,-.48,1.24],[0,-.079,-.82,1.01],[.022,-.171,-1.04,.75]],.088,33,1.84)
  if(mid)locks(k,body,[0,2.256,1.036],[[0,0,0,.87],[0,.062,-.188,1.21],[.012,-.041,-.39,.99],[0,-.303,-.729,.82]],.091,18,1.42)
  return chanfron(k)
}

function helm(k,g){
  const {pick,mid,full,p,m,loft,wire,oval,sweep,relief,rivet}=k
  const h=joint(g,[0,.779,.055],'Lancer helm')
  loft(h,m.black,[[-.143,.062,.08],[-.095,.109,.112],[.019,.131,.14],[.141,.108,.117],[.179,.05,.067]],pick(16,8,6),.806)
  loft(h,m.shell,[[.035,.131,.168],[.051,.152,.18],[.121,.132,.151],[.181,.071,.088],[.186,.031,.038]],pick(18,9,6),.837)
  relief(h,p?m.plate:m.dark,[[0,-.146],[.092,-.051],[.113,.018],[-.113,.018],[-.092,-.051]],.137,.09,m.under)
  for(const s of sides) {
    const side=frame(h,[s*.093,0,0],[0,0,-s],Y)
    relief(side,m.plate,[[.112*s,.046],[-.119*s,.042],[-.119*s,-.041],[-.014*s,-.113],[.124*s,-.045]],.032,.092)
    if(full){
      k.hub(side,[.036*s,-.016,.041],Z,.034,p)
      wire(side,m.gold,[[s*-.091,-.054,.036],[s*-.014,-.092,.036],[.092*s,-.046,.036]],.005)
      for(let j=0;j<3;j++){
        const y=-.015-j*.018
        wire(h,m.pit,[[s*.051,y-.019,.147],[s*(.087-.012*j),y,.145]],.004)
      }
      const crest=frame(h,[.102*s,.11,.066],[0,0,-s],Y)
      for(let j=0;j<3;j++)sweep(crest,p?m.plate:m.shell,[
        [-.049*s,-.031,.031,.011,.024],[.057*s,.01+j*.027,.017,.019,.022],[(.194-.026*j)*s,.047+j*.036,.002,.001,.001]
      ],6)
    }
    const points=[[0,.079,.164],[s*.081,.085,.151],[s*.156,.047,.069],[s*.137,.03,-.034]]
    sweep(h,m.gold,points.map((pt,i)=>[...pt,i===3?.008:.019]),pick(7,4,3))
    sweep(h,m.light,[[0,.018,.161,.015],[s*.088,.035,.151,.019],[s*.117,.045,.108,.005]],pick(8,4,3))
    if(mid){
      wire(h,m.black,[[0,-.111,.143],[s*.031,-.052,.152],[s*.094,-.027,.139]],.007)
      sweep(h,p?m.shell:m.dark,[[s*.129,.066,.027,.037],[s*.132,.134,-.083,.037],[s*.113,.183,-.229,.003]])
      if(full) for(let i=0;i<4;i++)rivet(side,[s*(i*.049-.071),.021,.035],Z,.007)
    }
  }
  if(mid){
    sweep(h,m.gold,[[0,.045,.17,.019],[0,.146,.129,.024],[0,.19,0,.023],[0,.181,-.072,.014]])
    oval(h,m.light,[0,.089,.167],[.014,.019,.008],pick(9,5))
    loft(h,m.gold,[[.171,.052,.052,-.018],[.193,.056,.056,-.018],[.217,.037,.042,-.018]],pick(12,6))
    if(full){
      const brow=node(h,[0,.084,.169],[-.471,0,0])
      relief(brow,p?m.cloth:m.shell,[[0,-.016],[.018,.018],[0,.081],[-.018,.018]],.014,.187)
      oval(brow,m.light,[0,.017,.017],[.009,.012,.005],8)
    }
  }
  locks(k,h,[0,.185,-.021],[[0,0,0,1],[0,.079,-.116,1.37],[.017,.059,-.232,1.1],[.026,-.066,-.391,1],[.031,-.073,-.579,.64]],p?.044:.056,16,1.25)
  k.motion.push(({breath,move,attack})=>{
    h.rotation.y=-.092+.081*sin(.71*breath)+.071*attack
    h.rotation.x=.071-.147*move-.128*attack
  })
}

function spear(k,g){
  const {m,p,pick,full,mid,rod,wire,sweep,loft,patch}=k
  const pole=node(g,O,[PI/2,.776,0])
  const start=p?-1.146:-1.179,end=p?2.566:2.658
  rod(pole,p?m.dark:m.fold,[0,start,0],[0,end-.537,0],.023,.019)
  if(mid)for(let i=0;i<7;i++){
    const t=start+.1+i*(end-.754-start)/6
    loft(pole,m.gold,[[t-.045,.022],[t-.03,.028],[t+.023,.028],[t+.041,.022]],pick(10,6))
    if(full)for(const a of [-.031,.01])rod(pole,m.trim,[0,t+a,0],[0,t+a+.007,0],.03,.03,9,true)
  }
  loft(pole,m.gold,[[start-.172,.001],[start-.026,.051],[start,.035],[start+.012,.023]],pick(9,5,4),.65)
  const head=node(pole,[0,end-.662,0])
  loft(head,m.gold,[[-.065,.035],[-.041,.049],[.04,.052],[.058,.037],[.125,.022]],pick(10,6,4),.78)
  // Opposed edges run from the swept barbs to a single luminous tip.
  const surface=(u,v)=>{
    const a=u*tau, w=(1-v)*(.104+.021*sin(PI*v))
    const rib=(1-v)*.071
    return [w*sin(a),v*.566+.098+abs(cos(a))*(1-v)*.177,rib*cos(a)]
  }
  patch(head,p?m.glass:m.shell,surface,pick(12,8,4),2)
  for(const s of sides){
    const base=[s*.105,.098,0], tip=[0,.665,0]
    sweep(head,m.arc,[[...base,.004],[s*.076,.331,0,.011],[...tip,.002]],pick(7,4,3))
    if(mid){
      sweep(head,m.gold,[[0,.031,0,.023],[s*.035,.144,.01,.022],[...base,.006]])
      wire(head,m.gold,[[0,.059,0],[0,.231,.053*s],[0,.331,.037*s],[...tip]],.008)
    }
    if(mid){
      // The hooked spur projects behind the shoulder of the red blade.
      if(!p)sweep(head,m.shell,[[.039*s,.197,0,.053,.019],[s*.108,.114,0,.036,.018],[s*.167,.029,0,.003,.003]])
      wire(head,m.arc,[[0,.113,.028*s],[s*.043,.21,.057*s],[0,.344,.058*s],[0,.659,.005*s]],.006)
    }
    if(full){
      wire(head,m.trim,[[0,.085,s*.034],[s*.068,.182,s*.048],[0,.356,s*.049],[0,.608,s*.009]],.006)
      wire(head,m.glass,[[0,.149,s*.035],[s*.023,.223,s*.056],[0,.379,s*.051]],.008)
    }
  }
}
function arm(k,g,a,b,r,s,leg=false){
  const {m,p,full,mid,pick,loft,oval,hub,wire,rivet}=k
  const o=along(g,a,b), l=Math.hypot(...sub(a,b))
  oval(g,m.dark,a,[r,r*1.036,r],pick(10,6,4))
  loft(o,leg?m.cloth:m.dark,[[0,r*.88],[l*.31,r],[l*.91,r*.734],[l,r*.646]],pick(10,6,4))
  loft(o,p?m.shell:m.plate,[[.119*l,r*1.06],[.214*l,r*1.132],[.801*l,r*.887],[.847*l,r*.762]],pick(12,6,4),.772)
  if(mid){
    for(const t of [.155,.734])loft(o,m.gold,[[l*t,r*(t<.5?1.14:.95)],[l*(t+.049),r*(t<.5?1.14:.95)]],pick(10,6),.76,false,false)
    if(full){
      hub(g,offset(a,s*r*.866,0,0),mul(X,s),r*.447)
      const ridge=(u,t)=>{
        const w=(1.21-.388*t)*r
        return [w*sin(u),l*t,w*cos(u)]
      }
      for(let i=0;i<4;i++){
        const theta=i*PI*.5
        wire(o,m.old,span(7,t=>ridge(theta-.143*sin(t*PI),.191+t*.591)),r*.03)
        for(const t of [.26,.694])rivet(o,ridge(theta,t),[sin(theta),0,cos(theta)],r*.056)
      }
      loft(o,m.under,[[l*.859,r*.86],[l*.897,r*.838]],10,.78,false,false)
    }
  }
}
// Each rein is swept in a unit span, then carried between the actual
// bit and glove. A nod or a full thrust cannot detach either end.
function reins(k,seat,rider,skull,grip){
  const {body,m,full,pick,wire,oval,motion}=k
  const a=new globalThis.THREE.Vector3(), b=a.clone()
  for(const s of sides){
    const rein=joint(body,O,'Rein '+s)
    const line=t=>[s*(s===1?.261:.466)*sin(PI*t)**.81,-.176*sin(t*PI),t]
    wire(rein,m.hide,span(pick(24,10,5),line),.012)
    if(full){
      for(let j=0;j<7;j++)oval(rein,m.gold,line(.169+j*.114),[.016,.016,.022],7)
      wire(rein,m.old,span(20,t=>offset(line(t),s*.008,.008,0)),.003)
    }
    motion.push(()=>{
      a.fromArray(grip).applyQuaternion(rider.quaternion).add(rider.position).add(seat.position)
      b.set(s*.147,-.079,.491).applyQuaternion(skull.quaternion).add(skull.position).sub(a)
      rein.position.copy(a)
      rein.scale.z=b.length()
      rein.rotation.set(-Math.asin(b.y/rein.scale.z),Math.atan2(b.x,b.z),0,'YXZ')
    })
  }
}
function rider(k,skull){
  const {p,m,pick,body,mid,full,loft,oval,wire,relief,lotus,hub,rivet,motion}=k
  const seat=node(body,[0,1.805,-.147])
  const g=joint(seat,O,'Rider'), grip=[.186,.326,.501]
  oval(seat,m.cloth,[0,0,0],[.228,.167,.211],pick(13,8,5))
  loft(g,m.dark,[[0,.177,.122],[.271,.163,.114],[.509,.246,.143],[.613,.225,.135],[.671,.11,.082],[.738,.077,.063]],pick(14,8,5),.751)
  for(const s of sides){
    const hip=[s*.163,.014,0], knee=[s*.409,-.239,.248], boot=[s*.466,-.609,.109]
    arm(k,seat,hip,knee,.127,s,true)
    arm(k,seat,knee,boot,.101,s)
    const shin=frame(seat,offset(knee,0,0,.062),X,Y)
    relief(shin,m.shell,[[-.071,.077],[.064,.074],[.101,-.035],[0,-.136],[-.093,-.04]],.061,.117)
    oval(seat,m.dark,offset(boot,0,-.031,.072),[.079,.078,.162],pick(12,6,4))
    if(mid){
      wire(seat,m.gold,[offset(boot,-.076,.08,0),offset(boot,-.079,-.111,.037),offset(boot,.078,-.111,.04),offset(boot,.078,.087,0)],.016)
      wire(seat,m.hide,[[s*.346,-.018,-.072],[s*.422,-.219,.028],offset(boot,0,.082,0)],.017)
    }
  }
  if(mid)for(const s of sides) {
    const sash=frame(g,[.119*s,.147,0],[0,0,-s],Y)
    relief(sash,m.cloth,[[-.117,-.014],[.167,.013],[.216,-.163],[.14,-.254],[-.096,-.199]],.094,.097)
    const guard=frame(g,[.147*s,.461,0],[0,0,-s],Y)
    relief(guard,m.plate,[[-.057,.067],[.092,.098],[.087,-.043],[.005,-.124],[-.071,-.079]],.065,.148)
    if(full)for(let j=0;j<4;j++)rivet(guard,[j*.036-.042,.03,.072],Z,.008)
  }
  const cuirass=[[-.202,.631],[-.237,.536],[-.162,.431],[0,.345],[.162,.431],[.237,.536],[.202,.631],[0,.567]]
  for(const [y,r] of [[.096,.186],[.197,.18],[.291,.166],[.385,.188]]){
    if(!mid&&y!==.096)continue
    loft(g,y===.096?m.gold:m.plate,[[y-.056,r*1.036,r*.839],[y+.009,r,r*.83],[y+.049,r*.977,r*.742]],pick(13,7,4),.811)
    if(full)loft(g,m.gold,[[y-.051,r*1.05,r*.85],[y-.041,r*1.05,r*.85]],14,.8,false,false)
  }
  if(mid){
    loft(g,p?m.shell:m.plate,[[.533,.224,.157],[.602,.209,.149],[.668,.113,.099]],pick(15,7),.711)
    for(const s of sides){
      const curve=span(pick(13,5),u=>[s*.193*u,.582+u*.058,.189-.079*u*u])
      wire(g,m.gold,curve,.014)
      if(full){
        wire(g,m.old,curve.map(a=>offset(a,0,.019,-.014)),.009)
        wire(g,m.gold,[[.116*s,.148,.124],[s*.178,.169,.066],[s*.211,.329,.029],[s*.218,.439,-.041]],.011)
      }
    }
  }
  const breast=node(g,[0,0,.101])
  relief(breast,m.shell,cuirass,.078,.091)
  if(mid){
    lotus(breast,[0,.491,.083],.087)
    hub(g,[0,.104,.15],Z,.056,p)
  }
  for(const s of sides){
    const a=[s*.22,.563,0]
    const b=s===1?[.321,.309,.154]:p?[-.321,.342,-.157]:[-.418,.656,-.246]
    const c=s===1?grip:p?[-.461,.319,.121]:[-.482,.952,-.334]
    const limb=s===1?g:joint(g,a,'Lance arm')
    const part=s===1?g:node(limb,mul(a,-1))
    arm(k,part,a,b,.09,s)
    arm(k,part,b,c,.078,s)
    oval(part,m.black,c,[.067,.064,.075],pick(11,6,4))
    loft(part,m.shell,[[.477,.123,.16,0,s*.256],[.578,.136,.181,0,s*.261],[.654,.091,.121,0,s*.238],[.677,.032,.063,0,s*.203]],pick(13,7,5),.81)
    if(mid){
      const epaulet=frame(part,offset(a,.127*s,.012,0),[0,0,-s],Y)
      relief(epaulet,m.shell,[[-.134,-.046],[-.117,.042],[0,.088],[.117,.042],[.134,-.046],[0,-.094]],.034,.119)
      if(full)lotus(epaulet,[0,.001,.041],.058)
      loft(part,m.gold,[[.479,.129,.161,0,s*.256],[.505,.133,.171,0,s*.257]],pick(14,7),.814,false,false)
      if(full)for(let i=0;i<4;i++){
        const finger=offset(c,s*.038,.015,(i-1.5)*.029)
        oval(part,m.plate,finger,[.033,.051,.016],8,[0,0,s*.26])
        oval(part,m.gold,offset(finger,s*.026,.009,0),[.014,.019,.011],6)
      }
    }
    if(s===-1) {
      const weapon=joint(part,c,p?'Sun lance':'Hook')
      spear(k,weapon)
      motion.push(({breath,phase,move,attack})=>{
        const tilt=p?-.653*attack:1.725*attack
        limb.rotation.x=tilt
        limb.rotation.y=-.144*attack
        weapon.rotation.x=(p?-.371:-.229)+.024*cos(breath)-move*(.16+.048*sin(phase*tau))-tilt+(p?.213:.192)*attack
        weapon.rotation.y=-.025+.104*attack
      })
    }
  }
  helm(k,g)
  banner(k,g,[0,.536,-.09],p?1.541:1.818,.457,false,.78)
  if(mid)banner(k,g,[.123,.582,-.113],1.227,.224,false,2.69)
  motion.push(({phase,breath,move,attack})=>{
    g.rotation.x=.061+.019*cos(breath)+move*(.188+.061*sin(phase*tau))+.148*attack
    g.rotation.y=-.062-.122*attack
    g.position.y=move*.047*(1-cos(phase*tau))
  })
  reins(k,seat,g,skull,grip)
}
export function cavalry(k){
  const skull=mount(k)
  rider(k,skull)
}
