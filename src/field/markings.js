// Registration bands in bind space. The four coefficients act on x, |x|,
// z and a constant. A folded cut spans paired wings. A signed cut crosses
// the deck in one piece. Keep the catalogue (.5) on the forward chevron.
export const deckBands = new Float32Array([
  0, 11, 0, -2.85,
  5.5, 0, 2.25, -1.18,
  0, 0, 10.1, 1.45,
  0, 9.4, 0, 0,
  0, 7.7, 9.2, -2.04,
  -5.5, 0, 2.25, -1.18,
  0, -6.8, 7.3, 1.34,
  5.1, 0, 8.1, -0.08,
]);

// Pairs of linear reflectances for the field and band. The lower fairing
// keeps the primary fleet color even under a white or turquoise deck.
export const deckColors = [
  new Float32Array([
    0.005, 0.018, 0.103,  0.73, 0.74, 0.70,
    0.006, 0.54, 0.77,    0.004, 0.024, 0.12,
    0.009, 0.105, 0.75,   0.33, 0.58, 0.76,
    0.52, 0.62, 0.69,     0.006, 0.055, 0.31,
    0.005, 0.041, 0.155,  0.009, 0.69, 0.83,
    0.013, 0.18, 0.70,    0.006, 0.012, 0.044,
  ]),
  new Float32Array([
    0.139, 0.009, 0.008,  0.69, 0.61, 0.49,
    0.76, 0.147, 0.022,   0.069, 0.013, 0.015,
    0.64, 0.024, 0.016,   0.67, 0.41, 0.26,
    0.57, 0.49, 0.39,     0.32, 0.009, 0.006,
    0.204, 0.008, 0.019,  0.76, 0.192, 0.032,
    0.69, 0.049, 0.023,   0.047, 0.009, 0.013,
  ]),
];

export const deckPaint = `
  // The fairing stays in team color. The optics, running gear and
  // instruments above the deck keep their native finish.
  float upperPlate=smoothstep(.211,.254,p.y);
  float painted=smoothstep(.139,.171,p.y)*(1.-smoothstep(.342,.374,p.y));
  painted*=smoothstep(-.14,.52,face.y)*mix(.65,1.,upperPlate)*mix(.66,.99,command);
  vec3 pigment=team*vec3(.58,.50,.76)+vec3(.004);
  vec3 livery=.49*pigment;
  float tactical=smoothstep(.36,1.,command);
  bool paleBand=false;
  if(upperPlate>0. && painted>0.){
    // Use the stable surface seed, never the transient instance row.
    // Center the catalogue seed on the middle inspection scheme.
    float cut=fract(roll+.0625)*8.;
    vec4 band=deckBands[int(cut)];
    float scheme=fract(cut);
    float charcoal=step(2./3.,scheme);
    vec3 pearl=mix(vec3(.552,.474,.362),vec3(.47,.55,.62),team.b);
    pearl=mix(pearl,vec3(.012,.018,.026),charcoal);
    pigment*=mix(.49,mix(.12,.9,step(1./3.,scheme)),upperPlate);
    // Filter the broad field and its fine return with the same projected
    // footprint. Fade the return when it falls below a pixel.
    float line=abs(dot(band,vec4(p.x,abs(p.x),p.z,1.)));
    float width=clamp(dot(abs(band.xyz),footprint.xxz)*.51,.004,.54);
    float field=1.-smoothstep(1.-width,1.+width,line);
    float trim=(1.-smoothstep(0.,.13+width,abs(line-1.32)))*.13/(.13+width);
    float mark=max(field,.78*trim);
    // Reverse the cut around the Kestrel's canopy. Both silhouettes
    // finish with a continuous stroke along the leading edge.
    mark=mix(mark,1.-mark,lightDeck);
    mark=mix(mark,.83,smoothstep(.186,.304,p.z))*upperPlate;
    livery=mix(pigment,pearl,mark);
    // The wear seed advances by .618 per unit. Eight repeats put
    // consecutive vehicles in the same paint scheme. At 27 repeats
    // their palette indices advance by roughly four places out of six.
    int base=2*int(fract(roll*27.)*6.);
    vec3 colors=mix(deckColors[base],deckColors[base+1],mark);
    livery=mix(livery,colors,tactical*upperPlate);
    paleBand=mark>.42 && charcoal<.5;
  }
  // A dark return behind the two pale front corners follows the
  // chassis through a turn, independent of the upper assembly's aim.
  float prow=p.z+.30*abs(p.x)+.118*lightDeck;
  float edgeInk=tactical*smoothstep(.374,.406,prow);
  vec3 tip=mix(vec3(.77,.54,.34),vec3(.54,.73,.82),team.b);
  livery=mix(livery,mix(vec3(.008,.014,.021),tip,smoothstep(.415,.446,prow)),edgeInk);
  painted=max(painted,edgeInk*smoothstep(.105,.138,p.y)*smoothstep(.02,.59,face.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,livery*mix(.5,1.,command),painted);
  // Keep a few high-visibility recovery panels in each column. Their
  // position follows the hull, so they remain stable through turret turns.
  float rescue=step(.84,fract(roll*5.))*tactical;
  float stripe=abs(p.z-.064+.45*abs(p.x));
  float slash=1.-smoothstep(.064,.101,stripe);
  vec3 safety=mix(vec3(.99,.89,.58),vec3(.98,.57,.028),team.b);
  float enamel=rescue*painted;
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(safety,team*.28,slash),enamel);
  totalEmissiveRadiance*=1.-painted;
  rubbed*=1.-painted*.86;
`;

