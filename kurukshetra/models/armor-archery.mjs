import {group,sides,vec,sin,cos} from './armor-forge.mjs';
import {ease,release} from './armor-casts.mjs';
import {arrow,bow} from './armor-weapons.mjs';

const T=globalThis.THREE;
const up=vec([0,1,0]),down=vec([0,-1,0]),forward=vec([0,0,1]);
const restX=-.156,restY=.306;

// Draw length, natural cant, anchor along the jaw, lift, angle of the
// ready bow and length of each limb. The bows have different tillers.
const form={
  P13:[3.72,-.299,.033,.119,.28,3.81],   K13:[3.79,-.328,.107,.147,.34,3.94],
  K15:[3.53,-.083,.008,.042,-.32,3.89], P18:[3.4,-.302,.096,.076,-.6,3.26],
  P22:[3.75,.474,-.109,.092,-.125,3.65], P24:[3.47,-.183,.07,.133,-.78,3.73],
  K18:[3.65,.046,.011,.11,.16,3.98], K23:[3.52,-.111,.086,.087,-.386,3.61],
  K25:[3.59,.576,-.043,.06,-.413,3.48],
};
const brace=.835;
const cut=release-.024;

// The nock and both limb tips form a triangle with fixed string length.
// Fold the two limbs equally about the riser, including the off-center
// arrow rest and the fact that the upper and lower strings differ in length.
function fold(draw,reach,x,y){
  let lo=-.116,hi=.845;
  if(draw<=brace+.002&&Math.abs(x)<.01)return 0;
  for(let j=0;j<14;j++){
    const a=(lo+hi)*.5,c=cos(a),s=sin(a);
    const h=.516+(reach-.516)*c-brace*s,z=draw-brace*c-(reach-.516)*s;
    const r=x*x+z*z;
    if(Math.sqrt(r+(h-y)**2)+Math.sqrt(r+(h+y)**2)>reach*2)lo=a;
    else hi=a;
  }
  return (lo+hi)*.5;
}

export function bowRig(body,left,right,F,sockets){
  const grip=left.hand,hand=right.hand;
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
    F.rod(h,F.hero?F.light:F.energy,[0,0,0],[0,s,0],F.hero?.012:.009,F.hero?.012:.009,5);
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

  function aim(head,time,move,attack,cast,motion){
    if(!F.hero)return;
    const surge=ease(.235,.478,cast)*ease(.818,.672,cast);
    const hold=ease(.313,.53,cast)*ease(.783,.677,cast);
    const after=ease(release,release+.064,cast)*ease(.823,.691,cast);
    const draw=ease(.166,.56,cast);

    const sway=.035*sin(time*2.483)+.052*move*sin(time*8.7);
    const idle=(1-ease(0,.193,cast)+ease(.842,1,cast))*(1-attack)*(1-(motion?.block??0));
    // At rest the limbs relax, with the arrow nocked just above the knuckle.
    const lean=.28*move+.24*carry;
    easeHand(grip.position,-.292+.512*carry+.19*sway,1.965+sway-lean,2.88-.536*move,idle);
    turn(grip,.163+.241*move,.167*carry,carry+.157*move,idle);
    easeHand(hand.position,-.628,2.466-.239*move+sway,.862+.233*move,idle);
    turn(hand,.163,.149,.265+carry*.53,idle);
    if(motion?.duel){
      const waiting=ease(.219,.073,cast)+ease(.836,.961,cast);
      v.set(restX,restY,-brace-.039).applyQuaternion(grip.quaternion).add(grip.position);
      hand.position.lerp(v,waiting*(1-(motion.block??0)));
    }
    if(!cast)return;
    const high=F.elder&&!motion?.duel&&motion?.aim==null;
    const pitch=high?.749:Math.min(.45,Math.max(-.25,motion?.aim??.038));
    const roll=cant+.087*(1-draw)*sin(13*cast+carry)+after*(F.solar?.29:-.186);
    const x=head.position.x-(F.solar?.592:.524)-.071*Math.abs(cant);
    nock.set(x,head.position.y+lift-.127*sin(pitch),head.position.z+anchor-.068);
    // Steady the arrow against the jaw. The release hand continues back
    // past the ear while the riser hangs forward in the relaxed bow hand.
    axis.set(0,sin(pitch),cos(pitch));
    nock.addScaledVector(axis,.942*(1-draw));
    v.copy(nock).addScaledVector(axis,-1.049*after);
    v.x-=.367*after;v.y+=.144*after;
    hand.position.lerp(v,surge);
    turn(hand,-pitch-.142*after,-.136-.458*after,roll+.16+.24*after,surge);
    const snap=Math.max(0,cast-release),kick=sin(68*snap)*Math.exp(-snap*24);
    q.setFromEuler(wrist.set(-pitch-.075*kick+.179*after,0,roll));
    grip.quaternion.slerp(q,surge);
    // Intersect the shooting line with the bow arm's reach sphere. This
    // keeps the elbow slightly bent without deflecting a high or low shot.
    axis.copy(forward).applyQuaternion(q);
    v.set(-restX,-restY,0).applyQuaternion(q).add(nock);
    w.subVectors(left.shoulder.position,v);
    const project=w.dot(axis);
    const limit=project+Math.sqrt(Math.max(.01,2.625**2-w.lengthSq()+project*project));
    v.addScaledVector(axis,Math.min(limit,length-.751*(1-draw))-.108*after);
    grip.position.lerp(v,hold);
    // Returning hand catches the slack string before the next draw.
    const reload=ease(.716,.85,cast)*ease(.979,.865,cast);
    v.set(restX,restY,-brace-.023).applyQuaternion(grip.quaternion).add(grip.position);
    hand.position.lerp(v,reload);
  }

  function loose(attack,cast,fall,duel){
    const shot=ease(cut,release,cast)*ease(.865,.843,cast);
    const freedom=Math.min(1,attack**3+shot+ease(0,.136,fall));
    const rebound=Math.max(0,cast-release);
    const ring=sin(191*rebound)*Math.exp(-rebound*31)*.052;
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
    q.identity().slerp(quiver,1-freedom).multiply(grip.quaternion);
    grip.quaternion.copy(q);
    const x=restX*(1-freedom), y=restY;
    const draw=d+(brace-d)*freedom;
    const angle=fold(draw,reach,x,y)+ring;
    const tip=flex(angle);
    shaft.position.set(x,y,-draw).applyQuaternion(q).add(grip.position);
    shaft.quaternion.copy(q);
    right.flex?.(ease(cut-.004,release+.009,cast)*ease(.887,.756,cast)+attack**3+.883*ease(.125,.768,fall));
    for(let i=0;i<2;i++){
      const h=strings[i];
      h.position.copy(shaft.position);
      v.set(0,sides[i]*tip[1],tip[2]).applyQuaternion(q).add(grip.position).sub(h.position);
      h.scale.y=v.length();
      h.quaternion.setFromUnitVectors(i===0?down:up,v.normalize());
    }
  }
  return {aim,loose};
}
