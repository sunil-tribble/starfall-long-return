// Oruun Fold • The crystal is grown through the stone. Opal, basalt and
// interference fringes are colored in object space so the cuts stay continuous.
import { finish as quarryFinish, mineral as quarryMaterial } from '../../../src/armada/finish.js';
const T = globalThis.THREE
const {PI, sin, cos, pow, abs, max, min} = Math
const tau = 2*PI
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z)
const mix = (a,b,t) => a+(b-a)*t
const lerp = (a,b,t) => a.clone().lerp(b,t)
const sub = (a,b) => a.clone().sub(b)
const delta = (a,x,y,z) => V(a.x+x, a.y+y, a.z+z)
const center = pts => pts.reduce((v,p)=>v.add(p),V()).divideScalar(pts.length)
const keep = v => v
const sat = x => max(0,min(1,x))
const rgb = hex => [16,8,0].map(s => pow((hex>>s & 255)/255,2.2))
const tone = (c,t) => c.map(x=>sat(x*t))
const blend = (a,b,t) => a.map((x,i)=>mix(x,b[i],t))
const spline = (pts,n) => new T.CatmullRomCurve3(pts).getPoints(n)
const axis = (a,b) => sub(b,a).normalize()
const h = (x,y,z) => {
  const n = sin(74.13*x+17.49*y+29.13*z)*14378.225
  return n-Math.floor(n)
}
const strata = [
  0x512b58,0x75422f,0x563952,0x3f4475,0x275d80,0x2e6970,0x6d6534,0x8f572e
].map(rgb)
function spectrum(t) {
  const x=(t-Math.floor(t))*strata.length, i=Math.floor(x)
  return blend(strata[i], strata[(i+1)%strata.length], x-i)
}
// Base tint, roughness, metalness, light, power, opacity.
const media = {
  stone: [0x161722, .91,.24],
  slate: [0x202132, .88,.28],
  jet:   [0x090a12, .9,.31],
  void:  [0x04050a, .92,.35],
  rim:   [0x283247, .62,.34],
  pale:  [0x404a61, .48,.38],
  pearl: [0x53445e, .39,.57,0x604660,.055],
  foil:  [0x51445a, .37,.55,0x493540,.061],
  bronze:[0x4b2a17, .52,.54,0x8c4315,.09],
  gold:  [0xc07622, .44,.62,0xdd821e,.74],
  spark: [0xd69a45, .34,.42,0xdf8428,1.26],
  silver:[0x75829a, .31,.48,0x67819a,.24],
  film:  [0x4f456c, .25,.37,0x65547c,.11,.17],
  veil:  [0x4e405c, .68,.53,0x513f70,.025,.056],
  glaze: [0x4b496a, .58,.46,0x56507d,.036,.087],
  halo:  [0x65517b, .29,.39,0x755391,.12,.28],
  glass: [0x41647a, .28,.42,0x4e7898,.075,.56],
  night: [0x1d1931, .94,.51,0x2c283f,.49],
  nova:  [0xe1e9ff, .42,.16,0xb4cfff,1.14],
  violet:[0x785f9a, .67,.43,0x885599,.51],
  aurora:[0x4e4161, .71,.12,0x654977,.045,.18],
  cabin: [0xf8963c, .54,.28,0xff7704,.82],
  mist:  [0x9293b9, .81,.34,0xbd98c2,.28,.118],
  light: [0xf3c879, .55,.29,0xff932e,.78,.092],
  corona:[0xeb9a65, .74,.22,0xea723a,.53,.042],
  dust:  [0x8884a3, .81,.32,0xb6b0e0,.43],
  ember: [0xf4c58e, .53,.27,0xf9933e,.68]
}
const tint=Object.fromEntries(Object.entries(media).map(([key,[hex]])=>[key,rgb(hex)]))

function colorAt(kind,p) {
  const {x,y,z}=p
  const s=h(x,y,z)
  const u=12*x+10*y+3*z, v=6*x+13*y-8*z
  if (kind==='pearl'||kind==='foil'||kind==='film'||kind==='halo'||kind==='glass') {
    const phi=.32*u+.11*sin(.8*v)+.15*sin(2.51*u+.77*v)+.061*cos(7*v)
    const sheen=pow(.5+.5*sin(1.5*u-.3*v),6)
    const rainbow=spectrum(phi)
    // The visible spectrum belongs inside smoked shock glass. Turning whole
    // hull planes white made the Fold read like a low-poly toy, so only a
    // narrow moving caustic reaches the exterior now.
    // A refractive seam should survive as a smoked, deep-space interference
    // signal, not an oil-slick rainbow painted over a capital ship. Keeping
    // its luminance below the obsidian lets the bright lines read in motion.
    return tone(blend(rainbow,tint[kind],kind==='film'||kind==='halo'?.075:.18+.14*sheen),
      (kind==='foil'?.065:kind==='pearl'?.12:kind==='glass'?.17:.22)*(.55+.08*cos(v*1.4)+.11*sheen+.05*s))
  }
  if (kind==='night') {
    const f=.45+.24*sin(1.36*v+.5*u+1.6*cos(v))+ .17*sin(v+.66*u)+.26*s
    return tone(blend(rgb(0x13121c),rgb(0x676882),sat(f)**3),.68+.5*s)
  }
  if (['jet','void','stone','slate','rim','pale'].includes(kind)) {
    const layers=.5+.5*sin(2.6*u+.64*sin(7*z)+.51*sin(v*.2))
    return tone(tint[kind],.74+.15*layers+.13*sin(2*v+.71*u)+.29*s+.16*s**9)
  }
  return tint[kind]
}

// Keep each material and moving assembly in its own stream. Face subdivisions
// retain the large cleavage planes. Only their interiors take a mineral grain.
function lapidary(detail) {
  const batches=new Map()
  let seed=8876, motion=null
  function random() {
    seed=(1664525*seed+1013904223)>>>0
    return seed/4294967296
  }
  function moving(mode,pivot,make) {
    const saved=motion
    motion={motion:mode,pivot:pivot.toArray()}
    make()
    motion=saved
  }
  function tri(a,b,c,kind,ca,cb,cc,na,nb,nc) {
    const key=kind+'-'+(motion?.motion||'')+'-'+(motion?.pivot||'')
    if(!batches.has(key)) batches.set(key,{kind,motion,ps:[],cs:[],ns:[]})
    const {ps,cs,ns}=batches.get(key)
    const normal=sub(b,a).cross(sub(c,a)).normalize()
    ps.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z)
    cs.push(...(ca||tint[kind]),...(cb||ca||tint[kind]),...(cc||ca||tint[kind]))
    ns.push(...(na||normal).toArray(),...(nb||na||normal).toArray(),...(nc||na||normal).toArray())
  }
  function face(a,b,c,kind,n=1,out=null,lum=1) {
    const normal=sub(b,a).cross(sub(c,a))
    if(normal.lengthSq()<1e-20) return
    if(out && normal.dot(out)<0) { [b,c]=[c,b];normal.negate() }
    n=detail ? max(1,Math.round(n)) : 1
    const basalt=['stone','slate','jet','void'].includes(kind)
    const gain=lum*(.83+.34*h(a.x+c.z,b.y+c.y,a.z+b.z))
    const grain=basalt?min(.002,normal.length()*.07):0
    normal.normalize()
    if(n===1) {
      tri(a,b,c,kind,...[a,b,c].map(p=>tone(colorAt(kind,p),gain)))
      return
    }
    const center=a.clone().add(b).add(c).multiplyScalar(1/3)
    const shortest=min(a.distanceTo(b),a.distanceTo(c),b.distanceTo(c))
    const polished=['stone','slate','jet','void','rim','pale','pearl','foil','film','halo','glass'].includes(kind)
    const contour=polished?shortest*((kind==='pearl'||kind==='foil'||kind==='glass') ? .094 : .067):0
    const points=[],clrs=[],norms=[]
    for(let i=0;i<=n;i++) for(let j=0;j<=n-i;j++) {
      const inside=i*j*(n-i-j)!==0
      const u=(i+(inside?.47*(random()-.5):0))/n
      const v=(j+(inside?.47*(random()-.5):0))/n
      const base=a.clone().multiplyScalar(1-u-v).addScaledVector(b,u).addScaledVector(c,v)
      const crown=sin(PI*u)*sin(PI*v)*sin(PI*(1-u-v))
      const lift=contour*crown*(.79+.21*h(base.x,base.y,base.z))+(inside?(random()-.5)*grain:0)
      const p=base.clone().addScaledVector(normal,lift)
      const planar=base.clone().sub(center).addScaledVector(normal,-base.clone().sub(center).dot(normal))
      const smooth=normal.clone().addScaledVector(planar,-(shortest?4.05*lift/(shortest*shortest):0)).normalize()
      points.push(p);clrs.push(tone(colorAt(kind,p),gain));norms.push(smooth)
    }
    const draw=(i,j,k)=>tri(points[i],points[j],points[k],kind,clrs[i],clrs[j],clrs[k],norms[i],norms[j],norms[k])
    for(let i=0,start=0;i<n;i++,start+=n+2-i) {
      const next=start+n+1-i
      for(let j=0;j<n-i;j++) {
        draw(start+j,next+j,start+j+1)
        if(i+j+1<n) draw(start+j+1,next+j,next+j+1)
      }
    }
    if(detail && basalt && n>=4 && random()<.58) {
      // Irregular hairline fractures grow inward from the exposed cleavage.
      const root=lerp(a,b,.16+.68*random())
      const tip=lerp(root,c,.23+.55*random())
      const paths=[root,lerp(lerp(root,tip,.45),a,.042*random()),lerp(root,tip,.51),tip]
      const width=min(.0015,root.distanceTo(tip)*.013)
      if(width<.0001) return
      tube(paths,width,'void',3)
      if(random()>.44) tube([paths[1],paths[2],lerp(paths[2],tip,.55)],width*.46,random()<.12?'bronze':'rim',3)
    }
  }
  function quad(a,b,c,d,kind,n=1,out,lum=1) {
    face(a,b,c,kind,n,out,lum);face(c,d,a,kind,n,out,lum)
  }
  function tube(path,r,kind='gold',sides=detail?5:3) {
    let up=V(0,1,0), last
    for(let j=0;j<path.length;j++) {
      const dir=axis(path[max(0,j-1)],path[min(path.length-1,j+1)])
      if(abs(dir.dot(up))>.995) up=abs(dir.x)<.95?V(1,0,0):V(0,0,1)
      const right=dir.clone().cross(up).normalize()
      up=right.clone().cross(dir).normalize()
      const radius=typeof r==='function'?r(j/(path.length-1)):r
      const ring=Array.from({length:sides},(_,i)=>path[j].clone()
        .addScaledVector(up,radius*cos(tau*i/sides)).addScaledVector(right,radius*sin(tau*i/sides)))
      if(last) for(let i=0;i<sides;i++) {
        const k=(i+1)%sides
        tri(last[i],last[k],ring[k],kind)
        tri(last[i],ring[k],ring[i],kind)
      }
      last=ring
    }
  }
  function hem(path,r=.002,kind='gold') {
    // Preserve the edge glint when a whole ship spans only a few dozen pixels.
    const width=detail?r:r*(kind==='rim'?2.4:kind==='gold'?6.7:4.6)
    tube(path,t=>width*(.22+.78*sin(PI*t)**.54),kind)
    if(!detail || kind!=='gold') return
    for(let i=1;i<path.length;i++) {
      const p=path[i-1],q=path[i]
      if(p.distanceTo(q)<.045 || random()>.73) continue
      tube([lerp(p,q,.03),lerp(p,q,.15),lerp(p,q,.48)],t=>r*(.17+1.2*sin(PI*t)),'spark',4)
    }
  }
  function loft(rings,kinds,n=4,caps='jet') {
    const centers=rings.map(center)
    const count=rings[0].length
    for(let j=1;j<rings.length;j++) {
      const a=rings[j-1],b=rings[j],mid=lerp(centers[j-1],centers[j],.5)
      for(let i=0;i<count;i++) {
        const k=(i+1)%count
        const shade=typeof kinds==='function'?kinds(i,j):typeof kinds==='string'?kinds:kinds[i]
        const out=center([a[i],a[k],b[k],b[i]]).sub(mid)
        const m=typeof n==='function'?n(i,j):n
        quad(a[i],a[k],b[k],b[i],shade,m,out)
      }
    }
    if(caps) for(const j of [0,rings.length-1]) for(let i=0;i<count;i++) {
      const ix=j===0?1:j-1
      face(centers[j],rings[j][i],rings[j][(i+1)%count],caps,2,sub(centers[j],centers[ix]))
    }
    return rings
  }
  // Every ring has two knife edges, swept shoulders, a keel and an
  // off-center ridge. The mapping can bend or roll a full blade in space.
  function blade(frames,kinds,n=4,map=keep,caps='jet') {
    return loft(frames.map(([z,y,w,d,x=0,sweep=0,tilt=0,skew=0])=>
      [[1,0],[.78,.41],[skew,1],[-.73,.49],[-1,0],[-.77,-.39],[-skew,-.8],[.71,-.51]]
        .map(([u,v])=>map(V(x+w*u,y+d*v+tilt*u,z+sweep*abs(u))))),kinds,n,caps)
  }
  function finish() {
    const group=new T.Group()
    for(const {ps,cs,ns,kind,motion} of batches.values()) {
      const [,roughness,metalness,emissive=0,emissiveIntensity=0,opacity=1]=media[kind]
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(ps,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(cs,3))
      geo.setAttribute('normal',new T.Float32BufferAttribute(ns,3))
      const optical=['pearl','foil','film','halo','glass','aurora','mist','corona'].includes(kind)
      const settings={color:0xffffff,vertexColors:true,roughness,metalness,emissive,emissiveIntensity,
        opacity,transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide}
      if(optical) Object.assign(settings,{clearcoat:.93,clearcoatRoughness:.17,transmission:.035,thickness:.055})
      const material=new (optical?T.MeshPhysicalMaterial:T.MeshStandardMaterial)(settings)
      material.name='Oruun '+kind
      material.dithering=true
      if(detail) quarryFinish(material,quarryMaterial({name:kind}),6.4)
      const mesh=new T.Mesh(geo,material)
      mesh.name='Fold '+kind
      if(motion) mesh.userData={...motion}
      group.add(mesh)
    }
    return group
  }
  return {detail,tri,face,quad,loft,blade,tube,hem,moving,finish,random}
}
function rail(rings,i,from=0,to=rings.length) {
  return rings.slice(from,to).map(r=>r[i])
}
function facetLine(rings,i,t,from=0,to=rings.length) {
  return rings.slice(from,to).map(r=>lerp(r[i],r[(i+1)%r.length],t))
}
const carapace=['stone','slate','stone','slate','jet','jet','stone','jet']
// Broad wings are lacquered basalt; interference glass only survives in the
// narrow inlaid facets, keeping the fleet black at a distance.
const nacre=['night','slate','pearl','slate','jet','pearl','rim','slate']
const black=['stone','stone','slate','stone','jet','void','jet','jet']

