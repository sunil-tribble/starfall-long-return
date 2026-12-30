import {hood as lineHood} from './armor-livery.mjs';
import {group,sides,pi,cos,sin} from './armor-forge.mjs';

export function helmet(g,F){
  const {type,id,K,n,shade,high,mid,armor,blue,accent,gold,brass,light,iron,dark,ivory,
    cloak,hem,shell,orb,rod,thread,horn,ring,seal,panel,leaf,cloth,range}=F;
  const hood=id==='K03'||id==='K05'||id==='P08',cobra=id==='K08',sage=id==='P05',guard=id==='P02';
  const base=sage?ivory:hood?(type===5?brass:iron):shade?armor:K?iron:ivory;
  const crown=group(g,[0,0,.035]);
  crown.userData.rankHelm=true;
  if(hood)crown.scale.setScalar(.965);
  openHelm(crown,F,base);
  shell(crown,base,[[.656,.48,.55,0,0,.002],[.714,.5,.56,0,0,.006],
    [.85,.441,.482,-.03],[1.025,.32,.36,-.05],[1.108,.135,.16,-.062],[1.115,.01,.01,-.062]]);
  if(mid)thread(crown,brass,[[0,.679,.561],[0,.77,.548],[0,1,.338],[0,1.11,-.18]],.017);
  for(const s of sides){
    const h=group(crown); h.scale.x=s;
    if(!hood){
      const side=group(h,[.411,.525,-.075],[0,pi/2,0]);
      seal(side,[0,0,0],sage?.194:.127);
      if(mid){
        panel(h,base,[[.349,.47,.213],[.458,.61,.021],[.403,.255,.018],[.289,.097,.182]],.059);
        thread(h,gold,[[.446,.601,.079],[.39,.381,.216],[.294,.099,.201]],.016);
      }
      if(high&&!shade&&!sage){
        thread(h,brass,[[.115,.732,.537],[.136,.899,.42],[.071,1.074,.209],[.09,1.038,-.312]],.014);
        leaf(h,armor,[.144,.721,.548],.382,.069,-.541,-.409,true);
      }
      if(!shade&&!sage){
        panel(h,armor,[[0,.66,.582],[.393,.635,.431],[.521,.617,.15],[.536,.707,.152],[.312,.791,.38],[0,.766,.578]],.055);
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
      for(let i=0;i<(shade?1:3);i++){
        const len=(shade?.91:1.04)-.09*i,angle=.63*i-.18;
        const pin=leaf(w,shade?gold:ivory,[0,.03,-.034*i],len,shade?.091:.132,angle,-.09,true);
        if(!high)continue;
        for(const d of sides){
          for(let k=0;k<5;k++){
            const y=.221+k*.096;
            thread(pin,k%3?brass:gold,[[0,len*y,.058-y*.06],[d*.071,len*(y+.099),.018-y*.05],
              [d*.093,len*(y+.133),.009-y*.057]],.005,5);
          }
        }
      }
    }
    if(sage){
      if(high){
        const plume=group(h,[.037,.943,.361],[-1.154,.212,.209]);
        for(let i=0;i<3;i++){
          const edge=leaf(plume,i===1?gold:ivory,[.076*i,0,-.027*i],1.201-.129*i,.112,-.106*i,.011,true);
          leaf(edge,i===1?ivory:gold,[0,.064,.063],.791-.082*i,.047,.041,.029);
        }
        for(let j=0;j<5;j++){
          const a=.273*j;
          orb(h,brass,[.327,.707-.224*a,-.803+.089*a],.031,.056,.033,8);
        }
      }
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
  let crest;
  if(guard){
    crest=group(crown,[0,1.046,-.168],undefined,true);
    crest.userData.rankRole='plume';
    if(high){
      shell(crown,gold,[[1.047,.207,.163,-.106],[1.118,.167,.162,-.124],[1.163,.149,.144,-.136]]);
      horsehair(crest,F);
    }
    const fan=crest;
    ring(fan,gold,[0,.14,-.071],.115,.04);
    if(!high)for(let i=0;i<n(13,6,3);i++){
      const a=i*2.4,r=.352*(.45+(i%4)*.18);
      horn(fan,i%6?blue:dark,[[0,0,0],[0,.321,-.216],[r*sin(a),.51+r*cos(a),-.905],
        [r*sin(a*1.2)+.192,.272+r*cos(a),-1.509],[r*sin(a)+.279,-.248+.461*cos(a),-2.147],
        [.38+r*sin(a*.7),-.439+.45*cos(a),-2.23-.548*sin(a*.5)]],[.065,.121,.119,.101,.057,.001],n(23,10,5),n(8,5,3));
    }
  }
  if(hood){
    // Cloth hem runs around the mouth of the hood, then gathers at the collar.
    const hoodPoint=(u,v)=>{
      const a=(v-.5)*(high?4.72:4.26),c=cos(a),s=sin(a);
      const wave=high?.018*sin(12*a+5*u)+.013*cos(17*a-3*u):.041*cos(9*a+u*3);
      const r=(.716+wave)*(1-(high?.996*u**5:.46*u**4));
      const peak=high?(id==='K05'?.218:.139):.142;
      const tucked=.404+r*c+.167*u-.203*u**3+peak*(1-u)**4*Math.exp(-Math.abs(a)*3.7);
      const turn=high?Math.max(0,-c/.71)*(1-u):0;
      const z=.706-1.498*u-.39*s*s*(1-u)+.063*c;
      return [r*s*(1-.198*turn),tucked-.117*turn,
        z-.307*turn+(high?.053*sin(8*u+3*a)*(1-u)-.123*u:0)];
    };
    if(high){
      lineHood(crown,F,hoodPoint);
      if(id==='K05')for(const s of sides){
        const earring=group(crown,[s*.409,.459,.296],[-.08,.416*s,.174*s]);
        rod(earring,gold,[0,0,0],[0,-.271,0],.013);
        for(let j=0;j<3;j++){
          const r=.029+.008*j;
          orb(earring,j%2?light:brass,[0,-.062-.081*j,0],r,.052,r,8);
        }
        leaf(earring,gold,[0,-.254,0],.168,.061,pi);
        leaf(earring,F.lens,[0,-.274,.021],.128,.039,pi);
      }
    }
    else{
      cloth(crown,cloak,hoodPoint,mid?9:4,mid?16:7);
      if(mid)for(const u of [0,.085])thread(crown,hem,range(28,(_,v)=>hoodPoint(u,v)),u?.012:.026,28);
    }
    shell(crown,cloak,[[-.18,.612,.413,-.113],[-.06,.601,.351,-.118],[.064,.545,.29,-.17]],n(24,12,7));
    if(!high)orb(crown,cloak,[0,.517,-.463],.578,.635,.395);
    if(mid&&!high){
      const fold=(u,v)=>{
        const a=u*2-1;
        return [.577*a,.252*a*a-.057-v*.205+.026*cos(13*a)*v,.395-.481*a*a+.051*sin(pi*v)+.016*cos(22*a)*v];
      };
      cloth(crown,cloak,fold,11,3,null);
      thread(crown,brass,range(29,(_,u)=>fold(u,0)),.016,28);
    }
  }
  if(sage||shade||id==='K05'){
    // Distinct forehead ornaments sit above the eyes instead of over them.
    const tiara=group(crown,[0,.723,.547],[-.384,0,0]);
    if(cobra){
      panel(tiara,gold,[[-.177,.19],[-.108,.033],[0,-.117],[.108,.033],[.177,.19],[0,.31]],.067);
      seal(tiara,[0,.106,.061],.085);
      if(high)for(const s of sides)horn(tiara,ivory,[[.109*s,.076,.041],[.121*s,-.016,.048],[.058*s,-.071,.071]],[.022,.016,.001],9,6);
    }else if(sage){
      seal(tiara,[0,.043,.047],.128);
      if(mid)for(let j=0;j<5;j++)leaf(tiara,j%2?gold:ivory,[0,.087,0],.306,.056,(j-2)*.413,-.115,true);
    }else{
      leaf(tiara,gold,[0,-.08,.023],.438,.096,0,-.131,true);
      seal(tiara,[0,.077,.079],.063);
    }
  }
  if(cobra){
    const cobraPoint=(u,v)=>{
      const a=(v-.5)*2.88;
      return [(1.303-u**2*.892)*sin(a),1.487*cos(a*.56)-u*1.674+.13*sin(u*pi),
        -.595+.958*(1-cos(a))+.42*(1-u)**4+.15*u];
    };
    cloth(crown,blue,cobraPoint,n(20,10,5),n(26,14,7),gold);
    for(const s of sides){
      if(high){
        scales(crown,F,s,cobraPoint);
        continue;
      }
      const spot=group(crown,[1.011*s,.822,-.013],[.13,-.764*s,.31*s]);
      leaf(spot,gold,[0,-.29,0],.584,.194);
      leaf(spot,dark,[0,-.177,.083],.37,.105);
    }
    thread(crown,gold,range(20,(_,v)=>cobraPoint(0,v)),.035,20);
  }
  if(mid){
    const buckle=group(crown,[0,-.038,.251],[.307,0,0]);
    panel(buckle,brass,[[-.052,.011],[-.042,-.024],[.043,-.024],[.052,.011]],.009,.014);
    if(high)F.stud(buckle,light,[0,-.003,.014],.011);
  }
  if(crest)return (time,move,attack)=>{
    crest.rotation.x=.089*cos(3.87*time)+.153*move*sin(9.58*time-.773)+.144*attack;
    crest.rotation.y=.055*sin(2.8*time)+.112*move*cos(9.58*time)-.134*attack;
    crest.rotation.z=.041*sin(4.31*time)-.08*attack;
  };
}

// A quilted lining under the cheek plates wraps around the occiput.
// Leave the lower face clear so the jaw can move under the cheek straps.
function openHelm(crown,F,base){
  const {n,high,mid,shade,dark,brass,light,gold,energy,armor,range,thread,panel,stud,strip}=F;
  const liner=range(n(12,6,4),(_,v)=>range(n(32,15,7),(_,u)=>{
    const a=.886+u*(2*pi-1.772),r=.335+sin(pi*v)*.099;
    return [r*sin(a),.012+.729*v,r*cos(a)-.053];
  }));
  strip(crown,dark,liner);
  if(high){
    // The padded liner ends under a stitched leather welt at the nape.
    thread(crown,F.leather,liner[0],.025,35);
    for(let j=0;j<16;j++){
      const a=j*2;
      thread(crown,F.leather,range(7,i=>liner[i][a]),.009,8);
      F.rod(crown,brass,liner[0][a],liner[1][a],.009,.007,5);
    }
  }
  // Shadow under the bill and the fine luminous strip along its raised edge.
  const brim=range(n(28,12,5),(_,u)=>{
    const a=1.561*(2*u-1);
    return [.477*sin(a),.661-.03*sin(a)**2,.53*cos(a)];
  });
  const hood=F.id==='K03'||F.id==='K05'||F.id==='P08';
  thread(crown,dark,brim.map(([x,y,z])=>[x*.979,y,z*.952]),.029,brim.length);
  const rounded=hood||shade||F.type===5;
  const edge=rounded?brim.map(([x,y,z])=>[x*1.02,y-.01,z*1.057]):[
    [-.523,.61,.148],[-.391,.628,.431],[-.197,.642,.519],[0,.65,.582],
    [.197,.642,.519],[.391,.628,.431],[.523,.61,.148],
  ];
  thread(crown,energy,edge,mid?.012:.027,brim.length);
  if(mid)thread(crown,brass,edge.map(([x,y,z])=>[1.005*x,y+.02,1.005*z]),.012,brim.length);
  for(const s of sides){
    const h=group(crown);h.scale.x=s;
    const point=F.type===2?.026:.104;
    // Forged cheek plates flare out from the temple. The leather strap
    // narrows against the jaw and the ear hinge sits behind the strap.
    panel(h,base,[[.253,point,.156],[.387,.225,.064],[.432,.473,.071],[.433,.664,.161],
      [.334,.578,.217],[.283,.316,.209]],.053);
    if(!mid)continue;
    const line=[[.259,point+.011,.171],[.296,.277,.218],[.338,.541,.241],[.403,.631,.21]];
    thread(h,gold,line,.014);
    thread(h,F.leather,[[.295,.137,.137],[.232,.072,.143],[.135,-.029,.209],[0,-.041,.241]],.021);
    if(!high)continue;
    panel(h,armor,[[.293,.154,.184],[.361,.239,.158],[.413,.491,.133],[.34,.511,.217]],.026,.021);
    for(let i=0;i<4;i++){
      const u=i/4;
      stud(h,light,[.325+.038*u,.207+.291*u,.196+.035*u],.013);
    }
    thread(h,brass,[[.293,.113,.121],[.335,.238,.117],[.406,.441,.132],[.454,.603,.087]],.012);
    F.orb(h,gold,[.314,.258,.215],.031,.031,.019,10);
    F.orb(h,F.lens,[.314,.258,.228],.018,.018,.011,8);
    for(let j=0;j<6;j++){
      const a=(j+.5)*.157;
      const p=rounded?[.495*sin(a),.69-.007*sin(a)**2,.558*cos(a)]:[.391*a,.715-.034*a,.609-.143*a];
      stud(h,light,p,.012);
      if(!rounded){
        const [x,y,z]=p;
        panel(h,j%2?gold:brass,[[x-.019,y+.002,z+.003],[x,y-.029,z],[x+.019,y-.002,z-.005],[x,y+.029,z]],.011,.027);
      }
    }
    thread(h,brass,[[.333,.308,.239],[.433,.431,.164],[.433,.617,.145]],.023);
  }
}

// Comb a single fan of tapered locks out of the gold socket. The outer
// locks are narrow and travel farther. Their ridges and the subtle twist
// between strands break up the specular band as the plume swings.
function horsehair(crest,F){
  const T=globalThis.THREE;
  const positions=[],colors=[],indices=[];
  const count=138, steps=25;
  const pigment=F.mat(0x112467,.057,.479);
  for(let i=0;i<count;i++){
    const a=i*2.39996,r=Math.sqrt((i+.5)/count);
    const x=r*sin(a),y=r*cos(a),fly=.173*sin(i*93.5);
    const curve=new T.CatmullRomCurve3([
      [x*.117,.014,-.061+y*.084],
      [x*.162,.407+y*.109,-.304+y*.093],
      [x*.267,.602+y*.284,-.909],
      [.098+x*.321,.375+y*.352,-1.52-.104*y],
      [.302+x*.328,-.112+.396*y+fly*.41,-2.047-.171*y],
      [.423+x*.442+fly,-.366+.413*y+.171*sin(a*4.9),-2.344-.231*x-.311*y+fly]
    ].map(v=>new T.Vector3(...v)));
    const transverse=.91*a+.21*cos(i*397);
    const luster=.806+.317*sin(i*93)+.158*cos(i*327);
    const radius=.051*(1-r**4)+.007;
    for(let j=0;j<=steps;j++){
      const u=j/steps,p=curve.getPoint(u),t=curve.getTangent(u);
      const w=radius*(1+.25*sin(u*4))*(1-.986*u**4);
      const q=transverse+.72*u;
      const axis=new T.Vector3(cos(q),sin(q),0).cross(t).normalize();
      const n=axis.clone().cross(t);
      const color=(.517+.62*sin(u*2.754))*luster;
      const base=positions.length/3;
      for(const k of [-1,0,1]){
        const height=1-Math.abs(k);
        positions.push(...p.clone().addScaledVector(axis,k*w).addScaledVector(n,(height*.44+.17)*w).toArray());
        const c=(height?.98:.69)*color;
        colors.push(c*.81,c,c*1.121);
      }
      if(j)for(let b=base;b<base+2;b++)indices.push(b-3,b-2,b,b-2,b+1,b);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  F.mesh(crest,pigment,geo);
}

// Fit each scale to the double curvature of the raised cobra hood. The
// spot is laid into the scales so it stays readable at grazing angles.
function scales(g,F,s,hood){
  const {gold,brass,accent,armor,dark,light,thread,strip,range}=F;
  const at=(u,v,raise)=>{
    const [x,y,z]=hood(u,.5+s*v);
    return [x-s*raise*sin(2.88*v),y,z+raise*cos(2.88*v)];
  };
  for(let row=0;row<11;row++){
    const u=(row+.782)/12;
    for(let col=0;col<8;col++){
      const v=.166+.0415*(col+.5*(row%2));
      const plate=(a,b)=>{
        const x=2*b-1,round=Math.sqrt(1-x*x);
        const lift=.014+.028*round*(1-.47*a*a);
        return at(u+(a-.5)*.096*round,v+x*.023,lift);
      };
      strip(g,(col+row)%2?accent:armor,range(5,(_,a)=>range(8,(_,b)=>plate(a,b))));
    }
  }
  const eye=(u,v,h)=>at(.266+.139*u,.365+.051*v+.016*u,h);
  const rim=range(41,(_,u)=>eye(cos(2*pi*u),sin(2*pi*u),.063));
  thread(g,gold,rim,.02,41);
  for(let j=0;j<16;j++){
    const a=j*pi/8;
    thread(g,j%2?gold:brass,[eye(cos(a),sin(a),.065),eye(.683*cos(a+.18),.72*sin(a+.18),.074),
      eye(.371*cos(a+.21),.441*sin(a+.21),.063)],.012,6);
  }
  strip(g,dark,range(9,(_,a)=>range(17,(_,b)=>eye(.632*a*cos(b*pi*2),.652*a*sin(b*pi*2),.079))));
  thread(g,light,[eye(-.427,0,.091),eye(0,.046,.093),eye(.41,0,.091)],.012,9);
  thread(g,brass,range(27,(_,u)=>at(.016+.941*u,.489,.023)),.021,26);
}
