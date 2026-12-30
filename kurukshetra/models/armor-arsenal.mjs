import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {binding,sweep,ferrule,faces} from './armor-weapon-forge.mjs';
export {blade} from './armor-weapon-swords.mjs';

export function buckler(g,F){
  const {id,n,high,mid,armor,accent,gold,brass,leather,light,
    shell,rod,orb,ring,panel,leaf,thread,stud}=F;
  const dhal=group(g,[0,0,.279]);
  const shape=id==='P25'?1.121:id==='K20'?.997:id==='K22'?.924:.803;
  dhal.scale.set(shape,id==='K22'?1.191:shape,shape);
  const bowl=group(dhal,[0,0,0],[pi/2,0,0]);
  shell(bowl,leather,[[-.129,.919],[-.084,.984],[.013,.982]]);
  shell(bowl,armor,[[-.032,.979],[.018,1],[.093,.869],[.163,.587],[.221,.254],[.236,.034]],n(49,18,9));
  ring(dhal,gold,[0,0,.011],.976,.049);
  ring(dhal,brass,[0,0,.103],.817,.036);
  orb(dhal,gold,[0,0,.21],.242,.242,.128,n(19,8,5));
  rod(g,leather,[0,-.251,0],[0,.251,0],.089);
  for(const s of sides)rod(g,leather,[0,s*.231,0],[0,s*.33,.255],.074);
  const count=id==='P25'?12:id==='K20'?8:id==='P20'?6:5;
  for(let i=0;i<count;i++){
    const h=group(dhal,[0,0,0],[0,0,i*tau/count]);
    panel(h,accent,[[0,.217,.253],[.147,.417,.221],[0,.823,.101],[-.147,.417,.221]],.041);
    if(mid){
      leaf(h,gold,[0,.236,.287],.467,.073,0,-.119,true);
      orb(h,brass,[0,.71,.164],.079,.082,.047);
      orb(h,light,[0,.711,.193],.053,.053,.031);
      if(high){
        for(let j=0;j<5;j++){
          const a=j*tau/count/5;
          stud(h,gold,[.906*sin(a),.906*cos(a),.083],.022);
        }
        for(const s of sides)thread(h,light,[[.04*s,.288,.279],[.157*s,.431,.229],[.019*s,.772,.156]],.011);
      }
    }
  }
  if(high){
    ring(dhal,light,[0,0,.189],.571,.014);
    ring(dhal,gold,[0,0,.188],.602,.018);
    ring(dhal,gold,[0,0,-.109],.894,.034);
  }
}

// A die-like inlay is framed by the curling bronze tines of Shakuni's staff.
export function ivoryDie(g,F,r){
  const {n,high,ivory,dark,gold,orb,panel,thread}=F;
  const h=group(g);
  h.scale.setScalar(r);
  for(let i=0;i<6;i++){
    const d=group(h,undefined,i<4?[0,i*pi/2,0]:[i===4?-pi/2:pi/2,0,0]);
    const count=[1,2,6,5,4,3][i];
    const shape=[[-.89,-1,.944],[.89,-1,.944],[1,-.89,.944],[1,.89,.944],[.89,1,.944],[-.89,1,.944],[-1,.89,.944],[-1,-.89,.944]];
    panel(d,ivory,shape,.057,.196);
    if(high)thread(d,gold,[...shape,shape[0]],.026,8);
    for(const s of sides){
      const point=(x,y)=>orb(d,dark,[x,y,1.014],.136,.136,.046,n(7,5,4));
      if(count%2&&s>0)point(0,0);
      if(count>1)point(.477*s,.477*s);
      if(count>=4)point(-.477*s,.477*s);
      if(count===6)point(0,.477*s);
    }
  }
  return h;
}

export function sceptre(g,F){
  const {mid,high,n,iron,gold,brass,accent,energy}=F;
  F.shell(g,iron,[[-3.793,.002],[-3.601,.081],[-.419,.089],[.441,.091],[2.67,.119],[2.848,.211],[3.051,.137]],n(16,9,5));
  for(const y of [-3.572,-.481,.462,2.742])ferrule(g,F,y,.146,.067);
  binding(g,F,-.39,.391,.092,11);
  if(mid){
    for(const y of [-2.216,1.457,2.613])ferrule(g,F,y,.135,.044,brass);
    for(const s of sides)F.thread(g,accent,F.range(n(59,16),(_,u)=>[s*.111*sin(18*u),.496+2.2*u,s*.111*cos(18*u)]),.018,n(59,16));
  }
  for(const s of sides){
    const h=group(g,[0,2.871,0]);
    h.scale.x=s;
    const path=[[0,.041,.092,.133],[.223,.309,.126,.129],[.604,.604,.104,.084],
      [1.018,.596,.146,.119],[1.31,.482,.107,.083],[1.532,.177,.003,.003]];
    const claw=sweep(h,F,gold,path,n(32,11));
    if(mid)faces(h,q=>{
      const center=F.range(n(24,9),(_,u)=>{
        const y=.126+1.303*u,[x,w,z]=claw(y);
        return [x-w*.289,y,z];
      });
      F.thread(q,accent,center,.031,n(24,9));
      F.leaf(q,brass,[.564,.946,.091],.403,.127,.139,-.038,high);
      F.orb(q,energy,[.571,1.112,.148],.068,.091,.038,n(10,5));
      if(high)for(let i=2;i<11;i++)F.stud(q,F.light,center[i],.032);
    });
    if(high)F.horn(h,brass,[[.141,.099,0],[.578,.358,0],[.733,.863,0],[.803,1.36,0]],[.091,.066,.036,.002],19,7);
  }
  const die=group(g,[0,3.673,0],undefined,true);
  if(mid)ivoryDie(die,F,.252);
  else F.orb(die,F.ivory,[0,0,0],.291,.291,.291,5);
  F.ring(g,energy,[0,3.673,0],.483,.018);
  if(high)for(let j=0;j<24;j++){
    const a=tau*j/24;
    F.rod(g,gold,[.461*sin(a),3.673+.461*cos(a),0],[.511*sin(a),3.673+.511*cos(a),0],.014,.009,6);
  }
  return die;
}
