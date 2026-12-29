// A wind-scoured plain above the tide. Three worn approaches point back
// to the deployments. Only the escarpment outside the grid breaks rank.
import { shale } from './terrain-strand.js';
import { parts } from './terrain-assembly.js';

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

// Each road is framed by a pair of survey towers. Repeat the bronze sun
// compass from the plain, turned upright so it reads from a low orbit.
function beacon() {
  const b = parts(), slate = 0x374453, bronze = 0xbf803c, glow = -0xffb23e;
  b.tube(0, 1.6, 0, 2.86, 4.8, slate, 2, 8);
  b.tube(0, 4, 0, 2.1, .38, bronze, 2.1, 8);
  b.tube(0, 6.6, 0, 1.68, 5, 0x495866, .92, 8);
  b.tube(0, 9, 0, 1.12, .5, bronze, 1.27, 8);
  b.tube(0, 9.16, 0, 1.28, .1, glow, 1.28, 8);
  for (const sign of [-1, 1]) {
    b.box(sign * 1.72, 6, 0, .54, 6.6, .96, slate, .14 * sign);
    b.rod([0, 4.2, sign * 1.67], [0, 8.96, sign * .94], .15, glow);
    b.box(sign * 2.19, 3, 0, .76, 4.3, 1.46, 0x242d37);
  }
  b.hoop(0, 11.21, 0, 2.04, .24, bronze, 0);
  b.hoop(0, 11.21, 0, 1.8, .083, glow, 0);
  b.tube(0, 10.25, 0, .34, 2.1, bronze, .16, 6);
  b.box(0, 11.21, 0, .86, .86, .86, glow, Math.PI / 4);
  const shape = b.mesh();
  const { color, lamp } = shape.attributes;
  for (let i = 0; i < color.count; i++)
    if (lamp.getX(i)) color.setXYZ(i, 4, 1.6, .27);
  return shape;
}

