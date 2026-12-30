import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';
import {binding,faces,ferrule,sweep} from './armor-weapon-forge.mjs';

export function spear(g,F){
  const {id,n,mid,high,steel,brass,light,gold,ivory,iron,energy,leather}=F;
  const swan=id==='P25',madra=id==='K20';
  F.rod(g,iron,[0,-4.656,0],[0,3.193,0],.067,.077,n(14,7,3));
  F.rod(g,leather,[0,-.47,0],[0,.47,0],.093);
  F.shell(g,brass,[[-5.11,.003],[-4.734,.12],[-4.607,.109],[-4.561,.078]],n(12,7,3));
  for(const y of [-4.557,-.468,.468,2.788])ferrule(g,F,y,.124,.086);
  if(mid)for(const y of [-3.32,-1.78,1.631,2.659]){
    F.shell(g,gold,[[y-.117,.083],[y-.077,.109],[y,.093],[y+.077,.109],[y+.117,.083]],n(11,6));
  }
  if(high){
    binding(g,F,-.396,.413,.091,11);
    for(const s of sides){
      F.rod(g,brass,[s*.062,-4.598,0],[s*.074,2.823,0],.012,.013,6);
      F.rod(g,light,[0,-4.598,s*.063],[0,2.823,s*.071],.007,.009,5);
    }
  }
  // The dark socket is continuous through the pierced gold yoke. A
  // luminous vein runs inside the gap between the two cutting blades.
  const head=group(g,[0,2.991,0]);
  F.shell(head,iron,[[-.258,.087],[-.119,.172],[.063,.181],[.213,.094],[.632,.043]],n(14,7,3));
  F.rod(head,energy,[0,.004,0],[0,2.071,0],.063,.002,n(8,5,4));
  const w=madra?.383:swan?.224:.286;
  for(const s of sides){
    const h=group(head);h.scale.x=s;
    const edge=[[.33,.119,.025,.057],[.586,w*.763,.237*w,.083],[.684,w*.678,.322*w,.079],
      [1.19,w*.424,.221*w,.054],[2.071,0,.001,.001]];
    if(!mid)edge.splice(2,1);
    if(madra)edge.splice(3,0,[.864,w*.739,w*.336,.077]);
    const at=sweep(h,F,madra?steel:ivory,edge,n(29,9),[[ -1,0],[-.539,.871],[.172,1],[1,0],[.172,-1],[-.539,-.871]]);
    F.horn(h,gold,[[0,-.173,0],[.197,.018,0],[.102,.322,0],[w*.887,.666,0]],
      [.076,.082,.049,.017],n(23,8,4),n(8,5,4));
    if(mid){
      faces(h,face=>{
        const ridge=F.range(n(18,7),(_,u)=>{
          const y=.421+u*1.53,[x,r,z]=at(y);
          return [x-.459*r,y,z*.871];
        });
        F.horn(face,gold,ridge,[.018,.023,.017,.003],n(22,8),n(7,4));
        if(high){
          F.thread(face,light,[[.019,-.118,.113],[.163,.025,.094],[.087,.314,.059],[w*.786,.623,.073]],.012,16);
          F.leaf(face,brass,[.107,-.097,.096],.428,.057,-.413,-.084,true);
        }
      });
    }
    if(swan){
      for(let i=0;i<n(5,3,2);i++){
        const f=i/n(4,2,1),base=group(h,[.067,.152-.306*f,-.024*i],[0,0,-.332-.721*f]);
        const L=.867-.286*f;
        sweep(base,F,ivory,[[0,0,.059,.061],[L*.34,.089,.121,.067],[L*.731,.122,.068,.031],[L,.045,.002,.002]],n(11,5));
        if(high)faces(base,q=>F.thread(q,gold,[[0,.018,.058],[.084,L*.342,.067],[.117,L*.749,.029],[.045,L,.003]],.011,11));
      }
    }else if(madra){
      F.horn(h,brass,[[.113,-.121,0],[.448,-.038,0],[.622,.182,0],[.593,.414,0],[.478,.62,0]],
        [.112,.119,.093,.052,.004],n(26,9,5),n(10,5,4));
      if(mid)faces(h,q=>{
        F.leaf(q,F.accent,[.153,-.138,.092],.524,.102,-.847,-.066,high);
        F.thread(q,light,[[.177,-.119,.111],[.429,-.033,.113],[.613,.195,.084],[.576,.441,.047]],.013);
      });
    }
  }
  if(mid)faces(head,h=>F.seal(h,[0,.043,.141],.142));
  if(high)for(let i=0;i<12;i++){
    const h=group(head,undefined,[0,tau*i/12,0]);
    F.leaf(h,i%2?brass:gold,[0,-.091,.11],.324,.044,pi,-.04);
    if(swan||madra)F.horn(h,i%3?F.accent:gold,[[0,-.21,.088],[0,-.39,.134],[.048,-.592,.131],[.07,-.752+.119*sin(17*i),.195]],
      [.026,.034,.024,.003],13,6);
  }
}

function haft(g,F){
  const {mid,n,high,leather,brass,iron,gold,light}=F;
  F.rod(g,leather,[0,-1.326,0],[0,2.727,0],.115,.118,n(14,8,5));
  F.shell(g,brass,[[-1.515,.002],[-1.402,.143],[-1.307,.177],[-1.257,.113]],n(13,7,5));
  for(const y of [-1.241,-.493,.418,1.849])ferrule(g,F,y,.154,.064);
  if(mid){
    F.shell(g,iron,[[.47,.12],[.61,.152],[1.586,.133],[1.743,.203],[1.886,.147]],n(16,8));
    for(const y of [.576,1.526,1.667])ferrule(g,F,y,.175,.042,brass);
    binding(g,F,-1.211,.382,.115,19,iron);
    if(high)for(let i=0;i<8;i++){
      const q=group(g,undefined,[0,i*pi/4,0]);
      F.horn(q,i%2?gold:light,[[0,.604,.147],[.024,.961,.142],[0,1.475,.134]],[.016,.008,.016],9,5);
    }
  }
}

