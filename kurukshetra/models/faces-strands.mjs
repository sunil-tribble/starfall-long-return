import {comb,growth} from './faces-hair-guides.mjs';
import {sides,tau} from './faces-atelier.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,max,min}=Math;
const limit=x=>max(0,min(1,x));

// Thin tapered ribbons follow the convex side of a lock. A second normal
// across the ribbon gives each fiber a narrow, moving specular highlight.
export function strands(h) {
  const {hair,grid,rand}=h;
  hair.material.side=T.DoubleSide;
  const elder=h.hairTone>0x6f5050;
  const palette=elder?
    [0xe2cab4,0xbaa998,0xf5e4d0,0x8e796f,0xa99b8d]:
    [0x351e1a,0x24181b,0x57332a,0x493325,0x25161a,0x23181a,0x6c4130];
  function fiber(controls,radius,steps=12,pigment,arc=0){
    const tone=pigment??palette[Math.floor(rand()*palette.length)];
    const path=comb(controls,.57);
    const p=new T.Vector3(),tangent=new T.Vector3(),normal=new T.Vector3(),across=new T.Vector3();
    const shift=rand(),variation=.77+rand()*.37;
    grid(hair,tone,1,steps,(u,v,j)=>{
      if(!j){
        path.getPoint(v,p);
        path.getTangent(v,tangent);
        normal.set(p.x,p.y-.63,p.z+.095).normalize();
        if(abs(normal.dot(tangent))>.94)normal.set(0,0,1);
        across.crossVectors(tangent,normal).normalize();
      }
      const taper=(.21+.93*sin(PI*v))*(1-v*v);
      const w=(u*2-1)*radius*taper*.78;
      const wrinkle=.55*arc*sin(v*12+shift*tau)*sin(PI*v);
      return [p.x+w*across.x+normal.x*wrinkle,p.y+w*across.y+normal.y*wrinkle,
        p.z+w*across.z+normal.z*wrinkle,variation*(.64+.47*sin(PI*v)),shift+.007*u,v];
    },false);
  }
  return fiber;
}

