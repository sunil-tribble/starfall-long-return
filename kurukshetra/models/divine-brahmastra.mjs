// The dart is built around its marked point of impact. All three races
// turn about the same axis without swinging the point off its target.
import { forge, group, sin, cos, pi, tau, sides } from './armor-forge.mjs';
import { zero, flat, stock, joint, race, setting, rib, fillet } from './divine-metal.mjs';
import { furnace, radiance } from './divine-light.mjs';
import { castModel } from './cast.mjs';

const T = globalThis.THREE;

function lancet(body, f) {
  const { high, mid, gold, brass, light, iron, hot, coals, garnet, thread } = f;
  const edge = [[.005,.002,.002,.006],[.52,.152,.06,.033],[1.65,.529,.216,.071],
    [2.44,.796,.31,.109],[2.98,.98,.357,.146],[3.313,1.108,.39,.187],[3.64,1.13,.297,.126],
    [3.92,1.166,.113,.078],[4.193,1.12,.003,.012]];
  const splinter = [[.76,.203,.01,.027],[1.984,.631,.252,.084],
    [2.831,.99,.327,.132],[3.394,1.131,.27,.114],[3.913,1.206,.002,.024]];
  for (let i = 0; i < 8; ++i) {
    const g = group(body,zero,[0,i*pi/4,0]);
    const large = i%2===0;
    const plate=large?edge:splinter;
    rib(g,f,large?iron:garnet,plate,.168);
    if(!large){
      if(mid) {
        fillet(g,f,brass,plate,.023);
        rib(g,f,gold,[[1.426,.512,.013,.01],[2.66,1.078,.081,.062],[3.234,1.219,.078,.062],[3.835,1.211,.002,.007]]);
        if(high)setting(g,f,[0,3.167,1.246],.122,false);
      }
      continue;
    }
    rib(g,f,gold,[[.04,.025,.008,.011],[2.386,.911,.062,.062],[2.721,1.057,.18,.078],
      [3.111,1.201,.127,.083],[3.409,1.278,.171,.064],[3.895,1.231,.036,.041],[4.253,1.137,.004,.007]]);
    if(!mid)continue;
    fillet(g,f,gold,plate.slice(1),.033);
    thread(g,hot,[[0,.267,.112],[0,.888,.365],[0,2.247,.929],[0,3.041,1.273]],.018,20);
    for(const s of sides){
      const guard=group(g);guard.scale.x=s;
      const barb=[[1.612,.643,.004,.011,.031],[2.558,.97,.042,.051,.129],
        [2.914,1.099,.117,.067,.221],[3.12,1.163,.123,.036,.382],
        [3.213,1.161,.093,.072,.49],[3.434,1.116,.005,.016,.585]];
      rib(guard,f,gold,barb);
      if(high){
        fillet(guard,f,brass,barb,.014);
        thread(guard,light,[[.066,2.713,1.129],[.203,2.941,1.182],[.362,3.063,1.207],
          [.495,3.184,1.203],[.338,3.215,1.244],[.214,3.122,1.226]],.018,19);
        thread(guard,brass,[[.059,1.37,.521],[.163,2.338,.856],[.268,2.759,1.065]],.021,16);
        for(let j=0;j<11;j++)f.stud(guard,j%3?gold:light,[.125+j*.012,1.34+j*.116,.477+j*.044],.024);
      }
    }
    setting(g,f,[0,3.351,1.303],.189,false);
    setting(g,f,[0,2.566,1.057],.103,false);
    f.rod(g,coals,[0,.003,.003],[0,.929,.383],.001,.021,5);
  }
  f.shell(body,iron,[[0,.001],[.488,.127],[2.456,.771],[3.094,.959],[3.267,.893]],f.n(56,20,8));
  f.shell(body,hot,[[0,.006],[.422,.153],[.699,.217]],f.n(24,12,6));
}

