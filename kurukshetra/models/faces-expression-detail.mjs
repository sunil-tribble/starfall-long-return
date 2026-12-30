import {expression} from './faces-likeness.mjs';
import {sides,tau} from './faces-atelier.mjs';
import {mandible,smooth,bell} from './faces-expression.mjs';

const {sin,cos,abs,sign}=Math;

// Complete the shared expression targets at construction time. In
// particular the underside of the chin can wrap behind the ear plane.
export function articulate(h,skin){
  const [span,,skew,,,angle,age]=expression(h.id);
  const {morph,jaw,wince,lift}=skin;
  return ([x,y,z],v,front)=>{
    if(z<=.018)return 1;
    const k=jaw.length-3;
    if(!front){
      [jaw[k],jaw[k+1],jaw[k+2]]=mandible(x,y,z,h.high?angle:angle*.771,
        smooth((z-.018)/.205)*smooth((.183-y)/.073));
      return 1;
    }
    if(!h.high)return 1;
    const side=sign(x),q=abs(x)/span;
    const lip=bell(q,0,.89)*bell(v,.181,.027);
    const dimple=bell(q,.978,.192)*bell(y,.172,.026);
    const cheek=bell(q,1.31,.309)*bell(y,.222,.068);
    const pad=bell(q,0,.708)*bell(y,.096,.041);
    const wing=bell(q,.48,.343)*bell(v,.196,.029);
    const rim=bell(q,0,.769)*bell(v,.181,.042);
    const lower=smooth((.1828-v)/.0036);
    const sideLift=.76+skew*42*side;
    // Press and roll in the vermilion on a held draw. The chin pad
    // pushes upward and the corners pull back towards the masseter.
    morph[k]+=side*(.0068*dimple+.0021*cheek);
    morph[k+1]+=.0078*pad-.196*(v-.181)*lip-.0015*wing;
    morph[k+2]+=.0051*pad-.0056*lip-.0042*dimple+.0034*cheek;
    // Part the lips with a slight outward roll and lift one side of the
    // upper lip more sharply during a wince.
    jaw[k+1]+=rim*(.0031-.0078*lower);
    jaw[k+2]+=.0046*rim-.003*dimple;
    wince[k]+=side*(.0084*dimple+.0032*cheek);
    wince[k+1]+=.0071*wing*sideLift*(1-lower)-.0089*rim*lower;
    wince[k+2]+=.0052*cheek-.0053*dimple+.0035*wing;
    lift[k+1]+=.0021*wing+.0028*dimple;
    return 1-(.105+.18*age)*dimple-.14*bell(y,.134,.011)*bell(q,0,.681)
      -.37*lip*bell(v,.181,.0061);
  };
}

// Height above the incisal edge, transverse scale and labial depth.
// Several short sections round off the edge where the enamel thins.
const crown=[
  [0,.69,.31],[.024,.87,.54],[.066,.965,.79],[.167,1,.922],
  [.42,1,1],[.75,.942,.93],[1,.752,.68],
];
const upperArch=[.272,.217,.188,.161],lowerArch=[.196,.198,.205,.188];

function teeth(h,lower){
  const {grid,id,features}=h;
  const [width,,skew,,,,age]=expression(id);
  const direction=lower?-1:1;
  const widths=lower?lowerArch:upperArch;
  const color=lower?0x8f6857:age>.55?0xb8916c:0xcfad8c;
  for(const side of sides){
    let along=.001;
    for(let i=0;i<widths.length;i++){
      const canine=i===2;
      const center=along+widths[i]*.5;
      // A small cant and a shorter lateral incisor interrupt the line of
      // the central pair. The lower arch nests inside the upper.
      const cant=sin(61*center+skew*167+side*1.36);
      const edge=(lower?.178:.171)+(i===1?.0021:canine?-.0013:0)*direction+.00072*cant;
      const face=(lower?.3195:.338)+.0008*cant;
      const brightness=(lower?.454:.324)*(1-.151*age)*(1-.218*i)*(1+.086*cant);
      grid(features,color,h.soldier?10:14,crown.length-1,(u,v,j,row)=>{
        const [rise,scale,depth]=crown[lower?crown.length-1-row:row];
        const s=sin(tau*u),c=cos(tau*u);
        const l=sign(s)*abs(s)**.674;
        const x=side*center+.503*widths[i]*l*scale;
        const cusp=(canine?.0048:.0016)*abs(l)**(canine?1.6:4.2);
        const y=edge+(lower?-.021:.006)*x*x+.00068*l*cant+direction*(.034*rise+cusp*(1-rise));
        const z=face-.062*x*x+.0092*c*depth+.0018*(1-l*l);
        // The gum line, gaps and back faces receive very little light.
        const tone=brightness*(.24+.76*smooth((c+.12)/.94))*(.55+.46*bell(rise,.237,.288));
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
    return [x*span*.648,.155+y*(.026-.003*bell(x,0,.18)),.302+.012*cos(a)*cos(t),
      .37+.31*y];
  });
  const inside=features.position.length;
  h.grid(features,0x502223,16,5,(u,v)=>{
    const q=2*u-1;
    return [q*span*.935,.128+.089*v,.294-.035*q*q,.14+.21*bell(v,.409,.186)*(1-q*q)];
  },false);
  const p=features.position;
  const pose=features.morph=Float32Array.from(p);
  for(let i=lower;i<p.length;i+=3){
    const follow=i<inside?1:smooth((.192-p[i+1])/.04);
    pose.set(mandible(p[i],p[i+1],p[i+2],angle,follow),i);
  }
  features.relight=true;
  features.material.envMapIntensity=.076;
  features.material.roughness=.545;
}
