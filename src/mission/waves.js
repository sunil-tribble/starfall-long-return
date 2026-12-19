import { operation } from './operations.js';
import { ENEMY, HOME, dist, find, note, spawn } from './state.js';
import { convoyTarget } from './objectives.js';
import { tacticsOrder } from './tactics.js';

const strider = 1,
  raider = 2,
  kestrel = 3,
  oracle = 4,
  guard = 5,
  runner = 7,
  bastion = 8,
  auriga = 9,
  spire = 10;
const lanes = {
  Causeway: { gate: [45, 19] },
  North: { gate: [42, 11], turn: [11, 23] },
  East: { gate: [53, 22], turn: [41, 53] },
};

// Each column departs the citadel together. Its slowest vehicle sets the pace.
const lastLight = [
  [60, { Causeway: [strider, runner, runner, guard, guard] }],
  [160, { North: [raider, raider, guard, guard] }],
  [260, { East: [kestrel, guard, guard, runner, runner] }],
  [360, { Causeway: [kestrel, kestrel, guard, guard, guard] }],
  [
    460,
    {
      North: [raider, strider, runner],
      East: [raider, guard, runner],
    },
  ],
  [560, { Causeway: [kestrel, kestrel, guard, guard, oracle] }],
  [
    660,
    {
      Causeway: [bastion, guard, guard, guard],
      North: [raider, strider, runner],
    },
  ],
  [
    760,
    {
      North: [kestrel, raider, guard, guard],
      East: [kestrel, raider, guard, guard],
    },
  ],
  [860, { Causeway: [bastion, kestrel, kestrel, guard, guard, oracle, oracle] }],
  [
    960,
    {
      Causeway: [bastion, kestrel, guard, guard, oracle],
      East: [raider, raider, guard, guard, strider],
    },
  ],
  [
    1050,
    {
      North: [bastion, kestrel, guard, guard],
      East: [bastion, kestrel, guard, guard],
    },
  ],
  [
    1130,
    {
      Causeway: [bastion, kestrel, guard, guard, oracle, auriga],
      North: [kestrel, raider, guard, guard],
      East: [kestrel, raider, guard, guard],
    },
  ],
];

// Later operations deploy their own garrisons and finite counterattacks.
// Relay patrols cross the capture rings, while the fuel raids favor the east.
const plans = [
  null,
  lastLight,
  // Dead Air
  [
    [55, { Causeway: [strider, guard, runner, runner] }],
    [122, { North: [raider, guard, guard, runner] }],
    [197, { East: [kestrel, strider, guard, guard] }],
    [274, { Causeway: [kestrel, guard, guard, oracle] }],
    [350, { North: [kestrel, raider, guard], East: [raider, strider, guard] }],
    [438, { East: [bastion, guard, guard, oracle, strider] }],
    [530, { North: [kestrel, guard, guard, oracle], Causeway: [raider, raider, guard, guard] }],
  ],
  // The Long Haul
  [
    [55, { East: [strider, runner, runner] }],
    [120, { Causeway: [strider, guard, guard, runner] }],
    [192, { East: [raider, guard, runner, runner] }],
    [267, { North: [kestrel, guard, guard] }],
    [339, { East: [kestrel, kestrel, guard, guard] }],
    [423, { Causeway: [raider, guard, guard], East: [raider, raider, runner] }],
    [497, { East: [bastion, kestrel, guard, guard, oracle] }],
    [570, { North: [kestrel, guard, guard, oracle], East: [kestrel, raider, guard, guard] }],
    [644, { Causeway: [bastion, guard, guard, oracle], East: [bastion, kestrel, guard, guard, oracle] }],
  ],
  // Safe Passage
  [
    [50, { Convoy: [strider, runner, runner] }],
    [98, { Convoy: [guard, raider, guard, runner] }],
    [148, { North: [guard, raider, guard], Convoy: [kestrel, guard, guard] }],
    [201, { Convoy: [raider, guard, runner, runner] }],
    [254, { Convoy: [kestrel, guard, guard, oracle] }],
    [288, { Convoy: [raider, raider, strider, runner] }],
  ],
  // The Witness
  [
    [62, { Causeway: [strider, guard, runner, runner] }],
    [142, { North: [raider, guard, guard] }],
    [220, { East: [kestrel, guard, guard, runner] }],
    [300, { Causeway: [raider, raider, guard, guard] }],
    [391, { North: [kestrel, guard, runner], East: [raider, strider, runner] }],
    [462, { Causeway: [bastion, kestrel, guard, guard, oracle] }],
    [539, { North: [raider, raider, guard, guard], East: [kestrel, kestrel, guard, guard] }],
    [602, { Causeway: [bastion, guard, guard, oracle, auriga] }],
  ],
  // A Sky for Two
  [
    [60, { Causeway: [strider, guard, guard, runner] }],
    [150, { East: [raider, guard, guard, strider] }],
    [235, { North: [kestrel, strider, guard, guard] }],
    [328, { Causeway: [raider, kestrel, guard, guard] }],
    [421, { North: [raider, strider, guard], East: [kestrel, guard, guard] }],
    [510, { Causeway: [bastion, kestrel, guard, guard, oracle] }],
    [590, { Causeway: [bastion, kestrel, guard, guard, oracle, auriga] }],
    [
      655,
      { North: [bastion, kestrel, guard, guard, oracle], East: [bastion, kestrel, guard, guard, oracle] },
    ],
  ],
];
const plan = (s) => operation(s.mission)?.waves ?? plans[s.mission ?? 1];

