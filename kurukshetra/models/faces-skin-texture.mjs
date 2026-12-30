// Both maps are linear data. A single pair serves every articulated actor,
// including repeated riders. No readback or per-character canvas processing.
const T = globalThis.THREE;
const size = 512;
const { abs, exp, max, min, floor } = Math;
const bell = (d,w) => exp(-d*d/(w*w));
const smooth = t => t*t*(3-2*t);
const sat = t => max(0,min(t,1));
let grain, relief;

function map(name, pixels, tile) {
  const t = new T.DataTexture(new Uint8Array(pixels.buffer), size, size);
  t.name = name;
  if (tile) t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  return t;
}

// A repeating patch about a palm across. Red holds relief, green
// surface moisture, blue melanin and alpha the vascular undertone.
export function skinGrain() {
  if (grain) return grain;
  let seed = 0x9ab375;
  const rnd = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const field = Float32Array.from({length: size*size}, () => rnd()-.5);
  const data = new Uint8ClampedArray(size*size*4);
  function noise(i,j,scale) {
    const n = size/scale-1;
    const x = i/scale, y = j/scale;
    const l = floor(x), k = floor(y);
    const u = smooth(x-l), v = smooth(y-k);
    const a = l&n, b = (l+1)&n, c = (k&n)*size, d = ((k+1)&n)*size;
    return (1-v)*(field[a+c]*(1-u)+field[b+c]*u) + v*(field[a+d]*(1-u)+field[b+d]*u);
  }
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const p = (j*size+i)*4;
    const fine = rnd()-.5, cell = noise(i,j,2), grit = noise(i,j,4);
    const tint = noise(i,j,16), sun = noise(i,j,64), flush = noise(j,i,32);
    const furrow = sat(1-abs(grit+.31*cell)*9);
    data[p] = 135+33*fine+37*cell+17*grit-24*furrow;
    data[p+1] = 77+42*fine+65*cell+51*tint+38*flush-20*furrow;
    data[p+2] = 127+18*fine+26*grit+42*tint+61*sun;
    data[p+3] = 127+27*grit+46*noise(j,i,8)+89*flush;
  }
  function stamp(x,y,rx,ry,draw) {
    for (let j=floor(y-ry); j<=y+ry; j++) for (let i=floor(x-rx); i<=x+rx; i++) {
      const dx = (i-x)/rx, dy = (j-y)/ry;
      const d = dx*dx+dy*dy;
      if (d<1) draw((((j+size)%size)*size+(i+size)%size)*4, d);
    }
  }
  // The lip and pit have opposite slopes. Use a jittered distribution,
  // leaving occasional clear spots between clusters of larger pores.
  for (let k=0; k<12500; k++) {
    const r = .85+rnd()*.95;
    stamp(rnd()*size,rnd()*size,r,r*(1+.31*rnd()),(p,d)=>{
      const pit = max(0,1-d*2.4);
      data[p] += 24*bell(d-.54,.24)-108*pit;
      data[p+1] -= 45*pit;
      data[p+2] += 37*pit;
    });
  }
  // Freckles alter reflectance without changing the surface gradient.
  for (let k=0; k<160; k++) {
    const r = .72+2.32*rnd()**3, depth = 48+115*rnd();
    stamp(rnd()*size,rnd()*size,r,r*(.6+.7*rnd()),(p,d)=>{
      data[p+2] += depth*(1-d);
    });
  }
  // Irregular convex beads, with higher gloss and a rounded shoulder.
  for (let k=0; k<52; k++) {
    const r = .86+2.44*rnd()**2;
    stamp(rnd()*size,rnd()*size,r,r*(1+.64*rnd()),(p,d)=>{
      const t = (1-d)**.6;
      data[p] += 143*t;
      data[p+1] = max(data[p+1],140+115*t);
    });
  }
  return grain = map('Epidermal grain',data,true);
}

// The face UV frame runs from the chin to the crown, centred on the nose.
// These are tissue properties, independent of light and viewing angle.
export function skinRelief() {
  if (relief) return relief;
  const data = new Uint8ClampedArray(size*size*4);
  for (let j=0; j<size; j++) for (let i=0; i<size; i++) {
    const x = abs((i+.5)/size-.5), y = (j+.5)/size;
    const p = (j*size+i)*4;
    const brow = bell(x-.142,.112)*bell(y-.517,.027);
    const lid = bell(x-.151,.083)*bell(y-.466,.046);
    const lip = bell(x,.096)*bell(y-.181,.029);
    const nose = bell(x,.068)*bell(y-.328,.087);
    const cheek = bell(y-.361,.081)*bell(x-.207,.087);
    const bridge = bell(x,.042)*bell(y-.429,.117);
    const chin = bell(x,.094)*bell(y-.089,.048);
    const forehead = bell(y-.614,.075)*bell(x,.232);
    const temple = bell(y-.49,.138)*bell(x-.286,.061);
    const grain = .0012*Math.sin(x*452+y*107)+.0009*Math.cos(x*87+y*197);
    let crease = bell(x-.025-.22*(y-.506)+grain,.0054)*bell(y-.541,.038);
    crease += .67*bell(y-.579-.15*x*x+grain,.0031)*bell(x-.09,.091);
    crease += .54*bell(y-.608+.21*x*x+grain,.0033)*bell(x,.195);
    crease += .81*bell(y-.632+.21*x*x+grain,.0035)*bell(x,.192);
    crease += .68*bell(y-.423-.13*abs(x-.152)+grain,.0037)*bell(x-.156,.068);
    crease += .57*bell(x-.086-.361*(.271-y)+grain,.0057)*bell(y-.217,.055);
    for (const slope of [-.56,-.26,.11]) {
      crease += .61*bell(y-.463-slope*(x-.202)+grain,.003)*bell(x-.245,.033);
    }
    const marking = bell(x,.073)*bell(y-.614,.074);
    data[p] = crease*222;
    data[p+1] = 255*(.49*forehead+.86*nose+.64*bridge+.36*cheek+.39*lid+.9*lip+.3*chin);
    data[p+2] = 115+102*cheek+88*nose+113*lip+34*lid-33*forehead-31*temple;
    data[p+3] = 255*sat(1-1.29*brow-.76*lid-.72*lip-.84*marking);
  }
  return relief = map('Dermal folds and vascular masks',data,false);
}
