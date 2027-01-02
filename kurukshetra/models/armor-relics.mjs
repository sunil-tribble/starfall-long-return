// What the paintings show on the backs of five champions: Krishna's discus, the
// moon of Yudhishthira, Karna's sun, the palm quiver of Bhishma and the five
// spears of Ashwatthama. Each one sits on the cloak or the back of its casting.
import {group,vec,pi,tau,sin,cos,sides} from './armor-forge.mjs';
const T=globalThis.THREE;

// A section in [radius, height], swept round the Z axis. It runs over the face from
// the inside out and returns along the back. A point given twice keeps an edge crisp.
const turned=(F,g,m,section,steps)=>F.strip(g,m,[...section,section[0]].map(([r,z])=>
  F.range(steps,j=>[r*sin(j*tau/steps),r*cos(j*tau/steps),z])),true);
const box=(F,g,m,w,h,d,p)=>F.mesh(g,m,new T.BoxGeometry(w,h,d),p);
const face=(F,g,m,inner,outer,z,steps)=>F.mesh(g,m,
  inner?new T.RingGeometry(inner,outer,steps):new T.CircleGeometry(outer,steps),[0,0,z]);
// A place on a dial, counted clockwise from the top.
const dial=(r,a,z=0)=>[r*sin(a),r*cos(a),z];
const stain=(F,color,metal,rough,like)=>{
  const m=F.mat(color,metal,rough);
  m.userData.craft=like.userData.craft;
  return m;
};

// Sudarshana: twelve bars of light between gold rails turn inside an engraved rim.
function discus(chest,F){
  const {n,mid,high,range,gold,brass,light,iron,energy,lens}=F;
  const bronze=stain(F,0x5f452b,.86,.45,brass),round=n(96,40,16);
  const disc=group(chest,[0,1.79,-.8],[-.035,pi,0]);
  turned(F,disc,gold,[[.606,0],[.612,.062],[.628,.088],[.648,.088],[.662,.062],[.662,.062],[.768,.05],[.768,.05],
    [.776,.08],[.792,.09],[.81,.074],[.818,.03],[.818,-.06],[.818,-.06],[.606,-.06],[.606,-.06]],round);
  face(F,disc,iron,0,.612,-.03,round);
  if(mid){
    face(F,disc,bronze,.666,.765,.059,round);
    // A vine runs round the rim, one leaf to either side in turn.
    const leaves=n(44,16,0);
    for(let i=0;i<leaves;i++){
      const a=i*tau/leaves;
      F.leaf(disc,gold,dial(.716,a,.056),.098,.017,-a-pi/2+(i%2?.42:-.42),0);
    }
    for(const r of [.345,.475])turned(F,disc,bronze,[[r,-.03],[r+.004,-.006],[r+.022,-.006],[r+.026,-.03]],n(60,28,12));
  }
  // Clamps hold the rim. The one at the nape carries a sapphire.
  for(const a of mid?[0,.98,1.98,2.84,-2.84,-1.98,-.98]:[0,2.1,-2.1]){
    const h=group(disc,dial(.716,a,.075),[0,0,-a]),w=a?.07:.092;
    F.panel(h,gold,[[-w,-.13],[w,-.13],[w*1.25,.05],[w*.9,.15],[-w*.9,.15],[-w*1.25,.05]],.034,.09);
    if(high)for(const s of sides)F.stud(h,light,[s*w*.66,-.085,.022],.014);
    if(!a){
      F.orb(h,brass,[0,.015,.03],.052,.066,.02,n(16,8,5));
      F.orb(h,lens,[0,.015,.04],.04,.054,.025,n(16,8,5));
    }else if(mid)F.orb(h,light,[0,.02,.034],.02,.02,.012,6);
  }
  const wheel=group(disc,[0,0,0],[0,0,0],high);
  for(let i=0;i<12;i++){
    const spoke=group(wheel,[0,0,0],[0,0,-i*tau/12]);
    box(F,spoke,energy,.05,.268,.034,[0,.452,.03]);
    for(const s of mid?sides:[])box(F,spoke,gold,.017,.3,.056,[s*.0365,.452,.026]);
    if(high){
      for(const y of [.306,.598])box(F,spoke,gold,.104,.02,.062,[0,y,.026]);
      // What moves between the bars: a claw and a pin in dark bronze.
      const gap=group(wheel,[0,0,0],[0,0,-(i+.5)*tau/12]);
      F.panel(group(gap,[0,.5,-.012]),bronze,[[-.03,-.07],[.03,-.07],[.05,.06],[.022,.09],[-.022,.09],[-.05,.06]],.022,.016);
      F.rod(gap,brass,[0,.33,0],[0,.44,0],.011,.011,6);
      F.stud(gap,gold,[0,.52,.016],.013);
    }
  }
  turned(F,wheel,gold,[[.205,0],[.21,.084],[.222,.102],[.238,.094],[.244,.08],[.244,.08],[.274,.076],[.274,.076],
    [.281,.096],[.296,.09],[.302,.05],[.302,-.03],[.302,-.03],[.205,-.03],[.205,-.03]],n(64,30,12));
  if(high)for(let i=0;i<18;i++)F.stud(wheel,light,dial(.259,i*tau/18,.081),.012);
  // The lotus at the hub stays upright while the wheel turns round it.
  face(F,disc,bronze,0,.212,.046,n(40,20,10));
  const hub=group(disc,[0,-.09,.058]);
  F.lotus(hub,[0,0,0],.205,gold,n(7,5,3));
  if(mid)for(const a of [pi,pi-.62,pi+.62])F.leaf(hub,gold,[0,.012,-.004],a===pi?.085:.1,.021,a,0);
  F.stud(hub,energy,[0,.062,.062],.04).scale.set(.8,1.15,.7);
  return high&&((time,move,attack)=>{wheel.rotation.z=-.32*time-1.1*attack;});
}

