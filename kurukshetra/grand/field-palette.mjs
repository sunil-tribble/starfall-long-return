import { modelGeometry } from '../models/index.mjs';
import { strideLength } from '../models/footwork.mjs';

const T = globalThis.THREE;
const frames = 20;
export const stride = frames + 1;
export const clipRows = 4 * stride;
export const rankStyles = 4;
const tau = Math.PI * 2;
const breathe = (f) => 0.48 * (1 - Math.cos(tau * f));

// Each loop ends on a duplicate first pose so interpolation stays inside its
// own track. The last track is a single stroke, from recovery to full attack.
export function poseRow(phase, move, attack) {
  if (attack > 0) return 3 * stride + Math.min(1, attack) * frames;
  const lane = move > 0.65 ? 2 : move > 0.15 ? 1 : 0;
  return lane * stride + (phase - Math.floor(phase)) * frames;
}

// Match a full cycle in armor, cavalry and elephant rigs. Other mechanisms
// have independent clocks, so the final sample blends back into the first.
function period(id) {
  switch (+id.slice(1)) {
    case 1:
      return tau / 7.42;
    case 4:
      return 1 / 1.648;
    case 6:
      return tau / 5.33;
    case 9:
      return 1 / 0.852;
    case 8:
      return tau / 11.85;
    case 14:
      return tau / 7.5;
    case 10:
      return 1.92;
    case 7:
    case 11:
    case 12:
      return tau / 2.17;
    default:
      return tau / 9.58;
  }
}

// A portrait promoted from the ranks must keep the planted foot and
// phase it inherited from the simulation, even midway through a charge.
export function strideTime(phase, move, duration) {
  const f = phase - Math.floor(phase);
  return move > 0.15 ? f * duration : breathe(f);
}

// Normalize the sockets at each detail level. A longer mast or streamer
// changes the hull's scale and center relative to its lower-detail peer.
function driveSockets(root) {
  let sockets;
  root.traverse((node) => {
    const { drives, driveRadii } = node.userData;
    if (!drives) return;
    const scale = node.matrixWorld.getMaxScaleOnAxis();
    sockets = drives.map((point, i) => ({
      socket: point.clone().applyMatrix4(node.matrixWorld),
      radius: driveRadii[i] * scale,
    }));
  });
  return sockets;
}

// Retain the moving regions on the flattened infantry model. The first
// byte selects legs, torso, head, crest, streamer, hem or grip. The second is
// distance from the fabric pin. The last two identify gear and livery.
export function infantryRegions(geo, root, meshes, id) {
  const head = root.userData.sockets?.head;
  if (head?.userData.rankRole !== 'head') return;
  const guard = id.endsWith('02');
  const { left, right } = root.userData.sockets;
  const { position } = geo.attributes;
  const flex = new Uint8Array(position.count * 4);
  const paint = {
    'Astra blue': 1,
    'Astra armor': 2,
    'Astra ivory': 2,
    'Astra accent': 1,
    'Astra cloak': 4,
    'Astra gold': 5,
    'Astra brass': 5,
    'Astra light': 5,
    'Astra skin': 6,
  };
  const pivot = new T.Vector3(),
    v = new T.Vector3();
  const grip = new T.Vector3().setFromMatrixPosition(right.matrixWorld);
  let reach = 0,
    tip;
  let i = 0;
  for (const mesh of meshes) {
    let gear = 0,
      role = 0,
      fabric;
    for (let node = mesh; node !== root; node = node.parent) {
      const { rankRole: part, rankHelm, rankShield, rankBlade } = node.userData;
      if (rankShield) gear = 1;
      if (rankBlade) gear = 2;
      if (rankHelm) gear = 3;
      if (part === 'plume' || part === 'skirt') fabric = node;
      if (node === head) role = fabric ? 3 : 2;
      if (guard && (node === left || node === right)) role = node === left ? 6 : 7;
      if (node === head.parent) {
        if (!role) role = !fabric ? 1 : fabric.userData.rankRole === 'plume' ? 4 : 5;
        break;
      }
    }
    if (fabric) pivot.setFromMatrixPosition(fabric.matrixWorld);
    const material = role === 2 && !gear ? 6 : (paint[mesh.material.name] ?? 0);
    const end = i + mesh.geometry.attributes.position.count;
    for (; i < end; i++) {
      // The point furthest from the dominant wrist remains the tip
      // even on the curved blade. Save it in local grip coordinates.
      if (gear === 2 && role === 7) {
        const d = v.fromBufferAttribute(position, i).distanceToSquared(grip);
        if (d > reach) {
          reach = d;
          tip = i;
        }
      }
      flex[4 * i] = role;
      flex[4 * i + 2] = gear;
      flex[4 * i + 3] = material;
      if (fabric)
        flex[4 * i + 1] = Math.min(
          255,
          Math.round(255 * v.fromBufferAttribute(position, i).distanceTo(pivot))
        );
    }
  }
  if (tip !== undefined)
    geo.userData.blade = new T.Vector3()
      .fromBufferAttribute(position, tip)
      .applyMatrix4(right.matrixWorld.clone().invert());
  geo.setAttribute('flex', new T.BufferAttribute(flex, 4));
  const pin = (node) => new T.Vector3().setFromMatrixPosition(node.matrixWorld);
  return { neck: pin(head), leftGrip: pin(left), rightGrip: pin(right) };
}

