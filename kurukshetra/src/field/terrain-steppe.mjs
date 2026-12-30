// A wind-scoured plain above the tide. Six causeways converge on a
// bronze compass. Only the escarpment outside the grid breaks rank.
import { shale } from './terrain-strand.mjs';
import { parts } from './terrain-assembly.mjs';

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

// The six arches and their counterweights are one instanced assembly.
// The brass keystones repeat the compass divisions on the plain.
function gate() {
  const b = parts(), slate = 0x374453, bronze = 0xb27a3c, glow = -0xffb23e;
  for (const sign of [-1, 1]) {
    const x = sign * 11;
    b.tube(x, .9, 0, 3.84, 7.8, slate, 2.55, 8);
    b.tube(x, 4.8, 0, 2.6, .52, bronze, 2.6, 8);
    b.tube(x, 8, 0, 2.16, 6.1, 0x495866, 1.4, 8);
    b.tube(x, 11, 0, 1.6, .75, bronze, 1.82, 8);
    b.tube(x, 11.2, 0, 1.83, .16, glow, 1.83, 8);
    b.box(x + sign * 1.76, 8.2, 0, 1, 12, 1.88, slate, .12 * sign);
    // The two pylons, tension stays and sun disk read as a silhouette
    // against the saddle from across the plain.
    const pylon = sign * 14;
    b.tube(pylon, 7.5, 0, 1.22, 17, slate, .51, 6);
    b.tube(pylon, 16.5, 0, .72, 1.1, bronze, .51, 6);
    b.tube(pylon, 19.2, 0, .38, 4.8, glow, .04, 6);
    b.rod([pylon, 16, 0], [sign * 7, 19.6, 0], .16, bronze);
    b.rod([pylon, 16, 0], [x, 10, 0], .32, slate);
    for (const side of [-1, 1]) {
      b.rod([x, 5, side * 2.13], [x, 10.9, side * 1.42], .21, glow);
      b.rod([x + sign * 1.9, 4, side * 1.31], [x - sign * 1.76, 16.8, side * .5], .37, bronze);
    }
  }
  b.hoop(0, 11, 0, 11, .88, slate, 0, Math.PI);
  b.hoop(0, 11, 0, 10.16, .18, glow, 0, Math.PI);
  b.hoop(0, 11, 0, 11.98, .32, bronze, 0, Math.PI);
  for (let i = -10; i <= 10; i++) {
    const a = i * Math.PI / 24, major = i % 4 === 0;
    b.box(-11.5 * Math.sin(a), 11 + 11.5 * Math.cos(a), 0,
      major ? .96 : .35, major ? 3.4 : 1.75, 2.1, major ? bronze : 0x646a70, a);
  }
  b.box(0, 22, 0, 2.68, 2.68, 2.4, slate, Math.PI / 4);
  b.box(0, 22, 0, 1.58, 1.58, 2.6, glow, Math.PI / 4);
  b.hoop(0, 24.75, 0, 2.3, .24, bronze, 0);
  b.tube(0, 25.1, 0, .32, 5.5, bronze, .08, 6);
  b.box(0, 24.75, 0, 1.2, 1.2, 1.2, glow, Math.PI / 4);
  const shape = b.mesh();
  const { color, lamp } = shape.attributes;
  for (let i = 0; i < color.count; i++)
    if (lamp.getX(i)) color.setXYZ(i, 4, 1.6, .27);
  return shape;
}

