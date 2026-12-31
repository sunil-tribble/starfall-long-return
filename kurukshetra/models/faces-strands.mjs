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
  const elder=h.hairTone>0x6f5050;
  const palette=elder?
    [0xe2cab4,0xbaa998,0xf5e4d0,0x8e796f,0xa99b8d]:
    [0x351e1a,0x24181b,0x432a24,0x40332c,0x25161a,0x23181a,0x534036];
  function fiber(controls,radius,steps=12,pigment,arc=0){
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
      const taper=(.128+1.035*sin(PI*v))*(1-v*v)*(.487+.112*sin(18*v+shift*tau));
      const signed=(u*2-1)*radius*max(.01,taper),w=.018*signed;
      const wrinkle=.55*arc*sin(v*12+shift*tau)*sin(PI*v);
      return [p.x+w*across.x+normal.x*wrinkle,p.y+w*across.y+normal.y*wrinkle,
        p.z+w*across.z+normal.z*wrinkle,variation*(.64+.47*sin(PI*v)),edge(signed),v];
    },false);
    if(steps>8)h.streams.push([start,hair.position.length,shift*tau,1.31]);
  }
  return fiber;
}

export const archerPart=id=>id==='K13'?-.107:.012;

export function hairlineY(id,a) {
  if(id==='P19')return 1.1;
  if(id==='P13'||id==='K13'){
    const sun=id==='K13',d=abs(a),part=archerPart(id);
    const peak=Math.exp(-(((a-part)/.173)**2));
    const temple=limit((d-.677)*1.26);
    return (sun?.727:.734)-.024*peak+.007*sin(12*a)+.003*sin(35*a+.69)
      -.039*limit(d/.837)**2-.238*temple*temple*(3-2*temple)-.297*limit(d-1.57);
  }
  if(id==='K23')return 1.1-.55*limit((abs(a)-.983)*3);
  const forehead=id==='K15'||id==='K18'?.758:.718;
  const part=id==='P14'?-.084:id==='K16'?.141:id==='K15'?-.151:.025;
  const d=abs(a), temple=limit((d-.76)*1.67);
  const peak=.028*Math.exp(-(((a-part)*5.3)**2));
  const recession=.019*Math.exp(-(((d-.62)*5.1)**2));
  return forehead+.013+recession-peak-.096*limit(d*1.03)**2
    +.006*sin(17*a+part)+.004*cos(31*a)+.003*sin(61*a)
    -.179*temple*temple*(3-2*temple)-.29*limit(d-1.57);
}

