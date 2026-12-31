import {pigmentSource} from './faces-likeness.mjs';
import {eyebrows,browMotion} from './faces-hair-brows.mjs';
import {groom,growth} from './faces-hair-guides.mjs';
import {archerLocks,ponytail} from './faces-archers.mjs';
import {whiskers,braids,mohawk,tonsure} from './faces-beards.mjs';
import {strands,hairlineY,hairline,roots,stubble,bristle,chinGrowth} from './faces-strands.mjs';
import {sides,tau} from './faces-atelier.mjs';
const {sin,cos,PI,abs,pow}=Math;
const clamp=x=>Math.max(0,Math.min(1,x));
const honey=0xffcf71;

let fibersMap;
export function fibers() {
  if(fibersMap)return fibersMap;
  const T=globalThis.THREE,w=256,h=256,bytes=new Uint8Array(w*h*4);
  // Following each lock's length with texture coordinates lets one small
  // repeatable fiber map break up specular highlights across all hairstyles.
  const weave=u=>.64+.20*cos(37*tau*u)+.12*sin(77*tau*u+.9)+.12*sin(171*tau*u+.1)+.15*cos(8*tau*u);
  for(let i=0;i<w;i++)for(let j=0;j<h;j++) {
    const u=i/w,v=j/h;
    const a=u+.019*sin(tau*v+4*u)+.004*cos(4*tau*v+9*u);
    const tone=clamp(weave(a)+.036*cos(v*tau*25+37*u));
    const offset=(i+w*j)*4;
    bytes[offset]=bytes[offset+1]=bytes[offset+2]=Math.floor(tone*255);
    bytes[offset+3]=255;
  }
  fibersMap=new T.DataTexture(bytes,w,h);
  fibersMap.generateMipmaps=true;
  fibersMap.magFilter=T.LinearFilter;
  fibersMap.minFilter=T.LinearMipmapLinearFilter;
  fibersMap.wrapS=fibersMap.wrapT=T.RepeatWrapping;
  fibersMap.needsUpdate=true;
  return fibersMap;
}

