import { frameSlot, modelSlot } from '../armada/catalog.mjs';
import { moveVertex } from '../armada/pose-palette.mjs';
import { orbitalSkin, orbitalSurface, overheadIndex } from './lod.mjs';

const T = globalThis.THREE;
// Cover a pullback through several thousand units with less than 1 MiB
// for both endpoints. A single row forced full uploads midway through cuts.
const stripRows = 16, stripCapacity = 512 * stripRows;
// Each worker snapshot stores three adjacent RGBA texels per permanent
// actor ID, 512 actors per line. All 150,000 IDs fit exactly in float32.
const positions = `
  uniform highp sampler2D rankA, rankB;
  uniform float progress;
  attribute float actorId;
  ivec2 address() {
    int id = int(actorId);
    return ivec2((id & 511)*3, id >> 9);
  }
`;
const transform = `
  uniform float rankLift;
  void placeActor(out vec4 state, out mat3 basis, out vec3 origin) {
    ivec2 q = address();
    vec4 a = texelFetch(rankA,q,0), b = texelFetch(rankB,q,0);
    vec4 wear = texelFetch(rankA,q+ivec2(2,0),0);
    float t = texelFetch(rankB,q+ivec2(2,0),0).y < 0. ? 0. : progress;
    vec4 flight = mix(texelFetch(rankA,q+ivec2(1,0),0),texelFetch(rankB,q+ivec2(1,0),0),t);
    vec2 p = mix(a.xy,b.xy,t);
    origin = vec3(p.x,surfaceHeight(p)+rankLift+unitSpan*flight.z,p.y);
    float heading = a.z + t*(mod(b.z-a.z+PI,2.*PI)-PI);
    // Ground poses have zero pitch and roll. Keep their joint animation,
    // but use the exact yaw-only rotation for every vertex of the rank.
    if (flight.x == 0. && flight.y == 0.) {
      float s = sin(heading), c = cos(heading);
      basis = mat3(c,0.,-s, 0.,1.,0., s,0.,c);
    } else {
      vec3 s = sin(vec3(flight.x,heading,flight.y)), c = cos(vec3(flight.x,heading,flight.y));
      basis = mat3(
        c.y*c.z+s.y*s.z*s.x,c.x*s.z,c.y*s.z*s.x-s.y*c.z,
        s.y*c.z*s.x-c.y*s.z,c.x*c.z,s.y*s.z+c.y*c.z*s.x,
        c.x*s.y,-s.x,c.x*c.y);
    }
    float lane = floor(t < .5 ? a.w : b.w);
    float phase = fract(a.w + t*(fract(b.w-a.w+.5)-.5));
    float row = 32.*lane + mod(floor(phase*32.+.5),32.);
    state = vec4(-row-.5,1.-wear.y,max(0.,1.-.25*(wear.x+progress)),flight.w);
  }
`;

// Keep the same authored paint, joint palette and lighting as the close
// rig. The shader supplies a rigid hull transform after skinning.
function armor(source, rig, uniforms, survey, poseMap) {
  const mat = source.clone();
  mat.customProgramCacheKey = () => (poseMap ? 'orbit-' : 'rank-') + source.customProgramCacheKey();
  mat.onBeforeCompile = (shader) => {
    source.onBeforeCompile(shader);
    if (poseMap) {
      shader.uniforms.orbitalPoses = { value: poseMap };
      shader.vertexShader = 'uniform highp sampler2D orbitalPoses;\n' + shader.vertexShader.replace(moveVertex, `
        ivec2 pose = ivec2(2 * gl_VertexID, int(-surfaceState.x));
        transformed = texelFetch(orbitalPoses,pose,0).xyz;
        objectNormal = normalize(texelFetch(orbitalPoses,pose + ivec2(1,0),0).xyz);
      `);
    }
    Object.assign(shader.uniforms, uniforms, { rankLift: { value: rig.lift } });
    // An MSAA sample may land on a foil much smaller than a pixel.
    // Interpolate inside that foil so its colour and roughness cannot
    // extrapolate to negative radiance in the HDR haze pass.
    shader.vertexShader = '#undef varying\n#define varying centroid out\n' + shader.vertexShader;
    shader.fragmentShader = '#undef varying\n#define varying centroid in\n' + shader.fragmentShader;
    shader.vertexShader = shader.vertexShader
      .replace('attribute vec4 finish, joint, surfaceState;', 'attribute vec4 finish, joint;')
      .replace('void main() {', positions + survey + transform + `
        void main() {
          vec4 surfaceState;
          vec3 home;
          mat3 basis;
          placeActor(surfaceState, basis, home);
      `)
      .replace('#include <defaultnormal_vertex>', `
        objectNormal = basis * objectNormal;
        transformed = home + basis * transformed;
        #include <defaultnormal_vertex>
      `);
  };
  if (poseMap) mat.addEventListener('dispose', () => poseMap.dispose());
  return mat;
}

