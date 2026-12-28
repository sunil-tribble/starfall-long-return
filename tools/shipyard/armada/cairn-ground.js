import { finishCairn } from '../../../src/armada/cairn.js';
import { ceramicMaterial, smoothHardSurface } from './cairn-ceramic.js';
// Cairn Combine | ground division. Components are built around their physical
// axes so each rod, ram, hinge and cable runs between named mounting points.
const T = globalThis.THREE;
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], O = [0, 0, 0], sides = [-1, 1], pi = Math.PI;
const add = (a,b) => a.map((v,i)=>v+b[i]), sub = (a,b) => a.map((v,i)=>v-b[i]);
const mul = (a,k) => a.map(v=>v*k), lerp = (a,b,k) => add(a,mul(sub(b,a),k));
const mag = a => Math.hypot(...a), unit = a => mul(a,1/mag(a));
const cross = ([x,y,z],[i,j,k]) => [y*k-z*j,z*i-x*k,x*j-y*i];
const at = (o,u,a,v=X,b=0,w=Y,c=0) => add(o,add(mul(u,a),add(mul(v,b),mul(w,c))));
const vec = a => new T.Vector3(...a);
const surface = (color,metalness=.34,roughness=.58,emissive=0,emissiveIntensity=0) =>
  new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
// Cairn is cold forged rather than rusted: nearly black blue graphite carries
// the silhouette, restrained tungsten breaks catch the rim, and only sensors
// are allowed to go red. This keeps a close formation legible without turning
// the entire chassis into a warm, toy-like collection of panels.
const tungsten=surface(0x777a73,.61,.27), brushedIron=surface(0x263440,.72,.24),
  red=surface(0x1d3040,.63,.24), vermilion=surface(0x314b5c,.58,.24),
  charcoal=surface(0x101923,.76,.26), iron=surface(0x192735,.81,.25), steel=surface(0x64737a,.85,.22),
  nickel=surface(0xb5b09e,.72,.22), bronze=surface(0x43545e,.79,.26), black=surface(0x060b11,.43,.25),
  rubber=surface(0x0b0f14,.09,.91), tread=surface(0x151d24,.2,.78), ochre=surface(0x65716d,.62,.27),
  gold=surface(0x96998e,.59,.25), cavity=surface(0x03070b,.08,.27), glass=surface(0x16080b,.51,.1),
  lacquer=surface(0x0a1520,.91,.16),
  hotRed=surface(0xf01a12,.23,.19,0xe70602,2.7), hotCore=surface(0xffd8c0,.08,.17,0xff5a13,4.35),
  ember=surface(0xb41912,.3,.31,0xc90803,1.8),
  ceramic=ceramicMaterial('graphite ceramic',0x344146,.29,.46),
  // Pale ceramic is deliberately a soot-stained grey rather than literal
  // white: at gameplay distance it catches a rim light without making a
  // Combine walker read like a clean astronaut suit.
  porcelain=ceramicMaterial('weathered ceramic',0x65716d,.34,.31);

for(const [name,material] of Object.entries({tungsten,brushedIron,red,vermilion,charcoal,iron,steel,nickel,bronze,black,rubber,tread,ochre,gold,cavity,glass,lacquer,hotRed,hotCore,ember,ceramic,porcelain}))
  material.name='Combine '+name;

function group(parent,point=O,rotation=O) {
  const g=new T.Group(); parent.add(g); g.position.set(...point); g.rotation.set(...rotation); return g;
}
function rig(parent,motion,pivot) {
  const g=group(parent); g.userData={motion,pivot}; return g;
}
function frame(parent,o,u,v) {
  const g=group(parent,o);
  g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(vec(u),vec(v),vec(cross(u,v))));
  return g;
}
function along(parent,a,b,side=X) {
  const w=unit(sub(b,a));
  let v=cross(w,side);
  if(mag(v)<.01) v=cross(w,Z);
  if(mag(v)<.01) v=cross(w,Y);
  v=unit(v);
  return frame(parent,a,cross(v,w),v);
}
function mesh(parent,geometry,material,point=O) {
  const obj=new T.Mesh(geometry,material);
  parent.add(obj); obj.position.set(...point); return obj;
}
function triangles(parent,positions,material) {
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  smoothHardSurface(geo);
  return mesh(parent,geo,material);
}
function rect(w,h,c=.15) {
  const a=w/2,b=h/2,d=Math.min(w,h)*c;
  return !c?[[-a,-b],[a,-b],[a,b],[-a,b]]:
    [[-a+d,-b],[a-d,-b],[a,-b+d],[a,b-d],[a-d,b],[-a+d,b],[-a,b-d],[-a,-b+d]];
}
// Connect clockwise-matched rings. Separate cap vertices keep the sheared
// facets of the rolled plate sharp under a grazing light.
function skin(parent,rings,mat,cap=true) {
  const pts=[], n=rings[0].length;
  for(let k=1;k<rings.length;k++) {
    const lo=rings[k-1], hi=rings[k];
    for(let j=0;j<n;j++) {
      const t=(j+1)%n;
      pts.push(...lo[j],...lo[t],...hi[t],...lo[j],...hi[t],...hi[j]);
    }
  }
  if(cap) {
    const lo=rings[0],hi=rings.at(-1);
    const order=T.ShapeUtils.triangulateShape(lo.map(([x,y])=>new T.Vector2(x,y)),[]);
    for(const [a,b,c] of order) pts.push(...lo[c],...lo[b],...lo[a],...hi[a],...hi[b],...hi[c]);
  }
  return triangles(parent,pts,mat);
}