function skein(F) {
  const {detail,blade,hem,tube,moving}=F
  // A single forward needle. As it passes the cowl the keel flares,
  // then parts into an iris around a recessed exhaust.
  const lower=blade([
    [1.13,-.731,.002,.001], [.79,-.515,.124,.051,0,-.03],
    [.35,-.261,.276,.094,0,-.065,.01,-.14],
    [-.06,-.064,.376,.127,0,-.084,.013,-.14],
    [-.34,.070,.352,.095,0,-.08,-.006,.1],
    [-.65,.23,.232,.057,0,-.04],[-.97,.364,.004,.001]
  ],['slate','foil','pearl','rim','stone','jet','jet','stone'],8)
  const upper=blade([
    [.618,-.182,.002,.001],[.40,-.025,.226,.072,0,-.022],
    [.16,.127,.36,.144,0,-.068,-.018,.08],
    [-.11,.24,.436,.15,0,-.071,-.012,.13],
    [-.39,.347,.352,.112,0,-.085,-.012,-.15],
    [-.54,.409,.162,.069,0,.048],
    [-.665,.468,.004,.001]
  ],(i,j)=>{
    if(j===1&&i<4) return i===1?'slate':'pearl'
    if((j===2||j===3)&&i===3) return 'foil'
    if(i===0) return j>3?'pearl':'jet'
    return i===1?'stone':carapace[i]
  },10)
  for (const side of [-1,1]) {
    const map=p=>V(side*p.x,p.y,p.z)
    const wake=p=>V(side*1.95*p.x,p.y,p.z)
    // Raised, swept nacre vanes span the open slot. Their tips tuck
    // into the overhanging stone rather than merely resting on it.
    const wing=blade([
      [.21,-.171,.016,.011,.183],[.042,-.079,.115,.041,.217],
      [-.106,.043,.128,.067,.203],[-.204,.144,.115,.063,.221],
      [-.293,.245,.089,.052,.215],[-.34,.31,.012,.009,.211]
    ],nacre,7,map,'foil')
    const inner=blade([
      [.425,-.288,.006,.002,.061],[.31,-.188,.06,.039,.097],
      [.161,-.048,.084,.06,.134],[.084,.039,.054,.044,.167],
      [.024,.096,.008,.005,.175]
    ],['pale','foil','pearl','foil','stone','void','jet','jet'],6,map)
    const tail=blade([
      [-.20,.234,.019,.01,.284],[-.35,.274,.107,.037,.266],
      [-.49,.285,.091,.029,.254],[-.706,.333,.066,.021,.173],
      [-.968,.365,.004,.001,.002]
    ],black,6,map)
    const flank=side<0?4:0
    hem(rail(lower,flank),.0025)
    hem(rail(upper,flank),.0044)
    hem(rail(upper,side<0?3:1,0,4),.00198,'pale')
    hem(rail(wing,0),.00265,'silver')
    hem(rail(tail,0,1),.0019)
    if(!detail) {
      tube([wake(V(.098,.333,-.698)),wake(V(.144,.409,-.802)),wake(V(.225,.5,-.971))],.008,'bronze')
      continue
    }
    hem(rail(inner,0),.0011)
    hem(rail(tail,2),.00145,'rim')
    hem(rail(lower,side<0?5:7,1,5),.00126,'rim')
    hem(facetLine(upper,side<0?2:1,.71,1,5),.00126,'rim')
    const line=facetLine(upper,side<0?4:7,.52,2,6)
    for(let j=0;j<line.length-1;j++) {
      const a=line[j],b=line[j+1]
      for(let k=1;k<13;k++) if(F.random()<.58) {
        tube([lerp(a,b,k/14),lerp(a,b,(k+.26)/14)],.00168,F.random()<.42?'gold':'bronze',3)
      }
    }
    // The exhaust lens splits a very short ribbon into two spectral rays.
    moving('pulse',wake(V(.093,.342,-.72)),()=>{
      for(let j=0;j<3;j++) {
        const streak=spline([
          V(.089+j*.008,.333,-.698),V(.112+j*.011,.368+j*.009,-.783),
          V(.158+j*.016,.43+j*.016,-.869),V(.203+j*.011,.458+j*.021,-.971)
        ].map(wake),13)
        tube(streak,t=>.0029*(1-t)**1.25+.00008,j===0?'gold':'bronze',4)
      }
    })
  }
  blade([
    [.45,-.319,.014,.007],[.213,-.13,.114,.082],
    [.016,.006,.148,.114],[-.271,.159,.142,.138],
    [-.46,.269,.112,.074],[-.739,.325,.004,.001]
  ],['jet','stone','jet','void','jet','void','jet','void'],6)
  // A recessed, forked exhaust and a polished ventral dart echo the
  // upper shell when a banking fighter exposes its underside.
  const vent=blade([
    [.843,-.576,.002,.001],[.522,-.408,.082,.033],
    [.168,-.24,.138,.065,0,-.067],[-.104,-.094,.124,.058],
    [-.401,.058,.062,.028],[-.618,.178,.004,.001]
  ],['jet','stone','jet','stone','stone','foil','foil','jet'],5)
  hem(rail(vent,6),.00193,'gold')
  for(const side of [-1,1]) {
    const slot=blade([
      [-.208,.012,.006,.003,.126],[-.381,.078,.057,.024,.182],
      [-.582,.161,.065,.039,.144],[-.704,.218,.047,.031,.088],
      [-.847,.303,.002,.001,.086]
    ],['jet','void','void','stone','jet','void','stone','jet'],4,p=>V(side*p.x,p.y,p.z))
    hem(rail(slot,6,1),.00187,'gold')
    lamps(F,rail(slot,0),14,.00182)
  }
  hem(rail(lower,2,0,4),.002,'silver')
  hem(rail(upper,2,0,5),.0019,'pale')
}

export const views=[[1.29,.16],[1.33,.19],[-.193,.107],[1.394,.066],[-1.36,.117],[1.023,.31]]