export function steppe(size, field, ramp) {
  const mid = size / 2, apron = 36;
  // Keep the survey and mountain range in 16-bit index buffers. Both
  // field boundaries land directly on grid lines, even at the causeways.
  const pitch = 6, cells = (size + 2 * apron) / pitch;
  const stride = cells + 3, survey = new Float32Array(stride * stride);
  const roadScale = 2.28, archScale = 1.38;
  const outside = (x, z) => Math.max(-x, -z, x - size, z - size);
  // One continuous mesh. Sample the same normal-generation grid, including
  // its one-cell border, without a patch search for every vehicle and wheel.
  function sample(x, z) {
    const u = (x + apron) / pitch, v = (z + apron) / pitch;
    if (u < 0 || v < 0 || u >= cells || v >= cells) return height(x, z);
    const i = Math.floor(u), j = Math.floor(v);
    const a = u - i, b = v - j, p = (j + 1) * stride + i + 1;
    // Three's PlaneGeometry splits the cell along a + b = 1.
    return a + b <= 1
      ? survey[p] * (1 - a - b) + survey[p + 1] * a + survey[p + stride] * b
      : survey[p + stride + 1] * (a + b - 1) + survey[p + stride] * (1 - a) + survey[p + 1] * (1 - b);
  }
  // One nearest texel describes both faces of a survey cell. The last
  // coefficient only contributes on the far side of the shared diagonal.
  // Bilinear texture filtering would place the hull off the rendered bed.
  function bindSurface(scene, material) {
    const data = new Float32Array(cells * cells * 4);
    for (let j = 0, k = 0; j < cells; j++) {
      for (let i = 0; i < cells; i++) {
        const p = (j + 1) * stride + i + 1;
        const a = survey[p], b = survey[p + 1], c = survey[p + stride], d = survey[p + stride + 1];
        data[k++] = a;
        data[k++] = b - a;
        data[k++] = c - a;
        data[k++] = a - b - c + d;
      }
    }
    const map = new T.DataTexture(data, cells, cells, T.RGBAFormat, T.FloatType);
    map.needsUpdate = true;
    material.addEventListener('dispose', () => map.dispose());
    scene.userData.heightMap = map;
    scene.userData.surfaceShader = `
      uniform highp sampler2D heightMap;
      float surfaceHeight(vec2 position) {
        vec2 g=(position+${apron}.)/${pitch}.;
        vec4 k=texture2D(heightMap,(floor(g)+.5)/${cells}.);
        vec2 f=fract(g);
        return k.x+dot(k.yz,f)+k.w*max(f.x+f.y-1.,0.);
      }
    `;
  }
  function across(x, z) {
    const u = Math.abs(x - mid), v = Math.abs(z - mid);
    return Math.min(u, Math.abs(.5 * u - .8660254 * v));
  }
  function height(x, z) {
    const swell = 0.164 + 0.072 * field(0.112 * x, 0.1 * z);
    const distance = outside(x, z);
    if (distance <= 0) return swell;
    const u = .5 * x - .375 * z, v = .375 * x + .5 * z;
    const ridge = field(.084 * u, .057 * v);
    const cut = field(x * .31, z * .43);
    // Continue the approaches through the towers, cutting into the ridge.
    const pass = distance < 70 ? (1 - ramp(10, 30, across(x, z))) * (1 - ramp(35, 70, distance)) : 0;
    const bank = ramp(0, 19, distance * (.62 + ridge * .94)) * (1 - .95 * pass);
    const spur = field(.016 * x + ridge * .21, .022 * z);
    const peak = 1 - (2 * field(.011 * u + .07 * ridge, .018 * v + .34 * spur) - 1) ** 2;
    // A broken first range leaves gaps onto the colder, higher peaks.
    const spine = 1 - (2 * field(.006 * u, .011 * v - .21 * spur) - 1) ** 2;
    return swell + bank * (1.1 + 4.6 * ridge + 2.3 * ramp(.38, .61, cut) * (1 - ramp(8, 32, distance)))
      + ramp(14, 67, distance) * (2 + 22 * spur * spur) * (1 - pass)
      + ramp(48, 147, distance) * (7 + 46 * peak ** 5 * (.42 + .74 * spur)) * (1 - ramp(147, 285, distance))
      + ramp(147, 332, distance) * (24 + 95 * spine ** 6 * (.49 + .59 * spur)) * (1 - ramp(330, 780, distance));
  }

  function surface(x, z) {
    const cloud = field(.028 * x + 5, .032 * z);
    const drift = field(.054 * x, z * .14 + x * .062 + 1.5 * cloud);
    const fleck = field(x * .55, z * .48);
    const edge = outside(x, z);
    const path = (1 - ramp(3.3, 7.4, across(x, z) / roadScale + 1.8 * drift)) * (1 - ramp(27, 51, edge));
    const ring = 1 - ramp(3, 13, Math.abs(Math.hypot(x - mid, z - mid) - size * .23));
    const sand = .5 * cloud + .37 * drift + .16 * fleck + .6 * path + .28 * ring;
    const shelf = ramp(-5, 4, edge + 3 * cloud) * (1 - path);
    const light = (.63 + .36 * cloud + .22 * fleck) * (1 - .44 * ramp(3, 52, edge));
    return [sand, shelf, light, path];
  }

  // Unroll one square skirt around the entire survey. Its first row shares
  // every position, normal and material weight with the playable grid. Let
  // the row pitch grow only beyond that seam, out past the widest overview.
  function horizon() {
    const rows = 68, width = cells * 4;
    const geo = new T.PlaneGeometry(1, 1, width, rows);
    const { position, normal, uv } = geo.attributes;
    const biome = new Float32Array(4 * position.count);
    for (let j = 0; j <= rows; j++) {
      const reach = pitch * Math.expm1(j * .059) / .059;
      const half = mid + apron + reach;
      const step = pitch + .027 * reach;
      for (let i = 0; i <= width; i++) {
        const edge = Math.floor(i / cells) % 4;
        const offset = (i % cells - cells / 2) * (2 * half / cells);
        const x = mid + (edge === 0 ? offset : edge === 1 ? half : edge === 2 ? -offset : -half);
        const z = mid + (edge === 0 ? half : edge === 1 ? -offset : edge === 2 ? -half : offset);
        const dx = height(x - step, z) - height(x + step, z);
        const dz = height(x, z - step) - height(x, z + step);
        const k = 1 / Math.hypot(dx, 2 * step, dz), p = i + j * (width + 1);
        position.setXYZ(p, x, height(x, z), z);
        normal.setXYZ(p, dx * k, 2 * step * k, dz * k);
        uv.setXY(p, x * .142, -z * .142);
        const soil = surface(x, z);
        // The moving shadow atlas follows the formations. Bake the distant
        // ridges' fixed sun occlusion once so valleys retain their relief.
        const y = position.getY(p);
        let shade = 0;
        for (let t = 6; t <= 96; t *= 2) {
          const crest = height(x - t, z - t * 14 / 34);
          shade = Math.max(shade, (crest - y) / t);
        }
        soil[2] *= 1 - .65 * ramp(.35, .88, shade) * ramp(0, 8, reach);
        biome.set(soil, p * 4);
      }
    }
    geo.setAttribute('biome', new T.BufferAttribute(biome, 4));
    return geo;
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

  // Cache the rim's silhouette once. A low spectator orbit needs to clear
  // the caps of the rocks and the crystal spires, not just their roots.
  const width = size + 2 * apron + 1;
  const caps = new Float32Array(width * width);
  const cell = (x, z) => x + apron + (z + apron) * width;
  function clearance(x, z) {
    const d = outside(x, z);
    if (d <= 0 || d >= apron) return sample(x, z);
    return Math.max(sample(x, z), caps[cell(Math.round(x), Math.round(z))]);
  }
  function scatter(scene, { patches, fronds, maps, contact }, noise) {
    const floor = scene.userData.surfaceHeight;
    const stone = patches(scene, shale(), new T.MeshStandardMaterial({
      vertexColors: true, map: maps[6], normalMap: maps[7], roughness: 0.87,
      color: new T.Color().setRGB(1.4, 1.75, 2.2),
    }));
    const grass = patches(scene, fronds(6), new T.MeshStandardMaterial({
      vertexColors: true, side: T.DoubleSide, roughness: 0.88,
    }));
    const veins = patches(scene, amber(), new T.MeshStandardMaterial({
      vertexColors: true, roughness: 0.3, metalness: 0.17,
    }));
    const gates = patches(scene, gate(), new T.MeshStandardMaterial({
      vertexColors: true, roughness: .53, metalness: .32,
    }));
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3, dx = Math.sin(angle), dz = Math.cos(angle);
      const along = (mid + 18) / Math.max(Math.abs(dx), Math.abs(dz));
      const x = mid + dx * along, z = mid + dz * along;
      gates.add(x, floor(x, z), z, archScale, archScale, archScale, angle, 0, 0xffffff);
      for (const side of [-11, 11]) contact.mark(x + side * archScale * dz, z - side * archScale * dx, 7, .78);
    }
    // Spread a fixed number of outcrops around each edge. Jitter each one
    // within its band to keep the long perimeter irregular without gaps.
    const bands = 80;
    for (let i = 0; i < bands * 4; i++) {
      const side = i % 4, sign = side < 2 ? -1 : 1;
      const along = ((Math.floor(i / 4) + noise(i, 1)) / bands - .5) * (size + 16);
      for (let j = 0; j < 5; j++) {
        const w = j < 2 ? 1.51 + noise(i, j + 30) * 3.87 : 0.33 + noise(i, j + 39) * 0.89;
        const out = sign * (mid + 1.5 * w + 4 * noise(i, j + 12));
        const a = along + 5.6 * noise(i, j + 41) - 2.8;
        const x = mid + (side % 2 ? out : a), z = mid + (side % 2 ? a : out);
        if (across(x, z) < 8 + w) continue;
        const h = w * (0.84 + noise(i, j + 64) * 1.32);
        stone.add(x, floor(x, z) - 0.23 * h, z, w, h, w * 0.74, a * 0.2, 0.08,
          j ? 0x8a8f99 : 0xbc9666);
        contact.mark(x, z, 1.5 * w, 0.67);
        if (j < 2) continue;
        const spread = 0.73;
        const inset = sign * Math.min(w, Math.abs(out) - mid - spread);
        const px = side % 2 ? x - inset : x, pz = side % 2 ? z : z - inset;
        grass.add(px, floor(px, pz) - 0.04, pz, spread, w, spread, a, 0, j % 2 ? 0xc99843 : 0x9b934d);
        if (noise(i, 82 + j) < 0.84 || outside(x, z) < 1.6) continue;
        for (let k = -1; k <= 1; k++) {
          const reach = (1.9 + noise(i * j, k) * 4.2) / (1 + 0.47 * Math.abs(k));
          const bx = x + 0.35 * k, bz = z + 0.22 * k;
          veins.add(bx, floor(bx, bz), bz, reach * 0.54, reach, reach * 0.54,
            0.9 + noise(i, 77), k * 0.29, 0xfff3cc);
        }
      }
    }
    const box = new T.Box3(), matrix = new T.Matrix4();
    function trace(mesh) {
      mesh.geometry.computeBoundingBox();
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, matrix);
        const { min, max } = box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix);
        for (let x = Math.round(min.x); x <= Math.round(max.x); x++)
          for (let z = Math.round(min.z); z <= Math.round(max.z); z++) {
            const k = cell(x, z);
            caps[k] = Math.max(caps[k], max.y);
          }
      }
    }
    stone.finish(trace);
    grass.finish();
    veins.finish(trace);
    gates.finish(trace);
  }

  function material(maps, contact) {
    const mat = new T.MeshStandardMaterial({ map: maps[0], roughness: 0.89 });
    mat.onBeforeCompile = (sh) => {
      const inputs = {
        dune: maps[2], strata: maps[6], basalt: maps[8], grit: maps[10],
        occlusion: contact.texture, span: contact.span, middle: mid, roadScale,
      };
      for (const [name, value] of Object.entries(inputs)) sh.uniforms[name] = { value };
      sh.vertexShader = 'attribute vec4 biome; varying vec4 soil; varying vec3 bed;\n' +
        sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsoil=biome; bed=position;');
      sh.fragmentShader =
        'varying vec4 soil; varying vec3 bed; uniform sampler2D dune,strata,basalt,grit,occlusion; uniform float span,middle,roadScale;\n' +
        sh.fragmentShader.replace('#include <map_fragment>', ground)
          .replace('#include <normal_fragment_maps>', relief)
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=.89-.48*cut;')
          .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=.44*cut;')
          .replace('#include <output_fragment>', air);
    };
    return mat;
  }
  // The high range fades in more slowly than the near range fades out.
  // Their sum stays below the high crest plus the shelf and bank.
  const ceiling = .236 + 8 + 24 + 24 + 95 * 1.08;
  return { steppe: true, apron, cells, survey, sample, bindSurface, horizon, clearance, ceiling, height, surface, map, material, scatter };
}

