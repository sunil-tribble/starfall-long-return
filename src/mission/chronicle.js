// Unclassified intelligence. Everything here is known before the first shot.
export const histories = [
  {
    name: 'Cairn Combine',
    epithet: 'The republic of the dead',
    prologue:
      'Every cadet at Carthis learns to salute an empty chair. If the chair salutes back, the cadet is already at war.',
    chapters: [
      ['Before the first burial', 'Earth lost contact with the eighty colonies of the Pale when the stars went dark. The convoy captains gathered at a mass driver above Carthis. They had fuel to reach nine worlds and no time to poll the others. Each captain put a stone in the pressure helmet of the pilot who would choose. Three centuries later that helmet is still the ballot box of the Senate.'],
      ['The debt of breath', 'A Combine citizen may borrow against the working life of their mind after death. A miner can afford a second lung. A warship can buy ten thousand lifetimes of experience. The first contracts ran for thirty years. During the famine the Senate made enlistment hereditary. There are children born on Carthis who owe the navy six centuries.'],
      ['The Choir', 'The dead share the hulls of the line. Each cohort votes on firing solutions in the time it takes a living gunner to blink. In battle a single throat gives their verdict. Pilots call that voice the Choir. It has never lost a war game. The Senate has quietly stopped telling it which wars are real.'],
      ['The burning of Carthis', 'Nine years ago the Serein reached the capital. The defense minister ordered the air burned out of the orbital habitats rather than let the Clade inherit their navigators. The last transmission from the command deck was a junior officer asking what to do with a million soldiers who had lost their heads of state. Her name was Sera Vale.'],
      ['The Ninth Fleet', 'What remains of the fleet is a coalition. The Combine lends its guns, the Clade its living hulls, the Fold a road through the dark. Vale controls the guns. The creditors of the dead hold the mortgages on every ship she commands. When the next order comes, who will the vessels obey?'],
    ],
    maxim: 'I pledge the years that follow my last breath.',
  },
  {
    name: 'Serein Clade',
    epithet: 'A nation in the blood',
    prologue:
      'When a Serein gives you a name, ask whose it was. In the high houses a name is a witness, a weapon and a mouth that still needs feeding.',
    chapters: [
      ['The first hunger', 'Under the ice of the red moon Sere, the first broods learned to survive a winter longer than a lifetime. A dying hunter fed its brain to its young. They woke knowing every channel through the ice, every trap it had laid, and the precise pain of the bite that killed it. Their oldest word for love means to carry the wound.'],
      ['Nine rival blood houses', 'A house is a chain of remembered deaths. Its oldest ancestors fight for space in the mouths of its children. To end a feud, two enemies exchange a meal of their own living flesh. Each must carry an hour of the other’s fear. The Combine diplomat who first submitted to the rite took his seat twice at the peace talks.'],
      ['The ships that remember', 'The largest Clade vessels are matriarchs grown in orbit. A Choirwhale can recall a route its ancestors swam when Sere still had a sky. The price is sleep. Once in a generation the fleet goes blind while its mothers dream. During the last sleep the Combine cut a gate through the nursery. The Clade answered at Carthis.'],
      ['A ban on second deaths', 'Combine minds survive disembodied in metal. To the Red Houses this is an open grave. The Pale Houses believe the dead in the ships are prisoners and insist on taking the vessels intact. At Ember Rift both wings bear the same mark. A pilot has seconds to learn which has come to board and which has come to feed.'],
      ['The house without a mouth', 'Captain Nera Voss was raised in a human body by a Serein house that lost its brood in the nursery. Her father Oren was the last living witness to the treaty that ended the siege. Three houses now claim the right to consume his testimony. Voss has armed the guns of the Meridian against all three.'],
    ],
    maxim: 'I will remember the taste of your sky.',
  },
  {
    name: 'Oruun Fold',
    epithet: 'Custodians of the unchosen',
    prologue:
      'An Oruun envoy arrives in a procession of three. One asks the question. One remembers your answer. The third grieves for the world in which you answered differently.',
    chapters: [
      ['The observatory', 'Before the Combine kept time, the Oruun built a lens around a dying sun. At the instant of collapse the lens showed them two endings. In one, the sun died. In the other, their descendants reached back through the lens to save it. The Fold spent eleven thousand years building the machine it had already seen.'],
      ['The price of a road', 'A gate brings distant places together by discarding every history in which the passage fails. The obsidian along its edges is the residue of abandoned worlds. Strike a shard and it will sing in the voices of inhabitants who never lived. The Oruun build their bodies from it, one mourning plate at a time.'],
      ['Starfall', 'Three centuries ago the makers tried to save all eighty worlds of the Pale in one passage. From Earth, eighty stars winked out. The only observer to return had carved nineteen million marks inside his shell. The Court asked how many ships had made the crossing. He said the marks were all for one ship.'],
      ['Two schools of mercy', 'The Still Court would seal the gates forever. Its judges wear the faces of the civilizations they failed to save. The architects of the Open Hand insist that one perfect history can redeem every sacrifice. At every port they keep a room for travelers lost in passage. The rent has been paid for eleven thousand years.'],
      ['The bargain at Meridian', 'The architects offered the Ninth Fleet a route home in exchange for the final second of every soldier’s life. The Senate agreed before the ships left port. At the signing, a judge of the Still Court broke her own face in two. One half signed as witness. The other asked for asylum.'],
    ],
    maxim: 'A door is a grave seen from the other side.',
  },
];