// Static Fold flight armor: a few full-depth blade plates do more for the
// silhouette than dozens of decorative lines.  They deliberately share the
// existing material batches and add no new moving pivots or draw behavior.
function foldFlightFrame(F,index) {
  const {blade,hem,detail}=F
  const blackPlate=['jet','stone','slate','jet','void','stone','jet','jet']
  const shard=['stone','rim','night','slate','jet','void','jet','stone']
  const trim=rings=>hem(rail(rings,1),detail?.0018:.0047,'gold')
  const fin=(frames,kinds=blackPlate,n=5,map=keep)=>trim(blade(frames,kinds,n,map))
  if(index===0) {
    // Skein's old needle gains the swept crest and split stern of a dark interceptor.
    fin([[.46,.18,.008,.008],[.18,.39,.12,.10],[-.15,.62,.16,.14],[-.54,.94,.012,.009]],shard,5)
    for(const s of [-1,1]) fin([[.23,-.03,.008,.008,.06],[.01,.14,.13,.09,.19],[-.29,.28,.16,.10,.29],[-.61,.39,.008,.006,.38]],blackPlate,4,p=>V(s*p.x,p.y,p.z))
  } else if(index===1) {
    // Oblique becomes a temple gunship with a cruciform, deliberately uneven tail.
    fin([[.62,.25,.01,.01],[.22,.55,.15,.12],[-.18,.79,.18,.16],[-.64,1.03,.012,.009]],shard,4)
    for(const s of [-1,1]) fin([[.28,.02,.01,.01,.17],[.03,.24,.13,.10,.30],[-.34,.43,.19,.13,.41],[-.78,.50,.01,.008,.49]],blackPlate,4,p=>V(s*p.x,p.y,p.z))
  } else if(index===2) {
    // Threshold's portal reads as a shrine gate once the black cantilevered roof is in place.
    for(const s of [-1,1]) {
      fin([[.41,.73,.012,.01,.24*s],[.14,1.02,.15,.13,.36*s],[-.19,1.27,.17,.14,.45*s],[-.56,1.48,.01,.008,.57*s]],s<0?shard:blackPlate,4)
      fin([[.44,.12,.01,.01,.19*s],[.11,.30,.14,.11,.36*s],[-.24,.46,.17,.12,.50*s],[-.65,.54,.009,.007,.65*s]],blackPlate,3)
    }
  } else if(index===3) {
    // Occultor receives a three-blade occulting crown around its central void.
    for(const [j,a] of [0,.42,-.42].entries()) {
      fin([[.51,.02,.008,.007,a],[.18,.31,.13,.11,a*1.28],[-.17,.56,.16,.14,a*1.55],[-.61,.82,.011,.008,a*1.82]],j===1?shard:blackPlate,4)
    }
  } else if(index===4) {
    // Manyroom becomes a folded fan of armored launch corridors.
    for(const s of [-1,1]) for(const j of [0,2]) {
      const x=s*(.12+j*.13)
      fin([[.51,.08,.009,.007,x],[.15,.34,.12,.10,x+s*.07],[-.22,.60,.15,.12,x+s*.13],[-.68,.88,.009,.007,x+s*.19]],j===1?shard:blackPlate,3)
    }
  } else if(index===5) {
    // Aphelion gets a monumental forward crest and two stepped bridge fins.
    fin([[.83,.03,.012,.01],[.39,.30,.16,.13],[.02,.61,.22,.18],[-.42,1.01,.018,.014]],shard,5)
    for(const s of [-1,1]) {
      fin([[.61,.04,.009,.008,.18*s],[.19,.27,.14,.11,.31*s],[-.22,.50,.19,.15,.43*s],[-.71,.72,.011,.008,.56*s]],blackPlate,4)
      fin([[.12,.24,.008,.007,.38*s],[-.22,.44,.13,.10,.54*s],[-.54,.66,.09,.07,.68*s],[-.83,.83,.008,.006,.79*s]],shard,4)
    }
  }
}

// Tactical ships cannot afford separate jewelry objects. These small,
// role-specific optical trusses pack into the root's live stone/gold batches:
// they flash into view on a banking hero camera but add no draw stream.
function heroOptics(F,index) {
  const {blade,tube,detail}=F
  const node=[
    V(0,.10,-.04), V(0,.18,.02), V(0,.72,.02),
    V(0,.22,-.02), V(0,.18,.04), V(0,.16,.04),
  ][index]
  const r=index===5?.075:index===2?.057:.038
  const p=(x,y,z)=>node.clone().add(V(x,y,z))
  const loop=(axis,kind='gold')=>tube(Array.from({length:9},(_,i)=>{
    const a=tau*i/8
    return p(axis[0]*cos(a)+axis[3]*sin(a),axis[1]*cos(a)+axis[4]*sin(a),axis[2]*cos(a)+axis[5]*sin(a))
  }),detail?.00094:.00215,kind,4)
  // A skewed astrolabe, grown into the hull instead of painted onto it.
  loop([r,0,0,0,r*.58,r*.78])
  loop([0,r*.74,r*.46,r*.62,0,0],'stone')
  for(const s of [-1,1]) tube([p(s*r,.003,-r*.18),p(s*r*1.43,.025,-r*.49)],detail?.00108:.0026,'gold',4)
  const plate=(z,y,w,d,x=0)=>blade([
    [z+r*.84,y-r*.21,r*.13,r*.08,x], [z+r*.22,y+r*.08,w,d,x+r*.12],
    [z-r*.43,y+r*.17,w*.66,d*.62,x-r*.07], [z-r*.94,y-r*.08,r*.012,r*.008,x-r*.14],
  ],['jet','stone','gold','stone','jet','stone','jet','gold'],3)
  if(index===0) plate(.02,.11,r*.69,r*.35,0) // Skein lock aperture
  else if(index===1) plate(-.05,.24,r*.74,r*.40,.01) // Oblique range oracle
  else if(index===2) plate(.03,.78,r*.82,r*.47,0) // Threshold transit compass
  else if(index===3) plate(-.04,.26,r*.76,r*.38,.006) // Occultor eclipse emitter
  else if(index===4) plate(.02,.23,r*.79,r*.39,-.012) // Manyroom launch index
  else plate(-.04,.23,r*.93,r*.46,0) // Aphelion navigation shrine
}
export function build(index, detail=true) {
  const f=lapidary(detail)
  const make=[skein,oblique,threshold,occultor,manyroom,aphelion][index]
  make(f)
  foldFlightFrame(f,index)
  heroOptics(f,index)
  return f.finish()
}

// A side-cut monolith, described by the sweep of its two opposing edges.
// The unequal bevel lengths are the characteristic Oruun chisel profile.
function chine(F,frames,kinds,n=5,map=keep,caps='jet') {
  return F.loft(frames.map(([z,x,top,bottom,w,r=.52,skew=0,lean=0])=>
    [[0,1],[.62,.89],[1,r],[.66,.16],[0,0],[-.69,.11],[-1,.56],[-.56,.83]]
      .map(([u,t])=>map(V(x+w*u+skew*t,mix(bottom,top,t),z+lean*t)))),kinds,n,caps)
}

function oblique(F) {
  const {detail,hem,blade,tube,moving}=F
  const flint=chine(F,[
    [1.022,.222,-.756,-.76,.004],
    [.789,.242,-.258,-.463,.107,.36,-.023,-.065],
    [.604,.255,.061,-.243,.195,.47,-.049,-.109],
    [.401,.311,.397,-.054,.261,.51,-.06,-.126],
    [.236,.33,.57,.073,.308,.56,-.014,-.087],
    [-.055,.343,.658,.191,.313,.65,-.055,-.067],
    [-.323,.353,.698,.282,.274,.67,-.055,-.04],
    [-.532,.34,.722,.299,.234,.71,-.084,-.046],
    [-.779,.279,.715,.485,.132,.6,-.048,-.012],
    [-1.087,.213,.717,.714,.002]
  ],(i,j)=>{
    if(i===0) return j>=6?'foil':'slate'
    if(i===1) return j>4?'stone':'slate'
    if(i===2) return 'jet'
    return i===5&&j<6?'foil':black[i]
  },10)
  const spur=chine(F,[
    [1.022,.222,-.756,-.76,.002],
    [.86,.095,-.211,-.48,.092,.54,.015,-.013],
    [.736,-.039,.182,-.093,.138,.44,-.016,-.018],
    [.643,-.048,.291,.099,.168,.62,-.054,-.038],
    [.501,.051,.337,.167,.131,.74,-.099,-.043],
    [.315,.155,.423,.202,.053,.41,-.02,-.012],
    [.196,.245,.458,.335,.039]
  ],(i,j)=>i<4?(j===1?'slate':j===2&&i===2?'foil':'pearl'):(j<3?'pearl':'foil'),7)
  // Open bridge to the counterweight nacelle. The inner arch, outer
  // edge and nacelle meet along different planes to leave a real void.
  const arch=blade([
    [.826,.366,.043,.005,-.727],[.787,.386,.234,.073,-.604,-.048],
    [.636,.369,.197,.058,-.497,-.053,-.023],
    [.487,.407,.159,.054,-.364,-.038,.02],
    [.293,.493,.159,.058,-.222,-.033,.015],
    [.087,.548,.195,.078,-.063,.006,-.03],
    [-.134,.606,.27,.104,.065,-.004,.031],
    [-.432,.614,.085,.064,.182],
    [-.721,.644,.021,.007,.251]
  ],(i,j)=>i===3&&j<6?'pearl':carapace[i],7)
  const nacelle=chine(F,[
    [1.011,-.653,.095,.091,.002],
    [.935,-.717,.382,.145,.096,.57,.012,.017],
    [.786,-.738,.498,.238,.201,.45,.01,-.044],
    [.632,-.771,.619,.352,.238,.46,.049,-.02],
    [.486,-.749,.623,.433,.152,.49,.031,-.054],
    [.328,-.724,.624,.559,.021,.58,.031,-.047]
  ],nacre,7,keep,'pearl')
  const aft=blade([
    [.744,.362,.022,.005,-.736],[.652,.301,.1,.051,-.433],
    [.585,.216,.193,.057,-.215,-.02,.042],[.434,.244,.203,.069,-.022,-.02,.054],
    [.302,.35,.107,.035,.115],[.167,.41,.037,.018,.241]
  ],['pearl','rim','slate','jet','void','jet','stone','foil'],6)
  const throat=blade([
    [.388,.217,.005,.002,.074],[.22,.116,.116,.045,.16],
    [-.099,.223,.135,.074,.165],[-.32,.29,.106,.071,.199],
    [-.606,.369,.007,.003,.225]
  ],nacre,6)
  hem(rail(flint,4),.0042)
  hem(rail(flint,0,3),.0023,'pale')
  hem(rail(flint,2,0,5),.00185,'bronze')
  hem(rail(spur,4,1,6),.0034)
  hem(rail(spur,0,0,4),.002,'silver')
  hem(rail(nacelle,0),.0024,'silver')
  hem(rail(nacelle,4,0,5),.0022)
  hem(rail(throat,6),.0021)
  hem(rail(arch,2),.0033,'pale')
  hem(rail(flint,2,4),.0036,'gold')
  if(detail) {
    hem(rail(nacelle,2),.0015,'pale')
    hem(rail(flint,1),.0013,'rim')
    hem(rail(aft,0),.0016,'bronze')
    hem(rail(arch,6),.0014,'gold')
    const seam=facetLine(flint,1,.57)
    for(let i=1;i<seam.length-1;i++) {
      const a=seam[i],b=seam[i+1]
      for(let k=0;k<14;k++) {
        if(F.random()>.31) continue
        tube([lerp(a,b,k/14),lerp(a,b,(k+.28)/14)],.00188,F.random()<.42?'gold':'bronze',3)
      }
    }
  }
  // Airy caustic traced by the needle's point.
  moving('pulse',flint[0][4],()=>{
    const n=detail?39:16
    for(const i of (detail?[0,1,2,3,4]:[0,4])) {
        const circle=Array.from({length:n+1},(_,j)=>{
          const a=PI*(i*.41+j*2/n)
          return V(.213+(.137+i*.013)*sin(a),-.763-.024*sin(a-.32),.863-(.277+i*.011)*cos(a))
        })
        tube(circle,t=>.00196*(.09+sin(PI*t)**2),['gold','film','halo','film','halo'][i],detail?4:3)
    }
    const point=flint[0][4]
    const glint=[delta(point,0,-.002,.056),point,delta(point,.005,.001,-.108)]
    tube(glint,t=>.00008+.005*sin(t*PI),'spark')
    if(detail) {
      for(let j=0;j<6;j++) {
        const path=Array.from({length:26},(_,k)=>{
          const a=PI*(.361+1.98*k/25)
          return V(.213+(.12+j*.013)*sin(a),-.762-.024*sin(a-.32),.864-(.216+j*.018)*cos(a))
        })
        tube(path,t=>.0035+.0097*sin(PI*t)**2,'mist',4)
      }
      flare(F,point,V(0,.029,0),V(.007,0,.096))
    }
  })
}

