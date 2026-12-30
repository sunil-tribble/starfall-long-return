import {X,Y,Z,O,sides,pi,group,joint,mul} from './machines-forge.mjs';
import {crown,louvres} from './machines-die.mjs';

function foot(f,ankle,s,small,z) {
  const {p,k,mid,hi,loft,cyl,block,hub}=f;
  const base=group(ankle,O,[0,(z<0?pi:0)+s*(small?.52:.13),0]);
  base.scale.setScalar(small?.59:1);
  const guard=small?p.trim:k?p.steel:p.armor;
  block(base,[0,-.184,-.018],[.489,.092,.793],p.black);
  loft(base,[[-.437,-.071,.39,.19],[-.216,-.016,.58,.268],[.107,.014,.61,.315],[.328,-.05,.491,.227]],p.iron);
  cyl(base,[0,.052,.046],X,.169,.642,p.dark);
  for(const t of sides) {
    const claw=group(base,[t*.231,0,.032],[0,.242*t,0]);
    loft(claw,[[-.103,.026,.159,.205],[.127,.043,.19,.234],[.31,-.062,.242,.225],[.481,-.13,.217,.138]],guard);
    if(!mid)continue;
    block(claw,[0,-.186,.299],[.233,.088,.413],p.dark);
    hub(base,[t*.313,.052,.046],mul(X,t),.121,.079,p.bronze);
    if(hi) {
      for(let i=0;i<4;i++)block(claw,[0,-.178,.458-.092*i],[.261,.051,.053],p.steel,.12);
      block(claw,[0,-.027,.269],[.123,.046,.229],p.bronze,.12,[.476,0,0]);
      cyl(claw,[0,-.10,.485],Z,.035,.017,p.bright,6);
      f.ram(base,[t*.206,.002,-.135],[t*.287,-.113,-.432],.075);
    }
  }
  crown(f,base,[0,.079,.232],[[.183,.192,-.124],[.116,.267,-.021],[-.142,.272,.175],[-.193,.211,.186]],.043,small?p.trim:k?p.armor:p.accent);
  if(hi)louvres(f,base,[0,.085,.315],.246,.216,3,[-.655,0,0]);
}

function bearing(f,g,x,r,s) {
  const {mid,hi,p}=f;
  const o=[x,0,0],axis=mul(X,s);
  f.cyl(g,o,X,r,r*1.83,p.iron,16);
  if(mid) {
    f.hub(g,[x+s*r*.817,0,0],axis,r*.926,.11,p.bronze);
    if(hi) {
      f.ring(g,[x+s*r*.794,0,0],axis,r*.955,.018,p.steel);
      for(const u of [-.53,.53])f.cyl(g,[x+u*r,0,0],X,r*1.042,.05,p.trim,20);
    }
  }
}

