import { DT, ENEMY, HOME, STATS, dist, find, note, spawn } from './state.mjs';
import { reachedGate, tacticsOrder } from './tactics.mjs';
import { haltWaves } from './waves.mjs';

const yard = [
  [10, 47, 11],
  [10, 53, 17],
  [3, 50, 14],
  [4, 52, 13],
  [5, 49, 9],
];
const scouts = [1, 7, 7, 5],
  skiffs = [2, 1, 5, 5],
  column = [3, 5, 5, 7];
const siege = [3, 5, 5, 4],
  armor = [8, 3, 5, 5],
  fleet = [8, 4, 3, 2, 5];
const strike = [9, 8, 4, 3, 5, 5];

export const missions = {
  13: {
    title: 'Two Meridians',
    place: 'Nacre Ring',
    operation: 'Triangulation',
    goal: 'Split your troops between both dishes at once. Plot four bearings and send an engineer with troops to board the ghost ship.',
    duration: 1260,
    guards: [
      [10, 56, 7],
      [10, 53, 7],
      [3, 56, 10],
      [5, 52, 8],
      [3, 13, 24],
      [5, 9, 25],
      [5, 41, 52],
      [2, 39, 54],
    ],
    waves: [
      [65, { North: scouts }],
      [158, { East: skiffs }],
      [249, { Causeway: column }],
      [349, { North: column }],
      [448, { East: siege }],
      [546, { Causeway: armor }],
      [652, { North: skiffs, East: scouts }],
      [751, { East: fleet }],
      [855, { North: armor }],
      [956, { Causeway: strike }],
      [1052, { North: column, East: siege }],
      [1170, { East: strike }],
    ],
  },
  14: {
    title: 'Anatomy of Defeat',
    place: 'Tern Graveyard',
    operation: 'Orbital salvage',
    goal: 'Send engineers to drifting wrecks. Escort their memory cores home, then recover the black box.',
    duration: 1320,
    guards: [
      ...yard,
      [3, 13, 24],
      [5, 17, 27],
      [2, 45, 54],
      [5, 47, 55],
      [9, 50, 11],
      [2, 51, 10],
      [2, 48, 14],
    ],
    waves: [
      [58, { East: scouts }],
      [144, { Causeway: column }],
      [243, { North: skiffs }],
      [347, { East: column }],
      [445, { North: siege }],
      [548, { Causeway: column }],
      [646, { North: scouts, East: skiffs }],
      [742, { Causeway: fleet }],
      [840, { East: armor }],
      [940, { North: fleet }],
      [1048, { North: siege, East: skiffs }],
      [1150, { East: strike }],
      [1250, { Causeway: strike }],
    ],
  },
  15: {
    title: 'Call and Response',
    place: 'Choir Array',
    operation: 'Codebreaking',
    goal: 'The ship sends three calls. Play each one backwards by moving troops to the transmitters, one note at a time.',
    duration: 1320,
    guards: [
      ...yard,
      [10, 10, 18],
      [3, 12, 19],
      [5, 11, 21],
      [3, 46, 50],
      [5, 48, 52],
      [1, 49, 53],
      [10, 38, 15],
      [3, 35, 19],
      [4, 38, 13],
    ],
    waves: [
      [70, { Causeway: scouts }],
      [166, { North: skiffs }],
      [262, { East: column }],
      [362, { Causeway: siege }],
      [464, { North: skiffs }],
      [557, { East: siege }],
      [649, { North: armor }],
      [740, { Causeway: skiffs, East: scouts }],
      [838, { East: fleet }],
      [943, { Causeway: armor }],
      [1038, { North: siege, East: column }],
      [1140, { Causeway: strike }],
      [1245, { North: fleet, East: siege }],
    ],
  },
  16: {
    title: 'The Price of a Mind',
    place: 'Umbra Basin',
    operation: 'Sabotage',
    goal: 'Cut four lunar sensors and the master link. Gas deliveries let one engineer bypass sensors. Troops can force a breach.',
    duration: 1260,
    guards: yard,
    waves: [
      [60, { East: scouts }],
      [150, { North: column }],
      [233, { East: siege }],
      [318, { Causeway: column }],
      [410, { East: skiffs, North: scouts }],
      [495, { North: armor }],
      [587, { Causeway: siege }],
      [679, { East: fleet }],
      [762, { North: siege, Causeway: skiffs }],
      [850, { Causeway: strike }],
      [935, { East: armor, North: column }],
      [1030, { North: strike }],
      [1120, { Causeway: fleet, East: siege }],
      [1205, { East: strike }],
    ],
  },
  17: {
    title: 'The Last Watch',
    place: 'Perigee Yard',
    operation: 'Fleet hunt',
    goal: 'Track the autonomous command ships. Destroy each flagship and break the launch yard at the red Citadel.',
    duration: 1380,
    guards: [...yard, [3, 49, 10]],
    waves: [
      [67, { North: scouts }],
      [164, { East: column }],
      [260, { Causeway: skiffs }],
      [354, { East: column }],
      [454, { East: skiffs }],
      [555, { Causeway: skiffs }],
      [653, { East: skiffs }],
      [758, { North: column }],
      [850, { East: column }],
      [954, { East: fleet }],
      [1056, { North: strike }],
      [1160, { Causeway: fleet }],
      [1258, { North: fleet, East: siege }],
      [1330, { Causeway: strike }],
    ],
  },
  18: {
    title: 'The Daughter War',
    place: 'The Glass Sea',
    operation: 'Memory recovery',
    goal: 'Build an archive Outpost. Recover three memory cores while keeping the archive online, then escort the bank home.',
    duration: 1380,
    guards: [
      ...yard,
      [3, 29, 40],
      [5, 30, 41],
      [5, 26, 42],
      [1, 28, 38],
      [8, 49, 12],
      [4, 50, 9],
      [2, 51, 11],
    ],
    waves: [
      [65, { Causeway: scouts }],
      [158, { East: skiffs }],
      [250, { North: column }],
      [342, { Causeway: siege }],
      [442, { East: column }],
      [540, { North: siege }],
      [636, { East: column }],
      [736, { North: skiffs }],
      [840, { East: fleet }],
      [938, { Causeway: strike }],
      [1024, { North: armor }],
      [1128, { North: siege, East: fleet }],
      [1228, { East: strike }],
      [1320, { North: fleet, Causeway: armor }],
    ],
  },
};

