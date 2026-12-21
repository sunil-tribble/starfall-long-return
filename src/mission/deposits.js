import { harborModel } from '../armada/models.js';
import { constructionScale, modelKind, modelSlot } from '../armada/catalog.js';
import { height } from '../field/terrain.js';
import { particles } from '../field/particles.js';
import { DT, STATS } from './state.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const tau = PI * 2;
const ore = 0x43deff,
  gas = 0x9dff43,
  weld = 0xffad47;
const frac = (n) => n - Math.floor(n);

function deposit(field, node, clock) {
  const { parts, detail, unit } = harborModel(field, node.type, clock);
  const [base, active] = parts;
  const y = height(node.x, node.z);
  base.position.set(node.x, y, node.z);
  active.position.copy(base.position);
  field.scene.add(base, active);
  return { active, y, detail, faction: unit.faction };
}

function blueprint(field, clock, side) {
  const ghosts = new Map();
  const tint = { value: new T.Color() };
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock, tint },
    vertexShader: `
      varying vec3 N;
      varying float h;
      void main(){
        h=position.y;
        N=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float clock;
      varying vec3 N;
      varying float h;
      void main(){
        float rim=1.-abs(normalize(N).z);
        float scan=pow(.5+.5*sin(h*22.-clock*4.),8.);
        gl_FragColor=vec4(tint*(.6+.48*rim)+.26*scan,.28+.34*rim+.15*scan);
      }`,
  });
  return (preview, hot) => {
    for (const ghost of ghosts.values()) ghost.visible = false;
    if (!preview) return;
    const { x, z, kind, valid } = preview;
    if (!ghosts.has(kind)) {
      const group = new T.Group();
      group.rotation.y = kind === 6 ? 0 : (3 * PI) / 4;
      for (const geometry of field.detail[modelSlot(modelKind({ kind }), side)](64))
        group.add(new T.Mesh(geometry, material));
      field.scene.add(group);
      ghosts.set(kind, group);
    }
    const ghost = ghosts.get(kind);
    ghost.visible = true;
    ghost.position.set(x, height(x, z) + 0.032, z);
    // Keep the red preview visible even inside an existing hull.
    material.depthTest = valid;
    const color = valid ? 0x3affcb : 0xff3847;
    tint.value.setHex(color);
    const r = STATS[kind].radius;
    hot.project(x, z, 2.7 * r, 2.7 * r, color, 0.4, 7);
    for (let i = 0; i < 48; i++) {
      if (i % 12 === 11) continue;
      const a = (i * tau) / 48,
        b = a + tau / 48;
      const dx = x + r * cos(a),
        dz = z + r * sin(a),
        bx = x + r * cos(b),
        bz = z + r * sin(b);
      hot.line(dx, height(dx, dz) + 0.075, dz, bx, height(bx, bz) + 0.075, bz, 0.111, color, 0.92, 8);
    }
  };
}

