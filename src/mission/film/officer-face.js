import { rate } from './reels.js';
import { brass, hands, ink, iron, parts, smooth, steel } from './workshop.js';

// The R-325 export includes the facial skeleton but binds the shell to the
// skull. These are entire disconnected plates, including their UV seams.
// Both brows share two index ranges, split at the sagittal plane.
function bindFace(skin, privateIndices) {
  const head = skin.getObjectByName('CC_Base_Head_039');
  const joint = name => {
    const bone = skin.getObjectByName('CC_Base_' + name);
    // Unused joints shipped with identity inverse binds. Compute each in
    // skull space so the first frame can be any pose, scale or camera cut.
    const inverse = bone.matrix.clone().identity();
    for (let node = bone; node !== head; node = node.parent) {
      node.updateMatrix();
      inverse.premultiply(node.matrix);
    }
    return { bone, rest: bone.quaternion.clone(), inverse: inverse.invert() };
  };
  const chin = joint('JawRoot_041'), muzzle = joint('UpperJaw_048');
  const eyes = [joint('R_Eye_046'), joint('L_Eye_047')];
  const bind = (name, islands) => {
    const mesh = skin.getObjectByName(name);
    const index = privateIndices(mesh);
    const { position } = mesh.geometry.attributes;
    const { bones, boneInverses } = mesh.skeleton;
    const base = boneInverses[bones.indexOf(head)];
    for (const { bone, inverse } of [chin, muzzle, ...eyes])
      boneInverses[bones.indexOf(bone)].multiplyMatrices(inverse, base);
    for (const [start, end, part] of islands) {
      for (let i = start; i <= end; i++) {
        const plate = part ?? eyes[Number(position.getX(i) > 0)];
        index.setX(i, bones.indexOf(plate.bone));
      }
    }
  };
  bind('Object_7', [[0, 81, chin], [1236, 1416, chin]]);
  bind('Object_9', [[0, 21], [1800, 1985], [10172, 10211, chin]]);
  bind('Object_11', [[149, 200, muzzle], [1708, 1793, muzzle]]);
  return { chin, muzzle, eyes };
}

// Set the blades under the existing swept brow. Follow the curvature of
// each socket so the iris can travel around it in a three-quarter view.
function orbital(stage, crown, side, role) {
  const edge = role === 'ana' ? 0x98c3d5 : role === 'voss' ? 0x97635b : 0x54312a;
  const socket = x => [side * x, .065 + .4 * (x - .051), .136 - (x - .051) * (1.13 + 13 * (x - .051))];
  const lids = hands.map(sign => {
    const lid = parts(stage);
    const seam = [.029, .038, .048, .056, .064, .072, .077].map(x => {
      const [px, y, z] = socket(x);
      // Roll the blade ends under the cheek casting. A straight edge
      // would leave the shutter floating clear of the helmet in profile.
      const tail = Math.abs((x - .053) / .024) ** 4;
      return [px, y - sign*.003*tail, z - .017*tail];
    });
    const rim = (paint, height, depth, width) => lid.hose(paint,
      seam.map(([x,y,z]) => [x, y + sign * height, z + depth]), width);
    rim(ink, .0049, -.002, .0056);
    rim(sign > 0 ? edge : iron, .0033, .0028, .0025);
    rim(steel, .0034, .0042, .00073);
    rim(ink, .0003, .0037, .0013);
    const mesh = lid.build(crown);
    mesh.name = (sign > 0 ? 'Upper' : 'Lower') + ' shutter ' + side;
    return mesh;
  });
  const pupil = parts(stage);
  const light = role === 'ana' ? -0x2beaff : role === 'voss' ? -0xff9d38 : -0xff3416;
  pupil.rim(iron, 0, 0, -.0002, .006, .0017, null, Math.PI * 2, 24);
  pupil.rim(light, 0, 0, .0009, .0052, .0013, null, Math.PI * 2, 24);
  pupil.dome(ink, 0, 0, 0, .0042, .0045, .0017);
  pupil.dome(-0xffe4b7, -.0018, .0017, .0018, .0016, .0016, .0006);
  const iris = pupil.build(crown);
  iris.name = 'Iris ' + side;
  return (aim, elevation, shut, lift, tension, slope, pupilSize) => {
    const x = .052 + side * .0092 * aim;
    const [px, y, z] = socket(x);
    iris.position.set(px, y - elevation * .003, z);
    iris.rotation.y = side * (.78 + 11 * (x - .052));
    // Lower lid rises on effort. The upper lid crosses more of the
    // aperture on a blink, leaving a seam below the centre of the lens.
    const gap = 1 - shut;
    lids[0].position.y = -.002 - (.0065 - .0036 * tension) * gap;
    lids[1].position.y = -.002 + (.011 + .007 * lift) * gap;
    // Pivot at the socket centre so the inner ends knit under load,
    // rise on grief and return to one seam on full closure.
    const tilt = side * slope * .23 * gap;
    const sin = Math.sin(tilt), inset = 1 - Math.cos(tilt);
    lids[1].rotation.z = tilt;
    lids[1].position.x = .065*sin + side*.052*inset;
    lids[1].position.y += .065*inset - side*.052*sin;
    iris.scale.set(pupilSize, pupilSize, 1);
    iris.visible = shut < .94;
  };
}

