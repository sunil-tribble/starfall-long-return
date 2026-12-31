import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {archerThigh,archerShin,archerKnee} from './armor-leg.mjs';

// Number of sliding plates, sweep of the lower lip and number of leaves in
// each chased spray. A family's device repeats at arm, knee and ankle.
const patterns={
  lotus:[3,.096,3], sun:[4,.083,5], spokes:[3,.062,5], tusk:[2,.133,1],
  wing:[4,.074,3], star:[3,.118,5], tiger:[3,.114,1], fire:[4,.107,3],
  plume:[4,.104,1], swan:[3,.065,3], beads:[2,.078,5], wolf:[3,.136,3],
  horse:[3,.082,1], dice:[2,.059,1], bull:[2,.12,3], arrow:[4,.134,1],
  scorpion:[3,.092,5], cobra:[4,.128,3],
};
const cut=F=>patterns[F.device]??(F.heavy?[2,.128,3]:F.archer?[3,.083,1]:F.shade?[4,.077,1]:[2,.09,3]);
const bell=x=>Math.exp(-x*x);
const tip=a=>Math.max(0,cos(a))**4;

// Surface packing reads one burnish value per longitudinal row. The
// rolled lip catches wear while the seam under the next plate stays dark.
export function plateSurface(g,F,metal,rows){
  const piece=F.strip(g,metal,rows);
  if(!F.high)return;
  piece.userData.band=rows[0].length;
  piece.userData.rims=rows.map((_,i)=>{
    const edge=Math.min(i,rows.length-1-i);
    return edge===0?34:edge===1?189:edge===2?147:118;
  });
}

// All offsets are radial, in head lengths. The inlays and the border use
// the same surface evaluator as the metal below them, including its camber.
function spray(g,F,at,width,count){
  for(let i=-(count>>1);i<=(count>>1);i++){
    const spine=.93*i*width;
    const leaf=(u,t)=>{
      const w=.035+.925*sin(pi*t)**.84;
      const x=spine*(.24+.76*t)+u*width*w*.48;
      return at(x,t*(1-.14*Math.abs(i)),.012+.023*w*(1-Math.abs(u)));
    };
    const rows=F.range(10,(_,t)=>[-1,-.66,0,.66,1].map(u=>leaf(u,t)));
    F.strip(g,i===0&&count>1?F.light:F.gold,rows);
    if(i===0)F.thread(g,F.brass,rows.map(row=>row[2]),.006,9);
  }
}

