// The two dyes are the ground and the lining. The same device is worked in
// a different thread on the reverse sash, so armor and silks read as a set.
import {embroidered} from './armor-cloth-devices.mjs';
import {pi,tau,sin,cos,sides} from './armor-forge.mjs';

const T=globalThis.THREE;
const dye={
  P13:[0xf17706,0x112858,0x781f16], P14:[0xf89709,0x152968,0x17244f],
  P15:[0x102c71,0x0b2050,0x0d245d], P16:[0xffab05,0xf68409,0x13487d],
  K13:[0xc01718,0x670f21,0x6c0717], K14:[0x9b0f1e,0x4d0d18,0x380d18],
  K15:[0x720f23,0xdfcba4,0x531123], K16:[0x801523,0x2c131c,0x24131e],
  P18:[0x154aac,0xf28515,0x122d70], P19:[0x341848,0x261942,0x190f24],
  P20:[0x139999,0xe6d4b1,0x14456c], P21:[0x163459,0x107257,0x072f40],
  P22:[0xf58c10,0x13694a,0x194b38], P23:[0xbc3318,0x24205e,0x311737],
  P24:[0x037073,0x693c9b,0x422758], P25:[0x292d77,0xf2e3ce,0x182053],
  K18:[0xe4c9a2,0x9e3e18,0x80331c], K19:[0xaa0c1a,0x37101c,0x2e1014],
  K20:[0xbe2b20,0xddd5bc,0x561a29], K21:[0x47226e,0x0e563e,0x251435],
  K22:[0x542117,0x372128,0x281117], K23:[0xe0d8cf,0x8d1d23,0x5e1727],
  K24:[0x751734,0x30152f,0x420e25], K25:[0x470e23,0x1a223b,0x311128],
};
const insignia={P03:'arrow',K03:'plume',K02:'bull',P05:'conch',K05:'fire',K08:'cobra'};
const atlas=new Map();
let weave;

function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d');
}

// Irregular runs of warp and weft cross a softer bed of rubbed and sun-faded
// yarn. Bake once in fabric space, with mipmaps on the finished brocade.
function weavePattern(){
  const n=256,w=canvas(n,n),pixels=w.createImageData(n,n),a=pixels.data;
  let seed=577;
  const pick=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5;
  const warp=Array.from({length:n},()=>pick()*17);
  const bias=Array.from({length:n},()=>pick()*9);
  for(let y=0;y<n;y++){
    const weft=pick()*12;
    for(let x=0;x<n;x++){
      const k=(y*n+x)*4;
      const slub=(x+y*2)%5<2?8:-11;
      const sheen=slub+warp[x]+weft+bias[(x+y)%n]+pick()*19;
      a[k]=sheen>0?201:12;a[k+1]=sheen>0?169:8;a[k+2]=sheen>0?126:9;
      a[k+3]=Math.abs(sheen);
    }
  }
  w.putImageData(pixels,0,0);
  // Soft, overlapping slubs interrupt the long straight picks, especially
  // where the yarn passes through the shuttle under uneven tension.
  for(let i=0;i<850;i++){
    const x=n*(pick()+.5),y=n*(pick()+.5),dark=pick()<.1;
    const length=4+(pick()+.5)**2*70;
    const gradient=w.createLinearGradient(x,y,x,y+length);
    gradient.addColorStop(0,'transparent');
    gradient.addColorStop(.51,dark?'#17061527':'#f8ce8b14');
    gradient.addColorStop(1,'transparent');
    w.fillStyle=gradient;
    w.fillRect(x,y,i%9?.83:2.6,length);
  }
  return w.canvas;
}

