import { X,Y,Z,O,sides,pi,group,joint,mul,add,mix,poly } from './machines-forge.mjs';
import { legs } from './machines-legs.mjs';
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

function hopper(f,g) {
  const {k,p,mid,hi,block,sun,lamp,ram,hub,cyl}=f;
  const b=group(g,k?[0,.026,-1.408]:[0,.807,-.324],[k?-.214:0,pi,0]);
  const w=k?.71:.611;
  block(b,O,[w*2,.133,.824],p.dark);
  for(const s of sides) {
    block(b,[0,.18,s*.345],[w*2,.376,.077],p.armor);
    block(b,[s*w,.183,0],[.064,.394,.715],p.armor);
    if(mid) {
      block(b,[0,.358,s*.346],[w*2+.062,.069,.098],p.trim);
      block(b,[s*w,.37,0],[.091,.067,.764],p.trim);
      for(const x of sides) {
        block(b,[x*(w-.105),.185,.387*s],[.085,.402,.064],p.bronze,.112);
        if(hi) for(const h of [.051,.321]) {
          block(b,[x*(w-.105),h,.408*s],[.113,.097,.031],p.trim);
          cyl(b,[x*(w-.105),h,.432*s],Z,.024,.023,p.dark,6);
        }
      }
    }
  }
  if(mid) {
    for(const s of sides) {
      const rim=group(b,[0,.191,.387*s],[0,s<0?pi:0,0]);
      block(rim,[0,-.126,0],[w*2-.042,.044,.041],p.bronze,.144);
      block(rim,[0,.12,0],[w*2-.082,.023,.032],p.steel,.144);
      if(hi) {
        for(let i=-2;i<=2;i++) {
          block(rim,[i*.19,0,-.012],[.174,.196,.042],p.armor,.137);
          for(const h of [-.065,.073]) for(const x of sides)
            cyl(rim,[i*.19+x*.057,h,.017],Z,.011,.018,p.steel,6);
        }
        const side=group(b,[s*(w+.041),.196,0],[0,s*pi/2,0]);
        f.escutcheon(side,O,[[-.252,.131],[-.249,-.102],[.267,-.103],[.258,.131]],.074,k?p.accent:p.iron);
        for(let i=-2;i<=2;i++) block(side,[i*.069,.014,.064],[.034,.131,.039],p.steel,.083,[0,0,-.192]);
        // A toothed latch and two trunnions retain the load on rough ground.
        for(const q of sides) {
          cyl(rim,[q*.255,-.111,.033],X,.031,.277,p.iron,8);
          for(const along of [-.08,.08])cyl(rim,[q*.255+along,-.111,.033],X,.039,.052,p.trim,8);
          block(rim,[q*.34,.039,.027],[.068,.167,.049],p.bronze,.11);
          block(rim,[q*.34,.061,.059],[.044,.108,.026],p.iron,0);
          cyl(rim,[q*.34,.08,.074],Z,.014,.018,p.bright,6);
        }
      }
    }
  }
  const count=hi?20:mid?9:4;
  for(let i=0;i<count;i++) {
    const j=i%4;
    ore(f,b,[(j-1.53)*w*.43,.378+.051*Math.sin(i*3.36),.173*Math.cos(i*2.37)],
      .122+.066*Math.cos(i*3.36)**2,i);
  }
  if(k) {
    sun(b,[0,.192,.414],.167);
    // The hopper sits beyond the tread guards. Tie it to the lower hull
    // with a cross shaft and two triangular braces, visible in profile.
    cyl(b,[0,-.129,-.695],X,.097,1.486,p.iron,14);
    for(const s of sides) {
      const cradle=group(b,[s*.421,0,0]);
      f.beam(cradle,[0,-.081,.378],[0,-.091,-.941],.118,.163,p.iron);
      f.beam(cradle,[0,-.093,.209],[0,-.376,-.834],.096,.115,p.bronze);
      if(mid) {
        hub(b,[s*.741,-.129,-.695],mul(X,s),.109,.069,p.trim);
        block(cradle,[0,-.116,.259],[.157,.179,.118],p.bronze);
        if(hi) {
          f.cable(cradle,[[0,-.086,-.853],[s*.097,-.286,-.516],[s*.103,-.269,-.151],[0,-.14,.072]],.031,p.black,8);
          for(const along of [-.209,.198]) cyl(cradle,[0,-.152,along],X,.041,.182,p.steel,8);
        }
      }
      ram(b,[s*.622,.286,-.884],[s*.729,.063,.186],.063);
      hub(b,[s*.733,.047,.184],mul(X,s),.083,.053,p.trim);
    }
  } else {
    lamp(b,[0,.134,.393],.314,.036);
    if(mid) for(const s of sides) block(b,[s*.315,.185,.405],[.042,.406,.066],p.iron,.06);
  }
}