// The portal is a deep colored surface with a field of actual stars on
// each side. A sparse set of the brightest stars carry diffraction spikes.
function flare(F,p,x,y) {
  // Several superposed lobes soften a hot seam without any billboard.
  for(let i=0;i<6;i++) {
    const r=.14+.168*i
    const ring=Array.from({length:15},(_,j)=>p.clone().addScaledVector(x,r*cos(tau*j/15))
      .addScaledVector(y,r*sin(tau*j/15)))
    for(let j=0;j<15;j++) F.tri(p,ring[j],ring[(j+1)%15],i<3?'light':'corona')
  }
}
function stars(F, sample, count, scale=1) {
  const {tri,detail,random}=F
  const star=(p,r,kind)=>{
    const [a,b,c,d]=[delta(p,r,0,0),delta(p,0,r,0),delta(p,-r,0,0),delta(p,0,-r,0)]
    tri(a,b,c,kind);tri(a,c,d,kind)
  }
  for(let i=0;i<(detail?count:count*.11);i++) {
    const p=sample(random(),random(),random())
    const intensity=random(),r=(.00112+.00272*intensity**6)*scale*(detail?1:1.89)
    const kind=intensity<.48?'dust':intensity<.64?'violet':intensity<.92?'silver':intensity<.98?'nova':'spark'
    star(p,r,kind)
    if(detail && intensity>.972) {
      for(let j=0;j<4;j++) {
        const a=j*PI*.5, length=r*(j%2?3:2)
        tri(delta(p,-r*.49*sin(a),r*.49*cos(a),0),delta(p,r*.49*sin(a),-r*.49*cos(a),0),
          delta(p,length*cos(a),length*sin(a),0),kind)
      }
    }
  }
}
function spiral(F,origin,scale=1) {
  const {detail,tri,random}=F
  const place=(r,theta)=>delta(origin,scale*r*(.74*cos(theta)-.29*sin(theta)),
    scale*r*(.68*cos(theta)+.21*sin(theta)),.0005*theta)
  const n=detail?76:16
  for(let k=0;k<4;k++) {
    let previous=null
    for(let j=0;j<=n;j++) {
      const t=j/n, r=.002+.154*t**1.27, a=t*9.3+k*PI*.5
      const width=(k%2?.007:.0025)*(.1+random())*sin(PI*t)**.54
      const shade=t<.31?'ember':t<.49?'dust':'mist'
      const inner=place(r-width,a),outer=place(r+width,a)
      if(previous && random()<1.55-1.2*t) {
        if(j>1) tri(previous[0],previous[1],outer,shade)
        if(j<n) tri(previous[0],outer,inner,shade)
      }
      previous=[inner,outer]
      if(detail) for(let z=0;z<9;z++) {
        const p=place((.67+.76*random())*r,a+.52*random())
        const w=(.00093+.0013*random())*(1.46-.66*t)
        tri(delta(p,w,0,0),delta(p,-w,0,0),delta(p,0,w*1.7,0),random()<.032?'silver':random()<.20?'dust':'mist')
      }
    }
  }
  if(detail) {
    for(let k=0;k<6;k++) {
      const r=.021+.011*k
      for(let j=0;j<n;j++) tri(origin,place(r,tau*j/n),place(r,tau*(j+1)/n),'light')
    }
    for(let k=0;k<2;k++) {
      const arm=Array.from({length:n+1},(_,j)=>place(.015+.126*j/n,k*PI+6.41*j/n))
      F.tube(arm,t=>.00036+.0021*(1-t),'mist',3)
    }
  }
  for(let j=0;j<n;j++) {
    tri(origin,place(.016,tau*j/n),place(.016,tau*(j+1)/n),'spark')
  }
}
function witness(F) {
  const {detail,blade,tube,hem,face}=F
  const place=p=>V(p.x+.015,p.z+.032,p.y+.135)
  const body=blade([
    [.121,.003,.009,.011],[.162,.003,.033,.027],[.19,.01,.019,.014],
    [.247,.018,.009,.008],[.307,.015,.025,.018],[.328,.016,.007,.005]
  ],black,3,place)
  hem(rail(body,2,1),.0017,'violet')
  for(const s of [-1,1]) {
    for(const side of [-1,1]) {
      const leg=[
        V(s*.019,.006,.171),V(s*.04,side*.024,.135),
        V(s*.089,side*.062,.086),V(s*.108,side*.082,.011),V(s*.126,side*.086,.003)
      ].map(place)
      tube(leg,t=>.002+.013*(1-t)**1.22,'jet',detail?7:4)
      if(detail) tube(leg.slice(1,3).map(p=>delta(p,0,0,.006)),.00155,'violet',4)
    }
  }
  // Three translucent, radially-veined fans at the top of the traveller.
  for(let k=-1;k<=1;k++) {
    const root=place(V(0,0,.313)), ring=[]
    const m=detail?25:8
    for(let j=0;j<=m;j++) {
      const angle=tau*j/m,u=.061*sin(angle),v=.071*(1-cos(angle))
      const p=place(V(u*cos(k*1.01)+v*sin(k*1.01),.011+.02*cos(angle)-.018*k*k,
        .311+v*cos(k*1.01)-u*sin(k*1.01)))
      if(j) face(root,ring[j-1],p,'glass',detail?4:1,V(0,0,1))
      if(detail&&j%3===0) tube([root,p],.00088,'ember',3)
      ring.push(p)
    }
    hem(ring,.00165,'pale')
  }
}

function threshold(F) {
  const {detail,blade,hem,quad,moving}=F
  for(const s of [-1,1]) {
    // Satellite shards stand clear of the entrance. Offset axial
    // sections break the bilateral outline at both crown and footing.
    const satellite=p=>V(p.x*s,p.z*(s<0?1.03:.99),1.99*p.y+(s<0?.079:.139))
    const rib=blade([
      [0,.061,.096,.078,.817,-.001,-.018,.16],
      [.261,.06,.149,.139,.844,-.015,-.026,.13],
      [.491,.03,.222,.166,.884,-.053,-.021,.41],
      [.782,.014,.252,.204,.853,-.091,-.024,.17],
      [1.145,-.008,.211,.19,.812,-.121,-.014,-.26],
      [1.448,-.053,.151,.132,.811,-.05,-.033,.1],
      [1.676,-.081,.092,.087,.771,-.041,-.017,.11],
      [1.811,-.097,.005,.007,.694,-.011]
    ],(i,j)=>{
      if(i===3&&(j===3||j===5)) return 'foil'
      if(i===2) return j>5?'pearl':'stone'
      return i===0?'slate':black[i]
    },8,satellite)
    const prism=blade([
      [.188,.014,.003,.005,1.072],
      [.491,.037,.073,.072,1.048,-.094],
      [.737,.056,.082,.086,1.006,.008],
      [1.084,.028,.089,.084,.952,-.038],
      [1.319,.036,.046,.057,.923,.018],
      [1.542,-.011,.006,.004,.86]
    ],nacre,5,satellite,'pearl')
    const window=blade([
      [.404,.001,.009,.006,.688],[.688,.02,.068,.091,.648,.067],
      [.988,.034,.074,.068,.655,-.04],[1.217,.013,.082,.054,.672,-.032],
      [1.502,-.029,.058,.065,.704],[1.691,-.071,.002,.006,.691]
    ],(i,j)=>s>0&&j>=4?'jet':nacre[i],5,satellite)
    hem(rail(rib,4,0,7),.0042)
    hem(rail(rib,0,4),.0044)
    hem(rail(rib,2,3),.0029,'pale')
    hem(rail(prism,0),.0022,'silver')
    hem(rail(window,4,2),.0025)
    if(detail) {
      hem(rail(rib,7),.00175,'rim')
      hem(rail(rib,6,0,5),.0021,'bronze')
    }
    const left=s===-1, top=left?1.629:1.989
    const pillar=p=>V(p.x*s,p.z,1.93*p.y)
    const jamb=blade([
      [.01,-.027,.058,.061,.331],
      [.247,-.043,.119,.113,.359,.051,-.003,.15],
      [.632,-.066,.144,.145,.365,.038,.009,.12],
      [1.009,-.063,.119,.137,.377,-.051,.017,-.08],
      [1.298,-.038,.104,.124,.374,-.034,-.021,-.13],
      [top-.116,-.036,.073,.079,.365,-.041,-.023],
      [top-.044,-.069,.007,.008,.367]
    ],(i,j)=>i===3&&j!==2?'foil':i===4?'pearl':i===1?'jet':black[i],6,pillar)
    const lining=blade([
      [.012,.02,.016,.008,.291],
      [.257,.04,.053,.087,.289,-.043,.017,.14],
      [.609,.061,.058,.072,.293,.044,.006,.14],
      [.99,.048,.044,.088,.297,-.013,-.007,-.12],
      [left?1.142:1.385,.042,.054,.091,.293,.019],
      [top-.216,-.033,.028,.034,.329,-.025],
      [top-.134,-.058,.005,.009,.356]
    ],nacre,6,pillar,'foil')
    hem(rail(jamb,0,3),.0022,'pale')
    hem(rail(lining,4,0,6),.0033)
    hem(rail(lining,2,1),.0019,'silver')
    if(detail) {
      hem(rail(lining,6,0,5),.0021,'gold')
      hem(rail(jamb,2,1),.0018,'rim')
    }
  }
  const across=p=>V(p.z,p.y,1.93*p.x)
  const lintel=chine(F,[
    [-.435,-.035,1.64,1.215,.064,.56,.003,.046],
    [-.319,-.04,1.707,1.223,.139,.49,-.033,.028],
    [-.206,-.03,1.756,1.27,.151,.56,-.045,.029],
    [.042,-.029,1.856,1.448,.166,.54,-.044,.016],
    [.219,-.028,1.924,1.467,.175,.47,-.046,.042],
    [.323,-.012,1.967,1.533,.159,.69,-.016,.038],
    [.389,-.049,1.99,1.971,.007]
  ],['foil','stone','jet','jet','stone','jet','stone','slate'],8,across)
  const soffit=chine(F,[
    [-.322,.022,1.303,1.045,.035],[-.217,.022,1.389,1.121,.092],
    [-.046,.014,1.552,1.238,.086],[.123,.011,1.71,1.372,.097],
    [.184,.018,1.784,1.371,.099],[.27,-.037,1.753,1.249,.079],
    [.361,-.079,1.748,1.28,.016]
  ],nacre,6,across,'pearl')
  hem(rail(lintel,0),.0036,'pale')
  hem(rail(lintel,1),.0033,'gold')
  hem(rail(lintel,4,3),.0037)
  hem(rail(soffit,4),.00345)
  const sill=blade([[-.312,.02,.003,.003],[-.217,.016,.172,.022],[.023,.017,.298,.024],[.226,.017,.169,.021],[.318,.02,.002,.002]],
    nacre,4,p=>V(p.z,p.y,1.63*p.x))
  hem(rail(sill,0),.0035,'spark')
  const height=x=>x<.15?1.172+(x+.3)*.73:1.501-(x-.15)*.77
  // A peaked, star-filled opening recessed into the frame.
  for(const [x1,x2] of [[-.32,.15],[.15,.32]]) {
    quad(V(x1,.028,0),V(x2,.028,0),V(x2,height(x2),0),V(x1,height(x1),0),'night',31,V(0,0,1))
  }
  moving('pulse',V(0,.72,0),()=>{
    for(const s of [-1,1]) {
      stars(F,(u,v,w)=>{
        const x=(u-.5)*.588
        return V(x,.044+v*(height(x)-.056),s*(.008+.016*w))
      },1240)
      spiral(F,V(.071,.906,s*.035),1.07)
    }
  })
  witness(F)
}

