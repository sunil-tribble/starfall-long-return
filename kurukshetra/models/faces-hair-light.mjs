// The two halves of the atlas share a root-to-tip axis. The dense half
// shades the body of the hair. In the other half individual strands can
// separate, cross and fall away, including in the directional shadow pass.
const T=globalThis.THREE;
const {sin,cos,PI,min,max}=Math;
const clamp=x=>min(1,max(0,x));
let map;
function strandMap() {
  if(map)return map;
  const w=512,h=512,half=w/2,bytes=new Uint8ClampedArray(w*h*4);
  let seed=183;
  function random(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const shaft=Float32Array.from({length:half},()=>random());
  for(let j=0;j<h;j++)for(let i=0;i<half;i++){
    const v=j/h,u=i/half;
    const shift=2.4*sin(9*v+7*u)+1.4*cos(19*v+14*u)+.73*sin(7*v+44*u);
    const x=i+shift+half,t=x%1;
    const tone=shaft[(x|0)%half]*(1-t)+shaft[(x+1|0)%half]*t;
    const p=(i+w*j)*4;
    bytes[p]=68+148*tone+24*sin(x*.13)+21*sin(.56*x+2*v);
    bytes[p+1]=47+159*tone+36*cos(.225*x+8*v);
    bytes[p+2]=61+177*shaft[(x|0)%half];
    bytes[p+3]=255;
  }
  // Unequal bundles leave channels between locks at a viewing distance
  // where single fibers would all be averaged into one smooth surface.
  const centers=[.056,.128,.196,.303,.444,.505,.604,.718,.791,.891,.951];
  for(let i=0;i<80;i++){
    const cluster=i%centers.length;
    const u=centers[cluster]+(random()-.5)*.082,phase=random()*2*PI;
    const pitch=7+8*random(),lean=(random()-.5)*42;
    const streak=.5+.5*sin(7.126*cluster+1.37);
    const sheen=27+129*streak+93*random();
    const shift=132+74*sin(cluster*5.713)+91*(random()-.5),hue=random()*255;
    const start=.002+random()**2*.181,end=1-.31*random()**2;
    const edge=Math.abs(2*u-1);
    const width=(.724+random()*.86)*(1-.36*edge**4);
    for(let j=Math.floor(start*h);j<end*h;j++){
      const v=j/h;
      const wind=sin(PI*v)*(6*sin(8*v+9*u)+5*cos(pitch*v+phase)+2*sin(17*v+cluster));
      const x=half+half*(.5+(u-.5)*(.806+.12*sin(PI*v)))+wind+lean*v*v;
      const fade=clamp((v-start)*12)*clamp((end-v)*9);
      const r=width*fade;
      for(let k=Math.floor(x-r);k<x+r+1;k++) {
        if(k<half+2||k>w-3)continue;
        const p=4*(j*w+k);
        const a=clamp(r+.5-Math.abs(k-x))*fade;
        bytes[p]+=(sheen+sin(phase+v*19)*15-bytes[p])*a;
        bytes[p+1]+=(shift-bytes[p+1])*a;
        bytes[p+2]+=(hue-bytes[p+2])*a;
        bytes[p+3]+=(255-bytes[p+3])*a;
      }
    }
  }
  map=new T.DataTexture(new Uint8Array(bytes.buffer),w,h);
  map.name='Hair shafts and tips';
  map.generateMipmaps=map.needsUpdate=true;
  map.anisotropy=4;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  return map;
}

// Shifted cylindrical highlights. The cuticle reflects a narrow white
// lobe. Light scattered inside the shaft picks up the hair pigment.
const lighting=`
  vec3 strandTangent;
  vec3 fibers;
  float fringe;
  void illuminateHair( const in IncidentLight light, const in GeometricContext g,
                      const in PhysicalMaterial m, inout ReflectedLight reflected ) {
    vec3 H=normalize(light.direction+g.viewDir);
    float s=dot(strandTangent,H);
    float cosine=dot(g.normal,light.direction);
    float nl=saturate(.24+.76*cosine);
    float shift=.314*(fibers.g-.5);
    float first=s-.074-shift, second=s+.17-shift;
    float glint=exp2(-67.*first*first)*(.0017+.024*fibers.r*fibers.r);
    float scatter=exp2(-19.*second*second)*(.004+.041*fibers.b);
    float along=dot(light.direction,strandTangent);
    float wrap=sqrt(max(0.,1.-along*along));
    float backlight=pow(max(0.,dot(-light.direction,g.viewDir)),3.);
    float lightWidth=(.25+.75*nl)*wrap;
    reflected.directDiffuse+=light.color*m.diffuseColor*(.23*lightWidth+.029*backlight);
    vec3 tint=sqrt(max(m.diffuseColor,vec3(.00001)));
    reflected.directSpecular+=light.color*(vec3(glint)+mix(tint,vec3(.12),.42)*scatter)*lightWidth;
    reflected.directSpecular+=light.color*tint*backlight*(.006+.02*fibers.r+.022*fringe)*wrap;
    reflected.directSpecular+=light.color*vec3(.00038,.00039,.00046)*fringe*wrap;
  }
  #undef RE_Direct
  #define RE_Direct illuminateHair
`;
// Blend the smooth rest tangent with derivatives of the posed surface.
// The latter track both wind morphs and the moving jaw.
const sample=`
  vec4 shafts=texture2D(map,vUv);
  // Density survives mip filtering even after very fine strands
  // become subpixel. Undo the black padding before shading each fiber.
  fibers=clamp(shafts.rgb/max(shafts.a,.24),0.,1.);
  fringe=1.-shafts.a;
  vec2 u=vec2(dFdx(vUv.x),dFdy(vUv.x));
  vec3 tangent=u.y*dFdx(vViewPosition)-u.x*dFdy(vViewPosition);
  float handedness=u.x*dFdy(vUv.y)-u.y*dFdx(vUv.y);
  vec3 deformed=tangent*(handedness<0.?-1.:1.)*inversesqrt(max(dot(tangent,tangent),1.e-24));
  strandTangent=mix(vShaft,deformed,.14);
  strandTangent*=inversesqrt(max(dot(strandTangent,strandTangent),1.e-11));
  diffuseColor.rgb*=vec3(.21+1.81*fibers.r*fibers.r)*mix(vec3(.73,.94,1.21),vec3(.97,1.1,1.08),fibers.b);
  diffuseColor.a*=smoothstep(.13,.6,shafts.a);
`;
class HairMaterial extends T.MeshStandardMaterial {
  onBeforeCompile(shader) {
    shader.vertexShader='attribute vec3 shaft; varying vec3 vShaft;\n'+shader.vertexShader
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vShaft=normalMatrix*shaft;
        vShaft*=inversesqrt(max(dot(vShaft,vShaft),1.e-11));
      `);
    shader.fragmentShader='varying vec3 vShaft;\n'+shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+lighting)
      .replace('#include <map_fragment>',sample)
      .replace('#include <transmission_fragment>',`
        float silver=smoothstep(.047,.331,diffuseColor.r);
        float luminance=dot(diffuseColor.rgb,vec3(.31,.61,.08));
        totalDiffuse*=1.-silver*.452;
        totalDiffuse+=vec3(.087,.126,.155)*luminance*(1.-silver);
        totalSpecular-=.78*reflectedLight.indirectSpecular;
        #include <transmission_fragment>
      `);
  }
}

export function hairMaterial(batch){
  const m=new HairMaterial().copy(batch.material);
  m.map=strandMap();
  m.bumpMap=null;
  m.alphaTest=.37;
  m.side=T.DoubleSide;
  batch.material=m;
}