// The hairline follows the temples and continues around the nape. The
// surface underneath the curls keeps the silhouette intact at lower LOD.
function cap(h) {
  const {id,n,hair,hairTone,brow,grid,surface}=h;
  const loose=id==='K15'||id==='K16';
  const short=h.gear?.hair==='short'||h.gear?.hair==='cropped';
  const line=a=>hairlineY(id,a)+(h.high?.009:0);
  const drift=id==='K13'?.21:id==='P13'?-.106:short?.37:-.132;
  grid(hair,hairTone,n(106,24,12),n(11,7,4),(u,v)=>{
    const a=(u-.5)*tau;
    const t=1-(1-v)**1.63;
    // Turn the grain from the temple toward the crown. Vary the pressure
    // across neighbouring sections rather than embossing parallel ribs.
    const base=line(a),q=sin(v*PI);
    const b=a+(drift+.47*sin(a)+.082*sin(3*a-1.2))*v;
    const ripple=.65*sin(23*a+2*v)+.35*sin(13*a-3*v);
    const edge=(.0043*sin(41*a)+.0057*sin(17*a+.2))*(1-t);
    const y=base+(1-base)*t+edge;
    const [x,,z]=surface(b,y);
    const pressure=h.high?short?.049:loose?.031:.036:.055;
    const depth=q*(pressure+.007*ripple)+(h.high?-.004:.014)*(1-v);
    const shade=.43+.11*ripple+.103*sin(3*v+a*13);
    return [x+sin(b)*depth,y+.047*t+.009*q*ripple,z+cos(b)*depth,shade];
  });
  if(!h.mid||id==='P22'||h.gear&&h.gear.hair!=='knot'&&h.gear.hair!=='flowing')return;
  if(id==='P13'||id==='K13'){archerLocks(h);return;}
  const spread=n(16,5,0);
  const parting=id==='K16'?.063:id==='P14'?-.041:.019;
  for(const side of sides)for(let i=0;i<spread;i++) {
    const u=(i+.31+.18*sin(7*i+side))/spread,a=u*1.47;
    const [x,y,z]=surface(side*a,line(side*a));
    const w=sin(a),e=cos(a);
    const arc=.382*brow*w;
    const offset=parting*(1-u);
    const roll=.019*cos(1.29*i+side)+.008*sin(2.7*i);
    const lift=(loose?.032:.018)*sin(i*2.8)+(loose?.022:.012)*side*w+(id==='P14'?-.009:0);
    const corner=side*(arc+.02);
    const stream=id==='K15'?w*w:0;
    const curve=.053*sin(7*a+side*2)*stream;
    const path=[
      [x*.98,y-.006,z-.018],
      [x+side*(.021+.017*w)+offset*.24,y+.066,z+.041*e],
      [corner*.94+offset*.71+side*.018,.617+.264*e+lift+roll,.328-.193*w*w+roll],
      [corner+offset*.63+side*.024,.584+.435*e+lift+.063*stream,.207-.148*w*w+roll],
      [corner+offset*.42,.617+.444*e+lift+curve,-.054-.082*w*w],
      [corner*(.86+.19*stream),.595+.369*e+.5*lift-.097*stream,-.284-.012*w],
      [corner*(.55+.39*stream),.623+.189*e-.29*stream+curve,-.446+.063*w],
      [corner*(.28+.79*stream),.57-.46*stream+curve,-.439+.096*w-.176*stream],
    ];
    const r=n(.041-.014*stream,.078,0)*(1+h.rand()*.30);
    if(h.high)for(let k=1;k<path.length-1;k++){
      path[k][0]+=.016*sin(3.73*i+1.83*k);
      path[k][1]+=.019*sin(1.57*i+1.13*k);
      path[k][2]+=.016*cos(1.43*i+2.31*k);
    }
    h.sweep(hair,hairTone,path,[.002,r*.59,r,r,r*.98,r*.96,r*.77,.001],n(18,7,0),n(7,4,3),.93,true);
    if(h.high&&i%2===1) {
      const thin=path.map(([x,y,z],j)=>[
        x+side*(.041*w+.016*sin(i+2*j))*sin(j*PI/7),
        y+(.059*e+.014*cos(i+3*j))*sin(j*PI/7),
        z+.045*cos(j*PI/7)*sin(j*PI/7),
      ]);
      h.sweep(hair,hairTone,thin,[.001,.006,.004,.0002],18,3,1,true);
    }
  }
}
function tail(h,tied) {
  const {id,n,mid,high,grid,sweep,hair,hairTone,brow,rand}=h;
  const archer=id==='P13',sun=id==='K13',elder=id==='K15';
  const flowing=sun||id==='P16'||elder||h.gear?.hair==='flowing';
  const bottom=elder?-.818:archer?-.124:tied?-.34:sun&&high?-.365:flowing?-.603:-.49;
  const wind=sun?(high?.395:.306):id==='P16'?-.238:elder?-.125:archer?(high?-.173:.074):.017;
  const trail=sun?(high?1.052:.835):id==='P16'?.59:elder?.484:tied?.206:.377;
  const angle=tied?1.83:1.42;
  const layers=n(2,1,1);
  // Fill only the nape. The lower visible silhouette comes from separate
  // locks and separated strands, never a single closed mass.
  grid(hair,hairTone,n(26,14,8),n(10,5,3),(u,v)=>{
    const a=tau*u,t=(1-v)*(high?sun?.383:.486:.843);
    const width=(high?.616:.77)*pow(sin(v*PI),.57);
    const x=.362*brow*width*sin(a)+wind*t*t;
    const z=-.323+.202*width*cos(a)-trail*t*t;
    const y=.82+t*(bottom-.82);
    return [x,y,z,.446-.103*cos(a*16+3*t)];
  },true,true);
  for(let layer=0;layer<layers;layer++) {
    const count=n(layer?18:16,9,5);
    for(let j=0;j<count;j++) {
      const t=(j+.39*rand())/(count-.61);
      const a=angle+(tau-2*angle)*t+.041*sin(j*4);
      const phase=t*13+layer*1.72+rand()*1.68;
      const r=layer?.009+.016*rand():n((sun?.061:.047)+.024*rand(),.116,.149);
      const length=bottom+.146*sin(phase*3.11)-.112*layer+.134*rand();
      const spread=(tied?.31:.384)*brow;
      const radius=(flowing?.097:.069)*(.79+.42*rand());
      // The lower and upper lengths catch the same gust at different
      // heights. Keep a sheltered layer against the nape beneath it.
      const sail=high?(layer?1:.57)*(sun?.21:archer?.154:flowing?.153:.086):0;
      const path=Array.from({length:13},(_,i)=>{
        const v=i/12,q=sin(v*PI),f=clamp(v*2.8);
        const arc=a+.186*q*sin(v*6+phase)-.103*v;
        const lobe=sin((9.86+1.72*cos(a*4.14))*v+phase)+.24*sin(18*v+phase*.68);
        const turn=phase+v*(6.4+1.2*sin(a*3));
        const curl=radius*lobe*(.18+.88*v)+sail*v*(.42*sin(2*turn)+.29*sin(a));
        const x=sin(arc)*(spread*(.6+.4*f)+.061*layer+.024*q+.045*v*flowing)+wind*v*v+curl;
        const y=.832+v*(length-.832)+.062*v*sin(phase+v*8.48)
          +sail*v*(.43+.52*sin(turn)+.41*cos(phase));
        const z=cos(arc)*(.169+.125*f+.063*layer)-.251-trail*v**1.73+
          radius*(.33+v)*cos(v*10.4+phase*.71)-sail*v*.49*sin(phase);
        return [x,y,z];
      });
      path[0]=[sin(a)*.18,.825,-.284];
      if(id==='P22'||h.gear?.hair==='wrapped')for(let i=0;i<4;i++){
        const t=i/4;
        path[i][0]*=.82+.18*t;
        path[i][1]-=.219*(1-t);
        path[i][2]*=.71+.29*t;
      }
      sweep(hair,hairTone,path,[.002,r,r,r*.93,r*.723,r*.36,r*.097,.0001],n(26,8,4),n(6,4,3),.83,true);
      if(!high)continue;
      const wisps=layer&&!sun&&!archer?3:2;
      for(let k=0;k<wisps;k++){
        const d=rand()*.043+.027;
        const curl=path.map(([x,y,z],i)=>{
          const u=i/12,p=phase+.97*k;
          return [x+sin(a)*d+.043*sin(.91*i+p)*u,
            y+.059*u*cos(i+phase+k)-u*.048,z+cos(a)*d+.061*u*sin(1.19*i+p)];
        });
        h.fiber(curl,.0013+rand()*.00115,26,undefined,.011);
      }
    }
  }
  if(!mid)return;
  for(const side of sides) {
    if(high){
      sideburn(h,side);
      behindEar(h,side);
    }else{
      const width=.313*brow;
      const line=[[side*width,.604,.109],[side*(width+.008),.533,.126],[side*width,.466,.117],
        [side*(width-.011),.381,.093],[side*(width-.023),.331,.121]];
      sweep(hair,hairTone,line,[.011,.029,.023,.016,.0004],4,4,.72,true);
    }
    const curls=[
      [[.188,.766,.242],[.282,.692,.235],[.323,.572,.177],[.391,.539,.089],[.428,.576,-.014],[.38,.457,-.181]],
      [[.249,.771,.161],[.347,.665,.132],[.38,.513,.09],[.369,.437,.007],[.425,.412,-.085],[.452,.274,-.192]],
      [[.246,.762,.178],[.394,.686,.042],[.377,.509,.026],[.443,.466,-.07],[.485,.352,-.094],[.431,.224,-.11]],
    ];
    const num=tied?1:n(3,1,0);
    for(let j=0;j<num;j++) {
      const curve=curls[j].map(([x,y,z],i)=>[side*x*brow,y+.03*sin(i+side),z]);
      sweep(hair,hairTone,curve,[.002,.021,.027,.023,.009,.002],n(14,6,4),n(7,4,3),.9,true);
      if(high)for(let k=0;k<2;k++) {
        h.fiber(curve.map(([x,y,z],i)=>[x+side*.031*sin(1.6*i+k),y+.027*cos(i+k)+.02,z+.035]),.0017,24);
      }
    }
  }
}
// Close-cut growth wraps in front of the ear. Its front edge recedes
// over the cheek, then opens up into shorter tips at the zygomatic arch.
function sideburn({rand,hairTone,surface,fiber,id,gear,sweep,hair},side){
  const beard=gear?.beard||id==='K14'||id==='K15'||id==='P14';
  const archer=id==='K13'||id==='P13';
  const count=archer?61:86;
  for(let i=0;i<count;i++){
    const u=(i+rand())/count;
    const angle=1.021+.386*u+.014*sin(i*1.34);
    const length=(beard?.367:.296)-.118*(u-.61)**2-.083*rand();
    const wave=rand()*tau;
    const path=Array.from({length:6},(_,k)=>{
      const t=k/5;
      const a=side*(angle+.132*(.5-u)*t+.044*sin(4*t+wave)-.083*sin(PI*t));
      const p=surface(a,.648-t*length);
      const depth=-.004+.021*sin(t*PI*.78)+.003*cos(7*t+wave);
      p[0]+=sin(a)*depth;p[2]+=cos(a)*depth;
      return p;
    });
    // The short hairs grow in overlapping fans above the ear. Leave a
    // fringe of single hairs to soften the diagonal cut on the cheek.
    if(archer&&i%11===6){
      sweep(hair,hairTone,path,[.002,.012,.014,.012,.005,.0001],9,3,.68,true);
    }
    fiber(path,.00155+.00173*rand(),8,i%4?hairTone:undefined,.0024);
  }
}

