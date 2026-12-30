import { SIZE, dist, find } from './src/mission/state.mjs';
import { catalog, rules } from './data.mjs';

const { vision, combat } = rules;
const EPS = 1e-8;
const skill = (code) => catalog[code].ability;
const effect = (code, op) => skill(code).effects.find((item) => item.op === op);
const within = (a, b, r) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2 <= r * r + EPS;
const active = (s, until) => until > s.time + EPS;
const clamp = (value) => Math.max(0, Math.min(SIZE, value));
const nearest = (p) => (a, b) => dist(a, p) - dist(b, p) || a.id - b.id;

export function visible(s, u, side = s.player) {
  if (u.hp <= 0) return false;
  if (u.side === side) return true;
  const detector = vision.cloak_detection;
  const cloaked = active(s, u.cloakUntil);
  return s.units.some((ally) => {
    if (ally.side !== side || ally.hp <= 0 || ally.building) return false;
    if (cloaked) return detector.sources.includes(ally.code) && within(ally, u, detector.radius_tiles);
    return within(ally, u, ally.structure ? vision.building_tiles : vision.unit_tiles);
  });
}

function accepts(side, caster, target, u) {
  return u.hp > 0 && !u.structure && (u.side === side) === (target.team === 'ally') &&
    (target.include_caster !== false || u.id !== caster) &&
    target.layers.includes(u.air ? 'air' : 'ground');
}

function circle(s, origin, target, primary) {
  const { side, caster = origin.id } = origin;
  const units = s.units.filter((u) => u !== primary && within(u, origin, target.radius_tiles) &&
    accepts(side, caster, target, u) && (!target.distinct || visible(s, u, side)));
  if (!target.max_targets) return units;
  return units.sort(nearest(origin)).slice(0, target.max_targets);
}

// Measure contact along the ray. A unit's own footprint supplies the width.
function line(s, u, from, dx, dz, length, primary) {
  const { target } = skill(u.code);
  const contacts = [];
  for (const v of s.units) {
    if (v === primary || !accepts(u.side, u.id, target, v)) continue;
    const x = v.x - from.x, z = v.z - from.z;
    const along = dx * x + dz * z;
    if (along > 0 && along <= length + EPS && Math.abs(dx * z - dz * x) <= v.radius)
      contacts.push({ v, along });
  }
  return contacts.sort((a, b) => a.along - b.along || a.v.id - b.v.id)
    .slice(0, target.max_targets).map(({ v }) => v);
}

// Persistent zones double as the renderer's telegraphs. Keep only plain data
// and stable actor IDs here so a restored game continues on the same tick.
function cue(s, u, code, phase, point, duration, radius = 0, extra) {
  const fx = {
    code, phase, side: u.side, caster: u.caster ?? u.id, x: point.x, z: point.z,
    radius, start: s.time, end: s.time + duration, ...extra,
  };
  s.skillFX.push(fx);
  return fx;
}

function strike(s, u, code, v, hp) {
  if (v.structure) return;
  damage(s, v, hp);
  cue(s, u, code, 'impact', v, 0.36, 0.65, { fromX: u.x, fromZ: u.z, target: v.id });
}

function damage(s, v, hp) {
  if (active(s, v.shieldUntil) && v.shield > 0) {
    const absorbed = Math.min(v.shield, hp);
    v.shield -= absorbed;
    hp -= absorbed;
  }
  v.hp = Math.max(0, v.hp - hp);
}

function protect(s, u, shield) {
  if (active(s, u.shieldUntil) && u.shield > shield.hp) return;
  u.shield = shield.hp;
  u.shieldUntil = s.time + shield.duration_s;
}

function heal(target, amount, e) {
  target.hp = Math.min(target.max, target.hp + amount * (target.hero ? e.hero_multiplier : 1));
}

function displace(s, u, code, v, dx, dz) {
  const fromX = v.x, fromZ = v.z;
  v.x = clamp(v.x + dx);
  v.z = clamp(v.z + dz);
  if (v.x !== fromX || v.z !== fromZ) {
    cancelHealing(v);
    v.route = v.post = null;
    // A second order or volley can resolve before the next zone tick.
    for (const fx of s.skillFX) {
      if (fx.caster !== v.id || fx.phase !== 'zone' || skill(fx.code).target.center !== 'caster') continue;
      fx.x = v.x;
      fx.z = v.z;
    }
    cue(s, u, code, 'dash', v, 0.38, v.radius, { fromX, fromZ, target: v.id });
  }
}

