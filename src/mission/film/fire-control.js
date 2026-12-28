// A physical selector for each battery. The amber channels stay armed after
// Vale cuts her own circuit, foreshadowing the second salvo outside.
import { parts, paint, iron, steel, silver, brass, ink, hands, smooth } from './workshop.js';
import { bayContact } from './beats.js';

const T = globalThis.THREE;
const pitch = 0.37;
const normal = new T.Vector3(0, Math.cos(pitch), Math.sin(pitch));
const active = 2;
const color = { empty: '#ffc076', people: '#70d6ff', linking: '#ffd69c', warning: '#ff5e28', contradiction: '#ff603c', cut: '#63fff4' };
const title = { empty: 'BAY  06', people: 'LIVE FEED', linking: 'LINKING', warning: 'HOLD FIRE', contradiction: 'ARMED', cut: 'SAFE' };

export function contact(time, cancel) {
  const offset = time - (cancel ? bayContact.cancel : bayContact.verify);
  return smooth(-0.1, 0, offset) - smooth(0.26, 0.46, offset);
}

function display(state, witness) {
  const tint = color[state];
  return paint(1024, 384, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0,'#132937');
    bg.addColorStop(1,'#020910');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    function line(x, y, dx, dy, c) {
      g.fillStyle = c;
      g.fillRect(x, y, dx, dy);
    }
    function type(text, x, y, size, c) {
      g.fillStyle = c;
      g.font = 'bold ' + size + 'px monospace';
      g.fillText(text, x, y);
    }
    for (let i = 0; i <= 96; ++i) line(32 + i * 10, 16, 2, i % 8 ? 6 : 15, '#7a9aad');
    type(state === 'warning' ? 'BAY  06    /    DISTRESS' : 'C  /  09    +    GUNNERY', 36, 73, 24, '#9ec4d1');
    line(36, 91, 551, 2, '#537489');
    type(title[state], 30, 196, 96, tint);
    const status = { people: 'CAM  06  /  CONNECTED', linking: 'SEN  /  CAM 06',
      warning: 'ALERT SENT TO FLEET', cut: '03   LOCAL  /  ISOLATED' }[state] ?? '03   LOCAL  /  LINKED';
    type(status, 36, 246, 28, '#c6d9e3');
    for (let i = 0; i < 6; i++) {
      const x = 36 + 93 * i;
      const c = state === 'cut' && i !== active ? color.contradiction : tint;
      type('0' + (i + 1), x, 318, 29, i === active ? '#e2fafc' : '#8aa2af');
      for (let j = 0; j < 4; j++) line(x + j * 19, 333, 16, 9, c);
    }
    g.translate(808, 193);
    // Keep the last sighting from Sen's camera (b-eye) beside the kill switch.
    if (witness && ['people', 'contradiction', 'cut'].includes(state)) {
      line(-154, -134, 308, 308, color.people);
      g.drawImage(witness, -152, -132, 304, 304);
      type('BAY 06    /    SEN', -149, -143, 23, color.people);
    } else {
      for (const r of [60, 104, 122, 151]) {
        g.beginPath();
        g.arc(0, 0, r, 0, 2 * Math.PI);
        g.strokeStyle = r === 122 ? '#74a4b9' : '#41657c';
        g.lineWidth = 2;
        g.stroke();
      }
      for (let i = 0; i < 60; i++) {
        line(-1, -135, 2, i % 5 ? 5 : 13, '#91b4c1');
        g.rotate(Math.PI / 30);
      }
      for (let i = 0; i < 6; i++) {
        const x = (i % 3 - 1) * 41, y = (i < 3 ? -1 : 1) * 27;
        line(x - 10, y - 3, 20, 6, tint);
        line(x - 3, y - 9, 6, 18, tint);
      }
    }
    for (let y = -193; y < 191; y += 4) line(-808, y, w, 1, '#020a1280');
  });
}

