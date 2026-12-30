import { DT, SIZE, dist, find } from './src/mission/state.mjs';
import { tacticsOrder, tacticsTick, trafficTable } from './src/mission/tactics.mjs';
import { rules } from './data.mjs';
import { aiTick } from './sim-ai.mjs';
import { economyOrder, economyTick, emit, initEconomy, profiles } from './sim-economy.mjs';
import {
  autoCast, canFire, canMove, cancelHealing, cancelSkill, castSkill, reach, speed, tickSkills, visible, volley,
} from './skills.mjs';

export { DT, SIZE, dist, find, visible };
export { placement, quote, spawn, supply } from './sim-economy.mjs';

function contact(a, b) {
  // The archive measures weapon ranges center to center. Keep the full
  // structure footprint for friendly traffic, but let a hostile melee unit
  // reach its target's center ring even for a one-tile weapon.
  const gap = a.radius + b.radius;
  if (a.side === b.side || a.structure === b.structure) return gap;
  const unit = a.structure ? b : a;
  return unit.targets.includes('building') ? Math.min(gap, unit.range - 0.3) : gap;
}

const battle = {
  traffic: trafficTable(profiles, contact),
  canHit: (u, v) => u.profile.targets.includes(v.profile.layer),
  huntsAir: (u) => u.profile.targets.length === 1 && u.profile.targets[0] === 'air',
  targetable: (s, u) => visible(s, u, 1 - u.side),
  canFire, canMove, speed, range: reach, volley,
  escort(s, u, order) {
    // Unarmed supports travel with an attack formation but wait behind
    // the nearest engaged ally instead of charging through the line.
    if (u.ultimate) return order;
    let closest, distance = Infinity;
    for (const ally of s.units) {
      if (ally.side !== u.side || !ally.focus || ally.worker || ally.hp <= 0) continue;
      const d = dist(u, ally);
      if (d < distance) { closest = ally; distance = d; }
    }
    if (!closest || distance > 9) return order;
    return distance > 2.5 ? closest : undefined;
  },
};

export function create(player = 0, options = {}) {
  const s = {
    player, tick: 0, time: 0, nextId: 1, ticket: 0, winner: null,
    units: [], shots: [], events: [], skillFX: [], drops: [],
    ai: options.ai ?? true, autoSkills: options.autoSkills ?? true, difficulty: options.difficulty ?? 'normal',
    campaign: options.campaign ?? null, large: !!options.large,
  };
  initEconomy(s, options);
  return s;
}

function issue(s, ids, cmd, side) {
  if (s.winner != null) return 'The battle has ended.';
  const selected = [...new Set(ids)].map((id) => find(s, id)).filter((u) => u?.side === side);
  if (!selected.length) return 'Select a friendly unit.';
  if (['train', 'cancel', 'research', 'build', 'gather'].includes(cmd.type))
    return economyOrder(s, selected, cmd, side);
  if (['skill', 'ultimate', 'cancelSkill'].includes(cmd.type)) {
    const caster = cmd.type === 'ultimate'
      ? selected.find((u) => u.code === rules.heroes.ultimates.caster_by_side['PK'[side]])
      : selected.find((u) => !u.structure);
    return castSkill(s, caster, cmd);
  }
  const mobile = selected.filter((u) => !u.structure);
  if (!mobile.length && (cmd.type === 'rally' || cmd.type === 'move') &&
      [cmd.x, cmd.z].every((n) => Number.isFinite(n) && n >= 0 && n <= SIZE)) {
    for (const u of selected) u.rally = { type: 'move', x: cmd.x, z: cmd.z };
    return null;
  }
  if (!mobile.length) return 'Select troops or a builder.';
  if (cmd.type === 'attack') {
    const target = find(s, cmd.target);
    if (!target || target.side === side || !visible(s, target, side)) return 'Choose a visible enemy.';
    if (!mobile.some((u) => battle.canHit(u, target)))
      return target.air ? 'Select a unit that can hit aircraft.' : 'Select a ground weapon.';
  }
  const error = tacticsOrder(s, mobile.map((u) => u.id), cmd, battle);
  if (error) return error;
  for (const u of mobile) {
    // An army advance permits supporting casts. An explicit destination,
    // focus target or waypoint chain remains under the player's control.
    if (cmd.army && cmd.type === 'assault' && !cmd.append) u.order.army = true;
    if (cmd.type === 'stop') cancelSkill(s, u);
    else if (cmd.type !== 'hold' && cmd.type !== 'attack') cancelHealing(u);
  }
  return null;
}

export function order(s, ids, cmd) {
  return issue(s, ids, cmd, s.player);
}

export function enemyOrder(s, ids, cmd) {
  return issue(s, ids, cmd, 1 - s.player);
}

function resolve(s) {
  for (const [, id] of s.shots) {
    const target = find(s, id);
    if (!target || !(target.worker || target.structure)) continue;
    const a = s.armies[target.side];
    if (s.time < a.nextWarning) continue;
    emit(s, 'underAttack', target);
    a.nextWarning = s.time + 8;
  }
  let count = 0;
  for (const u of s.units) {
    if (u.hp > 0) {
      s.units[count++] = u;
      continue;
    }
    cancelSkill(s, u);
    s.armies[1 - u.side].kills++;
    if (u.hero) s.armies[u.side].returns[u.code] = s.time + rules.heroes.return.wait_after_death_s;
    // Effects consult the death record after the actor leaves the field.
    // A hidden casualty must still require a detector at its last position.
    emit(s, 'death', u, u.cloakUntil > s.time ? { cloakUntil: u.cloakUntil } : undefined);
  }
  s.units.length = count;
  // Story victories resolve against the day's objective. On the ninth
  // day Bhishma must survive even if the Kaurava Citadel falls.
  if (s.campaign?.story) return;
  const alive = s.armies.map((a) => find(s, a.base));
  if (alive[0] && alive[1]) return;
  s.winner = alive[0] ? 0 : alive[1] ? 1 : -1;
  emit(s, 'win', alive[s.winner] ?? { side: -1 });
}

export function step(s, control) {
  if (s.winner != null || s.paused) return;
  s.tick++;
  s.time = s.tick * DT;
  s.events = [];
  s.shots = [];
  tickSkills(s, DT);
  if (s.ai) {
    aiTick(s, 1 - s.player, issue);
    if (s.ai === 'both') aiTick(s, s.player, issue);
  }
  // A story mission directs its enemy separately. Theater and the
  // prologue already run the entire AI for both armies.
  if (s.ai !== 'both' && s.autoSkills && s.tick % 10 === 0) autoCast(s, control);
  economyTick(s);
  tacticsTick(s, battle);
  resolve(s);
}
