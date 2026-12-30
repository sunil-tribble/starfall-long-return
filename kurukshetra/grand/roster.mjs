import { catalog } from '../data.mjs';

// Keep Starfall's simulation kinds and flight lanes. The wing determines
// whether a flyer is part of a close escort or an independent squadron.
export const names = ['Pandavas', 'Kauravas'];
export const colors = ['#43c7ff', '#ff5742'];
const entries = [
  [1, 4, .79, .76],
  [2, 7, .86, .31],
  [3, 3, .76, .76],
  [4, 10, 1.02, .63],
  [5, 2, .68, .68],
  [7, 12, 1.08, .45],
  [8, 9, 1.08, .94],
  [9, 12, 2.28, .93],
  [11, 7, 1.47, .57],
  [13, 11, 2.15, .81],
];
const specs = ['P', 'K'].map(prefix => {
  const units = [];
  for (const [kind, num, span, high] of entries) {
    const id = prefix + String(num).padStart(2, '0');
    units[kind] = { kind, id, name: catalog[id].name, span, high };
  }
  return units;
});
const champions = ['P', 'K'].map(prefix => [13, 14, 15, 16].map((n, slot) => {
  const id = prefix + n;
  const span = [1.68, 1.84, 1.73, 1.76][slot];
  return { kind: 0, slot, id, name: catalog[id].name, span, high: span };
}));
export const spec = (side, kind, slot = 3) => kind === 0 ? champions[side][slot] : specs[side][kind];
export const portrait = (kind, side, slot) => '../art/' + spec(side, kind, slot).id + '.webp';
export const design = (kind, side, slot) => spec(side, kind, slot);
