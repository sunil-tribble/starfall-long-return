import { bayContact, gunnerReverse, senReverse } from './beats.js';
import { seeded, smooth } from './workshop.js';

const T = globalThis.THREE;
const strike = (age, decay) => smooth(-0.055, 0.015, age) * Math.exp(-Math.max(0, age) * decay);

// Light through the bridge roof. Only the steel mullions outside the
// camera frustum are needed. Their shadows pass over the actor and cut
// through the scattering volume in exactly the same world coordinates.
function shutters() {
  const root = new T.Group();
  const material = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide });
  const shape = new T.BoxGeometry();
  for (const [y, width] of [[-0.77, 0.91], [-0.255, 0.022], [0.24, 0.054], [0.312, 0.016], [0.73, 0.5]]) {
    const slat = new T.Mesh(shape, material);
    slat.castShadow = true;
    slat.scale.set(3.5, width, 0.034);
    slat.position.y = y;
    root.add(slat);
  }
  return root;
}

// The bridge is lit by a port window, the Serein bay by the vascular
// arches and the outer ramp by the carrier. A cut can seek directly to
// any phase. Never derive a flash from the preceding rendered frame.
export function bayLight(stage, { hemi, eyeLight, edgeLight }) {
  const { shot, t, q, key, rim, fill, put } = stage;
  const ward = shot === 'b-serein';
  const ramp = shot === 'b-truth' || shot === 'b-eye';
  const sen = shot === 'b-pods' || (shot === 'b-counter' && t < senReverse);
  const cancel = shot === 'b-decide';
  if (!(ramp || ward || sen || cancel || shot === 'b-verify' || shot === 'b-order')) return 0;
  const close = shot === 'b-eye';
  const gunner = cancel && t >= gunnerReverse;
  const focus = ramp ? [0.13, 0.85, -0.42] : [gunner ? 0.93 : 0.03, 0.735, -1.61];
  const burst = ward ? strike(t - 0.43, 3.8) + 0.72 * strike(t - 2.94, 5.2)
    : ramp ? close ? strike(t - 1.2, 4.8)
      : strike(t - 1.45, 4.6) + 0.6 * strike(t - 1.81, 6) + 0.85 * strike(t - 2.17, 4.3)
    : gunner ? strike(t - 3.05, 5.4) + 0.67 * strike(t - 3.57, 4.2) : 0;
  const switchAt = sen ? 1.67 : cancel ? bayContact.cancel : bayContact.verify;
  const live = sen || cancel || shot === 'b-verify';
  const relay = live ? strike(t - switchAt, 3.5) : 0;
  const sweep = sen ? -0.145 + 0.285 * q : 0.105 - 0.19 * q;
  if (!ramp && !ward) {
    const mask = put('bay-mullions', shutters);
    mask.position.set(...focus).addScaledVector(stage.sun, 1.08);
    mask.position.y += sweep;
    mask.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), stage.sun);
    mask.rotateZ(-0.39);
  }
  // Split the glancing key and the edge source across the silhouette.
  // The deck return is deliberately far weaker than either one.
  key.intensity *= ward ? 1.28 : ramp ? 0.78 : 1.54;
  rim.position.set(...focus).add(new T.Vector3(ward ? -1.14 : 1.42, 0.48, -1.32));
  rim.intensity *= ward ? 1.89 : 1.53;
  hemi.intensity *= 0.27;
  fill.intensity *= 0.56;
  eyeLight.intensity *= 0.32;
  edgeLight.color.setHex(ward ? 0xdf3d20 : 0x6cdfff);
  edgeLight.position.set(...focus).add(new T.Vector3(ward ? 0.73 : -0.38, -0.32, 0.36));
  edgeLight.distance = 1.85;
  edgeLight.intensity = (ward ? 0.56 : ramp ? 0.12 : 0.24) + 2.6 * relay + 0.7 * burst;
  if (ward) put('bay-fragments', spall).advance(t);
  if (ward || ramp) {
    const side = ward ? 1 : close ? -1 : 1;
    const glint = put('bay-furnace', () => {
      const node = new T.Group();
      node.halo = stage.lamp(node, 0, 0, 0, true, 1);
      node.halo.material.color.setHex(0xff7d40);
      return node;
    }, focus[0] + side * (0.55 - 0.24 * q), focus[1] + 0.24, focus[2] - 0.44);
    glint.halo.material.opacity = 0.095 + 0.74 * burst;
    glint.halo.scale.setScalar(1.35 + 1.48 * burst);
  }
  return 0.38 + 0.26 * burst + 0.085 * relay;
}

// Hot fragments from the ruptured arch. Each trajectory has a head and a
// tail separated by a half-frame exposure. Cooling is independent of camera
// position, so debris behind the pilot stays dark and occluded.
function spall() {
  const geometry = new T.BufferGeometry();
  const count = 182;
  const pos = new T.BufferAttribute(new Float32Array(6 * count), 3);
  const rgb = new T.BufferAttribute(new Float32Array(6 * count), 3);
  geometry.setAttribute('position', pos);
  geometry.setAttribute('color', rgb);
  const spray = new T.LineSegments(geometry, new T.LineBasicMaterial({
    vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  spray.frustumCulled = false;
  const random = seeded(83625);
  const chips = Array.from({ length: count }, (_, i) => {
    const rear = i % 3;
    return {
      at: (i % 2 ? 0.41 : 2.93) + 0.22 * random() ** 2,
      x: 0.28 + 0.49 * random(), y: 0.98 + 0.54 * random(), z: rear ? -2.26 : -1.26,
      dx: -0.35 - 1.64 * random(), dy: 0.68 - 1.86 * random(), dz: random() * 0.61,
      life: 0.24 + 1.31 * random(), power: (rear ? 1 : 0.62) * (0.34 + random()),
    };
  });
  spray.advance = (t) => {
    let n = 0;
    for (const chip of chips) {
      const age = t - chip.at;
      if (age < 0 || age >= chip.life) continue;
      const heat = chip.power * (1 - age / chip.life);
      const tail = Math.max(0, age - 1 / 48);
      for (const a of [tail, age]) {
        pos.setXYZ(n, chip.x + chip.dx * a, chip.y + chip.dy * a - 1.63 * a * a, chip.z + chip.dz * a);
        const v = a === tail ? heat * 0.12 : heat;
        rgb.setXYZ(n++, v, v * (0.28 + 0.44 * heat), v * 0.21 * heat);
      }
    }
    pos.needsUpdate = rgb.needsUpdate = true;
    geometry.setDrawRange(0, n);
  };
  return spray;
}