// Refracting shield lobes. Their longitudinal section is an unbroken
// superellipse. Optical thickness and hue vary toward the narrow rim.
function shields(F) {
  const {detail,tri,tube}=F
  const slices=detail?96:26, width=detail?42:14
  for(const [lobe,roll] of [[0,1.725],[1,.315],[2,-.48]]) {
    const shell=(angle,lat)=>{
      const u=sin(angle),v=cos(angle),r=cos(lat)
      const x=.929*sin(lat)
      const y=(lobe===0?.617:.503)*u*r*(1-.16*v*v)
      const z=1.116*v*r*(1+.16*u*u)
      return V(x,y*cos(roll)-z*sin(roll)+.037,z*cos(roll)+y*sin(roll)-.029)
    }
    const row=(j)=>{
      const a=tau*j/slices
      return Array.from({length:width+1},(_,k)=>{
        const b=PI*(k/width-.5)
        const hue=.32*cos(a+.5*lobe)+.164*sin(a*3+lobe)+.76*sin(b*2.3)+.081*sin(6*a+5*b)
        const fade=.02+.88*(cos(b)**9)*(.44+.41*cos(2*a))+.11*(1+sin(a*4+.9))
        const pigment=spectrum(hue).map(c=>pow(c,4.9))
        return [shell(a,b),tone(pigment,fade)]
      })
    }
    let last=row(0)
    for(let j=1;j<=slices;j++) {
      const next=row(j)
      for(let k=0;k<width;k++) {
        const a=last[k],b=last[k+1],c=next[k+1],d=next[k]
        const t=abs((k+.5)/width-.5)
        const m=t<.077?'glaze':'veil'
        if(k>0) tri(a[0],b[0],d[0],m,a[1],b[1],d[1])
        if(k+1<width) tri(b[0],c[0],d[0],m,b[1],c[1],d[1])
      }
      last=next
    }
    const rim=Array.from({length:slices+1},(_,j)=>shell(tau*j/slices,0))
    tube(rim,t=>(detail?.0028:.0091)*(.74+.36*sin(4*PI*t)),'halo',detail?4:3)
    if(!detail) continue
    for(let j=0;j<4;j++) {
      const path=Array.from({length:27},(_,k)=>shell((j+.29)*PI*.5+.99*k/26,0))
      tube(path,t=>.0029*(.08+sin(t*PI)**2),j%2?'silver':'pale',4)
      // At the foreshortened ends, the reflective skin folds through
      // itself and the spectrum becomes visible in a narrow crescent.
      for(let k=0;k<9;k++) {
        const point=(a,b)=>shell(a,b+.05*cos(3*a+lobe))
        let last
        for(let b=0;b<=32;b++) {
          const t=b/32,a=j*PI/2-.67+1.34*t
          const step=.047*sin(PI*t)**.75
          const iridescence=q=>tone(spectrum(.133*lobe+.078*q+.27*cos(a*3.3)+.118*sin(q*.72+a*7)).map(c=>c**3.3),
            (1.83-.15*q)*(.31+.61*sin(PI*t)))
          const color=iridescence(k),other=iridescence(k+1)
          const left=point(a,k*step),right=point(a,(k+1)*step)
          if(last) {
            if(b>1) tri(last[0],last[1],left,'aurora',last[2],last[3],color)
            if(b<32) tri(left,last[1],right,'aurora',color,last[3],other)
          }
          last=[left,right,color,other]
        }
      }
    }
  }
}
function lamps(F,path,n=11,scale=.002) {
  if(!F.detail) return
  for(let i=1;i<path.length;i++) {
    const a=path[i-1],b=path[i]
    for(let j=0;j<n;j++) {
      if(F.random()<.28) continue
      const p=lerp(a,b,(j+.47)/n), q=lerp(a,b,(j+.78)/n)
      F.tube([p,q],scale*(.88+.36*F.random()),F.random()<.18?'gold':'cabin',4)
    }
  }
}
function occultor(F) {
  const {blade,detail,hem,moving}=F
  const body=blade([
    [.968,-.041,.004,.002],[.591,-.016,.406,.144,0,-.069,.007,-.08],
    [.279,.006,.634,.215,0,-.109,.021,-.09],
    [.025,.013,.753,.294,0,-.045,-.006,.10],
    [-.234,.016,.615,.218,0,.041,-.017,.08],
    [-.586,-.004,.412,.13,0,.027,-.014,-.06],
    [-.921,-.013,.003,.002]
  ],['foil','slate','stone','foil','jet','void','jet','jet'],8)
  for(const sign of [-1,1]) {
    const map=p=>V(p.x,p.y*sign,p.z)
    const cap=blade([
      [.493,.237,.003,.003],[.326,.297,.269,.071,0,-.041],
      [.138,.365,.405,.12,0,-.024,-.011,-.09],
      [-.053,.412,.462,.152,0,-.039,.022,.11],
      [-.271,.408,.307,.121,0,.058,-.024,-.13],
      [-.526,.406,.003,.003]
    ],(i,j)=>i===1&&j===1?'foil':black[i],7,map)
    hem(rail(cap,2),.0031,'pale')
    hem(rail(cap,0,2),.0022,'gold')
    hem(rail(cap,4,0,4),.0021,'bronze')
    const heart=blade([
      [.591,.093,.006,.003],[.326,.184,.208,.049,0,-.02],
      [.084,.241,.373,.081,0,-.108,.016,-.11],
      [-.133,.319,.361,.081,0,-.023,.049,-.06],
      [-.298,.378,.162,.057,0,-.037],
      [-.433,.397,.014,.004]
    ],nacre,7,map,'pearl')
    hem(rail(heart,0),.0022,'silver')
    hem(rail(heart,4),.0016,'bronze')
    hem(rail(heart,2),.0016,'pale')
    const flank=sign>0?0:4, band=sign>0?7:4
    hem(rail(body,flank),.0045)
    hem(rail(body,sign>0?1:3,0,3),.0022,'pale')
    lamps(F,facetLine(body,band,sign>0?.55:.45),19,.00248)
    const mapSide=p=>V(p.x*sign,p.y,p.z)
    const port=blade([
      [.796,-.057,.003,.003,.153],[.508,-.071,.056,.026,.389,-.041],
      [.118,-.118,.094,.034,.462,-.021],[-.152,-.129,.112,.042,.416,.008],
      [-.548,-.085,.003,.003,.252]
    ],['jet','jet','jet','void','void','stone','jet','stone'],4,mapSide)
    lampStrip(F,port)
  }
  hem(rail(body,2,0,4),.00165,'silver')
  const mote=V(.038,.104,-1.062)
  moving('hover',mote,()=>{
    const radius=.138
    const jewel=new T.DodecahedronGeometry(radius,0)
    jewel.rotateX(.41);jewel.rotateY(.45);jewel.rotateZ(.28)
    const attr=jewel.attributes.position
    for(let i=0;i<attr.count;i+=3) {
      const pts=[0,1,2].map(k=>V().fromBufferAttribute(attr,i+k).add(mote))
      const m=center(pts),n=sub(m,mote)
      F.face(...pts,n.y>.042?'slate':'stone',detail?3:1,n)
      if(detail || i%9===0) F.tube([pts[0],pts[1]],.00188,'gold',3)
    }
    jewel.dispose()
  })
  moving('pulse',V(0,.037,-.029),()=>shields(F))
}
function lampStrip(F,port) {
  const slot=rail(port,0)
  F.hem(slot,.0021,'bronze')
  lamps(F,slot,13,.003)
}

