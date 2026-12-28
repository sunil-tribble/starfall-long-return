import { missile } from './interception.js';
import { bayContact, bayLaunches, senReverse, dockReverse, minaReverse, gunnerReverse } from './beats.js';
import { witnessConsole, contact } from './fire-control.js';
import { exterior } from './batteries.js';
// Bay Six interior coverage.  The orbital action is staged by the companion
// exterior reel; this module owns the human-scale proof of what changed the
// battle: a bad readout, Ivo's camera, Voss's plea, and Vale's hand on the
// order that reverses the guns.
import { smooth, parts, hands } from './workshop.js';

const T = globalThis.THREE;
const { sin } = Math;

// The lining of the Serein ship contracts around Voss after the near hit.
// Each arch has a solid carapace, tendons underneath and a luminous seam.
function sereinCabin(stage) {
  const root = new T.Group();
  root.name = 'Serein command bay';
  const ribs = [];
  for (const side of hands) {
    const b = parts(stage);
    for (let i = 0; i < 6; ++i) {
      const reach = 0.74 + 0.122 * i;
      const z = -2.22 - 0.22 * i;
      const arch = (dx, dz) => [
        [side * (reach * 0.63 + dx), -0.13, z + 0.32 + dz],
        [side * (reach + dx), 0.51, z + 0.09 + dz],
        [side * (reach * 0.93 + dx), 0.92, z - 0.07 + dz],
        [side * (reach * 0.6 + dx), 1.16 + 0.10 * i, z + dz],
        [side * (0.09 + dx), 1.4 + 0.12 * i, z + 0.09 + dz],
      ];
      b.hose(0x2c1527, arch(0, 0), 0.095, 32);
      b.hose(0x713343, arch(-0.068, 0.04), 0.049, 32);
      b.hose(0x391622, arch(0.065, 0.067), 0.034, 32);
      b.hose(i % 2 ? 0xa65736 : 0x9c4742, arch(-0.097, 0.074), 0.016, 32);
      b.hose(-0xb33617, arch(-0.106, 0.088), 0.0033, 36);
      const ridge = new T.CatmullRomCurve3(arch(-0.014, 0.096).map((p) => new T.Vector3(...p)));
      for (let j = 0; j < 22; ++j) {
        const t = (j + 0.5) / 22;
        const v = ridge.getPointAt(t);
        const flare = 0.76 + 0.23 * sin(t * 14 + i);
        const angle = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), ridge.getTangentAt(t));
        b.dome(0x471e2a, v.x, v.y, v.z, 0.062 * flare, 0.076, 0.029, angle);
        b.dome(j % 4 ? 0xa24e3d : -0xff5226, v.x, v.y, v.z + 0.028, 0.009, 0.028, 0.006, angle);
      }
    }
    ribs.push(b.build(root, 0.455));
  }
  root.breathe = (time, shock) => {
    for (let i = 0; i < ribs.length; ++i) {
      ribs[i].scale.x = 1 + 0.028 * sin(2.8 * time + i) - 0.085 * shock;
      ribs[i].rotation.z = hands[i] * (0.033 * shock + 0.015 * sin(time * 4.1 + i));
    }
  };
  return root;
}

function setBridge(stage, set, state) {
  set.orbit([0.112, 0.23, 0.42], state === 'people' ? [-0.67, 0.105, -1] : [-0.27, 0.11, -1], [-0.1, -0.8, -0.51]);
  set.desk();
  stage.light(state === 'contradiction' ? 0xff8b4e : 0xffc795, state === 'contradiction' ? 2.2 : 1.72, 1.4, -0.78, 0.58, -0.18);
  stage.rim.color.setHex(0x69c9ff);
  stage.fill.color.setHex(0x7b91b6);
  stage.fill.intensity = 0.086;
  const panel = stage.put('bay-witness-console', witnessConsole, -0.35, 0.032, -1.05, 0.84, 0.09);
  const cancel = state === 'cut';
  const time = stage.t - (cancel ? bayContact.cancel : bayContact.verify);
  const verified = time >= 0;
  const selecting = state === 'contradiction';
  let mode = state;
  if (cancel) mode = verified ? 'cut' : 'contradiction';
  if (selecting) {
    mode = verified ? 'linking' : 'empty';
    if (stage.t >= bayContact.connect) mode = 'people';
  }
  panel.read(mode, cancel || selecting ? contact(stage.t, cancel) : 0);
  return panel;
}

