import { lens } from './optics.js';
import { projections } from './projections.js';
import { finish, mineral, tissue } from './finish.js';
import { design, factions, mobile, installations, shipyard } from './catalog.js';
import { skyProbe } from '../field/armor.js';

const T = globalThis.THREE;
T.ColorManagement.legacyMode = false;
const $ = (selector) => document.querySelector(selector);
const canvas = $('#stage');
const query = new URLSearchParams(location.search);
const clean = query.has('clean');
$('main').hidden = clean;
const [family, category] = (query.get('group') ?? 'oruun-ground').split('-');
const fleetNames = factions.map((name) => name.split(' ')[0].toLowerCase());
const faction = fleetNames.includes(family) ? fleetNames.indexOf(family) : 2;
const roster = [...mobile, ...installations].map((kind) => design(kind, faction));
const sections = ['ground', 'air', 'sites'];
const section = (unit) => unit.site ? 'sites' : unit.air ? 'air' : 'ground';
const first = (id) => roster.findIndex((unit) => section(unit) === id);
const slot = Number(query.get('i'));
let selected = roster.findIndex((unit) => section(unit) === category && unit.index === slot);
if (selected < 0) selected = Math.max(0, first(category));
const siteViews = [[0.65, 0.48], [0.65, 0.45], [0.68, 0.36], [-0.53, 0.52], [0.63, 0.57], [0.67, 0.51]];
const scene = new T.Scene();
const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, faction === 0 && !clean ? 1.5 : 1), 2));
const glare = faction === 0 && renderer.capabilities.isWebGL2 ? lens(renderer) : null;
if (faction === 0) document.body.classList.add('cairn');
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.outputEncoding = T.sRGBEncoding;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = faction === 0 ? .69 : 1.05;
scene.environment = skyProbe(renderer, true);
scene.add(new T.HemisphereLight(0xfff2ef, 0xbbafca, 0.53));
function light(x, y, z, color, brightness) {
  const l = new T.DirectionalLight(color, brightness);
  l.position.set(x, y, z);
  scene.add(l);
  return l;
}
const key = light(-3, 5, 2, 0xffe4c7, 2.3);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1.4, bottom: -1, near: 0.5, far: 12 });
key.shadow.normalBias = 0.001;
key.shadow.bias = -0.0002;
light(2, 2.1, -2.8, 0xe3eeff, faction === 0 ? 3.1 : 2.36);
const bounce = [];
if (faction === 0) {
  // Preserve the silhouette from above, light the bomb racks and heat
  // exchangers on the underside when orbiting below the chassis.
  bounce.push(light(-2, -3, 1, 0xff733a, 0), light(2, -3, 1, 0xbadaff, 0));
  key.intensity = 1.78;
  light(-3, 0.18, -2, 0xff571f, 1.14);
}
light(-2, 0.9, -4, 0xe7e3ff, 0.49);
const floor = new T.Mesh(new T.PlaneGeometry(10, 10), new T.ShadowMaterial({ opacity: 0.37 }));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const blur = document.createElement('canvas');
blur.width = blur.height = 256;
const ctx = blur.getContext('2d'),
  fade = ctx.createRadialGradient(128, 128, 0, 128, 128, 127);
