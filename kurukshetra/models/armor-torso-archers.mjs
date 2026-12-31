import {group,pi,tau,cos,sin,sides,mix} from './armor-forge.mjs';
import {plate,border} from './armor-torso-sheet.mjs';
import {padma,surya} from './armor-torso-emblems.mjs';

const {abs,min,max,exp}=Math;
const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x);
const bulge=x=>exp(-x*x);

// Cut the leather, plates and rails on a common last. Angles are measured
// around the ribs from the sternum, so a line can run continuously from
// the front to the back even as the waist tapers and the chest flattens.
function rib(a,y,d=0){
  const s=sin(a),c=cos(a),w=abs(s),chest=smooth((y-.59)/1.48);
  const belt=bulge((y-.026)/.31);
  const collar=smooth((y-2.03)/.61);
  const pec=bulge((y-1.963)/.38)*bulge((w-.44)/.41);
  const width=.667+.297*chest+.048*belt-.091*collar;
  const depth=.421+.136*chest+.029*belt-.118*collar+(c>0?.042*pec:.006);
  return [s*(width+d),y,c*(depth+d)*(1+.222*s*s)-.034*collar];
}

function neck(a){
  const c=cos(a);
  const cutaway=smooth((.785-abs(c))/.542);
  return 2.533-.207*max(0,c)**7+.029*max(0,-c)**3-.932*cutaway;
}

function liner(g,F){
  const {n,mid,high,range,strip,dark,steel,iron,brass}=F;
  const count=n(64,26,14);
  const lining=range(n(24,10,5),(_,v)=>range(count,i=>{
    const a=tau*i/count;
    return rib(a,-.151+(neck(a)+.151)*v,.018);
  }));
  if(mid)lining.push(range(count,i=>rib(tau*i/count,neck(tau*i/count),-.086)));
  strip(g,dark,lining,true);
  if(!high)return;
  for(const s of sides){
    const side=group(g);side.scale.x=s;
    // Bind the edge of the cutout and run a cable down to the side stay.
    const edge=t=>rib(.163+2.849*t,neck(.163+2.849*t)-.026,.033);
    F.thread(side,iron,range(50,(_,t)=>edge(t)),.041,68);
    F.thread(side,steel,range(50,(_,t)=>rib(.163+2.849*t,neck(.163+2.849*t)-.092,.03)),.017,68);
    for(const t of [.34,.371,.401,.498,.603,.63,.658]){
      F.rod(side,brass,edge(t),edge(t+.021),.048,.048,12);
    }
    const bridge=sweep([[.827,1.291,1.498],[1.051,1.428,1.618],[1.323,1.209,1.389],
      [1.573,1.146,1.433],[1.814,1.221,1.372],[2.125,1.374,1.558],[2.354,1.294,1.515]],.144,.028);
    plate(side,F,F.armor,bridge,29,8,.079);
    border(side,F,F.gold,bridge,36,.107,.011);
    border(side,F,brass,(u,v,d)=>bridge(1-u,1-v,d),36,.04,.008);
    for(const a of [1.385,1.789]){
      const stay=t=>rib(a,.019+1.318*t,.06);
      F.thread(side,iron,[stay(0),stay(.42),stay(.7),stay(1)],.067,12);
      for(const [t,v] of [[.071,.278],[.493,.813],[.874,.996]]){
        F.rod(side,steel,stay(t),stay(v),.059,.061,14);
        for(const k of [t,v])F.rod(side,brass,stay(k-.015),stay(k+.015),.074,.074,14);
      }
    }
  }
}

// Each column gives the meridian and lower and upper cuts. The crease
// follows those corners all the way around the ribcage.
function sweep(profile,depth,fold=.026){
  return (u,v,d=0)=>{
    const k=u*(profile.length-1),i=min(profile.length-2,Math.floor(k));
    const [a,lo,hi]=mix(profile[i],profile[i+1],k-i);
    const camber=min(v*1.93,(1-v)*2.078);
    return rib(a,lo+v*(hi-lo),depth+d+fold*camber);
  };
}

