import { stats } from '../src/mission/state.mjs';
import { catalog } from '../data.mjs';
import { count } from './champions.mjs';
import { footprint, strikeDamage } from './power-techniques.mjs';
import { active, d2, inner, powerState, powerSpec, ticks } from './power-rules.mjs';
import { actor, automaticCommand, cast } from './power-orders.mjs';

export * from './power-rules.mjs';
export { cast, automaticCast, automaticSkill, automaticCommand } from './power-orders.mjs';

const effect = (code, op) => catalog[code].ability.effects.find(e => e.op === op);
const blast = effect('K17', 'radial_damage');
const shield = effect('P17', 'shield');
const clamp = (s, n) => Math.min(s.size - .5, Math.max(.5, n));

export const stunned = (s, u) => s.stuns?.[u.id] > s.tick + 1;
export const rooted = (s, u) => active(s, u.side, u.slot)?.root > s.tick + 1 ||
  active(s, u.side, u.slot, true)?.root > s.tick + 1;
export const silenced = (s, u) => u.hero && rooted(s, u);

export function weaponBonus(s, u, hp) {
  const ward = u.side === 0 && active(s, 1, 3, true);
  if (!ward || d2(ward, u) > ward.radius ** 2) return hp;
  const reduced = Math.min(hp, Math.max(1, Math.round(hp * .75)));
  ward.absorbed += hp - reduced;
  return reduced;
}

function block(s, u, hp) {
  if (!s.shields?.[u.id] || s.shieldExpiry[u.id] <= s.tick + 1) return hp;
  const source = s.shieldSource[u.id];
  const spell = powerState(s, u.side, source % count, source >= count);
  const amount = Math.min(hp, s.shields[u.id]);
  s.shields[u.id] -= amount;
  spell.absorbed += amount;
  return hp - amount;
}

export function damage(s, u, hp, attacker) {
  if (!u.hp) return;
  if (attacker && u.hero === 'K14') {
    const p = active(s, 1, 1) ?? active(s, 1, 1, true);
    if (p) {
      const stopped = Math.round(hp * (p.regular ? .35 : .5));
      p.absorbed += stopped;
      hp -= stopped;
      if (p.regular && (stats(attacker).range <= 2 || [1, 5, 8].includes(attacker.kind)))
        hit(s, p, attacker, 12);
    }
  }
  u.hp = Math.max(0, u.hp - block(s, u, hp));
  if (u.side === s.player) s.lastAlarm = s.time;
  if (!u.hp) s.armies[1 - u.side].kills++;
}

function hit(s, p, u, amount, stun = 0, champion) {
  if (!u.hp) return;
  const hp = u.hp;
  damage(s, u, u.hero ? champion ?? (p.regular ? amount : amount / 2) : amount);
  p.hits++;
  p.damage += hp - u.hp;
  if (!u.hp) p.kills++;
  else if (stun && !u.hero) {
    s.stuns ??= new Int32Array(s.nextId);
    const until = s.tick + 1 + ticks(stun);
    s.stunEnd = Math.max(s.stunEnd, until);
    s.stuns[u.id] = Math.max(s.stuns[u.id], until);
  }
}

function protect(s, p, u, hp) {
  if (!s.shields) {
    // A reflected shockwave can inflict half a point against a hero.
    // Keep the residual shield exact across speculative frame rewinds.
    s.shields = new Float32Array(s.nextId);
    s.shieldExpiry = new Int32Array(s.nextId);
    s.shieldSource = new Uint8Array(s.nextId);
  }
  if (s.shieldExpiry[u.id] > s.tick + 1 && s.shields[u.id] > hp) return;
  s.shields[u.id] = hp;
  s.shieldExpiry[u.id] = p.shieldUntil = s.tick + 1 + ticks(shield.duration_s);
  // Shields only cover allies. Encode the caster slot and skill row
  // together to credit the correct charge after a worker rewind.
  s.shieldSource[u.id] = p.slot + (p.regular ? count : 0);
  p.shielded++;
}

function relocate(s, p, u) {
  if (p.kind === 'P16') {
    p.moved = 0;
    for (const target of p.targets) {
      const v = actor(s, target.id);
      if (!v) continue;
      p.moved++;
      v.x = clamp(s, v.x + p.x - u.x);
      v.z = clamp(s, v.z + p.z - u.z);
    }
  }
  u.x = p.x = clamp(s, p.x);
  u.z = p.z = clamp(s, p.z);
}

function heal(p, u, amount) {
  const restored = Math.min(amount, u.max - u.hp);
  p.healed += restored;
  u.hp += restored;
}

function technique(s, p) {
  const spec = powerSpec(p.side, p.slot, p.regular);
  const contains = footprint(p), before = p.damage;
  const stun = p.count === p.pulses.length ? spec.stun : 0;
  for (const u of s.units) {
    if (!u.hp || !contains(u)) continue;
    if (u.side === p.side) {
      if (spec.heal) heal(p, u, spec.heal);
      if (spec.shield && p.count === 1) protect(s, p, u, spec.shield);
    } else if (spec.damage[p.count - 1]) {
      const air = stats(u).air;
      if (!air || !spec.ground) hit(s, p, u, strikeDamage(p, spec, u, air), stun, spec.champion);
    }
  }
  if (spec.drain) heal(p, s.heroes[p.side][p.slot], Math.floor((p.damage - before) / spec.drain));
}

