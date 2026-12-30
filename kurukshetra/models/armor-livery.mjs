// The infantry wear silk around the clasp, through the collar and over
// the breastplate. Static folds share the same dyed weave as the banners.
import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {livery} from './armor-cloth-weave.mjs';

function silk(g,F,at,rows,cols){
  const mesh=F.strip(g,F.cloak,F.range(rows+1,(_,u)=>F.range(cols+1,(_,v)=>at(u,v))));
  livery(mesh,cols,rows,F.K);
}

export function hood(g,F,at){
  const {K,range,strip,thread,brass,hem}=F;
  const arc=48,depth=22;
  // The two lengths of embroidery follow the face opening. Return the
  // heavy outer fabric over a separate dark, close-fitting lining.
  silk(g,F,(u,v)=>at(v,u),arc,depth);
  const lining=F.mat(K?0x390e15:0x101736,.034,.916);
  strip(g,lining,range(arc+1,(_,v)=>range(depth+1,(_,u)=>{
    const [x,y,z]=at(.019+.981*u,v);
    return [x*.96,.409+(y-.409)*.959,z-.016*(1-u)];
  })));
  for(const k of [0,1]){
    const hemline=range(arc+1,(_,v)=>at(k*.117,v));
    thread(g,k?hem:brass,hemline,k?.009:.016,arc);
  }
  const fold=(u,v)=>{
    const x=2*u-1,q=sin(pi*v);
    return [.631*x,.209*x*x-.057-.237*v+.024*cos(14*x)*q,
      .405-.43*x*x+.086*q+.036*cos(17*x+4*v)*v];
  };
  silk(g,F,fold,31,11);
  thread(g,brass,range(33,(_,u)=>fold(u,0)),.015,32);
  F.seal(g,[0,-.171,.491],.058);
}

function mantle(g,F){
  const {id,shade}=F;
  // A bias cut gathers into deep ridges at the shoulder. The wider and
  // deeper the cut, the farther the cloth sweeps out around the gorget.
  const depth=shade?.411:F.archer?.203:.291;
  const slope=id==='P03'?-.215:F.K?.149:.051;
  const at=(u,v)=>{
    const a=(u-.5)*tau;
    const front=Math.max(0,cos(a)),ridge=sin(v*19+1.92*u+sin(a));
    const tuck=sin(v*pi)*(.047*ridge+.019*sin(v*35-7*u));
    const width=.477+(.464+tuck)*v;
    const y=2.741-.28*v+(.104-.226*v)*slope*sin(a)+tuck;
    return [width*sin(a),y-front*(.118+depth*v+slope*sin(a))-.15*v*Math.abs(sin(a)),
      (.571+.386*v+.102*sin(v*pi)+tuck)*cos(a)-.006];
  };
  silk(g,F,at,53,22);
  for(const v of [0,1])F.thread(g,v?F.gold:F.hem,F.range(55,(_,u)=>at(u,v)),.014,54);
  if(id==='P03'||id==='K03'){
    const h=group(g,at(id==='P03'?.659:.346,.868),[-.09,id==='P03'?.97:-.937,.033]);
    F.seal(h,[0,0,.029],.118);
  }
}

function stole(g,F,s){
  const at=(u,v)=>{
    const x=v-.5,over=sin(Math.min(1,u*4.36)*pi*.5);
    const pleat=.059*sin(v*13+.83*sin(u*8))+.021*sin(33*v-5*u);
    return [s*(.623+x*(.344+.149*u)+.098*sin(4*u)),
      2.731-2.429*u+.142*x+.08*sin(7*u)*x,
      -.178+.811*over+pleat+.119*sin(u*pi)-x*.293*over];
  };
  silk(g,F,at,31,18);
  for(const v of [0,1])F.thread(g,F.hem,F.range(32,(_,u)=>at(u,v)),.012,31);
  const clasp=group(g,at(.229,.5),[-.32,.52*s,-.22*s]);
  F.seal(clasp,[0,0,.045],.131);
  for(let i=0;i<=12;i++){
    const [x,y,z]=at(1,i/12);
    F.rod(g,i%2?F.hem:F.brass,[x,y,z],[x+s*.032,y-.106+.033*cos(i*2),z+.023],.009,.004,5);
  }
}

