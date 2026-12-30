// A pair of mirrored armies along the north–south axis. Keep each wing in
// roster order so selection, rollback and the WebAssembly contact grid agree.
// Each champion takes one file in an existing center battalion. The
// vanguard has a clear line across the plain, with reserves behind it.
const ranks = [
  [7, 96], [5, 112], [9, 128], [34, 112], [37, 88], [47, 139],
  [59, 102], [70, 132], [78, 94], [85, 125], [92, 86], [98, 139],
];
const champions = new Map(ranks.map(([row, col], slot) => [row * 225 + col, slot]));

export function deployRanks(place) {
  // Five battalions behind the elephants. Leave extra room along the seams.
  for (let row = 0; row < 100; row++) {
    const depth = row < 20 ? 23 + row * 1.07 : 45 + (row - 20) * .78 + Math.floor((row - 20) / 20) * 1.14;
    for (let col = 0; col < 225; col++) {
      const block = Math.floor(col / 45) - 2;
      const across = (col - 112) * 1.03 + block * 1.85;
      const bow = Math.abs(block) * 2.4 + Math.abs(col % 45 - 22) * .24;
      const elephant = row < 6 || (row === 6 && col % 3 !== 1);
      const slot = champions.get(row * 225 + col) ?? -1;
      place('center', slot >= 0 ? 0 : elephant ? 8 : row < 20 ? 3 : 5,
        slot === 0 ? 0 : across, slot === 0 ? 14 : depth + bow,
        Math.floor(row / 20), Math.abs(block), block, slot);
    }
  }
  for (let row = 0; row < 60; row++) {
    for (let col = 0; col < 165; col++) {
      const block = Math.floor(col / 15) - 5, section = Math.abs(block);
      const across = (col - 82) * 1.06 + block * 1.25;
      const depth = 129 + row * 1.06 + Math.floor(row / 15) * 1.4 + [2, 6, 0, 4, 1, 3][section];
      place('support', row < 10 ? 3 : 4, across, depth, Math.floor(row / 15), section);
    }
  }
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 120; row++) {
      for (let col = 0; col < 90; col++) {
        const across = 125 + col * .75 + Math.floor(col / 30) * 1.72;
        const section = col < 30 ? Math.floor(col / 15) : 1 + Math.floor(col / 30);
        const depth = 52 + row * .74 + Math.floor(row / 24) * 1.3 + Math.abs(col % 30 - 14.5) * .34;
        const bow = [0, 1.8, 5.7, 1.4][section];
        place(sign < 0 ? 'left' : 'right', col < 30 ? 1 : 5, sign * across, depth + bow, Math.floor(row / 24), section);
      }
    }
  }
  // Low air squadrons enter the valley first, in five nested chevrons.
  for (let echelon = 0; echelon < 5; echelon++) {
    for (let squad = -37; squad <= 37; squad++) {
      const lane = squad + (echelon === 1 ? .5 : echelon === 3 ? -.5 : 0);
      const start = 10 + Math.abs(lane) * 2.45 + echelon * 10.2;
      for (let row = 0; row < 8; row++) {
        for (let col = -2; col <= 2; col++) {
          place('air', row < 5 ? 2 : 7, lane * 5.55 + col, start + row * .97 + Math.abs(col) * .31, echelon, Math.floor(Math.abs(lane)), lane);
        }
      }
    }
  }
  // Capital ships use the upper flight lane. Escorts clear either flank.
  for (const sign of [-1, 1]) {
    for (let row = 0; row < 40; row++) {
      const escort = row < 20;
      const depth = escort ? 73 + row * 1.25 : 99 + (row - 20) * 2.15;
      for (let col = 0; col < (escort ? 30 : 22); col++) {
        const across = col * (escort ? 1.48 : 2.15);
        place('fleet', escort ? 11 : 9, sign * (216 + across), depth + across * .5, 0, 3);
      }
    }
  }
  for (let row = 0; row < 38; row++) {
    const kind = row < 20 ? 11 : row < 28 ? 9 : 13;
    const count = row < 20 ? 125 : row < 28 ? 80 : 78;
    const depth = row < 20 ? 52 + row * 1.25 : 79 + (row - 20) * 2.15;
    for (let col = 0; col < count; col++) {
      const block = Math.floor(col / (count / 5)) - 2;
      const across = (col - (count - 1) / 2) * (row < 20 ? 1.62 : 2.15) + block * .9;
      place('fleet', kind, across, depth + Math.abs(across) * .5, Math.abs(block), Math.abs(block));
    }
  }
}
