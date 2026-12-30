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
    const jaw=relief(y-2.906+.23*z,.117);
    const shade=.628-.411*jaw-.203*relief(y-2.59,.083);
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
    if(F.type===13)return throat(neck,F.bulk);
  }
}

// Blend the upper neck into the head frame above the collar. Every row
// keeps its radius under twist, unlike linear blends of vertex positions.
// Keep rest data separately because the detail bake clones each geometry.
function throat(mesh,width){
  const T=globalThis.THREE;
  const turn=new T.Quaternion(),q=new T.Quaternion();
  const inv=new T.Quaternion(),p=new T.Vector3(),offset=p.clone();
  const {position,normal}=mesh.geometry.attributes;
  const rest=position.array.slice(),normals=normal.array.slice();
  const weights=new Float32Array(position.count);
  for(let i=0;i<weights.length;i++){
    const f=Math.max(0,Math.min(1,(position.getY(i)-2.668)/.444));
    weights[i]=f*f*(3-2*f);
  }
  mesh.userData.joint=true;
  return (head,chest,t,cast,m)=>{
    const {position,normal}=mesh.geometry.attributes;
    inv.copy(chest.quaternion).invert();
    turn.multiplyQuaternions(inv,head.quaternion);
    offset.copy(head.position).applyQuaternion(inv);
    offset.set(offset.x/width,offset.y-2.781,(offset.z-.154)/width);
    const stress=(m?.strain??0)*.014+(m?.exhale??0)*.009+.006*sin(t*2.29+cast);
    let last=-1;
    for(let i=0;i<weights.length;i++){
      const f=weights[i];
      if(f===0)continue;
      if(f!==last)q.identity().slerp(turn,.639*f);
      last=f;
      const k=i*3,base=.044;
      p.set(rest[k],rest[k+1]-2.934,rest[k+2]-base).applyQuaternion(q);
      p.addScaledVector(offset,f);
      const moving=stress*4*f*(1-f)*Math.max(0,p.z+.016);
      position.setXYZ(i,p.x,p.y+2.934,p.z+base+moving);
      p.fromArray(normals,k).applyQuaternion(q);
      normal.setXYZ(i,p.x,p.y,p.z);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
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
  const draw=F.archer&&F.id!=='K03'&&s<0;
  const wand=open?skin:armor;
  const lengths=draw?[.963,1.049,.952,.781]:[1,1.072,.991,.793];
  const spans=draw?[.191,.12,.097]:[.149,.156,.121];
  const exposed=draw&&(F.type===13||F.id==='P03');
  const nail=exposed?F.mat(F.solar?0xba7554:0xad7458,.017,.389):null;
  const x=[-.147,-.049,.051,.15];
  // Index finger above the shaft, middle and ring below. Keep a
  // channel for the nock and the first row of fletching under load.
  const y=draw?[.103,-.064,-.171,-.262]:[.16,.046,-.074,-.18];
  const tendons=[];
  if(open){
    orb(palm,dark,[0,-.023,.012],.216,.122,.245,17);
    for(const sign of sides)orb(palm,iron,[.094*sign,.007,.026],.14,.124,.172,10);
    const h=group(palm,[0,.129,.061],[-pi/2,0,0]);
    F.seal(h,[0,0,0],.116);
  }else{
    if(draw){
      orb(palm,dark,[.119,-.048,-.126],.172,.269,.156,18);
      // The padded heel of the glove rounds over the end of the cuff.
      orb(palm,F.leather,[.027,-.053,-.131],.146,.229,.121,18);
      orb(palm,F.leather,[-.064,.061,-.107],.084,.113,.119,15);
      F.thread(palm,dark,[[-.061,.077,.007],[-.036,.028,-.012],[-.057,-.061,-.033],[-.088,-.106,-.067]],.012,7);
      F.thread(palm,F.brass,[[-.007,-.181,-.041],[.061,-.144,-.008],[.101,-.096,-.004]],.006,7);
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
    const root=draw?[.171-.011*Math.abs(i-1),y[i],-.052-.008*i]:[.183-.013*Math.abs(i-1),y[i],.032];
    const a=group(palm,open?[x[i],.005,.137]:root,undefined,true);
    const length=lengths[i],radius=(draw?.057:.063)*length**.42;
    const b=group(a,[0,0,spans[0]*length],undefined,true);
    const c=group(b,[0,0,spans[1]*length],undefined,true);
    const nodes=[a,b,c];
    for(const [k,j] of nodes.entries()){
      const span=spans[k]*length;
      const tip=exposed&&k===2;
      const base=(tip||open&&k===2)?skin:draw?F.leather:dark;
      const r=radius*(1-k*.074);
      orb(j,base,[0,0,.004],r,r,r,9);
      if(tip){
        // An open glove leaves the fleshy pad free to feel the string.
        const finger=group(j,undefined,[pi/2,0,0]);
        F.shell(finger,skin,[[0,r,r],[span*.43,r*1.087,r*1.021],[span*.84,r,r*.94],
          [span+.017,r*.892,r*.794],[span+.033,r*.611,r*.566],[span+.041,r*.166,r*.293]],12);
        const cap=orb(j,nail,[r*.961,0,span*.776],.011,r*.793,span*.416,11);
        cap.rotation.y=-.156;
        ring(j,brass,[0,0,.008],r*1.011,.007,undefined,12);
        continue;
      }
      rod(j,base,[0,0,0],[0,0,span],r,r*.902,10);
      if(k<2||draw){
        const plate=group(j,[0,0,0],open?[pi/2,0,0]:[0,pi/2,0]);
        const forward=group(plate,undefined,[0,0,open?0:pi/2]);
        const d=r*.785;
        if(draw){
          const lip=.014,w=d*1.036;
          panel(forward,brass,[[-w,.009,d],[-w*.63,-.011,d],[w*.61,-.011,d],[w,.012,d],
            [w*.844,span-lip,d],[w*.62,span+.001,d],[-w*.62,span+.001,d],[-w*.842,span-lip,d]],.022,.028);
          panel(forward,armor,[[-d*.93,.015,d+.017],[0,.002,d+.017],[d*.91,.017,d+.017],
            [d*.751,span-.031,d+.01],[0,span-.006,d+.009],[-d*.751,span-.031,d+.01]],.016,.015);
          if(k===0){
            F.thread(forward,gold,[[0,.051,d+.033],[-.012,span*.661,d+.031],[0,span-.016,d+.018]],.005,6);
            for(const side of sides)rod(j,brass,[0,r*.949*side,.019],[0,r*.882*side,span-.012],.005,.004,5);
          }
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
        const spread=free*[1,.91,.764,.382][i];
        const hold=(1-free)*load;
        // First extend the last phalanx, then open the middle joint as
        // the index and ring finger fan away at different speeds.
        const slip=1-(1-spread)**2;
        const curl=(i===0?.026:i===1?-.022:0)*(1-spread);
        a.rotation.set(f*.107*spread+curl,-.441+.473*spread-.03*hold,0);
        b.rotation.set(.039*f*spread,-1.235+1.052*spread-.071*hold-(i===3?.169:0),0);
        c.rotation.y=-1.088+.993*slip-.102*hold;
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
  horn(thumb,draw?F.leather:dark,path,[.103,.086,.072,.06],14,8);
  rod(thumb,armor,path[1],path[2],.082,.071,9);
  orb(thumb,open||exposed?skin:gold,path[3],.056,.064,.061,9);
  if(exposed){
    rod(thumb,brass,path[2],[-.15,-.074,.213],.074,.071,12);
    orb(thumb,nail,[-.205,-.121,.291],.009,.036,.046,9).rotation.x=.51;
  }
  return (amount,load=0)=>{
    for(const move of tendons)move(amount,load);
    thumb.rotation.z=(open?.324:-.378)*amount;
    if(draw){
      thumb.rotation.x=.107*load-.439*amount;
      thumb.rotation.y=.066-.221*amount;
    }
  };
}
