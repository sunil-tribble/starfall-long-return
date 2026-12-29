// The helmet in the source atlas is welded, including the light well.
// Restore its own bilateral plane (the sculpt looks left of the chest),
// then cut the chin along the edge of the vent. Keep both sides of every
// UV seam and interpolate the edge normals before the hinge can move.
import { group, parts, hands, ink, steel, iron, brass, smooth } from './workshop.js';

const T = globalThis.THREE;
const { sin, max, min } = Math;

function hinge(source) {
  const shell = source.clone().rotateY(0.32194);
  const { position, normal, uv } = shell.attributes;
  const points = Array.from(position.array);
  const normals = Array.from(normal.array);
  const texture = Array.from(uv.array);
  const fixed = [], moving = [];
  const d = Array.from({ length: position.count }, (_, i) => {
    const z = position.getZ(i);
    return min(z - 0.068, 0.023 + (z - 0.134) * 0.56 - position.getY(i));
  });
  function edge(a, b) {
    const u = d[a] / (d[a] - d[b]);
    const index = points.length / 3;
    for (const [values, stride] of [[points, 3], [normals, 3], [texture, 2]]) {
      for (let k = 0; k < stride; k++)
        values.push((1 - u) * values[a * stride + k] + u * values[b * stride + k]);
    }
    return index;
  }
  const ids = shell.index.array;
  for (let i = 0; i < ids.length; i += 3) {
    let a = ids[i], b = ids[i + 1], c = ids[i + 2];
    if ((d[a] > 0) === (d[b] > 0) && (d[a] > 0) === (d[c] > 0)) {
      (d[a] > 0 ? moving : fixed).push(a, b, c);
      continue;
    }
    // Rotate to put the lone vertex first without changing winding.
    if ((d[a] > 0) === (d[b] > 0)) [a, b, c] = [c, a, b];
    else if ((d[a] > 0) === (d[c] > 0)) [a, b, c] = [b, c, a];
    const p = edge(a, b), q = edge(a, c);
    (d[a] > 0 ? moving : fixed).push(a, p, q);
    (d[a] > 0 ? fixed : moving).push(p, b, c, p, c, q);
  }
  shell.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  shell.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  shell.setAttribute('uv', new T.Uint16BufferAttribute(texture, 2, true));
  shell.setAttribute('visor', new T.BufferAttribute(new Uint8Array(points.length / 3).fill(1), 1));
  shell.setIndex(fixed);
  const chin = new T.BufferGeometry();
  chin.attributes = { ...shell.attributes };
  chin.setIndex(moving);
  return [shell, chin];
}

// A pair of curved windows. Each row is a height on the bevel and its
// setback from the glass. The cross-section follows the bronze cheek.
function panel(side, rows) {
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= 20; i++) {
    const u = i / 20, x = 0.005 + 0.064 * u;
    const h = 0.005 + 0.005 * sin(Math.PI * u);
    const seat = 0.02 * (1 - smooth(0, 0.16, u) + smooth(0.86, 1, u));
    for (let j = 0; j < rows.length; j++) {
      const [v, offset] = rows[j], n = p.length / 3, m = n - rows.length;
      p.push(side * x, 0.063 + 0.35 * x + h * v, 0.15 - 0.38 * x - 5.37 * x * x + offset - seat);
      uv.push(side * x, h * v);
      if (i && j) ix.push(m - 1, n - 1, n, m - 1, n, m);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.setIndex(side > 0 ? ix : ix.reverse());
  geometry.computeVertexNormals();
  return geometry;
}

function glass(probe, gain) {
  const lens = new T.MeshPhysicalMaterial({
    color: 0x130f0b, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.11,
    envMap: probe, envMapIntensity: 0.52,
  });
  lens.defines.USE_UV = 1;
  lens.onBeforeCompile = (shader) => {
    shader.uniforms.focus = gain;
    shader.uniforms.sight = gain.sight;
    shader.fragmentShader = 'uniform float focus; uniform vec3 sight;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', `
      // An annular aperture, its shaded bore and the glint on the cover.
      // Counter the V of the lens so a horizontal glance stays level.
      float x = abs(vUv.x);
      float side = sign(vUv.x);
      float dx = x - .034 - side*sight.x*.014;
      vec2 p = vec2(dx*1.17,vUv.y+.003*sight.y+.16*dx)/.0099;
      float r = length(p);
      float aa = clamp(fwidth(r)*.56,.038,.38);
      float stop = .43+.18*(1.-focus);
      float iris = smoothstep(stop-aa,stop+aa,r)*(1.-smoothstep(.94-aa,1.06+aa,r));
      float rim = 1.-smoothstep(.034,.082+aa,abs(r-.83));
      float flare = exp(-dot(p-vec2(-.48*side,.34),p-vec2(-.48*side,.34))*18.);
      float row = exp(-abs(vUv.y)*378.)*smoothstep(.005,.016,x)*(1.-smoothstep(.048,.068,x));
      float gate = 1.-smoothstep(.003,.009,abs(vUv.y)+sight.z*.006);
      float bore = smoothstep(stop-aa,stop+aa,r);
      float teeth = .74+.26*cos(24.*atan(p.y,p.x))*(1.-smoothstep(.035,.12,aa));
      vec3 gold = vec3(1.,.29,.026);
      totalEmissiveRadiance = focus * ((gold*(.88*row*bore + .76*iris*teeth + 1.86*rim)*gate)
        + vec3(1.,.91,.66)*(4.85*flare+.08*iris)) * (1.-sight.z);
    `);
  };
  return lens;
}

