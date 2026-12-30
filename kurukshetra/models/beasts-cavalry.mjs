import {cuirass,limb as riderLimb,visor} from './beasts-riders.mjs'
import {torso,horseBreast} from './beasts-anatomy.mjs'
import {PI,tau,sin,cos,abs,sides,X,Y,Z,O,mul,mix,sub,offset,node,joint,frame,span,cat,crewFace} from './beasts-forge.mjs'
import {locks,barding,banner} from './beasts-textiles.mjs'
import {aperture,chasing,enamel} from './beasts-inlay.mjs'
import {complexion,soldierHead} from './faces.mjs'
import {bodySkin} from './faces-skin.mjs'

function chanfron(k){
  const {body,p,m,pick,full,mid,shell,patch,wire,oval,relief,rivet,hub,sweep,motion}=k
  const skull=joint(body,[0,2.381,1.482],'Poll')
  const rows=[[-.255,.087,.119,.016],[-.194,.184,.187,.004],[.002,.222,.252,.01],[.17,.203,.213,.038],[.341,.137,.156,.026],[.466,.12,.121,.011],[.563,.111,.093,-.001],[.616,.067,.078,-.021]]
  shell(skull,m.black,rows,pick(22,12,7),.84)
  const jaw=full?joint(skull,[0,-.109,.213],'Curb'):null
  const jawPlate=full?node(jaw,[0,.109,-.213]):skull
  shell(jawPlate,p?m.plate:m.dark,[[.323,.088,.065,-.116],[.49,.115,.105,-.093],[.58,.106,.091,-.078],[.609,.075,.051,-.066]],pick(14,6,4),.79)
  if(full){
    const lip=span(16,t=>[(2*t-1)*.099,-.091-.018*sin(t*PI),.573+.043*sin(t*PI)])
    wire(jawPlate,m.hide,lip,.015)
    wire(jawPlate,m.trim,lip.map(pt=>offset(pt,0,-.018,0)),.004)
    k.rod(skull,m.steel,[-.136,-.082,.489],[.136,-.082,.489],.014)
    motion.push(({breath,move,attack,phase,brace,recoil})=>{
      jaw.rotation.x=.018+.024*sin(1.68*breath)**4+.055*move*sin(phase*PI)**2+.074*attack-.012*brace+.113*recoil
    })
  }
  // Raised axial spine and the changing cross-section of the chamfron.
  const face=(u,v,d=0)=>{
    const [z,w,y,h]=cat([[-.171,.153,.136,.123],[-.07,.214,.195,.113],[.059,.229,.213,.081],[.18,.138,.219,.069],[.295,.145,.165,.087],[.414,.137,.114,.092],[.512,.111,.101,.066],[.568,.075,.09,.05]],v)
    const s=2*u-1
    return [s*w,y+h*(1-abs(s)**1.42)+d,z-(1-v)*abs(s)*.073+abs(s)*v*.024]
  }
  const nx=pick(16,6,4)
  const bridge=patch(skull,p?m.shell:m.plate,face,nx,pick(24,8,5),true)
  enamel(bridge,nx+1,(u,v)=>.582+.286*sin(PI*u)+.181*sin(PI*v)-.113*cos(tau*4*u))
  if(mid)for(const u of [0,.5,1])wire(skull,u===.5?m.under:m.gold,span(16,v=>face(u,v,.003)),u===.5?.004:.008)
  const crown=(u,v,d=0)=>{
    const a=2*u-1
    return [a*(.177+.05*v),.307+.057*sin(v*PI)-.093*abs(a)+d,-.183+.443*v-.166*v*abs(a)]
  }
  const casque=patch(skull,p?m.plate:m.shell,crown,pick(16,4,2),pick(10,4,2),true)
  enamel(casque,pick(17,5,3),(u,v)=>.72+.27*sin(PI*u)+.117*sin(PI*v))
  if(!p)chasing(k,casque,17)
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
    relief(mask,full?m.dark:m.glass,mirrored(.89),.029)
    if(!full)relief(mask,m.light,mirrored(.68),.033)
    if(full){
      aperture(k,mask,s,false)
      wire(mask,m.trim,[[.104*s,.057,.033],[-.011*s,.058,.033],[-.121*s,-.002,.027]],.007)
      wire(mask,m.old,[[-.113*s,-.051,.024],[.046*s,-.021,.022],[.098*s,.001,.024]],.005)
    }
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
        const rim=span(18,t=>[s*(.001+.028*cos(t*tau)+.006*sin(t*tau)),.045*sin(t*tau),.025])
        const valve=joint(nostril,O,'Snout valve')
        wire(valve,m.under,rim,.006)
        wire(valve,m.trim,rim.map(pt=>offset(pt,-s*.002,.002,.005)),.0018)
        for(let j=0;j<4;j++)wire(valve,m.dark,[[s*-.017,.022-.013*j,.025],[s*.016,.018-.013*j,.025]],.002)
        motion.push(({breath,phase,move,brace,attack})=>{
          valve.scale.x=1+.087*cos(breath*2.13)+.087*move*sin(phase*tau)+.21*attack
          valve.rotation.y=-s*(.084*brace+.159*attack+.042*sin(breath))
        })
        const curb=span(24,t=>[s*.158,-.103+.047*sin(t*tau),.473+.052*cos(t*tau)])
        wire(skull,m.old,curb,.012)
        wire(skull,m.trim,curb.map(pt=>offset(pt,s*.009,0,0)),.003)
        wire(skull,m.trim,span(10,t=>[s*(.225-.089*t),-.019-.076*t,.082+.354*t]),.004)
        sweep(skull,m.hide,[[s*.188,.11,-.216,.022],[s*.245,-.012,-.084,.029],[s*.243,-.149,.038,.025],[s*.187,-.2,.148,.014]])
        for(let j=0;j<4;j++)wire(cheek,m.gold,[[s*(-.15+.041*j),.002+.023*j,.07],[s*(-.101+.041*j),.033+.023*j,.072]],.005)
      }
    }
    const base=[s*.135,.135,-.087]
    const pivot=full?joint(skull,base,'Pinna'):null
    const ear=full?node(pivot,mul(base,-1)):skull
    sweep(ear,m.dark,[[s*.131,.117,-.074,.067,.065],[s*.157,.221,-.096,.072,.064],[s*.193,.328,-.146,.049,.037],[s*.202,.425,-.184,.004,.004]],pick(10,6,4),X,true)
    if(mid) {
      wire(ear,p?m.gold:m.steel,[[s*.115,.205,-.055],[s*.155,.282,-.089],[s*.202,.425,-.184]],.008)
      sweep(ear,m.under,[[s*.151,.214,-.033,.019,.012],[s*.172,.299,-.085,.033,.013],[s*.201,.41,-.17,.002,.002]])
      if(full){
        wire(ear,m.old,[[s*.185,.204,-.041],[s*.207,.292,-.086],[s*.202,.425,-.184]],.006)
        wire(ear,m.light,[[s*.163,.243,-.046],[s*.171,.295,-.07],[s*.185,.34,-.107]],.003)
        motion.push(({breath,attack,move,phase,recoil,brace})=>{
          const flick=(.5+.5*cos(breath*1.66+2*s))**19
          pivot.rotation.x=-.28*flick-.067*move*sin(tau*phase+.11*s)-.3*attack-.35*recoil+.27*brace
          pivot.rotation.z=s*(.085*sin(breath+.61*s)-.151*flick)
          pivot.rotation.y=s*(.069*cos(.81*breath)+.35*flick)
        })
      }
    }
    if(!p){
      const shard=(u,v,d=0)=>{
        const t=.014+.934*u
        return [s*t*.188,.212+.048*v+.071*(1-t)+d,.333-.166*t-.052*v]
      }
      patch(skull,m.dark,shard,pick(9,4,2),2,s>0)
      patch(skull,m.light,(u,v)=>shard(u,.158+.626*v,.005),pick(9,4,2),1,s>0)
      if(mid){
        wire(skull,m.old,span(9,u=>shard(u,0,.005)),.007)
        wire(skull,m.glass,span(9,u=>shard(u,.371,.008)),.009)
      }
    }
    if(p&&mid)sweep(skull,m.gold,[[s*.013,.307,.048,.018],[s*.056,.367,-.038,.019],[s*.084,.425,-.144,.003]])
  }
  if(full){
    for(const dir of sides) {
      wire(skull,m.gold,span(9,t=>face(.5+dir*.367,.431+t*.557,.004)),.004)
      wire(skull,m.gold,span(9,t=>face(.5+dir*(.193*abs(sin(t*PI))),.626+t*.341,.004)),.003)
      wire(skull,m.old,span(12,t=>crown(.5+dir*.308+.041*sin(PI*t*3),t,.004)),.005)
      for(let j=0;j<3;j++)wire(skull,p?m.gold:m.old,span(10,t=>face(.5+dir*(.012+.256*t),.462+.054*j-.09*t*t,.004)),.004)
      const tiara=span(18,t=>crown(.5+dir*(.099+.182*sin(PI*t)),.09+.71*t,.011))
      sweep(skull,m.gold,tiara.map((pt,j)=>[...pt,.004+.009*sin(j*PI/18)]))
      wire(skull,m.trim,tiara.map(pt=>offset(pt,0,.009,0)),.003)
      for(const t of [.13,.34,.55,.76])rivet(skull,crown(.5+dir*.435,t,.012),Y,.01)
    }
  }
  motion.push(({breath,phase,move,attack,style,brace,recoil})=>{
    const glance=(style===1?-.181:style===2?.108:style===3?.042:0)*(1-attack)*(1-.64*move)
    skull.rotation.x=.722+.029*sin(breath)+.077*move*sin(phase*tau+.541)-.061*attack-.124*brace-.138*recoil
    skull.rotation.y=.045*cos(.64*breath)+glance+.067*recoil
    skull.rotation.z=-.29*glance+.021*move*sin(phase*tau)-.089*recoil
  })
  return skull
}

