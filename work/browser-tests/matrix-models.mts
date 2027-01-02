const unit = {
  id: 0,
  name: 'Pikeman',
  count: 15,
  attack: 4,
  defense: 5,
  damageMin: 1,
  damageMax: 3,
  health: 10,
  speed: 4,
  cost: [0, 0, 0, 0, 0, 0, 60, 0],
  description: 'A creature with a full description. '.repeat(12),
  abilities: ['Immune to fear.', 'Protects nearby allies.'],
}
const resources = [9999, 9999, 9999, 9999, 9999, 9999, 9999999, 9999],
  base = {
    turn: true,
    day: 8,
    resources,
    heroId: 1,
    heroName: 'Sylvia',
    heroMana: 10,
    heroManaLimit: 20,
    heroHasSpellbook: true,
    heroes: [
      {
        index: 0,
        id: 1,
        name: 'Sylvia',
        movement: 1500,
        mana: 10,
        manaLimit: 20,
      },
    ],
    towns: [{ index: 0, id: 1, name: 'Castle' }],
    armies: [
      {
        id: 1,
        name: 'Sylvia',
        needsLastStack: true,
        slots: [unit, ...Array<null>(6).fill(null)],
      },
    ],
  }
const heroWindow = {
  id: 1,
  name: 'Sylvia',
  owned: true,
  level: 1,
  className: 'Knight',
  mana: 10,
  manaLimit: 20,
  primarySkills: [2, 2, 1, 1],
  commanderIcon: 0,
  slots: Array.from({ length: 19 }, (_unused, slot) => ({ slot })),
}
const families = Array.from({ length: 7 }, (_unused, level) => ({
  level,
  count: 20,
  variants: Array.from({ length: 3 }, (_unused, rank) => ({
    ...unit,
    id: level * 3 + rank,
    level,
    rank,
    key: '',
    icon: '',
    built: rank < 2,
    name: ['Pikeman', 'Royal Pikeman', 'Ancestral Diamond Pikeman'][rank],
  })),
}))
const [firstFamily] = families

if (firstFamily === undefined) {
  throw new TypeError('Missing first family')
}

const lockedHallFamilies = [
  {
    ...firstFamily,
    variants: firstFamily.variants.map((form) => ({
      ...form,
      requiredBuildingId: 151,
    })),
  },
  ...families.slice(1),
]
const adibouHallFamilies = [
  {
    level: 7,
    count: 0,
    variants: [
      {
        ...unit,
        id: 354,
        key: 'goonk:adibou',
        icon: '',
        name: 'Adibou',
        level: 7,
        rank: 0,
        count: 0,
        built: true,
        cost: [0, 0, 0, 0, 0, 1, 3500, 0],
      },
      {
        ...unit,
        id: 355,
        key: 'goonk:adibouRoyal',
        icon: '',
        name: 'Adibou royal',
        level: 7,
        rank: 1,
        count: 0,
        built: true,
        cost: [0, 0, 0, 0, 0, 2, 4200, 0],
      },
    ],
  },
]
const spells = [
  {
    id: 15,
    name: 'Magic Arrow',
    cost: 5,
    level: 1,
    enabled: true,
    target: 'enemy',
    description: unit.description,
  },
  {
    id: 16,
    name: 'Fire Shield',
    cost: 12,
    level: 4,
    enabled: true,
    target: 'ally',
    description: unit.description,
  },
]
const commanderState = {
  mode: 'dialog',
  dialogKind: 'commander',
  dialogPresentation: {
    title: 'Commander',
    unit: { ...unit, name: 'Hierophant' },
    choices: ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic'].map(
      (label) => ({
        label,
        inspectable: true,
        description: label + ' — ' + unit.description,
      }),
    ),
    commanderTree: {
      masterRank: 4,
      maxRank: 5,
      skills: Array.from({ length: 6 }, (_unused, skillId) => ({
        id: skillId,
        rank: 1,
      })),
      abilities: [
        {
          id: 6,
          requires: [0, 1],
          name: 'Flying',
          description: unit.description,
        },
      ],
    },
  },
}
export {
  unit,
  base,
  heroWindow,
  families,
  lockedHallFamilies,
  adibouHallFamilies,
  spells,
  commanderState,
}
