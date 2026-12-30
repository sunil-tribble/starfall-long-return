// Reserve champions share their actual strike geometry with the aim guide
// and effects. Damage entries are successive pulses, including healing-only
// pulses so an interrupted invocation never resolves the remaining ones.
const circle = (range, radius, innerRadius = 0) => ({ shape: 'circle', range, radius, innerRadius });
const ring = (range, radius, innerRadius) => ({ shape: 'ring', range, radius, innerRadius });
const cross = (range, radius, halfWidth) => ({ shape: 'cross', range, radius, halfWidth });
const line = (range, halfWidth) => ({ shape: 'line', range, halfWidth });
const cone = (range, halfAngle) => ({ shape: 'cone', range, halfAngle });
function move(visual, name, description, area, damage, effects = {}) {
  return { visual, name, description, ...area, damage, ...effects };
}
function pair(tint, cooldown, divine, regular) {
  return [divine, regular].map((move, repeat) => ({
    tint, cooldown: repeat ? cooldown : 0, input: move.range ? 'point' : 'self',
    radius: 0, innerRadius: 0, halfAngle: 0, halfWidth: 0,
    offsets: move.damage.map((_, i) => repeat ? .5 + i * .5 : 1.5 + i * .75),
    ...move,
  }));
}

const techniques = {
  P18: pair(0xffb03f, 13,
    move('wheel', 'Chakra Breaker', 'Cut twice for 64 damage in a ring from 14 to 38. The second cut stuns troops for 1s.',
      ring(132, 38, 14), [64, 64], { stun: 1 }),
    move('guard', 'Wheel Guard', 'Deal 42 damage and shield allies within 22 of Abhimanyu for 35 HP for 6s.',
      circle(0, 22), [42], { shield: 35 })),
  K18: pair(0xffda91, 11,
    move('staff', 'Brahma Danda', 'Strike a cross with arms 48 long for 124 damage and stun troops for 1.5s.',
      cross(144, 48, 10), [124], { stun: 1.5 }),
    move('lesson', 'Piercing Lesson', 'Shoot through a line up to 106 away for 52 damage.',
      line(106, 5), [52])),
  P19: pair(0xb676ff, 14,
    move('boulders', 'Midnight Crags', 'Crush ground forces within 36 for 32, 44 and 56 damage. The last impact stuns troops for 1s.',
      circle(144, 36), [32, 44, 56], { ground: true, stun: 1 }),
    move('chains', 'Shadow Chains', 'Bind foes within 16 for 25 damage and stun troops for 1.5s.',
      circle(95, 16), [25], { stun: 1.5 })),
  K19: pair(0xff3b38, 12,
    move('drain', 'Blood Torrent', 'Drain a fan of enemies up to 112 away for 104 damage. Restore 1 HP per 8 damage dealt.',
      cone(112, .38), [104], { drain: 8 }),
    move('hook', 'Gada Hook', 'Sweep a line of ground forces up to 76 away for 50 damage and stun troops for 0.75s.',
      line(76, 6), [50], { ground: true, stun: .75 })),
  P20: pair(0x52ffc1, 10,
    move('grace', 'Ashvin Grace', 'Heal allies within 46 for 72 HP and give them a 48 HP shield for 6s.',
      circle(132, 46), [0], { heal: 72, shield: 48 }),
    move('twins', 'Twin Blades', 'Strike a line of ground forces up to 82 away twice for 28 damage each.',
      line(82, 7), [28, 28], { ground: true })),
  K20: pair(0xfd8440, 12,
    move('stampede', 'Madra Stampede', 'Trample a line of ground forces up to 154 away for 140 damage and stun troops for 1.25s.',
      line(154, 16), [140], { ground: true, stun: 1.25 }),
    move('hooves', 'Iron Hooves', 'Deal 40 damage in a fan up to 76 away and stun ground troops for 1s. Misses aircraft.',
      cone(76, .24), [40], { ground: true, stun: 1 })),
  P21: pair(0x90caff, 12,
    move('star', 'Seventh Star', 'Strike a cross twice for 72 then 44 damage. The second strike doubles against foes at half HP or less.',
      cross(140, 54, 11), [72, 44], { finisher: 44 }),
    move('compass', 'Star Compass', 'Deal 38 damage to ground forces and 76 to aircraft within 18.',
      circle(112, 18), [38], { airBonus: 38 })),
  K21: pair(0xd789ff, 15,
    move('dice', 'Loaded Dice', 'Roll twice for 52 damage per roll between 12 and 40. Each six adds 52 damage to its target.',
      ring(144, 40, 12), [52, 52], { dice: 52 }),
    move('snare', 'False Step', 'Snare ground forces within 20 for 14 damage and stun troops for 2s.',
      circle(95, 20), [14], { ground: true, stun: 2 })),
  P22: pair(0xffed60, 11,
    move('hunt', 'Yadava Hunt', 'Deal 92 damage in a fan up to 145 away. Arrows traveling at least 72 deal 134 instead.',
      cone(145, .3), [92], { distant: 42 }),
    move('shafts', 'Scattered Shafts', 'Rake a narrow fan up to 94 away for 48 damage.',
      cone(94, .18), [48])),
  K22: pair(0xe6bec6, 10,
    move('saber', 'Bahlika Blade', 'Cut a line up to 146 away for 100 damage. Foes at half HP or less take 160 instead.',
      line(146, 15), [100], { finisher: 60 }),
    move('crescent', 'Half Moon', 'Sweep a broad fan of ground forces within 66 for 54 damage.',
      cone(66, .34), [54], { ground: true })),
  P23: pair(0xff6d21, 12,
    move('blaze', 'Fireborn', 'Ignite a circle for 144 damage within 20 and 92 out to 36. Burn the whole circle for 24 more.',
      circle(144, 36, 20), [92, 24], { coreBonus: 52 }),
    move('brand', 'Firebrand', 'Slash a burning cross with arms 24 long for 65 damage.',
      cross(104, 24, 5), [65])),
  K23: pair(0x54e4d5, 14,
    move('eternal', 'Eternal Guard', 'Pulse three times within 38. Each pulse heals allies for 25 HP and deals 34 damage to enemies.',
      circle(144, 38), [34, 34, 34], { heal: 25 }),
    move('mercy', 'Mercy', 'Restore up to 55 HP to each ally within 22.',
      circle(108, 22), [0], { heal: 55 })),
  P24: pair(0x85f0ff, 11,
    move('vow', 'Vow of Vengeance', 'Pierce a line up to 150 away for 116 damage. Champions take 232 damage.',
      line(150, 15), [116], { champion: 232 }),
    move('needle', 'Needle Shot', 'Scatter needles within 14 for 48 damage. Champions take 96 damage.',
      circle(108, 14), [48], { champion: 96 })),
  K24: pair(0xff7058, 12,
    move('twilight', 'Twilight Gate', 'Raise a cross with arms 50 long. Deal 104 damage and shield allies for 60 HP for 6s.',
      cross(142, 50, 12), [104], { shield: 60 }),
    move('seal', 'Seal the Gate', 'Block a line of ground forces up to 84 away for 30 damage and stun troops for 1.25s.',
      line(84, 7), [30], { stun: 1.25, ground: true })),
  P25: pair(0xffbb69, 14,
    move('pyre', 'Sacrificial Fire', 'Strike twice for 62 damage within 40. The first strike shields allies for 48 HP for 6s.',
      circle(148, 40), [62, 62], { shield: 48 }),
    move('javelins', 'Royal Volley', 'Rain down spears in a ring from 10 to 26 for 56 damage.',
      ring(108, 26, 10), [56])),
  K25: pair(0x968cff, 13,
    move('raid', 'Night Raid', 'Fire three volleys in a fan up to 144 away. Each deals 36 to ground forces and 48 to aircraft.',
      cone(144, .32), [36, 36, 36], { airBonus: 12 }),
    move('barbs', 'Midnight Barbs', 'Deal 26 damage within 22. Foes at half HP or less take 52 instead.',
      circle(112, 22), [26], { finisher: 26 })),
};