// One closed liner follows the muscle, then plates wrap only as far as the
// buckles on the inside. The next lame covers the unfinished upper edge.
function lames(g,F,s,at,metal,shin=false){
  const {high,mid,range,n,strip,thread,stud,gold,accent,leather,brass}=F;
  const [layers,sweep,petals]=cut(F);
  const count=high?(shin?2:layers):1;
  const width=F.shade?1.86:F.heavy?2.38:2.17;
  const around=n(22,10,6);
  strip(g,leather,range(n(11,6,4),(_,u)=>range(around,i=>at(i*tau/around,-.105+1.192*u))),true,true);
  const rim=(a,t,d)=>at(a,t-.043*tip(a),d);
  if(high&&(F.heavy||F.id==='K02'||F.device==='wolf'||F.device==='bull')){
    for(const side of sides){
      const rows=range(11,(_,t)=>range(7,(_,u)=>{
        const x=(2*u-1)*(.24+.243*sin(pi*t));
        return at(pi+side*.484+x,.032+.887*t,.003+.022*sin(pi*u));
      }));
      plateSurface(g,F,F.iron,rows);
    }
  }
  if(mid){
    for(const t of high?[.064,.37,.771]:[.078]){
      const band=(a,z,d)=>rim(a,t+z+.028*s*sin(a),d);
      const rows=high?[[-.049,-.009],[-.044,.023],[-.031,.029],[.032,.028],[.04,.021],[.046,-.005]]:[[-.046,.03],[.044,.03]];
      strip(g,t<.1?gold:accent,rows.map(([z,d])=>range(around,i=>band(i*tau/around,z,d))),true);
      if(!high)continue;
      for(const edge of sides)thread(g,t<.1?brass:gold,range(11,(_,u)=>band(pi+(u-.5)*2.47,.031*edge,.028)),.006,11);
      const buckle=group(g,band(pi,0,.032),[0,pi,.091*s]);
      thread(buckle,brass,[[-.057,-.048,0],[.057,-.048,0],[.057,.048,0],[-.057,.048,0],[-.057,-.048,0]],.011,12);
      F.rod(buckle,gold,[-.057,0,.011],[.041,0,.011],.008,.01,6);
    }
  }
  for(let i=0;i<count;i++){
    const lo=shin&&count===2?i*.664:i/count,hi=i===count-1?1:(shin?.664:(i+1)/count);
    const plate=(x,t,lift=0)=>{
      const a=width*x*(.937+.063*t+.041*sin(pi*t));
      const u=lo+(hi-lo)*t+(i===0?.034:-.024)*(1-t);
      const fold=tip(a)*(shin?.182:.098)*(i===count-1?t*t:0);
      const keel=shin&&high?.037*Math.max(0,1-Math.abs(x)*3.4):0;
      const roll=.048-.018*t+.012*sin(pi*t)+.023*tip(a)+keel;
      return at(a,u+fold-sweep*(.23+.77*tip(a))+.021*s*sin(a*2),roll+lift);
    };
    const rows=high?[[-.032,-.051],[0,-.011],[.046,0],[.132,0],[.33,0],[.54,0],[.74,0],[.924,0],[1,-.034]]:
      mid?[[0,0],[.28,0],[.62,0],[1,0]]:[[0,0],[.56,0],[1,0]];
    const shape=rows.map(([t,r])=>range(n(25,11,7),(_,u)=>plate(2*u-1,t,r-(high?.059*(2*u-1)**28:0))));
    plateSurface(g,F,i===count-1&&i>0&&F.heavy?accent:metal,shape);
    if(!mid)continue;
    const line=(t,d)=>range(n(25,9),(_,u)=>plate((2*u-1)*.933,t,d));
    if(!high){strip(g,gold,[line(.018,.012),line(.085,.012)]);continue;}
    if(shin){
      // The bevel returns under the next plate and darkens the sliding seam.
      strip(g,F.iron,[line(-.024,-.026),line(.024,-.013)]);
      strip(g,F.brass,[line(.023,-.01),line(.043,.001)]);
    }
    thread(g,gold,line(.057,.002),.011,24);
    thread(g,brass,line(.104,.001),.005,24);
    for(const side of sides){
      thread(g,brass,range(8,(_,t)=>plate(side*.924,.053+.857*t,.002)),.009,7);
      for(const x of [.733,.865])stud(g,gold,plate(side*x,.195,.009),.024);
      const long=shin&&i===0;
      const blade=(t,d,r)=>plate(side*(.073+.429*t+.096*sin(pi*t)+d),.085+.802*t,r);
      thread(g,gold,range(13,(_,t)=>blade(t,0,.003)),long?.012:.008,12);
      if(!long&&!F.heavy){
        // The swept ridges break at the sliding seams. Tailor the pitch
        // and count of the short spurs to each archer's device.
        const teeth=F.solar?4:F.shade?1:F.K?2:3;
        for(let j=0;j<teeth;j++){
          const start=.089+.514*j/teeth;
          const inlay=(t,u)=>blade(start+.26*t,.038+(.005+t*.159)*u,.006+.011*sin(pi*t));
          const spur=range(5,(_,t)=>[inlay(t,.043),inlay(t,.98)]);
          if(side<0)for(const row of spur)row.reverse();
          strip(g,j===0?accent:gold,spur);
        }
      }
      if(long){
        const raised=range(11,(_,t)=>range(5,(_,u)=>{
          const w=.013+.13*sin(pi*t);
          return blade(t,(.022+u*w),.002+.018*sin(pi*u)*sin(pi*t));
        }));
        if(side<0)for(const row of raised)row.reverse();
        strip(g,F.solar?brass:accent,raised);
      }
    }
    if(shin&&i===1)continue;
    const span=shin?.228:F.heavy?.149:.124;
    strip(g,accent,range(9,(_,t)=>range(7,(_,u)=>{
      const x=(u*2-1)*span*(.039+.96*sin(pi*.951*t));
      return plate(x,.121+t*.815,.007+.009*(1-Math.abs(2*u-1)));
    })));
    if(shin)shinCrest(g,F,plate,petals);
    else if(F.heavy||i===0)spray(g,F,(x,t,d)=>plate(x,.214+.593*t,.008+d),.126,1);
    else for(const t of [.26,.47,.68])stud(g,gold,plate(0,t,.023),.018);
  }
}

function shinCrest(g,F,plate,petals){
  const leaf=(x,t,d)=>plate(x,.167+.652*t,.009+d);
  if(F.solar||F.heavy)spray(g,F,leaf,.071,petals);
  else{
    spray(g,F,leaf,.171,1);
    for(const side of sides)F.thread(g,F.gold,F.range(14,(_,t)=>
      leaf(side*(.016+.122*sin(t*pi*.849)),.141+.932*t,.008)),.006,13);
  }
}

