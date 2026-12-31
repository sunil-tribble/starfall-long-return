import {group,pi,tau,cos,sin,sides} from './armor-forge.mjs';

// The two emblems are chased out of one sheet. Across the width of a
// petal the metal turns over at the edge, cups, then rises to a sharp vein.
// These are optical exposures along that section for the metalwork shader.
const fold=[[-1,-.22,46],[-1,.16,147],[-.94,.37,236],[-.8,.41,186],[-.74,.25,70],
  [-.61,.29,110],[-.16,.72,132],[-.05,.98,215],[0,1,241],[.05,.98,215],
  [.16,.72,132],[.61,.29,110],[.74,.25,70],[.8,.41,186],[.94,.37,236],[1,.16,147],[1,-.22,46]];

function repousse(parent,F,material,angle,samples,path){
  const leaf=group(parent,undefined,[0,0,angle]);
  const section=F.high?fold:[fold[1],fold[8],fold[15]];
  const mesh=F.strip(leaf,material,F.range(samples,(_,t)=>{
    const [x,y,z,w,h]=path(t);
    return section.map(([u,v])=>[x+u*w,y,z+v*h]);
  }));
  mesh.userData.course=section.length;
  mesh.userData.rims=section.map(p=>p[2]);
}

// Arjuna's lotus opens horizontally. A folded outer pair supports
// three spreading layers, with the upright teardrop pressed over them.
export function padma(parent,F){
  const {n,mid,high,gold}=F;
  const g=group(parent,[0,1.809,.703]);
  g.name='Padma';
  function petal(angle,length,width,bend,z){
    repousse(g,F,gold,angle,n(19,6,3),t=>{
      const bow=sin(pi*t);
      const reach=length*t;
      const w=width*(.011+bow**.78*(1.37-.79*t));
      return [bend*bow*(.69+.53*t),reach,z-.24*reach*reach+.026*bow,w,.01+.61*w];
    });
  }
  for(const s of sides){
    petal(s*.65,.434,.078,s*.046,.009);
    if(mid)petal(s*1.03,.399,.071,-s*.013,.003);
    petal(s*1.49,.387,.062,-s*.049,.011);
    if(mid)petal(s*2.18,.243,.053,-s*.017,.021);
  }
  petal(pi,.187,.061,0,.034);
  petal(0,.394,.116,0,.043);
  if(high)F.orb(g,F.light,[0,.004,.076],.027,.033,.011,12);
}

function die(g,F){
  const {light,gold,brass,thread,panel,orb}=F;
  // Radial cuts stop short of the rim and leave the centre smooth for
  // the brow, nose, lips and tilak. All relief stays within the bezel.
  for(let i=0;i<32;i++){
    const a=tau*i/32,t=group(g,undefined,[0,0,a]);
    const len=i%2?.189:.207;
    panel(t,i%2?gold:light,[[-.009,.116,.004],[0,len,0],[.009,.116,.004]],.006,.006);
    if(i%2===0)thread(t,brass,[[.011,.121,.003],[.019,.156,.005],[.019,.182,.004]],.0022,6);
  }
  orb(g,gold,[0,0,0],.098,.117,.022,28);
  for(const s of sides){
    const h=group(g);h.scale.x=s;
    thread(h,brass,[[.006,.022,.023],[.036,.039,.022],[.078,.032,.016]],.004,9);
    thread(h,light,[[.005,.03,.024],[.034,.046,.021],[.075,.039,.014]],.004,9);
    thread(h,brass,[[.017,.012,.023],[.041,.004,.022],[.067,.016,.019]],.004,9);
    thread(h,light,[[.02,.015,.023],[.043,.019,.022],[.062,.017,.017]],.004,9);
    thread(h,brass,[[0,-.055,.022],[.015,-.056,.02],[.037,-.051,.017]],.0036,8);
    thread(h,light,[[0,-.062,.019],[.02,-.061,.019],[.036,-.055,.016]],.0037,8);
    thread(h,light,[[.086,.009,.011],[.076,-.049,.011],[.048,-.084,.009],[0,-.104,.01]],.004,16);
  }
  panel(g,light,[[-.017,-.029,.022],[0,.035,.022],[.018,-.029,.022],[0,-.035,.021]],.014,.007);
  panel(g,brass,[[-.007,.079,.017],[0,.094,.014],[.007,.079,.017],[0,.055,.021]],.002,.007);
}

export function surya(parent,F,back=false){
  const {n,mid,high,brass,gold,light,armor}=F;
  const g=group(parent,[0,1.885,back?.657:.734]);
  g.name=back?'Surya backplate':'Surya';
  if(back)g.scale.setScalar(.9);
  const rays=n(16,16,12);
  for(let i=0;i<rays;i++){
    const long=i%2===0;
    const a=tau*i/rays;
    repousse(g,F,gold,a,n(20,6,3),t=>{
      const r=.208+(long?.416:.361)*t;
      const taper=sin(pi*(.294+.706*t))**.74;
      const wave=long?0:.023*sin(pi*t*2.57)*t;
      const w=.001+(.072-.052*t)*taper*(long?1:.84+.158*cos(10*t));
      // Follow the steeper curvature of the chest toward the armholes.
      const fall=(.165+.066*Math.abs(sin(a)))*t*t;
      return [wave,r,.03+.014*sin(t*pi)-fall,w,.014+.71*w];
    });
  }
  if(!mid){
    F.orb(g,gold,[0,0,.057],.274,.274,.065,10);
    return;
  }
  const count=n(72,24);
  function disk(m,profile,rims){
    const piece=F.strip(g,m,profile.map(([r,z])=>F.range(count,i=>{
      const a=tau*i/count;
      return [r*cos(a),r*sin(a),z];
    })),true);
    piece.userData.band=count;
    piece.userData.rims=rims;
  }
  disk(brass,[[.233,-.044],[.277,.035],[.276,.082],[.258,.094],[.209,.108]],[40,118,216,150,52]);
  disk(gold,[[.275,.065],[.27,.093],[.261,.103],[.247,.107],[.231,.106],[.225,.1],[.223,.082]],
    [62,171,241,145,229,173,51]);
  disk(armor,[[.231,.086],[.212,.093],[.126,.096],[.0001,.097]],[50,92,130,177]);
  if(high){
    F.ring(g,light,[0,0,.098],.259,.0045,undefined,64);
    F.ring(g,brass,[0,0,.091],.214,.004,undefined,64);
    F.ring(g,gold,[0,0,.09],.211,.004,undefined,64);
    die(group(g,[0,0,.096]),F);
  }
}
