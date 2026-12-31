// Decorative profiles around the same cranium as the skin and hair.
import {sides,tau} from './faces-atelier.mjs';
import {gemstone} from './faces-crown.mjs';

const {sin,cos,PI,abs,max}=Math;
const ivory=0xe5d7b5,gold=0xf6c971,brass=0x9e5b24,dark=0x3a221c;
const royal=new Set(['swan','scorpion','stallion','serpent']);
const radial=(count,f)=>Array.from({length:count+1},(_,i)=>f(i*tau/count,i));

// The same inner ellipse and rise guide the silk lining and the hair
// beneath it, including the shallower band under a plume.
export function circlet({gear:{motif},brow}){
  const king=royal.has(motif);
  const hunter=motif==='beads'||motif==='arrow'||motif==='plume';
  const tusk=motif==='tusks';
  const height=hunter?.06:king?.21:tusk?.102:.145;
  const edge=motif==='arrow'?-.026:hunter?.001:king?.026:0;
  const level=(tusk?.644:hunter?.65:.587)-.026;
  return {height,level,radius:.357*brow+edge,king,hunter};
}

function band(h){
  const {gear,metal,stone,grid,high,mid,n,sweep,jewel}=h;
  const {motif,metal:tone,gem,silk}=gear;
  const flame=motif==='flame',wolf=motif==='wolf';
  const {height,level,radius,king,hunter}=circlet(h);
  const at=(a,v,r=0)=>{
    const x=radius+(motif==='arrow'?.012:.031)*sin(.78*v)+r;
    // The slim sun band passes over the widest part of the occiput.
    const rear=motif==='sun'?.018*max(0,-cos(a))**6:0;
    return [sin(a)*x,level+.103*cos(a)+v*height,cos(a)*(x+.027+rear)-.049];
  };
  const count=n(58,18,10);
  grid(metal,brass,count,2,(u,v)=>at(tau*u,v,-.016+.011*sin(v*PI)));
  grid(stone,silk,count,n(6,2,1),(u,v)=>[...at(tau*u,v,.002+.011*sin(v*PI)),.64+.25*cos(v*tau*2)]);
  if(mid){
    for(const v of [0,1]){
      const path=radial(count,a=>at(a,v,.012));
      sweep(metal,tone,path,hunter?.012:.017,count,n(7,3,3));
    }
  }
  // A gold leaf extends up from its pivot at the edge of the circlet.
  function leaf(a,length,width,lean=0,depth=0,main=false){
    const offset=(dy,x=0,z=0)=>at(a+x+lean*dy,dy*length/height-.074,depth+z+.027+.027*dy);
    const points=n(7,3,2);
    grid(metal,tone,n(10,5,4),points,(u,t)=>{
      const b=u*tau,s=max(.011,sin(t*PI)**.71*(1.282-.66*t));
      return [...offset(t,width*s*sin(b),(.02+.01*s)*s*cos(b)),.57+.56*abs(cos(b))];
    });
    if(mid&&(main||high)){
      const atStone=(x,y,z)=>offset(.155+y/length,x*2.29,z+.025);
      if(high)gemstone(h,gem,atStone,width*.202,length*.62,.023,.417);
      else jewel(stone,gem,atStone(0,length*.27,.013),width*.194,length*.205,.024,6,3);
    }
    if(!high)return;
    for(const side of sides){
      const points=[[.092,.1],[.221,.578],[.39,.72],[.55,.607],[.78,.25],[.98,.02]];
      sweep(metal,gold,points.map(([t,w])=>offset(t,side*w*width,.025)),[.004,.015,.011,.001],10,5);
    }
  }
  function center(radius,depth=.047){
    const p=at(0,.58,depth);
    jewel(metal,tone,p,radius,radius,.05,n(16,8,4),n(8,4,2));
    if(mid)jewel(stone,gem,[p[0],p[1],p[2]+.044],radius*.647,radius*.63,.036,n(14,6,3),n(7,4,2));
    return p;
  }
  if(king||flame||wolf){
    const petals=flame?11:wolf?7:motif==='serpent'?11:9;
    for(let j=1;j<petals;j++){
      const a=j*tau/petals;
      const length=flame?.264+.097*cos(a)+.083*sin(12*a):
        wolf?.124+.198*abs(sin(a))**7:.278+.074*cos(a);
      leaf(a,length,PI/petals*.893,flame?.145*cos(j):.04*sin(j));
    }
    leaf(0,flame?.561:wolf?.233:motif==='swan'?.532:.391,.349,0,.064,true);
    if(mid)for(const side of sides)leaf(.365*side,flame?.438:.31,.17,.056*side,.075,true);
  }else if(motif==='sun'||motif==='star'){
    const [x,y,z]=center(.078);
    const count=motif==='sun'?12:6;
    for(let j=0;j<count;j++){
      const a=j*tau/count;
      const ray=(r,d)=>[x+sin(a)*r,y+cos(a)*r,z+d];
      sweep(metal,tone,[ray(.061,.006),ray(.091,.024),ray(.113+.027*cos(j*PI),.016)],
        [.013,.019,.0008],n(4,2,1),n(6,3,3),.675);
    }
    if(mid)sweep(metal,gold,radial(n(33,11,6),a=>[x+.103*sin(a),y+.103*cos(a),z+.016]),.005,n(33,11,6),n(5,3,3));
  }else if(motif==='tiger'){
    center(.067);
    for(const side of sides)for(let j=0;j<3;j++){
      const a=(.257+.166*j)*side;
      const p=[at(a,.074,.034),at(a+.107*side,.381,.047),at(a+.174*side,.923,.036)];
      sweep(metal,tone,p,[.003,.031,.007],n(8,4,2),n(6,3,3));
    }
  }else if(motif==='arrow'){
    const tip=at(0,-.073,.019),shaft=at(0,1.76,.013);
    sweep(metal,ivory,[tip,shaft],.01,1,n(7,3,3));
    for(const side of sides){
      sweep(metal,tone,[at(side*.18,.57,.022),tip,at(side*.153,1.23,.044)],[.004,.025,.006],n(9,4,2),n(5,3,3));
    }
    center(.038);
  }else if(motif==='beads'){
    const count=n(32,15,8);
    for(let i=0;i<count;i++){
      const a=i*tau/count;
      jewel(stone,i%3?0x753826:tone,at(a,.43,.025),.049,.046,.041,n(8,5,3),n(6,3,2));
    }
  }else if(motif!=='tusks'){
    leaf(0,motif==='plume'?.147:.224,.197,0,.025,true);
  }
  if(high)for(let i=0;i<(hunter?34:72);i++){
    const a=tau*i/(hunter?34:72);
    const r=i%4?.006:.013;
    jewel(metal,i%4?tone:gold,at(a,.233,.014),r,r,r,5,3);
    if(i%6===3&&!hunter)jewel(stone,gem,at(a,.604,.035),.019,.022,.024,7,4);
  }
  return at;
}

