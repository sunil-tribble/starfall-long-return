// A continuous sternum, shoulder girdle and upper arms fitted to the
// same sockets as the armor, weapon grips and animation.
import {vertices,influence,quads} from './armor-frame-template.mjs';
import {group,sides,sin,cos,pi,tau} from './armor-forge.mjs';

export function armSize(F){
  return F.device?F.bulk:F.heavy?1.229:F.shade?.897:1;
}

const T=globalThis.THREE;
const bell=x=>Math.exp(-x*x);
function smooth(a,b,x){
  const u=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return u*u*(3-2*u);
}

function unpack(data){
  return Uint8Array.from(atob(data),c=>c.charCodeAt(0));
}

// The centreline is welded, including the vertices that curve forwards
// from the spine under the jaw. Mirror winding to keep the skin front-facing.
let surface;
function topology(){
  if(surface)return surface;
  const points=new Int16Array(unpack(vertices).buffer);
  const weights=unpack(influence),faces=new Uint16Array(unpack(quads).buffer);
  const half=points.length/3,mirror=new Uint16Array(half),index=[];
  let count=half;
  for(let i=0;i<half;i++)mirror[i]=points[3*i]===0?i:count++;
  for(let i=0;i<faces.length;i+=4){
    const a=faces[i],b=faces[i+1],c=faces[i+2],d=faces[i+3];
    index.push(a,b,c,a,c,d,mirror[a],mirror[c],mirror[b],mirror[a],mirror[d],mirror[c]);
  }
  return surface={points,weights,mirror,count,half,index};
}

function humerus(s,bulk){
  // The A-pose bends towards +Z in chest space. In the solved arm frame
  // +Z points to the outside of the elbow, opposite the biceps.
  const origin=new T.Vector3(1.082*s*bulk,2.326,0);
  const bind=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
    new T.Vector3(-.7513,-.66*s,0),new T.Vector3(-.66*s,.7513,0),new T.Vector3(0,0,-1)
  )).normalize().invert();
  const shift=origin.clone(),rotation=bind.clone();
  let flex;
  function pose({upper,hand},inverse,load){
    shift.copy(upper.position).applyQuaternion(inverse).sub(origin);
    rotation.multiplyQuaternions(inverse,upper.quaternion).multiply(bind);
    const reach=upper.position.distanceToSquared(hand.position);
    flex=.72*smooth(7.06,1.17,reach)+.28*load;
  }
  const q=new T.Quaternion();
  function draw(p,travel,turn,bulge){
    p.sub(origin);
    p.z+=flex*bulge;
    // Interpolating the rotation about the moving socket preserves the
    // deltoid's volume when the drawing arm reaches across the rib cage.
    if(turn===1)p.applyQuaternion(rotation);
    else if(turn)p.applyQuaternion(q.identity().slerp(rotation,turn));
    p.add(origin).addScaledVector(shift,travel);
  }
  return {pose,draw};
}

// Area-weighted normals for the moving, indexed skin. Work in the
// packed buffers because every vertex is shared across several faces.
export function skinNormals(geometry){
  const {position,normal}=geometry.attributes;
  const p=position.array,n=normal.array,tri=geometry.index.array;
  n.fill(0);
  for(let i=0;i<tri.length;i+=3){
    const a=3*tri[i],b=3*tri[i+1],c=3*tri[i+2];
    const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
    const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
    const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;
    n[a]+=x;n[a+1]+=y;n[a+2]+=z;
    n[b]+=x;n[b+1]+=y;n[b+2]+=z;
    n[c]+=x;n[c+1]+=y;n[c+2]+=z;
  }
  for(let i=0;i<n.length;i+=3){
    const x=n[i],y=n[i+1],z=n[i+2];
    const length=Math.sqrt(x*x+y*y+z*z)||1;
    n[i]=x/length;n[i+1]=y/length;n[i+2]=z/length;
  }
  normal.needsUpdate=true;
}

