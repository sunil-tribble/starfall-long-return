import {group,pi,sin,cos,sides} from './armor-forge.mjs';
import {archerPauldron,sleeve} from './armor-torso-bowguard.mjs';
import {plate,border} from './armor-torso-sheet.mjs';
import {pattern} from './armor-torso-patterns.mjs';

const {abs}=Math;

// The top shell seats on the deltoid. Its inboard end slopes into the
// yoke, while the two plates below are free to follow the elbow.
export function shoulder(h,s,F){
  if(F.type===13)return archerPauldron(h,s,F);
  const {n,mid,high,K,heavy,archer,shade,device,id,armor,gold,brass,accent,iron,steel,light}=F;
  const {cut,span,flare}=pattern(F);
  const round=cut==='shell',wide=cut==='hide',fork=cut==='barb';
  const sweep=cut==='wing'||cut==='petal';
  const size=Math.max(.92,F.bulk);
  const g=group(h);g.scale.set(s*size,size,size);
  const cuff=mid?group(g,undefined,undefined,true):g;
  const slide=high?group(g,undefined,undefined,true):g;
  const crown=(u,v,d)=>{
    const a=(v-.5)*(round?3.819:3.314);
    const w=abs(sin(a)),c=cos(a),outer=u**3;
    const base=-.602+.319*w*w;
    const tip=span-(fork?.34:round?.224:.159)*w*w;
    const x=base+(tip-base)*u+(u-.5)*d;
    const camber=(wide?.531:round?.507:.459)+.053*sin(pi*u)-.146*(1-u)**3;
    const ridge=fork?.046*(1-w):sweep?.033*c*c:0;
    const y=(camber+flare*outer+ridge+d)*c-.029-.079*w*w*outer;
    const z=-(camber+.063+d+.027*outer)*sin(a);
    return [x,y,z];
  };
  const lamina=(u,v,d)=>{
    const a=(u-.5)*(wide?3.977:3.727),c=cos(a),w=abs(sin(a));
    const length=shade?.346:wide?.504:archer?.384:.463;
    const hem=round?.052*c*c:fork?-.081*(1-w):.058*sin(2*pi*w);
    const radius=.354+.057*v+.018*sin(pi*v)+(wide?.036:.009)+d;
    const y=-length+.149*w+(length+.182-.134*w)*v+hem*(1-v);
    return [c*radius,y,-sin(a)*(radius+.013)];
  };
  plate(cuff,F,armor,lamina,n(23,9,6),n(7,4,3),.062);
  if(mid){
    border(cuff,F,gold,lamina,n(25,8),.094,.013);
    const backing=(u,v,d)=>lamina(.035+.93*u,.046+.927*v,d-.041);
    plate(cuff,F,iron,backing,n(14,6),n(5,3),.039);
    if(high){
      const skirt=(u,v,d)=>{
        const lift=.038*abs(2*u-1)+.036*sin(pi*u);
        return lamina(.014+.972*u,.211+.72*v+lift,d+.049-.054*v*v);
      };
      plate(slide,F,iron,skirt,21,8,.06);
      const blade=(u,v,d)=>skirt(.027+.946*u,.073+.732*v,d+.021+.035*sin(pi*v));
      plate(slide,F,sweep?accent:armor,blade,21,7,.041);
      border(slide,F,gold,blade,29,.081,.011);
      border(slide,F,brass,(u,v,d)=>blade(u,.124+v,d),27,.035,.006);
      for(const sign of sides){
        const at=t=>lamina(.5+.392*sign,.073+.683*t,.009);
        F.rod(cuff,iron,at(0),at(1),.028,.031,9);
        for(const t of [.068,.316,.771])F.rod(cuff,brass,at(t),at(t+.086),.035,.035,9);
        F.stud(cuff,light,at(.025),.03);
      }
    }
  }
  const lining=(u,v,d)=>crown(.055+.882*u,.5+(v-.5)*1.097,d-.065);
  plate(g,F,F.dark,lining,n(12,6,4),n(16,7,5),.069);
  const metal=id==='P14'||id==='P16'||id==='P15'||shade?accent:armor;
  plate(g,F,metal,crown,n(19,8,6),n(24,11,7),.067);
  if(!mid)return;
  const rim=(u,v,d)=>crown(1-v,u,d);
  border(g,F,gold,rim,n(31,12),.073,.014);
  const ridge=(u,v,d)=>{
    const cusp=abs(2*v-1),crest=.042*(1-cusp)+.017*sin(pi*u);
    const cut=fork?.258*cusp:sweep?.119*cusp:.041*cusp;
    return crown(.046+.891*u-cut*u,.09+.82*v,d+.018+crest);
  };
  plate(g,F,round||sweep?armor:metal,ridge,n(16,6),n(22,8),.055);
  if(high){
    border(g,F,brass,(u,v,d)=>rim(u,.087+v,d),29,.019,.011);
    border(g,F,light,(u,v,d)=>rim(u,.021+v,d+.014),27,.015,.008);
    border(g,F,gold,(u,v,d)=>ridge(1-v,u,d),25,.031,.009);
    for(const sign of sides){
      const seam=(u,v,d)=>sign===1?crown(u,v,d):crown(1-u,1-v,d);
      border(g,F,gold,seam,26,.061,.017);
      border(g,F,brass,(u,v,d)=>seam(u,.079+v,d),26,.016,.006);
      const inlay=(u,v,d)=>{
        const t=sign===1?u:1-u;
        const foot=.115+.092*t+.077*sin(t*pi);
        const rise=(wide?.321:sweep?.196:.152)*sin(pi*t)+.028;
        return seam(.073+.819*u,foot+rise*v,d+.065+.032*sin(pi*v));
      };
      plate(g,F,wide?metal:sweep?accent:armor,inlay,14,6,.074);
      border(g,F,gold,inlay,19,.107,.011);
      border(g,F,steel,(u,v,d)=>inlay(1-u,1-v,d),19,.077,.005);
      for(let j=0;j<9;j++){
        const t=.072+.099*j;
        F.thread(g,brass,[seam(t,.023,.019),seam(t+.052,.04,.019),seam(t+.086,.022,.018)],.005,4);
      }
      if(device==='star'||id==='P16'||id==='P15'||!F.hero){
        const feather=(u,v,d)=>inlay(.091+.821*u,.29+v*(.04+.422*sin(pi*u)),d);
        border(g,F,K?brass:gold,feather,24,1,.013);
      }
    }
  }
  // Masks and horns remain legible from the front as the hands cross
  // a two-handed haft. An archer needs more travel along the shaft.
  return sleeve(h,s,cuff,high&&slide,heavy?.319:archer?.862:.541);
}

