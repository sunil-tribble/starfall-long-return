import {group,sides,pi,sin,cos} from './armor-forge.mjs';
import {ivoryDie} from './armor-arsenal.mjs';

// Every emblem is modeled in relief. The parent frame is the plane tangent
// to the cuirass, positive Z is out of the metal. Engraving and fretwork
// simplify separately from the profile of the shoulder or weapon.
function pair(g,fn){
  for(const s of sides){
    const h=group(g);h.scale.x=s;
    fn(h,s);
  }
}

function beads(g,F,points,r,stone){
  const {n,high,mid,gold,brass,orb,thread,stud}=F;
  if(!mid)return;
  thread(g,brass,points,r*.381,points.length);
  if(high)points.forEach((p,j)=>{
    orb(g,j%5?stone:gold,p,r,r*.934,r*.889,7);
    if(j%5===0)stud(g,gold,[p[0],p[1],p[2]+r*.872],r*.278);
  });
  else for(let i=0;i<points.length;i+=2)orb(g,stone,points[i],r*1.11,r,r,n(7,5));
}

function bird(g,F,swan){
  const {mid,gold,brass,light,ivory,leaf,horn,orb}=F;
  pair(g,Fan=>{
    const count=mid?5:2;
    for(let i=count-1;i>=0;i--){
      const u=i/(count-1);
      leaf(Fan,gold,[.022,-.133+.118*u,.021-.013*u],.403+.141*u,.094,-1.723+.952*u,-.074,true);
      if(mid)leaf(Fan,ivory,[.062,-.134+.156*u,.056-.014*u],.336+.132*u,.061,-1.673+.903*u,-.079);
    }
  });
  orb(g,ivory,[0,-.125,.075],.131,.148,.065);
  if(swan){
    horn(g,ivory,[[0,-.109,.105],[-.109,.108,.097],[-.098,.29,.093],[0,.331,.086],[.076,.281,.083]],
      [.119,.063,.039,.068,.041],F.n(23,11,6));
    orb(g,brass,[.023,.299,.139],.016);
    horn(g,gold,[[.066,.295,.094],[.104,.241,.097],[.149,.22,.081]],[.046,.031,.003],6,5);
  }else{
    for(let i=-1;i<=1;i++)leaf(g,light,[0,-.269,.126],.679-.126*Math.abs(i),.067,-.276*i,.013,true);
    F.seal(g,[0,-.087,.155],.086);
  }
}

function mount(g,F){
  const {gold,brass,iron,light,energy,ivory,horn,thread,panel,orb,mid}=F;
  const h=group(g,[-.015,.036,0]);
  panel(h,gold,[[-.319,-.322],[-.205,-.029],[-.193,.214],[-.114,.383],[.116,.217],[.304,-.105],[.211,-.141],[.072,-.028],[-.048,-.037],[.036,-.301]],.103);
  panel(h,ivory,[[-.193,-.288,.084],[-.124,.128,.099],[.048,.149,.081],[.219,-.086,.029],[.046,-.019,.083],[-.061,-.052,.096],[-.012,-.284,.04]],.05,.037);
  for(let i=0;i<(mid?4:2);i++)horn(h,brass,[[-.147,.268-i*.121,0],[-.261,.204-i*.118,0],[-.469,.052-i*.123,-.029]],[.043,.081,.003],7,5);
  if(mid){
    thread(h,iron,[[.259,-.081,.076],[.144,-.009,.093],[.022,.178,.113],[-.122,.119,.137]],.017);
    thread(h,light,[[.198,-.069,.104],[.236,-.022,.07],[.218,.018,.074]],.018);
    orb(h,iron,[.028,.114,.121],.043,.034,.021);
    orb(h,energy,[.036,.118,.142],.019,.015,.014);
  }
}

