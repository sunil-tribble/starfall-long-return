// The command cast uses the licensed R-325 chassis instead of the old
// rounded procedural envoy. Keep its own skeleton per officer: reusing the
// source skeleton lets one actor's pose pull every other actor's skin.
import { parts, ink, iron, steel, silver, brass, cyan, gold, signal } from './workshop.js';
import { performance } from './motion.js';

const T = globalThis.THREE;
const { sin } = Math;

const profile = {
  dock: { body: 0xb5d3dd, edge: 0x38bcff, phase: 0.47, wear: 0.57 },
  vale: { body: 0xffceb4, edge: 0xff1702, phase: 1.71, wear: 0.69 },
  voss: { body: 0xc2c0d8, edge: 0xff9913, phase: 3.27, wear: 0.48 },
  ana: { body: 0x8ca1ad, edge: 0x05c9ff, phase: 2.24, wear: 0.76 },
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

function identity(stage, role, head, spine) {
  const hard = { ...stage, skin: stage.enamel ?? stage.skin };
  const crown = kitParent(head);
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
    witness.rim(steel, 0, 0.055, surface, 0.043, 0.0023, undefined, Math.PI * 1.08, 18);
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
    witness.build(crown);
    for (const x of [-0.031, 0, 0.031])
      addPulse(crown, x, 0.032 + (x ? -0.006 : 0.007), surface + 0.011, x ? 0.004 : 0.006, 0x279bc8);
    beacon(crown, 0, 0.033, surface + 0.015, 0x279bc8, 0.16);
    const key = parts(hard);
    key.rim(steel, 0, 0.073, surface - 0.006, 0.014, 0.0022, undefined, Math.PI * 2, 16);
    key.build(torso);
    addPulse(torso, 0, 0.073, surface + 0.005, 0.006, 0x279bc8);
    beacon(torso, 0, 0.073, surface + 0.008, 0x279bc8, 0.17);
  } else if (role === 'voss') {
    const fluting = parts(hard);
    // Voss is Serein: warm, grown fluting curves along a machine face rather
    // than adding Combine plates. The amber code stays subordinate to Sen.
    fluting.rim(brass, 0, 0.054, surface - 0.006, 0.06, 0.0028, undefined, Math.PI * 1.2, 22);
    fluting.rim(gold, 0, 0.056, surface - 0.002, 0.042, 0.0018, undefined, Math.PI * 1.1, 18);
    fluting.rod(brass, [-0.044, 0.007, surface - 0.011], [-0.059, 0.072, surface - 0.014], 0.0024, 0.0017, 10);
    fluting.rod(brass, [0.044, 0.007, surface - 0.011], [0.059, 0.072, surface - 0.014], 0.0024, 0.0017, 10);
    fluting.build(crown);
    addPulse(crown, 0, 0.023, surface + 0.009, 0.007, 0xd98132);
    beacon(crown, 0, 0.023, surface + 0.012, 0xd98132, 0.15);
  }
  return (strength = 0) => {
    const beat = Math.max(0, strength);
    for (const mesh of pulseParts) {
      mesh.material.emissiveIntensity = 0.08 + beat * 0.72;
      mesh.scale.setScalar(1 + beat * 0.16);
    }
    for (const light of lights) light.intensity = 0.02 + beat * 0.42;
  };
}