const ground = `
  vec2 p=bed.xz;
  vec2 coord=vUv+.046*sin(vUv.yx*3.6)+.014*sin(vUv.yx*9.1);
  vec4 slate=texture2D(map,coord*1.36);
  vec4 dust=texture2D(dune,coord*.81+.12*slate.rg);
  vec4 cracks=texture2D(basalt,mat2(.8,.6,-.6,.8)*coord*1.1);
  float sand=smoothstep(.34,.87,soil.x+.31*(dust.a-.41)+.3*(slate.a-.52));
  float gritValue=texture2D(grit,coord*4.8).b-.5;
  vec3 dark=vec3(.023,.035,.042)+slate.rgb*.46;
  vec3 ochre=vec3(.046,.038,.029)+dust.rgb*vec3(.47,.56,.59);
  vec3 ground=mix(dark,ochre,sand);
  vec3 layers=texture2D(strata,vec2(.094*p.x+.069*p.y,.24*bed.y+.053*p.x-.066*p.y)).rgb;
  ground=mix(ground,layers*vec3(.41,.54,.84),soil.y);
  float stone=cracks.a-.502;
  ground*=soil.z*(.82+.53*cracks.g+.42*gritValue+.67*stone);
  float cut=.0;
  vec2 d=p-middle;
  float radius=length(d);
  float scale=max(1.,middle*.020);
  float r=radius/scale;
  float aa=max(.005,.58*length(fwidth(p)));
  float wear=smoothstep(.14,.51,cracks.g+.32*slate.a-.25*dust.a);
  float rut=0.;
  // Project all six approaches onto the nearest spoke of the compass.
  // Bronze joints stay flush with the ground beneath the running gear.
  if(soil.w>.0 && r>7.) {
    vec2 road=abs(d);
    float along=max(road.y,.5*road.y+.8660254*road.x);
    float across=min(road.x,abs(.5*road.x-.8660254*road.y))/roadScale;
    float edge=aa/roadScale;
    float fade=smoothstep(7.,8.3,r)*soil.w;
    float line=1.-smoothstep(.061-edge,.061+edge,abs(across-3.12));
    float joint=abs(fract((along+.31*across)*.28)-.5);
    float ties=(1.-smoothstep(.097-edge,.097+edge,abs(across-2.75)))*step(.13,joint);
    float paving=1.-smoothstep(2.66,3.25,across);
    float groove=1.-smoothstep(.017-.23*aa,.017+.23*aa,joint);
    float border=1.-smoothstep(.024-edge,.024+edge,abs(across-.56));
    float slot=abs(abs(across-1.34)-.56);
    rut=fade*wear*(1.-smoothstep(.08,.28+aa,slot+.16*(dust.a-.48)));
    cut=fade*wear*(1.-smoothstep(.18,.46,aa))*max(max(line,ties),.64*border);
    float slab=fade*paving*(1.-smoothstep(.12,.46,aa));
    ground*=1.-.43*rut-.28*slab*groove;
    ground=mix(ground,vec3(.186,.11,.047),cut);
  }
  aa/=scale;
  // A second, weathered brass circumference ties all six roads together.
  // Draw it in the bed so a shell impact or a tread can cross it cleanly.
  if(abs(r-23.)<1.) {
    float ring=abs(r-23.);
    float rail=1.-smoothstep(.026-aa,.026+aa,abs(ring-.51));
    float a=atan(d.x,d.y+.00001);
    float marks=1.-smoothstep(.052-aa,.052+aa,abs(sin(a*72.))*.32);
    float stamp=marks*(1.-smoothstep(.09,.19,abs(ring-.31)));
    float verge=wear*(1.-smoothstep(.48,.9,ring))*(1.-soil.w);
    float inlay=verge*max(rail,.65*stamp);
    cut=max(cut,inlay);
    ground=mix(ground*(1.-.24*verge),vec3(.218,.132,.05),.72*inlay);
  }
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
    float patina=wear*(1.-smoothstep(7.9,12.7,r));
    cut=max(cut,min(1.,mark)*patina);
    ground*=1.-.26*patina*(1.-smoothstep(7.2,7.75,r));
    ground=mix(ground,vec3(.234,.14,.045),cut*.85);
  }
  float ao=texture2D(occlusion,(p+24.)/span).r;
  // An oblique gate can reach the boundary of the contact map. Keep the
  // clamped edge texel from drawing a shadow through the mountain range.
  float range=max(abs(d.x),abs(d.y))-middle;
  diffuseColor.rgb*=ground*mix(ao,1.,smoothstep(18.,24.,range));
`;

