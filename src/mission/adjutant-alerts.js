import { COST, supply, workerStatus } from './economy.js';

export const alerts = {
  citadel: 'Our Citadel is under fire.',
  critical: 'Citadel hull critical. Fall back!',
  convoy: 'Transport under fire. Cover it!',
  wave: 'Enemy wave inbound. Check your map.',
  flanks: 'Multiple enemy columns inbound.',
  supply: 'Supply full. Build an outpost.',
  stalled: 'Mining stopped. Assign a Forager.',
  idle: 'Foragers standing by for orders.',
  tier2: 'Raiders and Oracles unlocked.',
  tier3: 'Bastion and Auriga unlocked.',
};

function advice(s) {
  const { minerals, gas, idle, building, queued } = workerStatus(s);
  if (!minerals && !gas && !idle) return null;
  const mineable = s.nodes.some((n) => n.remaining > 0);
  if (mineable && !minerals && !gas && !building && !queued) return 'stalled';
  const outpost = COST[6];
  const { used, cap } = supply(s);
  if (
    used >= cap &&
    s.minerals >= outpost.minerals &&
    s.gas >= outpost.gas &&
    s.duration - s.time > outpost.seconds &&
    !s.units.some((u) => !u.side && u.kind === 6 && u.building)
  )
    return 'supply';
  return mineable && idle >= 2 ? 'idle' : null;
}

function snapshot(s, hulls) {
  // The alarm also fires on a lethal shot. Only ask for cover if a transport
  // that took damage since the last rendered frame still needs an escort.
  let hit = false;
  for (const u of s.units) {
    if (!u.convoy || u.shielded) continue;
    if (u.hp < (hulls.get(u.id) ?? u.max)) hit = true;
    hulls.set(u.id, u.hp);
  }
  const home = s.units.find((u) => u.core && !u.side);
  return {
    hit,
    time: s.time,
    critical: home && home.hp < home.max * 0.35,
    citadel: s.lastAlarm,
    convoy: s.objective?.lastAlarm,
    wave: s.wave,
    route: s.waveRoute,
    tier: s.tier,
  };
}

// A checkpoint already contains its last alarms, active problems and completed research.
// Keep all speech history outside the simulation and only react to subsequent changes.
export function monitor(s) {
  const hulls = new Map();
  let previous = snapshot(s, hulls);
  let issue = advice(s),
    due = Infinity,
    check = s.time + 1,
    quietUntil = 0;
  const ready = {};

  return function poll(s) {
    if (s.result || s.time <= previous.time) return null;
    const before = previous;
    const now = snapshot(s, hulls);
    previous = now;
    // The game repeats its HUD alarm every 15 seconds during sustained fire.
    // Speak once per engagement, with a separate escalation at the red hull mark.
    let key;
    if (now.critical && !before.critical) key = 'critical';
    else if (now.citadel - before.citadel >= 30) key = 'citadel';
    else if (now.hit && now.convoy - before.convoy >= 30) key = 'convoy';
    if (key) {
      quietUntil = s.time + 18;
      return { key, urgent: true };
    }

    // Launch immediately schedules the next route, so use the one just advertised.
    if (now.wave > before.wave) key = before.route?.includes('+') ? 'flanks' : 'wave';
    if (key && s.time < (ready[key] ?? 0)) key = null;
    if (!key && now.tier > before.tier) key = 'tier' + now.tier;

    if (s.time >= check) {
      check = s.time + 1;
      const current = advice(s);
      if (current !== issue) {
        issue = current;
        due = s.time + 12;
      }
      if (!key && issue && s.time >= Math.max(due, quietUntil, ready[issue] ?? 0)) {
        key = issue;
        due = Infinity;
      }
    }
    if (!key || s.time < quietUntil) return null;
    ready[key] = s.time + 90;
    quietUntil = s.time + 12;
    return { key, urgent: false };
  };
}
