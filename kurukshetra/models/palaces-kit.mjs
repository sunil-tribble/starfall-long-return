// Architecture in local ground units. Arcades, reliefs and gates face local +Z.
const T=globalThis.THREE;
export const {sin,cos,PI:pi}=Math, tau=2*pi, signs=[-1,1], origin=[0,0,0];
const up=new T.Vector3(0,1,0);
export function group(parent,x=0,y=0,z=0,turn=0,s=1) {
  const g=new T.Group();
  g.position.set(x,y,z);
  g.rotation.y=turn;
  g.scale.setScalar(s);
  parent.add(g);
  return g;
}
export function around(g,n,fn,phase=0) {
  for(let i=0;i<n;i++) fn(group(g,0,0,0,phase+tau*i/n),i);
}
export function court(g,w,d,fn) {
  around(g,4,(f,i)=>{
    f.position.set(sin(i*pi/2)*w/2,0,cos(i*pi/2)*d/2);
    fn(f,i%2?d:w,i);
  });
}
export function makeKit(side,detail) {
  const root=new T.Group(), k=side===1, hi=detail===2, mid=detail>0;
  const lod=(a,b,c)=>hi?a:mid?b:c;
  const motions=[];
  function joint(g,x,y,z,pose) {
    const pivot=group(g,x,y,z);
    pivot.userData.joint=true;
    motions.push((t,s)=>pose(pivot,t,s));
    return pivot;
  }
  root.userData.animate=(time,_move,_attack,seed=0)=>{
    for(const pose of motions) pose(time,seed);
  };
  const mat=(color,metalness=.05,roughness=.72,emissive=0,emissiveIntensity=1)=>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
  const p={
    earth:mat(k?0x362e2d:0x665346), rock:mat(k?0x4b403f:0xad8c65),
    stone:mat(k?0x514546:0xd1b383,.14,.62), marble:mat(k?0x665452:0xf0dcc0,.21,.49),
    roof:mat(k?0x322833:0x1d3562,.48,.426), enamel:mat(k?0x841625:0x17467a,.436,.355),
    gilt:mat(k?0xd58b42:0xf8bd56,.77,.31), glint:mat(k?0xffbd61:0xffdc89,.7,.24),
    bronze:mat(k?0x884c2c:0x9a6331,.71,.4), iron:mat(k?0x302c35:0x45414a,.71,.4),
    steel:mat(k?0x78656a:0x999095,.77,.34), wood:mat(k?0x442119:0x714023,.04,.77),
    shadow:mat(0x1d191c,.08,.91), silk:mat(k?0xaa1024:0x163c8e,.1,.64),
    ribbon:mat(k?0xef3a1f:0xfc8418,.14,.55), lamp:mat(0xffb140,.12,.34,0xff7507,1.7),
    coal:mat(0xc5430a,.36,.44,0xf33104,1.7), light:mat(k?0xff8240:0x56e3ff,.23,.26,k?0xff2704:0x00baff,2.25),
    jewel:mat(k?0xb50c11:0x0083aa,.5,.2,k?0xc40b03:0x039ccc,.7),
    faience:mat(k?0x53625a:0x08747e,.34,.35),
    brick:mat(k?0x63463d:0xb89878,.126,.73), ivory:mat(0xefdbba,.21,.385),
    rust:mat(k?0x623c29:0x744c30,.48,.591),
    flame:mat(0xf3590d,.002,.752,0xff3b00,.97), flax:mat(0xd69942,.035,.87)
  };
  for(const [name,m] of Object.entries(p)) m.name=(k?'Kaurava ':'Pandava ')+name;
  const cube=new T.BoxGeometry(), gems=new T.OctahedronGeometry(), shapes=new Map();
  function shape(key,make) {
    if(!shapes.has(key)) shapes.set(key,make());
    return shapes.get(key);
  }
  function mesh(g,m,geo,x=0,y=0,z=0,w=1,h=1,d=1) {
    const o=new T.Mesh(geo,m);
    o.position.set(x,y,z); o.scale.set(w,h,d);
    g.add(o);
    return o;
  }
  const box=(g,m,x,y,z,w,h,d)=>mesh(g,m,cube,x,y,z,w,h,d);
  function gem(g,m,x,y,z,w,h=w,d=w) {
    return mesh(g,m,gems,x,y,z,w,h,d);
  }
  function ball(g,m,x,y,z,w,h=w,d=w,n=lod(14,8,5)) {
    return mesh(g,m,shape('s'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.64))),x,y,z,w,h,d);
  }
  function cyl(g,m,x,y,z,r,h,top=r,n=lod(24,14,8),open=false) {
    const f=top/r;
    return mesh(g,m,shape('c'+[f,n,open],()=>new T.CylinderGeometry(f,1,1,n,1,open)),x,y,z,r,h,r);
  }
  function rod(g,m,a,b,r,top=r,n=lod(8,6,4)) {
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a));
    const o=cyl(g,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,dir.length(),top,n);
    o.quaternion.setFromUnitVectors(up,dir.normalize());
    return o;
  }
  function line(g,m,points,r,n=lod(18,8,4)) {
    const c=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
    return mesh(g,m,new T.TubeGeometry(c,n,r,lod(5,4,3),false));
  }
  function torus(g,m,x,y,z,r,w,vertical=false,n=lod(36,20,12)) {
    const geo=shape('t'+[n,w/r],()=>new T.TorusGeometry(1,w/r,lod(7,4,3),n));
    const o=mesh(g,m,geo,x,y,z,r,r,r);
    if(!vertical) o.rotation.x=pi/2;
    return o;
  }
  function lathe(g,m,x,y,z,profile,n=lod(32,16,8)) {
    const geo=shape('l'+[n,...profile.flat()],()=>new T.LatheGeometry(profile.map(v=>new T.Vector2(...v)),n));
    return mesh(g,m,geo,x,y,z);
  }
  // A folded surface keeps sharp normals across each course of stone.
  function facets(g,m,points) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.computeVertexNormals();
    return mesh(g,m,geo);
  }
  function course(g,m,y,w,h,d,inset,cut=.09) {
    const geo=shape('b'+[w,h,d,inset,cut],()=>{
      function row(y,dw) {
        const a=w/2-dw,b=d/2-dw,c=Math.min(cut,a*.6,b*.6);
        return [[-a+c,y,b],[a-c,y,b],[a,y,b-c],[a,y,-b+c],[a-c,y,-b],[-a+c,y,-b],[-a,y,-b+c],[-a,y,b-c]];
      }
      const lo=row(-h/2,0),hi=row(h/2,inset),pts=[];
      for(let i=0;i<8;i++) {
        const j=(i+1)%8;
        pts.push(...lo[i],...lo[j],...hi[j],...lo[i],...hi[j],...hi[i]);
        if(i>=1&&i<7) pts.push(...lo[0],...lo[j],...lo[i],...hi[0],...hi[i],...hi[j]);
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
      geo.computeVertexNormals();
      return geo;
    });
    return mesh(g,m,geo,0,y);
  }
  function plate(g,m,xy,x,y,z,d,bevel=0) {
    const geo=shape('p'+[d,bevel,...xy.flat()],()=>{
      const outline=new T.Shape(xy.map(v=>new T.Vector2(...v)));
      return new T.ExtrudeGeometry(outline,{depth:d,bevelEnabled:hi&&bevel>0,
        bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:1});
    });
    return mesh(g,m,geo,x,y,z-d/2);
  }
  // Raised lotus medallion or flared hood, used at gates and on the standards.
  function crest(g,x,y,z,s) {
    const f=group(g,x,y,z,0,s);
    if(k) {
      for(const sign of signs) {
        const hood=group(f);
        hood.rotation.z=sign*.39;
        plate(hood,p.gilt,[[0,-.62],[.29,.11],[.33,.52],[0,.88],[-.33,.52],[-.29,.11]],0,0,0,.08);
        if(hi) for(let j=0;j<4;j++) box(hood,p.faience,0,j*.135+.07,.06,.54,.04,.034);
      }
      gem(f,p.iron,0,.43,.15,.29,.38,.19);
      for(const sign of signs) gem(f,p.lamp,sign*.12,.42,.31,.07,.05,.03);
      gem(f,p.glint,0,-.34,.06,.14,.4,.11);
    } else {
      for(const i of [-2,2,-1,1,0]) {
        const petal=group(f,0,-.3,.06-.03*Math.abs(i));
        petal.rotation.z=i*.68;
        const h=1-.12*Math.abs(i);
        gem(petal,p.gilt,0,h*.5,0,.255,h*.56,.094);
        if(hi) gem(petal,p.glint,0,h*.52,.06,.074,h*.42,.06);
      }
      gem(f,p.gilt,0,-.46,0,.17,.28,.06);
    }
  }
  // Wind the two sides independently. Sharing intermediate rows within a
  // face lets the silk roll continuously while preserving a crisp edge.
  function silk(g,m,n,rows,point) {
    const pos=[],ix=[];
    for(const side of signs) for(let j=0;j<=rows;j++) for(let i=0;i<=n;i++) {
      const a=pos.length/3,b=a+1,c=a+n+1,d=c+1;
      pos.push(...point(i/n,j/rows));
      if(i<n&&j<rows) {
        if(side===1) ix.push(a,c,b,b,c,d);
        else ix.push(a,b,c,b,d,c);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setIndex(ix);
    geo.computeVertexNormals();
    mesh(g,m,geo);
  }
  function flag(g,x,y,z,s,angle=-.25) {
    const f=group(g,x,y,z,0,s);
    rod(f,p.bronze,origin,[0,2.5,0],.052,.026);
    gem(f,p.glint,0,2.52,0,.105,.21);
    if(mid) for(const h of [.12,1.48,2.31]) cyl(f,p.gilt,0,h,0,.069,.075,.069,8);
    const cloth=joint(f,0,2.25,0,(o,t,seed)=>{
      o.rotation.y=angle+.14*sin(2.45*t+2.3*x+seed)+.06*sin(t*5.8+z);
      o.rotation.z=.055*sin(t*3.5+seed+z);
    });
    const n=lod(23,10,5);
    function point(u,v) {
      const wave=u*9+v*.63+x,notch=1-Math.abs(v*2-1);
      const cut=k?.363*notch-.271:-.614*notch;
      return [u*(2.42+cut*u*u),-.84*v-.18*u+.17*u*sin(wave*.72),
        u*(sin(wave)*.27+sin(wave*1.84)*.08+.047*sin(v*11+2.4*u))];
    }
    silk(cloth,p.gilt,n,1,(u,v)=>point(u,.051*v));
    silk(cloth,p.silk,n,lod(6,2,1),(u,v)=>point(u,.051+.898*v));
    silk(cloth,p.gilt,n,1,(u,v)=>point(u,.949+.051*v));
    if(mid) {
      const a=point(.265,.5),left=point(.17,.5),right=point(.36,.5);
      const turn=Math.atan2(left[2]-right[2],right[0]-left[0]);
      const die=group(cloth,...a,turn);
      crest(die,0,0,.007,.426);
      crest(group(die,0,0,0,pi),0,0,.007,.426);
      if(hi) for(let i=0;i<4;i++) torus(f,p.gilt,0,1.452+.25*i,0,.061,.013,false,8);
      const tail=group(cloth,0,.036,0);
      tail.rotation.z=.11;
      silk(tail,p.ribbon,n,1,(u,v)=>[2.76*u,-.138*v*(1-.68*u)-.09*u+.14*u*sin(u*11+x),.21*u*sin(u*9)]);
    }
  }
  function banner(g,x,y,z,s) {
    const f=group(g,x,y,z,0,s);
    const cut=[[-.43,0],[-.43,-1.44],[0,-1.82],[.43,-1.44],[.43,0]];
    if(!mid) {
      plate(f,p.gilt,cut,0,0,0,.064);
      plate(f,p.silk,cut,0,-.026,.036,.048).scale.set(.9,.95,1);
      return;
    }
    const wave=(u,v,off=0)=>[(u-.5)*.86,-v*(1.816-.377*Math.abs(2*u-1)),
      .036+off+.038*sin(14*u+2*v)+.087*v*v];
    const n=hi?12:6;
    silk(f,p.gilt,n,hi?7:3,wave);
    silk(f,p.silk,n,hi?7:3,(u,v)=>wave(.043+.914*u,.031+.923*v,.022));
    crest(f,0,-.78,.139,.45);
    rod(f,p.gilt,[-.56,0,.04],[.56,0,.04],.061);
    if(hi) {
      for(const side of signs) gem(f,p.glint,side*.545,0,.041,.087);
      for(let i=0;i<9;i++) {
        const [x,y,z]=wave(i/8,1);
        cyl(f,p.gilt,x,y-.042,z,.032,.107,.012,6);
      }
    }
  }
  function stairs(g,x,z,w,h,d,count=7) {
    const f=group(g,x,0,z), n=mid?count:3;
    for(let i=0;i<n;i++) {
      const height=(n-i)*h/n;
      box(f,i%2?p.stone:p.marble,0,height/2,(i+.5)*d/n,w,height,d/n);
      if(hi) box(f,p.rock,0,height-.04,(i+1)*d/n,.99*w,.033,.028);
    }
    if(mid) for(const sign of signs) {
      const rail=box(f,p.rock,sign*w/2,h*.615,d*.46,w*.09,h*.24,Math.hypot(h,d));
      rail.rotation.x=Math.atan2(h,d);
      box(f,p.gilt,sign*w/2,h*.751,d*.46,w*.064,.062,Math.hypot(h,d)).rotation.x=rail.rotation.x;
    }
  }
  // Staggered joints keep a panel edge from reading as one uninterrupted slab.
  function pavement(g,y,w,d,stone=p.brick) {
    const nx=Math.max(1,Math.round(w/.713)),nz=Math.max(1,Math.round(d/.591));
    const sx=w/nx,sz=d/nz;
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) {
      const m=(i*5+j*17)%7;
      box(g,m===0?p.rock:m===3?p.stone:stone,(i+.5)*sx-w/2,y,(j+.5)*sz-d/2,sx-.023,.047,sz-.023);
    }
  }
  function base(g,w,d,h=.66) {
    course(g,p.earth,h*.35,w,h*.7,d,.12,.48);
    if(mid) course(g,p.rock,h*.56,w-.1,h*.46,d-.1,.16,.44);
    course(g,p.stone,h*.89,w-.24,h*.22,d-.24,.055,.38);
    if(hi) pavement(g,h-.005,w-1.08,d-1.08);
    if(mid) court(g,w-.28,d-.28,(f,len)=>{
      box(f,p.bronze,0,h*.77,.045,len-1.002,.037,.067);
      if(hi) {
        box(f,p.gilt,0,h+.009,-.181,len-1.241,.027,.051);
        box(f,p.rock,0,h*.968,-.294,len-1.193,.043,.091);
      }
      const n=Math.floor(len-.9);
      for(let i=0;i<n;i++){
        const a=(len-.87)/n;
        const x=(i+.5-n/2)*a;
        box(f,i%3?p.rock:p.brick,x,h*.48,.056,a-.023,h*.42,.093);
        if(!hi) continue;
        box(f,p.earth,x,h*.465,.104,a*.823,.052,.029);
        gem(f,p.gilt,x,h*.484,.109,.116,.074,.029);
        for(const side of signs) gem(f,p.rust,x+side*.387*a,h*.481,.118,.046,.071,.027);
      }
    });
  }
  // Open cusped arches leave real gaps and cast shadows on recessed doors.
  function arch(g,x,y,z,w,h,d=.22,m=p.marble) {
    const f=group(g,x,y,z);
    f.scale.set(w,h,d);
    for(const side of signs) {
      const x=side*.464;
      box(f,m,x,.413,0,.086,.826,.8);
      if(mid) box(f,p.gilt,x,.636,0,.135,.06,1.04);
      if(hi) box(f,p.gilt,x,.09,0,.135,.06,1.04);
      if(hi) {
        for(const j of [.038,.69]) box(f,m,x,j,0,.157,.073,1.1);
        box(f,p.bronze,x,.36,.41,.028,.51,.037);
      }
    }
    const path=hi?[[0,.92],[.075,.872],[.135,.86],[.145,.838],[.211,.842],[.254,.822],
      [.271,.781],[.324,.781],[.364,.759],[.37,.731],[.421,.72]]:
      [[0,.92],[.25,.825],[.421,.705]];
    const pts=[[-.5,1],[-.5,.71],...path.slice(1).reverse().map(([a,b])=>[-a,b]),...path,[.5,.71],[.5,1]];
    plate(f,m,pts,0,0,0,.88);
    if(hi) {
      const edge=pts.slice(2,-2);
      plate(f,p.gilt,[...edge,...edge.slice().reverse().map(([a,b])=>[a,b+.03])],0,0,.448,.06);
      gem(f,p.gilt,0,.962,.46,.036,.042,.066);
    }
    return f;
  }
  function gallery(g,w,d,h,nx,nz=nx) {
    box(g,p.shadow,0,h*.5,0,w-.55,h,d-.55);
    court(g,w,d,(f,len,i)=>{
      const n=i%2?nz:nx;
      for(let j=0;j<n;j++) {
        const x=((j+.5)/n-.5)*len;
        if(mid) arch(f,x,0,0,len/n,h,.17);
        else box(f,p.stone,x+len/n*.45,h*.5,0,.126,h,.14);
        if(mid) {
          box(f,p.wood,x,h*.35,-.258,len/n*.47,h*.7,.071);
          for(const sign of signs) box(f,p.lamp,x+sign*.086,h*.48,-.21,.087,h*.27,.044);
          if(hi) {
            for(const y of [.397,.533]) box(f,p.iron,x,h*y,-.176,.281,.036,.037);
            for(const side of signs) {
              const curtain=group(f,x+side*len/n*.279,h*.599,-.119);
              plate(curtain,p.silk,[[0,.264],[.147,.264],[.071,-.281],[0,-.404],[-.072,-.244],[-.111,.264]],0,0,0,.057);
              box(curtain,p.gilt,0,-.217,.027,.145,.032,.038);
            }
            box(f,p.bronze,x,.074,-.071,len/n*.89,.119,.235);
          }
        }
      }
    });
    course(g,p.bronze,h,w+.19,.138,d+.19,-.074);
    course(g,p.gilt,h+.103,w+.56,.087,d+.56,.02);
  }
  function roof(g,y,w,d,h,m=p.roof) {
    const f=group(g,0,y);
    const shrink=Math.min(h*.94,d*.39,w*.39);
    course(f,m,h*.52,w,h,d,shrink,.08);
    course(f,p.gilt,.013,w+.066,.119,d+.066,.032,.083);
    if(mid) {
      course(f,p.gilt,h,w-2*shrink+.04,.103,d-2*shrink+.04,.037);
      for(const a of signs) for(const b of signs) {
        const r=w/2-.05,s=d/2-.05;
        rod(f,p.gilt,[a*r,.025,b*s],[a*(r-shrink),h,b*(s-shrink)],.061,.048);
      }
    }
    const flatW=w-2*shrink, flatD=d-2*shrink;
    if(mid&&flatW>.311&&flatD>.311) {
      course(f,p.bronze,h+.055,flatW-.084,.067,flatD-.084,.019);
      if(hi) pavement(f,h+.083,flatW-.19,flatD-.19,p.marble);
    }
    if(mid) court(f,w,d,(face,len)=>{
      const n=Math.ceil((len-.2)/(hi?.31:.559));
      for(const b of hi?[.307,.557,.788]:[.557]) {
        const end=.5*len-shrink*b-.081;
        box(face,p.iron,0,h*b+.032,-shrink*b,end*2,.027,.041);
        box(face,m,0,h*b+.063,-shrink*b-.011,end*2,.036,.062);
      }
      for(let i=1;i<n;i++) {
        const t=i/n-.5;
        rod(face,p.bronze,[t*(len-.16),.06,-.05],[t*(len-.16-2*shrink),h,-shrink],.026,.021,5);
        if(i%2) box(face,p.marble,t*(len-.16),-.124,-.169,.13,.17,.36);
        if(!hi) continue;
        gem(face,p.glint,t*(len-.16),.013,.037,.056,.043,.044);
        if(i%2) {
          const crest=group(face,t*(len-.16),.156,-.093);
          crest.rotation.x=-Math.atan2(shrink,h);
          gem(crest,p.gilt,0,0,0,.084,.153,.024);
          gem(crest,p.jewel,0,0,.014,.039,.095,.022);
        }
      }
    });
  }
  function spire(g,x,y,z,s=1) {
    const f=group(g,x,y,z,0,s);
    cyl(f,p.gilt,0,.14,0,.26,.28,.105,lod(12,8,5));
    if(hi) ball(f,p.glint,0,.28,0,.15,.124,.15,8);
    else if(mid) gem(f,p.glint,0,.286,0,.15,.136,.15);
    cyl(f,p.gilt,0,.48,0,.083,.49,.005,lod(10,6,4));
  }
  function dome(g,x,y,z,r,m=p.gilt) {
    const f=group(g,x,y,z,0,r);
    const ribs=k?12:16;
    const profile=k?[[1,0],[1,.12],[.9,.26],[.7,.46],[.49,.71],[.27,1.01],[.09,1.34]]:
      [[1,0],[1,.14],[.957,.33],[.86,.51],[.72,.67],[.54,.79],[.31,.89],[.175,.974],[.11,1.06]];
    lathe(f,m,0,0,0,mid?profile:profile.filter((_,i)=>!(i%2)),lod(48,16,12));
    if(mid) {
      cyl(f,p.bronze,0,.02,0,1.09,.115,1.04,ribs);
      if(hi) torus(f,p.glint,0,.109,0,.994,.041,false,32);
    }
    if(hi) around(f,ribs,(part,i)=>{
      const points=profile.slice(1).map(([a,b])=>[0,b,a]);
      line(part,p.glint,points,.02,9);
      gem(part,p.gilt,0,.205,.983,.076,.173,.054);
      if(!(i%2)) gem(part,p.jewel,0,.194,1.027,.036,.079,.026);
    });
    spire(f,0,k?1.16:.935,0,.87);
  }
  function canopy(g,x,y,z,r) {
    const f=group(g,x,y,z,0,r);
    cyl(f,p.marble,0,.06,0,1,.12,.96,8);
    around(f,8,part=>{
      if(hi) arch(part,0,.09,.779,.643,1.18,.18);
      else box(part,p.marble,0,.64,.829,.118,1.18,.13);
    });
    cyl(f,p.gilt,0,1.27,0,1.05,.164,1.19,8);
    dome(f,0,1.35,0,.936,k?p.enamel:p.marble);
  }
  function tower(g,x,z,y,r,h,cap=false) {
    const f=group(g,x,y,z);
    cyl(f,p.rock,0,h*.45,0,r,h*.9,r*.78,8);
    cyl(f,p.stone,0,h*.53,0,r*.922,h*.72,r*.8,8);
    if(mid) {
      for(const j of [.16,.73,.84]) cyl(f,j===.73?p.bronze:p.marble,0,h*j,0,r*(.994-j*.153),.139,r*(1.011-j*.153),8);
      around(f,8,face=>{
        box(face,p.shadow,0,h*.516,r*.792,r*.155,.43,.095);
        if(hi) {
          box(face,p.lamp,0,h*.489,r*.836,r*.057,.231,.023);
          box(face,p.marble,0,h*.516+.244,r*.816,r*.23,.064,.09);
        }
        if(hi&&h>1.44) {
          for(const y of [.259,.376,.594,.664]) {
            const depth=r*(.913-y*.124);
            box(face,p.rock,0,h*y,depth,r*.672,.027,.021);
          }
          for(const side of signs) gem(face,p.bronze,side*r*.223,h*.51,r*.812,r*.059,.207,.039);
        }
      },pi/8);
    }
    cyl(f,p.marble,0,h*.92,0,r*.864,h*.123,r*1.067,8);
    cyl(f,p.gilt,0,h,0,r*1.09,.097,r*1.09,8);
    if(cap) canopy(f,0,h+.04,0,r*.84);
    else {
      around(f,8,part=>{
        box(part,p.marble,0,h+.194,r*.85,r*.416,.35,r*.226);
        if(mid) gem(part,k?p.gilt:p.marble,0,h+.361,r*.85,r*.236,k?.402:.177,r*.158);
      },pi/8);
    }
  }
  return {root,k,hi,mid,lod,p,mat,mesh,joint,box,gem,ball,cyl,rod,line,torus,lathe,facets,course,
    plate,crest,flag,banner,stairs,base,arch,gallery,roof,spire,dome,canopy,tower,pavement};
}

// Bake sky occlusion into the vertices. A small heightfield cheaply captures
// shade under the interlocking roofs, around towers and inside the courtyard.
// Standards and mechanisms move independently and never occlude the site.
export function weather(root) {
  const grid=new Float32Array(128*128), extent=new T.Box3(), v=new T.Vector3();
  const pieces=[];
  root.updateMatrixWorld(true);
  function visit(o,moving=false) {
    moving ||= !!o.userData.joint;
    if(o.isMesh) {
      const m=o.material;
      if(m.emissive.r+m.emissive.g+m.emissive.b===0) {
        pieces.push([o,moving]);
        const geo=o.geometry;
        if(!geo.boundingBox) geo.computeBoundingBox();
        extent.copy(geo.boundingBox).applyMatrix4(o.matrixWorld);
        const a=extent.min,b=extent.max;
        if(!moving&&(b.x-a)*(b.z-a)>.133) {
          const x0=Math.floor(64+8*a.x),x1=Math.floor(64+8*b.x);
          const z0=Math.floor(64+8*a.z),z1=Math.floor(64+8*b.z);
          for(let z=z0;z<=z1;z++) for(let i=z*128+x0;i<=z*128+x1;i++)
            if(grid[i]<b.y) grid[i]=b.y;
        }
      }
    }
    for(const child of o.children) visit(child,moving);
  }
  visit(root);
  const offsets=[-3,3,-384,384,-773,773,-763,763];
  for(const [o,moving] of pieces) {
    const g=o.geometry,p=g.attributes.position,n=g.attributes.normal;
    const color=new Float32Array(3*p.count),m=o.material;
    for(let j=0;j<p.count;j++) {
      v.fromBufferAttribute(p,j).applyMatrix4(o.matrixWorld);
      let darkness=0;
      if(!moving) {
        const ip=Math.floor(64+8*v.x)+128*Math.floor(64+8*v.z);
        for(const shift of offsets) darkness+=Math.min(1,Math.max(0,(grid[ip+shift]-v.y-.043)*1.427));
      }
      const grain=sin(18.87*v.x+33.106*v.y+14.031*v.z);
      const exposure=(.938-darkness*.054+.059*grain)*Math.min(1,.337+v.y*.837);
      color[j*3]=exposure*(1+.017*grain);
      color[j*3+1]=exposure;
      color[j*3+2]=exposure*(1-.023*grain);
    }
    // Reuse immutable attribute storage. The same arch geometry can face a
    // different courtyard on each side, so only the tint belongs to this mesh.
    const surface=new T.BufferGeometry();
    surface.setIndex(g.index);surface.setAttribute('position',p);surface.setAttribute('normal',n);
    surface.setAttribute('color',new T.BufferAttribute(color,3));
    m.vertexColors=true;o.geometry=surface;
  }
}
