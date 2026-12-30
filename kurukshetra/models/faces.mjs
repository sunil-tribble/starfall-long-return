import {atelier,sides,tau} from './faces-atelier.mjs';
import {regalia} from './faces-regalia.mjs';
import {locks,fibers} from './faces-hair.mjs';
import {angles,levels,swatches} from './faces-swatches.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,exp,min,max,pow}=Math;
const textures=new Map();
const characters={
  // jaw width, forehead width, nose projection, complexion, hair
  P13:[1.01,1,.975,0x9f603c,0x211514],
  P14:[1.15,1.065,1.04,0x925335,0x191315],
  P15:[1.04,1.02,1.06,0xae7047,0x241c20],
  P16:[.95,.98,.92,0x54669b,0x1b1723],
  K13:[1.04,1.01,1.02,0x995539,0x2c1815],
  K14:[1.13,1.065,1.02,0xae5f33,0x201417],
  K15:[1.065,1.025,1.13,0x925737,0xb8a394],
  K16:[.985,1,.99,0x8a5031,0x211616],
};

// Section dimensions in units of chin-to-cranium height. Negative Z is
// the occiput. The angle of the jaw rises toward the mastoid.
const skull=[
  [0,.052,.309,.234],[.018,.132,.339,.154],[.056,.187,.349,.065],
  [.109,.244,.35,-.022],[.161,.268,.354,-.096],[.218,.277,.36,-.188],
  [.292,.286,.35,-.283],[.365,.304,.344,-.357],[.43,.316,.337,-.409],
  [.479,.312,.335,-.437],[.53,.313,.345,-.454],[.598,.318,.341,-.452],
  [.668,.316,.333,-.436],[.744,.312,.313,-.404],[.806,.297,.276,-.366],
  [.88,.25,.211,-.315],[.94,.183,.135,-.242],[.98,.107,.044,-.163],
  [1,.002,-.057,-.06],
];
const nose=[
  [0,0],[.245,0],[.261,.017],[.276,.054],[.297,.095],[.322,.111],
  [.347,.101],[.38,.079],[.43,.048],[.464,.034],[.516,.02],[.563,0],[1,0],
];
function section(table,y,column) {
  let i=1;
  while(y>table[i][0]&&i<table.length-1)i++;
  const a=table[i-1][column],b=table[i][column],p=table[max(0,i-2)][column],q=table[min(table.length-1,i+1)][column];
  const t=(y-table[i-1][0])/(table[i][0]-table[i-1][0]);
  return a+t*.5*(b-p+t*(2*p-5*a+4*b-q+t*(3*(a-b)+q-p)));
}
const bell=(x,c,w)=>exp(-(((x-c)/w)**2));
function headSurface(id) {
  const [jaw,brow,bridge]=characters[id];
  return (a,y)=>{
    const f=cos(a),s=sin(a);
    const rx=section(skull,y,1)*(brow+(jaw-brow)*bell(y,.12,.21));
    const x=rx*s;
    const front=section(skull,y,2),back=section(skull,y,3);
    let z=(front+back)*.5+(front-back)*.5*(f>0?pow(f,.78):f);
    if(f>0&&y<.8) {
      const u=abs(x),d=abs(u-.147);
      const eyeLine=.466+.031*(u-.145);
      const cheek=bell(y,.373,.068)*bell(u,.208,.085);
      const lid=bell(u,.147,.071);
      const browLine=.532-.038*bell(u,.046,.059);
      const ala=bell(u,.058,.026)*bell(y,.294,.027);
      const tip=bell(y,.321,.044);
      z+=.027*cheek-.01*bell(u,.226,.059)*bell(y,.261,.063)
        +.019*bell(y,browLine,.037)*bell(u,.144,.115)
        -.033*bell(y,.463,.048)*bell(u,.137,.091)
        +.017*lid*bell(y,eyeLine,.027)-.008*lid*bell(y,eyeLine+.031-d*.12,.01)
        +.006*lid*bell(y,eyeLine-.037,.015)
        +bridge*section(nose,y,1)*bell(x,0,.041+.013*tip)
        +.048*ala-.009*bell(u,.048,.017)*bell(y,.282,.009)
        +.005*bell(u,.019,.012)*bell(y,.233,.026)
        +.014*bell(u,.061,.068)*bell(y,.201,.057)
        -.01*bell(u,.117,.015)*bell(y,.21,.036);
      if(id==='P14')z-=.033*bell(y,.18,.04)*bell(x,0,.11);
      else z+=bell(x,0,.102)*(.012*bell(y,.199-.008*bell(x,0,.016),.012)
        +.017*bell(y,.164,.014)-.008*bell(y,.182,.006)-.009*bell(y,.127,.017));
      z+=.014*bell(y,.064,.042)*bell(x,0,.099);
    }
    return [x,y+.011*bell(y,.045,.048)*pow(abs(s),3),z];
  };
}