export function hairlineY(id,a) {
  if(id==='P19')return 1.1;
  if(id==='P13'||id==='K13'){
    const part=id==='K13'?-.226:.056;
    return .708+.047*limit(abs(a-part)*2.76)-.141*limit(abs(a)*.836)**2
      -.159*limit((abs(a)-.981)*2)-.296*limit(abs(a)-1.57);
  }
  if(id==='K23')return 1.1-.55*limit((abs(a)-.983)*3);
  const forehead=id==='K15'||id==='K18'?.758:.718;
  return forehead+.03*sin(abs(a)*6)-.055*limit(abs(a)*2)
    -.215*limit((abs(a)-.8)*2)-.29*limit(abs(a)-1.57);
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
      const arc=(loose?.086:.041)*rand(),c=.073+arc;
      const path=[
        [x,y,z-.008],
        [x+spread*.43+.009*sin(a*22),y+.042,z+.034*g],
        [x+spread+sweep,y+.111+.014*g,z+.037*g],
        [x*1.14+sweep+.026*side,.558+(.347+c*.43)*g,.362-.177*f*f],
        [x*1.12+.057*side+sweep*.7,.575+(.409+c)*g,.192-.102*f],
        [x*1.13+.069*side,.593+(.424+arc)*g,-.096-.13*f],
        [x*.87+.088*side,.631+.329*g,-.392],
      ];
      fiber(path,.0008+.0016*rand(),16,i%5?undefined:hairTone,.009+.005*rand());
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

// Closely cut whiskers break the edge of the jaw without covering the
// features in the supplied likeness. Long beards use separate guide curls.
export function stubble(h){
  const {id,hairTone,surface,rand,fiber}=h;
  const elder=id==='K15',king=id==='K14',laugh=id==='P14';
  const archer=id==='K13'||id==='P13';
  const thick=laugh||king||id==='K16'||id==='P15'||archer;
  if(!thick&&!elder)return;
  const count=archer?id==='K13'?237:96:elder?69:laugh||king?87:117;
  for(const side of sides){
    for(let j=0;j<count;j++){
      const f=rand(),a=side*(.03+1.394*f);
      const top=(archer?.119:.092)+.164*f*f+.023*rand();
      const y=top*(.42+.58*rand());
      const r=archer?.006+.003*rand():.012+.018*rand();
      const lock=elder?.12:king||laugh?.064:archer?.004:.023;
      const path=Array.from({length:4},(_,i)=>{
        const v=i/3,t=a+side*(.021*sin(j)+.034*v);
        const p=surface(t,max(.012,y-v*lock)),lift=r*v-.004;
        p[0]+=sin(t)*lift;
        p[1]-=v*(elder?.058:archer?.002:.008);
        p[2]+=cos(t)*lift;
        return p;
      });
      fiber(path,(archer?.28:1)*(.0009+rand()*.0019),archer?3:5,
        archer?0x553727:j%4?hairTone:undefined,archer?.0004:.0021);
    }
  }
}

// The attachment at the scalp is static. The free ends lag behind head
// motion, with wind moving the longer locks more than the short curls.
export function wind(h) {
  const p=h.hair.position,shape=new Float32Array(p.length),flutter=new Float32Array(p.length);
  const [start,end]=h.beard||[-1,-1];
  const breeze=h.id==='K13'||h.id==='P16'?1.18:.93;
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2];
    const jaw=j>=start&&j<end;
    const fall=limit((.619-y)*1.16)*limit((.17-z)*2.47);
    const plume=h.id==='P13'?limit((-z-.496)*.99)*limit((y-.31)*1.9):0;
    const trail=max(plume,limit((-z-.39)*1.54)*limit((.71-y)*2.1));
    const w=jaw?limit(-y*1.75)*.32:max(fall,trail)*breeze;
    const lift=jaw?0:limit((y-.9)*2)*limit((-z-.118)*3.1);
    const side=jaw?0:limit((abs(x)-.229)*6)*limit((.55-y)*4)*limit((z+.128)*4);
    const phase=7*y+6*x+3*z;
    shape[j]=x+w*(.163+.052*sin(phase))+.015*lift+.036*side;
    shape[j+1]=y+w*(.064+.025*cos(x*7))+.009*side;
    shape[j+2]=z-w*(.115+.032*cos(7*y-5*x))-.017*lift-.021*side;
    // Trailing locks bend first around the ear then peel away from the
    // nape. A second spatial phase lets them settle after turns and blows.
    const loose=.79*w+.46*side+.09*lift;
    flutter[j]=x+loose*(.057*cos(phase)+.031*sin(y*14+2*z));
    flutter[j+1]=y+loose*(.043*sin(phase)+.024*cos(11*x));
    flutter[j+2]=z+loose*.053*cos(1.34*phase);
  }
  h.hair.shaft=growth(h.hair);
  h.hair.morph=shape;
  h.hair.flutter=flutter;
}
// Fine roots are staggered along the skin, including at the small
// recessions above the temples. Short growth follows the local normal
// before joining the longer guides, avoiding a sharp cap edge.
export function roots(h) {
  const {id,rand,surface,hairTone,fiber}=h;
  const sun=id==='K13',archer=id==='P13',elder=id==='K15'||id==='K18';
  const count=archer||sun?196:elder?142:74;
  const part=sun?-.226:archer?.056:.015;
  for(let i=0;i<count;i++){
    const a=2.68*((i+rand())/count-.5);
    const y=hairlineY(id,a)-.013-.018*rand()+.006*cos(65*a);
    const side=a>part?1:-1;
    const f=sin(a),g=cos(a);
    const [x,,z]=surface(a,y);
    const fan=.016*side+.021*f+.012*sin(19*a)+.017*(rand()-.5);
    const length=.71+.29*rand();
    const control=[
      [x-.002*f,y,z-.004*g],
      [x+.006*f+fan*.145,y+.017,z+.006*g],
      [x+.017*f+fan*.44,y+.035*length,z+.017*g],
      [x+.032*f+fan*.68,y+.072*length,z+.024*g],
      [x+.047*f+fan,y+.096*length,z+.036*g-.027],
      [x+.047*f+fan*1.4,y+.112*length,z+.018*g-.049],
    ];
    fiber(control,.00087+rand()*.00155,8,i%5?hairTone:undefined,.0024);
  }
}
