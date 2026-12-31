import {bristle,chinGrowth} from './faces-strands.mjs';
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
  P14:    [.119,1.46,.247,.197,.066,.005],
  P15:    [.011,1.359,.162,.15,-.028,.002],
  K14:    [.061,1.429,.184,.208,.083,.003],
  K15:    [.662,1.492,.263,.206,-.107,.115],
  K16:    [.014,1.373,.162,.141,-.024,.003],
};

// Keep the roots on the actual cheek and the combed ends free. The
// lengthwise guide blends into a drooping or rising tip past the lip.
function moustache(h,span,bend){
  const {hair,hairTone,id,n,high,surface,sweep,rand}=h;
  const color=id==='K21'?0x382323:id==='K23'?0x5d504d:hairTone;
  const y0=id==='P14'?.239:id==='K14'?.225:.232;
  const elder=id==='K15'||id==='K18';
  const width=id==='P15'||id==='K16'?.012:id==='K23'?.017:id==='K14'?.016:.021;
  for(const side of sides){
    function arc(t,layer=0) {
      const u=limit(t);
      const curl=bend*(bend>0?u**4:u**2);
      const x=.002+(span-.002)*u-(bend>0?.019*u**6:0);
      const y=y0-(elder?.026:.042)*sin(u*1.92)+curl+(.005+.004*side)*sin(u*PI)+layer*width*(1-u**3);
      // Follow the actual upper lip and cheek instead of projecting a
      // generic moustache across different jaw widths and bridge depths.
      const origin=surface(side*Math.asin(x/.276),y);
      const angle=Math.asin(min(.959,x*x/(.276*abs(origin[0]))));
      const root=surface(side*angle,y);
      const lift=.002+.011*sin(u*PI)+.002*u+.016*(bend>0?u**4:0);
      return [root[0],y,root[2]+lift];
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
    const count=width<.013?61:elder?117:97;
    for(let i=0;i<count;i++){
      const start=(i+rand())/count*.741;
      const layer=rand()*2-1,phase=rand()*tau;
      const length=.095+.719*rand()**1.37;
      const end=min(.786+.214*rand(),start+length);
      const root=arc(start);
      const p=surface(side*Math.asin(abs(root[0])/.275),y0+.021*rand()-.009*start);
      p[2]-=.003;
      const path=[p];
      for(let j=0;j<=6;j++){
        const t=j/6,u=start+(end-start)*t;
        const [x,y,z]=arc(u,layer);
        const spread=.005*sin(phase+t*7.9);
        const lift=(width<.013?.001:.006)+.011*sin(.35+PI*u*.82)+.005*cos(t*9+phase);
        path.push([x+side*t*t*(.015*layer+spread),y+.007*layer*t+spread+.006*(1-t)**3,
          z+lift*(1-layer*layer*.75)*(.82+t*.18)]);
      }
      const tone=i%6===0&&id!=='K21'&&id!=='K23'?undefined:elder&&i%3===1?0x9c8a7e:color;
      h.fiber(path,.00064+rand()*.00091,11,tone,.0021);
      if(i%2===0){
        const t=i/count;
        bristle(h,color,side*(.012+.359*t),.251-.026*t*t-.009*rand(),
          side*(.017+.067*t),.017+.016*rand(),.006+.007*rand(),.00047+.00045*rand());
      }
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
  const long=length>.16,elder=form==='sage'||form==='K15',close=length<.02;
  const width=min(1,reach*1.3);
  const chin=binding||form==='spike';
  const rootLine=u=>{
    const d=abs(u);
    const patch=(chin?.035:.026)*exp(-((d*reach*4.7)**2));
    // Tuck under the corners of the mouth, then arch up toward the
    // ear. The elder's fuller cheek hair joins the outer moustache.
    const jaw=elder?.055:long?.026:.017;
    return .092+patch+rise*d**1.93+jaw*exp(-(((d-.651)*4.7)**2))
      +.004*sin(22*u)+.003*cos(57*u);
  };
  function guide(u,t,relief=0,phase=0) {
    // Stagger the bend around the chin. Parallel guides turning together
    // would catch the key light as one horizontal band across the beard.
    const a=reach*u,d=abs(u);
    const turn=high?(.008*sin(26*u+phase)+.006*cos(43*u+2*phase))*(close?.48:1):0;
    const base=.042+.086*d*d+turn;
    const bend=(long?.32:.525)+turn*3.17;
    // Round the change from growth along the jaw to free fall. The
    // slope on either side of the bend must meet at the same tangent.
    const dT=t-bend,round=.12;
    const drop=dT<-round?0:dT>round?dT:(dT+round)**2/(4*round);
    const f=(t-drop)/bend;
    const v=rootLine(u)*(1-f)+base*f;
    const [x,y,z]=surface(a,v);
    const r=limit(drop/(1-bend));
    const depth=(long?.054:close?.016:.034)*(.89+.11*sin(19*u))*sin(f*PI*.57);
    const offset=depth-(chin||elder?.005:.009)*(1-f)+relief;
    const strand=split?.069*Math.sign(u):binding?.071*Math.round(2*u):0;
    const gather=pointed?.96:split?.893:binding?.923:form==='king'?.31:elder?(id==='K15'?.337:.576):close?.056:.137;
    const taper=(1-r*gather);
    const roll=elder?.043*sin(8*r+u*6+phase)+.047*sin(6*r+1.7):.017*sin(7*r+u*8+phase);
    const wave=roll*sin(PI*r);
    const turnRate=elder?16+4*cos(27*u):8;
    const curl=sin(PI*t)*((elder?.013:.008)*sin(turnRate*t+phase+u*21)+.007*cos(13*u));
    const comb=u*r*(elder?.058:.027)*sin(t*3.42+phase);
    const lift=(.007+.014*long)*sin(u*17+phase);
    const fall=length*(1-.487*d*d)+(close?.013:.028)+lift;
    const tip=elder?.113:long?.035:close?-.039:-.054;
    return [
      (x+sin(a)*offset)*taper+strand*r+drift*r*r+wave+curl+comb,
      y-fall*r-(close?.031:.041)*min(1,t*1.64)+.009*r*sin(9*u+phase),
      z+cos(a)*offset+tip*r*r+(long?.056:.014)*sin(r*PI)*cos(u*5+phase)+.57*curl,
    ];
  }
  // A continuous undercoat only reaches the start of the separated tips.
  h.grid(hair,hairTone,n(68,24,12),n(11,5,3),(u,v)=>{
    // Let longer beards taper below the chin before pulling the final
    // row back. This keeps the reflective collar from showing through.
    const a=u*2-1,q=1-v;
    const t=q*(long?.504:high?.71:.854)+(high&&long?.227*q**3:0);
    const p=guide(a,t,-.008);
    if(high&&long){
      p[2]-=.023*q*q;
      p[0]*=1-.137*q*q;
    }
    if(v===0){p[0]*=.85;p[2]-=long?.016:.049;p[1]+=.029;}
    if(v===1){p[0]*=.92;p[2]-=.019;}
    // The first visible section emerges through the cheek at different
    // depths. Stretch the feathered end of the atlas across that section.
    const density=high?.54*q**1.46:q;
    return [...p,.54+.12*cos(37*a+6*v),u,density];
  },false);
  const locks=n(pointed?23:close?34:elder?39:41,pointed?7:11,pointed?4:7);
  for(let i=0;i<locks;i++){
    const u=(i+.23*sin(4*i))*2/(locks-1)-1;
    const phase=.63*sin(12*u)+1.12*rand()+(high?.62*sin(2.4*i):0);
    const r=n(close?.012:elder?.013:.016,long?.043:.031,long?.072:.055)*width*(.81+.31*rand());
    const extent=high?.797+.305*rand():.806+.242*rand();
    const segments=elder?14:9;
    const path=Array.from({length:segments+1},(_,j)=>{
      const t=j/segments;
      const p=guide(u,t*extent,.003,phase);
      p[0]+=(.008+.011*long)*sin(11*t+17*u)*t;
      p[1]+=t*t*(long?.057:close?.005:.011)*sin(7*u+phase);
      return p;
    });
    const tone=elder&&i%3===1?0x918987:silver&&i%4===1?(form==='king'?0xbda694:0x9b7f68):
      form==='P15'&&i%5===1?0x423b38:hairTone;
    sweep(hair,tone,path,[.001,.78*r,1.13*r,r,.79*r,.0004],n(long?19:close?9:13,6,3),n(6,4,3),1,true);
    if(!high)continue;
    for(let j=0;j<(close?2:4);j++) {
      const phase=rand()*tau,fuzz=.002+rand()*(close?.007:elder?.025:.013);
      const line=path.map(([x,y,z],k)=>{
        // At the edge, shorter curls leave the comb and cross the
        // tips beneath them instead of tracing each broad guide.
        const t=k/segments,lift=(long?.027:close?.006:.014)*sin(PI*t*.843);
        const curl=phase+k*(1.19+.38*sin(phase));
        const fork=(long?.034:close?.004:.012)*sin(phase)*t*t;
        return [x+fuzz*cos(curl)+sin(reach*u)*lift+fork,
          y+(close?.006:.011)*sin(curl)-t*t*rand()*(long?.047:close?.006:.016),
          z+lift*cos(reach*u)+.013*cos(curl+.93)+.53*fork];
      });
      line[0]=surface(reach*u,min(.143+.24*max(0,abs(reach*u)-.52),rootLine(u)));
      h.fiber(line,.00068+.0011*rand(),long?17:11,j%3?undefined:tone,.0047);
    }
  }
  if(high){
    // Interleave close-cut follicles with longer shafts. The latter
    // overlap the first curl so the dark undercoat never meets bare skin.
    const count=pointed?295:close?641:elder?652:702;
    for(let i=0;i<count;i++){
      const u=2*(i+rand())/count-1;
      const a=reach*u;
      const short=i%3===0;
      const lift=short?.006:close?.008:elder?.029:.023;
      const growth=short?.013:close?.023:elder?.078:.052;
      const y=rootLine(u)+(short?.043:.027)*rand()**1.6-.013*rand();
      const v=min(.14+.31*max(0,abs(a)-.462),y);
      const lean=rand()-.5;
      const dx=.123*lean-.094*u+.011*sin(13*u);
      const size=(.51+.64*rand())*(1+.17*abs(u));
      const color=(silver&&i%4===0)||(id==='P15'&&i%8===2)?0xac9e96:hairTone;
      bristle(h,color,a,v,dx*(short?.51:1),growth*size,lift*size,.00036+.00056*rand(),short?2:3);
    }
    chinGrowth(h,pointed?79:138,chin?.062:close?.029:.049,.00069);
  }
  // The silver beard has a short crimped layer over the long
  // lengths. Stagger the roots down the cheek and run the tips
  // across neighbouring guides, breaking up their vertical grain.
  if(high&&elder)for(let j=0;j<188;j++){
    const u=2*(j+rand())/188-1;
    const angle=u*reach,side=Math.sign(u);
    const phase=rand()*tau,roll=.009+.017*rand();
    const end=.328+.414*rand(),depth=.026+.038*rand();
    const points=Array.from({length:11},(_,k)=>{
      const v=k*.1,t=v*end,arc=sin(PI*v*.89);
      const p=guide(u,t,depth*arc,.47*cos(19*u));
      const a=phase+v*(8.89+8.11*cos(6*u+phase));
      p[0]+=arc*(roll*cos(a)-.026*side+.018*sin(27*u));
      p[1]+=.021*sin(a)*arc-.019*v;
      p[2]+=arc*(.017+.017*sin(a-2.1));
      return p;
    });
    points[0]=surface(angle,rootLine(u)-rand()*.034);
    const tone=j%4===0?0x786e68:j%3===0?0xb2a698:undefined;
    h.fiber(points,.00112+.00093*rand(),13,tone,.0094);
  }
  // A few long, pale locks lift away from the body of the beard.
  // These loose sweeps carry the beard away from the throat and let the
  // wind separate it into an uneven, softly forked edge.
  if(high&&elder)for(let i=0;i<10;i++){
    const q=2*i/9-1;
    const side=q<0?-1:1;
    const offset=(id==='K15'?.092:.054)*(.53+.47*abs(q));
    const phase=rand()*tau;
    const path=Array.from({length:13},(_,k)=>{
      const t=k/12;
      const p=guide(q*.94,t,0,.31*sin(4*q));
      p[0]+=offset*side*(.74*sin(t*PI)+.61*t)*sin(10*t+q*4.42)+t*.056*sin(i*5.7);
      p[1]+=.056*t*sin(phase)-.047*t*t*sin(17*q);
      p[2]+=(.039+.061*cos(8*t+phase))*t;
      return p;
    });
    const width=.0037+.0041*rand();
    sweep(hair,i%5?hairTone:0xa59386,path,[.001,width,width*.86,width*.38,.0004],22,4,.87,true);
    for(let j=0;j<3;j++){
      const curl=path.map(([x,y,z],k)=>[
        x+.019*cos(k+j+phase),y+.024*sin(k*.614+phase+j),z+.023*sin(.84*k+j)]);
      h.fiber(curl,.0014+rand()*.001,24,undefined,.006);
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
  const plait=gear.hair==='braided';
  for(const side of sides){
    const count=plait?2:1;
    for(let i=0;i<count;i++){
      const at=(t,phase,width)=>{
        const turn=t*tau*(plait?7:5)+phase;
        const trail=plait?.775:.342;
        const x=.265+.117*sin(t*PI*.71)+.057*i+.043*sin(t*5)+width*sin(turn);
        const y=.737-(.633+trail-.133*i)*t+width*.44*sin(turn*2+PI);
        const z=.12+.116*sin(t*PI)-(plait?.593:.247)*t*t-.142*i+width*cos(turn);
        return [side*x,y,z];
      };
      // Gold cuffs bind the whole braid. The dense inner braid must
      // visibly thread even the last bead where outer locks taper off.
      if(high){
        const core=Array.from({length:25},(_,j)=>at(j/24,0,.004));
        sweep(hair,plait?0x160e17:0x311b19,core,
          [.012,.021,.019,.026,.018,.025,.018,.024,.019,.017,.003],24,7);
      }
      const loops=n(3,2,1);
      for(let j=0;j<loops;j++){
        const points=Array.from({length:n(47,11,5)},(_,k)=>{
          const t=k/n(46,10,4),out=n(.022,.012,.003)*(1-.44*t**5);
          return at(t,j*tau/loops,out);
        });
        const r=n(.023,.034,.047);
        const tone=high&&j===1?(plait?0x372637:0x51352c):hairTone;
        sweep(hair,tone,points,[.002,r,r,r,.92*r,.75*r,.002],points.length-1,n(5,3,3),.89,true);
      }
      if(mid)for(const t of (high?[.232,.268,.67,.712,.878]:[.268,.773])){
        h.jewel(h.metal,gear.metal,at(t,0,0),.043,.025,.045,n(9,6,3),n(5,3,2));
      }
    }
  }
}
// Short undercut hairs establish the footprint of the crest. Its spine
// runs over the sagittal ridge and curves down to the nape. The shorter
// outer rows lean in towards the central row before they bend back.
export function mohawk(h){
  const {n,hair,hairTone,sweep,high,surface,rand}=h;
  const count=n(27,9,5);
  function guide(t,row,v,phase){
    const a=-.963+2.978*t;
    const c=cos(a),s=sin(a);
    const arc=.523+.475*c;
    const back=a>0;
    const base=surface(back?PI:0,arc);
    const envelope=sin(t*PI);
    const footprint=.035+.061*envelope;
    const span=footprint*row;
    const root=.979-3.48*span*span;
    const lift=(.124+.225*sin(t*PI*.923)+.031*sin(21*t+row))*(1-.48*row*row);
    const wave=.048*sin(8*t+.5*phase+4.27*v)+.021*sin(6.5*v+phase);
    const curl=.022*sin(7.1*v+phase)*v;
    return [
      span*(1-.32*sin(PI*v))+.013*sin(11*t)+(wave+.061*row)*v,
      .523+(base[1]-.523)*root+lift*(.174+.826*c)*v-.099*v*v*t+curl,
      -.059+(base[2]+.059)*root-(.107+.229*v+.113*s)*v+curl*.55,
    ];
  }
  for(let i=0;i<count;i++){
    const t=(i+.32*rand())/(count-.68),phase=rand()*tau;
    const row=((i+1)%3-1)*.42;
    const line=Array.from({length:9},(_,j)=>guide(t,row,j/8,phase));
    const r=n(.047+.016*rand(),.068,.084);
    sweep(hair,hairTone,line,[r*.58,r,r*.79,r*.47,.0005],n(15,6,4),n(7,4,3),.71,true);
    if(!high)continue;
    for(const side of sides)for(let j=0;j<3;j++){
      const off=side*(.33+.26*j+.096*rand());
      const lock=line.map((_,k)=>guide(t,off,k/8,phase+side*j*.39));
      const w=.022-.004*j;
      if(j<2)sweep(hair,hairTone,lock,[.008,w,w*.74,.001],12,4,.71,true);
      for(let z=0;z<2;z++) {
        const d=side*(.003+.014*rand());
        const path=lock.map(([x,y,z],k)=>[
          x+d*(1+sin(.78*k+phase)),y+.017*cos(.53*k+i),z+.015*sin(k+j),
        ]);
        h.fiber(path,.0014+rand()*.001,13,undefined,.006);
      }
    }
  }
  if(high)for(const side of sides)for(let j=0;j<139;j++){
    const t=(j+rand())/139;
    const u=side*(.73+.72*rand());
    const length=.074+.311*(1.43-abs(u));
    const path=Array.from({length:5},(_,k)=>guide(t,u,k*.25*length,j));
    h.fiber(path,.00091+.0013*rand(),5,hairTone);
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
