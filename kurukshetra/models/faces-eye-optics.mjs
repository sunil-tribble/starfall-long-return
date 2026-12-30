import {SkinMaterial} from './faces-skin.mjs';

const T=globalThis.THREE;

// Keep the iris in the anterior chamber and the specular image on the
// corneal dome. Its lobe follows the actual key, rim and projectile lights,
// including the shadow tests performed by the renderer before RE_Direct.
const optical=`
  varying vec3 eyeNormal;
  varying vec3 transmitted;
  varying vec3 eyeAxis;
  varying float side;
  varying vec4 aperture;
  varying vec2 closure;
`;
const reflection=`
  float eyeFootprint, eyeTissue, upperShade;
  void lightEye(const in IncidentLight lamp,const in GeometricContext g,
                const in PhysicalMaterial m,inout ReflectedLight sum) {
    RE_Direct_Physical(lamp,g,m,sum);
    vec3 dome=normalize(eyeNormal);
    vec3 light=normalize(lamp.direction+g.viewDir);
    float alignment=saturate(dot(light,dome));
    float facing=smoothstep(.0,.36,dot(lamp.direction,dome));
    // The clear cap focuses a little of the key onto the opposite
    // sector of the iris. Only pigment receives this transmitted light.
    float beam=saturate(dot(lamp.direction,eyeAxis-dome));
    sum.directDiffuse+=m.diffuseColor*lamp.color*(.814*eyeTissue*beam*beam*facing);
    // Project a finite source on the dome. Widen the filter, not the
    // source, when the eye spans only a few pixels in a full portrait.
    vec2 delta=(dome-light).xy;
    vec2 q=vec2(delta.x+.34*delta.y,delta.y-.23*delta.x-1.7*delta.x*delta.x);
    float areaLight=smoothstep(.031,.359,lamp.direction.y);
    vec2 panel=mix(vec2(.051,.039),vec2(.098,.064),areaLight);
    float aa=.011+.49*eyeFootprint;
    vec2 span=panel+aa;
    vec2 edge=abs(q)/span;
    float energy=panel.x*panel.y/(span.x*span.y);
    float box=mix(max(edge.x,edge.y),length(edge),.384);
    float glint=(1.-smoothstep(.241,1.,box))*energy;
    float veil=pow(alignment,92.);
    float lit=facing*upperShade*smoothstep(.857,.973,alignment);
    sum.directSpecular+=lamp.color*lit*(.032*veil+1.37*glint);
  }
  #undef RE_Direct
  #define RE_Direct lightEye
`;
export class CorneaMaterial extends T.MeshPhysicalMaterial {
  constructor(options){
    super(options);
    this.lids=new T.Vector4(0,0,0,0);
    this.focus=new T.Vector2();
    this.pigment=new T.Vector4();
  }
  copy(other){
    super.copy(other);
    this.lids=other.lids;
    this.focus=other.focus;
    this.pigment.copy(other.pigment);
    return this;
  }
  onBeforeCompile(shader){
    shader.uniforms.eyeLids={value:this.lids};
    shader.uniforms.eyeFocus={value:this.focus};
    shader.uniforms.irisTone={value:this.pigment};
    shader.vertexShader='attribute vec4 rim; uniform vec4 eyeLids; uniform vec2 eyeFocus;\n'+optical+shader.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        aperture=rim;
        closure=position.x<0.?eyeLids.xy:eyeLids.zw;
        side=sign(position.x);
        vUv.x+=side*eyeFocus.x;
        vec3 eyeRay=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
        vec2 incidence=vec2(dot(eyeRay,normalize(modelMatrix[0].xyz)),
                            dot(eyeRay,normalize(modelMatrix[1].xyz)));
        // Foreshortening and refraction at an oblique incidence.
        vUv+=incidence*vec2(.083,.111);
        vUv+=(vUv-.5)*incidence*incidence*vec2(.357,.198);
        vec2 pupil=(vUv-.5)*vec2(8.,4.);
        // The clear cap has greater curvature than the white of the eye.
        // Its pole turns with the gaze while the sclera stays spherical.
        vec2 shell=(uv-.5)*vec2(8.,4.);
        float cap=1.-smoothstep(.77,1.49,length(pupil));
        vec2 arc=mix(.478*shell,.39*shell+.335*pupil,cap);
        arc.y*=1.+.296*cap;
        vec3 capNormal=normalize(vec3(arc,1.-min(.366,dot(arc,arc)*.329)));
        eyeNormal=normalize(normalMatrix*capNormal);
        vec3 incident=vec3(incidence,sqrt(max(.0001,1.-dot(incidence,incidence))));
        transmitted=refract(-incident,capNormal,.736);
        eyeAxis=normalize(normalMatrix[2]);
      `);
    // Dilate in image space so the circular pupil survives a narrow
    // aperture and the same geometry can be used for a soldier's face.
    shader.fragmentShader='uniform vec2 eyeFocus; uniform vec4 irisTone;\n'+optical+shader.fragmentShader
      .replace('#include <map_fragment>',`
        // Trace the refracted ray to the colored layer behind the cap.
        // The chamber tapers out as the ray approaches the limbus.
        vec2 radius=(vUv-.5)*vec2(8.,4.);
        float gap=.243*(1.-smoothstep(.383,1.289,length(radius)));
        radius+=transmitted.xy*(gap/max(.47,-transmitted.z));
        float pupilDistance=length(radius);
        float stretch=eyeFocus.y*(1.-smoothstep(.32,.921,pupilDistance));
        // The two eyes have related colors and independent radial patterns.
        float spin=1.337*side+irisTone.g;
        vec2 sampleAt=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*radius;
        vec3 eyePigment=texture2D(map,.5+sampleAt*(1.+stretch)/vec2(8.,4.)).rgb;
        float rimFade=smoothstep(.923,1.092,pupilDistance);
        vec3 white=texture2D(map,.5+radius/vec2(8.,4.)).rgb;
        eyePigment=mix(eyePigment,white,rimFade);
        float irisMask=(1.-rimFade)*smoothstep(.317,.422,pupilDistance);
        eyePigment*=mix(vec3(1.),.614*irisTone.rgb,irisMask);
        eyeTissue=irisMask;
        eyePigment*=mix(vec3(1.),vec3(.979,.923,.859),rimFade*irisTone.a);
        diffuseColor.rgb*=eyePigment;
      `)
      .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=eyePigment;')
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+reflection)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        // Shadow just under the upper lashes follows the moving margin.
        // Estimate on every fragment, even outside the lamp cone.
        eyeFootprint=length(fwidth(normalize(eyeNormal)));
        float x=aperture.x;
        float offset=aperture.y-.324+.124*(x+.81);
        float caruncle=x+.779*offset*offset;
        float tear=1.-smoothstep(-.814,-.674,caruncle);
        float lidTop=1.-.771*closure.x-aperture.z*closure.y;
        float lidBase=.229*closure.x+aperture.w*closure.y;
        float above=lidTop-aperture.y;
        float below=aperture.y-lidBase;
        float lash=smoothstep(.12,.91,sin(87.*x+11.*above)+.43*sin(119.*x))*(1.-smoothstep(.031,.119,eyeFootprint));
        float shade=smoothstep(-.037,.629,above-.043*lash);
        float margin=smoothstep(-.036,.156,below);
        float blinkShadow=1.-smoothstep(.222,.879,closure.x);
        float opening=(.204+.796*shade)*(.464+.536*margin)*blinkShadow;
        upperShade=1.-.779*lash*(1.-smoothstep(.012,.239,above));
        float corner=smoothstep(.359,.973,abs(x));
        float limbus=smoothstep(.785,1.145,pupilDistance);
        // A translucent pink fold occupies the medial corner. The plica
        // cups the darker inner edge where the two eyelids meet.
        float plica=1.-smoothstep(.034,.126,abs(caruncle+.682));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.832,.549,.503),corner);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.174,.053,.044),tear);
        diffuseColor.rgb*=opening*(1.-.316*plica);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,normalize(eyeNormal),.36));
      `)
      .replace('#include <transmission_fragment>',`
        vec3 dome=normalize(eyeNormal);
        // Fresnel reflection of the actual sky or the portrait lightbox.
        float grazing=1.-saturate(dot(geometry.viewDir,dome));
        // A soft reflected field keeps the opaque pupil distinct from
        // the polished film without raising the black level of the iris.
        vec3 ray=reflect(-geometry.viewDir,dome);
        float veil=smoothstep(-.331,.648,ray.y)*(1.-smoothstep(.351,.778,ray.y));
        // A broad sky reflection breaks against the dark line of
        // lashes. The pupil remains visible through the same film.
        float horizon=ray.y-.032*cos(16.*ray.x);
        float skyline=smoothstep(-.22,-.04,horizon);
        totalSpecular+=vec3(.035,.047,.081)*veil*(.28+.72*skyline)*upperShade;
        // The narrow opening below the brow reflects a sliver of the
        // low sky. Conserve its energy as the cornea shrinks on screen.
        vec2 pane=vec2(.081,.056);
        vec2 span=pane+.77*eyeFootprint;
        vec2 gapToSky=vec2(ray.x-.71-.33*ray.y,horizon+.28)/span;
        float sliver=1.-smoothstep(.28,1.,length(gapToSky));
        sliver*=smoothstep(.05,.39,ray.z)*pane.x*pane.y/(span.x*span.y);
        vec3 sky=max(vec3(0.),irradiance+iblIrradiance)*RECIPROCAL_PI;
        totalSpecular+=sky/(sky+.31)*(1.83*sliver*upperShade);
        #ifdef USE_ENVMAP
          totalSpecular+=(.058+.128*grazing*grazing)*getIBLRadiance(geometry.viewDir,dome,.203);
        #endif
        // A glancing sliver where the tear lake meets the lower lid.
        float falloff=1.-smoothstep(.049,.228,eyeFootprint);
        float pool=below-.062-.012*cos(8.*x);
        float track=exp(-1741.*pool*pool)*(1.-smoothstep(.712,.965,abs(x)));
        float bright=smoothstep(.198,.953,sin(9.*x+1.4+6.*dome.x)+.31*cos(25.*x));
        float lake=exp(-531.*offset*offset-271.*(x+.837)*(x+.837))
          +.25*exp(-631.*(offset+.071)*(offset+.071)-501.*(x+.867)*(x+.867));
        totalSpecular+=vec3(.87,.804,.767)*falloff*(track*(.031+.321*bright)+1.14*lake);
        // Direct sun and a bright enchanted projectile can overlap in
        // the duel. Compress white sclera before the film highlights.
        totalDiffuse/=1.+(.42+2.22*limbus)*max3(totalDiffuse);
        totalSpecular*=mix(.44*blinkShadow+.56*opening,.73*opening,limbus)*(1.-.39*corner);
        totalEmissiveRadiance*=opening;
        totalSpecular/=1.+(.62+.39*limbus)*max3(totalSpecular);
        #include <transmission_fragment>
      `);
  }
}

