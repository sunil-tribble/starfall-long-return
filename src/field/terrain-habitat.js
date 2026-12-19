import { shale, strand } from './terrain-strand.js';
import { parts } from './terrain-assembly.js';
const T = globalThis.THREE;
const { cos, sin, PI } = Math,
  tau = PI * 2,
  both = [-1, 1];
const steel = 0x445565,
  dark = 0x1c282e,
  bone = 0xe0d7bd,
  oxide = 0x974129,
  gold = 0xda9039;

// Repeated elements have per-instance colour and a single draw per visible
// patch. Large silhouettes stay outside the command surface. Low fittings
// and grasses retreat from deposits, roads, mission sites and installations.
function batches(scene, region, geo, span = 16, metal = 0.04) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76, metalness: metal });
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader =
      'attribute float lamp; varying float diode;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndiode=lamp;');
    sh.fragmentShader =
      'varying float diode;\n' +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*diode*1.9;',
      );
  };
  return region.patches(scene, geo, mat, span);
}

function rail(mission, c) {
  const b = parts();
  b.box(0, -0.38, 0, 3.23, 0.91, 1.41, dark);
  b.box(0, -0.79, 0, 3.21, 0.18, 1.52, steel);
  b.box(0, 0.08, 0, 3.18, 0.21, 0.82, steel);
  for (const s of both) {
    b.box(1.18 * s, 0.19, 0, 0.73, 0.31, 1.46, c[0]);
    b.box(1.18 * s, 0.37, 0.23, 0.46, 0.08, 0.62, dark);
    b.box(1.18 * s, 0.412, 0.24, 0.39, 0.034, 0.25, -c[4]);
    b.box(0.84 * s, -0.43, 0.78, 1.27, 0.11, 0.081, c[1]);
    if (mission === 17) b.rod([1.39 * s, -0.69, -0.72], [1.39 * s, -1.89, -2.53], 0.133, c[0]);
  }
  b.box(0, 0.19, 0.093, 1.41, 0.12, 0.36, dark);
  b.box(0, 0.26, 0.17, 1.21, 0.031, 0.067, -c[4]);
  return b.mesh();
}
function spar(mission, c) {
  const b = parts();
  b.box(0, -1.26, 0, 1.39, 0.78, 5.94, steel);
  b.box(0, -1.76, 0, 1.97, 0.33, 5.73, dark);
  b.box(0, 0.45, -2.63, 1.14, 4.73, 1.26, dark);
  b.box(0, 2.51, -2.61, 1.46, 1.43, 1.42, c[0]);
  b.box(0, 2.46, -1.88, 1.23, 0.27, 0.15, -c[4]);
  b.box(0, 3.46, -2.61, 0.92, 0.49, 0.91, steel);
  b.tube(0, 4.58, -2.61, 0.061, 2.51, bone, 0.041, 6);
  b.tube(0, 5.86, -2.61, 0.095, 0.18, -0xff5631, 0.093, 6);
  for (const s of both) {
    b.rod([0.48 * s, -1.1, 2.7], [0.48 * s, 2.31, -2.61], 0.098, c[0]);
    b.rod([0.48 * s, -1.9, 2.7], [0.48 * s, -3.29, -2.61], 0.098, c[0]);
    if (mission === 15 || mission === 13) {
      b.box(s * 1.81, 2.73, -2.67, 2.19, 0.57, 1.1, c[1]);
      b.box(s * 2.66, 2.73, -2.66, 0.41, 1.36, 1.24, c[0]);
      b.box(s * 2.66, 2.75, -2, 0.23, 0.89, 0.13, -c[4]);
    }
  }
  return b.mesh();
}
function panel(c) {
  const b = parts();
  b.box(0, 0, 0, 1.64, 0.119, 0.73, dark);
  b.box(-0.37, 0.071, 0, 0.81, 0.053, 0.58, c[0]);
  for (let i = 0; i < 5; i++) b.box(0.17 + 0.123 * i, 0.071, 0, 0.079, 0.067, 0.53, steel);
  b.box(-0.37, 0.108, 0.17, 0.41, 0.021, 0.061, -c[4]);
  return b.mesh();
}
function orbital(scene, mission, region, random, keep) {
  const c = region.colors;
  const rim = batches(scene, region, rail(mission, c), 24, 0.42);
  const pylons = batches(scene, region, spar(mission, c), 25, 0.43);
  const lids = batches(scene, region, panel(c), 19, 0.33);
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2;
    const place = (mesh, d, h, offset, scale, tilt = 0) => {
      const x = 32 + sin(a) * d + cos(a) * offset,
        z = 32 + cos(a) * d - sin(a) * offset;
      mesh.add(x, h, z, scale, scale, scale, a + PI, tilt, 0xffffff);
    };
    for (let i = -10; i <= 10; i++) {
      place(rim, 33.52, 0.04, i * 3.16, 1);
      if ((i + mission) % 5 === 0 && i !== -10 && i !== 10)
        place(
          pylons,
          35.87,
          -0.19,
          3.16 * i,
          0.51 + 0.36 * random(),
          mission === 14 ? (random() - 0.5) * 0.5 : 0,
        );
    }
  }
  for (let i = 2; i < 65; i += 3.2)
    for (let j = 1; j < 65; j += 3.2) {
      const x = i + 1.16,
        z = j + 0.56;
      if (random() > 0.47 || !keep(x, z, 1.06)) continue;
      const w = 0.48 + 0.47 * random();
      lids.add(x, 0.193, z, w, 0.84, w, random() < 0.76 ? 0 : PI / 2, 0, 0xc7d6e9);
      region.contact.mark(x, z, 0.76 * w, 0.33);
    }
  for (const mesh of [pylons, rim, lids]) mesh.finish();

  // Long curved fragments orbit below the deck edge. A slower second
  // layer of shattered plating gives the camera a parallax cue in vacuum.
  const fragments = new T.Group();
  const count = mission === 14 ? 191 : 79;
  for (let k = 0; k < 2; k++) {
    const geo = k ? new T.BoxGeometry(1, 0.24, 0.83) : new T.DodecahedronGeometry(0.61);
    const mat = new T.MeshStandardMaterial({ metalness: k ? 0.43 : 0.13, roughness: 0.66 });
    const mesh = new T.InstancedMesh(geo, mat, count);
    const temp = new T.Object3D(),
      color = new T.Color();
    for (let i = 0; i < count; i++) {
      const a = random() * tau,
        r = 49 + random() * 21;
      temp.position.set(r * cos(a), -24 + random() * (mission === 14 ? 42 : 33), r * sin(a));
      temp.rotation.set(random() * tau, random() * tau, random() * tau);
      const scale = 0.41 + random() ** 2 * (mission === 14 ? 3.21 : 1.92);
      temp.scale.set(scale * (k ? 1.74 : 1), scale, 0.73 * scale);
      temp.updateMatrix();
      mesh.setMatrixAt(i, temp.matrix);
      mesh.setColorAt(i, color.setHex(i % 5 ? c[1] : c[0]).convertSRGBToLinear());
    }
    fragments.add(mesh);
  }
  fragments.position.set(32, 0, 32);
  scene.add(fragments);
  return (t) => {
    fragments.rotation.y = 0.0027 * t;
  };
}

