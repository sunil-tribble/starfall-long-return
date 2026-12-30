import { catalog } from '../data.mjs';
import { stats } from '../src/mission/state.mjs';
import { champions, count } from './champions.mjs';
import { ticks, d2, powerSpec, powerTarget, powerState, powerError, active } from './power-rules.mjs';

const clamp = (s, n) => Math.min(s.size - .5, Math.max(.5, n));
const delays = {
  P17: catalog.P17.ability.pulse_offsets_s,
  K17: [catalog.K17.ability.channel_s],
  K15: [2, 3, 4, 5],
};

// Permanent IDs stay ordered as ranks close up after casualties. Looking up
// one aimed soldier this way avoids scanning 150k actors each windup frame.
export function actor(s, id) {
  let lo = 0, hi = s.units.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1, u = s.units[mid];
    if (u.id === id) return u.hp > 0 ? u : null;
    if (u.id < id) lo = mid + 1;
    else hi = mid;
  }
  return null;
}

// Only command mode supplies an eligibility mask. Individual orders keep
// ownership of a champion until arrival, a dead target or a new order.
export function canAutoCast(s, u, mask) {
  if (mask == null) return true;
  if (!(mask & (1 << u.slot))) return false;
  const { manual, type, target } = u.order;
  return !manual || (type === 'attack' && !actor(s, target));
}

function nearest(s, u, spec, point, auto) {
  const enemy = spec.code === 'P13' || spec.code === 'K13';
  const count = catalog[spec.code].ability.target.max_targets ?? 1;
  const radius = spec.code === 'K13' ? spec.range : spec.radius;
  const targets = [];
  for (const v of s.units) {
    if (v.hp <= 0 || (v.side !== u.side) !== enemy || v === u && spec.code !== 'P15') continue;
    // An automatic passage must also respect the orders of its passengers.
    if (auto != null && spec.code === 'P16' &&
        (v.order.type === 'hold' || (v.hero && !canAutoCast(s, v, auto)))) continue;
    if (d2(u, v) > radius ** 2) continue;
    const d = d2(point, v);
    let i = targets.length;
    while (i && targets[i - 1].d > d) i--;
    if (i >= count) continue;
    targets.splice(i, 0, { id: v.id, x: v.x, z: v.z, d });
    if (targets.length > count) targets.pop();
  }
  return targets;
}

function timing(start, spec, regular) {
  if (spec.offsets) {
    const pulses = spec.offsets.map(t => start + ticks(t)), end = pulses.at(-1);
    return { start, pulses, end, root: pulses[0], expires: spec.shield ? pulses[0] + ticks(6) : end };
  }
  const { code } = spec;
  const offsets = regular ? code === 'K13' ? [1.5] : code === 'K15' ? delays.K15 : [0]
    : delays[code] ?? [2];
  const pulses = offsets.map(t => start + Math.max(1, ticks(t)));
  const duration = regular ? catalog[code].ability.duration_s ?? (code === 'K14' ? catalog.K14.ability.effects[0].duration_s : 0) : 0;
  const end = Math.max(pulses.at(-1), start + ticks(duration));
  const root = regular && code !== 'K13' ? start : pulses[0];
  const expires = code === 'P15' ? pulses[0] + ticks(6) : end;
  return { start, pulses, end, root, expires };
}

export function cast(s, side, cmd) {
  const slot = cmd.slot ?? 3;
  if (!Number.isInteger(slot) || slot < 0 || slot >= count) return 'Choose a champion.';
  if (cmd.type === 'cancelPower') {
    const p = cmd.regular == null ? active(s, side, slot) ?? active(s, side, slot, true)
      : active(s, side, slot, !!cmd.regular);
    if (!p) return 'No active power.';
    p.cancelled = true;
    p.end = p.expires = s.tick + 1;
    return null;
  }
  const regular = cmd.type === 'skill';
  const error = powerError(s, side, slot, regular);
  if (error) return error;
  const u = s.heroes[side][slot], spec = powerSpec(side, slot, regular);
  const { code, range, radius } = spec;
  const { x, z } = powerTarget(s, u, spec, cmd);
  if (range && (![cmd.x, cmd.z].every(n => Number.isFinite(n) && n >= 0 && n <= s.size) ||
      d2(u, cmd) > range * range + 1e-8)) return 'Aim inside ' + champions[side][slot].name + '’s range ring.';
  const length = Math.hypot(x - u.x, z - u.z);
  const line = spec.halfAngle > 0 || (spec.halfWidth > 0 && spec.shape !== 'cross');
  if ((line || code === 'P16') && length < 1e-6) return 'Choose a direction away from the caster.';
  // Orders can be issued on the same paused frame and replayed by either
  // worker. Store intent here. Only a committed step may change the ranks.
  const start = s.tick + 1;
  const p = {
    kind: code, regular, side, slot, caster: u.id, x, z, fromX: u.x, fromZ: u.z,
    radius, innerRadius: spec.innerRadius ?? 0, ready: start + ticks(spec.cooldown),
    ...timing(start, spec, regular), count: 0, hits: 0, kills: 0, damage: 0,
    shielded: 0, absorbed: 0, cancelled: false,
  };
  if (spec.shape) {
    p.shape = spec.shape;
    p.healed = 0;
  }
  if (line || spec.shape === 'cross') {
    p.width = spec.halfWidth;
    p.angle = spec.halfAngle;
    p.coreAngle = spec.coreAngle ?? 0;
  }
  if (regular && ['P13', 'P15', 'P16', 'K13'].includes(code)) {
    p.targets = nearest(s, u, spec, code === 'K13' ? cmd : u, cmd.auto);
    if (!p.targets.length && code !== 'P16') return 'No target in range.';
    if (code === 'K13') {
      const target = p.targets[0];
      p.target = target.id;
      p.x = target.x;
      p.z = target.z;
    }
  }
  if (regular) s.skills[side][slot] = p;
  else if (slot === 3) s.powers[side] = p;
  else s.abilities[side][slot] = p;
  return null;
}

