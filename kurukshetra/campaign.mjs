import { catalog } from './data.mjs';
import { DT, create, dist, enemyOrder, find, spawn, supply, visible } from './sim.mjs';
import { codeFor, emit } from './sim-economy.mjs';
import { aiSkills, castSkill, isStunned } from './skills.mjs';

function day(name, hero, brief, objective, tier, limit, troops) {
  return { name, hero, brief, objective, side: Number(hero.startsWith('K')), tier, limit, troops };
}

// English subtitles follow the eighteen narrated briefings in sequence.
// Times below are battlefield seconds at normal difficulty.
export const days = [
  day('The Western Post', 'P15',
    'After thirteen years the Pandavas returned. They had asked for only five villages. In answer, look at the entire army drawn up before us. Today we must save the western outpost.',
    'Defend the western Relay.', 1, 90, [2, 2, 2, 2, 3, 3, 3, 3, 3, 4]),
  day('Fuel at Dawn', 'P13',
    'On the first night our chariots ran out of fuel. If we lose the mines, we will lose the war before the sun sets.',
    'Deliver 450 ore and keep both home seams working.', 1, 120, [2, 2, 3, 3, 4, 4]),
  day('Wings of Garuda', 'P13',
    'Bhishma has spread both wings of his army like an eagle. The road through the middle is open. Strike there.',
    'Break through the center and destroy the Forge.', 2, 135, [2, 2, 3, 3, 4, 4, 8, 13]),
  day('The Wounded', 'K14',
    'Today you will command the very soldiers you drove back yesterday. The wounded lie in the Kaurava camp. We must stop Bhima.',
    'Defeat Bhima with at least two wounded soldiers alive.', 2, 0, [2, 2, 3, 3, 3, 3, 4, 4, 5, 5, 14]),
  day('Out of the Dust', 'K13',
    'We can see nothing through that dust. Look up. The enemy has taken to the skies. Where are our archers?',
    'Shoot down all three air raids. Protect the Dock.', 2, 0, [3, 3, 3, 3, 6, 6, 6, 6, 7, 7]),
  day('The Valley Spring', 'K15',
    'This morning soldiers from both sides drew water at the same spring. Now we have orders to take the valley by dusk.',
    'Hold the spring uncontested for 25 seconds.', 2, 155, [2, 2, 2, 3, 3, 4, 4, 5, 15]),
  day('Beyond the Line', 'P13',
    'Arjuna’s chariot has raced ahead. The army behind him is stuck on the road. Keep Arjuna alive until help arrives.',
    'Keep Arjuna alive and meet the relief column.', 2, 75, [2, 2, 3, 3, 4, 4, 5]),
  day('Iron at the Gates', 'P14',
    'Iron elephants have reached our gates. Do not meet them head on. Keep the guns back and stop them from a distance.',
    'Destroy all six Iron Gajas before the Citadel falls.', 3, 0, [2, 2, 3, 3, 4, 14]),
  day('The Grandfather’s Vow', 'K15',
    'For nine days Bhishma has been invincible. Today his vow will be tested. Even if the fort falls, save the grandsire.',
    'Keep Bhishma alive, even if the Citadel falls.', 2, 105, [2, 2, 3, 3, 4, 5, 15]),
  day('A Bed of Arrows', 'P13',
    'Bhishma laid down his bow. Arjuna’s arrows kept him from touching the earth. In that silence the conch of war sounded once more.',
    'Lead Arjuna to the bed of arrows and back to camp.', 2, 0, [2, 2, 3, 3, 4, 5, 13]),
  day('The King’s Shield', 'P15',
    'Drona’s target is not the fort. He wants to take Yudhishthira prisoner. Stand as a shield around the king.',
    'Guard Yudhishthira. Six seconds surrounded means capture.', 2, 100, [2, 2, 2, 3, 3, 4, 5, 15]),
  day('Two Roads', 'P13',
    'The Trigarta riders are drawing Arjuna away. Chase them and the camp will lie open. Block both roads first.',
    'Build a Relay on each road and hold both for 15 seconds.', 2, 165, [2, 2, 3, 3, 4, 4, 13]),
  day('The Chakravyuha', 'P14',
    'Abhimanyu is inside the Chakravyuha. The way behind him has closed. Break the three outer posts. Hurry!',
    'Destroy all three outer Relays before time runs out.', 3, 145, [2, 2, 3, 3, 4, 5, 9, 10, 14]),
  day('Before Sunset', 'P13',
    'Yesterday we came too late. Today Arjuna has sworn to bring down the enemy fort before sunset. There is very little time.',
    'Destroy the Citadel before sunset. Arjuna must survive.', 3, 165, [2, 2, 3, 3, 4, 5, 7, 9, 9, 10, 12, 13]),
  day('A Half-Truth', 'P15',
    'An incomplete report made Drona drop his bow. Today the battle between truth and lies was fought before a single sword was drawn.',
    'Scout both reports, then destroy Drona’s Sanctum.', 2, 0, [2, 2, 3, 3, 3, 4, 4, 5, 8, 8, 15]),
  day('Karna’s Standard', 'K13',
    'Karna is now commander. Gather what remains of the army. Tomorrow’s sun will bring two old rivals face to face.',
    'Bring Karna to all three groups, then escort five survivors home.', 3, 0, [2, 3, 4, 5, 13]),
  day('The Sunken Wheel', 'P13',
    'The wheel of Karna’s chariot has sunk into the mud. Arjuna stands before him. Today only one of them will return home.',
    'Defeat Karna before Arjuna falls.', 3, 0, [2, 3, 3, 4, 5, 13]),
  day('The Last Astra', 'P16',
    'The eighteenth day. The cities of the kingdom we fought for now stand empty. Stop the Brahmastra. Let the survivors go home.',
    'Break the two wards and stop Ashwatthama before the Brahmastra strikes.', 3, 94, [2, 2, 3, 3, 4, 5, 7, 9, 10, 12, 13, 16]),
];

