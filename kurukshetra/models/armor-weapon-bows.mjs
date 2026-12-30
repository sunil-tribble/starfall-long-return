import {group,sides,pi,sin,cos} from './armor-forge.mjs';
import {sweep,binding,ferrule,faces} from './armor-weapon-forge.mjs';

// Anchor coordinates are also inputs to the draw solver. All the tips
// sit in their own limb's rest space, including the short infantry bow.
export const brace=.835, hingeY=.516;
const endY=3.81;

// Each bow has its own deflex, belly and recurve. Preserve those curves
// at field distance, where a heraldic engraving would be sub-pixel.
const patterns={
  P13:[[.87,.214,.212],[1.203,.319,.204],[1.581,.247,.183],[1.97,.016,.206],[2.38,-.207,.168],[2.882,-.66,.176],[3.393,-.916,.132]],
  K13:[[.917,.059,.148],[1.346,.062,.177],[1.83,-.013,.148],[2.26,-.202,.184],[2.843,-.633,.142],[3.314,-.883,.151]],
  K15:[[.947,.088,.14],[1.572,.259,.177],[2.074,.238,.108],[2.602,.101,.117],[3.143,-.433,.209],[3.598,-.754,.135]],
  P03:[[.821,.106,.138,.092],[1.207,.238,.162,.087],[1.504,.244,.153,.079],[1.884,.113,.123,.072],
    [2.364,-.179,.105,.063],[2.967,-.666,.132,.073],[3.307,-.836,.131,.068],[3.581,-.883,.089,.059]],
  P18:[[.866,.104,.172],[1.461,.324,.22],[2.109,.037,.145],[2.474,-.449,.112],[3.168,-.768,.26],[3.542,-.826,.145]],
  P22:[[1.102,.176,.182],[1.627,.206,.127],[2.169,-.113,.182],[2.74,-.561,.142],[3.239,-1.013,.175],[3.533,-.977,.133]],
  P24:[[1.036,-.045,.172],[1.321,.002,.185],[1.844,.252,.179],[2.316,.179,.134],[2.74,-.208,.142],[3.375,-.918,.154]],
  K18:[[.945,.113,.149],[1.693,.179,.173],[2.325,.076,.128],[2.873,-.318,.146],[3.437,-.727,.089]],
  K23:[[1.195,.034,.129],[1.649,-.009,.154],[2.515,-.237,.13],[2.913,-.516,.161],[3.368,-.87,.132]],
  K25:[[.937,.007,.176],[1.344,.216,.226],[1.866,.138,.178],[2.479,-.343,.16],[2.966,-.881,.171],[3.376,-.973,.171]],
};

// Scale the luminous line to a flat seat in the black horn. The rail
// either side stands proud of the vitreous inlay so it catches a rim light.
function channel(h,F,at,a,b,bias=0){
  const point=(u,s,t)=>{
    const y=a+(b-a)*u,[x,w,r]=at(y);
    return [x+w*(bias+s),y,r+t];
  };
  const count=F.n(15,4);
  const stripe=(material,section)=>{
    const patch=F.strip(h,material,F.range(count,(_,u)=>section.map(([s,z])=>
      point(u,s*Math.min(1,.25+10*u,.25+10*(1-u)),z))));
    patch.userData.course=section.length;
    patch.userData.rims=section.map(([s])=>Math.abs(s)>.24?216:91);
  };
  stripe(F.dark,[[-.36,-.02],[-.29,.014],[.29,.014],[.36,-.02]]);
  stripe(F.energy,[[-.155,.012],[-.121,.026],[.121,.026],[.155,.012]]);
  if(F.high){
    for(const s of sides){
      F.thread(h,F.gold,F.range(count,(_,u)=>point(u,.329*s,.008)),.011,count);
    }
    for(const t of [.013,.988])F.stud(h,F.light,point(t,0,.019),.021);
  }
}

