import {expression} from './faces-likeness.mjs';
import {browMotion} from './faces-hair-brows.mjs';
import {comb,growth,edge} from './faces-hair-guides.mjs';
import {sides,tau} from './faces-atelier.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,max,min}=Math;
const limit=x=>max(0,min(1,x));

// Keep a thin but nondegenerate strip for the rest normal. The material
// gives each strand its true width after projecting the animated guide.
export function strands(h) {
  const {hair,grid,rand}=h;
  hair.material.side=T.DoubleSide;
  const elder=h.hairTone>0x665050;
  const palette=elder?
    [0xe4d9cd,0xb1a6a3,0xf6f1e9,0x807979,0x9b9392]:
    [0x311f1d,0x21181b,0x342523,0x433730,0x25181a,0x23181a,0x493931];
  function fiber(controls,radius,steps=12,pigment,arc=0,phase){
    const tone=pigment??palette[Math.floor(rand()*palette.length)];
    // A fine curl may be combed away from the wider guide by several
    // millimetres. Replant its first sample into the local scalp so
    // the end cannot hang in front of the forehead when seen in profile.
    const [x,y,z]=controls[0];
    if(steps>=10&&y>.595&&y<.834&&z>.097&&abs(x)<.369){
      const angle=Math.atan2(x,z+.043);
      const ground=h.surface(angle,y);
      if(Math.hypot(ground[0]-x,ground[2]-z)<.088){
        ground[0]-=.006*sin(angle);
        ground[2]-=.006*cos(angle);
        controls=[ground,...controls.slice(1)];
      }
    }
    const start=hair.position.length;
    const p=new T.Vector3(),tangent=new T.Vector3(),normal=new T.Vector3(),across=new T.Vector3();
    const shift=rand(),variation=.77+rand()*.37;
    // Strays along the crown silhouette need more samples than stubble.
    const crown=controls[0][1]>.693 && steps>14;
    const tip=controls.at(-1);
    const cheek=(h.id==='P13'||h.id==='K13')&&crown&&tip[2]>.19&&tip[1]<.53;
    const sections=steps>6?max(controls.length,Math.ceil((crown?1:.71)*steps)):steps;
    const path=comb(controls,sections);
    let t;
    grid(hair,tone,1,sections,(u,v,j)=>{
      if(!j){
        t=path(v,p,tangent);
        normal.set(p.x,p.y-.63,p.z+.095).normalize();
        across.crossVectors(tangent,normal).normalize();
      }
      v=t;
      // A twisted fiber presents a changing width to the camera.
      // Vary its taper along the guide, so it never pulses with wind.
      const taper=(.118+1.065*sin(PI*v))*(1-v*v)*(.481+.105*sin(18*v+shift*tau));
      const signed=(u*2-1)*radius*max(.01,taper)*(cheek?.88:1);
      // Across the cheek the fine ends part and cross, including on
      // the return where the underlying lock narrows almost to a point.
      const slip=cheek?arc*v*(2.83-1.99*v)*(sin(11.7*v+shift*tau)+.51*cos(21.1*v-shift*tau)):0;
      const w=.018*signed+slip;
      const wrinkle=.55*arc*sin(v*12+shift*tau)*sin(PI*v);
      return [p.x+w*across.x+normal.x*wrinkle,p.y+w*across.y+normal.y*wrinkle,
        p.z+w*across.z+normal.z*wrinkle,variation*(.64+.47*sin(PI*v)),edge(signed),v];
    },false);
    if(steps>8){
      const clock=phase===undefined?shift*tau:phase+(cheek?3.68:1.43)*(shift-.5);
      h.streams.push([start,hair.position.length,clock,phase===undefined?1.31:1.08,6]);
    }
  }
  return fiber;
}

export const archerPart=id=>id==='K13'?-.107:.012;