export function techniquesFor({ id, side, slot }) {
  const at = 45 + 3.5 * ((slot - 4) * 2 + side);
  return techniques[id].map(spec => ({ ...spec, code: id, at }));
}

// Precompute the ray once per pulse. Intersections of a cross are a
// single strike, and a wheel leaves the troops at its hub untouched.
export function footprint(p) {
  if (p.shape === 'cross') return u => {
    const x = Math.abs(u.x - p.x), z = Math.abs(u.z - p.z);
    return Math.min(x, z) <= p.width && Math.max(x, z) <= p.radius;
  };
  if (p.shape === 'line' || p.shape === 'cone') {
    const dx = p.x - p.fromX, dz = p.z - p.fromZ, length2 = dx * dx + dz * dz;
    const width = p.width * Math.sqrt(length2), slope = Math.tan(p.angle);
    return u => {
      const x = u.x - p.fromX, z = u.z - p.fromZ;
      const along = dx * x + dz * z, across = Math.abs(dx * z - dz * x);
      return along >= 0 && (p.angle ? across <= along * slope && x * x + z * z <= length2 :
        along <= length2 && across <= width);
    };
  }
  const inner = p.shape === 'ring' ? p.innerRadius ** 2 : 0;
  return u => {
    const distance = (u.x - p.x) ** 2 + (u.z - p.z) ** 2;
    return distance >= inner && distance <= p.radius ** 2;
  };
}

export function strikeDamage(p, spec, u, air) {
  const base = spec.damage[p.count - 1];
  if (spec.finisher && p.count === p.pulses.length && u.hp * 2 <= u.max) return base + spec.finisher;
  if (spec.airBonus && air) return base + spec.airBonus;
  if (spec.distant && (u.x - p.fromX) ** 2 + (u.z - p.fromZ) ** 2 >= 72 ** 2) return base + spec.distant;
  if (spec.coreBonus && p.count === 1 && (u.x - p.x) ** 2 + (u.z - p.z) ** 2 <= p.innerRadius ** 2)
    return base + spec.coreBonus;
  if (spec.dice) {
    // Stable per-soldier rolls give identical outcomes on speculative replay.
    const roll = Math.imul(u.id ^ (p.start + p.count * 47), 0x9e3779b1) >>> 16;
    if (roll % 6 === 5) return base + spec.dice;
  }
  return base;
}
