import { bayInterceptions, bayLaunches, dockReverse, minaReverse, pose } from './beats.js';
// Bay Six lies between the two broken arms of the orbital elevator. Keep
// the incoming salvo travelling down/right. The screen direction flips
// only when the Ninth turns its batteries to protect the launch.
import { label, hands, parts, seeded, smooth, ink, steel, iron, brass, silver, cream, white, signal, gold, orange } from './workshop.js';
import { shipyard } from './hull-plating.js';
import { moon, skiff } from './orrery.js';
import { shieldShip, missile } from './interception.js';
import { hitEffect, blowback, woundedCarrier, deflection } from './meridian-impact.js';
import { interceptFx } from './intercept-fx.js';
import { debrisField } from './fleet-foundry.js';
import { mina } from './crew-mina.js';
import { officer } from './officer.js';
import { scar } from './scars.js';

const T = globalThis.THREE;
const { sin, cos, PI } = Math;
const axial = [0, 0, PI / 2];

function dock(stage) {
  const root = new T.Group(), b = parts(shipyard(stage, 'quay')), rng = seeded(442);
  // The drydock has separate pressure hulls, gantry rails, lamp bays and
  // articulated transfer bridges. Distinct window pitches give scale.
  for (const sign of hands) {
    const z = 2.36 * sign;
    const keel = skiff(stage);
    keel.scale.set(21, 4.1, 3.5);
    keel.position.set(0,-1.15,z);
    root.add(keel);
    b.block(iron,0,-.75,z,16,.59,.83,.16);
    b.block(ink,0,-.43,z,15.4,.21,.78,.055);
    for (let i = 0; i < 29; i++) {
      const x=(i-14)*.51;
      const y = -.41 + .18*rng();
      b.block(i%6 ? steel : orange,x,y,z,.48,.23,.65,.036);
      b.block(i%4 ? (i%3 ? 0x77828a : steel) : iron,x,y+.118,z,.41,.038,.58,.006);
      if (i%5===0 || i%5===1) {
        b.block(ink,x,y+.139,z,.326,.011,.273);
        for(let k=0;k<7;k++) b.block(steel,x,y+.147,z-.112+.037*k,.31,.011,.014);
      } else {
        b.block(iron,x-.102,y+.139,z,.084,.009,.46);
        b.block(i%3 ? 0xca8443 : silver,x+.113,y+.139,z,.023,.009,.46);
      }
      for (let j=0;j<7;j++) {
        b.block(rng()>.3 ? gold : ink, x-.186+j*.056,-.487,z-sign*.411,.038,.023,.015);
        b.block(rng()>.54 ? white : steel,x-.181+j*.056,-.69,z+sign*.427,.038,.022,.017);
      }
      if (i%3) continue;
      const high=.51+rng()*.67;
      b.block(iron,x,high*.44-.13,z,.142,high+.28,.21,.032);
      b.block(steel,x,high-.19,z-sign*.31,.142,.096,.92,.019);
      for (const edge of hands) {
        b.block(ink,x+edge*.074,high-.2,z-sign*.28,.013,.046,.73);
        b.block(steel,x+edge*.078,high-.21,z-sign*.28,.012,.011,.68);
        b.block(0x864827,x+edge*.074,high*.39,z,.018,high*.48,.12);
      }
      b.rod(silver,[x,high-.23,z-sign*.6],[x,.03,z],.034);
      b.block(signal,x,high-.121,z-sign*.7,.092,.04,.066);
      b.rod(ink,[x,high-.12,z],[x,high+.22,z],.01);
      b.block(gold,x,high+.23,z,.025,.035,.025);
      b.block(ink,x,-.31,z-sign*.67,.27,.082,.97,.031);
      b.block(white,x,-.263,z-sign*.93,.21,.01,.024);
    }
  }
  // Looking down the throat of this structure shows the planet through
  // six open spans instead of a continuous launch pad.
  for (let i=0; i<7; i++) {
    const x = (i-3)*1.79;
    b.block(iron,x,-1.27,0,.42,.21,4.8,.077);
    for (const sign of hands) {
      b.rod(steel,[x,-1.31,sign*1.88],[x,-1.9,0],.07);
      b.block(gold,x,-1.16,sign*.9,.047,.024,1.43);
    }
  }
  b.build(root);
  return root;
}

// A transport is a rescue tender stripped down to its two outriggers.
// Its lit observation deck is the only warm window band on the flight line.
function tender(stage, id) {
  const random = seeded(3121+id*109);
  const shade = [0x7b2d23,0x855137,0x76291e,0x903425,0x823828,0x864932][id];
  const root=new T.Group(), body=skiff(stage), b=parts(shipyard(stage, 'tender')), bells=[];
  body.scale.set(1.58,.9,.92);
  root.add(body);
  for (const s of hands) {
    const z=s*.213;
    for (const [x,l,r,c] of [[-.18,.73,.106,ink],[-.52,.106,.121,iron],[-.59,.028,.103,brass],[-.61,.025,.078,-0x9cdfff],[.19,.192,.109,steel]])
      b.tube(c,x,-.012,z,r,l,r,axial);
    // The observation deck has shallow window wells. Steel mullions
    // interrupt its light band at the pressure bulkheads.
    b.block(iron,-.073,-.01,z+s*.103,.716,.031,.016,.004);
    b.block(steel,-.073,.012,z+s*.105,.719,.009,.011,.003);
    for(let i=0;i<12;i++){
      const x=-.41+i*.061;
      const plate = i===3 || i===4 || i===9 ? shade : (random()<.44 ? steel : iron);
      b.block(plate,x,.063,z,.058,.081,.171,.011);
      b.block(ink,x,-.009,z+s*.112,.053,.02,.006);
      for (const j of hands)
        b.block(random()<.18 ? iron : random()<.7 ? gold:white,x+j*.011,-.009,z+s*.116,.016,.009,.003);
      if(i%4===1) b.block(steel,x+.031,-.017,z+s*.111,.006,.074,.016);
      if(i===2 || i===8) {
        b.tube(steel,x,-.012,z,.109,.012,.109,axial,32);
        b.tube(ink,x+.008,-.012,z,.108,.004,.108,axial,32);
      }
    }
    // Split the propulsion jacket into radiator leaves, inspection
    // strips and a recessed throat. Coolant manifolds join the hull.
    for(let k=0;k<22;k++){
      const a=2*PI*k/22;
      b.block(k%3?steel:iron,-.56,.118*sin(a)-.012,z+.118*cos(a),.125,.022,.016,.005,[-a,0,0]);
      b.block(k%3?iron:brass,-.478,.113*sin(a)-.012,z+.113*cos(a),.029,.009,.012,.003,[-a,0,0]);
    }
    for (const [at,radius,length,color] of [[-.617,.105,.008,ink],[-.623,.076,.009,silver],[-.632,.058,.01,ink],[-.639,.049,.01,-0x67ceff]]) {
      b.tube(color,at,-.012,z,radius,length,radius,axial,28);
    }
    for(let i=0;i<9;i++){
      const x=-.37+i*.079;
      b.block(i===2||i===3 ? shade : (random()>.72 ? steel : iron),x,.113,z,.075,.014,.123,.006);
      for (const sign of hands) {
        b.block(i%2?steel:ink,x,.121,z+sign*.042,.054,.004,.031,.002);
        b.rod(silver,[x,.06,z+sign*.11],[x,.106,z+sign*.077],.004);
      }
    }
    // Protective shutters over the coolant bank, handholds between
    // pressure collars and a relief pipe beside the coupling.
    for (const x of [-.37,.025,.183]) {
      b.block(ink,x,.122,z,.059,.006,.076);
      for (let j=0;j<5;j++) b.block(steel,x-.023+.011*j,.128,z,.005,.006,.064);
    }
    for (const x of [-.22,.098]) {
      b.block(random()<.55 ? 0x7f8178 : steel,x,.125,z,.041,.004,.09);
      for (let k=0;k<=id%3;k++)
        b.block(id<3 ? 0xd4944e : cream,x-.012+k*.011,.129,z,.005,.004,.057);
    }
    b.rod(0x916345,[-.438,-.049,z+s*.101],[.247,-.049,z+s*.101],.004);
    b.hose(0x976233,[[-.45,.059,z],[-.45,.138,z-.052*s],[-.27,.161,z-.083*s],[-.17,.085,0]],.008,16);
    for(let k=0;k<4;k++) {
      const plume=stage.lamp(root,-.64-k*.091,-.012,z,false,.53);
      plume.material.color.setHex(k ? 0x1c9bff : 0xa4dfff);
      plume.userData.taper=k;
      bells.push(plume);
    }
    b.rod(silver,[-.27,.079,z],[-.44,.231,z],.009,.003);
    b.block(signal,-.44,.231,z,.019,.019,.019);
  }
  b.build(root);
  root.throttle=(phase,t)=>bells.forEach(l=>{
    const k=l.userData.taper;
    l.material.opacity=(k ? phase*.43 : .21+phase*.76)+phase*.05*sin(57*t+k);
    l.scale.setScalar((.24+.76*phase)*(1-k*.12));
  });
  return root;
}

