import {pigmentSource} from './faces-likeness.mjs';
import {eyebrows,browMotion} from './faces-hair-brows.mjs';
import {groom,growth} from './faces-hair-guides.mjs';
import {circlet} from './faces-diadem.mjs';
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
    const [x,,z]=surface(Math.atan2(sin(b),cos(b)),y);
    const pressure=h.high?short?.049:loose?.031:.036:.055;
    const depth=q*(pressure+.007*ripple)+(h.high?-.004:.014)*(1-v);
    const shade=.43+.11*ripple+.103*sin(3*v+a*13);
    return [x+sin(b)*depth,y+.047*t+.009*q*ripple,z+cos(b)*depth,shade,h.high?abs((u*12)%2-1):u,v];
  });
  if(id==='P13'||id==='K13')return;
  if(!h.mid||id==='P22'||h.gear&&h.gear.hair!=='knot'&&h.gear.hair!=='flowing')return;
  const silver=id==='K15'||id==='K18';
  const spread=n(silver?11:14,5,0);
  const parting=id==='K16'?.081:id==='P14'?-.044:id==='K15'?-.114:.019;
  for(const side of sides)for(let i=0;i<spread;i++) {
    const u=(i+.31+.18*sin(7*i+side))/spread,a=u*1.47;
    const [x,y,z]=surface(side*a,line(side*a));
    const w=sin(a),e=cos(a);
    const arc=(id==='P14'||id==='K16'?.343:.374)*brow*w;
    const offset=parting*(1-u)+(id==='K15'?-.023*w:0);
    const roll=.019*cos(1.29*i+side)+.008*sin(2.7*i);
    const lift=(loose?.028:.018)*sin(i*2.8)+(loose?.018:.012)*side*w
      -(id==='P14'?.047:id==='K15'?.018:0);
    const corner=side*(arc+.02);
    const stream=id==='K15'?w*w:0;
    const push=stream*side*.039+roll;
    const curve=.053*sin(7*a+side*2)*stream;
    const path=[
      [x*.98,y-.006,z-.018],
      [x+side*(.021+.017*w)+offset*.24,y+.066,z+.041*e],
      [corner*.94+offset*.71+side*.018+push,.621+.261*e+lift+roll,.326-.198*w*w+roll],
      [corner+offset*.63+side*.024+push,.584+.435*e+lift+.063*stream,.207-.148*w*w+roll],
      [corner+offset*.42+push,.617+.444*e+lift+curve,-.054-.082*w*w],
      [corner*(.86+.19*stream),.595+.369*e+.5*lift-.097*stream,-.284-.012*w],
      [corner*(.55+.39*stream),.623+.189*e-.29*stream+curve,-.446+.063*w],
      [corner*(.28+.79*stream),.57-.46*stream+curve,-.439+.096*w-.176*stream],
    ];
    const r=n(.043-.004*stream,.078,0)*(1+h.rand()*.27);
    if(h.high)for(let k=1;k<path.length-1;k++){
      // Bhishma's long white hair flares from a low side part and
      // sweeps behind the ear. Avoid standing rolls over each temple.
      if(id==='K15'){
        const pull=sin(k*PI/7);
        path[k][0]+=side*(.062+.064*w)*pull;
        path[k][1]-=.102*w*pull;
        path[k][2]-=.093*pull;
      }
      path[k][0]+=.016*sin(3.73*i+1.83*k);
      path[k][1]+=.019*sin(1.57*i+1.13*k);
      path[k][2]+=.016*cos(1.43*i+2.31*k);
    }
    h.sweep(hair,hairTone,path,[.002,r*.59,r,r,r*.98,r*.96,r*.77,.001],n(23,7,0),n(7,4,3),.93,true);
    if(h.high&&silver){
      // Fine new growth crosses the wider twists instead of catching
      // the light all the way from temple to crown.
      for(let k=0;k<4;k++){
        const phase=h.rand()*tau;
        const fan=.021+.041*h.rand();
        const thread=path.map(([x,y,z],j)=>{
          const v=j/7,s=sin(PI*v);
          return [x+s*(side*fan*w+.033*cos(j*1.23+phase)),
            y+s*(fan*e+.029*cos(j*.865+phase)),
            z+s*(.036*cos(PI*v)+.022*sin(phase+j))];
        });
        h.fiber(thread,.00091+.0011*h.rand(),21,k?undefined:0x8e817a,.011);
      }
    }else if(h.high&&i%2===1) {
      const thin=path.map(([x,y,z],j)=>[
        x+side*(.041*w+.016*sin(i+2*j))*sin(j*PI/7),
        y+(.059*e+.014*cos(i+3*j))*sin(j*PI/7),
        z+.045*cos(j*PI/7)*sin(j*PI/7),
      ]);
      h.sweep(hair,hairTone,thin,[.001,.006,.004,.0002],18,3,1,true);
    }
  }
}
// End height, lateral drift, trail behind the neck, wave radius and
// curl pitch. Long silk-straight lengths and short, lifted waves need
// different proportions even under the same crown.
const falls={
  P14:[-.31,-.089,.364,.051,10.3], P15:[-.532,.141,.421,.111,15.7],
  P16:[-.627,-.367,.548,.129,13.67], P20:[-.72,-.045,.331,.064,9.1],
  P21:[-.779,.022,.34,.031,7.2], P22:[-.671,.068,.36,.049,6.47],
  P24:[-.691,-.062,.418,.043,8.41], P25:[-.731,-.102,.324,.059,7.31],
  K14:[-.593,.103,.535,.108,13.52], K15:[-.81,-.057,.41,.113,9.19],
  K16:[-.449,-.172,.439,.104,14.17], K21:[-.547,.038,.41,.059,8.77],
  K24:[-.606,.129,.435,.081,10.87]
};
function tail(h,tied) {
  const {id,n,mid,high,grid,sweep,hair,hairTone,brow,rand}=h;
  const [bottom,wind,trail,curlSize,pitch]=falls[id];
  const flowing=curlSize>.09,silver=hairTone>0x665050;
  const angle=tied?1.69:1.329;
  const layers=n(2,1,1);
  // Fill only the nape. The lower visible silhouette comes from separate
  // locks and separated strands, never a single closed mass.
  grid(hair,hairTone,n(26,14,8),n(10,5,3),(u,v)=>{
    const a=tau*u,t=(1-v)*(high?.428:.843);
    const width=(high?.545:.77)*pow(sin(v*PI),.57);
    const x=.362*brow*width*sin(a)+wind*t*t;
    const z=-.323+.202*width*cos(a)-trail*t*t;
    const y=.82+t*(bottom-.82);
    return [x,y,z,.446-.103*cos(a*16+3*t)];
  },true,true);
  for(let layer=0;layer<layers;layer++) {
    const count=n(layer?15:silver?(flowing?20:24):17,9,5);
    for(let j=0;j<count;j++) {
      const t=(j+.39*rand())/(count-.61);
      const a=angle+(tau-2*angle)*t+.041*sin(j*4);
      const phase=t*18.11+layer*2.487+rand()*2.78;
      const r=layer?.011+.015*rand():n((silver?.036:.053)+.023*rand(),.116,.149);
      const length=bottom+.146*sin(phase*3.11)-.112*layer+.134*rand();
      const spread=(tied?.341:flowing?.432:.373)*brow;
      const radius=curlSize*(.61+.54*rand());
      // The lower and upper lengths catch the same gust at different
      // heights. Keep a sheltered layer against the nape beneath it.
      const sail=high?(layer?1:.62)*(flowing?.186:.069):0;
      const path=Array.from({length:17},(_,i)=>{
        const v=i/16,q=sin(v*PI),f=clamp(v*3.02);
        const arc=a+.164*q*sin(v*6+phase)-.103*v;
        const lobe=sin((pitch+2.13*cos(a*4.14))*v+phase)+.146*sin(17*v+phase*.68);
        const turn=phase+v*(6.4+1.2*sin(a*3));
        const curl=radius*lobe*(.18+.39*q+.62*v)+sail*v*(.35*sin(2*turn)+.32*sin(a));
        const braid=silver?.041*sin(6.66*v+phase+.46*a)*q:0;
        const x=sin(arc)*(spread*(.6+.4*f)+.072*layer+.017*q+.071*v*flowing)+wind*v*v+curl+braid;
        const y=.832+v*(length-.832)+(.041+.34*radius)*v*sin(phase+v*9.38)
          +sail*v*(.43+.52*sin(turn)+.41*cos(phase));
        const z=cos(arc)*(.169+.125*f+.063*layer)-.241-trail*v**1.73+
          radius*(.33+v)*cos(v*pitch+phase*.71)-sail*v*.49*sin(phase);
        return [x,y,z];
      });
      path[0]=[sin(a)*.18,.825,-.284];
      if(id==='P22'||h.gear?.hair==='wrapped')for(let i=0;i<4;i++){
        const t=i/4;
        path[i][0]*=.82+.18*t;
        path[i][1]-=.219*(1-t);
        path[i][2]*=.71+.29*t;
      }
      const phaseWind=sweep(hair,hairTone,path,[.002,r,r,r*.98,r*.864,r*.66,r*.33,.0001],n(flowing?29:25,8,4),n(6,4,3),.83,true);
      if(!high)continue;
      const wisps=silver||layer?3:2;
      for(let k=0;k<wisps;k++){
        const d=rand()*.054+.023;
        const curl=path.map(([x,y,z],i)=>{
          const u=i/16,p=phase+1.72*k;
          const fan=.61*u+.43*sin(u*PI);
          return [x+sin(a)*d+.073*sin(.71*i+p)*fan,
            y+.052*u*cos(.69*i+p)-u*.029,z+cos(a)*d+.068*fan*sin(.74*i+p)];
        });
        h.fiber(curl,.00112+rand()*.00128,flowing?32:26,undefined,.007,k===0?undefined:phaseWind);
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
    // The first locks hug the temple. The next turn around the ear
    // into the nape, crossing the long lengths behind it.
    const wrapped=h.gear?.hair==='wrapped'||id==='P22';
    const num=n(flowing?6:wrapped?4:3,1,0);
    for(let j=0;j<num;j++){
      const q=(j+rand()*.6)/num,phase=1.83*j+side;
      const root=h.surface(side*(.715+.421*q),wrapped?.623:.746);
      const lift=.05*sin(phase);
      const reach=.378+.287*q+(flowing?.164:0);
      const wave=(flowing?.079:.041)*(.33+.86*q);
      const curve=Array.from({length:13},(_,i)=>{
        const v=i/12,s=sin(PI*v),w=phase+v*(9+4*q);
        const x=.323+.079*s+.113*v+.055*q*v+wave*sin(w)-.089*(1-v)**4;
        const y=root[1]-reach*v+lift*s+wave*sin(w+1.7)+.161*v*v*q;
        const z=.19-.119*q-.301*v-.286*v*v+.057*cos(w-1)+.071*(1-v);
        return [side*x*brow,y,z];
      });
      curve[0]=root;
      const r=n(.015+.012*rand(),.026,0);
      sweep(hair,hairTone,curve,[.002,.84*r,r,.91*r,.67*r,.001],n(26,6,4),n(7,4,3),.9,true);
      if(high)for(let k=0;k<2;k++) {
        h.fiber(curve.map(([x,y,z],i)=>[x+side*.026*sin(.71*i+k),y+.029*cos(i*.69+k)+.018,z+.028]),.0016,27);
      }
    }
  }
}
// Close-cut growth wraps in front of the ear. Its front edge recedes
// over the cheek, then opens up into shorter tips at the zygomatic arch.
function sideburn({rand,hairTone,surface,fiber,id,gear},side){
  const beard=gear?.beard||id==='K14'||id==='K15'||id==='P14';
  const count=73;
  for(let i=0;i<count;i++){
    const u=(i+rand())/count;
    const angle=1.064+.334*u+.034*sin(i*1.34);
    const length=(beard?.409:.309)-.24*(u-.56)**2-.124*rand();
    const wave=rand()*tau;
    const path=Array.from({length:6},(_,k)=>{
      const t=k/5;
      const a=side*(angle+.199*(.46-u)*t+.067*sin(5*t+wave)-.061*sin(PI*t));
      const p=surface(a,.648-t*length);
      const depth=-.004+.021*sin(t*PI*.78)+.003*cos(7*t+wave);
      p[0]+=sin(a)*depth;p[2]+=cos(a)*depth;
      return p;
    });
    fiber(path,.00143+.00131*rand(),8,i%4?hairTone:undefined,.0024);
  }
}

function behindEar({rand,hairTone,surface,fiber,hair,sweep},side){
  // Low growth at the mastoid runs under the swept lengths. Shorter
  // scalloped roots leave the helix and earring free in profile.
  const locks=9;
  for(let i=0;i<locks;i++){
    const q=i/(locks-1),base=.143+.161*(1-q)**2;
    const path=Array.from({length:7},(_,k)=>{
      const t=k/6,a=side*(1.666+.672*q+.459*t+.045*sin(8*t+i));
      const y=base+.026*sin(2.71*i)+t*(.672-base);
      const [x,,z]=surface(a,y),volume=-.004+.049*sin(PI*t*.68);
      return [x+volume*sin(a),y,z+volume*cos(a)];
    });
    sweep(hair,hairTone,path,[.001,.022,.027,.025,.006],12,4,.83,true);
  }
  for(let i=0;i<45;i++){
    const u=(i+rand())/45;
    const foot=.231+.073*rand()-.083*u;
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
  const laugh=id==='P14',ash=id==='K16',elder=id==='K15';
  if(!laugh&&!ash&&!elder)return;
  const count=elder?9:laugh?9:12;
  for(let i=0;i<count;i++) {
    const side=i%2===0?1:-1;
    const t=i/count,phase=i*.667+rand();
    const lift=.093*sin(phase*3.17);
    const arc=elder?.123:laugh?.061:.109;
    const s=side*(.137+rand()*.152);
    const curve=Array.from({length:9},(_,j)=>{
      const v=j/8, reach=sin(PI*v);
      const w=.023*sin(v*10+phase)*reach;
      const radius=elder?.113:.093;
      const x=s*(1-v)+side*(.325+radius*t)*v+side*(arc*reach+w);
      const y=(.913-.163*t)+lift*(.36+v)+.053*sin(v*8+phase)*reach-v*v*(elder?.863:laugh?.59:.786);
      const z=(.156+.039*sin(phase*5))*(1-v)-(.481+.18*t)*v**1.64+.049*cos(7*v+phase);
      return [x,y,z];
    });
    const width=(.005+.008*rand())*(laugh?.79:1);
    sweep(hair,hairTone,curve,[.001,width*.75,width,width*.67,width*.37,.0002],19,5,.83,true);
    const single=curve.map(([x,y,z],j)=>[x+side*.026+.024*sin(j+phase),y+.023*cos(j+phase),z+.026]);
    h.fiber(single,.00168,29,undefined,.004);
  }
  if(elder){
    for(const side of sides)for(let j=0;j<5;j++){
      const q=j/4,phase=rand()*tau;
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
  if(laugh)return;
  // Ashwatthama's two escaping ringlets frame the brow stone. Each
  // turns toward the cheek again after it passes the outer eye.
  for(const side of sides)for(let i=0;i<3;i++){
    const shift=.011*i,sign=side<0?-1:1;
    const path=[[.097,.792,.288],[.174,.759,.341],[.184,.704,.35],
      [.224,.62,.325],[.203,.543,.341],[.263,.449,.274],
      [.328,.414,.194],[.314,.308,.151],[.272,.243,.213],[.279,.179,.166]]
      .map(([x,y,z],j)=>[side*(x+shift+.013*sin(j*.81+side)),
        y+.026*i+sign*.051*sin(j*.73+i*.37),z+.027*sin(.93*j+shift)]);
    const w=i?.004:.01;
    sweep(hair,hairTone,path,[.001,w,w*.91,w*.63,.0002],31,4,.7,true);
    for(let j=0;j<3;j++){
      h.fiber(path.map(([x,y,z],k)=>[x+.014*sin(.92*k+i+j),y+.023*cos(.72*k+j),z+.013*sin(.51*k+j)]),.00134,32);
    }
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
  else if(h.id==='P13'||h.id==='K13'){
    cap(h);
    archerLocks(h);
    if(tied){
      knot(h);
      const start=h.hair.position.length;
      ponytail(h);
      h.plume=[start,h.hair.position.length];
    }
  }else {
    cap(h);
    if(style==='cropped'||style==='short'||style==='braided')cropped(h);
    if(style!=='cropped'&&style!=='short'&&h.id!=='K18')tail(h,tied);
    if(style==='cropped'||style==='braided'){
      const start=h.hair.position.length;
      braids(h);
      h.plaits=[start,h.hair.position.length];
    }
    if(tied)knot(h);
    if(h.id==='K18'&&h.mid)temple(h);
    if(h.mid&&(style==='short'||style==='cropped'||h.id==='K18'))nape(h);
    if(h.high){
      if(style==='short'||style==='cropped'||h.id==='K18')shortCrown(h);
      flyaways(h);
      if(style!=='wrapped'&&h.id!=='P22')roots(h);
      if((!style||tied||style==='flowing')&&h.id!=='P22')hairline(h);
    }
  }
  if(h.id==='K18'||style==='cropped'||style==='short'||style==='flowing'||style==='braided')fitCirclet(h);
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
function fitCirclet(h){
  const {radius:a,height,level}=circlet(h),b=a+.027,p=h.hair.position;
  const long=h.gear.hair==='flowing'||h.gear.hair==='braided';
  const half=height*.5+.016,center=level+height*.5;
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2]+.049;
    const r=Math.hypot(x/a,z/b);
    if(r<.978)continue;
    const depth=z/(b*r);
    // Loose lengths fall over the band behind the ears. At the
    // forehead keep even the fine roots under the gold rim.
    const t=clamp((abs(y-center-.103*depth)-half)/.087);
    const blend=(1-t*t*(3-2*t))*(long?clamp((depth+.31)*2.37):1);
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

// A flattened crop fits under the liner. Sample the dense undercoat,
// the overlapping locks and the fine ends from one comb field so the
// roots stay on the scalp even where the hairline crosses the temple.
function crewCrop(h,tone,grey,loft,part){
  const {id,hair,surface,rand,grid}=h;
  const phase=rand()*tau;
  hair.material.hairSheen=-.44;
  function sample(a,v,extra=0,lean=0){
    const foot=hairlineY(id,a);
    const front=clamp(.5+cos(a));
    const t=1-(1-v)**(1.62+.46*front);
    const rake=.86*sin(a)+part*front+.115*sin(5*a+phase);
    const b=a+v*(.83-.21*v)*rake+sin(PI*v)*(.081*sin(8*a+v*4)+lean);
    const y=foot+(1-foot)*t;
    const [x,,z]=surface(Math.atan2(sin(b),cos(b)),y);
    const grain=.7*sin(13*a+v*4)+.3*sin(7*a-v*6+phase);
    const lift=.019+loft*(.31+.69*front);
    const back=(1-front)*(.012+.025*Math.exp(-(((y-.357)/.111)**2)));
    const depth=(.002+back+(.008+.74*lift+.006*grain)*sin(PI*v)+extra)*(1-v**5);
    const up=t**2*(.014+.71*lift+.015*grain*sin(PI*v)+extra);
    return [x+depth*sin(b),y+up,z+depth*cos(b),.77+.19*grain];
  }
  grid(hair,tone,48,10,(u,v,j)=>{
    const [x,y,z,shade]=sample(tau*(u-.5),v);
    // Mirror adjacent strips, keeping the grain continuous through
    // the texture seam without stretching one tile over the whole head.
    return [x,y,z,shade*(.72+.39*sin(v*PI)),abs(j%8-4)/4,v+.44*v*(1-v)];
  });
  const fiber=strands(h);
  for(const side of sides){
    for(let i=0;i<12;i++){
      const a=side*((i+rand()*.54)/12)**1.21*2.11;
      const height=.46+.45*rand(),width=.079+.046*rand();
      const lean=.28*(rand()-.5),lift=.008+.019*rand();
      const color=grey>.1&&i>5?0x3a3432:i%3?tone:0x30231f;
      grid(hair,color,1,7,(u,v)=>{
        const t=height*v,arc=sin(PI*v);
        const b=a+(2*u-1)*width*(.65+.35*arc)+.072*arc*sin(6*v+i);
        const [x,y,z,s]=sample(b,t,.001+lift*arc,lean);
        return [x,y-.009*(1-v)**4,z,s,-.017-.966*u,v];
      },false);
    }
    for(let j=0;j<31;j++){
      const a=side*((j+rand())/31)*1.41;
      const span=.052+.14*rand();
      const bend=.39*(rand()-.5),lift=.009+.013*rand();
      const path=Array.from({length:4},(_,i)=>{
        const v=i/3;
        const [x,y,z]=sample(a+side*.031*sin(4*v+j),v*span,lift*sin(PI*v)-.008*(1-v),bend);
        return [x,y-(.028+.019*sin(2*j))*(1-v)**2,z];
      });
      fiber(path,.00061+.00119*rand(),3,rand()<grey?0x998f86:tone,.002);
    }
  }
}

// Upper lip span, whisker and chin length, pigment, fraction grey,
// height of growth under the helmet and direction of the part.
const cuts={
  P02:[.401,.029,.023,0x241718,0,.027,-.47], P03:[.376,.009,.007,0x4e3227,0,.036,.67],
  P04:[.415,.012,.011,0x372621,.04,.012,.21], P05:[.311,.005,.004,0x694637,0,.034,-.33],
  P08:[.383,.023,.014,0x2d1b1a,.16,.019,.4], P09:[.449,.032,.019,0x4c3833,.37,.011,-.32],
  K02:[.445,.029,.027,0x20161a,.05,.018,-.26], K03:[.394,.035,.044,0x2a1918,0,.029,.54],
  K04:[.424,.025,.021,0x25191a,.03,.012,.34], K05:[.406,.031,.037,0x301d19,0,.022,-.57],
  K08:[.361,.024,.009,0x56423a,.28,.027,.35], K09:[.458,.037,.042,0x362621,.17,.013,-.44],
};

export function crewGroom(h){
  const {rand,id}=h;
  const [reach,lip,length,shade,grey,loft,part]=cuts[id]??cuts[pigmentSource(id)];
  const clean=lip<.013;
  const hair=h.hair=h.finish('hair',0,.785);
  const finish=groom(h);
  crewCrop(h,grey>.1?0x30292a:clean?0x281c1a:shade,grey,loft,part);
  const start=hair.position.length;
  const count=clean?70:60;
  for(const side of sides){
    for(let j=0;j<count;j++){
      const u=(j+rand())/count;
      const base=.253-.028*u*u-(.005+.017*rand());
      const tint=rand()<grey?0x9d9186:shade;
      const angle=side*(.016+reach*u);
      const reachLip=lip*(.32+.91*rand())*(1+.21*u);
      const turn=Math.sin(4.8*u)*(id.endsWith('04')?.008:.004);
      const lean=side*(.022+.089*u)*(clean?.33:1)*(.53+.81*rand());
      bristle(h,tint,angle,base,lean,reachLip+turn,.002+.436*reachLip,
        (clean?.00034:.00095)*(.471+.83*rand()),clean?2:3);
      const jaw=side*((length>.03?u**1.36:u)*1.13+.011);
      const cut=length*(.32+.92*rand()-.141*u);
      const y=.026+.077*rand()+(.098+.031*rand())*u*u;
      bristle(h,rand()<grey?0x796758:shade,jaw,y,(.067*(rand()-.5)-.041*jaw)*(clean?.21:1),cut,
        .0016+.399*cut,(clean?.00031:length>.03?.00077:.00058)*(.51+.81*rand()));
    }
  }
  chinGrowth(h,clean?21:28,length*.91,clean?.00031:.00069);
  h.beard=[start,hair.position.length];
  eyebrows(h);
  finish();
  hair.shaft=growth(hair);
  browMotion(h);
}
