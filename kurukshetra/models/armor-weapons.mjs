import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {orbitals} from './armor-insignia.mjs';

// Dhal with concentric raised borders and an inset field on a spherical cap.
export function shield(g,F){
  const {id,n,high,mid,blue,ivory,gold,light,brass,leather,energy,hem,
    ring,orb,stud,shell,leaf,lotus,thread,rod,seal}=F;
  const royal=id==='P15';
  const d=group(g,[0,0,.371]);
  const bowl=group(d,[0,0,0],[pi/2,0,0]);
  shell(bowl,brass,[[-.16,1.428],[-.151,1.485],[-.095,1.527],[.099,1.527],[.137,1.47],[.108,1.294]],n(64,28,12));
  shell(bowl,blue,[[.067,1.36],[.114,1.349],[.176,1.16],[.249,.753],[.285,.394],[.302,.01]],n(64,28,12));
  ring(d,gold,[0,0,.114],1.47,.056);
  ring(d,gold,[0,0,.129],1.325,.035);
  if(mid){
    ring(d,gold,[0,0,-.148],1.461,.036);
    ring(d,royal?hem:energy,[0,0,-.012],1.535,.038);
    ring(d,light,[0,0,.144],1.388,.009);
    ring(d,light,[0,0,.153],1.295,.009);
    for(let i=0;i<n(48,16,8);i++){
      const h=group(d,[0,0,0],[0,0,i*tau/n(48,16,8)]);
      stud(h,light,[0,1.427,.151],.034);
      if(high){
        thread(h,gold,[[-.054,1.391,.146],[.013,1.46,.147],[.089,1.395,.144]],.012,4);
        rod(h,brass,[0,1.536,-.136],[0,1.536,.106],.012);
      }
    }
    for(const s of sides)rod(g,leather,[0,.167*s,0],[0,.5*s,.258],.062);
    rod(g,leather,[0,-.25,0],[0,.25,0],.072);
  }
  if(!royal){
    for(let i=0;i<8;i++){
      const h=group(d,[0,0,0],[0,0,(i+.5)*pi/4]);
      leaf(h,gold,[0,.209,.291],1.103,.259,0,-.148);
      leaf(h,ivory,[0,.291,.338],.953,.205,0,-.183,true);
      if(high){
        leaf(h,brass,[0,.441,.428],.605,.083,0,-.124);
        for(const s of sides){
          thread(h,gold,[[.05*s,.538,.418],[.142*s,.752,.381],[.077*s,.988,.3],[0,1.169,.194]],.012);
          stud(h,brass,[.146*s,.808,.366],.026);
        }
      }
      if(mid)leaf(h,gold,[0,.761,.239],.521,.054,.377,-.074);
    }
    for(let i=0;i<5;i++){
      const q=i===4?0:.827,r=i===4?.344:.203;
      const h=group(d,[q*cos(i*pi/2),q*sin(i*pi/2),i===4?.394:.287]);
      orb(h,brass,[0,0,0],r*1.117,r*1.117,r*.518);
      orb(h,gold,[0,0,.025],r,r,r*.718,n(20,9,6));
      if(mid)ring(h,light,[0,0,r*.364],r*.907,.019);
      if(high)for(let j=0;j<16;j++)stud(h,light,[r*cos(j*pi/8),r*sin(j*pi/8),.054],.026);
    }
  }else{
    // Hammered lunar relief under the bezel, with darker basins and bright
    // crater rims. Pigment lives on the vertices and survives the field bake.
    const moon=orb(d,ivory,[0,.105,.281],.854,.854,.169,n(74,16,6));
    if(high){
      const geo=moon.geometry, p=geo.attributes.position, colors=new Float32Array(p.count*3);
      const basins=[[-.52,.36,.26],[-.24,.43,.31],[.266,.275,.263],[.542,.102,.231],[.714,.369,.087],
        [.028,.154,.144],[-.061,-.237,.116],[-.722,-.164,.185],[-.557,-.117,.129],[.337,-.247,.099]];
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const dust=sin(98*x+61*y)*sin(23*x-106*y)*cos(68*x+127*y);
        let level=.93+dust*.17;
        for(const [a,b,r] of basins){
          const q=Math.hypot(a-x,b-y)/r+.146*sin(21*x-16*y)+dust*.17;
          if(q<.918)level*=.52+.27*q;
          else if(q<1.09)level*=1.156;
        }
        colors.set([level,level,level*1.041],i*3);
        if(z>0)p.setZ(i,z+.113*(level-.97));
      }
      geo.setAttribute('color',new globalThis.THREE.BufferAttribute(colors,3));
      geo.computeVertexNormals();
    }
    ring(d,gold,[0,.105,.271],.856,.048);
    for(let i=-5;i<=5;i++){
      const h=group(d,[0,0,0],[0,0,i*.369]);
      const x=Math.abs(i)%4;
      if(x===0||!mid)orb(h,hem,[0,1.114,.202],.127,.127,.034);
      else{
        const a=[];
        for(let j=0;j<11;j++){
          const t=pi*j/10;
          a.push([sin(t)*.122,1.121+.122*cos(t),.208]);
        }
        for(let j=9;j>0;j--){
          const t=pi*j/10;
          a.push([sin(t)*(.111-x*.065),1.121+.122*cos(t),.215]);
        }
        h.scale.x=i>0?-1:1;
        // Each crescent gets its own curved section so its center remains open.
        const rim=F.range(11,j=>[a[j],a[(20-j)%20]]);
        F.strip(h,gold,rim);
      }
    }
    lotus(d,[0,-1.235,.359],.911);
    seal(d,[0,-1.04,.42],.134);
  }
  return d;
}

