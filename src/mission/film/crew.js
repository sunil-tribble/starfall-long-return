import {
  parts,
  group,
  mount,
  hands,
  ink,
  steel,
  iron,
  silver,
  cream,
  brass,
  orange,
  indigo,
  red,
  teal,
  white,
  gold,
  cyan,
  signal,
  label,
} from './workshop.js';
import { armor, finishCrew } from './crew-detail.js';
const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const ceramic = 0x586b72;

// The fingers are separate pivots. In the rescue close-up the three lit
// fingertips can touch the inside of the pane without the palm moving.
export function gauntlet(stage) {
  const root = new T.Group(),
    palm = parts(stage);
  palm.loft(iron, [
    [-0.041, 0.042, 0.032],
    [0, 0.045, 0.029],
    [0.044, 0.051, 0.026],
    [0.087, 0.046, 0.016],
    [0.105, 0.037, 0.007],
  ]);
  palm.block(steel, 0, 0.046, 0.021, 0.075, 0.066, 0.016, 0.007, [0.14, 0, 0]);
  palm.block(orange, 0, 0.042, 0.031, 0.062, 0.008, 0.004);
  for (let k = 0; k < 4; k++) palm.block(ink, -0.021 + k * 0.014, 0.061, 0.031, 0.006, 0.022, 0.004);
  palm.tube(ink, 0, -0.015, 0, 0.052, 0.036);
  palm.tube(silver, 0, -0.012, 0, 0.053, 0.009);
  palm.tube(brass, 0, -0.03, 0, 0.054, 0.011);
  palm.rod(iron, [-0.033, 0.027, 0], [-0.062, 0.071, -0.018], 0.018, 0.013);
  palm.rod(cream, [-0.062, 0.071, -0.018], [-0.063, 0.092, -0.049], 0.013, 0.011);
  palm.build(root);
  const joints = [];
  for (let k = 0; k < 4; k++) {
    const f = parts(stage),
      h = [0.077, 0.085, 0.08, 0.061][k];
    const finger = group(root, (k - 1.5) * 0.024, 0.086 - 0.004 * Math.abs(k - 1.5), 0);
    f.tube(ink, 0, h * 0.48, 0, 0.012, h, 0.009);
    for (const [u, r, w] of [
      [0.19, 0.0126, 0.34],
      [0.56, 0.0118, 0.26],
      [0.856, 0.011, 0.236],
    ]) {
      f.tube(k === 3 ? steel : cream, 0, u * h, 0.001, r, w * h, r * 0.94);
    }
    f.dome(iron, 0, 0.962 * h, 0, 0.0103, 0.012, 0.011);
    f.block(k === 3 ? steel : gold, 0, 0.843 * h, 0.012, 0.012, 0.009, 0.002);
    f.build(finger);
    joints.push(finger);
  }
  root.grip = (bend, touch = 0) => {
    joints.forEach((f, i) => {
      f.rotation.z = (1.5 - i) * (0.144 - 0.116 * bend);
      f.rotation.x = i === 3 ? -1.37 : -0.28 - 0.94 * bend + touch;
    });
  };
  root.grip(0.72);
  return root;
}

const uniforms = {
  vale: [indigo, 0x1b3953, cyan, 'S. VALE'],
  sen: [orange, 0x594133, gold, 'I. SEN'],
  voss: [red, 0x462530, signal, 'N. VOSS'],
  dock: [teal, 0x235159, white, 'PIER 04'],
};

