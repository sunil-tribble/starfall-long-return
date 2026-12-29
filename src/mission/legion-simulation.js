import { legionEngine } from './legion-engine.js?v=7b6c0534b8fc';

let advance;
self.onmessage = ({ data }) => {
  advance ??= legionEngine(data.player, data.factions);
  // The numerical buffers remain here until the rollback window expires.
  self.postMessage(advance(data));
};
