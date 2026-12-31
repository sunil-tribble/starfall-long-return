import {diadem} from './faces-diadem.mjs';
import {gemstone,peacock,chase,tie} from './faces-crown.mjs';
import {sides,tau} from './faces-atelier.mjs';
const T=globalThis.THREE;
const {sin,cos,PI,abs}=Math;
const gold=0xe6a338,sun=0xffdc81,bronze=0x985327,pearl=0xfff0cc;
const ruby=0xe30f25,azure=0x1449bf,emerald=0x03ae94;

// Build a cut stone or chased metal leaf from nested rings. The final ring
// forms the table of the stone, the others form its crown and girdle.
function cut(h,out,tone,at,w,length,d,shape=.5) {
  if(h.high&&out===h.stone)return gemstone(h,tone,at,w,length,d,shape);
  const coords=[[0,0],[.74,.2],[1,shape],[.61,.74],[0,1],[-.61,.74],[-1,shape],[-.74,.2]];
  const edges=h.high?coords:coords.filter((_,i)=>!(i%2));
  const rings=h.high?[[.06,-.52],[1,0],[.78,.59],[.42,1]]:[[.06,-.52],[1,0],[.23,1]];
  h.grid(out,tone,edges.length,rings.length-1,(_,v,j,i)=>{
    const [x,y]=edges[j],[s,r]=rings[i];
    return [...at(x*s*w,(.5+s*(y-.5))*length,d*r),.72+.53*v];
  },true,true);
}

