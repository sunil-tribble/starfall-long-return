// Stage coordinates are metres on deck and hull spans outside. Each rigid
// assembly shares one draw, including its recessed lights and metal fittings.
const T = globalThis.THREE;
const { PI, sin, cos } = Math;
export const tau = PI * 2;
export const hands = [-1, 1];
export const lerp = (a, b, f) => a + (b - a) * f;
export function smooth(start, end, f) {
  const q = Math.min(1, Math.max(0, (f - start) / (end - start)));
  return q * q * (3 - 2 * q);
}
export function seeded(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function mount(parent, obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
export const group = (parent, ...position) => mount(parent, new T.Group(), ...position);
export const ink = 0x101925,
  steel = 0x52616b,
  iron = 0x26313e,
  silver = 0xa8b7bf,
  cream = 0xe3e4d7,
  clay = 0xac5236,
  brass = 0xcd8747,
  orange = 0xe46827,
  indigo = 0x17619a,
  red = 0xb23424,
  teal = 0x147579,
  cyan = -0x61dfff,
  gold = -0xffac42,
  white = -0xf2ecd3,
  signal = -0xff4526;
const up = new T.Vector3(0, 1, 0);

// The cast shares one surface batch. White dielectric shells have a second
// polished lobe. Exposed steel and rubber stay single-layered. Keep the
// machining marks in each moving part's coordinates, independent of the set.
function lacquer(source) {
  return source
    .replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      vec2 face = local.xy + local.z * vec2(-.58,.74);
      vec2 tint = texture2D(weathering,face*1.2).rg;
      float steel = smoothstep(.19,.58,skin.y);
      float shell = smoothstep(.18,.55,dot(diffuseColor.rgb,vec3(.25,.64,.11))) * (1.-steel);
      vec2 brush = face*vec2(.86,19.2) + vec2(.23,tint.r*.003);
      float wear = texture2D(weathering,brush).r;
      float polish = sin(1670.*face.y+4.*tint.x) * (1.-smoothstep(.5,3.,fwidth(face.y)*1670.));
      float tool = smoothstep(.54,.85,wear);
      // Oxide appears under enamel chips and along milling tracks. Sample
      // in local coordinates so marks move with the bearings as they turn.
      vec3 grain = texture2D(weathering,face*4.7).rgb;
      vec3 scuff = texture2D(weathering,face*14.1 + .014*grain.rg).rgb;
      float oxide=smoothstep(.52,.715,.35*tint.r+.37*grain.g+.28*scuff.b);
      float edge = clamp(length(fwidth(normalize(vNormal)))*7.,0.,1.);
      float chip=smoothstep(.49,.84,oxide+.21*edge*tool);
      vec3 glaze=mix(vec3(.39,.453,.52),vec3(.85,.87,.86),grain.r);
      diffuseColor.rgb*=mix(vec3(1.),glaze,shell);
      diffuseColor.rgb*=.85+.18*scuff.b+.13*grain.g-.16*tool;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.087,.07,.054),chip*shell*.86);
      diffuseColor.rgb=mix(diffuseColor.rgb,max(diffuseColor.rgb,vec3(.11,.077,.046)),.56*steel*oxide);
    `,
    )
    .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=mix(skin.y,.72,chip*shell);')
    .replace(
      '#include <roughnessmap_fragment>',
      `
      float roughnessFactor=mix(.51,.265,steel)-.19*shell+.09*tool+.035*steel*polish+.12*(tint.r-.5)+.17*chip;
    `,
    )
    .replace(
      '#include <normal_fragment_maps>',
      `
      #include <normal_fragment_maps>
      float abrasion = .006*grain.g+.002*scuff.b+.009*chip;
      vec3 dx=dFdx(-vViewPosition), dy=dFdy(-vViewPosition);
      vec3 tx=cross(dy,normal),ty=cross(normal,dx);
      float area=dot(dx,tx);
      vec3 slope=dFdx(abrasion)*tx+dFdy(abrasion)*ty;
      normal=normalize(normal-.048*sign(area)*slope/max(1.e-8,abs(area)));
    `,
    )
    .replace(
      '#include <lights_physical_fragment>',
      `
      #include <lights_physical_fragment>
      material.clearcoat *= shell*(1.-chip);
      material.clearcoatRoughness += tool*.12;
    `,
    )
    .replace(
      '#include <output_fragment>',
      `
      // The upper gantry and the furnace below have sub-probe angular widths.
      // Integrate the line sources over the projected pixel footprint.
      vec3 sight = normalize(vViewPosition);
      vec3 ref = inverseTransformDirection(reflect(-sight, normal), viewMatrix);
      float fresnel = pow(1.-clamp(dot(normal,sight),0.,1.),4.);
      float strip = ref.y-.65-.18*ref.z;
      float width = .022+min(.19,fwidth(strip))+.036*roughnessFactor;
      float rail = .031/width*exp(-pow(abs(strip)/width,2.));
      float hot = exp(-32.*abs(ref.y+.22-.14*ref.x))*max(0.,-ref.x);
      float baffle = smoothstep(.08,.22,abs(sin(7.*atan(ref.x,ref.z))));
      vec3 light = vec3(.51,.73,.95)*rail*baffle+vec3(.82,.23,.05)*hot;
      outgoingLight += (.075+.28*steel+.24*shell+.48*fresnel)*light;
      outgoingLight = mix(outgoingLight,3.4*diffuseColor.rgb,skin.x);
      #include <output_fragment>`,
    );
}

