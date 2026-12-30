import { legionEngine } from './legion-engine.js?v=359fcfbead7b';

let advance;
self.onmessage = ({ data }) => {
  advance ??= legionEngine(data.player, data.factions);
  // The numerical buffers remain here until the rollback window expires.
  self.postMessage(advance(data));
};
