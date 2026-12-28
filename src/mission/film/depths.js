// The two sides of the rescue hatch share a pane. Dimensions are in metres.
import { parts, seeded, mount, tau, ink, iron, steel, brass, gold, silver } from './workshop.js';

const T = globalThis.THREE;

export function diveGlove(stage) {
  const hand = new T.Group(),
    b = parts(stage);
  const pad = 0x37424a,
    shell = 0xc5c2ae;
  // A flexible palm and four separate tendon runs. The three long fingers
  // straighten together on impact. The little finger trails naturally.
  b.loft(iron, [
    [-0.044, 0.041, 0.034],
    [-0.003, 0.046, 0.03],
    [0.036, 0.052, 0.024],
    [0.074, 0.05, 0.016],
    [0.094, 0.034, 0.009],
  ]);
  b.tube(ink, 0, -0.014, 0, 0.052, 0.033);
  b.tube(steel, 0, -0.008, 0, 0.053, 0.009);
  b.tube(brass, 0, -0.026, 0, 0.054, 0.006);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    b.block(iron, 0.053 * Math.sin(a), -0.014, 0.053 * Math.cos(a), 0.008, 0.019, 0.004, 0.001, [0, a, 0]);
  }
  b.block(pad, 0, 0.031, 0.023, 0.074, 0.071, 0.02, 0.007, [0.19, 0, 0]);
  b.block(steel, 0, 0.032, 0.03, 0.062, 0.048, 0.013, 0.006, [0.19, 0, 0]);
  for (let k = 0; k < 5; k++)
    b.block(
      k === 4 ? gold : ink,
      0,
      0.012 + 0.009 * k,
      0.041 - 0.0017 * k,
      0.044,
      0.004,
      0.003,
      0.001,
      [0.19, 0, 0],
    );
  for (const side of [-1, 1]) {
    b.block(pad, 0.022 * side, 0.034, -0.02, 0.036, 0.047, 0.017, 0.008, [-0.21, 0, 0.19 * side]);
    for (let j = 0; j < 6; j++)
      b.block(ink, 0.022 * side, 0.021 + 0.005 * j, -0.032 + j * 0.0011, 0.027, 0.0017, 0.002, 0.00044, [
        -0.2,
        0,
        0.19 * side,
      ]);
    b.hose(
      steel,
      [
        [0.041 * side, -0.004, 0.011],
        [0.043 * side, 0.036, 0.02],
        [0.037 * side, 0.077, 0.009],
      ],
      0.0024,
    );
    for (const y of [0.006, 0.052])
      b.tube(silver, 0.027 * side, y, 0.043 - 0.19 * y, 0.0024, 0.002, 0.0024, [1.76, 0, 0], 8);
  }
  b.rod(pad, [-0.028, 0.017, -0.004], [-0.063, 0.044, -0.016], 0.022, 0.015, 24);
  b.rod(ink, [-0.063, 0.044, -0.016], [-0.078, 0.074, -0.024], 0.014, 0.012, 24);
  b.rod(shell, [-0.067, 0.051, -0.019], [-0.075, 0.068, -0.023], 0.0145, 0.0125, 24);
  b.dome(pad, -0.078, 0.074, -0.024, 0.012, 0.013, 0.012);
  const joints = [0.081, 0.089, 0.083, 0.065].map((h, k) => {
    const x = (k - 1.5) * 0.0235,
      y = 0.082 - (k === 3 ? 0.008 : 0);
    const joint = mount(hand, new T.Group(), x, y, 0),
      f = parts(stage);
    b.dome(ink, x, y, 0.002, 0.0125, 0.017, 0.014);
    b.hose(
      steel,
      [
        [x * 0.72, 0.054, 0.03],
        [x * 0.9, 0.068, 0.02],
        [x, y, 0.015],
      ],
      0.0032,
    );
    f.tube(ink, 0, h * 0.47, 0, 0.0118, h * 0.96, 0.0096);
    for (const [u, r, w] of [
      [0.19, 0.0119, 0.345],
      [0.56, 0.011, 0.257],
      [0.848, 0.0106, 0.221],
    ]) {
      const l = w * h;
      f.tube(pad, 0, u * h, 0, r, l, r * 0.97);
      f.block(shell, 0, u * h, 0.007, r * 1.78, l, 0.011, 0.004);
      f.block(iron, 0, u * h, -0.009, r * 1.57, l, 0.007, 0.003);
      for (const j of [-1, 0, 1]) f.block(ink, 0, u * h + j * 0.004, -0.0127, r * 1.25, 0.0015, 0.001);
      f.tube(steel, 0, u * h - l * 0.49, 0, r * 1.02, 0.002);
    }
    f.dome(ink, 0, h * 0.958, 0, 0.0102, 0.011, 0.011);
    f.block(brass, 0, h * 0.85, 0.0128, 0.009, 0.003, 0.001);
    f.build(joint);
    return joint;
  });
  hand.grip = (bend, touch = 0) => {
    joints.forEach((f, i) => {
      f.rotation.z = (1.5 - i) * (0.121 - 0.06 * bend);
      f.rotation.x = -0.105 - 0.33 * bend + touch - (i === 3 ? 0.094 : 0);
    });
  };

  b.loft(0x192936, [
    [-0.32, 0.074, 0.074, 0.083, 0.05],
    [-0.19, 0.072, 0.066, 0.046, 0.028],
    [-0.135, 0.063, 0.057, 0.024, 0.012],
    [-0.105, 0.061, 0.054, 0.015],
    [-0.069, 0.051, 0.05, 0.007],
    [-0.026, 0.046, 0.044],
  ]);
  for (let i = 0; i < 5; i++)
    b.tube(i === 3 ? steel : ink, 0, -0.04 - i * 0.008, i * 0.002, 0.052 + i * 0.001, 0.005);
  b.block(iron, 0, -0.129, 0.071, 0.081, 0.095, 0.019, 0.009, [-0.32, 0, 0]);
  b.block(silver, 0, -0.116, 0.083, 0.061, 0.007, 0.006, 0, [-0.32, 0, 0]);
  b.hose(
    ink,
    [
      [0.043, -0.04, 0],
      [0.061, -0.09, 0],
      [0.091, -0.18, 0.033],
      [0.107, -0.27, 0.05],
    ],
    0.007,
  );
  b.build(hand);
  return hand;
}

