// Both silhouettes start at the actual hairline. Arjuna draws the hair
// up off either temple. Karna's larger wave rolls over a low side part.
import {sides,tau} from './faces-atelier.mjs';
import {archerPart,hairlineY} from './faces-strands.mjs';

const {sin,cos,abs,PI}=Math;

// A lock holds together at its root and at each turn, with a softer
// halo between turns. Keep the individual hairs moving along the guide
// even where the lock is viewed end-on.
function curl(h,path,width,steps,count,spread=width,loose=false){
  const {hair,high,rand,n}=h;
  const hairTone=h.id==='P13'?0x1c1617:0x211718;
  let phase;
  if(width){
    const w=high?width:width*1.4;
    const taper=loose?[.024,.61,.93,1,.79,.54,.32,.091,.006]:[.03,.34,.89,1,.89,.77,.71,.49,.063];
    phase=h.sweep(hair,hairTone,path,taper.map(r=>w*r),n(steps,8,4),n(5,4,3),.81,true);
  }
  if(!high)return;
  for(let j=0;j<count;j++){
    // A loose lock fans into a small family of hairs. Give it a
    // single travelling bend with a few lighter ends separating from it.
    const outer=spread>.024&&j===0;
    const roll=rand()*tau,twist=(rand()-.5)*(outer?7.8:5.4);
    const offset=spread*(.47+rand()*.43+(outer?.79:j===0?.31:0));
    const ruffle=.001+(.16+.09*outer)*offset;
    const strand=path.map(([x,y,z],k)=>{
      const v=k/(path.length-1),a=roll+twist*v;
      const arc=sin(PI*v);
      const r=offset*(arc+(loose?.89*v*v:0))*(1+.20*sin(11*v+roll));
      const gap=ruffle*arc;
      return [x+r*cos(a)+gap*sin(15*v+roll),
        y+r*sin(a)+gap*sin(12*v-a),z+r*cos(a+v*4.7)+gap*cos(17*v-roll)];
    });
    const samples=outer&&steps>25?Math.ceil(steps*1.34):steps;
    const radius=(.00077+.00142*rand())*(spread<.024?.69:1);
    h.fiber(strand,radius,samples,outer||j%3?undefined:hairTone,.0047,outer?undefined:phase);
  }
}

function plant(h,a,rise=0){
  const [x,y,z]=h.surface(a,hairlineY(h.id,a)+rise);
  return [x-.007*sin(a),y,z-.008*cos(a)];
}

// New growth bends into a small fan before joining the heavier lengths.
// The outside fans turn toward the ear well before the part sweeps back.
function fringe(h,part){
  for(const side of sides){
    for(let i=0;i<28;i++){
      const q=(i+.42+.37*h.rand())/28;
      const a=part+(side*1.23-part)*q;
      const lean=sin(12*a+.7),roll=.013*cos(21*a);
      const temple=q*q,dx=side*(.063+.027*lean+.017*(1-q));
      const lift=.142+.028*lean-.137*temple;
      const n=5+Math.floor(6*h.rand());
      for(let j=0;j<n;j++){
        const root=a+.106*(h.rand()-.5);
        const [x,y,z]=plant(h,root,.001-.014*h.rand()**2);
        const reach=.31+.68*h.rand(),wave=.051*(h.rand()-.5);
        const path=Array.from({length:7},(_,k)=>{
          const u=k/6,t=u*reach,f=sin(PI*t*.8);
          const across=dx*t*(.34+.66*t)+wave*f+.005*sin(7*t+root*13)*f;
          return [x+across*cos(a)+.038*f*sin(a),
            y+lift*t+roll*f+.009*sin(4*t),
            z+.042*f*cos(a)-across*sin(a)-(.022+.112*temple)*t*t];
        });
        h.fiber(path,.00034+.00072*h.rand(),8,j%4?h.hairTone:undefined,.004);
      }
    }
  }
}

// Short, backward-curving fans shade the root of the ear. The low tips
// gather toward the cheekbone instead of ending in a straight row.
function sideburn(h,side){
  const sun=h.id==='K13',n=h.high?10:1;
  for(let i=0;i<n;i++){
    const q=(i+.5)/n,phase=q*8+side;
    const y0=.627+.037*sin(phase);
    const y1=(sun?.345:.314)+.357*(q-.43)**2+.009*sin(i*4);
    const path=Array.from({length:8},(_,j)=>{
      const v=j/7;
      const a=side*(1.102+.253*q+.025*sin(v*5+phase)-.047*sin(v*PI)+.134*v*v*(.45-q));
      const [x,y,z]=h.surface(a,y0+(y1-y0)*v);
      const depth=.009+.01*sin(PI*v);
      return [x+depth*sin(a),y,z+depth*cos(a)];
    });
    curl(h,path,h.high?.014:.028,13,4,.009,true);
  }
}