function drawGroup(scene, rig, surfaces, materials, uniforms, survey) {
  const ids = new T.InstancedBufferAttribute(new Float32Array(rig.deployed), 1).setUsage(T.DynamicDrawUsage);
  const meshes = [];
  function add(source, material) {
    const geo = new T.InstancedBufferGeometry();
    geo.attributes = { ...source.attributes, actorId: ids };
    delete geo.attributes.surfaceState;
    geo.index = source.index;
    const mesh = new T.Mesh(geo, material);
    mesh.visible = mesh.frustumCulled = false;
    meshes.push(mesh);
    scene.add(mesh);
    return mesh;
  }
  surfaces.forEach((geo, i) => add(geo, materials[i]));
  const shadow = add(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { ...uniforms, spread: { value: rig.unit.span * (rig.unit.air ? -1.38 : 1.18) } },
    transparent: true, depthWrite: false,
    vertexShader: positions + survey + `
      uniform float spread;
      varying vec3 shade;
      void main() {
        ivec2 q = address();
        vec2 a = texelFetch(rankA,q,0).xy, b = texelFetch(rankB,q,0).xy;
        float t = texelFetch(rankB,q+ivec2(2,0),0).y < 0. ? 0. : progress;
        vec2 p = mix(a,b,t);
        shade = vec3(uv*2.-1.,spread < 0. ? .27 : .63);
        vec3 base = vec3(p.x,surfaceHeight(p)+.018,p.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(base+position*abs(spread),1.);
      }`,
    fragmentShader: `
      varying vec3 shade;
      void main() {
        gl_FragColor=vec4(.001,.002,.005,shade.z*(1.-smoothstep(.03,1.,dot(shade.xy,shade.xy))));
      }`,
  }));
  shadow.renderOrder = -1;
  return { ids, meshes, count: 0 };
}

const tau = 2 * Math.PI;
const matrix = new T.Matrix4(), angles = new T.Euler();
const turn = (d) => d - Math.floor(d + .5);

// Resolve only the poses needed for picks, active weapon sockets and
// exhaust. Never interpolate a victim toward an empty slot on the next tick.
export function rankPose(a, b, id, alpha, rig, floor, out) {
  const i = 12 * id;
  const t = b[i + 9] < 0 ? 0 : alpha;
  const x = a[i] + t * (b[i] - a[i]), z = a[i + 1] + t * (b[i + 1] - a[i + 1]);
  out.x = x;
  out.z = z;
  out.yaw = a[i + 2] + t * tau * turn((b[i + 2] - a[i + 2]) / tau);
  out.lane = Math.floor((t < .5 ? a : b)[i + 3]);
  out.phase = a[i + 3] + t * turn(b[i + 3] - a[i + 3]);
  out.pitch = a[i + 4] + t * (b[i + 4] - a[i + 4]);
  out.roll = a[i + 5] + t * (b[i + 5] - a[i + 5]);
  // The formation and its contact shadow share a single terrain sample.
  out.ground = floor(x, z);
  out.base = out.ground + rig.lift + (a[i + 6] + t * (b[i + 6] - a[i + 6])) * rig.unit.span;
  out.speed = a[i + 7] + t * (b[i + 7] - a[i + 7]);
  out.fireAge = a[i + 8] + alpha;
  return out;
}

function place(pose) {
  return matrix.makeRotationFromEuler(angles.set(pose.pitch, pose.yaw, pose.roll, 'YXZ'))
    .setPosition(pose.x, pose.base, pose.z);
}

