import { DT } from '../src/mission/state.mjs';
import { departure } from './field-heroes.mjs';
import { champions, count } from './champions.mjs';
import { drawTechnique } from './field-technique-effects.mjs';
import { aftermath } from './field-astra-aftermath.mjs';
import { powerState, powerSpec } from './power-rules.mjs';
import {
  tau,
  turn,
  gold,
  pearl,
  blue,
  sky,
  ember,
  red,
  rose,
  amethyst,
  indigo,
  lunar,
  soil,
  ash,
  iron,
  clamp,
  mix,
  smooth,
  random,
} from './field-astra-math.mjs';
import { drawDuel } from './field-duel-effects.mjs';
import { AstraBatches } from './field-astra-batches.mjs';

const T = globalThis.THREE;
const { sin, cos, PI, abs, sqrt } = Math;
const lingeringTicks = Math.ceil(2.4 / DT);

// Every effect is reconstructed from the presentation tick. There is no
// particle history to drift during a pause or disappear after a camera cut.
export class HeroEffects extends AstraBatches {
  constructor(scene, cavalry, noiseMap) {
    super(scene, cavalry, noiseMap);
    this.points = [];
  }
  point(x, y, z) {
    const i = this.next++;
    return (this.points[i] ??= new T.Vector3()).set(x, y, z);
  }
  above(p, y) {
    return this.point(p.x, p.y + y, p.z);
  }
  // Start at the moving weapon, then detach the wake before the bow
  // recoils. The cast record remains the origin for distant volleys.
  launch(height) {
    return this.above(this.start, height).lerp(this.hand, 1 - smooth(0, 0.22, this.age - this.release));
  }
  radial(p, a, r, y = 0) {
    return this.point(p.x + sin(a) * r, p.y + y, p.z + cos(a) * r);
  }
  ground(x, z, h = 0.074) {
    return this.point(x, this.floor(x, z) + h, z);
  }
  along(d, s = 0, h = 0.094) {
    const x = this.start.x + this.dx * d + this.dz * s,
      z = this.start.z + this.dz * d - this.dx * s;
    return this.ground(x, z, h);
  }
  actor(id, x, z) {
    const { from, to, alpha, field } = this;
    const rig = field.actors[id];
    const k = 12 * id;
    if (from[k + 9] >= 0) {
      const f = to[k + 9] < 0 ? 0 : alpha;
      x = mix(from[k], to[k], f);
      z = mix(from[k + 1], to[k + 1], f);
    }
    return this.ground(x, z, rig.lift + rig.unit.high * 0.61);
  }

  draw(a, b, tick, focal, field) {
    this.field = field;
    this.from = a.endpoints;
    this.to = b.endpoints;
    this.alpha = tick - Math.floor(tick);
    this.time(tick * DT, focal);
    drawDuel(this, a.duel, tick);
    for (let side = 0; side < 2; side++)
      for (let slot = 0; slot < count; slot++) {
        for (let j = 0; j < 2; j++) {
          const regular = j === 1;
          const p = powerState(a, side, slot, regular);
          if (!p || p.cancelled || tick < p.start || tick > p.expires + lingeringTicks) continue;
          const q = powerState(b, side, slot, regular);
          const f = q?.start === p.start && !q.cancelled ? this.alpha : 0;
          this.next = 0;
          this.start = this.ground(p.fromX, p.fromZ);
          this.target = this.ground(f ? mix(p.x, q.x, f) : p.x, f ? mix(p.z, q.z, f) : p.z);
          const yaw = Math.atan2(this.target.x - this.start.x, this.target.z - this.start.z);
          this.dx = sin(yaw);
          this.dz = cos(yaw);
          this.bearing = yaw;
          this.age = (tick - p.start) * DT;
          this.after = (tick - p.pulses[0]) * DT;
          this.remaining = (p.expires - tick) * DT;
          this.source = field.actors[p.caster];
          this.hand = this.source.sockets.weapon;
          this.unit = this.source.unit.span;
          this.p = p;
          this.lightPriority =
            field.filming && field.focalActor ? (field.focalActor === p.caster ? 1 : 0.19) : 1;
          this.tick = tick;
          this.release = departure(p);
          this.flight = (p.pulses[0] - p.start) * DT - this.release;
          if (slot >= 4) drawTechnique(this, powerSpec(side, slot, regular), champions[side][slot].archetype);
          else if (regular) this.technique(side, slot);
          else {
            if (this.age < this.release + 0.5) this.charge(side, slot);
            // The avatar mesh is staged separately from the shared impact streams.
            if (slot === 3) {
              this.avatar(side);
            } else if (slot === 0) {
              if (side) this.solarLance();
              else this.tempest();
            } else if (slot === 1) {
              if (side) this.countershock();
              else this.fissure();
            } else if (side) this.rain(true);
            else this.canopy();
          }
          if (!regular && this.after >= 0) aftermath(this);
        }
      }
    this.finish();
  }

