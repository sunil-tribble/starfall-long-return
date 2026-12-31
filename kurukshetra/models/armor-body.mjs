import {group,sides,pi,tau,sin,cos,mix} from './armor-forge.mjs';
import {conch,shoulder} from './armor-torso-shoulder.mjs';
import {badge} from './armor-livery.mjs';
import {coatDetail} from './armor-etching.mjs';
import {heraldry,shoulderGuard} from './armor-heraldry.mjs';
import {stole} from './armor-cloth.mjs';
import {quiver} from './armor-weapons.mjs';
import {bodyFrame} from './armor-anatomy.mjs';
import {medallion,palmTree,quiverFire,warPlate} from './armor-insignia.mjs';
import {torso} from './armor-torso.mjs';

export function cuirass(t,F){
  const waist=torso(t,F);
  const frame=bodyFrame(t,F);
  if(F.type===13){
    if(!F.solar)quiver(t,F);
  }else insignia(t,F);
  return (head,chest,t,cast,motion,hip,arms,pressure)=>{
    frame?.(head,chest,t,cast,motion,arms,pressure);
    waist?.(chest,hip);
  };
}

function insignia(t,F){
  const {id,type,K,hero,heavy,elder,shade,mid,high,gold,hem,archer,orb,leaf,lotus,seal}=F;
  coatDetail(t,F);
  if(!hero&&(high||type===2))badge(t,F);
  else if(elder)seal(t,[0,1.894,.808],.23,'sun');
  else if(F.device)heraldry(t,F);
  else if(heavy&&!K){
    if(mid){
      const crest=group(t,[0,1.91,.202]);
      crest.scale.set(.804,.779,.859);
      lion(crest,F);
    }else seal(t,[0,1.931,.806],.216);
  }
  else if(id==='P16'||id==='K16'||id==='K05'||(id==='P15'&&!mid))seal(t,[0,1.936,.801],id==='P16'?.291:.309);
  else if(id==='P15')medallion(t,F);
  else if(shade){
    for(const s of sides)leaf(t,gold,[0,1.416,.747],.649,.039,s*.652,-.052);
  }else lotus(t,[0,1.626,.79],.526);
  if(mid&&(id==='K16'||id==='P16'))medallion(t,F);
  const spine=group(t,[0,0,0],[0,pi,0]);
  if(id==='P16'||(id==='P15'&&mid))seal(spine,[0,1.787,.785],.326,'wheel');
  else if(archer)quiver(t,F);
  else if(type!==5&&mid)seal(spine,[0,2.011,.687],.231);
  if(hero&&mid){
    const robed=type===15||id==='P25'||id==='K21'||id==='K18';
    for(const s of sides){
      if(s!==-1&&!robed)continue;
      const sash=group(t,[.602*s,2.443,.422],[0,.209*s,.014]);
      if(robed||id==='K14'){
        const at=(u,v)=>{
          const hang=sin(pi*u);
          const x=.071*hang-.053*u+(v-.5)*(.308+.107*hang);
          const swell=(1-(1-u)**11)*(1-u)**2.84;
          return [s*x,.042-2.546*u-.042*hang*sin(pi*v)-.139*u**18,.211+.419*swell+.086*hang
            +.024*sin(v*pi*5+.73*hang)-.391*x-.072*u-.174*u**18];
        };
        stole(sash,F,at);
        if(high&&robed){
          // Small rosettes lie on the slope of the cloth.
          for(let i=0;i<4;i++){
            const u=.274+i*.153;
            const q=group(sash,at(u,.506),[-.23*cos(3.99*u),s*.173,-.029*s]);
            orb(q,F.brass,[0,0,0],.061,.063,.015,10);
            for(let j=0;j<6;j++){
              orb(q,hem,[.046*sin(j*pi/3),.046*cos(j*pi/3),.012],.019,.018,.009,6);
            }
            orb(q,F.lens,[0,0,.019],.027,.029,.016,9);
          }
        }
      }
      seal(sash,[0,.015,.302],.145,elder?'sun':'gem');
    }
  }
}

