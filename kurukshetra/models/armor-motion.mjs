// Positions are expressed in head lengths, in the hero's facing frame.
// Keep the sole in contact through a pivot about the ball of the foot.
import {sin,cos} from './armor-forge.mjs';
import {ease} from './armor-duel.mjs';
import {footfall,roll} from './footwork.mjs';

const {min,max,abs}=Math;

// The extra wrist arcs are only for invocations. Each hand reaches the
// authored release key unmodified so the effect still leaves its socket.
function invoke(F,u,head,R,L){
  const gather=ease(.059,.292,u)*ease(.54,.393,u);
  const call=ease(.238,.458,u)*ease(.615,.498,u);
  if(!gather&&!call)return;
  const guide=(hand,t,x,y,z,a,b,c)=>{
    const p=hand.position,r=hand.rotation;
    p.set(p.x+t*(x-p.x),p.y+t*(y-p.y),p.z+t*(z-p.z));
    r.set(r.x+t*(a-r.x),r.y+t*(b-r.y),r.z+t*(c-r.z));
  };
  if(F.archer){
    // The bow sweeps low under the hand before the line of sight takes over.
    const rise=F.solar||F.id==='K18'||F.id==='K23'||F.elder;
    const circling=F.id==='P18'||F.id==='K25';
    const weight=ease(.062,.201,u)*ease(.42,.221,u);
    L.position.x+=(circling?.791:.364)*weight;
    L.position.y+=(rise?.667:-.382)*weight;
    L.rotation.z+=(circling?-.817:rise?-.378:.253)*weight;
    head.rotation.x-=(rise?.261:.113)*gather;
  }else if(F.heavy){
    // Both palms remain on the haft. The mace first dips below its
    // eventual path, then rises or hooks from behind the shoulder.
    const high=F.id==='P19'||F.id==='P14';
    R.position.y-=(high?.346:.21)*gather;
    R.position.x-=.287*gather;
    R.rotation.z+=(F.id==='K19'?.513:.263)*gather;
    if(F.id==='P19')guide(R,call,-1.613,4.086,.54,-1.184,.332,.521);
    if(F.id==='K19')guide(R,call,-1.83,1.744,-.496,1.151,-.743,1.574);
    head.rotation.x-=(high?.281:.119)*call;
  }else if(F.id==='P20'){
    // Ashvin Grace. Shield over the heart, sword lifted in benediction.
    guide(L,gather,.653,1.912,1.559,.07,-.778,-.173);
    guide(R,call,-2.249,3.658,1.209,-.371,.262,.489);
    head.rotation.x-=.229*call;
  }else if(F.id==='P21'||F.id==='K24'){
    // Cross the two blades for the star, then open the gate in reverse.
    const t=F.K?call:gather;
    guide(R,t,-.518,1.517,1.778,.137,.161,-.911);
    guide(L,t,.643,1.913,1.62,.013,-.144,.838);
    const open=F.K?gather:call;
    guide(R,open,-2.583,2.897,1.109,-.363,.239,.902);
    guide(L,open,2.689,2.641,.899,-.149,-.229,-.98);
  }else if(F.id==='P23'){
    guide(L,gather,.51,1.711,1.484,-.393,.346,.639);
    guide(L,call,1.561,3.882,1.214,-.929,-.481,-.112);
    head.rotation.x-=.314*call;
  }else if(F.id==='K22'){
    guide(R,gather,-2.441,1.253,.437,1.958,-.524,1.338);
    guide(L,call,1.177,2.608,1.681,-.482,-.458,.273);
  }else if(F.id==='K21'){
    // Shakuni cups the die, then rolls his palm out past the sceptre.
    guide(L,gather,.488,1.817,1.621,-.562,-.723,1.148);
    guide(L,call,1.772,3.432,1.734,-.67,.681,-.632);
    head.rotation.y+=.242*call;
  }else if(F.id==='P25'||F.id==='K20'){
    guide(R,gather,-1.958,2.963,.476,-.321,.112,F.K?.536:-.294);
    guide(L,call,.824,2.21,2.048,-.259,-.173,.09);
    head.rotation.x-=.245*call;
  }else if(F.type===16){
    // One palm draws inward, the other traces the outmost edge of the seal.
    R.position.x-=.381*gather;
    L.position.y+=.426*call;
    L.position.z+=.346*gather;
    L.rotation.z+=.47*call;
    head.rotation.y+=.153*(gather-call);
  }
}