// A recessed, ribbed diaphragm behind the moving chin. The outer two
// vanes close towards one another independently of mandibular travel.
function resonator(stage, crown, role) {
  const serein = role === 'voss';
  const b = parts(stage);
  b.dome(0x070912, 0, -.023, .112, .053, .035, .031);
  // The light is recessed behind the ribs. Opening the shutters exposes
  // the coppered cavity in a dark reverse angle without a second lamp.
  for (const y of [-.038, -.03, -.022]) {
    b.hose(role === 'ana' ? -0x0f5165 : serein ? -0x762b0d : -0x6f1607,
      [[-.023,y,.139], [-.013,y,.142], [0,y,.144], [.013,y,.142], [.023,y,.139]], .0013);
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * .0057;
    const z = .146 - 6.1*x*x;
    b.rod(i % 2 ? iron : ink, [x, -.047, z], [x, -.009, z], .0017, .002);
  }
  b.build(crown).name = 'Resonator';
  const leaves = hands.map(side => {
    const vane = parts(stage);
    vane.loft(iron, [
      [-.018,.001,.001,0, -.005*side], [-.012,.009,.004,0, -.003*side],
      [.002,.012,.006], [.012,.008,.004], [.017,.001,.001,0,.002*side],
    ]);
    vane.hose(role === 'ana' ? 0xbed5db : serein ? 0xad6a4e : brass,
      [[-.007*side,-.014,0],[-.01*side,-.007,.002],[-.01*side,.004,.003],[-.006*side,.014,0]],.0011);
    vane.rim(iron, 0, 0, .005, .0062, .0016);
    vane.rim(steel, 0, 0, .006, .0048, .0009);
    vane.dome(ink, 0, 0, .006, .004, .004, .001);
    vane.block(iron, 0, 0, .007, .006, .0016, .001);
    const mesh = vane.build(crown);
    mesh.name = 'Vane ' + side;
    return mesh;
  });
  return (open, round, frication, pinch, twist) => {
    for (let i = 0; i < 2; i++) {
      const side = hands[i], drag = side * twist;
      const spread = .028 + .004*open - .013*round + .005*frication - .003*pinch;
      leaves[i].position.set(side*spread, -.019 - .009*open + .005*(frication + drag), .149 - 8*spread*spread);
      leaves[i].rotation.set(.07*open - .22*frication, side*(.47 - .16*pinch),
        side*(.39*open - .17*round - .32*frication + .16*drag));
    }
  };
}

