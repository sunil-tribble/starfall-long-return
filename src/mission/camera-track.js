import { altitude } from '../armada/catalog.js';
import { front } from './fronts.js';
import { DT } from './state.js';

// Choose the subject only at the edit. Follow its recorded displacement,
// never the current aim direction (gunners can retarget on a single tick).
export function trackingShot(state, feed, recent, index, wide) {
  const site = front(state, feed, recent);
  const opening = state.time < 3;
  const angle = index % 5;
  const close = angle === 0 || angle === 2;
  const anchor = opening ? { x: 22, z: 38.5 } : site || wide;
  let subject, best = -Infinity;
  for (const u of state.units) {
    if (u.core || (opening && u.side !== 0)) continue;
    const range = Math.hypot(u.x - anchor.x, u.z - anchor.z);
    const heavy = u.kind === 3 || u.kind === 8 || u.kind === 9;
    const active = feed.get(feed.latest).steering.get(u.id)?.fireAge < 13;
    const score = (heavy ? 1.5 : 0) + (active ? 1 : 0) - range * .72 +
      (opening ? 0 : 1.78 * u.hp / u.max);
    if (score > best) {
      best = score;
      subject = u;
    }
  }
  const start = state.tick;
  if (!subject || state.time >= state.duration - 4 || (!opening && !site && index % 2 === 1)) {
    return { start, duration: 3.6, pose: () => wide };
  }
  const { id, kind, x, z } = subject;
  const focus = altitude(kind) + (kind === 3 || kind === 8 ? .52 : .33);
  const bearing = feed.get(feed.latest).steering.get(id).bearing;
  // Alternate a broadside with a reverse angle from the less crowded flank.
  const side = Math.sin(bearing) < 0 ? 1 : -1;
  const yaw = opening ? 1.15
    : angle === 3 ? Math.atan2(anchor.x - wide.x, anchor.z - wide.z)
    : bearing + side * (close ? .66 : 1.23);
  const duration = opening ? 3.6 : close ? 3.55 : 4.3;
  const travel = opening ? -.51 : angle % 2 ? .39 : -.43;
  // A camera near the ground needs a clear lane. If a second column
  // stands between us and the subject, lift this take before the cut.
  let clearance = 0;
  if (!opening) {
    for (const u of state.units) {
      if (u === subject) continue;
      const dx = u.x - x, dz = u.z - z;
      const along = dx * Math.sin(yaw) + dz * Math.cos(yaw);
      const across = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
      if (along < 1.1 || along > (close ? 5 : 8) || across > .52 + .15 * along) continue;
      const top = altitude(u.kind) + (u.core ? 2.3 : .94);
      clearance = Math.max(clearance, Math.min(.43, Math.atan2(top - focus + .22, along)));
    }
  }
  return {
    start, duration, site: site?.id,
    pose(tick, aspect) {
      // Feed tick one is the initial tableau. A removed actor leaves the
      // camera travelling over the wreck instead of snapping to its killer.
      const frame = Math.floor(tick);
      let a = feed.get(frame)?.steering.get(id);
      for (let i = frame - 1; !a && i >= start + 1; i--) a = feed.get(i)?.steering.get(id);
      const b = feed.get(frame + 1)?.steering.get(id);
      const lastX = a ? a.x + ((b?.x ?? a.x) - a.x) * (tick - frame) : x;
      const lastZ = a ? a.z + ((b?.z ?? a.z) - a.z) * (tick - frame) : z;
      const p = Math.max(0, Math.min(1, ((tick - 1 - start) * DT) / duration));
      const d = opening ? 3.9 + p * 1.45 : close ? 5.5 - 1.63 * p : angle === 3 ? 7.6 + p : 10.6 - 2.86 * p;
      const pitch = opening ? .115 + .192 * p : close ? .32 - .17 * p : angle === 3 ? .432 - .096 * p : .55 - .25 * p;
      const track = opening ? 1 : close ? .84 : .35;
      // A close detonation jolts the rig, with a short, damped recovery.
      // Sample the event positions so camera motion also freezes on pause.
      let recoil = 0;
      if (close) {
        for (let t = frame; t >= Math.max(1, frame - 7); t--) {
          for (const [type, , bx, bz] of feed.get(t)?.events ?? []) {
            if (type !== 1) continue;
            const range = (bx - lastX) ** 2 + (bz - lastZ) ** 2;
            recoil = Math.max(recoil, .009 * Math.exp((t - tick) * .48) / (1 + .26 * range));
          }
        }
      }
      return {
        x: anchor.x + (lastX - anchor.x) * track,
        z: anchor.z + (lastZ - anchor.z) * track,
        d: d * Math.max(1, Math.min(1.85, 1.32 / aspect)),
        pitch: Math.max(pitch, clearance) + recoil * Math.sin(2.66 * tick),
        yaw: yaw + (p - .5) * travel + recoil * .53 * Math.cos(2.12 * tick),
        lift: close ? focus : .58,
      };
    },
  };
}
