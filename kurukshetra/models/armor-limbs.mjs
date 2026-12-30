import {ease} from './armor-casts.mjs';
import {plant} from './armor-motion.mjs';
import {march} from './troop-motion.mjs';
import {group,sides,pi,sin,cos,vec} from './armor-forge.mjs';
import {legPlates} from './armor-livery.mjs';
import {vambraceDetail} from './armor-etching.mjs';
import {upperArm,fingers} from './armor-anatomy.mjs';
const T=globalThis.THREE;

// Both knees and elbows use a two-link solve. The bend direction, projected
// onto the plane normal to the target, chooses the physical elbow or knee.
export function chain(parent,a,b){
  const upper=group(parent,undefined,undefined,true), lower=group(parent,undefined,undefined,true);
  const plane=new T.Vector3(), delta=new T.Vector3(), bend=new T.Vector3();
  const x=new T.Vector3(), y=new T.Vector3(), z=new T.Vector3(), basis=new T.Matrix4();
  function segment(node,root,end,span){
    node.position.copy(root);
    y.subVectors(root,end); node.scale.y=y.length()/span; y.normalize();
    x.crossVectors(y,plane).normalize();
    z.crossVectors(x,y);
    node.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z));
  }
  function pose(root,tip,side){
    delta.subVectors(tip,root);
    const d=delta.length(), along=(d*d+a*a-b*b)/(2*d);
    delta.normalize();
    plane.copy(side).addScaledVector(delta,-side.dot(delta)).normalize();
    bend.copy(root).addScaledVector(delta,along).addScaledVector(plane,Math.sqrt(Math.max(.003,a*a-along*along)));
    segment(upper,root,bend,a);
    segment(lower,bend,tip,b);
  }
  return {upper,lower,pose};
}

