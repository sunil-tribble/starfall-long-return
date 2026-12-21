import { poseWindow, unitMotion } from '../field/motion.js';
import { STATS } from './state.js';
import { altitude, design, factionOf, modelKind, modelSlot, rigSpan, spans } from '../armada/catalog.js';
import { isControllable } from './objectives.js';

// Show the selected member first, then a representative of each chassis before
// the rest of the column. Viewing an ally never changes its current orders.
export function cameraOrder(units, selected) {
  const mobile = units.filter((u) => isControllable(u) && STATS[u.kind].speed);
  const focus =
    mobile.find((u) => u.id === selected) ??
    mobile.find((u) => u.kind === 5) ??
    mobile.find((u) => u.kind !== 0) ??
    mobile[0];
  if (!focus) return [];
  const types = new Map([[focus.kind, focus.id]]);
  const rest = [];
  for (const u of mobile) {
    if (u === focus) continue;
    if (types.has(u.kind)) rest.push(u.id);
    else types.set(u.kind, u.id);
  }
  return [...types.values(), ...rest];
}

// Project nearby silhouettes onto the line from the subject to the lens.
// At a cut, try other azimuths first. During motion, raise the boom over
// obstructions without rotating the player away from their chosen side.
export function framingPitch(blockers, yaw, distance, pitch) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  for (const { x, z, r, top } of blockers) {
    const across = x * c - z * s,
      along = x * s + z * c;
    if (along <= 0 || Math.abs(across) >= r) continue;
    const entry = Math.max(0.09, along - Math.sqrt(r * r - across * across));
    if (entry >= distance) continue;
    pitch = Math.max(pitch, Math.min(Math.atan2(top, entry), Math.acos(entry / distance)));
  }
  return Math.min(1.49, pitch);
}

export function unitCamera(field, feed, state, selected, clock) {
  let [id] = cameraOrder(state.units, selected);
  if (id === undefined) return;
  let heading, offset, boom;
  return {
    get id() {
      return id;
    },
    get paused() {
      return clock.paused;
    },
    set paused(v) {
      clock.paused = v;
    },
    cycle(step) {
      if (step) {
        const current = cameraOrder(state.units, selected);
        const index = current.indexOf(id);
        id = current[(Math.max(0, index) + step + current.length) % current.length] ?? id;
      }
      heading = undefined;
    },
    frame(tick, dt, yaw, tilt, zoom) {
      // Use exactly the same sub-tick position as Field.draw. Simulation
      // coordinates lead that pose by up to one whole fixed step.
      const samples = poseWindow(feed, tick);
      const u = samples.rows[9].live.get(id);
      if (!u) return;
      const [, kind, side, , , hp, max] = u;
      const rig = field.roster[kind * 2 + side];
      const pose = unitMotion(u, samples, !!rig.axis, rig.armada);
      const { span, name, air } = design(kind, factionOf(state, side));
      const standing = rig.high > span * 0.71;
      const lift = altitude(kind) || (rig.hover ? span * 0.113 : 0);
      const suit = kind === 5 && standing;
      const height = (suit ? 0.003 : 0.022) + lift + rig.high * (suit ? 0.419 : standing ? 0.493 : 0.46);
      // Keep fast changes of heading from snapping the camera through
      // a half-turn when a moving worker reaches a deposit.
      const cut = heading === undefined;
      heading ??= pose.yaw;
      const delta = pose.yaw - heading;
      const angle = Math.atan2(Math.sin(delta), Math.cos(delta));
      heading += Math.min(1.1, Math.max(-1.1, angle * 1.5)) * Math.min(dt, 0.08);
      field.unitView = id;
      // Keep the helmet and ground contact together at normal zoom. A
      // narrow suit can fill more of the frame than a wide walker.
      const framing = suit ? 1.964 : standing ? 2.33 : 1.95;
      field.distance =
        (span * framing * zoom) /
        Math.min(1, field.camera.aspect * (standing ? 1.72 : 1.04));
      const blockers = [];
      function obstacle(obj, radius, top) {
        const x = obj.x - pose.x,
          z = obj.z - pose.z;
        if (x * x + z * z < (field.distance + radius) ** 2 && top > height)
          blockers.push({ x, z, r: radius, top: top - height });
      }
      for (const node of state.nodes) if (node.remaining) obstacle(node, 1.39 + span * 0.4, 1.68);
      for (const other of state.units) {
        if (other.id === id) continue;
        const body = field.roster[modelSlot(modelKind(other), other.side)];
        const width = rigSpan(body, other.kind);
        const rise = altitude(other.kind) || (body.hover ? width * 0.113 : 0);
        const radius = STATS[other.kind].radius * (width / spans[other.kind]);
        obstacle(other, radius + 0.075, rise + body.high + 0.13);
      }
      const desired = Math.max(0.045, (standing ? 0.14 : 0.35) - tilt);
      const aim = (a) => framingPitch(blockers, heading + a + yaw, field.distance, desired);
      if (cut) {
        let best = Infinity;
        for (const candidate of [
          air ? -0.83 : suit ? 0.51 : 0.73,
          -0.81,
          1.44,
          -1.44,
          1.87,
          -1.87,
          2.35,
          -2.35,
          3.14,
          0,
        ]) {
          const cost = aim(candidate) + Math.abs(candidate) * 0.042 + (candidate ? 0 : 0.24);
          if (cost < best) {
            offset = candidate;
            best = cost;
          }
        }
      }
      const clear = aim(offset);
      boom = cut ? clear : Math.max(clear, boom - 1.65 * dt);
      field.yaw = heading + offset + yaw;
      field.pitch = boom;
      field.pose(pose.x, pose.z, false, height);
      return {
        name,
        caption: (clock.paused ? 'Paused' : 'Live') + '   /   ' + Math.ceil(hp / 10) + ' HP',
        integrity: hp / max,
      };
    },
  };
}
