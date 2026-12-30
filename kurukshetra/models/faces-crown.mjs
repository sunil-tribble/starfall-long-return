import {tau,sides} from './faces-atelier.mjs';

const {sin,cos,abs,PI}=Math;
const bronze=0x8b4a1a,gold=0xe4ab4f,polish=0xffdb87;

export function peacock(h){
  const {grid,metal,sweep,finish,high,n}=h;
  const vane=high?finish('peacock',.25,.5):h.stone;
  vane.material.side=globalThis.THREE.DoubleSide;
  if(high)vane.separate=true;
  const turn=.73;
  function at(x,y,z){
    const bend=.175*y*y;
    return [-.287+x*cos(turn)-y*sin(turn)+.074*bend,
      .784+y*cos(turn)+x*sin(turn)+.6*bend,.337+z-.22*bend+.068*y-.129*x];
  }
  const pigments=[0x405423,0x0c5b52,0x2a6537,0x628032,0x114731,0x8a7123,0x1d624f];
  const rachis=Array.from({length:12},(_,j)=>at(0,j*.048,.008));
  sweep(metal,gold,rachis,[.009,.006,.003,.001],n(16,6,3),n(5,4,3));
  const count=n(91,14,6);
  for(const side of sides){
    for(let j=0;j<count;j++){
      const f=j/count,k=sin(PI*f)**.56;
      const phase=j*1.16+side;
      const reach=(.048+.157*k)*(1+.046*sin(phase));
      const rip=sin(j*.73);
      const extra=(j%4===0?.064:0)+.021*sin(j*.69);
      grid(vane,pigments[j%7],1,n(12,5,3),(u,v)=>{
        const t=.028+.508*f;
        const swing=sin(v*PI);
        const y=t+(.202+extra+.021*side)*v-.087*swing;
        const x=side*(reach*(.9*v+.26*swing)+v**3*(.037*rip-.056*f));
        const z=.007+.031*swing+.008*side*sin(6*v+phase);
        const width=(u-.5)*(n(.011,.054,.104)+.002*k)*(1-v*v);
        const highlight=.69+.28*cos(phase+2*v)+.36*sin(PI*v);
        return [...at(x+side*width*.5,y-width*.81,z),highlight];
      },false);
    }
  }
  // Each colored band curls around the ocellus, narrowing near its lower tip.
  const bands=[
    [0x326431,.131,.168,.514],[0x788e2e,.117,.152,.521],[0x835a23,.104,.126,.519],
    [0x16a49d,.095,.117,.515],[0x28c4ad,.085,.106,.512],[0x183b9a,.076,.093,.507],
    [0x10337a,.066,.077,.503],[0x0b183c,.055,.064,.507],[0x061325,.047,.055,.502],
  ];
  for(let j=0;j<bands.length;j++){
    if(!high&&[1,3,5,7].includes(j))continue;
    const [tone,w,r,cy]=bands[j];
    grid(vane,tone,n(64,12,6),n(3,1,1),(u,v)=>{
      const a=tau*u,m=1-v;
      const cusp=cos(a)<0&&j>5?.018*cos(a)**12:0;
      const x=w*m*sin(a)*(1+.21*cos(a)),y=cy+(r*cos(a)+cusp)*m;
      const z=.052+.0043*j+.0037*v+.0011*cos(27*a)*m;
      return [...at(x,y,z),.82+.34*cos(j+a*2)+.12*cos(11*a)];
    });
  }
  if(!high)return;
  for(const side of sides)for(let j=0;j<59;j++){
    const angle=(j+.63)*PI/59;
    const path=Array.from({length:6},(_,k)=>{
      const t=k/5,a=angle+.16*t;
      return at(side*(.073+.078*t)*sin(a),.521+(.093+.109*t)*cos(a),.079-.018*t);
    });
    sweep(vane,j%3?0x806429:0x6eb752,path,[.00032,.001,.00014],5,3);
  }
}

// Independent faces at the girdle create alternating bands of reflection
// on the upper facets, keeping the flat table distinct from its gold bezel.
export function gemstone(h,tone,at,w,length,d,shape){
  const edges=[[0,.002],[.47,.09],[.84,.235],[1,shape],[.85,.65],[.53,.799],[0,1],
    [-.53,.799],[-.85,.65],[-1,shape],[-.84,.235],[-.47,.09]];
  const rings=[[.63,-.43],[1,0],[.923,.36],[.49,.96],[.025,1.02]];
  const vertex=(i,j)=>{
    const [s,z]=rings[j],[x,y]=edges[i%12];
    return at(x*s*w,(.5+s*(y-.5))*length,z*d);
  };
  for(let i=0;i<12;i++)for(let j=0;j<4;j++){
    h.grid(h.stone,tone,1,1,(u,v)=>{
      const p=vertex(i+u,j+v);
      const light=j===3?.78+.17*cos(i*3.7):.97+.61*sin(i*2.41+j*1.18)+.52*v;
      return [...p,light];
    },false);
  }
  h.jewel(h.stone,tone,at(0,length*.5,d),w*.063,length*.043,d*.046,6,3);
}

