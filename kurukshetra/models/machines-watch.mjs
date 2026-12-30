import { X,Y,Z,O,sides,pi,group,joint,mul,add,mix } from './machines-forge.mjs';
import { legs } from './machines-legs.mjs';

function pelvis(f,b) {
  const {p,hi,mid,k,cyl,block,loft,ram,hub,escutcheon,cable,lamp}=f;
  const g=group(b,[0,-.409,-.067]);
  cyl(g,O,X,.287,1.074,p.dark,24);
  cyl(g,[0,.201,0],Y,.303,.558,p.steel,22,.241);
  for(const s of sides) {
    hub(g,[s*.442,0,0],mul(X,s),.301,.161,p.bronze);
    block(g,[s*.312,.076,.095],[.291,.274,.355],p.iron,.18);
    if(mid) {
      lamp(g,[s*.317,.143,.281],.154,.035);
      ram(g,[s*.228,.041,.196],[s*.374,.497,.192],.071);
      if(hi) {
        cable(g,[[.336*s,.02,-.118],[.31*s,-.264,-.294],[.191*s,-.311,-.134],[.064*s,-.171,.103]],.046,p.black,13);
        for(const v of [-1,1]) cyl(g,[.427*s+.038*v,0,.265],Z,.021,.046,p.trim,7);
      }
    }
  }
  loft(g,[[-.238,-.047,.573,.414],[.117,-.018,.476,.445],[.292,.046,.342,.378]],p.iron);
  const central=escutcheon(g,[0,.029,.331],[[-.229,.227],[-.136,-.235],[.142,-.235],[.234,.228],[.084,.143],[-.08,.143]],
    .089,k?p.bronze:p.armor,[.265,0,0],k?p.trim:p.steel);
  if(mid) {
    block(central,[0,-.047,.071],[.029,.272,.027],p.trim,.103);
    for(const s of sides) block(central,[s*.09,-.047,.071],[.019,.189,.029],p.bronze,.102,[0,0,-s*.148]);
    for(let i=0;i<5;i++) cyl(g,[0,.155+i*.067,0],Y,.314,.044,i===2?p.light:i%2?p.bronze:p.dark,20);
  }
}

