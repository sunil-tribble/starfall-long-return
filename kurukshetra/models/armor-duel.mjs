const {sin,cos}=Math;

export function ease(a,b,x){
  const f=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return f*f*(3-2*f);
}

// Rotations are XYZ in hand space. In the upright guard the blade points
// up the Y axis. At impact the roll carries the edge across the target.
// Rows describe the raised guard, delivery and follow-through of a cut.
const guards={
  P14:[[-.73,4.157,.37,-1.22,.159,.36],[-.21,1.636,2.535,1.582,-.1,-.058],[.31,1.119,2.37,1.953,.22,-.29]],
  K14:[[-1.929,2.263,.195,.561,.023,.918],[-.337,1.792,2.614,1.616,.213,-.086],[.368,1.493,2.019,1.721,.126,-1.291]],
  P19:[[-1.632,3.59,.067,-.931,.261,1.112],[-.169,1.517,2.721,1.599,.062,-.043],[.394,1.196,2.17,1.944,.039,-.553]],
  K19:[[-1.48,1.26,.049,1.813,.043,1.528],[-.304,1.937,2.542,1.408,-.11,-.09],[-.362,1.639,2.215,1.417,-.19,-.243]],
  P20:[[-2.582,2.485,-.191,1.145,-.4,1.303],[-.637,1.634,2.597,1.536,.04,-.288],[1.077,1.173,1.841,1.772,.235,-1.369]],
  P21:[[-1.376,1.133,-.155,1.341,-.271,.393],[-.351,1.889,2.934,1.444,-.03,-.127],[-.126,1.654,2.496,1.589,-.04,.227]],
  P23:[[-1.096,4.437,-.26,-1.171,-.288,.334],[-.516,2.022,2.812,1.723,.077,-.14],[.286,1.414,2.417,2.078,.63,-.445]],
  K22:[[-2.513,3.53,-.219,-.678,-.103,1.442],[-.473,2.156,2.649,1.603,.248,-.216],[.919,1.689,2.126,1.992,.31,-1.423]],
  K24:[[-1.944,.368,.26,2.422,-.137,.712],[-.516,1.693,2.593,1.327,.034,-.165],[.571,3.072,2.427,.454,-.549,-.71]],
};

// Bring the lead knee forward before the shoulder drives. A parrying hand
// recovers under the blade after impact, while the heavier gada has two grips.
function cut(F){
  const {id,heavy}=F;
  const [load,hit,follow]=guards[id];
  const high=load[1]>3.4,stab=id==='P21',sweep=load[5]>1||id==='K24';
  const force=heavy?1.15:stab?.85:1;
  const top=high?-.143:.206;
  return {
    stance:[
      [.04,0,3.54,0,.163,.107,-.109,.034,-.099],
      [.17,-.18,3.166,-.14,.253,-.34,-.117,.131,.11],
      [.357,-.342,high?3.401:2.959,-.314,top,-.766,.188,-.09,.04],
      [.449,-.301,high?3.526:3.014,-.21,top,-.682,.129,-.081,-.103],
      [.549,-.042,3.18,.235,.19,.039,-.028,-.098,-.087],
      [.62,.226,3.052,.683*force,.255,.546,-.146,-.064,-.149],
      [.679,.297,2.936,.761*force,.349,sweep?.969:.736,-.121,.042,-.223],
      [.803,.086,3.101,.423,.209,.467,-.093,.103,-.112],
      [.965,0,3.461,.021,.123,.112,-.041,.016,-.077],
    ],
    right:[
      [.051,-1.08,1.318,1.521,.426,-.141,.374],
      [.167,-1.492,1.372,1.858,.233,.083,-.154],
      [.329,load[0]-.151,load[1]-.097,load[2]+.319,load[3]+.24,load[4],load[5]-.11],
      [heavy?.428:.453,...load],
      [heavy?.52:.54,load[0]*.78,load[1]*.734+.68,1.372,load[3]+(hit[3]-load[3])*.318,load[4],load[5]*.714],
      [.62,...hit],
      [.688,...follow],
      [.815,-.856,1.228,1.842,1.367,.041,.131],
      [.955,-1.641,1.04,1.357,.61,-.126,.756],
    ],
    left:heavy?null:[
      [.06,1.347,1.251,1.216,.217,.271,-.193],
      [.266,1.032,1.926,2.122,-.121,.346,-.517],
      [.452,.786,2.156,2.463,-.364,.268,-.536],
      [.546,1.547,1.362,.979,-.056,.658,-.149],
      [.636,2.534,.937,-.673,.364,.789,-.511],
      [.78,1.743,1.093,.146,.539,.356,-.467],
      [.962,1.426,1.056,1.196,.314,.186,-.206],
    ],
  };
}