// The painted temples end well before the helix. Follow that edge
// around the sideburn and back up over the ear to the nape. Portrait
// occlusion and the cropped hair share this root line.
function crewLine(id,a){
  const d=abs(a),phase=Number(id.slice(1))+(id[0]==='K'?13:0);
  const age=expression(id)[6],part=.28*sin(7.2*phase);
  const peak=.026*Math.exp(-(((a-part)/.207)**2));
  const recession=(.011+.048*age)*Math.exp(-(((d-.58)/.164)**2));
  const front=.707+.066*age+.017*cos(8.17*phase)-peak+.012*sin(7*a+phase)+recession;
  const temple=limit((d-.567)*2.42),ear=limit((d-1.61)*2.47);
  const sideburn=(.073+.018*sin(phase))*Math.exp(-(((d-1.21)/.127)**2));
  const mastoid=.056*Math.exp(-(((d-1.58)/.313)**2));
  return front+(.502-front)*temple*temple*(3-2*temple)-sideburn-mastoid
    -.266*ear*ear*(3-2*ear)-.059*limit(d-2)+.005*sin(27*a+phase);
}

export function hairlineY(id,a) {
  if(Number(id.slice(1))<13)return crewLine(id,a);
  if(id==='P19')return 1.1;
  if(id==='P13'||id==='K13'){
    const sun=id==='K13',d=abs(a),part=archerPart(id);
    const peak=Math.exp(-(((a-part)/.173)**2));
    const temple=limit((d-.677)*1.26);
    return (sun?.727:.734)-.024*peak+.007*sin(12*a)+.003*sin(35*a+.69)
      -.039*limit(d/.837)**2-.238*temple*temple*(3-2*temple)-.297*limit(d-1.57);
  }
  if(id==='K23')return 1.1-.55*limit((abs(a)-.983)*3);
  const forehead=id==='K15'||id==='K18'?.759:id==='K16'?.691:.718;
  const part=id==='P14'?-.084:id==='K16'?.141:id==='K15'?-.151:.025;
  const d=abs(a),temple=limit((d-.76)*1.67),ear=limit((d-1.379)*2.467);
  const peak=.028*Math.exp(-(((a-part)*5.3)**2));
  const recession=.019*Math.exp(-(((d-.62)*5.1)**2));
  return forehead+.013+recession-peak-.096*limit(d*1.03)**2
    +.006*sin(17*a+part)+.004*cos(31*a)+.003*sin(61*a)
    -.179*temple*temple*(3-2*temple)-.153*ear*ear*(3-2*ear)-.137*limit(d-1.57);
}

export function hairline(h){
  const {id,brow,hairTone,surface,fiber,rand}=h;
  const loose=id==='K16'||id==='K15';
  const part=id==='K16'?.37:id==='K15'?-.301:.08;
  for(const side of sides){
    for(let i=0;i<82;i++){
      const a=side*(.003+1.43*(i+rand())/82);
      const f=abs(sin(a)),g=cos(a);
      const base=hairlineY(id,a);
      const [x,y,z]=surface(a,base-.007*rand()+.0047*sin(a*71));
      const spread=side*(.034*f+.009),sweep=(a-part)*.038+.047*(rand()-.5);
      const arc=(loose?.048:.026)*rand(),c=(id==='P14'?.029:.054)+arc;
      const path=[
        [x,y+.012,z-.012],
        [x+spread*.43+.009*sin(a*22),y+.042,z+.034*g],
        [x+spread+sweep,y+.111+.014*g,z+.054*g],
        [x*1.1+sweep+.019*side,.587+(.326+c*.43)*g,.339-.184*f*f],
        [x*1.06+.047*side+sweep*.7,.604+(.367+c)*g,.209-.102*f],
        [x*1.07+.041*side,.604+(.399+arc)*g,-.081-.13*f],
        [x*.87+.088*side,.631+.329*g,-.392],
      ];
      fiber(path,.00063+.00129*rand(),19,i%5?undefined:hairTone,.008+.006*rand());
    }
    const fall=id==='K18'?0:loose?9:4;
    for(let i=0;i<fall;i++){
      const r=rand(),a=side*(.36+.43*r),p=surface(a,.732);
      const x=side*brow*(.278+.123*r),z=.246-.058*r;
      const d=side*(.016+rand()*.057),reach=.187*rand();
      const turn=.031*sin(i*2.63);
      const path=[p,[x-d,.741-.056*r,z+.049],[x,.619+.073*r,z],
        [x-d*.74,.517+reach*.3,z+.016],[x+d*.23+turn,.451,z-.061],
        [x+d,.424-reach,z-.055],[x+d*.75-turn,.375-reach,z-.127]];
      fiber(path,.00096+.001*rand(),24,undefined,.009);
    }
  }
}

