// The ultimate cards become articulated sculpts in the same coordinate space
// as the heroes. Both are effects owned by living casters, never new units.
import { forge, group, sides, vec, pi, tau, sin, cos } from './armor-forge.mjs';
import { cuirass, pauldron } from './armor-body.mjs';
import { regalia } from './armor-drapery.mjs';
import { arm, leg } from './armor-limbs.mjs';
import { gada } from './armor-weapons.mjs';
import { heroHead } from './faces.mjs';

const T = globalThis.THREE;
const origin = [0, 0, 0];
const horizontal = [pi / 2, 0, 0];
const joint = (parent, point, rotation) => group(parent, point, rotation, true);

// Two rolled rims enclose an inlaid annulus. The inner surface stays open
// so the camera can see through the moving rings from above and below.
function wheel(parent, f, point, radius, width, count, tilt, rays) {
  const { n, high, mid, strip, range, ring, rod, leaf, stud, light, gold, brass, iron, energy } = f;
  const g = joint(parent, point, [tilt, 0, 0]);
  const segments = n(96, 60, 32);
  const d = width * 0.5;
  const section = [[-d, -d * 0.33], [d, -d * 0.33], [d, d * 0.33], [-d, d * 0.33], [-d, -d * 0.33]];
  strip(g, iron, section.map(([r, z]) => range(segments, (j) =>
    [(radius + r) * sin(tau * j / segments), (radius + r) * cos(tau * j / segments), z])), true);
  for (const sign of sides) {
    ring(g, gold, origin, radius + d * sign, d * 0.36, origin, segments);
    if (mid) ring(g, energy, [0, 0, d * 0.365 * sign], radius, d * 0.094, origin, segments);
  }
  for (let i = 0; i < count; i++) {
    const spoke = group(g, origin, [0, 0, i * tau / count]);
    const long = i % 3 === 0;
    if (mid) {
      const x = pi * radius / count;
      for (const sign of high || tilt ? sides : [1]) {
        const z = d * 0.45 * sign;
        rod(spoke, long ? light : brass, [-x * 0.66, radius - d * 0.58, z],
          [-x * 0.09, radius + d * 0.55, z], 0.015, 0.021, 4);
        rod(spoke, gold, [-x * 0.09, radius + d * 0.55, z],
          [x * 0.65, radius - d * 0.58, z], 0.021, 0.015, 4);
      }
      stud(spoke, long ? energy : gold, [0, radius, d * 0.57], d * 0.38);
    }
    if (high && tilt && long) {
      // Hot indentations are visible edge-on, even at the nadir of descent.
      const r = radius + d * 1.17;
      const key = group(spoke, [0, r, 0], [-pi/2, 0, 0]);
      const w = .482 * pi * radius / count;
      rod(key, brass, [0, 0, -.051], [0, 0, .042], w * 1.193, w, 7);
      rod(key, energy, [0, 0, .043], [0, 0, .053], w * .798, w * .637, 6);
      for (const s of sides) {
        rod(key, gold, [s*w, 0, 0], [s*w*3.1, w*.396, .016], .027, .011, 4);
      }
    }
    if (!long || !rays) continue;
    const tip = i % 6 === 0 ? 0.56 : 0.28;
    leaf(spoke, gold, [0, radius + d, 0], tip, 0.089, 0, 0.045);
    rod(spoke, brass, [0, radius - d * 2, 0], [0, radius + d * 1.45, 0], d * 0.56, 0.075);
    if (mid) stud(spoke, light, [0, radius + d + tip, 0.045], 0.038);
  }
  return g;
}

