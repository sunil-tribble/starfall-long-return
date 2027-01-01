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
  // Store cuticle gloss, tilt and pigment independently. If a blond
  // streak always has the same tilt it catches a light in one solid band.
  const shaft=Float32Array.from({length:half},()=>random());
  const tilt=Float32Array.from({length:half},()=>random());
  for(let j=0;j<h;j++)for(let i=0;i<half;i++){
    const v=j/h,u=i/half;
    const shift=2.4*sin(9*v+7*u)+1.4*cos(19*v+14*u)+.73*sin(7*v+44*u);
    const x=i+shift+half,t=x%1;
    const tone=shaft[(x|0)%half]*(1-t)+shaft[(x+1|0)%half]*t;
    const p=(i+w*j)*4;
    // Gaps along the first few millimetres break up the solid edge of
    // the undercoat. Group short follicles under longer combed locks.
    const threshold=.006+.018*shaft[(x|0)%half]+.004*sin(x*.519)+.003*cos(x*.227);
    const opacity=clamp((v-threshold)*(7.4+7*tilt[(x|0)%half]));
    const rake=tilt[(x|0)%half]*(1-t)+tilt[(x+1|0)%half]*t;
    // A bend exposes a short section of a bundle to the sun. Keep its
    // reflection travelling independently of the dark melanin streaks.
    const facing=.47+.24*sin(x*.179+18*v)+.19*cos(x*.073-29*v)+.21*sin(x*.389+63*v);
    bytes[p]=min(255,31+68*tone+213*facing*facing)*opacity;
    bytes[p+1]=(62+131*rake+38*cos(.225*x+8*v)+24*sin(.41*x-59*v))*opacity;
    bytes[p+2]=(92+83*tone+44*sin(.099*x+v*1.68))*opacity;
    bytes[p+3]=255*opacity;
  }
  // Unequal bundles leave channels between locks at a viewing distance
  // where single fibers would all be averaged into one smooth surface.
  const centers=[.056,.128,.196,.303,.444,.505,.604,.718,.791,.891,.951];
  for(let i=0;i<104;i++){
    const cluster=i%centers.length;
    const u=centers[cluster]+(random()-.5)*.063,phase=random()*2*PI;
    const pitch=7+8*random(),lean=(random()-.5)*42;
    const streak=.5+.5*sin(7.126*cluster+1.37);
    const sheen=45+68*streak+108*random();
    const shift=127+57*sin(cluster*5.713)+94*(random()-.5),hue=48+random()*176;
    const start=.002+random()**2*.233,end=1-.389*random()**2;
    const edge=Math.abs(2*u-1);
    const width=(.58+random()*.995)*(1-.57*edge**3);
    for(let j=Math.floor(start*h);j<end*h;j++){
      const v=j/h;
      const curl=cos(pitch*v+phase);
      // Short bends split off the parent wave before it turns. Keep
      // their position in the atlas so moving a lock carries its grain.
      const bend=sin(29*v+phase+1.8*curl);
      const kink=cos(68*v+phase+1.1*bend);
      const wind=(.43+.57*sin(PI*v))*(8*sin(8*v+9*u)+5.8*curl+10*sin(17*v+cluster)+3.6*bend+1.4*kink);
      const x=half+half*(.5+(u-.5)*(.806+.12*sin(PI*v)))+wind+lean*v*v;
      const fade=clamp((v-start)*9)*clamp((end-v)*6.9);
      const r=width*fade*(1+.22*curl+.23*bend);
      // Vary the exposed length even within a single clump. A fixed
      // gloss for a whole fiber draws a continuous line in rim light.
      const facing=.42+.26*sin(phase+v*pitch*2.4)+.23*cos(7*cluster-14*v)+.13*bend+.18*kink;
      const shine=min(255,16+sheen*(.11+2.24*facing*facing));
      const ripple=67*sin(28*v+cluster*.74)+43*kink;
      const incline=max(0,min(255,shift+42*curl+ripple));
      for(let k=Math.floor(x-r);k<x+r+1;k++) {
        if(k<half+2||k>w-3)continue;
        const p=4*(j*w+k);
        const a=clamp(r+.5-Math.abs(k-x))*fade;
        bytes[p]+=(shine-bytes[p])*a;
        bytes[p+1]+=(incline-bytes[p+1])*a;
        bytes[p+2]+=(hue*(.88+.17*bend)-bytes[p+2])*a;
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
  vec3 strandTangent, tint, transmittedTint;
  float tilt, gloss, sharpness, pigmentScatter, fiberTransmission;
  void illuminateHair( const in IncidentLight light, const in GeometricContext g,
                      const in PhysicalMaterial m, inout ReflectedLight reflected ) {
    float view=dot(light.direction,g.viewDir);
    // A backlit shaft has no unique half-vector at exact opposition.
    // Keep its response finite as the sun crosses the camera axis.
    vec3 H=(light.direction+g.viewDir)*inversesqrt(max(.018,2.+2.*view));
    float s=dot(strandTangent,H);
    float cosine=dot(g.normal,light.direction);
    // Face orientation reverses when a curved sheet turns edge on.
    // Weight the broad pigment lobe by the cylinder, not the ribbon.
    float nl=vStroke.z>1.5 ? .68 : .57+.43*cosine;
    float first=s-.053-tilt, second=s+.143+tilt*.92;
    float glint=exp2(-sharpness*first*first)*gloss;
    float scatter=exp2(-18.*second*second);
    float along=dot(light.direction,strandTangent);
    float wrap=sqrt(max(0.,1.-along*along));
    float back=max(0.,.32-.68*view);
    // Transmission follows the fiber. The side of a wave that
    // turns away from the light falls back into the body of the lock.
    float through=back*back*fiberTransmission*(.23+1.98*scatter*scatter);
    #ifdef PORTRAIT_HAIR
      // At the skin a strand sees half the sky. Flying lengths clear
      // the shadow of the head and can glow on either side of it.
      wrap*=mix(smoothstep(-.36,.24,cosine),1.,vStroke.w);
    #endif
    vec3 radiance=light.color*wrap;
    reflected.directDiffuse+=radiance*m.diffuseColor*(.177*nl);
    reflected.directSpecular+=radiance*(glint*(nl+.17*back)
      +tint*(nl*scatter*pigmentScatter)+transmittedTint*through);
  }
  #undef RE_Direct
  #define RE_Direct illuminateHair
`;
// Blend the smooth rest tangent with derivatives of the posed surface.
// The latter track both wind morphs and the moving jaw.
const sample=`
  // UV values at multisample edges can extrapolate beyond the atlas.
  // Carry the type from the vertex, independent of that extrapolation.
  bool single=vStroke.z>1.5;
  // The two triangles of a taper have different transverse slopes.
  // Interpolate physical distance and width, then divide here so the
  // grain runs across their shared diagonal without changing direction.
  float lane=single ? vUv.x : vUv.x/max(vStroke.y,1.e-5);
  // Filter a little beyond the pixel on sheets so a turn of the head
  // does not flash individual strands. Singles get analytic coverage.
  vec4 shafts=texture2D(map,vec2(lane,single ? .19+.81*vUv.y : vUv.y),single ? 0. : .27);
  // Density survives mip filtering even after very fine strands
  // become subpixel. Undo the black padding before shading each fiber.
  vec3 fibers=clamp(shafts.rgb/max(shafts.a,.17),0.,1.);
  float fringe=single ? 1. : 1.-shafts.a*(1.-.39*vStroke.z);
  // For fine strands only the projected stroke has a transverse
  // coordinate. Atlas U on a flyaway runs along the centerline.
  float across=single ? vStroke.x : lane;
  vec2 u=vec2(dFdx(across),dFdy(across));
  vec3 tangent=u.y*dFdx(vViewPosition)-u.x*dFdy(vViewPosition);
  float handedness=u.x*dFdy(vUv.y)-u.y*dFdx(vUv.y);
  vec3 deformed=tangent*(handedness<0.?-1.:1.)*inversesqrt(max(dot(tangent,tangent),1.e-24));
  // The undercoat is fixed to the head. Screen derivatives there would
  // break the continuous tangent into flat, polygon-sized highlights.
  strandTangent=mix(vShaft,deformed,.23*step(.5,vStroke.z));
  strandTangent*=inversesqrt(max(dot(strandTangent,strandTangent),1.e-11));
  float tone=.184+1.034*fibers.b*fibers.b+.711*fibers.r;
  diffuseColor.rgb*=tone*mix(vec3(.79,.94,1.05),vec3(1.08,1.13,.87),fibers.b);
  float covered=clamp(vStroke.y+.5-abs(vStroke.x),0.,1.);
  covered=min(covered,2.*vStroke.y);
  // End-on cards and tips can become narrower than a single pixel.
  // Account for their projected width before sampling sharp highlights.
  float cardWidth=.5*inversesqrt(max(dot(u,u),1.e-10));
  float resolved=single ? smoothstep(.11,.77,vStroke.y) : smoothstep(.53,21.,cardWidth);
  // Broaden the cuticle reflection before its footprint disappears.
  // Calculate the lobe properties once for all lights in the shot.
  tilt=(.23+.33*resolved)*(fibers.g-.5);
  sharpness=31.+41.*resolved;
  float polish=fibers.r*fibers.r;
  if(single)polish*=1.46;
  float exposure=vStroke.w;
  gloss=(.0017+.064*polish)*(.41+.59*resolved)*(.66+.34*exposure);
  gloss*=mix(.45,1.,step(.5,vStroke.z));
  pigmentScatter=(.006+.031*fibers.b)*(.33+1.91*polish)*(.38+.62*exposure);
  fiberTransmission=(.014+.038*fringe+.019*fringe*vUv.y)*(.078+2.24*polish)*(.057+.99*exposure);
  float body=smoothstep(.108,.785,shafts.a);
  if(vStroke.z>.5&&!single){
    // A lock can use a different slice of the atlas on each sheet.
    // Feather at the physical edge, even when that slice cuts a fiber.
    float margin=.5-abs(vStroke.x/max(vStroke.y,1.e-5));
    float span=smoothstep(0.,1.2,margin*cardWidth);
    float tip=1.-smoothstep(.723+.08*max(hairSheen,0.),.994,vUv.y);
    body*=span*tip*(1.-(.24-.19*max(hairSheen,0.))*vUv.y);
  }
  // Avoid a comb of ink-black cut ends at the forehead. Above the root
  // the same strand regains its full pigment before it catches the rim.
  float pigment=.23+.77*smoothstep(.045,.284,vUv.y);
  pigment*=.71+.29*smoothstep(.03,.66,vStroke.w+.37*resolved);
  diffuseColor.a*=single?covered*pigment:body;
`;
// Prefilter the finest hair in screen space. The profile is the overlap
// of a strand with a pixel footprint, not a cutoff at the pixel center.
const widen=`
  #include <project_vertex>
  float exposure=1.;
  #ifdef PORTRAIT_HAIR
    // The skull occludes the backlight near the eyebrows, temples and
    // roots. Estimate clearance in head space once per posed vertex.
    vec3 shell=(transformed-vec3(0.,.49,-.015))*vec3(2.83,1.98,2.51);
    exposure=smoothstep(1.05,1.77,dot(shell,shell));
    // The chin curves under the jaw. A hanging beard still presents
    // its front surface to the key light below that turn.
    shell.y=max(shell.y,-.41);
    vNormal=normalize(normalMatrix*shell);
  #endif
  vStroke=vec4(0.,1.,step(.5,uv.x),exposure);
  if(uv.x>1.){
    float side=sign(uv.x-1.5);
    float radius=(abs(uv.x-1.5)-.001)*.03125;
    // Neighbours must not catch identical glints, even where they
    // cross. The rest tangent length carries the root's atlas lane.
    vUv.x=length(shaft);
    float scale=length(modelViewMatrix[1].xyz)*projectionMatrix[1][1]/gl_Position.w;
    // Feather the widest flyaways without thinning the short stubble.
    float projected=min(radius,.00041+.39*radius)*scale*.5*hairViewport.w;
    vec2 d=mvPosition.xy*vShaft.z-mvPosition.z*vShaft.xy;
    vec2 crosswise=vec2(-d.y,d.x)*inversesqrt(max(dot(d,d),1.e-16));
    float reach=side*(projected+.54);
    gl_Position.xy+=crosswise*(reach*gl_Position.w*2.)/hairViewport.zw;
    vStroke=vec4(reach,projected,2.,exposure);
  }else if(uv.x>.5){
    vStroke.y=length(shaft);
    vStroke.x=(step(.75,uv.x)-.5)*vStroke.y;
    vUv.x*=vStroke.y;
  }
`;
class HairMaterial extends T.MeshStandardMaterial {
  viewport=new T.Vector4();
  hairSheen=0;
  // The volume bake clones each material. r147 resets standard defines
  // during copy, so carry the head shadow through that clone as well.
  copy(source) {
    super.copy(source);
    this.hairSheen=source.hairSheen??0;
    if(source.defines.PORTRAIT_HAIR)this.defines.PORTRAIT_HAIR=1;
    return this;
  }
  onBeforeRender(renderer) {
    renderer.getCurrentViewport(this.viewport);
    // The cinema lens needs the uncovered fraction of each hair pixel.
    // Multiply it over successive sheets, preserving normal canvas alpha.
    this.blendDstAlpha=renderer.getRenderTarget()?.texture.userData.hairTransmission
      ?T.OneMinusSrcAlphaFactor:T.OneFactor;
  }
  onBeforeCompile(shader) {
    shader.uniforms.hairViewport={value:this.viewport};
    shader.uniforms.hairSheen={value:this.hairSheen};
    shader.vertexShader='uniform vec4 hairViewport; varying vec4 vStroke; attribute vec3 shaft; varying vec3 vShaft;\n'+shader.vertexShader
      .replace('#include <project_vertex>',widen)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vShaft=normalMatrix*shaft;
        vShaft*=inversesqrt(max(dot(vShaft,vShaft),1.e-11));
      `);
    shader.fragmentShader='uniform float hairSheen; varying vec4 vStroke; varying vec3 vShaft;\n'+shader.fragmentShader
      // Very faint tips otherwise stamp full-resolution background pixels
      // into the foreground depth used by the battle camera.
      .replace('#include <alphatest_fragment>', 'if(diffuseColor.a<.077)discard;')
      .replace('#include <output_fragment>', 'gl_FragColor=vec4(outgoingLight,diffuseColor.a);')
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+lighting)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        #ifdef PORTRAIT_HAIR
          // The shell normal is always outward, including the reverse
          // side of a hair card as seen through a moving lock.
          normal*=faceDirection;
        #endif
      `)
      .replace('#include <map_fragment>',sample)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // The warm secondary reflection weakens as the hair loses
        // pigment. A silver beard transmits nearly the color of the sky.
        float grey=smoothstep(.036,.216,diffuseColor.r);
        #ifdef PORTRAIT_HAIR
          // Silver flyaways transmit part of the background even at
          // full coverage. Dyed horsehair keeps its original opacity.
          if(vStroke.z>.5)diffuseColor.a*=1.-grey*exposure*(single ? .32 : .17);
        #endif
        // Skin and close-packed roots block the grazing reflection.
        // Leave a broad brown return there. A loose curl can catch a
        // much brighter rim as it clears the head.
        float loose=max(hairSheen,0.);
        float lightAccess=exposure*exposure;
        gloss*=1.+(single ? .18 : -.14)*hairSheen;
        gloss*=mix(1.,single ? .13+.56*lightAccess : .48+.59*exposure,loose);
        pigmentScatter*=1.+hairSheen*(.68+loose*(1.29*exposure-.52));
        fiberTransmission*=1.+hairSheen*(.98+loose*(.73*exposure-.36));
        tint=sqrt(max(diffuseColor.rgb,vec3(.00001)))*
          mix(mix(vec3(1.31,1.02,.94),vec3(1.84,.99,.53),hairSheen),vec3(.74,.83,.94),grey);
        // Light crossing pigmented hair loses more blue than light
        // reflected off the cuticle. Silver strands keep the sky tint.
        transmittedTint=tint*mix(vec3(1.),vec3(1.69,1.27,.87),max(hairSheen,0.)*(1.-grey));
      `)
      .replace('#include <transmission_fragment>',`
        float silver=smoothstep(.047,.331,diffuseColor.r);
        float luminance=dot(diffuseColor.rgb,vec3(.31,.61,.08));
        totalDiffuse*=(1.-silver*.51)*(.77+.23*vStroke.w);
        totalDiffuse+=vec3(.125,.137,.162)*luminance*(1.-silver);
        // Light through separated fibers also picks up the local sky.
        totalDiffuse+=irradiance*tint*fiberTransmission*(.43-.38*silver);
        totalSpecular-=.9*reflectedLight.indirectSpecular;
        #include <transmission_fragment>
      `);
  }
}

export function hairMaterial(batch,portrait=false){
  const m=new HairMaterial().copy(batch.material);
  if(portrait)m.defines.PORTRAIT_HAIR=1;
  m.map=strandMap();
  m.bumpMap=null;
  // Shadow maps need only the body of the lock. The colour pass
  // blends fractional coverage while keeping depth writes enabled.
  m.alphaTest=.37;
  m.blending=T.CustomBlending;
  m.blendSrc=T.SrcAlphaFactor;
  m.blendDst=T.OneMinusSrcAlphaFactor;
  m.blendSrcAlpha=T.ZeroFactor;
  m.blendDstAlpha=T.OneFactor;
  m.side=T.DoubleSide;
  batch.material=m;
}
