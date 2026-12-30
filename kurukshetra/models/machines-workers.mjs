import { X,Y,Z,O,sides,pi,group,joint,mul,add,mix,poly } from './machines-forge.mjs';
import { legs } from './machines-legs.mjs';
import {crown,louvres} from './machines-die.mjs';
import { tread } from './machines-track.mjs';

const T=globalThis.THREE;

function ore(f,g,o,r,i) {
  const {p,mid,hi}=f;
  const crystal=group(g,o,[.32*Math.cos(i*1.3),i*.359,.367*Math.sin(i*2.121)]);
  crystal.scale.setScalar(r);
  const n=hi?7:5;
  const facet=(k,t,y)=>[Math.cos(2*pi*k/n)*t,y,Math.sin(2*pi*k/n)*t];
  const frost=[],light=[],dark=[];
  // Both faces of a fractured ridge need the same split point, independent
  // of winding. The midpoint supplies a stable seed for the cut and lift.
  function cleave(a,b,depth) {
    const [x,y,z]=mul(add(a,b),.5);
    const t=Math.sin(73*x+81*y+54*z);
    const j=a[1]===b[1]?a[0]-b[0]:a[1]-b[1];
    return mul(mix(a,b,.5+.112*t*Math.sign(j)),1+(.31+t)*depth*.021);
  }
  let seed=i;
  function chip(a,b,c,depth) {
    if(!depth) {
      const v=Math.cos(19.183*++seed);
      (v<-.996?frost:v<-.873?light:dark).push(...a,...b,...c);
      return;
    }
    const u=cleave(a,b,depth),v=cleave(b,c,depth),w=cleave(c,a,depth);
    chip(a,u,w,depth-1); chip(b,v,u,depth-1);
    chip(c,w,v,depth-1); chip(u,v,w,depth-1);
  }
  const depth=hi?(r>.2?3:1):mid&&r>.2?1:0;
  for(let j=0;j<n;j++) {
    const a=facet(j,1,.07),b=facet(j+1,1,.07);
    const c=facet(j+.18,.77,.629+.18*Math.sin(j+i)),d=facet(j+1.18,.77,.629+.18*Math.sin((j+1)%n+i));
    chip(a,b,[0,-1.038,0],depth);
    chip(a,c,b,depth);
    chip(c,d,b,depth);
    chip(c,[.13,1.46,-.142],d,depth);
  }
  // Shade the cloudy foot of the crystal and let the fractured tips
  // brighten. Each fracture inherits its own facet normal in the bake.
  for(const [corners,material] of [[frost,p.ice],[light,p.gem],[dark,p.ore]]) {
    if(!corners.length)continue;
    const {geometry}=poly(crystal,corners,material);
    if(!hi)continue;
    const color=new Float32Array(corners.length);
    for(let j=0;j<corners.length;j+=3){
      const y=corners[j+1], stratum=.5+.5*Math.sin(8*y+2*corners[j]+i);
      const clarity=.313+.638*(y+1)/2.46+.137*stratum;
      color[j]=clarity*(.331+stratum*.69);
      color[j+1]=clarity*(.869+y*.225);
      color[j+2]=.36+.77*clarity;
    }
    geometry.setAttribute('color',new T.BufferAttribute(color,3));
  }
  if(hi) for(let j=0;j<4;j++) {
    const part=group(crystal,facet(j*2,.668,.166),[j*.61,0,.414]);
    const vein=j%2?p.gem:p.ore;
    f.cyl(part,[0,-.073,0],Y,.28,.961,vein,5,.241);
    f.cyl(part,[0,.524,0],Y,.241,.233,j%3?vein:p.gem,5,.018);
  }
}


