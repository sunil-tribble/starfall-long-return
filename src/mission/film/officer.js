// The command cast uses the licensed R-325 chassis instead of the old
// rounded procedural envoy. Keep its own skeleton per officer: reusing the
// source skeleton lets one actor's pose pull every other actor's skin.
const T = globalThis.THREE;
const { sin } = Math;

const profile = {
  dock: { body: 0xb5d3dd, edge: 0x38bcff, phase: 0.47, wear: 0.57 },
  vale: { body: 0xffceb4, edge: 0xff3c0a, phase: 1.71, wear: 0.69 },
  voss: { body: 0xc2c0d8, edge: 0xff9913, phase: 3.27, wear: 0.48 },
};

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
    copy.bind(new T.Skeleton(bones, original.skeleton.boneInverses.map((inverse) => inverse.clone())), original.bindMatrix.clone());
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
      if (material.emissiveMap) {
        material.emissive.setHex(spec.edge);
        material.emissiveIntensity = 46;
        // Mask the painted red optics independently from the dark gunmetal.
        // The source emissive map also carries tiny status lamps.
        material.onBeforeCompile = (shader) => {
          shader.uniforms.opticTint = { value: material.emissive };
          shader.fragmentShader = 'uniform vec3 opticTint;\n' + shader.fragmentShader.replace(
            '#include <map_fragment>',
            `#include <map_fragment>
             float glass = smoothstep(.018, .135, diffuseColor.r - max(diffuseColor.b, diffuseColor.g)*1.61);
             diffuseColor.rgb = mix(diffuseColor.rgb, opticTint * .65, glass);
             totalEmissiveRadiance += opticTint * glass * 1.91;`,
          );
        };
      }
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

  root.tether = spine;

  // Contact effects attach to the actual hand bone. Its offset points past
  // the knuckles, clear of the face even when it acknowledges a cue.
  const gripPoint = new T.Object3D();
  gripPoint.position.set(0, 0.022, 0.072);
  rightHand.add(gripPoint);
  root.gripPoint = gripPoint;

  // The source clip walks off its mark. Anchor the legs in the loaded
  // stance and key the upper body from the absolute shot clock so a
  // repeat render, freeze or scrub cannot accumulate joint rotations.
  const pose = [spine, head, rightUpper, rightFore, leftUpper, leftFore].map((bone) => [bone, bone.quaternion.clone()]);
  root.act = (time, turn = 0, nod = 0, reach = 0, lean = 0) => {
    const breath = sin(time * 1.12 + spec.phase);
    for (const [bone, neutral] of pose) bone.quaternion.copy(neutral);
    spine.rotateX(lean * 0.64 + breath * 0.012);
    spine.rotateY(turn * 0.17 + sin(time * 0.63 + spec.phase) * 0.012);
    head.rotateX(nod * 0.68 + breath * 0.018);
    head.rotateY(turn * 0.79 + sin(time * 1.27 + spec.phase) * 0.022);
    head.rotateZ(-0.041 * turn);
    rightUpper.rotateX(0.09 + reach * 0.26);
    rightUpper.rotateZ(0.23 - reach * 0.11);
    rightFore.rotateX(0.14 + reach * 0.63);
    leftUpper.rotateZ(-0.24);
    leftUpper.rotateX(0.09 + breath * 0.012);
    leftFore.rotateX(0.16 + breath * 0.009);
  };
  root.act(0);
  return root;
}
