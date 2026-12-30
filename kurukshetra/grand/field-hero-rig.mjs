import { rankPose } from '../src/field/formation-render.mjs';
import { DT } from '../src/mission/state.mjs';
import { release } from '../models/armor-casts.mjs';
import { model } from '../models/index.mjs';
import { departure, heroBearing } from './field-heroes.mjs';
import { duelPose, celebration } from './field-duel-rig.mjs';
import { powerSpec, powerState } from './power-rules.mjs';
import { footprint } from './power-techniques.mjs';

const T = globalThis.THREE;
const recovery = 0.7 / DT;

function figure(unit, detail) {
  const root = model(unit.id, detail);
  // Normalize by the head joint. A spear or outstretched bow can be much
  // longer than the body and shifts the center of the model's bounds.
  const pivot = root.children[0];
  pivot.position.x = pivot.position.z = 0;
  const head = root.userData.sockets.head.getWorldPosition(new T.Vector3());
  root.scale.setScalar((0.824 * unit.high) / head.y);
  root.visible = false;
  return root;
}

// On each volley the archer follows through, nocks and draws again.
export function sequence(cast, tick) {
  const { start, pulses } = cast;
  const first = start + departure(cast) / DT;
  if (tick <= first) return (release * (tick - start)) / (first - start);
  let last = first;
  for (let i = 1; i < pulses.length; i++) {
    const next = first + pulses[i] - pulses[0];
    if (tick < next) {
      const cycle = (tick - last) / (next - last);
      return cycle < 0.38 ? release + ((1 - release) * cycle) / 0.38 : (release * (cycle - 0.38)) / 0.62;
    }
    last = next;
  }
  return Math.min(1, release + ((1 - release) * (tick - last)) / recovery);
}

function impact(cast, tick) {
  if (
    cast.kind === 'P15' ||
    cast.kind === 'P16' ||
    cast.kind === 'K16' ||
    (cast.regular && cast.kind === 'K14')
  )
    return;
  for (const [i, t] of cast.pulses.entries()) {
    if (tick < t || tick >= t + 10) continue;
    if (cast.slot >= 4 && !powerSpec(cast.side, cast.slot, cast.regular).damage[i]) continue;
    const age = (tick - t) * 0.1;
    const shape = cast.shape ?? (cast.angle ? 'cone' : cast.width ? 'line' : 'circle');
    const inside = footprint({ ...cast, shape });
    const hit = cast.targets
      ? (pose, id) => cast.targets.some((v) => v.id === id)
      : cast.kind === 'K13' && cast.width
        ? (pose) => inside(pose) || (pose.x - cast.x) ** 2 + (pose.z - cast.z) ** 2 <= cast.radius ** 2
        : inside;
    return {
      side: cast.side,
      hit,
      force: Math.sin(Math.PI * age) * (1 - age) * (cast.regular ? 0.56 : 1),
    };
  }
}

export class HeroRigs {
  constructor(scene) {
    this.stage = new T.Group();
    scene.add(this.stage);
    this.floor = scene.userData.surfaceHeight;
    this.heroes = [];
    this.waves = [];
  }

  prepare(rig) {
    rig.pose = {};
    rig.seed = rig.actorId * 0.017;
    rig.motion = { duel: true, aim: 0, block: 0, hit: 0, dodge: 0, fall: 0, blocked: false, victory: 0 };
    rig.hero = rig.full = figure(rig.unit, 2);
    rig.distant = figure(rig.unit, 0);
    rig.joints = Object.keys(rig.full.userData.sockets);
    rig.sockets = { center: new T.Vector3(), restChest: new T.Vector3(), launch: new T.Vector3() };
    for (const name of rig.joints) rig.sockets[name] = new T.Vector3();
    this.heroes.push(rig);
    // A reverse shot can reveal all twelve enemy officers at once.
    // Prime every distant rig and the leading four close-ups per side.
    rig.distant.visible = true;
    this.stage.add(rig.distant);
    if (rig.unit.slot < 4) {
      rig.full.visible = true;
      this.stage.add(rig.full);
    }
  }