function overlays(limb,F,at){
  const {id,solar,elder,armor,ivory,gold,high,brass,light}=F;
  const ivoryBow=id==='P13';
  const plates=solar?[[.542,.979],[1.246,1.903],[1.963,2.233],[2.588,3.121],[3.258,3.707]]
    :elder?[[.552,1.394],[1.539,1.971],[2.618,3.114],[3.164,3.683]]
    :ivoryBow?[[.817,1.407],[1.409,2.058],[2.068,2.643],[2.662,3.269]]
    :[[.806,1.504],[1.511,2.161],[2.396,2.879],[3.127,3.616]];
  for(const [i,[a,b]] of plates.entries()){
    const flared=solar||elder||i%2===1;
    const material=solar?gold:ivoryBow?ivory:i%2&&F.device?F.accent:armor;
    const blueprint=[[0,.79],[.096,1.042],[.3,1.138],[.761,1.067],[.886,1.073],[1,.611]].map(([u,f])=>{
      const y=a+u*(b-a),[x,w,r]=at(y);
      const shift=flared?.049*u**3:-.081*u**3;
      return [y,x+shift,w*f,r+.038];
    });
    const coat=sweep(limb,F,material,blueprint,F.n(12,3));
    if(high)faces(limb,h=>{
      // An engraved chevron changes direction on each overlapping plate.
      for(const s of sides){
        const rail=F.range(12,(_,u)=>{
          const y=a+(b-a)*u,[x,w,r]=coat(y);
          return [x+s*w*(.726-.125*sin(u*pi)),y,r-.001];
        });
        F.thread(h,gold,rail,.012,12);
        const [x,w,r]=coat(a+.155*(b-a));
        F.stud(h,light,[x+s*w*.558,a+.155*(b-a),r+.006],.015);
      }
      const [x,,r]=coat(b);
      const [xx,ww,rr]=coat(b-.076);
      F.thread(h,brass,[[xx-.72*ww,b-.076,rr],[x,b,r],[xx+.72*ww,b-.076,rr]],.012,6);
    });
    if(solar&&i!==2||elder&&i%2===0||ivoryBow&&i!==1){
      faces(limb,h=>channel(h,F,coat,a+.062,b-.066,solar?0:-.211));
    }
  }
  for(const [a,b] of solar?[[.996,1.221],[2.256,2.57]]
    :ivoryBow?[[3.285,3.699]]:[[2.193,2.384],[2.893,3.114]]){
    if(!elder)faces(limb,h=>channel(h,F,at,a,b));
  }
}

// Panchala has a swept gold back and a thinner inner blade. Their open
// throat separates the scrolling vine from the uninterrupted light rail.
function panchala(limb,F,at){
  const {mid,high,light,brass,gold,ivory,blue,n}=F;
  const throat=sweep(limb,F,gold,[[.599,-.254,.003,.004],[.812,-.109,.081,.069],
    [1.096,-.011,.099,.079],[1.397,.018,.085,.071],[1.846,-.086,.066,.053],
    [2.194,-.191,.035,.027],[2.337,-.225,.003,.003]],n(24,8));
  if(!mid)return;
  faces(limb,h=>{
    // Taper the insets into points, with the bevel below the face
    // of the bordering gold wire. No separate cuffs interrupt the limb.
    function inset(curve,a,b,width,material){
      const rows=F.range(n(22,6),(_,t)=>{
        const y=a+t*(b-a),[x,w,r]=curve(y);
        const half=width*w*(.016+sin(pi*t)**.79);
        return [[x-half,y,r-.008],[x-.79*half,y,r+.009],
          [x+.79*half,y,r+.009],[x+half,y,r-.008]];
      });
      F.strip(h,material,rows);
      if(high)for(const i of [1,2])F.thread(h,light,rows.map(line=>line[i]),.008,22);
    }
    inset(throat,.725,1.931,.788,ivory);
    inset(at,.692,1.934,.644,blue);
    inset(at,2.869,3.657,.717,ivory);
    channel(h,F,at,1.966,2.926,-.187);
    if(!high)return;

    // Chase alternating leaves down the ivory crescent. Fit each stem
    // to the surface so the relief stays seated through the recurve.
    const vine=F.range(29,(_,t)=>{
      const y=.824+.942*t,[x,w,r]=throat(y);
      return [x+.119*w*sin(4*pi*t),y,r+.009];
    });
    F.thread(h,brass,vine,.009,28);
    for(let i=0;i<7;i++){
      const [x,y,z]=vine[i*3+2],s=i%2?1:-1;
      const [cx,w,r]=throat(y+.079);
      const dx=cx-x+s*.462*w;
      const leaf=F.leaf(h,brass,[x,y,z],Math.hypot(.079,dx),.017,-Math.atan2(dx,.079),r+.011-z);
      F.stud(leaf,light,[0,.041,.008],.01);
    }
    const plume=F.range(21,(_,u)=>{
      const y=.771+1.081*u,[x,w,r]=at(y);
      return [x-w*.318*sin(2*pi*u),y,r+.012];
    });
    F.thread(h,gold,plume,.012,21);
    for(let i=0;i<5;i++){
      const t=.191*i,y=.883+t,[x,w,r]=at(y);
      F.stud(h,light,[x+.392*w*cos(5*t),y,r+.012],.018);
    }
    const [tx,,tz]=at(3.291);
    const jewel=group(h,[tx,3.291,tz+.011],[0,0,.289]);
    jewel.scale.set(.051,.102,.041);
    F.ring(jewel,gold,[0,0,0],1,.159,undefined,14);
    F.rosette(jewel,[0,0,.051],.889);
  });
}