function skip(f,b){
  const {hi,mid,p,k,block,cyl,loft}=f;
  const g=joint(b,k?[0,-.267,-.743]:[0,.718,-.263]);
  g.name='Ore skip';
  f.tick((t,m,a)=>{g.rotation.x=k?.357-.317*a:.026*Math.cos(t*3)*m+.067*a;});
  const w=k?.667:.553,l=k?.964:.337;
  loft(g,[[-1.32*l,.069,w*1.631,.275],[-1.07*l,0,w*2.02,.246],[.54*l,0,w*2.04,.262],[.694*l,.098,w*1.79,.218]],p.iron);
  for(const s of sides){
    block(g,[s*w,.196,-l*.251],[.09,.461,1.879*l],p.steel);
    block(g,[s*w,.428,-l*.245],[.118,.066,1.913*l],p.trim);
    if(mid) {
      for(const z of [-1.09,-.244,.572]){
        const brace=group(g,[s*w,.208,z*l]);
        block(brace,O,[.153,.516,.119],p.bronze);
        if(hi)for(const h of sides)cyl(brace,[s*.085,h*.194,0],X,.031,.021,p.bright,6);
      }
      if(k) f.ram(g,[s*.675,.236,-.97],[s*.684,-.252,.337],.063);
    }
  }
  const gate=group(g,[0,.21,-1.147*l],[0,pi,0]);
  block(gate,O,[w*1.934,.467,.144],p.steel);
  crown(f,gate,[0,0,.149],[[.274,w*.914,-.066],[.154,w,.046],[-.144,w*.957,.057],[-.217,w*.82,.013]],.084,k?p.armor:p.iron);
  if(mid) {
    if(k)f.sun(gate,[0,.027,.218],.171);
    else f.lamp(gate,[0,.036,.214],.364,.058);
    for(const s of sides) {
      block(gate,[w*.759*s,.012,.179],[.057,.493,.091],p.bronze);
      if(hi)louvres(f,gate,[w*.472*s,.082,.196],.154,.171,3);
    }
  }
  block(g,[0,.18,l*.672],[w*1.908,.398,.118],p.dark);
  if(mid&&!k) {
    const guard=group(g,[0,.216,.311]);
    block(guard,O,[1.062,.371,.079],p.armor);
    for(const s of sides){
      block(guard,[0,s*.171,.017],[1.087,.049,.086],p.trim);
      block(guard,[s*.345,0,.059],[.071,.367,.084],p.bronze);
      if(hi)for(const y of sides){
        cyl(guard,[s*.345,y*.139,.107],Z,.023,.022,p.bright,6);
        for(let i=-2;i<=2;i++)cyl(guard,[i*.118,y*.096,.043],Z,.015,.013,p.steel,7);
      }
    }
    louvres(f,guard,[0,0,.052],.383,.144,3);
  }
  for(let i=0;i<(k?3:1);i++)for(let j=-2;j<=2;j++){
    const a=i*5+j;
    ore(f,g,[j*w*.369,.361+.069*Math.cos(a*2.18),l*(i*.531-(k?.756:.193))],.174+.043*Math.sin(a*3.987),a);
    if(hi)ore(f,g,[j*w*.337,.35+.128*Math.sin(a*2.74),l*(i*.531-(k?.496:-.173))],.125,a+4.18);
  }
}

function boom(f,g,a,b,r) {
  const {p,hi,mid,k,shaft,ram,cable,hub,beam,block}=f;
  const length=new T.Vector3(...a).distanceTo(new T.Vector3(...b));
  const link=group(g,a);
  link.quaternion.setFromUnitVectors(new T.Vector3(...Y),new T.Vector3(...b).sub(new T.Vector3(...a)).normalize());
  link.scale.setScalar(r);
  const l=length/r;
  beam(link,O,[0,l,0],1.313,1.091,p.dark);
  if(mid)ram(link,[-.663,.224,0],[-.676,l-.266,0],.33);
  for(const q of sides) {
    const cheek=group(link,[0,l*.497,.586*q],[0,q>0?0:pi,0]);
    crown(f,cheek,O,[[l*.46,.447,-.12],[l*.32,.777,.073],[-l*.159,.791,.038],[-l*.433,.504,-.064]],.122,k?p.armor:p.trim);
    if(hi){
      block(cheek,O,[.239,l*.694,.23],p.bronze);
      for(const y of sides)f.cyl(cheek,[0,l*y*.248,.125],Z,.116,.198,p.bright,6);
      shaft(cheek,[.384,-l*.21,.083],[.384,l*.271,.079],.061,p.glint,7);
    }
  }
  if(hi) cable(link,[[.235,.093,0],[1.003,l*.202,-.197],[1.096,l*.724,-.11],[.387,l,.009]],.157,p.black,13);
  if(mid)hub(g,b,Z,r*1.138,r*1.633,p.bronze);
  else f.cyl(g,b,Z,r*1.178,r*1.448,p.steel,10);
}

