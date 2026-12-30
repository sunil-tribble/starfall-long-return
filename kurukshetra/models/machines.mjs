import { forge, weather } from './machines-forge.mjs';
import { worker } from './machines-workers.mjs';
import { watch } from './machines-watch.mjs';
import { ratha } from './machines-ratha.mjs';

export function build(id,detail=2) {
  const f=forge(id,detail);
  switch(id.slice(1)) {
    case '01': worker(f); break;
    case '06': watch(f); break;
    case '10': ratha(f); break;
    default: throw new RangeError('Unknown machine '+id);
  }
  f.root.userData.animate(0);
  if(f.hi) weather(f.root);
  return f.root;
}