const enemyCore = (s) => s.units.find((u) => u.side && u.core);
const soldier = (u) => !u.side && !u.convoy && STATS[u.kind].speed && STATS[u.kind].damage;
const point = ([x, z], label, radius = 4.5) => ({ x, z, label, radius, done: false });
const ring = (pos, label, seconds, radius) => ({
  ...point(pos, label, radius),
  seconds,
  ticks: 0,
  progress: 0,
  contested: false,
});
const inside = (site, u) => dist(u, site) <= site.radius;
const near = (s, site, accept) => s.units.some((u) => accept(u) && inside(site, u));
const hostile = (u) => u.side === 1;
const engineer = (u) => !u.side && u.kind === 0;
function charge(site, active) {
  if (active) site.ticks++;
  site.progress = Math.min(1, (site.ticks * DT) / site.seconds);
  return site.progress >= 1;
}

// Local responses belong to the site that woke them. They approach from the
// rim of the field and remain in play even after the launch yard falls.
function sortie(s, kinds, [x, z], target) {
  const ids = kinds.map((kind, i) => spawn(s, kind, 1, x + (i % 3) - 1, z + Math.floor(i / 3)).id);
  tacticsOrder(s, ids, { type: 'assault', x: target.x, z: target.z });
  return ids;
}

// Each completed pair covers one replacement Line unit while the squads are split.
const bearingReward = 65;
const bearings = [
  [
    [11, 25],
    [40, 52],
  ],
  [
    [30, 19],
    [53, 42],
  ],
  [
    [17, 9],
    [35, 31],
  ],
  [
    [44, 14],
    [59, 29],
  ],
];
function dishes(s) {
  const o = s.objective;
  const pair = bearings[o.stage - 1];
  if (pair) {
    o.sites = pair.map((p, i) => ring(p, i ? 'East dish' : 'West dish', 32));
    if (o.stage > 1) {
      sortie(s, o.stage < 4 ? skiffs : siege, [6, 3], o.sites[0]);
      sortie(s, o.stage < 4 ? scouts : column, [61, 49], o.sites[1]);
    }
  } else {
    o.sites = [{ ...ring([34, 8], 'Ghost ship', 36), worker: true }];
    sortie(s, fleet, [20, 3], o.sites[0]);
    sortie(s, column, [56, 4], o.sites[0]);
  }
}

