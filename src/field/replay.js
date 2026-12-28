// Delta v2 rows stay in wire units (centitiles and tenths of HP) until display.
// Copy only changed rows so six seconds of history fit comfortably in memory.
export function decode(text, first, count) {
  const frames = [];
  let live, bank;
  for (const line of text.trim().split('\n')) {
    const o = JSON.parse(line);
    if (o.hdr) continue;
    if (o.t !== first + frames.length) throw Error('Replay index does not match the feed');
    if (o.k) live = new Map(o.u.map((u) => [u[0], u]));
    if (!live) throw Error('Replay range does not begin with a keyframe');
    for (const [id, dx, dz] of o.m || []) {
      const u = live.get(id).slice();
      u[3] += dx;
      u[4] += dz;
      live.set(id, u);
    }
    for (const [id, hp] of o.h || []) {
      const u = live.get(id).slice();
      u[5] = hp;
      live.set(id, u);
    }
    for (const [id, pose] of o.q || []) {
      const u = live.get(id).slice();
      u[7] = pose;
      live.set(id, u);
    }
    for (const u of o.n || []) live.set(u[0], u);
    for (const id of o.d || []) live.delete(id);
    bank = o.r || bank;
    frames.push({ t: o.t, units: [...live.values()], bank, shots: o.p || [], events: o.e || [] });
  }
  if (frames.length !== count) throw Error('Truncated replay range');
  return frames;
}

export async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw Error('Missing match data (' + response.status + ')');
  return response.json();
}

