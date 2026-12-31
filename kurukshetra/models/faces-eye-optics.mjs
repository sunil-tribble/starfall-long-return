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
    sum.directDiffuse+=m.diffuseColor*lamp.color*(1.72*eyeTissue*beam*beam*facing);
    // Project a finite source on the dome. Widen the filter, not the
    // source, when the eye spans only a few pixels in a full portrait.
    float frontal=saturate(dot(lamp.direction,g.viewDir));
    float key=1.-smoothstep(.644,.998,frontal);
    float size=mix(.054,.078,key);
    float width=sqrt(size*size+.36*eyeFootprint*eyeFootprint);
    vec3 delta=(dome-light)/width;
    float glint=exp(-1.62*dot(delta,delta))*size*size/(width*width);
    float veil=pow(alignment,109.);
    float lit=facing*upperShade*mix(.057,1.,key);
    sum.directSpecular+=lamp.color*lit*(.024*veil+1.51*glint);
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
        // Build the optical axis in head space before tracing the view
        // ray. Camera motion must not drag the corneal pole with it.
        vec2 shell=(uv-.5)*vec2(8.,4.);
        vec2 pupil=(vUv-.5)*vec2(8.,4.);
        vec2 turn=(shell-pupil)*.466;
        vec3 axis=normalize(vec3(turn,1.));
        float cap=1.-smoothstep(.67,1.52,length(pupil));
        vec2 arc=shell*.466+pupil*(.238*cap);
        vec3 capNormal=normalize(vec3(arc,1.-min(.403,dot(arc,arc)*.393)));
        eyeNormal=normalize(normalMatrix*capNormal);
        eyeAxis=normalize(normalMatrix*axis);
        vec3 incident=vec3(incidence,sqrt(max(.0001,1.-dot(incidence,incidence))));
        vec3 ray=refract(-incident,capNormal,.736);
        transmitted=ray/max(.42,-dot(ray,axis));
        // The projected iris narrows in the direction of the observer,
        // relative to the moving pupil, at grazing incidence.
        vec2 view=incidence-turn;
        vUv+=(view*dot(view,pupil)*.217+incidence*.313)/vec2(8.,4.);
      `);
    // Dilate in image space so the circular pupil survives a narrow
    // aperture and the same geometry can be used for a soldier's face.
    shader.fragmentShader='uniform vec2 eyeFocus; uniform vec4 irisTone;\n'+optical+shader.fragmentShader
      .replace('#include <map_fragment>',`
        // Trace the refracted ray to the colored layer behind the cap.
        // The chamber tapers out as the ray approaches the limbus.
        vec2 radius=(vUv-.5)*vec2(8.,4.);
        float gap=.243*(1.-smoothstep(.383,1.289,length(radius)));
        radius+=transmitted.xy*gap;
        float pupilDistance=length(radius);
        float stretch=eyeFocus.y*(1.-smoothstep(.32,.921,pupilDistance));
        // The two eyes have related colors and independent radial patterns.
        float spin=1.337*side+irisTone.g;
        vec2 sampleAt=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*radius;
        vec3 eyePigment=texture2D(map,.5+sampleAt*(1.+stretch)/vec2(8.,4.)).rgb;
        float rimFade=smoothstep(.923,1.092,pupilDistance);
        vec3 white=texture2D(map,.5+radius/vec2(8.,4.)).rgb;
        eyePigment=mix(eyePigment,white,rimFade);
        float irisMask=(1.-rimFade)*smoothstep(.381,.459,pupilDistance*(1.+stretch));
        eyePigment*=mix(vec3(1.),.798*irisTone.rgb,irisMask);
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
        float shade=smoothstep(.022,.609,above-.048*lash);
        float margin=smoothstep(.004,.157,below);
        float blinkShadow=1.-smoothstep(.222,.879,closure.x);
        float opening=(.162+.838*shade)*(.43+.57*margin)*blinkShadow;
        upperShade=smoothstep(.012,.163,above-.061*lash)*smoothstep(.009,.128,below);
        float corner=smoothstep(.359,.973,abs(x));
        float limbus=smoothstep(.785,1.145,pupilDistance);
        // A translucent pink fold occupies the medial corner. The plica
        // cups the darker inner edge where the two eyelids meet.
        float plica=1.-smoothstep(.034,.126,abs(caruncle+.682));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.739,.528,.462),corner);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.103,.036,.028),tear);
        diffuseColor.rgb*=opening*(1.-.316*plica);
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,normalize(eyeNormal),.451));
      `)
      .replace('#include <transmission_fragment>',`
        vec3 dome=normalize(eyeNormal);
        // Fresnel reflection of the actual sky or the portrait lightbox.
        float grazing=1.-saturate(dot(geometry.viewDir,dome));
        // The lashes interrupt the broad reflection of the surroundings.
        // Keep it separate from the transmitted light in the stroma.
        vec3 ray=inverseTransformDirection(reflect(-geometry.viewDir,dome),viewMatrix);
        float sky=smoothstep(-.079,.344,ray.y)*(1.-smoothstep(.48,.804,ray.y));
        totalSpecular+=vec3(.016,.019,.032)*sky*upperShade;
        #ifdef USE_ENVMAP
          totalSpecular+=(.043+.098*grazing*grazing)*getIBLRadiance(geometry.viewDir,dome,.177)*upperShade;
        #endif
        // The brighter sky near the horizon catches the lower cornea
        // when a turned head puts the brow between the iris and the key.
        vec2 gapToSky=vec2(ray.x-.482+.147*ray.y,ray.y+.174-.008*cos(23.*ray.x));
        vec2 strip=vec2(.096,.061);
        vec2 band=strip*strip+1.6*eyeFootprint*eyeFootprint;
        float gleam=exp(-dot(gapToSky*gapToSky,1./band))*strip.x*strip.y/sqrt(band.x*band.y);
        vec3 lightbox=max(vec3(0.),irradiance+iblIrradiance)*RECIPROCAL_PI;
        float oblique=1.-smoothstep(.821,.996,dot(eyeAxis,geometry.viewDir));
        float strength=.044+1.371*max(oblique,smoothstep(.187,.523,closure.y));
        totalSpecular+=lightbox/(lightbox+.38)*(strength*gleam*upperShade*smoothstep(.29,.68,ray.z));
        // A glancing sliver where the tear lake meets the lower lid.
        float falloff=1.-smoothstep(.049,.228,eyeFootprint);
        float pool=below-.062-.012*cos(8.*x);
        float track=exp(-1741.*pool*pool)*(1.-smoothstep(.712,.965,abs(x)));
        float bright=smoothstep(.198,.953,sin(9.*x+1.4+6.*dome.x)+.31*cos(25.*x));
        float lake=exp(-531.*offset*offset-271.*(x+.837)*(x+.837))
          +.25*exp(-631.*(offset+.071)*(offset+.071)-501.*(x+.867)*(x+.867));
        totalSpecular+=vec3(.87,.804,.767)*falloff*(track*(.003+.109*bright*bright)+.351*lake);
        // The upper lid occludes the pupil but leaves the lower iris
        // open to skylight entering through the top of the clear dome.
        float scatter=irisMask*smoothstep(-.063,.619,-radius.y);
        totalDiffuse+=lightbox*eyePigment*scatter*opening*vec3(1.46,1.13,.84);
        // Sun and projectile light can overlap. Roll off bright sclera
        // before applying the moving lid shadow so it retains contrast
        // in sunlight without dimming the reflected source on the iris.
        totalDiffuse/=1.+(.38+4.71*limbus)*max3(totalDiffuse);
        // At oblique views the temporal lid screens the sclera from
        // the sky. The covered area follows the rotating optical axis.
        float sideShade=limbus*smoothstep(.025,.75,x)*
          (1.-smoothstep(.08,.72,dot(eyeAxis,geometry.viewDir)));
        totalDiffuse*=(1.-limbus*(.16+.37*(1.-shade)))*(1.-.84*sideShade);
        totalSpecular*=mix(.58*blinkShadow+.42*opening,.293*opening,limbus)*(1.-.39*corner);
        totalEmissiveRadiance*=opening;
        totalSpecular/=1.+(.433+.421*limbus)*max3(totalSpecular);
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
        totalSpecular+=pool*vec3(1.04,.952,.919)*bead*(.044+.996*reflected*reflected);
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