function work(hot, unit, target, time, phase, hands, faction) {
  const { x, z, id } = unit;
  const repair = phase === 'repair',
    build = phase === 'build';
  const dx = x - target.x,
    dz = z - target.z;
  const dir = Math.atan2(dz, dx);
  const a = dir + 0.22 * sin(time * 4 + id);
  const r = repair ? target.span * 0.21 : build ? STATS[target.kind].radius * 0.82 : 0.67;
  const tx = target.x + cos(a) * r,
    tz = target.z + sin(a) * r;
  const color = repair ? 0x43ffbf : build ? weld : target.type === 'gas' ? gas : ore;
  const scan = sin(time * 5 + id);
  const ty = repair
    ? target.base + target.high * (0.51 + 0.15 * scan)
    : height(target.x, target.z) + 0.55 + 0.12 * scan;
  for (let i = 0; i < hands.length; i++) {
    const hand = hands[i];
    const flow = frac(time * 1.72 + id * 0.13 + 0.5 * i);
    const pos = build || repair ? flow : 1 - flow;
    if (faction === 1) {
      // A pulse returns to the tender along a flexible siphon.
      const curve = 0.23 + 0.084 * sin(time * 4 + id + i * PI);
      let px = hand.x,
        py = hand.y,
        pz = hand.z;
      for (let j = 1; j <= 6; j++) {
        const u = j / 6;
        const nx = hand.x + u * (tx - hand.x);
        const ny = hand.y + u * (ty - hand.y) + curve * sin(PI * u);
        const nz = hand.z + u * (tz - hand.z);
        hot.line(px, py, pz, nx, ny, nz, 0.056, 0xff673b, 0.58, 8);
        px = nx;
        py = ny;
        pz = nz;
      }
      hot.write(
        hand.x + (tx - hand.x) * pos,
        hand.y + (ty - hand.y) * pos + curve * sin(pos * PI),
        hand.z + (tz - hand.z) * pos,
        0.24,
        0.24,
        color,
        0.94 * sin(pos * PI),
      );
      continue;
    }
    hot.line(hand.x, hand.y, hand.z, tx, ty, tz, 0.053, color, 0.79, 8);
    hot.write(hand.x, hand.y, hand.z, 0.14, 0.14, color, 0.9);
    hot.write(
      hand.x + (tx - hand.x) * pos,
      hand.y + (ty - hand.y) * pos,
      hand.z + (tz - hand.z) * pos,
      0.17,
      0.17,
      color,
      0.93 * sin(flow * PI),
    );
  }
  hot.write(tx, ty, tz, 0.69, 0.69, color, 0.83);
  if (faction === 1) return;
  if (faction === 2) {
    // Three orbiting edges focus the extraction beam at the point of contact.
    for (let i = 0; i < 3; i++) {
      const a = time * 2 + (i * tau) / 3,
        b = a + tau / 3;
      hot.line(
        tx + 0.21 * cos(a),
        ty + 0.21 * sin(a),
        tz,
        tx + 0.21 * cos(b),
        ty + 0.21 * sin(b),
        tz,
        0.035,
        0xffd192,
        0.8,
        8,
      );
    }
    return;
  }
  for (let i = 0; i < 7; i++) {
    const age = frac(time * 2.1 + i / 7 + id * 0.42);
    const b = i * 2.4;
    const px = tx + 0.29 * age * cos(b),
      pz = tz + 0.29 * age * sin(b);
    const py = ty + 0.79 * age - 1.09 * age * age;
    hot.line(
      px,
      py,
      pz,
      px + 0.021 * cos(b),
      py + 0.05 - 0.143 * age,
      pz + 0.021 * sin(b),
      0.042,
      color,
      1 - age,
      9,
    );
  }
}

function animateSite(node, site, t, { hot, marks, smoke }) {
  const { x, z, id, type, remaining, max } = node;
  const { active, y } = site;
  marks.project(x, z, 3.55, 3.55, 0x060918, 0.95, 7);
  const isGas = type === 'gas';
  active.visible = remaining > 0;
  active.scale.y = 0.37 + 0.63 * Math.sqrt(remaining / max);
  if (!remaining) return;
  const glow = isGas ? gas : ore;
  const pulse = 0.78 + 0.22 * sin(t * 2 + id);
  hot.project(x, z, 3.7, 3.7, glow, 0.53 * pulse, 7);
  if (isGas) {
    hot.write(x, y + 0.72, z, 1.61, 1.61, glow, 0.92 * pulse);
    if (site.faction !== 2)
      for (let i = 0; i < 8; i++) {
        const age = frac(t * 0.63 + i / 8 + id * 0.17);
        const size = site.faction === 1 ? 0.21 + age * 0.38 : 0.48 + age * 0.98;
        smoke.write(
          x + 0.39 * age * age + 0.106 * sin(i + age * 5),
          y + 0.73 + age * 1.25,
          z + 0.097 * cos(i + age * 4),
          size,
          1.15 * size,
          0x91eb4e,
          0.56 * (1 - age),
          1,
          i,
          age,
          i + age,
        );
      }
  }
  for (let i = 0; i < 12; i++) {
    const age = frac(t * 0.53 + i / 12 + id * 0.17),
      a = i * 2.4 + age;
    if (site.faction === 2) {
      // Draw resource light into the Fold along three converging paths.
      const theta = ((i % 3) * tau) / 3 + t * 0.58 + age;
      const r = (1.12 - age) * (isGas ? 0.67 : 0.85);
      const h = y + 0.34 + age * 1.52;
      hot.line(
        x + r * cos(theta),
        h,
        z + r * sin(theta),
        x + (r - 0.04) * cos(theta + 0.08),
        h + 0.16,
        z + (r - 0.04) * sin(theta + 0.08),
        0.041,
        glow,
        0.94 * sin(age * PI),
        8,
      );
      continue;
    }
    const py = y + 0.4 + age * 1.3;
    const px = x + cos(a) * (isGas ? 0.31 : 0.76),
      pz = z + sin(a) * (isGas ? 0.31 : 0.76);
    hot.write(px, py, pz, 0.15, 0.15, glow, 0.91 * sin(age * PI));
  }
}

