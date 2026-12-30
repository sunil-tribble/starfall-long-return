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
  const stern=id==='P13'||id==='K13'||id==='K16';
  const start=hair.position.length;
  const length=stern?.639:elder?.704:.631;
  const count=h.soldier?77:elder?174:fine?95:139;
  for(const side of sides){
    const loft=.006*(rand()-.5);
    const arch=u=>(h.soldier?.511:.502)+(h.soldier?.011:high?.039:stern?.031:.024)*u+
      (stern?.011:.008)*bell(u,.759,.219)+loft-.38*Math.max(0,u-.806)**2;
    for(let i=0;i<count;i++){
      const u=(i+rand())/count;
      const base=.099+.019*rand();
      const bush=(.016-.005*u)*(elder?1.32:fine?.82:1);
      const row=(rand()*2-1)*bush;
      const tuft=sin(u*49+side)*.0024+.0017*cos(u*27-2*side);
      const lengthwise=(.455+.779*rand())*(elder?1.18:1);
      const run=(.044+.159*Math.min(u*2.9,1))*lengthwise*(1-.56*u**5);
      const curl=(.023*bell(u,.05,.216)-.009*bell(u,1,.286))+
        (elder?.03:.018)*(rand()-.46);
      const tilt=.003+.005*rand();
      const w=(.00061+.00069*rand())*(fine?.81:elder?1.1:1);
      const silver=elder&&rand()>.53;
      const color=elder?(silver?0xd3c4b0:0x735e50):
        i%5===0?0x46312a:hairTone>0x5e554b?0x473531:hairTone;
      let x,y,z,dx,dy,dz;
      grid(hair,color,1,h.soldier?3:4,(s,v,j)=>{
        if(!j){
          const angle=side*(base+u*length+run*v);
          const rise=row*(1-1.29*v)+curl*v+tilt*sin(PI*v);
          const height=arch(u+run*v/length)+tuft+rise;
          [x,y,z]=surface(angle,height);
          const r=.0041*v+tilt*sin(PI*v)-.0013;
          x+=r*sin(angle); z+=r*cos(angle);
          const a=Math.atan2(curl-1.29*row+.023*run+.016*cos(PI*v),.303*run);
          dx=-side*sin(a)*cos(angle); dy=cos(a); dz=sin(a)*sin(angle);
        }
        const signed=(2*s-1)*w*(.64+.56*sin(PI*v))*Math.max(.016,1-v*v),radius=.018*signed;
        return [x+dx*radius,y+dy*radius,z+dz*radius,.83+.36*v,edge(signed),v];
      },false);
    }
  }
  h.eyebrows=[start,hair.position.length];
}

// Furrow the hairs on the same corrugator as the skin. Keep this region
// independent of the jaw and of every wind response.
export function browMotion(h){
  const p=h.hair.position;
  const shape=h.hair.brow=Float32Array.from(p);
  const [start,end]=h.eyebrows;
  for(let i=start;i<end;i+=3){
    const x=p[i],y=p[i+1],side=Math.sign(x);
    const fore=bell(Math.abs(x),.082,.087)*bell(y,.548,.042);
    shape[i]-=side*.009*fore;
    shape[i+1]-=(.024-.002*side)*fore;
    shape[i+2]+=.009*fore;
  }
}
