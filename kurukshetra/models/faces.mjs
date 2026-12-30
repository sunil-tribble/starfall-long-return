import {SkinMaterial,complexionMaterial} from './faces-skin.mjs';
import {characters,planes,headdresses} from './faces-likeness.mjs';
import {atelier,sides,tau} from './faces-atelier.mjs';
import {eyes} from './faces-eyes.mjs';
import {regalia} from './faces-regalia.mjs';
import {locks,fibers} from './faces-hair.mjs';
import {wind,hairlineY} from './faces-strands.mjs';
import {angles,levels,swatches} from './faces-swatches.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,exp,min,max,pow}=Math;
const textures=new Map();
const articulate=new Set(['P13','P16','P18','P20','P21','P24','K13']);
const clamp=t=>min(1,max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
export const complexion=id=>characters[id][3];

// Section dimensions in units of chin-to-cranium height. Negative Z is
// the occiput. The angle of the jaw rises toward the mastoid.
const skull=[
  [0,.046,.309,.232],[.018,.125,.338,.147],[.056,.181,.352,.052],
  [.109,.224,.356,-.032],[.161,.251,.356,-.10],[.218,.269,.359,-.188],
  [.292,.284,.35,-.283],[.365,.304,.344,-.357],[.43,.316,.337,-.409],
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
        +.041*ala-.011*bell(u,width*.78,.016)*bell(y,.281,.009)
        +.013*bell(y,.268,.014)*bell(u,0,.012)
        -.007*bell(y,.32,.04)*bell(u,.079,.01)
        -.009*bell(y,.239,.053)*bell(u,.089+.34*(.28-y),.012)
        +.006*bell(y,.269,.018)*bell(u,.052,.024)
        +.005*bell(u,.019,.012)*bell(y,.233,.026)
        +.014*bell(u,.061,.068)*bell(y,.201,.057)
        -.01*bell(u,.117,.015)*bell(y,.21,.036);
      if(id==='P14')z-=.038*bell(y,.168,.049)*bell(x,0,.104);
      else{
        const cupid=.196+.004*bell(u,.035,.021)-.003*bell(x,0,.019);
        const corners=bell(u,.108,.02)*bell(y,.184,.017);
        z+=bell(x,0,.092)*(lip*.685*bell(y,cupid,.016)
          +.012*bell(y,.161,.021)-.004*bell(y,.181,.007)-.002*bell(y,.124,.024));
        z-=.012*corners;
      }
      z+=(.018+chin)*bell(y,.063,.047)*bell(x,0,.119)-.003*bell(y,.052,.024)*bell(x,0,.013);
      // A shallow oblique fold runs from each tear duct to the cheekbone.
      z-=.005*bell(u,.147,.081)*bell(y,.424-.019*bell(u,.14,.06),.009);
      if(id==='K15'||id==='K18'||id==='K23')z-=.009*bell(y,.62-.011*cos(10*x),.009)*bell(x,0,.22);
    }
    const jawRise=bell(y,.067,.083)*pow(abs(s),3);
    const curl=articulate.has(id)&&f>0?bell(y,.172,.052)*
      (-.003*bell(abs(x),.089,.046)+.001*bell(abs(x),.034,.026)+.002*sin(21*x)):0;
    return [x,y+.032*jawRise+curl,z];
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
  h.portrait=texture;
  const skin=finish('portrait',0,.64,texture,h.high&&texture?SkinMaterial:undefined);
  if(texture&&h.high) {
    skin.material.userData.baseTone=h.complexion;
    h.stress=complexionMaterial(skin.material,id);
  }
  if(h.high){
    if(articulate.has(id))skin.jaw=[];
    skin.morph=[];
    skin.relight=true;
  }
  const samples=h.high?null:atob(swatches[id]),tint=new T.Color();
  if(samples)skin.batchColor=[];
  const columns=[0,2,4,6,8,10,12,14,16,17,18];
  const rows=[0,2,3,4,6,7,9,11,12,14,15,17,19,21,22,23,24];
  const segments=n(h.soldier?74:102,2*angles.length-2,2*columns.length-2);
  const intervals=n(h.soldier?65:90,levels.length-1,rows.length-1);
  // A narrow transition between the vermilion borders unfolds into the
  // mouth as the lower mandible rotates, keeping the lip texture attached.
  const latitudes=skin.jaw?Array.from({length:intervals+1},(_,i)=>i/intervals)
    .filter(v=>v<.129||v>.239).concat(Array.from({length:27},(_,i)=>{
      const t=i/13-1;
      return .181+.013*t+.039*t*Math.abs(t);
    })).sort((a,b)=>a-b):null;
  grid(skin,texture?0xffffff:h.complexion,segments,latitudes?latitudes.length-1:intervals,(u,v,j,i)=>{
    const q=(u-.5)*2;
    // Each lower resolution ring preserves the blink line, brow and mouth.
    // High resolution heads get a continuous UV projection.
    const col=j-segments/2;
    const x=h.mid?col:Math.sign(col)*columns[abs(col)],y=h.mid?i:rows[i];
    const a=h.high?q*(1.36+(PI-1.36)*q*q):Math.sign(x)*angles[abs(x)];
    if(samples)v=levels[y];
    else if(latitudes)v=latitudes[i];
    const p=surface(a,v);
    let level=1-.57*pow(min(1,abs(a)*2/PI),3);
    if(id==='P13'||id==='K13')level*=.78;
    const root=max(0,hairlineY(id,a)-v);
    level*=1-.71*bell(root,0,.026);
    if(h.high){
      // Draw the medial brow down, bunch the glabella and lift each
      // cheek toward the eye on a strike. The eyelids move independently.
      const [x,y,z]=p;
      if(skin.jaw){
        const u=abs(x),hinge=smooth((z-.03)/.283);
        const mouth=hinge*smooth((.115-u)/.033)*max(0,1-.61*(u/.115)**2);
        const seam=bell(v,.181,.00142)*mouth;
        const open=(1-smooth((v-.1795)/.003))*mouth;
        const pivot=hinge*(1-smooth((y-.101)/.079));
        const down=.027*pivot+.031*open*(1-pivot);
        skin.jaw.push(x,y-down,z-.258*down-.014*seam);
        level*=1-.864*seam;
      }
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
    // The reference looks up at Karna. Fit the visible nares under the
    // tip rather than projecting them onto the front of the alar wings.
    if(id==='K13')v+=.014*bell(v,.316,.034)*bell(abs(a),.158,.151);
    return [...p,level,max(0,min(1,.5+a/PI)),v];
  },false);
  h.face=skin;
}

function head(id,detail,soldier) {
  const h=atelier(id,detail);
  [,h.brow,,h.complexion,h.hairTone]=characters[id];
  h.group.name=id+' head';
  h.soldier=soldier;
  h.gear=headdresses[id];
  h.surface=headSurface(id);
  h.skin=h.finish('ears',0,.68);
  portrait(h);
  ears(h);
  const look=h.high?eyes(h):null;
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
    if(h.high)wind(h);
  }
  const group=h.bake();
  if(h.high){
    const hair=h.hair?.mesh,skin=h.face.mesh,orbit=h.orbit?.mesh,stress=h.stress;
    const jaw=Boolean(h.face.jaw);
    group.userData.animate=(t,move=0,attack=0,seed=0,cast=0,motion)=>{
      const phase=t+seed*2.417;
      const hit=motion?.hit??0,block=motion?.block??0,dodge=abs(motion?.dodge??0);
      const victory=motion?.victory??0,fall=motion?.fall??0;
      const release=bell(cast,.661,.071);
      const tension=smooth(cast/.37)*(1-smooth((cast-.759)/.241));
      const breath=bell(victory,.586,.144)*smooth(victory/.189);
      const focus=min(1,.88*tension+.5*block+.64*dodge);
      look(t,move,attack,seed,focus,hit,motion?.aim??0,victory,fall);
      if(orbit)orbit.rotation.y=.24*sin(.87*phase)+.15*t;
      const tense=.13+.083*sin(2.36*phase)+.14*move+.76*attack+.74*focus;
      skin.morphTargetInfluences[0]=clamp(tense+.93*hit-.17*breath)*(1-fall);
      if(jaw){
        const rest=(.044+.035*sin(2.46*phase)+.164*move)*(1-focus);
        skin.morphTargetInfluences[1]=clamp(rest+.69*attack+.82*release+.91*hit+.45*breath)*(1-fall)+.19*fall;
      }
      if(stress)stress.x=skin.morphTargetInfluences[0];
      if(hair)hair.morphTargetInfluences[0]=clamp(.27+.24*sin(phase*2.4)+.14*move+
        .27*attack+.084*focus+.47*release+.31*hit+.53*dodge);
    };
  }
  return group;
}

export const heroHead=(id,detail=2)=>head(id,detail,false);
export const soldierHead=(id,detail=2)=>head(id,detail,true);
