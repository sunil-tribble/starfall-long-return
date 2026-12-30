import { DT } from '../src/mission/state.mjs';
import { release } from '../models/armor-casts.mjs';

export const celebration = 3.45 / DT;
const clamp = (t, lo, hi) => Math.max(lo, Math.min(hi, t));
function ease(lo, hi, t) {
  const u = clamp((t - lo) / (hi - lo), 0, 1);
  return u * u * (3 - 2 * u);
}

function swing(e, tick, ready) {
  const strike = e.melee ? e.impact : e.tick;
  // A quick blade can begin another stroke after only six ticks. Finish
  // recovering by the real next draw, so neither hand jumps back to guard.
  const recovery = ready > strike ? Math.min(0.7 / DT, ready - strike) : 0.7 / DT;
  // Each weapon already supplies its own timing curves. A second ease
  // here slows down the bowstring precisely as it needs to accelerate.
  return tick < strike
    ? (release * (tick - e.start)) / (strike - e.start)
    : Math.min(1, release + ((1 - release) * (tick - strike)) / recovery);
}

function react({ motion, actorId }, events, tick) {
  motion.hit = motion.block = motion.dodge = 0;
  motion.shock = motion.brace = motion.recoil = motion.stagger = motion.watch = motion.recover = 0;
  motion.hitSide = 1;
  motion.impactAge = 1;
  for (const e of events) {
    if (e.to !== actorId || e.kind === 'cancelled' || tick < e.start) continue;
    const age = (tick - e.impact) * DT;
    // Once struck, keep the direction for the whole fall. The original
    // impulse is over before the head and trailing hand meet the ground.
    const side = ((e.sequence ?? e.start) + e.side) & 1 ? 1 : -1;
    if (age >= 0 && (e.kind === 'block' || e.kind === 'hit')) {
      motion.hitSide = side;
      motion.impactAge = Math.min(1, age);
    }
    if (tick > e.impact + 14) continue;
    // Look toward the wind-up. Only a recorded defense can move the
    // weapon into a parry or lead the feet into an evasive step.
    const watch = ease(e.start + 4, e.tick, tick) * (1 - ease(0, 0.14, age));
    motion.watch = Math.max(motion.watch, watch);
    if (tick < e.tick) continue;
    const defense = e.defense ?? e.kind;
    const raise = ease(e.tick, e.impact - 0.25, tick) * (1 - ease(0.068, 0.54, age));
    if (defense === 'block') {
      motion.block = raise;
      motion.brace = ease(e.tick, e.impact, tick) * (1 - ease(0.02, 0.218, age));
      motion.recoil = ease(0, 0.051, age) * (1 - ease(0.051, 0.257, age));
    } else if (defense === 'evade') {
      motion.dodge = raise * side;
    } else if (e.kind === 'hit' && age >= 0) {
      // The head follows the chest, then the knees buckle and the rear
      // foot arrests the backward travel. Each impulse has its own decay.
      motion.shock = ease(0, 0.054, age) * (1 - ease(0.054, 0.241, age));
      motion.hit = ease(0, 0.118, age) * (1 - ease(0.118, 0.547, age));
      motion.stagger = ease(0.051, 0.218, age) * (1 - ease(0.218, 0.684, age));
      motion.recover = ease(0.165, 0.329, age) * (1 - ease(0.37, 0.69, age));
    }
  }
}

// Calculate breathing and expression for the sampled instant, including a
// reconstructed release. Frame history would change the shot when seeking.
function effort(motion, phase, event, tick) {
  motion.exchange = event?.sequence ?? 0;
  motion.charged = !!event?.charged;
  motion.fatigue = ease(0, 18, Math.max(0, tick - motion.contact) * DT) *
    (1 - 0.65 * ease(0.2, 0.9, motion.victory));
  motion.anticipation = ease(0.012, 0.183, phase) * (1 - ease(0.214, 0.414, phase));
  motion.hold = ease(0.365, 0.511, phase) * (1 - ease(0.616, 0.692, phase));
  motion.strain = ease(0.263, 0.549, phase) * (1 - ease(release, 0.691, phase));
  motion.exhale = ease(release, 0.681, phase) * (1 - ease(0.733, 0.94, phase));
}

// Reconstruct the launch from the exact release pose, even when playback
// skips that tick. The arrow keeps this origin as the drawn arm recoils.
function aim(rig, other, e, tick, floor, events, feed) {
  const { hero, sockets, motion, unit } = rig;
  // Anticipate the anchor using the same posed arrow as the actual shot.
  // Keep the preview separate from the previous missile still in flight.
  const preview = tick < e.tick;
  if ((preview ? rig.drawTick : rig.launchTick) !== e.tick) {
    const at = preview ? null : feed?.get(e.tick)?.endpoints;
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
    if (preview && e.melee) return;
    const origin = preview ? (rig.preview ??= sockets.launch.clone()) : sockets.launch;
    effort(motion, swing(e, e.tick), e, e.tick);
    react(rig, events, e.tick);
    hero.position.set(x, foot, z);
    hero.rotation.set(0, Math.atan2(dx, dz), 0);
    for (let i = 0; i < 3; i++) {
      hero.userData.animate((e.tick - 1) * DT, 0, 0, rig.seed, swing(e, e.tick), motion, undefined, !e.melee);
      const p = hero.userData.sockets.tip.getWorldPosition(origin);
      if (e.melee || i === 2) break;
      motion.aim = pitch(p.y, Math.hypot(tx - p.x, tz - p.z));
    }
    if (preview) {
      rig.drawTick = e.tick;
      rig.drawPitch = motion.aim;
    } else {
      rig.launchTick = e.tick;
      rig.launchPitch = motion.aim;
    }
  }
  motion.aim = preview ? rig.drawPitch : rig.launchPitch;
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
  motion.contact = duel.contact || duel.start || 0;
  let shot;
  for (const e of duel.events) {
    if (e.from !== rig.actorId || tick < e.start || tick > e.impact + 14) continue;
    if (e.kind === 'cancelled') {
      // A defeated archer is interrupted in the draw. Hold that posture
      // until the falling rig takes the weight, without emitting a shot.
      if (rig.fallen && duel.end < e.tick) {
        phase = swing(e, duel.end);
        shot = e;
      }
      continue;
    }
    motion.blocked = e.defense === 'block' || e.kind === 'block';
    aim(rig, other, e, tick, floor, duel.events, feed);
    phase = swing(e, tick, duel.ready?.[rig.side]);
    shot = e;
  }
  effort(motion, phase, shot, tick);
  react(rig, duel.events, tick);
  if (rig.fallen) {
    rig.fell = duel.end;
    const age = (tick - duel.end) * DT;
    motion.fall = clamp(age / 0.9, 0, 1);
    motion.hit = ease(0, 0.11, age) * (1 - ease(0.11, 0.45, age));
    motion.strain *= 1 - motion.fall;
  }
  return phase;
}