// Armillary of the lunar dynasty: a star under blue glass, with orbits round it.
function moon(chest,F){
  const {n,mid,high,gold,brass,light,lens}=F;
  const sky=F.mat(0x1d4fae,.12,.12,0x0f55cf,.95),star=F.mat(0xd9f2ff,0,.3,0x9bd8ff,2.7);
  const seat=group(chest,[0,1.95,-.75],[-.04,pi,0]);
  turned(F,seat,gold,[[.2,.04],[.206,.1],[.22,.116],[.238,.108],[.246,.088],[.246,.088],[.322,.07],[.322,.07],
    [.33,.094],[.346,.104],[.364,.09],[.37,.056],[.37,.056],[.4,.046],[.412,.026],[.412,-.07],[.412,-.07],[.2,-.07],[.2,-.07]],n(84,36,14));
  for(let i=0;i<n(12,12,0);i++){
    const a=(i+.5)*tau/12;
    F.panel(group(seat,dial(.284,a,.078),[0,0,-a]),i%3?gold:brass,[[-.05,-.024],[.05,-.024],[.058,.025],[-.058,.025]],.016,.012);
  }
  if(high)for(let i=0;i<36;i++)F.stud(seat,light,dial(.386,i*tau/36,.053),.0095);
  F.orb(seat,sky,[0,0,.05],.204,.204,.078,n(36,16,8));
  const dome=r=>.053+.078*Math.sqrt(Math.max(0,1-(r/.204)**2));
  for(let i=0;i<n(16,8,4);i++){
    const a=i*tau/n(16,8,4),far=i%2?.085:i%4?.13:.175;
    F.rod(seat,star,dial(.012,a,dome(.012)+.002),dial(far,a,dome(far)+.002),.0075,.0012,5);
  }
  F.orb(seat,star,[0,0,dome(0)],.026,.026,.014,n(12,8,5));
  // Four points of the compass. The lowest hangs down as a pendant with a sapphire.
  const point=(a,from,len,w)=>{
    const h=group(seat,dial(from,a,.03),[0,0,-a]);
    F.panel(h,gold,[[0,-.03],[w*.55,.02],[w,len*.3],[w*.6,len*.62],[0,len],[-w*.6,len*.62],[-w,len*.3],[-w*.55,.02]],w*.8,w*.6);
    if(mid)F.ring(h,light,[0,len*.08,0],w*.62,.011,[pi/2,0,0],n(18,10,6));
    return h;
  };
  for(const s of sides){
    const h=point(s*pi/2,.39,.43,.052);
    F.orb(h,light,[0,.44,0],.03,.03,.03,n(12,8,5));
  }
  const crown=point(0,.39,.27,.042),drop=point(pi,.39,.56,.062);
  if(mid){
    for(const s of sides)F.leaf(crown,gold,[s*.015,.0,-.01],.17,.028,-s*.62,-.01);
    for(const s of sides)F.leaf(drop,gold,[s*.02,.02,-.01],.2,.03,-s*.5,-.01);
  }
  F.orb(drop,lens,[0,.17,.04],.027,.062,.022,n(14,8,5));
  // Two open orbits, each with its planets.
  const orbit=(r,w,tilt,sweep,planets)=>{
    const h=group(seat,[0,0,.07],tilt,high);
    F.mesh(h,gold,new T.TorusGeometry(r,w,n(7,5,3),n(110,44,18),sweep));
    for(const [a,size] of planets){
      const p=[r*cos(a),r*sin(a),0];
      F.orb(h,light,p,size,size,size,n(14,8,5));
      if(mid)F.ring(h,brass,p,size*1.22,size*.2,[pi/2,a,0],n(16,8,6));
    }
    return h;
  };
  const near=orbit(.56,.0135,[.1,-.07,.5],tau,[[.7,.034],[3.5,.026]]);
  const far=orbit(.755,.0165,[-.08,.06,-.35],tau*.79,[[0,.042],[2.2,.05],[tau*.79,.036]]);
  return high&&((time,move,attack)=>{
    near.rotation.z=.5+.16*time+.5*attack;
    far.rotation.z=-.35-.1*time-.4*attack;
  });
}

