import {SkinMaterial,complexionMaterial} from './faces-skin.mjs';
import {gaze,pigmentSource} from './faces-likeness.mjs';
// Local coordinates are in chin-to-cranium heights. The aperture and the
// lids share one curved section so that a blink cannot uncover a socket.
import {sides} from './faces-atelier.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,max,min,exp,atan2,hypot}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>min(1,max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const bell=(x,width)=>exp(-((x/width)**2));

// The cornea projects ahead of the eyelid plane. Shift the iris toward
// the projected optical axis for a side view and foreshorten its width.
// Use the bone's basis so the effect follows the roll of the head.
class CorneaMaterial extends T.MeshPhysicalMaterial {
  onBeforeCompile(shader) {
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 eyeRay=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
      vec2 incidence=vec2(dot(eyeRay,normalize(modelMatrix[0].xyz)),
                          dot(eyeRay,normalize(modelMatrix[1].xyz)));
      vUv+=incidence*vec2(.119,.108);
      vUv+=(vUv-.5)*incidence*incidence*vec2(.336,.178);
    `);
  }
}

const pigments=new Map();
function cornea(tone) {
  if(!pigments.has(tone)){
    const w=256,h=128,bytes=new Uint8Array(w*h*4);
    const iris=[tone>>16,tone>>8&255,tone&255];
    const white=[161,143,131],reflection=[251,245,214];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i-w*.5)/32,y=(j-h*.5)/32;
      const r=hypot(x,y),a=atan2(y,x);
      const fiber=a+.031*sin(11*r+9*a);
      const spoke=.14*sin(fiber*37)+.16*sin(fiber*56+.9)+.063*cos(122*fiber);
      const ring=r-.027*sin(a*15)-.021*sin(26*a);
      const texture=(.81+spoke+.31*bell(ring-.55,.083))*(.91-.68*y);
      const glint=bell(hypot(x+.306,y-.134),.104)+.58*bell(hypot(x+.119,y-.163),.046)
        +.27*bell(hypot(x-.411,y+.371),.093);
      const haze=bell(y-.282+.174*x*x,.149)*bell(x,.903);
      const side=clamp((abs(x)-1.27)/1.59);
      const edge=smooth((r-.935)/.188);
      const limbus=1-.66*smooth((ring-.782)/.204);
      for(let k=0;k<3;k++){
        const sclera=white[k]*(1-.52*side-.13*abs(y));
        const muscle=mix(5,iris[k]*texture*limbus*.73,smooth((r-.401)/.047));
        const color=mix(muscle,sclera,edge);
        const gloss=glint*1.47+haze*(.107+.034*k);
        bytes[(j*w+i)*4+k]=min(255,color+gloss*reflection[k]);
      }
      bytes[(j*w+i)*4+3]=255;
    }
    const map=new T.DataTexture(bytes,w,h);
    map.generateMipmaps=true;
    map.magFilter=T.LinearFilter;
    map.minFilter=T.LinearMipmapLinearFilter;
    map.encoding=T.sRGBEncoding;
    pigments.set(tone,map);
  }
  const texture=pigments.get(tone).clone();
  texture.needsUpdate=true;
  return texture;
}

export function eyes(h) {
  const {id,features,grid,finish}=h;
  const [width,above,below,tilt,pigment,rise]=gaze[pigmentSource(id)];
  const texture=cornea(pigment);
  // The sun crosses the line of sight at full draw. Keep a small
  // corneal reflection so the iris remains legible at that angle.
  const white=finish('eyes',0,.612,texture,CorneaMaterial);
  white.material.specularIntensity=.164;
  white.material.envMapIntensity=.39;
  white.material.emissiveMap=texture;
  white.material.emissive.setHex(0xffdfc0);
  white.material.emissiveIntensity=.025;
  const lids=finish('eyelids',0,.86,h.portrait,h.portrait?SkinMaterial:undefined);
  if(h.portrait)h.lidStress=complexionMaterial(lids.material,id);
  lids.material.envMapIntensity=.47;
  lids.morph=[];
  lids.wince=[];
  lids.relight=true;
  const laughing=id==='P14';
  const n=h.soldier?24:42;
  const stretch=id==='P13'?.141:id==='K13'?.147:.141;
  const archer=id==='P13'||id==='K13';
  for(const sign of sides){
    function orbit(u){
      const r=(u*2-1)*sign;
      const x=stretch+.891*width*r;
      const arch=max(0,1-r*r)**.776;
      const base=.463+tilt*r-.0003*sin(r*2.08)+(laughing?.011*arch-.003:0)+sign*.0009*(1-r*r);
      const top=base+above*arch*((archer?.869:1.004)+.096*r)+.00111*sin(PI*r)+.0008*sin(2*PI*r);
      const bottom=base-below*arch*(1+.129*r)-.00134*sin(PI*r);
      const a=sign*Math.asin(x/.312);
      function point(y,lift=0){
        const [xx,,z]=h.surface(a,y);
        // The globe projects farthest at the iris. The temporal corner
        // recedes around the head and the medial canthus stays shallow.
        const bulge=(.0098*arch+.0041*bell(r,.447))*bell(y-.464,.032);
        return [xx,y,z+bulge+lift];
      }
      return {r,x,base,arch,top,bottom,point,a};
    }
    grid(white,0xffffff,n,10,(u,v)=>{
      const {x,arch,top,bottom,point}=orbit(u);
      const y=mix(bottom,top,v);
      const shade=(.071+.636*arch)*(.996-.753*v*v);
      return [...point(y,.0024*arch+.0005),shade,.5+sign*(x-stretch+.002)/.218,.5+(y-.464-rise)/.109];
    },false);
    // Roll the upper lid over the cornea. The lower waterline rises a
    // little to meet it. Narrow dark rows form the roots of the lashes.
    for(const upper of [false,true]){
      const band=upper?
        [[0,.007],[.038,.004],[.089,.018],[.147,.068],[.229,.37],[.391,.68],[.586,.67],[.751,.32],[.86,.19],[.963,.31],[1,.54]]:
        [[0,.092],[.072,.393],[.148,.597],[.217,.688],[.44,.82],[.62,.93],[.85,.99],[1,1]];
      grid(lids,0xffffff,n,band.length-1,(u,v,j,i)=>{
        const {r,arch,top,bottom,base,point,a}=orbit(u);
        const [f,tone]=band[upper?i:band.length-1-i];
        const rim=upper?top:bottom;
        const outer=base+(upper?1:-1)*(.005+(laughing?.017:upper?.026:.025)*arch);
        // Ease into the socket beyond the cornea. Sinking earlier
        // makes the iris protrude through the fully closed upper lid.
        const height=(.0013+.0033*arch)*(1-.81*abs(r)**8)+.0028*arch*sin(f*PI)
          -(.0041+.0038*arch)*smooth((f-(upper?.706:.139))/(upper?.294:.861));
        const at=(y,bulge=0)=>point(mix(y,outer,f),height+bulge*(1-f)*arch-.0017*abs(r)**6);
        const seam=mix(top,bottom,.771)+(upper?-.001:.001);
        lids.morph.push(...at(seam,upper?.0021:.0011));
        // The lower tarsus moves farther during a squint than a blink.
        const squeeze=mix(rim,upper?base-.001:base+.001,upper?.376:.704);
        lids.wince.push(...at(squeeze,.0011));
        const layer=upper?.425+tilt*r-.011*f:.419+tilt*r-.011*f;
        const tint=tone*(.57+.43*arch)*(upper?(laughing?.438:.297)*(1-.474*f):1.02-.074*f);
        return [...at(rim),tint,.5+a/PI,layer];
      },false);
    }
    if(!h.soldier){
      // Short, tapered lashes keep the waterline from looking machined.
      // Each root rides the same lid at rest, on a blink and on a squint.
      for(let j=0;j<41;j++){
        const w=(j+.35*sin(j*39.3))/41;
        const u=.156+.796*w;
        const {top,bottom,base,arch,point,r,a}=orbit(sign>0?u:1-u);
        const length=(.006+.0067*arch+.001*sin(21*w))*(.86+.224*cos(113*j));
        const sweep=sign*(.12+.69*w+.13*cos(42*j));
        const height=(.0013+.0033*arch)*(1-.81*abs(r)**8);
        grid(lids,0x27191b,1,2,(u,v)=>{
          const dx=(u-.5)*(.00156-.00143*v)+sweep*length*v;
          const place=(y,bulge,angle)=>{
            const pos=point(y,height+bulge*arch);
            pos[0]+=dx;
            pos[1]+=length*v*(angle+.41*v);
            pos[2]+=length*v*.881;
            return pos;
          };
          lids.morph.push(...place(mix(top,bottom,.771)-.001,.0021,-.923));
          lids.wince.push(...place(mix(top,base-.001,.376),.0011,-.42));
          return [...place(top,0,-.213),.163,.5+a/PI,.429];
        },false);
      }
    }
    // Moist inner corner catches the key even in shadow.
    const corner=orbit(sign===1?.079:.921);
    h.jewel(features,0x884531,corner.point(corner.base-.0002,.004),.0038,.0021,.0017,8,5);
  }
  h.lids=lids;
  h.iris=texture;
}

// Capture only the live uniforms and weights after baking. Keeping the
// construction context here would retain every uncompressed mesh array.
export function eyeAnimation(h){
  const lid=h.lids.mesh.morphTargetInfluences,texture=h.iris;
  return (t,focus,blink,squint,wince,age,motion)=>{
    lid[0]=blink;
    lid[1]=(1-blink)*clamp(1.37*squint+.341*wince+.054*age+.037);
    // Quick saccades separated by longer fixations. During a duel the
    // pose solver gives the angular residual after the head has turned.
    const c=t*.89+.073*sin(t*2.39);
    const k=Math.floor(c),f=smooth((c-k)/.061);
    const idle=(1-focus*.946)*(motion?.duel?.118:1);
    const x=mix(sin(k*2.71),sin((k+1)*2.71),f)*.023*idle;
    const y=mix(cos(k*1.63),cos((k+1)*1.63),f)*.021*idle;
    const bearing=motion?.gazeX??0;
    const pitch=motion?.gazeY??.236*(motion?.aim??0);
    texture.offset.set(x-.225*Math.tanh(bearing*1.3),y-.301*Math.tanh(pitch*1.47)+.016*wince);
  };
}
