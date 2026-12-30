import {X,Y,Z,O,sides,pi,group,joint,poly,mul,add,movingSurface} from './machines-forge.mjs';
import {crown,louvres} from './machines-die.mjs';

const T=globalThis.THREE;

function wheel(f,s,q) {
  const {root,hi,mid,k,p,tick,shaft,lathe,cyl,block,loft,ring}=f;
  const r=k?(q<0?1.062:.951):(q<0?.917:.976);
  const g=joint(root,[s*1.377,r,q*1.036]);
  g.name='Wheel '+s+' '+q;
  g.scale.setScalar(r);
  tick((t,m)=>{g.rotation.x=m*t*2*pi/1.92;});
  const axis=mul(X,s),d=k?.23:.142;
  const rim=k?.929:1;
  // Open hub, iron shoe and inward rolled flange. Keep the bearing
  // stationary when the hull rocks on its sprung leaf supports.
  lathe(g,O,axis,mid?[[.816,-d+.031],[.837,-d],[rim-.036,-d],[rim,-d+.035],[rim,d-.035],[rim-.036,d],[.841,d],[.817,d-.033],[.816,-d+.031]]
    :[[.811,-d],[rim,-d],[rim,d],[.811,d],[.811,-d]],k?p.iron:p.steel,48);
  if(mid) {
    lathe(g,O,axis,[[.788,d-.064],[.861,d-.058],[.895,d+.012],[.854,d+.034],[.816,d+.038],[.788,d-.064]],p.trim,48);
    if(hi) {
      for(const t of sides) {
        ring(g,[s*t*(d-.011),0,0],axis,rim-.022,.011,p.bright,56);
        ring(g,[s*t*(d+.021),0,0],axis,.837,.013,p.glint,52);
      }
      ring(g,[s*(d+.018),0,0],axis,.89,.011,p.bronze,52);
      for(const t of [-1,0,1])cyl(g,[t*d*.617,0,0],axis,rim+.001,.014,p.dark,48,rim+.001,true);
    }
  }
  const count=k?14:12;
  for(let i=0;i<count;i++){
    const spoke=group(g,O,[2*pi*i/count,0,0]);
    const stock=group(spoke,O,[-pi/2,0,0]);
    loft(stock,[[.146,-s*.101,.135,.131],[.438,-s*.039,.116,.079],[.759,-s*.023,.142,.103],[.833,-s*.016,.159,.123]],k?p.bronze:p.trim);
    if(mid) {
      const a=[s*.171,.216,0],b=[s*.067,.789,0];
      shaft(spoke,a,b,.023,k?p.trim:p.glint,7,.012);
      block(spoke,[s*.046,.756,0],[.142,.066,.132],p.bronze,0);
      if(hi) {
        for(const y of [.294,.711]){
          const x=s*(y>.5?.038:.091);
          block(spoke,[x,y,0],[.176,.041,.121],p.glint,.106);
          cyl(spoke,[x+s*.094,y,0],axis,.022,.023,p.bronze,7);
        }
        cyl(spoke,[s*(d+.007),.901,0],axis,.019,.033,p.bright,6);
      }
    }
    if(k){
      const cleat=group(spoke,[0,.927,0],[0,.121*s,0]);
      block(cleat,[0,.019,0],[.431,.061,.073],p.bronze,0);
      if(mid) {
        shaft(cleat,[-s*.241,.029,.009],[s*.231,.029,.009],.035,p.steel,8);
        if(hi)for(const t of sides)
          shaft(cleat,[t*.236,.029,0],[t*.191,.061,-.036],.045,p.trim,8,.009);
      }
    }
  }
  cyl(g,O,axis,.226,d*2+.188,p.iron,24);
  lathe(g,O,axis,[[.26,d-.087],[.312,d+.012],[.297,d+.069],[.217,d+.128],[.134,d+.164],[.003,d+(k?.382:.259)]],p.trim,32);
  if(mid) {
    for(const [x,r] of [[.04,.308],[.119,.222],[.152,.152]])cyl(g,[s*(d+x),0,0],axis,r,.032,p.bronze,26);
    if(hi) {
      ring(g,[s*(d+.086),0,0],axis,.271,.014,p.glint,32);
      for(let j=0;j<10;j++) {
        const lug=group(g,O,[j*pi/5,0,0]);
        cyl(lug,[s*(d+.125),.202,0],axis,.026,.032,p.steel,6);
      }
    }
  }
}

