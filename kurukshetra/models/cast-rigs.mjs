// Motion for the painted castings. Every joint rests at the pose of the
// painting with no rotation, so each function only describes departures.
// Marching terms repeat exactly once per stride. Anything slower fades out
// with speed, or the last frame of a palette loop would miss its first.
const T = globalThis.THREE;
const { sin, cos, max, min, sqrt, abs, PI } = Math;
const tau = 2 * PI;
const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const X = new T.Vector3(1, 0, 0);

function frame(out, along, normal) {
  const x = along.clone().normalize();
  const y = normal.clone().addScaledVector(x, -normal.dot(x)).normalize();
  return out.makeBasis(x, y, new T.Vector3().crossVectors(x, y));
}

// Two rigid links between a pivot and a planted end. The bend stays on the
// side where the painting put it. The foot keeps its own world bearing.
class Limb {
  constructor(upper, lower, end, pole) {
    Object.assign(this, { upper, lower, end });
    const u = lower.userData.rest, v = end.userData.rest;
    this.a = u.length();
    this.b = v.length();
    this.home = end.userData.pivot.clone();
    this.hip = upper.userData.pivot.clone();
    this.whole = this.home.distanceTo(this.hip);
    this.normal = new T.Vector3().crossVectors(u, v);
    // A straight leg says nothing about its hinge. Use the given pole.
    if (this.normal.length() < 0.04 * this.a * this.b) this.normal.crossVectors(u, pole ?? X);
    this.normal.normalize();
    this.pole = new T.Vector3().crossVectors(this.normal, new T.Vector3().addVectors(u, v)).normalize();
    if (this.pole.dot(u) < 0) this.pole.negate();
    this.restU = frame(new T.Matrix4(), u, this.normal).transpose();
    this.restV = frame(new T.Matrix4(), v, this.normal).transpose();
    this.m = new T.Matrix4();
    this.q = new T.Quaternion();
    this.w = new T.Quaternion();
    this.d = new T.Vector3();
    this.k = new T.Vector3();
    this.e = new T.Vector3();
    this.n = new T.Vector3();
  }

  // target is in the model's space, host the joint that carries the hip.
  reach(target, host, foot) {
    const { d, k, e, n, m, q, w, a, b } = this;
    host.updateMatrix();
    m.copy(host.matrix).invert();
    d.copy(target).applyMatrix4(m).sub(this.upper.position);
    const l = min(d.length(), (a + b) * 0.9994);
    d.normalize();
    const along = max(-a, min(a, (l * l + a * a - b * b) / (2 * l)));
    k.copy(this.pole).addScaledVector(d, -this.pole.dot(d)).normalize();
    e.copy(d).multiplyScalar(along).addScaledVector(k, sqrt(max(0, a * a - along * along)));
    n.copy(d).multiplyScalar(l).sub(e);
    const flat = new T.Vector3().crossVectors(d, k).negate();
    if (flat.dot(this.normal) < 0) flat.negate();
    this.upper.quaternion.setFromRotationMatrix(frame(new T.Matrix4(), e, flat).multiply(this.restU));
    w.setFromRotationMatrix(frame(new T.Matrix4(), n, flat).multiply(this.restV));
    this.lower.quaternion.copy(this.upper.quaternion).invert().multiply(w);
    q.copy(host.quaternion).multiply(w).invert();
    this.end.quaternion.copy(q);
    if (foot) this.end.quaternion.multiply(foot);
  }
}

// One stride of a hoof or a foot. The sole travels at a constant speed while
// it carries weight and swings forward along an arc. f is a fraction.
function tread(f, contact) {
  f -= Math.floor(f);
  if (f < contact) return { z: 1 - (2 * f) / contact, y: 0, load: 1, u: f / contact };
  const u = (f - contact) / (1 - contact);
  return { z: -1 + 2 * ease(u), y: sin(PI * u) ** 1.35, load: 0, u };
}

const spin = new T.Quaternion(), euler = new T.Euler(), goal = new T.Vector3();

function step(limb, host, f, move, { reach, lift, contact = 0.6, roll = 0.32, drift = 0, stand = 0 }) {
  const s = tread(f, contact), k = limb.whole * move;
  goal.copy(limb.home);
  goal.z += k * reach * s.z + limb.whole * (1 - move) * stand;
  goal.y += k * lift * s.y;
  goal.x += k * drift * s.y;
  const pitch = s.load ? -0.35 * ease(1 - s.u / 0.22) + ease((s.u - 0.72) / 0.28) : 1 - 1.35 * ease(s.u);
  spin.setFromEuler(euler.set(move * roll * pitch, 0, 0));
  // Turning about the ankle would sink a toe or a heel through the ground.
  goal.y += move * roll * abs(pitch) * limb.home.y * (s.load ? 0.62 : 0.4);
  limb.reach(goal, host, spin);
}

