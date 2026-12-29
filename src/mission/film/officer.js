// The command cast uses the licensed R-325 chassis instead of the old
// rounded procedural envoy. Keep its own skeleton per officer: reusing the
// source skeleton lets one actor's pose pull every other actor's skin.
import { smooth, parts, ink, iron, steel, silver, brass, cyan, gold, signal } from './workshop.js';
import { crest } from './serein-crown.js';
import { face } from './officer-face.js';
import { materialize } from './armor.js';
import { bayContact } from './beats.js';
import { acting, performance } from './motion.js';

const T = globalThis.THREE;
const { sin } = Math;

const profile = {
  dock: { body: 0x668fa4, edge: 0x38bcff, phase: 0.47, wear: 0.57 },
  vale: { eyes: 'combine', body: 0xc36540, edge: 0xff1702, phase: 1.71, wear: 0.69 },
  voss: { eyes: 'serein', body: 0x8b7da9, edge: 0xff9913, phase: 3.27, wear: 0.48 },
  ana: { eyes: 'witness', body: 0xd8edf1, edge: 0x05c9ff, phase: 2.24, wear: 0.76 },
};

// The command cast shares the R-325 anatomy, while the silhouette carries
// the story role. The source bones retain their importer scale after the
// chassis root is normalized. Cancel that *actual bone* scale, not the root
// scale, so these close-up additions stay in metre-sized stage space.
function kitParent(bone) {
  const root = new T.Group();
  root.name = `officer-kit-${bone.name}`;
  const scale = bone.getWorldScale(new T.Vector3());
  root.scale.set(1 / scale.x, 1 / scale.y, 1 / scale.z);
  bone.add(root);
  return root;
}

function glow(color, intensity) {
  return new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    metalness: 0.18,
    roughness: 0.27,
    side: T.DoubleSide,
  });
}

