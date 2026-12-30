// Homecoming. Each operation owns its moving pieces and saves their routes,
// hulls and interrupted field work alongside the commander's ordinary orders.
import { design, factionOf } from '../armada/catalog.mjs';
import { DT, HOME, STATS, dist, find, note, spawn, stats } from './state.mjs';
import { buildSite } from './placement.mjs';
import { haltWaves } from './waves.mjs';
import { reachedGate, tacticsOrder } from './tactics.mjs';

const scout = [1, 5, 7, 7];
const patrol = [2, 2, 5, 5];
const line = [3, 3, 5, 5];
const armor = [8, 3, 5, 5];
const wing = [9, 3, 2, 2, 5];
const road = [8, 3, 3, 5, 5, 4];
const fleet = [9, 8, 3, 3, 5, 5, 4];
const fleetSupply = 18;
const gates = [
  [10, 47, 11],
  [10, 52, 17],
  [3, 49, 13],
  [5, 50, 14],
  [4, 53, 14],
];
const garrison = (x, z, kinds) =>
  kinds.map((kind, i) => [kind, x + ((i % 3) - 1) * 1.8, z + (i < 3 ? 2 : -2)]);

// Use the separate north and east gates. A shared launch stacks both raids
// on the road where the two guild columns converge for the final assault.
const quayRaid = (kinds) => ({ '@19,11,42,8': kinds, '@52,39,57,23': kinds });