// Free-standing countercurves carry the load around the cut-outs.
function carving(limb,F,at){
  const {id,mid,high,solar,elder,gold,light,brass,ivory,armor,accent,energy}=F;
  const arc=(mat,points,widths)=>{
    F.horn(limb,mat,points.map(([x,y])=>[x,y,0]),widths,F.n(17,6,4),F.n(8,4,4));
    if(high)faces(limb,h=>F.thread(h,light,points.map(([x,y],i)=>[x,y,widths[i]*.947]),.009,19));
  };
  if(id==='P13'){
    arc(gold,[[.004,.643],[.256,.81],[.502,.789],[.626,.474]],[.112,.15,.083,.003]);
    arc(gold,[[.201,1.38],[.525,1.113],[.594,.838],[.626,.474]],[.117,.116,.077,.004]);
    if(mid){
      // A second, ivory-backed limb bridges the exposed turquoise rail.
      const bridge=[[.14,1.77],[.2,2.198],[-.048,2.688],[-.523,3.126],[-.886,3.525]];
      arc(ivory,bridge,[.125,.126,.109,.103,.014]);
      if(high)faces(limb,h=>{
        F.thread(h,gold,[[.14,1.77,.114],[.257,2.198,.107],[.014,2.688,.091],[-.471,3.126,.083],[-.886,3.525,.014]],.023,25);
        F.thread(h,brass,[[.14,1.77,.114],[.135,2.198,.099],[-.111,2.688,.09],[-.577,3.126,.075],[-.886,3.525,.014]],.014,25);
      });
      faces(limb,h=>{
        F.seal(h,[.307,.927,.122],.147);
        F.horn(h,gold,[[.026,.734,.092],[-.136,.811,.106],[-.251,1.017,.112],[-.11,1.35,.049]],
          [.066,.059,.039,.003],high?17:8,6);

      });
    }
  }else if(solar){
    if(mid)for(const y of high?[.677,1.525,2.841,3.438]:[.677,2.841]){
      const [x,w,r]=at(y);
      // Square-ended sun plates wrap the exposed dark bundles.
      sweep(limb,F,gold,[[y-.09,x,w*1.05,r+.038],[y-.066,x,w*1.38,r+.086],
        [y+.067,x-.015,w*1.38,r+.086],[y+.099,x-.03,w*1.014,r+.027]],6);
      faces(limb,h=>{
        F.panel(h,brass,[[x-w,y,r+.081],[x,y-.074,r+.093],[x+w,y,r+.081],[x,y+.074,r+.089]],.014,.011);
        F.stud(h,light,[x,y,r+.107],.035);
      });
    }
    arc(gold,[[-.485,2.711],[-.808,3.096],[-1.099,3.262],[-1.207,3.2]],[.111,.107,.076,.003]);
  }else if(elder){
    arc(ivory,[[.044,1.354],[.069,1.75],[.112,2.15],[.054,2.522],[-.176,2.906]],[.103,.136,.059,.085,.118]);
    arc(gold,[[-.229,2.942],[-.524,2.942],[-.683,2.791],[-.721,2.605]],[.168,.109,.066,.003]);
    if(mid)arc(armor,[[-.328,3.211],[-.711,3.201],[-.856,3.351],[-.903,3.655]],[.172,.117,.071,.007]);
  }else if(F.device==='tiger'){
    for(let i=0;i<(mid?4:2);i++){
      const y=.908+i*.259,[x]=at(y);
      arc(ivory,[[x+.077,y],[x+.301,y+.063],[x+.421,y+.157],[x+.549,y+.413]],[.119,.102,.062,.003]);
    }
  }else if(F.device==='cobra'){
    for(const s of sides){
      arc(s>0?armor:gold,[[-.874,3.328],[-.868+s*.132,3.54],[-.834+s*.171,3.82],[-.79+s*.222,4.11]],
        [.141,.111,.072,.002]);
    }
    if(mid)for(let i=0;i<8;i++){
      const y=.927+i*.146,[x,w,r]=at(y);
      sweep(limb,F,i%2?accent:armor,[[y,x,w,r],[y+.06,x,w*1.31,r+.063],[y+.207,x-.045,w*.78,r+.021]],6);
    }
  }else if(F.device==='spokes'){
    if(mid)faces(limb,h=>F.seal(h,[.38,1.437,.161],.152,'wheel'));
    else F.ring(limb,gold,[.38,1.437,0],.338,.054);
  }else if(F.device==='plume'){
    for(let j=0;j<(mid?4:2);j++){
      const y=1.301+j*.229,[x]=at(y),q=group(limb,[x+.054,y,-.026*j],[0,0,-1.094+j*.221]);
      sweep(q,F,armor,[[0,0,.045,.064],[.492,.045,.134,.083],[.748,.064,.084,.037],[.907,-.032,.003,.003]],high?9:4);
      if(mid)faces(q,h=>{
        F.orb(h,accent,[.053,.56,.078],.078,.149,.032,high?10:5);
        F.orb(h,energy,[.053,.567,.11],.039,.073,.016,high?8:4);
        F.thread(h,gold,[[0,.013,.057],[.039,.334,.078],[.057,.443,.081]],.016);
      });
    }
  }else if(F.device==='beads'){
    arc(accent,[[.048,.66],[.49,1.214],[.428,1.781],[.148,2.389]],[.065,.104,.083,.011]);
    if(mid)faces(limb,h=>{
      const path=F.range(high?14:8,(_,t)=>[.079+.237*sin(pi*t),.855+t*1.37,.176]);
      F.thread(h,brass,path,.021,path.length);
      path.forEach((p,i)=>F.orb(h,i%4?F.leather:gold,p,.061,.068,.059,high?8:5));
    });
  }else{
    for(const s of sides){
      const line=F.range(mid?16:6,(_,u)=>{
        const y=.671+u*2.768,[x,w]=at(y);
        return [x+s*(w+.056*sin(pi*u)),y,0];
      });
      F.thread(limb,s>0?ivory:brass,line,.044,line.length);
    }
    if(mid)for(const y of [1.123,1.781,2.249,2.881]){
      const [x,w]=at(y);
      F.ring(limb,gold,[x,y,0],w+.084,.031,[pi/2,0,0],12).scale.y=.739;
    }
  }
}