function vale(stage, set, q, reach = 0.3, turn = -0.2) {
  const actor = set.crew(
    'vale',
    0.037,
    -0.9,
    -1.67,
    -0.12,
    turn + q * 0.22,
    0.19 + q * 0.08,
    reach,
    0.062 + q * 0.025,
  );
  actor.pulse(0.22 + reach * 0.46);
  return actor;
}

// The firing ship crosses the open port pane. Freeze the gun position at
// each launch so the tracers keep their heading as the ship flies on.
function bridgeSalvo(stage) {
  const {t,put}=stage;
  const shipAt = (time) => [.46+.66*(time-2.65),1.97+.12*(time-2.65),-7,1.16,1.4,.105,-.32+.26*(time-2.65)];
  stage.boat(2,t,...shipAt(t));
  const glass=put('glass-light',()=>new T.PointLight(0xff9435,0,2.7,2));
  glass.intensity=0;
  for(const [i,at] of [3.05,3.57].entries()){
    const age=t-at, flight=i ? .29 : .36;
    if(age < -flight || age>.38)continue;
    const [x,y,z,r,yaw,pitch,bank]=shipAt(at-flight);
    const muzzle=new T.Vector3(0,.043,.43).multiplyScalar(r)
      .applyEuler(new T.Euler(pitch,yaw,bank,'YXZ')).add(new T.Vector3(x,y,z));
    const contact=new T.Vector3(i ? 1.41 : .746,i ? .95 : .926,-2.68);
    const u=1+Math.min(age,0)/flight;
    const tip=muzzle.clone().lerp(contact,u);
    const heat=Math.exp(-Math.abs(age)*10);
    const spark=put('port-spark'+i,st=>{
      const g=new T.Group();
      g.gun=st.lamp(g,0,0,0,false,1);
      g.gun.material.color.setHex(0xffa637);
      g.head=st.lamp(g,0,0,0,false,1);
      g.head.material.color.setHex(0xff9038);
      g.tracer=new T.Mesh(new T.CylinderGeometry(.031,.004,1,10),
        new T.MeshBasicMaterial({color:0xff9828,transparent:true,depthWrite:false,
          blending:T.AdditiveBlending,toneMapped:false}));
      g.add(g.tracer);
      return g;
    });
    spark.gun.position.copy(muzzle);
    spark.gun.scale.setScalar(1.31);
    spark.gun.material.opacity=3.8*Math.exp(-17*(age+flight));
    spark.head.position.copy(tip);
    spark.head.scale.setScalar(age<0 ? .48 : .53+.89*heat);
    spark.head.material.opacity=age<0 ? .94 : 4.2*Math.exp(-14*age);
    const direction=contact.clone().sub(muzzle).normalize();
    spark.tracer.position.lerpVectors(muzzle,tip,.5);
    spark.tracer.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);
    spark.tracer.scale.y=muzzle.distanceTo(tip);
    spark.tracer.material.opacity=.95*Math.exp(-22*Math.max(0,age));
    if(age<0){
      const round=put('bridge-round'+i,missile,tip.x,tip.y,tip.z,.31);
      round.fly(t);
      round.quaternion.copy(spark.tracer.quaternion);
      round.translateY(-.21);
    }
    glass.position.copy(tip);
    glass.position.z+=.41;
    glass.intensity=heat*15;
  }
}