export const missions = {
  19: {
    title: 'Nine Days, Twenty Years',
    place: 'Bellhaven',
    operation: 'City evacuation',
    duration: 1320,
    goal: 'Break three siphons. Build an Outpost at each district, bring at least two transports home and open the sea locks.',
    waves: [
      [57, { East: scout }],
      [128, { Causeway: patrol }],
      [203, { North: [3, 5, 1, 7] }],
      [276, { East: patrol }],
      [345, { '@17,31': line }],
      [412, { Causeway: line }],
      [488, { '@35,49': armor }],
      [562, { North: patrol, East: scout }],
      [639, { '@35,26': line }],
      [725, { Causeway: patrol }],
      [807, { East: line }],
      [892, { '@16,13': armor, '@50,32': line }],
      [981, { East: wing }],
      [1072, { Causeway: road }],
      [1190, { North: road, East: wing }],
    ],
    guards: [
      ...gates,
      ...garrison(17, 28, [5, 3, 5, 7]),
      ...garrison(37, 49, [3, 2, 5, 3]),
      ...garrison(35, 26, [8, 5, 5, 3, 4]),
      ...garrison(16, 13, line),
      [10, 12, 14],
      ...garrison(50, 32, armor),
      [10, 54, 30],
    ],
  },
  20: {
    title: 'The Theft of a Titan',
    place: 'Keel Parade',
    operation: 'Boarding action',
    duration: 1320,
    goal: 'Board both tenders, take the moving foundry and train a new flotilla there. Break both enemy assembly slips.',
    waves: [
      [65, { North: scout }],
      [132, { East: patrol }],
      [196, { Causeway: [3, 3, 1, 7] }],
      [272, { North: line }],
      [347, { East: line }],
      [416, { '@26,17': armor }],
      [486, { '@46,47': patrol }],
      [552, { Causeway: line }],
      [617, { '@37,26': wing }],
      [697, { North: patrol, East: patrol }],
      [782, { '@37,26': road }],
      [860, { Causeway: armor }],
      [950, { '@10,11': armor, '@54,53': line }],
      [1032, { East: wing }],
      [1120, { North: road, Causeway: line }],
      [1220, { Causeway: fleet }],
    ],
    guards: [
      ...gates,
      ...garrison(10, 11, armor),
      [10, 14, 10],
      ...garrison(54, 53, armor),
      [10, 55, 49],
      ...garrison(26, 15, [2, 5]),
      ...garrison(44, 45, [3, 5]),
    ],
  },
  21: {
    title: 'Under the Blade',
    place: 'Shelf Road',
    operation: 'Moving siege',
    duration: 1320,
    goal: 'Destroy the three pumps, strip away the dredger’s escort and stop the moving hull before it hits the seawall.',
    waves: [
      [52, { Causeway: scout }],
      [118, { East: [3, 5, 5, 1] }],
      [186, { North: patrol }],
      [246, { Causeway: line }],
      [335, { '@34,46': scout }],
      [413, { East: patrol }],
      [493, { '@15,28': line }],
      [578, { North: line }],
      [657, { '@32,12': armor }],
      [746, { Causeway: armor }],
      [817, { '@34,46': armor }],
      [889, { North: patrol, East: line }],
      [929, { Causeway: road }],
      [1017, { East: wing, North: line }],
      [1121, { Causeway: fleet }],
      [1220, { East: fleet, North: road }],
    ],
    guards: [
      ...gates,
      ...garrison(15, 28, [5, 3, 3, 5]),
      ...garrison(36, 45, [5, 3, 3, 4, 5]),
      ...garrison(32, 12, armor),
      [10, 28, 14],
      ...garrison(34, 30, [2, 2, 5]),
    ],
  },
  22: {
    title: 'Echo Six',
    place: 'The Old Roads',
    operation: 'Deep rescue',
    duration: 1500,
    goal: 'Send engineers to lift the escape pods from the wrecks. Bring four of five pods home, then rescue the beacon keeper.',
    waves: [
      [59, { North: scout }],
      [126, { Causeway: patrol }],
      [202, { East: patrol }],
      [274, { '@15,26': line }],
      [341, { North: line }],
      [425, { '@37,50': line }],
      [516, { Causeway: line }],
      [603, { '@32,30': armor }],
      [690, { East: patrol }],
      [767, { '@26,11': line }],
      [860, { '@50,34': armor }],
      [954, { Causeway: armor }],
      [1041, { '@47,19': wing }],
      [1140, { North: armor, East: line }],
      [1238, { Causeway: fleet }],
      [1327, { East: road }],
      [1410, { North: wing, East: armor }],
    ],
    guards: [
      ...gates,
      ...garrison(15, 26, [5, 3, 5, 1, 4]),
      [10, 12, 24],
      ...garrison(37, 50, [5, 2, 3, 5, 4]),
      [10, 40, 50],
      ...garrison(32, 30, armor),
      [10, 34, 33],
      ...garrison(26, 11, line),
      [10, 23, 13],
      ...garrison(50, 34, line),
      [10, 53, 35],
      ...garrison(43, 21, [3, 3, 5]),
    ],
  },
  23: {
    title: 'The Feast of Traitors',
    place: 'Union Quay',
    operation: 'Joint uprising',
    duration: 1380,
    goal: 'Free the guilds. Build a Spire on each quay, rally at both together and strike the fleet Citadel with the rebels.',
    waves: [
      [58, { North: scout }],
      [121, { Causeway: [3, 5, 1, 7] }],
      [184, { East: patrol }],
      [256, { Causeway: line }],
      [326, { '@16,26': armor }],
      [403, { '@34,49': armor }],
      [480, { North: patrol, East: patrol }],
      [562, { '@32,25': armor }],
      [670, quayRaid(scout)],
      [746, { Causeway: line }],
      [806, quayRaid(armor)],
      [893, { North: line, East: patrol }],
      [967, { Causeway: wing }],
      [1048, quayRaid(road)],
      [1141, { North: wing, East: line }],
      [1236, { Causeway: fleet }],
      [1323, { East: fleet, North: road }],
    ],
    guards: [
      ...gates,
      [10, 57, 14],
      ...garrison(53, 11, [8, 4, 3]),
      ...garrison(16, 26, [5, 3, 5, 3, 4, 5]),
      ...garrison(36, 49, [2, 3, 3, 4, 5]),
      ...garrison(32, 25, armor),
      [10, 29, 23],
      ...garrison(19, 11, line),
      [10, 16, 9],
      ...garrison(52, 39, armor),
      [10, 55, 37],
    ],
  },
  24: {
    title: 'The Last Gate',
    place: 'Carthis Prime',
    operation: 'The last gate',
    duration: 1500,
    goal: 'Break the three siphons. Dismantle the gate piece by piece, or restore three public Outposts and take the machine intact.',
    waves: [
      [53, { Causeway: scout }],
      [119, { North: patrol }],
      [186, { East: [3, 2, 5, 5] }],
      [259, { Causeway: line }],
      [337, { '@37,50': armor }],
      [416, { '@15,26': armor }],
      [487, { '@32,30': line }],
      [562, { North: patrol }],
      [637, { Causeway: line }],
      [714, { '@19,10': scout, '@52,39': scout }],
      [795, { '@42,21': wing }],
      [872, { North: line, East: line }],
      [950, { Causeway: road }],
      [1026, { '@19,10': road, '@52,39': armor }],
      [1116, { '@42,21': fleet }],
      [1204, { North: wing, East: armor }],
      [1287, { Causeway: fleet }],
      [1372, { East: fleet, North: road }],
      [1452, { Causeway: fleet, East: wing }],
    ],
    guards: [
      ...gates,
      [10, 57, 14],
      [10, 54, 6],
      ...garrison(53, 11, [8, 4, 3]),
      ...garrison(15, 26, [5, 3, 3, 4, 5]),
      ...garrison(37, 50, line),
      ...garrison(32, 30, armor),
      [10, 35, 33],
      ...garrison(19, 10, armor),
      [10, 22, 8],
      ...garrison(42, 21, armor),
      [10, 39, 23],
      ...garrison(52, 39, armor),
      [10, 55, 37],
    ],
  },
};

