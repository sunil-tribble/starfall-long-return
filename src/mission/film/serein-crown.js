import { parts, hands } from './workshop.js';

// A continuation of the shell ribs around Voss's bridge. Sections follow
// the helmet surface in local millimetres, leaving the amber lenses clear.
export function crest(stage, crown) {
  const b = parts(stage);
  const jaws = [], brows = [];
  const shell = 0x7e3735, horn = 0xbc8964, root = 0x351825, line = -0xff5924;
  for (const side of hands) {
    let panel = b;
    const blade = (c, rings) => panel.loft(c, rings.map(([y,x,z,w,d]) =>
      [y/1000,w/1000,d/1000,z/1000,side*x/1000]), 24, 0.32);
    const vein = (c, r, pts) => panel.hose(c, pts.map(([x,y,z])=>[side*x/1000,y/1000,z/1000]), r/1000, 24);
    // Sweep the temple into three backward-growing, nested lamellae.
    for (let j=0; j<3; j++) {
      const x = 97 + j*15, z = 37 - j*42;
      const h = 234 - j*33;
      blade(j ? root : shell, [
        [14, x-15,z,2,4],[38,x-7,z,21,44],[79,x,z,29,53],[110,x+4,z-5,24,51],
        [h*.69+8,x+11,z-39,16,35],[h*.89,x+18,z-96,7,21],[h,x+21,z-152,0.1,0.1],
      ]);
      vein(j ? 0x9e5944 : horn, 3.8-j*.56, [[x-1,51,z+42],[x+11,93,z+48],[x+16,h*.69+7,z-5],[x+20,h*.89,z-78],[x+21,h-2,z-148]]);
      vein(line,1.8,[[x+8,57,z+32],[x+19,86,z+35],[x+21,110,z+26],[x+20,h*.7,z-22]]);
    }
    panel = parts(stage);
    blade(shell, [[82,35,142,2,1],[94,46,131,33,26],[114,54,115,41,36],[147,59,78,36,49],[171,62,26,26,56],[189,62,-25,14,39],[208,61,-121,.1,.1]]);
    vein(horn,4.1,[[19,91,161],[45,102,153],[75,123,132],[87,144,99],[84,168,51],[72,190,-24]]);
    vein(line,1.45,[[17,98,162],[43,113,154],[67,131,135],[77,146,107]]);
    const arch = panel.build(crown);
    arch.name = 'Voss / arch ' + side;
    brows.push(arch);
    panel = b;
    // A pale crescent cups each jaw hinge. Its free tip sweeps past the
    // mouthpiece, giving the captain a different profile from a dock worker.
    const jaw = parts(stage);
    jaw.loft(horn, [
      [-89,41,183,.15,.15],[-68,61,170,6,10],[-37,72,148,11,15],[-10,77,123,15,21],
      [19,84,94,18,30],[49,89,68,12,19],[58,94,56,1,1],
    ].map(([y,x,z,w,d]) => [(y-30)/1000,w/1000,d/1000,(z-81)/1000,side*(x-87)/1000]), 24, 0.32);
    const crescent = jaw.build(crown, side*.087, .03, .081);
    crescent.name = 'Voss / mandible ' + side;
    jaws.push(crescent);
    for (let i=0;i<4;i++) {
      const y=40-13*i;
      vein(i===1?line:root, i===1?1.45:3.7,[[53,y,126+i*4],[73,y-4,114+i*5],[86,y+6,93+i*5],[106,y+22,53]]);
    }
  }
  b.loft(0xc48155, [[.055,.001,.002,.16],[.09,.011,.012,.157],[.14,.018,.026,.129],
    [.167,.021,.039,.087],[.181,.015,.058,.026],[.194,.008,.039,-.039],[.213,.0002,.0002,-.132]], 28, .45);
  const mesh = b.build(crown);
  mesh.name = 'Voss / ribbed mantle';
  // The ivory crescents rotate out of the jaw's way. Their tips draw back
  // in under the mouthpiece on a pursed vowel, even at full projection.
  return (open, round, flare, lift, bias, pinch, twist, frication, slope) => {
    brows.forEach((arch, i) => {
      const up = lift + hands[i]*bias - .34*flare;
      arch.rotation.set(-.064*up - .028*slope, -.025*up*hands[i], hands[i]*(.096*slope - .08*up));
    });
    // The outer crescents can draw in before a reply. An uneven
    // contraction reads in profile while the central jaw stays sealed.
    jaws.forEach((jaw, i) => {
      const side = hands[i], clench = pinch + side * twist;
      jaw.rotation.set(.09*open - .045*flare + .065*clench,
        side*(.17*open + .08*flare - .12*round - .078*clench + .055*frication),
        side*(.09*flare - .061*clench));
    });
  };
}