function behindEar({rand,hairTone,surface,fiber},side){
  for(let i=0;i<53;i++){
    const u=(i+rand())/53;
    const foot=.291+.112*rand()-.108*u;
    const path=Array.from({length:6},(_,k)=>{
      const v=k/5;
      const a=side*(1.664+.614*u+.305*v-.072*sin(v*5+u*13));
      const p=surface(a,foot+v*(.633-foot));
      const depth=.019+.061*v-.017*rand();
      p[0]+=sin(a)*depth;p[2]+=cos(a)*depth;
      return p;
    });
    fiber(path,.0014+.0021*rand(),9,i%4?hairTone:undefined,.004);
  }
}

// Loose locks in front of the hairline and behind the ears distinguish a
// tied knot from a swept mane when the camera is only showing a silhouette.
function flyaways(h) {
  const {id,hair,hairTone,sweep,rand}=h;
  const archer=id==='P13',sun=id==='K13',laugh=id==='P14',ash=id==='K16',elder=id==='K15';
  if(!archer&&!sun&&!laugh&&!ash&&!elder)return;
  const count=elder?12:laugh?9:archer||sun?6:16;
  for(let i=0;i<count;i++) {
    const side=i%2===0?1:-1;
    const t=i/count,phase=i*.667+rand();
    const lift=.093*sin(phase*3.17);
    const arc=sun?.104:elder?.123:laugh?.061:.109;
    const s=side*(.137+rand()*.152);
    const curve=Array.from({length:9},(_,j)=>{
      const v=j/8, reach=sin(PI*v);
      const w=.023*sin(v*10+phase)*reach;
      const radius=sun?.158:elder?.113:.093;
      const x=s*(1-v)+side*(.325+radius*t)*v+side*(arc*reach+w);
      const y=(.913-.163*t)+lift*(.36+v)+.053*sin(v*8+phase)*reach-v*v*(elder?.863:laugh?.59:.786);
      const z=(.156+.039*sin(phase*5))*(1-v)-(.481+.18*t+(sun?.319:0))*v**1.64+.049*cos(7*v+phase);
      return [x,y,z];
    });
    const width=(.005+.008*rand())*(laugh?.79:1);
    sweep(hair,hairTone,curve,[.001,width*.75,width,width*.67,width*.37,.0002],19,5,.83,true);
    const single=curve.map(([x,y,z],j)=>[x+side*.026+.024*sin(j+phase),y+.023*cos(j+phase),z+.026]);
    h.fiber(single,.00168,29,undefined,.004);
  }
  if(elder){
    for(const side of sides)for(let j=0;j<7;j++){
      const q=j/6,phase=rand()*tau;
      const path=Array.from({length:11},(_,i)=>{
        const t=i/10;
        const fan=.046*sin(9*t+phase+side);
        const x=.18+.242*sin(t*2)+.104*t+fan;
        const y=.842+.144*q-(.713+.174*q)*t+.126*sin(9*t+phase)*t;
        const z=.207-.659*t*t-.311*t+.107*sin(6*t+q*4.8);
        return [side*x,y,z];
      });
      const r=.004+.008*rand();
      sweep(hair,hairTone,path,[.001,r,r,.003,.0002],22,4,.87,true);
      for(let k=0;k<3;k++){
        const curl=path.map(([x,y,z],i)=>[x+.022*cos(.97*i+k),y+.019*sin(i+k),z+.027*sin(.9*i+phase+k)]);
        h.fiber(curl,.0016,23,undefined,.009);
      }
    }
    return;
  }
  if(laugh||archer)return;
  const forelock=sun?
    [[-.021,.89,.331],[.062,.911,.386],[.143,.821,.37],[.179,.744,.301],[.204,.657,.319],[.194,.565,.308],[.221,.523,.262]]:
    [[.064,.897,.313],[-.054,.778,.371],[-.147,.776,.362],[-.199,.697,.326],[-.192,.608,.321],[-.229,.522,.265],[-.207,.406,.262],[-.231,.334,.222]];
  for(let i=0;i<3;i++) {
    const curve=forelock.map(([x,y,z],j)=>[x+.008*i*sin(j),y+.016*i,z+.003*i]);
    const w=i?.0028:.0073;
    sweep(hair,hairTone,curve,[.001,w,w*.85,w*.52,.0002],24,4,.7,true);
  }
}

