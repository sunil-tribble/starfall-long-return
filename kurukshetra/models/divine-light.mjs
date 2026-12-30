import { zero } from './divine-metal.mjs';
const T = globalThis.THREE;

// No lights are added to the shared scene. Keep the scattered radiance
// local to its source, using a depth-tested shell and the opaque core.
export function radiance(parent, f, radius, color, strength, focus = .19) {
  if (!f.high) return;
  const haze = new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending, toneMapped:false,
    uniforms: { spread:{value:radius}, tint:{value:new T.Color(color)}, flux:{value:strength}, pole:{value:focus} },
    vertexShader:`
      uniform float spread; varying vec2 p;
      void main(){
        p=uv*2.-1.;
        vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
        float scale=length(modelViewMatrix[1].xyz);
        center.xy+=p*spread*scale;
        // Bring the bright inner gas around the front of the globe.
        center.z+=length(modelViewMatrix[2].xyz)*.14;
        gl_Position=projectionMatrix*center;
      }`,
    fragmentShader:`
      uniform vec3 tint;
      uniform float flux, pole;
      varying vec2 p;
      void main(){
        float d=length(p);
        float r=max(d-pole,0.);
        float scatter=(.172*exp(-7.*r*r)+.404*exp(-11.*r))*(1.-smoothstep(.5,.991,d));
        float angle=atan(p.y,p.x);
        float rays=.63+.29*sin(angle*21.)+.187*cos(57.*angle+1.27)+.132*sin(angle*106.);
        scatter*=mix(1.,rays,smoothstep(.211,.29,d));
        gl_FragColor=vec4(tint,flux*scatter);
      }`
  });
  // Emit from a point. Only the visible pass expands it, so the emitter
  // cannot cast a square shadow or enlarge the rank silhouette.
  haze.emissive=new T.Color(color);
  haze.emissiveIntensity=strength;
  const cloud=f.mesh(parent,haze,new T.PlaneGeometry().scale(0,0,1));
  cloud.frustumCulled=false;
  cloud.name='Scattered radiance';
  cloud.renderOrder=99;
  return haze.uniforms.flux;
}

export function furnace(atom,f,coals) {
  const heat = f.orb(atom,coals,zero,.859,.859,.859,f.n(64,24,10));
  if(!f.high)return;
  const age={value:0}, flare={value:0};
  heat.material=new T.ShaderMaterial({
    uniforms:{age,flare},
    vertexShader:`
      varying vec3 shell;
      varying float facing;
      void main(){
        shell=position;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        facing=abs(dot(normalize(-eye.xyz),normalize(normalMatrix*normal)));
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 shell;
      varying float facing;
      uniform float age,flare;
      float hash(vec3 p){
        p=fract(p*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float cells(vec3 p){
        vec3 i=floor(p);
        vec3 v=fract(p);
        v=v*v*(3.-2.*v);
        vec4 layer=mix(vec4(hash(i),hash(i+vec3(0,1,0)),hash(i+vec3(0,0,1)),hash(i+vec3(0,1,1))),
          vec4(hash(i+vec3(1,0,0)),hash(i+vec3(1,1,0)),hash(i+vec3(1,0,1)),hash(i+vec3(1,1,1))),v.x);
        return mix(mix(layer.x,layer.y,v.y),mix(layer.z,layer.w,v.y),v.z);
      }
      void main(){
        vec3 p=normalize(shell);
        float time=age*.43;
        vec3 d=p*5.+sin(p.zxy*8.+time)*.494;
        float wave=cells(d+time*.81);
        vec3 flow=d+1.079*sin(d.yzx*1.72+wave*4.-time);
        float granules=.39*cells(flow*1.6+time)+.213*cells(flow*3.1)+.076*cells(flow*8.9);
        float knots=pow(1.-abs(fract(2.3*wave+granules)*2.-1.),7.);
        float fire=wave*.43+granules+knots*.29+.12*flare;
        float rim=pow(1.-clamp(facing,0.,1.),2.);
        vec3 c=mix(vec3(.28,.005,.002),vec3(1.,.034,.002),smoothstep(.257,.481,fire));
        c=mix(c,vec3(1.,.35,.022),smoothstep(.516,.792,fire));
        c=mix(c,vec3(1.,.926,.49),smoothstep(.675,.947,fire));
        c+=vec3(1.,.66,.18)*rim;
        gl_FragColor=vec4(c,1.);
        #include <encodings_fragment>
      }`
  });
  // Preserve the live time uniforms through the static occlusion pass.
  heat.material.emissive=coals.emissive;
  heat.material.emissiveIntensity=coals.emissiveIntensity;
  heat.userData.joint=true;
  heat.name='Stellar convection';
  const cloud = radiance(atom,f,2.82,0xff6527,1.87,.317);
  return (t,power)=>{
    age.value=t;
    flare.value=power;
    cloud.value=1.764+.181*Math.sin(8.049*t)+.497*power;
  };
}
