// Plains of Kurukshetra. Gameplay uses a level 64-tile square. Large relief,
// ruins and tree trunks stay outside it, including at the two deployment sites.
import {washMap} from './src/field/verdant/ground.mjs';
import {makeKit, group, signs, around, sin, cos, pi, tau} from './models/palaces-kit.mjs';

const T=globalThis.THREE;
const clamp=x=>Math.min(1,Math.max(0,x));
const fade=x=>(3-2*x)*x*x;
const ramp=(a,b,x)=>fade(clamp((x-a)/(b-a)));
const outside=(x,z)=>Math.max(-x,-z,x-64,z-64);

function dice(seed) {
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
function hash(x,z) {
  let v=Math.imul(x,1597334677)^Math.imul(z,3812015801);
  v=Math.imul(v^(v>>>15),2246822519);
  return ((v^(v>>>13))>>>0)/4294967296;
}
function noise(x,z) {
  const i=Math.floor(x),j=Math.floor(z),a=fade(x-i),b=fade(z-j);
  return (1-b)*(hash(i,j)*(1-a)+hash(i+1,j)*a)+b*(hash(i,j+1)*(1-a)+hash(i+1,j+1)*a);
}
function field(x,z) {
  return .535*noise(x,z)+.27*noise(2.1*x,2.1*z)+.132*noise(4.27*x,4.27*z)+.063*noise(8.6*x,8.6*z);
}
function height(x,z) {
  const d=outside(x,z);
  if(d<=0) return -.014;
  const hill=field(x*.085,z*.083),spur=field(x*.154+1,z*.117-.8);
  const spine=1-Math.abs(2*noise(x*.039+.225*spur,z*.044+.311*hill)-1);
  const crown=1-Math.abs(2*noise(.015*x+.241*hill,.018*z+.174*spur)-1);
  // A shallow dry river bed separates the broken steps from the first ridge.
  return -.014-ramp(0,1.86,d)*(1-ramp(3,7,d))*(.25+.67*spur)
    +ramp(2.3,9,d)*(.55+4.1*hill*hill+1.28*ramp(.51,.694,spur))
    +ramp(7,21,d)*(1.87+6.4*hill**2+4.7*ramp(.38,.68,spur))
    +ramp(18,46,d)*(3.4+18.8*spine**3*(.35+.81*hill))
    +ramp(42,86,d)*(8.21+42*crown**4*spur);
}
function pasture(x,z) {
  const rough=field(.194*x+.71,.189*z);
  const m=field(x*.061+.7*rough,z*.084-.59*rough);
  const u=Math.abs((x+z-64)*.7071),v=Math.abs((x-z)*.7071);
  const track=ramp(1.67,3.73,u)*ramp(.89,2.49,v)*ramp(5.19,7.1,Math.hypot(x-32,z-32));
  const home=ramp(3.46,7.13,Math.min(Math.hypot(x-11,z-53),Math.hypot(x-53,z-11)));
  return track*home*ramp(.446,.736,.591*m+.409*rough+.135*ramp(-5,2,outside(x,z)));
}

// The three mask channels carry paving, metal inlay and the incised border.
// Drawing in world units gives the worn pavement a single continuous survey.
function paving(nodes) {
  const rand=dice(7643),canvas=document.createElement('canvas');
  canvas.width=canvas.height=2048;
  let ctx=canvas.getContext('2d');
  const scale=2048/72;
  ctx.setTransform(scale,0,0,scale,1024,1024);
  ctx.fillStyle='black';ctx.fillRect(-36,-36,72,72);
  ctx.lineCap='round';ctx.lineJoin='round';
  const rust='#732855',gold='#eaf718',cut='#6015b8';
  function arc(r,tint,width,begin=0,end=tau) {
    ctx.beginPath();ctx.arc(0,0,r,begin,end);ctx.strokeStyle=tint;ctx.lineWidth=width;ctx.stroke();
  }
  function stroke(points,tint,width,fill=false) {
    ctx.beginPath();
    for(const [x,y] of points) ctx.lineTo(x,y);
    if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
    ctx.lineWidth=width;ctx.strokeStyle=tint;ctx.stroke();
  }
  function stone() {
    return 'rgb('+Math.floor(144+rand()*87)+',0,0)';
  }
  function path(w,span,turn,cols) {
    ctx.save();ctx.rotate(turn);
    ctx.fillStyle='#450052';
    ctx.fillRect(-w,-span,w*2,span*2);
    for(let i=0;i<cols;i++) {
      const x0=-w+i*w*2/cols,x1=x0+w*2/cols;
      for(let z=-span;z<span;) {
        const h=.493+.611*rand(),end=z+h;
        if(rand()>.048) {
          const shift=rand()*.076;
          const slab=[[x0+shift,z],[x1-.054,z],[x1,z+.053],[x1-.023,end-.044],
            [x1-.097,end],[x0+.033,end-.024],[x0,end-.083],[x0,z+.066]];
          stroke(slab,cut,.026,stone());
          stroke(slab.slice(0,3),'#ed0f00',.028);
          if(rand()<.16) stroke([[x0,z],[x0+.12,z+.23],[x0+.31,z+.221],[x0+.34,z+.383]],rust,.023);
        }
        z=end;
      }
    }
    for(const s of signs) {
      for(const [dx,tint,width] of [[.021,cut,.08],[.122,gold,.059],[.388,cut,.048],[.451,gold,.027]])
        stroke([[s*(w-dx),-span],[s*(w-dx),span]],tint,width);
      for(let i=-span;i<span;i+=.688) {
        const x=s*(w-.246);
        stroke([[x,i],[x+.103,i+.225],[x,i+.45],[x-.103,i+.225],[x,i]],gold,.043);
      }
    }
    ctx.restore();
  }
  // Wheel ruts from supply carts diverge on the approaches, then disappear
  // beneath the fitted stones. Track spacing is slightly irregular.
  for(const s of signs) {
    ctx.save();ctx.scale(s,s);
    for(const [a,b,c,d,e,f,g,h] of [
      [-28,21,-17,21,-12,26,2,20],[-21,21,-17,6,-29,13,-17,-3],
      [-16,6,-7,4,-1,9,17,-11],[-17,18,-14,14,-21,1,-13,-14],
      [-13,11,-11,7,-21,-4,-29,-9],[-18,-3,-16,-7,-11,-4,-6,-.6],
      [5,3,17,3,27,-2,28,17]
    ]) {
      for(const offset of [-.33,.33]) {
        ctx.save();ctx.translate(offset,offset*.77);
        ctx.beginPath();ctx.moveTo(a,b);ctx.bezierCurveTo(c,d,e,f,g,h);
        ctx.lineWidth=.136;ctx.strokeStyle='rgba(0,0,188,.25)';ctx.stroke();
        ctx.lineWidth=.051;ctx.strokeStyle='rgba(0,0,227,.31)';ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
  }
  path(1.238,44,-pi/4,4);
  path(1.986,43,pi/4,6);
  function plaza(radius,count) {
    ctx.save();ctx.scale(radius,radius);
    for(let ring=0;ring<5;ring++) {
      const n=count*(ring+1);
      for(let i=0;i<n;i++) {
        const angle=tau*(i+.5*(ring%2))/n;
        arc(.1+.2*ring,stone(),.201,angle,angle+tau/n);
        stroke([[cos(angle)*.2*ring,sin(angle)*.2*ring],
          [cos(angle)*.2*(ring+1),sin(angle)*.2*(ring+1)]],cut,.007);
      }
      arc(.2*(ring+1),cut,.009);
    }
    for(const [r,width] of [[.185,.015],[.537,.012],[.719,.019],[.742,.006],[.929,.009],[.968,.021]])
      arc(r,gold,width);
    for(let i=0;i<24;i++) {
      ctx.rotate(tau/24);
      stroke([[0,.749],[.066,.836],[0,.914],[-.066,.836],[0,.749]],gold,.011);
      stroke([[0,.801],[.019,.836],[0,.87],[-.019,.836]],cut,.004,gold);
      if(i%2) continue;
      for(const side of signs) {
        ctx.beginPath();ctx.moveTo(0,.126);ctx.bezierCurveTo(.147*side,.234,.149*side,.468,0,.706);
        ctx.bezierCurveTo(.054*side,.516,.071*side,.4,0,.323);
        ctx.strokeStyle=cut;ctx.lineWidth=.034;ctx.stroke();
        ctx.strokeStyle=gold;ctx.lineWidth=.016;ctx.stroke();
      }
      stroke([[0,.076],[.042,.154],[0,.409],[-.042,.154],[0,.076]],gold,.008);
      arc(.041,cut,.017);
    }
    arc(.07,gold,.042);ctx.restore();
  }
  // Sparse broken procession tracks running to the ore fields.
  for(const {x,z} of nodes) {
    ctx.save();ctx.translate(x-32,z-32);
    for(let j=0;j<12;j++) {
      const angle=rand()*tau;
      arc(1.24+.413*rand(),j%3?cut:gold,.022+.049*rand(),angle,angle+rand()*.64);
    }
    ctx.restore();
  }
  // Use a separate tile for the fine gilding. The same medallion appears
  // at all three courts without a 64-megapixel close-up map of the plain.
  const inlay=document.createElement('canvas');
  inlay.width=inlay.height=1024;
  ctx=inlay.getContext('2d');
  ctx.setTransform(496,0,0,496,512,512);
  ctx.lineCap=ctx.lineJoin='round';
  plaza(1,8);
  const tiles=new T.CanvasTexture(canvas),seal=new T.CanvasTexture(inlay);
  for(const map of [tiles,seal]) {
    map.flipY=false;
    map.anisotropy=4;
  }
  return {tiles,seal};
}

const landscape=String.raw`
  uniform sampler2D silt, tiles, seal;
  varying vec3 vLand;
  varying vec2 vPlain;
  vec3 geology(vec2 uv) {
    vec2 slant=mat2(.865,-.502,.502,.865)*uv;
    vec4 macro=texture2D(silt,slant*.021);
    vec4 bank=texture2D(silt,uv*.083+.15*macro.ra);
    vec4 fine=texture2D(silt,slant*.244);
    vec4 grit=texture2D(silt,uv*1.071);
    vec2 centered=uv-32.;
    vec3 road=texture2D(tiles,centered/72.+.5).rgb;
    road*=1.-smoothstep(38.5,42.9,length(centered)+2.2*bank.r);
    float court=clamp(floor((uv.x-uv.y)/42.+.5),-1.,1.);
    vec2 emblem=(centered-vec2(21.,-21.)*court)/mix(5.314,3.946,abs(court));
    vec3 engraving=texture2D(seal,emblem*(496./1024.)+.5).rgb;
    road=mix(road,engraving,1.-smoothstep(.996,1.007,length(emblem)));
    float mixSand=.49*macro.r+.31*bank.r+.2*fine.r;
    float erosion=smoothstep(.28,.69,.51*bank.a+.49*fine.r);
    float paving=smoothstep(.049,.56,road.r)*(1.-.78*erosion);
    float score=road.b*(1.-.91*erosion);
    float inlay=road.g*(1.-.82*erosion);
    float gritShade=1.+(fine.g-.502)*1.37+(grit.g-.502)*.694;
    float split=fine.b*.691+bank.b*.426+grit.b*.281;
    float moss=smoothstep(.256,.83,vPlain.x+.51*(fine.r-.5)+.52*(bank.r-.5));
    vec3 earth=mix(vec3(.091,.046,.021),vec3(.368,.213,.102),smoothstep(.18,.83,mixSand));
    earth*=.853+.401*grit.r+.233*(fine.a-.5);
    earth=mix(earth,vec3(.079,.093,.028)*(.51+1.22*bank.r),moss*.929);
    earth=mix(earth,vec3(.138,.075,.038)*(.58+1.1*macro.r),vPlain.y*.95);
    vec3 slab=mix(vec3(.068,.033,.023),vec3(.346,.207,.128),road.r);
    slab*=.552+bank.r*.558+fine.r*.396;
    vec3 albedo=mix(earth,slab,paving);
    float bankWear=smoothstep(.018,.137,abs(fine.r-.49));
    albedo*=mix(.91,1.,bankWear);
    albedo*=1.-.83*score;
    albedo=mix(albedo,vec3(.676,.331,.052),inlay*.943);
    albedo*=gritShade*(1.-clamp(split,0.,.69)*.691);
    albedo*=.829+.262*macro.a+.177*bank.a;
    return albedo;
  }
`;
function plain(scene,nodes) {
  const bed=new T.PlaneGeometry(2,2,192,192).rotateX(-pi/2);
  const pos=bed.attributes.position,weights=[];
  // Tight posts on the plain, progressively wider toward the distant ridges.
  function coordinate(u) {
    const t=Math.abs(u);
    return 32+Math.sign(u)*(48*t+136*Math.max(0,3*t-2)**2);
  }
  for(let i=0;i<pos.count;i++) {
    const x=coordinate(pos.getX(i)),z=coordinate(pos.getZ(i));
    const d=outside(x,z),h=height(x,z);
    pos.setXYZ(i,x,h,z);
    weights.push(pasture(x,z),ramp(.17,1.26,d)*(1-ramp(3.28,6.61,d)));
  }
  bed.computeVertexNormals();
  bed.setAttribute('plain',new T.Float32BufferAttribute(weights,2));
  const m=new T.MeshStandardMaterial({roughness:.925,metalness:.012,envMapIntensity:.412});
  const {tiles,seal}=paving(nodes),soil=washMap(m);
  m.addEventListener('dispose',()=>{tiles.dispose();seal.dispose();});
  m.onBeforeCompile=s=>{
    s.uniforms.silt={value:soil};
    s.uniforms.tiles={value:tiles};
    s.uniforms.seal={value:seal};
    s.vertexShader='attribute vec2 plain; varying vec3 vLand; varying vec2 vPlain;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvLand=position;vPlain=plain;');
    s.fragmentShader=landscape+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 terrainUv=vLand.xz+vLand.y*vec2(.471,.659);
        vec3 soilColor=geology(terrainUv);
        float cliff=smoothstep(.14,3.7,vLand.y);
        float layer=fract(.36*vLand.y+soilColor.r*.58);
        soilColor=mix(soilColor,soilColor*vec3(.71,.669,.661)*(.75+.53*layer),cliff);
        diffuseColor.rgb=soilColor;
      `)
      .replace('#include <normal_fragment_maps>',`
        vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition);
        vec3 bx=cross(sy,normal), by=cross(normal,sx);
        float d=dot(sx,bx);
        float relief=soilColor.r*.114;
        vec3 delta=dFdx(relief)*bx+dFdy(relief)*by;
        normal=normalize(max(abs(d),.0000001)*normal-sign(d)*delta);
      `);
  };
  const terrain=new T.Mesh(bed,m);
  terrain.name='Kuru plain';terrain.receiveShadow=true;
  terrain.userData.plain=true;
  scene.add(terrain);
  return soil;
}

function scatter(scene,geometry,material,items,shadow=true) {
  const mesh=new T.InstancedMesh(geometry,material,items.length);
  const pose=new T.Object3D(),tint=new T.Color();
  items.forEach(([x,y,z,w,h,d,rx,ry,rz,color],i)=>{
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz);
    pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
    mesh.setColorAt(i,tint.setHex(color));
  });
  mesh.castShadow=shadow;mesh.receiveShadow=true;
  scene.add(mesh);
  return mesh;
}

function boulders(scene,soil) {
  const rand=dice(31623),talus=[],ridges=[];
  const colors=[0x865336,0x694530,0xb78b58,0x69523d,0x956446];
  const hue=()=>colors[Math.floor(rand()*colors.length)];
  for(let i=0;i<208;i++) {
    const edge=i%4,along=rand()*74-5,reach=1.36+rand()**2*16;
    const x=edge>1?along:edge===0?-reach:64+reach;
    const z=edge<2?along:edge===2?-reach:64+reach;
    const size=Math.min(.52+rand()**2*3.88,outside(x,z)*.498);
    ridges.push([x,height(x,z)-.397*size,z,size,.749*size+rand()*.75,size*1.3,.106*rand(),tau*rand(),.273*rand(),hue()]);
    for(let j=0;j<9;j++) {
      const xx=x+rand()*4-2,zz=z+rand()*4-2,r=.084+rand()**3*.723;
      if(outside(xx,zz)<r*1.53)continue;
      talus.push([xx,height(xx,zz)-.216*r,zz,r,r*(.527+rand()*.498),r*.748,rand(),rand()*tau,rand(),hue()]);
    }
  }
  for(let i=0;i<1354;i++) {
    const x=rand()*68-2,z=rand()*68-2;
    if(Math.abs(x+z-64)<3.28)continue;
    const size=.022+.073*rand()**3;
    talus.push([x,height(x,z),z,size,size*.56,size*.883,rand(),tau*rand(),rand(),hue()]);
  }
  const m=new T.MeshStandardMaterial({roughness:.984,envMapIntensity:.327});
  m.onBeforeCompile=s=>{
    s.uniforms.minerals={value:soil};
    s.vertexShader='varying vec3 ledge;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nledge=(instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 ledge; uniform sampler2D minerals;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 uvRock=ledge.xz+ledge.y*vec2(.319,.813);
        vec4 sand=texture2D(minerals,uvRock*.254);
        vec4 grains=texture2D(minerals,uvRock*1.18);
        float layer=fract(ledge.y*1.47+.328*sand.r+uvRock.x*.061);
        diffuseColor.rgb*=(.47+.6*grains.r+.52*sand.r)*(.659+.462*layer)*(1.-.62*sand.b);
      `);
  };
  const geo=new T.IcosahedronGeometry(1,2);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const s=.754+.384*noise(3*x+y,3*z+y);
    pos.setXYZ(i,x*s,Math.min(.72,y)*s-.113*Math.max(-y,0),z*s);
  }
  geo.computeVertexNormals();
  scatter(scene,geo,m,ridges);
  scatter(scene,new T.IcosahedronGeometry(),m,talus,false);
}