const inside = (u, m) => !!u && dist(u, m) <= m.radius;
const current = (s) => s.campaign;
const home = (s) => find(s, s.armies[s.player].base);
const hero = (s) => find(s, current(s).hero);
const active = (s) => current(s).markers.filter((m) => !m.done);
const foes = (s) => s.units.filter((u) => u.side !== s.player && !u.structure && !u.worker);
const clock = (time) => {
  const t = Math.max(0, Math.ceil(time));
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
};

function marker(s, kind, label, center, radius = 3) {
  const { x, z, id } = center;
  const m = { x, z, id, radius, label, kind, done: false, progress: 0 };
  current(s).markers.push(m);
  return m;
}

function squad(s, side, slots, x, z) {
  const width = Math.ceil(Math.sqrt(slots.length));
  return slots.map((slot, i) => {
    const row = Math.floor(i / width), column = i % width;
    return spawn(s, codeFor(side, slot), side, x + (column - (width - 1) / 2) * 1.15,
      z + (row - (Math.ceil(slots.length / width) - 1) / 2) * 1.15);
  });
}

function march(s, troops, goal) {
  if (!troops.length || !goal) return;
  enemyOrder(s, troops.map((u) => u.id), { type: 'assault', x: goal.x, z: goal.z });
}

function wave(s, at, x, z, slots, goal) {
  const c = current(s);
  c.waves.push({ at, x, z, slots, target: goal.id, xGoal: goal.x, zGoal: goal.z });
}

function advanceWaves(s) {
  const c = current(s);
  while (c.waves.length && s.time >= c.waves[0].at) {
    const w = c.waves.shift();
    const troops = squad(s, 1 - s.player, w.slots, w.x, w.z);
    if (c.day === 5 || c.day === 8) {
      for (const u of troops) if (c.day === 5 || u.code === 'K09') c.raiders.push(u.id);
    }
    const actor = find(s, w.target);
    const target = actor && visible(s, actor, 1 - s.player) ? actor : { x: w.xGoal, z: w.zGoal };
    march(s, troops, target);
    emit(s, 'wave', troops[0], { count: troops.length });
  }
}

