// Shared silhouette pass for the mobile Serein.  The species are built from
// soft anatomy first; this pass gives every brood a readable midnight armour
// hierarchy without moving an authored locomotion or wing pivot.
const T = globalThis.THREE;
const { abs, max, min, sin, PI } = Math;
const Y = new T.Vector3(0, 1, 0), Z = new T.Vector3(0, 0, 1);

const palette = {
  midnight: [0x100d17, 0x251523, 0x542234, 0x180e17],
  ivory: [0x5c493b, 0xae875c, 0xe0c18e, 0x76503a],
};

function color(hex) {
  const c = new T.Color(hex);
  if (T.ColorManagement.legacyMode) c.convertSRGBToLinear();
  return c;
}

function paint(geo, tones) {
  const colors = [];
  for (let i = 0; i < geo.attributes.position.count; i++) {
    const c = color(tones[i % tones.length]);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return geo;
}

function material(name, tones, metalness = 0.22, roughness = 0.48) {
  const c = color(tones[0]);
  return new T.MeshStandardMaterial({
    color: c,
    vertexColors: true,
    metalness,
    roughness,
    side: T.DoubleSide,
  });
}

function mesh(parent, name, geo, tones, metalness, roughness) {
  const part = new T.Mesh(paint(geo, tones), material(name, tones, metalness, roughness));
  part.name = name;
  part.castShadow = part.receiveShadow = true;
  parent.add(part);
  return part;
}

function shard(parent, start, end, width, tones = palette.midnight, name = 'shell') {
  const a = new T.Vector3(...start), b = new T.Vector3(...end), direction = b.clone().sub(a).normalize();
  const ref = abs(direction.dot(Y)) > 0.86 ? Z : Y;
  const side = new T.Vector3().crossVectors(direction, ref).normalize();
  const ridge = new T.Vector3().crossVectors(side, direction).normalize();
  const l = a.clone().addScaledVector(side, width);
  const r = a.clone().addScaledVector(side, -width);
  const crown = a.clone().addScaledVector(ridge, width * 0.56);
  const notch = a.clone().lerp(b, 0.23).addScaledVector(ridge, width * 0.31);
  const pos = [...l, ...r, ...crown, ...notch, ...b];
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setIndex([
    0, 1, 2, 0, 3, 1, 1, 3, 2, 0, 2, 3,
    0, 4, 1, 1, 4, 2, 2, 4, 0, 0, 4, 3, 3, 4, 1,
  ]);
  geo.computeVertexNormals();
  return mesh(parent, name, geo, tones, name === 'bone' ? 0.12 : 0.38, name === 'bone' ? 0.5 : 0.31);
}

function retone(root) {
  const done = new Set();
  root.traverse((part) => {
    if (!part.isMesh || done.has(part.material)) return;
    done.add(part.material);
    const mat = part.material;
    if (['shell', 'spine', 'scales', 'talon', 'night'].includes(part.name)) {
      mat.color.setHex(0x4b1f32);
      mat.metalness = max(mat.metalness, 0.32);
      mat.roughness = min(mat.roughness, 0.43);
    } else if (['bone', 'tooth'].includes(part.name)) {
      mat.color.setHex(0xc5a070);
      mat.roughness = max(mat.roughness, 0.46);
    } else if (part.name === 'wing') {
      mat.color.setHex(0x641d31);
      mat.roughness = min(mat.roughness, 0.48);
    } else if (['skin', 'hide', 'meat', 'sinew', 'scar'].includes(part.name)) {
      mat.color.setHex(0x8d2736);
      mat.roughness = min(mat.roughness, 0.51);
    } else if (part.name === 'blood') {
      mat.color.setHex(0xa5091a);
      mat.roughness = min(mat.roughness, 0.32);
    }
  });
}

function bounds(object) {
  object.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(object, true);
  const size = box.getSize(new T.Vector3());
  return { box, size, center: box.getCenter(new T.Vector3()) };
}

// Bounding-box points made broad armour float across very different brood
// silhouettes.  Sample the existing shell instead, so every new blade starts
// from a real vertex while the authored motion groups remain untouched.
function surfaceAnchor(root, target) {
  const needle = new T.Vector3(...target), point = new T.Vector3(), normal = new T.Vector3();
  const normalMatrix = new T.Matrix3();
  let near = Infinity, found = null;
  root.traverse((part) => {
    if (!part.isMesh || !part.geometry?.attributes.position || part.name === 'blood' || part.parent?.name === 'Midnight blade carapace') return;
    const position = part.geometry.attributes.position;
    if (!part.geometry.attributes.normal) part.geometry.computeVertexNormals();
    const normals = part.geometry.attributes.normal;
    const step = max(1, Math.ceil(position.count / 260));
    normalMatrix.getNormalMatrix(part.matrixWorld);
    for (let i = 0; i < position.count; i += step) {
      point.fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld);
      const distance = point.distanceToSquared(needle);
      if (distance >= near) continue;
      normal.fromBufferAttribute(normals, i).applyNormalMatrix(normalMatrix).normalize();
      near = distance;
      found = { point: point.clone(), normal: normal.clone() };
    }
  });
  return found;
}

function crown(root, index, detail, flight) {
  const { box, size, center } = bounds(root);
  const deck = new T.Group();
  deck.name = 'Midnight blade carapace';
  root.add(deck);
  const count = flight ? 5 : 6;
  const low = box.min.y + size.y * (flight ? 0.61 : 0.58);
  const front = box.max.z - size.z * 0.08;
  const sweep = size.z * (flight ? 0.57 : 0.73);
  const width = min(size.x, size.z) * (flight ? 0.045 : 0.064);
  for (let i = 0; i < count; i++) {
    const u = count === 1 ? 0 : i / (count - 1);
    const side = ((i + index) % 3 === 0 ? -1 : 1) * (0.024 + 0.022 * (i % 2));
    const desired = [
      center.x + size.x * side,
      low + size.y * (.07 * sin(u * PI) + .028 * ((i + index) % 2)),
      front - sweep * u,
    ];
    const anchor = surfaceAnchor(root, desired);
    const base = anchor?.point.toArray() ?? desired;
    const outward = anchor?.normal ?? new T.Vector3(side, .35, -.5).normalize();
    const tip = [
      base[0] + outward.x * size.x * .1 + size.x * side * (.028 + .018 * sin((i + 1) * 2.3)),
      base[1] + max(outward.y * size.y * .11, size.y * (.15 + .05 * sin(u * PI))),
      base[2] + outward.z * size.z * .075 - size.z * (.065 + .035 * (i % 3)),
    ];
    shard(deck, base, tip, width * (1.22 - .38 * u), palette.midnight);
    if (detail && (i + index) % 2 === 0) {
      const inlay = base.map((v, k) => v + (tip[k] - v) * .21 + (k === 1 ? size.y * .014 : 0));
      const point = base.map((v, k) => v + (tip[k] - v) * .78);
      shard(deck, inlay, point, width * (.31 + .07 * (i % 2)), palette.ivory, 'bone');
    }
  }
}

export function dressSerein(root, index, detail, flight = false) {
  retone(root);
  crown(root, index, detail, flight);
  return root;
}
