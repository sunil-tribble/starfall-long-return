import {PI,tau,sin,cos,sides,span,node,joint} from './beasts-forge.mjs'

const T=globalThis.THREE
const surfaces=new Map()

// Painted shadows survive the flattened rank batches. The close models
// also pick up the volume shadow cast by the overlapping plates.
export function enamel(mesh,cols,attenuation){
  const {geometry}=mesh,n=geometry.attributes.position.count,rows=n/cols-1
  const rgb=new Float32Array(n*3)
  for(let i=0;i<n;i++){
    const shade=attenuation(i%cols/(cols-1),Math.floor(i/cols)/rows)
    rgb[3*i]=shade;rgb[3*i+1]=shade*.978;rgb[3*i+2]=shade*.941
  }
  geometry.setAttribute('color',new T.BufferAttribute(rgb,3))
}

// A rubbed gilt design on the plates, laid out along the ribs rather
// than projected in world space. Reuse the die on both sizes of mount.
function die(p,bump){
  const tile=document.createElement('canvas')
  const w=tile.width=768,h=tile.height=512,c=tile.getContext('2d')
  const dark=bump?'#313131':p?'#78461b':'#390e16'
  const mid=bump?'#a3a3a3':p?'#d99939':'#ae5323'
  const light=bump?'#e3e3e3':p?'#ffe9aa':'#ffa354'
  const base=bump?'#7c7c7c':p?'#f7ead3':'#8e1828'
  c.fillStyle=base;c.fillRect(0,0,w,h)
  function chase(path,size){
    const d=new Path2D(path)
    for(const [color,width] of [[dark,1],[light,.73],[mid,.44]]){
      c.strokeStyle=color;c.lineWidth=width*size;c.stroke(d)
    }
  }
  const count=p?4:8
  const pitch=w/count
  for(let i=0;i<count;i++){
    const wash=c.createLinearGradient(i*pitch,0,(i+1)*pitch,0)
    wash.addColorStop(0,dark);wash.addColorStop(.21,base);wash.addColorStop(.79,base);wash.addColorStop(1,dark)
    c.globalAlpha=.37
    c.fillStyle=wash;c.fillRect(i*pitch,0,pitch,h)
    c.globalAlpha=.78
    for(const s of sides){
      c.save();c.translate(pitch*(i+.5),0);c.scale(s*pitch/192,1)
      if(p){
        chase('M0 48 C0 154 119 179 57 274 C11 333 7 250 40 254 Q56 257 44 273',6)
        chase('M0 96 C8 131 54 172 43 199 Q31 220 0 254 C31 309 42 348 0 422',4)
        chase('M79 101 Q42 112 82 198 Q54 135 25 127',4)
        chase('M46 410 Q21 389 53 342 Q72 304 90 312 C67 343 78 386 46 410',5)
      }else{
        chase('M0 48 L69 164 L51 219 L0 154',9)
        chase('M0 190 L58 276 L68 358 L0 288',7)
        chase('M0 331 L66 394 L30 391 L0 447',8)
      }
      c.restore()
    }
    for(let j=0;j<30;j++){
      c.fillStyle=j%3?dark:light
      c.beginPath();c.arc(pitch*(i+.5),47+14*j,2.1,0,tau);c.fill()
    }
  }
  c.globalAlpha=1
  for(const y of [23,37,457,477])chase('M0 '+y+' H768',6)
  let state=p?239857:78363
  const random=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296)
  for(let i=0;i<5600;i++){
    const x=w*random(),y=h*random()
    const len=2+random()**8*54
    c.globalAlpha=random()*(i<4800?.18:.57)
    c.lineWidth=.52+random()**3*1.46
    c.strokeStyle=i%2?light:dark
    c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y+len*(random()-.5)*1.43);c.stroke()
  }
  const texture=new T.CanvasTexture(tile)
  if(!bump)texture.encoding=T.sRGBEncoding
  texture.anisotropy=4
  return texture
}

export function chasing(k,mesh,cols){
  if(!k.full||typeof document==='undefined')return
  const {p}=k
  const key=p?'ivory':'garnet'
  if(!surfaces.has(key)){
    const paint=new T.MeshStandardMaterial({map:die(p,false),bumpMap:die(p,true),bumpScale:.0016,
      metalness:p?.39:.56,roughness:p?.37:.34,side:T.DoubleSide,vertexColors:true})
    paint.name=p?'Gilt palmettes':'Copper chevrons'
    surfaces.set(key,paint)
  }
  const geometry=mesh.geometry,n=geometry.attributes.position.count,rows=n/cols
  const uv=new Float32Array(2*n)
  for(let i=0;i<n;i++){
    uv[2*i]=(i%cols)/(cols-1)
    uv[2*i+1]=1-Math.floor(i/cols)/(rows-1)
  }
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  mesh.userData.baseTone=mesh.material.color
  mesh.material=surfaces.get(key)
}


