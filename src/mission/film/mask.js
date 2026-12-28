// Each face is a stack of pressed shells. All dimensions below are millimetres
// in the neck frame. A scored edge has a bright rolled lip, a cut land and a
// dark return, so seams hold up when the hearing camera grazes the face.
import { parts, group, hands, ink, steel, iron, brass, silver } from './workshop.js';
const T = globalThis.THREE;
const carbon = 0x101622, gun = 0x374653, slate = 0x566576, nickel = 0x94a8af, seal = 0x080e18;
const crests = {
  vale: { paint: 0x285071, tip: [174, 318, -139], blade: 0x859baa, n: 3 },
  sen:  { paint: 0x9e4d20, tip: [157, 233, -226], blade: 0xc39769, n: 2 },
  voss: { paint: 0x77232f, tip: [188, 339, -46], blade: 0x996063, n: 4 },
  dock: { paint: 0x266266, tip: [163, 204, -172], blade: 0x74979a, n: 1 },
};
const vector = ([x, y, z]) => new T.Vector3(x, y, z);
const normal = (a, b, c) => b.clone().sub(a).cross(c.clone().sub(a)).normalize();

function forge(batch, sign) {
  const point = ([x,y,z]) => [x*sign*.001,y*.001,z*.001];
  function line(c, a, b, r, tip = r, steps = 8) {
    batch.rod(c,point(a),point(b),r*.001,tip*.001,steps);
  }
  function plate(c, axis, p, depth = 5, bevel = 1.4, metal = 0.4) {
    const q = p.map(a => vector(point(a)));
    const out = vector(point(axis)).normalize();
    const mid = q.reduce((v,a) => v.add(a), new T.Vector3()).divideScalar(q.length);
    const facing = q.reduce((n,a,i) => n.add(normal(mid,a,q[(i+1)%q.length])),new T.Vector3());
    if (facing.dot(out)<0) q.reverse();
    const positions = [], normals = [];
    function tri(a,b,d) {
      const n = normal(a,b,d);
      for (const v of [a,b,d]) {
        positions.push(...v.toArray());
        normals.push(...n.toArray());
      }
    }
    const inside = q.map(a => a.clone().addScaledVector(out,-depth*.001));
    const lip = q.map(a => a.clone().addScaledVector(out, -bevel*.0008));
    const face = q.map((a,i) => {
      const toward = shift => q[(i+shift+q.length)%q.length].clone().sub(a).normalize();
      const along = toward(-1), across = toward(1);
      return a.clone().addScaledVector(along.add(across).normalize(),Math.min(a.distanceTo(mid)*.27,.00145*bevel));
    });
    const back = mid.clone().addScaledVector(out,-depth*.001);
    for(let i=0;i<q.length;i++){
      const j=(i+1)%q.length;
      tri(mid,face[i],face[j]);
      if (bevel) {
        tri(face[i],lip[i],lip[j]); tri(lip[j],face[j],face[i]);
      }
      tri(lip[i],inside[i],inside[j]); tri(inside[j],lip[j],lip[i]);
      tri(back,inside[j],inside[i]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions,3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normals,3));
    batch.add(g,c,0,0,0,null,1,1,1,metal);
  }
  return { plate,line,point };
}