export function clipGeometry(id, detail = 0, side = 0, liveSlots = 0, ranks = false, renderer) {
  let root, meshes;
  const geo = modelGeometry(id, detail, side, (group, parts) => {
    root = group;
    meshes = parts;
  });
  geo.userData.drives = driveSockets(root);
  geo.userData.strideLength = strideLength(id, root.children[0].scale.x);
  const landmarks = infantryRegions(geo, root, meshes, id);
  const mounted = id.endsWith('04') || id.endsWith('09');
  const styles = ranks && (landmarks || mounted) ? rankStyles : 1;
  // The batch's concatenation order is also the joint stream ordering. Keep
  // one transform per animated ancestor, regardless of the number of rivets.
  const joint = new Float32Array(geo.attributes.position.count),
    slots = new Map();
  const portraits = [];
  // A vertex is either portrait paint or a suit finish. Reuse the three
  // existing UV words. Portrait slots start at .25, temper ends at .125.
  const painted = ranks && liveSlots && meshes.some(({ material: m }) => m.userData.portrait && m.map);
  const inlay = painted && new T.BufferAttribute(new Uint16Array(joint.length * 3), 3, true);
  let start = 0;
  for (const mesh of meshes) {
    let node = mesh;
    while (node !== root && !node.userData.joint) node = node.parent;
    if (!slots.has(node)) slots.set(node, slots.size);
    const n = mesh.geometry.attributes.position.count;
    // Keep the painted skin on mounted units too. A war elephant has
    // several guards on a single mesh, each with its own texture slot.
    const { map, userData } = mesh.material;
    if (inlay && userData.portrait && map) {
      if (!portraits.includes(map)) portraits.push(map);
      const slot = portraits.indexOf(map) + 1;
      if (slot > 4) throw new RangeError('Too many distinct crew portraits on ' + id);
      const a = mesh.geometry.attributes;
      for (let j = 0; j < n; j++) {
        inlay.setXYZ(start + j, a.uv.getX(j), a.uv.getY(j), slot / 4);
        geo.attributes.color.copyAt(start + j, a.color, j);
      }
    } else if (inlay) {
      // The first six finishes match armor-patina. All exposed flesh on
      // these rigs (including the mahouts' necks and ears) has zero metal.
      const kind = userData.craft ?? (mesh.material.metalness === 0 ? 7 : 0);
      const { rims, band, course, temper = 0 } = mesh.userData;
      for (let j = 0; j < n; j++) {
        const rim = rims ? rims[course ? j % course : Math.floor(j / band)] : 114;
        inlay.setXYZ(start + j, kind / 255, rim / 255, temper / (8 * 255));
      }
    }
    joint.fill(slots.get(node), start, start + n);
    start += n;
  }
  geo.setAttribute('joint', new T.BufferAttribute(joint, 1));
  const joints = [...slots.keys()];
  // Rigid parts stay inside the union of their posed boxes, even between
  // palette rows. Infantry also deform in the shader and need a wider bound.
  const boxes = ranks && !landmarks && joints.map(() => new T.Box3());
  if (boxes) {
    const point = new T.Vector3();
    for (let i = 0; i < joint.length; i++) {
      boxes[joint[i]].expandByPoint(point.fromBufferAttribute(geo.attributes.position, i));
    }
  }
  // The batch owns the vertices. Retain just the animation pivots for
  // live Cinema shots, avoiding another full model per portrait.
  for (const mesh of meshes) if (!mesh.userData.joint && !mesh.children.length) mesh.removeFromParent();
  const palette = track(geo.userData, { id, root, joints, landmarks, styles, boxes, liveSlots, ranks, renderer });
  // The normalized root never moves. Its hull panels have no animated
  // ancestor and every row, including live portraits, is the identity.
  palette.userData.fixedJoint = slots.get(root) ?? -1;
  if (inlay) {
    geo.setAttribute('inlay', inlay);
    geo.userData.portraits = palette.userData.portraits = portraits;
  }
  geo.addEventListener('dispose', () => palette.dispose());
  return geo;
}