function javelin(F){
  const level=F.K?.527:0;
  return {
    stance:[
      [.043,0,3.516,0,.011,.013,-.05,.035,-.035],
      [.207,-.219,3.095,-.241,.087,-.317,.106,.042,.021],
      [.381,-.327,3.246,-.413,-.162,-.996,.128,-.182,.021],
      [.461,-.251,3.496,-.172,-.156,-.813,.183,-.137,-.033],
      [.62,.176,3.143,.567,.214,.475,-.139,-.029,-.128],
      [.727,.191,2.936,.742,.358,.641,-.064,.074,-.121],
      [.962,0,3.55,.046,.08,.051,.01,.026,-.061],
    ],
    right:[
      [.02,-1.861,1.443,.996,.092,.166,.144],
      [.205,-1.944,2.134,.613,.692,.326,.328],
      [.372,-1.46,2.986,-.622,1.409,-.01,.071],
      [.456,-1.09,3.204+level,-1.566,1.362,-.104,-.106],
      [.541,-.779,3.53+level,.817,1.394,.012,-.136],
      [.62,-.596,2.254+level,2.656,1.471,.014,-.09],
      [.725,-1.037,1.612,2.472,1.666,.097,.272],
      [.833,-1.925,2.119,1.43,.822,.041,.307],
      [.953,-1.913,1.57,1.21,.162,.141,.182],
    ],
    left:[
      [.047,1.561,1.397,1.242,.093,.386,-.212],
      [.271,1.104,2.132,2.06,.105,.277,-.401],
      [.431,.827,2.241,2.841,.092,.263,-.123],
      [.56,1.521,1.481,1.298,.414,.493,-.627],
      [.658,2.243,.831,-.753,.06,.433,-.438],
      [.921,1.429,1.086,1.38,-.07,.221,-.208],
    ],
  };
}

const chance={
  stance:[
    [.054,0,3.649,0,.119,.162,.041,.106,-.067],
    [.216,.173,3.259,-.161,.269,.409,-.117,.306,.125],
    [.427,.127,3.483,-.297,-.147,-.612,.213,-.276,.144],
    [.491,-.105,3.613,-.108,-.227,-.594,.13,-.251,.092],
    [.62,.213,3.16,.461,.247,.419,-.148,-.047,-.14],
    [.719,.31,3.027,.543,.323,.497,-.157,.099,-.093],
    [.931,0,3.468,.036,.107,.243,-.024,.097,.048],
  ],
  right:[
    [.046,-1.781,1.115,1.19,.267,.217,.387],
    [.253,-.654,1.814,1.814,-.137,.527,.194],
    [.386,-1.538,2.861,.629,-.467,.156,.341],
    [.491,-1.165,4.269,.179,-.761,.083,.41],
    [.62,-.497,2.532,2.732,1.515,.094,-.147],
    [.701,-.261,2.046,2.619,1.811,.094,-.216],
    [.912,-1.932,1.553,1.827,.147,.231,.197],
  ],
  left:[
    [.048,1.431,1.154,1.317,-.203,-.159,-.091],
    [.259,.069,2.194,1.741,-.782,-.437,.184],
    [.442,.361,2.406,1.439,-.661,-.49,.107],
    [.567,1.382,2.878,1.001,-.419,-.207,-.337],
    [.714,2.711,2.368,-.062,.312,.248,-.677],
    [.941,1.236,1.537,1.578,-.466,-.053,.211],
  ],
};

export function strike(F){
  if(guards[F.id])return cut(F);
  if(F.weapon==='spear')return javelin(F);
  if(F.id==='K21')return chance;
}