function carriage(f,hull){
  const {root,hi,mid,k,p,cyl,loft,block,shaft,beam,ram,cable}=f;
  loft(hull,[[-1.609,.068,1.233,.448],[-1.29,.031,1.918,.642],[-.54,.063,2.146,.785],[.67,-.043,2.196,.643],[1.411,-.137,1.676,.434]],p.iron,.198);
  for(const q of sides){
    cyl(root,[0,.931,q*1.036],X,.118,2.742,p.steel,16);
    for(const s of sides) {
      wheel(f,s,q);
      if(!mid)continue;
      const spring=group(root,[s*.889,.962,q*1.036]);
      for(let j=0;j<(hi?4:1);j++){
        const n=hi?5:2;
        const path=i=>{const t=(2*i/n-1)*(1-j*.109);return [0,.114*t*t-.034*j,.641*t];};
        for(let i=0;i<n;i++) beam(spring,path(i),path(i+1),.122,.026,p.bronze,0);
      }
      block(spring,O,[.183,.247,.169],p.steel);
      if(hi) {
        for(const v of sides) {
          cyl(spring,[0,.094,.081*v],X,.028,.211,p.bright,6);
          ram(spring,[0,.021,.094*v],[0,.304,.416*v],.069);
        }
        shaft(spring,O,[s*.318,.016,0],.141,p.dark,16);
      }
    }
  }
  const engine=group(hull,[0,.033,-1.488],[0,pi,0]);
  cyl(engine,[0,.061,0],X,.31,1.359,p.dark,22);
  for(const q of sides) {
    const rail=group(hull,[q*.895,0,0]);
    loft(rail,[[-1.421,.072,.367,.419],[-1.216,.326,.371,.582],[-.519,.371,.387,.643],[.177,.402,.438,.533],[.958,.216,.434,.343],[1.537,-.057,.314,.273]],p.armor);
    finial(f,rail,[0,.647,-.51],.079);
    if(mid){
      const screen=group(engine,[q*.55,.089,.144]);
      louvres(f,screen,[0,0,.088],.265,.313,5);
      for(let j=0;j<5;j++)cyl(engine,[q*(.105+.086*j),.061,0],X,.314,.047,j%2?p.trim:p.light,22);
      if(hi) {
        cable(rail,[[q*.113,.322,-1.374],[q*.117,.634,-.997],[q*.204,.635,.074],[q*.208,.499,.639],[q*.166,.233,1.19]],.028,p.trim);
        for(let j=0;j<9;j++) {
          const z=-.819+j*.196;
          cyl(rail,[q*.199,.431-.198*z,z],X,.025,.074,p.bronze,6);
        }
        cable(engine,[[q*.177,.329,.181],[q*.298,.296,.356],[q*.501,.257,.319],[q*.585,.124,.076]],.026,p.steel,9);
      }
    }
  }
  const apron=crown(f,engine,[0,-.142,.329],[[.157,.483,-.029],[.049,.456,.011],[-.206,.327,.063]],.056,k?p.armor:p.accent,[-.077,0,0]);
  if(mid) {
    if(k)f.sun(apron,[0,-.049,.062],.151);
    else f.lotus(apron,[0,-.023,.066],.186);
  }
}
function finial(f,g,o,r) {
  const {p,mid,lathe}=f;
  lathe(g,o,Y,mid?[[r*.41,0],[r*.58,r*.23],[r*.53,r*.51],[r*.34,r*.59],[r*.83,r*1.05],[r*.84,r*1.23],
    [r*.5,r*1.52],[r*.32,r*1.73],[r*.58,r*1.9],[0,r*3.48]]:[[r*.45,0],[r,r*1.29],[0,3.48*r]],p.trim,12);
}