function beast(g,F){
  const {device,n,mid,high,gold,ivory,dark,iron,brass,light,energy,panel,horn,rod,stud,thread}=F;
  const wolf=device==='wolf',tusk=device==='tusk',bull=device==='bull';
  const mask=tusk?brass:bull?iron:wolf?ivory:gold;
  const cheeks=tusk?light:bull?brass:wolf?gold:dark;
  panel(g,dark,[[-.296,.083],[0,.157],[.296,.083],[.118,-.278],[0,-.349],[-.118,-.278]],.121);
  pair(g,h=>{
    panel(h,mask,[[0,.313,.036],[.238,.293,.026],[.383,.143,.008],[.207,-.006,.051],[0,.104,.104]],.11);
    panel(h,mask,[[.031,.031,.163],[.331,.072,.082],[.279,-.139,.076],[.089,-.183,.132],[0,-.083,.174]],.051);
    panel(h,dark,[[.015,.137,.166],[.273,.212,.114],[.161,.068,.186],[.063,.054,.148]],.037);
    panel(h,energy,[[.051,.107,.201],[.226,.166,.168],[.127,.087,.207]],.024);
    if(bull||tusk){
      const path=bull?[[.147,.172,.052],[.419,.214,.072],[.532,.351,.023],[.487,.539,-.058]]:
        [[.127,-.213,.133],[.348,-.183,.162],[.419,-.023,.192],[.398,.141,.174]];
      horn(h,ivory,path,[.121,.086,.039,.002],n(18,8,4));
      if(mid)rod(h,gold,path[0],path[1],.131,.091);
    }else{
      panel(h,mask,[[.129,.161],[.238,.305],[.366,wolf?.448:.322],[.34,.109]],.079);
      horn(h,ivory,[[.103,-.12,.174],[.129,-.226,.191],[.112,-.322,.168]],[.053,.033,.003],n(9,6,3),6);
    }
    if(mid){
      for(let i=0;i<3;i++){
        const y=.081-.109*i;
        panel(h,i%2?mask:cheeks,[[.202,y,.095],[.391,y+.082,.036],[.283,y-.092,.077]],.037);
      }
      thread(h,gold,[[.01,.21,.151],[.116,.246,.149],[.281,.25,.088]],.014);
      if(high){
        thread(h,light,[[0,-.221,.186],[.061,-.202,.194],[.111,-.233,.169]],.011);
        for(let i=0;i<3;i++)stud(h,light,[.16+.044*i,-.071-.024*i,.174],.012);
      }
    }
  });
  panel(g,mask,[[0,.277,.171],[.022,.124,.168],[.089,-.121,.206],[-.089,-.121,.206],[-.022,.124,.168]],.051);
  panel(g,dark,[[0,-.177,.241],[.109,-.088,.213],[0,-.068,.219],[-.109,-.088,.213]],.043);
}

function scorpion(g,F){
  const {mid,high,armor,gold,light,dark,orb,thread,horn,rod}=F;
  const path=[[-.026,-.173,.063],[-.109,-.254,.049],[-.231,-.244,.05],[-.334,-.165,.061],[-.375,-.011,.047],[-.346,.181,.036],[-.243,.309,.038],[-.081,.397,.028],[.096,.39,.029],[.186,.319,.046],[.178,.229,.066]];
  thread(g,gold,path,.043,14);
  if(mid)path.forEach(p=>orb(g,gold,p,.073,.067,.068,7));
  horn(g,F.ivory,[path.at(-2),path.at(-1),[.067,.193,.141]],[.065,.047,.002],7,5);
  for(let i=0;i<4;i++)orb(g,i%2?gold:armor,[.021,-.177+i*.073,.126],.129-i*.013,.096,.081,8);
  pair(g,h=>{
    for(let i=0;i<(mid?3:1);i++)thread(h,gold,[[.06,-.107+.07*i,.121],[.174,-.103+.063*i,.113],[.237,-.261+.11*i,.127]],.019,5);
    horn(h,light,[[.039,.037,.123],[.214,.098,.124],[.246,.176,.141],[.176,.222,.139]],[.037,.067,.032,.001],9,6);
    if(high)rod(h,dark,[.032,.033,.214],[.029,.064,.208],.014);
  });
}

