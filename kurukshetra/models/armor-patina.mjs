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
  [128, 127, 130, 128], true);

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
  float astraCavity=1.;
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
  vec4 fine=texture2D(astraAlloy,3.65*mill+.007*field.rb);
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
      recess=max(1.-smoothstep(.12,.44,vInlay.y),1.-smoothstep(.42,.96,vInlay.w));
    }
  #endif
  float patina=field.r-.5;
  float brush=field.g-.5;
  float pores=fine.r-.5;
  // A bare nick in the enamel exposes the warm substrate. Abrasion
  // accumulates on rolled edges, dark tarnish in sheltered seams.
  float scuff=clamp(.17+.91*lip+.48*brush-.26*patina,.08,1.);
  // Scored metal has a bright-polished lip next to a dark incision.
  float score=plate*scuff*smoothstep(.31,.68,field.g-field.r+.21*(fine.g-fine.r))*closeUp;
  float oxide=plate*(.26+.65*recess)*(1.-lip)*smoothstep(.052,.35,brush-.71*patina+.19*recess);
  vec3 brass=vec3(.64,.313,.098);
  vec3 bare=mix(diffuseColor.rgb*1.38,brass,.29*gold+.85*glaze);
  bare*=.71+.62*smoothstep(-.24,.21,pores+.43*patina);
  float ripple=.84*patina+.52*pores-.21*brush;
  diffuseColor.rgb*=clamp(1.+ripple*(.57*plate+.93*hide+.64*silk),.55,1.43);
  diffuseColor.rgb*=1.+plate*(.155*lip-.19*recess);
  diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.65,.49,.34),vec3(.46,.36,.22),gold),oxide);
  diffuseColor.rgb=mix(diffuseColor.rgb,bare,.82*score);
  // Broken twill reflects alternate threads. Fade both axes before their
  // pitch reaches one pixel so the tactical camera never sees a moire.
  vec2 weave=mill*vec2(96.,134.);
  vec2 quality=1.-smoothstep(vec2(.18),vec2(.48),fwidth(weave));
  vec2 strand=quality*cos(6.2831853*weave);
  float yarn=silk*mix(strand.x,strand.y,.5+.5*sin(2.0943951*(weave.x-weave.y)));
  diffuseColor.rgb*=1.+.154*yarn;
  float burnish=plate*(.36*brush+.17*(fine.g-.5)+.056*recess-.076*lip-.021*gold-.047*glaze);
  roughnessFactor=clamp(vAlloy.y+burnish+hide*(.28*brush+.057)
      +oxide*.149-score*.13+.047*yarn,.156,.91);
  float metal=vAlloy.x+plate*(.066+.024*lip-.19*glaze);
  metalnessFactor=clamp(mix(metal,.84,score)*(1.-.34*oxide),0.,.957);
  astraHeight=((plate+.84*hide)*(.00171*(field.b-.5)+.00049*(fine.b-.5)-.00037*score)
              +.000071*yarn)*closeUp;
  #ifdef ASTRA_CHASED
    // Worked bronze has a tight rolled lip and a darker, rougher
    // shoulder. The exposed enamel shows a finer, shallower polish.
    // The large ochre lotus scroll is chased into gilding. A lower
    // relief in the coloured enamel has been filled with translucent dye.
    float chase=(field.a-.502)*closeUp;
    float border=(gold+.42*glaze)*(1.-.76*lip);
    float cut=max(-chase,0.)*border;
    float ridge=max(chase,0.)*border;
    float contact=clamp(plate*recess+cut*.87,0.,1.);
    float rubbed=plate*clamp(.72*lip+.24*patina+score,0.,1.);
    astraCavity=1.-.61*contact-.31*hide*recess;
    metalnessFactor=mix(metalnessFactor,.89,.46*rubbed);
    roughnessFactor=clamp(roughnessFactor+.064*contact+.042*glaze
        +.021*gold-.057*rubbed,.168,.92);
    diffuseColor.rgb*=1.-.13*plate-.14*glaze-.17*contact;
    diffuseColor.rgb*=1.+ridge*.95-cut*1.21;
    roughnessFactor=clamp(roughnessFactor+cut*.26-ridge*.15,.16,.92);
    astraHeight*=1.-.34*plate-.09*glaze;
    astraHeight+=.0029*chase*border;
    // Cut stones have a small bright table, deep core and a refracted
    // crescent opposite the key. The facet response follows the viewer.
    if(jewel>.5){
      vec3 N=normalize(vNormal);
      vec3 V=normalize(vViewPosition);
      vec3 ray=refract(-V,N,.578);
      vec3 pavilion=reflect(ray,N);
      float caustic=pow(max(0.,dot(pavilion,normalize(vec3(.39,-.62,.68)))),12.);
      float rim=pow(max(0.,1.-abs(dot(N,V))),2.);
      float facet=.82+.18*field.g;
      float fire=(.23+3.6*caustic)*facet+rim*.38;
      metalnessFactor=.18;
      roughnessFactor=.128;
      astraGlow*=.22+fire;
      diffuseColor.rgb*=.44+.32*fire;
    }
  #endif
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
      reflectedLight.indirectSpecular*=astraCavity;`)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance += diffuseColor.rgb * astraGlow;');
}
