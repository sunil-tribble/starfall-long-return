import {group,sides,pi,tau,sin,cos} from './armor-forge.mjs';

// Interlinked rings behind the opening between the pauldrons and gorget.
// Each row passes over the previous one. A single indexed surface carries
// all of the wire in a strip of mail to avoid a mesh per ring.
function mail(g,F,at,columns,rows,radius,material){
  const T=globalThis.THREE;
  const edges=9,tube=4,verts=columns*rows*edges*tube;
  const positions=new Float32Array(verts*3),colors=new Float32Array(verts*3),indices=[];
  let v=0;
  for(let row=0;row<rows;row++){
    const slope=(row%2===0?1:-1)*.71,tilt=sin(slope),fwd=cos(slope);
    for(let j=0;j<columns;j++){
      const start=v;
      const [x,y,z,yaw]=at((j+.5*(row%2))/columns,row);
      const c=cos(yaw),s=sin(yaw);
      for(let a=0;a<edges;a++){
        const A=tau*a/edges;
        for(let b=0;b<tube;b++){
          const B=tau*b/tube;
          const r=radius*(1+.237*cos(B));
          const dx=r*sin(A),dy=r*cos(A),dz=radius*.237*sin(B);
          const depth=dy*tilt+dz*fwd;
          positions[3*v]=x+dx*c+depth*s;
          positions[3*v+1]=y+dy*fwd-dz*tilt;
          positions[3*v+2]=z-dx*s+depth*c;
          const value=.48+.163*sin(j*49+row*17)+.22*cos(A)*fwd+.136*cos(B);
          colors[3*v]=value;
          colors[3*v+1]=value*.961;
          colors[3*v+2]=value*.912;
          const w=start+((a+1)%edges)*tube+b;
          const next=(b+1)%tube-b;
          indices.push(v,v+next,w,w,w+next,v+next);v++;
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(positions,3));
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  F.mesh(g,material,geo);
}

// A narrow chased leaf frieze follows the curve of each rolled plate.
// Coordinates are stored in the local plane of the metal, so a rotating
// wrist doesn't shimmer or slide under the engraved lines.
function scroll(g,F,path,count,span,material){
  const {thread,stud,range}=F;
  for(const side of sides){
    const line=range(count*12+1,(_,u)=>path(u,side*span*(.533-.466*cos(tau*u*count))));
    thread(g,material,line,.006,line.length);
  }
  for(let i=0;i<count;i++){
    const p=path((i+.5)/count,0);
    stud(g,F.light,p,.013);
  }
}

export function vambraceDetail(g,F){
  if(!F.high)return;
  const {solar,device,heavy,hero,light,brass,gold,accent,dark,steel,iron,
    ring,rod,thread,leaf,stud,range,panel,orb}=F;
  const patina=solar?brass:gold;
  for(const y of [-1.296,-1.224,-1.142]){
    ring(g,y===-1.224?patina:iron,[0,y,0],.186,.016,[pi/2,0,0],23);
  }
  if(!hero)return;
  // Closely fitted guard on the outside of the forearm. Follow the
  // anatomical taper towards the wrist and flare over the ulnar head.
  for(const s of sides){
    const c=group(g,[0,0,0],[0,s*1.931,0]);
    const edge=[[0,-1.093,.229],[.146,-.843,.246],[.173,-.317,.294],
      [.113,-.165,.312],[0,-.097,.296],[-.116,-.271,.301],[-.128,-.856,.223]];
    panel(c,solar?gold:steel,edge,.056,.062);
    thread(c,brass,edge.slice(1,6),.014);
    panel(c,accent,[[-.074,-.851,.273],[.014,-1.027,.26],[.106,-.753,.291],
      [.097,-.316,.342],[.036,-.246,.353],[-.051,-.41,.361]],.021);
    for(let i=0;i<5;i++)stud(c,gold,[.069,-.814+i*.091,.296+.019*i],.014);
    leaf(c,patina,[.022,-.917,.304],.579,.038,.058,.072,true);
    const q=group(g);q.scale.x=s;
    thread(q,gold,[[.041,-1.037,.306],[.119,-.89,.286],[.209,-.316,.346],[.137,-.079,.291]],.012);
    for(let j=0;j<8;j++){
      const u=j/7;
      stud(q,light,[.061+.079*u,-.981+.693*u,.331+.064*u],.015);
    }
    if(!solar&&device!=='lotus')continue;
    // Two embossed petals run out from a tapered enamel channel on either
    // side of the wrist, different emblems for the two dueling brothers.
    const wing=group(g,[0,0,0],[0,s*2.769,0]);wing.scale.x=s;
    panel(wing,solar?gold:F.ivory,[[0,-1.087,.231],[.19,-.824,.223],[.223,-.233,.298],[.072,-.061,.278],[0,-.183,.306]],.054);
    panel(wing,accent,[[.061,-.894,.285],[.167,-.696,.291],[.16,-.288,.348],[.087,-.224,.357]],.019);
    thread(wing,patina,[[.031,-.978,.279],[.075,-.727,.313],[.063,-.307,.362],[.021,-.212,.333]],.009);
    if(solar){
      for(let j=0;j<5;j++){
        leaf(wing,j%2?brass:gold,[.048,-.891+j*.123,.297+.014*j],.217,.046,-.657,.007,true);
      }
    }else{
      leaf(wing,gold,[.073,-.904,.287],.601,.038,.075,.071,true);
      for(let i=0;i<4;i++)stud(wing,light,[.109,-.801+i*.116,.314+i*.018],.014);
    }
  }
  const cap=group(g,[0,-.168,.419],[-.051,.003,0]);
  orb(cap,dark,[0,0,.003],.126,.139,.027,13);
  ring(cap,gold,[0,0,.023],.12,.019);
  if(heavy){
    orb(cap,iron,[0,0,.033],.087,.096,.028,17);
    orb(cap,brass,[0,0,.051],.042,.054,.016,9);
  }else{
    F.rosette(cap,[0,0,.033],.091);
    for(let j=0;j<6;j++)stud(cap,light,[.098*sin(j*pi/3),.098*cos(j*pi/3),.038],.018);
  }
  if(F.type===13){
    // A brass chase encloses the enamel strip, above an articulated
    // band of links between the elbow cup and the glove.
    for(const s of sides){
      thread(g,gold,[[0,-.892,.352],[s*.036,-.79,.38],[s*.044,-.55,.417],
        [s*.036,-.308,.428],[0,-.236,.415]],.009,16);
      const edge=group(g);edge.scale.x=s;
      const field=(u,v)=>[.07+.089*u+v,-.912+.576*u,.314+.073*u-v*.47];
      scroll(edge,F,field,5,.022,solar?brass:gold);
    }
    for(const y of [-.834,-.326]){
      const z=y<-.5?.368:.435;
      rod(g,patina,[-.029,y,z],[.029,y,z],.017,.017,7);
      stud(g,light,[0,y,z+.011],.017);
    }
    mail(g,F,(u,j)=>{
      const a=pi*(.588+.835*u);
      return [.199*sin(a),-1.29+.037*j,.201*cos(a),a];
    },12,4,.029,steel);
    const end=range(41,(_,u)=>[.256*sin(u*tau),-1.117,.248*cos(u*tau)]);
    thread(g,light,end,.009,41);
    for(let i=0;i<28;i++){
      const a=i*tau/28;
      rod(g,i%3?patina:light,[.253*sin(a),-1.137,.244*cos(a)],
        [.256*sin(a+.061),-1.082,.246*cos(a+.061)],.008,.008,4);
    }
  }
}

export function coatDetail(g,F){
  if(!F.high)return;
  const {device,solar,hero,type,gold,brass,light,ivory,accent,iron,steel,
    thread,horn,range,leaf,stud,orb,rod,ring}=F;
  const main=type===13,plating=main?gold:brass;
  // Flexible side panels behind the lower edge of the breastplate.
  if(hero)for(const s of sides){
    const side=group(g);side.scale.x=s;
    const at=(u,j)=>{
      const a=.763+u*1.651,y=.29+j*.074;
      return [(.741+.127*y)*sin(a),y,.538*cos(a),a];
    };
    mail(side,F,at,main?19:12,main?15:10,main?.055:.071,solar?brass:steel);
    for(const x of [.028,.062]){
      thread(side,F.leather,[[.618+x,.212,-.286],[.767+x,.824,-.244],[.9+x,1.39,-.146]],.031);
    }
    if(main){
      const loops=range(44,(_,u)=>[.58+.23*u,.284+.962*u,.337+.041*cos(17*u)]);
      thread(side,iron,loops,.026,42);
      for(let j=0;j<6;j++){
        const h=group(side,[.718+.022*j,.421+.15*j,.313],[0,.853,-.159]);
        F.panel(h,solar?brass:ivory,[[-.107,-.084],[0,-.133],[.107,-.084],[.13,.103],[-.108,.107]],.048,.047);
        thread(h,gold,[[-.106,-.074,.014],[0,-.126,.019],[.097,-.077,.023]],.009);
        stud(h,gold,[0,-.031,.053],.021);
      }
    }
    if(type===13||F.heavy){
      // Split riveted lamellae above the armhole catch thin rim lights.
      const rim=range(24,(_,u)=>[.242+.598*u,2.424+.167*u,.603-.284*u*u]);
      thread(side,plating,rim,.013,26);
      scroll(side,F,(u,v)=>[.261+.506*u,2.394+.142*u+v,.614-.193*u*u],8,.031,plating);
      thread(side,brass,[[.484,1.456,.601],[.761,1.647,.546],[.951,1.697,.418]],.021);
      for(let i=0;i<11;i++){
        const u=i*.1;
        stud(side,gold,[.491+.421*u,1.453+.23*u,.592-.165*u*u],.022);
      }
    }
  }
  if(!main)return;
  const rim=(a,r,z)=>[(.545+r)*sin(a),2.594-.037*cos(a)+z,(.514+r)*cos(a)];
  for(let j=-13;j<=13;j++){
    const a=j*.111;
    const link=group(g,rim(a,.012,0),[0,a,0]);
    rod(link,solar?brass:gold,[0,-.079,0],[0,.079,0],.024,.022,6);
    orb(link,j%3?gold:ivory,[0,-.058,.018],.024,.036,.027,7);
  }
  for(const s of sides){
    const cap=group(g);cap.scale.x=s;
    for(let i=0;i<6;i++){
      const u=i/6;
      const bloom=group(cap,[.464+.392*u,1.765+.226*u,.711-.222*u],[-.112,.364+u*.41,-1.097]);
      leaf(bloom,solar?brass:accent,[0,0,0],.177,.054,.067,-.023);
      leaf(bloom,gold,[0,.01,.019],.133,.023,.094,-.019);
    }
    if(solar){
      // Small filigree chains descending from the solar disk.
      const path=range(15,(_,u)=>[.133+.419*u,1.488-.219*sin(u*pi)+.164*u,.784-.137*u]);
      for(let j=0;j<path.length;j++)ring(cap,j%2?brass:light,path[j],.022,.007,[.129,j%2?.929:0,0],9);
      horn(cap,gold,[[.212,1.502,.766],[.389,1.374,.708],[.608,1.627,.616]],[.019,.014,.021],17,7);
    }else if(device==='lotus'){
      scroll(cap,F,(u,v)=>[.146+.424*u,1.397+.461*u+v,.771-.061*u],6,.03,light);
      const h=group(cap,[.286,1.441,.762]);
      leaf(h,gold,[0,0,0],.462,.062,-.519,-.026,true);
      stud(h,ivory,[.068,.127,.023],.026);
    }
  }
}