function crown(h,side,part){
  const sun=h.id==='K13',n=h.n(9,5,0);
  const highSide=sun&&side>0;
  for(let i=0;i<n;i++){
    const q=(i+.12+.29*h.rand())/n,t=q**1.27;
    const a=part+(side*.894-part)*t;
    const [x,y,z]=plant(h,a,.016*h.rand());
    const root=x*side;
    // The upper wave folds over the one beneath it. Offset their crests
    // across the top of the head and let shorter lengths cross the back.
    const roll=sin(8*q+side),flute=sin(2.38*i+side);
    const over=(highSide?.062:sun?.033:.046)*t+.021*roll+.011*flute;
    const lift=(highSide?.046:!sun?.009:0)+.029*flute+.014*roll;
    const rise=lift+.031*cos(PI*t*.81);
    const front=.02*sin(i*3.66-side)+.016*roll;
    const path=[
      [root,y,z],
      [root+.024-.013*roll,y+.053,z+.032],
      [root+.053+over*.36,y+.115+lift*.47-.029*t,z+.047+front*.42-.032*t],
      [.063+.274*t+over*.61,.895+rise-.085*t,.304+front-.107*t],
      [.081+.289*t+over*.73,.949+rise-.179*t,.209+front-.106*t],
      [.063+.309*t+over*.46,.987+lift-.221*t+.026*roll,.071-.077*t],
      [.036+.328*t+.038*flute,1.019+lift-.256*t,-.058-.067*t],
      [.067+.295*t+.042*roll,.973+lift-.271*t,-.226],
      [.061+.22*t,.891-.264*t,-.343],
    ];
    if(sun)path.push([.105+.234*t,.725-.256*t,-.456],[.156+.188*t,.464-.19*t,-.613]);
    else path.push([.029+.101*t,.941-.131*t,-.388],[.018+.061*t,1.006,-.377]);
    const width=.053+.017*h.rand();
    curl(h,path.map(([x,y,z])=>[x*side,y,z]),width,26,5,width*1.26);
  }
}

// The temporal locks swell out above the ear, double back over the arch
// and break away from the larger roll lying over the forehead.
function temple(h,side){
  const sun=h.id==='K13',n=h.n(7,3,0);
  for(let i=0;i<n;i++){
    const q=(i+.28)/n,a=side*(1.285-.616*q);
    const [x,y,z]=plant(h,a,.007);
    const roll=sin(8.3*q+side),delta=.026*cos(2.6*i+side);
    const turn=.051*roll+.92*delta;
    const height=.476+.219*q+delta;
    const path=[
      [x*side,y,z],[x*side+.025,y+.021+.027*q,z+.018],
      [.343-.039*q,y+.049*q+.012,z-.009],
      [.35+.024*roll,height+.058+.081*q,.096+.095*q],
      [.386+.051*q+delta,height+.044+turn,.02+.052*q],
      [.374+.046*q+.029*roll,height+.068+turn*.8,-.107+.039*roll],
      [.353+.058*q+delta,height+.106-.049*roll,-.223],
      [.341+.077*q+.052*roll,height+.058-.052*roll,-.317+delta],
      [.314+.097*q+delta,height-.033-.043*roll,-.412],
    ];
    if(sun){
      const phase=2.4*i+side;
      for(let j=1;j<=6;j++){
        const v=j/6,twist=phase+7*v;
        const x=.314+.097*q+(.156+.062*q)*v+.071*sin(twist);
        const y=height-.033+(.545*q-.081+turn-height)*v+.081*cos(twist);
        path.push([x,y,-.412-(.52+.102*sin(phase))*v]);
      }
    }else path.push([.207+.061*q,.55+.122*q,-.443],[.118+.02*q,.817,-.37]);
    const w=.05+.016*h.rand();
    curl(h,path.map(([x,y,z])=>[side*x,y,z]),sun?w*.79:w,sun?32:26,3,.048,sun);
  }
}

