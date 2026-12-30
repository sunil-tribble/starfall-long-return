import { group, sin, cos, pi, tau, sides } from './armor-forge.mjs';
import { flat, zero, joint, rib, fillet, setting, stock } from './divine-metal.mjs';
import { radiance } from './divine-light.mjs';

function gada(hand,f) {
  const { high,mid,n,brass,gold,light,iron,rod,shell,thread,ring,stud } = f;
  rod(hand,iron,[0,-.418,0],[0,1.603,0],.081,.119);
  for(let j=0;j<7;j++){
    const y=j===0?-.454:j===1?-.291:.361+(j-2)*.196;
    rod(hand,j===0?light:gold,[0,y-.094,0],[0,y+.058,0],.115,.134);
    if(mid)ring(hand,brass,[0,y+.053,0],.131,.023,flat);
  }
  const dome=group(hand,[0,1.686,0]);
  shell(dome,brass,[[-.681,.131],[-.524,.324],[-.31,.47],[-.127,.517],
    [.12,.517],[.34,.475],[.523,.334],[.612,.167],[.714,.031]],n(40,17,8));
  for(const s of sides){
    const g=group(dome);
    g.scale.y=s;
    ring(g,gold,[0,.123,0],.537,.04,flat,n(48,20,8));
    ring(g,gold,[0,.536,0],.356,.046,flat,n(42,18,8));
    for(let i=0;i<n(14,9,5);i++){
      const p=group(g,zero,[0,i*tau/n(14,9,5),0]);
      const plate=[[.121,.537,.018,.021],[.252,.503,.101,.076],[.37,.448,.092,.09],
        [.512,.353,.055,.046],[.569,.307,.007,.021]];
      rib(p,f,gold,plate);
      if(high) {
        fillet(p,f,brass,plate,.011);
        thread(p,light,[[0,.182,.57],[0,.338,.538],[0,.497,.423]],.009,9);
        stud(p,light,[0,.351,.542],.026);
      }
    }
  }
  if(mid)for(let i=0;i<21;i++){
    const g=group(dome,zero,[0,i*tau/21,0]);
    f.panel(g,gold,[[-.063,0,.533],[0,-.081,.533],[.062,0,.533],[0,.081,.533]],.025);
    stud(g,light,[0,0,.562],.024);
  }
}

function conch(h,f) {
  const { high,mid,n,pearl,gold,light,brass,strip,range,thread } = f;
  // The whorls wind round a descending axis. Cupping the terminal lip
  // reveals the interior instead of capping the shell at the aperture.
  const p=group(h,[0,.034,0],[.242,1.336,-.416]);
  const nacre=stock(pearl,0xfff6de,.214);
  nacre.metalness=.128;
  nacre.roughness=.29;
  const whorl=(t,a,lift=0)=>{
    const w=5.333*pi*t, swell=Math.exp(-((t-.868)**2)/.064);
    const r=.013+t*t*.178+.052*swell+.032*t**15+lift;
    const curve=r*(1+.054*sin(17.34*w+a*3)+.031*sin(7*a+2*w));
    const path=.007+t*t*.119;
    return [sin(w)*(path+curve*cos(a)),.328-.387*t-.178*t**5+curve*sin(a),cos(w)*(path+curve*cos(a))];
  };
  strip(p,nacre,range(n(143,47,17),(_,t)=>range(n(24,11,6),k=>
    whorl(t,tau*k/n(24,11,6)))),true);
  f.shell(p,nacre,[[-.201,.102],[-.149,.218],[-.033,.266],[.076,.249],
    [.161,.19],[.23,.121],[.265,.084],[.307,.042]],n(25,14,7));
  if(mid){
    for(const a of [0,pi/2,pi*1.43])thread(p,gold,range(77,(_,t)=>whorl(t,a,.004)),high?.011:.017,76);
    thread(p,light,range(32,(_,t)=>whorl(1,t*tau)),.019,32);
    f.orb(p,brass,[0,.323,0],.045);
  }
  if(high)for(let j=0;j<16;j++){
    const u=.728+.016*j;
    thread(p,j%3?nacre:light,range(14,(_,v)=>whorl(u+.012*v,-1.49+v*2.968,.003)),.005,13);
  }
}

