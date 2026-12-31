import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {plate,border} from './armor-torso-sheet.mjs';

const bell=x=>Math.exp(-x*x);

// Number of arm plates, drop at the wrist, leaves on the elbow and
// cut of the larger repoussé. Repeat the same cut down to the shoes.
const patterns={
  lotus:[3,.096,3,'lotus'], sun:[4,.083,5,'sun'],
  P02:[2,.091,3,'wheel'], K02:[2,.128,3,'horn'],
  P03:[3,.083,1,'arrow'], K03:[3,.077,1,'quill'],
  P05:[2,.092,3,'fan'], K05:[2,.097,3,'fire'],
  P08:[4,.077,1,'quill'], K08:[4,.094,1,'hood'],
  P14:[2,.128,3,'claw'], K14:[2,.116,3,'horn'],
  P15:[3,.088,3,'wheel'], K15:[3,.083,1,'ray'],
  P16:[3,.101,3,'fan'], K16:[2,.12,3,'fire'],
  spokes:[3,.062,5,'wheel'], tusk:[2,.133,1,'horn'],
  wing:[4,.074,3,'quill'], star:[3,.118,5,'ray'],
  tiger:[3,.114,1,'claw'], fire:[4,.107,3,'fire'],
  plume:[4,.104,1,'fan'], swan:[3,.065,3,'quill'],
  beads:[2,.078,5,'beads'], wolf:[3,.136,3,'claw'],
  horse:[3,.082,1,'quill'], dice:[2,.059,1,'dice'],
  bull:[2,.12,3,'horn'], arrow:[4,.134,1,'arrow'],
  scorpion:[3,.092,5,'claw'], cobra:[4,.128,3,'hood'],
};
export function cut({device,id}){
  const [layers,drop,petals,style]=patterns[device??id];
  return {layers,drop,petals,style};
}

// The adductors taper into the saddle. The teardrop of the medial vastus
// sits lower than the outer head and rounds the transition into the knee.
export function cuisse(g,s,F){
  const {armor,gold,brass,accent,shell,stud}=F;
  const {drop}=cut(F);
  shell(g,F.dark,[[-1.91,.236,.224],[-1.784,.262,.271],[-1.633,.267,.273],
    [-1.48,.286,.294],[-1.367,.309,.319],[-1.222,.324,.341],[-1.063,.338,.348],
    [-.841,.359,.366],[-.626,.369,.383],[-.424,.368,.361],[-.218,.341,.327],[.018,.267,.246]],
    22,([x,y,z],u,v)=>{
      const outer=s*u,front=Math.max(0,v);
      const vastus=.043*bell((y+1.405)/.216)*bell((outer+.57)/.35)
                  +.049*bell((y+.964)/.433)*bell((outer-.704)/.316);
      const tendon=.021*bell((outer-.21*y)/.396)*bell((y+1.18)/.54);
      const fold=.027*bell((y+1.549+.071*outer)/.068);
      // Leave the folded front of the high thigh to the moving dhoti.
      // Its folds compress down to the hip line in a kneeling draw.
      const foldRoom=bell((y+.784)/.786);
      return [x*(1-.161*foldRoom)+u*front*vastus-.025*s*bell((y+1.23)/.52),y,
        z+front*(vastus+tendon-.239*foldRoom)-.129*foldRoom+fold*Math.min(0,v)];
    });

  // The outer leaf runs behind the overlapping hip scales. Keep its
  // short front edge clear of the gathers on a lifted thigh.
  const corner=F.type===13?.219:.092+1.39*drop;
  const side=(u,v,d)=>{
    const x=2*u-1,edge=Math.abs(x);
    const a=s*1.639+x*((F.heavy?.765:F.shade?.49:.64)+.157*sin(pi*v))-.114*v*s;
    const y=-1.692+.769*v+(corner*edge-.075*s*x)*(1-v);
    const r=.419+.176*v+.057*sin(pi*v)+.039*(1-edge)**4+d;
    return [r*sin(a),y,r*cos(a)-.04];
  };
  plate(g,F,armor,side,13,7,.094);
  border(g,F,brass,side,21,.132,.009);
  border(g,F,gold,side,21,.071,.017);
  const stripe=(u,v,d)=>side(.5+(u-.5)*(.044+.619*v),.086+.818*v,d+.009);
  border(g,F,accent,stripe,13,.86,.016);
  for(const edge of sides){
    const path=F.range(11,(_,t)=>stripe(.5+edge*.43,.073+.781*t,.017));
    F.thread(g,gold,path,.008,10);
  }
  for(const x of [.135,.865])for(const y of [.182,.58])stud(g,gold,side(x,y,.012),.026);
}