// The glass rides inside a split brass lid. Sections normal to the long
// axis are circular, so the moving lid can close over the cornea without
// clipping it. The narrow grooves in the iris catch the army colour.
export function aperture(k,mask,s,elephant){
  const {p,m,wire,patch,oval,motion}=k
  const r=elephant?.054:.034
  const frame=node(mask,[-s*.005,elephant?-.006:.009,elephant?.079:.027],[0,0,s*(elephant?.115:.227)])
  frame.scale.setScalar(r)
  const eye=joint(frame,[0,0,0],'Iris'),lid=joint(frame,[0,0,0],'Brow')
  const width=elephant?1.86:2.43
  const lens=m.black.clone()
  lens.color.set(0x08080b);lens.metalness=.23;lens.roughness=.116
  const iris=m.glass.clone()
  iris.emissiveIntensity=1.79
  const shell=(u,v,d=0)=>{
    const t=PI*(u-.5),a=sin(t),h=cos(t)*(1.055+d)
    return [width*a,h*sin(v),h*cos(v)]
  }
  oval(frame,lens,[0,0,0],[width,1,1],21)
  const dx=elephant?.399:.451,dy=elephant?.418:.223
  const ray=(u,v,d=0)=>{
    const a=tau*u, x=(dx+(.985-dx)*v)*cos(a),y=(dy+(.936-dy)*v)*sin(a)
    return [x,y,Math.sqrt(1.191-x*x/(width*width)-y*y)+d]
  }
  const fibres=patch(eye,iris,ray,84,5,true)
  enamel(fibres,85,(u,v)=>{
    const grain=.53+.23*cos(31*u*tau+v)+.18*cos(43*u*tau+2*v)+.19*cos(15*u*tau+v*v)
    return .075+grain*(1.64-.51*sin(u*tau))*sin(PI*v)**.63
  })
  for(let i=0;i<39;i++){
    const u=i/39,v=.151+.134*sin(3*i)
    wire(eye,i%4===0?m.gold:i%3?m.glass:m.light,span(3,t=>ray(u+.011*t,v+t*(.479+.188*sin(1.73*i)),.018)),.012,3)
  }
  oval(eye,m.light,[0,0,.902],[dx+.092,dy+.082,.248],24)
  wire(eye,m.old,span(36,u=>ray(u,.96,.019)),.028)
  // The sun and horizon reflected in the glass stay on the mask as
  // the gaze shifts beneath them.
  oval(frame,m.ivory,[-.268,.271,1.132],[.174,.069,.038],10,[0,0,.192])
  oval(frame,m.light,[-.494,.216,1.088],[.062,.044,.036],8)
  wire(frame,iris,span(14,t=>[(t-.5)*1.38,-.513+.128*sin(PI*t),.889+.128*sin(PI*t)]),.027)
  for(const upper of [false,true]){
    const g=upper?lid:frame
    const shape=(u,v,d=0)=>shell(u,(upper?1:-1)*(.879-.29*sin(PI*u)+1.32*v),.154+d)
    const panel=patch(g,upper?m.plate:m.dark,shape,22,5,!upper)
    enamel(panel,23,(u,v)=>.39+.577*sin(PI*u)*sin(PI*v))
    wire(g,m.black,span(22,u=>shape(u,0,.012)),.071,4)
    wire(g,upper?m.gold:m.old,span(22,u=>shape(u,.102,.012)),.062,4)
    wire(g,m.trim,span(22,u=>shape(u,.172,.014)),.022,4)
    if(upper)for(const i of sides)for(let j=0;j<3;j++)
      oval(g,p?m.old:m.gold,shape(.5+i*(.222+j*.054),.242,.022),[.046,.046,.046],6)
  }
  motion.push(({breath,move,phase,recoil,attack,brace,input})=>{
    const blink=Math.max(0,cos(.91*breath+1.736+.252*sin(.73*breath)+s*.011))**164
    const dart=sin(breath*.71)**5*(1-attack)
    eye.rotation.y=.106*dart+.034*move*sin(tau*phase)-s*(.092*brace+.138*attack)
    eye.rotation.x=-.036*cos(breath*1.6)+.035*attack
    lid.rotation.x=-.112+.072*sin(breath)+.185*brace+.093*attack+
      1.415*Math.max(blink,recoil,input?.fall??0)
  })
}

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
