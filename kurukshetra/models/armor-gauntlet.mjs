import {group,pi,tau,sin,cos,vec} from './armor-forge.mjs';

const bump=(x,w)=>Math.exp(-(x*x)/(w*w));
const square=x=>x*(1+.246*(1-x*x));

// Archers wear thin splints. Cut back each corner along a straight
// bevel and turn the lip into the hide in the same strip as the face.
function splint(parent,at,from,to,width,F,{metal=F.armor,pin,rise,knuckle,sweep=0,broad}){
  const paint=[];
  const along=[0,.021,.05,.077,.276,.542,.718,.923,.95,.979,1];
  const across=[-1,-.948,-.879,-.813,-.581,0,.581,.813,.879,.948,1];
  const face=(t,v,lift)=>{
    const w=Math.abs(v),cut=Math.max(0,w-.688);
    const heel=.058*w+.342*cut;
    const point=(knuckle?.139:F.solar?.118:.083)*w+.281*cut;
    const end=heel+(1-heel-point)*t+sweep*v;
    const flare=broad?1:.919+(knuckle?.11:.037)*bump(t-.28,.21)-.232*t+.091*t**6;
    return at(from+(to-from)*end,width*v*flare,lift);
  };
  const rows=along.map(t=>across.map(v=>{
    const d=Math.min(t,1-t,(1-Math.abs(v))*.41);
    const rim=bump(d-.05,.016),groove=bump(d-.077,.011);
    const edge=Math.min(1,d/.05),facet=Math.max(0,1-1.44*Math.abs(v));
    const ridge=(F.solar?.41:.299)*facet+.13*v*v;
    const crown=knuckle?.23*bump(t-.318,.226):0;
    const height=rise*(edge*(.839+ridge+crown+.139*rim-.046*groove)-.182);
    const light=.108+.614*edge+.18*facet-.521*groove+.694*rim;
    paint.push(light,light*(1-.471*rim),light*(1-.789*rim));
    return face(.041+.914*t,v*(broad?.931:.879),height);
  }));
  const plate=F.strip(parent,metal,rows);
  plate.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(paint,3));
  plate.userData.band=across.length;
  plate.userData.rims=[26,106,240,48,151,124,153,49,240,107,26];
  if(pin)F.stud(parent,F.gold,face(.301,.482,rise),.005);
}

// Flare the shoulder over the joint, then pinch in before the next
// hinge. The swept lip casts its own shadow on the recessed iron return.
function lame(parent,at,from,to,width,F,options){
  if(F.type===13)return splint(parent,at,from,to,width,F,options);
  const {metal=F.armor,pin,rise,knuckle,sweep=0,broad}=options;
  const face=(t,v,lift)=>{
    const tip=knuckle?.109:.078;
    const end=t+(.041*(1-t)-tip*t)*v*v+.086*(1-2*t)*v**6+sweep*v;
    const flare=broad?1:knuckle?.921+.129*bump(t-.35,.342)-.085*t:.972-.084*t+.051*sin(pi*t);
    return at(from+(to-from)*end,width*v*flare,lift);
  };
  const trim=[0,.092,.312,.681,.914,1],along=[0,.049,.12,.317,.631,.872,.951,1];
  const across=broad?F.range(17,(_,v)=>2*v-1):[-1,-.911,-.741,-.448,-.166,0,.166,.448,.741,.911,1];
  const lining=F.strip(parent,F.iron,trim.map(t=>[-1,-.83,-.45,0,.45,.83,1].map(v=>{
    const edge=Math.min(t,1-t,.52*(1-Math.abs(v)));
    return face(t,v,rise*.614-.011*Math.max(0,1-10*edge));
  })));
  lining.userData.band=7;
  lining.userData.rims=[26,76,97,99,66,23];
  const paint=[];
  const rows=along.map(t=>across.map(v=>{
    const d=Math.min(t,1-t,(1-Math.abs(v))*.57);
    const groove=bump(d-.121,.037);
    const crown=bump(t-.326,.353)*(1-v**4);
    const edge=bump(d-.05,.028);
    const keel=(1-Math.abs(v))*(1+.57*bump(v,.176));
    // A knuckle bears on two rounded shoulders. Roll the rim down to the
    // iron return while keeping the bone between joints comparatively flat.
    const shoulder=knuckle?.26*bump(Math.abs(v)-.46,.222)*crown:0;
    const height=rise*(.92+.262*keel+(knuckle?.71:.232)*crown+shoulder+.163*edge-.086*groove)
      -.008*Math.max(0,1-19*d);
    // Rubbed borders catch warm light beside the cut through the glaze.
    const shade=.889-.408*groove-.641*Math.max(0,1-21*d)+.411*edge+.112*shoulder;
    paint.push(shade,shade*(1-.313*edge),shade*(1-.563*edge));
    return face(.094+.813*t,v*.853,height);
  }));
  const plate=F.strip(parent,metal,rows);
  plate.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(paint,3));
  plate.userData.band=across.length;
  plate.userData.rims=[44,239,65,140,133,58,237,42];
  if(pin)F.orb(parent,F.hero?F.gold:F.brass,face(.326,.29,rise*(knuckle?2.036:1.353)),.007,.007,.007,6);
}

