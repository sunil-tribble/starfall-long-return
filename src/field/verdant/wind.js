// Atmospheric life for Verdant Starfall. This module deliberately keeps its
// draw path in the existing Three/WebGL renderer. When a native WebGPU device
// is available, a small WGSL compute job owns the long-lived particle state and
// asynchronously feeds WebGL at a low rate. The deterministic CPU path keeps
// the same composition on machines that only expose WebGL.

const TAU = Math.PI * 2;
const bounds = 38;
const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
const fract = (value) => value - Math.floor(value);
const mix = (a, b, t) => a + (b - a) * t;

function hash(value) {
  const n = Math.sin(value * 127.1 + 311.7) * 43758.5453123;
  return fract(n);
}

function wrap(value, center, span) {
  return center - span * 0.5 + fract((value - center) / span) * span;
}

// The palette shifts by story act. A wet mission does not have to become a
// storm to feel alive. The rain layer is sparse in bright maps and turns into
// moving luminous mist when the player reaches the orbital biosphere.
export function climateFor(mission = 0, mode = 'battle') {
  const wet = new Set([2, 4, 8, 9, 11, 13, 14, 18, 21, 22]).has(mission);
  const orbital = mission >= 13 && mission <= 18;
  const night = [11, 14, 15, 16, 17, 21, 22, 23].includes(mission);
  const tour = mode === 'tour';
  return {
    orbital,
    night,
    motes: tour ? 1 : night ? 0.92 : orbital ? 0.78 : 0.64,
    leaves: orbital ? 0.38 : tour ? 0.9 : 0.72,
    rain: wet ? (orbital ? 0.34 : 0.74) : tour ? 0.16 : 0.07,
    mist: wet ? (orbital ? 0.86 : 0.71) : tour ? 0.52 : 0.26,
  };
}

export function particleMix(total, low = false) {
  const count = Math.max(48, Math.floor(total * (low ? 0.58 : 1)));
  const mote = Math.max(20, Math.floor(count * 0.3));
  const leaf = Math.max(18, Math.floor(count * 0.29));
  const rain = Math.max(24, Math.floor(count * 0.28));
  return [
    { kind: 0, label: 'motes', count: mote },
    { kind: 1, label: 'leaves', count: leaf },
    { kind: 2, label: 'rain', count: rain },
    { kind: 3, label: 'mist', count: Math.max(12, count - mote - leaf - rain) },
  ];
}

// GPU particles retain this exact 32-byte layout. The fallback reads the first
// four floats as an authored birth position and derives an elegant periodic path
// rather than accumulating floating-point error across long replay seeks.
export function createParticleState(total, center = [32, 32]) {
  const state = new Float32Array(total * 8);
  const kinds = particleMix(total).flatMap(({ kind, count }) => Array(count).fill(kind));
  for (let i = 0; i < total; i++) {
    const kind = kinds[i] ?? 3;
    const seed = hash(i * 5.971 + kind * 73.17);
    const a = TAU * hash(i * 2.173 + 1.7);
    const radius = 7 + hash(i * 8.113 + 2.9) * 27;
    const index = i * 8;
    state[index] = center[0] + Math.cos(a) * radius;
    state[index + 1] =
      kind === 2 ? 9 + hash(i * 3.61) * 15 : kind === 3 ? 1.5 + hash(i * 2.9) * 7 : 0.7 + hash(i * 4.3) * 8;
    state[index + 2] = center[1] + Math.sin(a) * radius * (0.68 + hash(i * 1.7) * 0.42);
    state[index + 3] = seed;
    state[index + 4] = 0.18 + hash(i * 7.11) * 0.58;
    state[index + 5] = -0.04 + hash(i * 4.79) * 0.19;
    state[index + 6] = -0.28 + hash(i * 9.31) * 0.51;
    state[index + 7] = kind;
  }
  return state;
}

