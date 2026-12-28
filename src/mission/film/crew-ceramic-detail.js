// Cervical and dorsal load-path machinery for the ceramic foreground cast.
import { group, parts, ink, steel, iron, silver, cream, brass, signal } from './workshop.js';

const { sin, cos, PI } = Math;

function hose(p, c, a, b, side = 0, r = 0.0045) {
  p.hose(
    c,
    [a, [(a[0] + b[0]) * 0.5 + side, (a[1] + b[1]) * 0.5 + 0.026, (a[2] + b[2]) * 0.5 + side * 0.2], b],
    r,
    15,
  );
}

export function finishCeramicCrew(stage, root, trunk, role, color, light, head) {
  const harness = group(trunk, 0, 0.308, -0.312);
  const back = parts(stage);
  // A round dorsal spine is sunk into the thorax, not added as a backpack.
  back.loft(
    ink,
    [
      [-0.149, 0.073, 0.038, -0.01],
      [-0.074, 0.104, 0.054, -0.016],
      [0.047, 0.101, 0.052, -0.024],
      [0.164, 0.07, 0.036, -0.032],
    ],
    18,
  );
  back.dome(cream, 0, 0.04, -0.029, 0.074, 0.126, 0.037);
  back.dome(silver, 0, 0.08, 0.01, 0.045, 0.114, 0.012);
  for (let i = 0; i < 4; i++) {
    const y = -0.093 + i * 0.066;
    back.rim(steel, 0, y, -0.073, 0.059 - i * 0.002, 0.005, [PI / 2, 0, 0], PI * 1.68, 20);
    back.rim(
      i === 2 ? light : iron,
      0,
      y + 0.009,
      -0.043,
      0.042 - i * 0.001,
      0.0028,
      [PI / 2, 0, 0],
      PI * 0.86,
      15,
    );
  }
  back.rod(silver, [-0.045, -0.127, -0.034], [-0.047, 0.139, -0.035], 0.005, 0.0035, 10);
  back.rod(iron, [0.047, -0.13, -0.041], [0.052, 0.14, -0.044], 0.009, 0.006, 11);
  // Fan load-bearing hoses all the way to the shoulder roots.
  for (const side of [-1, 1]) {
    hose(back, ink, [side * 0.052, 0.108, -0.004], [side * 0.248, 0.198, 0.13], side * 0.024, 0.0053);
    hose(back, steel, [side * 0.068, 0.091, 0.006], [side * 0.229, 0.18, 0.137], -side * 0.016, 0.0037);
    hose(
      back,
      side < 0 ? light : color,
      [side * 0.083, 0.057, 0.01],
      [side * 0.214, 0.164, 0.142],
      side * 0.01,
      0.0027,
    );
    back.dome(iron, side * 0.104, 0.036, -0.02, 0.036, 0.049, 0.031);
    back.rim(silver, side * 0.108, 0.037, 0.011, 0.027, 0.004, [PI / 2, 0, side * 0.21], PI * 1.3, 15);
  }
  // Canonical EVA attachment used by the orrery sequence.
  root.tether = group(harness, 0, -0.03, -0.235);
  back.dome(iron, 0, -0.03, -0.235, 0.054, 0.044, 0.031);
  back.rim(brass, 0, -0.03, -0.263, 0.03, 0.005, [PI / 2, 0, 0], PI * 1.82, 18);
  back.rim(signal, 0, -0.03, -0.27, 0.017, 0.0027, [PI / 2, 0, 0], PI * 0.66, 13);
  back.build(harness);

  // Keep the center open from trunk y=.51 to .57 for the gimbal root.
  const collarRoot = group(trunk, 0, 0.397, 0);
  const collar = parts(stage);
  collar.loft(
    ink,
    [
      [-0.055, 0.141, 0.101],
      [-0.009, 0.163, 0.112, -0.003],
      [0.044, 0.151, 0.095, -0.008],
      [0.091, 0.112, 0.07, -0.011],
    ],
    22,
  );
  collar.rim(iron, 0, 0.077, 0, 0.105, 0.011, [PI / 2, 0, 0], PI * 1.72, 28);
  collar.rim(silver, 0, 0.1, 0, 0.087, 0.006, [PI / 2, 0, 0], PI * 1.76, 25);
  collar.rim(light, 0, 0.119, 0.029, 0.07, 0.0034, [PI / 2, 0, 0], PI * 0.92, 19);
  collar.rim(steel, 0, 0.135, -0.003, 0.062, 0.006, [PI / 2, 0, 0], PI * 1.52, 22);
  for (const side of [-1, 1]) {
    collar.dome(cream, side * 0.116, 0.012, 0.02, 0.053, 0.072, 0.047, [0, 0, -side * 0.24]);
    collar.dome(iron, side * 0.078, 0.091, -0.021, 0.038, 0.047, 0.035);
    collar.rod(steel, [side * 0.069, -0.02, 0.014], [side * 0.102, 0.119, 0.015], 0.009, 0.005, 10);
    collar.rod(silver, [side * 0.052, -0.011, 0.029], [side * 0.076, 0.128, 0.034], 0.0045, 0.003, 9);
    hose(collar, ink, [side * 0.132, -0.024, -0.017], [side * 0.101, 0.12, -0.012], -side * 0.012, 0.0035);
    collar.rim(color, side * 0.122, 0.032, 0.059, 0.024, 0.003, [PI / 2, 0, side * 0.22], PI * 0.85, 14);
  }
  // Keep the front of the cervical race open; a solid decorative dome here
  // became a floating toy-like button in the cinematic closeup.
  collar.rim(signal, 0, 0.022, 0.132, 0.031, 0.003, [PI / 2, 0, 0], PI * 0.71, 14);
  collar.build(collarRoot);

  const baseAct = root.act;
  const phase = { vale: 0.2, sen: 1.7, voss: 3.4, dock: 4.8 }[role] ?? 0;
  root.act = (t, turn = 0, nod = 0, reach = 0, lean = 0) => {
    baseAct(t, turn, nod, reach, lean);
    const brace = Math.min(1, Math.abs(reach) + Math.abs(turn) * 0.38);
    harness.rotation.z = 0.019 * sin(t * 1.31 + phase) - 0.018 * turn;
    harness.rotation.x = 0.013 * cos(t * 0.89 + phase * 0.43) + 0.011 * lean;
    collarRoot.rotation.set(
      0.01 * nod,
      0.019 * sin(t * 0.61 + phase) + 0.023 * turn,
      0.008 * sin(t * 0.8 + phase),
    );
    harness.position.y = 0.308 + 0.004 * brace;
  };
  return root;
}