export function helmet(stage, parent, role, color, light) {
  const head = group(parent,0,.569,0), batch = parts(stage);
  head.scale.set(.80,.86,.8);
  head.position.y+=.022;
  head.name = role+' / cranial gimbal';
  const {paint,tip,blade,n} = crests[role];
  const voss = role === 'voss', sen = role === 'sen', vale = role === 'vale';
  batch.loft(carbon,[
    [-.04,.066,.064,-.026],[.014,.073,.076,-.021],[.063,.107,.113,-.013],
    [.139,.126,.14,-.007],[.205,.115,.125,-.015],[.251,.074,.078,-.014],[.262,.002,.002,-.02]
  ],32,.38);
  for (const s of hands) {
    const {plate:P,line:L,point} = forge(batch,s);
    // The crown divides at the sagittal groove. Shoulder to forehead, the
    // curved dome is interrupted by three overlapping rows of sloping armour.
    const F=[0,0,1], B=[0,0,-1], R=[1,0,0], A=[.48,.23,.86];
    P(gun,[0,1,0],[[1,255,77],[74,239,76],[95,238,11],[76,254,-84],[0,273,-134]],17,2.2);
    P(slate,[.3,.7,.8],[[1,182,160],[55,188,146],[76,224,107],[71,247,69],[2,267,83]],16,2.3);
    P(gun,[.8,.72,.1],[[78,225,103],[121,192,75],[136,194,-20],[110,225,-100],[71,259,-89],[75,251,68]],18,2);
    P(nickel,[.75,.71,.1],[[78,239,77],[104,221,42],[127,209,-23],[116,205,48],[90,219,85]],5,1.2,.69);
    P(iron,[.25,.72,-.6],[[1,269,-125],[72,253,-87],[111,223,-105],[86,179,-160],[0,179,-180]],14,2);
    P(slate,[.62,.1,-.85],[[9,178,-181],[90,176,-161],[120,158,-116],[98,108,-152],[37,85,-175],[9,95,-177]],18);
    P(gun,[.36,0,-1],[[0,94,-163],[81,111,-156],[91,72,-143],[49,27,-165],[3,17,-169]],17);
    for (let i=0;i<5;i++) {
      const y=155-10*i;
      L(ink,[13,y,-181],[64,y+5,-172],3);
      L(i===2?light:steel,[14,y+2,-183],[41,y+5,-178],1.05);
    }
    // Narrow sloping socket, with the emitter buried behind a metal brow.
    P(seal,A,[[0,175,171],[70,202,144],[121,191,86],[120,115,87],[77,84,141],[2,101,161]],27,1);
    P(ink,F,[[0,154,171],[64,173,154],[96,160,128],[68,103,145],[3,97,168]],9);
    P(iron,F,[[9,131,178],[91,162,138],[116,161,117],[89,130,140],[34,112,169]],7,1);
    const eye = voss ? -0xff0c12 : sen ? -0xff5107 : vale ? -0x00bbff : -0x00faac;
    P(seal,F,[[10,133,181],[91,163,142],[117,161,122],[76,118,156],[34,110,173]],5,1,.72);
    const gap = voss?5:0;
    P(eye,F,[[27,129,178],[70,146,155],[88,151,146],[70,137-gap,155],[47,127-gap,170]],2,.38,0);
    L(eye,[79,145,151],[110,161,127],1.15,.35);
    for(let i=0;i<3;i++){
      L(eye,[85+i*6,137+i*3,147-i*4],[86+i*6,140+i*3,147-i*4],1);
    }
    P(slate,A,[[2,148,190],[54,180,167],[92,190,141],[127,176,84],[112,172,121],[24,140,184]],12,1.7);
    P(gun,[.37,.63,.81],[[1,150,191],[1,185,164],[57,192,147],[77,223,104],[104,205,95],[102,186,144],[52,174,173]],9,1.8);
    P(paint,[.15,.53,1],[[2,153,193],[2,212,151],[18,223,137],[22,180,178]],4);
    P(blade,A,[[9,150,195],[49,173,177],[104,187,147],[89,178,154],[34,154,184]],6,1.2,.59);
    P(steel,[.26,.6,.94],[[2,210,153],[1,255,107],[25,240,119],[22,221,138]],7);
    // Beaked maxilla, cheekbone and suspended jaw leave gaps for the dark
    // servo stack. The pointed chin projects forward of the throat when bowed.
    P(seal,F,[[0,145,191],[23,112,182],[19,87,198],[0,74,201]],9);
    P(gun,A,[[6,90,199],[21,113,190],[44,94,176],[46,66,184],[14,46,205],[0,64,211]],9);
    P(steel,F,[[0,82,210],[15,72,207],[22,58,209],[8,34,205],[0,27,205]],6);
    for(let i=0;i<3;i++) L(ink,[4+i*5,65,212-i*.4],[4+i*5,42+i*4,209],1.28);
    P(ink,[.24,.66,1],[[2,155,194],[1,227,144],[23,220,143],[25,180,172]],7);
    if(vale || voss){
      P(slate,[.32,.37,1],[[1,163,197],[3,225,159],[26,244,140],[33,224,155],[23,190,180]],7);
      P(eye,F,[[1,169,198],[2,215,170],[6,211,172],[5,174,197]],2,.3);
      L(eye,[4,171,197],[32,182,185],1.65,.52);
    }else{
      L(blade,[4,188,178],[12,228,149],2.6,1);
    }
    P(gun,A,[[41,189,167],[63,202,148],[65,217,130],[48,226,133],[32,205,158]],5,.7);
    for(let i=0;i<4;i++)L(ink,[37+i*2,199+i*5,166-i*4],[50+i*3,197+i*4,161-i*5],1.18);
    for(let i=0;i<3;i++){
      const x=80+i*7;
      L(silver,[x,76+i*7,156-i*4],[x+6,79+i*7,150-i*5],.51);
    }
    P(iron,F,[[0,70,212],[32,87,192],[50,53,170],[24,4,173],[0,-5,185]],11);
    P(sen?paint:gun,F,[[1,56,213],[19,51,203],[16,15,191],[8,1,186],[1,-4,188]],6);
    P(carbon,A,[[19,119,178],[91,133,132],[100,83,104],[45,22,167],[29,50,185]],14);
    P(steel,A,[[32,114,175],[62,124,156],[115,147,111],[94,111,143],[73,93,154],[50,60,173]],9,1.3);
    P(nickel,A,[[35,112,176],[90,132,146],[79,121,154],[42,99,177]],4,.8,.62);
    P(iron,[.86,0,.62],[[61,60,156],[100,105,141],[125,140,100],[122,95,99],[78,29,132],[51,4,156]],18);
    P(gun,[.9,-.22,.4],[[57,11,151],[101,69,126],[129,83,76],[121,39,64],[83,-4,112],[46,-16,159]],13,1.6);
    P(paint,[.9,0,.4],[[82,31,140],[110,67,123],[119,70,106],[107,41,122],[73,5,151]],6);
    for(let j=0;j<4;j++){
      const y=76-j*8;
      L(ink,[26,y,200-j*2],[49,y+11,179-j],2.45);
      L(j===0?brass:steel,[28,y-1,199-j*2],[48,y+9,181-j],.86);
    }
    for(const [x,y,z] of [[75,108,160],[94,175,156],[20,186,177],[81,19,144]]) {
      L(ink,[x-3,y,z-5],[x,y,z],3.4,3.2,10);
      L(silver,[x,y,z],[x+.4,y,z+.8],1.7,1.6,6);
    }
    // Actuator cheek tendons, overlapping temple blades and directional
    // receivers sweep behind the ear. Each silhouette has a different rake.
    for(let i=0;i<3;i++){
      batch.hose(i===1?steel:ink,[[104,86,53],[89,44,53-13*i],[65,19,16-12*i],[65,-28,-4-13*i]].map(point),.006,9);
      L(i===0?brass:steel,[82,28,40-13*i],[74,19,30-13*i],7,6);
    }
    L(ink,[103,123,15],[138,123,15],56,48,12);
    L(steel,[132,123,15],[141,123,15],39,35,16);
    L(carbon,[141,123,15],[144,123,15],32,32,16);
    P(gun,R,[[147,87,50],[132,111,103],[128,169,109],[143,205,17],[146,169,-86],[143,101,-43]],15,2.3);
    P(paint,R,[[144,151,81],[146,183,51],[153,215,-46],[151,178,-32]],7);
    P(slate,R,[[130,56,5],[145,109,22],[146,138,-82],[113,70,-159],[87,15,-119]],16,2);
    P(iron,R,[[139,167,-33],[101,222,-95],[118,140,-137],[132,93,-92]],13);
    P(blade,R,[[143,138,40],[134,196,24],tip,[159,172,-54]],12,1.45,.57);
    P(gun,R,[[147,138,40],[162,175,-54],tip,[157,225,-19],[155,184,24]],8);
    if (vale || voss) {
      const wing = voss?[229,264,-136]:[179,240,-214];
      P(iron,R,[[150,129,-13],[152,184,-55],wing,[145,117,-116]],11);
      L(slate,[158,177,-62],wing,2.6,.45);
    }
    if(sen) {
      P(gun,R,[[140,114,-69],[139,146,-114],[159,166,-213],[145,94,-150]],12);
      L(steel,[139,148,-95],[159,166,-212],2,.3);
    }
    for(let i=0;i<n;i++) L(i===0?eye:blade,[153,117+i*7,17],[154,120+i*7,-21],1.6,1);
    for(let i=0;i<4;i++) L(iron,[143,108-i*7,-64],[137,120-i*7,-105],2.8);
    L(ink,[127,138,66],[151,138,66],14,12,10);
    L(brass,[151,138,66],[153,138,66],9,8,12);
    L(carbon,[153,138,66],[155,138,66],6.8,7,8);
    L(eye,[155,138,66],[156,138,66],3.4,2.4);
    if (s===(sen?1:-1)) {
      L(iron,[127,186,-59],[131,241,-103],7,5);
      L(nickel,[131,241,-103],[136,sen?279:309,-146],2,.6);
    }
  }
  // The main frame and pump seals stay behind the mask and remain attached
  // through the full range of flexion in the hearing and hull shots.
  for(let i=0;i<5;i++) batch.tube(i%2?iron:ink,0,-.01*i,-.018,.075+.002*i,.009,.073,null,12);
  batch.build(head);
  return head;
}