// A short whisker needs only the follicle, the bend away from the skin
// and a tapered tip. Sample the jaw itself at each station so the hair
// clears the fold beneath the lower lip and follows the rounded chin.
export function bristle(h,tone,a,y,lean,length,lift,radius,steps=2){
  const twist=(h.rand()-.5)*min(.064,1.35*length);
  const light=1.11+h.rand()*.86;
  let x,z,dy,dx,dz;
  h.grid(h.hair,tone,1,steps,(s,v,j)=>{
    if(!j){
      const angle=a+lean*v+twist*sin(PI*v);
      const t=y-length*v;
      [x,dy,z]=h.surface(angle,max(.02,t));
      const depth=lift*v*(1.89-.89*v)-.00074;
      dx=cos(angle);dz=sin(angle);
      x+=dz*depth;
      z+=dx*depth;
      dy+=min(0,t-.02);
    }
    const w=(2*s-1)*radius*(.21+.71*sin(PI*v))*(1-.968*v*v);
    return [x+.018*w*dx,dy,z-.018*w*dz,light*(.87+.26*v),edge(w),v];
  },false);
}

// The tuft below the lip fans into the chin. It narrows at the crease,
// leaving two lighter patches between the soul patch and mouth corners.
export function chinGrowth(h,count,length,radius){
  const {rand,hairTone}=h;
  for(let i=0;i<count;i++){
    const t=2*(i+rand())/count-1;
    const angle=.194*t+(.5-rand())*.057;
    const y=.116+.032*rand()-.018*t*t;
    const spread=(.067*t+.157*(rand()-.5))*min(1,length*25);
    const size=length*(.36+.81*rand())*(1-.46*t*t);
    bristle(h,hairTone,angle,y,spread,size,.003+.44*size,radius*(.39+.81*rand()),size>.032?4:2);
  }
}

export function stubble(h){
  const {id,hairTone,rand}=h;
  const archer=id==='K13'||id==='P13';
  const elder=id==='K15',full=id==='K14'||id==='P14'||elder||id==='P15';
  if(!full&&!archer&&id!=='K16')return;
  const heavy=id==='K13';
  const count=heavy?312:archer?121:full?90:155;
  for(const side of sides){
    for(let j=0;j<count;j++){
      const f=(j+rand())/count,a=side*(.025+1.385*f);
      if(!archer){
        const top=full?.089+.237*f*f:.114+.161*f*f;
        const y=top*(.51+.55*rand());
        const lean=side*.006+.033*(rand()-.5);
        const size=(full?.031:.006)*(.59+.68*rand());
        const radius=(full?.0007:.00033)*(.62+.71*rand());
        bristle(h,hairTone,a,y,lean,size,.002+size*.53,radius);
        continue;
      }
      // The grain fans away from the upper lip, turns under the
      // chin and runs back toward the ear. Leave the vermilion clear.
      const upper=j%4===0;
      const angle=upper?side*(.027+.458*f):a;
      const top=upper?.251-.021*f*f:.115+.198*f*f;
      const floor=upper?top-.022:.024+.099*f*f;
      const y=floor+(top-floor)*rand();
      const rake=upper?.015+.009*f:.015*sin(5.23*f+.76)+.004;
      const lean=side*rake+.022*(rand()-.5);
      const size=(heavy?.0084:.006)*(.49+.88*rand());
      const radius=(heavy?(upper?.00045:.00055):.00034)*(.61+.79*rand());
      bristle(h,hairTone,angle,y,lean,size,.0011+size*.39,radius);
    }
  }
  if(!full)chinGrowth(h,id==='P13'?34:70,id==='K13'?.015:.012,.00046);
}

