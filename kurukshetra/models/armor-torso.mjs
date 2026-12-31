import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {plate,border,rib,sweep} from './armor-torso-sheet.mjs';
import {archerCuirass} from './armor-torso-archers.mjs';
import {pattern} from './armor-torso-patterns.mjs';

const {abs,max}=Math;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const reverse=at=>(u,v,d)=>at(1-u,1-v,d);
const mirror=line=>line.slice(1).reverse().map(([a,b,c])=>[-a,b,c]).concat(line);

// The lining turns over the trapezius. Its side cut leaves the shoulder
// socket free to slide forward, even with the weapon across the body.
function lining(g,F){
  const {range,strip,n}=F;
  const steps=n(48,20,12);
  const edge=a=>2.515-.232*max(0,cos(a))**6-.943*ease((.711-abs(cos(a)))/.483);
  const rows=range(n(18,9,5),(_,v)=>range(steps,i=>{
    const a=tau*i/steps;
    return rib(a,-.164+v*(edge(a)+.164),.027);
  }));
  if(F.mid)rows.push(range(steps,i=>rib(tau*i/steps,edge(tau*i/steps),-.099)));
  strip(g,F.dark,rows,true);
  if(!F.high)return;
  for(const s of sides){
    const shoulder=(u,v,d)=>rib(s*(.701+1.719*u),edge(.701+1.719*u)-.101+.11*v,d+.056);
    plate(g,F,F.iron,shoulder,23,5,.063);
    border(g,F,F.brass,shoulder,25,.166,.009);
    for(let i=0;i<5;i++){
      const u=.286+.091*i;
      F.rod(g,F.steel,shoulder(u,.41,.008),shoulder(u+.041,.41,.008),.061,.058,9);
    }
  }
}

function collar(g,F){
  const {high,mid,n,hero,id,type,armor,accent,iron,gold,steel,light,brass}=F;
  const tall=type===15||type===16;
  const necklace=type>=18;
  const rim=(u,v,d=0)=>{
    const opening=tall?.295:id==='P14'?0:necklace?.097:.151;
    const a=opening+u*(pi-opening),c=cos(a);
    const rise=tall?.311:necklace?.224:.129;
    const r=.574-.166*v+.031*sin(pi*v)+d;
    return [(r+.045)*sin(a),2.412+.072*(1-c)+v*rise-.061*c**4,c*r-.041];
  };
  plate(g,F,tall?iron:armor,rim,n(21,8,4),n(6,3,2),.074);
  if(!mid)return;
  border(g,F,tall?armor:gold,reverse(rim),n(26,9),.208,.014);
  const yoke=(u,v,d)=>{
    const c=cos(pi*v),y=sin(pi*v);
    const rise=.226+.041*(1-u)+d;
    return [.389+.458*u+.066*c*c,2.358+y*rise+.069*u-.054*c,
      c*(.521-.066*u+.055*y+d)-.025];
  };
  plate(g,F,iron,yoke,n(11,5),n(21,7),.078);
  const strap=(u,v,d)=>yoke(.079+.722*u,.042+.911*v,d+.037+.037*sin(pi*u));
  plate(g,F,hero?armor:steel,strap,n(8,4),n(16,7),.055);
  if(!high)return;
  border(g,F,gold,(u,v,d)=>strap(v,1-u,d),29,.09,.009);
  border(g,F,brass,(u,v,d)=>strap(1-v,u,d),29,.094,.011);
  border(g,F,steel,(u,v,d)=>strap(.253+v,1-u,d),26,.187,.007);
  if(tall){
    border(g,F,gold,(u,v,d)=>rim(u,.678+v,d),29,.055,.009);
    border(g,F,accent,(u,v,d)=>rim(u,.159+v,d),29,.416,.012);
    border(g,F,gold,(u,v,d)=>rim(v,1-u,d),12,.029,.019);
    border(g,F,F.lens,(u,v,d)=>rim(.089+.247*u,.34+v,d+.013),15,.088,.006);
  }else if(necklace){
    for(let i=0;i<15;i++){
      const u=i/15;
      const slat=(t,v,d)=>rim(u+.048*t,.091+.787*v,d+.021);
      border(g,F,i%3?iron:brass,(t,v,d)=>slat(v,1-t,d),6,1,.019);
      F.orb(g,i%4?light:F.lens,rim(u+.021,1,.009),.027,.025,.025,6);
    }
  }else if(id==='P14'){
    F.thread(g,brass,F.range(21,(_,u)=>rim(u,.691,.024)),.027,26);
    for(let i=0;i<14;i++)F.orb(g,i%3?gold:brass,rim((i+.5)/14,.691,.026),.049,.053,.047,8);
  }
}