function mount(k) {
  const {p,m,body,mid,full,pick,loft,patch,wire,oval,rivet,hub,relief}=k
  const flank=torso(k,false)
  const crest=joint(body,[0,1.55,.739],'Withers')
  const throat=node(crest,[0,-1.55,-.739])
  const neck=[[1.421,.337,.37,.782],[1.634,.337,.389,.787],[1.864,.288,.39,.862],
    [2.103,.241,.372,.965],[2.298,.198,.322,1.106],[2.444,.183,.288,1.312],[2.534,.161,.194,1.425]]
  const scale=(u,v,d=0)=>{
    const a=tau*(u-.5),c=cos(a),t=sin(a)
    const [y,w,h,z]=cat(neck,v)
    const ridge=.017*sin(PI*v)*cos(5*a-1.8*v)
    return [(w+d+ridge)*t,y-(.087+.094*v)*t*t-(.039+.064*v)*c,z+(h+d)*c]
  }
  const n=pick(24,11,7)
  k.skin(throat,m.dark,span(pick(22,9,6),t=>span(n-1,(_,i)=>scale(i/n,t))),{cap:true})
  const segments=pick(7,5,3)
  for(let i=0;i<segments;i++){
    const cuff=(u,v,d=0)=>scale(u,(i+.056+.94*v)/segments,.028*(1-v)+.029+d)
    // Expose the throat between paired neck lames. The edges tuck into
    // one another as they climb from the shoulder toward the bit.
    if(full){
      for(const s of sides){
        const plate=(u,v,d=0)=>cuff(.5+s*(.047+.453*u-.008*sin(PI*v)),v*.86+.067*cos(u*6.4)+.06,d)
        patch(throat,p?m.shell:m.plate,plate,16,4,s<0)
        patch(throat,m.under,(u,v)=>plate(u,v*.094,.003),16,1,s<0)
        wire(throat,m.gold,span(16,u=>plate(u,.104,.006)),.006)
        wire(throat,m.old,span(6,v=>plate(0,v,.005)),.007)
        for(const u of [.031,.331,.565]){
          const a=s*(.047+.453*u)*tau
          rivet(throat,plate(u,.283,.005),[sin(a),0,cos(a)],.011,m.old)
        }
        const edge=span(16,t=>plate(.155+.038*sin(t*tau),.467+.257*cos(t*tau),.004))
        wire(throat,m.old,edge,.004,4)
        patch(throat,m.gold,(u,v)=>plate(.155+(u-.5)*.051*sin(PI*v),.262+.413*v,.007),2,6,s<0)
      }
    }else{
      patch(throat,p?m.shell:m.plate,cuff,pick(24,12,6),mid?2:1)
      if(mid)patch(throat,m.under,(u,v)=>cuff(u,v*.111,.004),pick(24,12),1)
    }
  }
  if(full)for(const s of sides){
    const tendon=span(21,t=>scale(.5+s*.029,.133+t*.717,.023))
    wire(throat,m.steel,tendon,.023,7)
    wire(throat,m.old,tendon.map(pt=>offset(pt,s*.009,0,.015)),.009)
    for(let j=0;j<9;j++){
      const t=.206+j*.071
      k.rod(throat,m.dark,scale(.5+s*.029,t,.023),scale(.5+s*.029,t+.019,.023),.026,.029,7,true)
    }
    const collar=span(22,t=>scale(.5+s*(.196-.059*sin(PI*t)+.099*t),.109+.727*t,.065))
    wire(throat,m.hide,collar,.025,7)
    wire(throat,m.gold,collar.map(pt=>offset(pt,.018*s,0,.016)),.004)
    wire(throat,m.old,collar.map(pt=>offset(pt,.019*s,0,-.017)),.004)
    for(const j of [5,13,21]){
      const o=collar[j]
      k.disk(throat,m.dark,o,mul(X,s),.039,.057,10)
      k.disk(throat,m.gold,offset(o,s*.034,0,0),mul(X,s),.031,.009,9,.026)
      rivet(throat,offset(o,s*.04,0,0),mul(X,s),.011,m.trim)
    }
  }
  horseBreast(k)
  for(const s of sides){
    const outward=mul(X,s)
    // The lower scapula seats the upper arm. Its fluted outer lames
    // continue under the edge of the peytral as the leg folds back.
    const scapula=k.scapula[s]??body
    const seat=(u,v,d=0)=>{
      const a=(u-.603)*4.28
      const r=.211+.029*v+.063*sin(PI*v)+d
      return [s*(.25+r*cos(a)),.954+.493*v-.088*cos(a)+.048*cos(3*a)*(1-v),
        .759+(.281+.061*v+d)*sin(a)]
    }
    k.patch(scapula,m.dark,seat,pick(19,9,5),pick(9,3,2),s===1)
    if(mid)for(let i=0;i<2;i++){
      const rail=(u,v)=>seat(u,.11+.32*i+v*.33+.036*cos(5.3*PI*u),.041-.038*v+.006*cos(11*PI*u))
      patch(scapula,i===0?m.plate:p?m.shell:m.dark,rail,pick(19,8),pick(4,2),s===1)
      wire(scapula,m.old,span(pick(19,9),u=>rail(u,0)),.011)
      if(full){
        wire(scapula,m.gold,span(20,u=>rail(u,.084)),.004)
        for(const t of [.414,.666,.817]){
          const engraving=span(10,v=>rail(t+.048*sin(t*PI)*sin(tau*v),.462+.287*cos(tau*v)))
          wire(scapula,p?m.old:m.gold,engraving,.003)
        }
      }
      if(full)for(const t of [.23,.396,.575,.73,.881]){
        rivet(scapula,rail(t,.266),[s*cos(4.28*(t-.603)),0,sin(4.28*(t-.603))],.012)
      }
    }
    const shoulder=(u,v,d=0)=>{
      const a=(u-.482)*PI*1.24
      const c=cos(a),t=sin(a),flute=.009*cos(11*a)
      const r=.282+.026*c+d+.041*(1-v)+.034*sin(PI*v)+flute
      return [s*(.202+r*c),1.167+.468*v+.129*t*t-.045*cos(4*a)*(1-v)-.032*v*v*c,
        .683+.068*v+(.419+.033*sin(PI*v)+d)*t]
    }
    const guard=patch(body,m.shell,shoulder,pick(30,9,5),pick(10,3,2),s===1)
    enamel(guard,pick(31,10,6),(u,v)=>.666+.228*sin(PI*v)+.117*sin(PI*u))
    chasing(k,guard,31)
    const mantle=(u,v,d=0)=>{
      const a=(u-.482)*PI*1.24
      const foot=shoulder(u,.748+.252*v,d+.037*(1-v))
      const top=[.31*s*cos(a),1.757-.077*abs(sin(a)),.718+.331*sin(a)]
      return mix(foot,top,v**2)
    }
    const mantlePlate=patch(body,p?m.shell:m.plate,mantle,pick(24,10,5),pick(9,4,2),s===1)
    enamel(mantlePlate,pick(25,11,6),(u,v)=>.743+.231*sin(PI*v)+.077*cos(3*PI*u))
    wire(body,m.old,span(pick(20,10,5),u=>mantle(u,0)),.015)
    if(mid){
      patch(body,m.gold,(u,v)=>shoulder(u,.669+.177*v,.009),pick(18,9),2,s===1)
      for(const v of [0,.684,.854])wire(body,v?m.trim:m.under,span(pick(18,9),u=>shoulder(u,v,.01)),.013)
      wire(body,m.gold,[[s*.521,1.49,.909],[s*.458,1.506,1.023],[s*.214,1.467,1.129],[0,1.395,1.152]],.036)
      hub(body,[s*.571,1.295,.706],outward,.083,p)
      if(full){
        for(let j=0;j<5;j++){
          const q=.095+j*.187
          const arch=span(12,t=>shoulder(q+.161*t,.492+.112*sin(t*PI),.013))
          wire(body,m.old,arch,.007)
          wire(body,m.gold,arch.map(pt=>offset(pt,s*.005,.01,0)),.004)
        }
        for(let j=0;j<9;j++){
          const t=.082+j*.102
          const studs=span(11,v=>mantle(t+.032*cos(tau*v),.273+.122*sin(tau*v),.011))
          wire(body,p?m.gold:m.old,studs,.009)
        }
        for(const t of [.283,.67])wire(body,m.gold,span(9,u=>mantle(t,.784*u,.007)),.009)
        for(const dir of sides){
          const u=.485+.181*dir
          const curl=span(17,t=>shoulder(u+.056*dir*sin(t*tau),.278+.206*cos(t*tau),.006))
          wire(body,m.old,curl,.005)
          for(const f of sides)patch(body,m.gold,(x,y)=>shoulder(u+f*(.053*sin(PI*y)*(.24+x*.661)),.068+.427*y,.013),2,7,s===1)
          rivet(body,shoulder(u,.28,.011),outward,.019)
        }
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
  locks(k,throat,[0,2.494,1.355],[[0,0,0,.96],[0,.135,-.172,1.2],[.053,.091,-.431,1.24],[.123,-.168,-.681,1.01],[.149,-.291,-.798,.75]],.117,33,1.84)
  if(mid)locks(k,throat,[0,2.256,1.036],[[0,0,0,.87],[0,.062,-.188,1.21],[-.119,-.071,-.39,.99],[-.213,-.336,-.661,.82]],.098,18,1.42)
  const skull=chanfron(k)
  k.motion.push(({phase,breath,move,attack,brace,recoil})=>{
    const beat=phase*tau
    crest.rotation.x=.021*sin(breath-.49)+move*(.126+.119*sin(beat-.74))+.153*attack-.137*brace-.091*recoil
    crest.rotation.y=.019*cos(breath*.67)-.026*move*sin(beat)
    crest.rotation.z=.011*sin(breath*.88)-.024*recoil
    // The poll stays a sibling of the crest. Rein endpoints use both
    // glove and bit in the common frame of the barrel.
    skull.position.set(0,.831,.743).applyQuaternion(crest.quaternion).add(crest.position)
    skull.quaternion.premultiply(crest.quaternion)
  })
  return skull
}

function helm(k,g){
  const {pick,mid,full,p,m,loft,wire,oval,sweep,relief,rivet}=k
  const h=joint(g,[0,.814,.055],'Lancer helm')
  const id=p?'P04':'K04'
  const face=soldierHead(id,pick(2,1,0))
  visor(k,h)
  h.userData.rankRole='head'
  face.scale.setScalar(.292)
  face.position.set(0,-.116,.009)
  h.add(face)
  k.root.userData.sockets={head:face}
  const neck=bodySkin(id,complexion(id),full)
  loft(g,neck,[[.607,.123,.101,.039],[.638,.088,.082,.036],[.686,.069,.063,.047],
    [.702,.064,.057,.045],[.732,.067,.064,.044],[.763,.063,.061,.036],[.791,.042,.043,.027]],pick(25,9,6))
  if(mid){
    loft(g,m.old,[[.637,.141,.118],[.658,.129,.107,.012],[.675,.095,.083,.022]],pick(22,8))
    loft(g,m.gold,[[.662,.12,.103,.016],[.673,.113,.095,.019],[.682,.094,.084,.022]],pick(22,8))
  }
  if(full){
    const clasp=node(g,[0,.651,.122],[-.214,0,0])
    k.hub(clasp,[0,0,0],Z,.029,p)
    for(const s of sides){
      wire(g,m.trim,[[s*.004,.637,.132],[s*.091,.648,.115],[s*.133,.651,.068]],.004)
      for(let i=0;i<4;i++){
        const a=(i+.77)*.227
        rivet(g,[s*.117*sin(a),.657,.115*cos(a)+.012],Z,.006)
      }
    }
  }
  loft(h,m.black,[[-.119,.065,.039,-.048],[-.079,.091,.075,-.049],[.013,.108,.088,-.047],[.09,.117,.115,-.025]],pick(16,8,6),.806)
  loft(h,m.shell,[[.063,.131,.168],[.074,.152,.18],[.121,.132,.151],[.181,.071,.088],[.186,.031,.038]],pick(18,9,6),.837)
  for(const s of sides) {
    const side=frame(h,[s*.085,0,0],[0,0,-s],Y)
    relief(side,m.plate,[[.112*s,.046],[-.119*s,.042],[-.119*s,-.041],[-.014*s,-.113],[.124*s,-.045]],.032,.092)
    if(full){
      k.hub(side,[.036*s,-.016,.041],Z,.034,p)
      wire(side,m.gold,[[s*-.091,-.054,.036],[s*-.014,-.092,.036],[.092*s,-.046,.036]],.005)
      const strap=span(15,u=>cat([[s*.099,-.033,.052],[s*.074,-.076,.065],[s*.048,-.108,.069],[s*.024,-.115,.072],[0,-.116,.073]],u))
      sweep(h,m.hide,strap.map(pt=>[...pt,.006,.008]),7,Z,true)
      wire(h,m.old,strap.map(pt=>offset(pt,s*.002,0,.006)),.0016)
      const crest=frame(h,[.102*s,.11,.066],[0,0,-s],Y)
      for(let j=0;j<3;j++)sweep(crest,p?m.plate:m.shell,[
        [-.049*s,-.031,.031,.011,.024],[.057*s,.01+j*.027,.017,.019,.022],[(.194-.026*j)*s,.047+j*.036,.002,.001,.001]
      ],6)
    }
    const points=[[0,.079,.164],[s*.081,.085,.151],[s*.156,.047,.069],[s*.137,.03,-.034]]
    sweep(h,m.gold,points.map((pt,i)=>[...pt,i===3?.008:.019]),pick(7,4,3))
    sweep(h,m.glass,[[0,.061,.164,.003],[s*.088,.055,.151,.004],[s*.137,.039,.086,.003]],pick(8,4,3))
    if(mid){
      wire(h,m.black,[[.128*s,.038,.088],[s*.097,-.017,.089],[s*.082,-.073,.064],[s*.052,-.104,.064]],.009)
      if(full){
        // Padded temple lining bridges the gap from skin to hard shell.
        sweep(h,m.hide,[[s*.109,.051,.077,.023,.037],[s*.095,.023,.067,.02,.034],
          [s*.086,-.027,.053,.021,.036],[s*.076,-.066,.038,.02,.031],[s*.05,-.092,.017,.019,.026]],9,X,true)
        wire(h,m.old,span(14,t=>cat([[s*.099,.035,.093],[s*.093,-.015,.093],
          [s*.084,-.061,.078],[s*.061,-.093,.061],[s*.042,-.105,.067]],t)),.003)
        for(let i=0;i<4;i++)rivet(h,[s*(.099-.003*i),.012-.017*i,.096-i*.002],Z,.003)
      }
      sweep(h,p?m.shell:m.dark,[[s*.129,.066,.027,.037],[s*.132,.134,-.083,.037],[s*.113,.183,-.229,.003]])
      if(full) for(let i=0;i<4;i++)rivet(side,[s*(i*.049-.071),.021,.035],Z,.007)
    }
  }
  if(mid){
    sweep(h,m.gold,[[0,.075,.17,.019],[0,.146,.129,.024],[0,.19,0,.023],[0,.181,-.072,.014]])
    oval(h,m.light,[0,.089,.167],[.014,.019,.008],pick(9,5))
    loft(h,m.gold,[[.171,.052,.052,-.018],[.193,.056,.056,-.018],[.217,.037,.042,-.018]],pick(12,6))
    if(full){
      const brow=node(h,[0,.084,.169],[-.471,0,0])
      relief(brow,p?m.cloth:m.shell,[[0,-.016],[.018,.018],[0,.081],[-.018,.018]],.014,.187)
      oval(brow,m.light,[0,.017,.017],[.009,.012,.005],8)
      for(const s of sides){
        const cheek=frame(h,[.101*s,-.016,.079],[.577,0,-.817*s],Y)
        relief(cheek,m.shell,[[s*-.032,.043],[s*.051,.053],[s*.064,-.036],[s*-.019,-.085],[s*-.031,-.046]],.014,.139)
        for(let j=0;j<3;j++){
          const y=-j*.015,x=(-.024+j*.006)*s
          wire(cheek,m.pit,[[x,y-.014,.017],[.039*s,y+.003,.017]],.004)
          wire(cheek,m.gold,[[x,y-.021,.017],[.039*s,y-.003,.017]],.0022)
        }
        wire(cheek,m.trim,[[.054*s,.031,.021],[.059*s,-.035,.022],[-.014*s,-.073,.021]],.003)
        // Fitted brows and overlapping lamellae turn down to the neck.
        wire(h,m.old,[[s*.022,.062,.163],[s*.088,.058,.153],[s*.137,.037,.097]],.004)
        const stud=span(15,t=>[s*(.005+.121*t),.083-.028*t*t,.178-.051*t*t])
        wire(h,m.trim,stud,.0024)
        for(let j=0;j<3;j++){
          const neck=frame(h,[s*(.079+j*.009),-.041-j*.026,-.108],[.82,0,s*.57],Y)
          relief(neck,j===1?m.dark:m.plate,[[-.05,-.034],[-.056,.007],[.065,.011],[.055,-.028],[0,-.041]],.017,.117)
        }
        for(let i=0;i<5;i++){
          const t=i/4
          const at=[s*(.028+.098*t),.118-.031*t+.008*sin(PI*t),.148-.069*t*t]
          rivet(h,at,[s*t,.673,1-t*t],.006)
        }
        sweep(h,m.old,[[s*.049,.09,.159,.006],[s*.079,.14,.103,.008],[s*.064,.178,.013,.006],[s*.049,.166,-.061,.003]],6)
        sweep(h,m.trim,[[s*.049,.09,.166,.002],[s*.079,.14,.112,.003],[s*.064,.185,.014,.003],[s*.049,.173,-.061,.001]],5)
      }
    }
  }
  const plume=locks(k,h,[0,.185,-.021],[[0,0,0,1],[0,.079,-.116,1.37],[.017,.059,-.232,1.1],[.026,-.066,-.391,1],[.031,-.073,-.579,.64]],p?.044:.056,16,1.25)
  plume.userData.rankRole='plume'
  const watchFace=crewFace(face,p?.117:.562)
  k.motion.push(sample=>{
    const {breath,move,phase,attack,style,brace,recoil}=sample
    const gaze=.213*sin(.91*breath)**7*(1-attack), ride=move*sin(phase*tau-.772)
    const watch=(style===1?-.30:style===2?.25:style===3?-.13:0)*(1-attack)*(1-.37*move)
    h.rotation.y=watch+(p?.077:.063)+.061*sin(.71*breath)+gaze+.113*attack
    h.rotation.x=.032-.239*move-.241*attack-.034*ride+.031*sin(1.316*breath)+.049*brace-.129*recoil
    h.rotation.z=.028*sin(1.448*breath)+.038*ride-.067*recoil
    plume.rotation.x+=.062*sin(1.763*breath)+.088*ride+.127*attack
    watchFace(sample,.136*sin(.91*breath+.44)**5*(1-attack)+.21*watch,ride)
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
  if(full){
    rod(pole,m.hide,[0,-.126,0],[0,.139,0],.029,.029,10)
    wire(pole,m.old,span(102,t=>[.029*sin(t*6*tau),-.128+.269*t,.029*cos(t*6*tau)]),.004,5)
    for(const y of [-.122,.133])k.disk(pole,m.gold,[0,y,0],Y,.032,.016,12)
    for(const s of sides){
      for(const t of [.299,1.08]){
        wire(pole,p?m.steel:m.old,span(64,v=>[s*.022*cos(v*tau*2),t+.641*v,s*.022*sin(v*tau*2)]),.002,4)
      }
      const butt=node(pole,[0,start-.043,0],[0,s*.68,0])
      k.relief(butt,m.plate,[[0,-.118],[.035,.019],[0,.076],[-.035,.019]],.022,.124)
    }
  }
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
      const collar=node(head,[0,.051,s*.031],[0,s<0?PI:0,0])
      k.relief(collar,m.plate,[[0,-.072],[.041,.022],[0,.136],[-.041,.022]],.028,.148)
      k.oval(collar,m.light,[0,.023,.03],[.011,.023,.009],8)
      for(const t of sides){
        wire(collar,m.trim,[[0,.024,.023],[t*.066,.073,.006],[t*.041,.147,.019],[0,.228,.041]],.006)
        sweep(collar,m.gold,[[t*.043,.014,-.023,.012],[t*.093,.064,-.021,.009],[t*.082,.127,-.019,.001]],6)
      }
      for(let j=0;j<4;j++){
        const v=.144+.039*j
        wire(head,m.old,[[s*(.088-.009*j),v,.008],[s*(.058-.008*j),v+.067,.041],[0,v+.108,.064]],.003)
      }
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
    motion.push(({move,phase,attack,brace})=>{
      a.copy(grip).applyQuaternion(rider.quaternion).add(rider.position).add(seat.position)
      b.set(s*.147,-.079,.491).applyQuaternion(skull.quaternion).add(skull.position).sub(a)
      rein.position.copy(a)
      const pull=.56*attack+.37*brace+.11*move*cos(phase*tau-.82)
      rein.scale.set(1-.097*pull,1-.82*pull,b.length())
      rein.rotation.set(-Math.asin(b.y/rein.scale.z),Math.atan2(b.x,b.z),0,'YXZ')
    })
  }
}
function rider(k,skull){
  const {p,m,pick,body,mid,full,loft,oval,wire,relief,lotus,rivet,motion}=k
  // The lance hand rotates about the haft. The other closes around the
  // origin of the two reins, so the straps emerge between the fingers.
  function glove(base,s){
    const hand=node(base,O,[0,0,s<0?.081:.29])
    oval(hand,m.hide,[s*.042,.008,-.011],[.026,.051,.064],13)
    k.sweep(hand,m.hide,[[s*.043,.031,-.054,.026],[s*.026,.046,-.018,.023],[-s*.006,.044,.021,.018]],8,Z,true)
    for(let i=0;i<4;i++){
      const z=(i-1.5)*.029, y=1-.072*abs(i-1.4)
      const finger=node(hand,[0,0,z],[0,0,s*(.21-i*.074)])
      finger.scale.set(1,y,1)
      k.sweep(finger,m.hide,[[s*.046,-.011,0,.019],[s*.039,-.034,0,.017],[s*.018,-.052,0,.016],[-s*.017,-.049,0,.015],[-s*.035,-.028,0,.014],[-s*.037,.004,0,.012]],8,Z,true)
      k.sweep(finger,m.plate,[[s*.046,.022,0,.016],[s*.058,.003,0,.017],[s*.059,-.015,0,.018],[s*.052,-.031,0,.017],[s*.043,-.044,0,.016],[s*.029,-.051,0,.014]],9,Z,true)
      k.sweep(finger,m.dark,[[-s*.02,-.047,0,.015],[-s*.039,-.027,0,.015],[-s*.039,-.004,0,.012]],7,Z,true)
      wire(finger,m.old,span(5,t=>[s*(.059+.017*sin(PI*t)),-.018+.008*sin(PI*t),.015*cos(PI*t)]),.0022)
      k.sweep(finger,m.gold,[[s*.028,-.05,0,.016],[s*.009,-.055,0,.016],[-s*.014,-.054,0,.013]],7,Z,true)
      rivet(finger,[s*.073,-.012,0],mul(X,s),.009)
      wire(finger,m.old,[[s*.061,-.02,.009],[s*.049,-.048,.01],[s*.03,-.055,.006]],.002)
    }
    k.sweep(hand,m.plate,[[s*.023,.038,-.041,.027],[0,.056,-.039,.026],[-s*.036,.039,-.026,.024],[-s*.049,.014,.006,.021],[-s*.046,.002,.029,.013]],9,Z,true)
    k.sweep(hand,m.old,[[-s*.028,.05,-.028,.022],[-s*.042,.036,-.016,.023]],8,Z)
    wire(hand,m.trim,[[-s*.046,.043,-.023],[-s*.067,.025,-.002],[-s*.066,.006,.023]],.004)
    const back=frame(hand,[s*.061,.021,-.008],[0,0,-s],Y)
    relief(back,p?m.shell:m.dark,[[-.054,.029],[.041,.028],[.051,-.017],[0,-.031],[-.053,-.018]],.012,.143)
    rivet(back,[0,0,.015],Z,.009)
    for(const j of sides)wire(back,m.gold,[[.04*j,.016,.013],[.018*j,.006,.014],[.029*j,-.013,.013]],.0025)
    if(s===1){
      // Paired leathers pass through the same closed fist. The free
      // ends fall back over the saddle and are buckled below the palm.
      for(const d of sides){
        const tail=span(13,t=>cat([[d*.011,-.004,.044,.014],[d*.008,0,-.061,.013],[d*.018,-.026,-.128,.013],
          [d*.021,-.113,-.149,.013],[d*.015,-.194,-.145,.009],[d*.009,-.213,-.111,.003]],t))
        k.sweep(hand,m.hide,tail,6)
        wire(hand,m.old,tail.map(([x,y,z])=>[x+d*.011,y,z]),.002)
      }
      loft(hand,m.old,[[-.141,.036,.017,-.146],[-.119,.037,.019,-.146]],10,.571)
    }
  }
  const seat=node(body,[0,1.805,-.147])
  const g=joint(seat,O,'Rider'), grip=[.186,.326,.501]
  const T=globalThis.THREE,grasp=new T.Vector3(...grip)
  g.userData.rankRole='chest'
  // The seat stays down in the saddle while the belt rises with the
  // stirrup stroke. Folds radiate out from under the front of the belt.
  if(full){
    const folds=(u,v)=>{
      const a=(u-.5)*tau,c=cos(a),d=sin(a)
      const q=.009*sin(a*9+v*4)+.006*cos(a*13-v*2.9)
      const w=.201+.026*sin(PI*v)-.047*v*v+q
      return [w*d,-.087+.224*v-.016*c,w*.848*c-.015+.029*(1-v)]
    }
    const cushion=k.patch(seat,m.cloth,folds,51,8)
    enamel(cushion,52,(u,v)=>.621+.161*sin(PI*v)+.21*sin(9*tau*(u-.5)+v*4)+.105*cos(13*tau*u-v*2.9))
    wire(seat,m.gold,span(49,u=>folds(u,.394)),.005)
    wire(seat,m.old,span(49,u=>folds(u,.359)),.003)
    for(const f of sides){
      const edge=(u,v)=>{
        const a=(u-.5)*PI
        return [.284*sin(a),-.123+(.157-.051*f)*v-.112*sin(a)**2,
          f*(.281+.074*cos(a)-.048*v+.021*sin(PI*v))+.011]
      }
      const bolster=k.patch(seat,m.hide,edge,23,6,f<0)
      enamel(bolster,24,(u,v)=>.391+.597*v+.088*cos(u*17))
      wire(seat,m.old,span(23,u=>edge(u,1)),.012)
      wire(seat,m.gold,span(23,u=>offset(edge(u,1),0,.002,f*.009)),.004)
      for(let j=0;j<11;j++)rivet(seat,edge(.082+.0837*j,.774),mul(Z,f),.008)
    }
  }else oval(seat,m.cloth,O,[.223,.156,.19],pick(13,8,5))
  cuirass(k,g)
  for(const s of sides){
    const hip=[s*.163,.014,0], knee=[s*.409,-.239,.248], boot=[s*.466,-.609,.109]
    riderLimb(k,seat,hip,knee,.127,s,'thigh')
    riderLimb(k,seat,knee,boot,.101,s,'shin')
    const shin=frame(seat,offset(knee,0,0,.062),X,Y)
    relief(shin,m.shell,[[-.071,.077],[.064,.074],[.101,-.035],[0,-.136],[-.093,-.04]],.061,.117)
    oval(seat,m.dark,offset(boot,0,-.031,.072),[.079,.078,.162],pick(12,6,4))
    if(mid){
      wire(seat,m.gold,[offset(boot,-.076,.08,0),offset(boot,-.079,-.111,.037),offset(boot,.078,-.111,.04),offset(boot,.078,.087,0)],.016)
      if(!full)wire(seat,m.hide,[[s*.346,-.018,-.072],[s*.422,-.219,.028],offset(boot,0,.082,0)],.017)
      if(full){
        wire(shin,m.old,[[-.06,.054,.063],[-.052,-.023,.064],[0,-.094,.064],[.056,-.027,.064],[.049,.053,.064]],.005)
        for(const v of sides)rivet(shin,[v*.061,-.029,.067],Z,.011)
        k.sweep(shin,m.trim,[[0,-.123,.066,.004],[0,-.024,.062,.018],[0,.078,.062,.009]],6)
        const stirrup=span(10,u=>cat([[s*.286,.014,-.061],[s*.392,-.167,-.024],[s*.453,-.39,.014],offset(boot,0,.083,0)],u))
        k.sweep(seat,m.hide,stirrup.map(pt=>[...pt,.024,.014]),8,Z,true)
        for(const side of sides)wire(seat,m.old,stirrup.map(pt=>offset(pt,s*.012,0,side*.017)),.0024)
        const buckle=frame(seat,offset(stirrup[6],s*.021,0,0),[0,0,-s],Y)
        wire(buckle,m.gold,[[-.031,.023,0],[.031,.023,0],[.031,-.023,0],[-.031,-.023,0],[-.031,.023,0]],.006)
        rivet(buckle,O,Z,.007)
        const shoe=node(seat,boot)
        loft(shoe,m.hide,[[-.117,.071,.149,.062],[-.108,.076,.161,.066],[-.081,.082,.154,.062]],11,.611)
        for(let i=0;i<3;i++){
          const t=i*.033
          k.shell(shoe,p?m.plate:m.shell,[[.066+t,.081-.12*t,.096-.241*t,-.031],[.113+t,.077-.106*t,.082-.191*t,-.033],[.127+t,.067-.133*t,.071-.142*t,-.036]],10,.787)
          wire(shoe,m.gold,span(8,u=>[(.077-.106*t)*cos(PI*u),-.027+(.084-.177*t)*sin(PI*u),.113+t]),.004)
        }
        const flank=frame(seat,[s*.433,-.206,.178],[0,0,-s],Y)
        relief(flank,p?m.shell:m.dark,[[-.08,.062],[.056,.105],[.093,.036],[.043,-.068],[-.07,-.102]],.038,.111)
        k.disk(flank,m.gold,[0,.015,.039],Z,.032,.011,8)
        k.disk(flank,m.cloth,[0,.015,.045],Z,.024,.009,8)
      }
    }
  }
  for(const s of sides){
    const a=[s*.22,.563,0]
    const b=s===1?[.321,.309,.154]:p?[-.321,.342,-.157]:[-.418,.656,-.246]
    const c=s===1?grip:p?[-.461,.319,.121]:[-.482,.952,-.334]
    const limb=s===1?g:joint(g,a,'Lance arm')
    const part=s===1?g:node(limb,mul(a,-1))
    const hinge=joint(part,b,s===1?'Rein elbow':'Lance elbow')
    const fore=node(hinge,mul(b,-1))
    riderLimb(k,part,a,b,.086,s,'arm')
    riderLimb(k,fore,b,c,.076,s,'forearm')
    if(!full)oval(fore,m.black,c,[.067,.064,.075],pick(11,6,4))
    if(s===1){
      const wrist=node(hinge,sub(c,b))
      wrist.name='Rein hand'
      if(full)glove(wrist,s)
      motion.push(({move,phase,breath,brace,attack,recoil})=>{
        hinge.rotation.x=.167*attack+.037*sin(breath)-.113*brace-.098*recoil+.085*move*cos(phase*tau-.26)
        hinge.rotation.y=.077*sin(.73*breath)-.098*brace+.037*move*sin(phase*tau)
        grasp.copy(wrist.position).applyQuaternion(hinge.quaternion).add(hinge.position)
      })
    }
    const shoulder=node(part,[s*.222,.569,0])
    shoulder.scale.set(.843,.903,.894)
    loft(shoulder,m.shell,[[-.092,.123,.16,0,s*.034],[-.012,.136,.181,0,s*.039],
      [.044,.119,.152,0,s*.034],[.085,.091,.121,0,s*.016],[.108,.032,.063,0,-s*.019]],pick(19,8,5),.863)
    if(mid){
      const epaulet=frame(shoulder,[.121*s,.006,0],[0,0,-s],Y)
      relief(epaulet,p?m.shell:m.plate,[[-.134,-.046],[-.117,.042],[0,.088],[.117,.042],[.134,-.046],[0,-.094]],.034,.119)
      if(full)lotus(epaulet,[0,.001,.041],.058)
      loft(shoulder,m.gold,[[-.09,.129,.161,0,s*.034],[-.064,.133,.171,0,s*.035]],pick(19,7),.859,false,false)
      if(full){
        loft(shoulder,m.old,[[-.092,.133,.162,0,s*.034],[-.084,.133,.168,0,s*.034]],19,.857,false,false)
        for(const d of sides){
          const roll=span(14,u=>cat([[s*.181,-.036,d*.045],[s*.163,.021,d*.078],
            [s*.121,.065,d*.091],[s*.063,.092,d*.082],[-s*.003,.103,d*.069]],u))
          wire(shoulder,m.old,roll,.006)
          wire(shoulder,m.gold,roll.map(pt=>offset(pt,0,.002,d*.004)),.003)
          for(let i=0;i<4;i++){
            const a=(i+.36)*.294
            rivet(shoulder,[s*(.034+.131*sin(a)),-.074,d*.168*cos(a)],[s*sin(a),0,d*cos(a)],.007,m.old)
          }
        }
      }
      if(full)for(const side of sides){
        wire(epaulet,m.old,[[0,-.073,.036],[.091*side,-.042,.034],[.091*side,.024,.036],[.043*side,.058,.035]],.004)
        for(let i=0;i<3;i++)rivet(epaulet,[.105*side,-.029+i*.028,.036],Z,.007)
      }
    }
    if(s===-1) {
      const weapon=joint(fore,c,p?'Sun lance':'Hook')
      const inverse=new T.Quaternion()
      if(full)glove(weapon,s)
      spear(k,weapon)
      motion.push(({breath,phase,move,attack,style,brace,recoil})=>{
        // Upright on the parade line, couched on the charge. Roll the
        // shaft outward so the pommel stays clear of the saddle.
        const carry=(style===1?-.988:style===2?.235:style===3?-.474:0)*(1-attack)**2*(1-.49*move)
        const after=sin(PI*attack)*attack,ride=move*sin(phase*tau+.174)
        // Extend the elbow through the strike. Set the point in the
        // rider's frame, then counter-rotate at the wrist to preserve
        // aim as the two arm segments swing under the shaft.
        const tilt=(p?-1.342:2.538)*attack+(p?.093:.187)*after+.057*ride
        limb.rotation.x=tilt-.21*carry+(p?.153:-.277)*brace-.108*recoil
        limb.rotation.y=-.097*attack-.139*after+.033*cos(.841*breath)
        limb.rotation.z=.191*carry+.047*ride+(p?.042:-.153)*after
        hinge.rotation.x=(p?1.066:-.261)*attack-.091*brace-.046*ride+.038*cos(breath)-.161*recoil
        hinge.rotation.y=-.134*attack-.097*brace+.061*ride
        weapon.rotation.set(carry+(p?-.371:-.229)+.024*cos(breath)-move*(.156+.048*sin(phase*tau))+
          (p?.055:-.037)*attack+.081*after-.115*brace-.199*recoil,
          -.062-.081*carry+.263*attack+.027*cos(breath),
          -.29*carry+.069*ride+(p?.129:-.263)*after,'YXZ')
        weapon.quaternion.premultiply(inverse.copy(limb.quaternion).invert())
        weapon.quaternion.premultiply(inverse.copy(hinge.quaternion).invert())
      })
    }
  }
  helm(k,g)
  banner(k,g,[0,.536,-.09],p?1.541:1.818,.457,false,.78)
  if(mid)banner(k,g,[.123,.582,-.113],1.227,.224,false,2.69)
  motion.push(({phase,breath,move,attack,style,brace:prepare,recoil})=>{
    const lean=(style===1?-.11:style===2?.128:style===3?.046:0)*(1-attack)
    const bounce=tau*phase,stop=sin(PI*attack),brace=p?1:-1
    g.rotation.x=lean+.113+.026*cos(breath)+move*(.212+.085*sin(bounce-.57))+.217*attack+.081*stop-.123*prepare-.17*recoil
    g.rotation.y=.72*lean-.062-.221*attack+.044*sin(.738*breath)-.052*move*cos(bounce)
    g.rotation.z=brace*(.024*sin(1.176*breath)+.063*attack+.041*move*sin(bounce+.193))
    g.position.y=move*.04*(1-cos(bounce))-.018*attack+.007*sin(breath)-.024*prepare
  })
  reins(k,seat,g,skull,grasp)
}
export function cavalry(k){
  const skull=mount(k)
  rider(k,skull)
}