function pavilion(f,g,o) {
  const {p,k,hi,mid,cyl,block,loft}=f;
  const b=group(g,o);
  block(b,O,[.445,.064,.453],p.bronze);
  for(const x of sides) for(const z of sides) {
    cyl(b,[x*.156,.203,z*.155],Y,.027,.43,p.trim,10);
    if(hi) for(const h of [.038,.311,.38]) cyl(b,[x*.156,h,z*.155],Y,.041,.043,p.glint,8);
  }
  if(mid) {
    cyl(b,[0,.188,0],Y,.064,.222,p.lens,12);
    cyl(b,[0,.185,0],Y,.065,.144,p.light,12);
    block(b,[0,.381,0],[.459,.067,.473],p.bronze);
    if(hi) {
      f.ring(b,[0,.105,0],Y,.104,.011,p.trim,18);
      f.ring(b,[0,.272,0],Y,.104,.011,p.trim,18);
      for(const q of sides) for(const s of sides) {
        f.shaft(b,[s*.154,.072,q*.154],[s*.064,.343,q*.154],.011,p.glint,6);
      }
    }
  }
  loft(b,[[-.029,0,.49,.49],[0,0,.453,.453],[.088,0,.131,.131],[.13,0,.078,.078]],k?p.bronze:p.trim,.22,[0,.414,0],[-pi/2,0,0]);
  finial(f,b,[0,.535,0],.078);
}

// A fixed seam on the rail and a free hem on the other end. Both faces
// are wound explicitly because the unit baker only retains opaque materials.
function cloth(g,material,fn,n,m) {
  const v=[];
  for(let i=0;i<n;i++) for(let j=0;j<m;j++) {
    const a=fn(i/n,j/m),b=fn((i+1)/n,j/m),c=fn((i+1)/n,(j+1)/m),d=fn(i/n,(j+1)/m);
    v.push(...a,...b,...c,...a,...c,...d,...a,...c,...b,...a,...d,...c);
  }
  poly(g,v,material);
}

