import {expressions,performance,beardMotion,smooth,bell} from './faces-expression.mjs';
import {details} from './faces-expression-detail.mjs';
import {SkinMaterial,complexionMaterial} from './faces-skin.mjs';
import {cranium,pigmentSource,planes,nares,headdresses,expression} from './faces-likeness.mjs';
import {atelier,sides,tau} from './faces-atelier.mjs';
import {eyes,eyeAnimation} from './faces-eyes.mjs';
import {regalia} from './faces-regalia.mjs';
import {locks,fibers} from './faces-hair.mjs';
import {wind,hairlineY} from './faces-strands.mjs';
import {angles,levels,swatches} from './faces-swatches.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,min,max,pow}=Math;
const textures=new Map();
export const complexion=id=>cranium(id)[3];

// Section dimensions in units of chin-to-cranium height. Negative Z is
// the occiput. The angle of the jaw rises toward the mastoid.
const skull=[
  [0,.001,.262,.26],[.006,.069,.31,.199],[.018,.126,.34,.119],[.056,.178,.355,.036],
  [.109,.225,.351,-.038],[.161,.247,.352,-.119],[.218,.267,.357,-.189],
  [.292,.284,.35,-.283],[.365,.304,.344,-.357],[.43,.316,.337,-.409],
  [.479,.312,.335,-.437],[.53,.313,.345,-.454],[.598,.318,.341,-.452],
  [.668,.316,.333,-.436],[.744,.312,.313,-.404],[.806,.297,.276,-.366],
  [.88,.25,.211,-.315],[.94,.183,.135,-.242],[.98,.107,.044,-.163],
  [1,.002,-.057,-.06],
];
const nose=[
  [0,0],[.243,0],[.259,.012],[.275,.048],[.296,.091],[.315,.105],
  [.332,.099],[.353,.082],[.39,.063],[.431,.046],[.469,.031],[.512,.017],[.558,0],[1,0],
];
function section(table,y,column) {
  let i=1;
  while(y>table[i][0]&&i<table.length-1)i++;
  const a=table[i-1][column],b=table[i][column],p=table[max(0,i-2)][column],q=table[min(table.length-1,i+1)][column];
  const t=(y-table[i-1][0])/(table[i][0]-table[i-1][0]);
  return a+t*.5*(b-p+t*(2*p-5*a+4*b-q+t*(3*(a-b)+q-p)));
}
function headSurface(id,high) {
  const [jaw,brow,bridge]=cranium(id);
  const [bone,masseter,width,reach,lip,chin,recess]=planes[pigmentSource(id)];
  const [span,turn,skew,dorsum,drop,,age]=expression(id);
  const smile=id==='P14';
  return (a,y)=>{
    const f=cos(a),s=sin(a);
    const rx=(!high&&y===0?.053:section(skull,y,1))*(brow+(jaw-brow)*bell(y,.12,.21));
    let x=rx*s,dy=0;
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
      const ala=bell(u,width,.023)*bell(y,.294,.023);
      const tip=bell(y,.309,.041);
      const noseWidth=.044+.212*width*tip+.009*bell(y,.458,.061);
      const flared=bell(y,.289,.039)*bell(u,width+.023,.011);
      const crease=.076+.42*(.285-y)+.007*sin((y-.168)*31);
      const fold=bell(y,.229,.064)*bell(u,crease,.012);
      const eyeSocket=bell(u,.143,.078);
      const lipEdge=bell(u,span,.016)*bell(y,.179,.019);
      z+=bone*cheek-recess*bell(u,.219,.074)*bell(y,.255,.083)
        +.009*jawline-.009*bell(u,.274,.034)*bell(y,.49,.076)
        +.008*bell(y,.533,.052)*bell(u,.041,.037)
        +.005*bell(u,.245,.05)*bell(y,.407,.039)
        +.026*bell(y,browLine,.034)*bell(u,.144,.115)
        -.039*bell(y,.465,.054)*bell(u,.137,.097)
        +.015*lid*bell(y,eyeLine,.025)-.007*lid*bell(y,eyeLine+.033-d*.083,.008)
        +.006*lid*bell(y,eyeLine-.037,.015)
        +bridge*reach*section(nose,y,1)*bell(x,.21*skew*tip,noseWidth)
        +dorsum*bell(y,.391,.045)*bell(u,0,.039)
        +.034*ala-.009*flared+.005*bell(y,.311,.026)*bell(x,.002,.035)
        -.012*bell(u,width*.706,.014)*bell(y,.281+.13*(u-width*.71),.008)
        +.012*bell(y,.271,.017)*bell(u,0,.014)
        -.007*bell(y,.327,.036)*bell(u,width+.021,.014)
        -(.004+.006*age)*fold+.004*bell(y,.269,.018)*bell(u,.052,.024)
        +.004*bell(u,.019,.008)*bell(y,.231,.028)
        -.003*bell(x,0,.011)*bell(y,.229,.022)
        +.011*bell(u,.056,.057)*bell(y,.204,.059)
        -.007*bell(u,.116,.019)*bell(y,.211,.042);
      dy-=drop*tip*bell(u,.006,.049)+.002*ala;
      const q=u/span;
      const cupid=.197+.005*bell(u,.033,.019)-.002*bell(x,0,.023);
      const cupidBody=bell(y,cupid,.015);
      const lipDepth=smooth((1-q)/.388);
      const lower=bell(y,.16+.007*q*q,.018);
      // Bring the inner rows of the two lips into contact in repose.
      if(high)dy-=(y-.181)*.986*(1-smooth((abs(y-.181)-.0031)/.0051))*lipDepth;
      const opening=high?bell(y,.181,.00251):0;
      const cavity=high?.047*opening*lipDepth:0;
      z+=bell(x,0,span*.78)*(lip*.877*cupidBody+.017*lower
        -.005*bell(y,.181,.006)-.005*bell(y,.128,.026))-.01*lipEdge-cavity;
      dy+=bell(y,.179,.053)*(.003*bell(u,.03,.015)-.001*bell(u,0,.017)
        +turn*bell(u,span*.881,.052)+skew*Math.sin(17*x));
      if(smile&&!high)z-=.036*bell(y,.168,.049)*bell(x,0,.104);
      // Chin pad and oblique fold below the lower eyelid.
      z+=(.014+chin)*bell(y,.064,.041)*bell(x,0,.118)
        -.003*bell(y,.056,.029)*bell(x,0,.011)
        -(.004+.006*age)*eyeSocket*bell(y,.424-.017*bell(u,.14,.06),.008);
      z+=age*bell(x,0,.199)*(.003*sin(169*y+1.62*cos(12*x))*bell(y,.612,.054)
        -.006*bell(y,.615-.009*cos(11*x),.007));
    }
    const jawRise=bell(y,.067,.083)*pow(abs(s),3);
    return [x,y+.037*jawRise+dy,z];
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
  const source=pigmentSource(id);
  const [naris,height,scale=.824]=nares[source];
  const [span]=expression(id);
  const opening=planes[source][2]*.708/(.283*h.brow);
  if(!textures.has(source)&&typeof document!=='undefined') {
    const texture=new T.TextureLoader().load(new URL('../art/faces/'+source+'.jpg',import.meta.url).href);
    texture.encoding=T.sRGBEncoding;
    texture.anisotropy=4;
    textures.set(source,texture);
  }
  const texture=textures.get(source);
  h.portrait=texture;
  const skin=finish('portrait',0,.64,texture,h.high&&texture?SkinMaterial:undefined);
  if(texture&&h.high) {
    skin.material.userData.baseTone=h.complexion;
    h.stress=complexionMaterial(skin.material,id);
  }
  const shape=expressions(h,skin);
  const samples=h.high?null:atob(swatches[source]),tint=new T.Color();
  if(samples)skin.batchColor=[];
  const columns=[0,2,4,6,8,10,12,14,16,17,18];
  const rows=[0,2,3,4,6,7,9,11,12,14,15,17,19,21,22,23,24];
  const segments=n(h.soldier?74:102,2*angles.length-2,2*columns.length-2);
  // Two extra rows at medium detail delimit the mouth. Reuse the baked
  // lip swatch when this same geometry goes into a textureless formation.
  const medium=h.mid&&!h.high;
  const intervals=n(h.soldier?65:90,levels.length+1,rows.length-1);
  // A narrow transition between the vermilion borders unfolds into the
  // mouth as the lower mandible rotates, keeping the lip texture attached.
  const latitudes=h.high?Array.from({length:intervals+1},(_,i)=>i/intervals)
    .filter(v=>v<.129||v>.239).concat(.005,.009,.016,.264,.274,.278,.28,.282,.286,.292,.297,.302,.308,
      Array.from({length:27},(_,i)=>{
        const t=i/13-1;
        return .181+.013*t+.039*t*Math.abs(t);
      })).sort((a,b)=>a-b):null;
  grid(skin,texture?0xffffff:h.complexion,segments,latitudes?latitudes.length-1:intervals,(u,v,j,i)=>{
    const q=(u-.5)*2;
    // Each lower resolution ring preserves the blink line, brow and mouth.
    // High resolution heads get a continuous UV projection.
    const col=j-segments/2;
    const x=h.mid?col:Math.sign(col)*columns[abs(col)];
    const y=medium?i-min(2,max(0,i-4)):rows[i];
    const a=h.high?q*(1.36+(PI-1.36)*q*q):Math.sign(x)*angles[abs(x)];
    if(samples)v=medium&&y===4?.181+(i-5)*.00133:levels[y];
    else if(latitudes)v=latitudes[i];
    const p=surface(a,v);
    let level=1-.57*pow(min(1,abs(a)*2/PI),3);
    if(id==='P13'||id==='K13')level*=.78;
    const root=max(0,hairlineY(id,a)-v);
    level*=1-.71*bell(root,0,.026);
    if(shape)level*=shape(p,v,abs(a)<PI*.5);
    if(samples) {
      const k=((2*angles.length-1)*y+angles.length-1+x)*3;
      tint.setRGB(samples.charCodeAt(k)/255,samples.charCodeAt(k+1)/255,samples.charCodeAt(k+2)/255);
      tint.convertSRGBToLinear().multiplyScalar(level);
      skin.batchColor.push(tint.r,tint.g,tint.b);
    }
    const lip=abs(a)<.74?smooth((span-abs(p[0]))/.037)*bell(v,.181,.025):0;
    if(id==='P14'&&h.high&&v<.28){
      // The painting already has a laughing mouth. The modeled teeth
      // replace that region between the two red borders of the lips.
      const w=abs(p[0])/.133;
      const weight=smooth((1.171-w)/.34);
      v+=weight*(v>.181?.043*bell(v,.181,.043):-.058*bell(v,.181,.082));
    }
    const nose=smooth((v-.232)/.039)*(1-smooth((v-.29)/.123))*bell(abs(a),.121,.264);
    const basal=(v-.281)*bell(v,.281,.022);
    const corrected=a+Math.sign(a)*(naris-opening)*smooth(abs(a)/opening)*nose;
    // Keep the center of the septum clear of the painted nostril edge.
    const bridge=bell(a,0,.076)*bell(v,.281,.023);
    const septum=scale>.8?.013*bridge:0;
    v+=nose*(height-.281+scale*basal+septum);
    if(source==='K02'){
      // Its painted inner shadows meet. Pull the tip pigment below
      // the septum so that the nostrils remain visibly separated.
      const core=1-smooth((abs(a)-.024)/.076);
      v+=core*max(0,.319-v)*smooth((v-.253)/.022);
    }
    return [...p,level,max(0,min(1,.5+corrected/PI)),v,1+.022*lip,1-.23*lip,1-.169*lip];
  },false);
  h.face=skin;
}