function helmet(stage, parent, role, color, light) {
  const accent = Math.abs(light);
  const head = group(parent, 0, 0.569, 0),
    b = parts(stage);
  b.dome(ceramic, 0, 0.116, 0, 0.159, 0.168, 0.162);
  b.dome(iron, 0, 0.079, 0.031, 0.155, 0.106, 0.153);
  b.tube(iron, 0, 0.005, -0.002, 0.144, 0.046, 0.152);
  b.tube(silver, 0, 0.026, 0, 0.152, 0.014);
  b.tube(color, 0, 0.041, 0, 0.154, 0.018);
  for (const k of hands) {
    b.tube(ink, k * 0.149, 0.104, -0.004, 0.074, 0.036, 0.074, [0, 0, PI / 2]);
    b.tube(silver, k * 0.17, 0.104, -0.004, 0.065, 0.016, 0.059, [0, 0, PI / 2]);
  }
  // A crew helmet is serviced, not mass-produced: the quiet colour blocks
  // identify a job at a glance without turning the suit into a toy decal.
  const [service, side] = {
    vale: [0x2d6677, -1],
    sen: [0xa2753a, 1],
    voss: [0x7a4245, -1],
    dock: [0x397174, 1],
  }[role] ?? [steel, 1];
  b.block(service, side * 0.112, 0.206, 0.149, 0.031, 0.022, 0.008, 0.003, [0, 0, -0.16 * side]);
  b.block(iron, side * 0.129, 0.183, 0.151, 0.009, 0.052, 0.011, 0.002, [0, 0, -0.16 * side]);
  if (role === 'voss') b.rod(iron, [-0.171, 0.102, -0.034], [-0.197, 0.184, -0.058], 0.006, 0.004);
  if (role === 'sen') b.tube(brass, 0.108, 0.053, 0.139, 0.014, 0.037, 0.011, [0.18, 0, 0]);
  armor(stage, b, 'head', color, accent, head.position);
  // The opening wraps back towards the ears. The tinted coating reflects
  // the window as a curved strip which slides as the wearer turns.
  const visor = (w, h) => new T.SphereGeometry(1, 40, 22, PI * (0.5 - w), PI * w * 2, 0.57 + h, 1.87 - 2 * h);
  b.add(visor(0.384, 0), ink, 0, 0.12, 0.021, null, 0.164, 0.154, 0.186);
  const glass = new T.MeshStandardMaterial({
    color: 0x030a13,
    roughness: 0.27,
    metalness: 0.12,
    envMap: stage.probe,
    envMapIntensity: 0.34,
  });
  glass.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 visorPoint;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvisorPoint=position;');
    shader.fragmentShader = ('varying vec3 visorPoint;\n' + shader.fragmentShader).replace(
      '#include <output_fragment>',
      `
      vec3 eye=normalize(vViewPosition);
      vec3 d=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float edge=pow(1.-clamp(dot(normal,eye),0.,1.),3.);
      float view=abs(d.y-.056-.16*d.x);
      float strip=1.-smoothstep(.014,.04,view);
      float panes=smoothstep(.1,.19,abs(cos(7.*atan(d.x,d.z))));
      float pier=1.-smoothstep(.022,.071,abs(d.y+.13+.18*d.x));
      float mullions=.34+.66*smoothstep(.18,.74,abs(sin(9.*atan(d.x,d.z))));
      vec2 grit=vec2(visorPoint.x*71.+visorPoint.z*19.,visorPoint.y*97.-visorPoint.x*23.);
      float salt=step(.986,fract(sin(dot(floor(grit),vec2(12.9898,78.233)))*43758.5453));
      float dash=(1.-smoothstep(.018,.045,abs(visorPoint.y+.19)))*step(.48,fract(visorPoint.x*12.));
      outgoingLight+=mix(vec3(.003,.014,.025),vec3(.09,.038,.011),edge);
      outgoingLight+=vec3(.075,.15,.22)*panes*(strip+.08*exp(-view*8.));
      outgoingLight+=vec3(.11,.055,.018)*pier*mullions;
      outgoingLight+=vec3(.006,.052,.071)*dash;
      outgoingLight*=1.-salt*(.05+.11*edge);
      #include <output_fragment>`,
    );
  };
  const face = mount(head, new T.Mesh(visor(0.362, 0.07), glass), 0, 0.121, 0.022);
  face.scale.set(0.166, 0.156, 0.187);
  b.build(head);
  return head;
}