// The bevels on the greaves face forward even on the rear pair of legs.
function armor(f,thigh,knee,s,z,u,v,dx,ddx,small) {
  const {p,k,hi,mid,cyl,beam,ram,block,cable,loft}=f;
  const r=small?.64:1,axis=mul(X,s);
  bearing(f,thigh,s*.062,r*.275,s); bearing(f,knee,0,r*.237,s);
  beam(thigh,O,[dx,-u,0],r*.427,r*.394,p.dark);
  const angle=Math.atan2(dx*z,u);
  const top=group(thigh,[dx*.575,-u*.508,0],[0,z<0?pi:0,angle]);
  top.scale.setScalar(r);
  loft(top,[[-.307,-.013,.466,.719],[-.178,0,.658,.916],[.183,0,.677,.909],[.283,.05,.52,.714]],k?p.accent:p.iron,.28);
  const upper=crown(f,top,[0,0,.379],[[.505,.217,-.148],[.387,.343,-.032],[.118,.375,.035],[-.312,.335,.035],[-.533,.201,-.026,.146]],.083,p.armor);
  if(k) crown(f,upper,[0,-.221,.136],[[.186,.361,0],[-.081,.336,.045],[-.363,.257,.018,.126]],.093,p.armor);
  else if(mid) {
    const inset=crown(f,upper,[0,.164,.082],[[.203,.145,-.064],[.099,.197,-.016],[-.161,.159,0],[-.256,.031,.01]],.034,small?p.trim:p.accent);
    if(hi&&!small) {
      f.lotus(inset,[0,-.022,.008],.145);
      for(const q of sides) {
        const strip=group(upper,[q*.289,-.013,-.006],[0,q*.341,q*-.035]);
        f.block(strip,O,[.032,.464,.018],p.trim,0);
        for(let j=-2;j<=2;j++)cyl(strip,[0,j*.089,.012],Z,.012,.018,p.steel,6);
      }
    }
  }
  if(mid) {
    const flank=crown(f,top,[s*z*.433,.012,0],[[.466,.159,-.107],[.31,.298,-.021],[-.254,.283,.03],[-.519,.209,.018,.093]],.056,k||small?p.armor:p.accent,[0,s*z*pi*.5,0]);
    if(hi) {
      f.medallion(flank,[0,.076,.026],.157);
      louvres(f,flank,[0,-.219,.042],.274,.147,3);
      louvres(f,top,[0,-.077,-.315],.349,.357,5,[0,pi,0]);
      cable(top,[[-s*z*.241,.508,-.084],[-s*z*.33,.372,-.291],[-s*z*.321,-.286,-.322],[0,-.476,-.171]],.038,p.black,17);
    }
  }
  if(mid) {
    const pad=group(knee,[0,.029,z*.23],[0,z>0?0:pi,0]);
    pad.scale.setScalar(r);
    crown(f,pad,O,[[.169,.144,-.039],[.061,.202,.031],[-.114,.192,.051],[-.166,.103,.031]],.036,k?p.armor:p.steel);
    if(hi)louvres(f,pad,[0,-.032,.064],.216,.125,3);
    if(k) {
      const inset=crown(f,upper,[0,.223,.095],[[.171,.19,-.074],[.059,.276,.007],[-.071,.262,.017],[-.167,.132,.037,.079]],.078,p.accent);
      if(hi) {
        f.sun(inset,[0,.005,.039],.111);
        for(const side of sides) {
          const j=group(upper,[side*.252,-.238,.16],[0,.326*side,0]);
          block(j,O,[.043,.301,.032],p.bronze,0);
          for(const t of [-1,0,1])cyl(j,[0,t*.107,.016],Z,.016,.021,p.trim,7);
        }
      }
    }
  }
  const calf=group(knee,[.508*ddx,-v*.502,0],[0,z<0?pi:0,Math.atan2(ddx*z,v)]);
  calf.scale.setScalar(r);
  beam(calf,[0,.457,-.043],[0,-.498,-.065],.325,.28,p.dark);
  if(mid)for(const t of sides){
    ram(calf,[t*.119,.393,.154],[t*.119,-.441,.125],.074);
    if(hi) {
      cyl(calf,[t*.18,-.014,-.113],Y,.053,.899,p.steel,12);
      cable(calf,[[t*.124,.441,-.043],[t*.189,.148,-.24],[t*.169,-.211,-.226],[t*.113,-.453,-.139]],.028,p.black,13);
    }
  }
  crown(f,calf,[0,-.174,.235],[[.211,.202,-.045],[.143,.258,.024],[-.069,.27,.038],[-.231,.18,.009,.066]],.093,small?p.trim:k?p.armor:p.accent);
  if(mid) {
    block(calf,[0,-.239,-.014],[.461,.217,.36],p.steel);
    crown(f,calf,[s*z*.246,-.103,0],[[.313,.158,-.044],[.192,.202,.018],[-.264,.184,.006],[-.301,.139,0]],.061,p.armor,[0,s*z*pi/2,0]);
    if(hi) {
      louvres(f,calf,[0,-.174,.261],.242,.135,3);
      f.hub(calf,[s*z*.246,-.169,0],mul(axis,z),.108,.08,p.bronze);
    }
  }
}

export function legs(f,small=false) {
  const {root,k,tick}=f;
  for(const s of sides) for(const z of small?sides:[1]) {
    const hipX=s*(small?.658:.448),hipY=small?1.041:1.849,hipZ=small?z*.524:-.047;
    const u=small?.553:.91,v=small?.652:.972;
    const dx=s*(small?.492:k?.499:.462),ddx=s*(small?.163:k?.316:.243);
    const thigh=joint(root,[hipX,hipY,hipZ]),knee=joint(thigh,[dx,-u,0]),ankle=joint(knee,[ddx,-v,0]);
    ankle.name='Sole '+s+' '+z;
    foot(f,ankle,s,small,z);
    armor(f,thigh,knee,s,z,u,v,dx,ddx,small);
    // Solve from the flat ankle contact, then counterrotate the foot.
    const pose=(t,m,a,seed)=>{
      const cycle=t*(small?7.42:5.33)+seed+(s*z>0?pi:0);
      const drop=m*Math.cos(cycle*2)*(small?.028:.049)-.038*a;
      const y=hipY+drop-(small?.1357:.23)-m*Math.max(0,Math.sin(cycle))*(small?.164:.267);
      const reach=(small?.49*z:0)+Math.cos(cycle)*m*(small?.192:.359);
      const dist=Math.hypot(y,reach),kink=Math.acos(Math.min(1,(dist*dist-u*u-v*v)/(2*u*v)))*z;
      const upper=-Math.atan2(reach,y)-Math.atan2(v*Math.sin(kink),u+v*Math.cos(kink));
      thigh.position.y=hipY+drop; thigh.rotation.x=upper;
      knee.rotation.x=kink; ankle.rotation.x=-upper-kink;
    };
    pose(0,0,0,0); tick(pose);
  }
}
