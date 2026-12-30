import {group,sides,pi,tau,sin,cos,mix} from './armor-forge.mjs';
import {badge,lames} from './armor-livery.mjs';
import {coatDetail} from './armor-etching.mjs';
import {heraldry,shoulderGuard} from './armor-heraldry.mjs';
import {stole} from './armor-cloth.mjs';
import {quiver} from './armor-weapons.mjs';
import {neckline} from './armor-anatomy.mjs';
import {medallion,palmTree,quiverFire,warPlate} from './armor-insignia.mjs';

// Coordinates on the cuirass are relative to the pelvic girdle. Back and
// front plates meet at the same inset rails, leaving the pistons exposed.
export function cuirass(t,F){
  const {id,type,K,hero,heavy,elder,solar,shade,n,mid,high,gold,light,brass,steel,dark,
    iron,armor,accent,energy,hem,archer,
    shell,rod,orb,thread,panel,stud,leaf,lotus,seal}=F;
  shell(t,iron,[[-.175,.622,.424],[.179,.68,.459],[.689,.634,.443],[1.41,.802,.488],
    [1.866,.994,.561],[2.312,1.046,.527],[2.50,.84,.46],[2.69,.332,.31]]);
  const neck=neckline(t,F);
  const wrapped=high&&!hero&&(type===3||shade||id==='K05');
  coatDetail(t,F);
  shell(t,iron,[[2.382,.705,.464],[2.503,.623,.5],[2.648,.462,.364,0,0,.144],[2.701,.432,.338,0,0,.162]]);
  shell(t,gold,[[2.664,.464,.392,0,0,.161],[2.697,.46,.397,0,0,.155],[2.716,.451,.391,0,0,.154]]);
  if(high){
    for(let j=-7;j<=7;j++){
      const a=j*.211;
      const p=group(t,[.545*sin(a),2.514+.037*Math.abs(sin(a)),.468*cos(a)],[0,a,0]);
      panel(p,Math.abs(j)%3?steel:brass,[[-.049,-.093],[.049,-.093],[.041,.102],[-.041,.102]],.025,.043);
      rod(p,iron,[0,-.092,.041],[0,.074,.038],.021);
    }
  }
  if(mid)for(const s of sides){
    const f=group(t);f.scale.x=s;
    rod(f,steel,[.562,.179,.244],[.847,1.548,.311],.083);
    rod(f,gold,[.663,.667,.288],[.807,1.411,.314],.094);
    rod(f,steel,[.587,.279,-.212],[.818,1.491,-.315],.071);
    if(high&&!hero){
      // Grip and rivet the rear conduit at both ends. Thin brass rings
      // break up the flat pull rod along the back of an archer's ribs.
      const low=[.587,.279,-.212],top=[.818,1.491,-.315];
      for(const u of [.039,.111,.184,.733,.861]){
        rod(f,u>.7?iron:brass,mix(low,top,u),mix(low,top,u+.053),.094,.098,7);
        rod(f,gold,mix(low,top,u),mix(low,top,u+.016),.099,.099,7);
      }
      for(const p of [low,top]){
        orb(f,brass,p,.104,.113,.118,8);
        const [x,y,z]=p;
        rod(f,iron,[x,y,z],[x-.031,y,.072],.086,.079,8);
      }
    }
    if(high){
      // Rolled piston sleeves and braided conduits terminate under the ribs.
      const low=[.562,.179,.244],top=[.847,1.548,.311];
      for(const u of [.067,.289,.35,.389,.741,.797,.861]) {
        rod(f,steel,mix(low,top,u),mix(low,top,u+.032),.112);
        rod(f,brass,mix(low,top,u+.009),mix(low,top,u+.021),.117);
      }
      const braid=F.range(51,(_,u)=>[.655+.154*u+.096*sin(u*tau*5.5),.653+.734*u,.266+.041*u+.102*cos(u*tau*5.5)]);
      thread(f,steel,braid,.014,72);
      thread(f,dark,[[.471,.204,.186],[.677,.495,.203],[.732,1.106,.227],[.913,1.495,.251]],.068);
      for(let j=0;j<10;j++)rod(f,j%4===0?brass:iron,[.68+j*.02,.663+j*.08,.222],[.694+j*.02,.702+j*.08,.231],.079);
      thread(f,brass,[[.493,2.478,.417],[.542,2.648,.24],[.604,2.639,-.186],[.657,2.465,-.371]],.065);
    }
  }
  // The overlapping faulds can slide beneath the bottom edge of the
  // breastplate without a gap as the trunk rotates on the belt.
  for(let j=0;j<n(4,3,2);j++){
    const a=j/n(4,3,2);
    const h=1.23/n(4,3,2),r=.651+.208*a;
    const band=group(t,[0,.29+1.192*a,0]);
    shell(band,j===0?accent:armor,[[.009,r,.502,0,0,.161],[.071,r+.055,.523,0,0,.15],
      [h+.048,r+.054,.524,0,0,.15],[h+.13,r-.041,.481,0,0,.117]]);
    if(mid){
      shell(band,j===0?gold:steel,[[.042,r+.042,.525,0,0,.164],[.078,r+.062,.541,0,0,.161]]);
      for(const s of sides){
        const p=group(band); p.scale.x=s;
        panel(p,solar?gold:accent,[[.067,-.057,.54],[.401,.102,.431],[.59,h*.566,.301],[.522,h*.942,.338],[.098,h-.113,.53]],.052);
        if(high){
          thread(p,brass,[[.101,.027,.558],[.306,.119,.512],[.527,h*.716,.388]],.014);
          panel(p,armor,[[.111,-.034,.558],[.218,-.062,.557],[.488,.087,.444],[.598,.153,.398],[.467,.162,.447],[.242,.063,.553]],.029);
          thread(p,steel,[[.205,-.037,.582],[.393,.061,.525],[.544,.13,.438]],.012);
          stud(p,brass,[.417,.093,.535],.023);
        }
      }
      panel(band,armor,[[0,-.184,.571],[.146,-.069,.542],[.116,h-.161,.569],[0,h-.104,.586],[-.116,h-.161,.569],[-.146,-.069,.548]],.062);
      if(high){
        thread(band,brass,[[-.127,-.075,.581],[0,-.149,.606],[.126,-.075,.581]],.013);
        panel(band,brass,[[0,-.097,.643],[.041,.016,.636],[0,.09,.637],[-.041,.016,.636]],.015);
      }
    }
  }
  shell(t,accent,[[1.368,.889,.512,0,0,.18],[1.53,1.039,.587,0,0,.19],
    [1.948,1.12,.647,0,0,.065],[2.296,1.098,.552],[2.419,.887,.465]]);
  for(const s of sides){
    const p=group(t);p.scale.x=s;
    // Mirrored broken chevrons keep an inset for the owner's heraldry.
    const upper=[[.011,2.156,.638],[.39,2.209,.587],[.98,2.429,.328],[.78,2.569,.265],[.47,2.484,.433],[.003,2.358,.567]];
    const lower=[[.089,1.164,.625],[.353,1.316,.592],[.609,1.619,.561],[.931,1.698,.421],[1.07,2.079,.286],[.788,1.989,.531],[.37,1.791,.673]];
    if(!wrapped)panel(p,hero||type===2||id==='P05'?armor:F.cloak,upper,.068,.111);
    panel(p,armor,lower,.112,.092);
    panel(p,armor,[[.069,1.229,.603],[.591,1.762,.593],[.751,2.344,.486],[.323,2.351,.567],[0,2.26,.605]],.043);
    if(mid){
      if(!wrapped)thread(p,gold,[[.014,2.395,.6],[.463,2.503,.489],[.832,2.568,.273]],.024);
      thread(p,brass,[[.092,1.199,.653],[.399,1.417,.622],[.598,1.638,.632],[.884,1.739,.471]],.022);
      thread(p,energy,[[.508,1.392,.536],[.714,1.569,.45],[.826,1.576,.399]],.024);
      thread(p,light,[[.071,1.237,.672],[.387,1.774,.718],[.821,2.002,.557]],.017);
      if(high){
        for(const [x,y,z] of [[.389,1.522,.688],[.739,1.777,.619],[.728,2.371,.501],[.142,2.301,.719]]) stud(p,brass,[x,y,z],.035);
        if(!wrapped)leaf(p,gold,[.478,2.252,.621],.449,.062,-1.108,-.21,true);
        thread(p,steel,[[.882,1.608,.376],[1.011,1.862,.422],[1.044,2.181,.317]],.046);
        panel(p,brass,[[.673,1.891,.608],[.491,1.647,.695],[.332,1.541,.747],[.466,1.742,.728],[.728,1.981,.602]],.019);
        thread(p,light,[[.694,1.913,.634],[.516,1.754,.671],[.387,1.581,.747]],.013);
        if(!wrapped)panel(p,steel,[[.283,2.331,.706],[.412,2.344,.672],[.587,2.45,.571],[.373,2.433,.629]],.034);
        if(!wrapped)for(let j=0;j<7;j++){
          const u=j/7;
          stud(p,gold,[.561+.307*u,2.304+.158*u,.592-.149*u],.018);
        }
        thread(p,brass,[[.966,1.709,.388],[1.062,1.858,.379],[1.117,2.12,.314]],.022);
      }
    }
    const back=group(p,[0,0,0],[0,pi,0]);
    panel(back,armor,[[0,1.515,.56],[.527,1.558,.534],[1.047,1.893,.328],[.875,2.517,.291],[.312,2.476,.488],[0,2.366,.595]],.094);
    if(mid){
      panel(back,accent,[[.421,1.62,.557],[.892,1.859,.432],[.94,2.219,.341],[.394,2.343,.594]],.061);
      thread(back,gold,[[.233,1.524,.583],[.649,1.672,.522],[.984,1.961,.409]],.024);
      if(high){
        thread(back,steel,[[.221,1.592,.622],[.42,1.828,.639],[.733,2.029,.555],[.784,2.417,.414]],.047);
        for(let i=0;i<6;i++)stud(back,brass,[.304+i*.083,1.634+i*.083,.631-.022*i],.031);
        panel(back,armor,[[.235,1.831,.637],[.632,1.943,.551],[.809,2.244,.46],[.389,2.338,.622]],.074);
      }
    }
  }
  panel(t,solar?brass:(id==='P02'||elder||id==='P03')?armor:accent,
    [[0,1.191,.679],[.473,1.674,.688],[.612,2.269,.589],[.386,2.328,.621],[0,2.259,.674],
      [-.386,2.328,.621],[-.612,2.269,.589],[-.473,1.674,.688]],.107);
  if(mid&&!wrapped)thread(t,gold,[[-.538,2.263,.649],[-.23,2.296,.717],[0,2.21,.758],[.23,2.296,.717],[.538,2.263,.649]],.026);
  if(!hero&&(high||type===2))badge(t,F);
  else if(solar||elder)seal(t,[0,1.894,.808],solar?.352:.23,'sun');
  else if(F.device)heraldry(t,F);
  else if(heavy&&!K){
    if(mid){
      const crest=group(t,[0,1.939,.176]);
      crest.scale.set(.853,.805,.918);
      lion(crest,F);
    }else seal(t,[0,1.931,.806],.216);
  }
  else if(id==='P16'||id==='K16'||id==='K05'||(id==='P15'&&!mid))seal(t,[0,1.936,.801],.329);
  else if(id==='P15')medallion(t,F);
  else if(shade){
    for(const s of sides)leaf(t,gold,[0,1.416,.747],.649,.039,s*.652,-.052);
  }else lotus(t,[0,1.626,.79],.526);
  if(mid&&(solar||id==='K16'||id==='P16'))medallion(t,F);
  const spine=group(t,[0,0,0],[0,pi,0]);
  for(let i=0;i<n(7,4,2);i++){
    const h=2/n(7,4,2), p=group(spine,[0,.301+i*h,.531+i*h*.043]);
    panel(p,solar?gold:iron,[[-.174,.074],[0,-.044],[.174,.074],[.155,h+.057],[-.153,h+.057]],.064);
    if(mid)rod(p,solar?brass:energy,[-.094,.141,.071],[.093,.141,.071],.026);
  }
  if(id==='P16'||(id==='P15'&&mid))seal(spine,[0,1.787,.785],.326,'wheel');
  else if(solar)seal(spine,[0,1.984,.771],.366,'sun');
  else if(archer)quiver(t,F);
  else if(type!==5&&mid)seal(spine,[0,2.011,.687],.231);
  if(solar)quiver(t,F);
  if(hero&&mid){
    const robed=type===15||id==='K14'||id==='P25'||id==='K21'||id==='K18';
    for(const s of sides){
      if(s!==-1&&!robed)continue;
      const sash=group(t,[.64*s,2.529,.442],[0,.24*s,.012]);
      if(robed){
        const at=(u,v)=>[s*(-.13*u+.48*(v-.5)),.074-2.548*u-.09*sin(pi*v),.12+.131*sin(u*pi*1.6)+.037*sin(v*pi*5)];
        stole(sash,F,at);
        if(high)for(let i=0;i<7;i++)orb(sash,hem,at(.177+i*.106,.55),.064,.064,.021,8);
      }
      seal(sash,[0,.015,.197],.145,elder?'sun':'gem');
    }
  }
  return neck;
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
  const {id,type,K,heavy,shade,elder,n,high,mid,ivory,gold,brass,armor,
    dark,iron,accent,leaf,thread,shell,orb,stud,panel,lotus,horn}=F;
  const h=group(g,[0,.057,0],[0,0,.236*s]);
  h.scale.setScalar(F.device?.866*F.bulk:heavy?1.071:shade?.738:type===5?.856:.904);
  const wide=heavy?.768:.673;
  shell(h,dark,[[-.469,wide*.616,.423],[-.149,wide*.771,.491],[.123,wide*.591,.384],[.247,.186,.211]]);
  // The flared hem dips at each side. Taper the bend toward the crown so
  // successive rings nest without exposing the dark lining at the shoulder.
  const bend=([x,y,z],u)=>{
    const flare=1-Math.max(0,(y-.045)/.428);
    return [x,y+(.092*u*s-.245*Math.abs(u)**6)*flare,z];
  };
  for(let i=0;i<(mid?3:2);i++){
    const y=.085-i*.245, x=wide-.033*i, z=wide*.947-.043*i;
    const part=group(h,[i*.053*s,y,0]);
    shell(part,i===1?accent:armor,[[-.11,x,z],[.018,x+.041,z+.062],[.159,x-.015,z+.043],
      [.324,x-.172,z-.096],[.455,x*.377,z*.354],[.473,.092,.085]],n(32,12,7),bend);
    if(mid)shell(part,i===1?brass:gold,[[-.126,x-.021,z-.018],[-.111,x+.007,z+.018],[-.055,x+.022,z+.044]],n(32,12,7),bend);
    if(high){
      // Trace the flared lower course for a wired hem and a double
      // scallop over the rivets. Fit both ends to the actual rolled lip.
      const band=(a,d,r)=>{
        const u=sin(a),v=cos(a),t=Math.max(d-.018,0)/.141;
        const lower=Math.min(d-.018,0)/.128;
        return bend([(x+.041-.056*t+.041*lower+r)*u,d,(z+.062-.019*t+.062*lower+r)*v],u);
      };
      const wire=F.range(41,(_,t)=>band(t*tau,-.053,.011));
      thread(part,i===1?brass:gold,wire,.011,40);
      for(let j=0;j<16;j++){
        const a=tau*j/16;
        const at=band(a,-.011,.009);
        stud(part,i===1?gold:brass,at,.023);
      }
      if(i===0){
        for(const sign of sides){
          const braid=F.range(97,(_,t)=>band(t*tau,.042+sign*.035*cos(16*t*tau),.009));
          thread(part,sign===1?brass:gold,braid,.007,96);
        }
      }
    }
  }
  const face=group(h,[0,0,0],[0,s*.824,0]);
  if(F.device||elder){
    // The tall enamel crest needs clearance over the rounded shoulder at
    // its inner corner. Turn it out around its rivet at the outer tip.
    const tall=['lotus','wing','swan'].includes(F.device)||elder;
    const fitted=tall?group(h,[-.064*s,0,.117],[0,s*.122,0]):h;
    shoulderGuard(fitted,s,F);
    if(mid&&elder)palmTree(group(fitted,[.251*s,.178,.769],[-.261,.32*s,0]),F);
  }else if(heavy){
    if(K)elephant(face,F); else lion(face,F);
  }else if(id==='P05'){
    const spiral=group(face,[0,0,.163]);
    orb(spiral,ivory,[0,0,0],.653,.642,.615);
    const path=F.range(n(68,32,14),(_,t)=>{
      const r=.587*Math.sqrt(t);
      return [r*cos(17*t),r*sin(17*t),.627*Math.sqrt(1-t*.901)];
    });
    thread(spiral,gold,path,.028,path.length);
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
  }else if(id==='K02'||id==='K16'){
    const p=group(h,[0,0,0]);p.scale.x=s;
    panel(p,armor,[[-.27,.043,.596],[.38,-.182,.58],[.819,.014,.33],[.611,.407,.383],[.221,.529,.334],[-.135,.412,.413]],.117);
    thread(p,gold,[[-.231,.044,.596],[.346,-.154,.614],[.811,.014,.356]],.029);
    horn(p,iron,[[.27,.222,.163],[.597,.491,.138],[1.048,.78,.065]],[.242,.194,.002],n(9,6,4));
    if(high&&!F.hero){
      for(let j=0;j<3;j++){
        const a=group(p,[.306+j*.077,.077+j*.046,.624-.051*j],[0,.467,-.919]);
        leaf(a,j===0?gold:brass,[0,0,0],.354-j*.062,.071,.139*j,.034,true);
      }
      thread(p,gold,[[.071,.227,.633],[.227,.432,.489],[.407,.548,.364]],.014);
    }else if(mid)lotus(p,[.29,-.049,.649],.397);
  }else{
    const p=group(h,[0,.005,0]);p.scale.x=s;
    panel(p,accent,[[-.171,.318,.611],[.169,.006,.745],[.494,.027,.541],[.531,.361,.437],[.191,.491,.504]],.099);
    if(mid){
      thread(p,gold,[[-.171,.327,.619],[.159,.021,.759],[.509,.041,.548]],.018);
      const motif=group(p,[.253,.105,.763],[-.442,.174,0]);
      lotus(motif,[0,0,0],.267);
    }
  }
  if(mid)orb(h,armor,[0,.512,0],.261,.068,.261,n(17,8,6));
  if(high&&!F.hero){
    if(type===2||type===3||id==='K05'||id==='K08')lames(h,F,s);
    orb(h,brass,[0,.568,0],.134,.035,.137);
    orb(h,gold,[0,.588,0],.11,.027,.112);
    for(let i=0;i<8;i++)stud(h,brass,[.164*sin(i*pi/4),.566,.163*cos(i*pi/4)],.019);
  }
  if(high)for(const u of sides)if(F.hero||u===s||type===2)thread(h,gold,[[u*.52,.24,.3],[u*.368,.443,.286],[0,.561,.046],[u*.31,.451,-.269],[u*.518,.244,-.311]],.019);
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
    shell(h,ivory,[[-1.323,.073],[-1.04,.268],[-.62,.479],[-.134,.697],[.315,.836],[.614,.747],[.865,.501],[.971,.18]]);
    for(let i=-3;i<=3;i++){
      const y=-.134+i*.351;
      const r=[.143,.334,.528,.694,.811,.784,.52][i+3];
      const path=F.range(n(35,20,9),(_,t)=>[r*sin(t*tau),y+.209*(t-.5),r*cos(t*tau)]);
      thread(h,brass,path,.023,path.length);
    }
    lotus(h,[0,.065,.856],.515);
    for(const s of sides)thread(h,lens,[[.671*s,.367,.106],[.94*s,-.561,.013],[.723*s,-1.153,-.129],[.29*s,-1.014,.011]],.068);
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