// A single arched shell from the heel to the knuckle row. In section the
// back is convex and the thenar and little-finger pads flank a central cup.
export function palmShell(parent,open,draw,bare,F,bore=0){
  const h=open?group(parent,undefined,[0,0,-pi/2]):parent;
  const middle=draw?-.062:open?0:-.006;
  const fit=F.type===13?(draw?.911:.82):1;
  const bow=F.type===13&&bore>0;
  const crease=(t,u)=>t-.417+.144*u+.083*u*u;
  const point=(t,a,lift=0)=>{
    const u=sin(a),v=cos(a);
    const end=2*t-1,edge=u**4;
    const taper=1-.389*Math.abs(end)**9;
    const pad=bump(u-.582,.377)+.71*bump(u+.639,.389);
    const width=((draw?.259:.239)-.028*end*end+.009*t)*taper*fit;
    const depth=((open?.105:.12)+.03*bump(t-.415,.21)-.039*t**5)*taper*fit;
    const back=open?.018:.036+(draw?.113:.129*fit*fit)*t;
    const tendon=.009*bump(t-.676,.266)*cos(11.89*u+.9*t);
    const line=crease(t,u);
    const folds=.012*bump(line-.065,.045)-.009*bump(line,.042)+.007*bump(line+.081,.046);
    const pinch=t-.813+.073*u+.044*sin(5*u);
    const gather=.007*bump(pinch-.047,.029)-.009*bump(pinch,.036);
    // Hollow the shooting palm between the base of the thumb and the
    // little finger. Leave the inside web clear of the arrow's path.
    const cup=draw?.043*pad-.028*bump(u+.087,.332)+.013*sin(6*t)*u:.027*pad;
    const arch=v<0?cup+folds+gather:.006+tendon+(lift===0?gather:0);
    // The roots of curled fingers emerge from the distal palm. Recess
    // their leather bed to keep it below the moving proximal scales.
    const bed=(bore||draw)&&!bare&&v>0&&lift===0?
      (bow?.047*bump(t-.671,.264):.031*bump(t-.848,.192)):0;
    const x=back+(depth+arch+lift-bed)*square(v);
    // Reach forward only on the outer web. The nock slides past the palm
    // on its inside, leaving the two string fingers free to peel apart.
    const web=draw?.047*bump(u-.027,.448)*Math.max(0,v)*t**1.89:0;
    const valley=draw?.029*bump(u-.293,.269)*t**4:0;
    const z=((open?-.216:-.268)+(open?.403:draw?.251:.344)*t-.042*edge*t+.013*u*t+web-valley)*fit;
    const contact=bore-.004;
    const inner=bore&&Math.abs(z)<contact?Math.sqrt(contact*contact-z*z):x;
    // The base of the short finger seats in the hypothenar pad.
    const heel=draw?(.044+.25*(1-fit))*bump(u+.988,.268)*bump(t-.726,.233):0;
    return [Math.max(x,inner),middle+(width+lift)*square(u)-heel,z];
  };
  const rows=F.range(bare?21:19,(_,t)=>F.range(36,j=>point(t,j*tau/36)));
  const skin=F.strip(h,bare?F.skinDetail:F.leather,rows,true,true);
  skin.name='Palm';
  if(bare)return;
  const shade=skin.geometry.attributes.color;
  for(const [i,row] of rows.entries()){
    const t=Math.min(1,i/(rows.length-3));
    for(let j=0;j<row.length;j++){
      const u=sin(tau*j/row.length);
      const pinch=t-.813+.073*u+.044*sin(5*u);
      const line=crease(t,u);
      const grain=Math.max(0,-cos(tau*j/row.length))*(.387*bump(line-.064,.05)-.431*bump(line,.041));
      const wear=.784-.344*bump(pinch,.044)+.217*bump(pinch-.063,.031)-.415*t**6+grain;
      shade.setXYZ(i*row.length+j,wear,wear*.913,wear*.886);
    }
  }
  const metal=open?F.iron:F.armor;
  lame(h,point,.003,.482,1.127,F,{metal,rise:.024,broad:true});
  // The long splints on the bow hand already cover the knuckle row.
  // Elsewhere each metacarpal slides under its own wrist plate.
  const knuckles=bow?[]:draw?[-.97,-.536,-.151,.458]:[-.769,-.255,.178,.658];
  for(const [i,angle] of knuckles.entries()){
    const width=(knuckles[i+1]??1.266)-(knuckles[i-1]??-1.507);
    const cap=(t,a,lift)=>{
      const pitch=angle+a+.083*(i-1.5)*(t-.71);
      const p=point(t,pitch,lift+.008*bump(t-.71,.166));
      // Turn the ends over the roots except on the drawing hand,
      // where the moving finger scales must clear the nock.
      p[2]+=draw?-.014*bump(t-.848,.157):.028*bump(t-.919,.169);
      return p;
    };
    lame(h,cap,.322,draw?[.851,.915,.913,.907][i]:[.891,.928,.931,.899][i],width*(draw?.269:.295),F,
      {metal,knuckle:true,rise:.013,sweep:(i-1.5)*.031});
  }
  for(const side of [-1,1]){
    const seam=F.range(12,(_,u)=>point(.15+.163*u,side*(.739-.547*u),.027+.009*u-.012*u**8));
    F.thread(h,F.gold,seam,.005,11);
    F.orb(h,F.gold,point(.152,side*.747,.027),.012,.012,.012,8);
  }
  if(open)F.seal(group(parent,[0,.104,.012],[-pi/2,0,0]),[0,0,0],.103);
}