function cancelOrVerify(stage, set, cancel) {
  const t = stage.t;
  const at = cancel ? bayContact.cancel : bayContact.verify;
  const drive = smooth(0, at, t);
  const release = smooth(at + 0.28, at + 1.25, t);
  const panel = setBridge(stage, set, cancel ? 'cut' : 'contradiction');
  const look = cancel ? smooth(2.61, 3.03, t) : 0;
  const alarm = cancel ? smooth(3.16, 3.61, t) : 0;
  const actor = vale(stage, set, stage.q, 0.46 + 0.28 * (drive - release),
    -0.43 + 0.55 * release + 0.91 * look - 1.36 * alarm);
  const target = panel.keyFace();
  target.addScaledVector(new T.Vector3(0, 0.21 * (1 - drive) + 0.16 * release, -0.24 * release)
    .applyQuaternion(panel.quaternion), panel.scale.x);
  actor.position.z += 0.13 * (drive - release);
  actor.press(target, -0.99 * (1 - release) - 0.18 * (drive - release), 1 - smooth(at + 0.74, at + 1.66, t));
  const wash = stage.put('bay-switch', () => new T.PointLight(0xff4227, 0, 1.25, 2), -0.33, 0.31, -1);
  wash.color.setHex(t >= at ? 0x5ceaff : 0xff3417);
  wash.intensity = (cancel ? 0.19 : 0.08) + 0.57 * Math.exp(-5 * Math.abs(t - at));
  const lift = smooth(at + 0.12, at + 2.14, t);
  if (cancel) {
    stage.rim.color.setHex(0x73dbff);
    stage.rim.intensity = 2.12;
    // Cut on Vale's turn. The gunner follows her gaze to the salvo beyond
    // the window, so the incoming light leads us back to the battlefield.
    const response = smooth(2.42, 2.79, t);
    const brace = smooth(3.06, 3.41, t);
    const flinch = smooth(3.08, 3.39, t) - 0.74 * smooth(3.62, 4.34, t);
    const gunner = set.crew('dock', 0.95 + 0.085 * flinch, -0.9 - 0.12 * flinch, -1.83 - 0.06 * flinch,
      -0.52 + 0.24 * brace, -0.1 - 0.68 * response + 1.06 * brace,
      0.46 - 0.53 * response + 0.58 * flinch, 0.66 - 0.29 * response, 0.15 + 0.32 * flinch, 0.96, 0.08 * flinch);
    // The fire crosses the window from port. Protect the optics on the first
    // flash, then lower the guard just far enough to see the next salvo.
    const guard = smooth(3.07, 3.39, t) - 0.57 * smooth(3.91, 4.55, t);
    gunner.touch(new T.Vector3(0.56 + 0.36 * guard, 0.11 + 0.42 * guard, -1.38 - 0.08 * guard),
      -0.66 * guard, guard);
    if (t >= gunnerReverse) {
      bridgeSalvo(stage);
      const flash = stage.put('bay-return-fire', () => new T.PointLight(0xff762c, 0, 4, 2), -0.61, 0.92, -1.09);
      const first = smooth(2.97, 3.05, t) * (1 - smooth(3.05, 3.52, t));
      const second = smooth(3.5, 3.57, t) * (1 - smooth(3.57, 4, t));
      const salvo = first + 0.61 * second;
      flash.position.set(0.07 + .77*smooth(3.01,3.24,t) + .32*second, .89, -1.09);
      flash.intensity = 7.6 * salvo;
      stage.rim.color.lerp(new T.Color(0xff6c32), salvo);
      stage.rim.intensity += 4.4 * salvo;
      const kick = 0.027 * (first * sin(29 * (t - 3.05)) + second * sin(23 * (t - 3.57)));
      stage.travel([-0.37, 0.64, 0.1, 0.47, 0.679 - kick, -1.74, 0.022 + kick, 27],
        [0.41, 0.57, -0.35, 0.63, 0.687 - kick, -1.74, -0.027 + kick, 29], smooth(2.47, 4.48, t));
      stage.focus(2.19 - 0.86 * smooth(2.92, 3.5, t), 3.1);
      return;
    }
    // Stay at the switch long enough to see only one battery disconnect.
    // Cut on the wrist recoil, then follow Vale's look to the next gunner.
    if (t < 0.375) {
      // Establish the operator and her arm before cutting in on the switch.
      stage.travel([-0.74, 0.72, -0.25, -0.152, 0.504, -1.32, 0.039, 41],
        [-0.73, 0.69, -0.26, -0.175, 0.416, -1.32, 0.024, 41], t / 0.375);
      stage.focus(1.38 - 0.29 * drive, 2.7);
    } else if (t < 1.46) {
      stage.travel([-0.68, 0.63, -0.56, -0.351, 0.153, -1.107, 0.042, 32],
        [-0.58, 0.558, -0.602, -0.351, 0.151, -1.105, 0.024, 31], smooth(0.12, 1.67, t));
      stage.focus(0.73 - 0.05 * drive, 3.2);
    } else {
      stage.travel([-0.53, 0.634, -0.756, 0.022, 0.762, -1.634, 0.024, 27],
        [0.21, 0.716, -0.91, 0.09, 0.776, -1.64, -0.017, 29], smooth(1.13, 3.08, t));
      stage.focus(1.05 - 0.28 * smooth(1.45, 2.76, t), 4.2);
    }
    return;
  }
  // Vale selects a feed. Hold on her index as the cylinder bottoms out.
  if (t >= 0.5 && t < 1.33) {
    stage.travel([-0.19, 0.47, -0.55, -0.35, 0.145, -1.06, -0.07, 27],
      [-0.24, 0.396, -0.608, -0.35, 0.14, -1.08, -0.03, 26], smooth(0.38, 1.76, t));
    stage.focus(0.618 - 0.05 * drive, 3.4);
    return;
  }
  if (t >= bayContact.connect - 0.125) {
    stage.travel([-0.073, 0.44, -0.619, -0.342, 0.127, -1.037, 0.018, 34],
      [-0.169, 0.317, -0.751, -0.309, 0.13, -1.048, -0.015, 35], smooth(3.02,4.86,t));
    stage.focus(0.55 - 0.2 * smooth(3.24,4.68,t), 2.6);
    return;
  }
  stage.travel([0.71, 0.87, -0.19, -0.19, 0.436, -1.33, -0.036, 39],
    [0.54, 0.76, -0.81, 0.044, 0.769, -1.61, 0.016, 28], lift * 0.72 + 0.28 * stage.q);
  stage.focus(1.53 - 0.69 * lift, 3.3);
}

