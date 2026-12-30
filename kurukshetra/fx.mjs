// The battle and camera can advance at different rates. Preserve the launch
// and impact points on each simulation tick, including same-tick casualties.
import { particles } from './src/field/particles.mjs';
import { catalog, rules } from './data.mjs';
import { DT, find, visible } from './sim.mjs';
import { canMove } from './skills.mjs';
import { model } from './models/index.mjs';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const tau = 2 * PI;
const limit = (v) => Math.max(0, Math.min(1, v));
const blend = (a, b, t) => a + (b - a) * t;
const ground = () => 0;
const blue = 0x20ceff, gold = 0xffb343, fire = 0xff3510, pearl = 0xffedb2;
const team = [blue, 0xff5422];
const hues = {
  P05: 0x47ffc4, P08: 0x41b0ff, P13: gold, P14: 0xffcb72, P15: 0x8bf6ff, P17: gold,
  K05: 0xb8ff84, K08: 0xcc4bff, K11: 0xb461fe, K13: 0xffbd38, K16: 0xb073ff, K17: fire,
};
const rune = (fx) => hues[fx.code] ?? team[fx.side];
const known = (s, p) => s.spectator || s.ai === 'both'
  ? !(p.cloakUntil > s.time) || visible(s, p, 1 - p.side) : visible(s, p);
const height = (u) => u?.air || catalog[u?.code]?.base?.air ? 2.45 :
  !u ? 0.78 : u.form ? 2.84 : u.structure || !catalog[u.code] ? 1.21 :
  u.hero || catalog[u.code].base.tag === 'X' ? 1.32 : u.code.endsWith('09') ? 1.23 : 0.82;
const hash = (n) => {
  const h = Math.sin(n * 187.721 + 1.113) * 64879.287;
  return h - Math.floor(h);
};