export function performance(F,u,body,hip,chest,head,R,L,motion){
  const {archer,heavy}=F;
  const power=!motion?.duel;
  // Alternate a high and a low approach on successive exchanges. The
  // pelvis leads the ribs by about two frames on the way into a stroke.
  const variation=power?0:sin((motion.exchange??0)*2.438+F.type);
  const load=ease(.063,archer?.181:.309,u)*ease(archer?.417:.526,archer?.227:.422,u);
  const gather=ease(.127,archer?.266:.343,u)*ease(archer?.515:.551,archer?.314:.448,u);
  const drive=ease(archer?.366:.431,.578,u)*ease(.813,.646,u);
  const finish=ease(.621,.709,u)*ease(.944,.744,u);
  const length=heavy?1.19:F.type===16?.574:archer?.708:1;
  const crouch=length*(.211+.113*variation);
  body.position.x-=length*(.122+.153*variation)*load;
  body.position.y-=crouch*load+length*.117*finish;
  body.position.z+=length*(.124*drive-.247*load-.169*finish);
  hip.rotation.y+=length*(.213*drive-.147*load-.101*finish);
  hip.rotation.z+=.074*load-.089*drive;
  chest.rotation.x+=length*(.098*gather-.072*drive+.132*finish);
  chest.rotation.y+=length*(-(.216+.127*variation)*gather+.137*finish);
  chest.rotation.z+=(.073+.114*variation)*gather-.071*finish;
  head.rotation.x+=.101*load-.064*finish;
  head.rotation.y+=.081*variation*(gather-finish);
  // Delay the trailing wrist behind the turn of the ribs.
  R.position.y+=variation*.336*gather+.147*finish;
  R.position.z-=length*(.139*gather+.131*finish);
  L.position.x+=length*(.122+.246*variation)*gather;
  L.position.y-=variation*.341*gather;
  if(power)invoke(F,u,head,R,L);
  // Clear the face before taking the mace over the shoulder. The inner
  // forearm crosses the chest as the rear hand leads the linked grips.
  if(heavy){
    const lift=ease(.154,.277,u)*ease(.584,.504,u);
    R.position.x-=(F.id==='P14'?.663:.138)*lift;
    R.position.z+=(F.id==='P19'?1.257:.919)*lift;
    if(power&&F.id==='P14')R.position.x+=.437*ease(.516,.575,u)*ease(.62,.595,u);
  }
}

// Slide the shoulder girdle in chest space before solving either elbow.
// Measurements for the bow's reach sphere and the upper arm must share
// the same pivot, including the recoil and the turn of the torso.
export function clavicle(F,s,socket,u,motion){
  const left=s>0,fall=motion?.fall??0,hit=motion?.shock??0;
  const parry=(motion?.block??0)-(motion?.recoil??0)*.74;
  const rest=ease(.364,.035,fall);
  const brace=(motion?.watch??0)*.027+.118*hit;
  const high=ease(.213,.454,u)*ease(.822,.673,u)*rest;
  let out=0,lift=0,swing=0;
  if(F.archer){
    const pull=ease(.314,.546,u)*ease(.795,.651,u)*rest;
    const loose=ease(.616,.674,u)*ease(.808,.697,u)*rest;
    out=left?.128*high+.052*loose:-.156*pull+.129*loose;
    lift=left?-.035*pull-.069*loose:.059*high-.242*pull+.082*loose;
    swing=left?-.083*high:-.122*pull-.031*loose;
    if(motion?.duel&&F.type===13){
      // The drawing scapula retracts and depresses as the elbow comes in
      // line, then follows the arm back up after the string falls away.
      const tension=ease(.307,.529,u)*ease(.69,.625,u)*rest;
      if(!left){
        swing-=(F.solar?.293:.222)*tension;
        lift-=.103*tension;
      }else{
        const yieldGrip=.122*loose+.18*hit;
        lift-=yieldGrip;
        out-=yieldGrip*.51;
      }
    }
  }else{
    const strike=ease(.429,.6,u)*ease(.839,.698,u)*rest;
    const push=left&&!F.heavy?.6*high-.33*strike:strike;
    out=.046*push;
    lift=(F.heavy?.084:.055)*high-.069*strike;
    swing=.124*push;
  }
  socket.set(s*(1.082*F.bulk+out),2.326+lift+brace+.067*parry,swing+.073*parry-.106*hit);
}

