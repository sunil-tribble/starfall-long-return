import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';

const {abs,min,exp}=Math;
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
const swell=x=>exp(-x*x);
const span=(a,b,t)=>a+t*(b-a);

// A plate is one continuous sheet with turned-under edges. Its position
// function takes intrinsic coordinates across and up the sheet, and the
// height above it. Chased borders use the same coordinates as the metal.
export function plate(g,F,material,at,cols,rows,thickness=.066,bevel=.024){
  const {range,strip,mid,high}=F;
  if(!mid)return strip(g,material,range(rows,(_,v)=>range(cols,(_,u)=>at(u,v,0))));
  function samples(n,b){
    const points=range(high?n:Math.max(2,n-2),(_,t)=>[b+(1-2*b)*t,0,1]);
    const edge=high?[[.002,-thickness,.28],[0,-thickness*.45,.54],[.12*b,-thickness*.19,.87],[.46*b,-.002,1.06]]:[[0,-thickness,.43]];
    return edge.concat(points,edge.map(([x,d,c])=>[1-x,d,c]).reverse());
  }
  const along=samples(cols,bevel),up=samples(rows,min(.13,bevel*cols/rows)),colors=[];
  const piece=strip(g,material,up.map(([v,y,b])=>along.map(([u,x,a])=>{
    const shade=min(a,b)*(1-.15*swell((1-v)*8));
    colors.push(shade,shade,shade);
    return at(u,v,min(x,y));
  })));
  piece.geometry.setAttribute('color',new globalThis.THREE.Float32BufferAttribute(colors,3));
  return piece;
}

// Profile of a flared strip of hammered gold on the original plate.
// The return and burnished high edge share vertices all the way around.
export function border(g,F,m,at,samples,w,d=.021){
  const profile=F.high?[[0,-.007],[.07,.4*d],[.21,.87*d],[.86,d],[.97,.72*d],[1,-.004]]:[[0,0],[.66,d],[1,0]];
  F.strip(g,m,profile.map(([v,z])=>F.range(samples,(_,u)=>at(u,v*w,z))));
}

// A tailored rib cage with obliques below the armhole and the upper
// trapezius merging into the neck. The back has a recessed spinal channel.
function foundation(g,F){
  const {n,range,strip,iron,mid,high,heavy}=F;
  const ribs=[[-.18,.642,.414],[.12,.706,.461],[.38,.718,.452],[.71,.726,.439],[1.03,.768,.465],
    [1.329,.838,.485],[1.591,.932,.512],[1.778,.996,.552],[1.986,1.068,.577],
    [2.139,1.102,.578],[2.281,1.099,.557],[2.398,1.035,.519],[2.477,.883,.477],
    [2.568,.656,.429],[2.632,.427,.371],[2.654,.284,.253]];
  const profile=high?ribs:(mid?[0,1,3,5,6,8,10,12,13,15]:[0,3,5,8,10,13,15]).map(i=>ribs[i]);
  const steps=n(44,20,10);
  strip(g,iron,profile.map(([y,width,depth])=>range(steps,i=>{
    const a=tau*i/steps,s=sin(a),c=cos(a),w=abs(s),x=w*width;
    const pec=swell((y-1.997)/.38)*swell((x-.442)/.416);
    const lat=swell((y-1.751+x*.37)/.573)*swell((w-.731)/.337);
    const groove=swell(w/.115)*ease((y-.82)*1.86);
    const b=depth+(c>0?.084*pec-.012*groove:.073*lat-.041*groove);
    const shoulder=ease((y-2.24)/.39);
    return [s*(width+.052*lat*(heavy?1:.48)),y-.051*w*shoulder,b*c*(1+.164*s*s)-.026*shoulder];
  })),true);
}

function gorget(g,F){
  const {range,strip,n,mid,high,elder,id,solar,heavy,type,gold,brass,armor,iron,accent}=F;
  const upright=type===15||type===16||id==='K18'||id==='P25';
  const tall=upright?.179:heavy?.083:.051;
  const at=(a,v,d)=>{
    const c=cos(a),s=sin(a);
    const cut=1-.86*ease((c-.56)/.398);
    const r=.652-.212*v-.027*sin(pi*v)+.076*ease((c-.51)*2.05)+d;
    return [s*(r+.081*(1-v)),2.301+v*(.282+tall*cut)-.019*c-.026*c**8,r*c*(.943-.038*c)];
  };
  const loop=(m,profile)=>strip(g,m,profile.map(([v,d])=>{
    const count=n(52,20,10);
    return range(count,i=>at(tau*i/count,v,d));
  }),true);
  loop(solar?brass:upright?iron:armor,mid?[[0,0],[.327,.017],[.67,.018],[.898,.028],[1,.04],[1,-.173],[.42,-.158]]:
    [[0,0],[1,.036],[1,-.116]]);
  if(!mid)return;
  loop(gold,[[.835,.02],[.866,.045],[.975,.058],[1,.043],[1,.011]]);
  loop(armor===accent||elder?brass:accent,[[.355,.006],[.453,.035],[.721,.037],[.754,.023]]);
  if(high){
    loop(brass,[[.311,.019],[.352,.034],[.38,.027]]);
    for(let i=0;i<24;i++){
      const a=tau*(i+.5)/24;
      F.orb(g,i%4===0?F.lens:gold,at(a,.599,.039),.021,.027,.021,7);
    }
  }
}