// Two curved tongues telescope behind the central cap. They turn with
// opposite bones about the same pin, exposing the dark underlap on flexion.
function slides(guard,F,knee,distal){
  const {range,strip,gold,iron,brass,armor}=F;
  for(const sign of sides){
    const base=sign>0?group(guard.parent,guard.position.toArray()):group(distal.parent);
    base.scale.copy(guard.scale);
    const at=(x,t,d=0)=>{
      const a=1.211*x;
      const lip=.24*(1-Math.abs(x))+.11*x*x;
      const b=-.851+t*(1.893+lip),sweep=cos(a);
      const r=(knee?.338:.254)+.016*t+(knee?.04:.029)*sweep**4+d;
      const depth=r*sweep;
      return [r*sin(a),sign*depth*sin(b),depth*cos(b)];
    };
    const rows=[[0,-.037],[.07,-.011],[.25,0],[.397,0],[.468,-.017],[.51,0],[.69,.005],
      [.77,.003],[.792,-.019],[.821,-.012],[.88,.015],[.958,.015],[1,-.039]];
    if(sign<0)rows.reverse();
    plateSurface(base,F,iron,rows.map(([t,d])=>range(17,(_,u)=>at(2*u-1,t,d))));
    const band=(t,d)=>range(17,(_,u)=>at(1.932*u-.966,t,d));
    for(const [m,t,dt,d] of [[gold,.411,.023,.004],[brass,.49,.025,.004],[armor,.854,.077,.017],[gold,.931,.025,.018]]){
      const rim=[band(t,d),band(t+dt,d)];
      strip(base,m,sign<0?rim.reverse():rim);
    }
  }
}

// The tucked edge faces the bend. Flexion leaves the tendon free, with
// the lateral hinge pins seated through the domed knee or elbow.
function cup(g,F,knee){
  const {high,mid,n,strip,range,orb,gold,armor,accent}=F;
  const r=knee?.371:.284,depth=knee?.404:.312;
  orb(g,F.iron,[0,0,0],r*.949,r*.863,depth*.91,n(16,8,5));
  const at=(a,t,h=0)=>{
    const ridge=tip(a),wing=Math.abs(sin(a));
    const span=(knee?.218:.144)+ridge*(knee?.135:.075)+.047*wing**4;
    const bevel=.036*Math.max(0,1-4*Math.abs(wing-.59));
    const radius=r*(1.056-.208*t*t-.044*Math.max(0,-t))+h;
    const crest=.019*(1-wing)**9+bevel*(1-t*t);
    return [radius*sin(a),t*span-(knee?.056:-.021)*ridge,
      (depth+h+.04*ridge+crest-(knee?.141:.112)*t*t)*cos(a)+.02];
  };
  const half=knee?1.722:1.84;
  const rows=high?[-1.06,-1,-.93,-.76,-.53,-.31,0,.33,.6,.79,.945,1,1.06]:mid?[-1,-.5,0,.5,1]:[-1,0,1];
  plateSurface(g,F,armor,rows.map(t=>range(n(29,11,7),(_,u)=>{
    const x=2*u-1;
    return at(x*half,t,high?-.073*Math.max(Math.abs(t/1.06)**36,x**28):0);
  })));
  if(!mid)return;
  for(const side of sides){
    const pivot=group(g,[r*side,0,.013],[0,side*pi/2,0]);
    F.rod(pivot,F.brass,[0,0,-.081],[0,0,.035],r*.48,r*.379,n(16,7));
    orb(pivot,accent,[0,0,.032],r*.31,r*.31,.029,n(12,6));
    F.stud(pivot,gold,[0,0,.064],r*.14);
    if(high){
      F.ring(pivot,gold,[0,0,.044],r*.31,.011,undefined,16);
      F.thread(g,gold,range(27,(_,u)=>at((2*u-1)*half*.913,.951*side,.003)),.012,26);
    }
  }
  strip(g,accent,range(n(13,5),(_,t)=>range(n(13,5),(_,u)=>{
    const x=(2*u-1)*(.032+(knee?.354:.442)*sin(pi*t)**.8);
    return at(x,-.919+1.792*t,.014+.017*sin(pi*u));
  })));
  if(high){
    const petals=cut(F)[2], spread=F.solar?7:petals;
    if(F.hero)spray(g,F,(x,t,d)=>at(x,-.829+1.063*t,d+.025),.78/spread,spread);
    else for(const side of sides)F.thread(g,gold,range(13,(_,u)=>at(side*.36*sin(pi*u),-.79+1.554*u,.035)),.012,12);
    const jewel=group(g,at(0,F.hero?.261:0,.031),[F.hero?.168:0,0,0]);
    const size=knee?.079:.058;
    F.ring(jewel,gold,[0,0,.01],size,.014,undefined,16);
    F.rosette(jewel,[0,0,.009],size);
  }
}

