import {group,sides,pi,sin,cos} from './armor-forge.mjs';

const relief=(value,width)=>Math.exp(-(value*value)/(width*width));

// Multiply the sculpted pigments by the pre-baked rim shadow. The indexed
// mesh is still tinted by the same complexion as the head when batched.
function tint(piece,f){
  const {position:p,color:c}=piece.geometry.attributes;
  for(let i=0;i<p.count;i++){
    const [r,g,b]=f(p.getX(i),p.getY(i),p.getZ(i));
    const ao=c.getX(i);
    c.setXYZ(i,r*ao,g*ao,b*ao);
  }
}

export function neckline(chest,F){
  const {n,high,mid,heavy,skinDetail:skin,brass,gold,light,lens,iron,ivory,shell,orb,thread,range}=F;
  if(!mid){
    shell(chest,skin,[[2.401,.582,.413],[2.584,.405,.341],[2.834,.245,.244,.021],[3.074,.235,.229,.047]]);
    return;
  }
  // The trapezius fans out toward the shoulder. The paired neck muscles
  // climb from either clavicle around the side of the neck to the ear.
  const width=heavy?1.078:1;
  const profile=[
    [2.418,.559,.409,-.048],[2.497,.481,.366,-.041],[2.536,.393,.326,-.034],
    [2.581,.352,.293,-.021],[2.631,.315,.272,-.014],[2.689,.277,.249,-.003],
    [2.728,.257,.239,.006],[2.767,.241,.227,.013],[2.805,.236,.22,.025],
    [2.836,.233,.218,.042],[2.878,.242,.218,.055],[2.942,.248,.222,.057],
    [3.018,.198,.189,.059],[3.129,.141,.147,.073],[3.209,.089,.091,.099],
  ];
  const neck=shell(chest,skin,high?profile:profile.filter((_,i)=>!(i%2)),n(42,17,7),([x,y,z],u,v)=>{
    const sweep=Math.acos(v)-(.378+(y-2.582)*3.736);
    const tendon=relief(sweep,.226)*relief(y-2.759,.192);
    const throat=relief(u,.267)*Math.max(0,v);
    const bulge=.031*tendon+.022*throat*relief(y-2.713,.057);
    return [(x+bulge*u)*width,y,z+bulge*v];
  });
  if(high)tint(neck,(x,y,z)=>{
    const shade=.639-.319*relief(y-2.865,.104)-.195*relief(y-2.55,.087);
    const fiber=.051*sin(x*64+z*28-y*13)+.03*sin(z*89-y*54);
    return [shade+fiber+.042,shade+fiber,shade+fiber-.013];
  });
  // A close-fitting torc follows the low point at the base of the throat.
  const loop=(a,dy=0,r=0)=>[width*(.313+r)*sin(a),2.726-.076*cos(a)+dy,(.299+r)*cos(a)-.009];
  thread(chest,gold,range(n(43,19,8),(_,u)=>loop(u*2*pi)),.038,n(48,24,8));
  if(high){
    thread(chest,brass,range(46,(_,u)=>loop(u*2*pi,-.048,.017)),.034,52);
    thread(chest,light,range(35,(_,u)=>loop((u-.5)*pi,.026,.006)),.008,36);
    for(let i=-8;i<=8;i++){
      const a=i*.169;
      const link=group(chest,loop(a,-.008,.043),[0,a,0]);
      const pearl=i%4===0;
      orb(link,pearl?iron:brass,[0,0,0],.034,.039,.02,7);
      orb(link,pearl?lens:ivory,[0,.006,.015],.023,.031,.017,7);
    }
  }
}

