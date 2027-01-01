import {expression} from './faces-likeness.mjs';
import {sides,tau} from './faces-atelier.mjs';
import {smooth,bell,lipDepth,shoots} from './faces-expression.mjs';
import {mandible} from './faces-mandible.mjs';

const {sin,cos,abs,sign,max}=Math;

// Complete the shared expression targets at construction time. In
// particular the underside of the chin can wrap behind the ear plane.
export function articulate(h,skin){
  const [span,,skew,,,angle,age]=expression(h.id);
  const {morph,jaw,wince,lift}=skin;
  const solar=h.id==='K13',focused=h.id==='P13',archer=shoots(h.id);
  const bhima=h.id==='P14',king=h.id==='K14';
  const duelist=solar||focused;
  const support=archer?(solar?.284:focused?.275:.264):bhima?.039:.124;
  const cheekBias=solar?1:focused?-1:-skew*138;
  const brace=duelist?.39:.25;
  return ([x,y,z],v,front)=>{
    const k=jaw.length-3;
    // The contracting masseter runs over the angle of the mandible,
    // including the side of the head behind the portrait boundary.
    if(abs(x)>.15){
      const ramus=bell(y,.161,.084)*bell(z,.077+.39*(y-.161),.084);
      const tendon=bell(y,.208,.088)*bell(z,.179+.38*(y-.208),.029);
      const edge=sign(x)*smooth((abs(x)-.15)/.081);
      morph[k]+=edge*(.009*ramus+(archer?.0014:.0026)*tendon);
      jaw[k]-=edge*.0047*ramus;
    }
    if(z<=.018)return 1;
    if(!front){
      [,jaw[k+1],jaw[k+2]]=mandible(x,y,z,h.high?angle:angle*.771,
        smooth((z-.018)/.205)*smooth((.183-y)/.073));
      return 1;
    }
    const u=abs(x),q=u/span,side=sign(x)*smooth(q/.34);
    const lower=smooth((.1828-v)/.0036);
    // A contracting orbicularis cushions the lip against the lower
    // incisors. Scale the support with the actual mandibular excursion,
    // keeping the return to the gum clear of the incisal edge.
    const seal=(h.high?lipDepth(q):smooth((1-q)/.45))*
      (h.high?smooth((abs(v-.181)-.0016)/.0018):.664);
    // The mouth opens first at the midline. Carry the lateral thirds
    // with the upper lip until the lining turns into the cheek.
    const close=seal*bell(v,.181,.037)*support*angle*(1+brace*q*q);
    // As the jaw drops, let the central lip roll up over the incisors.
    // The compensation fades toward the sides with the lip seal.
    jaw[k+1]+=close*(lower-(archer?.103:.224));
    jaw[k+2]+=.137*close*(lower-.29);
    if(!h.high)return 1;
    const lip=bell(q,0,.84)*bell(v,.181,.031);
    const pad=bell(q,0,.74)*bell(y,.092,.038)*smooth(v/.028);
    const corner=bell(q,.91,.318)*bell(v,.181,.036);
    const bow=bell(q,.32,.238)*bell(v,.181,.037);
    const press=sign(v-.181)*max(0,abs(v-.181)-.005);
    // Shorten along the whole vermilion. Pulling each side toward
    // the midline by a fixed distance pinches the central tubercle.
    morph[k]-=.034*x*(lip+.56*corner);
    morph[k+1]+=.0027*pad-.128*press*lip+.0014*bow+((solar?-.0017:.0008)*side-.002)*corner;
    morph[k+2]+=(solar?.0034:.0023)*pad-.0016*lip-.0017*corner;
    jaw[k]-=.041*x*lip;
    jaw[k+1]-=.0027*corner;
    jaw[k+2]+=.0034*lip;
    // At impact the archers lift both lip rolls together before the
    // jaw gives way. Separating them here would cause an early gasp.
    const part=duelist?.0056+.001*side-.005*lower:.003+.002*side-.0095*lower;
    wince[k+1]+=seal*bell(v,.181,.029)*part*(1-.67*q*q)
      +.0025*bow-(.004-.002*side)*corner;
    lift[k+1]+=(.002-.0012*side)*corner;
    // Keep the dark recess on the lining. The exposed rolls retain
    // reflected light as the archers breathe through a narrow opening.
    const shadow=1-.106*corner-.059*bell(y,.134,.018)*bell(q,0,.681)
      -(duelist?.243:.39)*lip*bell(v,.181,.0057);
    // Opening the jaw lengthens the lower cheek and draws in the
    // buccal pad. Keep the skin fixed where it meets the lower lid.
    const buccal=bell(u,.17+.42*(y-.251),.055)*bell(y,.241,.078)*smooth((.414-v)/.067);
    jaw[k+1]-=.009*buccal;
    jaw[k+2]-=.006*buccal;
    if(archer){
      // The draw stretches Arjuna's lip flat against the teeth. Karna
      // pushes his chin forward and gathers one corner into the cheek.
      const bias=side*cheekBias;
      const cheek=bell(u,.15+.4*(y-.29),.057)*bell(y,.283,.087)*smooth((.414-v)/.067);
      const fold=bell(u,.087+.44*(.284-y),.016)*bell(y,.247,.058);
      const rim=bell(q,0,1.16)*bell(v,.181,.047);
      const wing=bell(q,.436,.337)*bell(v,.202,.032);
      const stretch=bell(q,.86,.694)*bell(v,.191,.055);
      const pull=.93+.29*bias;
      // The zygomatic pad compresses against the cheekbone. Its inner
      // edge rolls over a narrow fold while the outer cheek draws in.
      const malar=duelist?.78*cheek+.21*bell(u,.126+.74*(y-.268),.055)*bell(y,.309,.074):cheek;
      const crease=duelist?.94*fold-.49*bell(u,.107+.44*(.284-y),.024)*bell(y,.263,.053):fold;
      morph[k]+=(focused?.088:solar?.009:.052)*x*stretch;
      morph[k+1]+=pull*(.012*malar+.0014*wing)+.0024*smooth((.177-v)/.014)*lip
        +(solar?.0004+.005*bias:focused?-.0022-.0049*bias:-.0045-.0026*bias)*corner+.003*pad;
      morph[k+2]+=pull*(.006*malar-.0035*crease)-.004*buccal
        +(solar?.001:-.0034)*lip+(solar?.008:.003)*pad;
      // The lip uncurls and the cheek bunches before the jaw yields.
      // The alar attachment and the outer lip lift as one oblique band.
      const band=bell(u,.063+.26*(.289-v),.041)*bell(v,.241,.067);
      wince[k+1]+=pull*(.011*malar+.006*band+.003*wing)
        +((solar?-.0007:.004)*bias-.002)*corner+(duelist?.001*rim:.005*rim*(1-lower)-.002*wing*lower);
      wince[k+2]+=pull*(.007*malar-.004*crease+.003*band)+.003*wing;
      jaw[k+1]-=(duelist?.0008:.005)*corner;
      jaw[k+2]+=(solar?.006:.002)*rim;
      lift[k+1]+=(.003-.003*bias)*corner-.003*cheek;
      lift[k+2]+=.003*rim;
      if(duelist){
        // The cheek bunches obliquely on impact, then draws inward
        // from the jaw angle as the chin drops away from the cheekbone.
        const sling=bell(u,.143+.59*(y-.249),.042)*bell(y,.249,.061);
        const hollow=bell(u,.176+.32*(y-.224),.052)*bell(y,.224,.069);
        wince[k]+=side*.0048*sling;
        wince[k+1]+=.0057*sling;
        wince[k+2]+=.0051*sling-.0023*crease;
        jaw[k]-=side*.0053*hollow;
        jaw[k+1]-=.0061*hollow;
        jaw[k+2]-=.0037*hollow;
        // The lip rolls over the teeth on the drawing side. Carry the
        // closed seam with it, indenting the cheek just past the corner.
        const edge=bell(q,.61,.29)*bell(v,.181,.028);
        const dimple=bell(q,1.021,.177)*bell(v,.175-.052*(q-1),.017);
        const roll=(.68+.32*bias)*edge;
        morph[k+1]+=(solar?.0024:-.0027)*roll+.0041*pad;
        morph[k+2]-=.0038*roll+(.0027+.0014*bias)*dimple;
        // Let the air escape off center. The top of the lower lip rolls
        // out while the upper lifts, without pulling the corners open.
        const breath=seal*bell(v,.181,.024)*bell(q,.18,.424)*(1+.31*bias);
        lift[k+1]+=(solar?.0028:.0038)*breath*(.34-lower)-.0028*pad;
        lift[k+2]+=.0043*breath*lower-.003*edge;
        jaw[k+1]+=.0026*bias*edge-.003*roll*lower*seal;
        jaw[k+2]+=.0062*lower*lip*seal-.003*roll;
      }
      return shadow;
    }
    const dimple=bell(q,.972,.3)*bell(v,.174,.034);
    const cheek=bell(q,1.29,.339)*bell(v,.236,.072);
    const wing=bell(q,.483,.348)*bell(v,.198,.029);
    const rim=bell(q,0,.798)*bell(v,.181,.042)*smooth((1.031-q)/.33);
    const sideLift=.79+skew*37*side;
    const flare=bell(abs(x),.063,.029)*bell(y,.305,.029);
    const fold=bell(q,1.056,.139)*bell(y,.135,.047);
    const tension=(.0032+skew*.59)*sideLift;
    // The corner is pulled diagonally toward the cheekbone. A rolling
    // fold forms on the medial edge, a shallow hollow on the other.
    const axis=u-.121-(v-.198)*.693-skew*side;
    const sling=bell(axis,0,.044)*bell(v,.254,.091);
    const hollow=bell(axis,.043,.033)*bell(y,.245,.077);
    const furrow=u-.089-.397*(.286-y)-.004*sin(44*y)-skew*side;
    const roll=(bell(furrow,.016,.014)-.78*bell(furrow,0,.0082))*bell(y,.238,.056);
    const attachment=bell(u,.073+.175*(.268-v),.026)*bell(v,.263,.046);
    const mental=bell(y,.129+.012*q*q,.012)*bell(q,0,.653);
    const tuck=bell(u,.133,.025)*bell(y,.151-.49*(u-.132),.015);
    const effort=(.856+side*skew*32)*(1-smooth((v-.351)/.063));
    const bridge=bell(u,.044,.038)*bell(y,.337-.23*u,.021);
    morph[k]+=side*(.0015*dimple+.0014*cheek+.0023*flare)+.24*skew*lip;
    morph[k+1]+=.0032*pad-.062*press*lip-.0014*wing+.0029*flare
      +tension*(.53*lip+1.27*dimple)*side;
    morph[k+2]+=.0026*pad-.0021*lip-.0024*dimple+.0034*cheek
      -.0037*fold-.0031*mental+effort*(.0014*roll-.0046*hollow+.0019*sling);
    morph[k]+=side*effort*(.0028*sling+.0022*attachment);
    morph[k+1]+=effort*(.0031*sling+.0023*attachment-.0019*tuck);
    // Part the lips with a slight outward roll and lift one side of the
    // upper lip more sharply during a wince.
    jaw[k]+=.28*skew*(pad+rim*lower);
    jaw[k+1]+=.32*skew*lower*side*pad-.0032*dimple;
    jaw[k+2]+=.0022*rim-.003*dimple+.0019*mental-.0017*tuck;
    wince[k]+=side*(.0008*dimple+.0016*cheek)+.0007*(rim*lower+pad);
    wince[k+1]+=.0033*wing*sideLift*(1-lower)
      +(-.0049+.0036*side)*dimple+.0041*cheek;
    wince[k]+=side*effort*(.0017*sling+.0012*attachment);
    wince[k+1]+=effort*(.0073*sling+.0057*attachment-.0034*tuck+.0041*bridge);
    wince[k+2]+=.0048*cheek-.0053*dimple+.0031*wing+.0029*flare
      +effort*(.0042*roll-.0043*hollow-.0032*tuck+.0036*sling+.0033*bridge);
    lift[k+1]+=.0014*wing+(.0038-.0026*side)*dimple;
    lift[k+1]+=effort*.0045*sling;
    lift[k+2]+=.0046*rim-.0016*fold+effort*(.0016*roll+.0027*sling);
    if(bhima){
      // Pull both cheeks outward and upward. The upper lip clears the
      // incisal arc while the lower lip follows the laughing jaw.
      jaw[k]+=.033*x*bell(q,.54,1.14)*bell(v,.186,.076);
      jaw[k+1]+=.009*rim*(1-lower)+.009*dimple+.007*cheek;
      // Lift the mouth corners and the malar pad together. The exposed
      // canines round out the smile as the cheeks press into the eyes.
      const malar=bell(u,.184,.073)*bell(y,.344,.077)*smooth((.414-v)/.067);
      lift[k]+=.068*x*bell(q,.91,.74)*bell(v,.207,.087);
      lift[k+1]+=.016*cheek+.005*wing+.013*dimple+.017*malar+.004*rim;
      lift[k+2]+=.005*cheek-.004*fold+.007*malar+.003*roll-.003*hollow;
      wince[k+1]-=.017*dimple+.006*wing;
    }else if(king){
      // Draw the raised corner back under the curled moustache as
      // the chin moves forward. The opposite corner stays firm.
      lift[k+1]+=(.003-.014*side)*dimple+.004*wing*(1-side)+.005*rim;
      lift[k+2]+=.013*pad-.003*mental-.003*rim-.004*(1-side)*dimple;
    }
    return shadow-.119*age*dimple;
  };
}

