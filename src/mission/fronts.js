import { shotActors } from '../field/motion.js';
import { DT } from './state.js';

// Listen to the last second of fire at each relay. Army size alone tends to
// point the director at reserves, drowning out a nearby firefight.
export function front(s, feed, recent) {
  // A relay can host two unrelated scraps at once. Keep the dominant firing
  // lane with the relay score so the camera can put the attackers and their
  // target on opposite sides of the frame instead of staring into a crowd.
  const sites = s.relays.map((relay) => ({
    relay,
    guns: [0, 0, 0],
    x: 0,
    z: 0,
    hits: 0,
    lanes: new Map(),
  }));
  for (let tick = Math.max(1, feed.latest - Math.round(1 / DT)); tick <= feed.latest; tick++) {
    const frame = feed.get(tick);
    if (!frame?.shots.length) continue;
    for (const { from, to, x, z, tx, tz } of shotActors(frame)) {
      if (!from) continue;
      const midX = (x + tx) / 2,
        midZ = (z + tz) / 2;
      let site,
        nearest = 6 ** 2;
      for (const candidate of sites) {
        const d = (candidate.relay.x - midX) ** 2 + (candidate.relay.z - midZ) ** 2;
        if (d < nearest) {
          nearest = d;
          site = candidate;
        }
      }
      if (!site) continue;
      site.guns[from[2]]++;
      site.x += midX;
      site.z += midZ;
      site.hits++;
      const key = from[2] + ':' + (to?.[2] ?? -1);
      let lane = site.lanes.get(key);
      if (!lane) {
        lane = { key, hits: 0, x: 0, z: 0, dx: 0, dz: 0, range: 0, attackers: new Map(), defenders: new Map() };
        site.lanes.set(key, lane);
      }
      const dx = tx - x, dz = tz - z;
      lane.hits++;
      lane.x += midX;
      lane.z += midZ;
      lane.dx += dx;
      lane.dz += dz;
      lane.range += Math.hypot(dx, dz);
      lane.attackers.set(from[0], (lane.attackers.get(from[0]) ?? 0) + 1);
      if (to) lane.defenders.set(to[0], (lane.defenders.get(to[0]) ?? 0) + 1);
    }
  }
  let best,
    score = 0;
  for (const { relay, guns, x, z, hits, lanes } of sites) {
    if (!hits) continue;
    const [third, second] = guns.sort((a, b) => a - b);
    const priority = hits + 1.7 * second + 4 * third + 5 * relay.progress;
    const interest = priority * (recent[0] === relay.id ? 0.12 : recent[1] === relay.id ? 0.5 : 1);
    if (interest > score) {
      score = interest;
      // Prefer one coherent direction over a few scattered shots. This is
      // camera metadata only. Relay ownership and combat scoring stay intact.
      const lane = [...lanes.values()].toSorted((a, b) => b.hits - a.hits || a.key.localeCompare(b.key))[0];
      best = {
        id: relay.id,
        x: lane.x / lane.hits,
        z: lane.z / lane.hits,
        bearing: Math.atan2(lane.dx, lane.dz),
        range: lane.range / lane.hits,
        attackers: [...lane.attackers.keys()],
        defenders: [...lane.defenders.keys()],
      };
    }
  }
  return best;
}
