import {sides,tau} from './faces-atelier.mjs';
const {sin,cos,PI,abs}=Math;
const gold=0xe6a338,sun=0xffdc81,bronze=0x985327,pearl=0xfff0cc;
const ruby=0xe30f25,azure=0x1449bf,emerald=0x03ae94;

// Build a cut stone or chased metal leaf from nested rings. The final ring
// forms the table of the stone, the others form its crown and girdle.
function cut(h,out,tone,at,w,length,d,shape=.5) {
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
    if(!mid)continue;
    cut(h,metal,red?0x311f1c:bronze,(x,y,z)=>panel(x,y+.022,z+.029),width*.725,height*.758,.026,.42);
    if(primary||(high&&!red)) {
      const stoneAt=(x,y,z)=>panel(x,y+height*.179,z+.041);
      cut(h,stone,primary?gems:azure,stoneAt,width*(primary?.59:.43),height*(primary?.53:.37),.043,.43);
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
  if(lunar)orbital(h);
  if(krishna)plume(h);
}
function orbital(h) {
  const {n,metal,high,mid,sweep,jewel}=h;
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
function plume(h) {
  const {stone,hair,n,mid,high,sweep,jewel}=h;
  const a=.859;
  const at=(x,y,z)=>[-.259+x*cos(a)-y*sin(a),.807+y*cos(a)+x*sin(a)+.19*y*y,.344+z-.27*y*y];
  cut(h,stone,0x244928,at,.151,.604,.019,.62);
  if(high) {
    for(const [color,r,v,d] of [[0x7e8b38,.091,.423,-.015],[0x038997,.06,.426,-.023],[0x152050,.036,.417,-.032]]) {
      jewel(stone,color,at(0,v,d),r,r*1.13,.012,9,4,a);
    }
  }
  sweep(hair,0xbdae56,[at(0,-.042,.016),at(0,.23,.022),at(0,.549,.018)],.006,n(10,4,2),4);
  const hues=[0x398f6b,0x649348,0x9b963d,0x127e77];
  const count=n(21,5,0);
  for(const side of sides)for(let i=0;i<count;i++) {
    const f=i/count,length=.222+f*.282;
    const w=(.08+.106*sin(f*PI))*side;
    const tip=at(w*(.912+.17*cos(i*3)),length+.121+.039*sin(i*1.25),.013);
    const barbs=[at(0,length-.121,.019),at(w*.596,length-.05,.022),at(w,length+.023,.015),tip];
    sweep(hair,hues[i%4],barbs,[.008,.005,.0003],n(6,3,2),3);
  }
  for(const [color,r,v,d] of [[0x91a441,.098,.423,.028],[0x9e7429,.084,.425,.036],
    [0x0496a2,.069,.426,.044],[0x1249ab,.053,.424,.052],[0x07193d,.04,.418,.058]]) {
    if(!mid&&(color===0x9e7429||color===0x1249ab))continue;
    jewel(stone,color,at(0,v,d),r,r*1.13,.012,n(11,7,4),n(5,3,2),a);
  }
  if(high)jewel(stone,0x1280aa,at(-.019,.453,.071),.012,.026,.005,7,4,a);
}

function earrings(h) {
  const {id,n,metal,high,mid,sweep,jewel,stone,brow}=h;
  if(id==='K15'||id==='K16')return;
  const sunDisc=id==='K13',bell=id==='K14',lotus=id==='P16',broad=id==='P14';
  for(const side of sides) {
    const point=(x,y,z)=>[side*(.31*brow+.022+.76*x+.65*z),.308+y,.032+.76*z-.65*x];
    const at=(x,y,z)=>point(side*x,y,z);
    const ring=(y,r,width,tone)=>{
      const count=n(18,9,4);
      sweep(metal,tone,Array.from({length:count+1},(_,i)=>at(r*sin(i*tau/count),y+r*cos(i*tau/count),.016)),width,count,n(5,3,3));
    };
    if(mid)ring(-.011,.029,.008,gold);
    jewel(metal,sun,at(0,-.032,.029),.022,.022,.022,n(7,5,4),n(4,3,2));
    if(sunDisc||broad) {
      const r=sunDisc?.091:.064;
      h.grid(metal,bronze,n(16,9,5),n(6,3,2),(u,v)=>{
        const t=(v-.5)*PI;
        return point(side*r*cos(t)*sin(tau*u),-.126+r*sin(t),.022*cos(t)*cos(tau*u));
      });
      if(mid)ring(-.126,r,.011,sun);
      jewel(metal,gold,at(0,-.126,.026),.036,.036,.025,n(8,5,4),n(4,3,2));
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
      if(mid)jewel(stone,lotus?emerald:azure,at(0,-.091,.048),.013,.018,.012,6,4);
    }
    if(!sunDisc&&!bell) {
      const r=id==='P13'?.019:.03;
      jewel(lotus?stone:metal,lotus?pearl:sun,point(0,lotus||broad?-.183:-.15,.018),r,r*1.19,r,n(9,6,4),n(6,3,2));
    }
  }
}
export function regalia(h) {
  if(h.id==='P15'||h.id==='P16'||h.id==='K14')crown(h);
  if(h.id==='K16') {
    const inset=(x,y,z)=>[x,.529+y,h.surface(0,.529+y)[2]+.005+z];
    cut(h,h.metal,gold,inset,.031,.101,.009);
    cut(h,h.stone,ruby,(x,y,z)=>inset(x,y+.008,z+.006),.024,.083,.016);
  }
  earrings(h);
}
