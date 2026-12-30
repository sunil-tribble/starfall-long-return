// One linear atlas supplies all the heads with pores, roughness, tension
// folds and loose pigment. The still surface and the wrinkle layer share
// the same UVs, so even changing expressions stay registered with the skin.
const T=globalThis.THREE;
const {min,max,exp,abs}=Math;
const bell=(x,w)=>exp(-(x*x)/(w*w));
const sat=x=>min(1,max(0,x));
let atlas;
function skinAtlas() {
  if(atlas)return atlas;
  const width=768;
  const pixels=new Uint8ClampedArray(width*width*4);
  let seed=7821;
  function noise(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const knots=Float32Array.from({length:256**2},()=>noise()-.5);
  function texture(x,y,scale){
    const u=x/scale,v=y/scale,a=u|0,b=v|0;
    const i=a&255,j=(a+1)&255,k=(b&255)*256,l=((b+1)&255)*256;
    return (1-v+b)*(knots[i+k]*(1-u+a)+knots[j+k]*(u-a))+
      (v-b)*(knots[i+l]*(1-u+a)+knots[j+l]*(u-a));
  }
  for(let j=0;j<width;j++)for(let i=0;i<width;i++){
    const x=abs((i+.5)/width-.5),y=(j+.5)/width;
    const grain=noise()-.5;
    const grit=texture(i,j,2.86),stain=texture(i,j,21)+.41*texture(i,j,6);
    const forehead=bell(y-.612,.081)*bell(x,.235);
    const nose=bell(x,.064)*bell(y-.33,.13);
    const cheek=bell(y-.362,.083)*bell(x-.198,.096);
    const eye=bell(y-.467,.044)*bell(x-.149,.065);
    const lips=bell(x,.091)*bell(y-.182,.025);
    const age=.0036*stain+.0017*grit;
    const browRidge=bell(x-.029-.23*(y-.528)+age,.0049)*bell(y-.537,.047);
    const glabella=bell(y-.588+.139*x*x+age,.0045)*bell(x,.137);
    const orbit=bell(y-.428-.021*abs(x-.171)*8+age,.0038)*bell(x-.155,.078);
    const temple=bell(y-.45+.21*(x-.205)+age,.003)*bell(x-.226,.051);
    const cheekFold=bell(x-.088-.248*(.27-y)+age,.0044)*bell(y-.211,.058);
    const wrinkles=min(1,browRidge+.31*glabella+.47*orbit+.33*temple+.57*cheekFold);
    const oil=sat(.35*forehead+.87*nose+.456*cheek+.47*eye+.84*lips);
    const pore=sat((grain+.775*grit-.376)*3.25);
    const height=141+45*grain+24*grit+16*stain-126*pore-37*wrinkles;
    const dust=.07+sat((stain*.648+grit*.38+grain*.176+.053)*1.74)*
      (.38+.49*cheek+.18*forehead-.23*lips);
    const offset=4*(j*width+i);
    pixels[offset]=height;
    pixels[offset+1]=221+45*grit+30*grain+34*stain-65*oil+9*pore;
    pixels[offset+2]=wrinkles*237;
    pixels[offset+3]=dust*236;
  }

  // Tiny beads of perspiration collect beneath the hairline and follow a
  // few isolated tracks down the temples. The normal and gloss move together.
  for(let i=0;i<141;i++){
    const temple=i%3!==0;
    const cx=width*(.5+(i%2?1:-1)*(temple?.155+.12*noise():.053+.134*noise()));
    const cy=width*(temple?.304+.351*noise():.566+.132*noise());
    const r=.51+2.06*noise()**3,dy=r*(1+.586*noise());
    for(let j=-5;j<=5;j++)for(let k=-4;k<=4;k++){
      const x=Math.floor(cx)+k,y=Math.floor(cy)+j;
      const d=(x-cx)**2/(r*r)+(y-cy)**2/(dy*dy);
      if(d>=1)continue;
      const t=(1-d)**.62,p=4*(y*width+x);
      pixels[p]+=t*126;
      pixels[p+1]-=t*161;
      pixels[p+3]*=1-t;
    }
  }
  atlas=new T.DataTexture(new Uint8Array(pixels.buffer),width,width);
  atlas.name='Skin detail';
  atlas.generateMipmaps=atlas.needsUpdate=true;
  atlas.magFilter=T.LinearFilter;
  atlas.minFilter=T.LinearMipmapLinearFilter;
  return atlas;
}

const surface=`
  vec4 skinSample=texture2D(roughnessMap,vUv);
  vec4 fineSample=texture2D(roughnessMap,fract(vUv*2.88+vec2(skinStress.y,.17)));
  float detail=1.-smoothstep(.0017,.019,length(fwidth(vUv)));
  float strain=skinSample.b*(.24+skinStress.x*.72);
  float dust=(.52*skinSample.a+.48*fineSample.a)*skinStress.z;
  float pores=(skinSample.r-.5)*.69+(fineSample.r-.5)*.43;
  float roughnessFactor=clamp(roughness*skinSample.g+detail*(dust*.15-.079*pores),.224,.91);
  float skinBrightness=dot(diffuseColor.rgb,vec3(.30,.57,.13));
  float skinMask=smoothstep(.008,.064,skinBrightness)*(1.-smoothstep(.58,.92,skinBrightness));
  float detailAmount=detail*skinMask;
  diffuseColor.rgb*=1.+detailAmount*(.54*pores-.43*strain-.047);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.318,.172,.073),dust*detailAmount*.20);
  float tension=skinSample.r+.17*fineSample.r-.713*strain;
`;
const contours=`
  // Screen derivatives make the height solve independent of whether the
  // rig is carrying the armory's unit scale or the mass battlefield scale.
  vec2 dh=vec2(dFdx(tension),dFdy(tension));
  normal=perturbNormalArb(-vViewPosition,normal,dh*skinUnit*detail,faceDirection);
`;
const scatter=`
  float wrap=1.-max(0.,dot(geometry.normal,geometry.viewDir));
  float warm=skinMask*(.036+.14*wrap*wrap);
  totalDiffuse+=diffuseColor.rgb*vec3(1.,.473,.338)*warm;
`;
// finishCairn clones every material for the ambient-occlusion pass. The
// clone must keep both its shader and the expression controller's uniform.
export class SkinMaterial extends T.MeshStandardMaterial {
  copy(original) {
    super.copy(original);
    this.stress=original.stress;
    return this;
  }
  onBeforeCompile(shader) {
    shader.uniforms.skinStress={value:this.stress};
    shader.vertexShader='varying float skinUnit;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skinUnit=.00093*length(modelMatrix[0].xyz);
    `);
    shader.fragmentShader='varying float skinUnit;\nuniform vec3 skinStress;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',surface)
      .replace('#include <normal_fragment_maps>',contours)
      .replace('#include <transmission_fragment>',scatter+'\n#include <transmission_fragment>');
  }
}
export function complexionMaterial(material,id){
  material.roughness=.723;
  material.bumpScale=.00013;
  material.bumpMap=material.roughnessMap=skinAtlas();
  const variant=(id[0]==='K'?97:37)+Number(id.slice(1))*211;
  const veil=id==='P16'?.21:id==='P13'||id==='K13'?1:.76;
  const stress=new T.Vector3(.13,(variant%73)/73,veil);
  material.stress=stress;
  return stress;
}