function lead(J, name, x = 0, y = 0, z = 0) {
  const node = J[name];
  if (node) node.rotation.set(x, y, z);
}

function walker(J) {
  const legs = [['R', 0], ['L', 0.5]].map(([s, f]) => [
    new Limb(J['thigh' + s], J['shin' + s], J['foot' + s], new T.Vector3(0, 0, 1)), f]);
  const { hull } = J, home = hull.userData.rest;
  const whole = legs[0][0].whole;
  return (t, move = 0, attack = 0, seed = 0) => {
    const f = (t * 5.33 + seed) / tau, c = f * tau, idle = max(0, 1 - 2.5 * move);
    const breath = idle * sin(t * 1.9 + seed), scan = idle * sin(t * 0.83 + seed * 2.1);
    hull.position.copy(home);
    hull.position.y += whole * (move * (0.022 * cos(2 * c + 0.6) - 0.038) + 0.006 * breath - 0.03 * attack);
    hull.position.x -= whole * move * 0.034 * sin(c);
    hull.position.z -= whole * 0.05 * attack;
    hull.rotation.set(0.05 * move - 0.035 * attack, 0.07 * move * sin(c), 0.028 * move * sin(c));
    lead(J, 'torso', -0.03 * move + 0.012 * breath - 0.05 * attack + 0.016 * move * cos(2 * c),
      -0.11 * move * sin(c) + 0.13 * scan, -0.02 * move * sin(c));
    lead(J, 'head', 0, 0.12 * scan, 0);
    for (const [s, k] of [['R', 1], ['L', -1]]) {
      const lag = 0.016 * move * cos(2 * c - 0.9) + idle * 0.014 * sin(t * 1.4 + k);
      lead(J, 'gun' + s, lag - 0.09 * attack, 0, 0);
      if (J['gun' + s]) {
        const g = J['gun' + s];
        g.position.copy(g.userData.rest);
        g.position.z -= whole * 0.045 * attack;
      }
      lead(J, 'skirt' + s, 0, 0, 0);
    }
    for (const [leg, lag] of legs) step(leg, hull, f + lag + 0.25, move, { reach: 0.2, lift: 0.15, contact: 0.6 });
  };
}

// The four-legged builder. Diagonal pairs carry the weight in turn.
function crawler(J) {
  // A fifth leg keeps step with the one in front of it.
  const gait = [['FR', 0], ['BL', 0.04], ['FL', 0.5], ['ML', 0.5], ['BR', 0.54]];
  const legs = gait.filter(([s]) => J['thigh' + s]).map(([s, f]) => [
    new Limb(J['thigh' + s], J['shin' + s], J['foot' + s], new T.Vector3(0, 1, 0)), f]);
  const { hull, bit } = J, home = hull.userData.rest, whole = legs[0][0].whole;
  return (t, move = 0, attack = 0, seed = 0) => {
    const f = (t * 7.42 + seed) / tau, c = f * tau, idle = max(0, 1 - 2.5 * move);
    const work = max(attack, 0), slow = idle * sin(t * 1.63 + seed);
    hull.position.copy(home);
    hull.position.y += whole * (0.03 * move * cos(2 * c) - 0.03 * move + 0.012 * slow - 0.06 * work);
    hull.position.x += whole * 0.02 * move * sin(c);
    hull.rotation.set(0.024 * move * sin(2 * c) + 0.05 * work, 0.04 * move * sin(c), 0.026 * move * sin(c));
    lead(J, 'drill', -0.05 * slow - 0.22 * work + 0.03 * move * sin(c), 0, 0);
    // Two turns in one palette loop.
    if (bit?.userData.axis) bit.quaternion.setFromAxisAngle(bit.userData.axis, (t * tau) / 0.96);
    lead(J, 'claw', 0.07 * slow + 0.12 * work, 0.09 * idle * sin(t * 0.9 + seed), 0.04 * move * sin(c));
    lead(J, 'banner', 0.05 * idle * sin(t * 2.1) + 0.12 * move * sin(2 * c - 0.7), 0, 0.04 * move * sin(c - 0.8));
    for (const [leg, lag] of legs)
      step(leg, hull, f + lag, move, { reach: 0.17, lift: 0.17, contact: 0.58, roll: 0.16 });
  };
}