function collar(g,F){
  const {gold,brass,light,iron,armor,high,mid,solar,n}=F;
  const lip=sweep([[0,2.278,2.346],[.179,2.315,2.396],[.412,2.322,2.414],
    [.672,2.318,2.497],[.918,2.337,2.493]],.077,.012);
  plate(g,F,solar?brass:iron,lip,n(22,6,4),n(5,3,2),.074);
  if(!mid)return;
  border(g,F,gold,(u,v,d)=>lip(1-u,1-v,d),n(33,9),.223,.013);
  // The fixed yoke fits over the trapezius and passes beneath the cap.
  // Its inner edge continues around the neck when the humerus slides out.
  const yoke=(u,v,d)=>{
    const a=pi*v,c=cos(a),rise=sin(a);
    const x=.352+.497*u+.073*c*c;
    const y=2.383+.088*u-.051*c+rise*(.287-.116*u+d);
    return [x,y,c*(.547-.144*u+.034*rise+d)-.026];
  };
  plate(g,F,iron,yoke,n(16,6),n(31,8),.089);
  const strap=(u,v,d)=>yoke(.073+.651*u,.029+.917*v,d+.039+.031*sin(pi*u));
  plate(g,F,armor,strap,n(9,4),n(24,8),.042);
  if(high){
    border(g,F,gold,(u,v,d)=>strap(v,1-u,d),39,.127,.013);
    border(g,F,brass,(u,v,d)=>strap(.253+v,1-u,d),39,.113,.009);
    border(g,F,iron,(u,v,d)=>strap(.424+v,1-u,d),39,.276,.008);
    border(g,F,F.energy,(u,v,d)=>strap(.493+v,.385-.227*u,d+.01),14,.144,.007);
    border(g,F,gold,(u,v,d)=>strap(1-v,u,d),39,.093,.012);
  }
  const trim=sweep([[.109,2.308,2.337],[.329,2.337,2.432],[.637,2.401,2.544],[.962,2.388,2.516]],.111,.02);
  plate(g,F,armor,trim,n(23,5),n(7,3),.054);
  if(high){
    border(g,F,gold,trim,34,.144,.009);
    border(g,F,light,(u,v,d)=>trim(u,.193+v,d),31,.04,.007);
    for(let i=0;i<7;i++){
      const t=.36+.081*i;
      F.thread(g,brass,[trim(t,.282,.002),trim(t+.057,.573,.003),trim(t+.063,.684,.003)],.004,5);
    }
  }
}

function lotusPlate(g,F){
  const {n,mid,high,accent,armor,gold,light,brass}=F;
  const enamel=sweep([[-.751,1.894,2.291],[-.468,1.558,2.326],[-.203,1.397,2.349],
    [0,1.321,2.29],[.203,1.397,2.349],[.468,1.558,2.326],[.751,1.894,2.291]],.096,.002);
  plate(g,F,accent,enamel,n(37,12,7),n(17,6,4),.072);
  padma(g,F);
  for(const s of sides){
    const side=group(g);side.scale.x=s;
    collar(side,F);
    const brow=sweep([[0,2.247,2.29],[.136,2.287,2.371],[.356,2.26,2.357],
      [.58,2.217,2.367],[.86,2.211,2.427]],.146,.014);
    plate(side,F,armor,brow,n(25,6,4),n(7,3,2),.063);
    const wing=sweep([[.015,1.214,1.513],[.094,1.246,1.607],[.202,1.372,1.69],
      [.445,1.514,1.928],[.719,1.614,2.114],[.901,1.694,2.031],[1.117,1.666,2.128]],.138,.067);
    plate(side,F,armor,wing,n(37,9,5),n(14,5,3),.086,.018);
    if(!mid)continue;
    const bridge=sweep([[.503,2.007,2.24],[.566,1.91,2.316],[.742,2.083,2.364],
      [.867,2.229,2.348]],.128,.01);
    plate(side,F,armor,bridge,n(16,5),n(6,3),.071);
    const edge=sweep([[.041,1.189,1.26],[.208,1.276,1.407],[.428,1.416,1.556],
      [.717,1.529,1.657],[.977,1.567,1.736],[1.081,1.611,1.693]],.114,.026);
    plate(side,F,gold,edge,n(29,8),n(8,3),.073);
    if(!high)continue;
    border(side,F,brass,wing,37,.022,.004);
    border(side,F,light,(u,v,d)=>edge(u,v+.094,d),39,.074,.009);
    border(side,F,brass,(u,v,d)=>edge(u,v+.255,d),39,.438,.005);
    for(let i=0;i<13;i++){
      const u=.14+i*.059;
      F.thread(side,gold,[edge(u,.275,.007),edge(u+.023,.651,.011),edge(u+.059,.368,.009)],.007,6);
    }
    // Chamfer along the upper edge inside the open lattice.
    border(side,F,F.steel,(u,v,d)=>wing(1-u,1-v,d),41,.026,.004);
    border(side,F,brass,(u,v,d)=>wing(.378+.616*u,.684+.23*u+v,d),39,.011,.004);
    const lock=sweep([[0,1.166,1.46],[.039,1.151,1.463],[.105,1.202,1.617],
      [.154,1.323,1.638]],.203,.025);
    plate(side,F,armor,lock,15,8,.107);
    border(side,F,gold,lock,18,.057,.009);
  }
}

