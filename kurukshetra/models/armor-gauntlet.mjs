import {group,pi,tau,sin,cos,vec} from './armor-forge.mjs';

const bump=(x,w)=>Math.exp(-(x*x)/(w*w));
const square=x=>x*(1+.246*(1-x*x));

// Each plate includes its return into the leather. Broad flats, narrow
// bevels and clipped corners keep sliding plates distinct as they overlap.
function lame(parent,at,from,to,width,F,{metal=F.armor,pin=false,rise=.014,fluted=false}={}){
  const face=(u,v,depth)=>{
    const end=u+(1-2*u)*.149*v**6;
    return at(from+(to-from)*end,v*width,depth);
  };
  const along=[0,.052,.109,.386,.714,.9,.974,1];
  const across=fluted?F.range(16,(_,v)=>2*v-1):[-1,-.91,-.752,-.405,0,.405,.752,.91,1];
  for(const trim of [true,false]){
    const rows=along.map(t=>across.map(v=>{
      const d=Math.min(t,1-t,(1-Math.abs(v))*.57);
      // Turn the edge into the leather and leave a recessed dark reveal.
      // The short central keel catches light as each knuckle rotates.
      const height=trim?rise*.53-.014*Math.max(0,1-22*d):
        rise*(1+.34*(1-Math.abs(v))+.27*bump(t-.34,.22)*(1-v*v))-.011*Math.max(0,1-11*d);
      return face(trim?t:.092+.818*t,trim?v:v*.865,height);
    }));
    const plate=F.strip(parent,trim?F.iron:metal,rows);
    plate.userData.band=across.length;
    plate.userData.rims=trim?[32,63,89,111,111,89,63,32]:[62,219,172,131,126,148,223,68];
  }
  if(pin)F.orb(parent,F.gold,face(.225,0,rise*1.59),.009,.009,.009,7);
}

// A single arched shell from the heel to the knuckle row. In section the
// back is convex and the thenar and little-finger pads flank a central cup.
export function palmShell(parent,open,draw,bare,F,bore=0){
  const h=open?group(parent,undefined,[0,0,-pi/2]):parent;
  const middle=draw?-.062:open?0:-.006;
  const point=(t,a,lift=0)=>{
    const u=sin(a),v=cos(a);
    const end=2*t-1,edge=u**4;
    const taper=1-.389*Math.abs(end)**9;
    const pad=bump(u-.582,.377)+.71*bump(u+.639,.389);
    const width=((draw?.259:.239)-.028*end*end+.009*t)*taper;
    const depth=((open?.105:.12)+.03*bump(t-.415,.21)-.039*t**5)*taper;
    const back=open?.018:.036+(draw?.113:.129)*t;
    const tendon=.007*bump(t-.676,.266)*cos(11.89*u+.9*t);
    const arch=v<0?.027*pad:.008+tendon;
    const x=back+(depth+arch+lift)*square(v);
    const z=(open?-.216:-.268)+(open?.403:draw?.251:.344)*t-.042*edge*t+.013*u*t;
    // Mold the inside into a saddle, continuing the radius of the
    // finger pads through the heel of the grip.
    const contact=bore-.004;
    const inner=bore&&Math.abs(z)<contact?Math.sqrt(contact*contact-z*z):x;
    return [Math.max(x,inner),middle+(width+lift)*square(u),z];
  };
  const rows=F.range(bare?21:18,(_,t)=>F.range(36,j=>point(t,j*tau/36)));
  const skin=F.strip(h,bare?F.skinDetail:F.leather,rows,true,true);
  skin.name='Palm';
  if(bare)return;
  const metal=open?F.iron:F.armor;
  lame(h,point,.009,.545,1.119,F,{metal,rise:.023});
  // Flute the sliding back plate along each metacarpal. The scallops
  // run out over the proximal hinges and disappear towards the wrist.
  const knuckles=draw?[-1.03,-.537,-.138,.623]:[-.765,-.254,.162,.659];
  const backPlate=(t,a,lift)=>{
    let nearest=Infinity;
    for(const k of knuckles)nearest=Math.min(nearest,Math.abs(a-k));
    const span=((t-.48)/.5)**2;
    const ridge=bump(nearest,.171)*span;
    const p=point(t,a,lift+.026*ridge);
    // A narrow tongue covers the web between index and middle fingers.
    // It sits on the back of the glove, outside the arrow channel.
    const web=draw?bump(a-.154,.489)*span:0;
    p[0]+=.026*web;
    p[2]+=.047*ridge+.141*web;
    return p;
  };
  lame(h,backPlate,.48,.962,1.21,F,{metal,rise:.016,fluted:true});
  for(const side of [-1,1]){
    const seam=F.range(15,(_,u)=>point(.134+.31*u,side*(.702-.484*u),.029));
    F.thread(h,F.gold,seam,.005,14);
    for(const t of [.165,.784])F.orb(h,F.gold,point(t,side*.806,t<.5?.024:.017),.013,.013,.013,8);
  }
  if(open)F.seal(group(parent,[0,.104,.012],[-pi/2,0,0]),[0,0,0],.103);
}