export function sash(g,F){
  if(F.archer||F.shade||F.id==='K05')mantle(g,F);
  if(F.id==='P05'||F.id==='K05'){
    stole(g,F,1);
    if(F.K)stole(g,F,-1);
  }
  if(F.type===2){
    // Both loops flare away from the same clasp on the drawing side.
    const side=F.K?1:-1;
    const h=group(g,[side*.742,.148,.392],[0,side*.791,-.093*side]);
    for(const s of sides){
      const at=(u,v)=>{
        const a=(u-.5)*pi;
        return [s*(.136+.246*sin(a)),.366*(v-.5)+.101*sin(a),.036+.122*cos(a)+.046*sin(12*v+u)];
      };
      silk(h,F,at,12,11);
    }
    F.seal(h,[0,.023,.218],.129);
  }
}

export function lames(g,F,s){
  const {armor,brass,gold,light,iron,accent,archer,shade,K,panel,thread,leaf,stud}=F;
  const h=group(g,[0,.166,0]);
  h.scale.x=s;
  const flare=shade?-.074:archer?.026:.112;
  for(let j=0;j<3;j++){
    const r=group(h,[.214+j*.039,-j*.17,.354-j*.032],[-.327+.069*j,.23,-.022]);
    const outline=[[-.101,.186,.183],[.279,.25,.058],[.641+flare,.062,-.281],
      [.809+flare,-.28,-.432],[.643+flare,-.16,-.16],[.346,-.139,.088],[.031,-.18,.261]];
    const plate=F.type===2?armor:j===1?accent:K?iron:armor;
    panel(r,plate,outline,.046,.053);
    thread(r,brass,outline.slice(2),.017,14);
    thread(r,gold,[[.721+flare,-.177,-.324],[.539,-.089,-.017],[.29,-.08,.143],[.04,-.136,.27]],.01,14);
    for(let i=0;i<5;i++){
      const u=i/4;
      stud(r,light,[.087+.443*u,-.139+.029*u,.256-.254*u],.018);
    }
    if(j<2)continue;
    leaf(r,gold,[.114,-.101,.239],.369,.049,-1.313,-.114);
  }
}