const ring = (label, x, z, radius = 4.5) => ({ label, x, z, radius, done: false });
const from = (u, label, radius) => ({ ...ring(label, u.x, u.z, radius), id: u.id });
const count = (sites) => sites.filter((p) => p.done).length;
const inside = (p, u) => dist(u, p) <= p.radius;
const citadel = (s, side) => s.units.find((u) => u.core && u.side === side);
const outpost = (s, p) =>
  s.units.find((u) => u.kind === 6 && !u.side && !u.building && !u.core && inside(p, u));

function shield(u, hint) {
  u.shielded = !!hint;
  u.shieldHint = hint;
}

function hull(s, kind, side, x, z, hp) {
  const u = spawn(s, kind, side, x, z);
  u.max = u.hp = hp;
  return u;
}

function tower(s, label, x, z, hp) {
  return from(hull(s, 10, 1, x, z, hp), label, 2.7);
}

function column(s, kinds, side, x, z, target) {
  const ids = garrison(x, z, kinds).map(([kind, a, b]) => spawn(s, kind, side, a, b).id);
  if (target) tacticsOrder(s, ids, { type: 'assault', x: target.x, z: target.z });
  return ids;
}

function broken(s, p, reward) {
  if (p.done) return true;
  if (find(s, p.id)) return false;
  p.done = true;
  if (reward) column(s, [5, 3, 4], 0, 12, 49);
  note(s, reward ?? p.label + ' down.');
  return true;
}

function strike(s, sites, reward) {
  for (const p of sites) broken(s, p, reward);
  return sites.every((p) => p.done);
}

function clear(s, p) {
  // Ignore a ship's own shield when boarding. A passing column still stops
  // work, and an engineer hauling to a nearby mine cannot lift a wreck by accident.
  let present = false;
  let hostile = false;
  for (const u of s.units) {
    if (u.convoy || u.shielded || !inside(p, u)) continue;
    if (u.side) hostile = true;
    else if (p.worker) {
      if (u.kind === 0 && (!u.order || u.order.type === 'move' || u.order.type === 'hold')) present = true;
    } else if (STATS[u.kind].speed && STATS[u.kind].damage) present = true;
  }
  p.contested = present && hostile;
  return present && !hostile;
}

function work(p, seconds) {
  p.ticks = (p.ticks ?? 0) + 1;
  p.seconds = seconds;
  p.progress = Math.min(1, p.ticks / (seconds / DT));
  return p.progress === 1;
}

function next(s, text) {
  s.objective.stage++;
  note(s, text);
}

function fail(s, reason, text) {
  s.failure = reason;
  s.failureText = text;
  return false;
}

function go(u, [x, z], pace) {
  u.order = { type: 'move', x, z, pace };
}

// A civilian vehicle can be lost but cannot be selected, spend army supply
// or engage. Survivors park behind the Citadel, out of the harvesting lanes.
function launch(s, p, hp) {
  const number = ++s.objective.launched;
  const u = hull(s, 12, 0, p.x, p.z, hp);
  u.convoy = number;
  go(u, HOME, 0.41);
  p.boat = u.id;
  note(s, p.label + ' afloat. Cover the run home!');
}

function crossing(s, p) {
  const u = find(s, p.boat);
  if (!u) {
    p.done = p.lost = true;
    note(s, p.label + ' lost on the way back.');
  } else if (dist(u, citadel(s, 0)) <= 5) {
    p.done = true;
    s.objective.safe++;
    u.shielded = true;
    go(u, [2 + u.convoy * 1.7, 62], 0.8);
    if (s.mission === 19) {
      column(s, [3, 3], 0, 12, 49);
      note(s, p.label + ' safe. Two assault units joined at the garrison.');
    } else note(s, p.label + ' reached the garrison.');
  } else if (!u.order) go(u, HOME, 0.41);
}

function boatMark(s, p) {
  const u = find(s, p.boat);
  return u ? { ...from(u, p.label + ' · Cover', 2.3), ally: true } : p;
}

function bellhaven(s, o) {
  if (o.stage === 3) return strike(s, o.locks);
  for (const p of o.sites) {
    if (p.done) continue;
    if (p.boat) crossing(s, p);
    else if (p.id) {
      if (find(s, p.id)) continue;
      delete p.id;
      p.build = 6;
      p.radius = 4.5;
      note(s, p.label + ' clear. Build an Outpost in the ring.');
    } else if (outpost(s, p)) launch(s, p, 870);
  }
  if (count(o.sites) - o.safe > 1)
    return fail(
      s,
      'districts',
      'Two transports went down. Cover the road back to the Citadel before you finish each rescue Outpost.',
    );
  if (o.stage === 1 && o.launched === 3) next(s, 'Last transport away. Bring the families home!');
  if (o.stage === 2 && count(o.sites) === 3) {
    for (const p of o.locks) shield(find(s, p.id), null);
    next(s, 'Crews ashore. Destroy both sea locks.');
  }
  return false;
}

