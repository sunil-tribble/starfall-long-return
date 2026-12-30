import {PI,tau,sin,cos,abs,min,max,sides,X,Y,mul,offset,node,joint,span,cat} from './beasts-forge.mjs'
import {atelier} from './faces-atelier.mjs'
import {groom,growth} from './faces-hair-guides.mjs'
import {strands} from './faces-strands.mjs'
import {livery} from './armor-cloth-weave.mjs'
import {enamel} from './beasts-inlay.mjs'

export function bell(k,g,p,r){
  const {loft,wire,disk,m,pick,mid,full}=k
  const swinging=full&&r>.085
  const n=pick(13,6,5), brass=swinging?joint(g,p,'Pendent bell'):node(g,p)
  brass.scale.setScalar(r)
  loft(brass,m.gold,[[-2.15,1],[-1.89,.97],[-1.6,.79],[-.74,.63],[-.4,.44],[-.3,.21]],n)
  if(!mid)return
  disk(brass,m.black,[0,-2.16,0],Y,.88,.1,n)
  disk(brass,m.trim,[0,-2,0],Y,1.032,.17,n)
  disk(brass,m.old,[0,-2.22,0],Y,.214,.27,n)
  wire(brass,m.gold,[[-.12,-.34,0],[-.19,.02,0],[0,.22,0],[.19,.02,0],[.12,-.34,0]],.093)
  if(full)for(const y of [-1.6,-.78,-.58])disk(brass,m.trim,[0,y,0],Y,.57+(-y-.56)*.26,.088,n)
  if(swinging){
    const phase=p[0]*1.53+p[2]*.79
    k.oval(brass,m.old,[0,-2.37,0],[.276,.273,.272],8)
    k.motion.push(({phase:step,breath,move,attack,recoil,brace})=>{
      brass.rotation.x=.142*sin(breath*1.18+phase)+.39*move*cos(step*tau+phase*.49)-.21*attack+.26*brace+.27*recoil
      brass.rotation.z=.083*cos(breath+phase)+.218*move*sin(step*tau+phase)
    })
  }
}
export function barding(k,g,s,origin,w,h,elephant){
  const {p,m,pick,patch,full,mid,wire,sweep,lotus}=k
  const [x0,y0,z0]=origin
  // The lower hem, bullion fringe and badge share a pivot at the
  // fastenings. Let the bells trail the heavier blanket independently.
  if(full){
    const at=[x0*s,y0,z0],hang=joint(g,at,'Saddlecloth')
    g=node(hang,mul(at,-1))
    k.motion.push(({phase,breath,move,attack,brace,recoil})=>{
      const t=tau*phase+.374*s
      hang.rotation.z=s*(.024+.023*sin(breath*1.28)+move*(.055+.051*sin(t-.753))+.028*brace)
      hang.rotation.x=.016*cos(breath)+move*(.063+.046*cos(t-.12))+.081*attack-.039*recoil
    })
  }
  const point=(u,v,d=0)=>{
    const a=(u*2-1), wave=sin(PI*(u*5+v*.51))
    const fold=.022*wave*wave+.018*cos(u*17.5+v)**3
    const x=x0+w*(.135*sin(v*PI*.62)+fold*v-.052*a*a)+d
    const drop=1-(p?.048:.176)*abs(sin(a*PI))+.024*wave
    return [s*x,y0-h*v*drop,z0+w*(.5-u-(p?.044:.113)*v*v)+.012*sin(u*PI*5)]
  }
  const cols=pick(24,10,5), rows=pick(12,5,2)
  const blanket=patch(g,m.cloth,point,cols,rows,s===1)
  if(full)livery(blanket,cols,rows,!p)
  const path=(u,v,d=.006)=>point(u,v,d*w)
  if(mid){
    for(const i of [0,1]){
      patch(g,m.gold,(u,v)=>path(i+(1-2*i)*(.017+.042*u),v),1,rows,s!==(i?1:-1))
      wire(g,m.trim,span(rows,v=>path(i,v)),w*.009)
      if(full){
        const scroll=(t)=>path(i+(.085+.018*sin(t*PI*16))*(1-2*i),t,.01)
        wire(g,m.gold,span(64,scroll),w*.006)
        for(let j=0;j<10;j++){
          const q=path(i+.036*(1-2*i),.05+j*.093,.012)
          k.rivet(g,q,mul(X,s),w*.012,m.old)
        }
      }
    }
    patch(g,m.gold,(u,v)=>path(u,.901+.063*v,.014),cols,1,s===1)
    if(full)wire(g,m.trim,span(cols,u=>path(u,.876)),w*.007)
    const count=pick(21,9)
    for(let i=0;i<=count;i++){
      const o=path(i/count,.965,.01)
      const len=(.12+.035*cos(i*7.3))*w
      sweep(g,i%3===0?m.trim:m.gold,[[...o,w*.014],[...offset(o,0,-len*.4,0),w*.009],[...offset(o,-.006,-len,-len*.16),w*.024]],pick(6,3),X,true)
      if(full)k.rivet(g,o,mul(X,s),w*.015)
    }
    if(elephant)for(const u of [0,.5,1]) {
      const o=path(u,1.088)
      if(p)bell(k,g,o,w*.084)
      else sweep(g,m.old,[[...o,.024],[...offset(o,0,-.057,0),.043],[...offset(o,0,-.205,0),.002]],pick(8,4),X,true)
    }
  } else {
    patch(g,m.gold,(u,v)=>path(u,.85+.13*v),cols,1,s===1)
  }
  lotus(g,path(.5,.555,.052),w*.256,mul(X,s))
}
// A cloth streamer's two edges follow different waves. The tapered
// selvage is cut from the same surface so it cannot drift off in a turn.
export function banner(k,g,origin,l,h,flag=false,phase=0){
  const {p,m,pick,patch,wire,mid,full,motion}=k
  const n=joint(g,origin,flag?'Standard':'Mantle')
  const uCount=pick(37,10,5), vCount=pick(12,3,2)
  const surface=(u,v,d=0)=>{
    const a=u*PI*3.77+phase, f=sin(a), t=(v-.5)*2
    const x=(flag?.15:.235)*l*(.44*sin(a+t*.69)+.28*sin(a*1.8+t*.48))*u+(flag?0:.09*l*t*(1-u))+d
    const y=(v-.5)*h*((flag?1:.69)+.33*sin(PI*u)-u**3*.44)+l*(.041*f+.047*sin(a*1.42+v)-u*(flag?.22:.305))
    const z=-l*u*(1+.063*cos(2*PI*v)-.056*t+.025*sin(a+t))+.027*l*t*cos(a)*(flag?u:1)
    // Fix the hoist to the staff and cut a swallowtail on the war flags.
    if(flag)return [x,(v-.5)*h+(y-(v-.5)*h)*min(1,u*4),z+u**3*l*(p?0:.194*(1-abs(t)))]
    return [x,y,z]
  }
  const silk=patch(n,m.silk,surface,uCount,vCount,false)
  const flutter=full&&livery(silk,uCount,vCount,!p,flag?'standard':'mantle',.136*l,phase)
  if(mid&&!full)for(const i of [0,1])wire(n,p?m.gold:m.old,span(uCount,t=>surface(t,i)),h*.018)
  if(!p&&mid&&!full){
    for(const s of sides){
      const at=(u,v)=>surface(.262+.091*u,.49+.23*v,.061*h*s)
      for(let j=0;j<8;j++){
        const a=j*PI/4
        patch(n,m.gold,(u,v)=>{
          const x=.16*v+sin(PI*u)*.31*(v-.5)
          return at(u*cos(a)+x*sin(a),u*sin(a)-x*cos(a))
        },5,1,false)
      }
    }
  }
  motion.push(({breath,move,time,attack,recoil,brace})=>{
    n.rotation.y=(flag?.069:.145)*sin(1.8*breath+phase)+phase*.043
    n.rotation.x=.059*cos(time*4+phase)+move*.14+(flag?.037:.115)*(attack-brace-recoil)
    n.rotation.z=.061*sin(1.41*breath+phase)+.064*recoil
    if(full)flutter(time,move,attack)
  })
  return n
}