function emblems(hand, f, name) {
  const { n, mid, high, mat, gold, brass, ivory, light, energy, lens, orb, rod, thread, ring, leaf, range, stud } = f;
  if (name === 'mace') {
    const h = group(hand);
    h.scale.setScalar(0.46);
    gada(h, { ...f, ivory: gold });
    return;
  }
  const h = joint(hand, [0, name === 'conch' ? .582 : .54, .192]);
  const ember = mat(0xffd36b, 0.12, 0.2, 0xffad23, 1.9);
  if (name === 'discus') {
    ring(h, gold, origin, 0.499, 0.047, horizontal, n(42, 25, 12));
    ring(h, ember, origin, 0.383, 0.021, horizontal);
    orb(h, ember, origin, 0.13, 0.105, 0.13);
    for (let j = 0; j < n(24, 12, 8); j++) {
      const g = group(h, origin, [0, j * tau / n(24, 12, 8), 0]);
      if (j % 2 === 0) rod(g, light, [0, 0, 0.09], [0, 0, 0.5], 0.028, 0.016, 4);
      if (mid) {
        const tooth = group(g, [0, 0, .48], horizontal);
        leaf(tooth, gold, origin, .154, .045, -.5);
        if (high) stud(tooth, ember, [.046, .101, .014], .027);
      }
    }
  } else if (name === 'conch') {
    const shell = group(h, [0, 0.07, 0], [0, 0, -0.29]);
    f.shell(shell, ivory, [[-0.304, 0.026], [-0.18, 0.093], [-0.047, 0.178], [0.103, 0.234],
      [0.222, 0.206], [0.265, 0.139], [0.325, 0.086], [0.346, 0.024]],
    n(24, 16, 8), ([x, y, z], _, __, i, a) => [x, y + 0.026 * sin(a * 6 + i), z]);
    if (mid) {
      thread(shell, gold, range(60, (_, t) => {
        const a = t * 21, r = 0.069 + 0.167 * sin(pi * t);
        return [r * sin(a), 0.334 - 0.53 * t, r * cos(a)];
      }), 0.02, 60);
      orb(shell, light, [0, 0.333, 0], 0.079);
      if (high) {
        for (let j=0;j<16;j++) {
          const a = tau * j / 16;
          thread(shell, j%4 ? f.hem : gold, range(11, (_, t) => {
            const r = .079 + .158 * sin(pi*t);
            return [r*sin(a+.44*t), -.192+.495*t, r*cos(a+.44*t)];
          }), j%4 ? .007 : .013, 10);
        }
        ring(shell, gold, [0,-.248,0], .068, .021, horizontal);
      }
    }
  } else if (name === 'lotus') {
    for (let j = 0; j < n(12, 9, 5); j++) {
      const g = group(h, origin, [0, j * tau / n(12, 9, 5), 0]);
      const bloom = leaf(g, j % 2 ? energy : lens, [0, -0.181, 0.035], 0.431, 0.091, 0, 0.093);
      bloom.rotation.x = j % 2 ? 0.428 : 0.936;
    }
    orb(h, ember, [0, 0.102, 0], 0.097, 0.149, 0.097);
    if (high) for (let i = 0; i < 9; i++) {
      const g = group(h, [0, -.186, 0], [0, i*tau/9, 0]);
      leaf(g, light, [0, 0, .087], .297, .061, 0, .042).rotation.x = 1.32;
      rod(g, gold, origin, [0, .403, .114], .009, .009, 4);
      stud(g, light, [0, .403, .114], .024);
    }
  } else if (name === 'orbit') {
    orb(h, ember, origin, 0.114);
    for (let j = 0; j < 3; j++) {
      const r = 0.31 + j * 0.076;
      ring(h, light, origin, r, 0.013, [pi / 2 + 0.38 * (j - 1), j * 2, 0]);
      orb(h, j % 2 ? lens : brass, [r * cos(j * 2), 0, -r * sin(j * 2)], 0.059);
    }
  } else {
    orb(h, ivory, origin, 0.125);
    for (const s of sides) {
      const path = range(n(35, 19, 9), (_, t) => {
        const r = 0.041 + t * 0.417;
        return [r * cos(t * 6) * s, t * 0.071, r * sin(t * 6) * s];
      });
      thread(h, energy, path, 0.019, path.length);
      if (high) for (const [x, y, z] of path) {
        stud(h, light, [x, y + 0.043 * sin(x * 163), z], 0.018);
        stud(h, ember, [x * 1.18, y + .076 * cos(z * 124), z * 1.22], .014);
        stud(h, energy, [x * .763, y - .065 * sin(z * 59), z * .731], .021);
      }
    }
  }
  return h;
}

