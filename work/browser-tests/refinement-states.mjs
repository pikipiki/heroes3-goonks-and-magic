const resources = [120, 110, 120, 110, 110, 110, 120999, 100]
const unit = {
  id: 1,
  name: 'Hobgoblin Overlord',
  count: 15,
  attack: 6,
  defense: 4,
  health: 5,
  speed: 8,
  damageMin: 1,
  damageMax: 2,
  abilities: ['{Additional Attacks} This unit can attack 1 additional time.'],
  cost: [0, 0, 0, 0, 0, 0, 40],
}
const forms = [
  { ...unit, id: 3, key: 'core:goblin', name: 'Goblin', upgradeRank: 1 },
  { ...unit, id: 2, key: 'core:hobgoblin', name: 'Hobgoblin', upgradeRank: 2 },
  { ...unit, key: 'test:overlord', upgradeRank: 3 },
]
const weekly = (growth) => [
  {
    count: 15,
    growth,
    forms: forms.map((form, rank) => ({ ...form, built: rank === 0 })),
  },
]
export const townLists = [
  { id: 2, index: 0, name: 'Castellatus', weeklyRecruits: weekly(15) },
  { id: 3, index: 1, name: 'Stone Keep', weeklyRecruits: weekly(9) },
]
const base = {
  turn: true,
  day: 1,
  resources,
  heroId: 1,
  heroName: 'Jabarkas',
  movement: 813,
  heroMana: 10,
  heroManaLimit: 10,
  heroes: [{ id: 1, index: 0, name: 'Jabarkas', movement: 813, mana: 10 }],
  weeklyRecruitsReady: true,
  towns: townLists.slice(0, 1),
}
const built = (number, key, name) => ({
  id: number,
  key: 'core:' + key,
  name,
  built: true,
})
const buildings = [
  built(1, 'mageGuild1', 'Mage Guild'),
  built(2, 'marketplace', 'Marketplace'),
  built(3, 'tavern', 'Tavern'),
  {
    id: 4,
    key: 'core:townHall',
    name: 'Town Hall',
    built: false,
    allowed: true,
    state: 7,
    cost: [0, 0, 0, 0, 0, 0, 2500],
  },
]
const ally = { ...unit, x: 102, y: 196, stackId: 1, enemy: false }
const enemy = {
  ...unit,
  x: 600,
  y: 280,
  stackId: 2,
  enemy: true,
  canMeleeAt: true,
}
const battle = {
  ...base,
  mode: 'battle',
  canAct: true,
  activeStack: 1,
  battleCells: [],
}

export const play = {
  map: {
    ...base,
    mode: 'map',
    mapOverview: { rect: { x: 635, y: 27, w: 144, h: 144 } },
  },
  town: {
    ...base,
    mode: 'town',
    townName: 'Stronghold',
    buildings,
    armies: [
      { id: 1, name: 'Garrison', slots: [unit] },
      {
        id: 2,
        name: 'Visitor',
        slots: [unit, { ...unit, id: 2, name: 'Archer' }],
      },
    ],
  },
  recruit: {
    ...base,
    mode: 'recruit',
    recruitUnit: unit,
    recruitMaximum: 15,
    recruitAmount: 1,
    previewUnits: forms,
  },
  blacksmith: {
    ...base,
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: {
      unit: { name: 'Ballista' },
      cost: 2500,
      canBuy: true,
      preview: { x: 100, y: 100, w: 200, h: 150 },
    },
  },
  guild: {
    ...base,
    mode: 'mage-guild',
    mageGuild: { town: 2, levels: 4, built: 1, spells: [] },
  },
  tactics: {
    ...battle,
    round: 0,
    tacticsMode: true,
    canEndTactics: true,
    activeUnit: unit,
    battleUnits: [ally],
  },
  commander: {
    ...battle,
    round: 1,
    activeUnit: { ...unit, commander: true },
    creatureCanCast: true,
    battleUnits: [ally, enemy],
  },
}