// Coat and flyaways share the portrait strand shader and shadow map.
// Bake one groom per pivot, keeping the loose tips free to lag the mane.
function mane(p,pivot){
  const h=atelier(p?'P04':'K04',2)
  h.hair=h.finish('horsehair',0,.57)
  h.hairTone=p?0xffb632:0xc81829
  const close=groom(h),fiber=strands(h)
  return {
    lay(guide,i,w,a){
      const colour=i%4===3?(p?0xffed8a:0xe83345):i%3?h.hairTone:p?0xc46626:0x761829
      const widths=guide.map(pt=>pt[4]*1.386)
      h.sweep(h.hair,colour,guide,widths,15,4,.797,true)
      // Crossed strips under the comb keep the roots opaque when the
      // finest strands shrink to a fraction of a pixel.
      if(i%2===0)h.grid(h.hair,colour,2,12,(u,v,j,k)=>{
        const [x,y,z,,r]=guide[k],side=(2*u-1)*r
        return [x+.774*side*sin(a),y+side*cos(a),z,.784+.196*sin(v*PI),.652*u+.2,v]
      },false)
      for(let j=0;j<3;j++){
        const ph=a+j*2.39996
        const points=guide.map(([x,y,z,r,q],index)=>{
          const v=index/(guide.length-1)
          const loose=w*v*(.34+.59*v)*(.79+.21*sin(ph+v*17.93))
          const wave=sin(ph+v*7.6)
          return [x+sin(ph)*r+loose*wave,y+q*cos(ph)+loose*cos(ph+v*5.81),z-w*(.48+.27*wave)*v*v]
        })
        fiber(points,w*(.007+.002*j),17,colour,w*.074)
      }
    },
    bake(){
      close()
      h.hair.shaft=growth(h.hair)
      pivot.add(h.bake())
    }
  }
}