export function bow(g,F,reach,sockets){
  const {n,high,mid,gold,brass,iron,light}=F;
  const base=group(g,undefined,[0,-pi/2,0]);
  F.rod(base,F.leather,[0,-.578,0],[0,.578,0],.089,.089,n(16,8,5));
  binding(base,F,-.369,.371,.088,11,F.dark);
  if(mid){
    for(const s of sides)ferrule(base,F,s*.403,.113,.059);
    F.horn(g,brass,[[-.064,.097,0],[-.092,.218,0],[-.138,.251,0],[-.196,.263,0]],
      [.044,.033,.019,.014],high?12:5,6);
    F.rod(g,F.ivory,[-.156,.263,-.061],[-.156,.263,.057],.014);
  }
  const hinges=[];
  for(const s of sides){
    const hinge=group(base,[0,s*hingeY,0],undefined,true);
    const scale=(reach-hingeY)/(endY-hingeY);
    const limb=group(hinge,[0,-s*scale*hingeY,0]);
    limb.scale.y=s*scale;
    hinges.push(hinge);
    sockets[s>0?'bowTop':'bowBottom']=group(limb,[-brace,endY,0]);
    const stations=[[.429,0,.088,.091],[.539,0,.126,.125],
      ...patterns[F.id].map(([y,x,w,r])=>[y,x,w,r??.089+.049*(1-y/endY)]),[endY,-brace,.073,.063]];
    const rank=F.id==='P03';
    const at=sweep(limb,F,rank?gold:mid?iron:F.solar?gold:F.armor,stations,n(42,11));
    if(rank)panchala(limb,F,at);
    else carving(limb,F,at);
    if(!mid)continue;
    if(!rank)overlays(limb,F,at);
    F.rod(limb,gold,[-brace,endY,-.096],[-brace,endY,.096],.077,.077,n(14,7));
    for(const v of sides){
      F.ring(limb,brass,[-brace,endY,v*.064],.076,.018,undefined,n(16,7));
      F.stud(limb,light,[-brace,endY,v*.099],.044);
    }
    // The transverse pin sits at the actual pivot throughout the draw.
    F.rod(limb,brass,[0,hingeY,-.122],[0,hingeY,.122],.134,.134,n(16,7));
    faces(limb,h=>{
      F.ring(h,gold,[0,hingeY,.125],.102,.018,undefined,n(18,7));
      F.orb(h,F.lens,[0,hingeY,.131],.076,.076,.033,n(10,5));
      if(high){
        F.rosette(h,[0,hingeY,.163],.053);
        const path=F.range(53,(_,t)=>{
          const y=.553+3.206*t,[x,w,r]=at(y);
          return [x-.727*w,y,r-.013];
        });
        F.thread(h,gold,path,.015,54);
      }
    });
  }
  const tip=[0,reach,-brace];
  return angle=>{
    hinges[0].rotation.z=-angle;
    hinges[1].rotation.z=angle;
    tip[1]=hingeY+(reach-hingeY)*cos(angle)-brace*sin(angle);
    tip[2]=-brace*cos(angle)-(reach-hingeY)*sin(angle);
    return tip;
  };
}