// A travelling fold reaches each loose end later than its tie. Twist the
// hem about the cloth centre line, keeping the points on the mast pinned.
function streamer(f,g,material,shape,offset) {
  if(!f.hi)return cloth(g,material,shape,f.mid?12:6,1);
  const n=28,m=5,geometry=new T.PlaneGeometry(1,1,n,m);
  const {position}=geometry.attributes;
  const color=new Float32Array(position.count*3),surface=new Float32Array(color.length);
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
    const row=i+j*(n+1),edge=j===0||j===m;
    const metal=edge?f.p.trim:material;
    position.setXYZ(row,...shape(i/n,j/m));
    metal.color.toArray(color,3*row);
    surface[row*3]=metal.metalness;
    surface[row*3+1]=metal.roughness;
  }
  geometry.setAttribute('color',new T.BufferAttribute(color,3));
  geometry.setAttribute('surface',new T.BufferAttribute(surface,3));
  const ribbon=movingSurface(g,geometry,'Ratha streamer'), rest=position.array.slice();
  f.tick((t,move,attack,seed)=>{
    const {geometry}=ribbon, {position}=geometry.attributes;
    const force=.088+.069*move+.043*attack;
    for(let i=0;i<=n;i++){
      const u=i/n, phase=11*u-6.3*t+offset+seed;
      const bend=force*u*Math.sin(phase);
      const lateral=.059*u*Math.cos(phase*.63);
      const twist=.058*u*(1-u*u)*Math.cos(phase);
      for(let j=0;j<=m;j++){
        const row=i+j*(n+1),k=row*3,edge=(2*j/m-1)*twist;
        position.setXYZ(row,rest[k]+lateral+edge,rest[k+1]+bend,rest[k+2]+edge*.41);
      }
    }
    position.needsUpdate=true;
    geometry.computeVertexNormals();
  });
}
function standard(f,b) {
  const {p,k,mid,hi,tick,cyl,shaft,lotus,sun}=f;
  const flags=k?[1]:sides, span=k?.97:.79;
  for(const s of flags) {
    const x=s*span;
    cyl(b,[x,1.25,-1.184],Y,.029,2.54,p.bronze,14);
    if(mid) for(const h of [.46,.53,1.28,1.79,1.9,2.39]) cyl(b,[x,h,-1.184],Y,.052,.052,p.trim,14);
    finial(f,b,[x,2.475,-1.184],.086);
    const flutter=joint(b,[x,k?2.354:1.68,-1.184]);
    tick((t,m,a,seed)=>{
      flutter.rotation.x=.068*Math.sin(3.7*t+seed+s)+.114*m;
      flutter.rotation.y=s*(.09*Math.cos(3.4*t+seed)+.14*a);
    });
    const ends=k?[-.19,.08]:mid?[0,-.377]:[0];
    for(const offset of ends) {
      streamer(f,flutter,k?p.cloth:p.saffron,(u,v)=>[
        s*u*(.37+.16*Math.sin(6*u))+(k?offset*Math.min(8*u,1):0),
        (k?0:offset)+.15*Math.sin(10*u+offset*11)*u-.18*u-(v-.5)*.148*(1-u*u),
        (-1.624-offset*.72)*u+.09*Math.sin(u*12)*(v-.5)],offset*11+s);
    }
  }
  const panel=joint(b,[k?.97:0,2.415,-1.184]);
  if(!k) shaft(panel,[-span,0,0],[span,0,0],.019,p.bronze,10);
  if(k) {
    shaft(panel,[.003,0,0],[1.044,0,0],.024,p.bronze,12);
    panel.rotation.y=.38;
  }
  tick((t,m,a,seed)=>{panel.rotation.x=(k?.2:.08)+.126*m+.076*Math.sin(t*2.9+seed)+a*.067;});
  const flag=(u,v)=>[k?u*.967:(2*u-1)*span,
    (k?-1.012:-.688)*v-.062*Math.sin(pi*u)+.026*v*Math.sin(u*8),
    -.063*(1+Math.sin(2*pi*u))*(.7+v*.47)-.075*k*v];
  cloth(panel,p.cloth,flag,hi?24:mid?12:6,hi?8:mid?4:1);
  if(mid) for(const s of [0,.973]) cloth(panel,p.trim,(u,v)=>add(flag(u,s+.027*v),[0,0,.004]),hi?24:12,1);
  if(hi) {
    for(let i=0;i<=8;i++) {
      const u=i/8;
      const point=flag(u,0);
      shaft(panel,[point[0],0,0],point,.009,p.trim,6);
      cyl(panel,[point[0],0,0],X,.031,.034,p.glint,8);
    }
  }
  // Stamp both sides of the insignia directly into the billowing fabric.
  for(const s of sides) {
    f.emboss(panel,die=>{
      if(k) sun(die,O,.33);
      else lotus(die,O,.314,O,p.glint);
    },(x,y,d)=>{
      const u=.5+s*x/(k?.967:2*span),v=.5-y/(k?1.012:.688);
      return add(flag(u,v),[0,0,s*(.009+d)]);
    },.102);
    if(hi) {
      const u=s===1?0:1;
      f.cable(panel,Array.from({length:13},(_,i)=>flag(u,i/12)),.011,p.trim);
      if(s===1) for(let i=0;i<7;i++) {
        const l=i/7;
        f.cable(panel,[flag(l,.049),flag(l+.052,.043),flag(l+.104,.055)].map(p=>add(p,[0,0,.006])),.004,p.glint);
      }
    }
  }
  if(k) for(const i of [0,1,2]) {
    const tail=joint(panel,flag((i+.49)/3,.967));
    tick((t,m,a,seed)=>{tail.rotation.x=.52+.168*Math.cos(4*t+seed+i)+.65*m;});
    cloth(tail,p.cloth,(u,v)=>[.31*(v-.5)*(1-u)+.05*Math.sin(8*u+i),
      -u*[.74,.46,.946][i],.18*u*Math.sin(6*u+i)+.16*v*u],hi?15:7,2);
  }
}
// The weapon pivots about X. Pin a hydraulic jack to the rotating saddle
// so recoil slides the barrel through its support without pulling the ram
// out of either hinge. The two nested moving parts retain rigid dimensions.
function elevationJack(f,mount,saddle,base,tip,r) {
  const {p,mid,hi,cyl,shaft,block,tick}=f;
  const tube=joint(mount,base),rod=joint(tube);
  const anchor=group(saddle,tip);
  const stroke=f.k?1.22:.655;
  const at=t=>[0,t*stroke,0];
  shaft(tube,O,at(.52),r,p.steel,16);
  shaft(rod,at(-.71),O,.638*r,p.bright,16);
  const foot=group(mount,base);
  for(const lug of [anchor,foot]) {
    cyl(lug,O,X,r*1.16,r*2.58,p.bronze,16);
    if(mid) {
      cyl(lug,O,X,r*.72,r*2.91,p.steel,12);
      cyl(lug,O,X,r*.49,r*3.07,p.trim,8);
    }
  }
  block(foot,[0,-r*.81,0],[r*2.73,r*1.39,r*2.86],p.iron);
  block(anchor,[0,r*.71,0],[r*2.49,r*1.19,r*3.29],p.dark);
  if(mid) {
    shaft(tube,at(.375),at(.521),r*1.07,p.bronze,16);
    shaft(tube,at(.52),at(.559),r*.91,p.trim,16);
    shaft(rod,at(-.185),at(-.061),r*.8,p.dark,14);
  }
  if(hi) {
    for(const t of [.138,.195,.252,.309]) shaft(tube,at(t),at(t+.029),r*1.055,p.dark,16,undefined,true);
    for(const s of sides) {
      const x=s*r*1.029;
      shaft(tube,[x,stroke*.129,0],[x,stroke*.445,0],r*.101,p.trim,8);
      for(const z of sides) cyl(foot,[x,-r*.106,z*r*1.12],Y,r*.157,r*.23,p.bright,6);
    }
  }
  tick(()=>{
    const a=saddle.rotation.x,cos=Math.cos(a),sin=Math.sin(a);
    const dy=saddle.position.y+tip[1]*cos-tip[2]*sin-base[1];
    const dz=saddle.position.z+tip[1]*sin+tip[2]*cos-base[2];
    tube.rotation.x=Math.atan2(dz,dy);
    rod.position.y=Math.hypot(dy,dz);
  });
}


