import {SkinMaterial,complexionMaterial} from './faces-skin.mjs';
import {gaze,sitter} from './faces-likeness.mjs';
// Local coordinates are in chin-to-cranium heights. The aperture and the
// lids share one curved section so that a blink cannot uncover a socket.
import {sides} from './faces-atelier.mjs';

const T=globalThis.THREE;
const {sin,cos,PI,abs,max,min,exp,atan2,hypot}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=t=>min(1,max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const bell=(x,width)=>exp(-((x/width)**2));

// Keep the iris in the anterior chamber and the specular image on the
// corneal dome. Its lobe follows the actual key, rim and projectile lights,
// including the shadow tests performed by the renderer before RE_Direct.
const optical=`
  varying vec3 eyeNormal;
  varying vec2 aperture;
`;
const reflection=`
  void lightEye(const in IncidentLight lamp,const in GeometricContext g,
                const in PhysicalMaterial m,inout ReflectedLight sum) {
    RE_Direct_Physical(lamp,g,m,sum);
    vec3 film=normalize(eyeNormal);
    vec3 halfRay=normalize(lamp.direction+g.viewDir);
    float focus=saturate(dot(halfRay,film));
    float broad=pow(focus,61.);
    float point=pow(focus,582.);
    float light=smoothstep(.0,.32,dot(lamp.direction,film));
    sum.directSpecular+=lamp.color*light*(.052*broad+1.23*point);
  }
  #undef RE_Direct
  #define RE_Direct lightEye
`;
class CorneaMaterial extends T.MeshPhysicalMaterial {
  constructor(options){
    super(options);
    this.lids=new T.Vector2();
  }
  copy(other){
    super.copy(other);
    this.lids=other.lids;
    return this;
  }
  onBeforeCompile(shader){
    shader.uniforms.eyeLids={value:this.lids};
    shader.vertexShader='attribute vec2 rim;\n'+optical+shader.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        aperture=rim;
        vec3 eyeRay=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
        vec2 incidence=vec2(dot(eyeRay,normalize(modelMatrix[0].xyz)),
                            dot(eyeRay,normalize(modelMatrix[1].xyz)));
        // Foreshortening and refraction at an oblique incidence.
        vUv+=incidence*vec2(.091,.103);
        vUv+=(vUv-.5)*incidence*incidence*vec2(.283,.166);
        vec2 pupil=(vUv-.5)*vec2(8.,4.);
        vec2 shell=(uv-.5)*vec2(8.,4.);
        vec2 arc=shell*.429+pupil*.311;
        eyeNormal=normalize(normalMatrix*vec3(arc,1.-min(.37,dot(arc,arc)*.223)));
      `);
    shader.fragmentShader='uniform vec2 eyeLids;\n'+optical+shader.fragmentShader
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+reflection)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Shadow just under the upper lashes follows the moving margin.
        float tear=1.-smoothstep(-.907,-.748,aperture.x);
        float lidTop=1.-.771*eyeLids.x-.192*eyeLids.y;
        float lidBase=.229*eyeLids.x+.351*eyeLids.y;
        float shade=smoothstep(-.086,.526,lidTop-aperture.y);
        float margin=smoothstep(-.016,.203,aperture.y-lidBase);
        float blinkShadow=1.-smoothstep(.199,.812,eyeLids.x);
        float opening=(.248+.752*shade)*(.717+.283*margin)*blinkShadow;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.117,.032,.019),tear)*opening;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,normalize(eyeNormal),.36));
      `)
      .replace('#include <transmission_fragment>',`
        // The curved tear film carries a soft reflection of the sky,
        // while the pupil remains visible through flashes at full draw.
        vec3 dome=normalize(eyeNormal);
        #ifdef USE_ENVMAP
          totalSpecular+=.026*getIBLRadiance(geometry.viewDir,dome,.288);
        #endif
        vec3 domeRay=inverseTransformDirection(reflect(-geometry.viewDir,dome),viewMatrix);
        float sky=smoothstep(-.19,.24,domeRay.y);
        totalSpecular+=vec3(.007,.009,.011)*sky*(1.-.71*smoothstep(.27,.72,domeRay.y));
        // A narrow bounce from the front of the viewer. Width grows on
        // a small projected iris so the reflection can cross pixel centers.
        vec3 bounce=normalize(geometry.viewDir+vec3(-.251,.182,1.));
        float spread=.00078+.016*min(.181,length(fwidth(dome)));
        float spot=exp((min(1.,dot(bounce,dome))-1.)/spread);
        totalSpecular+=vec3(.781,.739,.639)*spot*(.00099/spread);
        totalSpecular*=.318*blinkShadow+.682*opening;
        totalEmissiveRadiance*=blinkShadow;
        totalSpecular/=1.+.67*max3(totalSpecular);
        #include <transmission_fragment>
      `);
  }
}