function auger(f,tip) {
  const {hi,mid,p,cyl,ring,lathe}=f;
  const g=joint(tip);
  g.name='Helical drill';
  f.tick((t,m,a,seed)=>{g.rotation.y=t*(1.701+5.719*m)+seed+9.15*a;});
  cyl(g,[0,-.764,0],Y,.042,1.347,p.steel,24,.293);
  cyl(g,[0,-.035,0],Y,.365,.244,p.iron,26,.334);
  // Continuous steel flight. The cutting edge and relief land follow
  // the same helix so the tip narrows without intersecting the root cone.
  const n=hi?214:mid?92:31;
  const sweep=(u,r,h)=>{
    const a=u*9.76*pi,taper=1-u*.771;
    return [r*Math.cos(a)*taper,-.136-u*1.226+h*taper,r*Math.sin(a)*taper];
  };
  for(const [r,a,s,b,m] of [[.232,.076,.374,.024,p.steel],[.374,.024,.398,-.017,p.bright],[.398,-.017,.223,-.091,p.iron]]){
    const v=[];
    for(let i=0;i<n;i++){
      const x=sweep(i/n,r,a),y=sweep(i/n,s,b),z=sweep((i+1)/n,s,b),w=sweep((i+1)/n,r,a);
      v.push(...x,...z,...y,...x,...w,...z);
    }
    poly(g,v,m);
  }
  if(!mid)return;
  lathe(g,O,Y,[[.299,-.208],[.376,-.141],[.405,-.111],[.401,.047],[.371,.085],[.271,.104]],p.trim,28);
  for(const h of [-.094,.034])ring(g,[0,h,0],Y,.403,.013,p.bronze,26);
  if(hi) {
    for(let i=0;i<16;i++){
      const q=group(g,O,[0,pi*i/8,0]);
      cyl(q,[0,-.029,.403],Z,.029,.034,p.steel,6);
    }
    for(let i=0;i<41;i++){
      const q=group(g,sweep((i+.5)/41,.381,-.004),[0,pi/2-(i+.5)/41*9.76*pi,.126]);
      q.scale.setScalar(1-.771*i/41);
      f.block(q,O,[.091,.061,.051],p.steel);
    }
  }
}

