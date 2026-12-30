// The foundry splits corners at every change of face or wear. A shallow
// stamped curve should reflect a continuous sky across those splits. Work
// on the loaded normals once, leaving wear, indices and silhouettes intact.
export function rollPanels({ position, normal, _gaitbone, _iris }, adjacent) {
  const p = position.array;
  const bits = new Uint32Array(p.buffer, p.byteOffset, p.length);
  const n = normal.array;
  const head = new Uint32Array(2 ** (32 - Math.clz32(position.count)));
  const next = new Uint32Array(position.count);
  const result = n.slice();
  for (let v = 0; v < position.count; v++) {
    const i = v * 3;
    // Hash buckets only locate candidates. Coincidence must be exact and
    // the two faces must remain together throughout the gait.
    const hash =
      Math.imul(bits[i], 73856093) ^ Math.imul(bits[i + 1], 19349663) ^ Math.imul(bits[i + 2], 83492791);
    const slot = (hash ^ (hash >>> 16)) & (head.length - 1);
    next[v] = head[slot];
    head[slot] = v + 1;
    for (let row = next[v]; row; row = next[row - 1]) {
      const u = row - 1,
        j = u * 3;
      if (p[i] !== p[j] || p[i + 1] !== p[j + 1] || p[i + 2] !== p[j + 2]) continue;
      if (_gaitbone && _gaitbone.getX(v) !== _gaitbone.getX(u)) continue;
      if (
        _iris &&
        (_iris.getX(v) !== _iris.getX(u) || _iris.getY(v) !== _iris.getY(u) || _iris.getZ(v) !== _iris.getZ(u))
      ) continue;
      const cosine = n[i] * n[j] + n[i + 1] * n[j + 1] + n[i + 2] * n[j + 2];
      // Full continuity for gentle bends, a narrower roll on chamfers,
      // and retain the cut edge where a panel turns back on itself.
      if (cosine <= 0.32) continue;
      if (adjacent && cosine >= .87) adjacent(v, u);
      const weight = Math.min(1, (cosine - 0.32) / 0.62) ** 3;
      for (let a = 0; a < 3; a++) {
        result[i + a] += weight * n[j + a];
        result[j + a] += weight * n[i + a];
      }
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = result[i],
      y = result[i + 1],
      z = result[i + 2];
    if (x === n[i] && y === n[i + 1] && z === n[i + 2]) continue;
    const inv = 1 / Math.sqrt(x * x + y * y + z * z);
    n[i] = x * inv;
    n[i + 1] = y * inv;
    n[i + 2] = z * inv;
  }
}
