import {SkinMaterial} from './faces-skin.mjs';

const T=globalThis.THREE;

const optical=`
  varying vec3 eyeNormal, eyeAxis, eyeUp;
  varying float side;
  varying vec4 aperture;
  varying float closure, pressure;
`;

// The renderer has already applied each lamp's visibility and shadow map.
// Place its reflection on the wet surface above the iris.
const reflection=`
  float eyeFootprint, filmExposure, stroma, fringe;
  void lightEye(const in IncidentLight lamp,const in GeometricContext g,
                const in PhysicalMaterial m,inout ReflectedLight sum) {
    RE_Direct_Physical(lamp,g,m,sum);
    vec3 dome=normalize(eyeNormal);
    float facing=smoothstep(.0,.48,dot(lamp.direction,dome));
    // The curved cap gathers light on the side of the iris opposite
    // the source. The pupil and sclera have no radial fibres to light.
    float focus=saturate(dot(lamp.direction,eyeAxis-dome));
    sum.directDiffuse+=m.diffuseColor*lamp.color*(1.88*stroma*focus*focus*facing);

    // Resolve the reflected source against the fringe. Filter its edge
    // over each pixel so a distant eye retains a steady highlight.
    float height=dot(lamp.direction,eyeUp);
    float key=1.-smoothstep(.71,.985,dot(lamp.direction,g.viewDir));
    key*=.36+.64*smoothstep(-.19,.195,height);
    vec3 delta=dome-normalize(lamp.direction+g.viewDir);
    vec3 across=cross(eyeUp,eyeAxis);
    float dx=dot(delta,across), dy=dot(delta,eyeUp);
    float d2=dot(delta,delta);
    float filterArea=.25*eyeFootprint*eyeFootprint;
    // Keep the small image of the source distinct from the dim tear
    // film around it. A broad halo from each fill obscures the pupil.
    // Once the cornea spans only a few pixels the key would vanish
    // into the iris after the film is downsampled. Integrate its soft
    // penumbra into the same highlight, keeping the fill subdued.
    float coverage=smoothstep(.038,.169,eyeFootprint);
    float source=.00128+.00194*coverage*key;
    float halo=.0063+filterArea, spot=source+filterArea;
    float slope=dy+(.104+.649*dot(lamp.direction,across))*dx;
    float bloom=exp(-(d2+2.61*dy*dy)/halo)*.0063/halo;
    float core=exp(-(d2+.51*slope*slope)/spot)*source/spot;
    float edge=abs(slope+.004+.018*(fringe-.5))+9.45*(dx+.006)*(dx+.006);
    float panel=1.-smoothstep(.013,.024+.63*eyeFootprint,edge);
    // A bounce below the lens returns a softer image than the key.
    // Measure from the sightline so nodding alone cannot turn it off.
    float lower=1.-smoothstep(-.266,-.037,height-dot(g.viewDir,eyeUp));
    // The broad side fill lights the iris but has little concentrated
    // energy. Keep its soft reflection without a second sharp sun.
    float fill=key*(1.-smoothstep(.52,1.73,max3(lamp.color)*RECIPROCAL_PI));
    float glint=(.041+.052*key)*bloom*(1.-.52*lower)
      +(.256+.395*key)*core*mix(.07+.93*panel,1.,.68*coverage)*(1.-.81*lower)*(1.-.683*fill);
    sum.directSpecular+=lamp.color*glint*facing*filmExposure;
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
    this.socketShade=.56;
  }
  copy(other){
    super.copy(other);
    this.lids=other.lids;
    this.focus=other.focus;
    this.pigment.copy(other.pigment);
    this.socketShade=other.socketShade;
    return this;
  }
  onBeforeCompile(shader){
    shader.uniforms.eyeLids={value:this.lids};
    shader.uniforms.eyeFocus={value:this.focus};
    shader.uniforms.irisTone={value:this.pigment};
    shader.uniforms.socketShade={value:this.socketShade};
    shader.vertexShader='attribute vec4 rim, rimFit; uniform vec4 eyeLids; uniform vec2 eyeFocus;\n'+optical+shader.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec2 pose=position.x<0.?eyeLids.xy:eyeLids.zw;
        closure=pose.x;
        pressure=pose.y;
        // Measure the actual moving margins. A broad shadow travels the
        // same distance on a narrow smiling eye as on a startled eye.
        vec2 distanceToRim=vec2(1.-rim.y,rim.y)*rimFit.x;
        distanceToRim-=rimFit.yz*(1.-pose.x-pose.y)+rim.zw*rimFit.x*pose.y;
        distanceToRim-=vec2(rimFit.w,rimFit.x-rimFit.w)*pose.x;
        aperture=vec4(rim.xy,distanceToRim);
        side=sign(position.x);
        vUv.x+=side*eyeFocus.x;
        // Work in iris radii. The corneal sphere sits forward of the
        // globe's pivot. Rotating the line of sight moves its centre by
        // only the distance between the two centres.
        const float globe=2.06, cornea=1.35;
        vec2 shell=(uv-.5)*vec2(8.,4.);
        vec2 travel=shell-(vUv-.5)*vec2(8.,4.);
        vec3 axis=normalize(vec3(travel,globe));
        vec2 radial=shell-axis.xy*(globe-cornea);
        vec3 cap=vec3(radial,sqrt(max(.01,cornea*cornea-dot(radial,radial))));
        vec3 incident=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
        vec3 view=vec3(dot(incident,normalize(modelMatrix[0].xyz)),
                       dot(incident,normalize(modelMatrix[1].xyz)),
                       dot(incident,normalize(modelMatrix[2].xyz)));
        // Intersect the transmitted ray with the moving iris plane. It
        // meets the spherical cap at the limbus, leaving zero depth there.
        vec3 ray=refract(-view,normalize(cap),.739);
        float depth=max(0.,dot(cap,axis)-sqrt(cornea*cornea-1.));
        vec3 hit=cap+ray*depth/max(.38,-dot(ray,axis));
        // Rotate the intersection back into the iris tangent frame.
        vUv=hit.xy-axis.xy*((dot(axis,hit)+hit.z)/(1.+axis.z));
        vec3 sclera=vec3(shell,sqrt(max(.37,globe*globe-dot(shell,shell))));
        vec3 n=mix(normalize(cap),normalize(sclera),smoothstep(.87,1.4,length(vUv)));
        eyeNormal=normalize(normalMatrix*n);
        eyeAxis=normalize(normalMatrix*axis);
        eyeUp=normalize(normalMatrix[1]);
      `);
    shader.fragmentShader='uniform float socketShade; uniform vec2 eyeFocus; uniform vec4 irisTone;\n'+optical+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float radius=length(vUv);
        float stretch=eyeFocus.y*(1.-smoothstep(.31,.892,radius));
        // Rotate the two fibre patterns independently while the vessels
        // stay aligned with the corners of the eye.
        float spin=side*(1.337+1.43*irisTone.r)+2.27*irisTone.g+1.62*irisTone.a;
        vec2 sampleAt=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*vUv;
        vec4 tissue=texture2D(map,.5+sampleAt*(1.+stretch)/vec2(8.,4.));
        vec3 white=texture2D(map,.5+vUv/vec2(8.,4.)).rgb;
        float limbus=smoothstep(.89,1.137,radius);
        stroma=tissue.a;
        vec3 pigment=tissue.rgb*mix(vec3(1.),(.271+.247*irisTone.r)*irisTone.rgb,stroma);
        white*=mix(vec3(1.),vec3(.979,.923,.859),irisTone.a);
        diffuseColor.rgb*=mix(pigment,white,limbus);
      `)
      .replace('#include <lights_physical_pars_fragment>','#include <lights_physical_pars_fragment>\n'+reflection)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 dome=normalize(eyeNormal);
        eyeFootprint=length(fwidth(dome));
        float x=aperture.x;
        float above=aperture.z, below=aperture.w;
        float blink=1.-smoothstep(.43,.956,closure);
        // The eye mirrors the underside of the lash bed. Project a ray
        // to the tips in the head frame, so the shadow travels with the
        // blink and the reflection slips across it as the viewer moves.
        vec3 reflected=reflect(-normalize(vViewPosition),dome);
        float elevation=dot(reflected,eyeUp);
        float pitch=above-.019*elevation;
        float lateral=side*dot(reflected,cross(eyeUp,eyeAxis));
        float group=x+.28*lateral-(.062+.11*x)*elevation;
        float phase=group*67.+side*irisTone.r+1.64*sin(23.*group);
        float tufts=.5+.29*sin(phase)+.21*cos(1.83*phase-.72);
        float resolved=1.-smoothstep(.013,.066,eyeFootprint);
        fringe=mix(.5,tufts,resolved);
        float lashes=(fringe-.39)*.0022*(1.-smoothstep(.002,.012,above));
        float shadow=smoothstep(-.0004,.0171,above+lashes);
        float margin=smoothstep(-.0002,.0046,below);
        float contact=smoothstep(-.0004,.0041,above+.53*lashes);
        float opening=(.315+.685*shadow)*(.403+.597*margin)*(.52+.48*contact)*blink;
        float corner=smoothstep(.382,.956,abs(x));
        // The braced cheek projects forward as the lower plate rides
        // up the globe. It screens the low bounce before the rim does.
        float lower=smoothstep(-.002,.005,below+(.011+.012*pressure)*min(0.,elevation));
        float lidScreen=contact*margin;
        float canopy=smoothstep(-.0051,.0045,pitch-.004+.006*fringe);
        float tips=1.-smoothstep(.002,.011,pitch);
        // Let the nose screen the far eye sooner as the source dips
        // under the upper lid, while the exposed eye still sees sky.
        float bridge=smoothstep(.24,.95,-lateral-.227*x);
        filmExposure=lidScreen*lower*(.386+.614*canopy)*(1.-.44*fringe*tips)
          *(1.-.62*corner)*(1.-.56*limbus)*(1.-(.46+.23*tips)*bridge)*blink;
        // The warm caruncle and the translucent crescent next to it
        // sit on the nasal side, fixed to the lids as the eye turns.
        float offset=aperture.y-.369;
        float edge=x+.814*offset*offset+.017*sin(offset*11.);
        float tear=1.-smoothstep(-.839,-.664,edge);
        float ridge=1.-smoothstep(.002,.058,abs(edge+.704));
        float mound=exp(-41.*offset*offset-132.*(x+.813)*(x+.813));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.962,.79,.742),corner);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.415,.161,.123),tear);
        diffuseColor.rgb*=1.-.295*ridge+.43*mound;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,dome,.413));
      `)
      .replace('#include <transmission_fragment>',`
        // Fresnel reflection of the studio or sky probe. The moving
        // upper lid masks both the source and its reflection in the tear film.
        float grazing=1.-saturate(dot(geometry.viewDir,dome));
        float fresnel=.023+.271*pow(grazing,5.);
        float profile=1.-smoothstep(.17,.84,dot(eyeAxis,geometry.viewDir));
        #ifdef USE_ENVMAP
          vec3 sky=getIBLRadiance(geometry.viewDir,dome,.066+.197*limbus);
          // The lower cornea mirrors the ground. The brow cuts into
          // the reflection of the sky as the upper margin descends.
          float skyBand=smoothstep(-.16,.17,elevation)*(1.-smoothstep(.53,.97,elevation));
          // The margin blocks a point source before it cuts off the
          // broader sky. Fade its soft return right up to lash contact.
          float shaded=lidScreen*(1.-shadow)*skyBand*(1.-limbus);
          totalSpecular+=fresnel*(filmExposure*sky*(.63+1.72*skyBand+1.61*profile)
            +shaded*(.41*irradiance+.59*radiance));
          // Moisture climbs a little way up the globe. At a distance
          // filter that narrow reflection over its projected pixel width.
          float seed=irisTone.g*11.+side*1.71;
          float pool=.51+.27*sin(23.*x+seed)+.19*cos(51.*x-2.*seed)+.11*sin(117.*x+seed);
          float water=below-.00042-.00063*pool;
          float width=.00025+.46*fwidth(below);
          float rimLight=exp(-(water*water)/(width*width))*.00025/width;
          float fold=offset+.021*sin(61.*x);
          float bead=mound*exp(-713.*fold*fold);
          float ripple=.056+1.22*smoothstep(.31,.91,pool);
          totalSpecular+=(bead*lidScreen+contact*rimLight*ripple)*(.162*sky+.247*irradiance);
        #endif
        // Light returned through the lower iris reaches the collarette
        // even when the raised cheek hides the outer ring.
        float crescent=stroma*smoothstep(-.14,.644,-vUv.y);
        totalDiffuse+=reflectedLight.indirectDiffuse*crescent*vec3(2.21,1.63,1.14);
        // Compress incident light before the eyelid shadow. Otherwise
        // bright shots flatten the shadow and expose a white cutout.
        totalDiffuse/=1.+(.51+(1.49+1.04*socketShade)*limbus)*max3(totalDiffuse);
        float flank=smoothstep(1.04,2.04,radius);
        vec3 socket=mix(vec3(.964,.861,.765),vec3(.697,.551,.48),socketShade);
        totalDiffuse*=mix(vec3(1.),socket*(1.-.253*flank),limbus);
        totalDiffuse*=opening*(1.-.233*corner)*(1.-.23*limbus*(1.-shadow));
        // In profile the temple shields the far end of the sclera from
        // skylight. The cap can still reflect light near the limbus.
        float shield=smoothstep(.046,.798,x);
        totalDiffuse*=1.-profile*(.097+.31*shield*limbus);
        // A little light transmitted by the folded lid warms the
        // corner and breaks up the hard border under the lash roots.
        vec3 scatter=irradiance*vec3(.068,.029,.019)*blink;
        totalDiffuse+=scatter*(.59*corner+.17*(1.-shadow)+.26*(1.-margin)+.71*tear+.33*ridge);
        float visible=smoothstep(.015,.379,dot(geometry.viewDir,dome));
        // As the lash shadow crosses the cornea, the near corner
        // retains a glint after the recessed part loses the source.
        float lowSun=smoothstep(.035,.104,eyeFootprint)*(1.-shadow);
        visible*=1.-lowSun*(.24+.47*bridge);
        // When a few pixels cover the whole iris, integrate the warm
        // backscatter beneath the cornea. Limit the small sun image in
        // proportion to the light on the socket so it never reads as an LED.
        float small=smoothstep(.067,.24,eyeFootprint);
        float unlit=1.-smoothstep(.012,.095,max3(totalDiffuse));
        float dim=unlit*small;
        totalDiffuse+=irradiance*vec3(.048,.027,.012)*stroma*opening*dim;
        totalSpecular*=blink*visible*(.733+.267*opening)*mix(1.,.445,limbus)
          /(1.+(.92+4.8*dim)*max3(totalSpecular));
        #include <transmission_fragment>
      `);
  }
}