export function leg(root,s,F){
  const {n,high,mid,shade,heavy,iron,dark,steel,brass,gold,accent,armor,energy,
    rod,shell,panel,leaf,thread,orb,stud}=F;
  const {upper,lower,pose}=chain(root,1.84,1.826);
  const foot=group(root,undefined,undefined,true);
  foot.userData.sole=true;
  const thigh=group(upper,[0,0,0],[0,s*.093,0]);
  const greave=group(lower,[0,0,0],[0,s*.043,0]);
  const thick=F.device?1+.91*(F.bulk-1):heavy?1.197:shade?.902:1.044;
  thigh.scale.x=thigh.scale.z=greave.scale.x=greave.scale.z=thick;
  shell(thigh,dark,[[-1.843,.248,.237],[-1.382,.315,.341],[-.942,.397,.42,-.043],
    [-.516,.447,.472,-.041],[-.211,.442,.411],[.059,.366,.34]]);
  shell(thigh,shade?iron:armor,[[-1.576,.326,.366,0,0,.069],[-1.378,.354,.411],
    [-.881,.433,.475,-.047],[-.497,.477,.508,-.048],[-.393,.452,.439]]);
  shell(thigh,accent,[[-.988,.448,.496,-.044,0,.116],[-.813,.464,.515,-.043],[-.441,.479,.524,-.019]]);
  if(!F.hero)legPlates(thigh,greave,foot,s,F);
  if(mid){
    const plate=F.hero?thigh:group(thigh,[0,0,.063]);
    shell(thigh,gold,[[-.967,.455,.502,-.046,0,.118],[-.925,.46,.516,-.053,0,.11]]);
    panel(plate,armor,[[-.119,-1.569,.356],[0,-1.689,.408],[.237,-1.426,.307],[.264,-.634,.431],
      [0,-.792,.539],[-.246,-.625,.412]],.088);
    for(const d of sides){
      rod(thigh,steel,[.317*d,-1.816,0],[.33*d,-1.003,.077],.064);
      if(high){
        thread(plate,brass,[[.057*d,-1.579,.414],[.176*d,-1.409,.394],[.209*d,-.755,.497]],.014);
        for(const y of [-1.411,-1.007,-.877])stud(plate,brass,[.18*d,y,.436],.031);
      }
    }
    leaf(plate,gold,[0,-1.418,.495],.451,.056,0,.046);
  }
  orb(greave,iron,[0,0,0],.358,.302,.35);
  shell(greave,dark,[[-1.886,.226],[-1.488,.214],[-1.103,.254,.276,-.047],[-.594,.318,.361,-.063],[-.131,.269,.281]]);
  shell(greave,shade?accent:armor,[[-1.648,.252,.256],[-1.436,.264,.281],[-1.049,.305,.337,-.019],
    [-.63,.381,.397,-.051],[-.384,.352,.347,-.021],[-.268,.31,.338]]);
  shell(greave,accent,[[-.666,.393,.403,-.052,0,.187],[-.418,.39,.388,-.051],[-.236,.328,.321]]);
  panel(greave,armor,[[0,-1.694,.293],[.189,-1.341,.205],[.243,-.61,.317],[0,-.776,.369],[-.241,-.597,.311],[-.184,-1.341,.212]],.138);
  panel(greave,armor,[[0,-.513,.434],[.312,-.349,.264],[.345,.061,.242],[.186,.31,.338],
    [0,.359,.402],[-.239,.267,.351],[-.353,-.019,.231],[-.296,-.354,.272]],.163);
  if(mid){
    for(const d of sides){
      const side=group(greave,[.331*d,0,0],[0,d*pi/2,0]);
      orb(side,steel,[0,0,0],.185,.182,.085,8);
      orb(side,brass,[0,0,.052],.106,.104,.062,8);
      thread(greave,gold,[[0,-.515,.436],[.304*d,-.362,.289],[.325*d,-.214,.283]],.017);
      if(high)thread(greave,brass,[[.058*d,-1.573,.321],[.193*d,-1.057,.309],[.239*d,-.669,.323]],.014);
    }
    leaf(greave,accent,[0,-.344,.518],.526,.149,0,-.012,true);
    leaf(greave,energy,[0,-.222,.589],.264,.046);
    shell(greave,gold,[[-1.61,.27,.278],[-1.557,.265,.283]]);
  }
  shell(foot,dark,[[-.314,.294,.593,.188],[-.276,.344,.637,.186],[-.167,.349,.625,.179]],n(18,10,6));
  shell(foot,iron,[[-.212,.343,.622,.172],[-.11,.35,.571,.142],[.013,.314,.464,.048],[.149,.282,.344,-.014]]);
  shell(foot,armor,[[-.197,.324,.374,.457],[-.121,.339,.381,.449],[.011,.289,.298,.429],[.052,.258,.268,.417]],n(18,10,6));
  if(mid){
    shell(foot,steel,[[-.261,.35,.637,.189],[-.217,.352,.634,.191]]);
    panel(foot,armor,[[0,-.024,.687],[.262,.101,.452],[.221,.28,.18],[-.221,.28,.18],[-.266,.101,.452]],.084);
    if(high)thread(foot,brass,[[-.307,-.106,.552],[0,.031,.714],[.308,-.116,.543]],.019);
  }
  const hip=vec([s*(heavy?.504:.453),0,0]), front=vec([s*(F.archer?.83:.594),0,1]);
  return (height,phase,move,attack,offset=null,step=0,fall=0,cast=0,motion)=>{
    hip.y=height;
    hip.x=s*(heavy?.504:.453)+(offset?.x??0);
    hip.z=offset?.z??0;
    if(!F.hero){
      march(F,s,foot,front,phase,move,attack,motion?.prepare??0,motion?.rankStyle);
      pose(hip,foot.position,front);
      return;
    }
    const swing=s*sin(phase),advance=s*cos(phase),lift=Math.max(0,advance);
    // Even speed through the stance portion of the stride. The heel
    // tucks under the knee, then the ankle unfolds just before contact.
    const gait=advance<0?.41*swing+.59*Math.asin(swing)*2/pi:swing;
    const stride=move*(heavy?1.246:1.364)*gait;
    const rest=(1-move)*(F.archer?1.137:heavy?.81:.669)*s;
    const stepHeight=move*lift*(.706-.183*swing);
    foot.position.set(s*((heavy?1.189:F.archer?.768:.94)-move*.269+.19*step),.314+stepHeight,rest+stride+.324*s*attack+s*step*.413);
    foot.rotation.set(move*lift*(.403-.531*swing),.199*s+(F.archer&&s<0?-.931:.163*s)*(1-move),0);
    const fold=ease(.328,.838,fall);
    front.set(s*(F.archer?.83:.594),fold*(s<0?1.481:.512),1);
    if(fold){
      foot.rotation.x-=fold*(s<0?.461:1.191);
      foot.rotation.y+=fold*s*.431;
      foot.position.y+=fold*.181;
      foot.position.x+=s*fold*(s<0?.587:.181);
    }
    plant(F,s,foot,front,hip,cast,step,fall,motion);
    pose(hip,foot.position,front);
  };
}

