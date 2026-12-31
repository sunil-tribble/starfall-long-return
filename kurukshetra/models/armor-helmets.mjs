import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {cranium} from './faces-likeness.mjs';
import {ram,guard,archer,conch} from './armor-helmet-crests.mjs';
import {cowl,serpent,lotus} from './armor-helmet-cowls.mjs';
import {visor} from './armor-helmet-visors.mjs';

// The visor follows the painted brow, rising clear of the outside corner of
// each eye. The archer and infiltrator have a deeper V than the infantry.
const designs={
  K02:['iron',.072,ram],
  P02:['ivory',.028,guard],
  K03:['iron',.105,cowl],
  P03:['ivory',.063,archer],
  K05:['brass',.046,cowl],
  P05:['ivory',.019,conch],
  K08:['armor',.112,serpent],
  P08:['blue',.092,lotus],
};

export function helmet(g,F){
  const [metal,dip,device]=designs[F.id];
  const h=group(g);
  h.userData.rankHelm=true;
  // Crew portraits have different temple widths. Change the fit without
  // stretching the height or moving the jaw and animated eyes.
  h.scale.x=cranium(F.id)[1];
  const base=F[metal];
  bowl(h,F,base,dip);
  const halves=sides.map(s=>{
    const half=group(h);
    half.scale.x=s;
    cheek(half,F,base);
    return half;
  });
  if(F.high&&device!==cowl&&device!==lotus)throat(h,F,device===serpent);
  const crest=device(h,F,halves), mask=visor(h,F,base);
  return (time,move,attack)=>{
    crest?.(time,move,attack);
    mask(move,attack);
  };
}

// Three overlapping steel rings protect the exposed throat. The collar
// flares under the jaw where the cloth lining meets the breastplate.
function throat(h,F,cobra){
  const {range,strip,brass,iron,steel}=F;
  for(let k=0;k<3;k++){
    const row=(v,d)=>range(18,i=>{
      const a=tau*i/18,t=(k+v)/3;
      const r=(cobra?.476-.097*t:.463-.119*t)+d;
      const y=cobra?-.201+.292*t-.102*cos(a):-.251+.295*t-.061*cos(a);
      return [r*sin(a),y,r*cos(a)-(cobra?0:.08)];
    });
    const lip=row(.178,.012);
    strip(h,cobra||k===2?brass:steel,[row(0,0),lip],true);
    strip(h,cobra&&k!==1?F.armor:iron,[lip,row(.34,.009),row(.93,0),row(1.12,-.018)],true);
  }
}

function bowl(h,F,base,dip){
  const {K,mid,high,shade,n,range,strip,thread,gold,brass,leather,dark}=F;
  const count=n(48,16,8);
  // Radius in X/Z, height, visor flare. The inner return meets the padded
  // lining behind the lip so a low camera cannot see sky through the brim.
  const section=(a,x,z,y,w=1)=>{
    const c=cos(a),front=Math.max(c,0);
    const point=1-Math.min(1,Math.abs(sin(a))*1.23);
    const peak=dip*point*front;
    return [x*sin(a),y+w*(.038*front-.083*Math.max(0,-c)-peak),
      z*c-.046+w*(.033*front+.45*peak)];
  };
  const loops=mid?[
    [.325,.411,.641],[.419,.493,.638],[.44,.502,.653],[.441,.501,.678],
    [.421,.496,.718],[.402,.475,.778,.86],[.375,.444,.856,.59],
    [.318,.371,.939,.29],[.226,.269,1.022,0],[.116,.145,1.065,0],[.013,.014,1.077,0],
  ]:[[.445,.506,.64],[.417,.49,.78,.8],[.346,.39,.96,.2],[.137,.17,1.067,0]];
  const rim=profile=>range(count,j=>section(j*tau/count,...profile));
  const cap=strip(h,base,loops.map(rim),true,true);
  if(!mid)return;
  cap.userData.band=count;
  cap.userData.rims=[21,61,234,185,93,116,124,127,127,130,146,22,118];
  const front=n(57,13);
  const arc=(row,x=0,y=0)=>range(front,(_,v)=>{
    const [r,d,b,t]=loops[row];
    return section((v-.5)*(high?tau:4.22),r+x,d+x,b+y,t);
  });
  // The luminous inset sits under the rolled flange, proud of the liner.
  strip(h,dark,[arc(1,-.03,-.019),arc(1,.001,-.014),arc(2,.001)]);
  strip(h,K?brass:gold,[arc(2,.001),arc(3,.004),arc(3,.001,.006)]);
  strip(h,F.energy,[arc(2,-.006,-.019),arc(2,.004,-.006)]);
  if(high&&!shade){
    thread(h,K?gold:brass,arc(4,.004),.006,front);
    // Sample both edge tracks so the chased scroll follows the bowl.
    for(const s of sides){
      const at=(a,v)=>section(s*a,.446-.018*v,.506-.005*v,.685+.034*v);
      for(let j=0;j<6;j++){
        const t=.27+.204*j;
        const points=range(9,(_,u)=>at(t+.18*u,.47+.45*sin(tau*u)));
        thread(h,K?brass:gold,points,.0044,9);
        F.stud(h,F.light,at(t+.105,.73),.009);
      }
    }
    const edge=rim(loops[0]);
    thread(h,leather,[...edge,edge[0]],.021,count);
    if(F.type!==5)for(const s of sides){
      const points=loops.slice(4,-1).map(p=>section(s*.808,...p));
      thread(h,K?brass:gold,points,.012,14);
      const rear=loops.slice(4,-1).map(p=>section(s*2.26,...p));
      thread(h,K?brass:gold,rear,.009,12);
    }
  }
}