// The tracked builder rocks on its suspension while its arms work.
function crab(J) {
  const { hull } = J, home = hull.userData.rest;
  return (t, move = 0, attack = 0, seed = 0) => {
    const c = t * 7.42 + seed, idle = max(0, 1 - 2.5 * move), slow = idle * sin(t * 1.3 + seed);
    hull.position.copy(home);
    hull.position.y += 0.0035 * move * sin(3 * c) + 0.002 * slow;
    hull.rotation.set(0.009 * move * sin(2 * c) - 0.03 * attack, 0, 0.007 * move * sin(3 * c + 1));
    lead(J, 'armR', 0.06 * slow + 0.34 * attack, 0.06 * move * sin(c) - 0.12 * attack, 0.05 * slow);
    lead(J, 'clawR', -0.08 * slow + 0.2 * attack, 0, 0);
    lead(J, 'jawR', 0.1 * idle * sin(t * 2.4 + seed) - 0.3 * attack, 0, 0);
    lead(J, 'armL', -0.05 * slow + 0.18 * attack, 0.05 * move * sin(c + 2), -0.05 * slow);
    lead(J, 'clawL', 0.05 * slow, 0, 0);
  };
}

function chariot(J) {
  const { hull } = J, home = hull.userData.rest;
  const wheels = Object.keys(J).filter((n) => n.startsWith('wheel')).map((n) => J[n]);
  const gun = J.gun?.userData.rest;
  return (t, move = 0, attack = 0, seed = 0) => {
    // A whole number of spokes passes by in one palette loop.
    const c = (t * tau) / 1.92, idle = max(0, 1 - 2.5 * move);
    hull.position.copy(home);
    hull.position.y += move * 0.0045 * (sin(4 * c + seed) + 0.6 * sin(7 * c)) - 0.004 * attack;
    hull.position.z -= 0.022 * attack;
    hull.rotation.set(move * 0.009 * sin(3 * c + 1) - 0.032 * attack, 0, move * 0.007 * sin(5 * c + seed));
    for (const wheel of wheels) wheel.rotation.x = move > 0.15 ? c : 0;
    if (gun) {
      J.gun.position.copy(gun);
      const { x = 0, y = 0, z = 1 } = J.gun.userData.axis ?? {};
      const kick = 0.07 * attack;
      J.gun.position.x -= x * kick;
      J.gun.position.y -= y * kick;
      J.gun.position.z -= z * kick;
      J.gun.rotation.x = 0.012 * idle * sin(t * 0.9 + seed) - 0.05 * attack;
    }
    for (const n of ['flagA', 'flagB'])
      lead(J, n, 0, 0.12 * sin(2 * c + 1) * (0.4 + move), 0.05 * sin(3 * c));
  };
}

function flyer(J, { flap = 0.22, tip = 0.3, bob = 0.012, heads = [] }) {
  const { hull } = J, home = hull.userData.rest;
  return (t, move = 0, attack = 0, seed = 0) => {
    const c = t * 2.17 + seed, beat = sin(c), after = sin(c - 0.7);
    hull.position.copy(home);
    hull.position.y += bob * sin(c + 0.4);
    hull.rotation.set(0.05 * move + 0.014 * sin(c) - 0.045 * attack, 0, 0.012 * sin(c + 1.3));
    for (const [s, k] of [['L', 1], ['R', -1]]) {
      lead(J, 'wing' + s, 0, 0, k * (flap * beat * (0.55 + 0.45 * move) + 0.05 * attack));
      lead(J, 'tip' + s, 0, 0, k * tip * after * (0.55 + 0.45 * move));
    }
    for (const [i, name] of heads.entries()) {
      const p = c + i * 1.9, chain = [name + 'A', name + 'B', name + 'C'];
      for (const [j, n] of chain.entries())
        lead(J, n, 0.045 * sin(p - 0.6 * j) + (j ? 0.16 : -0.1) * attack, 0.06 * sin(p * 1 + 1.1 - 0.5 * j), 0.03 * sin(p + 2));
    }
    lead(J, 'tail', 0.05 * sin(c - 1), 0.04 * sin(c + 1), 0);
    lead(J, 'head', 0.035 * sin(c - 0.9) + 0.07 * move - 0.1 * attack, 0.06 * sin(0.5 * c + 0.4) * max(0, 1 - 2.5 * move), 0);
    for (const [i, n] of ['flagA', 'flagB', 'flagC'].entries())
      lead(J, n, 0, 0.16 * sin(2 * c + 0.6 - 0.9 * i), 0.07 * sin(3 * c + 0.7 * i));
  };
}

