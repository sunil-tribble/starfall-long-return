// What the paintings show on a soldier's back: the healer's conch, the archer's
// quiver, the tank pack of a repeating bow, the arms of the fire weaver and the
// lotus of the shade.
import {group,vec,pi,tau,sin,cos} from './armor-forge.mjs';
import {relics} from './armor-relics.mjs';
const T=globalThis.THREE;

// Every turn of a conch is a smaller copy of the turn before it. The wall runs
// from one seam to the next, and each turn stands a little proud of the one below.
function conch(chest,F){
  const {n,mid,high,gold,brass,iron,dark,ivory,range}=F;
  const pearl=F.mat(0x9f8a74,.05,.47),glass=F.mat(0x1f8c7c,.1,.14,0x0a4f45,.6);
  pearl.vertexColors=true;
  pearl.userData.craft=ivory.userData.craft;
  const shell=group(chest,[-.3,2.74,-1.16],[-.04,0,.3]);
  shell.scale.set(1.06,1,.84);
  // The seam winds down from the nape: its height and radius every half turn,
  // and how far the wall swells before it meets the seam one turn below.
  const reach=2.72,turns=5.6,first=pi/2;
  const drop=[0,0,.05,.335,.5,.565,.645,.72,.775,.82,.865,.9,.935,.96,.98,.99];
  const girth=[.03,.05,.21,.305,.28,.215,.17,.135,.108,.085,.066,.05,.036,.025,.016,.01];
  const swell=[.12,.125,.085,.058,.05,.042,.034,.027,.022,.018,.015,.012,.009,.006,.004,.003];
  const read=(list,t)=>{
    const q=Math.min(list.length-1.001,Math.max(0,(t+1)*2)),i=Math.floor(q),f=q-i;
    const [a,b,c,d]=[-1,0,1,2].map(o=>list[Math.min(list.length-1,Math.max(0,i+o))]);
    return b+f*((c-a)*.5+f*(a-2.5*b+2*c-.5*d+f*(1.5*(b-c)+(d-a)*.5)));
  };
  const seam=t=>({a:first+t*tau,y:-reach*read(drop,t),r:reach*read(girth,t)});
  const wall=(t,u)=>{
    const top=seam(t),low=seam(t+1),full=sin(pi*Math.min(1,u*.93+.04)**.9)**.8;
    const r=top.r+(low.r-top.r)*u+reach*read(swell,t)*(full+.16*u),y=top.y+(low.y-top.y)*u;
    return [r*cos(top.a),y,r*sin(top.a)];
  };
  // Chalk in the light, rust where rain runs into a seam, fine lines of growth.
  const weather=(piece,rows,cols,from,to)=>{
    const color=new Float32Array((rows+1)*cols*3);
    for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){
      const t=from+(to-from)*i/rows,u=j/(cols-1);
      const fleck=sin(t*61.7+u*9.1)*sin(t*23.3-u*31.7)*sin(t*131+u*17.9);
      const grime=Math.max(0,1-u*7)*.75+Math.max(0,u*6-5)*.85+Math.max(0,fleck-.34)*1.25;
      const line=.93+.07*sin(u*tau*7+sin(t*9)*.8),d=Math.min(1,grime),q=(i*cols+j)*3;
      color[q]=line*(1-.52*d);color[q+1]=line*(1-.68*d);color[q+2]=line*(1-.82*d);
    }
    piece.geometry.setAttribute('color',new T.BufferAttribute(color,3));
  };
  const whorl=(from,to,rows,cols,m)=>{
    const w=F.strip(shell,m,range(rows+1,(_,u)=>range(cols,(__,v)=>wall(from+(to-from)*u,v))));
    if(m===pearl)weather(w,rows,cols,from,to);
  };
  whorl(-1,3.2,n(150,60,24),n(22,11,7),pearl);
  whorl(3.2,turns,n(44,18,7),n(12,6,4),gold);
  // A gold seam covers the edge of every turn.
  const trim=(from,to,count,lift,w,m,at=1)=>F.thread(shell,m,range(count,(_,u)=>{
    const p=wall(from+(to-from)*u,at),l=1+lift/Math.hypot(p[0],p[2]);
    return [p[0]*l,p[1],p[2]*l];
  }),w);
  trim(-.97,0,n(28,13,7),.012,.045,gold);
  trim(0,2.2,n(40,18,9),.01,.03,gold);
  if(mid)trim(-.95,0,n(28,13,7),.004,.014,brass,.9);
  const face=wall(-.5,.6),crest=group(shell,[0,face[1],face[2]-.03],[-.2,pi,-.26]);
  F.lotus(crest,[0,-.16,0],.5,gold,n(7,5,3));
  if(high){
    F.leaf(crest,gold,[-.1,-.2,-.03],.4,.07,1.72,-.07);
    F.leaf(crest,gold,[.1,-.2,-.03],.4,.07,-1.72,-.07);
    for(let c=0;c<9;c++){
      let t=-.72+c*.17+(c%3)*.31,u=.14+((c*37)%50)/100;
      F.thread(shell,dark,range(7,()=>{
        const p=wall(t,Math.min(.95,u)),l=1.004;t+=.012+.02*Math.abs(sin(c*9.7+u*40));u+=.045*(1+sin(c*5.1+t*71));
        return [p[0]*l,p[1],p[2]*l];
      }),.0045,18);
    }
  }
  F.orb(shell,gold,[0,-reach*1.005,0],.06,.12,.07);
  // Green water runs from the shell into the pumps at the hips.
  for(const s of [-1,1]){
    const path=[[s*.8,.98,-1.1],[s*1.08,.5,-1.2],[s*.94,.04,-1.12],[s*.46,-.14,-.86]];
    F.thread(chest,glass,path,.095);
    F.rod(chest,iron,[s*.78,1.16,-1.02],path[0],.15,.13,n(12,7,5));
    F.ring(group(chest,path[0],[1.35,s*.3,0]),brass,[0,0,0],.115,.035);
    F.ring(group(chest,path[3],[0,s*1.1,0]),brass,[0,0,0],.115,.035);
  }
}