function jacquard(c,{id,type,device},{field,band,gilt,thread,enamel},plain,relief){
  // Coordinates run from the clasp to the bottom selvedge. Two passes
  // share the same paths for silk dye and the raised metal stitching.
  c.scale(c.canvas.width/512,c.canvas.height/1280);
  c.lineJoin='round';c.lineCap='round';
  function disc(x,y,r,ink,w=0){
    c.beginPath();c.arc(x,y,r,0,tau);
    if(w){c.strokeStyle=ink;c.lineWidth=w;c.stroke()}
    else {c.fillStyle=ink;c.fill()}
  }
  function stroke(path,ink,w){
    c.lineWidth=w;c.strokeStyle=ink;c.stroke(new Path2D(path));
  }
  function leaf(x,y,a,l,w,ink=gilt){
    c.save();c.translate(x,y);c.rotate(a);c.scale(w,l);
    c.beginPath();c.moveTo(0,0);
    c.bezierCurveTo(-1.22,-.3,-.74,-.71,0,-1);
    c.bezierCurveTo(.34,-.61,1.17,-.37,0,0);
    c.fillStyle=ink;c.fill();
    c.restore();
  }
  function blossom(x,y,r,n){
    for(let i=0;i<n;i++)leaf(x,y,tau*i/n,r,r*1.58/n,i%2?thread:gilt);
    disc(x,y,r*.31,band);disc(x,y,r*.18,thread);
  }
  function stripe(x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h)}
  const scorched=id==='K16'||device==='tusk'||device==='wolf';
  stripe(0,0,512,1280,field);
  // Restrained tone-on-tone butas under the larger embroidered device.
  c.globalAlpha=scorched?.055:.148;
  for(let j=0;j<12;j++)for(let i=0;i<4;i++){
    const x=89+i*98+(j%2)*49,y=12+j*89;
    for(const s of sides)leaf(x,y,s*.89,24,9);
    leaf(x,y,0,39,11,thread);
    disc(x,y+5,4,gilt);
    disc(x,y+17,2,gilt);
  }
  c.globalAlpha=1;
  for(const s of sides){
    c.save();c.translate(s>0?0:512,0);c.scale(s,1);
    stripe(0,0,scorched?22:58,1280,band);
    stripe(3,0,6,1280,gilt);stripe(7,0,2,1280,thread);
    stripe(14,0,2,1280,gilt);
    // Cross stitches over the return of the hem. Transfer the same
    // stitches into the height mask to break the long specular edge.
    c.beginPath();
    for(let i=0;i<104;i++){
      const y=12.4*i+.84*sin(i*4.28);
      c.moveTo(2,y);c.lineTo(9,y+6.7);
    }
    c.strokeStyle=thread;c.lineWidth=1.8;c.stroke();
    if(!scorched){
      stripe(51,0,4,1280,gilt);stripe(63,0,2,1280,gilt);
      for(let j=0;j<22;j++){
        c.save();c.translate(0,j*57);
        stroke('M32 0 Q7 14 32 29 Q57 43 32 57',gilt,3);
        leaf(32,27,.51,24,7,thread);leaf(32,56,-.51,24,7);
        disc(74,29,4,gilt);
        c.restore();
      }
    }
    c.restore();
  }
  if(!scorched){
    stripe(0,1132,512,148,band);
    for(const y of [1121,1132,1146,1248,1261,1273])stripe(0,y,512,y===1132||y===1261?7:3,gilt);
    for(let i=0;i<8;i++){
      const x=32+i*64;
      blossom(x,1198,31,8);
      disc(x,1198,35,gilt,2.5);
      for(const s of sides)leaf(x+32,1198,s>0?pi:0,44,9);
    }
  }
  c.translate(256,946);
  if(device==='brocade')c.globalAlpha=0;
  if(plain)c.scale(.59,.59);
  if(type>=18||insignia[id]){
    embroidered(c,device,{disc,leaf,blossom,stroke,gilt,thread,band,enamel});
  }else if(id==='P15'){
    for(const s of sides)for(let j=1;j<=3;j++){
      const a=j*.43*s;
      disc(148*sin(a),-148*cos(a),18,thread);
      disc(148*sin(a)+s*(21-5*j),-148*cos(a)-4,16,field);
    }
    disc(0,-148,26,thread);
    disc(0,-148,32,gilt,3);
    disc(0,-8,100,gilt);
    disc(0,-8,95,thread);
    disc(0,-44,91,field);
    blossom(0,-9,34,10);
    for(const s of sides)for(let j=0;j<6;j++)leaf(0,101,s*(.76+j*.176),102-j*10,13);
    disc(0,114,8,thread);
  }else if(id==='K13'||device==='surya'){
    for(let i=0;i<32;i++){
      const a=tau*i/32;
      leaf(68*sin(a),-68*cos(a),a+.15,i%2?57:94,10,i%2?gilt:thread);
    }
    for(const [r,ink] of [[78,gilt],[69,band],[63,thread],[57,gilt]])disc(0,0,r,ink);
    blossom(0,0,44,12);
  }else if(id==='P16'){
    // Peacock eye and curved barbs. A gold shaft extends into the border.
    for(const s of sides)for(let i=0;i<13;i++){
      const y=139-18*i,w=184-26*(i*.26-1.6)**2;
      c.save();c.scale(s,1);c.translate(0,y);
      stroke('M0 0 Q'+w*.59+' -16 '+w*.76+' -97',i%3?gilt:band,4);
      c.restore();
    }
    for(const [w,h,ink] of [[116,280,band],[109,261,gilt],[100,242,enamel],[77,185,thread],[69,155,band]]){
      leaf(0,73,-.084,h,w,ink);
    }
    disc(0,-23,33,enamel);disc(0,-17,26,band);disc(0,-36,8,thread);
  }else if(id==='K15'){
    stroke('M0 112 Q-28 -66 0 -96',gilt,11);
    for(const s of sides){
      c.save();c.scale(s,1);
      for(let i=0;i<6;i++){
        const d=i*.46;
        leaf(0,-90,.25+d,104+47*sin(d),17,i%2?thread:gilt);
      }
      for(let i=0;i<5;i++)leaf(0,122,.8+i*.251,133-17*i,16);
      c.restore();
    }
    disc(0,-88,16,thread);
  }else if(scorched){
    for(const s of sides){
      c.save();c.scale(s,1);
      stroke('M0 -160 L82 -16 L0 144 L53 -16 Z',gilt,5);
      stroke('M47 128 L115 -8 L103 -84',gilt,3);
      c.restore();
    }
    leaf(0,81,0,178,27,enamel);leaf(0,24,0,79,13,thread);
  }else{
    const lotus=id==='P13'||device==='padma',count=12;
    if(lotus){
      for(let i=-4;i<=4;i++){
        const l=243-31*Math.abs(i);
        leaf(0,74,i*.34,l,49,gilt);
        leaf(0,70,i*.34,l*.8,28,band);
        leaf(0,70,i*.34,l*.65,16,thread);
      }
      blossom(0,67,44,10);
    }else{
      for(const r of [83,89,147])disc(0,0,r,gilt,3);
      for(let i=0;i<count;i++){
        const a=tau*i/count;
        blossom(117*sin(a),117*cos(a),i%2?19:29,6);
      }
      blossom(0,0,76,id==='K14'?8:16);
    }
    for(const s of sides){
      c.save();c.scale(s,1);
      stroke('M45 -126 C115 -276 188 -182 136 -158 Q98 -148 124 -178',gilt,5);
      leaf(95,-193,-.63,61,17);
      c.restore();
    }
  }
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  if(!relief){
    // The lining shadows the gathered head, then the dye opens up as
    // light crosses the silk. Leave the linear metal and bump maps alone.
    const {width,height}=c.canvas;
    const shading=c.createLinearGradient(0,0,.112*width,height);
    shading.addColorStop(0,'rgba(18,3,8,.39)');
    shading.addColorStop(.24,'rgba(34,8,1,.075)');
    shading.addColorStop(.68,'rgba(75,31,6,.024)');
    shading.addColorStop(1,'rgba(68,32,14,.23)');
    stripe(0,0,width,height,shading);
    // Abrasion follows the folded return and picks up dust along the foot.
    c.scale(width/512,height/1280);
    for(let i=0;i<175;i++){
      const x=256+253*sin(i*2.386+(type??0)),y=1279-(84+76*sin(i*7.73))*(.5+.5*cos(i*8.31));
      stripe(x,y,1.3+(i%7)*.42,3+(i%29),i%3?'#31111039':'#d9b27c45');
    }
    c.resetTransform();
  }
  weave??=weavePattern();
  if(relief)c.globalAlpha=.55;
  c.fillStyle=c.createPattern(weave,'repeat');
  c.fillRect(0,0,c.canvas.width,c.canvas.height);
}

