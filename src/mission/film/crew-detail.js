// The suit's service hardware stays compact: a dorsal spine, a low neck
// race and a visible tether boss. The old asset loader made these read as
// rounded life-support luggage; every piece here is a thin exoframe plate.
import { group, parts, ink, steel, iron, silver, brass, signal } from './workshop.js';

const { sin, cos } = Math;

export function finishCrew(stage, root, trunk, role, color, light, head) {
  // Keep this root in the historic place: orrery resolves the EVA lifeline
  // from its child tether rather than guessing at a costume mesh.
  const harness = group(trunk, 0, 0.308, -0.312);
  const back = parts(stage);
  // A shallow dorsal keel gives the frame a hard mechanical centreline while
  // remaining smaller than the shoulders in profile. The staggered blades
  // make a readable silhouette without dangling hoses in the EVA close-up.
  back.loft(ink, [
    [-0.123, 0.074, 0.033, -0.011],
    [-0.047, 0.106, 0.051, -0.019],
    [0.068, 0.095, 0.047, -0.027],
    [0.163, 0.07, 0.03, -0.035],
  ], 5);
  back.loft(iron, [
    [-0.096, 0.045, 0.018, -0.069],
    [0.019, 0.073, 0.027, -0.077],
    [0.134, 0.053, 0.019, -0.084],
  ], 4);
  // A narrow spine reaches forward into the torso and aft through the boss.
  // It makes the line load visibly transfer into the body in the EVA shot,
  // rather than leaving a self-contained backpack floating behind the actor.
  back.block(iron, 0, 0.006, -0.042, 0.052, 0.255, 0.456, 0.006);
  back.block(steel, 0, 0.038, -0.026, 0.014, 0.194, 0.398, 0.002);
  back.block(silver, 0, -0.04, 0.146, 0.008, 0.076, 0.103, 0.001);
  back.block(steel, 0, 0.047, -0.107, 0.08, 0.237, 0.012, 0.003, [0, 0, 0]);
  back.block(signal, 0, 0.054, -0.117, 0.009, 0.161, 0.004, 0.001, [0, 0, 0]);
  for (const side of [-1, 1]) {
    back.block(iron, side * 0.092, 0.04, -0.081, 0.023, 0.278, 0.022, 0.004, [0.06, side * 0.23, side * 0.11]);
    back.block(steel, side * 0.112, 0.081, -0.103, 0.008, 0.204, 0.007, 0.001, [0.06, side * 0.23, side * 0.11]);
    back.block(side < 0 ? light : color, side * 0.12, 0.115, -0.111, 0.006, 0.079, 0.004, 0.001, [0.06, side * 0.23, side * 0.11]);
    back.block(silver, side * 0.071, 0.151, -0.088, 0.013, 0.055, 0.014, 0.002, [0, side * 0.33, 0]);
  }
  // This precise empty transform is the canonical connection for the EVA
  // line. The plated boss is in the same batch so its apparent anchor and
  // world-space line cannot drift apart between shots.
  root.tether = group(harness, 0, -0.03, -0.235);
  back.block(iron, 0, -0.03, -0.235, 0.064, 0.053, 0.026, 0.006);
  back.block(brass, 0, -0.03, -0.253, 0.029, 0.025, 0.008, 0.002);
  back.block(signal, 0, -0.03, -0.259, 0.01, 0.01, 0.004, 0.001);
  back.build(harness);

  // The neck race stops well below the cranial gimbal. A split V lets the
  // faceplate retain the dramatic negative space the new helmet needs.
  const collarRoot = group(trunk, 0, 0.398, 0);
  const collar = parts(stage);
  collar.loft(ink, [
    [-0.037, 0.143, 0.095],
    [0.004, 0.159, 0.104, -0.003],
    [0.052, 0.144, 0.084, -0.009],
    [0.108, 0.094, 0.057, -0.015],
  ], 6);
  collar.block(steel, -0.086, 0.007, 0.092, 0.102, 0.013, 0.013, 0.003, [0, 0, 0.32]);
  collar.block(steel, 0.086, 0.007, 0.092, 0.102, 0.013, 0.013, 0.003, [0, 0, -0.32]);
  collar.block(silver, -0.105, 0.018, 0.105, 0.049, 0.005, 0.004, 0.001, [0, 0, 0.32]);
  collar.block(silver, 0.105, 0.018, 0.105, 0.049, 0.005, 0.004, 0.001, [0, 0, -0.32]);
  collar.block(signal, 0, 0.018, 0.112, 0.024, 0.006, 0.004, 0.001);
  // Exposed rectangular tendons pack the dark void below the faceplate.
  // Their opposing rake gives the neck a real range-of-motion mechanism,
  // rather than a tall cylinder that would collide with the gimbal.
  for (const side of [-1, 1]) {
    collar.rod(ink, [side * 0.058, -0.018, 0.025], [side * 0.112, 0.106, 0.039], 0.009, 0.006, 5);
    collar.rod(steel, [side * 0.058, -0.012, 0.031], [side * 0.108, 0.101, 0.052], 0.004, 0.003, 5);
    collar.rod(iron, [side * 0.113, -0.008, -0.003], [side * 0.139, 0.082, -0.012], 0.008, 0.005, 5);
    collar.block(side < 0 ? light : signal, side * 0.12, 0.066, 0.053, 0.005, 0.058, 0.004, 0.001, [0, 0, side * 0.25]);
  }
  collar.block(iron, 0, 0.048, 0.074, 0.084, 0.09, 0.01, 0.003, [0, 0, 0]);
  collar.block(silver, 0, 0.065, 0.088, 0.012, 0.045, 0.004, 0.001, [0, 0, 0]);
  collar.build(collarRoot);

  const baseAct = root.act;
  const phase = { vale: 0.2, sen: 1.7, voss: 3.4, dock: 4.8 }[role] ?? 0;
  root.act = (t, turn = 0, nod = 0, reach = 0, lean = 0) => {
    baseAct(t, turn, nod, reach, lean);
    const brace = Math.min(1, Math.abs(reach) + Math.abs(turn) * 0.38);
    harness.rotation.z = 0.019 * sin(t * 1.31 + phase) - 0.018 * turn;
    harness.rotation.x = 0.013 * cos(t * 0.89 + phase * 0.43) + 0.011 * lean;
    collarRoot.rotation.set(0.01 * nod, 0.019 * sin(t * 0.61 + phase) + 0.023 * turn, 0.008 * sin(t * 0.8 + phase));
    // A small response keeps the rigid pack connected to the performance,
    // especially when only a shoulder is visible in the archive room.
    harness.position.y = 0.308 + 0.004 * brace;
  };
  return root;
}
