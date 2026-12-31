import {group,vec,pi,tau,sin,cos} from './armor-forge.mjs';

const T=globalThis.THREE;

// Kalinga's black horns are grown in sections. The moulding and the horn
// share one transported frame so the narrow gold cuffs never float off a bend.
export function ram(h,F,halves){
  const {n,high,mid,range,strip,iron,brass,armor,gold,thread,panel}=F;
  // Curl up and inward before the raised pauldron passes under the tip.
  const path=[[.297,.792,-.084],[.588,1.181,-.096],[.987,1.238,-.117],
    [1.28,1.056,-.013],[1.308,.793,.124],[1.147,.693,.19],[.963,.828,.215]];
  const blade=[[0,.636,.554],[.133,.772,.446],[.106,1.044,.384],
    [0,1.465,.334],[-.106,1.044,.384],[-.133,.772,.446]];
  panel(h,iron,blade,.113,.108);
  if(mid){
    panel(h,armor,[[0,.702,.606],[.077,1.018,.471],[0,1.398,.354],[-.077,1.018,.471]],.039,.021);
    thread(h,gold,[[0,.686,.613],[0,.977,.521],[0,1.414,.371]],.007,11);
  }
  const curve=new T.CatmullRomCurve3(path.map(vec));
  const count=n(16,9,6),steps=n(16,7,4);
  const frame=curve.computeFrenetFrames(count,false);
  const radius=t=>.222*(1-t**1.89)+.004;
  function section(t,w){
    const o=curve.getPointAt(t),i=Math.min(count-1,Math.floor(t*count));
    const x=frame.normals[i].clone().lerp(frame.normals[i+1],t*count-i).normalize();
    const z=curve.getTangentAt(t).cross(x).normalize();
    return range(steps,j=>{
      const a=tau*j/steps+.57*t,r=w*radius(t)*(1+.033*cos(4*a+.263*t));
      return o.clone().addScaledVector(x,r*cos(a)).addScaledVector(z,r*sin(a)).toArray();
    });
  }
  for(const half of halves){
    if(!high)strip(half,iron,range(count+1,(_,t)=>section(t,1)),true,true);
    if(!mid)continue;
    for(let j=0;j<count;j++){
      const slice=(t,r)=>section((j+t)/count,r);
      if(high){
        const rib=strip(half,j===0?armor:iron,[slice(0,.922),slice(.12,1.005),slice(.29,1.03),
          slice(.914,1.004),slice(1,.922)],true);
        rib.userData.band=steps;
        rib.userData.rims=[27,185,167,106,31];
      }
      if(!j||j===2||high&&j<count-2){
        strip(half,j<3?brass:F.steel,[slice(.051,.99),slice(.12,1.026),slice(j<3?.384:.197,1.039)],true);
      }
    }
    const flare=[[.052,.679,.498],[.278,.739,.398],[.513,.857,.113],[.788,1.04,.071],
      [.477,1.016,.263],[.214,.953,.348]];
    panel(half,armor,flare,.054,.065);
    thread(half,brass,flare.slice(0,4),.013,12);
    if(high){
      thread(half,gold,flare.slice(3),.009,9);
      panel(half,iron,[[.123,.728,.499],[.327,.775,.409],[.693,1.012,.139],[.4,.952,.33]],.024,.071);
      F.horn(half,iron,[[.38,.596,-.011],[.527,.722,-.014],[.778,.766,.035]],[.116,.074,.001],11,8);
    }
  }
}

// A bundle rises out of the socket, rolls over the crown and tears
// away in the wind. Shape the free ends individually in side elevation
// (height, distance aft). Shorter locks curl back over the falling mass.
const plume=[
  [[.13,.89],[-.17,1.19],[-.33,1.51],[-.28,1.82],[-.43,2.13],[-.65,2.24]],
  [[.21,.96],[-.12,1.36],[-.45,1.58],[-.69,1.94],[-.91,2.35],[-.84,2.66]],
  [[.36,.91],[.23,1.49],[-.22,1.93],[-.79,2.11],[-1.13,2.41],[-1.17,2.76]],
  [[.23,1.02],[-.07,1.58],[-.59,1.88],[-.78,2.18],[-1.07,2.23],[-1.29,2.09]],
  [[.48,1.07],[.17,1.51],[-.16,1.81],[-.52,2.27],[-.52,2.66],[-.32,2.86]],
  [[.39,1.11],[.17,1.42],[-.21,1.94],[-.29,2.28],[-.51,2.61],[-.77,2.73]],
  [[.52,1.09],[.11,1.43],[.01,1.99],[-.34,2.16],[-.81,2.38],[-.94,2.27]],
  [[.59,1.08],[.33,1.48],[.28,1.89],[-.11,2.28],[-.31,2.56],[-.21,2.97]],
  [[.64,.94],[.52,1.37],[.12,1.76],[.08,2.18],[-.27,2.48],[-.38,2.71]],
  [[.71,.87],[.65,1.36],[.44,1.74],[.45,2.06],[.32,2.26],[.09,2.41]],
  [[.77,.94],[.41,1.49],[.39,1.76],[.15,2.03],[.11,2.48],[-.06,2.71]],
  [[.81,.79],[.72,1.09],[.62,1.34],[.63,1.59],[.61,1.82],[.44,1.98]],
];

