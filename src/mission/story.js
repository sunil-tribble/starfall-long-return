import { operation } from './operations.js';
import { votes, entries, lastPage, workingChannel } from './saga.js';
import { DURATION, note, spawn, stats } from './state.js';
import { FUEL, CAPTURE_SECONDS } from './objectives.js';

import { assignEngineer, placement } from './economy.js';

export const chapters = [
  null,
  {
    title: 'Last Light',
    place: 'Ember Rift',
    operation: 'Fleet extraction',
    brief:
      'The Choir is the Combine fleet computer. It runs on the memories of dead admirals. Tonight it ordered Commander Sera Vale to fire on Bay Six. It says the bay is empty. A Serein rescue ship just called for help from inside. Keep the route open until six ships reach orbit.',
    goal: 'Defend your Citadel for 20 minutes or destroy the red Citadel.',
    film: [
      ['orbit', 'count'],
      ['ferries', 'found'],
      ['home', 'yours'],
    ],
    radio: [
      [0, 'guard'],
      [88, 'north'],
      [173, 'deposits'],
      [310, 'pier'],
      [472, 'split'],
      [605, 'half'],
      [805, 'auriga'],
      [1010, 'bus'],
      [1150, 'whole'],
    ],
    heading: 'The Choir turns on the Ninth',
  },
  {
    title: 'The Seventh Voice',
    place: 'Dovetail Ice',
    operation: 'Signal recovery',
    brief:
      'Captain Nera Voss is calling from the Serein carrier Meridian. The Choir has marked the ship empty and sent your own guns to collect a bounty on it. Take the relays. Prove that civilians are alive aboard and open a route to Voss.',
    goal:
      'Hold each marked relay with troops for ' +
      CAPTURE_SECONDS +
      ' uncontested seconds. Progress is permanent.',
    film: [
      ['ice-orbit', 'call'],
      ['relay-north', 'stranger'],
      ['relay-east', 'trap'],
      ['scouts', 'reply'],
    ],
    radio: [
      [0, 'receivers'],
      [61, 'recordings'],
      [102, 'belong'],
      [183, 'ice'],
    ],
    heading: 'Find Voss before the Choir does',
  },
  {
    title: 'Mutineers',
    place: 'Marlow Salt',
    operation: 'Refueling',
    brief:
      'The relays prove that the Meridian is full of survivors. The Choir still refuses to recognize it. Voss needs fuel to turn away from her pursuers, and the Ninth needs fuel to follow her toward the gate. Secure both reserves before the escorts arrive.',
    goal:
      'Build an Outpost inside the east ring. Keep it standing and bank ' +
      FUEL.minerals +
      ' minerals and ' +
      FUEL.gas +
      ' gas at once.',
    film: [
      ['rust-orbit', 'refusal'],
      ['mine', 'signature'],
      ['expansion', 'berth'],
      ['workers', 'fuel'],
    ],
    radio: [
      [0, 'drill'],
      [44, 'gas'],
      [135, 'skiff'],
      [217, 'bank'],
    ],
    heading: 'Fuel for the living fleet',
  },
  {
    title: 'The Last Ancestors',
    place: 'The Narrows',
    operation: 'Convoy escort',
    brief:
      'With fuel secured, Voss moves three Serein memory carriers through the Narrows. Each carrier holds a living record of a blood house. Her father, Oren, is aboard the rear carrier. Escort the convoy before the Choir closes the passage.',
    goal: 'Keep the Citadel standing and escort at least one transport to extraction. The convoy moves on its own after 60 seconds.',
    film: [
      ['storm-orbit', 'list'],
      ['convoy', 'time'],
      ['crossing', 'first'],
      ['exit', 'route'],
    ],
    radio: [
      [0, 'carriers'],
      [65, 'father'],
      [76, 'heard'],
      [160, 'cargo'],
    ],
    heading: 'Bring Oren through the Narrows',
  },
  {
    title: 'Vale’s Warrant',
    place: 'Cinder Array',
    operation: 'Blackout',
    brief:
      'The convoy exposes Vale’s old Carthis order. In the emergency, she gave the Choir authority to choose targets. The Senate now wants her silenced before she can explain it. Destroy the jammers and transmit her testimony to the fleet.',
    goal: 'Destroy all three marked jammers in any order. Protect your Citadel.',
    film: [
      ['ash-orbit', 'silence'],
      ['jammer', 'price'],
      ['jammer-east', 'admission'],
      ['army', 'truth'],
    ],
    radio: [
      [0, 'jammers'],
      [136, 'seats'],
    ],
    heading: 'Vale’s order goes public',
  },
  {
    title: 'The Meridian Breach',
    place: 'Meridian Gate',
    operation: 'Breakthrough',
    brief:
      'Vale’s evidence splits the living fleet from the Choir. Voss leads the survivors to Meridian Gate, the only route away from the dead admirals. The Oruun built the gate. Its abandoned guns obey the Choir, and a storm will seal the breach in twelve minutes. Break the shield and force a passage.',
    goal: 'Destroy both marked shield relays, then bring down the red Citadel. Your own Citadel must survive.',
    film: [
      ['dawn-orbit', 'red'],
      ['fleet', 'switch'],
      ['shield', 'window'],
      ['citadel', 'tide'],
      ['vanguard', 'last'],
    ],
    radio: [
      [0, 'relays'],
      [170, 'flare'],
      [311, 'day'],
      [590, 'late'],
    ],
    heading: 'Force the Meridian Gate',
  },
  ...Array.from({ length: 18 }, (_, i) => {
    const m = i + 7;
    const { title, place, operation: kind, goal } = operation(m);
    const [brief, , heading] = entries[m];
    return { title, place, operation: kind, goal, brief, heading, film: m === 12 ? [['evidence', 'count'], ...sequence('m12')] : sequence('m' + m), radio: [] };
  }),
];
function sequence(id) {
  return [...'abcd'].map((letter) => [id + letter, id + letter]);
}