function knot(h) {
  const {id,grid,hair,metal,hairTone,n,mid,high,sweep,rand}=h;
  const width=id==='K16'?.153:id==='P14'?.184:.183;
  const rise=id==='K16'?-.037:id==='P14'?.02:id==='P24'?-.045:id==='P13'?-.053:.055;
  const shift=id==='K16'?-.068:id==='P14'?.081:id==='P24'?.042:id==='P13'?-.089:-.027;
  const hoop=(a,v,r)=>[sin(a)*r,1+rise+.102*v+.051*cos(a),-.264-.042*v+cos(a)*r+shift];
  h.jewel(hair,hairTone,[0,.977+rise,-.256+shift],width*.62,.139,width*.64,n(14,8,5),n(7,4,3));
  grid(metal,honey,n(24,12,7),2,(u,v)=>hoop(tau*u,v,width*(.75+.05*cos(v*tau))));
  if(mid)for(const v of [0,1]) {
    const rim=Array.from({length:n(21,11,1)},(_,i)=>hoop(tau*i/n(20,10,1),v,width*.8));
    sweep(metal,0xffdc8c,rim,n(.011,.016,.019),rim.length-1,n(6,3,3));
  }
  h.jewel(hair,hairTone,[0,1.156+rise,-.326+shift],width,.146,width,n(18,10,6),n(10,5,4));
  if(!mid)return;
  const count=n(id==='P13'?10:15,5,0);
  for(let j=0;j<count;j++) {
    const a=tau*j/count;
    const segments=high?8:6;
    const path=Array.from({length:segments+1},(_,i)=>{
      const v=i/segments,b=a+(high?3.33:2.8)*v,r=(.072+sin(v*PI)*width*.67)*(1+.15*sin(a*6+v*8));
      const lift=high?.214*sin(v*2.34)+.01-.059*v*v:.259*v;
      return [r*sin(b),1.063+rise+lift+(high?.019:.041)*cos(a*2+v*6),-.323+shift+r*cos(b)];
    });
    sweep(hair,hairTone,path,[.017,.055,.046,.008],n(id==='P13'?25:17,5,4),n(7,4,3),.8,true);
    if(high&&j%2===0) {
      const lift=.103*rand();
      for(let k=0;k<5;k++){
        const loop=path.map(([x,y,z],i)=>{
          const arc=sin(PI*i/segments)*(1+.21*cos(.81*i+j+.81*k));
          return [x*(1+(.24+.054*k)*arc),y+arc*(lift+.022*cos(i+k)),
            z+arc*.063*sin(i*.91+j+.27*k)];
        });
        h.fiber(loop,.00132+.00043*cos(3.71*k+j),id==='P13'?34:24,undefined,.0048);
      }
    }
  }
}
// Follow radial comb guides over the scalp, preserving the natural part
// at the temple under low coronets and the braid attachments.
function cropped(h) {
  const {n,id,hair,hairTone,sweep,high,rand,brow}=h;
  const loose=id==='P18'||id==='P24';
  const swept=id==='K19'||id==='K20';
  const sidePart=id==='P18'?-.081:id==='K19'?.052:id==='P24'?.087:-.023;
  const count=n(28,12,0);
  for(let j=0;j<count;j++) {
    const q=j/(count-1)*2-1;
    const a=q*1.43, s=sin(a), c=cos(a);
    const [x,y,z]=h.surface(a,hairlineY(id,a)+.037);
    const peaks=loose?.091:swept?.046:.021;
    const height=peaks*(.639+rand()*.508);
    const slope=(swept?.13:.057)*sin(7*a)+.084*rand();
    const lift=(sh,m=0)=>sh*(.73+.27*c)+m;
    const angle=.356*s*brow;
    const curl=.031*sin(17*q+.27)+.012*cos(38*q);
    const path=[
      [x,y,z-.013],
      [x+.021*s,y+.091,z+.043*c],
      [.351*s+sidePart*c+height*slope,lift(.881,.051*c),.257*c+curl],
      [angle+sidePart*.766+curl*.57,lift(1.01,height)+.4*curl,.112*c-.049],
      [angle+sidePart*.397-curl*.51,lift(.974,height*.7),-.208],
      [.287*s+sidePart*.266,.609+.207*c,-.328-.086*c],
      [.243*s+.032*slope,.477+.174*c,-.29-.162*c],
      [.164*s,.392,-.36],
    ];
    const w=n(.035,.061,.02)+rand()*.008;
    sweep(hair,hairTone,path,[.002,.71*w,w,.92*w,.806*w,.002],n(15,6,3),n(6,3,3),.706,true);
    if(high){
      for(let k=0;k<5;k++){
        const thread=path.map(([x,y,z],i)=>{
          const arc=sin(i*.441);
          const growth=rand()*.016;
          return [x+.034*s+.006*k+.014*sin(k+2.31*i)*arc,y+(.024+growth)*arc,
            z+.022*cos(i*.517)+.011*cos(i+k)];
        });
        h.fiber(thread,.0013+.0014*rand(),18,undefined,.011);
      }
    }
  }
  for(const side of sides){
    const points=[[.288,.687,.108],[.362,.58,.072],[.344,.486,.109],[.346,.41,.116],[.327,.339,.139]];
    const base=points.map(([x,y,z])=>[x*side*brow,y,z]);
    sweep(hair,hairTone,base,[.003,.041,.037,.026,.001],n(10,5,2),n(6,3,3),.81,true);
    if(high)for(let j=0;j<11;j++){
      h.fiber(base.map(([x,y,z],k)=>[x+.018*sin(k+j),y+.029*sin(j*3.76),z+.031]),.0015,12);
    }
  }
}