// Each ring rolls from the back over the helix into the concha. The
// shifting center places the lobe below and inward of the upper rim.
function ears(h) {
  const {high,grid,skin,brow,complexion}=h;
  const rings=high?[
    [.06,-.061,.41],[.68,-.048,.66],[.96,-.023,.72],[1,.006,.73],
    [.93,.027,.81],[.78,.032,.97],[.709,.012,.42],[.58,.018,.6],
    [.5,.031,.72],[.381,.028,.68],[.304,.008,.26],[.04,-.006,.06],
  ]:[[.06,-.051,.47],[.98,-.019,.63],[.86,.026,.87],[.04,.006,.3]];
  for(const side of sides) {
    grid(skin,complexion,h.n(24,9,5),rings.length-1,(u,v,j,i)=>{
      const a=side*u*tau,[r,z,tone]=rings[i];
      const t=sin(a),q=cos(a),x=r*q*.059*(.92+.18*t);
      const lobe=bell(t,-1,.25);
      return [
        side*(brow*.308+.029+x+.021*r*t-.007*(1-r)),
        .38+.104*r*t,
        .015+z-.40*x+.012*lobe,
        tone*(.924+.076*q),
      ];
    },true,true);
  }
}
function portrait(h) {
  const {id,n,grid,surface,finish}=h;
  if(!textures.has(id)&&typeof document!=='undefined') {
    const texture=new T.TextureLoader().load(new URL('../art/faces/'+id+'.jpg',import.meta.url).href);
    texture.encoding=T.sRGBEncoding;
    texture.anisotropy=4;
    textures.set(id,texture);
  }
  const texture=textures.get(id);
  const skin=finish('portrait',0,.64,texture);
  if(texture&&h.high) {
    skin.material.userData.baseTone=h.complexion;
    skin.material.bumpMap=texture;
    skin.material.bumpScale=.00069;
  }
  const samples=h.high?null:atob(swatches[id]),tint=new T.Color();
  if(samples)skin.batchColor=[];
  const columns=[0,2,4,6,8,10,12,14,16,17,18];
  const rows=[0,2,3,4,6,7,9,11,12,14,15,17,19,21,22,23,24];
  const segments=n(80,2*angles.length-2,2*columns.length-2);
  grid(skin,texture?0xffffff:h.complexion,segments,n(70,levels.length-1,rows.length-1),(u,v,j,i)=>{
    const q=(u-.5)*2;
    // Each lower resolution ring preserves the blink line, brow and mouth.
    // High resolution heads get a continuous UV projection.
    const col=j-segments/2;
    const x=h.mid?col:Math.sign(col)*columns[abs(col)],y=h.mid?i:rows[i];
    const a=h.high?q*(1.36+(PI-1.36)*q*q):Math.sign(x)*angles[abs(x)];
    if(samples)v=levels[y];
    const p=surface(a,v),level=1-.57*pow(min(1,abs(a)*2/PI),3);
    if(samples) {
      const k=((2*angles.length-1)*y+angles.length-1+x)*3;
      tint.setRGB(samples.charCodeAt(k)/255,samples.charCodeAt(k+1)/255,samples.charCodeAt(k+2)/255);
      tint.convertSRGBToLinear().multiplyScalar(level);
      skin.batchColor.push(tint.r,tint.g,tint.b);
    }
    return [...p,level,max(0,min(1,.5+a/PI)),v];
  },false);
}

export function heroHead(id,detail=2) {
  const h=atelier(id,detail);
  [,h.brow,,h.complexion,h.hairTone]=characters[id];
  h.group.name=id+' head';
  h.surface=headSurface(id);
  h.skin=h.finish('ears',0,.68);
  h.hair=h.finish('hair',0,.70,h.mid?fibers():null);
  if(h.high) {
    h.hair.material.bumpMap=h.hair.material.map;
    h.hair.material.bumpScale=.00148;
  }
  h.metal=h.finish('gold',.76,.27);
  h.stone=h.finish('jewels',.24,.2);
  portrait(h);
  ears(h);
  locks(h);
  regalia(h);
  return h.bake();
}
