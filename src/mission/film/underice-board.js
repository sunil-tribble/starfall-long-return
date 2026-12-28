// The cut order is deliberate. Each fourth field stays short enough for a
// subtitle after its half-second lead, while the fifth field selects a
// compatible existing effects bed until the final mix is printed.
export const boards = {
  m7: [
    ['u7-void', 84 / 24, '', '', 'orbit'],
    ['u7-mark', 96 / 24, 'voss', 'There. The first wreck. Read the name on the hull.', 'orbit'],
    ['u7-scar', 108 / 24, 'sen', 'Meridian. Same three scars our guns left at Bay Six.', 'orbit'],
    ['u7-count', 108 / 24, 'vale', 'All six hulls have those scars. How?', 'orbit'],
    ['u7-grave', 96 / 24, 'voss', 'How many times have I died here?', 'orbit'],
    ['u7-record', 108 / 24, 'choir', 'The gate reset this crossing six times. All crews died.', 'orbit'],
    ['u7-landing', 96 / 24, '', '', 'ferries'],
    ['u7-order', 108 / 24, 'vale', 'Then we’re the seventh. Secure both riverbanks.', 'home'],
  ],
  m8: [
    ['u8-flood', 84 / 24, 'sen', 'A signal from the wrecks led us under the ice.', 'm8a'],
    ['u8-cells', 96 / 24, 'voss', 'The Oruun locked the survivors under this river.', 'm8b'],
    ['u8-pumps', 96 / 24, 'sen', 'The pumps just started. They’re flooding it.', 'm8b'],
    ['u8-ways', 96 / 24, 'vale', 'Can you get to the prison records?', 'm8c'],
    ['u8-welds', 84 / 24, '', '', 'm8d'],
    ['u8-locks', 96 / 24, 'sen', 'If we drain the water. Both spillways are welded shut.', 'm8d'],
    ['u8-order', 108 / 24, 'vale', 'Blow both locks. Get me the prisoners’ names.', 'm8d'],
  ],
  m10: [
    ['u10-mask', 84 / 24, 'ana', 'Ivo got me out. I went back for the others.', 'm10a'],
    ['u10-share', 96 / 24, 'voss', (s) => s.history?.[8] === 'clinic' ? 'The clinic you saved took in forty prisoners.' : 'Your engineer got the cell doors open in time.', 'm10a'],
    ['u10-route', 96 / 24, 'sen', 'The refinery can make oxygen or fuel. We need both.', 'm10b'],
    ['u10-shelters', 108 / 24, 'ana', 'The shelters have nine minutes of air left.', 'm10c'],
    ['u10-fleet', 96 / 24, 'vale', 'I lost steering. Without fuel I can’t even turn to fire.', 'm10d'],
    ['u10-choice', 96 / 24, 'voss', 'Get the carriers across. Then we decide.', 'm10d'],
    ['u10-valves', 108 / 24, '', '', 'm10d'],
  ],
  m11: [
    ['u11-cable', 84 / 24, 'sen', (s) => s.history?.[10] === 'fuel' ? 'Our fuel got the last prisoners out.' : 'We made air. Ana found a live cable.', 'm11a'],
    ['u11-route', 96 / 24, 'ana', 'I kept this line running in prison. It feeds the Choir.', 'm11a'],
    ['u11-carth', 96 / 24, 'vale', 'It runs to the gate. I asked for early warnings.', 'm11b'],
    ['u11-future', 96 / 24, 'sen', 'This order is dated tomorrow.', 'm11b'],
    ['u11-voss', 108 / 24, 'voss', 'It says to shoot me for a mutiny I haven’t started.', 'm11c'],
    ['u11-name', 96 / 24, 'vale', 'That’s my name below yours. Cut the cable.', 'm11d'],
    ['u11-sever', 108 / 24, '', '', 'm11d'],
  ],
};

export const undericeShots = Object.values(boards).flat();
