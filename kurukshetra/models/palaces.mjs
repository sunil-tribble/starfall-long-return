// Royal courts, workshops and the neutral ore seam.
import {makeKit,weather,group,around,court,pi,tau,signs,sin,cos} from './palaces-kit.mjs';

// Hammered medallions sit proud of the tiled ridge. Both faces are visible
// from the opposing deployment cameras.
function shield(a,g,x,y,z,r,pattern=true) {
  const {mid,hi,p,cyl,gem,torus,crest,rod}=a;
  const f=group(g,x,y,z,0,r);
  cyl(f,p.bronze,0,0,0,1,.181,1,24).rotation.x=pi/2;
  for(const s of signs) {
    const face=group(f,0,0,.084*s,s===1?0:pi);
    cyl(face,p.enamel,0,0,.012,.89,.122,.89,24).rotation.x=pi/2;
    if(mid) {
      torus(face,p.gilt,0,0,.047,.924,.074,true);
      if(hi) torus(face,p.gilt,0,0,.076,.709,.024,true);
      for(let i=0;i<20;i++) {
        const phi=tau*i/20;
        gem(face,i%2?p.glint:p.gilt,.813*sin(phi),.813*cos(phi),.086,.047,.046,.059);
        if(hi) {
          const ray=group(face);
          ray.rotation.z=phi;
          rod(ray,p.gilt,[0,.644,.086],[0,.776,.096],.028,.008,5);
          gem(ray,p.bronze,0,.501,.074,.081,.228,.051);
        }
      }
    }
    if(pattern||s<0) crest(face,0,0,.147,.877);
  }
}

// A backswept finial and matched corner spires finish a military gable.
function cupola(a,g,x,y,z,s) {
  const {p,hi,mid,box,arch,roof,spire,gem,banner}=a;
  const f=group(g,x,y,z,0,s);
  box(f,p.shadow,0,.394,0,2.119,.834,.868);
  for(const sign of signs) {
    const face=group(f,0,0,sign*.493,sign===1?0:pi);
    for(const j of [-1,0,1]) {
      if(mid) arch(face,j*.691,0,0,.685,.817,.173);
      if(j===0) banner(face,0,.729,.094,.437);
      else box(face,p.lamp,j*.691,.371,.017,.199,.352,.059);
    }
  }
  roof(f,.858,2.519,1.349,.533,p.enamel);
  for(const side of [-1,0,1]) spire(f,side*.757,1.461,0,side?.399:.769);
  if(hi) {
    for(const sign of signs) {
      const brace=group(f,sign*1.084,.663,0);
      brace.rotation.z=-sign*.761;
      gem(brace,p.gilt,0,.194,0,.113,.516,.263);
    }
  }
}

function furnaceFire(a,g,x,y,z,r) {
  const {p,mid,hi,joint,cyl,gem,facets}=a;
  const bowl=group(g,x,y,z,0,r);
  cyl(bowl,p.coal,0,.039,0,.873,.119,.762,12);
  // The crown and core rise on different beats, leaving the fuel bed
  // stationary. Color falls off along each twisted tongue toward its tip.
  for(const inner of [false,true]) {
    const heat=joint(bowl,0,.082,0,(o,t,seed)=>{
      const phase=t*(inner?8.3:6.61)+seed*13+g.position.x;
      o.scale.y=.973+.143*sin(phase)+.192*sin(phase*1.619);
      o.rotation.y=.164*sin(phase*.613);
      o.rotation.z=.115*sin(phase*.664);
    });
    const count=mid?(inner?6:9):3;
    around(heat,count,(f,i)=>{
      const jet=group(f,0,0,inner?.214:.519);
      const h=(inner?1.448:.978)*(.949+.347*cos(i*2.014));
      if(!mid) {
        gem(jet,inner?p.lamp:p.flame,0,h*.398,0,.349,h*.507,.351);
        return;
      }
      const n=hi?7:5;
      const rows=hi?9:5,pts=[];
      function point(u,j) {
        const v=j/rows,theta=tau*u/n+.831*v;
        const width=(inner?.241:.296)*(1-v)*(.917+.157*sin(14*v+i));
        const sway=.129*sin(7*v+i*3.471)*v+.258*v*v;
        return [sway+width*sin(theta),h*v,-.304*v+.144*sin(v*8.321+i)*v+width*cos(theta)];
      }
      for(let j=0;j<rows;j++) for(let u=0;u<n;u++) {
        const a=point(u,j),b=point(u+1,j),c=point(u+1,j+1),d=point(u,j+1);
        pts.push(...a,...b,...d);
        if(j<rows-1) pts.push(...b,...c,...d);
      }
      const fire=facets(jet,inner?p.lamp:i%2?p.flame:p.coal,pts);
      const tint=new Float32Array(pts.length);
      for(let j=0;j<pts.length;j+=3) {
        const v=1-pts[j+1]/h;
        tint[j]=.347+v;
        tint[j+1]=.078+v*v*(inner?2.24:6.12);
        tint[j+2]=.214+v*v*2.37;
      }
      fire.geometry.setAttribute('color',new globalThis.THREE.BufferAttribute(tint,3));
      fire.material.vertexColors=true;
      if(hi&&i%3===0) gem(jet,p.lamp,.222,h*1.19,-.304,.016,.063,.017);
    },inner?.379:0);
  }
}

function roofPlant(a,g,x,y,z,span) {
  const {p,hi,mid,line,cyl,torus,gem,box}=a;
  const f=group(g,x,y,z);
  const w=span*.5;
  cyl(f,p.iron,0,0,0,.307,span,.307,16).rotation.z=pi/2;
  cyl(f,p.bronze,0,.117,0,.272,span*.896,.272,16).rotation.z=pi/2;
  for(const sign of signs) {
    box(f,p.iron,w*.71*sign,-.062,0,.208,.472,.761);
    if(mid) {
      line(f,p.bronze,[[sign*w*.441,.209,.191],[sign*w*.651,.468,.304],
        [sign*w*.88,.397,.292],[sign*w,.107,.221]],.074);
    }
    if(hi) for(const j of [-1,1]) {
      box(f,p.gilt,w*.71*sign,.152,j*.313,.261,.081,.118);
      gem(f,p.steel,w*.71*sign,.196,j*.317,.061);
    }
  }
  if(mid) for(const d of [-.984,-.856,-.487,0,.487,.856,.984]) {
    const ring=group(f,w*d,0,0);
    ring.rotation.y=pi/2;
    torus(ring,p.gilt,0,.065,0,.331,.041,true);
  }
}