function texture(F,palette,plain,relief=false){
  const c=F.type===13?canvas(384,960):canvas(256,640);
  jacquard(c,F,palette,plain,relief);
  const map=new T.CanvasTexture(c.canvas);
  map.anisotropy=4;
  return map;
}

function woven(F,key,tone,trim,plain){
  const {id,high,mid}=F;
  let m;
  if(mid&&typeof document!=='undefined'){
    if(!atlas.has(key)){
      const ash=id==='K16'||id==='P19'||id==='K19';
      const map=texture(F,{
        field:'#'+tone.toString(16).padStart(6,'0'),band:'#'+trim.toString(16).padStart(6,'0'),
        gilt:ash?'#ae602f':'#d9a040',thread:ash?'#ffad46':'#ffe290',enamel:ash?'#da4616':'#0c9497',
      },plain);
      map.encoding=T.sRGBEncoding;
      // Pack relief, roughness and metalness into one linear texture. The
      // embroidery follows every pleat and catches a different light than silk.
      const relief=texture(F,{field:'#24bd03',band:'#31cd04',gilt:'#ca81b7',thread:'#f974a2',enamel:'#b58967'},plain,true);
      atlas.set(key,{map,relief});
    }
    const {map,relief}=atlas.get(key);
    const params={map,roughnessMap:relief,metalnessMap:relief,metalness:1,roughness:1};
    m=high?new T.MeshPhysicalMaterial({...params,bumpMap:relief,bumpScale:.0029,
      specularIntensity:.42,sheen:.092,sheenColor:0xffd9ac,sheenRoughness:.57}):new T.MeshStandardMaterial(params);
    m.color.multiplyScalar(.82);
  }else m=F.mat(tone,.11,.64);
  m.side=T.DoubleSide;m.name='Silk '+key;
  return {material:m,tone};
}

