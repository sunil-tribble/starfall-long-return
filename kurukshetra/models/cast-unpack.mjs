// Opening a casting is plain arithmetic on arrays. It takes longer than a
// frame, so a worker does it while the battle goes on.
const kinds = {
  int8: Int8Array, int16: Int16Array, uint8: Uint8Array, uint16: Uint16Array, uint32: Uint32Array,
};

// Vertex streams are stored planar, zigzagged and delta coded along the
// first-use order of the triangles, one byte plane after another.
export function decode(buffer) {
  const view = new DataView(buffer);
  if (view.getUint32(0) !== 0x4b435354) throw new Error('Not a casting');
  const start = 8 + view.getUint32(4, true);
  const { blocks: stored, ...meta } = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, start - 8)));
  const blocks = {};
  for (const [name, { o, n, w, t, d }] of Object.entries(stored)) {
    if (!d) continue;
    const Kind = kinds[t], bytes = Kind.BYTES_PER_ELEMENT;
    const src = new Uint8Array(buffer, start + o, n * w * bytes);
    const out = blocks[name] = new Kind(n * w);
    const count = n * w;
    for (let c = 0; c < w; c++) {
      let value = 0;
      for (let i = 0; i < n; i++) {
        const at = c * n + i;
        let z = src[at];
        if (bytes > 1) z |= src[count + at] << 8;
        if (bytes > 2) z = (z | (src[2 * count + at] << 16) | (src[3 * count + at] << 24)) >>> 0;
        value += (z >>> 1) ^ -(z & 1);
        out[i * w + c] = value;
      }
    }
  }
  return { meta, blocks };
}

function facing(position, index) {
  const normal = new Float32Array(position.length);
  for (let i = 0; i < index.length; i += 3) {
    const a = 3 * index[i], b = 3 * index[i + 1], c = 3 * index[i + 2];
    const ux = position[c] - position[b], uy = position[c + 1] - position[b + 1], uz = position[c + 2] - position[b + 2];
    const vx = position[a] - position[b], vy = position[a + 1] - position[b + 1], vz = position[a + 2] - position[b + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const v of [a, b, c]) {
      normal[v] += x;
      normal[v + 1] += y;
      normal[v + 2] += z;
    }
  }
  for (let v = 0; v < normal.length; v += 3) {
    const long = Math.hypot(normal[v], normal[v + 1], normal[v + 2]) || 1;
    for (let k = 0; k < 3; k++) normal[v + k] /= long;
  }
  return normal;
}

// An expression is an offset from the face at rest. The light has to follow
// the moving skin, so the change of the normal comes right behind it. Each
// expression fills whole rows of a picture this wide.
export const wide = 2048;

function expressions(shapes, reach, { position, index }, moving, turned) {
  const stride = turned ? 2 : 1, rows = Math.ceil(moving * stride / wide);
  const data = new Int16Array(4 * wide * rows * shapes.length);
  const still = turned && facing(position, index), moved = new Float32Array(position.length);
  shapes.forEach((shape, row) => {
    let turn;
    if (turned) {
      for (let i = 0; i < position.length; i++) moved[i] = position[i] + shape[i] * reach;
      turn = facing(moved, index);
    }
    for (let i = 0; i < 3 * moving; i++) {
      const at = 4 * (wide * rows * row + stride * Math.floor(i / 3)) + i % 3;
      data[at] = shape[i];
      if (turned) data[at + 4] = Math.round((turn[i] - still[i]) * 16383);
    }
  });
  return { data, rows, stride, moving, reach };
}

// Positions are stored on a 16-bit lattice, bodies in unit space and
// portraits in head lengths.
function surface(blocks, prefix, { lo = [-0.75, -0.25, -0.75], span = 1.5, shapes, reach = 0 }, loose) {
  let get = (name) => blocks[prefix + name];
  const count = get('pos').length / 3, faces = shapes?.map(get);
  let moving = 0;
  if (faces?.every(Boolean)) {
    // The vertices that an expression moves go to the front.
    const place = new Uint32Array(count).fill(count);
    for (let v = 0; v < count; v++) {
      const at = 3 * v;
      if (faces.some((shape) => shape[at] || shape[at + 1] || shape[at + 2])) place[v] = moving++;
    }
    for (let v = 0, next = moving; v < count; v++) if (place[v] === count) place[v] = next++;
    const plain = get;
    get = (name) => {
      const from = plain(name);
      if (!from) return;
      if (name === 'idx') return from.map((v) => place[v]);
      const to = new from.constructor(from.length), w = from.length / count;
      for (let v = 0; v < count; v++) for (let k = 0; k < w; k++) to[w * place[v] + k] = from[w * v + k];
      return to;
    };
  }
  const stored = get('pos'), nor = get('nor'), col = get('col'), srf = get('srf'), index = get('idx');
  const position = new Float32Array(3 * count), low = [1e9, 1e9, 1e9], high = [-1e9, -1e9, -1e9];
  // Four bytes keep the stream aligned for every driver.
  const normal = new Int8Array(4 * count);
  for (let i = 0; i < 3 * count; i++) {
    const k = i % 3, x = position[i] = stored[i] * (span / 65535) + lo[k];
    low[k] = Math.min(low[k], x);
    high[k] = Math.max(high[k], x);
    normal[4 * Math.floor(i / 3) + k] = nor[i];
  }
  let radius = 0;
  for (let i = 0; i < 3 * count; i += 3) radius = Math.max(radius, Math.hypot(
    ...[0, 1, 2].map((k) => position[i + k] - (low[k] + high[k]) / 2)));
  const cut = {
    position, normal, low, high, radius, uv: get('uv'),
    color: col && Float32Array.from(col, (c) => (c / 255) ** 2),
    surface: col && srf && Float32Array.from(srf, (c) => c / 255),
    // Distance from the pin of a cloth or a plume, for the ranks' wind.
    sway: get('swy'),
    skinIndex: get('jnt'), skinWeight: get('wgt'),
    index: count < 65536 ? Uint16Array.from(index) : index,
  };
  // A hair moves in one piece with its root and keeps its sheen.
  if (moving) cut.moods = expressions(shapes.map(get), reach / 32767, cut, moving, !loose);
  return cut;
}

export async function unpack(url) {
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`${url.split('/').pop()} ${reply.status}`);
  const inflated = reply.body.pipeThrough(new DecompressionStream('gzip'));
  return open(await new Response(inflated).arrayBuffer());
}

export function open(buffer) {
  const { meta, blocks } = decode(buffer);
  const parts = meta.parts ?? meta.tiers ?? [{ k: '' }];
  return { meta, surfaces: parts.map(({ k, tex }) => surface(blocks, k, meta, tex === 'strand')) };
}
