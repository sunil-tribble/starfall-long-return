import {sides,X,Y,Z,mul,node,frame} from './beasts-forge.mjs'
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
    const a=node(o,[x,covered?(rear?.044:.087):y,z],[0,dir,0]),dark=m.dark
    if(covered)a.scale.setScalar(rear?.696:.863)
    const hand=[.084,.196,.061], lance=node(a,hand,[covered?(rear?1.384:1.217):.099,0,covered?0:-.055])
    rod(lance,wall,[0,-.181,0],[0,.286,0],.008,.007,pick(6,4))
    if(!full){
      loft(a,dark,[[0,.036],[.161,.049],[.233,.062],[.291,.029]],5)
      oval(a,m.dark,[0,.312,0],[.038,.046,.039],5)
      loft(a,wall,[[.311,.047],[.336,.044],[.388,.012]],5)
      rod(lance,trim,[0,.251,0],[0,.366,0],.022,.001,4)
      return
    }
    loft(lance,trim,[[.243,.011],[.25,.018],[.267,.01],[.297,.019,.01],[.366,.001]],6,.62)
    for(const s of sides)wire(lance,m.glass,[[s*.016,.289,0],[0,.36,0]],.003,4)
    loft(a,dark,[[.144,.041],[.171,.042],[.233,.064],[.269,.06],[.287,.026]],8,.75)
    loft(a,m.cloth,[[.083,.069,.052],[.139,.055,.049],[.174,.048,.04]],8)
    disk(a,wall,[0,.164,0],Y,.057,.021,8)
    loft(a,m.dark,[[.268,.022,.027],[.291,.031,.034],[.315,.037,.041],[.346,.028,.035]],8)
    loft(a,wall,[[.313,.046,.047],[.328,.047,.051],[.348,.038,.04],[.371,.012]],9)
    disk(a,trim,[0,.331,0],Y,.049,.009,9)
    const face=frame(a,[0,.217,.037],X,Y)
    relief(face,m.shell,[[-.056,.038],[-.035,-.034],[0,-.045],[.04,-.034],[.054,.038],[0,.026]],.022,.127)
    relief(face,trim,[[0,-.021],[.022,.002],[0,.019],[-.022,.002]],.024)
    for(const s of sides){
      const knee=[s*.036,.072,s*.02], foot=[s*.046,.017,s*.023],d=s*.018
      rod(a,m.plate,knee,[s*.024,.127,0],.019,.028,6)
      rod(a,m.dark,foot,knee,.014,.022,6)
      oval(a,m.black,[s*.046,.016,s*.023+.009],[.021,.016,.035],5)
      wire(a,trim,[[s*.049,.083,.034],[s*.037,.145,.039]],.003,4)
      const shoulder=[s*.059,.238,.01],elbow=[s*.084,.187,.01]
      oval(a,m.plate,shoulder,[.03,.032,.034],6)
      rod(a,dark,shoulder,elbow,.023,.017,6)
      rod(a,m.plate,elbow,[s*.084,.196,.061],.019,.014,6)
      disk(a,wall,[s*.062,.228,.009],Y,.028,.008,7)
      const cheek=frame(a,[s*.029,.309,0],[0,0,-s],Y)
      relief(cheek,m.shell,[[s*.028,.014],[s*-.037,.016],[s*-.029,-.021],[0,-.035],[s*.029,-.026]],.01)
      wire(a,m.light,[[d,.305,.037],[s*.028,.309,.033]],.003,4)
      k.sweep(a,p?m.gold:m.old,[[s*.031,.323,.039,.009],[s*.042,.338,.012,.009],[s*.052,.369,-.016,.001]],5)
    }
    oval(a,m.hide,hand,[.014,.016,.017],6)
    for(const dy of [-.006,.002,.009])wire(a,trim,[[.077,.196+dy,.065],[.083,.196+dy,.076],[.095,.196+dy,.068]],.004,4)
    const buckler=node(a,[-.082,.192,.066],[0,-.229,.028])
    disk(buckler,m.gold,[0,0,0],Z,.058,.016,11)
    disk(buckler,m.cloth,[0,0,.008],Z,.05,.009,11)
    oval(buckler,trim,[0,0,.013],[.021,.021,.014],6)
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