// The moisture stays put on the glass while reflected lamps slide with the
// camera. Store bead highlights, abrasions and the propagating crack separately.
function surface() {
  const c = document.createElement('canvas'),
    rng = seeded(1498);
  c.width = c.height = 1536;
  const g = c.getContext('2d');
  g.fillStyle = '#000';
  g.fillRect(0, 0, c.width, c.height);
  g.translate(768, 768);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6200; i++) {
    const a = rng() * tau,
      r = Math.sqrt(rng()) * 770,
      x = r * Math.cos(a),
      y = r * Math.sin(a);
    const w = (0.43 + 8 * rng() ** 6) * (0.34 + (0.89 * r) / 768);
    g.strokeStyle = 'rgba(255,0,0,' + (0.16 + 0.57 * rng()) + ')';
    g.lineWidth = Math.max(0.6, w * 0.26);
    g.beginPath();
    g.ellipse(x, y, w, w * 1.28, 0, 3.35, 5.36);
    g.stroke();
    g.strokeStyle = 'rgba(0,255,0,0.4)';
    g.beginPath();
    g.ellipse(x, y, w, w * 1.28, 0, 0.3, 2.72);
    g.stroke();
    if (w > 4) {
      g.strokeStyle = 'rgba(255,0,0,0.07)';
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 1, y - rng() * 92);
      g.stroke();
    }
  }
  for (let i = 0; i < 195; i++) {
    g.strokeStyle = 'rgba(255,0,0,0.17)';
    g.lineWidth = 0.52;
    g.beginPath();
    g.arc(-80, 345, 280 + rng() * 755, 3.5 + rng(), 4.6 + rng());
    g.stroke();
  }
  function fissure(x, y, a, n, w) {
    g.beginPath();
    g.moveTo(x, y);
    const forks = [];
    for (let j = 0; j < n; j++) {
      const dir = a + (rng() - 0.5) * 1.06,
        len = 3 + rng() * 20;
      x += Math.cos(dir) * len;
      y += Math.sin(dir) * len;
      g.lineTo(x, y);
      if (w > 0.8 && rng() < 0.13)
        forks.push([x, y, a + (rng() < 0.5 ? 1 : -1) * 0.81, Math.round((n - j) * 0.63), w * 0.53]);
    }
    g.strokeStyle = 'rgb(0,0,207)';
    g.lineWidth = w;
    g.stroke();
    for (const f of forks) fissure(...f);
  }
  fissure(681, 226, -2.76, 51, 2.8);
  fissure(681, 226, -1.9, 31, 1.6);
  fissure(-704, -153, 0.51, 38, 1.85);
  const tex = new T.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

const vertexShader = `
  varying vec2 st;
  varying vec3 eye;
  void main() {
    st=uv;
    vec4 pos=modelMatrix*vec4(position,1.);
    eye=cameraPosition-pos.xyz;
    gl_Position=projectionMatrix*viewMatrix*pos;
  }`;

