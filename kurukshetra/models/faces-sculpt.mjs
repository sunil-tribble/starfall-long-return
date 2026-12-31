import { sections } from './faces-profiles.mjs';
import { cranium } from './faces-likeness.mjs';

// Hand-built half sections of the two archers. Distances are millimetres.
// Height, breadth from the midline, depths at the meridians below, nape.
// Depth zero passes through the canthi, positive toward the viewer.
// The other half reflects across the sagittal plane before expression.
const meridians=[0,.075,.15,.225,.3,.46,.61,.8,1,1.21,1.4,Math.PI/2,2,2.4,Math.PI];
const arjuna=[
  [.004,10,  1,  1,   1,  0,  0, -1, -2, -4, -6, -8,-10,-12,-22],
  [.023,25, 10, 10,   9,  9,  8,  6,  4,  1, -4,-12,-19,-24,-51],
  [.054,37, 15, 15,14.6, 14, 13, 11,  8,  2, -6,-18,-26,-33,-74],
  [.081,44, 16, 16,15.6, 15, 14, 11,  8,  2, -7,-20,-31,-39,-86],
  [.109,49, 14, 14,13.8, 13, 11, 10,  7,  1, -8,-20,-33,-44,-94],
  [.13, 52,13.5,13.5,13,12.5, 11,  9,  6,  1, -9,-21,-34,-45,-99],
  [.16, 55, 14, 14,13.8, 13, 11,  8,  5,  0,-10,-22,-35,-48,-106],
  [.19, 57, 15, 15,14.8, 14, 12,  8,  5,  0,-11,-24,-37,-50,-114],
  [.22, 59, 16, 16,15.2, 14, 12,  9,  6,  0,-11,-26,-40,-54,-121],
  [.25, 61,16.5,17,15.5, 14, 12,  9,  7,  0,-12,-27,-43,-58,-128],
  [.266,62, 18, 17,  16, 14, 11,  8,  7,  0,-12,-28,-44,-60,-132],
  [.276,63, 21, 18,  15, 14, 11,  8,  7,  1,-12,-28,-45,-61,-134],
  [.29, 64, 28, 24,  19, 17, 11,  8,  7,  1,-11,-28,-46,-62,-136],
  [.304,65,32, 30,  24, 19, 11,  8,  7,  2,-10,-27,-48,-64,-139],
  [.322,66,33, 31,  25, 17, 10,  8,7.5,2.4, -9,-27,-50,-66,-143],
  [.342,67,31.5,29, 22, 13,  9,  7,  8,  2, -9,-28,-52,-68,-147],
  [.375,69,27, 24,  16, 10,  7,  6,  7,  1,-10,-30,-55,-71,-154],
  [.406,71,22.5,19, 10,  5,  4,  4,  4, -1,-13,-32,-57,-74,-161],
  [.433,72, 19, 15,  6,  2,  1,  2,  1, -4,-15,-34,-59,-77,-165],
  [.465,72, 16, 13,  4, -1, -1,-.6, -3, -7,-16,-35,-61,-80,-169],
  [.49, 72, 15, 12,  5,  1,  0, -1, -4, -7,-16,-36,-61,-82,-172],
  [.519,72, 16, 15, 12,  9,  7,  5,  1, -6,-16,-36,-61,-83,-174],
  [.542,72,16.5,16,15, 13, 12, 10,  6, -3,-17,-37,-62,-83,-175],
  [.57, 73, 16,15.8,15, 14, 13, 10,  6, -4,-18,-38,-62,-83,-176],
  [.62, 73, 14,13.8,13, 12, 11,  8,  3, -9,-22,-40,-63,-83,-174],
  [.69, 73,  9,  9,  8,  7,  6,  2, -3,-14,-26,-44,-64,-82,-169],
];
const karna=[
  [.004,11,  1,  1,   1,  0,  0, -1, -2, -4, -6, -8,-10,-12,-22],
  [.023,27, 12, 12,11.6, 11, 10,  9,  7,  3, -3,-12,-19,-25,-53],
  [.054,39, 17, 17,16.7, 16, 15, 13, 10,  4, -4,-17,-26,-34,-75],
  [.081,46, 18, 18,17.6, 17, 16, 13,  9,  3, -5,-17,-29,-39,-86],
  [.109,51, 16, 16, 15, 14, 13, 11,  8,  2, -6,-18,-30,-42,-94],
  [.13, 54, 15.5,15,14, 13, 12, 10,  7,  2, -6,-18,-31,-44,-99],
  [.16, 57,15.5,16, 15, 14, 12,  9,  6,  1, -7,-19,-32,-47,-106],
  [.19, 59,16.5,17, 16, 15, 13,  9,  6,  0, -8,-21,-35,-49,-114],
  [.22, 61, 17,17.5,16, 15, 13, 10,  6,  0, -9,-23,-39,-53,-121],
  [.25, 62, 17, 18, 16, 14, 12,  9,  6,  0,-10,-25,-42,-57,-128],
  [.266,63, 18, 18, 16, 14, 11,  9,  7,  1,-10,-26,-44,-59,-132],
  [.276,64, 21, 19, 15, 14, 11,  9,  7,  1,-10,-27,-45,-60,-134],
  [.29, 65, 27, 24, 19, 17, 12,  9,  7,  2, -9,-27,-46,-61,-136],
  [.304,66,31, 29, 23, 20, 13,  9,  8,  3, -8,-26,-47,-63,-139],
  [.322,67,33, 31, 26, 20, 12,  9,  9,  4, -7,-26,-49,-65,-143],
  [.342,68,31, 28, 22, 15, 10,  9,  9,  4, -7,-27,-52,-67,-147],
  [.375,70,25, 22, 15,  9,  7,  7,  8,  3, -8,-29,-55,-70,-154],
  [.406,71,20, 17, 10,  5,  4,  5,  5,  0,-11,-31,-57,-74,-161],
  [.433,72,16, 13,  5,  1,  1,  2,  1, -3,-14,-34,-59,-77,-165],
  [.465,72,13, 10,  3, -1, -1,-.6, -3, -7,-16,-35,-61,-80,-169],
  [.49, 72,13, 10,  4,  1,  0, -1, -4, -7,-16,-36,-61,-82,-172],
  [.519,73,15, 14, 11,  9,  7,  5,  1, -5,-15,-36,-61,-83,-174],
  [.542,73,16, 16, 15, 14, 13, 11,  7, -2,-15,-37,-62,-83,-175],
  [.57, 73,15, 15, 14, 13, 12, 10,  6, -3,-17,-38,-62,-83,-176],
  [.62, 73,13, 13, 12, 11, 10,  7,  2, -9,-22,-40,-63,-83,-174],
  [.69, 73, 8,  8,  7,  6,  5,  2, -3,-14,-26,-44,-64,-82,-169],
];