function breast(g,F,back,fit){
  const {armor,accent,gold,brass,iron,light,steel,n,mid,high,K,id,type,shade}=F;
  const {cut,point}=fit;
  const broad=cut==='hide',arched=cut==='wing'||cut==='petal';
  const open=cut==='shell'||type===5;
  const base=1.617-point+(back?.112:0);
  const top=back?2.486:2.329;
  const field=back||shade?iron:open||type>=18||id==='P16'||id==='P14'?accent:armor;
  const plateLine=[[0,base,top],[.208,base+.106,top+.046],[.458,1.463,2.435],
    [.729,1.571,2.476],[.96,1.633,2.312],[1.129,1.597,2.074]];
  const face=sweep(mirror(plateLine),back?.083:.129,.053);
  plate(g,F,field,face,n(31,11,9),n(13,5,4),.078);
  if(mid)border(g,F,brass,face,n(37,10),.054,.009);
  const ridge=back?.119:.173;
  const bevel=broad?.066:.038;
  const heart=open?.37:broad?.29:arched?.219:.166;
  const shoulder=arched?2.453:2.367;
  const sections={
    ridge:[[.017,base,.069+base],[.211,base+.14,base+.322],[.406,1.46,1.811],
      [.757,1.582,1.942],[.919,1.726,2.134],[1.12,1.647,2.012]],
    wing:[[.013,base,base+.311],[.173,base+.081,1.692],[.373,1.414,1.875],
      [.73,1.628,2.077],[.897,1.66,1.987],[1.092,1.828,2.233]],
    petal:[[.014,base,base+.147],[.172,base+.108,1.601],[.471,1.598,1.932],
      [.789,1.652,2.127],[1.094,1.938,2.222]],
    barb:[[.011,base,base+.412],[.243,base+.156,1.767],[.374,1.471,1.744],
      [.631,1.503,1.934],[.994,1.842,2.181],[1.131,1.759,2.079]],
    hide:[[.021,base-.097,base+.29],[.246,base+.01,1.784],[.443,1.524,1.917],
      [.631,1.562,1.942],[.897,1.735,2.075],[1.126,1.677,2.202]],
    shell:[[.077,base+.044,base+.183],[.297,1.434,1.609],[.656,1.532,1.739],
      [.857,1.67,2.054],[1.134,1.868,2.207]]
  };
  const wing=sweep(sections[cut],ridge,bevel);
  const alloy=shade?accent:open&&K?brass:armor;
  for(const sign of sides){
    const side=group(g);side.scale.x=sign;
    if(!back)collar(side,F);
    plate(side,F,alloy,wing,n(23,7,5),n(9,4,3),.076);
    if(!mid)continue;
    border(side,F,K?brass:gold,wing,n(29,7),.094,.012);
    const peaks=[[0,top-.106,top+.009],[heart,top-.154,top+.091],
      [.504,2.103,2.417],[.707,2.015,shoulder],[.891,2.054,2.337],[1.065,2.193,2.263]];
    const brow=sweep(peaks,ridge-.017,.036);
    plate(side,F,shade?iron:armor,brow,n(19,6),n(8,3),.069);
    if(!high)continue;
    border(side,F,gold,reverse(brow),24,.116,.011);
    border(side,F,steel,brow,24,.091,.009);
    border(side,F,light,(u,v,d)=>wing(u,v+.131,d),24,.019,.004);
    if(back)continue;
    const vent=(u,v,d)=>brow(.469+.454*u,.123+.168*u+v,d);
    border(side,F,iron,vent,18,.208,.006);
    border(side,F,F.lens,(u,v,d)=>vent(.148+.427*u,.036+v,d+.009),12,.083,.004);
    const lower=(u,v,d)=>wing(.239+.746*u,.307+.091*u+v,d);
    border(side,F,brass,lower,24,.036,.004);
    if(arched||broad||cut==='barb'){
      const split=cut==='barb'?.128:.019;
      const upper=sweep([[heart,1.838-split,1.867],[.45,1.89-split,2.064],
        [.704,1.967,2.196],[.837,2.04,2.264],[1.012,2.197,2.225]],.206,.032);
      plate(side,F,broad?armor:arched?gold:accent,upper,17,7,.064);
      border(side,F,gold,upper,19,.086,.009);
      border(side,F,brass,reverse(upper),19,.095,.008);
    }
    if(type>=18||open){
      for(let i=0;i<8;i++){
        const a=.389+.069*i;
        F.stud(side,brass,brow(a,.806,.01),i%2?.012:.018);
      }
    }
  }
}

