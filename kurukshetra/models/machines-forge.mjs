// Formed plate, turned metal, flexible lines and die-struck ornament shared by the six machines.
import { finishes, patinate } from './armor-patina.mjs';

const T = globalThis.THREE;
export const X = [1,0,0], Y = [0,1,0], Z = [0,0,1], O = [0,0,0], sides = [-1,1], pi = Math.PI;
export const add = (a,b) => a.map((v,i) => v+b[i]);
export const mul = (a,k) => a.map(v => v*k);
export const mix = (a,b,k) => add(mul(a,1-k),mul(b,k));
const vec = a => new T.Vector3(...a);
export function group(parent,o=O,rot=O) {
  const g = new T.Group();
  g.position.set(...o); g.rotation.set(...rot); parent.add(g);
  return g;
}
export function joint(parent,o,rot) {
  const g=group(parent,o,rot);
  g.userData.joint=true;
  return g;
}

// Keep deforming geometry outside the rigid joint weld. The volume bake
// clones materials, so retain the common alloy program on the prototype.
class MovingSurface extends T.MeshStandardMaterial {
  onBeforeCompile(shader) { patinate(shader); }
}
export function movingSurface(parent,geometry,name) {
  const material=new MovingSurface({vertexColors:true,envMapIntensity:1.2,side:T.DoubleSide});
  const piece=mesh(parent,geometry,material);
  piece.userData.joint=true;
  piece.name=name;
  for(const key of ['position','normal'])geometry.attributes[key].setUsage(T.DynamicDrawUsage);
  return piece;
}
function mesh(g,geo,m,o=O,rot=O) {
  const obj=new T.Mesh(geo,m);
  obj.position.set(...o); obj.rotation.set(...rot); g.add(obj);
  return obj;
}
function surface(color,metalness=.64,roughness=.32,emissive=0,emissiveIntensity=0) {
  return new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
}
function palette(k,hi) {
  const p={
    armor:surface(k?0x9a2a23:0xe1d8c5,k?.692:.35,k?.279:.393),
    edge:surface(k?0xb03226:0xf4ead4,k?.48:.34,.316),
    trim:surface(k?0xc28b47:0xe1a94e,.786,.332),
    glint:surface(k?0xffc572:0xffdf96,.727,.247),
    bronze:surface(k?0x864926:0x985f2c,.77,.369),
    accent:surface(k?0x551718:0x10286d,.535,.317),
    saffron:surface(0xfa780a,.13,.61),
    cloth:surface(k?0xae1121:0x1b3387,.08,.75),
    dark:surface(k?0x21191e:0x192334,.61,.402),
    steel:surface(k?0x635457:0x687784,.824,.319),
    bright:surface(0xcac0b0,.86,.2),
    iron:surface(k?0x393138:0x3a4551,.7,.34),
    black:surface(0x0c0f15,.32,.53),
    lens:surface(k?0x841b0c:0x046486,.59,.176),
    light:surface(k?0xf64103:0x008fba,.135,.197,k?0xff4304:0x04baff,1.17),
    hot:surface(k?0xffbc4f:0x88faff,.123,.141,k?0xff9810:0x56edff,2.32),
    ore:surface(0x062d78,.49,.178,0x0030aa,.37),
    gem:surface(0x0789df,.41,.164,0x007ce6,.63),
    ice:surface(0x8af1ff,.34,.125,0x52bfff,.94),
  };
  for(const [key,m] of Object.entries(p)) m.name=(k?'Kaurava ':'Pandava ')+key;
  if(hi) finishes({
    gold:[p.trim,p.glint,p.bronze], plate:[p.dark,p.steel,p.bright,p.iron],
    enamel:[p.armor,p.edge,p.accent], hide:[p.black],
    stone:[p.lens,p.ore,p.gem,p.ice], silk:[p.saffron,p.cloth],
  });
  return p;
}

