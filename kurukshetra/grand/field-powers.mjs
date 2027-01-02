import { model } from '../models/index.mjs';
import { mandala, corona, shaft, shockwave, motes } from './field-power-shader.mjs';

const T = globalThis.THREE;
const smooth = (lo, hi, t) => {
  const k = Math.max(0, Math.min(1, (t - lo) / (hi - lo)));
  return k * k * (3 - 2 * k);
};

class Manifestation {
  constructor(scene, code) {
    const red = (this.red = code === 'K17');
    const root = (this.root = new T.Group());
    root.visible = false;
    const tint = red ? new T.Vector3(1, 0.054, 0.008) : new T.Vector3(0.01, 0.7, 1);
    const hot = red ? new T.Vector3(1, 0.68, 0.12) : new T.Vector3(1, 0.82, 0.31);
    const u = (this.uniforms = {
      tint: { value: tint },
      hot: { value: hot },
      heightMap: { value: scene.userData.heightMap },
      age: { value: 0 },
      charge: { value: 0 },
      power: { value: 0 },
      alpha: { value: 0 },
      radius: { value: 1 },
      focal: { value: 1 },
      wave: { value: 0 },
      inner: { value: 0 },
    });
    this.avatar = this.full = model(code, 2);
    this.unit = { id: code };
    this.glory = corona(u);
    this.beam = shaft(u);
    this.shock = shockwave(u);
    root.add(mandala(scene, u), this.glory, this.avatar, this.beam, this.shock, motes(u));
    scene.add(root);
  }
  draw(cast, next, tick, focal, field) {
    const { root, uniforms: u, red, avatar, glory, beam, shock } = this;
    root.visible = !!cast && !cast.cancelled && tick >= cast.start && tick < cast.end + 40;
    if (!root.visible) return;
    const { radius, start, end, innerRadius, pulses } = cast;
    let { x, z } = cast;
    if (!red && next?.start === start && !next.cancelled) {
      const f = tick - Math.floor(tick);
      x += f * (next.x - x);
      z += f * (next.z - z);
    }
    const age = (tick - start) / 20,
      since = (tick - end) / 20;
    const first = (pulses[0] - start) / 20;
    const charge = Math.min(1, age / first);
    const duration = red ? 1.83 : 1.44;
    let elapsed = duration;
    for (const t of pulses) if (tick >= t) elapsed = (tick - t) / 20;
    const time = Math.min(1, elapsed / duration);
    const wave = 1 - (1 - time) ** 2;
    const power = 1 - smooth(0.06, 1, time);
    const grow = smooth(0.36 * first, first, age);
    const show = red ? 1 - smooth(0, 0.18, since) : 1 - smooth(0, 1.34, since);
    const reveal = red ? smooth(0, 0.45, age) * show : grow * show;
    const size = red ? 0.66 * reveal : reveal;
    const base = red
      ? 0.46 - 0.17 * charge - 0.29 * smooth(-0.73, 0, since)
      : (0.027 + 0.008 * Math.sin(age * 3.21)) * reveal;
    u.charge.value = charge;
    u.age.value = age;
    u.alpha.value = (0.43 + 0.57 * smooth(0, 0.31, age)) * (1 - smooth(0.73, 2, since));
    u.inner.value = innerRadius / radius;
    u.focal.value = focal;
    u.radius.value = radius;
    u.power.value = power;
    u.wave.value = wave;
    root.position.set(x, field.scene.userData.surfaceHeight(x, z), z);
    root.scale.setScalar(radius);
    avatar.visible = reveal > 0.016 && (red || age >= 1.18);
    avatar.scale.setScalar(Math.max(0.001, size));
    avatar.position.y = base;
    avatar.rotation.y = red ? 0.38 * age : 0.096 * Math.sin(age * 0.67);
    avatar.userData.animate(age, red ? charge : 0, power, 0);
    const center = base + (red ? 0.47 : 0.69) * size;
    // Keep the backlight behind the sculpt at both camera elevations.
    glory.quaternion.copy(field.camera.quaternion);
    glory.position.set(0, 0, -0.24 * size).applyQuaternion(glory.quaternion);
    glory.position.y += center;
    glory.scale.setScalar((red ? 0.56 : 0.64) * size + 0.12 * power);
    glory.visible = avatar.visible || power > 0.05;
    beam.visible = red || avatar.visible;
    beam.rotation.y = field.yaw;
    beam.position.y = 0.84;
    beam.scale.set(red ? 0.118 + 0.21 * power : 0.054 + 0.091 * power, 0.84, 1);
    shock.visible = power > 0 && wave > 0.001;
    shock.scale.set(wave, wave * (red ? 0.76 : 0.46), wave);
    if (!red && avatar.visible) return cast.caster;
  }
}

export class DivinePowers {
  constructor(scene) {
    this.blue = new Manifestation(scene, 'P17');
    this.red = new Manifestation(scene, 'K17');
  }
  draw(a, b, tick, focal, field) {
    // The sharpest sheets for the figure that fills the sky.
    const { heroes } = field;
    [this.blue, this.red].forEach((form, side) => {
      if (form.root.visible || heroes.expects(a, side, 3, tick)) heroes.closeups.ask(form);
    });
    const blue = this.blue.draw(a.powers?.[0], b.powers?.[0], tick, focal, field);
    this.red.draw(a.powers?.[1], b.powers?.[1], tick, focal, field);
    return blue;
  }
}
