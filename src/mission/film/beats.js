// The actors interpolate between eased poses. Contact cues use the inverse
// curve, so a different dialogue take stretches the movement and its sound.
export const pose = (p) => p + 0.52 * (p * p * (3 - 2 * p) - p);
export function screenTime(q, length) {
  let a = 0,
    b = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (a + b) / 2;
    if (pose(mid) < q) a = mid;
    else b = mid;
  }
  return (length * (a + b)) / 2;
}
export const cadence = {
  testimony: 0.9,
  stamp: 4.4,
  bell: 4.4,
  clapper: 0.68,
  beacon: 8.36,
  walk: 0.24,
  cable: 0.437,
  stagger: 0.187,
  // Leave the first half of the shot for Voss, then let all three knocks carry.
  taps: [0.54, 0.723, 0.908],
  press: 0.83,
  strain: 0.884,
  tumble: 0.662,
  badge: 0.29,
  moon: (i) => 1.48 + i * 0.761,
  pass: (i) => 0.523 + 0.112 * i,
};

// The gate is automated. Both fleets are protecting the evacuation.
// Each gunner's clock includes the full flight, even for a glancing hit.
export const salvos = [
  // launch, flight, shooter (2 = gate), target, gun mount, power
  [0.61, 0.57, 2, 0, 0, 0.72],
  [0.81, 0.55, 2, 0, 1, 0.52],
  [1.51, 0.48, 2, 1, 2, 0.77],
  [2.07, 0.46, 0, 2, 0, 0.77],
  [2.22, 0.41, 0, 2, 1, 0.68],
  [2.37, 0.37, 0, 2, 2, 0.61],
  [3.18, 0.61, 1, 2, 2, 0.91],
  [3.48, 0.56, 1, 2, 1, 0.65],
  [4.49, 0.49, 2, 1, 3, 0.8],
  [4.69, 0.52, 2, 0, 4, 0.73],
  [4.91, 0.48, 2, 0, 0, 0.79],
  [5.93, 0.52, 1, 2, 3, 0.96],
  [6.34, 0.39, 0, 2, 2, 0.58],
  [7.86, 0.32, 0, 2, 1, 1.46],
  [7.94, 0.29, 0, 2, 2, 0.85],
  [8.02, 0.27, 0, 2, 3, 0.79],
].map(([start, flight, from, to, mount, power]) => ({ start, hit: start + flight, from, to, mount, power }));

// Seconds from the start of each shot. The arm, switch, explosions and
// sound envelopes all read these marks, including during an offline print.
// Cut out on Sen's warning after the reflected first launch.
export const senReverse = 27 / 24;
export const dockReverse = 63 / 24;
export const minaReverse = 54 / 24;
export const gunnerReverse = 69 / 24;
export const bayContact = { verify: 0.86, connect: 80 / 24, cancel: 23 / 24 };
export const bayLaunches = [0.52, 1.46, 2.45];
export const bayInterceptions = [0.42, 1.41, 2.45, 3.14];
export const carrierHits = [1.58, 2.24, 2.69, 3.2];
