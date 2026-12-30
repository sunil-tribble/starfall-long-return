import {pi,sin,cos,sides} from './armor-forge.mjs';
import {silk} from './armor-cloth-weave.mjs';

const T=globalThis.THREE;
const {min,max,abs,sqrt}=Math;
const tassel=[.011,.015,.031,.029,.017,.013,.026,.034,.001];
const knot=[0,.17,.23,.31,.37,.5,.67,.96,1];

// Sample pleats in material coordinates. The cut, pleats, rolled edges and
// pendants then travel on the same surface as the brocade, even in a turn.
function cutSilk(owner,F,cloth,kind,anchor,side,width,drop,trail,spread,phase){
  const {id,high,n,archer}=F;
  const torn=id==='K16',tab=kind==='tab',skirt=kind==='skirt',back=kind==='mantle';
  const wrap=kind==='wrap',front=tab||skirt,wide=width>1.31,cape=drop>4;
  const rows=wrap?n(32,12,5):n(cape?66:front?36:54,cape?22:front?15:20,cape?10:front?6:8);
  const cols=wrap?n(64,19,8):n(wide?56:skirt?34:42,wide?18:skirt?12:16,wide?6:5);
  const fringe=high&&!torn&&(tab||cape||kind==='sash')?Math.floor(cols/3):0;
  const pitch=cols+1,grid=(rows+1)*pitch,points=grid+fringe*knot.length*4;
  const geo=new T.BufferGeometry(),indices=[];
  const uv=new Float32Array(points*2),paint=new Float32Array(points*3);
  const dye=new T.Color(cloth.tone),gilt=new T.Color(torn?0xae612f:0xf5b755);
  const length=Math.hypot(drop,trail,spread),ds=length/rows;
  const swath=new Float32Array(grid*4);
  const marks=new Uint16Array(fringe);
  const neighbors=new Uint16Array(points*4);
  function frame(k,above,below,left,right){
    neighbors[k*4]=3*above;neighbors[k*4+1]=3*below;
    neighbors[k*4+2]=3*left;neighbors[k*4+3]=3*right;
  }
  const fall=Math.atan2(trail,drop),sweep=Math.asin(spread/length);
  const gather=tab?.55:skirt?.69:wide?.32:.56;
  const aspect=length/(width*2.5);
  for(let i=0;i<=rows;i++){
    const u=i/rows,open=1-(1-gather)*(1-u)**3;
    const vTex=.52*u+.48*u**aspect;
    const slack=(front?.89:1.36)*(.55+.45*open)*min(1.35,width);
    for(let j=0;j<=cols;j++){
      const k=i*pitch+j;
      if(i&&j)indices.push(k-pitch-1,k-1,k,k,k-pitch,k-pitch-1);
      frame(k,i?k-pitch:k,i<rows?k+pitch:k,j?k-1:k,j<cols?k+1:k);
      const v=j/cols,edge=min(v,1-v);
      uv[k*2]=wrap?u:v;uv[k*2+1]=1-(wrap?.53*v:vTex);
      const hem=edge<.048||(!torn&&(vTex>.97||abs(vTex-.88)<.018));
      (hem?gilt:dye).toArray(paint,3*k);
      if(wrap){
        // The waist cloth doubles back behind the thigh plates. Diagonal
        // tension at the knot interrupts the deeper hanging folds.
        const theta=(v-.5)*3.76,arc=sin(theta),depth=cos(theta);
        const twist=sin(29*u+6.14*v+4.83*depth);
        const ridge=.093*twist*(1-u)+u*(.069*sin(v*41+3*u)+.047*sin(v*63-u));
        swath[4*k]=arc*(.837+.491*u+ridge);
        swath[4*k+1]=-.094-u*(drop+.32*depth+.33*arc+.13*sin(v*13))-.03*twist;
        swath[4*k+2]=-depth*(.576+.48*u+ridge)-.12*u;
        continue;
      }
      const pleat=(wide?23:16)*v+phase+u*(4.8-7.1*v)+.72*sin(v*10-u*2.5);
      const ridge=sin(pleat)*.078+.036*sin(pleat*1.74-3.1*u)+.014*sin(v*61-u*2.1);
      const rim=edge<.04?.024*cos(edge*66):0;
      const notch=torn?.062+.37*abs(sin(17*v+phase))**12+.14*abs(sin(46*v+phase))**9:
        tab?.48*abs(v-.5):skirt?.24*(.5+side*(v-.5)):.23*abs(v-.5)+.048*cos(8*v+phase);
      swath[4*k]=(v-.5)*width*open;
      swath[4*k+1]=slack*ridge+rim;
      swath[4*k+2]=slack*cos(pleat*1.18+.73*u)*.047;
      swath[4*k+3]=notch*(torn?u**4:u**6);
    }
  }
  // Each tassel is sewn to a vertex on the final row. Its neck and weighted
  // brush are part of the same draw as the panel that supports it.
  for(let j=0;j<fringe;j++){
    marks[j]=rows*pitch+Math.round(cols*j/(fringe-1));
    for(let r=0;r<knot.length;r++)for(let q=0;q<4;q++){
      const k=grid+(j*knot.length+r)*4+q,b=q===3?k-3:k+1;
      if(r)indices.push(k-4,b-4,k,b-4,b,k);
      frame(k,r?k-4:k,r<knot.length-1?k+4:k,b,q?k-1:k+3);
      uv[k*2]=r===4?.024:.011;uv[k*2+1]=.12;
      gilt.toArray(paint,k*3);
    }
  }
  // A frozen rest bound would cull a flaring cape at the edge of a close shot.
  geo.boundingSphere=new T.Sphere(new T.Vector3(...anchor),length+width*.5+.35);
  geo.setIndex(indices);
  const dynamic=()=>new T.BufferAttribute(new Float32Array(points*3),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',dynamic());
  geo.setAttribute('normal',dynamic());
  geo.setAttribute('uv',new T.BufferAttribute(uv,2));
  // Army batches have no texture units for portraits or drapery.
  geo.setAttribute('batchColor',new T.BufferAttribute(paint,3));
  if(!cloth.material.map){
    cloth.material.color.set(0xffffff);cloth.material.vertexColors=true;
    geo.setAttribute('color',geo.attributes.batchColor);
  }
  const panel=F.mesh(owner,cloth.material,geo);
  panel.name=id+' '+kind;
  panel.userData.joint=true;
  const [ax,ay,az]=anchor;
  const drag=tab?.27:skirt?.23:cape?.73:.98;
  const bowTurn=archer&&back?.265:0;
  const wheel=back&&(id==='P15'||id==='P16');
  const twist=skirt?side*1.23:tab?0:-.22*side;
  const vertical=front?1:-1;
  const ground=new T.Matrix4();

  function deform(t,move,attack,cast){
    // finishCairn clones each mesh before baking contact shadows. Always
    // deform the live buffers so armory and field share the same motion.
    const geometry=panel.geometry,{position,normal}=geometry.attributes;
    const p=position.array,basis=normal.array;
    ground.multiplyMatrices(owner.parent.matrix,owner.matrix);
    const e=ground.elements;
    const wind=t*(cape?2.16:2.93)+phase,walk=t*(F.heavy?7.5:9.58);
    let x=ax,y=ay,z=az;
    for(let i=0;i<=rows;i++){
      const u=i/rows,lag=u*length;
      const swell=sin(wind-lag*1.74),flutter=sin(1.93*wind-lag*3.07);
      const step=sin(walk-lag*1.06)*move;
      // The cast passes the clasp at release. The crest reaches the hem
      // after the blow, then the weighted fabric settles into its rest arc.
      const pulse=sin(pi*max(0,min(1,(cast-.274-lag*.028)/.549)))**2;
      const force=.52*move+.31*attack+.64*pulse;
      if(wrap){
        const shift=u*u*(.093*swell+.131*step+.143*pulse);
        const lift=u*u*(.26*force+.049*flutter);
        for(let j=0;j<=cols;j++){
          const k=i*pitch+j;
          p[3*k]=swath[4*k]+shift;
          p[3*k+1]=swath[4*k+1]+lift+swath[4*k]*.41*shift;
          p[3*k+2]=swath[4*k+2]-lift;
        }
        continue;
      }
      const curl=(.28*swell+.109*flutter+.087*step)*(.29+.71*u)*drag*min(1,u*8);
      const billow=front?0:.23*sin(7.2*u-1.32)+.15*cos(u*8.73+.63*wind)*min(1,u*4);
      const rake=fall+((skirt?.19:.89)-fall)*max(0,1-4*u)*.78+
        drag*(force*min(1,4*u)*(.31+.69*u)+billow)+.15*drag*u*swell+curl;
      const yaw=side*sweep*(1+.47*cos(pi*u))-bowTurn*min(1,2.6*u)
        +(.27*swell+.086*step+.19*sin(6.4*u+.71*wind))*u*drag
        +side*(.144*pulse+.063*attack)*min(1,u*6);
      const dx=sin(yaw),dy=-cos(rake)*cos(yaw),dz=vertical*sin(rake)*cos(yaw);
      if(i){x+=ds*dx;y+=ds*dy;z+=ds*dz}
      // Each row is orthogonal to the local tangent. Fixed segment lengths
      // keep the cloth from stretching when a hero steps into a strike.
      const bias=twist+curl+side*drag*u*.47*sin(wind*.72-lag);
      const wx=cos(bias),wz=-sin(bias),dot=dx*wx+dz*wz;
      const scale=1/sqrt(max(.04,1-dot*dot));
      const rx=(wx-dx*dot)*scale,ry=-dy*dot*scale,rz=(wz-dz*dot)*scale;
      const nx=dy*rz-dz*ry,ny=dz*rx-dx*rz,nz=dx*ry-dy*rx;
      const roll=drag*u*(.68*swell+.23*step+.27*flutter+.4*pulse*side)
        +drag*(.29-.34*side)*sin(6.1*u-1.47*phase)*u;
      const a=sin(roll),b=cos(roll);
      // Gather against the rim of the chakra before opening below it.
      const pinch=wheel&&lag<3.3?sin(pi*(1-lag/3.3)**1.73)**2:0;
      const fit=1-(cape?.47:.29)*pinch;
      const center=x+side*pinch*(cape?.409:.139);
      for(let j=0;j<=cols;j++){
        const k=i*pitch+j,h=k*4;
        const f=swath[h+1]+swath[h+2]*(swell+.36*flutter)*u;
        const span=(b*swath[h]-a*f)*fit,relief=a*swath[h]*fit+b*f,end=swath[h+3];
        const px=center+rx*span+nx*relief-dx*end;
        let py=y+ry*span+ny*relief-dy*end;
        const pz=z+rz*span+nz*relief-dz*end;
        // Ease the weighted edge onto the ground in the unscaled rig,
        // including chest roll and translation during low casting poses.
        const height=px*e[1]+py*e[5]+pz*e[9]+e[13];
        if(height<.51)py+=(.51-height)**2/(.76-height)/e[5];
        p[3*k]=px;p[3*k+1]=py;p[3*k+2]=pz;
      }
    }
    for(let j=0;j<fringe;j++){
      const start=3*marks[j],v=j/fringe;
      const slant=.31*sin(wind+v*4.1)+.16*move;
      const lift=.18+.26*move+.22*attack+.19*sin(wind-1.3*v);
      const len=.124+.026*cos(j*pi)+.033*abs(2*v-1);
      for(let r=0;r<knot.length;r++){
        const offset=len*knot[r],radius=tassel[r]*min(1,width*.82);
        for(let q=0;q<4;q++){
          const k=3*(grid+(j*knot.length+r)*4+q);
          p[k]=p[start]+slant*offset+(q===0?radius:q===2?-radius:0);
          p[k+1]=p[start+1]-offset;
          p[k+2]=p[start+2]+vertical*lift*offset+(q===1?radius:q===3?-radius:0);
        }
      }
    }
    // Central differences recover a smooth tangent frame without visiting
    // every indexed triangle three times for each hero on the field.
    for(let k=0;k<points;k++){
      const up=neighbors[4*k],down=neighbors[4*k+1];
      const left=neighbors[4*k+2],right=neighbors[4*k+3];
      const ax=p[down]-p[up],ay=p[down+1]-p[up+1],az=p[down+2]-p[up+2];
      const bx=p[right]-p[left],by=p[right+1]-p[left+1],bz=p[right+2]-p[left+2];
      const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
      const scale=1/sqrt(max(1e-16,nx*nx+ny*ny+nz*nz));
      basis[3*k]=nx*scale;basis[3*k+1]=ny*scale;basis[3*k+2]=nz*scale;
    }
    position.needsUpdate=normal.needsUpdate=true;
  }
  return deform;
}

// The narrow gathered strap crosses the shoulder from the front brooch to
// the back pleats. It stays close to the cuirass as the arm extends.
function shoulderFold(chest,F,s,cloth){
  const rows=F.n(28,10),cols=F.n(21,7);
  const uv=[],pigment=[],silk=new T.Color(cloth.tone),thread=new T.Color(0xd19647);
  const fabric=F.range(rows+1,(_,u)=>{
    const y=sin(pi*u),z=cos(pi*u);
    return F.range(cols+1,(_,v)=>{
      const fold=.042*sin(18*v+1.86*u)+.017*sin(31*v-2.23*u);
      const breadth=.19+.21*y+.14*u;
      const x=.632+(F.heavy?.089:0)+.068*y+.048*u+(v-.5)*breadth;
      uv.push(v,1-.56*u);pigment.push(...(v<.065||v>.935?thread:silk).toArray());
      return [s*x,2.469+y*(.297+fold)+.057*z,.043+z*(.532+fold)];
    });
  });
  const band=F.strip(chest,cloth.material,fabric);
  band.name=F.id+' shoulder fold';
  band.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  band.geometry.setAttribute('batchColor',new T.Float32BufferAttribute(pigment,3));
  if(!cloth.material.map)band.geometry.setAttribute('color',band.geometry.attributes.batchColor);
}

// Width, vertical drop, train length and outward sweep are tailored to
// the hero. Keep the quivers, wheel and solar armor between the shoulders clear.
export function royalSilks(hip,chest,F){
  const {id,mid}=F,poses=[];
  const face=silk(F,false),lining=silk(F,true);
  if(mid){
    shoulderFold(chest,F,-1,face);
    if(F.type===15||id==='P16')shoulderFold(chest,F,1,face);
  }
  const tab=(width,drop,m=face)=>poses.push(cutSilk(hip,F,m,'tab',[0,-.179,.651],0,width*1.08,drop,.621,0,.36));
  const skirts=(width,drop,m=face)=>{
    for(const s of sides)poses.push(cutSilk(hip,F,m,'skirt',[.551*s,-.188,.268],s,width,drop,.083,.494,1.14*s));
    if(id!=='P15')poses.push(cutSilk(hip,F,m,'wrap',[0,0,0],0,2.96,.67*drop,0,0,.26));
  };
  const shoulder=(s,w,d,z,x,m=face,phase=1.27*s)=>poses.push(
    cutSilk(chest,F,m,'mantle',[s*.683,2.483,-.366],s,w,d,z,x,phase));
  const sash=(s,w,d,z,x,m=face,phase=2.28*s)=>poses.push(
    cutSilk(hip,F,m,'sash',[s*.418,-.086,-.511],s,w,d,z,x,phase));
  switch(id){
    case 'P13':
      tab(.97,1.93,lining);skirts(.91,1.67,lining);
      shoulder(-1,1.01,1.61,3.56,1.36);
      if(mid)shoulder(-1,.41,2.41,2.85,1.54,face,2.74);
      sash(1,1.18,2.17,2.44,1.53);
      if(mid)sash(-1,.82,2.19,1.84,.69,lining);
      break;
    case 'P14':
      tab(1.14,1.81,lining);skirts(1.31,1.61,lining);
      shoulder(-1,1.19,3.44,2.57,1.12);
      sash(-1,1.29,1.83,2.44,1.87);
      if(mid)sash(1,1.29,2.17,1.57,.67,lining);
      break;
    case 'P15':
      tab(1.16,2.47);skirts(1.16,2.18,lining);
      for(const s of sides)shoulder(s,2.16,5.22,2.16+.19*s,.38);
      if(mid)sash(-1,1.27,2.83,1.22,.05,lining);
      break;
    case 'P16':
      tab(1.18,2.38);skirts(1.41,2.28);
      shoulder(-1,.89,2.05,3.49,1.83);
      shoulder(1,.96,2.52,3.36,1.29);
      sash(-1,1.22,2.54,2.67,.66,lining);
      if(mid)sash(1,1.29,1.82,2.54,1.76);
      break;
    case 'K13':
      tab(1.08,2.07);skirts(1.06,1.88,lining);
      shoulder(-1,1.89,4.75,2.81,1.06);
      if(mid)shoulder(-1,.72,3.16,3.17,1.76,lining,2.38);
      sash(1,1.09,2.49,2.62,1.5);
      if(mid)sash(-1,.91,2.34,1.97,.78,lining);
      break;
    case 'K14':
      tab(1.16,2.14);skirts(1.37,2.32);
      shoulder(-1,2.09,4.94,2.23,.84);
      sash(1,1.47,2.73,1.55,.91);
      if(mid)sash(-1,1.12,2.51,1.54,.61,lining);
      break;
    case 'K15':
      tab(1.17,2.13);skirts(1.12,2.08,lining);
      shoulder(-1,2.08,5.13,2.76,.77);
      shoulder(1,1.88,4.97,2.03,.57);
      break;
    case 'K16':
      tab(.86,2.18);skirts(.97,2.04,lining);
      shoulder(-1,.92,3.13,3.08,1.46);
      if(mid)shoulder(-1,.42,2.16,3.34,1.77,lining,1.71);
      sash(1,1.03,2.46,2.15,1.39);
      sash(-1,.71,2.28,2.47,.93);
      break;
  }
  return (time,move,attack,cast=0)=>{
    hip.parent.updateMatrix();
    hip.updateMatrix();chest.updateMatrix();
    for(const pose of poses)pose(time,move,attack,cast);
  };
}
