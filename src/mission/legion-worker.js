import { legionPoses } from './legion-engine.js?v=6e79d6feb4e5';

// A second core can resolve the next collision grid while this one
// computes bank, suspension, footfalls and the texture for the renderer.
const simulation = new Worker(new URL('./legion-simulation.js?v=4abcffd0076a', import.meta.url), { type: 'module' });
const pending = [];
let pose;
self.onmessage = ({ data }) => {
  const { buffer, endpoints, ...request } = data;
  pending.push({ buffer, endpoints });
  simulation.postMessage(request);
  pose ??= legionPoses(data.player, data.factions);
};
simulation.onmessage = ({ data }) => {
  const storage = pending.shift();
  // A prefetched step can follow a terminal result.
  if (!data) return;
  const result = pose(data, storage);
  const { steering, endpoints } = result.frame;
  self.postMessage(result, [steering.data.buffer, endpoints.buffer]);
};
simulation.onerror = simulation.onmessageerror = (event) => {
  simulation.terminate();
  throw Error(event.message || 'Grand Battle simulation stopped');
};