// Profile of a resting sword. The broad Bahlika saber is carried low while
// the flame blade is braced high beside the temple.
const readiness={
  P20:[-1.953,1.341,1.526,.631,-.17,.588],
  P21:[-1.533,1.053,1.49,1.371,.148,-.182],
  P23:[-1.995,1.749,1.095,-.152,.246,.106],
  K22:[-2.049,.782,1.296,2.269,.148,.497],
  K24:[-1.812,1.556,1.28,.849,.315,.912],
};
export function ready(F,R,L,rest,sway,attack){
  const [x,y,z,rx,ry,rz]=readiness[F.id];
  R.position.set(x+.84*attack,y+.133*rest+.322*attack,z-.373*sway+1.113*attack);
  R.rotation.set(rx+(1.57-rx)*attack,ry,rz*(1-attack)+.113*sway);
  L.position.set(1.632-.342*attack,1.131-.091*rest,1.392+.358*sway);
  L.rotation.set(-.127,.462,-.329);
}

const archeryAnchor=u=>ease(.301,.537,u)*ease(.79,.651,u);

// Both the ribcage and the delayed facial solve sample this same breath.
// Sampling the seeded pose clock keeps a seek or a reused rig stateless.
export function archerBreath(sun,time,u){
  const pulse=time*(sun?2.23:2.01);
  return (.67*sin(pulse)+.33*sin(1.83*pulse+.7))*(1-.87*archeryAnchor(u));
}

// The duel clock runs in simulation ticks. Each arc starts and ends at
// the neutral stance so a new exchange may begin without a pose reset.
function duelArchery(F,time,u,m,body,hip,chest,head,R,L){
  const sun=F.solar,sign=sun?1:-1;
  const fatigue=m.fatigue??0,charged=m.charged?1:0;
  const high=ease(.066,.204,u)*ease(.398,.239,u);
  const draw=ease(.168,.39,u)*ease(.566,.402,u);
  const anchor=archeryAnchor(u);
  const release=ease(.619,.667,u)*ease(.792,.686,u);
  const settle=ease(.649,.731,u)*ease(.981,.842,u);
  const slip=m.hitSide??1;
  const hit=m.hit??0,shock=m.shock??0,recover=m.recover??0;
  const unhurt=1-.84*hit;
  const watch=m.watch??0;
  const breath=archerBreath(sun,time,u);
  const variation=sin((m.exchange??0)*2.32+.37*sign);
  const strain=anchor*(.57+fatigue*.43);
  const lift=high*(sun?1:-1)*(.74+.231*variation+.184*charged);
  const lean=(.039+.049*fatigue)*breath;
  // Arjuna raises the bow through a low oval and opens the chest.
  // Karna leads with the high elbow, drives forward, and settles lower.
  body.position.x+=.109*lift-.046*sign*settle;
  body.position.y+=.36*lean+.079*lift-(.135+.131*charged)*fatigue*(1-.76*anchor);
  body.position.z+=.092*sign*draw+.067*release-.076*settle;
  hip.rotation.y+=.119*lift-.061*sign*settle;
  chest.rotation.x+=lean-.056*draw+.039*release+.047*fatigue;
  chest.rotation.z+=(.104*lift-.043*settle)*unhurt;
  chest.rotation.y+=unhurt*(.176*lift-.066*draw-.049*charged*anchor-.042*release);
  R.position.y+=.204*lift+.058*settle;
  L.position.y+=.272*lift-.106*draw;
  L.position.x+=.213*lift;
  // Eyes set first. The chin follows the riser, then inclines toward the
  // string and stays planted through the release as the shoulders recoil.
  const seek=ease(.039,.241,u)*ease(.423,.236,u);
  const late=ease(.632,.715,u)*ease(.91,.776,u);
  const nod=ease(.726,.824,u)*ease(.983,.867,u);
  // Keep Arjuna sighting up under his brow even on a charged shot.
  // Only Karna lifts his chin higher with the charge. The gaze solver
  // compensates for both gestures at the end of the pose.
  const sight=(sun?-.077-.028*charged:.184)*anchor;
  head.rotation.x+=unhurt*(sight+.43*lean+.064*seek-.051*draw+.024*strain+
    .012*watch-.042*late+.078*nod+.061*fatigue*(1-anchor));
  head.rotation.y+=unhurt*(.119*lift+.046*variation*seek+.061*late-.056*nod);
  head.rotation.z+=unhurt*(.092*sign*seek+.069*anchor-.081*late+.039*nod);
  // At impact the face first lags the armor, snaps back to the side,
  // then tracks through a smaller counter-rotation on the recovery.
  const age=m.impactAge??1;
  const lag=(hit+shock)*.5;
  const whip=lag*ease(.027,.113,age);
  head.rotation.x+=.113*shock-.151*whip+.058*recover;
  head.rotation.y+=slip*(-.154*shock+.167*whip-.116*recover);
  head.rotation.z+=slip*(.096*whip-.108*recover);
  chest.rotation.x+=.078*recover-.051*slip*shock;
  chest.rotation.z+=.064*slip*recover;
}