  // Each sector surges and breaks at a different speed. Once a spray
  // leaves the soil its takeoff point stays fixed behind the pressure wave.
  shock(p, time, radius, life, c, segments = 34) {
    const t = time / life;
    if (t <= 0 || t >= 1.38 || radius < 0.01) return;
    const q = clamp(t),
      travel = 1 - (1 - q) ** 2;
    const heat = (1 - smooth(0.23, 1.1, t)) * smooth(0, 0.13, t);
    const dust = (1 - smooth(0.42, 1.38, t)) * smooth(0, 0.16, t);
    this.crater(p, radius * travel, c, time, dust * 0.84);
    if (radius > 15) {
      this.crest(p, radius * travel, Math.min(7.41, radius * 0.21) * travel, c, dust * 0.92, t);
      segments = Math.ceil(segments * 0.78);
    }
    for (let i = 0; i < segments; i++) {
      const angle = ((i + 0.28 * random(i)) * tau) / segments;
      const seed = random(113 + i);
      const d = radius * travel * (0.84 + 0.18 * seed);
      const x = p.x + d * sin(angle),
        z = p.z + d * cos(angle);
      const foot = this.ground(x, z);
      const size = radius * (0.074 + 0.073 * random(i + 24));
      const crown = this.radial(foot, angle, -size * (0.61 + seed), size * (0.18 + 0.62 * seed));
      this.smoke(
        crown,
        size * (1.01 + 0.93 * q),
        seed < 0.35 ? soil : ash,
        dust * (0.67 + 0.24 * seed),
        i * 0.462
      );
      const core = this.above(foot, 0.28 * size);
      this.light(core, size * 1.63, c, heat * (0.12 + 0.59 * seed));
      if (i % 3 === 0) this.shadow(crown, size * 2.1, dust * 0.61, angle, 1.26);
      this.plume(
        this.radial(crown, angle, -size * 0.36, size * 0.51),
        foot,
        size * 0.89,
        c,
        0.48 * heat,
        size * 1.41,
        0,
        size * 0.34,
        0,
        i
      );
      const lift = random(i + 12) * 0.71;
      const at = radius * (1 - (1 - lift) ** 2) * (0.84 + 0.18 * seed);
      const hit = this.ground(p.x + sin(angle) * at, p.z + cos(angle) * at);
      const age = (t - lift) * 1.6;
      if (i % 2 === 0)
        this.sparks(
          hit,
          age,
          size * 1.71,
          c,
          0.82,
          sin(angle) * size * 2,
          size * 0.69,
          cos(angle) * size * 2,
          size * 2.18
        );
      if (age > 0 && age < 1) {
        const point = this.radial(
          hit,
          angle,
          size * age * 2.23,
          size * (0.16 + seed) * 5.2 * age * (1 - age)
        );
        this.solid(
          this.shards,
          point,
          size * (0.076 + 0.19 * seed),
          iron,
          dust,
          sin(angle + age * 4),
          cos(age * 7),
          cos(angle + age * 2),
          0.81
        );
      }
    }
  }
  // Ballistic debris has a finite take-off and landing time. At a low lens
  // angle the grains separate from the front before falling into the dust.
  debris(p, time, radius, life, count, color, rocks = false) {
    if (time < 0 || time >= life) return;
    const t = time / life;
    if (count >= 15) {
      this.sparks(p, t * 1.23, radius * 0.71, color, 0.8, 0, radius * 0.36, 0, radius);
      if (rocks) this.sparks(p, t, radius * 0.47, ember, 0.68, 0, radius * 0.54, 0, radius * 0.96);
    }
    for (let i = 0; i < count; i++) {
      const a = turn * i + p.x,
        seed = random(i + p.z);
      const f = ((t - 0.082 * random(1 + i)) * 1.038) / (0.49 + 0.51 * seed);
      if (f < 0 || f >= 1) continue;
      const d = radius * (0.33 + 0.67 * random(i + 44.56));
      const h = (0.149 + 0.474 * seed) * radius;
      const end = this.radial(p, a, d * f, 4 * h * f * (1 - f));
      const opacity = 1 - smooth(0.58, 1, f);
      if (rocks && i % 4 === 0) {
        this.solid(
          this.shards,
          end,
          radius * (0.015 + seed * 0.054),
          i % 8 ? iron : ash,
          opacity,
          cos(a + f * 8),
          sin(a - f * 5),
          cos(7 * f),
          0.63 + 0.37 * seed
        );
      } else {
        const k = Math.max(0, f - 0.026);
        const start = this.radial(p, a, d * k, 4 * h * k * (1 - k));
        this.ray(start, end, d * 0.009, color, opacity * 0.83, d * 0.017);
        this.light(end, d * 0.057, i % 3 ? color : pearl, opacity);
      }
    }
  }
  flash(p, r, time, c) {
    if (time < 0 || time > 0.67) return;
    const f = time / 0.67,
      glow = (1 - f) ** 3,
      span = r * (0.41 + 0.62 * smooth(0, 0.52, f));
    this.illuminate(this.above(p, span * 0.15), c, glow * 5.8, r * 1.24);
    this.light(p, span, c, glow * 1.21, 1, 0, 0.62);
    this.light(p, span * 1.48, pearl, glow * 0.89, 0.074, -0.09, 0.51);
    this.light(p, span * 0.89, c, glow, 0.061, PI * 0.5 - 0.09);
  }
  // Compose an actual arcing flight, including the parabolic segment of
  // the tail and the instantaneous tangent of its metal head.
  arrow(a, b, f, h, len, color, alpha, tail = 0.36, forged = len >= 12) {
    if (f <= 0 || alpha < 0.007) return;
    const u = clamp(f),
      k = clamp(f - tail);
    const x = b.x - a.x,
      y = b.y - a.y,
      z = b.z - a.z;
    const head = this.point(a.x + x * u, a.y + y * u + 4 * h * u * (1 - u), a.z + z * u);
    const prev = this.point(a.x + x * k, a.y + y * k + 4 * h * k * (1 - k), a.z + z * k);
    // The divine shaft grows after leaving the bow. At the instant of
    // release its full size would extend back through the close-up camera.
    len = Math.min(len, 0.53 + (0.16 + 0.52 * u) * head.distanceTo(a));
    if (k < u) {
      const brightness = alpha * (this.field.filming ? 0.73 : 1);
      const bend = h * (u - k) ** 2;
      const seed = b.x + b.z * 11;
      this.plume(prev, head, len * 0.21, color, 0.53 * brightness, len * 0.39, 0, bend, 0, seed);
      this.ray(prev, head, len * 0.014, color, brightness, len * 0.041, 0, bend);
      if (forged) {
        const catchLight = smooth(0.02, 0.17, u) * (1 - smooth(1, 1.34, f));
        this.illuminate(head, color, catchLight * 6.1, len * 2.64);
        // Scatter incandescent fragments behind the metal, biased along
        // the instantaneous tangent rather than a scene-aligned axis.
        for (let j = 0; j < 4; j++) {
          const v = (f * 3.71 + j * 0.25) % 1;
          const s = clamp(u - v * tail * 0.31);
          const burn = this.point(a.x + x * s, a.y + y * s + 4 * h * s * (1 - s), a.z + z * s);
          this.sparks(
            burn,
            v,
            len * 0.31,
            color,
            catchLight * 0.77,
            -x * 0.12,
            -0.12 * (y + 4 * h * (1 - 2 * s)),
            -z * 0.12,
            len * 0.17,
            len * 0.0037
          );
        }
      }
    }
    // Upon striking soil the shaft buries itself along its tangent. Keep
    // the point at the actual contact for the burst, light and dust.
    let metal = head;
    const tangent = y + 4 * h * (1 - 2 * u);
    if (f > 1 && tangent < 0 && !this.p.regular && (b.y < 1.36 || b.y < this.floor(b.x, b.z) + 0.53)) {
      const sink = len * (0.61 + 0.16 * sin(b.x + b.z)) * smooth(1, 1.19, f);
      const d = sink / Math.max(0.001, Math.sqrt(x * x + tangent * tangent + z * z));
      metal = this.point(head.x + x * d, head.y + tangent * d, head.z + z * d);
    }
    // At ground level even the smaller arrows in the second rank can
    // pass the lens. Keep spare rows for lead weapons and duel closeups.
    const proximity = this.field.camera.position.distanceToSquared(head);
    const close = proximity < len * len * 12.96 && this.shafts.cursor < this.shafts.rows.array.length * 0.81;
    const detailed = forged || close;
    const shaftAlpha =
      f > 1
        ? alpha * (0.98 - 0.81 * smooth(1.18, 1.68, f) * (1 - smooth(0.29, 2.71, proximity / (len * len))))
        : alpha;
    this.solid(
      detailed ? this.shafts : this.arrows,
      metal,
      len,
      detailed ? color : pearl,
      shaftAlpha,
      x,
      tangent,
      z,
      forged ? 2.26 : detailed ? 1.73 : 0.77
    );
    // Keep the leading bevel and its etched spine readable at eye level.
    const hot = alpha * (0.52 + 0.29 * smooth(2.61, 6.49, Math.sqrt(proximity) / len));
    this.light(head, len * 0.31, color, hot);
    if (forged && u < 1) {
      const shaft = this.point(x, y + 4 * h * (1 - 2 * u), z).normalize();
      const nock = this.above(head, 0).addScaledVector(shaft, -len);
      this.shadow(head, len * 1.08, 0.18, this.bearing, 0.33);
      const side = this.point(shaft.z, 0, -shaft.x).normalize();
      for (let j = 0; j < 3; j++) {
        const q = (u * 5.7 + j / 3) % 1;
        const feather = this.above(nock, 0).addScaledVector(side, (j - 1) * len * 0.057);
        this.sparks(
          feather,
          q,
          len * 0.056,
          color,
          hot,
          -shaft.x * len * 0.84,
          -shaft.y * len * 0.84,
          -shaft.z * len * 0.84,
          len * 0.071,
          len * 0.0018
        );
      }
    }
    return head;
  }
  charge(side, slot, custom) {
    const t = this.age;
    const c = custom ?? (side ? [ember, red, rose, ember][slot] : [sky, gold, blue, sky][slot]);
    const hue = slot === 2 && !side && !custom ? gold : c;
    const rise = smooth(0, 0.46, t),
      power = smooth(0.21, this.release, t);
    const since = t - this.release,
      alpha = rise * (1 - smooth(-0.04, 0.46, since));
    const { start, unit } = this;
    const { tip, weapon } = this.source.sockets;
    const archer = slot === 0 || (side && slot === 2);
    const hand = archer ? tip : weapon;
    const flare = smooth(0.49, 1, power);
    this.illuminate(hand, hue, alpha * (1.19 + 2.94 * power + 0.46 * sin(13 * t)), unit * 1.47);
    if (archer) {
      this.ray(weapon, hand, 0.018 * unit, c, 0.71 * alpha, 0.036 * unit);
      this.plume(weapon, hand, 0.053 * unit, c, alpha * flare, 0.13 * unit);
    }
    for (let i = 0; i < 4; i++) {
      const u = (t * 1.44 + i * 0.25) % 1;
      const v = i * turn + t * 2.86;
      const back = this.radial(hand, v, unit * (0.22 + 0.27 * power), unit * (i % 2 ? 0.12 : -0.16));
      this.plume(
        back,
        hand,
        unit * 0.021,
        c,
        0.68 * alpha * flare,
        unit * 0.072,
        unit * 0.16 * cos(v),
        unit * 0.067,
        -unit * 0.16 * sin(v),
        i
      );
      this.sparks(
        hand,
        u,
        unit * 0.16,
        c,
        alpha * 0.72,
        unit * 0.16 * sin(v),
        unit * 0.21,
        unit * 0.16 * cos(v),
        unit * 0.14,
        unit * 0.0022
      );
    }
    const size = unit * (0.19 + 0.28 * power);
    const camera = this.field.camera;
    const eye = camera.position;
    if (this.field.filming && this.field.focalActor === this.p.caster) {
      const head = this.source.sockets.head;
      const range = eye.distanceTo(head);
      if (range < unit * 3.41) {
        const face = this.uniforms.portrait.value;
        const focal = this.uniforms.focal.value;
        const projection = camera.projectionMatrix.elements;
        face.copy(head).project(camera);
        face.set(
          ((face.x + 1) * focal) / projection[0],
          ((face.y + 1) * focal) / projection[5],
          (focal * unit * 0.189) / Math.max(0.1, range)
        );
      }
    }
    const chest = this.source.sockets.chest;
    const halo = this.point(chest.x, chest.y + 0.16 * unit, chest.z);
    const d = Math.max(0.1, halo.distanceTo(eye));
    halo.lerp(eye, (-unit * 0.269) / d);
    this.light(halo, unit * (0.41 + 0.52 * rise), hue, 0.39 * alpha);
    this.seal(
      halo,
      unit * (0.34 + 0.37 * rise),
      hue,
      alpha * (0.13 + 0.32 * flare),
      t * 0.31,
      8 + slot * 2,
      0,
      1
    );
    this.seal(start, unit * (0.47 + 0.64 * power), c, alpha * 0.72, -t * 0.49, 10);
    this.light(hand, size * 0.78, hue, alpha * (0.39 + 0.26 * flare + 0.14 * cos(11 * t)), 1, 0, 0.31);
    this.light(hand, size * 0.85, pearl, alpha * 0.61, 0.047, t * 0.8);
    this.plume(
      this.above(hand, -0.17 * size),
      this.above(hand, 0.49 * size),
      0.19 * size,
      hue,
      alpha * 0.56,
      0.11 * size,
      0.11 * size,
      0,
      0,
      slot
    );
    for (let i = 0; i < 64; i++) {
      const u = (t * 0.891 + random(i)) % 1,
        a = i * turn + u * 2;
      const r = unit * (0.081 + 0.761 * (1 - u) ** 2);
      const p = this.radial(hand, a, r, (1 - u) * unit * (random(i + 23) - 0.51) * 1.67);
      const alpha1 = sin(PI * u) * alpha;
      this.light(p, 0.037 * unit * (1.31 - u), i % 3 ? c : gold, 0.972 * alpha1);
      if (i % 3 === 0) {
        const end = this.radial(hand, a + 0.24, r * 0.73, (p.y - hand.y) * 0.86);
        this.ray(p, end, 0.0049 * unit, c, 0.63 * alpha1);
      }
    }
    if (slot === 3) {
      this.seal(hand, size * 0.56, c, alpha * 0.91, t * 2.41, 12, 0, 1);
      this.light(hand, size, c, alpha * 0.71, 1, 0, 0.49);
      for (let i = 0; i < 12; i++) {
        const q = (i * tau) / 12 + t;
        const end = this.radial(hand, q, 0.39 * size, 0.173 * size * cos(q * 2));
        this.ray(
          end,
          hand,
          0.021 * size,
          c,
          0.61 * alpha,
          0.006 * size,
          0.11 * size * sin(q + 1),
          0.081 * size,
          0.11 * size * cos(q + 1)
        );
      }
    }
    if (archer) {
      const m = this.field.camera.matrixWorld.elements;
      for (let j = -6; j <= 6; j++) {
        const phi = j * 0.293,
          x = sin(phi) * m[0],
          y = cos(phi),
          z = sin(phi) * m[2];
        const radius = unit * (0.41 + 0.27 * rise);
        const head = this.point(halo.x + x * radius, halo.y + y * radius, halo.z + z * radius);
        this.solid(this.arrows, head, unit * (0.13 + 0.071 * power), gold, alpha * 0.74, x, y, z, 1.14);
        this.light(head, 0.062 * unit, c, alpha * 0.83);
      }
    }
    if (slot === 1)
      for (let j = 0; j < 5; j++) {
        const a = t * 3 + (j * tau) / 5;
        this.ray(
          this.radial(start, a, unit * 0.61, 0.169),
          hand,
          unit * 0.014,
          c,
          0.56 * alpha,
          0.009,
          sin(a + 1) * 0.27,
          0.16,
          cos(a + 1) * 0.27
        );
      }
    this.flash(hand, unit * 1.18, since + 0.041, hue);
    this.sparks(
      hand,
      (since + 0.025) * 2.7,
      unit * 0.89,
      hue,
      0.97,
      this.dx * unit * 0.71,
      unit * 0.22,
      this.dz * unit * 0.71,
      unit * 0.62
    );
  }