// The attachment at the scalp is static. The free ends lag behind head
// motion, with wind moving the longer locks more than the short curls.
export function wind(h) {
  // A headdress may add a horsehair crest after the brows. Finish the
  // atlas and draw order only now, with every guide in the shared batch.
  h.finishGroom();
  const p=h.hair.position,uv=h.hair.uv;
  const shape=Float32Array.from(p),flutter=Float32Array.from(p),wave=Float32Array.from(p);
  const [start,end]=h.beard||[-1,-1];
  const [tie,ends]=h.plume||[-1,-1];
  const [braid,cuff]=h.plaits||[-1,-1];
  const quiver=h.id==='P13';
  const turn=quiver||h.id==='K13'?Float32Array.from(p):null;
  const poses=[p,shape,flutter,wave,turn];
  // Ease in and out of the wind shadow. Adjacent regions overlap at
  // the ear and cheek, where a hard switch creates a corner in a curl.
  const exposed=t=>{const v=limit(t);return v*v*(3-2*v);};
  const breeze=h.id==='K13'||h.id==='P16'?1.15:.92;
  // Only guided strands bend. The solid cap and jewellery stay fixed.
  // Give each tuft its own small lag over the larger travelling wave.
  for(const [first,last,offset,flex,stride,guide] of h.streams){
    // A bound plait shares the rigid frame of its cuffs.
    if(first>=braid&&first<cuff)continue;
    const jaw=first>=start&&first<end;
    const tied=first>=tie&&first<ends;
    // The core leads each gust. The less tightly held outer layers
    // trail it by different amounts but keep a common phase at the root.
    const clock=guide?.phase??offset,lag=.98*sin(clock)+.16*flex*sin(offset);
    const delay=guide?.fray?flex*(.31+.24*sin(offset*2.77)):0;
    // Once clear of the head, a curled tip carries its whole length
    // with it. Sampling exposure at every bend would fold the hair on
    // itself where a loop turns back toward the ear.
    const tip=guide?.at(-1);
    const tx=tip?.x??p[last-3],ty=tip?.y??p[last-2],tz=tip?.z??p[last-1];
    const forelock=turn&&!jaw&&tz>.19&&ty<.53&&p[first+1]>.66;
    const free=jaw?0:limit((-tz-.46)*3.8);
    const roll=4.1*ty+2.9*tx+1.8*tz;
    // Propagate by distance travelled, preserving the differing lag
    // of straight lengths and spirals with the same number of rows.
    let distance=0,px=p[first],py=p[first+1],pz=p[first+2];
    for(let j=first;j<last;j+=stride){
      const row=guide?.[(j-first)/stride];
      const x=row?.x??p[j],y=row?.y??p[j+1],z=row?.z??p[j+2];
      const v=row?.t??uv[j/3*2+1];
      if(j!==first)distance+=Math.sqrt((x-px)**2+(y-py)**2+(z-pz)**2);
      px=x;py=y;pz=z;
      if(v<=.086)continue;
      const fall=exposed((.626-y)*1.16)*exposed((.17-z)*2.47);
      const plume=h.id==='P13'?exposed((-z-.496)*1.16)*exposed((y-.31)*1.9):0;
      // High, windblown tips can clear both the shoulder and the ear.
      // They still trail the root, including when they curl back up.
      const flight=exposed((abs(x)-.37)*2.86)*exposed((.22-z)*3.7);
      const trail=max(plume,flight,exposed((-z-.375)*1.56)*exposed((.75-y)*2.23));
      const side=exposed((abs(x)-.326)*4.87)*exposed((.896-y)*2.29);
      // A fork can cross back under the eye. Carry its exposure from
      // the outer cheek through the return instead of pinning that tip.
      const cheek=exposed((abs(x)-.077)*8.1)*exposed((.724-y)*3.11)*exposed((z-.133)*9);
      const lift=exposed((y-.931)*4.47)*exposed((-z+.29)*4.1);
      const crest=h.gear?.hair==='crest'||first>=h.eyebrows[1]?exposed((y-1)*3.12)*.71:0;
      const temple=exposed((abs(x)-.232)*6)*exposed((.479-y)*4)*exposed((z-.061)*7);
      const shelter=limit(Math.sqrt(Math.hypot(fall*fall,trail*trail,.281*side*side,
        .084*cheek*cheek,.045*temple*temple,.096*lift*lift,crest*crest)));
      const w=jaw?limit(-y*1.81)*.293:(shelter*(1-free)+free*v)*breeze;
      if(!w&&!quiver)continue;
      const u=limit((v-.086)*1.42);
      const sway=w*u*u*(3-2*u);
      const drift=(4.1*y+2.9*x+1.8*z)*(1-free)+roll*free;
      const curl=sin(5.28*v+2.21*distance+clock+.36*v*sin(offset));
      const cross=x*(1-free)+tx*free,height=y*(1-free)+ty*free;
      const dx=sway*(.182+.043*sin(drift)+.017*flex*curl);
      const dy=sway*(.066+.027*cos(cross*7)+.019*flex*curl);
      // Keep the wind component tangential as a tendril skims the
      // cheek. Pushing it through skin makes the tip reappear detached.
      const clearance=1-.93*cheek;
      const dz=-sway*(.121+.033*cos(7*height-5*cross)-.028*flex*curl)*clearance;
      const phase=drift-(1.51+delay)*v-1.31*distance+(.37+.58*free)*lag;
      const phase2=phase-2.13*distance-.724*v+clock+.51*v*flex*sin(offset);
      const loose=sway*(.774+.38*flex)*(1-.18*free);
      const c=cos(phase),s=sin(phase),e=cos(phase2),f=sin(phase2);
      // Carry the impulse from the tie in quadrature. The moving
      // wave continues into the end of the plume after the release.
      const a=3.04*v+1.19*distance+.39*lag;
      const plumeLift=tied?.213*max(0,v-.09)**1.49:0;
      const up=plumeLift*cos(a),out=plumeLift*sin(a);
      const fx=loose*(.077*c+.02*f)-.66*out,wx=loose*(.077*s-.02*e)+.66*up;
      const fy=loose*(.061*s-.03*e)+up,wy=out-loose*(.061*c+.03*f);
      const fz=loose*(.042*c+.024*e)*clearance,wz=loose*(.042*s+.024*f)*clearance;
      // Hanging hair swings across the cheek when the head turns.
      // Bow the middle of the lock away from the eye and ease the
      // free end into the wind shadow at the side of the nose.
      const swing=forelock?exposed((v-.12)*1.51)*exposed((abs(x)-.079)*8.04):0;
      const bend=swing*(.025+.006*sin(8.1*v+clock)+.005*flex*cos(offset));
      // The outer fork sweeps across the projecting cheekbone at
      // full roll. Keep that arc clear in the rest and all wind poses.
      const drape=forelock&&quiver&&tx<0?exposed((v-.28)*3.5)*max(0,.347-z)*.91:0;
      for(let k=j;k<j+stride;k+=3){
        // A gust moves the whole cross-section. Unequal offsets on
        // its edges would stretch it into a flat ribbon at a tight bend.
        shape[k]+=dx;shape[k+1]+=dy;shape[k+2]+=dz;
        flutter[k]+=fx;flutter[k+1]+=fy;flutter[k+2]+=fz;
        wave[k]+=wx;wave[k+1]+=wy;wave[k+2]+=wz;
        if(drape)for(const pose of poses)pose[k+2]+=drape;
        if(swing){
          turn[k]+=bend;
          turn[k+1]+=swing*(.014*cos(6.4*v+clock)-.006);
          turn[k+2]+=.003*swing;
        }
        if(quiver&&!jaw&&p[k+2]<-.08)steer(poses,k,v,tied);
      }
    }
  }
  h.streams=null;
  h.hair.shaft=growth(h.hair);
  h.hair.morph=shape;
  h.hair.flutter=flutter;
  h.hair.wave=wave;
  if(turn)h.hair.lift=turn;
  browMotion(h);
}