function cheek(h,F,base){
  const {K,high,mid,n,shade,id,strip,thread,panel,range,dark,brass,gold,leather}=F;
  // The lower skirt wraps past the ear and tapers under the occiput.
  // Its open front stops behind the jaw, including at full extension.
  const skirt=(a,y,x,z)=>[x*sin(a),y,z*cos(a)-.045];
  const rows=mid?[[.092,.25,.263],[.175,.333,.324],[.32,.39,.445],[.49,.405,.477],[.68,.39,.484]]:
    [[.117,.286,.312],[.432,.409,.485],[.69,.397,.478]];
  const cover=rows.map(p=>range(n(17,8,4),(_,u)=>skirt(.995+u*(pi-.995),...p)));
  strip(h,dark,cover);
  const long=F.type===2||shade;
  const tip=long?-.354:-.292;
  const mount=group(h,[.374,.428,.023],[0,1.235,0]);
  const edge=[[-.241,.263,.011],[-.227,.109,.009],[-.204,-.04,.016],
    [-.256,tip,-.039],[-.079,-.207,-.007],[.103,-.14,-.022],[.139,.192,-.007],[.033,.264,.02]];
  panel(mount,base,edge,.038,.056);
  if(!mid)return;
  const trim=K?brass:gold;
  thread(mount,trim,edge.slice(0,5),.013,n(13,5));
  if(id!=='P05'){
    const pivot=group(mount,[.032,.09,.046]);
    F.orb(pivot,trim,[0,0,0],.104,.104,.035,n(14,6));
    if(high){
      F.ring(pivot,gold,[0,0,.02],.089,.009,undefined,21);
      F.orb(pivot,F.iron,[0,0,.023],.081,.081,.018,11);
      F.rosette(pivot,[0,0,.044],.052);
    }
  }
  if(!high)return;
  // A padded roll inside the plate closes the slit above the zygoma.
  thread(mount,leather,[[-.217,.224,-.044],[-.226,.105,-.034],[-.201,-.041,-.033],
    [-.245,tip+.021,-.065]],.024,11);
  const enamel=id==='K08'?F.blue:K?F.armor:F.accent;
  const band=[[-.202,.119,.034],[-.176,.206,.053],[-.01,.199,.06],
    [-.118,-.021,.068],[-.223,tip+.083,.018],[-.172,-.039,.051]];
  panel(mount,enamel,band,.015,.051);
  thread(mount,trim,[...band,band[0]],.006,15);
  thread(mount,trim,[[-.215,tip+.086,.021],[-.089,-.124,.042],[-.013,-.081,.051]],.007,7);
  for(let i=0;i<3;i++)F.stud(mount,F.light,[-.168+.038*i,.178,.065],.01);
  thread(h,leather,cover[0],.018,17);
  // The red cowls sit over the liner in place of the lamellar skirt.
  if(id==='K03'||id==='K05')return;
  for(let k=0;k<3;k++){
    const point=(u,v)=>{
      const t=(k+v)/3,a=pi-(pi-1.54-.047*sin(v*pi))*(1-u);
      return skirt(a,.137+.452*t+.036*cos(a)**2+.135*(1-t)*(1-u)**4,.33+.071*t+.047*(1-v),.369+.151*t+.044*(1-v));
    };
    const plate=range(4,(_,v)=>range(15,(_,u)=>point(u,v)));
    strip(h,k===1?F.iron:base,plate);
    thread(h,trim,plate[0],.009,15);
    thread(h,trim,plate.map(row=>row[0]),.008,4);
    for(const i of [1,8])F.stud(h,gold,plate[1][i],.012);
  }
}
