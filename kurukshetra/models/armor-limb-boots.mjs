import {sin,cos,pi,tau,sides,group,vec} from './armor-forge.mjs';
import {plateSurface} from './armor-guards.mjs';
import {archerBoot} from './armor-limb-sabaton.mjs';

const bell=x=>Math.exp(-x*x);

// Fit a left and right last around the ball, narrowed waist, and heel.
// Both support radii here are also the pivot distances in footwork.mjs.
export function boot(g,s,F){
  const {n,high,mid,strip,range,shell,thread,leather,iron,dark,brass,gold,armor,accent}=F;
  const fitted=high&&F.type===13;
  const lean=fitted?.915:F.shade?.9:F.heavy?1.054:1;
  const centre=z=>s*(.022*bell((z-.13)/.251)-.049*bell((z-.739)/.214));
  const width=(a,v)=>lean*a*(.224+.087*bell((v-.411)/.42)+.05*bell((v+.703)/.312)
    +s*a*.017*bell((v+.125)/.441));
  const shape=v=>Math.max(0,1-v*v)**(fitted?.422:.338);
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
  }
  if(fitted)return hinge(g,archerBoot(g,F,s,z=>{
    const v=(z-.186)/.637,r=shape(v);
    return [centre(z),width(r,v),width(-r,v)];
  }));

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
  const core=range(n(19,9,5),(_,t)=>{
    const z=.778-1.209*t;
    return range(n(17,9,5),(_,u)=>at((u-.5)*pi,z));
  });
  strip(g,leather,core);
  shell(g,leather,[[-.186,.211,.226,-.202],[-.072,.224,.241,-.175],[.104,.213,.254,-.113],
    [.17,.204,.243,-.066],[.219,.166,.194,-.021]],n(22,10,6));

  const plates=high?(F.archer?4:3):mid?2:1;
  for(let i=0;i<plates;i++){
    const from=i===0?.804:.596-(i-1)*.327/(plates-1);
    const to=i===plates-1?.193:.577-i*.327/(plates-1);
    const panel=(x,t,d=0)=>{
      const z=from+(to-from)*t-(.085*x*x+(high?.038*Math.abs(x):0))*(i===0?t:1);
      const a=x*(i===0?1.59:1.368)-s*.016;
      const [px,py]=at(a,z,.032+.018*(1-t)+d);
      const keel=high?.023*(1-Math.abs(x))**6:0;
      return [px,py+keel+(i===0?.026*(1-t):0),z];
    };
    const rows=high?[[-.01,-.038],[.025,-.008],[.129,0],[.352,0],[.585,0],[.87,0],[1,-.024]]:[[0,0],[.5,0],[1,0]];
    const shellRows=rows.map(([t,d])=>range(n(19,9,5),(_,u)=>{
      const x=2*u-1;return panel(x,t,d-.021*x**8);
    }));
    if(i===0){
      // Roll over the toes to the welt, closing the front of the shoe.
      const edge=shellRows[0];
      shellRows.unshift(edge.map(([x,y,z])=>[x,-.194,z-.002]),
        edge.map(([x,y,z])=>[x,-.147+.34*(y+.147),z+.002]));
    }
    plateSurface(g,F,i>0&&F.heavy?accent:armor,shellRows);
    if(high){
      thread(g,i?gold:brass,range(17,(_,t)=>panel(1.93*t-.965,.101,.001)),.008,16);
      for(const sign of sides){
        F.stud(g,gold,panel(sign*.791,.271,.008),.019);
        if(i===0){
          const spur=range(9,(_,t)=>{
            const x=.052+.387*t;
            const w=.098*sin(pi*t);
            return [panel(sign*x,.189+.782*t,.005),panel(sign*(x+w),.189+.782*t,.007)];
          });
          if(sign<0)for(const row of spur)row.reverse();
          strip(g,accent,spur);
        }
      }
    }
  }
  if(!mid)return;
  const ankle=(a,t,d=0)=>{
    const r=.272-.017*t+.008*sin(pi*t)+d;
    return [sin(a)*r,-.117+.289*t+.042*cos(a),(.355-.067*t+d)*cos(a)-.094+.049*t];
  };
  const heel=(x,t,d=0)=>ankle(pi+x*(1.351+.512*t),t,d);
  plateSurface(g,F,F.heavy?iron:accent,range(n(8,3),(_,t)=>range(n(21,9),(_,u)=>heel(2*u-1,t))));
  if(!high)return;
  for(const t of [.063,.914])thread(g,brass,range(19,(_,u)=>heel(1.97*u-.985,t,.003)),.011,18);
  for(const sign of sides){
    thread(g,gold,range(13,(_,t)=>heel(sign*(.942-.335*sin(t*pi)),.058+.865*t,.005)),.009,12);
    F.stud(g,gold,heel(sign*.781,.488,.013),.033);
  }
  // Fold the collar back into the shaft. When a fighter lunges and rolls
  // up on the toe the rear of the opening is visible behind the Achilles.
  shell(g,leather,[[.112,.234,.242,-.04],[.132,.26,.268,-.036],[.191,.247,.257,-.034],
    [.208,.226,.242,-.036],[.221,.195,.203,-.028],[.219,.145,.161,-.017]],24);
  shell(g,dark,[[.192,.151,.172,-.018],[.213,.167,.19,-.021],[.224,.144,.164,-.018],[.225,.112,.138,-.014]],20);

  // The sabaton rides on two pins just below the malleoli. Project the
  // shin into the turned-out boot's sagittal plane, leaving the heel and
  // toe on the exact rigid sole used by footfall and roll.
  const instep=group(g,undefined,undefined,true);
  instep.name='Instep guard';
  const arch=(x,t,d=0)=>{
    const a=x*1.446,b=.167+t*.856-.119*Math.abs(x);
    const r=.361+.025*(1-Math.abs(x))**5-.02*t+d;
    const radius=.079+(r-.079)*cos(a);
    return [(.303-.029*t+d)*sin(a),radius*sin(b)-.061*x*x,radius*cos(b)];
  };
  const profile=[[0,-.045],[.031,-.011],[.087,.009],[.179,.009],
    [.277,0],[.506,.003],[.708,.005],[.919,.004],[1,-.05]];
  plateSurface(instep,F,F.heavy?iron:armor,profile.map(([t,d])=>
    range(21,(_,u)=>arch(2*u-1,t,d-.051*(2*u-1)**20))));
  thread(instep,gold,range(21,(_,u)=>arch(1.85*u-.925,.118,.013)),.011,20);
  for(const side of sides){
    const pin=group(g,[side*.289,-.009,.016],[0,side*pi/2,0]);
    F.rod(pin,iron,[0,0,-.078],[0,0,.03],.101,.081,12);
    F.ring(pin,brass,[0,0,.029],.063,.013,undefined,12);
    F.stud(pin,gold,[0,0,.038],.039);
    thread(instep,brass,range(11,(_,t)=>arch(side*(.119+.66*t),.139+.581*t,.008)),.01,10);
  }
  return hinge(g,instep);
}

function hinge(g,instep){
  const up=vec([0,1,0]),inverse=g.quaternion.clone();
  return shin=>{
    up.set(0,1,0).applyQuaternion(shin.quaternion).applyQuaternion(inverse.copy(g.quaternion).invert());
    instep.rotation.x=Math.max(-.204,Math.min(.186,.39*Math.atan2(up.z,up.y)));
  };
}
