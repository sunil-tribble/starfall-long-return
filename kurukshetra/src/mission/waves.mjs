import { factionOf } from '../armada/catalog.mjs';
import { operation } from './operations.mjs';
import { ENEMY, HOME, dist, find, note, spawn } from './state.mjs';
import { convoyTarget } from './objectives.mjs';
import { tacticsOrder } from './tactics.mjs';
import { approachesFor } from './layouts.mjs';

const scout = 1,
  interceptor = 2,
  assaultMech = 3,
  artillery = 4,
  line = 5,
  bomber = 7,
  heavy = 8,
  battleship = 9,
  spire = 10,
  escort = 11,
  carrier = 13;
const lanes = {
  Causeway: { gate: [45, 19] },
  North: { gate: [42, 11], turn: [11, 23] },
  East: { gate: [53, 22], turn: [41, 53] },
};

// Each column departs the citadel together. Its slowest vehicle sets the pace.
const lastLight = [
  [60, { Causeway: [scout, bomber, bomber, line, line] }],
  [160, { North: [interceptor, interceptor, line, line] }],
  [260, { East: [assaultMech, line, line, bomber, bomber] }],
  [360, { Causeway: [assaultMech, assaultMech, line, line, line] }],
  [
    460,
    {
      North: [interceptor, scout, bomber],
      East: [interceptor, line, bomber],
    },
  ],
  [560, { Causeway: [assaultMech, assaultMech, line, line, artillery] }],
  [
    660,
    {
      Causeway: [heavy, line, line, line],
      North: [interceptor, scout, bomber],
    },
  ],
  [
    760,
    {
      North: [assaultMech, interceptor, line, line],
      East: [assaultMech, interceptor, line, line],
    },
  ],
  [860, { Causeway: [heavy, assaultMech, assaultMech, line, line, artillery, artillery] }],
  [
    960,
    {
      Causeway: [heavy, assaultMech, line, line, artillery],
      East: [interceptor, interceptor, line, line, scout],
    },
  ],
  [
    1050,
    {
      North: [heavy, assaultMech, line, line],
      East: [heavy, assaultMech, line, line],
    },
  ],
  [
    1130,
    {
      Causeway: [heavy, assaultMech, line, line, artillery, battleship],
      North: [assaultMech, interceptor, line, line],
      East: [assaultMech, interceptor, line, line],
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
    [55, { Causeway: [scout, line, bomber, bomber] }],
    [122, { North: [interceptor, line, line, bomber] }],
    [197, { East: [assaultMech, scout, line, line] }],
    [274, { Causeway: [assaultMech, line, line, artillery] }],
    [350, { North: [assaultMech, interceptor, line], East: [interceptor, scout, line] }],
    [438, { East: [heavy, line, line, artillery, scout] }],
    [530, { North: [assaultMech, line, line, artillery], Causeway: [interceptor, interceptor, line, line] }],
  ],
  // The Long Haul
  [
    [55, { East: [scout, bomber, bomber] }],
    [120, { Causeway: [scout, line, line, bomber] }],
    [192, { East: [interceptor, line, bomber, bomber] }],
    [267, { North: [assaultMech, line, line] }],
    [339, { East: [assaultMech, assaultMech, line, line] }],
    [423, { Causeway: [interceptor, line, line], East: [interceptor, interceptor, bomber] }],
    [497, { East: [heavy, assaultMech, line, line, artillery] }],
    [570, { North: [assaultMech, line, line, artillery], East: [assaultMech, interceptor, line, line] }],
    [644, { Causeway: [heavy, line, line, artillery], East: [heavy, assaultMech, line, line, artillery] }],
  ],
  // Safe Passage
  [
    [50, { Convoy: [scout, bomber, bomber] }],
    [98, { Convoy: [line, interceptor, line, bomber] }],
    [148, { North: [line, interceptor, line], Convoy: [assaultMech, line, line] }],
    [201, { Convoy: [interceptor, line, bomber, bomber] }],
    [254, { Convoy: [assaultMech, line, line, artillery] }],
    [288, { Convoy: [interceptor, interceptor, scout, bomber] }],
  ],
  // The Witness
  [
    [62, { Causeway: [scout, line, bomber, bomber] }],
    [142, { North: [interceptor, line, line] }],
    [220, { East: [assaultMech, line, line, bomber] }],
    [300, { Causeway: [interceptor, interceptor, line, line] }],
    [391, { North: [assaultMech, line, bomber], East: [interceptor, scout, bomber] }],
    [462, { Causeway: [heavy, assaultMech, line, line, artillery] }],
    [539, { North: [interceptor, interceptor, line, line], East: [assaultMech, assaultMech, line, line] }],
    [602, { Causeway: [heavy, line, line, artillery, battleship] }],
  ],
  // A Sky for Two
  [
    [60, { Causeway: [scout, line, line, bomber] }],
    [150, { East: [interceptor, line, line, scout] }],
    [235, { North: [assaultMech, scout, line, line] }],
    [328, { Causeway: [interceptor, assaultMech, line, line] }],
    [421, { North: [interceptor, scout, line], East: [assaultMech, line, line] }],
    [510, { Causeway: [heavy, assaultMech, line, line, artillery] }],
    [590, { Causeway: [heavy, assaultMech, line, line, artillery, battleship] }],
    [
      655,
      {
        North: [heavy, assaultMech, line, line, artillery],
        East: [heavy, assaultMech, line, line, artillery],
      },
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

// Each defender is placed once. Casualties and damage carry over between sorties.
const approach = [
  [spire, 47, 11],
  [spire, 48, 16],
  [spire, 53, 17],
];
const watch = [...approach, [spire, 56, 8], [heavy, 50, 14], [assaultMech, 49, 10], [assaultMech, 54, 15]];
const guards = [
  null,
  [...watch, [line, 51, 8], [line, 56, 13], [artillery, 51, 13], [line, 49, 12], [line, 52, 15]],
  [
    ...watch,
    [spire, 14, 24],
    [assaultMech, 12, 25],
    [line, 15.5, 26],
    [line, 13, 27],
    [bomber, 12, 23],
    [spire, 40, 49],
    [assaultMech, 38, 48],
    [assaultMech, 41.5, 51],
    [line, 37, 50],
    [line, 41, 47],
    [artillery, 43, 48],
  ],
  [...watch, [scout, 39, 47], [bomber, 39, 49], [assaultMech, 28, 31], [line, 28, 33], [line, 27, 33]],
  [
    ...watch,
    [scout, 20, 35],
    [bomber, 19, 34],
    [line, 22, 35],
    [assaultMech, 30, 30],
    [interceptor, 32, 30],
    [line, 31, 32],
    [assaultMech, 43, 37],
    [line, 40, 36],
    [scout, 44, 39],
    [line, 41, 37],
    [spire, 54, 42],
    [line, 56, 45],
    [line, 50, 44],
    [interceptor, 54, 47],
  ],
  [
    ...watch,
    [assaultMech, 11, 23],
    [scout, 15, 22],
    [line, 13, 24],
    [line, 16, 20],
    [artillery, 13, 18],
    [assaultMech, 32, 33],
    [assaultMech, 35, 31],
    [line, 30, 31],
    [line, 34, 34],
    [artillery, 35, 28],
    [assaultMech, 44, 49],
    [interceptor, 45, 46],
    [interceptor, 48, 50],
    [line, 43, 47],
    [line, 46, 51],
  ],
  [
    ...approach,
    [heavy, 50, 14],
    [assaultMech, 54, 15],
    [artillery, 49, 12],
    [line, 51, 8],
    [assaultMech, 29, 19],
    [assaultMech, 26, 17],
    [line, 27, 20],
    [line, 32, 17],
    [artillery, 28, 13],
    [assaultMech, 46, 34],
    [interceptor, 47, 37],
    [interceptor, 50, 36],
    [line, 46, 32],
    [line, 51, 35],
    [artillery, 52, 33],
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

// The campaign owns timing, destinations and column size. Fleets equip the
// same sortie differently without mutating shared scripts or future saves.
function complement(s, kinds) {
  const fleet = factionOf(s, 1);
  const paired = (kind, i) => kinds.indexOf(kind) < i;
  return kinds.map((kind, i) => {
    // A single bomber screens the early scout patrol. Later air groups bring
    // a frigate, while a carrier can stand in for a battleship in a strike.
    if (kind === bomber && paired(kind, i)) return fleet === 0 ? line : scout;
    if (kind === interceptor && paired(kind, i) && s.wave >= 4) return escort;
    if (kind === battleship && (fleet === 1 || s.wave % 2)) return carrier;
    if (kind === assaultMech && paired(kind, i) && fleet === 2) return artillery;
    if (kind === scout && fleet === 0 && s.wave >= 3) return line;
    return kind;
  });
}

function launch(s, lane, kinds) {
  const surveyed = approachesFor(s.mission) ?? lanes;
  const convoy = lane === 'Convoy' && convoyTarget(s);
  const {
    gate: [x, z],
    turn,
  } = convoy
    ? {
        gate: s.objective.checkpoint < 2 ? surveyed.North.gate : surveyed.East.gate,
        turn: [convoy.x, convoy.z],
      }
    : (surveyed[lane] ?? lanes[lane] ?? column(lane));
  const [tx, tz] = turn ?? HOME;
  const length = Math.hypot(tx - x, tz - z) || 1;
  const dx = (tx - x) / length,
    dz = (tz - z) / length;
  const width = Math.ceil(Math.sqrt(kinds.length));
  const ids = complement(s, kinds).map((kind, i) => {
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