function wings(h,at){
  const {metal,n,gear,sweep,mid,high,jewel}=h;
  const swan=gear.motif==='swan',wolf=gear.motif==='wolf',plume=gear.motif==='plume';
  const count=wolf?2:plume?5:n(7,4,3);
  for(const side of sides){
    const root=at(side*(plume?1.071:.796),.117,.026);
    const [x,y,z]=root;
    jewel(metal,gear.metal,root,.049,.056,.047,n(10,6,4),n(6,3,2));
    if(mid)jewel(h.stone,gear.gem,[x+side*.016,y,z+.033],.03,.031,.028,n(11,5,3),n(5,3,2));
    for(let j=0;j<count;j++){
      const f=j/(count-1),lift=wolf?.398-.17*f:plume?.319-.112*f:
        swan?.434-.152*f:.36-.178*f;
      const sweepAt=t=>{
        const delta=side*((wolf?.133:.072)+f*(plume?.089:.193));
        return [x+delta*t+.054*side*sin(PI*t),y+lift*t+.05*sin(PI*t),
          z-t*(wolf?.062:.106+.114*f)+.038*sin(t*PI)];
      };
      const path=Array.from({length:6},(_,k)=>sweepAt(k/5));
      const color=wolf?0x3f2633:plume?(j%2?0x174a59:0x137a78):ivory;
      sweep(metal,gear.metal,path,[.009,.046,.034,.003],n(10,5,3),n(6,4,3),.57);
      if(mid){
        const enamel=path.map(([x,y,z])=>[x+.006*side,y,z+.017]);
        sweep(h.stone,color,enamel,[.001,.034,.023,.001],n(10,5,3),n(5,3,3),.48);
      }
      if(high){
        const ridge=path.map(([x,y,z])=>[x+.006*side,y,z+.031]);
        sweep(metal,gear.metal,ridge,[.004,.005,.001],10,4);
      }
    }
  }
}