// The tip, knuckle and middle of each bone have different sections. The
// convex knuckle nests under the preceding scale through the full curl.
export function phalanx(node,r,length,k,roll,F,draw=false){
  const h=roll?group(node,undefined,[0,0,roll]):node;
  const tip=k===2;
  const fitted=F.type===13;
  // Fold the hide on each side of the hinge. The forward ridges nest
  // beneath the next bone as it closes, with the string seat left smooth.
  const pleat=(u,a)=>{
    if(u>=0)return tip?0:cos(39*u)*bump(u-.812,.19);
    const line=Math.sqrt(1-u*u)*cos(a+.138)-.151;
    return u**6*(.92*bump(line+.161,.106)-1.29*bump(line,.088)+.82*bump(line-.169,.097));
  };
  const point=(u,a,lift=0)=>{
    const v=cos(a),s=sin(a);
    const hide=lift===0;
    const wrinkle=hide?pleat(u,a):0;
    if(hide&&(!tip||u<0))u+=.034*s*bump(u+.71,.151)-.058*s*bump(u-.787,.159);
    const z=u<0?u*r*(1+.054*wrinkle):u*length;
    const cap=u<0?Math.sqrt(1-u*u):tip?Math.sqrt(1-Math.max(0,(u-.683)/.317)**2):1;
    const fold=hide?bump(u-.221,.069)+.59*bump(u-.758,.055):0;
    const waist=draw&&hide?.031*bump(u-.568,.246):0;
    const w=r*cap*(1-.114*Math.max(0,u)-.083*fold+(hide?.106:.059)*bump(u,.17)-waist+.082*wrinkle);
    const edge=hide?bump(u-.117+.07*s,.046)+.73*bump(u-.772+.049*s,.056):0;
    // Keep the bearing side at the radius used by the string solver.
    const depth=w*(v<0?1.077-.116*fold:fitted?.871:.97)+lift+(draw&&tip?0:.004*edge*s*s);
    const web=draw&&!k?(fitted?.007:.011)*bump(u-.427,.517):0;
    const width=fitted&&!(draw&&tip)?.872:.935;
    return [depth*square(v)-.006*u*u,(w*width+lift+web)*square(s),z];
  };
  const crease=draw&&!tip?[.628,.711,.796,.879,.94]:[.676,.776,.86,.927];
  const steps=[-.999,-.986,-.946,-.812,-.582,-.294,0,.116,.22,.502,...crease,.976,.999];
  const leather=F.strip(h,F.leather,steps.map(u=>F.range(12,j=>point(u,j*tau/12))),true,true);
  const shade=leather.geometry.attributes.color;
  for(const [row,u] of steps.entries()){
    const fold=bump(u-.22,.055)+.72*bump(u-.776,.053);
    const ground=.821-.566*fold-.339*bump(u,.113)+.252*bump(u-.116,.057);
    for(let j=0;j<12;j++){
      const wear=ground+.552*pleat(u,j*tau/12);
      shade.setXYZ(row*12+j,wear,wear*.93,wear*.863);
    }
  }
  const metal=F.type===5||F.id==='K16'?F.iron:F.armor;
  // Slide the proximal lip back over the exposed ball as the finger
  // folds. Keep the distal pad free to seat against the string.
  const shell=(u,a,lift)=>{
    const flare=bump(u+.22,.382);
    const wrap=draw?(tip?1.291:1.116)-.031*u:1.035;
    const p=point(u,a*(wrap+.081*flare),lift+(fitted?.003:.005)*flare);
    // Flare the first lame laterally over the leather web. The underside
    // at the string stays open so the arrow can pass between the pads.
    if(draw&&!k&&!fitted)p[1]*=1+.112*bump(u-.57,.42);
    if(draw&&k===1)p[1]*=1+.063*bump(u+.076,.493)*Math.max(0,cos(a));
    return p;
  };
  const start=k?-.841:draw?-.298:-.476;
  const end=tip?.884:draw?.962:1.023;
  lame(h,shell,start,end,draw?.889:1.048,F,
    {metal,pin:k===0,rise:draw?.011:.014,knuckle:k===1,sweep:(1-k)*.043});
  if(!tip){
    // The soft closing side takes the load. Keep the hinge pins off it.
    for(const side of [-1,1]){
      const stud=group(h,point(.103,side*1.309,.001),[side<0?pi/2:-pi/2,0,0]);
      const size=fitted?.009:.014;
      F.orb(stud,F.brass,[0,0,0],size,size,.007,5);
    }
  }
}