function dome(f,b) {
  const {p,k,hi,mid,shell,loft,ball,block,lotus,plate,lamp,hub,cyl}=f;
  const rows=k?[[-1,.011,.721,.343],[-.69,.026,.921,.578],[-.105,.046,1.032,.722],
    [.419,.048,.971,.646],[.736,.035,.883,.529],[.973,-.006,.669,.365]]
    :[[-.826,.117,.573,.362],[-.59,.135,.807,.601],[-.178,.135,.89,.705],
    [.353,.151,.848,.642],[.655,.125,.756,.496],[.791,.115,.593,.354]];
  const [z,y,w,h]=rows.at(-1);
  ball(b,[0,k?-.048:.053,0],k?[1.031,.614,1.119]:[.859,.688,.928],p.dark,30);
  loft(b,[[-.897,-.174,1.091,.48],[-.234,-.129,1.66,.682],[.499,-.174,1.494,.564],[.838,-.136,1.039,.384]],p.iron);
  if(mid) {
    for(const s of sides) {
      shell(b,rows,s*.448,s*1.511,.089,p.armor);
      shell(b,rows,s*.329,s*.433,.094,k?p.accent:p.trim);
      if(hi) {
        // Radiating expansion seams conform to the carapace. Small raised
        // catches on the outer leaves hold the panels above the frame.
        for(const i of [2,3,4]) {
          const [z,y,w,h]=rows[i];
          const [,ny,nw,nh]=rows[i+1];
          const t=.014/(rows[i+1][0]-z);
          const split=[[z,y,w+.007,h+.009],[z+.014,y+(ny-y)*t,w+(nw-w)*t+.007,h+(nh-h)*t+.009]];
          shell(b,split,s*.461,s*1.46,.024,p.dark);
        }
        f.emboss(b,die=>{
          const vent=f.escutcheon(die,O,[[-.194,.114],[-.242,-.012],[-.166,-.097],[.159,-.097],[.221,.037],[.161,.129]],
            .039,k?p.accent:p.armor,O,p.bronze);
          block(vent,[0,.006,.034],[.251,.109,.024],p.dark,.122);
          for(let i=-2;i<=2;i++) block(vent,[i*.043,.006,.053],[.019,.105,.017],p.steel,.071,[0,0,-.184]);
        },(u,v,d)=>{
          const z=(k?.087:.068)-u*s,theta=s*(.819-v*1.456);
          const i=rows.findIndex(section=>section[0]>=z);
          const A=rows[i-1],B=rows[i],t=(z-A[0])/(B[0]-A[0]);
          const [,cy,rx,ry]=mix(A,B,t);
          return [(rx+d+.009)*Math.sin(theta),cy+(ry+d+.01)*Math.cos(theta),z];
        },.102);
        shell(b,rows.map(([z,y,w,h])=>[z,y,w+.009,h+.011]),s*.442,s*.453,.034,p.bronze);
        shell(b,rows.slice(1,5).map(([z,y,w,h])=>[z,y,w+.008,h+.012]),s*1.15,s*1.181,.022,p.trim);
        for(let i=1;i<rows.length-1;i++) for(const angle of [.532,1.349]) {
          const [tz,ty,tw,th]=rows[i],a=angle*s;
          cyl(b,[tw*Math.sin(a),ty+th*Math.cos(a),tz],[Math.sin(a),Math.cos(a),0],.019,.029,p.steel,7);
        }
        // Narrow ribs pick out the fall of the front casting. Their ends
        // tuck under the raised brass lip, leaving a dark expansion joint.
        for(const a of [.68,1.047])shell(b,rows.slice(-3).map(([z,y,w,h])=>[z,y,w+.008,h+.009]),
          s*a,s*(a+.021),.015,p.bronze);
        f.emboss(b,frame=>{
          block(frame,O,[.126,.297,.033],p.bronze,.121);
          block(frame,[0,0,.019],[.092,.253,.027],p.dark,.104);
          for(let i=-2;i<=2;i++)block(frame,[0,i*.047,.038],[.081,.018,.024],p.trim,0,[.26,0,0]);
        },(u,v,d)=>{
          const z=(k?.466:.264)-v,angle=s*(.371+u);
          const i=rows.findIndex(row=>row[0]>=z),a=rows[i-1],b=rows[i];
          const [,cy,rx,ry]=mix(a,b,(z-a[0])/(b[0]-a[0]));
          return [(rx+d+.009)*Math.sin(angle),cy+(ry+d+.009)*Math.cos(angle),z];
        },.138);
      }
    }
    shell(b,rows,-.316,.316,.103,p.armor);
  } else shell(b,rows,-1.52,1.52,.11,p.armor);
  shell(b,[[z-.048,y,w+.045,h+.045],[z+.017,y,w+.01,h+.017]],-1.467,1.47,.052,p.trim);
  f.emboss(b,die=>k?f.sun(die,O,.173):lotus(die,O,.244),(u,v,d)=>{
    const z=(k?.831:.657)-v*.689;
    const i=rows.findIndex(section=>section[0]>=z);
    const A=rows[i-1],B=rows[i],t=(z-A[0])/(B[0]-A[0]);
    const [,cy,rx,ry]=mix(A,B,t),theta=u/rx;
    return [(rx+d+.016)*Math.sin(theta),cy+(ry+d+.017)*Math.cos(theta),z];
  },.096);
  const head=group(b,[0,k?-.078:.034,z],O);
  head.scale.setScalar(k?1.094:1.107);
  loft(head,[[-.246,0,.921,.606],[-.041,.003,.937,.507],[.117,.029,.678,.372],[.146,.048,.534,.235]],p.black,.29);
  if(k) {
    for(const s of sides) {
      plate(head,[s*.222,.19,.151],[[-.201*s,.09],[.121*s,.105],[.259*s,-.116],[.093*s,-.061],
        [-.201*s,-.163]],.115,p.armor,[.253,.308*s,0]);
      lamp(head,[s*.146,.018,.182],.236,.072,[0,.266*s,.406*s]);
      if(hi)f.optic(head,[s*.173,.024,.212],.078,[0,.266*s,.406*s]);
      plate(head,[s*.176,-.105,.143],[[-.166*s,.046],[.125*s,.133],[.08*s,-.042],[-.125*s,-.2]],
        .114,p.iron,[0,s*.32,0]);
    }
    if(mid) {
      for(const s of sides) {
        const cheek=group(head,[s*.41,-.147,-.031],[0,s*.441,0]);
        f.escutcheon(cheek,O,[[-.087,.162],[-.072,-.104],[.006,-.218],[.089,-.121],[.126,.079]],.134,p.armor,O,p.bronze);
        if(hi) {
          for(let i=0;i<3;i++) block(cheek,[0,.047-i*.062,.103],[.131,.029,.021],p.steel,.143);
          for(const x of [-.064,.072]) cyl(cheek,[x,.061,.116],Z,.017,.027,p.trim,7);
          f.cable(head,[[s*.336,-.074,-.112],[s*.439,-.203,-.038],[s*.376,-.331,.014],[s*.12,-.289,-.052]],
            .043,p.black,10);
        }
      }
    }
    plate(head,[0,-.102,.219],[[-.059,.119],[0,-.238],[.059,.119],[0,.046]],.081,p.trim);
  } else {
    lamp(head,[0,.064,.149],.471,.104);
    if(hi) {
      f.optic(head,[0,.064,.195],.098);
      for(const side of sides)for(let j=0;j<3;j++)
        block(head,[side*(.122+.048*j),.064,.202],[.013,.087,.019],p.trim,0,[0,0,-.21*side]);
    }
    for(const s of sides) {
      block(head,[s*.269,.086,.126],[.154,.089,.084],p.light,.113,[0,.375*s,.369*s]);
      block(head,[s*.321,-.113,.11],[.206,.163,.164],p.armor,.266,[.18,.448*s,.522*s]);
      block(head,[s*.544,.072,-.019],[.241,.181,.197],p.armor,.263,[0,.431*s,0]);
      if(mid) lamp(head,[s*.544,.072,.099],.126,.041,[0,.431*s,0]);
    }
    block(head,[0,-.149,.143],[.388,.141,.143],p.armor,.221);
    if(mid) {
      const visor=group(head,[0,.208,.061]);
      loft(visor,[[-.113,0,.774,.111],[.044,.023,.598,.167],[.118,-.039,.487,.048]],p.armor,.231);
      if(hi) {
        block(visor,[0,.017,.091],[.241,.069,.057],p.iron,.127,[.313,0,0]);
        for(let i=-1;i<=1;i++) block(visor,[i*.051,.012,.121],[.023,.041,.015],p.bronze,.152);
        for(const sign of sides) {
          cyl(head,[.125*sign,-.144,.211],Z,.011,.018,p.steel,6);
          block(head,[.214*sign,-.126,.183],[.021,.112,.049],p.bronze,.084,[.126,.281*sign,.458*sign]);
        }
      }
    }
  }
  if(mid) for(const s of sides) {
    hub(head,[s*.449,-.13,-.156],mul(X,s),.161,.127,p.bronze);
    if(k) {
      const cheek=group(head,[s*.599,-.129,-.049]);
      loft(cheek,[[-.275,.077,.161,.137],[-.058,.058,.144,.116],[.163,-.031,.159,.171]],p.iron);
      block(cheek,[0,-.037,.158],[.151,.161,.063],p.bronze,.214);
      lamp(cheek,[0,-.037,.192],.079,.081);
      if(hi){
        block(cheek,[0,.089,.011],[.131,.063,.252],p.steel,.141,[.416,0,0]);
        f.ram(cheek,[s*.002,-.06,-.149],[s*.007,-.064,.137],.042);
      }
    }
  }
}

