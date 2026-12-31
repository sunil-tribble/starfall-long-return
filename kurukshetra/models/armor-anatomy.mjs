import {powerGrip,palmShell,phalanx,opposedThumb} from './armor-gauntlet.mjs';
import {group,sides,pi,sin,cos} from './armor-forge.mjs';
import {archerFrame} from './armor-frame.mjs';
import {cranium} from './faces-likeness.mjs';

const relief=(value,width)=>Math.exp(-(value*value)/(width*width));

// Multiply the sculpted pigments by the pre-baked rim shadow. The indexed
// mesh is still tinted by the same complexion as the head when batched.
function tint(piece,f){
  const {position:p,color:c}=piece.geometry.attributes;
  for(let i=0;i<p.count;i++){
    const [r,g,b]=f(p.getX(i),p.getY(i),p.getZ(i));
    const ao=c.getX(i);
    c.setXYZ(i,r*ao,g*ao,b*ao);
  }
}

export function neckline(chest,F){
  const {n,high,mid,heavy,skinDetail:skin,brass,gold,light,lens,iron,ivory,shell,orb,thread,range}=F;
  if(F.type===13){
    if(high)return archerFrame(chest,F);
    // A single rigid joint per vertex in the distant field palette.
    shell(chest,skin,[[1.804,.825,.409],[2.211,.922,.354],[2.423,.791,.32],
      [2.567,.623,.285],[2.681,.337,.272,.069],[2.841,.237,.227,.083],[3.118,.18,.167,.118]],n(0,18,10));
    return;
  }
  if(!mid){
    shell(chest,skin,[[2.401,.582,.413],[2.584,.405,.341],[2.834,.245,.244,.021],[3.074,.235,.229,.047]]);
    return;
  }
  // The trapezius fans out toward the shoulder. The paired neck muscles
  // climb from either clavicle around the side of the neck to the ear.
  const width=heavy?1.078:1;
  const profile=[
    [2.418,.559,.409,-.048],[2.497,.481,.366,-.041],[2.536,.393,.326,-.034],
    [2.581,.352,.293,-.021],[2.631,.315,.272,-.014],[2.689,.277,.249,-.003],
    [2.714,.257,.235,.004],[2.737,.241,.224,.009],[2.757,.23,.218,.013],
    [2.78,.22,.213,.018],[2.806,.213,.212,.025],[2.834,.206,.212,.034],
    [2.867,.199,.214,.042],[2.902,.195,.21,.046],[2.942,.19,.207,.051],
    [2.976,.183,.194,.056],[3.018,.171,.182,.061],[3.096,.14,.154,.073],
    [3.179,.106,.127,.094],
  ];
  const middle=[0,2,4,5,8,10,13,16,18];
  const neck=shell(chest,skin,high?profile:middle.map(i=>profile[i]),n(56,17,7),([x,y,z],u,v)=>{
    const sweep=Math.acos(v)-(.337+(y-2.591)*4.191);
    const tendon=relief(sweep,.268)*relief(y-2.786,.173);
    const groove=relief(sweep+.333,.169)*relief(y-2.773,.136);
    const larynx=relief(u,.272)*Math.max(0,v);
    const band=relief(Math.abs(u)-.271,.139)*Math.max(0,v)*relief(y-2.719,.118);
    const bulge=.024*tendon-.0065*groove+.006*band+larynx*(.018*relief(y-2.717,.036)
      -.006*relief(y-2.754,.019)+.011*relief(y-2.812,.073));
    // A broad cuirass needn't have a correspondingly broad jaw. Return
    // to the anatomical width of the head above the collar.
    const top=Math.max(0,Math.min(1,(y-2.688)/.202));
    const fit=width+(1/F.bulk-width)*top*top*(3-2*top);
    return [(x+bulge*u)*fit,y,(z+bulge*v)*(1+(1/F.bulk-1)*top)];
  });
  if(high)tint(neck,(x,y,z)=>{
    const jaw=relief(y-2.848+.262*z,.104);
    const shadow=Math.max(0,Math.min(1,(y+.33*z-2.718)/.176));
    const shade=.645-.246*jaw-.261*shadow-.196*relief(y-2.596,.074);
    const fiber=.024*sin(x*64+z*28-y*13)+.013*sin(z*89-y*54);
    return [shade+fiber+.027,shade+fiber,shade+fiber-.014];
  });
  // A close-fitting torc follows the low point at the base of the throat.
  const loop=(a,dy=0,r=0)=>[width*(.313+r)*sin(a),2.726-.076*cos(a)+dy,(.299+r)*cos(a)-.009];
  thread(chest,gold,range(n(43,19,8),(_,u)=>loop(u*2*pi)),.038,n(48,24,8));
  if(high){
    thread(chest,brass,range(46,(_,u)=>loop(u*2*pi,-.048,.017)),.034,52);
    thread(chest,light,range(35,(_,u)=>loop((u-.5)*pi,.026,.006)),.008,36);
    for(let i=-8;i<=8;i++){
      const a=i*.169;
      const link=group(chest,loop(a,-.008,.043),[0,a,0]);
      const pearl=i%4===0;
      orb(link,pearl?iron:brass,[0,0,0],.034,.039,.02,7);
      orb(link,pearl?lens:ivory,[0,.006,.015],.023,.031,.017,7);
    }
    return throat(neck,F.bulk,cranium(F.id)[0]);
  }
}

