import {expression} from './faces-likeness.mjs';
import {sides,tau} from './faces-atelier.mjs';
import {smooth,bell,lipDepth} from './faces-expression.mjs';
import {mandible} from './faces-mandible.mjs';

const {sin,cos,abs,sign,max}=Math;

// Complete the shared expression targets at construction time. In
// particular the underside of the chin can wrap behind the ear plane.
export function articulate(h,skin){
  const [span,,skew,,,angle,age]=expression(h.id);
  const {morph,jaw,wince,lift}=skin;
  const solar=h.id==='K13',duelist=solar||h.id==='P13';
  const bhima=h.id==='P14',king=h.id==='K14';
  return ([x,y,z],v,front)=>{
    const k=jaw.length-3;
    // The contracting masseter runs over the angle of the mandible,
    // including the side of the head behind the portrait boundary.
    if(h.high&&abs(x)>.15&&z>-.16&&z<.298){
      const ramus=bell(y,.161,.084)*bell(z,.077+.39*(y-.161),.084);
      const tendon=bell(y,.208,.088)*bell(z,.179+.38*(y-.208),.029);
      const edge=sign(x)*smooth((abs(x)-.15)/.081);
      morph[k]+=edge*(.009*ramus+(duelist?.0014:.0038)*tendon);
      jaw[k]-=edge*.0047*ramus;
    }
    if(z<=.018)return 1;
    if(!front){
      [,jaw[k+1],jaw[k+2]]=mandible(x,y,z,h.high?angle:angle*.771,
        smooth((z-.018)/.205)*smooth((.183-y)/.073));
      return 1;
    }
    if(duelist){
      // The lips stay set while aiming. Let the soft pad below them
      // follow the chin instead of pulling a crease toward each cheek.
      if(v>.32||abs(x)>span*1.65)return 1;
      const q=abs(x)/span,side=sign(x)*smooth(q/.34);
      // The mentalis supports the lower lip as the jaw releases. On
      // close-ups, fade out behind the roll where the lining meets teeth.
      const lower=smooth((.1828-v)/.0036);
      const rim=h.high?lipDepth(q):smooth((1-q)/.45);
      const seal=rim*(h.high?smooth((abs(v-.181)-.0016)/.0018):.664);
      const close=seal*bell(v,.181,.037)*(solar?.037:.034)*(1+.25*q*q);
      jaw[k+1]+=close*(lower-.224);
      jaw[k+2]+=.137*close*(lower-.29);
      if(!h.high)return 1;
      const lip=bell(q,0,.84)*bell(v,.181,.031);
      const pad=bell(q,0,.74)*bell(y,.092,.038)*smooth(v/.028);
      const corner=bell(q,.91,.286)*bell(y,.181,.036);
      const bow=bell(q,.32,.238)*bell(v,.181,.037);
      const press=sign(v-.181)*max(0,abs(v-.181)-.005);
      morph[k]-=.034*x*(lip+.56*corner);
      morph[k+1]+=.0027*pad-.128*press*lip+.0014*bow+((solar?-.0017:.0008)*side-.002)*corner;
      morph[k+2]+=(solar?.0034:.0023)*pad-.0016*lip-.0017*corner;
      // Narrow the opening across the whole lip. A left/right offset
      // concentrated around the midline pinches the central tubercle.
      jaw[k]-=.041*x*lip;
      jaw[k+1]-=.0027*corner;
      jaw[k+2]+=.0034*lip;
      wince[k+1]+=seal*bell(v,.181,.029)*(.003+.002*side-.0095*lower)*(1-.67*q*q)
        +.0025*bow-(.004-.002*side)*corner;
      lift[k+1]+=(.002-.0012*side)*corner;
      return 1-.106*corner-.059*bell(y,.134,.018)*bell(q,0,.681)-.39*lip*bell(v,.181,.0057);
    }
    if(!h.high)return 1;
    const u=abs(x),side=sign(x)*smooth(u/.021),q=u/span;
    const lip=bell(q,0,.89)*bell(v,.181,.027);
    const dimple=bell(q,.972,.166)*bell(y,.174,.029);
    const cheek=bell(q,1.29,.339)*bell(y,.236,.072);
    const pad=bell(q,.166,.65)*bell(y,.089,.045);
    const wing=bell(q,.483,.348)*bell(v,.198,.029);
    const rim=bell(q,0,.798)*bell(v,.181,.042)*smooth((1.031-q)/.33);
    const lower=smooth((.1828-v)/.0036);
    const sideLift=.79+skew*37*side;
    const clench=bell(abs(x),.224,.052)*bell(y,.181,.082);
    const flare=bell(abs(x),.063,.029)*bell(y,.305,.029);
    const fold=bell(q,1.056,.139)*bell(y,.135,.047);
    const tension=(.0032+skew*.59)*sideLift;
    // The corner is pulled diagonally toward the cheekbone. A rolling
    // fold forms on the medial edge, a shallow hollow on the other.
    const axis=u-.121-(y-.198)*.693-skew*side;
    const sling=bell(axis,0,.037)*bell(y,.254,.091);
    const hollow=bell(axis,.043,.033)*bell(y,.245,.077);
    const furrow=u-.089-.397*(.286-y)-.004*sin(44*y)-skew*side;
    const roll=(bell(furrow,.016,.014)-.78*bell(furrow,0,.0082))*bell(y,.238,.056);
    const attachment=bell(u,.073+.175*(.268-y),.026)*bell(y,.263,.046);
    const mental=bell(y,.129+.012*q*q,.012)*bell(q,0,.653);
    const tuck=bell(u,.133,.025)*bell(y,.151-.49*(u-.132),.015);
    const effort=(.856+side*skew*32)*(1-smooth((v-.351)/.063));
    const bridge=bell(u,.044,.038)*bell(y,.337-.23*u,.021);
    // The lower vermilion tucks under the upper lip without pulling
    // the buried contact line apart. Keep the chin pad ahead of the tuck.
    const press=sign(v-.181)*max(0,abs(v-.181)-.005);
    morph[k]+=side*(.0068*dimple+.0024*cheek+.0038*clench+.0035*flare)+skew*lip;
    morph[k+1]+=.0096*pad-.246*press*lip-.0014*wing+.0029*flare
      +tension*(.53*lip+1.27*dimple)*side;
    morph[k+2]+=.0064*pad-.0056*lip-.0049*dimple+.0034*cheek
      -.0037*fold+.0029*clench
      -.0031*mental+effort*(.0014*roll-.0046*hollow+.0019*sling);
    morph[k]+=side*effort*(.0028*sling+.0022*attachment);
    morph[k+1]+=effort*(.0031*sling+.0023*attachment-.0019*tuck);
    // Part the lips with a slight outward roll and lift one side of the
    // upper lip more sharply during a wince.
    jaw[k]+=.79*skew*(pad+rim*lower)-side*(.0067*rim+.0046*dimple);
    jaw[k+1]+=rim*(.0024-.0061*lower)+.32*skew*lower*side*pad-.0092*dimple;
    jaw[k+2]+=.0062*rim-.003*dimple-.0034*clench+.0019*mental-.0017*tuck;
    wince[k]+=side*(.0043*dimple+.0038*cheek)+.0044*(rim*lower+pad);
    wince[k+1]+=.0078*wing*sideLift*(1-lower)-.0067*rim*lower
      +(-.0119+.0056*side)*dimple+.0041*cheek;
    wince[k]+=side*effort*(.0038*sling+.0024*attachment);
    wince[k+1]+=effort*(.0073*sling+.0057*attachment-.0034*tuck+.0041*bridge);
    wince[k+2]+=.0048*cheek-.0053*dimple+.0031*wing+.0029*flare
      +effort*(.0042*roll-.0043*hollow-.0032*tuck+.0036*sling+.0033*bridge);
    lift[k+1]+=.0014*wing+(.0038-.0026*side)*dimple;
    lift[k+1]+=effort*.0045*sling;
    lift[k+2]+=.0046*rim-.0016*fold+effort*(.0016*roll+.0027*sling);
    if(bhima){
      // Pull both cheeks outward and upward. The upper lip clears the
      // incisal arc while the lower lip follows the laughing jaw.
      jaw[k]+=side*(.017*dimple+.011*cheek+.012*rim);
      jaw[k+1]+=.008*rim*(1-lower)+.014*dimple+.007*cheek;
      lift[k+1]+=.011*cheek+.007*wing+.013*dimple;
      lift[k+2]+=.005*cheek-.004*fold;
    }else if(king){
      // A single raised corner under the curled moustache, with the
      // chin carried forward and the opposite corner held firm.
      lift[k+1]+=(-.005-.014*side)*dimple+.006*wing*(1-side)+.006*rim;
      lift[k+2]+=.015*pad-.003*mental+.005*rim;
    }
    return 1-(.101+.138*age)*dimple-.124*bell(y,.134,.014)*bell(q,0,.681)
      -.39*lip*bell(v,.181,.0057);
  };
}