function triangulate(s) {
  const o = s.objective;
  let ready = 0;
  for (const site of o.sites) {
    site.occupied = near(s, site, soldier) && (!site.worker || near(s, site, engineer));
    site.contested = site.occupied && near(s, site, hostile);
    if (site.occupied && !site.contested) ready++;
  }
  o.ready = ready;
  if (ready < o.sites.length) return false;
  for (const site of o.sites) site.done = charge(site, true);
  if (!o.sites[0].done) return false;
  if (o.stage === 5) return true;
  s.minerals += bearingReward;
  o.stage++;
  note(
    s,
    o.stage === 5
      ? `Position fixed. +${bearingReward} minerals. Send an engineer with troops to board!`
      : `Bearing saved. +${bearingReward} minerals. Next pair in range.`,
  );
  o.ready = 0;
  dishes(s);
  return false;
}

const debris = [
  [
    [
      [15, 26],
      [46, 54],
    ],
    [
      [4, 14],
      [61, 58],
    ],
  ],
  [
    [
      [34, 30],
      [10, 9],
    ],
    [
      [43, 20],
      [4, 23],
    ],
  ],
  [
    [
      [56, 32],
      [34, 9],
    ],
    [
      [61, 46],
      [19, 3],
    ],
  ],
  [[[44, 17]], [[60, 9]]],
];
function drift(site, [x, z], time, index) {
  const angle = time / 24 + index * Math.PI;
  site.x = x + 3 * Math.sin(angle);
  site.z = z + 3 * Math.cos(angle);
}
function wrecks(s) {
  const o = s.objective;
  const [locations, gates] = debris[o.stage - 1];
  o.sites = locations.map((pos, i) => {
    const label = o.stage === 4 ? 'Black box' : 'Wreck ' + (o.recovered + i + 1);
    const site = ring(pos, label, 18, 4);
    if (o.stage > 1) sortie(s, o.stage === 4 ? fleet : i ? skiffs : column, gates[i], site);
    drift(site, pos, s.time, i);
    return site;
  });
}

