import { legionEngine } from './legion-engine.js?v=590a59e338bd';

let advance;
self.onmessage = ({ data }) => {
  advance ??= legionEngine(data.player);
  const result = advance(data);
  if (!result) return;
  // The original is still needed for command rollback. Refill an expired
  // viewer buffer so a dense march doesn't allocate megabytes every tick.
  const { steering } = result.frame;
  const source = steering.data;
  if (data.buffer?.byteLength >= source.byteLength) {
    steering.data = new Float64Array(data.buffer, 0, source.length);
    steering.data.set(source);
  } else steering.data = source.slice();
  self.postMessage(result, [steering.data.buffer]);
};