// One mipmapped sheet for enamel, safety yellow and the two-tone fleet markings.
// Opaque black between shapes keeps the separations clean at lower mip levels.
// Six columns fit the close-up maintenance marks in the same texture.
const columns = 6;
const maxStamps = 6;
let atlas;
function makeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const g = canvas.getContext('2d');
  const paint = '#f00',
    amber = '#0f0',
    accent = '#00f';
  const bar = (x, y, w, h, color = paint) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const shape = (path, color = paint) => {
    g.fillStyle = color;
    g.fill(new Path2D(path), 'evenodd');
  };
  const text = (word, x, y, width, size, color = paint) => {
    g.font = '900 ' + size + 'px Arial, sans-serif';
    g.fillStyle = color;
    g.fillText(word, x, y, width);
  };
  const barcode = (x, y, height, widths) => {
    for (const width of widths) {
      bar(x, y, width, height);
      x += width + 4;
    }
  };
  function cell(index, draw) {
    g.save();
    g.scale(4 / columns, 1);
    g.translate((index % columns) * 256, Math.floor(index / columns) * 128);
    draw();
    g.restore();
  }
  bar(0, 0, canvas.width, canvas.height, 'black');

  // Hull numbers share a cut corner, a diagonal stencil bridge and an
  // underslung production code. The top section carries the squadron ink.
  const figures = [
    'M13 0H57L70 13V75L57 88H13L0 75V13Z M21 17L18 20V68L21 71H49L52 68V20L49 17Z',
    'M8 20L34 0H51V71H67V88H10V71H32V23L8 41Z',
    'M0 25V13L13 0H57L70 13V38L18 66V71H70V88H0V56L52 28V20L49 17H21L18 20V25Z',
    'M0 0H70V30L57 41L70 52V75L57 88H0V71H49L52 68V57L46 51H19V35H46L52 29V17H0Z',
    'M33 0H54L20 48H44V31H62V48H72V65H62V88H44V65H0V48Z',
    '',
    'M67 0V17H22L18 21V34H57L70 47V75L57 88H13L0 75V13L13 0Z M18 50V68L21 71H49L52 68V53L49 50Z',
    'M0 0H70V18L36 88H15L50 17H17V30H0Z',
    'M13 0H57L70 13V33L60 43L70 53V75L57 88H13L0 75V53L10 43L0 33V13Z M21 16L18 19V31L22 35H48L52 31V19L49 16Z M22 51L18 55V68L21 71H49L52 68V55L48 51Z',
  ];
  // Pack the shield and tunic pairs into the same two rows as their
  // catalogue plates. Their order must agree for every model and pose.
  const serials = ['06', '07', '13', '24', '31', '42', '68', '81'];
  function suitNumbers(start, draw) {
    serials.forEach((id, i) => cell(start + (i >> 2), () => {
      g.translate((i & 1) * 128, (i & 2) * 32);
      g.scale(.5, .5);
      draw(id);
    }));
  }
  function plate(id) {
    g.transform(1.12, 0, -0.065, 1, 45, 13);
    shape(figures[id[0]]);
    shape('M-2 69L74 34V39L-2 74Z', 'black');
    g.save();
    g.clip(new Path2D('M-2 -1H74V34L-2 69Z'));
    shape(figures[id[0]], accent);
    g.restore();
    g.translate(80, 0);
    shape(figures[id[1]]);
    text('SF  /  ' + id + '   SERIES', -79, 100, 94, 11);
    bar(21, 94, 35, 6);
    bar(59, 94, 11, 6, accent);
  }
  for (const [tile, id] of [[0, '14'], [1, '31'], [2, '23'], [3, '40'], [6, '83']])
    cell(tile, () => plate(id));
  suitNumbers(4, plate);

  ['INTAKE', 'NO STEP', 'VENT'].forEach((word, i) =>
    cell(7 + i, () => {
      shape('M12 91L46 30L80 91Z M42 53H50L49 73H43Z M42 77H50V85H42Z', amber);
      text(word, 90, 68, 150, 48);
      bar(91, 75, 149, 4);
      text(['KEEP CLEAR', 'WALKWAY LIMIT', 'HOT SURFACE'][i], 90, 96, 118, 17);
      shape('M210 96L217 83H225L218 96Z M222 96L229 83H237L230 96Z', amber);
    }),
  );

  // The wing cutouts flank a star printed in the second fleet color.
  cell(10, () => {
    for (const sign of [1, -1]) {
      g.save();
      g.translate(128, 0);
      g.scale(sign, 1);
      shape('M-108 17L-25 34L-11 56L-80 40Z M-73 50L-12 64L-24 82L-52 71Z M-46 81L-20 89L-5 111Z');
      g.restore();
    }
    shape('M128 13L136 46L153 60L136 73L128 99L120 73L103 60L120 46Z', accent);
  });
  cell(11, () => {
    shape('M12 34H185L234 93H201L166 52H12Z M12 62H162L188 93H159L145 77H12Z');
    shape('M12 86H125L134 95H12Z', accent);
  });
  cell(12, () => {
    text('CAUTION', 17, 60, 218, 54, amber);
    bar(18, 67, 217, 5, amber);
    text('MOVING PARTS', 18, 94, 172, 23);
    bar(198, 78, 37, 16);
  });
  cell(13, () => {
    text('LIFT', 21, 75, 132, 60);
    bar(24, 86, 124, 5);
    shape('M166 64L202 28L238 64H214V95H190V64Z', amber);
  });
  cell(14, () => {
    text('SRV  /  04', 16, 64, 215, 48);
    barcode(17, 75, 19, [8, 3, 4, 9, 4, 8, 2, 11, 6, 3, 6, 3, 7, 3, 7, 2, 4, 8, 2, 7, 6, 4]);
  });
  cell(15, () => {
    // Keep a border for mip filtering on the yard lettering.
    g.transform(0.96, 0, 0, 1, 2, 0);
    shape(
      'M13 79L27 39H42L56 79H45L42 70H27L24 79Z M29 62H40L35 47Z M60 39H70V67L73 70H85L88 67V39H98V71L90 79H68L60 71Z M106 39H136L143 46V59L136 65L145 79H133L124 65H116V79H106Z M116 48V57H131L133 55V50L131 48Z M151 39H161V79H151Z M177 39H206V48H181L179 50V68L181 70H197V63H187V55H206V79H177L169 71V47Z M209 79L223 39H238L252 79H241L238 70H223L220 79Z M225 62H236L231 47Z',
    );
    bar(15, 87, 163, 4);
    bar(184, 87, 60, 4, accent);
  });

  // Helmet registration. The open ends taper away from the visor gasket.
  cell(16, () => {
    shape('M67 26H189L163 54H143L151 45H106L113 54H93Z M77 62H97L126 96H106Z M159 62H179L150 96H130Z');
    shape('M104 62H152L128 89Z', accent);
    for (const x of [22, 184]) {
      bar(x, 51, 50, 5);
      bar(x + 13, 64, 24, 4);
    }
  });
  cell(17, () => {
    shape('M17 33H70L93 64L70 95H17L38 64Z M39 44L53 64L39 84H60L74 64L60 44Z', accent);
    text('LOCK', 101, 69, 133, 51);
    bar(102, 78, 131, 4);
    text('SEAL  /  12', 101, 101, 110, 19);
  });
  // Suit IDs reuse the cut-corner fleet numerals with a
  // narrower aspect to stay within the raised lips of the chest panel.
  suitNumbers(18, (id) => {
    shape('M17 29H86L73 42H17Z M17 48H66L53 61H17Z M17 67H46L33 80H17Z', accent);
    g.save();
    g.transform(0.94, 0, 0, 0.66, 91, 26);
    shape(figures[id[0]]);
    g.translate(80, 0);
    shape(figures[id[1]]);
    g.restore();
    text('SF  /  ' + id, 17, 103, 60, 18);
    barcode(91, 91, 13, [6, 3, 7, 6, 9, 3, 4, 8, 4, 4, 9, 6, 6, 3, 5, 3]);
  });
  cell(20, () => {
    shape('M17 89H238V96H17Z M22 76V58H45V43L69 67L45 87V76Z');
    text('ACCESS', 82, 76, 154, 43);
    text('PANEL   08', 82, 37, 115, 21);
    bar(202, 20, 34, 17, accent);
  });
  cell(21, () => {
    shape('M12 63L79 20V38H241V90H79V108Z M82 48V80H230V48Z', amber);
    text('RESCUE', 87, 75, 136, 31);
  });
  cell(22, () => {
    g.transform(1.05, 0, -0.11, 1, 55, 19);
    shape(figures[2]);
    g.translate(82, 0);
    shape(figures[7]);
    bar(-78, 42, 150, 5, 'black');
  });
  cell(23, () => {
    shape('M20 48L48 21L76 48H60V83H36V48Z', accent);
    text('FILTER', 90, 64, 146, 51);
    bar(18, 91, 218, 6);
    text('AIR  /  03', 90, 85, 101, 18);
  });

  const map = new globalThis.THREE.CanvasTexture(canvas);
  map.flipY = false;
  map.anisotropy = 4;
  return map;
}