const relief = `
  float depth=(mix(.065*slate.a,.082*dust.a,sand)+.019*stone+.004*gritValue-.013*cut-.026*rut)
    *(1.-smoothstep(.004,.015,length(fwidth(coord))));
  vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
  vec3 u=cross(dy,normal),v=cross(normal,dx);
  normal=normalize(normal-(u*dFdx(depth)+v*dFdy(depth))/max(dot(dx,u),1e-8));
`;

const air = `
  // The command camera can see far beyond the regular survey. Veil the
  // distant slopes gradually while keeping the live combat surface clear.
  float veil=smoothstep(12.,396.,range);
  float high=smoothstep(27.,122.,bed.y);
  vec3 vapor=mix(vec3(.029,.066,.108),vec3(.142,.174,.236),high);
  float snow=smoothstep(70.,105.,bed.y+13.*stone);
  outgoingLight+=snow*(vec3(.083,.069,.052)+outgoingLight*vec3(1.65,1.59,1.47));
  outgoingLight=mix(outgoingLight,vapor,veil*.64);
  vec3 dustLight=mix(vec3(.111,.074,.045),vec3(.047,.072,.106),veil);
  outgoingLight+=dustLight*smoothstep(40.,176.,range)*(1.-high)*(.59+.41*slate.g);
  #include <output_fragment>
`;