export function steppe(size, field, ramp) {
  const mid = size / 2, apron = 16;
  // A two-tile survey puts both the plain and the surrounding range in
  // 16-bit index buffers. The shader carries the sub-tile stone relief.
  const pitch = 2, cells = (size + 2 * apron) / pitch;
  const roadScale = Math.max(1, size / 176);
  const outside = (x, z) => Math.max(-x, -z, x - size, z - size);
  function across(x, z) {
    const u = Math.abs(x - mid), v = z - mid;
    return v < -.57735027 * u ? u : Math.abs(.5 * u - .8660254 * v);
  }
  function height(x, z) {
    const swell = 0.164 + 0.072 * field(0.112 * x, 0.1 * z);
    const distance = outside(x, z);
    if (distance <= 0) return swell;
    const u = .8 * x - .6 * z, v = .6 * x + .8 * z;
    const ridge = field(.084 * u, .057 * v);
    const cut = field(x * .31, z * .43);
    // Continue the approaches through the towers, cutting into the ridge.
    const pass = distance < 26 ? (1 - ramp(5, 13, across(x, z))) * (1 - ramp(11, 26, distance)) : 0;
    const bank = ramp(0, 14, distance * (.62 + ridge * .94)) * (1 - .95 * pass);
    const spur = field(.026 * x + ridge * .21, .035 * z);
    const peak = 1 - (2 * field(.011 * u + .07 * ridge, .018 * v + .34 * spur) - 1) ** 2;
    return swell + bank * (.8 + 3.7 * ridge + 1.9 * ramp(.38, .61, cut) * (1 - ramp(8, 27, distance)))
      + ramp(8, 35, distance) * (1.4 + 16 * spur * spur)
      + ramp(28, 96, distance) * (5 + 32 * peak ** 6 * (.42 + .74 * spur)) * (1 - ramp(95, 320, distance));
  }

  function surface(x, z) {
    const cloud = field(.048 * x + 5, .051 * z);
    const drift = field(.087 * x, z * .24 + x * .092 + 1.5 * cloud);
    const fleck = field(x * .55, z * .48);
    const edge = outside(x, z);
    const path = (1 - ramp(2.8, 7.4, across(x, z) / roadScale + 2.1 * drift)) * (1 - ramp(9, 17, edge));
    const sand = .48 * cloud + .42 * drift + .16 * fleck + .6 * path;
    const shelf = ramp(-5, 4, edge + 3 * cloud) * (1 - path);
    const light = (.63 + .36 * cloud + .22 * fleck) * (1 - .44 * ramp(3, 52, edge));
    return [sand, shelf, light, path];
  }

  // Unroll one square skirt around the entire survey. Its first row shares
  // every position, normal and material weight with the playable grid. Let
  // the row pitch grow only beyond that seam, out past the widest overview.
  function horizon() {
    const rows = 80, width = cells * 4;
    const geo = new T.PlaneGeometry(1, 1, width, rows);
    const { position, normal, uv } = geo.attributes;
    const biome = new Float32Array(4 * position.count);
    for (let j = 0; j <= rows; j++) {
      const reach = pitch * Math.expm1(j * .05) / .05;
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
        for (let t = 3; t <= 48; t *= 2) {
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
  const stride = size + 2 * apron + 1;
  const caps = new Float32Array(stride * stride);
  const cell = (x, z) => x + apron + (z + apron) * stride;
  function clearance(x, z) {
    const d = outside(x, z);
    if (d <= 0 || d >= apron) return height(x, z);
    return Math.max(height(x, z), caps[cell(Math.round(x), Math.round(z))]);
  }
  function scatter(scene, { patches, fronds, maps, contact }, noise) {
    const floor = scene.userData.surfaceHeight;
    const stone = patches(scene, shale(), new T.MeshStandardMaterial({
      vertexColors: true, map: maps[6], normalMap: maps[7], roughness: 0.87,
      color: new T.Color().setRGB(1.4, 1.75, 2.2),
    }));
    const grass = patches(scene, fronds(8), new T.MeshStandardMaterial({
      vertexColors: true, side: T.DoubleSide, roughness: 0.88,
    }));
    const veins = patches(scene, amber(), new T.MeshStandardMaterial({
      vertexColors: true, roughness: 0.3, metalness: 0.17,
    }));
    const towers = patches(scene, beacon(), new T.MeshStandardMaterial({
      vertexColors: true, roughness: .53, metalness: .32,
    }));
    for (const [dx, dz] of [[0, -1], [.8660254, .5], [-.8660254, .5]]) {
      for (const lateral of [-8, 8]) {
        // Intersect the offset road shoulders with the square rim.
        const along = dx ? (mid + 8 - Math.sign(dx) * lateral * dz) / Math.abs(dx) : mid + 8;
        const x = mid + dx * along + lateral * dz, z = mid + dz * along - lateral * dx;
        towers.add(x, floor(x, z) - 1, z, 1, 1, 1, Math.atan2(dx, dz), 0, 0xffffff);
        contact.mark(x, z, 4, .78);
      }
    }
    // Group chips with each spire and plant the sheltered, inward face.
    // Keep the entire footprint of every outcrop off traversable ground.
    for (let i = 0; i < size * 1.5; i++) {
      const side = i % 4, sign = side < 2 ? -1 : 1;
      const along = (noise(i, 1) - 0.5) * (size + 12);
      for (let j = 0; j < 6; j++) {
        const w = j < 2 ? 0.83 + noise(i, j + 30) * 2.5 : 0.21 + noise(i, j + 39) * 0.6;
        const out = sign * (mid + 1.5 * w + 4 * noise(i, j + 12));
        const a = along + 5.6 * noise(i, j + 41) - 2.8;
        const x = mid + (side % 2 ? out : a), z = mid + (side % 2 ? a : out);
        if (across(x, z) < 5 + w) continue;
        const h = w * (0.68 + noise(i, j + 64) * 1.06);
        stone.add(x, floor(x, z) - 0.23 * h, z, w, h, w * 0.74, a * 0.2, 0.08,
          j ? 0x8a8f99 : 0xbc9666);
        contact.mark(x, z, 1.5 * w, 0.67);
        if (j < 2) continue;
        const spread = 0.73;
        const inset = sign * Math.min(w, Math.abs(out) - mid - spread);
        const px = side % 2 ? x - inset : x, pz = side % 2 ? z : z - inset;
        grass.add(px, floor(px, pz) - 0.04, pz, spread, w, spread, a, 0, j % 2 ? 0xc99843 : 0x9b934d);
        if (noise(i, 82 + j) < 0.84 || outside(x, z) < 1.6) continue;
        for (let k = -2; k <= 2; k++) {
          const reach = (1.3 + noise(i * j, k) * 2.9) / (1 + 0.47 * Math.abs(k));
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
    towers.finish(trace);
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
  // Bound the camera probe with the maximum swell, bank, spur and crest.
  // The towers and all other rim scenery sit well below the high range.
  const ceiling = .236 + 6.4 + 17.4 + 5 + 32 * 1.16;
  return { steppe: true, apron, cells, horizon, clearance, ceiling, height, surface, map, material, scatter };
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
  // Old bronze rails flank the three roads. Project from the same axes
  // as the survey so erosion and packed wheel beds follow each formation.
  if(soil.w>.0 && r>7.) {
    float along=max(-d.y,.5*d.y+.8660254*abs(d.x));
    float across=(d.y<-.57735027*abs(d.x) ? abs(d.x) : abs(.5*abs(d.x)-.8660254*d.y))/roadScale;
    float fade=smoothstep(7.,8.3,r)*soil.w;
    float line=1.-smoothstep(.055-aa,.055+aa,abs(across-3.04));
    float joint=abs(fract(along*.45)-.5);
    float ties=(1.-smoothstep(.065-aa,.065+aa,abs(across-2.7)))*step(.16,joint);
    float slot=abs(abs(across-1.34)-.56);
    rut=fade*wear*(1.-smoothstep(.08,.28+aa,slot+.16*(dust.a-.48)));
    cut=fade*wear*(1.-smoothstep(.18,.46,aa))*max(line,ties);
    ground*=1.-.43*rut;
    ground=mix(ground,vec3(.186,.11,.047),cut);
  }
  aa/=scale;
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
  diffuseColor.rgb*=ground*ao;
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
  float range=max(abs(d.x),abs(d.y))-middle;
  float veil=smoothstep(12.,167.,range);
  vec3 vapor=vec3(.043,.071,.104)+vec3(.088,.074,.065)*smoothstep(10.,62.,bed.y);
  outgoingLight=mix(outgoingLight,vapor,veil*.63);
  #include <output_fragment>
`;
