// The campaign used to treat the map as a backdrop: the same launch apron and
// three ingress points sat behind every objective.  This file is the authored
// geography contract for the whole campaign.  Simulation, terrain grading and
// the mission HUD consume the same survey, so a route visible on the ground is
// also the route an attacking column actually takes.
import { ENEMY, HOME } from './state.mjs';

const rgb = (hex) => [hex >> 16, (hex >> 8) & 255, hex & 255];
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const point = ([x, z]) => [Math.round(x * 10) / 10, Math.round(z * 10) / 10];

function terrain({
  roads,
  sites = [],
  wide,
  relief,
  colors,
  orbital = false,
  lunar = false,
  graded = true,
  coast = !orbital && !lunar,
}) {
  const [shore, highland, deep, causeway, beacon] = colors;
  return {
    roads,
    sites,
    wide,
    relief,
    // The shore grader has authored delta functions for the late-world maps;
    // chapters 2–6 use the stable basin grade instead. Keeping the palette
    // below preserves their material identity without asking the terrain
    // compiler to evaluate an undefined coastline function.
    colors: graded ? colors : undefined,
    palette: colors,
    color: rgb(highland),
    paint: rgb(beacon),
    sea: rgb(deep),
    orbital,
    lunar,
    coast,
  };
}

// `forward` faces the first meaningful fight.  The workers stay on the inward
// apron while the screen and artillery occupy different lips of that apron.
// This creates a real first decision: use the short open face, or rotate out
// through the longer protected road before the first column arrives.
function deployment(forward, screen = 1, gun = 1) {
  const a = (forward * Math.PI) / 180;
  const fx = Math.cos(a),
    fz = Math.sin(a),
    rx = -fz,
    rz = fx;
  const at = (along, across) =>
    point([
      clamp(HOME[0] + along * fx + across * rx, 2.5, 20.5),
      clamp(HOME[1] + along * fz + across * rz, 43.5, 61.5),
    ]);
  return {
    heading: forward,
    workers: [at(-2.9, -2.1), at(-2.7, -0.8), at(-2.65, 0.8), at(-2.9, 2.1), at(-1.2, -2.7), at(-1.2, 2.7)],
    line: [at(2.1 * screen, -2.05), at(2.8 * screen, -0.7), at(2.8 * screen, 0.7), at(2.1 * screen, 2.05)],
    assault: [at(3.8 * screen, -1.25), at(3.8 * screen, 1.25)],
    // The opening Spire is a checkpoint-compatible anchor. Mission scripts
    // reserve nearby construction rings, so keep this one surveyed socket
    // stable while the mobile screen changes by theater.
    spire: [13, 50],
  };
}

// The opening chapter is a compatibility anchor for the original tutorial
// replay and its fixed ford camera.  Its battlefield is still surveyed below;
// only the known opening tableau remains exactly where archived replays expect.
const lastLightDeployment = {
  heading: -52,
  workers: [[8, 52], [8, 51], [9, 55], [8, 54], [12, 55], [13, 55]],
  line: [[13, 49], [14, 51], [15, 50], [14, 48]],
  assault: [[12, 49], [15, 52]],
  spire: [13, 50],
};

function approaches(causeway, north, east) {
  return {
    Causeway: { gate: causeway[0], turn: causeway[1] },
    North: { gate: north[0], turn: north[1] },
    East: { gate: east[0], turn: east[1] },
  };
}

function layout(id, title, archetype, deploy, terrainSpec, entry, chokes, claims) {
  return {
    id,
    title,
    archetype,
    home: [...HOME],
    enemy: [...ENEMY],
    deployment: deploy,
    terrain: terrainSpec,
    approaches: entry,
    // Named choke and expansion spaces are intentionally simulation-neutral:
    // they describe the tactical map, while objectives remain the source of
    // truth for wins and save-compatible checkpoints.
    chokes,
    claims,
  };
}