// Build each hull from its berth so a seek to the climb preserves the
// same repairs, lights and identification marks seen on the launch rail.
const tenders = Array.from({length:6}, (_,i)=>stage=>tender(stage,i));

function flight(stage, phase, step=0) {
  for(let i=0;i<6;i++) {
    const f=Math.max(0,phase-step*i);
    const advance=f*f*1.46;
    const a=stage.put('evac'+i,tenders[i],(i%3-1)*2.2+advance,.13+.047*sin(stage.t*1.32+i)+advance*.49,
      i<3?-.76:.76,1.11,-.08,0,.061+.39*smooth(0,1.6,f));
    a.throttle(smooth(0,.45,f),stage.t+i);
  }
}

function strike(stage,id,x,y,z,age,size=1) {
  if(age<-.04||age>4) return;
  const fx=stage.put('salvo'+id,interceptFx,x,y,z,size);
  fx.hit(age);
  const tremor=Math.exp(-Math.max(0,age)*4.1)*size;
  stage.camera.position.x+=.088*tremor*sin(stage.t*73);
  stage.camera.rotateZ(.014*tremor*sin(stage.t*47));
}

function rocket(stage,i,x,y,z,age,scale,reverse=false) {
  if(age>0||age< -1.75)return;
  const d=reverse?-1:1;
  const shot=stage.put('round'+i,missile,x+age*8*d,y-age*6.42*d,z-age*2.32,scale);
  shot.fly(stage.t+i);
  if(reverse)shot.rotateOnWorldAxis(new T.Vector3(0,0,1),PI);
}

function airlock(stage) {
  const root = new T.Group(), b=parts(stage);
  for(let i=0;i<22;i++){
    b.block(i%5===0?steel:iron,0,-.062,-i*.18+.76,4,.11,.172,.013);
    for(const side of hands) {
      b.block(i%3?gold:ink, side*1.07,0,-i*.18+.76,.046,.01,.137);
      b.block(ink,side*1.17,0,-i*.18+.76,.09,.018,.085);
    }
  }
  for(const side of hands){
    const x=side*1.31;
    for(const z of [.26,-2.06]){
      b.block(iron,x,.88,z,.23,2,.23,.041);
      b.block(steel,x-side*.108,.92,z,.09,1.66,.164,.021);
      for(let i=0;i<9;i++)b.block(i===6?gold:silver,x,.16+.19*i,z+.13,.16,.06,.04,.01);
    }
    b.rod(steel,[x,1.73,.3],[x,.18,-1.93],.061);
    b.rod(brass,[x,.88,-2.01],[x,.88,.27],.031);
    b.rod(ink,[x,.31,-2.01],[x,.31,.27],.04);
    for(let i=0;i<3;i++) b.rod(i===1?steel:ink,[x+side*.06*i,.05,-2.1],[x+side*.06*i,.05,.3],.03);
  }
  b.build(root);
  return root;
}

// Sen sees the impact from two angles. The adult covers the child's
// crown, then leaves her hand there until Mina looks back at the lens.
function shelter(stage, close) {
  const { t, put } = stage;
  const age = close ? t + 4 : t;
  // Mina blinks first. Let the adult see it, then fold over her and
  // keep the palm planted through the second shock in the close angle.
  const guard = close ? smooth(1.27,1.56,t)*(1-smooth(1.98,3.6,t))
    : smooth(1.54,1.94,t)*(1-smooth(2.42,3.96,t));
  const cover = smooth(1.54, 1.89, age) * (1 - smooth(6.65, 7.92, age));
  // Keep the feet on the same mark in both angles. The turn starts at her waist.
  const child = put('small', mina, .12, .01, -.42, .989, -.74);
  child.watch(age);
  const mother = put('civilian', s => officer(s, 'dock'), -.262, .012, -.492, .83, .49, -.025);
  mother.act(age, .41 - .73*guard, .48 + .22*guard, .28 + .71*guard, .25 + .37*guard);
  const recoil = smooth(1.51, 1.89, age) - smooth(1.92, 2.13, age);
  const crouch = .84 * guard + .21 * recoil;
  // Stay on top of the rounded shell even as Mina pitches her head.
  child.crown.updateWorldMatrix(true, false);
  const crown = child.crown.localToWorld(new T.Vector3(0, -.084, 0));
  const arc = (1 - cover) * .46;
  // In the close angle seat the palm over the dome. Rolling the glove
  // brings the fingertips down on the near side and clears the thumb.
  const wrist = close ? new T.Vector3(.062, .129 + .001 * guard, -.025) : new T.Vector3(.076, .132 - guard * .005, -.02);
  wrist.x += arc * .39;
  wrist.y += arc;
  mother.shelter(crown.add(wrist), cover, crouch, close);

  // The palm follows the crown first. Then solve Mina's eyeline against
  // the guardian's final crouch, before the camera takes her attention.
  const look = close ? smooth(.21, .34, t) - smooth(.76, .91, t)
    : smooth(.34, .54, t) - smooth(1.13, 1.29, t);
  if (look) child.fixate(mother.sightPoint.getWorldPosition(crown), look);

  // Each explosion backlights the figures before the deck bounces a
  // broader warm reflection up under their chins.
  const pulse = (time, fall) => smooth(-.042, .033, time) * Math.exp(-Math.max(0, time) * fall);
  const spill = (d) => close ? pulse(t - 1.2 - d, 5.7)
    : pulse(t - 1.45 - d, 4.7) + .53*pulse(t - 1.81 - d, 7.3) + .78*pulse(t - 2.17 - d, 5.4);
  const blast = spill(0);
  const source = put('cradle-fire', () => new T.PointLight(0xff6a21, 0, 4, 2),
    close ? -.92 : 1.06 - .83 * (t - 1.45), 1.53, -1.24);
  source.intensity = 16.8 * blast;
  const bounce = put('cradle-spill', () => new T.PointLight(0xff9c4e, 0, 3.4, 2),
    close ? -.48 : .48, .17, .2);
  bounce.intensity = 4.9 * spill(.064);
  stage.rim.color.lerp(new T.Color(0xff8520), Math.min(1, 1.6 * blast));
  stage.rim.intensity += 5.2 * blast;
  return child;
}