function solarPlate(g,F){
  const {armor,iron,gold,brass,light,energy,high,mid,n}=F;
  const backing=sweep([[-1.083,1.65,2.136],[-.618,1.472,2.388],[0,1.164,2.343],
    [.618,1.472,2.388],[1.083,1.65,2.136]],.053,.01);
  plate(g,F,iron,backing,n(35,12,7),n(13,6,3),.057);
  for(const s of sides){
    const h=group(g);h.scale.x=s;
    collar(h,F);
    const upper=sweep([[0,1.887,2.264],[.233,1.894,2.309],[.527,2.027,2.361],
      [.786,2.065,2.355],[1.006,2.211,2.341]],.116,.055);
    const lower=sweep([[0,1.189,1.863],[.25,1.309,1.893],[.476,1.484,1.943],
      [.706,1.57,1.926],[.939,1.737,1.99],[1.127,1.991,2.01]],.117,.058);
    for(const shell of [upper,lower]){
      plate(h,F,armor,shell,n(26,8,5),n(13,4,3),.071,.024);
      if(mid)border(h,F,gold,shell,n(33,8),.112,.014);
      if(!high)continue;
      border(h,F,light,(u,v,d)=>shell(1-u,1-v,d),37,.043,.009);
      border(h,F,brass,(u,v,d)=>shell(u,.144+v,d),36,.018,.004);
      const slit=(u,v,d)=>shell(.451+.456*u,.211+.164*u+v*(.51-.337*u),d);
      border(h,F,brass,slit,27,.035,.006);
      for(const u of [.407,.729])F.stud(h,brass,shell(u,.048,.014),.011);
    }
    if(!high)continue;
    const leaf=sweep([[.328,2.116,2.134],[.508,2.129,2.28],[.744,2.211,2.326],[.978,2.312,2.346]],.167,.023);
    plate(h,F,gold,leaf,17,7,.056);
    const notch=sweep([[.492,1.847,1.886],[.734,1.939,2.081],[1.017,2.058,2.11]],.08,.006);
    plate(h,F,brass,notch,17,6,.042);
    const seam=(u,v,d)=>notch(.449+.417*u,.352+v,d);
    border(h,F,energy,seam,19,.236,.008);
    // A deep fold in the lower bevel turns toward the underarm slot.
    const fin=sweep([[.348,1.36,1.469],[.559,1.485,1.659],[.818,1.669,1.812],[1.07,1.917,1.993]],.163,.046);
    plate(h,F,armor,fin,17,7,.057);
    border(h,F,gold,fin,23,.118,.011);
    border(h,F,light,(u,v,d)=>fin(1-u,1-v,d),25,.059,.005);
  }
  surya(g,F);
}

