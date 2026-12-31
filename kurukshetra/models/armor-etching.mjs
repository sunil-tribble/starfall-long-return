import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';

// Interlinked rings behind the opening between the pauldrons and gorget.
// Each row passes over the previous one. A single indexed surface carries
// all of the wire in a strip of mail to avoid a mesh per ring.
function mail(g,F,at,columns,rows,radius,material){
  const T=globalThis.THREE;
  const edges=8,tube=3,verts=columns*rows*edges*tube;
  const positions=new Float32Array(verts*3),colors=new Float32Array(verts*3),indices=[];
  let v=0;
  for(let row=0;row<rows;row++){
    const slope=(row%2===0?1:-1)*.71,tilt=sin(slope),fwd=cos(slope);
    for(let j=0;j<columns;j++){
      const start=v;
      const [x,y,z,yaw]=at((j+.5*(row%2))/columns,row);
      const c=cos(yaw),s=sin(yaw);
      for(let a=0;a<edges;a++){
        const A=tau*a/edges;
        for(let b=0;b<tube;b++){
          const B=tau*b/tube;
          const r=radius*(1+.237*cos(B));
          const dx=r*sin(A),dy=r*cos(A),dz=radius*.237*sin(B);
          const depth=dy*tilt+dz*fwd;
          positions[3*v]=x+dx*c+depth*s;
          positions[3*v+1]=y+dy*fwd-dz*tilt;
          positions[3*v+2]=z-dx*s+depth*c;
          const value=.48+.163*sin(j*49+row*17)+.22*cos(A)*fwd+.136*cos(B);
          colors[3*v]=value;
          colors[3*v+1]=value*.961;
          colors[3*v+2]=value*.912;
          const w=start+((a+1)%edges)*tube+b;
          const next=(b+1)%tube-b;
          indices.push(v,v+next,w,w,w+next,v+next);v++;
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  F.mesh(g,material,geo);
}

export function coatDetail(g,F){
  if(!F.high)return;
  const {hero,brass,gold,iron,steel,thread,range,orb,rod}=F;
  // Flexible side panels behind the lower edge of the breastplate.
  for(const s of sides){
    const side=group(g);side.scale.x=s;
    const at=(u,j)=>{
      const a=.943+u*1.267,y=.244+j*.102;
      return [(.749+.11*y)*sin(a),y,.532*cos(a),a];
    };
    // A dark gambeson behind the links keeps the open weave from
    // revealing daylight or pale steel through the side of the torso.
    F.strip(side,F.leather,range(8,(_,t)=>range(17,(_,u)=>{
      const y=.24+t*1.038,a=.921+u*1.3;
      const fold=.012*sin(t*24+u*1.47);
      return [(.723+.113*y+fold)*sin(a),y,(.515+fold)*cos(a)];
    })));
    mail(side,F,at,10,10,.068,hero?steel:iron);
    // The leather backing wraps around each rail. The tabs bridge the
    // flexible mail to the rigid breastplate at both ends of the opening.
    const cross=(u,y,d)=>{
      const a=.942+u*1.258;
      return [(.75+.122*y+d)*sin(a),y+.059*sin(pi*u),(.552+d)*cos(a)];
    };
    for(const y of [.314,1.139]){
      const strap=(r,w,material)=>F.strip(side,material,range(5,(_,v)=>range(19,(_,u)=>
        cross(u,y+w*(v-.5),r-.014*(2*v-1)**4))));
      strap(.038,.17,F.leather);
      strap(.053,.097,iron);
      thread(side,brass,range(21,(_,u)=>cross(u,y-.058,.043)),.009,20);
      for(const u of [.046,.122,.902,.972]){
        const at=cross(u,y,.057);
        orb(side,gold,at,.021,.023,.022,8);
      }
      const buckle=group(side,cross(.434,y,.054),[0,1.467,0]);
      thread(buckle,brass,[[-.093,-.076,0],[.078,-.076,0],[.107,-.056,0],[.107,.056,.013],
        [.079,.077,.017],[-.078,.077,.017],[-.092,.061,.013],[-.093,-.076,0]],.016,20);
      rod(buckle,gold,[-.097,0,.023],[.051,0,.026],.011,.014,8);
    }
    for(const a of [1.192,1.932]){
      const line=t=>[(.848+.154*t)*sin(a),1.099+.479*t,(.61+.041*t)*cos(a)];
      rod(side,iron,line(0),line(1),.042,.05,9);
      for(const t of [.145,.351,.774])rod(side,brass,line(t),line(t+.086),.051,.052,9);
    }
  }
}
