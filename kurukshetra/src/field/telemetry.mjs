// The theater and commentary use the replay clock, independent of engine cadence.
export function clock(tick) {
  const seconds = Math.round(tick / 60);
  return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

export const policies = {
  aggro: ['Aggro', 'Sends frequent early attacks and builds an army before researching.'],
  econ: ['Econ', 'Invests in engineers and research before committing larger waves.'],
  turtle: ['Turtle', 'Defends the base with turrets and waits for a stronger attack.'],
  standard: ['Standard', 'Balances production, research and attack timing.'],
};

// The final sample can fall between regular steps. Never look ahead on a seek.
export function probabilityAt(series, t) {
  let lo = 0,
    hi = series.length;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (series[m][0] <= t) lo = m;
    else hi = m;
  }
  return series[lo][1];
}

export function snapshot({ units, bank }) {
  const sides = [0, 1].map((i) => ({
    army: 0,
    workers: 0,
    hq: null,
    hp: 0,
    max: 0,
    counts: [],
    minerals: bank[4 * i],
    gas: bank[4 * i + 1],
    supply: bank[4 * i + 2],
    cap: bank[4 * i + 3],
  }));
  for (const u of units) {
    const kind = u[1],
      s = sides[u[2]];
    s.counts[kind] = (s.counts[kind] || 0) + 1;
    if (kind === 0) s.workers++;
    else if (kind === 6) {
      s.hq ??= [u[3] / 100, u[4] / 100];
      s.hp += u[5];
      s.max += u[6];
    } else s.army++;
  }
  return sides;
}

// Intersect each view ray with the plane through the camera target. At a
// grazing angle the top corners are beyond the horizon, so cap at far clip.
export function footprint({ distance, pitch, camera }, dual) {
  const slope = Math.tan((camera.fov * Math.PI) / 360);
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const width = (slope * camera.aspect) / (dual ? 2 : 1);
  const corners = [];
  for (const y of [slope, -slope]) {
    const ray = Math.min(camera.far, (distance * s) / Math.max(0.00001, s - y * c));
    const x = ray * width * (y > 0 ? 1 : -1),
      z = distance * c - ray * (c + y * s);
    corners.push([-x, z], [x, z]);
  }
  return corners;
}
