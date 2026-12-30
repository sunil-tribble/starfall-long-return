// The two dyes are the ground and the lining. The same device is worked in
// a different thread on the reverse sash, so armor and silks read as a set.
import {pi,tau,sin,cos,sides} from './armor-forge.mjs';

const T=globalThis.THREE;
const dye={
  P13:[0xee6604,0x112858,0x781f16], P14:[0xf89709,0x152968,0x17244f],
  P15:[0x102c71,0x0b2050,0x0d245d], P16:[0xffab05,0xf68409,0x13487d],
  K13:[0xc01718,0x670f21,0x6c0717], K14:[0x9b0f1e,0x4d0d18,0x380d18],
  K15:[0x720f23,0xdfcba4,0x531123], K16:[0x801523,0x2c131c,0x24131e],
};
const atlas=new Map();
let weave;

function canvas(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d');
}

function jacquard(c,id,{field,band,gilt,thread,enamel},plain){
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
  const scorched=id==='K16';
  stripe(0,0,512,1280,field);
  // Restrained tone-on-tone butas under the larger embroidered device.
  c.globalAlpha=scorched?.055:.118;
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
  if(plain)c.scale(.59,.59);
  if(id==='P15'){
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
  }else if(id==='K13'){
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
    const lotus=id==='P13',count=12;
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
  if(plain)c.scale(1/.59,1/.59);
  // Small staggered picks break up straight satin highlights.
  if(!weave){
    const w=canvas(64,64);
    for(let i=0;i<64;i++){
      w.fillStyle=i%2?'#ffffff0e':'#1a0e2414';w.fillRect(i,0,1,64);
      w.fillStyle=i%3?'#00000010':'#ffeedc09';w.fillRect(0,i,64,1);
      for(let j=i%4;j<64;j+=4)w.fillRect(j,i,1,1);
    }
    weave=w.canvas;
  }
  c.fillStyle=c.createPattern(weave,'repeat');
  c.fillRect(-256,-946,512,1280);
}

function texture(id,palette,plain){
  const c=canvas(256,640);
  jacquard(c,id,palette,plain);
  const map=new T.CanvasTexture(c.canvas);
  map.anisotropy=4;
  return map;
}

export function silk(F,lining){
  const {id,high,mid}=F, [ground,reverse,trim]=dye[id];
  const tone=lining?reverse:ground, key=lining?id+'-lining':id;
  let m;
  if(mid&&typeof document!=='undefined'){
    if(!atlas.has(key)){
      const ash=id==='K16',plain=lining!==['P13','P14'].includes(id);
      const map=texture(id,{
        field:'#'+tone.toString(16).padStart(6,'0'),band:'#'+trim.toString(16).padStart(6,'0'),
        gilt:ash?'#ae602f':'#d9a040',thread:ash?'#ffad46':'#ffe290',enamel:ash?'#da4616':'#0c9497',
      },plain);
      map.encoding=T.sRGBEncoding;
      // Pack relief, roughness and metalness into one linear texture. The
      // embroidery follows every pleat and catches a different light than silk.
      const relief=texture(id,{field:'#17ae0a',band:'#2eb40b',gilt:'#d96dc4',thread:'#ff57ac',enamel:'#ad7c67'},plain);
      atlas.set(key,{map,relief});
    }
    const {map,relief}=atlas.get(key);
    const params={map,roughnessMap:relief,metalnessMap:relief,metalness:1,roughness:1};
    m=high?new T.MeshPhysicalMaterial({...params,bumpMap:relief,bumpScale:.0042,
      sheen:.22,sheenColor:0xffc490,sheenRoughness:.48}):new T.MeshStandardMaterial(params);
  }else m=F.mat(tone,.11,.64);
  m.side=T.DoubleSide;m.name='Silk '+key;
  return {material:m,tone};
}
