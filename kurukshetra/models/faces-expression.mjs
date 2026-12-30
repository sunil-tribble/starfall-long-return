import {expression} from './faces-likeness.mjs';
import {updateHair} from './faces-strands.mjs';

const {sin,cos,abs,min,max,exp}=Math;
export const clamp=t=>min(1,max(0,t));
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export const bell=(x,c,w)=>exp(-(((x-c)/w)**2));

// Rotate around the condyle just in front of the ear. Contact with the
// upper lip prevents the corner of the mouth following the chin rigidly.
export function mandible(x,y,z,angle,weight) {
  const c=cos(angle),s=sin(angle),u=y-.31,v=z-.039;
  return [x,y+weight*(u*(c-1)-v*s),z+weight*(v*(c-1)+u*s)];
}

export function beardMotion(h) {
  if(!h.high||!h.beard)return;
  const {hair,id}=h;
  const [start,end]=h.beard;
  if(end<=start)return;
  const p=hair.position,angle=expression(id)[5];
  // A moustache above the lip can be pinned without a jaw target.
  let shape;
  for(let i=start;i<end;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2];
    const fixed=smooth((y-.066)/.118);
    const weight=(1-fixed)*smooth((z+.009)/.153);
    if(weight){
      if(!shape)shape=hair.jaw=Float32Array.from(p);
      shape.set(mandible(x,y,z,angle,weight),i);
    }
  }
}

// Store absolute targets and derive normals once at construction. The
// cheek continues into the nose instead of hinging at the mouth corner.
export function expressions(h,skin) {
  if(!h.mid)return null;
  const {id,high}=h;
  const [span,,,,,angle,age]=expression(id);
  skin.morph=[];
  skin.jaw=[];
  skin.wince=[];
  if(high)skin.lift=[];
  skin.relight=true;
  return (p,v,front)=>{
    const [x,y,z]=p;
    if(!front||y>.736){
      skin.morph.push(x,y,z);
      skin.jaw.push(x,y,z);
      skin.wince.push(x,y,z);
      if(high)skin.lift.push(x,y,z);
      return 1;
    }
    const u=abs(x),side=Math.sign(x);
    const lip=smooth((span-u)/(.45*span));
    const corner=bell(u,span*.88,.035)*bell(y,.187,.039);
    const cheek=bell(u,.176,.082)*bell(y,.372,.048);
    const fore=bell(u,.082,.087)*bell(y,.548,.042);
    const line=bell(y,.558,.053)*bell(u,.023+.005*side,.014);
    const fold=high?bell(u,.088+.389*(.284-y),.014)*bell(y,.222,.068):0;
    const ala=bell(u,.064,.021)*bell(y,.304,.026);
    const brow=bell(u,.106,.089)*bell(y,.546,.051);
    const nose=bell(u,.061,.051)*bell(y,.264,.066);
    const snarl=bell(u,.071,.059)*bell(y,.221,.029);
    const muscle=bell(y,.213,.081)*bell(u,.231,.051);
    // At field scale the painted eye contracts with the brow. The
    // separate wince pose below closes it without a second material.
    const orbit=high?0:bell(u,.142,.097)*(1-smooth((abs(v-.466)-.018)/.019));
    const narrow=orbit*(v-.464)*(.254+.048*side);
    // Corrugator and masseter engage together during a held draw.
    skin.morph.push(x+side*(.007*muscle-.009*fore+.003*ala),
      y-narrow-(.024-.002*side)*fore+.005*cheek+.002*ala-.004*corner,z+.009*fore-.009*line-.004*fold+
      .007*cheek+.008*muscle-.004*corner+.003*ala);
    if(high){
      // A strike pulls the cheek upward and flares the nostril. An
      // uneven lift of the lip breaks the mirror symmetry of the sneer.
      const a=.79+.21*side;
      skin.wince.push(x+side*(.009*ala+.007*corner+.004*cheek),
        y+a*(.014*cheek+.007*nose+.01*snarl)-.008*corner+.008*brow,
        z+.009*cheek+.005*ala-.007*corner+.005*snarl-.004*brow-.008*fold);
      const proud=corner*(.88-.12*side);
      skin.lift.push(x+side*(.006*proud+.002*brow),
        y+(.025+.005*side)*brow+.01*proud+.005*cheek,z+.004*cheek+.001*brow-.003*proud);
    }else{
      skin.wince.push(x,y-(v-.464)*.988*orbit-.004*orbit,z-.001*orbit);
    }
    const lower=smooth((.1828-v)/.0036);
    const hinge=smooth((z-.018)/.205);
    const pivot=smooth((.183-y)/.073);
    const cornerWeight=lip*lower*(1-pivot)+pivot;
    const jaw=mandible(x,y,z,high?angle:angle*.771,hinge*cornerWeight);
    jaw[0]+=side*.005*corner;
    jaw[1]-=.008*corner;
    jaw[2]+=(.004+age*.004)*ala;
    skin.jaw.push(...jaw);
    const seam=1-smooth((abs(v-.181)-.0011)/.0038);
    const interior=high?seam*lip:id==='P14'?0:bell(v,.181,.00116)*lip*.91;
    return 1-.971*interior;
  };
}

const blinkAt=(t,center,span)=>smooth((t-center)/(.063*span))*(1-smooth((t-center-.081*span)/(.117*span)));