// From the malleoli to the tibial plateau, keep the shin’s front edge
// nearly straight. The calf heads have different heights, separated by
// a shallow groove which narrows towards the Achilles tendon.
function calf(a,t,d,s){
  const x=sin(a),z=cos(a),outside=x*s;
  const rear=Math.max(0,-z),front=Math.max(0,z);
  const muscle=bell((t-.689-.063*outside)/.221);
  const split=1-.19*bell((outside-.16)/.18);
  const ankle=bell((t-.047-.012*outside)/.059);
  const ridge=bell((outside+.084)/.22)*front;
  const rx=.176+.063*t+.096*muscle+.024*ankle+d;
  const rz=.177+.071*t+.03*muscle+.023*ridge+d;
  return [x*rx+.019*s*sin(pi*t),-1.826*(1-t),
    z*rz-.111*rear*muscle*split-.039*rear**6*bell((t-.294)/.215)];
}

export function shin(g,s,F){
  const {range,strip,armor,accent,gold,brass,leather,stud,thread}=F;
  const {layers,drop,style}=cut(F);
  const around=(t,d)=>range(20,i=>calf(tau*i/20,t,d,s));
  strip(g,leather,range(16,(_,t)=>around(t,0)),true,true);
  for(const t of [.109,.396,.766]){
    const rows=[[-.036,-.013],[-.032,.012],[-.024,.02],[.024,.02],[.032,.012],[.036,-.013]];
    strip(g,t<.2?brass:accent,rows.map(([dt,d])=>around(t+dt,d)),true);
    strip(g,gold,[around(t-.026,.017),around(t-.018,.024)],true);
    if(t<.2)continue;
    const at=(x,y)=>calf(pi+s*.362+x,t+y,.024,s);
    thread(g,brass,[at(-.16,-.029),at(.16,-.029),at(.16,.029),at(-.16,.029),at(-.16,-.029)],.01,12);
    stud(g,gold,at(0,0),.021);
  }

  // A deep front keel separates two fluted planes. The upper leaf covers
  // the seam behind the knee slide and sweeps upwards over the outer calf.
  const pitch=F.type===13?.042:.59*drop;
  function greave(u,v,d){
    const x=2*u-1,a=x*((F.heavy?2.144:F.shade?1.69:1.907)+.129*sin(pi*v));
    const keel=Math.max(0,1-Math.abs(x)*6.6);
    const t=.116+.756*v+pitch*Math.abs(x)*(1-v)-.034*s*x*v;
    return calf(a,t,.046+d+.039*keel+.012*sin(2*pi*Math.abs(x)),s);
  }
  const metal=F.shade?accent:armor, enamel=F.shade?armor:accent;
  plate(g,F,metal,greave,23,12,.057);
  border(g,F,brass,greave,29,.058,.011);
  border(g,F,gold,greave,29,.031,.017);
  for(const sign of sides){
    const line=(t,q,d)=>{
      const twist=style==='fire'||style==='hood'?.048*sin(2*pi*t):0;
      const arc=style==='horn'?.131:style==='arrow'?-.042:.041;
      return greave(.5+sign*(.034+.243*t+arc*sin(pi*t)+twist+q),.058+.729*t,d);
    };
    const flute=range(15,(_,t)=>range(6,(_,v)=>
      line(t,v*(.009+.094*sin(pi*t)),.005+.021*sin(pi*v)*sin(pi*t))));
    if(sign<0)for(const row of flute)row.reverse();
    strip(g,enamel,flute);
    thread(g,gold,range(15,(_,t)=>line(t,0,.006)),.009,14);
    // The blades turn with the calf. Seat every barb on the same
    // fluted surface so the gold never bridges a hollow above the boot.
    if(F.type!==13){
      const count=style==='claw'?3:style==='horn'?1:layers;
      for(let i=0;i<count;i++){
        const leaf=range(9,(_,t)=>{
          const f=sin(pi*t),rise=.14+.462*i/count+.221*t;
          const curve=style==='horn'?.105*t*t:.111*t;
          return [-1,0,1].map(k=>line(rise,.009+.094*sin(pi*rise)+curve+sign*k*(.003+.026*f),
            .008+.016*f*(1-Math.abs(k))));
        });
        strip(g,style==='claw'||i%2===0?gold:enamel,leaf);
      }
    }
    for(const v of [.103,.366,.587])stud(g,brass,greave(.5+.458*sign,v,.002),.021);
  }
  const sweep=F.type===13?.123:drop*1.57;
  const rim=(u,v,d)=>{
    const x=2*u-1;
    return greave(u,.687+.291*v+(sweep*Math.abs(x)-.077*x*x)*(1-.59*v)+.011*s*x,
      d+.043-.021*v+.009*sin(pi*v));
  };
  const band=F.heavy||style==='hood'||style==='ray';
  plate(g,F,band?enamel:armor,rim,21,6,.062);
  border(g,F,brass,rim,25,.17,.009);
  border(g,F,gold,rim,25,.092,.016);
  for(const side of sides){
    const line=(u,v)=>rim(.5+side*(.083+.217*u),.216+.449*u+.061*v,.009);
    strip(g,band?metal:accent,[range(13,(_,u)=>line(u,0)),range(13,(_,u)=>line(u,(.02+sin(pi*u))*side))]);
  }
}