function visor(f,turret) {
  const {k,p,mid,hi,tick,loft,shell,lamp,block,cyl,ball,hub,plate,ring}=f;
  const g=joint(turret,k?[0,.196,.468]:[0,.522,.116]);
  tick((t,m,a,seed)=>{
    g.rotation.y=.147*Math.sin(1.743*t+seed)*(1-a);
    g.rotation.x=.025*Math.sin(t*2.5+seed)-.084*a;
  });
  if(k) {
    ball(g,[0,0,-.071],[.488,.434,.391],p.dark,24);
    loft(g,[[-.201,.023,.794,.579],[.143,.038,.727,.511],[.314,-.042,.405,.391]],p.iron,.24);
    const hat=[[-.509,.067,.362,.292],[-.243,.037,.604,.432],[.001,.035,.576,.401],[.326,.017,.464,.268]];
    for(const s of sides) {
      shell(g,hat,.021*s,1.533*s,.119,p.armor);
      if(mid) {
        shell(g,hat.map(([z,y,w,h])=>[z,y,w+.014,h+.016]),s*.592,s*.626,.046,p.bronze);
        hub(g,[s*.428,-.046,.069],mul(X,s),.139,.117,p.bronze);
        if(hi) {
          plate(g,[s*.223,-.166,.221],[[-.108*s,.134],[-.092*s,-.253],[.026*s,-.067],[.143*s,.042],[.117*s,.184]],
            .111,p.bronze,[.121,.279*s,0]);
          cyl(g,[s*.231,-.226,.299],Y,.006,.182,p.trim,8,.039);
        }
      }
    }
    shell(g,[[.295,.017,.498,.301],[.368,.027,.46,.236]],-1.504,1.504,.077,p.trim);
    // Tapered two-piece respirator with amber aperture and heat vanes.
    plate(g,[0,-.241,.299],[[-.156,.16],[-.064,-.195],[0,-.238],[.062,-.186],[.151,.165]],.121,p.steel,[.239,0,0]);
    if(mid) for(let i=0;i<4;i++) block(g,[0,-.188-i*.054,.373-.012*i],[.129-i*.016,.024,.034],p.dark,.139);
    if(mid) for(const side of sides) {
      const fang=group(g,[.158*side,-.218,.316],[.093,.282*side,-.269*side]);
      loft(fang,[[-.121,.049,.183,.267],[.033,0,.123,.209],[.113,.037,.039,.12]],p.iron,.21);
      cyl(fang,[0,-.146,.012],Y,.007,.223,p.bronze,8,.046);
      if(hi) {
        for(let j=0;j<3;j++) block(fang,[0,.062-.045*j,.077],[.083,.016,.049],p.bronze,.059);
        const point=[side*.072,.119,-.143];
        f.cable(fang,[point,[side*.152,.006,-.058],[.161*side,-.118,-.102],[side*.093,-.139,-.305]],.034,p.black,8);
      }
    }
    cyl(g,[0,.016,.336],Z,.187,.159,p.black,26,.16);
    cyl(g,[0,.016,.428],Z,.147,.043,p.bronze,24,.126);
    ball(g,[0,.016,.459],[.117,.117,.064],p.lens,20);
    ball(g,[0,.016,.485],[.082,.082,.052],p.light,18);
    if(mid) {
      ring(g,[0,.016,.44],Z,.128,.013,p.trim,26);
      ball(g,[0,.017,.526],[.047,.047,.021],p.hot,16);
      if(hi) {
        ring(g,[0,.016,.482],Z,.103,.009,p.steel,28);
        // The aperture is recessed between the moving upper and lower guards.
        for(const sign of sides) {
          const guard=group(g,[0,.016,.524],[0,0,sign*.196]);
          block(guard,[0,sign*.061,0],[.117,.017,.021],p.bronze,.114);
          block(guard,[sign*.078,0,0],[.012,.064,.011],p.iron,0);
        }
        for(let i=0;i<8;i++) {
          const stop=group(g,[0,.016,.449],[0,0,i*pi/4]);
          cyl(stop,[0,.142,0],Z,.012,.015,p.dark,6);
        }
      }
    }
  } else {
    loft(g,[[-.356,.023,.362,.274],[-.116,.051,.563,.363],[.199,.057,.608,.314],[.283,.032,.496,.211]],p.dark);
    loft(g,[[-.328,.14,.403,.112],[-.135,.199,.541,.173],[.175,.173,.666,.164],[.337,.139,.607,.094]],p.armor);
    if(mid) {
      f.escutcheon(g,[0,.278,-.023],[[-.202,.168],[-.183,-.197],[.195,-.193],[.216,.099],[.149,.168]],.044,p.armor,[-1.478,0,0],p.bronze);
      f.cyl(g,[0,.173,-.166],Y,.199,.23,p.iron,18);
      if(hi) {
        for(let i=0;i<5;i++) block(g,[0,.309-.004*i,-.149+i*.043],[.219,.034,.019],p.steel,.061,[.195,0,0]);
        for(const side of sides) f.cyl(g,[.146*side,.297,.122],Y,.016,.024,p.trim,7);
      }
    }
    block(g,[0,.016,.28],[.509,.112,.103],p.black,.214);
    lamp(g,[0,.018,.338],.235,.051);
    if(hi) {
      f.optic(g,[0,.018,.371],.073);
      for(let i=-1;i<=1;i++)block(g,[i*.039,-.061,.311],[.021,.035,.058],p.trim,0);
    }
    for(const s of sides){
      block(g,[.27*s,.012,.173],[.121,.171,.198],p.steel,.186,[0,s*.315,0]);
      if(mid) {
        lamp(g,[s*.179,.031,.338],.033,.023);
        hub(g,[s*.257,.054,-.056],mul(X,s),.111,.101,p.bronze);
        cyl(g,[.243*s,.218,-.167],Y,.024,.463,p.steel,8,.009).rotation.z=-.24*s;
        if(hi) {
          block(g,[s*.189,.221,.051],[.041,.014,.398],p.trim,.069,[.115,0,0]);
          for(let i=0;i<3;i++) block(g,[s*.167,.176,.345-.059*i],[.021,.023,.029],p.iron,0);
        }
      }
    }
  }
}

