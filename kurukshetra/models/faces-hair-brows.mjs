import {edge} from './faces-hair-guides.mjs';
import {sides} from './faces-atelier.mjs';

const {sin,cos,PI,exp}=Math;
const bell=(x,c,w)=>exp(-(((x-c)/w)**2));

// Short vertical growth beside the glabella gradually turns into two
// converging rows of hairs over the orbital rim. Angles are measured from
// the nose, so roots stay on each character's own skull and brow ridge.
export function eyebrows(h){
  const {id,hair,hairTone,surface,rand,grid}=h;
  const elder=id==='K15'||id==='K18';
  const fine=id==='P18'||id==='P24'||id==='P20';
  const high=id==='P14'||id==='K14'||id==='K19'||id==='K22';
  const arjuna=id==='P13',karna=id==='K13',archer=arjuna||karna;
  const stern=archer||id==='K16';
  const fullness=elder?1.31:fine?.79:arjuna?.89:karna?1.1:h.soldier?.88:1;
  const thickness=arjuna?.693:karna?.816:fine?.9:elder?1.09:h.soldier?1.29:1.1;
  const lean=archer?.77:1.12;
  const start=hair.position.length;
  const length=arjuna?.746:high||id==='P16'?.731:elder?.708:stern?.668:.677;
  const count=archer?249:h.soldier?77:elder?182:fine?113:high||stern||id==='P16'?184:155;
  for(const side of sides){
    const loft=(archer?.004:.008)*(rand()-.5);
    // Arjuna's low brow sweeps nearly straight out to the temple.
    // Karna's thicker arch rises earlier, then turns over the socket.
    const arch=u=>{
      if(arjuna)return .495+.039*u+.008*bell(u,.786,.265)-.143*Math.max(0,u-.897)**2;
      if(karna)return .507+.014*u+.021*bell(u,.676,.321)-.135*Math.max(0,u-.804)**2;
      return (h.soldier?.511:.504)+(h.soldier?.014:high?.041:stern?.028:.026)*u+
        (stern?.012:.008)*bell(u,.753,.219)-.293*Math.max(0,u-.802)**2;
    };
    for(let i=0;i<count;i++){
      const t=(i+rand())/count;
      // Pack short, upright hairs along the inside edge. Stagger both
      // the starts and the turn into the longer, flatter outer row.
      const u=archer?t*(.76+.24*t):t;
      const base=archer?.073+.078*rand():.084+.044*rand();
      const bush=(.0177-.005*u)*fullness*(1-.39*u**5);
      const row=(rand()*2-.914)*bush;
      const inner=archer?bell(u,.023,.163):0;
      const tuft=sin(u*49+side)*.0024+.0017*cos(u*27-2*side);
      const lengthwise=(.455+.779*rand())*(elder?1.18:1);
      const extent=archer?.041+.089*Math.min(u*3.65,1):.049+.142*Math.min(u*2.9,1);
      const run=extent*lengthwise*(1-.54*u**5);
      const curl=(archer?.013*inner:.023*bell(u,.05,.216))
        -(arjuna?.003:.009)*bell(u,1,.286)+(elder?.03:archer?.017:.018)*(rand()-.46);
      const tilt=(.003+.006*rand())*(archer?.72:1);
      // At the nasal root the hairs start upright then lie down over
      // one another. Break up their parting in small converging tufts.
      const turn=archer?.53*inner+.165*cos(37*u+side):0;
      const w=(.00043+.00051*rand())*thickness*(1-.32*u**7-.17*inner);
      const silver=elder&&rand()>.53;
      const color=elder?(silver?0xd3c4b0:0x735e50):
        i%5===0?0x46312a:hairTone>0x5e554b?0x473531:hairTone;
      let x,y,z,dx,dy,dz;
      grid(hair,color,1,h.soldier?3:4,(s,v,j)=>{
        if(!j){
          const arc=v*(1-turn*(1-v));
          const angle=side*(base+u*length+run*arc);
          const rise=row*(1-lean*v)+curl*v+.66*tilt*sin(PI*v);
          const height=arch(u+run*arc/length)+loft+tuft+rise;
          [x,y,z]=surface(angle,height);
          const r=(archer?.0029:.0041)*v+.72*tilt*sin(PI*v)-.00024;
          x+=r*sin(angle); z+=r*cos(angle);
          const tangent=run*(1-turn*(1-2*v));
          const a=Math.atan2(curl-lean*row+.023*tangent+.66*tilt*PI*cos(PI*v),.303*tangent);
          dx=-side*sin(a)*cos(angle); dy=cos(a); dz=sin(a)*sin(angle);
        }
        const signed=(2*s-1)*w*(.64+.56*sin(PI*v))*Math.max(.016,1-v*v),radius=.018*signed;
        return [x+dx*radius,y+dy*radius,z+dz*radius,.83+.36*v,edge(signed),v];
      },false);
    }
  }
  h.eyebrows=[start,hair.position.length];
}

// The fold over the nasal root pushes skin forward at full draw.
// Carry the same displacement into the hairs or they disappear in it.
export function corrugator(x,y,high){
  // A sign step would invert the central columns at full effort.
  const u=Math.abs(x),t=Math.min(1,u/.024),side=Math.sign(x)*t*t*(3-2*t);
  const fore=bell(u,.082,.087)*bell(y,.548,.042);
  const ridge=.023+.005*side+.079*(y-.555);
  const line=bell(y,.558,.053)*(bell(u,ridge,.012)-.39*bell(u,ridge+.015,.009));
  const root=high&&u<.102&&y>.445&&y<.602
    ?bell(u,.019,.039)*bell(y,.505+.18*u,.031):0;
  return [-side*.009*fore,-(.024-.002*side)*fore-.008*root,.009*fore-.008*line+.006*root,root,side];
}

// Keep the brows independent of the jaw and of every wind response.
export function browMotion(h){
  const p=h.hair.position;
  const shape=h.hair.brow=Float32Array.from(p);
  const [start,end]=h.eyebrows;
  for(let i=start;i<end;i+=3){
    const [dx,dy,dz]=corrugator(p[i],p[i+1],h.high);
    shape[i]+=dx;
    shape[i+1]+=dy;
    shape[i+2]+=dz;
  }
}