function glove(g,s,open,F){
  const {hero,K,n,mid,high,heavy,armor,skin,dark,iron,steel,brass,gold,energy,
    orb,rod,panel,horn,thread,stud}=F;
  const h=group(g);
  h.scale.x=s;
  const bare=heavy&&!K, knuckle=bare?skin:armor, base=bare?skin:dark;
  const grip=high&&F.archer&&s>0&&F.id!=='K03';
  const knuckles=grip?[]:null;
  let thumb;
  if(!open){
    orb(h,base,[.075,-.018,-.063],.199,.266,.214);
    if(mid){
      for(let i=0;i<4;i++){
        const y=grip?[.172,.047,-.072,-.18][i]:.172-i*.121;
        const line=[[.196,y,.026],[.142,y,.151],[-.03,y,.176],[-.153,y,.117],[-.142,y,-.013]];
        let finger=h;
        if(grip){
          const pivot=group(h,line[0],undefined,true);
          knuckles.push(pivot);
          pivot.scale.setScalar([.984,1,.964,.892][i]);
          finger=group(pivot,[-.196,-y,-.026]);
        }
        horn(finger,base,line,[.081,.077,.066,.059,.051],n(9,5,3),n(7,5,3));
        if(!bare){
          rod(finger,knuckle,[.161,y,.181],[-.031,y,.203],.072,.065,n(8,5,3));
          if(high){
            const phalanx=group(finger,[.058,y,.227]);
            panel(phalanx,armor,[[-.082,-.04],[.067,-.048],[.112,-.018],[.097,.043],[-.081,.047],[-.11,.009]],.032,.027);
            rod(phalanx,brass,[-.087,-.028,.031],[-.087,.03,.031],.011);
            stud(phalanx,brass,[.077,.009,.036],.018);
            rod(finger,steel,[-.044,y,.171],[-.141,y,.12],.061,.057,6);
            if(hero||F.archer){
              // The plate turns inward to protect the bend of the knuckle.
              const joint=group(finger,[-.175,y+.003,.112],[0,-1.108,0]);
              panel(joint,brass,[[-.1,-.03],[-.067,-.052],[.073,-.052],[.111,-.026],[.08,.053],[-.082,.053]],.063,.038);
              panel(joint,armor,[[-.087,-.027,.034],[-.034,-.043,.041],[.069,-.041,.029],[.098,-.021,.023],[.071,.039,.037],[-.063,.041,.037]],.031,.023);
              stud(joint,brass,[.051,0,.066],.012);
              const bridge=group(finger,[.204,y,.102],[0,1.218,0]);
              panel(bridge,armor,[[-.079,-.046],[.066,-.047],[.088,-.024],[.069,.047],[-.034,.049],[-.083,.024]],.049,.043);
              stud(bridge,brass,[.041,-.006,.041],.017);
            }
          }
        }else if(high){
          const pad=group(finger,[-.177,y,.067],[0,-1.49,0]);
          orb(pad,skin,[0,0,0],.066,.056,.049,8);
          orb(pad,F.mat(0xb67a5a,.062,.483),[-.014,.008,.042],.043,.034,.012,8);
        }
      }
      let rest=h;
      if(grip){
        thumb=group(h,[-.042,.164,-.174],undefined,true);
        rest=group(thumb,[.042,-.164,.174]);
      }
      horn(rest,base,[[-.042,.164,-.174],[-.164,.18,-.079],[-.191,.091,.022],[-.112,.053,.117]],[.099,.087,.078,.06],8,7);
      if(hero&&high&&!bare){
        const cap=group(rest,[-.224,.151,-.034],[-.17,-1.408,.314]);
        panel(cap,brass,[[-.106,-.063],[.039,-.078],[.116,-.032],[.101,.053],[-.084,.063]],.061,.04);
        panel(cap,armor,[[-.092,-.043,.039],[.033,-.066,.042],[.098,-.03,.032],[.083,.047,.034],[-.072,.042,.031]],.039,.024);
        stud(cap,gold,[.048,.009,.071],.018);
      }
    }else orb(h,knuckle,[0,0,.118],.203,.221,.106);
    if(!bare){
      const plate=group(h,[.21,.029,-.041],[0,pi/2,0]);
      panel(plate,armor,[[-.104,-.204],[.173,-.214],[.26,-.048],[.111,.194],[-.131,.183]],.054);
      if(high)thread(plate,brass,[[-.061,-.101,.059],[.092,-.014,.067],[-.041,.109,.063]],.012);
    }
  }else{
    orb(h,base,[0,-.019,.012],.231,.119,.252);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*.11,d=.306+(.215-.063*Math.abs(i-1.37));
      const path=[[x,0,.088],[x*1.29,.041,.288],[x*1.54,.172,d],[x*1.39,.279,d-.031]];
      horn(h,dark,path,[.061,.059,.046,.042],n(9,5,3),n(7,5,4));
      if(mid){
        for(let j=1;j<path.length;j++){
          rod(h,j===3&&hero?skin:iron,path[j-1],path[j],.056,.05,7);
          orb(h,brass,path[j-1],.062,.059,.061,6);
        }
      }
    }
    horn(h,knuckle,[[-.117,0,-.132],[-.29,.049,.014],[-.327,.214,.106],[-.263,.299,.107]],[.096,.082,.061,.036],n(9,6,3),n(7,5,4));
    orb(h,energy,[0,.101,.041],.085,.019,.085);
  }
  // Index and little finger open on the forward roll. The middle
  // fingers and thumb keep just enough pressure to catch the riser.
  if(grip)return (easeGrip,pull)=>{
    for(let i=0;i<knuckles.length;i++){
      const relax=i===0?.239:i===3?.316:.087;
      knuckles[i].rotation.set((i-1.5)*.046*easeGrip,relax*easeGrip-.048*pull,.012*(i-1));
    }
    thumb.rotation.set(.137*easeGrip-.057*pull,.08*easeGrip,-.081*pull);
  };
}

