import {group,sides,pi,cos,sin} from './armor-forge.mjs';

export function helmet(g,F){
  const {type,id,K,n,shade,high,mid,open,armor,blue,accent,gold,brass,light,iron,dark,energy,ivory,
    cloak,hem,shell,orb,rod,thread,horn,ring,seal,panel,leaf,cloth,range}=F;
  const hood=id==='K03'||id==='K05', cobra=id==='K08', mask=id==='P05', guard=id==='P02';
  const base=mask?ivory:hood?(type===5?brass:iron):shade?armor:K?iron:ivory;
  const crown=group(g,[0,0,.035]);
  if(hood)crown.scale.setScalar(.965);
  if(open)openHelm(crown,F,base);
  else{
    shell(crown,dark,[[.03,.21,.26],[.2,.35,.38],[.56,.44,.5],[.81,.364,.398],[.945,.222,.247]]);
    // Cheek planes converge on a pointed chin underneath the visor.
    shell(crown,base,[[.005,.15,.12,.18],[.07,.24,.27,.1],[.35,.39,.405,.04],
      [.52,.407,.45,.014,0,.16],[.563,.409,.417,0,0,.225]],n(22,12,7),
      ([x,y,z],u,v)=>[x,y,z+.084*Math.max(0,v)**12]);
  }
  shell(crown,base,[[open?.656:.62,.48,.55,0,0,open?.002:.092],[open?.714:.68,.5,.56,0,0,open?.006:.09],
    [.85,.441,.482,-.03],[1.025,.32,.36,-.05],[1.108,.135,.16,-.062],[1.115,.01,.01,-.062]]);
  if(mid){
    if(!open)thread(crown,gold,[[-.475,.62,.12],[-.365,.605,.395],[0,.535,.551],[.365,.605,.395],[.475,.62,.12]],.023);
    thread(crown,brass,[[0,open?.679:.54,.561],[0,.77,.548],[0,1,.338],[0,1.11,-.18]],.017);
    shell(crown,iron,[[.04,.18,.19,.1],[.09,.24,.23,.1]]);
  }
  for(const s of sides){
    const h=group(crown); h.scale.x=s;
    if(mask){
      orb(h,dark,[.203,.522,.461],.142,.059,.052).rotation.set(.01,.39,.22);
      orb(h,energy,[.205,.521,.491],.112,.033,.053,9).rotation.set(.01,.38,.23);
    }else if(!open){
      panel(h,energy,[[0,.502,.556],[.326,.603,.368],[.379,.614,.296],[.33,.523,.373],[0,.388,.572]],.013,.027);
      if(mid)panel(h,iron,[[0,.364,.557],[.325,.5,.33],[.275,.34,.381],[0,.04,.365]],.038);
      panel(h,base,[[.02,.343,.561],[.275,.45,.39],[.27,.311,.398],[.039,.072,.398]],.04);
      if(high){
        thread(h,brass,[[.024,.316,.572],[.145,.36,.51],[.264,.415,.414]],.009);
        for(let i=0;i<3;i++)rod(h,iron,[.177+i*.027,.174+i*.028,.464-i*.006],[.232+i*.022,.203+i*.03,.391-i*.009],.009);
      }
    }
    if(!hood){
      const side=group(h,[.411,.525,-.075],[0,pi/2,0]);
      seal(side,[0,0,0],mask?.194:.127);
      if(mid){
        panel(h,base,[[.33,.47,.345],[.48,.61,.02],[.389,.29,.024],[.256,.118,.231]],.064);
        thread(h,gold,[[.446,.601,.079],[.39,.381,.247],[.222,.086,.299]],.018);
      }
      if(high&&!shade&&!mask){
        thread(h,brass,[[.115,.732,.537],[.136,.899,.42],[.071,1.074,.209],[.09,1.038,-.312]],.014);
        leaf(h,armor,[.144,.721,.548],.382,.069,-.541,-.409,true);
      }
      if(!shade&&!mask){
        panel(h,armor,[[0,open?.66:.57,.582],[.393,.635,.431],[.521,.617,.15],[.536,.707,.152],[.312,.791,.38],[0,.766,.578]],.055);
        if(high)thread(h,light,[[0,.764,.591],[.321,.789,.393],[.536,.714,.169]],.015);
      }
    }
    if(id==='K02'){
      const path=[[.348,.782,0],[.774,1.126,-.07],[1.248,1.086,-.086],[1.516,.803,-.024],[1.5,.522,.123],[1.31,.412,.273],[1.167,.553,.262]];
      horn(h,iron,path,[.217,.201,.173,.144,.111,.058,.002],n(28,14,7));
      if(mid){
        const curve=new globalThis.THREE.CatmullRomCurve3(path.map(p=>new globalThis.THREE.Vector3(...p)));
        for(let i=0;i<n(16,8,0);i++){
          const u=i/n(18,9,1);
          rod(h,i<2?gold:brass,curve.getPointAt(u).toArray(),curve.getPointAt(u+.011).toArray(),.231*(1-u**1.55),undefined,n(12,7,4));
        }
        leaf(h,armor,[.29,.82,.27],.61,.108,-.45,-.27,true);
      }
    }
    if(id==='P03'||id==='P08'){
      const w=group(h,[.378,.686,.008],[-.62,1.06,-.05]);
      for(let i=0;i<(shade?1:3);i++)
        leaf(w,shade?gold:ivory,[0,.03,-.034*i],(shade?.91:1.04)-.09*i,shade?.091:.132,.63*i-.18,-.09,true);
    }
    if(mask){
      thread(h,gold,[[.203,.879,.406],[.28,1.128,-.06],[.396,1.019,-.64],[.328,.738,-.81]],.026);
      orb(h,brass,[.328,.737,-.81],.037,.119,.037);
      if(mid)for(let i=0;i<3;i++)horn(h,i===1?iron:dark,[[.195,.79,-.277],[.179+.064*i,.495,-.523],[.258-.062*i,-.04,-.573],[.156+.12*i,-.787,-.83]],[.105,.096,.082,.018],10,6);
    }
  }
  if(guard||id==='P03'||id==='K02'){
    leaf(crown,K?armor:gold,[0,.67,.543],guard?.827:.761,.174,0,-.39,true);
    leaf(crown,accent,[0,.734,.594],.591,.105,0,-.284);
    if(mid)seal(crown,[0,.853,.589],.092);
  }
  if(guard){
    if(high){
      shell(crown,gold,[[1.047,.207,.163,-.106],[1.118,.167,.162,-.124],[1.163,.149,.144,-.136]]);
      for(let i=0;i<25;i++){
        const a=i*2.4;
        horn(crown,i%6?blue:dark,[[0,1.121,-.137],[.066*sin(a),1.516,-.477],[.248*sin(a),1.722+.129*cos(a),-1.033],
          [.39*sin(a),1.204+.257*cos(a),-1.837],[.398+.32*sin(a),.863+.441*cos(a),-2.44],[.438+.422*cos(a),.742+.413*cos(a*2),-2.791-.384*sin(a)]],
          [.017,.032,.05,.048,.026,.001],29,4);
      }
    }
    const fan=group(crown,[0,1.046,-.168]);
    ring(fan,gold,[0,.14,-.071],.115,.04);
    for(let i=0;i<n(13,6,3);i++){
      const a=i*2.4,r=.352*(.45+(i%4)*.18);
      horn(fan,i%6?blue:dark,[[0,0,0],[0,.321,-.216],[r*sin(a),.51+r*cos(a),-.905],
        [r*sin(a*1.2)+.192,.272+r*cos(a),-1.509],[r*sin(a)+.279,-.248+.461*cos(a),-2.147],
        [.38+r*sin(a*.7),-.439+.45*cos(a),-2.23-.548*sin(a*.5)]],[.065,.121,.119,.101,.057,.001],n(23,10,5),n(8,5,3));
    }
  }
  if(hood){
    // Cloth hem runs around the mouth of the hood, then gathers at the collar.
    const hoodPoint=(u,v)=>{
      const a=(v-.5)*4.26,c=cos(a),s=sin(a), r=(.716+.041*cos(9*a+u*3))*(1-.46*u**4);
      return [r*s,.404+r*c+.167*u-.203*u**3+.142*(1-u)**4*Math.exp(-Math.abs(a)*3.7),
        .706-1.498*u-.39*Math.abs(s)**2*(1-u)+.063*c];
    };
    cloth(crown,cloak,hoodPoint,n(18,9,4),n(32,16,7));
    if(mid)for(const u of [0,.085]) thread(crown,hem,range(28,(_,v)=>hoodPoint(u,v)),u?.012:.026,28);
    if(high)thread(crown,gold,range(90,(_,v)=>hoodPoint(.049+.024*sin(127*v),v)),.011,93);
    shell(crown,cloak,[[-.146,.62,.457,-.071],[.049,.634,.477,-.096],[.196,.554,.41,-.149]],n(24,12,7));
    orb(crown,cloak,[0,.517,-.463],.578,.635,.395);
    if(mid)thread(crown,brass,[[-.597,.192,-.116],[-.543,.063,.186],[0,-.056,.41],[.551,.068,.194],[.594,.167,-.102]],.02);
  }
  if(cobra){
    const cobraPoint=(u,v)=>{
      const a=(v-.5)*2.88;
      return [(1.303-u**2*.892)*sin(a),1.487*cos(a*.56)-u*1.674+.13*sin(u*pi),
        -.595+.958*(1-cos(a))+.42*(1-u)**4+.15*u];
    };
    cloth(crown,blue,cobraPoint,n(20,10,5),n(26,14,7),gold);
    for(const s of sides){
      const spot=group(crown,[1.011*s,.822,-.013],[.13,-.764*s,.31*s]);
      leaf(spot,gold,[0,-.29,0],.584,.194);
      leaf(spot,dark,[0,-.177,.083],.37,.105);
      if(high)for(let i=0;i<9;i++){
        const u=(i+.45)/10;
        for(let k=0;k<6;k++){
          const v=.5+s*(.188+.047*k+.022*(i%2));
          const p=cobraPoint(u,v);
          p[2]+=.033;
          leaf(crown,(i+k)%2?accent:armor,p,.215,.076,pi).rotation.y=-s*.88;
        }
      }
    }
    thread(crown,gold,range(20,(_,v)=>cobraPoint(0,v)),.035,20);
  }
}

