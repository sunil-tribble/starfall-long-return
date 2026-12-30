// Short resonant cavities shape turbulent air, vibrating wood and metal.
// Excite each with a fresh impulse, or feed it continuously under load.
export function foley(render, scatter, random, hz) {
  const { exp, sin, cos, PI, abs, sqrt } = Math;
  const tau = PI * 2;
  const swell = (t, peak, attack, tail) => exp(-abs(t - peak) * (t < peak ? attack : tail));
  function cavity(freq, width) {
    const r = exp(-PI * width / hz);
    const f = tau * freq / hz;
    const a = 2 * r * cos(f), b = r * r;
    const weight = 2 * sin(f) * sqrt(1 - r);
    let x = 0, y = 0;
    return air => {
      const v = a * x - b * y + weight * air;
      y = x;
      x = v;
      return v;
    };
  }

  // A held breath draws through the nose. Effort opens the mouth, then
  // collapses into a short burst of air. No voiced syllables.
  function breath(name, length, opening, peak, fall, strain) {
    const throat = cavity(392 * opening, 123);
    const mouth = cavity(1134 / opening, 246);
    const lips = cavity(2713, 413);
    let pulse = 0;
    render(name, length, (t, sub, body, mid, air) => {
      const n = sub + body + mid + air;
      const pressure = (.83 + .21 * sin(32 * t) + .22 * sub) * Math.min(1, t * 38);
      pulse += (137 - 52 * t / length + 22 * sub + 8 * sin(51 * t)) * tau / hz;
      const catchAir = strain * exp(-t * 9) * (Math.max(0, sin(pulse)) ** 3 - .21);
      const open = .41 + sin(PI * t / length);
      const jet = .37 * throat(n + catchAir * 2.2) + .33 * mouth(n) * open
        + .19 * lips(n) + .34 * mid + .25 * air;
      return (jet + .46 * catchAir) * pressure * swell(t, peak, 2 / peak, fall);
    });
  }
  breath('inhale', .74, .82, .38, 10, 0);
  breath('effort', .336, 1.44, .057, 12, 1.36);
  breath('exhale', 1.039, 1.17, .15, 3.91, .59);

  // Leather sole, heel and the short slide through sand after planting.
  const sole = cavity(116, 57), buckle = cavity(1187, 52);
  render('plant', .364, (t, sub, body, mid, air) => {
    const heel = exp(-t * 36), soleFlat = swell(t, .058, 104, 26);
    return (.77 * sole(body + sub) + 2.7 * body + 1.8 * mid) * (heel + .52 * soleFlat)
      + (1.53 * mid + air + .31 * buckle(mid)) * soleFlat * (.65 + .46 * sin(132 * t + 6 * sub));
  });
  render('silk', .447, (t, sub, body, mid, air) => {
    const folds = (.77 + .22 * sin(89 * t + 3.4 * sin(26 * t)) + sub);
    return (1.22 * body + 1.03 * mid + .69 * air) * folds *
      (swell(t, .092, 37, 16) + .43 * swell(t, .243, 56, 29));
  });
  const hide = cavity(574, 165), seam = cavity(1931, 212);
  render('grip', .268, (t, sub, body, mid, air) => {
    const bind = Math.max(0, .29 + sin(183 * t + 11 * cos(53 * t) + 1.8 * sub));
    return (hide(body + mid) * .71 + seam(air + mid) * .46 + body + mid) * bind
      * (swell(t, .041, 58, 23) + .69 * swell(t, .139, 42, 34));
  });
  // A short impulse travels back and forth along the released string.
  // Store fractional delay so the pitch drops continuously as the limbs
  // settle, and absorb a little treble on each pass through the nocks.
  function longbow(key, pitch, damping, wood) {
    const period = hz / pitch;
    const line = new Float32Array(Math.ceil(period) + 2);
    const belly = cavity(wood, 41), tip = cavity(wood * 4.63, 72);
    let i = 0, prior = 0;
    render(key, .449, (t, sub, body, mid, air) => {
      const delay = period * (1 - .23 * exp(-74 * t) + .007 * sin(92 * t));
      const read = (i - delay + line.length) % line.length;
      const n = Math.floor(read);
      const back = line[n] + (line[(n + 1) % line.length] - line[n]) * (read - n);
      const snap = (2.4 * air + 1.96 * mid + 2.3 * body) * exp(-219 * t);
      const twang = line[i] = snap + damping * (.62 * back + .38 * prior);
      prior = back;
      i = (i + 1) % line.length;
      const limb = belly(snap + body * exp(-48 * t)) + .53 * tip(twang);
      const rest = swell(t, .027, 208, 85) * (2.24 * body + 1.3 * mid + .63 * air);
      const recoil = swell(t, .072, 41, 17) * (2.46 * sub + .65 * body + .17 * mid);
      return .74 * twang + .72 * limb + rest + recoil + 2.79 * sub * exp(-18 * t);
    });
  }
  longbow('gandiva', 168, .901, 313);
  longbow('vijaya', 119, .86, 193);
  // A split arrow has a very fast leading crack. Broken fibers catch
  // independently behind it and the two pieces hit the ground apart.
  const cane = cavity(743, 62);
  render('split', .312, (t, sub, body, mid, air) => {
    const crack = exp(-t * 106) + .73 * swell(t, .023, 440, 137);
    return (4 * body + 3 * mid + 4.3 * air + 2 * cane(mid)) * crack
      + (mid * 2 + air) * swell(t, .07, 88, 23) * Math.max(0, sin(423 * t + 5 * body));
  });
  const shell = cavity(339, 24), link = cavity(1662, 28);
  render('cuirass', .63, (t, sub, body, mid, air) => {
    const blow = (mid + body + sub) * exp(-62 * t);
    return .87 * shell(blow) + .53 * link(blow) + (mid + air * 2.37) * exp(-99 * t)
      + (5.1 * sub + 1.52 * body) * swell(t, .066, 41, 11);
  });
  render('heartbeat', .432, (t, sub, body) => {
    const chamber = tau * (53 * t + .94 * (1 - exp(-64 * t)) + .056 * sub);
    const wall = sin(chamber) + .54 * sin(2.28 * chamber) + 1.17 * body;
    return wall * (swell(t, .041, 94, 22) + .58 * swell(t, .196, 104, 31));
  });

  // Gandiva carries a cold, branching discharge. Karna's arrow roars
  // through a much lower band, with embers tearing off its leading edge.
  let arc = 0;
  const corona = cavity(3489, 107);
  render('arc', .864, (t, sub, body, mid, air) => {
    if (random() > .993 || !t) arc = .48 + .5 * random();
    arc *= .984;
    return ((mid + air) * 3.7 * arc + .88 * corona((mid + air) * arc)
      + 1.7 * body + .42 * mid) * (.83 + .35 * sin(53 * t + 7 * sub));
  });
  const heat = cavity(193, 119);
  render('furnace', 1.201, (t, sub, body, mid, air) => {
    const edge = Math.max(0, sin(105 * t + 6 * cos(27 * t)) + .17 * mid) ** 7;
    return (.58 * heat(sub + body) + 3.74 * sub + 1.24 * body + .32 * mid)
      * (.78 + .34 * sin(31 * t + 11 * sub)) + edge * (mid + .69 * air);
  });
  // Air over the cutting edge and short individual discharges along the
  // shaft. The ordinary arrows carry the same elements as a charged one,
  // with space between the sparks for the noise of the fletching.
  const ice = cavity(2926, 54), wire = cavity(1091, 75);
  let spark = 0, next = 0;
  render('frost', .91, (t, sub, body, mid, air) => {
    if (t >= next) {
      next = t + .079 + .054 * random();
      spark = .76 + .41 * random();
    }
    spark *= .991;
    const grain = (mid + air) * spark;
    return .86 * ice(grain) + .82 * wire(grain) + .87 * grain
      + (1.57 * body + .46 * mid + .19 * air) * (.93 + .25 * sin(49 * t + 4 * sub));
  });
  const smoke = cavity(352, 131);
  render('cinder', .94, (t, sub, body, mid, air) => {
    const eddy = .58 + .43 * sin(51 * t + 3 * cos(t * 21) + 3 * sub);
    return (3.2 * sub + 1.35 * body + .32 * mid + .39 * smoke(body + mid)) * eddy
      + (2.2 * mid + 1.42 * air) * Math.max(0, sin(352 * t + 11 * sub)) ** 14;
  });
  // Shield recoil spreads from the center, then folds back over the
  // edge. Lighter debris returns from opposite directions in the mix.
  const disc = cavity(523, 16), outer = cavity(2319, 19);
  render('rebound', .747, (t, sub, body, mid, air) => {
    const impulse = (body + mid + air) * exp(-88 * t);
    const radius = tau * (91 * t + 8.2 * (1 - exp(-34 * t)));
    return 1.53 * disc(impulse) + 1.17 * outer(impulse)
      + (.41 * sin(radius + .29 * body) + 4.7 * sub + body) * exp(-9.4 * t)
      + (1.7 * body + .52 * mid + .38 * air) * swell(t, .203, 12, 8);
  });
  // A near pressure front has a short positive lobe followed by a
  // lower, longer negative one. Keep harmonics audible on small speakers.
  render('concussion', 1.08, (t, sub, body, mid, air) => {
    const displacement = 1.67 * (1 - 213 * t) * exp(-181 * t);
    const phase = tau * (45 * t + 2.13 * (1 - exp(-51 * t)));
    const chest = .78 * sin(phase) + .41 * sin(2.09 * phase) + .213 * sin(4.73 * phase);
    return displacement + chest * exp(-8.75 * t) + (3.1 * mid + air * 2.71) * exp(-97 * t)
      + (6.8 * sub + body) * swell(t, .093, 27, 8.79);
  });
  const stone = cavity(241, 31), knuckle = cavity(967, 33);
  render('knuckle', .286, (t, sub, body, mid, air) => {
    const contact = (1.86 * body + mid + 1.23 * air) * exp(-143 * t);
    return 1.67 * stone(contact) + 1.34 * knuckle(contact) + 2.18 * contact
      + (body + 1.89 * mid) * swell(t, .024, 359, 87);
  });
  render('thunder', 2.83, (t, sub, body, mid, air) => {
    const front = exp(-t * 19);
    const cloud = swell(t, .143, 14, 3.87) + .67 * swell(t, .471, 18, 4.8)
      + .32 * swell(t, .928, 11, 2.74);
    const pressure = 2 * PI * (33 * t + 3.71 * (1 - exp(-23 * t)));
    return (air * 2.6 + mid * 2.4 + body * 3.61) * front
      + (7.9 * sub + body + .15 * mid + .43 * sin(pressure * 2)) * cloud
      + .81 * sin(pressure + .76 * sub) * exp(-t * 3.82);
  });
  render('halo', 1.63, (t, sub, body, mid, air) => {
    const bend = tau * (431 * t + 7.1 * (1 - exp(-9 * t)) + .019 * body);
    const ring = .51 * sin(bend) + .33 * sin(2.71 * bend) + .17 * sin(4.83 * bend);
    return (ring * (.58 + .27 * sin(21.43 * t)) + .92 * body + .38 * mid + .27 * air)
      * swell(t, .107, 28, 2.98);
  });
  scatter('splinters', .934, 23, [['split', 1.29, .27], ['grit', 1.56, .36], ['nock', .76, .24]]);
  scatter('embers', 1.54, 59, [['split', 1.57, .14], ['grit', 1.73, .21], ['glass', 1.14, .12]]);
  scatter('frostChips', .83, 15, [['glass', .67, .47], ['nock', 1.64, .32], ['split', 1.48, .18]]);
  scatter('arrowheads', .742, 26, [['split', 1.16, .37], ['pierce', 1.4, .27], ['cuirass', 1.65, .21]]);

  // A short catch in the throat on impact and a separate hiss through
  // the teeth at release. Keep a full exhale for the end of the duel.
  breath('gasp', .413, 1.23, .081, 11, .36);
  breath('hiss', .282, .76, .047, 14, .04);
  breath('pant', .548, .92, .261, 13, .19);
  render('scuff', .379, (t, sub, body, mid, air) => {
    const skid = swell(t, .079, 39, 17);
    const grain = .67 + .49 * sin(137 * t + 3.47 * sin(t * 41) + 5.4 * sub);
    return (4.9 * sub + 1.51 * body) * exp(-22 * t)
      + (body * 1.49 + mid + .47 * air) * grain * skid;
  });

  // Air displaced at the limb, then the pressure behind the shaft.
  // The two quick pulses of a passing arrow come from point and vanes.
  const edge = cavity(1645, 358);
  render('compression', .293, (t, sub, body, mid, air) => {
    const wave = tau * (67 * t + 2.8 * (1 - exp(-97 * t)));
    return (.52 * sin(wave) + .24 * sin(2.72 * wave) + 3.7 * sub) * exp(-18 * t)
      + (1.8 * body + .63 * mid + .24 * air) * swell(t, .036, 78, 19);
  });
  render('graze', .321, (t, sub, body, mid, air) => {
    const pass = swell(t, .011, 103, 71) + .78 * swell(t, .052, 146, 21);
    const drop = tau * (392 * t + 35 * (1 - exp(-32 * t)));
    return (edge(mid + air) + .24 * sin(drop + .79 * mid) + 2.16 * mid + .74 * air) * pass
      + (2.41 * body + 4.7 * sub) * swell(t, .033, 46, 18);
  });

  // A narrow bronze shell rings above the lower, padded thump. The
  // dents and the pressure front carry different weight on small speakers.
  const shellRim = cavity(689, 14), fastener = cavity(2226, 31);
  render('dent', .501, (t, sub, body, mid, air) => {
    const strike = (body + 2 * mid + air) * exp(-177 * t);
    const recoil = tau * (86 * t + 1.26 * (1 - exp(-58 * t)));
    return .83 * shellRim(strike) + .74 * fastener(strike)
      + (.68 * sin(recoil) + .33 * sin(2.37 * recoil) + 3.64 * sub) * exp(-15 * t)
      + (1.92 * body + .67 * mid) * swell(t, .045, 56, 19);
  });
  render('collision', 1.145, (t, sub, body, mid, air) => {
    const phase = tau * (47 * t + 2.63 * (1 - exp(-72 * t)));
    const wave = sin(phase) + .58 * sin(2.07 * phase) + .22 * sin(4.82 * phase);
    const fronts = exp(-127 * t) + .49 * swell(t, .052, 185, 92);
    const roll = swell(t, .073, 32, 8.3) + .39 * swell(t, .246, 28, 6.9);
    return (4.1 * body + 3.34 * mid + 1.69 * air) * fronts
      + .96 * wave * exp(-6.81 * t) + (6.78 * sub + 1.18 * body + .21 * mid) * roll;
  });
  const discharge = cavity(3171, 89);
  let flash = 0, fork = 0;
  render('lightning', .597, (t, sub, body, mid, air) => {
    if (t >= fork) {
      fork += (.024 + .018 * random()) * (1 + 5 * t);
      flash = 1;
    }
    flash *= .993;
    return (discharge((mid + air) * flash) + (1.7 * mid + 2.1 * air + body) * flash
      + (4.3 * sub + 1.56 * body) * swell(t, .037, 49, 10)) * exp(-4.33 * t);
  });

  // Diffuse, wordless response from many throats. Stagger the nearer
  // ranks, then let more distant groups answer across the field.
  function shout(key, pitch, lift, length) {
    const chest = cavity(417, 106), mouth = cavity(763, 136), palate = cavity(1271, 179);
    let phase = 0;
    render(key, length, (t, sub, body, mid) => {
      const pressure = (.87 + .19 * sin(39 * t + 6 * sub)) * swell(t, .24, 14, 3.1 / length);
      phase += tau / hz * (pitch + lift * sin(t * 3.8) + 87 * sub + 5 * sin(t * 51));
      const jet = 1.7 * (Math.max(0, sin(phase)) ** 5 - .169) + body + .58 * mid;
      return (.34 * chest(jet) + .46 * mouth(jet) + .27 * palate(jet) + .249 * mid) * pressure;
    });
  }
  shout('shout', 191, 43, .98);
  shout('roar', 204, -39, 1.273);
  scatter('crowd', 2.48, 86, [['shout', .83, .14], ['roar', 1.08, .123],
    ['roar', .731, .119], ['shout', 1.17, .117], ['mail', .83, .113]]);
  scatter('gravel', .871, 32, [['grit', .82, .36], ['plant', 1.35, .39], ['nock', .7, .16]]);
}