// Sen's optical stream. Keep the child's movement in real space so the
// countershot remains a new angle on the same two bodies.
function lens(stage) {
  const root=new T.Group(), b=parts(stage);
  // A dark backing keeps the feed identity visible over either shoulder.
  // Transparent plates leave the lens depth unchanged under the letters.
  const film = new T.MeshBasicMaterial({color: 0x03121e, transparent: true, opacity: .79,
    depthWrite: false, toneMapped: false});
  for (const [x,w] of [[-.16,.208],[.209,.084]]) {
    const strip = new T.Mesh(new T.PlaneGeometry(w,.025), film);
    strip.position.set(x,.131,-.001);
    strip.renderOrder = -1;
    root.add(strip);
  }
  label(root,'SEN  /  BAY 06',-.16,.131,0,.177,.025,'#bcffff',54);
  label(root,'LIVE',.215,.131,0,.058,.023,'#ff8564');
  b.dome(-0xff2418,.177,.131,.001,.0043,.0043,.002);
  for(const x of hands)for(const y of hands){
    b.block(-0xa2eaff,.242*x,.122*y,0,.031,.00065,.0001);
    b.block(-0xa2eaff,.257*x,.11*y,0,.00063,.024,.0001);
    b.block(-0x6dabbc,.05*x,.064*y,0,.012,.00054,.0001);
    b.block(-0x6dabbc,.056*x,.058*y,0,.00048,.012,.0001);
  }
  b.build(root);
  return root;
}

// Point defence racks, hollow armour skirts and two banks of guide
// lights cast their own shadows on the command ship as it rolls.
// The two rescue locks sit outboard of the original skiff's pressure
// blisters. Put the new armour on the lock frame so it clears both domes
// throughout the roll. Even the lit windows stay in the existing hull batch.
function refit(b, s) {
  const rail = (c, x, y, z, w, h, d, r = 0) => b.block(c, x * s, y, z, w, h, d, r);
  const random = seeded(273+s);
  const latch = [0, 0, Math.PI / 2];
  rail(ink, 0.565, -0.037, -0.05, 0.208, 0.21, 1.71, 0.044);
  for (const y of [-0.135, 0.054]) {
    rail(iron, 0.664, y, -0.045, 0.048, 0.036, 1.69, 0.009);
    rail(steel, 0.69, y, -0.045, 0.006, 0.009, 1.64);
  }
  for (let i = 0; i < 12; i++) {
    const z = -0.797 + i * 0.136;
    const well = i === 3 || i === 8;
    rail(ink, 0.669, -0.04, z, 0.035, 0.166, 0.133, 0.006);
    if (well) {
      // The original circular rescue doors keep their bronze dogs. A
      // pressure bar and a pair of handles span the recessed inner leaf.
      for (const [x, radius, paint] of [[.683,.065,steel],[.693,.053,ink],[.697,.041,iron]]) {
        b.tube(paint, s*x, -.04, z, radius, .013, radius, latch, 32);
      }
      b.rim(0x744b2d, s*.701, -.04, z, .046, .003, [0, PI/2, 0], 2*PI, 32);
      for (let k=0; k<12; k++) {
        const a=k*PI/6;
        rail(k<3 ? cream : steel, .699, -.04+.058*sin(a), z+.058*cos(a), .013,.006,.006);
      }
      rail(steel,.707,-.041,z,.012,.011,.083,.002);
      for (const sign of hands) {
        rail(0x976336,.713,-.041,z+sign*.029,.009,.025,.007,.002);
        rail(ink,.705,-.041+sign*.02,z,.006,.005,.029);
      }
      continue;
    }
    // Leave the feed pipes open near the drives and the fracture repair.
    const y = -.067+.006*random();
    for (const edge of hands)
      rail(steel,.688,-.037,z+edge*.064,.015,.157,.005);
    rail(iron,.694,.033,z,.028,.016,.131,.003);
    rail(ink,.692,.01,z,.005,.018,.116);
    for (let k=0;k<7;k++) {
      if (random()<.18) continue;
      rail(random()>.35 ? gold : white, .696,.01,z-.049+k*.0163,.005,.005,.009);
    }
    if (i===1 || i===2 || i===9) {
      for (let k=0;k<3;k++) {
        const u=y-.021+.023*k;
        b.rod(k===1 ? 0x694831 : steel, [s*.693,u,z-.065],[s*.693,u,z+.065],.008);
        for (const edge of hands)
          rail(k===1 ? brass : iron,.695,u,z+edge*.039,.021,.021,.008,.003);
      }
      rail(steel,.711,y,z+.031,.009,.092,.009,.002);
    } else if (i===4 || i===5) {
      if (i===5) continue;
      // A single unpainted doubler straddles the old frame line.
      rail(0x77756d,.701,y,z+.068,.022,.098,.259,.004);
      rail(0x3a4140,.714,y+.002,z+.043,.01,.077,.173,.004);
      for (const k of hands) {
        rail(0x974c2b,.717,y,z+.066+k*.114,.014,.093,.02,.002);
        for (let j=0;j<9;j++) rail(silver,.719,y+k*.035,z-.045+j*.028,.006,.005,.005);
      }
      for(let k=0;k<3;k++)
        b.block(0xbd9a54,s*.721,y-.003,z+.071+k*.016,.004,.045,.008,0,[-.32,0,0]);
      rail(cream,.721,y+.003,z-.018,.004,.01,.029);
    } else {
      const vent = i===0 || i===7 || i===10;
      const tint = i===6 ? 0x85311f : i===11 ? 0x394348 : 0x515c62;
      rail(tint,.691,y,z,.028,.094,.128,.005);
      if (vent) {
        rail(ink,.706,y,z,.006,.054,.092);
        for (let k=0;k<6;k++)
          rail(steel,.71,y-.021+k*.008,z,.006,.003,.088);
      } else {
        rail(ink,.705,y,z-.012,.007,.067,.073,.003);
        rail(i===6 ? 0x73301e : iron,.709,y,z-.012,.006,.058,.065,.002);
        rail(cream,.714,y+.013,z-.012,.003,.005,.032);
        for (const edge of hands)
          rail(silver,.712,y+edge*.02,z+.034,.006,.009,.022,.002);
      }
    }
  }
  for (const y of [-.168,-.147]) {
    b.hose(y<-.15 ? 0x654230 : steel, [
      [s*.512,y+.078,-.901],[s*.634,y,-.776],[s*.664,y,-.51],
      [s*.664,y,.471],[s*.627,y,.764],[s*.506,y+.066,.936],
    ],.008);
  }
  for (let k=0;k<8;k++) rail(iron,.661,-.15,-.57+.162*k,.057,.072,.02,.003);
  // Raked heat exchangers, maintenance ladders and a mast above the old fin.
  const tilt = new T.Euler(0.38, 0, -s * 0.26);
  const fin = (color, x, y, z, w, h, d, cant=0) => {
    const v = new T.Vector3(x * s, y, z).applyEuler(tilt);
    const q = new T.Quaternion().setFromEuler(tilt);
    if (cant) q.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),cant));
    b.block(color,s*.307+v.x,.171+v.y,.857+v.z,w,h,d,0,q);
  };
  for (let row = 0; row < 3; row++) {
    const y = 0.014 + row * 0.085;
    fin(ink, 0.053, y, 0, 0.015, 0.079, 0.33);
    for (let j = 0; j < 10; j++)
      fin(j === 1 ? steel : iron, 0.062, y - 0.032 + j * 0.007, 0, 0.012, 0.003, 0.297);
    for (const z of [-0.15, -0.057, 0.057, 0.15])
      fin(steel, 0.071, y, z, 0.009, 0.082, 0.007);
  }
  for (const z of [-0.145, 0.146]) {
    fin(iron, 0.058, 0.009, z, 0.022, 0.578, 0.022);
    fin(brass, 0.069, 0.128, z, 0.008, 0.174, 0.008);
  }
  // Ninth Fleet pennant. Painted on both sides, facing the viewer even
  // after the roll reveals the opposite side of the radiator.
  fin(0x60251c,.075,.268,0,.021,.094,.306);
  fin(0x793125,.087,.268,-s*.031,.004,.087,.231);
  fin(cream,.09,.268,s*.038,.003,.059,.011);
  for (const sign of hands) {
    fin(cream,.09,.268,-s*.014,.003,.07,.011,.57*sign);
    fin(steel,.087,.266,.138*sign,.006,.091,.008);
    fin(cream,.09,.266,s*(.091+.011*sign),.003,.081,.007);
  }
  for (let j=0;j<5;j++) fin(ink,.09,.245+j*.009,-s*.095,.004,.004,.044);
  b.rod(steel, [s * 0.414, 0.49, 1.025], [s * 0.477, 0.713, 1.116], 0.011, 0.003);
  rail(signal, 0.477, 0.713, 1.116, 0.009, 0.011, 0.009);
}