function prepare(s, d) {
  const c = current(s), side = s.player, rival = 1 - side;
  const ally = (code, x, z) => spawn(s, code, side, x, z);
  const enemy = (code, x, z) => spawn(s, code, rival, x, z);
  const sentries = (slots, x, z) => squad(s, rival, slots, x, z);
  const attack = (u) => marker(s, 'attack', catalog[u.code]?.name ?? u.code, u);
  const guard = (u) => marker(s, 'guard', catalog[u.code]?.name ?? u.code, u);
  const base = home(s);
  ally('Forge', 10, 48);
  ally('Stable', 16, 54);
  if (d.tier >= 2) {
    ally('Sanctum', 13, 59);
    ally('Foundry', 5, 46);
    ally('Dock', 19, 59);
  }
  const line = squad(s, side, d.troops, 16, 46);
  c.hero = line.find((u) => u.code === d.hero)?.id;
  switch (c.day) {
    case 1: {
      const post = ally('Relay', 10, 40);
      guard(post);
      wave(s, 9, 16, 27, [2, 2, 3], post);
      wave(s, 36, 26, 39, [4, 3, 3], post);
      wave(s, 68, 7, 24, [2, 2, 3, 3, 4, 4], post);
      break;
    }
    case 2:
      for (const [i, node] of s.nodes.slice(0, 2).entries())
        marker(s, 'guard', i ? 'South seam' : 'West seam', { x: node.x, z: node.z }, 2);
      wave(s, 12, 4, 33, [4, 4], s.nodes[0]);
      wave(s, 36, 28, 60, [4, 4, 3], s.nodes[1]);
      wave(s, 61, 3, 27, [2, 4, 8], s.nodes[0]);
      break;
    case 3: {
      const forge = enemy('Forge', 40, 24);
      attack(forge);
      sentries([2, 2, 3], 38, 26);
      const wings = [...sentries([2, 3, 3, 4, 15], 19, 23), ...sentries([2, 3, 3, 4, 4], 40, 45)];
      c.wings = wings.map((u) => u.id);
      break;
    }
    case 4: {
      const wounded = squad(s, side, [1, 1, 1, 1], 12, 45);
      for (const u of wounded) {
        u.hp = Math.ceil(u.max / 2);
        u.order = { type: 'hold' };
        guard(u);
      }
      const column = sentries([14, 2, 2, 3, 4], 25, 19);
      attack(column[0]);
      c.column = column.map((u) => u.id);
      break;
    }
    case 5: {
      const dock = s.units.find((u) => u.side === side && u.code === 'Dock');
      guard(dock);
      wave(s, 4, 34, 39, [7, 12], dock);
      wave(s, 30, 41, 55, [7, 7, 12], dock);
      wave(s, 58, 18, 30, [7, 7, 12, 12], dock);
      break;
    }
    case 6: {
      const spring = marker(s, 'capture', 'Spring', { x: 32, z: 32 }, 5.5);
      sentries([2, 2, 3, 3, 4], 33, 31);
      wave(s, 28, 46, 18, [3, 3, 4, 4], spring);
      wave(s, 67, 51, 33, [2, 2, 3, 3, 8], spring);
      wave(s, 110, 31, 10, [2, 3, 4, 4], spring);
      break;
    }
    case 7: {
      const arjuna = ally('P13', 34, 30);
      c.hero = arjuna.id;
      guard(arjuna);
      const relief = marker(s, 'rally', 'Relief', { x: 23, z: 41 }, 4);
      wave(s, 3, 45, 20, [2, 3, 4], arjuna);
      wave(s, 24, 44, 34, [3, 4, 4, 8], relief);
      wave(s, 48, 23, 19, [2, 3, 3, 4, 4], relief);
      break;
    }
    case 8:
      guard(base);
      squad(s, side, [10, 10, 10], 6, 39);
      wave(s, 0, 14, 34, [9, 9, 2], base);
      wave(s, 25, 31, 51, [9, 9, 3], base);
      wave(s, 54, 29, 33, [9, 9, 3, 4], base);
      break;
    case 9:
      guard(hero(s));
      wave(s, 2, 23, 36, [9, 9, 10, 3, 3, 4], base);
      wave(s, 28, 32, 56, [9, 10, 12, 3], base);
      wave(s, 56, 8, 29, [2, 3, 4, 4, 13], hero(s));
      wave(s, 81, 36, 44, [3, 4, 4, 7], hero(s));
      break;
    case 10:
      marker(s, 'rally', 'Bed of arrows', { x: 34, z: 30 }, 4);
      sentries([2, 2, 3, 3, 4, 8], 29, 34);
      break;
    case 11:
      guard(hero(s));
      wave(s, 6, 21, 28, [2, 2, 4, 4], hero(s));
      wave(s, 27, 37, 49, [4, 4, 8, 8], hero(s));
      wave(s, 52, 8, 28, [2, 2, 3, 4, 4], hero(s));
      wave(s, 78, 33, 35, [3, 3, 4, 4, 8], hero(s));
      break;
    case 12: {
      const west = marker(s, 'capture', 'West road', { x: 13, z: 39 }, 3.5);
      const east = marker(s, 'capture', 'East road', { x: 26, z: 52 }, 3.5);
      ally('P03', 12, 42);
      ally('P03', 22, 50);
      wave(s, 12, 15, 22, [4, 4], west);
      wave(s, 20, 44, 52, [4, 4], east);
      wave(s, 46, 11, 18, [4, 4, 4], west);
      wave(s, 51, 54, 48, [4, 4, 4], east);
      wave(s, 95, 33, 34, [3, 3, 4, 4], base);
      break;
    }
    case 13:
      for (const [x, z] of [[23, 30], [35, 41], [40, 23]]) {
        attack(enemy('Relay', x, z));
        sentries([2, 3, 3, 4], x + 2, z - 2);
      }
      sentries([2, 2, 3, 3, 9], 32, 32);
      break;
    case 14:
      attack(find(s, s.armies[rival].base));
      sentries([2, 2, 3, 3, 6, 9, 10], 47, 17);
      sentries([2, 2, 3, 4, 4], 32, 32);
      wave(s, 58, 43, 7, [2, 2, 3, 3, 9], { x: 49, z: 15 });
      break;
    case 15: {
      marker(s, 'capture', 'First report', { x: 18, z: 30 }, 4.5);
      marker(s, 'capture', 'Second report', { x: 36, z: 44 }, 4.5);
      sentries([2, 2, 3], 20, 28);
      sentries([2, 3, 4], 38, 42);
      const sanctum = enemy('Sanctum', 43, 22);
      sanctum.shielded = true;
      sanctum.shieldHint = 'Check both reports to expose the Sanctum.';
      c.sanctum = sanctum.id;
      sentries([2, 2, 3, 3, 8], 40, 25);
      break;
    }
    case 16:
      c.survivors = [];
      for (const [label, x, z] of [['Vanguard', 14, 31], ['Archers', 32, 30], ['Riders', 37, 49]]) {
        marker(s, 'rally', label, { x, z }, 4);
        sentries([2, 3, 4], x + 3, z - 3);
      }
      break;
    case 17: {
      const karna = enemy('K13', 33, 31);
      karna.rootUntil = 29;
      guard(hero(s));
      attack(karna);
      c.column = sentries([2, 3, 3, 4], 34, 29).map((u) => u.id);
      break;
    }
    case 18:
      for (const [x, z] of [[24, 27], [37, 40]]) {
        marker(s, 'attack', 'Ward', enemy('Relay', x, z));
        sentries([2, 2, 3, 4], x + 2, z - 2);
      }
      sentries([2, 2, 3, 6, 9, 10, 14], 39, 25);
      wave(s, 37, 52, 13, [2, 3, 4, 8, 9], { x: 40, z: 24 });
      break;
  }
  // Leave room to recruit even during the evacuation of Karna's survivors.
  const extra = c.day === 16 ? 30 : 10;
  const cap = supply(s).used + extra;
  for (const [x, z] of [[17, 59], [9, 44], [20, 56], [6, 42], [20, 53], [11, 62]]) {
    if (supply(s).cap >= cap) break;
    ally('Relay', x, z);
  }
  advanceWaves(s);
}

