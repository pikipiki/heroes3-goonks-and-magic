import { dialogCases } from '../dialog-inputs.mjs'
import { combinations, inEachLanguage } from '../inputs.mjs'

const units = [
  { id: 1, fromName: 'Imp "', name: 'Familiar <b>', count: 10 },
  { id: 2, count: 1 },
]

const createQuote = ({ next, pick }) => ({
  armyId: pick([4, 4, 4, 4, 9]),
  hash: next(3),
  status: pick(['ready', 'ready', 'ready', 'stale', 'unavailable']),
  error: pick([undefined, undefined, undefined, 'overflow']),
  units: pick([units, units, units, [], undefined]),
  cost: pick([[0, 0, 0, 0, 0, 0, 500], [1], [], undefined, [-1]]),
  unavailableReason: pick([undefined, 'noTown', 'wrongTown', 'other']),
})

const createState = (random) => {
  const { next, pick } = random
  return {
    turn: next(9) > 0,
    heroWindow: pick([undefined, null, { owned: true }, { owned: false }]),
    resources: pick([
      [9, 0, 0, 0, 0, 0, 9000],
      [9, 0, 0, 0, 0, 0, 9000],
      [0],
      undefined,
    ]),
    resourceTypes: pick([undefined, [{ id: 0, name: 'Wood' }]]),
    armyUpgradeQuote: pick([undefined, null, createQuote(random)]),
    armyUpgradeOperation: pick([
      undefined,
      {
        armyId: pick([4, 4, 9]),
        hash: next(3),
        status: pick(['running', 'done', 'failed', 'queued']),
      },
    ]),
  }
}

function calm(random) {
  return {
    ...createState(random),
    turn: true,
    heroWindow: null,
    resources: [9, 0, 0, 0, 0, 0, 9000],
    armyUpgradeQuote: {
      ...createQuote(random),
      armyId: 4,
      status: 'ready',
      error: undefined,
      units,
    },
  }
}

const scenario = {
  markup: '<button data-opener>Open</button><section></section>',
  create(module, { stage, command, random }) {
    const upgrades = module.createArmyUpgrades({
      root: stage.querySelector('section'),
      command,
      ...random.pick([
        {},
        { portrait: (unit) => `<i>${JSON.stringify(unit)}</i>` },
      ]),
    })
    let state = {}
    return {
      ...upgrades,
      refresh: (next) => {
        state = next ?? { ...state }
        upgrades.update(state)
      },
      progress: (status) => {
        const { hash } = state.armyUpgradeQuote ?? {}
        const armyUpgradeOperation = { armyId: 4, hash, status }
        upgrades.update({ ...state, armyUpgradeOperation })
      },
    }
  },
  start: (dialog, random) => [
    () => dialog.refresh({ ...calm(random), armyUpgradeQuote: undefined }),
    () => document.querySelector('[data-opener]').focus(),
    () => dialog.show(4),
    () => random.next(5) && dialog.refresh(calm(random)),
  ],
  answer(dialog, random, [action]) {
    if (action !== 122) return
    dialog.progress('running')
    if (random.next(2)) dialog.progress('done')
  },
  finish: (dialog) => dialog.close(),
  steps: (dialog, random) => [
    () => dialog.refresh(),
    () => dialog.refresh(createState(random)),
    () => dialog.refresh(calm(random)),
    () => dialog.refresh(calm(random)),
    () => dialog.progress(random.pick(['running', 'done', 'failed'])),
    () => dialog.progress(random.pick(['running', 'done', 'failed'])),
    () => dialog.show(4),
    () => random.next(3) || dialog.close(),
    () => random.next(5) || document.querySelector('[data-opener]')?.remove(),
    () =>
      document
        .querySelector('[data-army-upgrade-confirm]:not(:disabled)')
        ?.click(),
  ],
}

export default function* armyUpgradeCases() {
  const quotes = combinations({
    units: [undefined, [], units],
    cost: [undefined, [], [5, 0], [-1], [0, 6]],
  })
  for (const quote of [undefined, null, ...quotes])
    yield [
      `affordable ${JSON.stringify(quote)}`,
      (module) =>
        [undefined, [], [5], [5, 6]].map((resources) =>
          module.armyUpgradeAffordable(quote, resources),
        ),
    ]
  const reasons = [
    undefined,
    null,
    'noTown',
    'wrongTown',
    'requiredBuilding',
    'noEvolution',
    'other',
  ]
  for (const unavailableReason of reasons)
    yield [
      `unavailable ${unavailableReason}`,
      inEachLanguage((module) => [
        module.armyUpgradeUnavailableMessage({ unavailableReason }),
        module.armyUpgradeUnavailableMessage({ unavailableReason }, 'fr'),
        module.armyUpgradeUnavailableMessage({ unavailableReason }, 'en'),
        module.armyUpgradeUnavailableMessage(null),
      ]),
    ]
  yield* dialogCases(300, scenario)()
}