function sen(stage, set, q) {
  const actor = set.crew('sen', 0.053, -0.9, -1.66, -0.14, -0.22 + q * 0.34, 0.18 + q * 0.12, 0.52 + q * 0.24, 0.065);
  actor.pulse?.(0.42 + q * 0.28);
  return actor;
}

function voss(stage, set, q) {
  set.orbit([0.11, 0.17, 0.28], [-0.29, 0.16, -1], [-0.11, -0.81, -0.48]);
  const cabin = stage.put('bay-serein-cabin', sereinCabin);
  const t = stage.t;
  const shock = smooth(0.32, 0.44, t) - smooth(0.48, 1.4, t);
  const surge = smooth(2.82, 2.98, t) - smooth(3.02, 3.66, t);
  cabin.breathe(t, shock + surge * 0.58);
  const flare = stage.put('bay-rupture', () => new T.PointLight(0xff4322, 0, 3.3, 2),
    1.31 - 0.68 * shock, 0.69 + shock * 0.29, -1.77);
  flare.intensity = 0.36 + 5.1 * shock * shock + 2.1 * surge;
  stage.light(0xff9e66, 1.93, 1.67, -0.69, 0.55, -0.48);
  stage.rim.color.setHex(0x5bd2c4);
  stage.fill.color.setHex(0x573b5e);
  stage.fill.intensity = 0.108;
  const actor = set.crew('voss', 0.055, -0.9, -1.67, -0.12, -0.22 + q * 0.29,
    0.18 + 0.12 * smooth(3.47, 4.2, t), 0.45 + q * 0.22, 0.064 + 0.14 * shock);
  actor.position.x -= 0.067 * shock;
  actor.position.y -= 0.057 * shock;
  const lead = smooth(2.04, 2.65, t);
  const stop = smooth(2.25, 2.84, t);
  const settle = smooth(3.15, 3.56, t);
  const drop = smooth(3.66, 4.42, t);
  actor.position.z += 0.02 * lead + 0.049 * stop - 0.042 * drop;
  actor.position.x -= 0.011 * lead + 0.027 * stop;
  actor.touch(new T.Vector3(-0.327 + 0.052 * drop, 0.61 - 0.038 * settle - 0.112 * drop,
    -1.206 - 0.035 * settle - 0.065 * drop), 0, stop);
  actor.signal(stop * (0.48 - 0.47 * smooth(2.71, 2.91, t) + 0.95 * drop));
  // Stand the fingers up and turn the palm out once the elbow has cleared
  // the breastplate. The wrist solver retains the grip orientation by default.
  const wrist = actor.gripPoint.parent;
  const palm = new T.Quaternion().setFromEuler(new T.Euler(-0.1 - 0.08 * drop, 1.17 - 0.22 * drop, 0.19 + 0.065 * settle, 'YXZ'));
  const inverse = wrist.parent.getWorldQuaternion(new T.Quaternion()).invert();
  wrist.quaternion.slerp(inverse.multiply(palm), stop);
  actor.pulse(0.44 + q * 0.27);
  return shock * Math.sin(22 * (t - 0.46)) * 0.018;
}

