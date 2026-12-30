import { catalog } from '../data.mjs';

// Grand Battle's additional champions have independent equipment, scale and
// combat profiles. Keep them out of the Sanctum training and campaign tables.
const original = [
  ['P13', 1.68, 'bow'],
  ['P14', 1.84, 'mace'],
  ['P15', 1.73, 'spear'],
  ['P16', 1.76, 'disc'],
  ['K13', 1.68, 'bow'],
  ['K14', 1.84, 'mace'],
  ['K15', 1.73, 'bow'],
  ['K16', 1.76, 'staff'],
];
const reinforcements = [
  // id, name, rig, height, weapon, title, weapon name, hp, armor, speed, damage, period, reach
  ['P18', 'Abhimanyu', 'P13', 1.66, 'bow', 'Formation breaker', 'Chakra bow', 460, 2, 4.2, 39, 0.98, 6.4],
  ['P19', 'Ghatotkacha', 'P14', 2.46, 'mace', 'Night raider', 'Mountain gada', 825, 4, 3.25, 88, 1.92, 1.98],
  ['P20', 'Nakula', 'P14', 1.74, 'sword', 'Cavalry marshal', 'Ashva blade', 510, 3, 4.55, 46, 1.04, 1.56],
  ['P21', 'Sahadeva', 'P14', 1.72, 'sword', 'Tactician', 'Moon blade', 530, 3, 4.15, 55, 1.23, 1.62],
  ['P22', 'Satyaki', 'P13', 1.78, 'bow', 'Vanguard archer', 'Vrishni bow', 485, 3, 3.8, 43, 1.11, 6.8],
  [
    'P23',
    'Dhrishtadyumna',
    'P14',
    1.86,
    'sword',
    'Panchala commander',
    'Flame blade',
    630,
    4,
    3.6,
    63,
    1.44,
    1.85,
  ],
  ['P24', 'Shikhandi', 'P13', 1.76, 'bow', 'Oath hunter', 'Panchala bow', 472, 3, 3.85, 47, 1.18, 6.65],
  ['P25', 'Drupada', 'P15', 1.77, 'spear', 'King of Panchala', 'Royal javelin', 590, 4, 3.1, 50, 1.42, 5.2],
  ['K18', 'Drona', 'K15', 1.78, 'bow', 'Master of arms', 'Teacher’s bow', 530, 3, 3.25, 46, 1.16, 7.25],
  ['K19', 'Dushasana', 'K14', 1.87, 'mace', 'Shock leader', 'Twin-ring gada', 692, 4, 3.65, 70, 1.48, 1.82],
  ['K20', 'Shalya', 'P15', 1.82, 'spear', 'King of Madra', 'Madra javelin', 615, 4, 3.25, 49, 1.32, 5.4],
  [
    'K21',
    'Shakuni',
    'K16',
    1.69,
    'staff',
    'Gandhara strategist',
    'Sceptre of chance',
    428,
    2,
    3.95,
    38,
    1.15,
    5.9,
  ],
  ['K22', 'Bhurishrava', 'K14', 1.89, 'sword', 'Duelist', 'Bahlika saber', 645, 4, 3.75, 60, 1.33, 1.85],
  ['K23', 'Kripa', 'K15', 1.74, 'bow', 'Master archer', 'Reed bow', 507, 3, 3.55, 40, 1.02, 7.0],
  [
    'K24',
    'Jayadratha',
    'K14',
    1.8,
    'sword',
    'King of Sindhu',
    'Gatekeeper blade',
    581,
    3,
    3.65,
    58,
    1.3,
    1.74,
  ],
  ['K25', 'Kritavarma', 'K13', 1.78, 'bow', 'Bhoja captain', 'Horn bow', 495, 3, 3.67, 47, 1.24, 6.85],
];

export const champions = [[], []];
export const byId = {};
function register(entry) {
  const side = Number(entry.id[0] === 'K');
  const slot = champions[side].length;
  const hero = { ...entry, side, slot };
  champions[side].push(hero);
  byId[entry.id] = hero;
}
for (const [id, high, weapon] of original) register({ ...catalog[id], high, weapon, archetype: id });
for (const [
  id,
  name,
  archetype,
  high,
  weapon,
  role,
  label,
  hp,
  armor,
  speed,
  dmg,
  cd,
  reach,
] of reinforcements) {
  const base = {
    id,
    name,
    role,
    hp,
    armor,
    speed,
    dmg,
    hits: 1,
    cd,
    reach,
    weapon: label,
    target: reach > 2 ? 'B' : 'G',
    air: false,
    tag: 'X',
    min: 0,
    bonus: 0,
    vs: '-',
  };
  register({
    id,
    name,
    archetype,
    high,
    weapon,
    role,
    base,
    kind: 'hero',
    faction: id[0] === 'P' ? 'Pandavas' : 'Kauravas',
  });
}
export const count = champions[0].length;
