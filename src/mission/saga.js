// Character decisions pay for the immediate task. Each also leaves a trace
// in the next port, even when the player changes their mind on a replay.
export const acts = ['A Sky for Two', 'A House of Salt', 'A Signal in Glass', 'The Long Return'];
const vote = (m, title, left, right) => ({
  title,
  at: 110,
  cue: 'q' + m,
  routes: [left, right].map(([key, name, detail], i) => {
    const [amount, resource] = i ? [90, 'gas'] : [150, 'minerals'];
    return [key, name, '+' + amount + ' ' + resource + '. ' + detail, { amount, resource, detail }];
  }),
});
export const votes = {
  8: vote(
    8,
    'The last flatbed',
    ['mill', 'Save the mill', 'Bread for the shift. An engineer joins the rescue.'],
    ['clinic', 'Save the clinic', 'The rescue base starts with 450 extra hull.'],
  ),
  10: vote(
    10,
    'Payment in kind',
    ['flour', 'Keep bread free', 'Two soldiers volunteer at Lantern Grid.'],
    ['fuel', 'Run the night trucks', 'A reserve of 70 gas reaches Lantern Grid.'],
  ),
  12: vote(
    12,
    'Custody of the record',
    ['public', 'Open the stacks', 'Dockers donate 100 minerals at the ring.'],
    ['kin', 'Trust the families', 'Two soldiers accompany the investigation.'],
  ),
  14: vote(
    14,
    'The salvage claim',
    ['scrap', 'Melt the empty hulls', 'The Choir base gains 450 hull.'],
    ['memorial', 'Preserve the wrecks', 'Two soldiers stay on to tend the memorial.'],
  ),
  16: vote(
    16,
    'Oren’s wages',
    ['wages', 'Return the fee', 'The pier sends 100 minerals to the yard.'],
    ['contract', 'Buy the contract', 'A freed interceptor pilot joins at Perigee.'],
  ),
  18: vote(
    18,
    'One case to bring home',
    ['families', 'Pack the family albums', 'A local engineer meets you in Bellhaven.'],
    ['plans', 'Pack the blueprints', 'Strengthen Bellhaven’s base by 450 hull.'],
  ),
  20: vote(
    20,
    'One last shift',
    ['plates', 'Cast hull plates', 'Two soldiers join on the shelf road.'],
    ['pressure', 'Fill the tanks', 'The yard ships 70 gas to the shelf.'],
  ),
  22: vote(
    22,
    'The resting place',
    ['metal', 'Recover the metal', '100 minerals for the guilds. The boats will be lost.'],
    ['graves', 'Leave the boats', 'The keeper sends two soldiers to the uprising.'],
  ),
  24: vote(
    24,
    'A vote at the waterline',
    ['dismantle', 'Dismantle the ring', 'Destroy the engine and its Citadel. Close the sky forever.'],
    ['commons', 'Share the keys', 'Restore three coastal Outposts and take the Citadel intact.'],
  ),
};

