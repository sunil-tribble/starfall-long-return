import {sides,tau} from './faces-atelier.mjs';

const {sin,cos,PI,abs,min}=Math;
// Length of chin locks, jaw coverage, growth above the jaw, whisker length,
// moustache curl and drift into the wind.
const forms={
  king:   [.36,1.36,.22,.196,-.104,.022],
  sage:   [.69,1.35,.195,.172,-.144,.024],
  moustache:[0,0,0,.147,-.023,0],
  handlebar:[0,0,0,.239,.126,0],
  goatee: [.29,.378,.061,.166,.049,.106],
  spike:  [.175,.718,.063,.179,-.042,.044],
  curled: [.096,1.37,.223,.245,.083,.002],
  fork:   [.213,1.22,.174,.147,-.034,.011],
  blade:  [.105,.81,.083,.247,.041,.009],
  braid:  [.366,1.36,.204,.19,-.172,.024],
  trim:   [.073,1.39,.171,.168,-.051,.007],
};
export function whiskers(h){
  const {gear,hair,hairTone,surface,sweep,rand,high,mid,n,id}=h;
  const form=gear?.beard;
  if(!form)return;
  const [length,reach,rise,span,bend,drift]=forms[form];
  const pointed=form==='goatee'||form==='spike';
  const binding=form==='braid';
  const split=form==='fork';
  const salt=id==='K20'||form==='king';
  const curly=pointed||form==='curled'||form==='blade'||form==='handlebar';
  const locks=length?n(pointed?18:27,pointed?7:9,pointed?4:6):0;
  for(let i=0;i<locks;i++){
    const u=i*2/(locks-1)-1,d=abs(u),a=u*reach;
    const r=n(.031,.066,.092)*min(1,reach*1.28);
    const spread=Math.sign(u);
    const base=.026+.097*d*d;
    const root=.115+rise*d*d;
    const face=(v,lift)=>{
      const p=surface(a,v);
      p[0]+=sin(a)*lift;
      p[2]+=cos(a)*lift;
      return p;
    };
    const end=face(base,.046);
    const ribbon=split?.074*spread:binding?.058*Math.round(2*u):0;
    const extent=length*(1-.55*d*d)*(.83+.25*rand());
    const path=[face(root,-.03),face((root+base)*.5,.005),end];
    for(let j=1;j<=4;j++){
      const t=j/4,gather=pointed?.94:split?.893:binding?.91:form==='king'?.18:form==='sage'?.985:.64;
      const dx=ribbon*t+.017*sin(t*7+u*8);
      const x=end[0]*(1-t*gather)+dx+drift*t*t;
      const y=base-(extent+.034)*t-.019*sin(u*11)*t;
      const z=end[2]+t*(.087+.071*sin(t*2.74+u*3))*length-(length<.125?.079:.004)*t*t;
      path.push([x,y,z]);
    }
    const tone=salt&&i%5===1?(form==='king'?0xcab69e:0x9b7f68):hairTone;
    sweep(hair,tone,path,[.003,.75*r,1.16*r,.91*r,.65*r,.0004],n(14,6,3),n(6,4,3),1,true);
    if(high){
      for(let j=0;j<6;j++){
        const phase=rand()*tau,fuzz=.005+rand()*.02;
        const line=path.map(([x,y,z],k)=>[x+fuzz*cos(k*2+phase),
          y+.03*rand()-.016,z+r*.83*min(k*.5,1)+.017*cos(k+phase)]);
        h.fiber(line,.0015+.0024*rand(),13,j%4?undefined:tone,.014);
      }
    }
  }
  if(binding&&mid)for(let i=-1;i<=1;i++){
    h.jewel(h.metal,gear.metal,[.087*i+.014,-.194+.053*abs(i),.424-.026*abs(i)],.047,.023,.043,n(12,5,4),n(5,3,2));
  }
  for(const side of sides){
    const color=id==='K21'?0x382323:hairTone;
    const formAt=(t,dy,dz)=>{
      const u=t/6;
      const curl=bend*(curly?u**4:u**2);
      const x=.005+(span-.005)*u-.017*(curly?u**5:0);
      const y=.229-.042*sin(u*1.96)+.006*sin(u*PI)+curl+dy;
      const z=.392+.016*sin(u*PI)-.068*(x/.21)**2+dz;
      return [x*side,y,z];
    };
    const arc=Array.from({length:7},(_,j)=>formAt(j,0,0));
    sweep(hair,color,arc,[.008,.021,.024,.014,.0005],n(14,6,3),n(8,4,3),.77,true);
    if(high)for(let k=0;k<43;k++){
      const shift=(rand()-.5)*.041;
      const path=arc.map((_,j)=>formAt(j+.43*rand(),shift-.009*rand(),.010+.011*rand()));
      h.fiber(path,.001+.0024*rand(),13,k%4?color:undefined,.0062);
    }
  }
}