// Pierced gold and peacock enamel around the nimbus. The narrow throat
// on each setting leaves the sky visible between neighbouring petals.
function nimbus(g, f, i) {
  const { leaf, rod, stud, thread, rosette, gold, brass, light, blue, energy } = f;
  if (i % 2) {
    const y = 2.325;
    for (const s of sides) {
      thread(g, brass, [[0, y - .623, 0], [.124 * s, y - .392, 0],
        [.101 * s, y - .267, .01], [0, y - .165, .018]], .021, 8);
    }
    leaf(g, blue, [0, y - .514, .048], .27, .065);
    stud(g, light, [0, y - .393, .093], .046);
    return;
  }
  leaf(g, blue, [0, 1.746, .052], .569, .113);
  leaf(g, gold, [0, 1.778, .106], .483, .079);
  rosette(g, [0, 1.985, .142], .078);
  for (const s of sides) {
    leaf(g, brass, [0, 1.595, .044], .425, .061, s * .411);
    const edge = [[0, 2.521, .061], [.122*s, 2.479, .063], [.167*s, 2.356, .067], [.094*s, 2.356, .067]];
    thread(g, light, edge, .017, 7);
    rod(g, gold, [s*.092, 1.141, .021], [0, 1.316, .021], .026, .016, 5);
    stud(g, energy, [s*.092, 1.141, .021], .033);
  }
}