function spire(body,f) {
  const {high,mid,n,shell,rod,ring,horn,thread,stud,iron,gold,light,brass,hot,garnet} = f;
  shell(body,iron,[[5.182,.693],[5.31,.857],[5.416,1.081],[5.732,1.048],[6.34,.939],
    [6.445,.869],[6.511,.819],[7.173,.732],[7.511,.527],[7.586,.455],
    [7.691,.466],[8.042,.437],[8.292,.31],[8.472,.161],[8.771,.097],[9.023,.005]],n(72,24,12),
    ([x,y,z],u,v,i,a)=>{
      const r=1+.048*cos(a*12+y*.96);
      return [r*x,y,r*z];
    });
  // The central finial echoes the stacked, stepped tiers of the spire.
  for(const [y,r] of [[3.234,.887],[5.213,.854],[5.475,1.051],[6.338,.967],
    [6.526,.818],[7.313,.667],[7.611,.482],[8.147,.423],[8.453,.204],[8.669,.141]]){
    ring(body,gold,[0,y,0],r,.048,flat,n(60,22,10));
    if(!mid)continue;
    ring(body,hot,[0,y-.065,0],r-.015,.019,flat,n(52,20,10));
    if(high){
      ring(body,brass,[0,y+.082,0],r,.037,flat,47);
      for(let i=0;i<18;i++)stud(body,i%3?brass:light,[r*sin(i*tau/18),y+.067,r*cos(i*tau/18)],.053);
    }
  }
  for(let i=0;i<12;i++){
    const g=group(body,zero,[0,i*tau/12,0]);
    const fin=i%2===0;
    const plate=[[5.016,.921,.026,.039],[5.371,1.064,.27,.102],[5.581,1.097,.273,.159],
      [5.965,1.058,.236,.098],[6.424,.959,.196,.128],[6.967,.811,.192,.057],
      [7.408,.654,.08,.048],[7.791,.47,.003,.009]];
    rib(g,f,fin?garnet:iron,plate,.106);
    if(mid) {
      fillet(g,f,gold,plate,.026);
      thread(g,hot,plate.map(([y,z,,d])=>[0,y,z+d]),.017,16);
      if(high) {
        const cap=[[7.293,.662,.032,.013],[7.512,.534,.12,.04],
          [7.901,.463,.096,.049],[8.261,.354,.07,.043],[8.579,.167,.008,.012]];
        rib(g,f,fin?gold:brass,cap);
        for(let j=0;j<6;j++){
          const y=5.714+j*.115,z=1.192-.024*j;
          for(const s of sides)rod(g,j%2?brass:light,[.059*s,y,z],[.156*s,y+.078,z-.053],.016,.012,5);
        }
      }
    }
    if(!fin)continue;
    // The outer cage leaves a slit of air between blade and shaft.
    const pylon=[[4.799,1.129,.012,.014],[5.271,1.284,.161,.143],[5.723,1.313,.198,.125],
      [6.068,1.38,.204,.136],[6.687,1.419,.149,.117],[7.193,1.34,.099,.072],
      [7.613,1.133,.065,.041],[8.159,.739,.005,.012]];
    rib(g,f,iron,pylon,.115);
    fillet(g,f,gold,pylon,mid?.034:.046);
    if(!mid)continue;
    rib(g,f,brass,[[5.83,1.473,.055,.034],[6.71,1.511,.104,.072],[7.29,1.37,.111,.099],
      [7.789,1.082,.039,.048],[8.19,.703,.005,.007]]);
    const vane=[[5.63,1.409,.026,.009],[6.198,1.511,.238,.075],
      [6.786,1.631,.193,.126],[7.313,1.612,.099,.064],[7.711,1.497,.073,.101],
      [8.036,1.273,.024,.048],[8.382,.98,.004,.024]];
    rib(g,f,garnet,vane);
    fillet(g,f,gold,vane,.021);
    if(high){
      // The return is a sharpened claw above the two rolled mouldings.
      const returnTip=[[7.821,1.439,.036,.053],[8.167,1.171,.081,.099],
        [8.386,.967,.049,.085],[8.667,.718,.002,.008]];
      rib(g,f,gold,returnTip);
      const edge=[[6.079,1.583,.011,.02],[6.537,1.709,.082,.094],[7.041,1.731,.106,.071],
        [7.416,1.689,.039,.042],[7.759,1.521,.015,.029]];
      rib(g,f,brass,edge);
      thread(g,hot,edge.map(([y,z,,d])=>[0,y,z+d]),.016,19);
      setting(g,f,[0,6.923,1.806],.106,false);
    }
    const source=setting(g,f,[0,5.704,1.465],.198,true);
    source.rotation.x=-.129;

    if(high)for(const s of sides){
      const arch=[[s*.14,5.63,1.411],[s*.29,6.234,1.247],[s*.197,6.743,1.051],[s*.107,7.167,.779]];
      horn(g,brass,arch,[.079,.101,.061,.053],22,8);
      thread(g,light,arch.map(([x,y,z])=>[x,y,z+.072]),.013,19);
      rod(g,brass,[s*.103,6.062,1.39],[s*.067,6.914,.799],.087,.046,8);
    }
  }
}

