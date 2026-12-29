import { legionEngine } from './legion-engine.js?v=b531a659a91d';

let advance;
self.onmessage = ({ data }) => {
  advance ??= legionEngine(data.player);
  self.postMessage(advance(data));
};