function steer(poses,j,v,tied){
  // The quiver swings behind the nape as the chest turns. Bend
  // each pose around the swept volume, including the shadow pass.
  // Below the collar the shorter ends settle onto the pauldron.
  // Ease out of the fixed root before steering around the arrows.
  // An immediate change of projection kinks the first free section.
  const release=limit((v-.086)*4),bendIn=release*release*(3-2*release);
  for(const pose of poses){
    let y=pose[j+1];
    if(y<-.24)pose[j+1]=y=-.24+.16*Math.tanh((y+.24)/.16);
    const back=.281-.58*limit(-y)**2;
    const run=-pose[j+2]-back;
    if(run<=0)continue;
    const turn=.139*Math.tanh(run/.139),along=(run-turn)*bendIn;
    if(tied){
      // The arrow tips sweep a sloped plane across the upper back.
      // Carry the lengths over that plane, then let the ends descend
      // behind the fletching. Project each wind pose before blending.
      const depth=-pose[j+2],over=limit((depth-.399)/.196);
      const rise=over*over*(3-2*over);
      const exit=max(0,depth-1.27);
      const x=pose[j]-.36*along;
      y+=.136*sin(2.42*along)+.133*along;
      const floor=1.35-.72*exit-1.04*exit*exit;
      const bend=max(0,floor+.616*x-y)*rise*bendIn;
      pose[j]=x-1.13*bend;
      pose[j+1]=y+.32*bend;
    }else{
      pose[j]-=.32*along;
      const clear=limit((-pose[j]-.506-max(0,.69-y)*.83)*2.03);
      pose[j+2]+=along*(1-.78*clear*clear*(3-2*clear));
    }
  }
}