function broadhead(g,F,width,length,glow=true){
  const {gold,brass,energy,lens,panel,mid,high}=F;
  const h=group(g);
  for(const s of sides){
    const f=group(h,[0,0,0],[0,s>0?0:pi,0]);
    const taper=length*.038;
    panel(f,gold,[[-width,0],[0,length*.181],[width,0],[0,length]],taper,taper*.25);
    if(mid)panel(f,glow?lens:brass,[[-width*.65,.064,.048],[0,length*.203,.064],[width*.65,.064,.048],[0,length*.89,.009]],.04,.031);
    if(high||glow)panel(f,glow?energy:gold,[[0,.064,.065],[.033,.13,.101],[0,length*.905,.021],[-.033,.13,.101]],.028,.02);
  }
  if(glow){
    // A diamond-section core keeps the arrow's needle visible in profile.
    F.shell(h,energy,[[.01,width*.153,width*.359],[length*.196,width*.573,width*.921],[length*1.132,.003,.004]],4);
    if(high)for(const s of sides)F.rod(h,F.light,[0,.012,s*width*.849],[0,length*.982,0],.012,.003,5);
  }
  return h;
}

export function spear(g,F){
  const {rod,seal,ring,leaf,gold,light,brass,steel,blue,energy,high,mid}=F;
  rod(g,steel,[0,-4.69,0],[0,3.337,0],.061);
  rod(g,blue,[0,-.419,0],[0,.419,0],.092);
  for(const y of [-4.56,-3.26,-1.845,-.421,.421,1.701,2.956,3.39]){
    rod(g,gold,[0,y-.062,0],[0,y+.062,0],.116,.09);
    if(high)ring(g,light,[0,y,0],.113,.015,[pi/2,0,0],12);
  }
  rod(g,brass,[0,-4.68,0],[0,-5.11,0],.129,.003);
  const tip=group(g,[0,3.221,0]);
  broadhead(tip,F,.321,1.629);
  for(const s of sides){
    const face=group(tip,[0,0,s*.074],[0,s<0?pi:0,0]);
    seal(face,[0,-.248,0],.225);
    if(mid){
      leaf(face,gold,[.199,-.235,0],.812,.083,.162,.054,true);
      leaf(face,gold,[-.199,-.235,0],.812,.083,-.162,.054,true);
      leaf(face,brass,[0,-.38,0],.451,.12,pi,-.05);
    }
  }
  if(mid)rod(g,energy,[0,.478,.066],[0,2.96,.066],.012);
  if(high){
    // Twisted silver ribs, interrupted by the collars on the royal spear.
    for(const s of sides){
      for(const [a,b] of [[-4.563,-1.83],[-1.826,-.473],[.438,2.907]]){
        const spiral=F.range(36,(_,u)=>[s*.065*sin(4*pi*u),a+u*(b-a),s*.065*cos(4*pi*u)]);
        F.thread(g,s===1?gold:light,spiral,.012,36);
      }
      const vane=group(tip,[0,0,s*.071],[0,s<0?pi:0,0]);
      F.thread(vane,gold,[[.019,.179,.076],[.107,.418,.121],[0,1.559,.032]],.022);
      F.thread(vane,light,[[-.12,.216,.134],[-.161,.428,.132],[0,1.559,.032]],.017);
      for(let j=0;j<7;j++)F.stud(vane,light,[.209-.03*j,.262+.181*j,.052],.023);
    }
    for(const y of [-3.26,-1.845,-.421,.421,1.701,2.956]){
      for(const v of sides)ring(g,gold,[0,y+v*.093,0],.081,.013,[pi/2,0,0],14);
    }
  }
}

