import { cadence } from './beats.js';
import {
  parts,
  group,
  label,
  hands,
  tau,
  seeded,
  ink,
  steel,
  iron,
  silver,
  cream,
  clay,
  brass,
  indigo,
  red,
  teal,
  white,
  gold,
  cyan,
  signal,
} from './workshop.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;

// A slatted jetty in the foreground. Keep the front edge and centre lane
// clear for the camera to get down to the surface of the water.
export function jetty(stage) {
  const root = new T.Group(),
    b = parts(stage),
    rng = seeded(893);
  for (let i = 0; i < 30; i++) {
    const z = i * 0.31 - 5.9;
    b.block(
      [0x623c31, 0x734636, 0x8a5338, 0x5b3a2f][Math.floor(4 * rng())],
      0,
      -0.061,
      z,
      4.9,
      0.122,
      0.298,
      0.008,
    );
    for (const k of hands)
      for (const x of [1.02, 2.21]) {
        b.tube(steel, x * k, 0.001, z, 0.018, 0.006, 0.015, undefined, 8);
      }
  }
  for (const k of hands) {
    b.block(iron, k * 2.27, -0.19, -1.56, 0.25, 0.22, 9.22);
    for (let i = 0; i < 6; i++) {
      const z = i * 1.81 - 5.81;
      b.tube(0x60392b, k * 2.42, -0.55, z, 0.146, 2.35, 0.124);
      b.tube(iron, k * 2.42, 0.524, z, 0.137, 0.149);
      b.tube(cream, k * 2.42, 0.532, z, 0.139, 0.031);
      b.tube(steel, k * 2.42, 0.632, z, 0.145, 0.042, 0.133);
      if (i)
        b.hose(
          0x987052,
          [
            [k * 2.42, 0.41, z],
            [k * 2.418, 0.18, z - 0.91],
            [k * 2.42, 0.41, z - 1.81],
          ],
          0.026,
        );
    }
  }
  b.build(root);
  return root;
}

export function shore(stage) {
  const root = new T.Group(),
    b = parts(stage),
    rng = seeded(186);
  const winds = [];
  // Layered jetties and dwellings. Lit window rows are part of the same
  // batch as their cottages. A row of tide mills turns above the parapet.
  for (let i = 0; i < 39; i++) {
    const x = ((i % 13) - 6) * 4.8 + 1.5 * rng(),
      z = -19 - Math.floor(i / 13) * 8 - 3 * rng();
    const y = 0.7 + rng() * 0.71,
      w = 2.8 + rng(),
      h = 1.7 + rng() * 1.4 + Math.floor(i / 13) * 1.62;
    const tint = [cream, teal, 0x7ba78d, 0xd59361, 0xcbd4bd][i % 5];
    b.block(iron, x, y - 0.13, z, 4.72, 0.24, 5.1);
    b.block(tint, x, y + h * 0.5, z, w, h, 3.52);
    for (const side of hands) {
      b.rod(0x653e2e, [x + side * 1.61, -3, z + 2.13], [x + side * 1.61, y + 0.4, z + 2.13], 0.13);
      b.block(i % 3 ? clay : steel, x + side * w * 0.25, y + h + 0.39, z, w * 0.66, 0.145, 4, 0, [
        0,
        0,
        -0.49 * side,
      ]);
      b.block(iron, x + side * 0.78, y + 0.91, z + 1.756, 0.84, 1, 0.04);
      for (let j = 0; j < 3; j++)
        b.block(
          (i + j) % 4 ? gold : cyan,
          x + side * 0.78 - 0.26 + j * 0.259,
          y + 0.96,
          z + 1.78,
          0.183,
          0.66,
          0.051,
        );
    }
    b.tube(iron, x + 0.71, y + h + 0.72, z, 0.106, 1.29, 0.086);
    b.tube(silver, x + 0.71, y + h + 1.36, z, 0.129, 0.09);
    b.block(iron, x, y + h + 0.056, z, w + 0.25, 0.18, 3.88);
    if (i % 5 === 2) {
      const rotor = group(root, x, y + h + 2.83, z + 0.64);
      const f = parts(stage);
      b.tube(iron, x, y + h + 1.4, z + 0.43, 0.151, 2.92, 0.076);
      for (let j = 0; j < 7; j++) {
        const a = (tau * j) / 7;
        f.rod(steel, [0, 0, 0], [cos(a) * 1.77, sin(a) * 1.77, 0], 0.036, 0.014);
        f.block(j % 2 ? clay : brass, 1.26 * cos(a), 1.26 * sin(a), 0, 1.17, 0.338, 0.041, 0, [
          0.32,
          0.032,
          a,
        ]);
      }
      f.rim(cream, 0, 0, 0, 1.61, 0.037);
      f.tube(iron, 0, 0, 0, 0.21, 0.39, 0.16, [PI / 2, 0, 0]);
      f.build(rotor);
      winds.push(rotor);
    }
  }
  for (let i = 0; i < 20; i++) {
    const x = i * 2.4 - 23,
      z = -13 - 0.55 * rng();
    b.tube(0x472e26, x, 0.11, z, 0.17, 3.11, 0.141);
    b.tube(iron, x, 1.44, z, 0.163, 0.29);
    b.tube(i % 2 ? gold : cyan, x, 1.41, z, 0.172, 0.087);
    if (i % 4 === 1) stage.lamp(root, x, 1.41, z + 0.13, i % 2, 1.45);
  }
  b.build(root);
  root.tide = (t) => winds.forEach((m, i) => (m.rotation.z = i * 0.541 + t * (0.42 + i * 0.029)));
  return root;
}