function gate(a,g,x,y,z,s=1) {
  const {p,mid,hi,box,arch,gem,course,cyl,rod}=a;
  const f=group(g,x,y,z,0,s);
  box(f,p.shadow,0,1,-.35,2.33,2.2,.54);
  for(const sign of signs) {
    box(f,p.wood,sign*.45,.848,-.095,.869,1.695,.131);
    box(f,p.stone,sign*1.17,1,-.03,.38,2,.8);
    if(mid) {
      for(const t of [.28,1.12,1.58]) box(f,p.bronze,sign*.419,t,-.017,.812,.083,.082);
      for(const t of [.268,.627]) box(f,p.bronze,sign*t,.839,-.013,.043,1.616,.054);
      gem(f,p.gilt,sign*.126,.755,.046,.079,.123,.08);
      if(hi) for(let i=0;i<5;i++) for(const t of [.28,1.12,1.58])
        gem(f,p.glint,sign*(.063+.168*i),t,.026,.042);
    }
  }
  arch(f,0,0,.204,2.085,2.22,.478);
  if(mid) arch(f,0,0,.043,1.885,2.132,.277,p.gilt);
  course(f,p.bronze,2.194,2.785,.205,1,-.135);
  course(f,p.gilt,2.347,3.24,.139,1.46,.014);
  shield(a,f,0,2.234,.776,.429);
  for(const sign of signs) {
    const x=sign*1.18;
    if(mid) {
      box(f,p.bronze,x,1.32,.412,.21,.58,.126);
      rod(f,p.iron,[x,1.17,.44],[x,1.44,.703],.055);
      cyl(f,p.gilt,x,1.409,.687,.061,.142,.164,8);
    }
    gem(f,p.lamp,x,1.553,.691,.096,.219);
  }
}

function citadel(a) {
  const {root:g,p,hi,mid,k,base,stairs,box,course,roof,tower,gallery,dome,flag,spire,banner,gem}=a;
  base(g,10.36,8.48,.76);
  stairs(g,0,4.03,3.05,.76,1.48);
  const yard=group(g,0,.72);
  court(yard,8.3,6.34,(f,w,i)=>{
    box(f,p.stone,0,.861,0,w,1.722,.685);
    box(f,p.rock,0,.191,0,w,.382,.833);
    box(f,p.marble,0,1.676,0,w,.26,.925);
    if(mid) box(f,p.bronze,0,1.503,.359,w,.094,.12);
    const n=i%2?10:14;
    for(let j=1;j<n;j++){
      const x=w*(j/n-.5);
      if(i===0&&Math.abs(x)<1.29) continue;
      box(f,p.marble,x,1.919,0,.356,.333,.593);
      if(mid) gem(f,p.marble,x,2.068,0,.235,.185,.39);
      if(hi) {
        box(f,p.shadow,x,1.076,.339,.096,.346,.086);
        box(f,p.rock,x,.871,.343,.24,.06,.19);
        box(f,p.rock,x,1.322,.343,.23,.085,.21);
      }
    }
    if(i) for(const sign of signs) {
      const x=sign*w*.234;
      box(f,p.marble,x,.94,.41,.464,1.88,.426);
      if(mid) banner(f,x,1.727,.661,.68);
    }
  });
  for(const sign of signs) {
    tower(g,4.133*sign,3.14,.591,1.066,2.16);
    tower(g,4.133*sign,-3.14,.591,1.03,3.06,true);
    tower(g,sign*1.945,3.167,.625,.751,2.653,true);
    banner(g,sign*3.047,2.516,3.655,.896);
    flag(g,4.115*sign,2.77,3.14,.894,.49);
    banner(g,sign*1.949,3.167,3.937,.969);
  }
  gate(a,g,0,.751,3.717,1.25);
  gate(a,group(g,0,0,0,pi),0,.753,3.721,1.022);
  cupola(a,g,0,3.756,3.691,.864);
  if(mid) cupola(a,g,0,3.182,-3.551,.745);
  const keep=group(g,0,.7,-.5);
  course(keep,p.rock,1.171,6.634,2.342,4.852,.23,.27);
  course(keep,p.marble,2.344,6.493,.177,4.565,-.15,.153);
  const hall=group(keep,0,2.41);
  gallery(hall,6.061,4.066,1.288,7,5);
  roof(hall,1.48,6.749,4.741,.636,k?p.enamel:p.roof);
  const upper=group(hall,0,2.132,-.117);
  gallery(upper,4.256,3.01,1.143,5,4);
  roof(upper,1.351,4.862,3.63,.506);
  for(const sign of signs) {
    if(mid) {
      spire(upper,sign*1.857,1.855,1.133,.797);
      spire(upper,sign*1.857,1.855,-1.133,.797);
    }
    flag(hall,sign*2.648,1.925,-1.084,1.081,.69);
  }
  if(mid) for(const sign of signs) {
    const side=group(hall,0,0,0,sign*pi/2);
    banner(side,0,1.327,3.193,.754);
    for(const dir of signs) {
      const face=group(hall,0,0,0,dir===1?0:pi);
      banner(face,1.737*sign,1.349,2.178,.695);
    }
  }
  const drum=group(upper,0,1.847);
  gallery(drum,2.327,2.327,.789,3);
  dome(drum,0,.984,0,1.358,k?p.roof:p.gilt);
  flag(drum,0,2.738,0,.931,.47);
}