function carrier(s, name, a, b, kind, escort) {
  const u = spawn(s, kind, 1, ...a);
  u.boardable = kind === 8;
  shield(
    u,
    u.boardable ? 'Board with troops in the marked ring.' : 'Take both tenders before boarding the Yard.',
  );
  go(u, b, 0.29);
  return {
    ...ring(name, ...a, 5.8),
    actor: u.id,
    route: [a, b],
    leg: 1,
    escort: column(s, escort, 1, ...a),
  };
}

function sail(s, p) {
  const u = find(s, p.actor);
  if (!u.order) {
    p.leg = 1 - p.leg;
    go(u, p.route[p.leg], 0.29);
  }
  p.x = u.x;
  p.z = u.z;
  if (s.tick % (5 / DT) === 0) {
    const lagging = p.escort.filter((id) => {
      const v = find(s, id);
      return v && dist(u, v) > 4;
    });
    if (lagging.length) tacticsOrder(s, lagging, { type: 'assault', x: p.x, z: p.z });
  }
  return u;
}

function board(s, p, u, seconds) {
  if (!clear(s, p) || !work(p, seconds)) return false;
  p.done = true;
  u.order = null;
  u.side = 0;
  u.faction = factionOf(s);
  u.boardable = false;
  shield(u, null);
  // Both shielded ships can enter service. The Yard stays airborne if it cannot dock.
  u.hp = u.max = stats(u).hp;
  if (u.kind === 8) {
    column(s, [5, 5, 3], 0, p.x, p.z);
    note(s, p.label + ' boarded. Two soldiers and an assault unit joined.');
  }
  return true;
}

function takeover(s, o) {
  if (o.stage === 4) return strike(s, o.slips);
  const yard = o.yard;
  if (o.stage < 3) {
    const u = sail(s, yard);
    if (o.stage === 1) {
      for (const p of o.sites) if (!p.done) board(s, p, sail(s, p), 35);
      if (count(o.sites) === 2) {
        u.boardable = true;
        u.shieldHint = 'Board with troops in the marked ring.';
        column(s, armor, 1, 42, 12, yard);
        next(s, 'Both tenders ours. Board the Walking Yard!');
      }
    } else if (board(s, yard, u, 50)) {
      // The flying hull can be above a held position, depot or deposit.
      // Find a legal footprint before making it a fixed obstacle.
      const berth = buildSite(s, yard, 6);
      if (berth) {
        Object.assign(u, berth, { kind: 6, hp: STATS[6].hp, max: STATS[6].hp });
        Object.assign(yard, berth);
        next(s, 'Foundry docked. Train ' + fleetSupply + ' supply of combat units here.');
      } else {
        yard.actor = outpost(s, yard)?.id ?? null;
        next(s, 'No room to dock. The Yard is yours. Use an Outpost in its ring.');
      }
    }
    return false;
  }
  // Economy resolves before combat. A launch counts even if the Yard
  // falls on this tick. Only then hand credit to a replacement on the apron.
  for (const [event, , kind, side, , , producer] of s.events)
    if (event === 2 && !side && producer && producer === yard.actor && STATS[kind].damage)
      o.built += STATS[kind].supply;
  if (!find(s, yard.actor)) yard.actor = outpost(s, yard)?.id ?? null;
  if (o.built >= fleetSupply) {
    for (const p of o.slips) shield(find(s, p.id), null);
    next(s, 'Fleet ready. Destroy the two assembly slips.');
  }
  return false;
}

