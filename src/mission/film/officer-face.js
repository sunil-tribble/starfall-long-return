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
function orbital(stage, crown, side, serein) {
  const edge = serein ? 0x97635b : 0x54312a;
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
  const amber = serein ? -0xff9d38 : -0xff3416;
  pupil.rim(iron, 0, 0, -.0002, .006, .0017, null, Math.PI * 2, 24);
  pupil.rim(amber, 0, 0, .0009, .0052, .0013, null, Math.PI * 2, 24);
  pupil.dome(ink, 0, 0, 0, .0042, .0045, .0017);
  pupil.dome(-0xffe4b7, -.0018, .0017, .0018, .0016, .0016, .0006);
  const iris = pupil.build(crown);
  iris.name = 'Iris ' + side;
  return (aim, elevation, shut, lift, tension) => {
    const x = .052 + side * .0092 * aim;
    const [px, y, z] = socket(x);
    iris.position.set(px, y - elevation * .003, z);
    iris.rotation.y = side * (.78 + 11 * (x - .052));
    // Lower lid rises on effort. The upper lid crosses more of the
    // aperture on a blink, leaving a seam below the centre of the lens.
    const gap = 1 - shut;
    lids[0].position.y = -.002 - (.0065 - .0036 * tension) * gap;
    lids[1].position.y = -.002 + (.011 + .007 * lift) * gap;
    iris.visible = shut < .94;
  };
}

// A recessed, ribbed diaphragm behind the moving chin. The outer two
// vanes close towards one another independently of mandibular travel.
function resonator(stage, crown, serein) {
  const b = parts(stage);
  b.dome(0x070912, 0, -.023, .112, .053, .035, .031);
  // The light is recessed behind the ribs. Opening the shutters exposes
  // the coppered cavity in a dark reverse angle without a second lamp.
  for (const y of [-.038, -.03, -.022]) {
    b.hose(serein ? -0x762b0d : -0x6f1607,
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
    vane.hose(serein ? 0xad6a4e : brass,
      [[-.007*side,-.014,0],[-.01*side,-.007,.002],[-.01*side,.004,.003],[-.006*side,.014,0]],.0011);
    vane.rim(iron, 0, 0, .005, .0062, .0016);
    vane.rim(steel, 0, 0, .006, .0048, .0009);
    vane.dome(ink, 0, 0, .006, .004, .004, .001);
    vane.block(iron, 0, 0, .007, .006, .0016, .001);
    const mesh = vane.build(crown);
    mesh.name = 'Vane ' + side;
    return mesh;
  });
  return (open, round) => {
    for (let i = 0; i < 2; i++) {
      const spread = .028 + .004*open - .013*round;
      leaves[i].position.set(hands[i]*spread, -.019 - .009*open, .149 - 8*spread*spread);
      leaves[i].rotation.set(.07*open, hands[i]*.47, hands[i]*(.39*open-.17*round));
    }
  };
}

// Values are independent of speech. In particular Vale listens to Choir
// through the whole first shot, then commits to the order on the last look.
// [start, travel, brow lift, left/right bias, tension, eye dart]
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
  // before confessing, then looks up for the last sentence.
  't12-carthis': [
    [0, 0, .33, -.19, .22, -.24],
    [.46, .25, .12, .28, .62, .26],
    [1.37, .38, -.26, -.22, .74, -.69],
    [2.48, .37, .18, .16, .26, .12],
    [3.46, .42, .57, -.31, .19, -.48],
    [4.39, .49, -.23, .08, .56, 0],
  ],
  // The execution list pulls Voss's focus to her own name.
  't13-name': [
    [0, 0, -.23, .08, .56, 0],
    [.78, .44, -.41, -.29, .69, .41],
    [1.83, .27, .22, .09, .42, -.24],
    [2.52, .44, .66, -.3, .09, -.58],
    [3.81, .36, .11, -.12, .32, -.19],
  ],
  'r15-memory': [
    [0, 0, -.18, .26, .34, -.28],
    [.59, .32, .67, .32, .02, .36],
    [1.72, .45, .24, .11, .25, .19],
    [2.63, .47, -.32, -.18, .56, -.36],
    [3.94, .51, .47, .17, .11, .2],
  ],
};

const blinks = { 'u7-grave': 1.49, 'u7-order': 1.79, 'b-order': 2.58, 'b-decide': 1.47, 'b-verify': 2.49, 'b-serein': 1.66,
  't12-carthis': 1.53, 't13-name': 2.45, 'r15-memory': 2.83 };

function read(time, cue, action, stress, serein) {
  const keys = beats[cue];
  let lift = -action.pitch, bias = .93*action.cant, tension = .52*action.brace, dart = 0;
  if (keys) for (const [at, length, up, side, pinch, look] of keys) {
    if (time < at) break;
    const t = length ? smooth(at, at + length, time) : 1;
    lift += (up-lift)*t;
    bias += (side-bias)*t;
    tension += (pinch-tension)*t;
    dart += (look-dart)*(length ? smooth(at, at + .085, time) : 1);
  }
  // Let the flinches in the body track own impact timing. A voluntary
  // blink breaks a long hold before the next change of attention.
  // Two-shots need independent blinks. The offset follows the cut and
  // actor, never the previous sample or a random draw during playback.
  const blinkAt = blinks[cue] ?? ((serein ? 1.12 : 1.96) + .094 * (cue.charCodeAt(1) % 7 || 0));
  const dt = time - blinkAt;
  const blink = smooth(-.073, 0, dt) - smooth(.016, .19, dt);
  const shut = Math.max(blink, action.shut);
  const aim = Math.max(-1, Math.min(1, action.aim + dart));
  return { aim, shut, lift: lift + .24*stress - .28*shut, bias, tension: Math.min(1, tension + .23*stress) };
}

export function face(stage, skin, crown, mantle, optics, privateIndices) {
  const { chin, muzzle, eyes } = bindFace(skin, privateIndices);
  const hard = { skin: stage.enamel ?? stage.skin };
  const sockets = hands.map(side => orbital(hard, crown, side, !!mantle));
  const vent = resonator(hard, crown, !!mantle);
  return ({ time, cue, action }, open, stress, round) => {
    const { aim, shut, lift, bias, tension } = read(time, cue, action, stress, !!mantle);
    optics.value = action.focus * (1 + .18*stress);
    optics.sight.value.set(aim, action.elevation, shut);
    for (let i = 0; i < 2; i++) {
      const height = lift + hands[i]*bias;
      const { bone, rest } = eyes[i];
      bone.quaternion.copy(rest);
      bone.rotateX(-.059*height + .038*tension);
      bone.rotateY(hands[i]*(.09*height - .056*tension));
      sockets[i](aim, action.elevation, shut, height, tension);
    }
    // Local Z runs across the CC jaw. Pull up the upper plate separately,
    // keeping the lower one sealed for closed consonants under emphasis.
    chin.bone.quaternion.copy(chin.rest);
    chin.bone.rotateZ(open * (mantle ? .206 : .175));
    muzzle.bone.quaternion.copy(muzzle.rest);
    muzzle.bone.rotateZ(-.041*open - .021*round);
    vent(open, round);
    mantle?.(open, round, .53*tension + .47*stress, lift, bias);
  };
}
