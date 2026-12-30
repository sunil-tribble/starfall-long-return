// Vishvarupa's overlapping ivory plates sit on a continuous lapis corselet.
// Coordinates run from the pelvic girdle to the chin, in head lengths.
import { group, vec, sides, sin, cos, tau, pi } from './armor-forge.mjs';
import { neckline } from './armor-anatomy.mjs';
import { footfall } from './footwork.mjs';
import { chain } from './armor-limbs.mjs';
import { livery } from './armor-cloth-weave.mjs';
import { rib, fillet, setting, flat, zero, joint } from './divine-metal.mjs';

function shoulder(g, f) {
  const { n, high, mid, gold, brass, pearl, blue, panel, thread, orb } = f;
  const shoulder = group(g,[1.123,2.184,-.109],[.025,.22,-.076]);
  orb(shoulder,blue,zero,.521,.519,.611,n(24,14,7));
  const ridge=[[.544,-.064,.273],[.408,.241,.358],[.103,.424,.44],
    [-.176,.43,.416],[-.387,.341,.339],[-.501,.181,.27]];
  panel(shoulder,pearl,[[.115,-.405,.446],...ridge,[-.378,-.134,.379]],.227,.473);
  const flange=[[.016,-.085,.659],[.798,-.026,.539],[.566,.068,.553],[.19,.231,.582],
    [-.271,.294,.478],[-.53,.233,.371],[-.395,.109,.489]];
  const brim=group(shoulder,[0,0,.063]);
  panel(brim,gold,flange,.079,.224);
  if(mid) {
    const shape=flange.map(([x,y,z])=>[x*.911,y*.789+.022,z+.038]);
    panel(brim,blue,shape,.056,.029);
    thread(shoulder,brass,ridge,.037,n(18,8,4));
    thread(shoulder,gold,[[-.422,.137,.49],[-.244,.027,.621],[.006,-.097,.665],[.391,-.058,.603],[.756,-.013,.509]],.027,n(16,7,3));
    setting(brim,f,[.043,.116,.687],.097,false);
    if(high){
      for(let j=0;j<7;j++){
        const x=.168+j*.059;
        f.leaf(brim,j%2?brass:gold,[x,.021,.672-.207*x],.192-j*.019,.028,-.864,.013);
      }
      for(const s of sides)thread(shoulder,gold,[[.019,-.099,.674],[.115*s,-.173,.559],
        [.141*s,-.235,.548],[.045,-.412,.45]],.016,12);
      for(let i=-5;i<=5;i++) {
        const v=i*.151;
        f.stud(shoulder,brass,[.513*sin(v),.466*cos(v),.188],.044);
      }
    }
  }
}