const palette = {
  delta: [0xb2a864, 0x4c704e, 0x1e6b78, 0x7f6d5a, 0xffc66b],
  storm: [0x778d97, 0x304b5b, 0x143e62, 0x5e7480, 0x9df8ff],
  rust: [0xbd7755, 0x783846, 0x254e5e, 0x5e3c38, 0xff9b63],
  meadow: [0xcfa951, 0x697c34, 0x257b85, 0x886536, 0xf7e195],
  night: [0x365d59, 0x193443, 0x092234, 0x234252, 0xa8ff56],
  tribunal: [0xd2ad87, 0x5a8f75, 0x287681, 0x967e68, 0x77f9ff],
  nacre: [0x82a8ca, 0x29394e, 0x0d1d2f, 0x3f6084, 0x61efff],
  grave: [0xa75a38, 0x493e43, 0x172630, 0x613b35, 0xff8a4f],
  choir: [0xbda2c9, 0x473a54, 0x17152e, 0x4c4564, 0xf09bff],
  umbra: [0x758596, 0x333951, 0x1c2939, 0x354157, 0x58d5ff],
  perigee: [0x967d70, 0x30353b, 0x14232c, 0x525760, 0xffc26a],
  glass: [0xa4dfdf, 0x2f5c76, 0x1d6c87, 0x49737f, 0x70ffec],
  harbor: [0xd0a05a, 0x895d3d, 0x497571, 0x87613f, 0xffc65c],
  keel: [0x914b35, 0x47484a, 0x1f374a, 0x704c3e, 0xff9849],
  shelf: [0x718696, 0x35495b, 0x245866, 0x5a707c, 0xf6c35a],
  oldRoad: [0xc09484, 0x70475b, 0x15606b, 0x664650, 0x74fadc],
  union: [0xb88b55, 0x5e6038, 0x1f5054, 0x77674d, 0xffb54c],
  prime: [0xc0b47f, 0x44704d, 0x148a99, 0x657378, 0xffe38d],
};