function stable(a) {
  const {root:g,p,k,hi,mid,base,stairs,box,roof,gallery,banner,rod,ball,line,gem,flag,arch,cyl,spire}=a;
  base(g,8.7,6.75,.561);
  stairs(g,0,3.179,2.951,.561,.958);
  const hall=group(g,0,.542,-1.293);
  gallery(hall,7.114,2.741,1.954,5,2);
  roof(hall,2.155,7.872,3.423,1.249,k?p.enamel:p.roof);
  roof(hall,3.327,5.781,1.537,.705);
  shield(a,hall,0,3.542,-.968,.742);
  if(mid) for(const s of signs) {
    banner(group(hall,0,0,0,pi),s*2.761,1.991,1.592,1.071);
    const loft=group(hall,s*2.278,2.415,1.466);
    cupola(a,loft,0,0,0,.581);
  }
  for(const side of signs) {
    flag(hall,side*2.062,3.998,0,.882,.63);
    spire(hall,side*3.641,2.208,1.519,.823);
    const stable=group(g,2.877*side,.563,1.419);
    box(stable,p.wood,0,.316,0,1.757,.618,2.847);
    for(const sign of signs) {
      const inner=group(stable,sign*.83,0,0,sign*pi/2);
      for(const i of signs) arch(inner,i*.675,0,0,1.347,1.54);
      if(mid) for(const y of [.481,.877]) box(inner,p.wood,0,y,.172,2.784,.141,.118);
    }
    arch(stable,0,0,1.325,1.657,1.547);
    roof(stable,1.573,2.239,3.044,.801);
    if(mid) {
      box(stable,p.wood,0,.526,1.411,1.429,.768,.138);
      for(const y of [.262,.783]) box(stable,p.bronze,0,y,1.498,1.478,.083,.102);
      banner(stable,0,1.551,1.596,.749);
    }
    // Ivory tusks frame the open practice yard.
    const tusk=group(g,side*1.324,.568,2.653);
    cyl(tusk,p.bronze,0,.349,0,.311,.698,.225,8);
    cyl(tusk,p.gilt,0,.719,0,.296,.212,.227,8);
    const pts=[[0,.806,0],[-.04*side,1.31,.162],[-.19*side,1.68,.211],[-.49*side,2.042,.226]];
    for(let i=0;i<3;i++) rod(tusk,p.ivory,pts[i],pts[i+1],.228-.067*i,.214-.07*(i+1),12);
    if(hi) for(const i of [0,1]) ball(tusk,p.gilt,...pts[i+1],.2-.066*i,.111,.2-.066*i,10);
    if(mid) {
      // Raised hay racks and tied bundles line the stable aisle.
      const bale=group(stable,-1.325*side,0,-.396);
      box(bale,p.wood,0,.228,0,.776,.456,1.521);
      for(const j of signs) {
        box(bale,p.bronze,.361*j,.24,0,.108,.487,1.594);
        box(bale,p.wood,0,.358,j*.732,.729,.312,.117);
        cyl(bale,p.flax,0,.576,.333*j,.299,.661,.278,10).rotation.x=pi/2;
        if(hi) {
          for(const i of signs) a.torus(bale,p.wood,0,.576,.333*j+i*.186,.291,.032,true);
          for(let i=0;i<13;i++) {
            const phi=tau*i/13;
            rod(bale,p.flax,[.274*sin(phi),.571+.274*cos(phi),-.319+j*.333],
              [.314*sin(phi),.599+.31*cos(phi),.346+j*.333],.047,.017,5);
          }
        }
      }
      for(const x of [-.763,.763]) {
        const post=group(stable,x,0,1.296);
        cyl(post,p.wood,0,.717,0,.11,1.421,.103,8);
        gem(post,p.glint,0,1.56,0,.124,.196);
      }
    }
  }
  // Cast elephant above the entrance, with a rolled trunk and gilded ears.
  const head=group(g,0,2.627,.541);
  ball(head,p.gilt,0,.312,0,.641,.691,.479);
  for(const side of signs) {
    ball(head,p.bronze,side*.649,.156,-.049,.46,.624,.12).rotation.z=-side*.389;
    ball(head,p.gilt,side*.615,.151,.008,.371,.531,.125).rotation.z=-side*.39;
    if(mid) {
      ball(head,p.bronze,side*.333,.242,.403,.126,.089,.083,8);
      line(head,p.bronze,[[side*.184,.376,.446],[side*.338,.317,.382],[side*.531,.361,.251]],.039);
      const tusk=[[side*.307,-.092,.302],[side*.379,-.311,.539],
        [side*.486,-.414,.797],[side*.638,-.366,1.034]];
      for(let j=0;j<3;j++) rod(head,p.ivory,tusk[j],tusk[j+1],.13-.039*j,.123-.039*(j+1),8);
      rod(head,p.bronze,tusk[0],[side*.351,-.223,.457],.149,.129,10);
      for(let i=-2;i<=2;i++) {
        const angle=i*.499;
        rod(head,p.bronze,[side*.557,.123,.159],
          [side*(.598+.344*cos(angle)),.184+.415*sin(angle),.113],.019,.006,5);
      }
    } else rod(head,p.ivory,[side*.307,-.092,.302],[side*.481,-.57,.811],.104,.012);
    gem(head,p.light,side*.323,.242,.461,.086,.047,.039);
    if(hi) {
      for(let i=0;i<12;i++) {
        const a=i/11*pi-.254;
        ball(head,p.glint,(.633+.369*sin(a))*side,.167+.496*cos(a),.165,.042,.042,.038,7);
      }
    }
  }
  line(head,p.gilt,[[0,.169,.347],[0,-.205,.501],[.011,-.814,.569],[.317,-.979,.643],[.412,-.75,.657]],.18);
  gem(head,p.enamel,0,.696,.411,.183,.297,.168);
  if(mid) a.torus(head,p.gilt,0,.696,.433,.197,.036,true).scale.y*=1.469;
  if(mid) for(let i=0;i<7;i++) cyl(head,p.bronze,0,-i*.104,.452+i*.02,.193,.034,.187,hi?12:7);
}

