import { parts } from '../terrain-assembly.js';
import { loadModel } from '../cargo.js';
// Verdant Arcology keeps the tactical lanes open while giving the battlefield
// a city horizon, civic infrastructure, rain and living light at every scale.
const T = globalThis.THREE;
const TAU = Math.PI * 2;
const tmp = new T.Object3D();

function hash(n) {
  n = Math.imul(n ^ (n >>> 16), 2246822519);
  n = Math.imul(n ^ (n >>> 13), 3266489917);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
const random = (a, b = 0) => hash(Math.imul((a + 17) | 0, 1597334677) ^ Math.imul((b + 29) | 0, 3812015801));

function make(scene, geometry, material, cap, shadows = false) {
  const mesh = new T.InstancedMesh(geometry, material, cap);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.castShadow = mesh.receiveShadow = shadows;
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, cap, n: 0 };
}
function stamp(batch, x, y, z, sx, sy, sz, yaw = 0) {
  if (batch.n >= batch.cap) return;
  tmp.position.set(x, y, z);
  tmp.rotation.set(0, yaw, 0);
  tmp.scale.set(sx, sy, sz);
  tmp.updateMatrix();
  batch.mesh.setMatrixAt(batch.n++, tmp.matrix);
}
function ready(...batches) {
  for (const b of batches) {
    b.mesh.count = b.n;
    b.mesh.instanceMatrix.needsUpdate = true;
  }
}
function metal(color, roughness = 0.45, metalness = 0.78, emissive = 0, intensity = 0) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, emissive, emissiveIntensity: intensity });
}
function sign(seed) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = seed % 2 ? '#041d25' : '#1c071c';
  g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 0.16;
  for (let y = 5; y < 96; y += 6) {
    g.fillStyle = '#7beeff';
    g.fillRect(0, y, 256, 1);
  }
  g.globalAlpha = 1;
  g.font = '700 43px ui-monospace, monospace';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const alphabet = ['∆', 'N', 'O', 'V', 'A', '⊹', 'R', 'I', 'S', 'E', '↗', 'Ø'];
  let text = '';
  for (let i = 0; i < 3 + (seed % 3); i++) text += alphabet[(seed * 7 + i * 11) % alphabet.length];
  g.shadowBlur = 16;
  g.shadowColor = seed % 2 ? '#63eaff' : '#ff5fce';
  g.fillStyle = seed % 2 ? '#c0fbff' : '#ffd1ee';
  g.fillText(text, 128, 49);
  const texture = new T.CanvasTexture(c);
  texture.encoding = T.sRGBEncoding;
  texture.anisotropy = 4;
  return texture;
}
function useSites(size, mission, layout) {
  const sites = [];
  // Keep the sightline from the southern command district to the waterfall open.
  const anchors = [
    [5, 6],
    [15, 5],
    [28, 5],
    [42, 5],
    [56, 7],
    [60, 19],
    [59, 32],
    [60, 47],
    [52, 58],
    [38, 60],
    [29, 59],
    [4, 17],
  ];
  for (let i = 0; i < anchors.length; i++)
    sites.push({ x: anchors[i][0], z: anchors[i][1], seed: i + mission * 23 });
  for (const [i, p] of (layout?.blocks ?? []).entries())
    if (sites.length < 52 && !(p.x < 26 && p.z > 40)) sites.push({ ...p, seed: i + mission * 103 });
  for (let i = 0; sites.length < 51 && i < 260; i++) {
    const x = 3.5 + random(i + mission * 19, 11) * (size - 7),
      z = 3.5 + random(i + mission * 19, 31) * (size - 7);
    if (Math.hypot(x - size * 0.5, z - size * 0.5) < 21 || layout?.wet?.(x, z) || layout?.lanes?.(x, z))
      continue;
    if ((x < 26 && z > 40) || (x > 47 && z < 18) || sites.some((p) => Math.hypot(p.x - x, p.z - z) < 3.1))
      continue;
    sites.push({ x, z, seed: i + mission * 97 });
  }
  return sites;
}

function loadHero(group, mission, ground) {
  return loadModel(new URL('../../../tools/verdant/city/verdant_arcology.glb', import.meta.url).href)
    .then((gltf) => {
      const root = gltf.scene;
      root.name = 'BlenderHeroArcology';
      root.position.set(55.5, ground(55.5, 50.5), 50.5);
      root.rotation.y = -1.75;
      root.scale.setScalar(1.18 + (mission % 3) * 0.04);
      root.traverse((node) => {
        if (node.isMesh) {
          node.castShadow = node.receiveShadow = true;
          if (node.material?.emissive)
            node.material.emissiveIntensity = node.name.includes('Glow') ? 3.2 : 0.18;
        }
      });
      group.add(root);
      return root;
    });
}

