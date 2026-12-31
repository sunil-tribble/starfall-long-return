import {byId} from '../grand/champions.mjs';
import {mandible} from './faces-mandible.mjs';
import {expression} from './faces-likeness.mjs';
import {updateHair} from './faces-strands.mjs';
import {corrugator} from './faces-hair-brows.mjs';

const {sin,cos,abs,min,max,exp}=Math;
export const clamp=t=>min(1,max(0,t));
export const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export const bell=(x,c,w)=>exp(-(((x-c)/w)**2));
// Stop separating the lips where their lining rejoins the cheek.
export const lipDepth=q=>smooth((.925-q)/.348);
export const shoots=id=>byId[id]?.weapon==='bow'||id.slice(1)==='03';

// The moment the gada returns across the shoulder. The neck and face
// sample the same gesture so a parry or a hit cancels both together.
export function maceGesture(id,attack,motion,strikeAge) {
  if(id!=='P14'&&id!=='K14')return 0;
  // An ordinary strike reaches peak weight in one tick. Follow elapsed
  // recovery instead, or the head snaps twice through the same gesture.
  const rise=strikeAge!==undefined?smooth((strikeAge-.03)/.219)*(1-smooth((strikeAge-.302)/.337)):
    id==='P14'?6.75*attack*(1-attack)**2:9.48*attack*(1-attack)**3;
  const stop=max(motion?.shock??0,motion?.hit??0,motion?.block??0,motion?.fall??0,motion?.victory??0);
  return rise*(1-smooth(stop/.38));
}

// The lower lip and attached follicles follow the same pivot. A separate
// beard falloff would push the whiskers through the lip as the jaw opens.
function jawWeight(y,z,lip,v){
  const lower=smooth((.1828-v)/.0036);
  const pivot=smooth((.183-y)/.073);
  return smooth((z-.018)/.205)*(lip*lower*(1-pivot)+pivot);
}

export function beardMotion(h) {
  if(!h.high||!h.beard)return;
  const {hair,id}=h;
  const [start,end]=h.beard;
  if(end<=start)return;
  const p=hair.position,[span,,,,,angle]=expression(id);
  // A moustache above the lip can be pinned without a jaw target.
  let shape;
  for(let i=start;i<end;i+=3){
    const x=p[i],y=p[i+1],z=p[i+2];
    const lip=lipDepth(abs(x)/span);
    const weight=jawWeight(y,z,lip,y);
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
  const [span,,skew,,,angle,age]=expression(id);
  // Archers hold their breath through aim. Leave the corners free
  // for the individual draw and lip seal in articulate().
  const archer=shoots(id),pull=archer?.24:.56;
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
    const u=abs(x);
    const [bx,by,bz,root,side]=corrugator(x,y,high);
    const lip=high?lipDepth(u/span):smooth((span-u)/(.45*span));
    const corner=pull*bell(u,span*.88,.044)*bell(v,.187,.047);
    const cheek=bell(u,.176,.082)*bell(y,.372,.048);
    // The fine folds at the temple fan out as the cheek pushes against the orbit.
    const fan=bell(u,.227,.031)*bell(y,.458,.041);
    const turn=(u-.195)*(.36+.046*side);
    const crease=high?fan*(.41+age)*(.69*bell(y,.464+turn,.0057)
      +bell(y,.458-turn,.0053)+.47*bell(y,.452-2*turn,.0061)):0;
    const fold=high?pull*bell(u,.088+.389*(.284-y),.014)*bell(y,.222,.068):0;
    // Flare the sill as well as the outer wing. Center the motion on
    // the cartilage so the septum stays put as the cheek draws back.
    const ala=bell(u,.057,.032)*bell(y,.296,.032)*(.9+side*skew*22);
    const brow=bell(u,.106,.089)*bell(y,.546,.051);
    const nose=pull*bell(u,.061,.051)*bell(y,.264,.066);
    const snarl=pull*bell(u,.071,.059)*bell(y,.221,.029);
    // At field scale the painted eye contracts with the brow. The
    // separate wince pose below closes it without a second material.
    const orbit=high?0:bell(u,.142,.097)*(1-smooth((abs(v-.466)-.018)/.019));
    const narrow=orbit*(v-.464)*(.254+.048*side);
    // The nasal root gathers under a held draw while the cheek rises.
    skin.morph.push(x+bx+side*.004*ala,
      y+by-narrow+.007*cheek+.004*ala-.005*corner,
      z+bz-.0034*fold+.007*cheek-.004*corner+.003*ala-.0022*crease);
    if(high){
      // A strike pulls the cheek upward and flares the nostril. An
      // uneven lift of the lip breaks the mirror symmetry of the sneer.
      const a=.79+.21*side;
      skin.wince.push(x+side*(.006*ala+.0022*corner+.004*cheek),
        y+a*(.014*cheek+.007*nose+.01*snarl)+.003*ala-.008*corner+.008*brow,
        z+.009*cheek+.005*ala-.007*corner+.005*snarl-.004*brow-.0053*fold-.0024*crease+.0041*root);
      const proud=corner*(.88-.12*side);
      const frontalis=bell(y,.614-.009*cos(13*x),.008)*bell(u,.083,.097);
      skin.lift.push(x+side*(.006*proud+.002*brow),
        y+(.025+.005*side)*brow+.01*proud+.005*cheek,
        z+.004*cheek+.001*brow-.003*proud-(.001+.003*age)*frontalis);
    }else{
      skin.wince.push(x,y-(v-.464)*.988*orbit-.004*orbit,z-.001*orbit);
    }
    const jaw=mandible(x,y,z,high?angle:angle*.771,jawWeight(y,z,lip,v));
    jaw[0]+=side*.0041*ala;
    jaw[1]+=.003*ala-.008*corner;
    jaw[2]+=(.004+age*.004)*ala;
    skin.jaw.push(...jaw);
    const seam=1-smooth((abs(v-.181)-.0011)/.0038);
    const interior=high?seam*lip:id==='P14'?0:bell(v,.181,.00116)*lip*.91;
    return 1-.971*interior;
  };
}

