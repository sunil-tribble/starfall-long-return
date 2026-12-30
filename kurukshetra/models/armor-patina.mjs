// A compact version of Starfall's tools/alloy.mjs coating, roughness and
// height masks. A fourth channel keeps scoring separate from oxide so that a
// dark scratch can have a bright worn lip without bleaching the entire suit.
const T=globalThis.THREE;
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
    data[i++]=128+sheet*62+oxide*89+grit*18-pit*86;
    data[i++]=128+sheet*57-oxide*97+brush*56+grit*32+pit*87;
    data[i++]=128+brush*23+grit*29+oxide*41-pit*123;
    data[i++]=pit*162;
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

const varyings='varying vec3 vAlloy; varying vec3 vGrain, vCastNormal;\n';
const coating=`
  float roughnessFactor,metalnessFactor,astraHeight;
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
  float patina=field.r-.5;
  float brush=field.g-.5;
  float pores=fine.r-.5;
  float score=plate*smoothstep(.064,.41,field.a+.49*fine.a)*closeUp;
  float oxide=smoothstep(.114,.35,brush-.61*patina)*plate;
  vec3 base=diffuseColor.rgb;
  vec3 polished=mix(vec3(.29,.274,.224),base*1.34,.32);
  vec3 bare=mix(vec3(.073,.038,.018),polished,smoothstep(-.28,.21,pores+.58*patina));
  diffuseColor.rgb*=clamp(1.+(.93*patina+.63*pores-.32*brush)*(.77*plate+.65*silk),.46,1.46);
  diffuseColor.rgb*=mix(vec3(1.),vec3(.66,.514,.376),oxide);
  diffuseColor.rgb=mix(diffuseColor.rgb,bare,.86*score);
  // Broken twill reflects alternate threads. Fade both axes before their
  // pitch reaches one pixel so the tactical camera never sees a moire.
  vec2 weave=mill*vec2(96.,134.);
  vec2 quality=1.-smoothstep(vec2(.18),vec2(.48),fwidth(weave));
  vec2 strand=quality*cos(6.2831853*weave);
  float yarn=silk*mix(strand.x,strand.y,.5+.5*sin(2.0943951*(weave.x-weave.y)));
  diffuseColor.rgb*=1.+.154*yarn;
  roughnessFactor=clamp(vAlloy.y+plate*(.56*brush+.24*(fine.g-.5)+.035)
      +oxide*.127-score*.14+.047*yarn,.158,.91);
  metalnessFactor=clamp(mix(vAlloy.x,.816,score)*(1.-.38*oxide),0.,1.);
  astraHeight=(plate*(.00154*(field.b-.5)+.00042*(fine.b-.5)-.00038*score)+.000071*yarn)*closeUp;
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
  shader.vertexShader='attribute vec3 surface;\n'+varyings+shader.vertexShader.replace(
    '#include <begin_vertex>',`#include <begin_vertex>
    vGrain=position*clamp(length(modelMatrix[0].xyz),.31,1.);
    vCastNormal=normal;
    vAlloy=surface;`);
  shader.fragmentShader='uniform sampler2D astraAlloy;\n'+varyings+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',coating)
    .replace('#include <metalnessmap_fragment>','')
    .replace('#include <normal_fragment_maps>',relief)
    .replace('#include <emissivemap_fragment>','totalEmissiveRadiance += diffuseColor.rgb * vAlloy.z;');
}
