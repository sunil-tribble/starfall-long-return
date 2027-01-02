import {group,pi,sides,sin} from './armor-forge.mjs';
import {profile,faces,binding,sweep} from './armor-weapon-forge.mjs';

// Height, spine offset and half-width. The falchion flares to a horn at
// the spine and is cut back to an acute point. One fang is a crescent, the
// other a straight shard of crystal.
const steelwork={
  P02:[[0,0,.119],[.28,.006,.123],[1.381,-.022,.107],[2.287,-.101,.119],[2.973,-.248,.113],[3.298,-.377,.071],[3.488,-.51,.001]],
  K02:[[0,-.052,.342],[.24,-.074,.352],[.79,-.113,.376],[1.18,-.104,.402],[1.47,-.058,.437],[1.553,-.031,.459],[1.612,-.056,.431],[1.83,-.147,.316],[2.12,-.253,.153],[2.371,-.333,.001]],
  P08:[[0,0,.167],[.226,.018,.121],[.514,-.008,.106],[.853,-.127,.094],[1.184,-.338,.052],[1.39,-.523,.001]],
  K08:[[0,0,.117],[.212,-.08,.178],[.437,-.164,.209],[.583,-.219,.191],[1.153,-.434,.061],[1.39,-.523,.001]],
  P20:[[0,0,.154],[.538,-.025,.143],[1.921,-.058,.117],[2.698,-.207,.159],[3.161,-.36,.191],[3.391,-.51,.115],[3.581,-.667,.002]],
  P21:[[0,0,.123],[.68,.044,.112],[1.647,.083,.094],[2.2,.089,.112],[2.84,-.011,.149],[3.12,-.17,.119],[3.331,-.425,.002]],
  P23:[[0,0,.228],[.531,0,.224],[1.262,.019,.157],[2.288,-.026,.191],[3.034,-.117,.262],[3.36,-.136,.291],[3.672,-.149,.213],[3.94,-.239,.002]],
  K22:[[0,0,.201],[1.044,.052,.194],[2.207,.043,.178],[3.021,-.122,.182],[3.347,-.248,.216],[3.589,-.328,.278],[3.888,-.639,.002]],
  K24:[[0,0,.142],[.511,-.019,.159],[1.614,-.15,.125],[2.269,-.112,.164],[2.776,-.029,.217],[3.198,.172,.169],[3.581,.378,.002]],
};

const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// Heat creeps from the cutting edge into the steel in uneven tongues and
// takes the whole toe. Each recipe gives the glow and the pigment under it.
const tongue=t=>.5+.27*sin(t*31+1.3)+.16*sin(t*67+.4)+.09*sin(t*113);
const blend=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const forged={
  K02:{glow:2.35,metal:.86,rough:.43,section:[[-1,0],[-.94,.014],[-.84,.029],[-.69,.043],[-.5,.051],[-.26,.056],[.06,.058],[.42,.057],[.79,.054]],
    at(x,t){
      const k=1-smooth(-.99,-.5+.5*tongue(t)+.95*smooth(.5,1,t),x);
      return [k**1.3,blend([.19,.152,.135],[1,.11+.27*k**3,.01+.05*k**4],Math.min(1,2.1*k))];
    }},
  K08:{glow:1.55,metal:.12,rough:.13,flat:true,section:[[-1,0],[-.34,.15],[.27,.118],[1,0]],
    at(x,t){
      const k=.16+.52*smooth(.5,1,Math.abs(x))+.32*smooth(.55,1,t);
      return [k,[.34+.44*k,.035+.21*k**3,.62+.34*k]];
    }},
  P08:{glow:1.7,metal:.8,rough:.21,section:[[-1,0],[-.82,.021],[-.56,.046],[-.22,.063],[.16,.06],[.5,.056],[.74,.05]],
    at(x,t){
      const rim=1-smooth(-1,-.5,x),root=1-smooth(.34,.66,t);
      return [Math.max(rim*(.34+.66*t),.3*root),blend(blend([.66,.71,.75],[.012,.4,.6],root),[.2,.84,1],rim)];
    }},
};

