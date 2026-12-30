import {X,Y,Z,O,sides,pi,group,joint,mul,poly} from './machines-forge.mjs';
import {legs} from './machines-legs.mjs';
import {crown,louvres} from './machines-die.mjs';

function magazine(f,mount,s) {
  const {hi,mid,p,cyl,hub,block,shaft,tick,loft,lathe}=f;
  const axis=mul(X,s);
  // The pod rolls about its main trunnion. Recoil travels down the local rail.
  const tray=joint(mount,[s*1.311,.599,.019]);
  const pod=joint(tray);
  pod.name='Rocket magazine '+s;
  tick((t,m,a,seed)=>{
    tray.rotation.x=-.164-.036*Math.sin(1.82*t+seed+s*.27)-a*.174;
    pod.position.z=-.123*a;
  });
  block(pod,[0,0,-.125],[1.071,1.073,1.497],p.armor,.119);
  block(pod,[0,0,.644],[1.016,1.02,.138],p.trim,.112);
  block(pod,[0,0,.687],[.978,.978,.111],p.dark,.093);
  for(const u of [-1,0,1])for(const v of [-1,0,1]){
    const missile=group(pod,[u*.317,v*.317,.756]);
    cyl(missile,[0,0,.011],Z,.139,.128,p.iron,18,.119);
    cyl(missile,[0,0,.155],Z,.085,.198,p.light,14,.011);
    if(!mid)continue;
    lathe(missile,O,Z,[[.148,-.04],[.149,.022],[.13,.04],[.119,.041],[.112,.021]],p.bronze,18);
    cyl(missile,[0,0,.076],Z,.117,.096,p.steel,18,.091);
    if(hi){
      cyl(missile,[0,0,.117],Z,.098,.031,p.trim,18,.09);
      cyl(missile,[0,0,.138],Z,.086,.02,p.lens,18,.078);
      cyl(missile,[0,0,.231],Z,.035,.063,p.hot,12,.002);
      f.ring(missile,[0,0,.041],Z,.13,.007,p.bright,18);
      for(const r of sides)block(missile,[r*.142,.123,-.009],[.018,.03,.023],p.bright,0);
    }
  }
  if(!mid)return;
  // Raised corner rails protect the recessed launch tubes.
  for(const t of sides) {
    block(pod,[t*.515,0,.699],[.073,.941,.153],p.armor);
    block(pod,[0,t*.515,.699],[.938,.073,.153],p.armor);
    for(const q of sides){
      block(pod,[t*.472,q*.473,.687],[.085,.132,.171],p.armor,.111,[0,0,t*q*.795]);
      if(hi) {
        cyl(pod,[t*.48,q*.479,.777],Z,.019,.019,p.bronze,6);
        block(pod,[s*.574,q*.43,-.124],[.042,.037,1.435],p.bronze);
        for(const z of [-.623,-.334,.123,.454])
          cyl(pod,[s*.596,q*.432,z],X,.016,.024,p.bright,6);
      }
    }
  }
  // Split ceramic shells wrap the sides and close over a quartet of rear vents.
  for(const q of sides){
    const tile=crown(f,pod,[s*.587,0,q*.359-.135],[[.467,.313,-.039],[.333,.346,-.012],[-.181,.346,.029],[-.434,.304,.012]],.041,p.armor,[0,s*pi/2,0]);
    if(hi){
      if(q===-1) f.lotus(tile,[0,.049,.012],.272);
      else louvres(f,tile,[0,.056,.017],.421,.194,3);
      for(const y of [-.426,.442])block(pod,[0,y,q*.35-.127],[1.104,.104,.051],p.bronze);
    }
    block(pod,[q*.249,.523,-.114],[.407,.067,1.263],p.edge);
    block(pod,[q*.363,-.529,-.192],[.118,.089,1.319],p.trim);
    for(const t of sides) {
      const vent=group(pod,[q*.247,t*.249,-.914],[0,pi,0]);
      block(vent,O,[.454,.451,.172],p.steel);
      block(vent,[0,0,.086],[.374,.379,.07],p.black);
      if(hi) louvres(f,vent,[0,0,.119],.33,.293,5);
    }
  }
  hub(tray,[-s*.542,-.194,0],mul(axis,-1),.269,.141);
  loft(tray,[[-.715,-.576,.426,.246],[-.462,-.639,.509,.344],[.264,-.661,.457,.268],[.424,-.621,.364,.155]],p.iron);
  if(hi) {
    f.ram(tray,[-s*.195,-.707,-.577],[-s*.195,-.672,.393],.062);
    hub(tray,[s*.224,-.645,-.162],axis,.13,.089,p.bronze);
    f.lamp(tray,[0,-.606,.424],.193,.031);
    for(const y of sides)for(let i=0;i<=7;i++)
      shaft(pod,[s*.55,y*.481,.6-.19*i],[s*.578,y*.481,.6-.19*i],.021,p.bright,6);
  }
}

