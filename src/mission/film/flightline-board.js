// Missions two through four are one causal run: prove the false order, pay
// for a route out, then hold that route open for people the order would erase.
// The dialogue has a five-frame lead and four-frame tail in reels.js; every
// spoken cue therefore stays below sixteen characters per second.
const frame = (frames) => frames / 24;

export const boards = {
  m2: [
    ['f2-vigil', frame(84), '', '', 'ice-orbit'],
    ['f2-empty', frame(108), 'sen', 'The transports got out. The Choir still controls our fleet.', 'relay-north'],
    ['f2-voss', frame(126), 'voss', 'They’ve turned on my ship, Meridian. I have your families aboard.', 'relay-east'],
    ['f2-hunters', frame(108), 'vale', 'I ordered a ceasefire. Who overruled me?', 'scouts'],
    ['f2-proof', frame(126), 'sen', 'Our admirals. They died years ago. The Choir kept their minds.', 'relay-north'],
    ['f2-interdict', frame(84), 'sen', (s) => s.history?.[1] === 'salvage' ? 'We left the surgeons behind. No help coming.' : 'Our rescue wing has the surgeons. We can move.', 'ferries'],
    ['f2-decision', frame(108), 'vale', 'Take the relays. I want a copy of that order.', 'relay-east'],
    ['f2-handoff', frame(108), '', '', 'convoy'],
  ],
  m3: [
    ['f3-salt', frame(84), '', '', 'rust-orbit'],
    ['f3-unlock', frame(120), 'sen', 'The order names your ship, Nera. They know where you are.', 'relay-north'],
    ['f3-voss', frame(108), 'voss', 'We’re out of fuel. I can’t turn Meridian around.', 'workers'],
    ['f3-distress', frame(108), 'sen', 'Two of your soldiers are outside. Their suits are leaking.', 'mine'],
    ['f3-valves', frame(126), 'vale', 'We’ll need some of our ore to patch those suits.', 'workers'],
    ['f3-transfer', frame(84), '', '', 'expansion'],
    ['f3-promise', frame(108), 'voss', 'Get us moving. We can lose them in the Narrows.', 'convoy'],
    ['f3-handoff', frame(108), 'vale', 'Take the refinery. Fill both reserves.', 'crossing'],
  ],
  m4: [
    ['f4-gate', frame(84), 'voss', (s) => s.history?.[3] === 'keep' ? 'You kept the ore. We lost both soldiers.' : 'Your patches held. Both my soldiers made it.', 'storm-orbit'],
    ['f4-blood', frame(120), 'voss', 'That fuel got three carriers here. Each holds a family’s memories.', 'convoy'],
    ['f4-oren', frame(108), 'voss', 'The last one carries my father’s mind. His name is Oren.', 'ferries'],
    ['f4-clock', frame(96), 'sen', 'He’s falling behind. The storm will cut him off.', 'storm-orbit'],
    ['f4-warning', frame(120), 'voss', 'When his body died, I promised I’d take him home.', 'relay-east'],
    ['f4-attack', frame(84), '', '', 'fleet'],
    ['f4-promise', frame(114), 'vale', 'I’ll fly with him. Keep the others in the blue lane.', 'scouts'],
    ['f4-cross', frame(108), '', '', 'exit'],
  ],
};

export const flightlineShots = Object.values(boards).flat();