// A lacquered tube with a vine in gold, slung from the right shoulder.
function quiver(chest,F){
  const {n,mid,high,gold,brass,light}=F;
  const navy=F.mat(0x1b2163,.34,.4);
  // The casting holds the arrows over the right shoulder: the tube ends under them.
  const mouth=vec([-1.02,2.7,-.55]),foot=vec([.16,.84,-1.5]),q=group(chest,mouth.clone().lerp(foot,.46).toArray()),r=.3;
  q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),mouth.sub(foot).normalize());
  F.rod(q,navy,[0,-1.3,0],[0,.92,0],r*.86,r,n(20,12,7));
  for(const [y,w,k] of [[-1.31,.05,.9],[-.86,.024,.91],[.42,.024,.985],[.56,.024,.995],[.9,.055,1.03]])
    F.ring(q,y>.8||y<-1?gold:brass,[0,y,0],r*k,w,[pi/2,0,0],n(28,14,8));
  F.orb(q,gold,[0,-1.33,0],r*.8,.1,r*.8);
  if(mid)for(const a of [-.95,.95])F.rod(q,brass,[r*.93*sin(a),-1.26,-r*.93*cos(a)],[r*1.01*sin(a),.88,-r*1.01*cos(a)],.02,.02,5);
  const vine=group(q,[0,0,-r*.95],[0,pi,0]);
  F.lotus(vine,[0,.64,.02],.16,gold,n(5,3,3));
  if(mid)F.thread(vine,light,[[.02,-.76,0],[-.045,-.3,.012],[.04,0,.018],[0,.31,.02]],.012);
  for(let i=0;i<n(7,4,2);i++){
    const y=-.66+i*.94/n(7,4,2),s=i%2?-1:1;
    F.leaf(vine,gold,[s*.02,y,.012],.17,.045,-s*.85,.02);
  }
  F.leaf(vine,gold,[0,.28,.015],.15,.05,0,.02);
  F.thread(chest,brass,[[-.95,2.62,-.5],[-.3,2.05,-.83],[.35,1.3,-.98],[.82,.62,-.8]],.05);
  if(high)F.seal(group(chest,[.3,1.38,-1.03],[0,pi,0]),[0,0,0],.1);
}

