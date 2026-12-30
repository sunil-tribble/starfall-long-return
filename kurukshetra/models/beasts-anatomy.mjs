import {PI,tau,sin,cos,abs,max,sides,Y,Z,sp,offset,cat,span,frame} from './beasts-forge.mjs'
import {enamel} from './beasts-inlay.mjs'

const bell=(x,c,r)=>Math.exp(-(((x-c)/r)**2))

// Dorsal and ventral outlines are independent. The narrow saddle dips
// between the loin and withers, and the brisket drops between the legs.
const horse=[
  [-1.344,.114,1.533,1.212],[-1.257,.292,1.712,1.026],[-1.038,.381,1.826,.923],
  [-.79,.403,1.805,.924],[-.544,.32,1.726,1.01],[-.327,.319,1.681,.918],
  [.027,.353,1.693,.827],[.377,.335,1.795,.821],[.662,.405,1.891,.848],
  [.921,.366,1.837,.947],[1.134,.132,1.681,1.162]
]
const elephant=[
  [-1.894,.215,2.281,1.601],[-1.773,.512,2.53,1.38],[-1.556,.72,2.749,1.214],
  [-1.143,.811,2.835,1.19],[-.768,.776,2.806,1.138],[-.403,.822,2.801,1.028],
  [.042,.837,2.81,1.013],[.532,.825,2.851,1.074],[.946,.861,2.863,1.113],
  [1.269,.723,2.788,1.307],[1.623,.489,2.73,1.651]
]
export function torso(k,large){
  const {body,p,m,mid,full,pick,patch,wire}=k
  const scale=large?1.9:1
  const flank=(u,a,d=0)=>{
    const [z,w,top,base]=cat(large?elephant:horse,u)
    const t=sin(a),c=cos(a),v=abs(t)
    const hip=bell(u,.248-.043*c,.126),rib=bell(u,.573,.148),scapula=bell(u,.819-.061*c,.109)
    const width=w+scale*(.043*hip+.039*scapula-.024*bell(u,.391,.054)+.009*rib*cos(56*u+3*c))*v*v
    const h=(top-base)*.5
    return [sp(t,.92)*(width+d),(top+base)*.5+(h+d)*sp(c,.957)+scale*(.067*bell(u,.407,.094)-.04*scapula)*t*t,z]
  }
  const n=pick(28,12,7)
  const volume=k.skin(body,m.dark,span(pick(41,15,10),u=>span(n-1,(_,i)=>flank(u,tau*i/n))),{reverse:true,cap:true})
  enamel(volume,n,(u,v)=>.655+.216*cos(u*tau)+.174*sin(v*PI))
  if(!mid)return flank
  const count=full?7:4
  for(let i=0;i<count;i++){
    const sweep=(u,v,d=0)=>{
      const a=PI+(u-.5)*4.54
      return flank(.288+.446*(i+.99*v)/count+.031*cos(a)+.008*sin(a*4),a,(.014+.028*(1-v)+d)*scale)
    }
    const shell=patch(body,i%3===1?m.plate:m.dark,sweep,pick(24,10),pick(4,2),true)
    enamel(shell,pick(25,11),(u,v)=>.53+.31*sin(PI*v)+.104*sin(PI*u))
    if(full)wire(body,m.old,span(24,u=>sweep(u,.046,.002)),.005*scale)
  }
  // Paired girth straps sit outside the overlapping abdominal plates.
  for(const t of [.459,.66]){
    const strap=(u,v,d=0)=>flank(t+.029*(v-.5)+.021*cos(tau*u),tau*u,(.05+d)*scale)
    patch(body,m.hide,strap,pick(32,14),2,true)
    if(!full)continue
    for(const v of [.058,.942])wire(body,m.old,span(32,u=>strap(u,v,.005)),.004*scale)
    for(const s of sides){
      const pos=strap(s*.295,.5,.009)
      const tab=frame(body,pos,[0,0,-s],Y)
      wire(tab,m.gold,[[-.054,-.062,0],[-.054,.062,0],[.054,.062,0],[.054,-.062,0],[-.054,-.062,0]],.009)
      wire(tab,m.trim,[[0,.062,.01],[0,-.033,.018]],.007)
      k.rivet(tab,[0,-.088,.015],Z,.012)
    }
  }
  return flank
}

export function horseBreast(k){
  const {body,p,m,mid,full,pick,wire,patch}=k
  const plate=(u,v,d=0)=>{
    const x=2*u-1,t=abs(x),edge=t**1.45
    const w=.231+.081*v-.046*v*v
    return [x*w,.902+.568*v+edge*(.299-.231*v)-.021*sin(v*PI),
      1.113+.098*v-.117*edge+.045*sin(PI*v)+d]
  }
  const n=pick(24,10,5)
  const shell=patch(body,p?m.cloth:m.shell,plate,n,pick(12,4,2))
  enamel(shell,n+1,(u,v)=>.532+.391*sin(PI*u)+.162*sin(PI*v))
  if(mid){
    for(const v of [0,.096,.98]){
      wire(body,v===0?m.gold:m.old,span(n,u=>plate(u,v,.012)),v===0?.012:.007)
    }
    for(const s of sides){
      const a=s>0?1:0
      patch(body,m.plate,(u,v)=>plate(a,v,-.169*u),2,6,s<0)
      wire(body,m.gold,span(10,v=>plate(a,v,.009)),.009)
      if(full){
        for(let j=0;j<9;j++){
          const pt=plate(.5+s*(.03+.052*j),0,.004)
          k.sweep(body,m.gold,[[...pt,.009],[...offset(pt,0,-.029,-.003),.006],[...offset(pt,.003*s,-.062,-.02),.012]],4)
        }
        for(const v of [.751,.805])wire(body,m.gold,span(12,u=>plate(.5+s*.488*u,v-.122*cos(u*PI),.018)),.009)
        for(let i=0;i<7;i++)k.rivet(body,plate(.5+s*(.047+.072*i),.163,.008),Z,.012)
      }
    }
    k.lotus(body,plate(.5,.405,.016),.1)
  }
  k.hub(body,plate(.5,.838,.022),Z,.121,p)
}

// Volumes at the temples turn into the cheek pads at the roots of the
// tusks. A double dome leaves a channel beneath the central head plate.
export function cranium(k,g){
  const {m,pick}=k
  const rows=[[-.886,.35,.354,.06],[-.547,.535,.521,.053],[-.223,.624,.607,.027],
    [.019,.616,.573,-.006],[.253,.532,.533,-.043],[.423,.434,.424,-.072],[.525,.267,.337,-.084],[.566,.097,.198,-.097]]
  const n=pick(32,13,8)
  const mesh=k.skin(g,m.dark,span(pick(31,12,7),t=>{
    const [z,w,h,y]=cat(rows,t)
    return span(n-1,(_,i)=>{
      const a=tau*i/n,f=abs(sin(a)),c=cos(a)
      const jaw=bell(t,.674,.208)*bell(c,-.398,.317),temple=bell(t,.415,.302)*bell(c,.6,.384)
      return [sp(sin(a),.92)*(w+.054*jaw+.023*temple),
        y+h*sp(c,.919)+.085*bell(f,.434,.312)*max(0,c)-.037*jaw,z+.049*jaw]
    })
  }),{reverse:true,cap:true})
  enamel(mesh,n,(u,v)=>.713+.249*cos(tau*u)+.121*sin(v*PI))
}