// Draw all fields in one pass. The fixed outer circle is the gameplay
// boundary. The moving inlay is a countdown, never a change in reach.
function seals(scene) {
  const plane = new T.PlaneGeometry();
  const g = new T.InstancedBufferGeometry();
  g.index = plane.index;
  g.setAttribute('position', plane.attributes.position);
  const cap = rules.economy.supply.hard_cap * 2;
  const make = () => new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(T.DynamicDrawUsage);
  const place = make(), tone = make(), phase = make();
  g.setAttribute('place', place);
  g.setAttribute('tone', tone);
  g.setAttribute('phase', phase);
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false,
    vertexShader: `
      attribute vec4 place, tone, phase;
      varying vec4 dye, data;
      varying vec2 p;
      void main(){
        p = position.xy * 2.12;
        dye = tone;
        data = phase;
        vec3 world = vec3(place.x, place.w, place.y) + vec3(p.x, 0., p.y) * place.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      varying vec4 dye, data;
      varying vec2 p;
      float line(float d, float w, float aa) {
        return 1. - smoothstep(max(0., w-aa), w+aa, abs(d));
      }
      void main(){
        float r = length(p);
        float a = atan(p.y, p.x+.00001);
        float aa = clamp(fwidth(r)*.68,.001,.037);
        float progress = data.x, time = data.y;
        float inner = data.z, danger = data.w;
        float crown = a * 12. + time*.36;
        float tips = .786 + .117 * cos(crown);
        float rim = line(r - 1., .007 + .005*danger, aa);
        float outer = line(r - .945, .005, aa);
        float marks = line(r - .904, .032, aa) * smoothstep(.66,.92,cos(a * 48. - time));
        float petals = line(r - tips, .005, aa) * .7;
        float leaves = line(r - (.651 + .197*cos(crown)),.005,aa);
        float inside = 1. - smoothstep(.97, 1., r);
        float charge = line(r - .971,.014,aa) * step(progress, fract(a/6.283185 + .25));
        float core = inner > 0. ? line(r-inner, .009, aa) : 0.;
        float wave = exp(-18. * abs(r - .981 + progress*.85)) * inside;
        float trace = rim + .8*outer + .8*marks + charge + core;
        float drawing = .5*petals + .31*leaves;
        float heat = .24*wave + .16*exp(-20.*abs(r-.956));
        float veil = (.055 + danger*.105)*inside;
        if(inner>0.) veil += .15*(1.-smoothstep(inner-aa, inner+aa, r));
        vec3 rgb = mix(dye.rgb*.46, dye.rgb, min(1., heat + drawing + trace));
        rgb = mix(rgb,vec3(1.,.94,.61), .52*clamp(trace-.54,0.,1.));
        gl_FragColor = vec4(rgb, min(1., veil + heat + drawing + trace)*dye.a);
      }`,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(g, material);
  mesh.name = 'Astra · ground inlays';
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  let count = 0;
  function write(fx, t, progress) {
    if (count >= cap) return;
    const color = rune(fx);
    const warning = fx.code === 'K17' || fx.code === 'P12' || fx.code === 'K15';
    place.setXYZW(count, fx.x, fx.z, fx.radius, 0.038);
    tone.setXYZW(count, (color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255,
      warning ? 1 : fx.code === 'P17' ? 0.94 : 0.69);
    phase.setXYZW(count++, progress, t, (fx.innerRadius ?? 0) / fx.radius, Number(warning));
  }
  function flush() {
    mesh.visible = count > 0;
    g.instanceCount = count;
    if (count) for (const attr of [place, tone, phase]) {
      attr.updateRange.count = 4 * count;
      attr.needsUpdate = true;
    }
    count = 0;
  }
  return { write, flush };
}

function barriers(scene) {
  const geo = new T.SphereGeometry(1, 20, 14);
  const material = new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying float view;
      varying vec3 local;
      void main(){
        vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.);
        vec3 n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal);
        view = abs(dot(n,normalize(-p.xyz)));
        local = position;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float time;
      varying float view;
      varying vec3 local;
      void main(){
        float edge = pow(clamp(1.-view,0.,1.), 2.71);
        float crest = pow(.5+.5*cos(7.*local.y-4.6*time), 16.);
        float plate = smoothstep(.88, .96, abs(sin(local.x*13.+local.z*4.)*cos(local.y*16.)));
        gl_FragColor = vec4(mix(vec3(.06,.63,.95),vec3(.88,1.,1.),edge),
                            .038+.67*edge+.107*crest+.099*plate);
      }`,
  });
  const mesh = new T.InstancedMesh(geo, material, rules.economy.supply.hard_cap);
  mesh.name = 'Astra · shields';
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 1;
  scene.add(mesh);
  const transform = new T.Matrix4();
  let count = 0;
  return {
    write(u) {
      const r = u.form ? 2.21 : u.radius * 1.56 + 0.233;
      const h = u.form ? 2.16 : u.air ? 0.61 : u.hero || u.radius > 0.5 ? 1.16 : 0.847;
      transform.makeScale(r, h, r);
      transform.setPosition(u.x, u.air ? 2.45 : h - 0.117, u.z);
      mesh.setMatrixAt(count++, transform);
    },
    flush(t) {
      mesh.count = count;
      mesh.visible = count > 0;
      material.uniforms.time.value = t;
      if (count) mesh.instanceMatrix.needsUpdate = true;
      count = 0;
    },
  };
}

function sparks(hot, x, y, z, scale, color, seed, age, count) {
  const fade = 1 - age, spread = scale * (0.1 + 1.04 * age);
  for (let i = 0; i < count; i++) {
    const n = seed + i * 0.237, a = n * 9.7;
    const dx = cos(a) * spread, dz = sin(a) * spread;
    const rise = scale * age * (0.32 + 1.41 * hash(n) - age * 1.28);
    hot.line(x + dx * 0.76, y + rise, z + dz * 0.76,
      x + dx, y + rise + scale * 0.061 * (1 - 2 * age), z + dz,
      0.039 + 0.023 * scale, i % 3 ? color : pearl, fade * 1.35, 9);
  }
}

function burst(stream, x, y, z, r, seed, t, color, big = false) {
  const { hot, smoke, marks } = stream;
  const fade = 1 - t, crest = 1 - fade ** 3;
  const span = r * (0.11 + 0.89 * crest);
  hot.write(x, y, z, 3 * r, 2.8 * r, color, 1.2 * fade ** 3);
  hot.write(x, y, z, 1.4 * span, 1.3 * span, pearl, fade ** 3);
  hot.project(x, z, 2 * r, 2 * r, color, fade * 0.77, 7);
  smoke.project(x, z, 2.6 * span, 2.6 * span, 0xffb558, fade * 0.93, 5, seed, t);
  marks.project(x, z, r, r, 0x352220, fade * 0.9, 15, seed, 0.75);
  const fragments = big ? 11 : 4;
  for (let i = 0; i < fragments; i++) {
    const a = seed * 2 + tau * i / fragments;
    const d = span * (0.18 + 0.48 * hash(i + seed)), size = r * (0.28 + 0.22 * hash(i - seed));
    const px = x + d * cos(a), pz = z + d * sin(a);
    const py = y + size * t * (0.84 + hash(i)) * 0.649;
    smoke.write(px, py, pz, size * 1.42, size * 1.2, 0x896c54, fade * 0.61, 1, i + seed, t, a * 0.35);
    if (t < 0.65) smoke.write(px, py, pz, size, size, color, fade, 20, seed - i, t * 1.5);
  }
  sparks(hot, x, y, z, r, color, seed, t, big ? 26 : 9);
}

function shot(stream, item, age) {
  const { hot, smoke } = stream;
  const { x, y, z, tx, ty, tz, side, code, seed, distance } = item;
  const b = catalog[code].base;
  const melee = b.reach <= rules.combat.geometry.melee_max_range_tiles;
  const heavy = b.min > 0 || b.supply >= 4;
  const missile = b.target === 'A' || code === 'K10';
  const color = hues[code] ?? team[side];
  const dx = tx - x, dz = tz - z;
  const time = melee ? 0.13 : Math.min(0.329, 0.061 + distance * (missile ? 0.036 : 0.021));
  const size = heavy ? 1.03 : 0.636;
  for (let i = 0; i < b.hits; i++) {
    const t = (age - i * 0.052) / time;
    if (t < 0) continue;
    const spread = (i - (b.hits - 1) * 0.5) * 0.178;
    const x0 = x + spread * dz / distance, z0 = z - spread * dx / distance;
    if (t < 1) {
      const lift = missile ? 0.22 * distance : b.air || code === 'P10' ? 0 : distance * 0.058;
      if (melee) {
        // A short blade describes a rising arc on one side of the target.
        for (let j = 0; j < 6; j++) {
          const a = j / 6, k = (j + 1) / 6, turn = (i ? -1 : 1) * 0.48;
          const l = 0.29 + 0.61 * sin(a * PI), m = 0.29 + 0.61 * sin(k * PI);
          hot.line(x + dx * l + dz * turn * cos(a * PI), ty - 0.35 + a * 0.62, z + dz * l - dx * turn * cos(a * PI),
            x + dx * m + dz * turn * cos(k * PI), ty - 0.35 + k * 0.62, z + dz * m - dx * turn * cos(k * PI),
            size * 0.216, color, 1.1 * limit(1.35 - t - Math.abs(t - a)), 8);
        }
      } else {
        const tail = Math.max(0, t - (heavy ? 0.53 : 0.38));
        const ax = blend(x0, tx, tail), ay = blend(y, ty, tail) + lift * sin(PI * tail), az = blend(z0, tz, tail);
        const bx = blend(x0, tx, t), by = blend(y, ty, t) + lift * sin(PI * t), bz = blend(z0, tz, t);
        hot.line(ax, ay, az, bx, by, bz, size * 0.293, color, 1.38, heavy ? 24 : 21, t, 1);
        hot.write(bx, by, bz, size * 0.516, size * 0.516, pearl, 1.4);
        if (missile) smoke.line(ax, ay, az, bx, by, bz, 0.271, 0xaf9675, 0.76, 25, 0.61, 0.12);
        hot.write(x0, y, z0, size * 1.331, size * 1.331, color, (1 - t) ** 2);
      }
    } else if (t * time < time + 0.212) {
      const phase = (t - 1) * time / 0.212;
      hot.write(tx, ty, tz, size * 1.83, size * 1.52, color, 1.39 * (1 - phase) ** 2);
      sparks(hot, tx, ty, tz, size * 0.68, color, seed, phase, heavy ? 8 : 4);
    }
  }
  if (heavy && !melee && age >= time && age < time + 0.52)
    burst(stream, tx, ty, tz, 0.997, seed, (age - time) / 0.52, color);
}

function descent(stream, missile, fx, t, age) {
  const { hot, smoke } = stream, { x, z, radius: r } = fx;
  const fall = limit((age - 0.42) / 0.58);
  const y = (3.89 + 1.53 * (1 - age) + 0.13 * sin(t * 4.4)) * (1 - fall ** 2);
  const size = 4.87 * Math.min(1, age * 4.92 + 0.056);
  missile.visible = true;
  missile.position.set(x, y, z);
  missile.scale.setScalar(size);
  missile.userData.animate(t, 0, fall);
  hot.write(x, y + size * 0.47, z, size, size, fire, 0.864);
  hot.write(x, y + 0.022, z, 1.96, 1.96, gold, 1.81);
  hot.line(x, 0.053, z, x, y + 0.12, z, 0.264, fire, 1.16, 21, age, 0);
  hot.project(x, z, 4.82, 4.82, fire, 1.2, 7);
  for (let i = 0; i < 16; i++) {
    const a = tau * i / 16, d = r - 0.04, k = 0.59 + 0.24 * sin(t * 5 + a);
    const px = x + d * sin(a), pz = z + d * cos(a);
    hot.line(px, 0.05, pz, px, k + age * age * 2.34, pz, 0.191, fire, 0.88, 8);
    hot.write(px, 0.159, pz, 1.104, 1.104, gold, 0.946);
    const h = (age * 3 + hash(i)) % 1;
    smoke.write(px, 0.166 + h * 0.433, pz, 1.45, 0.97, 0x8b6b56,
      0.49 * sin(h * PI), 1, i + 13.2, h, a);
  }
  for (let i = 0; i < 3; i++) {
    let px = x, py = y + size * 0.479, pz = z;
    const a = t * 1.6 + tau * i / 3;
    for (let k = 1; k <= 11; k++) {
      const q = k / 11, curl = a + 2.24 * q + 0.21 * sin(k * 13.79 + t * 21);
      const dx = x + sin(curl) * q * r * 0.5, dy = blend(y + size * 0.479, 0.077, q);
      const dz = z + cos(curl) * q * r * 0.5;
      hot.line(px, py, pz, dx, dy, dz, 0.131, gold, 0.26 + 0.56 * fall, 8);
      px = dx; py = dy; pz = dz;
    }
  }
}

function area(stream, fx, t, age) {
  const { hot, smoke, marks } = stream, { x, z, radius: r, code } = fx;
  const color = rune(fx);
  if (code === 'P17') {
    const root = limit((t - fx.start) / 2);
    const height = 1.41 + root * 3.09;
    for (let i = 0; i < 16; i++) {
      const a = tau * i / 16 + 0.324 * t, q = (0.537 * t + i / 16) % 1;
      const d = (1.864 - root * 0.472) * (0.383 + q * q);
      const px = x + d * cos(a), pz = z + d * sin(a);
      hot.line(px, 0.126 + height * q, pz, px, height * q + 0.403, pz, 0.113, i % 2 ? blue : pearl,
        1.151 * sin(PI * q), 9);
    }
    hot.write(x, height * 0.73, z, 5.24, 5.24, gold, 0.24);
    hot.project(x, z, 4.23, 4.23, blue, 0.926, 7);
    if (root < 1) hot.line(x, 0, z, x, 8.7, z, 1.524, gold, sin(root * PI), 21, root, 0);
  } else if (code === 'K12') {
    marks.project(x, z, 4.95, 4.95, 0x301c17, 0.89, 15, fx.caster, 0.991);
    for (let i = 0; i < 18; i++) {
      const angle = 2.417 * i + 0.017 * t, d = Math.sqrt((i + 0.33) / 18) * r;
      const px = x + d * sin(angle), pz = z + d * cos(angle);
      const h = 0.61 + 0.417 * sin(t * 5.1 + i * 2.437);
      hot.write(px, 0.27 + h * 0.15, pz, 0.926, h * 1.686, fire, 1.158, 2, i, t);
      if (i % 3 === 0) smoke.write(px, 0.712, pz, 1.16, 1.15, 0x5a4743, 0.42, 1, i, t * 0.6);
    }
  } else if (code === 'K15' && t > fx.start + catalog[code].ability.delay_s) {
    for (let j = 0; j < 25; j++) {
      const a = 2.4 * j, d = r * Math.sqrt(j / 25), fall = (t * 1.84 + hash(j)) % 1;
      const px = x + d * sin(a), pz = z + d * cos(a), y = 4.161 * (1 - fall);
      hot.line(px - 0.141, y + 0.579, pz, px, y, pz, 0.141, gold, 1.37 * fall, 9);
    }
  } else if (code === 'P12') {
    const y = 5 * (1 - age * age);
    hot.line(x, y + 1.523, z, x, y, z, 0.521, blue, 1.421 * age, 9);
    hot.project(x, z, 3.44, 3.44, gold, age, 7);
  } else {
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12 + t * 0.749, h = 0.113 + 0.28 * (1 + sin(a * 4 + t * 2.71));
      hot.line(x + r * cos(a), h, z + r * sin(a), x + r * cos(a + 0.074), h + 0.026,
        z + r * sin(a + 0.074), 0.117, color, 0.58, 9);
    }
  }
}

function skillFrame(stream, fx, s, t, age) {
  const { hot, smoke } = stream, { code, phase, x, z, radius: r, fromX, fromZ } = fx;
  const caster = find(s, fx.caster), target = fx.target && find(s, fx.target);
  // A visible patch of ground need not reveal a cloaked recipient.
  if (fx.target && (!target || !known(s, target))) return;
  const y = height(caster), ty = height(target), color = rune(fx), fade = 1 - age;
  const linked = fromX != null && known(s, { x: fromX, z: fromZ, side: fx.side });
  if (phase === 'beam') {
    if (!linked) return;
    const offset = (t * 1.21) % 1;
    const pulse = code === 'K13' ? age * age : 0.781;
    hot.line(fromX, y, fromZ, x, ty, z, 0.179 + 0.153 * pulse, color, 0.92, 21, offset, 0);
    for (let i = 0; i < 3; i++) {
      const q = (offset + i / 3) % 1;
      hot.write(blend(fromX, x, q), blend(y, ty, q), blend(fromZ, z, q), 0.302, 0.297, pearl, 1.2);
    }
    hot.write(x, ty, z, 1.1, 1.1, color, 0.969);
  } else if (phase === 'dash') {
    if (linked) for (let i = -1; i <= 1; i++) {
      const h = ty + i * 0.142;
      hot.line(fromX, h, fromZ, x, h, z, 0.281, color, fade * 0.861, 24, age, 1);
    }
    if (!target?.air) smoke.project(x, z, r * 3.8, r * 3.8, 0xbc9178, 0.75 * fade, 5, fx.target, age);
  } else if (phase === 'impact' && fromX != null) {
    if (linked) hot.line(fromX, y, fromZ, x, ty, z, 0.324, color, 1.56 * fade, 21, age, 0);
    sparks(hot, x, ty, z, 1.038, color, fx.caster, age, 7);
  } else if (phase === 'pulse') {
    const d = r * (1 - fade ** 2);
    hot.project(x, z, d * 2.72, d * 2.72, blue, 0.98 * fade, 12, age * 5);
    hot.write(x, 2.1, z, d * 2.14, d * 2.14, gold, fade * 0.72, 26, fx.caster, age);
    sparks(hot, x, 1.16, z, 3.89, pearl, fx.caster, age, 22);
  } else if (phase === 'impact') {
    if (code === 'K17') {
      burst(stream, x, 0.855, z, r, fx.caster, age, fire, true);
      hot.line(x, 0, z, x, 12, z, 5.414 * fade, fire, 1.38 * fade, 21, age, 0);
      hot.write(x, 1, z, r * 3, r * 2, pearl, 2.1 * fade ** 4);
      for (let i = 0; i < 22; i++) {
        const a = i * tau / 22, d = r * (1 - fade ** 4);
        const px = x + d * cos(a), pz = z + d * sin(a), size = 1.72 + 1.12 * hash(i);
        smoke.write(px, 0.739 + age, pz, size, size, 0x8d6553, fade * 0.96, 1, i, age, a);
      }
    } else burst(stream, x, 0.32, z, r * 0.87, fx.caster, age, color);
  } else if (phase === 'cast') {
    const scale = Math.min(1.41, r);
    hot.write(x, ty, z, scale * 1.59, scale * 1.69, color, fade * 0.91);
    hot.project(x, z, scale * (1 + age), scale * (1 + age), color, fade, 12, fx.caster);
    if (linked && target && target !== caster) hot.line(fromX, y, fromZ, x, ty, z, 0.261, color, fade * 1.032, 8);
  }
}

function ore({ hot, marks }, { x, z }, t) {
  const pulse = 0.74 + 0.26 * sin(5 * t + x + z);
  marks.project(x, z, 0.92, 0.92, 0x38291e, 0.84, 14);
  hot.project(x, z, 0.99, 0.99, gold, pulse, 12, t);
  for (let i = -1; i <= 1; i++) {
    const h = i ? 0.26 : 0.42;
    hot.line(x, 0.06, z, x + i * 0.19, h, z + 0.04 * i, 0.23, blue, 1.37, 9);
    hot.write(x + i * 0.19, h, z, 0.35, 0.33, pearl, pulse);
  }
}

function status(hot, shields, s, u, t) {
  const buffed = u.buffUntil > t || u.cloakUntil > t;
  const primed = u.vault || u.drawUntil > t;
  const working = u.worker && (u.order?.phase === 'extract' || u.order?.phase === 'build');
  const hooked = u.hookUntil > t;
  if (!(working || buffed || primed || hooked || u.shield || u.stunUntil > t)) return;
  if (!known(s, u)) return;
  if (u.shield) shields.write(u);
  const { x, z } = u;
  if (u.stunUntil > t) {
    for (let i = 0; i < 3; i++) {
      const a = tau * i / 3 + t * 5;
      hot.write(x + 0.234 * cos(a), height(u) * 1.72, z + 0.234 * sin(a), 0.289, 0.29, pearl, 1.381);
    }
  }
  if (buffed) {
    const w = (u.radius + 0.27) * 2.53;
    hot.project(x, z, w, w, hues[u.code] ?? team[u.side], 0.56, 12, u.id + t * 2);
    if (u.mark) {
      const v = find(s, u.mark);
      if (v && known(s, v)) {
        const h = height(v);
        for (let i = 0; i < 4; i++) {
          const a = i * PI / 2 + t * 1.7, d = v.radius * 1.52;
          hot.line(v.x + d * cos(a), h, v.z + d * sin(a), v.x + d * 0.62 * cos(a),
            h, v.z + d * 0.62 * sin(a), 0.174, fire, 1.46, 9);
        }
      }
    }
  }
  if (hooked) {
    // A broken chain follows the affected unit even if the rider falls.
    for (let i = 0; i < 9; i++) {
      const a = tau * i / 9 - t, r = u.radius + 0.112, h = 0.24 + 0.093 * sin(2 * a);
      hot.line(x + r * cos(a), h, z + r * sin(a), x + r * cos(a + 0.44),
        h, z + r * sin(a + 0.44), 0.129, fire, 1.24, 9);
    }
  }
  if (primed) {
    const ready = u.rootUntil > t ? limit(1 - (u.rootUntil - t) / catalog.K03.ability.windup_s) : 1;
    const h = 1.13, pulse = 0.8 + 0.2 * sin(6 * t);
    for (let i = 0; i < 3; i++) {
      const a = tau * i / 3 + t * 3, r = 0.48 + (1 - ready) * 0.29;
      const px = x + r * cos(a), pz = z + r * sin(a);
      hot.line(px, h * ready - 0.18, pz, px, h * ready + 0.13, pz, 0.169, team[u.side], pulse, 9);
    }
  }
  if (working && canMove(s, u)) {
    const dx = Math.sign(u.order.x - x), dz = Math.sign(u.order.z - z);
    hot.write(x + 0.35 * dx, 0.472, z + 0.35 * dz, 0.328, 0.328,
      u.order.phase === 'extract' ? gold : team[u.side], 0.643 + 0.41 * sin(t * 31 + u.id));
  }
}

export function effects(scene) {
  const stream = particles(scene), rings = seals(scene), shields = barriers(scene);
  const { hot, smoke, marks } = stream;
  const all = [hot, smoke, marks];
  for (const group of all) {
    group.ground = ground;
    group.mesh.visible = false;
  }
  smoke.sun.set(-0.51, 0.81, 0.31).normalize();
  let missile, previous, tickNumber = -1;
  const transient = [];
  const view = new T.Frustum(), vp = new T.Matrix4(), bounds = new T.Sphere();
  function tick(s) {
    if (s !== previous || s.tick < tickNumber) transient.length = 0;
    if (s === previous && s.tick === tickNumber) return;
    previous = s;
    tickNumber = s.tick;
    let count = 0;
    for (const item of transient) if (item.end > s.time) transient[count++] = item;
    transient.length = count;
    const locate = (id) => find(s, id) ?? s.events.find((e) => e.type === 'death' && e.id === id);
    for (const [attacker, target] of s.shots) {
      const from = locate(attacker), to = locate(target);
      if (!from || !to || !known(s, to)) continue;
      if (!known(s, from)) {
        transient.push({ hit: true, x: to.x, y: height(to), z: to.z, seed: target,
          start: s.time, end: s.time + 0.22 });
        continue;
      }
      const vault = from.code === 'P03' && s.skillFX.find((fx) =>
        fx.caster === attacker && fx.phase === 'dash' && fx.start === s.time);
      const x = vault?.fromX ?? from.x, z = vault?.fromZ ?? from.z;
      transient.push({ x, z, y: height(from), tx: to.x, tz: to.z, ty: height(to),
        code: from.code, side: from.side, distance: Math.max(0.1, Math.hypot(x - to.x, z - to.z)),
        seed: s.tick * 0.49 + attacker * 1.17, start: s.time, end: s.time + 0.91 });
    }
    for (const e of s.events) {
      if (e.type !== 'death' || !known(s, e)) continue;
      const big = !catalog[e.code] || catalog[e.code].base.tag === 'X';
      const radius = big ? 2.673 : catalog[e.code].base.supply >= 4 ? 1.61 : 0.887;
      transient.push({ death: true, x: e.x, z: e.z, y: height(e) * 0.793, radius,
        big, seed: e.id, start: s.time, end: s.time + (big ? 1.38 : 0.82) });
    }
  }

  function frame(s, timeSeconds, camera) {
    if (s !== previous || s.tick < tickNumber) tick(s);
    const dt = timeSeconds - s.time;
    // The camera interpolates between the last two simulation snapshots.
    const t = !s.paused && Math.abs(dt) <= DT + 1e-8 ? timeSeconds : s.time;
    if (missile) missile.visible = false;
    for (const group of all) group.count = 0;
    // Reserve the instanced stream for strategic telegraphs first. A massed
    // volley can shed decorative sparks without hiding a lethal warning.
    for (const fx of s.skillFX) {
      if (fx.code !== 'K17' && !known(s, fx)) continue;
      const age = limit((t - fx.start) / (fx.end - fx.start));
      if (fx.phase === 'zone') {
        rings.write(fx, t, age);
        if (fx.code === 'K17') {
          if (!missile) {
            missile = model('K17', 1);
            scene.add(missile);
          }
          descent(stream, missile, fx, t, age);
        } else area(stream, fx, t, age);
      } else skillFrame(stream, fx, s, t, age);
    }
    if (camera) view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const event of transient) {
      const dt = t - event.start;
      if (dt < 0 || t >= event.end) continue;
      if (camera) {
        // Bound the entire flight. Keep the event until expiry so panning
        // into an active fight shows the correct point on every trajectory.
        bounds.center.set(event.x, event.y, event.z);
        bounds.radius = event.distance ? event.distance + 3 : 2 * (event.radius ?? 1);
        if (!view.intersectsSphere(bounds)) continue;
      }
      if (event.death) burst(stream, event.x, event.y, event.z, event.radius, event.seed,
        dt / (event.end - event.start), gold, event.big);
      else if (event.hit) sparks(hot, event.x, event.y, event.z, 0.68, gold, event.seed, dt / 0.22, 6);
      else shot(stream, event, dt);
    }
    for (const drop of s.drops) if (known(s, drop)) ore(stream, drop, t);
    for (const u of s.units) status(hot, shields, s, u, t);
    rings.flush();
    shields.flush(t);
    for (const group of all) group.flush();
  }
  return { tick, frame };
}
