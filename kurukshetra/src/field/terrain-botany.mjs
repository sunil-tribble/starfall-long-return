import { curve } from './terrain-road.mjs';
const T = globalThis.THREE;

// Layered, wind-bent crown. The ridge and the serrated tips get separate
// normals, so even a grazing camera sees more than a crossing of alpha cards.
function crown(noise) {
  const xyz = [],
    rgb = [],
    idx = [],
    uv = [];
  for (let j = 0; j < 18; j++) {
    const a = j * 2.39996,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const reach = 0.83 - 0.032 * j + 0.16 * noise(76, j);
    const rise = 0.55 + j * 0.044 + 0.18 * noise(7, j);
    const curve = 0.89 - 0.034 * j + 0.19 * noise(8, j);
    const width = 0.056 + 0.066 * noise(j, 38);
    const twist = (noise(j, 8) - 0.5) * 0.45;
    const bract = 0.52 + 0.54 * noise(8, j);
    for (let b = 0; b <= 5; b++) {
      const t = b / 5,
        q = 1 - t;
      const w = width * (0.14 + 0.92 * Math.sin(t * 2.78)) * (b % 2 ? 0.77 : 1);
      const r = reach * (0.054 + 0.25 * t + 0.7 * t * t);
      const bend = twist * t * t;
      const lift = rise * t * (1 - curve * t * 0.72);
      const p = xyz.length / 3;
      for (let side = -1; side <= 1; side++) {
        const s = side * w * (b === 5 ? 0 : 1);
        const d = r - (side && b !== 5 ? w * 0.48 : 0);
        xyz.push(
          dx * d - dz * (s + bend) + 0.21 * t * t,
          lift - (side && b !== 5 ? w * 0.33 : 0),
          dz * d + dx * (s + bend),
        );
        const l = bract * (side ? 0.71 : 1.15) * (0.14 + 0.86 * (1 - q * q));
        uv.push(side, t);
        rgb.push(l * (0.4 + t * 0.95), l * (0.74 + 0.29 * t), l * (0.8 - 0.32 * t));
      }
      if (b > 0)
        for (let i = 0; i < 2; i++) {
          idx.push(p - 3 + i, p + i, p - 2 + i);
          if (b < 5) idx.push(p - 2 + i, p + i, p + 1 + i);
        }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

export function groves(
  { scene, patches, route, height, noise, clear, mark, protectedRoad, maps },
  register,
) {
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.87,
    map: maps[4],
  });
  material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      float midrib=abs(vUv.x);
      float leaf=texture2D(map,vUv*vec2(.087,.32)).g;
      float vein=1.-smoothstep(.015,.061,midrib);
      float ribs=.9+.12*cos(vUv.y*77.-midrib*8.);
      diffuseColor.rgb*=clamp(.56+leaf*3.3,.46,1.3)*ribs+.19*vein;
    `,
      )
      .replace(
        '#include <output_fragment>',
        `
      outgoingLight+=diffuseColor.rgb*vec3(.075,.071,.024);
      #include <output_fragment>
    `,
      );
  };
  const plants = patches(scene, crown(noise), material);
  function plant(s, t, w, h, yaw, tint) {
    const x = route.x + route.dx * s + route.dz * t,
      z = route.z + route.dz * s - route.dx * t;
    if (protectedRoad(x, z)) return;
    const tall = h > 0.56 && clear(x, z, w);
    const rise = tall ? h : Math.min(0.39, h);
    mark(x, z, w * 0.87, 0.74);
    plants.add(x, height(x, z) - 0.042, z, w, rise, w * (0.76 + 0.16 * Math.cos(yaw)), yaw, 0, tint);
  }
  for (let i = -8; i < route.length / 3 + 8; i++)
    for (let j = -7; j <= 7; j++) {
      if (j === 0 || noise(i + 20, j) < 0.66) continue;
      const s = i * 3 + noise(i, j) * 2.4,
        t = j * 3.6 + noise(j, i) * 2.4;
      const count = 4 + Math.floor(noise(j - 5, i) * 7);
      const gold = noise(i, j + 100) > 0.67;
      for (let k = 0; k < count; k++) {
        const a = k * 2.4,
          r = 2.1 * noise(i + k, j + 9);
        const w = (1 - 0.22 * r) * (0.27 + 0.61 * noise(j + k + 11, i));
        const h = w * (1.26 + noise(i, j + k) * 1.85);
        const tint = gold ? (k % 3 ? 0x9d764e : 0x897653) : k % 3 ? 0x719064 : 0x548575;
        plant(s + r * Math.cos(a), t + r * Math.sin(a), w, h, a, tint);
      }
    }
  // Outward facing groups frame the equipment apron, leaving four broad
  // paths to it and keeping the foliage off the running lights.
  for (const origin of [0, route.length])
    for (const sign of [-1, 1]) {
      for (const a of [-4.8, -2.4, 3.9, 7.2]) {
        for (let k = 0; k < 7; k++) {
          const r = 0.29 + k * 0.19,
            theta = k * 2.4 + sign + a;
          const s = origin + a + r * Math.cos(theta),
            t = (5.83 + r * Math.sin(theta)) * sign;
          const w = 0.71 - r * 0.29;
          plant(s, t, w, w * 1.13, theta, k % 4 ? 0x689472 : 0xbc8c52);
        }
      }
    }
  // Ribbons of ferns collect along the windward side of each span.
  // Leave irregular empty stretches between the pockets of new growth.
  for (let i = 0; i < route.length / 5; i++)
    for (const side of [-1, 1]) {
      const s = 6 + i * 5 + noise(i + 97, side) * 1.8;
      if (noise(i, side + 83) < 0.19) continue;
      const t = curve(s) + (4.35 + 1.04 * noise(i, side + 132)) * side;
      const tint = noise(i + 47, side) > 0.68 ? 0x97713d : 0x76916c;
      for (let k = 0; k < 13; k++) {
        const a = k * 2.4,
          r = 0.14 + noise(i + k, side + 58) * 2.2;
        const w = (0.64 - r * 0.17) * (0.72 + 0.36 * noise(i, side + k * 3));
        plant(s + r * Math.cos(a), t + 0.49 * r * Math.sin(a), w, w * 1.18, a, k % 3 ? tint : 0x507962);
      }
    }
  plants.finish(register);
}

// The outer leaves fan almost horizontally over the mud. Inner blades
// stand upright, with narrow seed spikes extending above the green tips.
export function sedge() {
  const xyz = [],
    rgb = [],
    indices = [];
  const { cos, sin } = Math;
  for (let j = 0; j < 15; j++) {
    const seed = j >= 13,
      angle = j * 2.39996;
    const dx = cos(angle),
      dz = sin(angle);
    const rise = 0.41 + 0.037 * j + 0.12 * sin(j * 5.33);
    const width = seed ? 0.014 : 0.067 + 0.028 * cos(j * 4.57);
    const reach = 0.87 - j * 0.047 + 0.1 * sin(j * 2.74);
    // Upright inner shoots have almost no curvature. Keep the extra
    // segment for arching outer leaves and the seed heads above them.
    const sections = seed ? [0, 0.46, 0.78, 0.81, 0.97, 1] : j >= 8 ? [0, 0.56, 1] : [0, 0.39, 0.73, 1];
    for (const t of sections) {
      const r = reach * (0.08 + 0.3 * t + 0.62 * t * t);
      const y = rise * t + (seed ? 0.08 * t : 0.27 * reach * sin(Math.PI * t));
      const ear = seed && t > 0.8;
      const w = ear ? 0.034 : width * (seed ? 1 : 1 - t * t);
      const twist = sin(2.61 * j) * 0.34 * t;
      const a = angle + twist;
      const p = xyz.length / 3;
      for (const side of t === 1 ? [0] : [-1, 1]) {
        xyz.push(dx * r - sin(a) * w * side, y + side * w * twist, dz * r + cos(a) * w * side);
        const l = (0.13 + 0.99 * t) * (0.84 + 0.22 * sin(j * 7.2) + 0.13 * side);
        if (ear) rgb.push(2.38 * l, 1.37 * l, 0.86 * l);
        else rgb.push((0.49 + 0.71 * t) * l, l, (1 - 0.39 * t) * l);
      }
      if (t > 0) {
        indices.push(p - 2, p - 1, p);
        if (t < 1) indices.push(p - 1, p + 1, p);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// Wind is in world space, independent of each plant's random yaw. Resolve
// it onto the two horizontal instance axes so the root and traffic shear
// remain fixed, including when the plant is nearly flattened by a hull.
export function marshWind(clock, mission, register) {
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return register;
  const wind = {
    value:
      mission === 21
        ? new T.Vector2(0.23, 0.11)
        : mission === 8
          ? new T.Vector2(-0.16, 0.068)
          : new T.Vector2(0.105, 0.038),
  };
  function sway(shader) {
    shader.uniforms.season = clock;
    shader.uniforms.breeze = wind;
    shader.vertexShader =
      'uniform float season; uniform vec2 breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vec2 root=instanceMatrix[3].xz;
        float phase=dot(root,vec2(1.71,.87))-season*2.67;
        float gust=.33+.53*sin(phase)+.25*sin(phase*.43-season*2.14+root.y*.27);
        vec2 axis=normalize(instanceMatrix[0].xz);
        vec2 lean=vec2(dot(axis,breeze),dot(vec2(-axis.y,axis.x),breeze));
        float tip=max(0.,position.y);
        transformed.xz+=lean*tip*tip*gust;
        `,
      );
  }
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  depth.onBeforeCompile = sway;
  return (mesh) => {
    mesh.material.onBeforeCompile = sway;
    mesh.customDepthMaterial = depth;
    register(mesh);
  };
}