// Height above the incisal edge, transverse scale and labial depth.
// Several short sections round off the edge where the enamel thins.
const crown=[
  [0,.69,.31],[.024,.87,.54],[.066,.965,.79],[.167,1,.922],
  [.42,1,1],[.75,.942,.93],[1,.752,.68],
];
const upperArch=[.281,.221,.194,.166],lowerArch=[.203,.211,.207,.182];

function teeth(h,lower){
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
      const edge=(lower?.1745:.1706)+(i===1?.0021:canine?-.0013:0)*direction+.00087*cant;
      const face=(lower?.318:.337)+.0012*cant;
      const brightness=(lower?.279:exposed?.755:.365)*(1-.151*age)*(1-(exposed?.144:.229)*i)*(1+.074*cant);
      grid(features,color,h.soldier?12:18,crown.length-1,(u,v,j,row)=>{
        const [rise,scale,depth]=crown[lower?crown.length-1-row:row];
        const s=sin(tau*u),c=cos(tau*u);
        const l=sign(s)*abs(s)**.674;
        const x=side*(center+.013*rise*(i+.35))+.502*widths[i]*l*scale;
        const cusp=(canine?.0048:.0016)*abs(l)**(canine?1.6:4.2)+.00032*cos(9*l)*(1-age);
        const y=edge+(lower?-.016:.004)*x*x+.00086*l*cant+direction*(.036*rise+cusp*(1-rise));
        const z=face-.071*x*x+.0092*c*depth+.0014*(1-l*l)+.0016*rise*cant;
        // The gum line, gaps and back faces receive very little light.
        const tone=brightness*(.21+.79*smooth((c+.12)/.94))*
          (.71+.29*bell(rise,.26,.299))*(exposed?1-.47*smooth((rise-.27)/.51):1);
        return [x*width,y,z,tone];
      },true,true);
      along+=widths[i];
    }
  }
}

