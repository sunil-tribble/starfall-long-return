import { group, makeKit, signs } from '../models/palaces-kit.mjs';

const T = globalThis.THREE;

// Pack a district once, keeping the stone, gilt and woven cloth distinct
// without splitting them into a separate batch for every material.
function district(make) {
  const kit = makeKit(0, 0);
  make(kit);
  const coords = [], norms = [], surfaces = [], indices = [];
  const v = new T.Vector3(), n = new T.Matrix3();
  kit.root.updateMatrixWorld(true);
  kit.root.traverse((part) => {
    if (!part.isMesh) return;
    const { index, attributes } = part.geometry;
    const { position, normal } = attributes;
    const off = coords.length / 3;
    n.getNormalMatrix(part.matrixWorld);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(part.matrixWorld).toArray(coords, coords.length);
      v.fromBufferAttribute(normal, i).applyNormalMatrix(n).toArray(norms, norms.length);
      surfaces.push(part.material === kit.p.silk ? -1 - position.getX(i) : part.material.metalness);
    }
    for (let i = 0; i < (index?.count ?? position.count); i++) indices.push(off + (index ? index.getX(i) : i));
  });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(norms, 3));
  geo.setAttribute('surface', new T.Float32BufferAttribute(surfaces, 1));
  geo.setIndex(indices);
  return geo;
}

function shikhara({ root, p, box, gem, dome, canopy, course, cyl, arch }) {
  course(root, p.rock, 5, 50, 29, 37, 4, 6);
  course(root, p.marble, 20, 44, 2, 31, 1, 3);
  box(root, p.rock, 0, 24, -2, 33, 8.4, 15);
  for (let i = -3; i <= 3; i++) arch(root, i * 5.3, 20, 11, 5.3, 8, 2);
  course(root, p.stone, 28, 41, 2, 28, 1, 3);
  for (const s of signs) {
    box(root, p.rock, s * 15.3, 29, 8, 7.4, 3, 7.4);
    canopy(root, s * 15.3, 30.3, 8, 4.6);
    canopy(root, s * 15.3, 28.8, -8, 3.2);
  }
  for (let i = 0; i < 7; i++) {
    const w = 23 - 2.06 * i, y = 29.2 + i * 3.5;
    course(root, p.stone, y + 1.7, w, 3.5, w, 1.25, 2);
    course(root, p.gilt, y + .25, w + 1, .86, w + 1, .5, 2);
    for (const s of signs) {
      gem(root, p.marble, 0, y + 1.85, s * w / 2, 3.65, 2.25, 1.4);
      gem(root, p.marble, s * w / 2, y + 1.85, 0, 1.4, 2.25, 3.65);
    }
  }
  cyl(root, p.rock, 0, 54, 0, 6.8, 1.4);
  dome(root, 0, 54.6, 0, 5.8);
}

function bastion({ root, p, course, box, canopy, tower, dome, cyl }) {
  course(root, p.rock, 2.5, 69, 27, 30, 4, 5);
  course(root, p.marble, 16, 62, 1.6, 23, 0, 3);
  for (let i = -6; i <= 6; i++) box(root, p.rock, 4.2 * i, 18, 10, 2.3, 2.5, 2.6);
  for (const s of signs) tower(root, s * 25, 8, 5, 5, 16, true);
  cyl(root, p.rock, 0, 20.3, 0, 12, 7, 11);
  cyl(root, p.gilt, 0, 23, 0, 11.5, 1, 12.7);
  dome(root, 0, 23.45, 0, 10.9);
  for (const s of signs) canopy(root, s * 11.3, 16.4, 8, 3.9);
}

function ruins({ root, p, course, box, cyl, spire }) {
  course(root, p.earth, 1, 52, 27, 12, 2, 2);
  course(root, p.rock, 14.6, 50, 1.4, 9, .25, 1);
  for (let i = 0; i < 6; i++) {
    const post = group(root, i * 8 - 20, 15, 0);
    const h = [7, 3, 8, 18, 18, 18][i];
    if (i < 3) post.rotation.z = Math.sin(i * 7 + 5) * .18;
    box(post, p.rock, 0, 1.5, 0, 5.2, 3, 5.2);
    cyl(post, p.marble, 0, h / 2 + 2, 0, 2, h, 1.45, 6);
    if (i >= 3) {
      box(post, p.rock, 0, h + 1.8, 0, 4.8, 2, 5);
      spire(post, 0, h + 5.8, 0, 5);
    }
  }
  box(root, p.stone, 12, 37, 0, 24, 3.1, 6.4);
  box(root, p.gilt, 12, 39, 0, 26, 1.1, 7.3);
}

function pennant({ root, p, rod, facets, gem }) {
  rod(root, p.rock, [0,-9,0], [0,18,0], .38, .22);
  gem(root, p.gilt, 0, 18, 0, .77, 1.6);
  const cloth = [];
  const point = (u, v) => [u * (14 - 3 * (v === 1)), 17 - v * 2.7 - u * .9, 0];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) {
    const a = point(i / 9, j), b = point(i / 9, j + 1);
    const c = point((i + 1) / 9, j + 1), d = point((i + 1) / 9, j);
    cloth.push(...a, ...b, ...c, ...a, ...c, ...d, ...c, ...b, ...a, ...d, ...c, ...a);
  }
  facets(root, p.silk, cloth);
}