export function upperArm(g,s,F){
  const {n,mid,high,K,heavy,solar,skinDetail:skin,brass,gold,dark,lens,light,energy,ivory,
    shell,panel,orb,rod,thread,range}=F;
  // One continuous skin, from the tip of the elbow to the deltoid insertion.
  // Cross sections narrow between biceps and triceps, then roll over the
  // upper arm where the band compresses the underlying muscle.
  const profile=[
    [-1.344,.165,.179],[-1.297,.204,.207],[-1.229,.231,.249,.006],
    [-1.133,.244,.251,.016],[-1.04,.256,.269,.015],[-.961,.279,.297,.009],
    [-.883,.297,.311,-.007],[-.784,.316,.323,-.023],[-.698,.325,.331,-.031],
    [-.614,.326,.332,-.03],[-.532,.309,.324,-.025],[-.436,.31,.324,-.022],
    [-.367,.332,.347,-.016],[-.236,.358,.364,-.014],[-.129,.374,.365,-.004],
    [.013,.357,.344],[.181,.24,.254],
  ];
  const muscle=shell(g,skin,high?profile:profile.filter((_,i)=>!(i%2)),n(32,13,7),([x,y,z],u,v)=>{
    const side=u*s;
    const line=relief(y+.768,.241);
    const biceps=relief(side-.288-.434*(y+.77),.518)*Math.max(0,-v);
    const brachialis=relief(v+.284,.264)*Math.max(0,side);
    const triceps=relief(side-.288,.684)*Math.max(0,v);
    const ridge=.071*biceps*line+.038*brachialis*relief(y+.934,.25)+.046*triceps*relief(y+.68,.394);
    return [x+u*ridge,y,z+v*ridge];
  });
  if(high)tint(muscle,(x,y,z)=>{
    const angle=Math.atan2(x,z);
    const vein=relief(angle*s-1.214-.53*(y+.883),.071)*relief(y+.869,.238);
    const shade=.948-.325*relief(y+.537,.145)-.24*relief(y+1.33,.102)+.042*sin(angle*9+y*2.3);
    return [shade-.18*vein,shade-.077*vein-.014,shade-.055*vein-.032];
  });
  shell(g,gold,[[-.611,.359,.371,-.027],[-.582,.37,.396,-.022],[-.486,.368,.384,-.029],[-.437,.354,.36,-.028]]);
  if(!mid)return;
  shell(g,brass,[[-.632,.344,.367,-.022],[-.594,.372,.389,-.028]]);
  if(!high)return;
  const band=(a,u,r)=>[(.356+r)*sin(a),u,(.382+r)*cos(a)-.023];
  for(const y of [-.589,-.477])thread(g,light,range(32,(_,u)=>band(u*2*pi,y,.021)),.012,33);
  for(let i=0;i<12;i++){
    const a=i*pi/6;
    const link=group(g,band(a,-.531,.022),[0,a,0]);
    panel(link,i%3===0?dark:brass,[[0,-.057],[.084,0],[0,.062],[-.084,0]],.018,.018);
    if(i%3===0)orb(link,lens,[0,0,.014],.042,.043,.022,8);
    else rod(link,light,[-.036,0,.021],[.036,0,.021],.008);
  }
  const clasp=group(g,band(1.404*s,-.479,.023),[0,1.404*s,0]);
  panel(clasp,gold,[[0,-.232],[.127,-.028],[0,.121],[-.127,-.018]],.061);
  panel(clasp,solar?brass:K?dark:ivory,[[0,-.187,.027],[.091,-.022,.028],[0,.076,.032],[-.09,-.019,.024]],.052);
  orb(clasp,heavy?light:energy,[0,-.058,.074],.042,.064,.027,10);
  for(const d of sides)thread(clasp,gold,[[.089*d,0,.061],[.152*d,.044,0],[.211*d,.136,-.08]],.016);
}