export function build(index, detail=true) {
  const root=new T.Group(), full=detail;
  root.name=['Riveter','Switchcat','Gantry','Jackstay','Ballast','Long Division'][index];
  function block(g,o,size,m,c=.15,edge=.06) {
    const [w,h,l]=size;
    if(!full||!c) return mesh(g,new T.BoxGeometry(w,h,l),m,o);
    const e=Math.min(w,h,l)*edge, end=l/2;
    const layer=(z,s)=>rect(w-s*2,h-s*2,c).map(([x,y])=>[x,y,z]);
    const rings=[layer(-end+e,0),layer(end-e,0)];
    if(e) { rings.unshift(layer(-end,e)); rings.push(layer(end,e)); }
    const node=skin(g,rings,m); node.position.set(...o); return node;
  }
  function loft(g,rows,m,c=.17) {
    return skin(g,rows.map(([z,y,w,h,x=0,cut=c])=>rect(w,h,cut).map(([i,j])=>[x+i,y+j,z])),m);
  }
  function bar(g,a,b,w,h,m,c=.15) {
    const l=mag(sub(b,a)); return block(along(g,a,b),[0,0,l/2],[w,h,l],m,c);
  }
  function shaft(g,a,b,r,m,n=12,s=r,open=false) {
    const d=sub(b,a), sideCount=full?n:Math.min(6,n);
    const body=mesh(g,new T.CylinderGeometry(s,r,mag(d),sideCount,1,open),m,lerp(a,b,.5));
    body.quaternion.setFromUnitVectors(vec(Y),vec(unit(d))); return body;
  }
  function dial(g,o,axis,r,d,m,n=16,s=r) {
    return shaft(g,at(o,axis,-d/2),at(o,axis,d/2),r,m,n,s);
  }
  function band(g,a,b,x,y,r,m,n=12,s=r) {
    return shaft(g,lerp(a,b,x),lerp(a,b,y),r,m,n,s);
  }
  function ball(g,o,size,m,n=14) {
    const node=mesh(g,new T.SphereGeometry(1,full?n:6,full?Math.ceil(n*.65):4),m,o);
    node.scale.set(...size); return node;
  }
  function ring(g,o,axis,r,t,m,n=24) {
    if(!full) return;
    const obj=mesh(g,new T.TorusGeometry(r,t,6,n),m,o);
    obj.quaternion.setFromUnitVectors(vec(Z),vec(axis)); return obj;
  }
  function cable(g,path,r,m,stripes=false) {
    if(!full) return;
    const curve=new T.CatmullRomCurve3(path.map(vec));
    mesh(g,new T.TubeGeometry(curve,path.length*4,r,8,false),m);
    if(stripes) {
      const count=Math.floor(curve.getLength()/(4.2*r));
      for(let j=0;j<count;j+=1) {
        const t=(j+.1)/count;
        shaft(g,curve.getPointAt(t).toArray(),curve.getPointAt(t+.47/count).toArray(),r*1.045,ochre,8,r*1.045,true);
      }
    }
  }
  function bolt(g,o,axis,r=.017,m=steel) {
    if(!full) return;
    dial(g,o,axis,r*1.25,r*.34,black,8);
    dial(g,at(o,axis,r*.23),axis,r,r*.52,m,6);
  }
  function rivetCircle(g,o,u,v,r,n,size,m) {
    if(!full) return;
    for(let i=0;i<n;i++) {
      const t=pi*2*i/n;
      bolt(g,at(o,u,Math.cos(t)*r,v,Math.sin(t)*r),cross(u,v),size,m);
    }
  }
  // An armor panel is drawn in an arbitrary pair of tangent directions.
  // Small offset polygons model the rolled edges and countersunk fasteners.
  function plate(g,o,u,v,poly,d,m,fix=0,face=1) {
    const node=frame(g,o,u,v);
    const shape=[...poly], n=poly.length;
    let area=0;
    for(let j=0;j<n;j++) {
      const [x,y]=poly[j],[a,b]=poly[(j+1)%n]; area+=x*b-y*a;
    }
    if(area<0) shape.reverse();
    const center=mul(shape.reduce(add,[0,0]),1/n);
    const e=full?Math.min(d*.14,.013):0;
    const layer=(z,s)=>shape.map(pt=>[...lerp(pt,center,s),z]);
    const rings=[layer(-d/2+e,0),layer(d/2-e,0)];
    if(e) { rings.unshift(layer(-d/2,.031)); rings.push(layer(d/2,.031)); }
    skin(node,rings,m);
    if(full && fix) {
      let last;
      for(const pt of shape) {
        const p=lerp(pt,center,.17);
        if(last && mag(sub(last,p))<fix*4.3) continue;
        last=p;
        bolt(node,[...p,d*face*.5],mul(Z,face),fix,charcoal);
      }
    }
    return node;
  }
  function flank(g,s,x,y,z,shape,d,m,fix=.014) {
    return plate(g,[s*x,y,z],Z,Y,shape,d,m,fix,-s);
  }
  // A shallow capsule reads as a forged shell instead of a primitive box.
  // It is deliberately thin through the impact axis: the load path, cable
  // trays, and recoil hardware must remain visible around its perimeter.
  function ceramicCowl(g,o,r,length,scale,m,rotation=O) {
    const node=mesh(g,new T.CapsuleGeometry(r,length,full?8:3,full?24:8),m,o);
    node.rotation.set(...rotation); node.scale.set(...scale); return node;
  }
  function grille(g,o,u,v,w,h,n) {
    if(!full) return;
    const p=frame(g,o,u,v);
    block(p,O,[w,h,.018],cavity,.08);
    for(let i=0;i<n;i++)
      block(p,[0,h*((i+.5)/n-.5),.012],[w*.95,h*.47/n,.032],iron,0).rotation.x=.43;
  }
  function caution(g,o,u,v,w,h,n) {
    if(!full) return;
    const p=frame(g,o,u,v);
    block(p,O,[w,h,.007],charcoal,0);
    const pitch=w/n, rise=Math.min(h*.74,pitch*.43);
    for(let i=0;i<n;i++) {
      const x=i*pitch-w/2;
      plate(p,[x,0,.004],X,Y,[[0,-h/2],[pitch*.53,-h/2],[pitch*.53+rise,h/2],[rise,h/2]],.006,ochre);
    }
  }
  function glow(g,o,w,h,mode=hotRed) {
    if(full) {
      block(g,add(o,[0,0,-.014]),[w*1.19,h*1.96,.044],iron,.22);
      block(g,add(o,[0,0,.002]),[w*1.1,h*1.52,.038],cavity,.2);
    }
    block(g,add(o,[0,0,.018]),[w,h,.023],mode,.21);
    if(full) block(g,add(o,[0,0,.031]),[w*.89,h*.28,.005],hotCore,0);
  }
  function scope(g,o,r,lit=true) {
    dial(g,o,Z,r,r*.68,charcoal,20);
    if(full) {
      ring(g,at(o,Z,r*.36),Z,r*.86,r*.11,bronze,20);
      dial(g,at(o,Z,r*.44),Z,r*.69,r*.29,cavity,16);
    }
    ball(g,at(o,Z,r*.52),[r*.42,r*.42,r*.19],lit?hotRed:glass,12);
  }
  // Shared facial language for the upper-tier walkers: a solid, arrowhead
  // helmet masks the machinery behind it, leaving a single, recessed optic.
  // The small white core sits within the red emitter rather than becoming a
  // separate friendly-looking "eye".
  function predatorVisor(parent,o,scale=1) {
    const p=group(parent,o);
    const s=scale;
    plate(p,O,X,Y,[[-.51*s,-.127*s],[-.343*s,.179*s],[-.11*s,.291*s],[.228*s,.245*s],
      [.512*s,.041*s],[.387*s,-.218*s],[.071*s,-.294*s],[-.372*s,-.238*s]],.115,lacquer,.014);
    plate(p,[0,.028*s,.067],X,Y,[[-.423*s,.031*s],[-.246*s,.158*s],[.077*s,.147*s],
      [.433*s,.036*s],[.276*s,-.036*s],[-.329*s,-.061*s]],.033,cavity);
    // Keep this centre at Riveter's authored combine eye point after the
    // local head offset: it remains the cinematic tracking target as well.
    plate(p,[-.119*s,-.004*s,.089],X,Y,[[-.194*s,-.026*s],[.149*s,-.02*s],
      [.205*s,.014*s],[.046*s,.039*s],[-.157*s,.029*s]],.014,hotRed);
    plate(p,[-.108*s,.002*s,.102],X,Y,[[-.041*s,-.011*s],[.052*s,-.008*s],
      [.076*s,.007*s],[-.026*s,.017*s]],.007,hotCore);
    for(const side of sides) {
      const cheek=group(p,[side*.381*s,-.089*s,.056],[0,0,-side*.119]);
      plate(cheek,O,X,Y,[[-.136*s,-.126*s],[-.073*s,.136*s],[.133*s,.112*s],
        [.19*s,-.055*s],[.052*s,-.168*s]],.073,brushedIron,.01);
      if(full) {
        plate(cheek,[0,-.009*s,.046],X,Y,[[-.082*s,-.051*s],[.089*s,.008*s],
          [.042*s,.053*s],[-.104*s,.023*s]],.019,tungsten);
        bolt(cheek,[side*.062*s,-.061*s,.091],Z,.014,steel);
      }
    }
    if(full) {
      for(let i=0;i<4;i++)
        block(p,[.197*s+i*.064*s,.107*s,.078],[.025*s,.121*s,.021],i===1?steel:iron,.08);
      plate(p,[.018*s,.268*s,.023],X,Y,[[-.331*s,-.03*s],[.315*s,-.022*s],
        [.201*s,.062*s],[-.238*s,.059*s]],.051,tungsten,.009);
    }
    return p;
  }
  // The high silhouette is deliberately a thin plate rather than a block.
  // It keeps the suits sharp at formation scale and stays light enough for
  // the detailed and field tiers to share the same rig budget.
  function bladeSpine(parent,o,side=1,scale=1) {
    const p=group(parent,o,[0,side*.09,0]);
    const s=scale;
    plate(p,O,X,Y,[[-.238*s,-.357*s],[.176*s,-.303*s],[.27*s,.348*s],
      [.096*s,1.123*s],[-.061*s,1.298*s],[-.173*s,.428*s]],.082,lacquer,.012);
    plate(p,[0,.004,.052],X,Y,[[-.143*s,-.199*s],[.101*s,-.154*s],[.168*s,.324*s],
      [.039*s,.923*s],[-.061*s,1.034*s],[-.11*s,.331*s]],.028,brushedIron,.008);
    plate(p,[side*.019*s,.02,.072],X,Y,[[-.049*s,.063*s],[.065*s,.111*s],
      [.041*s,.643*s],[-.031*s,.741*s]],.012,tungsten);
    return p;
  }
  function sweptBlade(parent,a,b,side=1,width=.28) {
    const p=along(parent,a,b,Y), length=mag(sub(b,a));
    cast(p,O,[0,0,length],[[0,width,.104,0,0,.12],[.46,width*.79,.082],
      [.84,width*.39,.043],[1,.035,.012,0,0,.05]],lacquer);
    if(full) {
      cast(p,[0,.007,.052],[0,.007,length*.91],[[0,width*.63,.031],[.59,width*.52,.024],
        [1,.018,.008]],brushedIron);
      plate(p,[0,.012,length*.48],X,Y,[[-width*.54,-.031],[width*.46,-.018],
        [width*.25,.027],[-width*.42,.029]],.015,tungsten);
      for(const t of [.17,.43,.67]) dial(p,[0,0,length*t],Z,width*.29,.026,steel,12);
    }
    return p;
  }
  function antenna(g,o,h,r=.027) {
    if(full) {
      dial(g,at(o,Y,h*.09),Y,r*1.45,h*.2,iron,10);
      dial(g,at(o,Y,h*.26),Y,r,h*.22,charcoal,10);
      dial(g,at(o,Y,h*.32),Y,r*1.06,h*.034,bronze,10);
    }
    shaft(g,o,at(o,Y,h),r*.41,steel,7,r*.21);
    if(full) dial(g,at(o,Y,h),Y,r*.45,h*.032,bronze,8);
  }
  function hinge(g,o,r,width,axis=X,m=iron) {
    dial(g,o,axis,r,width,charcoal,22);
    for(const s of sides) {
      const dir=mul(axis,s),center=at(o,dir,width/2);
      if(full) {
        dial(g,center,dir,r*.89,r*.16,m,20);
        dial(g,at(center,dir,r*.095),dir,r*.69,r*.13,black,20);
        ring(g,at(center,dir,r*.153),dir,r*.56,r*.045,steel,16);
        dial(g,at(center,dir,r*.164),dir,r*.38,r*.125,bronze,12);
        dial(g,at(center,dir,r*.245),dir,r*.24,r*.09,ochre,6);
        const t=Math.abs(dir[0])>.8?Y:X;
        rivetCircle(g,at(center,dir,r*.089),t,cross(dir,t),r*.775,6,r*.056,nickel);
      } else dial(g,center,dir,r*.46,r*.31,bronze);
    }
  }
  function ram(g,a,b,r,m=charcoal,t=.51) {
    shaft(g,a,b,r*.64,nickel,12);
    band(g,a,b,0,t,r,m,14);
    if(!full) return;
    band(g,a,b,0,.071,r*1.18,iron,12);
    band(g,a,b,.079,.133,r*1.12,bronze,12);
    band(g,a,b,t-.135,t-.105,r*1.04,steel,12);
    band(g,a,b,t-.095,t-.016,r*1.125,ochre,12);
    band(g,a,b,t-.015,t+.022,r*1.08,black,12);
    band(g,a,b,.856,.945,r*.93,bronze,12);
    band(g,a,b,.944,1,r*1.12,iron,12);
  }

  function switchcat() {
    const p=root,F=walkerMachining();
    const {rotor,shell,fin,detailRail,actuator,vent,marks}=F;
    // Low-slung unmanned hunter. The armored drive train lies between the two
    // ammunition drums. The guns ride their own recoil slides above the collar.
    shell(p,charcoal,[[-2.057,1.72,.51,.26],[-1.868,1.822,.776,.476],[-1.195,1.816,.847,.583],
      [-.671,1.832,.728,.431],[-.282,1.806,.612,.376],[.35,1.712,.764,.544],
      [1.013,1.69,.858,.627],[1.474,1.588,.641,.429],[1.868,1.543,.417,.234]]);
    shell(p,iron,[[-1.993,1.594,.593,.229],[-1.393,1.369,.658,.214],[-.452,1.423,.487,.146],
      [.087,1.273,.615,.233],[1.009,1.169,.692,.202],[1.534,1.298,.526,.163]]);
    const saddle=shell(p,brushedIron,[[-2.157,2.132,.418,.144],[-1.937,2.297,.672,.219,0,.031],
      [-1.448,2.356,.72,.239],[-1.049,2.359,.685,.194],[-.553,2.216,.498,.173]]);
    const top=shell(p,tungsten,[[-.367,2.059,.483,.124],[.122,2.262,.692,.206],
      [.587,2.354,.728,.237],[1.119,2.214,.658,.194],[1.573,1.991,.474,.139,0,.062]]);
    for(let j=0;j<4;j++) {
      const z=-.846+j*.209;
      shell(p,j===1?red:iron,[[z-.166,2.162,.577,.131],[z+.012,2.222,.606,.157],[z+.121,2.143,.563,.083]]);
    }
    if(full){
      for(const rings of [top,saddle]) {
        const {ink,stud}=marks(p,rings);
        ink([[1.29,6.46],[1.343,8.195],[1.451,9.17],[1.451,11.83],[1.343,12.805],[1.29,14.54]],black,.009);
        ink([[2.756,6.46],[2.739,8.195],[2.61,9.17],[2.61,11.83],[2.739,12.805],[2.756,14.54]],black,.009);
        for(const i of [1.191,1.574,2.513,2.777])for(const k of [9.29,11.71])stud(i,k,.019);
      }
      grille(p,[0,2.576,.533],X,mul(Z,-1),.611,.459,9);
      grille(p,[0,2.599,-1.417],X,mul(Z,-1),.711,.528,8);
      const back=group(p,[0,1.809,-2.041],[0,pi,0]);
      grille(back,O,X,Y,.686,.382,6);
      for(const s of sides) {
        dial(back,[s*.452,.069,.058],Z,.157,.197,iron,22,.139);
        ring(back,[s*.452,.069,.157],Z,.112,.017,steel);
        dial(back,[s*.452,.069,.161],Z,.096,.019,cavity,20);
        glow(back,[s*.389,.345,.091],.191,.033,hotRed);
        cable(p,[[s*.493,2.511,-1.659],[s*.516,2.609,-1.754],[s*.514,2.676,-1.649],
          [s*.513,2.647,-1.146],[s*.499,2.509,-1.075]],.025,iron);
      }
    }
    for(const s of sides) {
      const n=mul(X,s);
      // Curved service conduits disappear into reinforced bulkhead fittings.
      if(full) {
        for(let j=0;j<3;j++){
          const q=.059*j;
          cable(p,[[s*(.726+q),1.884,-1.356],[s*(.754+q),1.59,-.98],[s*(.713+q),1.527-.064*j,-.583],
            [s*(.792+q),1.456-.067*j,-.121],[s*(.846+q),1.609,.285]],.043,j===1?bronze:black);
        }
        actuator(p,[s*.561,1.433,-.993],[s*.697,1.261,.432],.084);
        for(let j=0;j<5;j++) {
          const z=-.898+j*.192;
          flank(p,s,.744,1.932,z,[[-.127,.206],[.027,.256],[.193,-.132],[.171,-.249],[.031,-.172]],.133,
            j===1?red:iron,0);
          dial(p,[s*.821,1.953,z+.033],X,.057,.031,black,10);
          bolt(p,[s*.847,1.953,z+.033],n,.03,steel);
        }
      }
      const gun=rig(p,'recoil',[s*.824,2.444,.416]);
      const cradle=group(gun,[s*.836,2.474,.209],[.046,0,0]);
      shell(cradle,charcoal,[[-1.187,.011,.208,.223],[-.881,.084,.282,.316],
        [-.223,.139,.333,.324],[.513,.092,.318,.312],[1.022,.031,.232,.243]]);
      const shroud=shell(cradle,brushedIron,[[-1.214,.179,.184,.113],[-.78,.326,.327,.203],[-.027,.381,.343,.178],
        [.351,.327,.35,.151],[.797,.267,.253,.081]]);
      flank(cradle,s,.307,.086,-.14,[[-.861,.067],[-.617,.299],[-.161,.338],[.376,.303],[.543,.155],
        [.459,-.264],[-.263,-.289],[-.716,-.183]],.133,tungsten,.027);
      flank(cradle,s,.344,.065,.566,[[-.233,.21],[.026,.252],[.393,.133],[.428,-.121],[.289,-.203],[-.211,-.197]],.13,iron,.02);
      const muzzle=[0,.058,2.696];
      if(!full) {
        dial(cradle,[0,.058,2.446],Z,.172,.478,black,12);
        dial(cradle,[0,.058,2.689],Z,.154,.057,iron,12);
        dial(cradle,[0,.058,2.724],Z,.109,.014,cavity,12);
        dial(cradle,[0,.058,1.287],Z,.211,.691,iron,12);
        dial(cradle,[0,.058,1.699],Z,.207,.117,bronze,12);
        antenna(p,[s*.564,2.48,-1.76],s<0?.393:.717,.039);
      }
      shaft(cradle,[0,.058,.53],muzzle,.161,iron,28,.131,true);
      dial(cradle,[0,.058,2.466],Z,.117,.092,cavity,22);
      if(full) {
        for(const [z,r,d,m] of [[.915,.254,.255,black],[1.074,.248,.079,steel],[1.181,.219,.146,iron],
          [1.55,.177,.54,charcoal],[1.82,.187,.041,bronze],[1.892,.196,.092,black],
          [2.059,.159,.216,steel],[2.229,.189,.138,black],[2.378,.187,.144,iron],
          [2.491,.171,.061,red],[2.617,.18,.154,iron]])dial(cradle,[0,.058,z],Z,r,d,m,24);
        // A recessed bore in the muzzle brake, backed by black baffles.
        dial(cradle,[0,.058,2.701],Z,.151,.019,cavity,24);
        dial(cradle,[0,.058,2.713],Z,.092,.013,black,24);
        ring(cradle,[0,.058,2.712],Z,.145,.017,steel,32);
        ring(cradle,[0,.058,2.726],Z,.086,.009,iron,28);
        for(let j=0;j<10;j++) {
          const g=group(cradle,[0,.058,0],[0,0,j*pi/5]);
          bar(g,[0,.194,1.185],[0,.169,1.779],.041,.056,j%2?steel:iron,.16);
          block(g,[0,.184,2.378],[.039,.014,.11],black,0);
          block(g,[0,.178,2.617],[.037,.013,.117],cavity,0);
        }
        for(const j of sides)actuator(cradle,[j*.173,-.166,.09],[j*.139,-.155,1.29],.053);
        const {ink,stud}=marks(cradle,shroud);
        ink([[1.461,6.18],[1.419,8.21],[1.33,9.415],[1.33,11.585],[1.419,12.79],[1.461,14.82]],black,.007);
        ink([[3.048,6.217],[3.013,8.29],[2.914,9.26],[2.914,11.74],[3.013,12.71],[3.048,14.783]],black,.008);
        for(const i of [1.175,1.514,2.81,3.21])for(const k of [8.65,12.35])stud(i,k,.016);
        vent(cradle,s,[s*.391,.087,-.448],-.068,5,.418,.063);
        const lock=group(cradle,[s*.404,.074,.624],[0,s*pi/2,0]);
        dial(lock,O,Z,.138,.073,black,20);
        dial(lock,[0,0,.049],Z,.111,.038,steel,16);
        dial(lock,[0,0,.072],Z,.065,.024,iron,8);
        caution(lock,[.037,-.196,.017],X,Y,.277,.063,4);
        for(let j=0;j<6;j++)block(cradle,[0,.556-j*.003,-.066-j*.092],[.368,.051,.044],iron,.067);
        cable(cradle,[[s*.15,.428,-.669],[s*.205,.614,-.615],[s*.205,.622,-.472],
          [s*.206,.627,-.122],[s*.203,.515,-.069]],.023,steel);
        // Return belt under the sloped magazine cap.
        const belt=new T.CatmullRomCurve3([[s*.029,.081,-.754],[s*.236,.023,-.999],[s*.367,.029,-1.232],
          [s*.396,.043,-1.513],[s*.268,-.09,-1.752],[s*.108,-.21,-1.856]].map(vec));
        mesh(cradle,new T.TubeGeometry(belt,32,.123,9,false),rubber);
        for(let j=0;j<17;j++) {
          const t=(j+.5)/17,pos=belt.getPointAt(t).toArray();
          dial(cradle,pos,Y,.045,.299,j%3===1?bronze:steel,9);
          dial(cradle,at(pos,Y,.157),Y,.038,.036,iron,8);
        }
      }
      const drum=[s*.82,2.189,-1.332];
      rotor(p,drum,s,.461,.667,brushedIron,true);
      shell(p,iron,[[-2.074,2.158,.186,.232,s*.741],[-1.803,2.321,.352,.398,s*.771],
        [-1.296,2.524,.374,.215,s*.793],[-.927,2.451,.346,.191,s*.775],[-.658,2.31,.267,.112,s*.747]]);
      if(full) {
        antenna(p,[s*.564,2.48,-1.76],s<0?.393:.717,.039);
        for(let j=0;j<4;j++)shaft(p,[s*.447,2.704,-1.755+j*.096],[s*1.044,2.701,-1.751+j*.096],.019,iron,8);
        dial(p,[s*.818,2.517,-1.856],X,.141,.485,black,20);
        dial(p,[s*1.066,2.517,-1.856],X,.119,.027,iron,20);
        dial(p,[s*1.091,2.517,-1.856],X,.085,.036,steel,8);
        bolt(p,[s*1.119,2.517,-1.856],n,.034,black);
      }
    }
    // Recessed armored sensor head, with an independently hooded lower
    // rangefinder and a band of long-wave apertures around the flanks.
    const head=group(p,[0,1.666,1.419],[.079,-.084,0]);
    shell(head,black,[[-.373,.07,.493,.279],[-.069,.057,.621,.383],[.371,.035,.666,.426],
      [.787,.044,.617,.353],[1.067,.019,.492,.267],[1.192,.012,.378,.231]]);
    const brow=shell(head,tungsten,[[-.321,.207,.413,.163],[.098,.341,.592,.231],[.407,.351,.706,.223],
      [.941,.269,.646,.15],[1.297,.209,.442,.078,0,.017,-.042]]);
    shell(head,iron,[[.018,-.193,.441,.204],[.439,-.247,.623,.209],[.837,-.206,.651,.157],
      [1.163,-.164,.514,.118],[1.253,-.092,.367,.053]]);
    shell(head,cavity,[[.796,.029,.631,.166],[1.145,.031,.516,.137],[1.268,.041,.429,.09]]);
    shell(head,glass,[[1.091,.037,.539,.099],[1.209,.039,.48,.071],[1.282,.049,.398,.063]]);
    shell(head,hotRed,[[1.27,.049,.422,.054],[1.288,.053,.359,.043]]);
    for(const s of sides) {
      const n=mul(X,s);
      flank(head,s,.593,.071,.258,[[-.446,.263],[-.173,.4],[.183,.401],[.404,.222],[.337,-.201],[.038,-.411],[-.342,-.303]],.215,brushedIron,.023);
      const cheek=fin(head,brushedIron,[[s*.598,-.123,.451,.129,.095],[s*.685,-.086,.702,.136,.091],
        [s*.629,-.133,.985,.136,.103],[s*.457,-.119,1.253,.071,.055]],n);
      detailRail(head,cheek,8,iron,.013);
      fin(head,hotRed,[[s*.619,.047,.753,.027,.031],[s*.634,.046,.886,.048,.029],
        [s*.565,.047,1.062,.043,.037],[s*.409,.054,1.292,.032,.019]],n);
      if(full) {
        vent(head,s,[s*.722,.073,.241],.064,5,.358,.059);
        bolt(head,[s*.707,.176,.618],n,.025,nickel);
        cable(head,[[s*.552,-.239,.519],[s*.591,-.424,.371],[s*.551,-.531,.134],
          [s*.418,-.424,-.207],[s*.487,-.287,-.358]],.046,rubber);
        actuator(head,[s*.434,-.434,-.184],[s*.442,-.365,.697],.052);
      }
    }
    dial(head,[0,-.381,.814],X,.184,.73,iron,18);
    shell(head,charcoal,[[.498,-.334,.309,.103],[.884,-.405,.42,.204],[1.108,-.374,.367,.143]]);
    scope(head,[-.121,-.366,1.147],.149);
    scope(head,[.14,-.391,1.149],.097,false);
    if(full) {
      const {ink,stud}=marks(head,brow);
      ink([[1.321,6.271],[1.369,8.517],[1.229,9.155],[1.229,11.845],[1.369,12.483],[1.321,14.729]],black,.008);
      ink([[3.048,5.715],[3.148,8.216],[3.299,9.014],[3.299,11.986],[3.148,12.784],[3.048,15.285]],iron,.009);
      for(const t of [1.53,2.961])for(const k of [8.26,12.74])stud(t,k,.021);
      for(let j=0;j<3;j++)ink([[2.192+j*.146,12.12],[2.309+j*.146,12.789]],j===0?red:steel,.016,.014);
      bar(head,[-.166,.055,1.295],[.112,.055,1.295],.031,.025,hotCore,.011);
      for(const s of sides) {
        dial(head,[s*.398,-.37,.817],X,.113,.08,steel,12);
        dial(head,[s*.452,-.37,.817],X,.081,.041,cavity,12);
        bolt(head,[s*.477,-.37,.817],mul(X,s),.035,bronze);
        for(let j=0;j<3;j++)block(head,[s*(.199+j*.058),.054,1.297],[.014,.094,.01],black,0);
      }
      cable(head,[[.394,-.256,.77],[.409,-.433,.972],[.283,-.549,1.131],[.08,-.56,1.147]],.022,iron);
      grille(head,[0,.564,.337],X,mul(Z,-1),.406,.272,4);
    }
    for(const s of sides)for(const f of sides)hunterLeg(p,s,f,F);
  }
  function hunterLeg(p,s,f,F) {
    const {rotor,shell,fin,detailRail,actuator,vent,marks}=F;
    const fore=f===1,near=s<0,n=mul(X,s);
    const A=fore?[s*.831,1.854,.689]:[s*.853,1.751,-1.26];
    const B=fore?[s*1.408,1.284,near?.407:.284]:[s*1.329,1.201,near?-.766:-.647];
    const C=fore?[s*1.731,.508,near?1.624:1.093]:[s*1.659,.623,near?-1.984:-2.209];
    const D=fore?[s*1.706,.207,near?1.863:1.274]:[s*1.616,.217,near?-1.738:-1.946];
    const g=rig(p,s*f<0?'legL':'legR',A);
    const q=(a,b,t,dx=0,dy=0,dz=0)=>add(lerp(a,b,t),[s*dx,dy,dz]);
    rotor(g,A,s,.398,.832,brushedIron);
    rotor(g,B,s,.247,.445,iron);
    rotor(g,C,s,.171,.351,iron);
    rotor(g,D,s,.14,.405,steel);
    for(const [a,b,r] of [[A,B,.253],[B,C,.176],[C,D,.134]]) {
      shaft(g,a,b,r,iron,18,r*.894);
      if(full) {
        const rail=along(g,a,b),L=mag(sub(b,a));
        for(const j of sides) {
          actuator(rail,[j*r*.741,-r*.781,L*.117],[j*r*.741,-r*.831,L*.953],r*.322);
          shaft(rail,[j*r*.874,r*.479,L*.127],[j*r*.752,r*.387,L*.919],r*.279,steel,14,r*.224);
        }
        for(let i=0;i<3;i++)band(g,a,b,.284+i*.152,.322+i*.152,r*1.117,i===1?bronze:charcoal,20);
      }
    }
    const z=A[2],h=A[1];
    const pauldron=shell(g,fore?tungsten:brushedIron,[[z-.657,h+.138,.188,.121,s*1.031,.078],
      [z-.451,h+.163,.346,.329,s*1.087,.08],[z-.094,h+.183,.394,.372,s*1.122,.037],
      [z+.337,h+.142,.387,.336,s*1.089,-.133],[z+.611,h+.059,.279,.206,s*1.037,-.126]]);
    flank(g,s,1.393,h+.007,z,[[-.586,.022],[-.357,.397],[-.099,.487],[.217,.423],
      [.442,.217],[.366,-.171],[.121,-.374],[-.211,-.426],[-.481,-.217]],.234,fore?brushedIron:iron,.028);
    flank(g,s,1.528,h+.081,z,[[-.443,.141],[-.277,.336],[.173,.277],[.338,.073],[.283,-.199],
      [.124,-.262],[-.341,-.174]],.079,fore?tungsten:brushedIron,.021);
    if(full){
      const {ink,stud}=marks(g,pauldron);
      ink([[1.64,5.7],[1.538,8.79],[1.466,9.62],[1.466,11.38],[1.538,12.21],[1.64,15.3]],black,.009);
      for(const k of [8.75,12.25])stud(2.728,k,.021);
      if(fore)vent(g,s,[s*1.583,h+.136,z-.066],-.107,5,.371,.048);
      else {
        const seat=[s*1.586,h+.14,z-.06];
        dial(g,seat,n,.14,.041,black,16);
        ring(g,at(seat,n,.027),n,.117,.013,steel);
        dial(g,at(seat,n,.042),n,.077,.049,iron,8);
        bolt(g,at(seat,n,.068),n,.034,bronze);
        for(let i=0;i<3;i++) {
          const j=-.073+i*.071;
          bar(g,[s*1.584,h+.14+j,z-.303],[s*1.584,h+.125+j,z-.224],.027,.021,steel,.06);
          bar(g,[s*1.584,h+.14+j,z+.088],[s*1.584,h+.125+j,z+.211],.027,.021,steel,.06);
        }
      }
      const tag=group(g,[s*1.58,h-.035,z-.029],[0,s*pi/2,0]);
      if(fore)caution(tag,O,X,Y,.397,.061,5);
      else {
        block(tag,O,[.359,.071,.021],red,.044);
        for(let i=0;i<3;i++)block(tag,[-.07+i*.079,0,.013],[.036,.071,.012],iron,0);
      }
      for(let j=0;j<3;j++) {
        const r=.073*j;
        cable(g,[[s*(1.107+r),h+.36,z-f*.267],[s*(1.193+r),h+.353,z-f*.517],
          [s*(1.31+r),h+.181,z-f*.649],[s*(1.391+r),h-.159,z-f*.635],
          [s*(1.401+r),B[1]+.096,B[2]-f*.296],[s*(1.318+r),B[1],B[2]-f*.191]],.037,j===1?iron:black);
      }
      actuator(g,q(A,B,.17,.011,.125,.427*f),q(A,B,.97,-.008,.029,.291*f),.087);
      actuator(g,q(A,B,.13,.104,-.217,-.147*f),q(A,B,.87,.044,-.21,-.102*f),.079);
    }
    if(!full) {
      shaft(g,q(B,C,.054,.201,-.084),q(B,C,.946,.168,-.106),.067,steel,8);
      shaft(g,q(B,C,.093,-.129,-.136),q(B,C,.926,-.093,-.128),.067,iron,8);
      bar(g,q(A,B,.183,.126,0,-f*.24),q(A,B,.875,.128,0,-f*.24),.125,.123,rubber);
    }
    const crest=fin(g,fore?brushedIron:tungsten,[[...q(B,C,.091,-.062,.122),.132,.123],
      [...q(B,C,.258,.034,.129),.263,.214,s*.127,-f*.078],
      [...q(B,C,.481,.032,.121),.272,.233,-s*.048,-f*.033],
      [...q(B,C,.751,.029,.093),.184,.186,-s*.016,-f*.054],
      [...q(B,C,.882,.021,.071),.115,.139]],n);
    detailRail(g,crest,3,steel,.013);
    fin(g,iron,[[...q(B,C,.112,.016,-.094),.13,.078],[...q(B,C,.403,.104,-.151),.097,.091],
      [...q(B,C,.81,.089,-.074),.055,.071]],n);
    fin(g,brushedIron,[[...q(C,D,-.086,-.036,.067,f*.129),.094,.132],
      [...q(C,D,.223,-.013,.058,f*.126),.133,.179],
      [...q(C,D,.749,.008,.079,f*.127),.103,.146]],n);
    if(full) {
      const exposed=at(C,X,-s*.17);
      dial(g,exposed,X,.139,.061,iron,20);
      dial(g,at(exposed,X,-s*.035),X,.1,.03,black,16);
      dial(g,at(exposed,X,-s*.063),X,.062,.042,bronze,10);
      const pivot=at(B,X,-s*.221);
      dial(g,pivot,X,.209,.072,iron,20);
      dial(g,at(pivot,X,-s*.048),X,.177,.032,cavity,20);
      ring(g,at(pivot,X,-s*.065),X,.14,.014,steel);
      bolt(g,at(pivot,X,-s*.072),X,.057,bronze);
      const rail=along(g,B,C),L=mag(sub(B,C));
      for(const j of sides) {
        const u=[j*.196,-.132,L*.912];
        shaft(rail,[0,-.065,L*.952],u,.068,iron,12,.078);
        dial(rail,u,X,.069,.092,iron,16);
        bolt(rail,at(u,X,j*.054),mul(X,j),.029,steel);
      }
      const cap=fin(g,iron,[[...q(B,C,.241,.134,-.15),.061,.074],[...q(B,C,.489,.153,-.169),.108,.118],
        [...q(B,C,.763,.148,-.138),.064,.078]],n);
      detailRail(g,cap,3,bronze,.009);
    }
    const shoe=group(g,[D[0],0,D[2]],[0,s*(fore?.167:pi-.267),0]);
    shell(shoe,black,[[-.329,.107,.185,.079],[-.183,.128,.304,.121],[.107,.126,.338,.114],[.384,.07,.236,.064]]);
    shell(shoe,brushedIron,[[-.209,.185,.179,.061],[.039,.264,.261,.128],[.268,.184,.263,.082]]);
    for(let j=-1;j<=1;j++) {
      const toe=group(shoe,[j*.207,0,.119],[0,j*.227,0]);
      const tip=j===0?.616:.504;
      shell(toe,iron,[[-.059,.14,.078,.083],[.088,.183,.097,.127],[.268,.127,.105,.098],[tip*.741,.065,.079,.05]]);
      fin(toe,steel,[[0,.091,.247,.048,.081],[0,.086,tip*.74,.079,.101],[0,.026,tip,.026,.055]],X);
      if(full) {
        dial(toe,[0,.174,.099],X,.077,.219,black,16);
        dial(toe,[0,.174,.099],X,.047,.23,bronze,12);
        shell(toe,rubber,[[.008,.04,.101,.028],[.173,.038,.112,.039],[tip*.759,.021,.077,.017]]);
        actuator(toe,[0,.264,-.023],[0,.233,.245],.028);
        for(const k of sides)bar(toe,[k*.07,.263,.082],[k*.076,.138,.379],.024,.046,iron,.113);
      }
    }
    if(full) {
      const {ink,stud}=marks(g,crest);
      for(const i of [1.151,2.871]) {
        ink([[i,-1.821],[i+.138,-.753],[i+.104,.446],[i+.237,1.582]],black,.008);
        stud(i,-.47,.019);stud(i,.67,.017);
      }
      for(let j=0;j<4;j++)ink([[1.55+j*.268,-.31],[1.678+j*.268,.556]],j===0?red:black,.022,.011);
      const pipes=along(g,B,C),L=mag(sub(B,C));
      actuator(pipes,[s*.207,-.091,L*.144],[s*.196,-.102,L*.887],.071);
      actuator(pipes,[-s*.197,-.138,L*.119],[-s*.184,-.149,L*.94],.071);
      cable(pipes,[[s*.129,.021,.029],[s*.233,-.19,L*.218],[s*.228,-.241,L*.623],[s*.147,-.117,L*.941]],.033,black);
      cable(pipes,[[-s*.129,.033,.039],[-s*.182,.236,L*.33],[-s*.179,.198,L*.66],[-s*.137,.028,L*.951]],.027,rubber);
      actuator(g,q(C,D,.062,.156,.021,.077),q(C,D,.864,.129,.048,.107),.059);
      cable(g,[at(C,X,s*.117),add(C,[s*.137,-.017,-f*.163]),add(D,[s*.057,.029,-f*.193]),
        add(D,[s*.139,.01,-f*.074])],.027,iron);
      for(const i of sides)bolt(shoe,[i*.211,.22,.159],Y,.032,steel);
    }
  }

  // Compound cases for the recon chassis and the field manipulator. Radius
  // changes stay in the rail frame so the rolled ridge follows its mounting.
  function walkerMachining() {
    const profile=full?
      [[-.68,-.83],[-.52,-.98],[.52,-.98],[.68,-.83],[.963,-.32],[1,-.155],
        [.987,.247],[.928,.398],[.635,.784],[.505,.861],[.153,.994],[-.153,.994],
        [-.505,.861],[-.635,.784],[-.928,.398],[-.987,.247],[-1,-.155],[-.963,-.32]]:
      [[-.62,-.9],[.62,-.9],[.99,.066],[.53,.839],[-.53,.839],[-.99,.066]];
    function jacket(g,rings,mat) {
      const v=[],n=rings[0].length;
      for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
        const k=(j+1)%n,a=rings[i-1][j],b=rings[i-1][k],c=rings[i][k],d=rings[i][j];
        v.push(...a,...b,...c,...a,...c,...d);
      }
      for(const [i,sign] of [[0,-1],[rings.length-1,1]]){
        const rim=rings[i],center=mul(rim.reduce(add,O),1/n);
        for(let j=0;j<n;j++)v.push(...center,...rim[j],...rim[(j+sign+n)%n]);
      }
      triangles(g,v,mat);
    }
    const collar=(rings,near,end)=>{
      const r=rings[near],q=rings[end],center=mul(r.reduce(add,O),1/r.length);
      return r.map((v,i)=>lerp(lerp(v,center,.10),q[i],-.034));
    };
    const rolled=(g,rings,m)=>{
      if(full){
        const n=rings.length;
        const inset=collar(rings,0,1),out=collar(rings,n-1,n-2);
        jacket(g,[inset,...rings,out],m);
      }else jacket(g,rings,m);
    };
    // Sections carry longitudinal position, height, half-width, half-height,
    // lateral displacement and two longitudinal rake offsets.
    function shell(g,m,sections){
      const rings=sections.map(([z,y,w,h,x=0,rake=0,slope=0])=>profile.map(([u,v])=>
        [x+w*u,y+h*v,z+rake*v+slope*Math.abs(u)]));
      rolled(g,rings,m);
      return rings;
    }
    // Folded armor in world coordinates. One broad pressure face and an
    // asymmetric knife edge separate these pieces from round load bearings.
    function fin(g,m,rows,normal=X) {
      const pos=rows.map(q=>q.slice(0,3));
      const section=full?[[.18,1],[-.72,.55],[-.953,.33],[-1,.04],[-.838,-.41],[-.23,-.82],
        [.282,-.87],[.886,-.47],[1,-.06],[.972,.14],[.442,.83]]:[[0,1],[-1,.14],[-.23,-.81],[1,.1]];
      const rings=rows.map(([x,y,z,w,d,spin=0,shear=0],i)=>{
        const forward=unit(sub(pos[Math.min(i+1,pos.length-1)],pos[Math.max(i-1,0)]));
        const base=unit(cross(normal,forward)),up=unit(cross(forward,base));
        const side=add(mul(base,Math.cos(spin)),mul(up,Math.sin(spin)));
        const alt=add(mul(up,Math.cos(spin)),mul(base,-Math.sin(spin)));
        return section.map(([u,v])=>at([x,y,z],side,w*u,alt,d*v,forward,shear*u));
      });
      jacket(g,rings,m);
      return rings;
    }
    function detailRail(g,rings,edge,m,r=.009) {
      if(!full)return;
      for(let i=1;i<rings.length;i++)shaft(g,rings[i-1][edge],rings[i][edge],r,m,6,r,true);
    }
    // The outer bearing seat has a separate shaft, clutch plate, seal and
    // slotted rotor. Only its outward face needs the annular fasteners.
    function rotor(g,o,s,r,width,m=iron,turbo=false) {
      const d=mul(X,s),seat=at(o,d,width*.5);
      dial(g,o,X,r,width,charcoal,32);
      if(!full){dial(g,at(seat,d,r*.05),X,r*.59,r*.12,steel,12);return;}
      const put=(t,rad,depth,mat,n=28)=>dial(g,at(seat,d,r*t),d,r*rad,r*depth,mat,n);
      put(.044,.946,.133,m);put(.117,.827,.034,steel);put(.149,.766,.072,cavity);
      ring(g,at(seat,d,.192*r),d,.703*r,.026*r,turbo?bronze:iron,32);
      if(turbo) {
        const mount=group(g,at(seat,d,r*.182),[0,s*pi/2,0]);
        for(let i=0;i<15;i++){
          const a=i*2*pi/15,leaf=group(mount,O,[0,0,a]);
          const pts=[[-.045,.253],[-.166,.56],[-.111,.677],[.045,.602],[.081,.26]];
          plate(leaf,O,X,Y,pts.map(q=>mul(q,r)),r*.073,i%3?iron:steel);
        }
      }
      put(.208,.485,.118,iron,18);put(.279,.404,.058,black,16);
      put(.318,.248,.076,turbo?steel:bronze,12);put(.367,.151,.051,turbo?bronze:nickel,8);
      if(!turbo)rivetCircle(g,at(seat,d,r*.214),Y,mul(Z,s),r*.592,6,r*.057,nickel);
      for(const a of [-1,1]) {
        const node=group(g,at(seat,d,r*.17),[a*.67,0,0]);
        dial(node,[0,r*.826,0],X,r*.056,r*.127,bronze,6);
      }
    }
    function actuator(g,a,b,r) {
      shaft(g,a,b,r*.71,nickel,14);
      if(!full)return;
      for(const [u,v,w,m] of [[.014,.144,1.29,iron],[.148,.535,1.11,charcoal],[.532,.617,1.22,iron],
        [.618,.666,1.07,bronze],[.686,.711,.91,cavity],[.878,.919,.96,gold],[.921,.983,1.18,iron]])
        band(g,a,b,u,v,r*w,m,16);
    }
    function vent(g,s,o,dir,count,w,pitch,m=iron){
      if(!full)return;
      const p=group(g,o,[dir,0,0]);
      const h=count*pitch;
      flank(p,s,0,0,0,[[-w*.56,-h*.47],[-w*.31,h*.57],[w*.54,h*.5],[w*.36,-h*.53]],.027,cavity,0);
      for(let i=0;i<count;i++){
        const v=i/(count-1)-.5,z=v*w*.193,y=v*h*.77;
        bar(p,[s*.02,y,z-w*.41],[s*.02,y,z+w*.398],.03,pitch*.29,i===count-1?steel:m,.07);
      }
    }
    // Evaluate the same diagonal split used by jacket, then lift the engraving
    // along the surface normal. The line follows taper and twists across ridges.
    function marks(g,rings) {
      const n=rings[0].length;
      function sample(t,k,d=.004) {
        const row=Math.max(0,Math.min(rings.length-2,Math.floor(t))),u=t-row;
        const j=(Math.floor(k)%n+n)%n,l=(j+1)%n,v=k-Math.floor(k);
        const a=rings[row][j],b=rings[row][l],c=rings[row+1][l],e=rings[row+1][j];
        const x=v>=u?sub(b,a):sub(c,e),y=v>=u?sub(c,b):sub(e,a);
        const normal=unit(cross(x,y));
        return [at(a,x,v,y,u,normal,d),normal];
      }
      function ink(path,m,r=.005,offset=.004) {
        if(!full)return;
        for(let i=1;i<path.length;i++){
          const a=path[i-1],b=path[i],seg=Math.ceil(mag(sub(a,b))*4);
          for(let j=0;j<seg;j++){
            const pa=sample(...lerp(a,b,j/seg),offset)[0];
            const pb=sample(...lerp(a,b,(j+1)/seg),offset)[0];
            if(mag(sub(pa,pb))>.0001) shaft(g,pa,pb,r,m,5,r,true);
          }
        }
      }
      function stud(t,k,r=.011) {
        if(full) {const [v,norm]=sample(t,k,.003);bolt(g,v,norm,r,steel);}
      }
      return {sample,ink,stud};
    }
    return {rotor,shell,fin,detailRail,actuator,vent,marks};
  }

  function flywheel(g,o,s,r) {
    // Split ceramic containment ring around a bladed field-compressor.
    const v=group(g,o,[0,s*pi/2,0]); v.name='Compressor'; v.scale.setScalar(r);
    dial(v,[0,0,-.19],Z,1.04,.42,iron,48,.977);
    dial(v,[0,0,.037],Z,.948,.133,cavity,48);
    if(!full) {
      dial(v,[0,0,.121],Z,.667,.053,hotRed);
      dial(v,[0,0,.206],Z,.506,.187,charcoal,12,.31);
      return;
    }
    for(const [z,R,t,m] of [[-.243,1.04,.042,steel],[-.108,1.014,.015,gold],[.001,.977,.038,black],
        [.124,.892,.061,nickel],[.15,.819,.017,bronze],[.127,.69,.016,hotRed],[.259,.421,.036,steel],
        [.267,.345,.019,hotCore],[.288,.22,.012,bronze]]) ring(v,[0,0,z],Z,R,t,m,52);
    for(let j=0;j<21;j++) {
      const blade=group(v,O,[0,0,j*2*pi/21]);
      const vertices=[], indices=[];
      for(let i=0;i<=7;i++) {
        const t=i/7,R=.367+t*.428,a=t*(.33-.154*t);
        for(const q of sides) {
          const u=a+q*(.095+.046*t);
          vertices.push(R*Math.sin(u),R*Math.cos(u),.194+.061*(1-t)**2+q*.046);
        }
        const n=2*i;
        if(i) indices.push(n-2,n-1,n,n,n-1,n+1);
      }
      const surface=new T.BufferGeometry();
      surface.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
      surface.setIndex(indices);surface.computeVertexNormals();mesh(blade,surface,steel);
      if(j%3===1) {
        plate(blade,[0,0,.118],X,Y,[[-.19,.892],[.162,.886],[.201,.979],[.11,1.075],[-.119,1.075],[-.21,1.006]],.129,tungsten);
        bolt(blade,[0,.979,.188],Z,.038,iron);
      }
    }
    dial(v,[0,0,.193],Z,.464,.226,charcoal,40,.372);
    dial(v,[0,0,.27],Z,.309,.08,iron,28,.228);
    dial(v,[0,0,.344],Z,.195,.106,bronze,12,.147);
    dial(v,[0,0,.396],Z,.108,.04,cavity,12);
    dial(v,[0,0,.419],Z,.052,.016,hotRed,12);
  }
  // Cross-sections run tail to nose. The bevel bands keep a crisp chine,
  // while the curve through each station rolls highlights along the armor.
  // Each station is [z, center height, half width, half depth, offset, rake].
  function carapace(g,rows,m) {
    const right=[[[.734,-.91],[.962,-.613],[1,-.516]],
      [[1,-.516],[1,.446],[.974,.508]],
      [[.974,.508],[.616,.936],[.552,.984]]];
    const profile=full?[
      [[-.734,-.91],[.734,-.91]], ...right,
      [[.552,.984],[-.552,.984]],
      ...right.slice().reverse().map(row=>row.slice().reverse().map(([x,y])=>[-x,y])),
    ]:[[[-.73,-.91],[.73,-.91],[1,-.52],[1,.45],[.56,.98],[-.56,.98],[-1,.45],[-1,-.52],[-.73,-.91]]];
    const pts=[], idx=[], rings=[];
    const steps=full?2:1;
    // Limit each tangent at a local extremum. Even very thin tapered fins
    // must stay positive in section and advance monotonically along Z.
    const tangent=(a,b)=>a*b>0?2*a*b/(a+b):0;
    for(let j=1;j<rows.length;j++) {
      const b=rows[j-1],c=rows[j],a=rows[j-2]??b,d=rows[j+1]??c;
      for(let i=0;i<steps;i++) {
        const t=i/steps, line=[];
        for(let k=0;k<6;k++) {
          const u=b[k]??0, v=c[k]??0, diff=v-u;
          const l=tangent(u-(a[k]??0),diff), r=tangent(diff,(d[k]??0)-v);
          line.push(u+diff*t*t*(3-2*t)+t*(1-t)*(l*(1-t)-r*t));
        }
        rings.push(line);
      }
    }
    rings.push(rows.at(-1));
    function point([z,h,w,d,x=0,rake=0],[u,v]) {
      return [x+w*u,h+d*v,z+v*rake];
    }
    for(const band of profile) {
      const n=band.length;
      for(let i=0;i<rings.length;i++) for(let j=0;j<n;j++) {
        const q=pts.length/3;
        pts.push(...point(rings[i],band[j]));
        if(i&&j)idx.push(q-n-1,q-n,q,q-n-1,q,q-1);
      }
    }
    for(const side of sides) {
      const row=side<0?rings[0]:rings.at(-1);
      const rim=profile.flatMap(b=>b.slice(0,-1));
      const q=pts.length/3;
      for(const pair of rim)pts.push(...point(row,pair));
      for(let i=2;i<rim.length;i++)
        if(side>0)idx.push(q,q+i-1,q+i); else idx.push(q,q+i,q+i-1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setIndex(idx);geo.computeVertexNormals();
    return mesh(g,geo,m);
  }
  function barrel(g,a,b,r) {
    // A three-bore rotary cannon. The muzzle collar is open all the way
    // to the stepped internal barrels and each window between the bores.
    const p=along(g,a,b),L=mag(sub(b,a)); p.name='Tri-bore';
    const l=L/r;p.scale.setScalar(r);
    dial(p,[0,0,.95],Z,1.22,2.08,charcoal,44,1.02);
    dial(p,[0,0,1.97],Z,1.02,.35,steel,40,.892);
    dial(p,[0,0,2.12],Z,.87,.083,cavity,40);
    for(let j=0;j<3;j++) {
      const bore=group(p,O,[0,0,j*2*pi/3]);
      const q=group(bore,[0,.475,l]);
      shaft(q,[0,0,2.06-l],O,.329,iron,28,.336);
      dial(q,[0,0,.015],Z,.259,.048,cavity,28);
      if(full) {
        for(const [z,R,h,m] of [[2.27,.399,.23,bronze],[2.48,.37,.108,black],[l-.575,.359,.266,black],[l-.281,.392,.246,steel],[l-.107,.379,.094,iron]])
          dial(bore,[0,.475,z],Z,R,h,m,28);
        ring(q,[0,0,.027],Z,.3,.038,nickel,32);
        ring(q,[0,0,.044],Z,.207,.015,hotRed,28);
        for(let i=0;i<5;i++)dial(q,[0,0,-.73-i*.091],Z,.359,.028,steel,26);
      }
    }
    if(!full)return;
    for(const [z,R,t,m] of [[.63,1.179,.092,bronze],[1.17,1.128,.079,iron],[1.81,1.052,.068,nickel],
      [2.084,.956,.051,black],[2.482,.877,.059,steel],[l-.78,.864,.07,steel],[l-.62,.855,.029,gold],[l-.44,.861,.062,iron]])ring(p,[0,0,z],Z,R,t,m,44);
    for(let j=0;j<12;j++) {
      const f=group(p,O,[0,0,j*pi/6]);
      bar(f,[0,1.153,.62],[0,1.07,1.71],.178,.14,j%3?steel:iron);
      if(j%2) {
        bar(f,[0,.858,l-.842],[0,.863,l-.396],.223,.174,iron);
        bolt(f,[0,.964,l-.657],Y,.064,bronze);
      }
    }
  }
  // Flashed iron around the hatch. The thinner cap reveals the gasket
  // and the polished edge below the oxidized layer of the panel.
  function serviceDoor(g,o,u,v,w,h,m=tungsten,stud=.014) {
    if(!full) return;
    const p=frame(g,o,u,v);
    const shape=[[-.5,-.32],[-.43,-.5],[.34,-.5],[.5,-.24],[.5,.37],[.39,.5],[-.35,.5],[-.5,.26]];
    const path=k=>shape.map(([x,y])=>[x*w*k,y*h*k]);
    plate(p,[0,0,.008],X,Y,path(1),.025,black);
    plate(p,[0,0,.029],X,Y,path(.892),.032,m);
    for(const q of sides)for(const f of sides)
      bolt(p,[q*w*.307,f*h*.301,.047],Z,stud,charcoal);
    return p;
  }
  function siegeFoot(p,o,gun) {
    const sole=group(p,o);
    const w=gun?.416:.478;
    const len=gun?.79:.619;
    carapace(sole,[[-.522,.079,w*.63,.084],[-.257,.103,w,.11],[.32,.103,w,.11],[len,.07,w*.77,.072]],tread);
    carapace(sole,[[-.499,.191,w*.515,.093],[-.148,.248,w*.886,.169],
      [.181,.257,w*.941,.205],[len,.142,w*.718,.092,0,-.079]],brushedIron);
    hinge(sole,[0,.344,-.021],.167,w*2.134,X,steel);
    if(gun) {
      // Serrated spades lock the rail gun's outriggers into the ground.
      const spade=group(sole,[0,.144,len+.067],[-.259,0,0]);
      plate(spade,O,X,Y,[[-.571,-.121],[-.532,.083],[-.371,.164],[.394,.164],[.54,.071],[.573,-.121]],.145,iron,.026);
      if(full) {
        bar(spade,[-.453,.131,.011],[.453,.131,.011],.069,.159,brushedIron);
        for(let j=-2;j<=2;j++) {
          const x=j*.201;
          bar(spade,[x,-.117,.053],[x,.054,.053],.088,.106,steel);
          bolt(spade,[x,-.026,.114],Z,.022,iron);
        }
      }
    }
    for(const q of sides) {
      const toe=group(sole,[q*w*.552,0,.106],[0,q*.129,0]);
      carapace(toe,[[-.084,.266,.144,.051],[.157,.28,.198,.124],[len-.128,.171,.164,.092],
        [len,.102,.143,.058,0,-.036]],gun?charcoal:brushedIron);
      if(!full)continue;
      if(gun) {
        ram(toe,[0,.387,.094],[0,.213,len-.027],.074,steel);
      } else {
        const tread=group(toe,[0,.339,.356],[.415,0,0]);
        bar(tread,[0,.013,-.169],[0,-.016,.198],.12,.093,charcoal);
        for(const z of [-.121,.014,.121])bolt(tread,[0,.053,z],Y,.028,nickel);
        plate(toe,[0,.107,len-.018],X,Y,rect(.292,.172,.161),.133,iron,.016);
      }
      for(let j=0;j<6;j++) {
        const z=(j-2.5)*.152;
        block(sole,[q*w,.073,z],[.056,.116,.091],iron,.093);
      }
      ram(sole,[q*.168,.121,-.51],[q*.324,.339,-.09],.05,iron);
    }
    if(!full)return;
    const jack=group(sole,[0,0,-.517],[0,pi,0]);
    carapace(jack,[[-.17,.188,.247,.086],[.121,.167,.214,.147],[.249,.096,.175,.084]],charcoal);
    grille(jack,[0,.124,.25],X,Y,.263,.097,3);
    shaft(sole,[-.433,.22,-.339],[.433,.22,-.339],.049,steel);
  }
  function ballastLeg(s,f) {
    const front=f>0;
    const hip=front?[s*.937,1.43,.884]:[s*1.03,1.244,-.928];
    const arm=rig(root,s*f<0?'legL':'legR',hip);
    arm.name=front?'Foreleg':'Hind strut';
    const p=group(arm,hip,[0,s*(front?.961:2.238),0]);
    if(!front)p.scale.set(.937,hip[1]/1.43,.889);
    const knee=[0,.033,1.08];
    hinge(p,O,.289,.816,X,steel);
    hinge(p,knee,.286,1.113,X,tungsten);
    carapace(p,[[0,0,.321,.227],[.642,.132,.319,.253],[1.097,.029,.412,.23]],iron);
    carapace(p,[[1.015,-.039,.319,.164],[1.431,-.418,.161,.193],[1.86,-1.043,.129,.11]],black);
    for(const q of sides) {
      ram(p,[q*.301,.042,1.136],[q*.289,-1.089,1.92],.129,steel,.472);
      if(full) {
        ram(p,[q*.323,-.184,.11],[q*.316,-.139,1.02],.097,black,.535);
        ram(p,[q*.17,-.164,1.364],[q*.17,-1.032,1.964],.078,iron,.481);
        cable(p,[[q*.361,.11,.145],[q*.484,-.115,.324],[q*.461,-.178,.783],[q*.334,.052,1.091]],.057,rubber);
        cable(p,[[q*.391,-.08,1.21],[q*.413,-.264,1.462],[q*.373,-.842,1.813],[q*.26,-.998,1.936]],.031,black);
      }
    }
    // Stand the shield off its carrier to clear the shock absorbers.
    carapace(p,[[-.179,.263,.272,.185],[.236,.389,.49,.287],[.793,.413,.536,.322],[1.248,.23,.492,.236]],charcoal);
    carapace(p,[[-.171,.458,.208,.122],[.122,.614,.437,.212],[.673,.659,.57,.267],
      [1.046,.613,.55,.261],[1.496,.452,.428,.136,0,.101]],brushedIron);
    const guard=group(p,[0,.121,1.476],[.327,0,0]);
    carapace(guard,[[-.31,.036,.463,.251],[-.082,-.044,.529,.39],[.131,-.127,.459,.407],
      [.25,-.169,.391,.329,0,.047]],brushedIron);
    plate(guard,[0,-.032,.269],X,Y,[[-.402,.127],[-.285,.27],[.286,.27],[.398,.153],[.357,-.236],[.207,-.394],[-.22,-.394],[-.359,-.284]],.116,front?tungsten:brushedIron,.022);
    if(!full) {
      block(p,[0,.932,.704],[.415,.068,.498],charcoal);
      block(guard,[0,.062,.332],[.525,.19,.036],black);
    } else {
      grille(guard,[0,.062,.332],X,Y,.526,.19,4);
      bar(guard,[-.241,-.097,.341],[.241,-.097,.341],.038,.052,black,0);
      caution(guard,[0,-.203,.335],X,Y,.344,.098,3);
      for(const q of sides) {
        const lid=group(p,[q*.501,.389,.568],[.042,q*pi/2,-q*.085]);
        plate(lid,O,X,Y,[[-.452,-.114],[-.481,.124],[-.117,.32],[.422,.249],[.438,.016],[.311,-.127]],.139,front?red:brushedIron,.019);
        grille(lid,[0,.076,.074],X,Y,.456,.153,4);
        bar(p,[q*.288,.887,.433],[q*.288,.893,.931],.068,.085,iron);
        bolt(p,[q*.273,.941,.549],Y,.02,nickel);
        bolt(p,[q*.273,.934,.834],Y,.02,nickel);
        carapace(p,[[1.159,-.112,.051,.041,q*.413],[1.406,-.226,.114,.237,q*.391],
          [1.721,-.679,.086,.161,q*.334],[1.823,-.905,.068,.073,q*.345]],iron);
      }
      const access=serviceDoor(p,[0,.931,.704],X,mul(Z,-1),.46,.541,brushedIron);
      grille(access,[0,0,.048],X,Y,.239,.237,5);
    }
    siegeFoot(p,[0,-1.43,1.88],false);
  }
  function missilePod(g,s) {
    const p=group(g,[s*.96,2.879,-.501],[-.139,-.022*s,-.08*s]);p.name='Hex launcher';
    // A jettisonable six-cell magazine pivots above the compressor.
    hinge(p,[0,-.332,-.259],.276,.861,X,steel);
    carapace(p,[[-1.397,-.037,.333,.306],[-1.214,.043,.478,.428],
      [.454,.042,.523,.413],[.864,.011,.462,.339]],brushedIron);
    carapace(p,[[-.871,.195,.391,.18],[-.482,.391,.47,.148],[.589,.423,.468,.139],
      [.917,.351,.43,.046,0,-.043]],iron);
    plate(p,[0,.007,.867],X,Y,rect(.894,.649,.153),.078,black);
    for(let j=-1;j<=1;j++)for(const q of sides) {
      const cell=group(p,[j*.271,q*.144,.915]);
      dial(cell,O,Z,.128,.073,iron,24);
      dial(cell,[0,0,.045],Z,.102,.062,cavity,20);
      if(!full)continue;
      ring(cell,[0,0,.066],Z,.116,.009,steel,20);
      if(j!==s||q>0){
        dial(cell,[0,0,.069],Z,.076,.038,bronze,18);
        dial(cell,[0,0,.107],Z,.076,.096,red,22,.035);
        dial(cell,[0,0,.159],Z,.029,.018,steel,14);
      }
    }
    if(!full) {
      block(p,[0,.559,.051],[.615,.059,.73],charcoal);
      return;
    }
    const inner=group(p,[-s*.502,.049,-.139],[0,-s*pi/2,0]);
    const cap=serviceDoor(inner,O,X,Y,1.202,.568,iron,.019);
    grille(cap,[0,.002,.047],X,Y,.738,.291,5);
    const vent=group(p,[s*.516,.028,-.124],[0,s*pi/2,0]);
    serviceDoor(vent,O,X,Y,1.222,.604,brushedIron,.021);
    grille(vent,[-.194,0,.048],X,Y,.544,.206,5);
    bar(vent,[.164,-.243,.04],[.308,.261,.04],.07,.061,red);
    bar(vent,[.268,-.243,.04],[.414,.246,.04],.031,.046,steel);
    for(const z of [-.931,.517]) {
      bar(p,[s*.522,-.182,z],[s*.521,.353,z],.083,.107,iron);
      bolt(p,[s*.579,.233,z],mul(X,s),.027,steel);
    }
    const top=serviceDoor(p,[0,.548,.051],X,mul(Z,-1),.651,.779,brushedIron,.019);
    for(let j=0;j<6;j++)bar(top,[-.193,-.204+j*.082,.059],[.193,-.204+j*.082,.059],.036,.046,iron,0);
    grille(p,[0,-.011,-1.405],mul(X,-1),Y,.541,.295,7);
    for(const q of sides) {
      ram(p,[q*.355,-.631,.203],[q*.33,-.174,.614],.053,bronze);
      cable(p,[[q*.172,-.237,-1.29],[-s*.318+q*.064,-.427,-1.455],[-s*.472+q*.064,-.546,-1.211],[-s*.44+q*.064,-.68,-.73]],.043,rubber);
    }
  }
  function ballast() {
    const p=root;
    for(const s of sides)for(const f of sides)ballastLeg(s,f);
    carapace(p,[[-2.069,1.69,.668,.391],[-1.471,1.64,.996,.619],[-.293,1.633,1.179,.639],
      [.883,1.604,.969,.644],[1.482,1.663,.763,.517],[1.763,1.639,.418,.267]],charcoal);
    carapace(p,[[-1.91,1.967,.539,.267],[-1.229,2.141,1.114,.362],[-.211,2.194,1.008,.341],
      [.641,2.107,.948,.39],[1.219,2.023,.683,.338],[1.648,1.882,.409,.183]],iron);
    carapace(p,[[-1.873,2.288,.288,.14],[-1.269,2.396,.513,.292],[-.513,2.486,.533,.371],
      [.267,2.382,.567,.397],[1.101,2.203,.658,.281],[1.781,1.994,.362,.139,0,.11]],brushedIron);
    const gun=rig(p,'recoil',[0,1.151,.857]);
    barrel(gun,[0,1.12,.809],[0,1.103,3.036],.456);
    carapace(p,[[-1.714,1.222,.647,.289],[-.722,1.159,.746,.414],[.734,1.119,.812,.469],[1.402,1.123,.514,.428]],iron);
    if(full) {
      for(const s of sides) {
        ram(gun,[s*.595,1.194,1.065],[s*.349,1.12,2.018],.081,black);
        cable(gun,[[s*.366,.882,1.829],[s*.552,.741,1.579],[s*.516,.774,1.19],[s*.369,.899,.832]],.068,black);
      }
      const top=serviceDoor(p,[0,2.818,-.331],X,unit([0,.122,-1]),.614,1.086,brushedIron,.024);
      grille(top,[0,0,.05],X,Y,.441,.715,9);
      const bonnet=serviceDoor(p,[0,2.524,1.017],X,unit([0,.408,-1]),.686,.709,charcoal,.019);
      for(const s of sides) {
        grille(bonnet,[s*.126,0,.05],X,Y,.168,.422,7);
        bar(p,[s*.299,2.681,.598],[s*.352,2.39,1.278],.057,.078,iron);
      }
      antenna(p,[-.167,2.624,-1.212],1.042,.036);
      antenna(p,[.134,2.618,-1.271],.548,.042);
      grille(p,[0,1.728,-2.089],mul(X,-1),Y,.862,.46,6);
    } else {
      block(p,[0,2.839,-.331],[.614,.077,1.086],charcoal).rotation.x=.12;
      block(p,[0,2.55,1.017],[.662,.076,.656],iron).rotation.x=.387;
    }
    const head=group(p,[0,1.846,1.756]);
    plate(head,O,X,Y,rect(1.134,.377,.213),.14,charcoal);
    plate(head,[0,0,.087],X,Y,rect(.972,.247,.199),.065,cavity);
    for(const s of sides) {
      const optic=group(head,[s*.187,.018,.138],[0,0,s*.156]);
      glow(optic,O,.321,.068,hotRed);
    }
    if(full) {
      carapace(head,[[-.249,.197,.559,.103],[-.012,.186,.547,.111],[.257,.136,.421,.064]],brushedIron);
      for(const s of sides) {
        bolt(head,[s*.491,.118,.082],Z,.021,steel);
        dial(head,[s*.42,-.04,.119],Z,.051,.066,steel,20);
        dial(head,[s*.42,-.04,.164],Z,.032,.037,hotRed,18);
        bar(head,[s*.37,.138,.135],[s*.104,.093,.179],.047,.076,iron);
      }
    }
    for(const s of sides) {
      flywheel(p,[s*1.141,1.694,-.057],s,.597);
      missilePod(p,s);
      carapace(p,[[.069,2.093,.18,.117,s*.891],[.643,2.167,.319,.224,s*.881],
        [.947,2.158,.347,.247,s*.741],[1.381,2.017,.212,.16,s*.622],[1.699,1.937,.14,.102,s*.491]],brushedIron);
      const cheek=group(p,[s*.69,1.526,1.413],[.164,-s*.183,s*.124]);
      carapace(cheek,[[-.671,.079,.236,.237],[-.304,.049,.314,.327],[.166,-.026,.274,.329],[.542,-.137,.181,.274]],brushedIron);
      plate(cheek,[0,-.128,.559],X,Y,rect(.354,.49,.221),.083,tungsten,.014);
      if(full) {
        grille(cheek,[0,-.047,.605],X,Y,.234,.142,4);
        caution(cheek,[0,-.213,.603],X,Y,.237,.065,3);
        const brace=group(cheek,[s*.254,.031,.013],[0,s*pi/2,0]);
        serviceDoor(brace,O,X,Y,.551,.329,iron);
        ram(p,[s*1.018,1.994,.479],[s*.738,1.235,1.877],.072,steel);
        const pod=group(p,[s*.715,1.687,-1.954],[0,pi,0]);
        dial(pod,[0,0,-.261],Z,.337,.771,iron,36,.314);
        dial(pod,[0,0,.126],Z,.281,.101,cavity,32);
        ring(pod,[0,0,.173],Z,.245,.018,bronze,36);
        grille(pod,[0,0,.184],X,Y,.358,.227,5);
        cable(p,[[s*.694,1.216,-1.823],[s*.979,1.321,-1.741],[s*1.102,1.421,-1.23],[s*.999,1.656,-.529]],.073,rubber);
      }
    }
  }
  function divisionLeg(s,f) {
    const hip=f>0?[s*.57,.942,.233]:[s*.837,.784,-.44];
    const arm=rig(root,s*f<0?'legL':'legR',hip);
    arm.name='Folding outriggers';
    const p=group(arm,hip,[0,s*(f>0?.797:2.137),0]);
    if(f<0)p.scale.set(1,hip[1]/.942,.944);
    const side=-s*f,knee=[0,.438,1.395],heel=[0,-.601,2.217];
    hinge(p,O,.253,.739,X,steel);
    hinge(p,knee,.246,.905,X,steel);
    // The lower link takes the recoil back into the ground through
    // a forked anchor. The tension arm clears the armor above.
    carapace(p,[[0,-.066,.287,.184],[.591,.031,.319,.202],[1.32,.332,.283,.174],[1.51,.419,.234,.138]],iron);
    ram(p,[0,.201,.118],[0,.633,1.311],.131,bronze,.589);
    carapace(p,[[-.096,.17,.257,.145],[.312,.299,.299,.16],[.708,.42,.247,.129],[1.192,.52,.193,.077]],brushedIron);
    carapace(p,[[.908,.467,.202,.129],[1.193,.654,.421,.21],[1.581,.671,.43,.196],
      [1.841,.562,.338,.127,0,-.079]],charcoal);
    const blade=along(p,knee,heel),L=mag(sub(heel,knee));
    carapace(blade,[[0,0,.207,.149],[.331,.021,.193,.121],[L-.311,-.029,.118,.096],[L,0,.149,.132]],iron);
    carapace(blade,[[-.176,.166,.189,.12],[.126,.226,.289,.137],[.611,.239,.293,.154],
      [.821,.166,.201,.094,0,.058]],tungsten);
    for(const q of sides) {
      ram(blade,[q*.249,-.067,.039],[q*.218,-.063,L-.011],.104,iron,.543);
      if(full) {
        ram(p,[q*.226,-.151,.079],[q*.263,.316,1.372],.069,black,.376);
        shaft(p,[q*.256,.164,.21],[q*.272,.534,1.421],.046,steel);
        cable(p,[[q*.26,.103,.141],[q*.324,.248,.529],[q*.292,.425,.974],[q*.241,.621,1.324]],.027,rubber);
        cable(blade,[[q*.335,0,.021],[q*.352,-.161,.42],[q*.311,-.156,.779],[q*.181,-.094,L-.04]],.029,black);
        bar(blade,[q*.237,.269,.124],[q*.231,.277,.682],.07,.067,charcoal);
        bar(p,[q*.241,.792,1.086],[q*.241,.811,1.75],.092,.099,brushedIron);
        for(const z of [1.209,1.639])bolt(p,[q*.248,.874,z],Y,.027,nickel);
      }
    }
    siegeFoot(p,[0,-.942,2.239],true);
    if(full) {
      const hatch=serviceDoor(blade,[0,.382,.376],X,mul(Z,-1),.318,.443,charcoal);
      caution(hatch,[0,.011,.053],X,Y,.183,.228,2);
      const kneeCap=group(p,[0,.596,1.823],[-.469,0,0]);
      plate(kneeCap,O,X,Y,rect(.652,.307,.22),.074,brushedIron,.02);
      grille(kneeCap,[0,.019,.041],X,Y,.413,.143,4);
      const link=group(p,[side*.304,.142,.665],[0,side*pi/2,0]);
      const door=serviceDoor(link,O,X,Y,.727,.274,brushedIron,.019);
      grille(door,[0,0,.042],X,Y,.359,.093,3);
      for(let j=0;j<4;j++) {
        const z=1.18+j*.129;
        bar(p,[-.19,.838,z],[.19,.838,z],.061,.106,iron);
      }
      carapace(blade,[[.667,.119,.191,.044],[.726,.137,.267,.059],[.798,.125,.239,.035]],red);
    }
  }
  function capacitor(parent,s) {
    const p=group(parent,[s*.728,.082,-.644],[0,-s*.149,0]);p.name='Capacitor banks';
    dial(p,[0,0,-.254],Z,.381,1.753,charcoal,42,.287);
    dial(p,[0,0,-.849],Z,.317,.903,steel,46,.343);
    dial(p,[0,0,-1.308],Z,.262,.057,cavity,42);
    dial(p,[0,0,-1.348],Z,.151,.053,hotRed,36);
    // Split longitudinal guards expose three banks of insulated cells.
    carapace(p,[[-1.343,.291,.223,.102],[-1.182,.299,.272,.163],[-.557,.399,.289,.171],
      [.178,.351,.239,.133],[.613,.172,.206,.112]],tungsten);
    carapace(p,[[-1.231,-.238,.153,.104],[-.891,-.299,.237,.141],[-.112,-.325,.227,.106],[.591,-.177,.132,.093]],red);
    if(!full) {dial(p,O,Z,.359,.726,bronze);return}
    for(const [z,r,m] of [[-1.281,.339,iron],[-1.21,.342,bronze],[-1.028,.352,charcoal],[-.932,.356,steel],
      [.302,.318,bronze],[.399,.329,steel],[.537,.287,iron]])dial(p,[0,0,z],Z,r,.065,m,36);
    for(let j=0;j<3;j++){
      const z=-.727+.341*j;
      dial(p,[0,0,z],Z,.393,.283,iron,40);
      for(let k=-1;k<=1;k++)dial(p,[0,0,z+.08*k],Z,.41,.045,k?bronze:hotRed,40);
      ring(p,[0,0,z+.147],Z,.392,.027,nickel,38);
    }
    for(let i=0;i<5;i++) {
      const rail=group(p,O,[0,0,s*(-.753-.377*i)]);
      bar(rail,[0,.404,-.99],[0,.381,.378],.058,.061,i===2?nickel:charcoal);
      for(const v of [-.938,.294])bolt(rail,[0,.432,v],Y,.026,steel);
    }
    ring(p,[0,0,-1.342],Z,.233,.026,bronze,42);
    rivetCircle(p,[0,0,-1.329],X,mul(Y,-1),.292,10,.022,iron);
    bar(p,[s*.183,.456,.008],[s*.177,.487,-1.137],.128,.115,iron);
    const access=serviceDoor(p,[0,.542,-.563],X,mul(Z,-1),.316,.681,brushedIron);
    grille(access,[0,0,.054],X,Y,.172,.406,6);
    cable(p,[[s*.228,.182,.472],[s*.277,-.091,.591],[s*.183,-.329,.337],[s*.155,-.221,-.973]],.04,black);
    cable(p,[[s*.269,.13,.413],[s*.329,-.093,.492],[s*.24,-.271,.274],[s*.176,-.184,-.889]],.018,bronze);
  }
  function inductionRail(g,hand) {
    // Two separate rails leave the projectile channel open right to the
    // muzzle. Inboard copper shoes carry the insulated current bars.
    const p=group(g,O,[0,0,hand<0?pi:0]);p.name='Induction rail';
    carapace(p,[[.246,.34,.386,.241],[1.851,.394,.351,.229],
      [2.514,.386,.279,.209],[5.193,.342,.24,.179],[6.317,.369,.199,.172,0,-.138]],charcoal);
    carapace(p,[[1.362,.588,.337,.192],[1.844,.681,.341,.221],[2.288,.622,.292,.181],
      [3.319,.521,.246,.076,0,-.092]],brushedIron);
    carapace(p,[[4.489,.447,.216,.106],[4.924,.52,.268,.178],[5.669,.496,.256,.161],
      [6.272,.437,.224,.127,0,-.1]],brushedIron);
    bar(p,[0,.151,2.268],[0,.176,6.343],.364,.054,bronze,.078);
    plate(p,[0,.344,6.317],X,Y,rect(.412,.316,.214),.148,steel,.021);
    plate(p,[0,.334,6.39],X,Y,rect(.329,.215,.18),.058,black);
    glow(p,[0,.316,6.414],.194,.057,hotRed);
    for(const s of sides){
      const inner=[s*.211,.183,1.561],outer=[s*.194,.161,6.324];
      shaft(p,inner,outer,.034,hotRed,12);
      if(!full)continue;
      shaft(p,[s*.203,.512,2.21],[s*.203,.478,5.128],.043,steel,14);
      shaft(p,[s*.15,.083,1.615],[s*.149,.123,6.324],.026,nickel);
      for(let j=0;j<2;j++) {
        const z=2.631+1.031*j;
        const block=group(p,[s*.262,.36,z],[0,s*pi/2,0]);
        const pad=serviceDoor(block,[0,0,0],X,Y,.953,.267,iron,.016);
        grille(pad,[0,0,.042],X,Y,.569,.131,3);
      }
      for(const [z,x,h] of [[2.141,.319,.448],[3.151,.294,.336],[4.142,.27,.327],[4.89,.279,.416],[5.791,.235,.376]]) {
        const clip=group(p,[s*x,.332,z],[0,s*pi/2,0]);
        plate(clip,O,X,Y,rect(.116,h,.156),.092,steel);
        bolt(clip,[0,.073,.056],Z,.02,iron);
        bolt(clip,[0,-.084,.056],Z,.02,bronze);
      }
      const muzzle=group(p,[s*.25,.457,5.342],[0,s*pi/2,0]);
      serviceDoor(muzzle,O,X,Y,.691,.289,iron);
      for(let j=-2;j<=2;j++) {
        const z=j*.106;
        bar(muzzle,[z-.031,-.083,.059],[z+.031,.083,.059],.05,.058,cavity,0);
      }
      const plateL=group(p,[s*.346,.54,1.689],[0,s*pi/2,0]);
      serviceDoor(plateL,O,X,Y,.618,.427,charcoal,.016);
      caution(plateL,[0,0,.054],X,Y,.308,.149,3);
    }
    if(full) {
      for(let j=0;j<12;j++) {
        const z=2.913+j*.129;
        bar(p,[-.156,.539,z],[.156,.539,z],.073,.117,iron);
      }
      for(let j=0;j<6;j++) {
        const z=4.983+j*.129;
        bar(p,[-.134,.689,z],[.134,.689,z],.072,.054,charcoal);
      }
      for(const [z,y] of [[4.971,.524],[5.741,.481]]) {
        carapace(p,[[z-.076,y-.101,.25,.214],[z,y-.095,.279,.233],[z+.09,y-.081,.247,.21]],red);
      }
      serviceDoor(p,[0,.874,1.876],X,mul(Z,-1),.491,.384,iron);
    }
  }
  function longDivision() {
    for(const s of sides)for(const f of sides)divisionLeg(s,f);
    const p=root;
    carapace(p,[[-1.967,1.123,.438,.226],[-1.438,1.096,.722,.389],[-.519,1.049,.886,.468],
      [.38,1.006,.764,.369],[1.348,.909,.514,.236,0,.129]],charcoal);
    dial(p,[0,1.322,-.44],Y,.818,.216,iron,44,.745);
    dial(p,[0,1.481,-.44],Y,.68,.176,black,48);
    carapace(p,[[-1.997,1.124,.487,.158],[-1.582,1.312,.69,.297],[-.778,1.563,.652,.342],
      [.102,1.524,.567,.21],[.783,1.174,.386,.128]],iron);
    const turret=[0,1.964,-.424],tip=[0,5.1,5.086];
    const cradle=along(p,turret,tip);
    carapace(cradle,[[-1.74,0,.399,.41],[-1.27,.018,.639,.631],[.063,.061,.699,.663],
      [1.132,.022,.538,.706],[1.449,0,.457,.525]],charcoal);
    // The stationary saddle takes both elevation cylinders on a cross-pin
    // under the moving rails. The inboard pair carries a separate pin.
    carapace(cradle,[[.636,-.45,.432,.242],[1.31,-.587,.514,.213],[1.771,-.647,.495,.223],
      [2.302,-.644,.381,.169]],iron);
    hinge(p,[0,2.356,1.119],.154,1.352,X,steel);
    shaft(p,[-.49,2.304,1.333],[.49,2.304,1.333],.111,iron);
    const sled=along(rig(p,'recoil',turret),turret,tip);
    for(const s of sides) {
      capacitor(cradle,s);
      inductionRail(sled,s);
      const mount=group(cradle,[s*.682,-.046,.586],[0,s*pi/2,0]);mount.name='Trunnion';
      dial(mount,O,Z,.463,.363,charcoal,38,.428);
      dial(mount,[0,0,.189],Z,.379,.138,steel,36,.334);
      dial(mount,[0,0,.286],Z,.237,.124,iron,32);
      const lower=[s*.484,1.189,.674],upper=[s*.53,2.356,1.119];
      ram(p,lower,upper,.134,iron,.547);
      ram(p,[s*.263,1.162,.932],[s*.288,2.304,1.333],.091,black,.428);
      hinge(p,lower,.176,.297,X,steel);
      carapace(p,[[-.268,1.19,.209,.202,s*.744],[.336,1.072,.254,.222,s*.731],
        [.92,1.004,.222,.211,s*.588],[1.462,.917,.144,.124,s*.422]],brushedIron);
      if(!full)continue;
      ring(mount,[0,0,.288],Z,.302,.026,bronze,36);
      rivetCircle(mount,[0,0,.234],X,Y,.384,12,.019,nickel);
      dial(mount,[0,0,.351],Z,.159,.046,black,16);
      dial(mount,[0,0,.394],Z,.101,.079,bronze,8);
      dial(mount,[0,0,.439],Z,.056,.028,iron,8);
      ring(mount,[0,0,.376],Z,.138,.01,hotRed,22);
      const plate=group(cradle,[s*.536,.046,1.32],[0,s*pi/2,0]);
      serviceDoor(plate,O,X,Y,.577,.813,brushedIron,.022);
      grille(plate,[0,.054,.054],X,Y,.327,.411,7);
      ram(sled,[s*.431,.074,1.129],[s*.372,.074,2.511],.088,black,.426);
      ram(sled,[s*.352,-.208,1.239],[s*.314,-.211,2.169],.063,steel,.591);
      for(let j=0;j<5;j++) {
        const z=1.473+j*.149;
        const cap=group(sled,[s*.372,.021,z],[0,s*pi/2,-s*.062]);
        bar(cap,[0,-.416,0],[0,.42,0],.097,.139,j===3?bronze:iron);
        bolt(cap,[0,.331,.084],Z,.022,steel);
        bolt(cap,[0,-.324,.084],Z,.022,steel);
      }
      cable(cradle,[[s*.704,-.269,.723],[s*.762,-.64,.951],[s*.585,-.937,1.435],[s*.343,-.697,2.138]],.065,black);
      cable(cradle,[[s*.731,-.257,.723],[s*.806,-.644,1.051],[s*.582,-.929,1.581],[s*.354,-.654,2.302]],.037,bronze);
      for(const z of [2.138,2.282]) {
        dial(cradle,[s*.391,-.674,z],X,.079,.178,steel,10);
        dial(cradle,[s*.479,-.674,z],X,.053,.036,black,8);
      }
      for(const t of sides) cable(cradle,[[s*.793,t*.281,.626],[s*.678,t*.598,.875],[s*.406,t*.739,.989],[s*.33,t*.519,1.719]],.037,rubber);
      cable(p,[[s*.736,.917,1.024],[s*.917,1.099,.834],[s*.887,1.396,.481],[s*.573,1.538,.291]],.045,black);
    }
    shaft(sled,[0,0,.083],[0,0,2.394],.226,iron,38);
    plate(p,[0,1.001,1.392],X,Y,rect(.761,.266,.211),.189,iron,.018);
    glow(p,[0,.976,1.502],.496,.053);
    if(full) {
      ring(p,[0,1.339,-.44],Y,.81,.037,bronze,48);
      rivetCircle(p,[0,1.414,-.44],X,mul(Z,-1),.741,24,.024,steel);
      for(let i=0;i<7;i++) {
        const z=1.766+i*.11;
        dial(sled,[0,0,z],Z,.249,.062,i===6?bronze:charcoal,30);
      }
      dial(sled,[0,0,2.471],Z,.19,.113,cavity,30);
      ring(sled,[0,0,2.523],Z,.157,.026,hotRed,36);
      const cover=serviceDoor(cradle,[0,.707,.046],X,mul(Z,-1),.756,.624,brushedIron,.024);
      grille(cover,[0,.011,.053],X,Y,.456,.433,7);
      const receiver=serviceDoor(cradle,[0,.662,-.846],X,unit([0,-.108,-1]),.703,.943,iron,.027);
      for(let i=-2;i<=2;i++)bar(receiver,[-.239,i*.129,.06],[.239,i*.129,.06],.06,.105,charcoal);
      for(const s of sides) {
        bar(cradle,[s*.361,.644,-1.14],[s*.384,.719,-.226],.061,.074,brushedIron);
        bolt(cradle,[s*.374,.724,-.551],Y,.024,steel);
      }
      carapace(cradle,[[.272,.666,.194,.108,-.204],[.623,.764,.305,.176,-.215],[.879,.79,.291,.161,-.211]],iron);
      scope(cradle,[-.318,.867,.939],.158);
      scope(cradle,[-.047,.856,.879],.091,false);
      antenna(cradle,[.374,.583,-.331],.677,.024);
      grille(p,[0,1.121,-1.996],mul(X,-1),Y,.659,.334,6);
      grille(p,[0,.791,1.387],X,Y,.486,.133,3);
    } else {
      block(cradle,[0,.726,.046],[.679,.071,.601],iron);
      block(cradle,[0,.673,-.846],[.705,.083,.941],brushedIron).rotation.x=-.108;
      for(const s of sides)block(cradle,[s*.764,.626,-1.18],[.255,.069,.557],charcoal);
    }
  }

  function tire(parent,s,z) {
    const axle=[s*1.134,.628,z],wheel=rig(parent,'wheel',axle);
    const p=group(wheel,axle,[0,0,-s*pi/2]);
    if(!full) {
      const profile=[[.384,-.263],[.521,-.269],[.621,-.191],[.621,.202],[.532,.282],[.368,.271],[.384,-.263]];
      mesh(p,new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),12),tread);
      dial(p,[0,.201,0],Y,.384,.123,iron,12);
      dial(p,[0,.271,0],Y,.174,.087,steel,8);
      return;
    }
    const profile=[[.338,-.244],[.399,-.268],[.494,-.274],[.544,-.249],[.582,-.193],
      [.598,-.116],[.603,0],[.598,.128],[.583,.193],[.554,.238],[.511,.275],[.473,.286],
      [.421,.287],[.371,.264],[.362,.221],[.341,.129],[.338,-.244]];
    mesh(p,new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),40),rubber);
    for(let i=0;i<28;i++)for(const lane of sides) {
      const theta=pi*2*(i+lane*.116)/28,base=group(p,O,[0,theta,0]);
      const shape=[[-.063,.031],[-.021,.012],[.066,.059],[.052,.134],[.019,.233],[-.069,.221],
        [-.044,.133],[-.031,.092]];
      const edge=lane===1?shape:shape.map(([x,y])=>[x,-y]).reverse();
      const layer=(k,h)=>edge.map(([x,y])=>[x*k,lane*.111+(y-lane*.111)*k,.575+h-.67*y*y]);
      skin(base,[layer(1,0),layer(1,.033),layer(.859,.05)],i%7===0?rubber:tread);
      const lug=group(base,[-.023,lane*.244,.54],[-lane*.57,0,0]);
      block(lug,O,[.086,.069,.04],tread,0);
    }
    for(const [r,h,t,m] of [[.561,.243,.006,tread],[.526,.271,.006,tread],[.489,.282,.009,tread],
      [.405,.271,.011,black],[.372,.261,.018,steel],[.349,.259,.015,iron],[.277,.192,.011,bronze]])
      ring(p,[0,h,0],Y,r,t,m,28);
    for(const [r,y,h,m] of [[.349,-.036,.336,charcoal],[.352,.15,.038,iron],[.334,.183,.039,cavity],
      [.286,.197,.021,steel],[.264,.213,.021,iron],[.193,.229,.042,charcoal],[.12,.262,.066,charcoal]])
      dial(p,[0,y,0],Y,r,h,m,28);
    const rim=group(p,[0,.241,0],[-pi/2,0,0]);
    for(let i=0;i<10;i++) {
      const spoke=group(rim,O,[0,0,pi*.2*i]);
      const blade=[[-.031,.115],[-.084,.294],[-.052,.362],[.004,.324],[.042,.144],[.028,.117]];
      skin(spoke,[blade.map(([x,y])=>[x,y,-.022]),blade.map(([x,y])=>[x,y,.028]),
        blade.map(([x,y])=>[x*.68,y*.991,.041])],i%5===4?red:iron);
      dial(spoke,[.012,.314,-.034],Z,.016,.013,black,7);
      dial(spoke,[0,.155,.051],Z,.013,.022,nickel,6);
    }
    dial(p,[0,.286,0],Y,.14,.066,iron,16);
    ring(p,[0,.325,0],Y,.117,.009,red,24);
    dial(p,[0,.329,0],Y,.079,.032,cavity,10);
    dial(p,[0,.35,0],Y,.056,.037,bronze,8);
    dial(p,[0,.372,0],Y,.027,.012,steel,6);
    // The caliper remains fixed on the axle while the spokes turn around it.
    const brake=group(parent,at(axle,X,s*.214),[0,s*pi/2,0]);
    plate(brake,O,X,Y,[[-.316,.053],[-.294,.157],[-.227,.229],[-.162,.193],[-.191,.128],[-.233,.027]],.033,red);
  }
  function gantry() {
    const p=root,F=walkerMachining();
    const {rotor,shell,fin,detailRail,actuator,vent,marks}=F;
    const wheels=[-1.624,-.208,1.461];
    for(const z of wheels) {
      dial(p,[0,.628,z],X,.123,2.307,iron,18);
      dial(p,[0,.628,z],X,.254,.492,charcoal,20);
      for(const s of sides) {
        tire(p,s,z);
        if(full) {
          for(const e of sides) {
            actuator(p,[s*.573,.975,z+e*.274],[s*.881,.593,z+e*.073],.065);
            bar(p,[s*.297,.589,z+e*.311],[s*.827,.538,z+e*.115],.087,.113,iron);
          }
          dial(p,[s*.777,.628,z],X,.23,.157,iron,20);
        }
      }
    }
    // The tub narrows between each wheel. A deep keel and bridge pieces take
    // the weight of the manipulator, leaving three distinct flowing fenders.
    shell(p,charcoal,[[-2.444,.735,.717,.184],[-2.16,.82,.865,.298],[-1.567,.869,.85,.397],
      [-.46,.839,.897,.437],[.542,.807,.899,.403],[1.359,.823,.873,.346],
      [2.021,.741,.991,.266],[2.589,.643,.717,.132],[2.747,.68,.524,.09]]);
    shell(p,charcoal,[[-2.477,1.106,.637,.095],[-2.137,1.199,.965,.236],[-1.396,1.319,1.068,.327],
      [-.346,1.297,1.113,.344],[.597,1.261,.964,.289],[1.344,1.084,.932,.231],
      [1.961,.91,1.058,.138],[2.607,.684,.657,.074]]);
    const canopy=shell(p,charcoal,[[-.087,1.394,.457,.154],[.294,1.586,.58,.261,0,-.086],
      [.802,1.506,.709,.279,0,-.137],[1.364,1.301,.694,.224,0,-.102],[1.919,1.037,.643,.141],
      [2.314,.896,.344,.054]]);
    const hood=shell(p,tungsten,[[.91,1.61,.312,.084],[1.352,1.503,.478,.119,0,-.061],
      [1.811,1.253,.525,.118],[2.267,.996,.648,.102,0,-.057],[2.671,.835,.482,.067],
      [2.884,.768,.229,.039]]);
    shell(p,iron,[[.277,1.652,.394,.137],[.728,1.71,.453,.184],[1.161,1.603,.461,.126],[1.428,1.524,.414,.091]]);
    shell(p,black,[[.833,1.722,.483,.109],[1.142,1.663,.449,.085],[1.29,1.616,.378,.078]]);
    shell(p,hotRed,[[1.264,1.641,.398,.041],[1.387,1.613,.364,.031]]);
    const lookout=shell(p,brushedIron,[[.543,1.815,.281,.089],[.887,1.801,.542,.125],[1.359,1.702,.467,.067,0,-.017]]);
    if(full){
      const {ink,stud}=marks(p,lookout);
      ink([[.519,6.12],[.48,8.27],[.417,9.77],[.417,11.23],[.48,12.73],[.519,14.88]],black,.007);
      ink([[1.561,5.23],[1.594,8.381],[1.69,9.267],[1.69,11.733],[1.594,12.619],[1.561,15.77]],black,.006);
      for(const j of [8.82,12.18])for(const t of [.666,1.476])stud(t,j,.017);
      for(let j=0;j<4;j++)ink([[.896+j*.131,9.815],[.896+j*.131,11.185]],charcoal,.018,.009);
      for(const j of [-2,-1,0,1,2])bar(p,[j*.104,1.569,1.398],[j*.104,1.667,1.393],.014,.016,iron,0);
    }
    // The armored tow beam takes the load from the recovery shackle rather
    // than the segmented sensor cowl above it.
    shell(p,iron,[[2.423,.565,1.089,.21],[2.694,.601,1.197,.221,0,-.053,-.091],
      [2.922,.614,.898,.163,0,-.043,-.179],[3.041,.628,.443,.139]]);
    for(const s of sides) {
      const n=mul(X,s);
      fin(p,brushedIron,[[s*1.047,.416,2.512,.152,.157],[s*1.26,.539,2.429,.141,.183],
        [s*1.404,.727,2.199,.103,.093]],n);
      dial(p,[s*.439,.714,2.987],X,.103,.203,iron,16);
      if(full) {
        dial(p,[s*.551,.714,2.987],X,.063,.037,bronze,16);
        ring(p,[s*.474,.605,3.078],X,.123,.036,ochre,22);
        cable(p,[[s*1.251,.667,2.407],[s*1.26,1.005,2.441],[s*1.181,1.076,2.527],
          [s*.736,.998,2.801],[s*.566,.834,2.947],[s*.584,.595,2.943]],.039,iron);
        for(let j=0;j<4;j++)bolt(p,[s*(.564+j*.149),.552,2.943-j*.062],Z,.022,nickel);
      }
    }
    if(full){
      caution(p,[0,.661,3.057],X,Y,.592,.099,7);
      const ventBase=group(p,[0,1.286,1.964],[.468,0,0]);
      grille(ventBase,O,X,mul(Z,-1),.736,.68,9);
      for(const s of sides) {
        bar(ventBase,[s*.413,-.002,-.379],[s*.413,.016,.356],.065,.065,brushedIron);
        for(const j of sides)bolt(ventBase,[s*.414,.043,j*.29],Y,.021,steel);
      }
    }
    shell(p,black,[[1.912,.583,.74,.144],[2.363,.534,1.148,.109,0,-.037],
      [2.738,.533,.922,.067,0,.016,-.18],[2.919,.599,.32,.041]]);
    shell(p,iron,[[2.077,.513,.718,.041],[2.394,.461,1.084,.028],[2.703,.472,.948,.025],
      [2.859,.509,.545,.029]]);
    if(full){
      const {ink,stud}=marks(p,hood);
      ink([[2.36,5.33],[2.428,8.44],[2.447,9.45],[2.527,9.89],[2.527,11.11],[2.447,11.55],[2.423,12.56],[2.367,15.67]],iron);
      ink([[3.21,8.07],[3.43,9.21],[4.394,9.568]],iron,.007);
      ink([[3.21,12.93],[3.43,11.79],[4.394,11.432]],iron,.007);
      ink([[3.246,12.65],[3.441,11.83],[3.873,11.673]],red,.014,.009);
      for(const j of [7.24,13.76])for(const t of [2.338,2.574])stud(t,j,.013);
      for(const j of [8.34,12.66])marks(p,canopy).ink([[.61,j],[1.266,j],[2.61,j],[3.92,j]],nickel,.012);
      shell(p,cavity,[[2.439,.706,.512,.118],[2.676,.67,.659,.101],[2.799,.684,.408,.045]]);
      shell(p,hotRed,[[2.733,.733,.463,.014],[2.834,.713,.391,.016],[2.861,.716,.295,.012]]);
    }
    for(const s of sides) {
      const n=mul(X,s);
      // Wheel clearances are pressure-formed as separate clamshells. Their
      // noses end in a stepped optical slit above a hollow air scoop.
      const fender=shell(p,tungsten,[[.224,1.447,.117,.064,s*1.056],[.71,1.486,.248,.107,s*1.16,-.013],
        [1.317,1.398,.384,.128,s*1.119,-.065],[1.783,1.339,.43,.145,s*1.077,-.053],
        [2.103,1.189,.454,.118,s*1.023,-.041],[2.461,.997,.366,.079,s*.895,-.012],
        [2.835,.799,.121,.036,s*.576]]);
      shell(p,iron,[[1.909,1.049,.164,.066,s*1.133],[2.164,.987,.392,.143,s*1.013],
        [2.472,.895,.368,.095,s*.919],[2.855,.767,.13,.041,s*.563]]);
      shell(p,cavity,[[1.985,1.051,.267,.081,s*1.177],[2.351,.956,.383,.091,s*1.009],
        [2.585,.869,.349,.077,s*.847],[2.841,.785,.149,.041,s*.607]]);
      shell(p,hotRed,[[2.17,1.022,.034,.018,s*1.391],[2.414,.929,.099,.033,s*1.291],
        [2.562,.842,.269,.038,s*.966],[2.826,.791,.145,.019,s*.62]]);
      const splitter=fin(p,tungsten,[[s*1.454,.929,1.927,.039,.027],[s*1.451,.729,2.149,.145,.093],
        [s*1.364,.589,2.379,.071,.081],[s*1.017,.567,2.634,.064,.075],
        [s*.509,.661,2.916,.022,.038]],n);
      detailRail(p,splitter,3,red,.013);
      fin(p,red,[[s*1.335,1.13,1.906,.029,.021],[s*1.421,.976,2.13,.119,.087],
        [s*1.436,.796,2.311,.083,.099],[s*1.269,.672,2.516,.032,.041]],n);
      shell(p,cavity,[[1.986,.779,.152,.104,s*1.073],[2.282,.789,.267,.161,s*1.048],
        [2.551,.69,.266,.117,s*.96]]);
      if(full) {
        const {ink,stud}=marks(p,fender);
        ink([[2.037,5],[2.241,8.64],[2.451,9.31],[2.377,14.419],[2.269,15.3]],iron,.006);
        ink([[4.062,5.38],[4.222,8.918],[4.189,12.425],[4.011,15.266]],iron,.006);
        const k=s<0?13.4:7.6;
        for(let j=0;j<5;j++){
          const t=2.533+j*.162;
          ink([[t,k-s*1.137],[t+.036,k],[t+.19,k+s*1.086]],charcoal,.024,.014);
          ink([[t-.039,k-s*.842],[t+.021,k],[t+.168,k+s*.963]],steel,.007,.027);
        }
        for(const t of [1.894,2.48,4.2])stud(t,s<0?14.31:6.69,.012);
        if(s<0){
          ink([[1.264,11.65],[1.567,12.09],[1.692,11.61],[1.491,11.204],[1.264,11.65]],steel,.011,.006);
          ink([[1.279,12.243],[1.563,12.659],[1.711,12.268]],steel,.011,.006);
          ink([[1.233,12.874],[1.534,13.174]],steel,.011,.006);
        }
        for(let j=0;j<4;j++) {
          const y=.595+j*.054,x=s*(.911+j*.064);
          bar(p,[x-s*.184,y,2.618-j*.02],[x+s*.202,y+.037,2.463-j*.034],.034,.021,iron,.069);
        }
        shaft(p,[s*.611,.788,2.841],[s*.96,.85,2.634],.009,hotCore,8);
        for(let j=0;j<4;j++) {
          const x=s*(.571+j*.079);
          bar(p,[x,.491,2.12],[x,.393,2.514],.027,.119,charcoal,.097);
        }
      }
      // A high intake over the tandem rear axles, interrupted at the
      // articulated maintenance hinge and tapered into the rear diffuser.
      shell(p,black,[[-2.385,1.184,.157,.078,s*1.119],[-2.053,1.304,.306,.135,s*1.146],
        [-1.576,1.373,.364,.134,s*1.133],[-.642,1.367,.353,.125,s*1.109],
        [-.19,1.346,.382,.099,s*1.094],[.394,1.343,.239,.082,s*1.106]]);
      const haunch=shell(p,tungsten,[[-2.456,1.53,.146,.064,s*1.041],[-2.046,1.618,.287,.121,s*1.167,-.07],
        [-1.498,1.586,.345,.136,s*1.144,-.057],[-.895,1.511,.343,.158,s*1.108],
        [-.277,1.512,.309,.106,s*1.137],[.221,1.452,.239,.079,s*1.077],[.603,1.332,.087,.051,s*1.018]]);
      fin(p,red,[[s*1.124,1.714,-2.466,.016,.021],[s*1.391,1.582,-2.145,.097,.074],
        [s*1.444,1.438,-1.593,.089,.091],[s*1.421,1.354,-1.121,.064,.042],
        [s*1.443,1.283,-.779,.019,.027]],n);
      shell(p,iron,[[-2.388,1.77,.196,.192,s*1.035],[-2.146,1.874,.284,.304,s*1.047],
        [-1.352,1.858,.311,.349,s*1.041],[-.846,1.678,.271,.243,s*1.052]]);
      shell(p,brushedIron,[[-2.431,1.929,.206,.088,s*1.072],[-2.171,2.115,.327,.159,s*1.028],
        [-1.493,2.112,.356,.131,s*1.036],[-1.08,1.993,.363,.121,s*1.039],[-.711,1.813,.24,.104,s*1.031]]);
      flank(p,s,1.343,1.911,-1.713,[[-.594,-.11],[-.466,.149],[-.284,.239],[.251,.246],
        [.693,.07],[.746,-.229],[.128,-.247],[-.403,-.211]],.133,brushedIron,.023);
      rotor(p,[s*1.384,1.914,-1.902],s,.175,.068,iron,true);
      fin(p,iron,[[s*1.024,1.571,-.954,.104,.17],[s*1.093,1.827,-.771,.153,.186],
        [s*1.106,1.792,-.333,.121,.193],[s*1.093,1.563,.036,.087,.117]],n);
      if(full){
        const side=group(p,[s*1.415,1.864,-1.394],[0,s*pi/2,0]);
        grille(side,[0,.072,.011],X,Y,.432,.163,4);
        caution(side,[0,-.064,.015],X,Y,.379,.062,5);
        cable(p,[[s*1.073,2.158,-2.259],[s*1.076,2.343,-2.139],[s*1.099,2.392,-1.88],
          [s*1.102,2.367,-1.342],[s*1.101,2.106,-1.176]],.036,steel);
        grille(p,[s*.956,2.251,-1.738],X,mul(Z,-1),.422,.704,8);
        for(let a=0;a<3;a++) {
          const x=1.267-a*.086;
          cable(p,[[s*x,1.977,-1.098],[s*x,1.944,-.902],[s*(x+.088),1.776,-.667],
            [s*(x+.066),1.718,-.317],[s*x,1.641,-.122]],.047,a===1?bronze:rubber);
        }
      }
      // Folded outrigger, just outboard of the wheel track.
      dial(p,[s*1.388,1.042,.562],Y,.127,.729,iron,18);
      dial(p,[s*1.388,.59,.562],Y,.088,.339,nickel,14);
      dial(p,[s*1.388,.388,.562],Y,.207,.111,charcoal,10,.178);
      if(full) {
        for(const y of [.714,1.287])dial(p,[s*1.388,y,.562],Y,.154,.069,bronze,18);
        dial(p,[s*1.388,.323,.562],Y,.204,.058,rubber,10);
        dial(p,[s*1.388,1.355,.562],X,.115,.302,steel,16);
        bolt(p,[s*1.557,1.355,.562],n,.051,bronze);
        cable(p,[[s*1.41,1.393,.588],[s*1.542,1.282,.632],[s*1.552,1.051,.634],[s*1.517,.888,.598]],.029,black);
      }
      const fairing=fin(p,charcoal,[[s*.896,1.109,.113,.03,.052],[s*1.056,1.116,.397,.112,.091],
        [s*1.136,1.327,.751,.116,.073],[s*1.149,1.523,1.056,.016,.021]],n);
      detailRail(p,fairing,8,gold,.008);
      if(full) {
        const {ink,stud}=marks(p,haunch);
        const j=s<0?13.59:7.41;
        ink([[2.887,5.192],[3.121,8.115],[3.163,13.49],[2.958,15.789]],iron,.008);
        ink([[4.61,5.853],[4.681,8.112],[4.874,13.266],[4.592,15.399]],iron,.005);
        for(let a=0;a<3;a++){
          ink([[3.26+a*.163,j],[3.462+a*.163,j+s*.82]],s<0?red:iron,.018,.012);
          stud(4.243+a*.098,j,.013);
        }
        const slot=group(p,[s*1.412,1.489,-.362]);
        vent(slot,s,O,.094,3,.592,.058);
        cable(p,[[s*1.076,1.404,.139],[s*1.184,1.281,.272],[s*1.224,.803,.573],
          [s*1.236,.526,.651],[s*1.004,.468,.749],[s*.726,.51,.811]],.035,black);
        actuator(p,[s*1.094,.595,.52],[s*1.187,1.421,.806],.046);
        dial(p,[s*1.08,.789,.568],X,.116,.206,iron,18);
        bolt(p,[s*1.203,.783,.563],n,.048,bronze);
        shell(p,iron,[[-2.219,1.416,.114,.036,s*.726],[-1.906,1.648,.216,.096,s*.777],[-.731,1.59,.117,.072,s*.68]]);
        cable(p,[[s*.577,1.41,-2.176],[s*.696,1.766,-1.998],[s*.748,1.815,-1.396],[s*.556,1.592,-.849]],.041,iron);
      }
    }
    // Recovery gear, cooling turbines and illuminated tow sockets remain
    // accessible behind the arm's rotating plinth.
    shell(p,tungsten,[[-2.427,1.486,.669,.063],[-2.098,1.532,.816,.136],[-1.628,1.577,.761,.122],
      [-1.127,1.541,.578,.085]]);
    const rear=group(p,[0,0,-2.413],[0,pi,0]);
    for(const s of sides) {
      dial(rear,[s*.682,.893,0],Z,.238,.371,iron,34,.19);
      dial(rear,[s*.682,.893,.195],Z,.161,.023,cavity,28);
      if(full) {
        ring(rear,[s*.682,.893,.217],Z,.17,.019,nickel,34);
        ring(rear,[s*.682,.893,.215],Z,.102,.011,ember,26);
        rotor(group(rear,[s*.583,1.798,-.73],[0,-pi/2,0]),O,1,.223,.297,iron,true);
        glow(rear,[s*.483,1.323,.033],.546,.035,ember);
        cable(rear,[[s*1.103,.787,-.181],[s*1.102,1.229,-.03],[s*.806,1.457,.034],
          [s*.724,1.626,-.141],[s*.62,1.642,-.438]],.029,bronze);
      }
    }
    if(full) {
      grille(rear,[0,1.003,.106],X,Y,.674,.34,6);
      bar(rear,[-.718,.512,-.084],[.718,.512,-.084],.137,.139,iron);
      bar(rear,[-.694,.497,.129],[.694,.497,.129],.077,.098,steel);
      // A cable spool in the shadow of the boom can pay out through the
      // rear fairlead without crossing the cooling fans.
      const reel=group(rear,[0,1.799,-.392]);
      dial(reel,O,X,.129,.691,black,20);
      for(let j=0;j<15;j++)ring(reel,[j*.037-.259,0,0],X,.142,.018,steel,15);
      for(const s of sides){
        dial(reel,[s*.311,0,0],X,.205,.055,iron,22);
        dial(reel,[s*.349,0,0],X,.141,.033,bronze,16);
        bar(reel,[s*.376,-.239,.068],[s*.376,.094,-.024],.094,.083,brushedIron);
        bolt(reel,[s*.426,.006,.002],mul(X,s),.044,black);
        bar(rear,[s*.736,.525,-.284],[s*.722,.519,.182],.083,.095,charcoal);
      }
      shaft(reel,[-.369,.008,.224],[.369,.008,.224],.026,nickel,12);
      cable(reel,[[-.201,.094,.104],[-.194,.056,.222],[-.138,-.113,.282],[-.012,-.194,.427]],.019,steel);
      for(let j=-3;j<=3;j++)
        bar(rear,[j*.206,.479,-.467],[j*.193,.384,.125],.046,.202,charcoal);
    }
    gantryArm(p,F);
  }
  function gantryArm(p,F) {
    const {rotor,shell,fin,actuator,vent}=F;
    // The manipulator folds back over the cooling banks, then forward past
    // the prow. Its parallel hydraulic return leaves the sightline open.
    const A=[0,2.064,-.417],B=[0,3.158,-1.428],
      C=[0,3.757,.731],D=[0,3.211,2.299],E=[0,2.494,2.864];
    dial(p,[0,1.664,-.459],Y,.801,.223,black,40,.741);
    dial(p,[0,1.799,-.459],Y,.756,.123,iron,40);
    dial(p,[0,1.928,-.459],Y,.711,.171,brushedIron,32,.571);
    if(full) {
      ring(p,[0,1.781,-.459],Y,.724,.037,bronze,34);
      rivetCircle(p,[0,1.874,-.459],X,mul(Z,-1),.701,21,.021,nickel);
      for(let j=0;j<28;j++){
        const tile=group(p,[0,1.683,-.459],[0,j*pi/14,0]);
        block(tile,[0,.022,.784],[.091,.107,.068],j%5?iron:steel,0);
      }
    }
    for(const [a,b,r] of [[A,B,.307],[B,C,.247],[C,D,.174],[D,E,.149]]) {
      const L=mag(sub(b,a)),rail=along(p,a,b);
      shaft(p,a,b,r,charcoal,20);
      if(full) {
        for(const s of sides) {
          shaft(rail,[s*r*.84,-r*.62,L*.074],[s*r*.82,-r*.67,L*.943],r*.323,steel,14);
          bar(rail,[s*r*.723,r*.764,L*.12],[s*r*.812,r*.722,L*.928],r*.339,r*.337,iron,.236);
        }
        for(let j=0;j<4;j++)band(p,a,b,.15+j*.205,.181+j*.205,r*1.13,j===1?bronze:iron,20);
      }
    }
    for(const s of sides) {
      const n=mul(X,s);
      for(const [pt,r,w] of [[A,.324,.421],[B,.291,.391],[C,.257,.334],[D,.211,.269],[E,.223,.211]]) {
        rotor(p,at(pt,X,s*w*.579),s,r,w,brushedIron,pt===B||pt===E);
      }
      // Twin box-section spars with an armored spine. The piston rod passes
      // through a clevis in the cheek, with steel tie bars under the boom.
      flank(p,s,.276,2.498,-.897,[[-.719,.517],[-.477,.789],[-.123,.641],[.576,-.169],
        [.621,-.429],[.357,-.574],[.047,-.306],[-.526,.162]],.209,tungsten,.025);
      flank(p,s,.394,2.552,-.959,[[-.46,.486],[-.273,.501],[.346,-.027],[.436,-.238],
        [.289,-.331],[-.421,.214]],.054,iron,.016);
      flank(p,s,.234,3.308,-.384,[[-1.038,.138],[-.837,.347],[-.432,.398],[.711,.612],
        [1.051,.49],[1.094,.218],[.429,.074],[-.641,-.209],[-.963,-.16]],.169,brushedIron,.027);
      flank(p,s,.331,3.375,-.433,[[-.723,.117],[-.607,.253],[.567,.465],[.783,.352],
        [.727,.169],[-.317,-.103],[-.667,-.127]],.068,iron,.018);
      flank(p,s,.259,3.693,.767,[[-.468,.139],[-.129,.289],[.229,.17],[.473,.012],
        [.369,-.224],[-.097,-.283],[-.418,-.222]],.152,tungsten,.019);
      flank(p,s,.198,3.504,1.572,[[-.689,.201],[-.514,.34],[.198,.151],[.711,-.102],
        [.739,-.287],[.536,-.343],[-.281,-.117],[-.609,.037]],.141,brushedIron,.017);
      flank(p,s,.179,2.909,2.544,[[-.394,.311],[-.176,.446],[.129,.142],[.392,-.152],
        [.291,-.384],[.023,-.317],[-.221,.014]],.129,iron,.021);
      dial(p,[s*.447,1.958,-.904],X,.121,.204,iron,18);
      dial(p,[s*.411,2.186,-.211],X,.124,.173,iron,18);
      actuator(p,[s*.492,1.974,-.918],[s*.463,3.148,-1.391],.102);
      actuator(p,[s*.438,2.227,-.181],[s*.397,3.529,.682],.101);
      actuator(p,[s*.278,3.43,.795],[s*.269,3.032,2.192],.071);
      actuator(p,[s*.264,3.079,2.214],[s*.239,2.394,2.766],.061);
      if(full) {
        bar(p,[s*.349,1.806,-.857],[s*.501,1.981,-.932],.153,.158,brushedIron);
        bar(p,[s*.349,2.057,-.389],[s*.404,2.276,-.198],.157,.16,brushedIron);
        const seat=(pt,r)=>{dial(p,pt,X,r,.145,iron,18);bolt(p,at(pt,n,.084),n,r*.427,bronze);};
        for(const [q,r] of [[[s*.464,2.227,-.181],.116],[[s*.392,3.531,.682],.114],
          [[s*.496,1.984,-.909],.111],[[s*.284,3.429,.787],.094],[[s*.28,3.031,2.184],.084],
          [[s*.247,2.393,2.77],.083]])seat(q,r);
        const edge=group(p,[s*.371,3.475,-.437],[0,s*pi/2,0]);
        const stencil=group(edge,O,[0,0,-s*.212]);
        caution(stencil,O,X,Y,.719,.098,8);
        vent(p,s,[s*.284,3.468,1.641],.301,3,.519,.043);
        for(let j=0;j<5;j++){
          const u=j/4;
          const z=-1.051+u*1.289,y=3.158+u*.349;
          dial(p,[s*.352,y,z],X,.048,.068,black,10);
          bolt(p,[s*.39,y,z],n,.026,steel);
        }
        for(let j=0;j<3;j++) {
          const x=s*(.095+j*.088);
          cable(p,[[x,1.861,-.735],[x+.113*s,2.137,-1.202],[x+.098*s,2.64,-1.426],
            [x,3.181,-1.793],[x,3.518,-1.436],[x,3.761,-.341],[x,3.965,.298],
            [x,4.057,.761],[x*.82,3.924,1.234],[x*.77,3.671,1.923],[x*.76,3.464,2.401],
            [x*.741,3.098,2.881],[x*.778,2.693,2.996]],j===0?.049:.041,j===1?iron:black);
        }
        cable(p,[[s*.195,2.894,2.446],[s*.349,2.667,2.442],[s*.344,2.538,2.688],
          [s*.274,2.276,2.836],[s*.197,2.142,2.837]],.028,bronze);
      }
    }
    shell(p,iron,[[-1.677,3.181,.207,.162],[-1.474,3.353,.356,.168],
      [-1.113,3.481,.33,.114],[-.491,3.571,.262,.096]]);
    if(full)for(const [z,y,a,w] of [[-1.161,3.61,-.208,.742],[-.487,3.761,-.253,.719],
      [.168,3.936,-.259,.698],[.653,4.078,-.069,.691],[1.323,3.92,.364,.591],[2.067,3.624,.331,.528]]){
      const mount=group(p,[0,y,z],[a,0,0]);
      block(mount,O,[w,.088,.106],steel,.17);
      for(const s of sides){
        block(mount,[s*(w*.5-.04),-.099,0],[.068,.191,.104],iron,.141);
        bolt(mount,[s*(w*.5-.049),.05,0],Y,.029,black);
      }
    }
    // Opposed salvage jaws, toothed on their inner faces, close around the
    // retractable plasma lance. The rotary coupler is visible below the wrist.
    const tool=group(p,E); tool.name='Gantry / retrieval jaws';
    dial(tool,[0,-.207,.041],Y,.287,.214,iron,26,.245);
    dial(tool,[0,-.332,.041],Y,.278,.116,brushedIron,22,.306);
    dial(tool,[0,-.431,.041],Y,.231,.153,black,24);
    if(full){
      ring(tool,[0,-.317,.041],Y,.281,.026,bronze,26);
      ring(tool,[0,-.416,.041],Y,.237,.016,red,24);
      rivetCircle(tool,[0,-.391,.041],X,Z,.256,12,.017,steel);
      scope(tool,[0,-.181,.271],.092,true);
    }
    for(const s of sides) {
      const arm=group(tool,[0,-.321,.056],[0,s*.271,0]);
      const a=[s*.142,0,0],b=[s*.382,-.231,.003],c=[s*.419,-.514,.033],d=[s*.227,-.922,.113];
      const jaw=fin(arm,tungsten,[[...b,.141,.116],[...c,.132,.124],
        [s*.369,-.689,.093,.116,.097],[...d,.031,.061]],Z);
      fin(arm,iron,[[...a,.098,.114],[s*.306,-.096,0,.113,.123],[...b,.093,.086]],Z);
      fin(arm,steel,[[s*.429,-.573,.118,.067,.056],[s*.357,-.748,.165,.073,.052],
        [s*.198,-.957,.179,.025,.039]],Z);
      actuator(arm,[s*.176,.061,-.118],[s*.442,-.394,-.097],.044);
      for(const pt of [a,b,c])dial(arm,pt,Z,.084,.287,iron,14);
      if(full) {
        F.detailRail(arm,jaw,3,black,.012);
        for(const pt of [a,b,c]){
          dial(arm,at(pt,Z,.157),Z,.068,.036,black,12);
          bolt(arm,at(pt,Z,.186),Z,.034,bronze);
        }
        for(let j=0;j<4;j++) {
          const pt=lerp(c,d,.276+j*.169);
          shaft(arm,at(pt,X,-s*.045),at(pt,X,-s*.153),.036,nickel,6,.01);
        }
        cable(arm,[a,[s*.33,.041,-.11],[s*.512,-.181,-.143],[s*.537,-.393,-.063],
          [s*.404,-.633,.021]],.021,black);
      }
    }
    dial(tool,[0,-.571,.082],Y,.142,.248,bronze,18);
    shaft(tool,[0,-.613,.082],[0,-1.071,.082],.096,steel,14,.019);
    if(full){
      for(let j=0;j<5;j++)dial(tool,[0,-.46-j*.044,.082],Y,.153-j*.008,.025,iron,20);
      ring(tool,[0,-.725,.082],Y,.087,.012,hotRed);
      shaft(tool,[0,-.938,.082],[0,-1.076,.082],.046,ember,12,.014);
    }
  }

  function drill(g,a,b) {
    const p=along(g,a,b),size=mag(sub(b,a))/3.2
    p.scale.setScalar(size)
    // Opposed scrolls carry two continuous carbide cutters down the entire
    // length of the tapered torque shaft. The drive cage stays with the wrist.
    shaft(p,[0,0,-.23],[0,0,1.27],.307,charcoal,32,.399)
    shaft(p,[0,0,1.17],[0,0,3.2],.376,iron,48,.007)
    dial(p,[0,0,.241],Z,.477,.171,ochre,36,.502)
    dial(p,[0,0,1.035],Z,.494,.159,steel,36,.477)
    dial(p,[0,0,1.156],Z,.432,.117,bronze,36,.408)
    for(const s of sides){
      const steps=full?115:18,slices=[]
      for(let i=0;i<=steps;i++){
        const t=i/steps,angle=2*pi*(1.334*t+.593*t*t)+(s<0?pi:0),z=1.206+1.93*t
        const c=Math.cos(angle),q=Math.sin(angle)
        const r=.371-.351*t,h=(.249*(1-t)+.009)*Math.min(1,17*t+.35)
        const pt=(u,v)=>[c*(r+u*h),q*(r+u*h),z+v*h]
        slices.push([pt(-.17,-.43),pt(.73,-.36),pt(1,-.22),pt(.94,.019),pt(-.17,.65)])
      }
      for(const j of [0,1,2,3]){
        if(!full&&j===1)continue
        const points=[]
        for(let i=1;i<slices.length;i++){
          const A=slices[i-1],B=slices[i]
          const k=!full&&j===0?2:j+1
          points.push(...A[j],...B[j],...B[k],...A[j],...B[k],...A[k])
        }
        triangles(p,points,[charcoal,bronze,tungsten,nickel][j])
      }
      if(full){
        const guide=slices.map(r=>lerp(r[3],r[4],.08))
        mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(guide.map(vec)),115,.009,5,false),gold)
        triangles(p,[...slices[0][0],...slices[0][2],...slices[0][4],...slices[0][2],...slices[0][3],...slices[0][4]],steel)
      }
    }
    shaft(p,[0,0,3.003],[0,0,3.224],.07,nickel,12,.002)
    for(let i=0;i<6;i++){
      const q=group(p,O,[0,0,pi*i/3])
      jackBlade(q,[0,.316,-.017],[0,.449,.915],Y,.299,.108,i%2?tungsten:brushedIron,.096)
      if(!full)continue
      jackBlade(q,[0,.437,.164],[0,.56,.742],Y,.149,.04,i%2?brushedIron:ochre,.027)
      jackBlade(q,[0,.485,.339],[0,.583,.645],Y,.063,.019,cavity,.003)
      shaft(q,[.178,.305,.273],[.192,.345,1.013],.046,black,12)
      shaft(q,[.181,.337,.336],[.196,.378,.933],.023,steel,10)
      bolt(q,[0,.509,.268],Y,.021)
      for(let j=0;j<3;j++){
        const z=.659+j*.068
        plate(q,[0,.537,z],X,mul(Z,-1),[[-.074,0],[.043,0],[.07,.029],[-.063,.032]],.024,iron)
      }
      const catchPlate=group(q,[0,.441,1.027])
      plate(catchPlate,O,X,mul(Z,-1),[[-.096,-.116],[.096,-.116],[.121,.081],[0,.148],[-.121,.081]],.124,charcoal)
      bolt(q,[0,.511,1.032],Y,.032,nickel)
      shaft(q,[0,.497,.87],[0,.497,.912],.04,bronze,10)
    }
    if(!full)return
    for(const [z,r,w,m] of [[-.169,.356,.079,steel],[-.091,.389,.031,bronze],[.123,.435,.041,iron],
      [.321,.399,.046,steel],[.751,.417,.046,iron],[.922,.465,.064,cavity],[.943,.477,.031,hotRed],
      [1.108,.492,.042,iron],[1.134,.452,.044,nickel],[1.201,.443,.027,iron],[1.23,.392,.041,charcoal]]){
      dial(p,[0,0,z],Z,r,w,m,48)
      ring(p,[0,0,z+w*.48],Z,r,.009,m,32)
    }
    for(let i=0;i<18;i++){
      const q=group(p,O,[0,0,i*pi/9])
      jackBlade(q,[0,.412,1.128],[0,.329,1.367],Y,.089,.042,steel,.017)
      bolt(q,[0,.482,1.081],Y,.014)
    }
  }

  // Drawn composite sections. A blade is defined by the attachment line and
  // exposed surface normal, and can sweep across both its width and thickness.
  function jackBlade(parent,a,b,normal,w,h,m,arch=0,flare=0,tip=.69){
    const axis=unit(sub(b,a)),u=unit(cross(normal,axis)),v=cross(axis,u)
    const g=frame(parent,a,u,v),d=mag(sub(b,a))
    const sections=full?[[0,.72,0],[.103,.96,.55],[.257,1,.95],[.682,.986,.76],[.935,tip+.121,.218],[1,tip,0]]:
      [[0,.86,0],[.367,1,1],[1,tip,0]]
    const outline=full?[[-.486,-.216],[-.238,-.491],[.238,-.491],[.486,-.216],[.5,-.054],[.445,.083],[.207,.458],[.056,.571],[-.056,.571],[-.207,.458],[-.445,.083],[-.5,-.054]]:
      [[-.5,-.14],[0,-.5],[.5,-.14],[0,.53]]
    skin(g,sections.map(([t,k,l])=>outline.map(([x,y])=>[w*k*x+flare*l,h*k*y+arch*l,d*t])),m)
    return g
  }
  function jackShell(parent,m,rows,shape=.68){
    // Smooth full-length shell, broad flatter center with a tight turn at the edges.
    const n=full?20:6,positions=[],indices=[],pow=v=>Math.sign(v)*Math.abs(v)**shape
    for(let i=0;i<rows.length;i++){
      const [z,y,w,h,x=0]=rows[i]
      for(let j=0;j<n;j++){
        const a=j*2*pi/n
        positions.push(x+w*.5*pow(Math.cos(a)),y+h*.5*pow(Math.sin(a)),z)
        if(i){
          const lo=(i-1)*n+j,hi=(i-1)*n+(j+1)%n
          indices.push(lo,hi,hi+n,lo,hi+n,lo+n)
        }
      }
    }
    for(const k of [0,rows.length-1]){
      const start=positions.length/3
      positions.push(...positions.slice(k*n*3,(k+1)*n*3))
      for(let j=1;j<n-1;j++)indices.push(start,start+j+(k?0:1),start+j+(k?1:0))
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geometry.setIndex(indices);geometry.computeVertexNormals()
    return mesh(parent,geometry,m)
  }
  function jackRotor(parent,center,direction,r,fan=false){
    const g=along(parent,center,add(center,direction))
    g.scale.setScalar(r)
    shaft(g,[0,0,-.42],[0,0,.031],.847,iron,36,1)
    dial(g,[0,0,.07],Z,.839,.106,cavity,36)
    if(!full){
      if(fan){dial(g,[0,0,.09],Z,.76,.084,ember,8);dial(g,[0,0,.13],Z,.649,.055,iron,8)}
      dial(g,[0,0,.138],Z,.437,.124,fan?bronze:steel)
      return
    }
    for(const [radius,tube,forward,m] of [[.938,.067,.057,steel],[.84,.037,.113,bronze],[.703,.016,.127,fan?ember:nickel],
      [.377,.032,.218,nickel],[.286,.018,.251,gold]])ring(g,[0,0,forward],Z,radius,tube,m,fan?32:20)
    for(let j=0,n=fan?24:9;j<n;j++){
      const q=group(g,O,[0,0,j*2*pi/n])
      if(fan){
        const vane=[[.28,0,.181],[.717,-.169,.121],[.769,-.09,.141],[.311,.124,.252]]
        triangles(q,[...vane[0],...vane[1],...vane[2],...vane[0],...vane[2],...vane[3]],j%3===0?steel:iron)
      }else{
        plate(q,[0,0,.147],X,Y,[[.433,.034],[.743,-.074],[.69,.099],[.435,.154]],.061,j%3?iron:bronze)
      }
    }
    rivetCircle(g,[0,0,.093],X,Y,.904,fan?8:5,.032,iron)
    for(const [z,radius,h,m] of [[.166,.437,.141,iron],[.237,.313,.082,black],[.296,.223,.1,fan?steel:bronze]]){
      dial(g,[0,0,z],Z,radius,h,m,fan?28:18,radius*.944)
    }
    dial(g,[0,0,.361],Z,.157,.06,fan?iron:charcoal,8)
  }
  function jackDeck(p,m,z,d,shape,fix=0){
    return plate(p,[0,0,z],X,Y,shape,d,m,fix)
  }
  function jackLouvers(p,o,w,h,n,axis=Z){
    if(!full)return
    const q=along(p,o,add(o,axis))
    jackDeck(q,cavity,0,.034,rect(w,h,.166))
    for(let i=0;i<n;i++){
      const y=h*((i+.5)/n-.5),d=h/n
      const slat=group(q,[0,y,.017],[.52,0,0])
      jackDeck(slat,i%3===1?steel:iron,0,.038,rect(w*.849,d*.602,.224))
    }
  }
  function jackCasting(p,m,rows){
    const q=group(p,O,[-pi/2,0,0])
    return loft(q,rows.map(([height,z,w,d,c=.21])=>[height,-z,w,d,0,c]),m)
  }
  function jackFlank(p,m,x,d,outline,fix=0){
    return flank(p,1,x,0,0,outline,d,m,fix)
  }
  function jackCollar(p,a,b,rad){
    shaft(p,a,b,rad,iron,24,rad*.91)
    if(!full)return
    for(const [f,r,m] of [[.094,1.068,steel],[.191,1.061,black],[.287,1.07,bronze],[.389,1.026,black],[.699,1.001,steel],[.822,.998,black]]){
      band(p,a,b,f,f+.069,rad*r,m,22)
    }
  }
  function jackStripes(g,x,y,z,w,h,n,m=ochre){
    if(!full)return
    const q=group(g,[x,y,z])
    const d=w/n
    for(let i=0;i<n;i++){
      const a=d*i-w*.5
      jackDeck(q,m,.003,.011,[[a,-h*.5],[a+.49*d,-h*.5],[a+d,h*.5],[a+.51*d,h*.5]])
    }
  }

  // Re-cut a shield blank around torn elliptical pockets. The bevel and rear
  // face survive intact. Damage has real depth and an exposed cut-metal lip.
  function jackBreach(p,m,z,d,outline,scars) {
    const blank=jackDeck(p,m,z,d,outline)
    if(!full)return
    const mesh=blank.children[0],src=mesh.geometry.attributes.position.array,body=[]
    const center=mul(outline.reduce(add,[0,0]),1/outline.length)
    const outer=outline.map(pt=>new T.Vector2(...lerp(pt,center,.031)))
    const holes=scars.map(([x,y,w,h,roll],k)=>{
      const n=15
      function loop(f,offset){
        return Array.from({length:n},(_,i)=>{
          const angle=2*pi*i/n
          const r=f*(.93+.119*Math.sin(3.74*i+k*7)+.072*Math.cos(5.132*i+3.7*k))
          const px=w*Math.cos(angle)*r,py=h*Math.sin(angle)*r
          return [x+px*Math.cos(roll)-py*Math.sin(roll),y+px*Math.sin(roll)+py*Math.cos(roll),d*.5+offset]
        })
      }
      const rim=loop(1,0),burr=loop(.81,.011),edge=loop(.689,.005),pit=loop(.416,-Math.min(d*.62,h))
      skin(blank,[rim,burr],iron,false)
      skin(blank,[burr,edge],nickel,false)
      skin(blank,[edge,pit],black,false)
      const soot=[]
      for(let i=1;i<n-1;i++)soot.push(...pit[0],...pit[i],...pit[i+1])
      triangles(blank,soot,cavity)
      return rim.map(([u,v])=>new T.Vector2(u,v))
    })
    for(let i=0;i<src.length;i+=9){
      const front=[2,5,8].every(j=>Math.abs(src[i+j]-d*.5)<1e-6)
      if(!front)body.push(...src.slice(i,i+9))
    }
    const cuts=T.ShapeUtils.triangulateShape(outer,holes)
    const vertices=[...outer,...holes.flat()]
    for(const tri of cuts)for(const i of tri)body.push(vertices[i].x,vertices[i].y,d*.5)
    mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(body,3))
    mesh.geometry.deleteAttribute('normal')
    smoothHardSurface(mesh.geometry)
  }

  function riotShield(g,o) {
    // Siege door. The two return plates wrap the face and protect a moving
    // thrust shoe. Four replaceable breaching teeth dig into the ground.
    const p=group(g,o,[-.16,-.358,-.144])
    const silhouette=[[-.994,1.318],[-.731,1.761],[.643,1.743],[.992,1.377],[1.039,.52],[.919,-1.168],
      [.705,-1.702],[.463,-1.847],[-.461,-1.847],[-.777,-1.573],[-1.018,-.483]]
    jackDeck(p,charcoal,.008,.296,silhouette)
    jackDeck(p,brushedIron,.138,.172,silhouette.map(([x,y])=>[x*.946,y*.969]))
    jackDeck(p,black,.234,.085,[[-.713,.317],[-.731,1.053],[-.448,1.508],[.533,1.491],[.734,1.078],[.694,.303],[.48,.116],[-.499,.107]])
    jackBreach(p,tungsten,.323,.173,[[-.654,.852],[-.439,1.495],[.423,1.504],[.681,.924],[.596,.781],[.369,.668],[-.441,.679]],[
      [-.369,1.124,.076,.058,.347],[-.421,.95,.044,.049,.233],[.371,1.261,.104,.015,-.44],
      [.323,1.331,.082,.016,-.453],[-.083,.767,.238,.014,.103],
    ])
    jackDeck(p,iron,.296,.117,[[-.671,-.657],[-.538,.213],[.558,.213],[.662,-.661],[.452,-1.393],[-.446,-1.469]])
    jackBreach(p,tungsten,.362,.094,[[-.608,-.688],[-.479,.183],[.501,.186],[.601,-.671],[.349,-1.259],[-.397,-1.254]],[
      [-.126,-.117,.342,.032,.34],[.143,-.109,.153,.011,.37],[-.121,-.188,.189,.008,.31],
      [-.368,-.673,.094,.088,.03],[-.306,-.812,.054,.051,.06],[-.42,-.844,.031,.027,.42],
      [.344,-.459,.177,.019,-.317],[.414,-.532,.102,.012,-.309],[.229,-1.132,.096,.014,.178],
    ])
    jackDeck(p,black,.414,.035,[[-.606,-.57],[-.58,-.317],[.571,-.104],[.599,-.361]])
    jackDeck(p,steel,.293,.145,[[-.613,-1.288],[.632,-1.288],[.509,-1.594],[.354,-1.709],[-.439,-1.692]])
    dial(p,[0,.218,-.193],Z,.447,.31,iron,28)
    for(const s of sides){
      const q=group(p);q.scale.x=s
      jackDeck(q,tungsten,.224,.211,[[.468,1.582],[.627,1.684],[.967,1.328],[.997,.618],[.855,.243],[.689,.349],[.767,1.012]])
      jackDeck(q,iron,.231,.262,[[.603,.061],[.848,.318],[.981,.223],[.852,-1.176],[.581,-1.551],[.468,-1.194]])
      jackDeck(q,brushedIron,.343,.121,[[.717,.04],[.842,.173],[.936,.161],[.802,-1.064],[.581,-1.347],[.566,-1.106]])
      for(const x of [.193,.511]){
        const tooth=group(q,[x,x>.3?-1.623:-1.707,.118])
        jackDeck(tooth,iron,0,.449,[[-.12,.131],[.119,.131],[.126,-.13],[.069,-.266],[-.062,-.273],[-.126,-.104]])
        if(!full)continue
        jackDeck(tooth,nickel,.22,.022,[[-.123,-.039],[.123,-.039],[.077,-.25],[-.058,-.255]])
        bolt(tooth,[0,.038,.234],Z,.043)
      }
      if(!full)continue
      jackDeck(q,steel,.407,.037,[[.735,-.138],[.864,-.076],[.74,-.961],[.611,-1.141]])
      jackDeck(q,red,.433,.027,[[.729,-.533],[.817,-.458],[.773,-.762],[.666,-.815]])
      jackDeck(q,red,.337,.043,[[.464,1.589],[.607,1.654],[.926,1.302],[.741,1.166]])
      jackDeck(q,iron,.366,.062,[[.779,1.033],[.943,1.151],[.94,.707],[.81,.602]])
      for(let i=0;i<3;i++)bolt(q,[.856,.734+i*.125,.407],Z,.036,nickel)
      for(const [x,y,z] of [[.424,1.201,.412],[.566,.897,.412],[.428,.042,.411],[.314,-1.092,.41],[.837,.045,.409]])bolt(q,[x,y,z],Z,.031,steel)
      ram(q,[.118,.204,-.28],[.656,1.029,-.182],.083,steel,.547)
      ram(q,[.091,.071,-.248],[.514,-1.224,-.123],.071,iron,.432)
      jackDeck(q,iron,-.15,.112,[[.604,1.413],[.848,1.223],[.723,-1.022],[.509,-1.367],[.441,-1.303],[.596,-.888]],.028)
      jackFlank(q,steel,.966,.097,[[.076,.093],[.03,.563],[-.196,.473],[-.201,-.804],[.141,-.81],[.227,-.634]])
      tubeGuard(q)
    }
    jackDeck(p,cavity,.337,.061,[[-.683,.488],[-.431,.629],[.482,.621],[.681,.491],[.624,.262],[-.581,.272]])
    jackDeck(p,glass,.371,.032,[[-.51,.439],[-.409,.52],[.429,.508],[.491,.443],[.339,.409],[-.449,.412]])
    for(let i=0;i<6;i++){
      const x=-.585+i*.188,y=-.552+(x+.612)*.179
      jackDeck(p,ochre,.442,.012,[[x,y],[x+.098,y+.018],[x+.184,y+.258],[x+.079,y+.241]])
    }
    if(!full)return
    jackDeck(p,black,.42,.035,[[-.388,.889],[-.26,1.251],[.253,1.251],[.421,.91],[.251,.822],[-.219,.822]])
    jackStripes(p,0,1.049,.445,.521,.277,3,steel)
    for(const s of sides){
      shaft(p,[s*.691,.372,.358],[s*.576,.342,.426],.045,bronze,12)
      for(let i=0;i<2;i++)bar(p,[s*(.278+i*.139),.35,.381],[s*(.319+i*.15),.58,.388],.044,.048,iron)
      bolt(p,[s*.413,-1.451,.371],Z,.042,iron)
    }
    for(let i=0;i<8;i++){
      const x=-.226+i*.053+(i>=4?.057:0),y=1.371+.01*Math.cos(i*2.16)
      shaft(p,[x,y-.039,.414],[x+.019,y+.043,.414],.008,nickel,6,.005)
    }
    shaft(p,[-.242,1.344,.42],[-.037,1.398,.42],.007,nickel,6)
    jackDeck(p,cavity,.436,.069,[[.397,-.728],[.364,-1.026],[-.136,-1.033],[-.237,-.816],[-.181,-.71]])
    for(let i=0;i<9;i++) {
      const x=-.151+i*.058
      shaft(p,[x,-.779,.476],[x+.066,-.993,.476],.011,i===1||i===2?hotRed:i===3||i===4?vermilion:bronze,8)
    }
    for(let i=0;i<5;i++){
      const y=-.764-.052*i
      const warp=(i===1?.047:i===2?-.039:0)
      shaft(p,[-.153+.016*i,y+warp,.504],[.333,y,.493],.019,steel,8)
    }
    for(let i=0;i<3;i++){
      const x=-.21+.073*i
      jackDeck(p,steel,.394,.044,[[x,.387],[x+.012,.521],[x+.033,.509],[x+.034,.394]])
    }
    jackLouvers(p,[0,-.788,-.166],.659,.416,5,mul(Z,-1))
    function tubeGuard(q){
      cable(q,[[.237,.487,-.279],[.412,.317,-.297],[.49,-.203,-.317],[.292,-.62,-.16]],.035,rubber)
      cable(q,[[.772,.429,.281],[.893,.538,.371],[.967,.733,.254],[.99,.893,.168]],.03,iron)
    }
  }
  // Tension bundles and detachable steel clips between the main servo rams.
  // Connect the ends on their own articulated side of the joint.
  function jackHarness(p,points,r,n){
    if(!full)return
    const curve=new T.CatmullRomCurve3(points.map(vec))
    mesh(p,new T.TubeGeometry(curve,n*3,r,8,false),rubber)
    for(let i=0;i<n;i++){
      const a=curve.getPoint((i+.13)/n).toArray(),b=curve.getPoint((i+.79)/n).toArray()
      shaft(p,a,b,r*1.13,iron,9,r*1.13,true)
      if(i%3===1)band(p,a,b,.245,.482,r*1.17,bronze,9,r*1.17)
    }
  }
  function jackLeg(s) {
    const near=s<0,hip=[.516*s,2.907,-.157],knee=near?[-1.026,1.676,.154]:[1.007,1.506,.922]
    const ankle=near?[-1.164,.381,-.896]:[1.239,.381,.293]
    const leg=rig(root,near?'legL':'legR',hip)
    const upper=along(leg,hip,knee),lower=along(leg,knee,ankle),u=mag(sub(knee,hip)),l=mag(sub(ankle,knee))
    const shoe=group(leg,[ankle[0],0,ankle[2]],[0,near?-.473:.336,0])
    jackCasting(shoe,rubber,[[0,.116,.771,1.32],[.061,.116,.879,1.427],[.174,.106,.861,1.402]])
    jackShell(shoe,iron,[[-.58,.184,.564,.187],[-.341,.241,.826,.354],[.204,.264,.897,.357],[.743,.197,.784,.227],[.938,.153,.516,.132]],.49)
    jackShell(shoe,tungsten,[[.037,.303,.491,.193],[.282,.362,.811,.347],[.774,.251,.797,.27],[.924,.211,.569,.169]],.41)
    jackRotor(shoe,[s*.355,.371,-.057],mul(X,s),.236)
    if(full){
      jackBlade(shoe,[0,.498,.21],[0,.281,.894],Y,.252,.117,brushedIron,.03)
      for(const q of sides){
        const heel=group(shoe);heel.scale.x=q
        jackFlank(heel,brushedIron,.394,.133,[[-.59,.084],[-.56,.381],[-.216,.487],[-.091,.277],[-.121,.082]])
        jackFlank(heel,steel,.392,.122,[[.153,.197],[.201,.353],[.41,.448],[.691,.328],[.831,.163],[.54,.088]])
        for(const z of [.298,.638])bolt(heel,[.459,.239,z],X,.038)
        for(let i=0;i<9;i++)block(heel,[.391,.091,-.441+.143*i],[.154,.153,.089],tread,.232)
        shaft(heel,[.189,.383,-.091],[.207,.346,-.529],.061,iron,14)
        jackDeck(heel,steel,.921,.088,[[.147,.117],[.169,.277],[.294,.273],[.323,.121]])
        bolt(heel,[.233,.188,.972],Z,.026)
      }
      jackLouvers(shoe,[0,.196,.946],.276,.094,3)
    }
    jackCollar(upper,O,[0,0,u],.311)
    jackShell(upper,iron,[[.091,0,.501,.486],[u*.313,.048,.772,.659],[u*.676,.041,.644,.612],[u*.912,.021,.507,.398]])
    jackBlade(upper,[0,.239,.164],[0,.198,u*.837],Y,.731,.37,tungsten,.133)
    for(const q of sides){
      const flank=group(upper);flank.scale.x=q
      jackFlank(flank,q===s?tungsten:brushedIron,.337,.206,[[.137,-.148],[.202,.237],[.39,.299],[u*.734,.171],
        [u*.799,-.042],[u*.674,-.268],[u*.343,-.263]])
      if(!full)continue
      jackFlank(flank,iron,.437,.079,[[.259,-.087],[.26,.117],[u*.632,.021],[u*.662,-.104],[.518,-.179]])
      jackFlank(flank,q===s?red:steel,.481,.021,[[.433,.068],[.624,.025],[.591,-.126],[.423,-.097]])
      ram(flank,[.219,-.311,.203],[.207,-.173,u-.04],.091,steel,.436)
      ram(flank,[.293,.091,u*.527],[.223,.069,u*.941],.066,bronze,.571)
      for(const [z,y] of [[.292,-.141],[.358,.184],[u*.698,.091]])bolt(flank,[.441,y,z],X,.027)
    }
    jackBlade(upper,[0,.513,.412],[0,.393,u*.731],Y,.27,.119,iron,.046)
    if(full){
      const tension=group(upper);tension.scale.x=s
      // Braided return line well forward of the hot knee actuator. The two
      // crossed rams share a pair of saddles under the thigh armor.
      for(let i=0;i<2;i++){
        const x=.147+i*.077
        cable(tension,[[x,.29,.127],[x+.062,.486,.292],[x+.102,.587,.522],[x+.148,.367,u*.615],[x+.052,.212,u*.845]],.034,i===0?charcoal:black)
      }
      jackHarness(tension,[[.157,.289,.127],[.197,.567,.337],[.211,.602,.487],[.248,.469,u*.622],[.201,.206,u*.858]],.036,9)
      ram(tension,[.517,-.205,.287],[.561,.15,u*.761],.071,black,.451)
      ram(tension,[.462,.183,.218],[.428,-.186,u*.793],.071,steel,.409)
      for(const a of [[.407,.183,.218],[.484,.149,u*.762],[.391,-.174,u*.788],[.434,-.204,.287]]){
        dial(tension,a,X,.092,.242,iron,12)
        bolt(tension,at(a,X,.127),X,.042)
      }
      const kneeBand=group(tension,[0,.524,u*.526],[-.223,0,0])
      jackDeck(kneeBand,brushedIron,0,0.099,rect(.544,.117,.217))
      for(const x of [-.208,.198])bolt(kneeBand,[x,0,.056],Z,.034,steel)
      cable(upper,[[s*.27,-.182,.082],[s*.416,-.34,.294],[s*.436,-.317,u*.65],[s*.306,-.198,u*.862]],.047,black)
      jackRotor(leg,add(knee,[-s*.312,0,0]),mul(X,-s),.22)
    }
    dial(leg,knee,X,.297,.706,black,28)
    jackRotor(leg,add(knee,[s*.354,0,0]),mul(X,s),.302)
    shaft(lower,O,[0,0,l],.244,charcoal,24,.191)
    jackShell(lower,iron,[[.1,0,.49,.488],[l*.288,-.046,.739,.682],[l*.619,-.041,.621,.561],[l*.907,0,.412,.43]])
    jackBlade(lower,[0,.216,.239],[0,.161,l*.973],Y,.698,.41,brushedIron,.122)
    // The knee stop is a broad wedge integral to the shin's leading edge.
    jackShell(lower,tungsten,[[-.34,.289,.427,.184],[-.251,.337,.695,.349],[.148,.354,.768,.401],[.378,.296,.594,.261]],.43)
    jackBlade(lower,[0,.24,l*.717],[0,.381,l*1.082],Y,.736,.244,tungsten,.064)
    jackShell(lower,charcoal,[[.146,-.211,.51,.364],[.396,-.297,.592,.483],[l*.61,-.236,.441,.353]])
    for(const q of sides){
      const flap=group(lower);flap.scale.x=q
      jackFlank(flap,tungsten,.307,.224,[[.177,.306],[l*.338,.371],[l*.769,.1],[l*.696,-.221],[l*.361,-.373],[l*.183,-.128]])
      jackFlank(flap,brushedIron,.262,.204,[[l*.677,.137],[l*.771,.268],[l*.951,.173],[l*1.012,-.032],[l*.822,-.198],[l*.688,-.134]])
      if(!full)continue
      jackFlank(flap,iron,.426,.088,[[l*.283,.128],[l*.422,.215],[l*.627,.079],[l*.58,-.161],[l*.321,-.227]])
      jackFlank(flap,red,.474,.021,[[l*.337,.087],[l*.502,.117],[l*.534,-.034],[l*.336,-.076]])
      for(let i=0;i<4;i++)shaft(flap,[.492,.048,l*(.351+.044*i)],[.492,-.041,l*(.363+.044*i)],.018,steel,8)
      ram(flap,[.246,-.272,.128],[.192,-.131,l*.941],.085,iron,.584)
      shaft(flap,[.194,-.214,.259],[.195,-.206,l*.882],.054,bronze,16)
      shaft(flap,[.281,.302,l*.263],[.218,.291,l*.806],.064,black,14,.047)
      for(const [z,y] of [[l*.277,.191],[l*.664,.057],[l*.443,-.25]])bolt(flap,[.421,y,z],X,.028,iron)
      jackFlank(flap,iron,.382,.089,[[-.131,.25],[-.067,.476],[.191,.393],[.237,.209],[.065,.11]])
      bolt(flap,[.434,.318,.021],X,.047)
      ram(flap,[.328,.306,.116],[.265,.332,l*.736],.064,steel,.539)
      dial(flap,[.298,.336,l*.702],X,.083,.171,black,14)
      bolt(flap,[.392,.336,l*.702],X,.041)
      for(let j=0;j<2;j++){
        const z=l*(.387+j*.156)
        jackFlank(flap,steel,.33,.139,[[z-.05,.296],[z+.05,.231],[z+.056,.369],[z+.021,.42],[z-.062,.393]])
        bolt(flap,[.404,.321,z],X,.032,charcoal)
      }
    }
    if(!full)return
    const front=group(lower,[0,.538,-.051],[pi*-.5,0,0])
    jackDeck(front,steel,0,.088,[[-.316,.196],[.293,.217],[.342,.047],[.199,-.176],[-.217,-.176],[-.341,.02]])
    jackDeck(front,black,.042,.032,rect(.466,.186,.16))
    jackStripes(front,0,.009,.06,.416,.13,4)
    for(const x of [-.263,.263])bolt(front,[x,.077,.051],Z,.023)
    jackLouvers(lower,[0,.537,l*.426],.347,.268,4,Y)
    jackBlade(lower,[0,.446,l*.731],[0,.493,l*1.03],Y,.181,.074,steel,.028)
    jackLouvers(lower,[0,-.504,l*.296],.267,.25,4,mul(Y,-1))
    for(let i=0;i<4;i++){
      const z=.291+i*.103
      shaft(lower,[-.167,-.516+.031*i,z],[.167,-.516+.031*i,z],.042,steel,12)
    }
  }

  function jackHead(p) {
    // An armored periscope is recessed between the raised blast cheeks. The
    // narrow firing slit runs through a black sensor hood above the respirator.
    const h=group(p,[-.014,4.972,.805],[.079,-.226,-.021])
    jackShell(h,iron,[[-.421,.023,.608,.511],[-.223,.062,.938,.794],[.179,.035,.946,.692],[.488,-.046,.751,.439]],.5)
    jackCasting(h,black,[[-.273,.138,.62,.711],[-.154,.191,.786,.795],[.128,.167,.883,.761]])
    jackDeck(h,cavity,.536,.108,[[-.451,.116],[.452,.116],[.353,-.089],[.19,-.147],[-.189,-.147],[-.381,-.119]])
    jackDeck(h,hotRed,.595,.035,[[-.313,.053],[.31,.052],[.213,-.012],[.107,-.025],[-.126,-.022],[-.29,-.003]])
    jackCasting(h,brushedIron,[[.071,.079,.972,1.133],[.129,.095,1.004,1.104],[.308,.028,.903,.912],[.412,-.087,.687,.535]])
    jackDeck(h,iron,.447,.128,[[-.278,-.093],[.286,-.093],[.206,-.331],[.089,-.424],[-.149,-.41],[-.274,-.307]])
    for(const s of sides){
      const q=group(h);q.scale.x=s
      jackFlank(q,tungsten,.404,.194,[[-.245,.256],[.108,.228],[.399,.14],[.458,.021],[.356,-.189],[.116,-.271],[-.324,-.175]])
      jackDeck(q,brushedIron,.485,.206,[[.193,-.103],[.377,-.036],[.459,-.072],[.388,-.269],[.233,-.378],[.156,-.328]])
      if(!full)continue
      jackDeck(q,iron,.601,.044,[[.04,.056],[.349,.081],[.401,.143],[.165,.191],[.046,.171]])
      bolt(q,[.233,.123,.621],Z,.019)
      jackFlank(q,iron,.491,.081,[[.209,.154],[.367,.096],[.337,-.083],[.184,-.156],[.069,-.063]])
      jackDeck(q,black,.585,.023,[[.248,-.173],[.369,-.096],[.333,-.22],[.214,-.308]])
      for(let i=0;i<3;i++)shaft(q,[.239+i*.039,-.244+i*.034,.601],[.259+i*.039,-.181+i*.028,.602],.012,nickel,8)
      dial(q,[.473,.016,-.018],X,.167,.159,charcoal,22)
      dial(q,[.556,.01,-.018],X,.111,.038,bronze,22)
      dial(q,[.589,.012,-.02],X,.072,.045,black,14)
      cable(q,[[.377,-.167,.289],[.482,-.294,.134],[.459,-.389,-.078],[.296,-.292,-.228]],.041,black)
      jackBlade(q,[.159,.411,-.309],[.218,.222,.416],Y,.141,.069,tungsten,.029)
    }
    if(!full){
      dial(h,[0,.007,.624],Z,.101,.071,cavity,8)
      predatorVisor(h,[0,-.007,.598],.94)
      return
    }
    const brow=group(h,[0,.153,.615],[-.477,0,0])
    jackDeck(brow,iron,.022,.077,[[-.422,.102],[-.241,.18],[.241,.18],[.44,.111],[.376,.015],[.118,-.066],[-.094,-.067],[-.391,.016]])
    jackDeck(brow,brushedIron,.056,.051,[[-.353,.084],[-.217,.166],[.034,.127],[.201,.154],[.371,.097],[.273,.021],[.016,-.029],[-.176,-.009]])
    for(const x of [-.28,.28])bolt(brow,[x,.089,.081],Z,.016,steel)
    for(let i=0;i<3;i++)shaft(brow,[-.132+.097*i,.072,.086],[-.09+.097*i,.111,.088],.012,black,8)
    dial(h,[0,0,.604],Z,.126,.033,black,24)
    ring(h,[0,.004,.631],Z,.101,.016,bronze,24)
    dial(h,[0,.003,.644],Z,.087,.028,cavity,28)
    ball(h,[0,.003,.67],[.065,.065,.03],glass,16)
    jackLouvers(h,[0,-.251,.511],.268,.204,5)
    jackBlade(h,[0,.429,-.226],[0,.211,.571],Y,.184,.079,iron,.052)
    for(const s of sides)jackBlade(h,[s*.229,.402,-.274],[s*.311,.236,.412],Y,.097,.086,steel,.054)
    predatorVisor(h,[0,-.007,.598],.94)
  }
  function jackArm(s){
    const near=s<0
    const shoulder=near?[-1.718,4.517,-.269]:[1.747,4.606,.108]
    const elbow=near?[-2.306,3.769,-.791]:[2.332,3.546,.126]
    const wrist=near?[-2.527,3.118,-.997]:[2.493,2.667,.788]
    const arm=rig(root,near?'armL':'armR',shoulder)
    const inboard=[s*.658,4.543,-.006]
    // Jackstay keeps its brutal tools, but a pair of raised blade plates
    // give the digger a fast, threatening battle-suit outline in the film.
    bladeSpine(root,[s*1.46,4.05,-.592],s,.84)
    sweptBlade(root,[s*.76,4.279,-.434],[s*2.17,4.684,-1.108],s,.294)
    jackCollar(root,inboard,shoulder,.366)
    dial(arm,elbow,X,.272,.711,charcoal,24)
    jackRotor(arm,add(elbow,[s*.364,0,0]),mul(X,s),.272)
    for(const [a,b,wide] of [[shoulder,elbow,false],[elbow,wrist,true]]){
      const girder=along(arm,a,b),l=mag(sub(b,a))
      shaft(girder,O,[0,0,l],.297,charcoal,22,.276)
      jackShell(girder,iron,[[.091,0,.493,.537],[l*.319,.017,.756,.722],[l*.681,.037,.634,.602],[l*.841,.026,.53,.513]])
      jackBlade(girder,[0,.231,.038],[0,.21,l*.856],Y,.674,.329,tungsten,.073)
      const flank=group(girder);flank.scale.x=s
      jackFlank(flank,brushedIron,.317,.217,[[.067,.044],[.219,.308],[l*.639,.209],[l*.853,-.004],[l*.619,-.211],[.177,-.299]])
      if(!full)continue
      jackFlank(flank,wide?red:iron,.419,.067,[[.178,.039],[.254,.144],[l*.574,.063],[l*.681,-.067],[.242,-.148]])
      jackBlade(girder,[-s*.251,.114,.102],[-s*.268,.033,l*.897],[-s,.131,0],.371,.224,brushedIron,.072)
      for(const q of sides){
        ram(girder,[q*.208,-.264,.074],[q*.232,-.222,l-.016],.092,steel,.422)
        shaft(girder,[q*.287,.151,.084],[q*.269,.124,l*.89],.048,bronze,16)
      }
      for(let i=0;i<3;i++)band(girder,O,[0,0,l],.694+i*.064,.721+i*.064,.319,i===0?bronze:iron,22)
      cable(girder,[[s*.231,-.173,.176],[s*.414,-.275,l*.439],[s*.386,-.262,l*.74],[s*.243,-.102,l*.865]],.044,black)
      jackLouvers(girder,[0,.475,l*.413],.472,.248,4,Y)
    }
    const pad=group(arm,shoulder,[.086,s*.059,-s*.108]);pad.scale.x=s
    // Staggered roof castings and a steel roll cage protect a shoulder blower.
    // The turbine runs diagonally to keep its intake clear of the breastwork.
    const blower=group(pad,[.315,-.068,.23],[.026,.961,.054])
    jackShell(blower,iron,[[-.872,.003,.861,.71],[-.491,.073,1.371,1.197],[.182,0,1.423,1.28],[.423,0,1.186,1.197]],.77)
    jackRotor(blower,[0,0,.462],Z,.547,true)
    jackCasting(pad,brushedIron,[[-.172,-.127,1.289,1.188],[.309,-.097,1.701,1.637],[.684,-.088,1.624,1.508],[.876,-.149,1.167,1.175]])
    jackDeck(pad,tungsten,.563,.216,[[-.72,.451],[-.542,.674],[.014,.713],[.25,.496],[.061,.091],[-.187,-.204],[-.549,-.296],[-.779,.147]])
    jackFlank(pad,tungsten,.781,.273,[[-.606,.518],[-.307,.654],[-.057,.361],[-.213,-.13],[-.493,-.341],[-.773,.062]])
    jackFlank(pad,brushedIron,.643,.34,[[-.589,-.093],[-.283,-.269],[.007,-.186],[.451,-.367],[.244,-.622],[-.409,-.615]])
    jackDeck(pad,red,.59,.169,[[-.671,.357],[-.152,.468],[-.097,.302],[-.551,.202]])
    const roof=group(pad,[0,.787,-.124],[-pi/2,0,0])
    jackDeck(roof,iron,.052,.1,rect(1.143,1.073,.176))
    jackDeck(roof,tungsten,.124,.082,rect(.912,.89,.144))
    if(!full)jackDeck(roof,charcoal,.177,.04,rect(.616,.495,.17))
    if(full){
      jackLouvers(roof,[0,-.017,.183],.619,.527,6)
      for(const x of [-.366,.366])for(const y of [-.304,.304])bolt(roof,[x,y,.169],Z,.032)
      jackDeck(pad,iron,.672,.051,[[-.54,.523],[-.214,.619],[.011,.544],[-.112,.429],[-.519,.367]])
      jackDeck(pad,cavity,.711,.024,[[-.474,.463],[-.149,.54],[-.182,.464],[-.436,.397]])
      jackDeck(pad,black,.679,.036,[[-.601,.248],[-.261,.201],[-.298,-.001],[-.512,-.088]])
      for(let i=0;i<4;i++)shaft(pad,[-.564+i*.072,.14,.698],[-.493+i*.06,-.007,.698],.021,steel,10)
      jackFlank(pad,red,.928,.021,[[-.649,.203],[-.476,.417],[-.284,.379],[-.506,.152]])
      for(const [z,y] of [[-.528,.442],[-.319,.047],[-.586,-.106]])bolt(pad,[.932,y,z],X,.04,steel)
      for(let i=0;i<5;i++){
        const q=group(blower,O,[0,0,i*2*pi/5+.16])
        jackBlade(q,[.521,0,.186],[.541,0,.543],X,.191,.11,steel,.035)
        bolt(q,[.521,0,.56],Z,.032)
      }
      for(const y of [-.177,.183]){
        shaft(blower,[-.502,y,.569],[.504,y,.569],.033,iron,14)
        for(const x of [-.46,.464])dial(blower,[x,y,.573],Z,.053,.105,steel,10)
      }
      for(const q of sides){
        ram(root,add(inboard,[0,-.17,q*.249]),add(shoulder,[0,-.116,q*.228]),.087,steel,.46)
        cable(root,[inboard,[s*.99,4.176,q*.29],[s*1.267,4.064,q*.278],[s*1.687,4.387,q*.104]],.067,rubber)
      }
      jackLouvers(pad,[-.106,.278,-.903],.531,.464,5,mul(Z,-1))
      cable(pad,[[.064,.798,-.573],[.197,.949,-.669],[.639,.943,-.489],[.761,.655,-.4]],.043,iron)
    }
    dial(arm,wrist,X,.215,.499,iron,22)
    if(near){
      drill(arm,wrist,[-3.067,.134,-.221])
      if(full)for(const q of sides){
        cable(arm,[add(wrist,[q*.217,.491,.01]),add(wrist,[q*.437,.221,-.214]),add(wrist,[q*.443,-.092,-.283]),add(wrist,[q*.328,-.351,-.116])],.054,black)
      }
    }else{
      shaft(arm,wrist,[2.524,2.669,1.294],.232,iron,24)
      riotShield(arm,[2.59,2.388,1.421])
    }
  }

  function jackstay(){
    const p=root
    // Each compression collar of the load-bearing spine seats between the
    // return cylinders. The ventral plates overlap as the spine closes.
    const axis=along(p,[0,2.831,-.153],[0,4.31,.128])
    shaft(axis,O,[0,0,1.423],.385,charcoal,26,.457)
    for(let i=0;i<(full?7:3);i++){
      const z=.069+i*(full?.159:.333),r=.375+.129*(z-.386)
      dial(axis,[0,0,z],Z,r,.137,iron,32,r+.098)
      if(full){
        dial(axis,[0,0,z+.073],Z,r,.041,i%3?black:bronze,30)
        ring(axis,[0,0,z+.031],Z,r+.069,.016,steel,24)
      }
    }
    dial(p,[0,2.907,-.157],X,.316,1.328,iron,24)
    jackShell(p,charcoal,[[-.702,2.973,.847,.56],[-.208,2.946,1.404,.788],[.233,2.867,1.212,.693],[.529,2.74,.503,.34]])
    jackDeck(p,brushedIron,.479,.328,[[-.419,3.182],[.423,3.182],[.294,2.693],[.147,2.501],[-.21,2.526],[-.332,2.743]])
    jackDeck(p,iron,.662,.082,[[-.307,3.094],[.283,3.074],[.176,2.834],[-.166,2.838]])
    jackStripes(p,0,2.966,.708,.34,.132,3)
    jackLouvers(p,[0,2.978,-.719],.516,.254,4,mul(Z,-1))
    for(let i=0;i<3;i++){
      const y=3.054+i*.19,w=.299+i*.074
      jackDeck(p,i===2?brushedIron:iron,.46+i*.102,.179,[[-w-.12,y+.261],[w+.12,y+.263],[w,y+.021],[0,y-.053],[-w,y+.021]])
    }
    for(const s of sides){
      const q=group(p);q.scale.x=s
      jackRotor(q,[.768,2.952,-.154],X,.261)
      shaft(q,[.328,3.036,.138],[.593,4.211,.309],.132,nickel,16)
      shaft(q,[.319,2.993,-.471],[.629,4.14,-.459],.138,iron,16)
      const skirt=group(q,[.623,2.896,.309],[-.309,.262,-.164])
      jackDeck(skirt,brushedIron,.026,.196,[[-.309,.187],[-.201,.346],[.179,.339],[.322,.189],[.227,-.401],[-.061,-.443],[-.309,-.153]])
      jackFlank(q,tungsten,.773,.321,[[-.527,3.157],[.074,3.263],[.281,3.025],[.256,2.689],[-.213,2.495],[-.624,2.681]])
      if(!full)continue
      jackDeck(skirt,tungsten,.134,.11,[[-.183,.171],[.149,.178],[.253,.113],[.157,-.219],[-.126,-.18]],.022)
      jackLouvers(skirt,[0,-.011,.202],.181,.149,3)
      ram(q,[.621,4.191,.211],[.393,3.063,.073],.122,charcoal,.477)
      ram(q,[.663,4.241,-.211],[.39,3.079,-.337],.112,steel,.423)
      for(let i=0;i<3;i++){
        const y=3.141+i*.193
        jackBlade(q,[.237,y,.487+i*.038],[.671+i*.077,y+.246,.061],Z,.262,.164,i===2?brushedIron:steel,.065)
        jackBlade(q,[.176,y,-.526],[.582,y+.274,-.278],mul(Z,-1),.29,.197,iron,.122)
      }
      cable(q,[[.463,3.083,-.32],[.734,3.211,-.582],[.776,3.713,-.491],[.633,4.194,-.421]],.062,black)
      cable(q,[[.43,3.174,-.406],[.642,3.457,-.64],[.697,3.805,-.642],[.581,4.117,-.534]],.033,bronze)
      jackHarness(q,[[.32,3.2,.197],[.486,3.371,.508],[.697,3.612,.543],[.791,3.852,.612],[.743,4.147,.332]],.067,11)
      ram(q,[.295,3.061,.365],[.872,3.893,.271],.079,steel,.532)
      ram(q,[.632,3.064,.156],[.413,3.744,.277],.084,iron,.519)
      jackFlank(q,steel,.927,.077,[[-.433,3.024],[-.116,3.111],[.081,3.048],[.031,2.818],[-.31,2.732]])
      for(const z of [-.338,-.218,-.097])bolt(q,[.973,2.928,z],X,.029,iron)
    }
    // The central breastwork is a slanted ram. Two angled banks of intakes
    // leave the optical head in a deeply recessed notch between them.
    jackCasting(p,charcoal,[[3.479,.031,1.086,1.029],[3.849,.086,1.767,1.437],[4.323,.151,2.351,1.757],[4.811,.147,2.318,1.673],[5.031,.013,1.577,1.186]])
    jackCasting(p,iron,[[3.772,.289,1.527,1.257],[4.339,.318,2.493,1.746],[4.731,.267,2.416,1.641]])
    jackDeck(p,brushedIron,1.081,.253,[[-.816,4.287],[-.47,4.674],[.457,4.674],[.818,4.283],[.48,3.881],[-.487,3.886]])
    jackDeck(p,tungsten,1.181,.171,[[-.52,4.387],[-.384,4.537],[.367,4.534],[.53,4.384],[.317,4.01],[-.36,4.009]])
    jackDeck(p,cavity,1.287,.052,[[-.387,4.331],[-.278,4.413],[.297,4.409],[.378,4.348],[.23,4.128],[-.234,4.131]])
    if(full){
      for(let i=0;i<7;i++){
        const x=-.276+.092*i
        bar(p,[x,4.353,1.336],[x*.746,4.157,1.324],.048,.063,steel)
      }
      jackDeck(p,bronze,1.324,.028,rect(.511,.029,.18)).position.y=4.377
      for(const x of [-.289,.289])bolt(p,[x,4.082,1.267],Z,.031)
    }
    for(const s of sides){
      const q=group(p);q.scale.x=s
      const chest=group(q,[.843,4.434,.846],[-.291,.596,.082])
      jackDeck(chest,tungsten,.098,.421,[[-.503,-.195],[-.428,.246],[-.161,.516],[.323,.56],[.59,.353],[.578,-.087],[.134,-.46],[-.248,-.431]])
      jackDeck(chest,iron,.312,.092,[[-.271,.149],[-.119,.366],[.31,.421],[.477,.287],[.38,.104],[-.182,-.04]])
      jackDeck(chest,cavity,.376,.045,[[-.176,.161],[-.09,.295],[.361,.362],[.331,.186],[-.138,.103]])
      jackBlade(q,[.324,3.853,.913],[1.067,4.106,.398],Z,.359,.231,brushedIron,.146)
      jackBlade(q,[.479,4.653,.436],[.859,5.103,-.421],Y,.428,.351,tungsten,.063)
      jackBlade(q,[.362,4.979,.227],[.864,5.054,-.681],Y,.538,.237,brushedIron,.107)
      // Paired heat exchangers and exhaust chimneys above the rear deck.
      const pack=group(q,[.573,4.535,-.903],[-.176,0,-.019])
      jackCasting(pack,iron,[[-.959,.092,.638,.582],[-.571,.059,.926,.892],[.663,.066,.988,.862],[.924,.051,.792,.727]])
      jackFlank(pack,brushedIron,.432,.163,[[-.322,-.39],[-.17,-.604],[.432,-.36],[.484,.467],[.227,.691],[-.279,.803]])
      dial(pack,[.111,.951,.042],Y,.278,.327,charcoal,22)
      dial(pack,[.111,1.136,.042],Y,.236,.023,cavity,32)
      if(!full)continue
      for(let i=0;i<5;i++) {
        const x=-.083+.086*i,y=.143+.017*i
        shaft(chest,[x,y,.402],[x+.063,y+.123,.4],.017,steel,8)
      }
      jackDeck(chest,brushedIron,.315,.114,[[-.336,.021],[.296,-.078],[.074,-.316],[-.198,-.32]])
      for(const [x,y] of [[-.269,.191],[.296,.348],[.076,-.212],[-.146,-.209]])bolt(chest,[x,y,.376],Z,.026)
      jackDeck(chest,red,.33,.071,[[.418,.057],[.564,.172],[.563,.034],[.27,-.221]])
      for(let j=0;j<4;j++)jackBlade(q,[.342+j*.109,3.852+j*.048,1.008-j*.064],[.411+j*.101,3.743+j*.049,.821-j*.052],Z,.08,.049,steel)
      jackLouvers(pack,[0,.156,-.423],.602,.997,9,mul(Z,-1))
      jackLouvers(pack,[.177,.416,.492],.41,.496,5)
      dial(pack,[.111,1.08,.042],Y,.309,.101,steel,32)
      for(let j=-2;j<=2;j++) {
        const l=Math.sqrt(.229*.229-j*j*.0077)
        shaft(pack,[.111-l,1.148,.042+j*.088],[.111+l,1.148,.042+j*.088],.012,iron,8)
      }
      for(let j=0;j<4;j++)dial(pack,[.111,.812+j*.056,.042],Y,.292,.027,iron,24)
      jackRotor(pack,[0,-.596,-.371],[0,-.304,-1],.288)
      dial(q,[1.063,4.086,-.132],X,.255,.188,charcoal,18)
      dial(q,[1.173,4.086,-.132],X,.171,.058,bronze,14)
      cable(q,[[.374,4.859,-.34],[.517,5.071,-.526],[.944,4.991,-.746],[.849,4.332,-.731]],.08,rubber)
      cable(q,[[.298,4.603,-.741],[.196,4.372,-.961],[.273,3.944,-.969],[.388,3.784,-.566]],.058,black)
    }
    jackLouvers(p,[0,5.062,-.148],.706,.451,5,Y)
    jackHead(p)
    for(const s of sides) {
      const skirt=group(p,[s*.66,3.418,-.397],[0,s*.126,s*.092])
      plate(skirt,O,X,Y,[[-.206,.413],[.169,.472],[.297,.189],[.168,-.314],
        [-.035,-.682],[-.231,-.313],[-.3,.057]],.102,lacquer,.014)
      plate(skirt,[0,-.014,.058],X,Y,[[-.117,.319],[.092,.35],[.163,.143],
        [.069,-.239],[-.052,-.444],[-.152,-.175]],.027,brushedIron,.008)
      if(full) plate(skirt,[s*.017,.012,.08],X,Y,[[-.035,.141],[.051,.181],
        [.031,-.104],[-.026,-.193]],.009,tungsten)
    }
    for(const s of sides){jackLeg(s);jackArm(s)}
  }
  function marineHead(p) {
    // The slaved sights sit low in the collar. The traverse drum
    // and cap are separate from the fixed mantle and throat radiators.
    const h=group(p,[0,4.62,.927],[.048,.089,-.018]);
    h.name='Riveter • hunter array'; h.scale.setScalar(1.134);
    dial(h,[0,-.298,-.161],Y,.378,.292,charcoal,36);
    if(full)dial(h,[0,-.208,-.139],Y,.404,.086,steel,36);
    // The head shell is a dark sintered ceramic, not a painted cube. The
    // recessed metal optics and fasteners keep the surface feeling serviced
    // and brutal rather than like a glossy toy helmet.
    cast(h,[0,0,-.419],[0,0,.39],[
      [0,.594,.57,0,-.031],[.295,.899,.727],[.75,.857,.642,0,.051],[1,.701,.425,0,.023]],ceramic);
    cast(h,[0,.212,-.466],[0,.212,.567],[
      [0,.514,.148],[.351,.951,.338,0,.032],[.686,1.012,.325,0,.042],[1,.847,.114,0,-.041]],porcelain);
    // The broad rear casting is a low-profile nape shell, not a spherical
    // command dome. Its nested, swept sections leave the optic face as the
    // deliberate focal point in a close cinematic lens.
    plate(h,[0,.042,.397],X,Y,[[-.452,.154],[-.309,.219],[.309,.219],[.452,.154],[.341,-.108],[.181,-.155],[-.181,-.155],[-.341,-.108]],.167,cavity);
    // A large, hooded thermal optic with separate triangulation and
    // ranging apertures. Their different focal depths break up reflections.
    const optics=group(h,[0,-.008,.479],[0,-.027,0]);
    block(optics,O,[.747,.278,.112],cavity,.224);
    for(const [x,y,r,deep] of [[-.118,.004,.146,.113],[.104,.053,.068,.092],[.105,-.067,.051,.072],
      [.254,-.044,.077,.112],[.238,.066,.038,.111],[-.298,.043,.046,.088]]) {
      if(!full&&r<.055)continue;
      const housing=group(optics,[x,y,deep-.061],[0,.034,0]);
      dial(housing,O,Z,r,r*.84,iron,30,r*.955);
      if(full) {
        ring(housing,[0,0,r*.371],Z,r*.908,r*.068,steel,r>.1?28:16);
        dial(housing,[0,0,r*.382],Z,r*.811,r*.162,cavity,r>.1?30:14);
        ring(housing,[0,0,r*.47],Z,r*.69,r*.048,r>.116?bronze:iron,r>.1?24:14);
        ball(housing,[0,0,r*.446],[r*.658,r*.658,r*.204],glass,12);
        if(r>.116) rivetCircle(housing,[0,0,r*.419],X,Y,r*.914,8,.008,nickel);
      }
      ball(housing,[0,0,r*.578],[r*.501,r*.512,r*.156],r<.045?red:hotRed,r>.1?14:10);
      if(full) {
        ball(housing,[0,0,r*.695],[r*.271,r*.283,r*.097],r<.086?ember:hotCore,10);
        ball(housing,[-r*.167,r*.174,r*.773],[r*.104,r*.114,r*.057],hotCore,7);
      }
    }
    const brow=group(h,[0,.19,.476],[-.117,0,0]);
    plate(brow,O,X,Y,[[-.473,-.066],[-.372,.052],[-.047,.103],[.294,.071],[.435,.012],[.479,-.047],[.091,-.075],[-.144,-.049]],.234,porcelain,.011);
    if(full) {
      for(const s of sides) {
        bar(brow,[s*.12,-.037,.119],[s*.397,-.047,.119],.028,.03,iron);
        bolt(brow,[s*.338,.002,.119],Z,.018,steel);
      }
      dial(optics,[-.118,.004,.047],Z,.171,.049,black,30);
      bar(optics,[-.196,-.158,.044],[.264,-.164,.039],.021,.039,steel);
    }
    for(const s of sides) {
      const jaw=group(h,[s*.277,-.116,.347],[.198,s*.491,-s*.321]);
      plate(jaw,O,X,Y,[[-.109,-.118],[-.127,.082],[-.091,.121],[.134,.116],[.107,-.094],[.012,-.17]],.147,ceramic,.012);
      drive(h,[s*.381,.043,.027],.176,.134,s);
      if(full) {
        flank(h,s,.394,.067,-.031,[[-.299,-.122],[-.224,.191],[.131,.223],[.298,.116],[.184,.075],[.106,-.048],[-.082,-.15]],.116,charcoal,.012);
        dial(h,[s*.475,-.141,.069],X,.067,.127,iron,18);
        bolt(h,[s*.551,-.143,.069],mul(X,s),.024,bronze);
        cable(h,[[s*.423,-.112,.126],[s*.475,-.196,.072],[s*.458,-.21,-.116],[s*.357,-.192,-.227]],.029,black);
        bar(h,[s*.17,.417,-.136],[s*.27,.361,.25],.046,.043,steel);
        bar(h,[s*.376,-.068,.372],[s*.294,-.231,.457],.078,.111,iron);
        for(let j=0;j<3;j++) block(h,[s*.352,-.163+j*.04,.366],[.119,.023,.043],steel);
        platedLine(h,[[s*.37,.125,-.175],[s*.47,.101,-.089],[s*.489,-.12,-.021],[s*.363,-.26,.17]],.027,black);
      }
    }
    cast(h,[0,-.19,.116],[0,-.218,.488],[[0,.633,.256],[.477,.622,.267],[1,.36,.153]],charcoal);
    if(full) {
      block(h,[0,-.211,.484],[.433,.134,.058],black);
      bar(h,[-.169,-.266,.531],[.169,-.266,.531],.034,.047,steel);
      for(let j=-3;j<=3;j++)
        bar(h,[j*.049,-.147,.504],[j*.043,-.275,.534],.026,.041,j===0?bronze:steel);
      shackle(h,[-.144,.361,-.037],[.156,.361,-.037],.018);
      const hood=group(h,[0,.384,.09],[.209,0,0]);
      plate(hood,O,X,mul(Z,-1),[[-.124,-.169],[.124,-.169],[.224,.029],[.154,.231],[-.154,.231],[-.224,.029]],.047,iron,.012);
      for(const s of sides) bar(h,[s*.093,.361,.314],[s*.172,.264,.54],.031,.041,charcoal);
    }
    // The old sensor cluster remains protected inside the helm. A hard mask
    // gives the cinematic close-up one deliberate, predatory focal point.
    predatorVisor(h,[0,-.006,.59],1.08);
  }

  // The forging is sectioned normal to a structural load path. The two
  // narrow return rings form an edge break around each cut face.
  function cast(g,a,b,sections,paint,side=X) {
    const p=along(g,a,b,side), len=mag(sub(b,a));
    const rows=full||sections.length<=3?sections:[sections[0],sections[1],sections.at(-1)];
    // Keep the silhouette breaks on major plates at formation scale.
    const shouldBevel=full||sections.some(row=>row[1]>.62);
    const rings=rows.map(([t,w,h,x=0,y=0,corner=.198])=>{
      const shape=shouldBevel?rect(w,h,corner):rect(w,h,0);
      return shape.map(([u,v])=>[x+u,y+v,t*len]);
    });
    if(full) for(const j of [rings.length-1,0]) {
      const end=rings[j], next=rings[j===0?1:j-1];
      const [,w,h,x=0,y=0]=rows[j];
      const bevel=Math.min(w*.061,h*.063,.019,(Math.abs(end[0][2]-next[0][2]))*.237);
      const bevelRing=end.map((v,k)=>lerp(v,next[k],bevel/Math.abs(v[2]-next[k][2])));
      for(const v of end){v[0]=x+(v[0]-x)*(1-bevel*1.82/w);v[1]=y+(v[1]-y)*(1-bevel*1.82/h);}
      if(j===0)rings.splice(1,0,bevelRing); else rings.splice(-1,0,bevelRing);
    }
    skin(p,rings,paint); return p;
  }
  function drive(g,o,r,w,s=1) {
    const a=mul(X,s),p=at(o,a,w*.493);
    dial(g,o,X,r,w,charcoal,32);
    if(!full) { dial(g,p,a,r*.63,r*.21,steel,14); return; }
    dial(g,p,a,r*.956,r*.197,iron,36);
    dial(g,at(p,a,r*.109),a,r*.854,r*.142,cavity,32);
    ring(g,at(p,a,r*.177),a,r*.833,r*.049,steel,32);
    dial(g,at(p,a,r*.193),a,r*.722,r*.069,charcoal,28);
    dial(g,at(p,a,r*.253),a,r*.508,r*.127,steel,22,r*.456);
    dial(g,at(p,a,r*.329),a,r*.379,r*.071,bronze,12);
    dial(g,at(p,a,r*.377),a,r*.267,r*.078,black,12);
    dial(g,at(p,a,r*.412),a,r*.161,r*.046,iron,6);
    for(let j=0;j<10;j++) {
      const t=j*pi/5,x=at(p,a,r*.215,Y,r*.649*Math.cos(t),Z,r*.649*Math.sin(t));
      dial(g,x,a,r*.087,r*.079,j===0?bronze:steel,6);
    }
  }
  function radiator(g,o,w,h,n,hot=false) {
    const p=group(g,o);
    block(p,O,[w,h,.056],cavity,.121);
    if(!full)return;
    const d=w/(n+1);
    for(let j=0;j<n;j++) {
      const x=(j-(n-1)/2)*d;
      if(hot) block(p,[x,.015,.031],[d*.382,h*.713,.009],red,0);
      block(p,[x-d*.262,0,.046],[d*.33,h*.937,.063],iron,.14).rotation.y=-.531;
    }
    for(const s of sides) {
      block(p,[0,s*h*.497,.024],[w*.964,.024,.046],steel,.084);
      for(const q of sides) bolt(p,[q*w*.428,s*h*.453,.052],Z,.011);
    }
  }
  function shackle(g,a,b,r) {
    if(!full)return;
    const p=along(g,a,b),L=mag(sub(b,a));
    for(const z of [0,L]) {
      dial(p,[0,r*.441,z],Y,r*1.307,r*1.145,iron,10);
      shaft(p,[0,0,z],[0,r*2.64,z],r,steel,10);
    }
    bar(p,[0,2.433*r,-r*.43],[0,2.433*r,L+r*.43],r*1.867,r*1.898,steel,.146);
  }
  function intake(g,o,yaw,scale=1) {
    const p=group(g,o,[0,yaw,0]); p.scale.setScalar(scale);
    dial(p,O,Z,.192,.124,charcoal,32);
    dial(p,[0,0,.066],Z,.153,.021,cavity,32);
    if(!full)return;
    ring(p,[0,0,.079],Z,.176,.015,steel,32);
    for(let j=0;j<12;j++) {
      const q=group(p,O,[0,0,j*pi/6]);
      bar(q,[-.015,.043,.09],[.038,.148,.082],.024,.019,j%3===0?bronze:iron,.186);
    }
    dial(p,[0,0,.092],Z,.061,.045,steel,14,.044);
    ring(p,[0,0,.119],Z,.041,.009,iron,16);
  }

  // Cable jackets have knurled collars at their termination and a
  // control-rod sheath. The coarse braid is two oppositely wound wires.
  function platedLine(g,path,r,m=black,braid=false) {
    if(!full)return;
    const curve=new T.CatmullRomCurve3(path.map(vec)),L=curve.getLength();
    const k=Math.max(8,Math.floor(L/(r*1.049)));
    mesh(g,new T.TubeGeometry(curve,k,r,10,false),m);
    for(const [t0,t1,w,c] of [[0,.102,1.324,iron],[.098,.135,1.19,bronze],[.864,.917,1.219,steel],[.909,1,1.39,iron]]) {
      shaft(g,curve.getPointAt(t0).toArray(),curve.getPointAt(t1).toArray(),r*w,c,12);
    }
    if(braid) {
      const samples=Math.max(36,Math.floor(2*L/r)),frames=curve.computeFrenetFrames(samples,false);
      for(const s of sides) {
        const centers=[];
        for(let i=0;i<=samples;i++) {
          const t=i/samples, turn=s*t*L/r*1.48;
          centers.push(curve.getPointAt(t)
            .addScaledVector(frames.normals[i],Math.cos(turn)*r)
            .addScaledVector(frames.binormals[i],Math.sin(turn)*r));
        }
        mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(centers),samples,r*.149,4,false),s<0?iron:steel);
      }
    } else {
      for(let j=2;j<k-2;j++) {
        const t=j/k;
        shaft(g,curve.getPointAt(t).toArray(),curve.getPointAt(t+.382/k).toArray(),r*1.11,iron,8,r*1.11,true);
      }
    }
  }
  // Splayed diagonal gouges break the paint over broad exposed lobes. The
  // hairline on the lower lip catches the light against the scorched metal.
  function scars(g,o,w,h,turn=.394) {
    if(!full)return;
    const p=group(g,o,[0,0,turn]);
    for(const [y,d,x] of [[-.3,.64,.113],[.11,.957,0],[.421,.364,-.161]]) {
      const q=group(p,[x*w,y*h,0],[0,0,y*.314]);
      plate(q,O,X,Y,[[-w*d*.5,-.008],[.091*w,.012],[w*d*.5,.008],[-w*.124,-.012]],.009,black);
      plate(q,[0,-.004,.006],X,Y,[[-w*d*.5,-.008],[-.04*w,-.006],[.12*w,-.011],[-.073*w,-.017]],.004,steel);
    }
  }
  function marineBoot(g,side,ankle) {
    const s=side;
    const p=group(g,ankle,[0,s<0?-.49:.302,0]);
    cast(p,[0,.166,-.371],[0,.157,.489],[
      [0,.561,.249,0,0,.077],[.36,.719,.321],[.66,.728,.286],[1,.636,.218]],charcoal);
    cast(p,[0,.293,-.212],[0,.237,.639],[
      [0,.423,.296],[.234,.597,.373],[.58,.673,.294],[1,.507,.169]],iron);
    drive(p,[0,.446,.01],.186,.612,s);
    for(const q of sides) {
      const toe=group(p,[q*.202,0,.342],[0,q*.147,0]);
      cast(toe,[0,.114,-.083],[0,.137,.652],[
        [0,.31,.153],[.391,.38,.241],[.789,.354,.208],[1,.289,.15]],rubber);
      cast(toe,[0,.289,-.001],[0,.189,.684],[
        [0,.343,.173],[.267,.389,.244],[.731,.323,.219],[1,.239,.109]],q===s?brushedIron:tungsten);
      block(toe,[0,.048,.414],[.314,.096,.447],rubber,.081);
      block(p,[q*.229,.085,-.21],[.249,.17,.402],tread,.084);
      if(full) {
        for(let j=0;j<3;j++) {
          const z=.26+j*.137;
          block(toe,[0,.039,z],[.366,.078,.092],tread,.12);
        }
        const toeDeck=group(toe,[0,.372,.299],[.257,0,0]);
        block(toeDeck,O,[.279,.046,.203],iron);
        for(const x of sides) bolt(toeDeck,[x*.091,.023,.033],Y,.017,steel);
        for(const x of sides) {
          bar(toe,[x*.146,.072,.327],[x*.136,.144,.665],.035,.047,steel);
          bolt(toe,[x*.071,.18,.675],Z,.012);
        }
        bar(p,[q*.271,.478,-.008],[q*.332,.267,-.326],.097,.111,iron);
        ram(p,[q*.241,.367,-.104],[q*.207,.466,.361],.041,steel,.388);
        block(p,[q*.241,.197,-.38],[.201,.21,.071],iron);
        bolt(p,[q*.236,.199,-.416],mul(Z,-1),.038);
      }
    }
  }
  function marineLeg(s) {
    const back=s<0, hip=[s*.559,2.601,back?-.26:.007],
      knee=back?[-1.117,1.607,-.24]:[1.237,1.596,1.046],
      heel=back?[-1.41,0,-1.283]:[1.182,0,.357],ankle=add(heel,[0,.447,0]);
    const leg=rig(root,back?'legL':'legR',hip);
    marineBoot(leg,s,heel);
    drive(leg,hip,.32,.647,s);
    drive(leg,knee,.277,.663,s);
    const H=mag(sub(knee,hip)),L=mag(sub(ankle,knee));
    // y in the limb frames is forward, z descends toward the sole.
    const thigh=along(leg,hip,knee), shin=along(leg,knee,ankle);
    cast(thigh,[0,-.044,.07],[0,-.038,H-.037],[
      [0,.42,.417],[.251,.621,.575],[.796,.52,.497],[1,.441,.377]],charcoal);
    cast(thigh,[0,.089,.094],[0,.185,H*.837],[
      [0,.417,.276],[.199,.559,.424],[.629,.434,.29],[1,.283,.171]],iron);
    cast(thigh,[0,.268,.196],[0,.29,H*.576],[
      [0,.389,.12],[.182,.494,.198],[.643,.431,.168],[1,.301,.094]],brushedIron);
    flank(thigh,s,.314,.052,.039,[[.036,.147],[.121,.257],[H*.418,.199],[H*.508,.122],[H*.449,-.149],[H*.236,-.226],[.056,-.111]],.179,iron,.019);
    ram(thigh,[s*.288,.14,.139],[s*.231,.127,H*.909],.084,iron,.391);
    ram(thigh,[s*.093,-.273,.056],[s*.093,-.267,H*.944],.114,iron,.504);
    // A jacklocked forward shoe and drum form the knee. The outer cheek
    // covers the actuator without hiding the cap or service ring.
    cast(shin,[0,.211,-.241],[0,.245,.37],[
      [0,.499,.206],[.264,.707,.423],[.637,.696,.439],[1,.449,.21]],ceramic);
    cast(shin,[0,.378,-.144],[0,.402,.274],[
      [0,.517,.138],[.338,.626,.169],[.798,.523,.147],[1,.377,.102]],s<0?red:brushedIron);
    cast(shin,[0,-.015,.178],[0,-.021,L-.036],[
      [0,.447,.38],[.267,.606,.482],[.798,.477,.372],[1,.338,.316]],black);
    cast(shin,[0,.128,.313],[0,.097,L*.952],[
      [0,.467,.289],[.154,.728,.482],[.564,.636,.413],[1,.378,.237]],porcelain);
    cast(shin,[0,.251,.38],[0,.174,L*1.017],[
      [0,.387,.21],[.113,.514,.283],[.591,.386,.226],[1,.304,.212]],tungsten);
    flank(shin,s,.294,.028,.316,[[0,.121],[.124,.273],[.491,.244],[.731,.079],[.668,-.237],[.361,-.364],[.126,-.279]],.216,brushedIron,.019);
    for(const q of sides) {
      ram(shin,[q*.151,-.261,.066],[q*.137,-.208,L-.024],.089,charcoal,.386);
      if(!full)continue;
      ram(thigh,[q*.206,-.163,.123],[q*.216,-.129,H*.901],.067,iron,.51);
      shaft(thigh,[q*.225,.218,.198],[q*.172,.176,H*.827],.043,nickel);
      cable(thigh,[[q*.218,-.117,.049],[q*.291,-.193,.317],[q*.284,-.167,H*.749],[q*.139,-.118,H*.94]],.03,black);
      ram(shin,[q*.272,-.136,.153],[q*.177,-.127,L-.009],.055,steel,.678);
      shaft(shin,[q*.231,.249,.479],[q*.149,.144,L*.938],.041,steel);
      bar(shin,[q*.162,.333,.527],[q*.103,.249,L*.829],.043,.051,brushedIron);
      cable(shin,[[q*.221,-.096,.064],[q*.278,-.238,.352],[q*.233,-.201,.81],[q*.227,-.169,L*.85]],.025,black);
      bolt(shin,[q*.193,.468,.028],Y,.021,charcoal);
      bolt(shin,[q*.111,.286,L*.87],Y,.019,steel);
    }
    if(!full) {
      block(shin,[0,.457,.031],[.402,.091,.212],charcoal);
      shaft(thigh,[-s*.156,.302,H*.321],[-s*.123,.214,H*.913],.064,nickel,6);
      return;
    }
    const panel=group(shin,[s*.408,.034,.599],[0,s*pi/2,0]);
    radiator(panel,O,.29,.231,5);
    for(const q of sides) {
      ram(thigh,[q*.213,.259,.219],[q*.175,.211,H*.936],.067,charcoal,.386);
      ram(thigh,[q*.096,.331,H*.342],[q*.113,.215,H*.896],.051,bronze,.396);
      bar(thigh,[q*.223,.289,H*.219],[q*.233,.26,H*.343],.117,.127,iron);
      const latch=group(thigh,[q*.127,.219,H*.831],[-pi/2,0,0]);
      block(latch,O,[.151,.137,.099],iron);
      bolt(latch,[0,0,.051],Z,.027,bronze);
      bar(shin,[q*.184,.282,.641],[q*.241,.254,.423],.077,.047,iron);
    }
    platedLine(thigh,[[s*.312,-.125,.121],[s*.386,-.232,.253],
      [s*.39,-.219,H*.598],[s*.243,-.161,H*.911]],.071,black,true);
    platedLine(thigh,[[-s*.249,.123,.137],[-s*.338,.107,.346],[-s*.311,.115,H*.682],[-s*.228,.133,H*.864]],.047,iron);
    cast(thigh,[0,.362,.337],[0,.352,H*.468],[
      [0,.379,.131],[.379,.404,.173],[1,.326,.119]],tungsten);
    for(const q of sides) bolt(thigh,[q*.109,.431,H*.342],Y,.022);
    const shield=group(shin,[0,.478,.04],[-pi/2-.079,0,0]);
    plate(shield,O,X,Y,[[-.21,-.067],[-.233,.059],[-.167,.114],[.178,.109],[.233,.036],[.196,-.074]],.051,charcoal,.013);
    for(let j=0;j<4;j++)block(shield,[j*.063-.084,.024,.034],[.039,.097,.023],j===2?bronze:iron,0).rotation.z=-.351;
    scars(shield,[-.01,-.066,.027],.239,.073,.166);
    const shoe=group(shin,[0,.37,.592],[-pi/2,0,0]);
    block(shoe,O,[.281,.218,.051],charcoal);
    for(let j=0;j<3;j++)block(shoe,[0,.06-j*.065,.038],[.202,.026,.027],j===0?bronze:steel,.074);
    const ankleGuard=group(shin,[0,.151,L*.838]);
    cast(ankleGuard,[0,0,-.093],[0,0,.119],[[0,.472,.239],[.288,.534,.305],[1,.491,.231]],iron);
    bar(ankleGuard,[-.159,.152,.028],[.159,.152,.028],.039,.03,steel);
    const pack=group(thigh,[s*.412,.026,H*.357],[0,s*pi/2,0]);
    block(pack,O,[.304,.241,.058],brushedIron);
    for(let j=0;j<3;j++) block(pack,[0,.067-.064*j,.034],[.19,.028,.014],black,.077);
    bar(thigh,[-.192,.198,H*.825],[.198,.198,H*.825],.061,.054,steel);
    block(shin,[0,-.171,L*.322],[.299,.286,.238],iron);
  }

  function marineCore(p) {
    const g=group(p,[0,2.56,-.148],[.197,.057,0]);
    g.name='Riveter • load-bearing spine';
    // Cradle, waist, and overhanging pectoral armour are independent
    // forgings. Open waist bays reveal both pairs of opposed actuators.
    cast(g,[0,-.327,0],[0,.303,0],[
      [0,.797,.649],[.348,1.376,.918],[.68,1.524,1.061],[1,1.078,.906]],charcoal);
    cast(g,[0,-.291,.235],[0,.255,.451],[
      [0,.479,.328],[.316,.663,.436],[.797,.721,.371],[1,.604,.259]],brushedIron);
    dial(g,[0,.519,0],Y,.458,.854,charcoal,36);
    for(let j=0;j<(full?4:1);j++) {
      const y=.232+j*.147, r=j===0?.593:.511;
      dial(g,[0,y,0],Y,r,.088,iron,32,r+.025);
      if(full) {
        ring(g,[0,y+.051,0],Y,r+.017,.016,steel,36);
        dial(g,[0,y+.089,0],Y,r-.039,.039,j===1?bronze:black,32);
      }
    }
    // A continuous ceramic breastplate carries the readable silhouette. The
    // open spine, compressor rings, and opposing rams remain bare metal.
    cast(g,[0,.632,0],[0,1.946,.035],[
      [0,.872,.719],[.192,1.441,1.119],[.593,2.034,1.47],[.818,2.141,1.447],[1,1.721,1.064]],ceramic);
    cast(g,[0,.777,.384],[0,1.701,.609],[
      [0,.785,.44],[.285,1.413,.663],[.727,1.778,.701],[1,1.34,.423]],iron);
    cast(g,[0,.453,.489],[0,1.71,.886],[
      [0,.416,.262],[.254,.559,.489],[.674,.804,.464],[1,.572,.265]],brushedIron);
    // Shallow rounded armor replaces the old square chest mass while the
    // surrounding rams and compressor rings remain exposed.
    ceramicCowl(g,[0,1.31,.853],.36,.53,[1.46,1,.24],ceramic);
    ceramicCowl(g,[0,1.35,.945],.215,.284,[1.43,.93,.16],porcelain);
    for(const s of sides) {
      // Aft engagement pack has its own radiator plenum and intake pipes.
      const back=group(g,[s*.503,1.355,-.738],[.045,-s*.137,0]);
      cast(back,[0,-.657,0],[0,.923,0],[
        [0,.543,.493],[.18,.798,.771],[.812,.831,.857],[1,.613,.584]],iron);
      cast(back,[0,-.282,-.327],[0,.862,-.281],[
        [0,.479,.253],[.134,.731,.358],[.813,.61,.387],[1,.452,.249]],brushedIron);
      dial(back,[s*.302,.806,.056],Y,.149,.429,charcoal,24);
      dial(back,[s*.302,1.037,.056],Y,.17,.107,steel,24);
      dial(back,[s*.302,1.088,.056],Y,.138,.029,cavity,24);
      if(full) {
        radiator(group(back,[0,.307,-.522],[0,pi,0]),O,.492,.558,8,true);
        intake(back,[0,-.402,-.369],pi,1.333);
        for(let j=0;j<3;j++) {
          const y=.771+j*.071;
          dial(back,[s*.302,y,.056],Y,.158,.034,j===1?bronze:iron,24);
          block(back,[0,.453+j*.082,-.492],[.544,.047,.091],iron);
        }
        const brace=group(back,[s*.373,.186,.011],[0,s*pi/2,0]);
        radiator(brace,O,.38,.541,6);
        shackle(back,[-.189,.916,.047],[.079,.916,.047],.028);
        cable(g,[[s*.36,.122,-.167],[s*.412,.274,-.544],[s*.694,.617,-.715],[s*.614,1.019,-.936]],.046,black);
        cable(g,[[s*.557,.48,-.201],[s*.653,.357,-.677],[s*.499,.745,-.984],[s*.417,1.142,-1.183]],.035,bronze);
      }
      // Belt and segmented side guards attach above the hip pivots.
      const belt=group(g,[s*.609,.079,.328],[.148,s*.539,s*.143]);
      cast(belt,[0,-.418,.103],[0,.211,0],[
        [0,.374,.219],[.167,.496,.348],[.767,.547,.378],[1,.422,.277]],brushedIron);
      if(full) {
        plate(belt,[0,-.084,.22],X,Y,[[-.208,-.19],[.148,-.181],[.203,-.098],[.173,.21],[-.156,.201],[-.202,.127]],.068,iron,.014);
        for(const j of [-1,0,1]) block(belt,[0,.012+.046*j,.252],[.243,.021,.025],black);
      }
      ram(g,[s*.479,.139,.04],[s*.724,.986,.163],.123,iron,.395);
      ram(g,[s*.426,.151,-.184],[s*.731,1,-.183],.098,steel,.488);
      cast(g,[s*.327,.769,.473],[s*.754,1.865,.447],[
        [0,.401,.422],[.426,.716,.729],[.771,.744,.607],[1,.508,.475]],brushedIron);
      const pec=group(g,[s*.581,1.387,.783],[-.119,s*.357,s*.116]);
      plate(pec,O,X,Y,[[-s*.443,-.127],[-s*.263,-.337],[s*.307,-.227],[s*.483,.031],[s*.357,.322],[-s*.294,.281]],.351,porcelain,.023);
      plate(pec,[0,.076,.173],X,Y,[[-s*.352,-.126],[s*.25,-.177],[s*.443,.005],[s*.319,.217],[-s*.284,.186]],.093,brushedIron);
      const trap=group(g,[s*.706,1.856,.266],[-.074,-s*.179,s*.159]);
      cast(trap,[0,-.061,-.611],[0,.072,.668],[
        [0,.346,.363],[.429,.662,.513],[.809,.487,.509],[1,.402,.321]],tungsten);
      radiator(pec,[s*.041,.086,.231],.537,.196,7);
      if(full) {
        for(let j=0;j<3;j++) {
          const x=s*(.174+j*.067);
          block(pec,[x,-.106,.238],[.037,.09,.029],j===0?ochre:iron,0).rotation.z=s*.43;
        }
        shackle(trap,[-s*.095,.281,-.053],[-s*.094,.33,.31],.032);
        bar(trap,[s*.071,.261,-.212],[s*.072,.329,.374],.069,.097,iron);
        for(let j=0;j<4;j++)
          block(trap,[-s*.109,.273+.011*j,-.227+j*.108],[.139,.032,.064],charcoal);
        cable(g,[[s*.325,2.037,.102],[s*.446,2.081,-.087],[s*.64,2.093,-.4],[s*.571,1.794,-.691]],.053,black);
        for(let j=0;j<3;j++) {
          const h=.381+j*.151;
          bar(g,[s*.132,h,.537],[s*.438,h+.073,.334],.123,.079,j===2?steel:iron);
        }
      }
    }
    if(full) {
      const keel=group(g,[0,.237,.44],[-.167,0,0]);
      block(keel,O,[.512,.213,.194],iron);
      caution(keel,[0,.026,.103],X,Y,.357,.057,6);
      radiator(group(g,[0,1.37,1.062],[-.212,0,0]),O,.494,.374,6,true);
      for(let j=0;j<3;j++) {
        const y=1.051+j*.102;
        bar(g,[-.21,y,.912],[.213,y,.912],.069,.065,black);
      }
      block(g,[0,1.243,-.967],[.217,.637,.402],charcoal);
      for(let j=0;j<5;j++) block(g,[0,1.091+.125*j,-1.117],[.264,.069,.204],steel);
    }
  }

  function shoulderReactor(g,s) {
    const p=group(g,[s*.699,.111,.041],[0,s*pi/2,0]);
    dial(p,O,Z,.457,.221,charcoal,36);
    dial(p,[0,0,.102],Z,.379,.111,cavity,36);
    dial(p,[0,0,.167],Z,.321,.048,red,30);
    if(full)dial(p,[0,0,.184],Z,.246,.052,iron,28);
    dial(p,[0,0,.224],Z,.141,.066,steel,18,.113);
    const shell=s<0?red:brushedIron;
    for(const q of sides) {
      const shoe=group(p,[.021,q*.384,.182],[0,0,q*.042]);
      plate(shoe,O,X,Y,[[-.448,q*.048],[-.272,q*.181],[.213,q*.188],[.456,q*.071],
        [.282,-q*.096],[.117,-q*.056],[-.193,-q*.047],[-.328,-q*.111]],.154,shell,.018);
      const side=group(p,[q*.423,0,.114],[0,q*.114,0]);
      plate(side,O,X,Y,[[q*.018,-.382],[q*.151,-.187],[q*.181,.172],[q*.072,.326],[-q*.057,.216],[-q*.077,-.193]],.147,iron,.016);
      if(full) {
        bar(p,[q*.248,-.337,.288],[q*.319,.321,.289],.059,.069,steel);
        for(const y of [-.337,.321]) {
          block(p,[q*(y<0?.253:.319),y,.245],[.104,.114,.124],charcoal);
          bolt(p,[q*(y<0?.253:.319),y,.31],Z,.026,nickel);
        }
        for(let i=0;i<3;i++) {
          const x=(i-1)*.121;
          block(shoe,[x,0,.083],[.049,.091,.017],q<0?black:ochre,.07).rotation.z=-.296;
        }
      }
    }
    if(!full) {
      for(const y of [-.073,.073]) block(p,[0,y,.234],[.692,.036,.046],steel);
      return;
    }
    ring(p,[0,0,.158],Z,.409,.046,steel,36);
    ring(p,[0,0,.193],Z,.354,.029,bronze,36);
    ring(p,[0,0,.219],Z,.282,.029,black,34);
    for(let j=0;j<16;j++) {
      const k=group(p,O,[0,0,j*pi/8]);
      bar(k,[-.021,.102,.242],[.063,.327,.217],.053,.047,j%4===1?steel:charcoal,.18);
      if(j%2===0) block(k,[.061,.307,.201],[.043,.031,.031],j%4===0?vermilion:ochre,.121);
    }
    dial(p,[0,0,.247],Z,.153,.042,black,24);
    ring(p,[0,0,.297],Z,.14,.021,bronze);
    dial(p,[0,0,.287],Z,.11,.039,steel,16);
    dial(p,[0,0,.313],Z,.071,.026,iron,8);
    bolt(p,[0,0,.333],Z,.042,bronze);
    rivetCircle(p,[0,0,.155],X,Y,.425,10,.019,iron);
    // Louvred crash cage bolted to both ends of the open compressor.
    for(let j=0;j<3;j++) {
      const y=j*.119-.119;
      bar(p,[-.216,y,.275],[-.031,y-.021,.344],.029,.046,iron);
      bar(p,[-.029,y-.021,.344],[.067,y-.023,.345],.029,.045,steel);
      bar(p,[.063,y-.023,.345],[.256,y,.284],.028,.05,iron);
    }
    for(const q of sides) {
      platedLine(p,[[q*.147,.437,.141],[q*.331,.464,.101],[q*.494,.299,.019],[q*.453,.105,.014]],.037,black);
      block(p,[q*.411,-.062,.194],[.083,.141,.042],bronze);
    }
  }

  function marineShoulder(p,s,point) {
    const g=group(p,point,[s<0?.032:-.116,-s*.13,s*.139]);
    g.name=s<0?'Riveter • port mantlet':'Riveter • starboard mantlet';
    // One continuous material across both shoulders keeps the paired mantlets
    // from reading as two kit-bashed boxes at battle distance.
    const paint=ceramic;

    // The former flat pylons read as low-poly horns in a close lens. These
    // close-fitting cowls keep a Japanese battle-suit silhouette, but their
    // rolled ends and nested crown describe a forged mantlet instead.
    ceramicCowl(g,[s*.018,.522,-.282],.392,.442,[1.43,.29,1.05],ceramic,[0,0,s*.055]);
    ceramicCowl(g,[s*.031,.679,-.238],.231,.212,[1.34,.22,.9],porcelain,[0,0,s*.041]);
    // A low, rounded side pylon preserves the authored silhouette span
    // without returning to the old knife-like shoulder horns.
    ceramicCowl(g,[s*1.02,.352,-.55],.18,.85,[.3,1.2,.35],ceramic,[0,0,s*pi/2]);

    cast(g,[0,.219,-.673],[0,.097,.725],[
      [0,.834,.581,0,0,.199],[.182,1.238,.901,s*.053,0,.214],
      [.573,1.422,1.145,s*.087,.015,.243],[.831,1.393,.906,s*.118,.018,.187],[1,1.092,.627,s*.068,.041,.143]],paint);
    // Laminar cap and replaceable outboard slab ride over a shielded
    // spindle. The lower quarter is open to the arm's hydraulic return.
    cast(g,[s*.031,.59,-.602],[s*.077,.48,.695],[
      [0,.879,.181],[.431,1.256,.379],[.71,1.267,.311],[1,1.062,.193]],tungsten);
    shoulderReactor(g,s);
    const face=group(g,[s*.072,.091,.696],[-.149,s*.103,0]);
    plate(face,O,X,Y,[[-.567,-.101],[-.402,-.326],[.416,-.259],[.544,-.144],[.543,.168],[.401,.322],[-.428,.324],[-.589,.117]],.193,porcelain,.027);
    radiator(face,[0,.067,.112],.773,.217,10,true);
    if(!full) {
      for(const j of [-1,1]) {
        block(face,[.182*j,.067,.143],[.077,.209,.033],steel);
        block(g,[j*.219,.721,-.121],[.156,.084,.488],charcoal);
      }
      return;
    }
    block(face,[0,-.132,.119],[.621,.049,.053],black);
    for(const q of sides) {
      block(face,[q*.389,-.083,.108],[.098,.108,.043],charcoal);
      bolt(face,[q*.389,-.083,.131],Z,.024);
      bar(g,[q*.302,.699,-.336],[q*.288,.694,.377],.106,.083,iron);
      for(const z of [-.281,.051,.317]) bolt(g,[q*.289,.721,z],Y,.024);
    }

    const slope=group(g,[s*.492,.328,.645],[.033,s*.53,.085*s]);
    block(slope,O,[.307,.424,.144],iron);
    caution(slope,[0,.047,.076],X,Y,.247,.233,3);
    for(const j of [-1,1])bolt(slope,[.093*j,-.14,.073],Z,.016,steel);
    scars(face,[.009,-.183,.098],.323,.098,-.157);
    const roof=group(g,[s*.013,.761,-.096],[-pi/2-.109,0,0]);
    plate(roof,O,X,Y,[[-.444,-.316],[-.399,.146],[-.272,.318],[.323,.281],[.442,.131],[.399,-.352]],.058,brushedIron,.017);
    block(roof,O,[.384,.343,.073],iron);
    for(let j=-2;j<=2;j++) block(roof,[j*.126,.103,.039],[.083,.353,.048],charcoal,.132);
    shackle(g,[-.171,.781,.193],[.157,.763,.193],.028);
    block(roof,[0,0,-.082],[.621,.478,.171],iron);
    shackle(g,[s*.391,.663,.104],[s*.419,.644,.38],.026);
    bar(g,[-s*.139,.694,.486],[-s*.058,.514,.764],.113,.091,steel);
    platedLine(g,[[s*.576,.606,-.106],[s*.539,.778,-.391],[s*.264,.611,-.668],[s*.193,.186,-.719]],.04,black);
    for(let j=0;j<3;j++) {
      const z=j*.126-.35;
      bar(g,[s*.644,-.296,z],[s*.657,-.479,z+.168],.096,.112,steel);
    }
    const aft=group(g,[0,.074,-.617],[0,pi,0]);
    block(aft,O,[.917,.471,.229],charcoal);
    radiator(aft,[0,.017,.108],.796,.313,9);
    cable(g,[[s*.357,.641,-.154],[s*.481,.577,-.477],[s*.547,.184,-.653],[s*.531,-.18,-.524]],.042,iron);
  }
  function marineArm(p,s,shoulder,elbow,palm) {
    const g=group(p); g.name=s<0?'Riveter • firing arm':'Riveter • support arm';
    const wrist=lerp(elbow,palm,.783),L=mag(sub(wrist,elbow)),H=mag(sub(elbow,shoulder));
    const upper=along(g,shoulder,elbow), lower=along(g,elbow,wrist,Y);
    drive(g,elbow,.256,.543,s);
    shaft(g,shoulder,elbow,.134,iron,24);
    cast(upper,[0,0,.054],[0,0,H*.888],[
      [0,.452,.487],[.218,.705,.742],[.531,.697,.561],[1,.462,.421]],charcoal);
    cast(upper,[0,.138,H*.247],[0,.113,H*.814],[
      [0,.461,.312],[.206,.632,.422],[.607,.461,.313],[1,.291,.217]],brushedIron);
    flank(upper,s,.277,-.029,H*.28,[[0,-.181],[.057,.209],[H*.377,.289],[H*.531,.126],[H*.437,-.171],[.19,-.233]],.203,iron,.022);
    ram(upper,[s*.184,-.232,.138],[s*.184,-.193,H*.941],.084,bronze,.588);
    shaft(g,elbow,palm,.154,iron,24,.117);
    cast(lower,[0,0,.031],[0,0,L*.964],[
      [0,.366,.426],[.238,.642,.759],[.634,.59,.714],[1,.356,.433]],charcoal);
    const dir=s<0?1:-1;
    cast(lower,[.083,dir*.103,.116],[.046,dir*.084,L*.954],[
      [0,.448,.403],[.161,.599,.626],[.582,.552,.589],[1,.382,.322]],brushedIron);
    cast(lower,[.033,dir*.311,.118],[.06,dir*.212,L*.914],[
      [0,.334,.193],[.201,.46,.332],[.672,.442,.294],[1,.251,.219]],tungsten);
    dial(lower,[0,0,L*.981],Z,.238,.174,iron,20);
    dial(lower,[0,0,L*1.09],Z,.199,.137,steel,20);
    const hand=group(g,palm,[.119,.392,-.076]);
    cast(hand,[-.123,.014,-.13],[-.106,.03,.165],[
      [0,.224,.258],[.273,.299,.41],[.793,.275,.377],[1,.194,.266]],charcoal);
    block(hand,[.02,-.016,.028],[.265,.344,.261],black,.241);
    if(!full) {
      block(lower,[0,dir*.422,.423],[.262,.071,.326],charcoal);
      shaft(upper,[s*.186,.319,H*.249],[s*.161,.211,H*.891],.071,nickel,6);
      return;
    }
    platedLine(upper,[[s*.192,.075,.179],[s*.399,.184,.264],[s*.431,.136,.757*H],
      [s*.287,.129,.872*H],[s*.179,.061,.917*H]],.049,black,true);
    ram(upper,[s*.187,.304,H*.221],[s*.158,.227,H*.882],.077,iron,.37);
    bar(upper,[s*.187,.267,H*.273],[s*.213,.291,H*.437],.17,.115,steel);
    for(const q of sides) {
      ram(upper,[q*.126,-.194,H*.277],[q*.111,-.214,H*.928],.072,steel,.439);
      ram(lower,[q*.184,-dir*.194,.135],[q*.144,-dir*.15,L-.101],.047,steel,.576);
      bar(lower,[q*.144,dir*.274,.169],[q*.129,dir*.204,L*.81],.061,.074,charcoal);
      bolt(lower,[q*.147,dir*.441,.348],mul(Y,dir),.017,iron);
      cable(upper,[[q*.187,-.148,.103],[q*.237,-.311,H*.459],[q*.191,-.281,H*.781],[q*.111,-.102,H*.919]],.029,black);
    }
    const cuff=group(lower,[0,dir*.442,.377],[-dir*1.47,0,0]);
    block(cuff,O,[.311,.341,.061],charcoal);
    for(let j=0;j<3;j++)
      block(cuff,[.014,-.096+j*.094,.035],[.205,.042,.046],j===0?bronze:steel,.121);
    bar(lower,[-.152,dir*.348,.177],[-.147,dir*.296,L*.877],.041,.045,iron);
    platedLine(lower,[[.119,dir*.241,.063],[.233,dir*.292,.152],[.271,dir*.219,L*.611],[.13,dir*.169,.904*L]],.03,black);
    const foreFace=group(lower,[.06,dir*.392,L*.602],[-dir*1.357,0,0]);
    scars(foreFace,O,.173,.091,.538);
    ring(lower,[0,0,L],Z,.238,.016,steel,24);
    ring(lower,[0,0,L+.118],Z,.193,.021,bronze,24);
    ring(lower,[0,0,L+.16],Z,.178,.019,charcoal,24);
    const handFace=group(hand,[-.244,.001,-.041],[0,-pi/2,0]);
    plate(handFace,O,X,Y,[[-.143,-.114],[-.094,.187],[.093,.163],[.091,-.126]],.087,brushedIron,.015);
    for(let j=0;j<4;j++) {
      const v=group(hand,[0,.134-j*.085,.128],[.011,.027*j,0]);
      bar(v,[-.181,-.004,-.015],[-.091,.004,.088],.081,.079,iron);
      bar(v,[-.105,.003,.079],[.071,.028,.082],.083,.084,steel);
      bar(v,[.058,.029,.083],[.118,.012,-.002],.071,.073,charcoal);
      dial(v,[-.112,0,.077],Y,.048,.074,iron,12);
      bolt(v,[-.151,.004,.082],mul(X,-1),.021,bronze);
    }
    bar(hand,[-.073,.113,-.12],[.113,.152,-.119],.118,.126,brushedIron);
    bar(hand,[.109,.145,-.112],[.178,.091,.061],.106,.113,iron);
  }

  // The return chute passes beneath the elbow and seats in a sliding
  // socket under the pack, allowing a full stroke without tearing the belt.
  function ammoFeed(g) {
    const path=[[-.987,3.927,-.799],[-1.314,3.281,-.946],[-1.732,2.763,-.537],
      [-1.883,2.448,.153],[-1.524,2.349,1.156],[-.962,2.563,1.897],[-.731,3.146,2.013]];
    const curve=new T.CatmullRomCurve3(path.map(vec)), L=curve.getLength();
    const rootSocket=group(root,[-1.039,3.91,-.855],[.123,.051,-.354]);
    block(rootSocket,O,[.43,.572,.622],iron);
    block(rootSocket,[.214,0,0],[.589,.374,.439],charcoal);
    if(full) {
      block(rootSocket,[0,-.174,-.287],[.406,.246,.179],iron);
      block(rootSocket,[0,-.159,-.393],[.272,.123,.05],charcoal);
      for(const q of sides)bolt(rootSocket,[.089*q,-.159,-.418],mul(Z,-1),.022);
    }
    if(!full) {
      mesh(g,new T.TubeGeometry(curve,14,.13,5,false),iron);
      for(let j=1;j<11;j++) {
        const k=j/11;
        shaft(g,curve.getPointAt(k-.017).toArray(),curve.getPointAt(k+.017).toArray(),.151,steel,5,.151,true);
      }
      return;
    }
    mesh(g,new T.TubeGeometry(curve,39,.113,10,false),black);
    const n=Math.floor(L/.152);
    const frames=curve.computeFrenetFrames(n,false);
    for(let j=0;j<n;j++) {
      const A=curve.getPointAt((j+.058)/n).toArray(), B=curve.getPointAt((j+.98)/n).toArray();
      const k=along(g,A,B,frames.normals[j].toArray());
      const len=mag(sub(B,A));
      block(k,[0,0,len*.5],[.29,.233,len],iron,.191,.047);
      for(const q of sides) {
        block(k,[.016,q*.108,len*.501],[.249,.072,.087],j%4===1?steel:brushedIron,.18);
        dial(k,[q*.142,0,len*.489],X,.059,.046,bronze,8);
        dial(k,[q*.167,0,len*.489],X,.036,.018,j%5===0?iron:ochre,7);
      }
    }
    for(const s of sides) bar(rootSocket,[s*.113,-.076,-.318],[s*.117,.151,-.33],.043,.061,steel);
    bar(g,[-.611,2.972,1.878],[-.45,3.147,2.014],.351,.341,charcoal);
  }

  function marineGun(p,start,end) {
    const g=along(p,start,end);g.name='Riveter • heavy recoil cannon';
    g.scale.z=mag(sub(end,start))/4;
    cast(g,[0,0,-.287],[0,.032,.882],[
      [0,.247,.389],[.171,.395,.512],[.531,.304,.309],[1,.353,.341]],iron);
    cast(g,[0,0,.347],[0,0,2.814],[
      [0,.452,.413],[.177,.593,.586],[.724,.647,.563],[1,.491,.438]],charcoal);
    cast(g,[0,.116,.621],[0,.116,2.633],[
      [0,.548,.279],[.232,.667,.423],[.794,.682,.376],[1,.504,.26]],brushedIron);
    for(const [z,r] of [[.821,.663],[1.893,1.831]]) bar(g,[0,-.113,z],[0,-.583,r],.178,.221,iron,.257);
    // The feed drum is offset toward the camera-side receiver.
    const drum=group(g,[-.177,-.247,1.281],[.059,0,0]);
    drive(drum,O,.359,.747,-1);
    dial(drum,[-.461,0,0],X,.389,.097,iron,32);
    if(full)dial(drum,[-.517,0,0],X,.311,.063,charcoal,32);
    dial(drum,[-.561,0,0],X,.189,.049,steel,24);
    if(full) {
      ring(drum,[-.567,0,0],X,.264,.024,bronze,32);
      dial(drum,[-.59,0,0],X,.136,.049,black,24);
      dial(drum,[-.615,0,0],X,.083,.061,bronze,8);
      for(let j=0;j<16;j++) {
        const q=group(drum,O,[j*pi/8,0,0]);
        bar(q,[-.406,.358,0],[.259,.358,0],.067,.061,j%4===0?steel:iron,.141);
        bolt(q,[-.559,.219,0],mul(X,-1),.021,steel);
      }
    }
    shaft(g,[0,0,2.058],[0,0,3.83],.226,iron,36,.196);
    dial(g,[0,0,3.041],Z,.273,.266,charcoal,30);
    cast(g,[0,0,3.184],[0,0,4.047],[
      [0,.511,.51],[.206,.703,.641],[.869,.684,.629],[1,.569,.529]],iron);
    dial(g,[0,0,4.044],Z,.25,.094,black,36);
    dial(g,[0,0,4.082],Z,.196,.051,cavity,32);
    if(full)dial(g,[0,0,4.111],Z,.115,.021,red,28);
    if(!full) {
      dial(g,[0,.328,1.171],Z,.116,.681,iron,6);
      block(g,[0,.326,1.931],[.224,.084,.753],charcoal);
    }
    if(full) {
      ring(g,[0,0,4.096],Z,.201,.017,steel,40);
      ring(g,[0,0,4.104],Z,.174,.012,bronze,40);
      dial(g,[0,0,4.122],Z,.084,.022,glass,32);
      rivetCircle(g,[0,0,4.091],X,Y,.233,10,.012,steel);
      const muzzleShroud=group(g,[0,.307,3.599],[-pi/2,0,0]);
      plate(muzzleShroud,O,X,Y,[[-.149,-.274],[-.208,.122],[-.147,.257],[.173,.246],[.176,-.251]],.059,charcoal,.013);
      for(let j=0;j<4;j++)block(muzzleShroud,[0,j*.094-.141,.031],[.244,.036,.054],iron,.149);
      for(let j=0;j<5;j++) dial(g,[0,0,2.654+j*.103],Z,.242,.057,j===2?bronze:steel,28);
      for(let j=0;j<13;j++)
        block(g,[0,.31,.966+j*.109],[.259,.072,.053],iron,.12);
      cast(g,[0,.364,.829],[0,.354,1.544],[
        [0,.173,.158],[.312,.288,.241],[.711,.284,.224],[1,.232,.173]],iron);
      scope(g,[0,.354,1.56],.094);
      for(const s of sides) {
        ram(g,[s*.244,-.089,2.519],[s*.273,-.092,3.372],.044,iron,.331);
        bar(g,[s*.213,.161,2.453],[s*.239,.153,3.333],.058,.053,charcoal);
        bar(g,[s*.148,-.286,.851],[s*.151,-.306,.289],.058,.047,iron);
      }
      bar(g,[-.107,.306,.726],[-.109,.383,1.393],.042,.052,bronze);
      shaft(g,[0,-.219,2.15],[0,-.214,3.134],.094,charcoal,20);
      dial(g,[0,-.221,3.083],Z,.109,.203,iron,18);
      dial(g,[0,-.22,3.197],Z,.078,.029,cavity,16);
    }
    for(const s of sides) {
      const side=group(g,[s*.31,.04,1.825],[0,s*pi/2,0]);
      plate(side,O,X,Y,[[-.629,-.048],[-.565,.169],[.537,.171],[.661,.062],[.614,-.132],[.423,-.187],[-.511,-.184]],.126,brushedIron,.016);
      block(side,[0,.017,.072],[.924,.204,.046],cavity,.042);
      if(full) {
        for(let j=0;j<8;j++) {
          const slot=group(side,[-.371+j*.106,.017,.107],[0,0,-s*.27]);
          block(slot,O,[.047,.15,.018],j%3===1?bronze:iron,.086);
          block(slot,[.028,0,.013],[.024,.152,.022],charcoal,.113);
        }
      } else block(side,[0,.017,.108],[.799,.059,.017],steel);
      if(full) {
        const brake=group(g,[s*.341,0,3.626],[0,s*pi/2,0]);
        for(let j=0;j<3;j++) {
          const cell=group(brake,[j*.174-.174,0,0],[0,0,-s*.207]);
          block(cell,O,[.114,.311,.033],cavity,.185);
          block(cell,[0,0,.021],[.067,.211,.017],black,.165);
          block(cell,[.021,0,.034],[.021,.187,.009],red,.045);
        }
        bolt(brake,[-.26,.114,.013],Z,.018);
        bolt(brake,[.262,-.105,.013],Z,.018);
        bar(g,[s*.29,.241,1.285],[s*.293,.243,2.264],.053,.064,steel);
        bar(g,[s*.274,-.153,1.901],[s*.243,-.16,2.713],.067,.082,steel);
        caution(group(g,[s*.272,.041,.657],[0,s*pi/2,0]),O,X,Y,.316,.123,3);
      }
    }
  }

  function riveter() {
    marineCore(root);
    marineHead(root);
    const stock=[-.88,3.617,.884], muzzle=[.756,3.251,4.512];
    const aim=rig(root,'recoil',stock);
    // The two grips, breech and both forearms share the same recoil. The
    // upper sleeves withdraw inside the fixed shoulder bells on discharge.
    const grip=(t,y)=>at(lerp(stock,muzzle,t/4),Y,y);
    for(const s of sides) {
      const near=s<0, shoulder=[s*1.394,4.196,near?.053:.492];
      marineLeg(s);
      if(full)drive(root,[s*.956,4.187,shoulder[2]],.377,.762,s);
      marineShoulder(root,s,shoulder);
      marineArm(aim,s,shoulder,near?[-1.839,2.921,.613]:[1.314,2.814,1.359],
        near?grip(.72,-.394):grip(1.863,-.398));
    }
    marineGun(aim,stock,muzzle);
    ammoFeed(aim);
  }

  // Role-specific exterior service racks.  Every ground chassis gets one
  // compact, visible load path at high LOD: a protected junction box, paired
  // hydraulic links and two real cable routes.  They intentionally sit on
  // the fixed chassis rather than a weapon/leg rig, so animation and combat
  // bounds retain their authored ownership.
  function groundHardware(kind) {
    if(!full)return;
    const specs=[
      ['Riveter • dorsal recoil manifold',[0,4.02,-.792],[.82,.31,.47],[-.28,.03,-.35],[.28,.03,.45]],
      ['Switchcat • hunter power manifold',[0,2.176,-1.474],[.66,.24,.39],[-.23,.02,-.29],[.23,.02,.37]],
      ['Gantry • manipulator pressure manifold',[0,2.591,-1.21],[.78,.27,.46],[-.26,.02,-.33],[.26,.02,.41]],
      ['Jackstay • siege return manifold',[0,4.106,-.613],[.86,.3,.49],[-.29,.02,-.37],[.29,.02,.45]],
      ['Ballast • turret coolant manifold',[0,2.452,-1.301],[.91,.3,.52],[-.31,.02,-.39],[.31,.02,.47]],
      ['Long Division • rail pressure manifold',[0,2.357,-1.584],[1.02,.32,.56],[-.36,.02,-.42],[.36,.02,.5]],
    ][kind];
    const [name,at,size,lo,hi]=specs;
    const g=group(root,at);g.name=name;
    const [w,h,d]=size;
    block(g,O,size,charcoal,.18);
    plate(g,[0,h*.01,d*.52],X,Y,rect(w*.79,h*.61,.19),.041,brushedIron,.014);
    grille(g,[0,h*.012,d*.549],X,Y,w*.58,h*.25,5);
    for(const s of sides){
      ram(g,[s*w*.31,-h*.31,-d*.31],[s*w*.25,h*.28,d*.29],.047,steel,.46);
      cable(g,[[s*w*.36,-h*.14,-d*.37],[s*w*.48,-h*.05,-d*.11],[s*w*.45,h*.11,d*.18],[s*w*.31,h*.18,d*.43]],.026,black);
      bolt(g,[s*w*.33,h*.17,d*.56],Z,.018,nickel);
    }
    // These short struts expose the actual force direction from rack to hull.
    bar(g,lo,hi,.066,.054,iron,.13);
    bar(g,[lo[0],lo[1]-.08,lo[2]],[hi[0],hi[1]-.08,hi[2]],.041,.041,bronze,.12);
  }

  const assemblies=[riveter,switchcat,gantry,jackstay,ballast,longDivision];
  assemblies[index]();
  groundHardware(index);
  return finishCairn(root, detail);
}
export const views=[[-.558,.096],[-.866,.15],[-.966,.206],[-.751,.089],[-.711,.224],[-.98,.232]];
