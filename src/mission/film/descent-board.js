// The descent arc makes one debt visible in four increasingly personal ways.
// Durations are in 24 fps frames so the picture clock, score and captions
// can share a single timeline without rounding a decision beat.
const frames = (count) => count / 24;

export const boards = {
  m19: [
    ['g19a', frames(96), '', '', 'm19a'],
    ['g19b', frames(68), 'sen', 'I learned to dive here.', 'm19a'],
    ['g19c', frames(62), 'voss', 'Where is the water?', 'm19b'],
    ['g19d', frames(66), 'sen', 'A mile below us.', 'm19c'],
    ['g19e', frames(96), 'sen', 'Nine days in the gate. Twenty years here.', 'm19c'],
    ['g19f', frames(76), 'vale', 'The Choir is pumping the last sea.', 'm19d'],
    ['g19g', frames(82), 'sen', 'The towers need air. Kill the pumps.', 'm19d'],
    ['g19h', frames(78), 'voss', 'Land the gunships. Hold the towers.', 'm19d'],
  ],
  m20: [
    ['g20a', frames(92), '', '', 'm20a'],
    ['g20b', frames(66), 'voss', 'The yard is coming for our fleet.', 'm20a'],
    ['g20c', frames(84), 'sen', 'Our pilot Rhea got in. She can steer the yard.', 'm20b'],
    ['g20d', frames(90), '', '', 'm20b'],
    ['g20e', frames(70), 'vale', 'Can she turn it before sunrise?', 'm20c'],
    ['g20f', frames(72), 'sen', 'Only if we give her both tugs.', 'm20d'],
    ['g20g', frames(92), '', '', 'm20d'],
    ['g20h', frames(84), 'voss', 'Take both tugs. Turn that yard around.', 'm20d'],
  ],
  m21: [
    ['g21a', frames(68), 'vale', (s) => s.history?.[20] === 'pressure' ? 'Yard secure. Tanks full. Listen.' : 'Yard secure. Hull patched. Listen.', 'm21a'],
    ['g21b', frames(96), '', '', 'm21a'],
    ['g21c', frames(82), 'sen', 'That blade is cutting through our seawall.', 'm21b'],
    ['g21d', frames(82), 'voss', 'There’s a ship in the wall. People inside.', 'm21c'],
    ['g21e', frames(94), '', '', 'm21c'],
    ['g21f', frames(76), 'vale', 'My sister flew back for them at Carthis.', 'm21d'],
    ['g21g', frames(66), 'vale', 'I marked them lost.', 'm21d'],
    ['g21h', frames(78), 'sen', 'Stop that blade. They’re alive.', 'm21d'],
    ['g21i', frames(90), '', '', 'm21d'],
  ],
  m22: [
    ['g22a', frames(94), '', '', 'm22a'],
    ['g22b', frames(76), 'sen', 'The gate froze them in glass. I got out.', 'm22a'],
    ['g22c', frames(94), '', '', 'm22b'],
    ['g22d', frames(76), 'vale', "That tail mark is my sister's.", 'm22b'],
    ['g22e', frames(58), 'voss', 'Did she get out?', 'm22c'],
    ['g22f', frames(76), 'sen', 'She held the hatch for me.', 'm22c'],
    ['g22g', frames(92), '', '', 'm22c'],
    ['g22h', frames(82), 'voss', 'The Choir sent a demolition wing.', 'm22d'],
    ['g22i', frames(88), 'voss', 'Get the survivors out before those bombs hit.', 'm22d'],
  ],
};

export const boardNotes = {
  m19: 'A home that once held water now holds towers, pumps and people who need air. The player reaches the towers before the Choir strips the last reserve.',
  m20: 'A walking shipyard is both the threat and the only force able to build the coalition. Rhea can turn it only if the player secures two tug lines.',
  m21: 'The dredger is cutting toward the last aquifer. Its echo reveals people trapped inside an older hull, which gives Vale a concrete cost for her old order.',
  m22: 'The survivors inside the gate-fused squadron are living witnesses. A demolition wing turns their rescue into the player’s immediate problem.',
};