function muzzle(f,bore) {
  const {hi,mid,p,lathe}=f;
  // The outer sleeve and the turned lip finish at the same radius as the
  // liner. Keep the shaft open all the way back to the front barrel clamp.
  if(!hi) {
    lathe(bore,O,Z,[[.063,1.16],[.073,1.196],[.073,1.344],[.054,1.344]],p.bronze,mid?16:12);
    lathe(bore,O,Z,[[.054,1.344],[.049,1.166],[0,1.16]],p.black,mid?16:12);
    return;
  }
  lathe(bore,O,Z,[[.063,1.165],[.073,1.181],[.069,1.304]],p.steel,24);
  lathe(bore,O,Z,[[.069,1.304],[.075,1.326],[.071,1.344],[.056,1.344]],p.trim,24);
  // Six helical lands taper into the crown. Separate the edges from the
  // soot-dark grooves so only the chamfers catch the moving key light.
  const lining=[],lands=[];
  const point=(i,z,r,turn)=>{
    const a=pi*i/12+turn;
    return [r*Math.sin(a),-r*Math.cos(a),z];
  };
  const sections=Array.from({length:24},(_,j)=>{
    const r=(j%4===1||j%4===2)?.049:.055;
    return [point(j,1.344,.056,0),point(j,1.333,r,-.019),
      point(j,1.248,r,-.208),point(j,1.168,r,-.384)];
  });
  for(let i=0;i<24;i++) {
    const a=sections[i],b=sections[(i+1)%24];
    for(let j=0;j<3;j++){
      const metal=j===0&&i%4!==3?lands:lining;
      metal.push(...a[j],...b[j],...b[j+1],...a[j],...b[j+1],...a[j+1]);
    }
    lining.push(...a[3],...b[3],0,0,1.163);
  }
  poly(bore,lining,p.black);
  poly(bore,lands,p.iron);
}