function breast(chest,f) {
  const { n,mid,high,iron,blue,pearl,gold,light,brass,energy,sky,thread,panel,shell,stud } = f;
  shell(chest,blue,[[-.222,.696,.387],[.26,.72,.51],[.637,.677,.503],[1.061,.766,.538],
    [1.426,.942,.586],[1.862,1.095,.63],[2.063,1.12,.601],[2.302,1.039,.542],
    [2.491,.893,.443],[2.579,.57,.366],[2.636,.357,.314]],n(46,21,10));
  const throat=neckline(chest,f);
  shell(chest,iron,[[2.23,.763,.543],[2.473,.682,.473],[2.683,.543,.398,0,0,.198],[2.773,.459,.354,0,0,.28]]);
  shell(chest,gold,[[2.703,.547,.391,0,0,.241],[2.763,.497,.387,0,0,.272],[2.787,.478,.366,0,0,.276]]);
  for (const side of sides) {
    const g=group(chest);
    g.scale.x=side;
    shoulder(g,f);
    // At the back, paired spinal rails support the five separate shoulder
    // sockets. The rails converge behind the centre of the nimbus.
    f.horn(g,brass,[[.564,.159,-.267],[.842,.974,-.354],[1.024,1.995,-.429],
      [.896,2.472,-.509],[.638,2.722,-1.248]],[.104,.183,.171,.121,.124],n(24,12,5),n(12,6,4));
    if(mid)thread(g,gold,[[.032,.021,-.487],[.064,.943,-.594],[.111,1.795,-.657],
      [.361,2.239,-.599],[.593,2.571,-.781],[.294,3.016,-1.16]],.061,20);
    for(let row=0;row<5;row++){
      const z=.513+.028*row;
      const y=.307+row*.313;
      const width=.667+.069*row;
      const part=group(g,[0,y,0]);
      const edge=[[.062,.083,z+.124],[.342,-.026,z+.064],[width*.787,.153,z-.063],[width,.382,.254]];
      const shape=[...edge,[width*.819,.506,.351],[.353,.321,z+.009],[.136,.394,z+.107]];
      panel(part,row===0?gold:pearl,shape,.061,.088);
      if(!mid)continue;
      thread(part,gold,edge,.025,10);
      if(high){
        thread(part,brass,edge.map(([x,y,z])=>[x*.926,y+.069,z+.055]),.012,11);
        panel(part,row%2?iron:blue,[[.107,.136,z+.141],[.248,.119,z+.133],[.372,.19,z+.111],
          [.331,.254,z+.123],[.122,.291,z+.147]],.029,.021);
        stud(part,light,[.186,.213,z+.181],.031);
        stud(part,brass,[.446,.174,z+.082],.034);
      }
      panel(part,blue,[[width-.245,.166,.504],[width+.121,.344,.26],[width+.094,.561,.161],
        [width-.197,.437,.488]],.118,.126);
    }
    for(let row=0;row<3;row++){
      const h=group(g,[0,row*.234,.058-.018*row]);
      const edge=[[.024,1.413,.719],[.37,1.65,.739],[.821,1.769,.519],[1.091,1.994,.289]];
      panel(h,row===1?gold:pearl,[...edge,[.93,2.156,.383],[.29,1.996,.701],[.021,1.843,.72]],.105,.108);
      if(mid) {
        thread(h,row===1?light:brass,edge,.031,14);
        thread(h,iron,[[.263,1.622,.804],[.56,1.756,.726],[.835,1.865,.531],[.962,1.973,.458]],.022,11);
        if(high){
          for(let j=0;j<5;j++) {
            const t=j/5;
            stud(h,gold,[.383+.298*t,1.765+.092*t,.794-.166*t],.019);
          }
        }
      }
    }
    const lapel=[[.067,2.194,.691],[.458,2.304,.629],[.765,2.417,.476],[.818,2.503,.369],
      [.537,2.576,.423],[.173,2.509,.56]];
    panel(g,pearl,lapel,.072,.085);
    if(mid) {
      thread(g,gold,lapel.slice(0,4),.038,14);
      thread(g,gold,lapel.slice(3),.024,11);
      thread(g,sky,[[.307,2.343,.697],[.459,2.37,.657],[.601,2.457,.609]],.012,9);
    }
  }
  const spine=[[.091,.672,.016,.034],[.676,.712,.179,.122],[1.137,.761,.137,.101],
    [1.441,.805,.075,.058],[1.713,.831,.012,.053]];
  rib(chest,f,gold,spine);
  if(mid) {
    fillet(chest,f,brass,spine,.021);
    rib(chest,f,blue,[[.231,.747,.011,.024],[.68,.828,.112,.025],[1.06,.855,.057,.026],[1.428,.867,.008,.011]]);
    thread(chest,energy,[[0,.529,.838],[0,.836,.89],[0,1.102,.884]],.026,8);
  }
  const keel=[[1.316,.839,.008,.043],[1.673,.837,.306,.107],[1.874,.851,.415,.063],
    [2.165,.814,.348,.143],[2.372,.714,.179,.092],[2.492,.572,.016,.01]];
  rib(chest,f,pearl,keel);
  if(mid) {
    fillet(chest,f,gold,keel,.034);
    rib(chest,f,blue,[[1.591,.961,.009,.013],[1.913,.941,.224,.079],[2.248,.913,.102,.061]]);
  }
  setting(chest,f,[0,2.096,.974],.284);
  if(high)f.ring(chest,energy,[0,2.096,1.106],.174,.014);
  return throat;
}