export function armPlates(biceps,vambrace,lower,s,bare,F,guard){
  const {high,heavy,shell}=F;
  const metal=F.id==='P05'?F.mat(0x94b7a7,.45,.34):F.armor;
  if(!bare){
    shell(biceps,F.dark,[[-1.312,.206],[-1.14,.242],[-.94,.273,.268],[-.65,.31,.331,-.024],
      [-.224,.337,.332], [.126,.238]]);
    lames(biceps,F,s,(a,t,h=0)=>{
      const r=.251+.067*t+.056*sin(2.71*t)+h;
      return [sin(a)*r,-1.146+.774*t,cos(a)*(r+.013)-.021*sin(pi*t)];
    },metal);
  }
  if(high&&guard)slides(guard,F,false,vambrace);
  cup(guard??lower,F,false);
  const wrist=F.type===13&&high&&s<0?-1.238:-1.328;
  shell(vambrace,F.dark,[[wrist,.151,.17],[-1.208,.181,.166],[-1.11,.178,.186],[-.957,.184,.197]]);
  if(heavy&&high){
    // Socket at fist centre. Let the tapered wrist, not the cuff, reach it.
    vambrace.scale.y=.827;
    shell(lower,F.K?F.dark:F.skinDetail,[[-1.366,.109,.13],[-1.312,.16,.166],
      [-1.247,.18,.184],[-1.204,.168,.172],[-1.176,.163,.17],[-1.149,.171,.17],[-1.097,.177,.185],[-1.041,.164,.157]],24);
  }
  lames(vambrace,F,s,(a,t,h=0)=>{
    const belly=bell((t-.754)/.334);
    const r=.169+.049*t+.061*belly+h;
    const ridge=.019*bell((t-.62)/.38)*tip(a-s*.71);
    return [(r+ridge)*sin(a),-1.117+1.033*t,(r+.014+.013*belly)*cos(a)];
  },metal);
}

// The cuisse wraps the outer quadriceps. Its upper edge tucks under
// the faulds and the pointed lower lip clears the kneecap on a high step.
export function cuisse(thigh,s,F){
  if(F.high&&F.type===13)return archerThigh(thigh,s,F);
  const {range,thread,stud,armor,brass,gold,iron}=F;
  const length=F.heavy?.803:F.archer?.702:.777;
  const at=(x,t,d=0)=>{
    const angle=1.425*s+x*(.54+.215*t+.088*sin(pi*t));
    const edge=Math.abs(x);
    const r=.446+.139*t+.068*sin(pi*t)+d+.027*(1-edge)**5;
    const y=-1.647+length*t+.247*edge*(1-t)-.076*x*s;
    return [r*sin(angle),y,r*cos(angle)];
  };
  const course=[[0,-.106],[.01,-.017],[.068,0],[.156,0],[.381,.014],
    [.557,.016],[.714,.006],[.907,-.019],[1,-.165]];
  const row=(t,d)=>range(19,(_,u)=>at(2*u-1,t,d-.087*(2*u-1)**14));
  plateSurface(thigh,F,armor,course.map(([t,d])=>row(t,d)));
  for(const [m,t] of [[brass,.061],[gold,.127]]){
    thread(thigh,m,range(17,(_,u)=>at(1.811*u-.906,t,.001)),.009,16);
  }
  for(const side of sides){
    const lip=(u,d)=>at(side*(.884-.041*u),.058+.851*u,d);
    thread(thigh,iron,range(11,(_,u)=>lip(u,0)),.016,10);
    thread(thigh,brass,range(11,(_,u)=>lip(u,.013)),.009,10);
    for(const t of [.224,.632])stud(thigh,gold,at(.736*side,t,.019),.023);
  }
  spray(thigh,F,(x,t,d)=>at(x,.172+t*.523,.014+d),.217,F.heavy?3:1);
}

export function shinPlates(g,s,F,guard){
  if(F.high&&F.type===13){
    archerShin(g,s,F);
    if(guard)slides(guard,F,true,g);
    return archerKnee(guard??g,s,F);
  }
  const {high,mid,n,shell}=F;
  shell(g,F.dark,[[-1.876,.193],[-1.637,.207],[-1.389,.209],[-.67,.291,.317,-.049],[-.079,.27]],n(18,9,6));
  lames(g,F,s,(a,t,h=0)=>{
    const calf=bell((t-.721-.054*s*sin(a))/.299);
    const r=.207+.051*t+.089*calf+h;
    return [(r+.014*calf*sin(a)*s)*sin(a),-1.577+1.331*t,
      (r+.036*calf+.018*tip(a))*cos(a)-.067*calf];
  },F.shade?F.accent:F.armor,true);
  if(high&&guard)slides(guard,F,true,g);
  cup(guard??g,F,true);
  if(!mid)return;
  shell(g,F.brass,[[-1.682,.204],[-1.652,.238],[-1.593,.244],[-1.569,.207]],n(24,10));
  if(high)F.ring(g,F.gold,[0,-1.641,0],.236,.011,[pi/2,0,0],24);
}