// Construct the flutes and petal borders directly in latitude and
// longitude. Their underside tracks the changing radius of the bowl.
export function gada(g,F){
  const {n,high,mid,id,ivory,iron,brass,gold,energy,light}=F;
  haft(g,F);
  const head=group(g,[0,3.17,0]);
  const tusk=id==='P19',twin=id==='K19',solar=id==='K14',lotus=!solar&&!tusk&&!twin;
  const count=tusk?8:solar?10:twin?12:14;
  const radius=y=>tusk?1.021-.681*Math.abs(y)**2.45:1.047*Math.sqrt(1-(y/1.123)**2);
  const core=F.range(n(27,11,7),(_,u)=>{
    const y=(2*u-1)*1.037;
    return [y,radius(y)];
  });
  F.shell(head,tusk?F.armor:lotus?ivory:iron,core,mid?count*n(6,2):12,(p,x,z,_,a)=>{
    const factor=1-(tusk?.067:.024)*(.5+.5*cos(count*a))**3;
    return [p[0]*factor,p[1],p[2]*factor];
  });
  for(const s of sides){
    const cap=group(head);
    cap.scale.y=s;
    F.shell(cap,gold,[[.934,.539],[.949,.563],[1.012,.497],[1.061,.402],[1.128,.4],
      [1.181,.372],[1.209,.272],[1.277,.217],[1.304,.183]],n(36,16,7));
    if(mid){
      F.ring(cap,lotus?energy:brass,[0,1.09,0],.403,.033,[pi/2,0,0]);
      F.ring(cap,light,[0,.964,0],.547,.028,[pi/2,0,0]);
      if(high)for(let i=0;i<21;i++){
        const a=i*tau/21;
        F.stud(cap,brass,[.463*sin(a),1.034,.463*cos(a)],.022);
      }
    }
    if(twin){
      F.shell(cap,F.armor,[[.139,1.004],[.184,1.115],[.289,1.116],[.346,1.093],[.447,.951]],n(40,16,8));
      if(mid)for(const y of [.183,.317])F.ring(cap,gold,[0,y,0],1.104,.03,[pi/2,0,0]);
    }
    for(let j=0;j<count;j++){
      const q=group(cap,undefined,[0,j*tau/count,0]);
      if(tusk)F.horn(q,ivory,[[0,.264,.934],[0,.524,1.009],[0,.859,.94],[0,1.088,.688]],
        [.114,.126,.084,.003],n(16,7,3),n(8,5,4));
      if(!mid)continue;
      const on=(a,y,d)=>[(radius(y)+d)*sin(a),y,(radius(y)+d)*cos(a)];
      if(solar){
        const meridian=(m,w,d)=>F.strip(q,m,F.range(n(16,5),(_,u)=>{
          const y=.056+u*.905;
          return [on(-w,y,d-.026),on(-w*.68,y,d),on(w*.68,y,d),on(w,y,d-.026)];
        }));
        meridian(gold,.047,.037);
        if(high){
          meridian(energy,.016,.042);
          for(const y of [.279,.513,.764])F.stud(q,brass,on(0,y,.049),.042);
        }
      }
      const petal=(m,from,to,w,d,offset)=>{
        const rows=F.range(n(9,5),(_,u)=>{
          const y=from+u*(to-from),a=(.033+sin(pi*u)**.784)*w*pi/count;
          return [-1,-.71,0,.71,1].map(t=>on(t*a+offset,y,d+.036*(1-t*t)));
        });
        F.strip(q,m,rows);
        if(high)for(const side of [0,4])F.thread(q,gold,rows.map(row=>row[side]),.016,9);
      };
      if(lotus){
        petal(ivory,.064,.916,1.004,.006,pi/count);
        if(high)petal(F.steel,.452,.998,.962,.047,0);
      }else if(twin){
        F.panel(q,gold,[[0,.152,1.111],[.102,.256,1.109],[0,.349,1.11],[-.102,.256,1.109]],.055);
        F.stud(q,energy,[0,.253,1.172],.052);
      }else petal(tusk?F.accent:gold,tusk?.141:.527,.962,tusk?.839:.692,.037,pi/count);
    }
  }
  if(!twin){
    F.shell(head,brass,[[-.131,1.003],[-.095,1.084],[.095,1.084],[.131,1.003]],n(44,20,10));
    if(mid){
      F.shell(head,lotus?energy:gold,[[-.064,1.085],[-.043,1.097],[.043,1.097],[.064,1.085]],n(44,20));
      for(const s of sides)F.ring(head,light,[0,s*.086,0],1.081,.029,[pi/2,0,0]);
      if(high)for(let i=0;i<42;i++){
        const q=group(head,undefined,[0,tau*i/42,0]);
        if(lotus)F.rod(q,gold,[0,-.047,1.097],[0,.047,1.097],.017,.017,5);
        else F.stud(q,i%2?brass:light,[0,0,1.102],.041);
      }
    }
  }
  F.shell(head,solar?gold:brass,[[1.236,.183],[1.291,.192],[1.32,.178],[1.554,.003]],n(10,7,5));
}