const dredgeRoute = [
  [16, 16],
  [45, 53],
  [14, 46],
];
const dredgeStart = [58, 42];
const dredgePace = 0.116;
const wallRadius = 3;
const carriages = [
  ['Port carriage', 8, 8, 10],
  ['Crown', 9, 55, 54],
  ['Starboard', 8, 34, 5],
];
// The machine can detour around construction. Measure its path to the
// seawall from its actual position, never infer the loss from mission time.
function toWall(body, leg) {
  let remaining = -wallRadius;
  let { x, z } = body;
  for (let i = leg; i < dredgeRoute.length; i++) {
    const [tx, tz] = dredgeRoute[i];
    remaining += Math.hypot(tx - x, tz - z);
    x = tx;
    z = tz;
  }
  return remaining;
}
const dredgeDistance = toWall({ x: dredgeStart[0], z: dredgeStart[1] }, 0);
function dredge(s, o) {
  const body = find(s, o.body.id);
  if (!body) return true;
  if (reachedGate(s, body, o.wall))
    return fail(
      s,
      'seawall',
      'The dredger reached Bellhaven. Break all three pumps, then concentrate your army on the moving escort and hull.',
    );
  const [x, z] = dredgeRoute[o.leg];
  if (o.leg + 1 < dredgeRoute.length && reachedGate(s, body, { x, z, radius: 2.5 })) o.leg++;
  if (!body.order || body.order.x !== dredgeRoute[o.leg][0]) go(body, dredgeRoute[o.leg], dredgePace);
  o.body.x = body.x;
  o.body.z = body.z;
  if (o.stage === 1) {
    if (strike(s, o.sites, 'Pump disconnected. A salvage squad joined at home.')) {
      // Three drydocks send carriages along separate feeder lines. A split
      // team can catch all three before they regroup beside the dredger.
      o.escort = carriages.map(([name, kind, x, z], i) => {
        const pump = o.sites[i];
        const car = hull(s, kind, 1, x, z, kind === 9 ? 1450 : 1200);
        car.order = { type: 'assault', x: pump.x, z: pump.z, pace: 0.28 };
        column(s, [3, 5], 1, x, z, pump);
        return from(car, name, 2.3);
      });
      next(s, 'Pumps dry. Break the dredger’s three armored carriages!');
    }
  } else if (o.stage === 2) {
    if (strike(s, o.escort)) {
      shield(body, null);
      column(s, patrol, 1, 45, 19, body);
      column(s, [3, 3, 4], 0, 12, 49, body);
      next(s, 'Hull exposed! Stop the dredger before the seawall.');
    } else {
      for (const p of o.escort) {
        if (p.done) continue;
        const u = find(s, p.id);
        p.x = u.x;
        p.z = u.z;
        if (!u.order && dist(body, u) > 5) u.order = { type: 'assault', x: body.x, z: body.z, pace: 0.36 };
      }
    }
  }
  return false;
}

function lift(s, p) {
  if (p.done) return;
  if (p.boat) crossing(s, p);
  else if (clear(s, p) && work(p, 30)) {
    launch(s, p, 820);
    const target = { x: (p.x + HOME[0]) / 2, z: (p.z + HOME[1]) / 2 };
    column(s, p.keeper ? armor : scout, 1, p.x < 30 ? 37 : 54, p.z < 30 ? 6 : 31, target);
  }
}

function lifeboats(s, o) {
  // Finding the keeper must not abandon a fifth lift already under way.
  for (const p of o.sites) if (o.stage < 3 || p.ticks) lift(s, p);
  if (o.stage < 3) {
    if (count(o.sites) - o.safe > 1)
      return fail(
        s,
        'lifeboats',
        'Two escape pods went quiet. Clear the wreck and the route back before you send an engineer to start a lift.',
      );
    if (o.stage === 1 && o.safe >= 2) next(s, 'Two pods recovered. Keep searching the wrecks.');
    if (o.safe >= 4) next(s, 'A sixth signal! Send an engineer to the orbital beacon.');
  } else {
    lift(s, o.keeper);
    if (o.keeper.lost)
      return fail(
        s,
        'keeper',
        'The light went out. Have your army clear the causeway and escort the keeper all the way back to the Citadel.',
      );
    if (o.stage === 3 && o.keeper.boat) next(s, 'Keeper aboard! Escort the last pod home.');
    return o.keeper.done;
  }
  return false;
}

function uprising(s, o) {
  if (o.stage === 3) return broken(s, o.command);
  if (o.stage === 1) {
    for (const p of o.sites) {
      if (p.done) continue;
      if (p.id ? broken(s, p) : p.build ? outpost(s, p) : clear(s, p) && work(p, 35)) {
        p.done = true;
        column(s, p.rebels, 0, p.x, p.z);
        note(s, p.label + ' free. Volunteers joined your army.');
      }
    }
    if (count(o.sites) === 3) next(s, 'Guilds ready. Build a signal Spire at each quay.');
    return false;
  }
  for (const p of o.quays) {
    const online = s.units.some((u) => !u.side && !u.building && u.kind === 10 && inside(p, u));
    if (p.online && !online) note(s, p.label + ' lost its signal. Rebuild the Spire.');
    p.online = online;
  }
  const [a, b] = o.quays;
  const west = clear(s, a);
  const east = clear(s, b);
  if (!a.online || !b.online || !west || !east) return false;
  if (!a.ticks) {
    column(s, line, 1, 38, 8, a);
    column(s, line, 1, 56, 19, b);
    note(s, 'Counterattack on both quays. Hold your ground!');
  }
  work(a, 35);
  if (!work(b, 35)) return false;
  for (const p of o.quays) column(s, [8, 3, 5, 5], 0, p.x, p.z, o.command);
  shield(find(s, o.command.id), null);
  next(s, 'Both guild columns are marching. Attack the fleet Citadel!');
  return false;
}