export function witnessConsole(stage) {
  const root = new T.Group();
  root.name = 'Bay Six witness console';
  const b = parts(stage);
  const rake = [pitch, 0, 0];
  const ring = [pitch - Math.PI / 2, 0, 0];
  b.block(ink, 0, -0.14, 0, 0.78, 0.15, 0.48, 0.05);
  b.block(iron, 0, -0.046, 0, 0.69, 0.065, 0.4, 0.028);
  b.block(steel, 0, 0.056, -0.04, 0.6, 0.094, 0.35, 0.018, rake);
  b.block(ink, 0, 0.104, -0.019, 0.55, 0.026, 0.225, 0.012, rake);
  b.block(steel, 0, 0.079, -0.19, 0.59, 0.15, 0.064, 0.012);
  b.block(ink, 0, 0.158, -0.155, 0.55, 0.045, 0.096, 0.009, rake);
  for (const side of hands) {
    const x = side * 0.292;
    b.block(iron, x, -0.018, 0.04, 0.11, 0.16, 0.36, 0.024, [0, side * 0.16, 0]);
    b.rod(steel, [side * 0.23, -0.11, 0.16], [side * 0.39, 0.105, -0.1], 0.018, 0.01, 13);
    b.hose(iron, [[side * 0.21, -0.02, 0.16], [side * 0.39, 0.075, 0.07], [side * 0.33, 0.125, -0.13]], 0.009, 14);
    b.block(steel, x, 0.116, -0.112, 0.053, 0.144, 0.233, 0.012, rake);
    b.block(ink, x, 0.181, -0.084, 0.031, 0.008, 0.125, 0.004, rake);
    for (let i = -5; i <= 5; i++)
      b.block(iron, x, 0.185 + i * 0.004, -0.082 - i * 0.0103, 0.025, 0.007, 0.005, 0.002, rake);
    for (const j of hands) {
      const y = 0.188 + j * 0.031, z = -0.084 - j * 0.08;
      b.tube(iron, x, y, z, 0.012, 0.005, 0.011, rake);
      b.tube(silver, x, y + 0.003, z + 0.001, 0.009, 0.003, 0.008, rake);
      b.tube(ink, x, y + 0.005, z + 0.002, 0.004, 0.001, 0.004, rake, 6);
    }
  }
  const keys = [];
  const lights = Object.fromEntries(Object.entries(color).map(([state, tint]) =>
    [state, new T.MeshStandardMaterial({ color: ink, emissive: tint, emissiveIntensity: 3.3 })]));
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 0.085;
    b.tube(iron, x, 0.18, -0.156, 0.039, 0.023, 0.035, rake, 48);
    b.rim(steel, x, 0.191, -0.154, 0.032, 0.003, ring);
    b.tube(ink, x, 0.192, -0.153, 0.03, 0.002, 0.03, rake, 48);
    const cap = new T.Group();
    root.add(cap);
    cap.rotation.x = pitch;
    const c = parts(stage);
    c.tube(iron, 0, -0.016, 0, 0.027, 0.025, 0.026, null, 48);
    c.tube(i === active ? silver : steel, 0, -0.005, 0, 0.024, 0.009, 0.021, null, 48);
    c.tube(ink, 0, -0.001, 0, 0.018, 0.002, 0.017, null, 48);
    for (let k = 0; k < 18; k++) {
      const angle = k * Math.PI / 9;
      c.block(brass, Math.sin(angle) * 0.026, -0.012, Math.cos(angle) * 0.026,
        0.002, 0.013, 0.002, 0.0007, [0, angle, 0]);
    }
    c.build(cap);
    const light = new T.Mesh(new T.TorusGeometry(0.022, 0.002, 8, 48), lights.empty);
    light.rotation.x = Math.PI / 2;
    light.position.y = -0.0018;
    cap.add(light);
    const bar = new T.Mesh(new T.BoxGeometry(0.016, 0.0008, 0.0035), lights.empty);
    cap.add(bar);
    keys.push({ cap, light, bar, x });
  }
  b.build(root);
  const glass = new T.MeshPhysicalMaterial({
    color: 0x081019, emissive: 0xffffff, emissiveMap: display('empty'), emissiveIntensity: 1.65,
    metalness: 0.03, roughness: 0.42, specularIntensity: 0.13, clearcoat: 0.038, clearcoatRoughness: 0.27,
    envMap: stage.probe, envMapIntensity: 0.6,
  });
  const screen = new T.Mesh(new T.PlaneGeometry(0.509, 0.191), glass);
  screen.position.set(0, 0.118, -0.013);
  screen.rotation.x = ring[0];
  root.add(screen);
  let prior = 'empty';
  root.read = (state, press) => {
    if (state !== prior) {
      glass.emissiveMap.dispose();
      glass.emissiveMap = display(state, stage.dock?.witness);
      prior = state;
    }
    keys.forEach(({ cap, light, bar, x }, i) => {
      cap.position.set(x, 0.216, -0.144);
      if (i === active) cap.position.addScaledVector(normal, -0.018 * press);
      light.material = bar.material = lights[state === 'cut' && i !== active ? 'contradiction' : state];
    });
  };
  root.keyFace = () => keys[active].cap.getWorldPosition(new T.Vector3());
  return root;
}