function head(id,detail,soldier) {
  const h=atelier(id,detail);
  [,h.brow,,h.complexion,h.hairTone]=cranium(id);
  h.group.name=id+' head';
  h.soldier=soldier;
  h.gear=headdresses[id];
  h.surface=headSurface(id,h.high);
  h.skin=h.finish('ears',0,.68,null,h.high?SkinMaterial:undefined);
  if(h.high){
    h.skin.separate=true;
    h.earStress=complexionMaterial(h.skin.material,id,'ear');
    h.features=h.finish('details',0,.74);
  }
  portrait(h);
  ears(h);
  if(h.high){
    eyes(h);
    details(h);
  }
  // The soldier's visor surrounds the same face and lid rig. There
  // are no curls or earrings hidden underneath the opaque helmet.
  if(!soldier){
    h.hair=h.finish('hair',0,.785,h.mid?fibers():null);
    if(h.high) {
      h.hair.material.bumpMap=h.hair.material.map;
      h.hair.material.bumpScale=.00111;
    }
    h.metal=h.finish('gold',.84,.29);
    h.stone=h.finish('jewels',.24,.2);
    locks(h);
    regalia(h);
    if(h.high){wind(h);beardMotion(h);}
  }
  const group=h.bake();
  if(h.mid)group.userData.animate=performance(h,h.high?eyeAnimation(h):null);
  return group;
}

export const heroHead=(id,detail=2)=>head(id,detail,false);
export const soldierHead=(id,detail=2)=>head(id,detail,true);