function lion(h,F){
  const {mid,n,gold,light,iron,ivory,energy,dark,leaf,thread,panel,orb,horn}=F;
  const face=group(h,[0,-.084,.628],[0,0,0]);
  orb(face,dark,[0,-.057,.041],.421,.444,.214);
  panel(face,ivory,[[-.248,-.379,.105],[-.129,-.572,.19],[.132,-.572,.19],[.24,-.36,.11],[0,-.417,.236]],.083);
  for(const s of sides){
    const f=group(face);f.scale.x=s;
    panel(f,ivory,[[0,.062,.339],[.183,.041,.279],[.432,.199,.067],[.246,.401,.104],[0,.46,.214]],.123);
    panel(f,ivory,[[0,.164,.423],[.226,.102,.324],[.288,-.047,.361],[.071,-.006,.411],[0,-.021,.413]],.081);
    panel(f,iron,[[0,.124,.503],[.101,.159,.471],[.063,.064,.501],[0,.043,.514]],.027);
    panel(f,iron,[[.041,.247,.358],[.352,.329,.247],[.209,.175,.341]],.028);
    panel(f,energy,[[.093,.238,.381],[.284,.292,.316],[.202,.223,.361]],.036);
    horn(f,light,[[.17,.017,.373],[.179,-.134,.391],[.134,-.247,.357]],[.066,.048,.001],n(7,4,3),n(8,5,3));
    if(mid){
      for(let i=0;i<3;i++)leaf(f,ivory,[.179,.304-i*.149,.171],.446,.143,-1.223-i*.361,-.239,true);
      leaf(f,ivory,[.278,.267,.176],.321,.159,-.745,-.066,true);
      thread(f,gold,[[0,-.523,.253],[.19,-.387,.229],[.421,-.214,.097]],.029);
      horn(f,ivory,[[.116,-.428,.221],[.153,-.326,.253],[.163,-.278,.274]],[.045,.029,.002],5,5);
      if(F.high){
        panel(f,ivory,[[.124,-.408,.221],[.348,-.27,.121],[.37,-.097,.179],[.238,-.182,.251]],.087);
        panel(f,ivory,[[.197,.27,.343],[.368,.146,.243],[.477,.173,.107],[.351,.331,.212]],.051);
        thread(f,gold,[[.014,.328,.366],[.147,.41,.276],[.321,.381,.264]],.017);
        for(let i=0;i<3;i++){
          const x=.026+.037*i;
          horn(f,ivory,[[x,-.033,.389],[x,-.067,.407],[x,-.114,.383]],[.023,.021,.003],4,6);
          horn(f,ivory,[[x,-.43,.278],[x,-.394,.286],[x,-.361,.286]],[.023,.021,.003],4,6);
        }
      }
    }
  }
}

function elephant(h,F){
  const {mid,n,gold,iron,armor,ivory,energy,thread,horn,panel,rod}=F;
  const face=group(h,[0,0,.581]);
  for(const s of sides){
    const f=group(face);f.scale.x=s;
    panel(f,armor,[[0,-.351,.29],[.403,-.243,.102],[.521,.149,.075],[.234,.447,.137],[0,.481,.287]],.113);
    panel(f,iron,[[.079,.179,.412],[.394,.209,.298],[.336,.095,.32],[.171,.073,.374]],.04);
    panel(f,energy,[[.107,.157,.427],[.323,.192,.352],[.194,.105,.419]],.024);
    horn(f,ivory,[[.226,-.128,.282],[.29,-.25,.691],[.387,-.208,1.002],[.424,-.027,1.143]],[.147,.099,.059,.002],n(15,8,4),n(10,6,4));
    rod(f,gold,[.243,-.167,.384],[.266,-.213,.513],.141,.132);
    if(mid)thread(f,gold,[[0,.493,.311],[.233,.453,.175],[.505,.211,.154]],.027);
  }
  horn(face,iron,[[0,.231,.337],[0,-.194,.424],[0,-.617,.315]],[.139,.131,.087],n(11,6,3));
  if(F.high){
    for(let i=0;i<7;i++){
      const t=i/7;
      F.ring(face,i===1||i===6?gold:F.brass,[0,.037-.626*t,.421-.092*t*t],.133-.041*t,.017,[pi/2,0,0],13);
    }
    const brow=group(face,[0,.027,.386]);
    panel(brow,armor,[[0,.054,.124],[.11,.234,.069],[0,.467,.021],[-.11,.234,.069]],.089);
    thread(brow,gold,[[0,.101,.164],[0,.249,.132],[0,.467,.039]],.017);
    F.stud(brow,F.lens,[0,.257,.155],.034);
  }
}

