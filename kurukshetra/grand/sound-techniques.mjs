// Use the same named techniques as the battlefield effects. A shared
// source sound identifies a champion, then the impact identifies Y or R.
export const summons = {
  P18: ['wheel', .35, 1.39, 'flight', .57, .18],
  K18: ['plate', .32, .84, 'drive', 1.19, .29],
  P19: ['fracture', .34, .76, 'vortex', .43, .38],
  K19: ['chains', .35, .86, 'vortex', .86, .34],
  P20: ['shards', .29, 1.32, 'ember', .92, .17],
  K20: ['herd', .31, .71, 'ranks', 1.13, .31],
  P21: ['glass', .21, .66, 'flight', .86, .14],
  K21: ['dice', .48, .77, 'vortex', 1.17, .15],
  P22: ['tension', .41, .91, 'flight', .74, .19],
  K22: ['cut', .39, .71, 'drive', .91, .26],
  P23: ['flame', .38, .96, 'ember', 1.37, .31],
  K23: ['flare', .28, .89, 'ember', .78, .19],
  P24: ['bow', .36, 1.21, 'flight', 1.23, .15],
  K24: ['chains', .34, .61, 'drive', .66, .37],
  P25: ['conch', .21, 1.12, 'ember', .51, .23],
  K25: ['volley', .29, .82, 'vortex', 1.04, .27],
};

