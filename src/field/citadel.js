// A drive is an authored part of a building, not the color of its owner.
// Color and depth consume the same replay clock and pivot coordinates.
export const drives = [
  'rest',
  'spin',
  'reverse',
  'fan',
  'float',
  'pulse',
  'breathe',
  'flapL',
  'flapR',
  'tendril',
];

export function mechanism(mesh) {
  for (let node = mesh; node; node = node.parent) {
    if (!node.userData.drive) continue;
    const motion = node.userData.drive;
    return {
      motion,
      pivot: motion === 'fan' ? node.getWorldPosition(new globalThis.THREE.Vector3()) : [0, 0, 0],
    };
  }
  return { motion: 'rest' };
}

export function siteSegment(mesh) {
  for (let part = mesh; part; part = part.parent) {
    if (part.name.startsWith('Muzzle_')) return 2;
    if (part.name.startsWith('Pivot_')) return 1;
  }
  return 0;
}

export const siteRotation = `
  float phase = mod(clockTick, 1920.) * .06544984695;
  float circuit = joint.w;
  float angle = phase*(circuit==1. ? .25 : circuit==2. ? -.15 : circuit==3. ? -1.5 : 0.);
  float beat = (circuit==7. ? 1. : circuit==8. ? -1. : 0.)*.22*sin(phase*2.);
  mat2 flap = mat2(cos(beat),sin(beat),-sin(beat),cos(beat));
  mat2 spin = mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
`;
export const siteVertex = `
  transformed.xz = spin*(transformed.xz-joint.xz)+joint.xz;
  transformed.xy = flap*transformed.xy;
  if (circuit==9.) transformed.x += .045*unitSpan*sin(phase*2.+transformed.z*8.)*smoothstep(.07,.45,-transformed.z/unitSpan);
  if (circuit==4.) transformed.y += unitSpan*.0175*(1.-cos(phase));
  if (circuit==6.) transformed *= 1.+.038*sin(phase);
`;

export function citadelSources(unit, side, anchor) {
  const core = anchor('Core');
  const vents = [];
  let socket;
  while ((socket = anchor('Exhaust' + vents.length))) vents.push(socket);
  return { core, point: core.clone(), vents, faction: unit.faction, side };
}

const tau = Math.PI * 2;
export function emitCitadel({ hot, smoke }, hull, span, { core, point, vents, faction, side }, tick) {
  const phase = ((tick % 1920) * Math.PI) / 48;
  const pulse = 0.5 - 0.5 * Math.cos(phase);
  const energy = side ? 0xff4521 : 0x28cfff;
  const color = [0xff8023, 0xff4216, 0xffbf65][faction];
  point.copy(core).applyMatrix4(hull);
  hot.write(point.x, point.y, point.z, span * 0.35, span * 0.32, color, 0.28 + 0.48 * pulse);
  if (faction === 2) {
    // Suspended motes trace the orbital plane through the central aperture.
    for (let i = 0; i < 11; i++) {
      const a = (i * tau) / 11 + phase * 0.25;
      const r = span * (0.174 + 0.031 * pulse);
      const d = span * (0.022 + 0.018 * Math.sin(a * 3) ** 2);
      hot.write(
        point.x + r * Math.cos(a),
        point.y + r * Math.sin(a) * 0.74,
        point.z + r * Math.sin(a) * 0.67,
        d,
        d,
        i % 3 ? energy : color,
        0.83,
      );
    }
  }
  if (faction === 1) {
    // Spores drift off the breathing sac. Evaluate directly on a replay seek.
    for (let i = 0; i < 14; ++i) {
      const t = ((phase / tau) * 0.5 + i / 14) % 1;
      const a = i * 2.4 + t;
      const r = span * (0.09 + 0.2 * t);
      hot.write(
        point.x + r * Math.cos(a),
        point.y + span * 0.39 * t,
        point.z + r * Math.sin(a),
        span * 0.035,
        span * 0.04,
        i % 4 ? color : energy,
        0.7 * Math.sin(Math.PI * t),
      );
    }
  }
  for (const [i, vent] of vents.entries()) {
    point.copy(vent).applyMatrix4(hull);
    hot.write(point.x, point.y, point.z, span * 0.13, span * 0.12, color, 0.21 + 0.23 * pulse);
    for (let j = 0; j < 4; ++j) {
      const t = (phase / tau + i * 0.25 + j * 0.25) % 1;
      const width = span * (0.054 + 0.119 * t);
      const drift = t * t * span * 0.083;
      smoke.write(
        point.x + drift,
        point.y + t * span * 0.242,
        point.z - 0.69 * drift,
        width,
        width * 1.24,
        0xabb7c4,
        Math.sin(t * Math.PI) * (0.08 + 0.18 * (1 - t)),
        1,
        i * 4 + j,
        t,
        i + j + t * 1.2,
      );
    }
  }
}
