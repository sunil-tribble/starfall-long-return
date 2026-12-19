// Stable kind_code order in crates/game/src/fullgame.rs. The two structures
// have separate faction bodies. Unknown IDs must never wrap to a different role.
(function (root) {
  const bodies = [
    'forager',
    'strider',
    'raider',
    'tank',
    'oracle',
    'guard',
    'citadel',
    'runner',
    'bastion',
    'battlecruiser',
    'spire',
  ];
  // Measure suits by standing height and vehicles by length. The Guard
  // stands above the turret but fits inside the length of its escort.
  const lengths = [0.79, 0.88, 0.85, 0.77, 0.96, 0.68, 2.95, 0.64, 0.80, 2.22, 1.23];
  function model(kind, side) {
    if (!bodies[kind]) throw Error('Unsupported Starfall unit kind ' + kind);
    const suffix = kind === 6 || kind === 10 ? (side === 0 ? '_a' : '_b') : '';
    return bodies[kind] + suffix + '.glb';
  }
  root.StarfallRoster = { model, lengths };
})(globalThis);
