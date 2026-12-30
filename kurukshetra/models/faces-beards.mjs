import {sides,tau} from './faces-atelier.mjs';

const {sin,cos,PI,abs,min,max,exp}=Math;
const limit=x=>min(1,max(0,x));
// Length of chin locks, jaw coverage, growth above the jaw, whisker length,
// moustache curl and drift into the wind.
const forms={
  king:   [.36,1.42,.235,.196,-.104,.022],
  sage:   [.69,1.39,.225,.172,-.144,.024],
  moustache:[0,0,0,.152,-.023,0],
  handlebar:[0,0,0,.239,.126,0],
  goatee: [.29,.378,.061,.166,.049,.106],
  spike:  [.175,.718,.063,.179,-.042,.044],
  curled: [.096,1.42,.233,.245,.083,.002],
  fork:   [.213,1.22,.174,.147,-.034,.011],
  blade:  [.105,.81,.083,.247,.041,.009],
  braid:  [.366,1.36,.204,.19,-.172,.024],
  trim:   [.073,1.39,.171,.168,-.051,.007],
  P14:    [.132,1.46,.24,.178,.032,.005],
  P15:    [.026,1.309,.125,.136,-.006,.002],
  K14:    [.068,1.46,.219,.207,.092,.003],
  K15:    [.652,1.49,.232,.199,-.117,.076],
};

// Keep the roots on the actual cheek and the combed ends free. The
// lengthwise guide blends into a drooping or rising tip past the lip.
function moustache(h,span,bend){
  const {hair,hairTone,id,n,high,surface,sweep,rand}=h;
  const color=id==='K21'?0x382323:id==='K23'?0x5d504d:hairTone;
  const y0=id==='P14'?.239:id==='K14'?.225:.232;
  const elder=id==='K15'||id==='K18';
  const width=id==='P15'?.011:id==='K23'?.017:id==='K14'?.016:.021;
  for(const side of sides){
    function arc(t,layer=0) {
      const u=limit(t);
      const curl=bend*(bend>0?u**4:u**2);
      const x=.002+(span-.002)*u-(bend>0?.019*u**6:0);
      const y=y0-(elder?.026:.042)*sin(u*1.92)+curl+.005*sin(u*PI)+layer*width*(1-u**3);
      const root=surface(side*Math.asin(x/.273),y);
      const lift=.001+.009*sin(u*PI)+.002*u+.013*(bend>0?u**4:0);
      return [side*x,y,root[2]+lift];
    }
    if(high&&elder)for(let i=0;i<11;i++){
      const q=i/10;
      const first=surface(side*(.012+q*.34),.24-.02*q);
      const line=[first];
      for(let j=0;j<7;j++){
        const t=j/6,u=.39*q+(1-.39*q)*t;
        const [x,y,z]=arc(u);
        line.push([x+side*.029*q*sin(PI*t),y+.017*q+.011*sin(8*t+i),z+.003+.009*sin(9*t+3*q)]);
      }
      sweep(hair,i%3?color:0xa59386,line,[.002,.01,.007,.0001],15,4,.64,true);
    }
    const body=Array.from({length:9},(_,i)=>arc(i/8));
    sweep(hair,color,body,[.009,width,width*1.11,width*.85,.0005],n(15,7,4),n(7,4,3),.75,true);
    if(!high)continue;
    // Individual hairs emerge over the full breadth of the upper lip.
    // Their staggered terminal lengths keep the two halves from looking
    // like matching tubes suspended in front of the philtrum.
    const count=id==='P15'?59:106;
    for(let i=0;i<count;i++){
      const start=(i+rand())/count*.688;
      const layer=rand()*2-1,phase=rand()*tau;
      const length=.126+.887*rand();
      const end=min(1,start+length);
      const root=arc(start);
      const p=surface(side*Math.asin(abs(root[0])/.275),y0+.014*rand()-.004*start);
      p[2]-=.003;
      const path=[p];
      for(let j=0;j<=6;j++){
        const t=j/6,u=start+(end-start)*t;
        const [x,y,z]=arc(u,layer);
        const spread=.005*sin(phase+t*7.9);
        const lift=(id==='P15'?.001:.006)+.013*sin(.35+PI*u*.82)+.004*cos(t*9+phase);
        path.push([x+side*t*t*(.015*layer+spread),y+.007*layer*t+spread+.006*(1-t)**3,
          z+lift*(1-layer*layer*.75)*(.82+t*.18)]);
      }
      const tone=i%6===0&&id!=='K21'?undefined:elder&&i%3===1?0x9c8a7e:color;
      h.fiber(path,.0011+rand()*.0012,12,tone,.0024);
    }
  }
}

