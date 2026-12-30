import { X,Y,Z,O,sides,pi,group,joint,mul } from './machines-forge.mjs';

function foot(f,ankle,s,small,z) {
  const {k,p,hi,mid,loft,block,hub,escutcheon,cyl}=f;
  const t=group(ankle,O,[0,(small?.43:.119)*s+(z===-1?pi:0),0]);
  t.scale.setScalar(small?.59:1);
  if(!mid) block(t,[0,-.202,.019],[.62,.056,.74],p.black);
  loft(t,[[-.428,-.078,.4,.22],[-.205,-.05,.589,.34],[.183,-.08,.54,.28],[.384,-.115,.372,.181]],p.iron);
  for(const side of sides) {
    const toe=group(t,[.223*side,0,.097],[0,.18*side,0]);
    loft(toe,[[-.171,-.051,.187,.3],[.079,-.04,.204,.331],[.323,-.1,.238,.207],[.402,-.139,.217,.131]],
      small?p.bronze:k?p.steel:p.armor);
    if(mid) {
      block(toe,[0,-.188,.145],[.239,.084,.513],p.black,.126);
      hub(toe,[.112*side,-.018,.044],mul(X,side),.063,.052,p.trim);
      if(hi) for(let i=0;i<3;i++) block(toe,[0,-.18,.387-i*.111],[.253,.049,.047],p.steel,.12);
    }
  }
  loft(t,[[-.17,.04,.396,.21],[.119,.065,.441,.285],[.412,-.037,.273,.249],[.516,-.124,.263,.163]],
    small?p.trim:k?p.dark:p.accent,.112);
  if(mid) {
    block(t,[0,-.107,.514],[.228,.127,.047],p.bronze,.13);
    escutcheon(t,[0,.086,.33],[[-.156,.139],[-.089,-.127],[.091,-.127],[.165,.139]],.04,small?p.trim:k?p.armor:p.accent,[-.866,0,0]);
    if(hi) {
      for(const side of sides) {
        cyl(t,[.061*side,.088,.366],Y,.017,.017,p.trim,6);
        cyl(t,[.069*side,-.107,.543],Z,.018,.024,p.bright,6);
        const heel=group(t,[side*.216,-.031,-.311],[0,side*.313,0]);
        loft(heel,[[-.214,-.114,.137,.108],[-.134,-.046,.174,.228],[.056,-.023,.136,.243]],
          small?p.trim:k?p.steel:p.armor,.123);
        block(heel,[0,-.167,-.038],[.184,.057,.354],p.black,.109);
        hub(heel,[side*.084,-.073,-.084],mul(X,side),.061,.042,p.bronze);
        const rib=group(t,[side*.218,.038,.289],[0,side*.18,0]);
        block(rib,[0,0,0],[.113,.056,.259],k?p.dark:p.bronze,.22,[.32,0,0]);
        for(let i=0;i<3;i++) block(rib,[0,.039-i*.019,-.022+i*.064],[.137,.023,.027],p.steel,.121,[.32,0,0]);
        if(k) loft(rib,[[-.059,.058,.087,.094],[.091,.016,.097,.118],[.236,-.13,.041,.071]],p.armor);
      }
      for(let i=-1;i<=1;i++) block(t,[0,.016-.048*i,.411+.043*i],[.142,.027,.025],p.bronze,.11,[.78,0,0]);
    }
  }
}

