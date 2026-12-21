// Angles in radians. Distances and screen-space shifts use one hull span.
// Focus on the service cab, sensor head, canopy or bridge, never a scene origin.
const shots = [
  // full distance, elevation, yaw, detail distance, elevation, yaw, up, right
  [2.22, 0.247, 0.81, 1.07, 0.19, -0.53, 0.105, 0.01],
  [2.22, 0.215, 0.82, 0.92, 0.18, 0.48, 0.312, -0.014],
  [1.97, 0.56, -0.62, 0.69, 0.71, -0.83, 0.147, 0.016],
  [1.97, 0.247, 0.79, 0.95, 0.21, 1.05, 0.087, -0.016],
  [2.02, 0.247, 0.65, 0.998, 0.234, -0.78, 0.078, -0.032],
  [2.11, 0.119, 0.58, 0.628, 0.078, 0.53, 0.355, 0.006],
  [2.46, 0.34, 0.64, 1.04, 0.23, 0.61, 0.205, 0.104],
  [2.11, 0.119, 0.41, 0.625, 0.07, -0.46, 0.352, 0.012],
  [2, 0.247, 0.79, 0.99, 0.16, -0.93, 0.066, 0.014],
  [1.70, 0.48, 0.77, 0.81, 0.48, 1.06, 0.136, 0.146],
  [2.38, 0.119, 0.64, 1.15, 0.16, 0.67, 0.315, -0.006],
  [1.89, 0.37, -0.99, 0.87, 0.2, -0.94, 0.12, -0.03],
  [2.14, 0.25, 0.58, 0.99, 0.11, -0.4, 0, 0.01],
  [1.90, 0.55, -0.88, 0.87, 0.32, -1.02, 0.08, 0.06],
];

export function lens(kind, side, aspect, detail) {
  const [distance, pitch, yaw, zoom, tilt, bearing, up, across] = shots[kind];
  if (detail) {
    const narrow = Math.min(1, aspect / 0.85);
    const length = zoom / Math.max(0.55, narrow);
    const tower = kind === 6 && side === 1;
    return {
      distance: length,
      pitch: tilt,
      yaw: tower ? -0.68 : bearing,
      vertical: (tower ? 0.18 : up) * (0.64 + 0.36 * narrow),
      lateral: tower ? -0.06 : across,
    };
  }
  const width = [0, 2, 3, 6, 8, 9].includes(kind) ? 1.025 : 1.23;
  const fit = kind === 0 && aspect < 1 ? 2.5 : distance;
  return { distance: fit / Math.min(1, aspect * width), pitch, yaw, vertical: 0, lateral: 0 };
}

// Ease on a geometric zoom curve. A linear push into a helmet accelerates
// as the subject gets closer, which makes the last few frames hard to read.
export function dolly(start, end, t) {
  const u = Math.min(1, Math.max(t, 0));
  const f = u * u * (3 - 2 * u);
  const at = (k) => start[k] + (end[k] - start[k]) * f;
  return {
    distance: start.distance * (end.distance / start.distance) ** f,
    pitch: at('pitch'),
    yaw: at('yaw'),
    vertical: at('vertical'),
    lateral: at('lateral'),
  };
}