function rotary(f,mount,s) {
  const {hi,mid,p,cyl,shaft,hub,block,tick,ring,loft,plate}=f;
  const pivot=joint(mount,[1.057*s,.637,-.207]);
  const slide=joint(pivot),barrels=joint(slide,[0,0,.582]);
  barrels.name='Rotary cannon '+s;
  tick((t,m,a,seed)=>{
    pivot.rotation.x=-.512-.044*Math.sin(1.847*t+seed+s*.22)-a*.154;
    slide.position.z=-.184*a;
    barrels.rotation.z=s*(.287*t+4.742*a);
  });
  loft(pivot,[[-.722,0,.535,.517],[-.611,0,.631,.643],[.297,0,.654,.686],[.491,0,.51,.499]],p.accent,.29);
  cyl(slide,[0,0,.385],Z,.279,.491,p.iron,24);
  cyl(barrels,[0,0,.577],Z,.067,1.178,p.dark,14);
  for(let i=0;i<5;i++) {
    const bore=group(group(barrels,O,[0,0,i*pi*.4]),[0,.136,0]);
    cyl(bore,[0,0,.578],Z,.063,1.182,p.steel,12,.063,true);
    muzzle(f,bore);
    if(!mid)continue;
    cyl(bore,[0,0,1.094],Z,.068,.127,p.dark,12,.068,true);
    if(hi){
      for(const z of [.176,.238,.971,1.161])cyl(bore,[0,0,z],Z,.071,.029,p.bronze,12,.071,true);
      shaft(bore,[0,.064,.238],[0,.064,.971],.007,p.bright,5,.007,true);
    }
  }
  for(const z of [.072,1.079]){
    cyl(barrels,[0,0,z],Z,.233,.123,p.bronze,20);
    if(mid)cyl(barrels,[0,0,z],Z,.242,.061,p.steel,20);
    if(hi)for(let i=0;i<10;i++){
      const clamp=group(barrels,[0,0,z],[0,0,i*pi/5]);
      cyl(clamp,[0,.242,0],Y,.017,.028,p.trim,6);
    }
  }
  if(!mid)return;
  const mantle=crown(f,pivot,[s*.347,0,-.119],[[.36,.375,-.064],[.242,.478,0],[-.152,.455,.012],[-.274,.317,-.022]],.074,p.armor,[0,s*pi/2,0]);
  louvres(f,mantle,[s*.137,.036,.026],.279,.204,4);
  hub(mantle,[-s*.236,.012,.012],Z,.112,.088,p.bronze);
  block(pivot,[0,.37,-.071],[.46,.097,.749],p.armor);
  cyl(pivot,[0,0,.453],Z,.326,.137,p.bronze,20);
  if(hi){
    for(const z of [.404,.477,.551])ring(pivot,[0,0,z],Z,.317,.016,p.steel,24);
    for(const q of sides){
      f.cable(pivot,[[q*.142,.354,-.291],[q*.14,.454,-.282],[q*.144,.454,.125],[q*.141,.357,.167]],.019,p.iron);
      for(const z of [-.523,-.436,-.348])block(pivot,[q*.306,0,z],[.069,.365,.051],p.steel);
    }
    plate(pivot,[0,.403,-.45],[[-.149,.021],[-.114,.126],[.115,.126],[.147,.021]],.06,p.steel);
  }
}

function feeder(f,mount,s){
  const {hi,mid,p,cyl,hub,block,shaft}=f;
  const drum=group(mount,[s*.896,-.154,-.652]);
  cyl(drum,O,X,.497,.726,p.dark,26);
  if(!mid)return;
  hub(drum,[s*.319,0,0],mul(X,s),.433,.162,p.steel);
  for(const q of sides)cyl(drum,[q*.239,0,0],X,.519,.071,p.bronze,26);
  if(hi){
    for(let i=0;i<14;i++){
      const lug=group(drum,O,[i*pi/7,0,0]);
      block(lug,[s*.395,.317,0],[.028,.248,.031],p.trim,0);
    }
    // Individual brass cartridges make the bend from the drum to the receiver.
    for(let i=0;i<29;i++){
      const t=i/28, theta=1.429+2.569*t;
      const round=group(drum,[t*s*.124,-.544*Math.cos(theta)+.446*t,-.539*Math.sin(theta)-.491*t],[theta,0,0]);
      cyl(round,O,X,.043,.314,p.bronze,8);
      shaft(round,[s*.15,0,0],[s*.273,0,0],.039,p.trim,8,.013);
      cyl(round,[-s*.11,0,0],X,.048,.039,p.trim,8);
      block(round,O,[.064,.096,.099],p.iron,0);
    }
  }
}