function horns(h,at){
  const {n,metal,sweep,high,mid,jewel,stone,gear}=h;
  const giant=gear.motif==='tusks';
  for(const side of sides){
    const [x,y,z]=at(1.26*side,.55,0);
    const arc=giant?[[0,-.046,0],[.123,.043,.012],[.151,.146,-.056],[.12,.26,-.083],[.061,.344,-.086]]:
      [[-.02,-.028,0],[.161,.021,.018],[.272,.101,.011],[.332,.247,.076],[.242,.391,.185]];
    const path=arc.map(([dx,dy,dz])=>[x+side*dx,y+dy,z+dz]);
    sweep(metal,giant?brass:0x43251d,path,[.112,.093,.075,.054,.004],n(21,7,4),n(13,6,4));
    jewel(metal,gear.metal,[x,y,z+.046],.119,.131,.102,n(14,7,4),n(7,3,2));
    if(mid){
      jewel(stone,gear.gem,[x,y,z+.128],.064,.074,.049,n(11,6,3),n(5,3,2));
      sweep(metal,gold,path.slice(3),[.061,.003],n(7,2,2),n(11,5,3));
    }
    if(high)for(let j=1;j<=6;j++){
      const t=j/7,[a,b]=path.slice(1,3);
      const p=a.map((v,i)=>v+(b[i]-v)*t);
      jewel(metal,gear.metal,p,.092-.016*t,.081-.012*t,.092-.015*t,12,6);
    }
    if(giant){
      const tusk=[[.084,.141,.337],[.126,.175,.382],[.151,.246,.394],[.143,.308,.413]];
      sweep(stone,ivory,tusk.map(([x,y,z])=>[x*side,y,z]),[.034,.029,.017,.001],n(14,5,3),n(9,5,3));
      if(mid)jewel(metal,gold,[side*.133,.196,.383],.028,.014,.027,9,4);
    }
  }
}

