import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';

// Inlays sit over the large field-color panel. Their depth is kept inside
// the arm's draw plane, especially under the string of the three archers.
export function medallion(chest,F){
  const {id,K,high,gold,brass,light,iron,lens,energy,blue,ivory,
    stud,orb,leaf,ring,panel,thread}=F;
  const g=group(chest,[0,1.933,.813]);
  const gem=id==='P15',fire=id==='K16',sun=id==='K13';
  if(gem){
    // A kite-cut sapphire with a pair of nested chamfered settings.
    const bezel=(r,y,z)=>[[0,-r*y,z],[r,0,z],[0,r*y,z],[-r,0,z]];
    panel(g,iron,bezel(.481,.839,0),.129);
    panel(g,gold,bezel(.447,.811,.057),.121);
    panel(g,brass,bezel(.333,.809,.139),.059);
    panel(g,lens,bezel(.287,.845,.163),.086);
    panel(g,energy,bezel(.201,.712,.211),.051);
    for(const s of sides){
      const h=group(g);h.scale.x=s;
      thread(h,light,[[0,-.363,.107],[.442,0,.106],[0,.351,.103]],.013);
      leaf(h,ivory,[.283,-.059,.104],.285,.079,-1.184,-.166);
      if(high)for(let i=0;i<8;i++){
        stud(h,light,[i*.048,.252-i*.034,.149],.018);
        stud(h,light,[i*.048,-.252+i*.034,.149],.018);
      }
    }
    return;
  }
  if(fire||sun){
    ring(g,light,[0,0,.21],.266,.016);
    if(high){
      for(let i=0;i<24;i++){
        const h=group(g,[0,0,0],[0,0,i*pi/12]);
        F.rod(h,fire?gold:brass,[0,.131,.239],[0,.229,.207],.011,.006,5);
        if(!(i%2))stud(h,fire?energy:light,[0,.193,.232],.018);
      }
      if(sun){
        // Embossed solar disk with a brow, bridge and mouth in low relief.
        const face=group(g,[0,0,.211]);
        orb(face,gold,[0,0,0],.137,.156,.047,14);
        panel(face,light,[[-.031,-.037,.043],[0,.073,.042],[.027,-.036,.043]],.027);
        for(const s of sides){
          const h=group(face);h.scale.x=s;
          thread(h,brass,[[.007,.039,.048],[.046,.057,.05],[.108,.044,.037]],.011);
          thread(h,light,[[.026,.023,.047],[.057,.012,.053],[.093,.027,.046]],.009);
          thread(h,brass,[[0,-.084,.046],[.026,-.086,.044],[.057,-.074,.039]],.006);
        }
      }
    }
  }
  if(!fire&&!sun&&!K){
    for(let i=0;i<8;i++){
      const h=group(g,[0,0,.223],[0,0,i*pi/4]);
      leaf(h,i%2?light:ivory,[0,.019,0],.199,.051,0,-.037);
    }
    orb(g,lens,[0,0,.249],.062,.058,.017,9);
    for(const s of sides){
      const h=group(g);h.scale.x=s;
      panel(h,blue,[[.037,-.326,.039],[.319,-.093,.063],[.49,.099,.016],[.257,-.251,.033]],.051);
      thread(h,gold,[[.039,-.334,.032],[.264,-.247,.067],[.495,.132,.035]],.018);
    }
  }
}

export function palmTree(g,F){
  const {high,brass,gold,light,thread,horn}=F;
  horn(g,brass,[[0,-.116,0],[-.011,.049,.006],[0,.186,.017]],[.037,.017,.013],9,6);
  thread(g,light,[[-.113,-.123,0],[0,-.095,.007],[.116,-.121,0]],.012);
  for(const s of sides)for(let i=0;i<3;i++){
    const x=s*(.213-i*.039),y=.048+i*.131;
    const a=[0,.162,.018],b=[x*.631,.216+i*.078,.037],c=[x,y,.023];
    horn(g,gold,[a,b,c],[.01,.026,.002],7,5);
    if(high)thread(g,brass,[a,[b[0],b[1]-.024,.033],c],.007);
  }
}

