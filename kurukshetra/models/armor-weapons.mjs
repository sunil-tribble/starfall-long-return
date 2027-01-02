import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {sweep,ferrule} from './armor-weapon-forge.mjs';
import {broadhead} from './armor-weapon-bows.mjs';
export {bow,arrow} from './armor-weapon-bows.mjs';
export {blade as sword} from './armor-arsenal.mjs';
export {gada,spear} from './armor-weapon-hafts.mjs';
import {orbitals} from './armor-insignia.mjs';

// Dhal with concentric raised borders and an inset field on a spherical cap.
export function shield(g,F){
  const {id,n,high,mid,blue,ivory,gold,light,brass,leather,energy,hem,
    ring,orb,stud,shell,leaf,lotus,thread,rod,seal}=F;
  const royal=id==='P15';
  // A casting's own fist reaches further into the bowl.
  const d=group(g,[0,0,F.bare==='rank'?.53:.371]);
  if(!royal)d.userData.rankShield=true;
  const bowl=group(d,[0,0,0],[pi/2,0,0]);
  shell(bowl,brass,[[-.16,1.428],[-.151,1.485],[-.095,1.527],[.099,1.527],[.137,1.47],[.108,1.294]],n(64,28,12));
  shell(bowl,blue,[[.067,1.36],[.114,1.349],[.176,1.16],[.249,.753],[.285,.394],[.302,.01]],n(64,28,12));
  ring(d,gold,[0,0,.114],1.47,.056);
  ring(d,gold,[0,0,.129],1.325,.035);
  if(mid){
    ring(d,gold,[0,0,-.148],1.461,.036);
    ring(d,royal?hem:energy,[0,0,-.012],1.535,.038);
    ring(d,light,[0,0,.144],1.388,.009);
    ring(d,light,[0,0,.153],1.295,.009);
    for(let i=0;i<n(48,16,8);i++){
      const h=group(d,[0,0,0],[0,0,i*tau/n(48,16,8)]);
      stud(h,light,[0,1.427,.151],.034);
      if(high){
        thread(h,gold,[[-.054,1.391,.146],[.013,1.46,.147],[.089,1.395,.144]],.012,4);
        rod(h,brass,[0,1.536,-.136],[0,1.536,.106],.012);
      }
    }
    for(const s of sides)rod(g,leather,[0,.167*s,0],[0,.5*s,.258],.062);
    rod(g,leather,[0,-.25,0],[0,.25,0],.072);
  }
  if(!royal){
    for(let i=0;i<8;i++){
      const h=group(d,[0,0,0],[0,0,(i+.5)*pi/4]);
      leaf(h,gold,[0,.209,.291],1.103,.259,0,-.148);
      leaf(h,ivory,[0,.291,.338],.953,.205,0,-.183,true);
      if(high){
        leaf(h,brass,[0,.441,.428],.605,.083,0,-.124);
        // Chase the gaps between bosses. Each return is on the
        // spherical cap, below the edge of the gilded lotus.
        const fan=group(h,undefined,[0,0,pi/8]);
        for(const d of sides){
          thread(fan,gold,[[0,1.251,.173],[.173*d,1.191,.187],[.227*d,1.091,.205],
            [.131*d,1.117,.203],[.156*d,1.156,.198]],.011,14);
          thread(h,light,[[.043*d,.546,.457],[.091*d,.863,.388],[.038*d,1.149,.267]],.009,8);
          for(let j=0;j<4;j++)stud(h,light,[.153*d,.658+.061*j,.418-.016*j],.016);
        }
        leaf(fan,gold,[0,1.079,.201],.192,.035,0,-.032);
        for(const s of sides){
          thread(h,gold,[[.05*s,.538,.418],[.142*s,.752,.381],[.077*s,.988,.3],[0,1.169,.194]],.012);
          stud(h,brass,[.146*s,.808,.366],.026);
        }
      }
      if(mid)leaf(h,gold,[0,.761,.239],.521,.054,.377,-.074);
    }
    for(let i=0;i<5;i++){
      const q=i===4?0:.827,r=i===4?.344:.203;
      const h=group(d,[q*cos(i*pi/2),q*sin(i*pi/2),i===4?.394:.287]);
      orb(h,brass,[0,0,0],r*1.117,r*1.117,r*.518);
      orb(h,gold,[0,0,.025],r,r,r*.718,n(20,9,6));
      if(mid)ring(h,light,[0,0,r*.364],r*.907,.019);
      if(high){
        for(let j=0;j<16;j++)stud(h,light,[r*cos(j*pi/8),r*sin(j*pi/8),.054],.026);
        ring(h,brass,[0,0,r*.653+.024],r*.397,.009,undefined,19);
        ring(h,light,[0,0,r*.517+.024],r*.687,.008,undefined,23);
        for(let j=0;j<14;j++){
          const a=j*tau/14;
          rod(h,j%2?light:brass,[.412*r*sin(a),.412*r*cos(a),r*.659+.024],
            [.677*r*sin(a-.17),.677*r*cos(a-.17),r*.536+.024],.007,.009,5);
        }
      }
    }
  }else{
    // Hammered lunar relief under the bezel, with darker basins and bright
    // crater rims. Pigment lives on the vertices and survives the field bake.
    const moon=orb(d,ivory,[0,.105,.281],.854,.854,.169,n(74,16,6));
    if(high){
      const geo=moon.geometry, p=geo.attributes.position, colors=new Float32Array(p.count*3);
      const basins=[[-.52,.36,.26],[-.24,.43,.31],[.266,.275,.263],[.542,.102,.231],[.714,.369,.087],
        [.028,.154,.144],[-.061,-.237,.116],[-.722,-.164,.185],[-.557,-.117,.129],[.337,-.247,.099]];
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
        const dust=sin(98*x+61*y)*sin(23*x-106*y)*cos(68*x+127*y);
        let level=.93+dust*.17;
        for(const [a,b,r] of basins){
          const q=Math.hypot(a-x,b-y)/r+.146*sin(21*x-16*y)+dust*.17;
          if(q<.918)level*=.52+.27*q;
          else if(q<1.09)level*=1.156;
        }
        colors.set([level,level,level*1.041],i*3);
        if(z>0)p.setZ(i,z+.113*(level-.97));
      }
      geo.setAttribute('color',new globalThis.THREE.BufferAttribute(colors,3));
      geo.computeVertexNormals();
    }
    ring(d,gold,[0,.105,.271],.856,.048);
    for(let i=-5;i<=5;i++){
      const h=group(d,[0,0,0],[0,0,i*.369]);
      const x=Math.abs(i)%4;
      if(x===0||!mid)orb(h,hem,[0,1.114,.202],.127,.127,.034);
      else{
        const a=[];
        for(let j=0;j<11;j++){
          const t=pi*j/10;
          a.push([sin(t)*.122,1.121+.122*cos(t),.208]);
        }
        for(let j=9;j>0;j--){
          const t=pi*j/10;
          a.push([sin(t)*(.111-x*.065),1.121+.122*cos(t),.215]);
        }
        h.scale.x=i>0?-1:1;
        // Each crescent gets its own curved section so its center remains open.
        const rim=F.range(11,j=>[a[j],a[(20-j)%20]]);
        F.strip(h,gold,rim);
      }
    }
    lotus(d,[0,-1.235,.359],.911);
    seal(d,[0,-1.04,.42],.134);
  }
  return d;
}