function lion(f,mask) {
  const {p,hi,mid,ball,plate,cyl,shaft,loft,cable}=f;
  const face=group(mask,[0,.036,.089],[.074,0,0]);
  const n=hi?24:mid?15:9;
  for(let i=0;i<n;i++){
    const flame=group(face,[0,0,.014],[0,0,i*2*pi/n]);
    const l=i%3?.356:.416;
    loft(flame,[[-.053,.288,.089,.178],[.026,.263,.12,.178],[.103,.234,.083,.196]],i%2?p.bronze:p.trim);
    shaft(flame,[0,.263,.073],[.066,l,.018],.061,p.trim,7,.003);
    if(hi)shaft(flame,[0,.174,.128],[.081,l+.037,.017],.017,p.glint,7,.002);
  }
  ball(face,[0,.017,.123],[.238,.218,.123],p.bronze,20);
  ball(face,[0,-.143,.171],[.133,.086,.072],p.trim,14);
  loft(face,[[.129,.049,.317,.29],[.219,.044,.19,.24],[.283,-.017,.116,.084]],p.trim,.28);
  for(const s of sides){
    const mirror=path=>path.map(([x,y])=>[s*x,y]);
    ball(face,[s*.061,-.072,.239],[.079,.062,.051],p.trim,14);
    plate(face,[0,0,.223],mirror([[.019,.071],[.177,.113],[.131,.03],[.064,.018]]),.035,p.dark);
    plate(face,[0,0,.239],mirror([[.024,.068],[.106,.151],[.219,.169],[.143,.086],[.063,.049]]),.046,p.trim);
    shaft(face,[s*.099,-.086,.246],[s*.078,-.183,.269],.019,p.glint,9,.004);
    if(mid) {
      ball(face,[s*.092,.059,.248],[.028,.014,.01],p.light,11);
      ball(face,[s*.171,.168,.137],[.058,.072,.048],p.trim,13);
      shaft(face,[s*.059,.068,.258],[s*.232,.214,.147],.034,p.glint,9,.001);
      if(hi){
        for(let j=0;j<4;j++){
          const y=-.086+j*.019;
          cable(face,[[s*.062,y,.287],[s*.162,y-.026,.238],[s*.231,y+.014,.193],[s*.287,y+.048+j*.021,.105]],.009,p.glint);
          shaft(face,[s*.125,.046-.021*j,.21],[s*.213,-.094-j*.027,.129],.031,p.trim,8,.007);
        }
        cable(face,[[s*.022,.089,.246],[s*.012,.178,.227],[s*.097,.216,.193],[s*.114,.302,.11]],.014,p.glint);
      }
    }
  }
  plate(face,[0,-.035,.298],[[-.065,.026],[-.032,-.016],[0,-.039],[.032,-.016],[.065,.026],[0,.039]],.036,p.bronze);
  if(mid)for(let i=-1;i<=1;i++)cyl(face,[i*.042,-.217,.192],Y,.006,.116,p.trim,8,.031);
}

