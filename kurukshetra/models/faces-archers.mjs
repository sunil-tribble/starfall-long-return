// The archers have different parts, hairlines and weight distributions.
// Arjuna gathers the lengths into his chuda. Karna's fan out from the
// temples into the slipstream. The short fibers follow the same guides.
import {sides} from './faces-atelier.mjs';
import {hairlineY} from './faces-strands.mjs';

const {sin,cos,PI}=Math;

export function archerLocks(h) {
  const {id,hair,hairTone,n,sweep,surface,high,rand}=h;
  const loose=id==='K13';
  const part=loose?-.226:.056;
  const count=n(17,6,0);
  for(const side of sides){
    for(let i=0;i<count;i++){
      const q=(i+.34)/count;
      const a=part+(side*1.39-part)*q**1.12;
      const f=sin(q*1.44),g=cos(q*1.44);
      const wave=sin(3.47*i+side),lift=.029*wave+.021*rand();
      const [x,y,z]=surface(a,hairlineY(id,a)-.015+lift*.28);
      const rise=(loose?.084:.057)*sin(q*PI)+lift;
      const bend=(loose?.153:.121)*g+.034*wave;
      const path=[
        [x,y,z-.012],
        [x+side*(.01+.04*g),y+.044+.015*wave,z+.027+.019*g],
        [x*.91+side*bend*.67,y+.099+.043*g+lift,z+.062*g-.027*f],
        [side*(.317*f+bend*.86),.612+.307*g+rise,.231*g-.003*f+.026*wave],
        [side*(.399*f+.054*g),.581+.448*g+lift,.074*g-.038*f],
        [side*(.407*f+.067*g+.033*wave),.598+.392*g+lift,-.142-.051*f],
        [side*(loose?.451*f+.059*g:.34*f+.038*g),.555+g*.274+lift,-.317+.028*wave],
        [side*(loose?.438*f+.078*g:.181*f),.509+.208*g+lift,-.458+.027*wave],
        [side*(loose?.397*f:.097*f),loose?.223+.146*g:.647+.175*g,loose?-.734:-.431],
      ];
      const w=n(.037,.079,0)*(.834+.481*rand());
      const scale=[.001,w*.467,w*.84,w,w,.96*w,.893*w,w*.73,.001];
      sweep(hair,hairTone,path,scale,n(20,8,0),n(7,4,3),.71,true);
      if(!high)continue;
      for(let j=0;j<6;j++){
        const off=rand()-.5,twist=j+1.72*i;
        const strand=path.map(([xx,yy,zz],k)=>{
          const t=k/8,arc=sin(t*PI);
          const radius=scale[k]*(.71+.607*rand());
          const ripple=.023*sin(k*1.11+twist)*arc;
          const drift=ripple+radius+.026*arc*off;
          return [
            xx+side*(drift*f+off*.043*g)+.019*sin(1.83*k+twist)*arc,
            yy+drift*arc*g+.028*f*off,
            zz+drift*cos(t*PI)+ripple*.586,
          ];
        });
        h.fiber(strand,.0011+.0019*rand(),17,j%5?undefined:hairTone,.005+.008*rand());
      }
    }
    // Each tip leaves the body of the hair over the temple. Above the
    // ear the locks loop over the helix before trailing behind the neck.
    for(let j=0;j<n(9,3,0);j++){
      const v=j/n(8,2,1),b=1-v;
      const reach=loose?.256:.124;
      const x=.326+.078*v;
      const lift=.069*sin(j*4.347+side);
      const curl=[
        [.207,.683+.112*v,.203],[.283,.646+.142*v,.239],
        [x,.596+.131*v+lift,.168],[x+.069,.523+.121*v,.077],
        [x+.093,.528+.13*v+lift,-.046],
        [x+.082,.552+.131*v,-.221],
        [x+reach*.316,.504+.147*v+lift,-.392],
        [x+reach*.608,.315+.174*v+lift,-.572-.12*b],
        [x+reach,.166+.219*v,-.664-reach],
      ].map(([x,y,z],k)=>[side*x+.021*sin(k+j),y+.032*sin(9*v+1.44*k),z+.028*cos(k*1.63-j)]);
      const w=n(.019,.039,0)*(.67+.51*rand());
      sweep(hair,hairTone,curl,[.001,w,w,.83*w,.42*w,.001],n(18,8,0),n(5,3,3),.81,true);
      if(high)for(let i=0;i<5;i++){
        const thread=curl.map(([x,y,z],k)=>[
          x+.018*side+.025*sin(i+k),y+.025*cos(1.48*k+j+i),z+.027*sin(k+j+i),
        ]);
        h.fiber(thread,.0014+.0016*rand(),19,undefined,.008);
      }
    }
  }
  // The roots interleave at the part. The larger sweep runs away
  // from the part and back over the crown with a few low curling tips.
  const center=n(13,5,0);
  for(let j=0;j<center;j++){
    const q=(2*j+1)/center-1;
    const a=.401*q+part;
    const [x,y,z]=surface(a,hairlineY(id,a)-.022);
    const drift=loose?.078:.002;
    const lift=.019*sin(13*q)+.023*rand()-.033;
    const path=[
      [x,y,z-.012],
      [x+.013*q,y+.054,z+.039],
      [x+.031*q+drift*.5,y+.122+lift,.364-.056*q*q],
      [.169*q+drift*.37,.953+lift-.051*q*q,.291-.043*q*q],
      [.208*q+drift,1.016+lift-.061*q*q,.179],
      [.202*q+drift*.71,1.05+lift-.069*q*q,-.063],
      [.173*q,1.023+lift-.038*q*q,-.228],
      [.114*q,.886+lift,-.389],
      [.064*q,.76,-.433],
    ];
    const w=n(.039,.065,0)*(.91+.32*rand());
    sweep(hair,hairTone,path,[.001,.57*w,w,w,.92*w,.86*w,.77*w,.64*w,.001],n(22,8,0),n(8,4,3),.811,true);
    if(high)for(let k=0;k<8;k++){
      const shift=.042*(rand()-.5);
      const line=path.map(([x,y,z],i)=>[x+shift+.015*sin(k+i),
        y+.037*sin(PI*i/8)+.012*cos(i+k),z+.039*cos(i*PI/8)]);
      h.fiber(line,.0012+rand()*.0014,18,undefined,.01);
    }
  }
  if(!high)return;
  const stray=loose?
    [[-.124,.783,.294],[-.188,.823,.362],[-.263,.768,.361],[-.261,.642,.302],
      [-.315,.575,.278],[-.332,.488,.231],[-.297,.371,.208],[-.321,.324,.172]]:
    [[-.082,.795,.281],[-.146,.825,.357],[-.207,.733,.306],[-.186,.638,.318],
      [-.213,.522,.272],[-.241,.452,.264],[-.179,.392,.278],[-.138,.366,.302],[-.134,.331,.311]];
  for(let i=0;i<13;i++){
    const twist=rand()*PI,offset=(rand()-.5)*.025;
    const path=stray.map(([x,y,z],k)=>[x+offset+.009*sin(k+twist),y+.018*sin(.76*k+i),z+.012*sin(k+twist)]);
    h.fiber(path,.0007+.00138*rand(),23,undefined,.006);
  }
}
