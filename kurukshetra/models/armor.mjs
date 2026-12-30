import {heroHead} from './faces.mjs';
import {ease,performanceFor,release} from './armor-casts.mjs';
import {forge,group,sides,vec,pi,sin,cos} from './armor-forge.mjs';
import {helmet} from './armor-helmets.mjs';
import {cuirass,pauldron,backRig} from './armor-body.mjs';
import {regalia} from './armor-drapery.mjs';
import {arm,leg} from './armor-limbs.mjs';
import {arrow,bow,crossbow,gada,mystic,shield,spear,sword} from './armor-weapons.mjs';

const T=globalThis.THREE;
const up=new T.Vector3(0,1,0), down=new T.Vector3(0,-1,0), forward=new T.Vector3(0,0,1);

function bowRig(body,archer,F,sockets){
  const flex=bow(archer.hand,F);
  const shaft=group(body,undefined,undefined,true);
  arrow(shaft,F);
  sockets.tip=group(shaft,[0,0,4.53]);
  sockets.weapon=F.solar?sockets.tip:archer.hand;
  const strings=sides.map(s=>{
    const h=group(body,undefined,undefined,true);
    F.rod(h,F.energy,[0,0,0],[0,s,0],.009,.009,4);
    return h;
  });
  const v=new T.Vector3(), a=new T.Vector3();
  return (hand,attack,cast)=>{
    const grip=archer.hand;
    const pull=(grip.position.distanceTo(hand.position)-3.19)*.149;
    const recoil=Math.max(0,cast-release);
    const tip=flex(pull*(1-attack)-attack*(.094+.047*Math.exp(-recoil*23)*sin(recoil*177)));
    shaft.visible=cast<release+.009||cast>.879;
    shaft.position.copy(hand.position);
    a.set(0,.271,0).applyQuaternion(grip.quaternion).add(grip.position).sub(hand.position).normalize();
    // At the loose, the center of the string springs into line with the
    // two nocks. Keep the arrow on the string as the draw hand recoils.
    v.set(0,0,tip[2]).applyQuaternion(grip.quaternion).add(grip.position);
    shaft.position.lerp(v,attack**3);
    shaft.quaternion.setFromUnitVectors(forward,a);
    for(let i=0;i<2;i++){
      const h=strings[i];
      h.position.copy(shaft.position);
      v.set(0,sides[i]*tip[1],tip[2]).applyQuaternion(grip.quaternion).add(grip.position).sub(h.position);
      h.scale.y=v.length();
      h.quaternion.setFromUnitVectors(i===0?down:up,v.normalize());
    }
  };
}

