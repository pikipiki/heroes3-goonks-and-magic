import { unit, spells, commanderState } from './matrix-models.mts'
import type { ScreenDefinition } from './material-screen-cases.types.mts'

export const commandsCases: ScreenDefinition[] = [
  [
    'spellbook-combat',
    {
      mode: 'spellbook',
      spellbook: {
        readOnly: false,
        scrollable: true,
        combatSpells: true,
        mana: 30,
        manaLimit: 40,
        page: 0,
        pages: 1,
        school: -1,
        inCombat: true,
        spells,
      },
    },
  ],
  [
    'spellbook-adventure',
    {
      mode: 'spellbook',
      spellbook: {
        readOnly: false,
        scrollable: false,
        combatSpells: false,
        mana: 30,
        manaLimit: 40,
        page: 0,
        pages: 2,
        school: -1,
        inCombat: false,
        spells,
      },
    },
  ],
  [
    'spellbook-readonly',
    {
      mode: 'spellbook',
      spellbook: {
        readOnly: true,
        scrollable: false,
        combatSpells: false,
        mana: 30,
        manaLimit: 40,
        page: 0,
        pages: 2,
        school: -1,
        inCombat: false,
        spells,
      },
    },
  ],
  [
    'mage-guild',
    {
      mode: 'mage-guild',
      mageGuild: {
        town: 1,
        levels: 5,
        built: 3,
        spells: spells.map((spell) => ({ ...spell, x: 0, y: 0 })),
      },
    },
  ],
  [
    'tavern',
    {
      mode: 'dialog',
      dialogKind: 'tavern',
      tavern: {
        cost: 2500,
        canRecruit: true,
        thievesGuild: { x: 300, y: 400, w: 32, h: 32 },
        invite: { x: 340, y: 400, w: 32, h: 32 },
        rumor: 'A rumor from the barkeep.',
      },
      tavernHeroes: {
        0: { id: 31, name: 'Melodia', className: 'Druid', level: 1 },
        1: { id: 32, name: 'Ryland', className: 'Ranger', level: 1 },
      },
    },
  ],
  [
    'blacksmith',
    {
      mode: 'dialog',
      dialogKind: 'blacksmith',
      blacksmith: { unit: { name: 'Ammo Cart' }, cost: 1000, canBuy: true },
    },
  ],
  [
    'market',
    { mode: 'market', resourceTypes: [], marketQuotes: [[0, 6, 2, 25]] },
    '[data-side=give] [data-resource-id="0"]',
    '[data-side=receive] [data-resource-id="6"]',
  ],
  ['commander', commanderState],
  ['commander-tree', commanderState, '[data-commander-tree]'],
  [
    'message',
    {
      mode: 'dialog',
      dialogKind: 'message',
      dialogPresentation: {
        title: 'Game message',
        lines: [unit.description],
        choices: [],
        cancel: true,
      },
    },
  ],
  [
    'reward',
    {
      mode: 'dialog',
      dialogKind: 'source-campaign',
      campaignPending: true,
      dialogPresentation: {
        queryId: 70,
        title: 'Choose your reward',
        lines: [unit.description],
        choices: [],
        cancel: true,
      },
    },
  ],
  [
    'battle-result',
    {
      mode: 'dialog',
      dialogKind: 'battle-result',
      battleResult: {
        won: true,
        description: 'A glorious victory!',
        sides: [
          { name: 'Sylvia', winner: true, losses: [{ ...unit, count: 1 }] },
          { name: 'Enemy', winner: false, losses: [] },
        ],
      },
    },
  ],
  [
    'exchange',
    {
      mode: 'hero-exchange',
      heroExchange: {
        troopsOnly: true,
        garrison: false,
        heroes: [
          {
            id: 1,
            name: 'Sylvia',
            owned: true,
            slots: [],
            army: { needsLastStack: true, slots: [unit] },
          },
          {
            id: 2,
            name: 'Orrin',
            owned: true,
            slots: [],
            army: { needsLastStack: true, slots: [{ ...unit, count: 10 }] },
          },
        ],
      },
    },
  ],
  [
    'battle',
    {
      mode: 'battle',
      activeStack: 1,
      heroCanCast: true,
      canWait: true,
      canRetreat: true,
      battleUnits: [
        { ...unit, stackId: 1, id: 1, x: 100, y: 200, enemy: false },
        { ...unit, stackId: 2, id: 2, x: 500, y: 200, enemy: true },
      ],
      activeUnit: { ...unit, stackId: 1, id: 1, x: 100, y: 200 },
      battleCells: [],
      battleReady: true,
    },
  ],
  [
    'settings',
    { mode: 'map', mapSettings: { moveTime: 150, enemyMoveTime: 150 } },
    '#game-menu-toggle',
    '[data-menu=settings]',
  ],
  [
    'cheats',
    { mode: 'map', cheatsAllowed: true },
    '#game-menu-toggle',
    '[data-menu=cheats]',
  ],
  ['storage', { mode: 'map' }, '#game-menu-toggle', '[data-menu=storage]'],
  [
    'storage-blocked',
    { mode: 'battle' },
    '#game-menu-toggle',
    '[data-menu=storage]',
  ],
]
