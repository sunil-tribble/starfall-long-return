import {PI,tau,sin,cos,abs,max,sides,X,Y,sub,add,mul,unit,cross,mix,node,joint,frame,span,cat} from './beasts-forge.mjs'
import {bell,barding} from './beasts-textiles.mjs'
import {blade,aperture,enamel,chasing} from './beasts-inlay.mjs'
import {fort} from './beasts-fort.mjs'

// Cache a moving cross-section along each tusk or trunk. Shells, collars
// and engraving then meet precisely, even through the return at the tip.
function spine(path){
  const sections=new Map()
  return t=>{
    if(sections.has(t))return sections.get(t)
    const [x,y,z,r]=cat(path,t), point=[x,y,z]
    const axis=unit(sub(cat(path,t+.0008),cat(path,t-.0008)))
    const v=unit(cross(axis,X)),u=cross(v,axis)
    const ring=(a,d=0)=>add(point,add(mul(u,cos(a)*(r+d)),mul(v,sin(a)*(r+d))))
    const station={ring,r,point,axis}
    sections.set(t,station)
    return station
  }
}
function tusk(k,g,s,lower=false){
  const {p,m,pick,full,mid,rivet,skin,wire,oval,disk}=k
  const bars=lower?[[.217,-.329,.207,.142],[.245,-.522,.414,.134],[.293,-.781,.572,.123],[.342,-1.024,.892,.108],[.395,-1.187,1.317,.089],[.449,-1.205,1.696,.055],[.455,-1.064,2.035,.002]]:
    [[.351,-.106,.327,.186],[.431,-.278,.487,.157],[.496,-.515,.615,.142],[.628,-.797,.891,.132],[.737,-.933,1.219,.109],[.813,-.894,1.609,.075],[.831,-.612,1.928,.002]]
  const at=spine(bars.map(([x,...row])=>[x*s,...row]))
  const n=pick(18,9,6)
  const band=(t0,t1,d,mat,steps=1)=>skin(g,mat,span(steps,v=>{
    const section=at(t0+(t1-t0)*v)
    return span(n-1,(_,i)=>section.ring(tau*i/n,d))
  }))
  const base=at(.139)
  oval(g,p?m.shell:m.dark,base.point,[base.r*1.02,base.r*1.044,base.r*1.1],pick(15,7,5),[.527,0,0])
  if(full)blade(k,g,at,n)
  else band(0,1,0,p?m.ivory:m.gold,pick(28,13,7))
  band(.005,.241,.027,p?m.shell:m.plate,mid?4:2)
  if(full){
    for(const u of [0,1,2,3,4,5,6,7]){
      const a=u*PI/4
      wire(g,m.under,span(5,v=>at(.017+.209*v).ring(a,.026)),.005)
      const b=at(.191)
      rivet(g,b.ring(a+.17,.029),unit(sub(b.ring(a+.17),b.point)),.012)
    }
  }
  band(.231,.331,.021,m.gold,mid?2:1)
  if(p)band(.566,.688,.016,m.gold,mid?3:1)
  if(mid){
    for(const t of (p?[.236,.273,.319,.572,.673]:[.177,.245,.314])) {
      const q=at(t)
      disk(g,m.trim,q.point,q.axis,q.r+.029,.019,n)
      if(full)wire(g,m.old,span(n,u=>at(t+.01).ring(u*tau,.024)),.006)
    }
  }
  if(full&&p){
    for(let row=0;row<6;row++){
      const angle=row*PI/3
      for(const dir of sides){
        const leaf=span(8,u=>at(.601+.056*u).ring(angle+dir*(.41*sin(PI*u)+.103*sin(PI*u*2)),.016))
        wire(g,dir===1?m.trim:m.old,leaf,.006,4)
      }
      wire(g,m.old,span(8,u=>at(.601+.056*u).ring(angle+.58,.016)),.004,4)
    }
  }
}