export function locks(h) {
  const style=h.gear?.hair;
  const tied=h.id==='P13'||h.id==='P14'||h.id==='K16'||style==='knot'||style==='braided';
  if(h.high){
    h.finishGroom=groom(h);
    h.fiber=strands(h);
  }
  if(style==='crest')mohawk(h);
  else if(style==='shaven')tonsure(h);
  else {
    cap(h);
    if(style==='cropped'||style==='short'||style==='braided')cropped(h);
    if(style!=='cropped'&&style!=='short'&&h.id!=='K18')tail(h,tied);
    if(style==='cropped'||style==='braided')braids(h);
    if(tied)knot(h);
    if(h.id==='P13'){
      const start=h.hair.position.length;
      ponytail(h);
      h.plume=[start,h.hair.position.length];
    }
    if(h.id==='K18'&&h.mid)temple(h);
    if(h.mid&&(style==='short'||style==='cropped'||h.id==='K18'))nape(h);
    if(h.high){
      if(style==='short'||style==='cropped'||h.id==='K18')shortCrown(h);
      flyaways(h);
      if(style!=='wrapped'&&h.id!=='P22')roots(h);
      if((!style||tied||style==='flowing')&&h.id!=='P13'&&h.id!=='K13'&&h.id!=='P22')hairline(h);
    }
  }
  if(h.id==='K18'||style==='cropped'||style==='short')fitCirclet(h);
  // Keep the complete jaw attachment, including stubble, contiguous.
  const start=h.hair.position.length;
  whiskers(h);
  if(h.high)stubble(h);
  if(h.hair.position.length>start)h.beard=[start,h.hair.position.length];
  if(h.high)eyebrows(h);
}