function sealRing(a,g,r,n,spikes=true) {
  const {p,hi,mid,k,torus,box,gem,rod,plate}=a;
  torus(g,p.bronze,0,0,0,r,r*.073);
  torus(g,p.gilt,0,.043*r,0,r*.942,r*.036);
  if(mid) {
    torus(g,p.gilt,0,-r*.046,0,r*.975,r*.041);
    torus(g,p.light,0,.061*r,0,r*1.015,r*.014);
    torus(g,p.gilt,0,0,0,r*.813,r*.025);
  }
  around(g,n,(f,i)=>{
    f.scale.setScalar(r);
    box(f,p.gilt,0,0,.946,.079,.143,.363);
    if(spikes) {
      const h=(i%2?.224:.418)*(k?1.16:1);
      const face=group(f,0,0,1.028);
      face.rotation.x=pi/2;
      plate(face,i%2?p.gilt:k?p.iron:p.jewel,[[-.091,.046],[0,h],[.091,.046],[0,-.054]],0,0,0,.064,hi?.018:0);
      if(hi) rod(face,p.glint,[0,.016,.061],[0,h,.028],.018,.005,5);
    }
    gem(f,p.light,0,.082,1.019,.041,.031,.063);
    if(hi) {
      for(let j=1;j<6;j++) {
        const phi=j*tau/n/6;
        box(f,j%2?p.gilt:p.glint,sin(phi)*.984,.067,cos(phi)*.984,.021,.027,j%3?.067:.128).rotation.y=phi;
      }
    }
  });
}

function sanctum(a) {
  const {root:g,p,k,hi,mid,base,stairs,flag,banner,tower,cyl,lathe,gem,torus,plate,joint,ball,rod}=a;
  base(g,7.54,6.89,.621);
  stairs(g,0,3.243,3.098,.621,1.226);
  for(const side of signs) {
    tower(g,2.673*side,-2.158,.489,.91,1.871,true);
    tower(g,2.673*side,2.158,.489,.91,1.006);
    banner(g,2.673*side,1.479,3.137,.634);
    flag(g,2.673*side,1.481,2.158,.722,.612);
  }
  cyl(g,p.rock,0,.836,0,2.93,.469,2.686,12);
  cyl(g,p.gilt,0,1.07,0,2.788,.117,2.81,12);
  cyl(g,p.marble,0,1.242,0,2.611,.271,2.406,12);
  cyl(g,p.roof,0,1.421,0,2.343,.136,2.392,12);
  if(mid) {
    sealRing(a,group(g,0,1.456),2.17,12,false);
    around(g,12,f=>{
      const sign=group(f,0,.841,2.71,0,.328);
      a.crest(sign,0,0,.108,.741);
      if(hi) {
        torus(sign,p.gilt,0,0,0,.658,.086,true,16);
        for(const side of signs) {
          a.box(f,p.brick,.462*side,.829,2.683,.467,.267,.092);
          gem(f,p.gilt,.468*side,.823,2.763,.157,.099,.085);
        }
      }
      const torch=group(f,0,1.497,2.197);
      cyl(torch,p.bronze,0,.097,0,.135,.191,.207,8);
      torus(torch,p.gilt,0,.191,0,.207,.035,false,12);
      gem(torch,p.light,0,.272,0,.131,.281,.131);
    },pi/12);
  }
  lathe(g,p.gilt,0,1.439,0,[[1.156,0],[1.019,.273],[.849,.341],[.986,.635],[1.149,.748],[.651,.81]],24);
  for(let j=0;j<(mid?2:1);j++) around(g,j?9:12,f=>{
    const leaf=group(f,0,j?1.684:1.489,j?.681:.881);
    leaf.rotation.x=j?.439:1.029;
    const m=k?(j?p.enamel:p.iron):(j?p.jewel:p.enamel);
    const path=[[-.038,0],[-.327,.414],[-.368,.861],[0,1.472],[.368,.861],[.327,.414],[.038,0]];
    plate(leaf,p.gilt,path,0,0,0,.136,.03);
    if(mid) {
      const piece=plate(leaf,m,path,0,.093,.033,.203,.016);
      piece.scale.set(.853,.866,1);
      gem(leaf,p.glint,0,.72,.148,.043,.538,.041);
    }
    if(hi) for(const sign of signs) {
      rod(leaf,p.gilt,[0,.267,.169],[sign*.291,.764,.173],.024,.009,6);
      a.line(leaf,p.glint,[[sign*.041,.117,.149],[sign*.236,.578,.147],[sign*.233,.876,.147],[0,1.223,.15]],.013,10);
      for(let t=1;t<=4;t++) gem(leaf,p.gilt,sign*(.129+.017*t),.418+.093*t,.163,.019,.033,.016);
    }
  },j?.31:0);
  // The two halo planes follow a common clock so seeking cannot shift the axis.
  const axis=group(g,0,4.474,-.269);
  axis.rotation.x=1.243;
  const halo=joint(axis,0,0,0,(o,t)=>o.rotation.y=.16*t);
  sealRing(a,halo,1.978,16);
  const ring=joint(g,0,4.353,0,(o,t)=>o.rotation.y=-.51*t);
  const tilted=group(ring);
  tilted.rotation.x=.613;
  sealRing(a,tilted,1.115,8,false);
  const crystal=joint(g,0,4.272,0,(o,t,seed)=>{
    o.position.y=4.272+.117*sin(t*2.28+seed);
    o.rotation.y=t*.773;
  });
  gem(crystal,p.jewel,0,0,0,.792,1.641,.792);
  ball(crystal,p.light,0,0,0,.581,.772,.581);
  for(const sign of signs) {
    gem(crystal,p.gilt,0,sign*1.359,0,.253,.781,.253);
    if(mid) torus(crystal,p.gilt,0,sign*.706,0,.484,.047);
  }
  if(hi) around(crystal,8,f=>{
    gem(f,p.glint,0,0,.672,.072,.991,.109);
    gem(f,p.light,0,.097,.748,.041,.47,.072);
  });
}

