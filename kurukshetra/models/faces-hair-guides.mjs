import {hairMaterial} from './faces-hair-light.mjs';
import {tau} from './faces-atelier.mjs';

// Encode signed thickness in the unused U range. The two edges
// approach the same centerline at the tip. Keep their signs distinct.
export const edge=radius=>1.5+Math.sign(radius)*(.001+32*Math.abs(radius));

const T=globalThis.THREE;
const {cos,sin,abs,max,min,PI}=Math;
const limit=x=>max(0,min(1,x));

// Uniform cubic B-splines turn continuously through the knots. Reflect
// the end controls so the root stays planted and the full tip survives.
export function comb(path,steps){
  const last=path.length-1,points=path.map(([x,y,z])=>new T.Vector3(x,y,z));
  // Ease corners in the control polygon before transporting the frame.
  // A sharp change of tangent flips the inside of a thick lock back
  // through its centre. Preserve the attachment and exact free end.
  if(steps>=12){
    let previous=points[0];
    for(let i=1;i<last;i++){
      const p=points[i],next=points[i+1];
      points[i]=p.clone().multiplyScalar(.72).addScaledVector(previous,.14).addScaledVector(next,.14);
      previous=p;
    }
  }
  points.push(points[last].clone().multiplyScalar(2).sub(points[last-1]));
  points.unshift(points[0].clone().multiplyScalar(2).sub(points[1]));
  function sample(t,p,d){
    const u=t*last,i=min(last-1,Math.floor(u)),v=u-i,w=1-v;
    const a=points[i],b=points[i+1],c=points[i+2],e=points[i+3];
    if(p)p.copy(a).multiplyScalar(w*w*w).addScaledVector(b,4-6*v*v+3*v*v*v)
      .addScaledVector(c,4-6*w*w+3*w*w*w).addScaledVector(e,v*v*v).multiplyScalar(1/6);
    d.copy(a).multiplyScalar(-w*w).addScaledVector(b,3*v*v-4*v)
      .addScaledVector(c,4*w-3*w*w).addScaledVector(e,v*v).normalize();
  }
  // The error of a straight chord grows with both its length and
  // the turn it spans. Share rows between tight roots and long tips
  // using this estimate, retaining the path parameter for tapering.
  if(steps<12)return (t,p,d)=>{sample(t,p,d);return t;};
  const n=last*5,cost=[0],prev=new T.Vector3(),dir=new T.Vector3();
  const p=new T.Vector3(),q=new T.Vector3();
  let length=0;
  for(let j=1;j<=last;j++)length+=points[j].distanceTo(points[j+1]);
  const scale=n/max(.0001,length);
  sample(0,q,prev);
  for(let j=1;j<=n;j++){
    sample(j/n,p,dir);
    const arc=q.distanceTo(p)*scale,turn=prev.distanceTo(dir);
    cost.push(cost[j-1]+.051+.57*turn+Math.sqrt((turn+.021)*arc));
    prev.copy(dir);q.copy(p);
  }
  // Both mesh builders visit rows in root-to-tip order.
  let i=0;
  return (t,p,d)=>{
    const target=cost[n]*t;
    while(cost[i+1]<target)i++;
    const at=(i+(target-cost[i])/(cost[i+1]-cost[i]))/n;
    sample(at,p,d);
    return at;
  };
}

function sections(path,steps,scale){
  const curve=comb(path,steps),tangent=new T.Vector3(),p=new T.Vector3();
  const normal=new T.Vector3(),across=new T.Vector3();
  const result=[];
  for(let j=0;j<=steps;j++){
    const t=curve(j/steps,p,tangent);
    if(!j){
      normal.set(p.x,p.y-.63,p.z+.116).normalize();
      if(abs(normal.dot(tangent))>.91)normal.set(0,0,1);
      if(abs(normal.dot(tangent))>.91)normal.set(0,1,0);
    }
    across.crossVectors(tangent,normal).normalize();
    normal.crossVectors(across,tangent).normalize();
    const u=t*(scale.length-1),i=Math.floor(u),r=scale[i]+((scale[i+1]??scale[i])-scale[i])*(u-i);
    result.push({t,x:p.x,y:p.y,z:p.z,across:across.clone(),normal:normal.clone(),r});
  }
  return result;
}