function arm(stage, torso, side, color, cloth, light) {
  const accent = Math.abs(light);
  const shoulder = group(torso, 0.238 * side, 0.479, 0.008),
    forearm = group(shoulder, 0, -0.313, 0);
  const upper = parts(stage),
    sleeve = parts(stage);
  upper.loft(cloth, [
    [-0.322, 0.059, 0.062],
    [-0.282, 0.071, 0.076],
    [-0.26, 0.077, 0.079],
    [-0.231, 0.07, 0.071],
    [-0.196, 0.076, 0.079],
    [-0.11, 0.077, 0.081],
    [0.012, 0.08, 0.088],
    [0.056, 0.058, 0.065],
    [0.067, 0.01, 0.021],
  ]);
  armor(stage, upper, 'arm', color, accent, shoulder.position);
  upper.tube(cream, 0, -0.112, 0, 0.084, 0.029, 0.085);
  upper.block(iron, 0.081, -0.161, 0, 0.023, 0.104, 0.097, 0.009);
  upper.block(color, 0.096, -0.157, 0, 0.009, 0.082, 0.077, 0.002);
  upper.block(light, 0.101, -0.167, 0, 0.004, 0.006, 0.06);
  upper.dome(ink, 0, -0.306, 0, 0.077, 0.074, 0.074);
  for (let j = 0; j < 3; j++) upper.tube(iron, 0, -0.243 - 0.021 * j, 0, 0.075, 0.009);
  // Reflect the rigid upper arm only. Its elbow and wrist have their own pivots.
  upper.build(shoulder).scale.x = side;
  sleeve.loft(cloth, [
    [-0.256, 0.046, 0.053],
    [-0.217, 0.064, 0.063],
    [-0.181, 0.067, 0.067],
    [-0.136, 0.061, 0.068],
    [-0.11, 0.069, 0.073],
    [-0.045, 0.071, 0.077],
    [-0.012, 0.068, 0.072],
  ]);
  sleeve.block(color, 0.043 * side, -0.101, 0.023, 0.079, 0.132, 0.094, 0.026, [0.07, 0, -0.062 * side]);
  sleeve.tube(iron, 0, -0.22, 0, 0.063, 0.059, 0.067);
  sleeve.tube(cream, 0, -0.214, 0, 0.067, 0.019);
  for (let i = 0; i < 3; i++)
    sleeve.block(i === 1 ? light : steel, 0.084 * side, -0.069 - i * 0.023, 0.035, 0.006, 0.008, 0.046);
  sleeve.build(forearm);
  const hand = mount(forearm, gauntlet(stage), 0, -0.261, 0);
  hand.rotation.z = PI;
  hand.scale.x = side;
  return { shoulder, forearm, hand };
}

