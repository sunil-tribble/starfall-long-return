import {group,sides,pi,sin,cos} from './armor-forge.mjs';

// Bridge height, sweep, lens half-height, keel, chin drop and jaw rake.
// The conch and serpent see through separate lenses. Their cheek guards
// continue up to the temples on the outside of each eye.
const profiles={
  P02:[.419,.089,.042,.034,.028,.213],
  P03:[.407,.132,.032,.052,.052,.222],
  P05:[.446,.071,.017,.006,.026,.29],
  P08:[.368,.202,.009,.042,.041,.186],
  K02:[.409,.137,.017,.066,.088,.252],
  K03:[.357,.259,.025,.063,.056,.25],
  K05:[.444,.073,.012,.036,.044,.269],
  K08:[.332,.318,.014,.074,.084,.291],
};

export function visor(h,F,metal){
  const {id,K,shade,high,n,range,strip,gold,brass,dark,iron,steel}=F;
  const [brow,slope,aperture,keel,drop,rake]=profiles[id];
  const guard=id==='P02',conch=id==='P05',cobra=id==='K08',split=conch||cobra;
  if(id==='P08'){
    metal=metal.clone();
    metal.color.setHex(0x15234b);
  }
  const pin=group(h,[0,.45,.04],undefined,true);
  pin.name='Visor';
  const plate=group(pin,[0,-.45,-.04]);
  const jaw=u=>rake*u**(conch?1.9:1.4)-drop;
  const eye=u=>brow+slope*(conch?u**1.5:guard?1-Math.exp(-5*u*u):u);
  const face=(x,y,d=0)=>{
    const u=Math.abs(x),a=1.302*x;
    const chin=Math.max(0,.45-y)/.53;
    const cheek=sin(pi*Math.max(0,y)/.73);
    const blade=keel*(1-.51*y)*(1-u)**2;
    const z=.046+(.419+.036*cheek-.037*chin)*cos(a)+blade;
    const temple=Math.max(0,(y-.46)/.236);
    return [(.391-.126*chin**2+.011*cheek-.097*temple**2)*sin(a),y,z+d];
  };
  const half=n(14,5,3);
  const line=fn=>range(half*2+1,(_,u)=>fn(2*u-1));
  const row=(t,d=0)=>line(x=>face(x,jaw(Math.abs(x))*(1-t)+(.681-.069*x**4)*t,d));
  const shell=strip(plate,metal,range(n(10,4,3),(_,t)=>row(t)));
  shell.userData.band=2*half+1;
  shell.userData.rims=high?[194,105,89,118,146,158,89,164,134,77]:[184,112,127,98];
  // Recess the field of black glass between two metal lips. A finer
  // second strip carries the bright core out to the tapered corners.
  const lens=F.energy.clone();
  lens.color.setHex(K?0xf04d02:shade?0x57eaff:conch?0x02caa8:0x01bde8);
  lens.emissiveIntensity=1.53;
  const pupil=(x,k,d)=>{
    const u=Math.abs(x);
    const w=split?Math.max(.01,1-((u-.381)/.263)**2):guard?1-.597*u:1-.732*u**1.4;
    return face(x,eye(u)+k*aperture*w,d);
  };
  const glass=split?sides.map(s=>fn=>range(half+1,(_,t)=>fn(s*.381+.262*(2*t-1)))):[line];
  const gap=split?2.25:shade?2.48:1.83;
  const fire=high?lens.clone():null;
  if(high){
    fire.color.setHex(K?0xff8507:conch?0x21f0c1:0x49dbff);
    fire.emissiveIntensity=conch?2:3.42;
  }
  for(const arc of glass){
    const trace=(k,d)=>arc(x=>pupil(split?x:x*.916,k,d));
    strip(plate,dark,[trace(-gap,.008),trace(gap,.008)]);
    strip(plate,lens,[trace(-1,.015),trace(1,.015)]);
    if(!high)continue;
    strip(plate,fire,[trace(-.35,.016),trace(.35,.016)]);
    for(const s of sides){
      const k=s*gap;
      strip(plate,s>0?K?brass:gold:steel,[trace(k,.009),trace(k+s*.25,.021),trace(k+s*.64,.009)]);
    }
  }
  const rim=row(0,.004);
  strip(plate,iron,[rim,rim.map(([x,y,z])=>[x*.79,y-.007,z-.129])]);
  if(high){
    strip(plate,K?brass:gold,[rim,row(.019,.011),row(.032,.003)]);
    for(const s of sides){
      const at=(x,y,d)=>face(s*x,y,d);
      if(conch){
        const cheek=range(11,(_,t)=>at(.581+.16*t+.097*sin(pi*t),.143+.515*t,.007));
        F.thread(plate,gold,cheek,.009,10);
        continue;
      }
      const center=cobra?.068:K?.129:.088;
      const rise=(u,t)=>jaw(u)+.021+t*(eye(u)-aperture*gap-.039-jaw(u));
      // The nose iron flares into a cheek flange under the rim. Its
      // changing bevel rolls the highlight towards the hinge.
      const facet=(v,x,t)=>at(x,rise(x,t),.004+v);
      const flange=range(9,(_,t)=>{
        const x=center+t*(K?.216:.025)+.31*t**3;
        const w=.069+.191*sin(pi*t)+.158*t;
        return [facet(.001,x,t),facet(.01,x+.019,t),
          facet(.043,x+.075*w+.029,t),facet(.019,x+.913*w,t),facet(.003,x+w,t)];
      });
      const trim=cobra?brass:K?steel:gold;
      strip(plate,id==='K05'?brass:K?iron:metal,flange);
      strip(plate,trim,flange.map(r=>r.slice(0,2)));
      if(cobra){
        // Scutes meet at a raised central keel above the two narrow eyes.
        for(let j=0;j<3;j++){
          const base=.354+.081*j;
          const scale=range(7,(_,t)=>{
            const x=(.143+.051*j)*t;
            const y=base+.106*t;
            return [at(x,y,.012),at(x,y+.016,.038),at(x,y+.088-.036*t,.01)];
          });
          strip(plate,j%2?iron:metal,scale);
          F.thread(plate,brass,scale.map(r=>r[1]),.004,7);
        }
      }
      if(cobra||id==='K03'||id==='P03'){
        for(let j=0;j<3;j++){
          const blade=range(7,(_,t)=>{
            const u=cobra?.103+.124*j+.461*t:.24+.102*j+.403*t;
            const y=rise(u,.124+.149*j+.41*t);
            const w=(cobra?.076:.04)*sin(pi*t);
            return [at(u,y-w,.027),at(u,y,cobra?.082:.058),at(u,y+w,.024)];
          });
          strip(plate,cobra?steel:metal,blade);
          F.thread(plate,trim,blade.map(r=>r[1]),cobra?.008:.004,7);
        }
      }
      if(id==='P08')continue;
      const ridge=range(7,(_,t)=>{
        const x=.047+.034*sin(pi*t)+(K?.095:guard?.154:.028)*t*t;
        const y=rise(0,t);
        return [at(0,y,.034),at(.63*x,y,.02),at(x,y,0)];
      });
      strip(plate,K?metal:iron,ridge);
      if(id==='K05'||id==='K03')F.thread(plate,brass,ridge.map(r=>r[1]),.004,7);
      if(guard||id==='K02'){
        for(let i=0;i<4;i++){
          const vent=range(5,(_,t)=>{
            const x=.026+.097*t,y=.069+.044*i+.031*t;
            return [at(x,y,.033),at(x,y+.008,.039),at(x,y+.019,.027)];
          });
          strip(plate,steel,vent);
        }
      }
    }
  }
  // Slide aft only once the jaw has cleared the nose. The entire casting
  // rides a single pivot, including its light strip in the army palette.
  function pose(move,attack){
    const t=Math.min(1,Math.max(0,2*move,2.16*attack));
    const open=1-t*t*(3-2*t);
    pin.rotation.x=-1.273*open;
    pin.position.z=.04-.247*open**4;
    pin.position.y=.45+.03*open;
  }
  pose(0,0);
  return pose;
}
