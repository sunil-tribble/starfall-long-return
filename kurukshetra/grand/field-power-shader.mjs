// Ground and sky effects use the same simulation clock as the shot feed.
// All radii below are fractions of the actual area of effect.
const T = globalThis.THREE;
const common = `
  uniform vec3 tint,hot;
  uniform float age,power,charge,wave,alpha,inner;
  float line(float d,float w,float aa) {
    return 1.-smoothstep(w,w+aa,abs(d));
  }
  float hash(vec2 p) {
    vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float noise(vec2 p) {
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
               mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
  }
  float cloud(vec2 p) {
    mat2 turn=mat2(.8,.6,-.6,.8);
    float n=noise(p);
    p=turn*p*2.15;
    n+=.5*noise(p)+.25*noise(turn*p*2.34);
    return n*.571;
  }
`;

function layer(geometry, u, vertexShader, fragment, options = {}) {
  const mesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader,
      fragmentShader: common + fragment,
      ...options,
    })
  );
  mesh.frustumCulled = false;
  return mesh;
}

export function mandala(scene, u) {
  const geo = new T.PlaneGeometry(2.25, 2.25, 48, 48).rotateX(-Math.PI / 2);
  const mesh = layer(
    geo,
    u,
    scene.userData.surfaceShader +
      `
    varying vec2 local;
    void main() {
      vec4 world=modelMatrix*vec4(position,1.);
      world.y=surfaceHeight(world.xz)+.04;
      gl_Position=projectionMatrix*viewMatrix*world;
      // Bias six meters toward the eye, keeping the same projected footprint.
      // Troops can cross a visible warning, while the giant still occludes it.
      float lift=min(6.,max(.0,gl_Position.w*.28));
      gl_Position.z+=projectionMatrix[3][2]*lift/max(.01,gl_Position.w-lift);
      local=position.xz;
    }`,
    `
    varying vec2 local;
    void main() {
      float r=length(local);
      float aa=clamp(fwidth(r),.0006,.04);
      if(r>1.11) discard;
      float a=atan(local.y,local.x);
      float mid=step(.01,inner);
      float u=a+age*.19;
      float spokes=abs(sin(u*24.));
      float teeth=smoothstep(.76,.91,spokes);
      float flare=sin(age*6.5-9.*r)*.5+.5;
      // Hold the limits still while wedges count down just inside them.
      float limit=min(abs(r-1.),abs(r-inner)*mid+1.-mid);
      float border=line(limit,.006,aa);
      float rim=exp(-34.*limit);
      float marks=line(r-.948,.014,aa)*teeth+line(r-.918,.002,aa);
      float petals=.675+.182*cos(12.*u);
      float petals2=.684+.172*cos(12.*u+3.14159);
      float filigree=line(min(abs(r-petals),abs(r-petals2)),.0018,aa);
      float progress=fract(.25-a*.15915494);
      float timer=step(progress,charge)*line(r-.976,.007,aa)*mid;
      float lineFront=abs(r-wave);
      float pulse=power*(.83*exp(-lineFront*15.)+line(lineFront,.012,aa));
      float warning=mid*(1.-smoothstep(inner-aa,inner+aa,r));
      float fill=(.075+.09*mid+.22*warning+.08*flare*mid)*(1.-smoothstep(.91,1.,r));
      float seal=(.28*marks+.23*filigree+.57*rim+.7*timer+.1*flare*rim);
      vec3 rgb=mix(tint*.36,hot,warning*.39+seal*.8);
      rgb+=tint*.62*rim+vec3(1.,.93,.78)*(border+timer+.38*marks);
      rgb+=hot*pulse*1.72;
      float strength=fill+seal+border+timer+pulse;
      gl_FragColor=vec4(rgb,min(1.,strength)*alpha);
    }`,
    { side: T.DoubleSide, extensions: { derivatives: true } }
  );
  mesh.renderOrder = 5;
  return mesh;
}