function tools(f,b){
  const {p,hi,mid,hub,block,cyl,loft}=f;
  const hand=joint(b,[.681,.211,-.124]);
  const elbow=[.644,-.177,.319],palm=[.901,.367,.562];
  boom(f,hand,O,elbow,.159);boom(f,hand,elbow,palm,.14);
  const grip=joint(hand,palm);
  cyl(grip,O,Y,.232,.179,p.iron,16);
  ore(f,grip,[0,.29,0],.236,9);
  for(let i=0;i<4;i++){
    const finger=group(grip,O,[0,i*pi/2+.607,0]);
    loft(finger,[[.129,0,.108,.128],[.261,.059,.115,.17],[.31,.166,.115,.156]],p.steel);
    f.beam(finger,[0,.149,.289],[0,.306,.222],.114,.116,p.trim);
    if(mid) {
      cyl(finger,[0,.17,.281],X,.072,.128,p.bronze,10);
      block(finger,[0,.239,.297],[.102,.183,.055],p.armor,.12,[-.373,0,0]);
    }
  }
  const arm=joint(b,[-.621,.297,-.214]);
  const top=[-.697,.933,.272],chuck=[-1.021,.547,1.085];
  boom(f,arm,O,top,.212);boom(f,arm,top,chuck,.207);
  const carriage=joint(arm,chuck);
  cyl(carriage,[0,-.071,0],Y,.244,.346,p.dark,18);
  if(mid){
    hub(arm,[-.048,.037,.018],[-1,0,0],.287,.273,p.trim);
    hub(hand,[.026,.038,-.044],X,.214,.229,p.trim);
    cyl(carriage,[0,-.096,0],Y,.269,.141,p.steel,22);
    if(hi) {
      for(const s of sides)f.cable(arm,[[-.124,.173,s*.104],[-.324,1.031,s*.162],[-.741,1.003,.279+s*.12],[-.833,.657,.748+s*.122]],.031,p.iron,16);
      f.lamp(carriage,[0,-.089,.249],.181,.031);
    }
  }
  auger(f,group(carriage,[0,-.213,0]));
  f.tick((t,m,a,seed)=>{
    hand.rotation.z=.132*Math.sin(1.601*t+seed)+.162*a;
    grip.rotation.z=-hand.rotation.z;
    arm.rotation.x=-.081+.038*Math.cos(2*t+seed)+.191*a;
    arm.rotation.z=.056*m*Math.cos(7.42*t+seed);
    carriage.rotation.x=-.249-arm.rotation.x;
    carriage.rotation.z=-.184-arm.rotation.z;
  });
}