export function opposedThumb(parent,open,draw,F){
  const fitted=F.type===13,fit=fitted?.821:1;
  const start=open?[-.115,.004,-.104]:draw?
    (fitted?[-.021,.096,-.275]:[-.021,.109,-.291]):[-.041,.165,-.172];
  const h=group(parent,start,undefined,true);
  h.name=draw?'Draw thumb':'Thumb';
  const root=open?[-.13,.051,.067]:draw?[-.046,.047,.063]:[-.093,.032,.062];
  const joint=open?[-.191,.158,.142]:draw?[-.026,.065,.123]:[-.15,-.064,.196];
  const sections=[[0,0,0],root,joint];
  for(let i=0;i<2;i++){
    const a=group(h,sections[i]);
    const axis=vec(sections[i+1]).sub(vec(sections[i]));
    a.quaternion.setFromUnitVectors(vec([0,0,1]),axis.clone().normalize());
    phalanx(a,fit*(i===0?.083:.071),axis.length(),i,open?-2.48:pi,F);
  }
  const end=group(h,joint,undefined,true);
  phalanx(end,.064*fit,draw?.133:.146,2,draw?1.958:pi,F);
  return (amount,load,settle=0)=>{
    // Seat the thumb against the base of the index, behind the cord.
    // The tip lags the heel as the wrist carries past the ear.
    const fan=draw?amount*(1-.39*settle):amount;
    const press=load*(1-fan);
    h.rotation.z=(open?.412:draw?-.183:-.378)*fan;
    h.rotation.y=draw?.119-.137*fan+.207*press:0;
    h.rotation.x=draw?.087*press-.405*fan:0;
    if(draw){
      h.position.x=start[0]+.032*press;
      h.position.z=start[2]+.029*press;
      end.rotation.set(.302+.232*press-.516*fan,1.24-.205*press-.53*fan*fan,.157*press);
    }else end.rotation.set(open?-1.141+.34*amount:.566,open?.306-.438*amount:.313,0);
  };
}