fade.addColorStop(0, '#000a');
fade.addColorStop(0.68, '#0003');
fade.addColorStop(1, '#0000');
ctx.fillStyle = fade;
ctx.fillRect(0, 0, 256, 256);
const shadow = new T.Mesh(
  new T.PlaneGeometry(1, 1),
  new T.MeshBasicMaterial({ map: new T.CanvasTexture(blur), transparent: true, depthWrite: false }),
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.y = 0.0005;
scene.add(shadow);
const center = new T.Vector3(),
  dir = new T.Vector3();
let yaw,
  pitch,
  scale = 1,
  panX = 0,
  panY = 0,
  subject,
  pose,
  dims,
  view,
  wire = false,
  spinning = false,
  stamp = 0;
const planes = $('#planes'),
  target = new T.Vector3();
let measuring = query.has('measure');
function mode(show) {
  measuring = show;
  planes.hidden = !show;
  $('#measure').setAttribute('aria-pressed', show);
  const url = new URL(location.href);
  if (show) url.searchParams.set('measure', '1');
  else url.searchParams.delete('measure');
  history.replaceState(null, '', url);
  if (spinning) stopSpin();
  if (show) $('main').hidden = false;
}
function draw() {
  if (!subject) return;
  if (bounce.length) {
    const underside = measuring ? 0 : T.MathUtils.smoothstep(-pitch, 0, .45);
    bounce[0].intensity = 1.26 * underside;
    bounce[1].intensity = 1.56 * underside;
  }
  if (measuring) {
    floor.visible = shadow.visible = false;
    return projections(renderer, scene, camera, target, dims, planes);
  }
  const aspect = innerWidth / innerHeight;
  const hfit = clean ? 0.91 : 0.86;
  let vfit = clean ? 0.9 : 0.65, offset = clean ? 0 : 0.04;
  // On phones the controls wrap above and below the subject. Keep even the
  // tallest Spire inside the remaining space without changing clean captures.
  if (aspect < 1 && !$('main').hidden) {
    const top = $('header').getBoundingClientRect().bottom;
    const bottom = $('footer').getBoundingClientRect().top;
    vfit = Math.min(vfit, Math.max(0.2, (bottom - top - 28) / innerHeight));
    offset = 0.5 - (top + bottom) / (2 * innerHeight);
  }
  const h = Math.max(view.height / vfit, view.width / aspect / hfit) / scale;
  const w = h * aspect;
  const x = w * panX,
    y = h * (panY - offset);
  Object.assign(camera, { left: -w / 2 + x, right: w / 2 + x, top: h / 2 + y, bottom: -h / 2 + y });
  dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  camera.position.copy(dir).multiplyScalar(4).add(center);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  floor.visible = shadow.visible = pitch >= 0 && !wire;
  renderer.render(scene, camera);
  if (!wire) glare?.();
}
function fit() {
  // Use actual projected vertices instead of a bounding cube. Long tips and
  // spectral filaments have plenty of negative space in the opposite corners.
  const a = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const b = new T.Vector3(-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch));
  const v = new T.Vector3();
  let l = Infinity,
    r = -Infinity,
    t = -Infinity,
    d = Infinity;
  subject.updateMatrixWorld(true);
  subject.traverse((m) => {
    if (!m.isMesh) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
      const x = v.dot(a),
        y = v.dot(b);
      l = Math.min(l, x);
      r = Math.max(r, x);
      t = Math.max(t, y);
      d = Math.min(d, y);
    }
  });
  const initial = new T.Box3().setFromObject(subject, true).getCenter(center);
  target.copy(initial);
  const dx = (r + l) / 2 - initial.dot(a),
    dy = (t + d) / 2 - initial.dot(b);
  center.addScaledVector(a, dx).addScaledVector(b, dy);
  view = { width: r - l, height: t - d };
}
function orient(az = pose[0], el = pose[1]) {
  yaw = az;
  pitch = el;
  scale = 1;
  panX = panY = 0;
  fit();
  draw();
}
function toggleWire(on = !wire) {
  wire = on;
  $('#mesh').setAttribute('aria-pressed', wire);
  subject.traverse((m) => {
    if (m.isMesh) m.material.wireframe = wire;
  });
  draw();
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  draw();
}
window.addEventListener('resize', resize);
resize();
async function open(index) {
  const rev = ++stamp;
  selected = (index + roster.length) % roster.length;
  const unit = roster[selected];
  const tab = section(unit);
  $('output').textContent = 'Assembling ' + unit.name + '…';
  globalThis.preview = null;
  try {
    const source = await shipyard(unit);
    if (rev !== stamp) return;
    const obj = source.build(query.get('detail') !== '0');
    if (!obj?.isObject3D) throw Error('Missing model');
    if (subject) {
      scene.remove(subject);
      subject.traverse((m) => {
        if (m.isMesh) {
          m.geometry.dispose();
          m.material.dispose();
        }
      });
    }
    const box = new T.Box3().setFromObject(obj, true);
    const size = box.getSize(new T.Vector3());
    const span = Math.max(size.x, size.y, size.z);
    if (!Number.isFinite(span) || span === 0) throw Error('Empty or invalid mesh');
    dims = size.clone().multiplyScalar(1 / span);
    subject = new T.Group();
    subject.add(obj);
    subject.scale.setScalar(1 / span);
    const c = box.getCenter(new T.Vector3());
    const landed = faction === 1 && unit.index < 3;
    const floating = !unit.site && faction === 2 && [1, 2, 4].includes(unit.index);
    const lift = unit.air ? (landed ? 0 : 0.076) : floating ? 0.045 : 0;
    subject.position.set(-c.x / span, lift - box.min.y / span, -c.z / span);
    let tris = 0;
    subject.traverse((m) => {
      if (!m.isMesh) return;
      const g = m.geometry;
      tris += (g.index?.count ?? g.attributes.position.count) / 3;
      m.castShadow = !m.material.transparent;
      m.receiveShadow = true;
      m.material.side = T.DoubleSide;
      if (m.material.transparent) m.material.depthWrite = false;
      m.material.envMapIntensity = faction === 0 ? .54 : 1.01;
      if (faction === 2) finish(m.material, mineral(m), 1 / span);
      if (faction === 1 && tissue(m)) finish(m.material, 4, 1 / span, tissue(m));
      if (faction === 0 && g.attributes.plate && m.material.roughness > 0.28) finish(m.material, 3, 1 / span);
    });
    shadow.scale.set(Math.max(0.14, dims.x) * 1.55, Math.max(0.14, dims.z) * 1.35, 1);
    shadow.material.opacity = lift ? 0.52 : 0.81;
    scene.add(subject);
    pose = source.views?.[unit.index] ?? (unit.site ? siteViews[unit.index] : [-1.09, 0.26]);
    const q = new URL(location.href);
    q.searchParams.set('group', unit.group);
    q.searchParams.set('i', unit.index);
    history.replaceState(null, '', q);
    document.title = unit.name + ' · STARFALL';
    $('h1').textContent = unit.name;
    $('#back').href = 'fleet.html?faction=' + faction + '#' + tab;
    $('#role').textContent = factions[faction] + '   /   ' + unit.role;
    $('#facts').textContent =
      tris.toLocaleString('en-US') +
      ' triangles   ·   ' +
      [dims.x, dims.y, dims.z].map((v) => Math.round(v * 100)).join(' × ') +
      '   W/H/L  ·  longest axis = 100';
    for (const id of sections) $('#' + id).setAttribute('aria-pressed', tab === id);
    mode(measuring);
    orient(
      query.has('yaw') ? Number(query.get('yaw')) : pose[0],
      query.has('pitch') ? Number(query.get('pitch')) : pose[1],
    );
    toggleWire(wire);
    $('output').textContent = '';
    globalThis.preview = {
      unit,
      tris,
      size: size.toArray(),
      dims: dims.toArray(),
      pose,
      orient,
      open,
      object: subject,
      draw,
    };
  } catch (error) {
    console.error(error);
    $('output').textContent = error.message;
    globalThis.preview = { error: error.message };
  }
}
let drag;
canvas.oncontextmenu = (e) => e.preventDefault();
canvas.onpointerdown = (e) => {
  if (measuring) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { x: e.clientX, y: e.clientY, pan: e.shiftKey || e.button === 2 };
};
canvas.onpointermove = (e) => {
  if (!drag) return;
  const x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  drag.x = e.clientX;
  drag.y = e.clientY;
  if (drag.pan) {
    panX -= x / innerWidth;
    panY += y / innerHeight;
  } else {
    yaw -= x * 0.006;
    pitch = Math.max(-1.568, Math.min(1.568, pitch + y * 0.006));
  }
  draw();
};
canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
canvas.ondblclick = () => {
  mode(false);
  orient();
};
canvas.onwheel = (e) => {
  e.preventDefault();
  if (measuring) return;
  scale = Math.min(8, Math.max(0.32, scale * Math.exp(-0.0011 * e.deltaY)));
  draw();
};
$('#export').onclick = async () => {
  if (!window.preview?.unit) return;
  const { exportGLB } = await import('./glb.js');
  const { unit, object } = window.preview;
  const blob = new Blob([exportGLB(object, unit)], { type: 'model/gltf-binary' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = unit.slug + '.glb';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
$('#measure').onclick = () => {
  mode(!measuring);
  draw();
};
$('#mesh').onclick = () => toggleWire();
for (const id of ['reset', 'front', 'side', 'top']) $('#' + id).addEventListener('click', () => mode(false));
$('#reset').onclick = () => orient();
$('#front').onclick = () => orient(0, 0);
$('#side').onclick = () => orient(-Math.PI / 2, 0);
$('#top').onclick = () => orient(0, Math.PI / 2);
$('#prev').onclick = () => open(selected - 1);
$('#next').onclick = () => open(selected + 1);
for (const id of sections) $('#' + id).onclick = () => open(first(id));
let last = 0,
  frame = 0;
function stopSpin() {
  cancelAnimationFrame(frame);
  spinning = false;
  $('#turn').setAttribute('aria-pressed', false);
}
$('#turn').onclick = () => {
  if (spinning) return stopSpin();
  if (measuring) mode(false);
  spinning = true;
  $('#turn').setAttribute('aria-pressed', true);
  last = performance.now();
  frame = requestAnimationFrame(spin);
};
function spin(now) {
  if (!spinning) return;
  yaw += Math.min(0.06, (now - last) / 1000) * 0.39;
  last = now;
  draw();
  frame = requestAnimationFrame(spin);
}
document.addEventListener('keydown', (e) => {
  const button = { ArrowLeft: 'prev', ArrowRight: 'next', w: 'mesh', r: 'reset', o: 'turn', m: 'measure' }[
    e.key
  ];
  if (button) $('#' + button).click();
  if (e.key === 'h' && !measuring) {
    $('main').hidden = !$('main').hidden;
    draw();
  }
});
open(selected);
