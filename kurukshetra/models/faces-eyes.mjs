// Local coordinates are in chin-to-cranium heights. The aperture and the
// lids share one curved section so that a blink cannot uncover a socket.
import {sides} from './faces-atelier.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,max,min,exp,atan2,hypot}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>min(1,max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const bell=(x,width)=>exp(-((x/width)**2));
const gaze={
  // Width, upper and lower lid height, tilt, iris pigment, vertical gaze.
  P13:[.069,.015,.014,.009,0x865022,.004],
  P14:[.065,.008,.005,.001,0x5f341e,.001],
  P15:[.070,.016,.013,.002,0x804821,.002],
  P16:[.071,.016,.012,.003,0xa76a20,.002],
  K13:[.070,.016,.012,.007,0xac5422,.003],
  K14:[.066,.012,.009,.002,0x55291b,-.001],
  K15:[.065,.016,.013,.003,0x976533,.003],
  K16:[.066,.015,.012,.006,0x875022,.004],
};

const pigments=new Map();
function cornea(tone) {
  if(!pigments.has(tone)){
    const w=256,h=128,bytes=new Uint8Array(w*h*4);
    const iris=[tone>>16,tone>>8&255,tone&255];
    const white=[145,130,119],reflection=[251,245,214];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i-w*.5)/32,y=(j-h*.5)/32;
      const r=hypot(x,y),a=atan2(y,x);
      const fiber=a+.031*sin(11*r+9*a);
      const spoke=.14*sin(fiber*37)+.16*sin(fiber*56+.9)+.063*cos(122*fiber);
      const ring=r-.027*sin(a*15)-.021*sin(26*a);
      const texture=(.79+spoke+.26*bell(ring-.55,.083))*(.86-.43*y);
      const glint=bell(hypot(x+.287,y-.214),.131)+.58*bell(hypot(x+.149,y-.325),.05)
        +.27*bell(hypot(x-.411,y+.371),.093);
      const haze=bell(y-.31+.142*x*x,.201)*bell(x,.96);
      const side=clamp((abs(x)-1.27)/1.59);
      const edge=smooth((r-1.012)/.108);
      const limbus=1-.66*smooth((ring-.782)/.204);
      for(let k=0;k<3;k++){
        const sclera=white[k]*(1-.46*side);
        const muscle=mix(9,iris[k]*texture*limbus*.67,smooth((r-.345)/.053));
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
  const white=finish('eyes',0,.53,texture);
  const lids=finish('eyelids',0,.71,h.portrait);
  lids.morph=[];
  lids.relight=true;
  const laughing=id==='P14';
  const n=38;
  const stretch=.14;
  for(const sign of sides){
    function orbit(u){
      const r=(u*2-1)*sign;
      const x=stretch+.901*width*r;
      const arch=max(0,1-r*r)**.83;
      const base=.464+tilt*r-.0003*sin(r*2.08)+(laughing?.011*arch-.003:0);
      const top=base+above*arch*(1+.14*r)+.0025*sin(PI*r);
      const bottom=base-below*arch*(1-.04*r)+.0009*sin(PI*r);
      const a=sign*Math.asin(x/.312);
      function point(y,lift=0){
        const [xx,,z]=h.surface(a,y);
        const bulge=.0065*arch*bell(y-.465,.029);
        return [xx,y,z+bulge+lift];
      }
      return {r,x,base,arch,top,bottom,point,a};
    }
    grid(white,0xffffff,n,10,(u,v)=>{
      const {x,arch,top,bottom,point}=orbit(u);
      const y=mix(bottom,top,v);
      const shade=(.07+.63*arch)*(.91-.84*v*v);
      return [...point(y,.0024*arch+.0007),shade,.5+sign*(x-stretch+.003)/.216,.5+(y-.465-rise)/.108];
    },false);
    // Roll the upper lid over the cornea. The lower waterline rises a
    // little to meet it. Narrow dark rows form the roots of the lashes.
    for(const upper of [false,true]){
      const band=upper?
        [[0,.013],[.026,.021],[.059,.053],[.112,.57],[.23,.87],[.46,.91],[.63,.83],[.765,.72],[.86,.61],[.946,.69],[1,.84]]:
        [[0,.37],[.092,.73],[.19,.92],[.39,.96],[.62,1],[.79,.98],[1,1]];
      grid(lids,0xffffff,n,band.length-1,(u,v,j,i)=>{
        const {r,arch,top,bottom,base,point,a}=orbit(u);
        const [f,tone]=band[upper?i:band.length-1-i];
        const rim=upper?top:bottom;
        const outer=base+(upper?1:-1)*(.004+(laughing?.016:.023)*arch);
        // Ease into the socket beyond the cornea. Sinking earlier
        // makes the iris protrude through the fully closed upper lid.
        const height=.0017+.0027*arch+.0015*arch*sin(f*PI)-(.0046+.005*arch)*smooth((f-(upper?.75:.33))/(upper?.25:.67));
        const at=y=>point(mix(y,outer,f),height);
        const seam=mix(top,bottom,.78)+(upper?-.001:.001);
        lids.morph.push(...at(seam));
        const layer=upper?.425+tilt*r-.011*f:.434+tilt*r-.005*f;
        const tint=tone*(.44+.56*arch)*(upper?(laughing?.437:.311)*(1-.63*f):1.19-.096*f);
        return [...at(rim),tint,.5+a/PI,layer];
      },false);
    }
    // Moist inner corner catches the key even in shadow.
    const corner=orbit(sign===1?.048:.952);
    h.jewel(skin,0x884531,corner.point(corner.base,.004),.0041,.0029,.0024,8,5);
  }
  const phase=(id[0]==='K'?1.39:0)+Number(id.slice(1))*.871;
  return (time,move=0,attack=0,seed=0,cast=0)=>{
    const t=time+seed*.571+phase;
    const period=(id==='P14'?3.13:4.33)+.275*sin(phase);
    const tick=((t%period)+period)%period;
    const blink=smooth((tick-.92)/.071)*(1-smooth((tick-1.018)/.113));
    const squint=min(.42,.16*attack+.13*cast+.072*move+(id==='P14'?.187:0));
    lids.mesh.morphTargetInfluences[0]=mix(squint,1,blink);
    const focus=(1-.94*attack)*(1-.78*cast);
    texture.offset.set(.016*focus*Math.tanh(8*sin(t*1.47+.36*sin(t*3.1))),.012*focus*sin(t*1.6));
  };
}
