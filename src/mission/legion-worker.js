import { legionPoses } from './legion-engine.js?v=359fcfbead7b';

// A second core can resolve the next collision grid while this one
// computes bank, suspension, footfalls and the texture for the renderer.
const simulation = new Worker(new URL('./legion-simulation.js?v=7a8e4de33a27', import.meta.url), { type: 'module' });
const pending = [];
let pose, revision;
self.onmessage = ({ data }) => {
  const { buffer, endpoints, ...request } = data;
  revision = request.revision;
  pending.push({ buffer, endpoints });
  simulation.postMessage(request);
  pose ??= legionPoses(data.player, data.factions);
};
simulation.onmessage = ({ data }) => {
  const storage = pending.shift();
  // Keep every command in simulation order. Superseded frames and
  // prefetches after a terminal result need no poses or GPU uploads.
  if (!data || data.revision !== revision) return;
  const result = pose(data, storage);
  const { steering, endpoints } = result.frame;
  self.postMessage(result, [steering.data.buffer, endpoints.buffer]);
};
simulation.onerror = simulation.onmessageerror = (event) => {
  simulation.terminate();
  throw Error(event.message || 'Grand Battle simulation stopped');
};