function inField(s, u, code) {
  return s.skillFX.some((fx) => fx.code === code && fx.phase === 'zone' && active(s, fx.end) &&
    accepts(fx.side, fx.caster, skill(code).target, u) && within(fx, u, fx.radius));
}

export const isStunned = (s, u) => active(s, u.stunUntil);
export const canMove = (s, u) => !isStunned(s, u) && !active(s, u.rootUntil) &&
  u.channel !== 'P05' && u.channel !== 'K05';
export const canFire = (s, u) => !isStunned(s, u) && !active(s, u.noFireUntil) &&
  u.channel !== 'K13';

const drawn = (s, u) => active(s, u.drawUntil) && !active(s, u.rootUntil);
export function reach(s, u) {
  if (u.structure) return 0;
  return catalog[u.code].base.reach + (drawn(s, u) ? effect('K03', 'modify_next_volley').range_added_tiles : 0);
}

export function speed(s, u, goal) {
  if (u.structure) return 0;
  const base = u.form ? effect(u.form, 'transform').speed_tiles_per_s : catalog[u.code].base.speed;
  let percent = 100;
  if (active(s, u.buffUntil)) {
    const buff = skill(u.code).effects.find((e) => e.stat === 'speed');
    if (buff?.condition) {
      const mark = find(s, u.mark);
      if (mark && goal && (mark.x - u.x) * (goal.x - u.x) + (mark.z - u.z) * (goal.z - u.z) > 0)
        percent += buff.value;
    } else if (buff) percent += buff.value;
  }
  if (active(s, u.hookUntil)) percent += u.hook;
  if (inField(s, u, 'K11')) percent += skill('K11').effects[0].value;
  return base * percent / 100;
}

function armor(s, v, melee) {
  let value = v.armor;
  if (active(s, v.buffUntil)) {
    const buff = skill(v.code).effects.find((e) => e.stat === 'armor');
    if (buff && (!buff.applies_against || !melee)) value += buff.value;
  }
  if (!melee && inField(s, v, 'P09')) value += effect('P09', 'modify_stat').value;
  if (inField(s, v, 'K11')) value += skill('K11').effects[1].value;
  return Math.max(combat.basic_weapon.armor_floor, value);
}

// The simulation collects all ready shots before resolving any volley. A
// simultaneous casualty still fires, and each passive triggers just once.
export function volley(s, u, v) {
  const b = catalog[u.code].base;
  const melee = b.reach <= combat.geometry.melee_max_range_tiles;
  const defiant = v.code === 'K14' && active(s, v.buffUntil);
  const bonus = !v.structure && !v.hero && b.vs === catalog[v.code].base.tag ? b.bonus : 0;
  let hit = b.dmg + bonus;
  if (inField(s, u, 'K16')) hit *= 1 + effect('K16', 'modify_stat').value / 100;
  if (defiant) hit *= 1 + effect('K14', 'modify_stat').value / 100;
  hit -= drawn(s, u) ? 0 : armor(s, v, melee);
  damage(s, v, b.hits * Math.max(combat.basic_weapon.minimum_damage_per_hit, hit));
  if (defiant && melee) strike(s, v, v.code, u, effect('K14', 'ability_damage').hp);
  if (active(s, u.cloakUntil)) {
    u.cloakUntil = 0;
    if (u.code === 'K08') strike(s, u, u.code, v, effect(u.code, 'ability_damage').hp);
  }
  if (u.code === 'K03') u.drawUntil = 0;
  if (u.vault || u.code === 'P10') {
    const distance = dist(u, v) || 1;
    const dx = (v.x - u.x) / distance, dz = (v.z - u.z) / distance;
    if (u.vault) {
      u.vault = false;
      const step = effect(u.code, 'move').distance_tiles;
      displace(s, u, u.code, u, -dx * step, -dz * step);
    } else {
      for (const t of line(s, u, v, dx, dz, skill(u.code).target.length_tiles, v))
        strike(s, u, u.code, t, effect(u.code, 'ability_damage').hp);
    }
  } else if (u.code === 'K10') {
    const impact = { side: u.side, caster: u.id, x: v.x, z: v.z };
    for (const t of circle(s, impact, skill(u.code).target, v))
      strike(s, u, u.code, t, effect(u.code, 'ability_damage').hp);
  }
}