export function rushes(stage) {
  const root = new T.Group(),
    b = parts(stage),
    rng = seeded(915);
  for (let i = 0; i < 132; i++) {
    const k = i % 2 ? 1 : -1,
      x = k * (0.94 + 1.54 * rng()),
      z = -2.7 + 2.7 * rng();
    const h = 0.23 + 0.77 * rng(),
      d = 0.32 * rng() - 0.16;
    b.rod(i % 2 ? 0x69913c : 0x2f672e, [x, -0.18, z], [x + d, h, z - 0.08], 0.012, 0.004, 5);
    if (i % 3 === 1)
      b.rod(0xa86328, [x + d, h, z - 0.08], [x + d * 1.22, h + 0.186, z - 0.1], 0.025, 0.016, 6);
  }
  for (let i = 0; i < 24; i++) {
    const x = (i % 2 ? 1 : -1) * (0.68 + rng()),
      z = 0.17 - rng() * 2.34;
    b.tube(i % 3 ? 0x327c44 : 0x609e62, x, 0.011, z, 0.05 + rng() * 0.129, 0.011, undefined, undefined, 10);
  }
  b.build(root);
  return root;
}

export function crate(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(0xa5642e, 0, 0.505, 0, 1.41, 0.974, 0.897, 0.061);
  for (const side of hands) {
    b.block(0x88502a, 0, 0.49, 0.451 * side, 1.3, 0.762, 0.019);
    for (let i = 0; i < 5; i++) b.block(0xb87838, 0, 0.189 + i * 0.151, 0.462 * side, 1.26, 0.139, 0.028);
    b.block(iron, 0.523 * side, 0.51, 0, 0.095, 0.996, 0.963);
    for (const y of [0.128, 0.902]) b.block(steel, 0.522 * side, y, 0, 0.102, 0.061, 0.979);
  }
  b.block(cream, 0, 0.49, 0.48, 0.686, 0.281, 0.009);
  b.build(root);
  label(root, 'FLOUR  /  40', 0, 0.512, 0.488, 0.62, 0.134, '#382e22', 66);
  return root;
}

