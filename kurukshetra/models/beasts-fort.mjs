import {cuirass,limb} from './beasts-riders.mjs'
import {PI,sides,X,Y,Z,mul,node,joint,frame,sin,cos,tau,span,cat,crewFace} from './beasts-forge.mjs'
import {soldierHead} from './faces.mjs'
import {enamel} from './beasts-inlay.mjs'
import {banner} from './beasts-textiles.mjs'

// Cropped octagonal floors leave room under the aft standards for a
// guard rail. The Pandava shrine uses a brass chhatri. Kaurava banners
// rise above a crenellated iron fighting deck.
export function fort(k){
  const {p,m,body,mid,full,pick,loft,skin,rod,disk,oval,wire,relief,rivet}=k
  const fort=node(body,[0,2.751,-.144])
  const wall=p?m.gold:m.plate, trim=p?m.trim:m.old
  function block(o,mat,x,y,z,w,h,l,b=0){
    const layer=(y,c=0)=>{
      const a=w*.5-c,d=l*.5-c,e=Math.min(.069,a*.26,d*.26)
      return [[-a+e,d],[a-e,d],[a,d-e],[a,-d+e],[a-e,-d],[-a+e,-d],[-a,-d+e],[-a,d-e]].map(([u,v])=>[u+x,y,v+z])
    }
    const rows=b&&full?[layer(y,b),layer(y+b),layer(y+h-b),layer(y+h,b)]:[layer(y),layer(y+h)]
    skin(o,mat,rows,{cap:true})
  }
  function finial(o,x,y,z,r){
    const tip=node(o,[x,y,z])
    tip.scale.setScalar(r)
    loft(tip,trim,mid?[[0,.81],[.53,1.05],[1.11,.57],[1.44,.91],[1.81,.61],[3.62,.027]]:[[0,.93],[3.15,.01]],pick(9,5,4))
  }
  function col(o,x,z,y,h,r){
    const post=node(o,[x,y,z])
    loft(post,wall,full?[[0,r*1.71],[h*.14,r*1.49],[h*.22,r],[h*.78,r],[h*.92,r*1.7],[h,r*1.84]]:[[0,r],[h,r]],pick(8,5,4),.656)
    if(full)for(const v of [.15,.777])disk(post,trim,[0,v*h,0],Y,1.38*r,.021,8)
  }
  function sentry(o,x,y,z,dir){
    // The pavilion guards stand one step down from the parapet. Their
    // weapons project through the opening without passing through its roof.
    const covered=o!==fort, rear=covered&&o.position.z<0
    const stance=node(o,[x,y,z],[0,dir,0]),dark=m.dark
    stance.scale.setScalar(covered?(rear?.88:1.02):1.264)
    const waist=full?joint(stance,[0,.135,0],'Guard torso'):null
    const a=full?node(waist,[0,-.135,0]):stance
    // The low roof keeps the back rank's lance nearly level. Cant
    // the forearm outward so the haft can pass outside the elbow.
    const reach=.013+.009*Math.sign(x)
    const elbow=covered?[.066,.186,.029]:[.066,.181,reach]
    const hand=covered?[.107,.199,.083]:[.107,.207,reach+.049]
    const pitch=covered?(rear?1.415:1.312):.099
    const hinge=full?joint(a,elbow,'Guard elbow'):null
    const fore=full?node(hinge,mul(elbow,-1)):a
    const lance=full?joint(fore,hand,'Guard lance'):node(a,hand,[pitch,0,0])
    const lead=!covered&&x<0&&z>0
    if(!mid){
      // At army distance only helmet, lance and shoulder silhouettes
      // survive. Keep all eight on the deck without extra palette rows.
      loft(a,dark,[[0,.041],[.192,.053],[.238,.078],[.281,.024]],4,1,false,false)
      loft(a,wall,[[.266,.019],[.326,.044],[.359,.012]],3,1,false,false)
      rod(lance,trim,[0,-.101,0],[0,.36,0],.012,.005,3,true)
      return
    }
    rod(lance,wall,[0,-.181,0],[0,.286,0],.008,.007,full&&lead?16:pick(6,4))
    if(full&&lead){
      for(const h of [.034,.089,.144]){
        loft(lance,m.hide,[[h,.008],[h+.003,.0081],[h+.042,.0079]],11)
        for(const y of [h,h+.042])disk(lance,trim,[0,y,0],Y,.009,.004,13)
        wire(lance,m.old,span(42,u=>[.008*sin(tau*5*u),h+.041*u,.008*cos(tau*5*u)]),.001,4)
      }
    }
    const id=(p?'P':'K')+(lead?'09':z<0?'03':x>0?'04':'02')
    const size=covered?.072:.076,chin=covered?.277:.281
    const pivot=full?joint(a,[0,chin,.008],'Guard head'):node(a,[0,chin,.008])
    const face=soldierHead(id,full?(lead?2:1):0)
    pivot.userData.rankRole='head'
    face.scale.setScalar(size)
    pivot.add(face)
    if(lead)k.root.userData.sockets={head:face}
    // Overlapping folds run up under the jaw. The cowl stays tied to
    // the gorget when a guard turns to sight along his spear.
    loft(a,m.cloth,[[.25,.031,.028,.004],[.267,.024,.02,.007],[.28,.02,.019,.006],[chin+.018,.017,.018,.005]],lead?21:9)
    if(full){
      for(const s of sides){
        const wrap=(u,v,d=0)=>{
          const angle=3.89*(u-.5),c=cos(angle),x=sin(angle)
          const roll=.0011*sin(4*PI*v+1.41*x)+.002*sin(PI*v)+d
          return [s*x*(.031-.012*v+roll),.268+.014*v+.004*x-.003*c,.005+c*(.03-.013*v+roll)]
        }
        const n=lead?28:9
        const fold=k.patch(a,m.cloth,wrap,n,lead?8:3,s<0)
        enamel(fold,n+1,(u,v)=>.524+.26*sin(4*PI*v+sin(3.89*(u-.5)))+.28*sin(PI*v))
        if(lead)wire(a,trim,span(n,u=>wrap(u,.345,.0006)),.00055,4)
      }
    }
    if(full){
      const n=lead?24:13
      loft(a,m.cloth,[[.249,.049,.036],[.26,.039,.031,.003],[.274,.024,.022,.005]],n)
      loft(a,trim,[[.251,.047,.039],[.255,.047,.039],[.26,.041,.033,.002]],n)
      if(lead){
        k.hub(a,[0,.252,.051],Z,.012,p)
        const chain=span(32,u=>{
          const a=(u-.5)*3.29
          return [.036*sin(a),.264-.002*cos(a),.031*cos(a)+.003]
        })
        wire(a,trim,chain,.0012,5)
        for(let j=0;j<=32;j+=2)oval(a,m.old,chain[j],[.0016,.0026,.0016],5)
        for(const s of sides){
          wire(a,trim,[[0,.215,.061],[s*.026,.231,.051],[s*.042,.255,.027],[s*.037,.257,.009]],.0026)
          wire(a,m.gold,[[0,.211,.061],[s*.024,.226,.05],[s*.047,.249,.035]],.0013)
          for(let j=0;j<5;j++)rivet(a,[s*(.008+.006*j),.254,.0395-.00063*j*j],Z,.003)
        }
      }
    }
    const crown=node(pivot)
    crown.scale.setScalar(size)
    if(lead&&full){
      // Emboss the bands in the actual dome profile. Matching the
      // changing radius keeps the narrow chased lines off the temples.
      const helm=(a,v,d=0)=>{
        const radius=.476*Math.sqrt(1-.972*v*v)+.011*cos(8*a)*sin(PI*v)+d
        return [radius*sin(a),.697+.424*v,radius*1.133*cos(a)]
      }
      const helmet=k.patch(crown,wall,(u,v)=>helm(u*tau,v),48,12)
      enamel(helmet,49,(u,v)=>.846+.102*cos(8*tau*u)+.113*v-.155*cos(PI*v))
      for(const y of [.073,.132])wire(crown,y<.1?m.old:trim,span(39,t=>helm(t*tau,y,.014)),.012)
      for(let j=0;j<8;j++){
        const a=tau*j/8
        const panel=span(11,t=>helm(a,.149+.825*t,.014))
        wire(crown,m.old,panel,.015)
        wire(crown,trim,span(11,t=>helm(a+.035,.157+.783*t,.021)),.008)
        if(j<2||j>5)for(const d of sides){
          const edge=span(12,t=>helm(a+PI/8+d*.204*sin(PI*t),.175+.576*t,.012))
          wire(crown,m.old,edge,.009)
        }
      }
      disk(crown,m.old,[0,1.105,0],Y,.138,.027,17)
      oval(crown,trim,[0,1.127,0],[.085,.051,.085],10)
      for(const s of sides){
        // The lined cheek piece narrows below the temple and folds
        // back under the ear plate, leaving the raised brow clear.
        const edge=(u,v,d=0)=>{
          const [x,y,z]=cat([[.362,.679,.316],[.323,.511,.252],[.317,.319,.235],[.239,.134,.198]],v)
          const width=.081+.068*sin(PI*v)
          return [s*(x+width*u+d),y-.099*u*v,z-width*u+.023*sin(PI*u)+d]
        }
        k.patch(crown,m.hide,(u,v)=>edge(u,v,-.017),5,11,s<0)
        k.patch(crown,m.old,(u,v)=>edge(0,v,-.017*u),1,11,s>0)
        k.patch(crown,m.shell,edge,6,11,s<0)
        for(const u of [0,1])wire(crown,trim,span(12,v=>edge(u,v,.006)),.009,5)
        wire(crown,m.old,span(10,v=>edge(.347,v,.003)),.006,4)
        for(const v of [.153,.769])rivet(crown,edge(.603,v,.009),[s*.63,0,.78],.018)
      }
    }else loft(crown,wall,[[.65,.439,.503],[.717,.482,.546],[.949,.352,.379],[1.117,.079,.103]],pick(13,6))
    disk(crown,trim,[0,.691,.023],Y,.504,.079,lead&&full?34:pick(14,6))
    if(!full){
      loft(a,dark,[[.095,.052],[.164,.043],[.235,.065],[.27,.034]],6)
      for(const s of sides){
        rod(a,dark,[s*.03,.113,0],[s*.051,0,.018*s],.027,.021,4)
        rod(a,m.plate,[s*.046,.243,.009],s===1?hand:[-.084,.196,.061],.024,.015,5)
      }
      disk(a,trim,[-.082,.192,.066],Z,.056,.019,7)
      disk(a,m.cloth,[-.082,.192,.08],Z,.043,.01,7)
      rod(lance,trim,[0,.251,0],[0,.366,0],.022,.001,4)
      return
    }
    loft(lance,trim,[[.243,.011],[.25,.018],[.267,.01],[.297,.019,.01],[.366,.001]],6,.62)
    for(const s of sides)wire(lance,m.glass,[[s*.016,.289,0],[0,.36,0]],.003,4)
    cuirass(k,a,true,lead)
    // Split hanging folds are tied to the hips. The weave follows the
    // forward knee, with a narrow weighted band along the hem.
    const pleat=(u,v)=>{
      const angle=tau*(u-.5),c=cos(angle),d=sin(angle)
      const flare=cos(11*angle+.61*c+.7*v)+.51*sin(7*angle+2*v)
      const tuck=sin(v*PI),r=.037+.007*tuck+(.032+.006*flare)*(1-v)
      const knee=.012*Math.max(0,d)**2*c
      return [d*r,.087+.074*v+(.007*d+.006*c+.002*flare)*(1-v),
        c*(r*.82+.006*c*tuck)+(.022*d+knee)*(1-v)]
    }
    const n=lead?56:28
    const dhoti=k.patch(stance,m.cloth,pleat,n,4)
    enamel(dhoti,n+1,(u,v)=>.736+.243*cos(11*tau*(u-.5)+.6*cos(tau*(u-.5))+.7*v)-.26*v)
    wire(stance,m.gold,span(n,u=>pleat(u,.042)),.002,4)
    if(lead)wire(stance,m.trim,span(n,u=>pleat(u,.129)),.001,4)
    loft(a,m.hide,[[.147,.044,.038],[.158,.042,.036],[.173,.041,.035]],14)
    for(const y of [.149,.169])loft(a,wall,[[y,.045,.039],[y+.004,.044,.039]],14,1,false,false)
    k.hub(a,[0,.161,.038],Z,.013,p)
    for(const side of sides){
      const drape=node(stance,[side*.022,.151,.041],[.029,-.439*side,-.176*side])
      relief(drape,p?m.dark:m.shell,[[-.014,.002],[.017,.004],[.021,-.043],[0,-.068],[-.016,-.053]],.005,.082)
      wire(drape,m.gold,[[-.014,-.016,.006],[-.012,-.051,.006],[0,-.06,.006],[.016,-.041,.006],[.014,-.012,.006]],.0015,4)
    }
    // The lookouts track the horizon independently. The forward port
    // sentry also carries a full facial rig for inspection on the deck.
    const seed=1.713*x+2.61*z+dir, dirSign=Math.sign(dir)
    const watchFace=crewFace(face,seed)
    const buckler=joint(a,[-.069,.196,.062],'Shield hand')
    k.motion.push(sample=>{
      const {breath,move,attack,phase,recoil}=sample
      const watch=breath*.773+seed,brace=move*sin(phase*tau-.52)
      // The lookouts keep their boots on the deck. A forward thrust
      // rolls their shoulders into the blow before the spear levels.
      const drive=attack-.46*sample.brace
      waist.rotation.x=.024*sin(watch)-.068*brace+.138*drive-.17*recoil
      waist.rotation.z=-dirSign*(.038*drive+.072*recoil)+.058*move*cos(phase*tau-.38*seed)
      waist.rotation.y=.041*sin(watch*1.39)-.093*drive*dirSign
      pivot.rotation.y=.344*sin(watch)**5+.075*cos(watch*2.413)-.165*attack*dirSign
      pivot.rotation.x=.016+.057*cos(watch*1.929)-.052*brace+.068*attack-.138*recoil
      pivot.rotation.z=.047*sin(watch*1.65)-.034*brace
      pivot.position.y=chin+.002*sin(watch*1.79)
      const guard=.069*cos(watch*1.37)+.081*brace-.224*drive+.142*recoil
      hinge.rotation.x=(covered?.42:1)*guard
      hinge.rotation.y=dirSign*.092*drive
      lance.rotation.x=pitch+(covered?.024:.086)*(cos(watch*1.37)+brace*.52+drive)
        +(covered?0:.728*drive)-hinge.rotation.x
      lance.rotation.z=-.055+.052*sin(watch*1.379)
      buckler.rotation.x=-.176-.081*brace-.21*sample.brace+.182*drive
      buckler.rotation.y=-.296-.094*cos(watch*1.71)+.304*recoil
      buckler.rotation.z=.043+.166*sin(watch*.7)
      watchFace(sample,.168*sin(watch+.42)**5*(1-attack)-.073*dirSign*attack,brace)
    })
    loft(crown,m.dark,[[.094,.213,.195,-.194],[.462,.364,.324,-.148],[.737,.408,.447,-.074]],11)
    wire(crown,trim,[[0,.664,.52],[0,.881,.42],[0,1.121,.063],[0,1.03,-.215]],.039)
    if(lead){
      const crest=node(crown,[0,.772,.501],[-.439,0,0])
      relief(crest,m.old,[[0,-.093],[-.105,.031],[-.086,.16],[0,.305],[.086,.16],[.105,.031]],.071)
      for(const i of sides)wire(crest,m.trim,[[0,-.06,.071],[i*.067,.041,.071],[i*.056,.138,.068],[0,.249,.057]],.011)
      oval(crest,m.glass,[0,.054,.079],[.041,.061,.032],11)
      for(const s of sides){
        const strap=span(14,t=>cat([[s*.339,.312,.176],[s*.26,.118,.143],[s*.145,.015,.185],[s*.078,-.005,.211],[0,-.012,.22]],t))
        k.sweep(crown,m.hide,strap.map(pt=>[...pt,.017,.027]),7,Z,true)
        wire(crown,m.old,strap.map(([x,y,z])=>[x+.006*s,y,z+.014]),.004)
      }
    }else oval(crown,m.glass,[0,.771,.502],[.068,.086,.039],7)
    for(const s of sides){
      const stride=covered?.029:.037
      const knee=[s*.036,.083,s*stride*.741+.015],foot=[s*.044,.018,s*stride]
      limb(k,stance,[s*.021,.139,0],knee,.021,s,'thigh',true,lead)
      limb(k,stance,knee,foot,.016,s,'shin',true,lead)
      const boot=node(stance,[foot[0],0,foot[2]],[0,s*.296,0])
      loft(boot,m.black,[[0,.015,.031,.011],[.006,.018,.034,.012],[.014,.017,.03,.01],[.021,.014,.015]],9,.717)
      loft(boot,m.old,[[.015,.016,.02,.003],[.022,.016,.017]],9,1,false,false)
      const shoulder=[s*.049,.241,.01],bend=s===1?elbow:[-.073,.184,.004]
      const forearm=s===1?fore:a,wrist=s===1?hand:buckler.position.toArray()
      limb(k,a,shoulder,bend,.017,s,'arm',true,lead)
      limb(k,forearm,bend,wrist,.014,s,'forearm',true,lead)
      const cheek=frame(crown,[s*.326,.417,0],[0,0,-s],Y)
      relief(cheek,m.shell,[[s*.198,.284],[s*-.29,.241],[s*-.187,-.217],[0,-.317],[s*.233,-.09]],.095,.113)
      if(!lead)wire(crown,trim,[[s*.343,.664,.251],[s*.356,.42,.213],[s*.278,.129,.204]],.023)
      k.sweep(crown,p?m.gold:m.old,[[s*.316,.641,.28,.079],[s*.468,.851,.113,.086],[s*.521,1.097,-.203,.012]],lead?11:6)
      if(lead){
        k.hub(cheek,[s*.067,.031,.101],Z,.128,p)
        wire(crown,m.gold,[[.148*s,.711,.517],[s*.168,.86,.412],[s*.079,1.068,.102]],.017)
        for(let i=0;i<6;i++)rivet(crown,[s*.51*sin(.181*i+.07),.675,.51*cos(.181*i+.07)+.023],Z,.023)
      }
    }
    // A palm behind the hilt, the knuckles wrapped round the shaft.
    // Rotating both at the grip keeps the thumb in contact in a thrust.
    for(const s of sides){
      const grip=s===1?lance:buckler
      rod(grip,m.hide,[0,-.023,0],[0,.023,0],.0087,.0086,8)
      oval(grip,m.hide,[s*.007,-.001,-.008],[.012,.017,.01],lead?10:6)
      if(s===1||lead){
        for(let i=0;i<4;i++){
          const y=.0117-i*.0076, d=1-i*.067
          const finger=[[.012,-.009],[.014,.003],[.007,.011],[-.006,.011],[-.011,.004]]
          const curve=finger.map(([x,z],j)=>[x*s,y+.00064*j*(.73-i*.54),z,.0042*d*(1-.044*j)])
          k.sweep(grip,m.hide,curve,lead?7:4,Y,lead)
          if(lead){
            k.sweep(grip,m.plate,curve.slice(0,4).map(([x,y,z,r],j)=>[x+s*.0024*(1-j*.21),y,z+.0032*j/3,r*.956]),7,Y,true)
            rivet(grip,[s*.008,y,.016],Z,.0016)
          }
        }
        k.sweep(grip,m.hide,[[.005*s,.009,-.012,.007],[-.009*s,.012,-.01,.006],[-.014*s,.009,.004,.0055],[-.011*s,.003,.012,.004]],6,Y)
        if(lead){
          k.sweep(grip,m.plate,[[-.008*s,.015,-.011,.005],[-.015*s,.013,.001,.005],[-.015*s,.007,.009,.004]],7,Y,true)
          wire(grip,m.gold,[[-.016*s,.016,.001],[-.019*s,.012,.004],[-.017*s,.009,.01]],.001,4)
        }
      }
    }
    for(const s of sides)rod(buckler,wall,[0,s*.021,0],[0,s*.026,.018],.005)
    const shield=node(buckler,[0,0,.024])
    disk(shield,m.gold,[0,0,0],Z,.054,.012,lead?38:16)
    disk(shield,m.cloth,[0,0,.008],Z,.049,.008,lead?30:19)
    oval(shield,trim,[0,0,.013],[.021,.021,.014],lead?14:6)
    if(lead){
      wire(shield,m.old,span(36,u=>[.046*cos(tau*u),.046*sin(tau*u),.0125]),.0013,4)
      wire(shield,m.trim,span(36,u=>[.054*cos(tau*u),.054*sin(tau*u),.006]),.0015,4)
      for(let i=0;i<20;i++){
        const t=tau*i/20,s=sin(t),c=cos(t)
        rivet(shield,[s*.051,c*.051,.008],Z,.0026)
        if(i%2===0){
          const bud=node(shield,[s*.017,c*.017,.016],[0,0,-t])
          relief(bud,trim,[[-.008,.012],[0,0],[.008,.012],[0,.027]],.003)
          wire(bud,m.old,[[0,.009,.004],[0,.022,.004]],.001)
        }
      }
    }
    wire(shield,m.gold,span(20,t=>[.043*cos(tau*t),.043*sin(tau*t),.012]),.0026,4)
    if(!lead)for(let j=0;j<7;j++){
      const t=tau*j/7
      k.sweep(shield,trim,[[.014*cos(t),.014*sin(t),.014,.003],[.022*cos(t),.022*sin(t),.015,.006],
        [.039*cos(t),.039*sin(t),.012,.0004]],4,Z)
    }
  }
  block(fort,m.dark,0,-.081,0,1.709,.209,2.137,.026)
  block(fort,wall,0,.065,0,1.831,.087,2.292,.018)
  block(fort,p?m.cloth:m.plate,0,.133,0,1.601,.204,2.092,.018)
  block(fort,trim,0,.331,0,1.768,.069,2.166,.015)
  if(full)for(let j=-5;j<=5;j++){
    const z=.097*j
    block(fort,m.hide,0,.394,z,1.568,.009,.096,.002)
    for(const x of [-.727,-.314,.314,.727])rivet(fort,[x,.403,z-.027],Y,.006,m.old)
  }
  for(const s of sides){
    for(const f of sides){
      const x=s*.824, z=f*1.041
      col(fort,x,z,.119,.431,.043)
      finial(fort,x,.526,z,.045)
    }
    const windows=pick(9,4,2)
    for(let j=0;j<windows;j++){
      const z=(j-(windows-1)*.5)*(1.873/windows)
      if(mid) {
        const slit=frame(fort,[.801*s,.23,z],[0,0,-s],Y)
        relief(slit,p?m.dark:m.glass,[[-.037,-.071],[.037,-.071],[.037,.013],[0,.079],[-.037,.031]],.011)
        col(fort,s*.817,z-.94/windows,.152,.185,.022)
      }
      if(full) {
        for(const h of [.108,.362])rivet(fort,[.88*s,h,z],mul(X,s),.015)
        col(fort,s*.805,z,.408,.16,.015)
      }
    }
    block(fort,wall,s*.796,.529,0,.08,.052,2.106,.009)
    for(const f of sides){
      if(mid){
        col(fort,.796*s,.501*f,.376,.229,.033)
        finial(fort,.796*s,.597,.501*f,.031)
      }
      // Leave a hand's width inside the rail for the inclined haft.
      sentry(fort,.581*s,full?.403:.4,.224*f,.685*s)
    }
    if(full)for(const z of [-.793,0,.793])wire(fort,m.old,[[.88*s,.137,z],[.967*s,.011,z],[.963*s,-.173,z]],.017)
  }
  for(const f of sides){
    const o=node(fort,[0,.394,f*.816])
    const h=f===1?.478:.419,deck=.068
    block(o,m.dark,0,0,0,1.127,deck,.504,.013)
    if(full)for(let j=-3;j<=3;j++){
      const slit=frame(fort,[.188*j,.227,1.048*f],[f,0,0],Y)
      relief(slit,p?m.dark:m.glass,[[-.041,-.08],[.041,-.08],[.041,.019],[0,.074],[-.041,.019]],.013)
      col(fort,.188*j+.091,1.043*f,.141,.189,.017)
      rivet(o,[.188*j,.076,.253*f],mul(Z,f),.015)
    }
    // Open interior under the rail. The guards' boots stand on the
    // wood floor and only the outside wall is raised to waist height.
    block(o,p?m.plate:m.dark,0,deck,.232*f,1.127,.083,.046,.006)
    for(const s of sides){
      block(o,wall,0,.14,.263*s,1.336,.036,.071,.008)
      block(o,wall,.586*s,.14,0,.07,.036,.526,.008)
      if(full)for(let j=-2;j<=2;j++)col(o,.21*j,.241*s,deck,.08,.013)
    }
    if(full)for(let j=-3;j<=3;j++){
      const z=.059*j
      wire(o,m.old,[[-.541,deck,z],[.541,deck,z]],.002)
    }
    for(const s of sides)for(const v of sides){
      col(o,s*.573,v*.238,.036,h,.032)
      if(mid)finial(o,s*.614,h+.119,v*.246,.035)
    }
    for(const s of sides)sentry(o,s*.318,deck,.017*f,f===1?.159*s:s*2.991)
    if(mid)for(const s of sides)col(o,.124*s,.26*f,.158,h-.141,.022)
    block(o,wall,0,h,0,1.376,.084,.732,.02)
    block(o,p?m.gold:m.shell,0,h+.071,0,1.192,.056,.597,.019)
    if(p){
      loft(o,m.gold,[[h+.119,.239,.209],[h+.165,.212,.198],[h+.211,.148,.14],[h+.249,.081,.077]],pick(16,8,5))
      finial(o,0,h+.233,0,.052)
    }else for(const s of sides)finial(o,s*.453,h+.104,0,.049)
    if(full){
      for(const s of sides)for(let i=-4;i<=4;i++){
        const a=[i*.133,h+.116,s*.297]
        rod(o,trim,a,[a[0],h+.153,a[2]*.826],.009)
      }
    }
  }
  for(const f of sides) {
    const x=.421*f, z=f===1?.307:-.872, h=f===1?1.789:1.38
    rod(fort,m.dark,[x,.183,z],[x,h,z],.019)
    if(mid)for(const u of [.246,.473,.731,.98])disk(fort,m.gold,[x,h*u,z],Y,.029,.052)
    finial(fort,x,h-.027,z,.045)
    banner(k,fort,[x,h-(p?.103:.151),z],f===1?2.119:1.736,p?.146:.316,true,f===1?.12:1.082)
  }
}