// Sample every looping motion of one set of pivots into a float texture.
// The inverse takes each joint's vertices out of the stance they rest in.
export function track(record, {
  id, root, joints, landmarks, styles, boxes, liveSlots, ranks, renderer,
  inverse = joints.map((node) => node.matrixWorld.clone().invert()),
}) {
  const horse = id.endsWith('04');
  const bounds = boxes && new T.Box3();
  const box = boxes && new T.Box3();
  // Read planted boot centers once in normalized model space. Weapons
  // change the center of the hull, particularly on wide bow silhouettes.
  let soles;
  if (styles > 1 && liveSlots) {
    soles = landmarks
      ? joints.filter((node) => node.userData.sole).sort((a, b) => b.position.x - a.position.x)
      : [
          root.getObjectByName('Hind right sole') ?? root.getObjectByName('footBL'),
          root.getObjectByName(horse ? 'Fore left sole' : 'Hind left sole') ??
            root.getObjectByName(horse ? 'footFR' : 'footBR'),
        ];
    // A casting without named feet simply raises no dust.
    if (!soles.every(Boolean)) soles = undefined;
    if (soles) record.steps = new Float32Array(12 * styles);
  }
  // Share the defensive and loading poses across whole ranks. These
  // live after the portrait slots, outside the looping motion tracks.
  const combat = ranks && landmarks ? clipRows * styles + liveSlots : 0;
  const width = 3 * joints.length,
    height = clipRows * styles + liveSlots + (combat ? 3 : 0);
  const data = new Float32Array(width * height * 4);
  const delta = new T.Matrix4();
  const choices = Array.from({ length: styles }, (_, rankStyle) => ({ rankStyle }));
  function sample(
    row,
    time,
    move,
    attack,
    seed,
    style = 0,
    motion = styles > 1 ? choices[style] : undefined
  ) {
    root.userData.animate(time, move, attack, seed, 0, motion);
    root.updateMatrixWorld(true);
    let offset = row * width * 4;
    for (let i = 0; i < joints.length; i++) {
      // modelGeometry has already transformed each vertex into the rest
      // pose. Undo that transform before applying this sample's joint.
      const m = delta.multiplyMatrices(joints[i].matrixWorld, inverse[i]).elements;
      if (boxes) bounds.union(box.copy(boxes[i]).applyMatrix4(delta));
      for (let j = 0; j < 3; j++) {
        data[offset++] = m[j];
        data[offset++] = m[j + 4];
        data[offset++] = m[j + 8];
        data[offset++] = m[j + 12];
      }
    }
  }
  const duration = period(id);
  record.duration = duration;
  for (let style = styles - 1; style >= 0; style--)
    for (let lane = 0; lane < 4; lane++) {
      for (let frame = 0; frame <= frames; frame++) {
        const start = style * clipRows + lane * stride,
          row = start + frame;
        if (frame === frames && lane !== 3) {
          data.copyWithin(4 * width * row, 4 * width * start, 4 * width * (start + 1));
          continue;
        }
        const f = frame / frames;
        const time = lane === 0 ? breathe(f) : lane === 3 ? 0 : f * duration;
        sample(row, time, lane === 1 ? 0.5 : lane === 2 ? 1 : 0, lane === 3 ? f : 0, 0, style);
        if (soles && lane < 3 && frame % (frames / 2) === (landmarks ? frames / 4 : 0)) {
          const leg = frame < frames / 2 ? 0 : 1;
          const anchor = soles[leg].matrixWorld.elements;
          const k = style * 12 + lane * 4 + leg * 2;
          record.steps[k] = anchor[12];
          record.steps[k + 1] = anchor[14];
        }
      }
    }
  // The last sample is the fully extended release. Capture the socket here
  // before a live portrait overwrites the bone transforms.
  if (id.endsWith('03')) {
    const { muzzle, bowGrip } = root.userData.sockets;
    record.muzzle = new T.Vector3(0, muzzle ? 0 : 0.306, 0).applyMatrix4(
      (muzzle ?? bowGrip).matrixWorld
    );
  }
  if (combat) {
    if (record.blade) {
      const matrix = root.userData.sockets.right.matrixWorld;
      record.muzzle = record.blade.applyMatrix4(matrix);
      record.grip = new T.Vector3().setFromMatrixPosition(matrix);
    }
    record.combat = combat;
    // Adjacent prepare and release rows let the worker's final sub-tick
    // drive a forward stroke without replaying the recovery backwards.
    sample(combat, 0, 0, 0, 0, 0, { rankStyle: 'brace' });
    // The shield boss and the crossing point of both cleavers face
    // incoming blows. Follow the actual wrist from the bracing pose.
    const { left, right } = root.userData.sockets;
    if (id === 'P02') record.stop = new T.Vector3(0, 0, 0.976).applyMatrix4(left.matrixWorld);
    if (id === 'K02') record.stop = new T.Vector3(0, 1.56, 0).applyMatrix4(right.matrixWorld);
    sample(combat + 1, 0, 0, 0, 0, 0, { prepare: 1 });
    const release = (clipRows - 1) * 4 * width;
    data.copyWithin((combat + 2) * 4 * width, release, release + 4 * width);
  }
  const palette = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType);
  if (bounds) record.bounds = bounds;
  if (landmarks) palette.userData.landmarks = landmarks;
  palette.needsUpdate = true;
  record.palette = palette;
  if (liveSlots) {
    // Three r147 uploads the entire palette on needsUpdate. Keep one
    // view per live row and send it before either the shadow or color pass.
    const uploads = renderer && Array.from({ length: liveSlots }, (_, slot) => {
      const row = clipRows * styles + slot;
      const pixels = data.subarray(row * width * 4, (row + 1) * width * 4);
      const source = new T.DataTexture(pixels, width, 1, T.RGBAFormat, T.FloatType);
      const offset = new T.Vector2(0, row);
      return () => renderer.copyTextureToTexture(offset, source, palette);
    });
    record.portrait = (slot, time, move, attack, seed, style = 0) => {
      const row = clipRows * styles + slot;
      sample(row, time, move, attack, seed, style);
      if (uploads) uploads[slot]();
      else palette.needsUpdate = true;
      return row;
    };
  }
  return palette;
}