function hilt(g,h,F,knife){
  const {hero,shade,id,high,mid,n,brass,gold,light,leather,armor}=F;
  const axe=id==='K02',pommel=hero?-.552:-.414;
  F.rod(g,leather,[0,pommel,0],[0,.331,0],.093,.089,n(14,7,4));
  if(!mid){
    F.rod(g,gold,[0,pommel-.109,0],[0,pommel+.052,0],.073,.144,4);
    F.panel(h,gold,[[-.328,.095],[0,-.169],[.328,.095],[0,.044]],.119,.112);
    return;
  }
  binding(g,F,pommel+.058,.237,.091,8,brass);
  F.shell(g,gold,[[-.162,.054],[-.131,.124],[-.077,.166],[-.01,.145],[.034,.112]].map(([y,r])=>[pommel+y,r]),axe?6:n(18,7));
  if(high){
    F.ring(g,light,[0,pommel-.072,0],.16,.01,[pi/2,0,0],16);
    F.orb(g,F.lens,[0,pommel-.153,0],.063,.044,.063,9);
  }
  if(axe){
    const bar=group(h,undefined,[0,0,-pi*.5]);
    sweep(bar,F,brass,[[-.489,0,.098,.157],[-.333,0,.104,.166],[-.302,0,.071,.118],
      [.203,0,.071,.118],[.234,0,.104,.166],[.391,0,.098,.157]],n(26,8));
    faces(bar,face=>{
      for(const y of [-.411,.312]){
        F.stud(face,light,[0,y,.163],.044);
        if(high)F.ring(face,gold,[0,y,.16],.067,.009,undefined,18);
      }
      if(high)for(const s of sides)F.thread(face,gold,[[s*.041,-.277,.116],[s*.052,-.05,.117],[s*.041,.178,.116]],.01,9);
    });
    return;
  }
  const width=shade?.223:knife?.321:hero?.499:.281;
  const flare=id==='P21'?.332:id==='K22'?.462:id==='K24'?.279:.141;
  for(const s of sides){
    const guard=group(h);guard.scale.x=s;
    F.horn(guard,gold,[[0,-.014,0],[width*.562,-.007,0],[width*.911,.048,0],
      [width,flare*.638,0],[width*.938,flare,0]],[.114,.099,.061,.038,.004],n(15,5),n(9,4));
    if(!high)continue;
    if(id==='P20'){
      for(let j=0;j<4;j++){
        const q=group(guard,[.161+j*.045,.043,0],[0,0,-1.177+.229*j]);
        sweep(q,F,F.ivory,[[0,0,.026,.042],[.173,.022,.071,.058],[.396,-.046,.003,.002]],8);
        faces(q,u=>F.thread(u,gold,[[0,.015,.048],[.018,.162,.059],[-.041,.368,.011]],.009,8));
      }
    }else if(id==='P23'||id==='K24'){
      for(let j=0;j<(knife?2:4);j++){
        const x=.103+.069*j;
        F.horn(guard,j%2?brass:armor,[[x,.01,0],[x+.064,.179,0],[x+.095,.257,0],[x-.03,.513-.052*j,0]],
          [.088,.077,.052,.002],13,7);
      }
    }else if(hero)F.horn(guard,armor,[[.098,.012,.021],[.298,.017,.031],[width,.184,.013],[width+.03,flare+.099,0]],
      [.093,.074,.049,.002],15,8);
  }
  if(hero&&!knife){
    F.horn(h,brass,[[.248,.017,0],[.394,-.176,.043],[.364,-.581,.046],[.129,-.921,0]],
      [.069,.054,.043,.023],n(22,7),n(8,5));
    if(high)F.thread(h,light,[[.264,.04,.064],[.394,-.164,.091],[.362,-.578,.082],[.132,-.92,.022]],.013,18);
  }
  faces(h,face=>{
    if(hero)F.seal(face,[0,-.008,.107],knife?.089:.119);
    else F.stud(face,armor,[0,0,.114],.052);
    if(high){
      F.leaf(face,gold,[0,.023,.063],shade?.249:hero?.483:.321,.073,0,-.012,true);
      for(const side of sides)F.stud(face,light,[side*.159,-.005,.094],.021);
    }
  });
}

