import {group,pi,sin,cos,sides} from './armor-forge.mjs';
import {plate,border} from './armor-torso-sheet.mjs';

// The guard opens towards the arm, with the two shorter leaves riding
// between the skin and the fixed crown. Mirror the entire fitting so the
// draw arm and the bow arm can use one pattern in their own joint frames.
export function archerPauldron(h,s,F){
  const {mid,high,n,solar,armor,gold,light,brass,iron,dark}=F;
  const g=group(h);g.scale.x=s;
  const cuff=mid?group(g,undefined,undefined,true):g;
  const slide=high?group(g,undefined,undefined,true):g;
  const arch=(u,v,d)=>{
    const a=(v-.5)*3.512,w=Math.abs(sin(a)),span=sin(pi*u);
    const x=-.68+.344*w*w+u*(1.161-.391*w*w);
    const sweep=.444+.021*span-.093*u**3-.123*(1-u)**3+d;
    const drop=.063*u**3+.011*(1-u)**2;
    return [x+(u-.5)*d,cos(a)*sweep-drop,-sin(a)*(.079+sweep+.086*u**3+.057*(1-u)**3)];
  };
  const lower=(u,v,d)=>{
    const a=(u-.5)*3.528;
    const r=.351+.036*v+.018*sin(pi*v)+d;
    const y=-.398+.532*v+.091*Math.abs(sin(a))-.024*cos(a*4);
    return [cos(a)*r,y,-sin(a)*(r+.017)];
  };
  const inner=(u,v,d)=>arch(.075+.829*u,.5+(v-.5)*(1.031+.062*sin(pi*u)),d-.057);
  plate(g,F,dark,inner,n(18,7,5),n(23,9,5),.072);
  plate(cuff,F,armor,lower,n(25,11,7),n(8,4,3),.059);
  if(mid){
    border(cuff,F,gold,lower,n(35,11),.089,.014);
    const lining=(u,v,d)=>lower(.046+.908*u,.022+.935*v,d-.035);
    plate(cuff,F,iron,lining,n(18,7),n(6,3),.053);
    if(high){
      // The tip of the second leaf covers the hinge without closing the
      // armhole, leaving space for the biceps to turn up towards the jaw.
      const skirt=(u,v,d)=>{
        const a=(u-.5)*3.714;
        const r=.397+.042*v-.091*v*v+d;
        const y=-.245+.466*v+.077*Math.abs(sin(a))-.054*Math.abs(sin(2*a));
        return [cos(a)*r,y,-sin(a)*(r+.012)];
      };
      plate(slide,F,iron,skirt,28,11,.068);
      const blade=(u,v,d)=>skirt(.016+.968*u,.044+.707*v,d+.023+.018*sin(v*pi));
      plate(slide,F,armor,blade,31,8,.058);
      border(slide,F,gold,blade,42,.119,.012);
      border(slide,F,brass,(u,v,d)=>blade(u,v+.146,d),42,.026,.008);
      border(cuff,F,solar?brass:iron,(u,v,d)=>lower(u,v+.139,d),32,.068,.009);
      for(const side of sides){
        const at=t=>lower(.5+.397*side,.041+.652*t,.011);
        F.rod(cuff,iron,at(.015),at(.981),.021,.026,12);
        for(const y of [.071,.319,.776])F.rod(cuff,brass,at(y),at(y+.081),.033,.033,12);
        F.orb(cuff,gold,at(.032),.029,.032,.024,10);
      }
    }
  }
  plate(g,F,armor,arch,n(27,9,7),n(32,14,9),.063);
  if(!mid)return;
  const rim=(u,v,d)=>arch(1-v,u,d);
  border(g,F,gold,rim,n(44,12),.083,.02);
  const ridge=(u,v,d)=>{
    const r=Math.abs(2*v-1);
    const sweep=.028*(1-r)+.009*sin(pi*u);
    return arch(.071+.824*u,.094+.814*v,d+sweep);
  };
  plate(g,F,armor,ridge,n(24,6),n(27,8),.04);
  if(high){
    border(g,F,light,(u,v,d)=>rim(u,.027+v,d+.02),45,.012,.006);
    border(g,F,brass,(u,v,d)=>rim(u,.094+v,d),42,.016,.014);
    border(g,F,gold,(u,v,d)=>arch(v,1-u,d),36,.053,.011);
    for(const sign of sides){
      const seam=(u,v,d)=>sign===1?arch(u,v,d):arch(1-u,1-v,d);
      border(g,F,gold,seam,29,.064,.021);
      border(g,F,light,(u,v,d)=>seam(u,.009+v,d+.021),29,.009,.006);
      // Carve opposed chevrons along the sloping gold on both faces.
      for(let i=0;i<12;i++){
        const t=.067+i*.067;
        F.thread(g,brass,[seam(t,.021,.022),seam(t+.043,.043,.022),seam(t+.061,.027,.022)],.005,5);
      }
      const bevel=(u,v,d)=>{
        const p=sign>0?u:1-u;
        const notch=.124+.077*sin(pi*p)-.092*p;
        const q=notch+v*(.018+.206*sin(pi*p));
        return seam(.094+.783*u,q,d+.041+.026*sin(pi*v));
      };
      plate(g,F,armor,bevel,21,9,.056);
      border(g,F,solar?gold:brass,bevel,26,.071,.009);
      border(g,F,gold,(u,v,d)=>bevel(1-u,1-v,d),26,.058,.009);
    }
  }
  return sleeve(h,s,cuff,high&&slide);
}

export function sleeve(h,s,cuff,slide,travel=1){
  cuff.name='Deltoid cuff';
  if(slide)slide.name='Shoulder slide';
  const T=globalThis.THREE,down=new T.Vector3(0,-1,0),axis=down.clone();
  const local=new T.Quaternion(),turn=new T.Quaternion();
  return (chest,upper,elbow)=>{
    // This smaller cap seats on the actual joint; the travel allowance
    // on the larger pauldrons would float it above the bow arm.
    h.position.copy(upper.position);
    // Turn the opening towards the elbow as it travels forward. A cap
    // fixed across the chest cuts through the upper arm at full draw.
    local.copy(chest.quaternion).invert();
    axis.subVectors(elbow.position,upper.position).normalize().applyQuaternion(local);
    const swing=Math.atan2(axis.z,s*axis.x+.079);
    const lift=.118+.998*Math.asin(Math.min(1,Math.max(0,axis.y)));
    h.quaternion.copy(chest.quaternion);
    h.rotateY(-s*swing*travel*Math.min(1,2.08*(1+axis.y)));
    h.rotateZ(s*lift);
    axis.applyQuaternion(local.multiply(h.quaternion).invert());
    axis.x*=s;
    turn.setFromUnitVectors(down,axis);
    cuff.quaternion.identity().slerp(turn,.986);
    cuff.position.copy(axis).multiplyScalar(.029);
    if(slide){
      slide.quaternion.identity().slerp(turn,.864);
      slide.position.copy(axis).multiplyScalar(.013);
    }
  };
}