// Wraps are ribbons wound around a shallow ellipsoid, with the overlap
// displaced from the previous fold. Crossed hems meet beneath the clasp.
function turban(h){
  const {gear,metal,stone,sweep,grid,jewel,n,high,mid}=h;
  const purple=gear.motif==='dice',saffron=gear.motif==='tiger';
  const width=purple?.49:saffron?.39:.418;
  const lift=purple?.477:saffron?.151:.329;
  const cloth=h.finish('turban',.034,.796);
  const tone=gear.silk;
  if(high)cloth.separate=true;
  const point=(a,v,d,layer)=>{
    const rise=(saffron?.636:.658)+v*lift+.051*cos(a)+.026*sin(2*a+v);
    const pinch=saffron?1:1-.085*(1-v)-.196*v**4;
    const r=width*pinch+d;
    const twist=(purple?.102:saffron?.036:.066)*sin(a+.965*layer)+.014*sin(3*a+layer)+.021*cos(3*a);
    return [sin(a)*r+(purple?.051:-.025)*v,rise+twist,(r+.035)*cos(a)-.066-.039*v];
  };
  if(!saffron)jewel(cloth,tone,[0,.89,-.069],width*.964,purple?.362:.272,width*1.023,n(36,14,9),n(17,7,5));
  const layers=n(purple?8:5,4,3),across=n(58,19,10),span=saffron?.625:.344;
  const hem=(a,j,d)=>point(a,j/(layers-1)-span*.482,d,layers-j);
  // The lowest turn folds back against the temple. Without this return
  // the far edge of the wrap is visible from below the brow.
  grid(cloth,tone,across,2,(u,v)=>{
    const p=hem(tau*u,0,.026-(purple?.19:.122)*(1-v));
    p[1]+=.059*(1-v)**2;
    return [...p,.27+.28*v];
  });
  for(let j=0;j<layers;j++){
    const t=j/(layers-1),lifted=layers-j;
    const at=(a,v,d=0)=>{
      const p=point(a,t+span*(v-.482),.031*sin(PI*v)+.027+.008*t+d,lifted);
      // The turns tilt in different directions. Carry the upper selvage
      // behind the next hem wherever the two folds would pull apart.
      if(j+1<layers){
        const gap=hem(a,j+1,0)[1]+.046-point(a,t+span*.518,0,lifted)[1];
        p[1]+=max(0,gap)*v*v;
      }
      return p;
    };
    grid(cloth,tone,across,n(9,4,2),(u,v)=>{
      const a=u*tau;
      const pleat=sin(16*v+2*sin(a*3+j)+.7*sin(14*a));
      return [...at(a,v,.006*pleat),.59+.287*sin(PI*v)+.087*pleat];
    });
    if(!mid)continue;
    const count=n(54,18,9);
    sweep(metal,gear.metal,radial(count,a=>at(a,.105,.006)),j%3?.004:.007,count,n(4,3,3));
    if(high)for(const v of [.18,.93]){
      sweep(cloth,tone,radial(46,a=>at(a,v,.004)),.008,46,5);
    }
  }
  const cy=purple?.827:saffron?.774:.803;
  const cx=purple?-.097:saffron?.155:0;
  const cz=width+.052;
  if(!saffron){
    const at=(x,y,z)=>[cx+x-.114*y,cy+y-.123,cz+z];
    jewel(metal,gear.metal,at(0,.124,0),.108,.152,.041,n(10,6,4),n(7,4,2));
    if(high){
      gemstone(h,gear.metal,at,.103,.272,.076,.39);
      gemstone(h,gear.gem,(x,y,z)=>at(x,y+.032,z+.058),.064,.19,.046,.441);
      for(const s of sides){
        const fillet=[[0,0],[.087,.094],[.043,.215],[0,.291]];
        sweep(metal,gold,fillet.map(([x,y])=>at(s*x,y,.035)),[.012,.01,.004],16,5);
      }
    }else jewel(stone,gear.gem,at(0,.135,.05),.069,.105,.038,n(10,5,4),n(7,4,2));
    if(mid){
      jewel(metal,gear.metal,at(.006,-.013,.017),.026,.054,.024,7,4);
      for(const s of sides){
        const count=n(24,9,4);
        const onChain=t=>{
          const ang=Math.asin(cx/width)*(1-t)+s*t*1.416;
          const distance=width+.055-.044*t;
          return [sin(ang)*distance,cy+.051+.029*t-.109*sin(t*PI),
            -.064+(distance+.075)*cos(ang)];
        };
        for(let j=0;j<count;j++){
          const p=onChain(j/(count-1));
          jewel(metal,j%3?gear.metal:gold,p,.022,.022,.022,n(7,4,3),n(5,2,2));
        }
      }
    }
  }
  if(purple){
    const edge=s=>[[s*.052-.341,.98,.202],[s*.093-.444,.804,.094],
      [s*.143-.441,.533,.041],[s*.064-.511,.298,-.118],[s*.088-.491,-.002,-.333]];
    for(let i=-1;i<=1;i++){
      sweep(cloth,tone,edge(i),[.035,.112,.082,.019,.0009],n(16,6,3),n(6,4,3),.54);
      if(mid&&i)sweep(metal,gear.metal,edge(i),.009,n(15,5,3),n(4,3,3));
    }
  }
}