export function quiver(g,F){
  const {K,n,mid,high,elder,solar,gold,brass,light,dark,iron,armor,blue,ivory,steel,energy,
    rod,ring,shell,seal,lotus,leaf,panel,thread,stud}=F;
  const h=group(g,[-.286,1.711,-.701],[.147,pi,-.407]);
  shell(h,solar?iron:K?steel:blue,[[-1.272,.195],[-1.071,.267],[.871,.353],[1.039,.364]],n(24,12,6));
  rod(h,dark,[0,1.021,0],[0,1.058,0],.35);
  for(const y of [-1.051,.762,1.027]){
    const r=y<0?.28:.373;
    rod(h,gold,[0,y-.046,0],[0,y+.046,0],r);
    if(high)ring(h,light,[0,y,0],r,.014,[pi/2,0,0],20);
  }
  if(mid){
    panel(h,armor,[[-.346,.682,.158],[0,.737,.356],[.346,.682,.158],[.209,-.719,.16],[0,-1.112,.292],[-.209,-.719,.16]],.141);
    if(K)seal(h,[0,.314,.431],.102,'sun');
    else lotus(h,[0,.024,.423],.418);
    for(const s of sides)rod(h,gold,[s*.212,-.901,.205],[s*.291,.587,.207],.024);
  }
  if(high){
    for(const s of sides){
      const q=group(h,[0,0,0],[0,s*.848,0]);
      panel(q,armor,[[-.168,-.914,.217],[.019,-1.037,.261],[.174,-.893,.213],[.309,.624,.176],[.017,.364,.358],[-.26,.641,.196]],.083);
      thread(q,brass,[[-.138,-.811,.252],[.007,-.912,.294],[.151,-.798,.251]],.02);
      leaf(q,gold,[.009,-.719,.346],.789,.103,0,.081,true);
    }
    for(let i=0;i<18;i++){
      const a=i*tau/18;
      stud(h,light,[.372*sin(a),.784,.372*cos(a)],.028);
    }
  }
  const feather=F.mat(solar?0xbf3316:elder?0xe5ddbf:K?0x852228:!F.device||F.id==='P13'?0x13c7dc:0x3075a8,.021,.686);
  for(let i=0;i<n(13,8,5);i++){
    const a=group(h,undefined,[0,i*2.4,0]), r=i%4?.249:.103, y=1.771+.238*sin(i*14)+i*.024;
    const shaft=group(a,[r,.952,0],[.05*sin(11*i),0,-r*(.426+.156*cos(i))]);
    rod(shaft,brass,[0,0,0],[0,y-.976,0],.029);
    const nock=group(shaft,[0,y-.976,0]);
    if(!high){
      rod(nock,i%3?feather:ivory,[0,-.39,0],[0,-.034,0],.05,.043);
      continue;
    }
    for(const s of sides)rod(nock,ivory,[.02*s,-.047,0],[.021*s,.035,0],.021,.012,6);
    rod(nock,i%5===0?energy:light,[0,-.493,0],[0,-.451,0],.033);
    for(let j=0;j<3;j++){
      const vane=group(nock,undefined,[0,j*tau/3,0]);
      const point=(u,v)=>[.016+v*(.013+.077*(1-u*u)+.004*sin(65*u)),.059*v*(1-u)-.116-.322*u,.019*u*v];
      F.strip(vane,j===0?ivory:feather,F.range(21,(_,u)=>[point(u,0),point(u,.46),point(u,1)]));
      for(let k=1;k<7;k++){
        const u=k/7;
        rod(vane,k===2?gold:F.leather,point(u,0),point(u-.098,.987),k===2?.008:.002,.002,4);
      }
    }
  }
}