export function skillStatus(s, u, ultimate = false) {
  const code = ultimate ? catalog[u?.code]?.ability.ultimate_id : u?.code;
  const ability = catalog[code]?.ability;
  const remaining = ultimate ? 0 : Math.max(0, (u?.skillReadyAt ?? 0) - s.time);
  const running = !!ability && (u.ultimate === code || u.channel === code || (!ultimate && !!u.vault));
  let error = null;
  if (!ability || u.hp <= 0) error = ultimate ? 'Select a living Tier 3 hero.' : 'Select a living unit.';
  else if (ability.kind === 'passive') error = ability.name + ' is always active.';
  else if (running) error = ability.name + ' is already active.';
  else if (isStunned(s, u)) error = 'Wait until the stun ends.';
  else if (u.ultimate) error = 'End ' + skill(u.ultimate).name + ' first.';
  else if (ultimate) {
    const army = s.armies[u.side];
    if (army.tier < ability.min_tier) error = 'Advance to Tier ' + ability.min_tier + ' first.';
    else if (!army.charge) error = ability.name + ' has been spent this battle.';
    else if (army.ore < ability.cost_ore) error = ability.name + ' needs ' + ability.cost_ore + ' ore.';
  } else if (remaining > EPS) error = ability.name + ' ready in ' + Math.ceil(remaining) + ' s.';
  return { code, ability, remaining, active: running, error };
}

export function cancelHealing(u) {
  if (u.channel === 'P05' || u.channel === 'K05') u.channel = null;
}

export function cancelSkill(s, u) {
  if (u.ultimate) {
    u.form = u.ultimate = null;
    u.rootUntil = 0;
  }
  u.channel = null;
  u.vault = false;
  s.skillFX = s.skillFX.filter((fx) => {
    if (fx.caster !== u.id) return true;
    if (fx.phase === 'beam') return false;
    if (fx.phase !== 'zone') return true;
    const a = skill(fx.code);
    return a.kind !== 'ultimate' && (u.hp > 0 || a.target.center !== 'caster');
  });
}

function channel(s, u, code, v) {
  const a = skill(code);
  if (a.cancel_on.includes('caster_moves')) u.order = null;
  u.channel = code;
  u.castNumber = (u.castNumber ?? 0) + 1;
  cue(s, u, code, 'beam', v, a.windup_s ?? 0.5, 0, {
    fromX: u.x, fromZ: u.z, target: v.id, castNumber: u.castNumber,
  });
}

function zone(s, u, code, point) {
  const a = skill(code);
  const tick = a.effects.find((e) => e.event === 'damage_tick');
  const duration = a.duration_s ?? a.channel_s ?? (a.delay_s ?? 0) + (tick?.duration_s ?? 0);
  const fx = cue(s, u, code, 'zone', point, duration, a.target.radius_tiles);
  if (tick) fx.next = s.time + (a.delay_s ?? 0) + tick.first_tick_after_zone_start_s;
  if (code === 'P17') fx.pulse = 0;
  if (code === 'K17') fx.innerRadius = effect(code, 'radial_damage').bands[0].max_tiles;
}

function areaHit(s, u, code) {
  const a = skill(code), e = effect(code, 'ability_damage');
  const units = circle(s, u, a.target);
  const stun = effect(code, 'stun'), push = effect(code, 'knockback');
  for (const v of units) {
    // Overlapping fields share the same per-effect interval on a recipient.
    // Each zone still samples its own occupants on each scheduled tick.
    if (e.interval_s) {
      const next = v.damageTicks ??= {};
      if (active(s, next[code])) continue;
      next[code] = s.time + e.interval_s;
    }
    damage(s, v, e.hp * (v.hero ? e.hero_multiplier ?? 1 : 1));
    if (v.hero || v.hp <= 0) continue;
    if (stun) v.stunUntil = s.time + stun.duration_s;
    if (push) {
      const angle = Math.atan2(v.z - u.z, v.x - u.x);
      displace(s, u, code, v, Math.cos(angle) * push.distance_tiles, Math.sin(angle) * push.distance_tiles);
    }
  }
  cue(s, u, code, code === 'P17' ? 'pulse' : 'impact', u, 0.52, a.target.radius_tiles);
}