function identity(stage, role, spine, crown) {
  const hard = { ...stage, skin: stage.enamel ?? stage.skin };
  let mantle;
  const torso = kitParent(spine);
  const pulseParts = [];
  const lights = [];
  const addPulse = (parent, x, y, z, radius, color, scale = 1) => {
    const mesh = new T.Mesh(new T.CircleGeometry(radius, 20), glow(color, 0.18));
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(scale);
    parent.add(mesh);
    pulseParts.push(mesh);
    return mesh;
  };
  const beacon = (parent, x, y, z, color, distance) => {
    const light = new T.PointLight(color, 0.07, distance, 2);
    light.position.set(x, y, z);
    parent.add(light);
    lights.push(light);
  };
  // One exterior face only. The imported robot rig flips its tiny local
  // Z-axis at the head; mirroring an entire helmet made two masks float
  // around every close-up. The low-profile details below preserve the scan.
  // R-325's facial shell projects only about eleven centimetres from the
  // head gimbal. Keep all accents inside that envelope: an offset of .23
  // reads as a mask floating in front of a profile camera.
  const surface = role === 'ana' ? 0.154 : 0.118;
  if (role === 'vale') {
    const brow = parts(hard);
    // The short receiver pair stays visible above Vale’s command slit on the profile cut.
    brow.block(ink, 0, 0.017, surface + 0.002, 0.102, 0.016, 0.009, 0.003);
    brow.block(signal, 0, 0.018, surface + 0.008, 0.061, 0.004, 0.004, 0.001);
    brow.block(brass, -0.083, 0.07, surface - 0.021, 0.017, 0.05, 0.013, 0.003, [0.1, 0, -0.2]);
    for (const s of [-1, 1]) {
      brow.rod(iron, [s * 0.098, 0.017, -0.027], [s * 0.119, 0.144, -0.066], 0.024, 0.008);
      brow.rod(brass, [s * 0.119, 0.144, -0.066], [s * 0.122, 0.181, -0.079], 0.006, 0.0016);
      brow.rod(signal, [s * 0.11, 0.113, -0.053], [s * 0.113, 0.122, -0.056], 0.011);
    }
    brow.build(crown);
    addPulse(crown, 0, 0.018, surface + 0.012, 0.006, 0xf04435);
    beacon(crown, 0, 0.018, surface + 0.015, 0xf04435, 0.14);
  } else if (role === 'ana') {
    const witness = parts(hard);
    // Ana's identifier is an intact three-lens recovery key. It reads on a
    // tight frame without replacing the rescued chassis' own face plates.
    witness.block(iron, 0, 0.074, surface - 0.007, 0.089, 0.015, 0.007, 0.003);
    // The split ceramic breathing manifold follows the cheek and ear
    // pivots, leaving the original lens and brow exposed in profile.
    for (const s of [-1, 1]) {
      const across = [0, Math.PI / 2, 0];
      const x = 0.108 * s;
      witness.tube(ink, x, 0.035, -0.014, 0.067, 0.033, 0.064, [0, 0, Math.PI / 2], 48);
      witness.rim(silver, x * 1.16, 0.035, -0.014, 0.055, 0.009, across);
      witness.rim(cyan, x * 1.26, 0.035, -0.014, 0.038, 0.002, across);
      witness.tube(steel, x * 1.21, 0.035, -0.014, 0.028, 0.015, 0.026, [0, 0, Math.PI / 2], 36);
      witness.hose(
        iron,
        [
          [x, 0.053, 0.024],
          [x, 0.025, 0.081],
          [0.075 * s, -0.041, 0.108],
          [0.033 * s, -0.066, 0.113],
        ],
        0.012,
      );
      witness.hose(
        silver,
        [
          [x, 0.065, 0.021],
          [x, 0.033, 0.081],
          [0.08 * s, -0.031, 0.11],
          [0.033 * s, -0.057, 0.114],
        ],
        0.005,
      );
      for (let i = 0; i < 4; i++)
        witness.rod(steel, [x, 0.022 + i * 0.012, -0.059], [x * 1.15, 0.025 + i * 0.012, -0.064], 0.004);
    }
    // The scanned face curves back 11 mm at the side lenses. Seat each
    // ferrule along its own surface normal so it stays attached in profile.
    for (const side of [-1, 0, 1]) {
      const x = 0.031 * side, y = side ? 0.026 : 0.039;
      const z = side ? 0.152 : 0.163, r = side ? 0.004 : 0.006;
      const yaw = side * 0.49;
      witness.rod(ink, [x - 0.005 * side, y, z - 0.009], [x, y, z], r + 0.004, r + 0.002, 24);
      witness.rim(steel, x, y, z, r + 0.001, 0.001, [0, yaw, 0], Math.PI * 2, 24);
      addPulse(crown, x, y, z + 0.0004, r, 0x279bc8).rotation.y = yaw;
    }
    witness.build(crown);
    beacon(crown, 0, 0.033, surface + 0.015, 0x279bc8, 0.16);
    const key = parts(hard);
    key.rim(steel, 0, 0.073, surface - 0.006, 0.014, 0.0022, undefined, Math.PI * 2, 16);
    key.build(torso);
    addPulse(torso, 0, 0.073, surface + 0.005, 0.006, 0x279bc8);
    beacon(torso, 0, 0.073, surface + 0.008, 0x279bc8, 0.17);
  } else if (role === 'voss') {
    mantle = crest(hard, crown);
    addPulse(crown, 0, 0.1, 0.17, 0.0036, 0xff7a29);
    beacon(crown, 0, 0.09, 0.18, 0xd85424, 0.092);
  }
  const pulse = (strength = 0) => {
    const beat = Math.max(0, strength);
    for (const mesh of pulseParts) {
      mesh.material.emissiveIntensity = 0.08 + beat * 0.72;
      mesh.scale.setScalar(1 + beat * 0.16);
    }
    for (const light of lights) light.intensity = 0.02 + beat * 0.42;
  };
  return { pulse, mantle };
}

export function copySkin(source) {
  const pairs = new Map();
  const duplicate = source.clone(true);
  const link = (original, copy) => {
    pairs.set(original, copy);
    original.children.forEach((child, index) => link(child, copy.children[index]));
  };
  link(source, duplicate);
  for (const [original, copy] of pairs) {
    if (!copy.isSkinnedMesh) continue;
    const bones = original.skeleton.bones.map((bone) => pairs.get(bone));
    copy.bind(
      new T.Skeleton(
        bones,
        original.skeleton.boneInverses.map((inverse) => inverse.clone()),
      ),
      original.bindMatrix.clone(),
    );
    copy.bindMode = original.bindMode;
  }
  return duplicate;
}

function bone(skin, name) {
  const found = skin.getObjectByName(name);
  if (!found) throw new Error(`R-325 rig is missing ${name}`);
  return found;
}

