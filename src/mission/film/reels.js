import { boards } from './boards.js';

// Editing, subtitles, the master encoder and the live scene all count from
// the same frame. Accumulating seconds moves a cut across frame boundaries.
export const rate = 24;
export const credits = {
  vale: 'Commander Sera Vale', sen: 'Ivo Sen', voss: 'Captain Nera Voss', mina: 'Mina', ana: 'Ana',
  choir: 'The Choir', hand: 'The Open Hand',
};

export function speaker(reel, role) {
  // Vale answers to her own name after the court strips her command.
  return role === 'vale' && (reel === 'e12' || Number(reel.slice(1)) > 12) ? 'Sera Vale' : credits[role];
}

export function reelPlan(s, closing = false) {
  const reel = (closing ? 'e' : 'm') + s.mission;
  const music = s.mission > 6 ? reel : closing ? 7 : s.mission;
  let frame = 0;
  const shots = boards[reel].map(([shot, seconds, role, line, fx]) => {
    const start = frame / rate;
    const frames = Math.round(seconds * rate);
    const text = typeof line === 'function' ? line(s) : line;
    frame += frames;
    return { shot, start, length: frames / rate, lead: 5 / rate, role: typeof role === 'function' ? role(s) : role, text, fx };
  });
  return { reel, music, length: frame / rate, shots };
}

export function subtitles(plan) {
  const time = (value) => new Date(Math.round(value * 1000)).toISOString().slice(11, 23);
  const blocks = plan.shots.filter((cue) => cue.text).map(({ start, length, lead, role, text }) =>
    [time(start + lead) + ' --> ' + time(start + length - 4 / rate), speaker(plan.reel, role), text].join('\n'));
  return 'WEBVTT\n\n' + blocks.join('\n\n') + '\n';
}