function girdle(hip,f) {
  const { mid,high,shell,thread,panel,gold,blue,iron,pearl,brass,light,stud }=f;
  shell(hip,blue,[[-.653,.777,.441],[-.343,.916,.521],[-.138,.887,.585],[.153,.787,.477]]);
  shell(hip,iron,[[-.164,.957,.586],[.081,.941,.593],[.279,.784,.496]]);
  for(const s of sides){
    const g=group(hip);
    g.scale.x=s;
    for(let j=0;j<3;j++){
      const h=group(g,[.021*j,-j*.352,.784+.069*j]);
      const edge=[[.082,-.093,0],[.446,-.389,-.031],[.968,-.833,-.231],[1.21,-1.071,-.496]];
      panel(h,j===0?gold:pearl,[...edge,[.976,-.496,-.326],[.793,-.112,-.186],[.385,.135,-.029],[.202,.122,.039]],.109,.104);
      if(mid) {
        thread(h,gold,edge,.035,14);
        thread(h,blue,[[.231,-.077,.102],[.566,-.263,.062],[.908,-.653,-.159],[1.11,-.916,-.376]],.032,15);
      }
      if(high) {
        thread(h,light,[[.241,-.112,.113],[.639,-.368,.027],[.996,-.778,-.223]],.011,11);
        for(let k=0;k<5;k++)stud(h,brass,[.24+k*.082,-.028-k*.052,.136-.019*k],.033);
      }
    }
    if(mid)thread(g,gold,[[0,.106,.74],[.569,.224,.594],[.923,.117,.172],[.815,.18,-.282],[0,.115,-.553]],.067,25);
  }
  if(mid)for(let j=0;j<18;j++){
    const a=j*tau/18,p=group(hip,[.919*sin(a),.032,.617*cos(a)],[0,a,0]);
    panel(p,brass,[[0,-.162],[.141,-.035],[.106,.14],[-.106,.14],[-.154,-.034]],.082,.05);
    if(high)stud(p,light,[0,.029,.076],.049);
  }
  const clasp=setting(hip,f,[0,.007,.974],.281);
  clasp.rotation.z=pi/12;
}