// Values are independent of speech. In particular Vale listens to Choir
// through the whole first shot, then commits to the order on the last look.
// [start, travel, brow lift, left/right bias, tension, eye dart,
//  optional down, outer tilt, clench, iris scale]
const beats = {
  'b-order': [
    [0, 0, -.16, .08, .42, -.18],
    [.43, .21, .85, .43, 0, .42],
    [1.31, .42, .28, .14, .12, -.16],
    [2.42, .33, -.48, -.31, .64, -.49],
    [3.12, .23, .31, .11, .29, .38],
    [3.57, .44, -.58, 0, .8, 0],
  ],
  'b-verify': [
    [0, 0, .74, -.22, .12, 0],
    [.16, .26, -.43, .17, .75, -.27],
    [1.18, .24, .95, .28, 0, .5],
    [1.77, .35, -.21, .36, .31, -.19],
    [2.36, .18, -.64, -.21, .77, -.43],
    [3.18, .22, .78, .37, .05, .38],
    [3.78, .44, .22, .15, .47, 0],
  ],
  'b-serein': [
    [0, 0, .22, .23, .51, .32],
    [.36, .14, -.61, 0, 1, -.23],
    [.6, .26, .77, -.28, .06, 0],
    [1.34, .43, -.27, .16, .52, .19],
    [2.14, .19, .97, .19, 0, .53],
    [2.61, .23, -.78, -.16, 1, -.46],
    [3.01, .21, .32, -.23, .29, -.19],
    [3.51, .25, -.39, 0, .73, 0],
    [3.85, .33, .64, -.18, .15, -.42],
  ],
  'b-decide': [
    [0, 0, -.34, .15, .72, -.26],
    [.81, .26, -.64, .1, .81, .28],
    [1.33, .29, .61, -.34, .07, -.38],
    [1.86, .16, .88, -.21, .04, -.28],
    [2.26, .42, .36, -.17, .42, -.32],
    [2.97, .14, -.53, .17, .92, -.67],
    [3.27, .23, .88, -.3, 0, -.36],
    [3.64, .33, -.11, 0, .46, .28],
  ],
  // Voss counts the wrecks, loses the thread at 'times', then turns
  // the question on herself. Only one eye finds the listener at first.
  'u7-grave': [
    [0, 0, -.42, .19, .64, -.68],
    [.28, .33, .5, -.28, .24, -.54],
    [.97, .24, .78, -.13, .04, .28],
    [1.56, .21, -.26, .27, .61, .05],
    [1.95, .25, .65, .32, .19, .7],
    [2.44, .24, .92, -.13, 0, .26],
    [3.07, .65, -.17, -.12, .38, .12],
  ],
  'u7-order': [
    [0, 0, -.41, -.04, .73, -.44],
    [.36, .34, .28, -.22, .29, .27],
    [1.27, .33, .52, .13, .2, .11],
    [1.89, .19, -.61, -.19, .92, -.31],
    [2.71, .3, -.23, .22, .71, .55],
    [3.32, .44, -.12, .08, .42, .28],
  ],
  // The hearing holds on Vale. She looks for an answer, drops her gaze
  // before confessing, then looks back to Voss on “stop”.
  't12-carthis': [
    [0, 0, .38, -.19, .12, -.36, -.32, -.17, -.08, 1.13],
    [.07, .18, -.43, .11, .71, .64, .86, -.79, .63, 1.07],
    [.46, .25, .12, .28, .62, .26, -.32, .36, .28, .95],
    [1.37, .38, -.26, -.22, .74, -.69, .86, -.64, .73, 1.13],
    [2.48, .37, .18, .16, .26, .12, .53, -.85, .61, 1.14],
    [3.09, .16, -.53, .31, .91, .06, .62, -.91, .86, .94],
    [3.38, .31, -.19, .14, .59, -.13, .34, -.8, .51, 1.11],
    [3.78, .41, .57, -.31, .19, -.48, -.31, -.74, -.16, 1.05],
    [4.39, .49, -.23, .08, .56, 0, .15, -.32, .42, 1.03],
  ],
  // The execution list pulls Voss's focus to her own name.
  't13-name': [
    [0, 0, -.23, .08, .56, 0, .4, .27, .49, 1],
    [.78, .44, -.41, -.29, .69, .41, .79, .72, .76, .93],
    [1.83, .27, .22, .09, .42, -.24, .55, -.33, .23, 1.09],
    [2.52, .44, .66, -.3, .09, -.58, -.41, -.81, -.57, .95],
    [3.81, .36, .11, -.12, .32, -.19, -.16, .31, .57, 1.04],
  ],
  'r15-memory': [
    [0, 0, -.18, .26, .34, -.28, .52, .16, .18, .95],
    [.59, .32, .67, .32, .02, .36, -.26, -.33, -.52, 1.14],
    [1.72, .45, .24, .11, .25, .19, -.13, -.51, -.31, 1.19],
    [2.63, .47, -.32, -.18, .56, -.36, .71, -.91, .65, 1.09],
    [3.94, .51, .47, .17, .11, .2, -.34, -.56, -.42, 1.21],
  ],
};

const blinks = { 'u7-grave': 1.49, 'u7-order': 1.79, 'b-order': 2.58, 'b-decide': 1.47, 'b-verify': 2.49, 'b-serein': 1.66,
  't12-carthis': 1.53, 't13-name': 2.45, 'r15-memory': 2.83 };

