// The replay stream addresses roles by numeric kind. Art sheets are ordered by
// squad position and fleet echelon. Only this table translates between them.
export const factions = ['Cairn Combine', 'Serein Clade', 'Oruun Fold'];
export const mobile = [5, 1, 0, 3, 8, 4, 2, 7, 12, 11, 13, 9];
// A field expansion trains the same units as a Citadel. It has its own
// presentation slot without changing the simulation or replay kind numbers.
export const sites = [6, 'outpost', 10];
// Authored scenery has no numeric replay slot. It shares the hangar and
// materials with the fleet, but never contributes a selectable field unit.
export const infrastructure = ['minerals', 'gas', 'ferry'];
export const installations = [...sites, ...infrastructure];
const stationNames = [
  ['Cutter Yard', 'Cracking Tower', 'Keelhaul'],
  ['Marrow Bloom', 'Vapor Maw', 'Broodwing'],
  ['Prism Well', 'Fold Condenser', 'Passage Ark'],
];
const stationRoles = ['Mineral extractor', 'Gas refinery', 'Extraction frigate'];
const stationTraits = [
  'Supplies minerals until the exposed core is exhausted.',
  'Concentrates gas for collection by workers.',
  'Breaks through the blockade to extract stranded crews.',
];
export const modelKind = (u) => (u.kind === 6 && !u.core ? 'outpost' : u.kind);
// Keep the paired replay slots stable. The third fleet occupies a separate bank.
export function modelSlot(kind, side) {
  const slot = kind === 'outpost' ? spans.length : kind;
  return side === 2 ? 2 * fieldKinds.length + slot : slot * 2 + side;
}
export const slotKind = (slot) => slot >= 2 * fieldKinds.length ? slot - 2 * fieldKinds.length : slot >> 1;
// Leave the foundation exposed while the scaffold and body rise together.
export const constructionScale = (building) => 1 - (0.83 * building.remaining) / building.seconds;
export const frameSlot = (row) => modelSlot(row[8] ?? row[1], row[2]);
const labels = [
  [
    'Gantry',
    'Switchcat',
    'Kestrel Nine',
    'Jackstay',
    'Long Division',
    'Riveter',
    'Citadel',
    'Kilnhammer',
    'Ballast',
    'Deadweight',
    'Spire',
    'Lanyard',
    'Liftgate',
    'Drydock',
  ],
  [
    'Suture',
    'Hem',
    'Shearfin',
    'Pruner',
    'Castanet',
    'Lancet',
    'Citadel',
    'Glassveil',
    'Vaultback',
    'Choirwhale',
    'Spire',
    'Bell Kite',
    'Cradlewing',
    'Nursery Tide',
  ],
  [
    'Weft',
    'Parallax',
    'Skein',
    'Fulcrum',
    'Far Chord',
    'Votary',
    'Citadel',
    'Oblique',
    'Stillhouse',
    'Aphelion',
    'Spire',
    'Occultor',
    'Threshold',
    'Manyroom',
  ],
];
const roles = [
  [
    'Field engineer',
    'Recon walker',
    'Interceptor',
    'Assault mech',
    'Siege artillery',
    'Mech marine',
    'Headquarters',
    'Strike bomber',
    'Heavy walker',
    'Battleship',
    'Turret',
    'Escort frigate',
    'Dropship',
    'Fleet carrier',
  ],
  [
    'Field tender',
    'Recon runner',
    'Interceptor',
    'Assault beast',
    'Siege beast',
    'Line hunter',
    'Headquarters',
    'Strike flier',
    'Bulwark',
    'Living battleship',
    'Turret',
    'Escort organism',
    'Troop transport',
    'Living carrier',
  ],
  [
    'Field shaper',
    'Recon scout',
    'Interceptor',
    'Assault strider',
    'Siege projector',
    'Line adept',
    'Headquarters',
    'Strike craft',
    'Shield bastion',
    'Battleship',
    'Turret',
    'Escort frigate',
    'Warp transport',
    'Fleet carrier',
  ],
];
const traits = [
  'Gathers resources, builds structures and repairs nearby allies while stationary.',
  'Marks nearby enemies for increased damage.',
  'Hunts aircraft and prioritizes airborne threats.',
  'Breaks through armor at close range.',
  'Bombards ground targets and excels against structures.',
  'Holds the line against ground and air threats.',
  'Trains units, researches upgrades and receives resources.',
  'Strikes groups of ground targets in a single pass.',
  'Absorbs incoming damage at the front of a formation.',
  'Brings heavy fire to bear on ground and air targets.',
  'Defends the perimeter with an automatic weapon.',
  'Screens nearby aircraft and intercepts enemy fliers.',
  'Carries up to four nearby ground units across the battlefield.',
  'Launches a wing of two interceptors and replaces losses.',
];
export const spans = [0.84, 0.82, 0.86, 0.77, 1.02, 0.74, 2.95, 1.08, 0.8, 2.28, 1.23, 1.47, 1.24, 2.15];
export const fieldKinds = [...spans.keys(), 'outpost'];
// Narrow obsidian silhouettes need more space at battle zoom. Scale the
// smallest pieces most, keeping capital ships legible in a close formation.
const oruunScale = [1.52, 1.55, 1.49, 1.55, 1.45, 1.55, 1, 1.45, 1.5, 1.32, 1, 1.39, 1.41, 1.33];
// A numeric slot still has a default span for the recorded theater.
export const rigSpan = (rig, kind) => rig.unit?.span ?? spans[kind];
const lifts = [0, 0, 0.65, 0, 0, 0, 0, 0.76, 0, 0.94, 0, 0.83, 0.58, 0.99];
export const altitude = (kind) => lifts[kind] ?? 0;
// Three independent collision layers cross on the steppe. Reserve a
// clear gap above the tallest walkers and another above the bombers.
const grandLifts = { 2: 1.5, 7: 1.85, 11: 2.85, 9: 3.6, 13: 4.15 };
export const grandAltitude = (kind) => grandLifts[kind] ?? altitude(kind);
// Keep falling hull contact, debris and the delayed impact in sync.
export const fallTicks = (lift) => 11 * Math.sqrt(lift / altitude(9));
export const airborne = (kind) => altitude(kind) > 0;
export const factionOf = (s, side = 0) => s?.factions?.[side] ?? side;
const catalog = labels.map((roster, faction) => {
  const fleet = factions[faction].split(' ')[0].toLowerCase();
  return Object.fromEntries(
    [...mobile, ...installations].map((kind) => {
      const station = infrastructure.indexOf(kind);
      if (station >= 0) {
        const air = kind === 'ferry';
        return [
          kind,
          {
            kind,
            faction,
            air,
            site: true,
            facility: true,
            name: stationNames[faction][station],
            role: stationRoles[station],
            ability: stationTraits[station],
            slug: fleet + '-' + kind,
            group: fleet + '-sites',
            index: installations.indexOf(kind),
            span: air && faction !== 2 ? 2.18 : 2.5,
          },
        ];
      }
      const outpost = kind === 'outpost';
      const name = outpost ? 'Outpost' : roster[kind];
      const air = airborne(kind);
      const site = sites.includes(kind);
      return [
        kind,
        {
          name,
          kind,
          faction,
          air,
          site,
          group: fleet + (site ? '-sites' : air ? '-air' : '-ground'),
          index: site ? sites.indexOf(kind) : mobile.indexOf(kind) % 6,
          role: outpost ? 'Forward base' : roles[faction][kind],
          slug: (site ? fleet + '-' : '') + name.toLowerCase().replaceAll(' ', '-'),
          ability: outpost ? 'Receives resources, trains units and adds 20 supply.' : traits[kind],
          span: outpost ? 2.68 : spans[kind] * (faction === 2 ? oruunScale[kind] : 1),
        },
      ];
    }),
  );
});
export function design(kind, faction = 0) {
  const unit = catalog[faction]?.[kind];
  if (!unit) throw Error('Unknown fleet or unit ' + faction + '/' + kind);
  return unit;
}
export const portrait = (kind, faction = 0) => 'progress/fleet/armada/' + design(kind, faction).slug + '.jpg';

// The ferry lives in the air workshop but is exhibited alongside its berth.
export async function shipyard(unit) {
  const ferry = unit.kind === 'ferry';
  const group = ferry ? unit.group.replace('-sites', '-air') : unit.group;
  const source = await import('../../tools/shipyard/armada/' + group + '.mjs');
  return {
    views: ferry ? undefined : source.views,
    build: (detail = true, side = 0) =>
      ferry
        ? source.buildFerry(detail, side)
        : unit.site
          ? source.build(unit.kind, detail, side)
          : source.build(unit.index, detail),
  };
}