// Elephants walk with at least two feet down. The fore foot follows the
// hind foot of its own side by a quarter of the stride.
function elephant(J, stance = {}) {
  const legs = [['BL', 0], ['FL', 0.25], ['BR', 0.5], ['FR', 0.75]].map(([s, f]) => {
    const leg = new Limb(J['thigh' + s], J['shin' + s], J['foot' + s], new T.Vector3(0, 0, s[0] === 'F' ? 1 : -1));
    // The painting catches every leg at the end of its stride. Steps swing
    // about a point closer to the hip. At rest a leg returns to the painting,
    // or to the place the stance gives it.
    const lean = 0.6 * (leg.home.z - leg.hip.z);
    leg.home.z -= lean;
    return [leg, f, stance[s] ?? lean / leg.whole];
  });
  const { hull } = J, home = hull.userData.rest, whole = legs[0][0].whole;
  return (t, move = 0, attack = 0, seed = 0) => {
    const f = t * 0.852 + seed / tau, c = f * tau, idle = max(0, 1 - 2.5 * move);
    const slow = idle * sin(t * 1.1 + seed), sway = move * sin(c) + 0.35 * slow;
    hull.position.copy(home);
    hull.position.y += whole * (0.018 * move * cos(2 * c) - 0.02 * move + 0.005 * slow - 0.03 * attack);
    hull.position.x += whole * 0.03 * sway;
    hull.position.z += whole * 0.1 * attack;
    hull.rotation.set(0.014 * move * sin(2 * c) - 0.05 * attack, 0.02 * move * sin(c + 0.5), 0.02 * sway);
    lead(J, 'head', 0.04 * move * sin(2 * c + 0.7) + 0.03 * slow + 0.2 * attack, 0.07 * sway, 0.03 * sway);
    for (const [s, k] of [['L', 1], ['R', -1]])
      lead(J, 'ear' + s, 0, k * (0.11 * move * sin(c + 0.8) + 0.13 * idle * sin(t * 1.7 + seed) - 0.2 * attack), 0);
    for (let i = 0; i < 4; i++) {
      const lag = 0.55 * i;
      lead(J, 'trunk' + i, 0.06 * move * sin(2 * c - lag) + 0.07 * idle * sin(t * 1.35 - lag) - 0.16 * attack,
        0.09 * move * sin(c - lag) + 0.09 * idle * sin(t * 0.9 - lag), 0.03 * sway);
    }
    lead(J, 'howdah', -0.01 * move * sin(2 * c - 0.6), 0, -0.022 * sway);
    lead(J, 'tail', 0, 0, 0.22 * move * sin(c - 1) + 0.18 * idle * sin(t * 1.5));
    for (const n of ['flagA', 'flagB'])
      lead(J, n, 0, 0.1 * move * sin(2 * c) + 0.16 * idle * sin(t * 2.6), 0.06 * move * sin(3 * c));
    for (const [leg, lag, stand] of legs)
      step(leg, hull, f + lag, move, { reach: 0.17, lift: 0.1, contact: 0.68, roll: 0.2, stand });
  };
}

// The gallop has a gathered beat and an extended one. Hind feet land first
// and the lead fore foot last, followed by the suspension.
function lancer(J) {
  const legs = [['BL', 0], ['BR', 0.11], ['FL', 0.36], ['FR', 0.5]].map(([s, f]) => [
    new Limb(J['thigh' + s], J['shin' + s], J['foot' + s], new T.Vector3(0, 0, s[0] === 'F' ? 1 : -1)),
    f, s]);
  const { hull } = J, home = hull.userData.rest;
  const ground = J.ground;
  const whole = legs.reduce((n, [l]) => n + l.a + l.b, 0) / 4;
  // Each hoof's neutral stance is under its own hip, not where the painted
  // leap happened to leave it.
  for (const [leg] of legs) {
    leg.stance = new T.Vector3(0.35 * leg.home.x + 0.65 * leg.hip.x, leg.hip.y - whole * 0.86, leg.hip.z);
    leg.whole = whole;
  }
  return (t, move = 0, attack = 0, seed = 0) => {
    const f = t * 1.648 + seed / tau, c = f * tau, idle = max(0, 1 - 2.5 * move);
    const slow = idle * sin(t * 1.3 + seed), gather = sin(c - 0.6);
    hull.position.copy(home);
    hull.position.y += whole * (0.055 * move * sin(c + 0.9) - 0.1 * idle + 0.008 * slow);
    hull.position.z += whole * 0.04 * move * cos(c);
    hull.rotation.set(-0.085 * move * gather, 0, 0.012 * move * sin(c));
    lead(J, 'neck', 0.1 * move * sin(c + 0.5) + 0.05 * slow, 0.05 * slow, 0);
    lead(J, 'head', -0.07 * move * sin(c + 0.1) - 0.04 * slow, 0, 0);
    lead(J, 'rider', 0.09 * move * sin(c + 0.4) + 0.16 * attack, -0.14 * attack + 0.05 * slow, 0.02 * move * sin(c));
    lead(J, 'lance', 0.05 * move * sin(c) - 0.12 * attack, 0.1 * attack, 0);
    if (J.lance) {
      J.lance.position.copy(J.lance.userData.rest);
      J.lance.position.z += whole * 0.26 * attack;
    }
    for (const [i, n] of ['tailA', 'tailB', 'capeA', 'capeB'].entries())
      lead(J, n, 0.12 * move * sin(c - 0.7 * i) + 0.05 * idle * sin(t * 1.8 - i), 0.1 * move * sin(c - 1 - 0.5 * i), 0.04 * slow);
    for (const [leg, lag] of legs) {
      const s = tread(f - lag, 0.34), k = whole * move;
      goal.copy(leg.stance);
      goal.z += k * 0.62 * s.z;
      goal.y += k * 0.34 * s.y;
      spin.setFromEuler(euler.set(move * (s.load ? 0.5 * ease((s.u - 0.55) / 0.45) - 0.2 * (1 - s.u) : 1.1 * sin(PI * s.u ** 0.7)), 0, 0));
      leg.reach(goal, hull, spin);
    }
  };
}