// Twin barbs with a separately honed edge. Both tapers terminate at the
// projectile socket so the shot can take over on the release frame.
export function broadhead(g,F,width,length){
  const {mid,high,energy,lens,light}=F;
  for(const s of sides){
    const wing=group(g);wing.scale.x=s;
    const point=(u,x,z)=>{
      const w=width*(1-u);
      return [w*x,length*(u+.291*(1-u)*(1-x)),z*w];
    };
    const span=(material,section)=>{
      F.strip(wing,material,F.range(high?8:2,(_,u)=>section.map(([x,z])=>point(.995*u,x,z))));
    };
    faces(wing,h=>{
      F.strip(h,lens,[[point(0,0,.39),point(0,.71,.155)],[point(.998,0,.39),point(.998,.71,.155)]]);
    });
    span(energy,[[.71,.155],[1,0],[.71,-.155]]);
    if(high)for(const side of sides){
      F.thread(wing,light,[point(0,.02,.39*side),point(.01,.531,.215*side),point(.04,.94,.035*side)],.006,5);
    }
  }
  if(mid)sweep(g,F,energy,[[0,0,width*.16,width*.102],[length*.241,0,width*.32,width*.52],
    [length,0,.001,.001]],high?9:3,[[-1,0],[0,1],[1,0],[0,-1]]);
  else F.rod(g,energy,[0,0,0],[0,length,0],width*.31,.001,4);
}