export function reaction(F,body,chest,hip,head,R,L,motion,cast,time,tip,offset){
  const {dodge=0,hit=0,block=0,aim=0,shock=hit,stagger=hit,watch=0,recoil=0}=motion;
  const slip=Math.abs(dodge),guard=block*(1-hit*.48),sign=motion.hitSide??(F.K?1:-1);
  // Light fighters slip further off the line. The rib cage takes the
  // first impulse, then the pelvis drops as the back foot catches up.
  const yieldToHit=F.heavy?.81:1;
  const sink=.358*guard+.198*recoil+.614*slip+.391*stagger+.077*watch;
  const tremor=watch*.026*sin(time*7.6);
  body.position.y=Math.max(2.279,body.position.y-sink);
  body.position.x+=.552*dodge-sign*(.086*hit+.17*stagger)*yieldToHit+.126*guard;
  body.position.z-=.278*slip+(.298*hit+.289*stagger)*yieldToHit+.231*recoil-.089*guard;
  hip.rotation.y+=.341*dodge-.178*guard+.261*sign*stagger;
  hip.rotation.z+=.081*dodge-.087*sign*stagger;
  chest.rotation.x+=.187*guard-.212*recoil+.171*slip+(.19*stagger-.23*shock-.343*hit)*yieldToHit+.051*watch;
  chest.rotation.y+=.56*dodge-.277*guard+.257*recoil+(.282*hit+.138*shock)*sign+tremor;
  chest.rotation.z-=.349*dodge-.125*guard+(.157*hit+.104*shock)*sign;
  if(F.archer){
    const sight=ease(.176,.441,cast)*ease(.846,.666,cast);
    head.rotation.x*=1-.927*sight;
    head.rotation.y*=1-.822*sight;
  }
  const track=ease(.094,.374,cast)*ease(.881,.689,cast);
  // A drawn bow braces the chin against the hand. Let the torso react
  // to the opposing draw without tipping the pupil past the upper lid.
  const nod=F.archer?watch*(1-.86*track):watch;
  head.rotation.x+=.119*guard-.133*recoil-.383*hit+.116*shock+.163*stagger-.82*(aim??0)*track+.057*nod;
  head.rotation.y+=.145*dodge+(.361*hit-.176*shock)*sign-.074*guard;
  head.rotation.z-=.229*dodge-(.19*hit+.089*stagger)*sign+.133*recoil;
  if(F.heavy||F.weapon==='sword'){
    // Arrest a cut on the opposing guard before its normal follow-through.
    // The strike rebounds into the shoulder while both heels stay planted.
    const brake=ease(.534,.614,cast)*ease(.836,.693,cast);
    const catchWeight=motion.blocked?brake:0;
    const rebound=motion.blocked?ease(.62,.657,cast)*ease(.821,.657,cast):0;
    R.rotation.x-=.271*catchWeight+.419*rebound;
    R.position.z-=.433*rebound;
    R.position.y+=.301*rebound;
    chest.rotation.y-=.239*rebound;
    let contact=0;
    if(brake&&motion.separation>0){
      // Use the real blade tip in wrist coordinates, including the curvature
      // of a saber, and allow for the dome of the mace beyond its center.
      const target=motion.targetHeight??F.stature;
      const height=Math.min(.419,Math.max(-.419,(target/F.stature-1)*1.34))*brake;
      R.rotation.x-=height;
      R.position.y+=.591*height;
      offset.set(0,0,0);
      for(let p=tip;p!==R;p=p.parent)offset.multiply(p.scale).applyQuaternion(p.quaternion).add(p.position);
      const extended=body.position.z+R.position.z+offset.applyQuaternion(R.quaternion).z;
      const facing=target*(motion.blocked?.242:.091);
      const reach=(motion.separation-facing)/F.meters-(F.heavy?1.032:0);
      contact=Math.min(2.422,Math.max(0,extended-reach))*brake;
    }
    R.position.z-=.49*contact;
    body.position.z-=.51*contact;
    chest.rotation.x-=.091*contact;
  }
  // A crossed weapon catches a blow. The short shield-bearing arm bends
  // back over the ribs as the strike is absorbed.
  const defend=guard*(1-Math.max(0,1-Math.abs(cast-.59)*6));
  const brace=(o,x,y,z,rx,ry,rz)=>{
    const p=o.position,r=o.rotation;
    p.x+=(x-p.x)*defend-.313*dodge+.243*sign*(shock-stagger);
    p.y+=(y-p.y)*defend+.251*shock-.236*stagger+.137*recoil;
    p.z+=(z-p.z)*defend-.161*hit-.369*recoil;
    r.x+=(rx-r.x)*defend-.194*hit-.169*recoil;
    r.y+=(ry-r.y)*defend;
    r.z+=(rz-r.z)*defend+.214*sign*hit;
  };
  if(F.archer){
    brace(R,-1.069,1.888,1.136,.04,.021,.731);
    brace(L,.512,2.076,2.189,.316,.276,1.332);
  }else{
    brace(R,-1.411,2.226,1.896,.029,.104,F.heavy?-.99:-.871);
    brace(L,.634,2.019,1.657,-.127,.126,-.178);
  }
  if(F.type===13&&motion.duel)duelArchery(F,time,cast,motion,body,hip,chest,head,R,L);
}