function normalize(skin, head) {
  const bounds = new T.Box3();
  const point = new T.Vector3();
  skin.updateMatrixWorld(true);
  bounds.setFromObject(skin);
  head.getWorldPosition(point);
  const headHeight = Math.max(0.001, point.y - bounds.min.y);
  // R-325's uploaded centimetre rig is almost three metres tall. Set a
  // command silhouette while retaining all of its real geometry.
  skin.scale.setScalar(1.64 / headHeight);
  skin.updateMatrixWorld(true);
  bounds.setFromObject(skin);
  skin.position.y -= bounds.min.y;
  skin.updateMatrixWorld(true);
  head.getWorldPosition(point);
  // The asset's glTF basis already faces +Z, the dialogue camera axis.
  skin.position.z += 0.035 - point.z;
}

// The imported hand is a rigid wrist. These are the existing disconnected
// R-325 right index plates, pins and UV seams in warden.glb. Bind each whole
// piece to a hinge, preserving every source triangle, normal and texture.
const indexPlates = {
  Object_15: [[0, 541, 592], [0, 4213, 4353]],
  Object_11: [[1, 4710, 4715], [1, 5175, 5202]],
  Object_17: [[1, 198, 253], [1, 1260, 1363], [2, 268, 285], [2, 1445, 1492]],
  Object_7: [[2, 557, 603], [2, 3356, 3490]],
};

// Keep the actor's remapped joint indices private. A close-up can call for
// both the face and the hand on the same mesh, in either order.
function privateIndices(mesh) {
  const source = mesh.geometry;
  const indices = source.attributes.skinIndex.clone();
  mesh.geometry = new T.BufferGeometry();
  mesh.geometry.setIndex(source.index);
  for (const [name, attribute] of Object.entries(source.attributes))
    mesh.geometry.setAttribute(name, name === 'skinIndex' ? indices : attribute);
  return indices;
}

function articulate(skin, hand) {
  const pins = [[-0.7, 9.3, 5.1], [-2.65, 14.05, 6.2], [-5.7, 15.7, 7.1]].map((p) => new T.Vector3(...p));
  const joints = [];
  for (const [i, pin] of pins.entries()) {
    const joint = new T.Bone();
    joint.name = 'index-hinge-' + i;
    joint.position.copy(pin);
    if (i) joint.position.sub(pins[i - 1]);
    (joints[i - 1] ?? hand).add(joint);
    joints.push(joint);
  }
  skin.traverse((mesh) => {
    const plates = indexPlates[mesh.name];
    if (!mesh.isSkinnedMesh || !plates) return;
    const { bones, boneInverses } = mesh.skeleton;
    const inverse = boneInverses[bones.indexOf(hand)];
    const offsets = pins.map(({ x, y, z }) => new T.Matrix4().makeTranslation(-x, -y, -z).multiply(inverse));
    const indices = privateIndices(mesh);
    for (const [joint, start, end] of plates)
      for (let i = start; i <= end; i++) indices.setX(i, bones.length + joint);
    mesh.bind(new T.Skeleton(bones.concat(joints), boneInverses.concat(offsets)), mesh.bindMatrix);
  });
  const tip = new T.Object3D();
  tip.name = 'switch contact';
  tip.position.set(-7.8, 18.5, 8.7).sub(pins[2]);
  joints[2].add(tip);
  return { joints, tip };
}