// Smaller, paired-wing sorties share Skein's split silhouette. Keep its
// geometry separate from the full-size interceptor used in engagements.
function sortie(F,p,angle,scale,flying=false) {
  const {blade,hem,tube,detail}=F
  const place=v=>delta(p,scale*v.x,scale*(v.y*cos(angle)+v.z*sin(angle)),scale*(v.z*cos(angle)-v.y*sin(angle)))
  const hull=blade([
    [-.54,-.061,.005,.005],[-.29,-.021,.188,.047,0,-.068],[.067,.017,.133,.073,0,-.14],
    [.53,.051,.003,.003]
  ],black,1,place)
  hem(rail(hull,2),.00168,'rim')
  if(!detail) return
  const vane=blade([
    [-.457,.133,.003,.002],[-.25,.112,.101,.043],[-.101,.104,.149,.047,0,-.087],
    [.18,.074,.013,.014]
  ],carapace,2,place)
  hem(rail(vane,2),.00153,'pale')
  hem(rail(hull,4,1),.00148,'bronze')
  if(flying) for(let sign of [-1,1]) {
    const ray=spline([
      V(.078*sign,-.003,-.371),V(.171*sign,-.055,-.744),V(.269*sign,-.224,-1.586),
      V(.361*sign,-.519,-2.403)
    ].map(place),19)
    tube(ray,t=>.00271*(1-t)**1.5+.00015,sign<0?'gold':'bronze',4)
    tube([ray[0],ray[1],ray[2]],.0044,'spark',5)
  }
}
function manyroom(F) {
  const {detail,loft,hem,blade}=F
  const trunk=blade([
    [-.956,-.023,.003,.004,-.94],
    [-.659,.01,.068,.091,-1.037,.031],
    [-.407,.012,.073,.132,-1.133,-.019,-.02],
    [-.127,-.034,.102,.151,-1.151,-.063,.016],
    [.179,-.007,.142,.137,-1.091,-.027,.023],
    [.398,.001,.093,.074,-1.006,-.068,.022],
    [.646,.026,.002,.004,-.899]
  ],['foil','stone','stone','slate','slate','jet','jet','jet'],6,p=>V(-1.91*p.y,p.z,p.x))
  hem(rail(trunk,0),.0033)
  hem(rail(trunk,3,3),.0024,'rim')
  hem(rail(trunk,2),.00178,'bronze')
  // Each rib is shaped separately. The lowest one folds up under the
  // bays. The upper two curl back toward the spine, leaving open loops.
  const paths=[
    [[-.94,-.956,.02],[-.919,-.56,.01],[-.914,-.199,.04],[-.866,.111,.121],[-.744,.292,.177],[-.655,.441,.186]],
    [[-.94,-.956,.02],[-.898,-.526,.001],[-.818,-.296,-.041],[-.699,-.037,-.092],[-.571,.134,-.115],[-.347,.264,-.143]],
    [[-.94,-.956,.02],[-.834,-.659,.034],[-.695,-.481,.054],[-.521,-.249,.105],[-.393,-.119,.16],[-.203,-.032,.219]],
    [[-.94,-.956,.02],[-.813,-.721,-.01],[-.649,-.545,-.034],[-.431,-.438,-.071],[-.254,-.332,-.127],[.004,-.263,-.168]],
    [[-.94,-.956,.02],[-.756,-.732,.007],[-.512,-.602,.042],[-.313,-.563,.066],[-.115,-.536,.157],[.071,-.502,.183]],
    [[-.94,-.956,.02],[-.814,-.776,-.011],[-.589,-.633,-.039],[-.402,-.614,-.121],[-.237,-.653,-.169],[-.076,-.719,-.203]]
  ]
  // [tip z, tip y, aperture length, ascent, approach skew]
  const bays=[
    [-.019,.902,.51,.168,.09],[.628,.708,.709,.192,.106],[.79,.345,.787,.166,.117],
    [1.163,.024,.836,.157,.151],[1.164,-.307,.792,.097,.103],[.992,-.613,.818,.051,.114]
  ]
  paths.forEach((arc,k)=>{
    const [endZ,endY,len,rise,sweep]=bays[k]
    const width=k===0?.278:.326
    const sx=1.65*arc.at(-1)[2]
    const cross=(z,y,x,w,d,lean=0,bias=0)=>[
      [0,1],[.43,.79],[.88,.46],[1,-.55],[.74,-.74],[.18,-1],[-.65,-.61],[-.79,.43]
    ].map(([u,v])=>V(x-w*u,y+d*v+bias*u,z+lean*v-.021*w*u))
    const frames=arc.map(([z,y,x],j)=>{
      const r=[.001,.18,.26,.31,.42,.55][j]
      // Roots fork in depth, so the six paths read from above as well.
      return cross(z,y,1.65*x, r*width, r*(j<3?.189:.201),j<2?0:-.014)
    })
    for(const [u,r,drop] of [[0,.65,-.021],[.29,1.04,.017],[.57,.94,.024],[.78,.63,.018],[1,.012,0]]) {
      frames.push(cross(endZ-len*(1-u),endY-rise*(1-u)+drop,
        sx-.089*sin(PI*u),width*r,.186*r,sweep*r,-.018*r))
    }
    const branch=loft(frames,(i,j)=>{
      if(j>=7){
        if(i===2||i===0&&j>=8) return 'pearl'
        if(i===3||i===6||i===7) return 'foil'
      }
      if(i===1&&j===5) return 'slate'
      return ['slate','stone','stone','jet','jet','void','jet','slate'][i]
    },(i,j)=>j>=6&&i===2?8:j>=4?4:3)
    hem(rail(branch,2,6),.0039)
    hem(rail(branch,3,6),.00194,'silver')
    hem(rail(branch,0,6),.0033,'pale')
    hem(rail(branch,6,6),.00294,'gold')
    hem(rail(branch,2,0,6),.00243,'bronze')
    if(detail) {
      hem(rail(branch,1,4,9),.00163,'rim')
      lamps(F,rail(branch,4,6,10),13,.00148)
      lamps(F,rail(branch,7,6,10),12,.00139)
    }
    const dock=lerp(lerp(frames[7][2],frames[7][3],.54),lerp(frames[8][2],frames[8][3],.53),.58)
    sortie(F,delta(dock,-.044,.004,0),Math.atan2(rise,len)-.047,k===0?.203:.235)
  })
  // Transverse glass folds join the otherwise delicate ribcage and
  // stabilize the comb of launch arms against its aft counterweight.
  for(let j=0;j<4;j++) {
    const [z,y,x]=paths[j][3]
    const [z2,y2,x2]=paths[j+2][4]
    const beam=blade([
      [z-.014,y+.003,.012,.007,x+.001],
      [z,y,.086,.055,x+.045,0,-.036],
      [mix(z,z2,.51),mix(y,y2,.51)-.077,.109,.049,(x+x2)*.5+.138,0,-.046],
      [z2,y2,.066,.039,x2+.117],
      [z2+.037,y2+.017,.011,.006,x2+.008]
    ],['foil','pearl','pearl','foil','jet','stone','jet','stone'],4,p=>V(1.65*p.x,p.y,p.z))
    hem(rail(beam,2),.00181,'silver')
  }
  const secondary=blade([
    [-1.139,-.423,.014,.019,.03],[-1.05,-.177,.138,.067,.068],
    [-.878,.146,.168,.069,.127],[-.646,.39,.231,.087,.178],
    [-.353,.565,.084,.042,.309],[-.261,.798,.016,.011,.257]
  ],black,4)
  hem(rail(secondary,2),.00166,'rim')
  sortie(F,V(.017,.604,1.272),.162,.229,true)
  sortie(F,V(.17,.372,1.423),.138,.209,true)
}