// Keep the pelvis above the supporting foot. Chest, head and carried
// weapon respond a fraction of a stride later. Authored cast poses take
// this weight back before the attacking foot leaves the ground.
export function carry(F,t,phase,move,attack,weight,body,hip,chest,head,R,L){
  const free=(1-weight)*(1-attack);
  if(attack&&!weight){
    // The rear leg drives the ribcage over a braced front knee. The
    // archer takes the string load backward through both planted legs.
    const press=attack*(1-move);
    body.position.z+=press*(F.archer?-.096:F.heavy?.238:.187);
    body.position.x+=press*(F.archer?.058:.146);
    hip.rotation.y+=press*(F.archer?-.035:.126);
    hip.rotation.z-=press*.053;
  }
  if(!free)return;
  const walk=move*free,stand=(1-move)*free;
  const breath=t*(F.heavy?1.77:F.elder?1.48:2.031);
  const shift=stand*(.064*sin(breath*.506)+.043*sin(breath*.937));
  const lift=stand*(.624*sin(breath)+.376*sin(1.73*breath));
  const plant=walk*cos(phase),trail=walk*cos(phase-.719);
  const counter=walk*sin(phase-.434);
  body.position.x+=shift-(F.heavy?.173:.132)*plant;
  body.position.z+=.036*lift+.057*trail+.081*walk;
  // The ground reaction compresses the planted leg, then pushes
  // the pelvis up between supports. The boot crosses below on recovery.
  body.position.y+=.027*lift-walk*(.128*cos(2*phase-.396)+(F.archer||F.heavy?.107:.18));
  // Let the pelvis follow the forward knee.
  hip.rotation.x+=.077*walk;
  hip.rotation.y-=.085*walk*sin(phase);
  hip.rotation.z+=.069*plant-.194*shift;
  hip.rotation.y+=.074*counter+.211*shift;
  chest.rotation.x+=.021*lift+.173*walk+.032*counter;
  chest.rotation.z-=.043*trail-.128*shift;
  chest.rotation.y-=.172*shift+.037*counter;
  if(F.archer){
    // Square up during the run. The hips untwist before the drawing
    // shoulder opens back out to the firing line.
    hip.rotation.y+=.234*walk;
    chest.rotation.y+=.378*walk;
    head.rotation.y+=.086*walk;
  }
  head.rotation.x-=.012*lift+.078*walk;
  head.rotation.y-=.037*counter-.128*shift;
  head.rotation.z+=.028*trail-.105*shift;
  // A two-handed gada rises with the trunk. A free arm swings past the
  // leading hip, then folds inward before the next heel strike.
  if(!F.archer){
    R.position.x-=.084*plant+.038*lift;
    R.position.z+=(F.heavy?.096:.251)*counter;
    R.rotation.z+=.061*trail-.024*lift;
    L.position.z-=.338*counter;
    L.position.y+=.139*plant+.047*lift;
    L.rotation.x-=.116*counter;
  }
}

export function heroStride(F,s,foot,phase,move,attack){
  const width=F.heavy?1.189:F.archer?.768:.94;
  const reach=F.archer?1.137:F.heavy?.81:.669;
  const standing=(1-move)**3;
  const push=(1-move)*attack;
  const lead=s>0;
  const step=lead&&!F.archer?sin(Math.PI*attack)*(1-move):0;
  const x=s*(width*standing+(F.heavy?.721:.545)*(1-standing));
  const z=s*reach*standing+(lead&&!F.archer?.396*push:0);
  const yaw=s*.136+standing*(F.archer&&!lead?-.994:.226*s);
  footfall(F,s,foot,phase,move,x,z,yaw,.162*step,lead?-.084*step:.151*push);
}