// The worker preserves deployment order. Most neighboring rows stay
// together, but even a single straggler must keep its block in the draw.
export const blockSize = 32;
export const rankClip = { x: 1.35, y: 1.5, pad: 4, near: -2 };
export function rankBlocks(capacity, ceiling) {
  const visible = new Uint8Array(Math.ceil(capacity / blockSize));
  const boxes = new Float64Array(4 * visible.length);
  const h = ceiling * .5;
  let previous;
  return (coords, p) => {
    // Each immutable snapshot covers several refreshes. Reproject its
    // bounds on camera motion without walking every actor again.
    if (coords !== previous) {
      previous = coords;
      for (let i = 0, j = 0; i < coords.length; j += 4) {
        const end = Math.min(coords.length, i + 2 * blockSize);
        let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
        for (; i < end; i += 2) {
          minX = Math.min(minX, coords[i]);
          minZ = Math.min(minZ, coords[i + 1]);
          maxX = Math.max(maxX, coords[i]);
          maxZ = Math.max(maxZ, coords[i + 1]);
        }
        boxes[j] = .5 * (maxX + minX);
        boxes[j + 1] = .5 * (maxZ + minZ);
        boxes[j + 2] = .5 * (maxX - minX);
        boxes[j + 3] = .5 * (maxZ - minZ);
      }
    }
    // Bound the same padded clip coordinates as drawRanks, including
    // all flight decks. The farthest corner gives the loosest test.
    const top = p[15] + Math.max(0, p[7] * ceiling) + .001;
    const width = rankClip.pad + Math.abs(p[4]) * h, height = rankClip.pad + Math.abs(p[5]) * h;
    const count = Math.ceil(coords.length / (2 * blockSize));
    for (let i = 0, j = 0; i < count; i++, j += 4) {
      const x = boxes[j], z = boxes[j + 1], dx = boxes[j + 2], dz = boxes[j + 3];
      const d = top + p[3] * x + p[11] * z + Math.abs(p[3]) * dx + Math.abs(p[11]) * dz;
      const xLimit = rankClip.x * d + width + Math.abs(p[0]) * dx + Math.abs(p[8]) * dz;
      const yLimit = rankClip.y * d + height + Math.abs(p[1]) * dx + Math.abs(p[9]) * dz;
      visible[i] = d >= rankClip.near &&
        Math.abs(p[0] * x + p[4] * h + p[8] * z + p[12]) <= xLimit &&
        Math.abs(p[1] * x + p[5] * h + p[9] * z + p[13]) <= yLimit;
    }
    return visible;
  };
}

export class FormationRenderer {
  constructor(field) {
    this.field = field;
    this.groups = [];
    this.slots = [];
    this.ranks = [];
    this.ground = [];
    this.widest = Math.max(...field.slots.map(i => field.roster[i].formation ? field.roster[i].unit.span : Infinity));
    if (Number.isFinite(this.widest))
      this.blocks = rankBlocks(field.formation.deployed.length, Math.max(...field.slots.map(i => field.roster[i].lift)));
    this.byId = new Uint8Array(field.formation.deployed.length + 1);
    for (const u of field.formation.deployed) this.byId[u.id] = modelSlot(u.kind, u.side);
    this.pose = {};
    this.maps = [new T.DataTexture(), new T.DataTexture()];
    this.strips = this.maps.map(() => new T.DataTexture(new Float32Array(stripCapacity * 12), 1536, stripRows, T.RGBAFormat, T.FloatType));
    this.queued = 0;
    this.uniforms = {
      rankA: { value: null }, rankB: { value: null }, progress: { value: 0 },
      heightMap: { value: field.scene.userData.heightMap },
    };
    for (const map of this.maps) {
      map.type = T.FloatType;
      map.format = T.RGBAFormat;
    }
    // A Cinema match can open directly on an escort. Prepare the
    // whole-board hulls before the first shader compile, so the first
    // camera cut never builds thirty meshes during live playback.
    for (const slot of field.slots) {
      if (!field.roster[slot].formation) continue;
      for (const tier of [2, 3, 4, 6, 8]) this.groups[slot * 9 + tier] = this.group(slot, tier);
    }
  }

  // For full ranks, reuse both textures. A new tick only needs the
  // incoming endpoint. Rotating a paused view needs neither snapshot.
  begin(a, b, alpha) {
    this.a = a;
    this.b = b;
    this.alpha = alpha;
    const { camera, size } = this.field;
    if (camera) {
      // Bound every ray to the board, padding both the edges and the
      // flight ceiling. Keep a margin over the 1.2 slope in overheadIndex.
      const { x, y, z } = camera.position;
      const farX = Math.max(x, size - x) + 8, farZ = Math.max(z, size - z) + 8;
      const overhead = y - 8 > 1.25 * Math.hypot(farX, farZ);
      if (this.overhead !== overhead) {
        for (const { geo, full, top } of this.ground) geo.index = overhead ? top : full;
        this.overhead = overhead;
      }
    }
    const maps = this.maps;
    if (maps[0].frame !== a && (maps[1].frame === a || maps[0].frame === b)) maps.reverse();
    const bind = (map, frame) => {
      if (map.frame !== frame) {
        map.frame = frame;
        map.image = { data: frame.endpoints, width: 1536, height: frame.endpoints.length / 6144 };
        map.needsUpdate = true;
      }
      return map;
    };
    this.uniforms.rankA.value = bind(maps[0], a);
    this.uniforms.rankB.value = a === b ? maps[0] : bind(maps[1], b);
    this.uniforms.progress.value = alpha;
  }

