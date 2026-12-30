import {hairMaterial} from './faces-hair-light.mjs';
import {tau} from './faces-atelier.mjs';

const T=globalThis.THREE;
const {cos,sin,abs,max,min,PI}=Math;
const limit=x=>max(0,min(1,x));

// A curl has a shared central guide. Fair the inner control points before
// sampling the spline so a change in curl direction never makes a hard kink.
export function comb(path,tension=.21){
  const points=path.map(([x,y,z])=>new T.Vector3(x,y,z));
  return new T.CatmullRomCurve3(points.map((p,i)=>{
    if(!i||i===points.length-1)return p;
    return p.clone().lerp(points[i-1].clone().add(points[i+1]).multiplyScalar(.5),tension);
  }),false,'centripetal');
}

function sections(path,steps,scale){
  const curve=comb(path,.44),tangent=new T.Vector3(),p=new T.Vector3();
  const normal=new T.Vector3(),across=new T.Vector3();
  const result=[];
  for(let j=0;j<=steps;j++){
    const t=j/steps;
    curve.getPoint(t,p);
    curve.getTangent(t,tangent);
    if(!j){
      normal.set(p.x,p.y-.63,p.z+.116).normalize();
      if(abs(normal.dot(tangent))>.91)normal.set(0,0,1);
      if(abs(normal.dot(tangent))>.91)normal.set(0,1,0);
    }
    across.crossVectors(tangent,normal).normalize();
    normal.crossVectors(across,tangent).normalize();
    const u=t*(scale.length-1),i=Math.floor(u),r=scale[i]+((scale[i+1]??scale[i])-scale[i])*(u-i);
    result.push({x:p.x,y:p.y,z:p.z,across:across.clone(),normal:normal.clone(),r});
  }
  return result;
}

function layer(h,tone,points,angle,spread,depth,twist,flatten,full){
  const steps=points.length-1;
  const offset=h.rand(),invert=h.rand()<.5;
  const light=(full?.72:.83)+.24*h.rand();
  let a,b,swirl,margin,wave;
  h.grid(h.hair,tone,full?5:2,steps,(u,v,j,i)=>{
    const {x,y,z,across,normal,r}=points[i];
    if(!j) {
      const phase=v*PI*2;
      swirl=angle+twist*(v-.54)+.221*sin(phase+offset*tau);
      a=cos(swirl);b=sin(swirl);
      wave=.091*sin(phase*2.24+offset*tau)*sin(PI*v);
      margin=full?1:.58+.42*sin(PI*v);
    }
    const q=u*2-1;
    const du=full?cos(tau*u):q*spread;
    const dv=full?sin(tau*u):depth*margin-.34*q*q+wave;
    const dx=r*(a*du-b*dv),dy=flatten*r*(b*du+a*dv);
    const shade=light*(.58+.42*min(1,v*5))*(.94+.06*cos(offset*tau+v*9));
    const s=invert?1-u:u;
    // Negative U marks the sparse half of the atlas until all unmodified
    // solid meshes (cap and knot) have been packed next to it.
    const uv=full?.09+u*.71+.15*offset:-.022-.953*s;
    return [x+dx*across.x+dy*normal.x,y+dx*across.y+dy*normal.y,z+dx*across.z+dy*normal.z,shade,uv,.01+.979*v];
  },full,full);
}

// Mesh the dense inner volume only where it carries the silhouette. Around
// it grow two curved, offset fans whose tips thin out independently.
function lock(h,tone,path,scale,segments,flatten){
  const width=max(...scale);
  const thick=width>=.028;
  const steps=max(11,Math.ceil(segments*(thick?1.24:1.05)));
  const sectionsAt=sections(path,steps,scale);
  const turn=(h.rand()-.5)*1.51;
  const depth=.67+.27*flatten;
  if(thick)layer(h,tone,sectionsAt,.02,1,0,turn*.51,.83*depth,true);
  layer(h,tone,sectionsAt,.21*turn,thick?1.42:1.51,thick?.977:.478,turn,depth,false);
  if(width>.009)layer(h,tone,sectionsAt,(h.rand()<.5?1:-1)*1.41,1.24,thick?.86:.12,-turn,depth,false);
}

// All hair, including free strands and beard, stays in a single draw.
// Metal cuffs and other ornaments keep the standard solid sweep.
export function groom(h) {
  hairMaterial(h.hair);
  const sweep=h.sweep;
  h.sweep=(batch,tone,path,scale,segments,width,flatten=1,striated=false)=>{
    if(batch===h.hair&&striated)lock(h,tone,path,scale,segments,flatten);
    else sweep(batch,tone,path,scale,segments,width,flatten,striated);
  };
  return ()=>{
    h.sweep=sweep;
    const uv=h.hair.uv;
    for(let i=0;i<uv.length;i+=2) {
      const u=uv[i];
      uv[i]=u<0?.5-.5*u:.008+.484*limit(u);
    }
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
  for(let i=0;i<shaft.length;i+=3){
    const x=shaft[i],y=shaft[i+1],z=shaft[i+2];
    const scale=1/(Math.sqrt(x*x+y*y+z*z)||1);
    shaft[i]=x*scale;shaft[i+1]=y*scale;shaft[i+2]=z*scale;
  }
  return shaft;
}
