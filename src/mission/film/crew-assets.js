import { loadModel } from '../../field/cargo.js';
const T = globalThis.THREE;

let pending;

function tune(root, probe) {
  root.traverse((node) => {
    if (!node.isMesh) return;
    node.castShadow = node.receiveShadow = true;
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (!material) continue;
      const name = material.name.toLowerCase();
      const glass = /glass|visor|lens/.test(name);
      const metal = (material.metalness ?? 0) > 0.42 || /armor|metal|steel|plate/.test(name);
      if (probe) material.envMap = probe;
      // The catalogue was authored for a bright turntable. On the harbour
      // stage, varied roughness and a restrained probe keep the imported cast
      // from reading as plastic miniatures under one broad reflection.
      material.envMapIntensity = glass ? 0.62 : metal ? 0.46 : 0.22;
      if (material.isMeshStandardMaterial) {
        material.roughness = Math.max(
          material.roughness ?? (glass ? 0.2 : 0.48),
          glass ? 0.2 : metal ? 0.34 : 0.52,
        );
        if (glass) material.metalness = Math.min(material.metalness ?? 0, 0.12);
      }
      if ('emissiveIntensity' in material) material.emissiveIntensity = Math.min(material.emissiveIntensity ?? 0, 0.48);
      material.needsUpdate = true;
    }
  });
  return root;
}

function groundRoot(root) {
  // The Blender catalogue is laid out as a turntable lineup.  Normalize each
  // named figure once so callers can place it at a real deck coordinate just
  // like a procedural actor: feet on y=0 and its body centred on x/z.
  const box = new T.Box3().setFromObject(root);
  const centre = box.getCenter(new T.Vector3());
  for (const child of root.children) {
    child.position.x -= centre.x;
    child.position.y -= box.min.y;
    child.position.z -= centre.z;
  }
  root.userData.height = box.max.y - box.min.y;
  return root;
}

export async function loadCrewAssets({ probe } = {}) {
  pending ??= Promise.all([
    loadModel(new URL('./assets/starfall-crew.glb', import.meta.url).href),
    loadModel(new URL('./assets/crew.glb', import.meta.url).href),
  ]).then(([gltf, gear]) => {
    // Bob's bind pose is in millimetres, measured from the hip joint.
    // Split once at load. Each actor bakes these into its existing skin.
    const armor = { arm: [], head: [], neck: [] };
    for (const { name, geometry } of gear.scene.children) {
      const [joint, paint] = name.split('_');
      geometry.scale(0.001, 0.001, 0.001);
      armor[joint].push({ geometry, paint });
    }
    const groups = new Map();
    for (const name of ['Vale', 'Sen', 'Voss', 'Mina']) {
      const root = new T.Group();
      root.name = 'Crew_' + name;
      const prefix = name + ' ';
      for (const child of [...gltf.scene.children])
        if (child.name.startsWith(prefix) || child.name.startsWith(name + '_')) root.add(child.clone(true));
      groundRoot(tune(root, probe));
      groups.set(name.toLowerCase(), root);
    }
    return { groups, clips: gltf.animations, armor };
  });
  return pending;
}

export function crewInstance(catalog, name, { scale = 1, shadow = true } = {}) {
  const source = catalog.groups.get(String(name).toLowerCase());
  if (!source) throw Error('Unknown authored crew member ' + name);
  const actor = new T.Group();
  actor.name = 'AuthoredCrew_' + name;
  const body = source.clone(true);
  actor.add(body);
  actor.scale.setScalar(scale);
  actor.visible = true;
  actor.traverse((node) => {
    if (node.isMesh) node.castShadow = node.receiveShadow = shadow;
  });
  const lamp = new T.PointLight(0x6ee7ff, 0.18, 1.2, 2);
  lamp.position.set(0, source.userData.height * 0.68, 0.18);
  actor.add(lamp);
  const clip = catalog.clips.find((item) =>
    item.name.toLowerCase().startsWith(String(name).toLowerCase() + '_'),
  );
  const mixer = clip ? new T.AnimationMixer(body) : null;
  const phase = [...String(name)].reduce((total, letter) => total + letter.charCodeAt(0), 0) * 0.071;
  mixer?.clipAction(clip).play();
  // The cinematic body blocking calls this same interface for the procedural
  // cast.  The authored figure therefore breathes and turns on the existing
  // shot clock instead of freezing as a background prop.
  actor.act = (time, turn = 0, nod = 0, reach = 0, lean = 0) => {
    if (clip) mixer.setTime(time % clip.duration);
    const breath = Math.sin(time * 0.79 + phase);
    body.position.y = 0.0045 * breath;
    body.rotation.set(
      lean * 0.11 - reach * 0.018 + 0.007 * breath,
      turn * 0.055 + 0.009 * Math.sin(time * 0.47 + phase),
      0.006 * Math.cos(time * 0.63 + phase),
    );
    lamp.intensity = 0.045 + 0.028 * (0.5 + 0.5 * Math.sin(time * 0.71 + phase + reach));
  };
  actor.act(0);
  return actor;
}
