import { rankPose } from '../src/field/formation-render.mjs';
import { DT } from '../src/mission/state.mjs';
import { release } from '../models/armor-casts.mjs';
import { model } from '../models/index.mjs';
import { departure, heroBearing } from './field-heroes.mjs';
import { powerState } from './power-rules.mjs';

const T = globalThis.THREE;
const recovery = 0.7 / DT;
const joints = ['left', 'right', 'weapon', 'tip', 'chest', 'head'];

function figure(scene, unit, detail) {
  const root = model(unit.id, detail);
  // Normalize by the head joint. A spear or outstretched bow can be much
  // longer than the body and shifts the center of the model's bounds.
  const pivot = root.children[0];
  pivot.position.x = pivot.position.z = 0;
  const head = root.userData.sockets.head.getWorldPosition(new T.Vector3());
  root.scale.setScalar((0.824 * unit.high) / head.y);
  scene.add(root);
  return root;
}

// On each volley the archer follows through, nocks and draws again.
function sequence(cast, tick) {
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
  for (const t of cast.pulses) {
    if (tick < t || tick >= t + 10) continue;
    const dx = cast.x - cast.fromX,
      dz = cast.z - cast.fromZ;
    const length = Math.hypot(dx, dz) || 1;
    const age = (tick - t) * 0.1;
    return {
      cast,
      length,
      x: dx / length,
      z: dz / length,
      spread: Math.tan(cast.angle || 0),
      force: Math.sin(Math.PI * age) * (1 - age) * (cast.regular ? 0.56 : 1),
    };
  }
}

function caught(wave, pose, id) {
  const { cast, x, z, length, spread } = wave;
  if (cast.targets) return cast.targets.some((v) => v.id === id);
  if (cast.angle || cast.width) {
    const dx = pose.x - cast.fromX,
      dz = pose.z - cast.fromZ;
    const reach = x * dx + z * dz;
    if (cast.angle)
      return (
        reach >= 0 && dx * dx + dz * dz <= length * length && Math.abs(x * dz - z * dx) <= spread * reach
      );
    if (reach >= 0 && reach <= length && Math.abs(x * dz - z * dx) <= cast.width) return true;
    if (cast.kind !== 'K13') return false;
  }
  return (pose.x - cast.x) ** 2 + (pose.z - cast.z) ** 2 <= cast.radius ** 2;
}

export class HeroRigs {
  constructor(scene) {
    this.scene = scene;
    this.heroes = [];
    this.waves = [];
  }

  prepare(rig) {
    rig.pose = {};
    rig.hero = rig.full = figure(this.scene, rig.unit, 2);
    rig.distant = figure(this.scene, rig.unit, 0);
    rig.sockets = { center: new T.Vector3() };
    for (const name of joints) rig.sockets[name] = new T.Vector3();
    this.heroes.push(rig);
  }

  // Update all eight skeletons before visibility sorting. A caster just off
  // camera still launches arrows into view from the correct animated socket.
  begin(a, b, tick, focal, field) {
    const floor = this.scene.userData.surfaceHeight;
    this.waves.length = 0;
    for (const rig of this.heroes) {
      rig.full.visible = rig.distant.visible = false;
      rig.cast = null;
      for (const regular of [false, true]) {
        const cast = powerState(a, rig.side, rig.unit.slot, regular);
        if (!cast || cast.cancelled || tick < cast.start || tick >= cast.end + recovery) continue;
        const hit = impact(cast, tick);
        if (hit) this.waves.push(hit);
        if (tick < cast.pulses.at(-1) + recovery && (!rig.cast || cast.start > rig.cast.start))
          rig.cast = cast;
      }
    }
    for (const rig of this.heroes) {
      const { actorId: id, cast, sockets, pose } = rig;
      if (!a.live.has(id)) continue;
      rankPose(a.endpoints, b.endpoints, id, tick - Math.floor(tick), rig, floor, pose);
      const portrait = field.filming && field.focalActor === id;
      const distance = field.camera.position.distanceTo(
        sockets.center.set(pose.x, pose.base + rig.unit.high * 0.5, pose.z)
      );
      const hero = (rig.hero =
        (rig.unit.high * focal) / distance > 116 || (portrait && distance < 30) ? rig.full : rig.distant);
      if (cast) {
        pose.yaw = heroBearing(cast, rig);
        if (tick < cast.root) pose.speed = 0;
      }
      if (portrait && Number.isFinite(field.heroYaw)) pose.yaw = field.heroYaw;
      this.recoil(pose, rig, id);
      hero.position.set(pose.x, pose.base, pose.z);
      hero.rotation.set(pose.pitch, pose.yaw, pose.roll, 'YXZ');
      hero.userData.animate(
        (tick - 1) * DT,
        pose.speed,
        cast ? 0 : Math.max(0, 1 - pose.fireAge * 0.24),
        id * 0.017,
        cast ? sequence(cast, tick) : 0
      );
      hero.updateMatrixWorld(true);
      for (const name of joints) sockets[name].setFromMatrixPosition(hero.userData.sockets[name].matrixWorld);
    }
  }

  recoil(pose, rig, id) {
    if (rig.lift) return;
    for (const wave of this.waves) {
      if (wave.cast.side === rig.side || !caught(wave, pose, id)) continue;
      const f = wave.force * (rig.hero ? 0.37 : 1);
      pose.pitch -= f * 0.62;
      pose.roll += f * 0.42 * (id & 1 ? 1 : -1);
      pose.base += f * 0.13;
    }
  }
}