// The cinema can scrub backward, replay a release or skip the middle of
// an action. Evaluate from the animation clock without accumulated state.
export function performance(h,look) {
  const {id}=h;
  const skin=h.face.mesh,orbit=h.orbit?.mesh,hair=h.hair?.mesh;
  const features=h.features?.mesh;
  const stress=h.stress,lidStress=h.lidStress,earStress=h.earStress;
  const seedOffset=(id[0]==='K'?1.39:0)+Number(id.slice(1))*.871;
  const cycle=9.12+.413*sin(seedOffset);
  const [,turn,,,,angle,age]=expression(id);
  const blinkSpeed=.899+.29*age;
  const secondBlink=4.11+.47*cos(seedOffset);
  const intensity=.893+angle*.691-turn*2.03;
  const high=h.high;
  const hairTargets=hair?.morphTargetDictionary;
  return (time,move=0,attack=0,seed=0,cast=0,motion)=>{
    const phase=time+seed*2.417;
    const t=phase+seedOffset;
    const hit=motion?.hit??0,block=motion?.block??0,dodge=abs(motion?.dodge??0);
    const victory=motion?.victory??0,fall=motion?.fall??0;
    const shock=max(hit,motion?.shock??0),brace=max(block,motion?.brace??0);
    const hold=motion?.hold??0,charged=motion?.charged?1:0;
    const recovery=max(motion?.recover??0,(motion?.stagger??0)*(1-hit));
    const fatigue=clamp(max(motion?.fatigue??0,.43*recovery,.38*victory));
    const release=bell(cast,.65,.059);
    const pull=smooth(cast/.397)*(1-smooth((cast-.692)/.269));
    const breath=bell(victory,.58,.151)*smooth(victory/.157);
    const exhale=max(breath,motion?.exhale??0);
    const strain=max(pull,motion?.strain??0,hold);
    // A brief orienting response precedes the guard. The eye opens and
    // the brow rises first. Only the sustained contraction follows aim.
    const windup=motion?.anticipation??0,tracking=motion?.watch??0;
    const notice=max(windup,tracking);
    const startle=smooth(tracking/.46)*(1-smooth((tracking-.544)/.456));
    const alert=max(startle,smooth(windup/.78))*(1-.85*strain)*(1-shock);
    const restAfter=bell(cast,.793,.079)*(1-shock);
    const tremor=hold*(.028+.016*charged)*sin(t*33.19+.56*sin(t*17.1));
    const focus=clamp(.935*strain+.769*brace+.513*dodge+.809*attack);
    const inhale=.5+.5*sin(t*2.386+.163*sin(.941*t));
    const tic=((t%cycle)+cycle)%cycle;
    const span=blinkSpeed*(1+.31*fatigue);
    const blink=max(blinkAt(tic,.792,span),blinkAt(tic,secondBlink,1.19*span),
      blinkAt(tic,secondBlink+.337,.826*span)*smooth(.4+.6*sin(seedOffset)));
    // A strike closes the lids before the head recoils. Reopen only
    // after the eyes have begun tracking the opponent again.
    const reflex=max(smooth((hit-.046)/.367),smooth((shock-.053)/.586));
    const closed=max(blink*(1-smooth(max(focus,notice)/.696)),reflex,
      bell(victory,.545,.032),smooth(fall/.231));
    const watch=motion?.duel?.083*(1-victory)+.041*notice:0;
    const squint=clamp(.082+watch+.219*focus+.074*move+.31*shock+.092*brace+.105*fatigue+
      .058*recovery+.064*restAfter+.039*charged*hold-.231*alert+tremor+(id==='P14'?.118:0));
    const calm=.064+.084*inhale+.119*move;
    const effort=clamp(calm+.807*focus+.94*shock-.126*exhale-.058*fatigue-.166*alert-.156*release+tremor)*(1-fall);
    const wince=clamp(intensity*(.158*attack+.303*release+.779*shock+.25*brace+.136*dodge+.079*recovery))*(1-fall);
    const lift=clamp((.064+.041*sin(t*1.13)+.235*shock+.579*exhale+.2*victory)*(1-.84*focus)
      +.455*alert+.11*recovery+.095*release+.057*restAfter)*(1-fall);
    const rest=(.0003+.002*inhale+.079*move)*(1-focus)+(id==='P14'?.349:0);
    // The same mandible carries a sharp breath, a shout and a grimace.
    // Overlapping impacts and releases must not sum their excursions.
    const air=.113*smooth((exhale-.23)/.77)+.063*breath;
    const action=max(.592*attack,.594*release,.638*shock**1.24);
    const open=clamp(rest+max(intensity*action,air))*(1-fall)+.116*fall;
    const weight=skin.morphTargetInfluences;
    weight[0]=effort;
    weight[1]=open;
    weight[2]=high?wince:closed;
    if(high)weight[3]=lift;
    if(stress)stress.x=effort;
    if(earStress)earStress.x=effort;
    if(lidStress)lidStress.x=effort;
    if(features)features.morphTargetInfluences[0]=open;
    if(look)look(t,focus,closed,squint,wince,age,motion,alert,release,recovery,fatigue);
    if(orbit)orbit.rotation.y=.24*sin(.87*phase)+.15*time;
    if(hairTargets){
      const wind=hair.morphTargetInfluences;
      if(hairTargets.morph!==undefined)wind[hairTargets.morph]=clamp(.27+.24*sin(phase*2.4)+.14*move+.27*attack+
        .084*focus+.47*release+.31*hit+.53*dodge);
      if(hairTargets.jaw!==undefined)wind[hairTargets.jaw]=open;
      updateHair(wind,hairTargets,t,seed,move,attack,cast,effort,lift,wince,hit);
    }
  };
}