export function sword(g,F){
  const {K,shade,armor,iron,steel,leather,gold,brass,light,energy,lens,mid,high,rod,panel,thread,orb,lotus,stud,leaf}=F;
  rod(g,leather,[0,-.438,0],[0,.372,0],.086);
  orb(g,gold,[0,-.419,0],.132,.11,.123);
  if(high)for(let i=0;i<7;i++)rod(g,brass,[0,-.333+i*.091,0],[0,-.319+i*.091,0],.094);
  const blade=group(g,[0,.31,0],[0,K&&!shade?-.065:-.59,0]);
  const cleaver=K&&!shade;
  const path=cleaver?
    [[-.224,0],[-.302,.452],[-.309,1.252],[-.208,2.371],[.32,2.082],[.203,1.856],[.137,.321],[.208,.072]]:
    shade?[[.128,0],[.162,.349],[.117,.711],[-.12,1.066],[-.523,1.39],[-.204,.862],[-.117,.272],[-.175,.041]]:
    [[-.137,0],[-.149,1.321],[-.211,2.224],[-.51,3.488],[-.035,2.328],[.112,1.165],[.141,.05]];
  for(const s of sides){
    const h=group(blade,[0,0,s*.02]); h.scale.z=s;
    panel(h,cleaver?iron:steel,path,.059,.033);
    if(cleaver){
      panel(h,energy,[[-.229,.137,.019],[-.292,.452,.018],[-.314,1.25,.017],[-.21,2.389,.018],[-.096,2.299,.03],[-.166,1.21,.094],[-.121,.173,.039]],.049,.021);
      if(mid){
        thread(h,brass,[[-.146,.023,.04],[-.183,.89,.091],[-.147,1.604,.084],[-.074,2.254,.039],[.268,2.068,.012]],.021);
        lotus(h,[0,.687,.128],.285);
        for(const z of [.284,.519,1.194,1.549,1.853])stud(h,gold,[0,z,.109],.041);
      }
    }else{
      const edge=path.map(([x,y])=>[x*.86,y,.027+Math.max(0,sin(y*1.1))*.025]);
      panel(h,lens,edge,.116,.035);
      if(mid)thread(h,energy,shade?[[0,.104,.136],[.037,.554,.165],[-.133,.934,.112],[-.513,1.375,.047]]:
        [[0,.121,.092],[-.018,1.289,.162],[-.136,2.264,.119],[-.5,3.46,.052]],.034);
    }
    const guard=group(h,[0,0,.016]);
    panel(guard,gold,[[-.324,.139],[-.214,-.074],[0,-.152],[.258,-.067],[.348,.114],[0,.034]],.091,.118);
    if(mid)orb(guard,armor,[0,-.03,.089],.086,.094,.051);
    if(high)leaf(guard,light,[0,.021,.093],.223,.045);
  }
}

