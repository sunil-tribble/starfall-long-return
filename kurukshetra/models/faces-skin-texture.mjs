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
    // Shallow furrows connect the pores. Keep their distribution distinct
    // from the wider capillary branches just beneath the surface.
    const furrow = sat(1-abs(grit+.31*cell)*9);
    const capillary = sat(1-abs(flush+.067*grit)*21)*sat(.72+1.83*tint);
    data[p] = 135+21*fine+30*cell+14*grit-24*furrow;
    data[p+1] = 81+22*fine+42*cell+66*tint+59*flush-23*furrow;
    data[p+2] = 124+20*fine+27*grit+53*tint+68*sun;
    data[p+3] = 122+19*grit+47*noise(j,i,8)+84*flush+80*capillary;
  }
  function stamp(x,y,rx,ry,draw) {
    for (let j=floor(y-ry); j<=y+ry; j++) for (let i=floor(x-rx); i<=x+rx; i++) {
      const dx = (i-x)/rx, dy = (j-y)/ry;
      const d = dx*dx+dy*dy;
      if (d<1) draw((((j+size)%size)*size+(i+size)%size)*4, d, dy);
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
  for (let k=0; k<234; k++) {
    const r = .88+2.41*rnd()**3, depth = 56+91*rnd();
    stamp(rnd()*size,rnd()*size,r,r*(.6+.7*rnd()),(p,d)=>{
      data[p+2] += depth*(1-d);
    });
  }
  // A few larger beads collect on the surface. Their lower shoulders
  // bulge and the damp margin remains smooth after the crest mips away.
  for (let k=0; k<55; k++) {
    const r = 1.46+3.62*rnd()**2, stretch=1+.88*rnd();
    stamp(rnd()*size,rnd()*size,r,r*stretch,(p,d,dy)=>{
      const t = (1-d)*(.92-.33*dy);
      data[p] += 111*t;
      data[p+1] = max(data[p+1],133+128*sat(t*1.69));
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
    const u = (i+.5)/size-.5, x = abs(u), y = (j+.5)/size;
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
    const grain = .00067*Math.sin(u*442+y*88)+.0012*Math.cos(u*104-y*261);
    // Vary lengths and directions on the two sides of the face. The
    // expression controller tensions glabella and forehead together.
    const arch=y+.0049*Math.cos(u*30.8+y*38)+.112*x*x+grain;
    let crease = bell(x-.021-.25*(y-.511)+grain,.0043)*bell(y-.542,.039);
    crease += .57*bell(x-.044+.134*(y-.551)-grain,.0029)*bell(y-.556,.019);
    crease += .73*bell(arch-.577,.0027)*bell(x-.088,.095);
    crease += .71*bell(arch-.608,.0031)*bell(u+.019,.19);
    crease += .92*bell(arch-.637,.0035)*bell(u-.023,.174);
    crease += .51*bell(arch-.662,.0031)*bell(x-.083,.114);
    const bag=y-.419-2.91*(x-.14)**2-.004*Math.sin(u*64)+grain;
    crease += .85*bell(bag,.0039)*bell(x-.148,.076);
    crease += .60*bell(bag+.019,.0026)*bell(x-.126,.048);
    const fold=x-.084-.4*(.281-y)-.008*Math.sin(y*27+u*11)+grain;
    crease += .89*bell(fold,.0048)*bell(y-.221,.054);
    crease += .39*bell(fold-.012,.0034)*bell(y-.211,.028);
    for (const slope of [-.78,-.44,-.15,.27]) {
      crease += .85*bell(y-.462-slope*(x-.208)+grain,.0027)*bell(x-.256,.031);
    }
    const marking = bell(x,.073)*bell(y-.614,.074);
    data[p] = crease*222;
    data[p+1] = 255*(.64*forehead+.55*nose+.48*bridge+.54*cheek+.32*lid+.4*lip+.33*chin+.31*temple);
    data[p+2] = 115+102*cheek+88*nose+113*lip+34*lid-33*forehead-31*temple;
    data[p+3] = 255*sat(1-1.29*brow-.76*lid-.72*lip-.84*marking);
  }
  return relief = map('Dermal folds and vascular masks',data,false);
}
