import { altitude, spans } from '../armada/catalog.js';
import { front } from './fronts.js';
import { DT } from './state.js';

const halfPi = Math.PI / 2;
const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

// Keep the engagement lane broadside whenever possible. A line of fire that
// runs toward the camera hides its launch, impact and target relationship.
function laneClearance(state, x, z, yaw, focus, reach) {
  let blocked = 0;
  for (const u of state.units) {
    const dx = u.x - x, dz = u.z - z;
    const along = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    if (along < 0.72 || along > reach) continue;
    const across = Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw));
    const width = 0.44 + along * 0.115;
    if (across > width) continue;
    const top = altitude(u.kind) + (u.core ? 2.3 : 0.94);
    blocked += Math.max(0, top - focus + 0.18) * (1 - across / width) * (1 - along / reach);
  }
  return blocked;
}

// A clear ray is not enough in a crowded fight: a carrier just off that ray
// can still consume half the image. Estimate its projected silhouette from
// the lens, so the edit can take the cleaner broadside or pull the lens back.
function foregroundCrowd(state, x, z, yaw, focus, distance, subject) {
  const sine = Math.sin(yaw), cosine = Math.cos(yaw);
  let mass = 0, near = 0;
  for (const u of state.units) {
    if (u.id === subject) continue;
    const span = (spans[u.kind] ?? 0.9) * (u.core ? 1.34 : 1);
    const dx = u.x - x, dz = u.z - z;
    // `along` runs from the target toward the camera. Include a little past
    // the focus: a big hull crossing that plane is still a foreground wipe.
    const along = dx * sine + dz * cosine;
    if (along < -span * 0.48 || along > distance + span) continue;
    const depth = Math.max(0.34, distance - along);
    const across = Math.abs(dx * cosine - dz * sine);
    const radius = span * (u.core ? 0.78 : 0.66);
    const centered = 1 - clamp(across / (radius + depth * 0.54), 0, 1);
    if (!centered) continue;
    const top = altitude(u.kind) + (u.core ? 2.3 : span * 0.76);
    const height = clamp((top - focus + radius * 0.58) / (radius + 1.1), 0.18, 1.28);
    const silhouette = (radius / depth) * centered * (0.72 + height * 0.42);
    mass += silhouette * (u.core ? 1.18 : 1);
    // A near hull cannot be saved by a small change in pitch; flag it for a
    // decisive retreat instead of letting it dominate half a held take.
    near = Math.max(near, clamp((radius * 3.4 - depth) / (radius * 3.4), 0, 1) * centered);
  }
  return { mass, near, score: clamp(mass * 0.78 + near * 0.8, 0, 1) };
}

function laneView(state, site, x, z, focus, distance, subject, previous, phase) {
  if (!Number.isFinite(site?.bearing)) {
    const yaw = previous ?? (phase % 2 ? -0.82 : 0.72);
    return { yaw, crowd: foregroundCrowd(state, x, z, yaw, focus, distance, subject) };
  }
  const candidates = [site.bearing + halfPi, site.bearing - halfPi];
  const views = candidates.map((yaw) => {
    const crowd = foregroundCrowd(state, x, z, yaw, focus, distance, subject);
    // A row of ordinary silhouettes is tolerable; a close carrier is not.
    const cost = laneClearance(state, x, z, yaw, focus, distance + 1.4) + crowd.mass * 0.68 + crowd.near * 1.25;
    return { yaw, crowd, cost };
  });
  // The least obscured broadside wins. At a tie, retain the prior screen
  // direction so a cut does not reverse a whole army between two volleys.
  return views.toSorted((a, b) => {
    if (Math.abs(a.cost - b.cost) > 0.04) return a.cost - b.cost;
    if (previous != null) return Math.abs(turn(previous, a.yaw)) - Math.abs(turn(previous, b.yaw));
    return (phase % 2 ? 1 : -1) * turn(site.bearing, a.yaw);
  })[0];
}