// Paint the road-facing parts in the parked pose. These colors move with
// the individual links and feet and are multiplied by the shared volume
// bake when the model is welded. No texture or per-frame traversal.
export function weather(root) {
  root.updateMatrixWorld(true);
  let serial=41;
  root.traverse(part=>{
    if(!part.isMesh||!part.material.userData.craft)return;
    const mark=part.userData.temper=(serial+=79)&255;
    const {geometry,material}=part, {position,normal}=geometry.attributes;
    if(material.emissiveIntensity||geometry.attributes.color)return;
    const e=part.matrixWorld.elements;
    if(e[13]>1.59)return;
    const c=material.color, rust=.81+.28*mark/255;
    let tint;
    for(let i=0;i<position.count;i++){
      const y=e[1]*position.getX(i)+e[5]*position.getY(i)+e[9]*position.getZ(i)+e[13];
      if(y>1.02)continue;
      const dust=(1.-Math.max(0,y)/1.02)**2*rust*(1-.24*normal.getY(i));
      tint??=new Float32Array(position.count*3).fill(1);
      tint[i*3]=1+dust*(.026/(.014+c.r)-.16);
      tint[i*3+1]=1+dust*(.013/(.014+c.g)-.26);
      tint[i*3+2]=1+dust*(.007/(.014+c.b)-.36);
    }
    if(tint)geometry.setAttribute('color',new T.BufferAttribute(tint,3));
  });
}

function rect(w,h,c) {
  const a=w/2,b=h/2,d=Math.min(w,h)*c;
  return d ? [[-a+d,-b],[a-d,-b],[a,-b+d],[a,b-d],[a-d,b],[-a+d,b],[-a,b-d],[-a,-b+d]]
    : [[-a,-b],[a,-b],[a,b],[-a,b]];
}
export function poly(g,pts,m,o,rot) {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
  geo.computeVertexNormals();
  return mesh(g,geo,m,o,rot);
}
// Cross sections advance from the rear to the front. Explicit rim cuts let silhouette,
// bevel and recessed gasket retain independent colors at a shallow viewing angle.
function skin(g,rings,m,o,rot) {
  const cap=rings[0], n=cap.length, pts=[];
  const ccw=T.ShapeUtils.area(cap.map(([x,y])=>new T.Vector2(x,y)))>0;
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j];
    for(let i=0;i<n;i++){
      const k=(i+1)%n;
      if(ccw) pts.push(...a[i],...a[k],...b[k],...a[i],...b[k],...b[i]);
      else pts.push(...a[i],...b[k],...a[k],...a[i],...b[i],...b[k]);
    }
  }
  const far=rings.at(-1);
  const ix=T.ShapeUtils.triangulateShape(cap.map(([x,y])=>new T.Vector2(x,y)),[]);
  for(const [a,b,c] of ix) pts.push(...cap[c],...cap[b],...cap[a],...far[a],...far[b],...far[c]);
  const part=poly(g,pts,m,o,rot);
  if(m.userData.craft) {
    // The first and last chamfers take wear. Flat caps form the final
    // band, after the strip of six corners per side of each cross section.
    part.userData.band=n*6;
    part.userData.rims=rings.map((_,i)=>i===rings.length-1?108:i===0?171:i===rings.length-2?212:103);
  }
  return part;
}