// The tip, knuckle and middle of each bone have different sections. The
// convex knuckle nests under the preceding scale through the full curl.
export function phalanx(node,r,length,k,roll,F,draw=false){
  const h=roll?group(node,undefined,[0,0,roll]):node;
  const tip=k===2;
  const point=(u,a,lift=0)=>{
    const v=cos(a),s=sin(a);
    const z=u<0?u*r:u*length;
    const cap=u<0?Math.sqrt(1-u*u):tip?Math.sqrt(1-Math.max(0,(u-.683)/.317)**2):1;
    const fold=bump(u-.221,.069)+.59*bump(u-.758,.055);
    const waist=draw?.066*bump(u-.568,.246):0;
    const w=r*cap*(1-.114*Math.max(0,u)-.083*fold+.106*bump(u,.17)-waist);
    const depth=w*(v<0?1.077-.116*fold:.97)+lift;
    return [depth*square(v)-.006*u*u,(w*.935+lift)*square(s),z];
  };
  const steps=[-.983,-.879,-.644,-.31,0,.116,.22,.321,.502,.676,.776,.86,.927,.976,.999];
  F.strip(h,F.leather,steps.map(u=>F.range(12,j=>point(u,j*tau/12))),true,true);
  const metal=F.type===5||F.id==='K16'?F.iron:F.armor;
  // Slide the proximal lip back over the exposed ball as the finger
  // folds. Keep the distal pad free to seat against the string.
  const shell=(u,a,lift)=>{
    const flare=bump(u+.22,.382);
    const wrap=draw?1.115-.164*u:.916;
    const p=point(u,a*(wrap+.212*flare),lift+.008*flare);
    // Flare the first lame laterally over the leather web. The underside
    // at the string stays open so the arrow can pass between the pads.
    if(draw&&!k)p[1]*=1+.176*bump(u-.18,.536);
    return p;
  };
  lame(h,shell,k?-.815:-.443,tip?.879:.924,1.067,F,{metal,pin:k===0,rise:draw?.011:.014});
  if(!tip){
    // The soft closing side takes the load. Keep the hinge pins off it.
    for(const side of [-1,1]){
      const stud=group(h,point(.103,side*1.309,.001),[side<0?pi/2:-pi/2,0,0]);
      F.orb(stud,F.brass,[0,0,0],.016,.016,.008,7);
    }
  }
}

