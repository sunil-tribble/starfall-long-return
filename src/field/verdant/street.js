import { territorySurface } from '../territory-surface.js';
import { apronSurface } from '../apron.js';
import { parts } from '../terrain-assembly.js';
import { loadModel } from '../cargo.js';
import { quay } from './quay.js';
import { pilotLight } from './harbor.js';
import { groundRain } from './ground.js';
// Verdant's street kit is authored in Blender, then baked here by material.
// The result is a proper inhabited market at cinematic distance without a
// draw-call per bolt, stall, lamp or cable.
const T = globalThis.THREE;
const TAU = Math.PI * 2;
const scratch = new T.Object3D();

const approachLamp = [7, 46.3, 0.14];
const marketLamps = [
  [7.0, 28.0, 0.22],
  [11.95, 30.7, -0.16],
  [7.0, 34.1, 0.16],
  [11.95, 36.8, -0.17],
  [7.0, 40.2, 0.2],
  [11.95, 42.9, -0.18],
  approachLamp,
];

function clone(template, name, x, z, yaw, scale, ctx) {
  const item = template.clone(true);
  item.name = 'Verdant ' + name;
  const { surfaceHeight, markContact } = ctx.field.scene.userData;
  item.position.set(x, surfaceHeight(x, z), z);
  // Yaw around world up. The template already rotates X by 90 degrees,
  // so setting Euler Y tips the entire kiosk onto its end.
  item.rotateOnWorldAxis(new T.Vector3(0, 1, 0), yaw);
  markContact(x, z, (name === 'StreetLamp' ? 0.61 : 1.75) * scale, 0.83);
  item.scale.setScalar(scale);
  return item;
}

function bucketMesh(items, target) {
  const buckets = new Map();
  for (const item of items) {
    item.updateWorldMatrix(true, true);
    item.traverse((node) => {
      if (!node.isMesh || !node.geometry?.attributes.position) return;
      const material = Array.isArray(node.material) ? node.material[0] : node.material;
      if (!material) return;
      let geometry = node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
      geometry.applyMatrix4(node.matrixWorld);
      if (!geometry.attributes.normal) geometry.computeVertexNormals();
      const key = material.uuid;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = { material, position: [], normal: [] };
        buckets.set(key, bucket);
      }
      const position = geometry.attributes.position;
      const normal = geometry.attributes.normal;
      for (let i = 0; i < position.count; i++) {
        bucket.position.push(position.getX(i), position.getY(i), position.getZ(i));
        bucket.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
      }
      geometry.dispose();
    });
  }
  const result = [];
  for (const bucket of buckets.values()) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(bucket.position, 3));
    geometry.setAttribute('normal', new T.Float32BufferAttribute(bucket.normal, 3));
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, bucket.material);
    mesh.name = 'Verdant welded street / ' + (bucket.material.name || 'alloy');
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    target.add(mesh);
    result.push(mesh);
  }
  return result;
}

