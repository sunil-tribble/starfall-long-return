import {group,pi,sides,sin} from './armor-forge.mjs';
import {profile,faces,binding,sweep} from './armor-weapon-forge.mjs';

// Height, spine offset and half-width. The short cleaver has a steep
// oblique toe. The fangs differ in both the curve and the grind.
const steelwork={
  P02:[[0,0,.119],[.28,.006,.123],[1.381,-.022,.107],[2.287,-.101,.119],[2.973,-.248,.113],[3.298,-.377,.071],[3.488,-.51,.001]],
  K02:[[0,0,.214],[.187,-.012,.242],[1.106,-.042,.252],[1.78,-.041,.262],[1.942,-.003,.313],[2.016,.023,.316],[2.371,-.208,.001]],
  P08:[[0,0,.167],[.226,.018,.121],[.514,-.008,.106],[.853,-.127,.094],[1.184,-.338,.052],[1.39,-.523,.001]],
  K08:[[0,0,.128],[.171,.004,.164],[.278,-.026,.163],[.583,-.157,.129],[1.153,-.414,.055],[1.39,-.523,.001]],
  P20:[[0,0,.154],[.538,-.025,.143],[1.921,-.058,.117],[2.698,-.207,.159],[3.161,-.36,.191],[3.391,-.51,.115],[3.581,-.667,.002]],
  P21:[[0,0,.123],[.68,.044,.112],[1.647,.083,.094],[2.2,.089,.112],[2.84,-.011,.149],[3.12,-.17,.119],[3.331,-.425,.002]],
  P23:[[0,0,.228],[.531,0,.224],[1.262,.019,.157],[2.288,-.026,.191],[3.034,-.117,.262],[3.36,-.136,.291],[3.672,-.149,.213],[3.94,-.239,.002]],
  K22:[[0,0,.201],[1.044,.052,.194],[2.207,.043,.178],[3.021,-.122,.182],[3.347,-.248,.216],[3.589,-.328,.278],[3.888,-.639,.002]],
  K24:[[0,0,.142],[.511,-.019,.159],[1.614,-.15,.125],[2.269,-.112,.164],[2.776,-.029,.217],[3.198,.172,.169],[3.581,.378,.002]],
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
    sweep(bar,F,brass,[[-.349,0,.076,.142],[-.248,0,.081,.152],[-.221,0,.056,.092],
      [.204,0,.057,.092],[.219,0,.084,.157],[.346,0,.084,.157]],n(18,6));
    faces(bar,face=>{
      for(const s of sides)F.stud(face,light,[0,.281*s,.154],.034);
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
  const stations=mid?F.range(steps+1,(_,u)=>u):edge.map(row=>row[0]/height);
  const field=hero?steelField:axe?iron:lens;
  const leading=axe||fire||id==='P02'?energy.clone():bright;
  if(leading!==bright){
    leading.color.set(axe||fire?0xff5718:0x16e7ff);
    leading.emissiveIntensity=4.2;
  }
  faces(h,face=>{
    const surface=(m,section)=>{
      const strip=F.strip(face,m,stations.map(t=>section.map(([x,z])=>at(t,x,z))));
      strip.userData.course=section.length;
      strip.userData.rims=section.map(([x,z])=>z===0?255:Math.abs(x)<.132?210:132);
    };
    const grind=axe?-.523:-.663;
    surface(leading,[[-1,0],[grind,.042]]);
    if(!mid)surface(field,[[grind,.042],[0,.071],[1,0]]);
    else{
      surface(field,high?[[grind,.042],[-.332,.049],[-.188,.068],[0,.063],[.213,.041],[.51,.041],[.714,.057]]
        :[[grind,.042],[-.188,.068],[.714,.057]]);
      surface(bright,[[.714,.057],[1,0]]);
      if(hero||high){
        const wire=(m,r,x,z)=>{
          const points=F.range(n(34,12),(_,u)=>at(.046+.915*u,x,z));
          F.horn(face,m,points,[r,r,r*.84,r*.12],n(35,10),n(5,4));
        };
        wire(axe?brass:hero?gold:energy,.013,.477,.046);
        if(high)wire(axe?gold:fire?energy:light,.008,grind+.043,.047);
      }
    }
    if(!high)return;
    if(axe){
      const flower=group(face,[-.034,1.121,.062],[0,0,.104]);
      F.lotus(flower,[0,0,.006],.305,brass,5);
      for(const s of sides){
        const trail=F.range(29,(_,u)=>at(.127+u*.649,.02+s*.199*sin(3*pi*u),.068));
        F.thread(face,gold,trail,.006,29);
        for(let i=0;i<4;i++)F.leaf(face,brass,trail[i*7+1],.171,.037,s*.377,.001);
      }
    }else{
      const count=hero&&!knife?10:4;
      for(let i=0;i<count;i++){
        const t=.111+.631*i/count;
        F.panel(face,i%2?brass:gold,[at(t,-.289,.064),at(t+.022,.012,.063),at(t+.049,.032,.062),at(t+.03,-.371,.057)],.006,.007);
      }
      if(hero)F.thread(face,iron,F.range(121,(_,u)=>at(.038+u*.791,.259+.121*sin(64*pi*u),.047)),.003,122);
    }
  });
  return group(h,at(1,0,0));
}