// Each map has at least two competing roads, a distinct forward deployment,
// and a claim sequence.  Coordinate chains are deliberately hand-authored;
// they are not a procedural shuffle of the same three lanes.
export const campaignLayouts = [
  null,
  layout(
    1,
    'Last Light',
    'ford-under-fire',
    lastLightDeployment,
    terrain({
      roads: [
        [[11, 53], [16, 49], [25, 43], [36, 31], [45, 19], [53, 11]],
        [[11, 53], [8, 42], [18, 35], [30, 32], [45, 19]],
        [[11, 53], [20, 55], [33, 48], [41, 37], [53, 22], [53, 11]],
      ],
      sites: [[18, 38, 3.5], [30, 32, 3.5], [41, 39, 3.5]],
      wide: 1.72,
      relief: 1.08,
      colors: palette.delta,
      graded: false,
      coast: false,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[25, 43], [36, 31], [41, 39]],
    [[18, 38], [30, 32], [41, 39]],
  ),
  layout(
    2,
    'Dead Air',
    'split-relay-basin',
    lastLightDeployment,
    terrain({
      roads: [
        [[11, 53], [18, 43], [14, 24], [27, 19], [40, 15], [53, 11]],
        [[11, 53], [24, 55], [40, 49], [48, 35], [53, 11]],
        [[14, 24], [27, 31], [40, 49]],
      ],
      sites: [[14, 24, 4.5], [40, 49, 4.5]],
      wide: 1.42,
      relief: 1.32,
      colors: palette.storm,
      graded: false,
      coast: false,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[27, 31], [28, 32], [40, 49]],
    [[14, 24], [40, 49]],
  ),
  layout(
    3,
    'The Long Haul',
    'fuel-corridor',
    lastLightDeployment,
    terrain({
      roads: [
        [[11, 53], [20, 54], [31, 53], [40, 46], [47, 34], [53, 11]],
        [[31, 53], [31, 43], [24, 30], [31, 21], [42, 18], [53, 11]],
        [[11, 53], [15, 44], [22, 40], [31, 43]],
      ],
      sites: [[31, 53, 4], [24, 30, 3.3]],
      wide: 1.81,
      relief: 1.71,
      colors: palette.rust,
      graded: false,
      coast: false,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[31, 43], [24, 30]],
    [[31, 53], [24, 30]],
  ),
  layout(
    4,
    'Safe Passage',
    'convoy-switchbacks',
    lastLightDeployment,
    terrain({
      roads: [
        [[11, 53], [17, 49], [18, 38], [30, 32], [41, 39], [54, 45], [62, 45]],
        [[11, 53], [24, 47], [30, 32], [42, 25], [53, 11]],
        [[18, 38], [24, 28], [41, 39]],
      ],
      sites: [[18, 38, 2.75], [30, 32, 2.75], [41, 39, 2.75], [54, 45, 2.75]],
      wide: 2.33,
      relief: 0.9,
      colors: palette.choir,
      graded: false,
      coast: false,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[18, 38], [30, 32], [41, 39]],
    [[18, 38], [41, 39], [54, 45]],
  ),
  layout(
    5,
    'The Witness',
    'triangulated-jammers',
    lastLightDeployment,
    terrain({
      roads: [
        [[11, 53], [11, 41], [13, 21], [27, 21], [33, 31], [43, 23], [53, 11]],
        [[11, 53], [24, 46], [33, 31], [46, 48], [53, 38], [53, 11]],
        [[13, 21], [23, 31], [33, 31], [46, 48]],
      ],
      sites: [[13, 21, 2.5], [33, 31, 2.5], [46, 48, 2.5]],
      wide: 1.47,
      relief: 1.51,
      colors: palette.night,
      graded: false,
      coast: false,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[27, 21], [33, 31], [43, 23]],
    [[13, 21], [33, 31], [46, 48]],
  ),
  layout(
    6,
    'A Sky for Two',
    'shield-triangle',
    lastLightDeployment,
    terrain({
      roads: [
        [[11, 53], [19, 42], [29, 16], [42, 13], [53, 11]],
        [[11, 53], [22, 54], [35, 49], [49, 34], [53, 11]],
        [[29, 16], [38, 26], [49, 34]],
      ],
      sites: [[29, 16, 3.5], [49, 34, 3.5]],
      wide: 2.18,
      relief: 1.01,
      colors: palette.tribunal,
      graded: false,
      coast: false,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[29, 16], [38, 26], [49, 34]],
    [[29, 16], [49, 34]],
  ),
  layout(
    7,
    'The Grave of Fleets',
    'delta-fortress',
    deployment(-61, 1.05, 1),
    terrain({
      roads: [
        [[11, 53], [17, 42], [29, 34], [41, 25], [53, 11]],
        [[11, 53], [20, 55], [30.5, 51], [36, 42], [29, 34]],
        [[17, 42], [29, 34], [37, 25], [53, 11]],
      ],
      sites: [[17, 42, 5], [30.5, 51, 5], [29, 34, 4.5]],
      wide: 1.57,
      relief: 1.33,
      colors: palette.delta,
    }),
    approaches([[46, 18], [29, 34]], [[43, 8], [17, 42]], [[56, 23], [30.5, 51]]),
    [[17, 42], [29, 34], [36, 42]],
    [[17, 42], [30.5, 51], [29, 34]],
  ),
  layout(
    8,
    'Breach Below',
    'flooded-switchyard',
    deployment(-77, 1, 1.1),
    terrain({
      roads: [
        [[11, 53], [10, 34], [14, 22], [27, 19], [37, 19], [53, 11]],
        [[11, 53], [31, 56], [43, 49], [46, 35], [37, 19]],
        [[14, 22], [25, 30], [37, 19], [43, 49]],
      ],
      sites: [[14, 22, 4.5], [43, 49, 4.5], [37, 19, 3.1]],
      wide: 1.78,
      relief: 1.44,
      colors: palette.storm,
    }),
    approaches([[46, 18], [37, 19]], [[43, 8], [14, 22]], [[56, 23], [43, 49]]),
    [[25, 30], [37, 19], [46, 35]],
    [[14, 22], [43, 49], [37, 19]],
  ),
  layout(
    9,
    'Dead Reckoning',
    'cut-rescue',
    deployment(-44, 0.95, 1),
    terrain({
      roads: [
        [[11, 53], [12, 39], [12, 21], [23, 36], [34, 29], [53, 11]],
        [[11, 53], [24, 54], [50, 48], [44, 39], [34, 29]],
        [[12, 21], [23, 36], [34, 29], [42, 21]],
      ],
      sites: [[12, 21, 4.5], [50, 48, 4.5], [34, 29, 4.5], [23, 36, 4.5]],
      wide: 1.29,
      relief: 1.55,
      colors: palette.rust,
    }),
    approaches([[46, 18], [34, 29]], [[42, 8], [12, 21]], [[56, 23], [50, 48]]),
    [[23, 36], [34, 29], [44, 39]],
    [[12, 21], [50, 48], [34, 29]],
  ),
  layout(
    10,
    'Nine Minutes of Air',
    'three-convoy-fronts',
    deployment(-63, 1.06, 1),
    terrain({
      roads: [
        [[11, 53], [21, 48], [15, 15], [29, 20], [44, 25], [53, 11]],
        [[21, 48], [34, 46], [51, 53], [46, 39], [44, 25]],
        [[15, 15], [27, 20], [44, 25], [53, 11]],
      ],
      sites: [[21, 48, 4], [15, 15, 3], [51, 53, 3], [44, 25, 3]],
      wide: 1.75,
      relief: 1.08,
      colors: palette.meadow,
    }),
    approaches([[46, 18], [44, 25]], [[43, 8], [15, 15]], [[57, 23], [51, 53]]),
    [[27, 20], [34, 46], [44, 25]],
    [[15, 15], [51, 53], [44, 25]],
  ),
  layout(
    11,
    'The Third Nerve',
    'power-grid-loop',
    deployment(-82, 1, 0.92),
    terrain({
      roads: [
        [[11, 53], [10, 33], [14, 19], [30, 29], [39, 14], [53, 11]],
        [[11, 53], [27, 54], [45, 49], [37, 39], [30, 29]],
        [[14, 19], [30, 29], [45, 49], [39, 14]],
      ],
      sites: [[14, 19, 4], [45, 49, 4], [30, 29, 4], [39, 14, 2.75]],
      wide: 1.35,
      relief: 1.69,
      colors: palette.night,
    }),
    approaches([[46, 18], [30, 29]], [[43, 8], [14, 19]], [[56, 23], [45, 49]]),
    [[30, 29], [37, 39], [39, 14]],
    [[14, 19], [45, 49], [30, 29]],
  ),
  layout(
    12,
    'Court of the Living',
    'tribunal-crossroads',
    deployment(-56, 1.07, 1.1),
    terrain({
      roads: [
        [[11, 53], [21, 43], [11, 22], [25, 22], [42, 18], [53, 11]],
        [[11, 53], [22, 54], [40, 51], [32, 29], [42, 18]],
        [[11, 22], [21, 32], [32, 29], [31, 19], [42, 18]],
      ],
      sites: [[21, 43, 3.5], [11, 22, 4.5], [40, 51, 4.5], [32, 29, 4.5], [42, 18, 2.75]],
      wide: 2.01,
      relief: 1.04,
      colors: palette.tribunal,
    }),
    approaches([[46, 18], [32, 29]], [[42, 8], [11, 22]], [[56, 22], [40, 51]]),
    [[21, 43], [32, 29], [31, 19]],
    [[11, 22], [40, 51], [32, 29]],
  ),
  layout(
    13,
    'Nacre Ring',
    'orbital-ring',
    deployment(-49, 1, 1),
    terrain({
      roads: [
        [[11, 53], [11, 25], [17, 9], [30, 19], [44, 14], [53, 11]],
        [[11, 53], [40, 52], [53, 42], [59, 29], [44, 14]],
        [[30, 19], [35, 31], [53, 42], [40, 52]],
      ],
      sites: [[11, 25, 4.5], [40, 52, 4.5], [30, 19, 4.5], [53, 42, 4.5], [17, 9, 4.5], [35, 31, 4.5], [44, 14, 4.5], [59, 29, 4.5]],
      wide: 1.34,
      relief: 0.78,
      colors: palette.nacre,
      orbital: true,
    }),
    approaches([[46, 18], [35, 31]], [[42, 8], [30, 19]], [[57, 23], [40, 52]]),
    [[30, 19], [35, 31], [53, 42]],
    [[11, 25], [40, 52], [30, 19]],
  ),
  layout(
    14,
    'Tern Graveyard',
    'drifting-wreck-field',
    deployment(-70, 1.04, 0.9),
    terrain({
      roads: [
        [[11, 53], [10, 35], [15, 26], [34, 30], [44, 17], [53, 11]],
        [[11, 53], [35, 58], [46, 54], [56, 32], [44, 17]],
        [[15, 26], [10, 9], [34, 9], [44, 17]],
      ],
      sites: [[15, 26, 3], [46, 54, 3], [34, 30, 3], [10, 9, 3], [56, 32, 3], [34, 9, 3], [44, 17, 3.4]],
      wide: 1.22,
      relief: 0.71,
      colors: palette.grave,
      orbital: true,
    }),
    approaches([[46, 18], [34, 30]], [[42, 8], [15, 26]], [[57, 23], [46, 54]]),
    [[34, 30], [44, 17], [56, 32]],
    [[15, 26], [46, 54], [34, 30]],
  ),
  layout(
    15,
    'Choir Array',
    'resonance-triangle',
    deployment(-42, 0.95, 1.04),
    terrain({
      roads: [
        [[11, 53], [11, 19], [13, 10], [37, 16], [53, 11]],
        [[11, 53], [31, 56], [47, 52], [37, 16]],
        [[11, 19], [27, 35], [37, 16], [47, 52]],
      ],
      sites: [[11, 19, 4.5], [47, 52, 4.5], [37, 16, 4.5]],
      wide: 1.55,
      relief: 0.83,
      colors: palette.choir,
      orbital: true,
    }),
    approaches([[46, 18], [27, 35]], [[42, 8], [11, 19]], [[57, 22], [47, 52]]),
    [[27, 35], [37, 16]],
    [[11, 19], [47, 52], [37, 16]],
  ),
  layout(
    16,
    'Umbra Basin',
    'silent-caldera',
    deployment(-78, 1.08, 1),
    terrain({
      roads: [
        [[11, 53], [10, 36], [14, 20], [29, 10], [38, 24], [53, 11]],
        [[11, 53], [30, 56], [46, 51], [56, 34], [38, 24]],
        [[14, 20], [29, 10], [38, 24], [46, 51]],
      ],
      sites: [[14, 20, 4.5], [46, 51, 4.5], [29, 10, 4.5], [56, 34, 4.5], [38, 24, 4.5]],
      wide: 1.04,
      relief: 2.14,
      colors: palette.umbra,
      lunar: true,
    }),
    approaches([[46, 18], [38, 24]], [[42, 8], [29, 10]], [[57, 23], [46, 51]]),
    [[29, 10], [38, 24], [56, 34]],
    [[14, 20], [46, 51], [38, 24]],
  ),
  layout(
    17,
    'Perigee Yard',
    'carrier-spokes',
    deployment(-54, 1, 1.08),
    terrain({
      roads: [
        [[11, 53], [11, 14], [34, 9], [53, 11]],
        [[11, 53], [32, 32], [53, 50], [57, 29], [53, 11]],
        [[34, 9], [32, 32], [57, 29], [53, 50]],
      ],
      sites: [[11, 14, 3.5], [53, 50, 3.5], [32, 32, 3.6], [34, 9, 3.5], [57, 29, 3.5]],
      wide: 1.95,
      relief: 0.69,
      colors: palette.perigee,
      orbital: true,
    }),
    approaches([[46, 18], [32, 32]], [[42, 8], [34, 9]], [[57, 23], [53, 50]]),
    [[32, 32], [57, 29], [34, 9]],
    [[11, 14], [53, 50], [32, 32]],
  ),
  layout(
    18,
    'Glass Sea',
    'memory-shoals',
    lastLightDeployment,
    terrain({
      roads: [
        [[11, 53], [23, 51], [28, 41], [32, 11], [49, 29], [53, 11]],
        [[11, 53], [45, 51], [49, 51], [49, 29]],
        [[28, 41], [11, 18], [23, 51], [45, 51]],
      ],
      sites: [[28, 41, 4.5], [11, 18, 4.5], [49, 51, 4.5], [32, 11, 4.5], [45, 51, 2.3], [23, 51, 2.3]],
      wide: 1.58,
      relief: 1.96,
      colors: palette.glass,
      lunar: true,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[28, 41], [23, 51], [49, 29]],
    [[11, 18], [49, 51], [28, 41]],
  ),
  layout(
    19,
    'Bellhaven',
    'evacuation-districts',
    deployment(-45, 0.98, 1),
    terrain({
      roads: [
        [[11, 53], [17, 31], [16, 13], [32, 12], [53, 11]],
        [[11, 53], [23, 55], [35, 49], [50, 32], [53, 11]],
        [[17, 31], [35, 26], [35, 49], [50, 32]],
      ],
      sites: [[17, 31, 4.5], [35, 49, 4.5], [35, 26, 4.5], [16, 13, 3.4], [50, 32, 3.4]],
      wide: 1.41,
      relief: 1.47,
      colors: palette.harbor,
    }),
    approaches([[46, 18], [35, 26]], [[42, 8], [16, 13]], [[57, 23], [35, 49]]),
    [[17, 31], [35, 26], [35, 49]],
    [[17, 31], [35, 49], [35, 26]],
  ),
  layout(
    20,
    'Keel Parade',
    'moving-shipyard',
    deployment(-72, 1.1, 1),
    terrain({
      roads: [
        [[11, 53], [11, 23], [29, 13], [44, 21], [53, 11]],
        [[11, 53], [36, 54], [53, 38], [44, 21]],
        [[29, 13], [29, 31], [44, 21], [53, 38]],
      ],
      sites: [[11, 23, 3.6], [29, 13, 3.6], [36, 54, 3.6], [53, 38, 3.6], [29, 31, 3.6], [44, 21, 3.6]],
      wide: 1.98,
      relief: 0.86,
      colors: palette.keel,
    }),
    approaches([[46, 18], [29, 31]], [[42, 8], [29, 13]], [[57, 23], [36, 54]]),
    [[29, 13], [29, 31], [44, 21]],
    [[11, 23], [36, 54], [29, 31]],
  ),
  layout(
    21,
    'Shelf Road',
    'moving-siege-line',
    lastLightDeployment,
    terrain({
      roads: [
        // The lift foundations, seawall failures and flooded screen were
        // surveyed before this campaign pass. Preserve those physical lanes
        // exactly; the revised deployment and ingress choices change the
        // fight without moving a load-bearing battlefield prop under water.
        [[11, 53], [14, 46], [45, 53], [16, 16], [58, 42]],
        [[14, 46], [15, 28], [16, 16], [32, 12], [53, 11]],
        [[34, 46], [58, 42]],
      ],
      sites: [[58, 42, 3.3], [16, 16, 3.3], [45, 53, 3.3], [14, 46, 3.3], [15, 28, 3.5], [34, 46, 3.5], [32, 12, 3.5]],
      wide: 2.03,
      relief: 1.75,
      colors: palette.shelf,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[15, 28], [34, 46], [32, 12]],
    [[14, 46], [45, 53], [15, 28]],
  ),
  layout(
    22,
    'Old Roads',
    'scattered-lifeboats',
    lastLightDeployment,
    terrain({
      roads: [
        [[11, 53], [15, 26], [26, 11], [47, 19], [53, 11]],
        [[11, 53], [37, 50], [50, 34], [47, 19]],
        [[15, 26], [32, 30], [37, 50], [50, 34]],
      ],
      sites: [[15, 26, 4.5], [37, 50, 4.5], [32, 30, 4.5], [26, 11, 4.5], [50, 34, 4.5], [47, 19, 4.5]],
      wide: 1.16,
      relief: 1.61,
      colors: palette.oldRoad,
    }),
    approaches([[45, 19]], [[42, 11], [11, 23]], [[53, 22], [41, 53]]),
    [[32, 30], [47, 19], [50, 34]],
    [[15, 26], [37, 50], [32, 30]],
  ),
  layout(
    23,
    'Union Quay',
    'dual-quay-uprising',
    deployment(-55, 1.08, 1),
    terrain({
      roads: [
        [[11, 53], [10, 37], [16, 26], [19, 11], [35, 11], [53, 11]],
        [[11, 53], [23, 56], [34, 49], [52, 39], [53, 11]],
        [[16, 26], [32, 25], [52, 39]],
        // Two cross-quay lanes retain the harbour's original berth and
        // clearance geometry while offering distinct flank and evacuation
        // routes through the new uprising layout.
        [[32, 25], [19, 11]],
        [[32, 25], [34, 49]],
      ],
      sites: [[16, 26, 4.5], [34, 49, 4.5], [32, 25, 4.5], [19, 11, 5.5], [52, 39, 5.5]],
      wide: 2.02,
      relief: 1.06,
      colors: palette.union,
    }),
    approaches([[46, 18], [32, 25]], [[42, 8], [19, 11]], [[57, 23], [34, 49]]),
    [[16, 26], [32, 25], [34, 49]],
    [[19, 11], [52, 39], [32, 25]],
  ),
  layout(
    24,
    'Carthis Prime',
    'machine-heart',
    deployment(-62, 1.05, 1.1),
    terrain({
      roads: [
        [[11, 53], [9, 37], [15, 26], [19, 10], [42, 21], [53, 11]],
        [[11, 53], [25, 56], [37, 50], [52, 39], [42, 21]],
        [[15, 26], [32, 30], [42, 21], [52, 39]],
      ],
      sites: [[15, 26, 4.5], [37, 50, 4.5], [32, 30, 4.5], [19, 10, 4.5], [42, 21, 4.5], [52, 39, 4.5]],
      wide: 1.73,
      relief: 1.41,
      colors: palette.prime,
    }),
    approaches([[46, 18], [32, 30]], [[42, 8], [19, 10]], [[57, 23], [37, 50]]),
    [[32, 30], [42, 21], [52, 39]],
    [[15, 26], [37, 50], [32, 30]],
  ),
];

export function layoutFor(mission) {
  const layout = campaignLayouts[mission];
  if (!layout) throw new RangeError('Unknown mission layout.');
  return layout;
}

export function terrainFor(mission) {
  return layoutFor(mission).terrain;
}

export function deploymentFor(mission) {
  return layoutFor(mission).deployment;
}

export function approachesFor(mission) {
  return campaignLayouts[mission]?.approaches;
}

export function routeSignature(mission) {
  const { terrain: survey, approaches: entry, deployment: apron } = layoutFor(mission);
  return JSON.stringify({
    road: survey.roads.map((road) => road.map(([x, z]) => [x, z])),
    gates: Object.values(entry),
    heading: apron.heading,
  });
}