// The lengths emerging from the nape take part in the gust later than
// the top wave. Their inner sides overlap behind the earrings.
function nape(h){
  const sun=h.id==='K13',n=h.n(18,9,5);
  for(let i=0;i<n;i++){
    const q=(i+.57)/n,side=q<.5?-1:1,a=(q-.5)*2.91;
    const phase=i*2.369+side*.8;
    const wave=.062+.028*h.rand(),width=h.n(.06+.036*h.rand(),.083,.112);
    const reach=(sun?1.11:.615)+.181*cos(phase);
    const arc=abs(sin(a)),tip=(sun?.055+.241*sin(a*3.73)**2:-.262)+.129*sin(phase*1.33);
    const path=Array.from({length:14},(_,j)=>{
      const v=j/13,s=sin(PI*v);
      const spread=.311+.129*s+.094*v;
      const roll=phase+(8.17+1.37*sin(3.2*a))*v;
      const offset=wave*(.12+.64*s+.61*v);
      const x=sin(a)*spread+offset*sin(roll)+(sun?.271:-.096)*v*v;
      const y=.89-.084*arc+(tip-.89+.084*arc)*v+offset*cos(roll*.849)-(sun?.088*s:0);
      const z=-.231-.117*cos(a)-reach*(sun?v*(.427+.573*v):v*v)+.099*arc+offset*sin(roll+.96);
      return [x,y,z];
    });
    curl(h,path,sun?width*.84:width,25,3,.061,true);
  }
}

// Long upper locks pull away above Karna's shoulder. Use an open helix
// for the lifted ends so neighbouring tufts can catch different light.
function gust(h){
  for(const side of sides){
    const n=side>0?13:4;
    for(let i=0;i<n;i++){
      const q=(i+.5)/n,phase=2.398*i+side;
      const a=side*(.023+.761*q);
      const [x,y,z]=plant(h,a,.023);
      const height=(side>0?.988-.371*q:.928-.148*q)+.035*sin(phase);
      const crest=height+.053+.092*q;
      const path=[
        [x*side,y,z],[x*side+.039,y+.101,z+.054],
        [.122+.171*q,crest-.073,.344-.106*q],
        [.211+.151*q,crest,.303-.109*q],
        [.301+.121*q,crest-.036,.219-.067*q],
        [.387+.082*q,height+.023,.151-.068*q],
      ];
      // A sheet of wind lifts the wave. Let lighter groups turn
      // independently, separating into shorter curls on the return.
      const reach=(side>0?1.029:.79)+.198*sin(phase+.72);
      const roll=phase*.741,fall=(side>0?.028-.182*q:-.128-.104*q)+.079*cos(phase);
      // The free lengths straighten as they accelerate. Decreasing
      // curvature through the last turn keeps the silhouette soft
      // when the camera looks down the length of the curl.
      const pitch=8.12+1.57*sin(phase*.74);
      for(let j=1;j<=14;j++){
        const v=j/14,t=roll+pitch*v*(1.24-.24*v)+.21*sin(6*v+roll);
        // The windward side lies against the head as it turns past
        // the ear. The far side opens into the longer airborne lengths.
        const r=(.084+.021*sin(1.7*phase))*(.39+.56*sin(PI*v)+.48*v)*(side>0?1:.72);
        path.push([.412+.073*q+(side>0?.415:-.089)*v+.54*r*cos(t),
          height+fall*v+r*sin(t)+.035*v*v*cos(roll+8*v),.138-.064*q-reach*v+.14*r*cos(t)]);
      }
      const w=(i%3===1?.037:.014)+.013*h.rand();
      curl(h,path.map(([x,y,z])=>[side*x,y,z]),w,51,5,.049,true);
    }
  }
}

// The hair above the part lifts in overlapping, alternating waves before
// turning back. Let the broader one cross the part above the roots.
function parting(h,part){
  const sun=h.id==='K13';
  for(let i=0;i<7;i++){
    const q=i/3-1,a=part+.226*q;
    const [x,y,z]=plant(h,a,.024);
    const drift=(sun?.091:-.043)+.019*sin(i*2.4),rise=.024*cos(i*1.58);
    const path=[
      [x,y,z],[x+.013*q,y+.074,z+.028],[x+.042*q,.872+rise,.332],
      [.129*q+drift*.66,.94+rise,.267],
      [.162*q+drift,1.028+rise-.036*q*q,.159],
      [.141*q+drift*.73,1.051-.032*q*q,.02],
      [.146*q-.022*rise,1.013+rise,-.114],
      [.121*q-drift,.979+rise,-.237],
      [.09*q,sun?.771:.964,-.398],
    ];
    curl(h,path,.047,24,3,.051);
  }
}