// These raised strips follow the same radius as their supporting goldwork.
// The central settings are framed by mirrored scrolls and engraved beads.
export function chase(h,at,level,count){
  const {id,sweep,grid,jewel,metal,stone}=h;
  const king=id==='K14',moon=id==='P15';
  const enamel=king?0x4a1018:moon?0x161b31:0x112a3a;
  const ruby=0x9e0e25,blue=0x153a80;
  const arc=(a,dy,depth=0)=>at(a,level(a)+dy,depth);
  const rim=(dy,depth,tone,radius)=>{
    const path=Array.from({length:121},(_,i)=>arc(tau*i/120,dy,depth));
    sweep(metal,tone,path,radius,120,5);
  };
  grid(metal,bronze,120,7,(u,v)=>{
    const a=tau*u;
    const strip=.133+.043*cos(a*count);
    return [...arc(a,.03+strip*v,.012+.016*sin(PI*v)),.69+.21*cos(a*count*4)];
  });
  grid(stone,enamel,120,2,(u,v)=>arc(tau*u,.034+.046*v,.031));
  rim(-.023,.004,bronze,.017);
  rim(-.016,.018,polish,.008);
  rim(.034,.031,gold,.0067);
  rim(.08,.031,gold,.0067);
  for(let i=0;i<count;i++){
    const a=i*tau/count;
    const b=a+PI/count;
    const prominent=i===0;
    const height=prominent?(moon?.56:king?.52:.45):moon?.34:king?.33:.241;
    const tip=level(a)+height;
    const wing=(k,y,d)=>at(a+k*PI/count,level(a)+y*height,.029+.056*y+d);
    for(const side of sides){
      const hook=king?[[.014,.2],[.412,.25],[.64,.43],[.71,.616],[.57,.771],[.47,.9],[.511,1.06]]:
        [[.032,.23],[.283,.244],[.524,.391],[.664,.557],[.63,.694],[.503,.812],[.331,.855],[.204,.77],[.245,.68],[.358,.65]];
      const spray=hook.map(([x,y])=>wing(side*x,y,-.017));
      sweep(metal,gold,spray,[.008,.022,.017,.012,.002],15,6);
      const edge=hook.map(([x,y])=>wing(side*(x-.022),y,.003));
      sweep(metal,polish,edge,[.003,.006,.004,.0008],15,4);
      const fold=[[.003,.273],[.165,.47],[.297,.622],[.28,.74],[.126,.88],[.087,.951],[.005,1.011]];
      const flame=fold.map(([x,y])=>wing(side*x,y,-.022));
      sweep(metal,bronze,flame,[.014,.024,.013,.002],14,5);
      sweep(metal,polish,fold.map(([x,y])=>wing(side*x,y,-.002)),[.004,.009,.006,.0004],14,5);
      const q=side*PI/count;
      for(let j=1;j<5;j++){
        const t=a+q*j/5;
        jewel(metal,polish,arc(t,.012,.028),.0075,.008,.0075,5,3);
      }
      if(prominent){
        const stem=[[.01,.05],[.104,.089],[.19,.146],[.22,.246],[.205,.346],[.157,.392],[.125,.368],[.138,.325]];
        sweep(metal,gold,stem.map(([x,y])=>at(a+side*x*1.95,level(a)+y,.064)),[.006,.021,.014,.01,.003],21,7);
        for(let j=0;j<7;j++){
          const angle=j*.231+.176;
          const x=.191*sin(angle),y=.078+.241*(1-cos(angle));
          jewel(metal,polish,at(a+side*x*1.99,level(a)+y,.085),.008,.009,.008,6,3);
        }
      }
    }
    const stoneAt=(x,y,z)=>at(a+2*x,tip-.161+y,.062+z+.043*y);
    gemstone(h,bronze,stoneAt,.036,.144,.021,.38);
    gemstone(h,king?ruby:blue,(x,y,z)=>stoneAt(x,y+.02,z+.012),.023,.091,.018,.4);
    jewel(metal,polish,at(a,tip-.009,.067),.009,.017,.011,6,4);
    const setting=arc(b,.055,.049);
    jewel(metal,gold,setting,.023,.023,.022,10,6);
    jewel(stone,king?ruby:moon?blue:0x087568,arc(b,.055,.061),.014,.014,.014,8,4);
    // Scalloped bridge over each adjoining pair of leaves.
    const bridge=[[0,.084],[.27,.14],[.63,.171],[.828,.244],[1,.295],[1.172,.244],[1.37,.171],[1.73,.14],[2,.084]];
    const lace=bridge.map(([t,y])=>at(a+t*PI/count,level(b)+y*(king?.91:moon?.96:.694),.023));
    sweep(metal,gold,lace,[.005,.016,.009,.017,.013,.007],18,5);
    jewel(stone,king?ruby:blue,lace[4],.011,.018,.011,6,4);
  }
}

export function tie(h){
  const {id,metal,stone,sweep,jewel}=h;
  const ash=id==='K16',bhima=id==='P14';
  const width=ash?.153:bhima?.184:.183;
  const rise=ash?-.037:bhima?.02:.055;
  const shift=ash?-.068:bhima?.081:-.027;
  const at=(a,y,r)=>[r*sin(a),1+rise+.051*cos(a)+y,-.264-.412*y+r*cos(a)+shift];
  for(let i=0;i<12;i++){
    const a=tau*i/12;
    const round=Array.from({length:9},(_,j)=>at(a+.199*sin(tau*j/8),.054+.036*cos(tau*j/8),width*.84));
    sweep(metal,gold,round,.006,9,4);
    jewel(stone,ash?0xbe291b:0x175195,at(a,.052,width*.858),.014,.021,.014,7,4);
  }
}