export function suit(stage, role) {
  const root = new T.Group(),
    trunk = group(root, 0, 0.965, 0),
    b = parts(stage),
    pants = parts(stage);
  const [color, cloth, light, name] = uniforms[role];
  const accent = Math.abs(light);
  // Irregular bellows leave room at the waist, knees and ankles. Boots stay
  // planted while the upper body moves about its hip pivots.
  for (const side of hands) {
    const x = 0.128 * side;
    pants.loft(cloth, [
      [0.104, 0.069, 0.086, 0, x * 1.25],
      [0.192, 0.08, 0.084, 0, x * 1.26],
      [0.245, 0.074, 0.078, 0, x * 1.24],
      [0.276, 0.084, 0.085, 0, x * 1.22],
      [0.38, 0.091, 0.096, 0, x * 1.19],
      [0.466, 0.079, 0.09, 0.018, x * 1.15],
      [0.513, 0.083, 0.092, 0.017, x * 1.14],
      [0.549, 0.09, 0.097, 0.015, x * 1.11],
      [0.627, 0.094, 0.102, 0.01, x],
      [0.727, 0.102, 0.11, 0, x],
      [0.842, 0.109, 0.122, -0.008, x],
      [0.911, 0.113, 0.116, -0.014, x * 0.92],
      [0.99, 0.116, 0.112, -0.002, x * 0.88],
    ]);
    pants.block(ink, x * 1.25, 0.046, 0.044, 0.18, 0.087, 0.29, 0.023);
    pants.block(steel, x * 1.25, 0.099, 0.056, 0.178, 0.11, 0.248, 0.042);
    pants.tube(iron, x * 1.25, 0.158, 0, 0.096, 0.063, 0.087);
    pants.tube(cream, x * 1.25, 0.198, 0, 0.087, 0.013);
    pants.block(iron, x * 1.12, 0.506, 0.097, 0.153, 0.159, 0.063, 0.028);
    pants.block(steel, x * 1.12, 0.509, 0.128, 0.129, 0.112, 0.024, 0.012);
    pants.block(iron, x * 1.66, 0.725, 0.021, 0.067, 0.183, 0.166, 0.021);
    pants.block(color, x * 1.85, 0.73, 0.023, 0.023, 0.158, 0.146, 0.01);
    for (let i = 0; i < 4; i++) pants.tube(iron, x * 1.16, 0.407 + i * 0.018, 0.014, 0.088, 0.009);
  }
  pants.dome(cloth, 0, 0.931, -0.008, 0.224, 0.164, 0.136);
  pants.build(root);
  b.loft(
    cloth,
    [
      [-0.026, 0.194, 0.126],
      [0.014, 0.207, 0.137],
      [0.089, 0.188, 0.122],
      [0.116, 0.17, 0.121],
      [0.181, 0.182, 0.133],
      [0.263, 0.181, 0.136],
      [0.36, 0.213, 0.149],
      [0.447, 0.229, 0.144],
      [0.478, 0.228, 0.14],
      [0.527, 0.181, 0.119],
      [0.547, 0.14, 0.108],
    ],
    36,
    0.14,
  );
  for (const side of hands) {
    b.block(iron, side * 0.136, 0.38, 0.097, 0.054, 0.312, 0.071, 0.011, [0, 0.36 * side, 0.16 * side]);
    b.block(silver, side * 0.145, 0.424, 0.12, 0.033, 0.089, 0.043, 0.008, [0, 0.34 * side, 0.16 * side]);
    b.block(iron, side * 0.167, 0.092, 0.103, 0.091, 0.129, 0.082, 0.011, [0, 0.45 * side, 0]);
    b.block(steel, side * 0.169, 0.11, 0.138, 0.068, 0.032, 0.016, 0.005, [0, 0.45 * side, 0]);
    b.hose(
      ink,
      [
        [side * 0.101, 0.268, 0.163],
        [side * 0.158, 0.21, 0.119],
        [side * 0.201, 0.142, 0.011],
        [side * 0.181, 0.184, -0.132],
      ],
      0.018,
    );
    b.hose(
      brass,
      [
        [side * 0.101, 0.253, 0.153],
        [side * 0.153, 0.19, 0.121],
        [side * 0.19, 0.131, 0.017],
        [side * 0.19, 0.135, -0.166],
      ],
      0.009,
    );
    b.block(steel, side * 0.135, 0.343, -0.184, 0.11, 0.41, 0.14, 0.032);
    b.tube(iron, side * 0.131, 0.37, -0.243, 0.063, 0.354);
    b.tube(silver, side * 0.131, 0.432, -0.243, 0.065, 0.041);
    b.tube(color, side * 0.131, 0.262, -0.243, 0.065, 0.089);
  }
  b.block(iron, 0, 0.089, 0, 0.401, 0.082, 0.278, 0.022);
  b.block(silver, 0, 0.083, 0.137, 0.102, 0.067, 0.031, 0.009);
  b.block(color, 0, 0.08, 0.157, 0.061, 0.04, 0.012);
  b.block(iron, 0, 0.337, 0.137, 0.251, 0.209, 0.074, 0.025);
  b.block(color, 0, 0.331, 0.172, 0.226, 0.177, 0.027, 0.012);
  b.block(ink, 0, 0.326, 0.19, 0.186, 0.075, 0.014, 0.006);
  b.block(steel, 0, 0.352, -0.202, 0.215, 0.457, 0.184, 0.041);
  b.block(color, 0, 0.338, -0.29, 0.17, 0.326, 0.055, 0.019);
  for (let i = 0; i < 7; i++) {
    b.block(i < 5 ? accent : steel, -0.069 + i * 0.022, 0.332, 0.199, 0.013, 0.031, 0.004);
    b.block(iron, 0, 0.209 + 0.018 * i, -0.323, 0.125, 0.009, 0.013);
  }
  b.block(light, 0, 0.459, -0.322, 0.129, 0.014, 0.009);
  b.tube(ink, -0.151, 0.606, -0.21, 0.007, 0.27);
  b.tube(light, -0.151, 0.742, -0.21, 0.009, 0.016);
  b.build(trunk);
  label(trunk, name, 0, 0.391, 0.19, 0.17, 0.033, '#f2efda', 82);
  const head = helmet(stage, trunk, role, color, light);
  const arms = hands.map((k) => arm(stage, trunk, k, color, cloth, light));
  root.arms = arms;
  const phase = { vale: 0, sen: 1.9, voss: 3.8, dock: 5.2 }[role] ?? 0;
  root.act = (t, turn = 0, nod = 0, reach = 0, lean = 0) => {
    const breath = sin(t * 0.81 + phase), settle = sin(t * 0.43 + phase);
    trunk.rotation.set(lean + 0.009 * breath, turn * 0.15 + 0.012 * settle, 0.008 * cos(t * 0.67 + phase));
    trunk.position.y = 0.965 + 0.0048 * breath;
    head.rotation.set(nod + 0.026 * sin(t * 0.67 + phase), turn * 0.79 + 0.034 * sin(t * 0.71 + phase), -0.028 * turn);
    arms.forEach(({ shoulder, forearm, hand }, i) => {
      const k = hands[i],
        r = i === 0 ? reach : 0;
      shoulder.rotation.set(-0.17 - 0.51 * r + 0.018 * breath, k * (0.058 + 0.014 * settle), k * (0.118 + 0.088 * r));
      forearm.rotation.set(-0.22 - 1.65 * r - 0.014 * breath, -k * (0.11 + 0.43 * r), 0.04 * k);
      hand.rotation.y = -k * (0.98 - 0.46 * r);
    });
  };
  finishCrew(stage, root, trunk, role, color, light, head);
  root.gripPoint = mount(arms[0].hand, new T.Object3D(), 0, 0.089, -0.026);
  root.act(0);
  return root;
}