function harbor(s, o) {
  if (o.stage === 1) {
    if (!strike(s, o.sites, 'Liberated crews joined at the garrison.')) return false;
    o.commons = s.choice === 'commons';
    if (o.commons) {
      for (const p of o.nodes) {
        // Dismantled housings leave the old foundations free for builders.
        s.units = s.units.filter((u) => u.id !== p.id);
        delete p.id;
        p.build = 6;
      }
      next(s, 'Restore the public grid. Build three coastal Outposts.');
    } else {
      for (const p of o.nodes) shield(find(s, p.id), null);
      next(s, 'Siphons severed. Break each hall and bring an engineer to its ring.');
    }
  } else if (o.stage === 2) {
    if (o.commons) {
      for (const p of o.nodes) {
        const active = !!outpost(s, p);
        if (p.done && !active) note(s, p.label + ' offline. Rebuild in the ring.');
        p.done = active;
      }
      if (count(o.nodes) < 3) return false;
      const u = find(s, o.command.id);
      u.boardable = true;
      u.shieldHint = 'Hold the heart with troops to give the power back.';
      next(s, 'Power restored. Occupy the heart of the machine.');
    } else {
      for (const p of o.nodes) {
        if (p.done) continue;
        if (p.id) {
          if (find(s, p.id)) continue;
          delete p.id;
          p.worker = true;
          note(s, p.label + ' down. Send an engineer to dismantle the engine.');
        }
        if (clear(s, p) && work(p, 30)) {
          p.done = true;
          note(s, p.label + ' disconnected.');
        }
      }
      if (count(o.nodes) < 3) return false;
      shield(find(s, o.command.id), null);
      next(s, 'Halls dismantled. Destroy the heart of the gate.');
    }
    column(s, [9, 3, 5, 5], 0, 19, 10, o.command);
    column(s, [9, 3, 5, 5], 0, 52, 39, o.command);
    column(s, armor, 1, 59, 6, o.command);
  } else if (!o.commons) return broken(s, o.command);
  else if (clear(s, o.command) && work(o.command, 45)) {
    const u = find(s, o.command.id);
    shield(u, null);
    u.side = 0;
    u.faction = factionOf(s);
    u.core = u.boardable = false;
    o.command.done = true;
    haltWaves(s);
    return true;
  }
  return false;
}