function dock(a) {
  const {root:g,k,p,hi,mid,stairs,plate,base,box,cyl,gem,flag,gallery,torus,tower,joint,rod}=a;
  base(g,8.515,7.238,.623);
  stairs(g,0,3.419,2.719,.623,1.037);
  const hangar=group(g,0,.572,.171);
  gallery(hangar,5.72,4.715,1.538,6,5);
  gate(a,g,0,.617,2.916,.894);
  for(const side of signs) {
    tower(g,side*3.11,-2.327,.597,.903,3.17,true);
    flag(g,side*3.127,5.217,-2.321,.737,.471);
    const wing=group(g,side*3.284,1.521,.424);
    for(let i=0;i<5;i++) {
      const panel=group(wing,0,.17+.136*i,1.25-i*.751);
      panel.rotation.z=-side*(1.06-i*.105);
      panel.rotation.x=-.257;
      const path=[[0,-.893],[-.491,.077],[-.373,1.168],[0,1.961],[.373,1.168],[.491,.077]];
      plate(panel,p.gilt,path,0,0,0,.191,.039);
      if(mid) {
        plate(panel,k?p.enamel:p.marble,path,0,.021,0,.355,.032).scale.set(.858,.894,1);
        for(const sign of signs) {
          gem(panel,p.gilt,0,.719,.231*sign,.041,1.206,.064);
          gem(panel,p.light,0,.027,.217*sign,.126,.639,.107);
          if(hi) for(const edge of signs) {
            a.line(panel,p.gilt,[[.18*edge,-.069,.226*sign],[.273*edge,.659,.213*sign],
              [.169*edge,1.132,.223*sign],[0,1.538,.217*sign]],.023,11);
          }
        }
      }
    }
  }
  cyl(g,p.iron,0,2.431,0,3.323,.352,3.711,16);
  cyl(g,p.bronze,0,2.675,0,3.824,.176,3.788,16);
  cyl(g,p.roof,0,2.898,0,3.624,.272,3.472,32);
  if(mid) {
    torus(g,p.light,0,2.81,0,3.601,.061);
    around(g,16,f=>{
      box(f,p.bronze,0,2.53,3.558,.627,.221,.153);
      if(hi) {
        for(const x of [-.237,0,.237]) gem(f,p.glint,x,2.507,3.653,.038);
        for(const sign of signs) rod(f,p.iron,[sign*.239,2.287,3.164],[sign*.239,2.483,3.692],.048);
      }
    },pi/16);
  }
  const pad=joint(g,0,3.052,0,(o,t)=>o.rotation.y=.121*t);
  sealRing(a,pad,3.211,16,false);
  sealRing(a,group(pad,0,.044),1.681,8,true);
  around(pad,8,f=>{
    box(f,p.bronze,0,.028,1.837,.162,.097,1.956);
    if(mid) {
      gem(f,p.light,0,.074,2.216,.083,.043,.361);
      gem(f,p.gilt,0,.086,.823,.261,.121,.769);
    }
    if(hi) for(const sign of signs) rod(f,p.gilt,[0,.071,.438],[sign*.324,.082,1.21],.027);
  });
  cyl(g,p.iron,0,3.108,0,.668,.181,.608,16);
  torus(g,p.gilt,0,3.24,0,.579,.074);
  cyl(g,p.light,0,3.212,0,.471,.099,.459,16);
}

function relay(a) {
  const {p,root:g,mid,hi,cyl,torus,lathe,gem,flag,rod,joint,base,banner,stairs,spire}=a;
  base(g,4.833,4.833,.493);
  stairs(g,0,2.288,1.875,.493,.894);
  cyl(g,p.rock,0,.759,0,2.107,.577,1.866,8);
  cyl(g,p.shadow,0,1.259,0,1.672,.689,1.512,8);
  around(g,8,(f,i)=>{
    const face=group(f,0,.734,1.767);
    if(mid) {
      a.arch(face,0,0,0,1.441,.913,.373);
      for(const sign of signs){
        a.box(face,p.wood,sign*.237,.374,-.081,.419,.738,.236);
        a.box(face,p.lamp,sign*.217,.408,.041,.102,.344,.066);
        if(hi) for(const y of [.264,.409,.548]) a.box(face,p.iron,sign*.22,y,.084,.146,.028,.031);
      }
    } else a.box(face,p.marble,0,.463,-.086,1.378,.946,.238);
    if(i%2) banner(face,0,.849,.218,.578);
  },pi/8);
  cyl(g,p.gilt,0,1.657,0,1.749,.184,1.85,8);
  cyl(g,p.roof,0,2.17,0,1.712,.896,.961,8);
  if(mid) for(const h of [1.878,2.179,2.414]) {
    const r=1.72-(h-1.717)*.84;
    cyl(g,p.bronze,0,h,0,r,.053,r-.022,8);
  }
  around(g,8,part=>{
    if(mid) {
      rod(part,p.gilt,[0,1.707,1.71],[0,2.614,.963],.065);
      gem(part,p.light,0,1.662,1.777,.091,.076,.098);
    }
    if(hi) {
      const pane=group(part,0,2.103,0,pi/8);
      gem(pane,p.gilt,0,0,1.283,.121,.141,.131);
    }
  });
  lathe(g,p.bronze,0,2.47,0,[[1.092,0],[.921,.342],[.628,.494],[.485,1.058],[.482,1.727],[.714,1.852],[.923,2.179],[.622,2.392]],16);
  for(const y of [2.819,4.352,4.736]) torus(g,p.gilt,0,y,0,y===4.352?.671:.927,.108);
  around(g,6,part=>{
    rod(part,p.gilt,[0,2.778,.916],[0,4.352,.69],.101,.061);
    if(mid) rod(part,p.light,[0,2.911,.887],[0,4.304,.676],.053,.031);
    if(hi) for(const y of [3.038,3.275,3.514,3.81,4.057]) gem(part,p.gilt,0,y,.971-.135*(y-2.778),.092);
  });
  if(mid) {
    around(g,6,f=>{
      const lens=group(f,0,2.814,.551);
      a.plate(lens,p.enamel,[[-.096,.146],[-.318,.401],[-.211,1.199],[0,1.511],[.211,1.199],[.318,.401],
        [.096,.146]],0,0,0,.097,.027);
      gem(lens,p.light,0,.852,.083,.082,.581,.063);
      if(hi) for(const side of signs) a.line(lens,p.gilt,[[side*.096,.182,.071],[side*.219,.611,.09],
        [side*.157,1.076,.073],[0,1.431,.062]],.032);
    },pi/6);
    for(const level of [2.676,2.808,4.394,4.589]) {
      const slice=group(g,0,level,0);
      around(slice,24,f=>{
        gem(f,p.gilt,0,0,level<3?.967:.852,.088,.147,.093);
        if(hi) a.ball(f,p.glint,0,0,level<3?1.009:.909,.049,.049,.049,6);
      });
    }
  }
  const signal=joint(g,0,5.731,0,(o,t)=>o.rotation.y=t*.657);
  const f=group(signal);
  f.rotation.x=.911;
  sealRing(a,f,1.268,12,true);
  const inner=group(signal);
  inner.rotation.x=-.879;
  torus(inner,p.gilt,0,0,0,.957,.078);
  gem(signal,p.jewel,0,0,0,.568,.987,.568);
  a.ball(signal,p.light,0,0,0,.371,.527,.371);
  if(mid) {
    around(signal,6,f=>{
      gem(f,p.gilt,0,0,.502,.071,.661,.076);
      gem(f,p.light,0,0,.58,.038,.322,.073);
    });
    for(const s of signs) {
      torus(signal,p.gilt,0,.426*s,0,.317,.039);
      gem(signal,p.gilt,0,.839*s,0,.133,.319,.133);
    }
  }
  for(const side of signs) {
    flag(g,side*1.75,.49,-1.731,.872,.54);
    const beacon=group(g,side*1.742,.489,1.741);
    cyl(beacon,p.rock,0,.232,0,.422,.476,.373,8);
    cyl(beacon,p.gilt,0,.532,0,.383,.135,.428,8);
    cyl(beacon,p.light,0,.741,0,.233,.298,.233,8);
    if(mid) around(beacon,6,f=>rod(f,p.bronze,[0,.583,.221],[0,.941,.26],.046));
    spire(beacon,0,.892,0,1.147);
  }
}