export function filmFor(s, closing = false) {
  if (!closing) return chapters[s.mission].film;
  if (s.mission > 6) {
    const cuts = sequence('e' + s.mission);
    if (s.mission === 24 && s.choice === 'dismantle') cuts[1][1] = 'e24x';
    return cuts;
  }
  return [
    ['after', 'open'],
    ['passage', s.choice === 'merge' ? 'together' : 'separate'],
    ['homebound', s.history[5] === 'name' ? 'named' : 'hidden'],
    ['coda', 'child'],
  ];
}

export function dispatches(s) {
  if (s.mission > 6) return workingChannel(s);
  const radio = chapters[s.mission].radio.slice();
  if (s.mission === 2 && ['rescue', 'salvage'].includes(s.history[1]))
    radio.push([26, s.history[1] === 'rescue' ? 'doctors' : 'unanswered']);
  if (s.mission === 4) radio.push([72, 'knocks']);
  if (s.mission === 5 && s.choice) radio.push([75, s.choice === 'name' ? 'record' : 'cut']);
  return radio.sort((a, b) => a[0] - b[0]);
}

// Each choice is recorded in the simulation checkpoint. Rewards can fire only once.
export const decision = {
  at: 215,
  title: 'Triage under fire',
  cue: 'tug',
  routes: [
    ['rescue', 'Launch the rescue wing', 'Restore the Citadel, add 25% hull and bring the surgeons to the ice.'],
    ['salvage', 'Strip the cruiser', 'Gain 280 minerals and 90 gas. Abandon the surgical cruiser.'],
  ],
};
export const decisions = {
  ...votes,
  1: decision,
  3: {
    at: 85,
    title: 'A breach in the line',
    cue: 'share',
    routes: [
      ['share', 'Seal their suits', 'Two soldiers join now. Voss will send another pair to escort the convoy.'],
      ['keep', 'Keep the ore', 'Refine the spare ore into 200 minerals and 100 gas for your quota.'],
    ],
  },
  5: {
    at: 60,
    title: 'A treason charge',
    cue: 'paper',
    routes: [
      [
        'name',
        'Transmit the warrant',
        'Name Vale publicly. Two interceptor pilots defect and return for the final assault.',
      ],
      ['redact', 'Protect Vale', 'Withhold the signature. Command releases 150 minerals and 300 gas.'],
    ],
  },
  6: {
    at: 90,
    title: 'Order of departure',
    cue: 'paired',
    routes: [
      [
        'merge',
        'Pair the ships',
        'Send both fleets together. Coalition crews restore your Citadel and add a Spire.',
      ],
      ['breach', 'Blue ships first', 'Let the blue fleet leave first. Heavy armor joins your assault at the beacon.'],
    ],
  },
};
export function dilemma(s) {
  const d = decisions[s.mission ?? 1];
  return !s.result && !s.choice && d && s.time >= d.at ? d : null;
}
function squad(s, kind) {
  spawn(s, kind, 0, 11, 48);
  spawn(s, kind, 0, 12, 47);
}
export function choose(s, first) {
  const d = dilemma(s);
  if (!d) return;
  const hq = s.units.find((u) => u.core && !u.side);
  const [key, name, , payment] = d.routes[first ? 0 : 1];
  s.choice = key;
  if (payment) {
    const { resource, amount } = payment;
    s[resource] += amount;
    return note(s, name + ' · +' + amount + ' ' + resource);
  }
  switch (s.choice) {
    case 'rescue':
      hq.max = hq.hp = Math.round(stats(hq).hp * 1.25);
      return note(s, 'Hospital crew aboard. Citadel restored and reinforced.');
    case 'salvage':
      s.minerals += 280;
      s.gas += 90;
      return note(s, 'Cruiser stripped. +280 minerals and +90 gas.');
    case 'share':
      squad(s, 5);
      return note(s, 'Seals holding. Two volunteers from the Red Houses joined your line.');
    case 'keep':
      s.minerals += 200;
      s.gas += 100;
      return note(s, 'Refinery credited with 200 minerals and 100 gas.');
    case 'name':
      squad(s, 2);
      return note(s, 'The whole order is public. Two interceptors joined.');
    case 'redact':
      s.minerals += 150;
      s.gas += 300;
      return note(s, 'Supply hold open. +150 minerals and +300 gas.');
    case 'merge':
      hq.hp = hq.max;
      for (let r = 0; r <= 9; r++)
        for (let x = 10 - r; x <= 10 + r; x++)
          for (let z = 49 - r; z <= 49 + r; z++) {
            if (Math.max(Math.abs(x - 10), Math.abs(z - 49)) !== r || placement(s, 10, x, z)) continue;
            spawn(s, 10, 0, x, z);
            return note(s, 'Citadel restored. Coalition crews built an extra Spire.');
          }
      s.minerals += 155;
      s.gas += 35;
      return note(s, 'Citadel restored. No clear site. Spire materials delivered.');
    case 'breach': {
      const heavy = spawn(s, 8, 0, 11, 48);
      return note(s, stats(heavy).name + ' deployed beside the Citadel.');
    }
  }
}