function boom(f,g,a,b,r) {
  const {p,k,mid,hi,beam,ram,hub,cable}=f;
  const axis=mul(X,Math.sign(b[0])||1);
  beam(g,a,b,r*1.32,r*1.29,p.dark);
  beam(g,mix(a,b,.164),mix(a,b,.79),r*1.464,r*1.42,k?p.armor:p.trim,.191);
  hub(g,a,axis,r,.139,p.bronze);
  hub(g,b,axis,r*.937,.141,k?p.steel:p.trim);
  if(mid) {
    const edge=mul(axis,.132);
    ram(g,add(mix(a,b,.108),edge),add(mix(a,b,.932),edge),r*.273);
    if(hi) {
      cable(g,[a,add(mix(a,b,.327),[0,-.035,-.192]),add(mix(a,b,.754),[0,-.016,-.203]),b],
        .032,p.black,11);
      const bracket=mul(axis,-.136);
      const r1=add(mix(a,b,.216),bracket),r2=add(mix(a,b,.798),bracket);
      ram(g,r1,r2,.037);
      for(const t of [.16,.793]) {
        const bolt=mix(a,b,t);
        f.cyl(g,bolt,axis,.061,.307,p.bronze,10);
        f.cyl(g,add(bolt,mul(axis,-.152)),axis,.042,.031,p.bright,6);
      }
      beam(g,add(mix(a,b,.33),[0,0,.124]),add(mix(a,b,.64),[0,0,.122]),r*.572,.038,k?p.accent:p.bronze);
    }
  }
}

