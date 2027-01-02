// These are the two manifestations of the living casters. Keep the hero's
// head anchor and the missile's point in the original animation space.
import { forge, sin, cos } from './armor-forge.mjs';
import { heroHead } from './faces.mjs';
import { castHead } from './cast-heads.mjs';
import { castModel } from './cast.mjs';
import { attribute } from './divine-emblems.mjs';
import { joint, stock } from './divine-metal.mjs';
import { vestments } from './divine-armor.mjs';
import { arms } from './divine-arms.mjs';
import { nimbus } from './divine-nimbus.mjs';
import { brahmastra } from './divine-brahmastra.mjs';

const T = globalThis.THREE;

function vishvarupa(detail) {
  const f=forge('P16',detail);
  f.pearl=stock(f.ivory,0xe1d9c7);
  f.blue=stock(f.blue,0x142d63);
  f.saffron=stock(f.cloak,0xffab08);
  f.flame=stock(f.energy,0xffac1f,3.421);
  f.sky=stock(f.energy,0x17dcff,1.629);
  f.white=stock(f.energy,0xffe9ac,3.989);
  const root=new T.Group();
  const body=joint(root,'Vishvarupa · spine');
  const hip=joint(body,'Vishvarupa · sash');
  const chest=joint(body,'Vishvarupa · breastplate');
  const head=joint(body,'Vishvarupa · chin',[0,2.817,.154]);
  const face=castHead('P16',detail)??heroHead('P16',detail);
  head.add(face);
  if(face.userData.wear)root.userData.portrait=face;
  const robe=vestments(root,hip,chest,f);
  const halo=nimbus(chest,f);
  const {palms,reach}=arms(chest,f);
  root.userData.sockets={head,palms};
  root.userData.animate=(time,move=0,power=0,seed=0)=>{
    const t=time+seed;
    const breath=sin(2.144*t), sway=cos(1.76*t);
    const height=4.027+.043*breath+.037*power-.145*move;
    body.position.y=height;
    chest.rotation.set(-.022+.059*move-.049*power,.063*sin(t*1.193),.014*sway);
    hip.rotation.y=-.031*sin(t*1.193)+.084*move*sin(5.782*t);
    head.position.set(.023*sway,2.809+.021*breath,.154+.115*move-.059*power);
    head.rotation.set(-.062+.033*sin(t*1.907)-.089*power,.113*sin(t*1.36),.019*sway);
    face.userData.animate?.(time,move,power,seed);
    robe(t,move,power,height,head);
    halo(t,power);
    reach(t,power,move);
  };
  return root;
}

// The painted form. Its chin meets the head anchor, its sculpted hands carry
// the same ten emblems and the sun wheel turns behind its shoulders.
const symbols={R:['discus','galaxy','lotus','mace','orbit'],L:['conch','galaxy','orbit','discus','lotus']};
const stature=9.9;
function revealed(figure,detail) {
  const f=forge('P16',detail);
  f.flame=stock(f.energy,0xffac1f,3.421);
  f.sky=stock(f.energy,0x17dcff,1.629);
  f.white=stock(f.energy,0xffe9ac,3.989);
  f.pearl=stock(f.ivory,0xe1d9c7);
  const root=new T.Group();
  figure.scale.setScalar(stature);
  root.add(figure);
  const { sockets }=figure.userData, size=1/stature;
  // Everything of the game's own hangs from the casting at its own scale.
  const mount=(name,point)=>{
    const node=joint(point,name);
    node.scale.setScalar(size);
    return node;
  };
  const neck=mount('Vishvarupa · neck',sockets.chin);
  const head=joint(neck,'Vishvarupa · chin');
  const face=castHead('P16',detail)??heroHead('P16',detail);
  head.add(face);
  if(face.userData.wear){
    // His throat fills a wider collar than Krishna's own.
    const throat=joint(neck,'Vishvarupa · throat');
    throat.scale.set(1.24,1,1.16);
    face.userData.wear(throat,[0,0,0]);
    root.userData.portrait=face;
  }
  const ribs=joint(neck,'Vishvarupa · breastplate',[0,-2.817,-.154]);
  const halo=nimbus(ribs,f);
  const palms=[], emblems=[];
  for(const side of ['R','L'])for(let i=0;i<5;i++){
    const kind=symbols[side][i], point=sockets['palm'+side+(i+1)];
    const hand=mount('Vishvarupa · palm '+side+(i+1),point);
    const [x,,z]=point.userData.toward;
    if(kind==='mace')hand.rotation.set(.054,-.119,1.347);
    else hand.rotation.y=Math.atan2(x,z);
    palms.push(hand);
    // The lowest right hand sits close under the fist that holds the mace.
    const perch=side==='R'&&i===4?joint(hand,'Vishvarupa · perch',[0,-.13,.36]):hand;
    const turn=attribute(perch,f,kind);
    if(turn)emblems.push((time,power)=>turn(time,side==='L'?1:-1,i,power,sin(time*1.73+i*.787)));
  }
  root.userData.sockets={head,palms};
  root.userData.casting=figure;
  root.userData.animate=(time,move=0,power=0,seed=0)=>{
    const t=time+seed;
    figure.userData.animate(time,move,power,seed);
    figure.position.y=.043*sin(2.144*t)+.037*power;
    head.rotation.set(-.062+.033*sin(t*1.907)-.089*power,.113*sin(t*1.36),.019*cos(1.76*t));
    face.userData.animate?.(time,move,power,seed);
    halo(t,power);
    for(const turn of emblems)turn(t,power);
  };
  return root;
}

export function build(id,detail=2) {
  const figure=id==='P17'&&castModel(id);
  const root=figure?revealed(figure,detail):id==='P17'?vishvarupa(detail):brahmastra(detail);
  root.name=id;
  root.userData.animate(0);
  return root;
}