function lames(g,F,mounts){
  const {n,armor,solar,mid,high,brass,gold,light,accent}=F;
  for(let i=0;i<3;i++){
    const m=mounts[i]??g;
    const y=.021+.383*i,rise=(i-1)*.049;
    const sections=solar?
      [[0,y-.046,y+.337],[.212,y+.036,y+.436],[.501,y+.241+rise,y+.53],
        [.846,y+.313+rise,y+.587+rise],[1.121,y+.153,y+.423],[1.324,y+.127,y+.213]]:
      [[0,y-.074,y+.392],[.199,y+.044,y+.462],[.447,y+.196+rise,y+.537],
        [.672,y+.183+rise,y+.544+rise],[.851,y+.239+rise,y+.494],[1.268,y+.071,y+.213]];
    for(const s of sides){
      const side=group(m);side.scale.x=s;
      const shell=sweep(sections,.081+.01*i,.038);
      plate(side,F,solar?armor:accent,shell,n(26,7,5),n(10,4,3),.059);
      if(!mid)continue;
      const rail=sweep(sections.map(([a,lo,hi],j)=>[a,lo,lo+(hi-lo)*(.283+.22*(j===3))]),.127+.012*i,.022);
      plate(side,F,armor,rail,n(21,6),n(8,3),.076);
      if(!high)continue;
      border(side,F,solar?light:gold,rail,27,.103,.008);
      const wing=sweep([[.357-rise,y+.388+rise,y+.417+rise],[.585,y+.349,y+.572+rise],
        [.783,y+.385,y+.516],[1.167,y+.191,y+.312]],.145+.014*i,.032);
      plate(side,F,armor,wing,16,6,.054);
      border(side,F,brass,(u,v,d)=>wing(1-u,1-v,d),21,.06,.007);
      const flap=sweep([[.732,y+.329,y+.456],[.897,y+.213,y+.383],[1.102,y+.089,y+.358],
        [1.203,y+.201,y+.291]],.148+.013*i,.03);
      plate(side,F,armor,flap,14,6,.044);
      if(solar)border(side,F,F.energy,(u,v,d)=>shell(.342+.221*u,.769+v,d),16,.068,.008);
      else border(side,F,gold,(u,v,d)=>shell(.035+.541*u,.637+v,d),18,.026,.006);
    }
    if(!mid)continue;
    const span=.194+rise;
    const tongue=sweep([[-span,y+.126,y+.297+rise],[0,y-.042,y+.173],[span,y+.126,y+.297+rise]],.168+.016*i,.026);
    plate(m,F,solar?gold:armor,tongue,n(13,4),n(6,3),.068);
    if(high){
      border(m,F,solar?brass:gold,tongue,19,.098,.009);
      const ridge=(u,v,d)=>tongue(.5+.127*(v-.5)*(.142+.858*sin(pi*u)),.966-.851*u,d);
      border(m,F,solar&&i===2?F.energy:gold,ridge,13,1,.009);
    }
  }
}

function backPlate(g,F,mounts){
  const {n,high,mid,iron,gold,brass,solar,armor}=F;
  const base=sweep([[-1.099,1.616,2.029],[-.781,1.529,2.366],[-.438,1.308,2.532],[0,1.143,2.549],
    [.438,1.308,2.532],[.781,1.529,2.366],[1.099,1.616,2.029]],.064);
  plate(g,F,iron,base,n(37,10,7),n(16,4,3),.074);
  if(!mid)return;
  for(const s of sides){
    const side=group(g);side.scale.x=s;
    const yoke=sweep([[0,2.211,2.542],[.326,2.014,2.508],[.578,1.76,2.442],[.981,2.003,2.224]],.122,.046);
    plate(side,F,armor,yoke,n(18,6),n(9,3),.059);
    if(!high)continue;
    border(side,F,gold,yoke,24,.098,.016);
    const band=sweep([[.17,1.119,1.352],[.486,1.372,1.618],[.792,1.483,1.833],
      [1.018,1.37,1.701]],.12,.027);
    plate(side,F,armor,band,17,9,.07);
    border(side,F,brass,band,19,.119,.014);
    for(const y of [.155,.598,.968]){
      const stay=sweep([[.236,y-.056,y+.104],[.522,y+.077,y+.319],[.923,y+.159,y+.348],
        [1.269,y-.073,y+.107]],.081,.017);
      plate(side,F,armor,stay,14,7,.063);
      border(side,F,gold,stay,21,.15,.01);
    }
  }
  if(!high)return;
  for(let i=0;i<5;i++){
    const y=.037+.257*i;
    const parent=mounts[Math.floor(i/2)];
    const link=parent?group(parent,undefined,[0,pi,0]):g;
    const spine=sweep([[-.306,y+.081,y+.362],[-.103,y-.012,y+.237],
      [0,y-.022,y+.22],[.103,y-.012,y+.237],[.306,y+.081,y+.362]],.123+.009*i,.048);
    plate(link,F,armor,spine,18,11,.073);
    border(link,F,gold,spine,23,.189,.013);
    border(link,F,brass,(u,v,d)=>spine(.374+.252*v,1-u,d),12,1,.012);
  }
  if(solar)surya(g,F,true);
}

export function archerCuirass(g,F,mounts){
  liner(g,F);
  if(F.solar)solarPlate(g,F);else lotusPlate(g,F);
  lames(g,F,mounts);
  backPlate(group(g,undefined,[0,pi,0]),F,mounts);
}
