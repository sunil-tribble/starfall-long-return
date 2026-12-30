import * as delta from './dovetail.mjs';
import * as ring from './echoes.mjs';
import * as coast from './homecoming.mjs';

const acts = [delta, ring, coast];
export const actFor = (m) => acts[Math.floor((m - 7) / 6)];
export const operation = (m) => actFor(m)?.missions[m];