export function coating(probe, grain, carapace = false) {
  const Material = carapace ? T.MeshPhysicalMaterial : T.MeshStandardMaterial;
  const mat = new Material({
    vertexColors: true,
    // Geometry carries its material family in `finish`.  Keep the material
    // itself neutral: giving every painted surface a fallback metalness was
    // what made cloth, paper, and ceramic read as the same tin casting.
    roughness: 0.56,
    metalness: 0,
    envMap: probe,
    envMapIntensity: carapace ? 0.92 : 0.66,
  });
  if (carapace) mat.setValues({ clearcoat: 0.74, clearcoatRoughness: 0.14 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.weathering = grain;
    shader.vertexShader =
      `
      attribute vec2 finish;
      varying vec2 skin;
      varying vec3 local;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      skin=finish; local=position;
    `,
      );
    shader.fragmentShader =
      `
      varying vec2 skin;
      varying vec3 local;
      uniform sampler2D weathering;
    ` + shader.fragmentShader;
    if (carapace) {
      shader.fragmentShader = lacquer(shader.fragmentShader);
      return;
    }
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 plane=local.xy+local.z*vec2(-.61,.76);
      vec2 n=texture2D(weathering,plane*1.65).rg;
      vec2 m=texture2D(weathering,plane*7.7+.29*n.r).rg;
      vec2 fine=texture2D(weathering,plane*31.7+vec2(7.3,2.1)).rg;
      float metal=smoothstep(.08,.48,skin.y);
      float pit=smoothstep(.69,.86,n.g)*smoothstep(.47,.8,m.g);
      float coat=clamp(.78+.29*n.r+.12*m.r-.24*pit,.64,1.15);
      float seam=texture2D(weathering,plane*14.3+vec2(1.2*m.y,.56*n.x)).r;
      float brushed=.5+.5*sin((local.x*.74-local.z*.39)*91.+fine.r*9.);
      float scratch=smoothstep(.63,.79,seam)*smoothstep(.38,.71,fine.g)*brushed;
      float chalk=smoothstep(.78,.95,fine.r)*smoothstep(.14,.61,n.g);
      // Metals keep directional abrasion and oxide in their recesses.  The
      // non-metal branch is a much quieter fibre/grit breakup, so a close
      // suit reads as layered fabric and enamel rather than a single alloy.
      diffuseColor.rgb*=mix(coat*(.91+.13*fine.g),1.,skin.x);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.55,.38,.24),scratch*.24*metal);
      diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.79,.86,.87),chalk*.11*(1.-metal));
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(
        mix(.52+.19*(fine.g-.5)+.12*pit+.09*seam,
            .31+.17*(m.g-.5)+.18*pit+.12*scratch,
            metal),
        .17,.83);
    `,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `
      #include <metalnessmap_fragment>
      metalnessFactor=skin.y*.9;
    `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      totalEmissiveRadiance+=3.8*skin.x*diffuseColor.rgb;
    `,
      );
  };
  mat.customProgramCacheKey = () => (carapace ? 'exoframe' : 'deck');
  return mat;
}

const box = new T.BoxGeometry(),
  round = new T.SphereGeometry(1, 30, 16);
const axes = new T.Euler();
function chamfer(w, h, d, r) {
  // Split each face into the centre panel and a short bevel along every edge.
  const geo = new T.BoxGeometry(w, h, d, 3, 3, 3);
  const p = geo.attributes.position,
    n = geo.attributes.normal;
  const v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const a = Math.abs(x) > 0.4 * w,
      b = Math.abs(y) > 0.4 * h,
      c = Math.abs(z) > 0.4 * d;
    v.set(a ? Math.sign(x) : 0, b ? Math.sign(y) : 0, c ? Math.sign(z) : 0).normalize();
    p.setXYZ(
      i,
      Math.sign(x) * (w * 0.5 - r) + v.x * r,
      Math.sign(y) * (h * 0.5 - r) + v.y * r,
      Math.sign(z) * (d * 0.5 - r) + v.z * r,
    );
    n.setXYZ(i, v.x, v.y, v.z);
  }
  return geo;
}

