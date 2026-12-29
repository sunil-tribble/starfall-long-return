// A wind-scoured plain above the tide. Three worn approaches point back
// to the deployments. Only the escarpment outside the grid breaks rank.
const T = globalThis.THREE;

// Cleaved amber veins. Share a single faceted mesh across the rim and
// shade its buried foot separately from the translucent fracture.
function amber() {
  const geo = new T.CylinderGeometry(0.08, 0.28, 1, 5, 4).toNonIndexed();
  const { position } = geo.attributes;
  const colors = [];
  const palette = [[0.04, 0.03, 0.02], [0.17, 0.08, 0.03], [0.55, 0.18, 0.03],
    [1.1, 0.45, 0.06], [1.4, 0.99, 0.41]];
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i) + 0.5, ring = Math.round(h * 4);
    const scale = [1, 0.9, 1, 1.33, 0.38][ring];
    const x = position.getX(i) * scale;
    position.setXYZ(i, x, h - 0.22 + x * 0.43, position.getZ(i) * scale);
    colors.push(...palette[ring]);
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function steppe(size, field, ramp) {
  const mid = size / 2;
  const outside = (x, z) => Math.max(-x, -z, x - size, z - size);
  function height(x, z) {
    const swell = 0.164 + 0.072 * field(0.112 * x, 0.1 * z);
    const distance = outside(x, z);
    if (distance <= 0) return swell;
    const ridge = field(x * 0.086, z * 0.094);
    const cut = field(x * 0.31, z * 0.43);
    const bank = ramp(0, 12, distance * (0.67 + ridge * 0.93));
    return swell + bank * (0.8 + 3.7 * ridge + 1.9 * ramp(0.38, 0.61, cut))
      + ramp(11, 37, distance) * (3 + 11 * field(z * 0.045, x * 0.075));
  }

  function surface(x, z) {
    const u = x - mid, v = z - mid;
    const radius = Math.hypot(u, v);
    const reach = Math.max(-v, 0.5 * v + 0.8660254 * Math.abs(u));
    const across = Math.sqrt(Math.max(0, radius * radius - reach * reach));
    const cloud = field(0.082 * x + 5, 0.1 * z);
    const drift = field(0.08 * x, z * 0.32 + x * 0.127 + 1.4 * cloud);
    const fleck = field(x * 0.75, z * 0.7);
    const path = (1 - ramp(0.7, 4.8, across + 2.4 * drift)) * (1 - ramp(12, 27, radius));
    const sand = 0.42 * cloud + 0.47 * drift + 0.21 * fleck + 0.53 * path;
    const shelf = ramp(-4, 5, outside(x, z) + 3 * cloud);
    return [sand, shelf, 0.71 + 0.26 * cloud + 0.21 * fleck];
  }
  function map(canvas) {
    const ctx = canvas.getContext('2d'), n = canvas.width;
    const pixels = ctx.createImageData(n, n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const [sand, shelf, light] = surface(i * size / n, j * size / n);
        const value = light * (1 - 0.6 * shelf);
        pixels.data.set([(33 + 39 * sand) * value, (46 + 14 * sand) * value, 52 * value, 255], (j * n + i) * 4);
      }
    ctx.putImageData(pixels, 0, 0);
  }

  function scatter(scene, { patches, crag, fronds, maps, contact }, noise) {
    const floor = scene.userData.surfaceHeight;
    const stone = patches(scene, crag(), new T.MeshStandardMaterial({
      vertexColors: true, map: maps[6], normalMap: maps[7], roughness: 0.87,
      color: new T.Color().setRGB(1.4, 1.75, 2.2),
    }));
    const grass = patches(scene, fronds(), new T.MeshStandardMaterial({
      vertexColors: true, side: T.DoubleSide, roughness: 0.88,
    }));
    const veins = patches(scene, amber(), new T.MeshStandardMaterial({
      vertexColors: true, roughness: 0.3, metalness: 0.17,
    }));
    // Group chips with each spire and plant the sheltered, inward face.
    // Keep the entire footprint of every outcrop off traversable ground.
    for (let i = 0; i < size * 2; i++) {
      const side = i % 4, sign = side < 2 ? -1 : 1;
      const along = (noise(i, 1) - 0.5) * (size + 12);
      for (let j = 0; j < 6; j++) {
        const w = j < 2 ? 0.83 + noise(i, j + 30) * 2.5 : 0.21 + noise(i, j + 39) * 0.6;
        const out = sign * (mid + 1.5 * w + 4 * noise(i, j + 12));
        const a = along + 5.6 * noise(i, j + 41) - 2.8;
        const x = mid + (side % 2 ? out : a), z = mid + (side % 2 ? a : out);
        const h = w * (0.68 + noise(i, j + 64) * 1.06);
        stone.add(x, floor(x, z) - 0.23 * h, z, w, h, w * 0.74, a * 0.2, 0.08,
          j ? 0x8a8f99 : 0xbc9666);
        contact.mark(x, z, 1.5 * w, 0.67);
        if (j < 2) continue;
        const spread = 0.73;
        const inset = sign * Math.min(w, Math.abs(out) - mid - spread);
        const px = side % 2 ? x - inset : x, pz = side % 2 ? z : z - inset;
        grass.add(px, floor(px, pz) - 0.04, pz, spread, w, spread, a, 0, j % 2 ? 0xc99843 : 0x9b934d);
        if (noise(i, 82) < 0.72 || outside(x, z) < 1.6) continue;
        for (let k = -2; k <= 2; k++) {
          const reach = (1.3 + noise(i * j, k) * 2.9) / (1 + 0.47 * Math.abs(k));
          const bx = x + 0.35 * k, bz = z + 0.22 * k;
          veins.add(bx, floor(bx, bz), bz, reach * 0.54, reach, reach * 0.54,
            0.9 + noise(i, 77), k * 0.29, 0xfff3cc);
        }
      }
    }
    stone.finish();
    grass.finish();
    veins.finish();
  }

  function material(maps, contact) {
    const mat = new T.MeshStandardMaterial({ map: maps[0], roughness: 0.89 });
    mat.onBeforeCompile = (sh) => {
      const inputs = {
        dune: maps[2], strata: maps[6], basalt: maps[8], grit: maps[10],
        occlusion: contact.texture, span: contact.span, middle: mid,
      };
      for (const [name, value] of Object.entries(inputs)) sh.uniforms[name] = { value };
      sh.vertexShader = 'attribute vec4 biome; varying vec4 soil; varying vec3 bed;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsoil=biome; bed=position;');
      sh.fragmentShader =
        'varying vec4 soil; varying vec3 bed; uniform sampler2D dune,strata,basalt,grit,occlusion; uniform float span,middle;\n' +
        sh.fragmentShader.replace('#include <map_fragment>', ground).replace('#include <normal_fragment_maps>', relief);
    };
    return mat;
  }
  return { steppe: true, height, surface, map, material, scatter };
}