function torso(f,g) {
  const {p,k,hi,mid,block,hub,shell,lamp,beam,cyl,loft,escutcheon,lotus,ram,cable,ring}=f;
  loft(g,[[-.602,.125,.909,.596],[-.376,.164,1.333,.716],[.169,.175,1.378,.684],[.537,.096,.819,.488]],
    p.iron,.216);
  cyl(g,[0,.228,-.046],X,.252,2.382,p.dark,24);
  for(const s of sides) {
    hub(g,[.744*s,.229,-.045],mul(X,s),.304,.261,p.trim);
    ram(g,[s*.39,.02,-.123],[s*1.001,.107,-.05],.104);
    if(mid) {
      cable(g,[[s*.282,.03,.212],[s*.517,-.051,.23],[s*.849,-.036,.139],[s*1.112,.193,.148]],.062,p.black,13);
      for(const side of sides) {
        cyl(g,[s*(.717+side*.109),.23,-.047],X,.31,.028,p.steel,24);
        if(hi) ring(g,[s*(.686+side*.118),.23,-.047],X,.296,.013,p.bronze,26);
      }
    }
    const hock=group(g,[s*.481,.183,.291],[0,s*.325,0]);
    loft(hock,[[-.286,.041,.417,.501],[.041,.051,.357,.466],[.231,.043,.296,.304]],p.dark);
    loft(hock,[[-.357,.246,.295,.169],[.035,.217,.464,.243],[.281,.153,.337,.134]],p.armor);
    if(mid) {
      block(hock,[0,.059,.224],[.184,.146,.066],p.bronze);
      lamp(hock,[0,.054,.268],.104,.037);
      if(hi) {
        for(const i of [-1,1]) cyl(hock,[i*.096,.186,.291],Z,.017,.021,p.steel,7);
        block(hock,[0,.259,.125],[.041,.069,.269],p.trim,.083,[.316,0,0]);
      }
    }
  }
  if(!k) {
    const chest=escutcheon(g,[0,.186,.533],[[-.385,.289],[-.301,-.173],[-.164,-.242],[.169,-.243],[.293,-.177],[.389,.289],
      [.173,.213],[-.171,.214]],.129,p.accent,[-.19,0,0]);
    lotus(chest,[0,.027,.101],.258);
    const reactor=group(g,[0,.017,-.521],[0,pi,0]);
    cyl(reactor,O,X,.172,.619,p.lens,24);
    cyl(reactor,[0,0,.036],X,.137,.46,p.light,24);
    if(mid) {
      for(const s of sides) {
        cyl(reactor,[s*.295,0,0],X,.198,.054,p.trim,22);
        cable(reactor,[[s*.265,.016,.049],[s*.352,.046,.108],[s*.416,.248,.099],
          [s*.526,.407,.03],[.875*s,.314,-.157]],.062,p.steel,12);
      }
      for(let i=-2;i<=2;i++) ring(reactor,[i*.105,0,.02],X,.162,.011,i%2?p.bronze:p.iron,24);
      if(hi) for(let i=0;i<4;i++) block(reactor,[0,.277+i*.047,.014],[.413,.022,.056],p.bronze,.11);
    }
  } else {
    const rear=group(g,[0,.238,-.436],[0,pi,0]);
    for(let i=0;i<3;i++) {
      const r=group(rear,[0,.161-.214*i,.027+i*.098],[.179,0,0]);
      shell(r,[[-.181,-.013,.48,.211],[.061,-.017,.453,.184],[.282,-.063,.418,.171]],-1.318,1.318,.089,p.armor);
      if(mid) {
        shell(r,[[.257,-.073,.428,.189],[.294,-.076,.412,.178]],-1.326,1.326,.038,p.bronze);
        if(hi) for(const s of sides) beam(r,[s*.16,.138,-.09],[s*.151,.079,.267],.019,.019,p.trim);
      }
    }
    for(const s of sides) {
      block(rear,[s*.224,-.353,.354],[.163,.299,.087],p.iron);
      lamp(rear,[s*.224,-.353,.41],.078,.19);
      if(hi) for(let i=-2;i<=2;i++) block(rear,[s*.224,-.353+i*.037,.474],[.091,.011,.013],p.steel,0);
    }
  }
  visor(f,g);
}

