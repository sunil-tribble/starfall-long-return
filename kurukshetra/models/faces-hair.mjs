import {archerLocks} from './faces-archers.mjs';
import {whiskers,braids,mohawk,tonsure} from './faces-beards.mjs';
import {strands,hairlineY,hairline,stubble} from './faces-strands.mjs';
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
  const line=a=>hairlineY(id,a);
  grid(hair,hairTone,n(106,24,12),n(11,7,4),(u,v)=>{
    const a=(u-.5)*tau;
    const t=1-(1-v)**1.45;
    const y=line(a)+(1-line(a))*t+(h.high?.0053*sin(57*a)+.0035*sin(39*a+.2):0)*(1-t);
    const [x,,z]=surface(a,y);
    const depth=sin(PI*v)*.056+(h.high?-.005:.014)*(1-v);
    const shade=.55+.17*cos(43*a-4*v)+.09*sin(3*v+a*13);
    return [x+sin(a)*depth,y+.065*t,z+cos(a)*depth,shade];
  });
  if(!h.mid||h.gear&&h.gear.hair!=='knot'&&h.gear.hair!=='flowing')return;
  if(id==='P13'||id==='K13'){archerLocks(h);return;}
  const spread=n(16,5,0);
  const loose=id==='K15'||id==='K16';
  const parting=id==='K16'?.063:id==='P14'?-.041:.019;
  for(const side of sides)for(let i=0;i<spread;i++) {
    const u=i/spread,a=u*1.47;
    const [x,y,z]=surface(side*a,line(a));
    const w=sin(a),e=cos(a);
    const arc=.382*brow*w;
    const offset=parting*(1-u);
    const lift=(loose?.032:.018)*sin(i*2.8)+(loose?.022:.012)*side*w+(id==='P14'?-.049:0);
    const corner=side*(arc+.02);
    const path=[
      [x*.903+offset,y-.008,z-.02],
      [x+side*.009+offset,y+.055,z+.036*(1-w)],
      [corner*.907+offset*.69,.54+.339*e+lift,.301-.146*w*w],
      [corner+offset*.50,.546+.453*e+lift,.168-.16*w*w],
      [corner+offset*.32,.574+.474*e+lift,-.073-.082*w*w],
      [corner*.86,.595+.369*e+.5*lift,-.284-.012*w],
      [corner*.55,.623+.189*e,-.446+.063*w],
      [corner*.28,.57,-.439+.096*w],
    ];
    const r=n(.041,.078,0)*(1+h.rand()*.30);
    if(h.high)for(let k=1;k<path.length-1;k++){
      path[k][0]+=.016*sin(3.73*i+1.83*k);
      path[k][1]+=.019*sin(1.57*i+1.13*k);
      path[k][2]+=.016*cos(1.43*i+2.31*k);
    }
    h.sweep(hair,hairTone,path,[.002,r*.59,r,r,r*.98,r*.96,r*.77,.001],n(18,7,0),n(7,4,3),.93,true);
    if(h.high&&i%2===1) {
      const thin=path.map(([x,y,z],j)=>[
        x+side*(.051*w+.017*sin(i+2*j)),
        y+(j===0?.025:.056*e)+.012*cos(i+3*j),
        z+.045*cos(j*PI/7),
      ]);
      h.sweep(hair,hairTone,thin,[.001,.006,.004,.0002],18,3,1,true);
    }
  }
}
function tail(h,tied) {
  const {id,n,mid,high,grid,sweep,hair,hairTone,brow,rand}=h;
  const elder=id==='K15',flowing=id==='K13'||id==='P16'||elder;
  const bottom=elder?-.875:tied?-.338:flowing||h.gear?.hair==='flowing'?-.713:-.533;
  const wind=id==='K13'?.36:id==='P16'?-.308:elder?-.119:id==='P13'?.18:.017;
  const trail=id==='K13'?.818:id==='P16'?.57:elder?.428:tied?.269:.373;
  const angle=tied?1.88:1.54;
  function waves(a,v,phase,frizz=0) {
    const front=abs(a-PI)/PI*2;
    const f=clamp(v*2),s=sin(v*PI*4+phase);
    const x=sin(a)*brow*(.255+.108*f+.042*s+frizz+.084*v*flowing)+wind*v*v;
    const z=cos(a)*(.178+.10*f+frizz)-.268+.108*front-trail*v*v+.055*cos(11*v+phase);
    return [x,.837+v*(bottom-.837+.204*sin(phase*5))+(flowing?.279:0)*v**2,z];
  }
  // A solid body under the separate locks closes the negative space behind
  // the ear. The outer profile is open below the shoulders.
  grid(hair,hairTone,n(30,14,8),n(10,5,3),(u,v)=>{
    const a=tau*u,p=waves(a,1-v,0);
    const section=.799*pow(sin(v*PI),.284);
    p[0]*=section;
    p[2]=-.327+.214*section*cos(a)-.52*trail*(1-v)**2;
    p[1]+=.091;
    return [...p,.5];
  },true,true);
  const layers=n(2,1,1);
  for(let layer=0;layer<layers;layer++) {
    const count=n(layer?24:16,8,5);
    for(let j=0;j<count;j++) {
      const t=j/(count-1);
      const a=angle+(tau-2*angle)*t+.065*sin(j*4);
      const phase=t*12+layer*1.91+rand()*1.11,r=layer?.027+.016*rand():n(.101,.135,.169);
      const path=Array.from({length:8},(_,i)=>{
        const v=i/7,wave=waves(a+.102*sin(v*10+phase),v,phase,layer*.071);
        wave[0]+=(sin(a)>0?1:-1)*.078*sin(v*PI)*cos(v*PI*2+phase);
        wave[1]+=.127*sin(a*7)*v;
        if(tied)wave[0]*=.93-.128*v;
        if(flowing)wave[0]+=.104*sin(2.87*i+phase)*v;
        if(!i){wave[0]*=.73;wave[2]=-.28;wave[1]+=.081;}
        return wave;
      });
      sweep(hair,hairTone,path,[.006,r,r*1.04,r*.94,r*.76,r*.43,.001],n(15,7,4),n(layer?5:8,4,3),.91,true);
      if(high&&layer){
        for(let k=0;k<(flowing?4:2);k++){
          const d=rand()*.086;
          const curl=path.map(([x,y,z],i)=>{
            const u=i/7;
            return [x+sin(a)*d+.062*sin(1.42*i+k+j*.71)*u,
              y+.076*u*cos(1.71*i+phase+k)-u*.046,z+cos(a)*d+.091*u*sin(2.37*i+k)];
          });
          h.fiber(curl,.002+rand()*.0027,20,undefined,.021);
        }
      }
      if(high&&layer&&j%2===1) {
        const thin=path.map(([x,y,z],i)=>[x+.04*sin(i+phase)+sin(a)*.022,y-.087*sin(i*2.3),z+.056*cos(i*1.7)]);
        sweep(hair,hairTone,thin,[.002,.007,.003,.0001],19,3,1,true);
      }
    }
  }
  if(!mid)return;
  for(const side of sides) {
    const width=.329*brow;
    const origin=[side*width,.604,.114];
    sweep(hair,hairTone,[origin,[side*(width+.013),.533,.145],[side*(width-.02),.465,.134],
      [side*(width-.017),.371,.094],[side*(width-.036),.301,.123]],
    [.011,.041,.033,.025,.002],n(9,4,3),n(6,4,3),.72,true);
    const curls=[
      [[.188,.766,.242],[.282,.692,.235],[.323,.572,.177],[.407,.539,.089],[.454,.576,-.014],[.38,.457,-.181]],
      [[.249,.771,.161],[.347,.665,.132],[.38,.513,.09],[.369,.437,.007],[.425,.412,-.085],[.452,.274,-.192]],
      [[.246,.762,.178],[.394,.686,.042],[.377,.509,.026],[.443,.466,-.07],[.485,.352,-.094],[.431,.224,-.11]],
    ];
    const num=tied?1:n(3,1,0);
    for(let j=0;j<num;j++) {
      const curve=curls[j].map(([x,y,z],i)=>[side*x*brow,y+.03*sin(i+side),z]);
      sweep(hair,hairTone,curve,[.002,.03,.042,.03,.019,.002],n(14,6,4),n(7,4,3),.9,true);
      if(high)for(let k=0;k<2;k++) {
        sweep(hair,hairTone,curve.map(([x,y,z],i)=>[x+side*.05*sin(3*i+k),y+.039*cos(i+k)+.03,z+.05]),[.001,.006,.0002],17,3,1,true);
      }
    }
  }
  if(high&&tied) {
    const strand=id==='P14'?.002:.004;
    for(const side of sides) {
      const drift=side===1?.042:-.027;
      const lock=[[.212,.837,.262],[.257,.754,.274],[.229,.649,.278],[.257,.539,.263],[.233,.395,.248],[.258,.324,.217],[.239,.237,.213]];
      sweep(hair,hairTone,lock.map(([x,y,z],i)=>[side*x,y+drift*i*.5,z]),[.001,strand,strand*.58,.0003],21,4,1,true);
    }
  }
}

