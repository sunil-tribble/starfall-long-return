// Story before spectacle. These cuts name a cause, make a choice visible,
// then end on the exact problem the player has to solve.
// [shot, seconds, speaker, subtitle, legacy sound stage]
export const boards = {
  m5: [
    ['d5-approach', 96 / 24, 'voss', (s) => s.history?.[4] === 'all' ? 'Dad made it. He remembers your order at Carthis.' : 'We lost carriers. Dad’s last signal names you.', 'ash-orbit'],
    ['d5-warrant', 96 / 24, 'voss', 'The Senate sent ships to stop our broadcast. Why?', 'jammer'],
    ['d5-admit', 96 / 24, 'vale', 'I let the Choir choose its own targets at Carthis.', 'jammer-east'],
    ['d5-family', 96 / 24, 'sen', 'My wife was there. You said she died with your sister.', 'army'],
    ['d5-censors', 96 / 24, 'voss', 'If we destroy those jammers, the fleet can hear us.', 'jammer'],
    ['d5-name', 96 / 24, 'vale', 'Ivo, that’s my signature. You can send it.', 'jammer-east'],
    ['d5-launch', 96 / 24, '', '', 'ash-orbit'],
    ['d5-task', 96 / 24, 'vale', 'Break all three jammers. Send the record.', 'army'],
  ],
  m6: [
    ['d6-gate', 96 / 24, 'voss', 'The Oruun built this gate. It’s our only way out.', 'dawn-orbit'],
    ['d6-guns', 96 / 24, 'sen', 'The Choir took control of the guns on the gate.', 'fleet'],
    ['d6-shields', 96 / 24, 'sen', 'Two relays power the shield around the Citadel.', 'shield'],
    ['d6-storm', 96 / 24, 'vale', 'How long before the storm seals the gate?', 'dawn-orbit'],
    ['d6-pair', 96 / 24, 'voss', 'Twelve minutes. Which fleet goes first?', 'fleet'],
    ['d6-answer', 96 / 24, 'vale', 'If we can pair the ships, we can all go.', 'fleet'],
    ['d6-breach', 96 / 24, '', '', 'citadel'],
    ['d6-beacons', 96 / 24, 'vale', 'Destroy both relays. Then take the Citadel.', 'vanguard'],
    ['d6-play', 96 / 24, '', '', 'vanguard'],
  ],
  e6: [
    ['d6e-open', 96 / 24, 'sen', 'The shields are down. The gate is open.', 'after'],
    ['d6e-order', 96 / 24, (s) => s.choice === 'merge' ? 'vale' : 'voss', (s) => s.choice === 'merge' ? 'Pair the ships. No one crosses alone.' : 'Blue fleet first. Hold the gate behind them.', 'passage'],
    ['d6e-record', 96 / 24, (s) => s.history?.[5] === 'name' ? 'vale' : 'sen', (s) => s.history?.[5] === 'name' ? 'They know I signed the order. Some crews joined us.' : 'I hid your name, Sera. I won’t do that again.', 'passage'],
    ['d6e-cross', 96 / 24, '', '', 'passage'],
    ['d6e-static', 96 / 24, 'sen', 'We’re getting a distress call from a wreck.', 'passage'],
    ['d6e-wreck', 96 / 24, 'voss', 'That’s Meridian’s call sign. How can that be?', 'homebound'],
    ['d6e-count', 96 / 24, 'vale', 'Ivo, how many ships are calling us?', 'homebound'],
    ['d6e-six', 96 / 24, 'sen', 'Six. They all say they’re Meridian.', 'coda'],
    ['d6e-next', 96 / 24, 'voss', 'I’m standing on her bridge.', 'coda'],
  ],
};