  // Rank visibility is resolved after targeting. A caster off camera still
  // launches arrows into view from the correct animated socket.
  begin(a, b, tick, focal, field, feed) {
    const floor = this.floor;
    this.stage.clear();
    this.waves.length = 0;
    const duel = (this.duel =
      a.duel &&
      tick >= a.duel.start &&
      (!a.duel.end || (tick < a.duel.end + celebration && a.duel.reason !== 'broken'))
        ? a.duel
        : null);
    for (const rig of this.heroes) {
      const { actorId: id, side, unit, pose, sockets } = rig;
      rig.full.visible = rig.distant.visible = rig.posed = false;
      rig.duelist = duel?.ids[side] === id;
      rig.fallen = rig.duelist && duel.end > 0 && duel.winner !== side && !a.live.has(id);
      if (!rig.fallen && !a.live.has(id)) rig.duelist = false;
      rig.cast = null;
      for (const regular of [false, true]) {
        const cast = powerState(a, side, unit.slot, regular);
        if (!cast || cast.cancelled || tick < cast.start || tick >= cast.end + recovery) continue;
        const hit = impact(cast, tick);
        if (hit) this.waves.push(hit);
        if (tick < cast.pulses.at(-1) + recovery && (!rig.cast || cast.start > rig.cast.start))
          rig.cast = cast;
      }
      if (rig.duelist && !rig.fallen && duel.end && rig.cast) rig.duelist = false;
      if (rig.fallen) {
        pose.x = rig.actor.x;
        pose.z = rig.actor.z;
        pose.base = floor(pose.x, pose.z);
        pose.pitch = pose.roll = pose.speed = 0;
      } else if (a.live.has(id)) {
        rankPose(a.endpoints, b.endpoints, id, tick - Math.floor(tick), rig, floor, pose);
      } else continue;
      sockets.restChest.set(pose.x, pose.base + 0.67 * unit.high, pose.z);
      const d = field.camera.position.distanceTo(
        sockets.center.set(pose.x, pose.base + 0.5 * unit.high, pose.z)
      );
      const subject = field.focalActor === id || field.focalTarget === id;
      rig.hero = rig.duelist || (subject && d < 30) || (unit.high * focal) / d > 116 ? rig.full : rig.distant;
      if (rig.cast) {
        pose.yaw = heroBearing(rig.cast, rig);
        if (tick < rig.cast.root) pose.speed = 0;
      }
      if (field.filming && field.focalActor === id && Number.isFinite(field.heroYaw))
        pose.yaw = field.heroYaw;
    }
    for (const rig of this.heroes) {
      if (!rig.duelist && !(rig.cast && a.live.has(rig.actorId))) continue;
      if (rig.pose.x == null) continue;
      const phase = rig.duelist
        ? duelPose(rig, field.actors[duel.ids[1 - rig.side]], duel, tick, floor, feed)
        : sequence(rig.cast, tick);
      this.animate(rig, tick, phase);
      if (rig.fallen) this.show(rig, tick);
    }
  }

  animate(rig, tick, phase = 0) {
    const { actorId: id, hero, sockets, pose } = rig;
    this.recoil(pose, rig, id);
    hero.position.set(pose.x, pose.base, pose.z);
    hero.rotation.set(pose.pitch, pose.yaw, pose.roll, 'YXZ');
    const attack = rig.duelist || rig.cast ? 0 : Math.max(0, 1 - pose.fireAge * 0.24);
    hero.userData.animate(
      (tick - 1) * DT,
      pose.speed,
      attack,
      rig.seed,
      phase,
      rig.duelist ? rig.motion : undefined
    );
    hero.updateMatrixWorld(true);
    for (const name of rig.joints)
      sockets[name].setFromMatrixPosition(hero.userData.sockets[name].matrixWorld);
    rig.posed = true;
  }

  show(rig, tick) {
    if (!rig.posed) this.animate(rig, tick);
    rig.hero.visible = true;
    this.stage.add(rig.hero);
  }

  recoil(pose, rig, id) {
    if (rig.lift) return;
    for (const wave of this.waves) {
      if (wave.side === rig.side || !wave.hit(pose, id)) continue;
      const f = wave.force * (rig.hero ? 0.37 : 1);
      pose.pitch -= f * 0.62;
      pose.roll += f * 0.42 * (id & 1 ? 1 : -1);
      pose.base += f * 0.13;
    }
  }
}
