import {expressions,performance,beardMotion,smooth,bell} from './faces-expression.mjs';
import {details} from './faces-expression-detail.mjs';
import {SkinMaterial,complexionMaterial} from './faces-skin.mjs';
import {cranium,pigmentSource,sitter,planes,nares,headdresses,expression} from './faces-likeness.mjs';
import {atelier,sides,tau} from './faces-atelier.mjs';
import {eyes,eyeAnimation} from './faces-eyes.mjs';
import {regalia} from './faces-regalia.mjs';
import {locks,fibers,crewGroom} from './faces-hair.mjs';
import {wind,hairlineY} from './faces-strands.mjs';
import {angles,levels,swatches} from './faces-swatches.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,min,max,pow}=Math;
const textures=new Map();
// A portrait can finish downloading after its rig is built. Move the
// upload and mip generation ahead of the first reverse angle in Cinema.
export async function preparePortraits(renderer) {
  await Promise.all(Array.from(textures.values(), async ({ texture, loaded }) => {
    if (await loaded) renderer.initTexture(texture);
  }));
}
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
  [.994,.059,-.001,-.115],[.998,.034,-.025,-.092],[.9996,.015,-.043,-.074],[1,.0001,-.0584,-.0586],
];
const nose=[
  [0,0],[.239,0],[.257,.013],[.274,.047],[.292,.084],[.308,.098],
  [.325,.097],[.352,.081],[.39,.062],[.431,.045],[.469,.03],[.512,.016],[.558,0],[1,0],
];
function section(table,y,column) {
  let i=1;
  while(y>table[i][0]&&i<table.length-1)i++;
  // Hermite slopes use the spacing of each pair of control planes.
  // Uniform tangents produce a hard ledge across a rounded nose tip.
  const p=table[max(0,i-2)],a=table[i-1],b=table[i],q=table[min(table.length-1,i+1)];
  const length=b[0]-a[0],t=(y-a[0])/length;
  const m=(b[column]-p[column])*length/(b[0]-p[0]);
  const n=(q[column]-a[column])*length/(q[0]-a[0]);
  const delta=b[column]-a[column];
  return a[column]+t*(m+t*(3*delta-2*m-n+t*(m+n-2*delta)));
}