function stray(h,side){
  const sun=h.id==='K13';
  for(let i=0;i<4;i++){
    const q=i/3,angle=side*(.294+.341*q);
    const [x,y,z]=plant(h,angle,.019);
    const twist=i*2.391+side;
    const fall=sun&&side<0;
    const height=(fall?.924:.961)-.087*q;
    const path=fall?[
      [x*side,y,z],[.186,.841,.323],[.243,height,.304],[.297,height-.047,.279],
      [.341,.777,.266],[.356,.697,.248],[.364,.623,.245],
      [.368,.56,.25],[.396,.5,.246],[.422,.442,.22],
      [.445,.385,.199],[.462,.325,.171],[.461,.258,.142],
      [.493,.187,.098],[.592,.131,.063],[.63,.089,.013],[.599,.036,-.041],
    ]:[
      [x*side,y,z],[.159+.071*q,.862,.341-.047*q],[.259+.063*q,height,.291-.041*q],
      [.326+.072*q,height-.031,.178],[.364+.056*q,height-.094,.103],
      [.401+.027*q,height-.149,.041],[.467,height-.166,-.039],
      [.508-.031*q,height-.151,-.138],[.457-.017*q,height-.187,-.219],
      [.419+.055*q,height-.285,-.278],[.462+.035*q,height-.381,-.386],
      [.499+.092*q,height-.428,-.521],[.541+.086*q,height-.563,-.674],
    ];
    curl(h,path.map(([x,y,z],j)=>{
      const v=j/(path.length-1),r=(fall?.021:.038)*sin(PI*v);
      // Keep the loose temple lengths falling in front of the ear
      // until they join the backward stream beneath it.
      const spread=fall?(q-.42)*v:0;
      const rake=sun?0:v*(.111-.061*side+.079*q);
      return [side*(x+r*cos(.716*j+twist)+.122*spread-.28*rake),
        y+.69*r*sin(.683*j+twist)-.147*spread-rake,z+.56*r*cos(.718*j+twist)-.083*spread];
    }),fall?.006:i===2?.012:.007,fall?74:48,4,fall?.012:.023,true);
  }
  if(!sun)for(let i=0;i<3;i++){
    const q=i/2,tilt=.071*sin(i*2.63-side);
    const path=[[.061,.756,.273],[.145,.914,.329],[.222,.97+tilt,.316],
      [.331,.906+tilt,.247],[.361,.749+.153*q,.192],[.351,.637+.107*q,.152],
      [.386,.581+.159*q,.071],[.415,.589+.174*q,.006],[.441,.597+.163*q,-.096],
      [.431,.536+.179*q,-.207],[.394,.411+.169*q,-.294],[.478,.33+.093*q,-.371],
      [.547,.221+.153*q,-.449],[.586,.162+.109*q,-.63]];
    curl(h,path.map(([x,y,z],j)=>[side*x+.019*cos(j*.82+i),y+.033*sin(j*.791+i),z+.016*sin(j*.894+side)]),.012,44,4,.032,true);
  }
  for(let i=0;i<3;i++){
    const t=i/3,high=1.067+.034*sin(4*i+side);
    const path=[[.021,.755,.291],[.089,.884,.371],[.225,.942,.352],
      [.284+.04*t,1.003,.236],[.251+.062*t,high,.128],
      [.208,high+.013,.011],[.142+.043*t,1.038,-.111],[.097,.922,-.232]];
    curl(h,path.map(([x,y,z],j)=>[side*(x+.039*sin(j*1.25+side+i)),y+.044*cos(j*.97+i+side),z]),0,37,4,.039);
  }
}