// Each abdominal plate uses a pivot shared across the front and back.
// The outer end rises to meet the mail and the inner end slides behind
// the next plate when the fighter doubles over.
function fauld(parent,F,back,mounts,fit){
  const {n,K,armor,accent,iron,steel,brass,gold,mid,high}=F;
  // Drona wears three ivory courses. A single broad panel of the
  // russet enamel reads as bare skin between the belt and the beads.
  const beaded=F.device==='beads',long=F.type===5||fit.cut==='shell'&&!beaded;
  const trim=beaded?brass:K?armor:long?brass:steel;
  const count=back?3:long?2:F.shade?4:3;
  const h=(1.572-.39*fit.point)/count;
  for(let j=0;j<count;j++){
    const mount=mounts[Math.round(j*mounts.length/(count-1))];
    const root=mount?(back?group(mount,undefined,[0,pi,0]):mount):parent;
    const y=j*h-.058,rise=(fit.point+.148)*(back?.493:.71+j*.098);
    const arc=fit.cut==='wing'||fit.cut==='petal'?.084:fit.cut==='barb'?-.079:.007;
    const plateLine=[[0,y,y+h+.032],[.221,y+.22*rise,y+.381*rise+h],
      [.501,y+.633*rise+arc,y+.613*rise+h],[.782,y+rise,y+.724*rise+h],
      [1.091,y+.681*rise,y+rise+.486*h],[1.312,y+.49*rise,y+.423*rise+.391*h]];
    const shell=sweep(mirror(plateLine),.081+.01*j,.051);
    const color=back?iron:F.shade||long||fit.cut==='hide'?accent:armor;
    plate(root,F,color,shell,n(25,9,7),n(8,4,2),.061);
    if(!mid)continue;
    border(root,F,gold,shell,n(33,9),.082,.009);
    if(back||!high)continue;
    for(const sign of sides){
      const side=group(root);side.scale.x=sign;
      const band=sweep(plateLine.map(([a,b,c],i)=>[a,b+.044,b+(c-b)*(.37+.091*(i===2))]),
        .129+.012*j,.031);
      plate(side,F,trim,band,16,6,.054);
      border(side,F,gold,band,19,.123,.01);
      const tip=sweep(plateLine.slice(2).map(([a,b,c],i)=>[a,b+.182*(i===1),c]),
        .134+.013*j,.03);
      plate(side,F,armor,tip,11,5,.052);
      border(side,F,brass,tip,13,.087,.01);
    }
    const w=.101+.038*j;
    const tongue=sweep([[-w,y+.094,y+.293],[0,y+.014,y+h*.776],[w,y+.094,y+.293]],.18+.012*j,.036);
    plate(root,F,long?iron:armor,tongue,9,7,.057);
    border(root,F,gold,tongue,13,.066,.008);
    const line=(u,v,d)=>tongue(.5+.26*(v-.5)*sin(pi*u),.93-.769*u,d+.003);
    border(root,F,K?brass:accent,line,14,1,.011);
  }
}

export function torso(g,F){
  // The upper course is riveted to the breastplate. The lower lames
  // turn progressively towards the hips and telescope under that edge.
  const mounts=[];
  if(F.mid){
    const count=F.high&&(F.type===13||F.shade)?3:2;
    for(let i=0;i<count;i++){
      const band=group(g,undefined,undefined,true);
      band.name='Fauld '+i;
      mounts.push(band);
    }
  }
  if(F.type===13)archerCuirass(g,F,mounts);
  else{
    lining(g,F);
    const fit=pattern(F);
    for(const back of [false,true]){
      const side=back?group(g,[0,0,0],[0,pi,0]):g;
      fauld(side,F,back,mounts,fit);
      breast(side,F,back,fit);
    }
  }
  if(!mounts.length)return;
  const T=globalThis.THREE,turn=new T.Quaternion(),bend=new T.Euler();
  return (chest,hip)=>{
    turn.copy(chest.quaternion).invert().multiply(hip.quaternion);
    bend.setFromQuaternion(turn,'YXZ');
    // Limit travel to the leather slots, including a full fall or parry.
    // Translate about each row's centre so leaning cannot peel off the hem.
    const twist=.262*Math.tanh(bend.y*1.67);
    const pitch=.102*Math.tanh(bend.x*3),bank=.119*Math.tanh(bend.z*3);
    for(let i=0;i<mounts.length;i++){
      const band=mounts[i],weight=1-i/mounts.length;
      const height=.263+.981*(1-weight);
      band.rotation.set(pitch*weight,twist*weight,bank*weight,'YXZ');
      band.position.set(0,-height,0).applyQuaternion(band.quaternion);
      band.position.y+=height+.053*weight*ease((abs(bend.x)+abs(bend.z))/.55);
    }
  };
}