function horsehair(lock,a,r,lift,fan){
  const wave=lock*2.31;
  const path=[[.044*fan,-.013,.048*lift],
    [.108*fan,.31+.157*lift,-.134+.071*lift],
    [.179*fan+.08,.48+.299*lift,-.512+.091*lift]];
  for(const [j,[y,z]] of plume[lock].entries()){
    const t=(j+1)/plume[lock].length;
    path.push([.185+.456*t+.245*fan+.107*sin(wave+6.3*t),y,-z]);
  }
  const loose=path.map(([x,y,z],j)=>{
    const t=j/(path.length-1);
    // The undercoat follows the guide. Wisps peel off, cross back
    // through the lock, then split to leave a ragged terminal fringe.
    const spread=(.021+.218*sin(t*pi)+.237*t*t)*r**1.72;
    return vec([x+spread*cos(a+7*t),y+spread*sin(a+8*t),z+spread*sin(3*a+5*t)]);
  });
  return loose.map((p,j)=>{
    if(!j||j===loose.length-1)return p;
    return p.clone().lerp(loose[j-1].clone().add(loose[j+1]).multiplyScalar(.5),.4);
  });
}

function mane(crest,F){
  const {n,range,high}=F;
  const bundles=n(plume.length,8,3),fibres=high?8:1,length=n(26,8,5);
  const pigments=[0x102263,0x142d86,0x1e409f,0x224db2].map(color=>F.mat(color,.051,high?.634:.483));
  // Comb into distinct locks before fanning the ends. The free length
  // keeps moving aft as it falls, even when viewed past the guard's shield.
  for(let lock=0;lock<bundles;lock++){
    const lift=2*lock/(bundles-1)-1;
    const fan=.25*sin(2.4*lock+.42)+.58*lift,wave=cos(lock*4.29);
    for(let k=0;k<fibres;k++){
      const a=2.4*k+lock*.71,r=(k+.25)/fibres;
      const x=fan+.119*r*sin(a),y=lift+.139*r*cos(a);
      const breakaway=.167*r*sin(5.12*a),flick=.075*wave+.092*r*cos(4.16*a);
      const reach=.122*fan+.149*wave+breakaway;
      const curve=new T.CatmullRomCurve3(high?horsehair(lock,a,r,lift,fan):[
        [.048*x,-.013,.052*y],
        [.103*x,.267+.125*y,-.197],
        [.128*x+.057,.492+.233*y,-.676-.053*y],
        [.156*x+.183,.435+.314*y,-1.152-.083*y],
        [.204*x+.328,.137+.366*y+.017*wave,-1.677-.097*y],
        [.257*x+.481,-.272+.371*y+.60*flick,-2.194-.141*y+.38*reach],
        [.298*x+.643+breakaway,-.566+.388*y+flick,-2.778-.195*y+reach],
      ].map(vec));
      const width=high?.103*(1-r)**1.51+.004:F.mid?.115:.206;
      const across=high?new T.Vector3(1,0,0):null;
      const rows=range(length+1,(_,t)=>{
        const axis=curve.getTangent(t),center=curve.getPoint(t);
        const angle=high?a*.854+t*(2.28+wave)+.37*sin(8*t+lock):a*.921+t*(1.04+flick*2);
        // Carry the cross section through the curl, including the point
        // where a turned-back tip runs parallel to its original axis.
        const cross=high?across.addScaledVector(axis,-across.dot(axis)).normalize().clone().applyAxisAngle(axis,angle):
          new T.Vector3(cos(angle),sin(angle),.217).cross(axis).normalize();
        const normal=cross.clone().cross(axis);
        const w=high?width*(.286+.909*sin(t*pi)**.7)*(1+.16*sin(a+16*t))*(1-.99*t**3):
          width*(.733+.446*sin(t*pi))*(1-.996*t**3);
        return range(high?3:2,(_,v)=>center.clone().addScaledVector(cross,w*(2*v-1))
          .addScaledVector(normal,w*.57*sin(pi*v)).toArray());
      });
      const ribbon=F.strip(crest,pigments[(lock+3*k)%4],rows);
      if(!high)continue;
      // A cool highlight crosses the bend, then dies out into indigo
      // tips. Vary its travel slightly to keep a soft edge across locks.
      const tint=new Float32Array(rows.length*9);
      for(let j=0;j<rows.length;j++){
        const t=j/length,shine=Math.exp(-((t-.264-.083*sin(a))**2)/.021);
        const tone=(.27+.337*sin(t*2.597)+.59*shine)*(.82+.23*lift+.19*sin(13*t+a));
        for(let v=0;v<3;v++){
          const f=tone*(v===1?1.13:.549);
          tint.set([f*(.731+.48*shine),f,f*1.142],j*9+v*3);
        }
      }
      ribbon.geometry.setAttribute('color',new T.BufferAttribute(tint,3));
    }
  }
}

