import { lightCount } from '../particles.js';

const T = globalThis.THREE;

// Rotate the two sampling patterns once. Only their pixel radius changes
// with depth. The aperture samples its center separately before turn one.
function spiral(first, count, radius) {
  const offsets = new Float32Array(2 * count);
  let x = 1, y = 0;
  for (let turn = 0; turn < first + count; turn++) {
    if (turn >= first) {
      const i = 2 * (turn - first), r = radius(turn);
      offsets[i] = x * r;
      offsets[i + 1] = y * r;
    }
    [x, y] = [-.7374 * x - .6755 * y, .6755 * x - .7374 * y];
  }
  return offsets;
}
const bounceTaps = spiral(0, 10, (k) => 0.105 + 0.096 * k);
const apertureTaps = spiral(1, 12, (k) => Math.sqrt(k / 12));
const mistFalloff = 0.48;
const harborCount = 2;
const reflectionDepth = 21;

const header = `
  #include <packing>
  varying vec2 v;
  uniform sampler2D plate, zBuffer;
  uniform mat4 toWorld;
  uniform vec4 projection, rays, grid;
  uniform vec2 dx, platePixels;
  // Keep UV homogeneous so a ray needs only one projection of each
  // endpoint or direction. Linear steps in divided UV would bend the ray.
  vec3 project(vec3 p){
    return vec3(p.xy*projection.xy+p.z*projection.zw,-p.z);
  }
  vec3 sight(vec2 uv){
    return vec3((uv*2.-1.)*rays.xy+rays.zw,-1.);
  }
  // A resolved depth texel belongs to the ray through its own center.
  // Reprojecting along the output ray tilts flat surfaces and causes
  // alternating stripes in contact shadows at fractional sample ratios.
  vec2 plateTexel(vec2 uv){
    return clamp(floor(uv*platePixels),vec2(0.),platePixels-1.);
  }
  vec3 depthRay(vec2 texel){
    return vec3(texel*grid.xy+grid.zw,-1.);
  }
  uniform float rain, night, farPlane, nearPlane;
  uniform int flight;
  float depth(vec2 at) {
    return -perspectiveDepthToViewZ(texture2D(zBuffer,at).r,nearPlane,farPlane);
  }
  float interleave(vec2 pixel) {
    return fract(52.982*fract(dot(pixel,vec2(.06711056,.00583715))));
  }
  float luma(vec3 rgb) { return dot(rgb,vec3(.26,.63,.11)); }
`;