function lotusBattery(f,g,s) {
  const {p,hi,mid,loft,block,hub,ring,ram,cyl,lotus,escutcheon,lamp,tick}=f;
  const hinge=joint(g,[s*1.357,.522,.017]);
  tick((t,m,a,seed)=>{hinge.rotation.x=-.293+.038*Math.sin(2*t+seed+s)+m*.042-a*.189;});
  const pod=joint(hinge);
  tick((t,m,a)=>{pod.position.z=-.084*a;});
  const n=.281;
  loft(pod,[[-.934,0,.961,.888],[-.671,0,1.026,.971],[.646,0,1.042,.988],[.846,0,.958,.906]],p.dark,.108);
  if(mid) {
    const inner=group(pod,[-.542*s,.102,.043],[0,-s*pi/2,0]);
    const cover=escutcheon(inner,O,[[-.587,.277],[-.637,-.132],[-.326,-.249],[.319,-.203],[.54,-.127],[.612,.222]],
      .056,p.armor,O,p.bronze);
    if(hi) {
      block(cover,[0,.031,.047],[.601,.227,.047],p.dark,.172);
      for(let i=0;i<9;i++) block(cover,[.243-i*.06,.027,.078],[.031,.196,.019],p.steel,.149,[0,0,-.271]);
      for(const x of sides) {
        block(cover,[.418*x,.017,.049],[.094,.282,.05],p.bronze,.139);
        for(const y of sides) cyl(cover,[.418*x,.019+.104*y,.089],Z,.021,.029,p.glint,6);
      }
    }
  }
  const sideskin=group(pod,[.501*s,0,-.026],[0,s*pi/2,0]);
  escutcheon(sideskin,[0,0,.008],[[-.68,.441],[-.785,.214],[-.756,-.244],[-.373,-.246],
    [-.188,-.441],[.677,-.442],[.776,-.333],[.748,.406]],.086,p.armor);
  if(mid) {
    if(hi) {
      for(const sign of sides) {
        const wing=group(sideskin,[.025,-.027,.079]);
        f.plate(wing,O,[[.071,.097],[.334,.157],[.364,.083],[.188,-.024],[.36,.03],
          [.346,-.038],[.137,-.113]].map(([x,y])=>[sign*x,y]),.021,p.trim);
        f.plate(wing,[0,0,.012],[[.14,.081],[.327,.133],[.301,.102],[.124,.035]]
          .map(([x,y])=>[sign*x,y]),.009,p.accent,O,0);
        for(let j=0;j<3;j++) {
          const rib=group(sideskin,[sign*.568,-.157+j*.081,.094],[0,0,.314*sign]);
          block(rib,O,[.104,.041,.035],p.iron,.111);
          block(rib,[0,.013,.016],[.102,.011,.024],p.trim,0);
        }
      }
      f.medallion(sideskin,[.025,-.027,.096],.207);
    } else lotus(sideskin,[.049,-.079,.081],.232);
    if(hi) {
      block(sideskin,[0,.227,.08],[1.395,.034,.022],p.dark,.144);
      block(sideskin,[0,.249,.082],[1.391,.012,.019],p.trim,0);
      for(let i=0;i<4;i++) block(sideskin,[-.326+i*.061,.32,.078],[.026,.094,.024],p.steel,.126,[0,0,-.348]);
      const visor=group(sideskin,[.264,.309,.082]);
      block(visor,O,[.214,.121,.035],p.iron,.137);
      lamp(visor,[0,.003,.022],.141,.038);
    }
    for(const z of [-.496,.426]) {
      block(pod,[s*.559,0,z],[.064,.918,.079],p.bronze,.108);
      if(hi) for(const h of [-.336,.336]) {
        block(pod,[s*.596,h,z],[.041,.103,.099],p.trim);
        cyl(pod,[s*.625,h,z],X,.024,.022,p.dark,6);
      }
    }
  }
  for(const sign of sides) {
    loft(pod,[[-.883,0,.837,.085],[-.665,0,.983,.119],[.621,0,.967,.119],[.887,0,.875,.097]],
      p.armor,.132,[0,sign*.489,0]);
    block(pod,[sign*.488,0,.06],[.091,.871,1.651],p.armor,.139);
    if(mid) {
      if(hi) {
        block(pod,[sign*.419,0,.861],[.027,.843,.101],p.bronze,.16);
        for(const u of sides) {
          const corner=group(pod,[sign*.423,u*.418,.872],[0,0,sign*u*pi/4]);
          block(corner,O,[.094,.217,.131],p.armor,.164);
          for(const h of sides) cyl(corner,[0,.064*h,.067],Z,.016,.014,p.steel,6);
        }
      }
      block(pod,[sign*.464,0,.869],[.067,.836,.109],p.trim,.116);
      block(pod,[0,sign*.439,.875],[.849,.067,.109],p.trim,.116);
      if(hi) {
        for(const z of [-.638,.607]) {
          block(pod,[0,sign*.555,z],[.941,.044,.096],p.trim,.071);
          for(const x of [-.396,.396]) cyl(pod,[x,sign*.583,z],Y,.022,.029,p.steel,6);
        }
      }
    }
  }
  if(mid) {
    const hatch=escutcheon(pod,[0,.545,0],[[-.389,.455],[-.372,-.492],[.371,-.489],[.406,.316],[.294,.452]],
      .061,p.armor,[-pi/2,0,0]);
    if(hi) {
      f.medallion(hatch,[0,-.082,.049],.25);
      block(hatch,[0,.293,.048],[.552,.186,.024],p.dark,.113);
      for(let i=0;i<6;i++)block(hatch,[0,.206+i*.035,.067],[.509,.017,.026],i%2?p.bronze:p.steel,0,[.31,0,0]);
      for(const q of sides){
        f.cable(hatch,[[q*.266,-.286,.052],[q*.313,-.266,.115],[q*.313,.043,.115],[q*.266,.096,.05]],.018,p.bronze);
        for(let i=0;i<4;i++)cyl(hatch,[q*.331,-.28+.111*i,.051],Z,.016,.024,p.bright,6);
      }
    } else lotus(hatch,[0,.047,.048],.268);
  }
  // Feed all nine darts through the fixed guide tubes together. Opposite
  // banks alternate their strokes, keeping the rack rigid under recoil.
  const rack=hi?joint(pod):pod;
  if(hi)tick((t,m,a)=>{rack.position.z=.078*a*(.79+s*.21);});
  for(let ix=-1;ix<=1;ix++) for(let iy=-1;iy<=1;iy++) {
    const socket=group(pod,[ix*n,iy*n,.821]);
    const dart=hi?group(rack,[ix*n,iy*n,.821]):socket;
    cyl(socket,[0,0,.023],Z,.134,.109,p.black,20);
    cyl(socket,[0,0,.113],Z,.112,.137,p.steel,20,.099);
    cyl(dart,[0,0,.216],Z,.093,.108,p.gem,16,.039);
    cyl(dart,[0,0,.305],Z,.039,.07,p.light,16,.004);
    if(mid) {
      cyl(socket,[0,0,.173],Z,.106,.033,p.trim,18,.098);
      if(hi) {
        ring(socket,[0,0,.076],Z,.126,.009,p.bronze,22);
        ring(socket,[0,0,.118],Z,.116,.007,p.bright,20);
        cyl(dart,[0,0,.139],Z,.086,.115,p.lens,16,.083);
        cyl(dart,[0,0,.198],Z,.084,.026,p.bronze,16,.076);
        ring(dart,[0,0,.215],Z,.071,.006,p.glint,16);
        for(let j=0;j<4;j++){
          const brace=group(dart,O,[0,0,j*pi/2+pi/4]);
          block(brace,[0,.058,.242],[.014,.015,.086],p.bright,0,[.421,0,0]);
        }
      }
    }
  }
  for(const i of sides) for(const j of sides) {
    const vent=group(pod,[i*.219,j*.207,-.959]);
    block(vent,O,[.39,.373,.159],p.steel,.13);
    block(vent,[0,0,-.081],[.318,.307,.059],p.black,.123);
    if(mid) {
      block(vent,[0,0,-.114],[.229,.223,.016],p.iron,.16);
      if(hi) for(let n=-2;n<=2;n++) block(vent,[0,n*.046,-.13],[.246,.022,.031],p.bronze,.069);
    }
  }
  const cradle=group(g,[s*1.28,.013,-.071]);
  block(cradle,O,[.481,.38,.647],p.iron,.206);
  hub(cradle,[s*.226,.037,.022],mul(X,s),.184,.089,p.trim);
  block(cradle,[0,-.114,0],[.497,.216,.67],p.armor,.117);
  if(mid) {
    lamp(cradle,[0,-.119,.353],.309,.045);
    ram(cradle,[s*.229,-.016,.069],[s*.216,.231,.503],.077);
  }
}

