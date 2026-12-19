import { crew } from './crew.js';
import { sagaLines } from './saga-lines.js';
// One identifier per take. Cutscenes, command radio and captions share this script.
export const cast = {
  vale: 'Sera Vale',
  sen: 'Ivo Sen',
  voss: 'Nera Voss',
};
export const lines = {
  ...sagaLines,
  ...crew,
  count: ['vale', 'Dockmaster, I count six ferries. You said there were five.'],
  found: [
    'sen',
    'We found another hundred people under the east pier. I put them on my boat. Give me twenty minutes.',
  ],
  yours: ['vale', 'You’ve got them. Commander, keep that blue light on. It’s the only way they’ll find us.'],
  call: [
    'sen',
    'Hear those three notes? That’s the whistle for the last boat home. We used to play it every night.',
  ],
  stranger: [
    'voss',
    'This is Captain Nera Voss, Vespra coast service. Why are you playing my father’s song?',
  ],
  trap: ['vale', 'Your ships spent all night trying to sink us. Give me a reason to keep listening.'],
  reply: ['voss', 'Turn on both receivers. Listen to what your beacon tells a ship with a red hull.'],
  refusal: [
    'sen',
    'I ran her number through our beacon. It said the ship was empty. I could hear people knocking.',
  ],
  signature: [
    'vale',
    'I know that filter. It was meant to keep decoys out. That’s my signature at the bottom.',
  ],
  berth: [
    'voss',
    'My old man painted his boat blue once, to get a better berth. Shall I tell them to try that?',
  ],
  fuel: ['vale', 'Tell them to hold on. We’re coming down to the salt pans. We can make fuel there.'],
  list: [
    'voss',
    'Three carriers on the causeway. Everyone inside is officially dead. I’ll read you their names.',
  ],
  time: ['vale', 'Captain, we have a minute before those carriers move. I need the route.'],
  first: ['voss', 'First name. Oren Voss. He taught half that harbor to sing.'],
  route: ['vale', 'Ivo, put her through to every pilot. Captain, read as we go.'],
  silence: [
    'sen',
    'Three towers are cutting us off. We’ve got one shot at sending the passenger rolls upstairs.',
  ],
  price: ['voss', 'Send the filter order with them. Both pages. I want the name at the bottom.'],
  admission: [
    'vale',
    'I signed it the morning my sister died. I wanted those decoys gone so badly, I never tested it on a ferry.',
  ],
  truth: ['sen', 'Sera, my wife was on that pier. I’d like you to leave the microphone on.'],
  red: ['voss', 'Every red light down there is a gun running on automatic. My last crew just walked out.'],
  switch: [
    'sen',
    'The station still has power. Two shield relays, then the control tower. Break all three and the gate falls open.',
  ],
  window: ['vale', 'How long before the storm takes the ring?'],
  tide: ['sen', 'Twelve minutes. Maybe less. Then even a good pilot couldn’t take a kite through.'],
  last: ['vale', 'All pilots, light your decks. Let them see how many of us there are.'],
  // Closing transmissions depend on the rescue, testimony and final flight order.
  open: [
    'sen',
    'Gate’s open. I’ve got six blue hulls clear. And a line of red lights all the way down to the sea.',
  ],
  together: [
    'voss',
    'There goes the first pair. One red, one blue. Look at that. They’ve tied their boats together.',
  ],
  separate: [
    'voss',
    'The blue ships got through first. We made it on the last turn. We left a lot of cargo on the beach.',
  ],
  named: [
    'vale',
    'There’ll be a hearing when we land. I’ve asked them to play the whole recording. Starting with the knocking.',
  ],
  hidden: [
    'vale',
    'They’ve asked who signed the order. I was hoping for one more night. I’m going to tell them now.',
  ],
  child: [
    'sen',
    'That little girl from the pier is back on the bridge. She wants to know which light is home. This time I told her, both.',
  ],
  // Radio dispatches and decision prompts.
  guard: ['vale', 'Queue a Guard below. Select your army, choose Move, then click the road.'],
  north: [
    'sen',
    'The north road leads straight to the landing pads. Cover it with a squad or build a Spire.',
  ],
  deposits: [
    'vale',
    'Fresh deposits east of the beacon. Send a Forager to build an outpost. It can train a second army.',
  ],
  tug: [
    'sen',
    'The hospital ferry lost both engines. I can strip our last tug for parts, or I can go get them. Your call.',
  ],
  pier: ['sen', 'A kid on the upper deck wants to know which light is home. I told her it’s the blue one.'],
  split: ['vale', 'They’ve split their column. I see lights on both roads.'],
  half: ['sen', 'Half the city is in orbit. The other half can hear the fighting from here.'],
  auriga: ['vale', 'Auriga is clear of the storm. Research tier three at the Citadel to bring her down.'],
  bus: ['sen', 'Last bus just rolled in. I’m going to need those lights a little longer.'],
  whole: ['vale', 'They’ve committed the whole fleet. Keep that beacon lit.'],
  receivers: [
    'vale',
    'Take troops into each relay circle. Clear the enemy and hold for thirty seconds. One at a time is fine.',
  ],
  doctors: [
    'sen',
    'The surgeons we pulled off that ferry are here. They’ve turned half my galley into a ward.',
  ],
  unanswered: ['sen', 'Got a call from the hospital boat again. I let it ring.'],
  recordings: [
    'voss',
    'I’ve sent the same distress call for eleven hours. I thought you were listening and choosing to leave.',
  ],
  belong: ['sen', 'Your father worked Pier Four? He used to tap that tune on a length of copper pipe.'],
  ice: ['vale', 'Once a receiver locks, move on. The ice will hold the aerial in place.'],
  drill: [
    'sen',
    'Pick a Forager. Build an outpost inside the gold ring to the east. Send workers out there for minerals and gas.',
  ],
  share: [
    'voss',
    'My people can send you two Guards. They’ll need the spare ore to seal their suits. Will you share it?',
  ],
  skiff: ['sen', 'I used to pay my crew by the trip. I’ve never seen anyone unload a boat so fast.'],
  bank: ['vale', 'Check the reserves. Every ship you order comes out of the same pile we need for launch.'],
  gas: [
    'sen',
    'There’s gas just northwest of the refinery site. Select workers and send them to the green vent.',
  ],
  carriers: [
    'vale',
    'The carriers drive themselves. Move ahead of them, clear the bends and leave a guard at home.',
  ],
  father: ['voss', 'Oren, this is your daughter. If you can hear me, give me three knocks.'],
  heard: ['sen', 'I heard him. Quiet, everybody. There it is again.'],
  cargo: ['voss', 'They’re writing the names on the windows. So you can read them from the air.'],
  jammers: ['vale', 'Destroy the three marked jammers. You can strike them in any order.'],
  paper: ['sen', 'The order has your signature, Sera. Do I put it on the public channel with the names?'],
  record: ['voss', 'My crew heard you take responsibility. Two of our Raiders are on their way to you.'],
  cut: ['sen', 'I cut the second page. They’ve released our supply hold. That bought us a little time.'],
  seats: [
    'voss',
    'I can hear ships calling out empty seats. I don’t think they know we’re still on the channel.',
  ],
  relays: [
    'vale',
    'Destroy both shield relays before you go for the red Citadel. The O key will show you the targets.',
  ],
  paired: [
    'voss',
    'We can lash the ferries together and pull the slow ones through. Or send the blue ships first and give you our last Bastion.',
  ],
  flare: [
    'sen',
    'I can see children on the observation deck. They’ve got little torches. They’re answering the runway lights.',
  ],
  day: ['vale', 'The sun just came up over the ring. I was starting to think we’d seen the last one.'],
  late: ['voss', 'The gate is drifting. Put everything you have into that last run.'],
};
