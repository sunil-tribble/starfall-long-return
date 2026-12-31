// The archers have different parts, hairlines and weight distributions.
// Arjuna gathers the lengths into his chuda. Karna's fan out from the
// temples into the slipstream. The short fibers follow the same guides.
import {sides} from './faces-atelier.mjs';
import {hairlineY} from './faces-strands.mjs';

const {sin,cos,PI}=Math;

// Peel a small group off the surface of a wave. Its members leave the
// same root, cross once or twice, then separate into fine uneven tips.
function release(h,path,width,count,span=1){
  const {rand,hair,hairTone,sweep,fiber}=h;
  if(width>.005){
    // Only the inner length stays together. Shorten the body of each
    // bundle by a different amount so it dissolves into separate ends.
    const taper=.46+.21*sin(29*path[2][1]+15*path[3][0]);
    sweep(hair,hairTone,path,[.001,.74*width,width,taper*width,.32*taper*width,.035*width,.0001],40,5,.68,true);
  }
  // Short forelocks stay together until they reach the cheek.
  // Stagger the ends so the separate hairs taper at different heights.
  const close=span<1,group=count-(close?1:2);
  for(let i=0;i<count;i++){
    const twist=rand()*2*PI,pitch=5.2+rand()*5.8;
    const spread=span*((i<group?.014:.033)+rand()*.021);
    const trim=close?.059*sin(i*2.4):0;
    const shift=span*(rand()-.5)*.104;
    const strand=path.map(([x,y,z],j)=>{
      const v=j/(path.length-1),a=twist+pitch*v;
      const r=spread*sin(2.21*v)*(1+.39*sin(9.1*v+twist));
      return [x+r*cos(a)+shift*v*v,y+r*sin(a)+shift*v*v*.57+trim*v**3,z+r*cos(a*.84)+.012*sin(PI*v)];
    });
    const w=(close&&i===0?.00161:.00057)+rand()*.00121;
    fiber(strand,w,path.length>14?48:38,i%3?undefined:hairTone,.006);
  }
}