// The flywheel and the counter-rotating small gear have the same pitch.
function wheel(a,g,x,y,z,r,teeth,rate,phase=0) {
  const {p,hi,mid,torus,box,cyl,gem,joint}=a;
  const f=joint(g,x,y,z,(o,t)=>o.rotation.z=t*rate+phase);
  f.scale.setScalar(r);
  torus(f,p.bronze,0,0,0,.864,.139,true);
  if(mid) {
    torus(f,p.gilt,0,0,.113,.881,.042,true);
    torus(f,p.iron,0,0,.023,.707,.054,true);
  }
  for(let i=0;i<teeth;i++) {
    const spoke=group(f);
    spoke.rotation.z=i*tau/teeth;
    box(spoke,p.steel,0,.987,0,2.82/teeth,.223,.236);
    if(i%3===0) {
      box(spoke,p.bronze,0,.482,0,.096,.772,.131);
      if(hi) box(spoke,p.gilt,0,.477,.077,.037,.682,.054);
    }
    if(hi) gem(spoke,p.glint,0,.852,.161,.037);
  }
  cyl(f,p.iron,0,0,0,.294,.366,.294,16).rotation.x=pi/2;
  cyl(f,p.gilt,0,0,.196,.187,.142,.187,8).rotation.x=pi/2;
  cyl(f,p.light,0,0,.28,.077,.06,.077,8).rotation.x=pi/2;
}

function stack(a,g,x,y,z,r,h) {
  const {p,hi,mid,cyl,box,gem,rod}=a;
  const f=group(g,x,y,z);
  f.scale.set(r,h,r);
  cyl(f,p.iron,0,.459,0,.938,.923,.62,12);
  for(const t of [.08,.42,.788,.916]) {
    const w=1.012-t*.324;
    cyl(f,t>.8?p.gilt:p.bronze,0,t,0,w,.046,w,12);
  }
  cyl(f,p.coal,0,.942,0,.687,.11,.687,12);
  cyl(f,p.iron,0,1,0,.873,.036,.836,12);
  cyl(f,p.shadow,0,1.023,0,.674,.013,.674,12);
  cyl(f,p.coal,0,1.034,0,.489,.017,.489,12);
  if(mid) for(let i=-2;i<=2;i++) box(f,p.iron,.189*i,1.042,0,.063,.017,1.102);
  if(hi) {
    const collar=group(f,0,1.019,0);
    collar.scale.y=r/h;
    a.torus(collar,p.gilt,0,0,0,.771,.087);
    a.torus(collar,p.bronze,0,.047,0,.557,.047);
  }
  around(f,12,part=>{
    if(mid) {
      box(part,p.steel,0,.954,.672,.164,.088,.147);
      rod(part,p.bronze,[0,.106,.906],[0,.872,.672],.034,.026,5);
    }
    if(hi) {
      box(part,p.iron,0,.668,.762,.179,.122,.093);
      box(part,p.coal,0,.661,.812,.088,.086,.033);
      for(const t of [.08,.42,.788,.916]) gem(part,p.glint,0,t,1.012-t*.324,.052,.013,.059);
    }
  });
}