export function gada(g,F){
  const {n,K,mid,high,gold,brass,light,ivory,leather,iron,energy,rod,shell,ring,thread,stud}=F;
  rod(g,leather,[0,-1.303,0],[0,2.493,0],.116);
  if(mid)for(let i=0;i<n(28,11,0);i++){
    const y=-1.276+i*3.59/n(28,11,1);
    rod(g,iron,[0,y,0],[0,y+.024,0],.123);
  }
  for(const y of [-1.201,-.593,.455,1.709,2.013]){
    rod(g,brass,[0,y-.086,0],[0,y+.068,0],.168,.139);
    if(mid)ring(g,light,[0,y-.055,0],.164,.02,[pi/2,0,0],16);
  }
  rod(g,brass,[0,-1.267,0],[0,-1.52,0],.213,.02);
  const head=group(g,[0,3.17,0]);
  shell(head,K?iron:ivory,[[-1.118,.331],[-.891,.633],[-.581,.909],[-.246,1.042],
    [.147,1.058],[.478,.969],[.793,.759],[1.041,.468],[1.109,.342]],n(44,20,10));
  for(const s of sides){
    const h=group(head); h.scale.y=s;
    shell(h,gold,[[.929,.587],[.99,.601],[1.093,.454],[1.185,.462],[1.229,.42],[1.266,.261],[1.339,.22]],n(36,16,7));
    ring(h,energy,[0,1.131,0],.465,.032,[pi/2,0,0]);
    if(mid)for(let i=0;i<n(14,9,4);i++){
      const f=group(h,[0,0,0],[0,i*tau/n(14,9,4),0]);
      const edge=[[0,.996,.593],[.091,.884,.711],[.169,.761,.844],[.137,.624,.916],[0,.404,1.024],
        [-.137,.624,.916],[-.169,.761,.844],[-.091,.884,.711]];
      F.panel(f,gold,edge,.103,.043);
      if(high){
        const shape=edge.map(([x,y,z])=>[x*.722,.728+(y-.728)*.764,.849+(z-.849)*.764+.055]);
        F.panel(f,K?brass:ivory,shape,.079,.02);
        thread(f,light,[[0,.949,.703],[0,.797,.872],[0,.642,.978],[0,.488,1.025]],.012);
      }
    }
  }
  for(let i=0;i<n(14,10,5);i++){
    const h=group(head,[0,0,0],[0,i*tau/n(14,10,5),0]);
    const line=[ [0,-.96,.587],[0,-.536,.932],[0,.039,1.057],[0,.583,.933],[0,.98,.585] ];
    thread(h,K?gold:brass,line,.034);
    if(high)for(let j=-2;j<3;j++)stud(h,light,[0,j*.111,1.095-Math.abs(j)*.011],.025);
    if(high&&K)thread(h,energy,line.map(([x,y,z])=>[x,y,z+.029]),.016);
    if(mid)stud(h,light,[0,0,1.116],.057);
  }
  ring(head,gold,[0,0,0],1.064,.062,[pi/2,0,0]);
  if(mid)for(const s of sides)ring(head,light,[0,.074*s,0],1.065,.017,[pi/2,0,0]);
  rod(head,brass,[0,1.309,0],[0,1.554,0],.202,.003);
  if(high&&F.heavy){
    // The broad central seam is keyed to a damascened bronze band. The
    // two gada have different insets but the same ground-contact radius.
    for(let i=0;i<28;i++){
      const a=i*pi/14,h=group(head,undefined,[0,a,0]);
      F.panel(h,K?iron:brass,[[-.096,-.062,1.097],[.069,-.062,1.097],[.092,.064,1.096],[-.071,.064,1.096]],.031,.065);
      if(i%2===0)stud(h,K?gold:light,[0,0,1.134],.027);
      else F.panel(h,energy,[[-.062,-.034,1.127],[.046,-.034,1.127],[.062,.036,1.128],[-.046,.036,1.129]],.007,.015);
      if(i%2===1)for(const s of sides){
        const x=group(h);x.scale.y=s;
        thread(x,K?brass:gold,[[-.21,.28,1.021],[0,.491,.966],[.21,.28,1.021]],.017);
        F.leaf(x,K?gold:ivory,[0,.192,1.062],.269,.079,0,-.071);
        stud(x,K?energy:gold,[0,.294,1.087],.025);
      }
    }
    for(const s of sides){
      ring(head,brass,[0,s*1.199,0],.437,.039,[pi/2,0,0],35);
      ring(head,light,[0,s*1.259,0],.306,.017,[pi/2,0,0],28);
      for(let i=0;i<18;i++){
        const a=i*pi/9;
        stud(head,gold,[.598*sin(a),.993*s,.598*cos(a)],.038);
      }
    }
    const braid=F.range(100,(_,u)=>[.123*sin(51*u),-1.202+u*2.911,.123*cos(51*u)]);
    thread(g,K?brass:F.steel,braid,.013,99);
    for(const y of [-1.184,-.577,.443,1.693]){
      ring(g,light,[0,y+.037,0],.156,.013,[pi/2,0,0],19);
      ring(g,iron,[0,y-.011,0],.16,.021,[pi/2,0,0],19);
      for(let i=0;i<12;i++){
        const a=i*pi/6;
        stud(g,gold,[.172*sin(a),y-.012,.172*cos(a)],.019);
      }
    }
  }
}