function salvage(s) {
  const o = s.objective;
  for (const [i, site] of o.sites.entries()) {
    if (site.done) continue;
    if (site.id) {
      const worker = find(s, site.id);
      if (!worker) {
        // Leave the recorder where its carrier fell. A replacement need not
        // chase the original wreck or repeat a successful salvage operation.
        delete site.id;
        site.dropped = true;
        note(s, 'Memory core dropped. Send another engineer to the ring.');
      } else {
        site.x = worker.x;
        site.z = worker.z;
        if (inside(o.home, worker)) {
          // Release the worker immediately. A single surviving engineer can
          // retrieve both recorders in a band, including after a reload.
          delete site.id;
          site.done = true;
          o.recovered++;
          s.minerals += 80;
          note(s, site.label + ' received. +80 minerals. Engineer ready.');
        } else if (!worker.order) {
          tacticsOrder(s, [worker.id], { type: 'move', x: o.home.x, z: o.home.z });
        }
        continue;
      }
    }
    if (!site.latched) drift(site, debris[o.stage - 1][0][i], s.time, i);
    // Passing miners and active builders keep their assignments. A wreck
    // latches as soon as a free engineer reaches it, even if then contested.
    const worker = s.units.find(
      (u) =>
        engineer(u) &&
        inside(site, u) &&
        !o.sites.some((w) => w.id === u.id) &&
        (!u.order || u.order.type === 'hold' || u.order.type === 'move'),
    );
    if (worker) site.latched = true;
    site.contested = !!worker && near(s, site, hostile);
    if (!worker || site.contested || !charge(site, !site.dropped)) continue;
    site.id = worker.id;
    tacticsOrder(s, [worker.id], { type: 'move', x: o.home.x, z: o.home.z });
    note(s, 'Memory core loaded. Escort the engineer home.');
  }
  if (!o.sites.every((p) => p.done)) return false;
  if (o.stage === 4) return true;
  o.stage++;
  wrecks(s);
  note(s, o.stage === 4 ? 'Find the black box in the inner ring.' : 'Two more wrecks in range.');
  return false;
}

const transmitters = [
  [[11, 19], 'Dawn', [4, 4]],
  [[47, 52], 'Noon', [61, 58]],
  [[37, 16], 'Dusk', [31, 3]],
];
const calls = [
  ['dusk', 'noon', 'dawn'],
  ['dusk', 'dawn', 'noon'],
  ['noon', 'dusk', 'dawn'],
];

function whistle(s) {
  const o = s.objective;
  const expected = o.call[2 - o.played];
  for (const [i, site] of o.sites.entries()) {
    const occupied = near(s, site, soldier);
    site.contested = occupied && near(s, site, hostile);
    if (!occupied) {
      site.latched = false;
      site.ticks = site.progress = 0;
    }
    // A squad still parked on the last transmitter must leave before it
    // can play again. Passing through a ring does not sound an instant note.
    if (!occupied || site.latched || site.contested || !charge(site, true)) continue;
    site.latched = true;
    o.echo = { time: s.time, note: site.label.toLowerCase() };
    if (o.echo.note !== expected) {
      o.mistakes++;
      note(s, 'False echo! Try ' + expected + ' next. Earlier notes are safe.');
      sortie(s, scouts, transmitters[i][2], site);
      return false;
    }
    o.played++;
    if (o.played === 3) {
      if (o.stage === 3) {
        for (const p of o.sites) p.done = true;
        return true;
      }
      o.stage++;
      o.call = [...calls[o.stage - 1]];
      o.played = 0;
      note(s, 'Phrase accepted. Listen to the next call.');
    } else note(s, site.label + ' confirmed. Play the next note.');
    const next = o.sites.findIndex((p) => p.label.toLowerCase() === o.call[2 - o.played]);
    sortie(s, o.stage === 1 ? scouts : o.stage === 2 ? skiffs : siege, transmitters[next][2], o.sites[next]);
    return false;
  }
  return false;
}

const links = [
  [[14, 20], 'West sensor', [4, 6]],
  [[46, 51], 'South sensor', [61, 53]],
  [[29, 10], 'North sensor', [13, 3]],
  [[56, 34], 'East sensor', [61, 18]],
  [[38, 24], 'Master link', [45, 9]],
];