// Regiments carry a distinct device on the front of the cuirass. The
// wheel, horn, barb and conch sit just above the embossed central plate.
export function badge(g,F){
  const {id,K,gold,brass,light,iron,ivory,accent,lens,range,thread,leaf,
    ring,panel,rod,stud,orb,lotus}=F;
  const h=group(g,[0,1.864,.794]);
  if(!F.high){
    // Preserve the wheel and the ram in the crowd. These replace the
    // five raised petals used by the archer on the same base plate.
    if(K){
      for(const s of sides){
        F.horn(h,gold,[[.037*s,.091,.056],[.221*s,.216,.034],[.359*s,.109,.012],[.207*s,-.11,.049]],
          [.086,.074,.047,.007],F.mid?6:3,3);
      }
      leaf(h,gold,[0,-.33,.051],.45,.117);
    }else{
      ring(h,gold,[0,.049,.041],.286,F.mid?.044:.065,undefined,F.mid?11:6);
      for(let i=0;i<3;i++){
        const a=i*pi/3,x=.284*cos(a),y=.284*sin(a);
        rod(h,gold,[-x,.049-y,.046],[x,.049+y,.046],.032,.032,3);
      }
    }
    return;
  }
  if(id==='P02'){
    ring(h,brass,[0,.049,.041],.306,.026);
    ring(h,gold,[0,.049,.043],.282,.013);
    for(let i=0;i<12;i++){
      const blade=group(h,[0,.049,.044],[0,0,i*tau/12]);
      leaf(blade,i%2?gold:brass,[0,.032,0],.251,.044,.097);
      leaf(blade,accent,[0,.316,-.019],.088,.017,.127,-.024);
    }
    F.seal(h,[0,.049,.075],.111);
  }else if(id==='K02'){
    // A split nose guard with chased ram horns.
    for(const s of sides){
      const p=group(h);p.scale.x=s;
      const curve=range(33,(_,u)=>{
        const a=(1.18-u*1.31)*pi,r=.197-.136*u;
        return [.268+r*cos(a),.049+r*sin(a)+.156*(1-u),.018+.101*sin(u*pi)];
      });
      F.horn(p,gold,curve,[.074,.059,.04,.009],27,7);
      for(let j=2;j<26;j+=3)rod(p,brass,curve[j],curve[j+1],.079-.002*j,undefined,7);
      panel(p,brass,[[0,-.397,.032],[.119,-.109,.072],[.219,.067,.081],[.091,.147,.054],[0,.053,.169]],.034);
      panel(p,F.armor,[[0,-.318,.078],[.18,.062,.123],[.096,.102,.114],[0,.042,.188]],.024);
      thread(p,light,[[0,-.306,.081],[.074,-.08,.132],[.172,.056,.127]],.012);
      leaf(p,F.energy,[.044,-.072,.166],.102,.017,-.946);
    }
  }else if(id==='K03'){
    for(const s of sides){
      const p=group(h);p.scale.x=s;
      for(let j=0;j<3;j++){
        const a=.123-j*.129;
        panel(p,j===0?gold:brass,[[0,a-.109,.058],[.327-j*.057,a+.081,.021],[.304-j*.053,a+.177,.017],[0,a,.074]],.029);
      }
      rod(p,F.armor,[.088,-.22,.091],[.088,.162,.091],.028);
    }
    leaf(h,F.lens,[0,-.301,.123],.48,.059);
    leaf(h,gold,[0,-.351,.179],.199,.021);
  }else if(id==='P05'){
    const shell=group(h,[0,.089,.019],[0,0,.525]);
    orb(shell,ivory,[0,0,0],.274,.248,.089,19);
    F.horn(shell,ivory,[[.071,-.099,0],[.086,-.24,0],[0,-.419,.013],[-.101,-.463,.021]],
      [.165,.11,.072,.03],15,10);
    thread(shell,gold,range(42,(_,u)=>[.277*u*cos(13*u),.249*u*sin(13*u),.098-.058*u*u]),.017,42);
    F.rosette(shell,[0,0,.108],.079);
    for(let i=0;i<4;i++){
      const x=.071-i*i*.012,y=-.248-.042*i;
      thread(shell,brass,[[x-.109,y-.037,.011],[x,y,.119-.011*i],[x+.099,y+.035,.008]],.009,7);
    }
  }else if(id==='K05'){
    for(let i=0;i<7;i++){
      const a=i*tau/7;
      leaf(h,i%2?gold:brass,[.117*sin(a),.117*cos(a),.048],.271,.069,-a-.32,-.039,true);
    }
    F.seal(h,[0,0,.111],.189);
    for(let j=0;j<4;j++){
      const y=-.289-j*.081;
      orb(h,j%2?gold:lens,[.016*sin(j*2),y,.055],.032,.034,.021,7);
    }
  }else if(id==='K08'){
    for(const s of sides){
      F.horn(h,brass,[[0,.064,.029],[s*.24,.131,.016],[s*.121,-.041,.046],[0,-.167,.061],[s*.033,-.279,.011]],
        [.094,.079,.053,.031,.003],23,8);
      stud(h,lens,[s*.092,.011,.087],.031);
      F.horn(h,ivory,[[s*.069,-.047,.093],[s*.104,-.131,.091],[s*.061,-.232,.081]],
        [.026,.019,.002],8,6);
    }
  }else{
    const p=group(h,[0,-.256,.018]);
    const wire=id==='P08'?ivory:gold;
    lotus(p,[0,0,0],.48,wire,9);
    F.rosette(p,[0,.076,.084],.063);
  }
  for(const s of sides){
    const rim=[[.053*s,-.532,-.078],[.253*s,-.297,-.014],[.437*s,-.111,-.021],[.531*s,.257,-.077]];
    thread(h,K?brass:gold,rim,.011,17);
    thread(h,K?iron:brass,rim.map(([x,y,z])=>[x-s*.031,y+.015,z+.017]),.009,16);
    for(let i=0;i<6;i++)stud(h,light,[s*(.112+.059*i),-.419+.062*i,-.026+.006*i],.015);
  }
}