// Blend the upper neck into the head frame above the collar. Every row
// keeps its radius under twist, unlike linear blends of vertex positions.
// Keep rest data separately because the detail bake clones each geometry.
function throat(mesh,width,jaw){
  const T=globalThis.THREE;
  const turn=new T.Quaternion(),q=new T.Quaternion();
  const inv=new T.Quaternion(),p=new T.Vector3(),offset=p.clone();
  const intoHead=new T.Quaternion(),local=p.clone(),under=p.clone();
  const {position,normal}=mesh.geometry.attributes;
  const rest=position.array.slice(),normals=normal.array.slice();
  const weights=new Float32Array(position.count);
  const flex=new Float32Array(position.count),rise=new Float32Array(position.count);
  for(let i=0;i<weights.length;i++){
    const y=position.getY(i),z=position.getZ(i),x=position.getX(i);
    const f=Math.max(0,Math.min(1,(y-2.681)/.326));
    weights[i]=f*f*(3-2*f);
    flex[i]=relief(Math.abs(x)-.162,.071)*relief(y-2.789,.081);
    rise[i]=relief(x,.081)*relief(y-2.733,.064)*Math.max(0,z*4);
  }
  mesh.userData.joint=true;
  return (head,chest,t,cast,m)=>{
    const {position,normal}=mesh.geometry.attributes;
    inv.copy(chest.quaternion).invert();
    turn.multiplyQuaternions(inv,head.quaternion);
    intoHead.copy(turn).invert();
    offset.copy(head.position).applyQuaternion(inv);
    offset.set(offset.x,offset.y-2.781,offset.z-.154);
    const strain=Math.max(m?.strain??0,m?.brace??0,m?.shock??0);
    const breath=.0042*sin(t*2.29+cast)+.006*strain-.006*(m?.exhale??0);
    let last=-1;
    for(let i=0;i<weights.length;i++){
      const f=weights[i];
      if(f===0)continue;
      if(f!==last)q.identity().slerp(turn,f);
      last=f;
      // Twist in the head's frame. Undo the trunk's nonuniform scale
      // first so a turn never pulls the far tendon through the cheek.
      const k=i*3,tension=.009*strain*flex[i];
      p.set((rest[k]+tension*normals[k])*width,rest[k+1]-2.781+breath*rise[i],
        (rest[k+2]+tension*normals[k+2]+breath*rise[i])*width-.154).applyQuaternion(q);
      p.addScaledVector(offset,f);
      position.setXYZ(i,p.x/width,p.y+2.781,(p.z+.154)/width);
      local.copy(p).sub(offset).applyQuaternion(intoHead);
      p.set(normals[k]/width,normals[k+1],normals[k+2]/width).applyQuaternion(q);
      // Follow the under-jaw slope through a turn. This cross-section
      // approximates the submental curve of the head in its own space.
      const x=local.x/jaw,run=.043-local.z,arc=Math.sqrt(run*run+.0011);
      const floor=-.013+x*x*(1.898+6.56*x*x)+.446*(run+arc);
      const edge=Math.max(0,Math.min(1,1-(floor-local.y)/.097));
      if(edge){
        under.set(x*(3.796+26.24*x*x)/jaw,-1,-.446*(1+run/arc)).normalize().applyQuaternion(turn);
        p.lerp(under,.751*edge*edge*(3-2*edge));
      }
      p.set(p.x*width,p.y,p.z*width).normalize();
      normal.setXYZ(i,p.x,p.y,p.z);
    }
    position.needsUpdate=normal.needsUpdate=true;
  };
}