// Short growth bridges the narrow temple between the shaved cheek and
// the swept-back lengths under Drona's circlet.
function temple(h){
  const {sweep,hair,hairTone,rand,surface}=h;
  for(const side of sides){
    if(h.high)sideburn(h,side);
    const count=h.n(11,4,0);
    for(let i=0;i<count;i++){
      const t=i/(count-1),a=1.197+.427*t;
      const path=Array.from({length:7},(_,j)=>{
        const v=j/6;
        const angle=side*(a+.069*sin(v*PI)-.053*v);
        const y=.729-(.381-.103*t+.024*rand())*v;
        const [x,,z]=surface(angle,y);
        const lift=.025*sin(v*PI)-.008*cos(PI*v);
        return [x+sin(angle)*lift,y,z+cos(angle)*lift];
      });
      sweep(hair,i%3?hairTone:0x978373,path,[.004,.019,.012,.0001],h.n(14,6,3),h.n(5,3,3),.85,true);
      if(h.high)for(let j=0;j<4;j++){
        h.fiber(path.map(([x,y,z],k)=>[x+side*.009*rand(),y+.024*sin(k+j),z+.017*cos(k+j)]),.0015,13);
      }
    }
  }
}
// Low growth at the occiput. Behind a short cut the roots are lower
// toward the center and turn up under a knot or a wrapped circlet.
function nape(h) {
  const {high,n,hair,hairTone,rand,sweep,surface}=h;
  const count=n(31,11,0);
  for(let i=0;i<count;i++){
    const q=(i+.21*rand())/(count-.79);
    const angle=1.74+2.799*q;
    const y0=.17+.191*abs(q-.5)+.047*rand();
    const path=Array.from({length:8},(_,k)=>{
      const t=k/7;
      const a=angle+.086*sin(4.2*t+7*q)+.104*(.5-q)*t;
      const y=y0+(.61-y0)*t;
      const [x,,z]=surface(a,y);
      const volume=-.012+.052*sin(PI*t*.74)+.009*sin(17*q+7*t);
      return [x+volume*sin(a),y,z+volume*cos(a)];
    });
    sweep(hair,hairTone,path,[.001,.016,.024,.019,.001],n(12,5,3),n(5,3,3),.73,true);
    if(!high)continue;
    for(let k=0;k<4;k++){
      const p=path.map(([x,y,z],j)=>[x+.021*cos(.84*k+j),y+.014*sin(j+k),z-.024*rand()]);
      h.fiber(p,.0011+.0012*rand(),10,k%3?hairTone:undefined,.0031);
    }
  }
}

