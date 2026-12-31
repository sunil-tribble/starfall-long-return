import {group,sides,vec,sin,cos} from './armor-forge.mjs';
import {ease,release} from './armor-casts.mjs';
import {bow,brace,hingeY} from './armor-weapon-bows.mjs';
import {arrow} from './armor-weapons.mjs';

const T=globalThis.THREE;
const up=vec([0,1,0]),down=vec([0,-1,0]);
const restX=-.156,restY=.306;

// Draw length, natural cant, anchor along the jaw, lift, angle of the
// ready bow and length of each limb. The bows have different tillers.
const form={
  P13:[3.72,-.299,.122,.052,.28,3.81],   K13:[3.79,-.328,.107,.147,.34,3.94],
  K15:[3.53,-.083,.008,.042,-.32,3.89], P18:[3.4,-.302,.096,.076,-.6,3.26],
  P22:[3.75,.474,-.109,.092,-.125,3.65], P24:[3.47,-.183,.07,.133,-.78,3.73],
  K18:[3.65,.046,.011,.11,.16,3.98], K23:[3.52,-.111,.086,.087,-.386,3.61],
  K25:[3.59,.576,-.043,.06,-.413,3.48],
};
// The accelerating stroke lasts roughly one film frame. The hand binds
// the nock up to this point, even if a hit interrupts the draw.
const cut=release-.014;

// The nock and both limb tips form a triangle with fixed string length.
// Fold the two limbs equally about the riser, including the off-center
// arrow rest and the fact that the upper and lower strings differ in length.
function fold(draw,reach,x,y){
  let lo=-.116,hi=.845;
  if(Math.abs(draw-brace)<.00001&&Math.abs(x)<.00001)return 0;
  for(let j=0;j<14;j++){
    const a=(lo+hi)*.5,c=cos(a),s=sin(a);
    const h=hingeY+(reach-hingeY)*c-brace*s,z=draw-brace*c-(reach-hingeY)*s;
    const r=x*x+z*z;
    if(Math.sqrt(r+(h-y)**2)+Math.sqrt(r+(h+y)**2)>reach*2)lo=a;
    else hi=a;
  }
  return (lo+hi)*.5;
}

