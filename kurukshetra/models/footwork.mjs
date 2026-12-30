// Fore/aft reach of the ankle in raw head lengths. Both the skirmish
// odometer and the joints use this measurement, before any hull scaling.
function strideReach(id){
  if(id.endsWith('08'))return 1.822;
  if(id[1]==='0')return id[0]==='K'?1.944:1.814;
  return id.endsWith('14')||id.endsWith('19')?1.706:1.796;
}

// A marcher changes support feet at heel strike. A running champion or
// scout spends a brief interval airborne between supports.
function stance(id){
  if(id.endsWith('08'))return .347;
  return id[1]==='0'?.5:.395;
}
export function strideLength(id,scale){
  const type=+id.slice(1);
  if(type===2||type===3||type===5||type===8||(type>=13&&type!==17))return 2*strideReach(id)*scale/stance(id);
  return 0;
}

const {sin,cos,max}=Math;
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);

// In the boot's YXZ frame pitch follows the toe, including the turned-out
// rear foot of an archer. Keep the loaded end of the sole still in XZ.
// The welt projects beyond the sole and takes over at steeper angles.
function sole(a){
  return max(.314*cos(a)+(a>0?.781:-.405)*sin(a),.276*cos(a)+(a>0?.823:-.451)*sin(a));
}
function shift(a){
  return (a>0?.781:-.405)*(1-cos(a))+.314*sin(a);
}

export function roll(foot,angle){
  if(!angle)return;
  const r=foot.rotation,p=foot.position,a=r.x;
  const slip=shift(a+angle)-shift(a);
  p.y+=sole(a+angle)-sole(a);
  p.x+=slip*sin(r.y);
  p.z+=slip*cos(r.y);
  r.x+=angle;
}

// Infantry land at quarter-cycle and three quarters. The other leg
// is half a cycle ahead. The swing polynomial matches the support phase's
// velocity at both ends so the boot is already going backwards at contact.
export function footfall(F,s,foot,phase,move,x,z,yaw,clearance,pitch){
  const reach=strideReach(F.id)*(1-(1-move)**3);
  if(move){
    const f=phase/(2*Math.PI)+(s<0?.5:0);
    const t=2*(f-Math.floor(f))-1, contact=stance(F.id);
    const swing=Math.abs(t)>contact;
    const v=swing?(t-Math.sign(t))/(1-contact):-t/contact;
    const u=(v+1)*.5;
    const path=swing?v*(1+.5/contact*(1-v*v))-.081*(1-v*v)**2:v;
    z+=path*reach;
    if(swing){
      const arc=(1-v*v)**2;
      const flex=ease(u/.24)-ease((u-.24)/.28);
      pitch+=move*(.324+.242*flex-.499*ease((u-.24)/.57));
      clearance+=arc*move*((F.heavy?.347:.472)-.121*v);
      x+=s*move*arc*.093;
      yaw-=s*move*arc*.063;
    }else{
      pitch+=move*(.324*ease(1-u/.32)-.175*ease((u-.79)/.21));
    }
  }
  foot.position.set(x,.314+clearance,z);
  foot.rotation.set(0,yaw,0,'YXZ');
  roll(foot,pitch);
}
