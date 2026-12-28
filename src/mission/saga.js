// Character decisions pay for the immediate task. Each also leaves a trace
// in the next port, even when the player changes their mind on a replay.
export const acts = ['The War Dead', 'The Drowned Legion', 'The Daughter War', 'The Long Return'];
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
    'One lift left',
    ['mill', 'Save the forge', 'An engineer joins the rescue.'],
    ['clinic', 'Save the clinic', 'The rescue base starts with 450 extra hull.'],
  ),
  10: vote(
    10,
    'The cost of air',
    ['flour', 'Open the oxygen line', 'Two soldiers volunteer at Lantern Grid.'],
    ['fuel', 'Refine propellant', 'A reserve of 70 gas reaches Lantern Grid.'],
  ),
  12: vote(
    12,
    'Custody of the record',
    ['public', 'Transmit to the fleet', 'Defectors send 100 minerals at the ring.'],
    ['kin', 'Trust the blood houses', 'Two soldiers accompany the investigation.'],
  ),
  14: vote(
    14,
    'The salvage claim',
    ['scrap', 'Melt the empty hulls', 'The Choir base gains 450 hull.'],
    ['memorial', 'Preserve the wrecks', 'Two soldiers stay on to tend the memorial.'],
  ),
  16: vote(
    16,
    'Oren’s cipher',
    ['wages', 'Aid the rebels', 'The rebels send 100 minerals to the yard.'],
    ['contract', 'Free the pilots', 'A freed interceptor pilot joins at Perigee.'],
  ),
  18: vote(
    18,
    'One case to bring home',
    ['families', 'Recover stored minds', 'A local engineer meets you in Bellhaven.'],
    ['plans', 'Take the weapon plans', 'Strengthen Bellhaven’s base by 450 hull.'],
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
    ['metal', 'Recover the metal', '100 minerals for the guilds. Strip the wrecks after extraction.'],
    ['graves', 'Preserve the graves', 'The keeper sends two soldiers to the uprising.'],
  ),
  24: vote(
    24,
    'Fate of the eighty worlds',
    ['dismantle', 'Dismantle the ring', 'Destroy the engine and its Citadel. Close the sky forever.'],
    ['commons', 'Share the keys', 'Restore three coalition Outposts and take the Citadel intact.'],
  ),
};