function plough(f,hull){
  const {mid,hi,p,shaft,cyl,plate}=f;
  const face=group(hull,[0,-.019,1.677],[-.46,0,0]);
  const center=crown(f,face,O,[[.422,.436,-.036],[.234,.486,.019],[-.388,.427,.071],[-.601,.316,.054,.118]],.081,p.armor);
  lion(f,center);
  for(let i=-3;i<=3;i++){
    const x=.328*i;
    const y=Math.abs(i)%2?.074:0;
    shaft(face,[x,-.429+y,-.097],[x*1.064,-.853+y,.052],.069,p.trim,9,.007);
    if(mid)cyl(face,[x,-.461+y,-.073],Y,.086,.093,p.bronze,12);
  }
  for(const s of sides){
    const wing=group(face,[s*.794,0,-.261],[0,s*.419,0]);
    for(let j=0;j<2;j++){
      const seg=crown(f,wing,[0,.164-.371*j,-.147*j],[[.267,.392,-.073],[.153,.437,.013],[-.163,.421,.086],[-.309,.338,.097,.134]],.107,p.armor);
      if(mid) {
        plate(seg,[0,.036,.063],[[-.309,.086],[0,.019],[.316,.086],[.255,.013],[0,-.086],[-.254,.017]],.023,p.trim);
        if(hi) {
          for(let k=-3;k<=3;k++)cyl(seg,[k*.087,.012+.024*Math.abs(k),.077-k*k*.004],Z,.016,.022,p.bronze,7);
          louvres(f,seg,[0,-.128,.091],.239,.131,3);
        }
      }
    }
  }
  if(hi)f.sun(face,[0,-.434,.083],.122);
}

function mortar(f,mount,s){
  const {hi,mid,p,cyl,shaft,lathe,hub,block,tick,ring,plate}=f;
  const cradle=joint(mount,[s*.479,.653,-.377]);
  const gun=joint(cradle);
  gun.name='Mortar '+s;
  tick((t,m,a,seed)=>{
    cradle.rotation.x=-.856-.044*Math.cos(t*1.361+seed)+.172*a;
    gun.position.z=-a*.307;
  });
  cyl(cradle,O,X,.275,.849,p.dark,24);
  hub(cradle,[s*.388,0,0],mul(X,s),.227,.157,p.bronze);
  cyl(gun,[0,0,.559],Z,.344,1.879,p.armor,32,.265);
  lathe(gun,O,Z,[[.278,1.398],[.306,1.476],[.318,1.955],[.339,1.982],[.339,2.039],[.255,2.039],[.241,1.428]],p.bronze,32);
  cyl(gun,[0,0,1.514],Z,.255,.063,p.black,24);
  lathe(gun,O,Z,[[.251,2.031],[.245,2.014],[.226,1.562]],p.dark,32);
  if(mid) {
    for(const [z,r] of [[-.226,.367],[.207,.357],[.584,.344],[1.293,.296],[1.466,.319],[1.989,.344]]){
      cyl(gun,[0,0,z],Z,r,.047,p.trim,28,r,true);
      if(hi)ring(gun,[0,0,z-.025],Z,r,.011,p.glint,32);
    }
    const sleeve=crown(f,gun,[s*.331,0,.674],[[.235,.311,-.087],[.091,.533,.018],[-.164,.48,.014],[-.229,.381,-.039]],.039,p.armor,[0,s*pi/2,0]);
    louvres(f,sleeve,[0,0,.018],.496,.172,4);
    if(hi) {
      for(let i=0;i<10;i++){
        const ridge=group(gun,O,[0,0,pi*i/5]);
        shaft(ridge,[0,.354,.157],[0,.278,1.328],.013,p.bronze,8);
        shaft(ridge,[0,.311,1.497],[0,.32,1.963],.009,p.trim,6);
        plate(ridge,[0,.321,1.734],[[0,-.137],[.055,0],[0,.126],[-.055,0]],.012,p.trim,[-pi/2,0,0],0);
        cyl(ridge,[0,.328,1.736],Y,.031,.017,p.bronze,6);
      }
      f.cable(cradle,[[s*.331,.093,.044],[s*.356,.137,.36],[s*.244,.257,.803],[s*.192,.253,1.064]],.031,p.iron,13);
    }
  }
  elevationJack(f,mount,cradle,[s*.479,.372,1.023],[0,-.33,.657],.109);
}