// Conch guard. The spiral is pressed into the entire face of the metal.
// Gold follows the recessed channel between whorls of the same shell.
export function conch(face,s,F){
  const {range,n,strip,mid,high,ivory,brass,gold,thread}=F;
  const g=group(face,[0,.018,.112],[-.216,0,0]);
  const point=(r,a,d=0)=>{
    const t=18*r-s*a;
    const roll=(1-cos(t))*(.034+.016*r)*sin(pi*r)**.44;
    const z=.901-.452*r*r+roll+d;
    return [r*.694*sin(a),r*.632*cos(a),z];
  };
  const count=n(43,15,8),loop=(r,d)=>range(count,i=>point(r,2*pi*i/count,d));
  const faceRows=range(n(28,10,5),(_,t)=>loop(.001+.999*t,0));
  faceRows.push(loop(.948,-.128),loop(.728,-.357));
  strip(g,ivory,faceRows,true);
  const path=range(n(94,32,12),(_,t)=>{
    const r=.009+.916*t;
    return point(r,s*18*r,.016);
  });
  thread(g,gold,path,mid?.022:.031,path.length);
  if(mid)strip(g,brass,[loop(.885,.002),loop(.913,.021),loop(.946,.019),loop(.951,0)],true);
  if(high){
    strip(g,gold,[loop(.913,.023),loop(.928,.027),loop(.948,.018)],true);
    for(let j=0;j<16;j++){
      const a=j*pi/8;
      F.stud(g,gold,point(.867,a,.009),.018);
    }
  }
}
