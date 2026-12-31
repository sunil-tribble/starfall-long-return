import {sin,cos,mix} from './armor-forge.mjs';

const {abs,min,exp}=Math;
const swell=x=>exp(-x*x);

// A plate is one continuous sheet with turned-under edges. Its position
// function takes intrinsic coordinates across and up the sheet, and the
// height above it. Chased borders use the same coordinates as the metal.
export function plate(g,F,material,at,cols,rows,thickness=.066,bevel=.024){
  const {range,strip,mid,high}=F;
  if(!mid)return strip(g,material,range(rows,(_,v)=>range(cols,(_,u)=>at(u,v,0))));
  function samples(n,b){
    const points=range(high?n:Math.max(2,n-2),(_,t)=>[b+(1-2*b)*t,0,1]);
    const edge=high?[[.002,-thickness,.28],[0,-thickness*.45,.54],[.12*b,-thickness*.19,.87],[.46*b,-.002,1.06]]:[[0,-thickness,.43]];
    return edge.concat(points,edge.map(([x,d,c])=>[1-x,d,c]).reverse());
  }
  const along=samples(cols,bevel),up=samples(rows,min(.13,bevel*cols/rows)),colors=[];
  // Stamp the closest edge into the same exposure byte as a turned
  // helmet. Both directions matter at the corners of the rolled sheet.
  const roll=high?[31,86,191,239,154]:[57,175];
  const exposure=new Uint8Array(up.length*along.length);
  const piece=strip(g,material,up.map(([v,y,b],j)=>along.map(([u,x,a],i)=>{
    const edge=min(i,j,along.length-1-i,up.length-1-j);
    exposure[j*along.length+i]=roll[edge]??114;
    const shade=min(a,b)*(1-.15*swell((1-v)*8));
    colors.push(shade,shade,shade);
    return at(u,v,min(x,y));
  })));
  piece.userData.band=1;
  piece.userData.rims=exposure;
  piece.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(colors,3));
  return piece;
}

// Profile of a flared strip of hammered gold on the original plate.
// The return and burnished high edge share vertices all the way around.
export function border(g,F,m,at,samples,w,d=.021){
  const profile=F.high?[[0,-.007],[.07,.4*d],[.21,.87*d],[.86,d],[.97,.72*d],[1,-.004]]:[[0,0],[.66,d],[1,0]];
  const strip=F.strip(g,m,profile.map(([v,z])=>F.range(samples,(_,u)=>at(u,v*w,z))));
  strip.userData.band=samples;
  strip.userData.rims=F.high?[54,187,230,161,215,72]:[75,188,84];
}

const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x);

// Cut the leather, plates and rails on a common last. Angles are measured
// around the ribs from the sternum, so a line can run continuously from
// the front to the back even as the waist tapers and the chest flattens.
export function rib(a,y,d=0){
  const s=sin(a),c=cos(a),w=abs(s),chest=smooth((y-.59)/1.48);
  const belt=swell((y-.026)/.31);
  const collar=smooth((y-2.03)/.61);
  const pec=swell((y-1.963)/.38)*swell((w-.44)/.41);
  const width=.667+.297*chest+.048*belt-.091*collar;
  const depth=.421+.136*chest+.029*belt-.118*collar+(c>0?.042*pec:.006);
  return [s*(width+d),y,c*(depth+d)*(1+.222*s*s)-.034*collar];
}

// Each column gives the meridian and lower and upper cuts. The crease
// follows those corners all the way around the ribcage.
export function sweep(profile,depth,fold=.026){
  return (u,v,d=0)=>{
    const k=u*(profile.length-1),i=min(profile.length-2,Math.floor(k));
    const [a,lo,hi]=mix(profile[i],profile[i+1],k-i);
    const camber=min(v*1.93,(1-v)*2.078);
    return rib(a,lo+v*(hi-lo),depth+d+fold*camber);
  };
}
