import { siphon } from './economy.mjs';
import { DT, HOME, STATS, dist, find, note, spawn, stats } from './state.mjs';
import { reachedGate, tacticsOrder } from './tactics.mjs';

// Raids follow the delta's two outer roads, or land at specific objectives.
// Late waves keep both roads dangerous even after a forward position falls.
const scouts = [1, 7, 7, 5],
  patrol = [2, 5, 5],
  column = [3, 5, 5, 1];
const cutters = [2, 2, 5, 7],
  guns = [3, 5, 5, 4],
  armor = [8, 3, 5, 5],
  fleet = [9, 3, 5, 5, 4];
const fort = [
  [10, 47, 11],
  [10, 53, 17],
  [3, 50, 12],
  [5, 51, 8],
  [5, 55, 14],
];
const freight = { minerals: 4700, gas: 1300 };
const loads = [1250, 2550, 3970];

export const missions = {
  7: {
    title: 'The Grave of Fleets',
    place: 'Reedbank Delta',
    operation: 'Fortification',
    duration: 1140,
    goal: 'Build and defend two outposts with a Spire at each. Raise a command nexus and deliver construction supplies.',
    waves: [
      [65, { Causeway: scouts }],
      [155, { North: patrol }],
      [238, { East: patrol }],
      [325, { Causeway: column }],
      [417, { North: scouts, East: patrol }],
      [505, { '@29,34': guns }],
      [586, { East: cutters }],
      [665, { North: column, Causeway: patrol }],
      [745, { '@29,34': armor }],
      [835, { North: guns, East: cutters }],
      [935, { Causeway: fleet }],
      [1030, { North: armor, East: guns }],
    ],
    guards: [...fort, [10, 31, 31], [3, 28, 31], [5, 31, 34], [5, 32, 31], [2, 40, 46], [1, 12, 27]],
  },
  8: {
    title: 'Breach Below',
    place: 'The Spillways',
    operation: 'Flood control',
    duration: 1140,
    goal: 'Break both gate locks. Power both pumps with Spires and hold them together, then destroy the spillway controller.',
    waves: [
      [68, { Causeway: scouts }],
      [151, { East: patrol }],
      [239, { North: column }],
      [322, { Causeway: cutters }],
      [407, { North: patrol }],
      [483, { East: column }],
      [566, { '@14,22,39,10': patrol, '@43,49,54,25': scouts }],
      [659, { Causeway: guns }],
      [745, { North: column, East: patrol }],
      [840, { East: armor }],
      [925, { North: guns, Causeway: cutters }],
      [1040, { Causeway: fleet, East: armor }],
    ],
    guards: [
      ...fort,
      [3, 12, 25],
      [3, 16, 24],
      [5, 15, 26],
      [4, 13, 19],
      [3, 41, 50],
      [5, 40, 47],
      [2, 44, 46],
      [4, 46, 50],
      [8, 36, 22],
      [3, 34, 18],
      [5, 40, 20],
      [4, 39, 16],
      [4, 50, 14],
      [2, 52, 9],
    ],
  },
  9: {
    title: 'Dead Reckoning',
    place: 'Bell Cut',
    operation: 'Crew rescue',
    duration: 1200,
    goal: 'Break all three prison locks. Build a repair outpost, fix the rigs and bring each trapped crew back to the Citadel.',
    waves: [
      [60, { North: scouts }],
      [143, { Causeway: patrol }],
      [224, { East: patrol }],
      [310, { Causeway: column }],
      [400, { North: cutters }],
      [490, { East: column }],
      [567, { '@34,29': patrol }],
      [650, { North: patrol, East: scouts }],
      [730, { Causeway: guns }],
      [828, { North: armor }],
      [919, { East: armor, Causeway: scouts }],
      [1010, { Causeway: fleet }],
      [1100, { North: guns, East: guns }],
    ],
    guards: [
      ...fort,
      [3, 11, 24],
      [5, 15, 23],
      [4, 12, 18],
      [3, 47, 49],
      [5, 49, 45],
      [2, 52, 50],
      [3, 32, 31],
      [5, 35, 32],
      [5, 31, 29],
      [4, 37, 28],
    ],
  },
  10: {
    title: 'Nine Minutes of Air',
    place: 'Sawgrass Reach',
    operation: 'Oxygen convoys',
    duration: 1200,
    goal: 'Mine supplies and send troops to the loading yard. Escort an oxygen convoy to each of the three garrisons.',
    waves: [
      [60, { Causeway: scouts }],
      [148, { East: patrol }],
      [230, { '@15,15,41,11': patrol }],
      [321, { North: column }],
      [410, { '@51,53,51,24': cutters }],
      [489, { East: column }],
      [576, { Causeway: guns }],
      [657, { '@44,25': column }],
      [735, { East: cutters, North: patrol }],
      [822, { Causeway: armor }],
      [915, { North: guns, East: column }],
      [1010, { East: fleet }],
      [1100, { North: armor, Causeway: armor }],
    ],
    guards: [
      ...fort,
      [10, 15, 18],
      [3, 13, 20],
      [5, 17, 18],
      [5, 12, 16],
      [10, 49, 51],
      [2, 47, 52],
      [5, 50, 48],
      [3, 51, 55],
      [10, 43, 28],
      [3, 40, 26],
      [5, 44, 31],
      [4, 47, 24],
    ],
  },
  11: {
    title: 'The Third Nerve',
    place: 'Lantern Grid',
    operation: 'Grid recovery',
    duration: 1200,
    goal: 'Each live tap steals gas. Escort engineers to trace the three taps, destroy the feeder and sever the siphon at the gate.',
    waves: [
      [61, { Causeway: scouts }],
      [150, { North: patrol }],
      [242, { East: column }],
      [335, { Causeway: cutters }],
      [430, { North: scouts, East: patrol }],
      [527, { Causeway: column }],
      [615, { East: guns }],
      [707, { North: column, East: patrol }],
      [794, { Causeway: armor }],
      [883, { East: armor, North: patrol }],
      [984, { Causeway: fleet }],
      [1090, { North: guns, East: armor }],
    ],
    guards: [
      ...fort,
      [8, 51, 14],
      [3, 13, 22],
      [5, 16, 20],
      [5, 12, 17],
      [3, 43, 50],
      [2, 46, 47],
      [5, 48, 50],
      [3, 28, 31],
      [5, 31, 31],
      [4, 32, 27],
      [3, 38, 17],
      [5, 36, 14],
      [4, 41, 12],
    ],
  },
  12: {
    title: 'Court of the Living',
    place: 'Tribunal Spire',
    operation: 'Court martial',
    duration: 1200,
    goal: 'Protect Assembly Hall while you secure three witness statements. Destroy the jammer and defeat both censor ships.',
    waves: [
      [62, { Causeway: scouts }],
      [148, { East: patrol }],
      [234, { North: column }],
      [328, { '@21,43': cutters }],
      [416, { North: scouts, East: patrol }],
      [510, { '@21,43': guns }],
      [596, { East: column }],
      [680, { '@21,43': armor }],
      [765, { North: guns, East: patrol }],
      [860, { '@21,43': fleet }],
      [955, { North: armor, East: guns }],
      [1050, { '@21,43': fleet, East: armor }],
      [1130, { Causeway: armor }],
    ],
    guards: [
      ...fort,
      [3, 11, 24],
      [1, 14, 24],
      [5, 13, 21],
      [4, 10, 19],
      [3, 37, 52],
      [2, 42, 49],
      [5, 40, 48],
      [5, 41, 54],
      [3, 30, 31],
      [3, 34, 31],
      [5, 33, 27],
      [4, 30, 27],
      [8, 41, 21],
      [5, 39, 18],
      [4, 43, 15],
    ],
  },
};

