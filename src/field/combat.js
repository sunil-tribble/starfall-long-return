import { airborne, altitude, grandAltitude, fallTicks, frameSlot, modelSlot, slotKind, rigSpan } from '../armada/catalog.js';
import { sternWash } from './contact.js';
import { wrecks, burn, scorchTicks, wreckTicks } from './salvage.js';
import { height, shallows } from './terrain.js';
import { flight, kinetic, maxFlight, motionIndex, poseWindow, unitMotion, shotActors, tracked } from './motion.js';
import { particles, lightCount } from './particles.js';
import { FormationEffects, isFleet, beamTicks, maxWrecks } from './formation-effects.js';

const T = globalThis.THREE;
const limit = (x) => Math.max(0, Math.min(1, x));
const heavyShot = (shot) => {
  const kind = shot.from?.[1] ?? 8;
  return kind === 8 || kind === 9 || kind === 3;
};

// Tracers and sparks must meet on the same armor plate, including when
// the field camera culls the model and only its recorded tile is available.
const faceOffset = (span) => 0.23 * span;
// Reach the main body below a helmet, raised wing or dorsal fin.
const plateHeight = (to, base, high) =>
  base + (to?.[1] === 5 || airborne(to?.[1]) ? high * 0.68 : high * 0.9 + 0.025);
function recordedHeight(to, target, ground, liftAt) {
  const kind = to?.[1];
  const lift = liftAt(kind) || (target?.hover ? rigSpan(target, kind) * 0.113 : 0);
  return plateHeight(to, ground + lift + (airborne(kind) ? 0.022 : 0), target?.high ?? 0.42);
}

// A long ballistic flight plus the first skid stays live even when
// another recorded hit supersedes its old scorch in the same cell.
const plateTicks = 12;
const scarTicks = 96;
const muzzleTicks = 1.67;
const phaseNoise = (t) => Math.sin(t * 0.24) * 2;
const vec = new T.Vector3(),
  end = new T.Vector3(),
  piece = new T.Object3D();
const teamHeat = [0x47c7ff, 0xff5924, 0xb775ff],
  teamCore = [0xd2f8ff, 0xffeda1, 0xfce1ff];
const corona = [0x0f97ff, 0xff3109, 0x9530ff];
// A firing lane is the tactical sentence in a wide battle.  The outer halo
// identifies the faction, while each inner signature stays deliberately
// sparse so a line still reads from its firing socket to its victim.
const impactHeat = [0x8edfff, 0xd82f20, 0xe8b1ff],
  impactCore = [0xe8fbff, 0xffbd9c, 0xfff1ff],
  impactSoot = [0x27313a, 0x39171b, 0x29233c];
const coals = new T.Color(0xff2805);
const hash = (k) => {
  const x = Math.sin(k * 126.34) * 35387.12;
  return x - Math.floor(x);
};

// The same three ticks of impacts compete for light in a small patch of
// ground. Count on the recorded field, independent of the camera and seek
// direction. Half-offset bins keep neighboring hits together across seams.
const neighbors = [0, 1, 65536, 65537];
const salvos = new WeakMap();
function salvo(replay, frame, t) {
  if (salvos.has(frame)) return salvos.get(frame);
  const previous = replay.get(t - 1)?.shots,
    older = replay.get(t - 2)?.shots;
  let cells;
  if (frame.shots.length + (previous?.length ?? 0) + (older?.length ?? 0) > 2) {
    cells = new Map();
    for (const shots of [frame.shots, previous, older]) {
      if (!shots) continue;
      for (const [, , x, z] of shots) {
        const key = Math.floor(x / 200) * 65536 + Math.floor(z / 200);
        for (const offset of neighbors) cells.set(key + offset, (cells.get(key + offset) ?? 0) + 1);
      }
    }
  }
  salvos.set(frame, cells);
  return cells;
}
function overlap(cells, x, z) {
  if (!cells) return 0;
  const key = Math.floor(x / 2) * 65536 + Math.floor(z / 2);
  let count = 0;
  for (const offset of neighbors) count = Math.max(count, cells.get(key + offset) ?? 0);
  return limit((count - 2) / 6);
}

// Keep all three factions readable in the same engagement without adding UI.
// Combine rounds carry a cold machined core, Serein shots pulse as organic
// knots and Oruun fire resolves into a few precise, separated prisms.  The
// signatures are drawn only inside the tracer already budgeted by the replay.
function flightSignature(hot, ax, ay, az, bx, by, bz, side, size, power, seed, crowd) {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  const length = Math.hypot(dx, dy, dz);
  if (length < 0.045 || power < 0.02) return;
  const clear = power * (1 - 0.36 * crowd);
  if (side === 0) {
    // The hard blue bolt has a single cold leading diode.  Keep it a round
    // emitter so the ordinary streak and its impact keep their own stream
    // identities for replay and the barrage budget.
    hot.write(ax + dx * 0.82, ay + dy * 0.82, az + dz * 0.82, size * 0.064, size * 0.064, teamCore[side], 1.14 * clear);
    return;
  }
  const point = (u) => [ax + dx * u, ay + dy * u, az + dz * u];
  if (side === 1) {
    // Two moving nodules make the direction legible without a long, flat
    // neon beam.  The smaller rear nodule disappears first at impact.
    for (const [u, scale] of [[0.68, 1], [0.31, 0.61]]) {
      const [x, y, z] = point(u);
      hot.write(x, y, z, size * (0.093 + 0.026 * scale), size * (0.093 + 0.026 * scale), teamHeat[side], clear * scale, 0, seed * 17 + u, u);
    }
    return;
  }
  // Oruun crystal fire has intentional gaps.  A broken violet line lets the
  // eye follow the shooter and destination through dust and other tracers.
  for (const u of [0.28, 0.68]) {
    const a = Math.max(0, u - 0.105),
      b = Math.min(1, u + 0.105);
    const [x, y, z] = point(a),
      [X, Y, Z] = point(b);
    hot.line(x, y, z, X, Y, Z, size * 0.036, impactCore[side], 0.94 * clear);
  }
}

// Capital hulls are the focal points of a wide shot.  Effects may frame their
// silhouette, never turn their middle into an opaque filter for a fight behind
// them.  Oruun hulls reach this threshold sooner because their profiles are
// deliberately broad at tactical distance.
function silhouetteRadius(span, side) {
  const threshold = side === 2 ? 1.84 : 2.15;
  if ((span ?? 0) < threshold) return 0;
  return span * (side === 2 ? 0.61 : 0.54) + 0.28;
}

// Impacts and wrecks share the same camera and formation for a draw.
// Only the largest hulls can mask them, even during a mass volley.
function silhouettes(screen) {
  const hulls = [];
  for (const [id, view] of screen) {
    const radius = silhouetteRadius(view.span, view.u?.[2]);
    if (radius) hulls.push({ id, x: view.x, z: view.z, radius });
  }
  return hulls;
}

function silhouetteCover(hulls, x, z, first = -1) {
  let cover = 0;
  for (const view of hulls) {
    if (view.id === first) continue;
    const { radius } = view;
    if (Math.abs(x - view.x) >= radius + 0.64 || Math.abs(z - view.z) >= radius + 0.64) continue;
    cover = Math.max(cover, limit(1 - Math.hypot(x - view.x, z - view.z) / (radius + 0.64)));
  }
  return cover;
}

function laneGaps(hulls, ax, az, bx, bz, first, second) {
  const dx = bx - ax,
    dz = bz - az,
    length = Math.hypot(dx, dz);
  if (length < 0.01) return [];
  const gaps = [];
  for (const view of hulls) {
    if (view.id === first || view.id === second) continue;
    const { radius } = view;
    const u = ((view.x - ax) * dx + (view.z - az) * dz) / (length * length);
    if (u <= 0.035 || u >= 0.965) continue;
    const nearX = ax + dx * u,
      nearZ = az + dz * u;
    const offset = Math.hypot(view.x - nearX, view.z - nearZ);
    if (offset >= radius) continue;
    const half = Math.min(0.21, (radius - offset) / length + 0.04);
    gaps.push([Math.max(0.035, u - half), Math.min(0.965, u + half)]);
  }
  return gaps.toSorted((a, b) => a[0] - b[0]);
}

function hotLine(hot, ax, ay, az, bx, by, bz, side, size, fade, gaps = []) {
  const outer = side === 0 ? 0x29b9ff : side === 1 ? 0xd52b31 : 0xb36bff;
  const core = side === 0 ? 0xe0f8ff : side === 1 ? 0xffc1a3 : 0xf7e5ff;
  // The bore-tongue keeps a physical launch at the source; the beaded spine
  // below carries that relationship all the way to the struck plate.  Using
  // separate quads makes the lane survive both smoke and a crowded hot batch.
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az;
  const bore = Math.max(0.045, Math.min(0.86, (gaps[0]?.[0] ?? 0.86) - 0.014));
  hot.line(ax, ay, az, ax + dx * bore, ay + dy * bore, az + dz * bore, size * 0.071, outer, 0.71 * fade, 19);
  hot.line(ax, ay, az, ax + dx * bore, ay + dy * bore, az + dz * bore, size * 0.019, core, 1.16 * fade, 19);
  const distance = Math.hypot(dx, dy, dz);
  // Eight to twelve cells keep a lane continuous at battle distance without
  // turning nine selected relations into a screen-wide picket fence.  Their
  // reduced opacity leaves silhouettes and impact timing intact.
  const cells = Math.min(12, Math.max(8, Math.ceil(distance / 1.08)));
  for (let i = 0; i < cells; i++) {
    const u = (i + 0.5) / cells;
    if (gaps.some(([from, to]) => u > from && u < to)) continue;
    const pulse = 0.78 + 0.22 * Math.sin((i + 1) * 2.73 + side * 1.19);
    const x = ax + dx * u,
      y = ay + dy * u,
      z = az + dz * u;
    hot.write(x, y, z, size * 0.106, size * 0.106, outer, 0.58 * fade * pulse);
    hot.write(x, y, z, size * 0.032, size * 0.032, core, 1.08 * fade * pulse);
  }
  if (side === 1) {
    // Serein paths throb toward their victim in three visible biological
    // knots.  They retain a readable route after the ordinary projectile has
    // arrived and the central impact is already fading.
    for (const [u, scale] of [[0.22, 0.54], [0.52, 0.82], [0.82, 1]])
      hot.write(
        ax + dx * u,
        ay + dy * u,
        az + dz * u,
        size * (0.06 + scale * 0.034),
        size * (0.06 + scale * 0.034),
        outer,
        fade * scale * 0.94,
      );
  } else if (side === 2) {
    // The Oruun route keeps three narrow prismatic seams over the shared
    // filament, producing a crisp segmented spine through dense effects.
    for (const u of [0.17, 0.47, 0.77]) {
      const a = Math.max(0, u - 0.052),
        b = Math.min(1, u + 0.052);
      hot.line(
        ax + dx * a,
        ay + dy * a,
        az + dz * a,
        ax + dx * b,
        ay + dy * b,
        az + dz * b,
        size * 0.044,
        0xffdc91,
        fade * 0.96,
        19,
      );
    }
  }
}

function place(batch, x, y, z, rx, ry, rz, sx, sy, sz, heat = 0, paint = 0) {
  piece.position.set(x, y, z);
  piece.rotation.set(rx, ry, rz, 'YXZ');
  piece.scale.set(sx, sy, sz);
  piece.updateMatrix();
  if (batch.count >= batch.instanceMatrix.count) return;
  // Hull streams are based at the feet. Rotate the burning shell around
  // its center of mass without translating or cloning any shared vertices.
  const pivot = batch.userData.pivot;
  if (pivot) {
    const e = piece.matrix.elements;
    e[12] -= pivot * e[4];
    e[13] -= pivot * e[5];
    e[14] -= pivot * e[6];
  }
  batch.geometry.attributes.tear?.setXY(batch.count, heat, paint);
  batch.setMatrixAt(batch.count++, piece.matrix);
}

