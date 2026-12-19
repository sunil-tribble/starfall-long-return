// Preserve one draw per rigid assembly, including lit strips and beacons.
// Negative hex values denote lights. All fittings share the same alloy finish.
const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const tau = PI * 2;
const coal = 0x202836,
  steel = 0x566575,
  pale = 0xbccbd2,
  amber = 0xe88a30;
const lamp = -0xffb34a;
export function parts() {
  const xyz = [],
    normals = [],
    colors = [],
    light = [],
    uv = [],
    indices = [];
  const tint = new T.Color();
  function part(geo, hex, x, y, z) {
    geo.translate(x, y, z);
    const { position: p, normal: n } = geo.attributes;
    const start = xyz.length / 3;
    tint.setHex(Math.abs(hex)).convertSRGBToLinear();
    for (let i = 0; i < p.count; i++) {
      xyz.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      colors.push(tint.r, tint.g, tint.b);
      light.push(hex < 0 ? 1 : 0);
      uv.push(p.getX(i) * 0.48 + p.getZ(i) * 0.33, p.getY(i) * 0.54 + p.getZ(i) * 0.37);
    }
    for (let i = 0; i < (geo.index?.count ?? p.count); i++) indices.push(start + (geo.index?.getX(i) ?? i));
  }
  const box = (x, y, z, w, h, d, c, roll = 0, yaw = 0) =>
    part(new T.BoxGeometry(w, h, d).rotateZ(roll).rotateY(yaw), c, x, y, z);
  const tube = (x, y, z, r, h, c, top = r, sides = 16) =>
    part(new T.CylinderGeometry(top, r, h, sides), c, x, y, z);
  const hoop = (x, y, z, r, t, c, tilt = PI / 2, arc = tau, a = 0) =>
    part(new T.TorusGeometry(r, t, 6, 48, arc).rotateZ(a).rotateX(tilt), c, x, y, z);
  function rod(from, to, r, c) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...to),
      d = b.sub(a);
    const geo = new T.CylinderGeometry(r, r, d.length(), 6);
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()));
    part(geo, c, ...a.addScaledVector(d, 0.5).toArray());
  }
  function mesh() {
    const shape = new T.BufferGeometry();
    for (const [name, array, k] of [
      ['position', xyz, 3],
      ['normal', normals, 3],
      ['color', colors, 3],
      ['lamp', light, 1],
      ['uv', uv, 2],
    ])
      shape.setAttribute(name, new T.Float32BufferAttribute(array, k));
    shape.setIndex(indices);
    return shape;
  }
  return { part, box, tube, hoop, rod, mesh };
}
export function turntable(b, r) {
  b.tube(0, -0.13, 0, 1.1 * r, 0.51, coal, r, 12);
  b.tube(0, 0.134, 0, 0.93 * r, 0.119, steel, r * 0.83, 12);
  b.tube(0, 0.28, 0, 0.74 * r, 0.18, coal);
  b.hoop(0, 0.22, 0, r * 0.78, 0.033, amber);
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b.box(
      0.872 * r * cos(a),
      0.146,
      0.872 * r * sin(a),
      0.31 * r,
      0.17,
      0.19 * r,
      i % 3 ? steel : pale,
      0,
      -a,
    );
    if (i % 3 === 0) b.box(0.931 * r * cos(a), 0.237, 0.931 * r * sin(a), 0.079, 0.019, 0.116, lamp, 0, -a);
  }
}
