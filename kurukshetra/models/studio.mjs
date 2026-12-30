const T = globalThis.THREE;

// Bake a single HDR reflection of the portrait set. The warm silk at
// camera left and cool edge light must move across a turning cuirass,
// while its low facets reflect the much darker floor and black flags.
export function portraitProbe(renderer) {
  const set = new T.Scene();
  const dome = new T.Mesh(new T.SphereGeometry(12, 32, 16), new T.ShaderMaterial({
    side: T.BackSide,
    toneMapped: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      float panel(vec2 p,vec2 size,float feather) {
        vec2 edge=1.-smoothstep(size-vec2(feather),size+vec2(feather),abs(p));
        return edge.x*edge.y;
      }
      void main() {
        vec3 d=normalize(ray);
        vec3 radiance=mix(vec3(.054,.041,.038),vec3(.022,.028,.041),
                          smoothstep(-.42,.16,d.y));
        vec2 side=d.zy/max(abs(d.x),.001);
        vec2 top=d.xz/max(d.y,.001);
        vec2 back=d.xy/max(-d.z,.001);
        if(d.x<0.){
          vec2 silk=side-vec2(.74,.64);
          radiance+=vec3(3.46,3.15,2.98)*panel(silk,vec2(.52,.84),.13)
                    *exp(-.73*dot(silk,silk));
          radiance+=vec3(1.84,1.27,.77)*panel(side+vec2(1.,-.24),vec2(.074,1.34),.035);
        }else{
          radiance+=vec3(.51,.65,.81)*panel(side-vec2(1.43,.27),vec2(.41,.91),.19);
          radiance+=vec3(2.95,4.11,6.02)*panel(side-vec2(-.84,.45),vec2(.17,1.41),.075);
        }
        radiance+=vec3(.46,.58,.74)*panel(top,vec2(.76,.66),.35);
        radiance+=vec3(2.7,3.12,3.9)*panel(top+vec2(.15,.46),vec2(1.47,.069),.045);
        radiance+=vec3(5.46,3.81,2.12)*panel(back-vec2(.06,.51),vec2(1.43,.084),.029);
        gl_FragColor=vec4(radiance,1.);
      }`,
  }));
  set.add(dome);
  const gen = new T.PMREMGenerator(renderer);
  const result = gen.fromScene(set, 0, .1, 32);
  gen.dispose();
  dome.material.dispose();
  dome.geometry.dispose();
  return result;
}

// Seen only through the portrait lens. An out-of-focus arcade and small
// lamps follow the viewing direction so the set stays fixed on orbit.
export function portraitHall() {
  const hall = new T.Mesh(new T.SphereGeometry(28, 48, 24), new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      float lamp(vec2 p, float radius) {
        float r = length(p) / radius;
        return .14 * exp(-r*r*.16) + .86 * (1. - smoothstep(.61,1.25,r));
      }
      void main() {
        vec3 d = normalize(ray);
        float u = 4.7746483 * atan(d.x, -d.z) + .51;
        float bay = floor(u);
        float x = fract(u) - .5;
        float y = d.y + .105;
        float cover = 1. - smoothstep(.12, .48, abs(x));
        float warm = .5 + .5 * sin(bay * 1.7);
        vec3 sky = mix(vec3(.12,.091,.068),vec3(.037,.061,.086),smoothstep(-.21,.22,y));
        vec3 wall = vec3(.012,.015,.025);
        float haze = exp(-10.*y*y) * (.37 + .3*d.x);
        vec3 bounce = mix(wall,sky,.32*haze + cover*haze);
        float h = y + .088 * sin(bay * 7.);
        float wicks = lamp(vec2(x*.21,h),.018) + lamp(vec2((x+.16)*.21,h+.023),.012);
        bounce += vec3(.52,.233,.060) * wicks * warm;
        gl_FragColor = vec4(bounce,1.);
        #include <encodings_fragment>
      }`,
  }));
  hall.visible = false;
  hall.renderOrder = 1;
  return hall;
}