const point = (x, z, label, radius = 4.5) => ({ x, z, label, radius, done: false });
const inside = (u, site) => dist(u, site) <= site.radius;
const soldier = (u) => !u.side && !u.convoy && STATS[u.kind].speed && STATS[u.kind].damage;
const engineer = (u) => !u.side && u.kind === 0 && (!u.order || u.order.type === 'hold');
const count = (sites) => sites.filter((site) => site.done).length;
const yard = point(21, 48, 'Loading yard', 4);
const depot = point(...HOME, 'Bring crews home', 4);
const destinations = [
  point(15, 15, 'North farm', 3),
  point(51, 53, 'East wharf', 3),
  point(44, 25, 'Upland', 3),
];

function target(u, label, shieldHint) {
  if (shieldHint) {
    u.shielded = true;
    u.shieldHint = shieldHint;
  }
  return { ...point(u.x, u.z, label, u.kind === 6 ? 3.5 : 2.5), id: u.id, shielded: !!shieldHint };
}

function tower(s, x, z, label, hp, hint) {
  const u = spawn(s, 10, 1, x, z);
  u.max = u.hp = hp;
  return target(u, label, hint);
}

function lock(s, x, z, name, hp) {
  return { ...tower(s, x, z, name + ' lock', hp), name };
}

