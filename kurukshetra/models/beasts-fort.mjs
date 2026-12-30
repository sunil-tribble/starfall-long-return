import {sides,X,Y,Z,mul,node,joint,frame,sin,cos,tau,span,cat,crewFace} from './beasts-forge.mjs'
import {complexion,soldierHead} from './faces.mjs'
import {bodySkin} from './faces-skin.mjs'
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
    const stance=node(o,[x,covered?(rear?.044:.087):y,z],[0,dir,0]),dark=m.dark
    if(covered)stance.scale.setScalar(rear?.696:.863)
    const waist=full?joint(stance,[0,.135,0],'Guard torso'):null
    const a=full?node(waist,[0,-.135,0]):stance
    const hand=[.084,.196,.061],pitch=covered?(rear?1.384:1.217):.099
    const lance=full?joint(a,hand,'Guard lance'):node(a,hand,[pitch,0,0])
    const lead=!covered&&x<0&&z>0
    rod(lance,wall,[0,-.181,0],[0,.286,0],.008,.007,full&&lead?16:pick(6,4))
    if(full&&lead){
      for(const h of [.034,.089,.144]){
        loft(lance,m.hide,[[h,.008],[h+.003,.0081],[h+.042,.0079]],11)
        for(const y of [h,h+.042])disk(lance,trim,[0,y,0],Y,.009,.004,13)
        wire(lance,m.old,span(42,u=>[.008*sin(tau*5*u),h+.041*u,.008*cos(tau*5*u)]),.001,4)
      }
    }
    const id=(p?'P':'K')+(lead?'09':z<0?'03':x>0?'04':'02')
    const size=covered?.076:.083,chin=covered?.277:.282
    const pivot=full?joint(a,[0,chin,.008],'Guard head'):node(a,[0,chin,.008])
    const face=soldierHead(id,full?(lead?2:1):0)
    pivot.userData.rankRole='head'
    face.scale.setScalar(size)
    pivot.add(face)
    if(lead)k.root.userData.sockets={head:face}
    const neck=bodySkin(id,complexion(id),false)
    neck.color.multiplyScalar(.52)
    loft(a,neck,[[.25,.032,.029,.004],[.267,.024,.021,.007],[.28,.021,.019,.009],[chin+.024,.02,.019,.006]],lead?23:7)
    if(full){
      const n=lead?29:10
      loft(a,m.cloth,[[.249,.049,.036],[.26,.039,.031,.003],[.274,.024,.022,.005]],n)
      loft(a,trim,[[.251,.047,.039],[.255,.047,.039],[.26,.041,.033,.002]],n)
      loft(a,m.old,[[.267,.033,.027,.004],[.271,.03,.026,.004],[.274,.025,.023,.005]],n)
      if(lead){
        k.hub(a,[0,.25,.041],Z,.013,p)
        const chain=span(32,u=>{
          const a=(u-.5)*3.29
          return [.036*sin(a),.264-.002*cos(a),.031*cos(a)+.003]
        })
        wire(a,trim,chain,.0012,5)
        for(let j=0;j<=32;j+=2)oval(a,m.old,chain[j],[.0016,.0026,.0016],5)
        for(const s of sides){
          wire(a,trim,[[0,.219,.067],[s*.029,.239,.058],[s*.043,.258,.027],[s*.037,.257,.009]],.0026)
          wire(a,m.gold,[[0,.211,.066],[s*.029,.23,.062],[s*.05,.251,.038]],.0013)
          for(let j=0;j<5;j++)rivet(a,[s*(.008+.006*j),.254,.0395-.00063*j*j],Z,.003)
        }
      }
    }
    const crown=node(pivot)
    crown.scale.setScalar(size)
    loft(crown,wall,[[.65,.439,.503],[.717,.482,.546],[.949,.352,.379],[1.117,.079,.103]],lead&&full?28:pick(13,6))
    disk(crown,trim,[0,.691,.023],Y,.504,.079,lead&&full?28:pick(14,6))
    if(!full){
      if(mid){
        // Keep the silhouette and shield readable on the smaller decks
        // without a separate rig per sentry in the marching column.
        loft(a,dark,[[.095,.052],[.164,.043],[.235,.065],[.27,.034]],6)
        for(const s of sides){
          rod(a,dark,[s*.03,.113,0],[s*.051,0,.018*s],.027,.021,4)
          rod(a,m.plate,[s*.046,.243,.009],[s*.084,.196,.061],.024,.015,5)
        }
        disk(a,trim,[-.082,.192,.066],Z,.056,.019,7)
        disk(a,m.cloth,[-.082,.192,.08],Z,.043,.01,7)
      }else loft(a,dark,[[0,.036],[.161,.049],[.233,.062],[.27,.031]],5)
      rod(lance,trim,[0,.251,0],[0,.366,0],.022,.001,4)
      return
    }
    loft(lance,trim,[[.243,.011],[.25,.018],[.267,.01],[.297,.019,.01],[.366,.001]],6,.62)
    for(const s of sides)wire(lance,m.glass,[[s*.016,.289,0],[0,.36,0]],.003,4)
    loft(a,dark,[[.144,.041],[.171,.042],[.233,.064,.043],[.251,.056,.031],[.267,.026,.023]],lead?21:10,.853)
    loft(a,m.cloth,[[.083,.069,.052],[.139,.055,.049],[.174,.048,.04]],8)
    disk(a,wall,[0,.164,0],Y,.057,.021,8)
    // The lookouts track the horizon independently. The forward port
    // sentry also carries a full facial rig for inspection on the deck.
    const seed=1.713*x+2.61*z+dir, dirSign=Math.sign(dir)
    const watchFace=crewFace(face,seed)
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
      lance.rotation.x=pitch+(covered?.027:.086)*(cos(watch*1.37)+brace*.52+drive)+(covered?0:.593*drive)
      lance.rotation.z=-.055+.052*sin(watch*1.379)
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
        wire(crown,m.old,[[s*.337,.549,.245],[s*.35,.347,.202],[s*.29,.186,.184]],.027)
      }
    }else oval(crown,m.glass,[0,.771,.502],[.068,.086,.039],7)
    const cuirass=frame(a,[0,.217,.037],X,Y)
    relief(cuirass,m.shell,[[-.056,.038],[-.035,-.034],[0,-.045],[.04,-.034],[.054,.038],[0,.026]],.022,.127)
    relief(cuirass,trim,[[0,-.021],[.022,.002],[0,.019],[-.022,.002]],.024)
    for(const s of sides){
      const knee=[s*.036,.072,s*.02], foot=[s*.046,.017,s*.023]
      rod(stance,m.plate,knee,[s*.024,.127,0],.019,.028,6)
      rod(stance,m.dark,foot,knee,.014,.022,6)
      oval(stance,m.black,[s*.046,.016,s*.023+.009],[.021,.016,.035],5)
      wire(stance,trim,[[s*.049,.083,.034],[s*.037,.145,.039]],.003,4)
      const shoulder=[s*.059,.238,.01],elbow=[s*.084,.187,.01]
      const cap=node(a,shoulder,[0,0,-s*.23])
      loft(cap,m.plate,[[-.014,.034,.038],[.005,.035,.04],[.02,.028,.035],[.028,.019,.026],[.032,.006,.013]],lead?20:7)
      loft(cap,trim,[[-.014,.035,.039],[-.01,.036,.041]],lead?20:7)
      if(lead){
        loft(cap,wall,[[.004,.035,.04],[.008,.036,.041],[.015,.034,.039],[.02,.03,.036]],20)
        for(const d of sides)wire(cap,trim,[[d*.022,.002,.033],[d*.017,.021,.032],[0,.033,.019],[0,.031,-.01]],.0017)
        const badge=node(cap,[0,.003,.041],[-.163,0,0])
        relief(badge,p?m.shell:m.dark,[[-.017,.008],[-.011,-.014],[0,-.019],[.011,-.014],[.017,.008],[0,.018]],.004)
        k.lotus(badge,[0,0,.004],.012)
      }
      rod(a,dark,shoulder,elbow,.023,.017,6)
      rod(a,m.plate,elbow,[s*.084,.196,.061],.019,.014,6)
      disk(a,wall,[s*.062,.228,.009],Y,.028,.008,7)
      const cheek=frame(crown,[s*.326,.417,0],[0,0,-s],Y)
      relief(cheek,m.shell,[[s*.198,.284],[s*-.29,.241],[s*-.187,-.217],[0,-.317],[s*.233,-.09]],.095,.113)
      wire(crown,trim,[[s*.343,.664,.251],[s*.356,.42,.213],[s*.278,.129,.204]],.023)
      k.sweep(crown,p?m.gold:m.old,[[s*.316,.641,.28,.079],[s*.468,.851,.113,.086],[s*.521,1.097,-.203,.012]],lead?11:6)
      if(lead){
        k.hub(cheek,[s*.067,.031,.101],Z,.128,p)
        wire(crown,m.gold,[[.148*s,.711,.517],[s*.168,.86,.412],[s*.079,1.068,.102]],.017)
        for(let i=0;i<6;i++)rivet(crown,[s*.51*sin(.181*i+.07),.675,.51*cos(.181*i+.07)+.023],Z,.023)
      }
    }
    oval(a,m.hide,hand,[.014,.016,.017],lead?12:6)
    for(const dy of [-.006,.002,.009])wire(a,trim,[[.077,.196+dy,.065],[.083,.196+dy,.076],[.095,.196+dy,.068]],.004,4)
    const buckler=node(a,[-.082,.192,.066],[0,-.229,.028])
    disk(buckler,m.gold,[0,0,0],Z,.058,.016,lead?30:11)
    disk(buckler,m.cloth,[0,0,.008],Z,.05,.009,lead?30:11)
    oval(buckler,trim,[0,0,.013],[.021,.021,.014],lead?14:6)
    if(lead){
      for(let i=0;i<20;i++){
        const t=tau*i/20,s=sin(t),c=cos(t)
        rivet(buckler,[s*.053,c*.053,.008],Z,.0026)
        if(i%2===0){
          const bud=node(buckler,[s*.017,c*.017,.016],[0,0,-t])
          relief(bud,trim,[[-.008,.012],[0,0],[.008,.012],[0,.027]],.003)
          wire(bud,m.old,[[0,.009,.004],[0,.022,.004]],.001)
        }
      }
    }
    wire(buckler,m.gold,[[0,.042,.013],[.039,0,.013],[0,-.042,.013],[-.039,0,.013],[0,.042,.013]],.003,4)
  }
  block(fort,m.dark,0,-.081,0,1.709,.209,2.137,.026)
  block(fort,wall,0,.065,0,1.831,.087,2.292,.018)
  block(fort,p?m.cloth:m.plate,0,.133,0,1.601,.204,2.092,.018)
  block(fort,trim,0,.331,0,1.768,.069,2.166,.015)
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
    if(mid)for(const f of sides){
      col(fort,.796*s,.501*f,.376,.229,.033)
      finial(fort,.796*s,.597,.501*f,.031)
      sentry(fort,.587*s,.392,.267*f,.786*s)
    }
    if(mid&&full)for(const z of [-.793,0,.793])wire(fort,m.old,[[.88*s,.137,z],[.967*s,.011,z],[.963*s,-.173,z]],.017)
  }
  for(const f of sides){
    const o=node(fort,[0,.394,f*.816])
    const h=f===1?.436:.318
    block(o,m.dark,0,0,0,1.127,.17,.504,.015)
    if(full)for(let j=-3;j<=3;j++){
      const slit=frame(fort,[.188*j,.227,1.048*f],[f,0,0],Y)
      relief(slit,p?m.dark:m.glass,[[-.041,-.08],[.041,-.08],[.041,.019],[0,.074],[-.041,.019]],.013)
      col(fort,.188*j+.091,1.043*f,.141,.189,.017)
      rivet(o,[.188*j,.076,.253*f],mul(Z,f),.015)
    }
    block(o,wall,0,.129,0,1.336,.047,.598,.013)
    for(const s of sides)for(const v of sides){
      col(o,s*.573,v*.238,.036,h,.032)
      if(mid)finial(o,s*.614,h+.119,v*.246,.035)
    }
    if(mid) {
      for(const s of sides) sentry(o,s*.264,.137,0,f===1?.19*s:s*2.603)
      for(const s of sides)col(o,.16*s,.26*f,.165,h-.138,.022)
    }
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
