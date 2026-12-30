// Shared surface construction. Write directly to one indexed buffer per
// finish so even individual hair locks and filigree share draw calls.
const T=globalThis.THREE;
const {sin,cos,PI}=Math;
export const tau=PI*2;
export const sides=[-1,1];
const vec=point=>new T.Vector3(...point);

export function atelier(id,detail) {
  const group=new T.Group();
  const high=detail===2,mid=detail>0,n=(a,b,c)=>high?a:mid?b:c;
  let seed=71*id.charCodeAt(0)+Number(id.slice(1));
  function rand() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const batches=[];
  function finish(name,metalness,roughness,map=null,Material=T.MeshStandardMaterial) {
    const material=new Material({vertexColors:true,roughness,metalness,map});
    material.name=id+' '+name;
    const out={position:[],color:[],index:[],uv:[],material};
    batches.push(out);
    return out;
  }
  function bake() {
    for(const batch of batches) {
      const {position,color,index,uv,material,batchColor}=batch;
      const morph=batch.morph||batch.brow;
      if(!index.length)continue;
      const geo=new T.BufferGeometry();
      for(const [name,attr,size] of [['position',position,3],['color',color,3],['uv',uv,2]]) {
        if(attr.length)geo.setAttribute(name,new T.Float32BufferAttribute(attr,size));
      }
      if(batch.shaft)geo.setAttribute('shaft',new T.Float32BufferAttribute(batch.shaft,3));
      if(batchColor)geo.setAttribute('batchColor',new T.Float32BufferAttribute(batchColor,3));
      if(morph){
        // The hair, portrait and eyelid rigs each use a subset of these
        // actions. Retain names so a beardless character can omit the jaw.
        geo.morphAttributes.position=[];
        for(const key of ['morph','jaw','wince','lift','flutter','wave','brow']){
          if(!batch[key])continue;
          const pose=new T.Float32BufferAttribute(batch[key],3);
          pose.name=key;
          geo.morphAttributes.position.push(pose);
        }
      }
      geo.setIndex(index);
      geo.computeVertexNormals();
      if(morph&&batch.relight){
        // The brow furrow and rolling lid expose different planes during
        // the motion. Recalculate their normals once for the end pose.
        geo.morphAttributes.normal=geo.morphAttributes.position.map(position=>{
          const posed=new T.BufferGeometry();
          posed.setIndex(geo.index);
          posed.setAttribute('position',position);
          posed.computeVertexNormals();
          return posed.attributes.normal;
        });
      }
      const mesh=new T.Mesh(geo,material);
      mesh.castShadow=mesh.receiveShadow=true;
      mesh.name=material.name;
      if(material.map||morph||batch.separate)mesh.userData.joint=true;
      if(morph||batch.separate)batch.mesh=mesh;
      if(material.userData.baseTone!==undefined)mesh.userData.baseTone=material.userData.baseTone;
      if(batch.mount){
        mesh.position.copy(batch.mount.position).negate();
        batch.mount.add(mesh);
      }else group.add(mesh);
    }
    return group;
  }
  const c=new T.Color();
  function grid(out,tone,across,along,profile,loop=true,caps=false) {
    const offset=out.position.length/3,width=loop?across:across+1;
    c.set(tone);
    if(T.ColorManagement.legacyMode)c.convertSRGBToLinear();
    for(let i=0;i<=along;i++)for(let j=0;j<width;j++) {
      const [x,y,z,level=1,u,v,red=1,green=1,blue=1]=profile(j/across,i/along,j,i);
      out.position.push(x,y,z);
      out.color.push(c.r*level*red,c.g*level*green,c.b*level*blue);
      if(out.material.map)out.uv.push(u??j/across,v??i/along);
      if(i<along&&j<across) {
        const a=offset+i*width+j,b=offset+i*width+(j+1)%width;
        out.index.push(a,b,b+width,a,b+width,a+width);
      }
    }
    if(caps)for(let j=1;j<across-1;j++) {
      const end=offset+width*along;
      out.index.push(offset,offset+j+1,offset+j,end,end+j,end+j+1);
    }
  }
  function jewel(out,tone,[cx,cy,cz],w,h=w,d=w,count=n(8,6,4),rows=n(6,4,2),rotation=0) {
    grid(out,tone,count,rows,(u,v)=>{
      const t=(v-.5)*PI, x=w*cos(t)*sin(tau*u),y=h*sin(t);
      return [cx+cos(rotation)*x-sin(rotation)*y,cy+sin(rotation)*x+cos(rotation)*y,cz+d*cos(t)*cos(tau*u)];
    });
  }
  // Transport a section along a spline. A section has the same angular
  // orientation at both ends of a curl, even when its curvature reverses.
  function sweep(out,tone,controls,radius,segments=controls.length-1,width=n(6,4,3),flatten=1,striated=false) {
    const curve=new T.CatmullRomCurve3(controls.map(vec),false,'catmullrom',.48);
    const tangent=new T.Vector3(),normal=new T.Vector3(),binormal=new T.Vector3();
    const pt=new T.Vector3(),previous=new T.Vector3();
    const values=Array.isArray(radius)?radius:null;
    const highlight=striated?Array.from({length:width},(_,i)=>(.46+.81*rand())*(i%2?1.35:.82)):null;
    let r;
    grid(out,tone,width,segments,(u,v,j)=>{
      if(j===0) {
        curve.getPoint(v,pt);
        curve.getTangent(v,tangent);
        if(!v) {
          previous.set(0,0,1);
          if(Math.abs(tangent.z)>.9)previous.set(0,1,0);
        }
        normal.crossVectors(previous,tangent).normalize();
        binormal.crossVectors(tangent,normal);
        previous.copy(binormal);
        const pos=v*((values?.length||1)-1),i=Math.floor(pos);
        r=values?values[i]+((values[i+1]??0)-values[i])*(pos-i):radius;
      }
      const a=cos(u*tau)*r,b=sin(u*tau)*r*flatten;
      const light=striated?highlight[j]*(.74+.26*sin(PI*v)):1;
      return [pt.x+a*normal.x+b*binormal.x,pt.y+a*normal.y+b*binormal.y,pt.z+a*normal.z+b*binormal.z,light];
    },true,true);
  }
  return {group,id,high,mid,n,rand,finish,bake,grid,jewel,sweep};
}