export function wetPromenade(ctx, group) {
  const { start, end, width, center } = quay;
  const segments = 32;
  const { surfaceHeight: height = ctx.height, surfaceMaps } = ctx.field?.scene.userData ?? {};
  // Match the basin grid to keep the pavement above its bed at grade changes.
  const pitch = 0.5;
  const first = Math.ceil((center(0) - width / 2 + quay.sway) / pitch) * pitch;
  const last = Math.floor((center(0) + width / 2 - quay.sway) / pitch) * pitch;
  const cols = 2 + (last - first) / pitch;
  const rows = Math.ceil((end - start) / pitch);
  const geometry = new T.PlaneGeometry(width, end - start, cols, rows);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const row = Math.floor(i / (cols + 1)),
      col = i % (cols + 1);
    const z = Math.min(end, start + row * pitch);
    const mid = center(z);
    const x = col === 0 ? mid - width / 2 : col === cols ? mid + width / 2 : first + (col - 1) * pitch;
    position.setXYZ(i, x, height(x, z) + 0.019, z);
    uv.setXY(i, x - mid, z - start);
  }
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const aprons = ctx.field?.scene.userData.aprons;
  const pavement = new T.Mesh(
    geometry,
    new T.MeshPhysicalMaterial({
      color: new T.Color(0x465155).convertSRGBToLinear(),
      map: surfaceMaps?.[10] ?? null,
      metalness: 0.22,
      roughness: 0.64,
      clearcoat: 0.24,
      clearcoatRoughness: 0.28,
      envMap: ctx.env ?? null,
      envMapIntensity: 0.43,
    }),
  );
  pavement.material.onBeforeCompile = (shader) => {
    shader.uniforms.rain = groundRain;
    shader.uniforms.aprons = { value: aprons };
    shader.uniforms.casting = { value: surfaceMaps[9] };
    shader.fragmentShader =
      apronSurface + territorySurface(shader, ctx.field?.scene.userData.territory) +
      'uniform float rain; uniform sampler2D casting;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        vec2 tile=vec2(vUv.x/.84,vUv.y/.73);
        vec2 dist=abs(fract(tile+.5)-.5);
        vec2 filterWidth=max(vec2(.002),fwidth(tile)*.54);
        vec2 joints=1.-smoothstep(.011-filterWidth,.011+filterWidth,dist);
        float seam=max(joints.x,joints.y);
        float edge=abs(vUv.x);
        float aa=max(.002,.59*fwidth(vUv.x));
        float drain=1.-smoothstep(.067-aa,.067+aa,abs(edge-1.47));
        float slots=1.-smoothstep(.22-filterWidth.y*9.,.22+filterWidth.y*9.,abs(fract(tile.y*9.)-.5));
        vec4 grit=texture2D(map,vUv*.44);
        float patina=texture2D(map,vUv*.071).a;
        float water=rain*smoothstep(.26,.65,.73*patina+.27*grit.a);
        float stripe=1.-smoothstep(.018-aa,.018+aa,abs(edge-1.28));
        float marker=1.-smoothstep(.086-aa,.086+aa,abs(edge-1.18));
        float tab=1.-smoothstep(.069-filterWidth.y,.069+filterWidth.y,abs(dist.y-.21));
        // Mud drifts across the leading edge and collects against the drains.
        float gritHeight=texture2D(casting,vUv*.31).a-.48;
        float grain=grit.b-.5+.62*gritHeight;
        float ends=min(vUv.y,${(end - start).toFixed(2)}-vUv.y);
        float rim=min(1.69-edge,ends);
        float silt=1.-smoothstep(.01,.49,rim+.53*grain+.43*(patina-.49));
        float paint=(stripe+.72*tab*marker)*smoothstep(-.24,.17,grain);
        float groove=1.-smoothstep(.009,.062+aa,min(dist.x,dist.y));
        float socket=length(dist-vec2(.068));
        float bolt=1.-smoothstep(.016-aa,.016+aa,socket);
        float well=1.-smoothstep(.038-aa,.038+aa,socket);
        float scuff=texture2D(map,vUv*vec2(1.52,.078)).b-.5;
        float rut=1.-smoothstep(.01,.19,abs(edge-.43)+.15*scuff);
        diffuseColor.rgb*=.74+.45*patina+1.04*grain+.44*scuff-.38*rut;
        diffuseColor.rgb*=(1.-.59*seam-.21*groove)*(1.-.63*drain-.24*drain*slots);
        diffuseColor.rgb+=vec3(.22,.127,.036)*paint;
        diffuseColor.rgb*=1.-.86*well;
        diffuseColor.rgb+=vec3(.18,.15,.11)*bolt;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.069,.044,.023)*max(.18,.91+2.9*grain),.83*silt);
        float relief=.008*grain-.019*seam-.009*groove-.016*well+.013*bolt-.025*drain+.009*slots*drain;
        float alloy=.22;
        vec2 station=vUv+vec2(${center(0).toFixed(3)},${start.toFixed(3)});
        station.x+=${quay.sway.toFixed(3)}*sin(station.y*.43);
        layApron(station,1.,grit.b,aa,diffuseColor.rgb,totalEmissiveRadiance,relief,alloy);
        #ifdef HAS_DOMAIN
          vec4 domain=texture2D(domainMap,station*domainUV.x+domainUV.y);
          settlement(station,domain,grit.b,aa,0.,1.,diffuseColor.rgb,totalEmissiveRadiance,relief,alloy);
        #endif
        float species=aprons[0].z;
        if(species>.5 && distance(aprons[0].xy,station)<10.) {
          float tip=${(end - start).toFixed(3)}-vUv.y;
          float border=min(1.71-edge,tip);
          if(species>1.5){
            border=min(border,tip-.66*edge);
            border=min(border,1.65-edge+.09*course(tip,1.5));
          }else{
            border=min(1.61-edge+.108*sin(6.*tip),tip-.15-.108*cos(vUv.x*8.)-.11*edge*edge);
            border+=.15*grain;
          }
          if(border<0.) discard;
          float band=seamWidth(border-.096,.026,aa);
          diffuseColor.rgb*=.39+.61*smoothstep(.03,.29,border);
          totalEmissiveRadiance+=band*(species>1.5 ? vec3(.68,.34,.09):vec3(.29,.042,.012));
          relief+=band*.025;
        }
        diffuseColor.rgb*=1.-.44*water;
      `,
        )
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=alloy;')
        .replace(
          '#include <roughnessmap_fragment>',
          `
        float roughnessFactor=mix(.66+.14*grain-.19*rut,.174,water)+.17*seam+.16*silt;
      `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 r1=cross(dy,normal),r2=cross(normal,dx);
        float det=dot(dx,r1);
        normal=normalize(abs(det)*normal-sign(det)*(dFdx(relief)*r1+dFdy(relief)*r2));
      `,
        );
  };
  pavement.name = 'Lantern Quay rain-polished pedestrian street';
  // A vertical sole ray can only hit its grid row. Include the neighboring
  // rows for edge ties and the shorter final strip, in the original face order.
  const cast = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0));
  const hits = [];
  pavement.userData.contact = (x, z) => {
    const row = Math.floor((z - start) / pitch);
    const { start: first, count } = geometry.drawRange;
    geometry.setDrawRange(Math.max(0, row - 1) * cols * 6, 3 * cols * 6);
    try {
      cast.ray.origin.set(x, 32, z);
      hits.length = 0;
      return cast.intersectObject(pavement, false, hits)[0];
    } finally {
      geometry.setDrawRange(first, count);
    }
  };
  pavement.receiveShadow = true;
  group.add(pavement);

  const curbMaterial = new T.MeshStandardMaterial({ color: 0x172f35, metalness: 0.9, roughness: 0.24 });
  const inlayMaterial = new T.MeshStandardMaterial({
    color: 0x075f74,
    emissive: 0x0cced8,
    emissiveIntensity: 1.45,
    metalness: 0.45,
    roughness: 0.2,
  });
  const curbs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), curbMaterial, segments * 2);
  const inlays = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), inlayMaterial, segments * 2);
  curbs.name = 'Lantern Quay machined drainage curbs';
  inlays.name = 'Lantern Quay wet-wayfinding inlays';
  let count = 0;
  for (let i = 0; i < segments; i++) {
    const z0 = start + ((end - start) * i) / segments;
    const z1 = start + ((end - start) * (i + 1)) / segments;
    const z = (z0 + z1) * 0.5,
      length = Math.hypot(z1 - z0, center(z1) - center(z0));
    const yaw = Math.atan2(center(z1) - center(z0), z1 - z0);
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1;
      const x = center(z) + side * (width * 0.5 - 0.04);
      // Some maps place a second mining apron along the quay. Leave room
      // for the worker's hull and the ends of the raised curb.
      if (ctx.nodes?.some((node) => Math.hypot(node.x - x, node.z - z) < 2.3)) continue;
      if (aprons?.[0].z > 0 && Math.hypot(x - aprons[0].x, z - aprons[0].y) < 9.6) continue;
      const rise = height(x, z1) - height(x, z0);
      scratch.position.set(x, height(x, z) - 0.04, z);
      scratch.rotation.set(-Math.atan2(rise, length), yaw, 0, 'YXZ');
      scratch.scale.set(0.105, 0.22, length * 0.51);
      scratch.updateMatrix();
      curbs.setMatrixAt(count, scratch.matrix);
      // Seat the luminous strip in the curb's top face, even on a slope.
      scratch.translateY(0.11);
      scratch.scale.set(0.025, 0.014, length * 0.44);
      scratch.updateMatrix();
      inlays.setMatrixAt(count++, scratch.matrix);
    }
  }
  curbs.count = inlays.count = count;
  curbs.instanceMatrix.needsUpdate = inlays.instanceMatrix.needsUpdate = true;
  curbs.castShadow = curbs.receiveShadow = true;
  group.add(curbs, inlays);
  return [pavement.material, inlayMaterial];
}