function plasma(atom, f) {
  const { n, high, mid, hot, coals, thread, range, stud } = f;
  const blaze=furnace(atom,f,coals);
  const count=n(26,8,3);
  for(let i=0;i<count;i++){
    const pole=group(atom,zero,[.975*i,i*2.318,i*.74]);
    const start=i*3.48,span=high?.813+.89*sin(2.163*i)**2:tau;
    const arc=range(n(29,18,10),(_,t)=>{
      const a=start+t*span;
      const r=.827+sin(pi*t)*(.063+.143*sin(i*6.931)**4+.026*sin(43*t+8*i)+.018*cos(81*t-5*i));
      return [sin(a)*r,cos(a)*r,.117*sin(17.31*t+2.324*i)];
    });
    thread(pole,i%3?hot:coals,arc,mid?.009:.021,arc.length);
    if(high)for(let j=0;j<12;j++)stud(pole,j%4?hot:coals,
      [1.061*sin(i*417+j*3.677),1.21*cos(1.73*i-j*7.116),sin(i*9+j*4.991)*.475],.007+.016*cos(j*21+i)**6);
  }
  return blaze;
}

function armillary(body, f) {
  const { n, high, mid, iron, brass, gold, light, hot, coals, garnet, horn, rod, ring, thread, stud } = f;
  const outer=joint(body,'Brahmastra · solar race',[0,5.682,0],flat);
  const lower=joint(body,'Brahmastra · lower race',[0,3.79,0],flat);
  const inner=joint(body,'Brahmastra · gimbal',[0,4.417,0],flat);
  // The thin rear hoop disappears behind the spire as the outer band
  // banks. The two raised races leave an unobstructed view of the sun.
  race(outer,f,3.771,.398,n(66,39,12),garnet,coals,hot);
  race(lower,f,2.872,.273,n(48,30,12),iron,hot,brass);
  race(inner,f,2.249,.163,n(36,24,9),brass,light,hot,false);
  ring(outer,brass,[0,0,-.747],3.402,.037,zero,n(118,56,18));
  if(high)ring(outer,hot,[0,0,-.747],3.463,.009,zero,116);
  for(let i=0;i<6;i++){
    const g=group(outer,zero,[0,0,i*tau/6]);
    const path=[[0,1.071,.22],[.31,1.956,.169],[.167,2.489,.133],[0,3.028,.091],[0,3.68,0]];
    horn(g,brass,path,[.178,.081,.068,.082,.092],n(21,10,5),n(10,6,4));
    if(!mid)continue;
    for(const s of sides){
      const tie=[[0,2.411,.173],[.167*s,2.831,-.184],[.174*s,3.072,-.643],[0,3.426,-.747]];
      thread(g,gold,tie,.031,n(18,7,3));
      if(high)thread(g,light,path.map(([x,y,z])=>[x+.064*s,y,z+.036]),.017,19);
    }
    for(const r of [1.42,2.479,2.977,3.484]) {
      const x=r<2.6?.179:0,z=r<2.6?.149:.057;
      rod(g,gold,[x,r,z],[x,r+.084,z],.098,.116,8);
      stud(g,hot,[x,r,z+.112],.044);
    }
    if(high) {
      const q=group(lower,zero,[0,0,i*tau/6]);
      const rail=[[0,1.143,.454],[.175,1.732,.211],[.176,2.295,.208],[0,2.808,.018]];
      horn(q,iron,rail,[.13,.076,.076,.098],17,10);
      for(const s of sides)thread(q,brass,rail.map(([x,y,z])=>[x+s*.065,y,z-.019]),.017,18);
      setting(q,f,[0,2.878,.051],.114,false);
    }
  }
  return (t,charge,spin)=>{
    // Bank the two races away from each other. When one is edge-on the
    // other still reads as a complete ellipse across the suspended core.
    const nod=.046*sin(t*.635);
    outer.rotation.set(pi/2-.219+nod,.136+.043*cos(t*.773),.172*t+.043*spin);
    lower.rotation.set(pi/2+.186+.054*cos(t*.822),-.102+.045*sin(t*1.136),-.43*t-.054*spin);
    inner.rotation.set(pi/2+.261*sin(t*.846+.25),.314*cos(t*.89),t*.36);
    outer.position.y=5.943+.12*sin(t*1.587)+charge*.24;
    lower.position.y=3.79+.03*cos(t*2.991)-charge*.233;
  };
}

