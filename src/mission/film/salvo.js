import { salvos } from './beats.js';
const T = globalThis.THREE;
const tau = Math.PI * 2,
  up = new T.Vector3(0, 1, 0);
const vec = (...p) => new T.Vector3(...p);
const colors = [0xffae51, 0xb2ff32, 0x43c5ff, 0xff390d];

// Pick points on the actual skin of each hull. A fan carrier fires from
// different leaves, while a broadside comes off the facing edge of the deck.
export function mounts(rig, root, side) {
  const sockets = [];
  for (let j = 0; j < 5; j++) {
    const v = vec(),
      best = vec();
    let cost = Infinity;
    for (const { geo } of rig.parts) {
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        v.fromBufferAttribute(p, i);
        const x = v.x * root.scale.x,
          y = v.y * root.scale.y + root.position.y,
          z = v.z * root.scale.z;
        const d =
          (x + 0.08 * (side ? -1 : 1)) ** 2 +
          2.2 * (y - (0.32 - j * 0.133)) ** 2 +
          (z - (side ? -0.43 : 0.53)) ** 2;
        if (d < cost) {
          best.copy(v);
          cost = d;
        }
      }
    }
    sockets.push(best.multiplyScalar(root.scale.x).add(root.position));
  }
  return sockets;
}