function travel(s, u, code, point) {
  const { target } = skill(code);
  const move = effect(code, 'move') ?? effect(code, 'move_group');
  const d = dist(u, point);
  const length = move.distance_tiles ?? Math.min(d, move.max_distance_tiles);
  const dx = (point.x - u.x) / d, dz = (point.z - u.z) / d;
  if (code === 'P01' && u.cargo) {
    s.drops.push({ x: u.x, z: u.z, amount: u.cargo });
    u.cargo = 0;
  }
  if (code === 'P04') {
    for (const v of line(s, u, u, dx, dz, length))
      strike(s, u, code, v, effect(code, 'ability_damage').hp);
  }
  if (code === 'P16') {
    for (const v of circle(s, u, target)) displace(s, u, code, v, dx * length, dz * length);
  }
  displace(s, u, code, u, dx * length, dz * length);
  if (code === 'P07') u.noFireUntil = s.time + effect(code, 'disable_actions').duration_s;
}

export function castSkill(s, u, cmd) {
  if (cmd.type === 'cancelSkill') {
    if (!u?.ultimate && !u?.channel && !u?.vault) return 'No skill to cancel.';
    cancelSkill(s, u);
    return null;
  }
  const { code, ability: a, error } = skillStatus(s, u, cmd.type === 'ultimate');
  if (error) return error;
  const { target } = a;
  let point = u;
  if (target.input === 'friendly_citadel') {
    point = s.units.find((v) => v.code === 'Citadel' && v.side === u.side && v.hp > 0);
    if (!point || dist(u, point) < EPS) return 'Move away from your Citadel first.';
  } else if (target.input === 'unit') {
    point = find(s, cmd.target);
    if (!point || !accepts(u.side, u.id, target, point) || !visible(s, point, u.side))
      return target.team === 'ally' ? 'Choose another allied unit.' :
        'Choose a visible enemy ' + (target.layers.length === 1 ? target.layers[0] + ' ' : '') + 'unit.';
  } else if (target.input === 'point' || target.input === 'direction') {
    point = { x: cmd.x, z: cmd.z };
    if (![point.x, point.z].every((n) => Number.isFinite(n) && n >= 0 && n <= SIZE))
      return 'Choose a point on the battlefield.';
    if (target.input === 'direction' && dist(u, point) < EPS) return 'Choose a direction away from the caster.';
    if (target.requires_visible_point_at_activation && !visible(s, point, u.side))
      return 'Scout the target first. ' + a.name + ' needs a visible point.';
  }
  if (target.cast_range_tiles && !within(u, point, target.cast_range_tiles))
    return 'Move within ' + target.cast_range_tiles + ' tiles to use ' + a.name + '.';

  if (a.kind === 'ultimate') {
    const army = s.armies[u.side];
    army.charge--;
    army.ore -= a.cost_ore;
    u.ultimate = code;
    u.rootUntil = s.time + (a.channel_s ?? effect(code, 'root').duration_s);
    zone(s, u, code, point);
    return null;
  }
  switch (code) {
    case 'P01': case 'P04': case 'P07': case 'P16':
      travel(s, u, code, point);
      point = u;
      break;
    case 'P03':
      u.vault = true;
      break;
    case 'P05': case 'K05': case 'K13':
      channel(s, u, code, point);
      break;
    case 'P08': case 'K08':
      u.cloakUntil = s.time + effect(code, 'cloak').duration_s;
      if (code === 'P08') u.buffUntil = s.time + effect(code, 'modify_stat').duration_s;
      break;
    case 'P09': case 'P12': case 'K09': case 'K11': case 'K12': case 'K15': case 'K16':
      zone(s, u, code, point);
      break;
    case 'P11': case 'P13': case 'P15': {
      const recipients = circle(s, u, target);
      if (!recipients.length) return 'No ' + (code === 'P13' ? 'enemies' : 'allies') + ' in range.';
      for (const v of recipients) {
        if (code === 'P13') strike(s, u, code, v, effect(code, 'ability_damage').hp);
        else protect(s, v, effect(code, 'shield'));
      }
      break;
    }
    case 'P14':
      displace(s, u, code, u, point.x - u.x, point.z - u.z);
      areaHit(s, u, code);
      break;
    case 'K03':
      u.rootUntil = u.noFireUntil = s.time + a.windup_s;
      u.drawUntil = u.rootUntil + effect(code, 'modify_next_volley').valid_for_s;
      break;
    case 'K04': {
      const e = effect(code, 'modify_stat');
      point.hookUntil = s.time + e.duration_s;
      point.hook = e.value * (point.hero ? e.hero_magnitude_multiplier : 1);
      break;
    }
    case 'P02': case 'K01': case 'K02': case 'K07': case 'K14':
      u.buffUntil = s.time + effect(code, 'modify_stat').duration_s;
      if (code === 'K01') u.rootUntil = u.buffUntil;
      if (code === 'K07') u.mark = point.id;
      break;
  }
  if (a.cooldown_s) u.skillReadyAt = s.time + a.cooldown_s;
  cue(s, u, code, 'cast', point, 0.48, target.radius_tiles ?? 1, { fromX: u.x, fromZ: u.z, target: point.id });
  return null;
}

