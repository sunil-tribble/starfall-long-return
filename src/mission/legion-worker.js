import { legionEngine } from './legion-engine.js?v=29a06ef38598';

let advance;
self.onmessage = ({ data }) => {
  advance ??= legionEngine(data.player);
  const result = advance(data);
  if (!result) return;
  // The worker needs the original pose for the next tick and rollback.
  // Copy the 3.6 MB pose on this side so the renderer can adopt it directly.
  const { steering } = result.frame;
  steering.data = steering.data.slice();
  self.postMessage(result, [steering.data.buffer]);
};