// Integrate visible sun along a shortened view ray, using the same
// directional shadow atlas as the hulls. RGB stores scattered highlights
// and alpha stores the exposed fraction of the air column.
const scatter = `
  uniform sampler2D occluders;
  uniform vec4 lamps[${lightCount}];
  uniform vec3 radiance[${lightCount}];
  uniform vec4 lanterns[${harborCount}];
  uniform vec3 beams[${harborCount}];
  // Closest approach to a finite, widening cone above the water.
  // The first visible surface cuts the beam and catches its footprint.
  vec3 harborMist(vec3 ray, float reach){
    float energy=0.;
    for(int i=0;i<${harborCount};i++){
      if(lanterns[i].w<=0.)continue;
      vec3 delta=lanterns[i].xyz-toWorld[3].xyz;
      float along=dot(ray,delta), lengthwise=dot(ray,beams[i]);
      vec3 offset=delta-ray*along, span=beams[i]-ray*lengthwise;
      float t=clamp(-dot(offset,span)/max(.001,dot(span,span)),0.,1.);
      vec3 miss=offset+span*t;
      float d2=dot(miss,miss);
      if(d2>.64)continue;
      float width=.105+.38*t;
      float visible=smoothstep(-width,width,reach-along-t*lengthwise);
      float core=max(0.,1.-d2/(width*width));
      float bulb=.4/(1.+54.*dot(offset,offset))*smoothstep(-.17,.17,reach-along);
      vec3 land=ray*reach-delta-beams[i];
      float pool=max(0.,1.-dot(land,land)*2.37);
      energy+=lanterns[i].w*(bulb*(1.-d2/.64)+visible*core*core*(.39-.25*t)+.16*pool*pool);
    }
    return vec3(1.,.73,.42)*energy;
  }
  // Integrate each radial light through the portion of mist between the
  // eye and the first opaque surface. Clip both ends of the chord, including
  // the case where a close camera is inside the volume.
  vec3 lightMist(vec3 ray, float reach) {
    vec3 energy=vec3(0.);
    for(int i=0;i<${lightCount};i++){
      if(radiance[i]==vec3(0.))continue;
      vec3 delta=lamps[i].xyz-toWorld[3].xyz;
      float axial=dot(delta,ray);
      vec3 across=delta-axial*ray;
      float inv=lamps[i].w*(1.53-.31*rain);
      float cap=1.-dot(across,across)*inv*inv;
      if(cap<=0.)continue;
      float span=sqrt(cap);
      vec2 endPoints=clamp(vec2(-axial,reach-axial)*inv,-span,span);
      // Integrate a quadratic density with zero contribution on the rim.
      vec2 sum=endPoints*(cap-endPoints*endPoints/3.);
      energy+=radiance[i]*(sum.y-sum.x)*cap;
    }
    return energy*(.29+.22*rain);
  }
  uniform mat4 toSun;
  uniform vec3 sun;
  vec3 gather(vec2 d) {
    vec4 sampleLight=texture2D(plate,d);
    vec3 c=sampleLight.rgb;
    // A large water highlight should not flare across an entire formation.
    return min(c,vec3(4.))*mix(.11,1.,clamp(sampleLight.a,0.,1.))*smoothstep(.55,1.36,max(c.g,max(c.r,c.b)));
  }
  void main(){
    vec2 dd=dx*1.5;
    vec3 glow=(gather(v+dd)+gather(v-dd)+gather(v+vec2(dd.x,-dd.y))+gather(v+vec2(-dd.x,dd.y)))*.25;
    vec3 dir=mat3(toWorld)*sight(v);
    float range=min(58.,depth(v)*length(dir));
    vec3 ray=normalize(dir);
    vec3 march=ray*range;
    float start=interleave(gl_FragCoord.xy);
    vec3 src=(toSun*vec4(toWorld[3].xyz,1.)).xyz;
    vec3 stepLight=(toSun*vec4(march,0.)).xyz;
    // Equal height increments give a constant density ratio. Clamp the
    // sampled density only, so the ray can cross the waterline either way.
    float density=exp(-.078*(toWorld[3].y+march.y*start/14.));
    float ratio=exp(-.078*march.y/14.);
    float lit=0.;
    for(int i=0;i<14;i++){
      float t=(float(i)+start)/14.;
      vec3 p=src+t*stepLight;
      if(all(lessThan(abs(p-.5),vec3(.5)))){
        float sh=unpackRGBAToDepth(texture2D(occluders,p.xy));
        lit+=step(p.z-.00018,sh)*min(1.,density);
      }
      density*=ratio;
    }
    float forward=max(0.,dot(ray,sun));
    float phase=.19+1.52*pow(forward,4.)+3.64*pow(forward,18.);
    if(rain>0.)glow+=harborMist(ray,range);
    gl_FragColor=vec4(glow+lightMist(ray,range),lit*phase*range*.0024);
  }`;
const blur = `
  uniform sampler2D sheet;
  uniform vec2 axis;
  void main(){
    vec4 sum=texture2D(sheet,v)*.227;
    sum+=(texture2D(sheet,v+axis*1.385)+texture2D(sheet,v-axis*1.385))*.3162;
    sum+=(texture2D(sheet,v+axis*3.23)+texture2D(sheet,v-axis*3.23))*.0703;
    gl_FragColor=sum;
  }`;
// Trace at half resolution. Premultiply by hit confidence so missing
// information fades into the water instead of breaking the reflected hull.
const mirror = `
  // Reject rays behind the near plane or crossing the screen boundary.
  vec4 reflection(vec3 origin,vec3 dir){
    vec3 base=project(origin), slope=project(dir);
    float travel=.026;
    for(int i=0;i<18;i++){
      vec3 q=base+slope*travel;
      if(q.z<nearPlane)break;
      vec2 at=q.xy/q.z;
      if(any(greaterThan(abs(at-.5),vec2(.5))))break;
      float delta=q.z-depth(at);
      if(delta>.002 && delta<.095+.24*travel){
        // Reproject to the front of the intercepted silhouette. Reading
        // the first coarse sample produces stair steps under moving boots.
        float a=max(0.,(travel-.021)/1.32),b=travel;
        for(int j=0;j<3;j++){
          float mid=(a+b)*.5;
          vec3 point=base+slope*mid;
          vec2 uv=point.xy/point.z;
          if(point.z>depth(uv)){b=mid;at=uv;}
          else {a=mid;}
        }
        float edge=1.-smoothstep(.35,.5,max(abs(at.x-.5),abs(at.y-.5)));
        vec4 hit=texture2D(plate,at);
        float conf=clamp(hit.a,0.,1.)*edge*exp(-.35*travel);
        return vec4(hit.rgb*conf,conf);
      }
      travel=travel*1.32+.021;
    }
    return vec4(0.);
  }
  void main(){
    float z=depth(v);
    float cover=1.-texture2D(plate,v).a;
    vec3 p=depthRay(plateTexel(v))*z;
    vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
    vec3 up=vec3(0.,1.,0.)*mat3(toWorld);
    if(z>=${reflectionDepth}. || (cover<.03 && rain<.05) || dot(normal,up)<.79){
      gl_FragColor=vec4(0.);
      return;
    }
    vec3 water=normalize(mix(normal,up,.82*cover));
    gl_FragColor=reflection(p+water*.009,reflect(normalize(p),water));
  }`;
