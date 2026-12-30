import { DT } from '../src/mission/state.mjs';
import { active, damage, stunned, weaponBonus } from './powers.mjs';

export const formationPace = .06;
const ledger = u => ({ hits: 0, damage: 0, blocks: 0, evades: 0, hp: u.hp });
const melee = u => u.profile.range <= 2;
const reach = u => u.profile.range * (melee(u) ? 1 : 1.8);
const pair = s => s.duel.slots.map((slot, side) => s.heroes[side][slot]);
const clamp = (s, x) => Math.max(.5, Math.min(s.size - .5, x));

export function duelError(s, side, slot) {
  if (s.duel && !s.duel.end) return 'Finish the current duel first.';
  const u = Number.isInteger(slot) && s.heroes[side]?.[slot];
  if (!u) return 'Choose two champions.';
  if (!u.hp) return 'Choose a living champion.';
  if (!u.profile.damage) return 'Choose an armed champion.';
  if (active(s, side, slot) || active(s, side, slot, true)) return 'Wait until the current power ends.';
  return null;
}

// A challenge changes who steers these two actors. Keep their formation
// orders, including any issued during the duel, for when they disengage.
export function challenge(s, cmd, record) {
  if (cmd.type === 'breakDuel') {
    if (!s.duel || s.duel.end) return 'There is no duel to break.';
    finish(s, pair(s), 'broken', record);
    return null;
  }
  const slots = s.player ? [cmd.rival, cmd.slot] : [cmd.slot, cmd.rival];
  const error = duelError(s, 0, slots[0]) || duelError(s, 1, slots[1]);
  if (error) return error;
  const actors = slots.map((slot, side) => s.heroes[side][slot]);
  // A revised pairing during the first three seconds still meets on
  // the open plain. Carry forward time already lost by the main ranks.
  const delay = s.duel?.delay ?? 0;
  s.duel = {
    start: s.tick + 1, side: s.player, slots, ids: actors.map(u => u.id),
    phase: 'approach', contact: 0, end: 0, winner: null, reason: '', outside: false,
    range: Math.min(...actors.map(reach)), events: [], stats: actors.map(ledger),
    ready: [], attacks: [0, 0], opening: s.time < 3, priorDelay: delay, delay,
  };
  return null;
}

function finish(s, actors, reason, record) {
  const d = s.duel;
  d.end = s.tick + 1;
  d.phase = 'ended';
  d.reason = reason;
  const survivor = actors.find(u => u.hp);
  if (reason !== 'broken' && survivor) d.winner = survivor.side;
  for (const e of d.events) if (e.kind === 'pending') e.kind = 'cancelled';
  for (const u of actors) {
    u.focus = undefined;
    record?.(u);
  }
}

// Use the same ground collision grid and steering as all other actors.
// Rush over long distances, then circle at a separation both can strike at.
export function duelGoal(s, u) {
  const d = s.duel, v = s.heroes[1 - u.side][d.slots[1 - u.side]];
  u.focus = v.id;
  u.cooldown = Math.max(0, u.cooldown - DT);
  const elapsed = (s.tick + 1 - d.contact) * DT;
  if (!d.contact) {
    // A reserve needs time to ride out from behind the elephants. Meet
    // on the open plain instead of charging into the slower rival's ranks.
    const center = s.size / 2;
    const x = d.opening ? center : v.x;
    const z = d.opening ? center + (u.side ? -1 : 1) * d.range * .42 : v.z;
    const distance = Math.hypot(u.x - x, u.z - z);
    return { x, z, duelSpeed: distance > 14 ? 3.8 : 1 };
  }
  const angle = d.bearing + .32 * Math.sin(.82 * elapsed);
  const radius = (u.side ? -1 : 1) * d.range * .48;
  return {
    x: clamp(s, d.x + radius * Math.sin(angle)),
    z: clamp(s, d.z + radius * Math.cos(angle)), duelSpeed: 1,
  };
}

