import {SkinMaterial} from './faces-skin.mjs';

const T=globalThis.THREE;

const optical=`
  varying vec3 eyeNormal, eyeAxis;
  varying float side;
  varying vec4 aperture;
  varying float closure;
`;

// The renderer has already applied each lamp's visibility and shadow map.
// Place its reflection on the wet surface above the iris.
const reflection=`
  float eyeFootprint, filmExposure, stroma;
  void lightEye(const in IncidentLight lamp,const in GeometricContext g,
                const in PhysicalMaterial m,inout ReflectedLight sum) {
    RE_Direct_Physical(lamp,g,m,sum);
    vec3 dome=normalize(eyeNormal);
    float facing=smoothstep(.0,.48,dot(lamp.direction,dome));
    // The curved cap gathers light on the side of the iris opposite
    // the source. The pupil and sclera have no radial fibres to light.
    float focus=saturate(dot(lamp.direction,eyeAxis-dome));
    sum.directDiffuse+=m.diffuseColor*lamp.color*(1.88*stroma*focus*focus*facing);

    // The camera fill covers a much wider solid angle than the key.
    // Filter a finite source over the projected pixel area at distance.
    float key=1.-smoothstep(.71,.992,dot(lamp.direction,g.viewDir));
    float filterArea=.27*eyeFootprint*eyeFootprint;
    vec3 delta=dome-normalize(lamp.direction+g.viewDir);
    // A fine bright core resolves inside a much broader reflection.
    // Stretch the latter along the horizon and conserve its area when
    // the camera pulls back. The broad fill fades at oblique angles.
    float d2=dot(delta,delta);
    float dy=dot(delta,viewMatrix[1].xyz);
    float halo=.0069+filterArea;
    float spot=.00176+filterArea;
    float ribbon=exp(-(d2+2.76*dy*dy)/halo)*.0069/halo;
    float core=exp(-d2/spot)*.00176/spot;
    float front=smoothstep(.26,.86,dot(eyeAxis,g.viewDir));
    float glint=mix(.034+.061*front,.148,key)*ribbon+(.584*key+.108*front)*core;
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
    this.pole=new T.Vector2();
    this.pigment=new T.Vector4();
    this.socketShade=.56;
  }
  copy(other){
    super.copy(other);
    this.lids=other.lids;
    this.focus=other.focus;
    this.pole.copy(other.pole);
    this.pigment.copy(other.pigment);
    this.socketShade=other.socketShade;
    return this;
  }
  onBeforeCompile(shader){
    shader.uniforms.eyeLids={value:this.lids};
    shader.uniforms.eyeFocus={value:this.focus};
    shader.uniforms.eyePole={value:this.pole};
    shader.uniforms.irisTone={value:this.pigment};
    shader.uniforms.socketShade={value:this.socketShade};
    shader.vertexShader='attribute vec4 rim, rimFit; uniform vec4 eyeLids; uniform vec2 eyeFocus, eyePole;\n'+optical+shader.vertexShader
      .replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec2 pose=position.x<0.?eyeLids.xy:eyeLids.zw;
        closure=pose.x;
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
        vec2 shell=(uv-.5)*vec2(8.,4.)+eyePole*vec2(side,1.);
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
      `);
    shader.fragmentShader='uniform float socketShade; uniform vec2 eyeFocus; uniform vec4 irisTone;\n'+optical+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float radius=length(vUv);
        float stretch=eyeFocus.y*(1.-smoothstep(.31,.892,radius));
        // Rotate the two fibre patterns independently while the vessels
        // stay aligned with the corners of the eye.
        float spin=1.337*side+irisTone.g;
        vec2 sampleAt=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*vUv;
        vec4 tissue=texture2D(map,.5+sampleAt*(1.+stretch)/vec2(8.,4.));
        vec3 white=texture2D(map,.5+vUv/vec2(8.,4.)).rgb;
        float limbus=smoothstep(.899,1.125,radius);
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
        float lashes=(.00057*sin(67.*x+131.*above)+.00041*cos(119.*x))
          *(1.-smoothstep(.032,.153,eyeFootprint))*(1.-smoothstep(.001,.012,above));
        float shadow=smoothstep(-.001,.0147,above+lashes);
        float margin=smoothstep(-.0004,.0054,below);
        float contact=smoothstep(-.0009,.0028,above+.47*lashes);
        float opening=(.357+.643*shadow)*(.661+.339*margin)*(.81+.19*contact)*blink;
        float corner=smoothstep(.382,.956,abs(x));
        float lidScreen=contact*smoothstep(.0001,.0029,below);
        filmExposure=lidScreen*(1.-.71*corner)*(1.-.62*limbus)*blink;
        // The warm caruncle and the translucent crescent next to it
        // sit on the nasal side, fixed to the lids as the eye turns.
        float offset=aperture.y-.369;
        float edge=x+.814*offset*offset+.017*sin(offset*11.);
        float tear=1.-smoothstep(-.839,-.664,edge);
        float ridge=1.-smoothstep(.012,.084,abs(edge+.704));
        diffuseColor.rgb*=mix(vec3(1.),vec3(.914,.594,.54),corner);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.419,.152,.131),tear);
        diffuseColor.rgb*=1.-.212*ridge;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(mix(normal,dome,.413));
      `)
      .replace('#include <transmission_fragment>',`
        // Fresnel reflection of the studio or sky probe. The moving
        // upper lid masks both the source and its reflection in the tear film.
        float grazing=1.-saturate(dot(geometry.viewDir,dome));
        float fresnel=.034+.33*pow(grazing,5.);
        float profile=1.-smoothstep(.17,.84,dot(eyeAxis,geometry.viewDir));
        #ifdef USE_ENVMAP
          vec3 sky=getIBLRadiance(geometry.viewDir,dome,.066+.197*limbus);
          // The lower cornea mirrors the ground. The brow cuts into
          // the reflection of the sky as the upper margin descends.
          float horizon=dot(reflect(-geometry.viewDir,dome),viewMatrix[1].xyz);
          float skyBand=smoothstep(-.108,.22,horizon)*(1.-smoothstep(.45,.92,horizon));
          // At a grazing angle even a narrow sliver of cornea reflects
          // the surrounding sky. Keep the source tied to world space.
          float strip=1.-smoothstep(.009,.092+eyeFootprint,abs(horizon-.211));
          vec3 glancing=irradiance*(.009+.149*strip)*profile*(1.-limbus);
          totalSpecular+=filmExposure*(sky*fresnel*(.49+1.87*skyBand)+glancing);
          // Moisture climbs a little way up the globe. At a distance
          // filter that narrow reflection over its projected pixel width.
          float water=below-.00061-.00027*sin(17.*x+side);
          float width=.00049+.54*fwidth(below);
          float rimLight=exp(-(water*water)/(width*width))*.00049/width;
          float ripple=.51+.23*sin(21.*x+side)+.16*cos(43.*x-3.*side);
          float bead=exp(-416.*offset*offset-356.*(x+.813)*(x+.813));
          totalSpecular+=(bead*lidScreen+contact*rimLight*ripple)*(.097*sky+.184*irradiance);
        #endif
        // Brighten only the translucent fibres beneath the pupil.
        float crescent=stroma*smoothstep(.071,.739,-vUv.y);
        totalDiffuse+=reflectedLight.indirectDiffuse*crescent*vec3(1.13,.88,.67);
        // Compress incident light before the eyelid shadow. Otherwise
        // bright shots flatten the shadow and expose a white cutout.
        totalDiffuse/=1.+(.57+(1.49+1.1*socketShade)*limbus)*max3(totalDiffuse);
        float flank=smoothstep(1.04,2.04,radius);
        vec3 socket=mix(vec3(.94,.876,.802),vec3(.681,.537,.493),socketShade);
        totalDiffuse*=mix(vec3(1.),socket*(1.-.328*flank),limbus);
        totalDiffuse*=opening*(1.-.302*corner)*(1.-.27*limbus*(1.-shadow));
        // In profile the temple shields the far end of the sclera from
        // skylight. The cap can still reflect light near the limbus.
        float shield=smoothstep(.046,.798,x);
        totalDiffuse*=1.-profile*(.097+.31*shield*limbus);
        // A little light transmitted by the folded lid warms the
        // corner and breaks up the hard border under the lash roots.
        vec3 scatter=irradiance*vec3(.054,.024,.017)*blink;
        totalDiffuse+=scatter*(.59*corner+.17*(1.-shadow)+.26*(1.-margin)+.71*tear+.33*ridge);
        float visible=smoothstep(.015,.379,dot(geometry.viewDir,dome));
        // When a few pixels cover the whole iris, integrate the warm
        // backscatter beneath the cornea. Limit the small sun image in
        // proportion to the light on the socket so it never reads as an LED.
        float small=smoothstep(.067,.24,eyeFootprint);
        float unlit=1.-smoothstep(.019,.11,max3(totalDiffuse));
        float dim=unlit*small;
        totalDiffuse+=irradiance*vec3(.048,.027,.012)*stroma*opening*dim;
        totalSpecular*=blink*visible*(.733+.267*opening)*mix(1.,.445,limbus)
          /(1.+(.84+4.8*dim)*max3(totalSpecular));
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
        diffuseColor.rgb*=mix(vec3(1.),vec3(1.11,.746,.697),lidFilm);
      `)
      .replace('#include <transmission_fragment>',`
        // The concave meniscus follows the lower tarsus. Its long sky
        // reflection breaks up along the rim and vanishes during closure.
        float f=marginUV.y;
        float x=marginUV.x;
        float pixel=max(.003,fwidth(f));
        float pool=lidFilm*lidFilm;
        float roll=f-.024+.009*sin(13.*x)+.005*sin(32.*x+1.71);
        float radius=.014+.41*pixel;
        float bead=exp(-(roll*roll)/(radius*radius))*.014/radius;
        // Use the filtered probe already evaluated for the wet margin.
        // It changes colour with the sky and disappears in the dark.
        totalSpecular*=.27+.73*max(lidFilm,smoothstep(.105,.62,max3(vColor.rgb)));
        totalSpecular+=pool*(radiance*(.019+.126*bead)+irradiance*(.012+.129*bead));
        totalSpecular*=lidSeat<0.?.087:1.;
        #include <transmission_fragment>
      `)
      .replace('#include <output_fragment>',`
        // Only the cheek and brow attachments can reveal underlying skin.
        // Keep the opaque band wide enough to cover the cap throughout
        // a blink. Use the final pose so the edge never moves over the iris.
        float overlap=(lidSeat-skinRest.y-skinTravel.y)*sign(marginUV.y);
        float width=.005+.011*(1.-x*x);
        float attachment=smoothstep(.0012,width,overlap);
        attachment*=smoothstep(.388,.689,abs(f)+.037*x*x)*(.39+.61*lidClosure);
        float opacity=lidSeat<0.?-lidSeat:1.-attachment;
        gl_FragColor=vec4(outgoingLight,opacity);
      `);
  }
}