// Split abdominal lames flare up into the armholes. The central ridge
// overlaps the inner hinge of each half. The exposed underplate and
// raised reveal are visible as the wearer turns to draw the bow.
function fauld(parent,F,back,mounts){
  const {id,n,heavy,solar,shade,mid,high,K,type,iron,armor,steel,accent,gold,brass}=F;
  const long=type===5||id==='K21';
  const split=!long&&!shade;
  const count=back?3:long?2:solar||shade?4:3;
  const depth=back?.472:.508;
  const waist=(l,y,d)=>{
    const a=l*(heavy?1.063:.968);
    const x=.834+.119*y;
    const r=depth+.107*ease((y-.17)/1.3)+d;
    return [(x+d*.326)*sin(a),y,r*cos(a)*(1+.217*l*l)];
  };
  const liner=(u,v,d)=>waist(2*u-1,.027+1.552*v,d-(high&&split&&!back?.031:0));
  if(mid)F.strip(parent,long&&!back?accent:iron,F.range(n(8,4),(_,v)=>F.range(n(21,9),(_,u)=>liner(u,v,0))));
  const rise=long?.273:shade?.391:heavy?.641:solar?.559:.498;
  const h=(long?1.35:1.255)/count;
  for(let j=0;j<count;j++){
    // Front and rear can have different counts. Share pivots by height
    // so paired flanks turn together and occupy one palette slot.
    const pivot=mounts[Math.round(j*mounts.length/(count-1))];
    const g=pivot?(back?group(pivot,[0,0,0],[0,pi,0]):pivot):parent;
    const jh=h*j-.072,yaw=rise+.062*sin(pi*j/count);
    const tint=long&&!back?accent:K&&!F.hero&&j===0?iron:solar&&j%2?gold:armor;
    const at=(u,v,d)=>{
      const l=2*u-1,w=abs(l);
      const ribs=.791+.221*v;
      const y=jh+h*v*ribs+yaw*w**.831+.033*sin(2*pi*w);
      const roll=.104*(1-v)+.021*sin(pi*v);
      return waist(l,y,d+roll+.022);
    };
    if(!high||back||long||shade){
      plate(g,F,tint,at,n(16,7,7),n(5,2,2),.102,.024);
      if(high){
        border(g,F,solar?brass:gold,at,27,.119,.019);
        if(long&&!back){
          border(g,F,gold,(u,v,d)=>at(u,.159+v,d),31,.021,.011);
          for(const sign of sides){
            const flank=(u,v,d)=>{
              const p=sign===1?u:1-u;
              const x=.083+.219*p+(.194+.131*p+.089*sin(pi*p))*v;
              return at(.5+sign*(.328+.14*p-.244*v),x,d+.016+.026*sin(pi*v));
            };
            plate(g,F,F.K?brass:armor,flank,11,7,.052,.063);
            border(g,F,gold,flank,21,.095,.011);
            border(g,F,brass,(t,v,d)=>flank(1-v,t,d),19,.109,.015);
            border(g,F,sign<0?gold:steel,(t,v,d)=>flank(t,.321+v,d),21,.049,.009);
            for(let k=1;k<=4;k++)F.stud(g,brass,flank(.105+.177*k,.532,.014),.021);
          }
        }
      }
    }else for(const sign of sides){
      const side=(u,v,d)=>{
        const r=sign===1?u:1-u;
        const x=.016+.843*r+.091*r*v+.112*(1-r)*(1-v);
        const y=jh+h*(.163+v*(.647+.168*r))+.014*ease(5*r-2)+yaw*x**.741+.047*sin(2*pi*x);
        const crest=1-abs(2*v-1);
        const rib=.049*crest+.124*(1-v)+.016*sin(pi*r);
        return waist(x*sign,y,d+rib+.032);
      };
      // The iron tongue is longer than the exposed enamel. It stays
      // under the next plate as the waist twists, revealing a brass edge
      // and the inset strip between the two leaves on the opening flank.
      const tongue=(u,v,d)=>{
        const r=sign===1?u:1-u;
        const x=.016+.934*r;
        const y=jh+h*(.739+.168*r+.624*v)+.014*ease(5*r-2)+yaw*x**.741+.047*sin(2*pi*x);
        return waist(x*sign,y,d+.026+.024*sin(v*pi)+.016*sin(r*pi));
      };
      F.strip(g,iron,[0,.23,.5,.77,1].map(v=>F.range(18,(_,u)=>tongue(u,v,0))));
      border(g,F,brass,(u,v,d)=>tongue(u,.167+v,d),22,.074,.012);
      const slit=(u,v,d)=>tongue(.236+.561*u,.292+.132*v*sin(pi*u),d+.009);
      border(g,F,K?F.lens:accent,slit,15,1,.008);
      plate(g,F,tint,side,14,7,.077,.046);
      border(g,F,solar?brass:gold,side,24,.109,.017);
      border(g,F,K?brass:steel,(u,v,d)=>side(1-u,1-v,d),22,.11,.017);
      const inset=(u,v,d)=>{
        const r=sign===1?u:1-u;
        return side(.085+.803*u,.166+.18*r+.326*v*sin(pi*u),d);
      };
      border(g,F,solar?brass:accent,inset,24,1,.013);
      for(const t of [.166,.864])F.stud(g,brass,side(t,.729,.004),.019);
    }
    if(!back&&(split||long)&&mid){
      const keel=(u,v,d)=>{
        const x=2*u-1,w=abs(x);
        const width=(long?.121:heavy?.223:solar?.138:.181)*(.337+.487*v+.329*sin(pi*v));
        const y=jh+.061+v*(h+.084)+w*(.233-.157*v);
        return waist(x*width,y,.087+.056*(1-v)+.057*(1-w)+d);
      };
      plate(g,F,solar?armor:K?brass:steel,keel,n(11,5),n(7,3),.119,.053);
      if(high){
        const line=(u,v,d)=>keel(.5+(u-.5)*(.648+.224*v),.141+.798*v,d+.023);
        plate(g,F,solar?gold:tint,line,7,5,.033,.051);
        border(g,F,gold,line,15,.107,.012);
        const central=(t,v,d)=>line(.5+(v-.5)*.34*sin(pi*t),1-.91*t,d);
        border(g,F,solar?brass:accent,central,14,1,.011);
      }
    }
  }
}

