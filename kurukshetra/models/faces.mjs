import {sculpt} from './faces-sculpt.mjs';
import { prepareSkin } from './faces-skin-texture.mjs';
import {expressions,performance,beardMotion,smooth,bell,lipDepth} from './faces-expression.mjs';
import {details,articulate,OralMaterial} from './faces-expression-detail.mjs';
import {SkinMaterial,complexionMaterial} from './faces-skin.mjs';
import {cranium,pigmentSource,sitter,planes,nares,outerCanthus,lipLine,headdresses,expression} from './faces-likeness.mjs';
import {atelier,sides,tau} from './faces-atelier.mjs';
import {eyes,eyeAnimation} from './faces-eyes.mjs';
import {regalia} from './faces-regalia.mjs';
import {locks,fibers,crewGroom} from './faces-hair.mjs';
import {wind,hairlineY} from './faces-strands.mjs';
import {angles,levels,swatches} from './faces-swatches.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,min,max,pow}=Math;
const textures=new Map();

// Only Grand Battle uses the whole cast. Keep four downloads ahead of
// the sculptor so terrain, material maps and workers can also make progress.
export function loadBattlePortraits() {
  const portraits = Object.keys(planes).values();
  async function load() {
    for (const id of portraits) await portraitEntry(id)?.loaded;
  }
  return Promise.all(Array.from({ length: 4 }, load));
}

// A portrait can finish downloading after its rig is built. Move the
// upload and mip generation ahead of the first reverse angle in Cinema.
export async function preparePortraits(renderer) {
  await prepareSkin(renderer);
  await Promise.all(Array.from(textures.values(), async ({ texture, loaded }) => {
    if (await loaded) renderer.initTexture(texture);
  }));
}
export const complexion=id=>cranium(id)[3];

