import { loadModel } from '../cargo.js';
import { orbit } from '../orbit.js';

const T = globalThis.THREE;
const volume = `
  uniform sampler2D atlas;
  uniform vec3 sun;
  varying vec2 pixel;
  float noise3(vec3 p) {
    vec3 a = floor(p), u = fract(p);
    u = u*u*(3.-2.*u);
    vec2 v = texture2D(atlas,(a.xy+vec2(37.,17.)*a.z+u.xy+.5)/256.).rg;
    return mix(v.r,v.g,u.z);
  }
  float density(vec3 p) {
    float edge = abs(p.y-3.4)*.51;
    p.xz += vec2(14.8,-7.1);
    p *= vec3(.24,.39,.24);
    float d = noise3(p);
    p = p.zxy*2.14 + d*.81;
    d += .49*noise3(p);
    p = p.zxy*2.27;
    d += .25*noise3(p) + .118*noise3(p*2.31) + .06*noise3(p*4.91);
    return clamp((d-.77-edge*edge*.95)*2.6,0.,1.);
  }
  void main(){
    float a = (pixel.x-.5)*6.2831853, h = .018+pixel.y*pixel.y*1.553;
    vec3 dir = vec3(cos(a)*cos(h),sin(h),sin(a)*cos(h));
    float scatter = 0., trans = 1., up = 0.;
    float stepSize = 3.8 / (32.*max(dir.y,.06));
    float base = 1.51/max(.06,dir.y);
    float jitter = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    for(int i=0;i<32;i++) {
      vec3 p = dir*(base+stepSize*(float(i)+jitter));
      float d = density(p);
      if (d < .005) continue;
      float self = .3*density(p+sun*.26)+.62*density(p+sun*.68)+1.15*density(p+sun*1.4);
      float w = trans*(1.-exp(-d*stepSize*2.3));
      scatter += exp(-self*2.1)*w;
      up += w*smoothstep(2.,4.85,p.y);
      trans -= w;
      if(trans<.01) break;
    }
    gl_FragColor = vec4(scatter,up,1.-trans,1.);
  }`;

// Integrate a spherical cloud field with sunward extinction once per world.
// Storing optical terms separately allows live time of day and storm changes.
function cumulonimbus(renderer, uniforms, low) {
  const target = new T.WebGLRenderTarget(low ? 1024 : 2048, low ? 320 : 640, { depthBuffer: false });
  target.texture.wrapS = T.RepeatWrapping;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: 'varying vec2 pixel;void main(){pixel=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: volume,
    }),
  );
  const old = renderer.getRenderTarget();
  mesh.frustumCulled = false;
  renderer.setRenderTarget(target);
  renderer.render(mesh, new T.Camera());
  renderer.setRenderTarget(old);
  mesh.geometry.dispose();
  mesh.material.dispose();
  return target;
}