// Brief, field cue stage, debrief title, journal entry. Entries are unlocked
// by a successful crossing and can be read again from the flight log.
export const entries = {
  7: [
    'The Ninth emerges above Carthis’s mirror graveyard. Every wreck broadcasts a friendly hull code and an order that predates the breach. Establish a beachhead on the shore your earlier self never reached.',
    2,
    'The shore that remembers',
    'A Serein scout opens the memory-sac of her own dead double. It remembers watching this base burn. In this iteration she stands inside the command post, alive enough to warn you.',
  ],
  8: [
    'Floodwater reaches the hangars of the drowned garrison. Oruun geometry welded the gates from below, then something began drawing power beneath the spillways. Break the seal before the thing reaches the surface.',
    3,
    'The drowned archive',
    'Nine prison columns wait beneath the locks. In every column, nine captives answer to the same name. Ivo takes the first watch because the names include members of the Ninth.',
  ],
  9: [
    'Three Oruun prison-vaults surface at Bell Cut. The Still Court orders every cell sealed before dawn. A dissident judge sends the coordinates engraved into a plate cut from his own face.',
    3,
    'A survivor twice',
    'Ana remembers the moon breaking beneath her boots. She remembers years in a vault after that, harvesting dead memories for a voice that wore Ivo’s cadence.',
  ],
  10: [
    'The siege breaches the air grid. The delta’s last refinery can supply three garrisons if its oxygen carriers survive the crossing. In the final prison cell, a pilot and an enemy officer share one mask.',
    2,
    'Common breath',
    'A Combine prisoner gives the woman who saved him an hour of memory. Through his eyes she watches Carthis burn. He knew which habitat would ignite first because he was sent to seal its exits.',
  ],
  11: [
    'Ana follows an Oruun nerve beneath Lantern Grid to the Choir. Two channels command guns and drives. A third continues executing an order Vale signed when Carthis burned.',
    2,
    'Sentence before birth',
    'The dead strike people who might rebel in futures only the Oruun have measured. Commander Vale is the next name carried on the sentence channel.',
  ],
  12: [
    'The first joint tribunal in eighty worlds convenes under fire. Vale faces execution. Two censor ships carry orders to kill the judges, the accused and every witness capable of remembering the trial.',
    2,
    'The second Meridian',
    'The court strips Vale of her commission. Her warship refuses the transfer. Then a second Meridian arrives above Nacre with the correct command key and an impossible crew manifest.',
  ],
  13: [
    'One Meridian is under your feet. The other is in orbit over a moon that casts two shadows. Neither captain will lower her shields. Find a way aboard before one fires.',
    5,
    'Six hours from now',
    'The second flagship has orders for a mutiny six hours away. The orders name Nera Voss as its leader and give Vale the exact minute she will die.',
  ],
  14: [
    'Six wrecks in the Tern Graveyard carry the Meridian’s command key. Each fired on its own fleet. The Choir has sent a salvage wing to melt the memory cores before the tribunal can hear them.',
    3,
    'The seventh voice',
    'The Clade compare the memories of the dead. The speaker changes, even the language changes. The silence before the order lasts exactly seven heartbeats every time.',
  ],
  15: [
    'Three moons issue an extinct Serein challenge. The answer was kept out of every military database. Oren Voss used it to tell his daughter from the things that might one day speak in her voice.',
    2,
    'The broken breath',
    'Nera hears a flaw in the signal, a breath caught against a broken nose. The voice was taken from her father while he was still alive.',
  ],
  16: [
    'A single voice has grounded every interceptor on Umbra. The pilots are locked inside their own cockpits. Cross the lunar listening field and cut the link before the order reaches your ships.',
    3,
    'A world on the meter',
    'The first gate used the mass of a star. This one draws from the ocean on Carthis. Against the current, Ivo sees the outline of his childhood home.',
  ],
  17: [
    'At Perigee Yard the Open Hand has kept a patrol on duty long after the crews died. Every night the ships return to collect a child from a station that was never built. Tonight they have asked to speak to Nera.',
    6,
    'Silence on the line',
    'Five copies of Oren die within range of one another. In their last seconds each asks the same question. Did she live?',
  ],
  18: [
    'Beneath the Glass Sea, the Open Hand keeps a record of every war it claims to have prevented. A courier has slipped through the vault doors. Its cargo outranks every officer in the Ninth.',
    5,
    'The price of victory',
    'The Ninth has fought this war thousands of times. Each defeat costs Carthis another measure of ocean. In the only victory, Admiral Mina Sen orders the extermination of the Clade.',
  ],
  19: [
    'You left Carthis nine days ago. The defenders have aged twenty years. The sea has fallen a mile and the Choir is harvesting the last water beneath three districts.',
    2,
    'Time served',
    'One garrison kept a chair empty for the officer who promised to return before dawn. Vale sits in it while the survivors name their dead.',
  ],
  20: [
    'The Senate has foreclosed on the Ninth Fleet. By sunrise the last mobile foundry will be cutting up our ships to pay the debt. A pilot inside the yard has a plan to steal it.',
    3,
    'Two lives in one hull',
    'Both copies of the pilot answer roll call. For the first time in the history of the Combine, a dead officer has refused a lawful order to kill her living self.',
  ],
  21: [
    'A mining engine is stripping the seabed beneath the old capital. Each time its blade rises the fleet hears a reply from the sediment. Stop it before it reaches the buried command vault.',
    3,
    'The last diversion',
    'Vale admits what happened in the fire. Her sister turned back for a platoon Vale had written off. Ivo was the last man she pulled aboard.',
  ],
  22: [
    'The first gate fused an entire squadron into glass. Divers have picked up a series of knocks from inside the hulls. Three at a time. A demolition wing is inbound to silence them.',
    4,
    'One seat short',
    'The keeper tells Vale how her sister held the hatch. The man she saved went on to build the beacon that led the Ninth Fleet home.',
  ],
  23: [
    'An envoy of the Choir has gone alone to the nine blood houses. The price of a separate peace is the surrender of every crew that fought beside us at Carthis. Free the prisoners before the houses vote.',
    2,
    'The living vote',
    'In the envoy’s blood the Clade find nine promises of refuge, all on the same world. The houses vote as one. A final signal arrives from the Choir. The dead ask to be counted separately from their creditors.',
  ],
  24: [
    'The Fold will close at dawn. Share the gate among three hostile species and any one can strand the others. Destroy it and eighty worlds will wait decades for help. The dead are moving to secure the ring.',
    2,
    'The last order',
    'The fleets hold fire. Somewhere beyond the breach a new signal is crossing the dark.',
  ],
};
export function lastPage(s) {
  if (s.mission !== 24) return entries[s.mission][3];
  const gate = s.choice === 'commons'
    ? 'Three keys turn for the first time. The Combine, the Clade and the Fold dispatch a joint recovery fleet to the outer colonies. Any one of them can strand the expedition.'
    : 'The ring dies. The Ninth leaves on a thirty-year burn to the nearest colony. On eighty worlds, a generation will grow up under an empty sky.';
  const witness = s.history[12] === 'public'
    ? 'Every surviving mind can now hear Vale’s order. The dead vote to release their children from service.'
    : 'The blood houses keep the testimony. They will decide, one funeral at a time, who inherits the truth.';
  const signal = s.history[22] === 'graves'
    ? 'The beacon above the wrecks lights up. On the command band, Vale hears her sister asking permission to land.'
    : 'Five salvaged hulls answer an approaching signal. It bears the seal of Admiral Mina Sen.';
  return [gate, witness, signal].join(' ');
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