const launchTube = (i) => new T.Vector3(0.287, 0.278, -0.73 + i * 0.214);
const bank = (q) => [0.68 - 1.66 * q, 0.24 + 0.24 * q, -0.12, 1.91, -1.41 - 2.03 * q, -0.15 + 0.29 * q, 0.11 - 0.46 * q];

function muzzleLight(stage,x,y,z,age) {
  const wash = stage.put('blast-return', () => new T.PointLight(0xff803b, 0, 3.1, 2),
    x,y+.37,z+.25);
  wash.intensity = 14 * Math.exp(-7 * age);
  wash.color.setHex(0xff5a14).lerp(new T.Color(0xffdfa8), Math.exp(-12*age));
}

function broadside(stage) {
  const { t, p } = stage;
  for (const [i, at] of bayLaunches.entries()) {
    const age = t - at;
    if (age < 0 || age > 0.95) continue;
    // Freeze the tube transform at ignition. The ship rolls beneath the
    // departing missiles, even on a seek straight into the third salvo.
    const [x, y, z, scale, yaw, pitch, roll] = bank(pose(at * p / t));
    const port = launchTube(i).multiplyScalar(scale)
      .applyEuler(new T.Euler(pitch, yaw, roll, 'YXZ')).add(new T.Vector3(x, y, z));
    const [u,v,w,r,yawNow,pitchNow,rollNow]=bank(stage.q);
    const tube=launchTube(i).multiplyScalar(r)
      .applyEuler(new T.Euler(pitchNow,yawNow,rollNow,'YXZ'));
    muzzleLight(stage,u+tube.x,v+tube.y,w+tube.z,age);
    stage.put('muzzle'+i,st=>blowback(st,i),u+tube.x,v+tube.y,w+tube.z).fire(age);
    stage.camera.rotateZ(.004*Math.exp(-10*age)*sin(62*t));
    const velocity = new T.Vector3(-5.8, 3.9 - i * 0.28, -1.9 + i * 0.21);
    port.addScaledVector(velocity, age);
    // As the nozzle clears the deck its reflection sweeps away from
    // the fixed pool of light in the launch well.
    stage.put('exhaust-return', () => new T.PointLight(0xffb567,0,3.6,2),
      port.x+.23,port.y+.12,port.z+.2).intensity=9*Math.exp(-age*3.1);
    const salvo = stage.put('cover' + i, missile, port.x, port.y, port.z, 0.41);
    salvo.fly(t);
    salvo.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), velocity.normalize());
    salvo.rotateY(t * 1.68);
  }
}

