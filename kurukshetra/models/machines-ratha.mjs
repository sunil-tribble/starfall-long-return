import { X,Y,Z,O,sides,pi,group,joint,poly,mul,add,movingSurface } from './machines-forge.mjs';

const T=globalThis.THREE;

function wheel(f,root,x,z,r,axle) {
  const {k,p,hi,mid,tick,lathe,ring,shaft,cyl,block,loft,hub}=f;
  const s=Math.sign(x),axis=mul(X,s);
  const g=joint(root,[x,axle,z]);
  g.scale.setScalar(r);
  // The live axle travels the same distance at either end, so the smaller
  // front wheels turn faster. Rank clips require a whole turn per 1.92 s.
  const speed=(2*pi/1.92)*(hi?1.029/r:1);
  tick((time,move,attack,seed)=>{g.rotation.x=seed+(move>.01?time*speed:0);});
  // Turn the rim as a hollow ring so both the road and the opposite wheel
  // are visible between the spokes in profile. Choose segment counts
  // divisible by four after decimation so every tire starts on the road.
  lathe(g,O,axis,mid?[[.814,-.138],[.948,-.138],[.999,-.11],[1,.094],[.968,.14],[.822,.14],[.813,.126],[.814,-.138]]
    :[[.8,-.125],[1,-.125],[1,.125],[.8,.125],[.8,-.125]],k?p.iron:p.dark,hi?68:mid?42:48);
  lathe(g,O,axis,[[.804,.125],[.949,.14],[.931,.17],[.806,.17],[.804,.125]],k?p.steel:p.trim,hi?60:40);
  if(mid) {
    ring(g,[s*.171,0,0],axis,.843,.018,p.glint,44);
    if(hi) {
      ring(g,[s*.162,0,0],axis,.939,.01,p.bronze,64);
      ring(g,[-s*.136,0,0],axis,.841,.021,p.bronze,60);
      for(const t of [-.093,.091]) ring(g,[s*t,0,0],axis,1,.008,p.steel,60);
      if(!k) for(let j=0;j<56;j++) {
        const cleat=group(g,O,[j*pi/28,0,0]);
        // Herringbone grooves run in pairs between the two steel tires.
        for(const d of sides) {
          block(cleat,[d*.042,0,.996],[.09,.018,.021],p.iron,0,[0,0,d*.38]);
        }
      }
    }
  }
  const n=k?10:14;
  if(hi) {
    // Tapered brake drum, bright friction track and a dark inner rim.
    lathe(g,O,axis,[[.27,.121],[.358,.123],[.373,.137],[.361,.155],[.277,.146]],p.iron,32);
    ring(g,[s*.147,0,0],axis,.36,.009,p.bronze,36);
    lathe(g,O,axis,[[.852,.171],[.854,.175],[.877,.175],[.878,.17]],p.accent,48);
  }
  for(let i=0;i<n;i++) {
    const spoke=group(g,O,[2*pi*i/n,0,0]);
    loft(spoke,[[.12,0,.122,.089],[.49,0,.08,.058],[.837,0,.11,.082]],k?p.bronze:p.trim,.22,[s*.034,0,0]);
    if(mid) {
      shaft(spoke,[s*.115,0,.196],[s*.093,0,.823],.015,p.glint,6,.023);
      if(hi) {
        cyl(spoke,[s*.176,0,.897],axis,.023,.02,p.bronze,6);
        cyl(spoke,[s*.189,0,.897],axis,.013,.012,p.glint,6);
        block(spoke,[s*.036,0,.788],[.139,.134,.067],p.bronze,.15);
        // Ferrules secure each spoke at both ends. Keep the sight line
        // between them open so the ground reads through a spinning wheel.
        cyl(spoke,[s*.152,0,.319],axis,.018,.023,p.glint,6);
        block(spoke,[s*.098,0,.388],[.067,.084,.054],p.bronze,0);
        block(spoke,[s*.081,0,.717],[.08,.079,.042],p.steel,0);
        f.plate(spoke,[s*.175,0,.837],[[-.052,0],[0,-.036],[.052,0],[0,.036]],.013,p.glint,[0,s*pi/2,0],0);
      }
    }
    if(k) for(const phase of mid?[0,.5]:[.5]) {
      const tooth=group(spoke,O,[phase*2*pi/n,0,0]);
      loft(tooth,[[.992,0,.269,.075],[1.038,-.013,.223,.038],[1.061,-.023,.09,.017]],p.bronze,.13);
      if(hi) block(tooth,[s*.15,0,.977],[.03,.066,.101],p.steel,.11);
    }
  }
  cyl(g,[s*.032,0,0],axis,.208,.353,p.bronze,32,.284);
  hub(g,[s*.235,0,0],axis,.263,.127,p.trim);
  if(mid) ring(g,[s*.302,0,0],axis,.225,.026,p.glint,32);
  cyl(g,[s*.383,0,0],axis,.114,.145,k?p.trim:p.accent,12,k?.008:.067);
  if(hi) {
    ring(g,[s*.375,0,0],axis,.097,.012,p.bronze,24);
    for(let j=0;j<8;j++) {
      const key=group(g,O,[j*pi/4,0,0]);
      block(key,[s*.331,0,.157],[.031,.041,.059],p.bronze,0);
      cyl(key,[s*.354,0,.161],axis,.012,.019,p.bright,6);
    }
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

function lion(f,g) {
  const {p,mid,hi,plate,loft,cyl,ring,cable,ball}=f;
  const face=group(g,[0,.047,.118]);
  const mirror=(points,s)=>points.map(([x,y])=>[s*x,y]);
  if(mid) {
    ring(face,[0,.026,.013],Z,.294,.028,p.bronze,36);
    ring(face,[0,.026,.022],Z,.247,.014,p.trim,28);
  }
  // Layer the casting from the ring and swept mane up to the bridge and
  // paired cheek ridges. Sloping eye sockets stay readable at oblique angles.
  const n=mid?19:8;
  for(let i=0;i<n;i++) {
    const blade=group(face,[0,.019,.043],[0,0,i*(2*pi/n)]);
    plate(blade,O,[[.012,.161],[-.093,.257],[-.021,.236],[.034,i%2?.366:.406],
      [.074,.265],[.029,.161]],.081,i%3?p.bronze:p.trim);
    if(hi) plate(blade,[0,0,.051],[[-.035,.202],[.032,i%2?.316:.351],[.048,.264]],.041,p.glint);
  }
  loft(face,[[-.033,.031,.451,.402],[.058,.043,.489,.447],[.147,.056,.31,.389]],p.bronze,.28);
  loft(face,[[.088,.065,.297,.359],[.168,.046,.213,.341],[.206,-.014,.116,.172]],p.trim,.258);
  for(const s of sides) {
    plate(face,[0,0,.153],mirror([[.044,.105],[.17,.119],[.237,.06],[.187,-.081],
      [.163,-.166],[.083,-.112],[.059,-.021],[.149,.052]],s),.071,p.trim,[0,.21*s,0]);
    loft(face,[[.145,-.061,.095,.103],[.203,-.079,.139,.119],[.232,-.096,.101,.07]],p.trim,.312,[s*.061,0,0]);
    if(mid) {
      plate(face,[0,0,.181],mirror([[.023,.063],[.163,.097],[.115,.039],[.053,.026]],s),.034,p.dark);
      plate(face,[0,0,.206],mirror([[.021,.074],[.042,.145],[.193,.214],[.151,.157],[.229,.127],
        [.141,.103],[.038,.053]],s),.048,p.trim,[0,.088*s,0]);
      plate(face,[0,0,.204],mirror([[.051,.059],[.124,.078],[.083,.046]],s),.011,p.glint);
      cyl(face,[.087*s,-.148,.216],Y,.006,.081,p.glint,8,.022);
      if(hi) {
        ball(face,[s*.078,.062,.211],[.017,.011,.013],p.light,8);
        ball(face,[s*.065,-.092,.208],[.062,.048,.041],p.trim,12);
        ball(face,[s*.155,.173,.103],[.081,.097,.058],p.bronze,12);
        for(let i=0;i<3;i++) {
          cable(face,[[.112*s,-.036-i*.032,.206],[.156*s,-.051-i*.038,.198],
            [.196*s,-.026-i*.051,.143],[.218*s,.006-i*.043,.108]],.009,i%2?p.bronze:p.glint);
          plate(face,[0,0,.132],mirror([[.143,-.091+i*.057],[.244,-.11+i*.067],[.311,-.153+i*.087],[.196,-.177+i*.052]],s),
            .049,p.bronze,[0,.176*s,0]);
        }
        cable(face,[[.037*s,.128,.205],[.061*s,.193,.196],[.146*s,.242,.147],[.183*s,.264,.086]],.016,p.glint);
        for(let i=0;i<3;i++) ball(face,[s*(.03+i*.026),-.091,.236],[.007,.007,.005],p.bronze,7);
      }
    }
  }
  plate(face,[0,-.023,.225],[[-.073,.016],[-.03,-.034],[0,-.055],[.029,-.034],[.071,.016],[0,.031]],.061,p.bronze);
  plate(face,[0,-.189,.153],[[-.124,.031],[-.069,-.063],[0,-.093],[.069,-.063],[.124,.031],[0,-.01]],.102,p.trim);
  if(hi) {
    plate(face,[0,.159,.198],[[0,-.067],[-.034,.047],[0,.145],[.034,.047]],.044,p.glint);
    for(let i=-1;i<=1;i++) plate(face,[i*.042,-.211,.191],[[-.031,.018],[0,-.108],[.031,.018]],.043,p.bronze,[0,0,i*.17]);
  }
}

function prow(f,b) {
  const {p,k,hi,mid,loft,escutcheon,plate,lotus,lamp,beam,cyl}=f;
  if(!k) {
    const shield=escutcheon(b,[0,-.172,1.794],[[-.719,.685],[-.89,.163],[-.818,-.246],[-.43,-.498],[0,-.895],
      [.43,-.498],[.818,-.246],[.89,.163],[.719,.685]],.118,p.accent,[-.921,0,0]);
    plate(shield,[0,.117,.106],[[-.68,.538],[-.839,.039],[-.754,-.29],[-.342,-.467],[0,-.715],
      [.342,-.467],[.754,-.29],[.839,.039],[.68,.538]],.073,p.armor);
    if(hi) {
      f.medallion(shield,[0,.109,.151],.348);
      for(const s of sides) {
        plate(shield,[0,0,.151],[[.167,-.228],[.056,-.29],[0,-.552],[.105,-.36]]
          .map(([x,y])=>[s*x,y]),.019,p.accent,O,0);
        plate(shield,[0,0,.158],[[.396,.381],[.384,.193],[.464,.069],[.512,.254]]
          .map(([x,y])=>[s*x,y]),.019,p.trim);
        plate(shield,[0,0,.17],[[.422,.287],[.409,.208],[.459,.131],[.477,.246]]
          .map(([x,y])=>[s*x,y]),.013,p.accent,O,0);
      }
    } else lotus(shield,[0,.142,.151],.489);
    if(hi) for(const s of sides) {
      beam(shield,[s*.682,.472,.146],[s*.768,-.096,.146],.022,.021,p.trim);
      beam(shield,[s*.768,-.096,.146],[s*.208,-.463,.146],.022,.021,p.trim);
      for(let i=0;i<6;i++) {
        const a=group(shield,[s*(.157+i*.089),.472,.148]);
        cyl(a,O,Z,.017,.019,p.steel,6);
        cyl(a,[0,0,.012],Z,.007,.011,p.bright,6);
      }
      plate(shield,[0,0,.15],[[s*.583,.328],[s*.64,.201],[s*.573,-.149],[s*.211,-.362],
        [s*.528,-.126],[s*.579,.186]],.012,p.bronze);
      plate(shield,[0,0,.161],[[s*.658,.317],[s*.672,.239],[s*.602,-.168],[s*.32,-.322],
        [s*.591,-.161],[s*.661,.223]],.013,p.glint);
    }
  } else {
    const shield=escutcheon(b,[0,-.075,1.692],[[-.484,.49],[-.414,-.424],[0,-.618],[.414,-.424],[.484,.49]],
      .136,p.armor,[-.418,0,0]);
    lion(f,shield);
    if(hi) {
      for(const s of sides) {
        plate(shield,[0,0,.103],[[s*.35,.31],[s*.355,-.294],[s*.064,-.461],[s*.281,-.281],
          [s*.29,-.101],[s*.341,-.128]],.024,p.bronze);
        for(let i=0;i<4;i++) cyl(shield,[s*.366,-.242+i*.133,.11],Z,.018,.017,p.trim,7);
      }
      f.sun(shield,[0,-.41,.109],.13);
    }
    for(const i of [-2,-1,0,1,2]){
      const x=i*.37;
      cyl(b,[x,-.69+Math.abs(x)*.126,1.956],Y,.008,.367,p.trim,6,.073).rotation.x=-.55;
    }
  }
  for(const s of sides) {
    if(k) {
      for(let i=0;i<2;i++) {
        const wing=escutcheon(b,[.764*s,.12-.338*i,1.425+i*.215],
          [[-.435,.34],[-.466,-.182],[-.289,-.159],[.048,-.388],[.26,-.185],[.48,-.217],[.394,.37]],
          .096,i?p.accent:p.armor,[-.54,.316*s,0]);
        if(hi && i) {
          const vane=f.escutcheon(wing,[0,.047,.099],[[-.266,.112],[-.221,-.071],[0,-.149],[.231,-.064],[.276,.121]],.082,p.armor);
          for(let n=-2;n<=2;n++) f.block(vane,[n*.066,.009,.074],[.025,.129,.034],p.bronze,.092,[0,0,.19*s]);
        }
        if(mid && !i) {
          plate(wing,[0,.061,.079],[[-.301,.112],[-.262,-.079],[0,-.168],[.27,-.094],[.317,.1],[0,.036]],.025,p.trim);
          if(hi) for(let n=-2;n<=2;n++) cyl(wing,[n*.085,-.042,.101],Z,.023,.019,p.bronze,6);
        }
      }
    } else {
      const side=group(b,[s*.91,0,0]);
      loft(side,[[-1.408,.205,.32,.346],[-.821,.51,.39,.39],[-.275,.542,.35,.336],
        [.763,.218,.403,.292],[1.465,.094,.522,.285],[1.99,-.207,.402,.113]],p.armor);
      loft(side,[[.755,.066,.39,.18],[1.36,-.112,.537,.219],[2.034,-.278,.426,.176],[2.218,-.417,.054,.045]],p.accent);
      if(mid) {
        const lens=lamp(side,[s*.002,.121,1.642],.321,.119,[-1.009,0,0]);
        if(hi) for(const col of [-1,0,1]) f.block(lens,[.074*col,0,.054],[.013,.143,.01],p.iron,0,[0,0,.324*s]);
        for(const z of [-.616,.592]) beam(side,[s*.17,.421-z*.26,z-.18],[s*.174,.377-z*.26,z+.09],.032,.033,p.trim);
      }
    }
  }
}

function cableSilhouette(f,g) {
  const {p,cable,block,cyl}=f;
  cable(g,[[0,.326,.043],[0,.427,.243],[0,.415,.798],[0,.29,1.294]],.026,p.iron,15);
  for(const z of [.248,.721]) {
    block(g,[0,.411,z],[.126,.062,.051],p.bronze,.12);
    cyl(g,[0,.446,z],Y,.018,.023,p.bright,6);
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

function mortar(f,mount,s) {
  const {p,hi,mid,tick,cyl,lathe,hub,block,ram,ring,plate,loft,sun}=f;
  const pivot=joint(mount,[s*.462,.641,-.426]);
  tick((t,m,a,seed)=>{pivot.rotation.x=-.876+.026*Math.sin(2*t+seed)+.062*m-.084*a;});
  const g=joint(pivot);
  tick((t,m,a)=>{g.position.z=-.312*a*(.77+s*.23);});
  // The shadow at the base of the bore is recessed behind the bronze liner.
  cyl(g,[0,0,.539],Z,.376,1.935,p.iron,36,.279);
  cyl(g,[0,0,.802],Z,.369,1.26,p.armor,32,.286);
  lathe(g,O,Z,[[.281,1.322],[.323,1.489],[.326,2.109],[.307,2.153],[.258,2.153],
    [.257,2.076]],p.bronze,40);
  lathe(g,O,Z,[[.257,2.083],[.249,1.437],[.281,1.322]],p.black,40);
  cyl(g,[0,0,1.542],Z,.252,.014,p.black,30);
  if(hi) {
    // Cut the reflected bronze at the lip with the soot-dark liner.
    lathe(g,O,Z,[[.25,2.124],[.246,2.093],[.242,2.045],[.242,1.936]],p.iron,36);
    ring(g,[0,0,2.097],Z,.248,.008,p.black,36);
    for(let j=0;j<16;j++){
      const lug=group(g,O,[0,0,j*pi/8]);
      block(lug,[0,.325,1.993],[.061,.017,.077],p.dark,0);
      block(lug,[0,.331,2.027],[.069,.016,.013],p.trim,0);
      cyl(lug,[0,.286,2.156],Z,.011,.013,p.bright,6);
    }
  }
  for(const [z,r,d] of [[-.297,.409,.096],[.017,.39,.056],[.387,.366,.062],[1.438,.342,.074],[2.104,.343,.082]]) {
    cyl(g,[0,0,z],Z,r,d,p.trim,34,r,true);
    if(hi) for(const t of sides) ring(g,[0,0,z+t*(d*.5-.008)],Z,r,.008,p.glint,36);
  }
  for(const sign of sides) {
    block(g,[.336*sign,0,.571],[.121,.317,1.154],p.accent,.198);
    if(sign===s) hub(pivot,[.437*sign,0,0],mul(X,sign),.216,.089,p.bronze);
  }
  if(hi) for(const s of sides) {
    const panel=group(g,[s*.411,0,.677],[0,s*pi/2,0]);
    block(panel,O,[.839,.23,.022],p.bronze,.127);
    block(panel,[0,0,.014],[.782,.191,.021],p.armor,.127);
    for(let i=0;i<5;i++) block(panel,[(i-2)*.076,0,.028],[.049,.127,.026],p.dark,.09,[0,0,-s*.27]);
    for(const sign of sides) cyl(panel,[sign*.325,0,.033],Z,.026,.036,p.trim,7);
    const conduit=group(g,O,[0,0,.894*s]);
    cableSilhouette(f,conduit);
  }
  if(mid) {
    loft(g,[[-.4,.312,.426,.12],[.033,.343,.526,.17],[.735,.295,.48,.204],[1.268,.278,.323,.072]],p.armor);
    for(let i=0;i<8;i++) {
      const fillet=group(g,O,[0,0,i*pi/4]);
      block(fillet,[.007,.321,1.784],[.024,.029,.569],p.trim,0);
      if(hi) {
        const glyph=group(fillet,[.123,.304,1.782],[-pi/2,.39,0]);
        plate(glyph,O,[[0,.147],[-.088,0],[0,-.166],[.088,0]],.018,p.trim);
        plate(glyph,[0,-.01,.011],[[0,.083],[-.051,0],[0,-.081],[.051,0]],.011,p.accent);
        plate(glyph,[0,-.01,.019],[[0,.051],[-.024,0],[0,-.051],[.024,0]],.011,p.glint,O,0);
      }
    }
    if(hi) {
      sun(g,[0,.419,.58],.182,[-pi/2,0,0]);
      for(const z of [.168,.863,1.091]) {
        const h=.455-z*.088;
        block(g,[0,h,z],[.418,.038,.039],p.bronze,.126);
        for(const sign of sides) cyl(g,[.146*sign,h+.017,z],Y,.016,.023,p.glint,6);
      }
    }
  }
  if(mid) {
    loft(pivot,[[-.172,-.284,.533,.157],[.157,-.357,.591,.187],[.974,-.351,.421,.124]],p.dark);
    for(const side of sides) block(pivot,[side*.197,-.368,.564],[.048,.053,.793],p.bronze);
  }
  elevationJack(f,mount,pivot,[s*.462,.344,1.328],[0,-.394,.888],.119);
  ram(mount,[s*.461,-.143,-1.427],[s*.461,.682,-.643],.119);
}

function rail(f,mount) {
  const {p,hi,mid,tick,block,loft,hub,lamp,lotus,cable,cyl}=f;
  const cradle=joint(mount,[0,.776,-.515]);
  tick((t,m,a,seed)=>{cradle.rotation.x=-.215+.024*Math.sin(2*t+seed)-.079*a;});
  const g=joint(cradle);
  tick((t,m,a)=>{g.position.z=-.416*a;});
  loft(g,[[-.633,0,.43,.414],[-.448,0,.59,.558],[.58,0,.491,.481],[1.088,0,.381,.368],
    [3.991,0,.263,.217]],p.dark,.21);
  for(const s of sides) {
    block(g,[0,s*.153,2.618],[.28,.08,2.746],p.armor,.16);
    block(g,[s*.164,0,2.537],[.026,.096,2.675],p.lens,.14);
    block(g,[s*.179,0,2.569],[.017,.044,2.593],p.light,.18);
    if(hi) {
      block(g,[s*.188,0,2.561],[.012,.013,2.594],p.hot,0);
      for(const y of sides) block(g,[s*.147,y*.111,2.714],[.032,.025,2.347],p.trim,0);
    }
    loft(g,[[-.562,0,.09,.27],[-.337,0,.156,.482],[.262,0,.178,.452],[.99,.036,.101,.336]],
      p.accent,.19,[s*.263,0,0]);
    hub(cradle,[s*.372,0,0],mul(X,s),.19,.08,p.trim);
    if(mid) {
      lotus(g,[s*.38,.009,.581],.162,[0,pi*.5*s,0]);
      cable(g,[[.24*s,-.156,-.374],[.427*s,-.242,-.1],[.398*s,-.312,.418],[.18*s,-.137,.961]],.034,p.iron,13);
    }
    if(mid) {
      block(cradle,[s*.231,-.237,.511],[.135,.094,1.127],p.iron);
      block(cradle,[s*.278,-.214,.531],[.043,.05,1.032],p.trim);
    }
    elevationJack(f,mount,cradle,[s*.231,.474,.979],[s*.231,-.253,.969],.067);
  }
  for(const [z,w,d,m] of [[-.497,.568,.185,p.armor],[.341,.55,.196,p.trim],[.942,.498,.348,p.armor],
      [1.274,.438,.183,p.accent],[1.651,.426,.305,p.armor],[3.925,.431,.164,p.armor]]) {
    block(g,[0,0,z],[w,w*.962,d],m,.218);
    if(hi) block(g,[0,0,z+.45*d],[w*1.009,w*.962,.036],p.trim,.22);
  }
  if(mid) {
    block(g,[0,.192,2.758],[.147,.028,1.888],p.dark,.095);
    block(g,[0,.207,2.758],[.065,.019,1.834],p.lens,.095);
    block(g,[0,.216,2.811],[.027,.011,1.668],p.light,.074);
    if(hi) {
      for(const s of sides) {
        block(g,[s*.106,.195,2.739],[.019,.017,1.976],p.trim,0);
        for(let i=0;i<5;i++){
          const z=1.969+i*.389;
          block(g,[s*.116,.184,z],[.082,.041,.051],p.bronze,.047);
          cyl(g,[s*.109,.21,z],Y,.013,.017,p.bright,6);
          block(g,[s*.17,.107,z],[.037,.092,.066],p.iron,.158);
          block(g,[s*.175,-.112,z],[.037,.081,.067],p.bronze,.118);
          cyl(g,[s*.193,.109,z],X,.016,.022,p.glint,6);
          if(i<4) {
            const vane=group(g,[s*.182,0,z+.186],[0,s*pi/2,0]);
            for(const sign of sides) {
              block(vane,[0,sign*.079,0],[.271,.03,.025],p.accent,.16);
              for(let j=-2;j<=2;j++)block(vane,[j*.051,sign*.082,.016],[.022,.027,.009],p.trim,0,[0,0,s*.31]);
            }
          }
        }
      }
      block(g,[0,.284,-.036],[.381,.046,.663],p.iron,.143);
      for(let i=0;i<9;i++) block(g,[0,.318,-.285+i*.061],[.272,.021,.029],i%3?p.steel:p.trim,.096,[.281,0,0]);
      block(g,[0,.236,.625],[.28,.069,.231],p.armor,.184);
      for(const s of sides) cyl(g,[s*.081,.268,.633],Y,.024,.029,p.bronze,7);
    }
  }
  block(g,[0,0,4.012],[.339,.326,.055],p.dark,.237);
  block(g,[0,0,4.039],[.23,.225,.038],p.lens,.2);
  lamp(g,[0,0,4.057],.156,.103);
  if(hi) {
    for(const s of sides) {
      const lip=group(g,[0,.131*s,4.038]);
      block(lip,O,[.204,.049,.097],p.bronze,.12);
      for(let i=-2;i<=2;i++)block(lip,[.036*i,0,.056],[.016,.024,.026],p.iron,0);
      for(const q of sides)cyl(g,[s*.146,q*.081,4.043],Z,.012,.019,p.bright,6);
    }
  }
}

function deck(f,b) {
  const {p,k,hi,mid,loft,cyl,lathe,hub,beam,block,ram,ring,cable,escutcheon,lamp}=f;
  if(!mid) return;
  const face=k?p.armor:p.accent;
  lathe(b,[0,.556,-.424],Y,[[.641,-.051],[.749,-.049],[.782,-.024],[.782,.013],[.748,.04],[.623,.049]],p.iron,44);
  ring(b,[0,.613,-.424],Y,.704,.017,p.trim,40);
  for(const s of sides) {
    const chassis=group(b,[s*.591,0,0]);
    // Recess the elevation gear into the top deck. A picked-out service
    // cover covers the cast armature behind the breech.
    loft(chassis,[[.011,.399,.386,.194],[.428,.402,.374,.227],[.997,.263,.421,.201],[1.347,.194,.322,.096]],p.dark);
    loft(chassis,[[.411,.498,.346,.041],[.638,.461,.368,.105],[1.191,.293,.386,.096],[1.351,.237,.291,.067]],face,.149);
    const intake=group(chassis,[0,.443,.907],[-1.284,0,0]);
    block(intake,O,[.29,.509,.038],p.bronze,.116);
    block(intake,[0,0,.016],[.244,.461,.031],p.black,.126);
    for(let i=0;i<7;i++) block(intake,[0,-.184+i*.061,.037],[.227,.031,.045],i%3?p.steel:p.bronze,.059,[.276,0,0]);
    if(!k) lamp(intake,[0,-.319,.033],.183,.028);
    const pump=group(b,[s*.541,.38,-1.277]);
    block(pump,O,[.461,.239,.657],p.iron,.183);
    block(pump,[0,.118,0],[.403,.084,.596],p.bronze,.102);
    block(pump,[0,.161,0],[.351,.038,.527],face,.081);
    if(hi) {
      for(const x of sides) {
        beam(chassis,[x*.183,.496,.668],[x*.17,.269,1.312],.016,.027,p.trim,.081);
        for(const z of sides) cyl(pump,[x*.134,.19,z*.212],Y,.019,.022,p.glint,6);
      }
      for(let i=0;i<6;i++) block(pump,[0,.195,-.157+i*.064],[.203,.041,.033],p.dark,.046);
      const pipe=group(b,[s*.041,.012,0]);
      cable(pipe,[[s*.398,.58,-.619],[s*.552,.646,-.837],[s*.529,.594,-1.013],[s*.226,.432,-1.367]],.044,p.black,17);
      cable(pipe,[[s*.398,.573,-.595],[s*.597,.669,-.806],[s*.591,.611,-.962],[s*.24,.375,-1.298]],.019,p.bronze);
      const guard=group(b,[s*.988,0,-.044]);
      loft(guard,[[-1.396,.414,.081,.071],[-.752,.671,.096,.076],[-.363,.679,.101,.097],
        [.426,.51,.096,.071],[.789,.464,.124,.049],[1.409,.288,.051,.047]],p.trim);
      for(const n of [-.92,-.53,.032,.44,.87,1.166]) {
        const y=.596-.17*Math.max(n,0);
        block(guard,[0,y-.084,n],[.143,.131,.041],p.bronze,.126);
        cyl(guard,[s*.069,y-.069,n],X,.017,.037,p.glint,6);
      }
      const exposed=group(b,[.987*s,.139,-.134],[0,pi*s/2,0]);
      escutcheon(exposed,[0,-.027,.094],[[-.602,.133],[-.381,-.144],[.656,-.126],[.72,.133]],.071,p.dark);
      for(let i=0;i<7;i++) block(exposed,[.07-.077*(i-3),-.031,.162],[.047,.171,.066],p.bronze,.151,[0,0,-.331]);
      hub(exposed,[.489,-.007,.167],Z,.104,.052,p.trim);
    }
    if(k) {
      ram(b,[s*.269,.456,-1.607],[s*.269,.838,-.716],.105);
      hub(b,[s*.267,.422,-1.607],Z,.145,.123,p.bronze);
    } else {
      ram(b,[s*.337,.373,-1.459],[s*.282,.727,-.653],.082);
      const pylon=group(b,[s*.436,.497,-.235]);
      loft(pylon,[[-.464,.123,.187,.285],[-.137,.134,.213,.438],[.318,.059,.177,.209]],p.accent);
      hub(pylon,[s*.109,.131,-.083],mul(X,s),.193,.064,p.bronze);
    }
  }
  if(hi) for(let i=0;i<28;i++) {
    const swivel=group(b,[0,.612,-.424],[0,i*2*pi/28,0]);
    block(swivel,[0,0,.748],[.061,.035,.043],i%2?p.bronze:p.steel,.112);
    cyl(swivel,[0,.027,.746],Y,.014,.014,p.bright,6);
  }
  const engine=group(b,[0,.379,-1.33]);
  block(engine,O,[.523,.173,.609],p.dark,.151);
  for(let j=0;j<7;j++) cyl(engine,[0,.066,-.231+j*.077],X,.044,.417,j%2?p.bronze:p.steel,10);
  const bridge=group(b,[0,.343,.703],[-1.397,0,0]);
  escutcheon(bridge,O,[[-.361,.44],[-.316,-.483],[.316,-.483],[.361,.44]],.104,p.iron);
  for(let j=0;j<6;j++) {
    block(bridge,[0,-.343+j*.123,.114],[.483,.089,.058],j%2?face:p.steel,.116,[.299,0,0]);
    if(hi) for(const side of sides) cyl(bridge,[side*.185,-.343+j*.123,.149],Z,.014,.019,p.bright,6);
  }
  if(!k) {
    for(const x of [-.615,-.278,.278,.615]) cyl(b,[x,.447,1.131],Y,.021,.199,p.trim,10);
    cyl(b,[0,.539,1.131],X,.026,1.39,p.trim,12);
  }
}

export function ratha(f) {
  const {root,k,p,hi,mid,tick,loft,shaft,block,beam,ram,cyl,ring,hub,cable,lamp,escutcheon,lotus}=f;
  root.name=k?'Rudra Ratha':'Vajra Ratha';
  const b=joint(root,[0,1.17,0]);
  tick((t,m,a,seed)=>{
    b.position.y=1.17+m*(.044*Math.sin(9*t+seed)+.017*Math.sin(13*t))-.041*a;
    b.rotation.x=.023*m*Math.cos(8*t+seed)+.038*a;
  });
  loft(b,[[-1.582,-.054,1.384,.703],[-1.213,-.08,2.034,.842],[.596,-.13,2.092,.721],[1.74,-.258,1.434,.453]],p.dark);
  loft(b,[[-1.699,.224,1.53,.342],[-.72,.303,1.996,.43],[.278,.251,2.008,.34],[1.509,.002,1.589,.231]],p.accent);
  for(const z of sides) {
    const r=z===1?.865:1.029;
    const axle=r*(k?1.0615:hi?1.008:1);
    shaft(root,[-1.38,axle,z*1.032],[1.38,axle,z*1.032],.151,p.iron,18);
    for(const s of sides) {
      wheel(f,root,s*1.39,z*1.032,r,axle);
      beam(b,[s*.616,-.411,z*.374],[s*1.158,r-1.169,z*1.033],.127,.148,p.bronze);
      if(mid) {
        ram(b,[s*.853,-.178,z*.107],[s*1.159,r-1.112,z*1.069],.089);
        hub(b,[s*1.085,-.17,z*.37],mul(X,s),.177,.136,p.bronze);
        if(hi) {
          for(let i=0;i<4;i++) beam(b,[s*.516,-.44+i*.044,z*1.281],
            [s*1.127,-.251+i*.044,z*.879],.085,.023,i%2?p.steel:p.bronze,.074);
          cable(b,[[s*.88,.197,z*.283],[s*1.017,.089,z*.503],[s*1.131,-.04,z*.961]],.046,p.black,9);
        }
      }
    }
  }
  for(const s of sides) {
    const rot=[0,s*pi/2,0];
    escutcheon(b,[s*1.018,.06,-.135],[[-1.22,.051],[-.741,.36],[-.455,.481],[.236,.423],
      [1.171,.366],[1.18,-.149],[.646,-.212],[-.698,-.164]],.079,p.armor,rot);
    if(!k) {
      pavilion(f,b,[s*.709,.421,-.654]);
      finial(f,b,[s*.714,.291,.744],.094);
    } else {
      finial(f,b,[s*.781,.381,.335],.147);
      if(mid) pavilion(f,b,[s*.799,.342,-.868]);
    }
  }
  cyl(b,[0,.514,-.424],Y,.664,.242,p.iron,34);
  cyl(b,[0,.577,-.424],Y,.721,.087,p.bronze,32);
  deck(f,b);
  const mount=joint(b);
  tick((t,m,a,seed)=>{mount.rotation.y=.045*Math.sin(.95*t+seed)*(1-a);});
  if(k) for(const s of sides) mortar(f,mount,s);
  else rail(f,mount);
  prow(f,b);
  standard(f,b);
  const rear=group(b,[0,0,-1.586],[0,pi,0]);
  if(!k) {
    cyl(rear,[0,-.052,.09],X,.284,.881,p.lens,20);
    for(let i=-2;i<=2;i++) {
      lamp(rear,[0,i*.079-.048,.357-.011*i*i],.48,.044);
      if(mid) ring(rear,[i*.204,-.052,.088],X,.281,.024,p.bronze,28);
    }
    const apron=escutcheon(rear,[0,-.398,.364],[[-.592,.218],[-.373,-.207],[.373,-.207],[.592,.218]],.077,p.accent);
    lotus(apron,[0,.031,.071],.246);
    if(hi)for(const s of sides) {
      const axis=mul(X,s);
      cyl(rear,[s*.452,-.052,.09],axis,.287,.059,p.bronze,24,.248);
      hub(rear,[s*.478,-.052,.09],axis,.208,.076,p.steel);
      cable(rear,[[s*.534,-.052,.09],[s*.642,-.079,.201],[s*.711,.031,.175],[s*.658,.239,.027]],
        .041,p.black,7);
      for(const x of [.271,.333])cyl(apron,[s*x,.014,.068],Z,.019,.022,p.glint,6);
    }
  } else {
    for(const s of sides) {
      block(rear,[s*.47,-.131,.066],[.523,.489,.229],p.armor);
      lamp(rear,[s*.475,-.092,.18],.331,.054);
      if(hi) {
        for(const q of sides){
          block(rear,[s*(.47+q*.198),-.129,.191],[.032,.407,.044],p.bronze,.117);
          for(const y of [-.291,.036])cyl(rear,[s*(.47+q*.198),y,.222],Z,.012,.019,p.glint,6);
        }
        block(rear,[s*.467,-.226,.184],[.316,.122,.034],p.iron);
        for(let i=-2;i<=2;i++)block(rear,[s*.467+i*.054,-.226,.207],[.031,.08,.017],p.steel,0,[0,0,.223*s]);
        cable(rear,[[s*.564,.055,.069],[s*.561,.205,.195],[s*.423,.344,.146],[s*.243,.362,0]],.031,p.black,8);
      }
    }
    if(hi) {
      const lock=escutcheon(rear,[0,.238,.118],[[-.304,.117],[-.235,-.089],[0,-.169],[.235,-.089],[.304,.117]],
        .066,p.iron,O,p.bronze);
      f.sun(lock,[0,0,.058],.116);
      for(const s of sides)cyl(lock,[s*.2,0,.054],Z,.023,.022,p.trim,7);
    }
  }
  return root;
}