// The stole is anchored to the shoulder. The peacock sash and its lining
// are pinned at the belt and deform separately as the caster strides.
function brocade(hip,chest,f) {
  const { n,high,mid,saffron,blue,pearl,range }=f;
  const winds=[];
  function panel(g,m,rows,cols,fn,depth){
    const geom=f.strip(g,m,range(rows+1,(_,u)=>range(cols+1,(_,v)=>fn(u,2*v-1))));
    if(high)winds.push(livery(geom,cols,rows,false,'brocade',depth,winds.length*.772));
  }
  for(const s of sides) {
    panel(hip,blue,n(43,16,6),n(25,9,4),(u,x)=>[
      s*(.677+.406*u)+x*(.379+.088*u),-.119-u*(1.89+.221*sin(pi*x)),
      .355+.234*sin(pi*u)-.378*u**2-.227*s*x+.103*cos(x*7+u*4.22)],.094);
    if(mid)panel(hip,pearl,n(37,13,6),n(20,8,4),(u,x)=>[
      s*(.141+.228*u)+x*(.298+.052*u),-.16-3.108*u+.253*u*x*s,
      .652+.307*sin(3.99*u)+.092*cos(9.171*x+u*3.33)],.108);
  }
  // A pleated fall conceals the rear leg sockets. The bias cut shortens
  // both outside corners so that they stay clear of the greave on a step.
  panel(hip,blue,n(38,15,6),n(35,12,5),(u,x)=>{
    const fold=.131*cos(12*x+2.671*u)+.055*sin(24*x-3.137*u);
    return [x*(.849+.329*u)+.103*sin(4*u),
      -.091-u*(2.897-.723*x*x)+.074*fold,
      -.606-.551*sin(2.487*u)-.472*u+fold+.37*x*x];
  },.143);
  if(mid)panel(hip,saffron,n(39,17,6),n(18,8,5),(u,x)=>[
    .031*sin(11*u)+x*(.161+.237*u),-.151-2.455*u+.286*x*x*u,
    -.811-.613*sin(2.591*u)-.591*u+.086*cos(7*x-3.63*u)],.159);
  panel(hip,saffron,n(44,17,8),n(23,10,5),(u,x)=>[
    x*(.187+.161*u)+.042*sin(12*u),-.113-3.433*u+.349*u*x*x,
    .82+.374*sin(3.81*u)+.127*cos(7.488*x+u*4.221)],.153);
  panel(chest,saffron,n(38,18,6),n(21,8,4),(u,x)=>[
    -.859+.183*x-.113*sin(3.294*u)+.216*u,2.481-2.731*u+.032*x+.054*sin(4.72*u+1.1*x),
    .788+.124*sin(3.14*u)+.056*cos(8*x-u*4.6)],.046);
  if(mid){
    const clasp=setting(chest,f,[-.862,2.526,.854],.152,false);
    clasp.rotation.y=-.33;
  }
  const sash=joint(hip,'Vishvarupa · flying silk',[-.056,-.209,.871]);
  for(let i=0;i<(mid?2:1);i++)panel(sash,saffron,n(57,24,10),n(23,8,4),(u,x)=>{
    const fold=sin(6.922*u+1.092*i+.87*x);
    return [-3.711*u+.352*sin(u*4.613)+x*(.034+.237*u)+.497*i*u,
      -.028-u*(2.366+.71*i)+.421*fold*u+.32*x*u+.108*x-.361*sin(5.691*u),
      .122+.477*u+.56*sin(4.291*u)+.29*fold+.114*cos(11.01*x+3.87*u)-.384*i];
  },.344);
  return (t,walk,power)=>{
    sash.rotation.set(.089*sin(1.815*t),-.12+.136*sin(t*2.5),.103*sin(1.87*t)-.152*power);
    for (const move of winds)move(t,walk,power);
  };
}