function crest(h){
  const {gear,n,metal,stone,hair,high,mid,jewel,sweep}=h;
  const stallion=gear.motif==='stallion';
  if(stallion){
    for(let i=0;i<n(22,8,4);i++){
      const k=i/n(22,8,4),l=.112*sin(14*k);
      const path=[[0,.813,.126],[.077*l,1.067,.078],[l,1.249+.053*cos(17*k),-.188],
        [l,1.186+.061*sin(13*k),-.628],[l-.059,.685+.153*cos(9*k),-.947]];
      sweep(hair,i%2?0x901719:0xa92515,path,[.023,.078,.067,.042,.002],n(21,7,4),n(6,4,3),.89,true);
      if(high){
        const strand=path.map(([x,y,z])=>[x+.068*cos(i*4.3),y+.047,z+.038*sin(i)]);
        h.fiber(strand,.0067,17,0xf05320,.026);
      }
    }
  }else if(gear.motif==='scorpion'){
    const trail=[[0,.814,-.271],[0,1.142,-.449],[0,1.348,-.196],[0,1.356,.047],[0,1.264,.215],[0,1.112,.22]];
    sweep(metal,brass,trail,[.096,.086,.077,.066,.034,.002],n(26,8,5),n(10,5,3));
    const curve=new globalThis.THREE.CatmullRomCurve3(trail.map(p=>new globalThis.THREE.Vector3(...p)));
    if(mid)for(let i=1;i<9;i++){
      const p=curve.getPointAt(i/10),r=.113-.056*i/9;
      jewel(metal,i%3?gear.metal:dark,p.toArray(),r,r,r,n(11,5,3),n(7,3,2));
    }
  }else{
    const snake=[[0,.834,.339],[-.113,1.058,.272],[-.032,1.227,.286],[0,1.164,.468]];
    sweep(metal,gear.metal,snake,[.034,.059,.072,.065],n(21,9,4),n(11,6,4));
    jewel(metal,gear.metal,snake[3],.081,.066,.068,n(14,7,4),n(8,4,2));
    for(const side of sides){
      jewel(stone,gear.gem,[.041*side,1.172,.515],.014,.014,.014,n(7,5,4),n(4,2,2));
      const hood=[[0,.908,.248],[.116*side,1.09,.238],[.175*side,1.254,.182],[0,1.26,.146]];
      sweep(metal,gear.metal,hood,[.016,.121,.082,.014],n(12,6,3),n(11,6,4),.68);
      if(high)for(let j=0;j<7;j++){
        const a=j*.355;
        jewel(stone,j%2?gear.gem:dark,[side*(.121+.039*sin(a)),1.078+.159*j/7,.287-.045*j/7],.033,.018,.034,9,4);
      }
    }
  }
}

export function diadem(h){
  const {motif}=h.gear;
  if(motif==='dice'||motif==='star'||motif==='tiger')turban(h);
  if(motif==='dice'||motif==='star')return;
  const at=band(h);
  if(motif==='tusks'||motif==='bull')horns(h,at);
  if(motif==='wings'||motif==='plume'||motif==='swan'||motif==='wolf')wings(h,at);
  if(motif==='stallion'||motif==='scorpion'||motif==='serpent')crest(h);
}