function forge(a) {
  const {p,root:g,k,mid,hi,base,stairs,gallery,roof,flag,banner,box,cyl,arch,gem,plate,rod,course}=a;
  base(g,7.811,6.361,.624);
  stairs(g,0,3.04,2.534,.624,1.059);
  const hall=group(g,0,.605,-.607);
  gallery(hall,6.15,3.757,1.988,6,4);
  roof(hall,2.188,6.846,4.472,1.101);
  roofPlant(a,g,0,3.992,-1.187,3.521);
  for(const side of signs) {
    stack(a,g,side*2.231,2.571,-1.376,.896,2.323);
    flag(g,side*2.75,3.224,.252,.812,.422);
    const post=group(g,side*2.414,.582,1.848);
    course(post,p.rock,.671,1.572,1.377,1.418,.153);
    box(post,p.marble,0,1.454,0,1.639,.208,1.55);
    banner(post,0,1.585,.837,.839);
    cyl(post,p.iron,0,1.866,0,.401,.766,.823,8);
    cyl(post,p.gilt,0,2.188,0,.862,.146,.862,8);
    furnaceFire(a,post,0,2.238,0,.837);
    if(mid) around(post,12,f=>{
      rod(f,p.bronze,[0,1.549,.4],[0,2.357,.879],.071,.041);
      gem(f,p.glint,0,2.236,.831,.064,.154,.052);
    });
  }
  const hearth=group(g,0,.62,1.92);
  box(hearth,p.iron,0,1.113,0,2.598,2.277,1.989);
  box(hearth,p.coal,0,.852,1.017,1.903,1.683,.074);
  arch(hearth,0,0,1.137,2.327,2.102,.516);
  const coals=group(hearth,0,.046,1.119);
  coals.scale.z=.073;
  furnaceFire(a,coals,0,0,0,1.063);
  for(let i=-3;i<=3;i++) box(hearth,p.iron,i*.29,.889,1.209,.092,1.809,.091);
  for(const y of [.272,1.287]) box(hearth,p.bronze,0,y,1.308,2.014,.123,.133);
  roof(hearth,2.136,3.072,2.585,.789,k?p.enamel:p.roof);
  const emblem=group(g,0,3.941,.839);
  shield(a,emblem,0,0,0,1.173,false);
  for(const side of signs) {
    const sword=group(emblem,0,0,.368+side*.093);
    sword.rotation.z=side*.716;
    plate(sword,p.glint,[[-.189,-.829],[-.198,1.316],[0,1.891],[.198,1.316],[.189,-.829]],0,0,0,.104,.023);
    if(mid) gem(sword,p.steel,0,.353,.064,.144,1.244,.092);
    box(sword,p.gilt,0,-.809,0,.873,.126,.214);
    rod(sword,p.bronze,[0,-.819,0],[0,-1.43,0],.077);
    gem(sword,p.gilt,0,-1.456,0,.168,.182,.163);
    if(hi) for(let j=0;j<5;j++) cyl(sword,p.glint,0,-.879-.11*j,0,.084,.036,.084,8);
  }
}

function foundry(a) {
  const {p,root:g,k,mid,hi,base,stairs,gallery,roof,flag,box,cyl,gem,course,banner,torus,line}=a;
  base(g,8.458,6.613,.666);
  stairs(g,-1.878,3.098,2.327,.666,1.15);
  const plant=group(g,-.563,.628,-.639);
  gallery(plant,5.732,3.799,2.418,5,4);
  roof(plant,2.617,6.319,4.471,.926,k?p.enamel:p.roof);
  gate(a,g,-1.868,.66,2.582,1.106);
  cupola(a,g,-1.868,3.333,2.509,.872);
  roofPlant(a,g,.86,4.209,-1.409,2.031);
  stack(a,g,-2.425,2.539,-1.612,.946,3.517);
  stack(a,g,-.722,2.666,-1.579,.689,2.832);
  flag(g,-2.467,3.842,.703,.839,.35);
  const vat=group(g,2.34,.642,-1.086);
  cyl(vat,p.iron,0,1.323,0,1.417,2.635,1.067,12);
  for(const y of [.312,1.18,2.445]) {
    const r=1.476-y*.12;
    cyl(vat,p.bronze,0,y,0,r,.194,r,12);
    if(mid) torus(vat,p.gilt,0,y+.09,0,r-.02,.057);
  }
  cyl(vat,p.coal,0,2.637,0,1.024,.148,1.053,16);
  if(mid) {
    around(vat,12,part=>{
      box(part,p.steel,0,1.509,1.219,.142,2.367,.156).rotation.x=-.137;
      box(part,p.coal,0,1.769,1.285,.068,.729,.076).rotation.x=-.137;
    });
    // Carry the copper return over the lower eave and into the open bath.
    line(g,p.bronze,[[.084,3.823,-.571],[.241,4.619,-.629],[1.271,4.541,-.643],
      [2.647,4.218,-.781],[2.927,3.677,-.781]],.212,hi?23:13);
    cyl(g,p.iron,2.927,3.706,-.781,.263,.209,.244,12);
    cyl(g,p.gilt,2.927,3.635,-.781,.268,.061,.268,12);
    cyl(g,p.lamp,2.927,3.461,-.781,.093,.314,.136,9);
    const slag=a.joint(vat,.574,2.707,.299,(o,t)=>{
      o.rotation.y=t*1.26;
      o.scale.x=.92+.12*sin(4.7*t);
    });
    torus(slag,p.lamp,0,.009,0,.253,.059);
    for(let i=0;i<8;i++) {
      const t=i*tau/8;
      gem(slag,i%3?p.lamp:p.flame,.213*sin(t),.014,.237*cos(t),.071,.11+.058*sin(3*t),.083);
    }
    if(hi) for(const x of [.698,1.595,2.331]) {
      const collar=group(g,x,4.841-.236*x,-.513-.113*x);
      collar.rotation.z=1.342;
      cyl(collar,p.iron,0,0,0,.246,.107,.246,12);
      torus(collar,p.gilt,0,0,0,.231,.024);
    }
  }
  const works=group(g,1.792,.617,1.44);
  course(works,p.rock,.765,3.686,1.518,2.23,.2);
  box(works,p.iron,0,1.702,0,3.415,.373,2.056);
  box(works,p.lamp,0,1.784,1.063,3.046,.067,.211);
  box(works,p.iron,-.435,2.037,.767,.557,1.527,.633);
  for(const side of signs) {
    const x=side*1.26;
    box(works,p.bronze,x,1.343,.537,.36,2.746,.674);
    gem(works,p.gilt,x,2.847,.544,.233,.337,.316);
    if(mid&&side<0) banner(works,x,1.493,1.246,.73);
  }
  wheel(a,works,-.435,2.325,1.296,1.348,24,.457);
  const between=Math.atan2(.899-2.325,1.108+.435);
  wheel(a,works,1.108,.899,1.296,.674,12,-.914,3*between-7*pi/12);
  const outer=group(g,3.556,1.548,-.526,pi/2);
  wheel(a,outer,0,0,0,.913,18,.571);
}