// A darkened tooth still reflects the full key at a grazing angle in
// standard GGX. The lip screens both lobes, including between the teeth.
export class OralMaterial extends globalThis.THREE.MeshStandardMaterial {
  onBeforeCompile(shader){
    shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_fragment>',`
      float opening=diffuse.r;
      float enamel=smoothstep(.014,.27,vColor.r);
      totalSpecular*=opening*(.041+.46*enamel)*vColor.r;
      // The incisal edges and the palate see a little transmitted light
      // even in the shadow of the upper lip. Modulate it with the sky
      // and the exposed arch so a closed mouth never shows a bright seam.
      vec3 lining=mix(vec3(.156,.042,.024),vec3(.29,.158,.088),enamel);
      totalDiffuse+=lining*sqrt(max(vec3(0.),irradiance*vColor.r))*(.309+.263*smoothstep(.055,.44,opening));
      totalDiffuse+=reflectedLight.indirectDiffuse*vec3(1.79,1.21,.97)
        *(.33+.67*enamel)*(1.-opening);
      #include <transmission_fragment>
    `);
  }
}

// Height above the incisal edge, transverse scale and labial depth.
// Several short sections round off the edge where the enamel thins.
const crown=[
  [0,.84,.27],[.024,.953,.56],[.066,.989,.79],[.167,1,.922],
  [.42,1,1],[.75,.942,.93],[1,.752,.68],
];
const upperArch=[.281,.221,.194,.166],lowerArch=[.203,.211,.207,.182];

function teeth(h,lower,setback){
  const {grid,id,features}=h;
  const [width,,skew,,,,age]=expression(id);
  const direction=lower?-1:1;
  const widths=lower?lowerArch:upperArch;
  const exposed=id==='P14'&&!lower;
  const color=lower?0xad7e62:exposed?0xffe2bd:age>.55?0xc49975:0xd9bb9d;
  for(const side of sides){
    let along=.00033;
    for(let i=0;i<widths.length;i++){
      const canine=i===2;
      const center=along+widths[i]*.5;
      // A small cant and a shorter lateral incisor interrupt the line of
      // the central pair. The lower arch nests inside the upper.
      const cant=sin(61*center+skew*167+side*1.36);
      const edge=(lower?.1745:exposed?.1706:.1764)+(i===1?.0016:canine?-.0013:0)*direction+.00084*cant;
      const face=setback-(lower?.019:0)+.0012*cant;
      const brightness=(lower?.279:exposed?.686:.451)*(1-.151*age)*(1-(exposed?.204:.229)*i)*(1+.074*cant);
      grid(features,color,h.soldier?12:18,crown.length-1,(u,v,j,row)=>{
        const [rise,scale,depth]=crown[lower?crown.length-1-row:row];
        const s=sin(tau*u),c=cos(tau*u);
        const l=sign(s)*abs(s)**.674;
        const x=side*(center+.013*rise*(i+.35))+.502*widths[i]*l*scale;
        // The outside corner of an incisor rounds off sooner than
        // the side meeting its neighbour at the centre of the mouth.
        const cusp=(canine?.0048:.0031+.0008*side*l)*abs(l)**(canine?1.6:2.53)+.00032*cos(9*l)*(1-age);
        const y=edge+(lower?-.016:.004)*x*x+.0011*l*cant+direction*(.036*rise+cusp*(1-rise));
        const z=face-.071*x*x+.0092*c*depth+.0018*(1-l*l)+.0016*rise*cant;
        // The lip shades the crown. The thin, translucent cutting edge
        // catches less light than the enamel backed by dentine.
        const shade=exposed?(1-.58*smooth((rise-.16)/.56))*(1-.18*l*l):
          (.499-.362*smooth((rise-.064)/.41))*(1-.18*l*l)*(.44+.56*smooth(rise/.215));
        const tone=brightness*(.37+.63*smooth((c+.274)/1.014))*
          (.71+.29*bell(rise,.26,.299))*shade;
        return [x*width,y,z,tone];
      },true,true);
      along+=widths[i];
    }
  }
}

export function details(h){
  const {features,id}=h;
  const [span,,,,,angle]=expression(id);
  // Seat the upper arch behind this sitter's lip. Keep the opposing
  // incisors and tongue on the same plane as the muzzle moves forward.
  const setback=h.surface(0,.197)[2]-.042;
  teeth(h,false,setback);
  const lower=features.position.length;
  teeth(h,true,setback);
  const tongue=features.position.length;
  // The dorsum rises behind the incisors. Leave the deep center of
  // the oral cavity in shadow between the tongue and the palate.
  h.grid(features,0x542327,16,9,(u,v)=>{
    const t=tau*u,a=(v-.5)*Math.PI,x=cos(a)*sin(t),y=sin(a);
    const groove=bell(x,.02,.131);
    return [x*span*.62,.157+y*(.026-.002*groove),setback-.041+.012*cos(a)*cos(t),
      (.31+.17*y)*(1-.31*groove-.54*x*x)];
  });
  const inside=features.position.length;
  h.grid(features,0x502223,16,5,(u,v)=>{
    const q=2*u-1;
    // Wrap the inner cheek around the arch. Otherwise the far corner
    // can see through to the lit throat in a three-quarter close-up.
    return [q*span*1.026,.111+.12*v,setback-.074+.039*q**4,.079+.128*bell(v,.409,.186)*(1-q*q)];
  },false);
  const p=features.position;
  const pose=features.morph=Float32Array.from(p);
  for(let i=lower;i<p.length;i+=3){
    // The tongue stays high behind the parting incisors. Pinning it
    // to the teeth buries its upper surface under the lower lip lining.
    const follow=i<tongue?1:i<inside?.69:smooth((.192-p[i+1])/.04);
    pose.set(mandible(p[i],p[i+1],p[i+2],angle,follow),i);
  }
  features.relight=true;
  features.material.envMapIntensity=.034;
  features.material.roughness=.719;
}