// The four articulated fingers share one draw value, with independent lengths,
// abduction and curl per joint. A single open pose fits neither a bowstring nor
// a spell held in the hollow of a palm.
export function fingers(g,s,open,F){
  const {skin,armor,iron,brass,gold,light,dark,rod,panel,orb,ring,horn,stud}=F;
  const palm=group(g);
  palm.scale.x=s;
  const draw=F.hero&&F.archer&&s<0;
  const wand=open?skin:armor;
  const lengths=draw?[.986,1.048,.94,.721]:[1,1.072,.991,.793];
  const x=[-.147,-.049,.051,.15];
  // Index finger above the shaft, middle and ring below. Keep a
  // channel for the nock and the first row of fletching under load.
  const y=draw?[.103,-.081,-.185,-.259]:[.16,.046,-.074,-.18];
  const tendons=[];
  if(open){
    orb(palm,dark,[0,-.023,.012],.216,.122,.245,17);
    for(const sign of sides)orb(palm,iron,[.094*sign,.007,.026],.14,.124,.172,10);
    const h=group(palm,[0,.129,.061],[-pi/2,0,0]);
    F.seal(h,[0,0,0],.116);
  }else{
    if(draw){
      orb(palm,dark,[.119,-.048,-.126],.172,.269,.156,18);
      orb(palm,F.leather,[.197,-.063,-.027],.085,.219,.119,12);
      for(let i=0;i<4;i++){
        const tendon=group(palm,[.221,y[i]*.824,-.118],[0,pi/2,0]);
        const h=.051*lengths[i];
        panel(tendon,brass,[[-.141,0],[-.082,-h],[.092,-h*.59],[.149,0],[.092,h*.59],[-.082,h]],.041,.031);
        F.thread(tendon,gold,[[-.094,-.021,.028],[-.05,0,.039],[.099,.007,.023]],.007,6);
      }
    }else orb(palm,dark,[.082,-.017,-.072],.193,.25,.193,16);
    const back=group(palm,[.248,.009,-.058],[0,pi/2,0]);
    panel(back,armor,[[-.142,-.177],[-.091,-.23],[.154,-.18],[.219,.001],[.143,.168],[-.099,.209],[-.139,.149]],.049);
    panel(back,brass,[[-.086,-.154,.036],[.096,-.109,.034],[.158,-.028,.047],[.135,.083,.049],[-.076,.135,.033]],.032);
    for(const d of sides)stud(back,gold,[-.098,d*.154,.031],.021);
    F.leaf(back,armor,[.021,-.148,.062],.261,.065);
  }
  for(let i=0;i<4;i++){
    const a=group(palm,open?[x[i],.005,.137]:[.183-.013*Math.abs(i-1),y[i],draw?.013:.032],undefined,true);
    const length=lengths[i],radius=.063*length**.42;
    const b=group(a,[0,0,.149*length],undefined,true);
    const c=group(b,[0,0,.156*length],undefined,true);
    const nodes=[a,b,c];
    for(const [k,j] of nodes.entries()){
      const span=[.149,.156,.121][k]*length;
      const base=open&&k===2?skin:dark;
      const r=radius*(1-k*.074);
      orb(j,base,[0,0,.004],r,r,r,9);
      rod(j,base,[0,0,0],[0,0,span],r,r*.902,10);
      if(k<2||draw){
        const plate=group(j,[0,0,0],open?[pi/2,0,0]:[0,pi/2,0]);
        const forward=group(plate,undefined,[0,0,open?0:pi/2]);
        const d=r*.785;
        if(draw){
          const lip=.014,w=d*1.085;
          panel(forward,brass,[[-w,.009,d],[-w*.63,-.011,d],[w*.61,-.011,d],[w,.012,d],[w,span-lip,d],[w*.72,span+.009,d],[-w*.77,span+.009,d],[-w,span-lip,d]],.031,.033);
          panel(forward,armor,[[-d*.93,.015,d+.017],[0,.002,d+.017],[d*.91,.017,d+.017],[d*.89,span-.019,d+.017],[0,span,d+.017],[-d*.9,span-.017,d+.017]],.021,.014);
          if(k<2)F.thread(forward,F.solar?gold:F.steel,[[-d*.78,.03,d+.028],[0,.017,d+.034],[d*.72,.03,d+.028]],.004,6);
          if(k===2)orb(j,F.leather,[0,0,span],r*.908,r*.952,r*.938,9);
        }else panel(forward,open?iron:armor,[[-d,.012,d],[0,-.009,d],[d,.015,d],[d,span-.012,d],[0,span,d],[-d,span-.012,d]],.035,.033);
        rod(j,brass,[0,0,.011],[0,0,.039],r+.004,r+.002,8);
        stud(forward,gold,[0,.042,d+.031],.013);
      }else{
        orb(j,base,[0,0,span],r*.94,r*.94,r,8);
        if(open){
          const nail=orb(j,F.mat(0xae6952,.056,.421),[0,-r*.873,span-.012],r*.64,.014,.041,8);
          nail.rotation.x=-.213;
        }else{
          rod(j,wand,[0,0,.029],[0,0,span*.733],r+.003,r+.001,8);
        }
      }
    }
    if(i===0||i===2){
      ring(a,light,[0,0,.096],radius,.01,undefined,12);
      ring(a,gold,[0,0,.076],radius,.011,undefined,12);
    }
    tendons.push((amount,load)=>{
      const taper=amount*(1-.081*i),f=i-1.5;
      if(draw){
        // The string rolls off three finger pads. The little finger
        // stays curled, maintaining contact with the heel of the palm.
        const release=Math.max(0,Math.min(1,(amount-.097*i)/(1-.097*i)));
        const free=release*release*(3-2*release);
        const spread=free*(i===3?.274:1-.161*i);
        const hold=(1-free)*load;
        const curl=(i===0?.018:i===1?-.027:0)*(1-spread);
        a.rotation.set(f*.052*spread+curl,-.369+.308*spread-.044*hold,0);
        b.rotation.y=-1.296+.971*spread-.092*hold-(i===3?.122:0);
        c.rotation.y=-1.102+.693*spread-.072*hold;
      }else if(open){
        a.rotation.set(-.36+.556*taper,.058*f+.137*f*taper,0);
        b.rotation.x=-.666+.619*taper;
        c.rotation.x=-.691+.523*taper;
      }else{
        a.rotation.set(f*.157*taper,-.267+.276*taper,0);
        b.rotation.y=-1.115+.826*taper;
        c.rotation.y=-1.071+.789*taper;
      }
    });
  }
  const thumb=group(palm,open?[-.123,-.008,-.132]:[-.04,.162,-.189],undefined,true);
  const path=open?[[0,0,0],[-.138,.053,.134],[-.198,.22,.238],[-.146,.331,.227]]:
    [[0,0,0],[-.111,.019,.093],[-.152,-.062,.196],[-.122,-.126,.296]];
  horn(thumb,dark,path,[.103,.086,.072,.06],14,8);
  rod(thumb,armor,path[1],path[2],.082,.071,9);
  orb(thumb,open?skin:gold,path[3],.056,.064,.061,9);
  return (amount,load=0)=>{
    for(const move of tendons)move(amount,load);
    thumb.rotation.z=(open?.324:-.378)*amount;
    if(draw){
      thumb.rotation.x=.143*load-.337*amount;
      thumb.rotation.y=.101-.287*amount;
    }
  };
}