function copySkin(source) {
  const pairs = new Map();
  const duplicate = source.clone(true);
  const link = (original, copy) => {
    pairs.set(original, copy);
    original.children.forEach((child, index) => link(child, copy.children[index]));
  };
  link(source, duplicate);
  for (const [original, copy] of pairs) {
    if (!copy.isMesh) continue;
    copy.material = Array.isArray(copy.material) ? copy.material.map((m) => m.clone()) : copy.material.clone();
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

function materialize(skin, stage, spec) {
  let index = 0;
  skin.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow = part.receiveShadow = true;
    const materials = Array.isArray(part.material) ? part.material : [part.material];
    for (const material of materials) {
      // The source maps retain their dense bolts, abrasion and panel seams.
      // This layer only changes the fleet-specific alloy response.
      material.color.setHex(spec.body).lerp(new T.Color(0x66727a), 0.08 + 0.055 * (index % 3));
      material.metalness = 0.61;
      material.roughness = spec.wear - 0.06 * (index % 4);
      material.envMap = stage.probe;
      material.envMapIntensity = 1.22;
      // The source bakes ruby into both maps. Sample its red channel as a
      // mask before applying the cast member's alloy, or blue lamps stay red.
      material.onBeforeCompile = (shader) => {
        shader.uniforms.opticTint = { value: new T.Color(spec.edge) };
        shader.uniforms.pearl = { value: spec === profile.ana ? 1 : 0 };
        shader.fragmentShader =
          'uniform vec3 opticTint; uniform float pearl;\n' +
          shader.fragmentShader
            .replace(
              '#include <map_fragment>',
              `#include <map_fragment>
           #ifdef USE_MAP
            vec3 samplePaint=sampledDiffuseColor.rgb;
            float glass = smoothstep(.011, .066, samplePaint.r - max(samplePaint.b,samplePaint.g)*1.6);
            float paint = smoothstep(.012,.104,dot(samplePaint,vec3(.24,.67,.09)));
            diffuseColor.rgb += vec3(.25,.39,.45)*paint*pearl;
            diffuseColor.rgb = mix(diffuseColor.rgb,opticTint*.55,glass);
            totalEmissiveRadiance = opticTint * glass * 1.5;
           #endif`,
            )
            .replace(
              '#include <emissivemap_fragment>',
              `
          #ifdef USE_EMISSIVEMAP
            totalEmissiveRadiance += opticTint * texture2D(emissiveMap,vUv).r * 36.;
          #endif`,
            );
      };
      index++;
      material.needsUpdate = true;
    }
  });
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
  materialize(skin, stage, spec);
  normalize(skin, head);
  const pulse = identity(stage, role, head, spine);

  root.tether = spine;

  // Contact effects attach to the actual hand bone. Its offset points past
  // the knuckles, clear of the face even when it acknowledges a cue.
  const gripPoint = new T.Object3D();
  gripPoint.position.set(0, 0.022, 0.072);
  rightHand.add(gripPoint);
  root.gripPoint = gripPoint;
  // Solve after breathing and shoulder animation. Both pivots are
  // rotated in parent space to account for the rig's scaled bone axes.
  const pivots = [rightFore, rightUpper];
  const a = new T.Vector3(), b = new T.Vector3(), swing = new T.Quaternion(), restRotation = new T.Quaternion();
  root.touch = (target, twist, blend) => {
    if (blend <= 0) return;
    rightFore.rotateY(twist);
    for (let pass = 0; pass < 12; pass++) {
      for (const joint of pivots) {
        gripPoint.getWorldPosition(a);
        joint.parent.worldToLocal(a).sub(joint.position).normalize();
        joint.parent.worldToLocal(b.copy(target)).sub(joint.position).normalize();
        swing.setFromUnitVectors(a, b).slerp(restRotation, 1 - blend);
        joint.quaternion.premultiply(swing);
      }
    }
  };
  root.pulse = pulse;

  // The source clip walks off its mark. Anchor the legs in the loaded
  // stance and key the upper body from the absolute shot clock so a
  // repeat render, freeze or scrub cannot accumulate joint rotations.
  const pose = [spine, head, rightUpper, rightFore, leftUpper, leftFore].map((bone) => [bone, bone.quaternion.clone()]);
  root.act = (time, turn = 0, nod = 0, reach = 0, lean = 0, cue = '') => {
    const motion = performance(time, role, cue);
    const breath = sin(time * 1.12 + spec.phase);
    const bodyTurn = turn * motion.body;
    const headTurn = turn * motion.head;
    const rightReach = reach * motion.hand;
    const leftReach = reach * motion.support;
    const leanResponse = motion.active ? 0.37 + motion.body * 0.38 : 1;
    const counterTurn = motion.active ? bodyTurn : 0;
    for (const [bone, neutral] of pose) bone.quaternion.copy(neutral);
    spine.rotateX(lean * leanResponse + breath * 0.012 + motion.transfer * 0.006 * motion.weight);
    spine.rotateY(bodyTurn * 0.17 + sin(time * 0.63 + spec.phase) * 0.012);
    spine.rotateZ(motion.accent * 0.42 - (motion.active ? reach * 0.018 * motion.body : 0));
    // Optics commit before the armored torso: a decision, then a weighted
    // response. The right hand itself remains untouched for external IK.
    head.rotateX(nod * 0.68 * motion.head + breath * 0.018);
    head.rotateY(headTurn * 0.79 + sin(time * 1.27 + spec.phase) * 0.022);
    head.rotateZ(-0.041 * headTurn - motion.accent * 0.33);
    rightUpper.rotateX(0.09 + rightReach * 0.26 - motion.transfer * 0.014);
    rightUpper.rotateZ(0.23 - rightReach * 0.11 + counterTurn * 0.027);
    rightFore.rotateX(0.14 + rightReach * 0.63 + motion.accent * 0.18);
    leftUpper.rotateZ(-0.24 - leftReach * 0.19 - counterTurn * 0.034);
    leftUpper.rotateX(0.09 + breath * 0.012 + leftReach * 0.13);
    leftFore.rotateX(0.16 + breath * 0.009 + leftReach * 0.24);
  };
  root.act(0);
  return root;
}