function drill(f,g) {
  const {p,mid,hi,shaft,ring,cyl,block,tick}=f;
  const arm=joint(g,[-.716,.335,-.151]);
  const elbow=[-.666,.746,.26],wrist=[-.87,.731,.852];
  boom(f,arm,O,elbow,.197); boom(f,arm,elbow,wrist,.182);
  const head=joint(arm,wrist,[.984,0,0]);
  tick((t,m,a,seed)=>{
    // Settle the bit into the work instead of carrying the idle swing
    // through the downstroke, where it would drive the tip below the road.
    arm.rotation.x=(.039*Math.sin(4*t+seed)+m*.031)*(1-a)+a*(.431-.066*m);
    head.rotation.x=1.048+.059*Math.cos(2*t+seed)*(1-a)-a*.364;
  });
  cyl(head,[0,0,.168],Z,.264,.511,p.dark,24,.385);
  cyl(head,[0,0,.152],Z,.289,.227,p.trim,24,.329);
  if(mid) {
    for(let i=0;i<8;i++) {
      const tooth=group(head,O,[0,0,i*pi/4]);
      block(tooth,[0,.269,.114],[.114,.127,.334],i%2?p.bronze:p.trim,.22,[-.197,0,0]);
    }
    ring(head,[0,0,.372],Z,.384,.024,p.glint,32);
  }
  if(hi) {
    cyl(head,[0,0,.297],Z,.388,.071,p.bronze,36,.394);
    ring(head,[0,0,.278],Z,.397,.018,p.trim,36);
    ring(head,[0,0,.329],Z,.402,.013,p.glint,36);
    cyl(head,[0,0,.051],Z,.313,.044,p.steel,28);
    for(let i=0;i<12;i++){
      const lug=group(head,O,[0,0,i*pi/6]);
      cyl(lug,[0,.397,.297],Y,.017,.019,p.bright,6);
      block(lug,[0,.308,.121],[.089,.035,.135],p.trim,.14,[-.116,0,0]);
      cyl(lug,[0,.331,.114],Y,.014,.013,p.steel,7);
    }
    for(const s of sides) {
      f.cable(head,[[s*.141,0,-.032],[s*.211,.139,-.149],[s*.301,.086,-.071],[s*.27,0,.177]],.026,p.black,11);
      f.hub(head,[s*.263,.039,.006],mul(X,s),.082,.102,p.bronze);
    }
  }
  const rotor=joint(head,[0,0,.368]);
  tick((t,m,a,seed)=>{
    rotor.rotation.z=-7.42*t-seed-a*8;
    rotor.position.z=.368+.008*a*Math.sin(36*t+seed);
  });
  const r=.379,length=1.387;
  cyl(rotor,[0,0,.043],Z,.417,.156,p.steel,32,.388);
  shaft(rotor,[0,0,.048],[0,0,length],r*.853,p.iron,28,.006);
  // Sweep an asymmetric cutting edge down a tapered mandrel. The broad
  // polished bevel and recessed web remain distinct in profile as it rotates.
  const n=hi?184:mid?83:43;
  const point=(i,offset,scale)=>{
    const t=i/n,theta=t*11.55*pi,rad=r*(1-t*.966)*scale;
    return [rad*Math.cos(theta),rad*Math.sin(theta),.101+(length-.134)*t+offset*(1-t*.633)];
  };
  const cuts=[[-.067,.821],[.019,1.048],[.054,1.063],[.088,.794]];
  for(let j=1;j<cuts.length;j++) {
    const pos=[];
    for(let i=0;i<n;i++){
      const a=point(i,...cuts[j-1]),b=point(i+1,...cuts[j-1]),c=point(i+1,...cuts[j]),d=point(i,...cuts[j]);
      pos.push(...a,...b,...c,...a,...c,...d);
    }
    poly(rotor,pos,j===2?p.bright:j===1?p.steel:p.bronze);
  }
  if(hi) {
    ring(rotor,[0,0,.104],Z,.399,.018,p.bright,32);
    for(let i=11;i<n-3;i+=6) {
      const at=point(i,.025,1.051);
      const tooth=group(rotor,at,[0,.186,i/n*11.55*pi]);
      const q=1-.844*i/n;
      block(tooth,O,[.023*q,.082*q,.036*q],p.bright,.183);
      if(i<n*.71){
        block(tooth,[-.013*q,.011*q,-.011*q],[.029*q,.042*q,.044*q],p.bronze,0);
        cyl(tooth,[.011*q,.013*q,0],X,.011*q,.012*q,p.iron,6);
      }
    }
    for(let i=0;i<12;i++) cyl(rotor,[.357*Math.sin(i*pi/6),.357*Math.cos(i*pi/6),.127],Z,.024,.028,p.bronze,6);
  }
}

