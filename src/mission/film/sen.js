import { loadModel } from '../../field/cargo.js';
import { group, parts, ink, steel, iron, brass, hands, smooth } from './workshop.js';
import { senMask } from './sen-mask.js';
import { senPerformance } from './sen-performance.js';
import { foundry } from './armor.js';
import { acting, performance } from './motion.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;

// "IRONVEX // The Bronze Colossus" by 6 (@Atahan3D), CC BY 4.0.
// forge-sen.py owns the bind pose, segmentation and attribution in the GLB.
export function loadSen(mission) {
  if (mission !== undefined && ![9, 10, 12, 13, 16, 17, 19, 23, 24].includes(mission)) return null;
  return loadModel(new URL('./assets/sen.glb', import.meta.url).href).then(({ scene }) => scene);
}

// The imported glove and vambrace share one welded surface. Curl the
// distal links into the palm and fold the thumb over them in bind space.
// The original knuckles and UVs stay attached during every phase of the hit.
function fist(mesh) {
  const geo = mesh.geometry.clone();
  const { position, normal } = geo.attributes;
  const closed = position.clone(), normals = normal.clone();
  const p = new T.Vector3(), n = new T.Vector3();
  const hinge = new T.Vector3(-0.099, -0.445, 0);
  const axis = new T.Vector3(0, 0, 1);
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    if (p.y > -0.36) continue;
    const curl = smooth(0.427, 0.475, -p.y) * smooth(-0.152, -0.069, p.x);
    const thumb = smooth(0.361, 0.412, -p.y) * (1 - smooth(0.426, 0.467, -p.y))
      * smooth(-0.112, -0.051, p.x) * smooth(0.096, 0.144, p.z);
    p.sub(hinge).applyAxisAngle(axis, 0.91 * curl).add(hinge);
    p.y -= 0.025 * thumb;
    p.z -= 0.029 * thumb;
    n.fromBufferAttribute(normal, i).applyAxisAngle(axis, 0.91 * curl);
    closed.setXYZ(i, p.x, p.y, p.z);
    normals.setXYZ(i, n.x, n.y, n.z);
  }
  geo.morphAttributes = { position: [closed], normal: [normals] };
  mesh.geometry = geo;
  mesh.updateMorphTargets();
}

function strikeConsole(actor, t) {
  const { shoulder, forearm, sleeve } = actor.arms[0];
  const contact = smooth(1.606, 40 / 24, t) - smooth(2.13, 2.63, t);
  if (!contact) return;
  // The locked wrist transmits the stop into the shoulder. Let the elbow
  // flex while the knuckle follows the moving key, then lift clear.
  const rebound = smooth(1.67, 1.81, t) - smooth(1.81, 2.03, t);
  shoulder.position.y += 0.056 * rebound - 0.024 * contact;
  shoulder.rotation.x -= 0.132 * rebound;
  const counter = actor.arms[1].shoulder;
  const recoil = smooth(1.708, 1.86, t) - smooth(1.86, 2.11, t);
  counter.position.y += 0.048 * recoil - 0.019 * contact;
  counter.rotation.z += 0.072 * recoil;
  const panel = actor.parent?.getObjectByName('Bay Six witness console');
  if (!panel) return;
  panel.updateWorldMatrix(true, true);
  sleeve.updateWorldMatrix(true, false);
  const target = panel.keyFace();
  target.y += 0.136 * smooth(1.98, 2.39, t);
  const point = new T.Vector3(-0.041, -0.448, 0.023);
  const wrist = shoulder.worldToLocal(sleeve.localToWorld(point.clone())).sub(forearm.position);
  const goal = shoulder.worldToLocal(target.clone()).sub(forearm.position);
  const delta = new T.Quaternion().setFromUnitVectors(wrist.normalize(), goal.normalize());
  const rotation = delta.multiply(forearm.quaternion);
  forearm.quaternion.slerp(rotation, contact);
  sleeve.updateWorldMatrix(true, false);
  const trunk = shoulder.parent;
  const remaining = trunk.worldToLocal(target).sub(trunk.worldToLocal(sleeve.localToWorld(point)));
  shoulder.position.addScaledVector(remaining, contact);
}

