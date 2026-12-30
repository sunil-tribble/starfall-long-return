import {PI,tau,sin,cos,sides,span} from './beasts-forge.mjs'

const T=globalThis.THREE
const surfaces=new Map()

// Follow each curved tusk in arc coordinates. The upper and lower pairs
// share the same chasing pattern even though their bend and taper differ.
function engraving(ivory,relief){
  const tile=document.createElement('canvas')
  const w=tile.width=512,h=tile.height=1536,c=tile.getContext('2d')
  const shade=c.createLinearGradient(0,0,0,h)
  function ink(copper,bone,height){return relief?height:ivory?bone:copper}
  shade.addColorStop(0,ink('#37190d','#ae7040','#433'))
  shade.addColorStop(.335,ink('#633214','#bd8147','#544'))
  shade.addColorStop(.39,ink('#b87239','#ecd3a7','#888'))
  shade.addColorStop(.56,ink('#ce8944','#f1d6b3','#999'))
  shade.addColorStop(.64,ink('#ce8548','#b16f31','#888'))
  shade.addColorStop(.714,ink('#bb6b29','#edceb2','#999'))
  shade.addColorStop(1,ink('#f7b95a','#fff1cf','#aaa'))
  c.fillStyle=shade;c.fillRect(0,0,w,h)
  let seed=1619
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const shadow=ink('#71310d','#69360d','#252525')
  const polish=ink('#f9bf68','#fff3cc','#cdcdcd')
  // Fine lengthwise grain beneath a short band of radial growth lines.
  c.lineCap='round'
  for(let i=0;i<432;i++){
    const x=w*random(),y=h*random(),length=19+428*random(),wave=27*random()-13
    c.globalAlpha=.08+.18*random()
    c.strokeStyle=i%3?polish:shadow
    c.lineWidth=random()*2.6
    c.beginPath();c.moveTo(x,y)
    c.quadraticCurveTo(x-wave,y+length*.38,x+wave*.31,y+length)
    c.stroke()
  }
  for(let i=0;i<162;i++){
    const x=w*random(),y=h*random(),d=random()*126
    c.globalAlpha=random()*.19
    c.lineWidth=.5+random()*2
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+d*.79,y-7,x+d,y+4);c.stroke()
  }
  c.globalAlpha=1
  if(!ivory){
    const line=(path,color,width)=>{
      c.strokeStyle=color;c.lineWidth=width;c.stroke(new Path2D(path))
    }
    const vine='M0 0 C-39 23 -52 55 -12 78 C24 98 8 118 -3 113 C-16 106 0 92 7 108'
    const leaf='M-38 138 Q-65 102 -36 67 Q-44 91 -24 100 Q-44 102 -38 138'
    for(let j=0;j<6;j++)for(let i=0;i<4;i++){
      c.save();c.translate(64+128*i,526+140*j)
      for(const s of sides){
        c.scale(s,1)
        for(const path of [vine,leaf]){
          line(path,polish,6.7)
          line(path,shadow,4.6)
          line(path,relief?'#727272':'#d18339',1.5)
        }
        for(let n=0;n<5;n++){
          const t=n*.284
          c.fillStyle=shadow;c.beginPath();c.arc(39+7*sin(t),17+35*cos(t),2.7,0,tau);c.fill()
        }
        c.scale(s,1)
      }
      c.beginPath();c.moveTo(0,23);c.lineTo(11,47);c.lineTo(0,64);c.lineTo(-11,47);c.closePath()
      c.fillStyle=shadow;c.fill();c.strokeStyle=polish;c.lineWidth=2.8;c.stroke()
      c.restore()
    }
    for(const y of [514,522,1363,1376]){
      c.fillStyle=polish;c.fillRect(0,y,w,5)
      c.fillStyle=shadow;c.fillRect(0,y-3,w,3)
    }
  }
  const texture=new T.CanvasTexture(tile)
  if(!relief)texture.encoding=T.sRGBEncoding
  texture.anisotropy=4
  return texture
}

export function blade(k,parent,at,n){
  const {m,p,skin}=k,base=p?m.ivory:m.gold
  const rows=32
  const rings=span(rows,t=>span(n,u=>at(t).ring(u*tau)))
  const tusk=skin(parent,base,rings,{wrap:false})
  const geometry=tusk.geometry,normals=geometry.attributes.normal
  const uv=new Float32Array(normals.count*2),axis=new T.Vector3(),other=axis.clone()
  // One seam in the engraving, none in the polished surface normals.
  for(let i=0;i<=rows;i++){
    const a=i*(n+1),b=a+n
    axis.fromBufferAttribute(normals,a).add(other.fromBufferAttribute(normals,b)).normalize()
    axis.toArray(normals.array,3*a);axis.toArray(normals.array,3*b)
    for(let j=0;j<=n;j++){
      uv[2*(a+j)]=j/n
      uv[2*(a+j)+1]=1-i/rows
    }
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  if(typeof document!=='undefined'){
    if(!surfaces.has(p))surfaces.set(p,{map:engraving(p,false),bumpMap:engraving(p,true)})
    tusk.userData.baseTone=base.color
    tusk.material=new T.MeshStandardMaterial({...surfaces.get(p),
      metalness:p?.08:.74,roughness:p?.39:.31,bumpScale:p?.0013:.0027,side:T.DoubleSide})
    tusk.material.name=p?'Carved ivory':'Engraved bronze'
  }
  if(!p){
    for(let i=0;i<4;i++){
      const a=i*PI/2
      const line=span(21,u=>at(.335+.554*u).ring(a,.0006))
      k.wire(parent,m.old,line,.0025,3)
    }
  }
}