// A lotus between two tendrils, drawn in gold on the flat of the falchion.
function engrave(face,F){
  const z=.071,line=(points,r)=>F.thread(face,F.gold,points.map(([x,y])=>[x,y,z]),r,points.length*2);
  const petal=(cx,cy,a,len,w)=>{
    const u=[Math.sin(a),Math.cos(a)],v=[u[1],-u[0]];
    const point=(s,l)=>[cx+u[0]*l*len+v[0]*s*w,cy+u[1]*l*len+v[1]*s*w];
    line([point(0,.1),point(.72,.36),point(.93,.58),point(.47,.84),point(0,1),point(-.47,.84),point(-.93,.58),point(-.72,.36),point(0,.1)],.0075);
    line([point(0,.24),point(.06,.5),point(0,.8)],.004);
  };
  const cx=-.19,cy=1.02;
  for(let i=-3;i<=3;i++)petal(cx,cy,pi/2+i*.43,.39-.027*Math.abs(i),.071);
  for(let i=-2;i<3;i++)petal(cx,cy,pi/2+(i+.5*(i<0?1:-1))*.46,.235,.05);
  for(const s of sides)for(let j=0;j<(s<0?2:1);j++){
    const y=cy+s*(.43+.27*j),r=.125-.03*j,x=-.11+.07*j;
    line(F.range(17,(_,u)=>{
      const a=s*(pi*.9-u*2.9*pi),k=r*(1-.78*u);
      return [x+k*Math.cos(a),y+k*Math.sin(a)];
    }),.0065);
    for(const q of [-.5,.3])petal(x+.06,y+s*.07,pi/2+q*s-.35*s,.16,.032);
  }
}