export function exchange(scene, lamp) {
  const root = new T.Group(),
    glints = [],
    rays = [],
    circles = [];
  scene.add(root);
  const cylinder = new T.CylinderGeometry(0.22, 1, 1, 7, 1, true);
  const hoop = new T.RingGeometry(0.982, 1, 96);
  const blend = () =>
    new T.MeshBasicMaterial({
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      toneMapped: false,
    });
  function add(geo) {
    const obj = new T.Mesh(geo, blend());
    obj.material.forceSinglePass = true;
    root.add(obj);
    return obj;
  }
  let flareCount, rayCount, circleCount;
  function show(obj, color, pos, level) {
    obj.visible = true;
    obj.position.copy(pos);
    obj.material.color.setHex(color);
    obj.material.opacity = Math.max(0, level);
  }
  function flash(p, color, r, strength, stretch = 1) {
    const glow = (glints[flareCount++] ??= lamp(root, 0, 0, 0, false, 1));
    show(glow, color, p, strength);
    glow.scale.set(r * stretch, r, 1);
  }
  const diff = vec();
  function trail(a, b, color, r, alpha) {
    diff.subVectors(a, b);
    const span = diff.length();
    if (span < 0.0001) return;
    const mesh = (rays[rayCount++] ??= add(cylinder));
    show(mesh, color, a, alpha);
    mesh.position.lerp(b, 0.5);
    mesh.scale.set(r, span, r);
    mesh.quaternion.setFromUnitVectors(up, diff.normalize());
  }
  function fringe(p, color, r, alpha, tilt) {
    const o = (circles[circleCount++] ??= add(hoop));
    show(o, color, p, alpha);
    o.scale.setScalar(r);
    o.rotation.set(0.25, tilt, 0);
  }
  // Rebuild both ends from the current pose. Each discharge follows its
  // emitter even when the render clock jumps straight to the middle of a hit.
  function draw(t, ships, pair, camera) {
    root.visible = true;
    flareCount = rayCount = circleCount = 0;
    const station = (mount, at) => {
      const angle = [0.55, 5.1, 2.28, 3.53, 0.04][mount] + 0.037 * (at + 5);
      return vec(3.22 * Math.cos(angle), 3.22 * Math.sin(angle), -13.69);
    };
    let shake = 0;
    for (const [index, round] of salvos.entries()) {
      const { start, hit, from, to, mount, power } = round;
      const age = t - start,
        after = t - hit;
      const type = from === 2 ? 3 : pair[from],
        tone = colors[type];
      const wind = power > 1 ? 0.85 : 0.19;
      if (age < -wind || after > 0.97) continue;
      const point = (side, when) =>
        side === 2
          ? station(mount, when)
          : ships[side].outer.localToWorld(ships[side].sockets[mount].clone());
      const a = point(from, t),
        b = point(to, t);
      const size = power * (from === 2 ? 1.8 : 1);
      const warm = age < 0 ? ((age + wind) / wind) ** 2 : Math.exp(-age * 11);
      flash(a, tone, 2.82 * size * warm, warm * 1.85);
      flash(a, 0xfffbf3, 0.74 * size * warm, warm * 1.85, 3.2);
      if (age < 0) {
        if (type === 2) fringe(a, tone, 0.02 + 0.51 * (1 - warm), warm, 0.71);
        continue;
      }
      const u = (t - start) / (hit - start),
        v = Math.min(1, u);
      const front = a.clone().lerp(b, v);
      if (after < 0.16) {
        const opacity = Math.exp(-Math.max(0, after) * 20);
        const back = a.clone().lerp(b, Math.max(0, v - (type === 2 ? 1 : type === 1 ? 0.22 : 0.38)));
        trail(back, front, tone, 0.072 * size, opacity * 0.73);
        trail(back, front, 0xfff9ec, 0.013 * size, opacity);
        flash(front, tone, 2.04 * size, opacity * 1.45);
        if (type === 2) {
          // Two prismatic caustics wrap the lance, collapsing into its tip.
          for (const side of [-1, 1]) {
            let prev = a;
            for (let j = 1; j <= 16; j++) {
              const x = j / 16,
                d = 0.147 * power * Math.sin(x * Math.PI) * side,
                angle = x * 8.7 + t * 15;
              const next = a
                .clone()
                .lerp(front, x)
                .add(vec(Math.cos(angle) * d, Math.sin(angle) * d, 0));
              trail(prev, next, side === 1 ? 0xddacff : tone, 0.0083, opacity * 0.84);
              prev = next;
            }
          }
        }
        if (type === 1)
          for (let j = 0; j < 12; j++) {
            const s = j / 12,
              d = 0.13 * s;
            const drop = front
              .clone()
              .lerp(back, s)
              .add(vec(d * Math.sin(j * 21), d * Math.cos(j * 15), 0));
            flash(drop, j % 2 ? 0xff4f24 : tone, 0.58 * (1 - 0.57 * s), opacity);
          }
      }
      if (after < 0) continue;
      const hue = to === 2 ? tone : colors[pair[to]],
        radius = power * (to === 2 ? 2.3 : 1);
      const energy = Math.exp(-after * 5.67);
      flash(b, hue, radius * (3 + after * 4), energy * 2);
      flash(b, 0xfffdec, radius * 1.3, energy * 1.68, 2.7);
      if (to === 2 || pair[to] === 2) {
        fringe(b, hue, radius * (0.065 + 1.27 * Math.sqrt(after)), energy * 1.1, to === 2 ? 0.03 : -0.74);
        fringe(b, 0xc89aff, radius * (0.055 + 1.08 * Math.sqrt(after)), energy * 0.74, 0.3);
      }
      shake += power * energy;
      for (let i = 0; i < 23; i++) {
        const angle = (index + i * 17.29) * tau;
        const dir = vec(Math.sin(angle), Math.cos(angle), Math.cos(i * 43) + 0.79);
        const reach = (0.14 + ((i * 19) % 31) / 31) * radius * (1 - Math.exp(-after * 4.1));
        const tip = b.clone().addScaledVector(dir, reach);
        const tail = b.clone().lerp(tip, 0.76 + 0.24 * after);
        trail(tip, tail, i % 3 === 0 ? hue : 0xffcd91, 0.0054 * radius, energy * 1.8);
      }
    }
    for (const [pool, count] of [
      [glints, flareCount],
      [rays, rayCount],
      [circles, circleCount],
    ])
      for (let j = count; j < pool.length; j++) pool[j].visible = false;
    camera.rotateZ(0.0042 * Math.sin(t * 52) * shake);
    camera.rotateX(0.0029 * Math.cos(t * 71) * shake);
  }
  return { root, draw };
}