// Close on a common skull cap under the groom. Both the temporal and
// occipital arcs meet the side rail at the same depth.
const vault=[
  [.75,72,0,-82,-164],[.806,69,-6,-81,-155],[.88,58,-21,-82,-143],
  [.94,42,-39,-82,-126],[.98,25,-60,-83,-108],[.994,14,-71,-83,-97],
  [.998,8,-76,-83,-91],[.9996,3,-80,-83,-86],[1,0,-83,-83,-83],
];
function expand(rows,scale){
  return rows.map(([y,r,...z])=>{
    const back=z.pop(),side=z.at(-1);
    for(const a of [2,2.4,Math.PI])z.push(side+(side-back)*Math.cos(a));
    return [y,r,...z];
  }).concat(vault.map(([y,r,front,side,back])=>[y,r*scale,...meridians.map(a=>
    side+Math.cos(a)*(a<=Math.PI/2?front-side:side-back))]));
}

// Interpolate across the profile and up the skull. Subdividing the
// nonuniform guide curves once keeps every accessory on the same skin.
function subdivide(knots,values,count,flat){
  const end=knots.length-1,slopes=[],factor=[];
  const step=i=>knots[i+1]-knots[i];
  const delta=i=>(values[i+1]-values[i])/step(i);
  for(let i=0;i<=end;i++){
    const a=i&&i<end?step(i):0,c=i&&i<end?step(i-1):0;
    const den=i===0||i===end?1:2*(a+c)-a*factor[i-1];
    const b=i===0?(flat?0:delta(0)):i===end?(flat?0:delta(end-1)):
      3*(a*delta(i-1)+c*delta(i))-a*slopes[i-1];
    factor.push(c/den);
    slopes.push(b/den);
  }
  for(let i=end-1;i>=0;i--)slopes[i]-=factor[i]*slopes[i+1];
  let j=0;
  return Float32Array.from({length:count+1},(_,i)=>{
    const p=knots[0]+(knots[end]-knots[0])*i/count;
    while(j<end-1&&p>knots[j+1])j++;
    const t=(p-knots[j])/step(j),d=values[j+1]-values[j];
    const m=slopes[j]*step(j),n=slopes[j+1]*step(j);
    return values[j]+t*(m+t*(3*d-2*m-n+t*(m+n-2*d)));
  });
}
const around=160,up=249;
function prepare(rows){
  const heights=rows.map(row=>row[0]);
  const depth=rows.map(row=>subdivide(meridians,row.slice(2),around,true));
  const width=subdivide(heights,rows.map(row=>row[1]),up,false);
  const columns=Array.from({length:around+1},(_,i)=>
    subdivide(heights,depth.map(row=>row[i]),up,false));
  // The nose has small, closely spaced guide sections. Tension those
  // splines less over the cheek so the rows cannot emboss its surface.
  const relaxed=(v,n)=>{
    const p=v.slice();
    for(let i=0;i<n;i++){
      let prev=p[0];
      for(let j=1;j<p.length-1;j++){
        const b=p[j];
        p[j]=.25*(prev+2*b+p[j+1]);
        prev=b;
      }
    }
    return p;
  };
  const radii=relaxed(width,32);
  const smooth=columns.map((col,i)=>relaxed(col,Math.min(84,4+i*i/6)));
  for(let j=0;j<up;j++){
    const line=relaxed(smooth.map(col=>col[j]),j<32?10:4);
    for(let i=0;i<=around;i++)smooth[i][j]=line[i];
    smooth[0][j]=.78*line[0]+.22*line[1];
  }
  return [radii,...smooth];
}
const profiles=new Map();
function along(p,j,u){
  const b=p[j],c=p[j+1];
  const a=j?p[j-1]:2*b-c,d=j+2<=up?p[j+2]:2*c-b;
  return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)));
}
export function sculpt(id){
  let p=profiles.get(id);
  if(!p){
    const scale=id==='P13'||id==='K13'?1:cranium(id)[1];
    const rows=id==='P13'?arjuna:id==='K13'?karna:sections(id,scale*72,meridians);
    p=prepare(expand(rows,scale));
    profiles.set(id,p);
  }
  return (angle,height)=>{
    const t=Math.min(around,Math.abs(angle)*around/Math.PI);
    const y=Math.min(up,Math.max(0,height*250-1));
    const i=Math.min(around-1,Math.floor(t)),j=Math.min(up-1,Math.floor(y)),v=t-i,u=y-j;
    const a=along(p[i||2],j,u),b=along(p[i+1],j,u),c=along(p[i+2],j,u);
    const d=along(p[i===around-1?around:i+3],j,u);
    const depth=b+.5*v*(c-a+v*(2*a-5*b+4*c-d+v*(3*(b-c)+d-a)));
    return [along(p[0],j,u)*Math.sin(angle)/232,(70+depth)/232];
  };
}