const flat = `
  varying vec2 p;
  void main() {
    p=2.*uv-1.;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;

// A ring of storm clouds behind the sculpt. Its luminous rim and radial
// rays separate the moving hands from the distant ranks at grazing angles.
export function corona(u) {
  const mesh = layer(
    new T.PlaneGeometry(2, 2),
    u,
    flat,
    `
    varying vec2 p;
    void main() {
      float r=length(p);
      if(r>1.) discard;
      vec2 n=p/max(.0001,r);
      float a=atan(p.y,p.x);
      float band=cloud(4.3*n+vec2(0.,.24*age)+p*2.4);
      float grain=cloud(9.*p+.08*age);
      float aperture=r+.148*band-.068;
      float shafts=noise(n*29.+age*.36)*noise(n*9.+age*.3);
      float burst=pow(max(0.,.5+.5*cos(a*46.+age)),8.);
      float light=exp(-abs(aperture-.48)*15.);
      float edge=pow(light,3.);
      float fall=1.-smoothstep(.25,.99,aperture);
      vec3 night=mix(vec3(.016,.04,.12),vec3(.13,.008,.016),step(.01,inner));
      vec3 sky=night+tint*(.085+grain*.24)+vec3(.45,.46,.54)*pow(grain,4.);
      vec3 sun=hot*(light*.89+edge*.55+shafts*.81+.14*burst);
      vec3 rgb=sky+sun+tint*power*.18+hot*(1.-smoothstep(.0,.35,r))*.87;
      gl_FragColor=vec4(rgb,.9*fall*alpha);
    }`
  );
  mesh.renderOrder = 1;
  return mesh;
}

export function shaft(u) {
  const mesh = layer(
    new T.PlaneGeometry(2, 2),
    u,
    flat,
    `
    varying vec2 p;
    void main(){
      float x=abs(p.x);
      float n=cloud(vec2(p.x*8.,p.y*2.-age*3.3));
      float fall=1.-smoothstep(.35,1.,p.y);
      float core=exp(-65.*x);
      float ray=exp(-11.*x)*(n+.44);
      float haze=pow(max(0.,1.-x),2.)*(n*.32+.085);
      vec3 rgb=mix(tint,hot,ray)+vec3(core);
      gl_FragColor=vec4(rgb,(ray+core+haze)*fall*alpha*(.51+.34*charge+power));
    }`,
    { blending: T.AdditiveBlending }
  );
  mesh.renderOrder = 6;
  return mesh;
}

export function shockwave(u) {
  const geo = new T.SphereGeometry(1, 64, 28, 0, Math.PI * 2, 0, Math.PI / 2);
  const mesh = layer(
    geo,
    u,
    `
    varying vec3 local;
    varying float fresnel;
    void main() {
      local=position;
      vec4 q=modelViewMatrix*vec4(position,1.);
      fresnel=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(q.xyz))),2.);
      gl_Position=projectionMatrix*q;
    }`,
    `
    varying vec3 local;
    varying float fresnel;
    void main(){
      vec2 p=local.xz*5.+local.y*2.7;
      float n=cloud(p+cloud(p*2.8+age)*1.15-age*.29);
      float flame=smoothstep(.35,.75,n);
      float sun=step(.01,inner);
      float band=pow(max(0.,sin(local.y*15.-age*8.)),12.);
      vec3 skin=mix(tint,hot,flame)+fresnel+power*flame*.45;
      float glow=fresnel*.72+sun*(.24+flame*.74)+.25*flame+.066*band;
      gl_FragColor=vec4(skin,min(1.,glow)*power*alpha);
    }`
  );
  mesh.renderOrder = 7;
  return mesh;
}

export function motes(u) {
  const seeds = new Float32Array(3 * 1300);
  for (let i = 0; i < seeds.length; i++) {
    const k = Math.sin(i * 981.032 + 0.03) * 44617;
    seeds[i] = k - Math.floor(k);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(seeds, 3));
  const material = new T.ShaderMaterial({
    uniforms: u,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float age,power,wave,radius,focal;
      varying float flicker;
      void main() {
        float a=position.x*6.283185+age*.59;
        float t=fract(position.y+age*(.28+.21*position.x));
        float orbit=position.z*.39+.035;
        float r=mix(orbit,wave*(.3+.86*position.z),power);
        vec3 p=vec3(sin(a)*r,t*(1.12-.6*power),cos(a)*r);
        vec4 q=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*q;
        flicker=sin(t*3.14159)*(.65+.35*cos(a*7.+t*83.));
        gl_PointSize=clamp(focal*radius*(.008+.021*position.x)*flicker/-q.z,1.,32.);
      }`,
    fragmentShader:
      common +
      `
      varying float flicker;
      void main(){
        vec2 d=2.*gl_PointCoord-1.;
        float r=max(0.,1.-length(d));
        gl_FragColor=vec4(mix(tint,hot,r)+r*r,alpha*r*r*flicker);
      }`,
  });
  const sparks = new T.Points(geo, material);
  sparks.frustumCulled = false;
  sparks.renderOrder = 8;
  return sparks;
}
