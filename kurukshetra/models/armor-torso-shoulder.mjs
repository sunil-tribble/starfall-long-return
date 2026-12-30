import {group,pi,sin,cos,sides} from './armor-forge.mjs';
import {plate,border} from './armor-torso.mjs';

const {abs,exp}=Math;
const bump=x=>exp(-x*x);

// Shoulder patterns in joint space. The arch spans from the collar over
// the head of the humerus. Its lower courses follow the front and back
// of the deltoid independently, so neither edge is a latitude circle.
export function shoulder(h,s,F){
  const {id,type,hero,K,shade,device,n,solar,elder,heavy,high,mid,
    armor,accent,leather,brass,gold,light,steel,stud}=F;
  const g=group(h);g.scale.x=s;
  const arched=device==='lotus'||device==='wing'||device==='swan'||elder;
  const spade=id==='K02'||id==='K16'||device==='scorpion'||device==='fire';
  const wide=heavy||device==='bull'||device==='tiger';
  const flared=spade||id==='P02'||id==='P03'||device==='arrow'||device==='spokes';
  const round=id==='P05'||device==='dice'||device==='beads';
  const fork=type===3||device==='fire'||device==='scorpion'||device==='spokes';
  const rise=id==='P05'?.57:round?.714:wide?.591:spade?.637:arched?.573:solar?.429:.511;
  const reach=id==='P05'?.566:round?.72:spade?1.046:flared?.969:wide?.866:arched?.871:solar?.859:.772;
  const width=round?.734:wide?.769:shade?.572:.686;
  const arch=(u,v,d)=>{
    const a=(v-.5)*pi,k=abs(sin(a)),hh=cos(a),crown=sin(pi*u);
    const root=-.563+.227*k*k;
    const tip=reach*(1-.411*k**2.4);
    const x=root+(tip-root)*u;
    const peak=spade?.348:flared?.127:round?-.056:0;
    const outside=u**3,inside=(1-u)**3;
    const fall=archFall(u,round);
    const depth=width*(.826+.161*crown-.204*outside+.036*bump((u-.56)*7));
    const z=-(depth+d)*sin(a)*(1-.013*k**8);
    const cusp=spade?.158:fork?.079:.032;
    const y=rise*hh+peak*outside-.142*inside-.32*outside
      -.103*k*k-fall*k*k+.022*crown+d*hh-cusp*bump((u-.48)*6)*k**4;
    return [x+d*(u-.432)*1.37,y,z];
  };
  const base=(u,v,d)=>arch(.037+.886*u,.5+(v-.5)*1.183,d-.117);
  plate(g,F,leather,base,n(17,6,4),n(22,9,5),.137,.068);

  // The lower guard flares over the upper arm. A pointed armpit is cut
  // into both plies to keep the archer's string side clear on release.
  const cuff=mid?group(g,undefined,undefined,true):g;
  const slide=high?group(g,undefined,undefined,true):g;
  const lower=(u,v,d)=>{
    const a=(u-.5)*4.127, c=cos(a),z=sin(a),t=abs(z);
    const r=.893+.108*v+.054*sin(v*pi)-(mid?.133*v*v:0);
    const hem=wide?-.786:shade?-.561:-.681;
    const y=hem+.181*t-.117*bump((t-.457)*5)+.654*v-.148*c*v;
    const rad=(wide?.694:shade?.532:.628)*r+d;
    return [.046+c*(rad+.049),y,-z*rad];
  };
  plate(cuff,F,solar?brass:wide?armor:accent,lower,n(23,9,6),n(8,4,2),.126,.032);
  if(mid){
    border(cuff,F,gold,lower,n(37,13),.069,.021);
    const inset=(u,v,d)=>lower(.028+.944*u,.128+.682*v,d+.028+.023*sin(v*pi));
    plate(cuff,F,armor,inset,n(21,7),n(6,3),.058,.037);
    if(high){
      border(cuff,F,brass,inset,38,.051,.009);
      for(let j=0;j<9;j++){
        const t=.071+.107*j;
        stud(cuff,light,lower(t,.114,.017),.017);
      }
    }
  }

  // Close the outside of the arch over the deltoid. Stitch the top edge
  // to the turned rim, and tuck the bottom edge against the sliding cuff.
  const gusset=(u,v,d)=>{
    const a=4.127*(u-.5);
    const lo=lower(u,.412,-.044);
    const hi=arch(.919,.049+.902*u,-.039);
    const curve=sin(v*pi),flare=(wide?.131:.109)*curve+d;
    const x=lo[0]+v*(hi[0]-lo[0])+flare*cos(a);
    const y=lo[1]+v*(hi[1]-lo[1])+.051*curve;
    const z=lo[2]+v*(hi[2]-lo[2])-flare*sin(a);
    return [x,y,z];
  };
  plate(slide,F,F.iron,gusset,n(21,9,5),n(8,5,3),.069,.036);
  if(mid&&id!=='P05'){
    const cap=(u,v,d)=>{
      const notch=abs(2*u-1),crest=.068*(1-notch);
      const r=.506+(.77-.391*v)*(.5-u);
      return gusset(1-r,.062+.149*notch+v*(.815-.261*notch),d+.033+crest);
    };
    plate(slide,F,solar?brass:K?armor:accent,cap,n(17,7),n(9,4),.066,.041);
    if(solar){
      const wing=(u,v,d)=>{
        const notch=abs(2*u-1);
        return cap(.043+u*.914,.134+.273*notch+v*(.646-.298*notch),d+.024+.023*sin(pi*v));
      };
      plate(slide,F,armor,wing,n(15,6),n(7,3),.054,.041);
      if(high){
        border(slide,F,light,wing,21,.061,.009);
        border(slide,F,F.lens,(u,v,d)=>cap(.141+.718*u,.071+v*sin(pi*u),d+.012),21,.027,.007);
      }
    }
    border(slide,F,gold,cap,n(27,9),.071,.019);
    if(high){
      for(const sign of sides){
        const flange=(t,v,d)=>cap(sign===1?1-v:v,sign===1?t:1-t,d);
        border(slide,F,brass,flange,15,.049,.019);
        const rise=(t,v,d)=>cap(.5+sign*(.423*t-.03),.18+t*.36+v,d);
        border(slide,F,gold,rise,16,.045,.013);
      }
      const plateCentre=group(slide,cap(.504,.387,solar?.051:.008),[0,1.57,0]);
      F.seal(plateCentre,[0,0,0],.085);
    }
  }

  if(high){
    // A dark rolling rail shows between the chased arch and the cuff.
    // The collars slide under the cap, while their pins travel with the hem.
    for(const sign of sides){
      const track=t=>lower(.5+sign*(.348-.086*t),.043+.864*t,.031-.091*t*t);
      const path=F.range(11,(_,t)=>track(t));
      F.thread(cuff,F.iron,path,.055,14);
      for(const t of [.116,.51,.781]){
        F.rod(cuff,brass,track(t),track(t+.113),.063,.063,10);
        F.rod(cuff,gold,track(t+.023),track(t+.061),.066,.066,10);
      }
      const pin=group(cuff,track(.081),[0,sign<0?.157:pi-.157,0]);
      F.rod(pin,F.iron,[0,0,-.083],[0,0,.046],.102,.089,12);
      F.ring(pin,gold,[0,0,.044],.074,.014,undefined,16);
      F.rod(pin,steel,[0,0,.037],[0,0,.067],.054,.041,6);
      F.stud(pin,light,[0,0,.068],.021);
    }
  }
  const field=shade&&K||wide&&!K||id==='P16'||id==='P15'?accent:solar?gold:armor;
  plate(g,F,field,arch,n(22,11,7),n(36,13,7),.151,.021);
  if(high){
    const outside=(u,v,d)=>arch(1-v,u,d);
    const inside=(u,v,d)=>arch(v,1-u,d);
    border(g,F,gold,outside,41,.044,.021);
    border(g,F,brass,inside,41,.056,.021);
    border(g,F,solar?light:steel,(u,v,d)=>outside(u,v+.066,d),36,.014,.008);
    border(g,F,gold,(u,v,d)=>inside(u,v+.079,d),36,.012,.009);
  }

  // A broad raised ridge turns into a swept wing on the Kaurava plates.
  // The shape of the tip is independent of the depth of the front apron.
  const ridge=(u,v,d)=>{
    const a=abs(2*v-1),w=1-a;
    const keel=.061*(1-a)+.048*bump(a*6);
    const p=arch(.039+.904*u,.154+.692*v,.044+keel+d);
    p[0]+=u**4*w*(spade?.229:flared?.088:0);
    p[1]+=u**3*w*(spade?.204:flared?.076:0);
    return p;
  };
  const saddle=solar||wide||K&&!hero||arched||round?armor:accent;
  plate(g,F,saddle,ridge,n(19,7,5),n(25,9,5),.076,.024);
  if(mid){
    border(g,F,gold,(u,v,d)=>ridge(1-v,u,d),n(44,13),.061,.022);
    if(high){
      border(g,F,brass,(u,v,d)=>ridge(.038+.016*sin(pi*u)**2+v,1-u,d),43,.024,.011);
      for(let j=1;j<14;j++)stud(g,j%2?gold:light,ridge(.931,j/14,.011),.017);
    }
  }

  for(const sign of sides){
    if(high){
      // Alternating deep and shallow channels fan out from the collar.
      // The major leaf has a raised, inlaid spine on the crown. Side
      // motifs run tangent to the borders even on the horned cuirasses.
      const face=(u,v,d)=>sign===1?ridge(u,v,d):ridge(1-u,1-v,d);
      const flow=(t,v,d)=>{
        const w=sign===1?t:1-t;
        return face(.058+.847*t,.371-.286*w*w+v,d);
      };
      border(g,F,gold,flow,26,.019,.01);
      border(g,F,brass,(t,v,d)=>flow(t,v+.059,d),26,.009,.009);
      const fillet=(u,v,d)=>{
        const t=sign===1?u:1-u,leaf=sin(pi*(.01+.976*t));
        return flow(.059+.893*u,.018-(.099+.157*(1-v))*leaf,.016*leaf*sin(pi*v)+d);
      };
      plate(g,F,solar?brass:arched||wide?accent:gold,fillet,13,4,.022,.048);
      border(g,F,gold,fillet,21,.112,.013);
      border(g,F,brass,(t,v,d)=>fillet(1-t,1-v,d),21,.091,.012);
      const spine=(t,v,d)=>fillet(t,.549+.182*sin(pi*t)+v,d);
      border(g,F,light,spine,24,.052,.008);
    }
    const lip=(t,v,d)=>sign===1?arch(t,v,d):arch(1-t,1-v,d);
    if(high){
      border(g,F,brass,lip,31,.052,.023);
      border(g,F,gold,(t,v,d)=>lip(t,.053+v,d),31,.014,.013);
      const stripe=(t,v,d)=>lip(t,.081+v+.039*sin(pi*t),d);
      border(g,F,field===accent?gold:accent,stripe,33,.043,.013);
      for(let j=0;j<=8;j++)stud(g,light,stripe(.079+.105*j,.021,.016),.015);
    }
    if(!mid||round)continue;
    // A curled blade wrapping from the armhole over the shoulder.
    const blade=(u,v,d)=>{
      const t=sign===1?u:1-u;
      const b=sin(pi*t);
      const turn=.013+.055*t+.016*b;
      const flare=.127+.104*b-.024*t;
      const y=turn+flare*v;
      const p=arch(.164+.794*t,sign===1?y:1-y,.071+.032*b+.035*sin(pi*v)+d);
      p[0]+=t**3*(spade?.188:flared?.135:.048);
      p[1]+=(spade?.136:arched?.069:0)*t**3;
      return p;
    };
    const edge=sign===1?blade:(u,v,d)=>blade(1-u,v,d);
    // The v direction runs down the rear face. Reverse the meridian
    // for winding consistency there.
    plate(g,F,solar?gold:wide?accent:spade||shade?armor:arched?accent:armor,blade,n(19,6),n(9,4),.085,.041);
    border(g,F,gold,blade,n(31,11),.119,.014);
    if(!high)continue;
    border(g,F,brass,(t,v,d)=>blade(1-t,1-v,d),33,.064,.011);
    const cut=(u,v,d)=>{
      const width=sin(u*pi);
      const height=.44+.137*u;
      return blade(.086+.839*u,height+width*(v-.5)*.631,d+.007+.012*width);
    };
    const chased=(u,v,d)=>cut(.018+.964*u,v,d);
    plate(g,F,flared||wide?gold:steel,chased,20,5,.014,.041);
    for(let j=0;j<3;j++){
      const etch=(t,v,d)=>edge(.224+t*.464+j*.098,.331+.541*t-.138*j+v,d+.034);
      border(g,F,brass,etch,17,.031,.006);
    }
  }
  if(solar)corona(g,F,arch);
  if(mid&&(!hero&&id!=='P05'&&id!=='P08'||id==='P15'||id==='P16')){
    // Anchor the pins directly on the raised cap through a shoulder roll.
    const med=group(g,ridge(.456,.218,-.012),[-.768,.208,-.418]);
    F.lotus(med,[0,-.132,0],.276,gold,5);
    if(high)F.seal(med,[0,-.083,.052],.047);
  }
  if(!mid)return;
  cuff.name='Deltoid cuff';
  if(high)slide.name='Shoulder slide';
  const T=globalThis.THREE,inv=new T.Quaternion(),dir=new T.Vector3(),socket=dir.clone();
  // The projecting animal masks leave less travel beneath the jaw.
  const clearance=heavy?.459:.798;
  return (chest,upper,elbow)=>{
    // Solve in the mirrored cap frame. Only the humerus direction matters,
    // so the wrist and forearm can roll without twisting the shoulder.
    inv.multiplyQuaternions(h.parent.quaternion,h.quaternion).invert();
    dir.subVectors(elbow.position,upper.position).normalize().applyQuaternion(inv);
    socket.copy(upper.position).applyQuaternion(inv.copy(chest.quaternion).invert());
    const pull=Math.tanh(-socket.z*2.8);
    const lift=.5+.5*dir.y;
    const flare=(.493*s*dir.x+.159*lift)*clearance;
    cuff.rotation.set(-.475*dir.z*clearance,(.13*pull-.214*dir.z)*clearance,flare,'YXZ');
    cuff.position.set(.043*s*dir.x,.114*lift-.031,.096*dir.z-.068*pull).multiplyScalar(clearance);
    if(high){
      // Keep the open side of the socket covered at full extension.
      slide.quaternion.identity().slerp(cuff.quaternion,.472);
      slide.position.copy(cuff.position).multiplyScalar(.472);
    }
  };
}