function reopen({ x, z, name }, role, seconds, worker = false) {
  return { ...occupation(point(x, z, name + ' ' + role), seconds, worker), name };
}

function unlock(s, site) {
  const u = find(s, site.id);
  u.shielded = site.shielded = false;
  delete u.shieldHint;
}

function occupation(site, seconds, worker = false) {
  return { ...site, seconds, progress: 0, ticks: 0, worker };
}

export function init(s) {
  const o = (s.objective = { stage: 1, lastAlarm: -60 });
  switch (s.mission) {
    case 7:
      o.sites = [point(17, 42, 'North', 5), point(30.5, 51, 'East', 5)];
      o.hall = { ...point(29, 34, 'Command nexus'), build: true, buildKind: 6 };
      break;
    case 8:
      o.sites = [lock(s, 14, 22, 'North', 900), lock(s, 43, 49, 'East', 900)];
      o.outlet = tower(s, 37, 19, 'Spillway', 1400, 'Drain the flood at both pumps first.');
      break;
    case 9:
      o.shop = { ...point(23, 36, 'Workshop'), build: true, buildKind: 6 };
      o.sites = [lock(s, 12, 21, 'North', 730), lock(s, 50, 48, 'East', 730), lock(s, 34, 29, 'Bridge', 850)];
      break;
    case 10:
      o.survivors = 0;
      break;
    case 11:
      o.sites = [
        point(14, 19, 'North tap', 4),
        point(45, 49, 'East tap', 4),
        point(30, 29, 'West tap', 4),
      ].map((site) => occupation(site, 40, true));
      o.feeder = tower(s, 39, 14, 'Feeder', 1100, 'Trace all three power taps first.');
      o.siphon = target(
        s.units.find((u) => u.side && u.core),
        'Siphon',
        'Trace the taps and destroy the feeder first.',
      );
      break;
    case 12: {
      const hall = spawn(s, 6, 0, 21, 43);
      hall.max = hall.hp = 3200;
      o.hall = { ...target(hall, 'Assembly Hall'), ally: true };
      o.sites = [
        point(11, 22, 'North witness'),
        point(40, 51, 'East witness'),
        point(32, 29, 'Bridge witness'),
      ].map((site) => occupation(site, 45));
      o.jammer = tower(s, 42, 18, 'Censor jammer', 1350, 'Collect all three witness statements first.');
      break;
    }
  }
}

function next(s, text) {
  s.objective.stage++;
  note(s, text);
}

const built = (s, site, kind) =>
  s.units.some((u) => !u.side && u.kind === kind && !u.building && inside(u, site));