// Raised Makara relief on the outboard shoulder cuirass. The spine, curved
// snout, scales and swept tail read from the side and from above.
function makara(f,g) {
  const {p,hi,mid,plate,cyl,cable}=f;
  plate(g,O,[[-.392,.109],[-.272,.173],[-.162,.163],[-.087,.218],[-.11,.12],[.028,.084],[.142,-.052],
    [.217,-.121],[.319,-.109],[.394,.032],[.348,.116],[.29,.102],[.266,.046],[.236,.131],[.143,.174],
    [.263,.192],[.374,.151],[.434,.027],[.401,-.109],[.303,-.185],[.165,-.191],[-.032,-.096],
    [-.168,.009],[-.249,.032],[-.357,.015],[-.262,.077],[-.417,.048]],.023,p.trim);
  if(mid) {
    cyl(g,[-.207,.113,.017],Z,.022,.014,p.black,9);
    if(hi) {
      cable(g,[[-.337,.125,.016],[-.208,.083,.022],[-.133,.093,.023],[.022,-.046,.023],[.182,-.128,.015]],.011,p.glint);
      for(let i=0;i<5;i++) {
        const x=-.102+i*.045;
        plate(g,[x,-x*.77-.011,.017],[[-.028,.027],[0,-.029],[.028,.027],[0,.003]],.013,p.bronze);
      }
      cyl(g,[-.207,.113,.026],Z,.012,.009,p.light,8);
      for(const i of [0,1]) plate(g,[-.11+i*.134,-.039-i*.064,.01],[[-.05,.019],[-.135,-.096],[-.051,-.058],[.025,.021]],.025,p.trim);
    }
  }
}

