import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {girdle,dhoti} from './armor-cloth-dhoti.mjs';
import {sash} from './armor-livery.mjs';
import {royalSilks,rankTab,collar} from './armor-cloth.mjs';
import {livery} from './armor-cloth-weave.mjs';
import {burden} from './armor-burdens.mjs';

// The next plate slides under the one above. Each is bent round the thigh
// before the rim and studs are set, so the fastenings stay on its face.
export function hipGuard(thigh,F,s){
  if(F.high)return dhoti(thigh,F,s);
  const {mid,armor,accent,gold,brass,panel,thread}=F;
  const h=group(thigh,[0,-.127,0],[0,s*1.171,0]);
  for(let i=0;i<(mid?3:1);i++){
    const p=group(h,[0,-.423*i,.479-.012*i]);
    const point=(x,y,d=0)=>[x,y,d-.277*y-.823*x*x];
    const foot=-.73-.061*(i===2);
    const edge=[point(-.392,-.484),point(-.242,-.589),point(0,foot),point(.242,-.589),point(.392,-.484)];
    const outline=[...edge,point(.434,-.191),point(.383,.021),point(0,.063),point(-.383,.021),point(-.434,-.191)];
    panel(p,i===1?accent:armor,outline,.083,.081);
    if(!mid)continue;
    thread(p,i===1?brass:gold,edge,.021,5);
  }
}

// Cloth that flies from a brooch: scarves, the ends of a sash and the wide
// panel between the leg plates. Each turns about its own pin.
function flying(F){
  const {K,shade,type,n,mid,high,cloak,hem,blue,range,thread,cloth}=F;
  const side=K?1:-1;
  function swath(owner,m,at,rows,cols){
    return F.strip(owner,m,range(rows+1,(_,u)=>range(cols+1,(_,v)=>at(u,v))));
  }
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
    let flutter;
    if(high){
      const cols=width>1?28:20;
      flutter=livery(swath(h,m,at,36,cols),cols,36,K,'streamer',.126+.049*trail,phase);
    }else{
      cloth(h,m,at,n(26,12,9),n(22,7,4));
      if(mid)for(const u of [.906,.952,.992])thread(h,hem,range(16,(_,v)=>at(u,v)),u===.952?.025:.013,15);
    }
    h.userData.rankRole='plume';
    flags.push({h,s,phase,flutter});
  }
  function tail(hip,back=shade?-.583:-.511,ground=K?cloak:blue){
    // The wide back panel hangs between the leg plates. Two longer
    // ends of a knotted strip sweep over it when the warrior turns.
    const skirt=group(hip,[0,-.133,back],[0,0,0],true);
    const depth=shade?1.279:type===2?2.183:1.886;
    const rear=(u,v)=>{
      const a=2*v-1,fold=sin(22*v+u*1.6)+.41*sin(38*v-3*u);
      const kick=.169*sin(4.47*u+1.733*v)-.066;
      const width=(shade?.421:.636)+.218*u+.074*sin(pi*u);
      return [width*a+side*(kick*u-.127*u*u),
        -depth*u+.354*Math.abs(a)*u**4+.046*fold*u,
        -.081-.626*u-.227*sin(2.934*u)+.13*a*a-.082*fold*(1+.493*u)];
    };
    let flutter;
    if(high)flutter=livery(swath(skirt,ground,rear,26,31),31,26,K,'streamer',.118,.391);
    else{
      cloth(skirt,ground,rear,n(26,9,4),n(31,8,3));
      if(mid)for(const u of [.9,.965])thread(skirt,hem,range(12,(_,v)=>rear(u,v)),u>.94?.03:.014,11);
    }
    skirt.userData.rankRole='skirt';
    flags.push({h:skirt,s:side*.31,phase:1.084,flutter});
  }
  function sway(time,move,attack){
    for(const {h,s,phase,flutter} of flags){
      h.rotation.x=.087+.069*cos(time*3.3+phase)+.35*move+.128*attack;
      h.rotation.y=.112*s*sin(time*2.6+phase)+.154*s*move;
      h.rotation.z=.116*s*cos(time*3.1+phase)+.067*s*attack;
      flutter?.(time,move,attack);
    }
  }
  return {swath,streamer,tail,sway};
}

// A casting brings its own belt, skirt and tabard. What the painting shows
// flying in the wind hangs here: a scarf from the nape, the ends of a sash
// and the panel behind the legs. Every row is an owner, a pin and a cut.
const flown={
  P02:{cloth:[
    ['chest',[-.37,2.47,-.5],-1,.74,1.36,3.06,1.31,2.117],
    ['chest',[-.31,2.41,-.51],-1,.47,2.04,2.83,1.62,1.425],
    ['hip',[-.49,-.03,-.66],-1,.87,2.61,2.33,1.26,.797]]},
  P03:{tail:-.79,cloth:[
    ['hip',[-.45,-.02,-.66],-1,.81,2.53,2.36,1.29,.797]]},
  P05:{cloth:[
    ['hip',[-.43,-.03,-.68],-1,.88,2.71,2.28,1.22,.797],
    ['hip',[.41,-.05,-.69],1,.71,2.59,2.09,1.03,1.344]]},
  K02:{cloth:[
    ['hip',[.43,-.04,-.66],1,.83,2.63,2.07,1.43,.797],
    ['hip',[.29,-.1,-.71],1,.61,2.21,1.52,.86,1.344]]},
};
export function banners(hip,chest,F){
  const work=burden(chest,F)||(()=>{}),cut=flown[F.id];
  if(!cut)return work;
  const {streamer,tail,sway}=flying(F);
  if(cut.tail)tail(hip,cut.tail,F.blue);
  for(const [owner,...row] of cut.cloth)streamer(owner==='hip'?hip:chest,...row);
  return (time,move,attack)=>{work(time,move,attack);sway(time,move,attack);};
}