// The sun he was born with: a worked disc, and tongues of flame that bend to his back.
function sun(chest,F){
  const {n,mid,high,range,gold,brass,light}=F;
  const seat=group(chest,[0,1.97,-.64],[-.05,pi,0]);
  const flame=(m,a,from,len,width,sway,rise,z)=>{
    const h=group(seat,dial(from,a,z),[0,0,-a]),rows=n(18,9,4);
    return F.strip(h,m,range(rows+1,(_,u)=>{
      const w=width*(.66+.5*sin(pi*Math.min(1,u*1.7)))*Math.max(.03,1-u**1.5);
      const x=sway*sin(u*5.6)*(.3+u)*(1-.3*u),d=-.11*len*u*u*2,k=rise*(1-.7*u);
      return [[-w,0],[-w*.52,k*.36],[0,k],[0,k],[w*.52,k*.36],[w,0],[w,0],[0,-.35*rise],[-w,0]].map(([q,e])=>[x+q,len*u,d+e]);
    }),true,true);
  };
  for(let i=0;i<16;i++){
    const a=i*tau/16,s=i%4<2?1:-1;
    if(i%2)flame(gold,a,.35,.34,.068,-s*.022,.05,.012);
    else flame(gold,a,.35,i%4?.47:.53,.082,s*.034,.062,.03);
    if(mid)flame(brass,a+tau/32,.34,.24,.05,s*.018,.036,-.012);
  }
  turned(F,seat,gold,[[.29,.03],[.3,.112],[.316,.134],[.338,.136],[.356,.118],[.362,.092],[.362,.092],[.384,.088],[.384,.088],
    [.392,.1],[.406,.092],[.412,.05],[.412,-.06],[.412,-.06],[.29,-.06],[.29,-.06]],n(84,36,14));
  F.orb(seat,gold,[0,0,.035],.302,.302,.11,n(40,18,9));
  const dome=r=>.037+.11*Math.sqrt(Math.max(0,1-(r/.302)**2));
  if(mid){
    for(let i=0;i<n(32,16,0);i++){
      const a=i*tau/n(32,16,0),far=i%2?.215:.265;
      F.thread(seat,i%2?brass:light,range(4,(_,u)=>dial(.135+(far-.135)*u,a+.05*sin(u*pi),dome(.135+(far-.135)*u)+.001)),.0052,n(6,3,2));
    }
    turned(F,seat,brass,[[.118,dome(.118)-.01],[.121,dome(.12)+.009],[.131,dome(.13)+.009],[.134,dome(.134)-.01]],n(40,20,10));
    for(let i=0;i<12;i++)F.leaf(seat,gold,dial(.022,i*tau/12,dome(.04)-.004),.092,.02,-i*tau/12,-.006);
    F.orb(seat,light,[0,0,dome(0)+.004],.027,.027,.016,n(14,8,5));
  }
  if(high)for(let i=0;i<48;i++)F.stud(seat,light,dial(.373,i*tau/48,.09),.0085);
}