// Closure is brisk. The levator reopens the lid more gradually and
// decelerates over the final part of its travel.
function blinkAt(t,center,span) {
  const u=(t-center)/span;
  return smooth(u/.068)*(1-.803*smooth((u-.09)/.112)-.197*smooth((u-.144)/.126));
}

// The cinema can scrub backward, replay a release or skip the middle of
// an action. Evaluate from the animation clock without accumulated state.
export function performance(h,look) {
  const {id}=h;
  const skin=h.face.mesh,orbit=h.orbit?.mesh,hair=h.hair?.mesh;
  const features=h.features?.mesh,swing=h.swing;
  const stress=h.stress,lidStress=h.lidStress,earStress=h.earStress;
  const seedOffset=(id[0]==='K'?1.39:0)+Number(id.slice(1))*.871;
  const cycle=9.12+.413*sin(seedOffset);
  const [,turn,skew,,,angle,age]=expression(id);
  const blinkSpeed=.899+.29*age;
  const secondBlink=4.11+.47*cos(seedOffset);
  const intensity=.893+angle*.691-turn*2.03;
  const weapon=byId[id]?.weapon;
  const archer=shoots(id);
  const solar=id==='K13',focused=id==='P13',heavy=weapon==='mace';
  const bhima=id==='P14',king=id==='K14';
  const shout=(archer?.493:heavy?.754:.639)+.059*sin(seedOffset);
  const duelist=solar||focused;
  const gaspOut=solar?.414:focused?.532:heavy?.766:.603;
  const pressure=focused?.112:solar?.026:.014;
  // Both lids stay sealed through the initial head whip. Karna holds
  // the blink a fraction longer, then catches up as his jaw yields.
  const guard=solar?.112:focused?.101:.096;
  const reopenTime=solar?.066:focused?.074:.113;
  const high=h.high;
  const hairTargets=hair?.morphTargetDictionary;
  return (time,move=0,attack=0,seed=0,cast=0,motion,gestureWeight)=>{
    const phase=time+seed*2.417;
    const t=phase+seedOffset;
    const hit=motion?.hit??0,block=motion?.block??0,dodge=abs(motion?.dodge??0);
    const victory=motion?.victory??0,fall=motion?.fall??0;
    const shock=max(hit,motion?.shock??0),brace=max(block,motion?.brace??0);
    const hold=motion?.hold??0,charged=motion?.charged?1:0;
    const recovery=max(motion?.recover??0,(motion?.stagger??0)*(1-hit));
    const fatigue=clamp(max(motion?.fatigue??0,.43*recovery,.38*victory));
    // The nock leaves at .62 in armor-casts. An archer holds the seal
    // until then. A heavy swing starts its grunt on the downward stroke.
    const loose=cast-.62;
    const release=!cast?0:archer
      ?smooth(loose/(solar?.046:.039))*(1-smooth((loose-.046)/.091))
      :bell(loose,heavy?-.014:.018,heavy?.099:.073);
    // The eyes stay on the flight line for a beat after the string
    // clears. The hand has already relaxed by the time the brow eases.
    const follow=duelist?smooth(loose/.036)*(1-smooth((loose-.074)/.109)):0;
    const prepare=motion?.prepare??0;
    // A sampled duel already supplies the physical draw and release.
    // Keep the cast envelope for standalone invocations and mounted crews.
    const pull=motion?.duel&&motion.strain!==undefined?motion.strain:
      max(motion?.strain??0,smooth((cast-.116)/.403)*(1-smooth(loose/.105)));
    const breath=victory?bell(victory,.58,.151)*smooth(victory/.157):0;
    const exhale=max(breath,motion?.exhale??0);
    // A mace comes back over the shoulder on recovery and in the salute.
    // Let the expression crest with the raised chin, then fade to guard.
    const salute=(bhima||king)?smooth((victory-.341)/.239)*(1-smooth((victory-.752)/.219)):0;
    const gesture=max(salute*(1-shock),gestureWeight??maceGesture(id,attack,motion));
    const swagger=king?gesture:0,grin=bhima?gesture:0;
    const strain=max(pull,hold,(archer?.882:.66)*prepare);
    const anchor=archer?max(pull,hold,prepare):0;
    // A brief orienting response precedes the guard. The eye opens and
    // the brow rises first. Only the sustained contraction follows aim.
    const windup=max(motion?.anticipation??0,4*prepare*(1-prepare)),tracking=motion?.watch??0;
    const notice=max(windup,tracking);
    const startle=smooth(tracking/.46)*(1-smooth((tracking-.544)/.456));
    // Keep the eyes on the arrow while the drawing hand lets go. A
    // simultaneous incoming shot must not startle the eyes off target.
    const sightline=anchor+(1-anchor)*follow;
    const aim=motion?.duel&&duelist?1-victory:0;
    const braceEye=aim*(1-shock);
    const alert=max(startle,smooth(windup/.78))*(1-.85*(duelist?sightline:strain))*(1-shock);
    const restAfter=cast?(1-shock)*(duelist?
      bell(loose,.129,.091)*smooth(loose/.058):bell(loose,.165,.074)):0;
    const tremor=hold?hold*(.011+.012*charged+.021*fatigue)*sin(t*33.19+.56*sin(t*17.1)):0;
    const focus=clamp(.935*strain+.738*(1-strain)*follow+.769*brace+.513*dodge+.809*attack);
    // Follow the neck's inspiratory rise. The cheeks relax a fraction
    // later as air passes the teeth. Keep each soldier on his own clock.
    const chest=(time+seed*6.089)*2.29+cast;
    const inhale=.5+.5*sin(chest),vent=.5+.5*sin(chest-.48);
    const beat=Math.floor(t/cycle),tic=t-cycle*beat;
    const span=blinkSpeed*(1+.227*fatigue);
    const jitter=sin(beat*2.38+seedOffset);
    const second=secondBlink+.36*jitter;
    const blink=max(blinkAt(tic,.792+.21*cos(beat*1.83),span),
      blinkAt(tic,second,1.16*span),
      blinkAt(tic,second+.337,.831*span)*smooth(.4+.6*jitter));
    const contact=motion?.impactAge;
    // Hit and block share an age. Only a real hit starts the protective
    // blink. Other rigs supply a strength instead of elapsed seconds.
    const struck=contact<1&&shock>0;
    const reopening=struck?smooth((contact-guard)/(reopenTime+.031*fatigue)):0;
    const reflex=struck?smooth(contact/.049)*(1-reopening):
      max(smooth((hit-.046)/.367),smooth((shock-.053)/.586));
    // Blink on the way back to guard, once the arrow clears the line
    // of sight. An incoming attack immediately takes priority.
    const reset=archer?blinkAt(loose,solar?.212:.18,.56*span)*
      clamp(.26+.49*charged+.27*fatigue+17*skew+.21*sin((motion?.exchange??0)*2.19)):0;
    // Only Bhima throws his head back in laughter. The other fighters
    // blink once as they lift their chin and regain their guard.
    const saluteBlink=victory?(bhima?bell(victory,.631,.071):bell(victory,.545,.032)):0;
    const watchful=max(focus,notice,release,prepare,shock,recovery);
    const closed=max(max(blink,reset)*(1-smooth(watchful/.696))*(1-swagger),reflex,
      .96*smooth((grin-.43)/.54),saluteBlink,smooth(fall/.231));
    // A beat of compression follows the bowstring. Let the brow
    // release before the lower eyelid relaxes and the gaze settles.
    const aftershot=duelist?release:cast?bell(loose,.087,.052):0;
    const watch=motion?.duel?.071*(1-victory)+.035*notice:0;
    // Regain sight while the chin is still falling. A lingering wince
    // would otherwise narrow both eyes again just as the blink ends.
    const sight=struck?reopening*(1-smooth((contact-.246)/.229)):0;
    // Fatigue narrows a resting eye. While sighting, that same lower
    // lid is already raised and still needs travel for the release.
    const strainEye=braceEye*(.238+(solar?.062:.125)*sightline);
    const tiredEye=.116*fatigue*(1-.78*aim*sightline);
    const squint=clamp(.073+watch+strainEye+.204*max(focus,.935*follow)+.074*move+
      .31*shock-(duelist?.111:.152)*sight+.092*brace+tiredEye+
      .047*recovery+.125*aftershot+.028*restAfter+.026*charged*hold-(.231-.135*braceEye)*alert+.019*inhale+tremor+
      (bhima?.118+.335*grin:solar?.009*anchor:.089*swagger));
    // Arjuna bears down on the line of sight. Karna holds his chin
    // forward with a higher brow and the faint set of one lip corner.
    const tighten=bell(tic,second+.064,.11)*(1-focus);
    const settle=hold*bell(cast,solar?.515:.559,.037);
    const calm=.054+.074*inhale+.119*move+.041*notice+.094*tighten+.073*settle;
    const set=pressure*sightline+.205*braceEye*(1-sightline)+.061*charged*hold+.522*swagger-.126*grin;
    const effort=clamp(calm+.775*focus+set+.903*shock-.118*exhale-.043*fatigue-.166*alert+
      .059*release+.068*aftershot+.034*follow+tremor)*(1-fall);
    const recoil=(motion?.recoil??0)*(1-follow);
    const flinch=struck?shock*(1-.63*smooth((contact-.091)/.22)):shock;
    const wince=clamp(intensity*((heavy?.295:.174)*attack+(solar?.185:focused?.215:archer?.28:.366)*release+
      .80*flinch+.195*brace+.191*recoil+.136*dodge+.087*recovery+.087*fatigue*hold+.034*inhale*(1-anchor)))*(1-fall);
    const lift=clamp((.064+.041*sin(t*1.13)+.131*shock+.2*victory+.069*closed)*(1-.84*focus)+
      .455*alert+.148*recovery+.066*restAfter+.736*grin+.523*swagger+(solar?.037*anchor:0)+
      exhale*(.579-.268*release)*(1-.732*focus)*(1-.65*follow))*(1-fall);
    // Let the jaw release before the long exhalation. A tired fighter
    // needs more air and takes longer to regain a resting mouth.
    const gasp=vent**4,unclench=(1-focus)*(1-anchor);
    // Bhima almost closes his lips on the inhale. Lead the jaw with
    // the cheeks on the next laugh, then let it hang as he exhales.
    const smile=bhima?(.135+.088*vent-.067*focus+.57*grin)*(1-.92*shock):0;
    const rest=(.0003+.014*gasp+(.046+.067*inhale)*move+(.033+.084*gasp)*fatigue)*unclench+smile;
    const air=((solar?.182:.132)+.084*fatigue)*smooth((exhale-.23)/.77)+.057*breath+
      .116*restAfter+.107*recovery+(archer?.083+.086*windup:.083)*alert;
    // The masseter resists the initial blow, then the jaw drops as
    // the chest yields. Let it settle after the eyes have reopened.
    const recoilBreath=struck?hit*smooth((contact-(solar?.041:focused?.029:.027))/.091):shock**1.28;
    const action=max(shout*attack,(solar?.823:focused?.784:.766)*recoilBreath);
    // The short release flows into the longer exhalation. Switching to
    // the stronger of the two makes the chin drop a second time.
    const out=intensity*((gaspOut+.044*charged)*release+.081*aftershot);
    const airflow=duelist?out+(1-release)*air:max(out,air);
    const open=clamp((rest+max(intensity*action,airflow))*(1-swagger))*(1-fall)+.142*fall;
    const weight=skin.morphTargetInfluences;
    weight[0]=effort;
    weight[1]=open;
    weight[2]=high?wince:closed;
    if(high)weight[3]=lift;
    if(stress)stress.x=effort;
    if(earStress)earStress.x=effort;
    if(lidStress)lidStress.x=effort;
    if(features){
      features.morphTargetInfluences[0]=open;
      // The archers breathe through a narrow slit. Even a rim light
      // reaches very little enamel until the lips part on a gasp.
      if(bhima){
        features.material.color.setScalar(.38+.62*smooth((open-.11)/.56));
      }else{
        const exposure=duelist?(.64*open+.36*wince-.36)/.49:open*1.25;
        features.material.color.setScalar(.058+(archer?.54:.76)*smooth(exposure));
      }
    }
    if(look)look(t,focus,closed,squint,wince,age,motion,alert,release,recovery,fatigue,swagger);
    swing?.(phase,move,attack,cast,release,shock,recovery);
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
