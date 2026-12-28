// The Fold sequence is a chain of proof. Every scene ends on the job the
// player receives, so the campaign never asks for a fight without a reason.
const frame = (frames) => frames / 24;

export const boards = {
  m15: [
    ['r15-arrival', frame(96), 'sen', (s) => s.history?.[14] === 'memorial' ? 'The crew at the memorial traced the voice here.' : 'We saved the signal before the hulls melted.', 'orbit'],
    ['r15-memory', frame(126), 'voss', 'When I was scared, Dad made me whistle this tune backwards.', 'm15a'],
    ['r15-three-moons', frame(108), 'sen', 'Three moons are sending it. Someone copied him.', 'm15c'],
    ['r15-breath', frame(126), 'voss', 'Hear him take a breath? The other two never do.', 'm15d'],
    ['r15-hunt', frame(114), 'vale', 'The Choir is closing on the transmitters.', 'm15d'],
    ['r15-order', frame(102), 'vale', 'All three moons are in range. We can save Oren.', 'm15d'],
  ],
  m16: [
    ['r16-key', frame(120), 'voss', (s) => s.history?.[4] === 'all' ? 'Dad’s safe on our carrier. The Oruun still have his key.' : 'That’s Dad’s signal. The Oruun still have his key.', 'm16a'],
    ['r16-warning', frame(108), 'sen', 'The gate needs three votes. How did one key work?', 'm16b'],
    ['r16-twins', frame(114), 'voss', 'They copied Dad twice. One vote counted three times.', 'm16c'],
    ['r16-terms', frame(126), 'sen', 'They say the resets save Carthis. This is what they cost.', 'm16c'],
    ['r16-power', frame(120), 'vale', 'Every time the gate resets, it drains the sea at Carthis.', 'm16d'],
    ['r16-order', frame(102), 'voss', 'Take down the sentries. Get Dad’s key back.', 'm16d'],
  ],
  m17: [
    ['r17-yard', frame(102), 'voss', (s) => s.history?.[16] === 'contract' ? 'The pilots you freed led us to the people who used Dad.' : 'The rebels used his key to track the stolen orders here.', 'm17a'],
    ['r17-patrol', frame(114), 'vale', 'The Open Hand is one faction of the Oruun. These are its ships.', 'm17a'],
    ['r17-offer', frame(102), 'sen', 'The Open Hand gives the orders. The Choir carries them out.', 'm17b'],
    ['r17-lie', frame(120), 'voss', 'Every cockpit answers in my father’s copied voice.', 'm17c'],
    ['r17-reveal', frame(126), 'vale', 'The first six fleets obeyed. We cut the line to the gate.', 'm17d'],
    ['r17-order', frame(114), 'voss', 'Board their ships. Find out which future they chose.', 'm17d'],
  ],
  m18: [
    ['r18-sea', frame(108), '', '', 'm18a'],
    ['r18-mina', frame(132), 'sen', 'Admiral Mina Sen signed the order to fire on Bay Six. My daughter is six.', 'm18a'],
    ['r18-order', frame(114), 'vale', 'How could she sign a military order?', 'm18b'],
    ['r18-answer', frame(132), 'sen', 'The gate stole her orders from a future where she kills every Serein.', 'm18c'],
    ['r18-vault', frame(114), 'voss', 'The archive is sending the next order. We stop it here.', 'm18d'],
    ['r18-order2', frame(120), 'voss', 'Take all three cores. No more orders from the future.', 'm18d'],
  ],
  e18: [
    ['r18e-loop', frame(120), 'vale', (s) => s.choice === 'plans' ? 'We have their weapon plans. We can protect the city.' : 'The minds we saved are waking up. They remember every war.', 'e18a'],
    ['r18e-price', frame(108), 'voss', 'Open Hand, why did you send that order to Bay Six?', 'e18b'],
    ['r18e-genocide', frame(138), 'hand', 'We saw Carthis burn. In one future it survived. Every Serein died.', 'e18b'],
    ['r18e-ocean', frame(126), 'sen', 'You’re draining our ocean to save us?', 'e18c'],
    ['r18e-return', frame(132), 'vale', 'They’ll copy us again unless we stop the pumps on Carthis.', 'e18d'],
  ],
};

export const runTime = (key) => boards[key].reduce((seconds, [, length]) => seconds + length, 0);
