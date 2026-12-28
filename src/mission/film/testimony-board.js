// Picture-first boards for the Tribunal / duplicate Meridian arc.  Every
// spoken fact changes the player's next job.  The fifth value routes the
// existing effects library while `direct` owns the picture.
const cut = (shot, seconds, role, line, sound) => [shot, seconds, role, line, sound];
const custody = (s) => s.history?.[12] ?? s.choice;
const afterCustody = (s) =>
  custody(s) === 'kin'
    ? 'The Serein hold the record. Nera has command.'
    : 'The fleet heard you. They’ll serve under Nera.';
export const boards = {
  m12: [
    cut('t12-gallery', 3.5, '', '', 'm12a'),
    cut('t12-witness', 4.5, 'voss', 'Commander Vale, did you see the distress signals?', 'm12b'),
    cut('t12-carthis', 5, 'vale', 'Yes. At Carthis, the crews were begging us to stop.', 'm12c'),
    cut('t12-choice', 4.5, 'vale', 'I let the Choir keep firing. I could have stopped it.', 'm12d'),
    cut('t12-broadcast', 4.75, 'voss', 'My father waited nine years to hear you say that.', 'evidence'),
    cut('t12-censor', 5, 'sen', 'Two ships have locked onto the court. Get the judges out.', 'm13a'),
    cut('t12-hold', 4.5, 'vale', 'Keep the court on the air. I’m not done.', 'm13d'),
    cut('t12-hand-off', 3.75, '', '', 'm12d'),
  ],
  e12: [
    cut('t12-verdict', 4, 'vale', 'I gave up my command codes to the court, Ivo.', 'evidence'),
    cut('t12-crew', 4.5, 'sen', afterCustody, 'm12d'),
    cut('t12-far-call', 4.5, 'vale', 'Nera, I’m getting your signal from behind the moon.', 'e12a'),
    cut('t12-here', 4.5, 'voss', 'I am on the bridge. Right above you.', 'e12b'),
    cut('t12-twin', 5, 'sen', 'Two Meridians. Both have the same command key.', 'e12c'),
    cut('t12-guns', 4.5, 'voss', 'I’ll take the fleet. Sera, I need your advice.', 'e12d'),
  ],
  m13: [
    cut('t13-approach', 3.5, '', '', 'm13a'),
    cut('t13-standdown', 4.5, 'vale', 'If we cut our engines, will she stop too?', 'm13a'),
    cut('t13-answer', 4, 'voss', 'I’ve stopped. She’s still coming.', 'm13a'),
    cut('t13-list', 4.75, 'sen', 'She sent over a list of people to execute.', 'm13b'),
    cut('t13-name', 4.25, 'voss', 'There’s my name. Six hours until I supposedly mutiny.', 'm13c'),
    cut('t13-no-fire', 5, 'vale', 'Ask her captain who signed that order.', 'm13d'),
    cut('t13-breach', 4, '', '', 'm13d'),
    cut('t13-dead', 4.75, 'sen', 'Her crew is dead. Her guns are tracking us.', 'm13b'),
    cut('t13-hand-off', 4, 'voss', 'Board her before the computer fires.', 'm13d'),
  ],
  m14: [
    cut('t14-field', 4.5, 'sen', 'The Choir woke the guns on one of the six wrecks.', 'm14a'),
    cut('t14-salvage', 4.5, 'sen', 'Each reset copies our fleet. The old wrecks stay here.', 'm14a'),
    cut('t14-recorder', 4.75, 'vale', 'The Choir is melting the wrecks. We need those memory cores.', 'm14b'),
    cut('t14-voice', 4.5, 'voss', 'That is my voice. It tells them to fire on our crews.', 'm14c'),
    cut('t14-pause', 4.5, 'vale', 'Listen to the pause. Then play the next one.', 'm14d'),
    cut('t14-six', 5, '', '', 'm14c'),
    cut('t14-source', 4.75, 'sen', 'Same pause, down to the millisecond. It’s one recording.', 'm14d'),
    cut('t14-gate', 4.5, 'vale', 'The gate sent the same order to every copy of our fleet.', 'm14a'),
    cut('t14-hand-off', 4, 'voss', 'Get the rest. I hear my father behind that voice.', 'm14b'),
  ],
};

export const runtime = Object.fromEntries(
  Object.entries(boards).map(([id, cuts]) => [id, cuts.reduce((seconds, [, length]) => seconds + length, 0)]),
);