function vishvarupa(detail) {
  const f = forge('P16', detail);
  const { mid, high, energy, gold, brass, light, ring, rod, stud, leaf, n } = f;
  const root = new T.Group();
  const body = joint(root), hip = joint(body), chest = joint(body), head = joint(chest, [0, 2.802, 0.074]);
  cuirass(chest, f);
  const face = heroHead('P16', detail);
  head.add(face);
  const cloth = regalia(hip, chest, f);
  const legs = sides.map((sign) => leg(root, sign, f));
  if (high) for (const foot of root.children.filter(o => o.userData.sole)) {
    f.panel(foot, f.blue, [[0, -.178, .798], [.204, -.15, .652], [.201, .062, .417],
      [0, .176, .32], [-.201, .062, .417], [-.204, -.15, .652]], .083);
    for (const s of sides) {
      f.thread(foot, gold, [[0, -.141, .806], [s*.112, -.094, .716],
        [s*.176, .024, .509], [0, .141, .398]], .021, 9);
    }
    f.rosette(foot, [0, .051, .595], .057);
  }

  const halo = group(chest, [0, 3.27, -1.39]);
  const outer = wheel(halo, f, origin, 2.66, 0.278, n(72, 48, 24), 0, true);
  const inner = wheel(halo, f, [0, 0, 0.16], 1.54, 0.183, n(48, 30, 12), 0, false);
  for (const r of [0.91, 1.02, 2.224, 2.344]) ring(halo, r < 1 || r > 2.3 ? energy : light,
    origin, r, 0.032, origin, n(80, 38, 24));
  const count = n(36, 20, 12);
  for (let i = 0; i < count; i++) {
    const g = group(halo, origin, [0, 0, tau * i / count]);
    const major = i % 2 === 0;
    rod(g, major ? gold : brass, [0, 0.925, 0], [0, 2.732, 0], major ? 0.062 : 0.029, 0.031, 6);
    if (mid && major) {
      leaf(g, brass, [0, 1.035, 0.025], 0.774, 0.11);
      leaf(g, gold, [0, 1.859, 0.021], 0.654, 0.121);
      stud(g, energy, [0, 1.943, 0.089], 0.053);
    }
    if (high) nimbus(g, f, i);
  }
  // Five pairs fan out from separate sockets on the backplate. Each palm
  // has an independent two-link solve so it can carry a rotating attribute.
  const names = [
    ['discus', 'galaxy', 'lotus', 'mace', 'orbit'],
    ['conch', 'orbit', 'galaxy', 'discus', 'lotus'],
  ];
  const arms = [];
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const name = names[Number(s > 0)][i];
      const socket = vec([s * (1.053 - 0.044 * i), 2.47 - 0.35 * i, -0.325 + i * 0.071]);
      const { hand, pose, vambrace, biceps, flex } = arm(chest, s, name !== 'mace', { ...f, dark: f.skin });
      // In this stance the raised hands face out. Rotate the bracer rails
      // toward the chest's forward axis before the model batch is welded.
      function faceForward(plate) {
        const local = vec([0, 0, 1]).applyQuaternion(plate.parent.quaternion.clone().invert());
        plate.rotation.y = Math.atan2(local.x, local.z) + s * 0.176;
      }
      if (i === 0) {
        const shoulder = group(chest, socket.toArray(), [0, 0, s * 0.193]);
        pauldron(shoulder, s, f);
      }
      if (high) {
        // Let the forearm plates continue through to the shoulder.
        for (const s of sides) {
          f.thread(biceps, gold, [[0, -1.208, .379], [s*.176, -.984, .312],
            [s*.239, -.799, .286], [s*.218, -.588, .316]], .019, 8);
          f.thread(biceps, light, [[0, -.884, .444], [s*.163, -.789, .356], [s*.204, -.671, .325]], .013, 6);
        }
        leaf(biceps, gold, [0, -1.114, .412], .424, .079);
        f.rosette(biceps, [0, -.816, .451], .053);
      }
      const opening = name === 'conch' ? .353 : name === 'lotus' ? .529 : name === 'orbit' ? .604 : .724;
      if (flex && i > 0) {
        // The lower palms carry their attributes at a constant grip.
        // Bake the grip before adding the independently turning emblem.
        flex(opening);
        hand.traverse(o => { if (o !== hand) delete o.userData.joint; });
      }
      const emblem = emblems(hand, f, name);
      const guide = vec([s * 0.4, -1, -0.59]);
      const isMace = name === 'mace';
      arms.push((time, power) => {
        const lift = sin(time * 1.64 + i * 0.91 + s * 0.29);
        const reach = power * (.217 + .069 * (4 - i));
        hand.position.set(s * ([3.021, 3.333, 3.421, 3.116, 2.764][i] + 0.063 * lift),
          3.69 - i * 1.061 + lift * .117 + reach * (.76 - .207 * i),
          0.261 + i * 0.163 + 0.183 * cos(time * 1.28 + i) + reach);
        pose(socket, hand.position, guide);
        if (isMace) hand.rotation.set(0.049, -0.118, 1.316 + 0.055 * lift);
        else {
          if (!i) flex?.(opening + .194 * power + .064 * lift);
          hand.rotation.set(-.204 + .067 * lift, s * (1.027 + .053 * i), s * (.106 * lift + .094 * (2 - i)));
          const tilt = name === 'discus' || name === 'galaxy' ? s*.448 : 0;
          emblem.rotation.set(.27 + .126 * lift, time * (name === 'conch' ? .37 : 1.626) + i,
            tilt + .117 * lift, 'ZXY');
        }
      });
      arms.at(-1)(0, 0);
      faceForward(vambrace);
      faceForward(biceps);
    }
  }

  const mantle = group(chest, [-0.643, 2.526, 0.437]);
  const stole = (u, v) => [
    (v - 0.5) * (0.418 - 0.096 * sin(u * pi)) - 0.166 * sin(2.96 * u) + 0.371 * u ** 3,
    0.029 - 2.89 * u + 0.16 * sin(u * 6.9 + v * 0.83),
    0.151 + 0.168 * sin(u * 3.72) + 0.057 * sin(12 * v + 8 * u) + 0.27 * u ** 3,
  ];
  f.cloth(mantle, f.cloak, stole, n(28, 15, 6), n(14, 7, 4));
  if (high) for (let j = 0; j < 17; j++) {
    const path = f.range(9, (_, v) => {
      const [x, y, z] = stole(0.044 + j * 0.054 + 0.016 * sin(tau * v), 0.081 + 0.841 * v);
      return [x, y, z + 0.017];
    });
    f.thread(mantle, gold, path, 0.008, 9);
  }
  const sash = joint(hip, [-0.042, -0.143, 0.666]);
  const veil = (u, v) => [
    -u * 3.868 + 0.32 * sin(u * 6.28) + 0.619 * (v - 0.5),
    -2.528 * u - 0.312 * sin(u * 5.01) + (v - 0.5) * (0.331 + u * 0.606),
    0.235 + 0.347 * sin(4.61 * u) + 0.153 * cos(12 * u + 7 * v) + 0.056 * sin(v * 24),
  ];
  f.cloth(sash, f.cloak, veil, n(42, 15, 6), n(14, 7, 3));
  if (high) {
    // Follow the same pleats as the silk when laying down the gold zari.
    for (const side of sides) {
      for (const [v, w, metal] of [[.392, .014, f.blue], [.411, .009, f.light]]) {
        f.thread(sash, metal, f.range(44, (_, t) => veil(t, .5 + side * v)), w, 44);
      }
      for (let i = 0; i < 25; i++) {
        const u = .054 + .037*i;
        f.thread(sash, gold, f.range(7, (_, t) => {
          const [x, y, z] = veil(u + .032*t, .5 + side*(.348 - .079*sin(t*pi)));
          return [x, y, z + .009];
        }), .008, 7);
      }
    }
  }
  root.userData.animate = (time, move = 0, power = 0, seed = 0) => {
    const t = time + seed;
    face.userData.animate?.(time, move, power, seed);
    const h = 3.899 + 0.045 * sin(t * 2.398);
    body.position.y = h;
    chest.rotation.set(-0.041 + move * 0.06, 0.059 * sin(t * 1.28), 0.013 * cos(t * 1.992));
    head.rotation.set(-0.064 + 0.037 * sin(t * 1.929), 0.072 * sin(t * 1.49), 0);
    sash.rotation.set(0.037 + 0.056 * sin(3.67 * t), -0.123 + 0.126 * cos(2.43 * t), 0.213 * sin(1.91 * t));
    halo.rotation.y = .077 * sin(t * .662);
    outer.rotation.z = t * .215 + .076 * power;
    inner.rotation.z = -t * .46 - .109 * power;
    for (const pose of legs) pose(h, t * 6.38, move * 0.51, 0);
    for (const pose of arms) pose(t, power);
    cloth(t, move, power);
  };
  return root;
}

