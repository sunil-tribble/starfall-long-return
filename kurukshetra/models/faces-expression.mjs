import {byId} from '../grand/champions.mjs';
import {archerBreath} from './armor-duel.mjs';
import {mandible} from './faces-mandible.mjs';
import {expression,planes,sitter} from './faces-likeness.mjs';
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
    // A broad smile carries the moustache upward with the upper lip.
    // Without that lift, the ends fall across the exposed incisors.
    const smile=id==='P14'?bell(y,.207,.043)*bell(x,0,.159)*smooth((z-.205)/.091)*smooth((y-.166)/.034):0;
    if(weight||smile){
      if(!shape)shape=hair.jaw=Float32Array.from(p);
      shape.set(mandible(x,y,z,angle,weight),i);
      shape[i+1]+=.012*smile;
    }
  }
}

// Store absolute targets and derive normals once at construction. The
// cheek continues into the nose instead of hinging at the mouth corner.
export function expressions(h,skin) {
  if(!h.mid)return null;
  const {id,high}=h;
  const [span,,skew,,,angle,age]=expression(id);
  // Arjuna draws a taut, broad line. Karna sets the opposite
  // corner and gathers his lips. Both keep the central seal.
  const archer=shoots(id),pull=archer?.24:.56;
  const draw=id==='P13'?1:id==='K13'?-1:0;
  const lead=draw?-draw:skew*91;
  const stronger=draw?-draw:Math.sign(skew)*(.54+40*abs(skew));
  const laugh=id==='P14',joy=laugh?1:.15;
  const width=planes[sitter(id)][2];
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
    // The cheek bunches under the outer third of the lower lid. Carry
    // the volume into a soft arc, fading before the mobile lid margin.
    let cushion=0,roll=0;
    if(high&&y>.327&&y<.447){
      const arc=y-.408-.23*(u-.147)-1.2*(u-.147)**2;
      const pressure=(1+.21*lead*side)*bell(u,.164,.067)*smooth((.447-y)/.037);
      cushion=pressure*bell(arc,-.009,.027)*smooth((y-.327)/.024);
      roll=pressure*bell(arc,.006,.0084);
    }
    // The fine folds at the temple fan out as the cheek pushes against the orbit.
    const fan=bell(u,.227,.031)*bell(y,.458,.041);
    const turn=(u-.195)*(.36+.046*side);
    const crease=high?fan*(.41+age)*(.69*bell(y,.464+turn,.0057)
      +bell(y,.458-turn,.0053)+.47*bell(y,.452-2*turn,.0061)):0;
    const fold=high?pull*bell(u,.088+.389*(.284-y),.014)*bell(y,.222,.068):0;
    // Center the lateral pull on this sitter's own alar cartilage.
    const ala=bell(u,width,.039)*bell(v,.291,.036)*(.9+side*skew*22);
    // The septum follows a little of the lift. Raising only the
    // outer rim would pinch the nostril into a slit on a hard wince.
    const rim=bell(u,.6*width,.046)*bell(v,.29,.046);
    const nose=pull*bell(u,.061,.051)*bell(y,.264,.066);
    const snarl=pull*bell(u,.071,.059)*bell(y,.221,.029);
    // At field scale the painted eye contracts with the brow. The
    // separate wince pose below closes it without a second material.
    const orbit=high?0:bell(u,.142,.097)*(1-smooth((abs(v-.466)-.018)/.019));
    const narrow=orbit*(v-.464)*(.254+.048*side);
    // The nasal root gathers under a held draw while the cheek rises.
    skin.morph.push(x+bx+side*.004*ala,
      y+by-narrow+.007*cheek+.005*cushion+.0036*rim-.005*corner,
      z+bz-.0034*fold+.007*cheek+.0024*cushion-.0016*roll-.004*corner+.003*ala-.0022*crease);
    if(high){
      // A strike pulls the cheek upward and flares the nostril. An
      // uneven lift of the lip breaks the mirror symmetry of the sneer.
      const a=.74+.26*side*stronger;
      skin.wince.push(x-.24*bx+side*(.006*ala+.0022*corner+.004*cheek),
        y-.24*by+a*(.011*cheek+.007*nose+.01*snarl)+.003*cushion+.0033*rim-.008*corner,
        z-.24*bz+.007*cheek+.002*cushion-.002*roll+.005*ala-.007*corner+.005*snarl-.0053*fold-.0024*crease+.0041*root);
      const proud=corner*(.88-.12*side);
      const frontalis=bell(y,.614-.009*cos(13*x),.008)*bell(u,.083,.097);
      // Keep the rising brow attached to the hair roots, which travel
      // back along the corrugator. A laugh also drives the cheek upward.
      skin.lift.push(x-.76*bx+side*.006*proud,
        y-.76*by+.01*proud+.005*cheek+joy*.01*cushion,
        z-.76*bz+.004*cheek+joy*(.004*cushion-.0028*roll-.002*crease)-.003*proud-(.001+.003*age)*frontalis);
    }else{
      skin.wince.push(x,y-(v-.464)*.988*orbit-.004*orbit,z-.001*orbit);
    }
    const jaw=mandible(x,y,z,high?angle:angle*.771,jawWeight(y,z,lip,v));
    jaw[0]+=side*.0041*ala;
    jaw[1]+=.0027*rim-.008*corner;
    jaw[2]+=(.004+age*.004)*ala;
    if(high&&v<.413&&u<.296){
      const k=skin.morph.length-3;
      const q=u/span,d=v-.181;
      const bias=lead*side;
      // Roll the exposed red lip inward, pressing both sides against
      // the teeth. Keep the two contacting edges together through aim.
      const mouth=bell(q,0,.89)*bell(d,0,.031);
      const compression=mouth*smooth((abs(d)-.005)/.018);
      const knot=bell(q,.93,.353)*bell(d,.001,.039);
      const chin=bell(q,0,.73)*bell(v,.115,.036);
      const pinch=bell(q,.38,.357)*bell(d,.001,.03);
      // The lateral seal sits inside the mouth corner. As the more
      // active side pulls in, a dimple forms short of the commissure.
      const pullSide=side*stronger;
      const tuck=bell(q,.713+.051*pullSide,.205)*bell(d,0,.025);
      const seal=(.0014*bias+.0012+.0005*draw)*mouth;
      skin.morph[k]+=(.019*draw+.008)*x*(mouth+.64*knot);
      skin.morph[k+1]+=seal-(d>0?.0077:-.0103)*compression+.0038*chin+
        (.0032*bias-.0025-.0016*draw)*knot-(.002+.0018*pullSide)*tuck;
      skin.morph[k+2]+=.0038*chin-.004*mouth-.003*compression-.0035*knot-(.001+.001*pullSide)*tuck;
      skin.wince[k+1]+=(.0024*pullSide+.0036)*knot+.0028*mouth-.0011*pinch;
      skin.wince[k+2]+=.0034*pinch-.0026*knot;
      // On an outbreath the lip rounds forward and clears the lower
      // incisors. A laughing mouth spreads instead of pursing.
      if(!laugh){
        jaw[0]-=.034*x*(mouth+.72*knot);
        const lower=smooth(-d/.0037)*bell(q,.14,.523)*bell(d,0,.026);
        jaw[1]+=.0012*pinch-(.0043+.0026*pullSide)*knot-.0024*lower+.0015*tuck;
        jaw[2]+=.0062*mouth+.0017*compression;
      }
      skin.lift[k+1]+=(.0024-.0022*bias)*knot-.0027*chin+(.002+.0038*pullSide)*tuck;
      skin.lift[k+2]+=.0034*(1-joy)*mouth+.002*tuck;
      // Draw the outer cheek in behind a raised, slanting pad. Its
      // inner edge follows the nasal wing down to the mouth corner.
      const cheekbone=smooth((.413-v)/.069)*bell(v,.286,.083);
      const arc=u-.088-.427*(.287-v)-.39*skew*side;
      const pad=bell(arc,.041,.047)*cheekbone;
      const furrow=bell(arc,.004,.012)*bell(v,.254,.047);
      const hollow=bell(u,.181+.56*(v-.255),.047)*bell(v,.244,.063);
      const tension=(.88+.28*bias)*(.88+.24*age);
      skin.morph[k]+=side*.0039*pad;
      skin.morph[k+1]+=tension*(.0079*pad+.0012*rim);
      skin.morph[k+2]+=tension*(.0052*pad-.0011*furrow-.0057*hollow);
      skin.wince[k+1]+=(1+.25*pullSide)*(.0065*pad+.0017*rim);
      skin.wince[k+2]+=.0023*pad-.0011*furrow-.0028*hollow;
      skin.lift[k]+=.0053*side*ala;
      skin.lift[k+1]+=.0027*ala-.0044*pad;
      skin.lift[k+2]+=.0031*ala-.0018*pad;
    }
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
  // Resting tension follows the sitter's mouth and age. Arjuna stays
  // under his brow, while Karna keeps his chin firm and eyes level.
  const poise=focused?.46:solar?.26:king?.115:clamp(.127-13*turn-.062*age);
  const ease=solar?.103:king?.208:clamp(turn*13);
  const gaspOut=solar?.414:focused?.463:heavy?.766:.603;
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
    const bodyTime=time+seed*6.089,chest=bodyTime*2.29+cast;
    let inhale=.5+.5*sin(chest),vent=.5+.5*sin(chest-.48);
    if(aim){
      const blend=aim*(1-fall);
      inhale+=blend*(.5+.5*archerBreath(solar,bodyTime,cast)-inhale);
      vent+=blend*(.5+.5*archerBreath(solar,bodyTime-.18,cast)-vent);
    }
    const quiet=1-smooth(max(focus,aim,move,notice,victory,gesture,shock,recovery,release,exhale));
    const restingTension=poise*quiet*(.63+.37*inhale);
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
    // Re-engage the lower lid after the startle. Keep the quick
    // brow response and the held breath independent of the cheek.
    const strainEye=braceEye*(.307+(solar?.048:.089)*sightline+.079*recovery);
    const tiredEye=.116*fatigue*(1-.78*aim*sightline);
    const squint=clamp(.073+watch+strainEye+.204*max(focus,.935*follow)+.074*move+
      .31*shock-(duelist?.111:.152)*sight+.092*brace+tiredEye+
      .047*recovery+.125*aftershot+.028*restAfter+.026*charged*hold-(.231-.135*braceEye)*alert+.019*inhale+tremor+
      .28*restingTension+(bhima?.118+.335*grin:solar?.009*anchor:.089*swagger));
    // Arjuna bears down on the line of sight. Karna holds his chin
    // forward with a higher brow and the faint set of one lip corner.
    const tighten=bell(tic,second+.064,.11)*(1-focus);
    const settle=hold*bell(cast,solar?.515:.559,.037);
    const calm=.054+.074*inhale+.119*move+.041*notice+.094*tighten+.073*settle+restingTension;
    const set=pressure*sightline+.205*braceEye*(1-sightline)+.061*charged*hold+.522*swagger-.126*grin;
    const effort=clamp(calm+.775*focus+set+.903*shock-.118*exhale-.043*fatigue-.166*alert+
      .059*release+.068*aftershot+.034*follow+tremor)*(1-fall);
    const recoil=(motion?.recoil??0)*(1-follow);
    const flinch=struck?shock*(1-.63*smooth((contact-.091)/.22)):shock;
    const wince=clamp(intensity*((heavy?.295:.174)*attack+(solar?.185:focused?.215:archer?.28:.366)*release+
      .80*flinch+.195*brace+.191*recoil+.136*dodge+.087*recovery+
      .087*fatigue*hold+.059*inhale*(1-anchor)+.056*fatigue*vent*(1-focus)))*(1-fall);
    // One side of the upper lip lets go as the chin settles. Keep
    // this small response out of the archer's held breath.
    const relax=quiet*.124*vent*(1-inhale);
    const lift=clamp((.064+.041*sin(t*1.13)+.131*shock+.2*victory+.069*closed)*(1-.84*focus)+
      relax+ease*quiet*(.43+.57*vent)+(.455-.085*braceEye*recovery)*alert+.148*recovery+.066*restAfter+.619*grin+.372*swagger+
      (solar?.124*anchor:0)+exhale*(.579-.268*release)*(1-.732*focus)*(1-.65*follow)*(1-.89*gesture))*(1-fall);
    // Let the jaw release before the long exhalation. A tired fighter
    // needs more air and takes longer to regain a resting mouth.
    const gasp=vent**4,unclench=(1-focus)*(1-anchor);
    // Bhima's cheeks stay lifted as the jaw recoils between laughs.
    // Only the long salute has time for the second breath.
    const laugh=grin&&victory?grin*(.182*bell(victory,.559,.03)+.119*bell(victory,.69,.036)):0;
    const smile=bhima?(.16+.123*vent-.067*focus+.568*grin-laugh)*(1-.92*shock):0;
    const rest=(.0003+.014*gasp+(bhima?0:.106*quiet*vent**3)+
      (.046+.067*inhale)*move+(.049+.121*gasp)*fatigue)*unclench+smile;
    // Take air before the draw, narrowing to a seal as the arm loads.
    const intake=duelist&&motion?.duel
      ?(.072+(solar?.219:.193)*windup)*alert*(1-anchor)*(1-exhale)
      :(archer?.083+.086*windup:.083)*alert;
    const air=((solar?.245:focused?.22:bhima?.132:.241)+.084*fatigue)*smooth((exhale-.23)/.77)+.057*breath+
      .116*restAfter+.107*recovery+intake;
    // The masseter resists the initial blow, then the jaw drops as
    // the chest yields. Let it settle after the eyes have reopened.
    const recoilBreath=struck?hit*smooth((contact-(solar?.029:focused?.021:.019))/.084):shock**1.28;
    const reflexOpen=intensity*(solar?.823:focused?.784:.766);
    // The next draw can start mid-gasp. Ease through the release and
    // the gasp in turn, or the jaw dips twice as one overtakes the other.
    const out=intensity*((gaspOut+.044*charged)*release+.081*aftershot);
    const airflow=duelist?out+(1-release)*air:max(out,air);
    const response=duelist?airflow+(reflexOpen-airflow)*recoilBreath:max(reflexOpen*recoilBreath,airflow);
    const open=clamp((rest+max(intensity*shout*attack,response))*(1-swagger))*(1-fall)+.142*fall;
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
      updateHair(wind,hairTargets,t,seed,move,attack,cast,effort,lift,wince,hit,h.group.parent?.rotation);
    }
  };
}
