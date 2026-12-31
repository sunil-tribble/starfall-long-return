import {profile} from './faces-template.mjs';
import { prepareSkin } from './faces-skin-texture.mjs';
import {expressions,performance,beardMotion,smooth,bell,lipDepth} from './faces-expression.mjs';
import {details,articulate} from './faces-expression-detail.mjs';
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
// A portrait can finish downloading after its rig is built. Move the
// upload and mip generation ahead of the first reverse angle in Cinema.
export async function preparePortraits(renderer) {
  await prepareSkin(renderer);
  await Promise.all(Array.from(textures.values(), async ({ texture, loaded }) => {
    if (await loaded) renderer.initTexture(texture);
  }));
}
export const complexion=id=>cranium(id)[3];

// Section dimensions in units of chin-to-cranium height. Negative Z is
// the occiput. The angle of the jaw rises toward the mastoid.
const skull=[
  [0,.001,.262,.26],[.004,.042,.302,.196],[.013,.084,.323,.111],[.029,.119,.336,.039],
  [.056,.156,.346,-.012],[.083,.188,.347,-.058],[.109,.208,.346,-.093],
  [.161,.231,.352,-.152],[.218,.248,.357,-.216],
  [.292,.27,.35,-.283],[.365,.304,.344,-.357],[.43,.316,.337,-.409],
  [.479,.312,.335,-.437],[.53,.313,.345,-.454],[.598,.318,.341,-.452],
  [.668,.316,.333,-.436],[.744,.312,.313,-.404],[.806,.297,.276,-.366],
  [.88,.25,.211,-.315],[.94,.183,.135,-.242],[.98,.107,.044,-.163],
  [.994,.059,-.001,-.115],[.998,.034,-.025,-.092],[.9996,.015,-.043,-.074],[1,.0001,-.0584,-.0586],
];
const nose=[
  [0,0],[.242,0],[.26,.01],[.277,.024],[.295,.064],[.313,.085],
  [.325,.086],[.352,.077],[.39,.062],[.431,.045],[.469,.03],[.512,.016],[.558,0],[1,0],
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
// Catmull-Rom interpolation gives the cheek a continuous normal between
// template rows. A bilinear grid leaves terraces under a grazing light.
function curve(a,b,c,d,t){
  return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*(b-c)+d-a)));
}
function depthRow(i,t){
  return curve(profile[i],profile[i+1],profile[i+2],profile[i+3],t);
}
function conform(x,y,z,front){
  const u=abs(x);
  if(y<=.025||y>=.684||u>=.287||front<=.398)return z;
  const a=u*100,b=y/.015,i=Math.floor(a),j=Math.floor(b);
  const p=j*33+i,t=a-i;
  const mm=curve(depthRow(p-33,t),depthRow(p,t),depthRow(p+33,t),depthRow(p+66,t),b-j)/12;
  // Align the nasal root and keep each sitter's existing lip seal,
  // orbit and nostril. Those edges carry the teeth and animated lids.
  const edge=smooth((front-.398)/.31)*smooth((.287-u)/.066)
    *smooth((y-.025)/.078)*smooth((.684-y)/.154);
  const lips=1-smooth((.174-u)/.061)*smooth((.088-abs(y-.181))/.051);
  const sockets=1-smooth((.135-abs(u-.145))/.052)*smooth((.092-abs(y-.464))/.048);
  const nose=1-smooth((.117-u)/.055)*smooth((.063-abs(y-.284))/.039);
  const delta=.264+mm/232-z;
  return z+.56*edge*lips*sockets*nose*.044*Math.tanh(delta/.044);
}

