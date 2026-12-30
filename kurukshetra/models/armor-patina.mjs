// A compact version of Starfall's tools/alloy.mjs coating, roughness and
// height masks. A fourth channel keeps scoring separate from oxide so that a
// dark scratch can have a bright worn lip without bleaching the entire suit.
const T=globalThis.THREE;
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

let tile;
function makeTile(){
  const size=512, mask=size-1;
  const data=new Uint8ClampedArray(size*size*4);
  let seed=0x51f0ac03;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const field=Float32Array.from({length:256*256},()=>2*random()-1);
  // Integer periods keep the opposite edges and every mip in register.
  function noise(x,y,w,h=w){
    const a=x/w,b=y/h,i=a|0,j=b|0,r=a-i,s=b-j;
    const u=r*r*(3-2*r),v=s*s*(3-2*s);
    const sx=(size/w-1)&255,sy=(size/h-1)&255;
    const x0=i&sx,x1=(i+1)&sx,y0=(j&sy)*256,y1=((j+1)&sy)*256;
    return (1-v)*((1-u)*field[y0+x0]+u*field[y0+x1])+v*((1-u)*field[y1+x0]+u*field[y1+x1]);
  }
  let i=0;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const sheet=.5*noise(x,y,128)+.33*noise(x,y,64)+.22*noise(x,y,32);
    const oxide=.41*noise(x+31,y+74,16,32)+.32*noise(x,y,8)+.24*noise(x,y,4)+.21*noise(x,y,2);
    const brush=.56*noise(x,y,64,2)+.44*noise(x,y,16,1);
    const grit=2*random()-1;
    const pit=Math.max(0,oxide+.51*grit-.591)*2.97;
    data[i++]=128+sheet*61+oxide*73+grit*17-pit*52;
    data[i++]=128+sheet*49-oxide*77+brush*72+grit*21+pit*43;
    data[i++]=128+noise(x,y,16)*48+brush*21+grit*11+oxide*23-pit*62;
    data[i++]=pit*27;
  }
  for(let row=0;row<127;row++){
    const u=random()*size,v=random()*size,angle=Math.PI*2*random();
    const count=1+Math.floor(5*random()**3),depth=.3+.7*random();
    for(let j=0;j<count;j++){
      const a=angle+.31*random(),dx=Math.cos(a),dy=Math.sin(a);
      const x=u+12*random(),y=v+12*random(),length=4+random()**2*65;
      let offset=0;
      for(let k=0;k<length;k++){
        offset+=.19*(random()-.5);
        const px=Math.round(x+k*dx-offset*dy),py=Math.round(y+k*dy+offset*dx);
        const p=((py&mask)*size+(px&mask))*4;
        const t=depth*Math.min(1,k*.28,(length-k)*.19)*(.64+.46*random());
        data[p]-=83*t;
        data[p+1]-=67*t;
        data[p+2]-=142*t;
        data[p+3]+=242*t;
        const edge=(((py+Math.round(dx))&mask)*size+((px-Math.round(dy))&mask))*4;
        data[edge]+=86*t;
        data[edge+2]+=77*t;
      }
    }
  }
  const tex=new T.DataTexture(new Uint8Array(data.buffer),size,size);
  tex.name='Astra alloy';
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.magFilter=T.LinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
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
  float scuff=clamp(.29+.91*lip+.62*brush-.41*patina,.14,1.);
  float score=plate*scuff*smoothstep(.062,.46,field.a+.38*fine.a)*closeUp;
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
    if(jewel>.5){
      metalnessFactor=.291;
      roughnessFactor=.135;
      astraGlow*=.38;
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
  shader.uniforms.astraAlloy={value:tile??=makeTile()};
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
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance += diffuseColor.rgb * astraGlow;');
}
