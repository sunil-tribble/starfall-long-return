import { field } from './surface-field.mjs';

// Shared by the armorer and the saddler. Order matches kind in the
// fragment shader. Keep the stock classification when a suit reuses it.
export function finishes({gold,plate,enamel,hide,stone,silk}){
  const classes=[gold,plate,enamel,hide,stone,silk];
  for(const [i,list] of classes.entries())for(const m of list)m.userData.craft=i+1;
}

export function burnish(piece,profile,steps){
  // Convex lip vs recessed crease from the change in profile slope.
  const exposure=profile.map(([y,x],i)=>{
    if(i===0||i===profile.length-1)return 181;
    const [h,r]=profile[i-1], [k,q]=profile[i+1];
    return 122+115*Math.sin(Math.atan2(x-r,y-h)-Math.atan2(q-x,k-y));
  });
  piece.userData.band=steps;
  piece.userData.rims=[...exposure,38,117];
}

// Keep the same GPU object while the atlas decodes. The flat height
// and mid-grey optical channels are neutral on every material class.
let tile;
const metalwork = () => tile ??= field(new URL('../art/metalwork.webp', import.meta.url),
  [128, 127, 128, 130], true);

export async function prepareMetalwork(renderer) {
  const texture = await metalwork().loaded;
  if (texture) renderer.initTexture(texture);
}

const varyings=`
varying vec3 vAlloy, vGrain, vCastNormal;
#ifdef ASTRA_CHASED
varying vec4 vInlay;
#endif
`;
const coating=`
  float roughnessFactor,metalnessFactor,astraHeight;
  float astraGlow=vAlloy.z;
  float astraCavity=1.,astraGlint;
  {
  // Local projections stick to a turning helmet or moving arm. Mipmap the
  // three projections independently before blending across curved seams.
  vec3 axis=abs(vCastNormal);
  axis*=axis;
  axis*=axis;
  axis/=max(1.e-6,axis.x+axis.y+axis.z);
  vec4 field=texture2D(astraAlloy,vGrain.zy+vec2(.393,.168))*axis.x
            +texture2D(astraAlloy,vGrain.xz+vec2(.649,.571))*axis.y
            +texture2D(astraAlloy,vGrain.xy)*axis.z;
  vec2 mill=vec2(.87*vGrain.x-.59*vGrain.z,.36*vGrain.x+vGrain.y+.28*vGrain.z);
  float footprint=length(fwidth(vGrain));
  float closeUp=1.-smoothstep(.0032,.037,footprint);
  float opaque=1.-smoothstep(.02,.32,vAlloy.z);
  float plate=opaque*smoothstep(.14,.47,vAlloy.x);
  float silk=opaque*(1.-smoothstep(.17,.34,vAlloy.x))*smoothstep(.55,.72,vAlloy.y);
  float lip=0., recess=0., gold=0., glaze=0., hide=0., jewel=0.;
  #ifdef ASTRA_CHASED
    float kind=floor(255.*vInlay.x+.5);
    gold=float(kind==1.);
    glaze=float(kind==3.);
    hide=float(kind==4.);
    jewel=float(kind==5.);
    if(kind>0.){
      plate=float(kind<=3.);
      silk=float(kind==6.);
      lip=smoothstep(.53,.91,vInlay.y);
      recess=max(1.-smoothstep(.12,.44,vInlay.y),1.-smoothstep(.36,.874,vInlay.w));
    }
  #endif
  // Use the last atlas tap for the direction of the mill on steel,
  // broad hammer marks on old gold and close grain on hide. Keep the
  // micro-scratches in the optical channels, out of the normal gradient.
  float hammer=gold*smoothstep(.268,.35,vAlloy.y);
  // Coarse finishing leaves shallow pits visible in the reflected
  // key. A smooth glaze or a nonmetallic shell fills those pits.
  float beaten=plate*smoothstep(.395,.42,vAlloy.y)*smoothstep(.38,.54,vAlloy.x);
  float sheet=plate*(1.-gold-glaze);
  float steel=sheet*smoothstep(.46,.77,vAlloy.x);
  float ceramic=sheet-steel;
  vec2 pitch=mix(vec2(.474),vec2(.136,1.57),steel+silk);
  vec4 tool=texture2D(astraAlloy,mill*mix(pitch,vec2(2.87),hide),2.54*hammer);
  float patina=field.r-.502;
  float brush=field.g-.498;
  float stroke=tool.a-.51;
  float stain=tool.r-.502;
  float height=field.a-.51;
  float rubbed=lip*(1.-recess);
  float crease=plate*recess;
  // The atlas records a groove as high polish, missing pigment and
  // negative relief. Separate its burnished burr from the darker cut.
  float incision=brush-patina-.49*height;
  float wear=plate*closeUp*clamp(.78+.61*rubbed-.55*recess,0.,1.);
  float score=wear*smoothstep(.226,.576,incision+.143*rubbed);
  float burr=wear*smoothstep(.212,.526,-incision);
  float oxide=plate*(.323+.43*recess)*(1.-lip)*smoothstep(.034,.225,-stain-.79*patina+.095*recess);
  vec3 bare=mix(diffuseColor.rgb*.219,vec3(.45,.249,.113),glaze);
  diffuseColor.rgb*=1.+plate*(.62*patina+.165*rubbed-.16*recess)
      +(.32*gold+.41*ceramic)*stain+hammer*.81*stroke+steel*.29*(tool.g-.498);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.38,.249,.17),oxide);
  diffuseColor.rgb=mix(diffuseColor.rgb,bare,score);
  diffuseColor.rgb*=1.+.63*burr+beaten*(1.37*patina-.49*brush);
  // Slub highlights travel across silk folds. Low-pass the twill before
  // the warp or weft drops below a pixel in tactical views.
  vec2 weave=mill*vec2(153.,202.);
  vec2 quality=1.-smoothstep(vec2(.18),vec2(.48),fwidth(weave));
  float yarn=0.;
  if(silk>0. && max(quality.x,quality.y)>0.){
    vec2 strand=quality*cos(6.2831853*weave);
    yarn=silk*mix(strand.x,strand.y,.5+.5*sin(2.0943951*(weave.x-weave.y)));
  }
  vec3 N=normalize(vNormal),V=normalize(vViewPosition);
  float grazing=1.-abs(dot(N,V));
  diffuseColor.rgb*=1.+silk*(.21*stain+.34*grazing*grazing)+.108*yarn;
  diffuseColor.rgb*=1.+hide*(.57*patina+.68*stain+.42*rubbed-.35*recess);
  // Tarnish scatters the reflected scene. Polishing along a raised
  // bevel breaks through this film and leaves a tighter moving glint.
  float polish=beaten*(.22*brush-.044)+plate*(.214*brush-.082*height+.094*recess-.099*rubbed)
    +hammer*(.31*stroke+.18*stain)+steel*.185*(tool.g-.498);
  roughnessFactor=vAlloy.y+polish+oxide*.261-.106*burr+.059*score
      +hide*(.24*brush-.132*rubbed)+silk*(.067*stain-.086*grazing)+.028*yarn;
  float metal=vAlloy.x+plate*(.043+.168*rubbed)-.052*glaze;
  metalnessFactor=clamp(mix(metal,.8,score)*(1.-.42*oxide),0.,1.);
  astraHeight=((.00053*plate+.00043*hammer+.00027*beaten+.00037*hide)*height
    +(.00067*hammer+.00019*steel+.000216*hide)*stroke
    -.000117*score+.000024*yarn)*closeUp;
  #ifdef ASTRA_CHASED
    // Keep chase work recessed in the gilding. The repeated die is
    // shallower under lacquer and wears away along the rolled lip.
    float chase=field.b-.502;
    chase*=smoothstep(.026,.091,abs(chase))*closeUp*(gold-.72*hammer*(1.-.67*beaten)+.16*glaze)*(1.-.86*lip);
    float cut=max(-chase,0.);
    astraCavity=1.-.63*min(1.,crease+cut)-.35*hide*recess;
    diffuseColor.rgb*=1.-.124*plate-.11*glaze+chase*1.45;
    roughnessFactor-=.19*chase;
    astraHeight+=.00073*chase;
    // Refraction lights the facets opposite the key. Each face
    // retains the pigment painted onto the cut stone.
    if(jewel>.5){
      vec3 pavilion=reflect(refract(-V,N,.578),N);
      float fire=.173*grazing*grazing;
      #if NUM_DIR_LIGHTS > 0
        vec3 light=directionalLights[0].direction;
        vec3 lobe=normalize(V-1.14*(light-dot(light,V)*V));
        fire+=pow(max(0.,dot(pavilion,lobe)),19.);
      #endif
      metalnessFactor=.074;
      roughnessFactor=.142;
      astraGlow=astraGlow*(.22+1.81*fire)+1.93*fire;
      diffuseColor.rgb*=.318+.963*fire;
    }else if(kind==0.&&astraGlow>0.){
      // A luminous cord has less optical depth at its edges. Leave
      // colour around the hot core even under the cinema exposure.
      float core=pow2(pow2(1.-grazing));
      astraGlow*=.12+1.13*core;
      diffuseColor.rgb*=.41+.59*core;
    }
  #endif
  roughnessFactor=clamp(roughnessFactor,.142,.914);
  astraGlint=plate*.15-beaten*.089+hide*.43+silk*.37+jewel*.14;
  }
`;