export function bowRig(body,left,right,F,sockets){
  const grip=left.hand,hand=right.hand;
  const tight=F.type===13,arjuna=tight&&!F.solar;
  const [length,cant,anchor,lift,carry,reach]=form[F.id]??[3.37,.08,0,.09,.27,3.22];
  const flex=bow(grip,F,reach,sockets);
  const shaft=group(body,undefined,undefined,true);
  const missile=group(shaft,undefined,undefined,true);
  arrow(missile,F);
  sockets.tip=group(missile,[0,0,4.53]);
  sockets.nock=shaft;
  sockets.bowGrip=grip;
  sockets.weapon=F.solar?sockets.tip:grip;
  const strings=sides.map(s=>{
    const h=group(body,undefined,undefined,true);
    F.rod(h,F.type===13||!F.hero||F.elder?F.energy:F.light,[0,0,0],[0,s,0],F.hero?.012:.009,F.hero?.012:.009,5);
    if(F.high&&F.hero){
      F.rod(h,F.brass,[0,0,0],[0,s*.069,0],.018,.017,7);
      for(let i=0;i<5;i++)F.rod(h,F.gold,[0,s*(.021+i*.009),0],[0,s*(.023+i*.009),0],.019,.019,7);
      F.rod(h,F.leather,[0,s*.922,0],[0,s,0],.014,.017,7);
    }
    sockets[s>0?'upperCord':'lowerCord']=h;
    return h;
  });
  const v=new T.Vector3(),w=new T.Vector3(),axis=new T.Vector3(),nock=new T.Vector3();
  const q=new T.Quaternion(),wrist=new T.Euler(),quiver=new T.Quaternion();
  const easeHand=(p,x,y,z,t)=>p.lerp(v.set(x,y,z),t);
  const turn=(o,x,y,z,t)=>o.quaternion.slerp(q.setFromEuler(wrist.set(x,y,z)),t);

  // Carry the wrist around the breastplate in the ribs' moving frame.
  // The cut through the low guard passes the raised central boss before
  // the glove clears the collar. Both arms carry the slack bow together.
  function sweep(cast,motion){
    const rest=motion?.duel?1.063:1.387;
    const lift=ease(.37,.206,cast);
    const follow=ease(cut+.005,.641,cast);
    const lead=rest+((F.solar?1.471:1.355)-rest)*ease(.053,.172,cast);
    const trail=rest+(.887-rest)*ease(.868,.712,cast);
    w.set(0,0,1).applyQuaternion(sockets.chest.parent.quaternion);
    const depth=hand.position.dot(w);
    const clearance=((lead-depth)*lift+(trail-depth)*follow)*(1-(motion?.block??0));
    hand.position.addScaledVector(w,clearance);
    grip.position.addScaledVector(w,clearance*(ease(.257,.104,cast)+ease(.792,.871,cast)));
  }

  function guard(cast,motion){
    if(tight)sweep(cast,motion);
    if(!motion?.block)return;
    // Deflect with the riser. The right hand retains the string, even
    // as the shock of the parry drives the left shoulder back.
    const t=motion.block*(1-ease(.314,.566,cast)*ease(.767,.634,cast));
    const shock=motion.recoil??0;
    easeHand(grip.position,.461+.226*shock,2.127+.137*shock,2.036-.477*shock,t);
    turn(grip,-.213+.237*shock,.136,-1.171-.311*shock,t);
    v.set(restX,restY,-brace-.092).applyQuaternion(grip.quaternion).add(grip.position);
    hand.position.lerp(v,t);
    turn(hand,.041,-.256,-.911,t);
  }

  // Intersect the shooting line with the bow wrist's reach sphere.
  // Leave a little bend in the elbow without deflecting a pitched shot.
  function extend(distance,weight,kick=0){
    v.set(-restX,-restY,0).applyQuaternion(q).add(nock);
    w.subVectors(left.shoulder.position,v);
    const project=w.dot(axis);
    const limit=project+Math.sqrt(Math.max(.01,2.625**2-w.lengthSq()+project*project));
    v.addScaledVector(axis,Math.min(limit,distance)+kick);
    grip.position.lerp(v,weight);
  }

  let rankPull=0,clench=0;
  const sight=vec([0,0,1]);
  function aim(head,time,move,attack,cast,motion){
    clench=Math.max(motion?.shock??0,motion?.brace??0,.69*(motion?.hit??0),.28*(motion?.watch??0));
    if(!F.hero){
      // Ranks share one attack curve in the Armory and the field atlas.
      // Keep the travelling guard and the actual launch key unchanged.
      const prepare=motion?.prepare??0;
      const rise=Math.min(1,prepare+ease(.025,.318,attack));
      rankPull=motion?.rankStyle==='brace'?0:rise*ease(.945,.569,attack);
      if(!rankPull)return;
      const pitch=.096,turnOut=.217,roll=-.105;
      nock.set(-.516,.119,.048-.156*attack).applyQuaternion(head.quaternion).add(head.position);
      hand.position.lerp(nock,rankPull);
      turn(hand,-pitch+.032,turnOut-.056,roll+.16,rankPull);
      q.setFromEuler(wrist.set(-pitch,turnOut,roll));
      grip.quaternion.slerp(q,rankPull);
      axis.set(0,0,1).applyQuaternion(q);
      sight.copy(axis).negate();
      sight.x-=.264;sight.y-=.188;
      extend(3.82,rankPull);
      return;
    }
    const surge=ease(.199,.431,cast)*ease(.813,.674,cast);
    const hold=ease(.276,.506,cast)*ease(.812,.699,cast);
    const draw=ease(.192,.533,cast);
    // Tension comes off the fingers as the cord slips out, a fraction
    // before the shaft leaves the bow. Let the elbow lead the wrist.
    const after=ease(tight?cut+.003:release,.673,cast)*ease(.818,.706,cast);
    const rollOff=tight?ease(release,F.solar?.681:.69,cast)*ease(.818,.706,cast):after;
    const settle=tight?ease(.246,.548,cast)*ease(.74,.656,cast):0;
    const breath=settle*(1-ease(.516,.608,cast));
    const force=motion?.charged?1.174:1;

    const sway=.035*sin(time*2.483)+.052*move*sin(time*8.7);
    const idle=(1-ease(0,.193,cast)+ease(.842,1,cast))*(1-attack)*(1-(motion?.block??0))*(1-(motion?.hit??0));
    // At rest the limbs relax, with the arrow nocked just above the knuckle.
    const lean=.28*move+.24*carry;
    easeHand(grip.position,-.292+.512*carry+.19*sway,1.965+sway-lean,2.88-.536*move,idle);
    turn(grip,.163+.241*move,.167*carry,carry+.157*move,idle);
    easeHand(hand.position,-.628,2.466-.239*move+sway,.862+.233*move,idle);
    turn(hand,.163,.149,.265+carry*.53,idle);
    if(motion?.duel){
      // During a pause the bow comes in toward the hip. Letting the
      // hand reach out to the unbent string would lock the rear elbow.
      const low=ease(.279,.116,cast)+ease(.728,.866,cast);
      grip.position.z-=.574*low*(1-(motion.block??0));
      const waiting=ease(.219,.073,cast)+ease(.836,.961,cast);
      v.set(restX,restY,-brace-.039).applyQuaternion(grip.quaternion).add(grip.position);
      hand.position.lerp(v,waiting*(1-(motion.block??0)));
    }
    if(!cast)return guard(cast,motion);
    const high=F.elder&&!motion?.duel&&motion?.aim==null;
    const pitch=high?.749:Math.min(.45,Math.max(-.25,motion?.aim??.038));
    const wind=sin(13*cast+carry+(motion?.exchange??0)*.786);
    // Arjuna brings his jaw over the collar as he rights the bow. Turning
    // the top limb away from his temple alone drives the lower string
    // through the breastplate, especially on downhill shots.
    if(arjuna)head.position.x-=.182*hold;
    const bank=motion?.duel ? (F.solar?.77:.15)*Math.max(0,-pitch) : .142;
    const aimRoll=tight?((arjuna?.356:0)-bank)*hold:0;
    const roll=cant+aimRoll+.19*(1-draw)*wind+rollOff*(F.solar?.253:-.201)
      +breath*((arjuna?.032:.089)*wind+.018*sin(time*19));
    // Seat against the jaw, away from the cheek. Keep one last inch of
    // expansion while sighting, with a quiet wrist at the moment of release.
    const x=head.position.x-(F.solar?.592:.524)-.071*Math.abs(cant)+(F.solar?.101:-.009)*settle;
    const expansion=settle*ease(.615,.511,cast);
    nock.set(x,head.position.y+lift-.119*sin(pitch)+.037*settle+.047*breath*wind,
      head.position.z+anchor-.244+.114*settle+.146*expansion);
    // Steady the arrow against the jaw. The release hand continues back
    // past the ear while the riser hangs forward in the relaxed bow hand.
    axis.set(0,sin(pitch),cos(pitch));
    nock.addScaledVector(axis,1.181*(1-draw));
    nock.y+=(F.solar?-.041:-.376)*(1-draw)+.012*hold*(1-draw)*sin(time*21);
    // The cord rolls over the pads toward the face. Yield a few
    // millimetres outward before the hand turns back past the ear.
    const yieldPad=tight?.028*ease(cut+.001,cut+.006,cast)*ease(.669,release,cast):0;
    v.copy(nock).addScaledVector(axis,-(F.solar?.866:.766)*after*force);
    v.x-=(F.solar?.22:.155)*rollOff+yieldPad;v.y+=(F.solar?.167:.061)*rollOff;
    hand.position.lerp(v,surge);
    hand.position.x-=.238*ease(.167,.278,cast)*ease(.414,.304,cast);
    turn(hand,-pitch+.039*settle-.142*rollOff,-.136+.081*settle-.323*rollOff,roll+.16+.297*rollOff,surge);
    const snap=Math.max(0,cast-release),kick=sin(88*snap)*Math.exp(-snap*33);
    const lower=ease(.657,.761,cast);
    q.setFromEuler(wrist.set(-pitch-.104*kick*force+.268*lower,0,roll));
    grip.quaternion.slerp(q,surge);
    // The brief kick pivots the bow in the hand. The extended arm
    // remains on the shooting line until the wrist begins to lower.
    axis.set(0,sin(pitch-.268*lower),cos(pitch-.268*lower));
    extend(length-.751*(1-draw)-.132*expansion,hold,-.038*rollOff+.031*kick);
    // Returning hand catches the slack string before the next draw.
    const reload=ease(.681,.883,cast)*ease(.979,.865,cast);
    v.set(restX,restY,-brace-.023).applyQuaternion(grip.quaternion).add(grip.position);
    hand.position.lerp(v,reload);
    hand.position.x-=.341*ease(.681,.754,cast)*ease(.865,.796,cast);
    guard(cast,motion);
  }

  function loose(attack,cast,fall,duel,victory,aimOnly){
    // A slight give as the serving rolls off the pads, then accelerate
    // through brace. Easing out here stalls the arrow just before flight.
    const stroke=Math.max(0,Math.min(1,(cast-cut)/(release-cut)));
    const unloaded=ease(.865,.843,cast);
    const shot=stroke*stroke*(1-2/3*(1-stroke)**2)*unloaded;
    const strike=attack**3*(1-rankPull);
    const disengage=strike+ease(0,.136,fall);
    const freedom=Math.min(1,disengage+shot);
    const rebound=Math.max(0,cast-release);
    const ring=sin(207*rebound)*Math.exp(-rebound*33)*.17;
    // In a duel the empty string stays visible between shots. The next
    // shaft appears only once a new windup begins, never on a fallen bow.
    shaft.visible=fall<.081&&(duel?cast>.074&&cast<release:cast<release||cast>.85);
    const width=duel?Math.max(.001,ease(.074,.172,cast)):F.hero?1:Math.max(.001,1-attack**3);
    missile.scale.set(width,width,1);
    // Solve the wrist rotation from the two hands and the offset shelf.
    // With this rotation the arrow, the arrow rest and the draw point
    // coincide even when the bow is strongly canted.
    v.subVectors(grip.position,hand.position);
    const d=Math.sqrt(Math.max(.01,v.lengthSq()-restX**2-restY**2));
    axis.set(-restX,-restY,d).normalize().applyQuaternion(grip.quaternion);
    quiver.setFromUnitVectors(axis,v.normalize());
    const track=1-ease(cut+.001,cut+.003,cast)*unloaded;
    q.identity().slerp(quiver,Math.min(track,1-freedom)).multiply(grip.quaternion);
    grip.quaternion.copy(q);
    // Keep the shaft on its shelf through the entire power stroke.
    // Only the empty string can spring back to the riser's centreline.
    const freeCord=Math.min(freedom,disengage+ease(release,release+.017,cast));
    const x=restX*(1-freeCord), y=restY;
    const draw=d+(brace-ring-d)*freedom;
    shaft.position.set(x,y,-draw).applyQuaternion(q).add(grip.position);
    shaft.quaternion.copy(q);
    if(aimOnly)return;
    const held=(1-fall)*(1-strike);
    const attached=tight?(1-ease(.306,.428,cast)+ease(.742,.842,cast))*held:0;
    if(attached){
      // Match the glove to the actual string plane, after the reach
      // constraint has rotated the riser. Keep the fingers astride the
      // nock as the bow is lifted and again as the hand comes home.
      quiver.setFromEuler(wrist.set(.039,-.055,.16)).premultiply(grip.quaternion);
      hand.quaternion.slerp(quiver,attached);
    }
    const tip=flex(fold(draw,reach,x,y));
    for(let i=0;i<2;i++){
      const h=strings[i];
      h.position.copy(shaft.position);
      v.set(0,sides[i]*tip[1],tip[2]).applyQuaternion(q).add(grip.position).sub(h.position);
      h.scale.y=v.length();
      h.quaternion.setFromUnitVectors(i===0?down:up,v.normalize());
    }
    if(right.flex){
      const loose=ease(cut-.006,release+.037,cast)*ease(.871,.745,cast);
      const load=F.hero?ease(.16,.53,cast)*ease(.631,cut,cast)*(1-fall):rankPull;
      // Keep a channel only while the nock is present. The knuckles
      // gather on the bare string and close a little further on impact.
      const empty=duel?ease(.138,.053,cast)+ease(.768,.856,cast):0;
      const ready=tight?.49*ease(.422,.163,cast)*(1-empty):0;
      const cup=(ready+1.14*ease(cut+.003,.63,cast)*ease(.856,.768,cast)
        +empty*(1.129+.127*clench))*(1-fall);
      const salute=ease(.231,.543,victory)*ease(.886,.747,victory);
      const relax=victory?.419+(F.solar?-.387:.526)*salute:.753;
      const peel=ease(cut-.012,cut+.001,cast)*ease(.801,.733,cast);
      const bearing=tight?(ease(release+.012,cut+.005,cast)+ease(.803,.865,cast))*held:
        F.hero?ease(.178,.351,cast)*ease(release+.012,cut+.005,cast)*(1-fall):rankPull;
      const relaxHand=ease(release+.004,F.solar?.716:.728,cast);
      // Reach back toward the serving with the index extended. Begin
      // wrapping the lower fingers before the thumb seats on the string.
      const catchCord=ease(.739,.802,cast)*ease(.879,.833,cast);
      const settle=relaxHand*(2-relaxHand)*ease(.807,.735,cast)*(1-fall);
      right.flex(Math.min(1,loose+.52*catchCord+strike+relax*ease(.125,.768,fall)),load,strings,peel,bearing,settle,cup);
      // The bow presses into the thumb through the kick. Its weight
      // catches in the curled fingers as the riser drops back to guard.
      const kick=ease(release,.644,cast)*ease(.699,.644,cast);
      const gripLoad=Math.max(load,.53*kick,.86*clench*(1-fall));
      left.flex?.(ease(release,.691,cast)*ease(.844,.709,cast)*(1-clench),gripLoad);
    }
  }
  function elbow(guide,cast,motion){
    if(!F.hero)return guide.set(-2.128,-1.271,-.39).lerp(sight,rankPull);
    const high=ease(.192,.401,cast)*ease(.844,.684,cast);
    const snap=ease(release,.662,cast)*ease(.788,.712,cast);
    const resist=motion?.block??0;
    const pitch=motion?.aim??0;
    const pull=ease(.308,.527,cast)*ease(.734,.66,cast);
    guide.set(-1.74+.52*high-.388*resist+.89*pull,
      -1.29+(1.51-.81*pitch)*high+.095*snap+.248*resist-.183*pull,
      -.481-1.622*high-.19*snap);
    if(motion?.duel&&F.type===13){
      // The wrist does not lift the load. Follow the shaft with the
      // elbow, letting the solver retain both anatomical bone lengths.
      const align=ease(.357,.537,cast)*ease(.746,.671,cast)*(1-(motion.fall??0));
      guide.lerp(v.set(-.018,-sin(pitch)+.031,-cos(pitch)),align);
    }
  }
  return {aim,loose,elbow};
}