function canopy(f,b) {
  const {k,hi,mid,p,shell,block,loft,hub,cyl,shaft}=f;
  const head=group(b,[0,k?.082:.119,.167]);
  const profile=k?[[-.942,.009,.614,.347],[-.59,.013,.863,.572],[-.132,.032,.971,.659],[.29,.036,.902,.597],[.598,.071,.77,.463],[.864,.02,.531,.321]]
    :[[-.863,0,.549,.492],[-.461,.032,.784,.708],[.059,.038,.811,.77],[.471,.023,.709,.649],[.718,.022,.534,.457],[.821,0,.413,.209]];
  const seam=k?.847:.46;
  f.ball(head,[0,-.043,-.087],k?[.824,.478,.858]:[.708,.571,.814],p.iron,26);
  shell(head,profile,-seam,seam,.093,p.armor);
  if(mid) {
    for(const j of [2,4]) {
      const [z,y,w,h]=profile[j];
      const rows=[[z-.019,y,w+.009,h+.01],[z+.019,y,w+.011,h+.009]];
      for(const s of sides)shell(head,rows,s*seam,s*1.4,.037,p.bronze);
    }
    const [z,y,w,h]=profile.at(-1);
    shell(head,[[z-.061,y+.031,w+.073,h+.067],[z+.047,y,w+.022,h+.024]],-1.309,1.309,.044,p.trim);
  }
  for(const s of sides){
    const edge=profile.map(([z,y,x,h])=>[z+.021,y,x+.018,h+.021]);
    shell(head,edge,s*seam-.052,s*seam+.052,.115,p.trim);
    shell(head,profile,Math.min(s*seam,s*1.526),Math.max(s*seam,s*1.526),.119,p.armor);
    if(mid){
      const skirt=group(head,[s*(k?.829:.695),.193,.117],[0,s*1.351,s*-.466]);
      crown(f,skirt,O,[[.299,.143,-.123],[.113,.344,0],[-.129,.414,.071],[-.256,.244,.032,.099]],.125,p.armor);
      louvres(f,skirt,[0,.049,.068],.327,.147,3);
      hub(head,[s*(k?.684:.611),-.078,.163],mul(X,s),.269,.207,p.bronze);
      if(hi){
        for(const [z,y,x,h] of edge.slice(1)){
          const a=s*seam,d=[Math.sin(a),Math.cos(a),0];
          cyl(head,[x*d[0],y+h*d[1],z],d,.026,.033,p.steel,6);
        }
        const crest=profile.map(([z,y,x,h])=>[z-.014,y,x+.023,h+.022]);
        shell(head,crest,1.335*s-.043,1.335*s+.043,.064,p.bronze);
        f.cable(head,[[s*.665,-.113,.148],[s*.711,-.228,.416],[s*.59,-.095,.617],[s*.368,-.108,.764]],.047,p.black,15);
      }
    }
  }
  if(mid) {
    f.emboss(head,d=>f.lotus(d,O,k?.332:.279),(x,y,z)=>[x,(k?.542:.555)+y*.79-x*x*.619-y*y*.383+z*.61,(k?.606:.637)-y*.653-x*x*.346+z*.79]);
    if(!k) {
      shaft(head,[-.443,.473,-.483],[-.554,1.139,-.564],.021,p.steel,9,.009);
      cyl(head,[-.554,1.116,-.564],Y,.033,.089,p.trim,9);
    }
  }
  const mask=joint(head,[0,-.04,.683]);
  f.tick((t,m,a,seed)=>{mask.rotation.y=.11*Math.sin(1.847*t+seed)*(1-a);});
  if(k) {
    loft(mask,[[-.167,0,.834,.496],[.078,-.02,.809,.595],[.274,-.041,.286,.544]],p.accent,.32);
    crown(f,mask,[0,.132,.361],[[.196,.194,-.159],[.059,.382,-.028],[-.087,.431,.021,.116]],.157,p.armor);
    for(const s of sides) {
      f.lamp(mask,[s*.155,-.052,.302],.256,.059,[0,s*.481,s*.396]);
      f.shaft(mask,[s*.047,-.072,.349],[s*.01,-.327,.283],.032,p.trim,9,.016);
      if(mid)hub(mask,[s*.414,-.226,-.024],mul(X,s),.211,.154,p.armor);
    }
  }else{
    block(mask,O,[.766,.357,.399],p.dark,.297);
    f.lamp(mask,[0,.01,.212],.538,.081);
    crown(f,mask,[0,-.157,.221],[[.059,.266,.011],[-.037,.217,.02],[-.132,.133,-.048]],.066,p.armor);
    for(const s of sides){
      const cheek=group(mask,[s*.349,-.051,.124],[0,s*.58,s*-.427]);
      block(cheek,O,[.123,.234,.14],p.armor);
      if(mid)f.lamp(cheek,[0,.067,.078],.069,.028);
    }
  }
}

function shilpin(f,b) {
  legs(f,true);tools(f,b);
  const {p,hi,mid,plate}=f;
  const drape=joint(b,[0,-.173,.826]);
  f.tick((t,m,a,seed)=>{drape.rotation.x=.148*m+.052*Math.sin(4.41*t+seed)+.161*a;});
  const border=[[-.298,0],[-.265,-.614],[0,-.731],[.265,-.614],[.298,0]];
  plate(drape,O,border,.037,p.trim,O,0);
  plate(drape,[0,-.008,.023],border.map(a=>a.map(v=>v*.919)),.036,p.cloth,O,0);
  f.lotus(drape,[0,-.33,.053],.224);
  if(mid)for(const s of sides){
    f.hub(b,[s*.609,-.115,-.272],mul(X,s),.357,.244,p.trim);
    if(hi)for(let i=0;i<15;i++){
      const x=i*.017,z=-.712+x*.434;
      f.shaft(drape,[s*x,z,.009],[s*x,z-.067+.01*Math.sin(i),.016],.008,p.trim,6);
    }
  }
}