function cobra(g,F){
  const {gold,armor,accent,light,energy,horn,leaf,panel,mid,thread}=F;
  pair(g,h=>{
    panel(h,gold,[[0,.354],[.238,.294],[.439,.114],[.202,-.283],[.067,-.327],[0,-.149]],.059);
    panel(h,armor,[[.042,.283,.079],[.238,.228,.073],[.355,.101,.041],[.203,-.194,.053],[.091,-.181,.063]],.031);
    leaf(h,accent,[.162,-.031,.093],.236,.067,-.388,.012);
    leaf(h,light,[.197,.041,.127],.127,.037,-.316,.013);
    if(mid){
      thread(h,gold,[[.043,.242,.111],[.237,.21,.124],[.31,.106,.103],[.254,-.053,.086]],.018);
      panel(h,energy,[[.021,.214,.224],[.12,.244,.161],[.051,.156,.204]],.018);
    }
  });
  horn(g,gold,[[0,-.31,.109],[-.083,-.107,.148],[.018,.074,.159],[0,.225,.138],[0,.314,.083]],[.052,.065,.063,.11,.027],13,7);
}

// A lotus and a halo are the visual signatures of the two lead archers.
// Short scrolls and a second row of leaves hold up in a tight side shot.
function lotusHeart(g,F){
  const {high,gold,ivory,light,brass,accent,leaf,horn,orb,thread,stud}=F;
  const bowl=group(g,[0,-.247,.049]);
  for(let i=-4;i<=4;i++){
    const a=i*.335,m=Math.abs(i)/4;
    const petal=group(bowl,[0,.037*m,-.043*m],[0,0,a]);
    const h=.618-.193*m;
    leaf(petal,gold,[0,0,0],h,.091,0,-.043,true);
    leaf(petal,i%2?brass:light,[0,.069,.031],h*.76,.058,0,-.031);
    if(high){
      thread(petal,light,[[0,.031,.046],[0,h*.473,.085],[0,h*.843,.042]],.009);
      for(let k=0;k<5;k++)stud(petal,ivory,[0,h*(.274+k*.104),.075-.017*(k>2)],.011);
    }
  }
  if(high)pair(bowl,h=>{
    horn(h,gold,[[.021,.033,.12],[.233,.041,.101],[.433,.127,.031],[.409,.21,.05],[.349,.217,.081],[.351,.174,.097]],
      [.014,.024,.019,.015,.011,.004],23,7);
    thread(h,brass,[[.017,-.042,.108],[.207,-.011,.062],[.431,.061,.044]],.014);
    orb(h,accent,[.389,.183,.079],.024,.023,.015);
  });
  F.seal(bowl,[0,.038,.129],.107);
}

