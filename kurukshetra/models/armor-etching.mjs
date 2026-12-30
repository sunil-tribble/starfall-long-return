import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';

// Interlinked rings behind the opening between the pauldrons and gorget.
// Each row passes over the previous one. A single indexed surface carries
// all of the wire in a strip of mail to avoid a mesh per ring.
function mail(g,F,at,columns,rows,radius,material){
  const T=globalThis.THREE;
  const edges=9,tube=4,verts=columns*rows*edges*tube;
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

// A narrow chased leaf frieze follows the curve of each rolled plate.
// Coordinates are stored in the local plane of the metal, so a rotating
// wrist doesn't shimmer or slide under the engraved lines.
function scroll(g,F,path,count,span,material){
  const {thread,stud,range}=F;
  for(const side of sides){
    const line=range(count*12+1,(_,u)=>path(u,side*span*(.533-.466*cos(tau*u*count))));
    thread(g,material,line,.006,line.length);
  }
  for(let i=0;i<count;i++){
    const p=path((i+.5)/count,0);
    stud(g,F.light,p,.013);
  }
}

export function coatDetail(g,F){
  if(!F.high)return;
  const {device,solar,hero,type,gold,brass,light,ivory,accent,iron,steel,
    thread,horn,range,leaf,stud,orb,rod,ring}=F;
  const main=type===13;
  // Flexible side panels behind the lower edge of the breastplate.
  for(const s of sides){
    const side=group(g);side.scale.x=s;
    const at=(u,j)=>{
      const a=.763+u*1.651,y=.29+j*.074;
      return [(.741+.127*y)*sin(a),y,.538*cos(a),a];
    };
    // A dark gambeson behind the links keeps the open weave from
    // revealing daylight or pale steel through the side of the torso.
    F.strip(side,F.leather,range(8,(_,t)=>range(17,(_,u)=>{
      const y=.24+t*(main?1.113:.964),a=.834+u*1.487;
      const fold=.012*sin(t*24+u*1.47);
      return [(.733+.126*y+fold)*sin(a),y,(.529+fold)*cos(a)];
    })));
    if(hero)mail(side,F,at,main?19:12,main?15:10,main?.055:.071,solar?brass:steel);
    else mail(side,F,(u,j)=>at(.172+u*.678,j+.54),9,11,.066,iron);
    // The leather backing wraps around each rail. The tabs bridge the
    // flexible mail to the rigid breastplate at both ends of the opening.
    const cross=(u,y,d)=>{
      const a=.824+u*1.504;
      return [(.779+.128*y+d)*sin(a),y+.059*sin(pi*u),(.557+d)*cos(a)];
    };
    for(const y of [.34,hero&&!main?.997:1.173]){
      const strap=(r,w,material)=>F.strip(side,material,range(5,(_,v)=>range(19,(_,u)=>
        cross(u,y+w*(v-.5),r-.014*(2*v-1)**4))));
      strap(.038,.17,F.leather);
      strap(.053,.097,solar?brass:iron);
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
    if(!hero)continue;
    for(const x of [.028,.062]){
      thread(side,F.leather,[[.618+x,.212,-.286],[.767+x,.824,-.244],[.9+x,1.39,-.146]],.031);
    }
    if(main){
      const loops=range(44,(_,u)=>[.58+.23*u,.284+.962*u,.337+.041*cos(17*u)]);
      thread(side,iron,loops,.026,42);
      for(let j=0;j<6;j++){
        const h=group(side,[.718+.022*j,.421+.15*j,.313],[0,.853,-.159]);
        F.panel(h,solar?brass:ivory,[[-.107,-.084],[0,-.133],[.107,-.084],[.13,.103],[-.108,.107]],.048,.047);
        thread(h,gold,[[-.106,-.074,.014],[0,-.126,.019],[.097,-.077,.023]],.009);
        stud(h,gold,[0,-.031,.053],.021);
      }
    }
  }
  if(!main)return;
  for(const s of sides){
    const cap=group(g);cap.scale.x=s;
    for(let i=0;i<6;i++){
      const u=i/6;
      const bloom=group(cap,[.464+.392*u,1.765+.226*u,.711-.222*u],[-.112,.364+u*.41,-1.097]);
      leaf(bloom,solar?brass:accent,[0,0,0],.177,.054,.067,-.023);
      leaf(bloom,gold,[0,.01,.019],.133,.023,.094,-.019);
    }
    if(solar){
      // Small filigree chains descending from the solar disk.
      const path=range(15,(_,u)=>[.133+.419*u,1.488-.219*sin(u*pi)+.164*u,.784-.137*u]);
      for(let j=0;j<path.length;j++)ring(cap,j%2?brass:light,path[j],.022,.007,[.129,j%2?.929:0,0],9);
      horn(cap,gold,[[.212,1.502,.766],[.389,1.374,.708],[.608,1.627,.616]],[.019,.014,.021],17,7);
    }else if(device==='lotus'){
      scroll(cap,F,(u,v)=>[.146+.424*u,1.397+.461*u+v,.771-.061*u],6,.03,light);
      const h=group(cap,[.286,1.441,.762]);
      leaf(h,gold,[0,0,0],.462,.062,-.519,-.026,true);
      stud(h,ivory,[.068,.127,.023],.026);
    }
  }
}