// Front face looking out at the estuary or the distant colony ring. Sills
// cross the frame behind the actor instead of across their visor.
export function bridge(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(ink, 0, -0.15, 0, 12, 0.23, 8);
  b.block(ink, 0, 3.34, 0, 12, 0.21, 8);
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.85;
    b.block(iron, x, 0.368, -2.26, 1.838, 0.856, 0.64, 0.064);
    b.block(steel, x, 0.761, -2.197, 1.833, 0.112, 0.649, 0.022);
    b.block(iron, x, 2.956, -2.48, 1.838, 0.615, 0.66, 0.056);
    b.block(steel, x, 2.67, -2.36, 1.832, 0.096, 0.59, 0.023);
    b.block(white, x, 2.609, -2.27, 1.336, 0.021, 0.09);
    b.block(iron, x + 0.923, 1.694, -2.49, 0.153, 2.22, 0.373, 0.029, [-0.118, 0, 0]);
    b.block(brass, x + 0.923, 1.694, -2.28, 0.121, 2.22, 0.042, 0.019, [-0.118, 0, 0]);
    for (let j = 0; j < 5; j++) b.block(steel, x, 0.167 + 0.085 * j, -1.939, 1.346, 0.026, 0.029);
    for (let j = 0; j < 11; j++)
      b.block(
        [silver, cyan, steel, brass, gold][(j + i + 4) % 5],
        x - 0.719 + j * 0.146,
        0.82,
        -2.067,
        0.117,
        0.022,
        0.143,
      );
  }
  // A cutaway ceiling is outside the lens. Exclude its silhouette so
  // it cannot wipe across the table during a close focus pull.
  b.build(root).castShadow = false;
  return root;
}

export function worktop(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(0x352523, 0, -0.153, 0, 4.96, 0.287, 2.84, 0.037);
  b.block(0x734536, 0, -0.035, 0, 4.918, 0.071, 2.817, 0.016);
  for (const k of hands) {
    b.block(brass, 0, -0.021, 1.32 * k, 4.926, 0.044, 0.027, 0.006);
    b.block(iron, 2.37 * k, -0.012, 0, 0.159, 0.034, 2.82, 0.006);
    for (let j = 0; j < 14; j++) b.tube(steel, k * 2.37, 0.006, j * 0.196 - 1.276, 0.019, 0.009, 0.014);
  }
  // Inlaid work mat and engraved distance marks.
  b.block(0x204245, 0, -0.011, 0, 2.83, 0.035, 1.798, 0.012);
  for (let j = -33; j <= 33; j++)
    b.block(
      j % 5 ? 0x607773 : brass,
      j * 0.041,
      0.007,
      0.806,
      j % 5 ? 0.002 : 0.004,
      0.001,
      j % 5 ? 0.019 : 0.046,
    );
  b.build(root);
  return root;
}

export function coffee(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.tube(cream, 0, 0.068, 0, 0.085, 0.132, 0.092);
  b.tube(iron, 0, 0.134, 0, 0.089, 0.004, 0.088);
  b.tube(0x3e2418, 0, 0.138, 0, 0.084, 0.002);
  b.rim(steel, 0, 0.14, 0, 0.091, 0.005, [PI / 2, 0, 0]);
  b.rim(cream, 0.103, 0.071, 0, 0.043, 0.011);
  b.tube(teal, 0, 0.06, 0, 0.089, 0.028, 0.091);
  b.build(root);
  return root;
}