function batteries(stage) {
  const metal = shipyard(stage, 'breakwater');
  const root = shieldShip(metal, 0.79), b = parts(metal), flares = [];
  const rng=seeded(219);
  for(const s of hands) {
    refit(b, s);
    // The tie-downs follow shieldShip’s shutter pitch and rake. Long
    // battered sections have flush steel straps over the outer hinge.
    for (let j=0; j<18; j++) {
      if (j%3===2) continue;
      const z=(j-8.5)*.12+.13, x=.475-.088*Math.max(0,-z)**2;
      const y=.141-.103*z*z+.022*cos(1.86*j);
      const cap=(color,u,v,w,d)=>b.block(color,s*(x+cos(.43)*u+.019),y+.041-sin(.43)*u,z+v,
        w,.007,d,.001,[0,0,-s*.43]);
      if (j!==1 && j!==7 && j!==12) {
        cap(iron,.062,-.008,.009,.064);
        cap(steel,.062,.032,.013,.009);
      }
      if (j%3===0) {
        cap(j===6 ? 0x9f3e22 : 0x3d484b,-.019,.031,.101,.018);
        cap(iron,-.047,-.011,.031,.006);
        cap(iron,-.047,-.024,.031,.005);
      } else {
        cap(ink,-.059,.026,.019,.013);
        cap(ink,.058,.026,.019,.013);
      }
    }
    for (const i of bayLaunches.keys()) {
      const { x, y, z } = launchTube(i);
      b.block(iron, x * s, 0.139, z, 0.177, 0.206, 0.211, 0.027);
      b.tube(steel, x * s, y - 0.048, z, 0.091, 0.071, 0.084);
      b.tube(ink, x * s, y - 0.012, z, 0.073, 0.012);
      for (let k=0;k<16;k++) {
        const a=PI*k/8;
        b.block(k%4 ? iron : 0x977c56, x*s+.082*sin(a), y-.033,z+.082*cos(a),
          .018,.046,.011,.003,[0,a,0]);
      }
      b.rim(brass, x * s, y - 0.004, z, 0.075, 0.005, [PI / 2, 0, 0]);
      for (const sign of hands) {
        b.block(steel, x * s + 0.082 * sign, y - 0.033, z, 0.012, 0.057, 0.156, 0.004);
        b.block(gold, x * s + 0.082 * sign, y - 0.003, z, 0.005, 0.004, 0.056);
      }
    }
    for(let i=0;i<26;i++) {
      const z=-1.17+i*.085, x=s*(.546-Math.max(0,-z-.77)*.56);
      const deck=.076-.097*z*z;
      const gap=i===5||i===16;
      b.block(ink,x,deck-.099,z,.073,.157,.078,.006);
      for(const rank of [-1,0,1]){
        const y=deck+rank*.056-.102;
        const tint=rng();
        b.block(gap?brass:tint<.21?iron:tint>.78?0x433935:steel,x+.04*s,y,z,.018,.051,.077,.004);
        if(tint>.33)b.block(tint>.81?white:gold,x+.052*s,y+.006,z,.004,.006,.027);
      }
      if(i%5===0){
        b.tube(iron,x*.92,deck+.028,z,.058,.051,.046,null,14);
        for(const side of hands)b.rod(silver,[x*.92,deck+.056,z+.016*side],[x*1.16,deck+.127,z-.035+.016*side],.009,.006);
      }
      if(i>2&&i<23) {
        const w=.11+.03*rng();
        b.block(i%3?iron:0x655443,x*.71,deck+.09,z,w,.026,.064,.005,[.04,0,-s*.4]);
        b.block(steel,x*.69,deck+.106,z,.059,.008,.06,.002,[.04,0,-s*.4]);
      }
    }
    for(let j=0;j<3;j++){
      b.rod(j===1?brass:steel,[s*.205,-.118-.018*j,-1.18],[s*.26,-.129-.018*j,.95],.01);
      b.rod(iron,[.101*s,.225+j*.037,.64],[.334*s,.165+j*.038,.83],.013);
    }
    flares.push(stage.lamp(root,s*.31,-.041,1.47,false,1.58));
    flares.push(stage.lamp(root,s*.416,.562,1.015,true,.45));
  }
  b.build(root);
  const tick=root.animate;
  root.animate=t=>{
    tick(t);
    flares.forEach((a,i)=>a.material.opacity=i%2?.23+.63*Math.pow(Math.max(0,cos(t*6.33)),11):.52+.1*sin(31*t));
  };
  return root;
}

// The fleet is a set of actual cinematic hulls, even when it is only a few
// pixels tall.  Their engine wakes preserve a readable direction of travel
// through the wide cuts.  That is more useful than a cloud of anonymous dots
// when the next cut has to keep the Breakwater's position comprehensible.
function wingWake(stage, id, hull, drive) {
  const wake = stage.put('wake-' + id, (st) => {
    const root = new T.Group();
    const core = st.lamp(root, 0, 0, -0.56, false, 0.26);
    const tail = st.lamp(root, 0, 0, -0.83, false, 0.15);
    const heat = st.lamp(root, 0, 0, -0.46, false, 0.17);
    heat.material.color.setHex(0xcdfcff);
    root.wake = (time, throttle) => {
      core.material.opacity = 0.21 + 0.67 * throttle + 0.08 * sin(time * 31 + id);
      tail.material.opacity = 0.08 + 0.41 * throttle;
      heat.material.opacity = 0.06 + 0.27 * throttle + 0.04 * sin(time * 47 + id);
      core.scale.setScalar(0.28 + throttle * 0.29);
      tail.scale.setScalar(0.29 + throttle * 0.42);
    };
    return root;
  });
  wake.position.copy(hull.position);
  wake.quaternion.copy(hull.quaternion);
  wake.scale.copy(hull.scale);
  wake.wake(stage.t, drive);
}

function screenFleet(stage, layout) {
  // [fleet slot, x, y, z, scale, yaw, pitch, bank, engine drive]
  for (const [id, x, y, z, size, yaw, pitch, bank, drive] of layout) {
    const hull = stage.boat(id, stage.t, x, y, z, size, yaw, pitch, bank);
    wingWake(stage, id, hull, drive);
  }
}