function advanceBeam(s, fx, dt) {
  const u = find(s, fx.caster);
  if (u?.channel !== fx.code || u.castNumber !== fx.castNumber) return false;
  const v = find(s, fx.target);
  const a = skill(fx.code), e = a.effects[0];
  // Check every tick. Leaving range during a windup cancels it even if the
  // target returns before the original deadline.
  if (v && !isStunned(s, u) && within(u, v, a.target.cast_range_tiles) && visible(s, v, u.side) &&
      (!a.cancel_on.includes('caster_moves') || (u.x === fx.fromX && u.z === fx.fromZ))) {
    fx.x = v.x;
    fx.z = v.z;
    fx.fromX = u.x;
    fx.fromZ = u.z;
    if (e.op === 'heal_rate') {
      heal(v, e.hp_per_s * dt, e);
      fx.end = s.time + 0.5;
      return true;
    }
    if (active(s, fx.end)) return true;
    if (e.op === 'heal') heal(v, e.hp, e);
    else strike(s, u, fx.code, v, e.hp);
  }
  u.channel = null;
  return false;
}

function advanceZone(s, fx) {
  const { code } = fx;
  const a = skill(code);
  const attached = a.target.center === 'caster';
  const caster = attached || a.kind === 'ultimate' ? find(s, fx.caster) : null;
  if ((attached && !caster) || (a.kind === 'ultimate' && caster?.ultimate !== code)) return false;
  if (attached) {
    fx.x = caster.x;
    fx.z = caster.z;
  }
  if (code === 'P17') {
    while (fx.pulse < a.pulse_offsets_s.length && !active(s, fx.start + a.pulse_offsets_s[fx.pulse])) {
      if (!fx.pulse) {
        caster.form = effect(code, 'transform').form_id;
        const shield = effect(code, 'shield');
        for (const v of circle(s, fx, shield.area)) protect(s, v, shield);
      }
      areaHit(s, fx, code);
      fx.pulse++;
    }
  }
  if (fx.next != null) {
    while (!active(s, fx.next) && fx.next <= fx.end + EPS) {
      areaHit(s, fx, code);
      fx.next += effect(code, 'ability_damage').interval_s;
    }
  }
  if (active(s, fx.end)) return true;
  if (code === 'P12' || code === 'K09') areaHit(s, fx, code);
  if (code === 'K17') {
    const e = effect(code, 'radial_damage');
    for (const v of circle(s, fx, a.target)) {
      const band = e.bands.find((b) => within(v, fx, b.max_tiles));
      damage(s, v, band.hp * (v.hero ? e.hero_multiplier : 1));
    }
    cue(s, fx, code, 'impact', fx, 1.1, fx.radius, { innerRadius: fx.innerRadius });
  }
  if (a.kind === 'ultimate') caster.form = caster.ultimate = null;
  return false;
}

export function tickSkills(s, dt) {
  for (const u of s.units) if (u.shield && !active(s, u.shieldUntil)) u.shield = 0;
  const fx = s.skillFX;
  let count = 0;
  for (const item of fx) {
    const keep = item.phase === 'beam' ? advanceBeam(s, item, dt) :
      item.phase === 'zone' ? advanceZone(s, item) : active(s, item.end);
    if (keep) fx[count++] = item;
  }
  fx.length = count;
}