const side = [1, 0, 0],
  top = [0, 1, 0],
  front = [0, 0, 1];
// Each entry is a tile, panel center and outward normal in bind space,
// width in hull spans, ink strength (negative for carbon), optional
// pairing and rotation in radians about the panel normal.
// Only physically paired panels reflect, never the printing on them.
const panels = {
  0: {
    Ivory: [
      [23, [0.0775, 0.5266, -0.0371], [0.115, 0.992, -0.059], 0.065, -0.92],
      [0, [0.0775, 0.5044, 0.2311], [0.199, 0.87, 0.452], 0.076, -0.94, false, -0.289],
      [10, [-0.0843, 0.5226, 0.1617], [-0.165, 0.975, 0.152], 0.079, -0.88],
      [12, [0.3978, 0.3697, -0.0128], [0.265, 0.852, 0.451], 0.042, -0.94, true],
    ],
  },
  1: {
    Ivory: [
      [9, [0.1545, 0.9166, -0.0566], [0.21, 0.916, 0.343], 0.03, -0.92, true, -0.1],
      [20, [0, 0.818, 0.295], [0, 0.881, 0.473], 0.061, -0.94],
      [1, [0, 0.8769, 0.1704], [0, 0.936, 0.354], 0.119, -0.98],
      [10, [0, 0.902, 0.05], [0, 0.991, 0.14], 0.096, -0.93],
    ],
  },
  2: {
    Ivory: [[21, [0.1918, 0.1623, -0.0097], [0.567, 0.821, 0.071], 0.029, -0.96]],
    Team: [
      [22, [0, 0.1673, -0.1744], [0, 0.991, -0.1338], 0.067, 0.94],
      [10, [0.2334, 0.1586, -0.2601], [0.885, -0.459, 0.079], 0.025, 0.95, true],
    ],
    Graphite: [[7, [0.1476, 0.1648, 0.0235], [0.341, 0.94, 0], 0.026, 0.81, true]],
  },
  3: {
    Team: [
      [2, [0, 0.3076, 0.034], [0, 0.991, 0.136], 0.079, 0.94],
      [8, [0.168, 0.164, 0.064], [0, 0.989, 0.146], 0.058, 0.84, true],
    ],
    Armor: [
      [14, [0.2409, 0.0837, 0.152], [0.996, 0.084, 0], 0.055, -0.9, true],
      [13, [0.2409, 0.0837, -0.251], [0.996, 0.084, 0], 0.049, -0.9, true],
    ],
  },
  4: {
    Enamel: [
      [3, [0.03, 0.2133, 0.224], [0, 0.975, 0.223], 0.07, -1],
      [10, [0, 0.2348, 0.1332], [0, 0.999, 0.037], 0.094, -0.96],
      [11, [0.3101, 0.1474, 0.309], [0, -0.458, 0.889], 0.035, -0.91, true],
    ],
  },
  5: {
    Enamel: [
      [16, [-0.0664, 0.9792, 0.0247], [-0.13, 0.711, 0.692], 0.022, -0.9],
      [18, [-0.0857, 0.7949, 0.0562], [-0.022, -0.073, 0.997], 0.046, -0.97],
      [17, [-0.2595, 0.6542, -0.0188], [-0.502, 0.624, 0.598], 0.025, -0.9],
      [4, [0.2182, 0.572, 0.1649], [0.619, 0.046, 0.784], 0.079, -0.97],
      [10, [-0.127, 0.45, 0.0116], [-0.32, 0.282, 0.905], 0.035, -0.94],
      [12, [0.0225, 0.4399, 0.0363], [0.368, 0.368, 0.854], 0.029, -0.91],
    ],
  },
  6: {
    Enamel: [[10, [-0.1281, 0.5708, -0.188], front, 0.037, -0.93]],
    Team: [
      [8, [0.182, 0.3738, 0.0809], top, 0.07, 0.77],
      [8, [-0.182, 0.2928, 0.0809], top, 0.07, 0.77],
      [14, [-0.1618, 0.2928, 0.2292], top, 0.072, 0.84],
    ],
  },
  7: {
    Armor: [[19, [-0.0019, 0.783, 0.0659], [0.095, 0.079, 0.992], 0.037, 0.97]],
    Enamel: [
      [16, [0.0274, 0.9635, 0.0595], [-0.001, 0.795, 0.607], 0.037, -0.98],
      [17, [-0.2002, 0.6036, 0.0356], [-0.395, 0.373, 0.84], 0.018, -0.98],
      [5, [0.0393, 0.4485, -0.0482], [-0.23, 0.125, 0.965], 0.032, -0.96],
      [10, [-0.0386, 0.4932, 0.0013], [0.32, 0.57, 0.756], 0.031, -0.92],
      [12, [0.1387, 0.8305, -0.0019], [0.138, 0.917, 0.375], 0.019, -0.89],
    ],
  },
  8: {
    Armor: [
      [14, [0.3474, 0.082, 0.3539], side, 0.064, -0.91, true],
      [13, [0.3474, 0.082, -0.3539], side, 0.057, -0.9, true],
    ],
    Team: [[10, [0.1685, 0.3243, -0.1403], top, 0.086, 0.95, true]],
  },
  9: {
    Armor: [
      [6, [0, 0.1306, 0.064], [0.015, 0.997, 0.082], 0.044, 0.98],
      [15, [-0.003, 0.1408, -0.059], [0.012, 0.996, 0.083], 0.052, 0.98],
    ],
    Team: [
      [10, [-0.008, 0.1219, 0.174], [0.015, 0.997, 0.079], 0.044, 0.94],
      [15, [0.243, 0.0854, -0.2359], [0.982, 0, 0.188], 0.027, 0.94],
    ],
  },
  10: {
    Armor: [[8, [0.0978, 0.8701, 0.1176], [0, 0.999, -0.052], 0.044, 0.88, true]],
    Team: [[14, [0.1366, 0.841, -0.179], [0.929, 0, 0.37], 0.069, 0.88, true]],
  },
};