// The bow is a pair of horizontal spring stacks. The cheeks clamp both
// guide tubes to the stock and the hairpins lead back to a common catch.
export function crossbow(g,F){
  const {high,mid,n,iron,steel,brass,gold,light,leather,dark}=F;
  const h=group(g,[0,.204,.511]),stock=group(h,undefined,[pi/2,0,0]);
  const support=group(g,[.203,-.061,.931],[-.294,0,.21]);
  F.rod(support,leather,[0,-.31,0],[0,.298,0],.079,.079,n(11,6,4));
  F.rod(support,brass,[0,.259,0],[-.183,.259,0],.078);
  F.rod(g,leather,[0,-.338,0],[0,.244,.029],.099,.094,n(12,6,4));
  sweep(stock,F,iron,[[-1.302,0,.19,.218,.166],[-1.144,0,.183,.187,.148],[-.637,0,.142,.119,.059],
    [-.348,0,.166,.247],[.266,0,.162,.263],[.858,0,.103,.136]],n(36,7));
  if(mid){
    for(const y of [-.279,.24])ferrule(support,F,y,.089,.036);
    for(const s of sides){
      const cheek=group(h,[.167*s,0,-.038],[0,s*pi/2,0]);
      F.panel(cheek,brass,[[-.311,.199],[.26,.226],[.306,.138],[.241,-.232],[-.256,-.233]],.022,.059);
      F.panel(cheek,iron,[[-.276,.177],[.234,.194],[.259,.122],[.218,-.2],[-.218,-.198]],.017,.005).position.z=.019;
      if(high){
        F.lotus(cheek,[0,-.133,.041],.267,brass,5);
        for(const v of sides)for(const r of sides)F.stud(cheek,light,[.197*v,.144*r,.039],.027);
        F.horn(h,brass,[[s*.049,-.166,-.397],[s*.046,-.415,-.293],[s*.042,-.364,-.11],[s*.042,-.123,-.076]],
          [.029,.023,.021,.039],19,7);
      }
    }
    if(high)F.horn(h,steel,[[0,-.168,-.247],[0,-.293,-.231],[0,-.332,-.312]],[.027,.033,.014],14,6);
  }
  const bolts=[];
  for(const side of sides){
    const rail=group(h,[0,.212*side,0]);
    F.rod(rail,steel,[0,0,-.4],[0,0,1.531],.081,.073,n(14,7,4));
    if(mid){
      const barrel=group(rail,undefined,[pi/2,0,0]);
      F.shell(barrel,iron,[[.671,.09],[.697,.107],[.826,.11],[.864,.114],[1.113,.112],[1.161,.087]],n(13,6));
      for(const z of [.381,.723,1.061,1.439])ferrule(barrel,F,z,.109,.036,brass);
      if(high)for(const s of sides)F.rod(rail,brass,[s*.078,0,.387],[s*.072,0,1.432],.009,.009,5);
    }
    const bolt=group(rail,[0,0,1.476],undefined,true);
    bolts.push(bolt);
    broadhead(group(bolt,undefined,[pi/2,0,0]),F,.117,.423);
    for(const x of sides){
      const limb=group(rail,[0,0,.904],[-pi/2,0,-pi/2]);limb.scale.y=x;
      const arm=[[0,0,.087,.163],[.452,-.043,.083,.142],[.948,-.349,.087,.118],
        [1.182,-.728,.071,.116],[1.24,-1.075,.059,.093]];
      const at=sweep(limb,F,iron,arm,n(31,8));
      F.rod(limb,brass,[-1.075,1.24,-.122],[-1.075,1.24,.122],.104,.104,n(16,7,4));
      F.thread(limb,dark,[[-1.281,0,0],[-1.075,1.24,0]],.012);
      if(!mid)continue;
      for(const y of high?[.176,.479,1.079]:[.213]){
        const [cx,w,d]=at(y);
        const collar=group(limb,[cx,y,0],[0,0,Math.atan((at(y-.01)[0]-at(y+.01)[0])/.02)]);
        sweep(collar,F,brass,[[-.065,0,w+.028,d+.021],[0,0,w+.043,d+.031],[.065,0,w+.028,d+.021]],high?4:1);
        if(high)for(const z of sides)F.stud(collar,light,[0,0,z*(d+.031)],.032);
      }
      if(high){
        const axle=group(limb,[-1.075,1.24,0]);
        for(const z of sides){
          F.ring(axle,gold,[0,0,z*.118],.097,.014,undefined,16);
          F.rod(axle,dark,[0,0,z*.121],[0,0,z*.134],.069,.06,8);
          F.rod(axle,steel,[0,0,z*.131],[0,0,z*.144],.042,.038,6);
        }
        for(let j=0;j<7;j++){
          const y=.536+.066*j,[cx,w]=at(y);
          F.stud(limb,brass,[cx+w,y,0],.019);
        }
      }
    }
  }
  return (left,attack)=>{
    left.position.copy(support.position).applyQuaternion(g.quaternion).add(g.position);
    left.quaternion.multiplyQuaternions(g.quaternion,support.quaternion);
    for(const bolt of bolts){
      bolt.position.z=1.476+.399*attack**4;
      bolt.scale.setScalar(Math.max(.001,1-attack**3));
    }
  };
}