  group(slot, tier) {
    const field = this.field, rig = field.roster[slot], scene = field.scene;
    const survey = scene.userData.surfaceShader;
    const surfaces = tier === 2
      ? rig.select(0).map((geo) => orbitalSurface(geo, rig.unit.span))
      : field.detail[slot](tier);
    if (tier !== 2) {
      const ranks = this.ranks[slot] ??= rig.parts.map(({ mat }) => armor(mat, rig, this.uniforms, survey));
      return drawGroup(scene, rig, surfaces, ranks, this.uniforms, survey);
    }
    const bind = { uniforms: {}, vertexShader: '' };
    rig.animation.atlas.bind(bind, true);
    const maps = surfaces.map(geo => orbitalSkin(geo, bind.uniforms.bones.value));
    const materials = this.slots[slot] = rig.parts.map(({ mat }, i) => armor(mat, rig, this.uniforms, survey, maps[i]));
    const group = drawGroup(scene, rig, surfaces, materials, this.uniforms, survey);
    if (!rig.unit.air && !rig.hover) {
      for (const [i, mat] of materials.entries()) {
        if (mat.side !== T.FrontSide) continue;
        const geo = group.meshes[i].geometry;
        const top = overheadIndex(geo.index, maps[i]);
        if (top !== geo.index) this.ground.push({ geo, full: geo.index, top });
      }
    }
    return group;
  }

  add(slot, id, pixels) {
    const tier = pixels <= 4.65 ? 2 : pixels <= 6.97 ? 3 : pixels <= 9.3 ? 4 : pixels <= 13.94 ? 6 : 8;
    const k = slot * 9 + tier;
    const group = this.groups[k];
    group.ids.array[group.count++] = id;
    this.queued++;
  }

  board(live) {
    const { screen, slots } = this.field;
    screen.board = true;
    screen.size = live.size;
    if (this.full === live) return;
    this.full = live;
    const batches = this.boardGroups ??= [];
    for (const slot of slots) batches[slot] = this.groups[slot * 9 + 2];
    const { details, size } = live;
    for (let i = 0; i < size; i++) {
      const id = details[4 * i], group = batches[this.byId[id]];
      screen.order[i] = id;
      group.ids.array[group.count++] = id;
    }
    this.flush();
  }

  read(id, rig) {
    return rankPose(this.a.endpoints, this.b.endpoints, id, this.alpha, rig, this.field.scene.userData.surfaceHeight, this.pose);
  }

  locate(id, rig, view) {
    const pose = this.read(id, rig);
    view.x = pose.x;
    view.z = pose.z;
    view.base = pose.base;
    view.tip = undefined;
    if (pose.fireAge < 4) {
      const tips = rig.formation.at(pose.lane, pose.phase).tips;
      if (tips) {
        const tip = view.socket ??= new T.Vector3();
        view.tip = tip.copy(tips[(id + this.a.t) % tips.length]).applyMatrix4(place(pose));
      }
    }
  }

  flush() {
    // A close shot can have just one actor in the distant pass. Pack up
    // to stripCapacity poses instead of uploading both army snapshots.
    // Only GPU addresses change. HUD, trails and targeting keep live IDs.
    const sparse = this.queued > 0 && this.queued <= stripCapacity;
    this.queued = 0;
    let address = 0;
    if (sparse) {
      this.uniforms.rankA.value = this.strips[0];
      this.uniforms.rankB.value = this.strips[1];
      for (const map of this.strips) map.needsUpdate = true;
    }
    for (const group of this.groups) {
      if (!group) continue;
      const { count, meshes, ids } = group;
      for (const mesh of meshes) {
        mesh.visible = count > 0;
        mesh.geometry.instanceCount = count;
      }
      if (!count) continue;
      if (sparse) {
        const a = this.strips[0].image.data, b = this.strips[1].image.data;
        for (let i = 0; i < count; i++) {
          const base = ids.array[i] * 12, dest = address * 12;
          for (let j = 0; j < 12; j++) {
            a[dest + j] = this.a.endpoints[base + j];
            b[dest + j] = this.b.endpoints[base + j];
          }
          ids.array[i] = address++;
        }
      }
      ids.updateRange.count = count;
      ids.needsUpdate = true;
      group.count = 0;
    }
  }

  finish(packedAir, samples, tick) {
    if (!this.full) this.flush();
    const { screen, roster, fx } = this.field;
    for (const id of fx.formation.exhaustIds(this.field, packedAir)) {
      if (this.full ? !screen.has(id) : screen.rows[id] !== true) continue;
      // A healthy stationary aircraft emits neither wake nor smoke.
      // Test both endpoints before unpacking its draw row or joint basis.
      const k = 12 * id;
      if (this.a.endpoints[k + 9] >= .35 && this.a.endpoints[k + 7] <= .12 && this.b.endpoints[k + 7] <= .12) continue;
      const u = screen.row(id), rig = roster[frameSlot(u)];
      const p = this.read(id, rig);
      fx.trail(u, place(p), p.speed, tick, rig.unit.span, rig.high, samples);
    }
  }
}