export function guard(h,F,halves){
  const {mid,high,brass,gold,blue,light,thread,range}=F;
  const mount=group(h,[0,1.063,-.088],[-.346,0,0]);
  F.shell(mount,gold,[[-.063,.175],[.011,.161],[.039,.131],[.122,.108],[.146,.118]],F.n(22,10,5));
  const crest=group(mount,[0,.116,0],undefined,true);
  crest.userData.rankRole='plume';
  // Compensate for the socket tilt once, at the pin. All locks then swing
  // as a single batch in the same pivot as the formation's baked motion.
  mane(group(crest,undefined,[.346,.453,0]),F);
  for(const half of halves){
    const gilded=group(half,[0,.753,.499],[-.335,0,0]);
    const outline=[[0,0,0],[.161,.173,.006],[.167,.342,.018],[.077,.547,.028],[0,.728,.038]];
    const inside=[[0,.072,0],[.116,.21,.009],[.114,.324,.012],[.067,.455,.021],[0,.612,.027]];
    if(mid){
      const outer=new T.CatmullRomCurve3(outline.map(vec)),inner=new T.CatmullRomCurve3(inside.map(vec));
      // The openwork crest has an actual hole and a rolled return along
      // both sides, so the blue horsehair shows through in profile.
      const rails=range(high?21:9,(_,t)=>{
        const a=outer.getPoint(t),b=inner.getPoint(t);
        return [[0,-.042],[0,0],[.24,.021],[.78,.016],[1,0],[1,-.042]].map(([v,d])=>{
          const p=a.clone().lerp(b,v);p.z+=d;return p.toArray();
        });
      });
      F.strip(gilded,gold,rails,true);
      if(high){
        thread(gilded,light,rails.map(r=>r[1]),.006,21);
        thread(gilded,brass,rails.map(r=>r[4]),.008,21);
        for(let j=3;j<16;j+=3)F.stud(gilded,light,rails[j][2],.012);
      }
      const leaf=[[.042,.739,.476],[.227,.773,.42],[.353,.906,.243],[.194,.881,.369]];
      F.panel(half,gold,leaf,.029,.031);
      thread(half,brass,leaf.slice(0,3),.008,8);
    }else F.strip(gilded,gold,[outline,inside]);
  }
  F.leaf(h,blue,[0,.813,.483],.365,.061,0,-.044,high);
  F.seal(h,[0,.813,.524],.092);
  return (time,move,attack)=>{
    crest.rotation.x=.079*cos(3.63*time)+.136*move*sin(9.58*time-.71)-.027*attack;
    crest.rotation.y=.084*sin(2.36*time)+.088*move*cos(9.58*time)-.153*attack;
    crest.rotation.z=.035*sin(4.16*time)-.087*attack;
  };
}