export function campaign(number, difficulty = 'normal') {
  const d = days[number - 1];
  if (!d) throw new RangeError('Choose a day from 1 to 18.');
  const factor = difficulty === 'easy' ? 1.25 : difficulty === 'hard' ? 0.85 : 1;
  const defense = [1, 7, 9, 11].includes(number);
  const state = {
    story: true, day: number, phase: 0, limit: Math.round(d.limit * (defense ? 1 : factor)),
    markers: [], waves: [], raiders: [], progress: 0,
  };
  const ore = Math.round((d.tier === 3 ? 700 : 400) * factor);
  const s = create(d.side, { ai: false, tier: d.tier, difficulty, ore, campaign: state });
  prepare(s, d);
  return s;
}

function finish(s, won, reason) {
  const c = current(s);
  c.result = reason;
  s.winner = won ? s.player : 1 - s.player;
  emit(s, 'win', { side: s.winner }, { reason });
}

function fieldArmy(s) {
  return s.units.filter((u) => u.side === s.player && !u.structure && !u.worker);
}

function directEnemy(s) {
  const c = current(s);
  if (s.tick % (s.difficulty === 'hard' ? 5 : 10)) return;
  const goal = hero(s);
  if (c.day === 3 && s.time >= 16 && c.wings.length) {
    const wing = c.wings.map((id) => find(s, id)).filter(Boolean);
    march(s, wing, c.markers[0]);
    c.wings = [];
  }
  if (c.day === 4 && s.time >= 12 && c.column.length) {
    const column = c.column.map((id) => find(s, id)).filter(Boolean);
    march(s, column, c.markers[0]);
    c.column = [];
  }
  if ([7, 9, 11].includes(c.day) && goal && visible(s, goal, 1 - s.player)) {
    const reserve = foes(s).filter((u) => !u.focus && !u.order && !u.channel && !u.ultimate);
    march(s, reserve, goal);
  }
  if (c.day === 17 && s.time >= 29 && !c.phase) {
    const force = [c.markers[1].id, ...c.column].map((id) => find(s, id)).filter(Boolean);
    march(s, force, home(s));
    c.phase = 1;
  }
  // The last invocation follows the story clock. Keep the caster's charge
  // available until that warning instead of spending it on an early scout.
  if (c.day === 18 || s.difficulty === 'easy') return;
  aiSkills(s, 1 - s.player);
}