function grass(scene,wind,nodes) {
  const rand=dice(227),verts=[],colors=[],speed=[];
  for(let i=0;i<12584;i++) {
    const x=rand()*72-4,z=rand()*72-4,patch=pasture(x,z);
    if(patch<.176||rand()>patch*1.23||nodes.some(n=>Math.hypot(x-n.x,z-n.z)<1.2))continue;
    const straw=rand()*.35+.24*noise(x*.47,z*.49),size=.081+rand()**2*.21;
    const h=height(x,z);
    for(let j=0;j<14;j++) {
      const a=rand()*tau,r=rand()*.273,b=rand()*.83+.36,w=.013+.019*rand();
      const xx=x+sin(a)*r,zz=z+cos(a)*r;
      const dx=cos(a)*w,dz=-sin(a)*w;
      const lean=size*b*(.17+.45*rand());
      verts.push(xx-dx,h-.021,zz-dz,xx+dx,h-.021,zz+dz,
        xx+sin(a)*lean+.037,h+size*b,zz+cos(a)*lean);
      speed.push(0,0,size*b);
      colors.push(.072,.052,.014,.117,.093,.028,.213+straw,.22+straw*.579,.043+straw*.163);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('sway',new T.Float32BufferAttribute(speed,1));
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
    s.uniforms.wind=wind;
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;');
    s.vertexShader='attribute float sway;uniform float wind;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);')
      .replace('#include <begin_vertex>',`
        vec3 transformed=position;
        transformed.x+=sway*(.117*sin(position.z*.73+wind*2.43+position.x*1.38)+.083*sin(wind*3.3+position.z*1.41));
      `);
  };
  geo.computeVertexNormals();
  const blades=new T.Mesh(geo,m);
  blades.name='Windblown bent grass';blades.receiveShadow=true;scene.add(blades);
}

