import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';

// Edge profiles, heel to tip. Each knot gives a point on the blade's
// center line and its half breadth. Close-set rows form a sharpened sweep.
const edges={
  P20:[[0,0,.123],[.13,-.012,.144],[.51,-.045,.136],[.76,-.197,.191],[.88,-.322,.182],[.932,-.447,.113],[1,-.667,.003]],
  P21:[[0,0,.097],[.229,.013,.103],[.488,.081,.084],[.664,.094,.089],[.847,-.011,.126],[.939,-.206,.087],[1,-.425,.003]],
  P23:[[0,0,.215],[.156,0,.214],[.41,.019,.154],[.636,-.008,.199],[.772,-.094,.247],[.87,-.117,.264],[.928,-.091,.217],[1,-.239,.003]],
  K22:[[0,0,.184],[.278,.047,.193],[.567,.04,.174],[.853,-.214,.197],[.923,-.304,.243],[.964,-.452,.132],[1,-.639,.001]],
  K24:[[0,0,.137],[.132,-.011,.163],[.471,-.149,.12],[.642,-.134,.151],[.79,-.054,.206],[.893,.204,.138],[1,.378,.002]],
};
function shape(profile,u){
  let i=0;
  while(i+2<profile.length&&u>profile[i+1][0])i++;
  const a=profile[i],b=profile[i+1],prev=profile[i-1]??a,next=profile[i+2]??b;
  const h=b[0]-a[0],t=(u-a[0])/h;
  const sample=j=>a[j]+(b[j]-a[j])*t*t*(3-2*t)+h*t*(1-t)*(
    (b[j]-prev[j])/(b[0]-prev[0])*(1-t)-(next[j]-a[j])/(next[0]-a[0])*t);
  return [sample(1),sample(2)];
}

