const smooth = (lo, hi, t) => {
  const k = Math.max(0, Math.min(1, (t - lo) / (hi - lo)));
  return k * k * (3 - 2 * k);
};

// The weapon has a four-second warning. Give its descent priority over the
// longer transformation when both commanders call on their champions.
export function powerCamera(s, tick, aspect) {
  const live = (p) => p && !p.cancelled && tick >= p.start && tick < p.end + 40;
  const [blue, red] = s.powers;
  const p = live(red) ? red : live(blue) ? blue : null;
  if (!p) return null;
  const t = (tick - p.start) / 20,
    after = (tick - p.end) / 20;
  const frame = { x: p.x, z: p.z, focalActor: p.caster, focalTarget: 0 };
  if (t < (p === red ? 0.81 : 1.18)) {
    const hero = s.commanders[p === red ? 1 : 0];
    const bearing = p === red ? Math.atan2(p.x - hero.x, p.z - hero.z) : Math.PI;
    return {
      ...frame,
      x: hero.x,
      z: hero.z,
      d: (1.37 + 0.32 * t) * Math.max(1, 1 / aspect),
      pitch: 0.17,
      lift: 0.59,
      fov: 35,
      yaw: bearing - 0.44 + 0.54 * t,
    };
  }
  if (p === red) {
    const dive = smooth(1.23, 2.55, t),
      impact = smooth(-1.18, 0.53, after);
    const tremor = after < 0 ? 0 : Math.exp(-after * 3.7);
    frame.fov = 42 - 6 * dive + 10 * impact;
    frame.d = 251 - 133 * dive + 119 * impact;
    frame.lift = 19 + 24 * dive - 32 * impact;
    frame.pitch = 0.99 - 0.79 * dive + 0.58 * impact + 0.018 * tremor * Math.sin(t * 53);
    frame.yaw = 0.77 - t * 0.321 + 0.014 * tremor * Math.sin(t * 61);
  } else {
    const unfold = smooth(0.72, 2, t),
      reveal = smooth(3.1, 5.29, t);
    const close = smooth(6.24, 8.42, t),
      finish = smooth(-1.96, 0.51, after);
    const wide = reveal - close + finish;
    frame.fov = 39 + 5 * wide - 3 * close;
    frame.d = 7.2 + 87 * unfold + 91 * wide - 8 * close;
    frame.lift = 0.63 + 22 * unfold - 12 * wide + 3 * close;
    frame.pitch = 0.29 + 0.59 * wide - 0.125 * close;
    frame.yaw = -0.95 + 0.232 * t - 0.94 * close;
  }
  frame.d *= Math.max(1, 1 / aspect);
  return frame;
}