function sensor(s) {
  const o = s.objective;
  const [pos, label] = links[o.stage - 1];
  o.sites = [{ ...ring(pos, label, 26), worker: true }];
  o.gas = 210 * o.stage;
  o.alarm = false;
  o.patrol = [];
}
function sabotage(s) {
  const o = s.objective;
  const [site] = o.sites;
  const troops = near(s, site, soldier);
  const crew = s.units.filter((u) => engineer(u) && inside(site, u));
  const quiet = !troops && crew.length === 1 && s.delivered.gas >= o.gas;
  if (!o.alarm && (troops || crew.length > 1)) {
    o.alarm = true;
    o.alarms++;
    const kinds = [scouts, skiffs, column, siege, fleet][o.stage - 1];
    o.patrol = sortie(s, kinds, links[o.stage - 1][2], site);
    note(s, 'Alarm! Destroy the patrol and hold the ring with troops or an engineer.');
  }
  site.contested = o.patrol.some((id) => find(s, id)) || near(s, site, hostile);
  if (site.contested || !(o.alarm ? troops || crew.length : quiet) || !charge(site, true)) return false;
  site.done = true;
  if (o.stage === 5) return true;
  o.stage++;
  sensor(s);
  note(s, 'Link cut. New sensor located.');
  return false;
}

// A flagship pays the mineral cost of a Heavy. Gas and training still come from home.
const flagshipSalvage = 215;
const companies = [
  [[11, 14], 'Lookout', [1, 7, 7, 5]],
  [[53, 50], 'Rook', [3, 3, 5, 5]],
  [[34, 9], 'Anvil', [8, 5, 5, 1]],
  [[32, 32], 'Mirror', [4, 2, 1, 5]],
  [[57, 29], 'Regent', [8, 4, 5, 5, 1]],
];
function flagship(s) {
  const o = s.objective;
  const [[x, z], label, escorts] = companies[o.stage - 1];
  const leader = spawn(s, 9, 1, x, z);

  o.sites = [{ ...point([x, z], label, 2), id: leader.id }];
  o.squad = [
    leader.id,
    ...escorts.map((kind, i) => spawn(s, kind, 1, x - 2 + (i % 3) * 2, z + (i < 3 ? 2 : -2)).id),
  ];
  o.leg = -1;
  o.lastTurn = s.time - 4;
}

function hunt(s) {
  const o = s.objective;
  const [site] = o.sites;
  const target = find(s, site.id);
  if (!target) {
    site.done = true;
    if (o.stage === 6) return true;
    // Only the escorts launched with this ship share its command circuit.
    // Destroying it first can avert the entire escort's remaining fire.
    for (const id of o.squad) {
      const escort = find(s, id);
      if (escort) escort.hp = 0;
    }
    s.minerals += flagshipSalvage;
    o.stage++;
    if (o.stage <= 5) {
      flagship(s);
      note(s, `${site.label} down. +${flagshipSalvage} minerals. Tracking ${o.sites[0].label}.`);
    } else {
      const yard = enemyCore(s);
      yard.shielded = false;
      haltWaves(s);
      o.sites = [{ ...point(ENEMY, 'Launch yard', 3.5), id: yard.id }];
      note(s, `No more launches. +${flagshipSalvage} minerals. Finish the yard.`);
    }
  } else if (o.stage <= 5) {
    site.x = target.x;
    site.z = target.z;
    if (!target.order && s.time - o.lastTurn > 3) {
      const [x, z] = companies[o.stage - 1][0];
      // The center patrol sweeps the upper rim of the array, away from
      // the supply lane. The remaining ships circle their berths.
      const legs =
        o.stage === 4
          ? [
              [4, -3],
              [-5, -2],
              [0, -7],
            ]
          : [
              [4, 4],
              [0, -4],
              [-5, 3],
            ];
      o.leg = (o.leg + 1) % legs.length;
      const [dx, dz] = legs[o.leg];
      o.lastTurn = s.time;
      tacticsOrder(s, o.squad, { type: 'assault', x: x + dx, z: z + dz });
    }
  }
  return false;
}

const memory = [
  [[11, 18], 'Voices', [4, 4], skiffs],
  [[49, 51], 'Cities', [61, 55], siege],
  [[32, 11], 'Oceans', [18, 3], fleet],
];
const path = [[45, 51], [23, 51], HOME];