export function plant(F,s,foot,knee,hip,cast,_step,fall,motion){
  const lead=s>0,archer=F.archer,power=F.id==='P16',weight=F.heavy;
  const sink=ease(.181,.706,fall);
  const u=cast||0,dodge=motion?.dodge??0,hit=motion?.hit??0;
  const p=foot.position;
  // The rear heel bears the load until the advancing foot lands.
  const approach=archer?.084:weight?.286:.203,contact=archer?.275:weight?.519:.429;
  const plant=ease(approach,contact,u),back=ease(.829,.972,u);
  const shift=power?0:(plant-back)*(1-sink);
  const transfer=power?0:(sin(plant*Math.PI)+sin(back*Math.PI))*(1-sink);
  const drive=ease(.411,.608,u)*ease(.834,.711,u)*(1-sink);
  const victory=motion?.victory??0;
  const unload=ease(.131,.372,victory)*ease(.993,.831,victory);
  const guard=motion?.block??0,shock=motion?.recoil??0;
  if(lead){
    p.z+=shift*(archer?(F.solar?.386:.221):weight?.632:.517)-.274*unload;
    p.x+=shift*(archer?.117:.169);
    p.y+=transfer*(archer?.142:.225)+.118*sin(unload*Math.PI);
    foot.rotation.y-=(archer?.271:.23)*shift;
    roll(foot,transfer*(plant<1?-.108:.181));
  }else{
    // Pivot on the toe and settle backward onto the heel under load.
    // Merely rotating around the ankle scrubs the toe across the dirt.
    const turn=foot.rotation.y;
    const load=drive*(1-.85*hit);
    foot.rotation.y+=.155*load-.104*guard;
    p.x+=.79*(sin(turn)-sin(foot.rotation.y));
    p.z+=.79*(cos(turn)-cos(foot.rotation.y));
    const rake=(archer?.063:weight?.209:.157)*load+.08*guard-.066*shock;
    roll(foot,rake);
  }
  const leadSlip=dodge*s>0;
  if(leadSlip){
    p.x+=.37*dodge;
    p.y+=.157*sin(Math.PI*abs(dodge));
  }
  if(!power)knee.x+=s*(.097*shift+.13*hit+.11*abs(dodge)+.125*guard);
  if(fall){
    // Spread the knees as the pelvis falls, letting the trailing foot
    // turn out first. The braced foot then rolls back onto its heel.
    const collapse=ease(.179,.573,fall)*ease(.921,.642,fall);
    knee.x+=s*collapse*(lead?.2:.57);
    p.z-=collapse*(lead?.16:.392);
    // Support the rounded heel as it rolls from the sole to the welt.
    const bank=-foot.rotation.x,c=cos(bank),h=sin(bank);
    p.y=max(p.y,.314*c+.405*h,.276*c+.451*h);
    foot.rotation.y+=s*.229*collapse;
  }
  // Roll onto the leading heel or trailing toe before the knee locks.
  const x=p.x-hip.x,z=p.z-hip.z;
  const limit=Math.sqrt(max(.16,3.661**2-x*x-z*z));
  const over=hip.y-p.y-limit;
  if(over>0&&!fall)roll(foot,z>0?-min(.31,over*2.29):min(.39,over*1.31));
}

// The base of the throat remains seated in the collar. The chin translates
// a few centimetres with the upper vertebrae rather than turning in place.
export function alignHead(F,head,chest,u,m){
  const p=head.position.set(0,2.781,.154).applyQuaternion(chest.quaternion);
  if(!m?.duel||F.type!==13)return;
  const hit=m.hit??0,shock=m.shock??0,recover=m.recover??0;
  const watch=m.watch??0,hold=ease(.303,.536,u)*ease(.79,.653,u);
  const recoil=ease(.627,.711,u)*ease(.958,.749,u);
  const free=(1-(m.fall??0))*(1-(m.victory??0));
  p.x+=free*(-.041*hold+.037*(m.hitSide??1)*(shock-recover));
  p.y+=free*(-.021*hold+.022*recoil+.027*hit-.033*recover);
  p.z+=free*(.049*hold-.033*recoil+.023*watch+.043*shock-.064*hit+.017*recover);
}
