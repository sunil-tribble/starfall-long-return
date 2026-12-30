import {pi,sin,cos,sides} from './armor-forge.mjs';
import {silk} from './armor-cloth-weave.mjs';
import {dress,cut} from './armor-cloth-cuts.mjs';

const T=globalThis.THREE;
const {min,max,abs,sqrt}=Math;
const tassel=[.011,.015,.031,.029,.017,.013,.026,.034,.001];
const knot=[0,.17,.23,.31,.37,.5,.67,.96,1];

// Sample pleats in material coordinates. The cut, pleats, rolled edges and
// pendants then travel on the same surface as the brocade, even in a turn.
function cutSilk(owner,F,cloth,kind,anchor,side,width,drop,trail,spread,phase){
  const {id,high,n,archer}=F;
  const {torn,hemline,weight}=cut(id);
  const tab=kind==='tab',skirt=kind==='skirt',back=kind==='mantle';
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
  const incline=Math.atan2(trail,drop),sweep=Math.asin(spread/length);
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
        tab?.48*abs(v-.5):skirt?.24*(.5+side*(v-.5)):hemline(v,side,phase);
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
  const drag=(tab?.27:skirt?.23:cape?.73:.98)/weight;
  const bowTurn=archer&&back?id==='P13'?.363:.265:0;
  const wheel=back&&(id==='P15'||id==='P16');
  const twist=skirt?side*1.23:tab?0:back&&id==='K13'?-.29:-.22*side;
  const vertical=front?1:-1;
  const ground=new T.Matrix4();

  function deform(t,move,attack,cast,fall,motion){
    // finishCairn clones each mesh before baking contact shadows. Always
    // deform the live buffers so armory and field share the same motion.
    const geometry=panel.geometry,{position,normal}=geometry.attributes;
    const p=position.array,basis=normal.array;
    ground.multiplyMatrices(owner.parent.matrix,owner.matrix);
    const e=ground.elements;
    // The hips pitch nearly horizontal on a knockdown. Move along the
    // ground normal in panel space, which stays valid even at 90 degrees.
    const upX=e[1],upY=e[5],upZ=e[9],normalScale=1/(upX*upX+upY*upY+upZ*upZ);
    const calm=1-fall*fall*(3-2*fall);
    const age=motion?.impactAge??1,deflect=motion?.hitSide??1;
    const wind=t*(cape?2.16:2.93)/weight+phase,walk=t*(F.heavy?7.5:9.58);
    let x=ax,y=ay,z=az;
    for(let i=0;i<=rows;i++){
      const u=i/rows,lag=u*length;
      const swell=calm*sin(wind-lag*1.74),flutter=calm*sin(1.93*wind-lag*3.07);
      const step=sin(walk-lag*1.06)*move*calm;
      // The cast passes the clasp at release. The crest reaches the hem
      // after the blow, then the weighted fabric settles into its rest arc.
      const pulse=sin(pi*max(0,min(1,(cast-.274-lag*.028)/.549)))**2;
      // A bow's recoil is short. The shoulder moves first and a smaller
      // reverse wave follows into the tail as the string settles.
      const loose=archer&&back?max(0,1-abs(cast-.647-lag*.026)*11):0;
      // An impact sends a transverse wave from clasp to hem. Heavy
      // brocade arrives later. A parry transmits less force to the back.
      const delta=age-.08-lag*.042*weight;
      const hit=age<.7?max(0,1-abs(delta)*12.5)*(1-.53*(motion.block??0)):0;
      const rebound=age<.7?max(0,1-abs(delta-.126)*6.21):0;
      const flinch=(hit-.481*rebound)*calm;
      const force=(.52*move+.31*attack+.64*pulse+.31*loose*loose)*calm-.241*flinch;
      if(wrap){
        const shift=u*u*(.093*swell+.131*step+.143*pulse*calm+.089*flinch*deflect);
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
      const billow=front?0:.23*sin(7.2*u-1.32)+.15*cos(u*8.73+.63*wind)*min(1,u*4)*calm;
      const rake=incline+((skirt?.19:.89)-incline)*max(0,1-4*u)*.78+
        drag*(force*min(1,4*u)*(.31+.69*u)+billow)+.15*drag*u*swell+curl;
      const yaw=side*sweep*(1+.47*cos(pi*u))-bowTurn*min(1,2.6*u)
        +(.27*swell+.086*step+.19*sin(6.4*u+.71*wind)*calm)*u*drag
        +(side*(.144*pulse+.063*attack+.16*loose)*calm+.268*flinch*deflect)*min(1,u*6);
      const dx=sin(yaw),dy=-cos(rake)*cos(yaw),dz=vertical*sin(rake)*cos(yaw);
      if(i){x+=ds*dx;y+=ds*dy;z+=ds*dz}
      // Each row is orthogonal to the local tangent. Fixed segment lengths
      // keep the cloth from stretching when a hero steps into a strike.
      const bias=twist+curl+side*drag*u*.47*sin(wind*.72-lag)*calm;
      const wx=cos(bias),wz=-sin(bias),dot=dx*wx+dz*wz;
      const scale=1/sqrt(max(.04,1-dot*dot));
      const rx=(wx-dx*dot)*scale,ry=-dy*dot*scale,rz=(wz-dz*dot)*scale;
      const nx=dy*rz-dz*ry,ny=dz*rx-dx*rz,nz=dx*ry-dy*rx;
      const roll=drag*u*(.68*swell+.23*step+.27*flutter+.4*pulse*side*calm)
        +drag*(.29-.34*side)*sin(6.1*u-1.47*phase)*u;
      const a=sin(roll),b=cos(roll);
      // Gather against the rim of the chakra before opening below it.
      const pinch=wheel&&lag<3.3?sin(pi*(1-lag/3.3)**1.73)**2:0;
      const fit=1-(cape?.47:.29)*pinch;
      const center=x+side*pinch*(cape?.409:.139);
      // The shoulder hits first. Successive rows spread out beside the
      // fallen body, with the lighter ends of a sash settling last.
      const land=front?0:max(0,min(1,(fall-.12-.27*u)/.61));
      const settle=land*land*(3-2*land);
      const fan=side*((back?.338:.652)+.127*cos(phase+u*3.62));
      const reach=sqrt(1-fan*fan);
      for(let j=0;j<=cols;j++){
        const k=i*pitch+j,h=k*4;
        const f=swath[h+1]+swath[h+2]*(swell+.36*flutter)*u;
        const span=(b*swath[h]-a*f)*fit,relief=a*swath[h]*fit+b*f,end=swath[h+3];
        let px=center+rx*span+nx*relief-dx*end;
        let py=y+ry*span+ny*relief-dy*end;
        let pz=z+rz*span+nz*relief-dz*end;
        if(settle){
          const d=lag-end;
          px+=settle*(ax+fan*d+reach*swath[h]-px);
          py+=settle*(ay-reach*d+fan*swath[h]-py);
          pz+=settle*(az-min(.62,.78*lag)+f-pz);
        }
        p[3*k]=px;p[3*k+1]=py;p[3*k+2]=pz;
      }
    }
    for(let j=0;j<fringe;j++){
      const start=3*marks[j],v=j/fringe;
      const slant=(.31*sin(wind+v*4.1)+.16*move)*calm;
      const lift=.18+(.26*move+.22*attack+.19*sin(wind-1.3*v))*calm;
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
    const contact=.51-.29*fall;
    for(let i=0;i<points*3;i+=3){
      const height=upX*p[i]+upY*p[i+1]+upZ*p[i+2]+e[13];
      const depth=contact-height;
      if(depth>0){
        const lift=depth*depth/(depth+.25-.097*fall)*normalScale;
        p[i]+=upX*lift;p[i+1]+=upY*lift;p[i+2]+=upZ*lift;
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

// Shoulder and chest fabrics lie against the cuirass. The same UV strip
// follows the bunched part over the collar and the long run down the chest.
function fitted(parent,F,cloth,name,rows,cols,point){
  const uv=[],pigment=[],dye=new T.Color(cloth.tone),thread=new T.Color(0xd19647);
  const fabric=F.range(rows+1,(_,u)=>F.range(cols+1,(_,v)=>{
    uv.push(v,1-(name==='shoulder scarf'?.94:.56)*u);pigment.push(...(v<.065||v>.935?thread:dye).toArray());
    return point(u,v);
  }));
  const band=F.strip(parent,cloth.material,fabric);
  band.name=F.id+' '+name;
  band.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  band.geometry.setAttribute('batchColor',new T.Float32BufferAttribute(pigment,3));
  if(!cloth.material.map){
    cloth.material.color.set(0xffffff);cloth.material.vertexColors=true;
    band.geometry.setAttribute('color',band.geometry.attributes.batchColor);
  }
  return band;
}

export function stole(parent,F,at){
  const cloth=silk(F,false);
  return fitted(parent,F,cloth,'stole',F.n(36,15,5),F.n(20,8,3),(u,v)=>{
    const p=at(u,v);
    p[2]+=.015*cos(v*31+u*6)*abs(v-.55)-.009;
    return p;
  });
}

function shoulderFold(chest,F,s,cloth){
  fitted(chest,F,cloth,'shoulder fold',F.n(28,10),F.n(21,7),(u,v)=>{
    const y=sin(pi*u),z=cos(pi*u);
    const fold=.042*sin(18*v+1.86*u)+.017*sin(31*v-2.23*u);
    const breadth=.19+.21*y+.14*u;
    const x=.632+.068*y+.048*u+(v-.5)*breadth;
    const bulk=F.bulk;
    return [s*x*bulk,2.469+y*(.297+fold)+.057*z,bulk*(.043+z*(.532+fold))];
  });
}

// At full draw the right arm pins the uttariya just below the jaw. Its
// edge is free to billow outside the breastplate until it tucks under the belt.
function chestScarf(chest,F,cloth){
  const {high,bulk,archer,solar}=F;
  const rows=high?48:17,cols=high?27:10;
  const full=F.type===13;
  const panel=fitted(chest,F,cloth,'shoulder scarf',rows,cols,(u,v)=>{
    const hang=sin(pi*u);
    const width=.222+hang*(full?.417:.23);
    const lift=1.18*(1-(1-u)**11)*(1-u)**2;
    const x=.636+(full?.321:.212)*hang+(solar?.282:.114)*lift-.112*u+(v-.5)*width;
    const ridge=.057*sin(v*16.3+u*2.7)+.024*sin(v*27.6-u*3.3)+.014*sin(v*42+u*5.41);
    const z=.582+.127*hang+.246*lift-.102*u-.45*(x-.652)+ridge*(.41+.59*hang);
    return [-x*bulk,2.549-2.47*u-.058*hang*cos(v*5),z*bulk];
  });
  panel.userData.joint=true;
  panel.geometry.computeBoundingSphere();
  panel.geometry.boundingSphere.radius+=.29;
  const start=panel.geometry.attributes.position.array.slice();
  for(const a of ['position','normal'])panel.geometry.attributes[a].setUsage(T.DynamicDrawUsage);
  return (t,move,attack,cast,fall,motion)=>{
    const g=panel.geometry,p=g.attributes.position;
    for(let i=0;i<=rows;i++){
      const u=i/rows;
      const recoil=archer?max(0,1-abs(cast-.648-.082*u)*12):0;
      const wind=(full?.056:.025)*sin(t*3.09-u*6.4)+.04*move*sin(t*9.58-u*3.3);
      const jolt=max(0,1-abs((motion?.impactAge??1)-.037-.121*u)*7.61);
      const flick=min(.242,.161*recoil+.068*attack+wind+.178*jolt)*sin(pi*u)*(1-fall);
      for(let j=0;j<=cols;j++){
        const k=i*(cols+1)+j;
        const spread=(.22+.78*j/cols)*flick;
        p.array[k*3]=start[k*3]-spread;
        p.array[k*3+1]=start[k*3+1]+.23*spread;
        p.array[k*3+2]=start[k*3+2]+.38*spread;
      }
    }
    p.needsUpdate=true;
    g.computeVertexNormals();
  };
}

// Width, vertical drop, train length and outward sweep are tailored to
// the hero. Keep the quivers, wheel and solar armor between the shoulders clear.
export function royalSilks(hip,chest,F){
  const {id,mid}=F,poses=[],attached=new Set();
  const face=silk(F,false),lining=silk(F,true);
  if(mid&&['P13','K13','P14','P16','P18','P20','P21','P22','P24','K20','K23','K24','K25'].includes(id)){
    const scarf=id==='P18'||id==='P20'||id==='K25'?lining:face;
    poses.push(chestScarf(chest,F,scarf));
  }
  const tab=(width,drop,m=face)=>poses.push(cutSilk(hip,F,m,'tab',[0,-.179,.651],0,width*1.08,drop,.621,0,.36));
  const skirts=(width,drop,m=face)=>{
    for(const s of sides)poses.push(cutSilk(hip,F,m,'skirt',[.551*s,-.188,.268],s,width,drop,.083,.494,1.14*s));
    if(id!=='P15')poses.push(cutSilk(hip,F,m,'wrap',[0,0,0],0,2.96,.67*drop,0,0,.26));
  };
  const shoulder=(s,w,d,z,x,m=face,phase=1.27*s)=>{
    if(mid&&!attached.has(s)){
      shoulderFold(chest,F,s,m);
      attached.add(s);
    }
    const bulk=F.bulk;
    poses.push(cutSilk(chest,F,m,'mantle',[s*.683*bulk,2.483,-.366*bulk],s,w,d,z,x,phase));
  };
  const sash=(s,w,d,z,x,m=face,phase=2.28*s)=>poses.push(
    cutSilk(hip,F,m,'sash',[s*.418,-.086,-.511],s,w,d,z,x,phase));
  dress(F,{tab,skirts,shoulder,sash,face,lining});
  return (time,move,attack,cast=0,fall=0,motion)=>{
    hip.parent.updateMatrix();
    hip.updateMatrix();chest.updateMatrix();
    for(const pose of poses)pose(time,move,attack,cast,fall,motion);
  };
}