function gripper(f,g) {
  const {p,hi,mid,beam,cyl,ring,tick}=f;
  const arm=joint(g,[.716,.076,-.176]),elbow=[.576,-.062,.289],wrist=[.839,.202,.587];
  boom(f,arm,O,elbow,.154);boom(f,arm,elbow,wrist,.151);
  const hand=joint(arm,wrist);
  tick((t,m,a,seed)=>{
    arm.rotation.x=.087*Math.sin(2.7*t+seed)+m*.112-a*.192;
    hand.rotation.z=-.096+.128*Math.cos(2.45*t+seed);
    hand.rotation.y=.253*Math.sin(1.82*t+seed)+.371*a;
  });
  cyl(hand,[0,.039,0],Y,.194,.114,p.bronze,20,.244);
  if(mid) ring(hand,[0,.076,0],Y,.229,.018,p.glint,24);
  for(let i=0;i<5;i++) {
    const digit=group(hand,O,[0,i*2*pi/5,0]);
    const a=[0,.043,.199],b=[0,.218,.307],c=[0,.357,.281],d=[0,.432,.226];
    beam(digit,a,b,.112,.121,p.trim);
    beam(digit,b,c,.098,.103,p.trim);
    beam(digit,c,d,.082,.087,p.iron);
    if(hi) {
      for(const j of [a,b,c]) {
        cyl(digit,j,X,.051,.129,p.steel,9);
        for(const side of sides)cyl(digit,add(j,[.069*side,0,0]),X,.024,.016,p.glint,6);
      }
      beam(digit,[0,.376,.246],[0,.421,.197],.071,.065,p.black,0);
    }
  }
  ore(f,hand,[0,.399,0],.306,3);
}