export function upperArm(g,s,F){
  const {n,mid,high,heavy,archer,skinDetail,brass,gold,accent,light,shell,thread,range}=F;
  // The bend plane of the chain points along +Z. Put the two biceps heads
  // on the opposite side, crossing under the anterior edge of the deltoid.
  const mass=heavy?1.21:F.shade?.79:archer?.932:1;
  const radius=y=>.226+.108*relief(y+.619,.474)+.109*relief(y+.081,.237)
    -.033*relief(y+.537,.084)-.061*relief(y+1.351,.092)-.084*relief(y-.222,.116);
  const run=range(n(33,10,7),(_,t)=>{
    const y=-1.347+t*1.532,r=radius(y);
    return [y,r,r+.012,-.019*relief(y+.718,.381)];
  });
  const vessel=(a,y)=>relief(a-1.908-.422*(y+.873)-.052*sin(17*y+s),.078)*relief(y+.879,.247);
  const muscle=shell(g,skinDetail,run,n(44,12,7),([x,y,z],u,v)=>{
    const a=Math.atan2(s*u,v),twist=.468*(y+.796);
    const along=(centre,width)=>Math.exp((cos(a-centre)-1)/(width*width));
    const long=along(2.684+twist,.381)*relief(y+.817,.257);
    const short=along(-2.71+twist,.457)*relief(y+.751,.302);
    const lateral=along(.871-twist,.381)*relief(y+.832,.273);
    const triceps=along(-.211+twist,.576)*relief(y+.652,.426);
    const brachialis=along(1.967+twist,.31)*relief(y+.958,.203);
    const deltoid=along(1.339,.818)*relief(y+.238-.228*(v-.2)**2,.257);
    const tendon=along(2.943,.298)*relief(y+1.143,.172);
    const groove=along(1.543+twist,.141)*relief(y+.871,.281);
    const crest=.069*long+.054*short+.04*lateral+.054*triceps+.04*brachialis
      +.05*deltoid+.018*tendon-.023*groove;
    const inset=relief(y+.52-.021*s*u,.112);
    const shape=mass*crest*(1-.78*inset)+(high?.008*vessel(a,y):0);
    return [x+u*shape,y,z+v*shape];
  });
  if(high)tint(muscle,(x,y,z)=>{
    const a=Math.atan2(x*s,z),vein=vessel(a,y);
    const occlusion=.974-.239*relief(y+1.302,.115)-.362*relief(y+.529-.021*sin(a),.123)
      -.067*relief(a-1.544-.468*(y+.796),.152)*relief(y+.871,.267);
    return [occlusion-.144*vein,occlusion-.05*vein,occlusion-.017*vein];
  });
  const at=(a,y,d=0)=>[(.361+d)*sin(a),y+.021*s*sin(a),(.371+d)*cos(a)-.018];
  if(!high){
    shell(g,gold,[[-.612,.366,.385,-.016],[-.441,.352,.368,-.016]],n(24,10,6));
    if(mid)shell(g,brass,[[-.629,.341,.36,-.012],[-.585,.372,.397,-.018]]);
    return;
  }
  // A chased armband bears against the compressed waist of the muscle.
  // Raised beads and the boss sit on that same elliptical course.
  const course=[[-.621,-.042],[-.609,.009],[-.58,.018],[-.542,.019],[-.47,.015],[-.451,.002],[-.436,-.048]];
  F.strip(g,F.solar?brass:accent,course.map(([y,d])=>range(32,i=>at(i*pi/16,y,d))),true);
  for(const sign of sides)thread(g,gold,range(33,(_,t)=>at(t*2*pi,-.531+.065*sign,.016)),.014,32);
  for(let i=0;i<20;i++){
    const a=pi*i*.1;
    const bead=group(g,at(a,-.531,.02),[0,a,0]);
    if(i%5===0&&F.device==='beads')F.orb(bead,light,[0,0,0],.049,.051,.033,7);
    else F.stud(bead,i%2?gold:brass,[0,0,0],.033);
  }
  const yaw=1.316*s, clasp=group(g,at(yaw,-.54,.03),[0,yaw,0]);
  F.ring(clasp,brass,[0,0,0],.106,.022,undefined,16);
  F.ring(clasp,light,[0,0,.017],.082,.009,undefined,16);
  F.rosette(clasp,[0,0,.019],.075);
  return contraction(muscle,s);
}

