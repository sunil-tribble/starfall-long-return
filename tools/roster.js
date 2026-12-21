// Stable replay lengths. Only the legacy capture page uses the file-backed model lookup.
(function (root) {
  const lengths = [0.84, 0.82, 0.86, 0.77, 1.02, 0.74, 2.95, 1.08, 0.8, 2.28, 1.23, 1.47, 1.24, 2.15];
  function model(kind, side) {
    if (kind !== 6 && kind !== 10) throw Error('Unsupported Starfall structure ' + kind);
    return (kind === 6 ? 'citadel' : 'spire') + (side ? '_b' : '_a') + '.glb';
  }
  root.StarfallRoster = { model, lengths };
})(globalThis);