  avatar(redSide) {
    const { p, age, tick, target, after } = this;
    const r = p.radius;
    if (age < this.release || tick >= p.end + 40) return;
    const grow = smooth(this.release, this.release + 0.7, age);
    if (redSide && after < 0) {
      const fall = smooth(-0.83, 0, after);
      const point = this.above(target, r * (0.44 - (0.16 * age) / 4) * (1 - fall));
      this.illuminate(point, ember, 4.87 * grow, r * 1.51);
      for (let j = 0; j < 11; j++) {
        const a = j * turn;
        const foot = this.radial(target, a, r * (0.21 + 0.62 * random(j)));
        const u = (age * 0.84 + random(j + 89)) % 1;
        const tip = this.above(point, 0.22 * r);
        const start = this.above(foot, 0).lerp(tip, u);
        const end = this.above(foot, 0).lerp(tip, clamp(u + 0.17));
        const k = sin(u * PI) * grow;
        this.plume(start, end, r * 0.027, ember, 0.72 * k, r * 0.051, 0, 0.07 * r, 0, j);
        this.light(end, r * 0.132, gold, 0.88 * k);
        this.sparks(
          start,
          u,
          r * 0.116,
          gold,
          0.89 * k,
          -sin(a) * r * 0.23,
          r * 0.17,
          -cos(a) * r * 0.23,
          r * 0.016
        );
      }
      return;
    }
    const pulse = p.pulses.findLast((at) => tick >= at);
    if (pulse == null) return;
    const t = (tick - pulse) * DT;
    if (redSide) {
      const heat = 1 - smooth(0.31, 1.94, t);
      const h = r * sqrt(clamp(t * 1.26));
      const stem = this.above(target, 1.21 * h);
      this.flash(this.above(target, r * 0.126), r * 2.12, t, gold);
      this.illuminate(this.above(target, r * 0.19), ember, 9.7 * heat, r * 1.81);
      this.shock(target, t, r, 1.39, ember, 66);
      this.debris(target, t, r * 1.09, 1.87, 272, gold, true);
      this.crater(target, r * 1.07, ember, t, 1 - smooth(1.39, 1.98, t));
      // The hot core accelerates up through the cap of cooler ash.
      const eject = smooth(0, 0.76, t);
      for (let j = 0; j < 17; j++) {
        const a = j * turn,
          seed = random(j + 301);
        const foot = this.radial(target, a, r * (0.04 + 0.28 * seed) * eject);
        const pillar = h * (0.64 - 0.28 * seed + 0.52 * random(j + 82));
        this.fire(
          foot,
          r * (0.091 + 0.13 * seed),
          pillar * 1.56,
          ember,
          t + j,
          0.94 * heat,
          0.87 * sin(a),
          0.87 * cos(a)
        );
        const cap = this.radial(foot, a, r * (0.11 + 0.16 * seed) * eject, pillar * 0.97);
        this.smoke(cap, r * (0.16 + 0.15 * t), ash, heat * 0.81 * eject, j * 0.34);
        this.smoke(this.radial(cap, a, 4.1, 5.41), r * 0.13, soil, heat * 0.41 * eject, j * 0.51);
      }
      this.plume(target, stem, r * 0.27, ember, 0.96 * heat, r * 0.63, 0, 0, 0, 1);
      for (let i = 0; i < 38; i++) {
        const seed = random(i + 71),
          a = turn * i;
        const base = this.radial(target, a, r * 0.28 * seed);
        const surge = this.radial(
          target,
          a + 0.17,
          h * (0.09 + seed * 0.48),
          h * (0.92 - seed * 0.41) * (0.71 + 0.61 * random(i))
        );
        this.plume(
          base,
          surge,
          r * 0.09,
          i % 3 ? ember : gold,
          0.53 * heat,
          r * 0.024,
          0,
          0.17 * h,
          0,
          i * 0.12
        );
        this.smoke(surge, r * (0.093 + t * 0.12), ash, (0.33 + 0.27 * seed) * heat, i);
        this.sparks(
          base,
          t * 0.61,
          r * 0.36,
          gold,
          0.93,
          sin(a) * r * 0.42,
          r * (0.72 + 0.52 * seed),
          cos(a) * r * 0.42,
          r * 0.89
        );
      }
    } else {
      const front = 1 - (1 - clamp(t / 1.39)) ** 2;
      const opacity = 1 - smooth(0.31, 1.72, t);
      this.illuminate(this.above(target, r * 0.36), sky, 3.36 * opacity, 1.71 * r);
      this.flash(this.above(target, 0.21 * r), 0.81 * r, t, pearl);
      for (let i = 0; i < 32; i++) {
        const a = i * turn,
          k = random(i);
        const center = this.radial(target, a, r * 0.19, r * (0.29 + 0.34 * k));
        const foot = this.radial(target, a, r * front * (0.78 + 0.22 * k));
        foot.y = this.floor(foot.x, foot.z) + 0.27;
        const w = r * 0.03;
        const end = this.above(center, 0).lerp(foot, smooth(0.03, 0.49, t));
        const alpha = opacity * smooth(0, 0.16, t);
        const col = i % 3 ? sky : gold;
        this.plume(center, end, w * 0.45, col, 0.48 * alpha, w * 2.2, w * cos(a), w * 3, -w * sin(a), i);
        this.light(foot, r * 0.14, col, alpha);
        this.sparks(foot, (t + k * 0.32) % 1, r * 0.066, col, alpha, 0, r * 0.186, 0, r * 0.02);
      }
    }
  }
  tempest() {
    const { start, age, after, p, bearing } = this;
    const reach = Math.hypot(p.x - p.fromX, p.z - p.fromZ);
    const alpha = smooth(1.13, 1.52, age) * (1 - smooth(1.25, 2.32, after));
    if (alpha <= 0) return;
    const source = this.launch(1.54);
    let previous;
    for (let i = -18; i <= 18; i++) {
      const a = bearing + (p.angle * i) / 18;
      const far = this.radial(start, a, reach);
      far.y = this.floor(far.x, far.z) + 0.23;
      if (!this.field.filming && previous) this.ray(previous, far, 0.28, sky, 0.58 * alpha);
      previous = far;
      if (!this.field.filming && abs(i) === 18) this.ray(start, far, 0.21, sky, 0.47 * alpha);
      for (let j = 0; j < 3; j++) {
        const seed = random(i + j * 62);
        const lead = i === 0 && j === 0;
        const distance = j ? reach * (0.793 - j * 0.182 + 0.187 * seed) : reach;
        const end = j ? this.radial(start, a, distance) : far;
        end.y = this.floor(end.x, end.z) + 0.31;
        const t = after - (lead ? 0 : 0.041 * abs(i / 18) + j * 0.132 + seed * 0.104);
        const f = 1 + t / this.flight;
        const h = lead ? 19 : 19 + seed * 3.5 + j * 4.74 - abs(i) * 0.44;
        const len = lead ? 13.3 : 2.86 + 1.45 * seed;
        this.arrow(
          source,
          end,
          f,
          h,
          len,
          (abs(i) * p.angle) / 18 <= p.coreAngle ? gold : sky,
          alpha * (1 - smooth(0.31, 1.4, t)),
          0.63
        );
        if (t < 0 || t > 1.95) continue;
        const fade = 1 - smooth(0.3, 1.92, t);
        this.flash(end, lead ? 26 : 6.41, t, sky);
        this.crater(end, lead ? 12 : 4.8, sky, t, 0.88 * fade, a, 0.63);
        this.debris(end, t, lead ? 19 : 6.45, 1.3, lead ? 39 : 8, j === 1 ? gold : lunar);
        this.smoke(this.above(end, 1.68 * t), 2.4 + t * 3, soil, fade * 0.67, seed * 49);
        const spray = this.radial(end, a, (1 + seed) * sqrt(clamp(t * 4)), seed * 5);
        this.plume(end, spray, 1.38, lunar, 0.61 * fade, 0.45, 0, 0.78, 0, i);
        if (i % 3 === 0) this.debris(end, t, 3.14, 1.14, 7, sky, true);
        if (lead) this.shock(end, t, 21, 1.14, sky);
        if (i % 2 === 0) {
          this.sparks(end, t * 0.97, 4.6, lunar, fade, 8 * sin(a), 3.67, 8 * cos(a), 7.64);
          const splash = this.radial(end, a, 5.48 * sqrt(clamp(t * 3.3)), 3.86 + seed * 2.96);
          this.plume(end, splash, 2.17, sky, 0.77 * fade, 0.61, 0, 1.48, 0, i);
        }
      }
    }
  }
  solarLance() {
    const { target, age, after, p } = this;
    const reach = Math.hypot(p.x - p.fromX, p.z - p.fromZ),
      r = p.radius;
    const alpha = smooth(0.69, 1.46, age) * (1 - smooth(1.19, 2.39, after));
    if (alpha <= 0) return;
    const f = clamp(1 + after / this.flight),
      origin = this.launch(1.52),
      end = this.above(target, 0.9);
    const hot = alpha * (1 - smooth(0.059, 0.92, after));
    if (!this.field.filming) {
      this.seal(target, r, ember, 0.84 * alpha, -age * 0.71, 16, f);
      for (const sign of [-1, 1]) {
        this.ray(this.along(0, sign * p.width), this.along(reach, sign * p.width), 0.24, ember, 0.47 * alpha);
      }
    }
    if (f > 0 && hot > 0.01) {
      const tip = this.arrow(origin, end, f, 6, Math.min(27, reach * 0.52), gold, hot, 1.35);
      this.plume(origin, tip, 4.71, ember, 0.81 * hot, 8.46, 0, 6 * f * f, 0, 2);
      const glow = hot * smooth(0.035, 0.21, f);
      this.light(tip, 7.3, gold, 0.41 * glow, 1, 0, 0.37);
      this.ray(origin, tip, 0.32, gold, glow * 0.79, 0.79, 0, 6 * f * f);
      for (let j = 0; j < 5 && glow > 0.01; j++) {
        let prev = origin;
        for (let i = 1; i <= 30; i++) {
          const q = (i * f) / 30,
            a = 16 * q + (j * tau) / 5 - 17 * age;
          const radius = sin((i * PI) / 30) * 4.6;
          const cur = this.along(q * reach, cos(a) * radius, 1.36 + 24 * q * (1 - q) + sin(a) * radius);
          this.ray(prev, cur, 0.31, j % 2 ? ember : gold, 0.69 * glow);
          this.light(cur, 2.49, ember, 0.52 * glow);
          prev = cur;
        }
      }
    }
    for (let i = 1; i <= 33; i++) {
      const u = i / 33,
        t = after + this.flight * (1 - u);
      if (t < 0 || t > 2) continue;
      const c = this.along(u * reach, (random(i) - 0.5) * p.width);
      this.debris(c, t, 8.56, 1.31, 12, ember, true);
      this.crater(c, 8.63, ember, t, alpha * 0.91, this.bearing, 0.48);
      if (i % 2)
        this.fire(
          c,
          2.41,
          (5.81 + random(i) * 7.62) * smooth(0, 0.16, t),
          ember,
          t + i,
          alpha * 0.77 * (1 - smooth(0.17, 1.72, t)),
          this.dx,
          this.dz
        );
      this.sparks(c, t * 0.81, 7.61, gold, 0.79, this.dx * 11, 5, this.dz * 11, 11);
      const flare = this.along(u * reach + 5.32, 0, 1.28 + t * 6);
      this.plume(c, flare, 2.86, ember, 0.79 * (1 - smooth(0.37, 1.62, t)), 0.47, 0, 2.45, 0, i);
      this.smoke(this.above(c, t * 2.9), 3.26 + t * 3, ash, 0.71 * (1 - smooth(0.41, 2, t)), i * 0.5);
    }
    if (after < 0) return;
    const rise = smooth(0, 0.48, after),
      blaze = 1 - smooth(0.41, 1.78, after);
    this.flash(end, 44, after, gold);
    this.shock(target, after, r * 1.19, 1.28, ember, 39);
    this.illuminate(this.above(target, 4.6), ember, blaze * 8.71, r * 1.42);
    for (let i = 0; i < 14; i++) {
      const a = i * turn,
        seed = random(i + 721);
      const base = this.radial(target, a, r * 0.54 * rise * seed);
      const pillar = (0.82 + 0.87 * random(i)) * r * rise;
      this.fire(
        base,
        (4.31 + 5.17 * seed) * rise,
        pillar,
        ember,
        after + i * 0.44,
        blaze,
        0.91 * sin(a),
        0.91 * cos(a)
      );
      this.smoke(this.above(base, pillar * 0.93), r * 0.43, ash, 0.71 * blaze * rise, i);
    }
    this.debris(target, after, r * 1.69, 2.24, 265, gold, true);
    this.light(this.above(target, 7 * rise), r * 1.12, ember, blaze * 0.56);
    for (let i = 0; i < 48; i++) {
      const a = i * turn,
        seed = random(i);
      const top = this.radial(target, a, seed * r * rise * 0.84, (10 + seed * 23) * rise * blaze);
      this.plume(end, top, 3.7, i % 4 ? ember : gold, blaze * 0.84, 1.61, 0, 6 * rise, 0, i);
      this.ray(end, top, 0.24, i % 3 ? ember : gold, blaze * 0.44, 0.092, 0, 6 * rise);
      this.smoke(
        this.radial(target, a, r * rise * 0.81, after * (seed * 9 + 1)),
        4 + after * 6,
        i % 3 ? ash : soil,
        0.61 * (1 - smooth(0.76, 2.41, after)),
        seed * 26
      );
    }
  }
  fissure() {
    const { age, after, p } = this;
    if (age < this.release) return;
    const reach = Math.hypot(p.x - p.fromX, p.z - p.fromZ),
      alpha = 1 - smooth(1.47, 2.4, after);
    let previous = this.start;
    this.rift(previous, reach * clamp((age - this.release) / this.flight), this.bearing, iron, alpha);
    this.flash(previous, 12, age - this.release, gold);
    for (let i = 1; i <= 45; i++) {
      const f = i / 45,
        seed = random(i);
      const t = age - this.release - f * this.flight;
      if (t < 0) break;
      const d = reach * f,
        s = 1.33 * sin(d * 0.63) + 1.03 * sin(d * 1.24 + 0.31);
      const top = this.along(d, s, 0.28);
      const glow = 1 - smooth(0.19, 1.88, t);
      this.crater(top, 5 + 3 * seed, ember, t, 0.86 * alpha, this.bearing, 0.79);
      this.ray(previous, top, 1.42, ember, alpha * 0.48);
      this.ray(previous, top, 0.23, gold, alpha * glow * 0.68);
      if (i % 2)
        for (const k of [-1, 1]) {
          let point = top;
          for (let j = 1; j <= 5; j++) {
            const extent = Math.min(1, t * 6);
            const v = this.along(
              d + extent * (j + 6 * random(i + 13 * j) - 1.6),
              s + k * extent * j * p.width * 0.192,
              0.32
            );
            this.ray(point, v, 0.61 - 0.093 * j, ember, alpha * (0.28 + 0.42 * seed));
            if (j % 2 === 1) this.crater(v, 4.11, ember, t, 0.67 * alpha, this.bearing + k * 1.27, 0.33);
            if (j < 4) this.light(v, 2.45, gold, 0.71 * glow);
            point = v;
          }
        }
      this.debris(top, t, 8 + seed * 9, 1.65, 21, ember, true);
      if (i % 3 !== 0)
        this.fire(
          top,
          1.63 + 1.76 * seed,
          (2 + seed * 9) * smooth(0, 0.21, t),
          ember,
          t + i,
          0.81 * glow,
          sin(i),
          cos(i)
        );
      const chimney = this.above(top, (5 + seed * 9) * smooth(0, 0.21, t));
      this.plume(top, chimney, 2.08, ember, 0.87 * glow, 0.61 + seed * 2, 1.28 * sin(i), 1, 1.28 * cos(i), i);
      this.sparks(top, t, 6.1, gold, 0.83, 0, seed * 9, 0, 16);
      if (i % 8 === 0)
        this.rift(top, p.width * 0.96, this.bearing + (i % 16 ? 1.21 : -1.21), iron, 0.82 * alpha);
      this.flash(top, 6.1, t, ember);
      for (const sign of [-1, 1]) {
        const x = s + sign * (1.91 + seed * 1.8);
        const rise = smooth(0, 0.16, t) * (1 - smooth(0.62, 2.4, t));
        const h = (1.04 + 5.21 * random(i + sign)) * rise;
        const chip = this.along(d, x, h * 0.47);
        this.solid(this.shards, chip, h, iron, alpha, sign * (0.09 + seed * 0.53), 1, 0.23, 0.71);
        this.shadow(chip, h * 1.35, 0.67 * alpha, this.bearing, 0.87);
        this.light(chip, h * 1.16, ember, 0.47 * glow);
        const foot = this.along(d, x + sign * t * 3, 1 + t * (1 + 2.9 * seed));
        this.smoke(
          foot,
          2.37 + t * 3.3,
          seed > 0.48 ? ash : soil,
          0.69 * (1 - smooth(0.6, 2.45, t)),
          i * 0.41
        );
      }
      previous = top;
    }
    this.flash(previous, 18, after, gold);
    this.illuminate(this.above(previous, 2.37), ember, 7.36 * alpha, 26);
    this.shock(previous, after, p.width * 1.19, 1.19, ember, 24);
  }