export function archerLocks(h) {
  const {id,hair,hairTone,n,sweep,surface,high,rand}=h;
  const loose=id==='K13';
  const part=loose?-.226:.056;
  const count=n(16,6,0);
  for(const side of sides){
    for(let i=0;i<count;i++){
      const q=(i+.34)/count;
      const a=part+(side*1.39-part)*q**1.12;
      const f=sin(q*1.44),g=cos(q*1.44);
      const wave=.714*sin(.664*i+side)+.286*sin(3.47*i+side),lift=.023*wave+.019*rand();
      const [x,y,z]=surface(a,hairlineY(id,a)+.003+lift*.42);
      const rise=(loose?.094:.038)*sin(q*PI)+lift;
      const parting=(loose?.102:-.023)*g;
      const bend=(loose?.161:.121)*g+.057*wave;
      const path=[
        [x,y,z-.012],
        [x+side*(.007+.025*g),y+.048+.016*wave,z+.016+.009*g],
        [x*.937+side*bend*.53,y+.119+.016*g+lift,z+.043*g-.055*f],
        [side*(.317*f+bend*.86)+parting,.598+.304*g+rise+parting*side*.37,.249*g-.01*f+.016*wave],
        [side*(.399*f+.054*g)+parting*.64,.581+.448*g+lift+parting*.19,.074*g-.038*f],
        [side*(.407*f+.067*g+.033*wave),.598+.392*g+lift,-.142-.051*f],
        [side*(loose?.451*f+.059*g:.34*f+.038*g),.555+g*.274+lift,-.317+.028*wave],
        [side*(loose?.438*f+.078*g:.181*f),.509+.208*g+lift,-.458+.027*wave],
        [side*(loose?.397*f:.097*f),loose?.223+.146*g:.647+.175*g,loose?-.734:-.431],
      ];
      const w=n(.031,.079,0)*(.89+.421*rand());
      const scale=[.001,w*.467,w*.84,w,w,.96*w,.893*w,w*.73,.001];
      sweep(hair,hairTone,path,scale,n(20,8,0),n(7,4,3),.71,true);
      if(!high)continue;
      for(let j=0;j<3;j++){
        const off=rand()-.5,twist=j+1.72*i;
        const strand=path.map(([xx,yy,zz],k)=>{
          const t=k/8,arc=sin(t*PI);
          const radius=scale[k]*(.71+.607*rand());
          const ripple=.023*sin(k*1.11+twist)*arc;
          const drift=ripple+radius+.026*arc*off;
          return [
            xx+side*(drift*f+off*.043*g)+.019*sin(1.83*k+twist)*arc,
            yy+drift*arc*g+.028*f*off,
            zz+drift*cos(t*PI)+ripple*.586,
          ];
        });
        h.fiber(strand,.0011+.0019*rand(),17,j%5?undefined:hairTone,.005+.008*rand());
      }
    }
    // Each tip leaves the body of the hair over the temple. Above the
    // ear the locks loop over the helix before trailing behind the neck.
    for(let j=0;j<n(9,3,0);j++){
      const v=j/n(8,2,1),b=1-v;
      const reach=loose?(high?.195+.129*v:.256):.124;
      const x=.317+.068*v;
      const lift=.063*sin(j*4.347+side);
      const flight=loose?v*(side>0?.452:.31):0;
      const curl=[
        [.207,.683+.112*v,.203],[.283,.646+.142*v,.239],
        [x,.596+.131*v+lift,.168],[x+.069,.523+.121*v,.077],
        [x+.093,.528+.13*v+lift,-.046],
        [x+.082,.552+.131*v,-.221],
        [x+reach*.316,.504+.147*v+lift+.13*flight,-.392],
        [x+reach*.562,.331+.174*v+lift+.195*flight,-.572-.12*b],
        [x+reach*.748,.24+.231*v+lift+.267*flight,-.638-.44*reach],
        [x+reach,.146+.178*v+.287*flight+lift,-.664-reach],
      ].map(([x,y,z],k)=>[side*x+.021*sin(k+j),y+.032*sin(9*v+1.44*k),z+.028*cos(k*1.63-j)]);
      const w=n(loose?.026:.022,.039,0)*(.73+.34*rand());
      sweep(hair,hairTone,curl,[.001,w,w,.93*w,.55*w,.001],n(24,8,0),n(5,3,3),.81,true);
      if(high)for(let i=0;i<2;i++){
        const thread=curl.map(([x,y,z],k)=>[
          x+.018*side+.025*sin(i+k),y+.025*cos(1.48*k+j+i),z+.027*sin(k+j+i),
        ]);
        h.fiber(thread,.00131+.00148*rand(),23,undefined,.005);
      }
    }
  }
  // The roots interleave at the part. The larger sweep runs away
  // from the part and back over the crown with a few low curling tips.
  const center=n(13,5,0);
  for(let j=0;j<center;j++){
    const q=(2*j+1)/center-1;
    const a=.401*q+part;
    const [x,y,z]=surface(a,hairlineY(id,a)-.003+.008*sin(19*a));
    const drift=loose?.119:-.016;
    const lift=.024*sin(7*q)+.014*rand()+(loose?.023:-.037);
    const path=[
      [x,y,z-.012],
      [x+.013*q,y+.054,z+.016],
      [x+.031*q+drift*.5,y+.120+lift*.43,.354-.056*q*q],
      [.169*q+drift*.37,.953+lift-.051*q*q,.291-.043*q*q],
      [.208*q+drift,1.016+lift-.061*q*q,.179],
      [.202*q+drift*.71,1.05+lift-.069*q*q,-.063],
      [.173*q,1.023+lift-.038*q*q,-.228],
      [.114*q,(loose?.886:.978)+lift,-.389],
      [.064*q,.76,-.433],
    ];
    const w=n(.035,.065,0)*(.91+.32*rand());
    sweep(hair,hairTone,path,[.001,.57*w,w,w,.92*w,.86*w,.77*w,.64*w,.001],n(22,8,0),n(8,4,3),.811,true);
    if(high)for(let k=0;k<3;k++){
      const shift=.036*(rand()-.5);
      const line=path.map(([x,y,z],i)=>[x+shift+.015*sin(k+i),
        y+.037*sin(PI*i/8)+.012*cos(i+k),z+.039*cos(i*PI/8)]);
      h.fiber(line,.0012+rand()*.0014,18,undefined,.01);
    }
  }
  if(!high)return;
  // Shorter locks wrap the temporal ridge, under the broad lengths
  // passing over the ear. Hide the scalp when viewed in profile.
  for(const side of sides)for(let i=0;i<9;i++){
    const v=(i+rand()*.58)/9,angle=side*(1.16-.591*v);
    const [x,y,z]=surface(angle,hairlineY(id,angle)+.011);
    const wave=.023*sin(v*15+side);
    const q=.371+.018*cos(4.3*v+side);
    const path=[
      [x,y,z-.014],
      [x+.032*side,y+.018,z+.013],
      [side*(.328-.063*v),.634+.199*v,.169+.078*v],
      [side*q,.627+.182*v+wave,.057+.053*v],
      [side*(q+.042),.647+.158*v,-.09],
      [side*(q+.038),.638+.133*v+wave,-.242],
      [side*(q-.041),.595+.131*v+wave,-.373],
      [side*(q-.118),.494+.22*v,-.471],
    ];
    const r=.016+.01*rand();
    sweep(hair,hairTone,path,[.001,.57*r,r,.911*r,.124*r],18,4,.79,true);
    for(let k=0;k<3;k++){
      const phase=i*1.272+side+1.21*k;
      const thread=path.map(([x,y,z],j)=>[x+side*(.026+.015*sin(phase+.79*j)),
        y+.019*cos(phase+j*1.13),z+.029*cos(phase*.63+1.4*j)]);
      h.fiber(thread,.0013+.00123*rand(),14,undefined,.008);
    }
  }
  // Curls run up over the part, around the temple and back. Karna's
  // long ends catch the wind above the quiver.
  if(loose){
    for(let i=0;i<12;i++){
      // The outer lengths leave the same rolled forelock. The wind
      // carries a few high over the quiver, closing shorter curls below.
      const v=i/11,phase=1.82*i+.83;
      const rise=.071*sin(phase),fall=.56*v;
      const path=[
        [-.085+.117*v,.728+.056*v,.281],
        [-.076+.148*v,.872,.388-.029*v],
        [.047+.134*v,1.055+rise-.108*v,.337-.039*v],
        [.267+.06*v,1.061+rise-.197*v,.216+.059*v],
        [.391+.074*v,.921+rise-.61*fall,.143+.039*v],
      ];
      const reach=.685+.149*sin(phase*1.31)+.147*(1-v);
      const lift=.119*cos(phase*1.62+.21)-.105+.111*(1-v)**2;
      const roll=i*2.399+.41*sin(i*4.9);
      for(let j=1;j<=14;j++){
        const t=j/14;
        const a=roll+t*(10.2+1.41*cos(phase))+.73*t*t;
        const curl=(.073+.024*sin(phase*2.46))*(.61+.70*sin(2.91*t));
        const wave=curl*(sin(a)+.19*sin(a*1.87+phase));
        const x=.415+.061*v+reach*(.46*t+.102*t*t)+.22*curl*cos(a);
        const y=.919+rise-.61*fall+(lift-.41*fall+.074)*t+wave;
        const z=.127-1.35*reach*t+.021*sin(a+1.17);
        path.push([x,y,z]);
      }
      release(h,path,i%3===0?.026:.012+rand()*.014,4,1.08);
    }
    // Shorter lengths overlap below the windblown ends. They leave
    // the occiput in a broad fan, curving down behind the outer ear.
    for(let i=0;i<10;i++){
      const v=i/9,phase=2.39*i;
      const body=Array.from({length:13},(_,j)=>{
        const t=j/12;
        const arc=sin(PI*t),turn=phase+7.6*t;
        return [
          .251+.27*t+.104*v*arc+.067*sin(turn)*arc,
          .672+.211*v-(.876-.723*v)*t+.067*arc*cos(turn),
          -.153-.823*t-.14*v*t+.067*sin(turn+.64)*arc,
        ];
      });
      const w=.037+.016*cos(phase);
      sweep(hair,hairTone,body,[.004,w,w,.81*w,.42*w,.014*w],25,5,.78,true);
    }
    for(let i=0;i<6;i++){
      const q=i/5,r=.058*cos(2.5*i);
      release(h,[[-.091,.737,.279],[-.171,.851,.353],[-.326,.851+r,.266],[-.426,.724+r,.148],
        [-.406,.608+.152*q,.061],[-.487,.53+r+.18*q,-.083],[-.62+r,.634+.162*q,-.278],
        [-.613,.828-.308*q,-.411],[-.498,.822-.544*q,-.657],[-.442,.569-.417*q,-.902]],.012+.012*q,5);
    }
    release(h,[[-.124,.738,.274],[-.186,.829,.341],[-.243,.743,.291],[-.232,.625,.259],
      [-.259,.554,.24],[-.303,.47,.223],[-.291,.387,.243],[-.269,.327,.259]],.0056,5,.47);
  }else{
    for(const side of sides)for(let i=0;i<5;i++){
      const v=i/4,r=.064*sin(i*2.47+side);
      const path=[[.048,.718,.293],[.122,.853,.376],[.272,.917+r,.34],
        [.349,.837+r,.227],[.319,.647+.177*v,.194],[.362,.561+.199*v,.115],
        [.461,.522+.197*v,.084],[.583+r,.614+.212*v,-.067],[.52+r,.733+.173*v,-.209],
        [.408,.603+.254*v,-.282],[.527,.412+.239*v,-.471],[.712,.352+.221*v,-.649]];
      release(h,path.map(([x,y,z],j)=>[side*x,y+.033*sin(j+side+i),z+.029*cos(j*1.34+i)]),i%2?.007:.014,4,1.22);
    }
    for(const side of sides) {
      const path=[[.047,.736,.291],[.123,.907,.382],[.228,.967,.335],[.349,.997,.213],
        [.394,.991,.071],[.364,.831,-.057],[.257,.841,-.196],[.289,.894,-.256],
        [.457,.936,-.42],[.529,.727,-.421],[.584,.532,-.339]];
      release(h,path.map(([x,y,z],i)=>[side*x,y+.047*side*cos(i),z]),.012,6);
    }
    // A few hairs caught by the knot loop back over the part.
    for(let i=0;i<3;i++){
      const q=i*.5;
      const path=[[-.051,.739,.291],[-.087,.863,.381],[-.184,.974,.343],
        [-.287,1.044+.058*q,.257],[-.292,1.041+.063*q,.141],[-.155,1.097,.044],
        [-.058,1.126-.066*q,-.087],[-.083,1.036,-.235]];
      release(h,path,.003,3,1.18);
    }
    // A broken tendril over the cheek, with two distinct lengths. Keep
    // the short curl outside the eye even at the peak of release.
    release(h,[[-.112,.735,.269],[-.196,.812,.348],[-.206,.718,.327],[-.182,.61,.324],
      [-.21,.51,.348],[-.276,.467,.3],[-.242,.405,.32],[-.193,.337,.359],
      [-.22,.24,.356],[-.292,.209,.312]],.006,3,.24);
    release(h,[[-.126,.73,.27],[-.192,.8,.348],[-.198,.688,.325],[-.181,.566,.335],
      [-.233,.494,.318],[-.275,.45,.303],[-.192,.397,.35],[-.122,.381,.398],
      [-.145,.299,.391]],.003,2,.15);
    release(h,[[.112,.735,.269],[.193,.811,.361],[.239,.721,.312],[.21,.639,.329],
      [.24,.551,.314],[.263,.435,.289],[.242,.379,.319]],.007,4,.46);
  }
}