function trunk(k,head){
  const {p,m,pick,mid,full,skin,wire,disk,rivet,motion}=k
  const path=p?
    [[0,.033,.41,.312],[0,-.267,.659,.271],[0,-.598,.818,.235],[0,-.946,1.017,.191],[0,-1.203,1.274,.154],[0,-1.346,1.587,.117],[0,-1.293,1.819,.094],[0,-1.099,1.866,.088],[0,-1.024,1.721,.082]]:
    [[0,.027,.418,.323],[0,-.235,.693,.291],[0,-.418,.991,.255],[0,-.418,1.312,.226],[0,-.238,1.573,.194],[0,.115,1.716,.164],[0,.492,1.734,.144],[0,.741,1.89,.127],[0,.752,2.169,.122]]
  const at=spine(path), n=pick(18,9,6), segments=pick(16,12,8), pieces=4
  let g=head
  for(let j=0;j<pieces;j++){
    const pivot=at(j/pieces).point
    const hinge=joint(g,pivot,'Trunk '+j)
    g=node(hinge,mul(pivot,-1))
    const layer=(t,d)=>{
      const q=at(t)
      return span(n-1,(_,i)=>q.ring(i*tau/n,d*q.r))
    }
    const lo=j/pieces, hi=(j+1)/pieces
    skin(g,m.black,span(segments/pieces*2,u=>layer(lo+(hi-lo)*u,-.067)))
    for(let i=segments*lo;i<segments*hi;i++){
      const pos=v=>(i+v)/segments
      const outer=mid?[layer(pos(.051),-.041),layer(pos(.122),.072),layer(pos(.762),.047),layer(pos(.89),.029),layer(pos(.92),-.065)]:
        [layer(pos(.04),.04),layer(pos(.83),.04)]
      const armor=skin(g,p?(i>segments*.71?m.plate:m.shell):i%3?m.plate:m.dark,outer)
      if(mid)enamel(armor,n,(u,v)=>.594+.321*sin(PI*v)+.083*cos(tau*6*u))
      skin(g,p?m.gold:m.old,[layer(pos(.754),.05),layer(pos(.883),.061)])
      if(mid){
        const q=at(pos(.981))
        if(p||full)skin(g,p?m.glass:m.black,[layer(pos(.926),-.046),layer(pos(1.04),-.047)])
        if(p)wire(g,m.light,span(3,u=>q.ring(PI*(.42+.16*u),-.031*q.r)),q.r*.033,4)
        if(full)for(let t=0;t<6;t++){
          const a=(t+i%2*.5)*tau/6, q=at(pos(.7))
          const seam=span(3,v=>{
            const row=at(pos(.157+v*.58))
            return row.ring(a,row.r*(.069-v*.022))
          })
          wire(g,m.under,seam,q.r*.012,4)
          const d=unit(sub(q.ring(a+.114),q.point))
          rivet(g,q.ring(a+.114,q.r*.048),d,q.r*.046,p?m.old:m.gold)
        }
        if(full&&i<segments*.74){
          for(const s of sides){
            const slot=(u,v)=>{
              const q=at(pos(.164+.413*v))
              const angle=PI*.5+s*(.109+.148*u+.337*v)
              return q.ring(angle,q.r*(.083-v*.014))
            }
            k.patch(g,p?m.gold:m.black,slot,2,4,s<0)
            wire(g,p?m.trim:m.old,span(6,v=>slot(0,v)),.004,4)
          }
        }
        if(full)for(const s of sides){
          // Twin ribbed tendons run along the sides of each sleeve.
          const side=s<0?PI:0
          const cable=span(5,t=>{
            const q=at(pos(.093+t*.762))
            return q.ring(side+.06*sin(t*PI),q.r*(.097-.033*t))
          })
          wire(g,m.black,cable,q.r*.087,6)
          wire(g,p?m.gold:m.steel,cable.map(pt=>add(pt,[q.r*.057*s,0,0])),q.r*.049,5)
          for(const t of [1,4]){
            const f=at(pos(.093+t*.1524))
            disk(g,m.old,cable[t],f.axis,q.r*.103,q.r*.083,7)
          }
        }
      }
    }
    motion.push(({time,phase,breath,move,attack,style,recoil,brace})=>{
      // The base supports the load while a loose tip curls back toward
      // the tusks. Let the charge straighten the trunk before impact.
      const curl=(style===1?-.16:style===2?.118:style===3?.071:0)*(1-attack)*(1-.44*move)
      hinge.rotation.y=(j-.6)*curl*.74+(.052+j*.019)*sin(.92*breath-.71*j)+move*.052*sin(tau*phase-.63*j)
      const drive=attack-(.29+j*.086)*brace
      hinge.rotation.x=(.34+j*.72)*curl+(.054+j*.018)*cos(.85*breath-.61*j)+move*.062*cos(tau*phase-.75*j)+(p?-.144:.229)*drive-.062*recoil
      hinge.rotation.z=.051*cos(time*1.26-j*.29)+.049*move*sin(tau*phase-.764*j)-.056*recoil
    })
  }
  const tip=at(1)
  disk(g,m.plate,tip.point,tip.axis,tip.r*1.085,.061,n)
  disk(g,m.pit,add(tip.point,mul(tip.axis,.031)),tip.axis,tip.r*.784,.009,n)
  if(full){
    const end=(a,r,d)=>add(tip.ring(a,tip.r*(r-1)),mul(tip.axis,d))
    for(const r of [.61,.83,1])wire(g,r===.83?m.old:m.gold,span(n,u=>end(u*tau,r,.035)),.005,4)
    for(let i=0;i<8;i++){
      const angle=tau*i/8
      rivet(g,end(angle,.918,.038),tip.axis,.006)
      wire(g,i%2?m.trim:m.glass,span(3,u=>end(angle+.55*u,.698,.037)),.007,4)
    }
    for(const s of sides)disk(g,m.dark,end(s>0?0:PI,.326,.037),tip.axis,tip.r*.227,.004,9)
  }
}

