import {sin,cos,pi,tau,vec} from './armor-forge.mjs';
import {sabaton} from './armor-limb-sabaton.mjs';

const bell=x=>Math.exp(-x*x);

// Fit a left and right last around the ball, narrowed waist, and heel.
// Both support radii here are also the pivot distances in footwork.mjs.
export function boot(g,s,F){
  const {n,high,mid,strip,range,shell,thread,leather,iron,dark,brass,armor,accent}=F;
  const lean=high?.915:F.shade?.9:F.heavy?1.054:1;
  const centre=z=>s*(.022*bell((z-.13)/.251)-.049*bell((z-.739)/.214));
  const width=(a,v)=>lean*a*(.224+.087*bell((v-.411)/.42)+.05*bell((v+.703)/.312)
    +s*a*.017*bell((v+.125)/.441));
  const shape=v=>Math.max(0,1-v*v)**(high?.422:.338);
  const rise=v=>.062*bell((v+.105)/.286);
  const sections=n(36,16,8);
  const outline=(height,radius,offset,scale,arch)=>range(sections,i=>{
    const a=tau*i/sections,v=cos(a),z=offset+radius*v;
    return [centre(z)+scale*width(Math.sign(sin(a))*shape(v),v),height+arch*rise(v),z];
  });
  const tread=outline(-.314,.593,.188,.913,1);
  const welt=outline(-.276,.637,.186,1,1);
  strip(g,dark,[tread,welt,outline(-.186,.632,.186,1,.279)],true,true);
  if(high){
    strip(g,leather,[-.243,-.232,-.189,-.176].map((y,i)=>outline(y,.634,.186,i===0||i===3?.995:1.026,.64)),true);
    const seam=outline(-.177,.633,.186,1.024,.623);
    thread(g,brass,[...seam,seam[0]],.008,36);
    return hinge(g,sabaton(g,F,s,z=>{
      const v=(z-.186)/.637,r=shape(v);
      return [centre(z),width(r,v),width(-r,v)];
    }));
  }

  // The vamp climbs from an offset big toe to the ankle flexion crease.
  // Transverse sections flatten on the sole and round over the tendons.
  const at=(a,z,d=0)=>{
    const v=(z-.186)/.637, u=sin(a), c=cos(a);
    const instep=bell((z-.022)/.294);
    const top=.195+.288*instep-.032*v-.036*s*u;
    const bottom=-.199+.013*rise(v);
    const x=centre(z)+width(u*shape(v),v)*.929+u*d*(.21+.79*c);
    return [x,bottom+Math.max(-.033,c)*top+Math.max(0,c)*d,z];
  };
  const core=range(mid?9:5,(_,t)=>{
    const z=.778-1.209*t;
    return range(mid?9:5,(_,u)=>at((u-.5)*pi,z));
  });
  strip(g,leather,core);
  shell(g,leather,[[-.186,.211,.226,-.202],[-.072,.224,.241,-.175],[.104,.213,.254,-.113],
    [.17,.204,.243,-.066],[.219,.166,.194,-.021]],mid?10:6);

  for(let i=0;i<(mid?2:1);i++){
    const from=i===0?.804:.596,to=mid&&i===0?.577:.193;
    const panel=(x,t,d=0)=>{
      const z=from+(to-from)*t-.085*x*x*(i===0?t:1);
      const a=x*(i===0?1.59:1.368)-s*.016;
      const [px,py]=at(a,z,.032+.018*(1-t)+d);
      return [px,py+(i===0?.026*(1-t):0),z];
    };
    const shellRows=[0,.5,1].map(t=>range(mid?9:5,(_,u)=>{
      const x=2*u-1;return panel(x,t,-.021*x**8);
    }));
    if(i===0){
      // Roll over the toes to the welt, closing the front of the shoe.
      const edge=shellRows[0];
      shellRows.unshift(edge.map(([x,y,z])=>[x,-.194,z-.002]),
        edge.map(([x,y,z])=>[x,-.147+.34*(y+.147),z+.002]));
    }
    strip(g,i>0&&F.heavy?accent:armor,shellRows);
  }
  if(!mid)return;
  const heel=(x,t)=>{
    const a=pi+x*(1.351+.512*t),r=.272-.017*t+.008*sin(pi*t);
    return [sin(a)*r,-.117+.289*t+.042*cos(a),(.355-.067*t)*cos(a)-.094+.049*t];
  };
  strip(g,F.heavy?iron:accent,range(3,(_,t)=>range(9,(_,u)=>heel(2*u-1,t))));
}

// Project the shin into the turned boot’s sagittal plane. Only the
// hinged saddle moves, leaving the tread and welt on the footfall arc.
function hinge(g,instep){
  const up=vec([0,1,0]),inverse=g.quaternion.clone();
  return shin=>{
    up.set(0,1,0).applyQuaternion(shin.quaternion).applyQuaternion(inverse.copy(g.quaternion).invert());
    instep.rotation.x=Math.max(-.204,Math.min(.186,.39*Math.atan2(up.z,up.y)));
  };
}