// Pressure tanks for the repeating bow. Three charges glow between the rails.
function tanks(chest,F){
  const {n,mid,high,dark,brass,gold,lens}=F;
  const iron=F.mat(0x26211f,.5,.5);
  iron.userData.craft=F.iron.userData.craft;
  const charge=F.mat(0xff3a22,.1,.3,0xff2212,1.35);
  const pack=group(chest,[-.36,1.72,-1.16],[.05,pi,-.2]);
  const box=(m,x,y,z,w,h,rise=.05,depth=.16)=>F.panel(group(pack,[x,y,z]),m,[[-w,-h],[w,-h],[w*.94,h],[-w*.94,h]],rise,depth);
  box(iron,0,0,0,.5,1.06,.06,.3);
  box(iron,-.27,.1,.12,.17,.98,.07,.14);
  box(brass,-.27,1.02,.14,.2,.1,.07,.16);
  box(iron,-.31,-.62,.17,.15,.22,.06,.12);
  if(mid){
    box(brass,-.2,-.5,.2,.085,.15,.05,.08);
    for(const y of [.62,.2])box(dark,-.27,y,.2,.1,.15,.03,.05);
  }
  box(brass,.19,.86,.16,.27,.07,.06,.16);
  box(brass,.19,-.5,.16,.27,.075,.06,.16);
  for(const x of [.03,.19,.35]){
    F.rod(pack,lens,[x,-.44,.2],[x,.36,.2],.045,.045,n(10,7,5));
    F.rod(pack,charge,[x,.3,.2],[x,.72,.2],.07,.07,n(12,8,5));
    if(mid)F.rod(pack,gold,[x,.72,.2],[x,.82,.2],.05,.04,7);
  }
  const keg=[0,-1.24,.05];
  F.orb(pack,iron,keg,.43,.24,.3);
  F.ring(pack,brass,keg,.37,.06,[pi/2,0,0]);
  if(mid)F.ring(pack,gold,[0,-1.13,.05],.33,.03,[pi/2,0,0]);
  const hose=[[.4,-1.24,.1],[.74,-1.05,.13],[.8,-.4,.11],[.72,.28,.08],[.98,.72,-.12],[1.3,.86,-.5]];
  F.thread(pack,dark,hose,.085);
  for(const [i,a] of [[2,0],[4,-.9]])F.ring(group(pack,hose[i],[pi/2,a,0]),brass,[0,0,0],.095,.035);
  F.thread(pack,iron,[[-.26,1.1,.08],[-.2,1.32,.04],[.1,1.36,0],[.2,1.02,.06]],.055);
  if(high)F.orb(pack,gold,[-.04,1.37,.02],.1,.1,.1);
}