// Interleaved curved sheets give each curl a dense core from which
// individual groups peel away along its full length.
// Torsion and offset are continuous in the transported section frame.
function layer(h,tone,points,angle,spread,depth,twist,flatten,phase,core=false){
  const rows=points.length-1;
  const offset=.5+.5*cos(phase*4.752);
  const light=(core?.57:.74)+.426*offset;
  const start=h.hair.position.length;
  let a,b,margin,acrossShift,shade,peel,split;
  h.grid(h.hair,tone,1,rows,(u,_,j,i)=>{
    const {x,y,z,across,normal,r,t:v}=points[i];
    if(!j) {
      const f=sin(PI*v),arc=tau*v;
      const swirl=angle+twist*(v-.54)+.196*sin(arc+phase)+.071*cos(arc*1.61-phase);
      a=cos(swirl);b=sin(swirl);
      const ripple=sin(arc*1.87+phase)+.416*sin(arc*3.36-phase);
      acrossShift=(core?.098:.343)*ripple*f;
      margin=depth*(.803+.241*f+.29*cos(arc*1.19+phase)+.173*sin(arc*2.02-phase));
      // Taper each layer around its own centre. Collapsing them onto
      // one vanishing point turns the airborne ends into spikes.
      peel=core?0:points.fray*v*v;
      split=.62*sin(arc*1.34+phase)+.29*cos(arc*2.17-phase);
      shade=light*(.61+.39*min(1,v*4.8))*(.916+.084*cos(phase+v*8));
    }
    const q=u*2-1;
    const envelope=(.916+.124*sin(10*v+phase)+.092*cos(17*v-phase))*(1-.27*v*v*offset);
    const du=r*(q*spread*envelope+acrossShift)+peel*split,dv=r*margin+peel*depth;
    const dx=a*du-b*dv,dy=flatten*(b*du+a*dv);
    const s=offset<.5?u:1-u;
    // Negative U goes to the perforated half of the atlas at bake time.
    const uv=core?-.091-.243*offset-.61*s:-.009-.107*offset-(.754+.113*sin(phase))*s;
    // Stagger the visible ends without shortening the shared
    // spline. A card and its crossing layer separate in the last bend.
    const travel=v*(.937+.063*offset)+.052*(1-offset)*(1-v)
      +.047*sin(v*8+phase)*sin(PI*v)**2;
    return [x+dx*across.x+dy*normal.x,y+dx*across.y+dy*normal.y,
      z+dx*across.z+dy*normal.z,shade,uv,travel];
  },false);
  // Fair the edges in the transported frame. At a bend the inside
  // edge is shorter and turns faster than the centreline. Smooth both
  // sides symmetrically and leave the exact root and terminal row fixed.
  const p=h.hair.position;
  for(let pass=0;pass<3;pass++)for(let k=start;k<start+6;k++){
    let previous=p[k];
    for(let i=k+6;i<p.length-6;i+=6){
      const current=p[i];
      p[i]=.5*current+.25*(previous+p[i+6]);
      previous=current;
    }
  }
  // All layers of one lock share its physical path and clock.
  // The atlas can slide along each sheet independently of the wind.
  h.streams.push([start,h.hair.position.length,phase,core?.16:.38+.69*offset,6,points]);
}

function lock(h,tone,path,scale,segments,flatten){
  const width=max(...scale),thick=width>=.028;
  // A crest is already a dense fan of overlapping lengths. Two outer
  // sheets per tuft are enough to separate the coloured horsehair tips.
  const crest=!!h.eyebrows;
  // Use the former cross-wise rows to resolve more of the silhouette
  // along each lock, particularly the rolling lengths over the temples.
  const steps=max(8,Math.ceil(segments*(crest?.76:thick?(segments>16?1.41:1.13):1.04)));
  const at=sections(path,steps,scale);
  const turn=(h.rand()-.5)*1.97,phase=h.rand()*tau;
  at.phase=phase;
  const end=at[steps];
  const fall=end.z>.15?.19*(.49-end.y):0;
  at.fray=(h.id==='P13'||h.id==='K13')?width*limit(max(-end.z-.46,abs(end.x)-.36,fall)*3.6):0;
  const spread=.93+.19*h.rand(),depth=.67+.27*flatten;
  if(thick){
    layer(h,tone,at,.1,1.09,0,turn*.38,depth,phase,true);
    const count=crest?2:3;
    for(let k=0;k<count;k++){
      layer(h,tone,at,k*tau/count+.37*turn,spread*(k%2?.795:.941),.752,turn,depth,phase+2.366*k);
    }
  }else{
    layer(h,tone,at,.12*turn,1.19,.32,turn,depth,phase);
    if(width>.006)layer(h,tone,at,1.49,.962,.061,-turn,depth,phase+1.77);
    if(width>.013)layer(h,tone,at,2.69,.68,.762,.67*turn,depth,phase+4.074);
  }
  return phase;
}