// The hair under the beads and low crowns follows the same ellipse as
// the circlet. Keep a little depth above it where the lengths puff out.
function fitCirclet({hair,brow,id}){
  const prayer=id==='K18',royal=id==='K20'||id==='K25';
  const a=.357*brow+(prayer?.001:royal?.026:0),b=a+.027,p=hair.position;
  const half=prayer?.043:royal?.109:.074;
  const center=prayer?.65:.561+half;
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2]+.049;
    const r=Math.hypot(x/a,z/b);
    if(r<.978)continue;
    const h=center+.103*z/(b*r);
    const t=clamp((abs(y-h)-half)/.103);
    const blend=1-t*t*(3-2*t);
    const k=1-(1-.978/r)*blend;
    p[j]=x*k;p[j+2]=z*k-.049;
  }
}
// Lengths pulled across the top of a short cut soften the transition from
// the brushed forelock to the close-fitting back of the head.
function shortCrown(h){
  const {hair,hairTone,surface,sweep,rand,brow}=h;
  const sage=h.id==='K18';
  for(let i=0;i<24;i++){
    const q=(i+.5)/24;
    const a=1.32+3.62*q;
    const start=surface(a,.651);
    const path=Array.from({length:8},(_,j)=>{
      const t=j/7;
      const b=a-(.44+.16*sin(8*q))*t+.071*sin(8*t+9*q);
      const y=.649+.343*sin(t*1.57);
      const [x,,z]=surface(b,y);
      const depth=(sage?.064:.082)*sin(t*PI*.91);
      return [x+depth*sin(b)+t*t*.045*brow,y+.073*t,z+depth*cos(b)];
    });
    path[0]=start;
    const r=.014+.013*rand();
    sweep(hair,i%4?hairTone:sage?0xbdac9c:0x312321,path,[.002,r,r,.005,.001],15,4,.77,true);
    for(let k=0;k<3;k++) {
      const thread=path.map(([x,y,z],j)=>[x+.024*sin(k+j*.7),y+.008*sin(k+j*1.2)+.015,z-.02*rand()]);
      h.fiber(thread,.0012+.0012*rand(),14,k?hairTone:undefined,.004);
    }
  }
}