// Seen from the pier, fishing at first light. The hood, cuffs and soles
// have their own silhouette against the bright water.
export function mina(stage) {
  const root = new T.Group(),
    b = parts(stage),
    // Mina is a child in a working harbour, not a toy mascot. Her storm
    // shell uses the same graphite, ceramic and signal language as the crew.
    coat = 0x263743,
    trim = 0x2a8f9f,
    warn = 0xc55b35;
  for (const k of hands) {
    const x = k * 0.103;
    b.tube(iron, x, 0.294, 0, 0.054, 0.185, 0.063);
    b.tube(steel, x, 0.13, 0, 0.064, 0.203, 0.071);
    b.tube(iron, x, 0.216, 0, 0.081, 0.032, 0.08);
    b.block(ink, x, 0.054, -0.049, 0.143, 0.106, 0.219, 0.031);
    b.block(ink, x, 0.016, -0.05, 0.149, 0.026, 0.234, 0.009);
    b.block(cream, x, 0.107, 0.072, 0.11, 0.015, 0.021, 0.004);
    b.block(warn, x, 0.224, 0.069, 0.073, 0.014, 0.006);
  }
  b.build(root);
  const upper = group(root, 0, 0.405),
    jacket = parts(stage);
  jacket.loft(
    coat,
    [
      [-0.075, 0.177, 0.141],
      [-0.063, 0.186, 0.148],
      [0.083, 0.164, 0.132],
      [0.146, 0.157, 0.126],
      [0.197, 0.164, 0.119],
      [0.303, 0.16, 0.11],
      [0.377, 0.15, 0.103],
      [0.415, 0.102, 0.094],
      [0.43, 0.084, 0.083],
    ],
    28,
    0.11,
  );
  jacket.loft(trim, [
    [-0.049, 0.211, 0.165],
    [-0.021, 0.205, 0.164],
  ]);
  jacket.loft(cream, [
    [0.224, 0.184, 0.132],
    [0.26, 0.183, 0.129],
  ]);
  for (const k of hands) {
    jacket.rod(coat, [k * 0.131, 0.331, 0], [k * 0.169, 0.163, -0.019], 0.061, 0.056);
    jacket.dome(steel, k * 0.169, 0.173, -0.024, 0.058, 0.061, 0.063);
    jacket.rod(iron, [k * 0.174, 0.174, -0.028], [k * 0.155, 0.158, -0.198], 0.058, 0.044);
    jacket.rod(warn, [k * 0.158, 0.158, -0.182], [k * 0.155, 0.158, -0.211], 0.041);
    jacket.dome(ink, k * 0.149, 0.173, -0.222, 0.032, 0.043, 0.044);
  }
  // Physical chest panels make the coat read as tailored survival equipment
  // even in the broad final-pier shot.
  jacket.block(iron, 0, 0.233, 0.13, 0.186, 0.209, 0.019, 0.009);
  jacket.block(trim, 0, 0.271, 0.145, 0.142, 0.016, 0.007, 0.002);
  jacket.block(ink, 0, 0.178, 0.15, 0.119, 0.052, 0.008, 0.003);
  jacket.block(cyan, -0.053, 0.177, 0.158, 0.014, 0.011, 0.004);
  jacket.block(cyan, 0.053, 0.177, 0.158, 0.014, 0.011, 0.004);
  jacket.build(upper);
  const head = group(upper, 0, 0.371),
    hood = group(head),
    hoodCloth = parts(stage);
  hoodCloth.loft(
    coat,
    [
      [-0.061, 0.146, 0.13, 0.008],
      [-0.029, 0.158, 0.141, 0.024],
      [0.036, 0.138, 0.127, 0.026],
      [0.102, 0.135, 0.146, 0.008],
      [0.226, 0.126, 0.143, -0.01],
      [0.299, 0.109, 0.128, -0.013],
      [0.353, 0.061, 0.071, -0.016],
      [0.364, 0.021, 0.024],
      [0.366, 0.001, 0.001],
      [0.366, 0.001, 0.001],
    ],
    34,
    0.08,
  );
  hoodCloth.hose(
    warn,
    [
      [0, -0.027, 0.183],
      [0, 0.083, 0.173],
      [0, 0.187, 0.161],
      [0, 0.311, 0.113],
      [0, 0.365, -0.021],
    ],
    0.0038,
  );
  hoodCloth.build(hood);
  const helmet = parts(stage);
  // Hard liner, smoked faceplate and a rain-shedding spine: the hood now
  // conceals real harbour safety gear instead of reading as a round toy head.
  helmet.dome(iron, 0, 0.187, -0.004, 0.126, 0.144, 0.128);
  helmet.dome(ink, 0, 0.171, 0.118, 0.104, 0.073, 0.012);
  helmet.block(steel, 0, 0.198, 0.132, 0.151, 0.021, 0.012, 0.004);
  helmet.block(cyan, 0, 0.198, 0.142, 0.071, 0.008, 0.004);
  helmet.block(trim, 0, 0.319, -0.094, 0.025, 0.079, 0.12, 0.007);
  helmet.block(cream, 0, 0.34, -0.107, 0.012, 0.041, 0.02, 0.004);
  for (const k of hands) {
    helmet.block(steel, k * 0.135, 0.198, -0.005, 0.034, 0.088, 0.074, 0.011);
    helmet.block(warn, k * 0.148, 0.205, 0.015, 0.006, 0.031, 0.044, 0.002);
    helmet.hose(ink, [
      [k * 0.12, 0.119, -0.041],
      [k * 0.169, 0.095, -0.085],
      [k * 0.162, 0.033, -0.125],
    ], 0.005);
  }
  helmet.build(head);
  const pack = parts(stage);
  pack.block(iron, 0, 0.193, -0.15, 0.127, 0.212, 0.061, 0.015);
  pack.block(steel, 0, 0.204, -0.187, 0.092, 0.164, 0.019, 0.007);
  pack.block(ink, 0, 0.205, -0.201, 0.069, 0.092, 0.008, 0.003);
  for (const k of hands) {
    pack.tube(iron, k * 0.092, 0.23, -0.169, 0.036, 0.164, 0.034);
    pack.block(cyan, k * 0.091, 0.228, -0.209, 0.011, 0.047, 0.004);
    pack.hose(brass, [
      [k * 0.089, 0.133, -0.194],
      [k * 0.126, 0.101, -0.211],
      [k * 0.133, 0.051, -0.18],
    ], 0.004);
  }
  pack.build(upper);
  root.gripPoint = mount(upper, new T.Object3D(), 0.16, 0.173, -0.234);
  root.watch = (t) => {
    upper.rotation.set(-0.061 + 0.036 * cos(t * 0.79), 0.149 * sin(t * 0.713), -0.029 * cos(t * 1.11));
    head.rotation.set(-0.06 + 0.092 * sin(t * 0.71), 0.19 * cos(t * 0.61), 0.031 * sin(t * 0.73));
    hood.rotation.set(0.015 * cos(t * 1.33), 0.018 * sin(t * 1.04), 0);
  };
  return root;
}