// The two axes feed separate tangent offsets in the iris projection.
// Take both bearings in the final head frame, including neck roll.
export function sightline(motion,point){
  const focus=1-.69*(motion.hit??0);
  const z=point.z-.294;
  motion.gazeX=focus*Math.max(-.36,Math.min(.36,Math.atan2(point.x,z)));
  motion.gazeY=focus*Math.max(-.31,Math.min(.31,Math.atan2(point.y-.4627,z)));
}

// The hips move first. Knees absorb the initial drop, then the torso turns
// about the pelvis and takes one small bounce. The feet retain their own IK
// targets throughout, so the planted foot stays down as the back hits.
export function fallPose(F,u,body,hip,chest,head,R,L,motion){
  const sink=ease(.09,.573,u),down=ease(.378,.862,u),rest=ease(.712,.975,u);
  const yieldArm=ease(.037,.336,u),out=ease(.322,.908,u);
  const bounce=.089*ease(.849,.913,u)*ease(.991,.913,u);
  const side=motion?.hitSide??(F.K?-1:1);
  const clutch=ease(.118,.342,u)*ease(.763,.441,u);
  const lag=ease(.418,.682,u)*ease(.881,.749,u);
  const headBounce=ease(.848,.921,u)*ease(1,.921,u);
  if(motion){
    motion.gazeX=(motion.gazeX??0)*(1-yieldArm);
    motion.gazeY=(motion.gazeY??0)*(1-yieldArm);
  }
  const approach=(o,x,y,z,t)=>o.set(o.x+(x-o.x)*t,o.y+(y-o.y)*t,o.z+(z-o.z)*t,o.order);
  body.position.y+=(2.081-body.position.y)*sink;
  body.position.y+=(.79-body.position.y)*down+bounce;
  body.position.z+=(-.93-body.position.z)*sink;
  body.position.z+=(-2.279-body.position.z)*down;
  body.position.x+=(side*.16-body.position.x)*down-.193*side*clutch;
  body.rotation.x=-.289*sink-1.209*down+bounce*.69;
  approach(chest.rotation,.199*(1-down)+.247*clutch,-side*(.074+.236*clutch),side*(.074*(1-down)+.185*clutch),sink);
  approach(hip.rotation,0,side*(-.063+.188*clutch),0,sink);
  approach(head.rotation,.233+.196*clutch-.334*lag-.163*rest+.103*headBounce,
    side*(.162+.331*rest+.16*lag),-side*(.127+.143*clutch),yieldArm);
  const to=(hand,t,x,y,z,a,b,c)=>{
    approach(hand.position,x,y,z,t);
    approach(hand.rotation,a,b,c,t);
  };
  // The free hand clutches the cuirass and the other retains the weapon.
  // Lay the longbow on its side as the arm relaxes beyond the hip.
  if(F.archer){
    to(R,yieldArm,-.139,1.907,1.043,-.08,.547,-.983);
    to(R,ease(.456,.953,u),-2.368,.439,-.198+.134*headBounce,.438,-.73,.306);
    to(L,yieldArm,2.29,1.323,.956,.139,-1.248,1.178);
    to(L,out,3.076,.925,-.273,-.071,-1.569,.011);
  }else if(F.heavy){
    to(R,yieldArm,-.634,1.271,1.176,-.167,0,.988);
    to(R,out,-.857,1.293,.326,.041,0,1.318);
  }else{
    const pole=F.weapon==='spear'||F.id==='K21';
    to(R,yieldArm,-1.946,1.283,.943,.159,.087,pole?.25:.841);
    to(R,out,-2.794,.873,-.228,-.039,.013,pole?.262:1.236);
    to(L,yieldArm,.463,1.765,1.027,.045,.316,-.191);
    to(L,out,2.553,.761,-.214,-.03,.072,-.351);
  }
}