export function regalia(hip,chest,F){
  const {swath,streamer,tail,sway}=flying(F);
  const {id,type,K,hero,shade,n,mid,high,cloak,hem,gold,brass,armor,
    blue,dark,leather,range,shell,panel,seal,lotus,
    thread,cloth}=F;
  const belt=group(hip);
  if(high&&!hero&&(type===2||id==='P05'))collar(chest,F);
  if(!high)shell(belt,dark,[[-.711,.519,.395],[-.467,.791,.51],[-.224,.847,.497],[.027,.78,.482],[.19,.715,.465]]);
  shell(belt,K?cloak:leather,[[-.332,.846,.53,0,0,.046],[-.239,.918,.597,0,0,.053],[.13,.799,.545]]);
  shell(belt,armor,[[-.199,.935,.612],[.092,.897,.569],[.175,.791,.531]]);
  if(mid&&!high){
    shell(belt,gold,[[-.207,.924,.619],[-.172,.927,.619]]);
    shell(belt,gold,[[.094,.904,.578],[.14,.86,.565]]);
    for(let i=0;i<n(16,10,6);i++){
      const a=i*tau/n(16,10,6),q=group(belt,[.915*sin(a),-.021,.586*cos(a)],[0,a,0]);
      panel(q,i%2?brass:gold,[[0,-.126],[.091,-.026],[0,.117],[-.103,-.034]],.076);
    }
  }
  const dress=high&&girdle(hip,F);
  if(!high)seal(belt,[0,-.016,.719],.242,K?'sun':'gem');
  if(hero)return royalSilks(hip,chest,F,dress);
  if(high)sash(type===2?hip:chest,F);
  const front=group(hip,high?[0,0,0]:[0,-.161,.599],[0,0,0],true);
  front.userData.rankRole='skirt';
  const frontPoint=(u,v)=>{
    const x=v-.5;
    return [x*(.573+.427*u)+.045*sin(u*7),-u*1.479+.398*Math.abs(x)*u*u,
      .104+.414*u+.133*sin(u*3.39)+(.033+.057*u)*sin(x*16+u*3)];
  };
  const drape=high&&rankTab(front,F);
  if(!high)cloth(front,K?cloak:blue,frontPoint,n(14,8,4),n(13,7,4));
  if(mid&&!high){
    for(const u of [.92,.966])thread(front,hem,range(16,(_,v)=>frontPoint(u,v)),u>.94?.026:.012,14);
    const mark=group(front,frontPoint(.718,.5),[-.202,.033,0]);
    if(K&&id!=='K08')seal(mark,[.021,0,.107],.118,'sun');
    else lotus(mark,[0,-.141,.11],.373,hem);
  }
  if(id==='K03'||id==='K05'){
    for(const s of sides)streamer(chest,[.607*s,2.488,-.397],s,1.234,
      4.311,2.315+.237*s,.791,s*.722);
  }else if(id==='P08'){
    streamer(chest,[-.146,2.548,-.417],-1,1.133,3.132,2.765,1.236,2.56);
    streamer(chest,[.357,2.558,-.443],1,.961,2.803,2.716,.894,1.11);
  }else if(type!==5&&id!=='K02'&&id!=='K08'){
    streamer(chest,[-.67,2.523,-.276],-1,.659,1.294,3.124,1.266,2.117);
    if(mid)streamer(chest,[-.641,2.49,-.299],-1,.441,2.109,2.971,1.602,1.425);
  }
  const side=K?1:-1;
  if(high){
    tail(hip);
    const knot=group(hip,[side*.179,-.085,-.613],[.15,0,-side*.23]);
    for(const s of sides){
      const loop=(u,v)=>{
        const a=(u-.5)*pi;
        return [.304*s*sin(a)+s*.21,.366*(v-.5)-.133*sin(3.27*u),
          -.037-.137*cos(a)+.071*sin(v*9+u*2.4)];
      };
      swath(knot,cloak,loop,15,14);
      for(const v of [.059,.941])thread(knot,hem,range(16,(_,u)=>loop(u,v)),.009,15);
    }
    seal(knot,[0,-.056,-.256],.132,K?'sun':'gem').rotation.y=pi;
  }
  streamer(hip,[.42*side,-.082,-.461],side,.819,shade?2.318:2.739,2.289,1.234,.797);
  if(mid)streamer(hip,[-.312*side,-.147,-.511],-side,.658,shade?2.309:2.773,1.974,.945,1.344,K?cloak:blue);
  return (time,move,attack)=>{
    if(high)dress(time,move,attack);
    if(drape)drape(time,move,attack);
    else{
      front.rotation.x=-.124-.075*sin(time*4.1)-.232*move-.19*attack;
      front.rotation.z=.065*sin(time*3.7)+.076*move;
    }
    sway(time,move,attack);
  };
}