// Derive a contracted shape once. The brass band never scales with the
// muscle, and the tendon narrows as the two heads shorten towards it.
function contraction(mesh,s){
  const {position,normal}=mesh.geometry.attributes;
  const rest=position.array.slice(),normals=normal.array.slice();
  mesh.userData.joint=true;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const span=relief(y+.807,.148),crease=relief(y+1.109,.098);
    const biceps=relief(x*s-.036,.259)*Math.max(0,-z);
    const triceps=relief(x*s-.031,.244)*Math.max(0,z);
    position.setXYZ(i,x*(1+.082*span-.048*crease),y+.073*span*biceps,
      z-(.237*span-.108*crease)*biceps-.044*span*triceps);
  }
  mesh.geometry.computeVertexNormals();
  const delta=position.array.map((v,i)=>v-rest[i]),slope=normal.array.map((v,i)=>v-normals[i]);
  let last=-1;
  return (lengthSq,load)=>{
    // Squared shoulder-wrist distance varies linearly with elbow cosine.
    const f=Math.min(1,.68*Math.max(0,(7.065-lengthSq)/5.95)+.32*load);
    if(f===last)return;
    last=f;
    const {position:p,normal:n}=mesh.geometry.attributes;
    for(let i=0;i<rest.length;i++){
      p.array[i]=rest[i]+f*delta[i];
      n.array[i]=normals[i]+f*slope[i];
    }
    p.needsUpdate=n.needsUpdate=true;
  };
}