export function archer(h,F,halves){
  const {n,mid,high,panel,gold,ivory,brass,blue,thread}=F;
  for(const half of halves){
    const wing=group(half,[.377,.662,.093],[0,1.096,-.139]);
    // The primary flight feathers break upwards while the last sweeps
    // below the ear. Their inset flutes follow the length of the vanes.
    for(let j=0;j<n(5,4,3);j++){
      const length=[1.18,1.339,1.149,.976,.814][j];
      const quill=group(wing,[.012*j,.022*j,.067-j*.029],[0,0,-.562-j*n(.344,.459,.688)]);
      const edge=[[0,0],[-.111,.196],[-.112,.436],[-.06,.661*length],[.038,length],
        [.115,.65*length],[.122,.469],[.125,.242]].map(([x,y])=>[x,y,-.077*y*y]);
      const pigment=j===0?blue:ivory;
      panel(quill,pigment,edge,.061,.043);
      if(!mid)continue;
      thread(quill,gold,edge.slice(0,5),.011,n(12,5));
      if(!high)continue;
      const spine=[[0,.125,.034],[.009,.364,.059],[.018,.63*length,.041],edge[4]];
      thread(quill,brass,spine,.008,12);
      for(let i=0;i<3;i++){
        const y=length*(.274+.097*i);
        thread(quill,F.steel,[[.009,y,.069],[.064,y+.041,.049],[.094,y+.109,.026]],.004,4);
      }
      thread(quill,gold,[edge[4],edge[5],edge[6]],.006,6);
    }
    F.seal(wing,[0,.027,.091],.091);
  }
  const peak=group(h,[0,.661,.51],[-.65,0,0]);
  const edge=[[0,0],[.172,.274],[.117,.452],[0,.934],[-.117,.452],[-.172,.274]];
  panel(peak,gold,edge,.055,.066);
  if(mid){
    F.leaf(peak,blue,[0,.047,.046],.604,.112,0,-.029,true);
    F.leaf(peak,ivory,[0,.121,.103],.434,.044,0,-.03);
    F.seal(peak,[0,.158,.111],.065);
  }
}

export function conch(h,F,halves){
  const {n,high,mid,range,gold,ivory,brass,thread,rod,orb}=F;
  F.seal(h,[0,.759,.484],.083);
  for(const half of halves){
    const spiral=group(half,[.426,.482,.026],[0,1.301,0]);
    orb(spiral,brass,[0,0,0],.187,.199,.074,n(18,9,5));
    if(mid){
      orb(spiral,ivory,[0,0,.036],.155,.165,.061,n(16,8));
      thread(spiral,gold,range(n(44,17),(_,u)=>[.147*u*cos(13*u),.159*u*sin(13*u),.104-.041*u*u]),.011,n(44,17));
      if(high){
        F.rosette(spiral,[0,0,.104],.042);
        F.ring(spiral,brass,[0,0,.035],.171,.013,undefined,27);
        for(let i=0;i<16;i++){
          const a=i*pi/8;
          F.stud(spiral,i%2?gold:F.energy,[.169*cos(a),.169*sin(a),.051],.012);
        }
      }
      thread(half,gold,[[.023,.778,.486],[.233,.883,.352],[.337,.823,.232],[.433,.586,.153]],.016,n(15,6));
      for(let i=0;i<n(5,2);i++){
        const path=[[.161,.442,-.238],[.174+.043*i,.27,-.319],
          [.348-.058*i,.033,-.421],[.368-.073*i,-.507-.111*sin(i),-.68-.064*i]];
        F.horn(half,i%2?F.dark:F.iron,path,[.101,.079,.058,.016],n(15,5),n(8,4));
        if(high){
          const cable=new T.CatmullRomCurve3(path.map(vec));
          for(let j=0;j<7;j++){
            const t=.21+.089*j+.04*sin(i);
            const r=.082-.054*t;
            rod(half,j===3?brass:F.steel,cable.getPoint(t).toArray(),cable.getPoint(t+.021).toArray(),r,r,8);
          }
        }
      }
    }
    const arch=[[.063,.808,.452],[.196,1.051,.216],[.235,1.156,-.189],[.298,1.049,-.644],[.373,.781,-.816]];
    const rail=(w,t)=>[arch[t][0]+w*(t?1:.41),arch[t][1]-(t?0:.013),arch[t][2]];
    const end=arch.at(-1);
    thread(half,gold,arch,.027,n(24,11,5));
    if(high){
      thread(half,brass,arch.map((_,j)=>rail(.071,j)),.018,24);
      for(let i=1;i<4;i++)rod(half,gold,rail(-.027,i),rail(.097,i),.036,.032,9);
    }
    orb(half,brass,end,.063,.063,.063,n(12,6,4));
    if(mid){
      rod(half,gold,end,[.373,.459,-.816],.009);
      for(let j=0;j<3;j++)orb(half,j===1?F.lens:gold,[.373,.69-j*.112,-.816],.044,.061,.044,n(9,5));
    }
  }
}