function forelock(h){
  if(h.id==='P13'){
    // One tendril turns under the corner of the eye. Its longer fork
    // follows the outside of the cheek and drops toward the jaw.
    const start=[plant(h,-.474),[-.193,.766,.351],[-.212,.71,.355],
      [-.184,.642,.35],[-.199,.548,.35],[-.24,.493,.338]];
    curl(h,[...start,[-.275,.449,.317],[-.274,.388,.308],[-.233,.327,.343],
      [-.235,.262,.338],[-.271,.206,.32],[-.303,.18,.292]],.011,49,5,.017);
    curl(h,[...start,[-.25,.462,.342],[-.22,.421,.351],[-.157,.393,.367],
      [-.114,.365,.382],[-.102,.322,.386],[-.118,.294,.382]],.0061,48,4,.007);
    curl(h,[plant(h,-.57),[-.237,.78,.332],[-.232,.69,.34],[-.196,.62,.35],
      [-.204,.54,.348],[-.287,.465,.29],[-.299,.37,.253],[-.257,.275,.30],
      [-.264,.2,.306]],.0049,42,4,.009);
    curl(h,[plant(h,.41),[.177,.802,.339],[.214,.719,.324],[.206,.656,.335],
      [.181,.598,.35],[.214,.548,.341],[.28,.494,.274],[.29,.43,.227],
      [.265,.381,.242]],.008,32,4,.011);
  }else{
    const temple=[plant(h,.417),[.154,.819,.353],[.208,.781,.347],
      [.212,.694,.343],[.198,.609,.35],[.225,.532,.332]];
    curl(h,[...temple,[.269,.467,.298],[.276,.398,.294],[.269,.345,.292]],.007,42,4,.011,true);
    curl(h,[...temple,[.253,.452,.323],[.241,.391,.324],[.217,.353,.337]],0,40,2,.007,true);
    curl(h,[plant(h,-.378),[-.163,.837,.362],[-.242,.745,.339],[-.241,.619,.311],
      [-.27,.562,.276],[-.293,.518,.238],[-.278,.427,.235]],.005,29,4,.012,true);
  }
}

// The short locks drawn back over the parietal ridge converge at
// the cuff. Their loose ends overlap the last turn of the knot.
function gathered(h){
  for(const side of sides)for(let i=0;i<3;i++){
    const q=i/2,fold=.031*cos(4.37*i+side);
    const line=[plant(h,side*(.716+.361*q),.021),
      [side*.334,.727+.093*q,.169],[side*(.383+fold),.826+.108*q,.078],
      [side*(.344+fold),.912+.067*q,-.033],[side*.307,.917+.055*q,-.166],
      [side*(.252+fold),.907+.064*q,-.278],[side*.171,.968+.037*q,-.349],
      [side*.095,1.026,-.387]];
    curl(h,line,.035+.006*q,29,4,.048);
  }
}

export function archerLocks(h){
  // Warm reflected light along the oiled lengths and crest.
  if(h.high)h.hair.material.hairSheen=1;
  const part=archerPart(h.id);
  nape(h);
  if(!h.mid)return;
  for(const side of sides){
    sideburn(h,side);
    temple(h,side);
    crown(h,side,part);
  }
  if(!h.high)return;
  parting(h,part);
  fringe(h,part);
  if(h.id==='K13')gust(h);
  else gathered(h);
  for(const side of sides)stray(h,side);
  forelock(h);
  collar(h);
}

function collar(h){
  // The underside of the wave rolls around the mastoid and the top of
  // the collar. A lower layer fills the gap beneath the airborne ends.
  const sun=h.id==='K13';
  for(const side of sides)for(let i=0;i<4;i++){
    const q=i/3,phase=i*2.4+side;
    const path=Array.from({length:11},(_,j)=>{
      const v=j/10,arc=sin(PI*v),turn=phase+8.6*v;
      const x=.188+.065*q+.204*arc+.123*v+.053*sin(turn)*arc;
      const y=.816-.126*q-(sun?.573:.831)*v+.064*arc*cos(turn);
      const z=-.157-(sun?.879:.16)*v+.091*arc*sin(turn);
      return [x*side+(sun?.148*v*v:0),y,z];
    });
    curl(h,path,.044+.023*h.rand(),21,2,.054,true);
  }
}

export function ponytail(h){
  // The plume rises through the cuff, opens into separate spirals, then
  // trails behind the fletching. Its own wind phase starts at the tie.
  const n=h.n(16,7,4);
  for(let i=0;i<n;i++){
    const a=tau*i/n,phase=i*2.399;
    // Neighbouring curls share the bulk of their arc. The fine ends
    // roll off at staggered heights, staying gathered in the gust.
    const reach=1.012+.147*sin(3*a)+.056*cos(phase);
    const path=Array.from({length:15},(_,j)=>{
      const t=j/14;
      const w=phase+(9.2+1.46*sin(a*3))*t;
      const s=sin(PI*t),r=.067+.118*s+.086*t*t;
      const turn=(.033+.051*t)*t;
      const x=r*sin(a+1.33*t)-.155*s-.29*t*t+turn*cos(w);
      const y=1.084+.221*s-.593*t*t+r*.68*cos(a+.93*t)+turn*sin(w);
      return [x,y,-.367-reach*t*(.72+.28*t)+.046*s*cos(w)+.067*t*t*sin(w)];
    });
    curl(h,path,h.n(.053+.014*h.rand(),.063,.084),36,4,.046,i%4===1);
  }
}