function mangrove() {
  const b = parts();
  b.rod([0, -0.27, 0], [0.13, 1.67, 0], 0.155, 0x4d3726);
  for (let i = 0; i < 5; i++) {
    const x = cos(2.41 * i),
      z = sin(2.41 * i),
      y = 1.45 + 0.16 * i;
    b.rod([0.061, 0.72, 0], [0.68 * x, -0.13, 0.68 * z], 0.071, 0x654630);
    b.rod([0.096, 1.16, 0], [0.83 * x, y + 0.12, 0.83 * z], 0.092, 0x674832);
    b.part(
      new T.IcosahedronGeometry(1, 0).scale(0.91, 0.46, 0.77).rotateY(i),
      i % 2 ? 0x607a3b : 0x435d34,
      0.72 * x,
      y + 0.16,
      0.72 * z,
    );
    b.part(
      new T.IcosahedronGeometry(1, 0).scale(0.73, 0.39, 0.69).rotateY(i),
      i % 2 ? 0xabc255 : 0x8fa34a,
      0.61 * x,
      y + 0.36,
      0.61 * z,
    );
  }
  return b.mesh();
}

function house(roof) {
  const b = parts();
  for (const i of both) for (const j of both) b.box(i * 0.91, 0.21, j * 0.84, 0.17, 1.71, 0.17, 0x543b28);
  b.box(0, 0.94, 0, 2.62, 0.22, 2.12, steel);
  b.box(0, 1.86, 0, 2.03, 1.67, 1.91, bone);
  b.box(0, 1.77, 0.99, 0.46, 1.38, 0.11, steel);
  for (const s of both) {
    b.box(0.66 * s, 2, 0.98, 0.41, 0.49, 0.12, dark);
    b.box(0.66 * s, 2, 1.04, 0.31, 0.37, 0.021, -0xffb256);
    b.box(0.61 * s, 2.81, 0, 1.47, 0.21, 2.28, roof, -s * 0.28);
  }
  b.box(0.67, 3.08, -0.41, 0.22, 0.87, 0.22, oxide);
  b.box(0.67, 3.51, -0.41, 0.29, 0.12, 0.31, steel);
  b.box(0, 2.69, 1.06, 2.46, 0.12, 0.47, oxide);
  b.box(0, 1.13, 1.31, 2.49, 0.14, 0.72, 0x917559);
  for (const s of both) {
    b.box(s * 1.12, 1.93, 1.31, 0.085, 1.58, 0.085, oxide);
    b.box(s * 1.03, 1.93, -0.26, 0.076, 0.51, 0.56, dark);
    b.box(s * 1.08, 1.93, -0.26, 0.059, 0.37, 0.42, -0xffb256);
    b.box(s * 0.85, 1.57, 1.53, 0.74, 0.11, 0.12, steel);
  }
  return b.mesh();
}

