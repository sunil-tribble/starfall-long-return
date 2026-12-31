import {group,pi,sin,cos} from './armor-forge.mjs';
import {hood} from './armor-livery.mjs';
import {livery} from './armor-cloth-weave.mjs';

// The crossbowman's hood projects over his sightline. The weaver wears a
// softer, bell-shaped opening with enough room for the hanging ornaments.
export function cowl(h,F,halves){
  const {id,mid,high,n,range,thread,brass,gold,iron,rod,strip}=F;
  const weaver=id==='K05';
  const cloth=(u,v,lift=0)=>{
    const a=(v-.5)*4.911,s=sin(a),c=cos(a);
    const fall=Math.max(0,-c),pull=(1-u)**3;
    const ridge=Math.exp(-Math.abs(a)*(weaver?1.87:2.94));
    const fold=.013*cos(10*a+2*u)+.007*cos(16*a-7*u)+.024*sin(14*u+.66*a);
    // Gather every meridian into the same point behind the skull. The
    // overhanging peak can then dip toward the eyes without opening the back.
    const close=Math.sqrt(1-u**6);
    const r=(weaver?.652:.624)+fold+lift+.046*sin(u*pi);
    const crown=weaver?-.12+.058*ridge:-.36+.272*ridge;
    const height=.401+.14*sin(pi*u);
    return [s*close*r*(1+.164*fall-(weaver?.073:.124)*pull),
      height+close*(c*r+Math.max(0,c)*pull*crown-.112*fall),
      -.821*u+(1-u)*(.394+.31*c+.079*ridge+.267*fall+.039*sin(4*a-4*u))];
  };
  if(high){
    hood(h,F,cloth);
    // Turn the embroidered selvedge into the shadow lining. The outer
    // border follows the exact weave samples, even over the central seam.
    const line=(u,lift)=>range(49,(_,v)=>cloth(u,v,lift));
    strip(h,F.cloak,[line(0,0),line(.008,-.026),line(.031,-.043)]);
    thread(h,gold,line(.029,.006),.006,48);
    thread(h,brass,line(.128,.004),.007,48);
    for(let i=0;i<24;i++){
      const motif=range(9,(_,t)=>cloth(.075+.029*sin(t*pi*2),(i+t)/24,.009));
      thread(h,F.hem,motif,.005,9);
      F.stud(h,gold,cloth(.076,(i+.52)/24,.011),.011);
    }
    thread(h,brass,range(15,(_,u)=>cloth(.134+.68*u,.5,.003)),.007,16);
  }else{
    F.cloth(h,F.cloak,cloth,mid?10:4,mid?16:10,null);
    if(mid)thread(h,F.hem,range(25,(_,v)=>cloth(0,v)),.013,24);
  }
  // Gather the two lower edges into the collar behind the cheek plates.
  // A side view otherwise sees straight through the back of the cowl.
  for(const side of [0,1]){
    const seam=range(n(23,8,4),(_,u)=>cloth(u,side));
    strip(h,F.cloak,[seam,seam.map(([x,y,z])=>[x*.821,y*.32-.041,z-.061]),
      seam.map(([x,,z])=>[x*.51,-.27,z*.772])]);
    if(high){
      const lining=range(17,(_,v)=>range(7,(_,t)=>{
        const [x,y,z]=cloth(.084,side+(1-2*side)*v*.323);
        return [x*(1-.576*t),y-.23*t,z-.454*t];
      }));
      strip(h,F.dark,lining);
    }
  }
  const base=weaver?brass:iron;
  for(const half of halves){
    const wing=[[0,weaver?.675:.606,.552],[.14,.715,.49],[.317,.817,.316],[.24,.94,.292],[.034,1.034,.274]];
    F.panel(half,base,wing,.046,.051);
    if(mid){
      thread(half,weaver?gold:brass,wing.slice(0,3),.011,8);
      thread(half,brass,[[.013,.742,.552],[.094,.818,.469],[.149,.956,.356]],.008,8);
    }
    if(!weaver)continue;
    const bells=group(half,[.469,.48,.183],[-.049,.244,.047]);
    if(mid)rod(bells,brass,[-.086,.019,-.093],[0,0,0],.017);
    const turned=(y,r)=>{
      const bell=group(bells,[0,y,0]);
      F.shell(bell,brass,[[0,r],[.017,r*1.016],[.039,.76*r],[.085,.388*r],[.106,.036]],n(14,7,4));
      if(!high)return;
      F.ring(bell,gold,[0,.011,0],r,.006,[pi/2,0,0],15);
      F.orb(bell,gold,[0,-.013,0],.021,.029,.021,8);
      F.orb(bell,F.lens,[0,.051,.032],.011,.019,.009,7);
    };
    rod(bells,gold,[0,0,0],[0,-.321,0],.011,.012,n(8,5,3));
    turned(-.321,.055);
    if(mid)turned(-.153,.044);
  }
  F.panel(h,base,[[0,weaver?.667:.602,.564],[.061,.837,.492],[0,1.041,.311],[-.061,.837,.492]],.053,.05);
}

