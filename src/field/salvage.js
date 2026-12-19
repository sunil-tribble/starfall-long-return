// Build torn panels and breached engine decks once in bind space. Reuse the
// actual lower hull, tread assemblies and turret from each vehicle.
const T = globalThis.THREE;
const materialColors = {
  Armor: 0x887e74,
  Graphite: 0x22262b,
  Copper: 0xcf764a,
  Glow: 0x251624,
  Team: 0x58575b,
  Canopy: 0x151524,
  Enamel: 0x9b8d7e,
};
const hash = (k) => {
  const x = Math.sin(k * 126.34) * 35387.12;
  return x - Math.floor(x);
};
// Narrow jet, split breach, brief flash and a fire spreading along the deck.
// Cache the shape at the event, independent of the order of replay draws.
const fires = [
  {
    height: 1.44,
    width: 0.84,
    spread: 0.59,
    cores: 6,
    burst: 3.7,
    life: 10,
    flame: 0xffd37d,
    spill: 0xff8029,
    soot: 0.93,
  },
  {
    height: 0.82,
    width: 0.82,
    spread: 1.42,
    cores: 7,
    burst: 3.1,
    life: 13,
    flame: 0xffae5a,
    spill: 0xff5816,
    soot: 1.14,
  },
  {
    height: 0.98,
    width: 1.08,
    spread: 0.86,
    cores: 5,
    burst: 2.2,
    life: 7,
    flame: 0xffe9a2,
    spill: 0xff923d,
    soot: 1.27,
  },
  {
    height: 0.51,
    width: 1.28,
    spread: 1.37,
    cores: 5,
    burst: 2.7,
    life: 16,
    flame: 0xff782d,
    spill: 0xff430e,
    soot: 1.08,
  },
];
export function burn(id) {
  const shape = Math.floor(hash(id * 31 + 19) * fires.length);
  const fire = fires[shape];
  return {
    ...fire,
    split: shape === 1,
    life: fire.life + 7 + hash(id + 179) * 6,
    embers: 38 + 33 * hash(id + 269),
    burst: fire.burst + 1.4 + hash(id * 17 + 8) * 1.3,
    height: fire.height * (0.85 + 0.31 * hash(id * 113 + 7)),
    draft: 0.17 + 0.45 * hash(id + 21),
    sparks: 15 + Math.floor(5 * hash(id + 37)),
  };
}
function metal(scene, geometry, capacity, tint) {
  const b = new T.InstancedMesh(
    geometry,
    new T.MeshStandardMaterial({
      vertexColors: tint === undefined,
      color: new T.Color(tint ?? 0xffffff).convertSRGBToLinear(),
      roughness: 0.63,
      metalness: 0.48,
      side: T.DoubleSide,
    }),
    capacity,
  );
  b.instanceMatrix.setUsage(T.DynamicDrawUsage);
  b.count = 0;
  b.frustumCulled = false;
  b.castShadow = b.receiveShadow = true;
  scene.add(b);
  return b;
}
function assemble(scene, parts, cap, variant = -1) {
  const pos = [],
    norm = [],
    idx = [],
    colors = [];
  const breach = variant >= 0;
  const origin = variant === 1 ? 0.118 : variant === 2 ? -0.13 : 0;
  const deep = variant === 2 ? 0.062 : -0.11;
  for (const { geo, mat } of parts) {
    const base = pos.length / 3;
    const { position, normal } = geo.attributes;
    const c = new T.Color(materialColors[mat.name] ?? 0x4e4640).convertSRGBToLinear();
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        y = position.getY(i),
        z = position.getZ(i);
      const rim = Math.hypot(x - origin, z - deep) + Math.sin(x * 68 + z * 41) * 0.036;
      const damage = breach ? Math.min(1, Math.max(0, (0.28 - rim) * 8)) * Math.min(1, y * 6) : 0;
      pos.push(x + damage * 0.04 * Math.cos(61 * z), y - damage * (0.12 + 0.035 * Math.sin(x * 62)), z);
      norm.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      const scale = (0.55 + 0.85 * hash(i)) * (1 - 0.82 * damage);
      colors.push(c.r * scale, c.g * scale, c.b * scale);
    }
    for (let i = 0; i < (geo.index?.count ?? position.count); i++)
      idx.push(base + (geo.index?.getX(i) ?? i));
  }
  // Exposed copper, heat-sink fins, torn fins and a scorched bearing inside
  // the breach break up the flat unpainted deck beneath the turret.
  if (breach) {
    const cavity = new T.CylinderGeometry(0.123, 0.112, 0.06, 12).translate(origin, 0.154, deep);
    const rim = new T.TorusGeometry(0.123, 0.018, 5, 13, 5.45)
      .rotateX(Math.PI / 2)
      .translate(origin, 0.184, deep);
    const bits = [
      [cavity, 0x120e0d],
      [rim, 0x694f41],
    ];
    for (let i = 0; i < 6; i++) {
      const pipe = new T.CylinderGeometry(0.011, 0.014, 0.135 + hash(i) * 0.034, 6)
        .rotateX(1.46 + hash(i) * 0.21)
        .translate(origin + (i - 2.5) * 0.032, 0.194, deep);
      const tooth = new T.BoxGeometry(0.078, 0.02, 0.09 + 0.05 * hash(i))
        .rotateX(-0.41 - hash(i + 3) * 0.6)
        .translate(0, 0.226, 0.15)
        .rotateY(variant + i * 1.23)
        .translate(origin, 0, deep);
      bits.push([pipe, i % 2 ? 0x97552e : 0x5d6269], [tooth, i % 2 ? 0x585960 : 0x383734]);
    }
    for (const [g, hex] of bits) {
      const base = pos.length / 3;
      const c = new T.Color(hex).convertSRGBToLinear();
      pos.push(...g.attributes.position.array);
      norm.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) colors.push(c.r, c.g, c.b);
      for (const i of g.index.array) idx.push(i + base);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  const mesh = metal(scene, geo, cap);
  mesh.userData.breach = new T.Vector3(origin, 0.216, deep);
  return mesh;
}
export function wrecks(scene, roster) {
  const heavy = roster[16].parts;
  const chassis = heavy.filter((p) => !p.segment);
  const lids = heavy.filter((p) => p.segment === 1);
  const hulk = [0, 1, 2].map((index) => assemble(scene, chassis, 48, index));
  const crown = assemble(scene, lids, 48);
  const panels = assemble(
    scene,
    heavy.filter((p) => p.segment === 2),
    64,
  );
  const tank = assemble(scene, roster[6].parts, 32);
  const cruiser = assemble(scene, roster[18].parts, 12);
  const remains = {};
  for (const kind of [0, 1, 2, 4, 5, 7]) {
    const { parts, high } = roster[kind * 2];
    const body = assemble(
      scene,
      parts.filter((p) => p.mat.name !== 'Glow' && p.mat.name !== 'Canopy'),
      32,
    );
    body.geometry.translate(0, -high * 0.5, 0);
    body.material.color.setRGB(0.78, 0.76, 0.73);
    body.material.roughness = 0.82;
    remains[kind] = body;
  }
  // Keep the faction silhouette of a fallen structure. Its cold shell
  // shares the live geometry buffers without any of the emissive surfaces.
  const structures = {};
  for (const kind of [6, 10])
    for (const side of [0, 1]) {
      const slot = kind * 2 + side;
      structures[slot] = roster[slot].parts
        .filter(({ mat }) => mat.name === 'Armor' || mat.name === 'Graphite')
        .map(({ geo, mat, segment }) => {
          const mesh = metal(scene, geo, 16, materialColors[mat.name]);
          mesh.userData.top = !!segment;
          return mesh;
        });
    }
  // A torn plate has an irregular leading edge and a lighter sheared lip.
  const outline = new T.Shape();
  outline.moveTo(-0.51, -0.36);
  for (const [x, y] of [
    [-0.23, -0.46],
    [0.45, -0.33],
    [0.33, 0.02],
    [0.51, 0.14],
    [0.15, 0.41],
    [0.05, 0.3],
    [-0.18, 0.49],
    [-0.46, 0.38],
  ])
    outline.lineTo(x, y);
  outline.closePath();
  const geo = new T.ExtrudeGeometry(outline, { depth: 0.47, bevelEnabled: false })
    .translate(0, 0, -0.235)
    .rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const color = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    p.setXYZ(i, x + Math.sin(13 * z) * 0.09, y + x * z * 1.15, z + 0.19 * Math.sin(x * 13));
    const c = new T.Color(
      Math.abs(geo.attributes.normal.getY(i)) < 0.3 ? 0xd38550 : y > 0 ? 0x6b6560 : 0x2b2e31,
    )
      .convertSRGBToLinear()
      .multiplyScalar(0.54 + hash(i));
    color.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  geo.computeVertexNormals();
  const fragments = metal(scene, geo, 640);
  // Upload only the torn edge temperature and original paint. The lip,
  // fasteners and enamel stripe are fixed in the spinning panel's frame.
  const state = new T.InstancedBufferAttribute(new Float32Array(fragments.instanceMatrix.count * 2), 2);
  geo.setAttribute('tear', state.setUsage(T.DynamicDrawUsage));
  fragments.material.roughness = 0.41;
  fragments.material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 tear; varying vec2 condition; varying vec3 sheet; varying float lip;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        condition=tear;
        sheet=position;
        lip=1.-smoothstep(.2,.76,abs(normal.y));`,
      );
    shader.fragmentShader =
      'varying vec2 condition; varying vec3 sheet; varying float lip;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        if(condition.y!=0.){
          float top=smoothstep(-.1,.2,sheet.y)*(1.-lip);
          vec3 paint=condition.y<0. ? vec3(.017,.093,.31) : vec3(.35,.025,.009);
          float band=1.-smoothstep(.06,.104,abs(sheet.x+.115));
          float bolt=length(abs(sheet.xz)-vec2(.28,.21));
          diffuseColor.rgb=mix(diffuseColor.rgb,paint,top*band);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012),top*(1.-smoothstep(.052,.081,bolt)));
          diffuseColor.rgb+=vec3(.44,.38,.29)*top*(1.-smoothstep(.017,.045,bolt));
        }
        float hot=condition.x*lip*(.36+.64*smoothstep(-.34,.38,sheet.x));
        totalEmissiveRadiance+=vec3(2.6,.61*hot,.05*hot)*hot;`,
      );
  };
  // Six flats around a narrow shank. A single short-lived batch replaces
  // the two smallest chips in a heavy salvo, including their shadow pass.
  const profile = [
    [0, -0.7], [0.19, -0.7], [0.24, -0.58], [0.24, 0.18],
    [0.49, 0.18], [0.49, 0.55], [0.39, 0.65], [0, 0.65],
  ].map(([radius, y]) => new T.Vector2(radius, y));
  const bolts = metal(scene, new T.LatheGeometry(profile, 6).toNonIndexed(), 96, 0xcc925e);
  bolts.geometry.computeVertexNormals();
  bolts.material.roughness = 0.35;
  return {
    hulk,
    crown,
    panels,
    fragments,
    bolts,
    cruiser,
    tank,
    remains,
    structures,
    solids: [
      ...hulk,
      crown,
      panels,
      fragments,
      bolts,
      cruiser,
      tank,
      ...Object.values(remains),
      ...Object.values(structures).flat(),
    ],
  };
}