function belt(f,g,s) {
  const {p,hi,mid,hub,cyl,ring,block,cable}=f;
  const drum=group(g,[s*.79,-.098,-.704]);
  cyl(drum,O,X,.381,.336,p.iron,32);
  hub(drum,[s*.152,0,0],mul(X,s),.353,.082,p.steel);
  if(mid) {
    ring(drum,[s*.199,0,0],X,.333,.019,p.bronze,32);
    if(hi) for(let i=0;i<8;i++) {
      const sp=group(drum,O,[i*pi/4,0,0]);
      block(sp,[.226*s,0,.223],[.036,.024,.246],p.bronze,.071);
    }
    const path=[];
    for(let i=0;i<=8;i++) {
      const th=(i/8)*pi*.728;
      path.push([.79*s,-.098-.392*Math.cos(th),-.704-.403*Math.sin(th)]);
    }
    path.push([s*.798,.253,-.944],[s*.809,.343,-.896],[s*.823,.426,-.837],
      [s*.817,.463,-.744],[s*.817,.459,-.614],[s*.817,.441,-.547]);
    cable(g,path,.041,p.black);
    for(let i=0;i<path.length-1;i++) {
      const n=hi?2:1;
      for(let j=0;j<n;j++) {
        const point=mix(path[i],path[i+1],j/n);
        cyl(g,point,X,.031,.192,p.trim,10);
        if(hi) {
          cyl(g,add(point,[s*.104,0,0]),X,.034,.016,p.bronze,8);
          cyl(g,add(point,[-s*.123,0,0]),mul(X,s),.009,.06,p.glint,8,.029);
          for(const side of sides) cyl(g,add(point,[s*.051*side,0,0]),X,.032,.014,p.iron,8);
        }
      }
    }
    block(g,[s*.81,.453,-.586],[.312,.219,.144],p.iron,.131);
    block(g,[s*.81,.462,-.655],[.273,.115,.034],p.black,.14);
  }
}