// Fine roots are staggered along the skin, including at the small
// recessions above the temples. Short growth follows the local normal
// before joining the longer guides, avoiding a sharp cap edge.
export function roots(h) {
  const {id,rand,surface,hairTone,fiber}=h;
  const elder=id==='K15'||id==='K18';
  const count=elder?282:166;
  const part=.015;
  for(let i=0;i<count;i++){
    const a=2.68*((i+rand())/count-.5);
    const y=hairlineY(id,a)+.002-.019*rand()**2+.005*cos(65*a);
    const side=a>part?1:-1;
    const f=sin(a),g=cos(a);
    const [x,,z]=surface(a,y);
    const fan=.012*side+.036*f+.015*sin(15*a)+.031*(rand()-.5);
    const length=.6+.44*rand();
    const control=[
      [x-.002*f,y,z-.004*g],
      [x+.006*f+fan*.173,y+.017,z+.0037*g],
      [x+.012*f+fan*.49,y+.035*length,z+.013*g],
      [x+.032*f+fan*.68,y+.072*length,z+.024*g],
      [x+.047*f+fan,y+.096*length,z+.036*g-.027],
      [x+.047*f+fan*1.4,y+.112*length,z+.018*g-.049],
    ];
    fiber(control,.00031+rand()*.00069,5,i%3?hairTone:undefined,.0028);
  }
}

// Evaluate both quadratures from the same animation clock. A replay
// can change direction without leaving the tips in a future pose.
export function updateHair(wind,targets,t,seed,move,attack,cast,effort,lift,wince,hit,head) {
  if(targets.brow!==undefined)wind[targets.brow]=effort-.76*lift-.24*wince;
  if(targets.flutter===undefined)return;
  const phase=3.68*t+.618*sin(1.77*t+seed)+.44*sin(.713*t+.91*seed)+.34*seed;
  const gust=.413+.124*sin(1.31*t+seed)+.077*cos(.793*t-2*seed);
  const surge=Math.exp(-(((cast-.753)/.087)**2));
  const recoil=Math.exp(-(((cast-.89)/.071)**2));
  const force=gust+.173*move+.234*attack+.165*hit;
  if(targets.lift!==undefined){
    // Resolve gravity in the current head frame. An unmounted portrait
    // has neutral rotation. No previous frame is needed when seeking.
    const tilt=head?-4.6*head.z-2.8*head.y+1.52*head.x:0;
    wind[targets.lift]=Math.tanh(tilt+.43*sin(1.56*phase)+.37*surge-.33*recoil);
  }
  // Release pushes loose lengths back and lets them overshoot once.
  // An analytic impulse also stays deterministic on frame seeks.
  wind[targets.flutter]=sin(phase)*force+.084*sin(6.96*t+seed)-.23*hit+.34*surge-.12*recoil;
  wind[targets.wave]=cos(phase)*force+.066*cos(8.16*t+seed)+.26*surge+.17*recoil;
}