export function direct(stage, set, shot, s) {
  const { q, travel } = stage;
  switch (shot) {
    case 'b-order':
      setBridge(stage, set, 'empty');
      vale(stage, set, q, 0.26, -0.28);
      travel([0.98, 0.66, -0.73, 0.12, 0.722, -1.59, 0.023, 27], [0.14, 0.561, -0.82, 0.047, 0.791, -1.67, -0.019, 30]);
      stage.focus(1.15, 2.9);
      break;
    case 'b-pods': {
      if (stage.t >= dockReverse) {
        exterior(stage, set, 'b-witness');
        break;
      }
      const panel = setBridge(stage, set, 'empty');
      const press = smooth(1.625, 1.73, stage.t) - smooth(1.98, 2.26, stage.t);
      panel.position.x -= 0.135;
      panel.position.z -= 0.176;
      panel.read(stage.t >= 40 / 24 ? 'warning' : 'empty', press);
      sen(stage, set, q);
      // The console comes alive under Ivo's falling fist. Carry the blue
      // return onto the visor until his attention shifts to the other ship.
      const flare = stage.put('bay-live-feed', () => new T.PointLight(0x1ddfff, 0, 1.6, 2), -0.464, 0.325, -1.151);
      flare.intensity = smooth(1.625, 1.73, stage.t) * (4.8 - 4.32 * smooth(1.78, 2.38, stage.t));
      if (stage.t >= 1.5) {
        // Follow the gauntlet down. The distress call is on the same
        // physical selector that we see Vale answer on the bridge.
        const hit = smooth(1.59, 1.67, stage.t) - smooth(1.67, 1.9, stage.t);
        travel([-0.786, 0.654, -0.681, -0.506, 0.196, -1.268, -0.042, 33],
          [-0.676, 0.538, -0.697, -0.485, 0.148, -1.24, 0.028 + 0.032 * hit, 31], smooth(1.42,2.54,stage.t));
        stage.focus(0.737 - 0.06 * press, 3.1);
        break;
      }
      // Hold Ivo on screen right. Voss looks back across the same axis.
      const follow = 0.15 * q + 0.85 * smooth(1.74, 4.42, stage.t);
      travel([0.59, 0.74, -0.44, -0.104, 0.529, -1.55, 0.018, 39],
        [0.14, 0.76, -0.791, -0.036, 0.735, -1.52, -0.015, 31], follow);
      stage.focus(1.31 - 0.54 * follow, 3.1);
      break;
    }
    case 'b-counter': {
      if (stage.t >= senReverse) {
        exterior(stage, set, shot);
        break;
      }
      // Bring the warning back to the witness. The first launch sweeps
      // over his face. The reverse shows where the next two are aimed.
      const t = stage.t;
      const age = t - bayLaunches[0];
      const pulse = smooth(-0.06, 0.018, age) * Math.exp(-5 * Math.max(0, age));
      setBridge(stage, set, 'people');
      const light = stage.put('sen-broadside', () => new T.PointLight(0xff611f, 0, 2.65, 2),
        -0.61 + 1.42 * smooth(-0.1, 0.45, age), 1.04, -1.17);
      light.intensity = 6.42 * pulse;
      const actor = set.crew('sen', 0.044, -0.9, -1.66, -0.14, 0.12, 0.085, 0.38, 0.06);
      actor.pulse?.(0.66);
      travel([-0.27, 0.69, -1.03, 0.037, 0.73, -1.56, -0.028, 32],
        [0.11, 0.724, -0.956, 0.011, 0.73, -1.57, 0.024, 33], smooth(-0.4, 1.55, t));
      stage.focus(0.57, 3.4);
      break;
    }
    case 'b-serein': {
      const kick = voss(stage, set, q);
      travel([-0.86, 0.67 + kick, -0.72, 0.178, 0.716, -1.62, 0.024 + kick, 31],
        [-0.316, 0.678, -0.659, -0.103, 0.767, -1.54, -0.028, 31]);
      stage.focus(1.21 - 0.32 * q - 0.13 * smooth(2.56, 2.92, stage.t) + 0.12 * smooth(3.22, 3.82, stage.t), 4.8);
      break;
    }
    case 'b-verify':
    case 'b-decide':
      if (shot === 'b-decide' && stage.t >= minaReverse && stage.t < gunnerReverse) {
        exterior(stage, set, 'b-recognise');
        break;
      }
      cancelOrVerify(stage, set, shot === 'b-decide');
      break;
    default:
      if (!exterior(stage, set, shot)) throw new Error('Unknown Bay Six shot ' + shot);
  }
}
