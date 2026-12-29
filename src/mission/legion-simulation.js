import { legionEngine } from './legion-engine.js?v=6e79d6feb4e5';

let advance;
self.onmessage = ({ data }) => {
  advance ??= legionEngine(data.player, data.factions);
  // The numerical buffers remain here until the rollback window expires.
  self.postMessage(advance(data));
};