export function blade(g,F,knife=false){
  const {id,n,mid,high,gold,brass,armor,light,iron,steel,leather,ivory,accent,lens,energy,
    mat,range,strip,leaf,panel,horn,orb,rod,thread,stud,seal,shell,ring}=F;
  const length=knife?1.39:id==='P23'?3.94:id==='P21'?3.331:id==='K22'?3.888:3.581;
  const edge=mat(0xe4e5df,.922,.203),field=mat(F.K?0x75767e:0xa3acbb,.847,.335);
  if(high)edge.userData.craft=field.userData.craft=steel.userData.craft;
  const grip=group(g);
  shell(grip,leather,[[-.578,.107],[-.418,.118],[-.156,.09],[.126,.092],[.349,.136]]);
  for(const y of [-.492,-.334,.256]){
    rod(grip,brass,[0,y-.031,0],[0,y+.053,0],.122,.119);
    if(high)ring(grip,light,[0,y,0],.131,.016,[pi/2,0,0],17);
  }
  if(high){
    thread(grip,brass,range(73,(_,u)=>[.099*sin(51*u),-.341+u*.591,.099*cos(51*u)]),.013,76);
    shell(grip,gold,[[-.731,.034],[-.659,.119],[-.573,.232],[-.509,.227],[-.461,.154]]);
    ring(grip,light,[0,-.538,0],.226,.021,[pi/2,0,0]);
  }
  orb(grip,ivory,[0,-.613,0],.121,.128,.121);
  const base=group(grip,[0,.33,0],[0,knife?.642:-.721,0]);
  const curve=edges[id];
  // Closed cross-section with a short raised spine, a long recessed
  // fuller and a different reflectance on the two honed cutting edges.
  const at=(t,f,z)=>{
    const [x,r]=shape(curve,t);
    const width=knife?.637:1;
    return [(x+r*f)*width,t*length,z*Math.min(1,11*(1-t)+.031)*width];
  };
  const steps=n(64,19,8);
  for(const s of sides){
    const h=group(base);h.scale.z=s;
    const surface=(m,section)=>{
      const blade=strip(h,m,range(steps+1,(_,t)=>section.map(([x,z])=>at(t,x,z))));
      if(high){
        // Keep the cutting edge bright where it breaks into the fuller.
        // Uneven polish follows the grind along each side of the blade.
        const exposure=m===edge?[248,208]:m===steel?[189,248]:[208,168,42,76,218,107,141,190];
        const colors=[];
        for(let j=0;j<=steps;j++){
          for(let i=0;i<section.length;i++){
            const v=.923+.072*sin(.718*j+.516*i)+.037*cos(.281*j-1.39*i);
            colors.push(v,v,v);
          }
        }
        blade.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(colors,3));
        blade.userData.rims=exposure;
        blade.userData.course=section.length;
      }
    };
    const sweep=id==='P23'||id==='K22';
    surface(edge,[[-1,0],[-.727,.049]]);
    surface(field,mid?[[-.727,.049],[-.612,.053],[-.439,.034],[-.29,.04],[0,.078],[.338,.048],[.621,.052],[.819,.027]]:[[-.727,.049],[0,.078],[.819,.027]]);
    surface(steel,[[.819,.027],[1,0]]);
    if(mid){
      thread(h,sweep?energy:gold,range(n(32,15),(_,t)=>at(.036+.877*t,-.451,.049)),.014);
      thread(h,light,range(n(31,13),(_,t)=>at(.067+.847*t,.552,.062)),.009);
      if(high){
        for(let i=0;i<(knife?3:9);i++){
          const t=.063+i*(knife?.201:.086);
          panel(h,i%2?brass:gold,[at(t,-.12,.082),at(t+.023,.193,.074),at(t+.056,.194,.074),at(t+.031,-.144,.083)],.008,.009);
          stud(h,light,at(t,.037,.083),.011);
        }
        const count=knife?12:41;
        const damask=range(count*4,(_,t)=>at(.061+t*.792,.631+.074*sin(t*tau*count),.055));
        thread(h,iron,damask,.004,count*4);
      }
    }
    const wing=group(h,[0,0,.047]);
    const breadth=knife?.297:sweep?.65:.476;
    for(const sign of sides){
      const a=group(wing);a.scale.x=sign;
      horn(a,gold,[[0,-.043,0],[.193,-.047,0],[breadth*.826,.079,0],[breadth,.214,.037]],
        [.128,.102,.058,.003],n(15,7,4),n(11,6,4));
      if(mid){
        leaf(a,armor,[.039,.001,.084],.481*breadth+.108,.088,-1.188,-.056,true);
        if(high)for(let i=0;i<4;i++)stud(a,light,[.158+i*.051,.011+i*.021,.094],.015);
      }
    }
    if(mid){
      seal(wing,[0,.006,.129],knife?.075:.132);
      leaf(wing,id==='P23'?energy:gold,[0,.092,.063],.524,.083,0,.003,high);
    }
  }
  if(!knife&&mid){
    // The extended guard loops clear of the gloved knuckles.
    const shellGuard=group(base);
    horn(shellGuard,gold,[[.318,.072,0],[.42,-.192,.027],[.366,-.568,.041],[.175,-.84,.006]],
      [.066,.052,.044,.029],n(24,9),n(9,5));
    if(high){
      horn(shellGuard,accent,[[.366,-.019,.022],[.43,-.302,.049],[.324,-.651,.079]],[.021,.039,.011],17,6);
      orb(shellGuard,lens,[.324,-.661,.066],.041);
    }
  }
  return group(base,at(1,0,0));
}