function shilpin(f,b) {
  const {p,hi,mid,ram,hub,cyl,lamp,lotus,block,escutcheon}=f;
  legs(f,true);
  hopper(f,b);
  drill(f,b);
  gripper(f,b);
  for(const s of sides) {
    hub(b,[s*.798,-.038,.014],mul(X,s),.364,.229,p.trim);
    const tabard=escutcheon(b,[0,-.373,s*.818],[[-.263,.31],[-.244,-.297],[0,-.421],[.244,-.297],[.263,.31]],
      .041,p.cloth,[s*.085,s===1?0:pi,0]);
    tabard.scale.set(1.13,1.08,1);
    if(hi)f.medallion(tabard,[0,-.027,.041],.181);
    else lotus(tabard,[0,-.038,.04],.222);
    if(hi) for(const x of sides) {
      block(tabard,[x*.229,-.029,.029],[.011,.528,.014],p.trim,0);
      const a=[x*.214,.281,.049],end=[x*.024,-.354,.048];
      f.beam(tabard,[x*.221,-.264,.047],end,.011,.012,p.trim,0);
      f.cyl(tabard,a,Z,.031,.026,p.bronze,10);
      f.cyl(tabard,add(a,[0,0,.021]),Z,.015,.014,p.bright,6);
    }
    if(mid) {
      for(let i=-5;i<=5;i++) block(tabard,[i*.041,-.431+Math.abs(i)*.019,.005],[.027,.093,.016],p.trim,0);
      if(s<0) lamp(b,[0,.106,-.92],.468,.063,[0,pi,0]);
      if(hi) {
        ram(b,[s*.683,-.109,-.571],[s*.797,-.106,.526],.084);
        for(let i=-2;i<=2;i++) block(b,[s*.751,.221,.16*i],[.127,.047,.042],p.steel,.085);
      }
    }
  }
  if(mid) {
    const mount=group(b,[0,.638,-.293]);
    f.loft(mount,[[-.434,.036,.736,.246],[-.338,.081,.944,.273],[.169,.097,.914,.231],[.261,.038,.689,.203]],p.iron);
    for(const s of sides) {
      f.shaft(mount,[s*.319,-.16,.138],[s*.48,.19,.118],.062,p.iron,13);
      if(hi) {
        ram(mount,[s*.611,-.182,-.014],[s*.521,.157,-.176],.057);
        f.cable(mount,[[s*.639,-.174,-.089],[s*.767,.069,-.296],[s*.694,.19,-.347],[s*.556,.174,-.218]],.039,p.black,12);
      }
    }
    if(hi) {
      const radiator=group(b,[0,-.137,-.936],[0,pi,0]);
      block(radiator,O,[.72,.203,.068],p.bronze,.152);
      block(radiator,[0,0,.031],[.631,.163,.027],p.black,.169);
      for(let i=-4;i<=4;i++)block(radiator,[i*.067,0,.054],[.038,.111,.039],p.steel,.114,[0,0,-.241]);
      for(const s of sides) {
        cyl(radiator,[s*.334,0,.042],Z,.018,.027,p.glint,6);
        f.cable(radiator,[[s*.396,.011,-.138],[s*.469,.059,-.061],[s*.463,.191,-.086],[s*.349,.33,-.169]],
          .031,p.black,7);
      }
    }
  }
  cyl(b,[-.706,1.006,-.195],Y,.019,.702,p.bronze,9);
  cyl(b,[-.706,1.321,-.195],Y,.034,.091,p.light,9);
  if(mid) {
    cyl(b,[-.706,.841,-.195],Y,.06,.175,p.steel,12,.042);
    for(const h of [1.261,1.373]) cyl(b,[-.706,h,-.195],Y,.04,.024,p.trim,9);
    if(hi) for(let i=0;i<5;i++) cyl(b,[-.706,.908+.024*i,-.195],Y,.031,.01,p.dark,9);
  }
}

function crawler(f,s) {
  const {root,p,hi,mid,loft,block,cyl,hub,ring,tick}=f;
  const g=group(root,[s*.943,hi?.43425:.432,0]);
  const axis=mul(X,s),r=.365,l=.942,speed=7.42;
  g.scale.x=1.12;
  block(g,O,[.401,.643,1.977],p.dark,.174);
  for(const z of [-l,0,l]) {
    const roller=joint(g,[0,0,z]);
    tick((t,m)=>{roller.rotation.x=m>.01?speed*t:0;});
    cyl(roller,O,X,r,.443,p.iron,24);
    hub(roller,[s*.23,0,0],axis,.231,.062,p.bronze);
    if(mid) {
      ring(roller,[s*.219,0,0],axis,r*.86,.026,p.steel,24);
      if(hi) for(let i=0;i<8;i++) {
        const spoke=group(roller,O,[i*pi/4,0,0]);
        block(spoke,[s*.237,0,.281],[.042,.046,.098],p.steel,.098);
      }
    }
  }
  if(!mid) {
    for(const sign of sides) block(g,[0,sign*.358,0],[.476,.094,2.081],p.iron);
  }
  if(hi)tread(f,g,r,l,42,speed);
  const n=hi?0:mid?30:18,run=2*l,arc=pi*r,len=(run+arc)*2;
  for(let i=0;i<n;i++) {
    const t=(i+.5)*len/n,phase=t%(run+arc),flip=t>run+arc?-1:1;
    const theta=Math.max(0,(phase-run)/r);
    const y=flip*r*Math.cos(theta),z=flip*(phase<run?phase-l:l+r*Math.sin(theta));
    if(!mid&&phase<run) continue;
    const pad=group(g,[0,y,z],[theta+(flip<0?pi:0),0,0]);
    block(pad,O,[.493,.071,len/n*.966],i%2?p.dark:p.iron,0);
    if(mid) {
      block(pad,[i%2?.027:-.027,.042,0],[.428,.037,len/n*.437],p.steel,0);
    }
  }
  loft(g,[[-1.182,.317,.477,.071],[-.787,.487,.604,.155],[.748,.468,.608,.129],[1.164,.394,.565,.082]],p.bronze);
  loft(g,[[-1.147,.362,.421,.054],[-.711,.55,.549,.21],[.715,.551,.564,.17],[1.144,.435,.511,.082]],p.iron);
}

