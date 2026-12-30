import { modelGeometry } from '../models/index.mjs';

const T = globalThis.THREE;
const frames = 20;
export const stride = frames + 1;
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
// distance from the fabric pin, so stitches and trim follow the same fold.
function infantryRegions(geo, root, meshes, id) {
  const head = root.userData.sockets?.head;
  if (head?.userData.rankRole !== 'head') return;
  const guard = id.endsWith('02');
  const { left, right } = root.userData.sockets;
  const { position } = geo.attributes;
  const flex = new Uint8Array(position.count * 2);
  const pivot = new T.Vector3(),
    v = new T.Vector3();
  let i = 0;
  for (const mesh of meshes) {
    let role = 0,
      fabric;
    for (let node = mesh; node !== root; node = node.parent) {
      const part = node.userData.rankRole;
      if (part === 'plume' || part === 'skirt') fabric = node;
      if (node === head) role = fabric ? 3 : 2;
      if (guard && (node === left || node === right)) role = node === left ? 6 : 7;
      if (node === head.parent) {
        if (!role) role = !fabric ? 1 : fabric.userData.rankRole === 'plume' ? 4 : 5;
        break;
      }
    }
    if (fabric) pivot.setFromMatrixPosition(fabric.matrixWorld);
    const end = i + mesh.geometry.attributes.position.count;
    for (; i < end; i++) {
      flex[2 * i] = role;
      if (fabric)
        flex[2 * i + 1] = Math.min(
          255,
          Math.round(255 * v.fromBufferAttribute(position, i).distanceTo(pivot))
        );
    }
  }
  geo.setAttribute('flex', new T.BufferAttribute(flex, 2));
  const pin = (node) => new T.Vector3().setFromMatrixPosition(node.matrixWorld);
  return { neck: pin(head), leftGrip: pin(left), rightGrip: pin(right) };
}

export function clipGeometry(id, detail = 0, side = 0, liveSlots = 0) {
  let root, meshes;
  const geo = modelGeometry(id, detail, side, (group, parts) => {
    root = group;
    meshes = parts;
  });
  geo.userData.drives = driveSockets(root);
  const landmarks = infantryRegions(geo, root, meshes, id);
  // The batch's concatenation order is also the joint stream ordering. Keep
  // one transform per animated ancestor, regardless of the number of rivets.
  const joint = new Float32Array(geo.attributes.position.count),
    slots = new Map();
  let start = 0;
  for (const mesh of meshes) {
    let node = mesh;
    while (node !== root && !node.userData.joint) node = node.parent;
    if (!slots.has(node)) slots.set(node, slots.size);
    const n = mesh.geometry.attributes.position.count;
    joint.fill(slots.get(node), start, start + n);
    start += n;
  }
  geo.setAttribute('joint', new T.BufferAttribute(joint, 1));
  const joints = [...slots.keys()];
  const inverse = joints.map((node) => node.matrixWorld.clone().invert());
  const width = 3 * joints.length,
    height = 4 * stride + liveSlots;
  const data = new Float32Array(width * height * 4);
  const delta = new T.Matrix4();
  // The batch owns the vertices. Retain just the animation pivots for
  // live Cinema shots, avoiding another full model per portrait.
  for (const mesh of meshes) if (!mesh.userData.joint && !mesh.children.length) mesh.removeFromParent();
  function sample(row, time, move, attack, seed) {
    root.userData.animate(time, move, attack, seed);
    root.updateMatrixWorld(true);
    let offset = row * width * 4;
    for (let i = 0; i < joints.length; i++) {
      // modelGeometry has already transformed each vertex into the rest
      // pose. Undo that transform before applying this sample's joint.
      const m = delta.multiplyMatrices(joints[i].matrixWorld, inverse[i]).elements;
      for (let j = 0; j < 3; j++) {
        data[offset++] = m[j];
        data[offset++] = m[j + 4];
        data[offset++] = m[j + 8];
        data[offset++] = m[j + 12];
      }
    }
  }
  const duration = period(id);
  geo.userData.duration = duration;
  for (let lane = 0; lane < 4; lane++) {
    for (let frame = 0; frame <= frames; frame++) {
      const row = lane * stride + frame;
      if (frame === frames && lane !== 3) {
        data.copyWithin(4 * width * row, 4 * width * lane * stride, 4 * width * (lane * stride + 1));
        continue;
      }
      const f = frame / frames;
      const time = lane === 0 ? breathe(f) : lane === 3 ? 0 : f * duration;
      sample(row, time, lane === 1 ? 0.5 : lane === 2 ? 1 : 0, lane === 3 ? f : 0, 0);
    }
  }
  // The last sample is the fully extended release. Capture the socket here
  // before a live portrait overwrites the bone transforms.
  if (id.endsWith('03')) {
    const { muzzle, bowGrip } = root.userData.sockets;
    geo.userData.muzzle = new T.Vector3(0, muzzle ? 0 : 0.306, 0).applyMatrix4(
      (muzzle ?? bowGrip).matrixWorld
    );
  }
  const palette = new T.DataTexture(data, width, height, T.RGBAFormat, T.FloatType);
  if (landmarks) palette.userData.landmarks = landmarks;
  palette.needsUpdate = true;
  geo.userData.palette = palette;
  if (liveSlots)
    geo.userData.portrait = (slot, time, move, attack, seed) => {
      const row = 4 * stride + slot;
      sample(row, time, move, attack, seed);
      palette.needsUpdate = true;
      return row;
    };
  geo.addEventListener('dispose', () => palette.dispose());
  return geo;
}

export const skinShader = `
  attribute float joint;
  uniform highp sampler2D palette;
  vec4 jointRow(int x,int y,float f) {
    vec4 a=texelFetch(palette,ivec2(x,y),0);
    vec4 b=texelFetch(palette,ivec2(x,min(y+1,textureSize(palette,0).y-1)),0);
    return mix(a,b,f);
  }
  void skin(float row,inout vec3 vertex,inout vec3 n) {
    int x=3*int(joint),y=int(row);
    float f=fract(row);
    vec4 a=jointRow(x,y,f), b=jointRow(x+1,y,f), c=jointRow(x+2,y,f);
    mat3 axes=mat3(a.xyz,b.xyz,c.xyz);
    vertex=vertex*axes+vec3(a.w,b.w,c.w);
    n=normalize(n*axes);
  }
`;
