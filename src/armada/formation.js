import { design, factions, mobile } from './catalog.js?v=253a7bcc1355';
import { cycle, flightSample, gait, idlePosition, motionSample, strideEffort, stridePosition, strideSeed } from './locomotion.js?v=75c0b4e45e43';

const tau = 2 * Math.PI;
const styles = factions.map((_, faction) => {
  const row = [];
  for (const kind of mobile) {
    const unit = design(kind, faction);
    const idle = motionSample(unit, 0, 1, { speed: 0, grand: true });
    const floating = unit.air || (faction === 2 && (kind === 0 || kind === 1 || kind === 8));
    row[kind] = { unit, floating, profile: gait[faction][kind], breathing: idle.breath / tau };
  }
  return row;
});

export const speedLane = (drive, run) => drive > 0.81 ? 3 : drive > 0.44 ? 2 : run > 0.22 ? 1 : 0;
export const formationLength = (frame) => 12 * Math.ceil(frame.live.order.length / 512) * 512;

// Three contiguous RGBA texels per permanent actor ID. An empty slot
// marks a death even when the output previously held a living actor.
export function fillFormationPoses(frame, out) {
  const { size, roster, order, coords, details } = frame.live;
  const data = frame.steering.data, tick = frame.t;
  const action = {}, pose = {};
  for (let id = 0; id < out.length / 12; id++) {
    if (!order[id]) out[id * 12 + 9] = -1;
  }
  for (let i = 0; i < size; i++) {
    const id = details[4 * i];
    const spec = roster[id];
    const { unit, floating, profile, breathing } = styles[spec.faction][spec.kind];
    const p = 12 * i, k = 12 * id;
    const drive = data[p + 9], steer = data[p + 8], travel = data[p + 6];
    let phase, lane;
    out[k] = coords[2 * i];
    out[k + 1] = coords[2 * i + 1];
    if (floating) {
      pose.bank = data[p + 1];
      pose.drive = drive;
      pose.steer = steer;
      pose.travel = travel;
      pose.load = data[p + 11];
      flightSample(unit, id, tick, pose, action);
      lane = speedLane(drive, action.run);
      phase = action.beat / tau;
      out[k + 2] = data[p] + action.yaw;
      out[k + 4] = action.pitch;
      out[k + 5] = action.roll;
      out[k + 6] = action.heave;
    } else {
      lane = speedLane(drive, strideEffort(drive, steer));
      const seed = strideSeed(id);
      phase = lane && profile
        ? stridePosition(profile, travel / unit.span, data[p + 7], seed, true)
        : idlePosition(tick, breathing, seed);
      out[k + 2] = data[p];
      out[k + 4] = out[k + 5] = out[k + 6] = 0;
    }
    // Stay on this speed lane when a cycle just under 1 rounds to float32.
    out[k + 3] = lane + Math.min(1 - 2 ** -22, cycle(phase));
    out[k + 7] = data[p + 5];
    out[k + 8] = Math.min(65535, data[p + 4]);
    out[k + 9] = details[4 * i + 1] / spec.max;
    out[k + 10] = out[k + 11] = 0;
  }
  return out;
}
