import { delivery } from './delivery.js';

// The radio, the offline printer and the stage all use the same edit.
// Keep URL identity stable for the radio's decoded AudioBuffer cache.
const takes = new Map();
const curves = new Map();
for (const [reel, take] of Object.entries(delivery)) {
  takes.set(reel, [take, take.alternate].filter(Boolean).map(({file, spans, when}) => ({
    url: new URL(file, import.meta.url), spans, when,
  })));
  for (const [shot, pose] of Object.entries(take.poses)) curves.set(shot, pose);
}

// Match the resolved board line so rescue and salvage cannot share a
// recording by mistake. Unknown edits retain subtitles and the full bed.
function performance(plan) {
  return takes.get(plan.reel)?.find(({ when }) => !when ||
    plan.shots.some(cue => cue.shot === when[0] && cue.text === when[1]));
}
export const dialogueURL = (plan) => performance(plan)?.url;
export const speechIntervals = (plan) => performance(plan)?.spans ?? [];

const rest = Object.freeze([0, 0, 0]);
export function articulation(shot, role, seconds) {
  const pose = curves.get(shot);
  if (!pose || pose[0] !== role) return rest;
  // Two samples per film frame, stored as printable 4-bit channels.
  // Sample the shot clock directly so a seek can't leave a mouth open.
  const p = seconds * 48;
  const frame = Math.floor(p);
  const i = 3 * frame;
  const data = pose[1];
  if (i < 0 || i + 5 >= data.length) return rest;
  const f = p - frame;
  const read = (j) => (data.charCodeAt(j) * (1 - f) + data.charCodeAt(j + 3) * f - 65) / 15;
  return [read(i), read(i + 1), read(i + 2)];
}