// Press the rays into the slope of the shoulder. They wrap the pauldron
// from a riveted hub instead of projecting into the archer's sightline.
function corona(g,F,arch){
  const {gold,brass,light,high,mid,n}=F;
  const count=n(9,5,3);
  for(let i=0;i<count;i++){
    const a=(i/(count-1)-.5)*2.54;
    const length=i%2?.319:.399;
    const ray=(u,v,d)=>{
      const w=(u-.5)*(.011+.108*sin(pi*v)**.644);
      const t=.051+v*length;
      const x=.488+t*sin(a)+w*cos(a);
      const y=.067+.562*(t*cos(a)-w*sin(a));
      const rib=.052*(1-Math.abs(2*u-1))*sin(pi*v);
      return arch(x,y,.127+.021*(1-v)+rib+d);
    };
    plate(g,F,i%2?brass:gold,ray,n(6,4,3),n(11,5,3),.063,.052);
    if(high){
      const line=(t,v,d)=>ray(.421+v,.928-.776*t,d);
      border(g,F,i%2?gold:light,line,12,.158,.005);
    }
  }
  const hub=group(g,arch(.488,.066,.124),[-.166,.079,0]);
  F.orb(hub,brass,[0,0,0],.161,.143,.056,n(19,9,5));
  F.seal(hub,[0,0,.035],.116);
  if(mid)F.ring(hub,gold,[0,0,.034],.139,.013);
}