function makara(f,mount,s) {
  const {hi,mid,p,cable,plate,cyl}=f;
  const flank=group(mount,[s*1.493,.184,.016],[-.102,s*1.015,s*-.16]);
  const cape=crown(f,flank,O,[[.624,.312,-.279],[.497,.48,-.109],[.269,.581,.033],[-.104,.609,.189],[-.426,.602,.226,.077],[-.594,.409,.229,.091]],.148,p.armor);
  if(!mid)return;
  // Chased crocodile with a raised snout, hooked tail and dorsal scales.
  f.emboss(cape,die=>{
    plate(die,O,[[-.42,.019],[-.398,.147],[-.331,.082],[-.204,.128],[-.193,.199],[-.078,.144],[.169,.088],[.284,.139],[.308,.274],[.373,.23],[.389,.114],[.286,-.014],[.092,-.083],[-.053,-.057],[-.189,-.012],[-.31,-.055]],.033,p.trim,O,0);
    const stroke=(points,r=.018)=>cable(die,points.map(([x,y])=>[x,y,.027]),r,p.glint);
    if(hi) {
      stroke([[-.304,-.026],[-.379,-.076],[-.228,-.101],[-.128,-.034]]);
      stroke([[.356,.226],[.275,.284],[.246,.225],[.281,.206]]);
      for(const x of [-.116,.138]){
        stroke([[x,.053],[x-.058,-.099],[x+.025,-.19],[x-.075,-.197]],.027);
        for(let i=0;i<3;i++)stroke([[x-.04,-.193],[x-.097,-.192-.018*i]],.009);
      }
      for(let i=0;i<7;i++) {
        const x=-.133+i*.056;
        plate(die,[x,.117-x*.226,.025],[[-.035,0],[.019,.08],[.009,0]],.022,p.glint,O,0);
        cyl(die,[x,.048-x*.204,.031],Z,.013,.015,p.bronze,7);
      }
      cyl(die,[-.238,.074,.027],Z,.027,.029,p.accent,9);
    }
  },(x,y,z)=>[x,y+.011,.153-.483*y-.346*y*y-.423*x*x+z],.073);
  if(hi) {
    for(const q of sides){
      const cord=joint(flank,[q*.319,-.376,.083]);
      f.tick((t,m,a,seed)=>{cord.rotation.x=.05+.17*Math.sin(t*4+s+seed+q)+.24*m+.21*a;});
      for(let j=-2;j<=2;j++) f.shaft(cord,[.012*j,0,0],[.021*j,-.489+.033*j,.047],.009,p.cloth,6,.006);
      cyl(cord,[0,-.176,0],Y,.048,.073,p.trim,9);
    }
  }
}

function helm(f,b) {
  const {p,k,mid,hi,cyl,block,loft,lamp}=f;
  const head=joint(b,[0,k?.243:.633,k?.497:.159]);
  head.name='Tracking head';
  f.tick((t,m,a,seed)=>{head.rotation.y=.196*Math.sin(.93*t+seed)*(1-a);head.rotation.x=-.128*a+.032*Math.cos(2.17*t+seed);});
  if(k){
    loft(head,[[-.273,0,.743,.669],[.183,-.055,.767,.814],[.383,-.042,.528,.67]],p.iron,.327);
    crown(f,head,[0,.309,.407],[[.191,.224,-.339],[.115,.378,-.131],[.029,.427,.021],[-.113,.383,.098,.095]],.132,p.armor);
    cyl(head,[0,.009,.394],Z,.205,.137,p.bronze,24);
    if(hi)f.optic(head,[0,.008,.472],.187);
    else cyl(head,[0,.009,.468],Z,.123,.034,p.hot,14);
    for(const s of sides){
      f.shaft(head,[s*.197,-.114,.359],[s*.132,-.415,.487],.068,p.trim,12,.017);
      if(mid)f.hub(head,[s*.329,.011,.196],mul(X,s),.137,.095,p.trim);
    }
    if(hi)louvres(f,head,[0,-.264,.392],.219,.166,4);
  }else{
    loft(head,[[-.247,0,.471,.248],[-.074,.07,.671,.324],[.289,0,.548,.198]],p.dark);
    crown(f,head,[0,.163,.236],[[.096,.187,-.34],[.062,.269,-.115],[-.021,.341,.077],[-.073,.287,.111]],.063,p.armor);
    lamp(head,[0,.018,.306],.388,.049);
    if(mid)for(const s of sides) {
      f.hub(head,[s*.304,.04,.023],mul(X,s),.102,.072,p.bronze);
      f.shaft(head,[s*.273,.072,-.102],[s*.321,s>0?.471:.346,-.241],.013,p.steel,7,.005);
    }
  }
}