// Four jointed arms on a furnace, for one who welds in the middle of a battle.
function furnace(chest,F){
  const {n,mid,high,range,gold,brass,steel,dark}=F;
  const iron=F.mat(0x1d1917,.55,.47),rust=F.mat(0x48200f,.5,.45),bronze=F.mat(0x7d4a27,.86,.35);
  iron.userData.craft=rust.userData.craft=F.iron.userData.craft;
  bronze.userData.craft=brass.userData.craft;
  // Light takes the colour of the part, so flames are mixed in orange and burn out to yellow.
  const amber=F.mat(0xff5409,.1,.22,0xff5409,1.1),spark=F.mat(0xff8424,.05,.3,0xff8424,2.3),rubber=F.mat(0x0e0c0b,.12,.52);
  const pack=group(chest,[0,1.46,-.66],[.04,pi,0]);
  const box=(m,x,y,z,w,h,rise=.05,depth=.16,taper=.94)=>
    F.panel(group(pack,[x,y,z]),m,[[-w,-h],[w,-h],[w*taper,h],[-w*taper,h]],rise,depth);
  const collar=(g,m,y,r,w=.03,k=n(22,12,7))=>F.ring(g,m,[0,y,0],r,w,[pi/2,0,0],k);

  // The housing: a boiler with a flame in gold, and beside it the amber lamp.
  box(iron,0,-.02,.17,.57,.8,.05,.26);
  box(bronze,-.13,.74,.44,.38,.17,.1,.42,.86);
  F.orb(pack,bronze,[-.13,.88,.24],.33,.17,.24);
  box(iron,-.13,1.06,.27,.13,.07,.05,.2);
  const boiler=group(pack,[-.15,0,.34]);
  F.rod(boiler,rust,[0,-.6,0],[0,.6,0],.275,.275,n(22,12,7));
  for(const [y,r,w] of [[-.58,.285,.045],[-.47,.28,.022],[.5,.28,.022],[.58,.285,.04]])collar(boiler,y<-.5||y>.55?bronze:gold,y,r,w);
  const flame=group(boiler,[0,-.06,.268]);
  F.leaf(flame,gold,[0,-.16,0],.5,.062,0,-.01);
  for(const s of [-1,1]){
    F.leaf(flame,gold,[s*.02,-.15,-.006],.36,.046,-s*.5,-.05);
    if(mid)F.leaf(flame,gold,[s*.03,-.16,-.02],.23,.036,-s*1.05,-.05);
  }
  if(mid)F.leaf(flame,gold,[0,-.17,0],.17,.05,pi,-.01);
  box(iron,-.15,-.82,.46,.26,.16,.06,.36);
  box(bronze,-.15,-1.02,.38,.17,.06,.05,.26,.8);
  const lamp=group(pack,[.36,-.06,.4]);
  F.rod(lamp,amber,[0,-.27,0],[0,.27,0],.128,.128,n(18,10,6));
  for(const [m,a,b,r,q] of [[bronze,.27,.37,.165,.12],[iron,.37,.6,.095,.12],[bronze,-.36,-.27,.15,.165],[iron,-.6,-.36,.12,.095]])
    F.rod(lamp,m,[0,a,0],[0,b,0],r,q,n(16,10,6));
  if(mid){
    for(let i=0;i<4;i++){
      const a=i*pi/2+pi/4;
      F.rod(lamp,brass,[.139*cos(a),-.27,.139*sin(a)],[.139*cos(a),.27,.139*sin(a)],.013,.013,5);
    }
    for(const y of [-.25,.25])collar(lamp,gold,y,.146,.02);
    F.rod(pack,iron,[.135,-.72,.42],[.135,.72,.42],.045,.045,n(10,7,5));
    for(const y of [-.5,-.1,.36])F.rod(pack,bronze,[.135,y-.05,.42],[.135,y+.05,.42],.066,.066,n(10,7,5));
  }
  box(rust,.37,.66,.45,.2,.1,.06,.3);
  box(rust,.37,-.76,.45,.2,.11,.06,.3);
  F.rod(pack,iron,[.57,-.7,.33],[.57,.64,.33],.05,.05,n(10,6,4));
  F.rod(pack,iron,[-.49,-.74,.3],[-.49,.66,.3],.062,.062,n(10,6,4));
  if(high){
    for(const [x,y] of [[-.36,.74],[.1,.74],[.28,.66],[.46,.66],[.28,-.76],[.46,-.76],[-.32,-.82],[.02,-.82]])
      F.orb(pack,brass,[x,y,.49+(y>.7?.03:0)],.026,.026,.022,6);
  }
  // Ribbed hoses feed the hood and hang in loops over the hips.
  const hose=(points,r)=>{
    if(!high)return F.thread(pack,rubber,points,r,n(0,14,7));
    return F.horn(pack,rubber,points,range(97,i=>r*(i%2?1.1:.84)),96,8);
  };
  hose([[-.33,.98,.2],[-.46,1.34,.2],[-.43,1.72,.05],[-.22,1.98,-.3]],.05);
  hose([[.16,.96,.2],[.3,1.25,.22],[.3,1.6,.06],[.14,1.86,-.32]],.05);
  hose([[-.3,-1,.3],[-.36,-1.46,.42],[-.1,-1.9,.46],[.2,-1.62,.44],[.36,-.92,.42]],.058);
  hose([[-.02,-1.02,.34],[.04,-1.4,.5],[.26,-1.58,.52],[.46,-1.3,.46],[.5,-.72,.4]],.05);

  // Each arm is a chain of twin plates with a piston between the drums.
  // It turns at the shoulder and again at its elbow.
  const Z=new T.Vector3(0,0,1),moving=[];
  const aim=(q,d)=>{
    const y=d.clone().normalize(),z=Z.clone().addScaledVector(y,-y.z).normalize();
    q.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z));
  };
  const drum=(q,y,w)=>{
    F.rod(q,iron,[0,y,-.15*w],[0,y,.15*w],.155*w,.155*w,n(16,10,6));
    if(!mid)return;
    for(const s of [-1,1]){
      F.ring(q,bronze,[0,y,s*.152*w],.118*w,.03*w,[0,0,0],n(18,10,6));
      F.orb(q,gold,[0,y,s*.152*w],.055*w,.055*w,.035*w,n(8,6,4));
    }
  };
  const arm=(points,w,bend,tool,tip,phase)=>{
    const at=points.map(vec);
    let host=group(pack,points[0],[0,0,0],high),base=at[0];
    const shoulder=host;
    drum(host,0,w*1.15);
    for(let i=1;i<at.length;i++){
      const [a,b]=[at[i-1],at[i]],d=b.clone().sub(a),len=d.length(),k=w*(1-.055*(i-1));
      if(i===bend){
        host=group(host,a.clone().sub(base).toArray(),[0,0,0],high);base=a;
        moving.push({shoulder,elbow:host,phase});
      }
      const q=group(host,a.clone().sub(base).toArray());aim(q,d);
      for(const s of mid?[-1,1]:[1]){
        const plate=group(q,[0,0,s*.055*k],[0,s<0?pi:0,0]);
        F.panel(plate,i%2?rust:bronze,[[-.105*k,.1*k],[.105*k,.1*k],[.082*k,len-.1*k],[-.082*k,len-.1*k]],.035*k,mid?.05*k:.16*k);
      }
      if(mid){
        F.rod(q,steel,[-.135*k,.14*k,0],[-.125*k,len*.58,0],.024*k,.024*k,n(8,5,4));
        F.rod(q,iron,[-.125*k,len*.5,0],[-.115*k,len-.12*k,0],.04*k,.036*k,n(8,5,4));
        for(const y of [.2*k,len-.2*k])F.rod(q,bronze,[0,y-.03*k,0],[0,y+.03*k,0],.128*k,.128*k,n(8,6,4));
        F.thread(q,rubber,[[.1*k,-.04*k,0],[.2*k,len*.3,.02],[.19*k,len*.7,.02],[.1*k,len+.04*k,0]],.024*k,n(12,6,3));
      }
      drum(q,len,k);
    }
    const q=group(host,at.at(-1).clone().sub(base).toArray());
    aim(q,vec(tip));tool(q,w);
  };
  const torch=(q,w,y=.34,flare=.62)=>{
    F.rod(q,iron,[0,.08*w,0],[0,y-.1,0],.085*w,.062*w,n(12,8,5));
    if(mid)collar(q,bronze,y-.14,.078*w,.018,n(14,8,5));
    F.rod(q,brass,[0,y-.1,0],[0,y,0],.046*w,.03*w,n(10,7,5));
    F.rod(q,spark,[0,y-.01,0],[0,y+flare,0],.034,.003,n(8,5,4));
    F.orb(q,spark,[0,y+.01,0],.05,.07,.05,n(8,6,4));
  };
  // A beam lamp with a claw under it.
  const fingers=(q,w,y,reach)=>{
    for(const s of [-1,1]){
      const k=[s*.19*w,y+.22*w,0];
      F.rod(q,bronze,[s*.04*w,y,0],k,.055*w,.045*w,n(8,6,4));
      F.rod(q,iron,k,[s*.1*w,y+.22*w+reach,0],.05*w,.03*w,n(8,6,4));
      if(mid)F.orb(q,brass,k,.07*w,.07*w,.075*w,n(8,6,4));
    }
  };
  const beam=(q,w)=>{
    F.rod(q,iron,[0,.06*w,0],[0,.42*w,0],.13*w,.16*w,n(12,8,5));
    collar(q,bronze,.42*w,.15*w,.03*w,n(18,10,6));
    F.orb(q,spark,[0,.42*w,0],.115*w,.06*w,.115*w,n(12,8,5));
    const grip=group(q,[0,.1*w,.2*w],[.5,pi/2,0]);
    F.rod(grip,iron,[0,-.06*w,0],[0,.12*w,0],.08*w,.065*w,n(8,6,4));
    fingers(grip,w*.72,.1*w,.16*w);
  };
  const claw=(q,w)=>{
    fingers(q,w,.05*w,.29*w);
    const fire=group(q,[0,.36*w,0]);
    torch(fire,w*.9,.3,.72);
  };
  // A cage round a burning core, with the needle it draws fire through.
  const lantern=(q,w)=>{
    F.rod(q,iron,[0,.02,0],[0,.16*w,0],.06*w,.09*w,n(10,7,5));
    for(const [y,r] of [[.17,.12],[.27,.21],[.4,.23],[.53,.16]])if(mid||y===.4)collar(q,bronze,y*w,r*w,.024*w,n(20,10,7));
    F.orb(q,amber,[0,.36*w,0],.12*w,.16*w,.12*w,n(12,8,5));
    if(mid)for(let i=0;i<5;i++){
      const a=i*tau/5;
      F.thread(q,brass,[[.1,.17],[.2,.27],[.22,.4],[.13,.54]].map(([r,y])=>[r*w*cos(a),y*w,r*w*sin(a)]),.014*w,n(6,3,2));
    }
    const needle=group(q,[0,.5*w,0]);
    torch(needle,w*.8,.34,.5);
  };
  arm([[-.5,.5,.24],[-1.06,.66,.4],[-1.62,.86,.36],[-2.06,1.62,.18],[-1.86,2.34,-.04],[-1.24,2.52,-.3]],1.16,3,beam,[.55,-.62,-.42],.3);
  arm([[-.5,-.2,.26],[-1.1,-.02,.52],[-1.78,-.1,.58],[-2.28,-.6,.44]],1,2,claw,[.1,-1,-.16],1.9);
  arm([[.58,.5,.24],[1.16,.62,.4],[1.72,.94,.34],[2.1,1.7,.14],[1.8,2.36,-.1],[1.42,2.2,-.36]],1.08,3,lantern,[-.03,-1,-.12],3.4);
  arm([[.58,-.24,.26],[1.18,-.16,.5],[1.84,-.34,.54],[2.24,-.92,.38]],.96,2,claw,[-.14,-1,-.16],4.7);
  return high&&((time,move,attack)=>{
    for(const {shoulder,elbow,phase} of moving){
      shoulder.rotation.z=.045*sin(time*.9+phase)+.05*move*sin(time*6.1+phase);
      shoulder.rotation.x=.04*cos(time*.7+phase)-.16*attack;
      elbow.rotation.z=.085*sin(time*1.3+phase*2.1);
      elbow.rotation.x=.05*sin(time*1.1+phase)-.24*attack;
    }
  });
}

