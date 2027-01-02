import {ready,reaction,fallPose,recover,sightline} from './armor-duel.mjs';
import {heroHead,soldierHead} from './faces.mjs';
import {castHead} from './cast-heads.mjs';
import {maceGesture} from './faces-expression.mjs';
import {bowRig} from './armor-archery.mjs';
import {ease,performanceFor} from './armor-casts.mjs';
import {forge,group,sides,vec,pi,sin,cos} from './armor-forge.mjs';
import {helmet} from './armor-helmets.mjs';
import {cuirass,pauldron,backRig} from './armor-body.mjs';
import {banners,regalia} from './armor-drapery.mjs';
import {burden} from './armor-burdens.mjs';
import {arm,leg} from './armor-limbs.mjs';
import {carry,clavicle,alignHead} from './armor-motion.mjs';
import {troopMotion} from './troop-motion.mjs';
import {blade as talwar,buckler,sceptre} from './armor-arsenal.mjs';
import {crossbow,gada,mystic,quiver,shield,spear,sword} from './armor-weapons.mjs';

const T=globalThis.THREE;
// A casting supplies its own body. Then only the pivots, the weapons, the
// hands around them and a champion's head are built here. In the ranks a
// casting keeps its own hands too.
const still=()=>{};
export function build(id,detail=2,bare=false){
  const F=forge(id,detail);
  F.bare=bare;
  const {hero,type,K,shade,heavy,archer,n,weapon,bulk}=F;
  const staff=id==='K21',pole=weapon==='spear'||staff,blade=weapon==='sword';
  const guard=id==='P20'||id==='K22'||id==='P25'||id==='K20';
  const drawn=archer&&id!=='K03', conjurer=id==='K16'||type===5, reins=id==='P16';
  const root=new T.Group();
  root.name=id;
  const joint=(parent,p)=>group(parent,p,undefined,true);
  const body=joint(root),hip=joint(body),chest=joint(body);
  const head=joint(body,[0,2.806,.112]);
  const trunk=group(chest);
  trunk.scale.set(bulk,1,bulk);
  const fitBody=bare?null:cuirass(trunk,F);
  if(bare&&id==='P13')quiver(group(trunk,[0,.06,-.16]),F);
  if(!bare&&(type===5||id==='K16'))backRig(trunk,F);
  const face=hero?castHead(id,detail)??heroHead(id,detail):bare?new T.Group():soldierHead(id,detail);
  head.add(face);
  if(face.userData.wear){
    face.userData.wear(chest,[0,2.781,.154]);
    root.userData.portrait=face;
  }
  const crest=hero||bare?null:helmet(head,F);
  const silks=!bare?regalia(hip,chest,F):hero?burden(chest,F)||still:banners(hip,chest,F);
  const legs=sides.map(s=>leg(root,s,F));
  const arms=sides.map(s=>{
    const open=conjurer||(s===1&&(staff||id==='P23'));
    const handRig=arm(body,s,open,F);
    const shoulder=joint(body);
    const articulate=bare?null:pauldron(shoulder,s,F);
    const socket=vec([1.082*bulk*s,2.326,0]);
    const guide=vec([s,-1,-.6]);
    return {...handRig,shoulder,socket,guide,articulate,s};
  });
  const [right,left]=arms;
  if(bare)root.userData.hands=arms.map(a=>a.grip);
  const R=right.hand,L=left.hand;
  const wheels=[];
  const castPose=hero?performanceFor(F):null;
  const rankPose=hero?null:troopMotion(F,body,hip,chest,head,right,left);
  const axis=new T.Vector3(), delta=new T.Vector3(), inverse=new T.Quaternion();
  const sockets={right:R,left:L,head,chest:group(chest,[0,1.945,.761]),weapon:R,tip:R};
  sockets.rightShoulder=right.upper;
  sockets.rightElbow=right.lower;
  sockets.leftShoulder=left.upper;
  sockets.leftElbow=left.lower;
  root.userData.sockets=sockets;
  root.userData.frame={hip,chest,head,
    armR:right.upper,foreR:right.lower,handR:R,thighR:legs[0].thigh,shinR:legs[0].shin,footR:legs[0].foot,
    armL:left.upper,foreL:left.lower,handL:L,thighL:legs[1].thigh,shinL:legs[1].shin,footL:legs[1].foot,
    padR:right.shoulder,padL:left.shoulder};
  if(!hero){
    chest.userData.rankRole='chest';
    head.userData.rankRole='head';
    L.userData.rankRole=R.userData.rankRole='hand';
  }
  const bowPose=drawn?bowRig(body,left,right,F,sockets):null;
  const support=id==='K03'?crossbow(R,F):null;
  if(support)sockets.muzzle=group(R,[0,.204,2.1]);
  if(id==='P02'||id==='P15')shield(L,F);
  if(type===2||shade)sword(R,F);
  if(id==='K02'||shade)sword(L,F);
  if(guard)buckler(L,F);
  if(blade){
    sockets.weapon=sockets.tip=talwar(R,F);
    if(id==='P21'||id==='K24')sockets.parry=talwar(L,F,true);
  }
  if(staff){
    sockets.weapon=sockets.tip=sceptre(R,F);
  }else if(pole){
    spear(R,F);
    sockets.tip=group(R,[0,5.062,0]);
    if(id!=='P15')sockets.weapon=sockets.tip;
  }
  if(heavy){
    gada(R,F);
    sockets.tip=sockets.weapon=group(R,[0,3.17,0]);
  }
  if(conjurer){
    wheels.push(mystic(R,F));
    sockets.tip=sockets.weapon=wheels[0];
    if(id==='K16'||id==='K05')wheels.push(mystic(L,F));
    if(id==='P05'){
      for(let i=0;i<n(5,3,1);i++){
        const h=joint(body);
        F.orb(h,F.gold,[0,0,0],.298,.078,.176);
        F.orb(h,F.lens,[0,-.028,0],.217,.077,.125);
        F.ring(h,F.light,[0,0,0],.205,.019,[pi/2,0,0]);
        wheels.push(h);
      }
    }
  }
  if(reins){
    sockets.tip=sockets.weapon=group(R,[0,.21,.153]);
    for(const {hand,s} of arms){
      // Pass the bar through the fist. Both lines leave outside the
      // knuckles and close on opposite ends of a single swivel.
      F.rod(hand,F.leather,[0,-.307,.045],[0,.305,.045],.073);
      const end=group(hand,[.169*s,-.187,1.553]);
      F.rod(end,F.gold,[0,-.128,0],[0,.128,0],.033,.033,6);
      for(const strand of sides){
        const y=.268*strand;
        F.rod(hand,F.gold,[0,y-.032,.045],[0,y+.032,.045],.091);
        const path=[[0,y,.074],[.029*s,y,.238],[.111*s,.179*strand-.147,.629],
          [.204*s,.129*strand-.221,1.121],[.169*s,.109*strand-.187,1.553]];
        F.thread(hand,F.energy,path,.018,n(21,8,4));
        if(F.mid){
          F.seal(hand,[0,y,.132],.071);
          F.ring(end,F.brass,[0,.111*strand,0],.041,.013,[pi/2,0,0],12);
        }
        if(F.high){
          F.thread(hand,F.light,path.map(([x,y,z])=>[x+s*.018,y,z]),.006,21);
          F.horn(hand,F.brass,path.slice(0,3),[.053,.034,.012],15,7);
        }
      }
      if(F.mid)F.seal(end,[0,0,.015],.079,'wheel');
      else F.ring(end,F.gold,[0,0,0],.13,.028);
    }
  }

  function animate(time,move=0,attack=0,seed=0,cast=0,motion,stepPhase,sighting=false,strikeAge){
    const fall=motion?.fall??0;
    if(fall){
      const stop=ease(.207,0,fall);
      move*=stop;
      attack*=stop;
    }
    body.rotation.x=0;
    if(castPose&&cast>0){
      const rest=ease(.111,0,cast)+ease(.847,1,cast);
      move*=rest;
      attack*=rest;
    }
    const t=time+seed*6.089, phase=stepPhase??t*(shade?11.85:heavy?7.5:9.58);
    const rest=sin(t*2.46), sway=sin(phase)*move, stride=cos(phase*2)*move;
    const height=(shade?3.081:heavy?3.59:drawn?3.648:3.737)+rest*.024+stride*.087-move*.146-attack*.154;
    body.position.set(0,height,0);
    const yaw=(drawn?-1.146:id==='K03'?-.607:heavy?.234:shade?-.583:id==='P02'?-.447:id==='K02'?.272:0)
      +.164*sway+.038*sin(t*1.823)+(drawn?.12:heavy?.42:.385)*attack;
    hip.rotation.set(0,yaw*.32-.21*sway,0);
    chest.rotation.set((shade?.457:heavy?.114:id==='K03'?.191:.058)+.072*move+.094*attack,yaw,.019*rest+.05*sway+(drawn?-.081:shade?.116:0),'YXZ');
    head.rotation.set((shade?.107:-.013)+.017*rest-.066*attack,.133*yaw+.061*sin(t*1.953),-.035*rest);
    if(rankPose){
      rankPose(t,phase,move,attack,seed,motion?.prepare,motion?.rankStyle);
      support?.(L,attack);
      // The clavicle advances with a reaching hand and rises as the
      // elbow lifts. Return to the authored grip at the contact key.
      inverse.copy(chest.quaternion).invert();
      const free=ease(1,.72,attack);
      for(const {s,hand,socket} of arms){
        delta.copy(hand.position).applyQuaternion(inverse);
        const reach=free*(ease(.131,2.43,delta.z)-.44);
        const raise=free*(ease(1.124,2.768,delta.y)-.346);
        socket.set(s*(1.082*bulk-.043*reach),2.326+.114*raise,.168*reach);
      }
    }else if(drawn){
      const dip=.696*move+.064*rest;
      L.position.set(-.674+.264*sway,2.657-dip+.121*attack,3.47+.154*attack-.477*move);
      R.position.set(-.758+.11*sway-.27*attack,2.821-.481*move,.247+.49*move-.552*attack);
      L.rotation.set(.043,-.081+.139*sway,.121+.208*move-.133*attack);
      R.rotation.set(.063,-.08,1.031+.101*attack);
    }else if(heavy){
      // The second fist follows the shaft in the weapon's own coordinates.
      R.position.set(-.806+.613*attack,1.221+.093*rest-.328*attack,1.405+.387*attack);
      R.rotation.set(-.196+2.235*attack+.186*move,.087+.28*attack,.726-.54*attack+.074*sway);
    }else if(blade){
      ready(F,R,L,rest,sway,attack);
    }else if(conjurer){
      R.position.set(-1.242-.199*attack,1.442+.179*rest+.561*attack,1.703+.318*attack);
      L.position.set(1.242+.237*attack,1.112-.17*rest+.539*attack,1.587+.236*attack);
      R.rotation.set(-.103,.277,.031*sway);L.rotation.set(-.173,-.457,.031*sway);
    }else if(reins){
      R.position.set(-.771,1.228+.139*rest,1.411+.204*sway);L.position.set(.771,1.249-.098*rest,1.521-.23*sway);
      R.rotation.set(.111,.198,.092);L.rotation.set(.084,-.151,-.071);
    }else if(pole){
      R.position.set(-1.923,1.514+.064*rest+.236*move+.436*attack,.978+.619*attack);
      R.rotation.set(.036+.123*move+1.409*attack,.267,.035+.084*sway);
      if(guard||id==='P15'){
        L.position.set(1.473-.241*attack,1.214+.062*rest+.133*move,1.456+.333*attack-.329*sway);
        L.rotation.set(-.104+.142*attack,.297-.136*attack,-.174+.14*sway);
      }else{
        L.position.set(1.742-.496*attack,.388-.064*rest+.196*move+.819*attack,.627+.599*sway+1.342*attack);
        L.rotation.set(2.511-attack*.712,.341-.626*attack,-.419+.22*sway);
      }
    }
    for(let i=0;i<wheels.length;i++){
      const w=wheels[i];
      if(id==='P05'&&i>0){
        const a=t*.746+i*1.258;
        // Dip in front of the breastplate, away from the face. Rise
        // over the pauldrons at either side of the orbit.
        const side=sin(a);
        w.position.set(2.267*side,2.162+.859*side*side+.166*sin(a*1.382),1.862*cos(a));
        w.rotation.set(.282*sin(a),a,.373*cos(a));
      }else w.rotation.set(t*.463+i,t*1.71+i,.465*sin(t)+t*.616);
    }
    const weight=castPose?.(cast,body,hip,chest,head,R,L,motion)??0;
    if(hero)carry(F,t,phase,move,attack,weight,body,hip,chest,head,R,L);
    const boast=heavy?maceGesture(id,attack,motion,strikeAge):0;
    if(boast){
      // Carry the laugh or raised chin through the neck pivot before
      // the reaction and throat solve, leaving both weapon grips fixed.
      head.rotation.x-=(K?.321:.418)*boast;
      head.rotation.y+=(K?.206:.572)*boast;
      head.rotation.z+=(K?-.073:.102)*boast;
    }
    if(hero&&motion)reaction(F,body,chest,hip,head,R,L,motion,cast,t,sockets.tip,delta);
    if(hero)for(const {s,socket} of arms)clavicle(F,s,socket,cast,motion);
    alignHead(F,head,chest,cast,motion);
    if(drawn){
      left.shoulder.position.copy(left.socket).applyQuaternion(chest.quaternion);
      bowPose.aim(head,t,move,attack,cast,motion);
    }
    // Solo previews and the end of a duel have no paired face solve.
    // Start from the posed anchor before applying the scripted fall or nod.
    if(hero&&motion&&!motion.faceCue&&!sighting){
      const high=motion.targetHeight>0?.84*motion.targetHeight/F.meters:body.position.y+head.position.y+.4627;
      delta.set(0,high,motion.separation>0?motion.separation/F.meters:20)
        .sub(body.position).sub(head.position).applyQuaternion(inverse.copy(head.quaternion).invert());
      sightline(motion,delta);
    }
    const victor=motion?.victory?recover(F,motion.victory,body,hip,chest,head,R,L,motion):0;
    if(fall)fallPose(F,fall,body,hip,chest,head,R,L,motion);
    if(victor||fall)alignHead(F,head,chest,cast,motion);
    // Ballistic pitch iterations sample only the arrowhead. Keep the hand
    // reach constraint and bow shelf identical to the final visible solve.
    const aimOnly=sighting&&drawn;
    if(!aimOnly){
      crest?.(t,move,attack);
      const cue=motion?.faceCue;
      if(cue){
        cue.face=face;
        cue.time=time;
        cue.move=move;
        cue.attack=attack;
        cue.seed=seed;
        cue.cast=cast;
        cue.boast=boast;
      }else face.userData.animate?.(time,move,attack,seed,cast,motion,boast);
      const step=(F.type===16&&F.K===false?0:weight)*ease(.094,.285,cast)*ease(.936,.796,cast);
      for(const pose of legs)pose(body.position.y,phase,move,attack,body.position,step,fall,cast,motion);
    }
    for(const {shoulder,socket} of arms)shoulder.position.copy(socket).applyQuaternion(chest.quaternion);
    if(heavy){
      // Keep both fists on the haft. Project the two linked grips back into
      // reach before solving the elbows, never stretch the handle.
      axis.set(0,-.876,0).applyQuaternion(R.quaternion);
      for(let i=0;i<4;i++){
        delta.copy(R.position).sub(right.shoulder.position).clampLength(0,2.641);
        R.position.copy(right.shoulder.position).add(delta);
        delta.copy(R.position).add(axis).sub(left.shoulder.position).clampLength(0,2.641);
        R.position.copy(left.shoulder.position).add(delta).sub(axis);
      }
      // Raise the grip by the penetration of the domed cap at impact.
      const slope=axis.y/.876;
      const floor=1.156+.151*slope*slope+slope*3.17-body.position.y;
      R.position.y=Math.max(R.position.y,floor);
      L.position.copy(R.position).add(axis);
      L.quaternion.copy(R.quaternion);
    }
    if(staff){
      sockets.tip.rotation.set(.461+t*.618,t*1.27+cast*6.28,.733-.148*sin(t*2.2));
      left.flex?.(ease(.294,.64,cast)*ease(.976,.738,cast));
    }else if(id==='P23')left.flex?.(.7-.4*attack-.418*weight);
    const pressure=Math.max(attack,motion?.block??0,ease(.246,.531,cast)*ease(.765,.613,cast));
    for(const {s,shoulder,guide,hand,pose,upper,lower,flex,articulate} of arms){
      if(flex&&!drawn&&!conjurer&&!reins&&!(s>0&&(staff||id==='P23'))){
        // A relaxed grip retains the haft. Middle/ring fingers tighten
        // first, then the index and thumb clamp as the stroke accelerates.
        const grip=pressure*(1-fall);
        const rest=.277+.062*sin(t*3.21+.317*s)+.064*move;
        flex((1-grip)*rest+.46*fall,grip);
      }
      if(!heavy) {
        const reach=2.654;
        guide.copy(hand.position).sub(shoulder.position).clampLength(0,reach);
        if(pole&&s<0){
          // Intersect the reach sphere with the minimum grip-height plane.
          // Solve in body space even when the warrior is falling backwards.
          const up=delta.set(0,cos(body.rotation.x),-sin(body.rotation.x));
          const slope=axis.set(0,1,0).applyQuaternion(hand.quaternion).dot(up);
          const tip=slope<0?(staff?-4.343:-5.062):(staff?3.793:5.11);
          const floor=Math.min(reach,tip*slope+.027-body.position.y-up.dot(shoulder.position));
          const height=up.dot(guide);
          if(height<floor){
            guide.addScaledVector(up,-height).clampLength(0,Math.sqrt(reach*reach-floor*floor));
            guide.addScaledVector(up,floor);
          }
        }
        hand.position.copy(shoulder.position).add(guide);
      }
      if(aimOnly)continue;
      if(drawn&&s<0){
        bowPose.elbow(guide,cast,motion);
      }else if(heavy){
        const reach=ease(2.13,4.15,hand.position.y);
        guide.set(s*1.679,-1.31+1.437*reach,(id==='P14'?.04:-.638)-.216*reach);
      }else guide.set(s*1.24,-1,-.871);
      pose(shoulder.position,hand.position,guide);
      if(hero&&drawn){
        // Pronation rolls the forearm guard about the radius. Rotation
        // around the local bone axis leaves both elbow and wrist fixed.
        const set=ease(.172,.49,cast)*ease(.826,.693,cast);
        const loose=ease(.617,.706,cast)*ease(.861,.721,cast);
        const guard=motion?.block??0;
        const twist=s>0?-.137*set-.171*loose+.228*guard:.248*set-.361*loose-.176*guard;
        lower.rotateY(twist*(1-fall));
      }
      // The shoulder plate follows the solved deltoid. Only the distant
      // field palette keeps a single rigid cap in chest space.
      if(articulate)articulate(chest,upper,lower);
      else{
        shoulder.quaternion.copy(chest.quaternion);
        shoulder.rotateZ(s*((drawn?.224:heavy?.149:.083)+.088*attack));
      }
    }
    if(drawn){
      bowPose.loose(attack,cast,fall||victor,motion?.duel,motion?.victory??0,aimOnly);
      if(aimOnly)return;
    }else if(hero&&conjurer){
      // Cup the orbs together overhead, then lead the throw with the
      // right palm. The left stays open a beat longer on the follow-through.
      const cup=ease(.148,.253,cast)*ease(.582,.481,cast);
      const hold=(1-cup)*(1-fall);
      const lead=ease(.49,.613,cast)*ease(.874,.692,cast);
      const trail=ease(.533,.642,cast)*ease(.921,.733,cast);
      right.flex?.(Math.max(lead,(.279+.078*rest+.557*attack)*hold));
      left.flex?.(Math.max(.929*trail,(.232-.071*rest+.483*attack)*hold));
    }else if(reins){
      const opening=ease(.215,.493,cast)*ease(.933,.802,cast);
      right.flex?.(opening);
      left.flex?.(opening*.878);
    }
    // The shoulder girdle and silks share the final elbow positions.
    fitBody?.(head,chest,t,cast,motion,hip,arms,pressure*(1-fall));
    silks(t,move,attack,cast,fall,motion);
  }
  root.userData.animate=animate;
  animate(0);
  // The field normalizes each champion by the height of the neck pivot.
  if(hero)F.meters=.824*F.stature/(body.position.y+head.position.y);
  return root;
}
