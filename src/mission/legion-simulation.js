import { legionEngine } from './legion-engine.js?v=1ca7a9a1fd6b';

let advance;
self.onmessage = ({ data }) => {
  advance ??= legionEngine(data.player, data.factions);
  // The numerical buffers remain here until the rollback window expires.
  self.postMessage(advance(data));
};
