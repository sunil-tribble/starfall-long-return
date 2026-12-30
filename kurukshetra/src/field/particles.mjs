// Static multi-scale noise for turbulent gas, luminous knots and blast marks.
// A repeated texture keeps the cost independent of screen size and overdraw.
const T = globalThis.THREE;
const resolution = 128;
export const lightCount = 3;
function noiseMap() {
  const values = new Uint8Array(resolution * resolution * 4);
  let seed = 1977;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  for (let side = 4; side <= resolution; side *= 2) {
    const lattice = Float32Array.from({ length: side * side }, random);
    const factor = side / resolution;
    const weight =
      side === 4 ? 92 : side === 8 ? 64 : side === 16 ? 42 : side === 32 ? 27 : side === 64 ? 18 : 10;
    for (let j = 0; j < resolution; j++)
      for (let i = 0; i < resolution; i++) {
        const x = Math.floor(i * factor),
          z = Math.floor(j * factor);
        const u = i * factor - x,
          v = j * factor - z;
        const sx = u * u * (3 - 2 * u),
          sz = v * v * (3 - 2 * v);
        const a = z * side,
          b = ((z + 1) % side) * side,
          k = (x + 1) % side;
        const f =
          (lattice[a + x] * (1 - sx) + lattice[a + k] * sx) * (1 - sz) +
          (lattice[b + x] * (1 - sx) + lattice[b + k] * sx) * sz;
        const p = 4 * (j * resolution + i);
        values[p] += Math.round(weight * f);
        if (side >= 16) values[p + 1] += Math.round(2 * weight * f);
        values[p + 2] = Math.floor(random() * 255);
        values[p + 3] = 255;
      }
  }
  const map = new T.DataTexture(values, resolution, resolution);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

const vertexShader = `
  #ifdef PLUME
    #include <packing>
    uniform sampler2D plumeShade;
    uniform mat4 toLight;
  #endif
  uniform vec3 sun;
  uniform vec4 lamps[${lightCount}];
  uniform vec3 radiance[${lightCount}];
  attribute vec4 source,axis,tone,style;
  varying vec4 color;
  varying vec3 params;
  varying vec2 v;
  varying float clearance;
  varying vec4 lighting;
  void main(){
    v=position.xy*2.;
    color=tone;
    params=style.xyz;
    clearance=1.;
    lighting=vec4(0.);
    vec4 center=modelViewMatrix*vec4(source.xyz,1.);
    #ifdef PLUME
      // Keep foreground smoke from obscuring entire firing lanes at close focus.
      float veil=1.-smoothstep(1.1,6.8,-center.z);
      if(style.x==1. || style.x==20.) color.a*=1.-.54*veil;
    #endif
    if(style.x==3. || style.x==8. || style.x==9. || style.x==19. || (style.x>=21. && style.x<=25.)) {
      vec3 along=mat3(modelViewMatrix)*axis.xyz;
      // Aim the ribbon perpendicular to the projected flight path. Near
      // the frame edge a diving shot can run almost along the view ray.
      vec2 projected=along.xy;
      float width=source.w;
      if(style.x>=21.) {
        projected+=center.xy*along.z/max(.01,-center.z);
        width=max(width,-center.z*(style.x==21. || style.x==24.?.0028:.0015)/projectionMatrix[1][1]*2.8);
      }
      vec2 normal=vec2(projected.y,-projected.x)/max(.00001,length(projected));
      center.xyz+=along*position.y+vec3(normal*width*position.x,0.);
      if(style.x==8.) {
        // Round off the exposed end of each joint in projected space.
        float halfSpan=length(along.xy)/source.w;
        center.xy+=vec2(-normal.y,normal.x)*.22*source.w*position.y;
        v.y*=halfSpan+.22;
        params.y=halfSpan;
      } else if(style.x==9.) {
        // A hot bead retains its round head even as its flight turns
        // toward the eye or it comes nearly to rest against a plate.
        float span=length(along.xy)/source.w;
        center.xy+=vec2(-normal.y,normal.x)*source.w*position.y;
        v.y*=span+1.;
        params.y=span;
      }
    } else {
      float a=style.w;
      vec2 p=position.xy*vec2(source.w,axis.w);
      vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*p;
      if(style.x==2.) {
        // Shear the rising gas along the projected breach normal. A
        // camera orbit changes the apparent lean without sliding its root.
        vec2 jet=(mat3(viewMatrix)*vec3(axis.x,0.,axis.y)).xy;
        q+=jet*axis.w*(.26+.72*position.y);
      }
      if(style.x>=4. && style.x!=13. && style.x!=20. && style.x!=26.)center.xyz+=mat3(modelViewMatrix)*vec3(q.x,dot(q,axis.xy),q.y);
      else {
        center.xy+=q;
        if(style.x==1.) {
          // Counter-rotate the light into the spinning puff's local frame.
          vec3 key=mat3(viewMatrix)*sun;
          lighting=vec4(mat2(cos(a),-sin(a),sin(a),cos(a))*key.xy,key.z,axis.x);
          // Only the near side of a plume catches a passing flash. Evaluate
          // the same lights as the hulls once per corner, outside overdraw.
          vec3 point=source.xyz+vec3(q,0.)*mat3(viewMatrix);
          #ifdef PLUME
            // Four points on the plume interpolate across the billboard.
            // Cool skylight survives behind a hull. Hot light is added below.
            vec3 shade=(toLight*vec4(mix(source.xyz,point,.68),1.)).xyz;
            if(all(greaterThan(shade,vec3(0.)))&&all(lessThan(shade,vec3(1.)))){
              float depth=unpackRGBAToDepth(texture2D(plumeShade,shade.xy));
              float shadow=smoothstep(.00038,.0022,shade.z-depth);
              color.rgb*=mix(vec3(1.),vec3(.39,.47,.58),shadow);
              lighting.xyz*=1.-.76*shadow;
            }
          #endif
          for(int i=0;i<${lightCount};i++){
            float falloff=max(0.,1.-distance(point,lamps[i].xyz)*lamps[i].w);
            color.rgb+=radiance[i]*falloff*falloff;
          }
        }
        // World up in view space lets the bottom of a billboard fade into
        // the local surface before its depth test would cut a hard line.
        float gap=axis.z+dot(q,modelViewMatrix[1].xy);
        if(style.x!=13.)clearance=(gap-.024)/(.04+.117*max(source.w,axis.w));
      }
    }
    gl_Position=projectionMatrix*center;
  }`;
const fragmentShader = `
  varying vec4 color;
  varying vec3 params;
  varying vec2 v;
  varying float clearance;
  varying vec4 lighting;
  uniform sampler2D turbulence;
  void main(){
    vec3 rgb=color.rgb;
    float a=color.a*smoothstep(0.,1.,clearance);
    float r=length(v);
    if(params.x==14.) {
      a*=1.-smoothstep(.03,.99,r);
    } else if(params.x==18.) {
      // Two heel bars and four forefoot bars, separated by the raised arch.
      float heel=abs(v.y+.609)-.193;
      float toe=abs(v.y-.375)-.414;
      float edge=max(abs(v.x)-.74,min(heel,toe));
      float detail=cos(29.7*v.y+1.44+step(-.23,v.y)*2.35);
      float grit=sin(22.*v.x+params.y)*sin(17.*v.y-params.y);
      a*=(1.-smoothstep(-.088,.1,edge+.044*grit))*(.59+.41*smoothstep(-1.,.03,detail));
      rgb+=vec3(.058,.086,.091)*(1.-params.z)*smoothstep(.78,1.,grit);
    } else if(params.x==13.) {
      a*=1.-smoothstep(.27,1.,r);
    } else if(params.x==12.) {
      float ring=abs(r-.73+.06*sin(v.y*15.+params.y)*sin(v.x*12.));
      a*=(1.-smoothstep(.015,.16,ring))*(.7+.3*sin(v.x*11.+params.y));
    } else if(params.x==6.) {
      float track=abs(abs(v.x)-.64);
      vec2 gravel=texture2D(turbulence,v*vec2(.43,.29)+params.y*vec2(.39,.23)).rg;
      float cleat=v.y*params.z+abs(v.x)*3.5+.85*gravel.g;
      float lug=mix(.81,.52+.48*smoothstep(-.42,.4,cos(cleat)),1.-smoothstep(1.5,3.1,fwidth(cleat)));
      float rut=track+.108*(gravel.g-.4);
      float lip=smoothstep(.122,.16,rut)*(1.-smoothstep(.17,.226,rut));
      rgb+=lip*vec3(.22,.18,.15)*gravel.r;
      a*=(1.-smoothstep(.096,.227,rut))*lug*(1.-smoothstep(.71,.995,abs(v.y)));
    } else if(params.x==7.) {
      a*=pow(max(.0,1.-r),1.67);
    } else if(params.x==0.) {
      // Soft spill with an intense core. Fade alpha, not gamma-corrected RGB.
      a*=pow(max(0.,1.-r),2.6);
    } else if(params.x==8.) {
      float d=length(vec2(v.x,max(0.,abs(v.y)-params.y)));
      // The discharge narrows below a pixel at tactical distance. Integrate
      // its white filament across the pixel while leaving the halo colored.
      float pixel=clamp(fwidth(v.x)*.52,.052,.35);
      float core=(1.-smoothstep(.086-pixel,.086+pixel,d))*min(1.,.149/pixel);
      rgb=mix(rgb,vec3(1.,.99,.93),core*.96);
      float sheath=.64*exp(-5.9*d)+.125*exp(-2.8*d);
      a*=(1.19*core+sheath)*(1.-smoothstep(.07,.22,abs(v.y)-params.y));
    } else if(params.x==9.) {
      // Measure the head and its falloff in widths. Only the copper
      // streamer stretches with speed. Both share a single quad.
      float offset=v.y-params.y;
      float head=length(vec2(v.x,offset));
      float tail=length(vec2(v.x,max(0.,abs(v.y)-params.y)));
      float axial=smoothstep(-params.y-.15,params.y+.15,v.y);
      float core=1.-smoothstep(.063,.38,head);
      float streak=(1.-smoothstep(.008,.197,tail))*axial;
      float heat=clamp(color.a-.3,0.,1.)*smoothstep(.19,.74,color.g);
      rgb*=vec3(1.,.29+.71*heat,.15+.85*heat);
      rgb*=mix(vec3(.96,.29,.08),vec3(1.),axial);
      rgb+=vec3(.48,.51,.39)*core*heat;
      a*=(1.39*core+.86*streak+.43*exp(-4.12*tail)*(.32+.68*axial))*(1.-smoothstep(.67,1.,tail));
    } else if(params.x==21.) {
      // A single quad carries the copper-white arc, its moving pressure
      // front and a colored sheath. Resolve even subpixel cores at overview.
      float t=.5+.5*v.y;
      float wake=t-params.y;
      float x=abs(v.x);
      float head=exp(-84.*wake*wake);
      float pump=1.;
      float faction=mod(params.z,3.);
      if(faction==1.) {
        float wave=.5+.5*cos(25.*wake);
        pump=.63+.68*wave*wave;
        x/=pump;
      } else if(faction==2.) {
        float shard=smoothstep(-.98,-.22,cos(33.*wake));
        pump=.28+.72*shard;
        rgb=mix(rgb,vec3(1.,.66,.21),.48*(1.-shard));
      }
      float blur=clamp(.48*fwidth(v.x),.016,.46);
      float core=(1.-smoothstep(.105-blur,.105+blur,x))*min(1.,.21/blur);
      float glow=max(0.,1.-x);
      float edge=1.-smoothstep(.92,1.,abs(v.y));
      rgb=mix(rgb,vec3(.99,1.,.97),(.58+.41*head)*core);
      a*=edge*pump*(.14+.86*smoothstep(-.04,.08,t))*
        (1.31*core+glow*glow*(.32+.59*head));
      if(params.z>=3.) {
        float surge=exp(-90.*(wake+.23)*(wake+.23));
        a+=edge*color.a*glow*glow*(.66*head+.38*surge);
      }
    } else if(params.x==22.) {
      // Age is measured along the entire curved wake. The swirl and
      // opacity are continuous as one recorded segment gives way to another.
      float age=mix(params.y,params.z,.5+.5*v.y);
      vec2 gas=texture2D(turbulence,vec2(v.x*.21,age*1.36+color.g)).rg;
      float x=abs(v.x+(gas.g-.38)*age*.43);
      float mist=1.-smoothstep(.01,.28+.62*age,x);
      a*=mist*(1.-age*age)*(.64+.78*gas.r);
    } else if(params.x==23.) {
      // Bright compression bands contract and lengthen under throttle.
      // The phase belongs to this engine and is stable across camera cuts.
      float t=.5+.5*v.y;
      float wave=cos((38.-params.z*11.)*t-params.y);
      float x=abs(v.x)/(.46+.4*t+.069*wave);
      float core=(1.-smoothstep(.04,.32+.065*wave,x))*(1.-smoothstep(.09,.8,t));
      float plume=(1.-smoothstep(.04,1.,x))*(1.-t);
      rgb=mix(rgb,vec3(.95,.98,1.),min(1.,(.84+.23*wave)*core));
      a*=1.48*core+plume*plume*(1.+.19*wave);
    } else if(params.x==24.) {
      // A siege salvo leaves one continuous hot trail. The hottest gas
      // lingers at the terminal end as the muzzle end clears.
      float t=mix(params.y,params.z,.5+.5*v.y);
      float x=abs(v.x);
      float core=1.-smoothstep(.03,.24,x);
      rgb=mix(rgb,vec3(1.,.92,.69),core*(.36+.61*t));
      a*=(core+(.47+.31*t)*exp(-3.7*x))*smoothstep(0.,.18,t);
    } else if(params.x==25.) {
      // Time since passage is continuous along the missile train. Hot
      // exhaust cools and breaks into turbulent, translucent vapor.
      float age=mix(params.y,params.z,.5+.5*v.y);
      vec2 gas=texture2D(turbulence,vec2(.24*v.x,age*2.6)).rg;
      float x=abs(v.x+.49*(gas.y-.45)*age);
      float edge=.2+.7*age;
      rgb=mix(vec3(1.,.66,.28),rgb,smoothstep(0.,.24,age));
      a*=(1.-smoothstep(.035,edge,x))*(.4+gas.r)*(1.-age*age);
    } else if(params.x==26.) {
      // An expanding shell of condensed vapor breaks into thin bright
      // crescents. Keep the center open so the ruptured hull shows.
      vec2 gas=texture2D(turbulence,.63*v+params.y).rg;
      float rim=abs(r-.74+.094*(gas.g-.43));
      float thickness=.024+.12*params.z;
      float wave=1.-smoothstep(.005,thickness+fwidth(r),rim);
      a*=wave*smoothstep(.15,.68,gas.x+.19*v.y);
      rgb=mix(rgb,vec3(1.,.97,.85),.59*wave*(1.-params.z));
    } else if(params.x==19.) {
      // A hot, narrow tongue over two short lateral vents. The quad
      // follows the bore in view space, from the socket to the target.
      float t=.5+.5*v.y;
      float x=abs(v.x);
      float core=1.-smoothstep(.04,.26,x+.22*t);
      float jet=1.-smoothstep(.06,.37,abs(x-2.8*t)+.56*t);
      float sheath=1.-smoothstep(.07,.83,x+.62*t);
      rgb=mix(rgb,vec3(1.,.96,.78),core*.93);
      a*=(1.41*core+.71*jet+.43*sheath)*(1.-smoothstep(.25,1.,t));
    } else if(params.x==3.) {
      float line=1.-abs(v.x);
      a*=line*line*(1.-v.y*v.y)*(.78+.4*v.y);
    } else {
      vec2 uv=v*.43+vec2(params.y*.717,params.y*.312+params.z*.13);
      vec2 gas=texture2D(turbulence,uv).rg;
      float density=gas.x*.8+gas.y*.2;
      float rim=r+.72*(.5-density);
      if(params.x==1.) {
        // Flow the coarse billows through a second octave. Sample toward
        // the sun for self-shadow, leaving the exposed edges silver.
        vec2 curl=gas-vec2(.495,.38);
        vec2 p=uv*1.57+curl*.16+vec2(.17,-.31)*params.z;
        float eddy=texture2D(turbulence,p).r;
        float shadow=texture2D(turbulence,p+lighting.xy*.047).r;
        float thickness=.79-r+1.17*curl.x+.94*(eddy-.5);
        // Inner folds absorb the light. The edges of rolling lobes see
        // both sky and key, even on the side away from a cooling vent.
        float sky=dot(v,lighting.xy)+lighting.z*.34;
        float lit=clamp(.38+sky*.73+3.9*(eddy-shadow),0.,1.);
        float silver=lit*lit*(1.-smoothstep(.06,.58,thickness));
        // A silver rim belongs on dense soot. Dust and water mist
        // scatter a softer lobe that leaves the deck markings readable.
        float soot=1.-smoothstep(.20,.54,color.g);
        rgb=rgb*(.36+.94*lit)+vec3(.32,.34,.38)*silver*mix(.22,1.,soot);
        rgb+=vec3(1.,.36,.071)*lighting.w*(.49+.86*eddy)*max(.23,1.-.77*thickness);
        a*=smoothstep(-.09,.44,thickness)*(.62+.87*eddy);
      } else if(params.x==11.) {
        // Outward-moving crests leave a darker churned trough. Keep the
        // bright edge narrower than the foam that trails behind it.
        float d=abs(v.x)-.46-.16*params.z+.31*(density-.48)-.086*v.y;
        float crest=1.-smoothstep(.015,.124,abs(d));
        float foam=smoothstep(.24,.63,density+.16*gas.y);
        float wash=1.-smoothstep(.09,.39,abs(d+.08));
        rgb=mix(vec3(.031,.159,.162),rgb,foam*.63+crest*.55);
        a*=(.79*wash+.68*crest)*(.37+.63*foam);
      } else if(params.x==2.) {
        // Advect thin sheets of hot gas up through the larger lobes.
        // Keep gaps between them even when multiple jets overlap.
        float height=v.y*.5+.5;
        vec2 flow=uv*vec2(2.23,1.46)+gas*.34-vec2(0.,params.z*.91);
        vec2 curl=texture2D(turbulence,flow).rg;
        float tip=abs(v.x+height*((gas.r-.5)*1.6+(curl.g-.38)*.69));
        float heat=1.16-rim*.69-height*.42-tip*(.38+.43*height)+1.25*(curl.r-.5);
        float fold=heat+.86*(curl.g-.38);
        float edge=smoothstep(.38,.74,fold);
        rgb*=mix(vec3(.91,.037,.002),vec3(1.29,.43,.028),edge);
        rgb+=mix(color.rgb,vec3(1.,.92,.39),.62)*smoothstep(.74,1.14,fold);
        a*=smoothstep(.21,.44,fold)*(.36+1.17*curl.g);
      } else if(params.x==20.) {
        // Roll the shell outward. Turbulent pockets burn through the soot
        // independently and leave only the upward moving cloud behind.
        float t=params.z;
        vec2 flow=uv*2.18+.31*gas-vec2(0.,.24*t);
        vec2 fold=texture2D(turbulence,flow).rg;
        float shell=rim+.53*(.53-fold.r)+.28*(.42-fold.g);
        float mixFuel=.31*gas.g+.7*fold.r+.47*fold.g+.28*gas.r;
        float temp=mixFuel+.11-.32*r-.17*v.y-.39*t*t;
        float flame=smoothstep(.46,.78,temp);
        float core=smoothstep(.73,.99,temp);
        rgb=mix(vec3(.075,.066,.078),rgb,flame);
        rgb+=vec3(.46,.55,.19)*core;
        a*=(1.-smoothstep(.49,.77,shell))*(.76+.62*gas.y);
      } else if(params.x==5.) {
        // The hot leading edge breaks into cooler dust as it expands.
        float front=r+.51*(.49-density)+.18*(.37-gas.y)-.71;
        float crest=1.-smoothstep(.018,.115,abs(front));
        float dust=1.-smoothstep(.036,.29,abs(front+.1));
        float heat=crest*(1.-params.z);
        rgb=mix(vec3(.39,.21,.14),rgb,heat)+vec3(.36,.39,.15)*heat*gas.y;
        a*=(.83*crest+.48*dust)*smoothstep(.26,.61,density+gas.y*.31);
      } else if(params.x==10.) {
        float edge=r+.39*(.5-density);
        float cloud=exp(-pow(abs(edge-.65)*5.2,2.));
        rgb*=.62+.91*density;
        a*=cloud*smoothstep(.37,.61,density);
      } else if(params.x==17.) {
        // The two hard corners of a torn flange rake parallel grooves.
        float distanceToLip=abs(abs(v.y+.14*(density-.48))-.27);
        float tooth=1.-smoothstep(.023,.13,distanceToLip);
        rgb=mix(rgb,vec3(.57,.37,.21),tooth*gas.y);
        a*=(.69*tooth+.46*(1.-smoothstep(.16,.71,abs(v.y))))*(.51+gas.x);
      } else if(params.x==16.) {
        // Spill escapes through gaps in the broken hull. Coals cool from
        // the outer edge in, leaving the bright metal nearest the breach.
        float bearing=atan(v.y,v.x+.000001);
        float gap=texture2D(turbulence,vec2(bearing*.159155+params.y,params.y*.19)).r;
        float light=smoothstep(.33,.62,gap)*(.58+.89*gas.y);
        vec3 slag=texture2D(turbulence,uv*2.37+gas*.064).rgb;
        float heat=.57*slag.g+.38*gas.y+.29*slag.b+.17*density-.15*r+.11*params.z;
        float hot=smoothstep(.661,.812,heat);
        float pool=1.-smoothstep(.07,.85,r);
        rgb=mix(rgb,vec3(1.,.174,.011),hot*hot);
        a*=(.095+.43*light)*pool*pool+hot*hot*1.62*pool;
      } else if(params.x==15.) {
        // The strike strips paint from one lip of the crater. The broken
        // edge continues into fine radial gouges beyond the carbon deposit.
        float bearing=atan(v.y,v.x+.000001);
        vec2 rays=texture2D(turbulence,vec2(bearing*.159155+params.y,params.y*.19)).rg;
        float ragged=rim+.53*(.45-rays.x)+.19*(.36-gas.y);
        float radius=.26+.116*params.z;
        float nick=smoothstep(.43,.64,rays.y+.14*gas.y);
        float ray=nick*(1.-smoothstep(.18,.96,ragged));
        float soot=1.-smoothstep(radius-.1,radius+.19,ragged);
        float lip=(1.-smoothstep(.015,.076,abs(ragged-radius)))*smoothstep(-.46,.23,v.y-.61*v.x);
        rgb=mix(rgb*(.08+.91*gas.y),vec3(.21,.142,.082),lip*smoothstep(.48,.72,density)*smoothstep(.19,.68,gas.y));
        a*=clamp(soot+.77*ray+.31*lip,0.,1.);
      } else if(params.x==4.) {
        a*=(1.-smoothstep(.24,.95,rim))*(1.25-.47*gas.y);
      } else {
        a*=exp(-pow(abs(rim-.68)*7.,2.))*(1.-smoothstep(.78,.99,r));
      }
      a*=1.-smoothstep(.78,.99,r);
    }
    gl_FragColor=vec4(rgb,min(a,1.));
  }`;

// A single instanced stream each for opaque dust, additive hot particles and
// projected marks. The two-view replay reuses buffers but reprojects every pass.
class Quads {
  constructor(scene, map, count, additive, order) {
    const plane = new T.PlaneGeometry();
    const geo = new T.InstancedBufferGeometry();
    geo.index = plane.index;
    geo.setAttribute('position', plane.attributes.position);
    for (const name of ['source', 'axis', 'tone', 'style']) {
      const attr = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
      attr.setUsage(T.DynamicDrawUsage);
      geo.setAttribute(name, attr);
    }
    this.cap = count;
    this.attr = geo.attributes;
    const mat = new T.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        turbulence: { value: map },
        sun: { value: new T.Vector3() },
        lamps: { value: Array.from({ length: lightCount }, () => new T.Vector4()) },
        radiance: { value: Array.from({ length: lightCount }, () => new T.Vector3()) },
      },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
      blending: additive ? T.AdditiveBlending : T.NormalBlending,
    });
    mat.forceSinglePass = true;
    this.sun = mat.uniforms.sun.value;
    this.mesh = new T.Mesh(geo, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = order;
    scene.add(this.mesh);
    this.count = 0;
  }
  illuminate(lights) {
    const { lamps, radiance } = this.mesh.material.uniforms;
    for (let i = 0; i < lights.length; i++) {
      const { position, distance, color, intensity } = lights[i];
      lamps.value[i].set(position.x, position.y, position.z, 1 / distance);
      radiance.value[i].set(color.r, color.g, color.b).multiplyScalar(0.089 * intensity);
    }
  }
  get full() {
    return this.count >= this.cap;
  }
  write(x, y, z, w, h, col, alpha, type = 0, seed = 0, age = 0, angle = 0, dx = 0, dy = 0, dz = 0) {
    if (this.full || alpha < 0.002) return;
    const i = this.count++,
      a = this.attr;
    if (type < 3 || type === 20 || type === 26) dz = y - this.ground(x, z);
    a.source.setXYZW(i, x, y, z, w);
    a.axis.setXYZW(i, dx, dy, dz, h);
    a.tone.setXYZW(i, (col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255, alpha);
    a.style.setXYZW(i, type, seed % 17, age, angle);
  }
  // Align short-lived light and dust patches with the same local slope
  // as the unit. A flat quad would slide under the uphill side of a hit.
  project(x, z, w, h, col, alpha, type, seed = 0, age = 0, angle = 0) {
    if (this.full || alpha < 0.002) return;
    const ground = this.ground;
    const dx = ground(x + 0.5, z) - ground(x - 0.5, z);
    const dz = ground(x, z + 0.5) - ground(x, z - 0.5);
    this.write(x, ground(x, z) + 0.05, z, w, h, col, alpha, type, seed, age, angle, dx, dz);
  }
  line(x, y, z, a, b, c, width, col, alpha, type = 3, start = 0, end = 0) {
    this.write(
      (x + a) * 0.5,
      (y + b) * 0.5,
      (z + c) * 0.5,
      width,
      1,
      col,
      alpha,
      type,
      start,
      end,
      0,
      a - x,
      b - y,
      c - z,
    );
  }
  flush() {
    this.mesh.visible = !!this.count;
    this.mesh.geometry.instanceCount = this.count;
    if (!this.count) return;
    for (const name of ['source', 'axis', 'tone', 'style']) {
      const attr = this.attr[name];
      attr.updateRange.count = this.count * 4;
      attr.needsUpdate = true;
    }
  }
}

export function particles(scene, shadow) {
  const map = noiseMap();
  const smoke = new Quads(scene, map, 1152, false, 1);
  if (shadow) {
    const { mesh } = smoke;
    const { uniforms } = mesh.material;
    mesh.material.defines.PLUME = 1;
    uniforms.plumeShade = { value: null };
    uniforms.toLight = { value: shadow.matrix };
    // Three allocates the map during the first opaque draw and can
    // replace it when the light is resized. Bind only after that pass.
    mesh.onBeforeRender = () => {
      uniforms.plumeShade.value = shadow.map?.texture ?? null;
    };
  }
  return {
    marks: new Quads(scene, map, 3072, false, -3),
    smoke,
    hot: new Quads(scene, map, 2304, true, 2),
  };
}
