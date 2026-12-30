import { X, Y, O, sides, movingSurface } from './machines-forge.mjs';

const T=globalThis.THREE;

// One continuous belt per side. Keep each cleat rigid around the idlers,
// updating the already welded shadow-casting mesh only on the close rig.
export function tread(f,parent,r,l,count,speed) {
  const {p,block,cyl}=f;
  const half=2*l+Math.PI*r, pitch=2*half/count;
  const link=new T.Group();
  block(link,O,[.491,.069,pitch*.951],p.dark,0);
  block(link,[0,.037,0],[.442,.023,pitch*.791],p.iron,0);
  cyl(link,[0,-.008,pitch*.49],X,.026,.514,p.bronze,8);
  for(const s of sides) {
    block(link,[s*.107,.055,0],[.206,.021,pitch*.286],p.steel,0,[0,s*.211,0]);
    cyl(link,[s*.174,.059,-.016],Y,.015,.018,p.bright,6);
  }
  link.updateMatrixWorld(true);
  const point=new T.Vector3(), basis=new T.Matrix3();
  const xyz=[], axes=[], colors=[], surfaces=[], triangles=[];
  for(const {geometry:g,material:m,matrixWorld:matrix} of link.children) {
    const {position,normal}=g.attributes, start=xyz.length/3;
    basis.getNormalMatrix(matrix);
    for(let i=0;i<position.count;i++){
      point.fromBufferAttribute(position,i).applyMatrix4(matrix).toArray(xyz,xyz.length);
      point.fromBufferAttribute(normal,i).applyNormalMatrix(basis).toArray(axes,axes.length);
      colors.push(m.color.r+.012,m.color.g+.006,m.color.b+.002);
      surfaces.push(m.metalness,m.roughness,0);
    }
    for(const index of g.index.array)triangles.push(index+start);
  }
  const g=new T.BufferGeometry();
  for(const [name,source] of [['position',xyz],['normal',axes],['color',colors],['surface',surfaces]]) {
    const data=new Float32Array(source.length*count);
    for(let j=0;j<count;j++)data.set(source,j*source.length);
    g.setAttribute(name,new T.BufferAttribute(data,3));
  }
  const indices=[];
  for(let j=0;j<count;j++)for(const index of triangles)indices.push(index+j*xyz.length/3);
  g.setIndex(indices);
  const belt=movingSurface(parent,g,'Lohakar tread');
  let last;
  f.tick((time,move)=>{
    // Advance by roller surface travel, wrapping by one identical link.
    // The two shorter travel lanes keep their fixed, baked silhouette.
    const scroll=move>.01?(r*speed*time)%pitch:0;
    if(last===scroll)return;
    last=scroll;
    const {position,normal}=belt.geometry.attributes;
    const v=position.array,n=normal.array;
    for(let j=0;j<count;j++){
      const along=(j+.5)*pitch+scroll, phase=along%half;
      const sign=along>=2*half||along<half?1:-1;
      const turn=Math.max(0,(phase-2*l)/r);
      const c=sign*Math.cos(turn),s=sign*Math.sin(turn);
      const y=r*c,z=phase<2*l?sign*(phase-l):sign*l+r*s;
      for(let i=1,k=j*xyz.length;i<xyz.length;i+=3) {
        v[k+i]=y+c*xyz[i]-s*xyz[i+1];
        v[k+i+1]=z+s*xyz[i]+c*xyz[i+1];
        n[k+i]=c*axes[i]-s*axes[i+1];
        n[k+i+1]=s*axes[i]+c*axes[i+1];
      }
    }
    position.needsUpdate=normal.needsUpdate=true;
  });
}