function scaffold(field, state, u, hot) {
  const r = STATS[u.kind].radius;
  const y = height(u.x, u.z) + 0.07;
  const worker = state.units.find((w) => w.id === u.building.builder);
  const active = worker?.order?.phase === 'build' && worker.order.target === u.id;
  const color = active ? ore : weld;
  const top = y + field.roster[modelSlot(modelKind(u), u.side)].high * constructionScale(u.building);
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      b = a + tau / 16;
    const x = u.x + r * cos(a),
      z = u.z + r * sin(a);
    hot.line(x, top, z, u.x + r * cos(b), top, u.z + r * sin(b), 0.113, color, 0.75, 8);
    if (active && i % 4 === 0) {
      const phase = a + state.time * 2.9;
      hot.write(u.x + r * cos(phase), top, u.z + r * sin(phase), 0.42, 0.42, weld, 0.99);
    }
    if (i % 2 === 0) hot.line(x, y, z, x, top, z, 0.062, color, 0.7, 8);
  }
}

export function createDeposits(field, s) {
  const { scene } = field;
  const clock = { value: 0 };
  const streams = particles(scene);
  const { hot, marks, smoke } = streams;
  const tick = { value: 0 };
  const sites = new Map(s.nodes.map((n) => [n.id, deposit(field, n, tick)]));
  for (const stream of [hot, marks, smoke]) stream.ground = height;
  smoke.sun.set(-34, 22, -14).normalize();
  const previewSite = blueprint(field, clock, s.player ?? 0);
  return (state, preview, screen) => {
    const t = state.time;
    clock.value = t;
    tick.value = t / DT;
    hot.count = marks.count = smoke.count = 0;
    for (const node of state.nodes) {
      const site = sites.get(node.id);
      site.detail(
        field.distance < 13 && (node.x - field.center.x) ** 2 + (node.z - field.center.z) ** 2 < 100,
      );
      animateSite(node, site, t, streams);
    }
    for (const u of state.units) {
      if (u.building) scaffold(field, state, u, hot);
      if (u.kind !== 0) continue;
      const worker = screen.get(u.id);
      if (!worker) continue;
      if (u.cargo) {
        const color = u.cargo.type === 'gas' ? gas : ore;
        const y = worker.base + worker.high + 0.045;
        hot.write(worker.x, y, worker.z, 0.64, 0.64, color, 0.94);
        hot.write(worker.x, y, worker.z, 0.19, 0.19, color, 1.25);
      }
      if (!worker.hands) continue;
      const order = u.order;
      if (u.repairing) {
        const target = screen.get(u.repairing);
        if (target) work(hot, u, target, t, 'repair', worker.hands);
      } else if (order?.phase === 'extract' || order?.phase === 'build') {
        const build = order.phase === 'build';
        const target = (build ? state.units : state.nodes).find((n) => n.id === order.target);
        if (build ? target?.building : target?.remaining)
          work(
            hot,
            u,
            target,
            t,
            order.phase,
            worker.hands,
            build ? undefined : sites.get(target.id).faction,
          );
      }
    }
    previewSite(preview, hot);
    hot.flush();
    marks.flush();
    smoke.flush();
  };
}