// A commander sees only scouted targets. Prefer the densest valid point,
// breaking ties by distance to the caster and then by actor ID.
function cluster(targets, a) {
  let best, score = 0;
  for (const p of targets) {
    const n = targets.reduce((sum, v) => sum + Number(within(v, p, a.target.radius_tiles)), 0);
    if (n > score) {
      best = p;
      score = n;
    }
  }
  return best;
}

function evade(s, u) {
  const warning = s.skillFX.find((fx) => fx.code === 'K17' && fx.phase === 'zone' && fx.side !== u.side &&
    fx.start + 1 <= s.time && within(u, fx, fx.radius));
  if (!warning) return false;
  cancelHealing(u);
  if (!canMove(s, u)) return false;
  // At an edge the direct outward heading may end inside the danger zone.
  const angle = Math.atan2(u.z - warning.z, u.x - warning.x);
  const d = warning.radius + 0.75;
  for (let i = 0; i < 16; i++) {
    const a = angle + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI / 8;
    const x = clamp(warning.x + Math.cos(a) * d), z = clamp(warning.z + Math.sin(a) * d);
    if (within(warning, { x, z }, warning.radius)) continue;
    u.order = { type: 'move', x, z };
    return true;
  }
  return false;
}

export function autoCast(s, { selected, placing } = {}) {
  const controlled = (u) => selected?.has(u.id) || u.channel || u.ultimate ||
    (u.order && u.order.type !== 'hold' && (!u.order.army || u.order.next));
  // Construction and training already in the queue have been paid for.
  // Leave enough for a Relay, the current blueprint or both road posts.
  const posts = s.campaign?.day === 12 ? s.campaign.markers.filter(m => m.progress < 1).length : 1;
  const { buildings } = rules.economy;
  const reserve = Math.max(buildings.Relay.cost_ore * Math.max(1, posts), buildings[placing]?.cost_ore ?? 0);
  const warning = s.skillFX.find(fx => fx.code === 'K17' && fx.phase === 'zone' && fx.side !== s.player);
  chooseSkills(s, s.player, { controlled, reserve, warning });
}

export function aiSkills(s, side) {
  chooseSkills(s, side);
}

// Divine Passage moves the nearest four allies, even through a mission
// objective. Check the actual passengers before committing to a direction.
function passengers(s, u, assist) {
  const group = circle(s, u, skill(u.code).target);
  if (!group.length || group.some(v => v.worker || v.id === s.campaign?.hero ||
    v.order?.type === 'hold' || assist.controlled(v) || !canMove(s, v))) return;
  return [u, ...group];
}

// On the last half second of a broadcast strike, look for a real reduction
// in damage. Don't send a safer passenger deeper into the blast.
function rescue(u, group, warning) {
  const distance = effect(u.code, 'move_group').distance_tiles;
  const bands = effect(warning.code, 'radial_damage').bands;
  const loss = d => bands.find(b => d <= b.max_tiles)?.hp ?? 0;
  const bearing = Math.atan2(u.z - warning.z, u.x - warning.x);
  let best, saved = 0;
  for (let i = 0; i < 16; i++) {
    const angle = bearing + i * Math.PI / 8;
    const dx = distance * Math.cos(angle), dz = distance * Math.sin(angle);
    let gain = 0;
    for (const v of group) {
      const x = v.x + dx, z = v.z + dz;
      const before = dist(v, warning), after = Math.hypot(x - warning.x, z - warning.z);
      if (clamp(x) !== x || clamp(z) !== z || (after <= warning.radius && after < before)) {
        gain = 0;
        break;
      }
      gain += loss(before) - loss(after);
    }
    if (gain > saved) {
      saved = gain;
      best = { type: 'skill', x: u.x + dx, z: u.z + dz };
    }
  }
  return best;
}