// Solve a two-link arm in world space. A pole outside the ribs selects
// the elbow branch even when the wrist passes the shoulder centreline.
function reachWrist(upper, fore, hand, wrist, orientation, blend, pole = new T.Vector3(-1, -0.6, -0.5)) {
  const centre = upper.getWorldPosition(new T.Vector3());
  const elbow = fore.getWorldPosition(new T.Vector3());
  const a = centre.distanceTo(elbow);
  const b = elbow.distanceTo(hand.getWorldPosition(new T.Vector3()));
  const axis = wrist.clone().sub(centre);
  const length = Math.max(Math.abs(a - b) + 0.001, Math.min(axis.length(), a + b - 0.001));
  axis.normalize();
  const along = (a * a - b * b + length * length) / (2 * length);
  pole.projectOnPlane(axis).normalize();
  elbow.copy(centre).addScaledVector(axis, along).addScaledVector(pole, Math.sqrt(a * a - along * along));
  const swing = new T.Quaternion();
  const pose = [upper, fore, hand].map((joint) => joint.quaternion.clone());
  function aim(joint, child, point) {
    const local = (v) => joint.parent.worldToLocal(v).sub(joint.position).normalize();
    swing.setFromUnitVectors(local(child.getWorldPosition(new T.Vector3())), local(point));
    joint.quaternion.premultiply(swing);
  }
  aim(upper, fore, elbow);
  aim(fore, hand, wrist);
  hand.quaternion.copy(hand.parent.getWorldQuaternion(swing).invert()).multiply(orientation);
  // Blend the completed pose once. Repeatedly blending each CCD pass used
  // to keep the wrist pinned almost to the last frame, then let it pop.
  [upper, fore, hand].forEach((joint, i) => joint.quaternion.slerp(pose[i], 1 - blend));
}