function draw(d, u, v, now) {
  const side = u.side;
  const tick = now + 20;
  d.events.push({
    start: now, tick, impact: tick + (melee(u) ? 3 : 11), side, from: u.id, to: v.id,
    charged: false, decisive: false,
    melee: melee(u),
    kind: 'pending', defense: null, damage: 0, sequence: d.attacks[side]++,
  });
  // A wounded challenger regains stance one tick sooner. Both armies can
  // take the initiative, and arrows already in flight keep their timing.
  const recovery = side === d.side && u.hp < u.max * .4 ? 7 : 8;
  const interval = Math.max(21, Math.round(u.profile.period / DT) + recovery);
  d.ready[side] = now + interval;
  u.cooldown = interval * DT;
}

// Guards and sidesteps have different phases for each opponent and start
// time. Record the defense on release so poses can anticipate the impact.
function release(d, e, u, v) {
  const guard = (d.start + v.id + u.id * 3 + e.sequence * 3 + e.side * 5) % 8;
  e.defense = guard === 0 ? 'evade' : guard === 3 ? 'block' : null;
}

// A frame shows positions after movement and collision correction. Sampling
// at attack selection would put both endpoints one step behind the archers.
export function placeDuelShots(s) {
  const d = s.duel, now = s.tick + 1;
  for (const e of d.events) {
    if (e.start !== now && e.tick !== now) continue;
    const u = s.heroes[e.side][d.slots[e.side]], v = s.heroes[1 - e.side][d.slots[1 - e.side]];
    e.x = u.x;
    e.z = u.z;
    e.tx = v.x;
    e.tz = v.z;
  }
}

function strike(s, e, u, v) {
  const { stats } = s.duel;
  if (Math.hypot(u.x - v.x, u.z - v.z) > reach(u) + .35) e.defense = 'evade';
  if (!e.defense) {
    const hp = v.hp;
    const power = weaponBonus(s, u, u.profile.damage);
    damage(s, v, Math.max(1, power - v.profile.armor), u);
    e.damage = hp - v.hp;
  }
  e.kind = e.defense || (e.damage ? 'hit' : 'block');
  if (e.kind === 'hit') {
    stats[u.side].damage += e.damage;
    stats[u.side].hits++;
  } else if (e.kind === 'block') stats[v.side].blocks++;
  else stats[v.side].evades++;
}

// Resolve after normal volleys and spells. Neither combatant is shielded
// from the battlefield. The usual casualty pass owns removal and scoring.
export function resolveDuel(s) {
  const d = s.duel, actors = pair(s), [a, b] = actors;
  const now = s.tick + 1;
  s.duelDelay++;
  if (d.opening) d.delay = d.priorDelay + Math.round((now - d.start) * (1 - formationPace));
  d.outside = !a.hp || !b.hp;
  if (!d.outside && !d.contact && Math.hypot(a.x - b.x, a.z - b.z) <= d.range + .05) {
    d.contact = now;
    d.phase = 'engaged';
    d.x = (a.x + b.x) * .5;
    d.z = (a.z + b.z) * .5;
    d.bearing = Math.atan2(a.x - b.x, a.z - b.z);
    d.ready = actors.map(u => now + Math.max(Math.ceil(u.cooldown / DT), u.side === d.side ? 0 : 11));
  }
  if (!d.outside && d.contact) {
    while (d.events.length && d.events[0].impact + 24 < now) d.events.shift();
    for (const u of actors) {
      if (now >= d.ready[u.side] && !stunned(s, u)) draw(d, u, actors[1 - u.side], now);
    }
    for (const e of d.events) {
      if (e.kind !== 'pending') continue;
      const u = actors[e.side], v = actors[1 - e.side];
      // A previous shot can land during the next draw. Keep the cue live
      // until release, then freeze it for the flight, lens and sound mix.
      if (now <= e.tick) {
        const strike = Math.max(1, u.profile.damage - v.profile.armor);
        e.charged = v.hp <= 2 * strike;
        e.decisive = v.hp <= strike;
      }
      if (e.tick === now) {
        if (stunned(s, u)) e.kind = 'cancelled';
        else release(d, e, u, v);
      }
      if (e.impact === now) strike(s, e, u, v);
    }
  }
  for (const u of actors) d.stats[u.side].hp = u.hp;
  if (!a.hp || !b.hp) finish(s, actors, a.hp || b.hp ? 'fallen' : 'draw');
}