// Brief, field cue stage, debrief title, journal entry. Entries are unlocked
// by a successful crossing and can be read again from the flight log.
export const entries = {
  7: [
    'At dawn the two fleets put down in a marsh. A hundred strangers sleep on the ramp of a tug. Before the next storm they need somewhere to hang a door.',
    2,
    'Windows at dusk',
    'On the first night there are twelve houses, forty beds and one very long kitchen table. Mina draws a map of town. The river goes right through the middle of the paper.',
  ],
  8: [
    'The first warning comes from the fish market. Water is rising through the floorboards, and the spillway crew have vanished.',
    3,
    'Below the tide',
    'An iron stair leads down through the mud. At its foot Ivo finds his wife’s lunch tin, empty but for a dry match and a timecard stamped tomorrow.',
  ],
  9: [
    'Three repair rigs have stopped answering. Ana went looking for their crews and missed the last launch. Her husband knows what the tapping means.',
    3,
    'Off the clock',
    'Ana draws three lines on the back of a chart. Then she sleeps for sixteen hours. Ivo sits beside her, holding a pencil in case she wakes.',
  ],
  10: [
    'The new town has three ovens and no bread. The last grain trucks must cross the flats before the channel fills again.',
    2,
    'A place in line',
    'A boy brings Voss the ring he saw her sell. He won it off a quartermaster at cards. She puts it on a chain beside a brass whistle.',
  ],
  11: [
    'Every night the lamps go out one street at a time. Ana has found a third wire feeding an old machine below the port.',
    2,
    'The passenger clerk',
    'The siphon sends a bill for every passenger lifted through the gate. Next to the price in water there is a second column, headed “Permitted losses.”',
  ],
  12: [
    'A hall built for dances will hear the case against Sera Vale. The old command has sent a censor fleet to strike the hearing from the record.',
    2,
    'The sentence',
    'The judge hands Vale a box of lost property. Every object belongs to someone the filter erased. Her first assignment is to return what she can.',
  ],
  13: [
    'An old ferry circles a moon without a harbor. On her upper deck a light goes on and off at intervals too regular to be a distress call.',
    5,
    'A cup gone cold',
    'There is a mug on the bridge, still warm. Ivo recognizes the chip. He has the same mug in his locker four hundred miles below.',
  ],
  14: [
    'The same hull number repeats across a field of moving wrecks. Each recorder carries a different account of the last day at sea.',
    3,
    'The music lesson',
    'Nera rewinds a recording to the second before the children begin to sing. In that small silence someone turns a page. She listens six times.',
  ],
  15: [
    'A familiar call sweeps across three silent moons. Somewhere in the pauses is a question meant for a human ear.',
    2,
    'Breath on brass',
    'Ana built the pattern for nights so foggy you could row straight past your own kitchen. She never imagined an answering voice could be borrowed.',
  ],
  16: [
    'Someone taught an empty station to sound like Oren Voss. His last pay slip carries the coordinates of a listening post on the dark side of the moon.',
    3,
    'A seat for Nera',
    'In the contract, beneath a promise of safe passage for one child, is a small thumbprint in green ink. Nera remembers being told it was a school form.',
  ],
  17: [
    'The last watch at Perigee never went home. Their ships patrol an empty yard, still offering passage to anyone who answers.',
    4,
    'Quiet at last',
    'For the first time all night Nera can hear the little motor that turns the air in her cabin. She takes her father’s whistle off the chain.',
  ],
  18: [
    'There is a model of the harbor inside the archive. In one tiny window a woman is leaning out to shake the crumbs from a yellow tablecloth.',
    4,
    'The forecast',
    'Of nine thousand forecasts, every one begins with a successful evacuation. None tells the story of the people who stayed to wave goodbye.',
  ],
  19: [
    'In the time it took to circle the ring, the sea fell out of Bellhaven. The last boats sit on their keels in the streets.',
    2,
    'The old neighborhood',
    'Ivo goes up on his roof with his old diving towel. He lays it out to dry. Ana sits down beside him. Neither of them looks over the edge.',
  ],
  20: [
    'The foundry has walked off its moorings. An apprentice inside the moving yard will let you aboard if you can get her two tugs back.',
    3,
    'An excellent excuse',
    'At the inquiry, the apprentice lists her stolen property as one foundry, two tenders and a tin of tea. The jury asks whether there is any tea left.',
  ],
  21: [
    'A vast dredger is scraping Bellhaven’s seabed clean. Between the strokes of its engines, the crews hear tapping from below the silt.',
    3,
    'A knock from below',
    'They lower a microphone into the trench. The answer comes in fives. Five hulls. Five tiny pockets of air under a roof of glass.',
  ],
  22: [
    'The old roads lie exposed for the first time since the harbor fire. At the last bend, Vale recognizes a number painted by hand.',
    4,
    'What the keeper saw',
    'The keeper remembers Vale’s sister swearing at the jammed hatch. Sera laughs so hard she can’t sit up. For years she has been afraid she’d forgotten her voice.',
  ],
  23: [
    'The old command offers one last crossing. Three guilds have called a strike, but the two quays are still on separate channels.',
    2,
    'The vote',
    'That night each pier elects a delegate. The youngest is the foundry apprentice. Ivo brings her a clean shirt and an alibi. She takes the shirt.',
  ],
  24: [
    'One last tide will feed the ring. Beyond it are a thousand possible homes. Below it, on the exposed harbor bed, the town waits for your answer.',
    2,
    'A sea for everyone',
    '',
  ],
};
export function lastPage(s) {
  if (s.mission !== 24) return entries[s.mission][3];
  const gate =
    s.choice === 'commons'
      ? 'The keys hang in public kitchens, out of reach of small children. It takes a week of arguing to launch a weather boat.'
      : 'The last light in orbit goes out. On shore, a thousand bells start ringing. They will have to make a life here.';
  const witness =
    s.history[12] === 'public'
      ? 'Sera opens the public ledger at sunrise and begins to read the names.'
      : 'At sunrise Sera takes the first box of lost property from door to door.';
  const boat =
    s.history[22] === 'graves'
      ? 'Mina ties her paper boat to a buoy above the old roads.'
      : 'Mina launches her paper boat from a pier made of five old hulls.';
  return [gate, witness, boat].join(' ');
}

// Keep the time of dialogue independent of how fast the commander completes
// an objective. One extra take waits for the named phase of each operation.
// [decision chapter, answer, line it replaces]
const alternatives = {
  7: [6, 'breach', 'b'],
  8: [8, 'clinic', 'c'],
  10: [10, 'fuel', 'c'],
  12: [5, 'redact', 'a'],
  13: [12, 'kin', 'c'],
  14: [14, 'memorial', 'c'],
  16: [16, 'contract', 'c'],
  18: [18, 'plans', 'c'],
  19: [1, 'salvage', 'a'],
  22: [22, 'graves', 'c'],
  24: [24, 'commons', 'c'],
};
export function workingChannel(s) {
  const m = s.mission;
  const [prior, answer, substitution] = alternatives[m] ?? [];
  const choice = prior === m ? s.choice : s.history[prior];
  const lines = [...'abcd'].map((letter, i) => {
    const take = letter === substitution && choice === answer ? 'x' : letter;
    return [[23, 33, 222, 232][i], 'b' + m + take];
  });
  return [...lines, [0, 'r' + m, entries[m][1]]];
}