export function officer(stage, role = 'dock') {
  const spec = profile[role] ?? profile.dock;
  const source = stage.dock?.warden;
  if (!source?.scene) throw new Error('R-325 officer asset is unavailable');
  const root = new T.Group();
  root.name = `officer-${role}`;
  const skin = copySkin(source.scene);
  root.add(skin);
  const head = bone(skin, 'CC_Base_Head_039');
  const spine = bone(skin, 'CC_Base_Spine02_036');
  const leftUpper = bone(skin, 'CC_Base_L_Upperarm_050');
  const leftFore = bone(skin, 'CC_Base_L_Forearm_051');
  const rightUpper = bone(skin, 'CC_Base_R_Upperarm_063');
  const rightFore = bone(skin, 'CC_Base_R_Forearm_064');
  const rightHand = bone(skin, 'CC_Base_R_Hand_068');
  const waist = bone(skin, 'CC_Base_Spine01_035');
  const collar = bone(skin, 'CC_Base_NeckTwist01_037');
  const neck = bone(skin, 'CC_Base_NeckTwist02_038');
  const rightShoulder = bone(skin, 'CC_Base_R_Clavicle_062');
  const leftShoulder = bone(skin, 'CC_Base_L_Clavicle_049');
  const leftHand = bone(skin, 'CC_Base_L_Hand_055');
  const opticGain = materialize(skin, stage, spec);
  normalize(skin, head);
  const crown = kitParent(head);
  const { pulse, mantle } = identity(stage, role, spine, crown);
  // Only the dialogue cast needs private bindings. Bare rigs and crowd
  // performances keep sharing the source geometry, like the hand above.
  let perform, expression;
  if (spec.eyes) root.speak = (open = 0, stress = 0, round = 0, frication = 0) => {
    perform ??= face(stage, skin, crown, mantle, opticGain, privateIndices, role);
    perform(expression, open, stress, round, frication);
  };

  root.tether = spine;
  if (role === 'dock') {
    // Mina follows the guardian's eyes through the crouch and recoil.
    root.sightPoint = new T.Object3D();
    root.sightPoint.position.set(0, .065, .134);
    crown.add(root.sightPoint);
  }

  // Keep the original wrist marker for props and shielding the face.
  const gripPoint = new T.Object3D();
  gripPoint.position.set(0, 0.022, 0.072);
  rightHand.add(gripPoint);
  root.gripPoint = gripPoint;
  root.touch = (target, twist, blend) => {
    if (blend <= 0) return;
    const orientation = rightHand.getWorldQuaternion(new T.Quaternion());
    orientation.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), twist));
    reachWrist(rightUpper, rightFore, rightHand, target.clone(), orientation, blend);
  };
  // Match the left dive glove in the reverse. Keep the elbow beside the
  // ribs as her fingers roll away from the pane and the shoulder relaxes.
  if (role === 'ana') root.withdraw = (lower, blend) => {
    if (blend <= 0) return;
    const wrist = new T.Vector3(0.065 + 0.076 * lower, 0.201 - 0.16 * lower, -0.099 - 0.072 * lower);
    const palm = new T.Quaternion().setFromEuler(new T.Euler(-0.12, -0.06 + 0.34 * lower, 0.72 - 1.65 * lower, 'ZYX'));
    reachWrist(leftUpper, leftFore, leftHand, wrist, palm, blend, new T.Vector3(0.48, -1, -0.15));
  };
  root.present = (wrist, lower, blend) => {
    if (blend <= 0) return;
    // Lead with the fingers along the top of the evidence. Keep the
    // elbow below the wrist so the forearm never covers the display.
    const palm = new T.Quaternion().setFromEuler(new T.Euler(0.4, 0.2, -1.65 - 0.3 * lower, 'ZYX'));
    reachWrist(leftUpper, leftFore, leftHand, wrist, palm, blend, new T.Vector3(-0.45, -1, 0));
  };
  // The left arm comes around the outside of the child. A fixed world
  // orientation lets the helmet turn under the hand as the adult ducks.
  let stance;
  root.shelter = (wrist, blend, crouch = 0, cup = false) => {
    // Capture the loaded stance once. Solve back to the original soles
    // after lowering the hips, including on a backwards scrub.
    if (!stance) {
      const legs = [['L_Thigh_04', 'L_Calf_05', 'L_Foot_06'], ['R_Thigh_019', 'R_Calf_020', 'R_Foot_022']]
        .map(names => names.map(name => bone(skin, 'CC_Base_' + name)));
      stance = { origin: skin.position.clone(), legs,
        rest: legs.flat().map(joint => [joint, joint.quaternion.clone()]) };
    }
    skin.position.copy(stance.origin);
    for (const [joint, rotation] of stance.rest) joint.quaternion.copy(rotation);
    if (crouch) {
      const pinned = stance.legs.map(([thigh, calf, foot]) => {
        const knee = calf.getWorldPosition(new T.Vector3()).sub(thigh.getWorldPosition(new T.Vector3()));
        return { knee, ankle: foot.getWorldPosition(new T.Vector3()), sole: foot.getWorldQuaternion(new T.Quaternion()) };
      });
      skin.position.addScaledVector(new T.Vector3(0.02, -0.205, -0.092), crouch);
      stance.legs.forEach(([thigh, calf, foot], i) => {
        const { knee, ankle, sole } = pinned[i];
        knee.z += 0.34 * crouch;
        knee.x += (i ? -0.07 : 0.004) * crouch;
        reachWrist(thigh, calf, foot, ankle, sole, 1, knee);
      });
    }
    if (blend <= 0) return;
    const over = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 1.36)
      .multiply(new T.Quaternion().setFromEuler(new T.Euler(1.68, -0.41, 1.28, 'YXZ')));
    over.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -0.3));
    if (cup) over.premultiply(new T.Quaternion().setFromEuler(new T.Euler(0.59, 0, -0.106, 'ZXY')));
    reachWrist(leftUpper, leftFore, leftHand, wrist.clone(), over, blend, new T.Vector3(1, -0.6, -0.5));
  };
  let finger;
  // The tip catches up to Voss's palm, then relaxes as the ship clears.
  root.signal = (bend) => {
    finger ??= articulate(skin, rightHand);
    finger.joints[0].rotation.z = -0.21 * bend;
    finger.joints[1].rotation.z = -0.38 * bend;
    finger.joints[2].rotation.z = -0.26 * bend;
  };
  let flex = 0;
  root.press = (target, twist, blend) => {
    if (blend <= 0) return;
    finger ??= articulate(skin, rightHand);
    const { joints, tip } = finger;
    joints[0].rotation.z = (-0.32 + 0.46 * flex) * blend;
    joints[1].rotation.z = (-0.28 + 0.39 * flex) * blend;
    joints[2].rotation.z = (-0.18 + 0.24 * flex) * blend;
    // Local +Y runs along the imported palm. Roll the thumb toward the
    // inclined switch bank so the remaining knuckles clear its collars.
    const orientation = new T.Quaternion().setFromEuler(new T.Euler(0, 0.35, -twist * 0.53, 'YXZ'));
    orientation.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2));
    orientation.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 0.53));
    const pad = rightHand.worldToLocal(tip.getWorldPosition(new T.Vector3()));
    pad.multiply(rightHand.getWorldScale(new T.Vector3())).applyQuaternion(orientation);
    reachWrist(rightUpper, rightFore, rightHand, target.clone().sub(pad), orientation, blend);
  };
  root.pulse = pulse;

  // The source clip walks off its mark. Anchor the legs in the loaded
  // stance and key the upper body from the absolute shot clock so a
  // repeat render, freeze or scrub cannot accumulate joint rotations.
  const pose = [
    waist, spine, collar, neck, head, rightShoulder, rightUpper, rightFore, rightHand, leftShoulder, leftUpper, leftFore, leftHand,
  ].map((joint) => [joint, joint.quaternion.clone()]);
  root.act = (time, turn = 0, nod = 0, reach = 0, lean = 0, cue = '') => {
    const motion = performance(time, role, cue);
    if (finger) for (const joint of finger.joints) joint.rotation.z = 0;
    const action = acting(time, role, cue);
    expression = { time, cue, action };
    if (perform) root.speak();
    else {
      opticGain.value = action.focus;
      opticGain.sight.value.set(action.aim, action.elevation, action.shut);
    }
    const consoleReach = role === 'vale' && (cue === 'b-decide' || cue === 'b-verify');
    const dt = time - (cue === 'b-decide' ? bayContact.cancel : bayContact.verify);
    flex = smooth(-0.27, 0, dt) - smooth(0.28, 0.72, dt);
    const breath = sin(time * 1.12 + spec.phase);
    const bodyTurn = turn * motion.body;
    const headTurn = turn * motion.head;
    // Ease into a bent elbow beside the desk. Returning to the original
    // extended arm would sweep the knuckles back through the switch bank.
    const withdraw = consoleReach ? smooth(0.58, 1.32, dt) : 0;
    const rightReach = reach * motion.hand * (1 - withdraw) + action.arm;
    const leftReach = reach * motion.support + action.free;
    const leanResponse = motion.active ? 0.37 + motion.body * 0.38 : 1;
    const counterTurn = motion.active ? bodyTurn : 0;
    for (const [bone, neutral] of pose) bone.quaternion.copy(neutral);
    // Transfer weight through the lower spine, leaving both boots planted.
    waist.rotateZ(action.shift * 0.7);
    waist.rotateX(action.lean * 0.62);
    spine.rotateX(action.lean * 0.38 + lean * leanResponse + breath * 0.012 + motion.transfer * 0.006 * motion.weight);
    spine.rotateY(-action.shift * 0.64 + bodyTurn * 0.17 + sin(time * 0.63 + spec.phase) * 0.012);
    spine.rotateZ(motion.accent * 0.42 - (motion.active ? reach * 0.018 * motion.body : 0));
    // Counter-rotate the collar as the body arrives under the new eyeline.
    collar.rotateY(action.shift * 0.46 + action.gaze * 0.24);
    collar.rotateX(action.pitch * 0.23 - action.lean * 0.36);
    neck.rotateZ(action.cant * 0.44 - action.shift * 0.46);
    neck.rotateY(action.gaze * 0.15);
    neck.rotateX(action.pitch * 0.15);
    head.rotateX(action.pitch * 0.62 + nod * 0.68 * motion.head + breath * 0.018);
    head.rotateY(action.gaze * 0.61 + headTurn * 0.79 + sin(time * 1.27 + spec.phase) * 0.022);
    head.rotateZ(-action.lag * 0.18 + action.cant * 0.56 - 0.041 * headTurn - motion.accent * 0.33);
    rightShoulder.rotateX(-action.shift * 0.62 + action.arm * 0.34);
    rightShoulder.rotateZ(-action.lean * 0.47 + action.arm * 0.18);
    leftShoulder.rotateX(action.brace * 0.21 + action.shift * 0.45 + action.free * 0.32);
    leftShoulder.rotateZ(-action.brace * 0.15 + action.lean * 0.68 - action.free * 0.15);
    rightHand.rotateY(-action.arm * 0.58);
    leftHand.rotateZ(-action.free * 0.56);
    rightUpper.rotateX(0.09 + rightReach * 0.26 - motion.transfer * 0.014);
    rightUpper.rotateZ(0.23 - rightReach * 0.11 + counterTurn * 0.027);
    rightFore.rotateX(0.14 + rightReach * 0.63 + action.arm * 0.64 + motion.accent * 0.18);
    leftUpper.rotateZ(-0.24 - leftReach * 0.19 - counterTurn * 0.034);
    leftUpper.rotateX(0.09 + breath * 0.012 + leftReach * 0.13);
    leftFore.rotateX(0.16 + action.brace * 0.34 + breath * 0.009 + leftReach * 0.24 + action.free * 1.22);
  };
  root.act(0);
  return root;
}
