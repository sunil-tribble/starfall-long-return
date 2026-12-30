import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {orbitals} from './armor-insignia.mjs';

// Dhal with concentric raised borders and an inset field on a spherical cap.
export function shield(g,F){
  const {id,n,high,mid,blue,ivory,gold,light,brass,leather,energy,hem,
    ring,orb,stud,shell,leaf,lotus,thread,rod,seal}=F;
  const royal=id==='P15';
  const d=group(g,[0,0,.371]);
  if(!royal)d.userData.rankShield=true;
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
        // Chase the gaps between bosses. Each return is on the
        // spherical cap, below the edge of the gilded lotus.
        const fan=group(h,undefined,[0,0,pi/8]);
        for(const d of sides){
          thread(fan,gold,[[0,1.251,.173],[.173*d,1.191,.187],[.227*d,1.091,.205],
            [.131*d,1.117,.203],[.156*d,1.156,.198]],.011,14);
          thread(h,light,[[.043*d,.546,.457],[.091*d,.863,.388],[.038*d,1.149,.267]],.009,8);
          for(let j=0;j<4;j++)stud(h,light,[.153*d,.658+.061*j,.418-.016*j],.016);
        }
        leaf(fan,gold,[0,1.079,.201],.192,.035,0,-.032);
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
      if(high){
        for(let j=0;j<16;j++)stud(h,light,[r*cos(j*pi/8),r*sin(j*pi/8),.054],.026);
        ring(h,brass,[0,0,r*.653+.024],r*.397,.009,undefined,19);
        ring(h,light,[0,0,r*.517+.024],r*.687,.008,undefined,23);
        for(let j=0;j<14;j++){
          const a=j*tau/14;
          rod(h,j%2?light:brass,[.412*r*sin(a),.412*r*cos(a),r*.659+.024],
            [.677*r*sin(a-.17),.677*r*cos(a-.17),r*.536+.024],.007,.009,5);
        }
      }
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
  const cavalry=F.device==='horse',winged=F.device==='swan';
  broadhead(tip,F,cavalry?.413:winged?.258:.321,1.629);
  if(cavalry||winged){
    const yoke=group(tip,[0,-.15,0]);
    rod(yoke,brass,[-.413,0,0],[.413,0,0],.091);
    for(const sign of sides){
      const wing=group(yoke);wing.scale.x=sign;
      if(winged){
        // Swept white vanes flank Drupada's narrow leaf point.
        for(let i=0;i<(high?5:3);i++){
          const f=i/(high?4:2),q=group(wing,[.146+.204*f,.273-.471*f,-.034*f],[0,0,-.35-.517*f]);
          leaf(q,gold,[0,0,0],.83-.347*f,.128,0,0,high);
          leaf(q,F.ivory,[0,.033,.031],.764-.332*f,.086,0,.007,high);
          if(high)leaf(q,F.ivory,[0,.033,-.033],.764-.332*f,.086,0,0);
        }
      }else{
        // Two stout, inward-curving barbs and a red boar-stop crossbar.
        F.horn(wing,brass,[[.109,0,0],[.418,-.009,0],[.634,.142,0],[.645,.497,0],[.484,.834,0]],
          [.084,.126,.098,.067,.004],high?22:7,high?9:5);
        if(mid)leaf(wing,F.accent,[.306,-.127,.086],.596,.115,-.334,-.058,true);
        if(high){
          F.thread(wing,light,[[.211,.001,.11],[.535,.051,.105],[.658,.35,.075],[.5,.811,.015]],.014);
          for(let i=0;i<5;i++)F.stud(wing,gold,[.118+i*.069,-.057,.114],.021);
        }
      }
    }
    if(high){
      for(let i=0;i<16;i++){
        const x=group(yoke,undefined,[0,i*pi/8,0]);
        F.horn(x,i%3?F.accent:gold,[[.049,-.286,0],[.136,-.453,0],[.118,-.716,0],[.201,-.869-.119*sin(i*13),.03]],
          [.026,.033,.019,.009],11,5);
      }
    }
  }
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
  blade.userData.rankBlade=true;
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
        if(high){
          const spine=F.range(55,(_,u)=>[.102+.011*sin(112*u),.319+1.693*u,.086-.033*(2*u-1)**2]);
          thread(h,brass,spine,.008,59);
          for(let i=0;i<8;i++){
            const y=.72+.142*i;
            panel(h,i%2?brass:gold,[[-.091,y-.038,.098],[-.032,y+.019,.112],[-.044,y+.064,.113],[-.119,y+.004,.098]],.009,.026);
          }
          for(let i=0;i<4;i++){
            const x=.258-.018*i,y=2.033+.058*i;
            rod(h,steel,[x,y,.032],[x-.117,y+.031,.071],.011,.006,6);
          }
        }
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
    if(high){
      leaf(guard,light,[0,.021,.093],.223,.045);
      for(const d of sides){
        thread(guard,brass,[[.084*d,-.113,.11],[.179*d,-.079,.092],[.29*d,.056,.056]],.016);
        stud(guard,light,[.202*d,.017,.096],.024);
      }
      if(shade){
        const t=group(guard,[.009,.017,.057]);
        const curve=F.range(16,(_,u)=>[.117-.341*u*u,.117+.793*u,.051+.061*sin(pi*u)]);
        thread(t,gold,curve,.014,18);
        for(let i=0;i<5;i++){
          const p=curve[2*i+3];
          const jewel=leaf(t,K?brass:gold,p,.156,.049,.301*i,.012);
          leaf(jewel,K?F.iron:F.ivory,[0,.019,.021],.123,.031);
        }
      }else{
        const point=cleaver?[.375,.268,.015]:[.346,.324,.037];
        F.horn(guard,gold,[[.169,-.032,.092],[.297,.004,.026],[.361,.152,.011],point],[.057,.059,.031,.004],12,7);
        F.horn(guard,brass,[[-.141,-.046,.056],[-.226,-.151,.025],[-.21,-.373,.01],[-.119,-.567,.008]],[.06,.037,.031,.019],12,7);
      }
    }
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
  const mountain=F.device==='tusk',twin=F.device==='wolf';
  if(mountain)
    shell(head,F.armor,[[-1.116,.329],[-.767,.589],[-.419,.925],[-.284,1.041],[.291,1.041],[.429,.921],[.751,.609],[1.105,.321]],10);
  else shell(head,K?iron:ivory,[[-1.118,.331],[-.891,.633],[-.581,.909],[-.246,1.042],
    [.147,1.058],[.478,.969],[.793,.759],[1.041,.468],[1.109,.342]],n(44,20,10));
  for(const s of sides){
    const h=group(head); h.scale.y=s;
    shell(h,gold,[[.929,.587],[.99,.601],[1.093,.454],[1.185,.462],[1.229,.42],[1.266,.261],[1.339,.22]],n(36,16,7));
    ring(h,energy,[0,1.131,0],.465,.032,[pi/2,0,0]);
    if(mountain){
      ring(h,brass,[0,.416,0],.962,.061,[pi/2,0,0],10);
      for(let i=0;i<10;i++){
        const x=group(h,undefined,[0,(i+.5)*pi/5,0]);
        const facet=[[-.281,.276,.989],[0,.154,1.053],[.281,.276,.989],[.106,.968,.553],[-.106,.968,.553]];
        F.panel(x,i%2?iron:F.accent,facet,.091,.093);
        if(mid)F.horn(x,ivory,[[0,.408,.972],[0,.642,.962],[0,.907,.842],[0,1.119,.661]],[.108,.104,.072,.003],high?14:7,high?7:5);
        if(high){
          thread(x,light,[facet[4],facet[0],facet[1],facet[2],facet[3]],.017);
          F.orb(x,brass,[0,.312,1.047],.093,.106,.062,10);
          F.orb(x,energy,[0,.312,1.103],.053,.073,.031,8);
        }
      }
    }else if(twin){
      shell(h,F.armor,[[.134,1.057],[.193,1.107],[.392,1.107],[.482,1],[.53,.967]],n(40,16,10));
      for(const y of [.191,.388])ring(h,gold,[0,y,0],1.104,.038,[pi/2,0,0]);
      if(mid)for(let i=0;i<n(22,11,7);i++){
        const x=group(h,undefined,[0,i*tau/n(22,11,7),0]);
        F.panel(x,iron,[[0,.173,1.11],[.103,.293,1.114],[0,.406,1.113],[-.103,.291,1.113]],.034,.021);
        stud(x,light,[0,.292,1.146],.047);
        if(high){
          F.leaf(x,F.armor,[0,.464,.986],.529,.083,0,-.369);
          thread(x,brass,[[.094,.431,1.034],[0,.542,1.014],[-.096,.431,1.032]],.019);
          stud(x,energy,[0,.489,1.041],.023);
        }
      }
    }else if(mid)for(let i=0;i<n(14,9,4);i++){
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
      if(!twin&&!mountain&&i%2===1)for(const s of sides){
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

export function bow(g,F,reach,sockets){
  const {hero,mid,high,gold,brass,light,iron,armor,energy,lens,leather,
    rod,panel,leaf,seal,thread,stud}=F;
  const h=group(g,[0,0,0],[0,-pi/2,0]);
  rod(h,leather,[0,-.76,0],[0,.76,0],.084);
  if(high){
    for(let i=0;i<9;i++)rod(h,brass,[0,-.485+i*.115,0],[0,-.459+i*.115,0],.088);
    const cord=F.range(126,(_,u)=>[.087*sin(61*u),-.477+.943*u,.087*cos(61*u)]);
    thread(h,leather,cord,.009,139);
    // Saddle for the arrow, one shaft radius below the line of aim.
    thread(g,brass,[[0,.116,0],[-.094,.214,0],[-.152,.254,0],[-.199,.253,0]],.023);
    rod(g,F.ivory,[-.151,.261,-.047],[-.151,.261,.057],.013,.014);
    // Pin the horn shelf to the riser just under the arrow line.
    const saddle=group(g,[0,0,-.013]);
    panel(saddle,brass,[[-.079,.08],[-.165,.191],[-.192,.252],[-.104,.227],[-.044,.194]],.022,.014);
    panel(saddle,iron,[[-.087,.122,.013],[-.145,.204,.018],[-.16,.238,.012],[-.08,.19,.018]],.009,.011);
    rod(saddle,light,[-.129,.206,-.031],[-.129,.206,.047],.014,.014,9);
    for(const y of [-.391,.368]){
      F.ring(g,F.ivory,[0,y,0],.097,.008,[pi/2,0,0],16);
      F.ring(g,light,[0,y+.022,0],.096,.009,[pi/2,0,0],16);
    }
  }
  const limbs=[];
  for(const s of sides){
    const hinge=group(h,[0,s*.516,0],undefined,true);
    const scale=(reach-.516)/(3.81-.516);
    const limb=group(hinge,[0,-s*scale*.516,0]);
    limb.scale.y=s*scale;
    limbs.push(hinge);
    sockets[s>0?'bowTop':'bowBottom']=group(limb,[-.835,3.81,0]);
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
        // A narrow luminous inlay held between raised bronze rails.
        thread(d,high?brass:lens,[[-.229,1.864,.103],[-.61,2.338,.15],[-.945,2.905,.16]],.049);
        if(high){
          thread(d,lens,[[-.243,1.887,.129],[-.61,2.338,.176],[-.942,2.905,.186]],.032);
          for(let i=0;i<4;i++){
            const u=i/3;
            const x=-.376-.459*u-.04*sin(pi*u),y=2.057+.666*u,z=.136+.022*u;
            thread(d,gold,[[x-.037,y-.031,z],[x-.031,y-.022,z+.061],
              [x+.031,y+.022,z+.071],[x+.058,y+.041,z-.006]],.009,7);
          }
        }
        thread(d,energy,[[-.251,1.9,.144],[-.61,2.338,.199],[-.939,2.905,.208]],.012);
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
      else if(high){
        const wing=group(d,[-.097,.812,.169],[0,0,-.013]);
        for(let j=0;j<3;j++){
          const pin=leaf(wing,j===1?F.blue:F.ivory,[.086,.164+.087*j,-.019*j],
            .774-j*.073,.099,.016-.114*j,-.026,true);
          leaf(pin,gold,[0,.024,.045],.441,.031,.007,.021);
        }
        const scroll=F.range(46,(_,u)=>[-.827-.111*u+.104*cos(tau*u)*u,
          3.285-.392*u+.133*sin(tau*u)*u,.174-.034*u]);
        thread(d,brass,scroll,.012,46);
        thread(d,light,[[-.823,3.471,.121],[-.94,3.289,.139],[-1.052,3.112,.134]],.013);
      }
    }
    if(high)rod(limb,light,[-.822,3.684,0],[-.816,3.84,0],.109,.039);
  }
  const tip=[0,reach,-.835];
  return angle=>{
    // The tips on opposite limbs travel the same arc in the draw plane.
    // Return their folded coordinates so the two string anchors follow.
    limbs[0].rotation.z=-angle;
    limbs[1].rotation.z=angle;
    tip[1]=.516+(reach-.516)*cos(angle)-.835*sin(angle);
    tip[2]=-.835*cos(angle)-(reach-.516)*sin(angle);
    return tip;
  };
}

export function arrow(g,F){
  const {hero,mid,high,energy,gold,steel,rod}=F;
  const a=group(g,[0,0,0],[pi/2,0,0]);
  a.scale.y=1.226;
  const cane=high?F.mat(F.solar?0x8e3913:0x9f6029,.084,.405):null;
  rod(a,cane??(hero?gold:steel),[0,0,0],[0,3.319,0],.029);
  if(mid)rod(a,energy,[-.021,.441,0],[-.021,3.325,0],high?.011:.014);
  if(high){
    // Lash the fletching at both ends and reinforce the socket. Fine
    // brass lines run in the grain, framing the inlaid strip.
    for(const z of [.067,.533,2.798]){
      const binding=F.range(34,(_,u)=>[.031*sin(24*u),z+.057*u,.031*cos(24*u)]);
      F.thread(a,z<.5?F.brass:F.ivory,binding,.005,35);
    }
    for(const s of sides)rod(a,gold,[-.026,.585,s*.013],[-.026,2.798,s*.013],.004,.005,5);
    for(const y of [.615,.637,.685,2.681,2.744]){
      rod(a,y<.625||y>2.73?F.accent:F.light,[0,y,0],[0,y+.014,0],.034,.034,9);
    }
  }
  broadhead(group(a,[0,3.184,0],[0,.34,0]),F,.139,.464);
  if(mid){
    // The split nock straddles the string. The broad trailing edges of
    // the feathers are square-cut and swept gently around the shaft.
    for(const s of sides){
      rod(a,F.ivory,[.021*s,-.045,0],[.019*s,.078,0],.013,.019,7);
      if(high)F.orb(a,F.light,[.021*s,-.045,0],.014);
    }
    const feather=hero?F.mat(F.solar?0xb53517:F.K?0x77312a:0xe6dec5,.027,.71):F.ivory;
    for(let i=0;i<3;i++){
      const vane=group(a,undefined,[0,.289+i*tau/3,0]);
      const at=(u,v)=>{
        const turn=.189*u,fray=.007*sin(71*u)*v;
        const r=.017+v*(.089*(1-u**2)+.012+fray);
        return [r*cos(turn),.103+.319*u-v*.048*(1-u),r*sin(turn)];
      };
      F.strip(vane,feather,F.range(high?35:6,(_,u)=>[at(u,0),at(u,.5),at(u,1)]));
      if(high){
        F.thread(vane,F.accent,[at(.17,0),at(.149,.6),at(.122,1)],.009,4);
        F.thread(vane,F.brass,[at(.242,0),at(.223,.6),at(.186,1)],.005,4);
        for(let j=0;j<10;j++){
          const f=.143+j*.087;
          rod(vane,j%2?gold:F.light,at(f,0),at(f-.119,.98),.003,.002,4);
        }
      }
    }
  }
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
  const feather=F.mat(solar?0xbf3316:elder?0xe5ddbf:K?0x852228:0x3075a8,.021,.686);
  for(let i=0;i<n(13,8,5);i++){
    const a=group(h,undefined,[0,i*2.4,0]), r=i%4?.249:.103, y=1.771+.238*sin(i*14)+i*.024;
    const shaft=group(a,[r,.952,0],[.05*sin(11*i),0,-r*(.426+.156*cos(i))]);
    rod(shaft,brass,[0,0,0],[0,y-.976,0],.029);
    const nock=group(shaft,[0,y-.976,0]);
    if(!high){
      rod(nock,i%3?feather:ivory,[0,-.39,0],[0,-.034,0],.05,.043);
      continue;
    }
    for(const s of sides)rod(nock,ivory,[.02*s,-.047,0],[.021*s,.035,0],.021,.012,6);
    rod(nock,i%5===0?energy:light,[0,-.493,0],[0,-.451,0],.033);
    for(let j=0;j<3;j++){
      const vane=group(nock,undefined,[0,j*tau/3,0]);
      const point=(u,v)=>[.016+v*(.013+.077*(1-u*u)+.004*sin(65*u)),.059*v*(1-u)-.116-.322*u,.019*u*v];
      F.strip(vane,j===0?ivory:feather,F.range(21,(_,u)=>[point(u,0),point(u,.46),point(u,1)]));
      for(let k=1;k<7;k++){
        const u=k/7;
        rod(vane,k===2?gold:F.leather,point(u,0),point(u-.098,.987),k===2?.008:.002,.002,4);
      }
    }
  }
}

export function crossbow(g,F){
  const {mid,steel,brass,gold,iron,dark,leather,energy,rod,panel,thread,seal}=F;
  const h=group(g,[0,.204,.511]);
  const support=group(g,[.203,-.061,.931],[-.294,0,.21]);
  rod(support,leather,[0,-.31,0],[0,.308,0],.074);
  rod(support,brass,[0,.269,0],[-.136,.269,0],.093);
  if(mid)for(const y of [-.281,.235])rod(support,gold,[0,y,0],[0,y+.041,0],.086);
  rod(h,leather,[0,-.541,-.565],[0,.043,-.451],.11);
  const bolts=[];
  rod(h,iron,[0,-.202,-1.231],[0,.034,.704],.203,.127);
  if(F.high){
    const stock=group(h,[0,-.136,-.937],[pi/2-.104,0,0]);
    F.shell(stock,leather,[[-.391,.219,.173],[-.327,.236,.195],[-.06,.207,.176],[.153,.164,.181],[.751,.123,.132]],14);
    for(const y of [-.31,-.202,.116,.553]){
      const r=y<0?.223:y<.2?.193:.161;
      F.ring(stock,brass,[0,y,0],r,.02,[pi/2,0,0],19);
    }
    for(const side of sides){
      const cheek=group(h,[side*.159,-.04,-.199],[0,side*pi/2,0]);
      panel(cheek,brass,[[-.303,.163],[.294,.089],[.349,-.051],[.157,-.161],[-.289,-.144]],.042,.084);
      seal(cheek,[.098,-.029,.039],.098);
      for(let j=0;j<4;j++)rod(cheek,gold,[-.05-.061*j,-.085,.041],[-.114-.061*j,.096,.043],.016,.009);
      F.horn(h,brass,[[.039*side,-.149,-.376],[.069*side,-.453,-.292],[.084*side,-.388,-.131],[.06*side,-.137,-.119]],[.017,.021,.023,.031],15,6);
      F.horn(h,steel,[[.021*side,-.131,-.316],[.026*side,-.237,-.263],[.024*side,-.344,-.319]],[.032,.029,.018],8,6);
    }
  }
  for(const s of sides){
    const rail=group(h,[0,.212*s,0]);
    rod(rail,steel,[0,0,-.391],[0,0,1.51],.082);
    rod(rail,brass,[0,0,.751],[0,0,1.147],.097);
    rod(rail,energy,[0,0,.196],[0,0,1.59],.043);
    if(F.high){
      const muzzle=group(rail,[0,0,1.359],[pi/2,0,0]);
      F.shell(muzzle,iron,[[-.234,.104],[-.159,.116],[-.11,.107],[.082,.098],[.094,.116],[.117,.087]],14);
      for(const y of [-.148,-.116,.054,.089])F.ring(muzzle,y<0?brass:gold,[0,y,0],.108,.01,[pi/2,0,0],14);
      for(let j=0;j<9;j++){
        const tooth=group(muzzle,[0,0,0],[0,j*tau/9,0]);
        panel(tooth,j%3?brass:F.light,[[0,-.111,.107],[-.023,.019,.099],[0,.046,.106],[.023,.018,.101]],.008,.015);
      }
    }
    const bolt=group(rail,[0,0,1.476],undefined,true);
    bolts.push(bolt);
    broadhead(group(bolt,undefined,[pi/2,0,0]),F,.117,.423);
    for(const x of sides){
      const limb=group(rail,[0,0,.985],[-pi/2,0,0]); limb.scale.x=x;
      panel(limb,iron,[[0,0],[.432,.029],[1.105,.481],[1.316,1.079],[1.148,1.119],[.86,.591],[0,.247]],.063,.107);
      rod(limb,gold,[0,0,0],[.331,.073,0],.134);
      rod(limb,brass,[1.223,1.114,-.107],[1.223,1.114,.114],.123);
      thread(limb,dark,[[0,1.383,0],[1.281,1.111,0]],.016);
      if(mid){
        thread(limb,gold,[[.41,.119,.068],[.99,.533,.096],[1.182,.966,.041]],.03);
        seal(limb,[1.217,1.094,.098],.094);
        if(F.high){
          panel(limb,F.accent,[[.379,.063,.082],[1.077,.507,.079],[1.244,.978,.072],[.962,.559,.088]],.042);
          thread(limb,brass,[[.327,.239,.071],[.908,.624,.076],[1.144,1.043,.072]],.015);
          thread(limb,F.light,[[.353,.033,.073],[1.079,.477,.068],[1.285,.948,.068]],.009);
          for(const v of sides)F.ring(limb,brass,[1.223,1.114,v*.086],.126,.017,undefined,19);
          const pin=group(limb,[1.226,1.109,.149]);
          F.ring(pin,iron,[0,0,0],.111,.017,undefined,19);
          rod(pin,F.brass,[0,0,.008],[0,0,.045],.073,.048,8);
          F.rosette(pin,[0,0,.045],.046);
          for(let j=0;j<6;j++)F.stud(pin,F.light,[.11*cos(j*pi/3),.11*sin(j*pi/3),.019],.019);
          const cord=F.range(55,(_,u)=>[1.203*u,1.383-.256*u+.014*cos(64*u),.016*sin(64*u)]);
          thread(limb,leather,cord,.007,54);
          for(let i=0;i<9;i++)F.stud(limb,gold,[.406+.069*i,.114+.047*i,.11],.018);
        }
      }
    }
  }
  return (left,attack)=>{
    left.position.copy(support.position).applyQuaternion(g.quaternion).add(g.position);
    left.quaternion.multiplyQuaternions(g.quaternion,support.quaternion);
    for(const bolt of bolts){
      bolt.position.z=1.476+.399*attack**4;
      bolt.scale.setScalar(Math.max(.001,1-attack**3));
    }
  };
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
  const {high,light,brass,blue,ivory,gold,lens,thread,leaf,panel,orb,horn}=F;
  const nock=group(d,[-.835,3.597,.088]);
  if(F.device==='beads'){
    // Drona's bow has a sandalwood belly and a file of dark seed beads.
    panel(d,F.accent,[[-.152,.769,.171],[.19,.813,.191],[.338,1.329,.176],[.069,1.938,.187],[-.173,1.737,.164]],.036);
    horn(d,gold,[[.031,.699,.15],[.322,1.06,.177],[.317,1.413,.189],[-.04,2.011,.162]],[.071,.142,.096,.014],16,8);
    const strand=F.range(high?13:7,(_,u)=>[.002+.242*sin(u*pi)-.056*u,.839+u*1.137,.263+.051*sin(pi*u)]);
    thread(d,brass,strand,.027,strand.length);
    for(const [i,p] of strand.entries()){
      const bead=orb(d,i%4?F.leather:gold,p,.054,.064,.059,high?9:5);
      if(high&&i%4){
        bead.rotation.z=-.697+.088*i;
        F.ring(d,brass,p,.054,.008,[pi*.5,0,bead.rotation.z],9);
      }
    }
    horn(nock,F.accent,[[-.119,-.349,.053],[.141,-.14,.119],[.228,.172,.117],[.159,.491,.027]],[.057,.164,.073,.002],12,7);
    if(high){
      thread(nock,gold,[[.061,-.342,.107],[.266,-.113,.161],[.266,.148,.140],[.166,.472,.049]],.027);
      F.seal(d,[-.681,2.818,.148],.137);
    }
  }else if(F.device==='arrow'){
    // The bundled reed limbs are joined with three bindings and backed
    // by a spear-point of silver. The silhouette ends in a short hook.
    for(let j=0;j<3;j++){
      const p=F.range(12,(_,u)=>[.061+.197*sin(pi*u)-.316*u+j*.078,.759+u*1.458,.188-.028*j]);
      thread(d,j===1?gold:F.armor,p,.042,11);
      if(high)for(const a of [2,5,8])F.ring(d,brass,p[a],.048,.015,[pi*.5,0,.098*a-.223],10);
    }
    for(const y of [1.229,1.55,1.871]){
      const h=group(d,[.172-.361*(y-1.136),y,.231],[0,0,.419]);
      panel(h,F.accent,[[-.129,-.129],[0,.004],[.112,-.122],[0,.206]],.036);
      if(high)thread(h,light,[[-.118,-.126,.019],[0,.025,.028],[.119,-.126,.019]],.01);
    }
    horn(nock,F.armor,[[-.036,-.376,.001],[.23,-.112,.078],[.367,.051,.026],[.369,.366,.011]],[.093,.086,.067,.006],13,7);
    leaf(d,F.armor,[-.195,1.957,.176],.947,.112,.722,-.049,true);
  }else if(F.device==='cobra'){
    for(const side of sides){
      const a=group(nock,[-.113,-.367,.036],[0,0,-.204*side]);
      horn(a,side===1?F.armor:ivory,[[0,0,0],[.089,.217,.096],[.153,.538,.087],[.101,.829,.031],[-.034,1.034,-.064]],[.129,.118,.088,.052,.002],17,7);
      if(high)for(let j=1;j<6;j++)F.ring(a,j%2?gold:F.accent,[.028+j*.023,.087*j,.018*j],.128-j*.005,.013,[pi/2,0,-.064],11);
    }
    for(let i=0;i<(high?11:5);i++){
      const f=i/(high?10:4),y=.934+f*1.116,x=.114+.181*sin(f*pi)-.349*f;
      const q=group(d,[x,y,.166],[0,0,.981*f-.248]);
      panel(q,i%2?F.accent:F.armor,[[-.162,-.094],[0,-.131],[.161,-.091],[.175,.167],[0,.128],[-.178,.175]],.062);
      if(high)thread(q,gold,[[-.16,.133,.014],[0,.079,.061],[.166,.139,.018]],.011);
    }
    orb(d,lens,[.12,1.354,.278],.05,.101,.041,9);
  }else if(F.device==='spokes'){
    F.seal(d,[.166,1.496,.163],.139,'wheel');
    leaf(d,F.armor,[.112,1.819,.197],.911,.107,.793,-.103,true);
    horn(nock,gold,[[0,-.297,0],[.101,-.002,.073],[.056,.202,.073],[-.184,.311,.061]],[.121,.114,.069,.003],12,7);
    if(high){
      F.ring(d,brass,[.166,1.496,.161],.36,.022);
      F.seal(d,[-.693,2.819,.172],.096,'wheel');
      for(let i=0;i<11;i++){
        const a=i*tau/11;
        leaf(d,gold,[.166-.355*sin(a),1.496+.355*cos(a),.16],.199,.048,a+.803,-.031);
      }
    }
  }else if(F.device==='tiger'){
    for(let j=0;j<4;j++){
      const x=.107-.054*j,y=.939+.28*j,z=.137-.011*j;
      horn(d,ivory,[[x,y,z],[x+.292,y+.057,z+.016],[x+.388,y+.183,z],[x+.435,y+.408,z-.012]],[.118,.102,.061,.003],12,7);
      if(high)leaf(d,F.accent,[x-.137,y-.072,z+.073],.513,.086,-.976,.025,true);
    }
    horn(nock,brass,[[0,-.297,0],[.228,-.002,.073],[.26,.295,.073],[.051,.563,.061]],[.121,.114,.069,.003],12,7);
    if(high)F.seal(d,[-.601,2.779,.194],.116);
  }else if(F.device==='plume'){
    for(let i=0;i<(high?6:3);i++){
      const q=i/(high?5:2),p=group(d,[.147-.31*q,1.015+.979*q,.185-.097*q],[0,0,-1.138+.965*q]);
      leaf(p,gold,[0,0,0],.757,.12,0,.047);
      leaf(p,F.armor,[0,.019,.016],.684,.097,0,.062);
      orb(p,F.accent,[0,.494,.083],.077,.129,.036,high?10:5);
      if(high){
        orb(p,lens,[0,.482,.124],.046,.091,.017,8);
        thread(p,light,[[0,.023,.059],[0,.206,.079],[0,.388,.083]],.01);
      }
    }
    horn(nock,gold,[[0,-.368,.021],[.249,-.048,.083],[.304,.202,.062],[.172,.512,.026]],[.139,.078,.048,.003],13,7);
    leaf(nock,F.accent,[.072,-.263,.079],.746,.104,-.103,-.052,true);
  }else if(F.solar){
    for(let i=0;i<(high?5:3);i++){
      const q=i/(high?4:2);
      leaf(d,i%2?brass:gold,[.16-.233*q,.911+.976*q,.072],.761-.213*q,.118,-.453-.387*q,.018);
      if(high){
        const flame=leaf(d,lens,[.209-.234*q,1.051+.946*q,.131],.519-.201*q,.043,-.419-.388*q,.034);
        const L=.519-.201*q;
        thread(flame,light,[[0,0,.011],[0,L*.48,.035],[0,L,.037]],.007,6);
      }
    }
    horn(nock,gold,[[-.139,-.175,0],[.052,-.03,0],[.152,.341,.014],[.019,.664,0]],[.116,.096,.063,.001],12,7);
    horn(nock,lens,[[.056,-.043,.044],[.109,.253,.071],[.029,.603,.012]],[.05,.043,.002],9,5);
    if(high){
      const sun=group(d,[-.284,2.058,.152]);
      F.seal(sun,[0,0,.04],.119,'sun');
      F.ring(d,light,[.002,.717,.196],.221,.011);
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
        const bezel=group(plume,[.012,length*.59,.065]);
        bezel.scale.y=1.689;
        orb(bezel,brass,[0,0,0],.041,.044,.024,8);
        F.rosette(bezel,[0,0,.019],.033);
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
