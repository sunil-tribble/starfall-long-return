import {atelier,sides,tau} from './faces-atelier.mjs';
import {eyes} from './faces-eyes.mjs';
import {regalia} from './faces-regalia.mjs';
import {locks,fibers} from './faces-hair.mjs';
import {wind,hairlineY} from './faces-strands.mjs';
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
// Cheekbone projection, angle of the jaw, tip width, bridge length,
// upper lip, chin prominence and the recess under the cheekbone.
const planes={
  P13:[.030,.031,.049,1.025,.017,.002,.016],
  P14:[.046,.042,.062,.972,.013,.021,.008],
  P15:[.035,.043,.057,1.086,.019,.023,.016],
  P16:[.028,.013,.048,.986,.022,.006,.008],
  K13:[.036,.035,.052,1.019,.018,.015,.021],
  K14:[.027,.044,.061,.988,.013,.019,.018],
  K15:[.037,.022,.065,1.116,.016,.017,.024],
  K16:[.028,.021,.054,1.008,.021,.018,.019],
};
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
  const [bone,masseter,width,reach,lip,chin,recess]=planes[id];
  return (a,y)=>{
    const f=cos(a),s=sin(a);
    const rx=section(skull,y,1)*(brow+(jaw-brow)*bell(y,.12,.21));
    let x=rx*s;
    const front=section(skull,y,2),back=section(skull,y,3);
    let z=(front+back)*.5+(front-back)*.5*(f>0?pow(f,.78):f);
    if(f>0&&y<.8) {
      // Masseter, zygomatic arch and the hollow immediately below the cheek.
      const side=abs(s),jawline=bell(y,.145,.106)*bell(side,.874,.191);
      x+=masseter*jawline*s*.244;
      x+=.014*s*bell(side,.91,.166)*(bell(y,.377,.076)-.65*bell(y,.531,.081));
      const u=abs(x),d=abs(u-.147);
      const eyeLine=.466+.031*(u-.145);
      const cheek=bell(y,.373,.068)*bell(u,.208,.085);
      const lid=bell(u,.147,.071);
      const browLine=.532-.038*bell(u,.046,.059);
      const ala=bell(u,width,.025)*bell(y,.294,.026);
      const tip=bell(y,.321,.044);
      z+=bone*cheek-recess*bell(u,.219,.074)*bell(y,.255,.083)
        +.009*jawline-.009*bell(u,.274,.034)*bell(y,.49,.076)
        +.008*bell(y,.533,.052)*bell(u,.041,.037)
        +.005*bell(u,.245,.05)*bell(y,.407,.039)
        +.019*bell(y,browLine,.037)*bell(u,.144,.115)
        -.033*bell(y,.463,.048)*bell(u,.137,.091)
        +.017*lid*bell(y,eyeLine,.027)-.008*lid*bell(y,eyeLine+.031-d*.12,.01)
        +.006*lid*bell(y,eyeLine-.037,.015)
        +bridge*reach*section(nose,y,1)*bell(x,0,.039+.24*width*tip)
        +.051*ala-.022*bell(u,width*.78,.016)*bell(y,.281,.009)
        +.013*bell(y,.268,.014)*bell(u,0,.012)
        -.007*bell(y,.32,.04)*bell(u,.079,.01)
        -.009*bell(y,.239,.053)*bell(u,.089+.34*(.28-y),.012)
        +.006*bell(y,.269,.018)*bell(u,.052,.024)
        +.005*bell(u,.019,.012)*bell(y,.233,.026)
        +.014*bell(u,.061,.068)*bell(y,.201,.057)
        -.01*bell(u,.117,.015)*bell(y,.21,.036);
      if(id==='P14')z-=.038*bell(y,.168,.049)*bell(x,0,.104);
      else{
        const cupid=.194+.006*bell(u,.036,.017)-.006*bell(x,0,.019);
        const corners=bell(u,.108,.02)*bell(y,.184,.017);
        z+=bell(x,0,.102)*(lip*bell(y,cupid,.012)
          +.023*bell(y,.164,.015)-.01*bell(y,.182,.0058)-.014*bell(y,.127,.018));
        z-=.012*corners;
      }
      z+=(.018+chin)*bell(y,.063,.047)*bell(x,0,.119)-.003*bell(y,.052,.024)*bell(x,0,.013);
      // A shallow oblique fold runs from each tear duct to the cheekbone.
      z-=.005*bell(u,.147,.081)*bell(y,.424-.019*bell(u,.14,.06),.009);
      if(id==='K15')z-=.009*bell(y,.62-.011*cos(10*x),.009)*bell(x,0,.22);
    }
    const jawRise=bell(y,.067,.083)*pow(abs(s),3);
    return [x,y+.017*jawRise,z];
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
let pores;
function surfaceMap() {
  if(pores)return pores;
  // Shared height (red) and roughness (green) occupy one small linear
  // map. The T-zone and cheeks react differently to the same key light.
  const w=512,bytes=new Uint8Array(w*w*4);
  let seed=318;
  for(let i=0;i<bytes.length;i+=4){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const grain=(seed>>>16)/65536;
    const x=(i/4%w)/w-.5,y=Math.floor(i/4/w)/w;
    const oil=bell(x,0,.102)*(bell(y,.341,.133)+.74*bell(y,.569,.155))+.38*bell(y,.401,.078);
    bytes[i]=Math.round(157+66*grain-113*grain**11);
    bytes[i+1]=Math.min(255,228+26*grain-47*oil);
    bytes[i+3]=255;
  }
  pores=new T.DataTexture(bytes,w,w);
  pores.generateMipmaps=pores.needsUpdate=true;
  pores.magFilter=T.LinearFilter;
  pores.minFilter=T.LinearMipmapLinearFilter;
  return pores;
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
  h.portrait=texture;
  const skin=finish('portrait',0,.64,texture);
  if(texture&&h.high) {
    skin.material.userData.baseTone=h.complexion;
    skin.material.roughness=.70;
    skin.material.bumpMap=skin.material.roughnessMap=surfaceMap();
    skin.material.bumpScale=.00039;
  }
  if(h.high){
    skin.morph=[];
    skin.relight=true;
  }
  const samples=h.high?null:atob(swatches[id]),tint=new T.Color();
  if(samples)skin.batchColor=[];
  const columns=[0,2,4,6,8,10,12,14,16,17,18];
  const rows=[0,2,3,4,6,7,9,11,12,14,15,17,19,21,22,23,24];
  const segments=n(102,2*angles.length-2,2*columns.length-2);
  grid(skin,texture?0xffffff:h.complexion,segments,n(90,levels.length-1,rows.length-1),(u,v,j,i)=>{
    const q=(u-.5)*2;
    // Each lower resolution ring preserves the blink line, brow and mouth.
    // High resolution heads get a continuous UV projection.
    const col=j-segments/2;
    const x=h.mid?col:Math.sign(col)*columns[abs(col)],y=h.mid?i:rows[i];
    const a=h.high?q*(1.36+(PI-1.36)*q*q):Math.sign(x)*angles[abs(x)];
    if(samples)v=levels[y];
    const p=surface(a,v);
    let level=1-.57*pow(min(1,abs(a)*2/PI),3);
    const root=max(0,hairlineY(id,a)-v);
    level*=1-.71*bell(root,0,.026);
    if(h.high){
      // Draw the medial brow down, bunch the glabella and lift each
      // cheek toward the eye on a strike. The eyelids move independently.
      const [x,y,z]=p;
      const u=abs(x),fore=bell(y,.545,.04)*bell(u,.09,.092);
      const crease=bell(y,.549,.056)*bell(u,.019,.014);
      const cheek=bell(y,.389,.032)*bell(u,.183,.10);
      const lip=id==='P14'?-4*bell(y,.121,.056)*bell(u,0,.109):bell(y,.174,.037)*bell(u,.072,.052);
      skin.morph.push(x-.006*fore*Math.sign(x),y-.018*fore+.005*cheek+.003*lip,
        z+.008*fore-.01*crease+.004*cheek-.003*lip);
    }
    if(samples) {
      const k=((2*angles.length-1)*y+angles.length-1+x)*3;
      tint.setRGB(samples.charCodeAt(k)/255,samples.charCodeAt(k+1)/255,samples.charCodeAt(k+2)/255);
      tint.convertSRGBToLinear().multiplyScalar(level);
      skin.batchColor.push(tint.r,tint.g,tint.b);
    }
    return [...p,level,max(0,min(1,.5+a/PI)),v];
  },false);
  h.face=skin;
}

export function heroHead(id,detail=2) {
  const h=atelier(id,detail);
  [,h.brow,,h.complexion,h.hairTone]=characters[id];
  h.group.name=id+' head';
  h.surface=headSurface(id);
  h.skin=h.finish('ears',0,.68);
  h.hair=h.finish('hair',0,.785,h.mid?fibers():null);
  if(h.high) {
    h.hair.material.bumpMap=h.hair.material.map;
    h.hair.material.bumpScale=.00111;
  }
  h.metal=h.finish('gold',.84,.29);
  h.stone=h.finish('jewels',.24,.2);
  portrait(h);
  ears(h);
  const look=h.high?eyes(h):null;
  locks(h);
  regalia(h);
  if(h.high)wind(h);
  const group=h.bake();
  if(h.high){
    const hair=h.hair.mesh,skin=h.face.mesh,orbit=h.orbit?.mesh;
    group.userData.animate=(t,move=0,attack=0,seed=0,cast=0)=>{
      look(t,move,attack,seed,cast);
      const phase=t+seed*2.417;
      if(orbit)orbit.rotation.y=.24*sin(.87*phase)+.15*t;
      skin.morphTargetInfluences[0]=min(1,.13+.083*sin(2.36*phase)+.14*move+.76*attack+.6*cast);
      hair.morphTargetInfluences[0]=min(1,.27+.24*sin(phase*2.4)+.14*move+.27*attack+.084*cast);
    };
  }
  return group;
}