export function skyline(uniforms, half, display) {
  const material = new T.ShaderMaterial({
    uniforms,
    toneMapped: false,
    vertexShader: `
      uniform vec3 sun, haze;
      uniform float density;
      uniform float t;
      attribute float surface;
      varying vec3 tone;
      varying vec2 altitude;
      void main() {
        vec3 p = (instanceMatrix*vec4(position,1.)).xyz;
        vec3 n = normalize(mat3(instanceMatrix)*normal);
        float light = max(0.,dot(n,normalize(sun+vec3(0.,.4,0.))));
        vec3 rock = vec3(.103,.101,.129)+vec3(.225,.153,.11)*light;
        rock += max(0.,surface)*vec3(.26,.21,.12)*(.4+light);
        if (surface<0.) {
          float u = (-surface-1.)/14.;
          float wave = u*8.+p.x*.08 + p.z*.05 - 2.8*t;
          p.z += u*sin(wave)*1.8;
          p.y += u*(sin(wave)*1.37+sin(wave*1.62)*.39);
          rock = mix(vec3(.42,.09,.052),vec3(.83,.29,.09),.5+.5*sin(wave));
        }
        vec3 ray = p + modelMatrix[3].xyz - cameraPosition;
        float sunward = exp(-4.7*length(normalize(ray)-sun));
        float mist = smoothstep(8.,42.,p.y);
        float distanceFade = smoothstep(90.,790.,length(ray));
        float contrast = (.52+.29*mist)*(1.-.37*distanceFade);
        float veil = smoothstep(.26,1.14,length(ray)*density);
        contrast = mix(.96,contrast,veil);
        contrast += (1.-smoothstep(72.,225.,length(ray)))*.24;
        vec3 scatter = haze + vec3(.44,.195,.062)*sunward;
        tone = mix(scatter,rock,min(1.,contrast));
        altitude = vec2(p.y,smoothstep(.7,4.,length(ray)*density));
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec3 tone;
      uniform vec3 haze;
      varying vec2 altitude;
      void main() {
        // Cut coverage stochastically during the brief transition into
        // command view, keeping the solid depth of the arches and roofs.
        if (cameraPosition.y>89.) {
          float pattern = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
          if (pattern<smoothstep(89.,172.,cameraPosition.y)) discard;
        }
        float edge = smoothstep(8.,52.,altitude.x);
        gl_FragColor = vec4(mix(tone,haze,(1.-edge)*altitude.y),1.);
        ${display}
      }
    `,
  });
  const poses = new Map([[shikhara, []], [bastion, []], [ruins, []], [pennant, []]]);
  function place(type, edge, x, y, depth, scale, angle = 0) {
    const turn = Math.PI * .5 * edge, outward = half + depth;
    const pose = new T.Matrix4().makeRotationY(turn + angle).scale(new T.Vector3(scale, scale, scale));
    pose.setPosition(half + x * Math.cos(turn) - outward * Math.sin(turn), y,
      half - x * Math.sin(turn) - outward * Math.cos(turn));
    poses.get(type).push({ pose, edge });
  }
  // Leave gaps across the passes. Taller sanctuaries sit on the second
  // ridge, with smaller royal pavilions either side of the foreground gates.
  for (let edge = 0; edge < 4; edge++) {
    const flip = edge % 2 === 0 ? 1 : -1;
    const shift = 44 * Math.sin(edge * 9.8);
    for (const [offset, depth, height] of [[-224, 118, .71], [-69, 151, 1.13], [1, 137, .78], [214, 105, .84]]) {
      const x = flip * offset + shift;
      const scale = height + .064 * Math.cos(x);
      place(shikhara, edge, x, 4, depth, scale, .17 * Math.sin(x));
      place(pennant, edge, x, 4 + scale * 62, depth, scale * .64, .22);
    }
    for (const [offset, depth, scale] of [[-247, 71, .91], [-133, 68, .84], [-29, 84, 1.2], [52, 64, .7], [192, 95, 1.09]]) {
      const x = flip * offset + shift;
      place(bastion, edge, x, 0, depth, scale, .23 * Math.sin(x));
      place(pennant, edge, x - 19 * flip, 3, 34, .9 + .23 * Math.sin(x), .25);
      if (depth > 80) place(pennant, edge, x - 3 * flip, 3, 48, .83);
    }
    for (const offset of [-166, 108, 163, 275]) {
      const x = flip * offset + shift;
      place(ruins, edge, x, 0, 58, .62 + .23 * Math.cos(x), .66 * Math.sin(x));
    }
  }
  const districts = [...poses].map(([make, transforms]) => {
    const geometry = district(make);
    geometry.computeBoundingSphere();
    const mesh = new T.InstancedMesh(geometry, material, transforms.length);
    transforms.forEach((district, i) => {
      district.bounds = geometry.boundingSphere.clone().applyMatrix4(district.pose);
      mesh.setMatrixAt(i, district.pose);
    });
    mesh.frustumCulled = false;
    return { mesh, transforms };
  });
  const matrix = new T.Matrix4(), frustum = new T.Frustum();
  const visible = [];
  return {
    meshes: districts.map(d => d.mesh),
    update(camera) {
      const { x, y, z } = camera.position;
      if (y >= 172) {
        for (const { mesh } of districts) mesh.visible = false;
        return;
      }
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      // A spectator can orbit outside the board. Hide that side's backdrop
      // before passing through a tower on the way back to the active ranks.
      visible[0] = z >= 0;
      visible[1] = x >= 0;
      visible[2] = z <= 2 * half;
      visible[3] = x <= 2 * half;
      for (const { mesh, transforms } of districts) {
        mesh.count = 0;
        for (const { pose, bounds, edge } of transforms) {
          if (!visible[edge] || !frustum.intersectsSphere(bounds)) continue;
          mesh.setMatrixAt(mesh.count++, pose);
        }
        mesh.visible = mesh.count > 0;
        if (mesh.visible) mesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      for (const { mesh } of districts) {
        mesh.dispose();
        mesh.geometry.dispose();
      }
      material.dispose();
    },
  };
}