export function technique(visual, count, fire, across) {
  const side = count % 2 ? 1 : -1;
  const sweep = (key, strength, pitch, from = across, to = -from, delay) =>
    fire(key, strength, from, pitch, delay)?.bend(to, pitch * .72, .32);
  switch (visual) {
    case 'wheel':
      sweep('wheel', .49, 1.26, -.88 * side);
      sweep('cut', .42, .73, .82 * side, -.79 * side, .095);
      fire('plate', .34, .21 * side, .87, .083);
      break;
    case 'guard':
      fire('plate', .38, 0, .72);
      sweep('cut', .43, 1.28);
      fire('shards', .21, -.22, .97, .055);
      break;
    case 'staff':
      fire('maul', .41, 0, .73);
      fire('shock', .53, 0, 1.07, .029);
      for (const sign of [-1, 1]) sweep('lance', .37, .85, 0, sign, .056);
      break;
    case 'lesson':
      fire('bow', .43, across, .79);
      sweep('shaftPass', .39, 1.23);
      fire('pierce', .44, 0, 1.14, .126);
      break;
    case 'boulders':
      fire('shock', .32 + count * .061, 0, 1.06 - count * .09);
      fire('fracture', .42, .29 * side, 1.02 - count * .11, .027);
      fire('rubble', .51, -.18 * side, .72 + count * .11, .066);
      break;
    case 'chains':
      sweep('chains', .48, .83);
      fire('strike', .32, 0, .76, .16, 'steel');
      fire('mail', .38, .23, 1.09, .204);
      break;
    case 'drain':
      fire('maul', .43, 0, .69);
      // Return the stolen energy from the target to the caster.
      fire('suction', .48, 0, 1.07)?.bend(across, 1.53, .81);
      fire('pierce', .37, across, .71, .729);
      break;
    case 'hook':
      sweep('rush', .37, .82);
      fire('maul', .51, 0, .79, .057);
      sweep('chains', .32, 1.33, 0, across, .103);
      break;
    case 'grace':
      for (const sign of [-1, 1]) sweep('shards', .34, 1.01 + .15 * sign, 0, sign);
      fire('flare', .38, 0, .73, .161, 'veil');
      break;
    case 'twins':
      sweep('cut', .53, 1.24, .64 * side);
      fire('plate', .34, -.22 * side, .94 + side * .13, .086);
      break;
    case 'stampede':
      sweep('herd', .47, 1.11);
      fire('concussion', .412, 0, 1.36);
      // Place the front pair before the hooves of the rest of the file.
      for (const [i, delay] of [0, .067, .181, .229, .32, .393, .495, .552].entries())
        fire('hoof', .39 - i * .019, across * (1 - i * .29), .94 + .146 * Math.sin(i * 2.1), delay);
      fire('rubble', .37, 0, .78, .18);
      break;
    case 'hooves':
      for (const [i, delay] of [0, .074, .185, .231].entries())
        fire('hoof', .52, i * .27 - .41, .91 + .091 * i, delay);
      fire('grit', .29, 0, .63, .199);
      break;
    case 'star':
      sweep('flare', .34, 1.38, -.68 * side);
      fire('shock', .32, 0, 1.31);
      fire('shards', .39, .22 * side, .97 + side * .13, .058);
      break;
    case 'compass':
      sweep('wheel', .31, 1.71);
      fire('glass', .26, -.18, .94);
      fire('plate', .32, .22, 1.27, .132);
      break;
    case 'dice':
      fire('knuckle', .632, -.41 * side, .706);
      fire('concussion', .371, -.18 * side, 1.27, .012);
      sweep('dice', .48, .93, -.35 * side, .57 * side, .051);
      break;
    case 'snare':
      fire('chains', .34, 0, 1.23);
      fire('bone', .59, -.27, .72, .034);
      fire('stone', .33, .24, .73, .116);
      break;
    case 'hunt': case 'shafts': {
      const wide = visual === 'hunt';
      fire('bow', .41, across, 1.14);
      for (const sign of [-1, 1])
        sweep('shaftPass', .37, 1.28 + sign * .09, across, sign * (wide ? .9 : .43));
      fire('volley', wide ? .55 : .37, 0, wide ? .92 : 1.48, .089);
      if (wide) fire('pierce', .41, -.17, .83, .172);
      break;
    }
    case 'saber':
      fire('plate', .56, 0, .74);
      fire('maul', .424, -.09, .81, .017);
      sweep('ricochet', .217, .72, 0, -across, .113);
      fire('rubble', .37, .14, .92, .149);
      break;
    case 'crescent':
      sweep('cut', .53, 1.14);
      fire('strike', .37, 0, .82, .082, 'steel');
      break;
    case 'blaze':
      if (count === 1) fire('blast', .44, 0, .83, 0, 'ordnance');
      fire('flame', .49, .26 * side, count === 1 ? .82 : 1.33, .028);
      fire('fracture', .34, -.21 * side, 1.11, .123);
      break;
    case 'brand':
      sweep('cut', .41, .85);
      fire('flame', .52, .19, 1.26, .059);
      break;
    case 'eternal': case 'mercy':
      fire('flare', .344, .21 * side, .93 + .09 * side, 0, 'veil');
      fire('shards', .327, -.27 * side, .79, .103);
      if (visual === 'eternal') fire('plate', .292, 0, .91, .048);
      break;
    case 'vow':
      sweep('lance', .39, 1.13);
      sweep('shaftPass', .37, .82);
      fire('pierce', .57, 0, .68, .163);
      fire('shock', .39, .14, 1.32, .193);
      break;
    case 'needle':
      fire('volley', .46, .138, 1.66);
      fire('mail', .39, -.24, 1.42, .081);
      fire('glass', .17, 0, 1.11, .143);
      break;
    case 'twilight': case 'seal':
      for (const sign of [-1, 1]) sweep('chains', .32, .92 + .17 * sign, sign * .73, 0);
      fire('plate', .42, 0, .67, .187);
      if (visual === 'twilight') {
        fire('shock', .43, 0, .71, .192);
        fire('shards', .26, -.26, .65, .237);
      }
      break;
    case 'pyre':
      if (count === 1) fire('plate', .34, 0, .73);
      fire('flare', .31, -.17 * side, .68, .016, 'open');
      sweep('flame', .56, .91, .37 * side);
      break;
    case 'javelins':
      for (const sign of [-1, 1]) {
        sweep('cut', .32, .77, sign * .82, sign * .29);
        fire('pierce', .42, sign * .27, .74 + .15 * sign, .17 + sign * .05);
      }
      break;
    case 'raid':
      sweep('volley', .49, .89 + count * .087, .72 * side);
      fire('pierce', .32, -.27 * side, .79, .075);
      fire('grit', .31, .32 * side, .93, .157);
      break;
    case 'barbs':
      fire('shaft', .37, -.23, .89);
      fire('pierce', .43, .24, 1.31, .053);
      fire('chains', .29, -.129, 1.64, .089);
      break;
  }
}