function lastAstra(s) {
  const c = current(s), a = catalog.K17.ability;
  if (!c.phase) {
    if (active(s).length && s.time < c.limit - a.channel_s) return;
    c.phase = 1;
    const invoker = spawn(s, 'K16', 1 - s.player, 42, 22);
    marker(s, 'attack', 'Ashwatthama', invoker);
    c.caster = invoker.id;
  }
  const caster = find(s, c.caster);
  if (c.cast != null) {
    // An instant kill between ticks can still interrupt the final frame.
    // Resolve against the skill's impact, including simultaneous casualties.
    const impact = s.skillFX.some((fx) => fx.caster === c.caster && fx.code === 'K17' && fx.phase === 'impact');
    if (impact) finish(s, false, 'The Brahmastra struck.');
    else if (!caster?.ultimate) finish(s, true, 'The Brahmastra was stopped.');
  } else if (!caster) finish(s, true, 'Ashwatthama fell before he could invoke the Brahmastra.');
  else if (s.time >= c.limit - a.channel_s && !isStunned(s, caster)) {
    const point = fieldArmy(s).filter((u) => visible(s, u, caster.side) && dist(u, caster) <= a.target.cast_range_tiles)
      .sort((u, v) => Number(v.hero) - Number(u.hero) || dist(u, caster) - dist(v, caster))[0] ?? caster;
    if (!castSkill(s, caster, { type: 'ultimate', x: point.x, z: point.z })) {
      c.cast = s.time;
      c.limit = s.time + a.channel_s;
    }
  }
}

