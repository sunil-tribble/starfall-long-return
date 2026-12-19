// Verdant atmosphere simulation. The render path remains WebGL so Starfall can
// retain its established renderer, while this optional WebGPU pass evolves the
// long-lived particle state without a CPU simulation bottleneck.
//
// Particle.pos.xyz is world position. pos.w is a stable random phase.
// Particle.velocity.xyz is velocity. velocity.w selects mote, leaf, rain, or mist.

struct Particle {
  pos: vec4<f32>,
  velocity: vec4<f32>,
};

struct Params {
  time: f32,
  dt: f32,
  count: u32,
  bounds: f32,
  center: vec2<f32>,
};

@group(0) @binding(0) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(1) var<uniform> params: Params;

fn hash11(p: f32) -> f32 {
  return fract(sin(p * 127.1 + 311.7) * 43758.5453123);
}

fn hash31(p: f32) -> vec3<f32> {
  return vec3<f32>(hash11(p + 17.0), hash11(p + 43.0), hash11(p + 89.0));
}

// A NaN fails x == x; values outside this generous world-space envelope are
// necessarily an overflow. This keeps reset logic portable across WebGPU GPUs.
fn valid_position(v: vec3<f32>) -> bool {
  return all(v == v) && all(abs(v) < vec3<f32>(100000.0));
}

fn reset(index: u32, kind: f32) -> Particle {
  let r = hash31(f32(index) * 3.713 + params.time * 0.001);
  let x = params.center.x + (r.x - 0.5) * params.bounds * 1.9;
  let z = params.center.y + (r.z - 0.5) * params.bounds * 1.9;
  let y = select(1.0 + r.y * 7.0, 10.0 + r.y * 13.0, kind > 1.5);
  let phase = fract(r.x + r.y * 3.71 + r.z * 7.13);
  var drift = vec3<f32>(0.24 + r.x * 0.34, 0.03 + r.y * 0.16, -0.18 + r.z * 0.23);
  if (kind > 1.5) { drift = vec3<f32>(0.75 + r.x * 0.42, -7.5 - r.y * 5.2, -0.32 + r.z * 0.31); }
  return Particle(vec4<f32>(x, y, z, phase), vec4<f32>(drift, kind));
}

@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) id: vec3<u32>) {
  let index = id.x;
  if (index >= params.count) { return; }

  var p = particles[index];
  let kind = p.velocity.w;
  let seed = p.pos.w * 31.0 + f32(index) * 0.071;
  let wave = vec3<f32>(
    sin(p.pos.z * 0.26 + params.time * 0.81 + seed),
    sin(p.pos.x * 0.18 - params.time * 0.47 + seed * 1.7),
    cos(p.pos.x * 0.22 + p.pos.z * 0.11 + params.time * 0.67 + seed * 2.1),
  );
  let curl = vec3<f32>(wave.z - wave.y, wave.x - wave.z, wave.y - wave.x);
  var acceleration = curl * 0.17;

  if (kind < 0.5) {
    acceleration += vec3<f32>(0.17, 0.03, -0.08);
    p.velocity.xyz = mix(p.velocity.xyz, p.velocity.xyz + acceleration, min(1.0, params.dt * 1.8));
    p.velocity.y += sin(params.time * 1.7 + seed) * params.dt * 0.08;
  } else if (kind < 1.5) {
    acceleration += vec3<f32>(0.63, -0.21, -0.17);
    p.velocity.xyz = mix(p.velocity.xyz, p.velocity.xyz + acceleration, min(1.0, params.dt * 1.5));
    p.velocity.y -= params.dt * 0.31;
  } else if (kind < 2.5) {
    p.velocity.xyz = vec3<f32>(0.62 + wave.x * 0.16, -8.0, -0.28 + wave.z * 0.11);
  } else {
    p.velocity.xyz = mix(p.velocity.xyz, vec3<f32>(0.24 + wave.x * 0.18, 0.05 + wave.y * 0.09, -0.13 + wave.z * 0.14), min(1.0, params.dt));
  }

  p.pos.xyz += p.velocity.xyz * params.dt;
  let beyond = abs(p.pos.x - params.center.x) > params.bounds || abs(p.pos.z - params.center.y) > params.bounds;
  let floor = select(0.28, -0.4, kind > 1.5);
  let ceiling = select(12.0, 24.0, kind > 1.5);
  if (beyond || p.pos.y < floor || p.pos.y > ceiling || !valid_position(p.pos.xyz)) {
    p = reset(index, kind);
  }
  particles[index] = p;
}