export function details(h){
  const {features,id}=h;
  const [span,,,,,angle]=expression(id);
  teeth(h,false);
  const lower=features.position.length;
  teeth(h,true);
  // The dorsum rises behind the incisors. Leave the deep center of
  // the oral cavity in shadow between the tongue and the palate.
  h.grid(features,0x562128,16,9,(u,v)=>{
    const t=tau*u,a=(v-.5)*Math.PI,x=cos(a)*sin(t),y=sin(a);
    return [x*span*.648,.153+y*(.024-.003*bell(x,0,.18)),.297+.012*cos(a)*cos(t),
      .37+.31*y];
  });
  const inside=features.position.length;
  h.grid(features,0x502223,16,5,(u,v)=>{
    const q=2*u-1;
    // Wrap the inner cheek around the arch. Otherwise the far corner
    // can see through to the lit throat in a three-quarter close-up.
    return [q*span*1.026,.111+.12*v,.263+.039*q**4,.079+.128*bell(v,.409,.186)*(1-q*q)];
  },false);
  const p=features.position;
  const pose=features.morph=Float32Array.from(p);
  for(let i=lower;i<p.length;i+=3){
    const follow=i<inside?1:smooth((.192-p[i+1])/.04);
    pose.set(mandible(p[i],p[i+1],p[i+2],angle,follow),i);
  }
  features.relight=true;
  features.material.envMapIntensity=.034;
  features.material.roughness=.624;
}