// Moisture stays on the thin lower margin. The crease above it and the
// roots of the lashes remain matte as they fold over the globe.
export class LidMaterial extends SkinMaterial {
  copy(source){
    super.copy(source);
    this.lids=source.lids;
    return this;
  }
  customProgramCacheKey(){return 'lid/'+super.customProgramCacheKey();}
  onBeforeCompile(shader){
    super.onBeforeCompile(shader);
    shader.uniforms.eyeLids={value:this.lids};
    const film='varying float lidFilm; varying vec2 marginUV;\n';
    shader.vertexShader='attribute float water; attribute vec2 tarsus; uniform vec4 eyeLids;\n'+film+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n marginUV=tarsus; lidFilm=water*(1.-.96*(position.x<0.?eyeLids.x:eyeLids.z));');
    shader.fragmentShader=film+shader.fragmentShader
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        // The painted portrait has little height reserved for moving
        // lids. Give this narrow region its own isotropic pore sample.
        vec2 microUV=marginUV*vec2(.29,.078)+skinStress.yy;
        vec4 pores=texture2D(skinGrain,microUV);
        float skinBand=(1.-smoothstep(.245,.662,marginUV.y))
          *smoothstep(.057,.199,abs(marginUV.y));
        float cover=skinBand*(1.-smoothstep(.671,.89,abs(marginUV.x)));
        diffuseColor.rgb*=1.+cover*(.89*(pores.r-.501)+.54*(pores.a-.5));
        roughnessFactor=mix(roughnessFactor+.227*cover*(pores.g-.314),.171,lidFilm);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.04,.715,.694),lidFilm);
      `)
      .replace('#include <transmission_fragment>',`
        // The concave meniscus follows the lower tarsus. Its long sky
        // reflection breaks up along the rim and vanishes during closure.
        float f=marginUV.y;
        float x=marginUV.x;
        float pixel=max(.003,length(fwidth(marginUV)));
        float pool=lidFilm*lidFilm;
        float roll=f-.031+.011*sin(13.*x)+.008*sin(26.*x+1.71);
        float radius=.023+.37*pixel;
        float bead=exp(-(roll*roll)/(radius*radius))*.021/radius;
        float angle=3.*geometry.viewDir.x+5.4*x+1.47*sign(skinRest.x);
        float reflected=smoothstep(.24,.879,cos(angle+.84)+.381*cos(1.75*angle)+.289*sin(24.*x));
        totalSpecular+=pool*vec3(1.04,.952,.919)*bead*(.108+1.74*reflected);
        vec3 wetRay=inverseTransformDirection(reflect(-geometry.viewDir,geometryNormal),viewMatrix);
        float skyBand=smoothstep(-.21,.09,wetRay.y);
        float streak=pow(saturate(dot(geometryNormal,geometry.viewDir)),23.);
        float glint=pow(saturate(dot(wetRay,normalize(vec3(.23,.89,.67)))),71.);
        totalSpecular*=.472+.528*max(lidFilm,smoothstep(.12,.639,max3(vColor.rgb)));
        totalSpecular+=pool*vec3(.131,.147,.152)*(.023+.119*skyBand+.97*streak+1.84*glint)*(.37+.63*reflected);
        #include <transmission_fragment>
      `);
  }
}
