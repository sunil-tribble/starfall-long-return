import * as delta from './dovetail.js';
import * as ring from './echoes.js';
import * as coast from './homecoming.js';

const acts = [delta, ring, coast];
export const actFor = (m) => acts[Math.floor((m - 7) / 6)];
export const operation = (m) => actFor(m)?.missions[m];