// The other fleet has different service decks, doors and tower profiles.
// Keep the same atlas and program, with projectors fitted to its own meshes.
const redStructures = {
  6: {
    Team: [
      [8, [0.209, 0.2576, 0.064], top, 0.045, 0.77],
      [14, [0, 0.1902, 0.3981], [0, 0.613, 0.79], 0.054, 0.84],
    ],
  },
  10: {
    Armor: [[8, [0, 0.8282, 0.057], [0, 0.992, 0.124], 0.062, 0.9]],
    Team: [[14, [0.1336, 0.7831, -0.179], [0.975, 0, 0.222], 0.043, 0.88, true]],
  },
};

function projector([tile, center, normal, width, strength, pair, angle = 0]) {
  const { Vector3 } = globalThis.THREE;
  const n = new Vector3(...normal).normalize();
  const right =
    Math.abs(n.y) > 0.9
      ? new Vector3(1, 0, 0).projectOnPlane(n).normalize()
      : new Vector3(n.z, 0, -n.x).normalize();
  if (angle) right.applyAxisAngle(n, angle);
  const down = new Vector3().crossVectors(right, n);
  return [
    ...center,
    strength,
    ...right.multiplyScalar(1 / width).toArray(),
    ((tile % columns) + 0.5) / columns,
    ...down.multiplyScalar(2 / width).toArray(),
    (Math.floor(tile / columns) + 0.5) / 4,
    ...n.toArray(),
    // Positive means paired wings, negative selects the two suit series.
    pair ? 1 : tile === 4 || tile === 18 ? -1 : tile === 5 || tile === 19 ? -2 : 0,
  ];
}