// Broad flat plaits with a center seam and gold cuffs rest in front of the
// shoulders. The same part follows a different path beneath a headdress.
export function braids(h){
  const {gear,hair,hairTone,sweep,n,high,mid}=h;
  const plait=gear.hair==='braided',short=gear.hair==='cropped';
  for(const side of sides){
    const count=plait?2:1;
    for(let i=0;i<count;i++){
      const at=(t,phase,width)=>{
        const turn=t*tau*(plait?7:5)+phase;
        const trail=short?.342:plait?.775:.451;
        const x=.256+.129*sin(t*PI*.71)+.06*i+.047*sin(t*5)+width*sin(turn);
        const y=.737-(.633+trail-.133*i)*t+.008*sin(turn*2+PI);
        const z=.132+.128*sin(t*PI)-(short?.247:.593)*t*t-.142*i+width*cos(turn);
        return [side*x,y,z];
      };
      const loops=n(3,2,1);
      for(let j=0;j<loops;j++){
        const points=Array.from({length:n(41,11,5)},(_,k)=>at(k/n(40,10,4),j*tau/loops,n(.017,.012,.003)));
        const r=n(.025,.034,.047);
        sweep(hair,hairTone,points,[.002,r,r,r,.75*r,.003],points.length-1,n(5,3,3),.89,true);
      }
      if(mid)for(const t of (high?[.232,.268,.67,.712,.878]:[.268,.773])){
        h.jewel(h.metal,gear.metal,at(t,0,0),.043,.025,.045,n(9,6,3),n(5,3,2));
      }
    }
  }
}
export function mohawk(h){
  const {n,hair,hairTone,sweep,high}=h;
  const count=n(19,9,5);
  for(let i=0;i<count;i++){
    const t=i/(count-1);
    const a=2.88*t-.51;
    const line=Array.from({length:7},(_,j)=>{
      const v=j/6;
      const x=.06*sin(9*t+4*v)*(.71+v);
      const r=.251+.383*v;
      return [x,.64+cos(a)*r+.053*sin(i+v),.019-r*sin(a)-.231*v*v];
    });
    sweep(hair,hairTone,line,[.024,.093,.083,.052,.003],n(13,6,4),n(7,4,3),1,true);
    if(high)for(let j=0;j<8;j++){
      const line2=line.map(([x,y,z],k)=>[x+.089*sin(j+k),y+.035*cos(i+j),z+.044*sin(j)]);
      h.fiber(line2,.0034,15,undefined,.013);
    }
  }
}

// Kripa has a bare pate, swept silver sideburns and a narrow queue.
export function tonsure(h){
  const {n,surface,sweep,hair,hairTone,rand,high}=h;
  const count=n(24,10,5);
  for(const side of sides){
    for(let i=0;i<count;i++){
      const v=i/(count-1);
      const start=.982+.172*sin(v*PI)+.73*v**3;
      const root=.412+.518*v;
      const wave=rand()*.051;
      const path=Array.from({length:8},(_,j)=>{
        const f=j/7;
        const a=side*(start+(PI-start)*f);
        const y=root-(.178+.141*v)*f*f+(.086+wave)*sin(f*PI);
        const [x,,z]=surface(a,min(.971,y));
        const lift=.073*sin(f*PI)-.01*cos(f*PI)+wave*.33;
        return [x+sin(a)*lift,y+.014*sin(i+5*f),z+cos(a)*lift];
      });
      const w=n(.024,.046,.079);
      const color=i%4?hairTone:0xbbad9b;
      sweep(hair,color,path,[.001,w,w,w*.74,.004],n(14,6,4),n(6,4,3),.73,true);
      if(high)for(let k=0;k<6;k++){
        const line=path.map(([x,y,z],j)=>[x+side*.026+.009*sin(j+k),
          y+.026*cos(i+k)+.016*sin(j+k),z+.019-.009*j]);
        h.fiber(line,.0012+.001*rand(),15,k%3?color:undefined,.0051);
      }
    }
    const cut=[[.275,.692,.089],[.31,.582,.104],[.333,.525,.115],
      [.326,.454,.127],[.32,.387,.131],[.318,.369,.117]];
    const path=cut.map(([x,y,z])=>[x*side,y,z]);
    sweep(hair,hairTone,path,[.003,.033,.026,.009,.002],n(11,6,3),n(6,4,3),.69,true);
    if(!high)continue;
    for(let k=0;k<32;k++)h.fiber(path.map(([x,y,z],j)=>[x+side*.023*rand(),
      y+.017*sin(k+j),z+.014*sin(k*.193)]),.0019,10,k%4?hairTone:undefined,.0072);
  }
  const tail=n(14,5,3);
  for(let i=0;i<tail;i++){
    const a=tau*i/tail;
    const path=Array.from({length:9},(_,j)=>{
      const t=j/8,w=.052+.07*(1-t)**3+.047*sin(t*PI);
      return [w*sin(a+t*4)+.182*t*t,.674-.89*t-.092*rand()*t,
        -.366-.32*t+w*cos(a+t*4)+.053*sin(t*7)];
    });
    sweep(hair,hairTone,path,[.013,.053,.044,.042,.002],n(15,6,4),n(6,3,3),.77,true);
  }
  h.jewel(h.metal,0x9a7060,[0,.462,-.402],.16,.035,.142,n(14,7,4),n(5,3,2));
}