function archFall(t,round){
  return (round?.17:.116)*sin(pi*t)**2+.064*bump((.761-t)*6);
}

// Conch guard. The spiral is pressed into the entire face of the metal.
// Gold follows the recessed channel between whorls of the same shell.
export function conch(face,s,F){
  const {range,n,strip,mid,high,ivory,brass,gold,thread}=F;
  const g=group(face,[0,.018,.112],[-.216,0,0]);
  const point=(r,a,d=0)=>{
    const t=18*r-s*a;
    const roll=(1-cos(t))*(.034+.016*r)*sin(pi*r)**.44;
    const z=.901-.452*r*r+roll+d;
    return [r*.694*sin(a),r*.632*cos(a),z];
  };
  const count=n(43,15,8),loop=(r,d)=>range(count,i=>point(r,2*pi*i/count,d));
  const faceRows=range(n(28,10,5),(_,t)=>loop(.001+.999*t,0));
  faceRows.push(loop(.948,-.128),loop(.728,-.357));
  strip(g,ivory,faceRows,true);
  const path=range(n(94,32,12),(_,t)=>{
    const r=.009+.916*t;
    return point(r,s*18*r,.016);
  });
  thread(g,gold,path,mid?.022:.031,path.length);
  if(mid)strip(g,brass,[loop(.885,.002),loop(.913,.021),loop(.946,.019),loop(.951,0)],true);
  if(high){
    strip(g,gold,[loop(.913,.023),loop(.928,.027),loop(.948,.018)],true);
    for(let j=0;j<16;j++){
      const a=j*pi/8;
      F.stud(g,gold,point(.867,a,.009),.018);
    }
  }
}