const ground = `
  vec2 p=bed.xz;
  vec2 coord=vUv+.046*sin(vUv.yx*3.6)+.014*sin(vUv.yx*9.1);
  vec4 slate=texture2D(map,coord*1.36);
  vec4 dust=texture2D(dune,coord*.81+.12*slate.rg);
  vec4 cracks=texture2D(basalt,mat2(.8,.6,-.6,.8)*coord*1.1);
  float sand=smoothstep(.34,.87,soil.x+.31*(dust.a-.41)+.3*(slate.a-.52));
  float gritValue=texture2D(grit,coord*4.8).b-.5;
  vec3 dark=vec3(.035,.043,.039)+slate.rgb*.39;
  vec3 ochre=vec3(.046,.043,.035)+dust.rgb*vec3(.38,.48,.54);
  vec3 ground=mix(dark,ochre,sand);
  vec3 layers=texture2D(strata,vec2(.142*(p.x+p.y),.28*bed.y+.04*p.x)).rgb;
  ground=mix(ground,layers*vec3(.58,.68,.94),soil.y);
  float stone=cracks.a-.502;
  ground*=soil.z*(.82+.53*cracks.g+.42*gritValue+.67*stone);
  float cut=.0;
  vec2 d=p-middle;
  float r=length(d);
  float aa=max(.005,.58*length(fwidth(p)));
  if(r<13.) {
    // A half-buried bronze sun compass. The channels are
    // engraved into the material, so wheels meet a continuous plane.
    float a=atan(d.x,-d.y+.00001);
    float sector=.52359878;
    float theta=mod(a+sector,2.*sector)-sector;
    vec2 q=vec2(cos(theta),abs(sin(theta)))*r;
    float major=step(.0,cos(3.*a));
    float tip=q.y+mix(.242,.147,major)*q.x-1.37;
    float spoke=1.-smoothstep(.043-aa,.043+aa,abs(tip));
    float hoop=min(abs(r-6.78),abs(r-7.17));
    float hub=min(abs(r-1.47),abs(r-1.71));
    float rim=1.-smoothstep(.043-aa,.043+aa,min(hoop,hub));
    float ray=1.-smoothstep(.028-aa,.028+aa,q.y);
    float ticks=1.-smoothstep(.053-aa,.053+aa,abs(sin(a*24.))*.29);
    float mark=max(max(spoke,ray)*smoothstep(1.38,1.74,r),max(rim,ticks*step(6.8,r)*step(r,7.15)));
    mark+=.19*step(tip,0.)*step(theta,0.)*smoothstep(1.65,1.86,r);
    float patina=smoothstep(.17,.52,cracks.g+.32*slate.a-.25*dust.a)*(1.-smoothstep(7.9,12.7,r));
    cut=min(1.,mark)*patina;
    ground*=1.-.26*patina*(1.-smoothstep(7.2,7.75,r));
    ground=mix(ground,vec3(.234,.14,.045),cut*.85);
  }
  float ao=texture2D(occlusion,(p+24.)/span).r;
  diffuseColor.rgb*=ground*ao;
`;

const relief = `
  float depth=(mix(.065*slate.a,.082*dust.a,sand)+.019*stone+.004*gritValue-.013*cut)
    *(1.-smoothstep(.004,.015,length(fwidth(coord))));
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 u=cross(dy,normal),v=cross(normal,dx);
  normal=normalize(normal-(u*dFdx(depth)+v*dFdy(depth))/max(dot(dx,u),1e-8));
`;