// Keep the two construction checks live even after the command nexus is commissioned.
// Rebuilding either loss restores the delivery network without losing prior loads.
function settlement(s, o) {
  for (const site of o.sites) {
    const { base, spire } = site;
    site.base = built(s, site, 6);
    site.spire = built(s, site, 10);
    site.done = site.base && site.spire;
    if (base && !site.base) note(s, site.label + ' outpost lost. Rebuild inside its ring.');
    else if (spire && !site.spire) note(s, site.label + ' Spire lost. Replace it inside the ring.');
  }
  const hall = built(s, o.hall, 6);
  if (o.hall.done && !hall) note(s, 'Command nexus lost. Rebuild the outpost at the nexus site.');
  o.hall.done = hall;
  if (o.stage === 1 && o.sites.every((site) => site.base))
    next(s, 'Both districts online. Fortify each with a Spire.');
  if (o.stage === 2 && o.sites.every((site) => site.done))
    next(s, 'Clear the nexus site and raise an outpost for command.');
  return (
    o.hall.done &&
    o.sites.every((site) => site.done) &&
    s.delivered.minerals >= freight.minerals &&
    s.delivered.gas >= freight.gas
  );
}

function occupy(s, site, eligible) {
  let present;
  site.contested = false;
  for (const u of s.units) {
    if (!inside(u, site)) continue;
    if (u.side) site.contested = true;
    else if (!present && eligible(u)) present = u;
  }
  if (!present) site.contested = false;
  return !site.contested && present;
}

function advance(site) {
  site.progress = (++site.ticks * DT) / site.seconds;
  return site.progress >= 1;
}

function secure(s, sites, eligible, message) {
  for (const site of sites) {
    if (site.done || !occupy(s, site, eligible) || !advance(site)) continue;
    site.done = true;
    note(s, site.label + message);
  }
  return sites.every((site) => site.done);
}

function broken(s, o) {
  for (const site of o.sites) site.done = !find(s, site.id);
  return o.sites.every((site) => site.done);
}

function flood(s, o) {
  if (o.stage === 1 && broken(s, o)) {
    o.sites = o.sites.map((site) => reopen(site, 'pump', 90));
    next(s, 'Power each pump with a Spire. Leave troops to work both pumps.');
  }
  if (o.stage === 2) {
    const teams = o.sites.map((site) => {
      site.build = !built(s, site, 10);
      site.buildKind = 10;
      const team = occupy(s, site, soldier);
      site.staffed = !!team;
      return team && !site.build;
    });
    if (teams.every(Boolean)) {
      for (const site of o.sites) site.done = advance(site);
      if (o.sites[0].done) {
        unlock(s, o.outlet);
        next(s, 'Water receding. Strike the spillway controller!');
      }
    }
  }
  return o.stage === 3 && !find(s, o.outlet.id);
}

function rescue(s, o) {
  if (o.stage === 1) {
    if (!broken(s, o)) return false;
    o.sites = o.sites.map((site) => reopen(site, 'rig', 40, true));
    next(s, 'Locks open. Build a workshop outpost to supply repair kits.');
  }
  if (!o.shop.done) {
    if (!built(s, o.shop, 6)) return false;
    o.shop.done = true;
    note(s, 'Repair kits ready. Park one engineer inside each rig ring.');
  }
  for (const site of o.sites) {
    if (site.done) continue;
    if (site.driver) {
      const worker = find(s, site.driver);
      if (!worker) {
        site.driver = null;
        site.ticks = site.progress = 0;
        note(s, 'Rig disabled. Send another engineer for the crew.');
      } else if (inside(worker, depot)) {
        site.done = true;
        worker.max = stats(worker).hp;
        worker.hp = Math.min(worker.max, worker.hp);
        note(s, 'Repair crew home. ' + count(o.sites) + ' of 3 safe.');
      }
      continue;
    }
    const worker = occupy(s, site, (u) => engineer(u) && !o.sites.some((v) => !v.done && v.driver === u.id));
    if (worker && advance(site)) {
      site.driver = worker.id;
      // The crew boards the player's own engineer. Its borrowed armor protects
      // the ride home, while the player retains control over route and escort.
      worker.max += 250;
      worker.hp += 250;
      if (o.stage === 2) next(s, 'Crew aboard. Drive the marked engineer back to your Citadel.');
      else note(s, 'Rig repaired. Bring this engineer home.');
    }
  }
  return o.sites.every((site) => site.done);
}