const horizon = `
  uniform sampler2D mantle, atlas;
  uniform float time, darkness, rain;
  uniform vec3 sun;
  varying vec3 ray;
  void main(){
    vec3 d = normalize(ray);
    float altitude = max(0.,d.y);
    float proximity = max(0.,dot(d,sun));
    vec2 uv = vec2(atan(d.z,d.x)/6.2831853+.5,sqrt(max(0.,asin(altitude)-.018)/1.553));
    vec2 perturb = texture2D(atlas,uv*vec2(.17,.075)+time*.0004).rg-.5;
    vec3 fog = texture2D(mantle,uv+perturb*.003+vec2(time*.00061,0.)).rgb;
    float depth = exp(-altitude*4.);
    vec3 air = mix(vec3(.045,.184,.328),vec3(.67,.774,.80),depth);
    air += vec3(.85,.402,.147)*pow(proximity,6.);
    air = mix(air, mix(vec3(.006,.012,.048),vec3(.18,.237,.32),depth),darkness);
    vec3 moon = normalize(vec3(.304,.42,-1.));
    vec3 p = (d-moon)/.184;
    float r2 = dot(p,p);
    if (r2<1.) {
      vec3 n = normalize(p - sqrt(1.-r2)*moon);
      float stripes = texture2D(atlas,vec2(p.x*.006,p.y*.3-p.x*.086)).r;
      float tilt = max(0.,dot(sun,n));
      float rim = pow(r2,9.);
      air += (vec3(.98,.57,.32)*tilt*(.86+.16*stripes)+vec3(.38,.68,.98)*rim)*.43;
    }
    float solar = pow(proximity,68.)*.66+pow(proximity,600.)*1.5+smoothstep(.99981,.99992,proximity)*5.;
    air += vec3(1.,.8,.49)*solar*(1.-darkness);
    vec3 shade = mix(vec3(.185,.255,.365),vec3(.014,.028,.070),darkness);
    vec3 lit = mix(vec3(1.,.79,.573),vec3(.141,.208,.38),darkness);
    vec3 cumulus = shade*fog.b + lit*(fog.r*(1.14+1.2*pow(proximity,10.))+.32*fog.g);
    float mask = smoothstep(.02,.19,altitude)*(1.-.17*depth);
    vec3 col = air*(1.-mask*fog.b)+mask*cumulus;
    float sunset=darkness*(1.-darkness)*4.;
    col+=sunset*vec3(.82,.257,.094)*smoothstep(.15,.98,proximity)*exp(-abs(altitude-.235)*4.3)*(1.-fog.b*.5);
    col = mix(col,vec3(.064,.105,.154)*(.74+.26*fog.b),rain*.49);
    col = mix(col,vec3(.093,.18,.22)*(1.-.74*darkness),smoothstep(0.,.21,-d.y));
    gl_FragColor=vec4(col,1.);
    #include <encodings_fragment>
  }`;

export async function sky({ scene, renderer, size, low, weather, layout, field }) {
  const dome = orbit();
  if (layout.orbital) {
    // Before the briefing, the mission-specific backdrop has yet to load.
    // Hand over the sky once the campaign has installed its regional dome.
    scene.add(dome);
    return {
      update(t) {
        dome.visible = !field.scene.userData.orbitalSky;
        dome.material.uniforms.time.value = t;
      },
    };
  }
  dome.renderOrder = 990;
  const mat = dome.material;
  mat.depthTest = true;
  const u = mat.uniforms;
  u.sun = { value: new T.Vector3(-34, 22, -14).normalize() };
  u.darkness = { value: 0 };
  u.rain = { value: 0 };
  const clouds = cumulonimbus(renderer, u, low);
  u.mantle = { value: clouds.texture };
  mat.fragmentShader = horizon;
  scene.add(dome);
  // The harbor range reaches inside the larger steppe. Its own continuous
  // escarpment already rises into the sky beyond the deployment lines.
  const ridges = field.grand ? null : (await loadModel(new URL('./watershed.glb', import.meta.url).href)).scene;
  ridges?.position.set(size * 0.5, 0, size * 0.5);
  ridges?.traverse((node) => {
    if (!node.isMesh) return;
    const m = node.material;
    m.fog = false;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.darkness = u.darkness;
      shader.uniforms.rangeMist = { value: field.scene.fog.color };
      shader.fragmentShader =
        'uniform float darkness; uniform vec3 rangeMist;\n' +
        shader.fragmentShader.replace(
          '#include <fog_fragment>',
          `
           float snowLine = normalize(vViewPosition).y;
           float valley = clamp(.84 + 1.46*snowLine + (length(vViewPosition)-119.)*.0019,.27,.925);
           gl_FragColor.rgb = mix(gl_FragColor.rgb*(1.-darkness*.46),rangeMist,valley);
         `,
        );
    };
    node.castShadow = false;
  });
  if (ridges) scene.add(ridges);
  return {
    update(t, camera, mode) {
      u.time.value = t;
      u.darkness.value = weather.darkness;
      u.rain.value = weather.rain;
      if (ridges) ridges.visible = mode !== 'battle' || field.pitch < 0.54;
    },
    dispose() {
      clouds.dispose();
    },
  };
}