export function build(id,detail=2){
  const F=forge(id,detail);
  const {hero,type,K,shade,heavy,archer,n}=F;
  const drawn=archer&&id!=='K03', conjurer=id==='K16'||type===5, reins=id==='P16';
  const root=new T.Group();
  root.name=id;
  const joint=(parent,p)=>group(parent,p,undefined,true);
  const body=joint(root),hip=joint(body),chest=joint(body);
  const head=joint(body,[0,2.806,.112]);
  const trunk=group(chest);
  const bulk=heavy?1.166:shade?.891:type===5?.914:1;
  trunk.scale.set(bulk,1,bulk);
  cuirass(trunk,F);
  if(type===5||id==='K16')backRig(trunk,F);
  const face=hero?heroHead(id,detail):null;
  if(hero)head.add(face); else helmet(head,F);
  const silks=regalia(hip,chest,F);
  const legs=sides.map(s=>leg(root,s,F));
  const arms=sides.map(s=>{
    const handRig=arm(body,s,conjurer,F);
    const shoulder=joint(body);
    pauldron(shoulder,s,F);
    const socket=vec([1.082*bulk*s,2.326,0]);
    const guide=vec([s,-1,-.6]);
    return {...handRig,shoulder,socket,guide,s};
  });
  const [right,left]=arms;
  const R=right.hand,L=left.hand;
  const wheels=[];
  const castPose=hero?performanceFor(F):null;
  const axis=new T.Vector3(), delta=new T.Vector3();
  const sockets={right:R,left:L,head,chest:group(chest,[0,1.945,.761]),weapon:R,tip:R};
  if(hero)root.userData.sockets=sockets;
  const bowPose=drawn?bowRig(body,left,F,sockets):null;
  if(id==='K03')crossbow(R,F);
  if(id==='P02'||id==='P15')shield(L,F);
  if(type===2||shade)sword(R,F);
  if(id==='K02'||shade)sword(L,F);
  if(id==='P15'){
    spear(R,F);
    sockets.tip=group(R,[0,5.062,0]);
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
      F.seal(hand,[0,0,.163],.111);
      for(const strand of sides){
        F.thread(hand,F.energy,[[0,strand*.076,.146],[.107*s,strand*.131-.221,.623],
          [.212*s,strand*.183-.241,1.009],[.141*s,strand*.149-.203,1.533]],.018);
      }
      F.seal(hand,[.141*s,-.192,1.549],.119,'wheel');
    }
  }

  function animate(time,move=0,attack=0,seed=0,cast=0){
    if(castPose&&cast>0){
      const rest=ease(.111,0,cast)+ease(.847,1,cast);
      move*=rest;
      attack*=rest;
    }
    const t=time+seed*6.089, phase=t*(shade?11.85:heavy?7.5:9.58);
    const rest=sin(t*2.46), sway=sin(phase)*move, stride=cos(phase*2)*move;
    const height=(shade?3.081:heavy?3.59:drawn?3.648:3.737)+rest*.024+stride*.087-move*.146-attack*.154;
    body.position.set(0,height,0);
    const yaw=(drawn?-1.146:id==='K03'?-.607:heavy?.234:shade?-.583:id==='P02'?-.447:id==='K02'?.272:0)
      +.164*sway+.038*sin(t*1.823)+(drawn?.12:heavy?.42:.385)*attack;
    hip.rotation.set(0,yaw*.32-.21*sway,0);
    chest.rotation.set((shade?.457:heavy?.114:id==='K03'?.191:.058)+.072*move+.094*attack,yaw,.019*rest+.05*sway+(drawn?-.081:shade?.116:0),'YXZ');
    head.rotation.set((shade?.107:-.013)+.017*rest-.066*attack,.133*yaw+.061*sin(t*1.953),-.035*rest);
    if(drawn){
      const dip=.696*move+.064*rest;
      L.position.set(-.674+.264*sway,2.657-dip+.121*attack,3.47+.154*attack-.477*move);
      R.position.set(-.758+.11*sway-.27*attack,2.821-.481*move,.247+.49*move-.552*attack);
      L.rotation.set(.043,-.081+.139*sway,.121+.208*move-.133*attack);
      R.rotation.set(.063,-.08,1.031+.101*attack);
    }else if(id==='K03'){
      R.position.set(-.452,2.036+.095*rest,1.037+.154*attack);
      R.rotation.set(-.139+.219*move+.146*attack,-.014,.073*sway);
      L.position.set(-.276,2.121+.086*rest,2.01+.138*attack);
      L.rotation.set(.214,.019,.683);
    }else if(heavy){
      // The second fist follows the shaft in the weapon's own coordinates.
      R.position.set(-.806+.613*attack,1.221+.093*rest-.328*attack,1.405+.387*attack);
      R.rotation.set(-.196+2.235*attack+.186*move,.087+.28*attack,.726-.54*attack+.074*sway);
    }else if(conjurer){
      R.position.set(-1.242-.199*attack,1.442+.179*rest+.561*attack,1.703+.318*attack);
      L.position.set(1.242+.237*attack,1.112-.17*rest+.539*attack,1.587+.236*attack);
      R.rotation.set(-.103,.277,.031*sway);L.rotation.set(-.173,-.457,.031*sway);
      for(let i=0;i<wheels.length;i++){
        const w=wheels[i];
        if(id==='P05'&&i>0){
          const a=t*.746+i*1.258;
          w.position.set(2.11*sin(a),2.91+.599*sin(a*1.382),1.724*cos(a));
          w.rotation.set(.282*sin(a),a,.373*cos(a));
        }else w.rotation.set(t*.463+i,t*1.71+i,.465*sin(t)+t*.616);
      }
    }else if(reins){
      R.position.set(-.771,1.228+.139*rest,1.411+.204*sway);L.position.set(.771,1.249-.098*rest,1.521-.23*sway);
      R.rotation.set(.111,.198,.092);L.rotation.set(.084,-.151,-.071);
    }else{
      if(id==='P15'){
        R.position.set(-1.923,1.514+.064*rest+.236*move+.436*attack,.978+.619*attack);
        R.rotation.set(.036+.123*move+1.409*attack,.267,.035+.084*sway);
      }else{
        const thrust=shade?1.623:1.768;
        R.position.set(-(shade?2.023:1.793)+attack*.71,(shade?.765:.306)+.133*rest+.392*move+attack*1.27,(shade?1.471:.97)-.573*sway+thrust*attack);
        R.rotation.set((shade?2.273:K?2.083:2.411)-attack*1.116-.39*move,-.4+.583*attack,K?.551+.18*sway:.329+.18*sway);
      }
      if(id==='P02'||id==='P15'){
        L.position.set(1.473-.241*attack,1.214+.062*rest+.133*move,1.456+.333*attack-.329*sway);
        L.rotation.set(-.104+.142*attack,.297-.136*attack,-.174+.14*sway);
      }else{
        L.position.set(1.742-.496*attack,(shade?1.417:.388)-.064*rest+.196*move+.819*attack,(shade?1.799:.627)+.599*sway+1.342*attack);
        L.rotation.set((shade?.908:2.511)-attack*.712,.341-.626*attack,-.419+.22*sway);
      }
    }
    const weight=castPose?.(cast,body,hip,chest,head,R,L)??0;
    head.position.set(0,2.781,.154).applyQuaternion(chest.quaternion);
    face?.userData.animate?.(time,move,attack,seed,cast);
    silks(t,move,attack,cast);
    const step=(F.type===16&&F.K===false?0:weight)*ease(.094,.285,cast)*ease(.936,.796,cast);
    for(const pose of legs)pose(body.position.y,phase,move,attack,body.position,step);
    for(const {shoulder,socket} of arms)shoulder.position.copy(socket).applyQuaternion(chest.quaternion);
    if(heavy){
      // Keep both fists on the haft. Project the two linked grips back into
      // reach before solving the elbows, never stretch the handle.
      axis.set(0,-.876,0).applyQuaternion(R.quaternion);
      if(weight){
        for(let i=0;i<4;i++){
          delta.copy(R.position).sub(right.shoulder.position).clampLength(0,2.641);
          R.position.copy(right.shoulder.position).add(delta);
          delta.copy(R.position).add(axis).sub(left.shoulder.position).clampLength(0,2.641);
          R.position.copy(left.shoulder.position).add(delta).sub(axis);
        }
        // Raise the grip by the penetration of the domed cap at impact.
        const fall=axis.y/.876;
        const floor=1.156+.151*fall*fall+fall*3.17-body.position.y;
        R.position.y=Math.max(R.position.y,floor);
      }
      L.position.copy(R.position).add(axis);
      L.quaternion.copy(R.quaternion);
    }
    if(id==='P15'&&weight){
      axis.set(0,5.11,0).applyQuaternion(R.quaternion);
      R.position.y=Math.max(R.position.y,axis.y-body.position.y+.027);
    }
    for(const {s,shoulder,guide,hand,pose} of arms){
      if(((type===2||shade)&&attack>0)||(!heavy&&weight>0)) {
        guide.copy(hand.position).sub(shoulder.position).clampLength(0,2.654);
        hand.position.copy(shoulder.position).add(guide);
      }
      guide.set(s*(drawn&&s<0?2.6:1.24),drawn&&s<0?.376:-1,drawn&&s<0?-1.76:-.871);
      pose(shoulder.position,hand.position,guide);
      shoulder.quaternion.copy(chest.quaternion);
      shoulder.rotateZ(s*(drawn?.224:heavy?.149:.083)+s*.088*attack);
    }
    if(drawn){
      const loose=ease(release-.027,release,cast)*ease(.873,.748,cast);
      bowPose(R,attack+loose,cast);
      right.flex?.(loose+attack**3);
    }else if(hero&&type===16){
      const opening=K?ease(.512,.629,cast)*ease(.902,.73,cast):ease(.215,.493,cast)*ease(.933,.802,cast);
      right.flex?.(opening);
      left.flex?.(opening*.878);
    }
  }
  root.userData.animate=animate;
  animate(0);
  return root;
}