// The two fishing lines attach to animated wrists at one end and to the
// actual floating buoys at the other, even during the last little tug.
export function fishingRod(stage, sign) {
  const root = new T.Group(),
    b = parts(stage);
  const tip = [sign * 0.132, 0.449, -1.617];
  b.hose(sign > 0 ? red : indigo, [[0, 0, 0], [sign * 0.041, 0.27, -0.67], tip], 0.008);
  b.rod(ink, [0, -0.05, 0.097], [0.004, 0.046, -0.11], 0.017, 0.013);
  b.rod(brass, [0, 0.036, -0.088], [0.004, 0.047, -0.117], 0.018, 0.013);
  b.tube(iron, 0.006, -0.021, -0.091, 0.047, 0.038, 0.044, [0, 0, PI / 2]);
  b.tube(brass, 0.006, -0.021, -0.091, 0.029, 0.046, 0.026, [0, 0, PI / 2]);
  b.build(root);
  const end = new T.Vector3(...tip);
  const target = new T.Vector3();
  const line = mount(
    root,
    new T.Mesh(new T.CylinderGeometry(0.0013, 0.0013, 1, 5), new T.MeshBasicMaterial({ color: 0xbbc3b3 })),
  );
  const up = new T.Vector3(0, 1, 0);
  root.cast = (person, buoy, t) => {
    person.gripPoint.getWorldPosition(root.position);
    root.rotation.x = 0.041 * sin(1.1 * t + sign);
    target.set(0, 0.181, 0);
    buoy.localToWorld(target);
    root.worldToLocal(target);
    line.position.lerpVectors(end, target, 0.5);
    target.sub(end);
    line.scale.y = target.length();
    line.quaternion.setFromUnitVectors(up, target.normalize());
  };
  return root;
}