// A lotus of white lacquer between the shoulder blades, with veils of glass under it.
function blossom(chest,F){
  const {n,mid,high,range,gold,brass,ivory}=F;
  const white=F.mat(0xb9ad9a,.06,.44),edge=F.mat(0x12b2e0,.1,.25,0x12b2e0,1.5);
  white.vertexColors=true;white.userData.craft=ivory.userData.craft;
  const heart=group(chest,[0,1.52,-.86],[-.1,pi,0]);
  // A petal is a cupped blade: thick at the root, with a keel down its middle.
  const petal=(h,len,width,lean,seed,mark)=>{
    const rows=n(18,9,5),cols=n(10,6,4);
    const at=(u,v,d=0)=>{
      const x=2*v-1,w=width*Math.max(0,sin(pi*Math.min(1,.06+.94*u**.82)))**.72*(1-.1*u);
      return [x*w,len*u,lean*u*u+.16*len*sin(pi*u*.9)+.12*width*x*x-.05*width*Math.exp(-90*x*x)+d];
    };
    const loop=u=>[...range(cols,(_,v)=>at(u,v)),...range(cols,(_,v)=>at(u,1-v,-.035))];
    const piece=F.strip(h,white,range(rows+1,(_,u)=>loop(u)),true);
    const color=new Float32Array((rows+1)*cols*6);
    for(let i=0;i<=rows;i++)for(let j=0;j<cols*2;j++){
      const u=i/rows,v=(j%cols)/(cols-1),x=Math.abs(2*v-1),q=(i*cols*2+j)*3;
      const fleck=sin(u*47+v*21+seed*5)*sin(u*29-v*53+seed*3);
      const age=Math.min(1,.5*Math.max(0,1-u*3.4)+.42*Math.max(0,x*6-5)+.6*Math.max(0,fleck-.5)),line=.95+.05*sin(v*58);
      color[q]=line*(1-.42*age);color[q+1]=line*(1-.55*age);color[q+2]=line*(1-.72*age);
    }
    piece.geometry.setAttribute('color',new T.BufferAttribute(color,3));
    const rim=range(n(33,17,9),(_,t)=>{
      const u=1-Math.abs(2*t-1);
      return at(u,t<.5?0:1,-.012);
    });
    F.thread(h,gold,rim,mid?.021:.03,n(48,18,8));
    if(mid)F.thread(h,gold,range(7,(_,u)=>at(.04+u*.8,.5,.012)),.009,n(14,6,3));
    if(mark)F.lotus(group(h,at(.46,.5,.03)),[0,-.04,0],width*.62,gold,n(5,3,3));
    // A hairline or two in the lacquer.
    if(high)for(let c=0;c<2;c++){
      let u=.24+.3*c+.05*(seed%3),v=c?.26:.72;
      F.thread(h,brass,range(5,(i)=>{
        const p=at(u,v,.004);
        u+=.045+.012*sin(seed*3+i*2.1);v+=(c?1:-1)*.022*(1+sin(i*2.7+seed));return p;
      }),.0026,8);
    }
  };
  for(const [a,len,w,lean,z,seed] of [[.36,.98,.17,-.06,-.1,1],[-.36,.98,.17,-.06,-.1,2],[1.42,.84,.19,.05,-.04,3],[-1.42,.84,.19,.05,-.04,4],
    [.82,1.1,.25,.04,0,5],[-.82,1.1,.25,.04,0,6],[0,1.16,.27,.02,.05,7]])petal(group(heart,[0,0,z],[0,0,a]),len,w,lean,seed);
  // The mantle: petals fan out from the collar over both shoulders, the lowest on top.
  // Each has a root, a direction and the way its face looks.
  const fan=[[[.56,2.6,-.3],[.5,.95,-.3],[-.3,.35,.85],.86,.15,0],[[.7,2.56,-.26],[.85,.62,-.2],[-.35,.55,.75],1,.19,0],
    [[.78,2.5,-.12],[1,.26,-.16],[-.15,.75,.65],1.1,.22,0],[[.78,2.44,.1],[1,-.16,.02],[.05,.75,.65],1.12,.24,1],
    [[.66,2.42,.3],[.86,-.52,.2],[.2,.5,.84],1.06,.25,1],[[.46,2.4,.46],[.42,-.9,.2],[.1,.2,.97],.98,.23,0]];
  for(const s of [-1,1])fan.forEach(([p,d,face,len,width,mark],i)=>{
    const h=group(chest,[s*p[0],p[1],p[2]]),y=vec([s*d[0],d[1],d[2]]).normalize(),z=vec([s*face[0],face[1],face[2]]);
    z.addScaledVector(y,-z.dot(y)).normalize();
    h.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z));
    petal(h,len,width,-.08,i+11+s,mark&&mid);
  });
  // The clasp that gathers the petals.
  F.leaf(heart,gold,[0,.13,.17],.42,.12,pi,-.04);
  if(mid){
    F.leaf(heart,F.blue,[0,.07,.2],.27,.07,pi,-.03);
    for(const s of [-1,1])F.leaf(heart,gold,[s*.03,.05,.15],.34,.06,pi+s*.72,-.05);
  }
  // Veils of glass: lit along the hem, clear between. From far off only the light remains.
  const glass=high&&new T.MeshStandardMaterial({color:0x35566e,metalness:.2,roughness:.12,emissive:0x0c5b74,
    emissiveIntensity:.35,transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false});
  const veils=[];
  const veil=(pin,angle,len,width,fall,phase)=>{
    const h=group(heart,pin,[0,0,angle],high),cols=14,rows=22;
    const at=(u,v)=>{
      const x=2*v-1,w=width*(.08+.92*sin(pi*(.04+.56*u**.8))**1.3)*Math.max(0,1-u**3.2)**.75;
      return [x*w+.1*sin(u*5+phase)*u,-len*u+.16*len*x*x*u,fall*u**1.35+.09*sin(7*v+phase+4*u)*(.4+u)];
    };
    if(high){
      const sheet=F.strip(h,glass,range(rows+1,(_,u)=>range(cols+1,(__,v)=>at(u,v))));
      sheet.userData.joint=true;sheet.castShadow=false;
      veils.push({h,phase,angle});
    }
    const hem=[...range(n(18,9,5),(_,u)=>at(.06+.94*u,0)),...range(n(18,9,5),(_,u)=>at(1-.94*u,1)).slice(1)];
    F.thread(h,edge,hem,mid?.0075:.016,n(72,24,10)).userData.wisp=true;
  };
  veil([-.06,-.06,.06],-1.02,1.42,.46,.18,.4);
  veil([.06,-.06,.06],.96,1.36,.46,.18,2.1);
  veil([-.02,-.1,.08],-.42,1.72,.44,.5,3.3);
  veil([0,-.12,.1],-.14,2.5,.56,1.1,1.2);
  return high&&((time,move,attack)=>{
    for(const {h,phase,angle} of veils){
      h.rotation.x=-.05*sin(time*2.3+phase)-.3*move-.12*attack;
      h.rotation.z=angle+.05*sin(time*1.9+phase);
    }
  });
}

const loads={P05:conch,P03:quiver,K03:tanks,K05:furnace,P08:blossom,...relics};
export const burden=(chest,F)=>loads[F.id]?.(chest,F);
