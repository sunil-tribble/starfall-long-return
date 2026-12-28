import { build as airframe } from '../../../tools/shipyard/armada/cairn-air.js';
import { clearanceLevel } from '../voices/index.js';
import { cadence } from './beats.js';
import {
  parts,
  group,
  mount,
  label,
  paint,
  hands,
  tau,
  ink,
  steel,
  iron,
  silver,
  cream,
  brass,
  indigo,
  red,
  teal,
  gold,
  cyan,
  signal,
} from './workshop.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const front = [PI / 2, 0, 0];

// The projection uses a real ship from the fleet. Collapse its static tactical
// hull into a single beam pass, keeping edges and depth as it turns in space.
function projection(parent, kind, span, hue) {
  const source = airframe(kind, true);
  source.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(source);
  const centre = bounds.getCenter(new T.Vector3());
  const size = bounds.getSize(new T.Vector3());
  const points = [], indices = [];
  const temp = new T.Vector3();
  source.traverse(obj => {
    if (!obj.isMesh) return;
    const geo = obj.geometry, p = geo.attributes.position, base = points.length/3;
    for(let i=0;i<p.count;i++){
      temp.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld).sub(centre);
      points.push(temp.x,temp.y,temp.z);
    }
    for(let i=0;i<(geo.index?.count ?? p.count);i++) indices.push(base+(geo.index ? geo.index.getX(i) : i));
  });
  const hull = new T.BufferGeometry();
  hull.setAttribute('position', new T.Float32BufferAttribute(points,3));
  hull.setIndex(indices);
  hull.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    uniforms:{ beam:{value:new T.Color(hue)}, clock:{value:0} },
    vertexShader:`varying vec3 n,view;
      void main(){n=normalMatrix*normal; vec4 v=modelViewMatrix*vec4(position,1.);
        view=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`varying vec3 n,view;
      uniform vec3 beam;uniform float clock;
      void main(){
        float rim=pow(1.-abs(dot(normalize(n),normalize(view))),2.);
        float wash=.6+.38*max(0.,dot(normalize(n),normalize(vec3(.35,.9,.55))));
        float band=pow(max(0.,cos(view.x*22.+clock*3.)),32.);
        float raster=.85+.15*sin(gl_FragCoord.y*2.1+clock*4.);
        gl_FragColor=vec4(beam*raster*(.045+wash*wash*.37+rim*1.5+band*.69),1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }`,
  });
  const model = new T.Mesh(hull,mat);
  model.scale.setScalar(span/Math.max(size.x,size.y,size.z));
  parent.add(model);
  model.scan=t=>{mat.uniforms.clock.value=t; model.rotation.set(-.41,1.38+.34*sin(.76*t),.11+.12*sin(.5*t));};
  return model;
}

function plot(parent, w, h, color, draw, x, y, z) {
  const map = paint(2048,1024,(g)=>{
    g.scale(2,2);
    g.fillStyle = color; g.strokeStyle = color;
    draw(g);
  });
  const surface = new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide,toneMapped:false,depthWrite:false});
  return mount(parent,new T.Mesh(new T.PlaneGeometry(w,h),surface),x,y,z);
}

function fieldGrid(g, primary, subtitle, tint, data) {
  const glow=g.createRadialGradient(495,240,8,495,240,536);
  glow.addColorStop(0,'#0c3655e3');glow.addColorStop(1,'#050918ef');
  g.fillStyle=glow;
  g.beginPath();g.moveTo(0,53);g.lineTo(56,0);g.lineTo(900,0);g.lineTo(1024,112);
  g.lineTo(1024,454);g.lineTo(966,512);g.lineTo(36,512);g.lineTo(0,479);g.closePath();g.fill();g.clip();
  g.strokeStyle=tint; g.lineWidth=3;g.stroke();
  g.fillStyle=tint;g.globalAlpha=.3;
  for(let x=0;x<1024;x+=16) for(let y=0;y<512;y+=16) g.fillRect(x,y,1.4,1.4);
  g.lineWidth=1;
  for(let j=0;j<9;j++){
    g.beginPath();g.ellipse(523,247,140+26*j,47+14*j,-.28,0,tau);g.stroke();
  }
  g.fillRect(50,84,909,1.2);g.fillRect(49,411,934,1.2);
  g.globalAlpha=1;
  g.font='600 21px monospace';g.fillText('IX   /   '+subtitle,77,54);
  g.fillStyle='#d5faff';g.font='700 30px monospace'; g.fillText(primary,97,455);
  for(let y=0;y<25;y++){
    g.fillStyle=y%6?tint:'#ecffff';
    g.fillRect(35,103+12*y,y%6?6:18,2);
    g.fillRect(985,103+12*y,y%6?6:18,2);
  }
  g.font='17px monospace';g.fillText(data,730,466);
  for(let j=0;j<33;j++)g.fillRect(715+j*5,28,1+((j*17)%3),28);
}

function socket(stage, root, c) {
  const b=parts(stage);
  for(let j=0;j<4;j++) {
    b.tube([ink,steel,iron,ink][j],0,-.293+.018*j,0,.354-j*.019,.018,.333-j*.019,null,12);
  }
  b.rim(c,0,-.226,0,.247,.0025,front);
  for(let j=0;j<64;j++){
    const a=tau*j/64;
    b.block(j%4?steel:c,.315*cos(a),-.259,.315*sin(a),.023,.014,.009,0,[0,-a,0]);
  }
  for(const k of hands) {
    for(let j=0;j<3;j++){
      const x=k*(.327+j*.034);
      b.block([steel,iron,ink][j],x,-.222,.05,.032,.054,.322-.042*j,.005,[0,-.12*k,k*.24]);
      b.block(j===1?c:silver,x,-.193,.089,.004,.004,.082);
    }
    b.rod(ink,[k*.367,-.249,.006],[k*.475,-.097,-.06],.028,.012,6);
    b.rod(c,[k*.365,-.222,.029],[k*.445,-.11,-.01],.0027,.001);
  }
  b.build(root);
}

// Military telemetry console. The retinal beam at the foot of the projection
// crosses the ID tag on the same clock as the recognition sweep in the mix.
export function scanner(stage) {
  const root = new T.Group(), array=group(root,0,.315,-.126);
  socket(stage,array,cyan);
  plot(array,1.14,.57,'#a3f3ff',g=>{
    fieldGrid(g,'STRIKE TEAM   /   09','DEAD RECKONING','#63d8fc','CARTHIS     07.16');
    const names=['J. KAI', 'A. SEN', 'E. VEL', 'S. DAS'];
    names.forEach((name,i)=>{
      const y=141+i*73;
      g.fillStyle=i===1?'#ff614f':'#6599ab';
      g.fillRect(96,y-24,6,33);
      g.font='bold 27px monospace';g.fillText(name,126,y);
      g.fillText(i===1?'PULSE':'LOST',808,y);
      g.fillRect(310,y,112,1);
      if(i!==1){g.fillRect(424,y,301,1);return;}
      g.lineWidth=3;g.strokeStyle='#ff6353';g.beginPath();
      for(let j=0;j<344;j++){
        const k=j%111;
        g.lineTo(420+j,y+8*Math.sin(j*.23)*Math.exp(-.0008*(k-35)**2)-52*Math.exp(-.13*(k-59)**2)+22*Math.exp(-.09*(k-64)**2));
      }
      g.stroke();
    });
  },0,.071,0);
  const b=parts(stage);
  b.block(cyan,0,0,0,.875,.002,.006);
  for(const k of hands) b.block(steel,k*.456,0,0,.042,.016,.065,.003);
  const beam=b.build(root);
  root.scan=t=>{beam.position.set(0,.068,.32+.318*cos(t*cadence.stamp));};
  return root;
}

export function porthole(stage) {
  const root = new T.Group(),
    b = parts(stage);
  const opening = new T.Shape();
  opening.moveTo(-1, -1);
  opening.lineTo(1, -1);
  opening.lineTo(1, 1);
  opening.lineTo(-1, 1);
  opening.closePath();
  const hole = new T.Path();
  hole.absarc(0, 0, 0.371, 0, tau);
  opening.holes.push(hole);
  b.add(
    new T.ExtrudeGeometry(opening, {
      depth: 0.079,
      bevelThickness: 0.009,
      bevelSize: 0.013,
      bevelSegments: 2,
    }),
    teal,
    0,
    0,
    -0.096,
  );
  for (const [r, w, z, c] of [
    [0.441, 0.054, 0.018, iron],
    [0.398, 0.029, 0.032, brass],
    [0.373, 0.012, 0.014, steel],
    [0.357, 0.008, 0.011, ink],
  ]) {
    b.rim(c, 0, 0, z, r, w, undefined, tau, 56);
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      x = 0.439 * cos(a),
      y = 0.439 * sin(a);
    b.tube(silver, x, y, 0.069, 0.019, 0.018, 0.019, front, 6);
    b.block(ink, x, y, 0.08, 0.018, 0.003, 0.002, 0, [0, 0, a]);
  }
  b.build(root);
  return root;
}

export function pen(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(brass, 0, 0.08, 0, 0.003, 0.156, 0.022);
  b.tube(teal, 0, 0.329, 0, 0.022, 0.457, 0.023);
  b.tube(brass, 0, 0.565, 0, 0.026, 0.037);
  b.tube(ink, 0, 0.611, 0, 0.025, 0.059);
  b.rod(brass, [0, 0.589, 0.024], [0, 0.452, 0.031], 0.007);
  b.build(root);
  return root;
}

export function tacticalMemory(stage, green = false) {
  const root = new T.Group();
  const tint=green?'#72ffae':'#5bd4ff';
  socket(stage,root,green?-0x36ef82:cyan);
  plot(root,.976,.488,tint,g=>{
    fieldGrid(g, green?'WAR DEAD   /   06':'FIRE CONTROL   /   03',green?'CAIRN   /   BLACK CORE':'NINTH FLEET   /   EMBER RIFT',tint, green?'CLONE   ·   0081':'S. VALE    /    CDR');
    g.font='bold 17px monospace'; g.fillStyle='#ff6046';
    g.fillText(green?'SILENT':'HOSTILE',84,170);
    g.fillRect(85,179,65,3);
    g.fillStyle=tint;
    g.fillText('TRACK  017',795,351);
    g.globalAlpha=.66;
    for (let j=0;j<62;j++){
      g.fillRect(80+(j*327)%868,92+(j*131)%302,2,2);
    }
  },0,.018,-.018);
  const target=projection(root,green?5:3,.53,green?0x4fffb0:0x2cd5ff);
  target.position.set(.012,.045,.069);
  const lock=plot(root,.79,.395,tint,g=>{
    g.translate(512,229);
    g.strokeStyle=green?'#21ffac':'#ff5036';g.fillStyle=g.strokeStyle;
    g.lineWidth=5;
    for(let j=0;j<4;j++){
      g.beginPath();g.arc(0,0,151,.12,.45);g.stroke();
      g.beginPath();g.arc(0,0,151,1.12,1.46);g.stroke();
      g.fillRect(138,-1,49,3);g.rotate(PI/2);
    }
  },0,.007,.184);
  const b=parts(stage);
  for(let j=0;j<clearanceLevel.length;j++) {
    const h=.003+.048*(clearanceLevel[j]/100)**3;
    b.block(green?-0x47ff92:cyan,(j/clearanceLevel.length-.5)*.722,0,0,.0027,h,.001);
  }
  b.build(root,0,-.106,.108);
  const head=parts(stage);
  head.block(signal,0,0,0,.0028,.067,.004);
  const cursor=head.build(root,0,-.106,.116);
  const glow=stage.lamp(root,0,-.201,.137,false,.214);
  root.play = t=>{
    const duration=clearanceLevel.length/24;
    const time=green?t:stage.shot==='evidence'?Math.max(0,Math.min(duration,t-cadence.testimony)):duration;
    const phase=green?(time/duration)%1:time/duration;
    target.scan(time);
    cursor.position.x=(phase-.5)*.72;
    lock.rotation.z=time*.24;
    lock.scale.setScalar(1.39-.52*phase);
    glow.material.opacity=.19+.68*(clearanceLevel[Math.floor(phase*clearanceLevel.length)]??0)/100;
  };
  return root;
}

export function pickup(stage) {
  const root = new T.Group(), base=parts(stage);
  base.tube(ink,0,.025,0,.099,.05,.073,null,8);
  base.tube(steel,0,.049,0,.072,.013,.06,null,8);
  base.rim(cyan,0,.057,0,.051,.0023,front);
  for (const k of hands) {
    base.rod(iron,[.071*k,.024,0],[.106*k,.154,0],.019,.01,5);
    base.rod(cyan,[.068*k,.045,0],[.088*k,.133,0],.002);
  }
  base.build(root);
  const b=parts(stage);
  b.tube(steel,0,.0,0,.012,.136,.058,null,6);
  b.tube(iron,0,.103,0,.058,.058,.002,null,6);
  b.tube(signal,0,.071,0,.053,.003,.052,null,6);
  for(let j=0;j<6;j++){
    const a=j*tau/6;
    b.rod(cyan,[.021*cos(a),-.027,.021*sin(a)],[.049*cos(a),.055,.049*sin(a)],.0015,.0007);
  }
  const pod=b.build(root);
  root.track=t=>{pod.position.y=.25+.013*sin(t*2.1);pod.rotation.y=.23*t;};
  return root;
}

export function wireRun(stage) {
  const root = new T.Group(),
    b = parts(stage),
    pulses = [];
  b.block(iron, 0, -0.088, 0, 5.47, 0.15, 1.593, 0.031);
  for (let i = 0; i < 8; i++) {
    const x = i * 0.72 - 2.52;
    b.block(steel, x, 0.002, 0, 0.094, 0.02, 1.551, 0.006);
    for (const k of hands) b.tube(brass, x, 0.023, k * 0.691, 0.03, 0.03, 0.03, undefined, 8);
  }
  for (let j = 0; j < 3; j++) {
    const z = (j - 1) * 0.354;
    const points = [
      [-2.72, 0.088, z],
      [-1.021, 0.091, z],
      [0.03, 0.177, z - 0.089],
      [1.117, 0.091, z],
      [2.71, 0.088, z],
    ];
    b.hose([indigo, 0x988e63, red][j], points, 0.079, 46);
    for (const k of hands) {
      b.tube(iron, 1.63 * k, 0.094, z, 0.119, 0.52, 0.119, [0, 0, PI / 2]);
      b.tube(silver, 1.63 * k, 0.094, z, 0.124, 0.25, 0.124, [0, 0, PI / 2]);
      b.tube(j === 2 ? signal : cyan, 1.63 * k, 0.094, z, 0.126, 0.138, 0.126, [0, 0, PI / 2]);
    }
    const bead = parts(stage);
    bead.rim(j === 2 ? signal : cyan, 0, 0, 0, 0.082, 0.009, [0, PI / 2, 0]);
    const signalHead = bead.build(root);
    stage.lamp(signalHead, 0, 0.093, 0, j === 2, 0.58);
    pulses.push([new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a))), signalHead]);
  }
  b.build(root);
  root.pulse = (t) =>
    pulses.forEach(([path, m], i) => path.getPointAt((t * cadence.cable + i * cadence.stagger) % 1, m.position));
  return root;
}

export function badge(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(brass, 0, 0, 0, 0.156, 0.037, 0.157, undefined, 6);
  b.tube(indigo, 0, 0.021, 0, 0.136, 0.012, 0.136, undefined, 6);
  b.tube(iron, 0, 0.028, 0, 0.088, 0.011);
  b.tube(brass, 0, 0.036, 0, 0.06, 0.011);
  b.block(indigo, 0, 0.044, 0, 0.015, 0.009, 0.124);
  for (const k of hands) {
    b.block(brass, k * 0.189, 0.015, 0, 0.197, 0.033, 0.084, 0.011, [0, k * 0.136, 0]);
    b.block(brass, k * 0.161, 0.015, 0.053, 0.142, 0.031, 0.043, 0.009, [0, k * 0.136, 0]);
  }
  b.build(root);
  return root;
}

export function keys(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(iron, 0, 0.036, 0, 0.502, 0.074, 0.472, undefined, 36);
  b.rim(silver, 0, 0.077, 0, 0.456, 0.021, [PI / 2, 0, 0]);
  b.tube(teal, 0, 0.077, 0, 0.386, 0.013, 0.386);
  for (let j = 0; j < 3; j++) {
    const a = (tau * j) / 3 + 0.32,
      x = 0.294 * sin(a),
      z = 0.294 * cos(a);
    b.tube(brass, x, 0.108, z, 0.077, 0.061);
    b.tube(ink, x, 0.147, z, 0.061, 0.019);
    b.tube(silver, x, 0.227, z, 0.018, 0.178);
    b.rim(brass, x, 0.344, z, 0.076, 0.022, [0, a + 0.4, 0]);
    b.block(brass, x, 0.289, z, 0.079, 0.041, 0.061, 0.008, [0, a, 0]);
    b.tube([gold, cyan, signal][j], x, 0.147, z, 0.064, 0.008);
    b.rod(cyan, [0.29 * x, 0.088, 0.29 * z], [0.77 * x, 0.088, 0.77 * z], 0.006);
  }
  b.dome(cyan, 0, 0.106, 0, 0.091, 0.051, 0.091);
  b.build(root);
  return root;
}

const modes = {
  refuse: ['CHOIR   /   KILL AUTH', 'CLASSIFICATION', '#f47651'],
  call: ['IX FLEET  /  CALL    03', 'REPLY', '#71fbd9'],
  listen: ['MERIDIAN  /  AUDIO', 'CHANNEL  01', '#e4bd70'],
  watch: ['NACRE   /   RELAY    05', 'RETURN', '#ff9b53'],
  sonar: ['SHELF    /    DEPTH', 'METRES', '#7deedf'],
  forecast: ['ORUUN   /  PROJECTION', 'YEARS', '#54d7ff'],
};
function display(mode) {
  const [name, title, tint] = modes[mode];
  const map = paint(768, 384, () => {});
  const g = map.image.getContext('2d');
  const screen = new T.Mesh(
    new T.PlaneGeometry(0.897, 0.446),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
  );
  let tick = -1;
  screen.read = (t, q) => {
    if (tick === Math.floor(t * 18)) return;
    tick = Math.floor(t * 18);
    g.fillStyle = '#071c21';
    g.fillRect(0, 0, 768, 384);
    g.strokeStyle = '#204146';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 1; i < 24; i++) {
      g.moveTo(32 * i, 68);
      g.lineTo(32 * i, 353);
    }
    for (let i = 2; i <= 11; i++) {
      g.moveTo(32, 32 * i);
      g.lineTo(736, 32 * i);
    }
    g.stroke();
    g.fillStyle = tint;
    g.font = 'bold 24px monospace';
    g.fillText(name, 32, 44);
    g.fillText(title, 497, 44);
    g.fillRect(29, 57, 710, 4);
    g.strokeStyle = tint;
    g.lineWidth = 4;
    if (mode === 'refuse') {
      g.font = 'bold 32px monospace';
      for (let i = 0; i < 5; i++) {
        const j = i + Math.floor(t * 1.6),
          h = 129 + i * 49;
        g.fillStyle = j % 4 ? tint : '#76cfd2';
        g.fillText('WING  ' + (12 + j) + '    ' + (j % 4 ? 'RED' : 'BLUE'), 74, h);
        g.fillText(j % 4 ? 'ENGAGE' : 'CLEAR', 521, h);
      }
    } else if (mode === 'forecast') {
      g.font = 'bold 152px monospace';
      g.fillText('+ ' + String(Math.floor(20 * q)).padStart(2, '0'), 172, 253);
      for (let j = 0; j < 20; j++) {
        g.fillStyle = j < 20 * q ? tint : '#153c4a';
        g.fillRect(54 + 33 * j, 302, 26, 19);
      }
    } else if (mode === 'sonar') {
      for (let j = 0; j < 5; j++) {
        const r = (t * 0.7 + j * 0.4) % 2;
        g.strokeStyle = 'rgba(149,248,208,' + (0.91 - r * 0.45) + ')';
        g.beginPath();
        g.arc(208, 208, 69 * r, 0, tau);
        g.stroke();
      }
      g.fillRect(205, 136, 7, 7);
      for (const x of [438, 618]) {
        const phase = x === 438 ? 0 : 1;
        for (let j = 0; j < 24; j++) {
          const v = sin(j * 2.344 + phase) + sin(t * 0.77 + j);
          const wave = 52 * (1 + 0.19 * v) + 0.075 * j;
          const h = phase ? wave * 0.37 : wave;
          g.fillRect(x + j * 4, 214 - h, 3, h * 2);
        }
      }
    } else {
      for (let line = 0; line < 2; line++) {
        g.beginPath();
        for (let i = 0; i < 663; i++) {
          const x = i / 663,
            f = 0.62 + sin(t * 2.4 - x * 5.2) * 0.32;
          const n = Math.floor(x * 3);
          const pitch = line ? 3 - n : n + 1;
          const y = 149 + line * 126 + f * 63 * sin(55 * x * pitch - t * 3.7) * Math.pow(sin(3 * PI * x), 2);
          if (i === 0) g.moveTo(51 + i, y);
          else g.lineTo(51 + i, y);
        }
        g.strokeStyle = line === 0 ? tint : '#ffcf87';
        g.stroke();
      }
    }
    g.fillStyle = '#0003';
    for (let j = 0; j < 384; j += 4) g.fillRect(0, j, 768, 1);
    map.needsUpdate = true;
  };
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  return screen;
}

export function terminal(stage, mode) {
  const root = new T.Group(),
    b = parts(stage);
  socket(stage,root,cyan);
  for (const k of hands) {
    b.block(iron,k*.53,0,.18,.016,.44,.034,.004);
    b.rod(steel,[k*.53,-.212,.18],[k*.389,-.31,.069],.015,.009,6);
    for(let j=0;j<13;j++) b.block(j%4?steel:cyan,k*.536,j*.022-.135,.21,.019,.004,.008);
  }
  b.build(root);
  const lcd=mount(root,display(mode),0,0,.2);
  root.read=lcd.read;
  return root;
}