export function hairline(h){
  const {id,brow,hairTone,surface,fiber,rand}=h;
  const loose=id==='K16'||id==='K15';
  const part=id==='K16'?.37:.08;
  for(const side of sides){
    for(let i=0;i<82;i++){
      const a=side*(.003+1.43*(i+rand())/82);
      const f=abs(sin(a)),g=cos(a);
      const base=hairlineY(id,a);
      const [x,y,z]=surface(a,base-.007*rand()+.0047*sin(a*71));
      const spread=side*(.044*f+.009),sweep=(a-part)*.048+.034*(rand()-.5);
      const arc=(loose?.064:.039)*rand(),c=.073+arc;
      const path=[
        [x,y+.012,z-.012],
        [x+spread*.43+.009*sin(a*22),y+.042,z+.034*g],
        [x+spread+sweep,y+.111+.014*g,z+.054*g],
        [x*1.14+sweep+.026*side,.587+(.326+c*.43)*g,.389-.184*f*f],
        [x*1.12+.052*side+sweep*.7,.604+(.367+c)*g,.209-.102*f],
        [x*1.17+.047*side,.613+(.426+arc)*g,-.081-.13*f],
        [x*.87+.088*side,.631+.329*g,-.392],
      ];
      fiber(path,.00068+.00143*rand(),16,i%5?undefined:hairTone,.009+.005*rand());
    }
    const fall=id==='K18'?0:loose?11:4;
    for(let i=0;i<fall;i++){
      const r=rand(),a=side*(.36+.43*r),p=surface(a,.732);
      const x=side*brow*(.278+.123*r),z=.246-.058*r;
      const d=side*(.016+rand()*.057),reach=.187*rand();
      const path=[p,[x-d,.741-.056*r,z+.049],[x,.619+.073*r,z],
        [x-d*.57,.517+reach*.3,z+.016],[x+d*.23,.421,z-.061],
        [x+d,.352-reach,z-.055],[x+d*.87,.294-reach,z-.082]];
      fiber(path,.0018+.0011*rand(),19,undefined,.017);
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
  const quiver=h.id==='P13';
  const poses=[p,shape,flutter,wave];
  const breeze=h.id==='K13'||h.id==='P16'?1.15:.92;
  // Only guided strands bend. The solid cap and jewellery stay fixed.
  // Give each tuft its own small lag over the larger travelling wave.
  for(const [first,last,offset,flex] of h.streams){
    const jaw=first>=start&&first<end;
    const tied=first>=tie&&first<ends;
    const lag=.941*flex*sin(offset);
    // Once clear of the head, a curled tip carries its whole length
    // with it. Sampling exposure at every bend would fold the hair on
    // itself where a loop turns back toward the ear.
    const tx=p[last-3],ty=p[last-2],tz=p[last-1];
    const free=jaw?0:limit((-tz-.46)*3.8);
    const roll=4.1*ty+2.9*tx+1.8*tz;
    for(let j=first;j<last;j+=3){
      const x=p[j],y=p[j+1],z=p[j+2];
      const v=uv[j/3*2+1];
      if(v<=.086)continue;
      const fall=limit((.626-y)*1.16)*limit((.17-z)*2.47);
      const plume=h.id==='P13'?limit((-z-.496)*1.16)*limit((y-.31)*1.9):0;
      // High, windblown tips can clear both the shoulder and the ear.
      // They still trail the root, including when they curl back up.
      const flight=limit((abs(x)-.37)*2.86)*limit((.22-z)*3.7);
      const trail=max(plume,flight,limit((-z-.375)*1.56)*limit((.75-y)*2.23));
      const side=limit((abs(x)-.326)*4.87)*limit((.896-y)*2.29);
      const cheek=limit((abs(x)-.129)*9)*limit((.724-y)*3.11)*limit((z-.133)*9);
      const lift=limit((y-.931)*4.47)*limit((-z+.29)*4.1);
      const crest=h.gear?.hair==='crest'||first>=h.eyebrows[1]?limit((y-1)*3.12)*.71:0;
      const temple=limit((abs(x)-.232)*6)*limit((.479-y)*4)*limit((z-.061)*7);
      const shelter=max(fall,trail,.53*side,.29*cheek,.213*temple,.31*lift,crest);
      const w=jaw?limit(-y*1.81)*.293:(shelter*(1-free)+free*v)*breeze;
      if(!w&&!quiver)continue;
      const u=limit((v-.086)*1.42);
      const sway=w*u*u*(3-2*u);
      const drift=(4.1*y+2.9*x+1.8*z)*(1-free)+roll*free;
      const curl=sin(8.34*v+offset);
      const cross=x*(1-free)+tx*free,height=y*(1-free)+ty*free;
      shape[j]+=sway*(.186+.047*sin(drift)+.018*flex*curl);
      shape[j+1]+=sway*(.072+.026*cos(cross*7)+.023*flex*curl);
      // Keep the wind component tangential as a tendril skims the
      // cheek. Pushing it through skin makes the tip reappear detached.
      const clearance=1-.93*cheek;
      shape[j+2]-=sway*(.121+.033*cos(7*height-5*cross)-.028*flex*curl)*clearance;
      // The broad wave travels down the lock before the more flexible
      // tips separate. Neighbouring strips share a common rest phase.
      const phase=drift-3.38*v+(.39+.37*free)*lag;
      const phase2=phase-3.7*v+offset;
      const loose=sway*(.69+.49*flex)*(1-.18*free);
      const c=cos(phase),s=sin(phase),e=cos(phase2),f=sin(phase2);
      flutter[j]+=loose*(.079*c+.026*f);
      flutter[j+1]+=loose*(.054*s-.038*e);
      flutter[j+2]+=loose*(.042*c+.027*e)*clearance;
      wave[j]+=loose*(.079*s-.026*e);
      wave[j+1]-=loose*(.054*c+.038*f);
      wave[j+2]+=loose*(.042*s+.027*f)*clearance;
      if(!quiver||jaw)continue;
      if(tied){
        // Carry the impulse from the tie to the end in quadrature.
        // At release the outer plume still trails the bend above it.
        const a=4.7*v,tip=.259*max(0,v-.09)**1.49;
        flutter[j+1]+=tip*cos(a);
        wave[j+1]+=tip*sin(a);
        flutter[j]-=tip*.66*sin(a);
        wave[j]+=tip*.66*cos(a);
      }
      // The quiver swings behind the nape as the chest turns. Bend
      // each pose around the swept volume, including the shadow pass.
      // Below the collar the shorter ends settle onto the pauldron.
      if(z>-.08)continue;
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
  }
  h.hair.shaft=growth(h.hair);
  h.hair.morph=shape;
  h.hair.flutter=flutter;
  h.hair.wave=wave;
  browMotion(h);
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
export function updateHair(wind,targets,t,seed,move,attack,cast,effort,lift,wince,hit) {
  if(targets.brow!==undefined)wind[targets.brow]=effort-.76*lift-.24*wince;
  if(targets.flutter===undefined)return;
  const phase=4.14*t+.61*sin(1.89*t+seed)+.34*seed;
  const gust=.39+.103*sin(1.27*t+seed)+.061*cos(.77*t-2*seed);
  const surge=Math.exp(-(((cast-.753)/.087)**2));
  const recoil=Math.exp(-(((cast-.89)/.071)**2));
  const force=gust+.173*move+.234*attack+.165*hit;
  // Release pushes loose lengths back and lets them overshoot once.
  // An analytic impulse also stays deterministic on frame seeks.
  wind[targets.flutter]=sin(phase)*force+.096*sin(7.49*t+seed)-.23*hit+.34*surge-.12*recoil;
  wind[targets.wave]=cos(phase)*force+.085*cos(7.49*t+seed)+.26*surge+.17*recoil;
}