export function forge(id,detail) {
  const k=id[0]==='K',hi=detail===2,mid=detail>0,p=palette(k,hi);
  const root=new T.Group(), motions=[];
  const tick=fn=>motions.push(fn);
  root.userData.animate=(time,move=0,attack=0,seed=0)=>{
    for(const fn of motions) fn(time,move,attack,seed);
  };
  const segments=n=>hi?n:mid?Math.max(6,Math.round(n*.57)):Math.max(5,Math.round(n*.34));
  function loft(g,rows,m,c=.18,o=O,rot=O) {
    return skin(g,rows.map(([z,y,w,h,x=0,cut=c])=>rect(w,h,mid?cut:0).map(([a,b])=>[x+a,y+b,z])),m,o,rot);
  }
  // Conform a relief to a curved casting. Subdivision keeps the long diagonals
  // of engraved faces above the substrate as the metal turns away from view.
  function emboss(g,draw,project,step=.147) {
    const die=new T.Group();
    draw(die);
    die.updateMatrixWorld(true);
    die.traverse(node=>{
      if(!node.isMesh) return;
      const geo=node.geometry,pos=geo.attributes.position,ix=geo.index?.array;
      const points=[],out=[];
      for(let i=0;i<pos.count;i++) {
        points.push(new T.Vector3().fromBufferAttribute(pos,i).applyMatrix4(node.matrixWorld));
      }
      const limit=(hi?step:mid?step*2:1)**2;
      function triangle(a,b,c) {
        const ab=a.distanceToSquared(b),bc=b.distanceToSquared(c),ca=c.distanceToSquared(a);
        const max=Math.max(ab,bc,ca);
        if(max>limit) {
          if(max===bc) [a,b,c]=[b,c,a];
          else if(max===ca) [a,b,c]=[c,a,b];
          const cut=a.clone().lerp(b,.5);
          triangle(a,cut,c); triangle(cut,b,c);
        } else {
          for(const v of [a,b,c]) out.push(...project(v.x,v.y,v.z));
        }
      }
      for(let i=0;i<(ix?.length??pos.count);i+=3) {
        triangle(points[ix?ix[i]:i],points[ix?ix[i+1]:i+1],points[ix?ix[i+2]:i+2]);
      }
      poly(g,out,node.material);
    });
  }
  function shell(g,rows,a,b,thickness,m) {
    const n=Math.max(1,Math.ceil(Math.abs(a-b)*(hi?6:mid?3:1.3)));
    return skin(g,rows.map(([z,y,w,h])=>{
      const ring=[];
      for(let i=0;i<=n;i++) {
        const angle=a+(b-a)*i/n;
        ring.push([Math.sin(angle)*w,y+Math.cos(angle)*h,z]);
      }
      for(let i=n;i>=0;i--) {
        const angle=a+(b-a)*i/n;
        ring.push([Math.sin(angle)*(w-thickness),y+Math.cos(angle)*(h-thickness),z]);
      }
      return ring;
    }),m);
  }
  function block(g,o,size,m,c=.17,rot=O) {
    const [w,h,d]=size,b=Math.min(w,h,d)*.078,l=d*.5;
    if(!mid || !c) return mesh(g,new T.BoxGeometry(...size),m,o,rot);
    // Mill an extra rolled lip only where its width can catch a highlight.
    return loft(g,hi&&b>.00196?[[-l,0,w-2*b,h-2*b],[-l+b,0,w,h],[l-b,0,w,h],[l,0,w-2*b,h-2*b]]
      :[[-l,0,w,h],[l,0,w,h]],m,c,o,rot);
  }
  function plate(g,o,path,depth,m,rot=O,bevel=.055) {
    const layer=(z,s)=>path.map(([x,y])=>[x*s,y*s,z]);
    const d=depth*.5;
    return skin(g,hi&&bevel?[layer(-d,1-bevel),layer(-.73*d,1),layer(.73*d,1),layer(d,1-bevel)]
      :[layer(-d,1),layer(d,1)],m,o,rot);
  }
  function escutcheon(g,o,path,d,m,rot=O,rim=p.trim) {
    const mount=group(g,o,rot);
    plate(mount,O,path,d,mid?rim:m);
    if(mid) {
      plate(mount,[0,0,d*.46],path.map(([x,y])=>[x*.94,y*.94]),d*.54,m);
      if(hi) for(const [x,y] of path) cyl(mount,[x*.86,y*.86,d*.726],Z,.014,.013,p.bright,6);
    }
    return mount;
  }
  function shaft(g,a,b,r,m,n=14,s=r,open=false) {
    const dir=vec(b).sub(vec(a));
    const node=mesh(g,new T.CylinderGeometry(s,r,dir.length(),segments(n),1,open),m,mix(a,b,.5));
    node.quaternion.setFromUnitVectors(vec(Y),dir.normalize());
    return node;
  }
  function cyl(g,o,axis,r,d,m,n=16,s=r,open=false) {
    return shaft(g,add(o,mul(axis,-d*.5)),add(o,mul(axis,d*.5)),r,m,n,s,open);
  }
  function ball(g,o,size,m,n=20) {
    const s=segments(n),node=mesh(g,new T.SphereGeometry(1,s,Math.max(4,Math.ceil(s*.58))),m,o);
    node.scale.set(...size);
    return node;
  }
  function ring(g,o,axis,r,t,m,n=24) {
    const node=mesh(g,new T.TorusGeometry(r,t,hi&&t>=.014?6:4,segments(n)),m,o);
    node.quaternion.setFromUnitVectors(vec(Z),vec(axis));
    return node;
  }
  function lathe(g,o,axis,profile,m,n=32) {
    const node=mesh(g,new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),segments(n)),m,o);
    node.quaternion.setFromUnitVectors(vec(Y),vec(axis));
    if(hi) {
      node.userData.course=profile.length;
      node.userData.rims=profile.map(([r],i)=>{
        const left=profile[i-1]?.[0]??r,right=profile[i+1]?.[0]??r;
        return r>left||r>right?185:r<left||r<right?71:114;
      });
    }
    return node;
  }
  function beam(g,a,b,w,h,m,c=.15) {
    const dir=vec(b).sub(vec(a)),node=block(g,mix(a,b,.5),[w,h,dir.length()],m,c);
    node.quaternion.setFromUnitVectors(vec(Z),dir.normalize());
    return node;
  }
  function cable(g,points,r,m=p.black,coils=0) {
    const path=new T.CatmullRomCurve3(points.map(vec));
    const line=mesh(g,new T.TubeGeometry(path,points.length*(hi?3:2),r,hi?7:5,false),m);
    if(hi) for(let i=0;i<coils;i++){
      shaft(g,path.getPointAt((i+.16)/coils).toArray(),path.getPointAt((i+.66)/coils).toArray(),
        r*1.066,p.iron,10,r*1.066,true);
    }
    return line;
  }
  function ram(g,a,b,r) {
    shaft(g,a,b,r*.64,p.bright);
    shaft(g,a,mix(a,b,.55),r,p.steel);
    if(mid) {
      shaft(g,mix(a,b,.41),mix(a,b,.55),r*1.08,p.bronze,14);
      shaft(g,mix(a,b,.55),mix(a,b,.59),r*.91,p.trim,14);
      if(hi) for(const t of [.08,.15,.22,.29,.86,.92]) {
        shaft(g,mix(a,b,t),mix(a,b,t+.028),t>.8?r*.8:r*1.04,p.dark,14,undefined,true);
      }
    }
  }
  function hub(g,o,axis,r,depth=.12,m=p.steel) {
    const at=t=>add(o,mul(axis,depth*t));
    cyl(g,o,axis,r,depth,p.dark,24);
    cyl(g,at(.52),axis,r*.82,depth*.26,m,24,r*.75);
    if(mid) {
      cyl(g,at(.72),axis,r*.53,depth*.19,p.black,20);
      cyl(g,at(.81),axis,r*.36,depth*.29,p.bright,8);
      if(hi) {
        ring(g,at(.64),axis,r*.63,r*.046,p.trim,r<.13?14:24);
        cyl(g,at(.975),axis,r*.18,depth*.05,p.dark,6);
        const circle=group(g,at(.64));
        circle.quaternion.setFromUnitVectors(vec(Z),vec(axis));
        for(let i=0;i<6;i++) cyl(circle,[r*.69*Math.cos(i*pi/3),r*.69*Math.sin(i*pi/3),0],Z,r*.065,r*.068,p.bright,6);
      }
    }
  }
  function lamp(g,o,w,h,rot=O) {
    const b=group(g,o,rot);
    if(mid) block(b,O,[w*1.24,h*1.74,h*.6],p.dark,.28);
    block(b,[0,0,h*.28],[w,h,h*.29],p.light,.27);
    if(hi) {
      block(b,[0,0,h*.44],[w*.69,h*.24,h*.09],p.hot,.12);
      for(const s of sides) block(b,[s*w*.52,0,h*.31],[w*.056,h*1.22,h*.38],p.bronze,.05);
    }
    return b;
  }
  // Flush enamel medallion with a separate chasing at each cardinal
  // point. The boss and rim share the parent plate's single draw call.
  function medallion(g,o,r,rot=O) {
    const seal=group(g,o,rot);
    seal.scale.setScalar(r);
    cyl(seal,O,Z,1,.112,p.bronze,32,.969);
    cyl(seal,[0,0,.059],Z,.887,.049,p.accent,32,.859);
    ring(seal,[0,0,.069],Z,.937,.043,p.trim,36);
    for(let i=0;i<12;i++) {
      const die=group(seal,O,[0,0,i*pi/6]);
      plate(die,[0,.829,.095],[[0,-.091],[-.054,0],[0,.082],[.054,0]],.019,i%3?p.trim:p.glint,O,0);
    }
    if(k)sun(seal,[0,0,.094],.728);
    else {
      lotus(seal,[0,.021,.079],.884);
      cyl(seal,[0,-.269,.224],Z,.126,.087,p.bronze,12,.103);
      ball(seal,[0,-.269,.269],[.081,.081,.064],p.lens,10);
    }
  }
  // A ground glass element seated in a threaded brass retaining ring.
  function optic(g,o,r,rot=O) {
    const bezel=group(g,o,rot);
    bezel.scale.setScalar(r);
    lathe(bezel,O,Z,[[.98,-.23],[1,.019],[.874,.208],[.689,.208],[.638,.08]],p.bronze,18);
    ring(bezel,[0,0,.207],Z,.724,.057,p.glint,22);
    cyl(bezel,[0,0,.076],Z,.666,.123,p.black,18);
    ball(bezel,[0,0,.131],[.591,.591,.223],p.lens,16);
    ball(bezel,[0,0,.321],[.276,.276,.061],p.light,12);
    cyl(bezel,[0,0,.373],Z,.129,.032,p.hot,12);
    for(const sign of sides)for(const s of sides)
      cyl(bezel,[.57*sign,.57*s,.215],Z,.055,.052,p.steel,6);
  }
  // A lotus consists of seven overlapping leaves with a raised midrib.
  function lotus(g,o,r,rot=O,m=p.trim) {
    const mark=group(g,o,rot);
    mark.scale.setScalar(r);
    const leaf=[[-.16,.57],[-.13,.31],[0,.02],[.13,.31],[.16,.57],[0,1]];
    for(const i of [-3,3,-2,2,-1,1,0]) {
      const petal=group(mark,[0,-.32,(3-Math.abs(i))*.025],[0,0,i*.58]);
      petal.scale.setScalar(1-Math.abs(i)*.106);
      plate(petal,O,leaf,.061,m,O,0);
      if(hi) plate(petal,[0,0,.035],[[0,.08],[.098,.48],[0,.88]],.016,p.glint,O,0);
    }
    if(mid) plate(mark,[0,-.52,0],[[-.071,0],[0,-.21],[.071,0],[0,.16]],.052,m);
    return mark;
  }
  function sun(g,o,r,rot=O) {
    const glyph=group(g,o,rot);
    cyl(glyph,O,Z,.51*r,.032,p.trim,24);
    if(mid) {
      cyl(glyph,[0,0,.019],Z,.4*r,.013,p.accent,24);
      ring(glyph,[0,0,.025],Z,r*.28,r*.04,p.glint);
    }
    for(let i=0;i<12;i++) {
      const spoke=group(glyph,O,[0,0,i*pi/6]);
      plate(spoke,O,[[-.11*r,.63*r],[0,.47*r],[.11*r,.63*r],[0,(i%2?.82:1)*r]],.014,p.trim,O,0);
    }
    cyl(glyph,[0,0,.031],Z,r*.135,.02,p.glint,12);
  }
  return {root,k,hi,mid,p,tick,emboss,loft,shell,block,plate,escutcheon,shaft,cyl,ball,ring,lathe,beam,cable,ram,hub,lamp,lotus,sun,medallion,optic};
}