// Shared mechanics, distinct performances. A look takes two frames. The
// brow follows, then the heavier vanes, long after the lens has settled.
// [travel in frames, brow lift, lower lid, outer tilt, clench, iris scale]
const search = [6, -.13, .49, .26, .28, .98];
const doubt = [7, .35, .51, -.32, .42, 1.03];
const alarm = [4, .98, .03, -.46, -.57, .87];
const recoil = [3, -.69, 1, .68, .94, .89];
const press = [5, -.43, .85, .84, .81, .95];
const resolve = [8, -.11, .57, .46, .29, 1.07];
const appeal = [8, .59, .33, -.86, -.13, 1.09];
const hurt = [9, -.13, .6, -.92, .63, 1.16];
const sink = [11, -.59, .28, -.67, .38, 1.07];
const listen = [6, .38, .12, -.17, -.08, 1.13];
const soften = [13, .18, .41, -.54, -.45, 1.21];

// Local picture frames, including the lead and the hold after each line.
// [blink frame (negative = lingering), [frame, pose, eye x, down, brow bias]...]
// A zero blink lets a short, unbroken stare play all the way through.
function cut(blink, ...keys) {
  return {
    blink: Math.abs(blink) / rate, long: blink < 0,
    keys: keys.map(([frame, [travel, up, effort, tilt, clench, size], x, y = 0, side = 0]) =>
      [frame / rate, frame ? travel / rate : 0, up, side, effort, x, y, tilt, clench, size]),
  };
}