function impact(s, p) {
  if (p.shape) return technique(s, p);
  const { kind, regular } = p;
  if (regular && p.targets) {
    for (const { id } of p.targets) {
      const u = actor(s, id);
      if (!u) continue;
      if (kind === 'P15') protect(s, p, u, 45);
      else if (kind === 'P13' || kind === 'K13') hit(s, p, u, effect(kind, 'ability_damage').hp);
    }
    return;
  }
  if (regular && kind !== 'P14' && kind !== 'K15') return;
  const dx = p.x - p.fromX, dz = p.z - p.fromZ;
  const length = Math.hypot(dx, dz);
  const cosine = p.angle ? Math.cos(p.angle) : 0, core = p.coreAngle ? Math.cos(p.coreAngle) : 0;
  for (const u of s.units) {
    if (!u.hp) continue;
    const distance = d2(p, u);
    if (u.side === p.side) {
      if (p.count === 1 && (kind === 'P17' || kind === 'P15') && distance <= p.radius ** 2)
        protect(s, p, u, kind === 'P17' ? shield.hp : 90);
      continue;
    }
    if (kind === 'P15' || kind === 'P14' && stats(u).air) continue;
    if (p.angle || p.width) {
      const x = u.x - p.fromX, z = u.z - p.fromZ;
      const along = x * dx + z * dz;
      const square = x * x + z * z;
      if (kind === 'P13') {
        const distance = Math.sqrt(square) * length;
        if (square <= length ** 2 && along >= distance * cosine) hit(s, p, u, along >= distance * core ? 144 : 72);
      } else if (kind === 'K13' && distance <= p.radius ** 2) hit(s, p, u, 192);
      else if (along >= 0 && along <= length ** 2 && Math.abs(dx * z - dz * x) <= p.width * length)
        hit(s, p, u, kind === 'P14' ? 150 : 96, kind === 'P14' ? 1.5 : 0);
      continue;
    }
    if (distance > p.radius ** 2) continue;
    if (kind === 'P17') hit(s, p, u, 32);
    if (kind === 'K17') hit(s, p, u, blast.bands[distance <= inner ** 2 ? 0 : 1].hp);
    if (kind === 'P14') hit(s, p, u, 60, 1);
    if (kind === 'K14') hit(s, p, u, 96 + Math.min(84, p.absorbed));
    if (kind === 'K15') hit(s, p, u, regular ? 20 : distance <= p.innerRadius ** 2 ? 32 : 24);
  }
}

function endPower(p, now) {
  p.cancelled = true;
  p.end = p.expires = now;
}

function advance(s, p, now) {
  if (!p || p.cancelled || now > p.end) return;
  const u = s.heroes[p.side][p.slot];
  if (!u.hp) return endPower(p, now);
  if (p.kind === 'K13' && p.regular) {
    const target = actor(s, p.target);
    if (!target || d2(u, target) > powerSpec(1, 0, true).range ** 2) return endPower(p, now);
    p.x = target.x;
    p.z = target.z;
  }
  if (powerSpec(p.side, p.slot, p.regular).input === 'self') {
    p.x = u.x;
    p.z = u.z;
  }
  if (p.count === p.pulses.length || now < p.pulses[p.count]) return;
  p.count++;
  impact(s, p);
}

export function preparePowers(s) {
  const now = s.tick + 1;
  if (!(s.tick % 10)) {
    const side = 1 - s.player;
    const cmd = automaticCommand(s, side);
    if (cmd) cast(s, side, cmd);
  }
  if (s.stuns && now >= s.stunEnd) s.stuns = null;
  if (s.shields) {
    const owners = s.powers.concat(...s.abilities, ...s.skills);
    if (!owners.some(p => p?.shieldUntil > now)) s.shields = s.shieldExpiry = s.shieldSource = null;
    else if (owners.some(p => p?.shieldUntil === now)) {
      // Only scan when one shield expires while a later pulse is still live.
      for (let i = 1; i < s.nextId; i++) if (s.shieldExpiry[i] <= now) s.shields[i] = 0;
    }
  }
  // The contact grid must see the landing position on the impact tick.
  for (const slot of [1, 3]) {
    const p = s.skills[0][slot], u = s.heroes[0][slot];
    if (p && !p.cancelled && !p.count && u.hp && now >= p.pulses[0]) relocate(s, p, u);
  }
}

export function resolvePowers(s) {
  const now = s.tick + 1;
  for (let side = 0; side < 2; side++) {
    for (let slot = 0; slot < count; slot++) {
      advance(s, powerState(s, side, slot), now);
      advance(s, s.skills[side][slot], now);
    }
  }
}