export function warPlate(g,s,F){
  const {high,brass,armor,gold,iron,light,lens,energy,stud,panel,thread,leaf}=F;
  const p=group(g);p.scale.x=s;
  // Ashwatthama's double swept shoulder blades carry a hammered gold edge
  // on the front and a second guard wrapping the quiver on the back.
  for(const u of sides){
    const wing=group(p,[0,0,.057*u]);
    wing.scale.z=u;
    const edge=[[-.21,.148,.523],[.164,-.063,.68],[.616,.019,.569],
      [1.218,.631,.245],[.994,.548,.352],[.341,.584,.419],[-.131,.438,.494]];
    panel(wing,iron,edge,.091,.28);
    panel(wing,armor,edge.map(([x,y,z])=>[x*.941,y+.024,z+.057]),.094);
    thread(wing,gold,[[-.192,.127,.58],[.156,-.069,.734],[.614,.023,.627],[1.168,.632,.324]],.023);
    if(high){
      panel(wing,iron,[[.169,.081,.729],[.703,.257,.588],[.954,.496,.448],[.37,.443,.611]],.078);
      thread(wing,brass,[[.252,.091,.756],[.716,.288,.625],[.906,.469,.494]],.014);
      thread(wing,light,[[-.104,.488,.553],[.272,.609,.522],[.96,.57,.433],[1.148,.65,.327]],.019);
      leaf(wing,brass,[.504,.234,.684],.378,.065,-.893,-.18);
      for(let j=0;j<6;j++)stud(wing,light,[.093+j*.09,.091+j*.012,.726-j*.019],.014);
    }
  }
  const bridge=[[-.126,.433,.531],[.321,.577,.48],[.961,.563,.403],[1.184,.632,.274],[.603,.017,.594]];
  F.strip(p,armor,bridge.map(([x,y,z])=>F.range(9,(_,u)=>[
    x,y+.107*sin(pi*u),(2*u-1)*z
  ])));
  for(const v of [-.56,0,.56]){
    const line=bridge.slice(0,4).map(([x,y,z])=>[x,y+.107*cos(pi*v*.5),z*v]);
    thread(p,v?brass:gold,line,.019);
  }
  panel(p,lens,[[-.109,.118,.732],[.047,.242,.733],[.331,.198,.767],[.128,.108,.817]],.031);
  thread(p,energy,[[.016,.166,.778],[.132,.189,.814],[.247,.196,.806]],.012);
}

export function quiverFire(pack,F){
  const {high,iron,brass,gold,light,lens,energy,thread,panel,shell,rod,orb}=F;
  shell(pack,iron,[[-1.143,.171,.179],[-.967,.383,.274],[.233,.517,.269],[.779,.451,.216]]);
  panel(pack,brass,[[0,-1.199,.211],[.411,-.72,.216],[.467,.659,.227],[0,.817,.247],[-.467,.659,.227],[-.411,-.72,.216]],.177);
  panel(pack,iron,[[0,-1.121,.251],[.296,-.761,.292],[.408,.64,.271],[0,.724,.317],[-.408,.64,.271],[-.296,-.761,.292]],.128);
  for(let i=0;i<8;i++){
    const y=-.819+i*.109;
    rod(pack,energy,[-.109,y,.425],[.109,y,.425],.024);
    if(high)rod(pack,lens,[-.141,y+.01,.408],[.141,y+.01,.408],.048);
  }
  for(const s of sides){
    const h=group(pack);h.scale.x=s;
    thread(h,gold,[[0,-1.101,.312],[.267,-.743,.343],[.336,.183,.333],[.405,.578,.321]],.023);
    if(high){
      thread(h,iron,[[.222,-.89,.283],[.51,-.662,.144],[.479,.094,.103],[.627,.711,.03]],.066);
      rod(h,gold,[.599,.609,.048],[.642,.792,.029],.082,.084);
      orb(h,brass,[.635,.764,.021],.089,.121,.098,10);
      for(let i=0;i<6;i++)orb(h,light,[.253,-.731+.126*i,.359],.025,.025,.019,7);
    }
  }
  for(let i=-2;i<=2;i++){
    const p=group(pack,[i*.277,0,.082],[.133,.09*i,.243*i]);
    for(const y of [-.419,.521,.978,1.226,1.39]){
      rod(p,brass,[0,y,0],[0,y+.071,0],.121,.116);
      if(high)F.ring(p,light,[0,y+.034,0],.118,.009,[pi/2,0,0],11);
    }
    if(high){
      const back=group(p,undefined,[0,pi,0]);
      panel(back,gold,[[-.126,1.527,.058],[0,2.159,.047],[.126,1.527,.058],[0,1.621,.037]],.087);
      panel(back,lens,[[-.077,1.583,.077],[0,2.087,.07],[.077,1.583,.077],[0,1.651,.068]],.074);
    }
  }
}

export function orbitals(g,F){
  const {id,high,energy,lens,brass,gold,light,rod,leaf,ring,stud,thread,range}=F;
  if(id!=='K16'||!high)return;
  // Each core spins with the hand. Interrupted filaments and a pair of
  // diagonally wound meridians describe the path of the charge in depth.
  for(let i=0;i<6;i++){
    const q=group(g,undefined,[.329+i*.317,i*.963,.337*i]);
    const arc=range(28,(_,u)=>{
      const r=.205+.023*sin(u*8+i),a=u*5.067+i;
      return [r*cos(a),r*sin(a),.041*sin(a*3+i)];
    });
    thread(q,i%2?energy:gold,arc,.009,26);
    stud(q,light,arc[0],.019);
  }
  const equator=group(g,undefined,[.138,.671,1.24]);
  ring(equator,brass,[0,0,0],.437,.023);
  ring(equator,energy,[0,0,0],.407,.008);
  for(let i=0;i<12;i++){
    const h=group(equator,undefined,[0,0,i*tau/12]);
    if(i%3===0)leaf(h,gold,[0,.346,0],.223,.055);
    else rod(h,light,[0,.394,0],[0,.46,0],.008);
    stud(h,lens,[0,.44,.025],.018);
  }
}