export function init(s) {
  const o = { stage: 1, lastAlarm: -60 };
  s.objective = o;
  const core = citadel(s, 1);
  // The crews have fortified the two working piers. Keep the nearer mines
  // inside their screen so automatic hauling cannot enter an occupied district.
  spawn(s, 10, 0, 15, 44);
  spawn(s, 10, 0, 20, 48);
  spawn(s, 10, 0, 11, 44);
  spawn(s, 10, 0, 19, 51);
  for (const [i, x, z] of [
    [3, 12, 40],
    [4, 8, 42],
    [5, 22, 51],
    [6, 23, 55],
  ])
    Object.assign(s.nodes[i], { x, z });
  switch (s.mission) {
    case 19:
      o.sites = [
        tower(s, 'Market', 17, 31, 950),
        tower(s, 'Infirmary', 35, 49, 1120),
        tower(s, 'School', 35, 26, 1460),
      ];
      o.locks = [
        from(hull(s, 6, 1, 16, 13, 2900), 'North lock', 3.5),
        from(hull(s, 6, 1, 50, 32, 3300), 'East lock', 3.5),
      ];
      for (const p of o.locks)
        shield(find(s, p.id), 'Evacuate all three districts before opening the locks.');
      o.launched = o.safe = 0;
      break;
    case 20:
      o.sites = [
        carrier(s, 'North tender', [11, 23], [29, 13], 8, [3, 5, 5, 3, 4]),
        carrier(s, 'East tender', [36, 54], [53, 38], 8, armor),
      ];
      o.yard = carrier(s, 'Walking Yard', [29, 31], [44, 21], 9, road);
      o.slips = [
        from(hull(s, 6, 1, 10, 11, 3250), 'North slip', 3.5),
        from(hull(s, 6, 1, 54, 53, 3250), 'East slip', 3.5),
      ];
      for (const p of o.slips) shield(find(s, p.id), 'Finish the flotilla at the captured foundry first.');
      o.built = 0;
      break;
    case 21: {
      o.sites = [
        tower(s, 'West pump', 15, 28, 1360),
        tower(s, 'Shoal pump', 34, 46, 1420),
        tower(s, 'Deep pump', 32, 12, 1800),
      ];
      const body = hull(s, 8, 1, ...dredgeStart, 13700);
      shield(body, 'Break three pumps, then take down the armored carriages.');
      go(body, dredgeRoute[0], dredgePace);
      o.body = from(body, 'Dredger', 3.5);
      o.wall = ring('Seawall', ...dredgeRoute.at(-1), wallRadius);
      o.leg = 0;
      break;
    }
    case 22:
      o.sites = [
        ring('Reed', 15, 26),
        ring('Bell', 37, 50),
        ring('Minnow', 32, 30),
        ring('West Star', 26, 11),
        ring('Rill', 50, 34),
      ].map((p) => ({ ...p, worker: true }));
      o.keeper = { ...ring('Keeper', 47, 19), worker: true, keeper: true };
      o.launched = o.safe = 0;
      break;
    case 23:
      o.sites = [
        { ...tower(s, 'Dockers', 16, 26, 1440), rebels: [5, 5, 5, 5, 3] },
        { ...ring('Foundry', 34, 49), build: 6, rebels: [8, 3, 3] },
        { ...ring('Pilots', 32, 25), rebels: [2, 2, 2, 4, 4] },
      ];
      o.quays = [ring('West quay', 19, 11, 5.5), ring('East quay', 52, 39, 5.5)];
      o.command = from(core, 'Fleet Citadel', 3.5);
      core.max = core.hp = 6200;
      shield(core, 'Free the guilds, then rally at both quay Spires together.');
      break;
    case 24:
      o.sites = [
        tower(s, 'West siphon', 15, 26, 1580),
        tower(s, 'East siphon', 37, 50, 1640),
        tower(s, 'Basin siphon', 32, 30, 1920),
      ];
      o.nodes = [
        from(hull(s, 6, 1, 19, 10, 4250), 'Intake', 4.5),
        from(hull(s, 6, 1, 52, 39, 4250), 'Flywheel', 4.5),
        from(hull(s, 6, 1, 42, 21, 4800), 'Dynamo', 4.5),
      ];
      for (const p of o.nodes) shield(find(s, p.id), 'Break the three marked siphons first.');
      o.command = from(core, 'Heart', 5.6);
      core.max = core.hp = 8900;
      shield(core, 'Sever the siphons and finish the work at all three machine halls.');
      break;
  }
}

const operations = { 19: bellhaven, 20: takeover, 21: dredge, 22: lifeboats, 23: uprising, 24: harbor };
export function tick(s) {
  return operations[s.mission](s, s.objective);
}

function siteMark(s, p) {
  if (p.boat && !p.done) return boatMark(s, p);
  if (p.build === 6) return { ...p, label: p.label + ' · Outpost' };
  if (p.worker) return { ...p, label: p.label + (s.mission === 24 ? ' · Engineer' : ' · Lift') };
  return p;
}

export function markers(s) {
  const o = s.objective;
  const n = o.stage;
  if (s.result === 'victory') return [];
  switch (s.mission) {
    case 19:
      return n === 3 ? o.locks : o.sites.map((p) => siteMark(s, p));
    case 20:
      if (n === 1) return o.sites;
      if (n === 2) return [o.yard];
      if (n === 3) {
        const base = find(s, o.yard.actor);
        return [
          base
            ? { ...from(base, 'Train here', 3.5), ally: true, demand: fleetSupply - o.built }
            : { ...ring('Rebuild Yard', o.yard.x, o.yard.z, o.yard.radius), build: 6 },
        ];
      }
      return o.slips;
    case 21:
      return n === 3 ? [o.body, o.wall] : [...(n === 1 ? o.sites : o.escort), { ...o.body, shielded: true }];
    case 22:
      return (n < 3 ? o.sites : [o.keeper, ...o.sites.filter((p) => p.ticks && !p.done)]).map((p) =>
        siteMark(s, p),
      );
    case 23:
      if (n === 1) return o.sites.map((p) => siteMark(s, p));
      if (n === 2)
        return o.quays.map((p) => (p.online ? p : { ...p, label: p.label + ' · Spire', build: 10 }));
      return [o.command];
    case 24:
      if (n === 1) return o.sites;
      if (n === 2) return o.nodes.map((p) => siteMark(s, p));
      if (!o.commons) return [o.command];
      return [{ ...o.command, id: undefined, label: 'Claim heart' }];
  }
}

