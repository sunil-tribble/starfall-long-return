import {pi,sin,cos,sides} from './armor-forge.mjs';
import {silk,regiment} from './armor-cloth-weave.mjs';
import {apronSupport} from './armor-cloth-dhoti.mjs';
import {dress,cut} from './armor-cloth-cuts.mjs';

const T=globalThis.THREE;
const {min,max,abs,sqrt}=Math;
const tassel=[.009,.012,.026,.026,.015,.012,.019,.029,.021];
const knot=[0,.17,.23,.31,.37,.5,.67,.96,1];

// Sample pleats in material coordinates. The cut, pleats, rolled edges and
// pendants then travel on the same surface as the brocade, even in a turn.
function cutSilk(owner,F,cloth,kind,anchor,side,width,drop,trail,spread,phase){
  const {id,high,n,archer}=F;
  const {torn,hemline,weight}=F.hero?cut(id):{weight:1.09};
  const tab=kind==='tab',skirt=kind==='skirt',back=kind==='mantle';
  const wrap=kind==='wrap',front=tab||skirt,wide=width>1.31,cape=drop>4;
  const rows=!F.hero?35:wrap?n(32,12,5):n(cape?66:front?36:54,cape?22:front?15:20,cape?10:front?6:8);
  const cols=!F.hero?38:wrap?n(64,19,8):n(wide?56:skirt?34:42,wide?18:skirt?12:16,wide?6:5);
  const knotted=tab?F.type===5||[15,16,18,23,25].includes(F.type):cape||kind==='sash';
  const fringe=high&&!torn&&knotted?Math.floor(cols/3):0;
  const pitch=cols+1,grid=(rows+1)*pitch,loose=grid+fringe*knot.length*4;
  const threads=high&&!wrap?Math.floor(cols*(torn?1.62:.37)):0,points=loose+threads*8;
  const geo=new T.BufferGeometry(),indices=[];
  const uv=new Float32Array(points*2),paint=new Float32Array(points*3);
  const shade=cloth.material.map&&high?new Float32Array(points*3).fill(1):null;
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
  const gather=tab?(high?.43:.55):skirt?.69:wide?.32:.56;
  const draped=high&&tab,sign=F.K?-1:1;
  const biasCut=sign*(F.shade?.32:F.heavy?.09:F.type===5?.254:F.archer?.216:.16);
  const aspect=length/(width*2.5);
  for(let i=0;i<=rows;i++){
    const u=i/rows,open=1-(1-gather)*(1-u)**3;
    const vTex=.52*u+.48*u**aspect;
    const slack=(front?1.04:1.28)*(.55+.45*open)*min(1.35,width);
    const pull=sin(pi*u),bias=sin(phase+2.61*u)*pull;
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
      // Folds radiate from the knot then split under diagonal tension.
      // Where the cloth is caught up at one side they cross much earlier.
      const fallLine=draped?1.61*sin(2.5*v+u*3.1+F.type)*pull:0;
      const pleat=(wide?25:18)*v+phase+u*(5.6-8.6*v)+.88*sin(v*10-u*3.5)+bias*sin(7*v+phase)+fallLine;
      const pleatTip=sin(pleat*1.92-4.3*u+sin(9.2*u+v*3));
      const ridge=sin(pleat)*.082+.039*pleatTip+.014*sin(v*61-u*2.1+2*bias);
      const tuck=.033*pull*sin(v*14+phase+19*u+2.9*sin(v*4.3-3*u))**5;
      const rim=edge<.052?.029*cos(edge*67):0;
      const cutline=draped?.286*abs(v-.5)+biasCut*(v-.5)+.073*sin(v*6.5+phase):tab?.44*abs(v-.5):skirt?.24*(.5+side*(v-.5)):hemline(v,side,phase);
      const dogEar=(.043+.018*sin(43*v+phase))*sin(13.7*v+phase);
      const rip=torn?.29*abs(sin(15*v+phase+2.1*v*v))**14+.21*abs(sin(j*8.23+phase))**5:
        .026*abs(sin(j*21.16+phase))**8;
      const wear=sin(j*14.63+i*9.48+phase);
      swath[4*k]=(v-.5)*width*open+.046*bias+(edge===0?u*(torn?.021:.006)*wear:0);
      swath[4*k+1]=slack*(ridge+tuck)+rim;
      swath[4*k+2]=slack*cos(pleat*1.18+.73*u)*.052;
      swath[4*k+3]=(cutline+dogEar)*u**6+rip*u**(torn?4:12);
      if(draped){
        // Pleats take up fabric under the clasp and open on the bias.
        // Turn the two long edges towards the leg rather than fanning flat.
        const along=.71*sin(4.4*u+phase)+.29*sin(8.7*u-1.2*v);
        const depth=.086*pull*sin(11.6*v-3.88*u+phase)+.038*along;
        swath[4*k]=width*(v-.5)*open*(1+.149*pull-.096*u**3)+biasCut*u*along;
        swath[4*k+1]+=depth-.212*open*(2*v-1)**2;
        swath[4*k+3]+=.082*pull*(v-.5)*sin(11.8*u+phase);
      }
      if(shade){
        const valley=max(0,(front?-1:1)*(ridge+tuck));
        const patina=(torn?.31:.18)*u**6*(.67+.34*wear+.33*sin(20*v+u*6));
        const tint=max(.24,.98-3.67*valley-.13*(1-open)-patina);
        shade[3*k]=tint+.06*patina;shade[3*k+1]=tint;shade[3*k+2]=tint-.19*patina;
      }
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
      uv[k*2]=r===4?.023:r>5?(q===1?.014:.104):.011;uv[k*2+1]=.14+.009*r;
      gilt.toArray(paint,k*3);
    }
  }
  // A few split ends escape the rolled seam. On a torn mantle these are
  // longer bundles of warp yarn. Their roots share the moving last row.
  const tufts=[];
  for(let i=0;i<threads;i++){
    const noise=sin(i*8.79+phase),j=Math.round(cols*(.5+.5*sin(21.67*i+phase)));
    const source=rows*pitch+j;
    tufts.push({source,len:(torn?.158:.052)*(.85+.58*noise),splay:.29*cos(i*9.12),noise});
    for(let r=0;r<4;r++)for(let q=0;q<2;q++){
      const k=loose+8*i+2*r+q;
      if(r&&!q)indices.push(k-2,k,k+1,k+1,k-1,k-2);
      frame(k,r?k-2:k,r<3?k+2:k,k-q,k-q+1);
      uv[k*2]=torn?(j+.26)/pitch:.062;uv[k*2+1]=.161+.018*r;
      dye.toArray(paint,k*3);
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
  if(shade)geo.setAttribute('color',new T.BufferAttribute(shade,3));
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
  const vertical=tab?1:-1;
  const ground=new T.Matrix4();

  function deform(t,move,attack,cast,fall,motion){
    // finishCairn clones each mesh before baking contact shadows. Always
    // deform the live buffers so armory and field share the same motion.
    const geometry=panel.geometry,{position,normal}=geometry.attributes;
    const p=position.array,basis=normal.array;
    if(F.hero)ground.multiplyMatrices(owner.parent.matrix,owner.matrix);
    const e=ground.elements;
    // The hips pitch nearly horizontal on a knockdown. Move along the
    // ground normal in panel space, which stays valid even at 90 degrees.
    const upX=e[1],upY=e[5],upZ=e[9],normalScale=1/(upX*upX+upY*upY+upZ*upZ);
    const calm=1-fall*fall*(3-2*fall);
    const age=motion?.impactAge??1,deflect=motion?.hitSide??1;
    const wind=t*(cape?2.16:2.93)/weight+phase,walk=t*(F.shade?11.85:F.heavy?7.5:9.58);
    const gust=.72+.18*sin(wind*.439+phase)+.14*cos(wind*.731);
    let x=ax,y=ay,z=az;
    for(let i=0;i<=rows;i++){
      const u=i/rows,lag=u*length;
      const swell=calm*gust*sin(wind-lag*1.74),flutter=calm*gust*sin(1.93*wind-lag*3.07);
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
      // Air escapes over each free edge at a different time. The sewn-down
      // head and the heavy centre stay put as the edge rolls and releases.
      const slip=calm*drag*u*u*(.076+.072*move+.052*pulse);
      const left=slip*sin(2.23*wind-3.8*lag+phase),right=slip*cos(2.51*wind-4.3*lag);
      for(let j=0;j<=cols;j++){
        const k=i*pitch+j,h=k*4;
        const v=j/cols,edge=1-4*v*(1-v);
        const flap=(left+(right-left)*v)*edge*edge;
        const f=swath[h+1]+swath[h+2]*(swell+.36*flutter)*u+flap;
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
        if(draped)pz=apronSupport(F,px,py,pz,u);
        p[3*k]=px;p[3*k+1]=py;p[3*k+2]=pz;
      }
    }
    for(let j=0;j<fringe;j++){
      const start=3*marks[j],v=j/fringe;
      const slant=(.37*sin(wind+v*4.1)+.31*move*sin(walk-1.6+v)+.13*cos(j*4.7))*calm;
      const lift=.16+(.33*move+.22*attack+.27*sin(wind-1.3*v)+.13*sin(j*7.56+wind))*calm;
      const len=.129+.018*cos(j*2.76)+.029*abs(2*v-1);
      for(let r=0;r<knot.length;r++){
        const offset=len*knot[r],radius=tassel[r]*min(1,width*.83);
        const swing=offset*(.67+.33*knot[r]);
        for(let q=0;q<4;q++){
          const k=3*(grid+(j*knot.length+r)*4+q);
          p[k]=p[start]+slant*swing+(q===0?radius:q===2?-radius:0);
          p[k+1]=p[start+1]-offset;
          p[k+2]=p[start+2]+vertical*lift*swing+(q===1?radius:q===3?-radius:0);
        }
      }
    }
    for(let j=0;j<threads;j++){
      const {source,len,splay,noise}=tufts[j],start=3*source;
      const wave=sin(2.8*wind+noise*4)*calm;
      for(let r=0;r<4;r++){
        const t=r/3,d=t*len,w=(torn?.009:.004)*(1-.86*t);
        const x=p[start]+d*(splay+.38*wave*t);
        const z=p[start+2]+vertical*d*(.13+.32*t*wave+.37*move);
        const k=3*(loose+8*j+2*r);
        p[k]=x-w;p[k+3]=x+w;
        p[k+1]=p[k+4]=p[start+1]-d;
        p[k+2]=z-w*noise;p[k+5]=z+w*noise;
      }
    }
    const contact=.51-.29*fall;
    // The infantry tab hangs from its own swivel, fully above the knees.
    if(F.hero)for(let i=0;i<points*3;i+=3){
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

export function rankTab(front,F){
  const tone=(F.K?F.cloak:F.blue).color.getHex(T.SRGBColorSpace);
  const cloth=regiment(F,tone);
  const pose=cutSilk(front,F,cloth,'tab',[0,-.159,.717],0,F.shade?.943:1.224,
    F.type===5?1.984:F.shade?1.548:1.824,.483,0,.72+F.type*.51);
  return (time,move,attack)=>pose(time,move,attack,0,0);
}

// Shoulder and chest fabrics lie against the cuirass. The same UV strip
// follows the bunched part over the collar and the long run down the chest.
function fitted(parent,F,cloth,name,rows,cols,point){
  const uv=[],pigment=[],dye=new T.Color(cloth.tone),thread=new T.Color(0xd19647);
  const fabric=F.range(rows+1,(_,u)=>F.range(cols+1,(_,v)=>{
    uv.push(name==='collar'?.079+.907*v:v,1-(name==='shoulder scarf'?.94:.56)*u);
    pigment.push(...(v<.065||v>.935?thread:dye).toArray());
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

// A soft bias fold follows the hard edge of the gorget. The two ends tuck
// under the back plate, leaving the torc and the throat free to turn.
export function collar(chest,F){
  const fabric=F.hero?silk(F,true):regiment(F,(F.K?F.cloak:F.blue).color.getHex(T.SRGBColorSpace),true);
  const side=F.K?-1:1;
  const collar=fitted(chest,F,fabric,'collar',66,22,(u,v)=>{
    const a=(u-.5)*pi*1.46,x=sin(a),z=cos(a);
    const run=side*x*(.027+.079*v);
    const crease=sin(v*13.3+side*2.43*x+sin(4*a+v*3));
    const fold=(.057*crease+.021*sin(v*28.8-3.7*x))*sin(pi*v);
    const depth=.607+.206*v+fold-.125*(1-v)**9-.152*v**12;
    // Roll the ends down under the pauldrons even with the bow arm raised.
    const tuck=max(0,.37-z)**2;
    const across=x*(.669+.318*v+fold-.196*tuck);
    const y=2.73-.081*z-v*(.181+.168*z)+run-.024*crease*sin(pi*v)-.562*tuck;
    // The chevrons and inlaid steel project past the simple elliptical
    // throat section. Draw the lower folds over that convex chest profile.
    const sun=F.solar?.117*max(0,1-2.1*across*across):0;
    const edge=max(0,abs(across)-.353);
    const support=.883+sun-.22*across*across-.536*(y-2.22)-.61*max(0,y-2.49)+.098*edge;
    const front=z*depth;
    const delta=support+.039*crease-front;
    const lift=.5*(delta+sqrt(delta*delta+.0016))*min(1,max(0,(z-.016)*4.55));
    return [F.bulk*across,y,F.bulk*(front+lift)];
  });
  collar.material.color.multiplyScalar(.74);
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
    if(F.type===13){
      const width=.178+.149*y+.208*u;
      const x=.569+.083*u+(v-.5)*width;
      return [s*F.bulk*x,2.416+.235*y+.042*v+.034*z+fold*.42,F.bulk*(.474*z+fold-.034)];
    }
    const breadth=.17+.15*y+.148*u;
    const x=.683+.092*y+.041*u+(v-.5)*breadth;
    const height=2.39+y*(.089+fold*.52)+.115*z+.017*sin(pi*v);
    return [s*x*F.bulk,height,F.bulk*(.082+z*(.541+fold*.618)-.212*(x-.69)*z)];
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
    const lift=1.18*(1-(1-u)**11)*(1-u)**2;
    const ridge=.063*sin(v*16.3+u*2.7+.73*sin(u*9.1))+.029*sin(v*27.6-u*3.3)+.014*sin(v*42+u*5.41);
    if(full){
      // Gather under the buckle, pass over the high point of the ribs,
      // then roll around the obliques and tuck back under the belt.
      const width=.187+.246*hang+.041*lift;
      const x=.594+.201*hang+.026*lift-.025*u+(v-.5)*width-.042*u**18;
      const over=1.23*(1-(1-u)**15)*(1-u)**2.45;
      const support=.411+.394*over+.094*hang-.582*(x-.674)+.169*u**5-.312*u**27;
      const z=support+ridge*(.243+.406*hang)+.032*sin(pi*v);
      return [-x*bulk,2.416-2.419*u-.039*hang*cos(v*5)-.116*u**25,z*bulk];
    }
    const width=.225+hang*.228;
    const x=.684+.193*hang+.067*lift-.139*u+(v-.5)*width;
    const support=.627+.125*hang+.237*lift-.045*u-.354*(x-.674);
    const z=support+ridge*(.392+.608*hang)+.044*sin(pi*v);
    return [-x*bulk,2.549-2.557*u-.058*hang*cos(v*5),z*bulk];
  });
  if(full){
    // Both ends of the folded sash pass behind a gilt clasp on the yoke.
    const clamp=(u,v,d)=>[bulk*(-.761+.329*u),2.331+.095*v+.027*(1-u),
      bulk*(.565+.14*u+.029*sin(pi*u)+d)];
    const band=(material,v0,v1,d)=>F.strip(chest,material,[[v0,-.068],[v0,d],[v1,d],[v1,-.068]].map(
      ([v,z])=>F.range(F.n(12,6),(_,u)=>clamp(u,v,z))));
    band(F.brass,0,1,0);
    band(F.gold,.095,.91,.012);
    if(high)for(const u of [.119,.883])F.stud(chest,F.light,clamp(u,.507,.013),.019);
  }
  panel.userData.joint=true;
  panel.geometry.computeBoundingSphere();
  panel.geometry.boundingSphere.radius+=.29;
  const start=panel.geometry.attributes.position.array.slice();
  const inverse=new T.Quaternion(),elbow=new T.Vector3();
  for(const a of ['position','normal'])panel.geometry.attributes[a].setUsage(T.DynamicDrawUsage);
  return (t,move,attack,cast,fall,motion)=>{
    const g=panel.geometry,p=g.attributes.position;
    // As the drawing arm folds across the ribcage, the silk is gathered
    // to its inside. Use the solved elbow so release and blocks free it.
    let press=0;
    if(full){
      inverse.copy(chest.quaternion).invert();
      elbow.copy(chest.parent.parent.userData.sockets.rightElbow.position)
        .sub(chest.position).applyQuaternion(inverse);
      press=min(1,max(0,(elbow.x/bulk+1.457)*1.833))*min(1,max(0,(elbow.z-.18)*1.265));
    }
    for(let i=0;i<=rows;i++){
      const u=i/rows;
      const opened=max(0,min(1,u*13));
      const pinned=max(0,min(1,(.486-u)*5.7));
      const tension=press*opened*opened*(3-2*opened)*pinned*pinned*(3-2*pinned);
      const recoil=archer?max(0,1-abs(cast-.648-.082*u)*12):0;
      const wind=(full?.056:.025)*sin(t*3.09-u*6.4)+.04*move*sin(t*9.58-u*3.3);
      const jolt=max(0,1-abs((motion?.impactAge??1)-.037-.121*u)*7.61);
      const flick=min(.242,.161*recoil+.068*attack+wind+.178*jolt)*sin(pi*u)*(1-fall);
      const pleat=.049*sin(t*5.16-u*8.7)*sin(pi*u)*(1-fall);
      for(let j=0;j<=cols;j++){
        const k=i*(cols+1)+j;
        const spread=(.22+.78*j/cols)*flick;
        const f=j/cols-.5;
        const x=start[k*3]-spread;
        const z=start[k*3+2]+.38*spread+pleat*(j/cols)**2;
        const gather=tension*(-bulk*((solar?.527:.492)+.202*f+.046*u)-x);
        p.array[k*3]=x+gather;
        p.array[k*3+1]=start[k*3+1]+.23*spread-.123*tension*f;
        p.array[k*3+2]=z+.488*gather+tension*(.054+.019*f);
      }
    }
    p.needsUpdate=true;
    g.computeVertexNormals();
  };
}

// Width, vertical drop, train length and outward sweep are tailored to
// the hero. Keep the quivers, wheel and solar armor between the shoulders clear.
export function royalSilks(hip,chest,F,girdle){
  const {id,mid}=F,poses=girdle?[girdle]:[],attached=new Set();
  const face=silk(F,false),lining=silk(F,true);
  if(mid&&['P13','K13','P14','P16','P18','P20','P21','P22','P24','K20','K23','K24','K25'].includes(id)){
    const scarf=id==='P18'||id==='P20'||id==='K25'?lining:face;
    poses.push(chestScarf(chest,F,scarf));
  }
  const tab=(width,drop,m=face)=>poses.push(cutSilk(hip,F,m,'tab',[0,-.151,.706],0,
    width*(F.high?1.328:1.08),drop,.597,0,.36+.647*F.type));
  const skirts=(width,drop,m=face)=>{
    // Side folds leave from the rear of the belt to clear the advancing
    // thigh. The longer front panel alone passes above the knees.
    for(const s of sides)poses.push(cutSilk(hip,F,m,'skirt',[.491*s,-.188,-.192],s,width,drop,.379,.461,1.14*s));
    if(id!=='P15')poses.push(cutSilk(hip,F,m,'wrap',[0,0,0],0,2.96,.67*drop,0,0,.26));
  };
  const shoulder=(s,w,d,z,x,m=face,phase=1.27*s)=>{
    if(attached.has(s)){
      // A second, narrower end hangs inside the main train.
      x*=.63;
      d+=.74;
      z*=.82;
    }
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
