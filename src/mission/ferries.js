// The civilian flight schedule and every pose are on the mission clock, including
// on a fresh load mid-flight. Ferries never enter the controllable unit batches.
export const departures = [300, 480, 600, 850, 1060, 1200];

const T = globalThis.THREE;
const { sin, cos } = Math;
const pearl = 0xe8e8df,
  orange = 0xff5b0c,
  navy = 0x142537,
  shield = 0x283342;
const alloy = 0x8797a3,
  glass = 0x115175,
  light = 0xffefb7,
  ice = 0x99faff;

// Shared planar paint in hull coordinates. Re-stencil the registration only
// when a new vessel arrives, never per animation frame.
function paintwork() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 1024, 1024);
  g.translate(512, 512);
  // One paint pixel spans 1/440 tile, with the bow to the right.
  for (const side of [-1, 1]) {
    g.save();
    g.scale(1, side);
    for (const z of [-220, -124, -39, 45, 137]) {
      g.fillStyle = '#aab5bb';
      g.fillRect(z, 0, 1.6, 92);
      g.fillStyle = '#57606a';
      g.fillRect(z + 6, 53, 7, 2);
    }
    g.fillStyle = '#68788a';
    g.fillRect(-271, 58, 449, 2);
    g.fillStyle = '#233143';
    g.fillRect(-271, 74, 450, 6);
    g.fillRect(-246, 206, 212, 3);
    g.fillRect(-246, 239, 212, 3);
    for (let i = 0; i < 5; i++) {
      g.fillRect(-223 + 11 * i, 212, 6, 24);
      g.fillStyle = '#93a2af';
      g.fillRect(-216 + 11 * i, 212, 2, 24);
      g.fillStyle = '#233143';
    }
    g.fillRect(-81, 172, 3, 102);
    g.transform(1, 0, -0.45, 1, 0, 0);
    g.fillRect(-58, 301, 97, 4);
    g.fillRect(-67, 307, 35, 6);
    g.restore();
  }
  // Split sun insignia on the spine and a bordered maintenance grille aft.
  g.fillStyle = '#22364d';
  g.fillRect(-258, -37, 93, 74);
  g.fillStyle = '#8599aa';
  for (let i = 0; i < 6; i++) g.fillRect(-250 + i * 14, -30, 8, 60);
  g.fillStyle = '#1e2d42';
  g.beginPath();
  g.moveTo(16, -47);
  g.lineTo(79, 0);
  g.lineTo(16, 47);
  g.lineTo(45, 0);
  g.fill();
  g.fillStyle = '#ff6305';
  g.beginPath();
  g.arc(14, 0, 20, 0, Math.PI * 2);
  g.fill();
  g.fillRect(81, -3, 97, 6);
  const map = new T.CanvasTexture(c);
  map.encoding = T.sRGBEncoding;
  map.anisotropy = 4;
  let current = -1;
  function identify(flight) {
    if (current === flight) return;
    current = flight;
    g.fillStyle = '#eceff2';
    g.fillRect(-132, -36, 100, 72);
    g.fillStyle = '#152436';
    g.font = '900 62px sans-serif';
    g.fillText('0' + (flight + 1), -120, 22);
    map.needsUpdate = true;
  }
  return { map, identify };
}

function coating(field, map) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.32,
    roughness: 0.37,
    map,
    envMap: field.roster[0].parts[0].mat.envMap,
    envMapIntensity: 0.68,
  });
  // Reuse the battlefield's noise atlas in bind space. The fine-scale coat
  // stays still on the fuselage as the ship banks under the key light.
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.grain = field.fx.stream.hot.mesh.material.uniforms.turbulence;
    shader.vertexShader =
      'attribute float glazing; varying float visor; varying vec2 enamelUV;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        enamelUV=position.xz+vec2(.68,-.84)*position.y; visor=glazing;`,
      );
    shader.fragmentShader =
      'varying float visor; varying vec2 enamelUV; uniform sampler2D grain;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
        vec3 scratch=texture2D(grain,enamelUV*1.53).rgb;
        vec3 grain2=texture2D(grain,enamelUV*4.32).rgb;
        float paint=clamp(.74+scratch.x*.35+grain2.y*.22,.57,1.13);
        diffuseColor.rgb*=paint;`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
        roughnessFactor=mix(.32+.19*grain2.g,.12,visor);`,
        )
        .replace(
          '#include <output_fragment>',
          `
        vec3 ray=normalize(vViewPosition);
        float rim=pow(1.-clamp(dot(normal,ray),0.,1.),4.);
        vec3 reflection=inverseTransformDirection(reflect(-ray,normal),viewMatrix);
        float strip=1.-smoothstep(.02,.08,abs(reflection.y+.16*reflection.x-.22));
        outgoingLight+=vec3(.14,.31,.46)*(rim*.28+visor*(strip+rim));
        #include <output_fragment>`,
        );
  };
  return mat;
}

