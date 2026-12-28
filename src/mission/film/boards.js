import { boards as bay } from './bay-board.js';
import { boards as flightline } from './flightline-board.js';
import { boards as breach } from './breach-board.js';
import { boards as underice } from './underice-board.js';
import { boards as testimony } from './testimony-board.js';
import { boards as reckoning } from './reckoning-board.js';
import { boards as descent } from './descent-board.js';
import { boards as homeworlds } from './homeworlds-board.js';

export const boards = {
  ...bay,
  ...flightline,
  ...breach,
  ...underice,
  ...testimony,
  ...reckoning,
  ...descent,
  ...homeworlds,
};
