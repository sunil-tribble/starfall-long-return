import { shotActors } from '../field/motion.js';
import { DT } from './state.js';

// Listen to the last second of fire at each relay. Army size alone tends to
// point the director at reserves, drowning out a nearby firefight.
export function front(s, feed, recent) {
  const sites = s.relays.map((relay) => ({ relay, guns: [0, 0, 0], x: 0, z: 0, hits: 0 }));
  for (let tick = Math.max(1, feed.latest - Math.round(1 / DT)); tick <= feed.latest; tick++) {
    const frame = feed.get(tick);
    if (!frame?.shots.length) continue;
    for (const { from, x, z, tx, tz } of shotActors(frame)) {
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
    }
  }
  let best,
    score = 0;
  for (const { relay, guns, x, z, hits } of sites) {
    if (!hits) continue;
    const [third, second] = guns.sort((a, b) => a - b);
    const priority = hits + 1.7 * second + 4 * third + 5 * relay.progress;
    const interest = priority * (recent[0] === relay.id ? 0.12 : recent[1] === relay.id ? 0.5 : 1);
    if (interest > score) {
      score = interest;
      best = { id: relay.id, x: x / hits, z: z / hits };
    }
  }
  return best;
}