// Moisture stays on the thin lower margin. The crease above it and the
// roots of the lashes remain matte as they fold over the globe.
class LidMaterial extends SkinMaterial {
  customProgramCacheKey(){return 'lid/'+super.customProgramCacheKey();}
  onBeforeCompile(shader){
    super.onBeforeCompile(shader);
    const film='varying float lidFilm;\n';
    shader.vertexShader='attribute float water;\n'+film+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n lidFilm=water;');
    shader.fragmentShader=film+shader.fragmentShader
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.258,lidFilm);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.96,.74,.696),lidFilm);
      `);
  }
}

const pigments=new Map();
function cornea(tone) {
  if(!pigments.has(tone)){
    const w=256,h=128,bytes=new Uint8Array(w*h*4);
    const iris=[tone>>16,tone>>8&255,tone&255];
    const white=[127,115,105];
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const x=(i+.5-w*.5)/32,y=(j+.5-h*.5)/32;
      const r=hypot(x,y),a=atan2(y,x);
      const fiber=a+.039*sin(11*r+9*a)+.007*cos(a*9-21*r);
      const spoke=.117*sin(fiber*37)+.145*sin(fiber*56+.9)+.078*cos(122*fiber);
      const ring=r-.021*sin(a*15)-.016*sin(26*a);
      const collarette=.124*bell(ring-.51,.047)+.163*bell(ring-.62,.081);
      const irisLight=(.841+spoke+collarette)*(.956-.51*y);
      const side=clamp((abs(x)-1.14)/1.38);
      const edge=smooth((r-.928)/.168);
      const limbus=1-.59*smooth((ring-.781)/.209);
      const fold=.133*sin(7*x)+.033*cos(23*x+4*y)+.017*sin(39*x);
      const vein=side*(.095*bell(y-fold+.029,.021)+.076*bell(y-.27+.42*fold,.028));
      for(let k=0;k<3;k++){
        const vessel=[0,.94,1.08][k]*(.149*side+vein);
        const sclera=white[k]*(1-.272*side-.119*abs(y)-vessel);
        const muscle=mix(7,iris[k]*irisLight*limbus*.746,smooth((r-.427)/.062));
        bytes[(j*w+i)*4+k]=min(255,max(0,mix(muscle,sclera,edge)));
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
  const {id,grid,finish}=h;
  const [width,above,below,tilt,pigment,rise]=gaze[sitter(id)];
  const texture=cornea(pigment);
  const water=h.water=[],rimCoords=h.rimCoords=[],orbital=h.orbital=[];
  // The sun crosses the line of sight at full draw. Keep a small
  // corneal reflection so the iris remains legible at that angle.
  const white=finish('eyes',0,.527,texture,CorneaMaterial);
  white.separate=true;
  white.material.specularIntensity=.12;
  white.material.envMapIntensity=.435;
  white.material.emissiveMap=texture;
  white.material.emissive.setHex(0xffdfc0);
  white.material.emissiveIntensity=.025;
  const lids=finish('eyelids',0,.86,h.portrait,h.portrait?LidMaterial:undefined);
  if(h.portrait)h.lidStress=complexionMaterial(lids.material,id);
  lids.material.envMapIntensity=.47;
  lids.morph=[];
  lids.wince=[];
  lids.relight=true;
  const laughing=id==='P14';
  const n=h.soldier?24:42;
  const stretch=id==='K13'?.146:.141;
  const archer=id==='P13'||id==='K13';
  for(const sign of sides){
    function orbit(u){
      const r=(u*2-1)*sign;
      const x=stretch+.862*width*r;
      const arch=max(0,1-r*r)**.742;
      const corner=bell(r+.826,.164);
      const base=.463+tilt*r-.0014*corner+(laughing?.011*arch-.003:0)+sign*.001*arch;
      // The upper lid peaks inside the pupil. The lower margin sits
      // farther towards the temple and rises into the medial canthus.
      const top=base+above*arch*((archer?.817:.957)-.139*r+.017*sign)
        +.0012*arch*sin(PI*r)-.00067*arch*sin(2*PI*r);
      const bottom=base-below*arch*(.866+.153*r)-.00126*sin(PI*r)+.0017*arch*corner;
      const a=sign*Math.asin(x/.312);
      function point(y,lift=0,blend=1){
        const [xx,,z]=h.surface(a,y);
        // The globe projects farthest at the iris. The temporal corner
        // recedes around the head and the medial canthus stays shallow.
        const bulge=(.0043*arch+.0044*bell(r,.558))*bell(y-.464,.031);
        return [xx,y,z+blend*(bulge+lift)-.00132*(1-blend)];
      }
      return {r,x,base,arch,top,bottom,point,a};
    }
    grid(white,0xffffff,n,10,(u,v)=>{
      const {r,x,arch,top,bottom,point}=orbit(u);
      rimCoords.push(r,v);
      const y=mix(bottom,top,v);
      const shade=.107+.516*arch;
      // Recess the cornea slightly beneath the folded lid and in
      // both canthi, including on a full blink in a large aperture.
      const recess=.0026*smooth((v-.679)/.32)+.0015*abs(r)**8;
      return [...point(y,.00166*arch+.00039-recess),shade,.5+sign*(x-stretch+.0018)/.212,.5+(y-.463-rise)/.106];
    },false);
    // Roll the upper lid over the cornea. The lower waterline rises a
    // little to meet it. Narrow dark rows form the roots of the lashes.
    for(const upper of [false,true]){
      const band=upper?
        [[0,.018],[.027,.007],[.069,.014],[.113,.047],[.173,.239],[.284,.547],[.469,.687],[.631,.426],[.76,.161],[.848,.248],[.944,.455],[1,.58]]:
        [[0,.187],[.041,.64],[.094,.839],[.146,.71],[.198,.469],[.296,.729],[.451,.851],[.671,.968],[.873,.973],[1,1]];
      grid(lids,0xffffff,n,band.length-1,(u,v,j,i)=>{
        const {r,arch,top,bottom,base,point,a}=orbit(u);
        const [f,tone]=band[upper?i:band.length-1-i];
        const rim=upper?top:bottom;
        const outer=base+(upper?1:-1)*(.0058+(upper?(laughing?.019:.031):.039)*arch);
        const film=upper?.099*bell(f,.053):bell(f-.059,.065)*arch;
        water.push(film);
        // Ease into the socket beyond the cornea. Sinking earlier
        // makes the iris protrude through the fully closed upper lid.
        const lift=upper?.0027*bell(f-.23,.233)-.0036*bell(f-.731,.141):.00093*film-.00044*bell(f-.267,.146);
        const height=(.0012+.0021*arch)*(1-.536*abs(r)**8)+lift*arch;
        const blend=1-smooth((f-(upper?.328:.064))/(upper?.672:.936));
        const at=(y,bulge=0)=>point(mix(y,outer,f),height+bulge*(1-f)*arch-.00032*abs(r)**6,blend);
        const seam=mix(top,bottom,.771)+(upper?-.001:.001);
        lids.morph.push(...at(seam,upper?.0021+.0046*bell(f-.566,.217):.0011));
        // The lower tarsus moves farther during a squint than a blink.
        const squeeze=mix(rim,upper?base-.001:base+.001,upper?.376:.704);
        lids.wince.push(...at(squeeze,.0011));
        // Blend into the same albedo and contour as the cheek. Reinstate
        // the exact cheek UV outside the painted orbital shadow.
        const layer=upper?.426+tilt*r-.012*f:mix(.436+tilt*r,mix(rim,outer,f),smooth((f-.11)/.43));
        if(!upper)orbital.push([water.length-1,a,smooth((f-.077)/.321)]);
        const tint=tone*(.643+.357*arch)*(upper?(laughing?.557:.367)*(1-.462*f):mix(1.17,archer?.865:1.162,smooth(f/.52)));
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
          water.push(0);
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
  }
  h.eye=white;
  h.lids=lids;
  h.iris=texture;
}

// The tarsal plate rolls around the eye and meets a much wider cheek.
// Fade its normal into the resting cheek outside the thin, mobile rim.
// Reuse the normal on each pose so an ordinary blink cannot expose a seam.
function blendCheek(h){
  const {attributes,morphAttributes}=h.lids.mesh.geometry;
  const rest=attributes.position;
  const across=new T.Vector3(),vertical=new T.Vector3(),unit=new T.Vector3();
  const targets=[attributes.normal,...morphAttributes.normal];
  for(const [i,a,weight] of h.orbital){
    if(!weight)continue;
    const y=rest.getY(i);
    const p=h.surface(a-.011,y),q=h.surface(a+.011,y);
    const rise=h.surface(a,y+.004)[2]-h.surface(a,y-.004)[2];
    across.set(q[0]-p[0],0,q[2]-p[2]);
    vertical.set(0,.008,rise);
    across.cross(vertical).normalize();
    for(const normals of targets){
      unit.fromBufferAttribute(normals,i).lerp(across,weight).normalize();
      normals.setXYZ(i,unit.x,unit.y,unit.z);
    }
  }
}

// Capture only the live uniforms and weights after baking. Keeping the
// construction context here would retain every uncompressed mesh array.
export function eyeAnimation(h){
  const lid=h.lids.mesh.morphTargetInfluences,texture=h.iris;
  const gate=h.eye.material.lids;
  blendCheek(h);
  h.lids.mesh.geometry.setAttribute('water',new T.Float32BufferAttribute(h.water,1));
  h.eye.mesh.geometry.setAttribute('rim',new T.Float32BufferAttribute(h.rimCoords,2));
  return (t,focus,blink,squint,wince,age,motion)=>{
    const pitch=motion?.gazeY??.236*(motion?.aim??0);
    lid[0]=blink;
    lid[1]=(1-blink)*clamp(1.37*squint+.341*wince+.054*age+.037+.178*smooth(-pitch/.26));
    gate.set(blink,lid[1]);
    // Quick saccades separated by longer fixations. During a duel the
    // pose solver gives the angular residual after the head has turned.
    const c=t*.89+.073*sin(t*2.39);
    const k=Math.floor(c),f=smooth((c-k)/.061);
    const idle=(1-focus*.946)*(motion?.duel?.118:1);
    const x=mix(sin(k*2.71),sin((k+1)*2.71),f)*.023*idle;
    const y=mix(cos(k*1.63),cos((k+1)*1.63),f)*.021*idle;
    const bearing=motion?.gazeX??0;
    const drift=.0012*(1-.66*focus);
    texture.offset.set(x+drift*sin(13.27*t)-.225*Math.tanh(bearing*1.3),
      y+drift*cos(8.43*t)-.301*Math.tanh(pitch*1.47)+.016*wince);
  };
}