// Fog and passing shadows belong to the surface before it goes out of
// focus. Projecting through raw depth afterwards draws hard silhouettes.
const atmosphere = `
  uniform sampler2D cloudField;
  uniform vec3 sun, viewSun;
  uniform float clock, outdoors, focus;
  uniform vec2 eyeMist;
  uniform vec3 horizon, sunRadiance, vapor;
  uniform float grazing, mistStrength;
  vec3 atmosphere(vec3 color,vec3 here,float z){
    if(z<110. && outdoors>.5) {
      // Project two moving cloud layers in world space along the sun ray.
      // The same band crosses the road, the walker and its nearby props.
      vec3 p=(toWorld*vec4(here,1.)).xyz;
      vec2 cloudUV=p.xz-p.y*sun.xz/max(.17,sun.y);
      vec2 wind=vec2(-.57,.29)*clock;
      float high=texture2D(cloudField,(cloudUV+wind)*.0067).a;
      float low=texture2D(cloudField,(cloudUV.yx+.39*wind.yx)*.0187).a;
      float shade=smoothstep(.33,.65,high*.67+low*.33);
      float local=1.-smoothstep(46.,110.,z);
      float strength=local*(1.-night*.73)*(1.-smoothstep(.33,.87,luma(color)));
      color*=mix(vec3(1.),mix(vec3(1.127,1.043,.972),vec3(.49,.654,.79),shade),strength);
      // None of the three air layers reach in front of this plane.
      // Keep the cloud projection above it, including at the camera.
      float start=(.90-.32*rain)*focus;
      if(z<=start)return color;
      // Drifting banks of humid air near the water. Integrate an exponential
      // height falloff along the eye ray, so the layer thins above the banks.
      float h=max(0.,p.y), span=abs(eyeMist.x-h);
      float density=exp(-${mistFalloff}*h);
      float column=span<.01 ? density : abs(eyeMist.y-density)/(${mistFalloff}*span);
      float moisture=smoothstep(.26,.72,low*.72+high*.28);
      float path=column*(z-start);
      float veil=(1.-exp(-path*(.053+.077*rain)))*(.28+.54*moisture);
      color=mix(color,vapor,veil*local*mistStrength);
      // Let distant terrain catch a little of the key light before it
      // disappears into the humid bank. This starts behind the tracked
      // formation, so the tactical read retains a clean foreground plane.
      float groundAir=density*density*density;
      float retreat=smoothstep(start+.16*focus,start+1.74*focus,z);
      float sunward=pow(max(0.,dot(normalize(here),viewSun)),2.4);
      float directionalMist=local*groundAir*retreat*(.012+.039*sunward)*
                            mix(.58,1.,moisture)*(1.-.48*night)*(1.-.42*shade);
      vec3 scatterTint=mix(vapor,mix(horizon,sunRadiance*.36,.19),.31+.52*sunward);
      color=mix(color,scatterTint,directionalMist);
      // A shallower layer of spray lies close to the water. Shoulders
      // and rooflines emerge from it even as the road behind recedes.
      if(grazing>0.){
        float bank=flight==2?smoothstep(1.7,4.,z/focus):smoothstep(.94,1.76,z/focus);
        float depthBand=grazing*bank*(.13+.49*moisture+.13*rain)*(.40+.84*groundAir);
        float forward=max(0.,dot(here,viewSun));
        vec3 light=horizon*(1.08-.36*shade)+sunRadiance*(.077*forward*forward/dot(here,here));
        color=mix(color,light,depthBand*local);
      }
    }
    // Separate distant tiers of the city from the playable plane. The
    // tactical camera is much higher and must retain near-field contrast.
    if(z<=1.24*focus)return color;
    float air=1.-exp(-(z-1.24*focus)*mix(.025,.038,night*.4+rain*.6));
    vec3 daylight=mix(vec3(.322,.418,.473),vec3(.037,.075,.155),night);
    color=mix(color,daylight,air*mistStrength*(flight>0?.64:.24)*(1.-smoothstep(120.,210.,z)));
    return color;
  }`;