export function bow(g,F){
  const {hero,mid,high,gold,brass,light,iron,armor,energy,lens,leather,
    rod,panel,leaf,seal,thread,stud}=F;
  const h=group(g,[0,0,0],[0,-pi/2,0]);
  rod(h,leather,[0,-.76,0],[0,.76,0],.084);
  if(high)for(let i=0;i<9;i++)rod(h,brass,[0,-.485+i*.115,0],[0,-.459+i*.115,0],.088);
  const reach=hero?3.81:3.22,limbs=[];
  for(const s of sides){
    const limb=group(h,undefined,undefined,hero); limb.scale.y=s*reach/3.81;
    limbs.push(limb);
    rod(limb,gold,[0,.346,0],[0,.46,0],.121,.144);
    const spine=[[0,.612,0],[.01,1.272,0],[-.208,1.933,0],[-.732,2.56,0],[-.944,3.199,0],[-.835,3.81,0]];
    thread(limb,iron,spine,.115);
    if(high){
      const back=[[.14,.614,0],[.27,1.284,0],[.045,1.968,0],[-.496,2.683,0],[-.748,3.471,0],[-.826,3.782,0]];
      F.horn(limb,gold,back,[.041,.098,.09,.068,.041,.012],27,9);
      F.horn(limb,brass,[[0,.75,0],[-.434,1.129,0],[-.351,1.748,0],[-.837,2.463,0],[-1.108,2.891,0],[-1.202,3.304,0]],[.167,.025,.033,.042,.067,.009],21,8);
      for(const y of [.416,.518])F.ring(limb,light,[0,y,0],.125,.021,[pi/2,0,0],15);
    }
    for(const face of sides){
      const d=group(limb,[0,0,.083*face]); d.scale.z=face;
      panel(d,gold,[[-.178,.543],[.163,.635],[.288,1.264],[.037,1.998],[-.335,2.305],[-.205,1.598],[-.39,1.123],[-.113,1.121]],.099,.109);
      panel(d,gold,[[-.366,1.969],[-.103,2.216],[-.614,2.938],[-.766,3.757],[-1.189,3.269],[-1.06,2.716]],.099,.095);
      if(mid){
        panel(d,armor,[[-.124,.79,.111],[.129,.956,.124],[.033,1.825,.147],[-.158,1.569,.146]],.065);
        panel(d,armor,[[-.41,2.36,.083],[-.494,2.706,.099],[-.927,3.431,.11],[-1.062,3.157,.096],[-.799,2.736,.137]],.059);
        thread(d,lens,[[-.229,1.864,.103],[-.61,2.338,.15],[-.945,2.905,.16]],.049);
        thread(d,energy,[[-.251,1.9,.14],[-.61,2.338,.179],[-.939,2.905,.19]],.016);
        leaf(d,brass,[-.792,3.032,.073],.752,.104,.146,-.067,true);
        if(high){
          thread(d,brass,[[.039,.688,.141],[.16,1.32,.192],[.026,1.792,.158],[-.21,2.154,.123]],.023);
          thread(d,light,[[.178,.742,.077],[.247,1.279,.074],[.04,1.886,.089],[-.177,2.188,.137]],.012);
          thread(d,brass,[[-.633,2.524,.174],[-.528,2.666,.141],[-.661,2.921,.137],[-.873,3.14,.15]],.018);
          leaf(d,F.accent,[-.713,2.814,.18],.335,.073,.463,.014,true);
          for(let i=0;i<6;i++) stud(d,light,[-.76-.049*i,2.75+.071*i,.138],.026);
          for(const v of sides)leaf(d,brass,[.02,1.02,.212],.496,.071,.25*v,-.028,true);
        }
      }
      seal(d,[0,.706,.097],.222);
      if(hero&&mid)bowInlay(d,F);
    }
    if(high)rod(limb,light,[-.822,3.684,0],[-.816,3.84,0],.109,.039);
  }
  const tip=[0,reach,-.835];
  return angle=>{
    // The tips on opposite limbs travel the same arc in the draw plane.
    // Return their folded coordinates so the two string anchors follow.
    if(hero){
      limbs[0].rotation.z=-angle;
      limbs[1].rotation.z=angle;
      tip[1]=reach*cos(angle)-.835*sin(angle);
      tip[2]=-.835*cos(angle)-reach*sin(angle);
    }
    return tip;
  };
}