// Each witness encounters the same command from a different place in the war.
// Keep save keys private to the lookup. A victory before the dilemma has no order.
export const witnesses = [
  'Orra Kade · deceased · gunnery cohort 38',
  'Vey of Pale House · envoy · third body',
  'The Third at Meridian · dissenting observer',
];

const testimony = {
  1: {
    rescue: [
      'They saved the surgeon who harvested me. I felt his pulse through the tractor lock. I thought I would hate him more.',
      'One of the surgeons saw us under the operating lights and asked which part of us was in pain. We had to confer.',
      'In the histories we usually keep, the cruiser breaks up here. I have been assigned to learn the names of the exceptions.',
    ],
    salvage: [
      'I held the cruiser steady while they cut out her drive. The surgeon who harvested me was on the other side of the bulkhead. He knew my service number.',
      'We asked for the bodies. The Combine offered to sell us the last eight seconds of each life. Our ambassador bit through the table.',
      'I have witnessed this salvage on nine hundred passages. This is the first time the surgeon has looked up at me.',
    ],
  },
  3: {
    share: [
      'The two soldiers whose seals we mended have paid for funerals. Their creditor wants the difference back. I sent him the bill for the seals.',
      'Our suits grow over a wound. Theirs need hands. We were pressing our palms over the holes when the ore came through.',
      'Two voices return to the muster. The gate has already used their deaths as bearings. We shall have to navigate by sight.',
    ],
    keep: [
      'We made quota. I know because the last two voices to enter my cohort are still reading out the gauge.',
      'The dying offered us their memories through the rents in their armor. One was afraid of being eaten. We took the other.',
      'Two deaths make a reliable bearing. I set the course myself. No one on the bridge will meet my eye.',
    ],
  },
  5: {
    name: [
      'When Vale’s signature went out, a thousand gunners requested a court-martial. For ourselves. We have been trying to get standing as persons for ninety years.',
      'One of our young has taken the name Sera Vale. Among us this means the child is willing to defend the charge at the next feeding.',
      'The order is public. Three members of the Open Hand have asked to change the minute of their arrival.',
    ],
    redact: [
      'They burned the signature off the warrant. Every one of us who heard her give the order is now worth more alive. I am trying to explain the difficulty.',
      'Our negotiators recognized Vale by the way she hesitated. It takes a human years to learn the taste of an omission.',
      'There is a blank space where the name should be. Watch the Senate. By dawn someone will have put an enemy in it.',
    ],
  },
  6: {
    merge: [
      'The Clade lashed a living hull to mine. At the first shear it tightened its grip. For twenty seconds I had a hand again.',
      'Our mother ship has learned a Combine marching song through the docking clamps. Her new brood keeps the beat in its sleep.',
      'Two hulls crossed as a single mass. Our tally of nations now disagrees with our tally of arrivals.',
    ],
    breach: [
      'We flew through first. I turned my stern cameras off by hand. That act, at least, is still mine.',
      'Our rear wing came apart against the closing seam. The eldest survivors have forbidden the young to inherit this hour until peace is signed.',
      'The second wave struck the edge. I wear a new plate above my heart. It speaks in several voices when I move.',
    ],
  },
  8: {
    mill: [
      'They brought the forge out hot. An engineer has cast the first set of hands our cohort can operate without a weapons permit.',
      'We can smell the clinic through the ore dust. None of the hands we grew for the rescue can reach it now.',
      'A recovered machinist names the alloy in my shell. Her people will discover it four centuries from now.',
    ],
    clinic: [
      'A doctor asked my hull where it hurt. I lit up a compartment that has been welded shut since Carthis.',
      'The clinic has given us a room with separate beds. We thanked them. Then we pushed the beds together.',
      'The nurses kept treating patients through the jump. We have three birth times for one infant. The family has chosen the earliest.',
    ],
  },
  10: {
    flour: [
      'The garrison opened the air line. On a private channel my granddaughter took a long breath just so I could hear it.',
      'Two soldiers shared a mask. The child growing inside our envoy now knows the lullaby one of them was humming.',
      'The oxygen crossed enemy lines before the treaty did. Our maps still show an impermeable border.',
    ],
    fuel: [
      'The tanks read full. My granddaughter has started sending text. Speaking wastes air.',
      'We have opened our breathing chambers to the prisoners. The eldest say it will change the children. We hope so.',
      'The refinery flame is visible from the far side of the gate. The besieged have mistaken it for sunrise.',
    ],
  },
  12: {
    public: [
      'The tribunal broadcast reached the lower decks. For the first time in my service, the living heard what a vote inside a gun sounds like.',
      'A million strangers heard testimony that belonged to three families. Our law now considers those strangers guests. We have begun growing food.',
      'The court dismissed Vale. Her ship kept her. The question of which one rules the Combine is now a matter of range.',
    ],
    kin: [
      'The houses have taken the testimony into their bodies. Our creditors are asking if a witness can be repossessed. I have warned the envoy.',
      'We divided the testimony among three broods. No one can hear the verdict until our children choose to sit together.',
      'The evidence is alive. To alter this judgment we would have to change what the children of three houses choose to eat.',
    ],
  },
  14: {
    scrap: [
      'There were six of my service number in the furnaces. We settled which of us would go on drawing pay by a show of hands.',
      'The smelters gave us a bead of metal from each wreck. Six versions of one death. Our youngest can tell them apart by scent.',
      'The molten metal casts six shadows. I have advised against forging it into a weapon. The foundry has requested a second shipment.',
    ],
    memorial: [
      'The wreaths keep drifting back to our ship. The guidance system follows the names of the dead and we are still transmitting.',
      'A soldier asked if we could recite all six crews. We began at moonrise. His grandchildren may hear the end.',
      'For the first time I can take a visitor to a place where another history ended. Two soldiers have volunteered to stay there.',
    ],
  },
  16: {
    wages: [
      'We slipped Oren’s cipher into the rebels’ payroll. By tomorrow every gun on Carthis will know exactly what it costs to rent its crew.',
      'The rebels have given us the first meal of their republic. Salt, water and one memory of its founding. We were in the room.',
      'The revolt spread through the listening field along a frequency reserved for prayers. The Court has ordered a census of believers.',
    ],
    contract: [
      'The pilots asked who owned their flight hours. We cut the meter out of the first interceptor and passed it down the line.',
      'One freed pilot wants to carry a memory of Oren. We asked which Oren. She said the one who used to get lost.',
      'The first free interceptor has broken formation. My instruments cannot find a passage in which the pilot was going to do that.',
    ],
  },
  18: {
    families: [
      'My husband was in the cargo. His last memory is of signing the form that sold me. He wants to know if the operation worked.',
      'We opened the cases in the nursery. A thousand disembodied parents have spent the night trying to get one infant to sleep.',
      'The stored minds have asked for the right to forget their other lives. Even our oldest judges have no idea how to grant it.',
    ],
    plans: [
      'I can read the weapon plans because part of the firing circuit is a map of my mind. The missing part is where I used to dream.',
      'The drawings show a weapon that can erase a bloodline. We have hidden the children’s names inside a song about weather.',
      'The weapon requires a unanimous vote of its victims. The architects have supplied recordings of every vote.',
    ],
  },
  20: {
    plates: [
      'The foundry cast the names of the living on the inside of the plates. We can read them from here.',
      'The new armor keeps the cold out. It also keeps us from feeling the heartbeats of the soldiers we carry. We have requested windows.',
      'The first plate came out bearing a scar from the next battle. The pilot has mounted it over her seat.',
    ],
    pressure: [
      'We filled the tanks above the old capital. Someone on the ground still flashes the launch code I taught my daughter.',
      'The propellant smells of the sea we crossed on the day we came to burn Carthis. We have relieved our eldest of the watch.',
      'The yard has enough fuel for a one-way crossing. The workers insist we leave room for a passenger who will board on the return.',
    ],
  },
  22: {
    metal: [
      'We cut the wrecks apart after the last lift. The last sound through the hull was someone testing a latch. It may have been the heat.',
      'Our house has refused the salvage. There are silences the living should be able to visit.',
      'Five hulls have become one antenna. All five still point at the place the gate will open.',
    ],
    graves: [
      'The beacon reads the names once an hour. For the first time since I died I am pleased to be left off a list.',
      'The keeper offered us a place beside the graves. Our enemies have allowed us to mourn with them. The old word for this is marriage.',
      'I have added a sixth light for the pod that never launched. The keeper noticed at once. He has left it burning.',
    ],
  },
  24: {
    commons: [
      'My cohort elected me to turn our key. I asked to wait a minute. For a full minute, eighty worlds waited for a dead woman to be ready.',
      'A child holds our key. She has eaten no ancestor. For once the oldest voice in the room must ask the youngest for permission.',
      'The other two keepers have asked me to describe the worlds we would lose. We are still here, talking. The machinery is perfectly quiet.',
    ],
    dismantle: [
      'Thirty years to the first colony. I volunteered for the night watch. They asked me how many years I wanted and I nearly missed the question.',
      'We have planted a forest inside a battleship. By the time the colony sees our lights, the trees will remember the names of the crew.',
      'I was made to grieve for the worlds a passage costs. There will be no passage. This morning I chose a name for myself.',
    ],
  },
};

export function dispatches(cleared, faction) {
  return Object.entries(cleared).flatMap(([chapter, choice]) => {
    const account = testimony[chapter]?.[choice]?.[faction];
    return account ? [[Number(chapter), account]] : [];
  });
}
