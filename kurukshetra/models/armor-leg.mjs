import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {plate,border} from './armor-torso-sheet.mjs';

const bell=x=>Math.exp(-x*x);

// The adductors taper into the saddle. The teardrop of the medial vastus
// sits lower than the outer head and rounds the transition into the knee.
export function archerThigh(g,s,F){
  const {armor,gold,brass,accent,shell,stud}=F;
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
  const side=(u,v,d)=>{
    const x=2*u-1,edge=Math.abs(x);
    const a=s*1.639+x*(.64+.157*sin(pi*v))-.114*v*s;
    const y=-1.692+.769*v+(.219*edge-.075*s*x)*(1-v);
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

export function archerShin(g,s,F){
  const {range,strip,armor,accent,gold,brass,leather,stud,thread}=F;
  const around=(t,d)=>range(24,i=>calf(tau*i/24,t,d,s));
  strip(g,leather,range(18,(_,t)=>around(t,0)),true,true);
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
  function greave(u,v,d){
    const x=2*u-1,a=x*(1.907+.129*sin(pi*v));
    const keel=Math.max(0,1-Math.abs(x)*6.6);
    const t=.116+.756*v+.042*Math.abs(x)*(1-v)-.034*s*x*v;
    return calf(a,t,.046+d+.039*keel+.012*sin(2*pi*Math.abs(x)),s);
  }
  plate(g,F,armor,greave,23,12,.057);
  border(g,F,brass,greave,29,.058,.011);
  border(g,F,gold,greave,29,.031,.017);
  for(const sign of sides){
    const line=(t,q,d)=>greave(.5+sign*(.034+.243*t+.041*sin(pi*t)+q),.058+.729*t,d);
    const flute=range(15,(_,t)=>range(6,(_,v)=>
      line(t,v*(.009+.094*sin(pi*t)),.005+.021*sin(pi*v)*sin(pi*t))));
    if(sign<0)for(const row of flute)row.reverse();
    strip(g,accent,flute);
    thread(g,gold,range(15,(_,t)=>line(t,0,.004)),.009,14);
    for(const v of [.103,.366,.587])stud(g,brass,greave(.5+.458*sign,v,.002),.021);
  }
  const rim=(u,v,d)=>{
    const x=2*u-1;
    return greave(u,.687+.291*v+.123*Math.abs(x)-.077*x*x+.011*s*x,
      d+.043-.021*v+.009*sin(pi*v));
  };
  plate(g,F,armor,rim,21,6,.062);
  border(g,F,brass,rim,25,.17,.009);
  border(g,F,gold,rim,25,.092,.016);
  for(const side of sides){
    const line=(u,v)=>rim(.5+side*(.083+.217*u),.216+.449*u+.061*v,.009);
    strip(g,accent,[range(13,(_,u)=>line(u,0)),range(13,(_,u)=>line(u,(.02+sin(pi*u))*side))]);
  }
}

// The cap follows the existing half-angle hinge. A broad padded return
// shields both slide ends while the smaller brass pin stays on the bend axis.
export function archerKnee(g,s,F){
  const {armor,accent,brass,gold,iron,solar,strip,range,orb,rod,ring,stud}=F;
  orb(g,iron,[0,0,-.012],.308,.327,.312,15);
  const cap=(u,v,d)=>{
    const x=2*u-1,t=2*v-1;
    const a=1.852*x,wing=Math.abs(sin(a)),front=Math.max(0,cos(a));
    const point=front**4;
    const lip=.242+.096*point+.047*wing**4;
    const y=t*lip-.067*point+.02*s*x;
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
      const w=.032+.103*sin(pi*v);
      const start=.021+.216*v**1.54;
      return cap(.5+side*(start+w*u),.084+.84*v,.005+.014*sin(pi*u));
    }));
    if(side<0)for(const row of sweep)row.reverse();
    strip(g,accent,sweep);
  }
  const crest=group(g,cap(.5,.618,.006));
  const spokes=solar?12:8;
  for(let i=0;i<spokes;i++){
    const a=tau*i/spokes;
    const length=solar?.119+.074*(i%2):.163;
    const ray=range(6,(_,t)=>[-1,0,1].map(k=>{
      const h=.059+(length-.059)*t,w=k*(.002+(solar?.022*(1-t):.029*sin(pi*t)));
      const u=.5+(h*sin(a)+w*cos(a))/1.37;
      const v=.618+(h*cos(a)-w*sin(a))/.709;
      return cap(u,v,.012+.017*(1-Math.abs(k))*sin(pi*t));
    }));
    strip(g,gold,ray);
  }
  ring(crest,brass,[0,0,.021],.079,.016,undefined,18);
  F.rosette(crest,[0,0,.019],.073);
}