function breast(g,F,back){
  const {id,device,type,n,solar,elder,K,mid,high,heavy,shade,archer,armor,accent,iron,gold,brass,steel,light}=F;
  const open=type===5||type===16||device==='dice';
  const wing=device==='lotus'||device==='wing'||device==='swan'||elder;
  const martial=type===2||heavy||device==='bull'||device==='fire';
  const tapered=archer||shade||device==='star';
  // The brow of the breastplate clears the collar. The lower rolled
  // edge follows the pecs into the armholes rather than a cylinder.
  const at=(u,v,d)=>{
    const l=2*u-1,w=abs(l),bow=sin(pi*v),k=sin(.5*pi*w);
    const point=martial?.218:tapered?.122:.195;
    const bottom=1.069+point+.373*w**.917+.049*sin(2*pi*w)-.044*swell((w-.344)/.146);
    const top=2.333+.297*k-.144*ease((w-.673)*3.13)+.086*(back?1:0);
    const y=span(bottom,top,v);
    const width=1.166-.137*(1-v)**2-.044*v**5+(heavy?.025:0);
    const a=l*span(1.033,1.3,v);
    const sternum=.038*swell(w/.154)*(1-.62*v);
    const pec=.072*swell((w-.376)/.344)*swell((v-.547)/.412);
    const seat=back?.554:.621;
    const radius=seat+sternum+pec+.068*bow-.088*v**4-.044*(1-v)**3;
    const r=radius+d;
    return [(width+d)*sin(a),y,r*cos(a)*(1+.192*w*w)];
  };
  plate(g,F,solar?brass:shade?iron:open?accent:armor,at,n(45,17,11),n(18,6,4),.128,.014);
  if(back&&!high)return;
  if(mid){
    border(g,F,solar?gold:brass,at,n(57,19),.074,.026);
    border(g,F,gold,(u,v,d)=>at(1-u,1-v,d),n(55,19),.065,.026);
  }
  // A curved escutcheon under the emblem. A raised centre keel changes
  // its silhouette on the turn, particularly on the white lotus suit.
  const face=(u,v,d)=>{
    const w=abs(2*u-1);
    const breadth=back?.173:open?.31:wing?.249:martial?.207:.226;
    const spanX=(breadth+v*.057)*(.319+.681*v**.443);
    return at(.5+(u*2-1)*spanX,.066+.908*v+.119*w*(1-v),d+.049+.015*(1-w));
  };
  const field=back?iron:solar?armor:elder||type===2&&!K||id==='P03'||type===15?armor:accent;
  plate(g,F,field,face,n(25,9,5),n(14,5,3),.061,.021);
  if(!mid)return;
  for(const s of sides){
    // Both sides advance around the same bevel to keep outward normals.
    const edge=(t,v,d)=>face(s===1?1-v:v,s===1?t:1-t,d);
    border(g,F,solar?brass:gold,edge,n(39,13),.038,.013);
    if(high){
      border(g,F,back?brass:steel,(t,v,d)=>edge(t,v+.067,d),35,.013,.006);
      for(let i=0;i<8;i++){
        const a=.12+i*.105;
        F.stud(g,i%3?brass:light,edge(a,.019,.014),.014);
      }
    }
    // A pair of curved, interlocking side shells sweep out to the
    // deltoid. The keel is pressed into each wing, not a flat decal.
    const cheek=(u,v,d)=>{
      const r=s>0?u:1-u;
      const x0=.05+.199*v-.044*sin(pi*v);
      const x=x0+(.478-.021*v-x0)*r;
      const y=.102+.869*v-.064*r+.034*sin(r*pi)-.13*ease((r-.62)*2.65)*v;
      const rib=1-abs(2*v-1);
      return at(.5+s*x,y,d+.034+.049*(1-r)+.051*rib);
    };
    if(!high)continue;
    const shell=solar?gold:shade?accent:armor;
    plate(g,F,shell,cheek,n(16,6),n(14,5),.084,.037);
    border(g,F,gold,cheek,n(26,9),.072,.018);
    if(high){
      const inset=(t,v,d)=>cheek(t,.186+v+.067*sin(pi*t),d);
      border(g,F,solar?brass:K?iron:accent,inset,32,.106,.011);
      border(g,F,light,(t,v,d)=>inset(t,v+.107,d),32,.029,.012);
      for(let i=0;i<7;i++){
        const a=.119+i*.127;
        F.stud(g,brass,cheek(a,.132+.04*sin(pi*a),.006),.016);
      }
      for(let j=0;j<(solar?5:3);j++){
        const line=(t,v,d)=>{
          const q=s>0?t:1-t;
          return cheek(.056+.837*t,.316+.091*j+(.184+.048*j)*q+v,d);
        };
        border(g,F,solar?light:brass,line,22,.014,.008);
      }
    }
  }
}

