const { sin, PI, sqrt } = Math;
export const tau = PI * 2,
  turn = PI * (3 - sqrt(5));
export const gold = [1, 0.68, 0.164],
  pearl = [1, 0.918, 0.719],
  blue = [0.073, 0.476, 1],
  sky = [0.13, 0.811, 1];
export const ember = [1, 0.174, 0.025],
  red = [1, 0.034, 0.097],
  rose = [1, 0.315, 0.424];
export const amethyst = [0.576, 0.19, 1],
  indigo = [0.172, 0.154, 0.513],
  lunar = [0.463, 0.822, 1];
export const soil = [0.493, 0.324, 0.192],
  ash = [0.218, 0.142, 0.108],
  iron = [0.172, 0.12, 0.109];
export const clamp = (x) => Math.max(0, Math.min(1, x));
export const mix = (a, b, f) => a + (b - a) * f;
export function smooth(lo, hi, x) {
  const t = clamp((x - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
}
export function random(i) {
  const x = sin(31.279 * i + 1.171) * 47132.55;
  return x - Math.floor(x);
}
// The vanguard resolves from its summoning wave into a ground gallop.
export function chargePath(q) {
  return 0.67 * (1 - (1 - q) ** 9) + 0.33 * q;
}