const trajectory = z => .024-.329*z
// [fore/aft station, beam, armor thickness, distance to the aperture]
const stages=[
  [1.49,.004,.001,.158],[1.202,.201,.086,.133],
  [.887,.377,.174,.117],[.573,.512,.244,.106],
  [.175,.651,.319,.096],[-.169,.688,.347,.093],
  [-.419,.677,.317,.089],[-.764,.635,.298,.083],
  [-1.074,.541,.253,.081],[-1.294,.381,.195,.082],
  [-1.639,.013,.01,.101]
]
function stage(z,ix) {
  for(let i=1;i<stages.length;i++) if(z>=stages[i][0]) {
    const a=stages[i-1],b=stages[i]
    return mix(a[ix],b[ix],sat((z-a[0])/(b[0]-a[0])))
  }
  return stages.at(-1)[ix]
}
function slab(z,w,d,g,s) {
  const stations=[
    [0,1.006],[.52,.935],[.903,.847],[1,.681],[1,.261],
    [.84,.093],[.57,0],[0,-.066],[-.57,0],[-.84,.093],
    [-1,.261],[-1,.681],[-.903,.847],[-.52,.935]
  ]
  return stations.map(([u,v])=>{
    const zz=z+(s===-1?.131*(z+1.64)/3.13:0)
    return V(w*u,trajectory(zz)+s*(g+d*v),zz)
  })
}
function fortress(F,sign) {
  const {loft,detail,hem,tube,random}=F
  const rib=loft(stages.map(([z,w,d,g])=>slab(z,w,d,g,sign)),(i,j)=>{
    if(i===3||i===10) return j<5?'stone':'jet'
    if(i===4||i===9) return 'jet'
    if(i>=5&&i<=8) return 'void'
    if(i===2||i===11) return 'foil'
    return i===0||i===13||i===1?'slate':'stone'
  },(i,j)=>i===3||i===10?8:i<=2||i>=11?6:3)
  hem(rail(rib,6,0,8),.0039)
  hem(rail(rib,8,0,8),.0039)
  hem(rail(rib,0,0,4),.0021,'pale')
  for(const side of [-1,1]) {
    const corner=side===1?3:11, seam=side===1?4:10
    hem(rail(rib,corner),.0032,'gold')
    hem(rail(rib,side<0?12:2,1,10),.0028,'pale')
    hem(rail(rib,seam,0,4),.0022,'bronze')
    if(!detail) continue
    lamps(F,rail(rib,seam,2,10),22,.00318)
    lamps(F,rail(rib,side>0?5:9,4,10),19,.00349)
    lamps(F,facetLine(rib,side>0?3:10,.47,6,10),14,.00261)
    // Stepped broadsides, fine dark seams and recessed decks. Use
    // surface interpolation at the actual rib so bevels never float.
    for(let j=2;j<rib.length-1;j++) {
      const deck=(a,b)=>lerp(lerp(rib[j][corner],rib[j][seam],b),
        lerp(rib[j+1][corner],rib[j+1][seam],b),a)
      const edge=(a,b)=>lerp(lerp(rib[j][0],rib[j][corner],b),
        lerp(rib[j+1][0],rib[j+1][corner],b),a)
      const cut=j<5?.009:.023
      for(let k=0;k<(j<5?2:3);k++) {
        const l=(k+.048)/(j<5?2:3),r=(k+.927)/(j<5?2:3)
        const drop=.12+.31*random(),depth=cut*(.31+.77*random())
        const raised=(u,v)=>delta(deck(u,v),side*depth,0,0)
        const p=[raised(l,drop),raised(r,drop),raised(r,.932),raised(l,.932)]
        const base=[deck(l,drop),deck(r,drop),deck(r,.932),deck(l,.932)]
        const wall=(j>=5||j===4&&k===1)&&random()<.86
        F.loft([base,p],['stone','jet','void','stone'],1,wall?'void':'stone')
        if(wall) {
          lamps(F,[raised(l,.525),raised(r,.525)],8,.00314)
          lamps(F,[raised(l,.765),raised(r,.765)],9,.00296)
          tube([raised(l,.356),raised(r,.356)],.00179,'rim',3)
        }
      }
      const crack=[edge(.77,.01),edge(.67,.39),edge(.73,.432),edge(.66,.89),rib[j+1][corner]]
      tube(crack,.00139,'jet',3)
    }
  }
}
function city(F,sign) {
  const {detail,loft,hem,tube}=F
  const crown=(z,x,s=1)=>trajectory(z)+sign*(stage(z,3)+stage(z,2)*(1-abs(x)/stage(z,1)*.114)+s*.002)
  function tower(z0,z1,x,w,h) {
    const ring=(z,r,y)=>[
      [-.84,0],[-1,.31],[-.95,.83],[-.74,1],[.63,1],[.93,.88],[1,.24],[.91,0]
    ].map(([u,v])=>{
      const px=1.59*(x+r*w*u)
      return V(px,crown(z,px)+sign*(v*h*r+y),z)
    })
    const ribs=loft([
      ring(z0,.34,-.021),ring(mix(z0,z1,.12),.89,-.003),
      ring(mix(z0,z1,.4),1,0),ring(mix(z0,z1,.85),.89,0),
      ring(z1,.18,-.02)
    ],['stone','void','jet','slate','stone','jet','void','jet'],detail?2:1)
    hem(rail(ribs,3),.0019,'rim')
    if(!detail) return
    for(const i of [1,6]) {
      lamps(F,facetLine(ribs,i,.32,1,4),12,.00283)
      lamps(F,facetLine(ribs,i,.71,1,4),16,.00206)
    }
    const mast=lerp(ribs[2][3],ribs[2][4],.5)
    if(abs(x)>.1&&z0>-.6) return
    tube([mast,delta(mast,0,.021*sign,0),delta(mast,0,.055*sign,-.006)],
      t=>.009*(1-.84*t),'jet',6)
    const cap=delta(mast,0,.054*sign,-.006)
    tube([delta(cap,0,0,-.017),delta(cap,0,0,.013)],.0051,'slate',5)
    tube([delta(cap,0,0,.013),delta(cap,0,0,.016)],.0041,'ember',4)
  }
  tower(.028,-.591,.007,.059,.039)
  tower(-.508,-1.102,.016,.106,.069)
  tower(-1.026,-1.547,-.005,.074,.061)
  if(!detail) return
  tower(.929,.383,.022,.027,.025)
  for(const s of [-1,1]) {
    tower(-.221,-.869,.179*s,.028,.039)
    tower(-.912,-1.273,.124*s,.037,.041)
    for(let j=0;j<41;j++) {
      if(F.random()<.32) continue
      const z=mix(.769,-1.29,j/41),x=(.29+F.random()*.35)*stage(z,1)*s
      const r=.003+.011*F.random(),height=.002+F.random()*.009
      const edge=(z,u)=>V(x+r*u,crown(z,x+r*u),z)
      const corners=[edge(z,-1),edge(z,1),edge(z-.03,1),edge(z-.03,-1)]
      loft([corners,corners.map(p=>delta(p,0,height*sign,0))],'jet',1,'stone')
    }
  }
}
// Light doubles back on itself around the aperture. The two faces share
// a curved opening, while the radiating filaments follow its actual rim.
function rift(F) {
  const {detail,tri,tube,hem,moving}=F
  const n=detail?68:21,m=detail?23:8
  for(const side of [-1,1]) {
    const mouth=(u,v,lift=0)=>{
      const z=mix(1.621-.131*v,-.834,u)-.226*(1-u)**3*sin(v*PI)
      const curve=.34*sin(PI*u)**2*sin(3*PI*v+.86+5*sin(PI*u))
      const w=stage(z-.131*(1-v),1)
      const x=side*(w*(.586+.092*sin(PI*v)+curve*sin(PI*v))+lift*sat((1.49+.131*(1-v)-z)*8))
      const y=trajectory(z)+(2*v-1)*(stage(z,3)+.022*sat(u*7))+.035*sin(tau*u)*sin(PI*v)
      return V(x,y,z)
    }
    const prev=[]
    for(let i=0;i<=n;i++) {
      const next=[]
      for(let j=0;j<=m;j++) {
        const p=mouth(i/n,j/m)
        next.push(p)
        if(i*j) F.quad(prev[j-1],prev[j],p,next[j-1],'night',1,V(side,0,0),.38)
      }
      prev.splice(0,prev.length,...next)
    }
    for(const edge of [0,1]) {
      const path=Array.from({length:n+1},(_,j)=>mouth(j/n,edge,.0014))
      hem(path,.0031,'gold')
    }
    moving('pulse',V(0,.004,.469),()=>{
      const q=detail?1790:104
      for(let j=0;j<q;j++) {
        const t=F.random(),v=.019+.963*F.random()
        const p=mouth(t,v,.003+F.random()*.009)
        const k=F.random(),r=(.00111+.00396*k**6)*(detail?1:1.94)
        const kind=k<.59?'dust':k<.9?'silver':k<.97?'nova':'spark'
        const a=delta(p,0,r,0),b=delta(p,0,0,r),c=delta(p,0,-r,0),d=delta(p,0,0,-r)
        tri(a,b,c,kind);tri(a,c,d,kind)
      }
    })
    if(detail) {
      // Tiny barred spirals seen nearly edge-on, stretched lengthwise
      // toward the wells on the fore and aft sides of the rift.
      for(const [cx,cy,radius] of [[.176,.47,.066],[.449,.39,.029]]) {
        const ellipse=(r,a)=>mouth(cx+.46*r*cos(a),cy+1.2*r*sin(a)+.56*r*cos(a),.016)
        for(let j=0;j<3;j++) {
          const path=Array.from({length:47},(_,n)=>ellipse(radius*n/46,tau*j/3+n*.155))
          tube(path,t=>.00045+.00146*(1-t),j===0?'dust':'mist',4)
        }
        const p=ellipse(0,0)
        flare(F,p,V(.002,.013,0),V(.009,-.013,.065))
        tube([delta(p,0,0,-.018),p,delta(p,0,0,.018)],t=>.00047+.00391*sin(t*PI),'spark',5)
      }
    }
    const path=Array.from({length:m+1},(_,i)=>mouth(0,i/m,.0023))
    hem(path,.00298,detail?'silver':'halo')
    for(const end of [0,.49,.677]) {
      for(let k=0;k<(detail?13:2);k++) {
        const phase=k/12, points=[]
        for(let j=0;j<=m;j++) {
          const t=j/m
          const u=end===0?(1-t)*phase*.034:end+.151*t+.106*sin(PI*t)-.091*phase*sin(PI*t+.11)
          points.push(mouth(u,t,.0136+(1.07-phase)*.011))
        }
        tube(points,t=>.00019+sin(PI*t)**.66*(k===0?.00518:.00119),k===0?'spark':k<2?'gold':k%3?'bronze':'halo',detail?4:3)
        if(detail&&k===0) {
          const cusp=points[Math.round(m*.61)]
          flare(F,cusp,V(.008,.066,0),V(.012,-.026,.089))
          for(let b=0;b<4;b++) {
            tube(points,t=>.0002+sin(PI*t)**.87*(.006+.005*b),b<2?'light':'corona',5)
          }
        }
      }
    }
  }
}
function crescent(F) {
  const {detail,loft,hem}=F
  const n=detail?32:16
  const arc=(t,u,v)=>{
    const a=-1.068+t*2.984
    const s=sin(PI*t)**.68
    const r=.768+s*(.116*u+.033)
    const z=-1.028+.142*sin(a)+s*v*.169
    return V(1.09*r*cos(a),trajectory(z)+r*sin(a),z)
  }
  const sections=Array.from({length:n+1},(_,i)=>
    [[1,0],[.6,.72],[0,1],[-.83,.63],[-1,0],[-.73,-.54],[0,-1],[.74,-.57]].map(([u,v])=>arc(i/n,u,v)))
  const jewel=loft(sections,['pearl','pearl','foil','foil','foil','pearl','pearl','pearl'],detail?4:1, false)
  hem(rail(jewel,0),.00249,'silver')
  hem(rail(jewel,4),.0022,'gold')
  if(detail) {
    hem(rail(jewel,2),.00151,'pale')
    hem(rail(jewel,6),.00126,'gold')
  }
  // A short wedge keys the crescent to the buried secondary hull.
  for(const s of [-1,1]) {
    const strut=F.blade([
      [-.773,0,.012,.003,.19],[-.908,0,.071,.023,.321],
      [-.967,0,.061,.032,.612],[-1.08,0,.029,.02,.654]
    ],['jet','stone','slate','stone','jet','jet','stone','stone'],4,
      p=>V(1.33*p.x,1.5*p.y+trajectory(p.z)+.016*s,p.z))
    hem(rail(strut,0,1),.00243)
  }
}
function aphelion(F) {
  for(const s of [-1,1]) {
    fortress(F,s)
    city(F,s)
  }
  F.blade([
    [.129,0,.186,.033],[-.287,0,.35,.193],[-.554,0,.416,.219],
    [-.939,0,.554,.266],[-1.239,0,.39,.212],[-1.533,0,.118,.137]
  ],black,5,p=>V(p.x,p.y+trajectory(p.z),p.z))
  rift(F)
  crescent(F)
}