// The painted form. The shaft was cast from its painting, the rings beside it
// are true circles with the engraving that runs along them in the same picture.
// Both are stored at the height of the shaft.
const stature=9.2;
function descended(shaft,rings,f) {
  const root=new T.Group();
  const body=joint(root,'Brahmastra · shaft'), orbit=joint(root,'Brahmastra · rings');
  for(const [node,part] of [[body,shaft],[orbit,rings]]){
    part.scale.setScalar(stature);
    node.add(part);
  }
  const [,lower,outer,hoop]=rings.userData.nodes;
  const {furnace:seat,tip:point}=shaft.userData.sockets;
  const mount=(name,at)=>{
    const node=joint(at,name);
    node.scale.setScalar(1/stature);
    return node;
  };
  const core=mount('Brahmastra · furnace',seat), bake=plasma(core,f);
  const tip=radiance(mount('Brahmastra · point',point),f,1.079,0xff6314,1.136,.057);
  // Shaft and rings put on their sharper sheets together.
  const painted=[shaft,rings];
  root.userData.casting={userData:{
    refine:tier=>painted.map(part=>part.userData.refine(tier)).every(Boolean),
    shed:tier=>painted.forEach(part=>part.userData.shed(tier)),
  }};
  root.userData.animate=(t,move=0,power=0)=>{
    const spin=4*t*t/(4+Math.abs(t)), charge=move+.36*power;
    body.rotation.y=.231*t+.014*spin;
    core.rotation.set(.34*t,-.27*t-.087*spin,.249*t);
    core.scale.setScalar((.94+.022*sin(t*9.633)+.05*move+.07*power)/stature);
    // The arms of the lower ring are fixed to the shaft. The others float
    // free of it, level as they are painted, and run against its turn.
    lower.rotation.y=body.rotation.y;
    outer.rotation.set(.045*sin(t*.635),-.172*t-.043*spin,.04*cos(t*.773));
    hoop.rotation.set(.07*sin(t*.822+1),.43*t+.054*spin,.06*cos(t*1.136));
    outer.position.y=outer.userData.rest.y+(.05*sin(t*1.587)+.2*charge)/stature;
    hoop.position.y=hoop.userData.rest.y+(.06*cos(t*1.31)+.3*charge)/stature;
    if(tip)tip.value=.862+.217*sin(t*11.744)+1.123*move+1.392*power;
    bake?.(t,power+.44*move);
  };
  return root;
}

export function brahmastra(detail) {
  const f=forge('K16',detail);
  f.garnet=stock(f.blue,0x722016);
  f.hot=stock(f.energy,0xff3905,1.51);
  f.coals=stock(f.energy,0xffbd4d,3.72);
  const shaft=castModel('K17'), rings=shaft&&castModel('K17R');
  if(rings)return descended(shaft,rings,f);
  const root=new T.Group();
  const body=joint(root,'Brahmastra · shaft');
  lancet(body,f);
  spire(body,f);
  const orbit=armillary(root,f);
  const tip=radiance(group(body,[0,.032,0]),f,1.079,0xff6314,1.136,.057);
  const core=joint(body,'Brahmastra · furnace',[0,4.212,0]);
  const bake=plasma(core,f);
  for(let i=0;i<4;i++){
    const g=group(body,zero,[0,pi*(i+.5)/2,0]);
    const path=[[0,3.068,1.086],[.087,3.613,1.308],[.126,4.367,1.489],[.09,5.136,1.298],[0,5.777,1.072]];
    f.horn(g,f.iron,path,[.143,.091,.058,.112,.159],f.n(34,12,6),f.n(12,6,4));
    if(f.mid)for(const s of sides)f.thread(g,f.gold,path.map(([x,y,z])=>[x+s*.059,y,z+.055]),.021,22);
    f.rod(g,f.brass,[.121,4.395,1.448],[.121,4.395,1.703],.079,.047);
    if(f.mid)setting(g,f,[.121,4.395,1.545],.083,false);
  }
  root.userData.animate=(t,move=0,power=0)=>{
    const spin=4*t*t/(4+Math.abs(t));
    body.rotation.y=.231*t+.014*spin;
    core.rotation.set(.34*t,-.27*t-.087*spin,.249*t);
    core.scale.setScalar(1+.022*sin(t*9.633)+.057*move+.088*power);
    orbit(t,move+.36*power,spin);
    if(tip)tip.value=.862+.217*sin(t*11.744)+1.123*move+1.392*power;
    bake?.(t,power+.44*move);
  };
  return root;
}
