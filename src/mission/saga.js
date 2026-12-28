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
    'The Ninth crosses Meridian Gate and enters a copy of the war at Carthis. The Choir sees wrecks from earlier crossings as friendly ships. Establish a beachhead before it can use those wrecks against the survivors.',
    2,
    'The gate has replayed the war',
    'The beachhead holds. A Serein scout recognizes her own dead double in the wreckage. The gate has replayed this battle before, and this time the Ninth is still alive to change it.',
  ],
  8: [
    'An Oruun prison lies beneath the flooded garrison. The Still Court held people there after the gate failed. The records could tell us what happened to them. Open both spillways before the pumps flood the archive.',
    3,
    'The prison under the flood',
    'The Ninth opens the outer locks. Behind them, Ivo finds a list of people who disappeared at the gate. Someone went to the trouble of crossing out every name.',
  ],
  9: [
    'The rescue team has picked up a heartbeat at Bell Cut. This is where Ivo lost his wife. Reach all three vaults before the tide seals them shut.',
    3,
    'Ana comes back from the vault',
    'Ana survives. She is Ivo’s wife, and the Oruun forced her to maintain the prison controls. She carries memories from two crossings and can trace the gate system that trapped her.',
  ],
  10: [
    'Ana traces the prison controls to the delta air grid. Its last refinery can make oxygen for trapped civilians or thrust for the Ninth. Protect the carriers across the siege so the fleet can choose what to save.',
    2,
    'Air for the people or fuel for the fleet',
    'The carriers cross the delta. A prisoner and a Serein officer share a breathing mask, proving the war has put enemies on the same side of the airlock. Ana’s route continues toward the Choir.',
  ],
  11: [
    'Ana finds an Oruun control line beneath Lantern Grid. It feeds future battle outcomes into the Choir. The Choir uses those outcomes to kill people before they make a choice. Cut the line before it carries out Vale’s old Carthis order again.',
    2,
    'The Choir is receiving orders from tomorrow',
    'The Ninth cuts the line long enough to read it. The Choir has been selecting targets from futures supplied by the gate. Vale’s name is next on its execution list.',
  ],
  12: [
    'The evidence proves that Vale gave the Choir emergency authority at Carthis. She must decide whether to broadcast her testimony or trust it to the Serein. Two Choir censor ships are coming to kill the judges, the accused, and every witness. Hold the tribunal long enough to put the truth on record.',
    2,
    'Vale faces the court',
    'The tribunal hears Vale’s order and removes her command. The crews elect Captain Voss. She asks Vale to stay as an adviser. Then a second Meridian arrives with the same command key, proving the gate has copied more than one battle.',
  ],
  13: [
    'One Meridian is with the Ninth. A second Meridian has arrived from another version of the war. Both ships carry the same command key and fear a trap. Board the duplicate before either captain fires.',
    5,
    'The duplicate ship has tomorrow’s orders',
    'The crews stop the first shot. The duplicate carries an order that names Voss as a future mutineer and schedules Vale’s death. Someone is using the gate to turn predictions into commands.',
  ],
  14: [
    'Six duplicate wrecks carry the Meridian command key. Their memory cores can show who wrote the future orders. The Choir has sent a salvage wing to melt them before the tribunal can hear them. Recover the cores and the flight log.',
    3,
    'Find who is writing the orders',
    'The cores show the same command arriving in every history. The command uses the same recording of Voss in every copy. The signal is coming through the gate, not from a living admiral.',
  ],
  15: [
    'The recovered signal leads to three Serein moons. Oren Voss created a private challenge to tell his daughter from a copy. The same signal is now asking the Ninth to prove it is real. Decode it before the Choir reaches the transmitters.',
    2,
    'Oren’s test proves a voice is stolen',
    'Nera hears the answer only Oren could give. The gate copied his voice while he was alive. His identity is now a key to the system that is directing the Choir.',
  ],
  16: [
    'Oren’s cipher opens the next gate control. The Choir uses it to lock pilots inside their own interceptors. Cross the lunar listening field, cut the signal, and take the cipher before it reaches the Ninth.',
    3,
    'The gate is draining Carthis',
    'The cipher works, but Ana finds the cost. Each reset copies the fleet at the start of the crossing. The wrecks from earlier attempts stay behind. It draws power from the ocean of Carthis. Every attempt to rewrite the war makes the world below the gate less survivable.',
  ],
  17: [
    'The cipher leads to Perigee Yard. The Open Hand, an Oruun faction, keeps replaying the war and discarding histories in which it fails. It has left dead patrols on duty here. Hunt down the ships running those patrols before they carry out another false order.',
    6,
    'The Open Hand keeps the war running',
    'The last command ship falls, and the patrols go quiet. Its records show that the Open Hand is sending future outcomes into the Choir so the current war matches the version it wants.',
  ],
  18: [
    'The Ninth reaches the Open Hand archive beneath the Glass Sea. It contains every version of the war the Open Hand has tested. Get the record before its courier carries the next execution order to the Choir.',
    5,
    'The Open Hand’s victory is a massacre',
    'The archive shows the Open Hand’s preferred victory. It saves Carthis by ordering the extermination of the Serein Clade. The Ninth rejects that future and returns to a Carthis already damaged by the resets.',
  ],
  19: [
    'The Ninth returns to Carthis nine days later. The defenders have lived twenty years. The repeated gate crossings have drained the sea, and the Choir is harvesting the water beneath the last districts. Save the garrison before the city loses its air and power.',
    2,
    'Carthis paid for every reset',
    'The garrison survives. Vale sees the people left behind by her Carthis order and accepts that the Ninth must end the loop instead of finding a clean victory inside it.',
  ],
  20: [
    'The Senate has ordered the last mobile foundry to cut up the Ninth Fleet for debt. A pilot inside the yard has a plan to turn the foundry against the Choir. Take the yard before sunrise so the coalition can build the force it needs for the gate.',
    3,
    'A dead pilot refuses the Choir',
    'The foundry turns. A dead pilot and her living copy refuse the same order to kill each other. The Choir is losing the obedience that made it dangerous.',
  ],
  21: [
    'The foundry reveals the Choir’s next fuel source. A mining dredger is cutting through the seabed toward Bellhaven’s seawall. Each strike answers a trapped signal from below. Stop the pumps, break its escorts, and stop the hull before it reaches the city.',
    3,
    'Vale names the cost of Carthis',
    'The engine stops. Vale finally tells the crew that her sister returned for soldiers Vale had written off, including Ivo. The crew learns why Ivo kept the old order hidden for so long.',
  ],
  22: [
    'The first gate fused a squadron into glass. Divers hear survivors knocking inside the hulls. A Choir demolition wing is coming to erase the evidence. Reach the wrecks before it does.',
    4,
    'The wrecks answer back',
    'The squadron survives in fragments. A keeper confirms that Vale’s sister held the hatch long enough to save the engineer who built the Ninth’s beacon. Vale’s past is no longer only a sealed record.',
  ],
  23: [
    'The Choir offers each Serein blood house one safe world in exchange for the crews that fought beside the Ninth. Its envoy holds prisoners while it demands a vote. Free the dockers, foundry workers, and pilots at Union Quay, then light both quay signals and turn their uprising on the fleet Citadel.',
    2,
    'The Serein choose the living alliance',
    'The houses reject the Choir’s bargain. The dead Combine crews also ask to be counted as people instead of property. The coalition now has allies on both sides of the old war.',
  ],
  24: [
    'The Oruun pilots who rose against the Open Hand bring the third key. The Combine, Serein, and Oruun each provide a key. Ana can destroy the reset circuit and leave the gate open for travel. Share the road and all three species can travel it. Destroy the ring and the Open Hand loses it forever, but eighty worlds lose their fastest route home. The Choir is moving to take the choice away.',
    2,
    'Three keys, one final order',
    'The coalition holds the ring. Ana is ready at the controls. The three fleets wait for your decision.',
  ],
};
export function lastPage(s) {
  if (s.mission !== 24) return entries[s.mission][3];
  const gate = s.choice === 'commons'
    ? 'With all three fleets in agreement, Ana turns three keys together. She burns out the reset circuit. The Combine, Serein, and Oruun now share the gate. A joint fleet leaves to find the colonies that were cut off.'
    : 'The ring dies. The Open Hand loses its machine, but the Ninth must take a thirty-year flight to the nearest colony. Eighty worlds wait under an empty sky.';
  const witness = s.history[12] === 'public'
    ? 'Vale’s Carthis order is public. The dead Combine crews vote to release their children from military debt.'
    : 'The Serein blood houses keep Vale’s testimony. They will decide how it is carried into the new alliance.';
  const signal = s.history[22] === 'graves'
    ? 'The beacon over the wrecks lights up. Vale hears her sister ask for permission to land.'
    : 'Five salvaged hulls answer an approaching signal. It carries Admiral Mina Sen’s seal.';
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