export function arrow(g,F){
  const {hero,mid,energy,gold,steel,rod,leaf}=F;
  const a=group(g,[0,0,0],[pi/2,0,0]);
  a.scale.y=1.226;
  rod(a,hero?gold:steel,[0,0,0],[0,3.319,0],.029);
  if(mid)rod(a,energy,[-.021,.071,0],[-.021,3.325,0],.018);
  broadhead(group(a,[0,3.184,0],[0,.34,0]),F,.139,.464);
  if(mid)for(let i=0;i<3;i++)leaf(group(a,[0,0,0],[0,i*tau/3,0]),energy,[0,-.103,0],.455,.037,0,.091);
  if(hero&&mid){
    for(const z of [.47,2.886,3.1]){
      rod(a,F.brass,[0,z-.058,0],[0,z+.06,0],.046);
      if(F.high)F.ring(a,F.light,[0,z,0],.048,.008,[pi/2,0,0],9);
    }
    if(F.solar){
      // The solar lance has three cutting planes on a tapered red core.
      for(let i=0;i<3;i++){
        const h=group(a,[0,3.032,0],[0,i*tau/3,0]);
        F.panel(h,gold,[[.012,-.31],[.207,-.061],[.181,.204],[0,.653]],.047);
        F.panel(h,F.lens,[[.024,-.184,.032],[.162,-.021,.037],[.107,.191,.048],[0,.538,.01]],.027);
        if(F.high){
          F.thread(h,energy,[[.166,-.032,.067],[.165,.147,.052],[0,.651,.015]],.012);
          F.horn(h,gold,[[.034,.013,0],[.25,.154,0],[.29,.316,0]],[.046,.034,.002],8,5);
        }
      }
    }
  }
}