export function advance(s) {
  const c = current(s);
  if (!c?.story || s.winner != null || c.tick === s.tick) return;
  c.tick = s.tick;
  const m = c.markers, h = hero(s);
  const lose = (reason) => finish(s, false, reason);
  const win = (reason) => finish(s, true, reason);
  if (c.day !== 9 && !home(s)) return lose('Your Citadel fell.');
  if ([7, 9, 10, 11, 14, 16, 17].includes(c.day) && !h)
    return lose(catalog[days[c.day - 1].hero].name + ' fell.');
  advanceWaves(s);
  directEnemy(s);
  for (const mark of m) {
    if (mark.id == null || mark.done) continue;
    const u = find(s, mark.id);
    if (!u) mark.done = true;
    else {
      mark.x = u.x;
      mark.z = u.z;
      mark.progress = 1 - u.hp / u.max;
    }
  }
  const timeUp = c.limit && s.time >= c.limit;
  switch (c.day) {
    case 1:
      if (m[0].done) return lose('The western Relay fell.');
      if (timeUp) return win('The western post stands.');
      break;
    case 2:
      for (const [i, mark] of m.entries()) {
        mark.progress = Number(s.units.some((u) => u.worker && u.side === s.player &&
          u.order?.type === 'gather' && u.order.target === s.nodes[i].id));
      }
      if (s.armies[s.player].delivered >= 450 && m.every((mark) => mark.progress))
        return win('Both mines are working. The chariots have fuel.');
      break;
    case 3:
      if (m[0].done) return win('The center broke.');
      break;
    case 4:
      if (m.slice(0, 4).filter((mark) => !mark.done).length < 2) return lose('Too many wounded soldiers fell.');
      if (m[4].done) return win('Bhima was driven back.');
      break;
    case 5:
    case 8:
      if (c.day === 5 && m[0].done) return lose('The Dock fell.');
      if (!c.waves.length) {
        const last = c.raiders.map((id) => find(s, id)).filter(Boolean);
        if (!last.length) return win(c.day === 5 ? 'The skies are clear.' : 'The last Iron Gaja fell.');
        if (last.length <= 2 && !c.phase) {
          for (const u of last) marker(s, 'attack', catalog[u.code].name, u, 1.5);
          c.phase = 1;
        }
      }
      break;
    case 6: {
      const held = fieldArmy(s).some((u) => inside(u, m[0])) && !foes(s).some((u) => inside(u, m[0]));
      c.progress = held ? c.progress + 1 : 0;
      m[0].progress = c.progress * DT / 25;
      if (m[0].progress >= 1) return win('The valley is yours.');
      break;
    }
    case 7:
      if (timeUp && !c.phase) {
        c.phase = 1;
        squad(s, s.player, [2, 2, 3, 3, 4, 4], m[1].x, m[1].z);
      }
      if (c.phase && inside(h, m[1])) return win('Arjuna reached the relief column.');
      break;
    case 9:
      if (timeUp) return win('Bhishma survived the siege.');
      break;
    case 10:
      if (!c.phase && inside(h, m[0])) {
        c.phase = 1;
        m[0].done = true;
        marker(s, 'rally', 'Camp', home(s), 5);
        wave(s, s.time, 21, 30, [2, 3, 4, 4], home(s));
        wave(s, s.time, 37, 41, [3, 4, 8], home(s));
      }
      if (c.phase && inside(h, m[1])) return win('Arjuna returned from the bed of arrows.');
      break;
    case 11: {
      const enemies = foes(s).filter((u) => !u.air && inside(u, m[0])).length;
      c.progress = enemies >= 2 ? c.progress + 1 : 0;
      m[0].progress = c.progress * DT / 6;
      if (m[0].progress >= 1) return lose('Yudhishthira was taken prisoner.');
      if (timeUp) return win('The king is safe.');
      break;
    }
    case 12: {
      for (const post of m) {
        const relay = s.units.find((u) => u.side === s.player && u.code === 'Relay' && inside(u, post));
        post.progress = !relay ? 0 : relay.building ? 1 - relay.building.remaining / relay.building.seconds : 1;
      }
      c.progress = m.every((post) => post.progress === 1) ? c.progress + 1 : 0;
      if (c.progress * DT >= 15) return win('Both roads are blocked.');
      break;
    }
    case 13:
      if (!active(s).length) return win('The three outer posts fell.');
      break;
    case 14:
      if (m[0].done) return win('Arjuna fulfilled his vow before sunset.');
      break;
    case 15:
      if (!c.phase) {
        for (const post of m) if (fieldArmy(s).some((u) => inside(u, post))) post.done = true;
        if (!active(s).length) {
          c.phase = 1;
          const target = find(s, c.sanctum);
          target.shielded = false;
          marker(s, 'attack', 'Sanctum', target);
          wave(s, s.time + 10, 52, 14, [2, 3, 4, 8], target);
        }
      }
      if (c.phase && !find(s, c.sanctum)) return win('Drona’s command post fell.');
      break;
    case 16: {
      if (!c.phase) {
        for (const [i, point] of m.entries()) {
          if (point.done || !inside(h, point)) continue;
          point.done = true;
          const survivors = squad(s, s.player, [[2, 2, 2], [3, 3, 3], [4, 4, 4]][i], point.x, point.z);
          c.survivors.push(...survivors.map((u) => u.id));
        }
        if (!active(s).length) {
          c.phase = 1;
          marker(s, 'rally', 'Camp', home(s), 6);
          wave(s, s.time + 2, 24, 28, [2, 3, 4, 4, 8], home(s));
        }
      }
      const alive = c.survivors.map((id) => find(s, id)).filter(Boolean);
      if (c.survivors.length - alive.length > 4) return lose('Fewer than five survivors can return.');
      if (c.phase) {
        c.progress = alive.filter((u) => inside(u, m[3])).length;
        if (c.progress >= 5 && inside(h, m[3])) return win('Karna brought the survivors home.');
      }
      break;
    }
    case 17:
      if (m[1].done) return win('Arjuna survived the duel.');
      break;
    case 18:
      return lastAstra(s);
  }
  if (timeUp && [2, 3, 6, 12, 13, 14].includes(c.day)) lose('Time ran out.');
}