export function flood(stage) {
  const root = new T.Group(),
    b = parts(stage);
  const uniforms = {
    seconds: { value: 0 },
    reverse: { value: 0 },
    alarm: { value: 0 },
    strain: { value: 0 },
    tap: { value: 0 },
  };
  mount(
    root,
    new T.Mesh(
      new T.PlaneGeometry(8, 5),
      new T.ShaderMaterial({
        vertexShader,
        uniforms,
        fragmentShader: `
      varying vec2 st;
      uniform float seconds,reverse,alarm;
      void main() {
        vec2 p=(st-.5)*vec2(8.,5.);
        float t=seconds*.57;
        float u=p.x-.46*p.y+.026*sin(3.*p.y+t)+.021*sin(17.*p.x+t);
        float caustic=sin(u*19.+t)*.5+.5*sin(u*5.-t)+.27*sin(u*51.+t*2.);
        float shaft=exp(-pow(abs(u-.53+1.08*reverse)*1.37,2.));
        float ceiling=exp(min(0.,(p.y-1.1)*1.47));
        vec3 sea=mix(vec3(.029,.38,.48),vec3(.045,.23,.43),reverse);
        vec3 color=vec3(.003,.009,.016)+sea*ceiling*(.14+shaft*(.9+.42*caustic));
        color+=vec3(.69,.055,.014)*alarm*exp(-abs(p.x+.44)*2.);
        gl_FragColor=vec4(color,1.);
      }`,
      }),
    ),
    0,
    0,
    -2.42,
  );
  for (const side of [-1, 1]) {
    const x = side * 0.79;
    b.block(ink, x, 0, -1.57, 0.118, 3, 0.17, 0.018, [0, 0, 0.14]);
    b.rod(iron, [x - 0.16, 1.15, -1.4], [x + 0.16, -1.15, -1.4], 0.036);
    for (let i = -5; i < 6; i++) {
      const y = i * 0.18;
      b.block(i === 2 ? gold : steel, x - 0.14 * y, y, -1.383, 0.147, 0.021, 0.042, 0.007, [0, 0, 0.14]);
    }
    b.hose(
      ink,
      [
        [x, 1, -1.2],
        [x * 0.69, 0.23, -1.13],
        [x * 0.82, -0.4, -1.2],
        [x, -1, -1.3],
      ],
      0.016,
    );
    b.hose(
      iron,
      [
        [x, 1.1, -1.18],
        [x * 0.74, 0.29, -1.08],
        [x * 0.88, -0.4, -1.19],
        [x, -1, -1.22],
      ],
      0.009,
    );
  }
  for (let i = 0; i < 80; i++) {
    const a = (i * tau) / 80;
    b.block(i % 5 ? steel : brass, 0.379 * Math.cos(a), 0.379 * Math.sin(a), 0.034, 0.012, 0.003, 0.003, 0, [
      0,
      0,
      a,
    ]);
  }
  b.build(root);
  const pane = mount(
    root,
    new T.Mesh(
      new T.CircleGeometry(0.356, 96),
      new T.ShaderMaterial({
        vertexShader,
        uniforms: { ...uniforms, film: { value: surface() } },
        transparent: true,
        depthWrite: false,
        fragmentShader: `
      varying vec2 st;
      varying vec3 eye;
      uniform sampler2D film;
      uniform float seconds,reverse,alarm,tap,strain;
      void main(){
        vec2 uv=vec2(mix(st.x,1.-st.x,reverse),st.y);
        vec3 mark=texture2D(film,uv).rgb;
        vec2 view=normalize(eye).xy;
        float edge=smoothstep(.24,.51,length(st-.5));
        float lamp=abs(dot(view,vec2(.8,-.6))-.24-.018*sin(seconds));
        float gloss=.042/(.045+lamp);
        float crack=mark.b*(.13+.86*smoothstep(.0,.015,strain-.037*distance(uv,vec2(.94,.35))));
        float flash=tap*exp(-length(uv-vec2(.65,.61))*23.);
        float shine=.132*gloss+.67*mark.r*(.5+gloss)+.074*edge+crack+.34*flash;
        vec3 tint=mix(vec3(.47,.84,.96),vec3(1.,.32,.17),alarm);
        gl_FragColor=vec4(tint*shine,clamp(.045+shine+.48*mark.g,.0,.92));
      }`,
        premultipliedAlpha: true,
      }),
    ),
    0,
    0,
    0.002,
  );
  pane.renderOrder = 3;
  // Drift is a pure function of the shot clock, including after a seek.
  const rng = seeded(983),
    geo = new T.BufferGeometry();
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 3 * 1050 }, () => rng()),
      3,
    ),
  );
  const silt = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
      uniform float seconds;
      varying float brightness;
      void main(){
        float k=fract(position.y*407.1);
        vec3 p=vec3((position.x-.5)*2.,fract(position.y+seconds*(.025+.083*k))-.5,-.02-position.z*1.42);
        p.x+=.027*sin(p.y*8.+seconds*1.63+12.*k);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp((.6+3.7*k*k*k)/(-v.z),1.,12.);
        brightness=.17+.61*k;
      }`,
      fragmentShader: `
      varying float brightness;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(.54,.89,1.,brightness*(1.-smoothstep(.13,.49,r)));
      }`,
    }),
  );
  silt.frustumCulled = false;
  root.add(silt);
  root.flow = (seconds, reverse, tap = 0, alarm = 0, strain = -1) => {
    for (const [key, value] of Object.entries({ seconds, reverse, tap, alarm, strain }))
      uniforms[key].value = value;
  };
  return root;
}
