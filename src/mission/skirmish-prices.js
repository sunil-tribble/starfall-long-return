// Confluence pays on the relay clock. Quotes are in actual simulation
// seconds and copied into paid jobs, so restored queues keep their receipts.
const price = (minerals, gas, seconds, tier = 1) => ({ minerals, gas, seconds, tier });
export const COST = [
  price(70, 0, 5), // Engineer
  price(70, 0, 4), // Recon
  price(100, 45, 5, 2), // Interceptor
  price(125, 35, 7), // Assault
  price(110, 55, 6, 2), // Siege
  price(75, 0, 4), // Line
  price(210, 45, 12), // Outpost
  price(95, 45, 5, 2), // Strike
  price(165, 85, 8, 3), // Heavy
  price(235, 145, 12, 3), // Battleship
  price(130, 35, 8), // Spire
  price(120, 60, 6, 2), // Escort
  price(95, 35, 5, 2), // Transport
  price(225, 145, 12, 3), // Carrier
];
export const RESEARCH = [null, null, price(125, 105, 8, 2), price(180, 130, 11, 3)];
export const citadelRate = { ore: 10, gas: 2 };
export const relayRate = { ore: 3, gas: 2 };
export const fieldRate = { ore: 3, gas: 1 };