// Loose locks in front of the hairline and behind the ears distinguish a
// tied knot from a swept mane when the camera is only showing a silhouette.
function flyaways(h) {
  const {id,hair,hairTone,sweep,rand}=h;
  const archer=id==='P13',sun=id==='K13',laugh=id==='P14',ash=id==='K16',elder=id==='K15';
  if(!archer&&!sun&&!laugh&&!ash&&!elder)return;
  const count=elder?6:laugh?9:archer||sun?9:16;
  for(let i=0;i<count;i++) {
    const side=i%2===0?1:-1;
    const t=i/count,phase=i*.667+rand();
    const lift=.093*sin(phase*3.17);
    const arc=sun?.143:elder?.123:laugh?.061:.109;
    const s=side*(.137+rand()*.152);
    const curve=Array.from({length:9},(_,j)=>{
      const v=j/8, reach=sin(PI*v);
      const w=.023*sin(v*10+phase)*reach;
      const radius=sun?.158:elder?.113:.093;
      const x=s*(1-v)+side*(.325+radius*t)*v+side*(arc*reach+w);
      const y=(.917-.231*t)+lift*(.48+v)+.053*sin(v*8+phase)*reach-v*(elder?.82:laugh?.53:.714);
      const z=(.183+.054*sin(phase*5))*(1-v)-(.491+.18*t+(sun?.319:0))*v*v+.062*cos(7*v+phase);
      return [x,y,z];
    });
    const width=(.009+.012*rand())*(laugh?.79:1);
    sweep(hair,hairTone,curve,[.001,width*.75,width,width*.67,width*.37,.0002],19,5,.83,true);
    const single=curve.map(([x,y,z],j)=>[x+side*.026+.024*sin(j+phase),y+.023*cos(j+phase),z+.026]);
    sweep(hair,hairTone,single,[.001,.003,.002,.0001],20,3,1,true);
  }
  if(laugh||elder)return;
  const forelock=sun?
    [[-.021,.89,.331],[.062,.911,.386],[.143,.821,.37],[.179,.744,.301],[.204,.657,.319],[.194,.565,.308],[.221,.523,.262]]:
    ash?
    [[.064,.897,.313],[-.054,.778,.371],[-.147,.776,.362],[-.199,.697,.326],[-.192,.608,.321],[-.229,.522,.265],[-.207,.406,.262],[-.231,.334,.222]]:
    [[-.083,.928,.281],[-.137,.864,.345],[-.194,.734,.316],[-.181,.651,.331],[-.211,.558,.291],[-.23,.479,.249],[-.211,.352,.251],[-.248,.278,.2]];
  for(let i=0;i<3;i++) {
    const curve=forelock.map(([x,y,z],j)=>[x+.008*i*sin(j),y+.016*i,z+.003*i]);
    const w=i?.004:.011;
    sweep(hair,hairTone,curve,[.001,w,w*.85,w*.52,.0002],24,4,.7,true);
  }
}