// Arjuna's upper lengths gather through the blue-and-gold chuda. The
// loose ends arch up from the tie, diverge and settle behind his shoulders.
export function ponytail(h){
  const {hair,hairTone,rand,n,sweep,high}=h;
  // A few long loops escape the upper side of the tie and settle
  // into the plume. The shorter arcs stop just above the bun.
  if(high)for(const side of sides){
    const loop=[[.062,1.084,-.324],[.157,1.189,-.293],[.201,1.264,-.341],
      [.151,1.332,-.467],[.002,1.329,-.542],[-.063,1.226,-.517],[-.021,1.192,-.43],
      [.143,1.247,-.524],[.237,1.273,-.751],[.262,1.168,-.937]];
    release(h,loop.map(([x,y,z],i)=>[side*x,y+.039*side*sin(.71*i),z]),.004,5);
  }
  const count=n(19,7,4);
  for(let i=0;i<count;i++){
    const a=i*2*PI/count;
    // The inner lengths overlap as they turn away from the tie.
    // Keep a dense core behind the fine shafts against the bright sky.
    const r=n(i%3?.054:.026,.078,.113)*(.87+rand()*.31);
    const length=.998+.196*sin(2*a)+.137*rand();
    const path=Array.from({length:15},(_,j)=>{
      const t=j/14;
      const wind=(8.82+1.97*sin(3*a))*t+1.23*t*t+2*a;
      const wave=(high?.093:.075)*sin(wind+a)*t;
      const spread=.059+(high?.086:.121)*sin(PI*t)+.128*t;
      const x=spread*sin(a+.74*t)-.235*t*t+wave;
      const y=1.055+.148*sin(PI*t)-.55*t*t+spread*cos(a)*.794+(high?.173:.117)*t*cos(wind);
      const z=-.386-length*t+.023*cos(a*4+t*7);
      return [x,y,z];
    });
    sweep(hair,hairTone,path,[.009,r,.99*r,r*.96,r*.75,r*.34,.0001],n(26,8,4),n(6,4,3),.88,true);
    if(!high)continue;
    for(let k=0;k<3;k++){
      const phase=k+rand();
      const fiber=path.map(([x,y,z],j)=>{
        const t=j/14;
        return [x+.036*sin(a)+.077*t*sin(j+phase),y+.042*cos(a)+.073*t*cos(j+phase+a),z-.092*t];
      });
      h.fiber(fiber,.00083+.00131*rand(),34,undefined,.006);
    }
  }
}
