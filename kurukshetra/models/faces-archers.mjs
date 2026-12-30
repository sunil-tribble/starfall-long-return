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
  const count=n(16,6,0);
  for(const side of sides){
    for(let i=0;i<count;i++){
      const q=(i+.34)/count;
      const a=part+(side*1.39-part)*q**1.12;
      const f=sin(q*1.44),g=cos(q*1.44);
      const wave=sin(3.47*i+side),lift=.029*wave+.021*rand();
      const [x,y,z]=surface(a,hairlineY(id,a)+.003+lift*.42);
      const rise=(loose?.092:.036)*sin(q*PI)+lift;
      const parting=(loose?.102:-.023)*g;
      const bend=(loose?.153:.121)*g+.034*wave;
      const path=[
        [x,y,z-.012],
        [x+side*(.007+.025*g),y+.048+.016*wave,z+.016+.009*g],
        [x*.91+side*bend*.67,y+.099+.043*g+lift,z+.062*g-.027*f],
        [side*(.317*f+bend*.86)+parting,.612+.307*g+rise+parting*side*.37,.231*g-.003*f+.026*wave],
        [side*(.399*f+.054*g)+parting*.64,.581+.448*g+lift+parting*.19,.074*g-.038*f],
        [side*(.407*f+.067*g+.033*wave),.598+.392*g+lift,-.142-.051*f],
        [side*(loose?.451*f+.059*g:.34*f+.038*g),.555+g*.274+lift,-.317+.028*wave],
        [side*(loose?.438*f+.078*g:.181*f),.509+.208*g+lift,-.458+.027*wave],
        [side*(loose?.397*f:.097*f),loose?.223+.146*g:.647+.175*g,loose?-.734:-.431],
      ];
      const w=n(.034,.079,0)*(.834+.481*rand());
      const scale=[.001,w*.467,w*.84,w,w,.96*w,.893*w,w*.73,.001];
      sweep(hair,hairTone,path,scale,n(20,8,0),n(7,4,3),.71,true);
      if(!high)continue;
      for(let j=0;j<5;j++){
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
    const [x,y,z]=surface(a,hairlineY(id,a)-.003+.008*sin(19*a));
    const drift=loose?.119:-.016;
    const lift=.019*sin(13*q)+.023*rand()+(loose?.019:-.049);
    const path=[
      [x,y,z-.012],
      [x+.013*q,y+.054,z+.016],
      [x+.031*q+drift*.5,y+.122+lift,.364-.056*q*q],
      [.169*q+drift*.37,.953+lift-.051*q*q,.291-.043*q*q],
      [.208*q+drift,1.016+lift-.061*q*q,.179],
      [.202*q+drift*.71,1.05+lift-.069*q*q,-.063],
      [.173*q,1.023+lift-.038*q*q,-.228],
      [.114*q,(loose?.886:.978)+lift,-.389],
      [.064*q,.76,-.433],
    ];
    const w=n(.035,.065,0)*(.91+.32*rand());
    sweep(hair,hairTone,path,[.001,.57*w,w,w,.92*w,.86*w,.77*w,.64*w,.001],n(22,8,0),n(8,4,3),.811,true);
    if(high)for(let k=0;k<5;k++){
      const shift=.042*(rand()-.5);
      const line=path.map(([x,y,z],i)=>[x+shift+.015*sin(k+i),
        y+.037*sin(PI*i/8)+.012*cos(i+k),z+.039*cos(i*PI/8)]);
      h.fiber(line,.0012+rand()*.0014,18,undefined,.01);
    }
  }
  if(!high)return;
  // A handful of partially released locks vary the silhouette. Karna's
  // break into the wind while Arjuna's follow the tension of the tie.
  const ringlets=loose?[
    [[-.074,.766,.283],[-.026,.92,.392],[.169,1.078,.332],[.377,1.061,.19],[.498,.893,.094],[.398,.743,.015],[.429,.628,-.12],[.572,.627,-.213],[.682,.713,-.341],[.691,.781,-.52]],
    [[.091,.769,.29],[.26,.864,.334],[.416,.841,.236],[.531,.688,.117],[.496,.511,-.036],[.607,.431,-.194],[.768,.511,-.267],[.785,.566,-.518]],
    [[-.202,.724,.217],[-.349,.758,.274],[-.428,.679,.198],[-.41,.502,.037],[-.521,.439,-.11],[-.633,.484,-.214],[-.694,.626,-.358],[-.587,.716,-.494]],
    [[-.118,.769,.298],[-.104,.841,.378],[-.131,.807,.401],[-.219,.733,.327],[-.271,.581,.278],[-.265,.492,.227],[-.296,.361,.149]],
  ]:[
    [[.036,.718,.303],[.163,.843,.381],[.309,.861,.359],[.362,.779,.241],[.315,.636,.197],[.335,.556,.125],[.441,.522,.082],[.51,.589,-.067],[.481,.702,-.188]],
    [[-.106,.739,.265],[-.215,.836,.324],[-.334,.791,.277],[-.36,.66,.197],[-.335,.524,.176],[-.405,.426,.088],[-.487,.465,-.055]],
    [[.113,.768,.258],[.184,.811,.354],[.241,.721,.312],[.247,.641,.29],[.276,.553,.216],[.252,.435,.249],[.232,.398,.232]],
  ];
  for(let j=0;j<ringlets.length;j++){
    const path=ringlets[j],w=loose?.022:.012;
    sweep(hair,hairTone,path,[.001,.79*w,w,w*.66,w*.19,.0002],23,5,.77,true);
    for(let k=0;k<6;k++){
      const phase=rand()*2*PI,r=.009+.021*rand();
      const p=path.map(([x,y,z],i)=>[x+r*cos(phase+i*.83),y+r*sin(phase+i*.71),z+r*cos(phase+.87*i)]);
      h.fiber(p,.0012+rand()*.0013,21,k%4?undefined:hairTone,.009);
    }
  }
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

// Arjuna's upper lengths gather through the blue-and-gold chuda. The
// loose ends arch up from the tie, diverge and settle behind his shoulders.
export function ponytail(h){
  const {hair,hairTone,rand,n,sweep,high}=h;
  const count=n(19,7,4);
  for(let i=0;i<count;i++){
    const a=i*2*PI/count;
    const r=n(i%3?.038:.017,.078,.113)*(.87+rand()*.31);
    const length=.998+.196*sin(2*a)+.137*rand();
    const path=Array.from({length:11},(_,j)=>{
      const t=j/10;
      const wave=.057*sin(9*t+3*a)*t;
      const spread=.062+.114*sin(PI*t)+.126*t;
      const x=spread*sin(a+.74*t)-.286*t*t+wave;
      const y=1.051+.167*sin(PI*t)-.408*t*t+spread*cos(a)*.758+.097*t*cos(10*t+a);
      const z=-.386-length*t+.047*cos(a*4+t*7);
      return [x,y,z];
    });
    sweep(hair,hairTone,path,[.009,r,.99*r,r*.79,r*.52,r*.27,.0001],n(21,8,4),n(6,4,3),.88,true);
    if(!high)continue;
    for(let k=0;k<3;k++){
      const phase=k+rand();
      const fiber=path.map(([x,y,z],j)=>{
        const t=j/10;
        return [x+.041*sin(a)+.084*t*sin(j+phase),y+.042*cos(a)+.093*t*cos(j+phase+a),z-.067*t];
      });
      h.fiber(fiber,.0011+.0014*rand(),19,undefined,.013);
    }
  }
}
