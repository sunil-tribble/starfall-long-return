// A stamped plate has a bowed face, a folded bright edge and a recessed
// dark underside. Each station runs from left to right, top station first.
import {O, Z, group, mix, sides, poly} from './machines-forge.mjs';

const T=globalThis.THREE;
export function crown(f,g,o,rows,curve,m,rot=O,trim=f.p.trim) {
  const mount=group(g,o,rot), n=f.hi?12:f.mid?6:2;
  const face=[],index=[],loop=[];
  const point=([y,w,z=0,rise=0,offset=0],u)=>[u*w+offset,y+rise*u*u,z-curve*u*u];
  for(let j=0;j<rows.length;j++) for(let i=0;i<=n;i++) {
    const q=face.length/3;
    face.push(...point(rows[j],2*i/n-1));
    if(i&&j)index.push(q-n-2,q-1,q,q,q-n-1,q-n-2);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(face,3));
  geo.setIndex(index); geo.computeVertexNormals();
  mount.add(new T.Mesh(geo,m));

  const last=rows.length-1;
  for(let i=n;i>=0;i--)loop.push(point(rows[0],2*i/n-1));
  for(let j=1;j<last;j++)loop.push(point(rows[j],-1));
  for(let i=0;i<=n;i++)loop.push(point(rows[last],2*i/n-1));
  for(let j=last-1;j>0;j--)loop.push(point(rows[j],1));
  const rim=Math.min(.032,(rows[0][0]-rows[last][0])*.057);
  const lip=loop.map(([x,y,z])=>[x*1.038,y*1.045,z-.34*rim]);
  const inset=loop.map(([x,y,z])=>[x*1.071,y*1.069,z-1.82*rim]);
  const bead=loop.map(([x,y,z])=>[x*1.011,y*1.013,z+.34*rim]);
  function band(a,b,metal) {
    const v=[];
    for(let j=0;j<a.length;j++){
      const i=(j+1)%a.length;
      v.push(...a[i],...b[j],...b[i],...a[i],...a[j],...b[j]);
    }
    poly(mount,v,metal);
  }
  const back=([x,y,z])=>[x*.994,y*.986,z-4*rim];
  // The lower lip and inner face are visible under a raised shoulder.
  const inside=[];
  for(const i of index.slice().reverse())inside.push(...back(face.slice(i*3,i*3+3)));
  poly(mount,inside,f.p.iron);
  if(f.hi){
    band(loop,bead,trim===f.p.trim?f.p.glint:trim); band(bead,lip,trim);
    band(lip,inset,f.p.bronze);
    band(inset,loop.map(back),f.p.dark);
    for(const j of [0,last]) for(const s of sides) {
      const bolt=point(mix(rows[j].slice(0,3),rows[j?j-1:1],.23),s*.84);
      bolt[1]+=(rows[j][3]||0)*.7;
      bolt[0]+=(rows[j][4]||0);
      f.cyl(mount,bolt,Z,rim*.61,.023,f.p.bronze,9);
      f.cyl(mount,[bolt[0],bolt[1],bolt[2]+.014],Z,rim*.4,.014,f.p.bright,6);
    }
  }else band(loop,loop.map(back),trim);
  return mount;
}

export function louvres(f,g,o,w,h,n,rot=O) {
  if(!f.mid)return;
  const v=group(g,o,rot);
  f.block(v,O,[w,h,.045],f.p.black);
  for(let i=0;i<n;i++) {
    const y=h*((i+.5)/n-.5);
    f.block(v,[0,y,.026],[w*.89,h*.41/n,.042],f.p.steel,0,[.47,0,0]);
    if(f.hi)f.block(v,[0,y+h*.096/n,.05],[w*.84,.005,.004],f.p.bright,0);
  }
}