// Even strips along each anatomical region keep the normals smooth.
// The very close rows between the vermilion borders unfold with the jaw.
function parallels(soldier){
  const rows=[0,.005,.011,.018];
  function add(y,slices){
    const from=rows.at(-1);
    for(let i=1;i<=slices;i++)rows.push(from+(y-from)*i/slices);
  }
  add(.123,soldier?8:11);
  const side=soldier?11:14;
  for(let i=-side;i<=side;i++){
    const t=i/side;
    rows.push(.181+.013*t+.039*t*abs(t));
  }
  add(.264,5);
  add(.334,soldier?13:21);
  add(.425,soldier?9:13);
  add(.51,soldier?10:15);
  add(.661,soldier?11:17);
  add(.94,soldier?13:19);
  rows.push(.956,.969,.98,.988,.994,.998,.9996,1);
  return rows;
}
const soldierRows=parallels(true),heroRows=parallels(false);
function headSurface(id,high) {
  const [jaw,brow,bridge]=cranium(id);
  const [bone,masseter,width,reach,lip,chin,recess]=planes[sitter(id)];
  const [span,turn,skew,dorsum,drop,,age]=expression(id);
  const smile=id==='P14';
  return (a,y)=>{
    const f=cos(a),s=sin(a);
    const rx=(!high&&y===0?.053:section(skull,y,1))*(brow+(jaw-brow)*bell(y,.12,.21));
    let x=rx*s,dy=0;
    const front=section(skull,y,2),back=section(skull,y,3);
    // Ease the temple into the round parietal dome above the brow.
    const curve=f>0?pow(f,.78+.22*smooth((y-.651)/.202)):f;
    let z=(front+back)*.5+(front-back)*.5*curve;
    if(f>0&&y<.8) {
      // Masseter, zygomatic arch and the hollow immediately below the cheek.
      const side=abs(s),jawline=bell(y,.145,.106)*bell(side,.874,.191);
      x+=masseter*jawline*s*.244;
      x+=.014*s*bell(side,.91,.166)*(bell(y,.377,.076)-.65*bell(y,.531,.081));
      const u=abs(x),d=abs(u-.147);
      const eyeLine=.466+.031*(u-.145);
      const cheek=bell(y,.369+.148*(u-.192),.071)*bell(u,.203,.094);
      const lid=bell(u,.147,.071);
      const browLine=.532-.038*bell(u,.046,.059);
      const ala=bell(u,width,.025)*bell(y,.294,.024);
      const tip=bell(y,.31,.047);
      const noseWidth=.043+.224*width*tip+.011*bell(y,.458,.061);
      const flared=bell(y,.289,.036)*bell(u,width+.024,.013);
      const crease=.076+.42*(.285-y)+.007*sin((y-.168)*31);
      const fold=bell(y,.229,.064)*bell(u,crease,.012);
      const eyeSocket=bell(u,.143,.078);
      const lipEdge=bell(u,span,.016)*bell(y,.179,.019);
      z+=.902*bone*cheek-.817*recess*bell(u,.219,.073)*bell(y,.254,.087)
        +.009*jawline-.009*bell(u,.274,.034)*bell(y,.49,.076)
        +.008*bell(y,.533,.052)*bell(u,.041,.037)
        +.005*bell(u,.245,.05)*bell(y,.407,.039)
        +.026*bell(y,browLine,.034)*bell(u,.144,.115)
        -.039*bell(y,.465,.054)*bell(u,.137,.097)
        +.017*lid*bell(y,eyeLine,.032)-.006*lid*bell(y,eyeLine+.033-d*.083,.011)
        +.0065*lid*bell(y,eyeLine-.036,.023)
        +bridge*reach*section(nose,y,1)*bell(x,.21*skew*tip,noseWidth)
        +dorsum*bell(y,.391,.045)*bell(u,0,.039)
        +.036*ala-.007*flared+.008*bell(y,.304,.024)*bell(x,.002,.033)
        -.012*bell(u,width*.706,.014)*bell(y,.281+.13*(u-width*.71),.008)
        +.014*bell(y,.271,.018)*bell(u,0,.016)
        -.006*bell(y,.327,.032)*bell(u,width+.023,.016)
        -(.004+.006*age)*fold+.004*bell(y,.269,.018)*bell(u,.052,.024)
        +.004*bell(u,.019,.008)*bell(y,.231,.028)
        -.003*bell(x,0,.011)*bell(y,.229,.022)
        +.011*bell(u,.056,.057)*bell(y,.204,.059)
        -.007*bell(u,.116,.019)*bell(y,.211,.042);
      dy-=(drop+.002)*tip*bell(u,.005,.041)+.001*ala;
      const q=u/span;
      const cupid=.192+.005*bell(u,.032,.021)-.001*bell(x,0,.024);
      const cupidBody=bell(y,cupid,.012);
      const lipDepth=smooth((1-q)/.388);
      const lower=bell(y,.166+.005*q*q,.016);
      // Bring the inner rows of the two lips into contact in repose.
      if(high)dy-=(y-.181)*.986*(1-smooth((abs(y-.181)-.0031)/.0051))*lipDepth;
      const opening=high?bell(y,.181,.00251):0;
      const cavity=high?.046*opening*lipDepth:0;
      const tubercle=bell(y,.186,.006)*bell(x,0,.028);
      z+=bell(x,0,span*.821)*(lip*.776*cupidBody+.014*lower
        +.0034*tubercle-.003*bell(y,.181,.005)-.006*bell(y,.131,.018))-.006*lipEdge-cavity;
      dy+=bell(y,.179,.045)*(.0026*bell(u,.034,.019)-.0015*bell(u,0,.019)
        +turn*bell(u,span*.881,.052)+skew*Math.sin(17*x));
      if(smile&&!high)z-=.036*bell(y,.168,.049)*bell(x,0,.104);
      // Chin pad and oblique fold below the lower eyelid.
      z+=(.011+chin)*bell(y,.066,.048)*bell(x,0,.126)
        -.003*bell(y,.056,.029)*bell(x,0,.011)
        -(.003+.005*age)*eyeSocket*bell(y,.421-.016*bell(u,.14,.066),.009);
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
export function portraitTexture(painting) {
  if(!textures.has(painting)&&typeof document!=='undefined') {
    const url=new URL('../art/faces/'+painting+'.jpg',import.meta.url).href;
    let texture;
    const loaded=new Promise(done=>{
      texture=new T.TextureLoader().load(url,done,undefined,()=>done(null));
    });
    texture.encoding=T.sRGBEncoding;
    texture.anisotropy=4;
    textures.set(painting,{texture,loaded});
  }
  return textures.get(painting)?.texture;
}

function portrait(h) {
  const {id,n,grid,surface,finish}=h;
  const source=pigmentSource(id),painting=sitter(id);
  const [naris,height,scale=.824]=nares[source];
  const [span]=expression(id);
  const opening=planes[painting][2]*.708/(.283*h.brow);
  const texture=portraitTexture(painting);
  h.portrait=texture;
  const skin=finish('portrait',0,.64,texture,h.high&&texture?SkinMaterial:undefined);
  skin.material.userData.portrait=true;
  if(texture&&h.high) {
    skin.material.userData.baseTone=h.complexion;
    h.stress=complexionMaterial(skin.material,id);
  }
  const shape=expressions(h,skin);
  const samples=h.high?null:atob(swatches[painting]),tint=new T.Color();
  if(samples)skin.batchColor=[];
  const columns=[0,2,4,6,8,10,12,14,16,17,18];
  const rows=[0,2,3,4,6,7,9,11,12,14,15,17,19,21,22,23,24];
  const segments=n(h.soldier?74:102,2*angles.length-2,2*columns.length-2);
  // Two extra rows at medium detail delimit the mouth. Reuse the baked
  // lip swatch when this same geometry goes into a textureless formation.
  const medium=h.mid&&!h.high;
  const latitudes=h.high?(h.soldier?soldierRows:heroRows):null;
  const intervals=latitudes?latitudes.length-1:medium?levels.length+1:rows.length-1;
  grid(skin,texture?0xffffff:h.complexion,segments,intervals,(u,v,j,i)=>{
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
    const border=.027-.012*min(1,(p[0]/span)**2);
    const lip=abs(a)<.74?smooth((span-abs(p[0]))/.033)*bell(v,.179,border):0;
    if(h.high&&source==='P13'){
      // Arjuna's painted gaze extends above the articulated eye. Carry
      // the outer fold over the white wedge when he squeezes his eyes shut.
      const crease=bell(abs(a),.633,.168)*bell(v,.478,.026);
      v+=.022*crease;
      level*=1-.29*crease;
    }
    const nose=smooth((v-.232)/.039)*(1-smooth((v-.29)/.123))*bell(abs(a),.121,.264);
    const basal=(v-.281)*bell(v,.281,.022);
    const corrected=a+Math.sign(a)*(naris-opening)*smooth(abs(a)/opening)*nose;
    // Keep the center of the septum clear of the painted nostril edge.
    const bridge=bell(a,0,.076)*bell(v,.281,.023);
    const septum=scale>.8?.013*bridge:0;
    v+=nose*(height-.281+scale*basal+septum);
    if(painting==='K02'){
      // Its painted inner shadows meet. Pull the tip pigment below
      // the septum so that the nostrils remain visibly separated.
      const core=1-smooth((abs(a)-.024)/.076);
      v+=core*max(0,.319-v)*smooth((v-.253)/.022);
    }
    const shadow=1+lip*(.286*bell(v,.194,.013)-.211*bell(v,.169,.011));
    return [...p,level*shadow,max(0,min(1,.5+corrected/PI)),v,1+.102*lip,1-.268*lip,1-.163*lip];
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
  // The visor reveals only the brows and whiskers on a crew member.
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
    if(h.high)wind(h);
  }else if(h.high){
    crewGroom(h);
  }
  beardMotion(h);
  const group=h.bake();
  if(h.mid)group.userData.animate=performance(h,h.high?eyeAnimation(h):null);
  return group;
}

export const heroHead=(id,detail=2)=>head(id,detail,false);
export const soldierHead=(id,detail=2)=>head(id,detail,true);