function makeSignAtlas(count) {
  const cols = 4,
    rows = Math.ceil(count / cols),
    tileW = 256,
    tileH = 144;
  const canvas = document.createElement('canvas');
  canvas.width = cols * tileW;
  canvas.height = rows * tileH;
  const g = canvas.getContext('2d');
  const labels = [
    'MOSS / TEA',
    'LANTERN',
    'NOVA RAMEN',
    'QUIET FISH',
    'METRO 7',
    'RIVER GLASS',
    'BLOOM LAB',
    'NIGHT ORCHID',
  ];
  const hues = ['#38ecff', '#ff578f', '#ffc35a', '#75ffbd', '#6dc6ff', '#ff7fe0', '#d0ff72', '#7fd5ff'];
  for (let i = 0; i < count; i++) {
    const x = (i % cols) * tileW,
      y = Math.floor(i / cols) * tileH,
      hue = hues[i % hues.length];
    const bg = g.createLinearGradient(x, y, x + tileW, y + tileH);
    bg.addColorStop(0, '#031720');
    bg.addColorStop(1, i % 2 ? '#210616' : '#052534');
    g.fillStyle = bg;
    g.fillRect(x, y, tileW, tileH);
    g.strokeStyle = hue;
    g.lineWidth = 4;
    g.shadowBlur = 18;
    g.shadowColor = hue;
    g.strokeRect(x + 7, y + 7, tileW - 14, tileH - 14);
    g.shadowBlur = 0;
    g.globalAlpha = 0.22;
    g.strokeStyle = '#d8ffff';
    for (let row = 22; row < tileH - 9; row += 13) {
      g.beginPath();
      g.moveTo(x + 12, y + row);
      g.lineTo(x + tileW - 12, y + row);
      g.stroke();
    }
    g.globalAlpha = 1;
    const cx = x + 39,
      cy = y + 50;
    g.strokeStyle = hue;
    g.fillStyle = hue;
    g.lineWidth = 5;
    g.shadowBlur = 12;
    g.shadowColor = hue;
    // An original illustrated emblem per stall: leaf, lantern, steam bowl,
    // fish, rail diamond, glass droplet, bloom and orbital fruit.
    const kind = i % 8;
    if (kind === 0) {
      g.beginPath();
      g.ellipse(cx, cy, 12, 24, -0.5, 0, TAU);
      g.stroke();
      g.beginPath();
      g.moveTo(cx - 8, cy + 14);
      g.lineTo(cx + 9, cy - 15);
      g.stroke();
    }
    if (kind === 1) {
      g.strokeRect(cx - 12, cy - 17, 24, 31);
      g.beginPath();
      g.moveTo(cx - 7, cy - 23);
      g.lineTo(cx + 7, cy - 23);
      g.stroke();
      g.fillRect(cx - 3, cy - 8, 6, 15);
    }
    if (kind === 2) {
      g.beginPath();
      g.arc(cx, cy + 7, 17, 0, Math.PI);
      g.stroke();
      g.beginPath();
      g.moveTo(cx - 21, cy + 9);
      g.lineTo(cx + 21, cy + 9);
      g.stroke();
      g.beginPath();
      g.arc(cx - 6, cy - 7, 6, Math.PI, TAU);
      g.arc(cx + 7, cy - 12, 7, Math.PI, TAU);
      g.stroke();
    }
    if (kind === 3) {
      g.beginPath();
      g.moveTo(cx - 21, cy);
      g.quadraticCurveTo(cx, cy - 18, cx + 18, cy);
      g.quadraticCurveTo(cx, cy + 18, cx - 21, cy);
      g.stroke();
      g.fillRect(cx + 8, cy - 3, 5, 5);
    }
    if (kind === 4) {
      g.rotate(Math.PI / 4);
      g.strokeRect(cx - 15, cy - 15, 30, 30);
      g.rotate(-Math.PI / 4);
      g.fillRect(cx - 3, cy - 3, 6, 6);
    }
    if (kind === 5) {
      g.beginPath();
      g.moveTo(cx, cy - 23);
      g.bezierCurveTo(cx + 22, cy + 5, cx + 11, cy + 24, cx, cy + 26);
      g.bezierCurveTo(cx - 11, cy + 24, cx - 22, cy + 5, cx, cy - 23);
      g.stroke();
    }
    if (kind === 6) {
      for (let k = 0; k < 7; k++) {
        const a = (k * TAU) / 7;
        g.beginPath();
        g.ellipse(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, 8, 4, a, 0, TAU);
        g.stroke();
      }
      g.fillRect(cx - 3, cy - 3, 6, 6);
    }
    if (kind === 7) {
      g.beginPath();
      g.arc(cx, cy, 22, 0, TAU);
      g.stroke();
      g.beginPath();
      g.arc(cx, cy, 7, 0, TAU);
      g.fill();
    }
    g.shadowBlur = 8;
    g.font = '700 19px ui-monospace, monospace';
    g.textBaseline = 'middle';
    g.fillText(labels[i], x + 78, y + 51);
    g.shadowBlur = 0;
    g.globalAlpha = 0.62;
    g.font = '600 10px ui-monospace, monospace';
    g.fillText('VERDANT QUAY // ALL HOURS', x + 79, y + 86);
    g.globalAlpha = 1;
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace ?? undefined;
  texture.anisotropy = 4;
  return { texture, cols, rows };
}

function marketSigns(ctx, group, anchors) {
  const { texture, cols, rows } = makeSignAtlas(anchors.length);
  const position = [],
    normal = [],
    uv = [];
  const frame = [],
    brace = [];
  const frameMaterial = new T.MeshStandardMaterial({ color: 0x122f38, metalness: 0.9, roughness: 0.23 });
  const glowMaterial = new T.MeshStandardMaterial({
    color: 0x264c57,
    emissive: 0x21ddea,
    emissiveIntensity: 1.1,
    metalness: 0.72,
    roughness: 0.18,
  });
  for (let i = 0; i < anchors.length; i++) {
    const a = anchors[i],
      ground = ctx.height(a.x, a.z),
      y = ground + a.y;
    const rightX = Math.cos(a.yaw),
      rightZ = -Math.sin(a.yaw);
    const normalX = Math.sin(a.yaw),
      normalZ = Math.cos(a.yaw);
    const w = a.w,
      h = a.h,
      x = a.x + normalX * 0.016,
      z = a.z + normalZ * 0.016;
    const corners = [
      [x - rightX * w * 0.5, y - h * 0.5, z - rightZ * w * 0.5],
      [x + rightX * w * 0.5, y - h * 0.5, z + rightZ * w * 0.5],
      [x + rightX * w * 0.5, y + h * 0.5, z + rightZ * w * 0.5],
      [x - rightX * w * 0.5, y + h * 0.5, z - rightZ * w * 0.5],
    ];
    const col = i % cols,
      row = Math.floor(i / cols);
    const u0 = col / cols,
      u1 = (col + 1) / cols,
      v0 = 1 - (row + 1) / rows,
      v1 = 1 - row / rows;
    for (const n of [0, 1, 2, 0, 2, 3]) {
      position.push(...corners[n]);
      normal.push(normalX, 0, normalZ);
    }
    uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
    // Sign frames are ground connected: twin posts, top/bottom rails, and a
    // short service brace toward the stall rather than a floating hologram.
    for (const side of [-1, 1]) {
      frame.push([
        a.x + rightX * w * 0.53 * side,
        ground + (y - h * 0.5 - ground) * 0.5,
        a.z + rightZ * w * 0.53 * side,
        0.055,
        (y - h * 0.5 - ground) * 0.5,
        0.055,
        0,
      ]);
    }
    for (const vertical of [-1, 1])
      frame.push([a.x, y + vertical * h * 0.54, a.z, w * 0.56, 0.05, 0.055, a.yaw]);
    brace.push([a.x - normalX * 0.2, ground + 0.26, a.z - normalZ * 0.2, 0.045, 0.25, 0.045, 0]);
  }
  const signGeometry = new T.BufferGeometry();
  signGeometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  signGeometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
  signGeometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const signs = new T.Mesh(signGeometry, new T.MeshBasicMaterial({ map: texture, toneMapped: false }));
  signs.name = 'Lantern Quay illustrated neon storefront atlas';
  group.add(signs);
  for (const [records, material, name] of [
    [frame, frameMaterial, 'street-grounded sign frames'],
    [brace, glowMaterial, 'sign service lights'],
  ]) {
    const instances = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), material, records.length);
    instances.name = 'Lantern Quay ' + name;
    for (let i = 0; i < records.length; i++) {
      const [x, y, z, sx, sy, sz, yaw] = records[i];
      scratch.position.set(x, y, z);
      scratch.rotation.set(0, yaw, 0);
      scratch.scale.set(sx, sy, sz);
      scratch.updateMatrix();
      instances.setMatrixAt(i, scratch.matrix);
    }
    instances.instanceMatrix.needsUpdate = true;
    instances.castShadow = instances.receiveShadow = true;
    group.add(instances);
  }
  return [signs.material, glowMaterial];
}