// Sample the vermilion, alar rim and bony bridge at their own scales.
// Outside the mouth the same rows fan out over the cheek and mandible.
function parallels(soldier){
  const rows=[0,.0003,.00087,.0017,.0027,.004,.0058,.0083,.0113,.0146,.018,.022];
  function add(y,slices){
    const from=rows.at(-1);
    for(let i=1;i<=slices;i++)rows.push(from+(y-from)*i/slices);
  }
  const start=rows.length-1;
  add(.123,soldier?13:21);
  const lip=[.00033,.00072,.0011,.00151,.0021,.00272,.0034,.00412,.005,.0063,
    .0079,.0099,.0124,.0154,.019,.022,.025,.028,.031,.034,.038,.042,.047,.052];
  for(let i=lip.length-1;i>=0;i--)rows.push(.181-lip[i]);
  rows.push(.181);
  for(const distance of lip)rows.push(.181+distance);
  add(.264,soldier?6:9);
  add(.334,soldier?23:39);
  add(.425,soldier?13:24);
  const end=rows.length-1;
  add(.51,soldier?12:18);
  add(.661,soldier?16:24);
  add(.94,soldier?13:19);
  rows.push(.956,.969,.98,.988,.994,.998,.9996,1);
  return rows.map((v,i)=>{
    const t=(i-start)/(end-start);
    const side=.022+.403*t;
    return [v,(side-v)*smooth(t*5)*smooth((1-t)*5)];
  });
}
const soldierRows=parallels(true),heroRows=parallels(false);
function nostril(width,u,y,asym){
  const dx=u-width*.712-asym*.38;
  const dy=y-.281-.24*dx-asym*.37;
  return (dx/(.005+.241*width))**2+(dy/.0097)**2;
}
function headSurface(id,high) {
  const [,,bridge]=cranium(id);
  const [bone,masseter,width,reach,lip,chin,recess]=planes[sitter(id)];
  const [span,turn,skew,dorsum,drop,,age]=expression(id);
  const arjuna=id==='P13',karna=id==='K13';
  const model=sculpt(sitter(id));
  const duelist=arjuna||karna;
  const smile=id==='P14';
  const bias=Math.tanh(402*skew);
  return (a,y)=>{
    const s=sin(a),side=abs(s),az=abs(a);
    let [x,z]=model(a,y),dy=0;
    const asym=skew*sin(3*a+.38);
    if(duelist){
      // The mandible turns behind the masseter. Carry the corners of
      // the chin out before it starts to narrow under the lower lip.
      const jawCorner=bell(y,.208,.052)*bell(az,1.52,.38);
      x+=s*((karna?.006:.01)*jawCorner
        +(karna?.016:.013)*bell(y,.026,.038)*smooth((1.76-az)/.52));
      z+=.012*jawCorner+.007*bell(y,.054,.047)*bell(abs(x),.079,.042);
    }
    if(high)x-=.018*s*bell(z,.028,.055)*bell(y,.369,.052);
    const edge=smooth((1.55-az)/.48)*smooth((.746-y)/.145)*smooth((y-.011)/.061);
    if(edge){
      const u=abs(x),q=u/span;
      const cheek=bell(y,.362+.201*(u-.156)+asym,.088)*bell(u,.19,.113);
      const valley=bell(y,.238+.23*(u-.167),.079)*bell(u,.216,.061);
      const crease=width+.027+.57*(.296-y)+asym;
      const fold=bell(y,.234,.064)*bell(u,crease,.025+.007*(1-age));
      const pad=bell(y,.074,.053)*bell(x,.56*skew,.119);
      const jawZ=duelist?.002:.24*(chin-.01);
      z+=edge*(.002*bell(y,.055,.039)*bell(u,.064,.079)
        -.0011*bell(y,.125,.019)*bell(u,.012,.094)
        -.0007*bell(x,0,.016)*bell(y,.234,.028));
      if(duelist){
        // Round the maxilla into the cheek. A small offset at the lip
        // corners preserves the diagonal pull of the draw expression.
        const corner=bell(u,.105,.063)*bell(y,.19,.055);
        const under=bell(u,.058,.067)*bell(y,.134,.025);
        const cheekbone=bell(u,.186,.075)*bell(y,.354,.063);
        z+=(karna?.009:.005)*corner+.009*under+.003*cheekbone
          +.0028*bell(y,.084,.035)*bell(u,.054,.052)
          -.0028*bell(y,.327,.027)*bell(u,.001,.064)
          -.0034*bell(y,.415,.074)*bell(u,.001,.044)
          -.0031*bell(y,.293,.084)*bell(u,.19,.071);
        const hinge=bell(y,.191,.076)*bell(az,1.15,.43)*edge;
        x+=s*(karna?.012:.007)*hinge;
        z+=.012*hinge;
      }
      const jowl=.006*age*age;
      x+=s*edge*(jowl*bell(y,.194,.136)+(.086*masseter-.002)*valley);
      dy+=edge*(.001*cheek-.0018*valley);
      z+=edge*(((bone-.03)*.63+asym*.42)*cheek-(recess*.55)*valley
        -(.0018+.006*age)*fold+jawZ*pad+.0034*bell(y,.081,.041)*bell(u,.081,.058)
        -.0011*bell(y,.061,.029)*bell(x,0,.017));
      // Recess the eye seat under the brow. Its animated margins and
      // interpolated pupil must share exactly this patch in every pose.
      const r=(u-.137)/.066;
      const eyeLine=.466+.031*(u-.145);
      const orbit=smooth((1.43-abs(r))/.61)*smooth((.055-abs(y-eyeLine))/.038);
      const lid=bell(u,.147,.071);
      const meridian=(y-eyeLine)/.047;
      const seat=.300-.009*r-.011*r*r+.011*meridian*meridian;
      const browLine=.533-.026*bell(u,.046,.059);
      z+=edge*(orbit*(seat-z)
        -.004*lid*bell(y,eyeLine+.033-abs(u-.147)*.083,.012)
        +.004*lid*bell(y,eyeLine-.036,.021)
        -.007*bell(y,.59,.124)*bell(u,.133,.195)
        +.004*bell(y,browLine,.039)*bell(u,.144,.122)
        -(.002+.004*age)*bell(u,.142,.085)*bell(y,.422-.017*lid,.01));
      if(y>.217&&y<.51&&u<.172){
        // The nostril aperture and its shadow use the same local ellipse.
        const tip=bell(y,.314,.044);
        const axis=x-skew*(.28+.68*bell(y,.321,.051));
        const wing=u-width-(arjuna?.003:.006)-asym*.67;
        const flare=bell(wing,0,.024)*bell(y,.295+asym,.024);
        const septum=bell(axis,0,.016)*bell(y,.275,.018);
        const groove=bell(wing,.018-.126*(y-.293),.0115)*bell(y,.293,.023);
        const aperture=nostril(width,u,y,asym);
        const cavity=Math.exp(-.995*aperture);
        const rim=bell(aperture,1.63,.974);
        const blend=smooth((y-.217)/.025)*smooth((.51-y)/.045);
        const bridgeShape=arjuna?-.001:karna?-.0043:dorsum+.048*(bridge*reach-1);
        z+=blend*(bridgeShape*bell(y,.398,.064)*bell(axis,0,.041)
          +(.002+.027*(reach-1))*tip*bell(axis,.002,.035)
          +.011*flare-.002*groove+.002*septum+.002*rim-.012*cavity
          +.003*bell(wing,.024,.026)*bell(y,.295,.036)
          -.005*bell(axis,0,.02)*bell(y,.299,.017)
          +.005*bell(axis,0,.039)*bell(y,.292,.021)
          -(karna?.010:arjuna?.009:.003)*bell(axis,0,.05)*bell(y,.326,.039)
          +(karna?.004:0)*bell(u,.042,.031)*bell(y,.305,.026));
        dy+=blend*(.007*cavity-.0012*rim-(drop*.71+(karna?-.004:arjuna?.001:.0004))*tip*bell(u,.006,.043));
      }
      if(y<.274){
        const lipEdge=bell(u,span,.016)*bell(y,.179,.019);
        const flesh=bell(y,.192,.041)*bell(q,0,.96);
        z-=edge*(.002*flesh+.001*bell(x,0,.019)*bell(y,.23,.022));
        const seal=y-.181;
        const cupid=.193+(karna?.0055:.0041)*bell(q,.254,.193)-.005*q*q+asym*.21;
        const thickness=(arjuna?.0126:karna?.0151:.0122)+.172*lip;
        const vermilion=(.873+.127*bell(q,.216,.45))*(1-smooth((q-.546)/.503));
        const upper=lip*((karna?.888:.832)*bell(y,cupid,thickness)+.192*bell(y,.186,.0086)*bell(q,0,.231));
        const lower=((arjuna?.0106:.0116)+.41*lip+.002*bell(q,.29,.28))*bell(y,.165+.01*q*q,karna?.019:.0177);
        const rim=bell(y,cupid+.014,.0053);
        z+=vermilion*(upper+lower+.0013*rim-.001*bell(y,.181,.0052))
          -.003*lipEdge-.001*bell(y,.129+.009*q*q,.021)*bell(q,0,.76);
        dy+=bell(y,.181,.041)*(.0014*bell(q,.318,.24)-.001*bell(q,0,.216)
          +turn*bell(q,.955,.431)+skew*sin(18*x));
        if(high){
          const mound=bell(q,.357,.253)*bell(y,.166+.008*q,.011);
          const bow=bell(q,.301,.169)*bell(y,.197,.011);
          const corner=bell(q,1.05,.138)*bell(y,.172-.04*(q-1),.009);
          // The central tubercle interrupts the contact line. The two
          // lower cushions turn in beneath it and taper out at the corners.
          const center=bell(x,1.85*skew,.02);
          const tubercle=center*bell(y,.189,.012);
          const cleft=center*bell(y,.162,.012);
          const lean=sin(17*x)*bias;
          const wing=bell(q,.769,.228)*bell(seal,0,.028);
          const lowerPad=bell(q,.157,.588)*smooth((-seal-.005)/.011)*bell(seal,-.019,.021);
          z+=(.0025+.001*lean)*mound+.0019*bow-.0026*corner
            +.0008*tubercle-.0007*cleft+.0012*lowerPad;
          // One corner rises first. Let the lower pad unfurl below the
          // contact line without pulling on its return to the gum.
          dy+=.00127*bow-.00087*mound-.00073*center*bell(seal,0,.017)
            +(.00273*lean+.00032)*wing-.00134*lowerPad;
          // The contact edge rolls over in front of the incisors and
          // returns to the gum line. The closed seam is inside the
          // fold, so separating the lips never exposes stretched skin.
          const depth=lipDepth(q), t=abs(seal);
          // The contact line runs farther than the deep lining. Ending
          // both at the same rate leaves the corners open on a held breath.
          const inner=(1-smooth((t-.00412)/.00467))*(.84*smooth((.956-q)/.141)+.16*depth);
          const lining=(seal<0?.022:.024)*bell(t,.00159,.00116)*smooth(t/.00103);
          dy+=Math.sign(seal)*lining*depth*depth-seal*.991*inner;
          z-=(.098*bell(t,0,.00208)+.0068*bell(t,.00267,.00181))*depth;
        }
      }
      if(smile&&!high)z-=.036*bell(y,.168,.049)*bell(x,0,.104);
      z+=age*bell(x,0,.199)*(.003*sin(169*y+1.62*cos(12*x))*bell(y,.612,.054)
        -.006*bell(y,.615-.009*cos(11*x),.007));
    }
    // Blend across the underside of the chin. Raising the sides of the
    // first ring as far as the jaw angle leaves a notch at the pole.
    const jawRise=bell(y,.101,.101)*pow(side,2.47)*smooth(y/.081);
    const throat=bell(z,.046,.147)*bell(y,.048,.069)*smooth(y/.031);
    const gonion=(duelist?.036:.026)*bell(az,1.968,.36)*bell(y,.185,.082)*smooth(y/.149);
    const rise=.018*throat+(duelist?.011:.018)*jawRise-gonion;
    if(y<.004){
      // Round the mental eminence into the underside of the jaw. The
      // pole approaches a shared point from every meridian.
      const radius=Math.sqrt(y/.004);
      return [x*radius,y+rise+dy*radius,
        .264+(z-.264)*radius];
    }
    return [x,y+rise+dy,z];
  };
}

