import {PI,tau,sin,cos,abs,sides,X,Z,mul,sub,offset,node,joint,along,span,cat} from './beasts-forge.mjs'
import {enamel} from './beasts-inlay.mjs'

// A shared body scale for the lancers and the tower crews. The waist,
// rib cage and shoulders change cross-section beneath the outer shell.
const ribs=[
  [-.043,.193,.142,-.016],[.074,.194,.154,-.012],[.159,.179,.133,-.007],
  [.239,.169,.129,0],[.352,.198,.146,.005],[.458,.229,.163,.009],
  [.526,.249,.157,.012],[.588,.234,.138,.016],[.641,.161,.104,.023],
  [.674,.093,.078,.026],[.721,.074,.067,.027]
]
function chest(a,t,d=0){
  const [y,w,h,z]=cat(ribs,t)
  const x=sin(a),c=cos(a)
  const pec=.021*(1-cos(4*a))*Math.exp(-(((y-.502)/.071)**2))
  return [x*(w+d),y,z+c*(h+d+pec)]
}

export function cuirass(k,g,guard=false,lead=false){
  const {p,m,mid,full,pick,patch,wire}=k
  if(guard){
    g=node(g,[0,.138,0])
    g.scale.set(.214,.184,.231)
  }
  const rich=full&&(!guard||lead)
  const n=guard?(lead?16:10):pick(28,10,6)
  const steps=guard?(lead?12:7):pick(24,9,5)
  const body=k.skin(g,m.dark,span(steps,v=>span(n-1,(_,i)=>chest(i*tau/n,v))),{cap:true})
  enamel(body,n,(u,v)=>.516+.259*sin(PI*v)+.186*cos(u*tau))
  // Cuirass sweeps up beneath the arm, leaving the centre point over
  // the abdomen. Each successive lame overlaps that point.
  const plate=(u,v,d=0)=>{
    const a=(u-.5)*3.85
    const c=cos(a),x=sin(a)
    const t=.389+.367*v+.103*x*x*(1-.711*v)
    return chest(a,t,.027+.019*c*c+.014*(1-v)+.008*cos(a*6)+d)
  }
  const cols=guard?(lead?14:8):pick(24,9,5)
  const shell=patch(g,p?m.shell:m.plate,plate,cols,guard?5:pick(12,4,2))
  enamel(shell,cols+1,(u,v)=>.613+.279*sin(PI*v)+.14*cos(u*PI*4))
  if(!mid)return
  for(const edge of [0,1]){
    patch(g,m.gold,(u,v)=>plate(u,edge+(edge?-.071:.071)*v,.004),cols,1,edge===1)
    if(rich)wire(g,m.old,span(cols,u=>plate(u,edge,.005)),.007,4)
  }
  if(guard&&!lead){
    k.oval(g,m.gold,plate(.5,.491,.008),[.054,.065,.016],7)
    return
  }
  const crest=plate(.5,.498,.044)
  k.lotus(g,crest,guard?.069:.084)
  if(!guard){
    for(let i=0;i<4;i++){
      const surface=(u,v,d=0)=>{
        const c=cos(tau*u)
        return chest(tau*u,.105+.079*(i+v)-.026*c,.024+.019*(1-v)+.009*c*c+d)
      }
      const band=patch(g,i===0?m.hide:m.plate,surface,n,full?4:2)
      enamel(band,n+1,(u,v)=>.651+.191*sin(v*PI)+.123*cos(tau*u))
      wire(g,m.gold,span(n,u=>surface(u,0,.006)),i===0?.012:.008,4)
      if(full){
        patch(g,m.under,(u,v)=>surface(u,0,-.056*v),n,1)
        for(const s of sides){
          const edge=span(9,v=>surface(s*(.11-.018*v),v,.007))
          wire(g,m.old,edge,.004,4)
          k.rivet(g,surface(s*.084,.413,.006),[s*.453,0,.891],.009)
        }
      }
    }
    k.hub(g,[0,.084,.191],Z,.06,p)
  }
  if(!rich)return
  for(const s of sides){
    const wing=(u,v,d=0)=>plate(.5+s*(.073+.258*u),.161+.418*u+.188*v*sin(u*PI),d)
    patch(g,p?m.plate:m.shell,(u,v)=>wing(u,v,.009),11,4,s<0)
    for(const v of [0,1])wire(g,v?m.gold:m.old,span(11,u=>wing(u,v,.014)),.005,4)
    for(let i=0;i<5;i++){
      const a=.5+s*(.055+.071*i)
      k.rivet(g,plate(a,.104,.005),[sin((a-.5)*3.85),0,cos((a-.5)*3.85)],.008)
    }
    if(guard)continue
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

const bicep=[[.914,1.034],[1.055,1.192],[1.012,1.149],[.926,1.057],[.841,.892],[.763,.825]]
const elbow=[[.947,1.01],[1.043,1.117],[.981,1.059],[.843,.969],[.747,.792],[.657,.718]]
const thigh=[[1.073,1.187],[1.116,1.169],[1.007,1.113],[.934,1.047],[.843,.975],[.768,.813]]
export function limb(k,g,a,b,r,s,role,guard=false){
  const {m,p,full,mid,pick,wire,patch}=k
  const o=along(g,a,b),l=Math.hypot(...sub(a,b))
  const n=guard?7:pick(14,6,4)
  const profile=role==='thigh'?thigh:role==='arm'?bicep:elbow
  const metal=role==='shin'||role==='arm'?m.plate:m.shell
  const line=(u,t,d=0)=>{
    const [x,z]=cat(profile,t),angle=u*tau
    return [r*(x+d)*sin(angle),l*t,r*((z+d)*cos(angle)+.12*sin(PI*t))]
  }
  k.oval(g,m.dark,a,[r,r*1.031,r],guard?6:pick(10,6,4))
  const body=k.skin(o,role==='thigh'?m.cloth:m.dark,span(guard?5:pick(9,4,2),v=>span(n-1,(_,i)=>line(i/n,v))),{cap:true})
  enamel(body,n,(u,v)=>.728+.114*cos(3*tau*u)+.099*sin(PI*v))
  const plate=(u,v,d=0)=>line(u,.093+.729*v+(.051+.054*v)*cos(2*tau*u),.111+.059*sin(PI*v)+d)
  const vambrace=patch(o,metal,plate,n,guard?3:pick(7,3,1))
  enamel(vambrace,n+1,(u,v)=>.64+.238*sin(PI*v)+.144*cos(tau*4*u))
  if(!mid)return
  for(const t of [0,1]){
    patch(o,m.gold,(u,v)=>plate(u,t+(t?-.109:.109)*v,.018),n,1,t===1)
    if(full&&!guard)patch(o,m.under,(u,v)=>plate(u,t,-v*.226),n,1,t===0)
  }
  if(guard||!full)return
  k.hub(g,offset(a,s*r*.866,0,0),mul(X,s),r*.417)
  for(let i=0;i<4;i++){
    const theta=i*PI*.5
    const shield=(u,v)=>plate(.25*i+.163*(u-.5)*(.987-.341*v),.115+v*(.622+.119*sin(PI*u)),.033+.147*sin(u*PI))
    patch(o,i%2?m.plate:p?m.shell:m.dark,shield,5,6)
    wire(o,m.gold,span(7,v=>shield(.5,v)),r*.032,4)
    wire(o,m.old,span(5,u=>shield(u,1)),r*.035,4)
    k.rivet(o,shield(.5,.811),[sin(theta),0,cos(theta)],r*.077)
  }
}

// A raised visor leaves the rider's face readable while at rest. It
// pivots on the temples and locks over the nasal ridge in a charge.
export function visor(k,h){
  const {m,p,pick,mid,full,wire,patch}=k
  const hinge=joint(h,[0,.029,0],'Visor')
  const n=pick(22,8,4)
  const shape=(u,v,d=0)=>{
    const x=u*2-1,edge=abs(x)
    return [x*(.081+.047*v),-.164+.159*v+.051*edge*(1-.558*v),
      .132+.057*v-.101*x*x+.012*(1-edge)+d]
  }
  const plate=patch(hinge,p?m.shell:m.plate,shape,n,pick(8,3,2))
  enamel(plate,n+1,(u,v)=>.553+.367*sin(v*PI)+.178*cos(PI*4*u))
  patch(hinge,m.pit,(u,v)=>shape(u,.691+.276*v,.005),n,1)
  patch(hinge,m.light,(u,v)=>shape(u,.763+.108*v,.008),n,1)
  if(mid){
    wire(hinge,m.gold,span(n,u=>shape(u,.978,.005)),.006)
    wire(hinge,m.old,span(n,u=>shape(u,.014,.003)),.004)
    for(const s of sides){
      const side=s===1?1:0
      wire(hinge,m.plate,[[s*.116,0,.012],shape(side,.813),shape(side,.567)],.013)
      if(full){
        wire(hinge,m.old,span(9,v=>shape(.5+.256*s*(1-v),.01+.671*v,.005)),.004)
        for(let i=0;i<3;i++)wire(hinge,m.dark,span(4,u=>shape(.5+s*(.122+.211*u),.203+.131*i+.112*u,.004)),.003)
        k.rivet(hinge,shape(.5+s*.424,.516,.002),[s*.641,0,.741],.007)
      }
    }
  }
  k.motion.push(({move,attack,brace})=>{
    const t=Math.min(1,Math.max(move*1.43,attack*2.17,brace*1.49))
    hinge.rotation.x=-1.128*(1-t*t*(3-2*t))
  })
}
