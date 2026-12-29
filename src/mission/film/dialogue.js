import { boards } from './boards.js';
import { delivery } from './delivery.js';

// Both the radio and the offline printer key decoded buffers by URL identity.
// Branches can change two lines independently, including who speaks them.
const takes = new Map();
const curves = new Map();
const lines = new Map(Object.values(boards).flatMap(cuts => cuts
  .filter(([, , , line]) => typeof line === 'function')
  .map(([shot, , , line]) => [shot, line])));
for (const [reel, take] of Object.entries(delivery)) {
  const versions = [take, ...(take.alternates ?? [])];
  takes.set(reel, versions.map(({file, spans, when}) => ({
    url: new URL(file, import.meta.url), spans, when: Object.entries(when ?? {}),
  })));
  for (const [shot, pose] of Object.entries(take.poses)) {
    const branches = new Map();
    for (const v of versions) {
      if (v.when?.[shot]) branches.set(v.when[shot], v.poses[shot] ?? pose);
    }
    curves.set(shot, { pose, branches });
  }
}

function performance(plan) {
  return takes.get(plan.reel)?.find(({ when }) => when.every(([shot, text]) =>
    plan.shots.some(cue => cue.shot === shot && cue.text === text)));
}
export const dialogueURL = (plan) => performance(plan)?.url;
export const speechIntervals = (plan) => performance(plan)?.spans ?? [];

const rest = Object.freeze([0, 0, 0, 0]);
export function articulation(shot, role, seconds, campaign) {
  const track = curves.get(shot);
  if (!track) return rest;
  const pose = campaign && track.branches.size
    ? track.branches.get(lines.get(shot)(campaign)) : track.pose;
  if (!pose || pose[0] !== role) return rest;
  // Two samples per film frame. Read jaw, emphasis, rounding and frication
  // on the shot clock so a seek can't leave a mouth open.
  const p = seconds * 48;
  const frame = Math.floor(p);
  const i = 4 * frame;
  const data = pose[1];
  if (i < 0 || i + 7 >= data.length) return rest;
  const f = p - frame;
  const read = (j) => (data.charCodeAt(j) * (1 - f) + data.charCodeAt(j + 4) * f - 65) / 15;
  return [read(i), read(i + 1), read(i + 2), read(i + 3)];
}