// Bin the front line once per cast. Distance-weighted voting keeps the
// epicenter inside reach when the densest file straddles the aim circle.
function aim(s, u, spec, type) {
  const cmd = { type, slot: u.slot };
  if (!spec.range) return cmd;
  // Confront Vishvarupa at the place of invocation. The marked point
  // remains fixed for four seconds, giving Krishna a chance to escape.
  const rival = spec.code === 'K17' && active(s, 0);
  if (rival && d2(u, rival) <= spec.range ** 2) {
    // Keep the missile clear of the transformed hero's silhouette while
    // placing him inside the severe blast. At max range, draw the mark
    // back along the line of sight just enough to stay in casting range.
    const distance = Math.sqrt(d2(u, rival)), offset = spec.innerRadius - .5;
    const back = Math.max(0, (distance ** 2 + offset ** 2 - spec.range ** 2) / (2 * (distance || 1)));
    const across = Math.sqrt(offset ** 2 - back ** 2);
    const angle = Math.atan2(rival.x - u.x, rival.z - u.z);
    const dx = Math.sin(angle), dz = Math.cos(angle);
    for (const lateral of [across, -across]) {
      const x = rival.x + lateral * dz - back * dx, z = rival.z - lateral * dx - back * dz;
      if (x >= 0 && x <= s.size && z >= 0 && z <= s.size) return { ...cmd, x, z };
    }
  }
  const support = spec.heal && !spec.damage[0];
  const width = Math.max(12, spec.radius / 2);
  const cells = Math.ceil(s.size / width), votes = new Uint32Array(cells * cells);
  const limit = (spec.range + width) ** 2;
  for (const v of s.units) {
    if (v.hp <= 0 || (support ? v.side !== u.side : v.side === u.side) || d2(u, v) > limit) continue;
    if (spec.ground && stats(v).air) continue;
    const ix = Math.floor(v.x / width), iz = Math.floor(v.z / width);
    const priority = support ? (spec.shield ? 1 : 0) + Math.ceil(v.max - v.hp) :
      spec.champion && v.hero ? 500 : 1;
    votes[iz * cells + ix] += priority;
  }
  let score = 0;
  for (let i = 0; i < votes.length; i++) {
    if (!votes[i]) continue;
    const dx = (i % cells + .5) * width - u.x, dz = (Math.floor(i / cells) + .5) * width - u.z;
    const r = Math.hypot(dx, dz);
    const weight = votes[i] / (1 + Math.max(0, r - spec.range) / width);
    if (weight <= score || r < .001) continue;
    // Center one edge of the annulus on the winning file, never the hole.
    const offset = spec.shape === 'ring' ? (spec.radius + spec.innerRadius) / 2 : 0;
    const factor = Math.min(r - offset, spec.range - .01) / r;
    cmd.x = clamp(s, u.x + dx * factor);
    cmd.z = clamp(s, u.z + dz * factor);
    score = weight;
  }
  return score ? cmd : undefined;
}

export function automaticCast(s, side, slot = 3) {
  const spec = powerSpec(side, slot);
  if (!spec || (s.duel && !s.duel.end) || s.tick - (s.duelDelay || 0) < ticks(spec.at) || powerError(s, side, slot)) return;
  const u = s.heroes[side][slot];
  if (actor(s, u.id)) return aim(s, u, spec, 'ultimate');
}

export function automaticSkill(s, side, slot = 3) {
  const signature = powerSpec(side, slot), spec = powerSpec(side, slot, true);
  if ((s.duel && !s.duel.end) || powerError(s, side, slot, true)) return;
  const u = s.heroes[side][slot];
  // Save the formation-changing leap and passage until after the matching
  // divine cast. A regular action never delays a planned camera beat.
  const divine = powerState(s, side, slot);
  if (divine && s.tick + 1 < divine.end + ticks(1)) return;
  const elapsed = s.tick - (s.duelDelay || 0);
  if (!divine && (slot >= 4 || ticks(signature.at - 6) <= elapsed || spec.code === 'P14' || spec.code === 'P16')) return;
  if (elapsed < ticks(6 + 1.5 * slot) || !actor(s, u.id)) return;
  const cmd = aim(s, u, spec, 'skill');
  if (!cmd) return;
  if (spec.code === 'P13' || spec.code === 'K13') {
    if (!s.units.some(v => v.side !== side && v.hp > 0 && d2(v, u) <= (spec.range || spec.radius) ** 2)) return;
  }
  return cmd;
}

export function automaticCommand(s, side, auto) {
  if (s.duel && !s.duel.end) return;
  for (let slot = 0; slot < count; slot++) {
    if (!canAutoCast(s, s.heroes[side][slot], auto)) continue;
    const cmd = automaticCast(s, side, slot);
    if (cmd) return cmd;
  }
  for (let slot = 0; slot < count; slot++) {
    const u = s.heroes[side][slot];
    if (!canAutoCast(s, u, auto)) continue;
    if (auto != null && u.order.type === 'hold' && (u.hero === 'P14' || u.hero === 'P16')) continue;
    const cmd = automaticSkill(s, side, slot);
    if (cmd && auto != null && u.hero === 'P16') cmd.auto = auto;
    if (cmd) return cmd;
  }
}