// Alternating vanes act as a cage around the hot core. Their trailing
// edges curve in the direction of rotation of the central shaft.
function crown(spine, f, fire, core) {
  const { ring, gold, brass, dark, light, iron, leaf, rod, stud, thread } = f;
  const enamel = f.mat(0x531619, .59, .272);
  enamel.userData.craft = f.blue.userData.craft;
  for (const [y, radius] of [[5.49, 1.122], [5.814, 1.051], [6.327, .978],
      [7.119, .811], [7.645, .658], [7.931, .591], [8.318, .366]]) {
    ring(spine, gold, [0, y, 0], radius, .026, horizontal, 48);
    ring(spine, fire, [0, y-.034, 0], radius-.009, .014, horizontal, 48);
  }
  for (let i = 0; i < 8; i++) {
    const g = group(spine, origin, [0, pi * (i + .5) / 4, 0]);
    leaf(g, enamel, [0, 5.328, 1.112], 1.376, .193, -.064, -.145);
    leaf(g, brass, [.049, 5.918, 1.137], .836, .105, .057, -.159);
    leaf(g, gold, [0, 6.367, 1.083], 1.303, .166, -.037, -.438);
    leaf(g, iron, [0, 7.238, .854], .828, .127, 0, -.234);
    leaf(g, light, [0, 7.392, .879], .934, .061, 0, -.395);
    leaf(g, gold, [0, 8.052, .543], .94, .079, 0, -.512);
    for (const s of sides) {
      thread(g, gold, [[0, 5.479, 1.159], [.11*s,5.709,1.177],
        [.097*s,5.944,1.145], [0,6.046,1.145]], .021, 11);
      thread(g, brass, [[0,6.129,1.101], [.153*s,6.524,1.088],
        [.137*s,6.891,1.028], [0,7.118,.917]], .024, 12);
      thread(g, fire, [[.014*s, 7.622,.724], [.064*s, 7.981,.619],
        [.038*s, 8.334,.391], [0, 8.943, .061]], .013, 11);
    }
    stud(g, core, [0,5.757,1.226], .073);
    f.rosette(g, [0,6.677,1.138], .095);
    // Slender tips with their own collars and hot fissures.
    const left = [.052, 7.628, .966], right = [-.061, 8.25, .735];
    rod(g, dark, [0, 6.679, .894], left, .106, .081, 7);
    rod(g, light, left, right, .072, .007, 7);
    rod(g, fire, [0,7.058,1.044], [.051,7.626,1.046], .014, .031, 5);
    leaf(g, brass, [0, .789, .261], 1.802, .091, 0, .701);
    thread(g, fire, [[0,.206,.074],[0,.993,.333],[0,1.885,.646],
      [0,2.69,.918],[0,3.12,1.064]], .018, 12);
    const throat=group(g, [0,2.811,.971], [.331,0,0]);
    f.rosette(throat, [0,.179,.044], .113);
    for (const s of sides) {
      thread(throat, gold, [[0, -.619, -.009], [.078*s, -.255, .002],
        [.18*s, .193, .049], [0,.47,.04]], .021, 11);
      thread(throat, brass, [[.079*s,.296,0],[.203*s,.518,.042],
        [.178*s,.696,.046],[.047*s,.773,.042]], .039, 10);
    }
  }
}