// The tassets hang from the waistband but travel on the thigh. Keeping
// them in leg space stops the knee crossing the plates during a stride.
export function legPlates(thigh,shin,foot,side,F){
  const {mid,high,shade,K,archer,accent,armor,iron,brass,light,gold,leather,
    panel,thread,stud,leaf,rod,shell,range}=F;
  const h=group(thigh,undefined,[0,side*1.201,0]);
  for(let i=0;i<(mid?3:1);i++){
    const p=group(h,[0,-.263-i*.361,-.059*i],[0,0,-.081*side]);
    const color=i===1&&(!K||archer)?accent:armor;
    panel(p,color,[[0,-.681,.591],[.428,-.397,.386],[.394,-.011,.353],
      [0,.092,.515],[-.385,-.006,.369],[-.469,-.381,.352]],.115,.081);
    if(!mid)continue;
    thread(p,i===1?brass:gold,[[-.463,-.379,.368],[-.247,-.524,.539],[0,-.678,.594],
      [.263,-.508,.538],[.429,-.394,.395]],.018,high?16:2);
    if(high){
      leaf(p,i===1?light:gold,[0,-.592,.624],.343,.056,0,.008);
      for(const sign of sides){
        thread(p,brass,[[.063*sign,-.569,.621],[.305*sign,-.406,.533],[.372*sign,-.289,.467]],.011,7);
        for(let j=0;j<4;j++)stud(p,gold,[sign*(.087+j*.079),-.509+.053*j,.636-.03*j-.004*j*j],.014);
      }
    }
  }
  if(!high)return;
  // Overlapping bands at the calf and two sliding plates over the
  // instep. The deepest points clear both the heel and the rolling toe.
  for(const s of sides){
    const p=group(shin);p.scale.x=s;
    thread(p,brass,[[.021,-1.647,.311],[.177,-1.326,.279],[.233,-.781,.331]],.011,9);
    thread(p,gold,[[0,-.503,.447],[.171,-.364,.46],[.293,-.176,.384],[.261,.097,.372]],.013,12);
    for(let i=0;i<5;i++)stud(p,gold,[.112+.037*i,-.442+.073*i,.462-.015*i],.014);
    const outside=group(p,undefined,[0,1.68,.071]);
    thread(outside,leather,[[0,-1.536,.271],[.083,-1.001,.327],[.083,-.612,.397]],.045);
    for(let i=0;i<5;i++){
      const y=-1.427+.159*i,z=.273+i*.031;
      rod(outside,gold,[-.044,y,z],[.191,y+.056,z],.015,.015,6);
      stud(outside,light,[.133,y+.042,z+.011],.027);
    }
  }
  leaf(shin,shade?iron:accent,[0,-1.433,.371],.553,.068,0,.153);
  leaf(shin,gold,[0,-1.376,.389],.459,.031,0,.133);
  for(const [y,x,z] of [[-1.496,.281,.295],[-1.354,.296,.317],[-.786,.376,.391]]){
    shell(shin,brass,[[y,x,z,-.029],[y+.028,x+.006,z+.005,-.026]],16);
  }
  for(let i=0;i<2;i++){
    const p=group(foot,[0,.056*i,-.152*i]);
    panel(p,i?accent:armor,[[-.282,-.094,.616],[0,-.041,.763],[.279,-.092,.612],
      [.28,.091,.47],[0,.176,.453],[-.292,.092,.476]],.032,.061);
    thread(p,brass,[[-.281,-.081,.611],[0,-.032,.764],[.28,-.087,.617]],.016,13);
    thread(p,gold,range(15,(_,u)=>[.511*(u-.5),.124-.301*(u-.5)**2,.539-.265*(u-.5)**2]),.012,14);
    for(const sign of sides)stud(p,light,[.206*sign,.083,.536],.019);
  }
  shell(foot,leather,[[.062,.327,.261,-.096],[.131,.316,.249,-.072],[.18,.284,.245,-.069]],17);
  shell(foot,brass,[[.091,.331,.267,-.089],[.126,.326,.26,-.073]],17);
}