// Choose the subject only at the edit. Follow its recorded displacement,
// never the current aim direction (gunners can retarget on a single tick).
export function trackingShot(state, feed, recent, index, wide, previous) {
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
    const attacker = site?.attackers?.includes(u.id);
    const defender = site?.defenders?.includes(u.id);
    // Keep the initiating weapon or its threatened target in frame. Idle
    // heavy units no longer displace the actual exchange just by being large.
    const score = (heavy ? 1.15 : 0) + (active ? 1.65 : 0) + (attacker ? 1.5 : defender ? 0.85 : 0) - range * .72 +
      (opening ? 0 : 1.78 * u.hp / u.max);
    if (score > best) {
      best = score;
      subject = u;
    }
  }
  const start = state.tick;
  if (!subject || state.time >= state.duration - 4 || (!opening && !site && index % 2 === 1)) {
    return { start, duration: 6, maxDuration: 6, alive: () => true, pose: () => wide };
  }
  const { id, kind, x, z } = subject;
  const focus = altitude(kind) + (kind === 3 || kind === 8 ? .52 : .33);
  const bearing = feed.get(feed.latest).steering.get(id).bearing;
  const spread = Math.min(4.8, site?.range ?? 0);
  // Do not cut to a ground-skimming close-up in an established mass battle.
  // These are still intimate relative to the strategic camera, but leave a
  // full firing column in view before crowd-aware clearance expands them.
  const baseDistance = opening ? 4.8 : close ? 12.6 + spread * 0.78 : angle === 3 ? 14.4 + spread * 0.68 : 16.2 + spread * 0.54;
  const view = opening
    ? { yaw: 1.15, crowd: { score: 0, near: 0 } }
    : angle === 3 && !site
      ? (() => {
          const yaw = Math.atan2(anchor.x - wide.x, anchor.z - wide.z);
          return { yaw, crowd: foregroundCrowd(state, x, z, yaw, focus, baseDistance, id) };
        })()
      : laneView(state, site, site ? anchor.x : x, site ? anchor.z : z, focus, baseDistance, id, previous?.endYaw, index);
  const yaw = view.yaw;
  const crowd = view.crowd;
  // Keep a battle readable long enough for launch, response and impact to
  // register as one exchange. The director can still cut early on a loss.
  const duration = opening ? 5.2 : 7.4;
  const maxDuration = opening ? duration : 11.4;
  const travel = opening ? -.22 : angle % 2 ? .13 : -.15;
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
    start,
    duration,
    maxDuration,
    site: site?.id,
    crowd: crowd.score,
    nearBlocker: crowd.near,
    endYaw: yaw + travel * .5,
    alive: (tick) => !!feed.get(Math.floor(tick))?.steering.get(id),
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
      // Include both ends of the primary firing lane. Its midpoint stays near
      // screen center while the selected actor provides just enough parallax
      // to keep the shot from reading as an elevated tactical board.
      const nominal = opening ? 4.8 + p * 1.1 : close ? 12.6 + spread * .78 - .46 * p : angle === 3 ? 14.4 + spread * .68 + .52 * p : 16.2 + spread * .54 - .72 * p;
      // The closer blocker is, the more decisive the retreat. A lift retains
      // silhouette separation without turning the scene into a distant map.
      const retreat = 1 + crowd.score * 0.48 + crowd.score ** 3 * 0.5 + crowd.near * 0.16;
      const d = nominal * retreat;
      const pitch = (opening ? .28 + .18 * p : close ? .79 - .05 * p : angle === 3 ? .86 - .04 * p : .93 - .08 * p) + crowd.score * .32 + crowd.near * .1;
      const track = opening ? .74 : site ? (close ? .14 : .07) : close ? .42 : .2;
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
        pitch: Math.min(1.2, Math.max(pitch, clearance) + recoil * Math.sin(2.66 * tick)),
        yaw: yaw + (p - .5) * travel + recoil * .53 * Math.cos(2.12 * tick),
        lift: close ? Math.max(focus, .44) : .58,
      };
    },
  };
}