// The visor keeps all but the brows, upper lip and chin hidden. Use
// short growth attached to the face without allocating any wind shapes.
export function crewGroom(h){
  const {rand,hairTone}=h;
  const id=pigmentSource(h.id),clean=id==='P03';
  const sentry=h.id.endsWith('09'),veteran=h.id==='P09'||h.id==='K08';
  const cavalry=h.id.endsWith('04'),mystic=h.id.endsWith('05');
  const reach=clean?.371:sentry?.472:cavalry?.491:id==='K02'?.427:id==='P02'?.389:.401;
  const beard=sentry||h.id==='K03'||h.id==='K05';
  const hair=h.hair=h.finish('hair',0,.785);
  const finish=groom(h);
  const count=clean?101:148;
  const length=clean?.006:beard?.041:id==='K02'?.027:.02;
  const shade=clean?0x523530:hairTone;
  for(const side of sides){
    for(let j=0;j<count;j++){
      const u=(j+rand())/count;
      const base=.248-.029*u*u-.015*rand();
      const tint=veteran&&j%8===0?0x786857:shade;
      const angle=side*(.016+reach*u);
      const reachLip=(clean?.007:.026)*(.39+.81*rand())*(1+.28*u);
      const sweep=cavalry?.006*u*u:mystic?-.008*u:.002*u;
      const lean=side*(.038+.061*u)*(clean?.32:1)*(.49+.75*rand());
      bristle(h,tint,angle,base,lean,reachLip-sweep,.003+.438*reachLip,
        (clean?.00029:.001)*(.42+.89*rand()));
      const jaw=side*((beard?u**1.36:u)*1.13+.011);
      const cut=length*(.34+.91*rand()-.154*u);
      const y=.038+.063*rand()+.068*u*u;
      bristle(h,tint,jaw,y,(.067*(rand()-.5)-.041*jaw)*(clean?.21:1),cut,.002+.48*cut,
        (clean?.00031:beard?.00073:.00061)*(.51+.81*rand()));
    }
  }
  chinGrowth(h,clean?17:37,clean?.008:beard?.032:.02,clean?.00031:.00069);
  h.beard=[0,hair.position.length];
  eyebrows(h);
  finish();
  hair.shaft=growth(hair);
  browMotion(h);
}