const relief=`
  // Reconstruct a surface gradient from the packed height. Converting the
  // slope to view space makes a scratch catch light as the part rotates.
  {
  vec3 dpdx=dFdx(-vViewPosition),dpdy=dFdy(-vViewPosition);
  vec3 tangent=cross(dpdy,normal),bitangent=cross(normal,dpdx);
  float area=dot(dpdx,tangent);
  vec3 slope=dFdx(astraHeight)*tangent+dFdy(astraHeight)*bitangent;
  float scale=length(dpdx)/max(1.e-6,length(dFdx(vGrain)));
  normal=normalize(normal-sign(area)*scale*slope/max(1.e-10,abs(area)));
  }
`;

export function patinate(shader){
  shader.uniforms.astraAlloy={value:metalwork().texture};
  shader.vertexShader=`attribute vec3 surface;
  #ifdef ASTRA_CHASED
    attribute vec4 inlay;
  #endif
  `+varyings+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
    vGrain=position*clamp(length(modelMatrix[0].xyz),.31,1.);
    #ifdef ASTRA_CHASED
      vInlay=inlay;
      vGrain+=inlay.z*vec3(.419,.673,1.119);
    #endif
    vCastNormal=normal;
    vAlloy=surface;`);
  shader.fragmentShader='uniform sampler2D astraAlloy;\n'+varyings+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',coating)
    .replace('#include <metalnessmap_fragment>','')
    .replace('#include <normal_fragment_maps>',relief)
    .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      // Vertex occlusion in the albedo alone leaves the sky reflected
      // full-strength inside metal sockets and under plate overhangs.
      reflectedLight.indirectSpecular*=astraCavity;
      // Give the directional key a soft shoulder without bleaching
      // polished gold or clipping the plate's coloured reflection.
      reflectedLight.directSpecular/=1.+astraGlint*max3(reflectedLight.directSpecular);`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance += diffuseColor.rgb * astraGlow;');
}
