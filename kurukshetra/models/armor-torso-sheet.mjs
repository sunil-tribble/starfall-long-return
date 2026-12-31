const {min,exp}=Math;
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
  const piece=strip(g,material,up.map(([v,y,b])=>along.map(([u,x,a])=>{
    const shade=min(a,b)*(1-.15*swell((1-v)*8));
    colors.push(shade,shade,shade);
    return at(u,v,min(x,y));
  })));
  piece.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(colors,3));
  return piece;
}

// Profile of a flared strip of hammered gold on the original plate.
// The return and burnished high edge share vertices all the way around.
export function border(g,F,m,at,samples,w,d=.021){
  const profile=F.high?[[0,-.007],[.07,.4*d],[.21,.87*d],[.86,d],[.97,.72*d],[1,-.004]]:[[0,0],[.66,d],[1,0]];
  F.strip(g,m,profile.map(([v,z])=>F.range(samples,(_,u)=>at(u,v*w,z))));
}