function stack() {
  const b = parts();
  b.box(0, 0.03, 0, 2.83, 1.43, 2.6, dark);
  b.box(0, 0.88, 0, 2.59, 0.25, 2.31, steel);
  for (const s of both) {
    b.tube(0.62 * s, 2.73, 0, 0.49, 4.18, steel, 0.28, 8);
    b.tube(0.62 * s, 4.21, 0, 0.38, 0.41, oxide, 0.34, 8);
    b.tube(0.62 * s, 4.61, 0, 0.37, 0.32, bone, 0.36, 8);
    b.tube(0.62 * s, 4.88, 0, 0.41, 0.19, dark, 0.41, 8);
    b.box(0.62 * s, 5.03, 0, 0.13, 0.17, 0.13, -0xff5421);
    b.rod([0.62 * s, 1.17, 0], [1.13 * s, 3.54, 0], 0.096, oxide);
  }
  b.box(0, 2.9, 0, 2.46, 0.19, 1.22, gold);
  b.box(0, 3.12, 0, 1.74, 0.16, 1.36, steel);
  return b.mesh();
}
function buoy(glow) {
  const b = parts();
  b.tube(0, 0.06, 0, 0.49, 0.22, dark, 0.43, 8);
  b.tube(0, 0.31, 0, 0.39, 0.41, oxide, 0.27, 8);
  b.tube(0, 0.55, 0, 0.29, 0.16, bone, 0.21, 8);
  b.tube(0, 0.77, 0, 0.09, 0.39, steel, 0.09, 6);
  b.tube(0, 1.04, 0, 0.147, 0.21, -glow, 0.147, 6);
  return b.mesh();
}

