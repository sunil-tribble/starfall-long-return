import { DT } from '../src/mission/state.mjs';
import { release } from '../models/armor-casts.mjs';

export const celebration = 3.45 / DT;
const clamp = (t, lo, hi) => Math.max(lo, Math.min(hi, t));
function ease(lo, hi, t) {
  const u = clamp((t - lo) / (hi - lo), 0, 1);
  return u * u * (3 - 2 * u);
}

function swing(e, tick) {
  const strike = e.melee ? e.impact : e.tick;
  // Each weapon already supplies its own timing curves. A second ease
  // here slows down the bowstring precisely as it needs to accelerate.
  return tick < strike
    ? (release * (tick - e.start)) / (strike - e.start)
    : Math.min(1, release + ((1 - release) * (tick - strike) * DT) / 0.7);
}

function react({ motion, actorId }, events, tick) {
  motion.hit = motion.block = motion.dodge = 0;
  for (const e of events) {
    if (e.to !== actorId || e.kind === 'cancelled' || tick < e.tick || tick > e.impact + 14) continue;
    const defense = e.defense ?? e.kind;
    const raise = ease(e.tick, e.impact - 0.3, tick) * (1 - ease(e.impact + 1, e.impact + 11, tick));
    if (defense === 'block') motion.block = raise;
    if (defense === 'evade') motion.dodge = raise * (e.start & 1 ? 1 : -1);
    if (e.kind === 'hit')
      motion.hit = ease(e.impact, e.impact + 2, tick) * (1 - ease(e.impact + 2, e.impact + 13, tick));
  }
}

// Reconstruct the launch from the exact release pose, even when playback
// skips that tick. The arrow keeps this origin as the drawn arm recoils.
function aim(rig, other, e, tick, floor, events, feed) {
  const { hero, sockets, motion, unit } = rig;
  if (rig.launchTick !== e.tick) {
    const at = tick >= e.tick ? feed?.get(e.tick)?.endpoints : null;
    const x = at?.[12 * e.from] ?? e.x,
      z = at?.[12 * e.from + 1] ?? e.z;
    const tx = at?.[12 * e.to] ?? e.tx,
      tz = at?.[12 * e.to + 1] ?? e.tz;
    const dx = tx - x,
      dz = tz - z;
    const foot = floor(x, z);
    const ty = floor(tx, tz) + 0.67 * other.unit.high;
    const rise = 0.5 * 9.81 * ((e.impact - e.tick) * DT) ** 2;
    const pitch = (y, distance) =>
      e.melee ? 0 : clamp(Math.atan2(ty + rise - y, Math.max(0.1, distance)), -0.25, 0.45);
    motion.aim = pitch(foot + 0.85 * unit.high, Math.hypot(dx, dz) - 0.5 * unit.high);
    if (tick < e.tick) return;
    rig.launchTick = e.tick;
    react(rig, events, e.tick);
    hero.position.set(x, foot, z);
    hero.rotation.set(0, Math.atan2(dx, dz), 0);
    for (let i = 0; i < 3; i++) {
      hero.userData.animate((e.tick - 1) * DT, 0, 0, rig.seed, swing(e, e.tick), motion);
      const p = hero.userData.sockets.tip.getWorldPosition(sockets.launch);
      if (e.melee || i === 2) break;
      motion.aim = pitch(p.y, Math.hypot(tx - p.x, tz - p.z));
    }
    rig.launchPitch = motion.aim;
  }
  motion.aim = rig.launchPitch;
}

export function duelPose(rig, other, duel, tick, floor, feed) {
  const { pose, motion } = rig;
  const dx = other.pose.x - pose.x,
    dz = other.pose.z - pose.z;
  if (!rig.fallen || rig.fell !== duel.end) pose.yaw = Math.atan2(dx, dz);
  motion.aim = motion.fall = 0;
  motion.blocked = false;
  motion.separation = Math.hypot(dx, dz);
  motion.targetHeight = other.unit.high;
  motion.victory = duel.end && duel.winner === rig.side ? clamp((tick - duel.end) / celebration, 0, 1) : 0;
  let phase = 0;
  for (const e of duel.events) {
    if (e.from !== rig.actorId || tick < e.start || tick > e.impact + 14 || e.kind === 'cancelled') continue;
    motion.blocked = e.defense === 'block' || e.kind === 'block';
    aim(rig, other, e, tick, floor, duel.events, feed);
    phase = swing(e, tick);
  }
  react(rig, duel.events, tick);
  if (rig.fallen) {
    rig.fell = duel.end;
    const age = (tick - duel.end) * DT;
    motion.fall = clamp(age / 0.9, 0, 1);
    motion.hit = ease(0, 0.11, age) * (1 - ease(0.11, 0.45, age));
  }
  return phase;
}