export function quiver(g,F){
  const {K,n,mid,high,elder,solar,gold,brass,light,dark,iron,armor,blue,ivory,steel,energy,
    rod,ring,shell,seal,lotus,leaf,panel,thread,stud}=F;
  const h=group(g,[-.286,1.711,-.701],[.147,pi,-.407]);
  shell(h,solar?iron:K?steel:blue,[[-1.272,.195],[-1.071,.267],[.871,.353],[1.039,.364]],n(24,12,6));
  rod(h,dark,[0,1.021,0],[0,1.058,0],.35);
  for(const y of [-1.051,.762,1.027]){
    const r=y<0?.28:.373;
    rod(h,gold,[0,y-.046,0],[0,y+.046,0],r);
    if(high)ring(h,light,[0,y,0],r,.014,[pi/2,0,0],20);
  }
  if(mid){
    panel(h,armor,[[-.346,.682,.158],[0,.737,.356],[.346,.682,.158],[.209,-.719,.16],[0,-1.112,.292],[-.209,-.719,.16]],.141);
    if(K)seal(h,[0,.314,.431],.102,'sun');
    else lotus(h,[0,.024,.423],.418);
    for(const s of sides)rod(h,gold,[s*.212,-.901,.205],[s*.291,.587,.207],.024);
  }
  if(high){
    for(const s of sides){
      const q=group(h,[0,0,0],[0,s*.848,0]);
      panel(q,armor,[[-.168,-.914,.217],[.019,-1.037,.261],[.174,-.893,.213],[.309,.624,.176],[.017,.364,.358],[-.26,.641,.196]],.083);
      thread(q,brass,[[-.138,-.811,.252],[.007,-.912,.294],[.151,-.798,.251]],.02);
      leaf(q,gold,[.009,-.719,.346],.789,.103,0,.081,true);
    }
    for(let i=0;i<18;i++){
      const a=i*tau/18;
      stud(h,light,[.372*sin(a),.784,.372*cos(a)],.028);
    }
  }
  for(let i=0;i<n(13,8,5);i++){
    const a=group(h,[0,0,0],[0,i*2.4,0]), r=i%4?.251:.112, y=1.771+.238*sin(i*14)+i*.024;
    rod(a,brass,[.7*r,.954,0],[r*1.39,y,0],.031);
    rod(a,elder?ivory:energy,[r*1.222,y-.355,0],[r*1.37,y-.068,0],.054,.044);
    if(high)for(const s of sides)leaf(a,elder?ivory:energy,[r*1.17,y-.39,0],.356,.054,-.112,s*.079);
  }
}

export function crossbow(g,F){
  const {mid,steel,brass,gold,iron,dark,leather,energy,rod,panel,thread,seal}=F;
  const h=group(g,[0,.204,.511]);
  rod(h,leather,[0,-.541,-.565],[0,.043,-.451],.11);
  rod(h,iron,[0,-.202,-1.231],[0,.034,.704],.203,.127);
  for(const s of sides){
    const rail=group(h,[0,.212*s,0]);
    rod(rail,steel,[0,0,-.391],[0,0,1.51],.082);
    rod(rail,brass,[0,0,.751],[0,0,1.147],.097);
    rod(rail,energy,[0,0,.196],[0,0,1.59],.043);
    broadhead(group(rail,[0,0,1.476],[pi/2,0,0]),F,.117,.423);
    for(const x of sides){
      const limb=group(rail,[0,0,.985],[-pi/2,0,0]); limb.scale.x=x;
      panel(limb,iron,[[0,0],[.432,.029],[1.105,.481],[1.316,1.079],[1.148,1.119],[.86,.591],[0,.247]],.063,.107);
      rod(limb,gold,[0,0,0],[.331,.073,0],.134);
      rod(limb,brass,[1.223,1.114,-.107],[1.223,1.114,.114],.123);
      thread(limb,dark,[[0,1.383,0],[1.281,1.111,0]],.016);
      if(mid){
        thread(limb,gold,[[.41,.119,.068],[.99,.533,.096],[1.182,.966,.041]],.03);
        seal(limb,[1.217,1.094,.098],.094);
      }
    }
  }
}

export function mystic(g,F){
  const {id,n,gold,light,lens,energy,high,ring,orb,stud}=F;
  const h=group(g,[0,.69,0],[0,0,0],true);
  const size=id==='K16'?.554:.417;
  orbitals(h,F);
  orb(h,lens,[0,0,0],.197,.197,.197,n(18,10,5));
  for(let i=0;i<3;i++){
    const orbit=group(h,[0,0,0],[i*pi/3,i*1.46,i*.508]);
    ring(orbit,gold,[0,0,0],size+i*.064,.018);
    orb(orbit,energy,[0,size+i*.064,0],.057);
    if(high){
      ring(orbit,energy,[0,0,0],size+i*.064-.041,.006);
      for(let j=0;j<16;j++)stud(orbit,light,[(size+i*.064)*cos(j*pi/8),(size+i*.064)*sin(j*pi/8),0],.026);
    }
  }
  return h;
}