// Reuse the horizontal haze target after the vertical pass. The mask
// travels through the filter with the radiance so a moving helmet never
// bleeds into the city behind it.
const farField =
  atmosphere +
  `
  void main(){
    vec4 total=vec4(0.);
    float range=0.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 at=v+vec2(float(x),float(y))*dx;
      float z=depth(at);
      if(z<=1.21*focus)continue;
      vec3 c=texture2D(plate,at).rgb;
      float weight=smoothstep(1.21,1.38,z/focus);
      total+=vec4(c,1.)*weight;
      range+=z*weight;
    }
    // Integrate atmosphere once at the depth of the accepted far samples.
    // Excluded foreground fragments affect neither distance nor radiance.
    if(total.a==0.){gl_FragColor=vec4(0.);return;}
    float z=range/max(.0001,total.a);
    vec3 c=atmosphere(total.rgb/max(.0001,total.a),sight(v)*z,z);
    gl_FragColor=vec4(c,1.)*(total.a/9.);
  }`;
const finish =
  atmosphere +
  `
  uniform sampler2D haze, mirrorMap, defocused, groundGrid;
  uniform float gridScale;
  uniform vec4 lamps[${lightCount}];
  uniform vec3 radiance[${lightCount}];
  // The baked survey looks down -Y with image up pointing toward -Z.
  // Sample in the direction of the receiving facet, including offscreen
  // returns under a vehicle. Suppress the return for sky-facing decks.
  vec3 irradiance(vec3 c,vec3 p,vec3 normal){
    vec3 n=mat3(toWorld)*normal;
    vec3 w=(toWorld*vec4(p,1.)).xyz;
    vec2 tile=(w.xz+.76*n.xz+4.)*gridScale;
    vec4 bounce=texture2D(groundGrid,vec2(tile.x,1.-tile.y));
    float edge=max(abs(tile.x-.5),abs(tile.y-.5));
    float nearGround=(1.-smoothstep(1.4,4.,w.y))*(1.-smoothstep(.46,.50,edge));
    float open=1.-(1.-bounce.a)*.72*nearGround;
    vec3 spread=bounce.rgb*mix(vec3(1.,.95,.88),vec3(.31,.53,.94),night);
    vec3 receiver=vec3(.067)+min(c,vec3(.48))*.73;
    float facing=clamp(.58-.62*n.y,0.,1.);
    // Reflect a fraction of the live blast back off the patch underneath
    // it. Direct lighting and the first return share one emitter lifetime.
    if(facing>.02 && nearGround>.0){
      for(int i=0;i<${lightCount};i++){
        if(radiance[i]==vec3(0.))continue;
        vec3 delta=(w-lamps[i].xyz)*lamps[i].w;
        float pool=max(0.,1.-dot(delta,delta)*.62);
        spread+=radiance[i]*(.27+bounce.rgb)*pool*pool*2.2;
      }
    }
    return c*open+spread*receiver*facing*nearGround;
  }
  uniform float pixelPitch;
  uniform vec2 bounceTaps[${bounceTaps.length / 2}], apertureTaps[${apertureTaps.length / 2}];
  // SSR sees the first opaque surface, but an airborne emitter has no
  // depth footprint. Project its finite angular width onto wet facets.
  vec3 wetLight(vec3 p, vec3 outgoing, float roughness) {
    vec3 energy=vec3(0.);
    for(int i=0;i<${lightCount};i++){
      if(radiance[i]==vec3(0.))continue;
      vec3 toLamp=(lamps[i].xyz-p)*lamps[i].w;
      float hit=dot(outgoing,toLamp);
      vec3 miss=toLamp-outgoing*hit;
      float width=.025+roughness*max(0.,hit);
      float response=width*width/(width*width+dot(miss,miss));
      energy+=radiance[i]*response*response*smoothstep(.0,.07,hit)*(1.-smoothstep(.18,.79,hit));
    }
    return energy;
  }
  // Resolve small gaps between a shoe or track and the floor that fall
  // inside the sun atlas bias. Ignore deep jumps at foreground silhouettes.
  float contact(vec3 p,vec3 n,float pitch){
    float facing=dot(n,viewSun);
    if(facing<.05)return 0.;
    float source=0.;
    float stepLength=clamp(pitch*2.07,.003,.032);
    vec3 q=project(p+n*stepLength*.68), slope=project(viewSun);
    for(int i=0;i<6;i++){
      float t=(float(i)+1.)*stepLength;
      vec3 probe=q+slope*t;
      float delta=probe.z-depth(probe.xy/probe.z);
      float blocked=smoothstep(stepLength*.29,stepLength*.94,delta)*
                    (1.-smoothstep(.042+t,.11+1.6*t,delta));
      source=max(source,blocked*(1.-.127*float(i)));
      // The next sample's maximum falls each step. Once a blocker
      // exceeds it, no more distant hit can change the result.
      if(source>=1.-.127*float(i+1))break;
    }
    return source*smoothstep(.05,.38,facing);
  }
  vec3 indirect(vec3 color, vec3 center, vec3 n, vec3 up, float scale){
    float occ=0.;
    vec3 bounced=vec3(0.);
    // Work in pixel space. Rotating UV offsets stretches contact across
    // the wide axis of the display, especially under narrow legs.
    float pitch=pixelPitch*scale;
    vec2 radius=dx*clamp(.222/pitch,6.,54.);
    // Resolve contacts in world units. A screen-space radius that grows
    // with camera distance can cast an entire second hull on the road.
    float falloff=1./(.269+16.*pitch*pitch);
    for(int k=0;k<${bounceTaps.length / 2};k++){
      vec2 xy=v+radius*bounceTaps[k];
      vec2 pixel=plateTexel(xy);
      float z=texelFetch(zBuffer,ivec2(pixel),0).r;
      vec3 side=-perspectiveDepthToViewZ(z,nearPlane,farPlane)*depthRay(pixel)-center;
      float d2=dot(side,side);
      vec3 dir=side*inversesqrt(d2+.000001);
      float obscured=max(0.,dot(n,dir)-.09)*max(0.,1.-d2*falloff);
      occ+=obscured;
      // Use the exact texel that blocked this ray. Bilinear filtering
      // would borrow sky at an edge. Upward-facing ground returns more
      // of its light to a low panel than the underside of a tread does.
      if(obscured>.015 && d2<.269){
        vec3 light=texelFetch(plate,ivec2(pixel),0).rgb;
        bounced+=obscured*light*(.94-.70*dot(up,dir));
      }
    }
    float shadow=contact(center,n,pitch);
    float shade=min(.78,occ*.235+.42*shadow);
    vec3 diffuse=min(bounced,vec3(1.24))*(.028+.167*color);
    return color*(1.-shade)+diffuse;
  }
  // A subpixel diagonal across steel against sky should fade through
  // fractional coverage instead of winking between black and white.
  vec3 resolve(vec3 color) {
    // Filter linear radiance before the display curve. A wider footprint
    // covers oblique plate seams even as they move between output pixels.
    vec2 q=dx*.585;
    vec3 sw=texture2D(plate,v-q).rgb;
    vec3 se=texture2D(plate,v+vec2(q.x,-q.y)).rgb;
    vec3 nw=texture2D(plate,v+vec2(-q.x,q.y)).rgb;
    vec3 ne=texture2D(plate,v+q).rgb;
    float a=luma(sw),b=luma(se),c=luma(nw),d=luma(ne);
    float y=luma(color), lo=min(min(a,b),min(c,d)),hi=max(max(a,b),max(c,d));
    float contrast=max(hi,y)-min(lo,y);
    if(contrast<max(.026,.12*hi))return color;
    vec2 tangent=vec2(a+b-c-d,b+d-a-c);
    float strength=length(tangent);
    tangent*=dx/max(.08,strength);
    vec3 along=.5*(texture2D(plate,v-.65*tangent).rgb+texture2D(plate,v+.65*tangent).rgb);
    float edge=abs(.25*(a+b+c+d)-y)/contrast;
    // A glint or an isolated line has no reliable tangent. Conserve its
    // energy over the footprint instead of returning a flashing center.
    float impulse=1.-smoothstep(.08,.64,strength/contrast);
    vec3 aa=mix(color,along,.33+.59*smoothstep(.08,.58,edge));
    return mix(aa,(sw+se+nw+ne)*.25,.57*impulse*edge);
  }
  void main(){
    vec4 surface=texture2D(plate,v);
    // Additive emitters can write coverage above one on an HDR plate.
    // Reflection and exposure masks must remain physical fractions.
    surface.a=clamp(surface.a,0.,1.);
    vec3 color=surface.rgb;
    vec4 shaft=texture2D(haze,v);
    float z=depth(v);
    vec3 d=depthRay(plateTexel(v)), here=d*z;
    vec3 normal=normalize(cross(dFdx(here),dFdy(here)));
    float continuous=1.-smoothstep(.018,.10,fwidth(z)/z);
    // A follow camera tracks one member of a formation. Stop the lens
    // down to keep the second rank legible as it passes the subject.
    float blur=flight>0 ? smoothstep(1.30,1.83,z/focus*(flight==2?.72:1.)) : 0.;
    vec3 farColor=vec3(0.);
    if(blur>0.){
      vec2 radius=dx*((1.-focus*1.22/z)*clamp(.0086/dx.y,4.,14.)*(flight==2?.53:1.));
      vec4 sum=texture2D(defocused,v);
      for(int i=0;i<${apertureTaps.length / 2};i++){
        vec2 at=v+radius*apertureTaps[i];
        vec4 sampleColor=texture2D(defocused,at);
        sum+=sampleColor*(.74+1.76*luma(sampleColor.rgb));
      }
      if(sum.a>.25)farColor=sum.rgb/sum.a;
      else blur=0.;
    }
    if(blur<1.)color=resolve(color);
    // Occlusion and reflections drawn in focus on a blurred background
    // produce a second, sharp outline around railings and foliage.
    if(z<56. && blur<1.){
      vec3 up=vec3(0.,1.,0.)*mat3(toWorld);
      // Fade both screen-space contributions before the tap cutoff. A
      // high command camera can put the entire cutoff across open ground.
      vec3 bounce=mix(color,indirect(color,here,normal,up,z),continuous);
      color=mix(irradiance(bounce,here,normal),color,smoothstep(44.,56.,z));
      float level=dot(up,normal);
      float wet=max(1.-surface.a,.18*rain)*smoothstep(.80,.977,level);
      if(wet>.04 && z<${reflectionDepth}.){
        vec2 stepUV=dx*2.8;
        vec4 b=texture2D(mirrorMap,v)*.28;
        b+=.12*(texture2D(mirrorMap,v+stepUV)+texture2D(mirrorMap,v-stepUV));
        b+=.12*(texture2D(mirrorMap,v+stepUV*vec2(1.,-1.))+texture2D(mirrorMap,v-stepUV*vec2(1.,-1.)));
        b+=.12*(texture2D(mirrorMap,v+vec2(0.,stepUV.y*1.9))+texture2D(mirrorMap,v-vec2(0.,stepUV.y*1.9)));
        float glint=pow(1.-clamp(dot(normal,-normalize(d)),0.,1.),2.);
        float hot=smoothstep(.025,.29,b.r-b.b);
        float range=wet*(1.-smoothstep(12.,${reflectionDepth}.,z));
        color+=(b.rgb-color*b.a)*range*(.23+.49*glint+.35*hot);
        vec3 p=(toWorld*vec4(here,1.)).xyz;
        vec3 reflected=mat3(toWorld)*reflect(normalize(d),normal);
        color+=wetLight(p,reflected,.134+.096*surface.a)*range*(.52+.94*glint);
      }
    }
    if(blur<1.)color=atmosphere(color,here,z);
    color=mix(color,farColor,blur);
    color+=min(.53,shaft.a)*sunRadiance*(flight>0?.158:.048);
    // The core of an impact keeps its color while its light catches nearby
    // smoke. Scale the skirt by the hot excess, not by plate brightness.
    vec3 halo=shaft.rgb;
    float heat=max(halo.r-1.24*halo.b,0.);
    // Overlapping bursts add radiance. Keep their skirts from growing
    // quadratically and erasing a vehicle between two flashes.
    color+=halo*((flight>0?.17:.12)+.26*heat/(1.+2.8*heat));
    #ifdef RADIANCE
      if(flight==1){
        // Only the bright core of a light produces a horizontal flare.
        // Accumulate at haze resolution so the streak survives thin tracers.
        vec3 streak=vec3(0.);
        for(int i=1;i<=8;i++){
          float r=float(i)/8.;
          vec2 du=vec2(.144*r*r,0.);
          vec3 a=texture2D(haze,v-du).rgb,b=texture2D(haze,v+du).rgb;
          streak+=max(a-.38,vec3(0.))+max(b-.38,vec3(0.));
        }
        color+=streak*vec3(.027,.042,.056);
      }
      // Expose once, after the water, scattering and aperture have shared
      // the same scene-linear highlights. Preserve colored weapon cores.
      vec3 x=max(vec3(0.),color*.96-.004);
      x/=1.+.60*(1.-surface.a)*max(x.r,max(x.g,x.b));
      vec3 developed=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
      vec3 chroma=x/max(.001,max(x.r,max(x.g,x.b)));
      color=developed*mix(vec3(1.),chroma,.18*smoothstep(.53,2.,luma(x)));
    #endif
    color*=mix(vec3(.74,.984,1.135),vec3(1.102,1.021,.899),smoothstep(.026,.53,luma(color)));
    float vignette=dot(v-.5,v-.5);
    color*=1.-vignette*(flight>0?.94:.39);
    float y=luma(color);
    // A soft toe keeps the blue fill on the underside of plates while
    // separating sunlit surfaces from the cloud bands.
    color=mix(vec3(y),color,mix(1.04,.89,smoothstep(.23,.89,y)));
    color*=mix(.70,1.12,smoothstep(.018,.34,y));
    color=pow(max(vec3(.00014),color),vec3(1.143));
    color=1.-(1.-color)/(1.+.115*color);
    // A continuous shoulder keeps the hottest plate seams visible.
    vec3 over=max(color-.67,vec3(0.));
    color=min(color,vec3(.67))+over/(1.+over/.33);
    gl_FragColor=vec4(color,1.);
    #include <encodings_fragment>
    gl_FragColor.rgb+=(interleave(gl_FragCoord.xy)-.5)*.008;
  }`;