export function torso(g,F){
  foundation(g,F);
  gorget(g,F);
  // The upper course is riveted to the breastplate. The lower lames
  // turn progressively towards the hips and telescope under that edge.
  const mounts=[];
  if(F.mid){
    const count=F.high&&(F.solar||F.shade)?3:2;
    for(let i=0;i<count;i++){
      const band=group(g,undefined,undefined,true);
      band.name='Fauld '+i;
      mounts.push(band);
    }
  }
  for(const back of [false,true]){
    const side=back?group(g,[0,0,0],[0,pi,0]):g;
    fauld(side,F,back,mounts);
    breast(side,F,back);
  }
  if(!mounts.length)return;
  const T=globalThis.THREE,turn=new T.Quaternion(),bend=new T.Euler();
  return (chest,hip)=>{
    turn.copy(chest.quaternion).invert().multiply(hip.quaternion);
    bend.setFromQuaternion(turn,'YXZ');
    // Limit travel to the leather slots, including a full fall or parry.
    // Translate about each row's centre so leaning cannot peel off the hem.
    const twist=.262*Math.tanh(bend.y*1.67);
    const pitch=.102*Math.tanh(bend.x*3),bank=.119*Math.tanh(bend.z*3);
    for(let i=0;i<mounts.length;i++){
      const band=mounts[i],weight=1-i/mounts.length;
      const height=.263+.981*(1-weight);
      band.rotation.set(pitch*weight,twist*weight,bank*weight,'YXZ');
      band.position.set(0,-height,0).applyQuaternion(band.quaternion);
      band.position.y+=height+.053*weight*ease((abs(bend.x)+abs(bend.z))/.55);
    }
  };
}