export function goalText(s) {
  const o = s.objective;
  const n = o.stage;
  switch (s.mission) {
    case 19:
      if (n === 1) return 'Transports away · ' + o.launched + '/3';
      if (n === 2) return 'Escort home · ' + o.safe + ' safe';
      return 'Sea locks broken · ' + count(o.locks) + '/2';
    case 20:
      if (n === 1) return 'Board tenders · ' + count(o.sites) + '/2';
      if (n === 2) return 'Board the Walking Yard';
      if (n === 3) return 'Launch from Yard · ' + o.built + '/' + fleetSupply;
      return 'Break slips · ' + count(o.slips) + '/2';
    case 21: {
      const progress = Math.max(0, Math.floor(100 * (1 - toWall(o.body, o.leg) / dredgeDistance)));
      const action =
        n === 1
          ? 'Pumps ' + count(o.sites) + '/3'
          : n === 2
            ? 'Carriages ' + count(o.escort) + '/3'
            : 'Hit the hull';
      return action + ' · ' + progress + '% to wall';
    }
    case 22:
      if (n < 3) return 'Pods recovered · ' + o.safe + '/4';
      return n === 3 ? 'Rescue the keeper' : 'Bring the keeper home';
    case 23:
      if (n === 1) return 'Guilds freed · ' + count(o.sites) + '/3';
      if (n === 2) return o.quays.every((p) => p.online) ? 'Rally at both quays' : 'Build two signal Spires';
      return 'Destroy the fleet Citadel';
    case 24:
      if (n === 1) return 'Siphons down · ' + count(o.sites) + '/3';
      if (n === 2) return (o.commons ? 'Restore grid' : 'Halls dismantled') + ' · ' + count(o.nodes) + '/3';
      return o.commons ? 'Claim the heart' : 'Dismantle the heart';
  }
}

export function guidance(s) {
  const o = s.objective;
  const n = o.stage;
  switch (s.mission) {
    case 19:
      if (n === 1)
        return 'Destroy each siphon and build an Outpost in its ring. Launch all three transports. Escort at least two to your Citadel.';
      if (n === 2)
        return 'Escort the transports to your Citadel. Bring at least two home to open the sea locks.';
      return 'Break the north and east locks to let the sea back into Bellhaven.';
    case 20:
      if (n < 3)
        return (
          'Keep troops inside ' +
          (n === 1 ? 'each moving ring for 35s' : 'the moving ring for 50s') +
          '. Clear defenders to resume boarding. Progress stays with the ship.'
        );
      if (n === 3) {
        if (!find(s, o.yard.actor))
          return 'Build an Outpost in the Yard’s ring and finish training the flotilla there. Previous launches still count.';
        const remaining = fleetSupply - o.built;
        const count = Math.ceil(remaining / STATS[3].supply);
        const unit = design(3, factionOf(s)).name;
        return `Select the marked Outpost. Train combat units worth ${remaining} more supply. Try ${count} × ${unit}. Only finished units count.`;
      }
      return 'Send the new flotilla to the assembly slips at opposite ends of the parade. Destroy both red Outposts.';
    case 21:
      if (n === 1)
        return 'Destroy three pumps to draw the armored carriages out. The gauge shows how far the dredger has traveled toward the seawall.';
      if (n === 2)
        return 'Intercept the armored carriages on the three pump lines before they regroup around the dredger.';
      return 'Focus the marked hull. Stop it before it reaches the seawall just north of your Citadel.';
    case 22:
      if (n < 3)
        return 'Move one engineer into a wreck ring. Keep it clear of enemies for 30s. Each pod heads home on its own. You can lose one.';
      if (n === 3)
        return 'Lift the last pod with an engineer for 30s. Clear a route from the beacon to your Citadel.';
      return 'Keep troops with the keeper’s pod. The keeper must reach your Citadel.';
    case 23:
      if (n === 1)
        return 'Destroy the Dockers’ prison. Build an Outpost at the Foundry. Hold the Pilots’ field with troops for 35s. Each guild sends volunteers.';
      if (n === 2)
        return 'Build a Spire in each quay ring. Hold both together with troops for 35s. Lost signals or enemy units pause the rally.';
      return 'Guild volunteers are marching from both quays. Join the columns and destroy the fleet Citadel.';
    case 24:
      if (n === 1)
        return 'Destroy the three siphons. Expand for fresh deposits and a second production queue before the push to Carthis Prime.';
      if (n === 2)
        return o.commons
          ? 'Build an Outpost at each machine hall. All three must be online together for the people to take control.'
          : 'Destroy each hall. Move an engineer into its ring for 30 uncontested seconds to dismantle the exposed machinery.';
      return o.commons
        ? 'Bring troops into the heart for 45 uncontested seconds to give each species a share of the power.'
        : 'Bring down the gate Citadel. Keep your own beacon standing until the heart goes dark.';
  }
}
