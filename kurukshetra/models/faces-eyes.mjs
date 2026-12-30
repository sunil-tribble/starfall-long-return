import {gaze} from './faces-likeness.mjs';
// Local coordinates are in chin-to-cranium heights. The aperture and the
// lids share one curved section so that a blink cannot uncover a socket.
import {sides} from './faces-atelier.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,max,min,exp,atan2,hypot}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>min(1,max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const bell=(x,width)=>exp(-((x/width)**2));

const pigments=new Map();
function cornea(tone) {
  if(!pigments.has(tone)){
    const w=256,h=128,bytes=new Uint8Array(w*h*4);
    const iris=[tone>>16,tone>>8&255,tone&255];
    const white=[173,154,138],reflection=[251,245,214];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i-w*.5)/32,y=(j-h*.5)/32;
      const r=hypot(x,y),a=atan2(y,x);
      const fiber=a+.031*sin(11*r+9*a);
      const spoke=.14*sin(fiber*37)+.16*sin(fiber*56+.9)+.063*cos(122*fiber);
      const ring=r-.027*sin(a*15)-.021*sin(26*a);
      const texture=(.81+spoke+.31*bell(ring-.55,.083))*(.91-.68*y);
      const glint=bell(hypot(x+.306,y-.134),.104)+.58*bell(hypot(x+.119,y-.163),.046)
        +.27*bell(hypot(x-.411,y+.371),.093);
      const haze=bell(y-.282+.174*x*x,.149)*bell(x,.903);
      const side=clamp((abs(x)-1.27)/1.59);
      const edge=smooth((r-.935)/.188);
      const limbus=1-.66*smooth((ring-.782)/.204);
      for(let k=0;k<3;k++){
        const sclera=white[k]*(1-.52*side-.13*abs(y));
        const muscle=mix(5,iris[k]*texture*limbus*.73,smooth((r-.401)/.047));
        const color=mix(muscle,sclera,edge);
        const gloss=glint*1.47+haze*(.107+.034*k);
        bytes[(j*w+i)*4+k]=min(255,color+gloss*reflection[k]);
      }
      bytes[(j*w+i)*4+3]=255;
    }
    const map=new T.DataTexture(bytes,w,h);
    map.generateMipmaps=true;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.encoding=T.sRGBEncoding;
    pigments.set(tone,map);
  }
  const texture=pigments.get(tone).clone();
  texture.needsUpdate=true;
  return texture;
}

export function eyes(h) {
  const {id,skin,grid,finish}=h;
  const [width,above,below,tilt,pigment,rise]=gaze[id];
  const texture=cornea(pigment);
  // The sun crosses the line of sight at full draw. Keep a small
  // corneal reflection so the iris remains legible at that angle.
  const white=finish('eyes',0,.612,texture,T.MeshPhysicalMaterial);
  white.material.specularIntensity=.164;
  white.material.envMapIntensity=.39;
  const lids=finish('eyelids',0,.86,h.portrait);
  lids.material.envMapIntensity=.47;
  lids.morph=[];
  lids.relight=true;
  const laughing=id==='P14';
  const n=38;
  const stretch=id==='P13'?.141:id==='K13'?.147:.141;
  const archer=id==='P13'||id==='K13';
  for(const sign of sides){
    function orbit(u){
      const r=(u*2-1)*sign;
      const x=stretch+.889*width*r;
      const arch=max(0,1-r*r)**.868;
      const base=.463+tilt*r-.0003*sin(r*2.08)+(laughing?.011*arch-.003:0)+sign*.0009*(1-r*r);
      const top=base+above*arch*((archer?.815:.963)+.174*r)+.0018*sin(PI*r)+.0008*sin(2*PI*r);
      const bottom=base-below*arch*(1+.129*r)-.00134*sin(PI*r);
      const a=sign*Math.asin(x/.312);
      function point(y,lift=0){
        const [xx,,z]=h.surface(a,y);
        const bulge=.0057*arch*bell(y-.465,.029);
        return [xx,y,z+bulge+lift];
      }
      return {r,x,base,arch,top,bottom,point,a};
    }
    grid(white,0xffffff,n,10,(u,v)=>{
      const {x,arch,top,bottom,point}=orbit(u);
      const y=mix(bottom,top,v);
      const shade=(.023+.578*arch)*(.86-.678*v*v);
      return [...point(y,.0024*arch+.0007),shade,.5+sign*(x-stretch+.002)/.209,.5+(y-.465-rise)/.1045];
    },false);
    // Roll the upper lid over the cornea. The lower waterline rises a
    // little to meet it. Narrow dark rows form the roots of the lashes.
    for(const upper of [false,true]){
      const band=upper?
        [[0,.022],[.038,.015],[.089,.024],[.147,.096],[.229,.49],[.391,.68],[.586,.67],[.751,.32],[.86,.19],[.963,.31],[1,.54]]:
        [[0,.29],[.072,.85],[.148,.95],[.217,.91],[.44,.91],[.62,.93],[.85,.99],[1,1]];
      grid(lids,0xffffff,n,band.length-1,(u,v,j,i)=>{
        const {r,arch,top,bottom,base,point,a}=orbit(u);
        const [f,tone]=band[upper?i:band.length-1-i];
        const rim=upper?top:bottom;
        const outer=base+(upper?1:-1)*(.004+(laughing?.016:upper?.023:.0208)*arch);
        // Ease into the socket beyond the cornea. Sinking earlier
        // makes the iris protrude through the fully closed upper lid.
        const height=(.0011+.0031*arch)*(1-.96*abs(r)**8)+.0022*arch*sin(f*PI)
          -(.0041+.0038*arch)*smooth((f-(upper?.706:.253))/(upper?.294:.747));
        const at=y=>point(mix(y,outer,f),height);
        const seam=mix(top,bottom,.78)+(upper?-.001:.001);
        lids.morph.push(...at(seam));
        const layer=upper?.425+tilt*r-.011*f:.419+tilt*r-.011*f;
        const tint=tone*(.57+.43*arch)*(upper?(laughing?.438:.403)*(1-.474*f):1.02-.074*f);
        return [...at(rim),tint,.5+a/PI,layer];
      },false);
    }
    // Moist inner corner catches the key even in shadow.
    const corner=orbit(sign===1?.079:.921);
    h.jewel(skin,0x884531,corner.point(corner.base-.0002,.004),.0038,.0021,.0017,8,5);
  }
  const phase=(id[0]==='K'?1.39:0)+Number(id.slice(1))*.871;
  return (time,move,attack,seed,cast,hit,aim,victory,fall)=>{
    const t=time+seed*.571+phase;
    const period=(id==='P14'?3.13:4.33)+.275*sin(phase);
    const tick=((t%period)+period)%period;
    // A held aim delays the blink. The eyes briefly shut on impact
    // or as the archer catches his breath after the last release.
    const rest=smooth((tick-.92)/.071)*(1-smooth((tick-1.018)/.113));
    const blink=max(rest*(1-smooth(cast/.78)),smooth((hit-.21)/.75),bell(victory-.547,.038),smooth(fall/.294));
    const squint=min(.413,.164*attack+.185*cast+.058*move+(id==='P14'?.187:0));
    lids.mesh.morphTargetInfluences[0]=mix(squint,1,blink);
    const focus=(1-.94*attack)*(1-.78*cast);
    texture.offset.set(.016*focus*Math.tanh(8*sin(t*1.47+.36*sin(t*3.1))),.012*focus*sin(t*1.6)-.047*aim+.016*hit);
  };
}
