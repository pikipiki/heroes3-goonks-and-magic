import { unit } from './matrix-models.mts'
import type { ScreenDefinition } from './material-screen-cases.types.mts'

export const adventureCases: ScreenDefinition[] = [
  ['home', { mode: 'menu' }],
  ['connecting', { mode: 'connecting', launchAction: 20 }],
  [
    'setup',
    {
      mode: 'lobby',
      lobbyReady: true,
      lobbyHumanCount: 1,
      selectedMap: 'The King and Queen',
      difficulty: 1,
      selectedFaction: 0,
      factions: [{ id: 0, key: 'core:castle', name: 'Castle' }],
      maps: [
        {
          index: 0,
          name: 'The King and Queen',
          width: 144,
          height: 144,
          players: 2,
          castleChoice: true,
        },
      ],
      players: [],
      wogOptionsEditable: true,
      wogOptions: Array<number>(17).fill(-1),
    },
  ],
  [
    'load',
    {
      mode: 'load',
      lobbyReady: true,
      selectedMap: 'Saved adventure',
      maps: [
        {
          index: 0,
          name: 'Saved adventure',
          width: 144,
          height: 144,
          players: 2,
        },
      ],
    },
  ],
  [
    'campaigns',
    {
      mode: 'campaign',
      campaigns: Array.from({ length: 8 }, (_unused, index) => ({
        index,
        name: 'A campaign with a complete title ' + index,
      })),
    },
  ],
  [
    'campaign',
    {
      mode: 'campaign-scenario',
      campaignScenario: {
        name: 'Long Live the Queen',
        selected: 0,
        bonus: 0,
        difficulty: 1,
        chooseDifficulty: true,
        canStart: true,
        scenarioName: 'Homecoming',
        scenarioDescription: unit.description,
        scenarios: [{ id: 0, name: 'Homecoming', available: true }],
        bonuses: [{ id: 0, description: '14 Pikemen' }],
      },
    },
  ],
  ['login', { mode: 'online-login', onlineHasAccount: false }],
  ['map', { mode: 'map', hasPath: true, movement: 1500 }],
  ...[
    'browser',
    'create',
    'preview',
    'match',
    'invite',
    'scenario',
  ].map<ScreenDefinition>((onlinePage) => [
    'online-' + onlinePage,
    {
      mode: 'online-lobby',
      onlinePage,
      onlineHost: true,
      onlineRoomLimit: 8,
      onlinePlayerCount: 8,
      onlinePlayers: [
        'Sylvia',
        'Orrin',
        'Aislinn',
        'Solmyr',
        'Crag Hack',
        'Kyrre',
        'Tazar',
        'Adela',
      ],
      onlinePreview: {
        name: 'A long room name',
        host: 'Sylvia',
        size: 7,
        limit: 8,
      },
      onlineAccount: 'Sylvia',
      selectedMap: 'The King and Queen',
      onlineScenarioFits: true,
      onlineScenarios: [],
      onlineCheatsAllowed: false,
    },
  ]),
  [
    'mithril',
    {
      mode: 'map',
      mithrilEnabled: true,
      mithril: {
        amount: 999,
        revision: 1,
        offers: Array.from({ length: 9 }, (_unused, kind) => ({
          kind,
          id: kind,
          name: 'Site ' + kind,
          cost: 100,
          available: true,
          active: false,
          choice: 0,
          protection: false,
          days: 0,
          x: 12,
          y: 34,
        })),
      },
    },
    'button[data-mithril-open]',
  ],
  [
    'builder',
    {
      mode: 'town',
      caveBuilder: {
        available: true,
        hero: 1,
        town: 2,
        remaining: 10,
        canAct: true,
        buildings: Array.from({ length: 24 }, (_unused, buildingIndex) => ({
          building: buildingIndex,
          name: 'Bâtiment ' + buildingIndex,
          gold: 500,
          enabled: true,
          salvage: [1, 0, 2, 0, 0, 0],
        })),
      },
    },
    '[data-builder-open]',
  ],
]