function crawler(f,s) {
  const {p,hi,mid,hub,cyl,block}=f;
  const g=group(f.root,[s*.964,.43425,0]);
  const r=.365,l=.94;
  if(hi)tread(f,g,r,l,42,7.42);
  else {
    block(g,O,[.51,.866,1.886],p.dark);
    for(const q of sides) {
      cyl(g,[0,0,q*l],X,.43425,.508,p.iron,24);
      if(mid)for(let j=0;j<10;j++){
        const lug=group(g,[0,0,q*l],[pi*j/10,0,0]);
        block(lug,[0,.417,0],[.536,.036,.098],p.steel,0);
      }
    }
  }
  for(const j of [-2,-1,0,1,2]){
    if(!mid&&j%2)continue;
    const wheel=joint(g,[0,0,j*l/2]);
    wheel.name='Idler '+s+' '+j;
    const radius=Math.abs(j)===2?.331:.221;
    cyl(wheel,O,X,radius,.439,p.iron,22);
    if(mid)hub(wheel,[s*.205,0,0],mul(X,s),radius*.914,.114,p.steel);
    if(hi)for(let i=0;i<9;i++){
      const key=group(wheel,O,[2*pi*i/9,0,0]);
      block(key,[s*.237,radius*.749,0],[.034,.072,.043],p.bronze,0);
    }
    f.tick((t,m)=>{wheel.rotation.x=t*7.42*m;});
  }
  // A tapered transmission case carries the idlers into the belly.
  block(g,[-s*.269,.026,.012],[.257,.539,2.122],p.iron);
  for(const q of sides){
    cyl(g,[-s*.238,0,q*.888],X,.286,.301,p.dark,16);
    cyl(g,[-s*.397,0,q*.888],X,.208,.096,p.bronze,14);
    if(mid)hub(g,[-s*.449,0,q*.888],mul(X,-s),.182,.069);
  }
  if(mid) {
    const fender=group(g,[0,.516,.367]);
    f.loft(fender,[[-.547,.022,.552,.128],[-.169,.079,.599,.21],[.303,.049,.603,.162],[.632,-.021,.573,.112]],p.accent);
    crown(f,fender,[0,.181,.076],[[.366,.23,-.068],[.183,.28,.009],[-.294,.279,-.056],[-.431,.242,-.102]],.031,p.armor,[-pi/2,0,0]);
    f.lamp(fender,[0,.034,.573],.168,.041,[-.243,0,0]);
    if(hi){
      for(const q of sides){
        f.cable(fender,[[q*.221,.129,-.252],[q*.236,.221,-.211],[q*.248,.143,.287],[q*.244,.038,.556]],.019,p.bronze);
        for(let j=0;j<5;j++)cyl(fender,[q*.196,.19-j*.017,j*.135-.112],Y,.017,.026,p.bright,6);
      }
      louvres(f,fender,[0,.191,.067],.286,.284,4,[-1.377,0,0]);
    }
    block(g,[0,.449,0],[.548,.071,1.889],p.bronze);
    f.cyl(g,[0,.598,-.436],Y,.276,.357,p.steel,18);
    if(hi) {
      for(let i=0;i<9;i++){
        const spoke=group(g,[0,.605,-.436],[0,2*pi*i/9,0]);
        cyl(spoke,[0,0,.281],Y,.012,.296,p.trim,6);
      }
      f.ring(g,[0,.745,-.436],Y,.284,.018,p.trim,25);
      louvres(f,g,[s*.303,.581,.307],.409,.144,3,[0,s*pi/2,0]);
    }
  }
}