export function commander(stage, source) {
  const root = new T.Group();
  const skin = foundry(source.getObjectByName('Heart').material, stage);
  const shell = (name, parent) => {
    const mesh = source.getObjectByName(name).clone();
    mesh.material = skin;
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const lower = shell('Chassis', root);
  const trunk = group(root, 0, 1.082, 0);
  shell('Heart', trunk).position.set(0, -0.019, 0);
  const head = group(trunk, 0, 0.45, 0.002);
  head.name = 'sen / cranial gimbal';
  const crown = shell('Crown', head);
  crown.position.set(0, 0.018, 0);
  const mask = senMask(crown, stage);
  root.speak = mask.speak;
  const stageMetal = { skin: stage.enamel ?? stage.skin };
  const neck = parts(stageMetal);
  neck.tube(ink, 0, 0.432, -0.006, 0.075, 0.121, 0.064, null, 48);
  for (let i = 0; i < 7; i++)
    neck.rim(i === 4 ? brass : iron, 0, 0.398 + i * 0.012, -0.006, 0.073 - i * 0.001, 0.006, [PI / 2, 0, 0]);
  neck.tube(iron, 0, 0.005, 0, 0.139, 0.068, 0.153, null, 48);
  for (const k of hands) {
    for (let i = 0; i < 4; i++) {
      const z = -0.09 + i * 0.033;
      neck.hose(
        i === 3 ? steel : ink,
        [
          [k * 0.054, 0.48, z],
          [k * 0.096, 0.496, z - 0.015],
          [k * 0.139, 0.417, z - 0.03],
          [k * 0.181, 0.405, z - 0.044],
        ],
        0.008,
      );
    }
  }
  // The shock isolator, breathing lines and transmitter travel with the
  // collar. The optic and receiver are on the moving side of the bearing.
  const helm = parts(stageMetal);
  for (const k of hands) {
    for (let i = 0; i < 4; i++) {
      const x = 0.034 + 0.014 * i;
      const top = [k * x, 0.478, 0.034 - i * 0.016];
      const base = [k * (x + 0.02), 0.348, 0.128 - 0.016 * i];
      neck.rod(iron, base, top, 0.01, 0.008, 18);
      neck.rod(i === 1 ? brass : steel, base, [k * x, 0.424, 0.074 - i * 0.016], 0.012, 0.011, 20);
      neck.hose(
        i === 0 ? brass : ink,
        [
          [k * (x + 0.014), 0.484, 0.024 - i * 0.016],
          [k * (x + 0.03), 0.434, 0.066 - i * 0.016],
          [k * (x + 0.058), 0.395, 0.107 - i * 0.016],
          [k * (x + 0.06), 0.369, 0.129 - i * 0.016],
        ],
        0.004,
      );
    }
    const axis = [0, 0, PI / 2];
    // The cast port bearing protrudes farther than the starboard bearing.
    const offset = k < 0 ? -0.017 : 0.003;
    helm.tube(iron, k * 0.108 + offset, 0.098, 0, 0.041, 0.014, 0.041, axis, 48);
    helm.rim(steel, k * 0.117 + offset, 0.098, 0, 0.034, 0.0034, [0, PI / 2, 0]);
    helm.tube(ink, k * 0.117 + offset, 0.098, 0, 0.028, 0.007, 0.028, axis, 32);
    helm.rim(brass, k * 0.122 + offset, 0.098, 0, 0.019, 0.0015, [0, PI / 2, 0]);
    for (let i = 0; i < 10; i++) {
      const a = (i * PI) / 5;
      helm.rod(
        i === 0 ? 0xffc463 : steel,
        [k * 0.118 + offset, 0.098 + 0.025 * sin(a), 0.025 * cos(a)],
        [k * 0.122 + offset, 0.098 + 0.025 * sin(a), 0.025 * cos(a)],
        0.002,
        0.0019,
        8,
      );
    }
    for (let i = 0; i < 3; i++) {
      helm.hose(
        i === 1 ? 0x684332 : iron,
        [
          [k * 0.111, 0.095, -0.035],
          [k * (0.111 + 0.004 * i), 0.058, -0.061],
          [k * 0.09, 0.025, -0.101],
          [k * 0.06, -0.018, -0.093],
        ],
        0.004 - i * 0.00045,
      );
    }
  }
  const aerial = group(head, 0.092, 0.084, -0.071);
  const receiver = parts(stageMetal);
  receiver.rod(iron, [0, 0, 0], [0.017, 0.12, -0.045], 0.01, 0.006, 24);
  receiver.rod(steel, [0.017, 0.12, -0.045], [0.021, 0.165, -0.06], 0.0035, 0.0018, 16);
  receiver.build(aerial);
  helm.build(head);
  neck.build(trunk);
  root.arms = hands.map((k) => {
    const side = k < 0 ? 'Port' : 'Starboard';
    const shoulder = group(trunk, k * 0.283, 0.343, -0.054);
    shell(side + 'Arm', shoulder).position.set(-k * 0.011, 0, 0);
    const joint = parts(stageMetal);
    joint.dome(iron, 0, 0, 0, 0.099, 0.098, 0.112);
    joint.dome(ink, k * 0.091, -0.221, -0.007, 0.074, 0.07, 0.074);
    joint.tube(iron, k * 0.101, -0.22, -0.01, 0.057, 0.13, 0.057, [0, 0, PI / 2], 48);
    for (const [r, c] of [
      [0.052, brass],
      [0.042, ink],
      [0.034, steel],
      [0.018, iron],
    ]) {
      const offset = k * (0.165 + 0.18 * (0.052 - r));
      joint.tube(c, offset, -0.22, -0.01, r, 0.009, r, [0, 0, PI / 2], 48);
    }
    joint.rim(iron, k * 0.165, -0.22, -0.01, 0.056, 0.005, [0, PI / 2, 0]);
    joint.build(shoulder);
    const forearm = group(shoulder, k * 0.091, -0.226, -0.011);
    const sleeve = shell(side + 'Bracer', forearm);
    sleeve.position.set(0, 0.015, 0);
    // The thumb and index finger already close around the central
    // slot in the casting. Bind the signal pin in that slot.
    const hand = group(forearm, k * 0.091, -0.398, 0.117);
    return { shoulder, forearm, hand, sleeve };
  });
  root.gripPoint = root.arms[0].hand;
  root.act = (t, turn = 0, nod = 0, reach = 0, lean = 0, cue = '') => {
    const motion = performance(t, 'sen', cue);
    const action = senPerformance(t, cue) ?? acting(t, 'sen', cue);
    head.position.y = 0.45 - 0.024 * action.brace;
    head.position.z = 0.002 + 0.037 * action.brace;
    aerial.rotation.set(-action.brace * 0.17, 0, -action.lag * 0.48);
    const pressure = sin(t * 1.2 + 1.7),
      yaw = sin(0.76 * t + motion.accent * 9.1);
    const bodyTurn = turn * motion.body;
    const headTurn = turn * motion.head;
    const bodyLean = motion.active ? lean * (0.48 + motion.body * 0.55) : lean;
    const counterTurn = motion.active ? bodyTurn : 0;
    trunk.rotation.set(
      action.lean + bodyLean * 0.88 + 0.012 * pressure + motion.transfer * 0.007 * motion.weight,
      -action.shift * 0.7 + bodyTurn * 0.21 + 0.016 * yaw,
      action.shift * 0.73 - 0.026 * bodyLean + 0.008 * pressure + motion.accent * 0.18,
    );
    trunk.position.y = 1.082 + 0.004 * pressure - (motion.active ? Math.abs(reach) * 0.007 * motion.body : 0);
    lower.rotation.y = -0.026 * bodyTurn + motion.transfer * 0.008 * motion.weight;
    head.rotation.set(
      action.pitch - 0.48 * action.lean + 0.012 + nod * 0.85 * motion.head + 0.015 * cos(0.93 * t),
      action.gaze + action.shift * 0.48 + headTurn * 0.78 + 0.024 * yaw,
      action.cant - action.lag * 0.15 - action.shift * 0.61 - 0.023 * headTurn + 0.009 * pressure - motion.accent * 0.22,
      cue === 'h24i' ? 'YXZ' : 'XYZ',
    );
    if (cue === 'h24i') {
      // Mina is below his shoulder and slightly behind him. Rotate the
      // collar into the turn so the answering nod is in her plane.
      const towardChild = smooth(0.52, 1.25, t);
      trunk.rotation.y += 0.23 * towardChild;
      trunk.rotation.z -= 0.14 * towardChild;
      head.rotation.y += 0.085 * towardChild;
      head.rotation.x -= 0.035 * towardChild;
      head.rotation.z -= 0.12 * towardChild;
    }
    mask.look(t, cue, action, turn, nod);
    const strike = cue === 'b-pods';
    const sleeve = root.arms[0].sleeve;
    if (strike && !sleeve.morphTargetInfluences) fist(sleeve);
    if (sleeve.morphTargetInfluences)
      sleeve.morphTargetInfluences[0] = strike ? smooth(1.01, 1.47, t) - smooth(2.13, 2.48, t) : 0;
    root.arms.forEach(({ shoulder, forearm }, i) => {
      const k = hands[i],
        primary = i === 0,
        r = primary ? reach * motion.hand + action.arm : reach * motion.support + action.free + 0.22 * action.brace;
      shoulder.position.x = k * 0.283;
      shoulder.position.y = 0.343 + (primary ? action.arm : action.free) * 0.06;
      shoulder.position.z = -0.054 + k * action.shift * 0.14;
      // The signal arm drives the existing grip point, so cards and cores
      // remain attached to the hand. The free arm counters the chest turn.
      shoulder.rotation.set(
        -0.05 - 0.49 * r + 0.018 * pressure + (primary ? -motion.transfer : motion.transfer) * 0.02,
        k * (0.047 + action.shift * 0.39 + motion.accent * 0.2),
        k * (0.012 + 0.086 * r + counterTurn * 0.028),
      );
      forearm.rotation.set(
        -0.13 - 1.57 * r + 0.019 * yaw + (primary ? -motion.accent : motion.accent) * 0.24,
        -k * (0.12 + 0.34 * r + counterTurn * 0.045),
        k * (0.063 + motion.transfer * 0.011),
      );
    });
    if (strike) strikeConsole(root, t);
  };
  root.act(0);
  return root;
}