function beak(f,hull){
  const {p,hi,mid,loft,block,cyl}=f;
  const nose=group(hull,[0,-.034,1.711],[-.849,0,0]);
  const shape=[[.653,.503,-.009],[.341,.68,.058],[-.247,.644,.131,.117],[-.613,.278,.069,.198],[-.909,.027,.015]];
  crown(f,nose,[0,-.046,-.089],shape,.122,p.accent);
  const face=crown(f,nose,[0,.141,.029],[[.487,.493,-.047],[.29,.668,.043],[-.142,.521,.107,.093],[-.544,.052,.073,.087]],.109,p.armor);
  f.emboss(face,d=>f.lotus(d,O,.453),(x,y,z)=>[x,y+.023,.116-.279*x*x-.131*y-.206*y*y+z]);
  for(const s of sides) {
    const wing=group(hull,[s*.838,.011,0]);
    loft(wing,[[.729,.199,.383,.268],[1.172,.107,.496,.279],[1.541,-.017,.632,.206],[1.867,-.128,.551,.136],[2.091,-.224,.301,.067]],p.armor,.251);
    loft(wing,[[1.208,.037,.493,.219],[1.551,-.117,.623,.207],[1.977,-.21,.361,.113],[2.203,-.324,.058,.046]],p.accent);
    f.lamp(wing,[0,.072,1.643],.364,.087,[-1.166,0,0]);
    if(mid) {
      const flashing=group(wing,[0,.219,1.049]);
      f.beam(flashing,[s*.151,.014,.033],[s*.151,.227,-.441],.031,.037,p.trim);
      if(hi) {
        f.beam(flashing,[s*.107,.061,-.041],[s*.106,.391,-.819],.046,.044,p.trim);
        for(let j=0;j<3;j++)f.cyl(flashing,[s*.107,.152+j*.091,-.229-j*.222],Y,.031,.078,p.bronze,8);
      }
      f.beam(wing,[s*.221,.236,1.079],[s*.213,-.169,1.988],.031,.046,p.trim);
      if(hi) {
        for(let i=-1;i<2;i++)block(wing,[i*.092,.086,1.654],[.013,.041,.144],p.steel,0,[.381,s*.443,0]);
        for(let j=0;j<5;j++)cyl(wing,[s*.179,.18-.039*j,1.342+j*.107],Y,.016,.041,p.bronze,6);
      }
    }
  }
}