function ear(k,head,s){
  const {p,m,pick,mid,full,wire,patch,hub,lotus,rod,rivet,motion}=k
  const pivot=[s*.471,.189,-.068], hinge=joint(head,pivot,s===1?'Left ear':'Right ear')
  const g=node(hinge,mul(pivot,-1))
  const edge=p?[[.571,.379,-.772],[.889,.227,-1.021],[1.029,-.079,-1.236],[1.101,-.346,-1.185],[1.14,-.551,-.937],[1.164,-.807,-.804],[1.099,-.743,-.464],[1.041,-.826,-.229],[.821,-.526,-.051],[.686,-.197,.017]]:
    [[.622,.341,-.311],[1.039,.521,-.522],[1.391,.486,-.681],[1.642,.242,-.81],[1.681,-.071,-.873],[1.626,-.325,-.901],[1.458,-.532,-.805],[1.194,-.717,-.662],[.941,-.784,-.431],[.683,-.486,-.174]]
  const subdivisions=p?4:8
  const face=(u,v,d=0)=>{
    const q=cat(edge,u)
    const [x,y,z]=mix([.526+.116*sin(u*PI),.306-.399*u,-.258+.33*u],q,v)
    const ridge=sin(v*PI)*(.205+.035*cos(2*PI*u*subdivisions))
    return [s*(x+ridge+d),y+(.183-.144*u)*sin(v*PI),z+ridge*.43+d]
  }
  const seg=pick(48,12,6)
  const shell=patch(g,m.shell,face,seg,pick(16,4,2),s===-1)
  enamel(shell,seg+1,(u,v)=>.68+.24*sin(PI*v)-.091*cos(tau*subdivisions*u))
  chasing(k,shell,seg+1)
  wire(g,m.gold,span(seg,u=>face(u,1,.004)),p?.034:.025)
  if(!mid){
    if(p)lotus(g,face(.596,.716,.069),.173,unit([s,.078,.308]))
    else for(let i=1;i<7;i++){
      const tip=face(i/7,1)
      rod(g,m.dark,tip,add(tip,mul(unit(sub(tip,pivot)),.213)),.064,.002)
    }
  }
  if(mid){
    const trim=(u,v)=>face(u,.894+.066*v,.012)
    patch(g,p?m.gold:m.old,trim,seg,1,false)
    wire(g,m.trim,span(seg,u=>face(u,.87,.013)),.01)
    if(p) {
      lotus(g,face(.596,.716,.053),.176,unit([s,.078,.308]))
      bell(k,g,face(.955,.672),.098)
      if(full){
        for(const j of [1,2,3]){
          wire(g,m.gold,span(14,t=>face(j*.25+.015,.22+t*.673,.009)),.008)
          for(let i=1;i<5;i++){
            const a=face(j*.25+.033,.24+i*.13,.004)
            rivet(g,a,unit([s,.25,.5]),.012,m.old)
          }
        }
      }
    }
    for(let j=0;j<=subdivisions;j++){
      const t=j/subdivisions
      wire(g,j===0||j===subdivisions?m.gold:p?m.under:m.dark,span(pick(11,5),u=>face(t,u,.014)),p?.013:.026)
      if(!p&&j>0){
        const o=face(t,1), axis=unit(sub(o,pivot))
        rod(g,m.dark,o,add(o,mul(axis,.239)),.061,.002)
        if(full)rod(g,m.steel,add(o,mul(axis,.086)),add(o,mul(axis,.239)),.042,.002)
        if(full)rod(g,m.gold,o,add(o,mul(axis,.045)),.063,.044)
        if(full){
          wire(g,m.old,span(10,u=>face(t,u,.036)),.009)
          for(let i=0;i<4;i++)rivet(g,face(t,.381+i*.193,.041),unit([s,0,1]),.016,m.trim)
        }
      }
      if(full&&j<subdivisions){
        const motif=span(16,u=>face((j+.5-.41*cos(u*tau))/subdivisions,.916+.03*sin(u*tau),.023))
        wire(g,p?m.old:m.trim,motif,.006,4)
        if(!p||j!==2){
          const crest=(u,v)=>face((j+.5+.25*(2*u-1)*sin(PI*v))/subdivisions,.62+.209*v,.011)
          patch(g,p?m.plate:m.old,crest,2,7,s<0)
          for(const f of [0,1])wire(g,m.gold,span(7,t=>crest(f,t)),.004,4)
          wire(g,p?m.gold:m.trim,span(6,t=>crest(.5,.066+.647*t)),.005,4)
        }
      }
    }
    if(full)wire(g,p?m.plate:m.under,span(seg,u=>face(u,.984,-.028)),.039)
  }
  hub(g,pivot,mul(X,s),.139,!p)
  motion.push(({phase,breath,move,attack,style,recoil,brace})=>{
    const fan=(style===1?.166:style===2?-.095:style===3?.057:0)*(1-attack)
    const flick=(.5+.5*cos(1.149*breath+s*.263))**9
    hinge.rotation.y=s*(fan+.077*sin(breath+s*.37)+.072*move*cos(phase*tau)+.132*attack-.113*brace-.152*flick+.142*recoil)
    hinge.rotation.z=s*(.041*sin(breath+.6)+.055*flick-.061*attack+.036*move*cos(phase*tau*2-.42))
  })
}
function crown(k,g){
  const {p,m,pick,full,mid,patch,wire,relief,loft,oval,rivet}=k
  const dome=(u,v,d=0)=>{
    const a=(2*u-1)*1.924
    const theta=.124+v*1.47
    const radius=sin(theta)*(.687+.014*cos(a*6)+d)
    const point=(.111*max(0,1-abs(a)*1.38)+.053*cos(a*6.21))*v*v
    return [radius*sin(a),.233+(.463+d)*cos(theta)-point,radius*cos(a)+.027]
  }
  const seg=pick(34,16,8)
  const helmet=patch(g,p?m.cloth:m.shell,dome,seg,pick(12,6,3),true)
  if(full)enamel(helmet,seg+1,(u,v)=>.406+.287*sin(v*PI)+.106*cos((u-.5)*25))
  wire(g,m.gold,span(seg,u=>dome(u,1,.007)),.027)
  if(mid){
    wire(g,m.trim,span(seg,u=>dome(u,.926,.008)),.012)
    for(const s of sides){
      const surface=(u,v,d=.019)=>dome(.5+s*u*.5,v,d)
      if(p) {
        const curls=[
          [[.002,.73],[.073,.622],[.268,.564],[.493,.65],[.641,.738],[.81,.722],[.884,.611],[.825,.532],[.771,.604]],
          [[.111,.599],[.196,.444],[.228,.292],[.133,.193],[.076,.303]],
          [[.258,.571],[.384,.447],[.539,.419],[.625,.496],[.584,.544],[.533,.491]],
          [[.182,.589],[.309,.695],[.391,.722],[.432,.693],[.409,.636],[.375,.679]],
        ]
        for(const curve of curls.slice(0,full?4:2)){
          wire(g,m.gold,span(pick(23,8),v=>surface(...cat(curve,v))),.021)
          if(full)wire(g,m.trim,span(23,v=>surface(...cat(curve,v),.038)),.006)
        }
        if(full){
          for(const [x,y,a,h] of [[.251,.487,.58,.211],[.262,.56,.06,.23],[.696,.702,-2.79,.257],[.623,.434,-2.61,.216]]){
            const frond=(u,v)=>{
              const width=.046*(u*2-1)*sin(PI*v)
              return surface(x+sin(a)*h*v+width*cos(a),y-cos(a)*h*v+width*sin(a),.019+.013*sin(PI*u)*sin(PI*v))
            }
            patch(g,m.gold,frond,2,7,s<0)
            wire(g,m.trim,span(7,t=>frond(.5,t)),.005,4)
          }
          for(let j=0;j<9;j++){
            const x=.106+j*.098
            const bud=span(10,t=>surface(x+.036*sin(t*tau),.858+.039*cos(t*tau)))
            wire(g,m.gold,bud,.006,4)
          }
        }
      }else{
        for(let j=0;j<3;j++){
          const edge=j*.211+.268
          const shield=(u,v)=>surface(.97*u,edge+.237*v-.081*sin(PI*u*1.71)+.029*cos(u*PI*6),.036+.054*v)
          patch(g,j===1?m.shell:m.edge,shield,pick(15,7),3,false)
          wire(g,m.old,span(pick(15,7),u=>shield(u,1)),.015)
          if(full){
            for(let i=0;i<4;i++) {
              const q=shield(.134+i*.251,.794)
              rivet(g,q,unit([q[0],q[1]-.22,q[2]]),.015)
            }
            wire(g,m.dark,span(9,v=>shield(.272,v)),.008)
            wire(g,m.dark,span(9,v=>shield(.731,v)),.008)
            for(let i=0;i<4;i++){
              const x=.334+i*.105
              wire(g,m.gold,span(4,t=>shield(x+.048*t,.525+.201*t)),.006,4)
            }
          }
        }
      }
      if(full)for(let i=0;i<12;i++){
        const o=surface(.072+i*.079,.964,.018)
        rivet(g,o,unit([o[0],.14,o[2]]),.013)
      }
    }
  }
  const crest=node(g,[0,.326,p?.668:.714],[-.38,0,0])
  relief(crest,m.gold,[[0,-.206],[-.141,-.043],[0,.217],[.141,-.043]],.048,.113,m.trim)
  if(p){
    relief(crest,m.glass,[[0,-.136],[-.093,-.027],[0,.104],[.093,-.027]],.066,.097)
    oval(crest,m.light,[0,-.016,.069],[.052,.067,.019],pick(12,6,4))
  }else if(mid)k.lotus(crest,[0,-.03,.061],.104)
  loft(g,p?m.gold:m.dark,[[.622,.198],[.683,.191],[.714,.104],[.803,.053],[.887,.006]],pick(17,8,5))
}
function face(k,head) {
  const {p,m,pick,full,mid,shell,oval,hub,relief,wire,sweep,rod}=k
  shell(head,m.dark,[[-.718,.355,.291,.048],[-.424,.528,.494,.069],[-.106,.622,.582,.006],[.211,.556,.517,-.009],[.363,.486,.416,-.007],[.476,.376,.342,-.041],[.541,.169,.214,-.052]],pick(26,13,8),.87)
  oval(head,m.plate,[0,-.281,.216],[.471,.263,.311],pick(19,9,5))
  crown(k,head)
  for(const s of sides){
    const cheek=frame(head,[s*.424,-.106,.282],[s*.551*s,0,-s*.834],Y)
    relief(cheek,p?m.shell:m.plate,[[s*-.097,.162],[s*.249,.144],[s*.259,-.138],[s*.041,-.255],[s*-.139,-.046]],.101,.11,m.steel)
    if(mid)hub(head,[s*.589,-.123,.011],mul(X,s),.149)
    const eye=frame(head,[s*.366,.074,.445],[.763,0,-s*.646],Y)
    const socket=[[-.139,.042],[-.091,-.054],[.015,-.091],[.124,-.033],[.169,.064],[.054,.096]]
    relief(eye,m.black,socket.map(([x,y])=>[s*x,y]),.066,.125,m.plate)
    relief(eye,m.glass,socket.map(([x,y])=>[.67*s*x,y*.657]),.079)
    oval(eye,m.light,[0,-.005,.089],[.062,.031,.014],pick(11,6,4),[0,0,s*.253])
    if(full)aperture(k,eye,s,true)
    if(mid){
      sweep(eye,m.shell,[[-.191*s,.029,.065,.036],[-.047*s,.111,.071,.064],[.162*s,.136,.071,.072],[.272*s,.101,.014,.028]])
      wire(eye,m.gold,[[s*-.147,.05,.102],[s*-.033,.064,.121],[s*.166,.091,.102]],.011)
      if(!p)rod(head,m.steel,[s*.414,.387,.21],[s*.581,.847,.103],.124,.003)
      if(p){
        wire(head,m.gold,[[.651*s,.254,.196],[.688*s,.056,.198],[.681*s,-.086,.222]],.025)
        bell(k,head,[s*.681,-.079,.222],.102)
      }
      if(full){
        wire(eye,m.old,[[s*-.132,.014,.094],[s*-.076,-.047,.091],[s*.038,-.074,.084],[s*.143,-.03,.078]],.009)
        for(const t of [-1,0,1])k.rivet(eye,[s*(.047+t*.065),.109+t*.011,.143],[0,0,1],.012,m.trim)
        if(!p){
          const root=[s*.409,.363,.212],tip=[s*.581,.847,.103],axis=unit(sub(tip,root))
          for(const u of [.13,.3,.38])k.disk(head,u===.3?m.old:m.gold,mix(root,tip,u),axis,.143*(1-u),.024,11)
          sweep(head,m.dark,[[s*.227,-.013,.534,.036],[s*.273,-.129,.511,.056],[s*.354,-.174,.477,.015]])
        }
        for(let j=0;j<3;j++)wire(head,m.old,span(11,t=>cat([[s*.267,-.388,.077],[s*.389,-.623,-.161],[s*.401,-.648,-.375],[s*.43,-.454,-.611]],t).map((v,i)=>v+(i===0?j*s*.04:0))),.018)
      }
    }
    ear(k,head,s)
    tusk(k,head,s)
    if(!p)tusk(k,head,s,true)
  }
  trunk(k,head)
}

