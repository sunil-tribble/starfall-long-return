import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';

export function regalia(hip,chest,F){
  const {id,type,K,hero,heavy,shade,n,mid,high,cloak,hem,gold,light,brass,armor,
    accent,blue,dark,leather,range,shell,panel,seal,stud,rod,leaf,lotus,
    thread,cloth}=F;
  const belt=group(hip);
  shell(belt,dark,[[-.711,.519,.395],[-.467,.791,.51],[-.224,.847,.497],[.027,.78,.482],[.19,.715,.465]]);
  shell(belt,K?cloak:leather,[[-.332,.846,.53,0,0,.046],[-.239,.918,.597,0,0,.053],[.13,.799,.545]]);
  shell(belt,armor,[[-.199,.92,.612],[.092,.855,.569],[.175,.78,.531]]);
  if(mid){
    shell(belt,gold,[[-.207,.924,.619],[-.172,.927,.619]]);
    shell(belt,gold,[[.102,.859,.567],[.14,.822,.565]]);
    for(let i=0;i<n(16,10,6);i++){
      const a=i*tau/n(16,10,6),q=group(belt,[.869*sin(a),-.021,.586*cos(a)],[0,a,0]);
      panel(q,i%2?brass:gold,[[0,-.126],[.091,-.026],[0,.117],[-.103,-.034]],.076);
      if(high)stud(q,light,[0,0,.089],.022);
    }
  }
  for(const s of sides){
    const h=group(belt,[.477*s,-.172,.199],[0,1.037*s,.097*s]);
    for(let i=0;i<(mid?3:1);i++){
      const p=group(h,[0,-.388*i,.273+.169*i],[.002,s*.022,0]);
      panel(p,i===1?accent:armor,[[0,-.829,.326],[.468,-.446,.17],[.384,.004,.028],[0,.097,.073],[-.433,.006,.021],[-.446,-.454,.192]],.127);
      if(mid){
        thread(p,i===1?brass:gold,[[-.431,-.455,.193],[0,-.822,.347],[.458,-.442,.186]],.022);
        if(high){
          leaf(p,brass,[0,-.656,.364],.314,.058,0,-.017);
          for(const u of sides)stud(p,brass,[u*.335,-.32,.218],.036);
        }
      }
    }
  }
  const front=group(hip,[0,-.161,.599],[0,0,0],true);
  const frontPoint=(u,v)=>{
    const x=v-.5;
    return [x*(.573+.427*u)+.045*sin(u*7),-u*(hero?1.938:1.479)+.398*Math.abs(x)*u*u,
      .104+.414*u+.133*sin(u*3.39)+(.033+.057*u)*sin(x*16+u*3)];
  };
  cloth(front,K?cloak:blue,frontPoint,n(14,8,4),n(13,7,4));
  if(mid){
    for(const u of [.92,.966])thread(front,hem,range(16,(_,v)=>frontPoint(u,v)),u>.94?.026:.012,14);
    const mark=group(front,frontPoint(.718,.5),[-.202,.033,0]);
    if(K&&id!=='K08')seal(mark,[.021,0,.107],.118,'sun');
    else lotus(mark,[0,-.141,.11],.373,hem);
    if(high)for(let i=0;i<18;i++){
      const [x,y,z]=frontPoint(1,i/17);
      rod(front,hem,[x,y,z],[x+.013,y-.09-.047*sin(i*.5),z],.011,.008,4);
    }
  }
  seal(belt,[0,-.016,.719],.242,K?'sun':'gem');
  const flags=[];
  // Each flying silk has independent pleats, a rolled edge and gilt embroidery.
  // Rotation is around the brooch, so the strip never separates from the belt.
  function streamer(owner,p,s,width,drop,trail,spread,phase,m=cloak){
    const h=group(owner,p,[0,0,0],true);
    const at=(u,v)=>{
      const a=(v-.5),w=width*(.39+.71*Math.sqrt(u));
      const curl=.37*sin(u*6.8+phase)*u;
      const fold=.093*sin(16*v+phase+u*4.56)+.039*sin(34*v+u*2.1);
      return [s*(u*spread+.254*sin(pi*u)+curl)+a*w,
        -drop*u+.26*sin(6.16*u)*u+a*w*.316*sin(7*u+phase)+u*u*(.297*Math.abs(a)+.069*sin(v*8)),
        -trail*u-.337*sin(u*pi)-curl+.137*sin(8*u+v*3.1)*u+fold*(1+u)];
    };
    cloth(h,m,at,n(26,12,9),n(width>1?22:13,7,4));
    if(mid){
      for(const u of [.906,.952,.992])thread(h,hem,range(16,(_,v)=>at(u,v)),u===.952?.025:.013,15);
      if(high)for(const edge of [0,1]){
        const line=range(58,(j,u)=>at(u,edge+(edge?-.106:.106)*(1+.327*sin(u*65))));
        thread(h,hem,line,.009,56);
      }
    }
    flags.push({h,s,phase});
  }
  if(heavy||id==='K15'||id==='P15'||id==='K03'||id==='K05'){
    for(const s of sides)streamer(chest,[.607*s,2.488,-.397],s,hero?1.551:1.234,
      hero?5.113:4.311,2.315+.237*s,.791,s*.722);
  }else if(id==='P08'){
    streamer(chest,[-.146,2.548,-.417],-1,1.133,3.132,2.765,1.236,2.56);
    streamer(chest,[.357,2.558,-.443],1,.961,2.803,2.716,.894,1.11);
  }else if(type!==5&&id!=='K02'&&id!=='K08'){
    streamer(chest,[-.67,2.523,-.276],-1,.659,1.294,3.124,1.266,2.117);
    if(mid)streamer(chest,[-.641,2.49,-.299],-1,.441,2.109,2.971,1.602,1.425);
  }
  if(id!=='P15'&&id!=='K15'){
    const side=K?1:-1;
    streamer(hip,[.42*side,-.082,-.461],side,.819,shade?2.318:2.739,2.289,1.234,.797);
    if(mid)streamer(hip,[-.312*side,-.147,-.511],-side,.658,shade?2.309:2.773,1.974,.945,1.344,K?cloak:blue);
  }
  return (time,move,attack)=>{
    front.rotation.x=-.176-.116*sin(time*4.1)-.335*move-.271*attack;
    front.rotation.z=.117*sin(time*3.7)+.091*move;
    for(const {h,s,phase} of flags){
      h.rotation.x=.087+.069*cos(time*3.3+phase)+.35*move+.128*attack;
      h.rotation.y=.112*s*sin(time*2.6+phase)+.154*s*move;
      h.rotation.z=.116*s*cos(time*3.1+phase)+.067*s*attack;
    }
  };
}