// Inlaid basalt. Rings, dividers and the articulated heel and toe shadows
// share the stone draw so that orbiting does not bring out coplanar seams.
export function armoryFloor() {
  const contacts = Array.from({length:4}, () => new T.Vector4(0,0,0,1));
  const material = new T.MeshStandardMaterial({
    color: 0x35343a, roughness: .71, metalness: .14,
    transparent: true, envMapIntensity: .46,
  });
  material.onBeforeCompile = shader => {
    shader.uniforms.contact = { value: contacts };
    shader.vertexShader = 'varying vec2 ground;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n ground=position.xy;');
    shader.fragmentShader = `
      varying vec2 ground;
      uniform vec4 contact[4];
      float cutLine(float s, float w) {
        float aa=max(1.e-5,.61*fwidth(s));
        return 1.-smoothstep(w-aa,w+aa,abs(s));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      float r=length(ground);
      float angle=atan(ground.y,ground.x);
      float radial=sin(angle*12.);
      float ray=sin(angle*36.)*r/36.;
      float arc=abs(r-.58);
      float petal=abs(r-.491)-.046*radial*radial;
      float stroke=cutLine(arc-.018,.0012)+cutLine(arc-.024,.0006);
      float ticks=cutLine(ray,.0011)*(1.-smoothstep(.008,.014,arc));
      float gold=min(1.,stroke+ticks+.52*cutLine(petal,.00091)+
                       cutLine(r-.413,.001)+.46*cutLine(r-.872,.002));
      float joint=max(cutLine(r-.63,.0016),cutLine(r-.921,.002));
      joint=max(joint,step(.63,r)*cutLine(radial*r/12.,.0012));
      float grain=mix(.5,fract(52.982*fract(dot(floor(ground*487.),vec2(.06711,.00584)))),1.-smoothstep(.0007,.0034,fwidth(r)));
      float veins=sin(19.*ground.x+3.*ground.y+sin(37.*ground.y+sin(46.*ground.x)));
      diffuseColor.rgb*=.81+.31*grain+.072*veins;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.49,.254,.073),gold);
      diffuseColor.rgb*=1.-.84*joint;
      diffuseColor.a=1.-smoothstep(1.,3.3,r);
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor-=gold*.21+.038*veins;
    `).replace('#include <metalnessmap_fragment>', `
      #include <metalnessmap_fragment>
      metalnessFactor+=.67*gold;
    `).replace(
      '#include <output_fragment>', `
      float shade=.56*exp(-dot(ground*vec2(2.7,3.5),ground*vec2(2.7,3.5)));
      for(int i=0;i<4;i++){
        vec2 delta=(ground-contact[i].xy)*contact[i].w;
        float gap=dot(delta,delta);
        shade=max(shade,contact[i].z*exp(-gap));
      }
      outgoingLight=outgoingLight/(1.+5.4*outgoingLight);
      outgoingLight*=(1.-shade)*(.18+.77*exp(-1.28*r*r));
      #include <output_fragment>`);
  };
  const floor=new T.Mesh(new T.PlaneGeometry(7,7),material);
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  floor.renderOrder=-1;
  const feet=[], loc=new T.Vector3();
  let last;
  function follow(actor) {
    if(last!==actor) {
      last=actor;
      feet.length=0;
      actor.traverse(o=>{ if(o.userData.sole) feet.push(o); });
      for(const c of contacts)c.z=0;
    }
    if(!feet.length)return;
    actor.updateWorldMatrix(true,false);
    for(let i=0;i<Math.min(2,feet.length);i++){
      const foot=feet[i];
      foot.updateWorldMatrix(true,false);
      const scale=foot.matrixWorld.getMaxScaleOnAxis();
      for(let j=0;j<2;j++){
        loc.set(0,-.314,j?.542:-.197).applyMatrix4(foot.matrixWorld);
        const h=Math.max(0,loc.y/scale);
        contacts[2*i+j].set(loc.x,-loc.z,.935*Math.exp(-3.6*h),1/(scale*(.48+h)));
      }
    }
  }
  return { floor, follow };
}