// Build the frames and the suspended spans from the same saddles. The
// end posts land on the ceramic caps of the two authored utility gates.
const gates = [
  ['UtilityGate', 12.15, 27, 0, 0.72],
  ['UtilityGate', 12.1, 44, Math.PI, 0.58],
];

function serviceCables(ctx, group, stalls) {
  const { surfaceHeight: floor, markContact, surfaceMaps } = ctx.field.scene.userData;
  const b = parts(),
    steel = 0x61737a,
    dark = 0x293238,
    brass = 0xca8033,
    rim = 0xb6b4a4;
  const anchors = [gates[0], [null, 12.15, 32, 0, 0.64], [null, 12.15, 39.6, 0, 0.64], gates[1]];
  const tops = anchors.map(([gate, x, z, , scale]) => {
    const ground = floor(x, z),
      y = ground + 2.72;
    const post = 1.35 * scale;
    b.box(x, y - 0.12, z, 2 * post + 0.21, 0.12, 0.19, dark);
    b.box(x, y - 0.04, z, 2 * post + 0.17, 0.046, 0.21, steel);
    for (const side of [-1, 1]) {
      const foot = x + side * post,
        socket = x + side * 0.42;
      const lo = gate ? ground + 1.72 * scale : floor(foot, z) - 0.09;
      if (!gate) markContact(foot, z, 0.46, 0.83);
      b.box(foot, (lo + y) / 2, z, 0.103, y - lo, 0.13, steel);
      b.box(foot, lo + 0.059, z, 0.235, 0.17, 0.24, dark);
      b.box(foot, lo + 0.17, z, 0.165, 0.07, 0.19, brass);
      b.rod([foot, y - 0.66, z], [x + side * 0.32, y - 0.16, z], 0.053, steel);
      b.rod([foot, lo + 0.27, z], [foot, y - 0.54, z], 0.075, dark);
      b.box(foot, y - 0.12, z, 0.22, 0.28, 0.26, steel);
      b.box(foot, y + 0.033, z, 0.18, 0.037, 0.21, brass);
      b.box(socket, y, z, 0.17, 0.16, 0.39, dark);
      for (const end of [-1, 1]) b.box(socket, y + 0.03, z + end * 0.128, 0.14, 0.148, 0.045, rim);
      b.box(socket, y + 0.091, z, 0.089, 0.022, 0.107, brass);
    }
    b.box(x, y - 0.026, z, 0.45, 0.17, 0.26, dark);
    for (let i = -2; i <= 2; i++) b.box(x + i * 0.076, y + 0.07, z, 0.042, 0.046, 0.21, steel);
    b.box(x, y - 0.132, z - 0.114, 0.27, 0.036, 0.042, -0xffac49);
    return new T.Vector3(x, y, z);
  });
  for (const offset of [-0.42, 0.42, -0.29]) {
    const wire = offset === -0.29;
    const points = [];
    for (let i = 1; i < tops.length; i++) {
      for (let j = i === 1 ? 0 : 1; j <= 8; j++) {
        const p = tops[i - 1].clone().lerp(tops[i], j / 8);
        p.x += offset;
        p.y -= (wire ? 0.106 : 0) + (wire ? 0.38 : 0.22) * Math.sin((j * Math.PI) / 8);
        points.push(p);
        if (!wire && j === 4) b.box(p.x, p.y, p.z, 0.091, 0.096, 0.146, brass);
      }
    }
    b.part(
      new T.TubeGeometry(new T.CatmullRomCurve3(points), 48, wire ? 0.013 : 0.03, 6, false),
      wire ? -0x389eba : dark,
      0,
      0,
      0,
    );
  }
  for (const [, x, z, , s] of stalls) {
    const y = floor(x, z) + 2.49 * s;
    const roof = (a, h, c, w, d, tint) =>
      b.box(x + a * s, y + h * s, z + c * s, w * s, 0.047 * s, d * s, tint);
    for (const side of [-1, 1]) {
      roof(0.09, 0.012, side * 0.594, 1.63, 1.143, side < 0 ? steel : 0x485860);
      roof(0.09, 0.047, side * 1.13, 1.7, 0.042, rim);
      roof(-0.55, 0.048, side * 0.55, 0.19, 0.98, brass);
    }
    roof(0.37, 0.058, 0.48, 0.78, 0.87, dark);
    for (let i = 0; i < 6; i++) roof(0.37, 0.106, 0.159 + i * 0.127, 0.66, 0.057, steel);
    roof(0.33, 0.054, -0.59, 0.87, 0.72, 0x394850);
    roof(0.56, 0.104, -0.83, 0.31, 0.084, rim);
  }
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    map: surfaceMaps[9],
    roughness: 0.56,
    metalness: 0.38,
    envMap: ctx.env,
    envMapIntensity: 0.43,
  });
  metal.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float lamp; varying float diode;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ndiode=lamp;');
    shader.fragmentShader =
      'varying float diode;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
        float grit=texture2D(map,vUv*.72).a;
        diffuseColor.rgb*=.39+1.19*grit;
      `,
        )
        .replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*diode*1.5;
      `,
        );
  };
  const frame = new T.Mesh(b.mesh().toNonIndexed(), metal);
  frame.name = 'Quay suspended service span and market roofs';
  frame.castShadow = frame.receiveShadow = true;
  group.add(frame);
  if (ctx.mission === 1) {
    // The final fixture guards the player's ferry approach. Keep it below
    // the descending hull and inside the former lamp socket at the curb.
    const [x, z, yaw] = approachLamp;
    const signal = pilotLight(ctx.field.roster[0].unit.faction);
    signal.scale(0.38, 0.81, 0.38).rotateY(yaw).translate(x, floor(x, z), z);
    const light = new T.Mesh(signal, metal);
    light.name = 'Quay approach light';
    light.castShadow = light.receiveShadow = true;
    markContact(x, z, 0.48, 0.83);
    group.add(light);
  }
}