export function applyLegacy(s) {
  if (s.mission > 6 && votes[s.mission - 1]) {
    const key = s.history[s.mission - 1];
    const route = votes[s.mission - 1].routes.find((r) => r[0] === key);
    if (!route) return;
    if (['mill', 'families'].includes(key)) assignEngineer(s, spawn(s, 0, 0, 11, 49));
    else if (['clinic', 'scrap', 'plans'].includes(key)) {
      const home = s.units.find((u) => u.core && !u.side);
      home.hp = home.max += 450;
    } else if (['fuel', 'pressure'].includes(key)) s.gas += 70;
    else if (['public', 'wages', 'metal'].includes(key)) s.minerals += 100;
    else if (key === 'contract') spawn(s, 2, 0, 11, 48);
    else squad(s, 5);
    return note(s, route[3].detail);
  }
  if (s.mission === 2 && s.history[1] === 'rescue') {
    const home = s.units.find((u) => u.core && !u.side);
    home.hp = home.max += 450;
    note(s, 'Hospital engineers added 450 hull to the Citadel.');
  }
  if (s.mission === 4 && s.history[3] === 'share') {
    squad(s, 5);
    note(s, 'Voss sent two soldiers with the convoy.');
  }
  if (s.mission === 5 && s.history[4] === 'all') {
    s.gas += 100;
    note(s, 'All three transports made it. +100 reserve gas.');
  }
  if (s.mission === 6 && s.history[5] === 'name') {
    squad(s, 2);
    note(s, 'Two interceptors returned to fly with Vale.');
  }
}