function chooseSkills(s, side, assist) {
  const friends = s.units.filter((v) => v.side === side && v.hp > 0 && !v.structure &&
    (!assist || (v.hero && !assist.controlled(v))));
  if (!friends.length) return;
  const use = (u, cmd) => {
    if (!castSkill(s, u, cmd) && assist)
      s.events.push({ type: 'autoCast', side, id: u.id, code: u.code, ability: u.ultimate || u.code });
  };
  const enemies = s.units.filter((v) => v.side !== side && !v.structure && visible(s, v, side));
  for (const u of friends) {
    // Skill assistance never gives a move order or breaks a channel.
    if (u.hp <= 0 || (!assist && evade(s, u))) continue;
    const code = u.code;
    const a = skill(code);
    if (code === 'P05' || code === 'K05') {
      if (u.channel === 'P05') {
        const beam = s.skillFX.find((fx) => fx.phase === 'beam' && fx.caster === u.id && fx.castNumber === u.castNumber);
        const patient = beam && find(s, beam.target);
        if (patient && patient.hp < patient.max) continue;
        cancelHealing(u);
      }
      if (skillStatus(s, u).error) continue;
      const wounded = friends.filter((v) => v !== u && v.hp > 0 && v.hp < v.max && within(u, v, a.target.cast_range_tiles))
        .sort((v, w) => v.hp / v.max - w.hp / w.max || v.id - w.id);
      if (wounded.length) castSkill(s, u, { type: 'skill', target: wounded[0].id });
      continue;
    }
    if (!a.ultimate_id && skillStatus(s, u).error) continue;
    const warning = assist?.warning;
    if (code === 'P16' && warning && within(u, warning, warning.radius + a.target.radius_tiles)) {
      // The final invocation loses the mission even if nobody takes damage.
      // Keep attackers in range to interrupt the marked caster.
      if (warning.caster === s.campaign?.caster) continue;
      if (warning.end - s.time <= .5 && !skillStatus(s, u).error && u.order?.type !== 'hold' && canMove(s, u)) {
        const group = passengers(s, u, assist);
        const cmd = group && rescue(u, group, warning);
        if (cmd) use(u, cmd);
      }
      continue;
    }
    const nearby = enemies.filter((v) => v.hp > 0 && within(u, v, 10)).sort(nearest(u));
    if (!nearby.length) continue;
    const close = nearby[0];
    if (u.ultimate === 'P17') {
      u.order = within(u, close, 1.5) ? null : { type: 'move', x: close.x, z: close.z };
      continue;
    }
    if (a.ultimate_id && !skillStatus(s, u, true).error &&
        (!assist || s.armies[side].ore >= skill(a.ultimate_id).cost_ore + assist.reserve)) {
      const ultimate = skill(a.ultimate_id);
      const threats = assist ? nearby.filter((v) => !v.worker) : nearby;
      const p = code === 'P16' ? u : cluster(threats, ultimate);
      const victims = threats.filter((v) => within(p, v, ultimate.target.radius_tiles));
      if (victims.length >= 2 || victims.some((v) => v.hero)) {
        use(u, { type: 'ultimate', x: p.x, z: p.z });
        continue;
      }
    }
    if (skillStatus(s, u).error) continue;
    const { target } = a;
    if (assist && (code === 'P14' || code === 'P16')) {
      if (u.order?.type === 'hold' || !canMove(s, u)) continue;
      if (code === 'P16' && (!passengers(s, u, assist) || (warning &&
          within(u, warning, warning.radius + target.radius_tiles + effect(code, 'move_group').distance_tiles)))) continue;
    }
    const options = nearby.filter((v) => (!target.layers || target.layers.includes(v.air ? 'air' : 'ground')) &&
      (!target.cast_range_tiles || within(u, v, target.cast_range_tiles)));
    if (!options.length) continue;
    let point = options[0];
    const gap = dist(u, point);
    if (target.input === 'point') point = cluster(options, a);
    if (code === 'P14' && warning && within(point, warning, warning.radius)) continue;
    switch (code) {
      case 'P01': case 'K01':
        if (u.hp === u.max || gap > 6) continue;
        break;
      case 'P03': case 'P04': case 'P08': case 'K08':
        if (gap > 5) continue;
        break;
      case 'P07':
        if (gap > 3) continue;
        point = { x: clamp(u.x * 2 - point.x), z: clamp(u.z * 2 - point.z) };
        break;
      case 'P16':
        if (gap <= 4 || gap > 8) continue;
        break;
      case 'K02':
        if (gap < 2 || gap > 8) continue;
        break;
      case 'K03':
        if (gap > catalog[code].base.reach + effect(code, 'modify_next_volley').range_added_tiles) continue;
        break;
      case 'K09': case 'K11':
        if (gap > target.radius_tiles) continue;
        break;
      default:
        if (target.input === 'self' && gap > 7) continue;
    }
    use(u, { type: 'skill', x: point.x, z: point.z, target: point.id });
  }
}