// Scripted columns head for a field objective, then join the assault on home.
function column(lane) {
  const [x, z, gx = 45, gz = 19] = lane.slice(1).split(',').map(Number);
  return { gate: [gx, gz], turn: [x, z] };
}
function routeLabel(lane) {
  if (!lane.startsWith('@')) return lane;
  const {
    turn: [x, z],
  } = column(lane);
  return (z < 32 ? 'North' : 'South') + (x < 32 ? 'west' : 'east');
}

function schedule(s, index) {
  const next = plan(s)[index];
  s.wave = index;
  s.nextWave = next?.[0] ?? null;
  s.waveRoute = next ? [...new Set(Object.keys(next[1]).map(routeLabel))].join(' + ') : null;
  s.waveWarned = false;
}

// Each guard is placed once. Casualties and damage carry over between sorties.
const approach = [
  [spire, 47, 11],
  [spire, 48, 16],
  [spire, 53, 17],
];
const watch = [...approach, [spire, 56, 8], [bastion, 50, 14], [kestrel, 49, 10], [kestrel, 54, 15]];
const guards = [
  null,
  [...watch, [guard, 51, 8], [guard, 56, 13], [oracle, 51, 13], [oracle, 49, 12], [bastion, 52, 15]],
  [
    ...watch,
    [spire, 14, 24],
    [kestrel, 12, 25],
    [guard, 15.5, 26],
    [guard, 13, 27],
    [runner, 12, 23],
    [spire, 40, 49],
    [kestrel, 38, 48],
    [kestrel, 41.5, 51],
    [guard, 37, 50],
    [guard, 41, 47],
    [oracle, 43, 48],
  ],
  [...watch, [strider, 39, 47], [runner, 39, 49], [kestrel, 28, 31], [guard, 28, 33], [guard, 27, 33]],
  [
    ...watch,
    [strider, 20, 35],
    [runner, 19, 34],
    [guard, 22, 35],
    [kestrel, 30, 30],
    [raider, 32, 30],
    [guard, 31, 32],
    [kestrel, 43, 37],
    [guard, 40, 36],
    [strider, 44, 39],
    [guard, 41, 37],
    [spire, 54, 42],
    [guard, 56, 45],
    [guard, 50, 44],
    [raider, 54, 47],
  ],
  [
    ...watch,
    [kestrel, 11, 23],
    [strider, 15, 22],
    [guard, 13, 24],
    [guard, 16, 20],
    [oracle, 13, 18],
    [kestrel, 32, 33],
    [kestrel, 35, 31],
    [guard, 30, 31],
    [guard, 34, 34],
    [oracle, 35, 28],
    [kestrel, 44, 49],
    [raider, 45, 46],
    [raider, 48, 50],
    [guard, 43, 47],
    [guard, 46, 51],
  ],
  [
    ...approach,
    [bastion, 50, 14],
    [kestrel, 54, 15],
    [oracle, 49, 12],
    [guard, 51, 8],
    [kestrel, 29, 19],
    [kestrel, 26, 17],
    [guard, 27, 20],
    [guard, 32, 17],
    [oracle, 28, 13],
    [kestrel, 46, 34],
    [raider, 47, 37],
    [raider, 50, 36],
    [guard, 46, 32],
    [guard, 51, 35],
    [oracle, 52, 33],
  ],
];