function discus(p,f) {
  const {n,mid,high,ring,rod,gold,light,flame,white} = f;
  ring(p,flame,zero,.437,.025,flat,n(62,26,12));
  ring(p,gold,zero,.481,.037,flat,n(67,29,12));
  ring(p,light,zero,.283,.016,flat,n(51,21,9));
  if(high)ring(p,flame,zero,.583,.009,flat,65);
  setting(p,f,zero,.117,false).rotation.x=-pi/2;
  for(let j=0;j<n(24,12,6);j++){
    const g=group(p,zero,[0,j*tau/n(24,12,6),0]);
    if(j%2===0)rod(g,light,[0,0,.09],[.079,0,.458],.019,.011,4);
    if(!mid)continue;
    const blade=group(g,[0,0,.441],flat);
    f.panel(blade,gold,[[-.068,0],[.164,.131],[.061,.043],[.049,-.034]],.021,.017);
    f.stud(g,j%3?white:flame,[0,.028,.467],.026);
    if(high)f.thread(g,flame,[[0,.002,.16],[.036,.017,.283],[.103,0,.327],[.082,-.014,.443]],.007,9);
  }
  f.orb(p,white,zero,.071,.126,.071);
}

function lotus(p,f){
  const {n,high,mid,energy,sky,pearl,white,light}=f;
  for(let j=0;j<n(18,11,6);j++){
    const g=group(p,[0,-.193,0],[0,j*tau/n(18,11,6),0]);
    const angle=[1.361,.739,.339][j%3];
    const tilt=group(g,[0,0,.026],[angle,0,0]);
    const leaf=[[0,.022,.019,.009],[.109,.065,.081,.051],[.243,.06,.1,.052],
      [.344,.017,.082,.048],[.422,-.023,.035,.026],[.498,-.037,.002,.008]];
    rib(tilt,f,[pearl,energy,sky][j%3],leaf,.021);
    if(high)fillet(tilt,f,j%3?white:light,leaf,.008);
    if(mid)f.rod(g,light,zero,[.073,.169,.105],.009,.006,4);
  }
  f.orb(p,white,[0,-.008,0],.087,.177,.087);
}

function stars(p,f,spiral){
  const { n,high,mid,ring,thread,range,stud,orb,flame,sky,white }=f;
  orb(p,white,zero,.094);
  for(let i=0;i<(spiral?3:4);i++){
    const h=group(p,zero,[spiral?.184:1.023+.384*i,i*2.157,spiral?.126:.387*i]);
    if(spiral){
      const arm=range(n(49,23,9),(_,u)=>{
        const a=7*u,r=.026+.482*u;
        return [r*sin(a),.027*sin(14*u),r*cos(a)];
      });
      thread(h,i===0?white:sky,arm,.012,arm.length);
      if(mid)for(const [k,[x,y,z]] of arm.entries()){
        const twist=.08*sin(k*8.71+i*3.67);
        stud(h,k%4?sky:flame,[x+twist,y+twist,z+.057*cos(k*71)],.011+.015*sin(k*1.83)**4);
        if(high)for(const s of sides)stud(h,white,[x*s,y+.137*sin(k*4.42),z*s],.008+.014*sin(k*3.13+i)**2);
      }
    }else{
      const r=.218+i*.067;
      ring(h,i%2?flame:white,zero,r,.011,zero,n(47,17,8));
      orb(h,i%2?flame:sky,[r,0,0],.038+.009*i);
      if(high)for(let k=0;k<14;k++)stud(h,white,[r*sin(k),r*cos(k),.036*sin(k*13)],.012);
    }
  }
}

// The hand and its sacred object have separate poles. A disc or spiral
// can turn without winding up the wrist as the palm opens under load.
export function attribute(hand,f,kind){
  if(kind==='mace') { gada(hand,f); return; }
  const p=joint(hand,'Vishvarupa · '+kind,[0,kind==='conch'?.623:.548,.217]);
  if(kind==='conch')conch(p,f);
  else if(kind==='lotus')lotus(p,f);
  else if(kind==='discus')discus(p,f);
  else stars(p,f,kind==='galaxy');
  if(kind==='orbit')p.scale.setScalar(.789);
  const blue=kind==='lotus'||kind==='galaxy';
  const flux=kind!=='conch'&&radiance(p,f,blue?.89:1.119,blue?0x47cfff:0xff9a24,1.411,.129);
  return (t,side,i,power,air)=>{
    const turn=kind==='conch'?.213*sin(t*1.137):t*(kind==='discus'?2.443:1.016);
    const tilt=kind==='discus'||kind==='galaxy'?side*.506:0;
    p.rotation.set(.257+.084*air,turn+i,tilt+.109*air,'ZXY');
    p.position.y=(kind==='conch'?.589:.54)+.038*air+.137*power;
    if(flux)flux.value=1.357+.151*air+.741*power;
  };
}