function convoy(s, o) {
  const destination = destinations[o.stage - 1];
  if (!o.carrier) {
    if (s.delivered.minerals < loads[o.stage - 1] || !occupy(s, { ...yard }, soldier)) return false;
    const u = spawn(s, 8, 0, yard.x, yard.z);
    u.max = u.hp = 820;
    u.convoy = o.stage;
    o.carrier = u.id;
    o.survivors = 1;
    note(s, 'Oxygen carrier leaving for ' + destination.label + '.');
  }
  const truck = find(s, o.carrier);
  if (!truck) {
    o.carrier = null;
    o.survivors = 0;
    note(s, 'Load lost. Return troops to the yard to launch a replacement.');
  } else if (reachedGate(s, truck, destination)) {
    // The unloaded hauler rejoins its fleet as heavy armor. Keep its id and hull
    // fraction so the feed can still resolve incoming fire on the arrival tick.
    delete truck.convoy;
    truck.order = null;
    const heavy = stats(truck);
    truck.hp = Math.ceil((truck.hp * heavy.hp) / truck.max);
    truck.max = heavy.hp;
    o.carrier = null;
    o.survivors = 0;
    if (o.stage === 3) return true;
    next(s, 'Oxygen delivered. ' + heavy.name + ' joins your army.');
  } else if (!truck.order) {
    truck.order = { type: 'move', x: destination.x, z: destination.z, pace: 0.245 };
  }
  return false;
}

function grid(s, o) {
  if (o.stage === 1) {
    if (secure(s, o.sites, engineer, ' disconnected. Gas drain reduced.')) {
      s.gasDue = 0;
      unlock(s, o.feeder);
      next(s, 'Grid traced. Destroy the feeder at the north end.');
    } else if (s.tick % (10 / DT) === 0) {
      siphon(s, (s.gasDue ?? 0) + o.sites.length - count(o.sites));
    }
  }
  if (o.stage === 2 && !find(s, o.feeder.id)) {
    unlock(s, o.siphon);
    next(s, 'The gate is stealing our power. Shut down the siphon!');
  }
  return o.stage === 3 && !find(s, o.siphon.id);
}

function hearing(s, o) {
  if (!find(s, o.hall.id)) {
    s.failure = 'hearing';
    s.failureText =
      'Assembly Hall fell before the recording could be heard. Build Spires around the Hall and keep a reserve nearby.';
    return false;
  }
  if (o.stage === 1 && secure(s, o.sites, soldier, ' on record.')) {
    unlock(s, o.jammer);
    next(s, 'All three voices are in. Clear the jammer to broadcast.');
  }
  if (o.stage === 2 && !find(s, o.jammer.id)) {
    o.sites = [];
    for (const [x, z, label] of [
      [8, 8, 'North censor'],
      [57, 53, 'East censor'],
    ]) {
      const boss = spawn(s, 9, 1, x, z);
      o.sites.push(target(boss, label));
      const ids = [boss.id, spawn(s, 3, 1, x + 1.8, z).id, spawn(s, 5, 1, x, z + 1.8).id];
      tacticsOrder(s, ids, { type: 'assault', x: o.hall.x, z: o.hall.z });
    }
    next(s, 'Two censor ships closing on Assembly Hall. Intercept them!');
  }
  return o.stage === 3 && broken(s, o);
}

const rules = { 7: settlement, 8: flood, 9: rescue, 10: convoy, 11: grid, 12: hearing };
export const tick = (s) => rules[s.mission](s, s.objective);