export function pauldron(g,s,F){
  const {id,type,K,heavy,shade,elder,high,mid,ivory,gold,leaf}=F;
  g.name='Pauldron';
  if(type===13)return shoulder(g,s,F);
  const articulate=shoulder(g,s,F);
  const h=group(g,[0,-.017,.043],[0,0,-s*.127]);
  h.scale.setScalar(Math.max(.92,F.bulk)*(F.device?.794:heavy?.759:shade?.718:type===5?.704:.795));
  const face=group(h,[.052*s,.026,0],[0,s*.539,0]);
  if(F.device||elder){
    // The tall enamel crest needs clearance over the rounded shoulder at
    // its inner corner. Turn it out around its rivet at the outer tip.
    const tall=['wing','swan'].includes(F.device)||elder;
    const fitted=tall?group(h,[-.043*s,.109,.111],[0,s*.091,0]):group(h,[-.017*s,.079,.061]);
    shoulderGuard(fitted,s,F);
    if(mid&&elder)palmTree(group(fitted,[.251*s,.178,.769],[-.261,.32*s,0]),F);
  }else if(heavy){
    // Project the jaws beyond the moving lower rim of the pauldron.
    if(mid)face.translateZ(.113);
    if(K)elephant(face,F); else lion(face,F);
  }else if(id==='P05'){
    conch(face,s,F);
  }else if(id==='P08'){
    for(let i=-2;i<=2;i++){
      const p=group(face,[0,.102,.559],[.111,-i*.175,0]);
      if(high){
        const r=group(p,[.113*s,-.08,.008],[.121,-.081,-.392*s]);
        leaf(r,ivory,[0,0,0],1.248-.101*Math.abs(i),.249,i*.551-.39*s,.014,true);
        const pin=leaf(r,gold,[0,0,.086],.886,.092,i*.551-.39*s,.016,true);
        leaf(pin,ivory,[0,.057,.044],.697,.057);
      }
      leaf(p,ivory,[i*.158,0,.056],1.174-.078*Math.abs(i),.255,i*.518-.472*s,-.012,true);
    }
  }else if(id==='K16'&&mid){
    warPlate(h,s,F);
  }
  return articulate;
}

