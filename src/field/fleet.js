import { design, mobile } from '../armada/catalog.js';

// The recorded theater has two sides. The separate fleet register offers
// every faction, including forces that aren't present in the current match.
export const lineup = [...mobile, 6, 10].flatMap((kind) =>
  [0, 1].map((side) => {
    const { name, role } = design(kind, side);
    return [kind, side, name, role];
  }),
);