function tracked(s, site) {
  const u = find(s, site.id);
  return u ? { ...site, x: u.x, z: u.z } : { ...site, done: true };
}

export function markers(s) {
  const o = s.objective;
  switch (s.mission) {
    case 7: {
      const places = o.sites.map((site) => {
        const wantBase = !site.base || o.stage === 1;
        return {
          ...site,
          build: true,
          buildKind: wantBase ? 6 : 10,
          label: site.label + (wantBase ? ' outpost' : ' Spire'),
          done: wantBase ? !!site.base : site.done,
        };
      });
      if (o.stage === 3) {
        places.push(o.hall);
        const progress = Math.min(1, s.delivered.minerals / freight.minerals, s.delivered.gas / freight.gas);
        if (o.hall.done) places.push({ ...point(...HOME, 'Freight', 3.5), progress, done: progress === 1 });
      }
      return places;
    }
    case 8:
      if (o.stage === 3) return [tracked(s, o.outlet)];
      if (o.stage === 2)
        return o.sites.map((site) => ({
          ...site,
          label: site.contested
            ? site.label
            : site.name + (site.build ? ' Spire' : site.staffed ? ' online' : ' troops'),
        }));
      return o.sites;
    case 9: {
      if (o.stage === 2 && !o.shop.done) return [o.shop];
      const crews = o.sites.map((site) => {
        const u = !site.done && site.driver && find(s, site.driver);
        return u
          ? { ...point(u.x, u.z, site.name + ' crew', 1.5), id: u.id, worker: true, ally: true }
          : site;
      });
      if (o.stage === 3) crews.push({ ...depot, ally: true, done: count(o.sites) === 3 });
      return crews;
    }
    case 10: {
      const truck = find(s, o.carrier);
      const to = { ...destinations[o.stage - 1], extraction: true, done: s.result === 'victory' };
      if (to.done) return [to];
      if (!truck) return [{ ...yard, progress: Math.min(1, s.delivered.minerals / loads[o.stage - 1]) }, to];
      return [
        { ...point(truck.x, truck.z, 'Oxygen carrier', 1.5), id: truck.id, convoy: truck.convoy, ally: true },
        to,
      ];
    }
    case 11:
      return o.stage === 1 ? o.sites : [tracked(s, o.stage === 2 ? o.feeder : o.siphon)];
    case 12:
      return [
        ...(o.stage === 2
          ? [tracked(s, o.jammer)]
          : o.sites.map((site) => (site.id ? tracked(s, site) : site))),
        { ...o.hall, done: s.result === 'victory' },
      ];
  }
}

export function goalText(s) {
  const o = s.objective;
  const total = o.sites && count(o.sites);
  switch (s.mission) {
    case 7:
      if (o.stage === 1) return 'Outposts · ' + o.sites.filter((site) => site.base).length + '/2';
      if (o.stage === 2 || total < 2) return 'Fortified · ' + total + '/2';
      if (!o.hall.done) return 'Raise the command nexus';
      return (
        'M ' +
        Math.min(s.delivered.minerals, freight.minerals) +
        '/' +
        freight.minerals +
        ' · G ' +
        Math.min(s.delivered.gas, freight.gas) +
        '/' +
        freight.gas
      );
    case 8:
      if (o.stage === 1) return 'Gate locks · ' + total + '/2';
      if (o.stage === 2) return 'Water level · ' + Math.ceil(100 * (1 - o.sites[0].progress)) + '%';
      return 'Destroy the spillway';
    case 9:
      if (o.stage === 1) return 'Prison locks · ' + total + '/3';
      if (!o.shop.done) return 'Raise repair outpost';
      return 'Crews safe · ' + total + '/3';
    case 10: {
      if (s.result === 'victory') return 'Garrisons supplied · 3/3';
      if (o.carrier) return 'Escort · ' + destinations[o.stage - 1].label;
      const quota = loads[o.stage - 1];
      return 'Load ' + o.stage + ' · ' + Math.min(quota, s.delivered.minerals) + '/' + quota + ' M';
    }
    case 11:
      if (o.stage === 1) return 'Taps traced · ' + total + '/3';
      return o.stage === 2 ? 'Sever the feeder' : 'Destroy the siphon';
    case 12: {
      const hall = find(s, o.hall.id);
      const hp = hall ? Math.ceil((100 * hall.hp) / hall.max) : 0;
      const action =
        o.stage === 2 ? 'Jammer' : (o.stage === 1 ? 'Voices ' : 'Censors ') + total + '/' + o.sites.length;
      return action + ' · Hall ' + hp + '%';
    }
  }
}