// Solve the sagittal plane from the ankle target on every frame. A planted foot
// stays flat even while the two joints change angle to absorb chassis travel.
export function legs(f,small=false) {
  const {root,k,p,hi,mid,loft,hub,ram,beam,block,escutcheon,cable,tick,shaft,plate}=f;
  for(const s of sides) for(const z of small?sides:[1]) {
    const hipX=s*(small?.658:.448),hipY=small?1.041:1.849,hipZ=small?z*.524:-.047;
    const u=small?.553:.91,v=small?.652:.972;
    const dx=s*(small?.492:k?.499:.462),ddx=s*(small?.163:k?.316:.243);
    const thigh=joint(root,[hipX,hipY,hipZ]),knee=joint(thigh,[dx,-u,0]),ankle=joint(knee,[ddx,-v,0]);
    const scale=small?.671:1,arm=small?.213:.33,axis=mul(X,s),face=z>0?0:pi;
    hub(thigh,[s*.095,0,0],axis,arm,arm*1.44,p.bronze);
    beam(thigh,O,[dx,-u,0],arm*1.1,arm*1.17,p.dark);
    if(mid) ram(thigh,[s*.224,-.057,-.112*z],[dx,-u,.044*z],arm*.283);
    // Wide overlapping lamellae over the upper hydraulic link.
    const outer=group(thigh,[dx*.61,-u*.537,.109*z],[0,face,0]);
    const shield=group(outer,O,[0,0,Math.atan2(dx*z,u)*.68]);
    shield.scale.setScalar(scale);
    loft(shield,[[-.302,0,.453,.724],[-.142,0,.674,.974],[.11,.076,.711,1.031],[.249,.12,.437,.825]],
      p.iron,.217);
    const apron=escutcheon(shield,[0,.042,.259],[[-.305,.511],[-.405,.085],[-.312,-.478],[-.116,-.357],
      [.096,-.361],[.329,-.508],[.404,.1],[.292,.51]],.122,p.armor,[.135,0,0],small?p.steel:p.trim);
    if(mid) {
      const q=s*z;
      plate(apron,[q*.181,.115,.102],[[-.048,.274],[-.047,-.153],[.037,-.273],[.06,.272]],.025,small?p.trim:p.accent);
      const side=escutcheon(shield,[.334*q,.046,-.038],[[-.264,.399],[-.196,-.437],[.095,-.552],
        [.264,-.297],[.23,.346],[.148,.467]],.099,small?p.armor:p.accent,[0,pi*.5*q,0]);
      if(hi) {
        plate(side,[0,.021,.079],[[-.149,.264],[0,-.293],[.153,.26],[.071,.169],[0,-.123],[-.073,.16]],.017,p.trim);
        for(let i=-1;i<=1;i++) block(apron,[-q*.174,.234+.061*i,.104],[.164,.024,.024],p.bronze,.119);
      }
    }
    if(mid) {
      const armor=group(apron,[0,0,.107]);
      const q=s*z;
      if(!small){
        // The assault walker has suspended overlapping thigh lames. The
        // missile carrier uses a fluted ceramic plate with a blue outer leaf.
        if(k) {
          for(let i=0;i<2;i++) {
            const cap=escutcheon(armor,[0,.303-.323*i,.022-.019*i],
              [[-.349,.197],[-.377,-.057],[-.123,-.159],[.036,-.208],[.164,-.157],[.372,-.107],[.337,.201]],
              .079,i?p.armor:p.accent,[-.102,0,0],p.bronze);
            if(hi) {
              plate(cap,[0,-.016,.063],[[-.227,.027],[-.035,-.059],[.233,.028],[.03,-.101]],.014,p.trim);
              for(const side of sides) {
                block(cap,[side*.243,.046,.083],[.054,.167,.027],p.bronze,.082);
                for(const h of [-.031,.091]) shaft(cap,[side*.243,h,.086],[side*.243,h,.111],.014,p.glint,6);
              }
            }
          }
        } else {
          plate(armor,[0,-.077,.018],[[-.349,.039],[-.294,-.261],[-.103,-.171],
            [.061,-.182],[.293,-.289],[.342,.039],[.171,-.053],[-.136,-.039]],.03,p.bronze);
          plate(armor,[0,-.105,.047],[[-.32,.02],[-.264,-.195],[-.101,-.119],
            [.064,-.123],[.256,-.206],[.308,.022],[.14,-.066],[-.144,-.051]],.032,p.armor);
          const crown=escutcheon(armor,[0,.391,.019],[[-.312,.119],[-.333,-.042],
            [-.095,-.093],[.098,-.078],[.323,-.041],[.284,.124]],.054,p.armor);
          if(hi) f.lotus(crown,[0,.006,.045],.118);
        }
        if(hi) {
          const edge=group(outer,[.279*q,.079,.108],[.046,.249*q,.119]);
          f.cable(edge,[[0,.377,0],[.091*q,.237,-.006],[.083*q,-.046,-.131],[.052*q,-.329,-.095]],.029,p.black,13);
          for(let i=0;i<3;i++){
            const side=group(shield,[q*(.321+.03*i),.378-.227*i,-.004],[0,q*pi/2,.027]);
            const lame=escutcheon(side,O,[[-.216,.123],[-.272,-.128],[-.037,-.169],[.185,-.103],[.207,.124]],
              .083,k?p.armor:p.accent,[.145,0,0],k?p.bronze:p.trim);
            for(const x of [-.16,.149]) f.cyl(lame,[x,.072,.081],Z,.021,.026,p.glint,7);
          }
        }
      }
    }
    hub(knee,O,axis,arm*.652,arm*1.54,k?p.bronze:p.steel);
    if(mid) {
      const cap=group(knee,[0,-.012,.197*z],[0,face,0]);
      cap.scale.setScalar(scale);
      const patella=escutcheon(cap,[0,.018,0],[[-.204,.127],[-.217,-.103],[-.091,-.201],
        [.091,-.201],[.211,-.096],[.201,.141],[.113,.167],[-.128,.177]],.076,k?p.armor:p.steel,[-.183,0,0],p.bronze);
      if(hi) {
        const housing=group(knee,O,[0,face,0]);
        for(const side of sides) {
          const q=side;
          f.ring(housing,[q*.181*scale,0,0],X,arm*.663,.015*scale,p.bronze,22);
          f.ring(housing,[q*.134*scale,0,0],X,arm*.664,.023*scale,p.steel,24);
          for(const y of [-.081,.102]) f.cyl(patella,[side*.142,y,.073],Z,.022,.027,p.bright,6);
        }
        block(patella,[0,0,.062],[.192,.217,.038],p.iron,.109);
        for(let i=-1;i<=1;i++) block(patella,[0,.055*i,.089],[.157,.019,.022],k?p.bronze:p.steel,.047);
      }
    }
    beam(knee,[0,0,0],[ddx,-v,0],arm*.742,arm*.926,p.dark);
    ram(knee,[0,-.026,.128*z],[ddx,-v,.128*z],arm*.226);
    if(mid) {
      ram(knee,[.144*s,-.075,-.028*z],[ddx+.107*s,-v+.039,-.029*z],arm*.213);
      if(hi) cable(knee,[[0,-.114,-.066*z],[.123*s,-.173,-.195*z],
        [ddx+.049*s,-v*.761,-.241*z],[ddx,-v,-.063*z]],arm*.103,p.black,11);
      const shin=group(knee,[ddx*.537,-v*.634,.152*z],[0,face,0]);
      shin.scale.setScalar(scale);
      loft(shin,[[-.186,0,.321,.403],[-.071,0,.436,.531],[.044,.052,.458,.498],[.121,.125,.263,.44]],
        small?p.dark:k?p.armor:p.accent);
      block(shin,[0,.29,.086],[.247,.067,.075],p.trim,.103);
      if(hi) {
        const guard=escutcheon(shin,[0,.095,.128],[[-.157,.144],[-.121,-.162],[.119,-.161],[.152,.149]],
          .062,small?p.steel:k?p.armor:p.accent,[.087,0,0],p.bronze);
        for(let i=-1;i<=1;i++) block(guard,[0,.042*i,.049],[.13,.018,.044],p.steel,.081);
        for(const side of sides) {
          const brace=group(shin,[side*.196,.033,-.074],[0,pi/2*side,0]);
          escutcheon(brace,O,[[-.128,.218],[-.174,-.028],[-.043,-.246],[.185,-.127],[.168,.152]],
            .061,p.armor,[0,0,.247*side]);
          hub(brace,[0,.092,.036],Z,.057,.047,p.bronze);
        }
        for(let i=0;i<3;i++) {
          f.cyl(knee,[ddx*.33,-v*(.314+.062*i),.128*z],Y,arm*.246,.021*scale,p.steel,12);
        }
      }
    }
    foot(f,ankle,s,small,z);
    if(hi&&!small) {
      // Split rear guard over the exposed ram. Its vanes remain on the
      // lower support as the knee folds and the heel comes up beneath it.
      const guard=group(knee,[ddx*.469,-v*.505,-.141],[0,pi,Math.atan2(ddx,v)*-.9]);
      block(guard,O,[.246,.463,.079],p.iron,.163);
      for(let j=0;j<5;j++){
        const h=.152-j*.076;
        block(guard,[0,h,.044],[.24,.051,.037],j===2?p.bronze:p.steel,.147,[.259,0,0]);
        block(guard,[0,h+.019,.062],[.231,.011,.016],p.bright,0);
      }
      for(const side of sides)block(guard,[side*.122,0,.029],[.023,.447,.051],p.bronze,0);
    }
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