  countershock() {
    const { age, after, target, p } = this;
    const radius = p.radius;
    const alpha = smooth(0.29, 1.71, age) * (1 - smooth(1.23, 2.27, after));
    const f = 1 - (1 - clamp(after / 0.94)) ** 2;
    if (alpha < 0.001) return;
    this.seal(target, radius, red, 0.61 * alpha, -age * 0.14, 12, f);
    if (after < 0) {
      const gather = smooth(-0.71, -0.03, after);
      if (!gather) return;
      const r = radius * (1 - gather) * 0.73 + 1.14;
      this.dome(target, r, r * 0.479, red, gather * 0.96, age, age);
      for (let i = 0; i < 111; i++) {
        const a = i * turn,
          h = 6 * random(i);
        const start = this.radial(target, a, r + 0.38, 1 + h * (1 - gather));
        const end = this.radial(target, a + 0.036, r * (1.17 + 0.15 * random(i + 17)), h * 1.31);
        this.ray(start, end, 0.33, red, gather, 0.041);
        this.light(start, 2.62, red, gather);
      }
      return;
    }
    const blast = 1 - smooth(0.87, 1.62, after);
    const r = f * radius,
      h = (0.41 + 0.57 * sin(PI * f)) * 11;
    this.flash(target, 36, after, red);
    this.shock(target, after, radius, 0.94, red, 58);
    this.illuminate(this.above(target, 4.18), red, 6.61 * blast, radius * 1.17);
    this.crater(target, r, red, after, alpha * 0.77);
    this.debris(target, after, 32, 1.63, 122, red, true);
    this.seal(target, r, ember, blast, age, 0);
    for (let i = 0; i < 87; i++) {
      const a = (i * tau) / 87,
        seed = random(i);
      const base = this.radial(target, a, r * (0.84 + 0.19 * seed), 0.37);
      const top = this.radial(target, a + seed * 0.084, r * (0.71 + 0.41 * seed), h * (0.23 + 0.74 * seed));
      if (i % 3 === 0) {
        this.plume(top, base, 2.61, red, blast * 0.74, 3.92, 0, h * 0.22, 0, i);
        this.fire(base, 2.4 + 2.61 * seed, h * (0.47 + seed), red, age + i, 0.79 * blast, -sin(a), -cos(a));
      }
      this.smoke(top, 2.47 + seed * 4.03, seed < 0.41 ? soil : ash, 0.62 * blast, i * 0.91);
      this.light(top, 2.23, red, blast * 0.38);
      if (i % 3 === 0)
        this.solid(
          this.shards,
          top,
          1.95 * seed,
          iron,
          blast,
          sin(a + age * 4) * f,
          1,
          cos(a + age * 2) * f,
          0.53
        );
      const q = random(i + 123);
      const t = after - 0.94 * (1 - sqrt(1 - q));
      const point = this.radial(target, a, q * radius);
      this.debris(point, t, 11, 1.28, 11, ember, true);
      if (t > 0)
        this.smoke(
          this.above(point, t * 3),
          2 + t * 4.53,
          ash,
          0.78 * alpha * (1 - smooth(0.42, 1.59, t)),
          i * 0.43
        );
    }
  }
  canopy() {
    const { age, after, remaining, target, p } = this;
    const g = smooth(0, 0.99, age - this.release),
      a = smooth(-0.2, 0.44, remaining);
    if (g * a < 0.0001) return;
    const r = p.radius * g,
      h = 27 * sqrt(g),
      spin = age * 0.213;
    const apex = this.above(target, h);
    this.seal(target, r, sky, 0.77 * a, -spin, 16, clamp(after));
    this.dome(target, r, h, blue, 0.93 * a, spin, age, true);
    this.light(apex, r * 0.27, gold, a, 1, 0, 0.39);
    this.illuminate(this.above(target, h * 0.65), sky, 2.46 * a, r * 1.13);
    this.shadow(target, r * 1.07, 0.36 * a);
    this.seal(apex, r * 0.19, gold, 0.73 * a, spin, 8, 0, 2);
    this.flash(apex, 32, after, gold);
    const spire = this.above(apex, 7.3 * g);
    this.ray(apex, spire, r * 0.042, pearl, a, 0.12);
    this.light(spire, r * 0.12, gold, a, 1, 0, 0.67);
    for (let i = 0; i < 16; i++) {
      const theta = (i * tau) / 16 - spin;
      const pin = this.radial(target, theta, r * 0.96, h * 0.281);
      const foot = this.radial(target, theta, r);
      const next = this.radial(target, theta + tau / 16, r * 0.96, h * 0.281);
      const shoulder = this.radial(target, theta, r * 0.61, h * 0.797);
      this.ray(pin, next, 0.178, gold, 0.61 * a, 0.178, 0, -h * 0.134);
      const wind = 0.41 + 0.22 * sin(i + age * 1.1);
      const strand = this.radial(foot, theta + 0.27, r * 0.084, h * 0.053);
      this.plume(pin, strand, 2.01 * g, sky, (0.21 + 0.36 * wind) * a, 3.61 * g, 0, 0.94, 0, i);
      this.solid(this.shards, pin, g * 1.36, gold, a, sin(theta) * wind, -1, cos(theta) * wind, 0.48);
      this.ray(pin, foot, 0.21, sky, a * 0.47, 0.47);
      this.ray(apex, shoulder, 0.16, pearl, 0.48 * a, 0.17, 0, h * 0.052);
      this.ray(shoulder, pin, 0.16, gold, 0.51 * a, 0.18, 0, h * 0.083);
      this.light(pin, 5.28 * g, pearl, a);
      this.light(foot, 6.56 * g, sky, a);
      const flutter = 0.56 + 0.44 * cos(age * 2.17 + i);
      this.plume(foot, shoulder, 6.17 * g, sky, (0.38 + 0.24 * flutter) * a, 2.14 * g, 0, h * 0.12, 0, i);
      this.sparks(foot, (age * 0.68 + random(i)) % 1, 4.71 * g, gold, a * 0.87, 0, h * 0.41, 0, g * 2.38);
      this.plume(apex, foot, 2.67 * g, blue, flutter * a * 0.29, 12.31 * g, 0, h * 0.207, 0, i);
      for (let k = 0; k < 7; k++) {
        const knot = this.radial(target, theta, r * 0.96, h * (0.281 - 0.0224 * k));
        this.light(knot, (k === 6 ? 2 : 0.84) * g, gold, a);
      }
    }
    for (let i = 0; i < 286; i++) {
      const f = (random(i) + 0.281 * age) % 1,
        theta = i * turn + f * 0.12;
      const point = this.radial(target, theta, r * sqrt(random(i + 47)) * 0.94, f * h * 0.81);
      this.light(point, g * (0.63 + 1.21 * random(i + 71)), i % 3 ? gold : sky, a * sin(f * PI));
    }
  }
  rain(divine) {
    const { p, age, target, remaining, tick } = this;
    const r = p.radius,
      h = divine ? 62 : 27,
      hue = divine ? rose : ember;
    const alpha = smooth(0, divine ? 1.1 : 0.58, age) * smooth(-1.27, -0.31, remaining);
    if (!alpha) return;
    const skyGate = this.above(target, h);
    const open = divine ? smooth(1.24, 1.68, age) : smooth(0.06, 0.57, age);
    const phase = (age * 2) % 1;
    this.seal(target, r, hue, 0.81 * alpha, -age * 0.35, divine ? 16 : 0, phase);
    if (divine) this.seal(target, p.innerRadius, gold, 0.83 * alpha, age * 0.51, 8, phase);
    if (divine) {
      // New arrows emerge from the underside of the storm. Keep
      // drifting banks of warm ash above the falling bright fletching.
      this.shadow(target, r * 1.14, alpha * open * 0.49);
      for (let i = 0; i < 55; i++) {
        const a = i * turn + age * 0.094;
        const k = random(i + 187);
        const top = this.radial(skyGate, a, r * sqrt(k) * open, 6 * cos(a * 2) + 11 * random(i));
        this.smoke(top, (11 + 8 * k) * open, i % 3 ? ash : soil, 0.83 * alpha * open, i * 0.342);
        this.light(
          this.above(top, -6.41),
          14,
          i % 2 ? gold : hue,
          alpha * open * (0.32 + 0.31 * sin(age * 7 + i))
        );
      }
      for (let i = 0; i < 17; i++) {
        const q = (i * tau) / 17 + age * 0.36;
        const top = this.radial(skyGate, q, r * 0.95);
        const base = this.radial(skyGate, q, r * 0.95, -4);
        this.ray(top, base, 0.56, hue, open * alpha, 0.08);
        this.light(top, 6, hue, open * alpha);
        const lance = this.radial(skyGate, q + 0.73, r * 0.38, 4 * sin(age + q));
        this.plume(top, lance, 5.81, hue, open * alpha * 0.57, 2.47, 0, 8.3, 0, i);
        this.sparks(base, (age * 1.21 + random(i)) % 1, 6.41, gold, open * alpha, 0, -11, 0, 8.8);
      }
    }
    const count = divine ? 155 : 46;
    for (let j = 0; j < p.pulses.length; j++) {
      const time = (tick - p.pulses[j]) * DT;
      if (time < -this.flight || time > 1.54) continue;
      const launch = time + this.flight;
      this.arrow(
        this.hand,
        skyGate,
        launch / 0.24,
        3.3,
        divine ? 3.79 : 1.62,
        gold,
        alpha * (1 - smooth(0.17, 0.38, launch)),
        0.72
      );
      this.flash(skyGate, divine ? 21 : 6, launch, hue);
      this.flash(target, divine ? 32 : 12, time, hue);
      for (let i = 0; i < count; i++) {
        const seed = random(i + j * count);
        const theta = i * turn + 0.37 * j,
          d = r * sqrt((i + 0.5) / count);
        const end = this.radial(target, theta, d);
        end.y = this.floor(end.x, end.z) + 0.142;
        const origin = this.radial(skyGate, theta, d * 0.922);
        origin.x -= this.dx * h * 0.168;
        origin.z -= this.dz * h * 0.168;
        const t = time - seed * 0.34;
        const f = 1 + t / this.flight;
        const shade = divine ? (d <= p.innerRadius ? gold : hue) : i % 4 ? hue : gold;
        this.arrow(
          origin,
          end,
          f,
          0.79,
          divine ? 4.84 : 2.77,
          shade,
          alpha * (1 - smooth(0.36, 0.92, t)),
          0.46
        );
        if (t <= 0) continue;
        const fade = 1 - smooth(0.3, 1.18, t);
        this.light(end, divine ? 4.1 : 2.36, shade, alpha * fade * 0.81, 1, 0, 0.14);
        this.crater(end, divine ? 3.31 : 2.14, shade, t, 0.76 * fade, this.bearing, 0.78);
        if (i % 5 === 0) {
          this.debris(end, t, divine ? 6.45 : 4.36, 0.86, 9, shade);
          this.smoke(this.above(end, t * 2.42), 2 + t * 3, soil, fade * 0.72, seed * 43);
          const scale = divine ? 1 : 0.53;
          this.sparks(
            end,
            t * 1.36,
            3.96 * scale,
            shade,
            fade,
            this.dx * 1.68,
            4.29 * scale,
            this.dz * 1.68,
            7.14 * scale
          );
          this.plume(
            end,
            this.above(end, scale * (3 + 7 * seed)),
            2.56 * scale,
            shade,
            0.61 * fade,
            0.73 * scale,
            0,
            0,
            0,
            i
          );
        }
      }
    }
  }