// The forward edge of the visor is cut away over both cheeks. Keep a
// dark padded lining around the ears and a separate rolled bevor at the chin.
function openHelm(crown,F,base){
  const {n,high,mid,iron,dark,brass,light,gold,energy,armor,range,shell,thread,panel,stud,rod,strip}=F;
  const liner=range(n(12,6,4),(_,v)=>range(n(32,15,7),(_,u)=>{
    const a=.886+u*(2*pi-1.772),r=.335+sin(pi*v)*.099;
    return [r*sin(a),.012+.729*v,r*cos(a)-.053];
  }));
  strip(crown,dark,liner);
  shell(crown,iron,[[-.039,.131,.113,.161],[.044,.254,.271,.093],
    [.108,.339,.346,.071],[.193,.341,.365,.055],[.274,.348,.358,.049,0,.079]],n(36,16,7));
  // Shadow under the bill and the fine luminous strip along its raised edge.
  const brim=range(n(28,12,5),(_,u)=>{
    const a=1.561*(2*u-1);
    return [.477*sin(a),.661-.03*sin(a)**2,.53*cos(a)];
  });
  const hood=F.id==='K03';
  thread(crown,dark,brim.map(([x,y,z])=>[x*.979,y,z*.952]),.029,brim.length);
  const edge=hood?brim.map(([x,y,z])=>[x*1.02,y-.01,z*1.057]):[
    [-.523,.61,.148],[-.391,.628,.431],[-.197,.642,.519],[0,.65,.582],
    [.197,.642,.519],[.391,.628,.431],[.523,.61,.148],
  ];
  thread(crown,energy,edge,mid?.012:.027,brim.length);
  if(mid)thread(crown,brass,edge.map(([x,y,z])=>[1.005*x,y+.02,1.005*z]),.012,brim.length);
  if(high){
    panel(crown,brass,[[-.017,.219,.474],[.017,.219,.474],[.036,.17,.461],[0,.071,.421],[-.036,.17,.461]],.019,.026);
    stud(crown,light,[0,.175,.483],.014);
    thread(crown,gold,[[-.098,.053,.371],[0,.021,.359],[.098,.053,.371]],.014);
  }
  for(const s of sides){
    const h=group(crown);h.scale.x=s;
    panel(h,base,[[0,-.016,.309],[.219,.044,.303],[.386,.263,.167],[.326,.351,.271],
      [.148,.197,.403],[0,.226,.447]],.057);
    panel(h,armor,[[.25,.137,.261],[.361,.205,.251],[.452,.454,.109],[.428,.693,.184],
      [.331,.582,.239],[.278,.314,.296]],.053);
    if(!mid)continue;
    const line=[[0,.233,.467],[.146,.206,.422],[.293,.335,.322],[.358,.579,.277],[.407,.628,.213]];
    thread(h,gold,line,.018);
    thread(h,brass,[[.015,.023,.354],[.13,.04,.39],[.247,.106,.309],[.389,.259,.173]],.018);
    if(!high)continue;
    panel(h,brass,[[.153,.19,.424],[.279,.144,.333],[.297,.197,.331],[.294,.312,.319]],.016,.019);
    for(let i=0;i<5;i++){
      const x=.031+.032*i;
      const z=.468-.1*i/5;
      rod(h,iron,[x,.104+.006*i,z-.039],[x+.041,.177+.004*i,z],.011);
      rod(h,light,[x+.013,.101+.006*i,z-.038],[x+.049,.171+.004*i,z+.001],.005);
    }
    for(let j=0;j<7;j++){
      const f=j/7;
      stud(h,gold,[.399+.049*f,.322+.261*f,.202-.042*f],.015);
    }
    for(let j=0;j<6;j++){
      const a=(j+.5)*.157;
      const p=hood?[.495*sin(a),.69-.007*sin(a)**2,.558*cos(a)]:[.391*a,.715-.034*a,.609-.143*a];
      stud(h,light,p,.012);
      if(!hood){
        const [x,y,z]=p;
        panel(h,j%2?gold:brass,[[x-.019,y+.002,z+.003],[x,y-.029,z],[x+.019,y-.002,z-.005],[x,y+.029,z]],.011,.027);
      }
    }
    thread(h,brass,[[.333,.308,.239],[.433,.431,.164],[.433,.617,.145]],.023);
  }
}