// A tall quiver with the palm tree of his standard, twice in gold. Light runs round the lower plate.
function palms(chest,F){
  const {n,mid,high,range,gold,brass,light,iron}=F;
  const hide=stain(F,0x2c221d,.5,.47,iron),plate=stain(F,0x1f1916,.55,.42,iron),bronze=stain(F,0x594631,.84,.4,brass);
  const amber=F.mat(0xff7b1c,.08,.3,0xff7213,1.8),shaft=F.mat(0x1c1513,.3,.48),vane=F.mat(0xd8cfc2,.02,.66);
  const top=vec([-.62,2.7,-.84]),foot=vec([.4,.78,-.94]),y=top.clone().sub(foot).normalize(),z=vec([0,0,-1]),flat=.86;
  z.addScaledVector(y,-z.dot(y)).normalize();
  const q=group(chest,foot.toArray());
  q.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z));
  const tube=(m,rows,steps=n(40,18,9))=>F.shell(q,m,rows.map(([h,r])=>[h,r,r*flat]),steps);
  // A hoop is open in the middle: up its outside, down its inside.
  const hoop=(m,h0,h1,r0,r1,w)=>F.strip(q,m,[[h0,r0],[h0+.012,r0+.012],[h1-.012,r1+.012],[h1,r1],[h1,r1],[h1,r1-w],[h1,r1-w],[h0,r0-w],[h0,r0-w],[h0,r0]]
    .map(([h,r])=>range(n(48,22,10),j=>{const a=j*tau/n(48,22,10);return [r*sin(a),h,r*cos(a)*flat];})),true);
  tube(hide,[[.02,.2],[.04,.228],[.7,.262],[1.5,.298],[1.52,.28]]);
  tube(bronze,[[-.07,.1],[-.055,.17],[-.01,.222],[.1,.252],[.13,.25],[.14,.236]]);
  tube(bronze,[[1.38,.29],[1.4,.322],[1.44,.33],[1.9,.362],[1.94,.366],[1.95,.35]]);
  for(const [h,r] of [[1.42,.326],[1.92,.364]])hoop(gold,h-.028,h+.028,r,r+.004,.03);
  hoop(bronze,2.06,2.19,.352,.368,.03);
  for(const h of mid?[2.066,2.184]:[])hoop(gold,h-.014,h+.014,h<2.1?.358:.372,h<2.1?.36:.374,.02);
  for(let i=0;i<n(8,5,0);i++){
    const a=i*tau/n(8,5,1)+.3;
    F.rod(q,brass,[.338*sin(a),1.92,.338*cos(a)*flat],[.343*sin(a),2.09,.343*cos(a)*flat],.015,.015,6);
  }
  // A palm drawn on a wall of radius r: a ringed trunk and a crown of hanging fronds.
  const palm=(h0,tall,spread,r,lift,w)=>{
    const at=(x,h,d=0)=>r?[(r+d)*sin(x/r),h,(r+d)*cos(x/r)*flat+lift]:[x,h,lift+d];
    F.thread(q,gold,range(6,(_,u)=>at(.02*spread*sin(u*3),h0+tall*.62*u)),w*1.25,n(14,6,3));
    for(let i=-3;i<=3;i++){
      const s=Math.sign(i),k=Math.abs(i);
      F.thread(q,gold,range(6,(_,u)=>at(s*spread*(.16+.28*k)*u**.8,h0+tall*(.62+(.38-.05*k)*sin(pi*u*(.5+.14*k)))),.0),w*(1-.1*k),n(12,6,3));
      if(high&&k)for(let j=1;j<5;j++){
        const u=j/5,x=s*spread*(.16+.28*k)*u**.8,h=h0+tall*(.62+(.38-.05*k)*sin(pi*u*(.5+.14*k)));
        F.thread(q,gold,[at(x,h),at(x+s*.012,h-tall*.05),at(x+s*.016,h-tall*.1)],w*.55,3);
      }
    }
    if(high)for(let j=1;j<5;j++)F.orb(q,light,at(.02*spread*sin(j/5*3),h0+tall*.62*j/5),w*1.7,w*1.1,w*1.5,6);
    for(const s of mid?sides:[])F.thread(q,gold,range(5,(_,u)=>at(s*spread*.5*u,h0-tall*.02+tall*.05*sin(u*pi*1.5))),w*.8,n(8,4,2));
  };
  palm(1.5,.36,.19,.348,.012,.0085);
  // The lower plate stands off the tube. Its frame is a line of light.
  const frame=[[-.12,-.52],[.12,-.52],[.165,-.43],[.165,.34],[.1,.5],[-.1,.5],[-.165,.34],[-.165,-.43]];
  const slab=group(q,[0,.73,.232],[-.03,0,0]);
  F.panel(slab,plate,frame,.02,.07);
  const edge=k=>[...frame,frame[0]].map(([a,b])=>[a*k,b*(1-(1-k)*.35),.016]);
  const border=(m,k,w)=>{const p=edge(k);for(let i=1;i<p.length;i++)F.rod(slab,m,p[i-1],p[i],w,w,n(7,5,4));};
  border(amber,.84,.0125);
  if(mid)border(bronze,1,.018);
  const tree=q.children.length;
  palm(.42,.66,.2,0,.262,.0095);
  F.orb(q,brass,[0,.37,.262],.05,.05,.02,n(16,8,5));
  F.orb(q,amber,[0,.37,.276],.028,.028,.014,n(12,8,5));
  if(tree&&high)for(const [a,b] of [[-.12,-.46],[.12,-.46],[-.135,.3],[.135,.3]])F.stud(slab,light,[a,b,.02],.012);
  // A spare shaft case runs beside the tube, held by two buckles.
  F.rod(q,hide,[-.315,.06,-.03],[-.36,1.36,-.03],.055,.06,n(14,8,5));
  for(const h of [.3,.92]){
    hoop(bronze,h-.035,h+.035,.244+h*.03,.247+h*.03,.02);
    if(mid)box(F,group(q,[-.24-h*.03,h,.13],[0,-.8,0]),gold,.1,.1,.03,[0,0,0]);
    F.ring(q,brass,[-.325-h*.03,h,-.03],.062,.016,[pi/2,0,0],n(16,8,5));
  }
  // White feathers over dark shafts, each tied with a gold thread.
  const count=n(13,9,6);
  for(let i=0;i<count;i++){
    const a=i*2.4,r=.25*Math.sqrt((i+.35)/count),x=r*sin(a),d=r*cos(a)*flat,tall=.86+.17*sin(i*4.7)-.06*(d<0);
    const h=group(q,[x,1.9,d],[d*.34,0,-x*.34]);
    F.rod(h,shaft,[0,-.3,0],[0,tall,0],.0165,.0165,n(8,5,4));
    F.rod(h,iron,[0,tall,0],[0,tall+.075,0],.02,.013,n(8,5,4));
    for(const e of mid?[tall-.37,tall-.012]:[])F.rod(h,brass,[0,e-.018,0],[0,e+.018,0],.0215,.0215,n(8,5,4));
    for(let k=0;k<3;k++)F.panel(group(h,[0,tall-.34,0],[0,i*1.7+k*tau/3,0]),vane,
      [[.012,0],[.064,.052],[.078,.12],[.07,.25],[.04,.315],[.012,.3]],.006,.006);
  }
}

