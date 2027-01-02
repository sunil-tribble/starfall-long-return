// Dimensions are in head lengths. A positive Z coordinate faces the enemy.
import {byId} from '../grand/champions.mjs';
import {complexion} from './faces.mjs';
import {bodySkin} from './faces-skin.mjs';
import {finishes,burnish} from './armor-patina.mjs';
import {portraitTone} from './cast.mjs';
const T = globalThis.THREE;

// Shoulder width, plate, enamel, inlay, gem, guard shape and optional ceramic stock.
// The physique controls reach from the ribcage, not the length of a fighter's arms.
const suits={
  P13:[1,0xc4b3ae,0x162e63,0xefb762,0x09bde5,'lotus','ivory'],
  K13:[1.029,0xcf873f,0x702617,0xf8b550,0xff5716,'sun'],
  P18:[.92,0x2657a9,0x182953,0xf5ae42,0xff8f16,'spokes'],
  P19:[1.31,0x51375b,0x282035,0xc77837,0xe73cf7,'tusk'],
  P20:[.958,0xded0b8,0x137679,0xecd6a1,0x23e0d5,'wing','ivory'],
  P21:[.966,0x116355,0x172b4b,0xe4c584,0x68eccc,'star'],
  P22:[1.043,0xb47727,0x134e3c,0xf1b24b,0xf98a1e,'tiger'],
  P23:[1.097,0xa92b17,0x302343,0xea9645,0xff6503,'fire'],
  P24:[.924,0x185863,0x582b73,0xe1b559,0x13ece5,'plume'],
  P25:[1.064,0x2c3b78,0xd9cfbe,0xe5af5b,0x469efa,'swan'],
  K18:[.97,0xd8bc8a,0x74412a,0xcb752e,0xff9c34,'beads'],
  K19:[1.153,0x9c111a,0x321727,0xc68037,0xff2722,'wolf'],
  K20:[1.078,0xc9c9bc,0xa32717,0xde923d,0xff5515,'horse'],
  K21:[.896,0x512865,0x123d38,0xc69c4e,0x17d695,'dice'],
  K22:[1.157,0x6c3823,0x312025,0xd6985d,0xff740c,'bull'],
  K23:[.927,0xbdc4ce,0x83262d,0xe2b465,0xe54929,'arrow'],
  K24:[1.033,0x6c152e,0x311c31,0xe6a03a,0xe52846,'scorpion'],
  K25:[1.055,0x202840,0x701332,0xbd813f,0xff4034,'cobra'],
};
export const {sin, cos, PI:pi} = Math;
export const sides = [-1,1], tau=pi*2;
export const vec = a => new T.Vector3(...a);
export const mix = (a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const origin=[0,0,0];
export function group(parent,pos=origin,rot=origin,joint=false){
  const g=new T.Group(); parent.add(g);
  g.position.set(...pos); g.rotation.set(...rot);
  if(joint) g.userData.joint=true;
  return g;
}
export function forge(id,detail){
  const high=detail===2, mid=detail>0;
  const K=id[0]==='K', type=Number(id.slice(1)), hero=!!byId[id];
  const {weapon,archetype,high:stature}=byId[id]??{};
  const heavy=weapon==='mace',solar=id==='K13',elder=id==='K15',shade=type===8;
  const archer=type===3||weapon==='bow';
  const [bulk=heavy?1.166:shade?.891:type===5?.914:1,plate,enamel,inlay,jewel,device,stock]=suits[id]??[];
  const n=(a,b,c)=>high?a:mid?b:c;
  const mat=(color,metalness=.65,roughness=.33,emissive=0,emissiveIntensity=1)=>
    new T.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity});
  // Ivory ceramic and the lacquer over iron shift differently
  // in the two light rigs. Keep these linearized swatches common to all LODs.
  const gold=mat(K?0xe7aa66:0xeab86e,.917,.258), light=mat(0xffdf99,.943,.216),
    brass=mat(K?0xa96a39:0xba8547,.85,.387), steel=mat(K?0x817169:0xb1aca3,.904,.306),
    iron=mat(K?0x423738:0x423f4d,.811,.354), dark=mat(0x14131b,.065,.591),
    leather=mat(K?0x3c1712:0x33221c,.035,.683), ivory=mat(0xc8b5a5,.421,.378),
    blue=mat(K?(shade?0x542061:0x6f1b28):0x1c3071,.29,.333),
    // Planished solar plate takes broader hammer marks than polished trim.
    armor=solar?mat(plate,.925,.331):stock==='ivory'?mat(plate,ivory.metalness,ivory.roughness):device?mat(plate,.67,.351):
      elder?mat(0xd2cac0,.714):shade?(K?mat(0x372937):blue):K?mat(0x6f222a,.639,.386):ivory,
    accent=solar?mat(enamel,brass.metalness,brass.roughness):elder?steel:shade?(K?blue:ivory):device?mat(enamel,.296,.326):K?iron:blue,
    cloak=mat(K?(shade?0x64206a:0x891926):(shade||id==='P15'?0x1c3075:0xe67d08),.044,.641),
    hem=mat(0xf4b64e,.433,.457),
    energy=mat(K?(shade?0xf76cff:0xff650b):0x0389fa,.16,.23,K?(shade?0xcb16ff:0xff3703):0x03dfff,2.2),
    lens=mat(K?(shade?0xa944c8:0xdd3202):0x0089ae,.35,.17,K?(shade?0xa212e7:0xff2b00):0x00aede,.88),
    skin=bodySkin(id,complexion(id),false);
  // Tiny pieces such as knuckles stay in the armor batch. Neck and
  // upper arms keep a dedicated skin shader on the close rig.
  const skinDetail=high?bodySkin(id,complexion(id),true):skin;
  // Bare hands match a cast portrait.
  const tone=portraitTone(id);
  if(tone){
    skin.color.setRGB(...tone);
    if(skinDetail!==skin){
      // Its creases and pores absorb about half the light.
      skinDetail.color.setRGB(...tone).multiplyScalar(1.9);
      const {r,g,b}=skinDetail.color;
      skinDetail.pigment.set(r,g,b,skinDetail.pigment.w);
    }
  }
  if(device){
    gold.color.set(inlay);
    lens.color.set(jewel);lens.emissive.set(jewel);
    energy.color.set(jewel);energy.emissive.set(jewel);
    energy.emissiveIntensity=1.34;
    // Selective copper patination remains visible beside the gilding.
    if(id==='K18'||id==='K21'||id==='P19')brass.color.set(0x854a26);
  }
  // The gada and its matching guards take direct blows. Work their
  // softer gold and blued iron to a rougher finish than the filigree.
  if(heavy){
    ivory.metalness=.549;
    blue.metalness=.493;blue.roughness=.412;
    gold.roughness=.417;
    brass.roughness=.438;
    steel.roughness=iron.roughness=armor.roughness=.42;
  }
  const materials={gold,light,brass,steel,iron,dark,leather,ivory,blue,armor,accent,cloak,hem,energy,lens,skin};
  for(const [key,m] of Object.entries(materials)) m.name='Astra '+key;
  if(mid){
    // Refract the coloured inlay set into the gada. Self-lit cord
    // and shafts keep their own emission through a draw.
    finishes({gold:[gold,brass,light],plate:[steel,iron,ivory],enamel:[blue],
      hide:[leather,dark],stone:heavy?[lens,energy]:[lens],silk:[cloak,hem]});
    armor.userData.craft??=solar?gold.userData.craft:device||elder?steel.userData.craft:blue.userData.craft;
    accent.userData.craft??=solar?brass.userData.craft:blue.userData.craft;
  }
  if(high){
    lens.color.multiplyScalar(.67);
    energy.color.multiplyScalar(.87);
  }
  let serial=type*71;
  function mesh(g,m,geo,p=origin){
    const obj=new T.Mesh(geo,m);
    if(mid&&m.userData.craft)obj.userData.temper=(serial+=103)&255;
    g.add(obj); obj.position.set(...p); return obj;
  }
  // Cross sections go from the bottom to the top. Shared vertices keep the
  // broad sweeps smooth. Closely spaced rows form rolled metal edges.
  function strip(g,m,rows,wrap=false,caps=false){
    const w=rows[0].length, end=(rows.length-1)*w, ix=[];
    for(let i=0;i<end;i+=w){
      for(let j=0;j<(wrap?w:w-1);j++){
        const a=i+j,b=i+(j+1)%w;
        ix.push(a,b,b+w,a,b+w,a+w);
      }
    }
    if(caps) {
      // Duplicate both rims to keep the cap normals out of the curved walls.
      const lo=end+w,hi=lo+w;
      rows.push(rows[0],rows.at(-1));
      for(let i=1;i<w-1;i++) ix.push(lo,lo+i+1,lo+i,hi,hi+i,hi+i+1);
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3));
    geo.setIndex(ix); geo.computeVertexNormals();
    if(high&&caps) {
      // Broad plates sit over shadowed seams. Bake the ambient occlusion
      // into their inset rows so even tiny crevices survive mesh batching.
      const color=new Float32Array(rows.length*w*3);
      for(let i=0;i<rows.length;i++){
        const occlusion=i===0||i===rows.length-2?.49:i===1?.83:1;
        color.fill(occlusion,i*w*3,(i+1)*w*3);
      }
      geo.setAttribute('color',new T.BufferAttribute(color,3));
    }
    return mesh(g,m,geo);
  }
  const range=(count,f)=>Array.from({length:count},(_,i)=>f(i,i/(count-1)));
  function shell(g,m,profile,steps=n(22,10,6),sculpt=null){
    // At tactical zoom a rolled edge can be thinner than a pixel. Keep the
    // silhouette but merge its adjacent support loops on small turnings.
    if(!mid&&!sculpt&&profile.length>=4){
      profile=profile.filter(([y],i)=>i===0||i===profile.length-1||y-profile[i-1][0]>.093);
    }
    const piece=strip(g,m,profile.map(([y,x,z=x,dz=0,dx=0,keel=0],r)=>range(steps,j=>{
      const a=j*tau/steps, u=sin(a),v=cos(a);
      const p=[dx+x*u,y-keel*Math.abs(v)**4,dz+z*v];
      return sculpt?sculpt(p,u,v,r,a):p;
    })),true,true);
    if(mid&&m.userData.craft)burnish(piece,profile,steps);
    return piece;
  }
  function orb(g,m,p,x,y=x,z=x,steps=n(12,6,4)){
    const a=mesh(g,m,new T.SphereGeometry(1,steps,Math.ceil(steps*.66)),p);
    a.scale.set(x,y,z); return a;
  }
  function stud(g,m,p,r){
    return mesh(g,m,new T.OctahedronGeometry(r),p);
  }
  function rod(g,m,a,b,r,r2=r,k=n(10,5,4)){
    const v=vec(b).sub(vec(a));
    const o=mesh(g,m,new T.CylinderGeometry(r2,r,v.length(),k),mix(a,b,.5));
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    return o;
  }
  function ring(g,m,p,r,w,rot=origin,k=n(30,14,8)){
    const o=mesh(g,m,new T.TorusGeometry(r,w,n(6,3,3),k),p);
    o.rotation.set(...rot); return o;
  }
  function thread(g,m,points,w,k=(points.length-1)*n(3,1,1)){
    const curve=new T.CatmullRomCurve3(points.map(vec));
    return mesh(g,m,new T.TubeGeometry(curve,k,w,n(5,4,3),false));
  }
  // Extrude a variable-radius horn or strand along a parallel-transport frame.
  function horn(g,m,path,radii,count=n(18,9,5),slices=n(10,6,4)){
    const curve=new T.CatmullRomCurve3(path.map(vec)), frame=curve.computeFrenetFrames(count,false);
    return strip(g,m,range(count+1,(i,t)=>{
      const pt=curve.getPointAt(t), q=t*(radii.length-1), a=Math.floor(q);
      const r=radii[a]+((radii[a+1]??0)-radii[a])*(q-a);
      return range(slices,j=>pt.clone().addScaledVector(frame.normals[i],r*cos(j*tau/slices))
        .addScaledVector(frame.binormals[i],r*sin(j*tau/slices)).toArray());
    }),true,true);
  }
  // Convex repousse work, outlined in the local XY plane. The center ridge
  // and the chamfer follow the depth of the surrounding breastplate.
  function panel(g,m,pts,rise=.06,depth=.055){
    let row=pts.map(([x,y,z=0])=>[x,y,z]);
    if(row.reduce((v,[x,y],i)=>{const p=row[(i+1)%row.length];return v+x*p[1]-p[0]*y},0)<0)row.reverse();
    const center=origin.map((_,j)=>row.reduce((sum,p)=>sum+p[j],0)/row.length);
    if(!mid){
      // At a distance only the ridge and outline matter. Collapse the
      // chamfer and cap of each side into a fan around a single apex.
      const ix=[], w=row.length;
      for(let i=0;i<w;i++){
        const j=(i+1)%w;
        ix.push(i,j,w*2,w+j,w+i,w*2+1);
      }
      const geo=new T.BufferGeometry(), [x,y,z]=center;
      geo.setAttribute('position',new T.Float32BufferAttribute(
        [...row,...row,[x,y,z+rise],[x,y,z-depth]].flat(),3));
      geo.setIndex(ix); geo.computeVertexNormals();
      return mesh(g,m,geo);
    }
    const layer=(f,d)=>row.map(p=>{const a=mix(p,center,f);a[2]+=d;return a;});
    const rows=[layer(.01,-depth),row];
    if(high)rows.push(layer(.075,Math.min(.018,.49*rise)),layer(.435,.83*rise));
    rows.push(layer(.96,rise));
    const piece=strip(g,m,rows,true,true);
    piece.userData.band=row.length;
    piece.userData.rims=high?[24,216,231,91,144,40,130]:[24,216,144,40,130];
    return piece;
  }
  function leaf(g,m,p,len,width,angle=0,bend=0,vein=false){
    const h=group(g,p,[0,0,angle]);
    const edge=[[0,0,0],[width*.83,len*.29,bend*.1],[width,len*.53,bend*.24],
      [width*.71,len*.75,bend*.55],[0,len,bend],[-width*.71,len*.75,bend*.55],
      [-width,len*.53,bend*.24],[-width*.83,len*.29,bend*.1]];
    panel(h,m,mid?edge:[edge[0],edge[2],edge[4],edge[6]],width*.48,.023);
    if(high&&vein){
      thread(h,light,[[0,len*.05,.018],[0,len*.5,bend*.27+width*.51],[0,len*.93,bend*.92+.012]],.011);
      thread(h,gold,[...edge,edge[0]],.013);
    }
    return h;
  }
  function lotus(g,p,r,m=gold,count=n(7,5,3)){
    const h=group(g,p);
    for(let i=-Math.floor(count/2);i<=Math.floor(count/2);i++){
      const a=i*2.8/count;
      leaf(h,m,[0,0,-Math.abs(a)*r*.09],r*(1-.21*Math.abs(a)),r*.19,a,0,high&&r>.38);
    }
    orb(h,light,[0,0,.025],r*.145,r*.12,r*.075,6);
    return h;
  }
  // A stepped rose cut. Independent facets keep a hard optical break
  // under the moving key light, with deeper colour below the girdle.
  function rosette(g,p,r){
    const h=group(g,p);
    h.scale.setScalar(r);
    const pts=[],pigment=[];
    const point=(i,rad,z)=>[rad*sin(i*tau/12),rad*cos(i*tau/12),z];
    const face=(a,b,c,value)=>{
      pts.push(...a,...c,...b);
      for(let i=0;i<3;i++)pigment.push(value,value,value);
    };
    for(let i=0;i<12;i++){
      const low=point(i,.94,-.18),end=point(i+1,.94,-.18);
      const a=point(i,1,.063),b=point(i+1,1,.063);
      const c=point(i+.5,.71,.323),d=point(i+1.5,.71,.323);
      const e=point(i+1,.386,.46),f=point(i+2,.386,.46);
      face(a,low,end,.207);face(a,end,b,.287);
      face(a,b,c,i%2?.54:.226);
      face(c,b,d,.54+.36*sin(i*4.158));
      face(c,d,e,i%3?.842:.291);
      face(d,f,e,.772+.449*cos(i*1.864));
      face(e,f,[0,0,.517],.64+.24*sin(i*1.391));
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
    geo.computeVertexNormals();
    mesh(h,lens,geo);
    return h;
  }
  function seal(g,p,r,kind='gem'){
    const h=group(g,p);
    if(kind==='sun'||kind==='wheel'){
      const count=kind==='wheel'?n(12,10,7):n(16,12,8);
      for(let i=0;i<count;i++){
        const a=i*tau/count, j=group(h,origin,[0,0,a]);
        if(kind==='sun') leaf(j,i%2?gold:brass,[0,r*.63,0],r*(i%2?1.5:1.13),r*(high?.26:.361),.12,-r*.38,high&&r>.24);
        else {
          rod(j,gold,[0,r*.65,0],[0,r*2.4,0],r*.14);
          if(mid)rod(j,energy,[0,r*1.09,r*.115],[0,r*2.15,r*.115],r*.056);
        }
      }
      if(kind==='wheel')ring(h,gold,origin,r*2.31,r*.15);
    }
    orb(h,brass,origin,r*1.08,r*1.08,r*.41);
    const bezel=high||mid&&r>.188;
    if(bezel)ring(h,light,[0,0,r*.29],r*.9,r*.09);
    const sun=kind==='sun';
    if(high&&!sun){
      orb(h,iron,[0,0,r*.305],r*.823,r*.823,r*.178,16);
      ring(h,gold,[0,0,r*.416],r*.634,r*.049,origin,24);
      rosette(h,[0,0,r*.413],r*.597);
      for(let i=0;i<12;i++){
        const a=i*tau/12;
        if(i%2===0){
          rod(h,gold,[r*.824*sin(a),r*.824*cos(a),r*.328],
            [r*.529*sin(a),r*.529*cos(a),r*.531],r*.093,r*.041,6);
        }else{
          stud(h,light,[r*.743*sin(a),r*.743*cos(a),r*.399],r*.076);
        }
      }
      return h;
    }
    orb(h,sun?gold:lens,[0,0,r*.28],r*.74,r*.74,r*.32,n(16,8,5));
    if(bezel){
      ring(h,sun?brass:gold,[0,0,r*.52],r*.46,r*.052);
      orb(h,sun?light:energy,[0,0,r*.55],r*.29,r*.29,r*.13,8);
    }
    if(high)for(let i=0;i<18;i++) stud(h,light,[sin(i*tau/18)*r*.67,cos(i*tau/18)*r*.67,r*.44],r*.073);
    return h;
  }
  // Pleat coordinates carry the gold edging, even as a streamer curves away.
  function cloth(g,m,fn,nu=n(20,10,5),nv=n(12,6,3),trim=hem){
    const rows=range(nu+1,(_,u)=>range(nv+1,(_,v)=>fn(u,v)));
    // The field's shared finish is double-sided.
    m.side=T.DoubleSide;
    strip(g,m,rows);
    if(mid&&trim)for(const edge of [0,1]){
      const line=rows.map(r=>r[edge*nv]);
      thread(g,trim,line,.018,nu);
      if(high)thread(g,trim,range(nu+1,(_,u)=>fn(u,edge?.93:.07)),.009,nu);
    }
  }
  return {id,K,type,hero,skinDetail,heavy,solar,elder,shade,archer,weapon,archetype,stature,bulk,device,n,mid,high,mat,mesh,range,strip,shell,orb,stud,
    rod,ring,thread,horn,panel,leaf,lotus,seal,rosette,cloth,...materials};
}