export function outcome(s) {
  if (s.mission === 4 && s.objective.survivors === 3) return 'all';
  return s.choice || 'clear';
}

export function ending(s) {
  if (s.result === 'defeat') {
    if (s.failureText) return s.failureText;
    if (s.failure === 'convoy')
      return 'The last transport went quiet on the causeway. Send your army ahead of the convoy to clear the bends.';
    if (s.failure === 'timeout')
      return 'The storm closed over ' + chapters[s.mission].place + '. ' + chapters[s.mission].goal;
    return 'The beacon went dark. The Ninth has lost its last corridor to orbit. Keep a reserve near the Citadel.';
  }
  if (s.mission > 6) return lastPage(s);
  switch (s.mission) {
    case 2:
      return 'The relays prove that the Meridian is alive. The Choir has been removing survivors from its reports since Carthis. Voss can now guide the Ninth toward the gate.';
    case 3:
      return s.choice === 'share'
        ? 'The Ninth gives the Serein survivors air and repairs. In return, Voss sends people to defend the convoy at the Narrows.'
        : 'The Ninth keeps the fuel it needs. Voss still has a route through the Narrows, but the convoy will have fewer defenders.';
    case 4:
      return s.objective.survivors === 3
        ? 'All three carriers reach extraction. Oren is still alive. The Serein give the Ninth their launch reserve so Vale can send her Carthis order to the fleet.'
        : s.objective.survivors +
            ' of 3 carriers reach extraction. Voss stays at the ramp to count the survivors. The Ninth has enough proof to force Vale’s hearing.';
    case 5:
      return s.choice === 'name'
        ? 'Vale’s Carthis order reaches the whole fleet. Three patrol leaders leave the Choir, and two interceptor pilots join the assault on Meridian Gate.'
        : 'The Senate receives the casualty feed but not Vale’s signature. Ivo keeps the evidence, and the Choir keeps its story intact.';
    case 6:
      return (
        (s.history[1] === 'rescue'
          ? 'The surgical cruiser takes the wounded aboard. '
          : s.history[1] === 'salvage'
            ? 'The distress call from the surgical cruiser cuts off. The ship is gone. '
            : 'The evacuation fleet reports in. ') +
        (s.history[4] === 'all'
          ? 'Oren recognizes a signal from beyond the gate. '
          : 'Voss sends a challenge through the breach. ') +
        (s.choice === 'merge'
          ? 'The Combine and Serein cross together. On the far side, they find the wrecks of earlier crossings.'
          : 'The Combine cross first. On the far side, they find the wrecks of earlier crossings and a war that is still running.')
      );
    default:
      return (
        (s.time < DURATION
          ? 'The Choir attack breaks apart. '
          : 'All six ships reach orbit. ') +
        (s.choice === 'rescue'
          ? 'Vale’s order to stop firing saves the rescue ship. Sen clears the casualty deck by hand. One survivor carries a fragment of an Oruun gate. The Ninth now knows the Choir can be disobeyed.'
          : s.choice === 'salvage'
            ? 'The surgeons are still on the emergency band when the fleet jumps. The Choir orders the Ninth to turn back.'
            : 'Vale stops the barrage after Ivo sees survivors. The Choir orders the Ninth to turn back.')
      );
  }
}