function pincers(f,b,s) {
  const {p,hi,mid,tick,plate,hub,cyl,block}=f;
  const arm=joint(b,[.628*s,.401,-.542]),elbow=[s*.567,.594,.083],wrist=[s*.767,1.273,.554];
  boom(f,arm,O,elbow,.192);boom(f,arm,elbow,wrist,.2);
  const palm=joint(arm,wrist);
  hub(palm,O,mul(X,s),.219,.258,p.bronze);
  if(mid) hub(palm,[-s*.121,0,0],mul(X,-s),.171,.067,p.bronze);
  tick((t,m,a,seed)=>{
    arm.rotation.x=.065*Math.sin(2.89*t+seed+s)+m*.058+a*.521;
    palm.rotation.x=(s>0?-.912:0)+.163*Math.cos(t*2+seed)+.423*a;
    palm.rotation.y=(s===1?-.334:-.201)-.173*a*s;
  });
  for(const sign of sides) {
    const jaw=joint(palm);
    const shell=group(jaw,O,[0,-pi/2,0]);
    const path=[[.045,.114],[.229,.093],[.446,.152],[.713,.147],[.896,.092],[.999,.023],[.87,.176],
      [.632,.307],[.337,.348],[.156,.271]].map(([x,y])=>[x,y*sign]);
    plate(shell,O,path,.189,p.iron);
    plate(shell,[0,0,-.051*s],path.map(([x,y])=>[x,y*1.086]),.167,p.armor);
    if(mid) {
      if(hi) {
        plate(shell,[0,0,.103*s],path.map(([x,y])=>[.087+.854*x,y*.932]),.053,p.accent);
        plate(shell,[0,0,-.106*s],[[.476,.254],[.682,.224],[.904,.071],[.766,.227],[.543,.331]]
          .map(([x,y])=>[x,y*sign]),.032,p.bronze);
        plate(shell,[0,0,-.129*s],[[.479,.269],[.684,.239],[.846,.138],[.715,.244],[.571,.299]]
          .map(([x,y])=>[x,y*sign]),.019,p.trim);
        // Replaceable steel cutting shoes protect the claw tips.
        plate(shell,O,[[.767,.151],[.877,.078],[.998,.02],[.899,.163],[.818,.206]]
          .map(([x,y])=>[x,y*sign]),.238,p.steel);
        for(const t of [0,1,2]) {
          block(shell,[.246+t*.216,sign*(.226-.011*t),-.124*s],[.018,.143,.055],p.bronze,.213,
            [0,0,-.294*sign]);
          cyl(shell,[.235+t*.216,sign*(.26-.011*t),.132*s],Z,.017,.032,p.bright,6);
        }
      }
      plate(shell,[0,0,-.146*s],[[.19,.21],[.385,.183],[.604,.203],[.492,.327],[.346,.348],[.207,.305]]
        .map(([x,y])=>[x,y*sign]),.038,p.armor);
      for(let i=0;i<6;i++) cyl(shell,[.308+i*.077,sign*.134,0],Y,.006,.094,p.steel,6,.056).rotation.x=sign<0?pi:0;
      if(hi) for(let i=0;i<3;i++) cyl(shell,[.241+i*.105,.259*sign,-s*.172],Z,.017,.014,p.bright,6);
    }
    tick((t,m,a,seed)=>{
      // Keep a steady grip on the ore while the free jaw strikes.
      const gap=s===1?.229+.008*Math.sin(t+seed):.341+.036*Math.sin(3*t+seed)-a*.297;
      jaw.rotation.x=-sign*gap;
    });
  }
  if(s===1) ore(f,palm,[0,0,.591],.299,7);
}