// Cubic sections through the metacarpal, the two hinges and the pad.
// Interpolate orientation separately so the flat between knuckles never
// picks up the curvature of a neighboring joint.
function guide(rows){
  return t=>{
    const i=Math.min(rows.length-2,Math.floor(t)),u=t-i;
    const a=rows[Math.max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[Math.min(rows.length-1,i+2)];
    return b.map((x,k)=>x+(c[k]-x)*(3-2*u)*u*u+
      .5*u*(1-u)*((1-u)*(c[k]-a[k])-u*(d[k]-x)));
  };
}

// All fingers share the same grip coordinates. The index and middle
// knuckles are proud, the little finger sweeps in towards the heel.
function flexed(parent,i,bore,bare,F){
  const thumb=i===4;
  const fitted=F.type===13;
  const y=[.168,.042,-.079,-.188,.142][i]*(fitted?.817:1);
  const radius=[.066,.069,.066,.055,bare?.084:.072][i]*(fitted?.782:1);
  const front=bore+radius+[.003,.007,.001,-.004,0][i],b=bore/.116;
  const knuckle=[.142,.163,.153,.119,0][i]*b;
  const reach=[.051,.073,.066,.03,0][i]*b*(fitted?.805:1);
  const skew=[-.022,-.014,-.003,.014,0][i]*(fitted?.501:1);
  // x, y, z, dorsal angle, half-width and depth in radii. On the bow
  // the thumb bears along the index, just below the arrow shelf.
  const path=guide(thumb&&fitted?[
    [.008,.148,-.136,-.48,1.39,1.27],[-.061,.151,-.124,-.33,1.28,1.17],
    [-.121,.165,-.078,-.113,1.134,.99],[-.141,.179,.001,.061,1.08,.943],
    [-.159,.184,.067,.129,.943,.951],[-.16,.184,.121,.253,1.042,1.063],
    [-.146,.157,.162,.668,.907,.882],[-.117,.133,.19,1.011,.903,.852],
    [-.087,.121,.195,1.424,.852,.793],
  ]:thumb?[
    [.014,.112,-.153,-.48,1.39,1.27],[-.116*b,.172,-.134,-.33,1.28,1.17],
    [-.185*b,.197,-.059,-.113,1.134,.99],[-.209*b,.211,.057,.119,1.08,.943],
    [-.213*b,.189,front-.049,.312,.943,.951],[-.194*b,.144,front+.023,.699,1.042,1.063],
    [-.149*b,.107,front+.062,1.182,.907,.882],[-.089*b,.056,front+.069,1.559,.903,.852],
    [-.041*b,.022,front+.048,1.796,.852,.793],
  ]:[
    [front-.048,y*.861,-.117,-.168,1.183,1.16],[front+.004,y*.977,-.01,.038,1.109,1.054],
    [front-.003,y,.071*b,.14,1.017,1.013],[knuckle,y,.15*b,.868,1.067,1.162],
    [.054*b,y+skew*.39,front-.003,1.451,.932,.864],[-reach,y+skew,front-.003,1.932,1.036,1.102],
    [-front+.017,y+skew*.88,.094*b,2.678,.956,.842],[-front+.007,y+skew*.64,-.025*b,3.448,.891,.882],
    [-.097*b,y+skew*.36,-.124*b,4.121,.741,.814],
  ]);
  const sign=thumb?-1:1;
  const sample=(t,a,lift=0,paint)=>{
    const [x,y,z,angle,width,depth]=path(t);
    const u=sin(a),v=cos(a),dorsal=Math.max(v,0);
    const axis=t-5+.129*u*u+.033*u+.024*sin(7*u+2*i);
    const crest=t-2.976-.132*u*u+.041*sin(4*u+1.31*i);
    const wrinkles=bump(axis,.042)+.61*bump(axis-.145,.044)+.47*bump(axis+.147,.045);
    const lines=bump(crest,.061)+.471*bump(crest-.122,.052)+.54*bump(crest+.125,.049);
    const dip=bump(t-(thumb?2.79:6.55)+.13*u*u,.082);
    const head=bump(t-5,.42);
    const lobes=bump(Math.abs(u)-.447,.238);
    const tendon=bump(u,.188)*bump(t-3.725,.885);
    const ridge=bump(crest,.391);
    const relief=(.156*head+.127*ridge)*lobes+.108*tendon-.061*wrinkles-.038*lines-.047*dip;
    const flesh=depth+dorsal*relief;
    const cap=Math.sqrt(1-.993*Math.max(0,(t-7.15)/.85)**2);
    const waist=1-.086*bump(t-3.922,.513)-.122*bump(t-5.911,.386);
    const pleat=bare||!paint?0:cos(28*axis)*bump(axis,.403)+cos(27*crest)*bump(crest,.37);
    const seam=t-2.437+.187*u;
    const welt=bare||!paint?0:.006*bump(seam,.082)+.004*bump(seam-.208,.062);
    const across=(radius*width*cap*waist+lift+.003*pleat)*square(u);
    const outward=(radius*flesh*cap+lift+.006*pleat*square(u)**2+welt*dorsal)*square(v);
    // The opposing thumb travels diagonally across the folded fingers.
    // Turn its short axis too or the nail narrows into a point in profile.
    const tilt=thumb?.596*Math.min(1,Math.max(0,(t-2.72)*.334)):0;
    let X=x+sign*cos(angle)*outward-sin(tilt)*sin(angle)*across;
    let Z=z+sin(angle)*outward-sin(tilt)*cos(angle)*across;
    // Flatten the pad only where it meets the handle. Preserve enough
    // give for the small tightening motion through the impact frame.
    const distance=Math.hypot(X,Z);
    if(distance<bore-.004){
      const factor=(bore-.004)/distance;
      X*=factor;Z*=factor;
    }
    if(paint){
      const warm=.84*head+.593*ridge+.33*dip;
      const vein=bump(u-.37-.071*sin(t*2.1),.163)*bump(t-3.244,1.03);
      const fade=.814+.133*v-.226*u**4-.322*dorsal*wrinkles-.166*dorsal*lines-.129*dip
        -.186*head-.092*ridge+.026*sin(22*t+17*u);
      const shadow=bare?(thumb?1:1-.193*bump(t-6.1,1.3)*bump(i,.92)):
        .821+.379*pleat+61*welt-.431*bump(seam-.103,.071);
      paint.push(shadow*(fade+.041*warm-.121*vein),shadow*fade*(.951-.118*warm),shadow*fade*(.923-.132*warm));
    }
    return [X,y+sign*cos(tilt)*across,Z];
  };
  // Roll about the handle axis. Rotating about the outer knuckle
  // instead would lever the fingertip through the haft on release.
  const origin=[0,y,0];
  const pivot=group(parent,origin,undefined,true);
  pivot.name=['Index','Middle','Ring','Little','Thumb'][i];
  const h=group(pivot,origin.map(x=>-x));
  // Fold the last two scales about the actual knuckle. Underlap the
  // swept skin at the hinge so bending never opens a crack in the glove.
  const hinge=thumb?5.54:5;
  const center=path(hinge).slice(0,3);
  const distal=group(h,center,undefined,true);
  const tip=group(distal,center.map(x=>-x));
  const slices=bare?20:12;
  const levels=bare?[...F.range(12,(_,v)=>v*2.644),...F.range(15,(_,v)=>2.684+v*.657),
    ...F.range(7,(_,v)=>3.447+v*1.199),...F.range(23,(_,v)=>4.69+.547*v),
    ...F.range(12,(_,v)=>5.308+1.609*v),7.083,7.222,7.369,7.475,7.568,7.664,7.738,7.803,7.878,7.954,8]:
    [0,.59,1.14,1.55,1.92,2.28,2.409,2.531,2.654,2.757,2.85,2.97,3.093,3.21,3.35,3.51,3.86,4.31,4.56,
      4.711,4.84,4.955,5.071,5.181,5.32,5.46,5.86,6.28,6.74,7.03,7.27,7.54,7.74,7.903,8];
  for(const [node,section] of [[h,levels.filter(t=>t<hinge)],[tip,levels.filter(t=>t>=hinge)]]){
    const paint=[];
    const lip=node===tip?hinge-.21:hinge+.21;
    if(node===tip)section.unshift(lip);
    else section.push(lip);
    const rows=section.map(t=>F.range(slices,j=>sample(t,j*tau/slices,t===lip?-.009:0,paint)));
    const skin=F.strip(node,bare?F.skinDetail:F.leather,rows,true,true);
    skin.geometry.attributes.color.array.set(paint);
  }
  if(bare){
    const nail=F.skin.clone();
    nail.color.lerp(F.ivory.color,.159);
    nail.roughness=.478;
    const pigment=[];
    const bed=F.range(11,(_,u)=>F.range(13,(_,v)=>{
      const a=2*v-1;
      const edge=(2*u-1)**6+a**6;
      const t=(thumb?6.394:6.762)+(thumb?1.09:.912)*u+.128*a**4*(1-2*u);
      const shade=.884-.246*a**4-.186*(1-u)**9+.297*u**8+.031*cos(a*17);
      pigment.push(shade,shade*.877,shade*.861);
      return sample(t,a*(.553+.035*sin(u*pi)),.0037-.0029*edge);
    }));
    const plate=F.strip(tip,nail,bed);
    plate.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(pigment,3));
  }else{
    // The proximal shell crowns the large joint. Leave a narrow strip
    // of pleated hide over each flexure and cap the nail independently.
    const sections=thumb?[[.39,2.67],[2.53,4.174],[4.03,5.571],[5.51,7.634]]:
      fitted?[[.893,2.947],[2.724,5.074],[4.976,6.563],[6.473,7.642]]:
      [[.38,2.586],[2.414,3.838],[3.664,5.014],[5.031,6.403],[6.29,7.66]];
    for(const [index,[from,to]] of sections.entries()){
      const knuckle=index===1||thumb&&index===2;
      const end=index===sections.length-1;
      const width=knuckle?.913:end?.912:1.008;
      // Mount the plate on the bone under its center, even if its lip
      // overlaps the hinge while the hand is closed.
      lame((from+to)/2>hinge?tip:h,sample,from,to,width,F,{knuckle,pin:index===1||thumb&&end,
        sweep:(thumb?-.054:(i-1.5)*.034)*(index%2?1:-1),rise:knuckle?.012:end?.008:.01});
    }
  }
  return {pivot,distal};
}