function pincers(f,b,s) {
  const {p,hi,mid,plate,cyl,hub}=f;
  const pivot=joint(b,[s*.628,.212,-.493]);
  const elbow=[s*.722,.604,.027],wrist=[s*.518,1.427,.229];
  boom(f,pivot,O,elbow,.196);boom(f,pivot,elbow,wrist,.181);
  const grip=joint(pivot,wrist);
  if(s>0)ore(f,grip,[0,.391,.043],.329,1.71);
  const hook=[[.053,-.047],[.229,.018],[.418,.247],[.397,.468],[.306,.673],[.156,.819],[.258,.626],[.298,.417],[.272,.308],[.128,.213],[.039,.166]];
  for(const q of sides) {
    const finger=joint(grip,O);
    finger.name='Crusher '+s+' '+q;
    f.tick((t,m,a,seed)=>{
      finger.rotation.z=q*(s<0?-.257+.092*Math.sin(t*2.693+seed)+.455*a:.054+.036*a);
    });
    const talon=group(finger,O,[0,q<0?pi:0,0]);
    plate(talon,O,hook,.183,p.iron);
    if(mid) {
      for(const sign of sides) {
        const shell=group(talon,[0,0,sign*.102]);
        plate(shell,O,hook.slice(0,5).concat(hook.slice(6)),.065,p.armor);
        if(hi){
          for(let i=0;i<4;i++)cyl(shell,[.324-.022*i,.348+i*.075,sign*.034],Z,.019,.013,p.trim,7);
          f.beam(shell,[.142,.114,.039*sign],[.355,.342,.039*sign],.029,.022,p.bronze);
        }
      }
      for(let i=0;i<4;i++)plate(talon,[.284-.013*i,.377+i*.064,0],[[-.037,.021],[.042,-.041],[.052,.03]],.144,p.steel,O,0);
    }
  }
  if(hi) {
    f.cable(pivot,[[s*.727,.633,-.041],[s*.964,.845,-.022],[s*.853,1.221,.133],[s*.576,1.427,.232]],.042,p.black,19);
    f.ram(pivot,[s*.579,.601,.094],[s*.406,1.328,.283],.062);
  }
  if(hi)hub(grip,[0,0,.132],Z,.165,.126,p.trim);
  f.tick((t,m,a,seed)=>{
    pivot.rotation.x=.104+.116*Math.cos(t*1.802+seed+s)+a*.339;
    pivot.rotation.z=s*(.041*Math.sin(t*2.376+seed)-.143*a);
    grip.rotation.z=s<0?-1.157:.364;
    grip.rotation.x=-pivot.rotation.x+.123;
  });
}

function lohakar(f,b) {
  const {p,hi,mid,cyl,block,shaft}=f;
  for(const s of sides) {
    crawler(f,s);pincers(f,b,s);
    const stack=group(b,[s*.327,.046,-.653]);
    cyl(stack,[0,.392,0],Y,.142,.612,p.iron,16);
    if(mid) {
      louvres(f,stack,[0,.329,-.143],.195,.342,4,[0,pi,0]);
      shaft(stack,[0,.414,0],[0,.927,0],.055,p.steel);
      cyl(stack,[0,.919,0],Y,.071,.067,p.bronze);
      f.lamp(stack,[0,.532,-.147],.134,.079,[0,pi,0]);
      if(hi) {
        f.ring(stack,[0,.872,0],Y,.057,.01,p.trim);
        cyl(stack,[0,.953,0],Y,.048,.006,p.black);
      }
    }
    crown(f,b,[s*.629,-.231,.617],[[.239,.147,-.121],[.039,.194,.016],[-.211,.162,.089]],.092,p.armor);
    if(mid)f.lamp(b,[s*.611,-.299,.697],.089,.067);
  }
  block(b,[0,-.317,.547],[1.06,.189,.547],p.dark);
}

export function worker(f) {
  const {root,k,p,loft}=f;
  const y=k?.956:1.041;
  const b=joint(root,[0,y,0]);
  loft(b,[[-.947,-.013,.984,.347],[-.739,0,1.377,.583],[.394,-.071,1.516,.567],[.748,-.065,1.062,.492]],p.iron,.259);
  f.tick((t,m,a,seed)=>{
    b.position.y=y+(k?.012:.028)*Math.cos((7.42*t+seed)*2)*m-(k?.021:.038)*a;
    b.rotation.z=(k?.012:.029)*m*Math.sin(7.42*t+seed);
  });
  canopy(f,b);skip(f,b);
  if(k)lohakar(f,b);else shilpin(f,b);
}
