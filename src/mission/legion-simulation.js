import { legionEngine } from './legion-engine.js?v=f20551803454';

let advance;
self.onmessage = ({ data }) => {
  advance ??= legionEngine(data.player, data.factions);
  // The numerical buffers remain here until the rollback window expires.
  self.postMessage(advance(data));
};