export function opposedThumb(parent,open,draw,F){
  const start=open?[-.115,.004,-.104]:draw?[-.021,.109,-.291]:[-.041,.165,-.172];
  const h=group(parent,start,undefined,true);
  h.name=draw?'Draw thumb':'Thumb';
  const root=open?[-.13,.051,.067]:draw?[-.046,.047,.063]:[-.093,.032,.062];
  const joint=open?[-.191,.158,.142]:draw?[-.026,.065,.123]:[-.15,-.064,.196];
  const sections=[[0,0,0],root,joint];
  for(let i=0;i<2;i++){
    const a=group(h,sections[i]);
    const axis=vec(sections[i+1]).sub(vec(sections[i]));
    a.quaternion.setFromUnitVectors(vec([0,0,1]),axis.clone().normalize());
    phalanx(a,i===0?.083:.071,axis.length(),i,open?-2.48:pi,F);
  }
  const end=group(h,joint,undefined,true);
  phalanx(end,.064,draw?.133:.146,2,draw?1.958:pi,F);
  return (amount,load)=>{
    // The fleshy base seats first. Roll the tip against the index and
    // let the thumb spring up as the fingertips straighten.
    const press=load*(1-amount);
    h.rotation.z=(open?.412:draw?-.183:-.378)*amount;
    h.rotation.y=draw?.119-.137*amount:0;
    h.rotation.x=draw?.087*press-.405*amount:0;
    if(draw)end.rotation.set(.302+.232*press-.516*amount,1.24+.145*press-.53*amount,.157*press);
    else end.rotation.set(open?-1.141+.34*amount:.566,open?.306-.438*amount:.313,0);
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
  const y=[.168,.042,-.079,-.188,.142][i],radius=[.066,.069,.066,.055,.084][i];
  const front=bore+radius+[.003,.007,.001,-.004,0][i],b=bore/.116;
  const knuckle=[.142,.163,.153,.119,0][i]*b;
  const reach=[.051,.073,.066,.03,0][i]*b;
  const skew=[-.015,-.012,-.003,.008,0][i];
  // x, y, z, dorsal angle, half-width and depth in radii. A thumb
  // passes outside the index and bears directly against the second pad.
  const path=guide(thumb?[
    [.014,.112,-.153,-.48,1.39,1.27],[-.116*b,.172,-.134,-.33,1.28,1.17],
    [-.185*b,.197,-.059,-.113,1.134,.99],[-.209*b,.211,.057,.119,1.08,.943],
    [-.213*b,.189,front-.049,.312,.943,.951],[-.194*b,.144,front+.023,.699,1.042,1.063],
    [-.149*b,.103,front+.067,1.182,.907,.882],[-.079*b,.059,front+.079,1.559,.903,.852],
    [-.013*b,.012,front+.066,1.763,.921,.844],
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
    const waist=1-.064*bump(t-3.922,.513)-.102*bump(t-5.911,.386);
    const across=(radius*width*cap*waist+lift)*square(u);
    const outward=(radius*flesh*cap+lift)*square(v);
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
      const shadow=thumb?1:1-.193*bump(t-6.1,1.3)*bump(i,.92);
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
  const paint=[],slices=bare?20:12;
  const levels=bare?[...F.range(12,(_,v)=>v*2.644),...F.range(15,(_,v)=>2.684+v*.657),
    ...F.range(7,(_,v)=>3.447+v*1.199),...F.range(23,(_,v)=>4.69+.547*v),
    ...F.range(12,(_,v)=>5.308+1.609*v),7.083,7.222,7.369,7.475,7.568,7.664,7.738,7.803,7.878,7.954,8]:
    F.range(28,(_,v)=>v*8);
  const rows=levels.map(t=>F.range(slices,j=>sample(t,j*tau/slices,0,paint)));
  const skin=F.strip(h,bare?F.skinDetail:F.dark,rows,true,true);
  const color=skin.geometry.attributes.color;
  color.array.set(paint);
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
    const plate=F.strip(h,nail,bed);
    plate.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(pigment,3));
  }else{
    const metal=F.armor;
    const sections=thumb?[[.54,2.49],[2.38,4.68],[4.62,5.882],[5.79,7.54]]:
      [[.46,2.535],[2.46,3.774],[3.69,5.573],[5.49,7.462]];
    for(const [index,[from,to]] of sections.entries()){
      lame(h,sample,from,to,.934,F,{metal,pin:index===0||index===3,rise:index===1?.022:.014});
    }
  }
  return pivot;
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
  const loosen=[.194,.062,.076,.234];
  return (amount,load=0)=>{
    for(let i=0;i<4;i++){
      const press=i===1||i===2?load*(2-load):load*load;
      joints[i].rotation.set((i-1.5)*(.059*amount-.022*press),loosen[i]*amount-.068*press,0);
    }
    joints[4].rotation.set(-.083*amount+.058*load,-.097*amount+.069*load,.025*load);
  };
}