export function buckler(g,F){
  const {id,n,high,mid,armor,accent,gold,brass,leather,light,
    shell,rod,orb,ring,panel,leaf,thread,stud}=F;
  const dhal=group(g,[0,0,.279]);
  const shape=id==='P25'?1.121:id==='K20'?.997:id==='K22'?.924:.803;
  dhal.scale.set(shape,id==='K22'?1.191:shape,shape);
  const bowl=group(dhal,[0,0,0],[pi/2,0,0]);
  shell(bowl,leather,[[-.129,.919],[-.084,.984],[.013,.982]]);
  shell(bowl,armor,[[-.032,.979],[.018,1],[.093,.869],[.163,.587],[.221,.254],[.236,.034]],n(49,18,9));
  ring(dhal,gold,[0,0,.011],.976,.049);
  ring(dhal,brass,[0,0,.103],.817,.036);
  orb(dhal,gold,[0,0,.21],.242,.242,.128,n(19,8,5));
  rod(g,leather,[0,-.251,0],[0,.251,0],.089);
  for(const s of sides)rod(g,leather,[0,s*.231,0],[0,s*.33,.255],.074);
  const count=id==='P25'?12:id==='K20'?8:id==='P20'?6:5;
  for(let i=0;i<count;i++){
    const h=group(dhal,[0,0,0],[0,0,i*tau/count]);
    panel(h,accent,[[0,.217,.253],[.147,.417,.221],[0,.823,.101],[-.147,.417,.221]],.041);
    if(mid){
      leaf(h,gold,[0,.236,.287],.467,.073,0,-.119,true);
      orb(h,brass,[0,.71,.164],.079,.082,.047);
      orb(h,light,[0,.711,.193],.053,.053,.031);
      if(high){
        for(let j=0;j<5;j++){
          const a=j*tau/count/5;
          stud(h,gold,[.906*sin(a),.906*cos(a),.083],.022);
        }
        for(const s of sides)thread(h,light,[[.04*s,.288,.279],[.157*s,.431,.229],[.019*s,.772,.156]],.011);
      }
    }
  }
  if(high){
    ring(dhal,light,[0,0,.189],.571,.014);
    ring(dhal,gold,[0,0,.188],.602,.018);
    ring(dhal,gold,[0,0,-.109],.894,.034);
  }
}

// A die-like inlay is framed by the curling bronze tines of Shakuni's staff.
export function ivoryDie(g,F,r){
  const {n,high,ivory,dark,gold,orb,panel,thread}=F;
  const h=group(g);
  h.scale.setScalar(r);
  for(let i=0;i<6;i++){
    const d=group(h,undefined,i<4?[0,i*pi/2,0]:[i===4?-pi/2:pi/2,0,0]);
    const count=[1,2,6,5,4,3][i];
    const shape=[[-.89,-1,.944],[.89,-1,.944],[1,-.89,.944],[1,.89,.944],[.89,1,.944],[-.89,1,.944],[-1,.89,.944],[-1,-.89,.944]];
    panel(d,ivory,shape,.057,.196);
    if(high)thread(d,gold,[...shape,shape[0]],.026,8);
    for(const s of sides){
      const point=(x,y)=>orb(d,dark,[x,y,1.014],.136,.136,.046,n(7,5,4));
      if(count%2&&s>0)point(0,0);
      if(count>1)point(.477*s,.477*s);
      if(count>=4)point(-.477*s,.477*s);
      if(count===6)point(0,.477*s);
    }
  }
  return h;
}

export function sceptre(g,F){
  const {n,mid,high,iron,brass,gold,accent,light,energy,orb,horn,leaf,ring,rod,shell,thread,range}=F;
  shell(g,iron,[[-3.793,.019],[-3.611,.077],[-.466,.088],[.457,.09],[2.74,.112],[2.869,.197],[3.054,.094]]);
  for(const y of [-3.584,-2.214,-.391,.41,1.53,2.463,2.796]){
    rod(g,gold,[0,y-.072,0],[0,y+.049,0],.133,.151);
    if(mid)ring(g,light,[0,y-.034,0],.136,.027,[pi/2,0,0],13);
  }
  for(const s of sides){
    const h=group(g,[0,2.814,0]);
    h.scale.x=s;
    const tine=[[0,0,0],[.312,.316,0],[.598,.667,.043],[.592,1.155,.031],[.283,1.529,0]];
    horn(h,gold,tine,[.177,.126,.091,.073,.002],n(31,14,6));
    if(mid){
      thread(h,accent,tine,.035);
      leaf(h,brass,[.594,.616,0],.637,.081,-.374,-.021,true);
      leaf(h,gold,[.141,.248,0],.579,.086,-.722,-.005,true);
      orb(h,energy,[.612,.949,.091],.067,.106,.042);
    }
    if(high){
      const spiral=range(96,(_,u)=>[.104*sin(5*tau*u),.583+2.186*u,.104*cos(5*tau*u)]);
      thread(h,light,spiral,.014,96);
    }
  }
  const orbiter=group(g,[0,3.673,0],undefined,true);
  if(mid)ivoryDie(orbiter,F,.268);
  else orb(orbiter,F.ivory,[0,0,0],.298,.298,.298,5);
  ring(g,energy,[0,3.673,0],.488,.019);
  return orbiter;
}