function barrel(k){
  const {p,m,pick,body,mid,full,shell,rod,hub,wire,patch,oval,rivet,sweep,lotus,motion}=k
  const sections=[[-1.883,.192,.293,1.98],[-1.794,.461,.521,1.981],[-1.563,.725,.719,2.004],[-1.167,.813,.836,1.977],[-.777,.786,.842,1.949],[-.373,.825,.853,1.919],[.041,.812,.877,1.931],[.581,.825,.881,1.952],[.981,.854,.843,1.984],[1.314,.729,.718,2.054],[1.579,.517,.536,2.222]]
  shell(body,m.dark,sections,pick(24,12,8),.872)
  const flank=(t,a,d=0)=>{
    const [z,w,h,y]=cat(sections,t)
    return [(w+d)*sin(a),y+(h+d)*cos(a),z]
  }
  const count=pick(9,5,3)
  for(let j=0;j<count;j++){
    const belt=(u,v,d=0)=>flank((j+.042+.925*u)/count,tau*v,.042+d+.043*(1-u))
    patch(body,j%3===0?m.plate:m.black,belt,1,pick(20,10,6),true)
    if(mid){
      patch(body,m.under,(u,v)=>belt(.023+.081*u,v,.008),1,pick(20,10),true)
      if(full)wire(body,m.old,span(20,v=>belt(.026,v,.009)),.012)
    }
  }
  for(const s of sides){
    const side=mul(X,s)
    for(const f of sides){
      const o=[s*.531,1.963,f*1.061]
      oval(body,m.dark,o,[.419,.568,.54],pick(17,9,5))
      const a=f===1
      const top=(u,v,d=0)=>{
        const angle=s*(.196+v*(1.438+.246*(1-abs(2*u-1))+.149*cos(PI*u*4)))
        const t=(a?.651:.069)+.295*u
        const pt=flank(t,angle,.082+.116*v+d)
        pt[2]+=(u-.5)*(.149*v)
        return pt
      }
      const guard=patch(body,a?m.shell:p?m.plate:m.shell,top,pick(24,8,4),pick(12,4,2),s===1)
      enamel(guard,pick(25,9,5),(u,v)=>.716+.263*sin(v*PI)+.091*cos(u*PI*4))
      if(a||!p)chasing(k,guard,25)
      wire(body,m.gold,span(pick(18,8,4),u=>top(u,1)),.023)
      if(mid){
        hub(body,[s*.916,1.862,1.031*f],side,.216,p)
        patch(body,p?m.shell:m.plate,(u,v)=>top(u,v*.563,.05),pick(16,7),3,s===1)
        wire(body,m.under,span(pick(18,8),u=>top(u,.552,.055)),.023)
        if(!a)lotus(body,top(.668,.741,.035),.157,side)
        if(full)for(let j=0;j<7;j++){
          const u=.061+.149*j
          rivet(body,top(u,.932,.013),side,.022)
          wire(body,m.under,span(10,v=>top(u,.558+v*.431,.012)),.007)
        }
      }
    }
    for(const f of sides) {
      const belt=(u,v,d=0)=>flank(.546+f*.144+.037*(u-.5),s*(.325+v*2.683),.144+d)
      patch(body,m.hide,belt,1,pick(16,8,4),s===1)
      if(mid)for(const edge of [0,1])wire(body,m.gold,span(pick(16,8),v=>belt(edge,v,.02)),.016)
      if(full){
        for(let i=0;i<6;i++)rivet(body,belt(.5,.19+.085*i,.027),side,.022)
        for(const u of [0,1])wire(body,m.old,span(10,t=>flank(.545+f*(.154+.154*t),s*(1.612+t*.292+.262*sin(PI*t)),.196+u*.038)),.012)
      }
    }
    barding(k,body,s,[.907,2.731,-.149],1.064,1.394,true)
    if(mid)for(const f of sides){
      const z=f===1?.548:-.952
      const flap=(u,v,d=0)=>[s*(.928+.136*v+d),2.753-(.623+.086*sin(PI*u))*v,z+(f===1?.336:.447)*(.5-u)]
      patch(body,m.cloth,flap,mid?5:2,2,s===1)
      wire(body,m.gold,span(6,u=>flap(u,1,.017)),.022)
      if(full){
        for(const u of [.022,.978])wire(body,m.gold,span(7,v=>flap(u,v,.009)),.013)
        for(let j=0;j<4;j++)rivet(body,flap(.508,.143+j*.113,.014),side,.023)
      }
      if(p)bell(k,body,flap(.5,1.082),.063)
      else hub(body,flap(.5,.65),side,.142)
    }
  }
  if(mid){
    const tailPlate=frame(body,[0,2.063,-1.856],[-1,0,0],Y)
    const shield=[[-.353,.229],[0,.422],[.353,.229],[.372,-.059],[.147,-.292],[0,-.333],[-.147,-.292],[-.372,-.059]]
    k.relief(tailPlate,p?m.shell:m.plate,shield,.061,.101)
    hub(tailPlate,[0,.031,.056],[0,0,1],.177,p)
    if(full){
      for(const s of sides){
        wire(tailPlate,m.old,[[s*.022,.314,.066],[s*.231,.191,.066],[s*.29,-.014,.066],[s*.102,-.227,.066]],.016)
      }
      k.lotus(tailPlate,[0,.251,.072],.097)
    }
  }
  const tail=joint(body,[0,2.113,-1.835],'Tail')
  const hair=[[0,0,0,.076],[0,-.22,-.262,.067],[.037,-.615,-.376,.044],[.21,-.957,-.451,.038],[.248,-1.08,-.478,.02]]
  sweep(tail,m.dark,span(pick(14,7,4),u=>cat(hair,u)))
  if(mid)for(let j=0;j<7;j++){
    const a=cat(hair,.038+.118*j),b=cat(hair,.121+.118*j)
    rod(tail,m.plate,a,b,a[3]*1.3,b[3]*1.3)
  }
  for(const s of sides)sweep(tail,p?m.gold:m.shell,[[.217,-.99,-.476,.027],[.27+s*.021,-1.178,-.539,.046],[.3+s*.038,-1.401,-.667,.004]])
  motion.push(({breath,move})=>{
    tail.rotation.z=.23*sin(breath*1.43)
    tail.rotation.x=.09*cos(breath)+move*.22
  })
}
export function howdah(k){
  const head=joint(k.body,[0,2.342,1.748],'Gaja')
  barrel(k)
  face(k,head)
  fort(k)
  k.motion.push(({phase,breath,move,attack,style,recoil,brace})=>{
    const bearing=(style===1?.117:style===2?-.125:style===3?.074:0)*(1-attack)
    head.rotation.x=bearing*.69+.029*cos(breath)+.055*move*sin(phase*tau*2)+(attack-.47*brace)*(k.p?-.193:.142)-.064*recoil
    head.rotation.y=bearing+.049*sin(breath*.71)+move*.029*cos(phase*tau)+.046*recoil
    head.rotation.z=.017*sin(breath*.97)-.036*move*sin(phase*tau-.25)-.079*recoil
    head.position.z=1.748+.189*attack-.074*brace-.083*recoil
  })
}
