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
    operation: 'Evacuation',
    brief:
      'The last ferries are loading at Ember Rift. One of them is a harbor tug with a hundred people on deck. The targeting system reads zero. Keep the blue light on until all six boats are clear.',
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
    heading: 'Clear skies',
  },
  {
    title: 'Dead Air',
    place: 'Dovetail Ice',
    operation: 'Signal recovery',
    brief:
      'The fleet is holding below the orbital gate. On the emergency band, someone is whistling the three notes that used to call the dockhands home.',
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
    heading: 'Open channel',
  },
  {
    title: 'The Long Haul',
    place: 'Marlow Salt',
    operation: 'Refueling',
    brief:
      'The beacon has been erasing Vespra civilians from the passenger count. To go back for them, the fleet will need another tank of fuel.',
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
    heading: 'Full tanks',
  },
  {
    title: 'Safe Passage',
    place: 'The Narrows',
    operation: 'Convoy escort',
    brief:
      'Three transports are bringing the missing passengers down from the heights. The last name on the manifest belongs to the man who wrote the harbor song.',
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
    heading: 'Made the crossing',
  },
  {
    title: 'The Witness',
    place: 'Cinder Array',
    operation: 'Blackout',
    brief:
      'Somebody is jamming the harbor frequency. In the comms room, Ivo unfolds the original order that classified every unregistered ship as a decoy.',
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
    heading: 'On the record',
  },
  {
    title: 'A Sky for Two',
    place: 'Meridian Gate',
    operation: 'Breakthrough',
    brief:
      'The crews have abandoned the station. Its automatic defenses are still following the last order they received. The storm will reach the ring in twelve minutes.',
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
    heading: 'The last boat home',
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
  title: 'One more crossing',
  cue: 'tug',
  routes: [
    ['rescue', 'Send the tug', 'Restore the Citadel, add 25% hull and bring the hospital crew to the ice.'],
    ['salvage', 'Take the supplies', 'Gain 280 minerals and 90 gas. The hospital ferry will be left behind.'],
  ],
};
export const decisions = {
  ...votes,
  1: decision,
  3: {
    at: 85,
    title: 'The price of a seat',
    cue: 'share',
    routes: [
      ['share', 'Seal their suits', 'Two soldiers join now. Voss will send another pair to escort the convoy.'],
      ['keep', 'Keep the ore', 'Refine the spare ore into 200 minerals and 100 gas for your quota.'],
    ],
  },
  5: {
    at: 60,
    title: 'The second page',
    cue: 'paper',
    routes: [
      [
        'name',
        'Broadcast both pages',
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
        'Send both fleets together. Harbor crews restore your Citadel and add a Spire.',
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
      return note(s, 'Tug salvaged. +280 minerals and +90 gas.');
    case 'share':
      squad(s, 5);
      return note(s, 'Two Vespra volunteers joined the front line.');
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
            return note(s, 'Citadel restored. Harbor crews built an extra Spire.');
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
    return 'The beacon went dark. Vale has ordered the remaining ferries back to the inner harbor. Keep a reserve near the Citadel.';
  }
  if (s.mission > 6) return lastPage(s);
  switch (s.mission) {
    case 2:
      return 'The receivers print two passenger counts for the same boat. The harbor lists 312 names. The orbital gate lists zero. On the radio, somebody starts knocking.';
    case 3:
      return s.choice === 'share'
        ? 'Two soldiers bring their families aboard. Their friends will be waiting at the first bend to help with the convoy.'
        : 'The pumps run dry with every tank full. On the gantry, two volunteers in torn suits watch the fleet leave.';
    case 4:
      return s.objective.survivors === 3
        ? 'All three transports made it. Ivo finds Oren tapping on the window with his wedding ring. There’s a spare tank for the crossing. +100 gas next mission.'
        : s.objective.survivors +
            ' of 3 transports survived the crossing. Voss is still at the ramp, counting everyone who comes down.';
    case 5:
      return s.choice === 'name'
        ? 'Both pages reach the fleet. The patrol leaders resign over an open channel. Two interceptor pilots volunteer to fly with Vale at the gate.'
        : 'The passenger rolls reach orbit. Ivo folds the page with Vale’s signature into the breast pocket of his coat.';
    case 6:
      return (
        (s.history[1] === 'rescue'
          ? 'The hospital crew turned the arrivals hall into a ward. '
          : s.history[1] === 'salvage'
            ? 'Ivo left the harbor radio on all night. The hospital ferry never called again. '
            : 'The arrivals hall filled with voices. ') +
        (s.history[4] === 'all'
          ? 'Oren played the old harbor call on a pipe above the door. '
          : 'Voss pinned the list of missing passengers beside the door. ') +
        (s.choice === 'merge'
          ? 'The paired crews took the same name for their new port. Dovetail.'
          : 'The first blue ships back at sea carried timber to rebuild the red pier.')
      );
    default:
      return (
        (s.time < DURATION
          ? 'Vespra’s command fell. The blockade is broken. '
          : 'All scheduled ferries reached orbit. ') +
        (s.choice === 'rescue'
          ? 'Dockmaster Sen reports every patient accounted for. They carried the last one aboard by hand.'
          : s.choice === 'salvage'
            ? 'Out in the channel, the hospital ship is still calling.'
            : 'The harbor is clear for a final crossing.')
      );
  }
}