// The form with ten arms. Every forearm moves from its elbow on a beat of its
// own, the saffron trails in a slow wind.
function avatar(J) {
  const arms = ['R', 'L'].flatMap((s) => [1, 2, 3, 4, 5].map((i) => ['arm' + s + i, s === 'L' ? 1 : -1, i - 1]));
  return (t, move = 0, attack = 0, seed = 0) => {
    const c = t + seed;
    lead(J, 'chest', -0.018 + 0.05 * move - 0.05 * attack + 0.008 * sin(2.144 * c), 0.05 * sin(1.193 * c), 0.01 * cos(1.76 * c));
    for (const [n, s, i] of arms) {
      const tide = sin(c * 1.73 + i * 0.787 + s * 0.325), reach = attack * (1 - 0.094 * i);
      lead(J, n, -0.05 * cos(c * 1.28 + s + i) - 0.2 * reach - 0.03 * move * sin(c * 5.782 + s * 1.52),
        -s * 0.16 * reach, s * (0.055 * tide + (0.22 - 0.085 * i) * reach));
    }
    const wind = (k, lag) => k * (sin(1.9 * c - lag) + 0.35 * sin(3.7 * c - 1.6 * lag));
    lead(J, 'cape', 0.05 + wind(0.035, 0) + 0.2 * move + 0.1 * attack, 0, wind(0.02, 1));
    lead(J, 'capeB', wind(0.06, 1.1) + 0.12 * move, wind(0.03, 2), wind(0.03, 1.7));
    lead(J, 'sash', wind(0.03, 0.6), wind(0.07, 1.2) + 0.08 * attack, wind(0.05, 0.4) - 0.06 * attack);
    lead(J, 'drape', wind(0.035, 0.9) - 0.1 * move - 0.05 * attack, 0, wind(0.018, 0.2));
    lead(J, 'veil', wind(0.05, 1.5) + 0.12 * move, wind(0.05, 0.8), 0);
  };
}

const still = () => () => {};
const table = {
  '01': (id, J) => (id[0] === 'P' ? crawler(J) : crab(J)),
  '04': (id, J) => lancer(J),
  '06': (id, J) => walker(J),
  '07': (id, J) => flyer(J, { flap: 0.2, tip: 0.24 }),
  '09': (id, J) => elephant(J, id === 'K09' ? { FL: -0.06, BL: 0.15 } : {}),
  '10': (id, J) => chariot(J),
  '11': (id, J) => flyer(J, id[0] === 'P'
    ? { flap: 0.13, tip: 0.15, bob: 0.008, heads: ['neck'] }
    : { flap: 0, tip: 0, bob: 0.008, heads: ['cobraM', 'cobraL', 'cobraR'] }),
  '12': (id, J) => flyer(J, { flap: 0, tip: 0, bob: 0.006 }),
  '17': (id, J) => (id[0] === 'P' ? avatar(J) : () => {}),
};

export function rigs(id, J, root) {
  if (!J.hull) return () => {};
  return (table[id.slice(1)] ?? still)(id, J, root);
}