export function senMask(crown, stage) {
  const [shell, chin] = hinge(crown.geometry);
  crown.geometry = shell;
  const material = crown.material;
  const jaw = group(crown, 0, 0.036, 0.06);
  jaw.name = 'sen / mandible';
  const casting = new T.Mesh(chin, material);
  casting.castShadow = casting.receiveShadow = true;
  casting.position.copy(jaw.position).negate();
  jaw.add(casting);
  const metal = { skin: stage.enamel ?? stage.skin };
  const gasket = parts(metal);
  // Recessed baffles remain visible through the opening even at full throw.
  gasket.loft(ink, [
    [-0.022, 0.038, 0.029, 0.05], [0.003, 0.053, 0.053, 0.056],
    [0.023, 0.055, 0.057, 0.056], [0.041, 0.06, 0.065, 0.052],
  ], 36);
  const reed = parts(metal);
  for (const k of hands) {
    for (let i = 0; i < 5; i++) {
      const y = 0.024 - i * 0.005;
      gasket.hose(i === 0 ? brass : iron, [
        [0, y, 0.116], [k * 0.019, y - 0.007, 0.113],
        [k * 0.034, y - 0.011, 0.1], [k * 0.042, y - 0.016, 0.087],
      ], 0.0015);
    }
    reed.rod(-0xf9922c, [k * 0.003, 0, 0.118], [k * 0.029, -0.007, 0.111], 0.0021, 0.0009);
  }
  const voice = reed.build(crown);
  voice.name = 'sen / resonator';
  const gain = material.userData.opticGain;
  const optic = glass(stage.probe, gain);
  const lids = hands.map((k) => {
    crown.add(new T.Mesh(panel(k, [[-1, 0], [0, 0.001], [1, 0]]), optic));
    gasket.add(panel(k, [[-1.4, -0.016], [-1.15, 0], [-1, 0.001], [-0.9, -0.008]]), steel, 0, 0, 0);
    const brow = parts(metal);
    brow.add(panel(k, [[0.86, -0.007], [0.92, 0.004], [1.06, 0.005]]), brass, 0, 0, 0);
    brow.add(panel(k, [[1.06, 0.005], [1.57, 0.003], [1.76, 0], [2.06, -0.021]]), iron, 0, 0, 0);
    const lid = brow.build(crown);
    lid.name = k < 0 ? 'sen / port shutter' : 'sen / starboard shutter';
    return lid;
  });
  gasket.build(crown);
  // Store the frame's resting pose. Dialogue can be resampled repeatedly
  // at this instant without integrating any previous phoneme or head turn.
  const head = crown.parent;
  let closure = 0, ask = 0, breath = 0, pitch = 0, tension;
  function speak(open = 0, stress = 0, round = 0, frication = 0) {
    const directed = tension !== undefined;
    // Tighten the vent on consonants while the reed spreads across it.
    // Keep the actuator seated on closed stops, even after a held breath.
    const teeth = directed ? frication : 0;
    const drop = directed ? open * (1.15 - 0.42 * teeth - 0.13 * tension) : open;
    head.rotation.x = pitch - 0.017 * stress - (directed ? 0.018 * stress * (1 - tension) : 0);
    jaw.rotation.x = 0.018 + breath + 0.262 * drop + 0.031 * stress;
    jaw.position.z = 0.06 + 0.005 * round - 0.003 * teeth;
    voice.position.y = 0.019 - 0.007 * drop + 0.002 * teeth;
    voice.scale.x = 1 - 0.34 * round + 0.15 * teeth;
    lids.forEach((lid, i) => {
      const side = hands[i], tilt = side * ask;
      if (directed) {
        // Pivot over each iris, not at the bridge of the nose. One
        // shutter follows the other by a fraction of the close.
        const slide = closure + side * 0.38 * closure * (1 - closure);
        const angle = (side * (0.16 * tension - 0.075 * stress) - 0.095 * ask) * (1 - slide);
        const raise = 0.0048 * tilt - 0.0028 * tension + 0.0026 * stress;
        lid.rotation.z = angle;
        lid.position.y = -0.016 * slide + raise * (1 - slide) - side * 0.034 * angle;
      } else {
        lid.position.y = -0.016 * closure + (0.003 * stress + 0.002 * tilt) * (1 - closure);
        lid.rotation.z = (-0.097 * ask - side * 0.042 * stress) * (1 - closure);
      }
    });
  }
  function look(t, cue, action, turn, nod) {
    tension = action.tension;
    const beat = (a, b, c, d) => smooth(a, b, t) - smooth(c, d, t);
    const strain = cue === 'b-pods' ? beat(0.78, 1.13, 1.4, 1.68) + beat(2.41, 2.66, 3.01, 3.24) : 0;
    pitch = head.rotation.x + 0.026 * strain;
    closure = min(1, action.shut + 0.21 * strain);
    ask = action.bias ?? (action.aim * 0.6 + 0.32 * strain);
    breath = 0.009 * sin(1.89 * t) + 0.049 * max(0, -(tension ?? 0));
    gain.value = action.focus;
    gain.sight.value.set(
      T.MathUtils.clamp(action.aim + 0.18 * turn + 0.05 * sin(4.8 * t), -1, 1),
      T.MathUtils.clamp(action.elevation + nod, -1, 1), closure,
    );
    speak();
  }
  return { look, speak };
}
