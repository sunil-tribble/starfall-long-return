// Street construction and the scatter pass must reserve the same footprint.
// Stop after the last lamp, before the west mine's working apron.
export const quay = {
  start: 25,
  end: 48.4,
  width: 3.46,
  sway: 0.09,
  center: (z) => 9.03 + Math.sin(z * 0.43) * quay.sway,
};

export function onQuay(x, z, radius = 0) {
  return (
    z >= quay.start - radius &&
    z <= quay.end + radius &&
    Math.abs(x - quay.center(z)) < quay.width * 0.5 + radius
  );
}