const performances = {
  voss: {
    'f2-voss': cut(63, [0, search, -.62, .6, -.2], [13, alarm, .41, -.3, .24], [39, press, .09],
      [60, hurt, -.57, .64], [79, appeal, .34, -.2, -.32], [106, resolve, .13]),
    'f3-voss': cut(42, [0, recoil, .38], [8, alarm, -.66, -.1], [31, press, -.2, .28, .32],
      [43, hurt, .62, .39], [69, doubt, -.47, .1, -.37], [92, sink, -.21, .43]),
    'f3-promise': cut(56, [0, press, .24], [18, resolve, -.73, -.28], [44, search, -.21, .61],
      [57, listen, .42, -.31, .18], [82, resolve, .15]),
    'f4-blood': cut(49, [0, search, -.84, .42], [19, resolve, -.19], [46, doubt, .53, -.08, .36],
      [70, appeal, -.42, .13, .15], [92, soften, -.57, .4]),
    // Follow the last carrier, close down at “father”, let his name lift her.
    'f4-oren': cut(-54, [0, soften, -.57, .4], [12, search, -.83, .7, -.19], [29, hurt, -.26, .46, .38],
      [49, sink, -.63, .83], [65, appeal, .54, -.42, -.29], [85, soften, .13, -.26]),
    'd5-warrant': cut(47, [0, search, .57, .45], [19, press, -.46, 0, -.19], [39, resolve, -.19],
      [50, doubt, .43, -.1, .39], [72, press, -.27, -.23, .2], [84, listen, -.14]),
    'd6-pair': cut(34, [0, press, .51], [10, resolve, -.31], [30, search, -.72, .57],
      [45, doubt, .59, -.32, .48], [70, appeal, .04, -.21, -.12]),
    'u10-share': cut(37, [0, search, -.56, .52], [12, listen, .33, -.28, .26], [34, soften, -.39, .28],
      [58, hurt, -.64, .35, -.27], [78, resolve, .34]),
    'u10-choice': cut(51, [0, alarm, .5], [14, press, -.58], [38, resolve, -.09],
      [49, search, .67, .54, -.18], [69, press, -.28, -.15, .24]),
    'u11-voss': cut(59, [0, search, -.69, .45], [14, doubt, .62, .41, .34], [32, alarm, -.22, -.36],
      [53, recoil, -.6, .67], [68, doubt, .31, 0, -.47], [91, press, .2]),
    't12-witness': cut(23, [0, search, -.48, .74], [7, resolve, .59, 0, .21],
      [30, doubt, .09, -.23, -.26], [36, search, -1.37, .95, .23], [52, press, -.94, .45],
      [60, resolve, .35, -.49, -.16], [82, listen, .15, 0, .33]),
    't12-here': cut(38, [0, alarm, .52, -.29], [14, press, -.2], [33, doubt, -.66, .61, .22],
      [55, resolve, .27], [72, appeal, -.17, -.14, -.37], [94, search, .21]),
    't13-answer': cut(46, [0, resolve, -.37], [16, press, .58], [40, search, .71, .46],
      [51, alarm, -.49, -.33, .23], [77, recoil, -.15]),
    // She recognises her own voice, then the order it was used to give.
    't14-voice': cut(-36, [0, search, -.68, .59], [11, alarm, .46, -.34, .18],
      [27, hurt, -.56, .37, -.29], [44, sink, -.32, .76], [59, appeal, .55, -.24], [77, press, .11],
      [93, hurt, .01, .19, .2]),
    'r15-breath': cut(72, [0, listen, -.28], [15, doubt, .51, -.14, .47], [37, soften, .21],
      [55, listen, -.33, 0, -.25], [73, search, -.65, .46], [89, press, .31], [108, resolve, .11]),
    'r16-key': cut(45, [0, hurt, -.38, .62], [13, listen, .19], [35, soften, -.31, .21],
      [52, search, -.81, .48, .28], [77, press, .48, -.28], [103, resolve, .13]),
    'r17-lie': cut(-76, [0, search, -.77, .38], [16, alarm, .68, -.36], [31, doubt, .14, -.07, .33],
      [53, hurt, -.38, .39, -.27], [72, sink, -.66, .67], [91, recoil, .38], [100, resolve, .09, -.17]),
    'r18e-price': cut(31, [0, resolve, .51], [11, press, -.42, -.21], [30, search, .11, .54],
      [39, doubt, .34, -.27, -.34], [61, press, -.08], [84, hurt, .14, .24, -.29]),
    'g19c': cut(24, [0, search, -.44, .73], [9, alarm, .57, .47], [27, doubt, -.68, -.25, .45],
      [46, listen, -.37]),
    'g22e': cut(0, [0, hurt, -.64, .37], [9, appeal, .39, -.16, -.23], [25, doubt, -.36, -.21, .42],
      [39, listen, -.15]),
    h23a: cut(72, [0, search, .6], [21, press, -.52], [61, doubt, -.09, .61, .23], [80, resolve, .54]),
    h23b: cut(39, [0, resolve, .54], [23, listen, -.56, 0, -.21], [46, press, -.23], [65, resolve, -.17]),
    h23c: cut(30, [0, resolve, -.17], [13, press, .39], [35, search, -.54, .72], [57, alarm, .27],
      [77, press, -.33]),
    h23f: cut(52, [0, press, -.56], [12, resolve, .14], [31, soften, .42], [50, search, -.62, .31],
      [62, appeal, .45, -.37, .31], [83, listen, .08]),
    h24a: cut(47, [0, search, .39, .57], [27, listen, -.63], [53, soften, -.33, .36], [87, resolve, .14]),
    h24b: cut(-65, [0, resolve, .14], [12, press, -.61], [37, listen, .47, -.1, .31],
      [52, hurt, -.39, .5, -.33], [71, appeal, .18, -.37], [86, soften, -.27, -.2]),
    h24f: cut(56, [0, search, -.61, .39], [12, resolve, .37], [34, press, .08],
      [55, listen, -.56, -.21, -.27], [74, appeal, .49, -.2, .22], [92, resolve, .13]),
  },
  vale: {
    'f2-decision': cut(37, [0, search, -.53, .48], [10, press, .43], [34, doubt, -.24, .34, .29],
      [49, resolve, .5], [79, press, -.41], [95, resolve, -.17]),
    'f3-valves': cut(62, [0, search, -.81, .58], [21, doubt, .49, .64, -.26], [42, hurt, .1, .46],
      [60, listen, -.34, -.26], [84, resolve, .18], [109, search, -.51, .57]),
    'f4-promise': cut(43, [0, hurt, -.33, .43], [14, appeal, .44, -.28, .23], [39, soften, -.5, .37],
      [59, resolve, .32], [78, press, -.36, -.13], [95, resolve, -.11]),
    'd5-admit': cut(-50, [0, search, -.59, .47], [11, doubt, .24, -.2, .27], [29, hurt, .51, .49, -.25],
      [45, sink, -.62, .83], [63, appeal, -.47, -.34], [79, resolve, -.12]),
    'd5-name': cut(36, [0, hurt, .25], [11, listen, -.62, -.26], [26, search, .52, .66, .22],
      [39, sink, .22, .77], [58, resolve, -.49], [78, soften, -.22, -.13]),
    'd6-answer': cut(41, [0, doubt, -.54, .45, -.37], [15, search, .72, .39], [38, listen, -.47, -.34],
      [60, appeal, .31, -.22, .19], [77, resolve, .07]),
    'd6e-record': cut(51, [0, sink, -.72, .62], [20, resolve, .37], [44, search, -.57, .36],
      [55, alarm, .43, -.37, -.14], [72, soften, .07]),
    'u8-ways': cut(38, [0, search, -.79, .53], [19, press, -.41], [36, doubt, .57, -.21, -.42],
      [62, appeal, .17, -.13], [80, listen, -.22]),
    'u8-order': cut(41, [0, search, .46], [9, press, -.69], [29, resolve, -.15],
      [42, search, -.53, .45, .17], [61, press, .54, -.08], [86, resolve, .12]),
    warning: cut(55, [0, recoil, .61, .71], [9, search, -.3, .54], [23, alarm, -.67, -.19],
      [40, press, -.31], [54, sink, .39, .57], [72, hurt, -.42, -.17, -.27], [93, resolve, -.18]),
    // One last look at the dead link before she answers Sen.
    link: cut(24, [0, search, -.68, .71, -.17], [5, alarm, .36, -.18],
      [13, recoil, -.27, .37], [22, hurt, -.51, .59, .28], [35, appeal, .42, -.31, -.19],
      [49, resolve, .16, -.09]),
    order: cut(33, [0, hurt, -.53, .39], [13, press, .12], [31, sink, -.46, .59],
      [43, resolve, .62, -.25], [67, press, -.43], [95, resolve, .09]),
    // “I know, Ivo.” He never sees the moment she braces for impact.
    brace: cut(-39, [0, resolve, -.31], [8, soften, .13, -.16], [21, hurt, -.23, .43, -.21],
      [34, sink, -.53, .73], [45, recoil, .18], [53, press, .03]),
    'u11-carth': cut(47, [0, search, -.76, .53], [19, alarm, .33, -.24, .14], [42, hurt, -.41, .47, -.31],
      [62, doubt, .49, -.23, .33], [81, sink, .18, .37]),
    'u11-name': cut(49, [0, search, -.76, .41], [16, doubt, .58, .57, .27], [32, alarm, .09, -.14],
      [45, recoil, -.37, .53], [64, press, .29], [81, resolve, .07]),
    // Her eyes meet the examiner's before the body follows. They drop
    // before she decides to admit what she saw, at the end of the question.
    't12-witness': cut(-76, [0, press, .38, .53], [17, alarm, -.82, -.34, -.25], [34, resolve, -.07],
      [49, alarm, .77, -.52, .23], [61, hurt, .89, .84, .31], [72, sink, .61, .82],
      [91, doubt, -.73, -.74, -.26], [101, listen, -.36, -.32, -.19]),
    't12-choice': cut(-57, [0, doubt, -.23, .15, .26], [12, resolve, .41], [33, hurt, -.47, .56, -.33],
      [50, sink, -.16, .89], [66, appeal, .56, -.14, .2], [89, hurt, .12, .22]),
    't12-hold': cut(23, [0, alarm, .74, -.37], [17, recoil, -.47, .15], [27, press, -.36],
      [54, resolve, .17], [74, press, .43, -.11, -.27], [93, resolve, -.24]),
    't12-verdict': cut(61, [0, sink, .49, .61], [8, hurt, -.47, .12, .28], [32, resolve, .38, -.12],
      [56, search, -.62, .43], [74, soften, -.17]),
    't12-crew': cut(-67, [0, search, -.43, .56], [15, listen, -.64, -.23], [39, hurt, .24, .14, -.21],
      [59, sink, .64, .7], [80, soften, -.41, -.16]),
    't13-standdown': cut(44, [0, search, .58, .49], [20, doubt, -.31, 0, .36], [38, press, -.69, .19],
      [56, appeal, .36, -.28, -.28], [82, listen, .07]),
    't13-no-fire': cut(46, [0, search, -.38], [16, press, .49], [37, resolve, .21],
      [48, doubt, -.54, .36, -.31], [70, press, .23, -.14], [99, resolve, -.16]),
    't14-recorder': cut(62, [0, search, .71, .36], [16, alarm, -.69], [40, press, .42],
      [58, search, -.33, .53], [78, resolve, .39, -.21, .24]),
    't14-pause': cut(51, [0, listen, .29], [14, doubt, -.52, 0, .41], [35, search, -.73, .37],
      [55, listen, .43, -.26], [71, press, .1], [91, listen, -.21]),
    'r15-order': cut(42, [0, press, .43], [19, search, -.62, .57], [46, resolve, .32],
      [64, appeal, -.24, -.24, -.21], [82, soften, -.11]),
    'r17-order': cut(64, [0, search, .54, .41], [23, listen, -.41, -.2], [48, doubt, -.64, .3, -.24],
      [65, sink, .23, .77], [79, press, .51], [96, resolve, .03]),
    // Continuous eyeline through the reverse. Stay on the projection
    // until Sen looks up. Follow him, then turn back to the child.
    'r18-mina': cut(-65, [0, search, .16, .74], [20, doubt, -.23, .61, .39], [41, alarm, -.61, .27],
      [59, hurt, .32, .79], [81, alarm, -.81, -.42], [107, hurt, -.52, -.09, -.21]),
    'r18-order': cut(45, [0, hurt, -.52, -.09, -.21], [7, doubt, -.27, -.26, .41],
      [24, appeal, -.13, -.12], [40, search, .72, .82], [61, hurt, .14, .59, .17], [90, sink, .29, .74]),
    'r18-order2': cut(52, [0, resolve, -.42], [24, listen, .51, -.24], [48, search, .72, .53],
      [61, hurt, -.56, .42], [87, press, .31], [103, resolve, -.07]),
    g19f: cut(38, [0, search, -.68, .46], [12, alarm, .57, -.24], [34, hurt, .13, .34],
      [53, press, -.42, 0, .18]),
    g20e: cut(26, [0, search, .49, .27], [12, doubt, -.51, 0, .33], [31, appeal, .47, -.17, -.21],
      [53, listen, .12]),
    g21a: cut(19, [0, resolve, -.42], [17, search, .39, .43], [32, press, -.28], [43, alarm, .78, -.37],
      [55, listen, .42]),
    g21f: cut(41, [0, alarm, .51, -.27], [17, doubt, -.65, .37, .26], [35, hurt, -.26, .61],
      [51, soften, .51, -.31], [65, hurt, .21, -.1, -.18]),
    g21g: cut(-35, [0, hurt, .21, -.1, -.18], [13, resolve, -.38], [25, hurt, .36, .49, .25],
      [37, sink, -.59, .74], [51, appeal, -.24, -.13]),
    h23d: cut(38, [0, alarm, .56], [12, press, -.48], [33, search, -.72, .47], [55, resolve, .42],
      [86, listen, -.28]),
    h23f: cut(29, [0, search, .39, .42], [20, listen, -.56], [44, soften, -.38, -.15],
      [71, resolve, -.21]),
    h23g: cut(58, [0, resolve, -.21], [22, soften, -.53], [52, search, .46, .47], [69, press, -.38]),
    h24d: cut(46, [0, search, -.58, .39], [13, alarm, .51, -.31], [32, doubt, -.19, 0, .44],
      [49, sink, -.51, .58], [64, appeal, .29, -.23, -.17], [85, listen, -.13]),
    h24g: cut(49, [0, resolve, .37], [20, listen, -.43, -.1], [51, doubt, .38, .28, -.25],
      [68, soften, -.31]),
    h24l: cut(-73, [0, search, -.61, .48], [17, press, .57], [37, search, .2, .33],
      [52, hurt, -.47, .29, .22], [69, sink, -.63, .73], [88, listen, .41, -.36]),
    h24m: cut(42, [0, listen, .41, -.36], [13, search, -.69, .32], [26, listen, -.28, .19, -.19],
      [45, soften, .48, .22], [64, appeal, .13, -.41], [75, soften, -.21, -.21]),
    h24o: cut(78, [0, alarm, -.47, -.32], [17, listen, .61, -.24], [46, soften, .27], [84, resolve, .12]),
  },
  ana: {
    // Three Knocks. Watch Ivo, find the glass before the fingers arrive,
    // hold on his answer. Her second signal comes from relief.
    m9c: cut(-29, [0, sink, -.31, .52], [12, alarm, -.59, -.27], [25, hurt, -.37, .21, .23],
      [40, search, .79, .75], [53, press, .41, .57], [69, appeal, -.54, -.15, -.22], [90, listen, -.26]),
    plea: cut(0, [0, listen, -.26], [4, appeal, -.54, -.21, -.32], [16, press, .63, .36],
      [24, hurt, -.41, -.07, .22]),
    cells: cut(54, [0, appeal, -.41, -.07, .22], [12, search, .68, .48], [29, press, .36, .13],
      [55, listen, -.54, -.23], [86, soften, -.24], [115, sink, .19, .43]),
    reply: cut(-35, [0, sink, .39, .57], [16, hurt, -.39, .33, .21], [31, recoil, -.26, .41],
      [42, alarm, -.42, -.25], [57, search, .62, .73], [74, appeal, -.57, -.18], [89, soften, -.09]),
    'u10-shelters': cut(48, [0, search, .74, .57, .21], [13, alarm, -.64, -.34], [29, press, .43, .23],
      [46, search, .87, .6], [60, alarm, -.43, -.19, -.23], [76, appeal, -.16, -.24, .3],
      [96, resolve, .07]),
    'u11-route': cut(-39, [0, search, -.67, .48], [18, hurt, .27, .29, -.27], [34, sink, -.51, .73],
      [50, resolve, .62, -.29], [72, press, -.34, 0, .24], [84, listen, -.17]),
    h24a: cut(73, [0, search, -.62, .47], [14, resolve, .31], [32, listen, -.58],
      [59, listen, .71, -.14, -.24], [80, resolve, -.16]),
    h24d: cut(68, [0, search, .59, .43], [27, listen, -.69], [50, doubt, -.34, -.22, -.4],
      [64, search, .49, .73], [82, resolve, -.41]),
    h24e: cut(43, [0, resolve, -.41], [17, press, .41], [36, search, -.54, .51], [52, listen, .36, -.32],
      [74, appeal, -.19, -.09, .27]),
    h24n: cut(35, [0, alarm, .63, -.19], [17, listen, -.57], [36, doubt, .21, .3, .2],
      [53, soften, -.39, -.17]),
  },
};

