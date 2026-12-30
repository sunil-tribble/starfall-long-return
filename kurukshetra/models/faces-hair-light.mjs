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
    // Gaps along the first few millimetres break up the solid edge of
    // the undercoat. Group short follicles under longer combed locks.
    const threshold=.017+.031*shaft[(x|0)%half]+.014*sin(x*.519)+.009*cos(x*.227);
    const opacity=clamp((v-threshold)*14);
    bytes[p]=(66+121*tone+32*sin(x*.147)+28*sin(.41*x+4*v))*opacity;
    bytes[p+1]=(74+106*tone+31*cos(.225*x+8*v))*opacity;
    bytes[p+2]=(75+147*tone)*opacity;
    bytes[p+3]=255*opacity;
  }
  // Unequal bundles leave channels between locks at a viewing distance
  // where single fibers would all be averaged into one smooth surface.
  const centers=[.056,.128,.196,.303,.444,.505,.604,.718,.791,.891,.951];
  for(let i=0;i<80;i++){
    const cluster=i%centers.length;
    const u=centers[cluster]+(random()-.5)*.082,phase=random()*2*PI;
    const pitch=7+8*random(),lean=(random()-.5)*42;
    const streak=.5+.5*sin(7.126*cluster+1.37);
    const sheen=51+82*streak+87*random();
    const shift=127+47*sin(cluster*5.713)+53*(random()-.5),hue=58+random()*157;
    const start=.002+random()**2*.181,end=1-.31*random()**2;
    const edge=Math.abs(2*u-1);
    const width=(1.037+random()*.692)*(1-.53*edge**3);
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
  float fringe, resolved;
  void illuminateHair( const in IncidentLight light, const in GeometricContext g,
                      const in PhysicalMaterial m, inout ReflectedLight reflected ) {
    vec3 H=normalize(light.direction+g.viewDir);
    float s=dot(strandTangent,H);
    float cosine=dot(g.normal,light.direction);
    // Face orientation reverses when a curved sheet turns edge on.
    // Weight the broad pigment lobe by the cylinder, not the ribbon.
    float nl=vStroke.z>1.5 ? .62 : saturate(.473+.527*cosine);
    float shift=.187*(fibers.g-.5);
    float first=s-.061-shift, second=s+.146+shift*.62;
    // Subpixel fibres share a broader, lower lobe. This keeps a highlight
    // travelling along a lock from breaking into flashing individual points.
    float glint=exp2(-(24.+26.*resolved)*first*first)*(.0038+.012*fibers.r)*(.74+.26*resolved);
    float scatter=exp2(-13.*second*second)*(.011+.031*fibers.b);
    float along=dot(light.direction,strandTangent);
    float wrap=sqrt(max(0.,1.-along*along));
    float backlight=pow(max(0.,dot(-light.direction,g.viewDir)),3.);
    float lightWidth=(.19+.81*nl)*wrap;
    reflected.directDiffuse+=light.color*m.diffuseColor*(.23*lightWidth+.029*backlight);
    vec3 tint=sqrt(max(m.diffuseColor,vec3(.00001)));
    reflected.directSpecular+=light.color*(vec3(.94,.98,1.)*glint+tint*vec3(1.31,.88,.63)*scatter)*lightWidth;
    reflected.directSpecular+=light.color*tint*backlight*(.024+.048*fibers.r+.052*fringe)*wrap;
    reflected.directSpecular+=light.color*vec3(.00038,.00039,.00046)*fringe*wrap;
  }
  #undef RE_Direct
  #define RE_Direct illuminateHair
`;
// Blend the smooth rest tangent with derivatives of the posed surface.
// The latter track both wind morphs and the moving jaw.
const sample=`
  vec4 shafts=texture2D(map,vUv);
  // UV values at multisample edges can extrapolate beyond the atlas.
  // Carry the type from the vertex, independent of that extrapolation.
  bool single=vStroke.z>1.5;
  if(single)shafts=vec4(.52,.47,.49,1.);
  // Density survives mip filtering even after very fine strands
  // become subpixel. Undo the black padding before shading each fiber.
  fibers=clamp(shafts.rgb/max(shafts.a,.24),0.,1.);
  fringe=1.-shafts.a;
  vec2 u=vec2(dFdx(vUv.x),dFdy(vUv.x));
  vec3 tangent=u.y*dFdx(vViewPosition)-u.x*dFdy(vViewPosition);
  float handedness=u.x*dFdy(vUv.y)-u.y*dFdx(vUv.y);
  vec3 deformed=tangent*(handedness<0.?-1.:1.)*inversesqrt(max(dot(tangent,tangent),1.e-24));
  strandTangent=mix(vShaft,deformed,single ? 0. : .26);
  strandTangent*=inversesqrt(max(dot(strandTangent,strandTangent),1.e-11));
  float tone=.37+1.17*fibers.r*fibers.r;
  diffuseColor.rgb*=tone*mix(vec3(.74,.89,1.21),vec3(1.04,1.06,1.0),fibers.b);
  float covered=clamp(vStroke.y+.5-abs(vStroke.x),0.,1.);
  covered=min(covered,2.*vStroke.y);
  // End-on cards and tips can become narrower than a single pixel.
  // Account for their projected width before sampling sharp highlights.
  float cardWidth=.5*inversesqrt(max(dot(u,u),1.e-10));
  resolved=single ? smoothstep(.11,.67,vStroke.y) : smoothstep(.34,9.,cardWidth);
  float margin=.5-abs(vUv.x*2.-1.5);
  float body=smoothstep(.087,.724,shafts.a);
  if(vStroke.z>.5){
    float span=smoothstep(0.,.81,margin*cardWidth);
    float tip=1.-smoothstep(.748,.982,vUv.y);
    body*=span*tip;
  }
  // Avoid a comb of ink-black cut ends at the forehead. Above the root
  // the same strand regains its full pigment before it catches the rim.
  float pigment=.24+.76*smoothstep(.045,.284,vUv.y);
  diffuseColor.a*=single?covered*pigment:body;
`;
// Prefilter the finest hair in screen space. The profile is the overlap
// of a strand with a pixel footprint, not a cutoff at the pixel center.
const widen=`
  #include <project_vertex>
  vStroke=vec3(0.,1.,step(.5,uv.x));
  if(uv.x>1.){
    float side=sign(uv.x-1.5);
    float radius=(abs(uv.x-1.5)-.001)*.03125;
    float scale=length(modelViewMatrix[1].xyz)*projectionMatrix[1][1]/gl_Position.w;
    float projected=radius*scale*.5*hairViewport.w;
    vec2 d=mvPosition.xy*vShaft.z-mvPosition.z*vShaft.xy;
    vec2 crosswise=vec2(-d.y,d.x)*inversesqrt(max(dot(d,d),1.e-16));
    float reach=side*(projected+.54);
    gl_Position.xy+=crosswise*(reach*gl_Position.w*2.)/hairViewport.zw;
    vStroke=vec3(reach,projected,2.);
  }
`;
class HairMaterial extends T.MeshStandardMaterial {
  viewport=new T.Vector4();
  onBeforeRender(renderer) {
    renderer.getCurrentViewport(this.viewport);
  }
  onBeforeCompile(shader) {
    shader.uniforms.hairViewport={value:this.viewport};
    shader.vertexShader='uniform vec4 hairViewport; varying vec3 vStroke; attribute vec3 shaft; varying vec3 vShaft;\n'+shader.vertexShader
      .replace('#include <project_vertex>',widen)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vShaft=normalMatrix*shaft;
        vShaft*=inversesqrt(max(dot(vShaft,vShaft),1.e-11));
      `);
    shader.fragmentShader='varying vec3 vStroke; varying vec3 vShaft;\n'+shader.fragmentShader
      .replace('#include <alphatest_fragment>', 'if(diffuseColor.a<.036)discard;')
      .replace('#include <output_fragment>', 'gl_FragColor=vec4(outgoingLight,diffuseColor.a);')
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+lighting)
      .replace('#include <map_fragment>',sample)
      .replace('#include <transmission_fragment>',`
        float silver=smoothstep(.047,.331,diffuseColor.r);
        float luminance=dot(diffuseColor.rgb,vec3(.31,.61,.08));
        totalDiffuse*=1.-silver*.47;
        totalDiffuse+=vec3(.125,.137,.162)*luminance*(1.-silver);
        totalSpecular-=.78*reflectedLight.indirectSpecular;
        #include <transmission_fragment>
      `);
  }
}

export function hairMaterial(batch){
  const m=new HairMaterial().copy(batch.material);
  m.map=strandMap();
  m.bumpMap=null;
  // Shadow maps need only the body of the lock. Fractional coverage
  // in the color pass preserves the existing opaque depth and alpha.
  m.alphaTest=.37;
  m.blending=T.CustomBlending;
  m.blendSrc=T.SrcAlphaFactor;
  m.blendDst=T.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha=T.ZeroFactor;
  m.blendDstAlpha=T.OneFactor;
  m.side=T.DoubleSide;
  batch.material=m;
}