// A furnace on the spine feeds five launching tubes. Runes burn in the spearheads.
function spears(chest,F){
  const {n,mid,high,range,gold,brass,light,steel,energy}=F;
  const iron=stain(F,0x1e1a18,.6,.44,F.iron),bronze=stain(F,0x7a5230,.86,.38,brass),lacquer=stain(F,0x6b161b,.42,.34,F.blue);
  const amber=F.mat(0xff7414,.08,.28,0xff6a0c,1.9),ember=F.mat(0x8c1014,.55,.24,0x4a0305,.9);
  const pack=group(chest,[0,2.2,-.78],[0,pi,0]);
  const outline=(w,h,cut,top=1)=>[[-w+cut,-h],[w-cut,-h],[w,-h+cut],[w*top,h-cut],[w*top-cut,h],[-w*top+cut,h],[-w*top,h-cut],[-w,-h+cut]];
  const edging=(g,m,shape,z,w)=>{for(let i=0;i<shape.length;i++){const a=shape[i],b=shape[(i+1)%shape.length];F.rod(g,m,[a[0],a[1],z],[b[0],b[1],z],w,w,n(6,5,4));}};
  const block=(m,x,y,z,w,h,cut,rise,depth,top)=>{
    const g=group(pack,[x,y,z]),shape=outline(w,h,cut,top);
    F.panel(g,m,shape,rise,depth);
    if(mid)edging(g,bronze,shape,-.004,.011);
    return g;
  };
  // The lamp housing.
  block(iron,0,.0,-.02,.37,.47,.12,.03,.2,.82);
  block(lacquer,0,.02,.13,.3,.4,.11,.06,.15,.8);
  const lamp=group(pack,[0,.05,.17]),round=n(44,20,10);
  turned(F,lamp,iron,[[.118,0],[.122,.055],[.136,.068],[.166,.062],[.176,.04],[.176,-.04],[.118,-.04]],round);
  turned(F,lamp,brass,[[.168,.02],[.172,.05],[.186,.05],[.194,.03],[.194,-.03],[.168,-.03]],round);
  F.orb(lamp,amber,[0,0,.012],.12,.12,.045,n(24,12,6));
  if(mid){
    F.ring(lamp,bronze,[0,0,.05],.066,.0085,[0,0,0],n(30,14,8));
    for(let i=0;i<8;i++)F.rod(lamp,bronze,dial(.07,i*tau/8,.05),dial(.12,i*tau/8,.042),.0055,.0055,5);
    for(const x of [-.07,0,.07])F.rod(pack,x?steel:iron,[x,-.36,.175],[x,-.15,.185],.024,.024,n(10,6,4));
    for(const s of sides)box(F,pack,iron,.05,.34,.05,[s*.19,-.1,.19]);
  }
  // A yoke, and under it the grate of the fire.
  const yoke=group(pack,[0,-.53,.1]);
  F.panel(yoke,iron,[[-.38,-.09],[-.2,-.15],[.2,-.15],[.38,-.09],[.31,.09],[.17,.15],[-.17,.15],[-.31,.09]],.05,.2);
  if(mid)for(const s of sides){
    F.rod(yoke,bronze,[s*.3,-.02,-.04],[s*.3,-.02,.055],.05,.05,n(14,8,5));
    F.stud(yoke,light,[s*.3,-.02,.062],.02);
  }
  block(iron,0,-.97,-.03,.3,.4,.12,.03,.14,.9);
  block(lacquer,0,-.96,.08,.235,.36,.1,.045,.13,.9);
  box(F,pack,amber,.17,.44,.02,[0,-.95,.128]);
  for(const x of mid?[-.088,-.029,.029,.088]:[0])box(F,pack,iron,.018,.47,.03,[x,-.95,.137]);
  for(let i=0;i<n(8,4,2);i++)box(F,pack,iron,.19,.014,.026,[0,-1.16+i*.42/n(7,3,1),.136]);
  if(mid)edging(pack,gold,[[-.105,-1.19],[.105,-1.19],[.105,-.71],[-.105,-.71]],.142,.0095);
  // The spine follows the small of the back.
  for(const [y,z,w] of [[-1.47,-.19,.17],[-1.66,-.28,.15],[-1.83,-.3,.13]]){
    block(iron,0,y,z,w,.085,.04,.035,.14);
    box(F,pack,amber,w*.62,.03,.02,[0,y,z+.034]);
  }
  // Pistons brace the housing against the shoulder blades and the ribs.
  const piston=(a,b,w)=>{
    const p=t=>a.map((v,i)=>v+(b[i]-v)*t);
    F.rod(pack,steel,a,b,w*.55,w*.55,n(10,6,4));
    F.rod(pack,iron,p(.42),b,w,w,n(14,8,5));
    for(const t of mid?[.43,.72,.97]:[])F.rod(pack,bronze,p(t-.025),p(t+.025),w*1.22,w*1.22,n(14,8,5));
  };
  for(const s of sides){
    piston([s*.33,.22,.04],[s*.5,-.56,-.06],.042);
    if(mid)piston([s*.3,-.28,.04],[s*.66,-.2,-.1],.034);
    if(mid)piston([s*.25,-.78,.02],[s*.56,-1.1,-.16],.036);
  }
  const barb=[[0,.8],[.205,.13],[.225,-.05],[.095,.065],[.055,-.03],[-.055,-.03],[-.095,.065],[-.225,-.05],[-.205,.13]];
  const shafts=[];
  for(const [x,y,a,k] of [[0,.3,0,1],[-.37,.16,-.27,.94],[.37,.16,.27,.94],[-.66,-.03,-.45,.86],[.66,-.03,.45,.86]]){
    const g=group(pack,[x,y,x?-.03:.06],[-.05,0,-a]);
    g.scale.setScalar(k);
    F.rod(g,iron,[0,-.4,0],[0,.44,0],.09,.084,n(18,10,6));
    for(const h of mid?[-.36,-.02,.4]:[.4])F.rod(g,bronze,[0,h-.03,0],[0,h+.03,0],.1,.1,n(18,10,6));
    if(mid)for(const s of sides){
      F.rod(g,steel,[s*.118,-.24,0],[s*.118,.3,0],.019,.019,n(8,5,4));
      F.rod(g,iron,[s*.118,-.3,0],[s*.118,.06,0],.031,.031,n(8,5,4));
      F.rod(g,bronze,[s*.06,.28,0],[s*.13,.28,0],.02,.02,6);
    }
    // The spear slides in its tube when he looses a charge.
    const spear=group(g,[0,0,0],[0,0,0],high);
    shafts.push({spear,phase:x*3});
    F.rod(spear,gold,[0,.3,0],[0,.82,0],.066,.066,n(18,10,6));
    F.rod(spear,gold,[0,.8,0],[0,1.2,0],.05,.046,n(16,9,6));
    for(const h of mid?[.5,.66,.82,1.1]:[])F.ring(spear,h===.66?brass:light,[0,h,0],h>.9?.049:.067,.0125,[pi/2,0,0],n(20,10,6));
    if(high)for(let i=0;i<6;i++)F.rod(spear,brass,[.067*sin(i*tau/6),.52,.067*cos(i*tau/6)],[.067*sin(i*tau/6),.8,.067*cos(i*tau/6)],.0075,.0075,5);
    for(const turn of mid?[0,pi]:[0]){
      const head=group(spear,[0,1.17,0],[0,turn,0]);
      F.panel(head,gold,barb,.052,mid?.006:.05);
      if(mid)edging(head,brass,barb,.002,.0095);
      F.panel(group(head,[0,0,.03]),ember,[[0,.63],[.095,.17],[.05,.08],[-.05,.08],[-.095,.17]],.03,.01);
      if(mid)edging(group(head,[0,0,.032]),light,[[0,.63],[.095,.17],[.05,.08],[-.05,.08],[-.095,.17]],0,.0065);
      F.stud(head,energy,[0,.2,.066],.036).scale.set(.8,1.25,.6);
      if(mid)F.rod(head,energy,[0,.24,.06],[0,.5,.046],.0085,.002,5);
    }
  }
  return high&&((time,move,attack)=>{
    for(const {spear,phase} of shafts)spear.position.y=.012*sin(time*1.7+phase)+.16*attack;
  });
}

export const relics={P16:discus,P15:moon,K13:sun,K15:palms,K16:spears};