export function blade(g,F,knife=false){
  const {id,hero,mid,high,shade,n,steel,iron,brass,gold,light,energy,lens}=F;
  const axe=id==='K02',fire=id==='P23',hand=hero?.33:.31;
  const h=group(g,[0,hand,0],[0,hero?knife?.642:-.721:axe?-.065:-.59,0]);
  if(!hero)h.userData.rankBlade=true;
  hilt(g,h,F,knife);
  const edge=steelwork[id],height=edge.at(-1)[0],length=knife?1.39:height;
  const shape=profile(edge);
  const bright=F.mat(0xd6dce1,.934,.215);
  bright.userData.craft=steel.userData.craft;
  const steelField=F.mat(F.K?0x5e5755:0x8895a6,.86,.346);
  steelField.userData.craft=steel.userData.craft;
  const width=knife?.642:1;
  const at=(t,x,z)=>{
    const [center,r]=shape(t*height);
    const taper=Math.min(1,(1-t)*(axe?8:6.1)+.014);
    return [(center+x*r)*width,t*length,z*width*taper*(shade?.776:1)];
  };
  // Adjacent strips meet on the same stations but split their normals,
  // preserving the sharp boundary of the cutting bevel and recessed fuller.
  const steps=hero?n(70,15,9):n(34,8,6);
  const heat=forged[id],rows=edge.map(row=>row[0]/height);
  // A horn needs its own station. From afar only the outline counts.
  const stations=!mid?rows.filter((_,i)=>!axe||[0,2,5,9].includes(i))
    :heat?[...F.range(high?steps+1:4,(_,u)=>u),...rows].sort((a,b)=>a-b).filter((t,i,all)=>!i||t-all[i-1]>1e-3)
      :F.range(steps+1,(_,u)=>u);
  const field=hero?steelField:axe?steel:lens;
  const leading=axe||fire||id==='P02'?energy.clone():bright;
  if(leading!==bright){
    leading.color.set(axe||fire?0xff5718:0x16e7ff);
    leading.emissiveIntensity=4.2;
  }
  // Glow and pigment travel with every vertex of a forged blade.
  const hot=heat&&F.mat(0xffffff,heat.metal,heat.rough,0xffffff,heat.glow);
  if(hot)hot.userData.craft=(heat.flat?lens:steel).userData.craft;
  function temper(face,surface){
    const paint=section=>{
      const strip=surface(hot,section),values=stations.flatMap(t=>section.map(([x])=>heat.at(x,t)));
      strip.userData.heat=values.map(v=>v[0]);
      strip.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(values.flatMap(v=>v[1]),3));
    };
    const {section}=heat;
    if(heat.flat)for(let i=1;i<section.length;i++)paint([section[i-1],section[i]]);
    else{
      paint(high?section:section.filter((_,i)=>i%2===0));
      surface(axe?steel:bright,[section.at(-1),[1,0]]);
    }
    if(!high)return;
    const line=(m,r,x,from,to,z=.069)=>F.thread(face,m,F.range(25,(_,u)=>at(from+(to-from)*u,x,z)),r,48);
    if(axe){
      for(const [x,r] of [[-.43,.009],[-.37,.005]])line(gold,r,x,.055,.9,.062);
      for(const [x,r] of [[.66,.007],[.6,.004]])line(gold,r,x,.055,.62,.072);
      engrave(face,F);
    }else if(heat.flat){
      for(const [x,z] of section.slice(1,-1))line(light,.006,x,0,.985,z+.004);
      for(const s of sides)line(light,.007,s*.985,.02,.985,.006);
    }else for(const [x,w] of [[-.28,.075],[.33,-.075]])
      F.thread(face,gold,F.range(31,(_,u)=>at(.05+.5*u,x+w*sin(5*pi*u),.071)),.007,44);
  }
  faces(h,face=>{
    const surface=(m,section)=>{
      const strip=F.strip(face,m,stations.map(t=>section.map(([x,z])=>at(t,x,z))));
      strip.userData.course=section.length;
      strip.userData.rims=section.map(([x,z])=>z===0?255:Math.abs(x)<.132?210:132);
      return strip;
    };
    const grind=axe?-.523:-.663;
    if(heat&&mid)return temper(face,surface);
    // The forged falchion glows along its lip only. Keep that from afar.
    const lip=axe&&!mid?[-.91,.008]:[grind,.042];
    surface(leading,[[-1,0],lip]);
    if(!mid)surface(field,[lip,[0,.071],[1,0]]);
    else{
      surface(field,high?[[grind,.042],[-.332,.049],[-.188,.068],[0,.063],[.213,.041],[.51,.041],[.714,.057]]
        :[[grind,.042],[-.188,.068],[.714,.057]]);
      surface(bright,[[.714,.057],[1,0]]);
      if(hero||high){
        const wire=(m,r,x,z)=>{
          const points=F.range(n(34,12),(_,u)=>at(.046+.915*u,x,z));
          F.horn(face,m,points,[r,r,r*.84,r*.12],n(35,10),n(5,4));
        };
        wire(hero?gold:energy,.013,.477,.046);
        if(high)wire(fire?energy:light,.008,grind+.043,.047);
      }
    }
    if(!high)return;
    const count=hero&&!knife?10:4;
    for(let i=0;i<count;i++){
      const t=.111+.631*i/count;
      F.panel(face,i%2?brass:gold,[at(t,-.289,.064),at(t+.022,.012,.063),at(t+.049,.032,.062),at(t+.03,-.371,.057)],.006,.007);
    }
    if(hero)F.thread(face,iron,F.range(121,(_,u)=>at(.038+u*.791,.259+.121*sin(64*pi*u),.047)),.003,122);
  });
  return group(h,at(1,0,0));
}
