import { group, tau, sin, cos, sides } from './armor-forge.mjs';
import { zero, joint, race, setting, rib, fillet } from './divine-metal.mjs';
import { radiance } from './divine-light.mjs';

// Four recessed planes of openwork surround the crown. The spokes stay
// fixed on the backplate, while the engraved outer races can counterturn.
export function nimbus(chest, f) {
  const {n,mid,high,gold,brass,light,blue,energy,sky,flame,white,thread,ring,rod,stud} = f;
  const disc=joint(chest,'Vishvarupa · sun wheel',[0,3.312,-1.313]);
  const outer=joint(disc,'Vishvarupa · zodiac',[0,0,-.169]);
  const inner=joint(disc,'Vishvarupa · lunar race',[0,0,.124]);
  race(outer,f,2.749,.339,n(57,30,12),blue,sky,gold);
  race(inner,f,1.591,.195,n(39,24,9),brass,white,energy);
  race(disc,f,2.291,.129,24,blue,sky,energy,false);
  const rungs=[[.784,.052,gold],[.927,.021,sky],[1.17,.045,brass],[1.29,.018,gold],
    [1.801,.032,gold],[2.086,.018,light],[2.193,.059,gold],[2.419,.021,sky],[2.998,.026,brass]];
  for(const [r,w,metal] of rungs)if(mid||w>.03)ring(disc,metal,zero,r,w,zero,n(116,48,21));
  const count=mid?24:12;
  for(let i=0;i<count;i++){
    const p=group(disc,zero,[0,0,i*tau/count]);
    const tall=i%2===0;
    rod(p,brass,[0,.846,.031],[0,2.801,-.187],tall?.067:.027,.043,6);
    if(mid) {
      const flower=[[.786,.037,.023,.018],[1.105,.048,.126,.057],[1.271,.038,.105,.106],[1.531,.023,.004,.036]];
      rib(p,f,gold,flower);
      stud(p,flame,[0,1.176,.153],.046);
      const petal=[[1.622,-.066,.029,.016],[1.837,-.035,.113,.062],[1.992,-.048,.166,.107],
        [2.183,-.047,.069,.044],[2.369,-.094,.013,.009]];
      rib(p,f,tall?blue:brass,petal);
      if(high){
        fillet(p,f,light,petal,.015);
        if(tall)setting(p,f,[0,1.946,.072],.12,false);
        else f.leaf(p,gold,[0,1.783,.067],.358,.067,0,-.049);
        for(const s of sides)thread(p,brass,[[.034*s,1.622,-.022],[.133*s,1.782,.064],
          [.234*s,1.938,.049],[.224*s,2.101,.018],[.146*s,2.061,.016]],.022,13);
      }
    }
    if(!tall)continue;
    const blade=[[2.311,.039,.029,.027],[2.517,.076,.1,.061],[2.788,.118,.063,.036],
      [2.956,.112,.121,.096],[3.176,.037,.052,.063],[3.474,-.092,.003,.014]];
    rib(p,f,gold,blade);
    if(mid) {
      fillet(p,f,light,blade,.016);
      rod(p,blue,[0,2.291,-.041],[0,2.601,.127],.078,.084,8);
      stud(p,energy,[0,2.541,.198],.062);
      if(high){
        setting(p,f,[0,2.937,.198],.081,false);
        for(const s of sides)f.horn(p,brass,[[.144*s,2.44,.021],[.093*s,2.77,.158],
          [.182*s,3.044,.117],[.109*s,3.246,.062]],[.043,.074,.039,.002],17,7);
      }
    }
  }
  if(high){
    for(let i=0;i<120;i++){
      const a=i*tau/120, r=i%5?2.104:2.059;
      rod(disc,i%5?light:sky,[r*sin(a),r*cos(a),.029],[2.182*sin(a),2.182*cos(a),.037],.011,.019,5);
    }
    for(let i=0;i<12;i++){
      const p=group(outer,zero,[0,0,(i+.5)*tau/12]);
      rib(p,f,gold,[[2.811,.043,.024,.021],[3.015,.016,.092,.051],[3.249,-.029,.007,.009]]);
      stud(p,white,[0,3.051,.077],.039);
    }
  }
  // Finish the centre with a solar medallion. It becomes visible over the
  // shoulder in a profile shot, where the caster no longer covers the axis.
  if(mid){
    setting(disc,f,[0,0,.181],.524,true);
    setting(disc,f,[0,0,-.146],.475,false).rotation.y=Math.PI;
    ring(disc,sky,[0,0,.239],.701,.023,zero,n(61,27,13));
    for(let i=0;i<16;i++){
      const a=i*tau/16;
      rod(disc,light,[.51*sin(a),.51*cos(a),.246],[.779*sin(a),.779*cos(a),.119],.036,.012,7);
    }
  }
  const glow=radiance(disc,f,3.642,0x28acf9,.844,.363);
  const dawn=radiance(group(disc,[0,0,.34]),f,2.298,0xffb855,.89,.236);
  return (t,power)=>{
    disc.rotation.y=.062*sin(.679*t);
    outer.rotation.z=t*.137+.113*power;
    inner.rotation.z=-.371*t-.179*power;
    if(glow)glow.value=.693+.176*sin(t*1.678)+.429*power;
    if(dawn)dawn.value=.821+.429*power;
  };
}