function read(time, cue, action, stress, role) {
  const score = performances[role][cue];
  const keys = score?.keys ?? beats[cue];
  let lift = -action.pitch, bias = .93*action.cant, tension = .52*action.brace, dart = 0;
  let down = 0, slope = 0, pinch = 0, twist = 0, pupilSize = 1;
  if (keys) for (const [at, length, up, side, effort, look, vertical, tilt, clench, size] of keys) {
    if (time < at) break;
    const t = length ? smooth(at, at + length, time) : 1;
    const glance = length ? smooth(at, at + .085, time) : 1;
    lift += (up-lift)*t;
    bias += (side-bias)*t;
    tension += (effort-tension)*t;
    dart += (look-dart)*glance;
    if (vertical === undefined) continue;
    const follow = length ? smooth(at + .041, at + length + .112, time) : 1;
    down += (vertical-down)*glance;
    slope += (tilt-slope)*t;
    pinch += (clench-pinch)*follow;
    twist += (side * 1.38 + .23*look - twist)*follow;
    pupilSize += (size-pupilSize)*follow;
  }
  // A weary close takes the same time down but holds on the seam.
  // The body track still owns involuntary flinches on impacts.
  const at = score?.blink ?? blinks[cue];
  const dt = time - at;
  const blink = !at ? 0 : smooth(-.073, 0, dt) -
    (score?.long ? smooth(.112, .39, dt) : smooth(.016, .19, dt));
  const shut = Math.max(blink, action.shut);
  const clamp = x => Math.max(-1, Math.min(1, x));
  const aim = clamp(action.aim + dart), elevation = clamp(action.elevation + down);
  return { aim, elevation, shut, lift: lift + .24*stress - .28*shut, bias, slope, pinch, twist,
    pupilSize, tension: Math.min(1, tension + .23*stress) };
}