function headSurface(id,high) {
  const [jaw,brow,bridge]=cranium(id);
  const [bone,masseter,width,reach,lip,chin,recess]=planes[sitter(id)];
  const [span,turn,skew,dorsum,drop,,age]=expression(id);
  const length=bridge*reach;
  const arjuna=id==='P13',karna=id==='K13';
  const advance=karna?.016:arjuna?.014:.006;
  const angle=arjuna?.012:karna?.014:.006;
  const vault=karna?.025:arjuna?.023:.022;
  const smile=id==='P14';
  // The soft cheek bridges a narrower jaw to the zygoma. Scaling all
  // of it with the bone creates a hollow just below the cheekbone.
  const jowl=.19*max(0,brow-jaw)+.006*age*age;
  return (a,y)=>{
    if(high&&y===0)return [0,0,.261];
    const f=cos(a),s=sin(a);
    const sample=high?max(y,.004):y;
    const rx=(!high&&y===0?.053:section(skull,sample,1))*(brow+(jaw-brow)*bell(y,.12,.21));
    let x=rx*s,dy=0;
    const front=section(skull,sample,2),back=section(skull,sample,3);
    // Ease the temple into the round parietal dome above the brow.
    const curve=f+.117*f*(1-f*f)*(1-smooth((y-.651)/.202))*smooth((f+.5)/.76);
    let z=(front+back)*.5+(front-back)*.5*curve;
    // The jaw winds around the ramus, leaving a soft corner below
    // the lobe. Continue the masseter past the silhouette to avoid a
    // seam between the anterior and posterior halves of the head.
    const side=abs(s),jawline=bell(y,.15,.101)*bell(side,.938,.191);
    const ramus=bell(z,.028,.124)*bell(y,.172,.093);
    const asym=skew*sin(3*a+.38);
    x+=s*masseter*(.147*jawline+.186*ramus)*smooth((f+.617)/.861)
      +(arjuna?.008:karna?.012:.009)*s*bell(side,.923,.182)*(bell(y,.377,.077)-.61*bell(y,.531,.091))*smooth((f+.41)/.791);
    x+=(.0014+asym+jowl)*bell(y,.194,.136)*s;
    // Seat the conchal bowl in the temporal bone. A flush cranium
    // projects through the floor of the ear canal on broader faces.
    if(high)x-=.021*s*bell(z,.028,.055)*bell(y,.369,.052);
    const round=bell(y,.067,.074)*bell(side,.875,.214);
    z+=.005*round+.002*ramus;
    if(high&&y<.418){
      // Wrap the masseter around the angle of the jaw and carry its
      // insertion across the edge of the cheek, behind the buccal pad.
      const tendon=bell(z,.128+.32*(y-.182),.058)*bell(y,.183,.095);
      x+=s*(.002+.5*asym)*tendon;
      dy+=.005*ramus-.002*tendon;
    }
    if(f>0&&y<.8) {
      const base=z;
      const u=abs(x),d=abs(u-.147);
      const eyeLine=.466+.031*(u-.145);
      const cheek=bell(y,.367+.19*(u-.192)+asym,.079)*bell(u,.198,.113);
      const pad=bell(y,.295+.317*(u-.134),.087)*bell(u,.132,.069);
      const lid=bell(u,.147,.071);
      const browLine=.53-.026*bell(u,.046,.059);
      const ala=bell(u,width+.0014,.027)*bell(y,.295+asym,.025);
      const tip=bell(y,.314,.048);
      const noseWidth=.044+.323*width*tip+.011*bell(y,.458,.061);
      const flared=bell(y,.289,.036)*bell(u,width+.024,.013);
      const crease=width+.019+.534*(.285-y)+.009*sin((y-.168)*28)+asym;
      const fold=bell(y,.255,.053)*bell(u,crease,.022+.005*(1-age));
      const eyeSocket=bell(u,.143,.078);
      // The cornea and both lids sample this same surface. Turn the
      // socket toward the gaze axis, moving the inner corner back and
      // supporting the lateral canthus over the zygomatic rim.
      const r=(u-.137)/.066;
      const orbit=smooth((1.88-abs(r))/.98)*bell(y,eyeLine,.05);
      const lipEdge=bell(u,span,.016)*bell(y,.179,.019);
      z+=(arjuna?.47:karna?.61:.565)*bone*cheek-(.249+.22*age)*recess*bell(u,.229,.082)*bell(y,.251,.088)
        +(.006-.003*age)*pad+.003*jawline+.63*asym*cheek
        -.007*bell(u,.274,.043)*bell(y,.49,.076)
        +.002*bell(y,.533,.052)*bell(u,.041,.037)
        +.005*bell(u,.245,.05)*bell(y,.407,.039)
        +vault*bell(y,browLine,.041)*bell(u,.144,.115)
        -.039*bell(y,.465,.054)*bell(u,.137,.097)
        +orbit*(.005+.027*r-.004*r*r)
        +.017*lid*bell(y,eyeLine,.032)-.006*lid*bell(y,eyeLine+.033-d*.083,.011)
        +.0065*lid*bell(y,eyeLine-.036,.023)
        +(length+(1-length)*.53*tip)*section(nose,y,1)*bell(x,.21*skew*tip,noseWidth)
        +dorsum*bell(y,.391,.045)*bell(u,0,.039)
        +.031*ala-.0057*flared+.004*bell(y,.306,.027)*bell(x,.002,.035)
        -.011*bell(u,width*.706,.016)*bell(y,.281+.156*(u-width*.71),.009)
        +.008*bell(y,.273,.02)*bell(u,0,.021)
        -.0045*bell(y,.326,.035)*bell(u,width+.022,.019)
        -(.0011+.0041*age)*fold+.004*bell(y,.269,.021)*bell(u,.052,.026)
        +(.0015+.004*age)*bell(y,.254,.068)*bell(u,crease+.034,.044)
        +.0027*bell(u,.018+.181*(.236-y)+asym*.54,.015)*bell(y,.232,.028)
        -.0019*bell(x,.35*asym,.017)*bell(y,.229,.023)
        +.008*bell(u,.038,.073)*bell(y,.203,.056);
      dy-=(drop*.71+(karna?-.004:.001))*tip*bell(u,.006,.043)+.001*ala;
      const q=u/span;
      if(high&&y<.424){
        // The cheek has two planes. The malar fat pad sits forward of
        // the cheekbone, above the oblique hollow left by the masseter.
        const blend=1-smooth((y-.363)/.061);
        const ridge=y-.313-.471*(u-.131)-asym;
        const malar=bell(ridge,0,.054)*bell(u,.174,.098);
        const hollow=bell(ridge,-.079,.052)*bell(u,.219,.054);
        z+=blend*((.002+.078*bone)*malar-(.001+.125*recess)*hollow
          -(.0018+.002*age)*bell(u,.113,.046)*bell(ridge,.051,.014)
          +.0022*bell(u,.176,.071)*bell(y,.209,.072));
        if(y>.218&&u<.162){
          // Paired domes turn down into the columella. The alar groove
          // runs around the outer wing and curls under the nostril sill.
          const axis=x-skew*(.28+.68*bell(y,.321,.051));
          const alaX=u-width-.006-asym*.67;
          const alar=bell(alaX,0,.024)*bell(y,.296+asym,.019);
          const nasal=bell(y,.32,.023);
          const cartilage=bell(abs(axis),.018,.016)*nasal;
          const septum=bell(axis,0,.015)*bell(y,.273,.021);
          const groove=bell(alaX,.018-.126*(y-.293),.0085)*bell(y,.293,.023);
          const arch=bell(alaX,.004,.021)*bell(y,.323-.218*alaX,.009);
          const aperture=nostril(width,u,y,asym);
          const cavity=Math.exp(-.995*aperture);
          const rim=bell(aperture,1.63,.974);
          const dorsumWidth=.033+.25*width;
          const boneEdge=bell(abs(axis),dorsumWidth,.012)*bell(y,.376,.032);
          const start=smooth((y-.218)/.021)*blend;
          z+=start*(.0042*cartilage-.0007*nasal*bell(axis,0,.008)
            -.001*bell(y,.348,.014)*bell(axis,0,.029)
            +.0022*boneEdge+.002*bell(y,.39,.021)*bell(axis,0,.026)
            +.0082*alar-.0038*groove-.0031*arch+.0057*septum
            +.0018*rim-.0079*cavity);
          dy+=start*(.0063*cavity-.0011*rim-.0031*alar-.0031*septum+.0017*cartilage);
        }
      }
      // Bring the whole dental arch forward with the lip rolls. The
      // scan carries the support under the philtrum but has no mouth
      // interior, so keep the depth of the seal relative to this arch.
      if(y<.275){
        const arch=smooth((.186-u)/.151)*smooth((.275-y)/.032);
        z+=arch*(.0105*smooth((y-.02)/.051)+.005*smooth((y-.085)/.049)
          +.004*smooth((y-.19)/.049));
      }
      if(y<.305&&q<1.8){
        // The upper lip rolls into a central tubercle and two wings.
        // The lower lip has two pads separated by a shallow furrow.
        const seal=y-.181;
        const cupid=.193+.003*bell(q,.254,.193)-.0046*q*q+asym*.21;
        const thickness=.0122+.172*lip;
        const vermilion=(.873+.127*bell(q,.216,.45))*(1-smooth((q-.546)/.503));
        const upper=lip*(.856*bell(y,cupid,thickness)+.192*bell(y,.186,.0086)*bell(q,0,.231));
        const lower=(.011+.41*lip+.002*bell(q,.29,.28))*bell(y,.165+.01*q*q,.0177);
        const rim=bell(y,cupid+.014,.0053);
        z+=vermilion*(upper+lower+.0013*rim-.0034*bell(y,.181,.0052))
          -.0029*lipEdge-.005*bell(y,.129+.009*q*q,.021)*bell(q,0,.76);
        dy+=bell(y,.181,.041)*(.0014*bell(q,.318,.24)-.001*bell(q,0,.216)
          +turn*bell(q,.955,.431)+skew*sin(18*x));
        if(high){
          const mound=bell(q,.418,.269)*bell(y,.166+.008*q,.011);
          const bow=bell(q,.301,.169)*bell(y,.197,.011);
          const corner=bell(q,1.05,.138)*bell(y,.172-.04*(q-1),.009);
          z+=.0014*mound+.0013*bow-.0016*corner;
          dy+=.0012*bow-.0008*mound;
          // The contact edge rolls over in front of the incisors and
          // returns to the gum line. The closed seam is inside the
          // fold, so separating the lips never exposes stretched skin.
          const depth=lipDepth(q), t=abs(seal);
          const inner=(1-smooth((t-.00412)/.00467))*depth;
          const lining=(seal<0?.022:.024)*bell(t,.00159,.00116)*smooth(t/.00103);
          dy+=Math.sign(seal)*lining*depth*depth-seal*.991*inner;
          z-=(.098*bell(t,0,.00208)+.0068*bell(t,.00267,.00181))*depth;
        }
      }
      if(smile&&!high)z-=.036*bell(y,.168,.049)*bell(x,0,.104);
      // Chin pad and oblique fold below the lower eyelid.
      z+=(.008+.61*chin)*bell(y,.069,.046)*bell(x,.56*skew,.117)
        -.0011*bell(y,.061,.029)*bell(x,0,.017)
        -(.0011+.003*age)*bell(y,.121,.051)*bell(u,span+.044*(.176-y),.041)
        -(.002+.004*age)*eyeSocket*bell(y,.421-.016*bell(u,.14,.066),.011);
      if(high&&y<.226){
        const mentalis=bell(u,.041+skew*sin(a),.042)*bell(y,.081,.039);
        const jawPad=bell(u,.106,.056)*bell(y,.072,.049);
        z+=.0023*mentalis+.0034*jawPad;
        dy-=.0017*jawPad+.0014*mentalis;
      }
      z=base+(z-base)*smooth(f/.381);
      z+=age*bell(x,0,.199)*(.003*sin(169*y+1.62*cos(12*x))*bell(y,.612,.054)
        -.006*bell(y,.615-.009*cos(11*x),.007));
    }
    z=conform(x,y,z,f);
    // Fit the symphysis after registration. The scan supplies common
    // tissue depths, but has a single chin and jaw angle for all sitters.
    if(y<.29){
      const corner=bell(z,.025,.112)*bell(y,.12,.079)*smooth(y/.074);
      x+=s*angle*(.51*corner+.42*bell(z,.258,.12)*bell(y,.087,.064));
      dy-=(karna?.018:angle)*corner;
      const pad=bell(y,.068,.067)*smooth(y/.031)*smooth((.151-y)/.041);
      z+=pad*smooth(f/.49)*(advance*bell(x,0,karna?.159:.127)
        +.011*bell(abs(x),.081,.046));
      if(arjuna||karna){
        const mouth=bell(y,.187,.056)*bell(x,0,.127)*smooth(f/.61);
        z-=(arjuna?.005:.004)*mouth;
        dy+=.005*mouth;
      }
    }
    if(f>.6&&y>.242&&y<.5){
      // The paired domes project past the wings. Keep the alar sill
      // behind the tip even as the nostril flares under tension.
      z-=.016*bell(abs(x),width,.026)*bell(y,.303,.024);
      z+=.009*bell(abs(x),width+.009,.019)*bell(y,.286,.023);
      if(arjuna||karna){
        // Wrap the cartilage around the tip. Leave the floor of the
        // nostril and the inner eye corners in their registered positions.
        const tip=bell(y,.319,.033)*smooth((f-.6)/.27);
        z+=tip*(arjuna?.008:.005)*bell(abs(x),.033,.024);
        x+=tip*(arjuna?.006:.003)*Math.tanh(x*55)*bell(abs(x),.044,.021);
      }
      const root=bell(x,0,.042)*smooth((f-.6)/.24);
      z+=root*((arjuna?.002:karna?-.007:0)*bell(y,.392,.045)
         -(karna?.001:arjuna?.002:0)*bell(y,.322,.03)
         +.004*bell(y,.292,.016));
    }
    // Blend across the underside of the chin. Raising the sides of the
    // first ring as far as the jaw angle leaves a notch at the pole.
    const jawRise=bell(y,.101,.101)*pow(side,2.47)*smooth(y/.081);
    const throat=bell(z,.046,.147)*bell(y,.048,.069)*smooth(y/.031);
    const rise=.016*(jawRise+throat);
    if(high){
      // Round the mental eminence into the underside of the jaw. The
      // pole approaches a shared point from every meridian.
      const radius=Math.sqrt(min(1,y/.004));
      return [x*radius,y+rise+dy*radius,
        .261+(z-.261)*radius];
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
  // Fractional strand edges must blend over the sky drawn at order 100.
  if(h.high)h.hair.mesh.renderOrder=101;
  if(h.mid)group.userData.animate=performance(h,h.high?eyeAnimation(h):null);
  return group;
}

export const heroHead=(id,detail=2)=>head(id,detail,false);
export const soldierHead=(id,detail=2)=>head(id,detail,true);