// Three's default depth pass casts the entire translucent attachment
// onto the cheek. Cast only the rolling margin and the lashes, preserving
// the same morph targets and depth packing as the rest of the face.
class LidShadow extends T.MeshDepthMaterial {
  onBeforeCompile(shader){
    const mask='varying float lidShadow;\n';
    shader.vertexShader='attribute vec3 tarsus;\n'+mask+shader.vertexShader
      .replace('#include <morphtarget_vertex>',`
        #include <morphtarget_vertex>
        float gap=(tarsus.z-transformed.y)*sign(tarsus.y);
        lidShadow=tarsus.z<0.?-1.:min(gap,(abs(tarsus.y)-.19)*.028);
      `);
    shader.fragmentShader=mask+shader.fragmentShader
      .replace('#include <alphatest_fragment>','if(lidShadow>.0004)discard;');
  }
}

// Moisture stays on the thin lower margin. The crease above it and the
// roots of the lashes remain matte as they fold over the globe.
export class LidMaterial extends SkinMaterial {
  static depth=new LidShadow({depthPacking:T.RGBADepthPacking});
  copy(source){
    super.copy(source);
    this.lids=source.lids;
    return this;
  }
  customProgramCacheKey(){return 'lid/'+super.customProgramCacheKey();}
  onBeforeCompile(shader){
    super.onBeforeCompile(shader);
    shader.uniforms.eyeLids={value:this.lids};
    const film='varying float lidFilm, lidClosure, lidSeat; varying vec2 marginUV;\n';
    shader.vertexShader='attribute float water; attribute vec3 tarsus; uniform vec4 eyeLids;\n'+film+shader.vertexShader
      .replace('#include <begin_vertex>',`
        #include <begin_vertex>
        marginUV=tarsus.xy;
        lidSeat=tarsus.z;
        lidClosure=position.x<0.?eyeLids.x:eyeLids.z;
        lidFilm=water*(1.-.96*lidClosure);
      `);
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
        // The crease splays at the outer corner, then relaxes over the pupil
        // as the lid slides down. Keep the occlusion on the mobile plate.
        float lidX=marginUV.x;
        float sulcus=marginUV.y+.479-.137*lidX*lidX+.057*lidX+.063*(pores.a-.5);
        float groove=exp(-184.*sulcus*sulcus)*(1.-.78*lidClosure);
        float upper=smoothstep(.019,.577,-marginUV.y);
        float templeLight=smoothstep(.263,.807,lidX);
        diffuseColor.rgb*=1.-.372*groove-upper*templeLight*(.22+.041*lidClosure);
        // Soft highlights gather on the tarsal plate and break at the outer fold.
        float high=marginUV.y+.265-.067*lidX*lidX+.073*lidX;
        float rollTop=exp(-87.*high*high)*cover;
        diffuseColor.rgb*=1.+rollTop*(.198-.108*lidClosure);
        thin+=.32*lidFilm;
        roughnessFactor=mix(roughnessFactor+.227*cover*(pores.g-.314),.171,lidFilm);
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.14,.865,.811),lidFilm);
        float lowerRim=(1.-smoothstep(.092,.29,marginUV.y))*step(0.,marginUV.y);
        diffuseColor.rgb*=1.+(.031+.196*lidFilm+.125*pores.g)*lowerRim*(1.-lidClosure);
      `)
      .replace('#include <transmission_fragment>',`
        // The concave meniscus follows the lower tarsus. Its long sky
        // reflection breaks up along the rim and vanishes during closure.
        float f=marginUV.y;
        float x=marginUV.x;
        float pixel=max(.003,fwidth(f));
        float pool=lidFilm*lidFilm;
        float reach=.49+.26*sin(18.*x+skinStress.y*13.)+.18*cos(41.*x+skinRest.x*21.)
           +.091*sin(99.*x+skinRest.y*51.)+.45*(pores.a-.5);
        float meniscus=f-.017-.019*reach-.044*(pores.r-.5);
        float radius=.012+.41*pixel;
        float bead=exp(-(meniscus*meniscus)/(radius*radius))*.012/radius;
        // Use the filtered probe already evaluated for the wet margin.
        // It changes colour with the sky and disappears in the dark.
        totalSpecular*=.27+.73*max(lidFilm,smoothstep(.105,.62,max3(vColor.rgb)));
        float fleck=bead*smoothstep(.47,.96,reach);
        totalSpecular+=pool*(radiance*(.031+.237*fleck)+irradiance*(.019+.219*fleck));
        totalSpecular*=lidSeat<0.?.087:1.;
        #include <transmission_fragment>
      `)
      .replace('#include <output_fragment>',`
        // Only the cheek and brow attachments can reveal underlying skin.
        // Keep the opaque band wide enough to cover the cap throughout
        // a blink. Use the final pose so the edge never moves over the iris.
        float overlap=(lidSeat-skinRest.y-skinTravel.y)*sign(marginUV.y);
        float end=smoothstep(.55,.983,abs(x));
        float width=mix(.0106,.0039,end);
        float attachment=smoothstep(.00092,width,overlap);
        attachment*=smoothstep(.327,.716,abs(f)+.149*end);
        float opacity=lidSeat<0.?-lidSeat:1.-attachment;
        gl_FragColor=vec4(outgoingLight,opacity);
      `);
  }
}