export function fallbackPositions(state, time, center = [32, 32], output = null) {
  const count = state.length / 8;
  const positions = output?.length === count * 3 ? output : new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const n = i * 8;
    const o = i * 3;
    const kind = state[n + 7];
    const phase = state[n + 3] * TAU;
    const baseX = state[n];
    const baseY = state[n + 1];
    const baseZ = state[n + 2];
    let x, y, z;
    if (kind < 0.5) {
      x = wrap(baseX + time * state[n + 4] + Math.sin(time * 0.72 + phase) * 2.1, center[0], bounds * 2);
      z = wrap(baseZ + time * state[n + 6] + Math.cos(time * 0.57 + phase) * 1.8, center[1], bounds * 2);
      y = baseY + Math.sin(time * 1.17 + phase) * 0.7 + Math.cos(time * 0.29 + phase) * 0.46;
    } else if (kind < 1.5) {
      x = wrap(
        baseX + time * (state[n + 4] + 0.34) + Math.sin(time * 0.53 + phase) * 3.8,
        center[0],
        bounds * 2,
      );
      z = wrap(
        baseZ + time * (state[n + 6] - 0.12) + Math.cos(time * 0.44 + phase) * 2.4,
        center[1],
        bounds * 2,
      );
      y = 0.9 + fract(state[n + 3] + time * 0.028) * 8.8 + Math.sin(time * 2.7 + phase) * 0.22;
    } else if (kind < 2.5) {
      const fall = fract(state[n + 3] + time * (0.29 + state[n + 4] * 0.05));
      x = wrap(baseX + time * 0.55 + Math.sin(time * 0.7 + phase) * 0.6, center[0], bounds * 2);
      z = wrap(baseZ - time * 0.21 + Math.cos(time * 0.53 + phase) * 0.4, center[1], bounds * 2);
      y = 23 - fall * 24;
    } else {
      x = wrap(baseX + time * 0.18 + Math.sin(time * 0.21 + phase) * 2.7, center[0], bounds * 2);
      z = wrap(baseZ - time * 0.11 + Math.cos(time * 0.19 + phase) * 2.2, center[1], bounds * 2);
      y = baseY + Math.sin(time * 0.35 + phase) * 1.15;
    }
    positions[o] = x;
    positions[o + 1] = y;
    positions[o + 2] = z;
  }
  return positions;
}

function vertexShader() {
  return `
    uniform float time;
    uniform vec3 cameraWorld;
    uniform float opacity;
    attribute float seed;
    attribute float size;
    attribute float species;
    varying float vSeed;
    varying float vSpecies;
    varying float vFade;
    varying float vPulse;
    void main(){
      vSeed=seed;
      vSpecies=species;
      vec4 world=modelMatrix*vec4(position,1.);
      vec4 mv=viewMatrix*world;
      float d=max(.2,-mv.z);
      float closeFade=smoothstep(.75,4.8,distance(world.xyz,cameraWorld));
      float bob=.84+.16*sin(time*(1.1+seed*.27)+seed*33.);
      float nominal=mix(9.,23.,species*.33)*size*bob;
      float pointLimit=species<1.5?22.:58.;
      // Rain should read as depth and velocity, not a layer of UI-sized bars.
      // Mist has a separate soft shape below, so it never resolves into square
      // billboard tiles in a close cinematic camera.
      if(species>1.5&&species<2.5){nominal=mix(3.8,7.3,clamp(size,0.,1.));pointLimit=31.;}
      else if(species>2.5){nominal=mix(5.2,11.5,clamp(size*.19,0.,1.));pointLimit=42.;}
      gl_PointSize=clamp(nominal*48./d,1.,pointLimit);
      gl_Position=projectionMatrix*mv;
      vFade=closeFade*opacity;
      vPulse=.67+.33*sin(time*(2.1+seed*.71)+seed*91.);
    }`;
}