function ray(g,F){
  const {mid,high,light,brass,ivory,energy,iron,gold,panel,leaf,thread,seal,ring,rod,horn,orb}=F;
  switch(F.device){
    case 'spokes':
      seal(g,[0,0,.052],.166,'wheel');
      if(high)for(let i=0;i<12;i++)leaf(group(g,undefined,[0,0,i*pi/6]),light,[0,.328,.044],.207,.066,.561,-.02);
      break;
    case 'beads':
      for(let i=-1;i<=1;i++){
        const h=group(g,[i*.108,-.334,.133]);
        horn(h,ivory,[[0,0,0],[0,.249,0],[.031,.416,0],[0,.602-.069*Math.abs(i),0]],[.024,.043,.033,.002],11,7);
      }
      orb(g,gold,[0,-.015,.182],.083,.079,.032);
      if(mid){
        const arc=F.range(25,(_,u)=>[(u-.5)*.874,.34-.627*sin(pi*u),.071]);
        beads(g,F,arc,.057,F.leather);
      }
      break;
    case 'arrow':
      for(let i=-1;i<=1;i++){
        const h=group(g,[0,-.139,.073-.036*Math.abs(i)],[0,0,.674*i]);
        rod(h,gold,[0,-.231,0],[0,.398,0],.019);
        panel(h,light,[[-.093,.261],[0,.513],[.093,.261],[0,.308]],.025,.028);
        if(mid)for(const sign of sides)leaf(h,ivory,[0,-.066,.027],.158,.036,sign*2.73);
      }
      ring(g,brass,[0,0,.009],.286,.041);
      break;
    case 'star':
      for(let i=0;i<8;i++){
        const h=group(g,undefined,[0,0,i*pi*.25]);
        leaf(h,i%2?gold:light,[0,.056,.054],i%2?.297:.431,.067,0,-.064,true);
      }
      seal(g,[0,.02,.138],.103);
      if(mid)ring(g,light,[0,0,.036],.253,.017);
      break;
    case 'fire':
      for(let i=-2;i<=2;i++){
        const h=group(g,[i*.093,-.306,.081-i*i*.008],[0,0,-i*.231]);
        const length=.812-.13*Math.abs(i);
        horn(h,i%2?gold:brass,[[0,0,0],[.028,length*.291,0],[-.036,length*.638,-.041],[.063,length,-.091]],
          [.056,.114,.053,.002],F.n(17,9,4));
        if(mid)leaf(h,energy,[0,.029,.136],length*.614,.041,.127,-.071);
      }
      break;
    case 'plume':
      for(let i=-2;i<=2;i++){
        const h=group(g,[0,-.372,.071-i*i*.009],[0,0,i*.344]);
        leaf(h,light,[0,0,0],.823,.134,0,-.066,true);
        leaf(h,F.armor,[0,.043,.033],.733,.108,0,-.043);
        if(mid){
          orb(h,F.accent,[0,.549,.077],.083,.119,.034);
          orb(h,energy,[0,.527,.106],.038,.059,.019);
          thread(h,gold,[[0,0,.086],[0,.191,.111],[0,.431,.096]],.015);
        }
      }
      break;
    case 'dice':{
      const die=ivoryDie(g,F,.212);
      die.rotation.set(-.404,.612,.22);
      ring(g,light,[0,0,0],.374,.024);
      if(mid)ring(g,iron,[0,0,0],.431,.036);
      break;
    }
  }
}

export function heraldry(chest,F){
  const {device,high,mid,seal,lotus,gold,light,brass,ivory,thread,stud,range}=F;
  const g=group(chest,[0,1.91,.808]);
  if(!mid){
    if(device==='lotus')lotus(g,[0,-.244,0],.581);
    else seal(g,[0,0,0],.25);
    return;
  }
  if(device==='lotus')lotusHeart(g,F);
  else if(device==='swan'||device==='wing')bird(g,F,device==='swan');
  else if(device==='horse')mount(g,F);
  else if(device==='scorpion')scorpion(g,F);
  else if(device==='cobra')cobra(g,F);
  else if(['bull','tiger','tusk','wolf'].includes(device))beast(g,F);
  else ray(g,F);
  if(!high)return;
  // Inset arc of repousse beading along the lower rim of the gorget.
  pair(g,h=>{
    const line=range(17,(_,u)=>[.391*u,-.533+.417*u,.012+.018*sin(pi*u)]);
    thread(h,gold,line,.012,16);
    for(const [x,y,z] of line)stud(h,light,[x,y,z+.017],.014);
    if(device==='beads'){
      for(let j=0;j<2;j++){
        const necklace=range(31,(_,u)=>[.521*u,.611-(1.117+.102*j)*cos(u*pi*.499),.059-.167*u*u]);
        beads(h,F,necklace,.041,j?ivory:F.leather);
      }
    }
    if(device==='lotus'){
      const rim=range(18,(_,u)=>[.573*u,.323+.046*sin(8*u),-.035-.081*u*u]);
      beads(h,F,rim,.023,ivory);
      thread(h,brass,rim.map(([x,y,z])=>[x,y+.034,z]),.013);
    }
  });
}