function airframe(material, livery) {
  const body = new T.Group();
  const skin = [],
    lamps = [];
  const tint = new T.Color();
  // Join matching stations into a single flat-shaded shell. Bow points down +Z.
  function face(color, a, b, c, d) {
    const batch = color === light || color === ice ? lamps : skin;
    tint.setHex(color === orange ? livery : color).convertSRGBToLinear();
    const top = (b[2] - a[2]) * (c[0] - a[0]) > (b[0] - a[0]) * (c[2] - a[2]);
    for (const p of d ? [a, b, c, c, d, a] : [a, b, c]) {
      const u = top ? 0.5 + (p[2] * 440) / 1024 : 0.01;
      const v = top ? 0.5 + (p[0] * 440) / 1024 : 0.01;
      batch.push(...p, tint.r, tint.g, tint.b, u, v, Number(color === glass));
    }
  }
  function loft(stations) {
    let prev;
    for (const [paint, ring] of stations) {
      if (prev)
        for (let i = 0; i < ring.length; i++) {
          const j = (i + 1) % ring.length;
          face(paint[i] ?? paint, prev[i], prev[j], ring[j], ring[i]);
        }
      prev = ring;
    }
    for (const [paint, ring] of [stations[0], stations.at(-1)]) {
      const r = ring === stations[0][1] ? ring.slice().reverse() : ring;
      for (let i = 2; i < r.length; i++) face(paint[0] ?? paint, r[0], r[i - 1], r[i]);
    }
  }
  function cabin(color) {
    return [navy, color, color, color, navy, color, shield, shield, shield, color];
  }
  // A broad chamfer on the shoulders keeps the windows visible from above.
  function hull(rows, x = 0) {
    loft(
      rows.map(([paint, z, w, h, y = 0]) => [
        paint,
        [
          [1, 0.08],
          [0.84, 0.64],
          [0.54, 1],
          [-0.54, 1],
          [-0.84, 0.64],
          [-1, 0.08],
          [-0.96, -0.42],
          [-0.56, -1],
          [0.56, -1],
          [0.96, -0.42],
        ].map(([u, v]) => [x + w * u, y + h * v, z]),
      ]),
    );
  }
  hull([
    [shield, -1.09, 0.13, 0.09, 0.025],
    [alloy, -1.055, 0.14, 0.1, 0.025],
    [navy, -0.98, 0.15, 0.11, 0.02],
    [pearl, -0.77, 0.22, 0.17],
    [orange, -0.64, 0.25, 0.2],
    [navy, -0.615, 0.25, 0.2],
    [cabin(pearl), 0.41, 0.25, 0.2],
    [cabin(orange), 0.5, 0.25, 0.2],
    [pearl, 0.68, 0.234, 0.164, -0.007],
    [pearl, 0.92, 0.155, 0.108, -0.036],
    [alloy, 1.043, 0.079, 0.065, -0.05],
    [navy, 1.087, 0.045, 0.04, -0.05],
  ]);
  // Angled flight deck with a central glazing post.
  hull([
    [navy, 0.495, 0.151, 0.054, 0.15],
    [navy, 0.538, 0.16, 0.065, 0.15],
    [glass, 0.704, 0.149, 0.064, 0.147],
    [navy, 0.727, 0.139, 0.058, 0.14],
    [glass, 0.907, 0.099, 0.033, 0.062],
    [navy, 0.923, 0.089, 0.029, 0.053],
  ]);
  hull([
    [alloy, 0.508, 0.009, 0.008, 0.203],
    [alloy, 0.55, 0.011, 0.008, 0.213],
    [alloy, 0.704, 0.011, 0.008, 0.211],
    [alloy, 0.727, 0.011, 0.008, 0.198],
    [alloy, 0.909, 0.008, 0.008, 0.095],
  ]);
  for (const side of [-1, 1]) {
    // The door jambs and window frames sit on the bevel of the cabin.
    const panel = (color, z, w, bottom, top, depth) => {
      const corner = (u, v) => [side * (0.25572 - 0.35714 * v + depth), v, u];
      const points = [corner(z, bottom), corner(z + w, bottom), corner(z + w, top), corner(z, top)];
      face(color, ...(side < 0 ? points : points.reverse()));
    };
    panel(alloy, -0.106, 0.059, 0.019, 0.125, 0.002);
    panel(navy, -0.095, 0.036, 0.026, 0.121, 0.004);
    panel(light, -0.088, 0.023, 0.09, 0.113, 0.006);
    for (let i = 0; i < 10; i++) {
      const z = -0.56 + i * 0.096 + (i >= 5 ? 0.045 : 0);
      panel(0x617383, z - 0.006, 0.063, 0.031, 0.112, 0.002);
      panel(i % 4 ? light : ice, z, 0.051, 0.038, 0.104, 0.005);
    }
  }

  // Swept lifting surfaces, rising outer tips, and two canted rudders.
  for (const side of [-1, 1]) {
    function foil(rows) {
      loft(
        rows.map(([paint, x, y, a, b, h]) => {
          const rib = [
            [y, a],
            [y + h * 0.8, a + 0.06],
            [y + h, b - 0.055],
            [y, b],
            [y - h * 0.6, b - 0.055],
            [y - h * 0.6, a + 0.06],
          ];
          return [paint, (side > 0 ? rib : rib.reverse()).map(([v, z]) => [x * side, v, z])];
        }),
      );
    }
    foil([
      [navy, 0.16, -0.038, -0.66, 0.46, 0.087],
      [navy, 0.3, -0.042, -0.64, 0.39, 0.08],
      [pearl, 0.58, -0.032, -0.6, 0.106, 0.062],
      [pearl, 0.77, -0.008, -0.584, -0.119, 0.044],
      [orange, 0.936, 0.022, -0.57, -0.32, 0.033],
      [navy, 0.97, 0.04, -0.58, -0.35, 0.024],
      [orange, 1.03, 0.144, -0.65, -0.493, 0.018],
    ]);
    foil([
      [navy, 0.115, 0.092, -1.01, -0.4, 0.042],
      [navy, 0.187, 0.172, -1.038, -0.52, 0.04],
      [pearl, 0.312, 0.344, -1.09, -0.814, 0.034],
      [orange, 0.35, 0.39, -1.104, -0.9, 0.021],
    ]);
    // Outboard pressure pods with a recessed intake and a hot aft nozzle.
    hull(
      [
        [ice, -0.831, 0.079, 0.076],
        [navy, -0.84, 0.085, 0.084],
        [alloy, -0.845, 0.095, 0.093],
        [shield, -0.82, 0.114, 0.112],
        [alloy, -0.8, 0.115, 0.113],
        [navy, -0.786, 0.116, 0.114],
        [alloy, -0.776, 0.117, 0.115],
        [shield, -0.72, 0.12, 0.12],
        [navy, -0.69, 0.12, 0.12],
        [orange, -0.56, 0.132, 0.13],
        [pearl, -0.252, 0.126, 0.124],
        [alloy, -0.238, 0.126, 0.124],
        [pearl, -0.13, 0.122, 0.121],
        [navy, -0.109, 0.121, 0.12],
        [pearl, -0.05, 0.12, 0.117],
        [alloy, 0.04, 0.094, 0.09],
        [navy, 0.062, 0.078, 0.077],
        [shield, 0.046, 0.058, 0.057],
      ],
      side * 0.51,
    );
    // Auxiliary rails and radiator vanes on the outside of each nacelle.
    hull(
      [
        [shield, -0.48, 0.017, 0.028],
        [alloy, -0.456, 0.021, 0.028],
        [shield, -0.285, 0.02, 0.024],
        [alloy, -0.27, 0.017, 0.021],
      ],
      side * 0.633,
    );
    for (let j = 0; j < 4; j++) {
      const z = -0.439 + j * 0.037;
      hull(
        [
          [alloy, z, 0.006, 0.022],
          [alloy, z + 0.016, 0.006, 0.022],
        ],
        side * 0.653,
      );
    }
    hull(
      [
        [navy, -0.617, 0.017, 0.014, 0.143],
        [light, -0.56, 0.018, 0.014, 0.143],
        [navy, -0.54, 0.01, 0.009, 0.143],
      ],
      side * 1.026,
    );
  }
  function bake(values, material) {
    const g = new T.BufferGeometry();
    const data = new T.InterleavedBuffer(new Float32Array(values), 9);
    g.setAttribute('position', new T.InterleavedBufferAttribute(data, 3, 0));
    g.setAttribute('color', new T.InterleavedBufferAttribute(data, 3, 3));
    g.setAttribute('uv', new T.InterleavedBufferAttribute(data, 2, 6));
    g.setAttribute('glazing', new T.InterleavedBufferAttribute(data, 1, 8));
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = values === skin;
    body.add(mesh);
  }
  bake(skin, material);
  bake(lamps, new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  return body;
}

function exhaust(body) {
  // Two view-facing jets in a single strip batch. As thrust builds, the
  // nozzles vector from lift to forward flight.
  const geo = new T.PlaneGeometry(1, 1);
  const mat = new T.ShaderMaterial({
    uniforms: { power: { value: 0 }, vector: { value: 0 }, clock: { value: 0 } },
    vertexShader: `
      uniform float power,vector,clock;
      varying vec2 v;
      void main(){
        float side = instanceMatrix[3].x;
        vec4 origin = modelViewMatrix*vec4(side,0.,-.835,1.);
        vec3 axis = mat3(modelViewMatrix)*normalize(vec3(0.,-.76*(1.-vector),-.44-vector));
        vec2 across = vec2(axis.y,-axis.x)/max(length(axis.xy),.0001);
        float size = (.46+1.03*power)*(1.+.056*sin(clock*18.+side));
        v=vec2(position.x*2.,position.y+.5);
        origin.xyz+=axis*(v.y*size-.056);
        origin.xy+=across*position.x*.48;
        gl_Position=projectionMatrix*origin;
      }`,
    fragmentShader: `
      uniform float power,clock;
      varying vec2 v;
      void main(){
        float t=v.y;
        float r=abs(v.x)*(1.+1.45*t);
        float pulse=.92+.08*sin(29.*t-12.*clock);
        float core=1.-smoothstep(.0,.32*pulse,r);
        float glow=exp(-4.9*r);
        vec3 color=mix(vec3(.06,.44,1.),vec3(.8,1.,1.),core*(1.-t));
        float falloff=(1.-t)*(1.-t)*smoothstep(0.,.1,t);
        gl_FragColor=vec4(color,(glow+core)*falloff*(1.04+power));
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
  });
  mat.forceSinglePass = true;
  const jets = new T.InstancedMesh(geo, mat, 2);
  for (let i = 0; i < 2; i++) jets.setMatrixAt(i, new T.Matrix4().makeTranslation(i ? 0.51 : -0.51, 0, 0));
  // Shader expansion moves the jet tips beyond the source quad.
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0, -1.25), 1.55);
  jets.frustumCulled = true;
  body.add(jets);
  return mat.uniforms;
}

function ease(t) {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
}

export function createFerry(field, livery = orange) {
  const { map, identify } = paintwork();
  const body = airframe(coating(field, map), livery);
  const plume = exhaust(body);
  body.name = 'Evacuation ferry';
  return { body, plume, identify };
}

export function createFerries(field) {
  const { body, plume, identify } = createFerry(field);
  field.scene.add(body);
  return (time) => {
    // Change vessels off map, then decelerate the next one into the berth.
    let flight = 0;
    while (flight < departures.length && time >= departures[flight] + 16) flight++;
    body.visible = flight < departures.length;
    if (!body.visible) return;
    identify(flight);
    const t = time - departures[flight],
      approach = flight ? Math.min(0, time - departures[flight - 1] - 30) : 0;
    const rise = ease((t + 8) / 7),
      speed = ease((t + 5) / 7),
      climb = Math.max(0, t + 4);
    const heading = 1.79 + 0.07 * sin(3.7 * flight),
      arc = 0.24 * sin(2.3 * flight + 0.44);
    const run = 0.31 * climb * climb - 0.28 * approach * approach;
    const progress = Math.min(1, climb / 13);
    const turn = arc * ease(progress);
    // Face along the tangent, including the angular velocity of the turn.
    const yaw = heading + turn + Math.atan(3 * arc * progress * progress * (1 - progress));
    const y =
      0.79 + 0.04 * sin(time * 1.53) + 1.42 * rise + 0.023 * climb * climb + 0.028 * approach * approach;
    body.position.set(6.58 + run * sin(heading + turn), y, 48.62 + run * cos(heading + turn));
    body.rotation.set(
      0.015 * sin(time * 1.18) - 0.127 * speed,
      yaw,
      0.025 * sin(time * 1.57) - arc * sin(Math.PI * ease(climb / 14)),
      'YXZ',
    );
    plume.clock.value = time;
    plume.power.value = 0.5 * rise + 0.5 * speed + 0.34 * ease(-approach / 5);
    plume.vector.value = speed + ease(-approach / 4);
  };
}