// Inlaid feathers for Gandiva, flames for Vijaya and pale crescent blades
// for Bhishma. Each motif climbs out of the limb at a different angle.
function bowInlay(d,F){
  const {high,energy,light,brass,blue,ivory,gold,lens,thread,leaf,panel,orb,horn}=F;
  const nock=group(d,[-.835,3.597,.088]);
  if(F.solar){
    for(let i=0;i<(high?5:3);i++){
      const q=i/(high?4:2);
      leaf(d,i%2?brass:gold,[.16-.233*q,.911+.976*q,.072],.761-.213*q,.118,-.453-.387*q,.018);
      if(high)leaf(d,energy,[.209-.234*q,1.051+.946*q,.131],.519-.201*q,.031,-.419-.388*q,.034);
    }
    horn(nock,gold,[[-.139,-.175,0],[.052,-.03,0],[.152,.341,.014],[.019,.664,0]],[.116,.096,.063,.001],12,7);
    horn(nock,lens,[[.056,-.043,.044],[.109,.253,.071],[.029,.603,.012]],[.05,.043,.002],9,5);
    if(high){
      const sun=group(d,[-.284,2.058,.152]);
      F.seal(sun,[0,0,.04],.119,'sun');
      F.ring(d,light,[.002,.717,.231],.235,.011);
      for(let i=0;i<10;i++){
        const a=i*.487;
        leaf(d,gold,[.17*cos(a),.708+.17*sin(a),.139],.212,.053,a-pi*.5,.03);
      }
    }
  }else if(F.elder){
    horn(d,ivory,[[.082,.871,.069],[.304,1.133,.139],[.224,1.587,.128],[-.087,1.969,.067]],[.079,.121,.08,.003],14,7);
    horn(d,ivory,[[-.651,2.73,.081],[-.517,3.255,.097],[-.629,3.734,.037],[-.947,4.143,.039]],[.113,.139,.071,.003],14,8);
    for(const s of sides)leaf(d,gold,[-.712,3.119,.127],.65,.067,.231+s*.199,-.037);
    if(high)for(let i=0;i<5;i++){
      const y=1.014+i*.129,x=.246-.009*(i-1)**2;
      orb(d,brass,[x,y,.223],.081,.091,.027,9);
      orb(d,ivory,[x,y,.244],.067,.075,.027,8);
      if(i!==2)orb(d,brass,[x+(i-2)*.021,y,.263],.049,.062,.014,7);
    }
  }else{
    for(let i=0;i<(high?6:3);i++){
      const q=i/(high?5:2),a=-.614+.819*q;
      const plume=group(d,[.172-.466*q,.937+1.061*q,.119-i*.008],[0,0,a]);
      const length=.713-.167*q;
      leaf(plume,gold,[0,0,0],length,.119,0,.033);
      leaf(plume,i%2?ivory:blue,[0,.018,.017],length*.898,.088,0,.018);
      if(high){
        thread(plume,light,[[0,.072,.079],[.021,length*.51,.085],[0,length*.863,.053]],.008);
        orb(plume,energy,[.017,length*.62,.096],.027,.057,.018,7);
      }
    }
    const wing=group(nock,[0,-.312,0],[0,0,-.291]);
    horn(wing,gold,[[0,0,0],[.012,.271,.037],[-.118,.571,.05],[-.311,.786,.017]],[.083,.073,.047,.001],13,7);
    if(high){
      panel(wing,blue,[[0,.123,.041],[.061,.346,.039],[-.229,.653,.019],[-.081,.363,.051]],.058);
      orb(wing,lens,[-.028,.332,.097],.051,.092,.027,10);
    }
  }
}