function fragmentShader() {
  return `
    varying float vSeed;
    varying float vSpecies;
    varying float vFade;
    varying float vPulse;
    uniform float time;
    vec2 rotate(vec2 p,float a){return mat2(cos(a),-sin(a),sin(a),cos(a))*p;}
    void main(){
      vec2 p=gl_PointCoord-.5;
      float a=0.;
      vec3 color=vec3(.16,.93,.58);
      if(vSpecies<.5){
        float r=length(p)*2.;
        a=pow(max(0.,1.-r),2.2)*vPulse;
        color=mix(vec3(.08,.62,.44),vec3(.73,1.,.72),fract(vSeed*13.));
        color+=vec3(.06,.23,.16)*(1.-r);
      }else if(vSpecies<1.5){
        p=rotate(p,(vSeed-.5)*6.283+time*.19);
        float leaf=1.-smoothstep(.32,.52,length(vec2(p.x*1.52,p.y*.42)));
        float tip=smoothstep(-.5,.43,p.x);
        float notch=.91+.09*sin(p.x*29.+vSeed*37.);
        a=leaf*tip*notch;
        color=mix(vec3(.13,.34,.12),vec3(.72,.23,.055),fract(vSeed*7.));
        color*=.67+.33*smoothstep(-.42,.32,p.x);
      }else if(vSpecies<2.5){
        p.x*=4.3;
        float line=1.-smoothstep(.045,.32,abs(p.x));
        a=line*(1.-smoothstep(.13,.58,abs(p.y)))*.62;
        color=mix(vec3(.26,.62,.72),vec3(.74,.89,1.),fract(vSeed*3.));
      }else{
        float r=length(p*vec2(.84,1.08));
        float cloud=1.-smoothstep(.09,.54,r+.065*sin(p.x*9.+vSeed*17.)*sin(p.y*7.));
        a=cloud*.098;
        color=mix(vec3(.24,.72,.61),vec3(.62,.82,.94),fract(vSeed*11.));
      }
      a*=vFade;
      if(a<.008)discard;
      gl_FragColor=vec4(color,a);
    }`;
}