// The cap follows the existing half-angle hinge. A broad padded return
// shields both slide ends while the smaller brass pin stays on the bend axis.
export function kneecap(g,s,F){
  const {armor,accent,brass,gold,iron,solar,strip,range,orb,rod,ring,stud}=F;
  const {drop,style}=cut(F);
  const blade=style==='arrow'||style==='claw'||style==='hood';
  const height=F.type===13?.096:(blade?1.19:.77)*drop;
  const curl=style==='horn'||style==='quill';
  orb(g,iron,[0,0,-.012],.308,.327,.312,15);
  const cap=(u,v,d)=>{
    const x=2*u-1,t=2*v-1;
    const a=1.852*x,wing=Math.abs(sin(a)),front=Math.max(0,cos(a));
    const point=front**4;
    const lip=.242+height*point+(curl?.094:.047)*wing**4;
    const y=t*lip-.067*point+.02*s*x+(curl?.054*wing**6:0);
    const ridge=.026*front**12+.022*bell((wing-.637)/.145);
    const radius=.371-.066*t*t+d;
    return [radius*sin(a),y,(.407-.096*t*t+ridge+d)*cos(a)+.014];
  };
  plate(g,F,armor,cap,23,10,.069);
  border(g,F,brass,cap,29,.09,.009);
  border(g,F,gold,cap,29,.046,.016);
  border(g,F,gold,(u,v,d)=>cap(1-u,1-v,d),29,.038,.014);
  for(const side of sides){
    const pin=group(g,[side*.342,0,0],[0,side*pi/2,0]);
    rod(pin,brass,[0,0,-.073],[0,0,.052],.142,.108,14);
    orb(pin,accent,[0,0,.049],.093,.093,.017,10);
    ring(pin,gold,[0,0,.051],.092,.009,undefined,14);
    stud(pin,gold,[0,0,.069],.037);
    const sweep=range(16,(_,v)=>range(6,(_,u)=>{
      const w=.032+(F.heavy?.142:.103)*sin(pi*v);
      const hook=curl?.049*sin(2*pi*v):style==='fire'?-.037*sin(3*pi*v):0;
      const start=.021+.216*v**(blade?.86:1.54)+hook;
      return cap(.5+side*(start+w*u),.084+.84*v,.005+.014*sin(pi*u));
    }));
    if(side<0)for(const row of sweep)row.reverse();
    strip(g,accent,sweep);
  }
  const crest=group(g,cap(.5,.618,.006));
  const pointed=solar||style==='ray'||style==='wheel';
  const spokes=pointed?12:style==='fan'?9:style==='dice'?4:8;
  for(let i=0;i<spokes;i++){
    const a=style==='fan'?(i-4)*.39:tau*i/spokes;
    const length=pointed?.119+.074*(i%2):blade?.094+.113*Math.abs(cos(a)):.163;
    if(style==='beads'){
      stud(g,gold,cap(.5+.092*sin(a),.618+.184*cos(a),.02),.033);
      continue;
    }
    const ray=range(6,(_,t)=>[-1,0,1].map(k=>{
      const h=.059+(length-.059)*t,w=k*(.002+(pointed?.022*(1-t):.029*sin(pi*t)));
      const u=.5+(h*sin(a)+w*cos(a))/1.37;
      const v=.618+(h*cos(a)-w*sin(a))/.709;
      return cap(u,v,.012+.017*(1-Math.abs(k))*sin(pi*t));
    }));
    strip(g,style==='fire'&&i%2?brass:gold,ray);
    if(style==='dice'||style==='wheel'){
      const a=tau*(i+.5)/spokes;
      stud(g,gold,cap(.5+.114*sin(a),.618+.216*cos(a),.012),.018);
    }
  }
  ring(crest,brass,[0,0,.021],.079,.016,undefined,18);
  F.rosette(crest,[0,0,.019],.073);
}