export class Replay {
  constructor(base, index) {
    this.url = base + 'hour_feed.jsonl';
    this.total = index.snapshots;
    this.size = index.map;
    this.index = index;
    this.cache = new Map();
    this.pending = new Map();
  }
  chunkAt(t) {
    let lo = 0,
      hi = this.index.chunks.length;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (this.index.chunks[mid][0] <= t) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  get(t) {
    if (t < 1 || t > this.total) return;
    const n = this.chunkAt(t);
    return this.cache.get(n)?.[t - this.index.chunks[n][0]];
  }
  async range(i) {
    const [first, , start, end] = this.index.chunks[i];
    const length = (this.index.chunks[i + 1]?.[0] ?? this.total + 1) - first;
    let data;
    if (!this.full) {
      const spec = 'bytes=' + start + '-' + (end - 1);
      const res = await fetch(this.url, { headers: { Range: spec } });
      if (res.status === 206) {
        if (
          res.headers.get('Content-Range') !==
          'bytes ' + start + '-' + (end - 1) + '/' + this.index.bytes
        )
          throw Error('Replay byte range mismatch');
        data = await res.text();
      } else if (res.status === 200) {
        // Static hosting may ignore Range. Cache the one complete binary and
        // slice bytes, never replay the full file at an arbitrary tick.
        this.full = await res.blob();
        if (this.full.size !== this.index.bytes) throw Error('Replay file and index differ');
      } else throw Error('Cannot load replay (' + res.status + ')');
    }
    if (this.full) data = await this.full.slice(start, end).text();
    if (i === 0) {
      this.header = JSON.parse(data.slice(0, data.indexOf('\n'))).hdr;
      if (this.header?.fmt !== 'delta' || this.header.map !== this.size)
        throw Error('Replay header and index differ');
    }
    const frames = decode(data, first, length);
    this.cache.set(i, frames);
    if (this.cache.size > 5) this.cache.delete(this.cache.keys().next().value);
  }
  load(i) {
    if (i < 0 || i >= this.index.chunks.length) return;
    if (this.cache.has(i)) {
      const frames = this.cache.get(i);
      this.cache.delete(i);
      this.cache.set(i, frames);
      return;
    }
    if (!this.pending.has(i))
      this.pending.set(
        i,
        this.range(i).finally(() => this.pending.delete(i)),
      );
    return this.pending.get(i);
  }
  async seek(t) {
    const i = this.chunkAt(t);
    if (!this.header) await this.load(0);
    await this.load(i);
    // Carry the previous chunk for effects crossing the seek boundary.
    await Promise.all([this.load(i - 1), this.load(i + 1)]);
    return this.get(t);
  }
}

// Follow a spatially coherent fight. Never average two distant fronts into
// an empty midpoint. Between volleys, use supported opposing formations—not
// a stray scout pair—so the wide director does not abandon the surviving army.
const formationGap = 1600;
const stagedReach = 5600;
const duelReach = 1200;

function formations(units) {
  const troops = units.filter((u) => u[5] > 0 && u[1] !== 0 && u[1] !== 6 && u[1] !== 10);
  const seen = new Set(), groups = [];
  for (const seed of troops) {
    if (seen.has(seed[0])) continue;
    const members = [], queue = [seed];
    seen.add(seed[0]);
    while (queue.length) {
      const one = queue.pop();
      members.push(one);
      for (const two of troops) {
        if (seen.has(two[0]) || one[2] !== two[2]) continue;
        if ((one[3] - two[3]) ** 2 + (one[4] - two[4]) ** 2 > formationGap ** 2) continue;
        seen.add(two[0]);
        queue.push(two);
      }
    }
    groups.push(members);
  }
  return groups;
}

function formationPair(a, b) {
  let distance = Infinity, point;
  for (const one of a)
    for (const two of b) {
      const dx = one[3] - two[3], dz = one[4] - two[4], next = dx * dx + dz * dz;
      if (next < distance) {
        distance = next;
        point = [(one[3] + two[3]) / 200, (one[4] + two[4]) / 200];
      }
    }
  return [Math.sqrt(distance), point];
}

function groupCenter(group) {
  const x = group.reduce((sum, u) => sum + u[3], 0) / (100 * group.length);
  const z = group.reduce((sum, u) => sum + u[4], 0) / (100 * group.length);
  return [x, z];
}

function formationFocus(units, around) {
  const groups = formations(units);
  let best = -Infinity, center;
  for (let i = 0; i < groups.length; i++)
    for (let j = 0; j < i; j++) {
      const a = groups[i], b = groups[j];
      if (a[0][2] === b[0][2]) continue;
      const [distance, point] = formationPair(a, b);
      const support = Math.min(a.length, b.length);
      // A lone pair only earns the lens while it is already exchanging fire.
      if (distance > stagedReach || (support < 2 && distance > duelReach)) continue;
      // A quiet formation may continue the held fight, but cannot steal the
      // director from a distant front. A fresh volley remains free to cut.
      if (around && Math.hypot(point[0] - around[0], point[1] - around[1]) > 32) continue;
      const score = support * (2 - distance / stagedReach) + Math.min(a.length, b.length) * 0.12;
      if (score > best) {
        best = score;
        center = point;
      }
    }
  if (center) return center;
  // Once a front collapses there is no enemy pair to anchor it. Stay with the
  // substantial surviving formation close to the current shot, never midway
  // between a retreating column and a distant base.
  let survivors = -Infinity;
  for (const group of groups) {
    const point = groupCenter(group);
    const distance = around && Math.hypot(point[0] - around[0], point[1] - around[1]);
    if (distance > 48) continue;
    const score = group.length - (distance || 0) * 0.08;
    if (score > survivors) {
      survivors = score;
      center = point;
    }
  }
  return center;
}

export function focus(frame, around) {
  if (frame.shots.length) {
    const points = frame.shots;
    let best = 0,
      center;
    for (const [, , x, z] of points) {
      let n = 0,
        sx = 0,
        sz = 0;
      for (const [a, b, c, d] of points) {
        if ((x - c) ** 2 + (z - d) ** 2 > 360000) continue;
        sx += a + c;
        sz += b + d;
        n++;
      }
      if (n > best) {
        best = n;
        center = [sx / (200 * n), sz / (200 * n)];
      }
    }
    return center;
  }
  return formationFocus(frame.units, around);
}

// Hold the current formation through isolated volleys on a distant front.
// A sustained new front earns a cut. Local tracking is independent of both
// playback speed and display frame rate, including through a 16x fast-forward.
export class Tracking {
  reset(point) {
    this.target = point;
    this.velocity = [0, 0];
    this.candidate = null;
    this.elapsed = 0;
    return point;
  }
  advance(point, want, dt, span, crowd = 0) {
    if (want) {
      const distance = Math.hypot(want[0] - point[0], want[1] - point[1]);
      if (distance > span * 0.91) {
        if (
          !this.candidate ||
          Math.hypot(want[0] - this.candidate[0], want[1] - this.candidate[1]) > span * 0.65
        ) {
          this.candidate = want;
          this.elapsed = 0;
        }
      } else {
        this.candidate = null;
        // Track the edge of a crowded formation's safe area. Alternating
        // shots within the same group should never set the road sliding.
        if (crowd) {
          const dx = want[0] - this.target[0], dz = want[1] - this.target[1];
          const slack = (0.04 + 0.16 * crowd) * span;
          const drift = Math.hypot(dx, dz);
          if (drift > slack) this.target = [want[0] - dx * slack / drift, want[1] - dz * slack / drift];
        } else if (distance > span * 0.04) this.target = want;
      }
    }
    if (this.candidate) {
      this.elapsed += dt;
      if (this.elapsed >= 0.65) return this.reset(this.candidate);
    }
    return this.pan(point, dt, 5.6 - 2.65 * crowd);
  }
  formation(point, field, id, { rows, alpha }, dt, speed) {
    // Look one replay tick down the lane, shortening the lead at film
    // speed. Ignore a local weave but begin moving before a long turn.
    const current = rows[9].live.get(id);
    const a = rows[10]?.live.get(id) ?? current;
    const b = rows[11]?.live.get(id) ?? a;
    const lead = Math.min(1, speed * 8);
    const at = (j) => {
      const start = current[j] + alpha * (a[j] - current[j]);
      const end = a[j] + alpha * (b[j] - a[j]);
      return (start + lead * (end - start)) / 100;
    };
    const dx = at(3) - point[0], dz = at(4) - point[1];
    const drift = Math.hypot(dx, dz);
    const slack = field.distance * 0.08;
    const move = drift > slack ? 1 - slack / drift : 0;
    this.target = [point[0] + dx * move, point[1] + dz * move];
    return this.pan(point, dt, 13);
  }
  pan(point, dt, rate) {
    // Exact critically damped response. Preserve velocity across target
    // reversals so a return volley does not snap the camera backwards.
    const decay = Math.exp(-rate * dt);
    return point.map((v, i) => {
      const offset = v - this.target[i],
        speed = this.velocity[i];
      const step = (speed + rate * offset) * dt;
      this.velocity[i] = (speed - rate * step) * decay;
      return this.target[i] + (offset + step) * decay;
    });
  }
}

// A sharp turn, zoom or resize can outrun the pan. Keep the subject
// within the outer limit even when playback is paused.
export function formationCenter(center, x, z, { camera, yaw, pitch, distance, size }) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const dx = x - center[0], dz = z - center[1];
  const radius = distance * Math.tan(camera.fov * Math.PI / 360) * 0.48;
  const limit = (v, bound) => Math.max(-bound, Math.min(bound, v));
  const across = limit(c * dx - s * dz, radius * camera.aspect);
  const depth = limit(s * dx + c * dz, radius / Math.max(0.65, Math.sin(pitch)));
  // A rotated safe area can project past the boundary. Store the same
  // point the camera can reach so the next update starts on the map.
  const inside = (v) => Math.max(0, Math.min(size, v));
  return [inside(x - c * across - s * depth), inside(z + s * across - c * depth)];
}

// Prefer the second battle to an isolated scout. At peace, show a base.
export function otherFront(frame, center, span) {
  const away = (x, z) => Math.hypot(x / 100 - center[0], z / 100 - center[1]);
  const shots = frame.shots.filter(([, , x, z]) => away(x, z) > span * 0.64);
  if (shots.length) return focus({ shots });
  const bases = frame.units.filter((u) => u[1] === 6);
  const candidates = bases.length ? bases : frame.units;
  let far = -1,
    point = center;
  for (const u of candidates) {
    const d = away(u[3], u[4]);
    if (d > far) {
      far = d;
      point = [u[3] / 100, u[4] / 100];
    }
  }
  return point;
}
