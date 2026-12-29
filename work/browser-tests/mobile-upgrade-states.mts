export const portrait = { width: 390, height: 844 }
export const landscape = { width: 844, height: 390 }
export const painted = `const paint = document.querySelector('canvas').getContext('2d')
paint.fillStyle = '#574a2a'
paint.fillRect(0, 0, 800, 600)`
export const gnoll = {
  id: 98,
  key: 'core:gnoll',
  name: 'Gnoll',
  count: 12,
  shooter: false,
  attack: 3,
  defense: 5,
  damageMin: 2,
  damageMax: 3,
  health: 6,
  speed: 4,
  cost: [0, 0, 0, 0, 0, 0, 50, 1],
}
export const previewUnits = [
  { ...gnoll, preview: { x: 0, y: 0, w: 100, h: 100 } },
]
const resourceTypes = [
  'Wood',
  'Mercury',
  'Ore',
  'Sulfur',
  'Crystal',
  'Gems',
  'Gold',
  'Mithril',
].map((name, index) => ({ id: index, name, key: name.toLowerCase() }))
export const map = {
  mode: 'map',
  day: 8,
  resources: Array(8).fill(20),
  resourceTypes,
  turn: true,
  heroName: 'Hero',
  heroId: 0,
  heroes: [{ index: 0, name: 'Hero', movement: 0 }],
  towns: [{ index: 0, name: 'Town' }],
  armies: [
    {
      id: 0,
      name: 'Hero',
      slots: [gnoll, null, null, null, null, null, null],
    },
  ],
  movement: 0,
  anyHeroCanMove: false,
}
export const town = {
  mode: 'town',
  townName: 'Town',
  buildings: [
    { id: 10, built: true, key: 'core:villageHall', name: 'Village hall' },
    { id: 0, built: true, key: 'core:mageGuild1', name: 'Mage guild' },
  ],
}
export const battle = {
  mode: 'battle',
  round: 1,
  canAct: true,
  canUseMagic: true,
  heroHasSpellbook: true,
  heroCanCast: true,
  canRetreat: true,
  canAutoCombat: true,
  activeStack: 1,
  activeUnit: gnoll,
  battleUnits: [
    { ...gnoll, stackId: 1, x: 102, y: 112, occupied: [18], enemy: false },
  ],
  battleCells: [{ hex: 19, x: 146, y: 112, reachable: true }],
}
export const spellbook = {
  readOnly: false,
  inCombat: true,
  combatSpells: true,
  scrollable: true,
  page: 0,
  pages: 2,
  mana: 20,
  manaLimit: 40,
  school: -1,
  spells: [
    {
      id: 0,
      name: 'Magic arrow',
      level: 1,
      cost: 5,
      enabled: true,
      description: 'Deals damage.',
    },
  ],
}