export function parts(stage) {
  const points = [],
    normals = [],
    colors = [],
    finish = [],
    indices = [];
  const tint = new T.Color(),
    world = new T.Matrix4(),
    normal = new T.Matrix3();
  const v = new T.Vector3(),
    quat = new T.Quaternion(),
    scale = new T.Vector3();
  function add(geo, c, x, y, z, rotation, w = 1, h = 1, d = 1, metal) {
    const base = points.length / 3,
      { position: p, normal: n } = geo.attributes;
    const paint = Math.abs(c);
    // r147 decodes setHex automatically in the linear workflow.
    tint.setHex(paint);
    if (T.ColorManagement.legacyMode) tint.convertSRGBToLinear();
    const spec =
      metal ??
      (paint === brass ? 0.85 : paint === steel || paint === silver ? 0.67 : paint === iron ? 0.53 : 0);
    if (rotation?.isQuaternion) quat.copy(rotation);
    else if (rotation) quat.setFromEuler(axes.set(...rotation));
    else quat.identity();
    world.compose(v.set(x, y, z), quat, scale.set(w, h, d));
    normal.getNormalMatrix(world);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(world);
      points.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(normal).normalize();
      normals.push(v.x, v.y, v.z);
      colors.push(tint.r, tint.g, tint.b);
      finish.push(c < 0 ? 1 : 0, spec);
    }
    for (let i = 0; i < (geo.index?.count ?? p.count); i++)
      indices.push(base + (geo.index ? geo.index.getX(i) : i));
  }
  function block(c, x, y, z, w, h, d, r = 0, rot) {
    if (r) add(chamfer(w, h, d, Math.min(r, 0.46 * w, 0.46 * h, 0.46 * d)), c, x, y, z, rot);
    else add(box, c, x, y, z, rot, w, h, d);
  }
  const dome = (c, x, y, z, w, h, d, rot) => add(round, c, x, y, z, rot, w, h, d);
  function tube(c, x, y, z, r, h, top = r, rot, count = 24) {
    add(new T.CylinderGeometry(top, r, h, count), c, x, y, z, rot);
  }
  function rim(c, x, y, z, r, d, rot, arc = tau, bands = 48) {
    add(new T.TorusGeometry(r, d, 8, bands, arc), c, x, y, z, rot);
  }
  function rod(c, a, b, r, top = r, count = 10) {
    const start = new T.Vector3(...a),
      dir = new T.Vector3(...b).sub(start);
    const h = dir.length();
    start.addScaledVector(dir, 0.5);
    tube(c, start.x, start.y, start.z, r, h, top, quat.setFromUnitVectors(up, dir.normalize()), count);
  }
  function hose(c, points, r, count = 18) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    add(new T.TubeGeometry(path, count, r, 8, false), c, 0, 0, 0);
  }
  // Smooth loft about Y, each section gives [height,x-radius,z-radius,
  // fore/aft shift,x-shift]. Use close pairs of rings for rolled seams.
  function loft(c, rows, count = 24, metal) {
    const p = [],
      ix = [];
    rows.forEach(([y, w, d, z = 0, x = 0], k) => {
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count,
          j = count * k + i,
          next = count * k + ((i + 1) % count);
        p.push(x + w * sin(a), y, d * cos(a) + z);
        if (k) ix.push(j - count, next - count, next, next, j, j - count);
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    add(geo, c, 0, 0, 0, null, 1, 1, 1, metal);
  }
  function build(parent, x = 0, y = 0, z = 0) {
    const geo = new T.BufferGeometry();
    for (const [key, data, size] of [
      ['position', points, 3],
      ['normal', normals, 3],
      ['color', colors, 3],
      ['finish', finish, 2],
    ])
      geo.setAttribute(key, new T.Float32BufferAttribute(data, size));
    geo.setIndex(indices);
    const obj = mount(parent, new T.Mesh(geo, stage.skin), x, y, z);
    obj.castShadow = obj.receiveShadow = true;
    return obj;
  }
  return { add, block, dome, tube, rim, rod, hose, loft, build };
}

export function paint(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new T.CanvasTexture(canvas);
  map.encoding = T.sRGBEncoding;
  map.anisotropy = 4;
  return map;
}

export function label(parent, text, x, y, z, w, h, color = '#c6e2de', size = 63) {
  const map = paint(512, 96, (g) => {
    g.fillStyle = color;
    g.font = 'bold ' + size + 'px monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 256, 49, 500);
  });
  const mat = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  return mount(parent, new T.Mesh(new T.PlaneGeometry(w, h), mat), x, y, z);
}