// Combine the weathered architecture in world space. Its original metal and
// marble have the same rough sandstone finish after centuries of exposure.
function ruins(scene,soil) {
  const a=makeKit(0,0),{root,p,cyl,box,gem,base,gallery,roof,spire,dome,arch}=a;
  const rand=dice(45122);
  function pillar(x,z,size,broken) {
    const f=group(root,x,height(x,z)-.27,z,rand()*pi,size);
    f.rotation.z=broken?.23*(rand()-.5):0;
    box(f,p.earth,0,.228,0,1.726,.456,1.726);
    box(f,p.stone,0,.554,0,1.483,.187,1.483);
    cyl(f,p.rock,0,.869,0,.786,.449,.542,8);
    const h=broken?rand()*2.563+.861:3.942;
    cyl(f,p.stone,0,1+h/2,0,.534,h,.367,12);
    for(const y of [1,1.17,h+.91]) cyl(f,p.rock,0,y,0,.594,.124,.536,12);
    if(!broken) {
      cyl(f,p.marble,0,h+1.242,0,.412,.547,.813,12);
      around(f,8,side=>gem(side,p.gilt,0,h+1.283,.604,.221,.303,.165));
      box(f,p.rock,0,h+1.604,0,1.425,.263,1.425);
      box(f,p.stone,0,h+1.821,0,1.591,.203,1.591);
      spire(f,0,h+1.92,0,1.641);
    }
  }
  for(const s of signs) {
    for(const t of signs) {
      const x=s<0?-5.1:69.1,z=t<0?-5.1:69.1;
      for(let i=0;i<4;i++) {
        pillar(x,z-t*(9.841+i*5.413),1.12-.24*rand(),i%3!==1);
        pillar(x-s*(12.142+i*5.413),z,.811+.318*rand(),i%3===2);
      }
    }
  }
  function temple(x,z,angle,s,tiers) {
    const f=group(root,x,height(x,z)-2.628,z,angle,s);
    box(f,p.earth,0,-5.277,0,13.752,10.576,9.997);
    base(f,13.927,10.161,3.377);
    for(let j=0;j<tiers;j++) {
      const floor=group(f,0,3.26+2.238*j);
      const w=12.16-j*1.861,d=9.384-j*1.442;
      gallery(floor,w,d,1.451,8-j,6-j);
      roof(floor,1.669,w+.875,d+.881,.679,p.rock);
      for(const sx of signs)for(const sz of signs)
        spire(floor,sx*(w*.5-.329),2.217,sz*(d*.5-.312),1.227);
    }
    dome(f,0,3.269+tiers*2.247,0,2.445,p.rock);
    for(const sign of signs) {
      const porch=group(f,sign*8.312,0,1.216);
      base(porch,4.627,6.234,4.09);
      box(porch,p.earth,0,-5.277,0,4.539,10.576,6.147);
      for(const b of signs) arch(porch,b*.925,3.986,2.553,1.876,2.248,.592,p.rock);
      roof(porch,6.269,5.16,6.941,1.283,p.rock);
      dome(porch,0,7.421,0,1.248,p.rock);
    }
  }
  temple(29,-21,.186,1.342,4);
  temple(74,-17,-.782,.796,2);
  temple(-26,32,1.474,1.236,3);
  temple(90,32,-1.412,1.104,4);
  temple(37,88,3.031,1.438,4);
  temple(-11,91,2.156,1.186,3);
  const pos=[],norm=[],colors=[],indices=[];
  const v=new T.Vector3(),normal=new T.Matrix3(),tint=new T.Color();
  root.updateMatrixWorld(true);
  root.traverse(o=>{
    if(!o.isMesh)return;
    const {position:xyz,normal:n}=o.geometry.attributes;
    const ix=o.geometry.index,offset=pos.length/3;
    normal.getNormalMatrix(o.matrixWorld);
    tint.copy(o.material.color).lerp(new T.Color(0x9e7150),.42).multiplyScalar(.403+.227*rand());
    for(let i=0;i<xyz.count;i++) {
      v.fromBufferAttribute(xyz,i).applyMatrix4(o.matrixWorld);pos.push(v.x,v.y,v.z);
      v.fromBufferAttribute(n,i).applyNormalMatrix(normal);norm.push(v.x,v.y,v.z);
      colors.push(tint.r,tint.g,tint.b);
    }
    for(let i=0;i<(ix?.count??xyz.count);i++) indices.push(offset+(ix?ix.getX(i):i));
  });
  const geo=new T.BufferGeometry();
  for(const [name,array] of [['position',pos],['normal',norm],['color',colors]])
    geo.setAttribute(name,new T.Float32BufferAttribute(array,3));
  geo.setIndex(indices);
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.91,envMapIntensity:.44});
  m.onBeforeCompile=s=>{
    s.uniforms.minerals={value:soil};
    s.vertexShader='varying vec3 oldStone;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\noldStone=position;');
    s.fragmentShader='varying vec3 oldStone; uniform sampler2D minerals;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 wall=oldStone.xz+oldStone.y*vec2(.27,.62);
        vec4 stain=texture2D(minerals,wall*.231);
        vec4 grains=texture2D(minerals,wall*.861);
        diffuseColor.rgb*=(.372+.563*grains.r+.76*stain.r)*(1.-.523*stain.b);
      `);
  };
  const site=new T.Mesh(geo,m);
  site.name='Old royal highway';site.castShadow=site.receiveShadow=true;
  scene.add(site);
}

function forest(scene,wind) {
  const rand=dice(8485),wood=[],boughs=[];
  const twig=new T.Object3D(),up=new T.Vector3(0,1,0);
  function branch(a,b,r) {
    const dir=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const length=dir.length();
    twig.quaternion.setFromUnitVectors(up,dir.normalize());
    wood.push([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,
      r,length,r,twig.rotation.x,twig.rotation.y,twig.rotation.z,0x4a3222]);
  }
  const colors=[0x494d1b,0x84772f,0x647329,0x3c471c,0x788037];
  for(let i=0;i<279;i++) {
    const side=i%4,t=rand()*93-14,d=5.828+rand()**2*23;
    const x=side===0?-d:side===1?64+d:t,z=side===2?-d:side===3?64+d:t;
    if(field(x*.086,z*.087)<.418) continue;
    const y=height(x,z),h=1.631+3.369*rand()**2;
    const fork=[x+h*(rand()-.5)*.26,y+.473*h,z+h*(rand()-.5)*.23];
    branch([x,y-1.7,z],fork,.071*h);
    for(let j=0;j<6;j++) {
      const a=2.4*j+rand(),r=(j?rand()*.29+.276:.037)*h;
      const tip=[fork[0]+sin(a)*r,y+h*(.698+rand()*.31),fork[2]+cos(a)*r];
      branch(fork,tip,.037*h);
      const tone=colors[Math.floor(rand()*colors.length)];
      for(let f=0;f<5;f++) {
        const size=h*(.716+.268*rand());
        boughs.push([tip[0]+size*(rand()-.5)*.31,tip[1],tip[2]+size*(rand()-.5)*.217,
          size,size*.678,1,(rand()-.5)*2.177,pi*.27*f+rand()*.51,rand()*.626-.316,tone]);
      }
    }
  }
  scatter(scene,new T.CylinderGeometry(.44,1,1,5,1,true),
    new T.MeshStandardMaterial({roughness:1}),wood);
  // Small strokes give each open crown a ragged, translucent silhouette.
  const cvs=document.createElement('canvas');cvs.width=cvs.height=256;
  const ctx=cvs.getContext('2d');
  for(let i=0;i<79;i++) {
    const t=tau*rand(),r=rand()**.723*(77+18*sin(6*t)+7*cos(3*t));
    const x=128+cos(t)*r,y=126+sin(t)*r;
    const brightness=85+rand()*93+(128-y)*.67;
    for(let j=0;j<72;j++) {
      const a=tau*rand(),d=rand()**.669*29;
      const c=Math.max(43,Math.min(255,Math.floor(brightness+rand()*49)));
      ctx.fillStyle='rgb('+c+','+c+','+c+')';
      ctx.beginPath();ctx.ellipse(x+d*sin(a),y+d*cos(a),1.153+rand()*2.356,1.253+rand(),a,0,tau);ctx.fill();
    }
  }
  const leaves=new T.CanvasTexture(cvs);
  const m=new T.MeshLambertMaterial({map:leaves,alphaTest:.42,side:T.DoubleSide});
  m.addEventListener('dispose',()=>leaves.dispose());
  m.onBeforeCompile=s=>{
    s.uniforms.wind=wind;
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal*=faceDirection;');
    s.vertexShader='uniform float wind;\n'+s.vertexShader
      .replace('#include <defaultnormal_vertex>','vec3 transformedNormal=mat3(viewMatrix)*normalize(vec3(0.,1.,0.)+mat3(instanceMatrix)*position*.719);')
      .replace('#include <begin_vertex>',`
        vec3 transformed=position;
        transformed.x+=.017*(position.y+.5)*sin(wind*1.81+instanceMatrix[3].z+position.x*3.);
      `);
  };
  scatter(scene,new T.PlaneGeometry(),m,boughs);
}

// The camera can orbit outside the play square. Pull down only the near
// escarpment when looking back through its trees and pillars. Use the same
// offset for the depth pass to avoid shadows from the lowered landmarks.
function foreground(hills) {
  const sides={value:new T.Vector4()};
  const adjusted=new Set();
  function apply(m,plain) {
    if(adjusted.has(m)) return;
    adjusted.add(m);
    const prepare=m.onBeforeCompile,key=m.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+(plain?'_plain':'_rim');
    m.onBeforeCompile=(s,renderer)=>{
      prepare.call(m,s,renderer);
      s.uniforms.lowerRim=sides;
      s.vertexShader='uniform vec4 lowerRim;\n'+s.vertexShader
        .replace('#include <project_vertex>',`
          vec3 site=transformed;
          #ifdef USE_INSTANCING
            site=(instanceMatrix*vec4(site,1.)).xyz;
          #endif
          vec4 edge=smoothstep(vec4(0.),vec4(2.7),vec4(-site.x,site.x-64.,-site.z,site.z-64.))*lowerRim;
          float lower=max(max(edge.x,edge.y),max(edge.z,edge.w))*${plain?'max(0.,site.y+.28)':'39.'};
          #ifdef USE_INSTANCING
            // Instance columns are orthogonal with unequal scale.
            mat3 basis=mat3(instanceMatrix);
            vec3 size2=vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
            transformed-=(vec3(0.,lower,0.)*basis)/size2;
          #else
            transformed.y-=lower;
          #endif
          #include <project_vertex>
        `);
    };
  }
  for(const mesh of hills.children) {
    apply(mesh.material,mesh.userData.plain);
    if(!mesh.castShadow) continue;
    const {map,alphaTest}=mesh.material;
    mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest});
    apply(mesh.customDepthMaterial,false);
  }
  return camera=>{
    const {x,y,z}=camera.position;
    const weight=d=>ramp(2.8,6.3,d)*(1-ramp(.733,1.691,y/Math.max(1,d)));
    sides.value.set(weight(-x),weight(x-64),weight(-z),weight(z-64));
  };
}

export function ground(scene,nodes=[]) {
  const wind={value:0},hills=new T.Group();
  hills.name='Kurukshetra';
  scene.add(hills);
  const soil=plain(hills,nodes);
  boulders(hills,soil);
  grass(hills,wind,nodes);
  ruins(hills,soil);
  forest(hills,wind);
  const clearView=foreground(hills);
  return (time,camera)=>{
    wind.value=time;
    if(camera) clearView(camera);
  };
}