export function objective(s) {
  const c = current(s);
  if (!c?.story) return 'Destroy the enemy Citadel.';
  if (c.result) return c.result;
  const left = clock(c.limit - s.time);
  const seconds = Math.floor(c.progress * DT);
  const down = c.raiders.filter((id) => !find(s, id)).length;
  switch (c.day) {
    case 1: return 'Defend the western Relay · ' + left;
    case 2: return 'Ore ' + s.armies[s.player].delivered + '/450 · Seams ' +
      c.markers.filter((m) => m.progress).length + '/2 · ' + left;
    case 3: return 'Destroy the central Forge · ' + left;
    case 4: return 'Stop Bhima · Save 2 wounded · ' + c.markers.slice(0, 4).filter((m) => !m.done).length + ' alive';
    case 5: return 'Defend the Dock · Aircraft down ' + down + '/9';
    case 6: return 'Hold spring ' + seconds + '/25 s · ' + left;
    case 7: return c.phase ? 'Bring Arjuna to the relief column.' : 'Protect Arjuna · Relief in ' + left;
    case 8: return 'Protect the Citadel · Iron Gajas down ' + down + '/6';
    case 9: return 'Keep Bhishma alive · ' + left;
    case 10: return c.phase ? 'Bring Arjuna back to camp.' : 'Lead Arjuna to the bed of arrows.';
    case 11: return 'Guard the king · Capture ' + seconds + '/6 s · ' + left;
    case 12: return 'Relays ' + c.markers.filter((m) => m.progress === 1).length + '/2 · Hold ' + seconds + '/15 s · ' + left;
    case 13: return 'Outer posts destroyed ' + (3 - active(s).length) + '/3 · ' + left;
    case 14: return 'Protect Arjuna · Destroy Citadel · ' + left;
    case 15: return c.phase ? 'Destroy Drona’s Sanctum.' : 'Scout both reports · ' + (2 - active(s).length) + '/2';
    case 16: return c.phase ? 'Return Karna and 5 survivors · ' + c.progress + '/5' :
      'Rally groups with Karna · ' + (3 - active(s).length) + '/3';
    case 17: return 'Defeat Karna · Arjuna ' + Math.max(0, Math.ceil(hero(s)?.hp ?? 0)) + ' HP';
    case 18: return (c.phase ? 'Stop Ashwatthama' : 'Break wards ' + (2 - active(s).length) + '/2') +
      ' · Brahmastra in ' + left;
  }
}