// Shoulder guards are fitted in a mirrored outward frame. The crown of
// each guard is rigid on the shoulder joint, independent of upper arm roll.
export function shoulderGuard(h,s,F){
  const {device,id,n,mid,high,light,ivory,brass,iron,gold,lens,energy,leather,
    armor,accent,leaf,horn,stud,panel,thread,seal,orb,rod,range,ring}=F;
  const g=group(h);g.scale.x=s;
  const plate=group(g,[.237,.096,.642],[-.271,.32,0]);
  const pale=device==='lotus'||device==='wing'||id==='K15'||device==='swan';
  const split=device==='arrow'||device==='scorpion'||device==='fire'||device==='spokes';
  const tusks=device==='tusk'||device==='wolf'||device==='bull'||device==='tiger';
  if(device==='beads'||device==='dice'){
    const temple=group(g,[.427,.008,.452],[-.261,.706,0]);
    const r=device==='beads'?.519:.401;
    orb(temple,brass,[0,0,0],r,r,r*.288,n(25,13,6));
    orb(temple,accent,[0,0,.083],r*.836,r*.836,r*.259,n(23,11,6));
    ring(temple,gold,[0,0,.126],r*.797,.033);
    seal(temple,[0,0,.244],.129);
    if(mid){
      for(let i=0;i<n(15,9);i++){
        const a=i*2*pi/n(15,9);
        const item=group(temple,undefined,[0,0,a]);
        leaf(item,i%2?gold:ivory,[0,.153,.165],r*.421,.059,0,-.01);
      }
      const cord=range(n(24,13),(_,u)=>[-.426+.948*u,.384-.77*sin(u*pi),.101+.051*sin(u*pi)]);
      beads(temple,F,cord,.068,leather);
      if(high){
        const path=range(34,(_,u)=>[.465*sin(u*pi*2),.465*cos(u*pi*2),.081]);
        beads(temple,F,path,.045,gold);
        for(let j=0;j<3;j++){
          const x=.083*j-.078;
          horn(temple,accent,[[x,-.358,.173],[x,-.514,.169],[x+.057,-.756,.159]],[.026,.06,.013],12,7);
          orb(temple,gold,[x,-.439,.169],.053);
        }
      }
    }
    return;
  }
  if(tusks){
    const outward=group(g,[.651,.052,.226],[-.151,1.031,.043]);
    const height=device==='bull'?.641:device==='tusk'?.739:.389;
    const reach=device==='wolf'?.576:.497;
    const points=[[0,0,.129],[.037,height*.321,.361],[.009,height*.813,.491],[.023,height+.151,reach-.141]];
    horn(outward,device==='bull'?iron:ivory,points,[.206,.161,.071,.002],n(21,10,6),n(15,7,4));
    rod(outward,gold,points[0],points[1],.229,.18);
    if(mid){
      const d=group(plate,[0,-.092,.042]);d.scale.setScalar(.823);
      beast(d,F);
      if(high)for(const sign of sides){
        const p=group(outward,[.243*sign,-.042,-.016],[.08,.273*sign,.216*sign]);
        horn(p,device==='wolf'?iron:ivory,points.map(a=>a.map(v=>v*.756)),[.117,.09,.057,.003],14,8);
        stud(p,gold,[0,.051,.131],.073);
      }
    }
    return;
  }
  // Beaten metal rises from a curved edge at the armpit to a raised
  // crest beyond the shoulder. A second, inset band follows the bevel.
  const rise=pale?.177:split?.266:device==='sun'?.174:.097;
  const throwX=pale?.249:split?.153:0;
  const outline=[[-.23,.204,.597],[.116,-.104,.718],[.478,-.087,.597],[.814,.192,.311],
    [.724+throwX,.493+rise,.139],[.243,.529,.377],[-.087,.409,.568]];
  panel(g,brass,outline,.087,.093);
  const layer=(s,d)=>outline.map(([x,y,z])=>[.284+(x-.284)*s,.183+(y-.183)*s,.471+(z-.471)*s+d]);
  panel(g,device==='sun'?gold:split?armor:accent,layer(.927,.036),.112,.066);
  if(mid){
    thread(g,light,layer(.956,.033).slice(0,5),.022,17);
    if(high){
      const line=layer(.812,.082);
      thread(g,gold,line.slice(0,5),.013,23);
      thread(g,brass,line.slice(4),.015,14);
      for(let j=0;j<11;j++){
        const u=j*.1;
        stud(g,light,[.134+.614*u,-.049+.183*u*u,.769-.129*u-.231*u*u],.017);
      }
    }
  }
  if(pale||device==='plume'){
    const plume=device==='plume',count=n(plume?5:7,4,3);
    for(let j=count-1;j>=0;j--){
      const t=j/(count-1),l=.982-.297*t;
      const feather=group(g,[.193+.281*t,.244-t*.141,.498-.152*t],[-.337,.638,-.514-t*1.151]);
      leaf(feather,gold,[0,0,0],l,.131,0,-.146,true);
      if(mid){
        leaf(feather,plume?armor:ivory,[0,.021,.026],l*.919,.103,0,-.128);
        if(high){
          for(const sign of sides){
            for(let k=0;k<8;k++){
              const u=.191+.078*k;
              const y=l*u,z=.097-.126*u*u;
              const edge=sin(u*pi)*.087;
              rod(feather,brass,[sign*.006,y-.027,z],[edge*sign,y+.045,z-.03],.004,.003,4);
            }
          }
          thread(feather,light,[[0,.017,.062],[0,.25*l,.079],[0,.563*l,.057],[0,.803*l,.011],[0,.919*l,-.039]],.01);
        }
        if(plume){
          orb(feather,accent,[0,l*.696,.063],.092,.12,.034);
          orb(feather,lens,[0,l*.697,.086],.059,.081,.037);
        }
      }
    }
    if(mid&&id!=='K15'){
      const h=group(plate,[.008,.046,.094]);
      F.lotus(h,[0,-.11,0],.221,gold,5);
      if(high)seal(h,[0,-.083,.047],.064);
    }
  }else if(device==='sun'){
    // Corona of the solar armor. Alternating tongues and broad rays make
    // the gold silhouette distinct against the red mantle.
    const facing=group(g,[.287,.19,.657],[-.362,.28,.091]);
    const count=n(11,7,4);
    for(let i=0;i<count;i++){
      const a=(i/(count-1)-.5)*2.843;
      const ray=group(facing,[0,.023,-.018],[0,0,a-.353]);
      const height=.478+.168*(i%2)+.031*cos(3*a);
      horn(ray,i%2?gold:brass,[[0,.079,.031],[.005,.226,.022],[.016,height*.736,-.057],[.083,height,-.137]],
        [.025,.083,.043,.001],n(15,8,4),n(9,6,4));
      if(high){
        thread(ray,light,[[0,.179,.084],[.013,.318,.021],[.079,height-.027,-.112]],.009);
        orb(ray,i%2?brass:gold,[.002,.267,.086],.023,.047,.027,7);
      }
    }
    orb(facing,brass,[0,0,.056],.245,.213,.112);
    seal(facing,[0,.021,.159],.159);
    if(high){
      ring(facing,gold,[0,.021,.146],.211,.016);
      for(let j=0;j<18;j++){
        const a=j*pi/9;
        stud(facing,light,[.181*sin(a),.021+.181*cos(a),.162],.017);
      }
    }
  }else if(split){
    for(let j=0;j<3;j++){
      const t=j*.5,p=group(g,[.13+.36*t,.131,.514-.171*t],[-.232,.573,-.239-.545*t]);
      const l=.821-.171*t;
      if(device==='fire'){
        horn(p,gold,[[0,0,0],[.094,.25,-.093],[.041,.497,-.19],[.093,l,-.231]],[.096,.139,.068,.002],n(15,7,4));
        if(mid)leaf(p,energy,[0,.033,.054],.601,.041,-.057,-.173);
      }else{
        leaf(p,light,[0,0,0],l,.164,0,-.123,true);
        if(mid)leaf(p,accent,[0,.017,.041],l*.897,.121,0,-.112,true);
      }
    }
    if(mid){
      const medallion=group(plate,[0,.048,.119]);
      if(device==='spokes')seal(medallion,[0,0,0],.099,'wheel');
      else if(device==='arrow'){
        for(let i=-1;i<=1;i++){
          const notch=group(medallion,[0,.013,0],[0,0,i*.603]);
          rod(notch,light,[0,-.191,0],[0,.212,0],.017);
          panel(notch,gold,[[-.063,.161],[0,.29],[.063,.161],[0,.184]],.02);
        }
      }else seal(medallion,[0,0,0],.147);
    }
  }else if(mid){
    const h=group(plate,[0,.03,.108]);h.scale.setScalar(.615);
    if(device==='cobra')cobra(h,F);
    else mount(h,F);
  }
}
