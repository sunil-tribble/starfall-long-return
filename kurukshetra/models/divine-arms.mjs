import { group, vec, sides, sin, cos, pi } from './armor-forge.mjs';
import { chain } from './armor-limbs.mjs';
import { fingers } from './armor-anatomy.mjs';
import { rib, fillet, setting, zero, joint, flat } from './divine-metal.mjs';
import { attribute } from './divine-emblems.mjs';

function harness(upper,lower,f){
  const {mid,high,n,iron,pearl,gold,light,brass,blue,energy,shell,orb,thread,ring}=f;
  const arm=group(upper), bracer=group(lower);
  shell(arm,blue,[[-1.393,.159],[-1.269,.193],[-1.038,.232],[-.792,.271,.292,-.053],
    [-.589,.29,.319,-.052],[-.31,.266,.284],[.051,.286],[.142,.187]],n(26,11,6));
  shell(arm,iron,[[-.961,.251,.267],[-.782,.304,.341,-.051],[-.316,.31,.337],[.014,.251]]);
  shell(bracer,blue,[[-1.421,.124],[-1.208,.169],[-.889,.197],[-.407,.247],[-.169,.248],[0,.185]]);
  shell(bracer,pearl,[[-1.146,.191],[-1.094,.207],[-.806,.229],[-.307,.309],[-.121,.288],[.042,.22]]);
  orb(bracer,iron,zero,.234,.229,.244,n(19,9,5));
  const blade=[[-1.152,.188,.013,.021],[-.927,.223,.143,.071],[-.533,.238,.212,.107],
    [-.293,.233,.25,.167],[-.102,.219,.237,.136],[.112,.229,.086,.074],[.179,.261,.011,.026]];
  const shoulder=[[-1.206,.212,.008,.017],[-.898,.259,.193,.109],[-.533,.307,.278,.119],
    [-.211,.253,.284,.125],[-.059,.207,.161,.083]];
  rib(arm,f,pearl,shoulder);
  rib(bracer,f,pearl,blade);
  for(const [target,y,r] of [[arm,-1.20,.234],[arm,-.99,.263],[arm,-.326,.33],[bracer,-1.254,.167],[bracer,-1.109,.206]]) {
    shell(target,gold,[[y-.034,r],[y-.017,r+.031],[y+.018,r+.033],[y+.042,r+.012]],n(18,9,6));
    if(high)ring(target,light,[0,y+.041,0],r+.017,.012,flat,22);
  }
  if(mid){
    fillet(arm,f,gold,shoulder,.021);
    fillet(bracer,f,gold,blade,.022);
    const stream=[[-.993,.273,.009,.008],[-.631,.316,.046,.045],[-.413,.355,.078,.053],
      [-.347,.384,.069,.038],[-.238,.398,.007,.009]];
    rib(bracer,f,blue,stream);
    thread(bracer,energy,[[0,-.859,.311],[0,-.621,.354],[0,-.433,.413],[0,-.379,.42]],.014,8);
    if(high) {
      setting(arm,f,[0,-.899,.36],.076,false);
      setting(bracer,f,[0,-.126,.366],.111,false);
      for(const s of sides){
        thread(arm,brass,[[.043*s,-.968,.353],[.122*s,-.781,.375],[.197*s,-.489,.387],[.206*s,-.257,.33]],.014,13);
        const wing=group(bracer,zero,[0,1.104*s,0]);
        const side=[[-.971,.217,.013,.009],[-.531,.283,.107,.063],[-.34,.281,.131,.097],
          [-.148,.271,.071,.064],[.01,.215,.014,.017]];
        rib(wing,f,pearl,side);
        fillet(wing,f,brass,side,.013);
        for(let k=0;k<5;k++)f.stud(wing,gold,[0,-.871+k*.113,.259+.028*k],.019);
        const hinge=group(bracer,[.245*s,0,0],[0,s*pi/2,0]);
        setting(hinge,f,zero,.097,false);
      }
    }
  }
  // Keep each dorsal ridge facing out while the hand changes elevation.
  const sections=[arm,bracer];
  return ()=>{
    for(const piece of sections){
      const q=piece.parent.quaternion;
      piece.rotation.y=Math.atan2(2*(q.x*q.z-q.y*q.w),1-2*(q.x*q.x+q.y*q.y));
    }
  };
}

function palm(hand,f,s,open){
  if(f.high)return fingers(hand,s,open,{...f,leather:f.skin,armor:f.blue});
  f.orb(hand,f.skin,zero,.209,open?.11:.235,.218);
  if(!f.mid)return;
  const g=group(hand);
  g.scale.x=s;
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.108, y=.176-i*.123;
    const path=open?[[x,0,.089],[x*1.28,.039,.299],[x*1.48,.147,.434],[x*1.36,.269,.433]]:
      [[.162,y,-.021],[.146,y,.131],[.012,y,.171],[-.123,y,.132],[-.135,y,.021]];
    f.horn(g,f.skin,path,[.064,.059,.051,.041,.038],6,5);
  }
  f.horn(g,f.skin,[[-.09,0,-.083],[-.227,.047,.043],[-.253,.139,.122]],[.092,.074,.058],6,5);
}

export function arms(chest,f) {
  const symbols = [['discus','galaxy','lotus','mace','orbit'],['conch','galaxy','orbit','discus','lotus']];
  const movement=[], palms=[];
  for(const s of sides)for(let i=0;i<5;i++){
    const kind=symbols[Number(s>0)][i],open=kind!=='mace';
    const socket=vec([s*(1.055-.066*i),2.482-.381*i,-.388+.121*i]);
    const {upper,lower,pose}=chain(chest,1.353,1.407);
    const orient=harness(upper,lower,f);
    const hand=joint(chest,'Vishvarupa · palm '+(s>0?'L':'R')+(i+1));
    palms.push(hand);
    const flex=palm(hand,f,s,open);
    const opening=kind==='conch'?.253:kind==='lotus'?.449:open?.608:0;
    // Bake eight carrying grips before attaching the moving emblems.
    // Keep both raised hands articulated up to the last finger joint.
    if(flex&&i>0) {
      flex(opening);
      hand.traverse(o=>{if(o!==hand)delete o.userData.joint;});
    }
    const icon=attribute(hand,f,kind);
    const guide=vec([s*.456,-1,-.517+.095*i]);
    const width=[3.018,3.426,3.477,3.311,2.668][i];
    movement.push((time,power,walk)=>{
      const tide=sin(time*1.73+i*.787+s*.325);
      const reach=power*(1-i*.094);
      hand.position.set(s*(width+.064*tide+.121*reach),
        3.642-1.056*i-(i===4?.186:0)+.109*tide+reach*(.37-i*.147),
        .234+i*.178+.153*cos(time*1.28+s+i)+.495*reach+.137*walk*sin(time*5.782+s*1.52));
      pose(socket,hand.position,guide);
      orient();
      if(!open)hand.rotation.set(.054,-.119,1.347+.061*tide);
      else{
        if(!i)flex?.(opening+.213*reach+.047*tide);
        hand.rotation.set(-.239+.07*tide,s*1.181,s*(.077*tide+.092*(2-i)));
        icon(time,s,i,reach,tide);
      }
    });
  }
  return {palms,reach:(...args)=>{for(const pose of movement)pose(...args);}};
}