export function powerGrip(palm,s,F){
  const bare=F.heavy&&!F.K;
  const crossbow=F.id==='K03';
  const dhal=s>0&&(F.id==='P02'||F.id==='P15');
  const bore=F.heavy?.116:crossbow?(s>0?.074:.11):dhal?.072:
    F.weapon==='sword'?.098:F.weapon==='spear'?.093:F.type===2||F.shade?.086:.089;
  if(crossbow&&s<0){
    // The trigger handle slopes forward through the stock.
    palm.rotation.x=.193;
    palm.position.z=.012;
  }
  palmShell(palm,false,false,bare,F,bore);
  const joints=F.range(5,i=>flexed(palm,i,bore,bare,F));
  const loosen=[.127,.061,.086,.149],compression=[.034,.05,.043,.031],curl=[.062,.113,.096,.079];
  // With the palm still bearing on the riser the little finger lifts
  // first. On a haft the middle pair continue to secure the handle.
  const lift=F.archer&&!crossbow?[.164,.217,.391,.486]:[.218,.104,.147,.314];
  return (amount,load=0)=>{
    for(let i=0;i<4;i++){
      const {pivot,distal}=joints[i];
      const press=i===1||i===2?load*(2-load):load*load;
      // The pads bulge sideways more than the knuckles as they flatten
      // against the shaft. Leave room for the plates to slide past each other.
      const squeeze=compression[i]*press;
      pivot.scale.set(1-squeeze,1+.27*squeeze,1-squeeze);
      distal.scale.y=1+.67*squeeze;
      pivot.rotation.set((i-1.5)*(.054*amount-.028*press),loosen[i]*amount-curl[i]*press,0);
      const release=i===3?amount*(2-amount):amount*(1+.29*(i-1)*(1-amount));
      distal.rotation.y=lift[i]*release+.051*(1-press);
    }
    const {pivot,distal}=joints[4];
    pivot.rotation.set(-.084*amount+(F.type===13?.171:.071)*load,-.123*amount+.098*load,.025*load);
    distal.rotation.set(-.117*amount,.14*load-.129*amount,.096*amount-.093*load);
  };
}