export function initWaves(s) {
  s.wavesTotal = plan(s).length;
  s.flanks = [];
  schedule(s, 0);
  spawn(s, 6, 1, ...ENEMY).core = true;
  for (const [kind, x, z] of operation(s.mission)?.guards ?? guards[s.mission ?? 1]) spawn(s, kind, 1, x, z);
}

export function haltWaves(s) {
  s.nextWave = s.waveRoute = null;
  s.waveWarned = false;
}

function assault(s, ids, [x, z]) {
  tacticsOrder(s, ids, { type: 'assault', x, z });
}

function launch(s, lane, kinds) {
  const convoy = lane === 'Convoy' && convoyTarget(s);
  const {
    gate: [x, z],
    turn,
  } = convoy
    ? { gate: s.objective.checkpoint < 2 ? lanes.North.gate : lanes.East.gate, turn: [convoy.x, convoy.z] }
    : (lanes[lane] ?? column(lane));
  const [tx, tz] = turn ?? HOME;
  const length = Math.hypot(tx - x, tz - z) || 1;
  const dx = (tx - x) / length,
    dz = (tz - z) / length;
  const width = Math.ceil(Math.sqrt(kinds.length));
  const ids = kinds.map((kind, i) => {
    const across = ((i % width) - (width - 1) / 2) * 1.5;
    const back = Math.floor(i / width) * 1.5;
    return spawn(s, kind, 1, x + across * dz - back * dx, z - across * dx - back * dz).id;
  });
  assault(s, ids, turn ?? HOME);
  if (turn) s.flanks.push({ ids, x: tx, z: tz, convoy: !!convoy });
}

export function waveTick(s) {
  // Preserve pending turns across saves, including on the final approach after the last launch.
  for (let i = s.flanks.length - 1; i >= 0; i--) {
    const flank = s.flanks[i];
    if (flank.convoy) {
      // Intercept at the next advertised checkpoint. An escort clearing
      // the road ahead can engage the raiders before the convoy arrives.
      const target = convoyTarget(s);
      if (!flank.ids.some((id) => find(s, id))) s.flanks.splice(i, 1);
      else if (flank.x !== target.x || flank.z !== target.z) {
        flank.x = target.x;
        flank.z = target.z;
        assault(s, flank.ids, [flank.x, flank.z]);
      }
      continue;
    }
    let advancing = false;
    for (const id of flank.ids) {
      const u = find(s, id);
      if (!u) continue;
      // The first arrival turns the whole formation. Earlier losses must not stall it.
      if (!u.order || dist(u, flank) <= 2.5) {
        assault(s, flank.ids, HOME);
        advancing = false;
        break;
      }
      advancing = true;
    }
    if (!advancing) s.flanks.splice(i, 1);
  }
  if (s.nextWave === null || s.time < s.nextWave - 20 || (s.waveWarned && s.time < s.nextWave)) return;
  if (!s.units.some((u) => u.side === 1 && u.core && u.hp > 0)) return haltWaves(s);
  const label = s.wave === s.wavesTotal - 1 ? 'Final wave' : 'Wave ' + (s.wave + 1);
  if (s.time < s.nextWave) {
    note(s, label + ' in 20s · ' + s.waveRoute);
    s.waveWarned = true;
    return;
  }
  const groups = plan(s)[s.wave][1];
  for (const [lane, kinds] of Object.entries(groups)) launch(s, lane, kinds);
  note(s, label + ' inbound · ' + s.waveRoute);
  schedule(s, s.wave + 1);
}
