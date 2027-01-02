import { rankPose } from '../src/field/formation-render.mjs';
import { DT } from '../src/mission/state.mjs';
import { release, strikeWeight } from '../models/armor-casts.mjs';
import { sightline } from '../models/armor-duel.mjs';
import { understudy } from '../models/cast-heads.mjs';
import { strideLength } from '../models/footwork.mjs';
import { model } from '../models/index.mjs';
import { departure, heroBearing } from './field-heroes.mjs';
import { duelPose, celebration } from './field-duel-rig.mjs';
import { powerSpec, powerState } from './power-rules.mjs';
import { Closeups } from './field-closeups.mjs';
import { impact, pressureTicks, recoil } from './field-astra-recoil.mjs';

const T = globalThis.THREE;
const recovery = 0.7 / DT;
// Seconds in which a champion gets ready for the camera.
const notice = 4.5;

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

export class HeroRigs {
  constructor(scene, cinema = false, renderer) {
    this.cinema = cinema;
    this.closeups = new Closeups(renderer);
    this.stage = new T.Group();
    scene.add(this.stage);
    this.floor = scene.userData.surfaceHeight;
    this.heroes = [];
    this.waves = [];
    this.eye = new T.Vector3();
    this.toLocal = new T.Matrix4();
    this.faceCues = [{}, {}];
  }

  prepare(rig) {
    rig.pose = {};
    rig.seed = rig.actorId * 0.017;
    rig.motion = { duel: true, aim: 0, block: 0, hit: 0, dodge: 0, fall: 0, blocked: false, victory: 0 };
    rig.hero = rig.full = figure(rig.unit, 2);
    rig.distant = figure(rig.unit, 0);
    // Use one physical cadence across LOD changes and camera cuts.
    rig.stride = strideLength(rig.unit.id, rig.full.scale.x * rig.full.children[0].scale.x);
    rig.joints = Object.keys(rig.full.userData.sockets);
    rig.sockets = { center: new T.Vector3(), restChest: new T.Vector3(), launch: new T.Vector3() };
    for (const name of rig.joints) rig.sockets[name] = new T.Vector3();
    this.heroes.push(rig);
    // A reverse shot can reveal all twelve enemy officers at once.
    // Cinema can cut straight to any caster. Upload their full geometry
    // here so the first shot doesn't stall to bind a reserve officer.
    rig.distant.visible = true;
    this.stage.add(rig.distant);
    if (this.cinema || rig.unit.slot < 5) {
      rig.full.visible = true;
      this.stage.add(rig.full);
    }
  }

  // The film opens on the two archers. In command nobody knows who will
  // come close first, so a blank face stands in for him.
  async rehearse() {
    if (this.cinema) await this.closeups.rehearse(this.heroes.filter(({ unit }) => unit.slot === 0));
    else this.stage.add(understudy());
  }

  // In Cinema every divine power has its appointed second.
  expects(a, side, slot, tick) {
    if (!this.cinema || powerState(a, side, slot)) return false;
    const due = powerSpec(side, slot).at - (tick - (a.duelDelay || 0)) * DT;
    return due > 0 && due < notice;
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
        if (!cast || cast.cancelled || tick < cast.start || tick >= cast.end + pressureTicks) continue;
        const hit = impact(cast, tick);
        if (hit) this.waves.push(hit);
        if (tick < cast.pulses.at(-1) + recovery && (!rig.cast || cast.start > rig.cast.start))
          rig.cast = cast;
      }
      if (rig.duelist && !rig.fallen && duel.end && rig.cast) rig.duelist = false;
      if (rig.fallen) {
        pose.x = rig.actor.x;
        pose.z = rig.actor.z;
        pose.ground = pose.base = floor(pose.x, pose.z);
        pose.pitch = pose.roll = pose.speed = 0;
      } else if (a.live.has(id)) {
        const fraction = tick - Math.floor(tick);
        rankPose(a.endpoints, b.endpoints, id, fraction, rig, floor, pose);
        const k = 12 * id + 10;
        const alive = b.live.has(id);
        if (alive && b !== a && b.endpoints[12 * id + 8] === 0) pose.fireAge = fraction - 1;
        const travel = a.endpoints[k] + (alive ? fraction * (b.endpoints[k] - a.endpoints[k]) : 0);
        rig.stepPhase = 2 * Math.PI * (rig.seed + travel / rig.stride);
      } else continue;
      sockets.restChest.set(pose.x, pose.base + 0.67 * unit.high, pose.z);
      const d = field.camera.position.distanceTo(
        sockets.center.set(pose.x, pose.base + 0.5 * unit.high, pose.z)
      );
      const subject = field.focalActor === id || field.focalTarget === id;
      const tall = (unit.high * focal) / d;
      rig.hero = rig.duelist || (subject && d < 30) || tall > 116 ? rig.full : rig.distant;
      if (rig.duelist || (subject && d < 30) || tall > 300 || this.expects(a, side, unit.slot, tick))
        this.closeups.ask(rig);
      if (rig.cast) {
        pose.yaw = heroBearing(rig.cast, rig);
        if (tick < rig.cast.root) pose.speed = 0;
      }
      if (field.filming && field.focalActor === id && Number.isFinite(field.heroYaw))
        pose.yaw = field.heroYaw;
    }
    this.closeups.step();
    // Both head matrices must describe this tick before either face acts.
    // Leaving the victory and collapse poses unpaired preserves their eyelines.
    const paired = duel && !duel.end && duel.ids.every(id => field.actors[id].duelist);
    for (const rig of this.heroes) {
      if (!rig.duelist && !(rig.cast && a.live.has(rig.actorId))) continue;
      if (rig.pose.x == null) continue;
      const phase = rig.duelist
        ? duelPose(rig, field.actors[duel.ids[1 - rig.side]], duel, tick, floor, feed)
        : sequence(rig.cast, tick);
      if (paired && rig.duelist) rig.motion.faceCue = this.faceCues[rig.side];
      this.animate(rig, tick, phase);
      if (rig.fallen) this.show(rig, tick);
    }
    if (paired) {
      for (let side = 0; side < 2; side++) {
        const { hero, motion } = field.actors[duel.ids[side]];
        const other = field.actors[duel.ids[1-side]].hero.userData.sockets.head;
        const point = this.eye.set(0,.4627,.294).applyMatrix4(other.matrixWorld)
          .applyMatrix4(this.toLocal.copy(hero.userData.sockets.head.matrixWorld).invert());
        sightline(motion, point);
        const cue = motion.faceCue;
        motion.faceCue = null;
        cue.face.userData.animate(cue.time, cue.move, cue.attack, cue.seed, cue.cast, motion, cue.boast);
        cue.face.updateMatrixWorld(true);
      }
    }
  }

  animate(rig, tick, phase = 0) {
    const { actorId: id, hero, sockets, pose } = rig;
    this.recoil(pose, rig, id);
    hero.position.set(pose.x, pose.base, pose.z);
    hero.rotation.set(pose.pitch, pose.yaw, pose.roll, 'YXZ');
    const ordinary = !rig.duelist && !rig.cast;
    const attack = ordinary ? strikeWeight(pose.fireAge) : 0;
    hero.userData.animate(
      (tick - 1) * DT,
      pose.speed,
      attack,
      rig.seed,
      phase,
      rig.duelist ? rig.motion : undefined,
      rig.stepPhase,
      false,
      ordinary ? pose.fireAge * DT : undefined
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
    recoil(this.waves, pose, rig, id);
  }
}