// Roll the posterior surface over the helix and turn inward to the
// floor of the concha. Keep the lower pole under the earring's stud.
function pinna(h){
  const {grid,skin,brow,complexion,soldier,id}=h;
  const [,turn,skew,,,,age]=expression(id);
  const back=[[.014,-.038],[.41,-.038],[.694,-.032],[.857,-.024],
    [.951,-.014],[.989,-.005],[1,.002],[.994,.009],[.979,.015]];
  const steps=soldier?19:28;
  for(const side of sides){
    const tilt=.018+skew*side-.31*turn;
    grid(skin,complexion,soldier?38:56,steps+back.length-1,(u,v,j,i)=>{
      const a=side*u*tau;
      const r=i<back.length?back[i][0]:.979*(1-(i-back.length+1)/steps);
      const x=cos(a)*r,y=sin(a)*r;
      const lobe=bell(y,-.742,.239)*bell(x,-.025,.607);
      const root=bell(x,-.65,.336)*bell(y,-.096,.491);
      const join=smooth((-x-.272)/.614)*bell(y,-.074,.641);
      let z,light;
      if(i<back.length){
        z=back[i][1];
        light=.706+.151*r;
      }else{
        const helix=smooth((y+.8)/.57)*(1-.91*root);
        const rim=bell(r,.879+.024*y,.104);
        const scapha=bell(r,.688,.087)*smooth((x+.595)/.562);
        // The antihelix splits around the triangular fossa. Its
        // inferior crus roofs the upper chamber of the concha.
        const stem=bell(x,.438-1.707*(y+.019)**2,.163)*bell(y,-.03,.357);
        const superior=bell(x,.471-.546*y,.156)*bell(y,.404,.222);
        const inferior=bell(y,.344-.242*x,.078)*bell(x,.052,.393);
        const fossa=bell(x,.004,.244)*bell(y,.49-.206*x,.12);
        const crus=bell(y,.073-.196*x,.074)*bell(x,-.421,.382);
        const concha=bell(x,-.077,.426)*bell(y,-.076,.309);
        const canal=bell(x,-.276,.218)*bell(y,-.129,.139);
        const tragus=bell(x,-.498+.174*y,.147)*bell(y,-.184,.152);
        const notch=bell(x,-.252,.128)*bell(y,-.383,.122);
        const antitragus=bell(x,.016,.207)*bell(y,-.399,.117);
        const curl=.0182*rim-.0092*scapha;
        const folds=.016*stem+.016*superior+.015*inferior-.006*fossa+.014*crus;
        const relief=.034*tragus+.019*antitragus-.011*notch-.017*canal-.009*concha;
        const height=.011+helix*curl+folds+relief+(.018+.005*age)*lobe+.006*root;
        z=.015+(height-.015)*smooth((.979-r)/.065);
        light=.856+.125*rim-.32*scapha*helix-.177*fossa-.213*notch
          -.341*concha-.295*canal-.14*root+.12*lobe+.105*tragus;
      }
      // Fixed studs sit on the lower lobe. Keep the occlusion on the
      // lobe while the heavier, suspended earring swings below it.
      if(!soldier&&(id==='P13'||id==='K13'))
        light*=1-.59*bell(y,-.803,.244)*bell(x,-.047,.442);
      const flare=(.068+age*.007)*x*(1+.114*y-.144*bell(y,-.569,.223)
        +(.057+turn)*bell(y,.391+side*skew,.128)*smooth(x/.82));
      const rise=.108*y+.004*bell(x,.29,.429)*bell(y,.746,.406)
        -.014*age*lobe-.006*bell(x,-.568,.224)*bell(y,-.428,.119);
      return [side*(.304*brow+.03+tilt*y+.561*flare+.828*z-.023*join),
        .38+rise+side*skew*.414,.012-.013*y-.828*flare+.561*z,
        max(.041,.838*light),u,v,1,.969,.962];
    });
  }
}
function ears(h) {
  if(h.high)return pinna(h);
  const {grid,skin,brow,complexion}=h;
  const rings=[[.06,-.051,.47],[.98,-.019,.63],[.86,.026,.87],[.04,.006,.3]];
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
function portraitEntry(painting) {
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
  return textures.get(painting);
}
export const portraitTexture = painting => portraitEntry(painting)?.texture;

function portrait(h) {
  const {id,n,grid,surface,finish}=h;
  const source=pigmentSource(id),painting=sitter(id);
  const [naris,height,scale=.824]=nares[source];
  const canthus=h.high&&outerCanthus[painting];
  const [center,wing,corner]=lipLine[painting];
  // Fit the painted eye under the animated lid. Both surfaces meet at
  // the lower fold, where they must sample the same portrait coordinates.
  h.eyeAngle=(a,v)=>{
    if(!canthus||v<=.398||v>=.541)return a;
    const side=abs(a);
    const orbit=smooth((side-.261)/.294)*(1-smooth((side-.555)/.959))
      *smooth((v-.398)/.056)*(1-smooth((v-.49)/.051));
    return a+Math.sign(a)*(canthus-.546)*orbit;
  };
  const [span,,skew]=expression(id);
  const width=planes[painting][2];
  const opening=width*.708/(.283*h.brow);
  const texture=portraitTexture(painting);
  h.portrait=texture;
  const skin=finish('portrait',0,.64,texture,h.high&&texture?SkinMaterial:undefined);
  skin.material.userData.portrait=true;
  if(texture&&h.high) {
    skin.material.userData.baseTone=h.complexion;
    h.stress=complexionMaterial(skin.material,id);
  }
  const shape=expressions(h,skin);
  const mouth=h.mid?articulate(h,skin):null;
  const samples=h.high?null:atob(swatches[painting]),tint=new T.Color();
  if(samples)skin.batchColor=[];
  const columns=[0,2,4,6,8,10,12,14,16,17,18];
  const rows=[0,2,3,4,6,7,9,11,12,14,15,17,19,21,22,23,24];
  const segments=n(h.soldier?126:196,2*angles.length-2,2*columns.length-2);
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
    // A finer pitch at the central face preserves narrow features without
    // spending the same number of vertices under the hair and helmet.
    const a=h.high?q*(.807+q*q*(1.313+(PI-2.12)*q*q)):Math.sign(x)*angles[abs(x)];
    if(samples)v=medium&&y===4?.181+(i-5)*.00133:levels[y];
    else if(latitudes)v=latitudes[i][0]+latitudes[i][1]*smooth((abs(a)-.616)/.682);
    const p=surface(a,v);
    let level=1-.57*pow(min(1,abs(a)*2/PI),3);
    if(id==='P13'||id==='K13')level*=.78;
    const root=max(0,hairlineY(id,a)-v);
    level*=1-.71*bell(root,0,.026);
    if(shape)level*=shape(p,v,abs(a)<PI*.5);
    if(mouth&&v<.414)level*=mouth(p,v,abs(a)<PI*.5);
    if(h.high&&abs(a)<.47&&v>.245&&v<.319){
      // The sill shades the nasal vestibule even looking up at the face.
      // Use the same ellipse as the hollow, before atlas registration.
      const cavity=nostril(width,abs(p[0]),v,skew*sin(3*a+.38));
      level*=.118+.882*smooth((cavity-.326)/1.443);
    }
    if(samples) {
      const k=((2*angles.length-1)*y+angles.length-1+x)*3;
      tint.setRGB(samples.charCodeAt(k)/255,samples.charCodeAt(k+1)/255,samples.charCodeAt(k+2)/255);
      tint.convertSRGBToLinear().multiplyScalar(level);
      skin.batchColor.push(tint.r,tint.g,tint.b);
    }
    const border=.027-.012*min(1,(p[0]/span)**2);
    const lip=abs(a)<.74?smooth((span-abs(p[0]))/.033)*bell(v,.179,border):0;
    const nose=smooth((v-.232)/.039)*(1-smooth((v-.29)/.123))*bell(abs(a),.121,.264);
    const basal=(v-.281)*bell(v,.281,.022);
    let corrected=h.eyeAngle(a,v)+Math.sign(a)*(naris-opening)*smooth(abs(a)/opening)*nose;
    if(canthus)level*=1-.159*bell(abs(a),.637,.22)*bell(v,.469,.034);
    if(h.high&&painting==='P13'){
      const crease=bell(abs(a),.469,.159)*bell(v,.484,.023);
      v+=.014*crease;
      level*=1-.19*crease;
    }
    // Keep the center of the septum clear of the painted nostril edge.
    const bridge=bell(a,0,.076)*bell(v,.281,.023);
    const septum=scale>.8?.013*bridge:0;
    v+=nose*(height-.281+scale*basal+septum);
    // These portraits have very little space between the painted
    // nostrils. Widen the septum while preserving the lower rim.
    if(painting==='K02'||painting==='K13')
      corrected*=1-(painting==='K02'?.85:.28)*bell(a,0,.103)*bell(v,.298,.042);
    if(h.high&&(painting==='P13'||painting==='K13')){
      const solar=painting==='K13';
      // The near brow bends along the supraorbital arch. The inner
      // edge and tail sit at different heights even in a neutral pose.
      const root=bell(abs(a),.18,.18),tail=bell(abs(a),.748,.204);
      v+=(.006*tail-.008*root+.0024*sin(4*a))*bell(v,.526,.031);
      if(solar){
        const ala=bell(v,.28,.022);
        corrected+=Math.sign(a)*.014*ala*bell(abs(a),.176,.094);
        v+=.006*ala;
      }
    }
    const shadow=1+lip*(.21*bell(v,.194,.013)-.186*bell(v,.169,.011));
    if(h.high&&v<.277&&abs(a)<.728){
      // Bury the painted line inside the physical seal. Otherwise it
      // stays visible as a second mouth just above the mobile lip.
      const t=abs(a);
      const line=center+(wing-center)*smooth(t/.16)+(corner-wing)*smooth((t-.207)/.177);
      v+=(line-.181)*(1-smooth((t-.281)/.34))*bell(v,.181,.045);
    }
    // The portrait only covers the front hemisphere. Carry the outer
    // cheek pigment under the ear instead of stretching its final column
    // into streaks around the back of a shaven head.
    let azimuth=corrected/PI;
    if(h.high&&abs(azimuth)>.484&&v<.487){
      const arc=abs(azimuth)-.484;
      const flank=smooth((.487-v)/.152);
      const temple=.484-abs(.104*sin(arc*10.42));
      azimuth=Math.sign(a)*(min(.5,abs(azimuth))*(1-flank)+temple*flank);
      v+=.012*sin(arc*27)*flank*smooth(arc/.111)*smooth(v/.048);
    }
    return [...p,level*shadow,max(0,min(1,.5+azimuth)),v,1+.024*lip,1-.142*lip,1-.087*lip];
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
    h.features=h.finish('details',0,.74,null,OralMaterial);
  }
  portrait(h);
  ears(h);
  if(h.high){
    eyes(h);
    details(h);
  }
  // Crew cuts fit under the helmet liner. Champions wear their own regalia.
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
  // Fractional strand edges must blend over the sky drawn at order 100.
  if(h.high)h.hair.mesh.renderOrder=101;
  if(h.mid)group.userData.animate=performance(h,h.high?eyeAnimation(h):null);
  return group;
}

export const heroHead=(id,detail=2)=>head(id,detail,false);
export const soldierHead=(id,detail=2)=>head(id,detail,true);