export function markings(kind, materialName, blue) {
  const model = blue ? panels[kind] : redStructures[kind] ?? panels[kind];
  return model?.[materialName];
}

export function markSurface(sh, stamps) {
  const frames = new Float32Array(maxStamps * 16);
  stamps.forEach((stamp, i) => frames.set(projector(stamp), i * 16));
  sh.uniforms.stencilAtlas = { value: (atlas ??= makeAtlas()) };
  sh.uniforms.stencilCount = { value: stamps.length };
  sh.uniforms.stencilFrames = { value: frames };
  sh.fragmentShader =
    `
    uniform sampler2D stencilAtlas;
    uniform int stencilCount;
    uniform mat4 stencilFrames[${maxStamps}];
  ` +
    sh.fragmentShader.replace(
      '#include <color_fragment>',
      `
    // Mip gradients must be continuous across the projector cutout.
    // Compute the hull derivatives before the per-fragment early-outs.
    vec3 paintDX=dFdx(p), paintDY=dFdy(p);
    if(proximity>.35) {
      for(int i=0; i<${maxStamps}; i++) {
        if(i>=stencilCount) break;
        mat4 frame=stencilFrames[i];
        float mirror=frame[3].w>0. && p.x<0. ? -1. : 1.;
        vec3 flipSide=vec3(mirror,1.,1.);
        vec3 toPanel=p*flipSide-frame[0].xyz;
        vec3 panelNormal=frame[3].xyz;
        if(abs(dot(toPanel,panelNormal))>.006 || dot(face*flipSide,panelNormal)<.84) continue;
        vec2 stencilUV=vec2(dot(toPanel,frame[1].xyz)*mirror,dot(toPanel,frame[2].xyz));
        if(max(abs(stencilUV.x),abs(stencilUV.y))>.5) continue;
        vec2 cellSize=vec2(1./${columns}.,.25);
        vec2 origin=vec2(frame[1].w,frame[2].w);
        if(frame[3].w<0.) {
          // The same replay-stable wear seed drives both panels. Place
          // the catalogue seed (.5) at the center of its serial interval.
          float serial=mod(floor((roll-.5)*8.+.5)-frame[3].w-1.,8.);
          origin+=cellSize*(vec2(mod(serial,2.),mod(floor(serial*.5),2.))*.5-.25);
          origin.x+=cellSize.x*(floor(serial*.25)+frame[3].w+1.);
          cellSize*=.5;
        }
        vec2 uvPaint=origin+stencilUV*cellSize;
        // Filter in the stamp's own axes. A long grazing footprint along
        // the panel normal should not extinguish still-resolved lettering.
        vec3 axisU=frame[1].xyz*flipSide*mirror;
        vec3 axisV=frame[2].xyz*flipSide;
        vec2 stampDX=vec2(dot(axisU,paintDX),dot(axisV,paintDX));
        vec2 stampDY=vec2(dot(axisU,paintDY),dot(axisV,paintDY));
        vec2 spread=stampDX*stampDX+stampDY*stampDY;
        float detail=1.-smoothstep(.014,.089,max(spread.x,spread.y));
        if(detail<=0.) break;
        #if defined(texture2DGradEXT) || defined(GL_EXT_shader_texture_lod)
          vec3 coat=texture2DGradEXT(stencilAtlas,uvPaint,stampDX*cellSize,stampDY*cellSize).rgb;
        #else
          vec3 coat=texture2D(stencilAtlas,uvPaint).rgb;
        #endif
        bool carbonInk=frame[0].w<0.;
        #ifdef FLEET_DECK
          // Keep the Kestrel's number and the wing crests legible where
          // a bright band runs under the original stencil.
          carbonInk=carbonInk || (skin==1. && paleBand);
        #endif
        vec3 enamel=carbonInk ? vec3(.011,.015,.019) : vec3(.78,.752,.655);
        vec3 fleetInk=team.b>team.r ? vec3(.005,.125,.392) : vec3(.52,.027,.009);
        vec3 stripe=carbonInk ? fleetInk : vec3(.97,.535,.138);
        vec3 pigment=enamel*coat.r+vec3(.93,.371,.039)*coat.g+stripe*coat.b;
        // Scraped ink breaks before the base coat wears through. Use the
        // same groove mask and filtered grain as the underlying plate.
        float opacity=abs(frame[0].w)*(1.-chip)*(1.-soot)*(1.-dust)*(1.-.43*score)*
          detail*smoothstep(.35,.82,proximity);
        inkCoverage=min(1.,(coat.r+coat.g+coat.b)*opacity);
        diffuseColor.rgb*=1.-inkCoverage;
        diffuseColor.rgb+=pigment*opacity*clamp(1.+mottling*1.48,.61,1.23);
        break;
      }
    }
    // Apply contact to the ink as well as the substrate. Coverage drives
    // roughness, metalness and the break in the polished film in plate().
    #include <color_fragment>
  `,
    );
}