// The evacuation ark carries a patch of open sky between two basalt bows.
// Work in berth coordinates: the portal axis is Y, the paired wakes face -Z.
function arkHull(F,side) {
  const {detail,blade,tube,hem}=F
  const reflect=p=>V(side*p.x,p.y,p.z)
  const upper=blade([
    [.5,-.024,.004,.003,.081,-.002],
    [.422,.004,.046,.031,.138,-.028,.004,-.21],
    [.299,.012,.079,.05,.195,-.038,.009,-.19],
    [.17,.035,.092,.073,.252,-.042,.002,-.17],
    [.036,.054,.091,.085,.278,-.027,-.017,.08],
    [-.112,.079,.089,.091,.273,-.021,-.022,.18],
    [-.223,.103,.074,.083,.249,-.006,-.01,.21],
    [-.317,.13,.051,.064,.234,-.01,-.017,.22],
    [-.442,.199,.002,.003,.213,-.003]
  ],(i,j)=>{
    if(i===3||i===4) return j>2?'pearl':'foil'
    if(i===0) return j>=5?'foil':'stone'
    if(i===2&&(j===2||j===7||j===8)) return 'foil'
    return black[i]
  },5,reflect)
  const gallery=blade([
    [.463,-.046,.002,.003,.089],
    [.361,-.043,.063,.03,.166,-.017],
    [.236,-.023,.089,.047,.218,-.033,.009],
    [.06,-.019,.104,.053,.249,-.042,.015],
    [-.101,-.003,.113,.061,.24,-.027,.011],
    [-.224,.024,.117,.071,.218,-.017,.004],
    [-.337,.038,.108,.054,.194,.013,.002],
    [-.435,.051,.067,.037,.162,.009],
    [-.485,.044,.012,.01,.146]
  ],['pearl','jet','slate','stone','jet','jet','foil','pearl'],4,reflect)
  const keel=blade([
    [.41,-.071,.003,.002,.097],
    [.3,-.079,.055,.037,.157,-.018],
    [.171,-.093,.081,.056,.208,-.03,.014],
    [.021,-.106,.102,.079,.237,-.04,.024,.13],
    [-.137,-.093,.117,.083,.223,-.038,.029,.17],
    [-.264,-.067,.111,.071,.195,-.022,.017,-.1],
    [-.382,-.031,.071,.044,.157,.011,.002],
    [-.473,.036,.008,.009,.141]
  ],['slate','jet','jet','jet','stone','pearl','stone','stone'],4,reflect)
  hem(rail(upper,0),.00117)
  hem(rail(upper,4),.00089,'silver')
  hem(rail(gallery,0),.00111)
  hem(rail(keel,0),.00098,'bronze')
  hem(rail(keel,6,0,6),.00075)
  hem(rail(upper,2,4),.00084,'pale')
  // Stagger the outer leaves so the warm lights in the gallery stay
  // visible along both flanks, even when the ark banks.
  for(let j=1;j<=5;j++){
    const a=gallery[j][0], b=gallery[j+1][0]
    const roof=lerp(upper[j][0],upper[j+1][0],.51)
    const peak=delta(lerp(a,b,.5),.007*side,.02,0)
    const bridge=lerp(roof,peak,.38)
    const strut=F.loft([delta(roof,-side*.016,.002,0),bridge,peak].map((p,i)=>{
      const r=[.012,.009,.014][i]
      return [[0,1],[.7,.53],[1,-.71],[0,-1],[-1,-.57],[-.8,.41]]
        .map(([u,v])=>delta(p,side*r*u,-r*u*.48,r*v*1.46))
    }),['jet','bronze','stone','stone','jet','jet'],2)
    tube(rail(strut,1),detail?.00064:.0014,'gold',4)
    const rib=blade([
      [.039,0,.001,.002],[.017,.001,.012,.011,0,-.003,-.004],
      [-.003,.007,.018,.017,0,-.008,-.007],[-.024,.016,.012,.011,0,-.008,-.004],
      [-.05,.029,.001,.001,-.012]
    ],['slate','stone','foil','stone','jet','jet','pearl','jet'],2,
      p=>delta(peak,side*p.x,p.y,p.z))
    tube(rail(rib,0),detail?.00094:.0018,'bronze',4)
    tube(rail(rib,1,1),detail?.00064:.00174,'gold',4)
    const lamp=t=>delta(lerp(a,b,t),.002*side,.006,0)
    const n=detail?13:5
    for(let k=0;k<n;k++){
      if((k+2*j)%5===0) continue
      tube([lamp(k/n),lamp((k+.54)/n)],detail?.00145:.0025,k%4?'cabin':'spark',4)
    }
    if(detail){
      lamps(F,rail(keel,0,j,j+2),13,.0014)
      tube([a,b],.00132,'gold',5)
    }
  }
  // The opal tail feathers sheathe two crystalline exhaust throats.
  const tail=blade([
    [-.148,-.031,.007,.011,.13],[-.223,.019,.053,.059,.144],
    [-.301,.058,.062,.068,.152,.019,.018,-.2],
    [-.388,.066,.05,.052,.149,.019,.007,.22],
    [-.464,.041,.044,.036,.146,.019],
    [-.496,.038,.009,.007,.146]
  ],['jet','pearl','foil','pearl','stone','stone','jet','foil'],4,reflect)
  hem(rail(tail,2),.00098)
  hem(rail(tail,4),.00069,'pale')
  const exhaust=blade([
    [-.409,.021,.004,.004,.144],[-.452,.033,.028,.023,.146],
    [-.482,.038,.031,.025,.146],[-.4977,.038,.015,.014,.146]
  ],(i,j)=>j===3?'gold':'stone',3,reflect,'spark')
  tube([...exhaust[2],exhaust[2][0]],.00168,'bronze',5)
  tube([...exhaust[3],exhaust[3][0]],.0023,'silver',5)
  for(let i=0;i<8;i+=2) tube(rail(exhaust,i,1),.0017,'gold',4)
  // The narrow gold script is inlaid in the two upper cleavage planes.
  // Split strokes at their shared diagonal so they follow the actual facets.
  for(let j=2;j<8;j++){
    const a=upper[j-1][1], b=upper[j-1][2], c=upper[j][2], d=upper[j][1]
    const mark=(u,t)=>{
      const p=u>t?lerp(lerp(a,d,(u-t)/(1-t)),c,t):lerp(lerp(a,b,(t-u)/(1-u)),c,u)
      return delta(p,0,.00056,0)
    }
    const fraction=.34
    tube([mark(0,fraction),mark(fraction,fraction),mark(1,fraction)],detail?.00069:.0015,'bronze',4)
    const strokes=detail?7:3
    for(let k=0;k<strokes;k++){
      const u=(k+.24)/strokes, length=k%3?.129:.31
      tube([mark(u,fraction+.029),mark(u+.12/strokes,fraction+length)],detail?.00072:.00133,k%3?'bronze':'gold',4)
    }
  }
  if(detail){
    hem(rail(upper,1),.00063,'rim')
    hem(rail(upper,3,1,7),.00072,'bronze')
    hem(rail(gallery,7,1),.00081,'silver')
    hem(rail(keel,7,1),.00072,'rim')
    for(const t of [.21,.59]) lamps(F,facetLine(keel,0,t,2),13,.00105)
  }
}

// The sky well has a parabolic floor. Its orbiting star map is carried
// on the same curve, just clear of the stone, so it survives low angles.
const wellHeight=r=>.025+1.19*r*r
function arkSky(F) {
  const {detail,random,tri}=F
  const count=detail?88:44, rows=detail?28:13
  const violet=rgb(0x725db8),indigo=rgb(0x1e144d),honey=rgb(0xf5b668)
  const origin=V(0,wellHeight(0),0)
  let previous
  for(let j=0;j<=rows;j++){
    const r=.178*j/rows, u=j/rows
    const next=[]
    for(let k=0;k<count;k++){
      const a=tau*k/count
      const turbulence=.21*sin(5*a+19*u)+.12*sin(7*a-26*u)
      const wave=pow(.5+.5*cos(2*a+12*u+turbulence),5)
      const vein=sat(.13+.85*wave+.25*random())*(1-u**4)
      const c=blend(blend(indigo,violet,.51*vein),honey,.8*vein*(1-u)**3)
      next.push([j?V(r*cos(a),wellHeight(r),r*sin(a)):origin,tone(c,.32+.59*vein)])
    }
    if(j) for(let k=0;k<count;k++){
      const t=(k+1)%count, a=previous[k],b=previous[t],c=next[t],d=next[k]
      if(j>1) tri(a[0],b[0],c[0],'night',a[1],b[1],c[1])
      tri(a[0],c[0],d[0],'night',a[1],c[1],d[1])
    }
    previous=next
  }
  for(let i=0;i<(detail?960:187);i++){
    const spiral=i%3===0
    const r=.165*(spiral?.15+.83*random():Math.sqrt(random()))
    const angle=spiral?PI*(i%2)-6*r/.178+random()*.39:random()*tau
    const p=V(r*cos(angle),wellHeight(r)+.0022+random()*.003,r*sin(angle))
    const intensity=random(), l=(detail?.00032:.00093)+.00147*intensity**8
    const star=intensity>.986?'spark':intensity>.87?'nova':intensity>.44?'dust':'violet'
    const a=delta(p,l,0,0),b=delta(p,0,0,-l),c=delta(p,-l,0,0),d=delta(p,0,0,l)
    tri(a,b,c,star)
    tri(c,d,a,star)
    if(intensity>.984) for(let k=0;k<4;k++){
      const angle=k*PI*.5
      tri(delta(p,l*.32*sin(angle),0,-l*.32*cos(angle)),
        delta(p,-l*.32*sin(angle),0,l*.32*cos(angle)),delta(p,l*3.5*cos(angle),0,l*3.5*sin(angle)),'silver')
    }
  }
}

function arkConstellation(F) {
  const {tube,tri,detail,random}=F
  for(const s of [-1,1]){
    const p=(t,bias=0)=>{
      const r=.017+.145*t+bias
      const a=6*r/.178
      return V(s*r*cos(a),wellHeight(r)+.0065+random()*.003,-s*r*sin(a))
    }
    // A broken line of hot stars along each arm keeps the spiral legible
    // when individual sparks fall below a pixel in the battlefield view.
    const segments=detail?64:30
    for(let j=0;j<segments;j++){
      const t=j/segments
      const start=p(t),end=p(t+.81/segments)
      tube([start,end],(detail?.00071:.00159)*(.39+sin(PI*t)**.5),t<.38?'ember':j%3?'violet':'dust',4)
    }
    const n=detail?520:128
    for(let j=0;j<n;j++){
      const t=random(),q=p(t,(random()-.5)*(.009+.013*t))
      const l=(detail?.00049:.00087)*(.47+random()*1.31)
      tri(delta(q,l,0,0),delta(q,0,0,-l),delta(q,-l,0,l),t<.37?'ember':j%3?'dust':'silver')
    }
  }
  const gem=F.blade([
    [-.009,0,.002,.002],[.012,0,.019,.019],[.024,0,.013,.013],[.049,0,.001,.001]
  ],['spark','pearl','gold','spark','pearl','spark','gold','pearl'],3,
    p=>V(p.x,p.z+.044,p.y),'spark')
  tube([...gem[1],gem[1][0]],.00184,'spark',5)
  const n=detail?52:27
  const ring=Array.from({length:n+1},(_,k)=>V(.032*cos(tau*k/n),.056,.032*sin(tau*k/n)))
  tube(ring,detail?.00096:.00181,'gold',4)
}
function arkWell(F) {
  const {detail,loft,tube}=F
  const n=detail?80:48
  const ring=(r,y)=>Array.from({length:n+1},(_,j)=>V(r*cos(tau*j/n),y,r*sin(tau*j/n)))
  const section=[
    [.173,.06],[.175,.083],[.186,.102],[.206,.109],[.22,.092],
    [.23,.061],[.235,.012],[.224,-.056],[.178,-.119],[.087,-.155],[.028,-.176],
    [.022,-.145],[.116,-.04]
  ]
  const shades=['jet','bronze','pearl','foil','stone','jet','pearl','stone','jet','foil','stone','stone','jet']
  const rim=loft(Array.from({length:n+1},(_,j)=>section.map(([r,y])=>V(r*cos(tau*j/n),y,r*sin(tau*j/n)))),
    (i,j)=>i===2&&j%5===0?'gold':shades[i],i=>i===2||i===3?3:i>5?2:1,false)
  tube(ring(.174,.085),detail?.0022:.0049,'gold',detail?6:4)
  tube(ring(.206,.109),detail?.0014:.0031,'silver',4)
  tube(ring(.232,.011),detail?.0018:.0037,'gold',4)
  for(let j=0;j<n;j+=2){
    const [a,b]=[rim[j][2],rim[j][3]]
    tube([lerp(a,b,.14),lerp(a,b,j%10===0?.97:.58)],j%10===0?.0024:.00135,j%10===0?'spark':'bronze',4)
  }
  if(detail){
    tube(ring(.18,-.116),.002,'bronze')
    tube(ring(.089,-.155),.0016,'gold')
    for(const t of [.28,.68]) lamps(F,facetLine(rim,5,t),4,.00135)
  }
}

export function buildFerry(detail=true) {
  const F=lapidary(detail)
  for(const side of [-1,1]) arkHull(F,side)
  arkWell(F)
  F.blade([[-.201,0,.002,.002],[-.17,0,.046,.046],[-.13,0,.017,.017]],nacre,4,p=>V(p.x,p.z,p.y))
  const ark=F.finish()
  const sky=lapidary(detail)
  arkSky(sky)
  arkConstellation(sky)
  const portal=sky.finish()
  portal.name='Spiral passage'
  portal.userData.drive='spin'
  ark.add(portal)
  ark.name='Oruun evacuation ark'
  for(const side of [-1,1]){
    const wake=new T.Object3D()
    wake.name=side<0?'Wake0':'Wake1'
    wake.position.set(side*.146,.038,-.5)
    ark.add(wake)
  }
  return ark
}