export function face(stage, skin, crown, mantle, optics, privateIndices, role) {
  const { chin, muzzle, eyes } = bindFace(skin, privateIndices);
  const hard = { skin: stage.enamel ?? stage.skin };
  const sockets = hands.map(side => orbital(hard, crown, side, role));
  const vent = resonator(hard, crown, role);
  return ({ time, cue, action }, open, stress, round, frication) => {
    const { aim, shut, lift, bias, tension, elevation, slope, pinch,
      twist, pupilSize } = read(time, cue, action, stress, role);
    optics.value = action.focus * (1 + .18*stress);
    optics.sight.value.set(aim, elevation, shut);
    for (let i = 0; i < 2; i++) {
      const height = lift + hands[i]*bias;
      const { bone, rest } = eyes[i];
      bone.quaternion.copy(rest);
      bone.rotateX(-.059*height + .038*tension);
      bone.rotateY(hands[i]*(.09*height - .056*tension));
      sockets[i](aim, elevation, shut, height, tension, slope, pupilSize);
    }
    // Local Z runs across the CC jaw. Pull up the upper plate separately,
    // keeping the lower one sealed for closed consonants under emphasis.
    chin.bone.quaternion.copy(chin.rest);
    chin.bone.rotateZ(open * (mantle ? .206 : .175));
    muzzle.bone.quaternion.copy(muzzle.rest);
    muzzle.bone.rotateZ(-.041*open - .021*round - .029*frication);
    vent(open, round, frication, pinch, twist);
    mantle?.(open, round, .53*tension + .47*stress, lift, bias, pinch, twist, frication, slope);
  };
}