export function watch(f) {
  const {root,k,p,mid,hi,tick,block,hub,cyl,loft}=f;
  legs(f);
  const torso=joint(root,[0,1.849,0]),mount=joint(torso,[0,.398,-.021]);
  tick((t,m,a,seed)=>{
    torso.position.y=1.849+m*.049*Math.cos(2*(5.33*t+seed))-.038*a;
    mount.rotation.y=.066*Math.sin(1.653*t+seed)+.067*m*Math.cos(5.33*t+seed);
    mount.rotation.x=.021*Math.sin(2.82*t+seed)+.039*m-.057*a;
  });
  cyl(torso,O,X,.266,1.12,p.iron,18);
  cyl(torso,[0,.185,0],Y,.31,.479,p.dark,20);
  if(mid)for(let i=0;i<4;i++)cyl(torso,[0,.096*i-.013,0],Y,.343,.039,i===2?p.trim:p.steel,20);
  crown(f,torso,[0,.029,.356],[[.212,.209,-.063],[.049,.218,.035],[-.196,.143,.019]],.058,p.armor);
  loft(mount,[[-.758,.139,.814,.562],[-.412,.208,1.148,.817],[.267,.261,1.257,.755],[.558,.174,.894,.483]],p.iron,.25);
  block(mount,[0,.237,-.077],[2.526,.337,.532],p.steel);
  if(!k){
    crown(f,mount,[0,.188,.712],[[.287,.396,-.106],[.139,.524,.019],[-.219,.313,.071],[-.263,.246,.05]],.081,p.accent);
    f.lotus(mount,[0,.176,.784],.323,[.14,0,0]);
  }
  helm(f,mount);
  for(const s of sides){
    const pivot=group(mount,[s*.747,.206,0]);
    if(hi&&k){
      const hood=group(pivot,[s*.218,.184,.264],[0,s*.246,0]);
      f.shell(hood,[[-.419,.044,.433,.311],[.124,.019,.486,.294],[.304,-.042,.388,.244]],-1.387,1.387,.062,p.armor);
      f.shell(hood,[[.246,-.023,.43,.274],[.319,-.051,.406,.25]],-1.377,1.377,.074,p.trim);
      louvres(f,hood,[0,.031,.217],.469,.204,4);
    }
    if(mid&&k) {
      crown(f,pivot,[0,.128,.398],[[.29,.142,-.164],[.118,.211,-.047],[-.158,.203,.049]],.038,p.armor);
      louvres(f,pivot,[0,-.103,.405],.261,.229,4);
    }
    hub(pivot,O,mul(X,s),.392,.362,p.bronze);
    if(k) {
      rotary(f,mount,s); feeder(f,mount,s); makara(f,mount,s);
    }else{
      magazine(f,mount,s);
      crown(f,pivot,[0,.146,.416],[[.207,.138,-.144],[.04,.214,.014],[-.163,.233,.063]],.053,p.armor);
      if(mid)f.lamp(pivot,[0,-.151,.376],.226,.056);
    }
    if(mid) {
      const back=group(mount,[s*.266,.179,-.73],[0,pi,0]);
      louvres(f,back,O,.413,.389,6);
      f.ram(mount,[s*.336,-.219,0],[s*.924,.112,.123],.076);
      if(hi) {
        for(const q of sides) f.cable(mount,[[s*.489,.148,-.31],[s*.698,-.057,-.497],[s*1.027,.109,-.37],[s*1.23,.393,-.246]].map(([x,y,z])=>[x,y+q*.051,z]),.037,p.black,16);
        f.cable(mount,[[s*.624,.135,.29],[s*.586,-.051,.316],[s*.376,-.279,.101],[s*.18,-.226,-.123]],.039,p.black,17);
        f.lamp(back,[0,-.247,.014],.28,.054);
      }
    }
  }
}