export const skinShader = `
  #ifdef CAST_BLEND
    attribute vec4 joint;
  #else
    attribute float joint;
  #endif
  uniform highp sampler2D palette;
  vec4 jointRow(int x,int y,float f) {
    vec4 a=texelFetch(palette,ivec2(x,y),0);
    if(f==0.) return a;
    vec4 b=texelFetch(palette,ivec2(x,min(y+1,textureSize(palette,0).y-1)),0);
    return mix(a,b,f);
  }
  void skin(float row,inout vec3 vertex,inout vec3 n) {
    int y=int(row);
    float f=fract(row);
    #ifdef CAST_BLEND
      int x=3*int(joint.x);
    #else
      int x=3*int(joint);
    #endif
    vec4 a=jointRow(x,y,f), b=jointRow(x+1,y,f), c=jointRow(x+2,y,f);
    #ifdef CAST_BLEND
      if(joint.z<255.){
        // Bellows, cloth and hide stretch between two pivots.
        float k=joint.z/255.;
        x=3*int(joint.y);
        a=mix(jointRow(x,y,f),a,k);
        b=mix(jointRow(x+1,y,f),b,k);
        c=mix(jointRow(x+2,y,f),c,k);
      }
    #endif
    mat3 axes=mat3(a.xyz,b.xyz,c.xyz);
    vertex=vertex*axes+vec3(a.w,b.w,c.w);
    n=normalize(n*axes);
  }
`;