// The wrist and nock share an origin. The free hand opens from the
// knuckle row while the weapon hand keeps its proximal pads planted.
export function fingers(g,s,open,F){
  const palm=group(g);
  palm.scale.x=s;
  const draw=F.archer&&F.id!=='K03'&&s<0;
  const reins=F.id==='P16';
  if(!open&&!draw&&!reins)return powerGrip(palm,s,F);
  const spans=draw?[.182,.129,.114]:open?[.178,.129,.113]:[.149,.156,.121];
  const lengths=draw?[.962,1.063,.965,.798]:[1,1.072,.991,.793];
  const x=[-.16,-.046,.069,.173];
  const y=draw?[.104,-.148,-.248,-.338]:[.16,.046,-.074,-.18];
  // The nock stays on the wrist socket. Cant the glove across it so
  // the three bearing pads follow the two slopes of the drawn string.
  if(draw){
    palm.scale.set(s*.951,.812,.911);
    palm.rotation.set(.212,.214,-.155);
  }
  const moves=[];
  const inv=palm.quaternion.clone(),plane=inv.clone();
  const palmPlane=palm.rotation.clone();
  const axis=palm.position.clone(),point=axis.clone(),travel=axis.clone();
  const extension=F.solar?[.985,.876,.602,.159]:[1,.915,.714,.486];
  palmShell(palm,open,draw,false,F);
  for(let i=0;i<4;i++){
    // Oppose the index above the nock. Keep an empty channel to the
    // middle finger below so the vanes can pass during release.
    const root=open?[x[i],-.014*Math.abs(i-1),[.141,.156,.136,.098][i]]:
      draw?[[.171,.191,.158,.129][i],y[i],[-.046,-.042,-.046,-.092][i]]:[.183-.013*Math.abs(i-1),y[i],.032];
    const length=lengths[i],r=(draw?.052:.057)*length**.58;
    const a=group(palm,root,undefined,true);
    const b=group(a,[0,0,spans[0]*length],undefined,true);
    const c=group(b,[0,0,spans[1]*length],undefined,true);
    a.name=['Index','Middle','Ring','Little'][i];
    // Keep the little finger folded under the ring finger by scaling
    // the entire chain from its root, including both hinge offsets.
    if(draw&&i===3)a.scale.set(.793,.918,.865);
    for(const [k,node] of [a,b,c].entries()){
      phalanx(node,r*(1-.061*k),spans[k]*length,k,open?-pi/2:0,F,draw);
    }
    const f=i-1.5;
    // The index clears the shaft, middle and ring reach under it,
    // and the little finger folds back into the heel without pulling.
    const rake=[-.277,-.217,-.159,-.217][i];
    const base=[-.287,-.492,-.399,-.621][i];
    const hinge=[-1.252,-.98,-.996,-1.43][i];
    const hook=[-1.287,-1.176,-1.178,-1.267][i];
    const raise=[-.223,-.151,-.221][i],cant=[-.028,-.148,-.172][i];
    const close=[-2.784,-2.85,-2.268][i],unwind=[.906,1.015,.622][i];
    // The cord clears all three pads in one stroke. The index extends
    // first while the middle joint stays bent below the departing shaft.
    const recoil=[.301,.339,.33][i],arc=[-1.017,-1.085,-.831][i],tip=[-.327,-.392,-.226,hook][i];
    const lag=[-.91,.92,.26][i];
    const pinch=[.007,.009,.024][i];
    const rollIn=[-.121,.155,.011][i];
    const closeRow=[-.036,.061,.038,.027][i];
    const relax=[.271,.461,.591,.664][i]*(F.solar?1.14:1);
    const pressure=[.082,.109,.071,0][i];
    const gather=[-.031,-.128,.079,.159][i];
    const start=[0,.158,.458,.599][i],peak=[.353,.718,.997,1][i];
    moves.push((amount,load,strings,peel,bearing,slipOff,settle,cup)=>{
      if(draw){
        // Stagger the outward stroke only. On return the whole hand
        // cups the cord together, without running the ripple backwards.
        const delay=start*peel;
        const t=Math.max(0,Math.min(1,(amount-delay)/(1+(peak-1)*peel-delay)));
        // The string straightens the tip first. After the hand has
        // passed the ear the knuckles droop back into a loose hook.
        const free=t*t*(3-2*t),spread=free*extension[i];
        // The little finger recoils first. The index follows after the
        // wrist has cleared the cheek, with the middle pair between.
        const recover=settle*(1+.52*f*(1-settle));
        const drift=relax*spread*recover;
        const hold=(1-free)*load,slip=1-(1-spread)**2;
        const curl=(rake+(i===0?.066:i===1?-.049:0)*hold)*(1-spread);
        const roll=(i===1?-.194:i===2?-.096:i===3?-.117:.023)*(1-spread);
        // The departing string has already straightened the last joint.
        // Carry that angle into the free arc instead of hooking it twice.
        const pitch=gather*spread+curl;
        const knuckle=i===3?base:base+(.132-base)*peel;
        a.rotation.set(pitch,knuckle*(1-spread)+.032*spread-.032*hold-.496*drift,roll,'XYZ');
        b.rotation.set(.043*f*spread,hinge*(1-spread)-.184*spread-.071*hold-drift,0);
        c.rotation.y=(hook+(tip-hook)*peel)*(1-slip)-.095*slip-.092*hold-.64*drift*recover;
        const squeeze=load*(1-peel)**2;
        // The index unloads before the other pads. Use the compressed
        // radius in the contact solve below without shortening any bone.
        const flatten=pressure*load*(1-peel)**(2.3-.54*i)*bearing;
        c.scale.set(1-flatten,1+.57*flatten,1);
        // Keep the knuckle row gathered as the pad unloads. Only
        // the tips need to separate to let the vanes pass.
        const pinchOff=(i===0?.215:.516)*load*peel*(1-cup)*bearing;
        a.position.y=y[i]+closeRow*(squeeze*bearing+cup*(1-.115*spread)+pinchOff);
        if(i===3||!bearing)return;

        // Work in the plane of the finger. Tilt the hinge row so the
        // index bears over the nock and the other two pads wrap under it.
        const cord=strings[i===0?1:0];
        const lift=raise+pinch*squeeze,tilt=cant+rollIn*(squeeze+.63*cup);
        plane.setFromEuler(palmPlane.set(lift,0,tilt,'XZY')).invert();
        axis.set(0,1,0).applyQuaternion(cord.quaternion).applyQuaternion(inv)
          .divide(palm.scale).applyQuaternion(plane);
        point.copy(travel).sub(a.position).applyQuaternion(plane);
        const across=Math.max(.55,axis.y);
        point.addScaledVector(axis,-point.y/across);
        // Offset the distal axis by the compressed leather and half the
        // cord. On an oblique string its tangent runs across the pad.
        const angle=close+unwind*peel+.272*(1-load)*(1-peel)-.208*cup;
        const u=sin(angle),v=cos(angle);
        const slope=(axis.x*v-axis.z*u)/across;
        const seat=.86*r*(1-flatten)+.0098+.0028*peel,offset=seat*Math.sqrt(1+slope*slope);
        const along=spans[2]*length*(.56+.172*peel);
        const dx=point.x+offset*v-along*u,dz=point.z-offset*u-along*v;
        // The two remaining lengths close the triangle from knuckle
        // to distal joint. Keep the palm and all three bones rigid.
        const L=b.position.z,M=c.position.z;
        const bend=-Math.acos(Math.max(-1,Math.min(1,(dx*dx+dz*dz-L*L-M*M)/(2*L*M))));
        const pivot=Math.atan2(dx,dz)-Math.atan2(M*sin(bend),L+M*cos(bend));
        bearing+=lag*slipOff*bearing*(1-bearing);
        const blend=(from,to,off=to)=>from+(to+(off-to)*slipOff-from)*bearing;
        a.quaternion.slerp(plane.setFromEuler(palmPlane.set(lift,pivot+(recoil-pivot)*slipOff,tilt,'XZY')),bearing);
        b.rotation.set(b.rotation.x*(1-bearing),blend(b.rotation.y,bend,arc),0);
        c.rotation.y=blend(c.rotation.y,Math.min(-.081,angle-pivot-bend),tip);
      }else if(open){
        // Reach with the index, then fan out from the palm. The last
        // joint trails the middle joint instead of snapping straight.
        const t=Math.max(0,Math.min(1,(amount-.088*i)/(1-.088*i)));
        const fan=t*(2-t)*(1-.056*i);
        a.rotation.set(-.24-.064*i+.422*fan,.101*f+.169*f*fan,.042*f*fan);
        b.rotation.x=-.497-.09*i+.541*t*(1-.056*i);
        c.rotation.x=-.518-.056*i+.455*t*t*(1-.056*i);
      }else{
        const spread=Math.max(0,amount-.075*i)*(1-.081*i)/(1-.075*i);
        a.rotation.set(f*.157*spread,-.267+.276*spread,0);
        b.rotation.y=-1.115+.826*spread;
        c.rotation.y=-1.071+.789*spread;
      }
    });
  }
  const thumb=opposedThumb(palm,open,draw,F);
  return (amount,load=0,strings,peel=0,bearing=0,settle=0,cup=0)=>{
    let slipOff=0;
    if(bearing){
      // Only follow the first few millimetres of travel. The string
      // rolls out of the hook well before the shaft reaches brace.
      inv.multiplyQuaternions(g.quaternion,palm.quaternion).invert();
      travel.subVectors(strings[0].position,g.position);
      // On the return stroke the fingers are already curling inward.
      // Following the receding string here would replay the release.
      slipOff=peel?Math.min(1,Math.max(0,(travel.length()-.008)/.067)):0;
      travel.clampLength(0,.016).applyQuaternion(inv).divide(palm.scale);
    }
    for(const move of moves)move(amount,load,strings,peel,bearing,slipOff,settle,cup);
    thumb(amount,load,settle);
  };
}
