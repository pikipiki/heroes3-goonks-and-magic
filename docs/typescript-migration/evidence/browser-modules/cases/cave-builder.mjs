import { dialogCases } from '../dialog-inputs.mjs'

function createBuilding({ next, pick }) {
  return {
    building: pick([5, 10, 11, 13, 14, 30]),
    name: pick(['Hall & <b>', '{Tavern}', undefined]),
    gold: pick([undefined, 500]),
    minimumExperience: pick([undefined, 0, 100]),
    minimumArmyHealth: pick([undefined, 0, 90]),
    salvage: pick([undefined, [], [0, 3, 0, 1], [5]]),
    ruinExtensionLosses: pick([undefined, [], [{ name: 'Cave <b>' }]]),
    ruinStockLosses: pick([
      undefined,
      [
        { count: 0, tier: 1 },
        { count: 7, tier: 2 },
      ],
    ]),
    reason: pick([undefined, 'Blocked & <b>']),
    occupants: pick([undefined, 0, 12]),
    evacuationGold: 900,
    enabled: next(5) > 0,
    fightEnabled: next(3) > 0,
    recoverGrailAvailable: next(5) === 0,
    recoverGrailGold: 700,
  }
}

function createBuilder(random) {
  const { next, pick } = random
  return {
    available: next(9) > 0,
    canAct: next(6) > 0,
    hero: 4,
    town: pick([2, 3]),
    remaining: next(3),
    movementCost: pick([undefined, 0, 300]),
    ruined: next(3) === 0,
    buildings: pick([
      undefined,
      [createBuilding(random)],
      [createBuilding(random), createBuilding(random)],
      [createBuilding(random), createBuilding(random)],
    ]),
    rebuildReady: next(3) > 0,
    rebuildReason: pick([undefined, 'Wait <b>later</b>']),
    rebuildReadyDay: 12,
    rebuildGold: 5000,
    rebuildMinimumExperience: pick([undefined, 100]),
    rebuildMinimumArmyHealth: pick([undefined, 90]),
    rebuildFactions: pick([undefined, null, [0, 3, 9], []]),
    goonkFaction: pick([undefined, 9, 8, 9.5]),
    ghosts: pick([undefined, 0, 6]),
    ghostArmySpace: pick([undefined, true, false]),
    ghostRecruitment: pick([
      undefined,
      [
        { count: 1, enabled: true, cost: [0, 2, 0, 0, 0, 0, 90] },
        { count: 6, enabled: false, cost: [0, 0, 0, 0, 0, 0, 0, 3] },
        { count: 2, enabled: true },
      ],
    ]),
  }
}

const createState = (random) => ({
  mode: random.next(9) ? 'town' : 'hero',
  buildings: random.pick([
    undefined,
    [
      { id: 44, name: 'Cave & <b>', built: true },
      { id: 45, name: 'Den', built: false },
      { id: 10, name: 'Hall', built: true },
    ],
  ]),
  resourceTypes: random.pick([
    undefined,
    [{ name: 'Wood & <b>' }, { name: 'Mercury' }],
  ]),
  caveBuilder: random.next(9)
    ? createBuilder(random)
    : random.pick([undefined, null]),
})

const scenario = {
  markup: '<section></section>',
  create(module, { stage, command, random }) {
    const root = stage.querySelector('section')
    if (random.next(2)) {
      const scene = document.createElement('div')
      scene.className = 'mobile-play'
      root.append(scene)
    }
    const builder = module.createCaveBuilder({ root, command })
    let state = createState(random)
    return {
      refresh: (next) => {
        state = next ?? { ...state }
        builder.update(state)
      },
    }
  },
  start: (dialog, random) => [
    () => dialog.refresh(createState(random)),
    () => document.querySelector('[data-builder-open]')?.click(),
  ],
  answer: (dialog, random) => dialog.refresh(createState(random)),
  finish: (dialog) => dialog.refresh({ mode: 'map' }),
  steps: (dialog, random) => [
    () => dialog.refresh(),
    () => dialog.refresh(createState(random)),
    () => document.querySelector('[data-builder-open]')?.click(),
    () => document.querySelector('[data-builder-open]')?.click(),
    () => document.querySelector('[data-builder-op]:not(:disabled)')?.click(),
    () => document.querySelector('[data-builder-op]:not(:disabled)')?.click(),
    () =>
      document.querySelector('[data-builder-confirm]:not(:disabled)')?.click(),
  ],
}

export default dialogCases(300, scenario)