function rail(f,mount){
  const {hi,mid,p,block,loft,cyl,hub,shaft,tick}=f;
  const bed=joint(mount,[0,.781,-.231]);
  const gun=joint(bed);
  gun.name='Thunder rail';
  tick((t,m,a,seed)=>{
    bed.rotation.x=-.147-.032*Math.cos(1.634*t+seed)+.078*a;
    gun.position.z=-.351*a;
  });
  cyl(bed,O,X,.273,1.18,p.iron,22);
  loft(gun,[[-.918,.029,.429,.376],[-.757,.024,.604,.539],[.582,0,.577,.507],[1.206,0,.371,.331]],p.accent,.226);
  block(gun,[0,0,2.107],[.283,.288,2.814],p.iron,.218);
  block(gun,[0,0,3.473],[.327,.33,.161],p.trim,.246);
  block(gun,[0,0,3.549],[.261,.264,.047],p.dark,.233);
  f.lamp(gun,[0,0,3.583],.133,.137);
  for(const s of sides){
    hub(bed,[s*.553,0,0],mul(X,s),.244,.139,p.trim);
    block(gun,[0,s*.148,2.344],[.357,.094,2.162],p.armor,.179);
    block(gun,[s*.142,0,2.366],[.016,.088,2.104],p.light,.053);
    crown(f,gun,[s*.317,0,.015],[[.291,.426,-.097],[.138,.601,.042],[-.132,.607,.031],[-.278,.424,-.091]],.061,p.armor,[0,s*pi/2,0]);
    if(mid) {
      f.lotus(gun,[s*.374,.023,.012],.212,[0,s*pi/2,0]);
      block(gun,[s*.153,0,2.377],[.017,.022,2.017],p.hot,0);
      for(const v of sides)shaft(gun,[s*.177,v*.103,1.239],[s*.177,v*.103,3.432],.021,p.trim,9);
      if(hi) {
        for(let j=0;j<8;j++){
          const z=1.409+j*.286;
          block(gun,[0,s*.151,z],[.369,.098,.023],p.bronze,0);
          cyl(gun,[s*.18,.144,z],X,.021,.019,p.bright,7);
        }
        louvres(f,gun,[s*.291,0,-.637],.224,.202,4,[0,s*pi/2,0]);
        f.cable(bed,[[s*.461,-.096,-.057],[s*.415,-.149,.529],[s*.246,-.167,.739],[s*.214,-.159,.943]],.026,p.steel,17);
      }
    }
  }
  if(hi) {
    for(let j=0;j<5;j++)block(gun,[0,.193,.791+j*.078],[.379,.043,.039],p.bronze);
    for(const s of sides) {
      f.cable(mount,[[s*.544,.212,.823],[s*.576,.383,.756],[s*.567,.514,.257],[s*.553,.628,-.047]],.043,p.steel,14);
      for(const q of sides)f.cyl(mount,[s*.567,.476,.507+q*.084],Y,.047,.173,p.bronze,10);
    }
  }
  for(const z of [.699,.817,1.124,1.251])block(gun,[0,0,z],[.491,.466,.084],z<1?p.trim:p.armor,.216);
  elevationJack(f,mount,bed,[0,.298,1.159],[0,-.211,.718],.081);
}

export function ratha(f){
  const {root,p,k,mid,hi,tick,cyl,block}=f;
  const hull=joint(root,[0,1.174,0]);
  tick((t,m,a,seed)=>{
    hull.position.y=1.174+.023*m*Math.cos(6.545*t+seed)-a*.067;
    hull.rotation.z=.017*m*Math.sin(6.545*t+seed);
    hull.rotation.x=.021*m*Math.sin(3.272*t+seed)-.057*a;
  });
  carriage(f,hull);
  const mount=joint(hull,[0,.074,-.088]);
  tick((t,m,a,seed)=>{mount.rotation.y=.053*Math.sin(.832*t+seed)*(1-a);});
  cyl(mount,[0,.299,-.316],Y,.783,.258,p.steel,26);
  if(mid) {
    cyl(mount,[0,.423,-.316],Y,.775,.056,p.bronze,26);
    if(hi)for(let i=0;i<14;i++){
      const key=group(mount,[0,.461,-.316],[0,i*pi/7,0]);
      cyl(key,[0,0,.703],Y,.026,.034,p.trim,6);
    }
  }
  for(const s of sides){
    block(mount,[s*.537,.473,-.189],[.204,.469,.974],p.accent);
    if(!k||s<0)pavilion(f,hull,[s*.749,.408,-.937]);
    if(mid)louvres(f,hull,[s*.417,.342,.773],.526,.381,5,[-1.216,0,0]);
  }
  standard(f,hull);
  if(k) {
    plough(f,hull);
    for(const s of sides)mortar(f,mount,s);
  } else {
    beak(f,hull);rail(f,mount);
  }
}