// A sharp exhale before looking up. The hand returns to the heart while the
// bow descends. Return to guard just as the camera leaves the close-up.
export function recover(F,u,body,hip,chest,head,R,L,motion){
  const blend=ease(.054,.298,u)*ease(1,.867,u);
  // One long breath after exertion. The chest drops first, then
  // the head turns back toward the line where the opponent fell.
  const sigh=F.type===13?ease(.532,.688,u)*ease(.876,.711,u):0;
  const breath=ease(.297,.625,u)*ease(.943,.686,u)-.188*sigh;
  const chin=ease(.349,.638,u)*ease(.97,.793,u);
  const nod=ease(.139,.327,u)*ease(.523,.375,u);
  const salute=ease(.264,.516,u)*ease(.898,.711,u);
  const direction=F.K?1:-1;
  const {heavy,archer,solar}=F;
  const humble=F.id==='P13'||F.id==='K18'||F.elder;
  if(motion){
    motion.gazeX=(motion.gazeX??0)*(1-blend);
    motion.gazeY=(motion.gazeY??0)*(1-blend)+blend*(.103*chin-.152*nod);
    motion.exhale=Math.max(motion.exhale??0,nod,.812*sigh);
  }
  const set=(p,x,y,z)=>p.set(p.x+blend*(x-p.x),p.y+blend*(y-p.y),p.z+blend*(z-p.z),p.order);
  set(body.position,direction*(.071-.174*salute),3.416+.109*breath+.142*chin-.178*nod,.093-.12*salute);
  set(chest.rotation,.091-.248*breath+.161*nod,direction*(.241+.141*breath),.034*direction);
  set(hip.rotation,.01,direction*(.213-.084*salute),.016);
  set(head.rotation,.166-(humble?.216:.517)*chin+.184*nod-.058*sigh,direction*(.083+.179*breath+.097*sigh),direction*(.111-.161*chin+.049*sigh));
  if(solar){
    // Karna turns to the sun, fist above his brow and bow held wide.
    set(R.position,-.727-.826*salute,1.318+3.11*salute-.199*sigh,1.236-.817*salute+.121*sigh);
    set(R.rotation,-.127-.328*salute,.728-.41*salute,-.716+.967*salute);
    set(L.position,1.998+.516*salute,1.329+.755*salute,1.384-.761*salute);
    set(L.rotation,.09,-.621,-.289-.27*salute);
  }else if(archer||F.type===16){
    // A quiet hand-to-heart salute. The bow arm yields before the nod.
    set(R.position,-.374+.467*salute,1.421+.516*salute-.075*sigh,1.179-.175*salute+.061*sigh);
    set(R.rotation,-.059,.782,-.769-.317*breath);
    set(L.position,2.163+.302*chin,.964+.226*breath-.183*nod,1.043);
    set(L.rotation,.129,-.847,-.614-.143*chin);
  }else if(heavy){
    set(R.position,-1.329+.465*salute,1.142+2.328*salute,1.204-.423*salute);
    set(R.rotation,-.111-.36*salute,.169,.773-.566*salute);
  }else{
    const pole=F.weapon==='spear'||F.id==='K21';
    set(R.position,-1.943+.443*salute,1.17+.357*breath+(pole?.647:2.219)*salute,1.061);
    set(R.rotation,.103,-.137,(pole?.049:.633)-.264*chin);
    set(L.position,1.466-.743*salute,1.029+.693*salute,1.183);
    set(L.rotation,.146,.492,-.221);
  }
  return blend;
}