export function arrow(g,F){
  const {mid,high,solar,energy,ivory,brass,gold}=F;
  const h=group(g,undefined,[pi/2,0,0]);
  const divine=F.type===13,base=solar?3.962:4.031;
  const lightShaft=energy.clone();
  lightShaft.emissiveIntensity=4.1;
  lightShaft.color.set(solar?0xff4621:0x19ebff);
  const wood=divine?lightShaft:high?F.mat(F.K?0x803b1f:0x96501d,.13,.47):F.steel;
  F.rod(h,wood,[0,mid?.034:0,0],[0,base+.141,0],divine?.021:.029,.023,F.n(12,6,4));
  broadhead(group(h,[0,base,0],[0,pi*.461,0]),F,solar?.141:.122,4.53-base);
  if(!mid)return;
  // Leave room for the fingertips to roll forward over the nock. The
  // forward binding still clears the riser when the string returns to brace.
  const tail=.307,front=.724;
  for(const y of [tail,front,base-.012]){
    F.rod(h,gold,[0,y-.037,0],[0,y+.029,0],.037,.034,8);
    binding(h,F,y-.036,y+.033,.035,4,brass);
  }
  // Short gilded lips straddle the serving at the origin. Round the
  // throat forward along both slopes of the cord, clear of the glove.
  for(const s of sides){
    F.shell(h,gold,[[-.014,.004,.008,0,s*.027],[-.008,.008,.015,0,s*.027],
      [.007,.009,.018,0,s*.027],[.022,.011,.019,0,s*.023],[.042,.011,.015,0,s*.015]],
      high?10:6,([x,y,z])=>[x,y+.47*Math.abs(z),z]);
  }
  F.shell(h,brass,[[.019,.003],[.027,.016],[.037,.031],[.043,.031],[.055,.024],[.064,.023]],high?12:6);
  if(high)F.rod(h,gold,[0,.047,0],[0,.054,0],.031,.029,10);
  const vane=F.elder?ivory:divine?F.lens:F.accent;
  for(let j=0;j<3;j++){
    const blade=group(h,undefined,[0,.478+j*2*pi/3,0]);
    // Each feather wraps into the flight direction. The notches are cut
    // into the outer edge only, leaving an unbroken binding to the shaft.
    const at=(u,v)=>{
      const notch=sin(42*u+2*j)*sin(23*u+j);
      const barb=v*v*(.0017*sin(103*u+3*j)-.014*Math.max(0,notch)**5);
      const quill=(.058+.03*sin(pi*u))*(1-u**2.1);
      const r=.019+v*(quill+.004+barb);
      const angle=.28*u+.08*v*(1-v)+.029*v*sin(19*u+j);
      return [r*cos(angle),tail+.029+(front-tail-.061)*u-v*(1-u)*.054,r*sin(angle)];
    };
    const feather=F.strip(blade,vane,F.range(high?48:5,(_,u)=>[at(u,0),at(u,.38),at(u,1)]));
    if(high){
      feather.userData.course=3;
      feather.userData.rims=[46,129,214];
      for(let i=0;i<14;i++){
        const u=.128+.061*i+.009*sin(i*3.86+j);
        const end=at(u-.104,.86+.059*sin(i*1.67+j));
        F.rod(blade,i===1?gold:vane,at(u,0),end,i===1?.0028:.0016,.00036,4);
      }
    }
  }
  if(high){
    for(const side of sides)F.rod(h,divine?F.light:brass,[side*.019,front+.031,0],[side*.02,base-.06,0],.004,.004,5);
    F.shell(h,brass,[[base-.155,.027],[base-.106,.039],[base-.055,.038],[base-.041,.047],[base+.017,.033]],12);
  }
}