function rockFace(scene, region, span, geo = region.crag()) {
  // Use the same generated sediment and normal pair as the shoreline.
  // A brighter base preserves each biome's own instance tint.
  const surface = new T.MeshStandardMaterial({
    color: new T.Color(3.92, 4.13, 4.31),
    vertexColors: true,
    map: region.maps[6],
    normalMap: region.maps[7],
    normalScale: new T.Vector2(0.68, 0.68),
    roughness: 0.85,
  });
  if (region.tide) {
    surface.onBeforeCompile = (shader) => {
      shader.uniforms.ebb = region.tide.ebb;
      shader.uniforms.fissure = { value: region.maps[8] };
      shader.vertexShader =
        'varying vec3 mineral;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          mineral = (instanceMatrix * vec4(position,1.)).xyz;
        `,
        );
      shader.fragmentShader =
        'uniform float ebb; uniform sampler2D fissure; varying vec3 mineral;\n' +
        shader.fragmentShader
          .replace(
            '#include <map_fragment>',
            `
            // Fractures run through adjacent plates. Project the grain
            // across the cap and expose sediment lines in the cut faces.
            vec2 grainUV=mineral.xz+.37*mineral.y;
            vec4 vein=texture2D(fissure,grainUV*.52);
            vec3 grit=texture2D(map,grainUV*1.21+vUv*.47).rgb;
            float strata=texture2D(map,vec2(mineral.x+.61*mineral.z,mineral.y*3.)*.52).g;
            float fissures=1.-smoothstep(.13,.29,vein.g+.26*grit.g);
            float flakes=.63+.9*vein.g+.7*(vein.a-.5);
            diffuseColor.rgb*=mix(grit,vec3(.11,.098,.092),.39)*flakes*(1.-.41*fissures);
            diffuseColor.rgb*=.74+min(.56,2.6*strata);
          `,
          )
          .replace(
            '#include <roughnessmap_fragment>',
            `
            #include <roughnessmap_fragment>
            float wetRim=1.-smoothstep(.103,.169,mineral.y+.104*ebb+.037*(vein.b-.27));
            diffuseColor.rgb*=mix(vec3(1.),vec3(.41,.53,.61),wetRim);
            roughnessFactor-=.27*wetRim;
          `,
          );
    };
  }
  return region.patches(scene, geo, surface, span);
}

function settlement(scene, region, mission, random) {
  const industrial = [8, 11, 20, 21, 23].includes(mission);
  const forest = [7, 9, 10].includes(mission);
  const lanterns = batches(scene, region, buoy(region.colors[4]), 26);
  const skyline = batches(
    scene,
    region,
    forest ? mangrove() : industrial ? stack() : house(mission === 19 ? oxide : 0x27796e),
    32,
  );
  const islands = rockFace(scene, region, 27);
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2;
    const bank = (mesh, d, x, h, w, yaw, tint, stretch = 1) => {
      const px = 32 + sin(a) * d + cos(a) * x,
        pz = 32 + cos(a) * d - sin(a) * x;
      mesh.add(px, 0, pz, w, h, w * stretch, a + yaw, 0, tint);
    };
    for (let i = -28; i <= 29; i += 6.7) {
      const d = 36 + random() * 5.19;
      bank(lanterns, d, i, 0.57 + 0.42 * random(), 0.47, 0, 0xffffff);
    }
    for (let i = -35; i <= 39; i += 7.13) {
      if (random() < 0.45) continue;
      const d = 50 + random() * 23;
      const width = 2.1 + random() * 3.61;
      bank(islands, d, i, 0.28 + random() * 0.42, width, 0, region.colors[1], 0.89);
      const count = forest ? 5 : industrial ? 2 : 3;
      for (let j = 0; j < count; j++) {
        const x = i + sin(j * 2.39) * width * 0.61,
          w = 0.64 + random() * 0.72;
        const h = (forest ? 1.23 : industrial ? 0.63 + random() * 0.51 : 0.81 + random() * 0.27) * w;
        bank(
          skyline,
          d + cos(j * 2.39) * width * 0.63,
          x,
          h,
          w,
          PI + (random() - 0.36) * 1.24,
          j % 2 ? 0xd5c5a9 : 0xffffff,
        );
      }
    }
  }
  for (const batch of [lanterns, skyline, islands])
    batch.finish((mesh) => {
      // These outlying structures sit beyond the shadow camera. Partial
      // silhouettes from the edge of its frustum would float over the tide.
      mesh.castShadow = false;
    });
}

function crystal() {
  const b = parts();
  for (let i = 0; i < 5; i++) {
    const shard = new T.OctahedronGeometry(1)
      .scale(0.24, 0.91, 0.27)
      .rotateX(i * 0.21)
      .rotateY(2.41 * i);
    b.part(shard, i % 2 ? 0xa3c8e3 : 0x6186a1, 0.31 * sin(i * 2.41), 0.48, 0.32 * cos(i * 2.41));
  }
  return b.mesh();
}
function lunarRim(scene, mission, region, random, keep) {
  const { height, edge, contact } = region;
  const cliff = rockFace(scene, region, 18);
  const reefs = batches(scene, region, crystal(), 21);
  const rock = [0x21283d, 0x364458, 0x4b586e, 0x77899f];
  const density = 2.47,
    padding = 16;
  for (let i = -padding; i < 64 + padding; i += density)
    for (let j = -padding; j < 64 + padding; j += density) {
      const x = i + random() * density,
        z = j + random() * density;
      if (!keep(x, z, 0.23)) continue;
      const h = height(x, z),
        outside = edge(x, z) > 2.47;
      if (outside && random() > 0.49) continue;
      if (h < 0.072 && random() < 0.87) continue;
      const r = 0.14 + 0.42 * random(),
        a = tau * random();
      const stones = Math.floor(3 + random() * 5);
      for (let k = 0; k < stones; k++) {
        const D = k === 0 ? 0 : 0.19 + 1.36 * random();
        const px = x + D * cos(a + k * 2.41),
          pz = z + D * sin(a + k * 2.41);
        const y = height(px, pz),
          w = r * (0.52 + 0.68 * random());
        if (!keep(px, pz, w * 0.67)) continue;
        if (outside && edge(px, pz) > 1.79) {
          const size = 0.34 + 2.43 * random() ** 2;
          const model = mission === 18 && k % 2 === 0 ? reefs : cliff;
          model.add(
            px,
            y - 0.12,
            pz,
            size,
            size * (0.71 + 0.91 * random()),
            size * 0.79,
            a,
            k * 0.027,
            model === reefs ? 0xd2fbff : rock[k % 4],
          );
        } else {
          const size = w * (0.26 + 0.66 * random() ** 2);
          const model = mission === 18 && k % 3 === 0 ? reefs : cliff;
          const tall = Math.min(0.22, size * (0.31 + 0.63 * random()));
          model.add(
            px,
            y - 0.024,
            pz,
            size,
            tall,
            size * 0.73,
            a,
            0.163 * cos(k),
            model === reefs ? 0xbdf3ee : rock[k % 4],
          );
          contact.mark(px, pz, size * 1.53, 0.67);
        }
      }
    }
  reefs.finish();
  cliff.finish();
}

export function habitat(scene, mission, region, random, nodes) {
  const clear = region.lots.concat(nodes.map(({ x, z }) => [x, z, 1.23]));
  const keep = (x, z, r) =>
    region.margin(x, z) > r && !clear.some(([a, b, w]) => (x - a) ** 2 + (z - b) ** 2 < (r + w) ** 2);
  if (region.orbital) return orbital(scene, mission, region, random, keep);
  if (region.lunar) return lunarRim(scene, mission, region, random, keep);
  settlement(scene, region, mission, random);
  strand(scene, mission, region, random, keep, rockFace(scene, region, 16, shale()));
}