function brahmastra(detail) {
  const f = forge('K16', detail);
  const { n, mid, high, mat, shell, rod, orb, ring, stud, panel, leaf, thread, gold, brass, light, iron, dark, energy } = f;
  const fire = mat(0xff5013, 0.04, 0.22, 0xff3200, 1.75);
  const core = mat(0xffe698, 0.01, 0.21, 0xff900f, 3.1);
  const root = new T.Group(), spine = joint(root);
  // The tip sits at local Y=0 so descent and impact meet at the marked tile.
  shell(spine, iron, [[0, 0.006], [1.723, 0.529], [2.84, 0.862], [3.207, 0.918], [3.336, 0.726]],
    n(48, 24, 12), ([x, y, z], u, v, row, a) => {
      const r = 1 + 0.094 * cos(8 * a);
      return [x * r, y, z * r];
    });
  shell(spine, gold, [[0, 0.009], [0.738, 0.263], [0.904, 0.292]]);
  shell(spine, fire, [[0, 0.012], [0.48, 0.183]]);
  shell(spine, dark, [[5.12, 0.747], [5.273, 1.133], [5.529, 1.052], [6.489, 0.923],
    [7.591, 0.627], [7.802, 0.636], [8.109, 0.45], [8.448, 0.273], [9.017, 0.018]], n(40, 18, 10));
  for (const [y, r] of [[3.205, 0.859], [3.334, 0.74], [5.113, 0.811], [5.271, 1.104],
    [5.647, 1.087], [6.421, 0.984], [7.367, 0.788], [7.798, 0.657], [8.105, 0.447]]) {
    ring(spine, gold, [0, y, 0], r, 0.051, horizontal, n(40, 18, 10));
    if (mid) ring(spine, y < 6 ? fire : brass, [0, y + 0.076, 0], r, 0.024, horizontal);
  }
  for (let i = 0; i < 8; i++) {
    const g = group(spine, origin, [0, i * pi / 4, 0]);
    const major = i % 2 === 0;
    const blade = [[0, 0.164, 0.049], [0.226, 2.781, 0.931], [0.347, 3.423, 1.174],
      [0, major ? 4.201 : 3.673, 1.139], [-0.347, 3.423, 1.174], [-0.226, 2.781, 0.931]];
    panel(g, major ? brass : iron, blade, 0.111, 0.106);
    rod(g, gold, [0, 0.077, 0.049], [0, 3.451, 1.287], 0.014, 0.068);
    rod(g, fire, [0, 0.112, 0.059], [0, 2.604, 0.991], 0.014, 0.031, 5);
    if (mid) {
      for (const s of sides) {
        const ridge = [[0, 0.379, 0.149], [s * 0.17, 2.363, 0.843], [s * 0.306, 3.41, 1.212]];
        thread(g, gold, ridge, 0.027);
        if (high) thread(g, brass, [[0, 2.673, 1.086], [s * 0.173, 3.189, 1.212],
          [s * 0.259, 3.42, 1.244], [0, 3.268, 1.295]], 0.028);
      }
      for (const y of [2.362, 3.134]) {
        const seal = group(g, [0, y, 0.094 + y * 0.371], [-0.319, 0, 0]);
        ring(seal, light, origin, 0.121, 0.026);
        orb(seal, fire, origin, 0.098, 0.098, 0.052);
      }
    }
    if (major) {
      const path = [[0, 3.158, 1.105], [0, 4.132, 1.429], [0, 5.422, 1.252], [0, 6.497, 0.976]];
      thread(g, iron, path, 0.119);
      if (mid) for (const s of sides) thread(g, gold, path.map(([, y, z]) => [0.101 * s, y, z + 0.036]), 0.029);
      rod(g, brass, [0, 4.843, 1.329], [0, 4.843, 2.261], 0.107, 0.061);
      stud(g, light, [0, 4.843, 2.261], 0.113);
    }
    panel(g, major ? iron : brass, [[0, 5.368, 1.284], [0.239, 5.612, 1.131],
      [0.164, 7.736, 0.757], [0, 8.244, 0.421], [-0.164, 7.736, 0.757], [-0.239, 5.612, 1.131]],
    0.143, 0.118);
    rod(g, light, [0, 5.469, 1.338], [0, 7.84, 0.779], 0.078, 0.041);
    if (mid) {
      rod(g, iron, [0, 5.713, 1.389], [0, 7.19, 1.031], 0.103, 0.131);
      rod(g, fire, [0, 5.811, 1.476], [0, 7.123, 1.141], 0.031);
      leaf(g, gold, [0, 7.141, 1.046], 0.902, 0.109, 0, -0.269);
      if (high) for (let j = 0; j < 8; j++) stud(g, gold, [0, 5.833 + j * 0.172, 1.477 - j * 0.041], 0.049);
    }
  }
  for (let i = 0; i < 8; i++) {
    const g = group(spine, origin, [0, pi * i / 4, 0]);
    const prong = i % 2 === 0;
    const radius = prong ? 1.36 : 1.085;
    const y = prong ? 7.911 : 7.348;
    rod(g, brass, [0, 5.447, 1.049], [0, 6.412, radius], 0.128, 0.079);
    rod(g, gold, [0, 6.173, radius], [0, y, radius], 0.063, 0.017);
    if (mid) {
      leaf(g, light, [0, y - 0.457, radius], 0.713, 0.093);
      stud(g, fire, [0, y - 0.213, radius + 0.048], 0.077);
      for (let j = 0; j < 4; j++) {
        const level = 6.213 + j * 0.145;
        rod(g, j % 2 ? iron : brass, [0, level, radius], [0, level + 0.079, radius], 0.081, 0.093);
      }
      thread(g, gold, [[0, 6.666, radius], [0, 6.867, radius - 0.11], [0, 6.993, 0.783]], 0.023);
    }
  }
  if (high) crown(spine, f, fire, core);
  const atom = joint(spine, [0, 4.228, 0]);
  const furnace = orb(atom, mat(0xffebd1,.02,.173,0xff781a,3.88), origin,
    .847,.847,.847, n(81,27,12));
  const { position } = furnace.geometry.attributes;
  const plasma = [];
  for (let j = 0; j < position.count; j++) {
    const x = position.getX(j), y = position.getY(j), z = position.getZ(j);
    // Vary emission continuously across the longitudinal seam. Broad
    // hot convection cells carry twisting strands of hotter matter.
    const knot = .5 + .5 * sin(13*x + 2*sin(9*y + 3*cos(z*7)) + 1.247*cos(11*z));
    const eddy = .5 + .5 * cos(14*z - 6*x + 4*sin(y*10) + sin(knot*9));
    const heat = .54*knot + .46*eddy;
    plasma.push(.201 + .937*heat, .004 + .871*heat**3, .001 + .219*heat**5);
  }
  furnace.geometry.setAttribute('color', new T.Float32BufferAttribute(plasma, 3));
  furnace.material.vertexColors = true;
  for (let i = 0; i < n(13, 7, 3); i++) {
    const arc = group(atom, origin, [i * 0.983, i * 1.848, 0]);
    const line = f.range(n(49, 23, 12), (j, t) => {
      const r = 0.874 + 0.056 * sin(23 * t + 3.42 * i) + 0.051 * cos(46 * t + 1.733 * j);
      return [r * sin(t * tau), r * cos(t * tau), 0.174 * cos(5 * tau * t)];
    });
    thread(arc, i % 3 ? core : energy, line, .011 + .007 * (i % 3), line.length);
  }
  // All three tracks share a gimbal. The radial struts slide around
  // their races while the entire cage banks around the burning core.
  const cage = joint(root, [0, 4.843, 0]);
  const outer = wheel(cage, f, [0, .238, 0], 3.689, 0.329, n(120, 66, 24), pi / 2, false);
  const lower = wheel(cage, f, [0, -.92, 0], 2.868, 0.241, n(84, 48, 18), pi / 2, false);
  const upper = wheel(cage, f, origin, 2.263, 0.127, n(72, 36, 12), pi / 2, false);
  for (let i = 0; i < 12; i++) {
    const g = group(upper, origin, [0, 0, i * tau / 12]);
    rod(g, gold, [0, 2.249, 0], [0, 3.625, -0.235], 0.067, 0.031);
    if (mid) {
      stud(g, light, [0, 2.736, -0.081], 0.104);
      rod(g, brass, [0, 2.721, -0.087], [0, 2.853, 0.922], 0.026, 0.051);
      if (high) {
        thread(g, brass, [[0,2.31,-.022],[.197,2.449,.194],[.379,2.592,.524],
          [.372,2.731,.827],[.089,2.843,.931]], .035, 13);
        thread(g, gold, [[0,2.863,.915], [.053,3.049,.573],
          [.121,3.537,.014], [.469,3.611,-.207]], .034, 13);
        for (const y of [2.624, 2.832, 3.281, 3.495]) {
          const z = -.165*(y-2.249);
          rod(g, gold, [0,y,z], [0,y+.104,z-.016], .078, .071, 6);
          stud(g, fire, [0,y+.041,z+.067], .032);
        }
      }
    }
  }
  for (const s of sides) ring(spine, gold, [0, 4.189, 0], 1.436, 0.033, [pi / 2 + s * 0.301, 0, 0]);
  root.userData.animate = (t, move = 0, power = 0) => {
    spine.rotation.y = t * 0.287;
    const spin = 4*t*t/(4+Math.abs(t));
    atom.rotation.set(t * .871, -t * .62 - .16 * spin, t * .761);
    atom.scale.setScalar(1 + .049 * sin(t * 10.8) + .074*move + power * .114);
    cage.rotation.set(.061*sin(1.31*t), 0, .083*cos(1.69*t));
    cage.position.y = 4.843 + .036 * sin(3.13*t);
    outer.rotation.z = t * .442 + .052 * spin;
    lower.rotation.z = -t * .685 - .052 * spin;
    upper.rotation.z = t * 0.238;
  };
  return root;
}

export function build(id, detail = 2) {
  const root = id === 'P17' ? vishvarupa(detail) : brahmastra(detail);
  root.name = id;
  root.userData.animate(0);
  return root;
}
