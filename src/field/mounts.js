// The merged hull has no scene nodes. Snap to its actual forward surface
// once at load, keeping the same local anchor when detail tiers change.
export function mountTools(rig) {
  const { kind, span } = rig.unit;
  if (kind === 12) return;
  const { position, joint } = rig.parts[0].geo.attributes;
  function socket(offset) {
    let best = Infinity, index = 0;
    for (let i = 0; i < position.count; i++) {
      const tag = joint.getW(i);
      const dx = position.getX(i) / span - offset;
      const dy = position.getY(i) / rig.high - (kind ? 0.6 : 0.5);
      const dz = position.getZ(i) / span - 0.55;
      // Prefer the animated bore over adjacent armor. Keep energy emitters
      // clear of swinging feet, propellers and tendrils.
      const bias = tag === 12 ? -0.11 : (tag > 0 && tag < 10) ? 0.09 : 0;
      const score = dz * dz + (kind ? 0.31 * dx * dx + 0.4 * dy * dy + bias : dx * dx + dy * dy);
      if (score < best) {
        best = score;
        index = i;
      }
    }
    // Match the linear bore stroke in moveVertex.
    if (joint.getW(index) === 12) rig.stroke = 0.042 * span;
    return new globalThis.THREE.Vector3().fromBufferAttribute(position, index);
  }
  if (kind === 0) rig.tools = [socket(-0.09), socket(0.09)];
  else rig.emitters = [socket(0)];
}
