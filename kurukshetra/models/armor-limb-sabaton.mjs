import {cos,group,pi,sides,sin} from './armor-forge.mjs';
import {plateSurface} from './armor-guards.mjs';
import {cut} from './armor-leg.mjs';

const {abs,exp,max}=Math;
const bell=x=>exp(-x*x);

// Sections on the same asymmetric last as the welt. Roll the end of the
// toe down to meet the sole, keeping the highest point over the big toe.
export function sabaton(g,F,s,last){
  const {range,gold,light,iron,brass,leather,armor,accent,solar,thread,shell}=F;
  const {drop,style}=cut(F);
  const sweep=F.type===13?.096:.91*drop;
  const horn=style==='horn', plume=style==='fan'||style==='quill';
  const vamp=(x,z,d=0)=>{
    const [center,outside,inside]=last(z);
    const u=sin(1.57*x),c=max(0,cos(1.57*x));
    const roll=bell((z-.83)/.053);
    const arch=bell((z-.024)/.273);
    const h=.166+.265*arch-.152*roll-.031*s*u;
    const ridge=.019*bell(x/.157);
    return [center+u*(abs(u<0?inside:outside)*.907+d*(.141+.859*c)),-.19+c**.77*(h+d+ridge),z];
  };
  F.strip(g,leather,[.795,.716,.551,.439,.321,.211,.104,0,-.121]
    .map(z=>range(11,(_,u)=>vamp(2*u-1,z,-.109*max(0,1-z/.107)**.5))));
  shell(g,leather,[[-.192,.199,.207,-.204],[-.056,.202,.21,-.159],[.086,.191,.216,-.095],
    [.152,.186,.207,-.053],[.186,.15,.194,-.023]],18);

  // The leading edge of each lame turns under its neighbour. Use the
  // same transverse section for the raised trim so it sits flush.
  const profile=[[0,-.019],[.032,.002],[.091,.007],[.27,.002],[.53,.002],[.831,.001],[.963,0],[1,-.021]];
  function shellPlate(owner,material,at,columns=17,rows=profile){
    plateSurface(owner,F,material,rows.map(([t,d])=>range(columns,(_,u)=>at(2*u-1,t,d))));
  }
  function trim(owner,material,at,t,w){
    F.strip(owner,material,[[0,0],[.11,.011],[.91,.011],[1,0]].map(([v,d])=>
      range(17,(_,u)=>at(1.966*u-.983,t+w*v,d))));
  }
  const toe=(x,t,d=0)=>{
    const z=.811-(.245+sweep*x*x)*t;
    const p=vamp(x,z,.017+.018*t+d);
    p[1]+=.009*(1-x*x)*sin(pi*t);
    return p;
  };
  shellPlate(g,armor,toe,21,[[0,-.036],[.025,-.007],[.056,.001],[.106,.002],[.166,0],
    [.253,0],[.348,0],[.502,0],[.729,0],[.952,0],[1,-.019]]);
  trim(g,gold,toe,.828,.108);
  for(const side of sides){
    const feather=range(11,(_,t)=>{
      const curve=horn?-.087:plume?.123:0;
      const x=.035+.526*t+curve*sin(pi*t),w=(F.heavy?.157:.103)*sin(pi*t);
      return [-1,0,1].map(q=>toe(side*x+q*w,.214+.566*t,.005+(1-abs(q))*w*.122));
    });
    F.strip(g,solar?brass:horn?F.ivory:accent,feather);
    thread(g,light,feather.map(row=>row[1]),.004,10);
    F.stud(g,gold,toe(.746*side,.726,.002),.012);
  }
  for(let i=0;i<3;i++){
    const lame=(x,t,d=0)=>{
      const z=.607-.111*i-.145*t-(sweep+.001)*x*x-.022*abs(x);
      return vamp(x*.955,z,.037+.009*i+.016*(1-t)+d);
    };
    const inset=F.heavy&&i>0||F.shade&&i===1;
    shellPlate(g,inset?accent:armor,lame);
    trim(g,i===1?brass:gold,lame,.063,.105);
    for(const side of sides)F.stud(g,brass,lame(.863*side,.33,.005),.013);
  }

  // Wrap the heel counter around the Achilles and under the ankle pins.
  const counter=(x,t,d=0)=>{
    const a=x*(1.747+.316*t),m=sin(a),c=cos(a);
    const y=-.178+.34*t+.027*x*x*t-.043*bell((abs(x)-.69)/.226)*t;
    return [-m*(.247-.024*t+d),y,-.104+.066*t-c*(.337-.071*t+d)];
  };
  shellPlate(g,accent,counter,21);
  trim(g,gold,counter,.079,.061);
  const brace=(x,t,d=0)=>{
    const v=.222+.486*t-.134*abs(x)+.226*x*x;
    return counter(.976*x,v,.013+.026*sin(t*pi)+d);
  };
  shellPlate(g,armor,brace,23);
  trim(g,gold,brace,.697,.143);
  trim(g,brass,counter,.821,.102);
  shell(g,iron,[[.086,.189,.219,-.036],[.137,.216,.249,-.042],[.164,.224,.266,-.036],
    [.195,.211,.226,-.027],[.208,.136,.158,-.021]],20);

  const instep=group(g,undefined,undefined,true);
  instep.name='Instep guard';
  const saddle=(x,t,d=0)=>{
    const a=x*1.538,c=cos(a),b=.137+.982*t-.12*x*x;
    const r=.056+(.305-.046*t+.023*bell(x/.21)+d)*c;
    return [(.261-.023*t+d)*sin(a),r*sin(b)-.032*x*x,r*cos(b)];
  };
  shellPlate(instep,F.heavy?iron:armor,saddle,21);
  trim(instep,gold,saddle,.061,.101);
  for(const side of sides){
    const pin=group(g,[side*.247,-.012,.031],[0,side*pi/2,0]);
    F.rod(pin,iron,[0,0,-.061],[0,0,.024],.073,.058,12);
    F.ring(pin,gold,[0,0,.023],.049,.009,undefined,12);
    F.rod(pin,solar?brass:accent,[0,0,.024],[0,0,.036],.043,.032,8);
    F.stud(pin,light,[0,0,.037],.017);
  }
  return instep;
}
