import {sin} from './armor-forge.mjs';

export function ease(a,b,x){
  const f=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return f*f*(3-2*f);
}

// Rotations are XYZ in hand space. In the upright guard the blade points
// up the Y axis. At impact the roll carries the edge across the target.
// Rows describe the raised guard, delivery and follow-through of a cut.
const guards={
  P14:[[-.73,4.157,.37,-1.22,.159,.36],[-.21,1.636,2.535,1.582,-.1,-.058],[.31,1.119,2.37,1.953,.22,-.29]],
  K14:[[-1.623,2.49,.195,.561,.023,1.092],[-.337,1.792,2.614,1.616,.213,-.086],[.568,1.563,1.91,1.721,.126,-1.291]],
  P19:[[-1.632,3.59,.067,-.931,.261,1.112],[-.169,1.517,2.721,1.599,.062,-.043],[.394,1.196,2.17,1.944,.039,-.553]],
  K19:[[-1.48,1.26,.049,1.813,.043,1.528],[-.304,1.937,2.542,1.408,-.11,-.09],[.442,2.437,1.827,1.171,.05,-1.054]],
  P20:[[-2.582,2.485,-.191,1.145,-.4,1.303],[-.637,1.634,2.597,1.536,.04,-.288],[1.077,1.173,1.841,1.772,.235,-1.369]],
  P21:[[-1.376,1.133,-.155,1.341,-.271,.393],[-.351,1.889,2.934,1.444,-.03,-.127],[-.126,1.654,2.496,1.589,-.04,.227]],
  P23:[[-1.096,4.437,-.26,-1.171,-.288,.334],[-.516,2.022,2.812,1.723,.077,-.14],[.286,1.414,2.417,2.078,.63,-.445]],
  K22:[[-2.513,3.53,-.219,-.678,-.103,1.442],[-.473,2.156,2.649,1.603,.248,-.216],[.919,1.689,2.126,1.992,.31,-1.423]],
  K24:[[-1.944,.368,.26,2.422,-.137,.712],[-.516,1.693,2.593,1.327,.034,-.165],[.689,3.072,1.731,.454,-.549,-.71]],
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
      [.39,-.342,high?3.401:2.959,-.314,top,-.766,.214,-.09,.04],
      [.486,-.301,high?3.587:3.014,-.21,top,-.682,.129,-.081,-.103],
      [.566,-.042,3.18,.235,.19,.039,-.028,-.098,-.087],
      [.62,.226,3.052,.683*force,.255,.546,-.146,-.064,-.149],
      [.679,.297,2.936,.761*force,.349,sweep?.969:.736,-.121,.042,-.223],
      [.803,.086,3.101,.423,.209,.467,-.093,.103,-.112],
      [.965,0,3.461,.021,.123,.112,-.041,.016,-.077],
    ],
    right:[
      [.051,-1.08,1.318,1.521,.426,-.141,.374],
      [.167,-1.492,1.372,1.858,.233,.083,-.154],
      [.329,load[0]-.151,load[1]-.097,load[2]+.319,load[3]+.24,load[4],load[5]-.11],
      [.462,...load],
      [.547,load[0]*.78,load[1]*.734+.68,1.372,load[3]+(hit[3]-load[3])*.318,load[4],load[5]*.714],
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
      [.784,1.642,1.364,-.419,.539,.356,-.467],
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
      [.417,-.327,3.246,-.413,-.162,-.996,.128,-.182,.021],
      [.516,-.251,3.496,-.172,-.156,-.813,.183,-.137,-.033],
      [.62,.176,3.143,.567,.214,.475,-.139,-.029,-.128],
      [.727,.191,2.936,.742,.358,.641,-.064,.074,-.121],
      [.962,0,3.55,.046,.08,.051,.01,.026,-.061],
    ],
    right:[
      [.02,-1.861,1.443,.996,.092,.166,.144],
      [.205,-1.944,2.134,.613,.692,.326,.328],
      [.397,-1.46,2.986,-.622,1.409,-.01,.071],
      [.514,-1.09,3.204+level,-1.566,1.362,-.104,-.106],
      [.563,-.779,3.63+level,.817,1.394,.012,-.136],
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
    [.534,-.105,3.613,-.108,-.227,-.594,.13,-.251,.092],
    [.62,.213,3.16,.461,.247,.419,-.148,-.047,-.14],
    [.719,.31,3.027,.543,.323,.497,-.157,.099,-.093],
    [.931,0,3.468,.036,.107,.243,-.024,.097,.048],
  ],
  right:[
    [.046,-1.781,1.115,1.19,.267,.217,.387],
    [.253,-.654,1.814,1.814,-.137,.527,.194],
    [.386,-1.538,2.861,.629,-.467,.156,.341],
    [.53,-1.165,4.269,.179,-.761,.083,.41],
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

export function reaction(F,body,chest,hip,head,R,L,motion,cast,time,tip,offset){
  const {dodge=0,hit=0,block=0,aim=0}=motion;
  const slip=Math.abs(dodge),guard=block*(1-hit*.48),sign=F.K?1:-1;
  const sink=.41*guard+.624*slip+.313*hit;
  const shake=hit*sin(41*time);
  body.position.y=Math.max(2.279,body.position.y-sink);
  body.position.x+=.458*dodge-.24*sign*hit;
  body.position.z-=.323*slip+.491*hit;
  hip.rotation.y+=.376*dodge-.251*guard+.314*sign*hit;
  chest.rotation.x+=.21*guard+.151*slip-.416*hit;
  chest.rotation.y+=.553*dodge-.267*guard+.371*sign*hit;
  chest.rotation.z-=.31*dodge-.159*guard+.19*sign*hit;
  if(F.archer){
    const sight=ease(.176,.441,cast)*ease(.846,.666,cast);
    head.rotation.x*=1-.927*sight;
    head.rotation.y*=1-.822*sight;
  }
  head.rotation.x+=.19*guard-.29*hit+.051*shake-.82*(aim??0);
  head.rotation.y+=.145*dodge+.217*sign*hit;
  head.rotation.z-=.229*dodge-.19*sign*hit;
  if(F.heavy||F.weapon==='sword'){
    // Arrest a cut on the opposing guard before its normal follow-through.
    // The strike rebounds into the shoulder while both heels stay planted.
    const brake=ease(.534,.614,cast)*ease(.836,.693,cast);
    const catchWeight=motion.blocked?brake:0;
    R.rotation.x-=.271*catchWeight;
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
    p.x+=(x-p.x)*defend-.313*dodge;
    p.y+=(y-p.y)*defend+.094*shake;
    p.z+=(z-p.z)*defend-.161*hit;
    r.x+=(rx-r.x)*defend-.194*hit;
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
}

// The hips move first. Knees absorb the initial drop, then the torso turns
// about the pelvis and takes one small bounce. The feet retain their own IK
// targets throughout, so the planted foot stays down as the back hits.
export function fallPose(F,u,body,hip,chest,head,R,L){
  const sink=ease(.09,.573,u),down=ease(.378,.862,u),rest=ease(.712,.975,u);
  const yieldArm=ease(.037,.336,u),out=ease(.322,.908,u);
  const bounce=.089*ease(.849,.913,u)*ease(.991,.913,u);
  const side=F.K?-1:1;
  const approach=(o,x,y,z,t)=>o.set(o.x+(x-o.x)*t,o.y+(y-o.y)*t,o.z+(z-o.z)*t,o.order);
  body.position.y+=(2.081-body.position.y)*sink;
  body.position.y+=(.79-body.position.y)*down+bounce;
  body.position.z+=(-.93-body.position.z)*sink;
  body.position.z+=(-2.279-body.position.z)*down;
  body.position.x+=(side*.16-body.position.x)*down;
  body.rotation.x=-.289*sink-1.209*down+bounce*.69;
  approach(chest.rotation,.199*(1-down),-.074*side,.074*side*(1-down),sink);
  approach(hip.rotation,0,-.063*side,0,sink);
  approach(head.rotation,.281-.211*rest,side*(.162+.331*rest),-.127*side,yieldArm);
  const to=(hand,t,x,y,z,a,b,c)=>{
    approach(hand.position,x,y,z,t);
    approach(hand.rotation,a,b,c,t);
  };
  // The free hand clutches the cuirass and the other retains the weapon.
  // Lay the longbow on its side as the arm relaxes beyond the hip.
  if(F.archer){
    to(R,yieldArm,-.139,1.907,1.043,-.08,.547,-.983);
    to(R,out,-2.368,.439,-.198,.438,-.73,.306);
    to(L,yieldArm,2.29,1.323,.956,.165,-.794,-.338);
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
export function recover(F,u,body,hip,chest,head,R,L){
  const blend=ease(.079,.344,u)*ease(1,.902,u);
  const breath=ease(.297,.625,u)*ease(.943,.686,u);
  const chin=ease(.349,.638,u)*ease(.97,.793,u);
  const direction=F.K?1:-1;
  const heavy=F.heavy,archer=F.archer;
  const set=(p,x,y,z)=>p.set(p.x+blend*(x-p.x),p.y+blend*(y-p.y),p.z+blend*(z-p.z),p.order);
  set(body.position,.071*direction,3.368+.208*breath+.162*chin,.093);
  set(chest.rotation,.144-.291*breath,direction*(.241+.103*breath),.034*direction);
  set(hip.rotation,.01,direction*.213,.016);
  set(head.rotation,.247-.577*chin,direction*(.083+.179*breath),direction*(.134-.161*chin));
  if(archer||F.type===16){
    set(R.position,-.272-.124*breath,1.536+.362*chin,1.221-.21*breath);
    set(R.rotation,-.059,.782,-.769-.317*breath);
    set(L.position,2.163+.122*chin,.952+.462*breath,1.043);
    set(L.rotation,.129,-.847,-.419-.134*chin);
  }else if(heavy){
    set(R.position,-1.329-.12*breath,.967+.699*chin,1.204);
    set(R.rotation,-.111,.169,.773-.489*breath);
  }else{
    const pole=F.weapon==='spear';
    set(R.position,-1.943,1.17+.357*breath+.647*chin,1.061);
    set(R.rotation,.103,-.137,(pole?.049:.633)-.264*chin);
    set(L.position,1.466,1.029+.236*breath,1.183);
    set(L.rotation,.146,.492,-.221);
  }
  return blend;
}