export function lotus(h,F,halves){
  const {n,mid,high,gold,brass,blue,thread,range,strip}=F;
  // A dropped hood bunches behind the ears, leaving the two gold fins
  // free of the collar while the head turns into either shoulder.
  const wrap=(a,t)=>{
    const s=sin(a),c=cos(a),fold=.039*sin(13*t+2*a)+.022*cos(6*a-5*t);
    const front=Math.max(0,c);
    const r=.645+fold-.126*t-.153*front;
    return [r*s,-.228-.116*front+t*(.543-.267*c)+fold,.056+(r+.09)*c-.091*t];
  };
  const scarf=range(n(21,7,4),(_,v)=>range(n(51,17,9),(_,u)=>wrap(pi*(2*u-1),v)));
  const silk=strip(h,F.cloak,scarf);
  if(high)livery(silk,scarf[0].length-1,scarf.length-1,F.K,'mantle');
  if(mid){
    thread(h,F.hem,scarf.at(-1),.016,scarf[0].length);
    thread(h,brass,scarf.at(-2),.008,scarf[0].length);
  }
  for(const half of halves){
    const fin=group(half,[.405,.425,.092],[0,.497,-.116]);
    const edge=[[0,-.183],[.075,.148,-.026],[.098,.399,-.08],[.028,.884,-.158],[-.055,.456,-.014],[-.043,.101]];
    F.panel(fin,gold,edge,.055,.052);
    if(mid){
      F.panel(fin,brass,[[.011,.041,.044],[.062,.33,.014],[.039,.752,-.086],[-.019,.415,.036]],.017,.019);
      thread(fin,F.light,edge.slice(0,4),.008,8);
    }
    // The rising lotus tracery is incised on overlapping sapphire plates.
    for(let k=0;k<n(3,2,1);k++){
      const lift=.14*k;
      const plate=[[0,.599+lift,.551-.061*k],[.174,.706+lift,.484-.083*k],
        [.313,.899+.089*k,.288-.051*k],[.132,.967+.067*k,.292-.069*k],[0,.97+.087*k,.334-.046*k]];
      F.panel(half,blue,plate,.053,.042);
      if(!mid)continue;
      thread(half,k?brass:gold,plate.slice(0,3),.008,11);
      if(high){
        // Follow the actual flange, including the stepped return at its tip.
        const [a,b,c]=plate;
        const vein=range(13,(_,t)=>a.map((v,i)=>v*(1-t)**2+2*b[i]*t*(1-t)+c[i]*t*t));
        thread(half,brass,vein.map(([x,y,z],i)=>[x,y+.015,z+.016*sin(i*pi/12)]),.004,12);
      }
    }
  }
  if(high)F.rosette(h,[0,.943,.438],.048);
}