function lohakar(f,b) {
  const {p,mid,hi,block,cyl,shell,lamp,shaft,cable}=f;
  hopper(f,b);
  for(const s of sides) {
    crawler(f,s);
    pincers(f,b,s);
    const fender=group(b,[s*.961,.028,-.132]);
    shell(fender,[[-.976,.084,.213,.164],[-.558,.17,.308,.224],[.077,.179,.312,.219],[.628,.089,.299,.186]],-1.45,1.45,.041,p.armor);
    if(mid) {
      lamp(fender,[0,.151,.654],.131,.079);
      if(hi) {
        const sill=group(fender,[0,.292,-.041]);
        f.loft(sill,[[-.731,.026,.349,.066],[-.447,.117,.488,.077],[.309,.082,.488,.071],[.603,-.071,.387,.049]],p.accent);
        for(const z of [-.483,-.246,-.051,.138,.297]) {
          f.cyl(sill,[s*.237,.004,z],X,.019,.032,p.trim,7);
          block(sill,[s*.234,.043,z],[.036,.181,.047],p.bronze,.071,[0,0,-.074*s]);
        }
        const skirt=group(fender,[s*.211,.068,.103],[0,s*pi/2,0]);
        f.escutcheon(skirt,O,[[-.473,.164],[-.301,-.123],[.243,-.12],[.39,.151]],.077,p.iron);
        for(let i=0;i<7;i++) block(skirt,[i*.071-.231,.031,.067],[.033,.151,.018],p.steel,.083,[0,0,-.269]);
        const grille=group(fender,[0,.157,.929],[-1.38,0,0]);
        block(grille,O,[.434,.303,.061],p.bronze,.167);
        block(grille,[0,0,.031],[.381,.253,.041],p.black,.128);
        for(let i=-2;i<=2;i++) block(grille,[0,i*.043,.059],[.337,.023,.046],p.steel,.142,[.437,0,0]);
        for(const z of [-.566,-.203,.13,.431]) shaft(fender,[s*.209,.239,z],[s*.209,.424,z],.013,p.trim,7);
        for(const h of [.356,.421]) shaft(fender,[s*.209,h,-.566],[s*.209,h,.431],.012,p.trim,7);
        cable(b,[[s*.796,.199,-.634],[s*.868,.392,-.857],[s*.604,.543,-.904],[s*.391,.619,-.314]],.043,p.black,11);
      }
    }
  }
  block(b,[0,.573,-.268],[1.22,.215,1.044],p.iron);
  if(hi) {
    const cowl=group(b,[0,.686,-.692],[-pi/2,0,0]);
    block(cowl,O,[1.121,.243,.044],p.bronze,.137);
    block(cowl,[0,0,.023],[1.06,.198,.031],p.accent,.125);
    for(const s of sides) {
      for(let i=1;i<=7;i++)block(cowl,[s*.064*i,0,.046],[.036,.122,.021],p.steel,0,[0,0,-s*.321]);
      shaft(cowl,[s*.487,.051,.023],[s*.487,.135,.131],.021,p.trim,8);
    }
    shaft(cowl,[-.487,.135,.131],[.487,.135,.131],.018,p.trim,8);
  }
  for(const x of [-.414,0,.414]) {
    const vent=group(b,[x,.729,-.366]);
    cyl(vent,O,Y,.198,.219,p.iron,20);
    cyl(vent,[0,.12,0],Y,.209,.051,p.bronze,22);
    cyl(vent,[0,.156,0],Y,.156,.037,p.black,18);
    if(mid) for(let i=0;i<8;i++){
      const slit=group(vent,O,[0,pi*i/4,0]);
      lamp(slit,[0,0,.197],.044,.103);
      if(hi) block(slit,[.065,0,.177],[.025,.195,.039],p.steel,.11);
    }
    if(hi) {
      f.ring(vent,[0,.17,0],Y,.176,.013,p.trim,20);
      for(let i=-2;i<=2;i++) shaft(vent,[i*.052,.177,-.13],[i*.052,.177,.13],.008,p.steel,6);
      for(let j=0;j<6;j++){
        const blade=group(vent,[0,.174,0],[0,j*pi/3,0]);
        block(blade,[0,0,.079],[.044,.008,.109],p.bronze,0,[0,.264,.325]);
      }
      cyl(vent,[0,.194,0],Y,.044,.026,p.trim,8);
    }
  }
}

export function worker(f) {
  const {root,k,tick}=f;
  root.name=k?'Lohakar':'Shilpin';
  const base=k?.898:1.163;
  const body=joint(root,[0,base,0]);
  tick((t,m,a,seed)=>{
    body.position.y=base+.016*Math.sin(2*t+seed)+m*.029*Math.cos((k?9:14.84)*t+seed*2)-.044*a;
    body.rotation.z=.021*m*Math.cos(7.42*t+seed);
    body.rotation.x=.025*m*Math.sin(6.18*t+seed)+.044*a;
  });
  dome(f,body);
  if(k) lohakar(f,body);
  else shilpin(f,body);
  return root;
}