export function cleat(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.block(iron, 0, 0.026, 0, 0.68, 0.052, 0.294, 0.021);
  for (const k of hands) {
    b.tube(steel, k * 0.149, 0.096, 0, 0.074, 0.121, 0.068);
    b.rod(iron, [0, 0.161, 0], [k * 0.407, 0.177, 0], 0.078, 0.052, 16);
    b.block(brass, k * 0.33, 0.177, 0, 0.022, 0.114, 0.107, 0.018, [0, 0, 0.05 * k]);
  }
  const strand = [];
  for (let i = 0; i <= 151; i++) {
    const a = (3 * tau * i) / 151;
    strand.push([0.274 * cos(a), 0.055 + 0.0043 * a + 0.009 * sin(a), 0.119 * sin(2 * a)]);
  }
  b.hose(0xb27e48, strand, 0.016, 171);
  b.hose(
    0xbb834e,
    [
      [-0.18, 0.074, -0.066],
      [-0.48, 0.061, -0.153],
      [-1.07, 0.023, -0.31],
      [-1.5, 0.032, -0.49],
      [-2.3, 0.05, -1.68],
    ],
    0.026,
  );
  b.hose(
    0x795232,
    [
      [-0.21, 0.132, 0.04],
      [-0.51, 0.066, 0.181],
      [-0.35, 0.027, 0.442],
      [-0.611, 0.032, 0.561],
      [-1.7, 0.028, 0.564],
    ],
    0.022,
  );
  b.build(root);
  return root;
}

export function bell(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.loft(
    brass,
    [
      [0.004, 0.488, 0.488],
      [0.024, 0.516, 0.516],
      [0.08, 0.523, 0.523],
      [0.119, 0.46, 0.46],
      [0.262, 0.382, 0.382],
      [0.542, 0.34, 0.34],
      [0.697, 0.317, 0.317],
      [0.773, 0.241, 0.241],
      [0.821, 0.121, 0.121],
      [0.824, 0.01, 0.01],
    ],
    48,
    0.86,
  );
  b.rim(0xe9c182, 0, 0.081, 0, 0.51, 0.019, [PI / 2, 0, 0]);
  for (const y of [0.489, 0.532]) b.rim(0xae6c2d, 0, y, 0, 0.349, 0.012, [PI / 2, 0, 0]);
  b.tube(0x452713, 0, 0.017, 0, 0.463, 0.049);
  b.tube(iron, 0, 0.843, 0, 0.089, 0.327);
  b.build(root, 0, -0.959, 0);
  const c = parts(stage);
  c.rod(steel, [0, 0, 0], [0, -0.988, 0], 0.026);
  c.dome(brass, 0, -1.007, 0, 0.112, 0.112, 0.112);
  c.hose(
    0xad7d4b,
    [
      [0, -1.08, 0],
      [0.018, -1.32, 0.019],
      [-0.042, -1.471, 0],
      [-0.073, -1.49, 0.002],
    ],
    0.023,
  );
  const pendulum = c.build(root);
  root.ring = (t) => (pendulum.rotation.z = 0.23 * sin(t * cadence.bell - cadence.clapper));
  return root;
}

export function float(stage) {
  const root = new T.Group(),
    b = parts(stage);
  b.dome(red, 0, 0, 0, 0.088, 0.11, 0.088);
  b.tube(cream, 0, 0.012, 0, 0.089, 0.074);
  b.tube(ink, 0, 0.091, 0, 0.015, 0.127);
  b.tube(signal, 0, 0.163, 0, 0.017, 0.051);
  b.build(root);
  return root;
}

export function pierLights(stage) {
  const root = new T.Group(),
    b = parts(stage);
  for (const k of hands) {
    b.tube(steel, k * 0.92, 1, 0, 0.057, 2.23);
    b.tube(cream, k * 0.92, 1.626, 0, 0.067, 0.392);
    b.tube(iron, k * 0.92, 2.1, 0, 0.166, 0.257, 0.131);
    b.tube(k > 0 ? -0x0865ff : -0xff1508, k * 0.92, 2.36, 0, 0.138, 0.351, 0.137);
    b.tube(iron, k * 0.92, 2.56, 0, 0.142, 0.047, 0.148);
    b.tube(k > 0 ? indigo : red, k * 0.92, 2.61, 0, 0.191, 0.081, 0.106);
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6;
      b.tube(iron, k * 0.92 + 0.143 * cos(a), 2.36, 0.143 * sin(a), 0.011, 0.339, 0.011, undefined, 6);
    }
    stage.lamp(root, k * 0.92, 2.36, 0.153, k < 0, 1.55);
  }
  b.block(0x754738, 0, 2.01, 0, 2.02, 0.15, 0.16, 0.024);
  b.build(root);
  return root;
}