export function silk(F,lining){
  const {id}=F,[ground,reverse,trim]=dye[id];
  return woven(F,lining?id+'-lining':id,lining?reverse:ground,trim,lining!==['P13','P14','P22','K21'].includes(id));
}

export function regiment({K,mat,id},tone,plain=false){
  const device=plain?'brocade':insignia[id]??(K?'surya':'padma');
  return woven({id:plain?undefined:id,device,mat,mid:true,high:true},device+'-'+tone,
    tone,K?0x461525:0x522216,false);
}

// Woven regimental borders and matching standards share the dye of the
// untextured field model. Fixed borders leave room for separate hardware.
export function livery(mesh,cols,rows,K,kind='brocade',strength=0,phase=0){
  const horizontal=kind==='standard'||kind==='mantle';
  const {geometry}=mesh,rest=geometry.attributes.position;
  mesh.material.side=T.DoubleSide;
  if(typeof document!=='undefined'){
    const tone=mesh.material.color.getHex(T.SRGBColorSpace);
    const uv=new Float32Array(rest.count*2);
    for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
      const k=(i*(cols+1)+j)*2,u=j/cols,v=i/rows;
      uv[k]=horizontal?v:u;
      uv[k+1]=horizontal?u:1-v;
    }
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    mesh.userData.baseTone=tone;
    mesh.material=regiment({K},tone,kind==='brocade').material;
  }
  if(!strength)return;
  const p=rest.array.slice();
  mesh.userData.joint=true;
  rest.setUsage(T.DynamicDrawUsage);
  geometry.attributes.normal.setUsage(T.DynamicDrawUsage);
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius+=strength*2;
  const n=horizontal?cols:rows,m=horizontal?rows:cols;
  const along=horizontal?3:(cols+1)*3,across=horizontal?(cols+1)*3:3;
  return (time,move,attack)=>{
    const g=mesh.geometry,pos=g.attributes.position;
    const k=time*(horizontal?4.82:3.26)+phase;
    for(let i=1;i<=n;i++){
      const u=i/n,force=strength*u*(.56+.32*move+.22*attack);
      const bend=force*(sin(k-u*8.36)+.31*sin(k*2.43-u*12.02));
      const twist=force*.63*sin(k*1.49-u*9.7);
      const lift=force*(.48*sin(k*.84-u*4.56)+.38*move+.39*attack);
      const fly=force*u*u*.43*sin(k*2.28-u*19.1+phase);
      const fall=force*u*.37*sin(k*1.27-u*7.63);
      for(let j=0;j<=m;j++){
        const q=i*along+j*across,v=j/m-.5;
        const edge=4*v*v,flap=edge*(fly+v*fall);
        pos.array[q]=p[q]+bend+twist*v+flap;
        pos.array[q+1]=p[q+1]+lift-v*twist-.57*flap;
        pos.array[q+2]=p[q+2]+lift*.42+v*bend*(horizontal?.29:.89)-edge*fall;
      }
    }
    pos.needsUpdate=true;
    g.computeVertexNormals();
  };
}