export function guidance(s) {
  const o = s.objective;
  switch (s.mission) {
    case 7:
      if (!o.sites.every((site) => site.base))
        return 'Build an outpost in each district ring. Use the nearby mines and train more engineers at both outposts.';
      if (!o.sites.every((site) => site.spire))
        return 'Place a Spire inside each outpost ring. Keep both outposts and Spires operational. Replace any you lose.';
      if (!o.hall.done)
        return 'Clear the nexus site and build a third outpost inside its ring. Hold both districts while you build.';
      return 'Deliver 4,700 minerals and 1,300 gas across all bases. Earlier loads count and you can spend them. Keep the Hall and both districts standing.';
    case 8:
      if (o.stage === 1)
        return 'Destroy both marked Spires. Train two squads for the pumps and leave defenses at home.';
      if (o.stage === 2)
        return 'Build a Spire in each pump ring. Hold BOTH with combat troops for 90s together. Enemy presence pauses draining. Progress holds.';
      return 'The spillway shield is down. Regroup and destroy its controller before the flood returns.';
    case 9:
      if (o.stage === 1)
        return 'Destroy the three prison locks in any order. Keep engineers ready at home for the rescue.';
      if (!o.shop.done)
        return 'Build an outpost in the workshop ring to make repair kits. One engineer can make all three trips, or send several at once.';
      if (o.stage === 2)
        return 'Park one engineer inside each rig ring for 40 uncontested seconds. Choose Engineers, then Pick one and Move.';
      return 'Bring rescued crews to your Citadel. Park an engineer in each remaining rig ring for 40s. A lost ride can be replaced.';
    case 10:
      if (o.carrier)
        return (
          'Move ahead of the hauler to clear the road to ' +
          destinations[o.stage - 1].label +
          '. Once unloaded, the hauler joins your army as heavy armor and uses ' +
          STATS[8].supply + ' supply.'
        );
      if (s.delivered.minerals < loads[o.stage - 1])
        return (
          'Mine minerals for the next load. All deliveries count even if spent. Stage troops at the yard or clear the road to ' +
          destinations[o.stage - 1].label +
          '.'
        );
      return 'Bring a combat unit into the loading yard to dispatch the hauler. Clear out enemies first. Lost haulers can be replaced.';
    case 11:
      if (o.stage === 1)
        return (
          'Park an engineer at each tap for 40 uncontested seconds. Each steals 1 gas per 10s.' +
          (s.gasDue ? ' Next gas due to taps · ' + s.gasDue : ' Send troops in first.')
        );
      if (o.stage === 2)
        return 'The gas drain has stopped. Destroy the marked feeder Spire to expose the gate.';
      return 'The siphon runs through the red Citadel. Destroy it before the gate can draw power again.';
    case 12:
      if (o.stage === 1)
        return 'Hold each witness ring with combat units for 45 uncontested seconds. Fortify Assembly Hall. Losing it ends the hearing.';
      if (o.stage === 2)
        return 'Destroy the jammer to release the recording. Guard the Hall and pull exposed engineers home before the counterattack.';
      return 'Focus fire on one marked censor ship at a time. Keep Assembly Hall and your Citadel standing until both ships fall.';
  }
}