export async function city(ctx) {
  const { scene, size = 64, mission = 0, height = () => 0, layout, low = false } = ctx;
  const group = new T.Group();
  group.name = 'VerdantArcology';
  group.renderOrder = -3;
  scene.add(group);
  // The command view keeps only the little, edge-safe civic layer. The dense
  // skyline lives below this node, so a director shot can be lavish without
  // becoming selectable-unit camouflage.
  const vista = new T.Group();
  vista.name = 'Arcology cinematic skyline';
  group.add(vista);
  const tactical = new T.Group();
  tactical.name = 'Arcology tactical edge details';
  group.add(tactical);
  const steel = metal(0x203946, 0.37, 0.71),
    brass = metal(0x906a32, 0.37, 0.72);
  const cyan = metal(0x23e8ec, 0.23, 0.18, 0x19dce2, 1.65),
    magenta = metal(0xff4ebd, 0.27, 0.22, 0xe73caa, 1.52),
    amber = metal(0xffb854, 0.23, 0.18, 0xff9f35, 1.53);
  const bridge = make(vista, new T.BoxGeometry(1, 1, 1), steel, low ? 26 : 52, true);
  const bridgeLights = make(vista, new T.BoxGeometry(1, 1, 1), cyan, low ? 45 : 100);
  const towers = [];
  const serviceNodes = [];
  for (let i = 0, sites = useSites(size, mission, layout); i < sites.length; i++) {
    const { x, z, seed } = sites[i],
      r = (n) => random(seed, n),
      y = height(x, z),
      scale = 0.78 + r(2) * 0.61;
    // Preserve long sightlines through the western market and the orchard.
    if ((x < 10 && z > 26) || (z > 54 && x < 34)) continue;
    const tall = (5.2 + r(3) * 14 + (i < 15 ? 4.3 : 0)) * (x < 32 && z > 19 ? 0.57 : 1);
    const yaw = Math.round(r(4) * 4) * Math.PI * 0.25;
    towers.push({ x, z, y, tall, scale, yaw });
    // These are ground-hugging service sheds rather than collision objects.
    // The tactical update projects them to screen edges before retaining them.
    for (let k = 0; k < 3; k++) {
      const a = yaw + 0.65 + (k * TAU) / 3 + r(k + 90) * 0.22,
        d = scale * (1.65 + r(k + 94) * 0.86),
        sx = x + Math.sin(a) * d,
        sz = z + Math.cos(a) * d;
      if (layout?.wet?.(sx, sz, 0.16) || layout?.lanes?.(sx, sz, 0.32)) continue;
      serviceNodes.push({
        x: sx,
        z: sz,
        y: height(sx, sz),
        w: 0.34 + r(k + 97) * 0.42,
        h: 0.22 + r(k + 101) * 0.55,
        d: 0.3 + r(k + 105) * 0.36,
        yaw: a + r(k + 109) * 0.6,
        seed: seed + k * 31,
      });
    }
  }
  // Both spans and rail lights extend into the sections they connect.
  let links = 0;
  for (const a of towers) {
    if (links >= bridge.cap) break;
    const b = towers.find((b) => b.x > a.x + 2 && Math.hypot(b.x - a.x, b.z - a.z) < 8.7);
    if (!b) continue;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      length = Math.hypot(dx, dz);
    const y = Math.min(a.y + a.tall * 0.49, b.y + b.tall * 0.49),
      yaw = Math.atan2(dx, dz);
    stamp(bridge, (a.x + b.x) * 0.5, y, (a.z + b.z) * 0.5, 0.42, 0.28, length, yaw);
    stamp(bridgeLights, (a.x + b.x) * 0.5, y + 0.15, (a.z + b.z) * 0.5, 0.27, 0.024, length, yaw);
    links++;
  }
  ready(bridge, bridgeLights);
  // A dense fabric of low utility blocks makes the tower bases feel inhabited.
  // It is rendered in battle only when projection says it lies on the frame
  // perimeter, never across the commander’s central action area.
  const serviceBase = make(tactical, new T.BoxGeometry(1, 1, 1), steel, low ? 110 : 245, true);
  // One reusable rooftop casting for the whole district. The louvres and
  // inspection cover share the projection cull and batch of the shed.
  const b = parts();
  b.box(0, 0, 0, 1, 0.91, 1, 0x395352);
  b.box(0, 0.47, 0, 0.94, 0.11, 0.93, 0x687873);
  b.box(0.17, 0.54, 0, 0.48, 0.14, 0.77, 0x192930);
  for (let i = -2; i <= 2; i++) b.box(0.17, 0.59, i * 0.147, 0.42, 0.18, 0.059, 0x728182);
  b.box(-0.261, 0.55, -0.095, 0.286, 0.13, 0.58, 0x39454b);
  b.box(-0.261, 0.62, -0.29, 0.197, 0.05, 0.075, 0xc48638);
  const casing = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.58,
    metalness: 0.45,
    envMap: ctx.env,
    envMapIntensity: 0.44,
  });
  const serviceRoof = make(tactical, b.mesh(), casing, low ? 110 : 245, true);
  const serviceGlow = make(tactical, new T.BoxGeometry(1, 1, 1), amber, low ? 90 : 210);
  const servicePipe = make(tactical, new T.CylinderGeometry(1, 1, 1, 7), brass, low ? 48 : 130, true);
  const projected = new T.Vector3();
  function paintServices(camera, battle) {
    serviceBase.n = serviceRoof.n = serviceGlow.n = servicePipe.n = 0;
    for (const s of serviceNodes) {
      let visible = true;
      if (battle) {
        if (!camera) visible = false;
        else {
          projected.set(s.x, s.y + s.h * 0.5, s.z).project(camera);
          const inFrame =
            projected.z > -1 &&
            projected.z < 1 &&
            Math.abs(projected.x) < 1.16 &&
            projected.y > -1.14 &&
            projected.y < 1.14;
          visible = inFrame && (Math.abs(projected.x) > 0.63 || projected.y > 0.58 || projected.y < -0.75);
        }
      }
      if (!visible) continue;
      stamp(serviceBase, s.x, s.y + s.h * 0.23, s.z, s.w, s.h * 0.46, s.d, s.yaw);
      stamp(serviceRoof, s.x, s.y + s.h * 0.59, s.z, s.w * 0.84, s.h * 0.27, s.d * 0.8, s.yaw + 0.08);
      if ((s.seed & 1) === 0)
        stamp(
          serviceGlow,
          s.x + Math.sin(s.yaw) * s.d * 0.51,
          s.y + s.h * 0.34,
          s.z + Math.cos(s.yaw) * s.d * 0.51,
          s.w * 0.3,
          0.035,
          0.025,
          s.yaw,
        );
      if (s.seed % 3 === 0)
        stamp(
          servicePipe,
          s.x - Math.sin(s.yaw) * s.d * 0.441,
          s.y + s.h * 0.57,
          s.z - Math.cos(s.yaw) * s.d * 0.441,
          0.04,
          s.h * 0.72,
          0.04,
          s.yaw,
        );
    }
    ready(serviceBase, serviceRoof, serviceGlow, servicePipe);
  }
  const signs = new T.Group();
  signs.name = 'ArcologyHolographicSigns';
  vista.add(signs);
  const signMats = [];
  for (let i = 0; i < Math.min(low ? 8 : 22, towers.length); i++) {
    const p = towers[(i * 7 + 4) % towers.length],
      texture = sign(i + mission * 9),
      mat = new T.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      });
    const panel = new T.Mesh(new T.PlaneGeometry(1.35, 0.48), mat),
      a = p.yaw + (i % 2 ? Math.PI * 0.5 : 0);
    panel.position.set(
      p.x + Math.sin(a) * p.scale * 1.11,
      p.y + p.tall * (0.34 + (i % 3) * 0.13),
      p.z + Math.cos(a) * p.scale * 1.11,
    );
    panel.rotation.y = a;
    signs.add(panel);
    signMats.push(mat);
  }
  const drones = make(vista, new T.OctahedronGeometry(0.09, 1), cyan, low ? 32 : 96),
    wings = make(vista, new T.BoxGeometry(1, 1, 1), magenta, low ? 32 : 96);
  const swarm = Array.from({ length: drones.cap }, (_, i) => ({
    center: towers[i % towers.length],
    radius: 1.3 + random(i, 5) * 4.6,
    speed: 0.16 + random(i, 6) * 0.34,
    phase: random(i, 7) * TAU,
  }));
  const hero = await loadHero(vista, mission, height);
  function update(t, camera, mode = 'battle') {
    const battle = mode === 'battle';
    group.visible = true;
    vista.visible = !battle;
    // Only low peripheral service fabric survives battle mode. Each instance
    // must project to a screen edge, protecting the center from occlusion.
    tactical.visible = true;
    paintServices(camera, battle);
    if (battle) return;

    signs.visible = true;
    for (let i = 0; i < signMats.length; i++) signMats[i].opacity = 0.54 + 0.19 * Math.sin(t * 1.8 + i);
    drones.n = wings.n = 0;
    for (const s of swarm) {
      const a = t * s.speed + s.phase,
        x = s.center.x + Math.cos(a) * s.radius,
        z = s.center.z + Math.sin(a * 1.19) * s.radius,
        y = s.center.y + Math.min(s.center.tall * 0.77, 4 + s.radius * 0.42) + Math.sin(a * 2.7) * 0.28;
      stamp(drones, x, y, z, 1, 1, 1, -a);
      stamp(wings, x, y, z, 0.42, 0.025, 0.06, -a);
    }
    ready(drones, wings);
  }
  return { group, vista, update, towers, hero, dispose: () => scene.remove(group) };
}