// Only wrecks with their own geometry receive a heated seam. A building's
// shell shares its geometry with the intact building and must stay cold.
function bindRupture(batch, span, turbulence) {
  const wound = new T.InstancedBufferAttribute(new Float32Array(batch.instanceMatrix.count * 4), 4);
  batch.geometry.setAttribute('wound', wound.setUsage(T.DynamicDrawUsage));
  batch.material.onBeforeCompile = (shader) => {
    shader.uniforms.hullSpan = { value: span };
    shader.uniforms.oxide = turbulence;
    shader.vertexShader =
      'uniform float hullSpan; attribute vec4 wound; varying vec4 rupture;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 gap=(position-wound.xyz)/hullSpan;
        rupture=vec4(wound.w<0. ? gap.zyx : gap,abs(wound.w)-1.);`,
      );
    shader.fragmentShader =
      'uniform sampler2D oxide; varying vec4 rupture;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // The hot line remains in bind space through the fall. Its two
        // broken lips cool inward and leave oxidized metal in the opening.
        vec3 local=rupture.xyz;
        vec3 grain=texture2D(oxide,local.xz*1.09+local.y*vec2(.79,-.93)).rgb;
        float distanceToVent=length(local*vec3(1.18,.81,.63));
        float fold=sin(local.z*39.+local.y*14.)*.026+(grain.x-.5)*.147;
        float cut=abs(local.x+.31*local.y+fold);
        float rim=abs(cut-.081-.023*sin(local.z*29.));
        float edge=1.-smoothstep(.008,.033,min(cut,rim));
        float nearVent=1.-smoothstep(.124,.421,distanceToVent);
        float crust=(1.-smoothstep(.059,.235,cut))*nearVent;
        diffuseColor.rgb*=1.-.79*crust;
        // Dark islands of scale split up the bright lips. Recesses stay
        // liquid longer, so the last red grains disappear independently.
        float heat=rupture.w*nearVent;
        float melt=smoothstep(.63,.97,grain.y+.32*grain.b+.24*edge+.29*heat-.52*cut);
        float core=heat*melt*(.59+.59*edge);
        totalEmissiveRadiance+=vec3(.28,.009,.001)*heat*crust+
          vec3(4.11,1.19*core*core,.081*core*core)*core;`,
      );
  };
}