function knot(h) {
  const {id,grid,hair,metal,hairTone,n,mid,high,sweep,rand}=h;
  const width=id==='K16'?.153:id==='P14'?.184:.183;
  const rise=id==='K16'?-.037:id==='P14'?.02:id==='P24'?-.045:id==='P13'?-.014:.055;
  const shift=id==='K16'?-.068:id==='P14'?.081:id==='P24'?.042:id==='P13'?-.095:-.027;
  const hoop=(a,v,r)=>[sin(a)*r,1+rise+.102*v+.051*cos(a),-.264-.042*v+cos(a)*r+shift];
  h.jewel(hair,hairTone,[0,.977+rise,-.256+shift],width*.62,.139,width*.64,n(14,8,5),n(7,4,3));
  grid(metal,honey,n(24,12,7),2,(u,v)=>hoop(tau*u,v,width*(.75+.05*cos(v*tau))));
  if(mid)for(const v of [0,1]) {
    const rim=Array.from({length:n(21,11,1)},(_,i)=>hoop(tau*i/n(20,10,1),v,width*.8));
    sweep(metal,0xffdc8c,rim,n(.011,.016,.019),rim.length-1,n(6,3,3));
  }
  h.jewel(hair,hairTone,[0,1.156+rise,-.326+shift],width,.146,width,n(18,10,6),n(10,5,4));
  if(!mid)return;
  const count=n(15,5,0);
  for(let j=0;j<count;j++) {
    const a=tau*j/count;
    const path=Array.from({length:7},(_,i)=>{
      const v=i/6,b=a+2.8*v, r=(.072+sin(v*PI)*width*.67)*(1+.15*sin(a*6+v*8));
      return [r*sin(b),1.063+rise+.259*v+.041*cos(a*3+v*6),-.323+shift+r*cos(b)];
    });
    sweep(hair,hairTone,path,[.017,.055,.046,.008],n(11,5,4),n(7,4,3),.8,true);
    if(high&&j%2===0) {
      const lift=.046*rand();
      for(let k=0;k<5;k++){
        const loop=path.map(([x,y,z],i)=>[x*(1.17+.044*k),y+lift+.016*cos(i+k),
          z+.041*sin(i*1.34+j+.27*k)]);
        h.fiber(loop,.0023,21,undefined,.0048);
      }
    }
  }
}
// The beard follows the jaw all the way under the chin. Broken silhouettes
// come from fine edge curls, while the mass retains a continuous lower edge.
function shortBeard(h) {
  const {id,n,hair,hairTone,grid,surface,high,rand,fiber}=h;
  const laugh=id==='P14';
  function whisker(a,t) {
    const d=abs(a)/1.54;
    const line=(laugh?.091:.074)+.195*d*d+(laugh?0:.048*clamp(1-d*4));
    const y=line*(1-t)+(.048+.082*d)*t;
    const [x,,z]=surface(a,y);
    const r=(.013+.024*sin(PI*t))*(laugh?1:.78);
    const volume=r-.005*cos(37*a+3*t)-.003*sin(51*a-t);
    const depth=pow(t,1.4);
    return [
      x+sin(a)*volume,
      y-depth*((laugh?.151:.098)-.034*d)-.004*cos(29*a+2*t),
      z+cos(a)*volume-.082*depth*depth,
    ];
  }
  grid(hair,hairTone,n(65,22,10),n(9,4,3),(u,v)=>{
    const a=1.54*(2*u-1);
    const p=whisker(a,1-v);
    if(v===0){p[0]*=.62;p[2]-=.1;p[1]+=.048;}
    if(v===1){p[0]*=.928;p[2]-=.026;}
    return [...p,.79+.21*sin(47*a+4*v),u*3.2,v];
  },false);
  if(high)for(let i=0;i<173;i++) {
    const a=(i+rand())*3/173-1.5,reach=.73+rand()*.21;
    const offset=.031*rand();
    const curve=Array.from({length:5},(_,j)=>{
      const t=offset+reach*j/4;
      const p=whisker(a+.043*sin(i*.4+5*t)+.026*cos(i*.25+8*t),t);
      p[2]+=.006*cos(a);
      p[0]+=.005*sin(a);
      p[1]+=(rand()-.41)*.034;
      return p;
    });
    fiber(curve,.0012+.0026*rand(),7,i%4?hairTone:undefined,.008);
  }
}
function longBeard(h) {
  const {hair,hairTone,surface,high,n,rand,sweep}=h;
  const count=n(24,10,5);
  for(let i=0;i<count;i++) {
    const u=(i/(count-1)-.5)*2;
    const a=u*1.47,d=abs(u),r=n(.056,.065,.082);
    const point=(y,offset)=>{const p=surface(a,y);p[2]+=cos(a)*offset;p[0]+=sin(a)*offset;return p};
    const root=point(.14+.188*d*d,-.026);
    const start=point(.077+.152*d*d,.004);
    const end=point(.028+.096*d,.018);
    const length=.659-.236*d;
    const path=[root,start,end,[u*.221,-.102+.092*d,.49-.25*d*d],[u*.226+.055,-.238+.12*d,.519-.23*d*d],
      [u*.176+.028,-.41+.193*d,.553-.163*d*d],[u*.145+.081,-length+rand()*.115,.61-.135*d]];
    sweep(hair,hairTone,path,[.003,r*.79,r*1.18,r*.87,.001],n(15,5,3),n(7,4,3),.96,true);
    if(high)for(let k=0;k<2;k++) {
      const shift=rand()*tau;
      const thread=path.map(([x,y,z],i)=>[x+.031*sin(i*3+shift),y-.036*rand(),z+.062*Math.min(1,i*.59)+.018*cos(i+shift)]);
      for(let f=0;f<3;f++){
        const curl=thread.map(([x,y,z],i)=>[x+.022*sin(i+shift+f),y+.018*sin(i*1.33+f),z+.014*f*Math.min(1,i)]);
        h.fiber(curl,.0024+rand()*.0023,15,undefined,.014);
      }
      sweep(hair,hairTone,thread,[.004,.014,.01,.004,.0003],17,4,1,true);
    }
  }
}
function beard(h) {
  const {id,hair,hairTone,mid,n,sweep}=h;
  const elder=id==='K15',laugh=id==='P14',king=id==='K14';
  if(elder)longBeard(h);
  else if(laugh||king)shortBeard(h);
  else return;
  if(mid)for(const side of sides) {
    const style=king?[[0,.216,.389],[.054,.211,.397],[.112,.188,.356],[.164,.199,.329],[.201,.273,.302]]:
      elder?[[0,.248,.39],[.061,.226,.398],[.112,.201,.359],[.151,.137,.343],[.162,.033,.336]]:
      [[0,.254,.39],[.057,.246,.391],[.115,.232,.364],[.16,.217,.325],[.181,.24,.309]];
    sweep(hair,hairTone,style.map(([x,y,z])=>[side*x,y,z]),king?[.009,.017,.018,.012,.001]:[.009,.017,.016,.011,.001],n(11,5,3),n(9,4,3),.75,true);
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
    const path=[
      [x,y,z-.013],
      [x+.021*s,y+.091,z+.043*c],
      [.338*s+sidePart*c+height*slope,lift(.869,.065*c),.217*c],
      [angle+sidePart*.766,lift(.986,height),.088*c-.045],
      [angle+sidePart*.397,lift(.959,height*.7),-.208],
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
  if(h.high)h.fiber=strands(h);
  if(style==='crest'||style==='shaven'){
    if(style==='shaven')tonsure(h);else mohawk(h);
    whiskers(h);
    return;
  }
  cap(h);
  if(style==='cropped'||style==='short'||style==='braided')cropped(h);
  if(style!=='cropped'&&style!=='short'&&h.id!=='K18')tail(h,tied);
  if(style==='cropped'||style==='braided')braids(h);
  if(tied)knot(h);
  if(h.gear)whiskers(h);else beard(h);
  if(h.high){
    flyaways(h);
    if((!style||tied||style==='flowing')&&h.id!=='P13'&&h.id!=='K13')hairline(h);
    stubble(h);
  }
}