// A drifting sheet of spent propellant behind the flight line.
// Keep the lit edge in world space so the camera pans across the spray.
function exhaust(stage) {
  const gas = new T.Mesh(new T.PlaneGeometry(72, 40), new T.ShaderMaterial({
    uniforms: { cloud: stage.grain, time: {value: 0} },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec2 xy;
      void main() {
        xy = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 xy;
      uniform sampler2D cloud;
      uniform float time;
      void main() {
        vec2 p = vec2(xy.x, xy.y - .23*xy.x);
        vec2 q = p * vec2(.019,.043) - vec2(time*.006,0.);
        vec2 drift = texture2D(cloud,q+.23).rg - .5;
        float n = texture2D(cloud,q+.12*drift).r;
        n += .47*(texture2D(cloud,2.91*q+.17*drift).r-.5);
        n += .19*(texture2D(cloud,7.65*q+.28*drift).r-.5);
        float h = p.y+2.4*drift.y;
        float bank = exp(-.047*h*h);
        float sunlight = 1.-smoothstep(-11.,1.,p.x+.63*p.y);
        vec3 hue = mix(vec3(.14,.34,.52),vec3(.56,.275,.111),sunlight);
        float density = smoothstep(.16,.91,n);
        gl_FragColor = vec4(hue*(.5+.72*density),bank*(.125+.54*density));
      }`
  }));
  gas.renderOrder = -1;
  gas.userData.fog = new T.FogExp2(0x294668);
  return gas;
}

// The sun strikes the elevator before the ships. A single shadow pass
// casts the rails across the rolling hull and the debris in front of it.
function rails() {
  const spans = [[-2.6,.25],[-2.11,.12],[0,1.08],[.91,.18],[3.08,.51]];
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, depthWrite: false });
  const beams = new T.InstancedMesh(new T.PlaneGeometry(1,18), mat, spans.length);
  const pose = new T.Matrix4();
  spans.forEach(([x,w],i)=>beams.setMatrixAt(i,pose.makeScale(w,1,1).setPosition(x,0,0)));
  beams.castShadow = true;
  return beams;
}

// Thin pieces of torn thermal blanket tumble in front of the fleet.
// Most are edge-on to the key. Occasional glints give the pan parallax.
function foil(stage) {
  const random=seeded(884), count=86;
  const pose=new T.Object3D();
  const cloud=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({color:0x867f74,metalness:.79,roughness:.34,envMap:stage.probe}),
    count);
  const scraps=Array.from({length:count},()=>({
    x:random()*10-5, y:random()*5-2.5, z:random()*6-2,
    spin:random()*4-2, r:.005+.034*random()**3
  }));
  cloud.receiveShadow=true;
  cloud.frustumCulled=false;
  cloud.drift=(t)=>{
    for(const [i,s] of scraps.entries()){
      pose.rotation.set(s.x+s.spin*t,2*s.y-.81*s.spin*t,s.y+.71*t);
      pose.position.set(s.x+.21*t,s.y+.04*t*s.spin,s.z+.16*t);
      pose.scale.set(s.r,s.r*.47,s.r*.087);
      pose.updateMatrix();
      cloud.setMatrixAt(i,pose.matrix);
    }
    cloud.instanceMatrix.needsUpdate=true;
  };
  return cloud;
}

function orbitalDust(stage, shot) {
  const {put,t,q} = stage;
  const battle = shot === 'b-sweep' || shot === 'b-counter';
  const veil = put('bay-exhaust',exhaust,0,1,-14);
  veil.material.uniforms.time.value = t;
  veil.visible = battle;
  stage.scene.fog = veil.userData.fog;
  stage.scene.fog.density = battle ? .043 : shot === 'b-handoff' ? .019 : .031;
  if (!battle) return;
  put('foil',foil,0,1,0).drift(t);
  const beam = put('gantry-shadow',rails, -2.3+5.2*q,1.2,0);
  beam.position.addScaledVector(stage.sun,8);
  beam.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),stage.sun);
  beam.rotateZ(.42);
}

function pickets(stage) {
  // The distant pair banks clear of the launch plane. The wingman rolls
  // into the turn a beat later. Both stay well below the interception.
  const t = stage.t;
  const path = (id, lag, z, size) => {
    const u=t-lag, turn=smooth(1.05,2.8,u);
    return [id, -10.7+4.86*u, -2.39+.34*u+.54*turn-lag*1.59, z+u*.46,
      size,1.49-.16*turn,-.075-.15*sin(turn*PI),-.16+.94*sin(turn*PI),.92-.39*turn];
  };
  screenFleet(stage,[path(3,0,-7.2,.59),path(4,.29,-7.91,.48)]);
}

function carrier(t,q) {
  const evade=smooth(.28,3.94,t);
  // The engine hit drops the stern and rolls the near flank away. The
  // surviving drives correct slowly, still fighting the roll at midships.
  const age=t-bayInterceptions[1];
  const stern=smooth(0,.17,age)*(1-.79*smooth(.17,1.34,age));
  const jolt=smooth(bayInterceptions[2],3.28,t);
  const dive=smooth(bayInterceptions[3],4.06,t);
  return [1.53-.27*q+.34*jolt,1.54+.79*evade-.16*stern-.22*jolt-.48*dive,-.1+.6*q,3.92,
    1.74-.51*evade+.13*jolt+.09*stern,.16-.41*evade+.42*dive-.17*stern,
    .03-.76*evade+.21*jolt+.57*stern];
}

function cover(t,q) {
  // Breakwater loses lateral speed at contact. Kick the near rail down,
  // then let the whole ship keep falling out of the line of fire.
  const age=t-bayInterceptions[0];
  const kick=smooth(0,.34,age);
  const drift=Math.max(0,age);
  const bank=kick*(1-.42*smooth(.37,.84,age));
  return [-1.56-4.2*t+2.32*drift,1.49+.64*t-.43*kick-1.37*drift,
    2.09-1.5*t-.24*kick,1.04,-3.44-.44*q-.23*kick,.12+.14*q+.19*bank,
    -.35+.28*q+.68*bank];
}

// First contact clips the lower aft bell. The others run from engine to bow
// along Meridian's near ribs, measured on the normalized carrier mesh.
const contacts=[[.11,-.204,1.59],[-.05,.02,-.2],[-.065,-.027,.04],[-.083,-.045,.24]];
function surfaceAt(i,t,q) {
  const [x,y,z,r,yaw,pitch,bank]=(i ? carrier : cover)(t,q);
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,bank,'YXZ'));
  const point=new T.Vector3(...contacts[i]);
  if(i) point.y+=deflection(point.z,t);
  point.multiplyScalar(r).applyQuaternion(rotation).add(new T.Vector3(x,y,z));
  rotation.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-PI/2));
  return {point,rotation};
}

// The missile mesh pivots at its centre. Direct its nose (0.75 local
// units up the shaft) to contact, then replace it with the flash.
function incoming(stage,i,tip,speed,size) {
  const direction=speed.clone().normalize();
  const center=tip.clone().addScaledVector(direction,-.75*size);
  const round=stage.put('incoming'+i,missile,center.x,center.y,center.z,size);
  round.fly(stage.t+i);
  round.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction);
  round.rotateY(stage.t*(2.8+.51*i));
}

function protect(stage) {
  const {t,p,q,put}=stage;
  const trail=put('approach-light',()=>new T.PointLight(0xff9342,0,2.3,2));
  trail.intensity=0;
  const bounce=put('shield-bounce',()=>new T.PointLight(0xff802d,0,2.7,2));
  bounce.intensity=0;
  for(const [i,at] of bayInterceptions.entries()){
    const age=t-at;
    if(i && age<(i===2 ? -.93 : -.4))continue;
    // Aim at the socket's future position, freeze the ejection point,
    // and track only the torn hull after contact. Retakes can seek here.
    if(age<0){
      const speed=i===0 ? new T.Vector3(-6.2,2.9,-1.52)
        : i===2 ? new T.Vector3(5.5,-1.78,-1.6) : new T.Vector3(6.7+i*.72,-6.42+i*.73,-2.32);
      // At the cut, track the round relative to the moving aft bell.
      // Its closing velocity excludes Breakwater's lateral drift.
      const tip=i===0 ? surfaceAt(0,t,q).point.addScaledVector(new T.Vector3(-2,2.26,-.02),age)
        : surfaceAt(i,at,pose(at*p/t)).point.addScaledVector(speed,age);
      incoming(stage,i,tip,speed,i===0 ? .55 : .51);
      trail.position.copy(tip).addScaledVector(speed.normalize(),-.74);
      trail.intensity=6*smooth(-.34,-.02,age);
      continue;
    }
    const origin=surfaceAt(i,at,pose(at*p/t)).point;
    const {point,rotation}=surfaceAt(i,t,q);
    const hit=put('wound'+i,st=>hitEffect(st,i),origin.x,origin.y,origin.z);
    const flare=hit.detonate(age,point.clone().sub(origin),rotation,bounce);
    stage.camera.position.x+=.046*flare*sin(74*t);
    stage.camera.rotateZ(.008*flare*sin(52*t));
  }
}

const spaceShots = new Set(['b-black','b-guns','b-impact','b-truth','b-eye','b-counter','b-sweep','b-launch','b-climb','b-handoff']);
export function exterior(stage,set,shot) {
  // The same family seen twice through Sen's camera. Keep the score on
  // the speaking actor's clock while the ramp gets its own local time.
  const witness = shot === 'b-witness', recognise = shot === 'b-recognise';
  if (witness || recognise) {
    stage.shot = shot = witness ? 'b-truth' : 'b-eye';
    stage.q = witness ? (stage.t - dockReverse) * 24 / 35 : (stage.t - minaReverse) * 24 / 15;
    stage.t = witness ? 1.32 * stage.q : 4.08 + 0.625 * stage.q;
  }
  if(!spaceShots.has(shot))return false;
  const {t,q,put,travel} = stage;
  set.orbit([.08,.29,.52],[-.39,.117,-1],[.12,-.825,-.553]);
  stage.light(0xffdbb6,3.23,1.85,-.78,.44,-.59);
  stage.fill.intensity=.39;
  stage.rim.color.setHex(0x8bcfff);
  put('bay-moon',moon,9.1,4.65,-38,7.46).signal(.13);
  if(['b-counter','b-sweep','b-launch','b-climb'].includes(shot)) {
    stage.light(0xffc498,3.95,2.62,-.81,.61,.24);
    stage.rim.color.setHex(0x73dbff);
    stage.fill.color.setHex(0x729edc);
    stage.fill.intensity=.48;
  }
  if (shot !== 'b-truth' && shot !== 'b-eye') orbitalDust(stage, shot);
  const port=()=>put('highline', dock);
  const ship=(x,y,z,r,yaw,pitch,bank)=>put('breakwater',batteries,x,y,z,r,yaw,pitch,bank).animate(t);
  const shrapnel=()=>put('debris',debrisField,0,0,.09,1.07).tumble(t);
  const flames=()=>{
    for(let i=0;i<3;i++)put('fires'+i,scar,-2.85+.94*i,-.19,2.61,.55-i*.07,0,-.39,.05*i).burn(t+3+i);
  };
  switch(shot){
    case 'b-black':
      port();flight(stage,0);
      stage.ship(1,t,2.1-q,1.86,-1.9,5.9,-1.17,.037,.12);
      ship(-3.6+q,.84,6.1,1.68,-1.89,.03,-.16);
      travel([-6,2.8,9.8,-2,.76,2,-.12,40],[-1.3,3.9,8.8,1.1,.37,.3,.038,39]);
      break;
    case 'b-guns':
      ship(.2+.72*q,.37-.55*q,-.8,2.3,-1.83,-.17,-.13);
      stage.boat(2,t,-3.86,1.99,-6.2,3.32,1.39,.16,.04);
      // The rear screen gives the outgoing guns an understandable owner and
      // makes the lonely port feel like a battlefield rather than a diorama.
      screenFleet(stage, [
        [3, -3.42 + 1.04 * q, 1.18 + 0.18 * q, -4.92, 0.78, 1.61, 0.06, 0.18, 0.84],
        [4, 2.84 - 0.71 * q, 1.74 - 0.12 * q, -7.24, 0.54, -1.69, 0.02, -0.12, 0.62],
        [5, 4.33 - 1.12 * q, 0.75 + 0.16 * q, -8.96, 0.37, -1.56, 0.01, -0.06, 0.42],
      ]);
      travel([3.47,1.88,6.43,.26,.1,-.3,.07,37],[.67,1.35,4.17,1.12,-.18,-.71,-.09,40]);
      for(const [i,at] of [.43,1.31,2.07,2.79].entries()){
        const d=t-at;
        if(d<0||d>1.1)continue;
        const x=-1.51+i*.87+.72*q,y=.49-.55*q-.03*i;
        put('launch'+i,missile,x+8*d,y-6.42*d,.52-2.32*d,.57).fly(t);
        strike(stage,i,x,y,.44,d*4,.35);
        muzzleLight(stage,x,y,.44,d);
      }
      break;
    case 'b-impact':
      port();flight(stage,0);shrapnel();
      // Keep Vale's ship in the same left-hand territory after the firing
      // cut. It hangs back while the impacts move down the civilian pier.
      ship(-3.76 + 1.08 * q, 1.16 + 0.26 * q, -4.36, 0.79, -1.56, -0.02, 0.12);
      screenFleet(stage, [
        [3, -5.2 + 0.9 * q, 1.95, -8.84, 0.51, 1.68, 0.04, 0.13, 0.71],
        [4, 3.12 - 0.72 * q, 2.44 - 0.21 * q, -9.72, 0.39, -1.61, 0.02, -0.08, 0.49],
      ]);
      travel([4.1,2.44,7.1,-1.07,-.04,1.01,-.19,36],[.47,1.3,4.37,-1.4,.11,1.1,.07,39]);
      for(const [i,at] of [.18,1.12,2.44,3.03].entries()){
        const x=-2.85+i*.94,age=t-at;
        rocket(stage,i,x,-.06,2.22,age,.34);
        strike(stage,i,x,-.06,2.22,age,.8);
        if(age>=0){
          put('fires'+i,scar,x,-.2,2.61,.59,0,-.39).burn(age);
          put('quay-return',()=>new T.PointLight(0xff7631,0,3.7,2),
            x,.38,2.45).intensity=21*Math.exp(-5*age)+.73+.24*sin(24*age);
        }
      }
      break;
    case 'b-truth': {
      // A family in the Serein launch cradle, seen at a child's eye level.
      // The escort crosses behind them and catches a round in their place.
      put('ramp',airlock);
      put('highline',dock,0,-1.36,-5.34,1.2);
      const strikeLight = smooth(1.39,1.55,t)*(1-smooth(1.6,2.24,t));
      stage.light(0xffad76,1.75+4.8*strikeLight,2.03,-.59,.49,.46);
      shelter(stage, false);
      stage.ship(1,t,1.27-q*2.76,2.28-q*.24,-6.12,9.26,1.37,.022,-.29+.55*q);
      if (witness) {
        travel([-.82,1.42,3.23,-.09,.79,-.53,.044,34],[-.57,1.07,2.22,-.04,.86,-.48,.011,32]);
        stage.focus(3.82-1.06*q,1.8);
        break;
      }
      travel([.53,.59,1.32,-.16,.807,-.57,.038,47],[.86,.9,2.48,-.21,.95,-.62,-.037,41]);
      stage.focus(2.14+1.09*q,1.38);
      for (let i=0;i<3;i++) {
        const dt=t-1.45-.36*i, x=1.68-.61*i;
        rocket(stage,i,x,2.25,-4.8,dt,.49);
        strike(stage,i,x,2.25,-4.8,dt,.68+.18*i);
      }
      break;
    }
    case 'b-eye': {
      put('ramp',airlock);
      put('highline',dock,0,-1.36,-5.34,1.2);
      const flash=Math.exp(-Math.max(0,t-1.2)*3.76)*smooth(1.07,1.21,t);
      stage.light(0xffc990,2.03+flash*6,2.28,-.63,.33,.59);
      const child = shelter(stage, true);
      const flare=put('airlock-flash',st=>{
        const view=new T.Group();
        view.spark=st.lamp(view,-.83,1.3,-1.65,true,3.68);
        view.spark.material.color.setHex(0xff921f);
        return view;
      });
      flare.spark.material.opacity=flash;
      stage.ship(1,t,-1.43-q*2.4,2.46,-6.12,9.26,1.37,.022,.26);
      if (recognise) {
        travel([.33,.83,.43,.119,.827,-.4,-.013,22],[.29,.831,.34,.119,.833,-.4,-.021,21]);
        child.fixate(stage.camera.position, 1);
        stage.focus(.81-.09*q,3.1);
        break;
      }
      // Let the escort cross the top of the frame in the flash. Push
      // right through the guard's arm to Mina as she opens her eyes.
      const push = smooth(1.34,3.91,t);
      travel([.72,1.14,1.48,-.06,1.01,-.47,.033,39],[.43,.76,.57,.118,.806,-.398,-.017,21], .24*q + .76*push);
      child.fixate(stage.camera.position, smooth(2.56, 2.85, t) - smooth(3.41, 3.52, t));
      const hud=put('sen-lens',lens);
      const d=.68;
      hud.position.copy(stage.camera.position).addScaledVector(stage.camera.getWorldDirection(new T.Vector3()),d);
      hud.quaternion.copy(stage.camera.quaternion);
      hud.scale.setScalar(d*Math.tan(stage.camera.fov*PI/360)*6);
      stage.focus(2.08 - 1.08 * (.24*q + .76*push),2.12);
      break;
    }
    case 'b-counter':
      set.orbit([.19,.46,.78],[-.56,.21,-1],[.16,-.89,-.41]);
      put('bay-moon',moon).visible=false;
      stage.light(0xffb36a, 4.23, 4.78, -0.72, 0.33, 0.37);
      stage.fill.intensity = 0.18;
      ship(...bank(q));
      travel([-2.13,1.78,5.32,.24,.38,-.33,.13,37],[1.48,2.04,6.32,-.61,.61,-.29,-.19,35]);
      broadside(stage);
      // Carry the interceptor up and left into the next angle.
      if(t>3.22){
        const speed=new T.Vector3(-6.2,2.9,-1.52);
        incoming(stage,0,new T.Vector3(.62,-.23,1.32).addScaledVector(speed,t-4),speed,.52);
      }
      break;
    case 'b-sweep': {
      set.orbit([.19,.46,.78],[-.56,.21,-1],[.23,-.806,-.554]);
      put('bay-moon',moon).visible=false;
      stage.light(0xffb877,6.34,5.16,-.85,.48,.24);
      stage.fill.intensity=.26;
      pickets(stage);
      put('wounded-meridian',woundedCarrier,...carrier(t,q)).bend(t);
      ship(...cover(t,q));
      // Pan with the broadside round, then hold through the recoil.
      const follow=.54*q+.46*smooth(1.54,2.59,t);
      const roll=.08*smooth(.42,1.19,t)-.13*smooth(2.45,3.61,t);
      travel([-.82,1.83,6.63,-1.03,1.4,.62,-.13+roll,38],[-1.21,1.65,5.27,1.44,1.84,.61,.04+roll,31],follow);
      protect(stage);
      break;
    }
    case 'b-launch': {
      port();flight(stage,t*.55,.118);flames();
      shrapnel();
      // Stay astern of one tender through ignition. The launch pad slips
      // away in the lower third, then the other five form up alongside.
      const f=Math.max(0,t*.55-3*.118), a=f*f*1.46;
      stage.look(-3.86+a-.53*q,.67+a*.49+.88*q,1.38+2.29*q,-2.31+a+.74*q,.16+a*.49,.72,.14-.39*q,32+13*q);
      stage.focus(1.97+q*1.83,1.6+q*3.6);
      break;
    }
    case 'b-climb':
      shrapnel();
      ship(-1.9+q*4.64,-1.04+q*2.29,-1.12,1.19,-1.61,.05,.32+.41*q);
      for(let i=0;i<6;i++)put('evac'+i,tenders[i],(i%3-1)*2.5+t*1.3-3.23,(i<3?-1.22:.12)+t*.47,-4+i%3,.99,0,0,.3).throttle(1,t+i);
      // Once the tenders clear the quay, the fleet fans around them. The
      // screen ships hold a wider, slower climb so the civilian formation
      // remains the visual priority.
      screenFleet(stage, [
        [3, -5.34 + 1.43 * q, 2.09 + 1.3 * q, -10.72, 0.53, 1.48, 0.05, 0.22, 0.74],
        [4, 4.81 - 1.58 * q, 2.7 + 1.12 * q, -12.33, 0.46, -1.66, 0.02, -0.18, 0.67],
        [5, -0.13 + 0.4 * q, 4.13 + 1.42 * q, -16.48, 0.31, 1.62, 0.01, 0.06, 0.49],
      ]);
      travel([-2.47,.35,4.68,-.97,-.28,-.53,-.14,37],[1.57,1.15,4.47,1.39,.72,-.53,.16,44]);
      break;
    case 'b-handoff':
      port();flames();
      stage.ship(1,t,-1.83-1.15*q,1.83,.64,5.18,-1.52,-.02,.1);
      for(let i=0;i<6;i++)put('evac'+i,tenders[i],(i%3-1)*2.5+1.33+t*.83,(i<3?1.11:2.17)+t*.45,-1+i%3,1.08,0,0,.47).throttle(1,t+i);
      travel([-2.79,4.9,9.7,0,.64,.04,.12,39],[4.46,8.02,15.18,1.23,1.33,-.1,-.08,41]);
      break;
  }
  return true;
}