export class BattleEffects {
  constructor(scene, roster, shadow, grand = false) {
    this.roster = roster;
    this.liftAt = grand ? grandAltitude : altitude;
    this.formation = grand ? new FormationEffects(roster) : null;
    this.stream = particles(scene, shadow);
    Object.assign(this, wrecks(scene, roster, grand ? maxWrecks : undefined));
    const { turbulence } = this.stream.hot.mesh.material.uniforms;
    for (const [slot, body] of Object.entries(this.remains))
      bindRupture(body, rigSpan(roster[slot], slotKind(slot)), turbulence);
    // Stable light count keeps Three from relinking every surface on a volley.
    this.lamps = Array.from({ length: lightCount }, () => {
      const lamp = new T.PointLight(0xff7124, 0, 2.7, 2);
      scene.add(lamp);
      return lamp;
    });
    this.deaths = new WeakMap();
  }
  begin(catalog, surface = height, rain = 0, field) {
    this.formation?.reset(field);
    const ground = catalog?.ground === undefined ? surface : () => catalog.ground;
    for (const stream of Object.values(this.stream)) {
      stream.count = 0;
      stream.ground = ground;
    }
    for (const batch of this.solids) batch.count = 0;
    this.camera = null;
    // Tracks are written before the impact pass. Both sample the same
    // weather, including the first frame after a mission or camera cut.
    this.rain = rain;
    this.spill = 1;
    this.stream.smoke.sun.set(0, 1, 0);
    for (const lamp of this.lamps) lamp.intensity = lamp.userData.priority = 0;
  }
  finish(fallen) {
    this.stream.smoke.illuminate(this.lamps);
    for (const stream of Object.values(this.stream)) stream.flush();
    const tear = this.fragments.geometry.attributes.tear;
    if (this.fragments.count) {
      tear.updateRange.count = this.fragments.count * 2;
      tear.needsUpdate = true;
    }
    for (const b of this.solids) {
      b.visible = !!b.count;
      if (b.count) {
        const wound = b.geometry.attributes.wound;
        if (wound) {
          wound.updateRange.count = b.count * 4;
          wound.needsUpdate = true;
        }
        b.instanceMatrix.updateRange.count = b.count * 16;
        b.instanceMatrix.needsUpdate = true;
      }
    }
    // A cut can uncover several offscreen wrecks at once. Three r147 uploads
    // their shared hull buffers even with zero instances, so bind each on loss.
    if (fallen?.size && fallen !== this.lastLoss) {
      this.lastLoss = fallen;
      for (const actor of fallen.values()) {
        const hull = this.remains[frameSlot(actor)];
        if (hull) hull.visible = true;
      }
    }
  }
  light(x, y, z, power, size, color = 0xff7124, cooling = 0) {
    // Nearby off-camera events still supply particles. Reserve the three
    // surface lights for bursts whose spill reaches this particular view.
    let priority = power;
    if (this.camera) {
      vec.set(x, y, z).project(this.camera);
      const edge = Math.max(Math.abs(vec.x), Math.abs(vec.y));
      if (vec.z > 1 || vec.z < -1 || edge > 1.4) return;
      priority *= 1 - 0.49 * edge * edge;
    }
    let lamp = this.lamps[0];
    // Multiple hits at a breach compete for one emitter. Keep the strongest
    // source there so the next wreck still lights its own patch of ground.
    vec.set(x, y, z);
    for (const l of this.lamps) {
      if (l.intensity && l.position.distanceToSquared(vec) < 0.45) {
        lamp = l;
        break;
      }
      if (l.userData.priority < lamp.userData.priority) lamp = l;
    }
    if (lamp.userData.priority >= priority) return;
    lamp.userData.priority = priority;
    lamp.color.setHex(color).lerp(coals, cooling);
    lamp.position.set(x, y, z);
    lamp.distance = size;
    lamp.intensity = power;
  }
  engine(hull, span, jets, side, speed, phase, parked) {
    const { hot } = this.stream;
    for (const jet of jets) {
      vec.copy(jet).applyMatrix4(hull);
      if (parked) {
        const power = 0.81 + 0.12 * Math.sin(phase * 0.16 + jet.x);
        hot.write(vec.x, vec.y, vec.z, span * 0.26, span * 0.26, teamHeat[side], power);
        continue;
      }
      const len = 0.061 + speed * 0.163 + 0.013 * Math.sin(phase * 2 + jet.x);
      end.copy(jet);
      end.z -= span * len;
      end.applyMatrix4(hull);
      hot.write(vec.x, vec.y, vec.z, span * 0.3, span * 0.3, teamHeat[side], 1.12);
      hot.line(vec.x, vec.y, vec.z, end.x, end.y, end.z, span * 0.135, teamHeat[side], 1.29);
      hot.line(vec.x, vec.y, vec.z, end.x, end.y, end.z, span * 0.055, teamCore[side], 1.35);
    }
  }
  // Test before constructing a distant actor's full transform. Its only
  // effects are engine exhaust or smoke from a critically damaged hull.
  trailCandidate(u) {
    return !this.formation || (airborne(u[1]) && this.formation.exhaust(u[0])) ||
      (u[5] < 0.35 * u[6] && this.stream.hot.count < 112 && this.stream.smoke.count < 220);
  }
  trail(unit, body, speed, tick, span, high, history) {
    const [id, kind, side, px, pz, hp, max] = unit;
    if (this.formation) {
      if (airborne(kind) && speed > 0.12) this.formation.aircraft(unit, body, speed);
      if (hp >= 0.35 * max) return 0;
    }
    const tracks = !this.roster[modelSlot(kind, side)].armada && tracked(kind);
    const { smoke, hot, marks } = this.stream;
    const height = marks.ground;
    let film = 0;
    if (tracks) {
      // Walk forward through the shared replay window. Water drains from
      // the lugs over 24 ticks, then the last wet imprint dries over 48.
      const past = history.replay && (history.wash ??= []);
      let a, b, wake;
      let soaked = Infinity;
      let distance = 0;
      for (let i = past ? -65 : 0; i <= 10; i++) {
        const row =
          i >= 0
            ? history.rows[Math.min(i, 9)]
            : (past[-i] ??= motionIndex(history.replay.get(Math.floor(tick) + i - 9)));
        const p = row?.live.get(id);
        if (!p) {
          a = undefined;
          soaked = Infinity;
          continue;
        }
        // Anchor every other live sample to a fixed tick. Reconstructing
        // the spacing from the moving tip would slide the entire trail.
        if (i < 10 && row.steering && row.t % 2) continue;
        const x = i === 10 ? body.elements[12] : p[3] / 100;
        const z = i === 10 ? body.elements[14] : p[4] / 100;
        if (a === undefined) {
          a = x;
          b = z;
          continue;
        }
        // Replay history repeats parked hulls for up to 75 ticks.
        if (x === a && z === b) continue;
        const gap = Math.hypot(a - x, b - z);
        if (gap <= 0.09) continue;
        const cx = (a + x) / 2,
          cz = (b + z) / 2;
        const angle = Math.atan2(x - a, b - z);
        a = x;
        b = z;
        const ticks = Math.max(0, 9 - i) + history.alpha;
        const ground = height(cx, cz);
        const wet = shallows(cx, cz, ground);
        if (wet) {
          soaked = ticks;
          distance = 0;
        } else distance += gap;
        const water = limit((24 - soaked + ticks) / 8) * limit(1 - distance / (2.7 * span));
        if (ticks >= 48 || (ticks >= 24 && !water)) continue;
        const age = ticks / 10;
        const seed = id + row.t;
        if ((kind === 3 || kind === 8) && age < 0.68) {
          const radius = span * (0.34 + 1.19 * age);
          const spray = wet || water ? 1 : this.rain;
          const bank = 0.37 * span * Math.sin(1.8 * seed);
          // Heavy drops fall out of the spray close to the running gear.
          // Dry fines roll off the shoulders of the track at different rates.
          smoke.write(
            cx + 0.18 * age + bank * Math.cos(angle),
            ground + 0.04 + (0.21 - 0.11 * spray) * age,
            cz + bank * Math.sin(angle) - 0.09 * age,
            radius * 1.41,
            radius * (0.79 - spray * 0.24),
            wet || water ? 0x9bc8c5 : this.rain ? 0x80959e : 0xab927a,
            (0.61 - 0.31 * this.rain) * Math.min(0.47, gap) * Math.max(0, 1 - age * 1.5),
            1,
            seed,
            age,
            id * 0.62,
          );
        }
        // Stern foam and newly planted wet lugs coexist across the lip.
        if (ticks < 24) {
          const wx = cx - 0.43 * span * Math.sin(angle);
          const wz = cz + 0.43 * span * Math.cos(angle);
          const level = height(wx, wz);
          if (shallows(wx, wz, level))
            (wake ??= []).push([wx, level, wz, span, gap, angle, seed, ticks, !wet]);
          else if (wet) (wake ??= []).push([cx, ground, cz, span, gap, angle, seed, ticks, false]);
        }
        if (wet || (!water && age >= 1)) continue;
        const r = 0.16 * span;
        const sx = (height(cx + r, cz) - height(cx - r, cz)) / (2 * r);
        const sz = (height(cx, cz + r) - height(cx, cz - r)) / (2 * r);
        const contact = limit((0.6 - Math.max(Math.abs(sx), Math.abs(sz))) * 4);
        const stain = water * (1 - (ticks / 48) ** 2);
        const width = span * (kind === 3 ? 0.56 : 0.82);
        marks.write(
          cx,
          ground + 0.011,
          cz,
          width,
          gap * 1.33,
          water ? 0x020e12 : 0x110f0e,
          Math.max(0.39 * (1 - age), 0.94 * stain) * contact,
          6,
          seed,
          gap * 51,
          angle,
          sx,
          sz,
        );
        // One irregular glint along a wet cleat. The broken meniscus
        // disappears sooner than the dark stain left in the stone.
        if (stain > 0.16 && marks.count < marks.cap * 0.8) {
          const side = (hash(seed) < 0.5 ? -1 : 1) * width * (0.29 + 0.09 * hash(seed + 3));
          const tx = cx + side * Math.cos(angle),
            tz = cz + side * Math.sin(angle);
          const y = height(tx, tz);
          if (!shallows(tx, tz, y))
            marks.write(
              tx, y + 0.012, tz, width * 0.29, gap * 0.85,
              0xaccfd5, 0.76 * (stain - 0.16) * contact, 10, seed, 0, angle, sx, sz,
            );
        }
      }
      // Water in the recesses of a skirt outlasts the foam. Sample the
      // same replay history as the trail, so a backwards seek also dries it.
      film = limit(1 - soaked / 48);
      // Prioritize fresh stern spray when the shared stream fills.
      if (wake) for (let i = wake.length - 1; i >= 0; i--) sternWash(this.stream, ...wake[i]);
    }
    if (tracks && speed > 0.045) {
      const before = history.rows[8]?.live.get(id);
      const pastX = (before?.[3] ?? px) / 100,
        pastZ = (before?.[4] ?? pz) / 100;
      vec.set(0, 0.06, -0.32 * span).applyMatrix4(body);
      const f = 0.23 + 0.07 * Math.sin(tick * 0.37 + id);
      const w = (0.53 + 0.38 * speed) * span;
      const foam = shallows(vec.x, vec.z);
      const spray = foam ? 1 : this.rain;
      smoke.write(
        vec.x + (pastX - vec.x) * f,
        vec.y + 0.045 - 0.023 * spray,
        vec.z + (pastZ - vec.z) * f,
        w,
        w * (0.62 - 0.28 * spray),
        foam ? 0xc3edea : this.rain ? 0x92a6ae : 0xbfa182,
        speed * (0.52 - 0.21 * this.rain),
        1,
        id,
        phaseNoise(tick),
        id,
      );
    }
    const damage = limit((0.35 - hp / max) * 3.9);
    if (!damage || (this.formation && (hot.count >= 112 || smoke.count >= 220))) return film;
    vec.set((hash(id) - 0.5) * span * 0.37, high * 0.73, -0.22 * span).applyMatrix4(body);
    const flicker = 0.84 + 0.14 * Math.sin(id + tick * 1.05) + 0.08 * Math.cos(tick * 0.37 + id * 2.8);
    if (damage > 0.58) {
      const w = (damage - 0.5) * 0.71 * span * flicker;
      hot.write(vec.x, vec.y + 0.01, vec.z, w, w * 1.21, 0xffd17b, 0.86, 2, id, phaseNoise(tick));
      hot.write(vec.x, vec.y, vec.z, w * 1.83, w * 1.83, 0xff5718, 0.69);
    }
    for (let i = 0; i < 3; i++) {
      const f = (tick * 0.087 + hash(id) + i / 3) % 1;
      const w = span * (0.21 + f * 0.7);
      const factor = damage * Math.sin(f * Math.PI) * 0.56;
      smoke.write(
        vec.x + f * (0.39 + 0.12 * Math.sin(id)),
        vec.y + f * span * 0.56,
        vec.z - 0.13 * f,
        w,
        w * 1.16,
        0x383641,
        factor,
        1,
        id + i,
        f,
        id + f,
      );
    }
    return film;
  }
  discharge(ax, ay, az, bx, by, bz, side, seed, tick, power, range) {
    const { hot } = this.stream;
    const dx = bx - ax,
      dz = bz - az;
    const length = Math.max(0.01, Math.hypot(dx, dz));
    const scale = Math.min(1.26, length * 0.52 + 0.13);
    const color = corona[side];
    const phase = seed * 29 + tick * 2.7;
    const bow = Math.sin(seed * 36) * 0.18;
    // Choose once from the recorded range so motion never changes the
    // number of joints or relocates a fork during a live discharge.
    const steps = Math.max(11, Math.min(22, Math.ceil(5 + range * 3.6)));
    let x = ax,
      y = ay,
      z = az;
    // One current path between the two sampled sockets. Fine fluctuations
    // travel along the arch while the two corona forks die out in midair.
    for (let i = 1; i <= steps; i++) {
      const u = (i + (i < steps ? 0.74 * (hash(seed + i * 13) - 0.5) : 0)) / steps;
      const envelope = 4 * u * (1 - u) * scale;
      const wave = Math.sin(phase - u * 11.6);
      const lateral = envelope * (bow + 0.067 * wave + 0.124 * (hash(seed + i) - 0.5));
      const lift =
        envelope * (0.151 + 0.052 * Math.sin(phase * 1.3 - u * 15) + 0.104 * (hash(2 * seed + i) - 0.5));
      const px = ax + dx * u + (dz / length) * lateral;
      const py = ay + (by - ay) * u + lift;
      const pz = az + dz * u - (dx / length) * lateral;
      const surge = (0.5 + 0.5 * Math.cos(phase * 2.1 - u * 8.8)) ** 4;
      const width = (0.14 + 0.049 * surge) * (0.81 + 0.19 * scale);
      hot.line(x, y, z, px, py, pz, width, color, power * (0.82 + 0.24 * surge), 8);
      if (i === Math.round(steps * 0.27) || i === Math.round(steps * 0.67)) {
        const sign = u < 0.5 ? 1 : -1;
        let fx = px,
          fy = py,
          fz = pz;
        for (let j = 1; j <= 4; j++) {
          const reach = j * (0.084 + wave * 0.023) * scale;
          const bend = sign * reach + 0.042 * Math.cos(phase + j * 3.8);
          const qx = px + (dx * reach + dz * bend) / length;
          const qy = py + reach * 0.52 + 0.059 * Math.sin(phase + j * 2.6);
          const qz = pz + (dz * reach - dx * bend) / length;
          hot.line(fx, fy, fz, qx, qy, qz, 0.142 - j * 0.017, color, power * (0.91 - j * 0.17), 8);
          fx = qx;
          fy = qy;
          fz = qz;
        }
      }
      x = px;
      y = py;
      z = pz;
    }
    const mx = (ax + bx) * 0.5,
      mz = (az + bz) * 0.5;
    // Allow the cooler corona to read through warm dust without
    // overexposing the narrow white filament.
    const spill = power * (side || shallows(mx, mz, hot.ground(mx, mz)) ? 1 : 1.42);
    hot.project(mx, mz, 1.54, length + 1.2, color, 0.155 * spill, 7, 0, 0, Math.atan2(-dx, dz));
    hot.write(mx, (ay + by) * 0.5 + 0.15, mz, 1.16, 1.16, color, 0.17 * spill);
    hot.write(bx, by, bz, 0.63, 0.63, color, 0.67 * spill);
    this.light(mx, (ay + by) * 0.5 + 0.31, mz, 0.92 * spill, 1.86, color);
  }
  // A small number of sustained firing lanes are a diegetic substitute for
  // tactical arrows.  They are selected from actual recent shots, begin at a
  // rendered weapon socket and end on the struck plate.  The thin white core
  // survives haze while the wider faction color still says who owns the fire.
  relation(shot, age, screen, crowd = 0, hulls = silhouettes(screen)) {
    const { x, z, tx, tz, from, to } = shot;
    const side = from?.[2] ?? 0,
      kind = from?.[1] ?? 8;
    const source = screen.get(from?.[0]),
      contact = screen.get(to?.[0]);
    if (!source || !contact) return;
    const unit = this.roster[modelSlot(kind, side)],
      target = this.roster[frameSlot(to)];
    const dx = tx - x,
      dz = tz - z,
      range = Math.max(0.01, Math.hypot(dx, dz));
    const reach = Math.min(range * 0.46, rigSpan(unit, kind) * (kind === 9 ? 0.37 : kind === 8 ? 0.455 : 0.32));
    const ax = source.tip?.x ?? source.x + (dx * reach) / range,
      az = source.tip?.z ?? source.z + (dz * reach) / range;
    const ay =
      source.tip?.y ??
      Math.max(
        this.stream.hot.ground(ax, az) + 0.095,
        source.base + unit.high * 0.68,
      );
    const bx = contact.x,
      bz = contact.z,
      by = plateHeight(to, contact.base, target.high);
    const fade = limit((4.9 - age) / 2.25) * (1 - 0.38 * crowd);
    if (fade < 0.03) return;
    const size = heavyShot(shot) ? 1 : 0.7;
    const gaps = laneGaps(hulls, ax, az, bx, bz, from?.[0], to?.[0]);
    hotLine(this.stream.hot, ax, ay, az, bx, by, bz, side, size, fade, gaps);
  }
  volley(shot, t, age, screen, arc, crowd = 0, barrel = 0, port) {
    const { x, z, tx, tz, from, to } = shot;
    const { hot } = this.stream;
    const sample = hot.ground;
    const side = from?.[2] ?? 0,
      k = from?.[1] ?? 8;
    const unit = this.roster[modelSlot(k, side)],
      span = rigSpan(unit, k);
    const target = to ? this.roster[frameSlot(to)] : null;
    const dx = tx - x,
      dz = tz - z,
      range = Math.max(0.01, Math.hypot(dx, dz));
    const id = from?.[0] ?? 0,
      seed = hash(id + t);
    const source = screen.get(id),
      contact = screen.get(to?.[0]);
    const pitch = airborne(to?.[1]) && !airborne(k) ? 0.08 : 0;
    const reach = Math.min(range * 0.46, span * (k === 9 ? 0.37 : k === 8 ? 0.455 : 0.32));
    const offset = span * (k === 8 ? 0.072 : k === 9 ? 0.16 : 0) * ((t + id) % 2 ? 1 : -1);
    const tip = port ?? source?.tip;
    const ax = tip?.x ?? (source?.x ?? x) + (dx * reach + dz * offset) / range;
    const az = tip?.z ?? (source?.z ?? z) + (dz * reach - dx * offset) / range;
    const ay =
      tip?.y ??
      Math.max(
        sample(ax, az) + 0.095,
        (source?.base ?? sample(x, z) + (this.liftAt(k) || (unit.hover ? 0.113 * span : 0)) + 0.022) + unit.high * 0.68 + pitch,
      );
    const hitX = contact?.x ?? tx,
      hitZ = contact?.z ?? tz;
    // Heavy units vent down the bore. Keep its short tongue attached
    // to the socket even if only the low-cost pulse fits the arc budget.
    const gun = k === 8 && !unit.armada;
    const flash = limit(1 - age / (0.94 - crowd * 0.31)) ** 1.48;
    if (gun && flash) {
      const ux = hitX - ax,
        uy = contact ? contact.base + contact.high * 0.74 - ay : 0,
        uz = hitZ - az;
      const reach = Math.min(0.49 / Math.hypot(ux, uy, uz), 0.57) * (0.73 + 0.27 * flash);
      hot.line(
        ax, ay, az, ax + ux * reach, ay + uy * reach, az + uz * reach,
        0.29, teamHeat[side], flash * 1.36, 19,
      );
    }
    if (arc) {
      const hitY = contact.base + contact.high * 0.74;
      const power = limit((muzzleTicks - age) / 1.06) ** 1.18 * (0.93 + 0.07 * Math.cos(seed + age * 7));
      this.discharge(ax, ay, az, hitX, hitY, hitZ, side, hash(id * 73 + to[0]), t + age, power, range);
      hot.write(ax, ay, az, 0.67, 0.67, corona[side], (gun ? 0.48 : 0.84) * power);
      if (!gun) hot.write(ax, ay, az, 0.24, 0.24, teamCore[side], 1.84 * power);
      return;
    }

    // Set the tracer on the same near face as the strike. The head stops
    // there while the tail catches up, even when the target is moving.
    const delay = flight(shot, range);
    const edge = target ? faceOffset(rigSpan(target, to[1])) / range : 0;
    const hitY = contact
      ? plateHeight(to, contact.base, target.high)
      : recordedHeight(to, target, sample(tx, tz), this.liftAt);
    const ux = hitX - dx * edge - ax;
    const uz = hitZ - dz * edge - az;
    const uy = hitY - ay;
    const head = delay ? limit(0.1 + (0.9 * age) / delay) : 1;
    const falling = this.formation && k === 7 && !airborne(to?.[1]);
    // Keep the vapor path anchored until contact. It then clears from
    // the muzzle forward so each streak still points to its own target.
    const tail = limit((age - delay - 0.08) / 0.57);
    const ex = ax + ux * head,
      ey = ay + uy * (falling ? head * head : head),
      ez = az + uz * head;
    if (this.formation) {
      if (shot.guided)
        return this.formation.missile(this, shot, age, delay, ax, ay, az, ux, uy, uz, flash, crowd);
      const fleet = isFleet(k);
      const featured = id === this.formation.focus || id === this.formation.target;
      const width = k === 9 ? (barrel ? 0.23 : 0.43) : k === 13 ? 0.32 : fleet ? 0.257 : heavyShot(shot) ? 0.187 : 0.114;
      const decay = limit((age - delay) / beamTicks(k));
      const strength = (1 - decay * decay) * (1 - 0.37 * crowd);
      // Heavy barrels throw a short fan across the bore before their
      // longer flight ribbons cool. Keep close salvos on the muzzle and
      // ignite a separate ground dust wake below the siege carriage.
      if ((k === 4 || k === 8 || k === 3 || fleet) && !barrel &&
        this.formation.field?.distance < 86 && hot.count < 192) {
        if (flash) {
          const reach = Math.min(0.54, span * (fleet ? 0.46 : 0.69) / Math.sqrt(ux * ux + uy * uy + uz * uz));
          hot.line(ax, ay, az, ax + reach * ux, ay + reach * uy, az + reach * uz,
            0.71 * span, teamHeat[side], flash * (1.33 - 0.59 * crowd), 19);
        }
        if (k === 4 && age > 0.12) {
          const u = age / beamTicks(k), r = span * (0.54 + 2.29 * (1 - (1 - u) ** 3));
          this.stream.marks.project(ax, az, r, r * 0.74, 0xd9bd98, 0.71 * strength * (1 - u), 10,
            seed * 14, u, Math.atan2(-dx, dz));
        }
      }
      if (k === 4 && range > 1 && !airborne(to?.[1]) && hot.count < 360) {
        // The siege cannon reports contact immediately. Trace the cooling
        // ballistic path back from the strike without delaying its damage.
        const rise = Math.min(1.85, range * 0.25);
        const start = decay * decay;
        let x = ax + ux * start, y = ay + uy * start + 4 * rise * start * (1 - start), z = az + uz * start;
        for (let i = 1; i <= 5; i++) {
          const u = start + (1 - start) * i / 5;
          const a = ax + ux * u, b = ay + uy * u + rise * 4 * u * (1 - u), c = az + uz * u;
          hot.line(x, y, z, a, b, c, 0.158, teamHeat[side], 1.04 * strength, 24, (i - 1) / 5, i / 5);
          x = a; y = b; z = c;
        }
        if (flash) hot.write(ax, ay, az, 0.73, 0.73, teamCore[side], 1.32 * flash);
        return;
      }
      if (falling) {
        // Expose just the hot end of a falling bomb. Both endpoints are
        // on the same parabola and meet the recorded plate at flight().
        const u = head - (1 - decay) * Math.min(head, 0.31);
        hot.line(ax + ux * u, ay + uy * u * u, az + uz * u,
          ex, ey, ez, barrel ? 0.15 : 0.23, 0xffd194, 1.76 * strength, 9);
        hot.write(ex, ey, ez, 0.37, 0.37, teamHeat[side], strength);
        if (flash) hot.write(ax, ay, az, 0.41, 0.41, teamCore[side], flash);
        return;
      }
      const start = fleet ? 0 : decay * decay;
      const surge = barrel ? 0.74 + 0.21 * Math.sin(7 * age - 1.81 * barrel) : 1;
      hot.line(
        ax + ux * start, ay + uy * start, az + uz * start,
        ex, ey, ez, width, corona[side], strength * (fleet ? 1.12 * surge : 0.74),
        21, delay && age < delay ? 1 : 0.08 + decay * 1.13 - barrel * 0.11, featured ? side + 3 : side,
      );
      if (fleet || flash) {
        const w = width * (fleet ? 3.56 : 2.9);
        const power = fleet ? (0.51 * strength + flash) * surge : flash;
        hot.write(ax, ay, az, w, w, teamHeat[side], power);
        if (fleet) {
          hot.write(ax, ay, az, w * 0.4, w * 0.4, teamCore[side], 1.65 * power);
          if (!barrel) {
            hot.line(ax, ay, az, ex, ey, ez, 1.64 * width, corona[side], 0.36 * strength);
            this.light(ax, ay + 0.15, az, 3.1 * power, 2.3 * span, teamHeat[side]);
          }
        }
      }
      if (age < delay) hot.write(ex, ey, ez, width * 2.2, width * 2.2, teamCore[side], 1.57);
      return;
    }
    const bx = ax + ux * tail,
      by = ay + uy * tail,
      bz = az + uz * tail;
    const size = heavyShot(shot) ? 1 : 0.67;
    const power = limit(1 - (age - delay) / 0.65);
    if (power) {
      // Do not let a dense volley become a single white sheet.  The broad
      // faction halo sits behind a narrow readable center, then the faction
      // signature gives the moving head a different cadence for each army.
      hot.line(bx, by, bz, ex, ey, ez, size * 0.1, corona[side], power * 0.68);
      hot.line(bx, by, bz, ex, ey, ez, size * 0.046, teamHeat[side], power * 1.48);
      flightSignature(hot, bx, by, bz, ex, ey, ez, side, size, power, seed, crowd);
      if (age < delay) {
        // One short exposure aligned to the bore, with a grazing reflection
        // that travels with the shell across the wet apron.
        const shutter = Math.min(head - tail, 0.14);
        hot.line(
          ex - ux * shutter, ey - uy * shutter, ez - uz * shutter,
          ex, ey, ez, size * 0.071, teamCore[side], 1.72,
        );
        if (k === 3) {
          const wet = shallows(ex, ez, sample(ex, ez));
          hot.project(ex, ez, 1.12, 1.62, corona[side], wet ? 0.31 : 0.14, 7, 0, 0, Math.atan2(-dx, dz));
        }
      }
    }

    if (flash) {
      hot.write(ax, ay, az, 0.64 * size, 0.64 * size, teamHeat[side], (gun ? 0.74 : 1.37) * flash);
      if (!gun) hot.write(ax, ay, az, 0.29 * size, 0.29 * size, teamCore[side], 1.86 * flash);
      this.light(ax, ay + 0.09, az, size * size * 1.76 * flash, 1.46 * size, teamHeat[side]);
    }
    if (k !== 3 || unit.armada) return;
    // Assault muzzle brake. The lateral jets split the flash, then
    // expanding gas travels forward and out as the bore goes dark.
    const u = age / muzzleTicks;
    const spread = 1 - (1 - u) ** 3;
    const vapor = limit(age * 4) * (1 - u) ** 1.6;
    const along = 0.055 + 0.27 * spread;
    for (let sign = -1; sign <= 1; sign += 2) {
      const across = sign * (0.047 + 0.23 * spread);
      const px = ax + (dx * along + dz * across) / range;
      const pz = az + (dz * along - dx * across) / range;
      const py = ay + 0.17 * u * u;
      if (flash) hot.line(ax, ay, az, px, py, pz, 0.13, teamCore[side], 1.42 * flash);
      const w = 0.12 + 0.52 * spread;
      this.stream.smoke.write(
        px, py, pz, w, w * 0.64, 0xa7babc, 0.48 * vapor,
        1, 13 * seed + sign, u, sign * (0.14 + u), 0.39 * flash,
      );
    }
  }
  // Secondary contact stays at the landing point while a plate skips on.
  kick(x, y, z, size, seed, t) {
    const { marks, smoke } = this.stream;
    const wet = shallows(x, z, y);
    const w = (0.23 + 0.67 * t) * size;
    const fade = (1 - t) ** 2;
    smoke.write(
      x,
      y + 0.072 + (wet ? 0.26 : 0.13) * t,
      z,
      w,
      w * (wet ? 1.44 : 0.64),
      wet ? 0xddffff : 0xc09b72,
      (wet ? 0.81 : 0.49) * fade,
      1,
      seed * 13,
      t,
      (seed - 0.5) * 0.91,
    );
    if (wet) marks.project(x, z, w * 1.6, w * 1.6, 0xd7ffff, 0.89 * fade, 10, seed * 9, t);
  }
  // Reconstruct a whole flight from the recorded impact. Large panels
  // turn end over end and skid on one corner before the broad face lands.
  eject(x, y, z, dx, dz, age, size, seed, spin, fade, paint = 0) {
    const { hot, marks } = this.stream;
    const sample = marks.ground;
    const panel = paint !== 0;
    const flight = panel ? 6.3 + seed * 2.78 : 4 + seed * 6;
    const j = limit(age / flight);
    const skip = limit((age - flight) / (1.16 + seed * 1.53));
    const landX = x + dx,
      landZ = z + dz;
    const landing = sample(landX, landZ);
    const splash = j === 1 && shallows(landX, landZ, landing);
    // Water absorbs the panel's horizontal momentum. Keep the crown at
    // first contact as the metal rolls below the surface.
    if (splash && skip === 1) return;
    const bounce = splash ? 0 : skip * (1 - skip);
    const drift = j * (1.19 - 0.19 * j) + (splash ? 0 : 0.17 * skip * (1.68 - 0.68 * skip));
    const px = x + dx * drift,
      pz = z + dz * drift;
    const floor = sample(px, pz);
    const lift = size * (panel ? 2.72 + seed * 2.3 : 1.9 + seed * 3.74);
    const py =
      0.021 +
      (j < 1
        ? Math.max(floor, y + (landing - y) * j + j * (1 - j) * lift)
        : splash ? landing - skip * size * 0.31 : floor + bounce * lift * (panel ? 0.14 : 0.084));
    if (j === 1 && skip < 1) {
      this.kick(landX, landing, landZ, size * 1.31, seed, skip);
      if ((panel || seed > 0.41) && !splash) {
        // A plate's first contact sends a short flash along the scrape.
        // The hard flare dies first, leaving its groove to cool in place.
        const flare = (1 - skip) ** 3;
        const reach = size * (panel ? 0.29 : 0.21);
        const sparkY = landing + 0.056;
        hot.write(landX, sparkY, landZ, reach * 2.4, reach * 2.4, 0xff6b11, 1.24 * flare);
        hot.line(
          landX,
          sparkY,
          landZ,
          landX + dx * reach,
          sparkY + reach * seed,
          landZ + dz * reach,
          reach * 0.48,
          0xffc653,
          2.63 * flare,
          9,
        );
      }
    }
    const w = (panel ? 0.192 + 0.089 * seed : 0.044 + 0.12 * seed) * size * fade;
    if (skip && (panel || seed > 0.41) && !shallows(px, pz, floor)) {
      // A skipping plate cuts a short groove from first contact to rest.
      const length = Math.hypot(px - landX, pz - landZ);
      const angle = Math.atan2(pz - landZ, px - landX);
      marks.project(
        (px + landX) / 2,
        (pz + landZ) / 2,
        length + w * 2.12,
        w * 1.72,
        0x160e0b,
        0.86 * fade,
        17,
        seed * 17,
        0,
        angle,
      );
      if (age < 20)
        hot.project(
          landX,
          landZ,
          w * 4.3,
          w * 3.4,
          0xff5719,
          0.63 * limit((20 - age) / 14) ** 2,
          7,
          0,
          0,
          angle,
        );
    }
    // A landed chip can still cut a groove after the fragment batch fills.
    // Once marked, only a chip in flight needs a matrix for its glowing tip.
    if (j === 1 && this.fragments.count >= this.fragments.instanceMatrix.count) return;
    const heat = limit(1 - age / (panel ? 18 : 9)) * (0.73 + 0.38 * seed);
    const yaw = Math.atan2(dx, dz) + j * (1.4 + spin * 4.3) + skip * 1.31;
    // Use the panel's local axes for the resting incline. A flat decal
    // against a bank would leave the downhill edge suspended in the air.
    let pitch = 0.12 * seed,
      roll = 0.064 * seed;
    if (panel && skip) {
      const ax = Math.cos(yaw) * w * 0.5,
        az = Math.sin(yaw) * w * 0.5;
      pitch -= Math.atan2(sample(px + az, pz + ax) - sample(px - az, pz - ax), w) * skip;
      roll += Math.atan2(sample(px + ax, pz - az) - sample(px - ax, pz + az), w) * skip;
    }
    const twist = (1 - j) * (seed > 0.5 ? -1 : 1);
    place(
      this.fragments,
      px,
      py,
      pz,
      twist * (6.28 + 5.86 * spin) + pitch + bounce * 2.35,
      yaw,
      twist * (1.7 + 4.33 * seed) + roll + bounce * 1.64,
      w * (panel ? 1.09 + 0.52 * spin : 0.76 + 1.39 * spin),
      w * (panel ? 0.21 : 0.32),
      w * (panel ? 1.14 - 0.64 * spin : 0.55 + 0.54 * seed),
      heat,
      paint,
    );
    if (j < 1) {
      // The glow and brief trail originate on the hot torn corner, so
      // the streak follows the spin instead of painting over the plate.
      vec.set(0.46, 0.18, 0.07).applyMatrix4(piece.matrix);
      hot.write(vec.x, vec.y, vec.z, 0.27, 0.27, 0xff731c, heat * (1 - j) * 1.27);
      if (panel && age > 0.15) {
        const exposure = Math.min(j, 0.071);
        hot.line(
          vec.x - dx * exposure,
          vec.y - (lift * (1 - 2 * j) + floor - y) * exposure,
          vec.z - dz * exposure,
          vec.x,
          vec.y,
          vec.z,
          0.076 * size,
          0xff8b21,
          1.47 * heat * (1 - j),
        );
      }
    }
  }
  strike(shot, t, age, screen, retain = false, crowd = 0, hulls = silhouettes(screen), detailed = true, barrel = 0) {
    const { tx, tz, from, to } = shot;
    const { hot, marks, smoke } = this.stream;
    const side = from?.[2] ?? 0;
    const seed = hash(t * 73 + (from?.[0] ?? 0) * 19 + tx + tz * 37);
    const fleet = this.formation && isFleet(from?.[1]);
    const heavy = heavyShot(shot) || fleet;
    const size = fleet ? (barrel || from[1] === 11 ? 1.16 : 1.57) : heavy ? 1 : 0.68;
    const target = to && this.roster[frameSlot(to)];
    const sample = marks.ground;
    const ground = sample(tx, tz);
    const wet = shallows(tx, tz, ground);
    const high = target?.high ?? 0.42;
    const air = airborne(to?.[1]);
    const fade = retain && !wet && !air ? limit((scarTicks - age) / 43) : 0;
    const plate = heavy && to && !air && !wet;
    if (age >= 5 && !fade && !(plate && age < plateTicks)) return;
    const y = recordedHeight(to, target, ground, this.liftAt);
    const bearing = Math.atan2(shot.z - tz, shot.x - tx);
    const targetSpan = target ? rigSpan(target, to[1]) : size;
    const targetView = screen.get(to?.[0]);
    const protectedHull = targetView && silhouetteRadius(targetView.span ?? targetSpan, to?.[2]) ? 0.58 : 0;
    // Keep impact energy on the armor, but peel back secondary debris when a
    // capital hull occupies the same central fight. This prevents a purple
    // capital or any future large rig from becoming a smoke-shaped occluder.
    const silhouette = age < 5 ? Math.max(protectedHull, silhouetteCover(hulls, tx, tz, to?.[0])) : 0;
    const debrisClarity = 1 - 0.62 * silhouette;
    const edge = shot.vertical ? 0 : faceOffset(targetSpan);
    const dx = Math.cos(bearing) * edge,
      dz = Math.sin(bearing) * edge;
    // A glancing hit skims off one side in a tight fan. A square hit
    // vents upward for longer. Keep these choices stable across seeks.
    const glance = hash(seed * 97);
    const shear = (seed < 0.5 ? -1 : 1) * glance;
    const a = age + seed * 0.14;
    const duration = (3.68 - 1.98 * glance) * (1 - 0.46 * crowd);
    const exposure = 1 - 0.58 * crowd;
    // A direct anti-air hit leaves a flak burst where the fuse opened.
    // The aircraft can outrun it. Siege pressure rolls along the deck
    // instead, pushing a pair of ground plumes away from the shell.
    if (this.formation && detailed && this.formation.field?.distance < 86 &&
      (air ? shot.guided || fleet || from?.[1] === 2 : from?.[1] === 4 && !wet)) {
      const u = limit(age / 4.86);
      const drift = 1 - (1 - u) ** 3;
      const pressure = limit(u * 9) * (1 - u) ** 1.41 * exposure * debrisClarity;
      const span = size * (air ? 0.91 : 1.9);
      const rad = span * (0.22 + 1.14 * drift);
      if (!air) marks.project(tx, tz, rad * 2.42, rad * 2.42, 0xffa667, pressure, 5, seed * 11, u, bearing);
      for (const sign of [-1, 1]) {
        const a = bearing + sign * (1.22 + 0.84 * glance);
        const x = tx + Math.cos(a) * rad * 0.48 + u * u * 0.38;
        const z = tz + Math.sin(a) * rad * 0.48 - u * u * 0.14;
        smoke.write(x, (air ? y : ground + 0.13) + span * u * (0.41 + sign * 0.24), z,
          rad, rad * (air ? 0.91 : 0.64), air ? impactSoot[side] : 0xc0a585,
          (air ? 0.59 : 0.72) * pressure, 1, seed * 13 + sign, u, a, 0.92 * (1 - u) ** 3);
      }
    }
    if (this.formation && from?.[1] === 7 && !air) {
      // The feed records the primary bomb followed by its actual splash
      // contacts. Stagger the rising pressure fronts across that footprint.
      const u = (age - barrel * 0.38) / 3.8;
      if (u >= 0 && u < 1) {
        const roll = (1 - (1 - u) ** 3) * (barrel ? 0.89 : 1.28);
        const radius = 0.47 + 1.63 * roll;
        const strength = limit(u * 9) * (1 - u * u) * (1 - 0.41 * crowd);
        smoke.write(tx, ground + 0.27 + 0.76 * u, tz, radius, radius * (0.93 + 0.4 * u),
          wet ? 0xc4edf2 : 0xff530c, strength, wet ? 1 : 20, seed * 13, u, bearing);
        if (detailed)
          marks.project(tx, tz, 1.71 * radius, 1.71 * radius, wet ? 0xe1ffff : 0xff9836,
            strength * (1 - u), wet ? 12 : 5, seed * 11, u, bearing);
      }
    }
    if (fade) {
      // The footprint stays on the struck tile as a surviving hull moves on.
      const cx = tx + dx,
        cz = tz + dz;
      const w = size * (0.84 + 0.68 * seed);
      marks.project(
        cx,
        cz,
        w * 1.22,
        w * 0.81,
        0x1e1714,
        (heavy ? 0.83 : 0.65) * fade * limit(a * 1.82),
        15,
        seed * 17,
        0,
        bearing,
      );
      if (age < 12)
        hot.project(cx, cz, w * 1.55, w * 1.19, 0xff6018, 0.35 * exposure * (1 - age / 12) ** 2, 7, 0, 0, bearing);
    }
    // Only the contact flare follows moving armor. A moving target
    // can outrun the debris and pressure wave from the original strike.
    if (a < duration) {
      // The projectile drives debris, but the exposed plate limits the
      // luminous area. A cannon strike must leave a suit's outline visible.
      const flareSize = Math.min(size, targetSpan * (fleet ? 1.52 : 1)) * (1 - 0.27 * crowd);
      const px = (targetView?.x ?? tx) + dx,
        pz = (targetView?.z ?? tz) + dz;
      const py = targetView ? plateHeight(to, targetView.base, high) : y;
      const u = a / duration;
      // Offset the peak, never the hit or the launch of the first chip.
      const peak = 0.12 + (0.33 + 0.34 * crowd) * seed;
      const flash = limit(1 - Math.abs(a - peak) / (1.04 - 0.31 * glance - 0.39 * crowd)) ** 1.61;
      const heat = (1 - u) ** 1.36 * exposure;
      // The armor damage is still hot metal, but its first reflected color
      // belongs to the weapon that arrived.  That links an impact back to
      // a firing lane before the physical orange afterglow takes over.
      const tint = wet ? impactCore[side] : impactHeat[side];
      const glow = flareSize * (0.91 + 1.09 * u) * this.spill;
      hot.write(px, py, pz, glow, glow, tint, 0.37 * heat + 0.28 * flash);
      if (this.formation && detailed && (fleet || shot.guided || (heavy && !air))) {
        const span = flareSize * (0.64 + 1.37 * (1 - (1 - u) ** 3));
        hot.write(px, py, pz, span, span * (air ? 0.91 : 0.53), tint, 0.67 * heat, 26, seed, u, shear);
      }
      const width = flareSize * (0.38 + 0.44 * glance);
      const ox = width * Math.sin(bearing),
        oz = width * Math.cos(bearing);
      hot.write(
        px + ox * shear * u,
        py + u * flareSize * (0.63 - 0.5 * glance),
        pz - oz * shear * u,
        width,
        flareSize * (1.18 - 0.65 * glance),
        impactCore[side],
        1.02 * heat + 0.62 * flash,
        2,
        seed * 12,
        u,
        shear,
      );
      hot.write(px, py, pz, 0.37 * flareSize, 0.37 * flareSize, impactCore[side], 1.57 * flash + 0.31 * heat);
      hot.line(px - ox, py, pz + oz, px + ox, py, pz - oz, 0.112 * flareSize, impactCore[side], flash * glance * 1.34);
      const energy = (heat + 0.74 * flash) * flareSize * flareSize;
      if (detailed || fleet) this.light(px, py + 0.23, pz, 2.77 * energy, 2.81 * flareSize, tint);
      if (!air && detailed)
        hot.project(px, pz, 2.81 * flareSize, 2.23 * flareSize, tint, (wet ? 0.13 : 0.18) * energy, 7, 0, 0, bearing);
    }
    if (!detailed) return;
    // The leading chip from a heavy hit is part of the hit unit's armor.
    // Even after another volley claims the scar, finish its first bounce.
    if (plate) {
      const damage = to[6] ? limit(1 - to[5] / to[6]) : 0;
      const angle = bearing + shear * 1.47 + (seed - 0.5) * 0.61;
      const range = 1.14 + 0.81 * glance;
      this.eject(
        tx + dx,
        y,
        tz + dz,
        Math.cos(angle) * range,
        Math.sin(angle) * range,
        age,
        0.74 + 0.37 * damage,
        seed,
        glance,
        fade || limit((plateTicks - age) / 2),
        to[2] ? 1 : -1,
      );
    }
    // The long, fast sparks cool first. Heavier chips tumble down through
    // the spray and lift a small puff of dust at their own landing time.
    const count = age >= 5 ? 1 : Math.round((heavy ? 34 : 21) * (0.56 + 0.44 * seed) * exposure * debrisClarity);
    for (let i = plate ? 1 : 0; i < count; i++) {
      // Only the leading chips can kick dust or submit physical debris.
      if (i >= (heavy ? 3 : 2) && hot.full) break;
      const n = hash(seed * 991 + i),
        chip = i < (heavy ? 3 : 2);
      const life = chip ? 2.11 + n * 1.26 : 1.09 + n * 2.65;
      // Sparks leave the peeling edge in sequence. Mechanical fragments
      // keep their original launch clock and ground-contact timing.
      const launch = chip || i % 4 === 0 ? 0 : 0.47 * hash(seed * 887 + i);
      const u = (a - launch) / life;
      if (u <= 0) continue;
      // Keep the first chip on its actual trajectory through landing. Older
      // impacts reconstruct this one piece without replaying the whole spray.
      const keep = i === 0 && fade;
      if (u >= 1 && !keep && (!chip || a > life + 1.62)) continue;
      // The long splinters fan back off the facing plate. Slower fragments
      // fall around the chassis, breaking the silhouette of a uniform ring.
      const spray = !chip && (i % 2 === 0 || glance > 0.65);
      const angle =
        bearing +
        (spray ? shear * 1.31 + (2.29 - 1.86 * glance) * (hash(seed * 73 + i) - 0.5) : i * 2.399 + 1.37 * n);
      const radius = size * (0.51 + 1.12 * hash(seed * 33 + i)) * (spray ? 0.91 + 0.69 * glance : 0.68);
      const vx = Math.cos(angle) * radius,
        vz = Math.sin(angle) * radius;
      const f = Math.min(1, u);
      const travel = f * (1.63 - 0.63 * f);
      const px = tx + dx + vx * travel,
        pz = tz + dz + vz * travel;
      const floor = sample(px, pz);
      if (u >= 1) {
        if (a < life + 1.62) this.kick(px, floor, pz, size, n, (a - life) / 1.62);
        if (keep && !shallows(px, pz, floor)) {
          const w = size * (0.074 + 0.072 * n) * fade;
          place(this.fragments, px, floor + 0.014, pz, 0.113, bearing + 11, 0.16, w * 1.42, w * 0.31, w);
          marks.project(px, pz, w * 3.18, w * 1.63, 0x170f0c, 0.65 * fade, 4, n * 11, 0, angle);
        }
        continue;
      }
      const lift = size * (0.47 + 2.95 * n * n) * (spray ? 1.41 - glance : 1);
      const py = y + (floor + 0.025 - y) * f * f + lift * f * (1 - f);
      if (chip && plate) {
        const w = (0.057 + n * 0.035) * limit((1 - f) * 8);
        place(this.bolts, px, py, pz, angle + f * 15, bearing + f * 8, angle - f * 7, w, w * 1.19, w);
      } else if (chip) {
        const w = keep ? size * (0.074 + 0.072 * n) : size * (0.053 + 0.039 * n) * limit((1 - f) * 7);
        place(
          this.fragments,
          px,
          py,
          pz,
          angle + f * 8,
          bearing + f * 11,
          angle - f * 4,
          1.29 * w,
          0.43 * w,
          w,
        );
      }
      // Subtract the previous point on the same parabola. A linear
      // extrapolation would put the tail above the crest as a chip falls.
      const tail = Math.min(f, (spray ? 0.19 : 0.114) * (1 - f * 0.61));
      const chord = 2 * f - tail;
      const stride = (1.63 - 0.63 * chord) * tail;
      const rise = (lift * (1 - chord) + chord * (floor + 0.025 - y)) * tail;
      const strength = (1 - f) ** 0.71 * (1.51 + 0.86 * n) * (1 - 0.27 * crowd);
      hot.line(
        px - vx * stride,
        py - rise,
        pz - vz * stride,
        px,
        py,
        pz,
        size * (0.053 + 0.061 * n),
        spray ? 0xffcd79 : 0xff7d24,
        strength,
        9,
      );
      if (chip) hot.write(px, py, pz, 0.21 * size, 0.21 * size, 0xff7913, strength * 0.58);
    }
    if (age >= 5) return;
    const dust = limit((a - 0.31) / (wet ? 4.69 : 2.83));
    if (dust > 0 && dust < 1 && !air) {
      const w = size * (0.71 + 2.56 * (1 - (1 - dust) ** 3));
      marks.project(
        tx,
        tz,
        w,
        w,
        wet ? 0xd6ffff : 0xd0ad84,
        (wet ? 0.73 : 0.66) * limit(8 * dust) * (1 - dust) ** 1.36,
        10,
        seed * 13,
        dust,
        bearing,
      );
    }
    const u = limit(a / 5);
    // An impact needs a brief breath of debris, never a full-height opaque
    // column that hides the attacker, victim and the new persistent lane.
    const w = size * (0.27 + 0.79 * Math.sqrt(u)) * (1 - 0.28 * silhouette);
    const soot = limit((a - 0.15) * 2.2) * (1 - u) ** 1.32 * exposure;
    smoke.write(
      tx + dx + 0.43 * u,
      y + u * size * 0.72,
      tz + dz - 0.23 * u,
      w * 0.72,
      w * 0.74,
      impactSoot[side],
      0.19 * soot * debrisClarity,
      1,
      seed * 17,
      u,
      bearing + u,
      0.72 * (1 - u) ** 3,
    );
    if (!air)
      smoke.write(
        tx + dx,
        ground + 0.145 + 0.17 * u,
        tz + dz,
        w * 0.9,
        w * 0.42,
        wet ? 0x92bfc7 : 0xbe9d76,
        0.17 * soot * dust * debrisClarity,
        1,
        seed * 11,
        u,
        seed * 0.49 - 0.24,
      );
  }
  lost(replay, event, t) {
    if (this.deaths.has(event)) return this.deaths.get(event);
    const [, id, x, z] = event;
    const frame = replay.get(t);
    const last = replay.get(t - 1), before = replay.get(t - 2);
    const actor = frame?.fallen?.get(id) ?? (last?.live ?? motionIndex(last)?.live)?.get(id);
    const prior = (before?.live ?? motionIndex(before)?.live)?.get(id);
    // A checkpoint can start on the loss itself. Keep the explosion but
    // only draw a hull if the feed identifies its design and fleet.
    const kind = actor?.[1];
    const slot = actor && frameSlot(actor);
    const rig = actor && this.roster[slot];
    // A camera cut can introduce hundreds of cold wrecks. Their last
    // heading was frozen on loss, before the feed compacted its poses.
    const yaw = frame?.fallenYaw?.get(id);
    const pose = yaw === undefined && (last?.steering?.get(id) ??
      (actor && unitMotion(actor, poseWindow(replay, t - 1), !!rig.axis, rig.armada)));
    const glide = this.formation && airborne(kind) ? 0.4 * fallTicks(this.liftAt(kind)) : 0.34;
    const lost = {
      slot,
      growth: actor?.[9] ?? 1,
      x,
      z,
      id,
      kind,
      side: actor?.[2] ?? 0,
      yaw: yaw ?? pose?.yaw ?? id,
      bearing: pose?.bearing ?? id,
      span: rig ? rigSpan(rig, kind) : 1,
      fire: burn(id),
      vx: prior ? Math.tanh(x - prior[3] / 100) * glide : 0,
      vz: prior ? Math.tanh(z - prior[4] / 100) * glide : 0,
    };
    this.deaths.set(event, lost);
    return lost;
  }
  blast(lost, age, crowd = 0, silhouette = 0, detailed = true) {
    const { id, kind, span, yaw, vx, vz, fire } = lost;
    const { hot, smoke, marks } = this.stream;
    const air = this.formation && airborne(kind);
    const slot = lost.slot ?? (kind === undefined ? -1 : modelSlot(kind, lost.side ?? 0));
    const rig = this.roster[slot];
    const lift = this.liftAt(kind) || (rig?.hover ? span * 0.113 : 0);
    const landing = fallTicks(lift);
    const descent = lift ? limit(age / landing) : 1;
    const h = lift * (1 - descent * descent);
    const progress = air ? descent * (1.25 - 0.25 * descent) : 1 - Math.exp(-age * 0.48);
    const x = lost.x + progress * vx,
      z = lost.z + progress * vz;
    const sample = marks.ground;
    const y = sample(x, z);
    const wet = shallows(x, z, y);
    const size = Math.min(span, air ? 2.26 : 1.74);
    const hashId = hash(id);
    const f = limit(age / fire.burst),
      fresh = 1 - f;
    const settle = limit((age - 72) / 45);
    // Separate the initial white flash from the longer amber afterglow.
    // All playback speeds sample the same heat curve at each replay time.
    const flash = limit(1 - Math.abs(age - 0.43 * hashId) / (0.75 + 0.32 * hashId)) ** 2;
    // A battle can hold dozens of simultaneous wrecks.  Compress background
    // fire into embers before it turns every firing lane into a gray wall.
    // The closest and newest breaches still get their complete pressure and
    // debris language through the draw-level blaze budget below.
    const exposure = 1 - 0.58 * crowd;
    // A wide wreck can remain spectacular without a vertical soot curtain
    // over the nearby capital whose silhouette tells the battle story.
    const haze = (1 - 0.72 * crowd) * (1 - 0.74 * silhouette);
    const heat = limit(1 - age / fire.life) ** 1.19;
    const slopeX = detailed ? sample(x + 0.5, z) - sample(x - 0.5, z) : 0,
      slopeZ = detailed ? sample(x, z + 0.5) - sample(x, z - 0.5) : 0;
    // While the hull falls, only the airborne light reaches the terrain.
    // A projected blast against uneven ground would expose the flat quad.
    const grounded = h === 0;
    // Local +Z is forward. Split vents blow out through opposite flanks,
    // while a single rupture opens along the length of the hull.
    const turning = (hash(id + 1) - 0.5) * 0.73;
    const spin = turning * (this.remains[slot] && rig.high > span * 0.63 ? 3 : 1);
    const seam = (fire.split ? 0 : Math.PI / 2) - yaw - spin;
    const alongX = Math.cos(seam),
      alongZ = Math.sin(seam);
    const scarWidth = size * (2.14 + 0.61 * hashId + 0.71 * fire.spread);
    const scarDepth = size * (1.24 + 0.82 * fire.width + 0.61 * (1 - hashId));
    if (grounded)
      marks.write(
        x,
        y + 0.031,
        z,
        scarWidth,
        scarDepth,
        wet ? 0x082028 : 0x1e1714,
        wet ? 0.52 * limit(1 - age / 75) : 0.94 * limit((scorchTicks - age) / 120),
        wet ? 4 : 15,
        id,
        fire.split ? 1.13 : 0.68,
        seam,
        slopeX,
        slopeZ,
      );
    if (age > wreckTicks) return;
    const body = this.remains[slot];
    const bodySlot = body?.count;
    const shoulder = (hashId - 0.5) * span * 0.29;
    let hotX = x,
      hotY = y + 0.18 + h,
      hotZ = z;
    if (kind === 6 || kind === 10) {
      // A Spire folds at the base while its head carries on in the
      // direction it was facing. Larger foundations buckle in place.
      const growth = lost.growth ?? 1;
      const high = rig.high * growth;
      const fall = limit(age / (kind === 6 ? 16 : 10)) ** 2;
      const pitch = 1.41 * fall;
      for (const mesh of this.structures[slot]) {
        if (mesh.userData.top) {
          place(mesh, x, y + 0.13 * fall - settle, z, pitch, lost.bearing, 0.06 * fall, 1, growth, 1);
        } else {
          place(
            mesh,
            x,
            y - high * (0.12 * fall + 0.33 * settle),
            z,
            fall * 0.16,
            yaw,
            turning * fall,
            1,
            growth * (1 - 0.76 * fall),
            1,
          );
        }
      }
      hotY = y + high * (0.18 + 0.46 * (1 - fall));
    } else if (body) {
      const j = lift ? descent : limit(age / (2.3 + hashId * 2.4));
      const high = rig.high;
      const upright = !lift && high > span * 0.63;
      const fall = upright ? (hashId < 0.5 ? -1.37 : 1.63) : 0.14 + hashId * 0.22;
      const plunge = air ? j * (1 - j) : 0;
      const rest = upright ? span * 0.115 : high * 0.26;
      const center = high * 0.5 * (1 - j) + rest * j + j * (1 - j) * span * 0.39;
      place(
        body,
        x,
        y + h + center - span * 0.65 * settle,
        z,
        fall * j + plunge * 1.66,
        yaw + spin * j,
        (j + 3.9 * plunge) * (hashId - 0.5),
        1,
        1 - 0.18 * j,
        1 - 0.19 * j,
      );
      // Follow the breached shoulder through the fall and touchdown.
      vec.set(shoulder, high * 0.67, -span * 0.06).applyMatrix4(piece.matrix);
      hotX = vec.x;
      hotY = Math.max(y + 0.11, vec.y + 0.066);
      hotZ = vec.z;
    }
    // Two full plates break off along the opened seam. Smaller chips
    // scatter between them. The whole fan inherits the hull's momentum.
    for (let i = 0; detailed && i < 9; i++) {
      const seed = hash(id * 19 + i);
      const panel = i < 2;
      const angle = panel ? seam + i * Math.PI + (seed - 0.5) * 1.14 : id + i * 2.399;
      const range = ((panel ? 1.08 : 0.25) + 1.13 * hash(id * 113 + i)) * size;
      this.eject(
        lost.x,
        y + 0.32 + (air ? lift : h),
        lost.z,
        vx + Math.cos(angle) * range,
        vz + Math.sin(angle) * range,
        age,
        size,
        seed,
        hash(id + i),
        1 - settle,
        panel ? (lost.side ? 1 : -1) : 0,
      );
    }
    // The coals replace the flame as fuel burns away. Adding both at
    // full strength used to keep even a quiet wreck at flash brightness.
    const cinder = limit((fire.embers - age) / (fire.embers - fire.life)) ** 0.68 * (1 - heat);
    // When two seams open, the second jet lights later. Sample the same
    // curve for the hot cores, outgoing light and windblown sparks.
    const vent = fire.split ? limit(1 - Math.abs(f - 0.59) * 3.1) ** 2 : 0;
    const ignition = air ? landing : fire.burst + 2.4 + 5.1 * hash(id + 51);
    const flare = limit(1 - Math.abs(age - ignition - 1.25) / 2.61) ** 2;
    const pulse = 0.88 + 0.13 * Math.sin(age * 0.71 + id) + 0.11 * Math.cos(age * 1.14 + id);
    if (body && body.count > bodySlot) {
      // Steel stays dull red after the final sparks are gone. Reserve
      // the sign for the cut direction even when the metal goes cold.
      const soak = 0.68 * limit((72 - age) / (72 - fire.life)) ** 1.48;
      const metal = (0.84 + 0.16 * pulse) * Math.max(soak, Math.min(1, heat + cinder));
      body.geometry.attributes.wound.setXYZW(
        bodySlot,
        shoulder,
        rig.high * 0.67,
        -span * 0.06,
        fire.split ? -1 - metal : 1 + metal,
      );
    }
    // The same parabola and forward glide that carry a broken hull also
    // trace its burning fuel. Sample backwards so seeks need no history.
    if (air && detailed && age > 0.6 && age < landing + 3) {
      let px = hotX, py = hotY, pz = hotZ;
      for (let i = 1; i <= 3; i++) {
        const u = limit((age - 3 * i) / landing);
        const f = u * (1.25 - 0.25 * u);
        const a = lost.x + f * vx + 0.041 * i;
        const b = y + lift * (1 - u * u) + 0.16 + 0.075 * i;
        const c = lost.z + f * vz - 0.024 * i;
        smoke.line(px, py, pz, a, b, c, size * 0.48, 0x251d1a,
          0.61 * limit((landing + 3 - age) / 3), 22, (i - 1) / 3, i / 3);
        if (i === 1) hot.line(px, py, pz, a, b, c, size * 0.23, fire.spill, 0.74 * heat);
        if (!u) break;
        px = a; py = b; pz = c;
      }
    }
    // A falling ship vents above its old shadow. Ground dust, reflected
    // fire and the second detonation all start at the actual crash site.
    if (air && grounded && age < landing + 6) {
      const u = (age - landing) / 6;
      const r = size * (0.94 + 3.37 * (1 - (1 - u) ** 3));
      const strength = (1 - u) ** 2;
      marks.write(x, y + 0.05, z, r, r, wet ? 0xd9ffff : 0xffa354, 0.92 * strength,
        wet ? 12 : 5, id, u, seam, slopeX, slopeZ);
      smoke.write(x, y + 0.17 + 0.34 * u, z, r, r * 0.52, wet ? 0xcfe7eb : 0xcbbba3,
        0.72 * strength, 1, id, u);
      hot.write(x, y + 0.21, z, r, r * 0.68, 0xff7721, strength);
      if (detailed) {
        hot.write(x, y + 0.38, z, 0.71 * r, 0.48 * r, 0xffba76, strength, 26, hashId, u);
        smoke.write(x, y + 0.24 + u * size * 0.73, z, 0.64 * r, 0.52 * r,
          wet ? 0xd0ecf1 : 0xff7316, 0.91 * strength, wet ? 1 : 20, id, u, seam);
      }
      this.light(x, y + 0.44, z, 4.7 * size * strength, 2.91 * size);
    }
    if (!detailed) {
      if (heat || cinder) {
        const w = size * (0.71 + fresh);
        hot.write(hotX, hotY, hotZ, w, w, fire.spill, 0.92 * heat + 0.52 * fresh + 0.22 * cinder);
        if (heat) smoke.write(hotX + age * 0.029, hotY + size * (1 - heat), hotZ,
          w, w * 1.14, 0x342f2a, 0.32 * heat, 1, id, 1 - heat, id, 0.31 * heat);
      }
      return;
    }
    if (heat || cinder) {
      // Raise the emitter above the breach to catch the adjacent plates
      // and the ground under them. Embers remain a source as flames die.
      const intensity =
        2.46 * heat + 2.03 * fresh + 3.91 * flash + 1.21 * cinder + 3.78 * vent + 2.61 * flare;
      this.light(
        hotX,
        hotY + size * (0.41 + 0.26 * heat * fire.height),
        hotZ,
        intensity * pulse * exposure,
        (2.38 + 0.79 * heat + 0.83 * fresh) * size,
        fire.spill,
        1 - 0.81 * heat,
      );
    }
    if (heat && !hot.full) {
      const glow = (1.57 + 0.78 * fresh) * size * fire.width * this.spill;
      hot.write(
        hotX,
        hotY + 0.06,
        hotZ,
        glow,
        glow,
        fire.spill,
        (0.18 * heat + 0.14 * fresh + 0.19 * flash) * pulse * exposure,
      );
      if (grounded)
        hot.write(
          hotX,
          y + 0.049,
          hotZ,
          (3.22 + fresh) * size,
          (3.22 + fresh) * size,
          fire.spill,
          (0.19 * heat + 0.12 * fresh + 0.12 * flash) * pulse * exposure,
          7,
          id,
          0,
          0,
          slopeX,
          slopeZ,
        );
      const cores = Math.max(1, Math.ceil(fire.cores * (1 - 0.54 * crowd)));
      for (let i = 0; i < cores; i++) {
        const seed = hash(id + i * 73);
        const angle = seam + (fire.split ? i * Math.PI + (seed - 0.5) * 0.58 : i * 2.399);
        const delayed = fire.split && i % 2 === 1;
        const jet = delayed ? vent : 0;
        const r = (0.04 + 0.14 * seed + 0.098 * fresh + 0.15 * jet) * size * fire.spread;
        const loop = (age * (0.091 + 0.063 * seed) + seed) % 1;
        const width =
          size * (0.29 + 0.56 * seed + fresh * 0.31) * (1 - 0.42 * loop) * (0.68 + 0.32 * heat) * fire.width;
        const px = hotX + Math.cos(angle) * r + (fire.draft * 0.51 - vx * fresh) * loop * loop;
        const pz = hotZ + Math.sin(angle) * r - (0.12 + vz * fresh) * loop * loop;
        const py = hotY + loop * size * (0.24 + heat * 0.39 + fresh * 0.43 + 0.48 * jet) * fire.height;
        const strength =
          Math.sin(Math.PI * loop) ** 0.6 *
          (1.24 - 0.59 * loop) *
          (0.32 * heat + 0.18 * fresh + 0.19 * flash + 0.59 * jet) * exposure *
          (delayed ? limit(f * 2.4) : 1);
        const length = (width * (1.57 + seed * 0.55) * fire.height) / fire.width;
        hot.write(
          px,
          py,
          pz,
          width,
          length,
          fire.flame,
          strength,
          2,
          id + i,
          loop,
          0.18 * Math.sin(angle),
          fire.draft * 0.32 + Math.cos(angle) * 0.52,
          Math.sin(angle) * 0.52 - 0.09,
        );
      }
    }
    // Heat stays inside the breach after the initial flames fall away.
    if (cinder && !hot.full) {
      const ember = cinder * pulse * exposure;
      if (grounded && !wet)
        hot.write(
          hotX,
          y + 0.054 + slopeX * (hotX - x) + slopeZ * (hotZ - z),
          hotZ,
          scarWidth,
          scarDepth,
          0xff2103,
          1.13 * ember,
          16,
          id,
          cinder,
          seam,
          slopeX,
          slopeZ,
        );
      hot.write(hotX, hotY, hotZ, 1.26 * size, 1.17 * size, 0xff2103, 0.31 * ember);
      // One stream leaves both vents. Wind accelerates each spark
      // across its short flight while the tails cool to copper.
      const drift = ember * limit((f - 0.46) / 0.54);
      for (let i = 0; i < (drift ? 16 - 8 * crowd : 2); i++) {
        const seed = hash(id * 13 + i);
        const a = (age * (0.056 + seed * 0.052) + seed) % 1;
        const side = i % 2 ? 1 : -1;
        const offset = size * side * (fire.split ? 0.161 : 0.077) * fire.spread;
        const rootX = hotX + alongX * offset,
          rootZ = hotZ + alongZ * offset;
        const dx = (hash(id + i * 61) - 0.5) * 1.63 + alongX * side * 0.26;
        const dz = Math.sin(id + i * 2.4) * 0.58 + alongZ * side * 0.19;
        const lift = 0.88 + seed * 1.64;
        const ex = rootX + size * a * (dx + fire.draft * a);
        const ez = rootZ + size * a * (dz - 0.24 * a);
        const ey = hotY + size * a * (lift - 0.58 * a);
        const trail = size * Math.min(a, 0.029);
        hot.line(
          ex - trail * (dx + 2 * fire.draft * a),
          ey - trail * (lift - 1.16 * a),
          ez - trail * (dz - 0.48 * a),
          ex,
          ey,
          ez,
          size * (0.063 + hash(id + 29 * i) * 0.084),
          i % 3 ? 0xff6c0e : 0xffc459,
          (1.45 + 0.96 * seed) * drift * (1 - a * a),
          9,
        );
        if (i < 2) {
          const lean = fire.split ? side * 0.55 : 0.36;
          const flicker = Math.sin(age * (1.07 + seed * 0.63) + i * 2.4);
          const w = size * (0.42 + 0.074 * Math.cos(a * 6.28)) * fire.width;
          if (grounded && !wet) {
            const reach = size * side * 0.19;
            const sx = rootX + alongX * reach,
              sz = rootZ + alongZ * reach;
            hot.write(
              sx,
              y + 0.049 + slopeX * (sx - x) + slopeZ * (sz - z),
              sz,
              size * 1.12,
              size * 0.45,
              0xff4b0a,
              (0.47 + 0.11 * flicker) * ember,
              7,
              id,
              0,
              seam,
              slopeX,
              slopeZ,
            );
          }
          hot.write(
            rootX,
            hotY + 0.105 * size,
            rootZ,
            w,
            size * (0.59 + 0.34 * seed + 0.14 * flicker + 0.87 * flare) * fire.height,
            fire.flame,
            (0.66 + 0.57 * Math.sin(Math.PI * a) + flare) * ember,
            2,
            i + id,
            age * (0.081 + 0.043 * seed),
            0.16 * flicker,
            alongX * lean + fire.draft * 0.25,
            alongZ * lean - 0.064,
          );
        }
      }
    }
    if (fresh) {
      // Expanding fuel vapor outruns the narrow jets and cools to soot.
      if (kind === 8 || kind === 3 || span > 1.2) {
        const roll = 1 - fresh ** 2.1;
        const radius = (0.71 + 2.48 * roll) * size * (1 - 0.43 * crowd);
        smoke.write(
          hotX + fire.draft * f * f, hotY + size * (0.17 + f * 0.92), hotZ - 0.14 * f,
          radius, radius * (0.8 + 0.21 * fire.height), 0xff3808,
          limit(f * 9) * (1 - f * f) * exposure * haze, 20, id, f, turning * f,
        );
      }
      const r = (0.43 + (2.4 + 0.92 * fire.spread) * (1 - fresh ** (1.5 + 1.59 * fire.width))) * size;
      const aspect = wet ? 1 : 0.52 + 0.46 / fire.spread;
      if (grounded)
        marks.write(
          x,
          y + 0.05,
          z,
          r,
          r * aspect,
          wet ? 0xe1ffff : 0xff7722,
          (wet ? 0.73 : 1.33 * exposure) * fresh ** 1.52,
          wet ? 12 : 5,
          id,
          f,
          seam,
          slopeX,
          slopeZ,
        );
      // A low skirt rolls out ahead of the rising smoke column.
      const dust = fresh ** 1.44 * limit(f * 8);
      if (dust > 0 && !air)
        for (let i = 0; i < 6; i++) {
          const n = hash(id * 137 + i);
          const angle = id + (i * Math.PI) / 3 + n * 0.53;
          const distance = (0.25 + 0.21 * n) * r;
          const radial = distance * Math.cos(angle),
            lateral = distance * Math.sin(angle) * aspect;
          const px = x + alongX * radial - alongZ * lateral,
            pz = z + alongZ * radial + alongX * lateral;
          const floor = sample(px, pz);
          const spray = shallows(px, pz, floor);
          const w = size * (0.31 + f * (0.87 + n));
          smoke.write(
            px,
            floor + 0.097 + f * (spray ? 0.42 : 0.21),
            pz,
            w,
            w * (spray ? 1.32 : 0.66),
            spray ? 0x9dcad6 : 0xc49c77,
            dust * (0.31 + 0.4 * haze),
            1,
            id + i,
            f,
            n - 0.5,
            0.39 * fresh,
          );
        }
    }
    // A second pocket in the engine deck ignites after the pressure
    // front is gone. Reconstruct both showers from their launch times.
    if (age < ignition + 14 && !hot.full) {
      // The trailing wave launches over 2.1 ticks, flies for at most
      // 8.48 and skips for 3.4. Only visit waves that can still be seen.
      const sparks = Math.ceil(fire.sparks * exposure);
      const first = age > 18 ? sparks * 3 : 0;
      const last = sparks * (age > ignition ? 4 : 3);
      for (let i = first; i < last; i++) {
        const seed = hash(id * 53 + i);
        const late = i >= sparks * 3;
        const side = fire.split ? i % 2 : 0;
        const delay = late ? ignition : side ? fire.burst * 0.36 : 0;
        const elapsed = age - delay - seed * (late ? 2.1 : 1.38);
        if (elapsed <= 0) continue;
        const mass = hash(id * 119 + i);
        const flight = (3.81 + 6.78 * mass) * (late ? 0.8 : 1);
        const skip = Math.max(0, (elapsed - flight) / (1.38 + 2.02 * seed));
        if (skip >= 1) continue;
        const t = Math.min(1, elapsed / flight);
        const angle = seam + (fire.split ? side * Math.PI + (seed - 0.5) * 1.83 : i * 2.399);
        const range = size * (0.57 + 2.13 * hash(id + i + 121) * fire.spread) * (late ? 0.82 : 1);
        const travel = size * 0.11 + range * (t * (1.49 - 0.49 * t) + 0.16 * skip);
        const dx = Math.cos(angle),
          dz = Math.sin(angle);
        const px = x + dx * travel,
          pz = z + dz * travel;
        const floor = sample(px, pz);
        // The first contact quenches a bead in water. On solid ground
        // it skips, reflecting a short glint in the film of rain.
        if (skip) {
          const landX = x + dx * (size * 0.11 + range);
          const landZ = z + dz * (size * 0.11 + range);
          if (shallows(landX, landZ, sample(landX, landZ)) || shallows(px, pz, floor)) continue;
        }
        const lift = size * (0.68 + 4.58 * mass * mass * fire.height);
        const drop = floor + 0.045 - hotY;
        const py = hotY + drop * t * t + lift * (t * (1 - t) + 0.13 * skip * (1 - skip));
        const tail = Math.min(t, (0.027 + 0.087 * seed) * (1 - 0.55 * t));
        const stride = range * (skip ? 0.018 : (1.49 - 0.98 * t) * tail);
        const rise = skip ? lift * 0.016 * (1 - 2 * skip) : (lift * (1 - 2 * t) + 2 * drop * t) * tail;
        const energy = (1.83 + 0.89 * mass - 1.21 * t) * (1 - skip) * (late ? 0.89 : 1);
        const width = (0.061 + 0.085 * hash(id + i)) * size;
        hot.line(
          px - dx * stride,
          py - rise,
          pz - dz * stride,
          px,
          py,
          pz,
          width,
          seed > 0.59 ? 0xffcc67 : 0xff721b,
          energy,
          9,
        );
        if (skip) {
          const spread = width * (1.4 + this.rain * 0.48);
          hot.write(
            px,
            floor + 0.036,
            pz,
            spread,
            spread * (1 + 1.42 * this.rain),
            0xff6e17,
            energy * (0.34 + this.rain * 0.45),
            7,
            0,
            0,
            this.rain && this.camera
              ? Math.atan2(px - this.camera.position.x, this.camera.position.z - pz)
              : angle,
            slopeX,
            slopeZ,
          );
        }
      }
    }
    const smokeFade = limit((69 - age) / 49);
    if (smokeFade)
      for (let i = 0; i < 14; i++) {
        const seed = hash(id * 83 + i);
        const a = age - (i < 3 ? i * 0.73 : 1.46 + (i - 2) * (2.76 + 0.93 * hashId));
        const life = i < 3 ? 10 + 7 * seed : 25 + 15 * seed;
        if (a < 0 || a > life) continue;
        const u = a / life;
        // The first hot billows rise vertically, then shear into the same
        // prevailing wind as the leaves. Thin late soot reveals the breach.
        const r = size * (0.51 + u * (1.29 + 0.51 * fire.width) + seed * 0.43) * fire.soot;
        const drift = u * (0.53 + u * (0.34 + fire.draft * 3.16));
        const curl = size * fire.spread * (0.16 + u * 0.49);
        const roll = seam + (fire.split ? (i % 2) * Math.PI : i * 1.67 + u * 4);
        // Shed smoke at each release position. An entire airborne plume
        // following the last bit of falling metal reads like a solid object.
        const release = air ? limit((age - a) / landing) : descent;
        const offset = air ? release * (1.25 - 0.25 * release) - progress : 0;
        const px = hotX + vx * offset + drift + curl * Math.cos(roll);
        const pz = hotZ + vz * offset - 0.47 * drift + curl * Math.sin(roll);
        const py = hotY + lift * (descent * descent - release * release) +
          0.17 + u * (0.55 + 1.37 * fire.height + seed * 0.75);
        const color = seed < 0.31 ? 0x161514 : seed < 0.66 ? 0x262621 : 0x383531;
        const alpha = (0.78 + hashId * 0.26) * (1 - u) ** 1.26 * limit(a / 1.42) * smokeFade * haze;
        const light = (0.26 * heat + 0.27 * fresh + 0.09 * cinder) * (1 - u) ** 2 * (0.47 + seed) * exposure;
        // Project alternating tufts along the key light. These soft shadows
        // move independently of the persistent scorch on the ground.
        if (i % 2 === 0 && alpha > 0.08) {
          const sun = smoke.sun,
            drop = (py - y) / Math.max(0.3, sun.y);
          marks.project(
            px - sun.x * drop,
            pz - sun.z * drop,
            r * 1.27,
            r,
            0x131522,
            alpha * 0.25,
            4,
            id + i,
            u,
            Math.atan2(sun.z, sun.x),
          );
        }
        smoke.write(
          px,
          py,
          pz,
          r,
          r * (0.78 + 0.35 * fire.height),
          color,
          alpha,
          1,
          id + i,
          u,
          id + u * (0.42 + 0.72 * seed),
          light,
        );
      }
  }
  draw(replay, tick, field) {
    this.camera = field.camera;
    // In wide shots the additive fringes of adjacent impacts can swallow a
    // whole row of hulls. Keep the core and light cast on the ground intact.
    this.spill = 1 - 0.22 * limit(((field.distance ?? 0) - 10) / 8);
    if (field.key)
      this.stream.smoke.sun.subVectors(field.key.position, field.key.target.position).normalize();
    if (this.formation) return this.formation.draw(this, replay, tick, field);
    const now = Math.floor(tick),
      range = field.distance * 1.35 + 4;
    const hulls = silhouettes(field.screen);
    const active = (x, z) => Math.abs(x - field.center.x) < range && Math.abs(z - field.center.z) < range;
    const sources = new Set(),
      contacts = new Map();
    const budget = [3, 3, 3];
    const scars = new Set(),
      scarLimit = 36;
    const links = new Map(),
      strikes = new Map();
    const lanes = [[], [], []],
      laneSources = new Set();
    // Let a handful of foreground wrecks breathe.  Later deaths retain their
    // hulls, scars, lights and embers, while their wide smoke rolls into a
    // restrained background layer that cannot hide every target relation.
    const blazeCells = new Set(),
      blazeLimit = 10;
    // Reserve the causal graph before lower-priority sparks can fill the hot
    // stream.  This is only the newest five replay ticks, so it costs almost
    // nothing while guaranteeing that dense barrages never erase who hit whom.
    for (let t = now; t >= Math.max(1, now - 5); t--) {
      const frame = replay.get(t);
      if (!frame?.shots.length) continue;
      const age = tick - t;
      const cells = salvo(replay, frame, t);
      for (const s of shotActors(frame)) {
        const side = s.from?.[2];
        const id = s.from?.[0];
        if (
          side === undefined ||
          id === undefined ||
          laneSources.has(id) ||
          !s.to ||
          !field.screen.has(id) ||
          !field.screen.has(s.to[0])
        )
          continue;
        laneSources.add(id);
        const shotRange = Math.hypot(s.tx - s.x, s.tz - s.z);
        lanes[side].push({
          shot: s,
          age,
          crowd: overlap(cells, s.tx, s.tz),
          score: shotRange + (heavyShot(s) ? 4.4 : 0) + (kinetic(s) ? 0.8 : 0) - age * 0.26,
        });
      }
    }
    // Three lanes per faction keep the battle's causal graph readable without
    // building a screen-wide fence of effects. Emit them before ordinary fire
    // so they retain a batch slot even at the peak of a Confluence barrage.
    for (const faction of lanes)
      for (const lane of faction.toSorted((a, b) => b.score - a.score).slice(0, 3))
        this.relation(lane.shot, lane.age, field.screen, lane.crowd, hulls);
    for (let t = now; t >= Math.max(1, now - scorchTicks); t--) {
      const frame = replay.get(t);
      if (!frame) continue;
      const age = tick - t;
      const luminous = (age < plateTicks + maxFlight && frame.shots.length) || (age < 72 && frame.events.length);
      const cells = luminous ? salvo(replay, frame, t) : null;
      if (
        frame.shots.length &&
        (age < plateTicks + maxFlight || (age < scarTicks + maxFlight && scars.size < scarLimit))
      ) {
        const shots = shotActors(frame);
        // Focus fire shares one corona per target. Favor the longest visible
        // link and let a newer shot supersede the previous tick's afterglow.
        links.clear();
        if (age < muzzleTicks)
          for (const s of shots) {
            if (kinetic(s)) continue;
            const id = s.from?.[0],
              target = s.to?.[0];
            if (!field.screen.has(id) || !field.screen.has(target) || sources.has(id) || contacts.has(target))
              continue;
            const prev = links.get(target);
            if (
              !prev ||
              s.from[1] === 9 ||
              (prev.from[1] !== 9 &&
                Math.hypot(s.tx - s.x, s.tz - s.z) > Math.hypot(prev.tx - prev.x, prev.tz - prev.z))
            )
              links.set(target, s);
          }
        // A converging volley shares one burst per recorded target, even
        // after the camera no longer sees the actors or their live arcs.
        strikes.clear();
        for (const s of shots)
          if ((s.vertical || s.tx !== s.x || s.tz !== s.z) && active(s.tx, s.tz)) {
            const key = s.to ?? s.tx * 65536 + s.tz;
            if (!strikes.has(key) || heavyShot(s)) strikes.set(key, s);
            if (age >= muzzleTicks) continue;
            const arc =
              links.get(s.to?.[0]) === s && budget[s.from[2]] > 0 && contacts.get(s.from[0]) !== s.to[0];
            if (arc) {
              budget[s.from[2]]--;
              contacts.set(s.to[0], s.from[0]);
            }
            if (s.from) sources.add(s.from[0]);
            this.volley(s, t, age, field.screen, arc, overlap(cells, s.tx, s.tz));
          }
        // Retain the newest contact per half-tile. A sustained volley on a
        // fixed target must not black out the deck or exhaust the chip batch.
        for (const s of strikes.values()) {
          const elapsed = age - flight(s);
          if (elapsed < 0 || elapsed >= scarTicks) continue;
          const cell = Math.round(s.tx * 2) * 65536 + Math.round(s.tz * 2);
          const keep = s.to && !airborne(s.to[1]) && scars.size < scarLimit && !scars.has(cell);
          if (keep) scars.add(cell);
          if (elapsed < 5 || keep || (elapsed < plateTicks && heavyShot(s)))
            this.strike(s, t, elapsed, field.screen, keep, overlap(cells, s.tx, s.tz), hulls);
        }
      }
      for (const event of frame.events)
        if (event[0] === 1 && active(event[2], event[3])) {
          const cell = Math.round(event[2] * 0.7) * 65536 + Math.round(event[3] * 0.7);
          const packed = blazeCells.has(cell) || blazeCells.size >= blazeLimit;
          if (!packed) blazeCells.add(cell);
          this.blast(
            this.lost(replay, event, t),
            age,
            Math.max(overlap(cells, event[2], event[3]), packed ? 0.9 : 0),
            age <= wreckTicks ? silhouetteCover(hulls, event[2], event[3], event[1]) : 0,
          );
        }
    }
  }
}