export function backRig(t,F){
  const {id,n,high,mid,brass,gold,iron,dark,steel,energy,lens,ivory,
    seal,thread,rod,orb,shell,ring,panel,lotus}=F;
  const h=group(t,[0,1.75,-.829],[0,pi,0]);
  if(id==='K16'){
    for(let i=-2;i<=2;i++){
      const p=group(h,[i*.277,0,.082],[.133,.09*i,.243*i]);
      rod(p,iron,[0,-.42,0],[0,1.616,0],.103);
      rod(p,gold,[0,1.382,0],[0,1.691,0],.118,.092);
      panel(p,gold,[[-.147,1.486],[0,2.193],[.147,1.486],[0,1.574]],.054,.124);
      panel(p,lens,[[-.102,1.583,.061],[0,2.024,.037],[.102,1.583,.061],[0,1.63,.067]],.04);
      if(mid)rod(p,energy,[0,1.693,.098],[0,1.914,.084],.022);
    }
    if(mid)quiverFire(h,F);
    seal(h,[0,.296,mid?.469:.289],.248);
  }else if(id==='P05'){
    const profile=[[-1.323,.073],[-1.04,.268],[-.62,.479],[-.134,.697],[.315,.836],
      [.614,.747],[.865,.501],[.971,.18]];
    const steps=n(30,12,7),arc=tau/steps;
    shell(h,ivory,profile,steps);
    // Seat each brass course on the conch as the shell narrows. Return
    // both ends under the same seam and keep the last turn below the cap.
    for(let i=-3;i<=3;i++){
      const path=F.range(n(61,25,15),(_,t)=>{
        const a=t*tau,y=-.146+i*.344+.134*(t-.5);
        const row=profile.findIndex(p=>p[0]>=y);
        const [y0,r0]=profile[row-1],[y1,r1]=profile[row];
        const radius=r0+(r1-r0)*(y-y0)/(y1-y0);
        const r=radius*cos(arc*.5)/cos((a%arc)-arc*.5)-.027*(2*t-1)**12;
        return [r*sin(a),y,r*cos(a)];
      });
      thread(h,brass,path,.023,path.length-1);
    }
    lotus(h,[0,.065,.856],.515);
    for(const s of sides){
      const loop=[[.716*s,.314,.106],[.905*s,.14,.123],[.851*s,-.573,.081],
        [.589*s,-.937,.038],[.343*s,-.909,.026],[.183*s,-.846,.011]];
      thread(h,lens,loop,.058,n(32,15,7));
      if(high)for(const [a,b,t] of [[0,1,.496],[5,4,.899]]){
        const p=mix(loop[a],loop[b],t),q=mix(loop[a],loop[b],t+.192);
        rod(h,brass,loop[a],p,.129,.091,14);
        rod(h,gold,p,q,.104,.079,14);
        orb(h,iron,p,.092,.094,.091,12);
      }
    }
  }else if(id==='K05'){
    shell(h,iron,[[-.842,.213],[-.649,.434],[.55,.445],[.703,.293]],10);
    if(mid){
      const pack=group(h,[0,0,.392]);
      panel(pack,brass,[[-.18,-.651],[-.286,.444],[-.163,.571],[.163,.571],[.28,.444],[.191,-.651]],.106);
      for(let j=0;j<5;j++)rod(pack,energy,[-.106,j*.131-.473,.116],[.106,j*.131-.473,.116],.031);
      seal(pack,[0,.299,.131],.121,'sun');
    }
    for(const s of sides){
      const q=group(h);q.scale.x=s;
      if(high)thread(q,iron,[[.477,.673,.017],[.616,.761,.062],[.683,-.386,.207],[.389,-1.184,.128],[.231,-.686,.109]],.053);
      rod(q,brass,[.482,-.727,.031],[.482,.589,.031],.133);
      rod(q,lens,[.482,-.452,.031],[.482,.452,.031],.157);
      for(let i=0;i<2;i++){
        const path=i===0?[[.221,.146,.069],[.645,1.026,.23],[1.51,1.684,.166],[2.295,1.158,-.513],[2.051,.826,-1.079]]:
          [[.467,-.439,.046],[1.382,.127,.112],[2.301,-.161,-.176],[2.571,-.623,-.876],[2.409,-.987,-1.194]];
        for(let j=1;j<path.length;j++){
          const a=path[j-1],b=path[j];
          rod(q,iron,a,b,.087);
          orb(q,brass,b,.144);
          if(high){
            rod(q,gold,mix(a,b,.128),mix(a,b,.208),.119);
            rod(q,gold,mix(a,b,.74),mix(a,b,.804),.119);
            rod(q,steel,[b[0],b[1],b[2]-.144],[b[0],b[1],b[2]+.144],.081);
          }
          if(mid){
            rod(q,steel,mix(a,b,.16),mix(a,b,.79),.105);
            orb(q,dark,[b[0],b[1],b[2]+.086],.083);
            thread(q,dark,[[a[0],a[1]+.146,a[2]],[b[0],b[1]+.139,b[2]]],.026);
          }
        }
        const [x,y,z]=path.at(-1);
        rod(q,energy,[x,y,z],[x,y-.617,z-.237],.061,.005);
        ring(q,gold,[x,y-.161,z-.057],.197,.024,[pi/2,0,0]);
      }
    }
  }
}
