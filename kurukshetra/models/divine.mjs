// These are the two manifestations of the living casters. Keep the hero's
// head anchor and the missile's point in the original animation space.
import { forge, sin, cos } from './armor-forge.mjs';
import { heroHead } from './faces.mjs';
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
  const face=heroHead('P16',detail);
  head.add(face);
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

export function build(id,detail=2) {
  const root=id==='P17'?vishvarupa(detail):brahmastra(detail);
  root.name=id;
  root.userData.animate(0);
  return root;
}