function recover(s) {
  const o = s.objective;
  const [archive, core] = o.sites;
  if (o.stage < 5) {
    const online = s.units.find(
      (u) => !u.side && u.kind === 6 && !u.core && !u.building && inside(archive, u),
    );
    if (!online && archive.done) note(s, 'Archive lost. Rebuild your Outpost to resume.');
    archive.done = !!online;
    if (!online) return false;
    if (core) {
      const occupied = near(s, core, soldier);
      core.contested = occupied && near(s, core, hostile);
      if (!charge(core, occupied && !core.contested)) return false;
      core.done = true;
    }
    o.stage++;
    if (o.stage < 5) {
      const [pos, label, gate, patrol] = memory[o.stage - 2];
      const next = ring(pos, label, 46);
      o.sites = [archive, next];
      sortie(s, patrol, gate, next);
      sortie(s, o.stage === 2 ? scouts : column, [44, 22], archive);
      note(s, 'Memory core found. Protect the archive during transfer.');
    } else {
      const bank = spawn(s, 12, 0, online.x + 2.3, online.z);
      bank.convoy = 1;
      bank.hp = bank.max = 1150;
      o.survivors = 1;
      o.bank = bank.id;
      o.checkpoint = 0;
      note(s, 'Bank loaded. Escort the armored transport to the Citadel.');
      return escort(s);
    }
    return false;
  }
  return escort(s);
}

function escort(s) {
  const o = s.objective;
  const bank = find(s, o.bank);
  if (!bank) {
    o.survivors = 0;
    s.failure = 'memory';
    s.failureText =
      'The bank shattered on the way home. Keep a squad at the archive for the return journey. Clear the shore ahead of the transport.';
    return false;
  }
  if (o.gate && reachedGate(s, bank, o.gate)) {
    if (o.checkpoint === path.length - 1) return true;
    o.checkpoint++;
    o.gate = null;
  }
  if (!o.gate) {
    o.gate = point(path[o.checkpoint], ['South shore', 'Causeway', 'Home'][o.checkpoint], 3.5);
    const gate = [
      [61, 39],
      [30, 61],
      [4, 35],
    ][o.checkpoint];
    sortie(s, [armor, siege, skiffs][o.checkpoint], gate, o.gate);
    bank.order = null;
  }
  if (!bank.order) bank.order = { type: 'move', x: o.gate.x, z: o.gate.z, pace: 0.42 };
  return false;
}

export function init(s) {
  const o = (s.objective = { stage: 1, lastAlarm: -60 });
  switch (s.mission) {
    case 13:
      o.ready = 0;
      return dishes(s);
    case 14:
      o.recovered = 0;
      o.home = point(HOME, 'Home', 4);
      return wrecks(s);
    case 15:
      o.mistakes = o.played = 0;
      o.call = [...calls[0]];
      o.sites = transmitters.map(([pos, label]) => ring(pos, label, 18));
      break;
    case 16:
      o.alarms = 0;
      return sensor(s);
    case 17: {
      const yard = enemyCore(s);
      yard.shielded = true;
      yard.shieldHint = 'Launch yard sealed. Destroy all five flagships.';
      return flagship(s);
    }
    case 18:
      o.sites = [{ ...point([28, 41], 'Archive'), build: true }];
  }
}

const objectives = [triangulate, salvage, whistle, sabotage, hunt, recover];
export function tick(s) {
  return objectives[s.mission - 13](s);
}

