// Bay Six is the campaign's first promise: a machine can be wrong, but a
// person can still look at who is in the firing line and choose differently.
// Every length is an exact 24 fps edit duration.  Keep captions short enough
// to leave 0.4 seconds of clear picture on either side of the spoken line.
const frame = (count) => count / 24;

export const boards = {
  m1: [
    ['b-black', frame(84), 'vale', 'Choir, are there civilians in Bay Six?', 'orbit'],
    ['b-order', frame(103), 'choir', 'Only Serein warships remain. The docks are empty.', 'evidence'],
    ['b-guns', frame(82), 'vale', 'All batteries, fire.', 'salvo'],
    ['b-impact', frame(79), '', '', 'blast'],
    ['b-pods', frame(98), 'sen', 'Hold fire! I see people on the docks.', 'ferries'],
    ['b-serein', frame(103), 'voss', 'This is Captain Voss of the Serein. Stop shooting!', 'crossing'],
    ['b-truth', frame(94), 'sen', 'The Serein are leading our children to the ships.', 'evidence'],
    ['b-verify', frame(106), 'vale', 'Ivo, put your camera on my screen.', 'evidence'],
    ['b-eye', frame(98), 'choir', 'Bay Six is empty. Ready for a second strike.', 'evidence'],
    ['b-decide', frame(101), 'vale', 'Cancel the strike. I can see my people.', 'order'],
    ['b-counter', frame(96), 'sen', 'The other ships are still firing!', 'salvo'],
    ['b-sweep', frame(98), '', '', 'blast'],
    ['b-launch', frame(106), 'voss', 'Meridian took three hits. All six ships can still fly.', 'ferries'],
    ['b-climb', frame(103), 'vale', 'Voss, get them out of there. We’ll cover you.', 'orbit'],
    ['b-handoff', frame(130), 'vale', 'Ninth Fleet, hold Bay Six until all six ships reach orbit.', 'home'],
  ],
};