export function serpent(h,F,halves){
  const {n,mid,high,range,strip,thread,gold,brass,armor,accent}=F;
  // Continuous canopy with swept corners. The spade-shaped sides turn
  // inward at the neck and arc forward beside the face.
  const hood=(u,v,lift=0)=>{
    const a=v*1.375,c=cos(a),s=sin(a);
    const shoulder=sin(pi*u)**.66;
    const span=1.033+.489*shoulder-.594*u**1.31;
    return [span*s-lift*s*.71,1.339-1.572*u-.176*v*v-.166*v**7+.072*cos(v*3)+lift*.22,
      -.697+.493*(1-u)**6+.607*(1-c)+.254*s*s+.12*u+lift*(.52+.48*c)];
  };
  for(const half of halves){
    const canopy=range(n(19,8,6),(_,u)=>range(n(23,10,7),(_,v)=>hood(u**1.44,v)));
    strip(half,accent,canopy);
    const rim=canopy.map(r=>r.at(-1));
    thread(half,gold,[...canopy[0],...rim.slice(1)],.021,n(43,17,11));
    const eye=(v,u,d)=>hood(.318+.142*u,.692+.126*v+.089*u,d);
    if(high){
      // Individual overlapping scales sit on the canopy itself. A raised
      // spine catches highlights right down the crease of each scale.
      const violet=accent.clone();violet.color.setHex(0x78276c);
      const lilac=accent.clone();lilac.color.setHex(0x483267);
      const scales=[violet,accent,lilac,accent,armor];
      for(let i=0;i<12;i++)for(let j=0;j<10;j++){
        const u=.063+.076*i,v=.237+.073*j+.036*(i%2);
        const scale=range(4,(_,t)=>range(5,(_,r)=>{
          const x=r*2-1,w=1-Math.abs(x);
          return hood(u+.081*(t-.5)+.032*w*t,v+.041*x*(1-.372*t),
            .015+.018*t+.017*w*sin(t*pi));
        }));
        strip(half,scales[(11*i+7*j+i*j)%5],scale);
      }
      // The reverse carries a dark, articulated spine and ribs wrapping
      // around the rim. Keep their highlights separate from the eyespots.
      for(let j=0;j<12;j++){
        const at=(t,r,w)=>hood(.051+.074*(j+t)+.032*(1-r),.229*r,-w);
        strip(half,j%2?armor:F.iron,range(3,(_,t)=>range(7,(_,r)=>at(t,r,.019+.046*(1-r)*t))));
        thread(half,brass,range(7,(_,r)=>at(1,r,.021+.044*(1-r))),.006,6);
      }
      for(let j=1;j<=4;j++){
        const bone=range(13,(_,u)=>hood(.024+.91*u,.236+.157*j+.082*sin(2.49*u),-.023));
        thread(half,j===1?gold:armor,bone,j===1?.016:.011,13);
      }
      thread(half,brass,range(24,(_,t)=>hood(.025+.937*t,.989,.04)),.013,25);
      thread(half,gold,range(17,(_,t)=>hood(t,.247,.048)),.016,17);
    }
    if(mid){
      const outline=(r,lift)=>range(n(29,12),(_,a)=>{
        const t=2*pi*a;
        return eye(r*sin(t)*(1.004+.394*cos(t)),-r*cos(t),lift);
      });
      strip(half,gold,[outline(1,.053),outline(.83,.065),outline(.595,.063)]);
      strip(half,F.dark,[outline(.61,.06),outline(.02,.073)]);
      thread(half,brass,outline(1,.061),.011,n(26,10));
      strip(half,F.lens,range(7,(_,t)=>[-1,0,1].map(x=>eye(.088*sin(pi*t)*x,t-.5,.084+.009*(1-Math.abs(x))))));
    }else{
      F.panel(half,gold,[eye(0,-1,.046),eye(.89,0,.046),eye(0,1,.046),eye(-.89,0,.046)]);
    }
    const ridge=[[0,.579,.559],[.168,.693,.451],[.297,.826,.331],[.246,1.018,.237],[0,1.18,.194]];
    F.panel(half,armor,ridge,.074,.081);
    if(!mid)continue;
    thread(half,brass,ridge.slice(0,4),.012,11);
    const brow=[[0,.685,.568],[.159,.782,.48],[.208,1.001,.299],[0,1.167,.271]];
    F.panel(half,armor,brow,.038,.031);
    thread(half,brass,brow.slice(0,3),.009,8);
    if(high){
      const fang=[[.338,.507,.226],[.303,.347,.264],[.223,.124,.297]];
      F.horn(half,F.ivory,fang,[.03,.023,.001],11,7);
      F.orb(half,brass,fang[0],.045,.052,.044,10);
      F.orb(half,F.lens,[.331,.51,.263],.022,.023,.014,8);
    }
  }
}