// The boundary follows the masseter. A low recessed shoulder sits under
// hundreds of tapered cheek hairs, closing the gaps when the jaw opens.
function jaw(h,form,length,reach,rise,drift) {
  const {gear,hair,hairTone,surface,sweep,rand,high,mid,n,id}=h;
  const pointed=form==='goatee'||form==='spike';
  const binding=form==='braid',split=form==='fork';
  const silver=id==='K20'||form==='king';
  const long=length>.16,elder=form==='sage'||form==='K15';
  const width=min(1,reach*1.3);
  const rootLine=u=>{
    const d=abs(u);
    const patch=.039*exp(-((d*5)**2));
    return .089+patch+rise*d**1.84+.007*sin(22*u)+.003*cos(57*u);
  };
  function guide(u,t,relief=0,phase=0) {
    const a=reach*u,d=abs(u),base=.042+.086*d*d;
    const f=limit(t*(long?3.13:1.91));
    const v=rootLine(u)*(1-f)+base*f;
    const [x,y,z]=surface(a,v);
    const r=limit((t-(long?.32:.525))/(long?.68:.475));
    const depth=(long?.052:id==='P15'?.019:.031)*(.85+.15*sin(19*u))*sin(f*PI*.57);
    const offset=depth-.012*(1-f)+relief;
    const strand=split?.069*Math.sign(u):binding?.071*Math.round(2*u):0;
    const gather=pointed?.96:split?.893:binding?.923:form==='king'?.31:elder?(id==='K15'?.581:.771):.179;
    const taper=(1-r*gather);
    const wave=(elder?.048:.019)*sin(7*r+u*8+phase)*sin(PI*r);
    const lift=(.007+.014*long)*sin(u*17+phase);
    const fall=length*(1-.526*d*d)+.028+lift;
    const tip=elder?.143:long?.035:-.061;
    return [
      (x+sin(a)*offset)*taper+strand*r+drift*r*r+wave,
      y-fall*r-.041*min(1,t*1.64)+.006*r*sin(9*u+phase),
      z+cos(a)*offset+tip*r*r+(long?.056:.014)*sin(r*PI)*cos(u*5+phase),
    ];
  }
  // A continuous undercoat only reaches the start of the separated tips.
  h.grid(hair,hairTone,n(68,24,12),n(11,5,3),(u,v)=>{
    const a=u*2-1,t=(1-v)*(long?.504:.854);
    const p=guide(a,t,-.005);
    if(v===0){p[0]*=.85;p[2]-=long?.016:.049;p[1]+=.029;}
    if(v===1){p[0]*=.92;p[2]-=.019;}
    return [...p,.54+.12*cos(37*a+6*v),u,1-v];
  },false);
  const locks=n(pointed?23:41,pointed?7:11,pointed?4:7);
  for(let i=0;i<locks;i++){
    const u=i*2/(locks-1)-1;
    const phase=.63*sin(12*u)+.52*rand();
    const r=n(id==='P15'?.011:.015,long?.043:.031,long?.072:.055)*width*(.81+.31*rand());
    const extent=.848+.202*rand();
    const path=Array.from({length:10},(_,j)=>{
      const t=j/9;
      const p=guide(u,t*extent,.003,phase);
      p[0]+=(.008+.011*long)*sin(11*t+17*u)*t;
      p[1]+=t*t*(long?.058:.016)*sin(7*u+phase);
      return p;
    });
    const tone=elder&&i%3===1?0x9f9084:silver&&i%5===1?(form==='king'?0xbda694:0x9b7f68):hairTone;
    sweep(hair,tone,path,[.001,.78*r,1.13*r,r,.79*r,.0004],n(long?18:13,6,3),n(6,4,3),1,true);
    if(!high)continue;
    for(let j=0;j<6;j++) {
      const phase=rand()*tau,fuzz=.005+rand()*.012;
      const line=path.map(([x,y,z],k)=>{
        const t=k/9,lift=(long?.025:.019)*sin(PI*t*.843);
        return [x+fuzz*cos(k*1.4+phase)+sin(reach*u)*lift,
          y+.017*sin(phase+k*.831)-t*t*rand()*.021,
          z+lift*cos(reach*u)+.009*cos(k*1.22+phase)];
      });
      h.fiber(line,.001+.0015*rand(),long?17:11,j%3?undefined:tone,.0061);
    }
  }
  if(high){
    // Follow the skin below the ear before entering the long guides.
    // Stagger the short growth beyond the jaw to soften the cheek edge.
    const count=pointed?162:376;
    for(let i=0;i<count;i++){
      const u=2*(i+rand())/count-1;
      const a=reach*u;
      const patch=.51+.43*abs(u);
      const v=rootLine(u)+(-.016+.086*rand()**1.52)*patch;
      const dx=(rand()-.5)*.149-.098*u;
      const depth=.012+.011*rand();
      const span=(.019+.054*rand())*(1+abs(u)*.19);
      const path=Array.from({length:5},(_,k)=>{
        const f=k/4,angle=a+dx*f+.019*sin(5*f+u*21);
        const p=surface(angle,max(.024,v-span*f));
        const d=depth*sin(2.4*f)-.0017;
        p[0]+=sin(angle)*d;
        p[1]-=.021*f*f;
        p[2]+=cos(angle)*d;
        return p;
      });
      h.fiber(path,.00081+.00128*rand(),5,i%4?hairTone:undefined,.0038);
    }
  }
  // A few long, pale locks lift away from the body of the beard.
  // These loose sweeps carry the beard away from the throat and let the
  // wind separate it into an uneven, softly forked edge.
  if(high&&elder)for(let i=0;i<13;i++){
    const q=2*i/12-1;
    const side=q<0?-1:1;
    const offset=(id==='K15'?.117:.061)*(.53+.47*abs(q));
    const phase=rand()*tau;
    const path=Array.from({length:13},(_,k)=>{
      const t=k/12;
      const p=guide(q*.87,t,0,.31*sin(4*q));
      p[0]+=offset*side*(.74*sin(t*PI)+.61*t)*sin(10*t+q*4.42)+t*.056*sin(i*5.7);
      p[1]+=.056*t*sin(phase)-.047*t*t*sin(17*q);
      p[2]+=(.055+.049*cos(8*t+phase))*t;
      return p;
    });
    const width=.008+.011*rand();
    sweep(hair,i%5?hairTone:0x907566,path,[.001,width,width*.86,width*.53,.0004],22,4,.87,true);
    for(let j=0;j<3;j++){
      const curl=path.map(([x,y,z],k)=>[
        x+.019*cos(k+j+phase),y+.024*sin(k*.614+phase+j),z+.023*sin(.84*k+j)]);
      h.fiber(curl,.0019+rand()*.001,19,undefined,.009);
    }
  }
  if(binding&&mid)for(let i=-1;i<=1;i++){
    const p=guide(.457*i,.738,.014);
    h.jewel(h.metal,gear.metal,p,.047,.023,.043,n(12,5,4),n(5,3,2));
  }
}

export function whiskers(h){
  const form=h.gear?.beard||h.id;
  if(!forms[form])return;
  const [length,reach,rise,span,bend,drift]=forms[form];
  if(length)jaw(h,form,length,reach,rise,drift);
  moustache(h,span,bend);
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
  const count=n(26,9,5);
  for(let i=0;i<count;i++){
    const t=i/(count-1);
    const a=2.88*t-.51;
    const line=Array.from({length:7},(_,j)=>{
      const v=j/6;
      const x=.06*sin(9*t+4*v)*(.71+v);
      const r=.251+(.368+.039*sin(18*t))*v;
      return [x,.64+cos(a)*r+.053*sin(i+v),.019-r*sin(a)-.231*v*v];
    });
    sweep(hair,hairTone,line,[.024,.088,.075,.043,.003],n(17,6,4),n(7,4,3),1,true);
    if(high)for(let j=0;j<8;j++){
      const line2=line.map(([x,y,z],k)=>[x+.068*sin(j+.67*k),y+.052*cos(i+j),z+.051*sin(j)-.008*k]);
      h.fiber(line2,.0025,16,undefined,.012);
      if(j<4)sweep(hair,hairTone,line2,[.004,.013,.014,.001],15,4,.7,true);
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