// Focus stays on the witness. The rain is fixed in pane space while lights
// across the water move with the reflected sightline as the camera tracks.
export function rainGlass() {
  const seconds = { value: 0 };
  const material = new T.ShaderMaterial({
    uniforms: { seconds },
    vertexShader: `
      varying vec3 wp;
      void main(){
        vec4 world=modelMatrix*vec4(position,1.);
        wp=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec3 wp;
      uniform float seconds;
      float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
      vec3 drops(vec2 p, float seed){
        vec2 id=floor(p);
        float a=hash(id+seed), b=hash(id.yx+seed*6.);
        vec2 uv=fract(p)-.5;
        uv-=vec2(a-.5,b-.5)*.73;
        uv.y*=.84;
        float d=length(uv);
        float r=.022+.14*a*b;
        float on=1.-smoothstep(.65*r,r+.007,d);
        return vec3(uv/r*on,on);
      }
      void main(){
        vec3 d=normalize(wp-cameraPosition);
        vec2 p=wp.xy-vec2(.033*wp.y,0.);
        vec3 lens=drops(43.*p,7.)+drops(91.*p,13.);
        // Short, staggered runs of water, with a dark wet track above each bead.
        float id=floor(p.x*17.);
        float h=hash(vec2(id,3.)), phase=fract(p.y*.75+seconds*(.13+.22*h)+h*7.);
        float line=fract(p.x*17.)-.5+.22*sin(8.*p.y+id)+.045*sin(37.*p.y);
        float streak=exp(-line*line*460.)*step(.52,h)*(1.-smoothstep(.04,.68,phase));
        lens.xy+=vec2(line*6.,-.24)*streak;
        vec2 q=d.xy+wp.xy*.046+lens.xy*.082;
        float height=q.y+.08;
        vec3 fog=mix(vec3(.009,.028,.056),vec3(.18,.36,.48),exp(-abs(height)*3.4));
        vec3 c=fog;
        for(int k=0;k<3;k++){
          float layer=float(k);
          float x=(q.x-.12*layer+wp.x*layer*.021)*(14.-3.*layer);
          float y=height+.04*layer;
          float cut=.29*hash(vec2(floor(x),layer+2.));
          float silhouette=1.-smoothstep(cut-.02,cut+.02,y);
          c=mix(c,fog*(.48-.18*layer),silhouette*.86);
          vec2 grid=vec2(x*3.,y*37.);
          vec2 cell=floor(grid);
          float n=hash(cell+layer*23.);
          float dist=length((fract(grid)-.5)*vec2(1.,1.08));
          vec3 tint=n>.82?vec3(1.,.32,.073):vec3(.27,.74,1.);
          c+=tint*step(.7,n)*silhouette*(1.-smoothstep(.09,.34,dist))*n*.74;
        }
        float cable=abs(.28+.12*q.x-.28*q.x*q.x-height);
        c*=.47+.53*smoothstep(.001,.011,cable);
        float warning=length((q-vec2(-.26,.097))*vec2(1.,1.07));
        c+=vec3(1.9,.21,.027)*(.6+.4*cos(seconds*4.))*(exp(-22.*warning)+1.-smoothstep(.009,.025,warning));
        c*=1.-.32*streak-.19*lens.z;
        c+=vec3(.32,.64,.86)*pow(max(0.,-lens.y),3.);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const pane = new T.Mesh(new T.PlaneGeometry(24, 7), material);
  pane.play = (t) => { seconds.value = t; };
  return pane;
}