export async function street(ctx) {
  const group = new T.Group();
  group.name = 'Verdant street life and resource infrastructure';
  ctx.scene.add(group);
  const loaded = await loadModel(new URL('./street-kit.glb', import.meta.url).href);
  const templates = new Map(
    loaded.scene.children
      .filter((node) =>
        /^(StreetLamp|MarketStall|TramShelter|UtilityGate)$/.test(node.name),
      )
      .map((node) => [node.name, node]),
  );
  const stalls = (ctx.layout?.stalls ?? [])
    .filter(({ x, z }) => x < 9.4 && z > 28 && z < 43)
    .slice(0, 6)
    .map(({ z }, i) => [
      'MarketStall',
      12.36 + (i % 2 ? 0.11 : -0.08),
      z,
      Math.PI * 0.5,
      0.61 + (i % 3) * 0.04,
    ]);
  const plan = [
    ...marketLamps
      .filter((lamp) => ctx.mission !== 1 || lamp !== approachLamp)
      .map(([x, z, yaw]) => ['StreetLamp', x, z, yaw, 0.79]),
    ['TramShelter', 13.45, 34.7, Math.PI * 0.5, 0.59],
    ['TramShelter', 13.42, 41.7, Math.PI * 0.5, 0.57],
    ...gates,
    ...stalls,
  ];
  const authored = [];
  for (const [name, x, z, yaw, scale] of plan) {
    const template = templates.get(name);
    if (template) authored.push(clone(template, name, x, z, yaw, scale, ctx));
  }
  const meshes = bucketMesh(authored, group);
  const emissives = new Set();
  for (const mesh of meshes) {
    const material = mesh.material;
    if (material?.emissive) emissives.add(material);
  }
  serviceCables(ctx, group, stalls);
  const animated = wetPromenade(ctx, group);
  const signAnchors = [29.0, 32.5, 36.0, 39.5, 43.0].map((z, i) => ({
    x: 11.42 + (i % 2 ? 0.12 : -0.06),
    z,
    yaw: -Math.PI * 0.5,
    y: 2.14 + (i % 3) * 0.1,
    w: 0.9,
    h: 0.5,
  }));
  animated.push(...marketSigns(ctx, group, signAnchors));
  for (const material of animated) if (material?.emissive) emissives.add(material);
  const lights = [];
  for (const [x, z, hex] of [
    [8.2, 31.8, 0x25dffc],
    [10.6, 37.4, 0xff3c8a],
    [8.4, 43.8, 0xffbd55],
    [10.9, 47.6, 0x3dffab],
  ]) {
    const light = new T.PointLight(hex, 0, 4.8, 2);
    light.position.set(x, ctx.height(x, z) + 2.1, z);
    group.add(light);
    lights.push(light);
  }
  function update(t = 0, camera, mode = 'battle') {
    const night = ctx.weather.darkness > 0.4;
    for (let i = 0; i < lights.length; i++)
      lights[i].intensity = (night ? 1.28 : 0.12) * (0.78 + 0.22 * Math.sin(t * 1.35 + i * 1.8));
    let i = 0;
    for (const material of emissives)
      material.emissiveIntensity = (night ? 1 : 0.22) * (1.13 + 0.19 * Math.sin(t * 1.64 + i++));
    // An orbit shot owns the high-altitude skyline; the close, grounded street
    // only appears when the camera can resolve its hand-built detail.
    group.visible = mode !== 'orbit';
  }
  return { group, update, dispose: () => group.removeFromParent() };
}
