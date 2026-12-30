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
    [0xf2debe,0xcbb89b,0xffedce,0x957c68,0xdbc5a5]:
    [0x351e1a,0x24181b,0x57332a,0x493325,0x25161a,0x23181a,0x6c4130];
  function fiber(controls,radius,steps=12,pigment,arc=0){
    const tone=pigment??palette[Math.floor(rand()*palette.length)];
    const path=new T.CatmullRomCurve3(controls.map(p=>new T.Vector3(...p)),false,'catmullrom',.43);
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
      const w=(u*2-1)*radius*taper;
      const wrinkle=arc*sin(v*15+shift*tau)*sin(PI*v);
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
    const fall=loose?15:5;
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
    if(!elder&&!king&&!laugh)continue;
    for(let j=0;j<33;j++){
      const f=rand();
      const root=.007+.023*rand(),bend=f*.015;
      const path=king?
        [[root,.22+bend,.376],[.048,.212+bend,.416],[.115,.184+bend,.38],
          [.16,.194+bend,.352],[.198+.019*f,.255+.037*f,.313]]:
        elder?
          [[root,.245,.377],[.067,.223+bend,.414],[.108,.187+bend,.382],
            [.145,.121+.044*f,.37],[.159,.027+.082*f,.329]]:
          [[root,.246,.371],[.069,.229+bend,.409],[.11,.213+bend,.384],
            [.16,.207+bend,.35],[.185,.208+.05*f,.317]];
      fiber(path.map(([x,y,z])=>[x*side,y,z+.006*f]),.0018+.0019*rand(),10,undefined,.006);
    }
  }
}

// The attachment at the scalp is static. The free ends lag behind head
// motion, with wind moving the longer locks more than the short curls.
export function wind(h) {
  const p=h.hair.position,shape=[];
  for(let j=0;j<p.length;j+=3){
    const x=p[j],y=p[j+1],z=p[j+2];
    const w=limit((.68-y)*.96)*limit((.06-z)*3.1);
    const lift=limit((y-.91)*2)*limit((-z-.13)*3.1);
    shape.push(x+w*(.144+.052*sin(7*y+11*x))+.022*lift,y+w*(.049+.029*cos(x*7)),
      z-w*(.076+.032*cos(7*y-5*x))-.024*lift);
  }
  h.hair.morph=shape;
}
