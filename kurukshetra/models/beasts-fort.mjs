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
    const a=node(o,[x,y,z],[0,dir,0]),dark=m.dark
    loft(a,dark,[[0,.036],[.161,.049],[.233,.062],[.291,.029]],pick(8,5))
    oval(a,m.dark,[0,.312,0],[.038,.046,.039],pick(8,5))
    loft(a,wall,[[.311,.047],[.336,.044],[.388,.012]],pick(9,5))
    rod(a,wall,[.079,.019,.038],[.094,.487,.073],.008,.007,pick(6,4))
    rod(a,trim,[.094,.446,.073],[.102,.562,.082],.022,.001,pick(7,4))
    if(full){
      const face=frame(a,[0,.217,.037],X,Y)
      relief(face,m.shell,[[-.054,.027],[-.039,-.046],[0,-.071],[.052,-.022],[.051,.043]],.023,.127)
      for(const s of sides){
        oval(a,m.plate,[s*.061,.236,.019],[.026,.042,.024],7)
        rod(a,dark,[s*.067,.216,.021],[s*.088,.18,.071],.017)
        rod(a,trim,[s*.011,.318,.038],[s*.021,.318,.028],.004)
      }
      disk(a,m.gold,[-.071,.185,.055],Z,.053,.016,9)
      disk(a,m.cloth,[-.071,.185,.067],Z,.041,.009,9)
    }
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
