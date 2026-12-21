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
      if (probe) material.envMap = probe;
      material.envMapIntensity = material.name.includes('glass') ? 1.24 : 0.72;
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
  mixer?.clipAction(clip).play();
  // The cinematic body blocking calls this same interface for the procedural
  // cast.  The authored figure therefore breathes and turns on the existing
  // shot clock instead of freezing as a background prop.
  actor.act = (time, turn = 0, nod = 0, reach = 0, lean = 0) => {
    if (clip) mixer.setTime(time % clip.duration);
    body.position.y = 0.009 * Math.sin(time * 1.47);
    body.rotation.set(lean * 0.14, turn * 0.075, 0.012 * Math.cos(time * 0.91));
    lamp.intensity = 0.12 + 0.12 * (0.5 + 0.5 * Math.sin(time * 2.1 + reach));
  };
  actor.act(0);
  return actor;
}