function rotary(f,g,s) {
  const {p,hi,mid,block,loft,hub,ring,cyl,cable,shell,ram,escutcheon,tick}=f;
  const shoulder=group(g,[1.238*s,.163,0]);
  const pauldron=[[-.627,-.121,.438,.426],[-.431,-.058,.604,.61],[.064,-.043,.631,.697],
    [.504,-.063,.616,.551],[.708,-.109,.541,.442]];
  shell(shoulder,pauldron,-1.343,1.634,.119,p.armor);
  if(mid) {
    for(const [a,b] of [[-1.354,-1.28],[1.581,1.675]]) shell(shoulder,pauldron,a,b,.132,p.bronze);
    shell(shoulder,[[.677,-.096,.572,.456],[.737,-.112,.545,.423]],-1.351,1.653,.091,p.trim);
    if(hi) {
      shell(shoulder,[[-.602,-.127,.495,.466],[-.576,-.103,.526,.5]],-1.349,1.634,.081,p.trim);
      for(const i of [-1,0,1]) {
        const talisman=joint(g,[s*(1.381+i*.168),.005,.16*i]);
        cyl(talisman,O,Y,.036,.106,p.trim,10);
        tick((t,m,a,seed)=>{talisman.rotation.x=.14*Math.sin(5*t+i+seed)+.23*m-.177*a;});
        cyl(talisman,[0,-.087,0],Y,.013,.184,p.bronze,8);
        cyl(talisman,[0,-.172,0],Y,.042,.082,p.cloth,10,.014);
        for(let j=0;j<9;j++) {
          const tassel=group(talisman,[0,-.211,0],[0,2*pi*j/9,0]);
          f.shaft(tassel,[0,.022,.026],[0,-.174-.047*Math.sin(5*j),.043],.011,j%2?p.cloth:p.accent,5,.004);
        }
        cyl(talisman,[0,-.129,0],Y,.023,.046,p.trim,8);
      }
    }
  }
  f.emboss(shoulder,die=>{
    const motif=escutcheon(die,O,[[-.476,.288],[-.522,-.232],[-.201,-.31],
      [.28,-.339],[.499,-.233],[.455,.289]],.056,p.armor,O,p.bronze);
    makara(f,group(motif,[0,-.018,.057]));
  },(u,v,d)=>{
    const z=.068-s*u,angle=s*(.971-v*1.657);
    const i=pauldron.findIndex(row=>row[0]>=z);
    const a=pauldron[i-1],b=pauldron[i];
    const [,h,rx,ry]=mix(a,b,(z-a[0])/(b[0]-a[0]));
    return [(rx+d+.017)*Math.sin(angle),h+(ry+d+.017)*Math.cos(angle),z];
  },.121);
  if(mid) {
    const vent=group(shoulder,[0,.062,.606]);
    block(vent,[0,-.077,0],[.657,.211,.102],p.iron,.181);
    for(let i=-2;i<=2;i++) {
      block(vent,[i*.108,-.036,.092],[.062,.166,.038],p.black,.091,[0,0,-.294]);
      if(hi) block(vent,[i*.108+.024,-.028,.11],[.018,.161,.014],p.bronze,.111,[0,0,-.294]);
    }
  }
  block(shoulder,[0,-.053,-.036],[.788,.451,1.126],p.dark,.264);
  hub(shoulder,[s*.358,-.049,-.066],mul(X,s),.211,.157,p.bronze);
  belt(f,g,s);
  if(hi) {
    for(const sign of sides) {
      const yoke=group(g,[.77*s,.432,-.102],[0,0,-.153*sign]);
      ram(yoke,[sign*.171,-.181,.218],[sign*.194,.124,.071],.042);
      cyl(yoke,[sign*.191,.157,.092],X,.074,.111,p.bronze,14);
    }
    for(const z of [-.355,.227,.42]){
      const start=z<0?.013:-.156;
      const patch=pauldron.findIndex(row=>row[0]>z);
      const A=pauldron[patch-1],B=pauldron[patch];
      const [,h,rx,ry]=mix(A,B,(z-A[0])/(B[0]-A[0]));
      shell(shoulder,[[z,h,rx+.008,ry+.008],[z+.014,h,rx+.008,ry+.008]],start,s*.484,.017,p.bronze);
    }
    // The interlocking lames shield the belt where it enters the shoulder.
    for(let i=0;i<3;i++){
      const z=.342-i*.215, y=.549+i*.036;
      const cap=group(shoulder,[s*.077,y,z],[-1.366-.171*i,0,-.077*s]);
      f.plate(cap,O,[[-.198,.125],[-.172,-.054],[0,-.159],[.172,-.054],[.198,.125]],.044,i===1?p.accent:p.armor);
      f.plate(cap,[0,0,.027],[[-.171,-.039],[0,-.131],[.171,-.039],[.147,.011],[0,-.074],[-.147,.011]],.012,p.trim);
      for(const sign of sides)cyl(cap,[.142*sign,.058,.028],Z,.014,.022,p.bright,6);
    }
  }
  const arm=joint(g,[.821*s,.599,-.014]);
  tick((t,m,a,seed)=>{arm.rotation.x=-.381+.053*Math.sin(t*1.76+seed+s)-.164*a;});
  loft(arm,[[-.642,.016,.411,.411],[-.562,0,.488,.53],[.085,.049,.499,.511],[.369,.021,.462,.451]],p.dark);
  loft(arm,[[-.517,.164,.321,.139],[-.369,.224,.447,.161],[.119,.229,.456,.188],[.321,.196,.333,.094]],p.armor);
  for(const sign of sides) {
    block(arm,[sign*.231,.045,-.096],[.071,.268,.699],p.armor,.16);
    if(mid) {
      hub(arm,[sign*.259,.029,-.387],mul(X,sign),.102,.078,p.bronze);
      if(hi) {
        cable(arm,[[sign*.143,.241,-.267],[sign*.143,.37,-.204],[sign*.143,.361,.012],[sign*.143,.272,.064]],.016,p.steel);
        for(let i=0;i<4;i++) block(arm,[sign*.271,.039,.026+.052*i],[.026,.153,.026],p.black,.06,[.21,0,0]);
      }
    }
  }
  cyl(arm,[0,0,.397],Z,.259,.199,p.iron,28,.217);
  const gun=joint(arm,[0,0,.441]);
  tick((t,m,a,seed)=>{
    gun.rotation.z=.362*t+seed+a*9.84;
    gun.position.z=.441-.115*a;
  });
  for(let i=0;i<5;i++){
    const angle=i*2*pi/5;
    const tube=group(gun,[.127*Math.sin(angle),.127*Math.cos(angle),0]);
    cyl(tube,[0,0,.621],Z,.054,1.211,p.steel,14,.052);
    if(hi) {
      f.lathe(tube,O,Z,[[.052,1.152],[.064,1.176],[.064,1.258],[.057,1.289],[.04,1.289],[.039,1.218]],p.bronze,14);
      ring(tube,[0,0,1.278],Z,.058,.008,p.glint,16);
      cyl(tube,[0,0,1.221],Z,.04,.018,p.black,14);
      cyl(tube,[0,0,1.229],Z,.028,.011,p.light,12);
      for(let j=0;j<3;j++)cyl(tube,[0,0,.369+j*.186],Z,.057,.031,j===1?p.bronze:p.iron,14,.057,true);
    } else {
      cyl(tube,[0,0,1.209],Z,.064,.113,p.bronze,16);
      cyl(tube,[0,0,1.271],Z,.049,.024,p.black,14);
      cyl(tube,[0,0,1.285],Z,.034,.016,p.light,14);
    }
  }
  if(mid) {
    cyl(gun,[0,0,.617],Z,.063,1.149,p.bronze,14);
    if(hi) {
      for(const z of [.232,.294,.918,.961]) ring(gun,[0,0,z],Z,.185,.009,p.bronze,28);
      for(let i=0;i<5;i++) {
        const t=i*2*pi/5;
        const sleeve=group(gun,[.127*Math.sin(t),.127*Math.cos(t),0]);
        cyl(sleeve,[0,0,.257],Z,.061,.096,p.iron,16);
        cyl(sleeve,[0,0,.943],Z,.061,.061,p.iron,16);
      }
    }
  }
  for(const [z,d] of [[.108,.151],[1.076,.131]]) {
    cyl(gun,[0,0,z],Z,.208,d,p.iron,28);
    if(mid) {
      for(const side of sides) ring(gun,[0,0,z+side*d*.438],Z,.211,.012,p.bronze,26);
      if(hi) for(let i=0;i<8;i++) {
        const band=group(gun,O,[0,0,i*pi/4]);
        block(band,[0,.213,z],[.049,.023,.104],p.bronze,.051);
      }
    }
  }
}

export function watch(f) {
  const {root,k,tick}=f;
  root.name=k?'Makara Flak':'Skywatch';
  legs(f);
  const body=joint(root,[0,2.258,-.029]);
  const turret=joint(body);
  tick((t,m,a,seed)=>{
    body.position.y=2.258+.049*m*Math.cos(t*10.66+seed*2)-.038*a;
    body.rotation.z=.031*m*Math.sin(5.33*t+seed);
    turret.rotation.x=.017*Math.sin(2.82*t+seed)+.051*a;
    turret.rotation.y=.098*Math.sin(1.3*t+seed)*(1-a);
  });
  pelvis(f,body);
  torso(f,turret);
  for(const s of sides) {
    if(k) rotary(f,turret,s);
    else lotusBattery(f,turret,s);
  }
  return root;
}
