import {group,pi,sin,cos} from './armor-forge.mjs';

// Stations are [height, center, half breadth, half thickness, offset].
// A monotone Hermite fit preserves the constrictions at a nock, a
// ricasso or a point. A regular Catmull-Rom fit can turn these inside out.
export function profile(rows){
  const slope=(a,b,j)=>((b[j]??0)-(a[j]??0))/(b[0]-a[0]);
  const gradients=rows.map((b,i)=>[1,2,3,4].map(j=>{
    const a=rows[i-1]??b,c=rows[i+1]??b;
    if(a===b||c===b)return slope(a,c,j);
    const l=slope(a,b,j),r=slope(b,c,j);
    return l*r>0?2*l*r/(l+r):0;
  }));
  return y=>{
    let i=0;
    while(i<rows.length-2&&y>rows[i+1][0])i++;
    const a=rows[i],b=rows[i+1],h=b[0]-a[0];
    const t=Math.min(1,Math.max(0,(y-a[0])/h));
    const sample=(j)=> (a[j]??0)+( (b[j]??0)-(a[j]??0))*t*t*(3-2*t)
      +h*t*(1-t)*((1-t)*gradients[i][j-1]-t*gradients[i+1][j-1]);
    return [sample(1),sample(2),sample(3),sample(4)];
  };
}

const chamfer=[[-1,.52],[-.945,.833],[-.777,.97],[0,1],[.777,.97],[.945,.833],[1,.52],
  [1,-.52],[.945,-.833],[.777,-.97],[0,-1],[-.777,-.97],[-.945,-.833],[-1,-.52]];
const tactical=[[-1,0],[0,1],[1,0],[0,-1]];
export function sweep(g,F,m,stations,steps,section=F.high?chamfer:F.mid?[[-1,0],[-.692,1],[.692,1],[1,0],[.692,-1],[-.692,-1]]:tactical){
  const at=profile(stations);
  const points=F.mid?F.range(steps+1,(_,t)=>stations[0][0]+(stations.at(-1)[0]-stations[0][0])*t):stations.map(s=>s[0]);
  const strip=F.strip(g,m,points.map(y=>{
    const [cx,w,h,cz]=at(y);
    return section.map(([x,z])=>[cx+x*w,y,cz+h*z]);
  }),true,true);
  if(F.high){
    strip.userData.course=section.length;
    strip.userData.rims=section.map(([x,z])=>Math.abs(x*z)>.65?231:126);
  }
  return at;
}

// The rolled ends key the collar to its haft. Suppress the inner
// support loops when the whole band is the width of a screen pixel.
export function ferrule(g,F,y,r,w,m=F.gold){
  if(!F.high)return F.rod(g,m,[0,y-w,0],[0,y+w,0],r,r*.93);
  F.shell(g,m,[[-1,.84],[-.87,.96],[-.72,1],[-.58,.98],[-.53,.932],
    [.56,.932],[.63,.99],[.76,1],[.91,.94],[1,.85]].map(([t,x])=>[y+w*t,r*x]),16);
  F.ring(g,F.light,[0,y-w*.73,0],r,.006,[pi/2,0,0],16);
}

export function binding(g,F,bottom,top,r,turns,m=F.brass){
  if(!F.high)return;
  const steps=turns*10;
  F.thread(g,m,F.range(steps+1,(_,u)=>{
    const a=turns*2*pi*u;
    return [r*sin(a),bottom+(top-bottom)*u,r*cos(a)];
  }),Math.min(r*.12,.015),steps);
}

export function faces(g,make){
  for(const s of [-1,1]){
    const h=group(g);
    h.scale.z=s;
    make(h);
  }
}