class VisualStream {
  constructor(T, group, { kind, label, count, offset }) {
    const positions = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    const size = new Float32Array(count);
    const species = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const id = offset + i;
      seed[i] = hash(id * 1.971 + kind * 59.1);
      size[i] =
        kind === 0
          ? mix(0.62, 1.35, seed[i])
          : kind === 1
            ? mix(0.85, 1.45, seed[i])
            : kind === 2
              ? mix(0.74, 1.28, seed[i])
              : mix(2.7, 5.2, seed[i]);
      species[i] = kind;
    }
    const geometry = new T.BufferGeometry();
    const attribute = new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position', attribute);
    geometry.setAttribute('seed', new T.BufferAttribute(seed, 1));
    geometry.setAttribute('size', new T.BufferAttribute(size, 1));
    geometry.setAttribute('species', new T.BufferAttribute(species, 1));
    geometry.setDrawRange(0, count);
    const material = new T.ShaderMaterial({
      vertexShader: vertexShader(),
      fragmentShader: fragmentShader(),
      uniforms: {
        time: { value: 0 },
        cameraWorld: { value: new T.Vector3() },
        opacity: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      blending: kind === 0 ? T.AdditiveBlending : T.NormalBlending,
    });
    material.name = 'Verdant ' + label;
    material.forceSinglePass = true;
    this.label = label;
    this.offset = offset;
    this.kind = kind;
    this.count = count;
    this.attribute = attribute;
    this.mesh = new T.Points(geometry, material);
    this.mesh.name = 'Verdant ' + label;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = kind === 3 ? 3 : kind === 0 ? 5 : 4;
    this.mesh.userData.verdant = 'wind-' + label;
    group.add(this.mesh);
  }
  sync(positions, time, camera, density) {
    this.attribute.array.set(positions.subarray(this.offset * 3, (this.offset + this.count) * 3));
    this.attribute.updateRange.offset = 0;
    this.attribute.updateRange.count = this.count * 3;
    this.attribute.needsUpdate = true;
    this.mesh.material.uniforms.time.value = time;
    this.mesh.material.uniforms.cameraWorld.value.copy(camera?.position ?? { x: 0, y: 0, z: 0 });
    this.mesh.material.uniforms.opacity.value = density;
    this.mesh.visible = density > 0.01;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

// Rain is rendered as an inexpensive cloud of GPU-driven streaks. Contacts are
// deliberately evaluated in a small deterministic CPU sample. This gives us
// terrain-aware swept impacts and audio events without asking the WebGL renderer
// to read every GPU particle back every frame.
class RainContacts {
  constructor(T, scene, height, layout, impact, count = 52) {
    this.T = T;
    this.height = height;
    this.layout = layout;
    this.impact = impact;
    this.last = null;
    this.lastAudio = -Infinity;
    this.drops = Array.from({ length: count }, (_, index) => ({
      phase: hash(index * 5.173 + 8.9),
      x: hash(index * 2.513 + 1.1),
      z: hash(index * 7.117 + 2.7),
      speed: 0.27 + hash(index * 9.187 + 4.1) * 0.13,
    }));
    this.events = [];
    // RingGeometry begins in XY. Turn it into a horizontal decal before the
    // per-impact quaternion conforms it to the sampled terrain normal.
    const ring = new T.RingGeometry(0.56, 1, 20, 1);
    ring.rotateX(-Math.PI * 0.5);
    const geometry = new T.InstancedBufferGeometry();
    geometry.index = ring.index;
    geometry.setAttribute('position', ring.attributes.position);
    geometry.setAttribute('uv', ring.attributes.uv);
    geometry.setAttribute('instanceMatrix', new T.InstancedBufferAttribute(new Float32Array(128 * 16), 16));
    geometry.setAttribute('life', new T.InstancedBufferAttribute(new Float32Array(128), 1));
    geometry.setAttribute('contactMaterial', new T.InstancedBufferAttribute(new Float32Array(128), 1));
    geometry.instanceCount = 0;
    const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      vertexShader: `
        attribute mat4 instanceMatrix; attribute float life; attribute float contactMaterial;
        varying float vLife; varying float vContactMaterial;
        void main(){vLife=life;vContactMaterial=contactMaterial;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `
        varying float vLife; varying float vContactMaterial;
        void main(){
          float fade=(1.-vLife)*smoothstep(1.,.74,vLife);
          vec3 water=mix(vec3(.08,.61,.68),vec3(.72,.96,1.),vLife);
          vec3 metal=mix(vec3(.96,.46,.18),vec3(1.,.86,.53),vLife);
          vec3 soil=mix(vec3(.34,.72,.43),vec3(.79,.96,.68),vLife);
          vec3 c=vContactMaterial<.5?water:(vContactMaterial<1.5?metal:soil);
          gl_FragColor=vec4(c,fade*(vContactMaterial<.5?.54:.42));
        }`,
    });
    this.mesh = new T.Mesh(geometry, material);
    this.mesh.name = 'Verdant rain contacts';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.userData.verdant = 'rain-contacts';
    this.temp = new T.Object3D();
    this.up = new T.Vector3(0, 1, 0);
    this.normal = new T.Vector3();
    scene.add(this.mesh);
  }
  droplet(drop, time, center) {
    const span = 74;
    const fraction = fract(drop.phase + time * drop.speed);
    const x = wrap(center[0] + (drop.x - 0.5) * span + time * 0.44, center[0], span);
    const z = wrap(center[1] + (drop.z - 0.5) * span - time * 0.18, center[1], span);
    // A slightly drifting top and a long fall make segment contacts legible.
    return { x, z, y: 24.2 - fraction * 27.2 };
  }
  materialAt(x, z) {
    if (this.layout?.wet?.(x, z)) return 'water';
    if (this.layout?.lanes?.(x, z)) return 'metal';
    return 'soil';
  }
  hit(x, z, y, intensity, material, time) {
    this.events.push({ x, z, y, intensity, material, time });
    // Low-rate audio controls are a contract with the parent sound layer. The
    // visual layer can make many rings, while audio stays tactile and sparse.
    if (this.impact && time - this.lastAudio > 0.075) {
      this.impact(x, y, z, intensity, material);
      this.lastAudio = time;
    }
  }
  sweep(previous, next, time) {
    const samples = Math.max(1, Math.ceil(Math.abs(next.y - previous.y) / 5.5));
    let a = previous;
    for (let i = 1; i <= samples; i++) {
      const q = i / samples;
      const b = {
        x: mix(previous.x, next.x, q),
        y: mix(previous.y, next.y, q),
        z: mix(previous.z, next.z, q),
      };
      const groundA = this.height(a.x, a.z);
      const groundB = this.height(b.x, b.z);
      if (a.y >= groundA && b.y <= groundB) {
        const denom = Math.max(0.0001, a.y - groundA - (b.y - groundB));
        const u = clamp((a.y - groundA) / denom, 0, 1);
        const x = mix(a.x, b.x, u);
        const z = mix(a.z, b.z, u);
        const y = this.height(x, z) + 0.028;
        this.hit(x, z, y, 0.35 + 0.65 * (1 - u), this.materialAt(x, z), time);
        break;
      }
      a = b;
    }
  }
  update(time, center, rain) {
    if (this.last === null || time < this.last || time - this.last > 0.4) this.last = time;
    if (rain > 0.025) {
      for (const drop of this.drops)
        this.sweep(this.droplet(drop, this.last, center), this.droplet(drop, time, center), time);
    }
    this.last = time;
    this.events = this.events.filter((event) => time - event.time < 0.62);
    const matrix = this.mesh.geometry.attributes.instanceMatrix;
    const life = this.mesh.geometry.attributes.life;
    const contactMaterial = this.mesh.geometry.attributes.contactMaterial;
    let count = 0;
    for (const event of this.events) {
      if (count >= matrix.count) break;
      const age = clamp((time - event.time) / 0.62, 0, 1);
      const dx = this.height(event.x + 0.24, event.z) - this.height(event.x - 0.24, event.z);
      const dz = this.height(event.x, event.z + 0.24) - this.height(event.x, event.z - 0.24);
      this.normal.set(-dx, 0.48, -dz).normalize();
      this.temp.position.set(event.x, event.y, event.z);
      this.temp.quaternion.setFromUnitVectors(this.up, this.normal);
      const scale = (0.15 + age * 1.55) * (event.material === 'water' ? 1.22 : 0.82) * event.intensity;
      this.temp.scale.setScalar(scale);
      this.temp.updateMatrix();
      matrix.set(this.temp.matrix.elements, count * 16);
      life.setX(count, age);
      contactMaterial.setX(count, event.material === 'water' ? 0 : event.material === 'metal' ? 1 : 2);
      count++;
    }
    this.mesh.visible = count > 0;
    this.mesh.geometry.instanceCount = count;
    matrix.updateRange.offset = 0;
    matrix.updateRange.count = count * 16;
    matrix.needsUpdate = true;
    life.updateRange.offset = 0;
    life.updateRange.count = count;
    life.needsUpdate = true;
    contactMaterial.updateRange.offset = 0;
    contactMaterial.updateRange.count = count;
    contactMaterial.needsUpdate = true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

class GpuWind {
  constructor(device, source, state, count, receive) {
    this.device = device;
    this.count = count;
    this.receive = receive;
    this.size = state.byteLength;
    const usage = globalThis.GPUBufferUsage;
    const mapMode = globalThis.GPUMapMode;
    this.mapMode = mapMode;
    this.storage = device.createBuffer({
      size: this.size,
      usage: usage.STORAGE | usage.COPY_SRC | usage.COPY_DST,
    });
    this.readback = device.createBuffer({ size: this.size, usage: usage.MAP_READ | usage.COPY_DST });
    // Keep the uniform layout in sync with Params in wind.wgsl.
    this.data = new Float32Array(6);
    new Uint32Array(this.data.buffer)[2] = count;
    this.data[3] = bounds;
    this.params = device.createBuffer({ size: this.data.byteLength, usage: usage.UNIFORM | usage.COPY_DST });
    device.queue.writeBuffer(this.storage, 0, state.buffer, state.byteOffset, state.byteLength);
    const module = device.createShaderModule({ code: source });
    this.pipeline = device.createComputePipeline({ layout: 'auto', compute: { module, entryPoint: 'main' } });
    this.bind = device.createBindGroup({
      layout: this.pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: this.storage } },
        { binding: 1, resource: { buffer: this.params } },
      ],
    });
    this.pending = false;
    this.failed = false;
    this.last = null;
    this.lastRead = -Infinity;
  }
  tick(time, center) {
    if (this.failed || this.pending || (this.last !== null && time - this.last < 1 / 30)) return;
    const dt = clamp(this.last === null ? 1 / 30 : time - this.last, 0.005, 0.12);
    this.last = time;
    this.data[0] = time;
    this.data[1] = dt;
    this.data.set(center, 4);
    this.device.queue.writeBuffer(this.params, 0, this.data);
    const encoder = this.device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(this.pipeline);
    pass.setBindGroup(0, this.bind);
    pass.dispatchWorkgroups(Math.ceil(this.count / 64));
    pass.end();
    if (time - this.lastRead < 0.16) {
      this.device.queue.submit([encoder.finish()]);
      return;
    }
    this.lastRead = time;
    encoder.copyBufferToBuffer(this.storage, 0, this.readback, 0, this.size);
    this.device.queue.submit([encoder.finish()]);
    this.pending = true;
    this.readback
      .mapAsync(this.mapMode.READ)
      .then(() => {
        const bytes = this.readback.getMappedRange();
        this.receive(new Float32Array(bytes.slice(0)), time);
        this.readback.unmap();
        this.pending = false;
      })
      .catch(() => {
        this.pending = false;
        this.failed = true;
      });
  }
  dispose() {
    this.failed = true;
    this.storage.destroy();
    this.readback.destroy();
    this.params.destroy();
  }
}

async function beginGpu(state, count, receive) {
  const gpu = globalThis.navigator?.gpu;
  const usage = globalThis.GPUBufferUsage;
  const mapMode = globalThis.GPUMapMode;
  if (!gpu || !usage || !mapMode) return null;
  try {
    const adapter = await gpu.requestAdapter({ powerPreference: 'high-performance' });
    const device = await adapter?.requestDevice();
    if (!device) return null;
    const response = await fetch(new URL('./wind.wgsl', import.meta.url));
    if (!response.ok) return null;
    const source = await response.text();
    // A WebGPU implementation can return an error pipeline instead of
    // throwing. Keep validation inside this optional layer so one shader
    // regression turns into the deterministic visual path, never a stream of
    // per-frame device errors in the game.
    device.pushErrorScope?.('validation');
    const compute = new GpuWind(device, source, state, count, receive);
    const validation = await device.popErrorScope?.();
    if (validation) {
      compute.dispose();
      return null;
    }
    device.addEventListener?.('uncapturederror', () => {
      compute.failed = true;
    });
    device.lost.then(() => {
      compute.failed = true;
    });
    return compute;
  } catch {
    return null;
  }
}

// WebGPU sends position, phase, velocity and kind every 160 ms. Integrate
// the last velocity between readbacks, stopping after one interval plus one
// compute step so a delayed buffer cannot send a leaf through the district.
export function windPositions(out, snapshot, time, sampledAt) {
  const elapsed = clamp(time - sampledAt, 0, 0.2);
  for (let i = 0, p = 0; i < out.length; i += 3, p += 8) {
    out[i] = snapshot[p] + elapsed * snapshot[p + 4];
    out[i + 1] = snapshot[p + 1] + elapsed * snapshot[p + 5];
    out[i + 2] = snapshot[p + 2] + elapsed * snapshot[p + 6];
  }
  return out;
}

// `update` accepts either the active camera or no camera. In the latter case
// it uses the Field camera, making the layer safe during camera cuts and tests.
export async function wind(ctx) {
  const T = globalThis.THREE;
  if (!T) throw Error('Verdant wind requires Three.js.');
  const scene = ctx.scene ?? ctx.field?.scene;
  if (!scene) throw Error('Verdant wind requires a scene.');
  const centerVector = ctx.field?.center;
  const defaultCenter = [ctx.size * 0.5, ctx.size * 0.5];
  const center = () => [centerVector?.x ?? defaultCenter[0], centerVector?.z ?? defaultCenter[1]];
  const mix = particleMix(ctx.low ? 232 : 384, false);
  const count = mix.reduce((sum, stream) => sum + stream.count, 0);
  const state = createParticleState(count, center());
  const group = new T.Group();
  group.name = 'Verdant atmosphere';
  group.renderOrder = 3;
  group.userData.verdant = 'wind';
  scene.add(group);
  let offset = 0;
  const streams = mix.map((spec) => {
    const stream = new VisualStream(T, group, { ...spec, offset });
    offset += spec.count;
    return stream;
  });
  const terrainHeight = ctx.height ?? ((x, z) => ctx.field?.height?.(x, z) ?? 0);
  const contacts = new RainContacts(T, group, terrainHeight, ctx.layout, ctx.impact, ctx.low ? 28 : 52);
  const cpuDisplay = new Float32Array(count * 3);
  const gpuPositions = new Float32Array(count * 3);
  let display = fallbackPositions(state, 0, center(), cpuDisplay);
  let gpuDisplay = null, sampledAt, presentedAt;
  let backend = 'cpu-deterministic';
  let compute = null;
  let disposed = false;
  const gpuReady =
    ctx.webgpu === false
      ? Promise.resolve(null)
      : beginGpu(state, count, (next, time) => {
          gpuDisplay = next;
          sampledAt = time;
        });
  gpuReady.then((next) => {
    if (disposed) {
      next?.dispose();
      return;
    }
    compute = next;
    if (next) backend = 'webgpu-compute';
  });
  function update(time, camera = ctx.field?.camera, mode = 'battle') {
    if (disposed) return;
    const weather = climateFor(ctx.mission ?? 0, mode);
    const requestedRain = Number(ctx.weather?.rain);
    if (Number.isFinite(requestedRain)) weather.rain = clamp(requestedRain, 0, 1);
    const at = center();
    if (compute && !compute.failed) {
      compute.tick(time, at);
      // A completed readback can arrive between two renders of the same
      // instant. Keep paused and split views on a single particle pose.
      if (time !== presentedAt) {
        display = gpuDisplay && time >= sampledAt
          ? windPositions(gpuPositions, gpuDisplay, time, sampledAt)
          : fallbackPositions(state, time, at, cpuDisplay);
        presentedAt = time;
      }
    } else {
      display = fallbackPositions(state, time, at, cpuDisplay);
      if (compute?.failed) backend = 'cpu-deterministic';
    }
    const density = [weather.motes, ctx.field?.grand ? 0 : weather.leaves, weather.rain, weather.mist];
    for (let i = 0; i < streams.length; i++) streams[i].sync(display, time, camera, density[i]);
    contacts.update(time, at, weather.rain);
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    compute?.dispose();
    for (const stream of streams) stream.dispose();
    contacts.dispose();
    group.removeFromParent();
  }
  return {
    update,
    dispose,
    get backend() {
      return backend;
    },
    ready: gpuReady,
    group,
  };
}