export function mystic(g,F){
  const {id,mid,high,n,gold,brass,light,energy}=F;
  const h=group(g,[0,.69,0],undefined,true);
  const royal=id==='K16',healer=id==='P05';
  orbitals(h,F);
  const fire=energy.clone();
  fire.color.set(healer?0x47faff:royal?0xff2508:0xff9b1d);
  fire.emissiveIntensity=4.7;
  const radius=royal?.173:healer?.097:.082;
  F.orb(h,fire,[0,0,0],radius,radius,radius,n(15,8,5));
  if(royal){
    for(let i=0;i<3;i++){
      const orbit=group(h,undefined,[i*.871,.14+i*1.15,-i*.73]);
      const r=.493+i*.081;
      F.ring(orbit,gold,[0,0,0],r,.017,undefined,n(44,15,8));
      if(high){
        F.ring(orbit,brass,[0,0,0],r-.037,.014);
        for(let j=0;j<27;j++){
          const a=j*tau/27;
          F.stud(orbit,j%3?light:fire,[(r-.018)*cos(a),(r-.018)*sin(a),0],.022);
        }
      }
    }
    return h;
  }
  const arms=healer&&high?5:3;
  for(let i=0;i<arms;i++){
    const arm=group(h,undefined,[.34*cos(3*i),i*.7,tau*i/arms]);
    if(healer){
      const chain=[[0,.082,0],[.036,.218,.019],[.139,.333,-.016],[.151,.464,.055]];
      for(let j=0;j<3;j++){
        F.rod(arm,j===0?fire:brass,chain[j],chain[j+1],j===0?.005:.018,.014,5);
        if(mid)F.orb(arm,j===0?energy:gold,chain[j+1],.037,.037,.037,n(7,4));
      }
      if(high)F.ring(arm,gold,chain[3],.069,.011);
    }else{
      const bolt=F.range(n(17,9,5),(_,u)=>{
        const q=.048*sin(i*3+u*38)*sin(pi*u);
        return [q,.062+.381*u,q*cos(17*u)];
      });
      F.thread(arm,fire,bolt,.009,bolt.length);
      if(mid)F.horn(arm,brass,[[0,.434,0],[.063,.549,0],[.117,.599,.141]],[.019,.031,.003],n(15,6),n(7,4));
      if(high)for(let k=2;k<17;k+=3)F.stud(arm,fire,bolt[k],.014);
    }
  }
  return h;
}
