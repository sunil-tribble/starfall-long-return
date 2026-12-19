// Extra close-range construction for the named crew.  These are real pieces
// of the suit, built from authored geometry rather than a post-process decal.
// It keeps the roles recognizable in silhouette even when a cinematic holds a
// shoulder or reverse angle for several seconds.
import { group, mount, parts, ink, steel, iron, silver, cream, brass, white } from './workshop.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;

export function finishCrew(stage, root, trunk, role, color, light, head, arms) {
  const harness = group(trunk, 0, 0.308, -0.312);
  const back = parts(stage);
  // The back unit is deliberately tall and narrow. Its deep recesses and
  // exposed coolant loops avoid a soft, toy-like outline in a backlit shot.
  back.block(iron, 0, 0.012, 0, 0.162, 0.076, 0.258, 0.027);
  back.block(steel, 0, -0.031, -0.142, 0.119, 0.033, 0.194, 0.013);
  back.block(ink, 0, 0.007, -0.167, 0.093, 0.018, 0.143, 0.006);
  for (let i = -2; i <= 2; i++) {
    back.block(i === 0 ? light : steel, i * 0.021, -0.006, -0.179, 0.009, 0.007, 0.112, 0.002);
    back.block(brass, i * 0.024, 0.046, -0.184, 0.006, 0.014, 0.152, 0.002);
  }
  for (const side of [-1, 1]) {
    back.tube(cream, side * 0.105, 0.033, -0.038, 0.047, 0.24, 0.043);
    back.tube(iron, side * 0.105, 0.033, -0.038, 0.054, 0.012);
    back.tube(color, side * 0.105, 0.113, -0.04, 0.049, 0.011);
    back.hose(
      ink,
      [
        [side * 0.105, 0.12, -0.061],
        [side * 0.165, 0.083, -0.151],
        [side * 0.161, -0.072, -0.202],
        [side * 0.105, -0.122, -0.234],
      ],
      0.012,
    );
    back.hose(
      brass,
      [
        [side * 0.118, 0.16, -0.055],
        [side * 0.182, 0.112, -0.161],
        [side * 0.176, -0.066, -0.216],
        [side * 0.113, -0.151, -0.254],
      ],
      0.005,
    );
  }
  back.build(harness);

  const collarRoot = group(trunk);
  const collar = parts(stage);
  collar.tube(iron, 0, 0.609, 0.001, 0.158, 0.06, 0.163);
  collar.tube(cream, 0, 0.625, 0.002, 0.164, 0.014);
  collar.tube(light, 0, 0.637, -0.01, 0.14, 0.008);
  for (const side of [-1, 1]) {
    collar.block(iron, side * 0.172, 0.47, 0.025, 0.043, 0.15, 0.104, 0.013, [0, 0.24 * side, 0]);
    collar.block(color, side * 0.202, 0.47, 0.032, 0.009, 0.102, 0.071, 0.003, [0, 0.24 * side, 0]);
    collar.hose(
      ink,
      [
        [side * 0.15, 0.58, 0.083],
        [side * 0.19, 0.56, 0.129],
        [side * 0.154, 0.49, 0.173],
        [side * 0.108, 0.43, 0.182],
      ],
      0.007,
    );
  }
  collar.build(collarRoot);

  // A thin side-mounted comms boom breaks the helmet's symmetry. It is very
  // visible in profile, and the role lamp animates like a real transmission.
  const boomRoot = group(head);
  const boom = parts(stage);
  boom.hose(
    silver,
    [
      [-0.158, 0.092, 0.15],
      [-0.223, 0.085, 0.14],
      [-0.267, 0.052, 0.096],
      [-0.236, 0.016, 0.026],
    ],
    0.007,
  );
  boom.dome(light, -0.236, 0.016, 0.02, 0.016, 0.013, 0.013);
  boom.block(iron, -0.178, 0.091, 0.153, 0.04, 0.027, 0.052, 0.009);
  boom.build(boomRoot);

  // The utility saddle adds a deliberately human-scale story detail. The
  // entries vary in color but use the same physical lock and tether system.
  const belt = parts(stage);
  belt.tube(iron, 0, 0.092, 0.012, 0.208, 0.052);
  belt.tube(brass, 0, 0.074, 0.131, 0.111, 0.014);
  belt.block(steel, 0, 0.053, 0.147, 0.082, 0.033, 0.025, 0.008);
  belt.block(light, 0, 0.05, 0.164, 0.045, 0.009, 0.006, 0.002);
  for (const side of [-1, 1]) {
    belt.block(iron, side * 0.218, 0.075, 0.015, 0.055, 0.079, 0.102, 0.014);
    belt.block(color, side * 0.231, 0.071, 0.059, 0.008, 0.045, 0.064, 0.003);
  }
  belt.build(trunk);

  // A small physical emitter light catches water and glass in the final pier
  // scene. It remains inexpensive because there are only four named actors.
  const glow = new T.PointLight(0x6cecff, 0.22, 1.15, 2);
  glow.position.set(0, 0.37, 0.232);
  trunk.add(glow);
  const baseAct = root.act;
  root.act = (t, turn, nod, reach, lean) => {
    baseAct(t, turn, nod, reach, lean);
    harness.rotation.z = 0.024 * sin(t * 1.37 + (role === 'sen' ? 1.7 : 0));
    harness.rotation.x = 0.016 * cos(t * 0.91 + (role === 'voss' ? 0.8 : 0));
    collarRoot.rotation.y = 0.021 * sin(t * 0.63);
    glow.intensity = 0.14 + 0.18 * (0.5 + 0.5 * sin(t * 2.4 + (role === 'vale' ? 0 : 1.6)));
    const speaking = reach * 0.9 + absTurn(turn) * 0.22;
    boomRoot.rotation.y = -0.04 + speaking * 0.13;
  };
  return root;
}

function absTurn(v) {
  return Math.abs(v || 0);
}