export function shoulderFrame(trunk,F){
  const {points,weights,mirror,count,half,index}=topology();
  const rest=new Float32Array(count*3),colors=new Float32Array(rest.length);
  const grip=new Float32Array(half),neck=new Float32Array(half),breath=new Float32Array(half);
  const {bulk,solar,heavy,elder,hero}=F;
  const girth=F.type===13?1:armSize(F);
  // Mace fighters carry weight in the rear deltoid and triceps. The
  // smaller scouts and the elder have a leaner shoulder and longer tendon.
  const muscle=heavy?(F.K?.88:1):F.shade?-.64:elder?-.8:(girth-1)*1.3;
  const trapezius=heavy?.056:F.shade||elder?-.021:.066*(girth-1);
  const bind=sides.map(s=>humerus(s,bulk));
  for(let i=0;i<half;i++){
    const u=points[3*i]/8192, y=points[3*i+1]/8192, v=points[3*i+2]/8192;
    const along=.66*(u-1.082)-.7513*(y-2.326);
    const side=.7513*(u-1.082)+.66*(y-2.326);
    const arm=weights[i*2+1]/255;
    const height=smooth(2.447,2.971,y)*smooth(.586,.218,u);
    neck[i]=height;
    // Keep the narrow armband's course fixed. The two heads shorten
    // towards it with greater excursion on the inside of a bent elbow.
    const belly=bell((along-.831)/.184)*bell((side-.017)/.17);
    const biceps=smooth(.008,.206,v)*belly;
    const crease=bell((along-1.084)/.104)*smooth(.024,.221,v);
    grip[i]=arm*girth*((.054+.009*muscle)*biceps-.016*crease-.011*smooth(-.016,-.216,v)*belly);
    const jaw=smooth(2.671,2.997,y+.29*v)*height;
    const notch=bell((y-2.458)/.079)*bell(u/.12)*smooth(.09,.267,v);
    const tendon=bell((u-.15)/.048)*bell((y-2.713)/.106)*smooth(.072,.28,v);
    breath[i]=.0069*tendon+.0071*bell(u/.071)*bell((y-2.705)/.067)*smooth(.166,.279,v);
    const band=bell((along-.536)/.104)*arm;
    const vessel=bell((side-.129-.042*sin(11*along))/.031)*bell((along-.824)/.274)*smooth(.126,.234,v)*arm;
    const shade=.864-.478*jaw-.17*notch+.039*tendon-.295*band
      -.138*arm*smooth(1.033,1.217,along)-.12*bell((u-.891)/.247)*bell((y-2.323)/.321);
    const tint=solar?.946:1;
    // Size the cross-section in the oblique bind frame. Scaling the
    // whole A-pose would lengthen the humerus and unseat the elbow.
    const trap=trapezius*bell((u-.48)/.31)*bell((y-2.561)/.146)*smooth(.32,-.15,v);
    const fullness=muscle*(.089*bell((along-.803)/.2)*smooth(-.02,-.19,v)
      +.062*bell((along-.183)/.21));
    const width=girth-1+fullness*smooth(.07,.165,Math.abs(along-.533));
    const transverse=side*arm*width;
    const x=u+(bulk-1)*((1-height)*u+arm*(1.082-u))+.7513*transverse;
    const depth=(bulk-1)*(1-height);
    const z=v*(1+depth+(F.type===13?0:arm*(width-depth)));
    // The closed infantry suits show a padded lining from the helmet
    // down to the sleeves. Gather the fabric on the moving neck itself.
    const lining=hero?0:bell((y-2.603)/.22)*smooth(.88,.24,u);
    const seam=sin(57*y-8*v-5*u)*lining;
    const padding=1+.056*lining+.031*seam;
    for(const k of [i,mirror[i]]){
      rest.set([(i===k?x:-x)*padding,y+.66*transverse+trap,z*padding],3*k);
      if(hero)colors.set([(shade+.027-.108*vessel)*tint,shade-.033*vessel,shade-.018],3*k);
      else colors.fill(1.37*shade+.27*seam,3*k,3*k+3);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position',new T.BufferAttribute(rest.slice(),3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('normal',new T.BufferAttribute(new Float32Array(rest.length),3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  geo.boundingSphere=new T.Sphere(new T.Vector3(0,2,0),3.12);
  const mesh=F.mesh(trunk,hero?F.skinDetail:F.dark,geo);
  mesh.userData.joint=true;
  mesh.name=F.id+' shoulder girdle';
  // Coordinates include the suit width already. Undo its nonuniform
  // scale before solving the shoulders and head in the same chest frame.
  mesh.scale.set(1/bulk,1,1/bulk);
  const inverse=new T.Quaternion(),turn=inverse.clone(),q=inverse.clone();
  const p=new T.Vector3(),pivot=new T.Vector3(0,2.781,.154),slide=p.clone();
  return (head,chest,t,cast,motion,arms,pressure)=>{
    inverse.copy(chest.quaternion).invert();
    turn.multiplyQuaternions(inverse,head.quaternion);
    slide.copy(head.position).applyQuaternion(inverse).sub(pivot);
    bind[0].pose(arms[0],inverse,pressure);
    bind[1].pose(arms[1],inverse,pressure);
    const inhale=.57*sin(t*2.29+cast)+.68*(motion?.strain??0)-.54*(motion?.exhale??0);
    // The contact bake clones every geometry after the initial pose.
    // Reacquire its live attributes, retaining one immutable rest surface.
    const {position}=mesh.geometry.attributes,xyz=position.array;
    for(let i=0;i<half;i++){
      const travel=weights[2*i]/255,swing=weights[2*i+1]/255;
      const w=neck[i];
      // Rigid sternum vertices retain their rest position in every
      // clone. The neck and both arms still deform each frame.
      if(!travel&&!w)continue;
      if(w)q.identity().slerp(turn,w);
      for(let j=0;j<2;j++){
        const k=j?i:mirror[i];
        if(k===i&&!j)continue;
        const at=3*k;
        p.set(rest[at],rest[at+1],rest[at+2]);
        if(travel)bind[j].draw(p,travel,swing,grip[i]);
        if(w){
          p.z+=inhale*breath[i];
          p.sub(pivot).applyQuaternion(q).add(pivot).addScaledVector(slide,w);
        }
        xyz[at]=p.x;xyz[at+1]=p.y;xyz[at+2]=p.z;
      }
    }
    position.needsUpdate=true;
    skinNormals(mesh.geometry);
  };
}

// A gold-lined bajuband sits in the fitted depression just below the
// deltoid. The two raised edges carry the polished wear of a sliding cuff.
export function armlet(parent,s,F){
  const {range,n,strip,thread,gold,brass,accent,light}=F;
  const girth=F.type===13?1:armSize(F);
  const ring=(a,y,r=0)=>[(.233+r)*girth*sin(a),y,(.254+r)*girth*cos(a)];
  const course=[[-.607,-.027],[-.598,.011],[-.588,.023],[-.565,.022],[-.509,.02],
    [-.487,.022],[-.473,.012],[-.461,-.02]];
  const m=n(42,16,8);
  strip(parent,accent,(F.high?course:[course[1],course[5]]).map(([y,r])=>range(m,i=>ring(tau*i/m,y,r))),true);
  if(!F.mid)return;
  for(const sign of sides){
    const path=range(m+1,(_,t)=>ring(tau*t,-.534+.049*sign,.021));
    thread(parent,gold,path,.012,m);
  }
  if(!F.high)return;
  for(let i=0;i<16;i++){
    const a=i*pi/8;
    const clasp=group(parent,ring(a,-.534,.021),[0,a,0]);
    if(i%4===0){
      F.ring(clasp,brass,[0,0,0],.055,.013,undefined,16);
      F.ring(clasp,light,[0,0,.009],.042,.005,undefined,16);
      F.rosette(clasp,[0,0,.013],.039);
    }else{
      const angle=F.solar?-.57*s:.57*s;
      F.leaf(clasp,gold,[0,-.027,0],.058,.014,angle);
      F.leaf(clasp,brass,[0,.027,0],.058,.014,angle+pi);
    }
  }
}
