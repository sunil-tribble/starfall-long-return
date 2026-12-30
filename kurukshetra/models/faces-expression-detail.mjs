import {expression} from './faces-likeness.mjs';
import {sides,tau} from './faces-atelier.mjs';
import {mandible} from './faces-expression.mjs';

const {sin,cos,abs,sign}=Math;

// Both dental arches sit behind the lips. A short flat incisal edge
// gives way to a rounded canine as the row curves into the mouth.
function teeth(h,lower){
  const {grid,id,features}=h;
  const width=expression(id)[0];
  const widths=lower?[.199,.195,.208,.192]:[.252,.202,.176,.181];
  for(const side of sides){
    let along=.001;
    for(let i=0;i<widths.length;i++){
      const center=along+widths[i]*.5;
      const offset=lower?.154:.171+(i===1?.0012:0);
      const color=lower?0x69473b:id==='P14'?0xc4a17d:0x775a48;
      grid(features,color,10,5,(u,v)=>{
        const f=lower?v:1-v,angle=tau*u,s=sin(angle),c=cos(angle);
        const shape=[.66,1,1,.998,.996,.967][Math.round(f*5)];
        const x=(center+.507*widths[i]*sign(s)*abs(s)**.68*shape)*side;
        const z=.343-.052*x*x+(lower?-.008:0)+.008*c*shape;
        const y=offset+(lower?1:-1)*(.034*f-.032)+.009*x*x
          +(.00085+(i===2?.00149:0))*abs(s)**3+(i===2?-.002:0);
        return [x*width,y,z,.29+.31*f+.29*c*c];
      },true,true);
      along+=widths[i];
    }
  }
}

export function details(h){
  // The mouth, tongue and lower teeth share one matte material.
  // Only the lower row and the tongue move with the mandible.
  const {features,id}=h;
  const [span,,,,,angle]=expression(id);
  teeth(h,false);
  const lower=features.position.length;
  teeth(h,true);
  h.jewel(features,0x562420,[0,.142,.329],span*.74,.014,.012,16,6);
  const p=features.position;
  const pose=features.morph=Float32Array.from(p);
  for(let i=lower;i<p.length;i+=3)pose.set(mandible(p[i],p[i+1],p[i+2],angle,1),i);
  features.material.envMapIntensity=.097;
  features.material.side=globalThis.THREE.DoubleSide;
}