export function lens(field) {
  const { renderer, camera, scene, key } = field;
  const region = scene.userData.region;
  // Resolve multisampled HDR only where the color attachment supports it.
  // Core WebGL2 implementations without renderable floats keep the LDR path.
  const gl = renderer.getContext?.();
  const hdr = gl && renderer.extensions.has('EXT_color_buffer_float') &&
    gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES).some((n) => n >= 2);
  const type = hdr ? T.HalfFloatType : T.UnsignedByteType;
  const plate = new T.WebGLRenderTarget(4, 4, { samples: 2, type });
  plate.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const fog = new T.WebGLRenderTarget(1, 1, { depthBuffer: false, type });
  const temp = fog.clone(),
    reflections = fog.clone();
  const dayMist = new T.Color(0.353, 0.453, 0.506);
  const nightMist = new T.Color(0.056, 0.129, 0.211);
  const size = new T.Vector2(), output = new T.Vector2();
  const surface = new T.Mesh(new T.PlaneGeometry(2, 2), null);
  surface.frustumCulled = false;
  const eye = new T.Camera();
  const { lamps, radiance } = field.fx.stream.smoke.mesh.material.uniforms;
  const u = {
    lamps,
    radiance,
    lanterns: { value: Array.from({ length: harborCount }, () => new T.Vector4()) },
    beams: { value: Array.from({ length: harborCount }, () => new T.Vector3()) },
    groundGrid: { value: scene.userData.irradiance },
    gridScale: { value: 1 / (field.size + 8) },
    plate: { value: plate.texture },
    zBuffer: { value: plate.depthTexture },
    nearPlane: { value: camera.near },
    farPlane: { value: camera.far },
    projection: { value: new T.Vector4() },
    rays: { value: new T.Vector4() },
    grid: { value: new T.Vector4() },
    bounceTaps: { value: bounceTaps },
    apertureTaps: { value: apertureTaps },
    toWorld: { value: camera.matrixWorld },
    toSun: { value: key.shadow.matrix },
    sun: { value: new T.Vector3() },
    sunRadiance: { value: new T.Color() },
    viewSun: { value: new T.Vector3() },
    pixelPitch: { value: 0 },
    // The dry steppe spans several times the harbor sightline. Keep the
    // second army readable through the backlight of a low tracking shot.
    mistStrength: { value: region?.steppe ? 0.56 : 1 },
    grazing: { value: 0 },
    vapor: { value: new T.Color() },
    eyeMist: { value: new T.Vector2() },
    occluders: { value: null },
    flight: { value: 0 },
    focus: { value: 1 },
    dx: { value: new T.Vector2() },
    platePixels: { value: new T.Vector2() },
    rain: { value: 0 },
    night: { value: 0 },
    axis: { value: new T.Vector2() },
    sheet: { value: null },
    haze: { value: fog.texture },
    defocused: { value: temp.texture },
    mirrorMap: { value: reflections.texture },
    clock: { value: 0 },
    cloudField: { value: scene.userData.surfaceMaps[10] },
    horizon: { value: new T.Color() },
    outdoors: { value: region?.orbital || region?.lunar ? 0 : 1 },
  };
  function make(code) {
    return new T.ShaderMaterial({
      vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      defines: hdr ? { RADIANCE: 1 } : {},
      fragmentShader: header + code,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: u,
    });
  }
  const volume = make(scatter),
    trace = make(mirror),
    soften = make(blur),
    downsample = make(farField),
    compose = make(finish);
  function pass(mat, dest) {
    surface.material = mat;
    renderer.setRenderTarget(dest);
    renderer.render(surface, eye);
  }
  let prepared = false, plateScale = 0;
  const projected = new T.Vector3();
  const visible = [];
  function harborLights(rain) {
    visible.length = 0;
    if (rain && scene.userData.harborLights) {
      for (const light of scene.userData.harborLights) {
        projected.copy(light.source).addScaledVector(light.beam, 0.5).project(camera);
        if (Math.abs(projected.z) > 1 || light.cover.getX(light.i) <= 0) continue;
        light.edge = Math.max(Math.abs(projected.x), Math.abs(projected.y));
        if (light.edge < 1.35) visible.push(light);
      }
      visible.sort((a, b) => a.edge - b.edge);
    }
    for (let i = 0; i < harborCount; i++) {
      const light = visible[i], lamp = u.lanterns.value[i];
      lamp.w = 0;
      if (!light) continue;
      lamp.copy(light.source);
      lamp.w = rain * light.cover.getX(light.i) * (1 - T.MathUtils.smoothstep(light.edge, 1, 1.35));
      u.beams.value[i].copy(light.beam);
    }
  }
  return (weather, cinematic, seconds) => {
    u.clock.value = seconds;
    renderer.getDrawingBufferSize(size);
    // The moving plate already has MSAA at native resolution. Preserve
    // supersampling for paused stills and close inspections.
    const activeMotion = !!field.motionPlate && !field.unitView;
    const detailBoost = Math.max(1, Math.min(1.5, Math.sqrt((1920 * 1080) / (size.x * size.y))));
    const boost = activeMotion ? 1 : detailBoost;
    const resized = !output.equals(size) || plateScale !== boost;
    if (resized) {
      output.copy(size);
      plateScale = boost;
      // Screen effects and HUD remain at display scale. The motion path is
      // native, while paused and inspected views keep the detail boost.
      const pixels = u.platePixels.value.copy(size).multiplyScalar(boost).round();
      plate.setSize(pixels.x, pixels.y);
      fog.setSize(Math.ceil(size.x / 3), Math.ceil(size.y / 3));
      temp.setSize(fog.width, fog.height);
      reflections.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2));
      u.dx.value.set(1 / size.x, 1 / size.y);
    }
    // Perspective projection has only two scales and two lens shifts.
    // Fold the half-texel offset into the first ray once per camera view.
    const p = camera.projectionMatrix.elements, r = camera.projectionMatrixInverse.elements;
    const x = 2 * r[0] / plate.width, y = 2 * r[5] / plate.height;
    u.projection.value.set(p[0] / 2, p[5] / 2, (p[8] - 1) / 2, (p[9] - 1) / 2);
    u.rays.value.set(r[0], r[5], r[12], r[13]);
    u.grid.value.set(x, y, r[12] - r[0] + x / 2, r[13] - r[5] + y / 2);
    // A contact tap is an output pixel, even when the plate is larger.
    u.pixelPitch.value = (2 * r[5]) / size.y;
    u.nearPlane.value = camera.near;
    u.farPlane.value = camera.far;
    u.flight.value = cinematic && field.unitView ? 2 : Number(cinematic);
    u.focus.value = field.distance;
    u.rain.value = weather.rain;
    u.night.value = weather.darkness;
    u.horizon.value.copy(scene.fog.color).multiplyScalar(0.32 + 0.11 * weather.rain);
    u.vapor.value.lerpColors(dayMist, nightMist, weather.darkness).lerp(u.horizon.value, 0.44);
    u.sun.value.subVectors(key.position, key.target.position).normalize();
    u.sunRadiance.value.copy(key.color).multiplyScalar(key.intensity);
    renderer.setRenderTarget(plate);
    const mapping = renderer.toneMapping;
    if (hdr) renderer.toneMapping = T.NoToneMapping;
    try {
      // The director can jump straight into a district outside the first
      // frustum. Compile hidden materials in the same linear target and light
      // rig as gameplay, before a running camera cut needs them.
      if (!prepared) {
        renderer.compile(scene, camera);
        prepared = true;
      }
      renderer.render(scene, camera);
    } finally {
      renderer.toneMapping = mapping;
    }
    // The scene draw updates the camera world matrices before these
    // view-dependent quantities are shared by all post-processing passes.
    u.viewSun.value.copy(u.sun.value).transformDirection(camera.matrixWorldInverse);
    harborLights(weather.rain);
    // Keep spray out of steep command views and the second rank of a
    // following formation. The director's wider shots use city haze.
    const elevation = camera.matrixWorld.elements[9];
    const spray = u.flight.value === 2 ? 0.34 : cinematic ? 0 : 1;
    u.grazing.value = spray * u.mistStrength.value * (1 - T.MathUtils.smoothstep(elevation, 0.46, 0.86));
    const height = Math.max(0, camera.matrixWorld.elements[13]);
    u.eyeMist.value.set(height, Math.exp(-mistFalloff * height));
    u.occluders.value = key.shadow.map.texture;
    // The steppe has no water mask. Only rain makes it reflective.
    // Allow one unit of depth rounding for the longest off-axis ray.
    // Warm the shader and sampler on first use and resize.
    const dryOrDistant = region?.steppe && (weather.rain === 0 || height > region.ceiling + (reflectionDepth + 1) *
      Math.hypot(1, Math.abs(r[0]) + Math.abs(r[12]), Math.abs(r[5]) + Math.abs(r[13])));
    if (resized || !dryOrDistant) pass(trace, reflections);
    pass(volume, fog);
    u.sheet.value = fog.texture;
    u.axis.value.set(1.36 / fog.width, 0);
    pass(soften, temp);
    u.sheet.value = temp.texture;
    u.axis.value.set(0, 1.36 / fog.height);
    pass(soften, fog);
    if (cinematic) pass(downsample, temp);
    pass(compose, null);
  };
}