function ore(a) {
  const {root:g,mat,lod,mid,mesh,facets}=a;
  // Keep mineral colors independent of the side harvesting a seam.
  const rock=[mat(0x242530),mat(0x41383a),mat(0x665144),mat(0x332f36)];
  const ore=[mat(0x102556,.47,.25,0x05184a,.31),mat(0x064d9d,.43,.207,0x0033bf,.39),
    mat(0x077eca,.415,.186,0x008eff,.54),mat(0x2ebced,.34,.165,0x22b7ff,.74),
    mat(0x95eeff,.21,.148,0x33dcff,1.15)];
  const boulder=new globalThis.THREE.DodecahedronGeometry(1,0);
  const crag=new globalThis.THREE.IcosahedronGeometry(1,lod(3,1,0));
  let seed=2301;
  function rand() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let i=0;i<lod(171,89,37);i++) {
    const t=i*2.39996,ring=Math.min(1,i/32),r=ring*2.838*(.68+rand()*.54);
    const size=(1.446-ring*.592)*(i>35?.131+rand()*.297:.542+rand()*.884);
    // Bake the buried foot before the shared renderer measures the seam.
    const stone=(i<36?crag:boulder).clone().rotateX(rand()*.613).rotateY(rand()*tau).rotateZ(rand()*.65);
    const pos=stone.attributes.position;
    for(let j=0;j<pos.count;j++) {
      const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j);
      const w=1+.137*sin(8*x+5*y+2*z+i)+.079*sin(4*y+16*z-i);
      pos.setXYZ(j,x*w,Math.max(0,y*w+.448),z*w);
    }
    stone.computeVertexNormals();
    mesh(g,rock[i%4],stone,sin(t)*r,0,cos(t)*r,size,size*.628,size*.917);
  }
  // The large growths keep the same silhouette at every distance.
  // Derive both halves of a split edge from the same midpoint so the
  // chipped mineral cannot open up a crack when viewed from below.
  seed=973;
  function crystal(x,z,h,r,lean,angle) {
    const stone=group(g,x,.843*r,z,angle);
    const pts=ore.map(()=>[]),n=6;
    const depth=lod(h>3.125?3:h>1.12?2:1,h>1.11?1:0,0);
    function split(a,b) {
      const x=(a[0]+b[0])*.5,y=(a[1]+b[1])*.5,z=(a[2]+b[2])*.5;
      const v=sin(53*x+71*y-27*z+angle);
      const reach=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
      const chip=.068*v*Math.min(1,reach/r);
      return [x*(1+chip),y+chip*.339*r,z*(1+chip)];
    }
    function cut(a,b,c,tone,d=depth) {
      if(d) {
        const u=split(a,b),v=split(b,c),w=split(c,a);
        cut(a,u,w,tone,d-1);cut(b,v,u,tone,d-1);
        cut(c,w,v,tone,d-1);cut(u,v,w,tone,d-1);
      } else {
        const q=sin(91*a[0]+101*b[1]-72*c[2]+angle);
        const grade=q>.998?4:Math.max(0,Math.min(3,tone+(q<-.971?-1:q>.933?1:0)));
        pts[grade].push(...a,...b,...c);
      }
    }
    function row(y,w,dy,twist) {
      return Array.from({length:n},(_,i)=>{
        const phase=angle+2.391*i,a=tau*i/n+twist+.095*sin(phase);
        const v=r*w*(1+.121*cos(phase));
        return [v*sin(a),h*(y+dy*sin(phase+y*7)),v*cos(a)];
      });
    }
    const rings=[row(0,.731,0,0),row(.281,1.037,.058,.016),
      row(.589,.995,.073,.073),row(.759,.887,.066,.184),row(.923,.387,.041,.478)];
    const tip=[r*.152,h,r*.176];
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      for(let t=0;t<rings.length-1;t++) {
        const lower=rings[t],upper=rings[t+1];
        const tone=t===0?0:t===1?1:1+(i%2);
        cut(lower[i],lower[j],upper[i],tone);
        cut(lower[j],upper[j],upper[i],t===3?2+i%2:tone);
      }
      cut(rings[4][i],rings[4][j],tip,2+i%2);
      if(mid&&i%2&&h>1.1) {
        const [x,y,z]=rings[3][i];
        const edge=[x*1.071,y,z*1.071];
        pts[4].push(...rings[1][i],...rings[3][i],...edge,...edge,...rings[3][i],...rings[4][i]);
      }
    }
    pts.forEach((v,i)=>{
      if(!v.length) return;
      const o=facets(stone,ore[i],v);
      // Tilt the facets before bounding the pile. A rotated bounding box
      // would extend below the foot even though no stone crosses the ground.
      o.geometry.rotateX(lean);
      if(!mid) return;
      const tint=new Float32Array(v.length);
      for(let j=0;j<v.length;j+=3) {
        const y=v[j+1]/h,shine=.673+.479*y+.222*sin(34*y+6*v[j]+17*v[j+2]);
        tint[j]=shine;
        tint[j+1]=shine*(.786+.298*y);
        tint[j+2]=shine*(1.39-.523*y);
      }
      o.geometry.setAttribute('color',new globalThis.THREE.BufferAttribute(tint,3));
      o.material.vertexColors=true;
    });
  }
  crystal(.058,-.201,4.065,.741,-.106,.385);
  for(let i=0;i<lod(51,28,14);i++) {
    const t=i*2.39996,r=(i<8?1.215:1.969)*(.639+rand()*.618),s=i<8?.518+rand()*.48:.14+rand()*.43;
    crystal(sin(t)*r,cos(t)*r,s*3.675,s*.638,.132+rand()*.766,t);
  }
}

const buildings={Citadel:citadel,Forge:forge,Foundry:foundry,Stable:stable,Sanctum:sanctum,Dock:dock,Relay:relay,Ore:ore};
export function build(code,side,detail) {
  const kit=makeKit(side,detail);
  buildings[code](kit);
  if(detail!==2) weather(kit.root);
  return kit.root;
}