function boot(root,f,s){
  const {n,mid,high,gold,brass,iron,blue,pearl,light,energy,shell,orb,thread,panel}=f;
  const {upper,lower,pose}=chain(root,1.898,1.895);
  const foot=joint(root,'Vishvarupa · sandal');
  foot.userData.sole=true;
  shell(upper,blue,[[-1.881,.261],[-1.19,.398,.416],[-.503,.458,.493],[.058,.351]]);
  for(let j=0;j<(mid?3:1);j++){
    const shroud=group(upper,[0,-.998+j*.351,0],[0,s*.911,0]);
    const plate=[[-.806,.419,.008,.014],[-.583,.414,.236,.094],[-.21,.361,.357,.166],
      [.096,.333,.271,.166],[.239,.306,.117,.151]];
    rib(shroud,f,j%2?gold:pearl,plate,.092);
    if(mid)fillet(shroud,f,brass,plate,.021);
  }
  orb(lower,iron,[0,0,0],.359,.324,.369,n(22,11,6));
  shell(lower,pearl,[[-1.911,.228,.246],[-1.611,.241,.254],[-1.246,.242,.264],
    [-.939,.302,.349,-.049],[-.591,.327,.413,-.071],[-.342,.303,.379],[-.059,.247,.276]]);
  const keel=[[-1.797,.311,.013,.013],[-1.437,.272,.163,.084],[-.743,.319,.267,.166],
    [-.424,.341,.306,.141],[-.139,.369,.266,.128],[.283,.307,.068,.083]];
  rib(lower,f,pearl,keel);
  if(mid) {
    fillet(lower,f,gold,keel,.026);
    for(const sign of sides) {
      const rail=group(lower,zero,[0,sign*1.152,0]);
      rib(rail,f,blue,[[-1.641,.231,.013,.019],[-.656,.348,.103,.059],[-.127,.316,.136,.058]]);
      thread(rail,energy,[[0,-1.52,.268],[0,-.898,.372],[0,-.377,.409]],.014,11);
      if(high)setting(rail,f,[0,-.057,.356],.113,false);
    }
    const petal=[[-.804,.487,.012,.009],[-.314,.481,.204,.123],[-.086,.497,.209,.104],[.093,.444,.192,.108],[.391,.327,.009,.031]];
    rib(lower,f,blue,petal);
    fillet(lower,f,gold,petal,.029);
    setting(lower,f,[0,-.187,.588],.126,false);
    for(const y of [-1.647,-1.513])f.ring(lower,gold,[0,y,0],.264,.031,flat);
  }
  shell(foot,iron,[[-.314,.297,.593,.188],[-.276,.344,.637,.186],[-.162,.352,.627,.184],
    [-.061,.335,.531,.119],[.097,.282,.438,.044]]);
  shell(foot,pearl,[[-.184,.338,.379,.459],[-.136,.358,.381,.456],[-.009,.307,.321,.423],[.076,.25,.267,.426]]);
  for(let i=0;i<(mid?3:1);i++){
    const g=group(foot,[0,i*.119-.145,.174-i*.123]);
    panel(g,i===1?gold:pearl,[[0,-.018,.729],[.26,.013,.571],[.246,.144,.352],
      [0,.223,.39],[-.246,.144,.352],[-.26,.013,.571]],.039,.077);
    if(high)thread(g,brass,[[-.26,.013,.571],[0,-.018,.734],[.26,.013,.571]],.019,14);
  }
  if(mid){
    // Gold jacquard follows the instep, clear of the rolling toe.
    const shape=[[0,-.124,.861],[.136,-.076,.798],[.231,-.042,.703],[.239,.047,.486],
      [.128,.037,.617],[0,-.043,.806],[-.128,.037,.617],[-.239,.047,.486],
      [-.231,-.042,.703],[-.136,-.076,.798]];
    panel(foot,blue,shape,.02,.024);
    thread(foot,gold,[...shape,shape[0]],.017,25);
    for(const sign of sides){
      thread(foot,brass,[[0,-.189,.84],[.264*sign,-.157,.756],[.345*sign,-.122,.474],[.356*sign,-.128,.117],
        [.304*sign,-.109,-.174],[0,-.117,-.412]],.024,21);
      if(high) {
        thread(lower,light,[[0,-1.727,.35],[.11*sign,-1.168,.36],[.146*sign,-.808,.401],[0,-.737,.506]],.014,17);
        thread(lower,brass,[[0,-1.631,.348],[.068*sign,-1.321,.379],[.061*sign,-1.123,.414],[0,-1.004,.444]],.016,15);
        f.stud(lower,energy,[.049*sign,-1.223,.416],.029);
      }
    }
    setting(foot,f,[0,.061,.711],.071,false).rotation.x=-.741;
  }
  if(mid)shell(foot,light,[[-.264,.353,.64,.189],[-.228,.353,.639,.187]]);
  const hip=vec([s*.459,0,0]),knee=vec([s*.242,0,1]);
  return (h,t,walk)=>{
    hip.y=h;
    footfall(f,s,foot,t*5.782,walk*.58,s*(.843-.234*walk),s*.255*(1-walk),s*.2,0,0);
    pose(hip,foot.position,knee);
  };
}

export function vestments(root,hip,chest,f){
  const throat=breast(chest,f);
  girdle(hip,f);
  const silk=brocade(hip,chest,f);
  const stride=sides.map(s=>boot(root,f,s));
  return (t,walk,power,h,head)=>{
    throat?.(head,chest,t,power);
    silk(t,walk,power);
    for(const leg of stride)leg(h,t,walk);
  };
}