export function arm(body,s,open,F){
  const {id,type,mid,high,heavy,shade,iron,dark,steel,gold,brass,accent,armor,energy,
    shell,rod,leaf,orb,panel,thread,stud,ring}=F;
  const {upper,lower,pose}=chain(body,1.312,1.346);
  const plate=id==='P05'?F.mat(0x94b7a7,.45,.34):armor;
  const hand=group(body,undefined,undefined,true);
  const express=high&&(id==='K16'||open||(F.archer&&id!=='K03'&&s<0)||id==='P16'&&F.dark!==F.skin);
  const flex=express?fingers(hand,s,open,F):glove(hand,s,open,F);
  const bare=heavy||type===13||!F.hero&&(id==='K02'||type===3||shade)||F.device&&['spokes','beads','tiger','fire','star','bull','arrow','wolf'].includes(F.device);
  const girth=F.device?F.bulk:heavy?1.229:shade?.897:1;
  // Rotate the bracer's ridge outwards, away from the inside of the elbow.
  const biceps=group(upper,[0,0,0],[0,-.473*s,0]);
  biceps.scale.x=biceps.scale.z=girth;
  if(bare){
    upperArm(biceps,s,F);
  }else{
    shell(biceps,iron,[[-1.311,.197,.204],[-1.185,.251,.232],[-1.011,.277,.258],
      [-.81,.336,.315,-.053],[-.563,.351,.347,-.076],[-.314,.316,.318,-.049],[-.091,.327,.315],[.143,.231,.262]]);
    shell(biceps,plate,[[-1.077,.29,.294],[-.873,.361,.366,-.033],[-.494,.369,.411,-.042],[-.345,.31,.348]]);
    panel(biceps,accent,[[0,-1.219,.369],[.266,-.913,.217],[.246,-.574,.264],[-.241,-.587,.286],[-.27,-.87,.218]],.1);
    if(mid)shell(biceps,gold,[[-1.047,.312,.312],[-1.013,.322,.317]]);
  }
  orb(lower,iron,[0,0,0],.273,.235,.272);
  if(high){
    for(const s of sides){
      const h=group(biceps,[0,0,0],[0,s*1.578,0]);
      if(!bare){
        panel(h,iron,[[-.096,-1.092,.288],[.076,-1.151,.271],[.116,-.746,.353],[-.06,-.516,.347]],.053);
        rod(h,steel,[0,-1.121,.324],[0,-.638,.423],.058);
        rod(h,brass,[0,-.971,.366],[0,-.887,.384],.068);
        rod(h,steel,[.081,-1.033,.324],[.074,-.656,.387],.019);
      }else{
        thread(h,brass,[[-.169,-.563,.366],[0,-.567,.399],[.163,-.556,.371]],.017);
      }
    }
  }
  const vambrace=group(lower,[0,0,0],[0,-.609*s,0]);
  vambrace.scale.x=vambrace.scale.z=1+.534*(girth-1);
  shell(vambrace,dark,[type===13&&high&&s<0?[-1.238,.146]:[-1.328,.171],[-1.01,.189],[-.704,.219,.248],[-.384,.268,.267],[.027,.195]]);
  shell(vambrace,plate,[[-1.106,.216,.223],[-.922,.236,.253],[-.336,.335,.343],[-.135,.305,.296],[.003,.237,.229]]);
  panel(vambrace,armor,[[0,-1.133,.271],[.182,-.871,.167],[.302,-.324,.175],[.241,-.049,.231],
    [0,.154,.306],[-.241,-.049,.231],[-.302,-.324,.175],[-.182,-.871,.167]],.169);
  shell(vambrace,gold,[[-1.171,.216,.207],[-1.13,.251,.247],[-1.063,.242,.245]]);
  if(mid){
    panel(vambrace,accent,[[0,-.979,.32],[.114,-.512,.368],[.036,-.214,.382],[0,-.101,.36],[-.111,-.379,.375]],.051);
    thread(vambrace,energy,[[0,-.819,.37],[0,-.553,.421],[0,-.338,.436]],.022);
    for(const d of sides){
      thread(vambrace,brass,[[.179*d,-.846,.187],[.29*d,-.312,.203],[.19*d,-.041,.253],[0,.149,.312]],.016);
      const hinge=group(vambrace,[d*.233,0,0],[0,d*pi/2,0]);
      orb(hinge,steel,[0,0,0],.141,.137,.082,8);
      orb(hinge,brass,[0,0,.077],.074,.077,.021,7);
      if(high)for(let j=0;j<4;j++)stud(vambrace,gold,[.189*d,-.826+j*.124,.246+j*.017],.021);
    }
    if(high){
      ring(vambrace,steel,[0,-1.221,0],.189,.03,[pi/2,0,0],15);
      const flank=group(vambrace,[0,0,0],[0,1.261*s,0]);
      panel(flank,iron,[[0,-1.071,.215],[.118,-.843,.233],[.17,-.367,.299],[.089,-.071,.302],[-.148,-.243,.294],[-.07,-.84,.226]],.037);
      rod(flank,brass,[0,-.877,.268],[0,-.318,.353],.057);
      rod(flank,steel,[0,-.694,.303],[0,-.411,.343],.064);
      for(const v of [-.871,-.674,-.456,-.286])rod(flank,iron,[0,v,.406+v*.163],[0,v+.03,.411+v*.163],.073);
      for(const u of sides){
        const side=group(vambrace,[0,0,0],[0,u*.973,0]);
        const edge=[[0,-.993,.246],[.088,-.844,.246],[.117,-.372,.304],[0,-.214,.38],[-.121,-.467,.361],[-.074,-.847,.268]];
        panel(side,plate,edge,.042,.031);
        thread(side,brass,edge.slice(1,5),.013);
        leaf(side,gold,[0,-.86,.289],.392,.053,0,.089);
      }
      leaf(vambrace,gold,[0,-.291,.427],.291,.061,0,-.046,true);
    }
  }
  vambraceDetail(vambrace,F);
  return {hand,pose,vambrace,biceps,flex,upper,lower};
}