export function markers(s) {
  const o = s.objective;
  if (s.mission === 14) {
    const active = o.sites.map((site) =>
      site.id
        ? {
            ...point([site.x, site.z], 'Loaded ' + site.id, 1.5),
            id: site.id,
            ally: true,
            worker: true,
            done: site.done,
          }
        : { ...site, worker: true },
    );
    if (o.sites.some((p) => p.id && !p.done)) active.push(o.home);
    return active;
  }
  if (s.mission === 16 && o.alarm) {
    // A defender can pull a patrol away from the link. Keep a surviving
    // ship locatable while it can still suspend the cut.
    for (const id of o.patrol) {
      const u = find(s, id);
      if (u && !inside(o.sites[0], u)) return [...o.sites, { ...point([u.x, u.z], 'Patrol', 1.5), id }];
    }
  }
  if (s.mission === 18 && o.stage === 5) {
    const bank = find(s, o.bank);
    const sites = [];
    if (bank)
      sites.push({ ...point([bank.x, bank.z], 'Bank', 1.5), convoy: 1, id: bank.id, done: !!s.result });
    if (o.gate && o.checkpoint < 2) sites.push({ ...o.gate, checkpoint: o.checkpoint + 1 });
    sites.push({ ...point(HOME, 'Home', 3.5), extraction: true, done: s.result === 'victory' });
    return sites;
  }
  return o.sites;
}

export function goalText(s) {
  const o = s.objective;
  switch (s.mission) {
    case 13:
      return o.stage === 5 ? 'Board the ghost ship' : 'Bearing ' + o.stage + '/4 · ' + o.ready + '/2 linked';
    case 14:
      return o.stage === 4 ? 'Recover the black box' : 'Cores home · ' + o.recovered + '/6';
    case 15:
      return 'Call ' + o.stage + '/3 · ' + o.played + '/3 notes';
    case 16:
      return o.sites[0].label + ' · ' + o.stage + '/5';
    case 17:
      return o.stage === 6 ? 'Destroy the launch yard' : 'Hunt ' + o.sites[0].label + ' · ' + o.stage + '/5';
    case 18:
      if (o.stage === 5) return 'Escort bank · ' + (o.checkpoint + 1) + '/3';
      return !o.sites[0].done ? 'Build archive Outpost' : 'Download · ' + (o.stage - 1) + '/3';
  }
}

export function guidance(s) {
  const o = s.objective;
  switch (s.mission) {
    case 13:
      return o.stage === 5
        ? 'Send an engineer with troops to board the ghost ship. Hold its ring clear of enemies for 36s.'
        : `Split your troops. Hold both rings at once for 32s. Empty or contested rings pause progress. Each bearing earns ${bearingReward} minerals.`;
    case 14:
      if (o.sites.some((p) => p.dropped && !p.id && !p.done))
        return 'A core is down. Send a free engineer to its ring for immediate pickup. Escort it back to your home Citadel.';
      return o.sites.some((p) => p.id && !p.done)
        ? 'Escort loaded engineers home. To recall a diverted crew, select its Loaded tag and move it to the home Citadel.'
        : 'Move one engineer into each drifting ring. Keep enemies out for 18s. Cover the trip home. Each delivery yields 80 minerals.';
    case 15:
      return (
        'Heard ' +
        o.call.join(' · ') +
        '. Reply backwards. Hold each ring with troops for 18s. Wrong notes draw patrols. Leave before playing again.'
      );
    case 16: {
      if (o.alarm)
        return 'Alarm! Kill the patrol. Keep an engineer or troops in the ring for 26s to finish the cut.';
      const gas = Math.min(s.delivered.gas, o.gas);
      return (
        'Send one engineer alone for 26s. Bypass needs ' +
        gas +
        '/' +
        o.gas +
        ' gas delivered. Extra engineers or troops trigger a patrol.'
      );
    }
    case 17:
      return o.stage === 6
        ? 'No new launches. Clear the remaining patrols, reinforce and storm the unshielded red Citadel.'
        : `Focus each moving flagship. Its escorts shut down when it falls. Salvage yields ${flagshipSalvage} minerals. Defend home between hunts.`;
    case 18:
      if (o.stage === 5)
        return 'Stay ahead of the bank. The transport follows the shore home. Clear each ambush before it arrives.';
      return !o.sites[0].done
        ? 'Send an engineer to build an Outpost in the archive ring. Leave troops behind to guard it.'
        : 'Hold the marked core with troops for 46 uncontested seconds. Keep the archive Outpost online. Rebuild it to resume a transfer.';
  }
}