function crown(h) {
  const {id,grid,high,mid,metal,stone,n,brow,sweep,jewel}=h;
  const lunar=id==='P15',krishna=id==='P16',red=id==='K14';
  const gems=lunar?azure:red?ruby:emerald;
  const belt=red?0x442022:0x17204a;
  const count=red?9:lunar?8:10;
  const level=a=>.612+.081*cos(a)+(red?.018:.046)*abs(sin(a*count/2));
  function at(a,y,d) {
    const width=(red?.419:.433)*brow+d-(red?.064:.161)*(y-.78);
    return [width*sin(a),y,(width+.037)*cos(a)-.056];
  }
  const rows=n(64,20,12);
  grid(metal,bronze,rows,2,(u,v)=>at(u*tau,level(u*tau)+.107*v,-.027+.023*sin(v*PI)));
  if(mid) {
    grid(stone,belt,rows,1,(u,v)=>at(u*tau,level(u*tau)+.023+.06*v,.001));
    for(const v of [0,.10]) {
      const line=Array.from({length:rows+1},(_,i)=>at(tau*i/rows,level(tau*i/rows)+v,.009));
      sweep(metal,gold,line,.019,rows,n(6,3,3));
    }
  }
  for(let i=0;i<count;i++) {
    const a=i*tau/count;
    const primary=i===0;
    const height=primary?(red?.399:lunar?.485:.36):red?.291:lunar?.273:.164+.054*abs(cos(a))**3;
    const y0=level(a)-.033;
    const panel=(x,y,z)=>at(a+2.2*x+(red&&!primary?.25*y:0),y0+y,.03+z+y*(red?.122:.093));
    const width=primary?(red?.097:lunar?.126:.103):red?.043:lunar?.056:.075;
    cut(h,metal,gold,panel,width,height,.045,.39);
    if(!high){
      const diadem=(x,y,z)=>panel(x,height*.66+y,z-.013);
      cut(h,metal,sun,diadem,width*.46,height*.56,.024,.34);
      if(mid||primary)cut(h,stone,gems,(x,y,z)=>diadem(x,.031+y,z+.019),width*.232,height*.265,.023,.3);
    }
    if(!mid)continue;
    cut(h,metal,red?0x311f1c:bronze,(x,y,z)=>panel(x,y+.022,z+.029),width*.725,height*.758,.026,.42);
    if(primary||high) {
      const stoneAt=(x,y,z)=>panel(x,y+height*.179,z+.041);
      cut(h,stone,primary?gems:red?0x66051c:azure,stoneAt,width*(primary?.59:.43),height*(primary?.53:.37),.043,.43);
      jewel(metal,sun,panel(0,height*.108,.043),.012,.012,.012,5,3);
    }
    if(!high&&i!==0)continue;
    for(const side of sides) {
      const filigree=[[.004,.01],[.78,.19],[1,.39],[.57,.731],[0,1]].map(([x,y])=>panel(x*side*width,height*y,.016));
      sweep(metal,sun,filigree,[.013,.014,.009,.002],n(8,4,3),n(4,3,3));
      const k=side*PI/count;
      const curl=lunar?[[0,.18],[.15,.59],[.37,.714],[.77,.74],[.98,.54],[.81,.39],[.695,.493]]:
        red?[[0,.24],[.28,.37],[.83,.58],[.95,.845],[.892,1]]:
        [[0,.21],[.19,.512],[.5,.56],[.89,.594],[1,.38],[.831,.3],[.695,.354]];
      const spray=curl.map(([x,y])=>at(a+x*k,level(a)+y*(red?.19:lunar?.294:.261),.031+.011*sin(x*PI)));
      sweep(metal,gold,spray,[.009,.021,.017,.002],n(10,4,3),n(5,3,3));
      if(high&&primary) {
        const crownTip=[[.018,.085],[.12,.159],[.146,.253],[.11,.32],[.062,.378],[.046,.453]]
          .map(([x,y])=>panel(x*side,y*(red?.88:1),-.001));
        sweep(metal,gold,crownTip,[.007,.019,.023,.002],13,5);
      }
    }
    if(high) {
      const b=a+PI/count;
      cut(h,metal,sun,(x,y,z)=>at(b+2*x,level(b)+.006+y,.014+z+.21*y),.042,red?.128:lunar?.178:.127,.031);
      jewel(stone,red?bronze:gems,at(b,level(b)+.049,.048),.014,.021,.014,6,4);
      for(let k=1;k<=3;k++) {
        const q=a+(k/4)*tau/count;
        jewel(metal,sun,at(q,level(q)+.018,.018),.009,.009,.009,4,2);
      }
    }
  }
  if(high)chase(h,at,level,count);
  if(lunar)orbital(h);
  if(krishna)peacock(h);
}
function orbital(h) {
  const {n,high,mid,sweep,jewel}=h;
  const metal=high?h.finish('orbits',.85,.31):h.metal;
  if(high){h.orbit=metal;metal.separate=true;}
  for(const side of (mid?sides:[1])) {
    const orbit=(u,out=0)=>[(.798+out)*sin(u),.941+.16*cos(u)+side*.19*sin(u),.594*cos(u)-.099];
    const count=n(48,18,12);
    const path=Array.from({length:count+1},(_,i)=>orbit(i*tau/count));
    sweep(metal,side===1?sun:gold,path,side===1?.010:.006,count,n(5,3,3));
    for(let j=0;j<6;j++) {
      const a=(j+.54)*tau/6+.16*side;
      const r=(j%3===0?.063:.026)*(side===1?1:.74);
      jewel(metal,gold,orbit(a),r,r,r,n(9,5,4),n(6,2,2));
      if(high)jewel(metal,sun,orbit(a+.106),.009,.009,.009,4,2);
    }
  }
}
// These are short physical pendulums. A large sun disc hangs lower and
// returns more slowly than a pearl. Evaluate the damped release directly
// from the draw phase so seeking a duel restores the same instant.
function suspension(head,pair,length) {
  const frequency=Math.sqrt(9.81/(length*.24));
  const gravity=new T.Vector3(),orientation=new T.Quaternion();
  return (t,move,attack,cast,release,shock,recover)=>{
    head.getWorldQuaternion(orientation);
    gravity.set(0,-1,0).applyQuaternion(orientation.invert());
    const after=Math.max(0,cast-.65)*1.45;
    const kick=.17*Math.exp(-5.5*after)*sin(frequency*after);
    const swing=.084*move*sin(9.58*t-.91)+.013*sin(2.19*t);
    for(let i=0;i<2;i++){
      const side=i*2-1;
      const pitch=-gravity.z*.76+kick+swing+.067*attack-.16*shock+.06*recover;
      const lean=gravity.x*.77+.071*move*cos(4.79*t)+side*(.035+.031*release+.061*shock);
      pair[i].rotation.set(Math.max(-.34,Math.min(.38,pitch)),
        .049*sin(2.9*t+side)+side*(.13*attack-.17*recover),
        side*Math.max(-.065,Math.min(.37,side*lean)));
    }
  };
}
// Form the dies in the plane of the earlobe. The recessed valleys
// self-shade even when the sun faces the polished face of the pendant.
function archerPendant(h,metal,stone,at,ring) {
  const solar=h.id==='K13';
  const link=(y,r,tone)=>ring(y,r,.0032,tone);
  const center=solar?-.137:-.091;
  if(!solar){
    link(-.053,.011,bronze);
    jewelDrop(-.089,.018,.026);
    for(const side of sides)jewelDrop(-.117,.008,.011,.013*side);
    jewelDrop(-.127,.01,.016);
    return;
  }

  function jewelDrop(y,r,hgt,x=0){
    h.grid(metal,0xac631b,12,9,(u,v)=>{
      const a=tau*u,t=(v-.5)*PI;
      const w=r*cos(t)*(1-.26*sin(t))*(.88+.12*cos(6*a));
      return [...at(x+w*sin(a),y+hgt*sin(t),.02+w*cos(a)),.71+.27*cos(6*a)];
    });
    h.jewel(stone,0xc7802e,at(x,y,.02+r*.84),r*.48,hgt*.43,r*.43,9,5);
  }

  // The pin hangs from a loose eye. The outer die cuts twenty-four
  // notches and a second, broader row of rays radiates from the boss.
  link(-.052,.014,bronze);
  const rows=[[.001,-.009],[.067,-.007],[.075,-.003],[.075,.014],
    [.073,.019],[.07,.015],[.067,.014],[.065,.018],[.063,.019],
    [.06,.015],[.055,.013],[.051,.017],[.049,.017],[.047,.014],
    [.038,.016],[.028,.02],[.025,.023],[.022,.025],[.018,.024],[.001,.029]];
  h.grid(metal,0xc17a28,96,rows.length-1,(u,v,j,i)=>{
    const [r,z]=rows[rows.length-i-1],a=tau*u;
    const ray=.5+.5*cos((r>.05?24:12)*a);
    const carved=(r>.026&&r<.049)||(r>.051&&r<.061);
    const light=carved?.32+.82*ray:.69+.27*cos(a);
    return [...at(r*sin(a),center+r*cos(a),z+(carved?.005*ray:0)),light];
  });
  link(center,.0735,0xdf9d44);
  link(center,.051,0xdda34f);
  link(center,.023,0xe6ae53);
  h.jewel(stone,0xeaa449,at(0,center,.028),.014,.014,.005,16,7);
}
function earrings(h) {
  const {id,n,high,mid,sweep,jewel,brow}=h;
  if(id==='K15'||id==='K16'||id==='K18'||id==='K23')return;
  const sunDisc=id==='K13'||id==='P18',bell=id==='K14'||id==='K22'||id==='P19',lotus=id==='P16'||id==='P24',broad=id==='P14'||id==='K21';
  const pair=[];
  for(const side of sides) {
    let metal=h.metal,stone=h.stone;
    const point=(x,y,z)=>[side*(.31*brow+.022+.76*x+.65*z),.308+y,.032+.76*z-.65*x];
    const at=(x,y,z)=>point(side*x,y,z);
    const ring=(y,r,width,tone)=>{
      const count=n(18,9,4);
      sweep(metal,tone,Array.from({length:count+1},(_,i)=>at(r*sin(i*tau/count),y+r*cos(i*tau/count),.016)),width,count,n(5,3,3));
    };
    const archer=high&&(id==='P13'||id==='K13');
    if(archer){
      // The post penetrates the lobe. Its fluted face sits just clear of it.
      sweep(metal,bronze,[at(0,-.01,-.006),at(0,-.01,.022)],.007,1,8);
      ring(-.011,.021,.005,0xcb832d);
      jewel(metal,0xad661d,at(0,-.011,.018),.02,.02,.019,12,8);
      jewel(stone,0xd6973b,at(0,-.011,.035),.009,.009,.007,10,6);
    }else{
      if(mid)ring(-.011,.029,.008,gold);
      jewel(metal,sun,at(0,-.032,.029),.022,.022,.022,n(7,5,4),n(4,3,2));
    }
    if(high){
      const mount=new T.Group();
      mount.name=id+(side<0?' left pendant':' right pendant');
      mount.position.fromArray(at(0,-.032,.026));
      mount.userData.joint=true;
      pair.push(mount);
      h.group.add(mount);
      // Leave the stud on the ear. The suspended stone and its fine
      // jump ring weld together into one rigid part per ear.
      metal=h.finish('setting',.86,.28);
      stone=h.finish('cabochon',.19,.14);
      metal.material.userData.craft=1;
      stone.material.userData.craft=5;
      metal.mount=stone.mount=mount;
      const end=archer?-.052:sunDisc?-.047:broad?-.069:bell?-.058:lotus?-.046:-.067;
      const path=Array.from({length:17},(_,i)=>{
        const a=i*tau/16;
        return at(0,-.031+(end+.031)*(.5-.5*cos(a)),.024+.012*sin(a));
      });
      sweep(metal,gold,path,.0034,16,5);
      if(archer){
        archerPendant(h,metal,stone,at,ring);
        continue;
      }
    }
    if(sunDisc||broad) {
      const r=sunDisc?.091:.064;
      h.grid(metal,bronze,n(16,9,5),n(6,3,2),(u,v)=>{
        const t=(v-.5)*PI;
        return point(side*r*cos(t)*sin(tau*u),-.126+r*sin(t),.022*cos(t)*cos(tau*u));
      });
      if(mid)ring(-.126,r,.011,sun);
      jewel(metal,gold,at(0,-.126,.026),.036,.036,.025,n(8,5,4),n(4,3,2));
      if(high){
        ring(-.126,r*.793,.0037,gold);
        ring(-.126,r*.466,.0037,sun);
        jewel(stone,h.gear?.gem??(sunDisc?ruby:azure),at(0,-.126,.046),.017,.017,.016,12,6);
        for(let j=0;j<23;j++){
          const a=tau*j/23;
          jewel(metal,sun,at(r*.896*sin(a),-.126+r*.896*cos(a),.022),.005,.005,.005,5,3);
        }
      }
      if(high)for(let j=0;j<15;j++) {
        const a=tau*j/15;
        const ray=k=>at(sin(a)*r*k,-.126+cos(a)*r*k,.029-.008*k);
        sweep(metal,sun,[ray(.36),ray(.856)],[.008,.002],1,4);
      }
    } else if(bell) {
      const rings=[[0,.014],[-.024,.036],[-.038,.036],[-.079,.061],[-.09,.06]];
      h.grid(metal,gold,n(13,8,5),4,(u,v,j,i)=>{
        const [dy,r]=rings[4-i];
        return [...point(0,-.052+dy,0).map((x,k)=>x+(k===0?r*sin(u*tau):k===2?r*cos(u*tau):0)),j%2?.72:1.12];
      },true,true);
      if(mid)for(const x of [-1,0,1])jewel(metal,sun,at(x*.043,-.151,.024),.012,.016,.012,5,3);
    } else {
      const r=lotus?.041:.027;
      jewel(metal,gold,at(0,-.091,.019),r,r*1.12,.026,n(8,6,4),n(6,3,2));
      if(lotus&&mid)for(let k=0;k<8;k++) {
        const a=tau*k/8;
        jewel(metal,sun,at(sin(a)*.044,-.091+cos(a)*.044,.026),.016,.021,.012,n(6,4,4),n(4,2,2),-a);
      }
      if(mid)jewel(stone,h.gear?.gem??(lotus?emerald:azure),at(0,-.091,.048),.013,.018,.012,6,4);
    }
    if(!sunDisc&&!bell) {
      const r=id==='P13'?.019:.03;
      if(high){
        const top=lotus?-.137:broad?-.181:-.116;
        const bottom=lotus||broad?-.183:-.15;
        sweep(metal,bronze,[point(0,top,.017),point(0,bottom,.018)],.0053,1,6);
        ring(bottom+.72*r,.73*r,.0033,gold);
      }
      jewel(lotus?stone:metal,lotus?pearl:sun,point(0,lotus||broad?-.183:-.15,.018),r,r*1.19,r,n(9,6,4),n(6,3,2));
    }
  }
  if(high)h.swing=suspension(h.group,pair,sunDisc||broad?.126:.094);
}
export function regalia(h) {
  if(h.gear)diadem(h);
  if(h.id==='P15'||h.id==='P16'||h.id==='K14')crown(h);
  if(h.id==='K16') {
    const inset=(x,y,z)=>[x,.529+y,h.surface(0,.529+y)[2]+.005+z];
    cut(h,h.metal,gold,inset,.031,.101,.009);
    cut(h,h.stone,ruby,(x,y,z)=>inset(x,y+.008,z+.006),.024,.083,.016);
  }
  if(h.high&&['P13','P14','K16'].includes(h.id))tie(h);
  earrings(h);
}