// Make clumps with a common comb direction and finer detached points.
// Changing the wave length with clump number avoids parallel tube ends.
export function locks(k,g,origin,path,w,count,phase=0){
  const {pick,full,mid,m,sweep,motion}=k
  const o=joint(g,origin,'Crest')
  const flyaways=full?joint(o,[0,0,0],'Loose strands'):null
  const coat=full?mane(k.p,o):null,tips=full?mane(k.p,flyaways):null
  const c=pick(count,Math.ceil(count*.347),max(2,Math.ceil(count*.121)))
  const n=pick(12,7,4)
  for(let i=0;i<c;i++){
    const a=i*2.39996+phase, r=Math.sqrt(i/c)
    const tip=full?.738+.288*(.5+.5*sin(i*11.5+.84)):.89+.11*sin(i*11.5+.84)
    const strand=span(n,t=>{
      const [x,y,z,d]=cat(path,t*tip)
      const bend=sin(PI*t*.88)
      const spread=full?1+.23*t:1
      const xOff=spread*r*w*(sin(a)*(.59+bend)+sin(t*6.1+a)*.29)
      const yOff=spread*w*r*(cos(a)*(.71+bend)+sin(t*9.4+a*.38)*.41+sin(t*13.1+a)*.204)
      const taper=(1-t**2)*w*d*((full?.161:.585)+.61*(1-r))*(mid?1:1.35)+.0006
      return [x+xOff,y+yOff,z,taper*.71,taper]
    })
    if(full)(r>.84?tips:coat).lay(strand,i,w,a)
    else{
      const sides=pick(7,4,3)
      const lock=sweep(o,i%4===3?m.gleam:i%3?m.hair:m.fold,strand,sides)
      enamel(lock,sides,(u,v)=>.433+.612*v+.157*cos(PI*v)+.127*sin(u*tau*2+a))
    }
  }
  if(full){coat.bake();tips.bake()}
  motion.push(({breath,phase:run,move,attack,brace,recoil})=>{
    o.rotation.x=.065*sin(breath+phase)+.121*move*cos(run*tau+phase)+.068*(attack-brace)-.105*recoil
    o.rotation.y=.15*sin(breath*.81+phase)+.044*move*sin(run*tau+phase)
    o.rotation.z=.093*sin(breath*.67+phase)+.32*move*cos(run*tau-.43*phase)
    if(full){
      flyaways.rotation.y=.078*cos(breath*1.19+phase)+.074*move*sin(run*tau+phase)
      flyaways.rotation.x=.041*sin(breath*1.72-.53*phase)+.06*move*cos(run*tau-.79)+.085*attack
    }
  })
  return o
}
