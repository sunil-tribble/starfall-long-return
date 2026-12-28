import { loadModel } from '../cargo.js';
// Verdant Arcology life. These are authored Blender assets, animated at runtime
// so the city keeps moving without adding simulation state or gameplay actors.
const T = globalThis.THREE;

function materialMode(root, night, env) {
  root.traverse((part) => {
    if (!part.isMesh) return;
    part.castShadow =
      part.name.includes('Caretaker') || part.name.includes('Moss') || part.name.includes('stag');
    part.receiveShadow = true;
    const mats = Array.isArray(part.material) ? part.material : [part.material];
    for (const material of mats) {
      material.envMap = env;
      material.envMapIntensity = night ? 0.54 : 0.46;
      material.needsUpdate = true;
    }
  });
}

function trails(scene, count = 112) {
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const a = (i * 2.399963) % (Math.PI * 2);
    const r = 0.4 + ((i * 37) % 31) / 12;
    positions.set([Math.cos(a) * r, ((i * 17) % 19) / 19, Math.sin(a) * r], i * 3);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
  const pixels = document.createElement('canvas');
  pixels.width = pixels.height = 32;
  const g = pixels.getContext('2d'),
    glow = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  glow.addColorStop(0, '#ffffff');
  glow.addColorStop(0.32, '#d9fffa96');
  glow.addColorStop(1, '#75ffb100');
  g.fillStyle = glow;
  g.fillRect(0, 0, 32, 32);
  const material = new T.PointsMaterial({
    color: 0x82ffe7,
    size: 0.087,
    map: new T.CanvasTexture(pixels),
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    blending: T.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new T.Points(geometry, material);
  points.frustumCulled = false;
  scene.add(points);
  return {
    points,
    update(time, night) {
      points.visible = night;
      points.rotation.y = time * 0.14;
      points.position.y = 1.12 + Math.sin(time * 0.7) * 0.09;
      material.opacity = night ? 0.34 + 0.22 * Math.sin(time * 2.6) : 0.08;
    },
  };
}

function actor(template, name, x, z, y, scale) {
  const root = template.clone(true);
  root.name = name;
  root.position.set(x, y, z);
  root.scale.setScalar(scale);
  root.userData.home = new T.Vector3(x, y, z);
  root.userData.wings = [];
  root.userData.legs = [];
  root.userData.meshes = [];
  root.traverse((node) => {
    if (!node.isObject3D || node === root) return;
    if (!node.isMesh && /(?:heron|moth)wing/i.test(node.name))
      root.userData.wings.push({ node, rest: node.rotation.y, side: node.name.endsWith('L') ? -1 : 1 });
    const leg = /^Stride(\d+)_(Hip|Knee|Foot)/.exec(node.name);
    if (!node.isMesh && leg) (root.userData.legs[+leg[1]] ??= {})[leg[2]] = node;
    if (node.isMesh) root.userData.meshes.push(node);
  });
  return root;
}

// Wings rotate around fixed pivots. Summing pivot distances bounds the
// whole wingbeat before solving any world matrices for the current pose.
function wingspan(actor) {
  let extent = 0;
  for (const mesh of actor.userData.meshes) {
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const { center, radius } = mesh.geometry.boundingSphere;
    let reach = center.length() + radius;
    for (let node = mesh; node !== actor; node = node.parent) {
      const { x, y, z } = node.scale;
      reach = reach * Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) + node.position.length();
    }
    extent = Math.max(extent, reach);
  }
  return extent * actor.scale.x + 0.001;
}

function posedInstances(scene, label, actors, castsShadow) {
  // Pose a clone for each resident, then upload only visible transforms.
  // Peers share one instanced draw per articulated surface.
  if (!actors.length) return { update() {}, dispose() {} };
  const example = actors[0].userData.meshes;
  const flock = castsShadow ? null : new T.Sphere(new T.Vector3(), wingspan(actors[0]));

  const meshes = example.map((source, part) => {
    const mesh = new T.InstancedMesh(source.geometry, source.material, actors.length);
    mesh.name = `${label} articulated shell ${part}`;
    mesh.castShadow = castsShadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(mesh);
    return mesh;
  });
  return {
    update(view) {
      let count = 0;
      for (let index = 0; index < actors.length; index++) {
        const actor = actors[index];
        if (!actor.visible) continue;
        // Birds and moths cast no shadows. Each flock shares one scale;
        // its detached pose roots are already in world coordinates.
        if (flock && view && !view.intersectsSphere(flock.set(actor.position, flock.radius))) continue;
        actor.updateMatrixWorld(true);
        const parts = actor.userData.meshes;
        for (let part = 0; part < meshes.length; part++) {
          meshes[part].setMatrixAt(count, parts[part].matrixWorld);
        }
        count++;
      }
      for (const mesh of meshes) {
        mesh.count = count;
        mesh.visible = count > 0;
        if (count) mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      for (const mesh of meshes) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
    },
  };
}

function poseWings(root, phase, swing) {
  const angle = Math.sin(phase) * swing;
  for (const { node, rest, side } of root.userData.wings) node.rotation.y = rest + side * angle;
}

const down = new T.Vector3(0, 0, 1),
  axis = new T.Vector3(),
  bend = new T.Vector3();
function segment(node, end) {
  axis.subVectors(end, node.position);
  node.scale.z = axis.length() / 0.44;
  node.quaternion.setFromUnitVectors(down, axis.normalize());
}

// The Blender pivots share a local -Z up axis after glTF export. Solve the
// knee in that space, sampling terrain at each individual foot in world space.
// A short telescoping stroke allows both feet to contact an uneven slope.
function stride(root, phase, amount, height) {
  const { legs } = root.userData;
  const sin = Math.sin(root.rotation.y),
    cos = Math.cos(root.rotation.y),
    scale = root.scale.x;
  for (let i = 0; i < legs.length; i++) {
    const { Hip, Foot } = legs[i];
    const hip = Hip.position,
      foot = Foot.position;
    const step = phase + (i === 1 || i === 2 ? Math.PI : 0);
    foot.x = hip.x;
    foot.y = hip.y + amount * Math.cos(step);
    const x = root.position.x + scale * (foot.x * cos + foot.y * sin);
    const z = root.position.z + scale * (foot.y * cos - foot.x * sin);
    foot.z = (root.position.y - height(x, z)) / scale - 0.08 - amount * 0.61 * Math.max(0, -Math.sin(step));
    solveLeg(legs[i], i > 1 ? -1 : 1, 0.466);
  }
}

function solveLeg({ Hip, Knee, Foot }, direction, length) {
  const hip = Hip.position,
    foot = Foot.position;
  axis.subVectors(foot, hip);
  const flex = Math.sqrt(Math.max(0.005, length ** 2 - axis.lengthSq() * 0.25));
  axis.normalize();
  bend.set(0, 1, 0).addScaledVector(axis, -axis.y).normalize();
  Knee.position.lerpVectors(hip, foot, 0.5).addScaledVector(bend, direction * flex);
  segment(Hip, Knee.position);
  segment(Knee, foot);
}

const cycle = 2 * Math.PI;
const from = new T.Vector3(),
  to = new T.Vector3();
const padRotation = new T.Quaternion();

// A whole number of strides per loop lets the director seek either direction
// without needing a previous pose. The lateral offset follows the path tangent.
function quayPoint(out, home, beat, offset) {
  const theta = (beat / 32) * cycle;
  const x = Math.cos(theta),
    z = Math.sin(theta);
  const yaw = Math.atan2(0.83 * z, 2.26 * x);
  out.set(home.x - 0.83 * x + offset * Math.cos(yaw), 0, home.z + 2.26 * z - offset * Math.sin(yaw));
  return yaw;
}

export function caretaker(template, z, scale) {
  const root = actor(template, 'Canopy caretaker', 9.06, z, 0, scale);
  const { home, legs } = root.userData;
  const lens = root.getObjectByName('SurveyLens');
  const arm = root.getObjectByName('SurveyBoom');
  const tray = root.getObjectByName('Nursery');
  root.userData.walk = (time, street) => {
    const beat = time * 0.94,
      roll = beat * cycle;
    const yaw = quayPoint(root.position, home, beat, -scale * 0.056 * Math.cos(roll));
    root.rotation.y = yaw;
    const sin = Math.sin(yaw),
      cos = Math.cos(yaw);
    let elevation = 0;
    for (let i = 0; i < 2; i++) {
      const { Hip, Foot } = legs[i];
      const side = Hip.position.x * scale * 0.88;
      const landing = Math.floor(beat + i * 0.5 + 0.29) - i * 0.5;
      const t = Math.max(0, (beat - landing - 0.29) / 0.42);
      const blend = t * t * (3 - 2 * t);
      const start = quayPoint(from, home, landing, side);
      const delta = quayPoint(to, home, landing + 1, side) - start;
      const heading = start + blend * Math.atan2(Math.sin(delta), Math.cos(delta));
      from.lerp(to, blend);
      // The quay is a separately tessellated surface spanning the riverbed.
      // Lock each sole to the actual triangle it contacts, including its slope.
      const hit = street.userData.contact(from.x, from.z);
      const normal = hit.face.normal;
      legs[i].contact = hit.point;
      const dx = from.x - root.position.x,
        dz = from.z - root.position.z;
      const lift = 0.13 * Math.sin(Math.PI * t) ** 2;
      legs[i].pressure = 1 - 5 * lift;
      elevation += hit.point.y * 0.5;
      axis.set(normal.x * cos - normal.z * sin, normal.z * cos + normal.x * sin, -normal.y);
      Foot.position.set(
        (dx * cos - dz * sin) / scale,
        (dz * cos + dx * sin) / scale,
        -hit.point.y / scale - lift,
      );
      Foot.position.addScaledVector(axis, 0.082);
      Foot.quaternion
        .setFromUnitVectors(down, axis.negate())
        .multiply(padRotation.setFromAxisAngle(down, yaw - heading));
    }
    root.position.y = elevation + scale * (0.014 * Math.cos(2 * roll) - 0.012);
    for (const leg of legs) {
      leg.Foot.position.z += root.position.y / scale;
      solveLeg(leg, -1, 0.44);
    }
    const inspect = (0.5 + 0.5 * Math.cos(time * 1.32)) ** 4;
    arm.rotation.x = 0.53 * inspect - 0.04 * Math.cos(2 * roll);
    lens.rotation.x = 0.095 + 0.24 * inspect + 0.04 * Math.cos(2 * roll);
    lens.rotation.z = 0.38 * Math.sin(time * 1.63) + 0.16 * Math.sin(time * 0.86);
    tray.rotation.y = 0.12 * Math.sin(roll - 0.7);
    tray.rotation.x = 0.062 * Math.sin(roll * 2 - 0.9);
  };
  return root;
}

// Reflections dominate wet enamel at night. Place a single instanced contact
// pass at the tread projections so lifting the foot also releases its shadow.
function soleShadows(scene, units) {
  const geometry = new T.PlaneGeometry(0.87, 1.08, 12, 12);
  const points = geometry.attributes.position;
  const rgba = [];
  for (let i = 0; i < points.count; i++) {
    const r2 = (points.getX(i) / 0.41) ** 2 + (points.getY(i) / 0.54) ** 2;
    rgba.push(0.001, 0.005, 0.008, 0.84 * Math.max(0, 1 - Math.sqrt(r2)) ** 2);
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(rgba, 4));
  geometry.rotateY(Math.PI);
  const material = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  const marks = new T.InstancedMesh(geometry, material, units.length * 2);
  marks.name = 'Caretaker tread contact';
  marks.frustumCulled = false;
  scene.add(marks);
  const pose = new T.Matrix4(),
    extent = new T.Vector3();
  return {
    update() {
      let count = 0;
      for (const unit of units) {
        if (!unit.visible) continue;
        for (const { Foot, contact, pressure } of unit.userData.legs) {
          pose.copy(Foot.matrixWorld).scale(extent.setScalar(pressure));
          pose.setPosition(contact.x, contact.y + 0.003, contact.z);
          marks.setMatrixAt(count++, pose);
        }
      }
      marks.count = count;
      marks.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      marks.removeFromParent();
      geometry.dispose();
      material.dispose();
      marks.dispose();
    },
  };
}

function animal(root, time, index, height, camera) {
  const p = time * (0.21 + index * 0.012) + index * 2.13;
  const home = root.userData.home;
  root.position.x = home.x + Math.sin(p) * (0.8 + index * 0.12);
  root.position.z = home.z + Math.cos(p * 0.73) * (0.65 + index * 0.1);
  root.position.y = height(root.position.x, root.position.z) + 0.02 + Math.abs(Math.sin(p * 2.0)) * 0.025;
  const dx = Math.cos(p) * (0.8 + index * 0.12);
  const dz = -Math.sin(p * 0.73) * (0.65 + index * 0.1) * 0.73;
  root.rotation.y = Math.atan2(dx, dz);
  stride(root, time * 3.72 + index, 0.118, height);
  const distance = root.position.distanceTo(camera.position);
  root.visible = distance < 50 && distance > 1.48;
}

function bird(root, time, index, height, camera, flying) {
  const p = time * (flying ? 0.72 : 0.22) + index * 1.93;
  const home = root.userData.home;
  const radius = flying ? 1.35 + index * 0.13 : 0.16;
  root.position.x = home.x + Math.cos(p) * radius;
  root.position.z = home.z + Math.sin(p * 0.9) * radius;
  root.position.y = flying
    ? home.y + 0.72 + Math.sin(p * 1.8) * 0.17
    : height(root.position.x, root.position.z) + 0.01;
  root.rotation.y = Math.atan2(-Math.sin(p), Math.cos(p * 0.9) * 0.9);
  root.rotation.z = flying ? Math.sin(p) * 0.16 : 0;
  poseWings(root, p * 7, flying ? 0.72 : 0.08);
  // Director shots skim the canal. Never let a passing bird fill the lens;
  // a real flock reads better as a layered mid-distance detail.
  const distance = root.position.distanceTo(camera.position);
  root.visible = distance < 54 && (!flying || distance > 3.4);
}

function moth(root, time, index, camera) {
  const p = time * (1.1 + (index % 3) * 0.13) + index * 0.72;
  const home = root.userData.home;
  root.position.set(
    home.x + Math.cos(p * 0.8) * (0.35 + (index % 5) * 0.11),
    home.y + Math.sin(p * 1.7) * 0.3 + (index % 4) * 0.11,
    home.z + Math.sin(p * 1.1) * (0.25 + (index % 7) * 0.08),
  );
  root.rotation.set(0.13 * Math.sin(p), p * 0.22, Math.sin(p * 1.7) * 0.2);
  poseWings(root, p * 15, 0.88);
  root.visible = root.position.distanceTo(camera.position) < 31;
}

async function models() {
  const source = (name) =>
    loadModel(new URL(`../../../tools/verdant/life/${name}.glb`, import.meta.url).href);
  const [caretaker, mossstag, heron, moth] = await Promise.all(
    ['caretaker', 'mossstag', 'heron', 'moth'].map(source),
  );
  return { caretaker: caretaker.scene, mossstag: mossstag.scene, heron: heron.scene, moth: moth.scene };
}

export async function life(ctx) {
  const { scene, height, layout, mission = 1, low = false } = ctx;
  const camera = ctx.camera ?? ctx.field?.camera;
  const root = new T.Group();
  root.name = 'Verdant city life';
  scene.add(root);
  const assets = await models();
  const all = Object.values(assets);
  for (const source of all) materialMode(source, layout.night, ctx.env);

  // Keep the delivery rounds on Lantern Quay, clear of the army's road,
  // the base apron and the extra mineral line on the later maps.
  const citizens = [caretaker(assets.caretaker, 29.2, 0.35), caretaker(assets.caretaker, 35.6, 0.418)];
  if (!low && !ctx.nodes?.some((n) => Math.abs(n.x - 9) < 3.3 && Math.abs(n.z - 43) < 4.5))
    citizens.push(caretaker(assets.caretaker, 43, 0.36));
  let street;
  function citizen(unit, time, index) {
    street ??= ctx.field.scene.getObjectByName('Lantern Quay rain-polished pedestrian street');
    unit.userData.walk(time + (index - 1) * 9.61 + 8, street);
    unit.visible = unit.position.distanceTo(camera.position) < 34;
  }

  const stags = [];
  const herd = [
    [24.2, 58.1, 0.55],
    [28.1, 60.7, 0.44],
    [30.5, 56.4, 0.42],
    [26.3, 54.9, 0.36],
  ];
  for (const [x, z, scale] of herd.slice(0, low ? 2 : herd.length)) {
    const unit = actor(assets.mossstag, 'Moss stag', x, z, height(x, z), scale);
    stags.push(unit);
  }

  const birds = [];
  for (let i = 0; i < (low ? 4 : 9); i++) {
    const z = 27 + ((i * 7.3) % 27);
    const x = layout.west(z) + 3.2 + (i % 3) * 0.38;
    const unit = actor(assets.heron, 'Canal heron', x, z, height(x, z) + 0.02, 0.25 + (i % 3) * 0.025);
    birds.push(unit);
  }

  const moths = [];
  const gardens = layout.gardens.filter((garden) => garden.z > 28 && garden.z < 61);
  for (let i = 0; i < (low ? 14 : 42); i++) {
    const garden = gardens[(i * 11) % gardens.length] ?? { x: 18 + (i % 6), z: 43 + (i % 5) };
    const unit = actor(
      assets.moth,
      'Bioluminescent moth',
      garden.x,
      garden.z,
      height(garden.x, garden.z) + 0.9,
      0.15,
    );
    moths.push(unit);
  }
  const batches = [
    posedInstances(root, 'caretaker', citizens, true),
    soleShadows(root, citizens),
    posedInstances(root, 'moss stag', stags, true),
    posedInstances(root, 'canal heron', birds, false),
    posedInstances(root, 'bioluminescent moth', moths, false),
  ];
  const motes = trails(root, low ? 48 : 112);
  motes.points.position.set(7.5, height(7.5, 44) + 0.6, 44);

  let wasNight = layout.night;
  function update(time, activeCamera = camera, mode = 'battle', view) {
    root.visible = true;
    const cinematic = mode === 'tour';
    for (let i = 0; i < citizens.length; i++) citizen(citizens[i], time, i);
    for (let i = 0; i < stags.length; i++) animal(stags[i], time, i, height, activeCamera);
    for (let i = 0; i < birds.length; i++)
      bird(birds[i], time, i, height, activeCamera, cinematic ? i === 0 || i === 4 : i % 4 === 0);
    for (let i = 0; i < moths.length; i++) moth(moths[i], time, i, activeCamera);
    for (const batch of batches) batch.update(view);
    motes.update(time, layout.night || cinematic);
    const night = ctx.weather.darkness > 0.42;
    if (wasNight !== night) {
      wasNight = night;
      for (const asset of all) materialMode(asset, wasNight, ctx.env);
    }
  }

  return {
    root,
    update,
    // The director can cut to either a keeper in the market or the moss-stag
    // glade without guessing which route layout placed it on.
    focus(time, orchard) {
      // Sample the same stride before framing. Previous-frame matrices would
      // shift the subject on a seek or after a long tactical pause.
      const actor = orchard ? stags[0] : citizens[1];
      if (orchard) animal(actor, time, 0, height, camera);
      else citizen(actor, time, 1);
      return actor.position.clone();
    },
    dispose() {
      root.removeFromParent();
      for (const batch of batches) batch.dispose();
      motes.points.geometry.dispose();
      motes.points.material.map.dispose();
      motes.points.material.dispose();
    },
  };
}