  technique(side, slot) {
    const { p, start, target, age, after, hand, remaining } = this;
    const fade = 1 - smooth(0.42, 1.52, after);
    const sustain = smooth(-0.04, 0.29, remaining);
    const hue = side ? (slot === 3 ? amethyst : ember) : slot === 1 ? gold : sky;
    const power = smooth(-0.61, 0, after) * (1 - smooth(0, 0.44, after));
    this.illuminate(hand, hue, 3.75 * power, this.unit * 2.13);
    this.sparks(hand, age * 1.81, 0.78 * this.unit, hue, fade, this.dx * 0.72, 0.61, this.dz * 0.72, 1.36);
    if (slot === 0) {
      if (side) {
        const end = this.actor(p.target, target.x, target.z);
        const focus = smooth(0, 1.25, age);
        if (after < 0) {
          this.seal(end, 1 + 3 * (1 - focus), ember, 0.86 * focus, age * 3, 8, 0, 1);
          this.light(hand, 1.23 * focus, gold, focus, 1, 0, 0.55);
          this.ray(hand, end, 0.062, ember, 0.61 * focus);
        }
        this.arrow(hand, end, 1 + after / this.flight, 1.15, 5.83, gold, fade, 1.23, true);
        this.shock(end, after, 6.7, 0.54, ember, 14);
        if (after >= 0) this.seal(end, 4.1 * smooth(0, 0.25, after), ember, fade, age, 8);
        this.flash(end, 8, after, ember);
        this.debris(end, after, 5, 0.93, 36, ember);
      } else if (fade > 0) {
        for (let i = 0; i < p.targets.length; i++) {
          const aim = p.targets[i];
          const end = this.actor(aim.id, aim.x, aim.z);
          this.arrow(hand, end, age / 0.16, 1.45 + i * 0.79, 2.47, i % 2 ? sky : gold, fade, 2.7, true);
          this.flash(end, 4.19, age - 0.16, sky);
          this.debris(end, age - 0.16, 3.21, 0.87, 13, pearl);
        }
      }
      return;
    }
    if (slot === 1) {
      if (side) {
        if (!sustain || this.from[12 * p.caster + 9] < 0) return;
        const pivot = this.source.sockets.center;
        const floor = this.ground(pivot.x, pivot.z);
        const size = this.unit;
        this.seal(floor, 1.15 * size, red, 0.94 * sustain, age * 0.67, 8);
        this.dome(floor, 1.08 * size, 1.32 * size, red, 0.69 * sustain, age, age);
        for (let i = 0; i < 8; i++) {
          const q = (tau * i) / 8 + age * 2;
          const point = this.radial(floor, q, size * 0.94, size * (0.47 + 0.192 * sin(age * 4 + i)));
          this.solid(this.arrows, point, size * 0.47, rose, sustain, sin(q), 0.38, cos(q), 2.67);
          this.light(point, size * 0.47, red, sustain);
          const foot = this.radial(floor, q - 0.64, size * 0.92);
          this.plume(foot, point, size * 0.19, red, 0.76 * sustain, size * 0.29, 0, 0.33, 0, i);
          this.sparks(
            point,
            (age * 1.34 + i * 0.27) % 1,
            size * 0.21,
            red,
            sustain,
            sin(q) * 0.47,
            0.31,
            cos(q) * 0.47,
            0.91
          );
        }
      } else if (fade > 0 && after >= 0) {
        const r = p.radius,
          t = smooth(0, 0.44, after);
        this.ray(start, target, 0.67, gold, fade, 0.47, 0, 6);
        this.flash(target, 17, after, gold);
        this.plume(start, target, 1.19, gold, 0.74 * fade, 3.6, 0, 6);
        this.shock(target, after, r, 1.21, gold);
        this.seal(target, r * t, gold, fade, age);
        this.debris(target, after, r * 0.84, 1.51, 86, gold, true);
        for (let i = 0; i < 24; i++) {
          const point = this.radial(target, i * turn, t * r, age * 2 * random(i));
          this.smoke(point, 1.31 + 3.61 * age, soil, 0.61 * fade, i * 0.24);
          this.ray(target, point, 0.56, ember, fade * 0.87, 0.126, 1.26 * sin(i), 0.34, 1.26 * cos(i));
        }
      }
      return;
    }
    if (slot === 2) {
      if (side) this.rain(false);
      else if (sustain) {
        this.flash(target, 5, after, sky);
        for (const aim of p.targets) {
          if (this.from[12 * aim.id + 9] < 0) continue;
          const point = this.actor(aim.id, aim.x, aim.z);
          const rig = this.field.actors[aim.id],
            size = rig.unit.high;
          const base = this.above(point, -size * 0.61);
          this.ray(hand, point, 0.073, gold, fade, 0.088, 0, 1.27);
          this.plume(hand, point, 0.24, sky, 0.67 * fade, 0.53, 0, 1.27, 0, aim.id);
          this.sparks(
            base,
            (age * 0.76 + random(aim.id)) % 1,
            size * 0.52,
            gold,
            0.79 * sustain,
            0,
            size,
            0,
            size * 0.17
          );
          this.dome(
            base,
            Math.max(size * 0.8, 0.55 * rig.unit.span),
            size * 1.31,
            blue,
            sustain,
            age,
            age,
            true
          );
          this.light(this.above(point, size * 0.72), size * 0.33, gold, sustain);
        }
      }
      return;
    }
    if (side) {
      const a = smooth(0, 0.41, age) * sustain,
        r = p.radius;
      if (a < 0.001) return;
      this.seal(target, r, amethyst, a, -age * 0.47, 11, (age * 0.68) % 1);
      this.dome(target, r, r * 0.19, indigo, 0.79 * a, age, age);
      this.ray(hand, target, 0.35, amethyst, fade, 0.81, 0, r * 0.51);
      this.plume(hand, target, 1.06, amethyst, 0.74 * fade, 3.74, 0, r * 0.51);
      this.illuminate(this.above(target, 3.1), amethyst, 3.87 * a, r * 1.29);
      for (let i = 0; i < 81; i++) {
        const f = (random(i) + age * 0.71) % 1,
          q = i * turn + f * 0.16;
        const base = this.radial(target, q, r * (0.54 + 0.46 * random(i + 29)));
        const point = this.above(base, 1 + 10 * f * random(i + 9));
        this.smoke(point, 1.2 + 3 * f, indigo, 0.46 * a * sin(PI * f), i * 0.32);
        this.ray(base, point, 0.21, amethyst, 0.83 * a * sin(PI * f), 0.06, 0.7, 0, 0.7);
        this.light(point, 1.34, amethyst, a * sin(PI * f));
        if (i % 3 === 0) this.sparks(base, f, 2.81, amethyst, a, 0, 7.66, 0, 2.1);
      }
    } else if (fade > 0) {
      for (const portal of [start, target]) {
        const point = this.above(portal, 1.73);
        this.seal(point, 2.71, sky, fade, age * 1.74, 12, 0, 1);
        this.light(point, 4.46, blue, fade, 1, 0, 0.31);
        this.debris(point, after, 6.22, 1.32, 43, lunar);
        for (let i = 0; i < 12; i++) {
          const top = this.radial(point, i * turn, 2.39);
          this.plume(portal, top, 0.68, sky, fade, 0.38, 0, 2.67, 0, i);
        }
      }
      this.ray(start, target, 0.77, blue, fade, 0.71, 0, 3.36);
      for (const aim of p.targets) {
        const origin = this.ground(aim.x, aim.z, 1.03);
        const end = this.actor(aim.id, aim.x + p.x - p.fromX, aim.z + p.z - p.fromZ);
        this.ray(origin, end, 0.34, sky, fade, 0.27, 0, 2.66);
        this.plume(origin, end, 0.88, lunar, 0.61 * fade, 1.44, 0, 2.66, 0, aim.id);
        this.flash(end, 4, after, lunar);
      }
    }
  }
}