// White hair transmits more light than dark hair. Estimate how much
// of the sky each tuft sees from the local density of neighbouring
// guides, then bake it into the shared vertex colors once per groom.
function silverShade({position:p,color,uv}){
  const n=48,plane=n*n,cells=new Float32Array(plane*n);
  const axis=x=>min(n-2,max(0,x*17+24));
  for(let i=0;i<p.length;i+=3){
    const x=axis(p[i])|0,y=axis(p[i+1]-.28)|0,z=axis(p[i+2])|0;
    const u=uv[2*i/3];
    cells[x+n*y+plane*z]+=u>1?.09:u>.5?.69:1;
  }
  for(let i=0;i<p.length;i+=3){
    const x=axis(p[i]-.0294),y=axis(p[i+1]-.3094),z=axis(p[i+2]-.0294);
    const k=(x|0)+n*(y|0)+plane*(z|0);
    const u=x%1,v=y%1,w=z%1;
    const front=(cells[k]*(1-u)+cells[k+1]*u)*(1-v)
      +(cells[k+n]*(1-u)+cells[k+n+1]*u)*v;
    const back=(cells[k+plane]*(1-u)+cells[k+plane+1]*u)*(1-v)
      +(cells[k+plane+n]*(1-u)+cells[k+plane+n+1]*u)*v;
    const density=front*(1-w)+back*w;
    const light=.53+.55/(1+.049*density);
    color[i]*=light;color[i+1]*=light;color[i+2]*=light;
  }
}

// All hair, including free strands and beard, stays in a single draw.
// Metal cuffs and other ornaments keep the standard solid sweep.
export function groom(h) {
  hairMaterial(h.hair,!!h.surface);
  h.streams=[];
  const sweep=h.sweep;
  h.sweep=(batch,tone,path,scale,segments,width,flatten=1,striated=false)=>{
    if(batch===h.hair&&striated)return lock(h,tone,path,scale,segments,flatten);
    sweep(batch,tone,path,scale,segments,width,flatten,striated);
  };
  return ()=>{
    h.sweep=sweep;
    const {uv,index}=h.hair;
    // Draw the dense inner volume before card edges and wisps. This
    // keeps the background showing through a hair tip local to its lock.
    if(!h.soldier){
      const order=[];
      let k=0;
      for(let pass=0;pass<3;pass++)for(let i=0;i<index.length;i+=3){
        const u=uv[2*index[i]];
        if(pass!==(u>1?2:u<0?1:0))continue;
        order[k++]=index[i];
        order[k++]=index[i+1];
        order[k++]=index[i+2];
      }
      h.hair.index=order;
    }
    for(let i=0;i<uv.length;i+=2) {
      const u=uv[i];
      if(u>1)continue;
      uv[i]=u<0?.5-.5*u:.008+.484*limit(u);
    }
    if(h.id==='K15'||h.id==='K18')silverShade(h.hair);
  };
}

// Accumulate the derivative along V over each vertex's adjoining faces.
// Per-fragment derivatives alone leave hard highlight bands between rings.
export function growth({position:p,index:ix,uv}) {
  const shaft=new Float32Array(p.length);
  for(let i=0;i<ix.length;i+=3){
    const a=ix[i],b=ix[i+1],c=ix[i+2];
    const u=uv[b*2]-uv[a*2],v=uv[c*2]-uv[a*2];
    const det=u*(uv[c*2+1]-uv[a*2+1])-v*(uv[b*2+1]-uv[a*2+1]);
    if(!det)continue;
    for(let d=0;d<3;d++){
      const m=3*a+d,n=3*b+d,k=3*c+d;
      const value=((p[k]-p[m])*u-(p[n]-p[m])*v)*Math.sign(det);
      shaft[m]+=value;
      shaft[n]+=value;
      shaft[k]+=value;
    }
  }
  function orient(i,span){
    const x=shaft[i],y=shaft[i+1],z=shaft[i+2];
    const scale=span/(Math.sqrt(x*x+y*y+z*z)||1);
    shaft[i]=x*scale;shaft[i+1]=y*scale;shaft[i+2]=z*scale;
  }
  // The two vertices of a card row share its actual span. Encode it
  // in the tangent length so the material can undo the triangle seam
  // in the interpolated grain when a lock tapers or turns.
  let lane=0;
  for(let i=0;i<shaft.length;i+=3){
    const u=uv[i/3*2];
    if(u>1){
      // A single shaft has no sheet width. Give each new root a
      // different lane in the dense atlas and retain it through the tip.
      if(uv[i/3*2+1]===0)lane=(lane+.381966)%1;
      const grain=.045+.41*lane;
      orient(i,grain);
      i+=3;
      orient(i,grain);
    }else if(u>.5){
      const span=max(.0001,Math.hypot(p[i+3]-p[i],p[i+4]-p[i+1],p[i+5]-p[i+2]));
      orient(i,span);
      i+=3;
      orient(i,span);
    }else orient(i,1);
  }
  return shaft;
}
