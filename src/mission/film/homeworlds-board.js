// The last two missions have to turn an abstract vote into a physical choice.
// Each entry is [picture id, duration in seconds, speaker, caption, FX family].
// The durations are fixed to the 24 fps picture edit so an audio pass cannot
// move a cause away from the effect that proves it.
export const boards = {
  m23: [
    ['h23a', 108 / 24, 'voss', 'The Choir offered each Serein house a world if we betray you.', 'orbit'],
    ['h23b', 84 / 24, 'sen', 'Who accepted?', 'm23b'],
    ['h23c', 96 / 24, 'voss', 'Nobody. Now it is threatening the prisoners.', 'm23c'],
    ['h23d', 108 / 24, 'vale', 'Open every channel. Let the houses hear each other.', 'm23a'],
    ['h23e', 72 / 24, '', '', 'm23c'],
    ['h23f', 96 / 24, 'voss', 'Every house has refused. Who else is with us?', 'm23a'],
    ['h23g', 96 / 24, 'vale', 'The Combine is with you. Light the landing pads.', 'orbit'],
    ['h23h', 84 / 24, 'sen', 'Free the hostages. Light both signals.', 'm23a'],
  ],
  m24: [
    ['h24a', 108 / 24, 'ana', 'One key each for the Combine, the Serein and the Oruun.', 'm24a'],
    ['h24b', 108 / 24, 'voss', 'The keys only work for living crews. Dad’s copies are free.', 'm24a'],
    ['h24c', 96 / 24, 'sen', 'The Oruun who fought the Open Hand have the third key.', 'm24c'],
    ['h24d', 108 / 24, 'vale', 'Break the ring forever? Thirty years to the nearest colony.', 'm24b'],
    ['h24e', 96 / 24, 'ana', 'I can burn out the reset circuit and keep the road open.', 'm24b'],
    ['h24f', 108 / 24, 'voss', 'Only if all three of us agree. Any one can say no.', 'm24a'],
    ['h24g', 96 / 24, 'vale', 'Eighty worlds are waiting for your answer, Captain.', 'm24c'],
    ['h24h', 96 / 24, '', '', 'orbit'],
  ],
  e24: [
    ['h24i', 96 / 24, 'sen', 'Mina asked what she can be. I said, “You get to choose.”', 'e24a'],
    [
      'h24j',
      108 / 24,
      'voss',
      (s) => (s.choice === 'dismantle' ? 'All three voted to break it. Launch the rescue fleet.' : 'Three votes to share the gate. Ana, cut the reset circuit.'),
      'e24b',
    ],
    ['h24k', 96 / 24, 'ana', (s) => s.choice === 'dismantle' ? 'The ring is gone. First ship out. Thirty years to go.' : 'The reset circuit is gone. Transit only. Send them.', 'orbit'],
    ['h24l', 108 / 24, 'vale', 'I used to count pilots through a gunsight.', 'e24c'],
    ['h24m', 96 / 24, 'vale', 'Tonight I count them on the deck.', 'e24c'],
    ['h24n', 84 / 24, 'ana', (s) => s.history?.[22] === 'graves' ? 'Sera, your sister is asking to land.' : 'A ship from Mina’s future wants to land.', 'e24d'],
    ['h24o', 108 / 24, '', '', 'orbit'],
  ],
};
